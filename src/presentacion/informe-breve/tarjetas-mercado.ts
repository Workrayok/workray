// Las tarjetas del mercado laboral de la hoja 2 (contratos por mes, tipos de contrato y sectores) y las señales de IA
// en el mercado, en los tres idiomas del informe. Las cifras y los porcentajes salen de formato.ts, con la forma de
// cada idioma («48.000» y «2,22 %»; «48,000» y «2.22%» en inglés).
import { alMesCatalan, nombresDeLosMeses } from '../../comun/fechas.js';
import { numero, porcentaje } from '../../comun/formato.ts';
import type { Idioma } from '../../comun/idioma.ts';
import type { ContextoSectorial } from '../../dominio/tipos-contexto-empresarial.ts';
import type { ContratosMensualesBreve, InformeBreve, TiposDeContratoBreve } from '../../dominio/tipos-informe-breve.ts';
import { escapar } from '../html.ts';
import { anillo, barras, type Carta, carta, eje, OBSERVATORI, POR_CIEN, punto, VUELTA } from './tarjetas-contexto.ts';

const SECTORES = { visibles: 3, radio: 98, interior: 70, medio: 50, minimoRotulo: 5, redondeo: 0.05 };
const FECHA = { anio: 4, inicioMes: 5, mesBreve: 3 };
const OFERTAS = { escala: 80_000 };
const GESTION = { escala: 10 };
/** Ofertas analizadas en España que piden conocimientos de IA, por año (PwC · Global AI Jobs Barometer 2026, p. 5). */
const OFERTAS_CON_IA: readonly Readonly<{ etiqueta: string; valor: number }>[] = [
  { etiqueta: '2024', valor: 48_000 },
  { etiqueta: '2025', valor: 74_000 },
];
/** Porcentaje de empresas españolas con 10 o más personas que usan IA en la gestión (Eurostat, E_AI_PBAM). */
const GESTION_CON_IA: readonly Readonly<{ etiqueta: string; valor: number }>[] = [
  { etiqueta: '2023', valor: 2.22 },
  { etiqueta: '2024', valor: 3.24 },
  { etiqueta: '2025', valor: 5.79 },
];
const DECIMALES_EMPRESAS = 2;
/** Los porcentajes de los gráficos van con un decimal, y los ejes, en cifras redondas. */
const DECIMALES_DEL_GRAFICO = 1;

/** El porcentaje redondo de un eje en la forma del idioma: «10 %» o «10%». */
const enEje = (valor: number, idioma: Idioma): string => porcentaje(valor, 0, idioma);

function porMes({ meses, valores }: ContratosMensualesBreve, idioma: Idioma): Carta {
  const nombres = nombresDeLosMeses(idioma);
  const maximo = Math.max(...valores);
  const minimo = Math.min(...valores);
  const mes = (i: number) => nombres[Number(meses[i]?.slice(FECHA.inicioMes)) - 1] ?? '';
  const etiquetaMes = (i: number) => `${mes(i)} ${meses[i]?.slice(0, FECHA.anio) ?? ''}`;
  const nombreMes = (i: number) => mes(i).slice(0, FECHA.mesBreve);
  const grafico = `<ul class="ib-meses" aria-label="${escapar(`${etiquetaMes(0)} – ${etiquetaMes(meses.length - 1)}`)}">${valores
    .map(
      (valor, i) =>
        `<li><span class="ib-mes-columna"><span class="ib-mes-barra" data-ancho="${(POR_CIEN * valor) / maximo}"${valor === maximo ? ' data-maximo' : ''}></span></span><span class="ib-mes-nombre">${escapar(nombreMes(i))}</span><span class="solo-lectores">: ${numero(valor, 0, idioma)}</span></li>`,
    )
    .join('')}</ul>`;
  const mesMayor = `${escapar(mes(valores.indexOf(maximo)))} (${numero(maximo, 0, idioma)})`;
  const mesMenor = `${escapar(mes(valores.indexOf(minimo)))} (${numero(minimo, 0, idioma)})`;
  // En catalán, «al juny» y «a l’abril»: la contracción depende de la letra con que empieza el mes.
  const lectura =
    maximo === minimo
      ? {
          es: `En Cataluña se firmaron ${numero(maximo, 0, idioma)} contratos cada mes del periodo.`,
          ca: `A Catalunya es van signar ${numero(maximo, 0, idioma)} contractes cada mes del període.`,
          en: `In Catalonia, ${numero(maximo, 0, idioma)} contracts were signed every month of the period.`,
        }[idioma]
      : {
          es: `En Cataluña se firmaron más contratos en ${mesMayor} y menos en ${mesMenor}.`,
          ca: `A Catalunya es van signar més contractes ${alMesCatalan(mesMayor)} i menys ${alMesCatalan(mesMenor)}.`,
          en: `In Catalonia, the most contracts were signed in ${mesMayor} and the fewest in ${mesMenor}.`,
        }[idioma];
  return {
    id: 'contratos-mensuales',
    titulo: { es: 'Contratos por mes', ca: 'Contractes per mes', en: 'Contracts per month' }[idioma],
    grafico,
    lectura,
    fuente: OBSERVATORI,
    cita: `Observatori del Treball · ${meses[0]} – ${meses.at(-1)}`,
  };
}

function porTipo({ indefinidos, diasTemporales, periodo }: TiposDeContratoBreve, idioma: Idioma): Carta {
  const temporales = POR_CIEN - indefinidos;
  const deIndefinidos = porcentaje(indefinidos, DECIMALES_DEL_GRAFICO, idioma);
  const dias = numero(diasTemporales ?? 0, 0, idioma);
  const duracion = {
    es: ` Los temporales duraron ${dias} días de media.`,
    ca: ` Els temporals van durar ${dias} dies de mitjana.`,
    en: ` Temporary contracts lasted ${dias} days on average.`,
  }[idioma];
  return {
    id: 'tipos-de-contrato',
    titulo: { es: 'Tipos de contrato', ca: 'Tipus de contracte', en: 'Types of contract' }[idioma],
    grafico: `<div class="ib-tipos-contrato">${barras(
      [
        {
          etiqueta: { es: 'Indefinidos', ca: 'Indefinits', en: 'Permanent' }[idioma],
          valor: indefinidos,
          cifra: deIndefinidos,
        },
        {
          etiqueta: { es: 'Temporales', ca: 'Temporals', en: 'Temporary' }[idioma],
          valor: temporales,
          cifra: porcentaje(temporales, DECIMALES_DEL_GRAFICO, idioma),
        },
      ],
      POR_CIEN,
      eje(enEje(0, idioma), enEje(POR_CIEN, idioma)),
    )}</div>`,
    lectura:
      {
        es: `El ${deIndefinidos} de los contratos se firmó sin fecha de fin.`,
        ca: `${deIndefinidos} dels contractes es van signar sense data de finalització.`,
        en: `${deIndefinidos} of contracts were signed with no end date.`,
      }[idioma] + (diasTemporales === null ? '' : duracion),
    fuente: OBSERVATORI,
    cita: `Observatori del Treball · ${periodo}`,
  };
}

/** Las tres actividades en que trabaja el grupo de recepción (CNO 441), con su nombre en cada idioma. */
const ACTIVIDADES_RECEPCION: Readonly<Record<string, Readonly<Record<Idioma, string>>>> = {
  '82': {
    es: 'Servicios de oficina y apoyo a empresas',
    ca: 'Serveis d’oficina i de suport a empreses',
    en: 'Office and business support services',
  },
  '84': { es: 'Administración pública', ca: 'Administració pública', en: 'Public administration' },
  '86': { es: 'Sanidad', ca: 'Sanitat', en: 'Health care' },
};

function porSector(contexto: ContextoSectorial, idioma: Idioma): Carta {
  const recepcion = contexto.grupoMostrado === '441';
  const sectores = recepcion
    ? Object.keys(ACTIVIDADES_RECEPCION).flatMap((codigo) =>
        contexto.sectores.filter((sector) => sector.codigo === codigo),
      )
    : contexto.sectores.slice(0, SECTORES.visibles);
  const filas = sectores.map(({ codigo, nombre, porcentaje: valor }) => ({
    nombre: ACTIVIDADES_RECEPCION[codigo]?.[idioma] ?? nombre,
    valor,
  }));
  const resto = POR_CIEN - filas.reduce((total, { valor }) => total + valor, 0);
  if (resto > SECTORES.redondeo) {
    filas.push({ nombre: { es: 'Otros sectores', ca: 'Altres sectors', en: 'Other sectors' }[idioma], valor: resto });
  }
  const colores = ['#245889', '#788c68', '#b07d58', '#b7aea0'];
  let desde = -Math.PI / 2;
  const dibujos = filas.map(({ valor }, i) => {
    const arco = (valor * VUELTA) / POR_CIEN;
    const hasta = desde + arco;
    // biome-ignore lint/style/noMagicNumbers: coeficientes de la fórmula del centroide de un sector circular.
    const radio = valor > SECTORES.medio ? (4 * SECTORES.radio * Math.sin(arco / 2)) / (3 * arco) : SECTORES.interior;
    const [x, y] = punto((desde + hasta) / 2, radio).split(' ');
    const forma =
      valor >= POR_CIEN
        ? `<circle cx="100" cy="100" r="98" fill="${colores[i]}"/>`
        : `<path d="M 100 100 L ${punto(desde, SECTORES.radio)} A 98 98 0 ${valor > SECTORES.medio ? 1 : 0} 1 ${punto(hasta, SECTORES.radio)} Z" fill="${colores[i]}"/>`;
    desde = hasta;
    const rotulo = `<text x="${x}" y="${y}" fill="${i === 0 ? '#fff' : '#222'}" text-anchor="middle">${numero(valor, DECIMALES_DEL_GRAFICO, idioma)}%</text>`;
    return { forma, rotulo: valor >= SECTORES.minimoRotulo ? rotulo : '' };
  });
  const leyenda = filas.map(
    ({ nombre, valor }, i) => `<li><span class="ib-color-sector" data-sector="${i}" aria-hidden="true"></span>
    <span>${escapar(nombre)}<span class="solo-lectores">, ${porcentaje(valor, DECIMALES_DEL_GRAFICO, idioma)}</span></span></li>`,
  );
  return {
    id: 'sectores-recepcion',
    titulo: { es: 'Empleo por sector', ca: 'Ocupació per sector', en: 'Employment by sector' }[idioma],
    grafico: `<svg class="ib-sectores-pastel" viewBox="0 0 200 200" aria-hidden="true" focusable="false">${dibujos.map((dibujo) => dibujo.forma).join('')}${dibujos.map((dibujo) => dibujo.rotulo).join('')}</svg>`,
    lectura: `<p class="ib-sector-ambito">${{ es: 'Cataluña', ca: 'Catalunya', en: 'Catalonia' }[idioma]} · CNO ${escapar(contexto.grupoMostrado)}</p><ul class="ib-sectores-leyenda">${leyenda.join('')}</ul>`,
    fuente: { es: 'INE · Censo 2021', ca: 'INE · Cens 2021', en: 'INE · Census 2021' }[idioma],
    cita: `${contexto.fuente} · CNO ${contexto.grupoMostrado}`,
  };
}

export function graficosDelMercado(breve: InformeBreve, idioma: Idioma): string {
  const { mensual, tiposDeContrato } = breve.mercado;
  const graficos = [
    mensual ? carta(porMes(mensual, idioma), idioma) : '',
    tiposDeContrato ? carta(porTipo(tiposDeContrato, idioma), idioma) : '',
    breve.sectores ? carta(porSector(breve.sectores, idioma), idioma) : '',
  ].filter(Boolean);
  return graficos.length
    ? `<div class="ib-cartas ib-cartas-mercado" id="tarjetas-mercado" data-cartas="${graficos.length}">${graficos.join('')}</div>`
    : '';
}

/** El porcentaje de empresas de Cataluña que usan IA, con su periodo. */
function cartaDeEmpresas(empresas: number, periodo: string | undefined, idioma: Idioma): Carta {
  const deEmpresas = porcentaje(empresas, DECIMALES_EMPRESAS, idioma);
  return {
    titulo: { es: 'IA en las empresas', ca: 'IA a les empreses', en: 'AI in companies' }[idioma],
    grafico: anillo(empresas, deEmpresas),
    lectura: {
      es: `En Cataluña, el ${deEmpresas} de las empresas con Internet y al menos 10 personas en plantilla usa IA.`,
      ca: `A Catalunya, fan servir IA el ${deEmpresas} de les empreses amb Internet i almenys 10 persones en plantilla.`,
      en: `In Catalonia, ${deEmpresas} of companies with internet access and at least 10 employees use AI.`,
    }[idioma],
    fuente: 'INE',
    cita: periodo,
  };
}

/** Las ofertas que piden IA en España, por año. */
function cartaDeOfertas(idioma: Idioma): Carta {
  const unidad = { es: 'ofertas', ca: 'ofertes', en: 'job offers' }[idioma];
  return {
    id: 'ofertas-con-ia',
    titulo: { es: 'Ofertas que piden IA', ca: 'Ofertes que demanen IA', en: 'Job offers that ask for AI' }[idioma],
    grafico: barras(
      OFERTAS_CON_IA.map((fila) => ({ ...fila, cifra: numero(fila.valor, 0, idioma) })),
      OFERTAS.escala,
      eje('0', `${numero(OFERTAS.escala, 0, idioma)} ${unidad}`),
    ),
    lectura: {
      es: 'En 2025, unas 4 de cada 100 ofertas analizadas en España pedían conocimientos de IA. El estudio recoge anuncios de varios portales.',
      ca: 'El 2025, unes 4 de cada 100 ofertes analitzades a Espanya demanaven coneixements d’IA. L’estudi recull anuncis de diversos portals.',
      en: 'In 2025, about 4 in every 100 job offers analyzed in Spain asked for AI skills. The study gathers ads from several job sites.',
    }[idioma],
    fuente: 'PwC · Lightcast',
    cita: 'PwC · Global AI Jobs Barometer 2026 · Spain, p. 5',
  };
}

/** Las empresas españolas que usan IA en la gestión, por año. */
function cartaDeGestion(idioma: Idioma): Carta {
  return {
    titulo: { es: 'IA en la gestión', ca: 'IA en la gestió', en: 'AI in management' }[idioma],
    grafico: barras(
      GESTION_CON_IA.map((fila) => ({ ...fila, cifra: porcentaje(fila.valor, DECIMALES_EMPRESAS, idioma) })),
      GESTION.escala,
      eje(enEje(0, idioma), enEje(GESTION.escala / 2, idioma), enEje(GESTION.escala, idioma)),
    ),
    lectura: {
      es: 'En España, en 2025, casi 6 de cada 100 empresas con al menos 10 personas en plantilla usaban IA para tareas de gestión.',
      ca: 'A Espanya, el 2025 gairebé 6 de cada 100 empreses amb almenys 10 persones en plantilla feien servir IA per a tasques de gestió.',
      en: 'In Spain, in 2025, almost 6 in every 100 companies with at least 10 employees used AI for management tasks.',
    }[idioma],
    fuente: 'Eurostat',
    cita: 'Eurostat · isoc_eb_ai · ES · E_AI_PBAM · GE10',
  };
}

export function senalesDelMercado(breve: InformeBreve, idioma: Idioma): string {
  const empresas = breve.empresas?.cataluna.total ?? null;
  const cartas: Carta[] = [
    ...(empresas === null ? [] : [cartaDeEmpresas(empresas, breve.empresas?.vigencia.periodo, idioma)]),
    cartaDeOfertas(idioma),
    cartaDeGestion(idioma),
  ];
  const nombre = { es: 'IA en el mercado laboral', ca: 'IA al mercat laboral', en: 'AI in the job market' }[idioma];
  return `<section id="indicadores-de-ia" class="ib-cartas ib-cartas-senales" data-solo-pantalla aria-label="${nombre}" data-cartas="${cartas.length}">${cartas.map((item) => carta(item, idioma)).join('')}</section>`;
}
