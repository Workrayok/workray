// El control Python usa unittest real, sin aceptar suites vacías como comprobación del producto.

import assert from 'node:assert/strict';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type TestContext, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ejecutarPaso, probarPython } from '../../scripts/verificar.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

/** Copia únicamente el descubridor y una suite artificial; reutiliza el intérprete instalado para la prueba. */
function prepararSuite(contexto: TestContext, codigo: string): string {
  const area = mkdtempSync(join(tmpdir(), 'pruebas Python Año 2026 '));
  contexto.after(() => rmSync(area, { recursive: true, force: true }));
  const pruebas = join(area, 'plataforma_datos', 'orquestacion', 'pruebas');
  mkdirSync(pruebas, { recursive: true });
  mkdirSync(join(area, 'scripts'));
  writeFileSync(join(area, 'plataforma_datos', '__init__.py'), '');
  symlinkSync(join(RAIZ, '.venv'), join(area, '.venv'), 'dir');
  copyFileSync(join(RAIZ, 'scripts/pruebas_python.py'), join(area, 'scripts/pruebas_python.py'));
  // El lanzador carga su guardia de red desde la carpeta hermana: se copia con él, como en una instalación.
  cpSync(join(RAIZ, 'scripts/sin_red'), join(area, 'scripts/sin_red'), { recursive: true });
  writeFileSync(join(area, 'plataforma_datos', 'orquestacion', '__init__.py'), '');
  writeFileSync(join(pruebas, '__init__.py'), '');
  writeFileSync(join(pruebas, 'test_caso.py'), codigo);
  return area;
}

const CASO_CORRECTO =
  'import unittest\nclass Caso(unittest.TestCase):\n    def test_caso(self): self.assertEqual(2, 2)\n';

test('el paso Python ejecuta una suite real en una carpeta con espacios y acentos', async (contexto) => {
  const salida = await probarPython(prepararSuite(contexto, CASO_CORRECTO));
  assert.match(salida, /Ran 1 test/);
  assert.match(salida, /\bOK\b/);
});

test('el descubridor Python no depende del directorio de trabajo', async (contexto) => {
  const area = prepararSuite(contexto, CASO_CORRECTO);
  const salida = await ejecutarPaso(
    {
      nombre: 'Python desde otra carpeta',
      comando: join(RAIZ, '.venv/bin/python'),
      argumentos: [join(area, 'scripts/pruebas_python.py')],
    },
    '/',
  );
  assert.match(salida, /Ran 1 test/);
});

test('el descubridor usa un temporal canónico cuando TMPDIR es un enlace del sistema', async (contexto) => {
  const codigo = `import os, tempfile, unittest
from pathlib import Path
class Caso(unittest.TestCase):
    def test_temporal(self):
        temporal = Path(tempfile.gettempdir())
        self.assertEqual(temporal, temporal.resolve())
        self.assertEqual(Path(os.environ['TMPDIR']), temporal)
`;
  const area = prepararSuite(contexto, codigo);
  const real = join(area, 'temporal-real');
  const alias = join(area, 'temporal-enlazado');
  mkdirSync(real);
  symlinkSync(real, alias, 'dir');
  const salida = await ejecutarPaso(
    {
      nombre: 'Python con temporal enlazado',
      comando: join(RAIZ, '.venv/bin/python'),
      argumentos: [join(area, 'scripts/pruebas_python.py')],
      entorno: { TMPDIR: alias },
    },
    area,
  );
  assert.match(salida, /Ran 1 test/);
  assert.match(salida, /\bOK\b/);
});

test('una suite Python vacía no hace pasar la verificación', async (contexto) => {
  await assert.rejects(probarPython(prepararSuite(contexto, '')), /No hay pruebas Python ejecutadas/);
});

test('una suite Python totalmente omitida tampoco hace pasar la verificación', async (contexto) => {
  const codigo = CASO_CORRECTO.replace('class Caso', '@unittest.skip("omitida")\nclass Caso');
  await assert.rejects(probarPython(prepararSuite(contexto, codigo)), /No hay pruebas Python ejecutadas/);
});

const SUBCASOS_OMITIDOS = `import unittest
class Caso(unittest.TestCase):
    def test_subcasos(self):
        for indice in range(2):
            with self.subTest(indice=indice):
                self.skipTest("subcaso omitido")
`;

test('los subcasos Python omitidos no cuentan como éxitos efectivos', async (contexto) => {
  await assert.rejects(probarPython(prepararSuite(contexto, SUBCASOS_OMITIDOS)), /No hay pruebas Python ejecutadas/);
});

test('un caso Python correcto cuenta aunque otra prueba omita varios subcasos', async (contexto) => {
  const codigo = `${SUBCASOS_OMITIDOS}    def test_correcto(self): self.assertEqual(2, 2)\n`;
  assert.match(await probarPython(prepararSuite(contexto, codigo)), /\bOK\b/);
});

test('un subcaso Python aprobado cuenta aunque su mismo método omita otros', async (contexto) => {
  const codigo = SUBCASOS_OMITIDOS.replace(
    'self.skipTest("subcaso omitido")',
    'if indice == 0: self.skipTest("subcaso omitido")\n                self.assertEqual(2, 2)',
  );
  assert.match(await probarPython(prepararSuite(contexto, codigo)), /\bOK\b/);
});

const FALLO_ESPERADO = `import unittest
class Caso(unittest.TestCase):
    @unittest.expectedFailure
    def test_previsto(self):
        with self.subTest(indice=0): self.assertEqual(2, 2)
        with self.subTest(indice=1): self.fail("fallo previsto")
`;

test('los subcasos de un fallo esperado no sustituyen una prueba Python aprobada', async (contexto) => {
  await assert.rejects(probarPython(prepararSuite(contexto, FALLO_ESPERADO)), /No hay pruebas Python ejecutadas/);
});

test('un fallo esperado no anula otros métodos Python aprobados', async (contexto) => {
  const codigo = `${FALLO_ESPERADO}    def test_correcto(self): self.assertEqual(2, 2)\n`;
  assert.match(await probarPython(prepararSuite(contexto, codigo)), /\bOK\b/);
});

test('un fallo Python conserva su causa y hace fallar el paso requerido', async (contexto) => {
  const codigo = CASO_CORRECTO.replace('self.assertEqual(2, 2)', 'self.fail("fallo reproducible")');
  await assert.rejects(probarPython(prepararSuite(contexto, codigo)), /fallo reproducible/);
});

test('un error al importar pruebas Python impide aprobar el control', async (contexto) => {
  const codigo = 'raise RuntimeError("error al importar caso")\n';
  await assert.rejects(probarPython(prepararSuite(contexto, codigo)), /error al importar caso/);
});

test('la ausencia del descubridor Python no se ignora', async (contexto) => {
  const area = prepararSuite(contexto, CASO_CORRECTO);
  rmSync(join(area, 'scripts/pruebas_python.py'));
  await assert.rejects(probarPython(area), /Pruebas Python: termina con código/);
});

/** Añade una suite del dominio Cursos para comprobar el descubrimiento de la plataforma. */
function agregarPruebasPlataforma(area: string, codigo: string): void {
  const dominio = join(area, 'plataforma_datos', 'cursos');
  const pruebas = join(dominio, 'pruebas');
  mkdirSync(pruebas, { recursive: true });
  writeFileSync(join(dominio, '__init__.py'), '');
  writeFileSync(join(pruebas, '__init__.py'), '');
  writeFileSync(join(pruebas, 'test_plataforma.py'), codigo);
}

test('el descubridor incluye Cursos junto con las pruebas de la cadena', async (contexto) => {
  const area = prepararSuite(contexto, CASO_CORRECTO);
  agregarPruebasPlataforma(area, CASO_CORRECTO);
  assert.match(await probarPython(area), /Ran 2 tests/);
});

test('un fallo de la plataforma no queda oculto por una cadena correcta', async (contexto) => {
  const area = prepararSuite(contexto, CASO_CORRECTO);
  agregarPruebasPlataforma(area, CASO_CORRECTO.replace('self.assertEqual(2, 2)', 'self.fail("fallo de Cursos")'));
  await assert.rejects(probarPython(area), /fallo de Cursos/);
});

test('una plataforma ausente no se omite silenciosamente', async (contexto) => {
  const area = prepararSuite(contexto, CASO_CORRECTO);
  rmSync(join(area, 'plataforma_datos'), { recursive: true });
  await assert.rejects(probarPython(area), /plataforma_datos/);
});
