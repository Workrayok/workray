// Consulta íntegra de las tareas, detrás de las dos hojas: en el orden de la hoja 1, con sus notas y sus márgenes.
import { IDIOMA_POR_DEFECTO, type Idioma } from '../../comun/idioma.ts';
import type { Informe, TareaInforme } from '../../dominio/tipos-informe.ts';
import type { InformeBreve, TareaBreve } from '../../dominio/tipos-informe-breve.ts';
import { escapar } from '../html.ts';
import { comoFrase, type LenguaHtml } from '../lengua-html.ts';
import { type ClaveBreve, texto } from './idioma.ts';
import { desplegableDeConsulta } from './piezas.ts';

const POR_CIEN = 100;
// Conserva la precisión publicada (hasta dos decimales) sin rellenar los enteros con ceros, con la coma o el punto
// decimal de cada idioma.
const OPCIONES_MARGEN = { maximumFractionDigits: 2, useGrouping: false } as const;
const FORMATO_MARGEN: Readonly<Record<Idioma, Intl.NumberFormat>> = Object.freeze({
  es: new Intl.NumberFormat('es-ES', OPCIONES_MARGEN),
  ca: new Intl.NumberFormat('es-ES', OPCIONES_MARGEN),
  en: new Intl.NumberFormat('en-US', OPCIONES_MARGEN),
});
const TIEMPOS = { mucho: 'Mucho', algo: 'Algo', poco: 'Poco' } as const satisfies Record<string, ClaveBreve>;

export interface TareaConsultable {
  tarea: TareaBreve;
  texto: string;
  margen: string | null;
  incierta: boolean | null;
}

/** Empareja ocurrencias en el orden del informe; no adivina identidades por parecido ni descarta duplicados. */
export function tareasConsultables(breve: InformeBreve, informe: Informe): TareaConsultable[] {
  const pendientes = new Map<string, TareaInforme[]>();
  const clave = (tarea: Pick<TareaBreve, 'nombre' | 'tiempo'>) => JSON.stringify([tarea.nombre, tarea.tiempo]);
  for (const tarea of informe.tareas) {
    const grupo = pendientes.get(clave(tarea)) ?? [];
    grupo.push(tarea);
    pendientes.set(clave(tarea), grupo);
  }
  const formato = FORMATO_MARGEN[informe.idioma ?? IDIOMA_POR_DEFECTO];
  return breve.tareas.map((tarea) => {
    // Con nombre y tiempo iguales, ambos órdenes conservan la nota descendente y las ocurrencias estables.
    const original = pendientes.get(clave(tarea))?.shift();
    return {
      tarea,
      texto: original?.texto ?? tarea.nombre,
      margen: original?.margen ? original.margen.map((valor) => formato.format(POR_CIEN * valor)).join('–') : null,
      incierta: original?.incierta ?? null,
    };
  });
}

export function consultaDeLasTareas(tareas: readonly TareaConsultable[], lengua: LenguaHtml): string {
  const idioma = lengua.idioma;
  const filas = tareas
    .map(
      ({ tarea, texto: completo, margen, incierta }, indice) =>
        `<tr><th scope="row">${indice + 1}</th><td>${lengua.dato(completo, comoFrase(completo))}</td><td>${texto(idioma, TIEMPOS[tarea.tiempo])}</td><td>${tarea.valor === null ? texto(idioma, 'Sin nota') : tarea.valor}</td><td>${escapar(margen ?? '—')}${incierta ? ` · ${texto(idioma, 'Incierta')}` : ''}</td></tr>`,
    )
    .join('');
  const primero = `<p>${texto(idioma, 'Mismo orden y números que la síntesis impresa. Las notas y los márgenes se expresan de 0 a 100; un margen no es una probabilidad.')}</p>`;
  const tabla = `<table class="ib-tabla"><thead><tr><th scope="col">${texto(idioma, 'N.º')}</th><th scope="col">${texto(idioma, 'Tarea')}</th><th scope="col">${texto(idioma, 'Tiempo')}</th><th scope="col">${texto(idioma, 'Nota')}</th><th scope="col">${texto(idioma, 'Margen')}</th></tr></thead><tbody>${filas}</tbody></table>`;
  return `<details class="ib-contexto ib-consulta-tareas metodo">${desplegableDeConsulta(texto(idioma, 'Detalle de todas las tareas'), primero, tabla)}</details>`;
}
