import './idiomas.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { textoAviso } from '../../web/administracion/avisos-panel.js';
import { crearVistaVigilante, pintarVigilante } from '../../web/administracion/vista-vigilante.js';
import { fijarIdioma } from '../../web/scripts/textos.js';
import { avanzar, Elemento, instalar, pulsar } from '../web-informe-lectura/dom-doble.ts';

test('el vigilante distingue observación y evaluación sin prometer entrega activa en ES y CA', (t) => {
  instalar(t);
  const nodo = document.createElement('div');
  const vigilante = {
    areas: [{ clave: 'fuente:uno', estado: 'incidencia', motivo: 'comprobacion_vencida', observadoEn: 1000 }],
    version: 1,
    origenDatos: 'recibo',
    evaluadoEn: 2000,
    pulsoContinuo: 'no-instrumentado',
    entregaActiva: 'sin-observacion-actual',
    revision: 1,
    incidencias: [
      {
        id: 1,
        clave: 'fuente:uno',
        estado: 'incidencia',
        motivo: 'comprobacion_vencida',
        observadoEn: 1000,
        evaluadoEn: 2000,
        origen: 'recibo',
      },
    ],
    fechaDatos: [],
    ultimoTrabajo: null,
  } as const;
  fijarIdioma('es');
  pintarVigilante(nodo, vigilante, null, null);
  assert.match(nodo.textContent ?? '', /Evaluado/);
  assert.match(nodo.textContent ?? '', /Observado/);
  assert.match(nodo.textContent ?? '', /entrega activa/);
  assert.match(nodo.textContent ?? '', /comprobar/i);
  fijarIdioma('ca');
  pintarVigilante(nodo, vigilante, null, null);
  assert.match(nodo.textContent ?? '', /Avaluat/);
  assert.match(nodo.textContent ?? '', /Observat/);
  assert.match(nodo.textContent ?? '', /lliurament actiu/);
});

test('la ausencia de observación no se muestra como fecha de 1970', (t) => {
  instalar(t);
  fijarIdioma('es');
  const nodo = document.createElement('div');
  const fila = {
    id: 1,
    clave: 'fuente:uno',
    estado: 'incidencia',
    motivo: 'sin_observacion_correlacionada',
    observadoEn: 0,
    evaluadoEn: 1_700_000_000_000,
    origen: 'no-registrado',
  } as const;
  pintarVigilante(nodo, null, { version: 1, revision: 2, decisiones: [fila], siguiente: null }, null);
  assert.match(nodo.textContent ?? '', /Decisión: No consta/u);
  assert.doesNotMatch(nodo.textContent ?? '', /1970/u);
});

test('el resumen del último trabajo muestra estado y resultado sin detalles privados', (t) => {
  instalar(t);
  fijarIdioma('es');
  const nodo = document.createElement('div');
  const trabajo = {
    estado: 'terminado',
    accion: 'actualizar-datos',
    creadoEn: 1_700_000_000_000,
    actualizadoEn: 1_700_000_001_000,
    resultado: 'validado',
  } as const;
  pintarVigilante(
    nodo,
    {
      version: 1,
      areas: [],
      origenDatos: 'recibo',
      evaluadoEn: 1_700_000_002_000,
      pulsoContinuo: 'no-instrumentado',
      entregaActiva: 'sin-observacion-actual',
      revision: 1,
      incidencias: [],
      fechaDatos: [],
      ultimoTrabajo: trabajo,
    },
    null,
    null,
  );
  assert.match(nodo.textContent ?? '', /Actualizar datos/u);
  assert.match(nodo.textContent ?? '', /validado/iu);
  assert.match(nodo.textContent ?? '', /Última actualización del trabajo/u);
});

test('el historial pasa cursor y revisión, y perder sesión descarta una respuesta tardía', async (t) => {
  const ids = Object.fromEntries(
    ['vigilante', 'estado-vigilante', 'comprobar-vigilante', 'historial-vigilante', 'siguiente-vigilante'].map((id) => [
      id,
      new Elemento('button'),
    ]),
  );
  instalar(t, {
    document: { getElementById: (id: string) => ids[id], createElement: (tag: string) => new Elemento(tag) },
  });
  const SIGUIENTE = 23;
  const campo = (id: string) => {
    const nodo = ids[id];
    assert.ok(nodo);
    return nodo;
  };
  const paginas: unknown[] = [];
  let resolver: ((valor: null) => void) | undefined;
  const vista = crearVistaVigilante({
    comprobarVigilante: () =>
      new Promise((resolve) => {
        resolver = resolve;
      }),
    historialVigilante: async (pagina) => {
      paginas.push(pagina);
      return { version: 1, revision: 4, decisiones: [], siguiente: pagina ? null : SIGUIENTE };
    },
  });
  vista.mostrar(true, false);
  pulsar(campo('historial-vigilante'));
  await avanzar();
  pulsar(campo('siguiente-vigilante'));
  await avanzar();
  assert.deepEqual(paginas, [null, { despuesDe: SIGUIENTE, revisionEsperada: 4 }]);
  pulsar(campo('comprobar-vigilante'));
  vista.retirar();
  resolver?.(null);
  await avanzar();
  assert.equal(campo('vigilante').hidden, true);
  assert.doesNotMatch(campo('estado-vigilante').textContent, /No se ha podido confirmar/u);
});

test('la configuración inválida dice qué revisar en ambos idiomas', () => {
  fijarIdioma('es');
  assert.match(textoAviso('vigilante_configuracion_invalida'), /Revisa su configuración/u);
  fijarIdioma('ca');
  assert.match(textoAviso('vigilante_configuracion_invalida'), /Revisa’n la configuració/u);
  fijarIdioma('es');
});

test('una decisión de área y las incidencias activas registradas se nombran por separado', (t) => {
  instalar(t);
  const nodo = document.createElement('div');
  const vigilante = {
    version: 1,
    areas: [
      { clave: 'fuente:uno', estado: 'incidencia', motivo: 'comprobacion_vencida', observadoEn: 1_700_000_000_000 },
    ],
    origenDatos: 'recibo',
    evaluadoEn: 1_700_000_001_000,
    pulsoContinuo: 'no-instrumentado',
    entregaActiva: 'sin-observacion-actual',
    revision: 1,
    incidencias: [],
    fechaDatos: [],
    ultimoTrabajo: null,
  } as const;
  fijarIdioma('es');
  pintarVigilante(nodo, vigilante, null, null);
  assert.match(nodo.textContent ?? '', /La comprobación está vencida/u);
  assert.match(nodo.textContent ?? '', /No hay incidencias activas registradas/u);
  assert.doesNotMatch(nodo.textContent ?? '', /No hay incidencias en esta evaluación/u);
  fijarIdioma('ca');
  pintarVigilante(nodo, vigilante, null, null);
  assert.match(nodo.textContent ?? '', /La comprovació està vençuda/u);
  assert.match(nodo.textContent ?? '', /No hi ha incidències actives registrades/u);
  fijarIdioma('es');
});

test('sin recibo ni decisión de programación no atribuye evidencia que falta, ES y CA', (t) => {
  instalar(t);
  const nodo = document.createElement('div');
  const vigilante = {
    version: 1,
    areas: [
      {
        clave: 'lectura-datos',
        estado: 'incidencia',
        motivo: 'sin_observacion_correlacionada',
        observadoEn: 1_700_000_000_000,
      },
    ],
    origenDatos: 'recibo',
    evaluadoEn: 1_700_000_000_000,
    pulsoContinuo: 'no-instrumentado',
    entregaActiva: 'sin-observacion-actual',
    revision: 1,
    incidencias: [],
    fechaDatos: [],
    ultimoTrabajo: null,
  } as const;
  fijarIdioma('es');
  pintarVigilante(nodo, vigilante, null, null);
  assert.doesNotMatch(nodo.textContent ?? '', /La evaluación usa un recibo/u);
  assert.match(nodo.textContent ?? '', /No se ha evaluado la programación/u);
  fijarIdioma('ca');
  pintarVigilante(nodo, vigilante, null, null);
  assert.doesNotMatch(nodo.textContent ?? '', /L’avaluació fa servir un rebut/u);
  assert.match(nodo.textContent ?? '', /No s’ha avaluat la programació/u);
  fijarIdioma('es');
});

test('las acciones distinguen programación de mantenimiento del recibo', (t) => {
  instalar(t);
  fijarIdioma('es');
  const nodo = document.createElement('div');
  const comun = {
    estado: 'incidencia',
    observadoEn: 1_700_000_000_000,
    evaluadoEn: 1_700_000_000_000,
    origen: 'recibo',
  } as const;
  const decisiones = [
    { ...comun, id: 1, clave: 'programador', motivo: 'evento_esperado_sin_registro' },
    { ...comun, id: 2, clave: 'lectura-datos', motivo: 'observacion_de_mantenimiento_antigua' },
  ];
  pintarVigilante(nodo, null, { version: 1, revision: 2, decisiones, siguiente: null }, null);
  assert.match(nodo.textContent ?? '', /Revisa la programación/u);
  assert.match(nodo.textContent ?? '', /Revisa el mantenimiento y su recibo/u);
  assert.doesNotMatch(nodo.textContent ?? '', /lectura local/u);
});

test('cada fila del historial conserva su procedencia y fecha de dato tiene etiqueta propia', (t) => {
  instalar(t);
  fijarIdioma('es');
  const nodo = document.createElement('div');
  const comun = {
    estado: 'incidencia',
    motivo: 'comprobacion_vencida',
    observadoEn: 1_700_000_000_000,
    evaluadoEn: 1_700_000_000_000,
  } as const;
  const historial = {
    version: 1,
    revision: 2,
    decisiones: [
      { ...comun, id: 1, clave: 'uno', origen: 'recibo' },
      { ...comun, id: 2, clave: 'dos', origen: 'lectura-local' },
      { ...comun, id: 3, clave: 'tres', origen: 'no-registrado' },
    ],
    siguiente: null,
  } as const;
  const vigilante = {
    version: 1,
    areas: [],
    origenDatos: 'recibo',
    evaluadoEn: 1_700_000_000_000,
    pulsoContinuo: 'no-instrumentado',
    entregaActiva: 'sin-observacion-actual',
    revision: 2,
    incidencias: [],
    fechaDatos: [{ fuente: 'uno', fecha: '2026-01-01' }],
    ultimoTrabajo: null,
  } as const;
  pintarVigilante(nodo, vigilante, historial, null);
  assert.match(nodo.textContent ?? '', /Origen: recibo de mantenimiento/u);
  assert.match(nodo.textContent ?? '', /Origen: lectura local/u);
  assert.match(nodo.textContent ?? '', /Origen no registrado/u);
  assert.match(nodo.textContent ?? '', /Fecha de los datos de uno: 2026-01-01/u);
});
