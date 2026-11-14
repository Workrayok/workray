// Presentación de los periodos que declara la fuente, sin cambiar su corte ni inferir otro. Solo se reconoce
// su gramática mensual; cualquier denominación desconocida conserva el texto original y se marca en castellano.
import type { Idioma } from '../../comun/idioma.ts';
import { MESES } from '../../comun/meses.ts';
import { mesEn } from '../../dominio/formato-en-idioma.ts';
import { escapar } from '../html.ts';
import { conIdioma } from '../lengua-html.ts';

const MESES_DE_LA_FUENTE = new Set(MESES);
const PREFIJO_ANUAL = '12 meses a ';
const CIFRAS_DEL_ANIO = 4;

/** El mes y el año de un periodo castellano, con el mes ya en `idioma` (catalán o inglés). */
function mesDeLaFuente(valor: string, idioma: Idioma): { mes: string; anio: string; anual: boolean } | null {
  const anual = valor.startsWith(PREFIJO_ANUAL);
  const partes = (anual ? valor.slice(PREFIJO_ANUAL.length) : valor).split(' de ');
  const [mes, anio] = partes;
  if (
    partes.length !== 2 ||
    !mes ||
    !MESES_DE_LA_FUENTE.has(mes) ||
    !anio ||
    anio.length !== CIFRAS_DEL_ANIO ||
    String(Number(anio)) !== anio
  ) {
    return null;
  }
  return { mes: mesEn(idioma, mes), anio, anual };
}

/** «a l’abril de 2026», «al juny de 2026»: el complemento catalán de «fins». */
function hastaMes({ mes, anio }: { mes: string; anio: string }): string {
  const hasta = ['abril', 'agost', 'octubre'].includes(mes) ? `a l’${mes}` : `al ${mes}`;
  return `${hasta} de ${anio}`;
}

/** Texto HTML de un periodo, con su idioma si la fuente usa una denominación ajena al contrato mensual. */
export function periodo(valor: string, idioma: Idioma): string {
  if (idioma === 'es') {
    return escapar(valor);
  }
  const fecha = mesDeLaFuente(valor, idioma);
  if (!fecha) {
    return conIdioma(escapar(valor), 'es');
  }
  if (idioma === 'en') {
    return escapar(fecha.anual ? `12 months to ${fecha.mes} ${fecha.anio}` : `${fecha.mes} ${fecha.anio}`);
  }
  return escapar(fecha.anual ? `12 mesos fins ${hastaMes(fecha)}` : `${fecha.mes} de ${fecha.anio}`);
}

/**
 * Complemento de «hasta»: en catalán incluye su preposición y contracción correctas; en inglés, «through» ya está en
 * la frase y el complemento es el mes y el año («June 2026»).
 */
export function finDelPeriodo(valor: string, idioma: Idioma): string {
  if (idioma === 'es') {
    return escapar(valor);
  }
  const fecha = mesDeLaFuente(valor, idioma);
  if (idioma === 'en') {
    return fecha && !fecha.anual ? escapar(`${fecha.mes} ${fecha.anio}`) : conIdioma(escapar(valor), 'es');
  }
  return fecha && !fecha.anual ? escapar(hastaMes(fecha)) : `a ${conIdioma(escapar(valor), 'es')}`;
}
