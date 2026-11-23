import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseDocument } from 'yaml';

/** Tope del job de calidad: cubre la instalación en frío, los recorridos y la verificación, que van en serie. */
const TOPE_CALIDAD_MINUTOS = 192;
const MOTORES = 'bash herramientas/mantenimiento/preparar-navegadores.sh';

function objeto(entrada: unknown): Record<string, unknown> {
  assert.ok(entrada !== null && typeof entrada === 'object' && !Array.isArray(entrada));
  return entrada as Record<string, unknown>;
}
function texto(entrada: unknown): string {
  assert.equal(typeof entrada, 'string');
  return entrada as string;
}
function leer(nombre: string): Record<string, unknown> {
  const documento = parseDocument(
    readFileSync(new URL(`../../.github/workflows/${nombre}.yml`, import.meta.url), 'utf8'),
    { uniqueKeys: true },
  );
  assert.deepEqual(documento.errors, []);
  return objeto(documento.toJS());
}
function pasos(job: Record<string, unknown>): Array<Record<string, unknown>> {
  assert.ok(Array.isArray(job.steps));
  return job.steps.map(objeto);
}

test('calidad tiene el tope de minutos de su job', () => {
  assert.equal(objeto(objeto(leer('calidad').jobs).calidad)['timeout-minutes'], TOPE_CALIDAD_MINUTOS);
});

test('calidad cancela la ejecución superada de su rama y no se repite por cada petición de cambios', () => {
  const raiz = leer('calidad');
  assert.deepEqual(Object.keys(objeto(raiz.on)), ['push', 'workflow_dispatch']);
  assert.deepEqual(raiz.concurrency, { group: `calidad-\${{ github.ref }}`, 'cancel-in-progress': true });
});

test('calidad comprueba tipos, estilo y juntas antes de preparar navegadores y baterías', () => {
  const ordenes = pasos(objeto(objeto(leer('calidad').jobs).calidad)).map((p) => texto(p.run));
  const rapidas = ordenes.findIndex((o) => o.includes('npm run tipos'));
  const rapida = ordenes[rapidas] ?? '';
  for (const orden of ['npm run juntas:comprobar', 'npm run estilo', 'ruff check .', 'ruff format --check .']) {
    assert.ok(rapida.includes(orden), orden);
  }
  assert.ok(rapidas > ordenes.findIndex((o) => o.includes('preparar-runner.sh')));
  assert.ok(rapidas < ordenes.indexOf(MOTORES));
  assert.ok(rapidas < ordenes.findIndex((o) => o.includes('npm run verificar')));
});
