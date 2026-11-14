import assert from 'node:assert/strict';
import { execFileSync, type SpawnSyncReturns, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseDocument } from 'yaml';
import { crearDespachadorGitHub } from '../../src/administracion/ejecutor-github.ts';
import { IDENTIDAD_WEB } from '../../src/comun/identidad-web.ts';

const ARCHIVO = new URL('../../.github/workflows/actualizar.yml', import.meta.url);
const GUION = new URL('../../herramientas/mantenimiento/preparar-runner.sh', import.meta.url);
const SOLICITUD = '12345678-1234-4234-8234-123456789abc';
const LONGITUD_SHA = 40;
const SHA = 'a'.repeat(LONGITUD_SHA);
const COTA_SALIDA = 131_072;
const MODO_PRIVADO = 0o700;
const PLAZO_JOB_MINUTOS = 380;
const FASES_WORKFLOW = 4;
const PLAZO_MS = 10_000;
/** Sin el origen del servidor de mantenimiento (un clon público o una bifurcación), el job no llega a arrancar. */
const CONDICION_DEL_JOB = `\${{ vars.FARO_ACTUALIZACION_ORIGEN != '' && (github.run_attempt == '1' || vars.FARO_ACTIVACION_AUTOMATICA == 'si') }}`;

function objeto(entrada: unknown): Record<string, unknown> {
  assert.ok(entrada !== null && typeof entrada === 'object' && !Array.isArray(entrada));
  return entrada as Record<string, unknown>;
}
function texto(entrada: unknown): string {
  assert.equal(typeof entrada, 'string');
  return entrada as string;
}
function workflow() {
  const documento = parseDocument(readFileSync(ARCHIVO, 'utf8'), { uniqueKeys: true });
  assert.deepEqual(documento.errors, []);
  const raiz = objeto(documento.toJS());
  const jobs = objeto(raiz.jobs);
  assert.deepEqual(Object.keys(jobs), ['candidato']);
  const job = objeto(jobs.candidato);
  assert.ok(Array.isArray(job.steps));
  return { raiz, job, pasos: job.steps.map(objeto) };
}
function paso(marca: string) {
  const encontrados = workflow().pasos.filter((p) => texto(p.run).includes(marca));
  assert.equal(encontrados.length, 1);
  const encontrado = encontrados[0];
  assert.ok(encontrado);
  return encontrado;
}
function envDelPaso(p: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(Object.entries(objeto(p.env)).map(([k, v]) => [k, texto(v)]));
}
function entrecomillar(entrada: string): string {
  return `'${entrada.replaceAll("'", "'\\''")}'`;
}
function fixture() {
  const raiz = mkdtempSync(join(realpathSync(tmpdir()), 'workflow Año 2026 '));
  for (const nombre of ['workspace', 'runner', 'bin', 'cache']) {
    mkdirSync(join(raiz, nombre));
  }
  return {
    raiz,
    workspace: join(raiz, 'workspace'),
    runner: join(raiz, 'runner'),
    bin: join(raiz, 'bin'),
    cache: join(raiz, 'cache'),
    log: join(raiz, 'llamadas.jsonl'),
    limpiar: () => rmSync(raiz, { recursive: true, force: true }),
  };
}
type Fixture = ReturnType<typeof fixture>;
function entorno(f: Fixture): NodeJS.ProcessEnv {
  return {
    PATH: `${f.bin}:/usr/bin:/bin`,
    HOME: f.raiz,
    TMPDIR: f.runner,
    LANG: 'C.UTF-8',
    GITHUB_ACTIONS: 'true',
    GITHUB_EVENT_NAME: 'workflow_dispatch',
    GITHUB_SERVER_URL: 'https://github.com',
    GITHUB_REPOSITORY: 'entidad/ejemplo',
    GITHUB_WORKSPACE: f.workspace,
    GITHUB_SHA: SHA,
    GITHUB_RUN_ID: '123',
    GITHUB_RUN_ATTEMPT: '1',
    RUNNER_TEMP: f.runner,
    RUNNER_TOOL_CACHE: f.cache,
    GITHUB_PATH: join(f.runner, 'path'),
    GITHUB_ENV: join(f.runner, 'env'),
  };
}
function ejecutarShell(guion: string, cwd: string, env: NodeJS.ProcessEnv) {
  return spawnSync('/bin/bash', ['--noprofile', '--norc', '-euo', 'pipefail', '-c', guion], {
    cwd,
    env,
    encoding: 'utf8',
    timeout: PLAZO_MS,
    maxBuffer: COTA_SALIDA,
  });
}
function ejecutable(ruta: string, contenido: string) {
  mkdirSync(join(ruta, '..'), { recursive: true });
  writeFileSync(ruta, contenido);
  chmodSync(ruta, MODO_PRIVADO);
}
function binario(f: Fixture, ruta: string, nombre: string, codigo: string) {
  const modulo = join(f.raiz, `${nombre}.cjs`);
  writeFileSync(modulo, codigo);
  ejecutable(ruta, `#!/bin/sh\nexec ${entrecomillar(process.execPath)} ${entrecomillar(modulo)} "$@"\n`);
}
function llamadas(f: Fixture): Array<Record<string, unknown>> {
  if (!existsSync(f.log)) {
    return [];
  }
  return readFileSync(f.log, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((s) => objeto(JSON.parse(s)));
}
const CLAVES_PRIVADAS = [
  'ACTIONS_ID_TOKEN_REQUEST_URL',
  'ACTIONS_ID_TOKEN_REQUEST_TOKEN',
  'FARO_ALMACEN_ACCESS_KEY_ID',
  'FARO_ALMACEN_SECRET_ACCESS_KEY',
  'GITHUB_TOKEN',
  'AWS_ACCESS_KEY_ID',
  'HTTPS_PROXY',
  'PYTHONPATH',
  'NODE_OPTIONS',
];
function registrar(f: Fixture, nombre: string) {
  return `const fs=require('node:fs');
const env=Object.fromEntries(${JSON.stringify(CLAVES_PRIVADAS)}.map(k=>[k,Boolean(process.env[k])]));
fs.appendFileSync(${JSON.stringify(f.log)},JSON.stringify({nombre:${JSON.stringify(nombre)},args:process.argv.slice(2),env,home:process.env.HOME,tmp:process.env.TMPDIR,ld:process.env.LD_LIBRARY_PATH})+'\\n');\n`;
}

test('workflow separa construcción y activación optativa, con inputs cerrados y sin cola que pierda reservas', () => {
  const { raiz, job, pasos } = workflow();
  const evento = objeto(raiz.on);
  assert.deepEqual(Object.keys(evento), ['workflow_dispatch']);
  const inputs = objeto(objeto(evento.workflow_dispatch).inputs);
  assert.deepEqual(Object.keys(inputs).sort(), ['accion', 'revision_reserva', 'solicitud_id']);
  for (const valor of Object.values(inputs)) {
    assert.equal(objeto(valor).required, true);
  }
  assert.deepEqual(objeto(inputs.accion).options, [
    'actualizar-datos',
    'reintentar-pendientes',
    'comprobar-programada',
  ]);
  assert.deepEqual(raiz.permissions, {});
  assert.deepEqual(job.permissions, { contents: 'read', 'id-token': 'write' });
  assert.equal(job['runs-on'], 'ubuntu-24.04');
  assert.equal(job.if, CONDICION_DEL_JOB);
  assert.equal(job['timeout-minutes'], PLAZO_JOB_MINUTOS);
  assert.equal(raiz.concurrency, undefined);
  assert.equal(job.concurrency, undefined);
  assert.equal(pasos.length, FASES_WORKFLOW);
  for (const p of pasos) {
    assert.equal(p.uses, undefined);
    assert.equal(p['continue-on-error'], undefined);
    assert.doesNotMatch(texto(p.run), /\$\{\{\s*(?:inputs|secrets)\./);
  }
  const final = paso('plataforma_datos.orquestacion.ejecutar_mantenimiento ejecutar');
  assert.deepEqual(
    Object.entries(envDelPaso(final)).filter(
      ([k]) => k.startsWith('FARO_') && ['FARO_SOLICITUD_ID', 'FARO_REVISION_RESERVA', 'FARO_ACCION'].includes(k),
    ),
    [
      ['FARO_SOLICITUD_ID', `\${{ inputs.solicitud_id }}`],
      ['FARO_REVISION_RESERVA', `\${{ inputs.revision_reserva }}`],
      ['FARO_ACCION', `\${{ inputs.accion }}`],
    ],
  );
  for (const p of pasos.filter((p) => p !== final && !texto(p.run).includes('ejecutar_mantenimiento'))) {
    const env = envDelPaso(p);
    assert.equal(env.ACTIONS_ID_TOKEN_REQUEST_URL, '');
    assert.equal(env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, '');
    assert.ok(!Object.values(env).some((v) => v.includes('secrets.')));
  }
});

test('recuperación usa la misma capacidad habilitada y el motor solo se admite en intento original', () => {
  assert.equal(
    paso('plataforma_datos.orquestacion.ejecutar_mantenimiento ejecutar').if,
    `\${{ github.run_attempt == '1' }}`,
  );
  assert.equal(paso('FARO_CLOUDFLARE_CONFIGURACION_JSON').if, `\${{ vars.FARO_ACTIVACION_AUTOMATICA == 'si' }}`);
});

test('dispatcher y workflow acuerdan exactamente los tres inputs sin permitir ref u órdenes del navegador', async () => {
  let cuerpo: unknown;
  const despacho = crearDespachadorGitHub({
    destino: { propietario: 'entidad', repositorio: 'ejemplo', workflow: 'actualizar.yml', ref: 'main' },
    obtenerToken: async () => 'token-sintetico',
    pedir: async (entrada) => {
      assert.ok(entrada instanceof Request);
      cuerpo = await entrada.json();
      return Response.json({
        workflow_run_id: 123,
        run_url: 'https://api.github.com/repos/entidad/ejemplo/actions/runs/123',
        html_url: 'https://github.com/entidad/ejemplo/actions/runs/123',
      });
    },
  });
  const resultado = await despacho(
    { solicitudId: SOLICITUD, revisionReserva: 7, accion: 'comprobar-programada' },
    new AbortController().signal,
  );
  assert.equal(resultado.estado, 'despachada');
  const inputs = objeto(objeto(objeto(workflow().raiz.on).workflow_dispatch).inputs);
  assert.deepEqual(Object.keys(objeto(objeto(cuerpo).inputs)).sort(), Object.keys(inputs).sort());
  assert.deepEqual(objeto(cuerpo).inputs, {
    solicitud_id: SOLICITUD,
    revision_reserva: '7',
    accion: 'comprobar-programada',
  });
});

function prepararCheckout(f: Fixture) {
  const origen = join(f.raiz, 'origen');
  mkdirSync(origen);
  const gitEnv = { PATH: '/usr/bin:/bin', HOME: f.raiz, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  const git = (...args: string[]) =>
    execFileSync('/usr/bin/git', args, {
      cwd: origen,
      env: gitEnv,
      encoding: 'utf8',
      timeout: PLAZO_MS,
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  git('init', '--template=');
  writeFileSync(join(origen, 'contenido.txt'), 'commit autorizado\n');
  git('add', 'contenido.txt');
  git(
    '-c',
    'user.name=Equipo Faro',
    '-c',
    'user.email=equipo@example.test',
    '-c',
    'core.hooksPath=/dev/null',
    'commit',
    '-m',
    'fixture',
  );
  const sha = git('rev-parse', 'HEAD');
  binario(
    f,
    join(f.bin, 'base64'),
    'base64',
    `let b=[];process.stdin.on('data',x=>b.push(x));process.stdin.on('end',()=>process.stdout.write(Buffer.concat(b).toString('base64')));`,
  );
  binario(
    f,
    join(f.bin, 'git'),
    'git',
    `const {spawnSync}=require('node:child_process');const fs=require('node:fs');
let args=process.argv.slice(2);const fetch=args.includes('fetch');
fs.appendFileSync(${JSON.stringify(f.log)},JSON.stringify({fetch,args,auth:Boolean(process.env.GIT_CONFIG_VALUE_0),
oidc:Boolean(process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN),ua:process.env.GIT_HTTP_USER_AGENT,pistas:[1,2,3].map(i=>process.env['GIT_CONFIG_VALUE_'+i])})+'\\n');
if(fetch){const i=args.indexOf('https://github.com/entidad/ejemplo.git');if(i<0)process.exit(91);args[i]=${JSON.stringify(origen)};}
const env={...process.env,GIT_ALLOW_PROTOCOL:'file'};delete env.GIT_CONFIG_COUNT;delete env.GIT_CONFIG_KEY_0;delete env.GIT_CONFIG_VALUE_0;
const r=spawnSync('/usr/bin/git',args,{env,stdio:'inherit',timeout:5000});process.exit(r.status??92);`,
  );
  return { sha, gitEnv };
}

test('shell checkout obtiene Git real del SHA del evento; HTTP se sustituye por repositorio local y no persiste token', () => {
  const f = fixture();
  try {
    const { sha, gitEnv } = prepararCheckout(f);
    const env = { ...entorno(f), ...envDelPaso(paso('git init')), GITHUB_SHA: sha, TOKEN_LECTURA: 'lectura-sintetica' };
    const r = ejecutarShell(texto(paso('git init').run), f.raiz, env);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(readFileSync(join(f.workspace, 'contenido.txt'), 'utf8'), 'commit autorizado\n');
    const cabeza = execFileSync('/usr/bin/git', ['-C', f.workspace, 'rev-parse', 'HEAD'], {
      env: gitEnv,
      encoding: 'utf8',
    }).trim();
    assert.equal(cabeza, sha);
    const registro = llamadas(f);
    assert.equal(registro.filter((r) => r.fetch).length, 1);
    for (const llamada of registro) {
      assert.equal(llamada.auth, llamada.fetch);
      assert.equal(llamada.oidc, false);
      assert.equal(llamada.ua, IDENTIDAD_WEB['User-Agent']);
      assert.deepEqual(
        llamada.pistas,
        llamada.fetch
          ? Object.entries(IDENTIDAD_WEB)
              .filter(([n]) => n !== 'User-Agent')
              .map(([n, v]) => `${n}: ${v}`)
          : [null, null, null],
      );
    }
    assert.doesNotMatch(
      readFileSync(join(f.workspace, '.git/config'), 'utf8'),
      /extraheader|lectura-sintetica|Authorization/i,
    );
  } finally {
    f.limpiar();
  }
});

const NODE_VERSION = '24.22.1';
const NODE_PAQUETE = `node-v${NODE_VERSION}-linux-x64`;
const NODE_ORIGEN = `https://nodejs.org/dist/v${NODE_VERSION}`;

function binariosNode(f: Fixture, nodeBin: string) {
  binario(
    f,
    join(nodeBin, 'node'),
    'node',
    `if(process.argv.some(a=>a.endsWith('/npm-cli.js'))){process.argv.splice(2,process.argv.findIndex(a=>a.endsWith('/npm-cli.js'))-1);${registrar(f, 'npm')}}else{${registrar(f, 'node')}if(process.argv[2]==='-p')process.stdout.write('${NODE_VERSION}\\n');}`,
  );
  binario(f, join(nodeBin, 'npm'), 'npm', registrar(f, 'npm'));
}

function prepararHerramientas(f: Fixture, { nodeEnCache = true } = {}) {
  const destino = join(f.workspace, 'herramientas/mantenimiento/preparar-runner.sh');
  mkdirSync(join(destino, '..'), { recursive: true });
  writeFileSync(destino, readFileSync(GUION));
  const nodeBin = join(f.cache, `node/${NODE_VERSION}/x64/bin`);
  if (nodeEnCache) {
    binariosNode(f, nodeBin);
  } else {
    // Una versión anterior en la caché no sustituye a la exigida.
    binario(f, join(f.cache, 'node/24.21.0/x64/bin/node'), 'node-antiguo', 'process.exit(97);');
  }
  const pythonBin = join(f.cache, 'Python/3.12.15/x64/bin');
  binario(
    f,
    join(pythonBin, 'python3.12'),
    'python',
    `${registrar(f, 'python')}if(process.argv[2]==='-c')process.stdout.write('3.12.15\\n');`,
  );
  ejecutable(join(f.bin, 'uname'), '#!/bin/sh\ncase "$1" in -s) echo Linux;; -m) echo x86_64;; *) exit 1;; esac\n');
  return nodeBin;
}

/** Simula nodejs.org, sha256sum y tar; la suma se calcula de verdad sobre los bytes servidos. */
function prepararDescarga(f: Fixture, { sumaCorrecta = true } = {}) {
  const paquete = join(f.raiz, 'servidor', `${NODE_PAQUETE}.tar.xz`);
  mkdirSync(join(paquete, '..'), { recursive: true });
  writeFileSync(paquete, 'paquete sintético de Node');
  const suma = createHash('sha256').update(readFileSync(paquete)).digest('hex');
  const anunciada = sumaCorrecta ? suma : 'f'.repeat(suma.length);
  writeFileSync(
    join(f.raiz, 'servidor', 'SHASUMS256.txt'),
    `${'0'.repeat(suma.length)}  ${NODE_PAQUETE}.tar.gz\n${anunciada}  ${NODE_PAQUETE}.tar.xz\n`,
  );
  const extraido = join(f.raiz, 'extraido', NODE_PAQUETE);
  binariosNode(f, join(extraido, 'bin'));
  binario(
    f,
    join(f.bin, 'curl'),
    'curl',
    `${registrar(f, 'curl')}const a=process.argv.slice(2);const url=a.at(-1);const salida=a[a.indexOf('--output')+1];
fs.copyFileSync(require('node:path').join(${JSON.stringify(join(f.raiz, 'servidor'))},url.split('/').at(-1)),salida);`,
  );
  binario(
    f,
    join(f.bin, 'sha256sum'),
    'sha256sum',
    `${registrar(f, 'sha256sum')}const r=process.argv[2];
process.stdout.write(require('node:crypto').createHash('sha256').update(fs.readFileSync(r)).digest('hex')+'  '+r+'\\n');`,
  );
  binario(
    f,
    join(f.bin, 'tar'),
    'tar',
    `${registrar(f, 'tar')}const a=process.argv.slice(2);
fs.cpSync(${JSON.stringify(extraido)},require('node:path').join(a[a.indexOf('-C')+1],${JSON.stringify(NODE_PAQUETE)}),{recursive:true});`,
  );
}

function comprobarEntornoAislado(f: Fixture, registro: ReadonlyArray<Record<string, unknown>>) {
  for (const llamada of registro) {
    assert.ok(Object.values(objeto(llamada.env)).every((v) => v === false));
    assert.notEqual(llamada.home, f.raiz);
    assert.ok(texto(llamada.tmp).startsWith(f.runner));
    assert.equal(llamada.ld, join(f.cache, 'Python/3.12.15/x64/lib'));
  }
}

test('preparación ejecuta shell real con runtimes simulados y limpia credenciales/configuración hostil antes de cada herramienta', () => {
  const f = fixture();
  try {
    const nodeBin = prepararHerramientas(f);
    const hostil = Object.fromEntries(CLAVES_PRIVADAS.map((k) => [k, 'sintetico-no-heredar']));
    const r = ejecutarShell('bash herramientas/mantenimiento/preparar-runner.sh', f.workspace, {
      ...entorno(f),
      ...hostil,
      LD_LIBRARY_PATH: '/no-heredar-biblioteca',
    });
    assert.equal(r.status, 0, r.stderr);
    const registro = llamadas(f);
    comprobarEntornoAislado(f, registro);
    const npm = registro.find((r) => r.nombre === 'npm');
    assert.ok(npm && Array.isArray(npm.args));
    assert.ok(npm.args.includes('--ignore-scripts') && npm.args.includes('--include=optional'));
    assert.ok(npm.args.includes(`--user-agent=${IDENTIDAD_WEB['User-Agent']}`));
    const python = registro.find(
      (r) =>
        r.nombre === 'python' &&
        Array.isArray(r.args) &&
        r.args.includes('plataforma_datos.orquestacion.preparar_dependencias'),
    );
    assert.ok(python);
    assert.ok(
      registro.some(
        (r) =>
          r.nombre === 'node' &&
          Array.isArray(r.args) &&
          r.args.some((a) => typeof a === 'string' && a.includes('transformSync')),
      ),
    );
    assert.ok(readFileSync(join(f.runner, 'path'), 'utf8').includes(nodeBin));
    assert.ok(
      readFileSync(join(f.runner, 'env'), 'utf8').includes(
        `LD_LIBRARY_PATH=${join(f.cache, 'Python/3.12.15/x64/lib')}\n`,
      ),
    );
  } finally {
    f.limpiar();
  }
});

test('preparación descarga Node 24.22.1 de nodejs.org con el perfil central, verifica SHA-256 y lo usa si falta en la caché', () => {
  const f = fixture();
  try {
    prepararHerramientas(f, { nodeEnCache: false });
    prepararDescarga(f);
    const hostil = Object.fromEntries(CLAVES_PRIVADAS.map((k) => [k, 'sintetico-no-heredar']));
    const r = ejecutarShell('bash herramientas/mantenimiento/preparar-runner.sh', f.workspace, {
      ...entorno(f),
      ...hostil,
    });
    assert.equal(r.status, 0, r.stderr);
    const registro = llamadas(f);
    const curl = registro.filter((l) => l.nombre === 'curl');
    assert.deepEqual(
      curl.map((l) => (Array.isArray(l.args) ? l.args.at(-1) : undefined)),
      [`${NODE_ORIGEN}/SHASUMS256.txt`, `${NODE_ORIGEN}/${NODE_PAQUETE}.tar.xz`],
    );
    for (const llamada of curl) {
      assert.ok(Array.isArray(llamada.args));
      const args = llamada.args;
      assert.equal(args[0], '-q');
      assert.equal(args[args.indexOf('--user-agent') + 1], IDENTIDAD_WEB['User-Agent']);
      assert.deepEqual(
        args.flatMap((v, i) => (v === '--header' ? [args[i + 1]] : [])),
        Object.entries(IDENTIDAD_WEB)
          .filter(([n]) => n !== 'User-Agent')
          .map(([n, v]) => `${n}: ${v}`),
      );
      assert.equal(args[args.indexOf('--proto') + 1], '=https');
      assert.ok(Object.values(objeto(llamada.env)).every((v) => v === false));
    }
    assert.ok(registro.some((l) => l.nombre === 'sha256sum'));
    const tar = registro.find((l) => l.nombre === 'tar');
    assert.ok(tar && Array.isArray(tar.args) && tar.args.includes('--no-same-owner'));
    const ruta = readFileSync(join(f.runner, 'path'), 'utf8').split('\n')[0] ?? '';
    assert.ok(ruta.startsWith(join(f.runner, 'entorno.')) && ruta.endsWith(`/${NODE_PAQUETE}/bin`), ruta);
    assert.ok(registro.some((l) => l.nombre === 'npm'));
  } finally {
    f.limpiar();
  }
});

test('preparación se detiene sin extraer ni registrar Node si la suma no coincide con SHASUMS256.txt', () => {
  const f = fixture();
  try {
    prepararHerramientas(f, { nodeEnCache: false });
    prepararDescarga(f, { sumaCorrecta: false });
    const r = ejecutarShell('bash herramientas/mantenimiento/preparar-runner.sh', f.workspace, entorno(f));
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /suma SHA-256 .* no coincide con el SHASUMS256\.txt oficial/);
    const registro = llamadas(f);
    assert.equal(registro.filter((l) => l.nombre === 'curl').length, 2);
    assert.ok(registro.every((l) => !['tar', 'node', 'npm', 'python'].includes(texto(l.nombre))));
    assert.equal(existsSync(join(f.runner, 'path')), false);
  } finally {
    f.limpiar();
  }
});

function prepararSupervisor(f: Fixture) {
  binario(
    f,
    join(f.workspace, '.venv/bin/python'),
    'supervisor',
    `${registrar(f, 'supervisor')}
if(!fs.statSync(process.argv.at(-1)).isDirectory())process.exit(90);
fs.writeFileSync(${JSON.stringify(join(f.raiz, 'inputs.json'))},JSON.stringify({id:process.env.FARO_SOLICITUD_ID,revision:process.env.FARO_REVISION_RESERVA,accion:process.env.FARO_ACCION}));`,
  );
}

test('paso supervisor pasa inputs hostiles como datos, conserva sus capacidades y crea el padre privado del job', () => {
  const f = fixture();
  try {
    const final = paso('plataforma_datos.orquestacion.ejecutar_mantenimiento ejecutar');
    prepararSupervisor(f);
    const marcador = join(f.raiz, 'inyectado');
    const hostil = `$(touch ${entrecomillar(marcador)}); ' "; exit 99 #`;
    const env = {
      ...entorno(f),
      FARO_SOLICITUD_ID: hostil,
      FARO_REVISION_RESERVA: hostil,
      FARO_ACCION: hostil,
      ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example.invalid',
      ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'oidc-sintetico',
      FARO_ALMACEN_ACCESS_KEY_ID: 'access-sintetico',
      FARO_ALMACEN_SECRET_ACCESS_KEY: 'secret-sintetico',
    };
    const r = ejecutarShell(texto(final.run), f.workspace, env);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(existsSync(marcador), false);
    assert.deepEqual(JSON.parse(readFileSync(join(f.raiz, 'inputs.json'), 'utf8')), {
      id: hostil,
      revision: hostil,
      accion: hostil,
    });
    const registro = llamadas(f);
    assert.equal(registro.length, 1);
    const llamada = registro[0];
    assert.ok(llamada);
    for (const nombre of [
      'ACTIONS_ID_TOKEN_REQUEST_TOKEN',
      'FARO_ALMACEN_ACCESS_KEY_ID',
      'FARO_ALMACEN_SECRET_ACCESS_KEY',
    ]) {
      assert.equal(objeto(llamada.env)[nombre], true);
    }
    assert.deepEqual(llamada.args, [
      '-m',
      'plataforma_datos.orquestacion.ejecutar_mantenimiento',
      'ejecutar',
      f.workspace,
      join(f.runner, 'trabajos'),
    ]);
  } finally {
    f.limpiar();
  }
});

test('solo la fase optativa de activación recibe credenciales Cloudflare y conserva la misma reserva', () => {
  const activacion = paso('FARO_CLOUDFLARE_CONFIGURACION_JSON');
  const env = envDelPaso(activacion);
  assert.equal(activacion.if, `\${{ vars.FARO_ACTIVACION_AUTOMATICA == 'si' }}`);
  assert.equal(env.CLOUDFLARE_API_TOKEN, `\${{ secrets.CLOUDFLARE_API_TOKEN }}`);
  assert.equal(env.FARO_SOLICITUD_ID, `\${{ inputs.solicitud_id }}`);
  assert.equal(env.FARO_REVISION_RESERVA, `\${{ inputs.revision_reserva }}`);
  assert.equal(env.FARO_ACCION, `\${{ inputs.accion }}`);
  for (const anterior of workflow().pasos.filter((p) => p !== activacion && p.name !== activacion.name)) {
    assert.ok(!Object.keys(envDelPaso(anterior)).some((k) => k.includes('CLOUDFLARE')));
  }
  const sintaxis = ejecutarShell(`bash -n <<'GUION'\n${texto(activacion.run)}\nGUION`, '.', { PATH: '/usr/bin:/bin' });
  assert.equal(sintaxis.status, 0, sintaxis.stderr);
});

test('la fase de activación crea configuración privada fuera del checkout y retira el texto del entorno hijo', () => {
  const f = fixture();
  try {
    const codigo = texto(paso('FARO_CLOUDFLARE_CONFIGURACION_JSON').run).split("<<'PY'\n")[1]?.split('\nPY')[0];
    assert.ok(codigo);
    const sonda = `import subprocess, os, json, stat
from pathlib import Path
from types import SimpleNamespace
os.umask(0o077)
def comprobar(args, **opciones):
    config = Path(args[args.index('--configuracion-cloudflare') + 1])
    assert config.stat().st_mode & 0o777 == 0o600
    assert config.parent.stat().st_mode & 0o777 == 0o700
    assert not config.is_relative_to(os.environ['GITHUB_WORKSPACE'])
    assert json.loads(config.read_text()) == {'name':'fixture'}
    assert 'FARO_CLOUDFLARE_CONFIGURACION_JSON' not in os.environ
    esperado = 'activar' if os.environ['GITHUB_RUN_ATTEMPT'] == '1' else 'recuperar'
    assert args[1:5] == ['-m','plataforma_datos.orquestacion.ejecutar_mantenimiento',esperado,os.environ['GITHUB_WORKSPACE']]
    assert Path(args[5]).is_dir()
    assert opciones == {'check':False}
    print(json.dumps({'configuracion':str(config)}))
    return SimpleNamespace(returncode=0)
subprocess.run = comprobar
`;
    for (const intento of ['1', '2', '3']) {
      const r: SpawnSyncReturns<string> = spawnSync(
        fileURLToPath(new URL('../../.venv/bin/python', import.meta.url)),
        ['-c', sonda + codigo],
        {
          env: {
            ...entorno(f),
            FARO_ORIGEN_PUBLICO: 'https://web.example',
            FARO_CLOUDFLARE_CONFIGURACION_JSON: '{"name":"fixture"}',
            GITHUB_RUN_ATTEMPT: intento,
          },
          encoding: 'utf8',
          timeout: PLAZO_MS,
          maxBuffer: COTA_SALIDA,
        },
      );
      assert.equal(r.status, 0, r.stderr);
      assert.equal(existsSync(texto(objeto(JSON.parse(r.stdout)).configuracion)), false);
    }
  } finally {
    f.limpiar();
  }
});

test('bootstrap Git y curl conserva los cuatro valores públicos del perfil aprobado sin algoritmo duplicado', () => {
  for (const nombre of ['actualizar', 'calidad']) {
    const documento = objeto(
      parseDocument(readFileSync(new URL(`../../.github/workflows/${nombre}.yml`, import.meta.url), 'utf8')).toJS(),
    );
    const jobs = objeto(documento.jobs);
    const job = objeto(Object.values(jobs)[0]);
    if (nombre === 'calidad') {
      assert.equal(objeto(job.env).npm_config_user_agent, IDENTIDAD_WEB['User-Agent']);
    }
    assert(Array.isArray(job.steps));
    const recuperar = objeto(job.steps[0]);
    assert.equal(objeto(recuperar.env).GIT_HTTP_USER_AGENT, IDENTIDAD_WEB['User-Agent']);
    const orden = texto(recuperar.run);
    for (const [nombre, valor] of Object.entries(IDENTIDAD_WEB).filter(([n]) => n !== 'User-Agent')) {
      assert(orden.includes(`${nombre}: ${valor}`));
    }
    assert(orden.includes('GIT_CONFIG_COUNT=4'));
  }
  const guion = readFileSync(GUION, 'utf8');
  assert(guion.includes(IDENTIDAD_WEB['User-Agent']));
  for (const [nombre, valor] of Object.entries(IDENTIDAD_WEB).filter(([n]) => n !== 'User-Agent')) {
    assert(guion.includes(`${nombre}: ${valor}`));
  }
  assert(guion.includes('node --require "$PWD/herramientas/red/identidad-http.cjs"'));
});
