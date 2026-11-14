// Guardas del contrato factual, sin completar desconocidos ni decidir acceso personal.
import { esBooleano, esFormaDe, esNuloO, esObjeto, type Guarda } from '../comun/json.ts';
import { esCalendario } from './calendarios.ts';
import {
  ALCANCES_HECHO,
  CAMPOS_CALENDARIO,
  CAMPOS_HECHOS,
  CAMPOS_SIN_PROYECCION,
  type CalendarioCatalogo,
  type CampoHecho,
  CatalogoNoValido,
  COSTES,
  type EntregaCatalogo,
  type HechoCatalogo,
  type HechosCatalogo,
  MAX_FILAS_CATALOGO,
  MAX_IDIOMAS_CATALOGO,
  MAX_TEXTO_CATALOGO,
  MODALIDADES,
  MOTIVOS_HECHO,
  SINCRONIAS,
  VERSION_CATALOGO,
} from './contrato.ts';
import { instanteCatalogo } from './vigencia.ts';

export const esSha = (valor: unknown): valor is string => typeof valor === 'string' && /^[0-9a-f]{64}$/u.test(valor);
const esNulo = (valor: unknown): valor is null => valor === null;
const PRIMER_IMPRIMIBLE = 32;
const esTexto = (valor: unknown): valor is string =>
  typeof valor === 'string' &&
  valor.length > 0 &&
  Array.from(valor).length <= MAX_TEXTO_CATALOGO &&
  !Array.from(valor).some((caracter) => caracter.charCodeAt(0) < PRIMER_IMPRIMIBLE) &&
  valor.isWellFormed();
const esNumero = (valor: unknown): valor is number => typeof valor === 'number' && Number.isFinite(valor) && valor >= 0;
const esCuenta = (valor: unknown): valor is number =>
  esNumero(valor) && Number.isSafeInteger(valor) && valor <= MAX_FILAS_CATALOGO;

function unaDe<const Valores extends readonly string[]>(valores: Valores): Guarda<Valores[number]> {
  return (valor): valor is Valores[number] =>
    typeof valor === 'string' && valores.some((candidato) => candidato === valor);
}

function forma<Campos extends Record<string, Guarda<unknown>>>(campos: Campos) {
  const guarda = esFormaDe(campos);
  return (valor: unknown): valor is Parameters<typeof guarda>[0] & ReturnTypeForma<typeof guarda> =>
    guarda(valor) && Object.keys(valor).length === Object.keys(campos).length;
}
type ReturnTypeForma<T> = T extends Guarda<infer V> ? V : never;

function lista<T>(guarda: Guarda<T>, maximo = MAX_FILAS_CATALOGO): Guarda<readonly T[]> {
  return (valor): valor is readonly T[] =>
    Array.isArray(valor) && valor.length <= maximo && Array.from(valor).every(guarda);
}

export function esFecha(valor: unknown): valor is string {
  if (!esTexto(valor)) {
    return false;
  }
  try {
    instanteCatalogo(valor);
    return true;
  } catch (error) {
    if (error instanceof CatalogoNoValido) {
      return false;
    }
    throw error;
  }
}

/**
 * Los mismos espacios que rechaza el contrato del productor: `\s` de JavaScript más los de `str.isspace` de Python.
 * De estos últimos, solo U+0085 no es espacio para JavaScript ni carácter de control.
 */
const ESPACIO_EN_URL = /[\s\u0085\\]/u;

export function esUrl(valor: unknown): valor is string {
  if (!esTexto(valor) || ESPACIO_EN_URL.test(valor)) {
    return false;
  }
  try {
    const url = new URL(valor);
    return ['http:', 'https:'].includes(url.protocol) && !!url.hostname && !url.username && !url.password;
  } catch (error) {
    if (error instanceof TypeError) {
      return false;
    }
    throw error;
  }
}

const esMoneda = (valor: unknown): valor is string => typeof valor === 'string' && /^[A-Z]{3}$/u.test(valor);
const camposHecho = {
  valor: (valor: unknown): valor is HechoCatalogo['valor'] =>
    valor === null ||
    esTexto(valor) ||
    esNumero(valor) ||
    esBooleano(valor) ||
    lista(esTexto, MAX_IDIOMAS_CATALOGO)(valor) ||
    esCalendario(valor),
  motivo: unaDe(MOTIVOS_HECHO),
  unidad: esNuloO(unaDe(['h'])),
  moneda: esNuloO(esMoneda),
  alcance: unaDe(ALCANCES_HECHO),
};
const hechoSinPlazo = forma(camposHecho);
const hechoComprobado = forma({
  ...camposHecho,
  vigencia: forma({ comprobado_el: esFecha }),
});
function formaHecho(valor: unknown): valor is HechoCatalogo {
  return hechoSinPlazo(valor) || (hechoComprobado(valor) && valor.motivo === 'conocido');
}
function idiomasOrdenados(idiomas: readonly string[]): boolean {
  let anterior: string | undefined;
  for (const idioma of idiomas) {
    if (anterior !== undefined && compararTextos(anterior, idioma) >= 0) {
      return false;
    }
    anterior = idioma;
  }
  return true;
}
const esIdiomas = (valor: unknown): valor is readonly string[] =>
  lista(esTexto, MAX_IDIOMAS_CATALOGO)(valor) && valor.length > 0 && idiomasOrdenados(valor);
const VALORES: Record<CampoHecho, Guarda<unknown>> = {
  idiomas_declarados: esIdiomas,
  idiomas_material_observado: esIdiomas,
  modalidad: unaDe(MODALIDADES),
  sincronia: unaDe(SINCRONIAS),
  horas_publicadas: esNumero,
  coste_formacion_tipo: unaDe(COSTES),
  coste_formacion: esNumero,
  certificado_gratuito: esBooleano,
  coste_certificado: esNumero,
  coste_practicas: esNumero,
  requiere_registro_previo: esBooleano,
  requisitos_publicados: esNulo,
  acceso_fundae: esNulo,
  marca_comercial: esNulo,
  nivel_entrada: esNulo,
  nivel_salida: esNulo,
  calendario_matricula: (v): v is CalendarioCatalogo => esCalendario(v) && v.tipo === 'matricula',
  calendario_formacion: (v): v is CalendarioCatalogo =>
    esCalendario(v) && (v.tipo === 'periodo-formativo' || v.tipo === 'sesiones'),
  calendario_aula: (v): v is CalendarioCatalogo => esCalendario(v) && v.tipo === 'ventana-acceso',
};
const MONETARIOS: readonly string[] = ['coste_formacion', 'coste_certificado', 'coste_practicas'];

function esHecho(campo: CampoHecho, valor: unknown): valor is HechoCatalogo {
  return (
    formaHecho(valor) &&
    (valor.valor !== null) === (valor.motivo === 'conocido') &&
    valor.unidad === (campo === 'horas_publicadas' ? 'h' : null) &&
    (MONETARIOS.includes(campo) || valor.moneda === null) &&
    (valor.valor === null || VALORES[campo](valor.valor)) &&
    (!CAMPOS_CALENDARIO.some((c) => c === campo) || ['unidad', 'edicion'].includes(valor.alcance)) &&
    (!CAMPOS_CALENDARIO.some((c) => c === campo) ||
      valor.valor === null ||
      (valor.alcance === 'edicion' && valor.vigencia !== undefined)) &&
    (!CAMPOS_SIN_PROYECCION.some((c) => c === campo) ||
      (valor.valor === null &&
        valor.motivo === 'sin_soporte_de_campo' &&
        (valor.alcance === 'unidad' || valor.alcance === 'edicion')))
  );
}

function esHechos(valor: unknown): valor is HechosCatalogo {
  return (
    esObjeto(valor) &&
    Object.keys(valor).length === CAMPOS_HECHOS.length &&
    CAMPOS_HECHOS.every((campo) => Object.hasOwn(valor, campo) && esHecho(campo, valor[campo]))
  );
}

const referencia = forma({
  url: esUrl,
  sha256: esSha,
  fecha_referencia: esFecha,
  alcance: unaDe(['entidad']),
  naturaleza_fecha: unaDe(['no_acreditada', 'declarada_historica', 'recepcion_conservada']),
  naturaleza_documento: unaDe(['no_acreditada', 'derivado_negocio']),
});
const proveedor = forma({ id: esTexto, nombre: esTexto });
const oferta = forma({
  unidad: forma({ tipo: unaDe(['recurso', 'edicion']), id: esTexto, programa_id: esTexto }),
  proveedor_id: esTexto,
  titulo_programa: esTexto,
  tipo_unidad: esTexto,
  url: esUrl,
  hechos: esHechos,
  referencias: lista(referencia),
  comprobado_el: esFecha,
  cierra_el: esNuloO(esFecha),
  incidencia_enlace_el: esNuloO(esFecha),
  corte_evaluacion_utc: esFecha,
});

/** Forma cerrada antes de comprobar relaciones y el intervalo admitido. */
export const esEntregaCatalogo: Guarda<EntregaCatalogo> = forma({
  schema_version: (valor: unknown): valor is typeof VERSION_CATALOGO => valor === VERSION_CATALOGO,
  revision: esSha,
  corte_proyeccion_utc: esFecha,
  derechos: forma({
    alcance: unaDe(['indices_y_hechos_estructurados']),
    licencia_contenidos: esNulo,
    redistribuye_contenidos: (valor: unknown): valor is false => valor === false,
  }),
  proveedores: lista(proveedor),
  ofertas: lista(oferta),
  cobertura: forma({ recurso: esCuenta, edicion: esCuenta }),
});

/** Compara como Python: puntos Unicode, sin traducción, locale ni orden UTF-16. */
export function compararTextos(a: string, b: string): number {
  const izquierda = a[Symbol.iterator]();
  const derecha = b[Symbol.iterator]();
  while (true) {
    const x = izquierda.next();
    const y = derecha.next();
    if (x.done && y.done) {
      return 0;
    }
    if (x.done) {
      return -1;
    }
    if (y.done) {
      return 1;
    }
    const px = puntoUnicode(x.value);
    const py = puntoUnicode(y.value);
    if (px !== py) {
      return px - py;
    }
  }
}

function puntoUnicode(caracter: string): number {
  const punto = caracter.codePointAt(0);
  if (punto === undefined) {
    throw new CatalogoNoValido('Texto Unicode no válido');
  }
  return punto;
}
