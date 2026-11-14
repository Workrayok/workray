// «Qué vigilar», en la hoja 2 del informe breve: los datos y las normas con fecha que conviene seguir (uso de la IA en
// las empresas y en el grupo, ofertas que la mencionan y normas europeas), con su situación y su próxima fecha.

import type { Idioma } from '../../comun/idioma.ts';
import { fechaEn, numeroEn } from '../../dominio/formato-en-idioma.ts';
import { OFERTAS_QUE_MENCIONAN_IA } from '../../dominio/hechos-del-informe-breve.ts';
import type { InformeBreve, SenalBreve } from '../../dominio/tipos-informe-breve.ts';
import { escapar } from '../html.ts';
import type { LenguaHtml } from '../lengua-html.ts';
import { periodoEmpresarial } from './contexto-de-datos.ts';
import { texto as t } from './idioma.ts';
import { sello } from './piezas.ts';
import { GRANDES_GRUPOS } from './textos.ts';

/** Meses abreviados de las fechas de «Qué vigilar»; el inglés las escribe con fechaEn. */
const MESES_CORTOS: Readonly<Record<Exclude<Idioma, 'en'>, readonly string[]>> = {
  es: ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'],
  ca: ['gen.', 'febr.', 'març', 'abr.', 'maig', 'juny', 'jul.', 'ag.', 'set.', 'oct.', 'nov.', 'des.'],
};

/** Una fecha AAAA-MM-DD como «22 oct. 2026» o, en inglés, con el mes delante: «Oct. 22, 2026». */
function fechaCorta(iso: string, idioma: Idioma): string {
  if (idioma === 'en') {
    return fechaEn(idioma, iso);
  }
  const [anio, mes, dia] = iso.split('-').map(Number);
  return `${dia} ${MESES_CORTOS[idioma][(mes ?? 1) - 1]} ${anio}`;
}

/** Una fecha prevista no acredita una publicación; las normas conservan su fecha de aplicación. */
function proximaFecha(senal: SenalBreve, hoy: string, idioma: Idioma): string {
  if (senal.proxima === null) {
    return t(idioma, 'Sin fecha fija');
  }
  if (senal.proxima > hoy) {
    return fechaCorta(senal.proxima, idioma);
  }
  return senal.clave === 'normas'
    ? t(idioma, 'En aplicación desde {0}', fechaCorta(senal.proxima, idioma))
    : t(idioma, 'Fecha prevista: {0}', fechaCorta(senal.proxima, idioma));
}

/** Una cifra de empresas conserva su población y periodo: no es una tasa de personas. */
function filaEmpresarial(empresas: InformeBreve['empresas'], idioma: Idioma): [string, string, string] | null {
  if (!empresas || empresas.cataluna.total === null) {
    return null;
  }
  return [
    t(idioma, 'Uso de IA: empresas catalanas con Internet (10 o más personas)'),
    t(
      idioma,
      '<b>{0}</b> de cada 100 ({1})',
      numeroEn(idioma, empresas.cataluna.total, 2),
      escapar(periodoEmpresarial(empresas.vigencia.periodo, idioma)),
    ),
    t(idioma, empresas.encuesta.ruptura ? 'Ruptura de serie; sin comparación' : 'Sin serie comparable en este paquete'),
  ];
}

/** Lo que dice cada señal: qué mirar, la situación hoy y cómo ha ido. */
function filaDeSenal(senal: SenalBreve, breve: InformeBreve, lengua: LenguaHtml): [string, string, string] | null {
  const idioma = lengua.idioma;
  switch (senal.clave) {
    case 'empresas':
      return filaEmpresarial(breve.empresas, idioma);
    case 'personas': {
      const uso = breve.uso;
      const gran = uso?.granGrupo ? GRANDES_GRUPOS[uso.granGrupo] : undefined;
      const grupo = gran ? t(idioma, gran.corto) : (uso?.grupo ?? '');
      const donde = uso?.ambito === 'espana' ? t(idioma, ', en España') : '';
      return [
        lengua.texto(t(idioma, 'Personas de tu grupo ({0}) que usan IA para trabajar{1}', grupo, donde)),
        t(idioma, '<b>{0}</b> de cada 100 ({1})', uso?.deCada100 ?? '', escapar(uso?.anio ?? '')),
        t(idioma, 'Primer año que se mide'),
      ];
    }
    case 'ofertas-ia':
      return [
        t(idioma, 'Ofertas de empleo que mencionan la IA, en España'),
        t(idioma, '<b>{0}</b> de cada 100 ({1})', OFERTAS_QUE_MENCIONAN_IA.deCada100, OFERTAS_QUE_MENCIONAN_IA.anio),
        '—',
      ];
    default:
      return [
        t(
          idioma,
          'Normas europeas para la IA que selecciona, evalúa o despide personas<small>Antes, la empresa deberá avisar a la plantilla.</small>',
        ),
        t(idioma, 'Aprobadas, aún sin aplicar'),
        t(idioma, 'Aplazadas: iban a aplicarse en agosto de 2026'),
      ];
  }
}

/** «Qué vigilar»: datos y normas con fecha. */
export function queVigilar(breve: InformeBreve, lengua: LenguaHtml): string {
  const idioma = lengua.idioma;
  const cabeceras = (['Qué mirar', 'Situación hoy', 'Cómo ha ido', 'Próxima fecha'] as const)
    .map((cabecera) => `<th scope="col">${t(idioma, cabecera)}</th>`)
    .join('');
  const filas = breve.senales
    .map((senal) => {
      const fila = filaDeSenal(senal, breve, lengua);
      if (fila === null) {
        return '';
      }
      const celdas = [...fila, escapar(proximaFecha(senal, breve.fecha, idioma))];
      return `<tr>${celdas.map((celda) => `<td>${celda}</td>`).join('')}</tr>`;
    })
    .join('');
  return `<section aria-label="${t(idioma, 'Qué vigilar')}">
  <h2 class="ib-seccion"><span>${t(idioma, 'Qué vigilar')}</span><small>${t(idioma, 'Datos y normas con fecha.')} ${sello('oficial', 'INE', idioma)} ${sello('estudio', 'Indeed', idioma)} ${sello('norma', t(idioma, 'Reglamento de IA'), idioma)}</small></h2>
  <table class="ib-tabla ib-tabla-tendencias"><thead><tr>${cabeceras}</tr></thead><tbody>${filas}</tbody></table>
</section>`;
}
