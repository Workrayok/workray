/** Runtime y binding DO reales con SQLite local; ningún transporte sale a la red. */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test, { type TestContext } from 'node:test';
import { PLAZO_PANEL_MS } from '../../src/administracion/http.ts';
import { CABECERA_CONTRATO, CONTRATO_API } from '../../src/api/metadatos-http.ts';
import type { VariablesDelEntorno } from '../../src/comun/entorno.ts';
import { ESTADO_HTTP } from '../../src/comun/estados-http.ts';
import { IDENTIDAD_WEB } from '../../src/comun/identidad-web.ts';
import { AccesoPublicoDurable, type EstadoAccesoPublicoDurable } from '../../src/plataforma/acceso-publico/durable.ts';
import type { ValorSql } from '../../src/plataforma/acceso-publico/sqlite.ts';
import worker from '../../src/plataforma/cloudflare/worker.ts';

const ORIGEN = 'https://panel.example';
const TAM_SHA = 40;
const MINUTO_MS = 60_000;
const CONFIGURACION_ACTUALIZACION = JSON.stringify({
  version: 1,
  confianza: {
    audiencia: `${ORIGEN}/mantenimiento/resultado`,
    repositorioId: '123',
    propietarioId: '456',
    ref: 'refs/heads/main',
    workflowRef: 'equipo/fuente/.github/workflows/actualizar.yml@refs/heads/main',
    sha: 'a'.repeat(TAM_SHA),
    workflowSha: 'b'.repeat(TAM_SHA),
  },
  destino: { propietario: 'equipo', repositorio: 'fuente', workflow: 'actualizar.yml', ref: 'main' },
});
function eventoActual() {
  const scheduledTime = Math.floor(Date.now() / MINUTO_MS) * MINUTO_MS;
  const fecha = new Date(scheduledTime);
  return { scheduledTime, cron: `${fecha.getUTCMinutes()} ${fecha.getUTCHours()} * * *` };
}
function solicitud(ruta: string, method = 'GET') {
  return new Request(`${ORIGEN}${ruta}`, { method, headers: { [CABECERA_CONTRATO]: String(CONTRATO_API) } });
}
function variablesFixture(cambios: VariablesDelEntorno) {
  return {
    FARO_ADMINISTRACION: 'si',
    FARO_ADMIN_ORIGEN: ORIGEN,
    FARO_ADMIN_ACCESS_EQUIPO: 'equipo-prueba',
    FARO_ADMIN_ACCESS_AUD: 'panel',
    FARO_SECRETO_FIRMA: 'firma-sintetica-privada-de-mas-de-treinta-y-dos-caracteres',
    FARO_ACTUALIZACION_GITHUB: CONFIGURACION_ACTUALIZACION,
    FARO_ACTUALIZACION_GITHUB_TOKEN: 'token-sintetico',

    ...cambios,
  };
}
function estadoSqlite(db: DatabaseSync): EstadoAccesoPublicoDurable {
  return {
    storage: {
      sql: {
        exec: (sentencia: string, ...valores: ValorSql[]) => ({ toArray: () => db.prepare(sentencia).all(...valores) }),
      },
      transactionSync: <T>(accion: () => T): T => {
        db.exec('BEGIN IMMEDIATE');
        try {
          const resultado = accion();
          db.exec('COMMIT');
          return resultado;
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
      },
    },
  };
}
function fixture(t: TestContext, cambios: VariablesDelEntorno = {}) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const rutas: string[] = [];
  const variables = variablesFixture(cambios);
  const estado = estadoSqlite(db);
  const esperar = { antes: async (_ruta: string) => {} };
  let durable: AccesoPublicoDurable | undefined;
  const espacio = {
    idFromName: (nombre: string) => nombre,
    get: () => ({
      fetch: async (peticion: Request) => {
        const ruta = new URL(peticion.url).pathname;
        rutas.push(ruta);
        await esperar.antes(ruta);
        durable ??= new AccesoPublicoDurable(estado, variables);
        return durable.fetch(peticion);
      },
    }),
  };
  const env = {
    ...variables,
    REGISTRO_SOCIOS: espacio,
    ASSETS: { fetch: async () => new Response('estático', { status: ESTADO_HTTP.noEncontrado }) },
  };
  return { db, rutas, env, esperar };
}

test('scheduled ausente/OFF no prepara autoridad, incluso con administración y ejecutor defectuosos', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => assert.fail('No usar red'));
  const evento = eventoActual();
  for (const cambio of [
    {},
    { FARO_ACTUALIZACION_PROGRAMADA: JSON.stringify({ version: 1, habilitada: false, cron: evento.cron }) },
  ]) {
    const f = fixture(t, { ...cambio, FARO_ADMINISTRACION: 'rota', FARO_ACTUALIZACION_GITHUB: '{' });
    let sinReintentos = 0;
    await worker.scheduled(
      {
        ...evento,
        noRetry: () => {
          sinReintentos++;
        },
      },
      f.env,
    );
    assert.equal(sinReintentos, 1);
    assert.equal(f.rutas.length, 0);
    assert.equal((await worker.fetch(solicitud('/inicio.html'), f.env)).status, ESTADO_HTTP.noEncontrado);
  }
});

test('configuración programada inválida falla con error neutral y conserva fetch, salud y datos sin trabajos', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => assert.fail('No usar red'));
  const registro = t.mock.method(console, 'error', () => {});
  const f = fixture(t, { FARO_ACTUALIZACION_PROGRAMADA: '{SECRETO-NO-IMPRIMIR' });
  await assert.rejects(worker.scheduled(eventoActual(), f.env), {
    message: 'La actualización programada no está disponible',
    cause: { fase: 'configuración' },
  });
  assert.deepEqual(
    registro.mock.calls.map((c) => c.arguments),
    [['Lightkeeper: la actualización programada ha fallado.', { fase: 'configuración' }]],
  );
  assert.equal(f.rutas.length, 0);
  assert.equal((await worker.fetch(solicitud('/inicio.html'), f.env)).status, ESTADO_HTTP.noEncontrado);
  assert.equal((await worker.fetch(solicitud('/api/salud'), f.env)).status, ESTADO_HTTP.correcto);
  assert.equal(f.db.prepare("SELECT name FROM sqlite_master WHERE name='administracion_trabajo'").get(), undefined);
  assert.ok(f.rutas.every((ruta) => !ruta.startsWith('/trabajos/')));
});

test('scheduled real prepara autoridad compartida sin sesión ni activación habilitada; duplicados despachan una vez', async (t) => {
  const evento = eventoActual();
  const f = fixture(t, {
    FARO_ACTUALIZACION_PROGRAMADA: JSON.stringify({ version: 1, habilitada: true, cron: evento.cron }),
  });
  const despachos: unknown[] = [];
  t.mock.method(
    globalThis,
    'fetch',
    async (entrada: Parameters<typeof fetch>[0], opciones?: Parameters<typeof fetch>[1]) => {
      const peticion = new Request(entrada, opciones);
      assert.equal(
        peticion.url,
        'https://api.github.com/repos/equipo/fuente/actions/workflows/actualizar.yml/dispatches',
      );
      assert.equal(peticion.headers.get('user-agent'), IDENTIDAD_WEB['User-Agent']);
      despachos.push(await peticion.json());
      return Response.json({
        workflow_run_id: 789,
        run_url: 'https://api.github.com/repos/equipo/fuente/actions/runs/789',
        html_url: 'https://github.com/equipo/fuente/actions/runs/789',
      });
    },
  );
  await Promise.all([worker.scheduled(evento, f.env), worker.scheduled(evento, f.env)]);
  assert.equal(despachos.length, 1);
  const despacho = despachos[0] as { inputs: { accion: string } };
  assert.equal(despacho.inputs.accion, 'comprobar-programada');
  assert.equal(f.db.prepare('SELECT huella_sesion FROM administracion_sesion').get()?.huella_sesion, null);
  assert.ok(f.db.prepare("SELECT name FROM sqlite_master WHERE name='administracion_activacion'").get());
  assert.equal((await worker.fetch(solicitud('/api/salud'), f.env)).status, ESTADO_HTTP.correcto);
  for (const ruta of ['/mantenimiento/programada', '/mantenimiento/scheduled', '/mantenimiento/programada/']) {
    assert.equal((await worker.fetch(solicitud(ruta, 'POST'), f.env)).status, ESTADO_HTTP.noEncontrado);
  }
  assert.equal(despachos.length, 1);
});

test('cron o instante discordante se rechaza antes del binding y de cualquier despacho', async (t) => {
  const evento = eventoActual();
  const f = fixture(t, {
    FARO_ACTUALIZACION_PROGRAMADA: JSON.stringify({ version: 1, habilitada: true, cron: evento.cron }),
  });
  t.mock.method(globalThis, 'fetch', async () => assert.fail('No despachar'));
  for (const entrada of [
    { ...evento, cron: '00 0 * * *' },
    { ...evento, scheduledTime: evento.scheduledTime + 1 },
  ]) {
    await assert.rejects(worker.scheduled(entrada, f.env), /La actualización programada no está disponible/);
  }
  assert.equal(f.rutas.length, 0);
});

test('plazo del evento incluye montaje previo del panel y bloquea efectos tardíos', async (t) => {
  const evento = eventoActual();
  const f = fixture(t, {
    FARO_ACTUALIZACION_PROGRAMADA: JSON.stringify({ version: 1, habilitada: true, cron: evento.cron }),
  });
  t.mock.method(globalThis, 'fetch', async () => assert.fail('No despachar'));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const continuar = Promise.withResolvers<void>();
  const iniciado = Promise.withResolvers<void>();
  f.esperar.antes = async (ruta) => {
    if (ruta === '/panel/preparar') {
      iniciado.resolve();
      await continuar.promise;
    }
  };
  const pendiente = worker.scheduled(evento, f.env);
  const rechazo = assert.rejects(pendiente, /La actualización programada no está disponible/);
  await iniciado.promise;
  t.mock.timers.tick(PLAZO_PANEL_MS + 1);
  await rechazo;
  continuar.resolve();
  await new Promise<void>((resolver) => setImmediate(resolver));
  assert.ok(f.rutas.every((ruta) => !ruta.startsWith('/trabajos/') && !ruta.startsWith('/activacion/')));
});
