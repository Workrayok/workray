/** Selector determinista de formación. La autoridad temporal sigue en el lector del catálogo. */

import { metadatosClasificados } from '../catalogo-cursos/clasificacion.ts';
import { formacionGratuita } from '../catalogo-cursos/consulta.ts';
import type { EntregaCatalogo, OfertaCatalogo } from '../catalogo-cursos/contrato.ts';
import { ofertasVigentes } from '../catalogo-cursos/lectura.ts';
import { sinAcentos } from '../comun/texto.ts';
import { afirmacionUtilizable } from './aprendizaje.ts';
import {
  AprendizajeNoValido,
  type CaminoRevisado,
  type CaminoSeleccionado,
  type CompaneroAprendizaje,
  CRITERIOS,
  type FichaAprendizaje,
  type MotivoDescarte,
  type OpcionesPlan,
  type OpcionPlan,
  type PreferenciasSeleccion,
  type RecursoSeleccionado,
  type SeleccionFormacion,
} from './contrato.ts';

// Declaraciones completas: alias y subconjunto idioma/script/región, sin identificar el idioma del material.
// El filtro del catálogo admite formas más amplias; aquí se exige una declaración conocida.
const IDIOMAS_DECLARADOS = new Map<string, string>([
  ['espanol', 'es'],
  ['castellano', 'es'],
  ['castella', 'es'],
  ['spanish', 'es'],
  ['castilian', 'es'],
  ['catala', 'ca'],
  ['catalan', 'ca'],
  ['ingles', 'en'],
  ['angles', 'en'],
  ['english', 'en'],
]);
function idiomaDeclaradoAceptado(valor: string, preferencias: readonly string[]): boolean {
  const nombre = sinAcentos(valor.trim()).replace(/\s+/gu, ' ');
  const codigo =
    /^(es|ca|en)(?:[-_][a-z]{4})?(?:[-_](?:[a-z]{2}|[0-9]{3}))?$/u.exec(nombre)?.[1] ?? IDIOMAS_DECLARADOS.get(nombre);
  return codigo !== undefined && preferencias.includes(codigo);
}
function comprobarOferta(oferta: OfertaCatalogo, p: PreferenciasSeleccion): MotivoDescarte | null {
  if (!formacionGratuita(oferta)) {
    return 'coste_no_acreditado';
  }
  const idiomas = oferta.hechos.idiomas_declarados;
  if (
    idiomas.motivo !== 'conocido' ||
    idiomas.alcance === 'material_observado' ||
    !Array.isArray(idiomas.valor) ||
    !idiomas.valor.some((idioma) => idiomaDeclaradoAceptado(idioma, p.idiomas))
  ) {
    return 'idioma_no_acreditado';
  }
  const modalidad = oferta.hechos.modalidad;
  if (p.modalidad !== 'cualquiera' && (modalidad.motivo !== 'conocido' || modalidad.valor !== p.modalidad)) {
    return 'modalidad_no_acreditada';
  }
  const registro = oferta.hechos.requiere_registro_previo;
  if (
    registro.motivo !== 'conocido' ||
    typeof registro.valor !== 'boolean' ||
    (registro.valor && p.aceptaRegistro !== true)
  ) {
    return 'registro_sin_confirmar';
  }
  return null;
}
function comprobarFicha(ficha: FichaAprendizaje, p: PreferenciasSeleccion): MotivoDescarte | null {
  if (!ficha.aprendizaje.contenido_observado) {
    return 'aprendizaje_pendiente';
  }
  if (ficha.requisitos === 'sin_verificar') {
    return 'requisitos_sin_verificar';
  }
  const requisitos = ficha.aprendizaje.afirmaciones.filter((a) => a.dimension === 'requisito_entrada');
  if (requisitos.some((a) => !afirmacionUtilizable(a))) {
    return 'requisitos_sin_verificar';
  }
  if (requisitos.some((a) => !p.requisitosConfirmados.includes(JSON.stringify([ficha.programa_id, a.id])))) {
    return 'requisito_sin_confirmar';
  }
  return null;
}
function recurso(ficha: FichaAprendizaje, oferta: OfertaCatalogo, p: PreferenciasSeleccion): RecursoSeleccionado {
  const criterios: readonly string[] = CRITERIOS[p.etapa];
  const utilizables = new Set(
    ficha.aprendizaje.afirmaciones
      .filter((a) => a.dimension === 'resultado_previsto' && afirmacionUtilizable(a))
      .map((a) => a.id),
  );
  return {
    oferta,
    ficha,
    cobertura: ficha.cobertura.filter(
      (c) =>
        criterios.includes(c.criterio) &&
        c.afirmaciones.length > 0 &&
        c.afirmaciones.every((id) => utilizables.has(id)),
    ),
  };
}
const MAX_COMPLEMENTARIOS = 3;
interface Elegibles {
  readonly recursos: ReadonlyMap<string, RecursoSeleccionado>;
  readonly descartes: readonly { programa_id: string; motivo: MotivoDescarte }[];
}
function elegirOferta(ofertas: readonly OfertaCatalogo[], p: PreferenciasSeleccion) {
  let motivo: MotivoDescarte = 'sin_oferta_vigente';
  for (const oferta of ofertas) {
    const fallo = comprobarOferta(oferta, p);
    if (fallo === null) {
      return { oferta, motivo: null };
    }
    motivo = fallo;
  }
  return { oferta: null, motivo };
}
/** Índice de una consulta: conserva el orden y evita recorrer el catálogo por cada ficha. */
function ofertasPorPrograma(vigentes: readonly OfertaCatalogo[]): ReadonlyMap<string, readonly OfertaCatalogo[]> {
  const porPrograma = new Map<string, OfertaCatalogo[]>();
  for (const oferta of vigentes) {
    const id = oferta.unidad.programa_id;
    const anteriores = porPrograma.get(id);
    if (anteriores) {
      anteriores.push(oferta);
    } else {
      porPrograma.set(id, [oferta]);
    }
  }
  return porPrograma;
}
function recursosElegibles(
  catalogo: EntregaCatalogo,
  companero: CompaneroAprendizaje,
  p: PreferenciasSeleccion,
  ahora: number,
): Elegibles {
  const porPrograma = ofertasPorPrograma(ofertasVigentes(catalogo, ahora));
  const descartes: { programa_id: string; motivo: MotivoDescarte }[] = [];
  const recursos = new Map<string, RecursoSeleccionado>();
  for (const ficha of companero.fichas) {
    const ofertas = porPrograma.get(ficha.programa_id) ?? [];
    const { oferta, motivo: descarteOferta } = elegirOferta(ofertas, p);
    const descarteFicha = p.excluidos.includes(ficha.programa_id) ? ('excluido' as const) : comprobarFicha(ficha, p);
    const motivo = descarteFicha ?? descarteOferta;
    if (motivo || !oferta) {
      descartes.push({ programa_id: ficha.programa_id, motivo: motivo ?? 'sin_oferta_vigente' });
    } else {
      recursos.set(ficha.programa_id, recurso(ficha, oferta, p));
    }
  }
  return { recursos, descartes };
}
function prepararCamino(c: CaminoRevisado, elegibles: ReadonlyMap<string, RecursoSeleccionado>): CaminoSeleccionado {
  const recursos = c.programas.flatMap((id) => {
    const r = elegibles.get(id);
    return r && r.cobertura.length > 0 ? [r] : [];
  });
  const cubiertos = new Set(recursos.flatMap((r) => r.cobertura.map((cobertura) => cobertura.criterio)));
  const huecos = CRITERIOS[c.etapa].filter((criterio) => !cubiertos.has(criterio));
  const programasPendientes = c.programas.filter((id) => !recursos.some((r) => r.ficha.programa_id === id));
  return {
    id: c.id,
    justificacion: c.justificacion,
    recursos,
    huecos,
    programasPendientes,
    completo: huecos.length === 0 && programasPendientes.length === 0,
  };
}
/** Las identidades de requisitos son compuestas: el mismo ID local no confirma otro programa. */
function requisitosPendientes(
  companero: CompaneroAprendizaje,
  descartes: Elegibles['descartes'],
  p: PreferenciasSeleccion,
): SeleccionFormacion['requisitosPendientes'] {
  const ids = new Set(descartes.filter((d) => d.motivo === 'requisito_sin_confirmar').map((d) => d.programa_id));
  return companero.fichas
    .filter((f) => ids.has(f.programa_id))
    .flatMap((f) =>
      f.aprendizaje.afirmaciones.flatMap((a) => {
        const id = JSON.stringify([f.programa_id, a.id]);
        return a.dimension === 'requisito_entrada' && a.descripcion !== null && !p.requisitosConfirmados.includes(id)
          ? [{ id, programa_id: f.programa_id, descripcion: a.descripcion, idioma: f.idioma_ficha }]
          : [];
      }),
    );
}
const TEMAS_DIGITALES = new Set(['digital', 'ofimatica', 'datos', 'seguridad', 'sistemas', 'web', 'diseno']);
function bloqueDeOferta(oferta: OfertaCatalogo): 'ia' | 'digital' | null {
  const temas = metadatosClasificados(oferta).temas;
  if (temas.includes('ia')) {
    return 'ia';
  }
  return temas.some((tema) => TEMAS_DIGITALES.has(tema)) ? 'digital' : null;
}
function fichaDeOferta(fichas: ReadonlyMap<string, FichaAprendizaje>, oferta: OfertaCatalogo): FichaAprendizaje | null {
  if (oferta.unidad.tipo !== 'recurso') {
    return null;
  }
  return fichas.get(oferta.unidad.programa_id) ?? null;
}
interface ContextoOpciones {
  readonly fichas: ReadonlyMap<string, FichaAprendizaje>;
  readonly proveedores: ReadonlyMap<string, string>;
  readonly preferencias: PreferenciasSeleccion;
}
function opcionDeOferta(oferta: OfertaCatalogo, contexto: ContextoOpciones): OpcionPlan | null {
  const { preferencias, fichas, proveedores } = contexto;
  if (preferencias.excluidos.includes(oferta.unidad.programa_id) || comprobarOferta(oferta, preferencias)) {
    return null;
  }
  const bloque = bloqueDeOferta(oferta);
  if (!bloque) {
    return null;
  }
  const proveedor = proveedores.get(oferta.proveedor_id);
  if (!proveedor) {
    throw new AprendizajeNoValido('Proveedor ausente del catálogo');
  }
  const aprendizaje = fichaDeOferta(fichas, oferta);
  if (aprendizaje && comprobarFicha(aprendizaje, preferencias)) {
    return null;
  }
  const motivo =
    bloque === 'ia'
      ? {
          es: 'La materia está clasificada como inteligencia artificial.',
          ca: 'La matèria està classificada com a intel·ligència artificial.',
          en: 'The subject is classified as artificial intelligence.',
        }
      : {
          es: 'La materia está clasificada como herramientas o competencias digitales.',
          ca: 'La matèria està classificada com a eines o competències digitals.',
          en: 'The subject is classified as digital tools or digital skills.',
        };
  return { bloque, oferta, aprendizaje, proveedor, motivo };
}
/** Materias revisadas para la navegación: nunca se clasifican ofertas por una palabra del título. */
function opcionesDelCatalogo(
  catalogo: EntregaCatalogo,
  companero: CompaneroAprendizaje,
  preferencias: PreferenciasSeleccion,
  ahora: number,
): OpcionesPlan {
  const opciones: { ia: OpcionPlan[]; digital: OpcionPlan[] } = { ia: [], digital: [] };
  const contexto = {
    fichas: new Map(companero.fichas.map((f) => [f.programa_id, f])),
    proveedores: new Map(catalogo.proveedores.map((v) => [v.id, v.nombre])),
    preferencias,
  };
  for (const oferta of ofertasVigentes(catalogo, ahora)) {
    const opcion = opcionDeOferta(oferta, contexto);
    if (opcion) {
      opciones[opcion.bloque].push(opcion);
    }
  }
  return opciones;
}
/** No interpreta títulos, no inventa fechas, no suma puntuaciones ni convierte un hueco en aprendizaje. */
export function seleccionarFormacion(
  catalogo: EntregaCatalogo,
  companero: CompaneroAprendizaje,
  p: PreferenciasSeleccion,
  ahora: number,
): SeleccionFormacion {
  if (companero.catalogo.revision !== catalogo.revision) {
    throw new AprendizajeNoValido('El aprendizaje pertenece a otra entrega');
  }
  const { recursos, descartes } = recursosElegibles(catalogo, companero, p, ahora);
  const candidatos = companero.caminos.filter((c) => c.etapa === p.etapa).map((c) => prepararCamino(c, recursos));
  // El orden de los caminos procede de la revisión, no de una nota calculada.
  const camino = candidatos.find((c) => c.completo) ?? candidatos.find((c) => c.recursos.length > 0) ?? null;
  const usados = new Set(camino?.recursos.map((r) => r.ficha.programa_id) ?? []);
  const complementarios = [...recursos.values()]
    .filter((r) => !usados.has(r.ficha.programa_id) && r.cobertura.length > 0)
    .slice(0, MAX_COMPLEMENTARIOS);
  let estado: SeleccionFormacion['estado'] = 'sin_oferta';
  if (camino) {
    estado = camino.completo ? 'completa' : 'parcial';
  }
  return {
    schema_version: 2,
    opciones: opcionesDelCatalogo(catalogo, companero, p, ahora),
    calculado_el: new Date(ahora).toISOString(),
    etapa: p.etapa,
    estado,
    camino,
    complementarios,
    descartes,
    requisitosPendientes: requisitosPendientes(companero, descartes, p),
    huecos: camino?.huecos ?? [...CRITERIOS[p.etapa]],
  };
}
