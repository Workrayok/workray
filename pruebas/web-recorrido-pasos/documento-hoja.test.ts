import { planDePrueba } from '../fixtures/plan-formacion.ts';
import './aislar.ts';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { HojaConfirmada } from '../../web/scripts/recorrido/estado.js';
import { estado, reiniciarEstado } from '../../web/scripts/recorrido/estado.js';
import { fijarIdioma } from '../../web/scripts/textos.js';
import { casoDeFormacion } from '../fixtures/seleccion-formacion.ts';
import { Nodo, pagina, prepararDom } from './dom.ts';
import { reiniciarInterfaz } from './interfaz-doble.ts';

const REPETICIONES_OBJETIVO_EXTENSO = 100;
const {
  crearDocumentoDeLaHoja,
  pintarDocumentoDeLaHoja,
  irALaHoja,
  recursosDeLaHoja,
  seleccionVigenteAlImprimir,
  planVigenteAlImprimir,
} = await import('../../web/scripts/recorrido/documento-hoja.js');
// Estado anterior sin plan: ejercita explícitamente el renderer de compatibilidad.
function hoja(idioma: 'es' | 'ca' = 'es'): HojaConfirmada {
  const caso = casoDeFormacion();
  return {
    seleccion: caso.seleccion,
    preferencias: caso.preferencias,
    objetivo: 'Preparar una tarea con privacidad y contraste',
    idioma,
    fecha: caso.seleccion.calculado_el,
  } as unknown as HojaConfirmada;
}
beforeEach(() => {
  prepararDom();
  reiniciarEstado();
  reiniciarInterfaz();
  fijarIdioma('es');
  const paso = new Nodo('div');
  paso.id = 'paso-4';
  const host = new Nodo('div');
  host.id = 'hoja-de-ruta';
  host.className = 'rc-hoja-documento';
  paso.append(host);
  pagina.body.append(paso);
});
test('Dos hojas semánticas enlazan objetivo, fundamento, comprobación y siguiente paso', () => {
  const documento = crearDocumentoDeLaHoja(hoja(), 'Ocupación de prueba') as unknown as Nodo;
  assert.equal(documento.querySelectorAll('.hd-hoja').length, 2);
  assert.match(documento.textContent, /Tu camino de aprendizaje/u);
  assert.match(documento.textContent, /El resultado que comprobarás/u);
  assert.match(documento.textContent, /Tu siguiente paso/u);
  assert.match(documento.textContent, /no cubre toda la etapa/u);
  assert.equal(documento.querySelectorAll('[data-cubierto="true"]').length, 1);
  assert.equal(documento.querySelectorAll('[data-cubierto="false"]').length, 2);
});
test('Las fechas de ficha, oferta y selección permanecen distintas y en UTC', () => {
  const documento = crearDocumentoDeLaHoja(hoja(), null) as unknown as Nodo;
  const fuente = documento.querySelector('.hd-fuentes') as Nodo;
  assert.match(fuente.textContent, /20\/10\/2026.*09:00/u);
  assert.match(fuente.textContent, /22\/10\/2026.*10:00/u);
  assert.match(documento.querySelector('.hd-meta')?.textContent ?? '', /22\/10\/2026.*11:00/u);
  assert.match(fuente.textContent, /UTC/u);
});
test('No fabrica calendario, admisión, nivel o certificado; ofrece condiciones y enlaces seguros', () => {
  const documento = crearDocumentoDeLaHoja(hoja(), null) as unknown as Nodo;
  assert.match(documento.textContent, /No constan calendarios acreditados/u);
  assert.match(documento.textContent, /esto no confirma tu admisión personal/u);
  assert.match(documento.textContent, /costes de certificado y prácticas se comprueban por separado/u);
  for (const enlace of documento.querySelectorAll('a')) {
    assert.equal(Reflect.get(enlace, 'rel'), 'noopener noreferrer');
  }
  assert.equal(documento.querySelector('.hd-calendario'), null);
});
test('CA conserva el idioma pedido aunque cambie el de la página y mantiene literales de la ficha', () => {
  const c = hoja('ca');
  fijarIdioma('es');
  const documento = crearDocumentoDeLaHoja(c, null) as unknown as Nodo;
  assert.equal(documento.lang, 'ca');
  assert.match(documento.textContent, /El teu camí d’aprenentatge/u);
  assert.match(documento.textContent, /El temari sintètic tracta/u);
  assert.equal(documento.querySelector('.hd-citas')?.lang, 'ca');
});
test('Los textos largos y caracteres HTML se conservan como texto, sin recortarlos para fingir ajuste', () => {
  const objetivo = '<script>texto literal</script> Una tarea extensa. '.repeat(REPETICIONES_OBJETIVO_EXTENSO);
  const documento = crearDocumentoDeLaHoja({ ...hoja(), objetivo }, null) as unknown as Nodo;
  assert.ok(documento.textContent.includes(objetivo));
  assert.equal(documento.querySelector('script'), null);
  assert.equal(
    documento.querySelectorAll('.hd-hoja').length,
    2,
    'Siguen dos hojas: en papel ocupan las páginas que necesiten (lo mide la batería de navegador)',
  );
});
test('Sin oferta, explica abstención y conserva la práctica sin inventar una ficha', () => {
  const c = hoja();
  const documento = crearDocumentoDeLaHoja(
    {
      ...c,
      seleccion: {
        ...c.seleccion,
        estado: 'sin_oferta',
        camino: null,
        complementarios: [],
        huecos: ['tarea_sencilla', 'privacidad', 'contraste'],
      },
    },
    null,
  ) as unknown as Nodo;
  assert.equal(documento.querySelectorAll('.hd-curso').length, 0);
  assert.match(documento.textContent, /No hay un recurso que pueda proponerse/u);
  assert.match(documento.textContent, /No significa que no exista formación fuera de esta entrega/u);
});
test('Pintar exige selección confirmada; Leer abre la hoja y lleva el foco a su título', () => {
  assert.throws(() => pintarDocumentoDeLaHoja(null), /No hay hoja de formación confirmada/u);
  estado.hojaDeRuta = hoja();
  pintarDocumentoDeLaHoja(null);
  irALaHoja();
  assert.equal(pagina.getElementById('paso-4')?.dataset.vista, 'hoja');
  assert.equal(pagina.activeElement?.id, 'hd-titulo');
  assert.equal(recursosDeLaHoja(estado.hojaDeRuta).length, 1);
});

test('La impresión rechaza reloj anterior, límite publicado alcanzado y complemento con límite alcanzado', () => {
  const c = hoja();
  const preparada = Date.parse(c.seleccion.calculado_el);
  const recurso = c.seleccion.camino?.recursos[0];
  assert.ok(recurso);
  const limite = recurso.oferta.cierra_el;
  assert.ok(limite);
  assert.equal(seleccionVigenteAlImprimir(c, preparada), true);
  assert.equal(seleccionVigenteAlImprimir(c, preparada - 1), false);
  assert.equal(seleccionVigenteAlImprimir(c, Date.parse(limite) - 1), true);
  assert.equal(seleccionVigenteAlImprimir(c, Date.parse(limite)), false);
  const cerrado = { ...recurso, oferta: { ...recurso.oferta, cierra_el: c.seleccion.calculado_el } };
  assert.equal(
    seleccionVigenteAlImprimir({ ...c, seleccion: { ...c.seleccion, complementarios: [cerrado] } }, preparada),
    false,
  );
  assert.equal(seleccionVigenteAlImprimir(c, Number.NaN), false);
});

test('la antigüedad de la comprobación no bloquea la impresión, tampoco sin conexión ni con hechos antiguos', () => {
  const c = hoja();
  const recurso = c.seleccion.camino?.recursos[0];
  assert.ok(recurso);
  const conCondicion = {
    ...recurso,
    oferta: {
      ...recurso.oferta,
      cierra_el: null,
      hechos: {
        ...recurso.oferta.hechos,
        requiere_registro_previo: {
          ...recurso.oferta.hechos.requiere_registro_previo,
          vigencia: { comprobado_el: recurso.oferta.comprobado_el },
        },
      },
    },
  };
  const confirmada = { ...c, seleccion: { ...c.seleccion, complementarios: [conCondicion] } };
  const red = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError('Sin conexión');
  };
  try {
    const semanas = Date.parse('2026-11-30T10:00:00Z');
    assert.equal(seleccionVigenteAlImprimir(confirmada, semanas), true);
    assert.equal(seleccionVigenteAlImprimir(confirmada, Date.parse('2027-06-01T10:00:00Z')), false);
    assert.equal(seleccionVigenteAlImprimir({ ...confirmada, seleccion: { ...c.seleccion } }, semanas), true);
  } finally {
    globalThis.fetch = red;
  }
  const documento = crearDocumentoDeLaHoja(confirmada, null) as unknown as Nodo;
  assert.doesNotMatch(documento.textContent, /Próxima comprobación/u);
  assert.match(documento.textContent, /Oferta comprobada el/u);
});

test('una incidencia del enlace no retira el curso de la hoja: conserva el enlace y avisa en primera persona', () => {
  const c = hoja();
  const recurso = c.seleccion.camino?.recursos[0];
  assert.ok(recurso);
  const conIncidencia = { ...recurso, oferta: { ...recurso.oferta, incidencia_enlace_el: '2026-10-22T09:00:00Z' } };
  const confirmada = { ...c, seleccion: { ...c.seleccion, complementarios: [conIncidencia] } };
  assert.equal(seleccionVigenteAlImprimir(confirmada, Date.parse(c.seleccion.calculado_el)), true);
  const documento = crearDocumentoDeLaHoja(confirmada, null) as unknown as Nodo;
  assert.match(documento.textContent, /En mi última revisión, este enlace no respondió como esperaba/u);
  assert.ok(documento.querySelectorAll('a').some((a) => a.textContent === recurso.oferta.url));
  const sinIncidencia = crearDocumentoDeLaHoja(c, null) as unknown as Nodo;
  assert.doesNotMatch(sinIncidencia.textContent, /no respondió como esperaba/u);
});

const LONGITUD_HUELLA_PRUEBA = 64;
const SABADO = 6;
const DOMINGO = 7;
const DIAS_DE_PRUEBA = [2, SABADO, DOMINGO];

function comprobarVigenciaDelPlan(plan: import('../../web/scripts/recorrido/plan-formacion/contrato.js').PlanElegido) {
  const instante = Date.parse(plan.confirmadoEl);
  assert.equal(planVigenteAlImprimir(plan, instante), true);
  assert.equal(planVigenteAlImprimir(plan, instante - 1), false);
  const [primera, segunda] = plan.elecciones;
  const cerrada = { ...segunda, oferta: { ...segunda.oferta, cierra_el: plan.confirmadoEl } };
  assert.equal(planVigenteAlImprimir({ ...plan, elecciones: [primera, cerrada] }, instante), false);
}

test('el plan confirmado muestra dos elecciones, motivos y agenda en ambos idiomas sin inventar ficha', () => {
  for (const idioma of ['es', 'ca'] as const) {
    const c = hoja(idioma);
    const recurso = c.seleccion.camino?.recursos[0];
    assert.ok(recurso);
    const opcion = {
      oferta: recurso.oferta,
      aprendizaje: null,
      bloque: 'ia' as const,
      proveedor: 'Entidad de prueba',
      motivo: { es: 'Motivo acreditado de la elección', ca: 'Motiu acreditat de la tria', en: 'Accredited reason' },
    };
    const digital = { ...opcion, bloque: 'digital' as const };
    const plan = {
      version: 1 as const,
      fuente: { ruta: 'catalogo', sha256: 'a'.repeat(LONGITUD_HUELLA_PRUEBA), revision: '1' },
      confirmadoEl: c.fecha,
      idioma,
      perfil: null,
      objetivo: c.objetivo,
      preferencias: {
        nivel: 'inicial' as const,
        nivelDigital: 'inicial' as const,
        idiomas: [idioma],
        modalidad: 'cualquiera' as const,
        aceptaRegistro: false,
        inicio: '2026-11-07',
      },
      disponibilidad: { dias: DIAS_DE_PRUEBA, minutosPorDia: 60 },
      elecciones: [opcion, digital] as [typeof opcion, typeof digital],
      requisitosConfirmados: [],
    };
    comprobarVigenciaDelPlan(plan);
    const documento = crearDocumentoDeLaHoja({ ...c, plan }, null) as unknown as Nodo;
    assert.equal(documento.querySelectorAll('.hd-hoja').length, 2);
    assert.equal(documento.querySelectorAll('.pe-ficha-compacta').length, 2);
    assert.match(
      documento.textContent,
      idioma === 'ca' ? /Motiu acreditat de la tria/u : /Motivo acreditado de la elección/u,
    );
    assert.match(documento.textContent, idioma === 'ca' ? /fitxa oficial del curs/u : /ficha oficial del curso/u);
    assert.doesNotMatch(documento.textContent, /Perfil de ejemplo|Perfil d’exemple/u);
  }
});

test('el folio de pantalla del plan no duplica el folio físico del PDF', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../../web/estilos/recorrido/plan-formacion.css', import.meta.url), 'utf8');
  assert.match(css, /@media\s+print\s*\{\s*\.hd\[data-plan-elegido\]\s+\.hd-pie\s*\{\s*display:\s*none/u);
});

test('el plan muestra el objetivo elegido como texto literal en ambos idiomas', () => {
  for (const idioma of ['es', 'ca'] as const) {
    const c = hoja(idioma);
    const plan = { ...planDePrueba(idioma), objetivo: '<tarea> Comparar turnos y anotar incidencias' };
    const documento = crearDocumentoDeLaHoja(
      { ...c, plan } as Parameters<typeof crearDocumentoDeLaHoja>[0],
      null,
    ) as unknown as Nodo;
    assert.ok(documento.textContent.includes(plan.objetivo));
    assert.equal(documento.querySelector('tarea'), null);
  }
});

test('el plan conserva la incidencia del enlace y su fecha en ambos idiomas', () => {
  for (const idioma of ['es', 'ca'] as const) {
    const c = hoja(idioma);
    const plan = planDePrueba(idioma);
    const [primero, segundo] = plan.elecciones;
    assert.ok(primero && segundo);
    const conIncidencia = { ...primero, oferta: { ...primero.oferta, incidencia_enlace_el: '2026-10-22T09:00:00Z' } };
    const seleccion = { ...plan, elecciones: [conIncidencia, segundo] };
    const documento = crearDocumentoDeLaHoja(
      { ...c, plan: seleccion } as Parameters<typeof crearDocumentoDeLaHoja>[0],
      null,
    ) as unknown as Nodo;
    assert.match(
      documento.textContent,
      idioma === 'ca' ? /no va respondre com esperava/u : /no respondió como esperaba/u,
    );
    assert.match(documento.textContent, /22\/10\/2026.*09:00 UTC/u);
    const sinIncidencia = crearDocumentoDeLaHoja(
      { ...c, plan } as Parameters<typeof crearDocumentoDeLaHoja>[0],
      null,
    ) as unknown as Nodo;
    assert.doesNotMatch(
      sinIncidencia.textContent,
      idioma === 'ca' ? /no va respondre com esperava/u : /no respondió como esperaba/u,
    );
  }
});

const ROTULOS_ESPERADOS = {
  es: {
    modalidad: /Modalidad: En línea/u,
    limite: /Límite publicado aplicable/u,
    sinModalidad: /Modalidad no indicada/u,
    sinLimite: /Límite no indicado/u,
    clasificacion: /Clasificación:/u,
  },
  ca: {
    modalidad: /Modalitat: En línia/u,
    limite: /Límit publicat aplicable/u,
    sinModalidad: /Modalitat no indicada/u,
    sinLimite: /Límit no indicat/u,
    clasificacion: /Classificació:/u,
  },
};
test('el plan presenta modalidad, límite y comprobación de cada oferta sin inventar matrícula', () => {
  for (const idioma of ['es', 'ca'] as const) {
    const c = hoja(idioma);
    const plan = planDePrueba(idioma);
    const [primero, segundo] = plan.elecciones;
    assert.ok(primero && segundo);
    const modalidad = { ...primero.oferta.hechos.modalidad, motivo: 'conocido' as const, valor: 'en-linea' };
    const sinModalidad = { ...segundo.oferta.hechos.modalidad, motivo: 'no_consta_en_evidencia' as const, valor: null };
    const ia = { ...primero, oferta: { ...primero.oferta, hechos: { ...primero.oferta.hechos, modalidad } } };
    const digital = {
      ...segundo,
      oferta: { ...segundo.oferta, cierra_el: null, hechos: { ...segundo.oferta.hechos, modalidad: sinModalidad } },
    };
    const documento = crearDocumentoDeLaHoja(
      { ...c, plan: { ...plan, elecciones: [ia, digital] } } as Parameters<typeof crearDocumentoDeLaHoja>[0],
      null,
    ) as unknown as Nodo;
    const fichas = documento.querySelectorAll('.pe-ficha-compacta');
    const rotulos = ROTULOS_ESPERADOS[idioma];
    assert.equal(fichas.length, 2);
    assert.match(fichas[0]?.textContent ?? '', rotulos.modalidad);
    assert.match(fichas[0]?.textContent ?? '', rotulos.limite);
    assert.match(fichas[0]?.textContent ?? '', /22\/10\/2026.*10:00 UTC/u);
    assert.match(fichas[1]?.textContent ?? '', rotulos.sinModalidad);
    assert.match(fichas[1]?.textContent ?? '', rotulos.sinLimite);
    assert.doesNotMatch(fichas[0]?.textContent ?? '', /matrícula:|matrícula el/iu);
    assert.match(fichas[0]?.textContent ?? '', rotulos.clasificacion);
  }
});

test('en papel la capacidad diaria acompaña a la fecha sin reducir la letra', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../../web/estilos/recorrido/plan-formacion.css', import.meta.url), 'utf8');
  assert.match(css, /@media\s+print\s*\{[^}]*\.pe-capacidad-dia\s*\{[^}]*display:\s*inline/u);
  const regla = /@media\s+print\s*\{[^}]*\.pe-capacidad-dia\s*\{([^}]*)\}/u.exec(css)?.[1] ?? '';
  assert.doesNotMatch(regla, /font(?:-size)?\s*:|overflow\s*:|visibility\s*:/u);
});
