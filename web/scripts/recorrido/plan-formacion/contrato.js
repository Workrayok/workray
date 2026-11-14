/** Elección de formación. Las ofertas conservan los hechos del catálogo público;
 * el objetivo y la agenda son una propuesta personal, no una acreditación de aprendizaje. */
/** @import { OfertaCatalogo } from '../../../../src/catalogo-cursos/contrato.ts' */
/** @import { FichaAprendizaje } from '../../../../src/seleccion-formacion/contrato.ts' */
/** @typedef {'es'|'ca'|'en'} IdiomaPlan */
/** @typedef {'ia'|'digital'} BloquePlan */
/** Texto propio en los tres idiomas: ninguno puede faltar, así que el inglés no cae en otro idioma por descuido.
 * @typedef {{es:string,ca:string,en:string}} TextoPlan */
/** @typedef {{nivel:'inicial'|'intermedio'|'avanzado',nivelDigital:'inicial'|'intermedio'|'avanzado',idiomas:string[],modalidad:'cualquiera'|'en-linea'|'presencial',aceptaRegistro:boolean|null,inicio:string}} PreferenciasPlan */
/** @typedef {{oferta:OfertaCatalogo,aprendizaje:FichaAprendizaje|null,bloque:BloquePlan,proveedor:string,motivo:TextoPlan}} OpcionPlan */
/** @typedef {{ruta:string,sha256:string,revision:string}} FuentePlan */
/** @typedef {{fuente:FuentePlan,ia:OpcionPlan[],digital:OpcionPlan[]}} OpcionesPlan */
/** @typedef {{codigo:string,nombre:string,nivel:1|2|3,relacion:'ocupacion'|'grupo',enlaceBoe:string,ocupacion:string,idioma:IdiomaPlan,tramite:string,fuente:string,comprobado:string,ofertaActualizada:string}} AcreditacionPlan */
/** @typedef {{dias:number[],minutosPorDia:number}} DisponibilidadPlan */
/** @typedef {{version:1,fuente:FuentePlan,idioma:IdiomaPlan,perfil:string|null,preferencias:PreferenciasPlan,disponibilidad:DisponibilidadPlan,objetivo:string,elecciones:[OpcionPlan,OpcionPlan],acreditacion?:AcreditacionPlan|null,requisitosConfirmados:string[],confirmadoEl:string}} PlanElegido */

const MINUTOS_MINIMOS = 15;
const MINUTOS_MAXIMOS = 720;
const ULTIMO_DIA = 7;

/** @param {unknown} valor @returns {valor is DisponibilidadPlan} */
export function disponibilidadValida(valor) {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) {
    return false;
  }
  const dato = /** @type {Partial<DisponibilidadPlan>} */ (valor);
  return (
    Array.isArray(dato.dias) &&
    dato.dias.length > 0 &&
    dato.dias.length <= ULTIMO_DIA &&
    Array.from(dato.dias).every((dia) => Number.isInteger(dia) && dia >= 1 && dia <= ULTIMO_DIA) &&
    new Set(dato.dias).size === dato.dias.length &&
    typeof dato.minutosPorDia === 'number' &&
    Number.isInteger(dato.minutosPorDia) &&
    dato.minutosPorDia >= MINUTOS_MINIMOS &&
    dato.minutosPorDia <= MINUTOS_MAXIMOS &&
    dato.minutosPorDia % MINUTOS_MINIMOS === 0
  );
}
