import { sha256Hex } from '../comun/huella.ts';
import { esObjeto } from '../comun/json.ts';
import {
  CAMPOS_CALENDARIO,
  CAMPOS_HECHOS,
  CatalogoNoValido,
  type EntregaCatalogo,
  MAX_BYTES_CATALOGO,
  type OfertaCatalogo,
  type ReferenciaEntregaCatalogo,
} from './contrato.ts';
import { compararTextos, esEntregaCatalogo, esSha } from './forma.ts';
import { instanteCatalogo, relojCatalogo, sePuedeOfrecer } from './vigencia.ts';

const UTF8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

function deserializar(bytes: Uint8Array, referencia: ReferenciaEntregaCatalogo): unknown {
  if (
    !esSha(referencia.sha256) ||
    !esSha(referencia.revision) ||
    !Number.isSafeInteger(referencia.bytes) ||
    referencia.bytes <= 0 ||
    referencia.bytes > MAX_BYTES_CATALOGO ||
    bytes.byteLength !== referencia.bytes ||
    sha256Hex(bytes) !== referencia.sha256
  ) {
    throw new CatalogoNoValido('El catálogo no coincide con la entrega admitida');
  }
  try {
    return JSON.parse(UTF8.decode(bytes));
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof TypeError) {
      throw new CatalogoNoValido('El catálogo no contiene JSON UTF-8 válido', { cause: error });
    }
    throw error;
  }
}

function comprobarOrden<T>(filas: readonly T[], comparar: (a: T, b: T) => number): void {
  for (let indice = 1; indice < filas.length; indice++) {
    const anterior = filas[indice - 1];
    const actual = filas[indice];
    if (anterior === undefined || actual === undefined || comparar(anterior, actual) >= 0) {
      throw new CatalogoNoValido('Identidades repetidas o sin orden canónico');
    }
  }
}

function compararOfertas(a: OfertaCatalogo, b: OfertaCatalogo): number {
  return compararTextos(a.unidad.tipo, b.unidad.tipo) || compararTextos(a.unidad.id, b.unidad.id);
}

/** Cada hecho conserva su comprobación fechada; no tiene caducidad propia. */
function comprobarFechasDeHechos(oferta: OfertaCatalogo, corte: bigint): void {
  const fechas = new Set(oferta.referencias.map((r) => instanteCatalogo(r.fecha_referencia)));
  for (const campo of CAMPOS_HECHOS) {
    const plazo = oferta.hechos[campo].vigencia;
    if (!plazo) {
      continue;
    }
    const comprobado = instanteCatalogo(plazo.comprobado_el);
    if (!(comprobado <= corte && fechas.has(comprobado))) {
      throw new CatalogoNoValido('Condición posterior al corte o sin referencia fechada');
    }
  }
}

function comprobarRelaciones(dato: EntregaCatalogo): void {
  comprobarOrden(dato.proveedores, (a, b) => compararTextos(a.id, b.id));
  comprobarOrden(dato.ofertas, compararOfertas);
  const proveedores = new Set(dato.proveedores.map((p) => p.id));
  const usados = new Set(dato.ofertas.map((o) => o.proveedor_id));
  const corte = instanteCatalogo(dato.corte_proyeccion_utc);
  const cobertura = { recurso: 0, edicion: 0 };
  for (const oferta of dato.ofertas) {
    if (
      (oferta.unidad.tipo === 'recurso' && CAMPOS_CALENDARIO.some((c) => oferta.hechos[c].valor !== null)) ||
      !proveedores.has(oferta.proveedor_id) ||
      (oferta.unidad.tipo === 'recurso' && oferta.unidad.id !== oferta.unidad.programa_id) ||
      !sePuedeOfrecer(oferta, corte, corte) ||
      // La incidencia puede ser del catálogo y anterior a la comprobación de la ficha: solo se exige, como en el
      // contrato del productor, que no sea posterior a la evaluación que la registró.
      (oferta.incidencia_enlace_el !== null &&
        instanteCatalogo(oferta.incidencia_enlace_el) > instanteCatalogo(oferta.corte_evaluacion_utc))
    ) {
      throw new CatalogoNoValido('Relación o intervalo de oferta no admitido');
    }
    comprobarFechasDeHechos(oferta, corte);
    cobertura[oferta.unidad.tipo]++;
  }
  if (
    proveedores.size !== usados.size ||
    cobertura.recurso !== dato.cobertura.recurso ||
    cobertura.edicion !== dato.cobertura.edicion
  ) {
    throw new CatalogoNoValido('Proveedor o cobertura sin oferta acreditada');
  }
}

function congelar(dato: EntregaCatalogo): void {
  const pendientes: unknown[] = [dato];
  while (pendientes.length > 0) {
    const actual = pendientes.pop();
    if (Array.isArray(actual)) {
      Object.freeze(actual);
      for (const hijo of actual) {
        pendientes.push(hijo);
      }
    } else if (esObjeto(actual)) {
      Object.freeze(actual);
      for (const clave of Object.keys(actual)) {
        pendientes.push(actual[clave]);
      }
    }
  }
}

/**
 * Lee una vez el recurso estático admitido. La plataforma suministra SHA/tamaño/revisión de
 * la composición confiable, nunca del visitante. No recalcula revisión como JCS.
 */
export function leerCatalogo(bytes: Uint8Array, referencia: ReferenciaEntregaCatalogo): EntregaCatalogo {
  const dato = deserializar(bytes, referencia);
  if (!esEntregaCatalogo(dato) || dato.revision !== referencia.revision) {
    throw new CatalogoNoValido('Contrato público de catálogo no admitido');
  }
  comprobarRelaciones(dato);
  congelar(dato);
  return dato;
}

/** El reloj viene de la plataforma y solo retira por límites publicados. Un reloj anterior al artefacto no simula una lista vacía. */
export function ofertasVigentes(catalogo: EntregaCatalogo, ahoraMilisegundos: number): readonly OfertaCatalogo[] {
  const ahora = relojCatalogo(ahoraMilisegundos);
  const corte = instanteCatalogo(catalogo.corte_proyeccion_utc);
  if (ahora < corte) {
    throw new CatalogoNoValido('Reloj anterior al corte de la entrega');
  }
  return Object.freeze(catalogo.ofertas.filter((oferta) => sePuedeOfrecer(oferta, corte, ahora)));
}
