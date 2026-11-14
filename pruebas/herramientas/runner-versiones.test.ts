import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const runner = join(raiz, 'herramientas/mantenimiento/preparar-runner.sh');

test('las versiones exactas del runner están dentro del contrato de la instalación', () => {
  const guion = readFileSync(runner, 'utf8');
  const node = guion.match(/^node_version=(\d+\.\d+\.\d+)$/m)?.[1];
  const rango = (JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8')) as { engines: { node: string } }).engines
    .node;
  const limites = /^>=(\d+)\.(\d+)\.(\d+) <(\d+)$/.exec(rango);
  assert.ok(node && limites);
  const partes = node.split('.').map(Number);
  const FIN_VERSION_MINIMA = 4;
  const inferior = limites.slice(1, FIN_VERSION_MINIMA).map(Number);
  const comparacion = partes.findIndex((valor, i) => valor !== inferior[i]);
  assert.ok(comparacion === -1 || (partes[comparacion] as number) > (inferior[comparacion] as number));
  assert.ok((partes[0] as number) < Number(limites[4]));
  const python = readFileSync(join(raiz, '.python-version'), 'utf8').trim();
  assert.ok(guion.includes(`Python/${python}/x64/bin`));
  assert.ok(guion.includes(`Python/${python}/x64/lib`));
  assert.ok(guion.includes(`== ${python} ]]`));
});

test('sin Python en la caché el runner se detiene antes de descargar', () => {
  const carpeta = mkdtempSync(join(tmpdir(), 'runner-sin-python-'));
  try {
    mkdirSync(join(carpeta, 'cache'));
    const resultado = spawnSync('bash', [runner], {
      cwd: raiz,
      encoding: 'utf8',
      env: {
        PATH: '/usr/bin:/bin',
        RUNNER_TOOL_CACHE: join(carpeta, 'cache'),
        RUNNER_TEMP: carpeta,
        GITHUB_PATH: join(carpeta, 'path'),
        GITHUB_ENV: join(carpeta, 'env'),
      },
    });
    assert.notEqual(resultado.status, 0);
    assert.match(resultado.stderr, /Python .* preinstalado/u);
    assert.equal(resultado.stdout, '');
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
});
