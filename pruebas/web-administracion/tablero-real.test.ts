import './idiomas.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { EstadoClientePanel } from '../../web/administracion/cliente.js';
import { resumirTablero } from '../../web/administracion/tablero-real.js';
import { instantaneaSalud } from '../ayudas/salud-datos.ts';
import { activarIdiomaPanel } from './idiomas.ts';
import { fijarReloj } from './reloj-fijo.ts';

const CUATRO_TARJETAS = 4;
// La publicación de los datos está apagada en Workray (acciones-del-panel.js); estas pruebas la encienden para fijar su
// tarjeta. Que, apagada, el tablero no la ofrece se prueba en acciones-apagadas.test.ts.
const CON_PUBLICACION = { actualizacion: false, activacion: true, avisos: false };
function activa(): Extract<EstadoClientePanel, { estado: 'activa' }> {
  return {
    estado: 'activa',
    ocupado: false,
    conflicto: false,
    aviso: null,
    datos: null,
    trabajos: null,
    activacion: null,
    sesion: { estado: 'activa', iniciadaEn: 1, ultimaActividadEn: 1, caducaPorInactividadEn: 2, caducaAbsolutaEn: 3 },
    controles: { version: 2, revision: 1, api: 'habilitada', mcp: true, a2a: false },
  };
}
test('cuatro tarjetas distinguen sesión, controles confirmados y lecturas aún no realizadas', () => {
  activarIdiomaPanel('es');
  const tarjetas = resumirTablero(activa(), false, CON_PUBLICACION);
  assert.equal(tarjetas.length, CUATRO_TARJETAS);
  assert.match(tarjetas[0]?.estado ?? '', /activa/i);
  assert.match(tarjetas[1]?.estado ?? '', /2 de 3/i);
  assert.match(tarjetas[2]?.estado ?? '', /sin comprobar/i);
  assert.match(tarjetas[3]?.estado ?? '', /sin comprobar/i);
});
test('sin conexión o con controles pendientes no afirma que están confirmados', () => {
  activarIdiomaPanel('es');
  const incierta = resumirTablero({ ...activa(), controlesPendientes: true }, false, CON_PUBLICACION);
  assert.match(incierta[1]?.estado ?? '', /confirmar/i);
  assert.doesNotMatch(incierta[1]?.estado ?? '', /2 de 3/i);
  const offline = resumirTablero(activa(), true, CON_PUBLICACION);
  assert.match(offline[0]?.estado ?? '', /conexión/i);
  assert.doesNotMatch(offline[1]?.estado ?? '', /2 de 3/i);
});
test('las fuentes y activación reflejan la observación sin afirmar que está desplegada', () => {
  activarIdiomaPanel('es');
  const estado: EstadoClientePanel = {
    ...activa(),
    datos: instantaneaSalud(),
    activacion: { version: 1, revision: 0, ultimaActivacion: null },
  };
  const tarjetas = resumirTablero(estado, false, CON_PUBLICACION);
  assert.doesNotMatch(tarjetas[2]?.estado ?? '', /sin comprobar/i);
  assert.match(tarjetas[3]?.estado ?? '', /sin registro/i);
  activarIdiomaPanel('ca');
  assert.match(resumirTablero(estado, false, CON_PUBLICACION)[0]?.estado ?? '', /sessió activa/i);
});

test('el tablero usa la sesión recibida, no consulta por su cuenta y borra datos al perder la sesión', async (t) => {
  const { prepararPanel } = await import('./panel-dom.ts');
  const p = await prepararPanel(t);
  const antes = [...p.llamadas];
  p.publicar(activa());
  assert.match(p.campo('tablero-salud').textContent, /2 de 3 activas/);
  assert.deepEqual(p.llamadas, antes);
  p.publicar({ estado: 'sustituida', aviso: 'sesion_sustituida' });
  assert.match(p.campo('tablero-salud').textContent, /Sesión sustituida/);
  assert.doesNotMatch(p.campo('tablero-salud').textContent, /2 de 3 activas/);
});

test('la fecha mostrada procede del registro y no afirma que la versión esté sirviendo', (t) => {
  fijarReloj(t);
  activarIdiomaPanel('es');
  const fecha = Date.parse('2026-10-17T12:00:00Z');
  const estado: EstadoClientePanel = {
    ...activa(),
    activacion: {
      version: 1,
      revision: 1,
      ultimaActivacion: {
        solicitudId: '11111111-1111-4111-8111-111111111111',
        revisionReserva: 1,
        fase: 'confirmada',
        dosServicios: true,
        motivoAbandono: null,
        reintento: null,
        datosSinPublicarDesde: null,
        cierre: null,
        motivoDetenida: null,
        servidoDetenida: null,
        creadoEn: fecha,
        actualizadoEn: fecha,
        versionId: '22222222-2222-4222-8222-222222222222',
        deploymentId: '33333333-3333-4333-8333-333333333333',
        error: null,
      },
    },
  };
  const actualizacion = resumirTablero(estado, false, CON_PUBLICACION)[3]?.estado ?? '';
  // Hora de Cataluña (CEST el 17/10) y sin la UTC, que queda para el detalle técnico.
  assert.match(actualizacion, /hace 28 días, el 17 oct. 2026 a las 14:00/);
  assert.doesNotMatch(actualizacion, /UTC|T12:00/);
  assert.match(actualizacion, /según el registro/);
  assert.doesNotMatch(actualizacion, /versión activa|sirviendo/i);
});
