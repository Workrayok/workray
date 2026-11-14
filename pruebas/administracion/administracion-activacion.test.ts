/** Autoridad real SQLite y protocolo del binding, sin red ni despliegue Cloudflare. */
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test, { type TestContext } from 'node:test';
import {
  type AlmacenActivacion,
  type AlmacenRecuperacionActivacion,
  type EstadoActivacionPrivado,
  type EvidenciaActivacion,
  type EvidenciaIntentoActivacionCompletado,
  leerEstadoActivacionPrivado,
  leerRegistroPasoActivacion,
  type PasoActivacion,
  type SolicitudActivacion,
} from '../../src/administracion/activacion.ts';
import type { PoliticaControles } from '../../src/administracion/controles.ts';
import type { IdentidadEjecucionGitHub } from '../../src/administracion/oidc-github.ts';
import type { AlmacenPreparacionPanel } from '../../src/administracion/sesion.ts';
import type { AlmacenTrabajosActualizacion } from '../../src/administracion/trabajos.ts';
import { MAX_MENSAJE_ACTIVACION_DURABLE } from '../../src/plataforma/acceso-publico/activacion-durable.ts';
import {
  AccesoPublicoDurable,
  AlmacenPublicoDurable,
  AlmacenPublicoNoDisponible,
  type EstadoAccesoPublicoDurable,
} from '../../src/plataforma/acceso-publico/durable.ts';
import { crearAlmacenPublicoNode } from '../../src/plataforma/acceso-publico/node.ts';
import { AlmacenSesionPanelSqlite } from '../../src/plataforma/acceso-publico/sesion-sqlite.ts';
import { AlmacenPublicoSqlite, type SqlAccesoPublico } from '../../src/plataforma/acceso-publico/sqlite.ts';
import { sembrarSocioPersistido } from '../ayudas/registro-persistido-anterior.ts';

const ID = '11111111-1111-4111-8111-111111111111';
const OTRO_ID = '22222222-2222-4222-8222-222222222222';
const VERSION = '33333333-3333-4333-8333-333333333333';
const DESPLIEGUE = '44444444-4444-4444-8444-444444444444';
const TAM_SHA = 40;
const TAM_HASH = 64;
const TAM_PAQUETE = 16;
const TAM_JTI = 22;
const SEGUNDO = 1000;
const VALIDEZ_S = 600;
const HTTP_INVALIDO = 400;
const ENTORNO = {};
const ACCESO = { huellaSesion: 'a'.repeat(TAM_HASH), huellaPrincipal: 'b'.repeat(TAM_HASH) };
const CONFIANZA = {
  audiencia: 'https://recibos.prueba',
  repositorioId: '101',
  propietarioId: '102',
  ref: 'refs/heads/main',
  workflowRef: 'equipo/fuente/.github/workflows/actualizar.yml@refs/heads/main',
  sha: 'a'.repeat(TAM_SHA),
  workflowSha: 'b'.repeat(TAM_SHA),
};
const POLITICA: PoliticaControles = {
  version: 2,
  api: 'deshabilitada',
  mcp: false,
  a2a: false,
};
const EVIDENCIA: EvidenciaActivacion = {
  sha256Indice: 'a'.repeat(TAM_HASH),
  sha256ManifiestoWeb: 'b'.repeat(TAM_HASH),
  generacion: { revisionCodigo: CONFIANZA.sha, sha256Manifiesto: 'c'.repeat(TAM_HASH) },
  artefacto: {
    revisionCodigo: CONFIANZA.sha,
    huellaPaquete: 'd'.repeat(TAM_PAQUETE),
    sha256Artefacto: 'e'.repeat(TAM_HASH),
  },
  anterior: { versionId: ID, deploymentId: OTRO_ID },
};
const SOLICITUD: SolicitudActivacion = { solicitudId: ID, revisionReserva: 1, runId: '123', revisionEsperada: 0 };
type Backend = AlmacenActivacion & AlmacenTrabajosActualizacion & AlmacenPreparacionPanel;
function identidad(runId = '123'): IdentidadEjecucionGitHub {
  const { audiencia: _audiencia, ...pins } = CONFIANZA;
  const ahora = Math.floor(Date.now() / SEGUNDO);
  return { ...pins, runId, runAttempt: '1', jti: 'identidad-sintetica', emitidoEn: ahora, caducaEn: ahora + VALIDEZ_S };
}
function transaccion<T>(db: DatabaseSync, accion: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const valor = accion();
    db.exec('COMMIT');
    return valor;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
function motor(db: DatabaseSync): SqlAccesoPublico {
  return {
    filas: (sql, ...valores) => db.prepare(sql).all(...valores),
    ejecutar: (sql, ...valores) => {
      db.prepare(sql).run(...valores);
    },
    transaccion: (accion) => transaccion(db, accion),
  };
}
function sqlFixture(t: TestContext) {
  const db = new DatabaseSync(':memory:');
  const sql = motor(db);
  const publico = new AlmacenPublicoSqlite(sql, { maxClientes: 2 });
  const backend = new AlmacenSesionPanelSqlite(sql);
  t.after(() => db.close());
  return { db, sql, publico, backend };
}
async function preparar(backend: Backend) {
  await backend.prepararPanel(POLITICA);
  await backend.prepararTrabajos();
  await backend.prepararActivacion();
  await backend.abrirSesion(ACCESO);
}
async function construir(backend: Backend, solicitudId = ID, runId = '123') {
  const revisionEsperada = (await backend.leerTrabajoPrivado()).revision;
  const reserva = await backend.reservarTrabajoDeSesion(
    ACCESO,
    { solicitudId, revisionEsperada, accion: 'actualizar-datos' },
    CONFIANZA,
  );
  assert.ok('trabajos' in reserva && reserva.trabajos.ultimoTrabajo);
  assert.equal(reserva.estado, 'nueva');
  const referencia = { solicitudId, revisionReserva: reserva.trabajos.ultimoTrabajo.revisionReserva };
  await backend.confirmarInicio({ ...referencia, accion: 'actualizar-datos' }, identidad(runId));
  await backend.registrarRecibo(
    {
      ...referencia,
      accion: 'actualizar-datos',
      resultado: 'validado',
      veredicto: 'verde',
      terminadoEn: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
      huellaPaquete: EVIDENCIA.artefacto.huellaPaquete,
      error: null,
    },
    'f'.repeat(TAM_HASH),
    identidad(runId),
  );
  return { ...referencia, runId, revisionEsperada: (await backend.leerActivacionPrivada()).revision };
}
async function paso(backend: AlmacenActivacion, p: PasoActivacion, solicitud = SOLICITUD) {
  const revisionEsperada = (await backend.leerActivacionPrivada()).revision;
  return backend.registrarPasoActivacion({ ...solicitud, revisionEsperada, paso: p }, identidad(solicitud.runId));
}

test('preparación es aditiva, explícita y no reconstruye una autoridad perdida', async (t) => {
  const f = sqlFixture(t);
  await assert.rejects(f.backend.prepararActivacion());
  await f.backend.prepararPanel(POLITICA);
  await assert.rejects(f.backend.prepararActivacion());
  await f.backend.prepararTrabajos();
  await f.backend.prepararActivacion();
  assert.deepEqual(await f.backend.leerActivacionPrivada(), { version: 1, revision: 0, ultimaActivacion: null });
  await f.backend.prepararActivacion();
  f.db.exec('DROP TABLE administracion_activacion');
  await assert.rejects(f.backend.prepararActivacion());
  assert.equal(f.db.prepare("SELECT name FROM sqlite_master WHERE name='administracion_activacion'").get(), undefined);
});

test('dos conexiones Node reservan una vez y persisten incertidumbre sin volver a autorizar upload', async (t) => {
  const temporal = mkdtempSync(join(realpathSync(tmpdir()), 'activacion-node-'));
  const opciones = { archivo: join(temporal, 'autoridad.sqlite'), maxClientes: 2 };
  let a = crearAlmacenPublicoNode(opciones);
  const b = crearAlmacenPublicoNode(opciones);
  t.after(() => {
    a.close();
    b.close();
    rmSync(temporal, { recursive: true });
  });
  const backend = a.sesion as AlmacenSesionPanelSqlite;
  await preparar(backend);
  await construir(backend);
  const reservas = await Promise.all([
    a.activacion.reservarActivacion(SOLICITUD, identidad()),
    b.activacion.reservarActivacion(SOLICITUD, identidad()),
  ]);
  assert.deepEqual(reservas.map((r) => r.estado).sort(), ['aplicado', 'repetido']);
  assert.equal((await paso(a.activacion, { tipo: 'preparar', evidencia: EVIDENCIA })).estado, 'aplicado');
  const registro = { ...SOLICITUD, revisionEsperada: 2, paso: { tipo: 'subiendo' } } as const;
  const subidas = await Promise.all([
    a.activacion.registrarPasoActivacion(registro, identidad()),
    b.activacion.registrarPasoActivacion(registro, identidad()),
  ]);
  assert.deepEqual(subidas.map((r) => r.estado).sort(), ['aplicado', 'repetido']);
  const antes = await a.activacion.leerActivacionPrivada();
  a.close();
  a = crearAlmacenPublicoNode(opciones);
  assert.deepEqual(await a.activacion.leerActivacionPrivada(), antes);
  assert.equal((await a.activacion.registrarPasoActivacion(registro, identidad())).estado, 'repetido');
  assert.equal((await paso(a.activacion, { tipo: 'rechazar', error: 'despliegue_no_admitido' })).estado, 'conflicto');
  assert.deepEqual(await a.activacion.leerActivacionPrivada(), antes);
});

test('la instantánea permanece aunque se construya después; fases fijan versión y cotejan evidencia servida', async (t) => {
  const { backend } = sqlFixture(t);
  await preparar(backend);
  await construir(backend);
  await backend.reservarActivacion(SOLICITUD, identidad());
  const instantanea = (await backend.leerActivacionPrivada()).ultimaActivacion?.trabajo;
  const nueva = await construir(backend, OTRO_ID, '124');
  assert.equal((await backend.reservarActivacion(nueva, identidad('124'))).estado, 'ocupado');
  assert.deepEqual((await backend.leerActivacionPrivada()).ultimaActivacion?.trabajo, instantanea);
  const pasos: PasoActivacion[] = [
    { tipo: 'preparar', evidencia: EVIDENCIA },
    { tipo: 'subiendo' },
    { tipo: 'subida', versionId: VERSION },
    { tipo: 'promoviendo' },
  ];
  for (const p of pasos) {
    assert.equal((await paso(backend, p)).estado, 'aplicado');
  }
  const confirmar = {
    tipo: 'confirmada',
    versionId: VERSION,
    deploymentId: DESPLIEGUE,
    sha256ManifiestoWeb: EVIDENCIA.sha256ManifiestoWeb,
  } as const;
  assert.equal((await paso(backend, { ...confirmar, versionId: ID })).estado, 'conflicto');
  assert.equal((await paso(backend, { ...confirmar, sha256ManifiestoWeb: 'c'.repeat(TAM_HASH) })).estado, 'conflicto');
  const resultado = await paso(backend, confirmar);
  assert.equal(resultado.estado, 'aplicado');
  assert.equal(resultado.activacion.ultimaActivacion?.fase, 'confirmada');
  assert.equal(
    (await backend.reservarActivacion({ ...nueva, revisionEsperada: resultado.activacion.revision }, identidad('124')))
      .estado,
    'aplicado',
  );
});

test('solo último validado moderno, misma run y pins frescos pueden reservar o avanzar', async (t) => {
  const { backend, db } = sqlFixture(t);
  await preparar(backend);
  assert.equal((await backend.reservarActivacion(SOLICITUD, identidad())).estado, 'conflicto');
  await construir(backend);
  const ahora = Math.floor(Date.now() / SEGUNDO);
  const identidades = [
    { ...identidad(), runId: '999' },
    { ...identidad(), runAttempt: '2' },
    { ...identidad(), sha: 'c'.repeat(TAM_SHA) },
    { ...identidad(), workflowSha: 'c'.repeat(TAM_SHA) },
    { ...identidad(), caducaEn: ahora - 1 },
    { ...identidad(), emitidoEn: ahora - VALIDEZ_S - 1 },
  ];
  for (const i of identidades) {
    assert.equal((await backend.reservarActivacion(SOLICITUD, i)).estado, 'conflicto');
  }
  await backend.reservarActivacion(SOLICITUD, identidad());
  const antes = await backend.leerActivacionPrivada();
  for (const i of identidades) {
    assert.equal(
      (
        await backend.registrarPasoActivacion(
          { ...SOLICITUD, revisionEsperada: antes.revision, paso: { tipo: 'preparar', evidencia: EVIDENCIA } },
          i,
        )
      ).estado,
      'conflicto',
    );
  }
  assert.deepEqual(await backend.leerActivacionPrivada(), antes);
  assert.equal((await paso(backend, { tipo: 'rechazar', error: 'candidato_no_verificable' })).estado, 'aplicado');
  const nueva = await construir(backend, OTRO_ID, '124');
  assert.equal(
    (await backend.reservarActivacion({ ...SOLICITUD, revisionEsperada: nueva.revisionEsperada }, identidad())).estado,
    'conflicto',
  );
  const fila = db.prepare('SELECT documento FROM administracion_trabajo').get();
  assert.ok(typeof fila?.documento === 'string');
  const legado = JSON.parse(fila.documento);
  legado.version = 1;
  delete legado.ultimoTrabajo.protocoloInicio;
  delete legado.ultimoTrabajo.inicioConfirmado;
  db.prepare('UPDATE administracion_trabajo SET documento=?').run(JSON.stringify(legado));
  assert.equal((await backend.reservarActivacion(nueva, identidad('124'))).estado, 'conflicto');
});

test('rechazo demostrable antes de efectos cierra; código/paquete ajenos no se fijan', async (t) => {
  const { backend } = sqlFixture(t);
  await preparar(backend);
  await construir(backend);
  await backend.reservarActivacion(SOLICITUD, identidad());
  const evidenciaAjena = {
    ...EVIDENCIA,
    artefacto: { ...EVIDENCIA.artefacto, huellaPaquete: 'a'.repeat(TAM_PAQUETE) },
  };
  assert.equal((await paso(backend, { tipo: 'preparar', evidencia: evidenciaAjena })).estado, 'conflicto');
  assert.equal((await paso(backend, { tipo: 'subiendo' })).estado, 'conflicto');
  assert.equal((await paso(backend, { tipo: 'preparar', evidencia: EVIDENCIA })).estado, 'aplicado');
  const rechazo = {
    ...SOLICITUD,
    revisionEsperada: 2,
    paso: { tipo: 'rechazar', error: 'despliegue_no_admitido' },
  } as const;
  assert.equal((await backend.registrarPasoActivacion(rechazo, identidad())).estado, 'aplicado');
  assert.equal((await backend.registrarPasoActivacion(rechazo, identidad())).estado, 'repetido');
  const nueva = await construir(backend, OTRO_ID, '124');
  assert.equal((await backend.reservarActivacion(nueva, identidad('124'))).estado, 'aplicado');
});

test('activación conserva bytes de sesión, controles, cuotas, socios y revocaciones; un fallo SQL revierte CAS', async (t) => {
  const { backend, db, sql, publico } = sqlFixture(t);
  await preparar(backend);
  await publico.cambiarControles(0, { ...POLITICA, api: 'habilitada' });
  sembrarSocioPersistido(db, { id: 'pub-prueba', huellas: ['a'.repeat(TAM_HASH)], consultasPorHora: 1 });
  await publico.consumir([{ clave: 'consultas:global', limite: 1, ventanaMs: 60_000 }]);
  await publico.revocar('a'.repeat(TAM_JTI), Math.floor(Date.now() / SEGUNDO) + VALIDEZ_S);
  await construir(backend);
  const tablas = [
    'administracion_sesion',
    'administracion_controles',
    'publico_socios',
    'publico_contadores',
    'publico_revocados',
  ];
  const ajenos = () => tablas.map((tabla) => db.prepare(`SELECT * FROM ${tabla}`).all());
  const antes = ajenos();
  const roto = new AlmacenSesionPanelSqlite({
    ...sql,
    ejecutar: (sentencia, ...valores) => {
      sql.ejecutar(sentencia, ...valores);
      if (sentencia.startsWith('UPDATE administracion_activacion SET')) {
        throw new Error('fallo sintético después de persistir');
      }
    },
  });
  await assert.rejects(roto.reservarActivacion(SOLICITUD, identidad()), /fallo sintético/);
  assert.equal((await backend.leerActivacionPrivada()).revision, 0);
  await backend.reservarActivacion(SOLICITUD, identidad());
  await paso(backend, { tipo: 'preparar', evidencia: EVIDENCIA });
  await paso(backend, { tipo: 'subiendo' });
  assert.deepEqual(ajenos(), antes);
});

for (const corrupcion of [
  'DELETE FROM administracion_activacion',
  'UPDATE publico_estado SET activacion_panel_version=0',
  'ALTER TABLE publico_estado DROP COLUMN activacion_panel_version',
  'UPDATE administracion_activacion SET reloj=9007199254740991',
  "UPDATE administracion_activacion SET documento='{}'",
]) {
  test(`pérdida/corrupción no regenera activación: ${corrupcion}`, async (t) => {
    const { backend, db } = sqlFixture(t);
    await preparar(backend);
    db.exec(corrupcion);
    const antes = db.prepare('SELECT * FROM administracion_activacion').all();
    await assert.rejects(backend.prepararActivacion());
    await assert.rejects(backend.leerActivacionPrivada());
    await assert.rejects(backend.reservarActivacion(SOLICITUD, identidad()));
    assert.deepEqual(db.prepare('SELECT * FROM administracion_activacion').all(), antes);
  });
}

function durableFixture(t: TestContext) {
  const db = new DatabaseSync(':memory:');
  let consultas = 0;
  const estado: EstadoAccesoPublicoDurable = {
    storage: {
      sql: {
        exec: (sql, ...valores) => ({
          toArray: () => {
            consultas++;
            return db.prepare(sql).all(...valores);
          },
        }),
      },
      transactionSync: (accion) => transaccion(db, accion),
    },
  };
  let servidor = new AccesoPublicoDurable(estado, ENTORNO);
  const espacio = {
    idFromName: (nombre: string) => {
      assert.equal(nombre, 'registro-publico-v1');
      return nombre;
    },
    get: () => ({ fetch: (peticion: Request) => servidor.fetch(peticion) }),
  };
  t.after(() => db.close());
  return {
    backend: new AlmacenPublicoDurable(espacio),
    fetch: (p: Request) => servidor.fetch(p),
    consultas: () => consultas,
    reiniciar: () => {
      servidor = new AccesoPublicoDurable(estado, ENTORNO);
    },
  };
}
test('binding conserva la instantánea y una respuesta perdida de subiendo no recupera el permiso', async (t) => {
  const f = durableFixture(t);
  await preparar(f.backend);
  await construir(f.backend);
  await f.backend.reservarActivacion(SOLICITUD, identidad());
  await paso(f.backend, { tipo: 'preparar', evidencia: EVIDENCIA });
  let perder = true;
  const cliente = new AlmacenPublicoDurable({
    idFromName: (n) => n,
    get: () => ({
      fetch: async (p) => {
        const respuesta = await f.fetch(p);
        if (perder) {
          perder = false;
          throw new Error('respuesta perdida');
        }
        return respuesta;
      },
    }),
  });
  const registro = { ...SOLICITUD, revisionEsperada: 2, paso: { tipo: 'subiendo' } } as const;
  await assert.rejects(cliente.registrarPasoActivacion(registro, identidad()), AlmacenPublicoNoDisponible);
  f.reiniciar();
  assert.equal((await cliente.registrarPasoActivacion(registro, identidad())).estado, 'repetido');
  assert.equal((await cliente.leerActivacionPrivada()).ultimaActivacion?.fase, 'subiendo');
});

test('binding rechaza rutas/JSON excesivo y respuestas de otra referencia o fase', async (t) => {
  const f = durableFixture(t);
  await preparar(f.backend);
  await construir(f.backend);
  const resultado = await f.backend.reservarActivacion(SOLICITUD, identidad());
  for (const ruta of ['/activacion/leer#x', '/activacion/leer?x=1', '/activacion/%6ceer', '/activacion/leer/']) {
    const antes = f.consultas();
    const respuesta = await f.fetch(
      new Request(`https://registro-socios.invalid${ruta}`, { method: 'POST', body: '{}' }),
    );
    assert.equal(respuesta.status, HTTP_INVALIDO);
    assert.equal(f.consultas(), antes);
  }
  const antes = f.consultas();
  assert.equal(
    (
      await f.fetch(
        new Request('https://registro-socios.invalid/activacion/leer', {
          method: 'POST',
          body: `${' '.repeat(MAX_MENSAJE_ACTIVACION_DURABLE)}{}`,
        }),
      )
    ).status,
    HTTP_INVALIDO,
  );
  assert.equal(f.consultas(), antes);
  const a = resultado.activacion.ultimaActivacion;
  assert.ok(a);
  const cliente = new AlmacenPublicoDurable({
    idFromName: (n) => n,
    get: () => ({
      fetch: async () =>
        Response.json({
          ...resultado,
          activacion: { ...resultado.activacion, ultimaActivacion: { ...a, trabajo: { ...a.trabajo, runId: '999' } } },
        }),
    }),
  });
  await assert.rejects(cliente.reservarActivacion(SOLICITUD, identidad()), AlmacenPublicoNoDisponible);
  const clienteFase = new AlmacenPublicoDurable({
    idFromName: (n) => n,
    get: () => ({ fetch: async () => Response.json(resultado) }),
  });
  await assert.rejects(
    clienteFase.registrarPasoActivacion({ ...SOLICITUD, revisionEsperada: 1, paso: { tipo: 'subiendo' } }, identidad()),
    AlmacenPublicoNoDisponible,
  );
});

test('lectores no invocan accesores y rechazan estados incompletos o campos libres', () => {
  let llamadas = 0;
  const registro = Object.defineProperty({ ...SOLICITUD }, 'paso', { enumerable: true, get: () => ++llamadas });
  assert.throws(() => leerRegistroPasoActivacion(registro));
  assert.equal(llamadas, 0);
  assert.throws(() => leerRegistroPasoActivacion({ ...SOLICITUD, paso: { tipo: 'subiendo', comando: 'libre' } }));
  assert.throws(() => leerEstadoActivacionPrivado({ version: 1, revision: 1, ultimaActivacion: null }));
});

function evidenciaIntento(runAttempt = '1'): EvidenciaIntentoActivacionCompletado {
  return {
    estado: 'completed',
    evento: 'workflow_dispatch',
    runId: '123',
    runAttempt,
    repositorioId: CONFIANZA.repositorioId,
    propietarioId: CONFIANZA.propietarioId,
    sha: CONFIANZA.sha,
    workflowPath: '.github/workflows/actualizar.yml',
    conclusion: 'failure',
  };
}
async function comprobarCercadoRecuperacion(
  backend: AlmacenRecuperacionActivacion,
  concedida: EstadoActivacionPrivado,
) {
  const i2 = { ...identidad(), runAttempt: '2' };
  assert.equal((await backend.reservarActivacion(SOLICITUD, identidad())).estado, 'conflicto');
  const registro = { ...SOLICITUD, revisionEsperada: concedida.revision, paso: { tipo: 'subiendo' } as const };
  assert.equal((await backend.registrarPasoActivacion(registro, identidad())).estado, 'conflicto');
  assert.equal((await backend.registrarPasoRecuperacionActivacion(registro, identidad())).estado, 'conflicto');
  assert.equal((await backend.registrarPasoRecuperacionActivacion(registro, i2)).estado, 'aplicado');
  assert.equal((await backend.registrarPasoRecuperacionActivacion(registro, i2)).estado, 'repetido');
  const incierta = await backend.leerActivacionPrivada();
  const i3 = { ...i2, runAttempt: '3' };
  const relevo3 = await backend.recuperarActivacion(
    { ...SOLICITUD, revisionEsperada: incierta.revision },
    i3,
    evidenciaIntento('2'),
  );
  assert.equal(relevo3.estado, 'aplicado');
  assert.equal(relevo3.activacion.ultimaActivacion?.fase, 'subiendo');
  assert.deepEqual(relevo3.activacion.ultimaActivacion?.trabajo, concedida.ultimaActivacion?.trabajo);
  assert.equal((await backend.registrarPasoRecuperacionActivacion(registro, i2)).estado, 'conflicto');
  const siguiente = {
    ...SOLICITUD,
    revisionEsperada: relevo3.activacion.revision,
    paso: { tipo: 'subida', versionId: VERSION } as const,
  };
  assert.equal((await backend.registrarPasoRecuperacionActivacion(siguiente, i2)).estado, 'conflicto');
  assert.equal((await backend.registrarPasoRecuperacionActivacion(siguiente, i3)).estado, 'aplicado');
}
async function comprobarNegativosRecuperacion(backend: AlmacenRecuperacionActivacion, antes: EstadoActivacionPrivado) {
  const i2 = { ...identidad(), runAttempt: '2' };
  const solicitud = { ...SOLICITUD, revisionEsperada: antes.revision };
  for (const [i, e] of [
    [{ ...i2, runId: '999' }, evidenciaIntento()],
    [{ ...i2, sha: 'f'.repeat(TAM_SHA) }, evidenciaIntento()],
    [i2, { ...evidenciaIntento(), runAttempt: '2' }],
    [i2, { ...evidenciaIntento(), runId: '999' }],
    [i2, { ...evidenciaIntento(), sha: 'f'.repeat(TAM_SHA) }],
  ] as const) {
    assert.equal((await backend.recuperarActivacion(solicitud, i, e)).estado, 'conflicto');
    assert.deepEqual(await backend.leerActivacionPrivada(), antes);
  }
}
for (const adaptador of ['sqlite', 'durable'] as const) {
  test(`recuperación ${adaptador}: CAS del intento exacto conserva la instantánea y cerca originales y supervisores antiguos`, async (t) => {
    const backend: AlmacenRecuperacionActivacion & Backend =
      adaptador === 'sqlite' ? sqlFixture(t).backend : durableFixture(t).backend;
    await preparar(backend);
    await construir(backend);
    const i2 = { ...identidad(), runAttempt: '2' };
    assert.equal((await backend.recuperarActivacion(SOLICITUD, i2, evidenciaIntento())).estado, 'conflicto');
    await backend.reservarActivacion(SOLICITUD, identidad());
    await paso(backend, { tipo: 'preparar', evidencia: EVIDENCIA });
    const antes = await backend.leerActivacionPrivada();
    assert.ok(!Object.hasOwn(antes.ultimaActivacion as object, 'recuperacion'));
    const solicitud = { ...SOLICITUD, revisionEsperada: antes.revision };
    await comprobarNegativosRecuperacion(backend, antes);
    const [a, b] = await Promise.all([
      backend.recuperarActivacion(solicitud, i2, evidenciaIntento()),
      backend.recuperarActivacion(solicitud, i2, evidenciaIntento()),
    ]);
    assert.deepEqual([a.estado, b.estado].sort(), ['aplicado', 'repetido']);
    const concedida = a.activacion;
    assert.equal(concedida.revision, antes.revision + 1);
    const { recuperacion, ...instantanea } = concedida.ultimaActivacion as NonNullable<
      typeof concedida.ultimaActivacion
    >;
    assert.deepEqual(instantanea, { ...antes.ultimaActivacion, actualizadoEn: instantanea.actualizadoEn });
    assert.ok(instantanea.actualizadoEn >= (antes.ultimaActivacion?.actualizadoEn ?? 0));
    assert.deepEqual(recuperacion, {
      version: 1,
      intento: '2',
      revisionBase: antes.revision,
      anterior: evidenciaIntento(),
    });
    assert.equal(
      (
        await backend.recuperarActivacion(
          { ...solicitud, revisionEsperada: concedida.revision },
          i2,
          evidenciaIntento(),
        )
      ).estado,
      'conflicto',
    );
    await comprobarCercadoRecuperacion(backend, concedida);
  });
}

test('metadata de recuperación versionada rechaza corrupción sin migrar documentos anteriores', async (t) => {
  const { backend } = sqlFixture(t);
  await preparar(backend);
  await construir(backend);
  await backend.reservarActivacion(SOLICITUD, identidad());
  const legado = await backend.leerActivacionPrivada();
  assert.deepEqual(leerEstadoActivacionPrivado(legado), legado);
  assert.ok(!Object.hasOwn(legado.ultimaActivacion as object, 'recuperacion'));
  const actual = await backend.recuperarActivacion(
    { ...SOLICITUD, revisionEsperada: 1 },
    { ...identidad(), runAttempt: '2' },
    evidenciaIntento(),
  );
  const a = actual.activacion.ultimaActivacion;
  assert.ok(a?.recuperacion);
  for (const recuperacion of [
    { ...a.recuperacion, version: 2 },
    { ...a.recuperacion, intento: '1' },
    { ...a.recuperacion, intento: '02' },
    { ...a.recuperacion, revisionBase: 0 },
    { ...a.recuperacion, revisionBase: 2 },
    { ...a.recuperacion, libre: true },
    { ...a.recuperacion, anterior: { ...a.recuperacion.anterior, runAttempt: '2' } },
    { ...a.recuperacion, anterior: { ...a.recuperacion.anterior, workflowPath: '.github/workflows/otro.yml' } },
  ]) {
    assert.throws(() =>
      leerEstadoActivacionPrivado({ ...actual.activacion, ultimaActivacion: { ...a, recuperacion } }),
    );
  }
});

test('binding de recuperación rechaza prueba libre, supervisor ajeno y respuestas falsas sin tocar SQL', async (t) => {
  const f = durableFixture(t);
  await preparar(f.backend);
  await construir(f.backend);
  await f.backend.reservarActivacion(SOLICITUD, identidad());
  const solicitud = { ...SOLICITUD, revisionEsperada: 1 };
  const i2 = { ...identidad(), runAttempt: '2' };
  const prueba = evidenciaIntento();
  for (const cuerpo of [
    { solicitud, identidad: i2, anterior: { ...prueba, comando: 'libre' } },
    { solicitud, identidad: i2, anterior: { ...prueba, runAttempt: '02' } },
    { solicitud, identidad: i2, anterior: prueba, extra: true },
  ]) {
    const antes = f.consultas();
    const respuesta = await f.fetch(
      new Request('https://registro-socios.invalid/activacion/recuperar', {
        method: 'POST',
        body: JSON.stringify(cuerpo),
      }),
    );
    assert.equal(respuesta.status, HTTP_INVALIDO);
    assert.equal(f.consultas(), antes);
  }
  const concedida = await f.backend.recuperarActivacion(solicitud, i2, prueba);
  const a = concedida.activacion.ultimaActivacion;
  assert.ok(a?.recuperacion);
  for (const cambio of [
    { recuperacion: { ...a.recuperacion, intento: '3', anterior: { ...prueba, runAttempt: '2' } } },
    {
      trabajo: { ...a.trabajo, runId: '999' },
      recuperacion: { ...a.recuperacion, anterior: { ...prueba, runId: '999' } },
    },
  ]) {
    const cliente = new AlmacenPublicoDurable({
      idFromName: (n) => n,
      get: () => ({
        fetch: async () =>
          Response.json({
            ...concedida,
            activacion: { ...concedida.activacion, ultimaActivacion: { ...a, ...cambio } },
          }),
      }),
    });
    await assert.rejects(cliente.recuperarActivacion(solicitud, i2, prueba), AlmacenPublicoNoDisponible);
  }
});
