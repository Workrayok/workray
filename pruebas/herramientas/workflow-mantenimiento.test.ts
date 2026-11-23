import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { parseDocument } from 'yaml';
import { PLAZO_SUITE_NAVEGADOR_MS, PLAZO_SUITE_PYTHON_MS, PLAZO_SUITE_UNIDAD_MS } from '../../scripts/verificar.ts';
import { IDENTIDAD_WEB } from '../../src/comun/identidad-web.ts';
import { prepararSqliteSimulado, urlSqliteRunner } from './fixture-sqlite-runner.ts';

const CALIDAD = new URL('../../.github/workflows/calidad.yml', import.meta.url);
const GUION = new URL('../../herramientas/mantenimiento/preparar-runner.sh', import.meta.url);
const LONGITUD_SHA = 40;
const SHA = 'a'.repeat(LONGITUD_SHA);
const COTA_SALIDA = 131_072;
const MODO_PRIVADO = 0o700;
const PLAZO_MS = 10_000;

function objeto(entrada: unknown): Record<string, unknown> {
  assert.ok(entrada !== null && typeof entrada === 'object' && !Array.isArray(entrada));
  return entrada as Record<string, unknown>;
}
function texto(entrada: unknown): string {
  assert.equal(typeof entrada, 'string');
  return entrada as string;
}
/** Los pasos del job de calidad, el único workflow del repositorio. */
function pasosDeCalidad(): Array<Record<string, unknown>> {
  const documento = parseDocument(readFileSync(CALIDAD, 'utf8'), { uniqueKeys: true });
  assert.deepEqual(documento.errors, []);
  const pasos = objeto(objeto(objeto(documento.toJS()).jobs).calidad).steps;
  assert.ok(Array.isArray(pasos));
  return pasos.map(objeto);
}
function paso(marca: string, pasos = pasosDeCalidad()) {
  const encontrados = pasos.filter((p) => texto(p.run).includes(marca));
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
    const checkout = paso('git init');
    const env = { ...entorno(f), ...envDelPaso(checkout), GITHUB_SHA: sha, TOKEN_LECTURA: 'lectura-sintetica' };
    const r = ejecutarShell(texto(checkout.run), f.raiz, env);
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

const NODE_VERSION = '24.22.3';
const NODE_PAQUETE = `node-v${NODE_VERSION}-linux-x64`;
const NODE_ORIGEN = `https://nodejs.org/dist/v${NODE_VERSION}`;

function binariosNode(f: Fixture, nodeBin: string) {
  binario(
    f,
    join(nodeBin, 'node'),
    'node',
    `if(process.argv.some(a=>a.endsWith('/npm-cli.js'))){process.argv.splice(2,process.argv.findIndex(a=>a.endsWith('/npm-cli.js'))-1);${registrar(f, 'npm')}}else{${registrar(f, 'node')}if(process.argv[2]==='-p')process.stdout.write('${NODE_VERSION}\\n');else if(process.argv[2].endsWith('/comprobar-sqlite-node.mjs')){process.argv.splice(1,1);require(process.argv[1]);}}`,
  );
  binario(f, join(nodeBin, 'npm'), 'npm', registrar(f, 'npm'));
}

function prepararHerramientas(
  f: Fixture,
  { nodeEnCache = true, versionNodeSqlite = process.versions.sqlite ?? '' } = {},
) {
  const destino = join(f.workspace, 'herramientas/mantenimiento/preparar-runner.sh');
  mkdirSync(join(destino, '..'), { recursive: true });
  writeFileSync(destino, readFileSync(GUION));
  prepararSqliteSimulado(f.raiz, f.workspace, versionNodeSqlite);
  binario(
    f,
    join(f.bin, 'curl'),
    'curl',
    `${registrar(f, 'curl')}const a=process.argv.slice(2);const url=a.at(-1);const salida=a[a.indexOf('--output')+1];
fs.copyFileSync(require('node:path').join(${JSON.stringify(join(f.raiz, 'servidor'))},url.split('/').at(-1)),salida);`,
  );
  const nodeBin = join(f.cache, `node/${NODE_VERSION}/x64/bin`);
  if (nodeEnCache) {
    binariosNode(f, nodeBin);
  } else {
    // Una versión anterior en la caché no sustituye a la exigida.
    binario(f, join(f.cache, 'node/24.22.1/x64/bin/node'), 'node-antiguo', 'process.exit(97);');
  }
  const pythonBin = join(f.cache, 'Python/3.12.15/x64/bin');
  mkdirSync(join(pythonBin, '../lib'), { recursive: true });
  binario(
    f,
    join(pythonBin, 'python3.12'),
    'python',
    `${registrar(f, 'python')}if(process.argv[2]==='-c')process.stdout.write('3.12.15\\n');
if(process.argv.includes('plataforma_datos.orquestacion.preparar_dependencias')){
const p=require('node:path'),b=p.join(process.cwd(),'.venv/bin');fs.mkdirSync(b,{recursive:true});
fs.symlinkSync(p.join(process.env.LD_LIBRARY_PATH,'../bin/python3.12'),p.join(b,'python3.12'));}`,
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
  prepararSuma(f);
  binario(
    f,
    join(f.bin, 'tar'),
    'tar',
    `${registrar(f, 'tar')}const a=process.argv.slice(2);
fs.cpSync(${JSON.stringify(extraido)},require('node:path').join(a[a.indexOf('-C')+1],${JSON.stringify(NODE_PAQUETE)}),{recursive:true});`,
  );
}

function prepararSuma(f: Fixture) {
  binario(
    f,
    join(f.bin, 'sha256sum'),
    'sha256sum',
    `${registrar(f, 'sha256sum')}const r=process.argv[2];
process.stdout.write(require('node:crypto').createHash('sha256').update(fs.readFileSync(r)).digest('hex')+'  '+r+'\\n');`,
  );
}

const ARCHIVO_PYTHON = 'python-3.12.15-linux-24.04-x64.tar.gz';
const URL_PYTHON = `https://github.com/actions/python-versions/releases/download/3.12.15-36805895057/${ARCHIVO_PYTHON}`;
function prepararPythonSinCache(f: Fixture) {
  prepararHerramientas(f);
  prepararSuma(f);
  const contenido = join(f.raiz, 'distribucion');
  const binarios = 'Python/3.12.15/x64/bin';
  mkdirSync(join(contenido, 'bin'), { recursive: true });
  mkdirSync(join(contenido, 'lib'));
  renameSync(join(f.cache, binarios, 'python3.12'), join(contenido, 'bin/python3.12'));
  writeFileSync(join(contenido, 'setup.sh'), 'exit 99\n');
  const archivo = join(f.raiz, 'servidor', ARCHIVO_PYTHON);
  execFileSync('/usr/bin/tar', ['-czf', archivo, '-C', contenido, '.']);
  const bytes = readFileSync(archivo);
  const suma = createHash('sha256').update(bytes).digest('hex');
  const destino = join(f.workspace, 'herramientas/mantenimiento/preparar-runner.sh');
  const guion = readFileSync(destino, 'utf8')
    .replace(/^python_bytes=\d+$/m, `python_bytes=${bytes.length}`)
    .replace(/^python_sha256=[a-f0-9]{64}$/m, `python_sha256=${suma}`);
  writeFileSync(destino, guion);
  return archivo;
}

test('sin Python en caché comprueba el archivo y registra únicamente el intérprete privado del job', () => {
  const f = fixture();
  try {
    prepararPythonSinCache(f);
    const hostil = Object.fromEntries(CLAVES_PRIVADAS.map((k) => [k, 'sintetico-no-heredar']));
    const r = ejecutarShell('bash herramientas/mantenimiento/preparar-runner.sh', f.workspace, {
      ...entorno(f),
      ...hostil,
    });
    assert.equal(r.status, 0, r.stderr);
    const registro = llamadas(f);
    const [descarga] = registro.filter((v) => v.nombre === 'curl');
    assert.ok(descarga && Array.isArray(descarga.args) && descarga.args.includes(URL_PYTHON));
    for (const [nombre, valor] of Object.entries(IDENTIDAD_WEB)) {
      assert.ok(descarga.args.includes(nombre === 'User-Agent' ? valor : `${nombre}: ${valor}`));
    }
    assert.ok(registro.some((v) => v.nombre === 'sha256sum'));
    assert.ok(registro.some((v) => v.nombre === 'python' && Array.isArray(v.args) && v.args.includes('-m')));
    const bin = readFileSync(join(f.runner, 'path'), 'utf8').trim().split('\n').at(-1) ?? '';
    assert.ok(bin.startsWith(join(f.runner, 'entorno.')) && bin.endsWith('/python/bin'), bin);
    assert.equal(existsSync(join(f.cache, 'Python/3.12.15/x64/bin/python3.12')), false);
  } finally {
    f.limpiar();
  }
});

for (const defecto of ['tamaño', 'SHA-256'] as const) {
  test(`una descarga Python con ${defecto} incorrecto se descarta antes de extraer o registrar binarios`, () => {
    const f = fixture();
    try {
      const ruta = prepararPythonSinCache(f);
      const bytes = readFileSync(ruta);
      bytes[0] = 0;
      writeFileSync(ruta, defecto === 'tamaño' ? bytes.subarray(1) : bytes);
      const r = ejecutarShell('bash herramientas/mantenimiento/preparar-runner.sh', f.workspace, entorno(f));
      assert.notEqual(r.status, 0);
      assert.match(r.stderr, /tamaño o la suma SHA-256/u);
      assert.equal(existsSync(join(f.cache, 'Python/3.12.15/x64/bin/python3.12')), false);
      assert.equal(existsSync(join(f.runner, 'path')), false);
    } finally {
      f.limpiar();
    }
  });
}

test('un ZIP de SQLite alterado se rechaza antes de compilar o registrar herramientas', () => {
  const f = fixture();
  try {
    prepararHerramientas(f);
    const nombre = urlSqliteRunner.split('/').at(-1) ?? '';
    const archivo = join(f.raiz, 'servidor', nombre);
    const bytes = readFileSync(archivo);
    bytes[0] = 0;
    writeFileSync(archivo, bytes);
    const r = ejecutarShell('bash herramientas/mantenimiento/preparar-runner.sh', f.workspace, entorno(f));
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /huella SHA3-256 del ZIP de SQLite/u);
    assert.equal(existsSync(join(f.cache, 'Python/3.12.15/x64/lib/libsqlite3.so.0')), false);
    assert.equal(existsSync(join(f.runner, 'path')), false);
    assert.ok(llamadas(f).every((l) => l.nombre === 'curl'));
  } finally {
    f.limpiar();
  }
});

function comprobarEntornoAislado(f: Fixture, registro: ReadonlyArray<Record<string, unknown>>) {
  const lib = readFileSync(join(f.runner, 'env'), 'utf8').match(/^LD_LIBRARY_PATH=(.+)$/m)?.[1];
  assert.ok(lib);
  assert.ok(lib.startsWith(join(f.runner, 'entorno.')) && lib.endsWith('/python/lib'), lib);
  for (const llamada of registro) {
    assert.ok(Object.values(objeto(llamada.env)).every((v) => v === false));
    if (llamada.nombre === 'python' && Array.isArray(llamada.args) && llamada.args[0] === '-I') {
      assert.equal(llamada.ld, undefined);
      assert.equal(llamada.tmp, undefined);
      continue;
    }
    assert.notEqual(llamada.home, f.raiz);
    assert.ok(texto(llamada.tmp).startsWith(f.runner));
    assert.equal(llamada.ld, llamada.nombre === 'curl' ? undefined : lib);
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
    assert.ok(r.stdout.includes(`SQLite ${process.versions.sqlite} · node:sqlite · FTS5`), r.stdout);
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
    assert.equal(existsSync(join(f.cache, 'Python/3.12.15/x64/lib/libsqlite3.so.0')), false);
    assert.equal(
      registro.filter((l) => l.nombre === 'python' && Array.isArray(l.args) && l.args[0] === '-I').length,
      2,
    );
  } finally {
    f.limpiar();
  }
});

test('un Node con la versión prevista y otro motor SQLite aborta antes de npm y del registro del job', () => {
  const f = fixture();
  try {
    prepararHerramientas(f, { versionNodeSqlite: '0.0.0' });
    const r = ejecutarShell('bash herramientas/mantenimiento/preparar-runner.sh', f.workspace, entorno(f));
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /node:sqlite carga SQLite .* y la fuente verificada exige 0\.0\.0/u);
    assert.equal(existsSync(join(f.runner, 'path')), false);
    assert.equal(
      llamadas(f).some((l) => l.nombre === 'npm'),
      false,
    );
  } finally {
    f.limpiar();
  }
});

test('preparación descarga Node 24.22.3 de nodejs.org con el perfil central, verifica SHA-256 y lo usa si falta en la caché', () => {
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
      [`${NODE_ORIGEN}/SHASUMS256.txt`, `${NODE_ORIGEN}/${NODE_PAQUETE}.tar.xz`, urlSqliteRunner],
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

const COMANDO_MOTORES = 'bash herramientas/mantenimiento/preparar-navegadores.sh';
const MOTORES = ['chromium', 'firefox', 'webkit'];
function prepararMotores(f: Fixture, fallo: string) {
  const guion = 'herramientas/mantenimiento/preparar-navegadores.sh';
  mkdirSync(join(f.workspace, guion, '..'), { recursive: true });
  writeFileSync(join(f.workspace, guion), readFileSync(new URL(`../../${guion}`, import.meta.url)));
  ejecutable(join(f.bin, 'sudo'), '#!/bin/sh\nexec "$@"\n');
  ejecutable(join(f.bin, 'sleep'), '#!/bin/sh\ntest "$1" = 2\n');
  const modulo = join(f.workspace, 'node_modules/playwright-core');
  mkdirSync(modulo, { recursive: true });
  writeFileSync(join(modulo, 'package.json'), JSON.stringify({ type: 'module', exports: './index.js' }));
  writeFileSync(
    join(modulo, 'index.js'),
    `import { existsSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
function motor(nombre) { return { async launch() {
  if (!existsSync(join(process.env.PLAYWRIGHT_BROWSERS_PATH, nombre)) || nombre === ${JSON.stringify(fallo)}) {
    throw Error('No arranca ' + nombre);
  }
  return { close: async () => appendFileSync(${JSON.stringify(join(f.raiz, 'cerrados'))}, nombre+'\\n') };
} }; }
export const chromium=motor('chromium'), firefox=motor('firefox'), webkit=motor('webkit');`,
  );
  binario(
    f,
    join(f.bin, 'node'),
    'motor',
    `${registrar(f, 'motor')}
const args=process.argv.slice(2);
if (args.includes('install-deps')) {
  if (fs.readFileSync(process.env.APT_CONFIG,'utf8')!=='configuracion de APT')process.exit(89);
} else if (args.includes('install')) {
  if (!args.includes('--require') || !args.some(a=>a.endsWith('/red/identidad-http.cjs')))process.exit(90);
  fs.mkdirSync(process.env.PLAYWRIGHT_BROWSERS_PATH,{recursive:true});
  fs.writeFileSync(require('node:path').join(process.env.PLAYWRIGHT_BROWSERS_PATH,args.at(-1)),'instalado');
} else if (args.includes('--input-type=module')) {
  process.exit(require('node:child_process').spawnSync(process.execPath,args,{stdio:'inherit'}).status);
} else if (args[0]!=='herramientas/red/configurar-apt.ts') process.exit(91);
else process.stdout.write('configuracion de APT');`,
  );
}

test('el job de calidad reserva tiempo para todas las baterías y la instalación en frío', () => {
  const documento = parseDocument(readFileSync(CALIDAD, 'utf8'));
  const trabajo = objeto(objeto(objeto(documento.toJS()).jobs).calidad);
  const pasos = trabajo.steps;
  assert.ok(Array.isArray(pasos));
  const verificacion = pasos.map(objeto).find((paso) => texto(paso.run).includes('npm run verificar'));
  assert.ok(verificacion);
  const milisegundosPorMinuto = 60_000;
  const bateriasEnSerie = PLAZO_SUITE_UNIDAD_MS + PLAZO_SUITE_NAVEGADOR_MS + PLAZO_SUITE_PYTHON_MS;
  assert.ok(Number(verificacion['timeout-minutes']) * milisegundosPorMinuto > bateriasEnSerie);
  const minutosDeLosPasos = pasos.reduce((total, paso) => total + Number(objeto(paso)['timeout-minutes'] ?? 0), 0);
  assert.ok(Number(trabajo['timeout-minutes']) > minutosDeLosPasos);
});

// Todo lo que calidad necesita está en Git o se descarga con el token de lectura del propio run: ningún paso recibe
// secretos del repositorio ni usa acciones de terceros.
test('calidad no recibe secretos ni usa acciones de terceros', () => {
  const pasos = pasosDeCalidad();
  const conSecretos = pasos.filter((p) =>
    Object.values(objeto(p.env ?? {})).some((v) => String(v).includes('secrets.')),
  );
  assert.deepEqual(conSecretos, []);
  assert.ok(pasos.every((p) => p.uses === undefined));
});

test('calidad prepara los tres motores y sus bibliotecas tras las dependencias y antes de los recorridos', () => {
  const orden = pasosDeCalidad().map((p) => texto(p.run));
  assert.ok(orden.includes(COMANDO_MOTORES));
  assert.ok(orden.indexOf(COMANDO_MOTORES) > orden.findIndex((s) => s.includes('preparar-runner.sh')));
  assert.ok(orden.indexOf(COMANDO_MOTORES) < orden.findIndex((s) => s.includes('npm run probar:navegadores')));
  assert.ok(orden.indexOf(COMANDO_MOTORES) < orden.findIndex((s) => s.includes('npm run verificar')));
});

for (const fallo of ['', 'webkit']) {
  test(`la caché de los motores se exporta solo si arrancan todos (fallo: ${fallo || 'ninguno'})`, () => {
    const f = fixture();
    try {
      prepararMotores(f, fallo);
      const hostil = Object.fromEntries(CLAVES_PRIVADAS.map((k) => [k, 'hostil']));
      const r = ejecutarShell(COMANDO_MOTORES, f.workspace, { ...entorno(f), ...hostil });
      assert.equal(r.status === 0, !fallo, r.stderr);
      const registro = llamadas(f);
      const argumentos = registro.map((v) => v.args).filter(Array.isArray);
      assert.ok(
        argumentos.some((a) => a.slice(-MOTORES.length - 1).join(' ') === 'install-deps chromium firefox webkit'),
      );
      assert.deepEqual(
        argumentos.filter((a) => a.includes('install')).map((a) => a.at(-1)),
        MOTORES,
      );
      assert.ok(registro.every((v) => Object.values(objeto(v.env)).every((presente) => !presente)));
      const cerrados = readFileSync(join(f.raiz, 'cerrados'), 'utf8').trim().split('\n');
      assert.deepEqual(cerrados, fallo ? MOTORES.slice(0, -1) : MOTORES);
      assert.equal(existsSync(join(f.runner, 'env')), !fallo);
      if (!fallo) {
        assert.equal(
          readFileSync(join(f.runner, 'env'), 'utf8'),
          `PLAYWRIGHT_BROWSERS_PATH=${join(f.runner, 'navegadores-cache')}\n`,
        );
      }
    } finally {
      f.limpiar();
    }
  });
}

test('bootstrap Git y curl conserva los cuatro valores públicos del perfil aprobado sin algoritmo duplicado', () => {
  const job = objeto(objeto(objeto(parseDocument(readFileSync(CALIDAD, 'utf8')).toJS()).jobs).calidad);
  assert.equal(objeto(job.env).npm_config_user_agent, IDENTIDAD_WEB['User-Agent']);
  const recuperar = objeto(pasosDeCalidad().find((p) => p.name === 'Recuperar el commit del evento'));
  assert.equal(objeto(recuperar.env).GIT_HTTP_USER_AGENT, IDENTIDAD_WEB['User-Agent']);
  const orden = texto(recuperar.run);
  for (const [nombre, valor] of Object.entries(IDENTIDAD_WEB).filter(([n]) => n !== 'User-Agent')) {
    assert(orden.includes(`${nombre}: ${valor}`));
  }
  assert(orden.includes('GIT_CONFIG_COUNT=4'));
  const guion = readFileSync(GUION, 'utf8');
  assert(guion.includes(IDENTIDAD_WEB['User-Agent']));
  for (const [nombre, valor] of Object.entries(IDENTIDAD_WEB).filter(([n]) => n !== 'User-Agent')) {
    assert(guion.includes(`${nombre}: ${valor}`));
  }
  assert(guion.includes('node --require "$PWD/herramientas/red/identidad-http.cjs"'));
});
