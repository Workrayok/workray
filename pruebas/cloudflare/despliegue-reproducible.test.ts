import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  desplegarEntrega,
  type EjecutorDespliegue,
  entornoWrangler,
  lineaWrangler,
  type SolicitudDespliegue,
} from '../../herramientas/cloudflare/desplegar.ts';
import { ARCHIVOS, origenDeEnsayoAutorizado } from '../../herramientas/cloudflare/preparar-despliegue.ts';
import { versionDelPaquete } from '../../src/plataforma/paquete-publicado.ts';
import { comprobarEnsayoProduccion } from '../ayudas/comprobar-ensayo-produccion.ts';
import { comprobarEntregaOficial } from '../ayudas/comprobar-oficial.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const DESPLEGAR = fileURLToPath(new URL('../../herramientas/cloudflare/desplegar.ts', import.meta.url));
const PLAZO_CLI_MS = 10_000;
const LONGITUD_AUDIENCIA = 64;
const REVISION = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const HUELLA_AJENA = '0000000000000000000000000000000000000000000000000000000000000000';
const CANALES = ['FARO_MCP:no', 'FARO_A2A:no', 'FARO_API_SOCIOS:no'];
const PUBLICAR = ['deploy', '--no-bundle', '--keep-vars', '--config'];
const ENSAYAR = ['deploy', '--dry-run', '--no-bundle', '--keep-vars', '--config'];
const ORIGEN_ENSAYO = 'https://faro-ensayo.cuenta-ejemplo.workers.dev';
const OTRA_CUENTA = 'https://faro-ensayo.otra-cuenta.workers.dev';
const ACCESO = {
  equipo: 'entidad-ejemplo.cloudflareaccess.com',
  audiencia: 'a'.repeat(LONGITUD_AUDIENCIA),
  origen: ORIGEN_ENSAYO,
};

function sha(contenido: Uint8Array): string {
  return createHash('sha256').update(contenido).digest('hex');
}
function json(valor: unknown): Buffer {
  return Buffer.from(`${JSON.stringify(valor, null, 2)}\n`);
}

/** Archivos de una entrega sintética: el Worker principal y, si se pide, el de Cursos, con sus datos y la web. */
function archivosDeEntrega(conCursos: boolean) {
  const dato = json({ datos: 'sintético' });
  const manifiesto = json({ 'uno.json': { sha256: sha(dato) } });
  const version = versionDelPaquete(sha(manifiesto));
  const motor = Buffer.from('export const motor = 1;\n');
  const archivos = new Map<string, Buffer>([
    ['worker/worker.mjs', Buffer.from("import datos from './datos/uno.json'; export default datos;\n")],
    ['worker/datos/uno.json', dato],
    ...(conCursos
      ? ([
          ['worker-cursos/worker.mjs', Buffer.from("import datos from './datos/uno.json'; export default datos;\n")],
          ['worker-cursos/datos/uno.json', dato],
        ] as const)
      : []),
    ['web/index.html', Buffer.from('<!doctype html>')],
    ['web/motor/entrada.js', motor],
    [`web/paquete/${version}/manifiesto.json`, manifiesto],
    [`web/paquete/${version}/uno.json`, dato],
    [
      'web/firmas/manifiesto.json',
      json({
        formato: 1,
        paquete: version,
        archivos: {
          'motor/entrada.js': sha(motor),
          [`paquete/${version}/manifiesto.json`]: sha(manifiesto),
          [`paquete/${version}/uno.json`]: sha(dato),
        },
      }),
    ],
  ]);
  return { archivos, version, manifiesto };
}

/** Instalación sintética: el perfil versionado y una entrega íntegra con los dos Workers, sellada con su destino. */
function instalacion(destino: 'privado' | 'oficial', { conCursos = true, carpeta = 'entrega' } = {}) {
  const raiz = mkdtempSync(join(realpathSync(tmpdir()), 'faro despliegue '));
  for (const archivo of Object.values(ARCHIVOS).flatMap((servicios) => Object.values(servicios))) {
    mkdirSync(dirname(join(raiz, archivo)), { recursive: true });
    copyFileSync(join(RAIZ, archivo), join(raiz, archivo));
  }
  const entrega = join(raiz, carpeta);
  const { archivos, version, manifiesto } = archivosDeEntrega(conCursos);
  for (const [ruta, contenido] of archivos) {
    mkdirSync(dirname(join(entrega, ruta)), { recursive: true });
    writeFileSync(join(entrega, ruta), contenido);
  }
  const descriptor = json({
    destino,
    version: 1,
    revisionCodigo: REVISION,
    huellaPaquete: version,
    sha256ManifiestoPaquete: sha(manifiesto),
    sha256ManifiestoDispositivo: sha(archivos.get('web/firmas/manifiesto.json') as Buffer),
    archivos: [...archivos]
      .sort(([a], [b]) => (a < b ? -1 : Number(a > b)))
      .map(([ruta, contenido]) => ({ ruta, bytes: contenido.byteLength, sha256: sha(contenido) })),
  });
  writeFileSync(join(entrega, 'artefacto.json'), descriptor);
  return { raiz, entrega, sha256: sha(descriptor), limpiar: () => rmSync(raiz, { recursive: true, force: true }) };
}

const EXISTENTE = {
  version: 1,
  entorno: 'produccion',
  tipo: 'existente',
  worker: 'faro-pruebas',
  cursos: 'faro-pruebas-cursos',
  origen: 'https://faroapp.org',
  migraciones_aplicadas: [{ tag: 'faro-pruebas-inicial-v1', new_sqlite_classes: ['AccesoPublicoDurable'] }],
};
const NUEVA_ENSAYO = {
  version: 1,
  entorno: 'ensayo',
  tipo: 'nueva',
  worker: 'faro-ensayo',
  cursos: 'faro-ensayo-cursos',
  origen: ORIGEN_ENSAYO,
  migraciones_aplicadas: [],
};

/** Ejecutor falso: registra cada orden y lee la configuración temporal mientras existe, como la leería Wrangler. */
function ejecutorFalso(codigo = 0, durante?: () => void) {
  const ordenes: { argumentos: readonly string[]; configuracion: Record<string, unknown>; envVacio: string }[] = [];
  const ejecutor: EjecutorDespliegue = async ({ argumentos }) => {
    const valor = (opcion: string) => argumentos[argumentos.indexOf(opcion) + 1] as string;
    ordenes.push({
      argumentos,
      configuracion: JSON.parse(readFileSync(valor('--config'), 'utf8')),
      envVacio: readFileSync(valor('--env-file'), 'utf8'),
    });
    durante?.();
    return codigo;
  };
  return { ejecutor, ordenes };
}

function solicitud(f: ReturnType<typeof instalacion>, cambio: Partial<SolicitudDespliegue> = {}): SolicitudDespliegue {
  return {
    raiz: f.raiz,
    accion: 'publicar',
    entorno: 'produccion',
    servicio: 'principal',
    sha256: f.sha256,
    artefacto: f.entrega,
    instalacion: EXISTENTE,
    ...cambio,
  };
}

test('comprobar no llama a Wrangler y devuelve la identidad de la entrega y del destino', async () => {
  const f = instalacion('oficial');
  try {
    const { ejecutor, ordenes } = ejecutorFalso();
    const recibo = await desplegarEntrega(solicitud(f, { accion: 'comprobar', instalacion: undefined }), ejecutor);
    assert.deepEqual(ordenes, []);
    assert.deepEqual(
      { ...recibo, huellaPaquete: typeof recibo.huellaPaquete },
      {
        accion: 'comprobar',
        entorno: 'produccion',
        servicio: 'principal',
        worker: 'faro-pruebas',
        destino: 'oficial',
        sha256Artefacto: f.sha256,
        revisionCodigo: REVISION,
        huellaPaquete: 'string',
        migracionPendiente: null,
        wrangler: false,
      },
    );
  } finally {
    f.limpiar();
  }
});

test('publicar en producción entrega a Wrangler una copia sin rutas que apunta a la entrega comprobada', async () => {
  const f = instalacion('oficial');
  try {
    const { ejecutor, ordenes } = ejecutorFalso();
    const recibo = await desplegarEntrega(solicitud(f), ejecutor);
    assert.equal(recibo.wrangler, true);
    assert.equal(ordenes.length, 1);
    const [orden] = ordenes;
    const { argumentos, configuracion } = orden as (typeof ordenes)[number];
    assert.deepEqual(argumentos.slice(0, PUBLICAR.length), PUBLICAR);
    assert.ok(
      !argumentos.includes('--dry-run') && !argumentos.includes('--routes') && !argumentos.includes('--domains'),
    );
    assert.deepEqual(
      argumentos.filter((_, i) => argumentos[i - 1] === '--var'),
      CANALES,
    );
    assert.equal(orden?.envVacio, '');
    assert.equal(configuracion.name, 'faro-pruebas');
    assert.equal(configuracion.workers_dev, false);
    assert.equal(configuracion.preview_urls, false);
    assert.equal(Object.hasOwn(configuracion, 'routes'), false);
    assert.equal(configuracion.main, join(f.entrega, 'worker/worker.mjs'));
    assert.equal(configuracion.base_dir, join(f.entrega, 'worker'));
    assert.equal((configuracion.assets as Record<string, unknown>).directory, join(f.entrega, 'web'));
    assert.equal(existsSync(dirname(argumentos[argumentos.indexOf('--config') + 1] as string)), false);
  } finally {
    f.limpiar();
  }
});

test('ensayar usa --dry-run en el Worker de ensayo y el de Cursos no recibe variables', async () => {
  const f = instalacion('privado');
  try {
    const { ejecutor, ordenes } = ejecutorFalso();
    for (const servicio of ['cursos', 'principal'] as const) {
      await desplegarEntrega(
        solicitud(f, { accion: 'ensayar', entorno: 'ensayo', servicio, instalacion: undefined }),
        ejecutor,
      );
    }
    const [cursos, principal] = ordenes;
    assert.deepEqual(cursos?.argumentos.slice(0, ENSAYAR.length), ENSAYAR);
    assert.equal(cursos?.argumentos.includes('--var'), false);
    assert.equal(cursos?.configuracion.name, 'faro-ensayo-cursos');
    assert.equal(cursos?.configuracion.workers_dev, false);
    assert.equal(principal?.configuracion.name, 'faro-ensayo');
    assert.deepEqual(principal?.configuracion.services, [{ binding: 'CURSOS', service: 'faro-ensayo-cursos' }]);
    assert.ok(principal?.argumentos.includes('FARO_PRUEBAS_ADMINISTRACION:no'));
  } finally {
    f.limpiar();
  }
});

test('el panel de ensayo solo se habilita con Access válido, el origen del registro y su interruptor', async () => {
  for (const [destino, interruptor] of [
    ['privado', 'FARO_PRUEBAS_ADMINISTRACION'],
    ['oficial', 'FARO_ADMINISTRACION'],
  ] as const) {
    const f = instalacion(destino);
    try {
      const { ejecutor, ordenes } = ejecutorFalso();
      await desplegarEntrega(
        solicitud(f, { accion: 'ensayar', entorno: 'ensayo', instalacion: NUEVA_ENSAYO, acceso: ACCESO }),
        ejecutor,
      );
      assert.deepEqual(
        ordenes[0]?.argumentos.filter((_, i, todos) => todos[i - 1] === '--var'),
        [
          `${interruptor}:si`,
          `FARO_ADMIN_ACCESS_EQUIPO:${ACCESO.equipo}`,
          `FARO_ADMIN_ACCESS_AUD:${ACCESO.audiencia}`,
          `FARO_ADMIN_ORIGEN:${ACCESO.origen}`,
          ...CANALES,
        ],
      );
    } finally {
      f.limpiar();
    }
  }
});

test('no se llama a Wrangler sin huella, destino, Worker, registro y migración correctos', async () => {
  const f = instalacion('oficial', { conCursos: false });
  const privada = instalacion('privado');
  try {
    const { ejecutor, ordenes } = ejecutorFalso();
    for (const [cambio, motivo] of [
      [{ sha256: HUELLA_AJENA }, /Artefacto Cloudflare no verificable/],
      [{ sha256: 'abc' }, /--sha256/],
      [{ artefacto: privada.entrega, sha256: privada.sha256 }, /privado no se admite en produccion/],
      [{ servicio: 'cursos' }, /no contiene worker-cursos\/worker\.mjs/],
      [{ instalacion: undefined }, /Publicar exige --instalacion/],
      [{ instalacion: { ...EXISTENTE, worker: 'faro' } }, /otros Workers/],
      [{ instalacion: { ...EXISTENTE, origen: 'https://otra.example' } }, /otro dominio/],
      [
        {
          instalacion: {
            ...EXISTENTE,
            migraciones_aplicadas: [
              { tag: 'faro-pruebas-inicial-v1', transferred_classes: [{ from: 'A', from_script: 'otro', to: 'A' }] },
            ],
          },
        },
        /etiquetas y operaciones deben coincidir/,
      ],
      [{ aplicarMigracion: 'faro-pruebas-inicial-v1' }, /solo se admite al publicar/],
      [{ acceso: ACCESO }, /Producción conserva su Access/],
      [{ entorno: 'ensayo', instalacion: NUEVA_ENSAYO }, /aplicaría la migración faro-ensayo-inicial-v1/],
      [{ entorno: 'ensayo', instalacion: undefined, accion: 'ensayar', acceso: ACCESO }, /exige --instalacion/],
      [
        {
          entorno: 'ensayo',
          instalacion: NUEVA_ENSAYO,
          accion: 'ensayar',
          acceso: { ...ACCESO, origen: 'https://faro-pruebas.cuenta-ejemplo.workers.dev' },
        },
        /instalación de ensayo autorizada/,
      ],
      [
        { entorno: 'ensayo', instalacion: NUEVA_ENSAYO, accion: 'ensayar', acceso: { ...ACCESO, origen: OTRA_CUENTA } },
        /instalación de ensayo autorizada/,
      ],
    ] as const) {
      await assert.rejects(desplegarEntrega(solicitud(f, cambio as Partial<SolicitudDespliegue>), ejecutor), motivo);
    }
    assert.deepEqual(ordenes, []);
  } finally {
    f.limpiar();
    privada.limpiar();
  }
});

test('una migración pendiente solo se aplica nombrándola en la publicación del Worker principal', async () => {
  const f = instalacion('privado');
  try {
    const { ejecutor, ordenes } = ejecutorFalso();
    const base = { entorno: 'ensayo', instalacion: NUEVA_ENSAYO } as const;
    await desplegarEntrega(solicitud(f, { ...base, servicio: 'cursos' }), ejecutor);
    const recibo = await desplegarEntrega(
      solicitud(f, { ...base, aplicarMigracion: 'faro-ensayo-inicial-v1' }),
      ejecutor,
    );
    assert.equal(recibo.migracionPendiente, 'faro-ensayo-inicial-v1');
    assert.deepEqual(
      ordenes.map((o) => o.configuracion.name),
      ['faro-ensayo-cursos', 'faro-ensayo'],
    );
  } finally {
    f.limpiar();
  }
});

test('publicar para terminar una activación da a la versión su etiqueta y la huella del artefacto', async () => {
  const f = instalacion('oficial');
  try {
    const { ejecutor, ordenes } = ejecutorFalso();
    const intencion = '11111111-1111-4111-8111-111111111111';
    await desplegarEntrega(solicitud(f, { intencion }), ejecutor);
    const argumentos = ordenes[0]?.argumentos ?? [];
    assert.equal(argumentos[argumentos.indexOf('--tag') + 1], intencion);
    assert.equal(argumentos[argumentos.indexOf('--message') + 1], f.sha256);
    const sinIntencion = ejecutorFalso();
    await desplegarEntrega(solicitud(f), sinIntencion.ejecutor);
    assert.equal(sinIntencion.ordenes[0]?.argumentos.includes('--tag'), false);
    const nada = ejecutorFalso();
    await assert.rejects(desplegarEntrega(solicitud(f, { intencion: 'otra' }), nada.ejecutor), /solicitudId/);
    assert.deepEqual(nada.ordenes, []);
  } finally {
    f.limpiar();
  }
});
test('si Wrangler falla o la entrega cambia durante la orden, el despliegue se detiene con error', async () => {
  const f = instalacion('oficial');
  try {
    await assert.rejects(
      desplegarEntrega(solicitud(f), ejecutorFalso(1).ejecutor),
      /Wrangler no terminó correctamente/,
    );
    const alterar = () => writeFileSync(join(f.entrega, 'web/index.html'), '<!doctype html><p>otra');
    await assert.rejects(desplegarEntrega(solicitud(f), ejecutorFalso(0, alterar).ejecutor), /no verificable/);
  } finally {
    f.limpiar();
  }
});

test('las comprobaciones compartidas de staging y oficial exigen el perfil completo y separado', () => {
  const f = instalacion('oficial', { carpeta: 'dist' });
  try {
    assert.equal(comprobarEnsayoProduccion(f.raiz, f.sha256).sha256Artefacto, f.sha256);
    assert.equal(comprobarEntregaOficial(f.raiz, f.entrega, f.sha256).sha256Artefacto, f.sha256);
    const ensayo = join(f.raiz, ARCHIVOS.ensayo.principal);
    const original = readFileSync(ensayo, 'utf8');
    writeFileSync(ensayo, JSON.stringify({ ...JSON.parse(original), name: 'faro-pruebas' }));
    assert.throws(() => comprobarEnsayoProduccion(f.raiz, f.sha256), /cuatro Workers distintos/);
    assert.throws(() => comprobarEntregaOficial(f.raiz, f.entrega, f.sha256), /cuatro Workers distintos/);
    writeFileSync(ensayo, original);
    rmSync(join(f.raiz, ARCHIVOS.produccion.principal));
    assert.throws(() => comprobarEnsayoProduccion(f.raiz, f.sha256), /wrangler\.produccion\.jsonc: ausente/);
  } finally {
    f.limpiar();
  }
});

test('una prueba remota solo se dirige al origen exacto de la instalación de ensayo autorizada', () => {
  const f = instalacion('oficial');
  try {
    assert.equal(origenDeEnsayoAutorizado(f.raiz, NUEVA_ENSAYO, ORIGEN_ENSAYO).origin, ORIGEN_ENSAYO);
    const produccionEnWorkersDev = 'https://faro-pruebas.cuenta-ejemplo.workers.dev';
    const compartido = { ...NUEVA_ENSAYO, worker: 'faro-pruebas', origen: produccionEnWorkersDev };
    for (const [registro, origen, motivo] of [
      [NUEVA_ENSAYO, OTRA_CUENTA, /instalación de ensayo autorizada/],
      [{ ...NUEVA_ENSAYO, origen: OTRA_CUENTA }, ORIGEN_ENSAYO, /instalación de ensayo autorizada/],
      [NUEVA_ENSAYO, produccionEnWorkersDev, /instalación de ensayo autorizada/],
      [NUEVA_ENSAYO, `${ORIGEN_ENSAYO}/`, /instalación de ensayo autorizada/],
      [compartido, produccionEnWorkersDev, /otros Workers/],
      [EXISTENTE, 'https://faroapp.org', /otro entorno/],
      [{ ...NUEVA_ENSAYO, origen: undefined }, ORIGEN_ENSAYO, /Registro de instalación inválido/],
    ] as const) {
      assert.throws(() => origenDeEnsayoAutorizado(f.raiz, registro, origen), motivo, `${origen} ${registro.origen}`);
    }
    const ensayo = join(f.raiz, ARCHIVOS.ensayo.principal);
    writeFileSync(ensayo, JSON.stringify({ ...JSON.parse(readFileSync(ensayo, 'utf8')), name: 'faro-pruebas' }));
    assert.throws(
      () => origenDeEnsayoAutorizado(f.raiz, compartido, produccionEnWorkersDev),
      /cuatro Workers distintos/,
    );
    rmSync(join(f.raiz, ARCHIVOS.produccion.principal));
    assert.throws(
      () => origenDeEnsayoAutorizado(f.raiz, NUEVA_ENSAYO, ORIGEN_ENSAYO),
      /wrangler\.produccion\.jsonc: ausente/,
    );
  } finally {
    f.limpiar();
  }
});

test('Wrangler se lanza siempre con la identidad de red del producto y el Wrangler fijado', () => {
  assert.deepEqual(lineaWrangler('/instalacion', ['deploy', '--dry-run']), [
    '--require',
    join('/instalacion', 'herramientas/red/identidad-wrangler.cjs'),
    join('/instalacion', 'node_modules/wrangler/bin/wrangler.js'),
    'deploy',
    '--dry-run',
  ]);
});

test('el entorno de Wrangler no hereda destinos, cuentas ni carga de código y conserva la autenticación', () => {
  const limpio = entornoWrangler({
    NODE_OPTIONS: '--require ajeno',
    NODE_PATH: 'ajeno',
    CLOUDFLARE_ACCOUNT_ID: 'otra',
    CF_API_BASE_URL: 'https://ajeno.example',
    WRANGLER_AUTH_URL: 'https://ajeno.example',
    CLOUDFLARE_INCLUDE_PROCESS_ENV: 'true',
    CLOUDFLARE_API_TOKEN: 'token-sintetico',
    HOME: '/hogar-sintetico',
  });
  for (const nombre of ['NODE_OPTIONS', 'NODE_PATH', 'CLOUDFLARE_ACCOUNT_ID', 'CF_API_BASE_URL', 'WRANGLER_AUTH_URL']) {
    assert.equal(limpio[nombre], undefined);
  }
  assert.equal(limpio.CLOUDFLARE_INCLUDE_PROCESS_ENV, undefined);
  assert.equal(limpio.CLOUDFLARE_API_TOKEN, 'token-sintetico');
  assert.equal(limpio.HOME, '/hogar-sintetico');
  assert.equal(limpio.WRANGLER_SEND_METRICS, 'false');
});

test('la orden explica su uso y se detiene ante opciones ausentes o desconocidas', () => {
  const orden = (...argumentos: string[]) =>
    spawnSync(process.execPath, [DESPLEGAR, ...argumentos], { encoding: 'utf8', timeout: PLAZO_CLI_MS, env: {} });
  const ayuda = orden('--ayuda');
  assert.equal(ayuda.status, 0);
  assert.match(ayuda.stdout, /comprobar\|ensayar\|publicar --entorno produccion\|ensayo/);
  assert.equal(orden('comprobar', '--desconocida', 'x').status, 2);
  const sinHuella = orden('comprobar', '--entorno', 'produccion', '--servicio', 'principal');
  assert.equal(sinHuella.status, 1);
  assert.match(sinHuella.stderr, /Despliegue detenido: Indica --sha256/);
});
