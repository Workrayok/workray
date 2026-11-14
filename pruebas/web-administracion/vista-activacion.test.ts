import './idiomas.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { EstadoClientePanel } from '../../web/administracion/cliente.js';
import type { EstadoActivacion } from '../../web/administracion/estado-activacion.js';
import { mostrarEstadoActivacion } from '../../web/administracion/vista-activacion.js';
import { html, instalar, nodo } from '../web-informe-lectura/dom-doble.ts';
import { prepararPanel } from './panel-dom.ts';

const INICIO = Date.parse('2026-10-17T12:00:00Z');
const INACTIVIDAD = 900_000;
const ABSOLUTA = 28_800_000;
function registro(fase: NonNullable<EstadoActivacion['ultimaActivacion']>['fase']): EstadoActivacion {
  return {
    version: 1,
    revision: 1,
    ultimaActivacion: {
      solicitudId: '00000000-0000-4000-8000-000000000001',
      revisionReserva: 1,
      fase,
      creadoEn: INICIO,
      actualizadoEn: INICIO,
      versionId: fase === 'confirmada' ? 'version-registrada' : null,
      deploymentId: fase === 'confirmada' ? 'despliegue-registrado' : null,
      error: fase === 'rechazada' ? 'despliegue_no_admitido' : null,
    },
  };
}
function activa(activacion: EstadoActivacion | null = null, ocupado = false): EstadoClientePanel {
  return {
    estado: 'activa',
    ocupado,
    conflicto: false,
    aviso: null,
    datos: null,
    trabajos: null,
    activacion,
    sesion: {
      estado: 'activa',
      iniciadaEn: INICIO,
      ultimaActividadEn: INICIO,
      caducaPorInactividadEn: INICIO + INACTIVIDAD,
      caducaAbsolutaEn: INICIO + ABSOLUTA,
    },
    controles: {
      version: 2,
      revision: 0,
      api: 'deshabilitada',
      mcp: false,
      a2a: false,
    },
  };
}

test('activación solo se consulta con el control explícito; ocupación y sesión retirada bloquean la lectura', async (t) => {
  const p = await prepararPanel(t);
  assert.equal(p.campo('activacion').hidden, true);
  p.publicar(activa());
  assert.equal(p.campo('consultar-activacion').disabled, false);
  assert.match(p.campo('estado-activacion').textContent, /Consulta el registro/);
  p.tick();
  p.tick();
  assert.equal(p.llamadas.includes('activacion'), false);
  p.campo('consultar-activacion').dispatchEvent(new Event('click'));
  assert.equal(p.llamadas.at(-1), 'activacion');
  const total = p.llamadas.length;
  p.publicar(activa(registro('confirmada'), true));
  assert.equal(p.campo('consultar-activacion').disabled, true);
  p.campo('consultar-activacion').dispatchEvent(new Event('click'));
  assert.equal(p.llamadas.length, total);
  assert.match(p.campo('estado-activacion').textContent, /confirmada en el registro/);
  p.publicar({ estado: 'sustituida', aviso: 'sesion_sustituida' });
  assert.equal(p.campo('activacion').hidden, true);
  assert.equal(p.campo('estado-activacion').textContent, '');
  p.campo('consultar-activacion').dispatchEvent(new Event('click'));
  assert.equal(p.llamadas.length, total);
});

test('registro vacío y lectura fallida se distinguen sin conservar una activación como actual', async (t) => {
  const p = await prepararPanel(t);
  p.publicar(activa({ version: 1, revision: 0, ultimaActivacion: null }));
  assert.match(p.campo('estado-activacion').textContent, /No hay activaciones registradas/);
  p.publicar(activa(registro('confirmada')));
  assert.match(p.campo('estado-activacion').textContent, /Versión registrada: version-registrada/);
  p.publicar({ ...activa(), aviso: 'activacion_no_disponible' });
  assert.match(p.campo('estado').textContent, /No se ha podido consultar el registro/);
  assert.doesNotMatch(p.campo('estado-activacion').textContent, /version-registrada|confirmada/);
  p.ventana.dispatchEvent(new Event('offline'));
  assert.equal(p.campo('estado-activacion').textContent, '');
});

test('cada fase refleja evidencia registrada y mantiene explícito el límite de la consulta', (t) => {
  instalar(t);
  const destino = nodo('div');
  for (const fase of [
    'reservada',
    'preparada',
    'subiendo',
    'subida',
    'promoviendo',
    'confirmada',
    'rechazada',
  ] as const) {
    mostrarEstadoActivacion(html(destino), registro(fase));
    const detalle = destino.querySelector('details');
    assert.ok(detalle);
    assert.match(detalle.textContent, new RegExp(`fase${fase}`));
    assert.match(detalle.textContent, /creadoEn1792238400000/);
    assert.match(destino.textContent, /Solicitud: 00000000-0000-4000-8000-000000000001/);
    assert.match(destino.textContent, /Último cambio registrado: 2026-10-17T12:00:00.000Z/);
    assert.match(destino.textContent, /no comprueba qué versión se sirve ahora ni confirma que todas las fuentes/);
    assert.doesNotMatch(destino.textContent, /Todo actualizado|Versión activa:/);
    if (fase === 'confirmada') {
      assert.match(destino.textContent, /Activación confirmada en el registro/);
      assert.match(destino.textContent, /Despliegue registrado: despliegue-registrado/);
    } else if (fase === 'rechazada') {
      assert.match(destino.textContent, /Activación rechazada.*despliegue no ha sido admitido/);
    } else {
      assert.match(destino.textContent, /Todavía no consta una activación confirmada/);
    }
  }
});

test('fechas no representables y texto de versión se presentan sin ejecutar HTML', (t) => {
  instalar(t);
  const destino = nodo('div');
  const base = registro('confirmada');
  assert.ok(base.ultimaActivacion);
  mostrarEstadoActivacion(html(destino), {
    ...base,
    ultimaActivacion: {
      ...base.ultimaActivacion,
      actualizadoEn: Number.MAX_SAFE_INTEGER,
      versionId: '<img src=x onerror=alert(1)>',
    },
  });
  assert.match(destino.textContent, /Fecha no representable/);
  assert.match(destino.textContent, /<img src=x/);
  assert.equal(destino.querySelector('img'), null);
});
