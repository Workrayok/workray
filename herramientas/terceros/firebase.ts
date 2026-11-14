/**
 * Reproduce o comprueba la copia del SDK de Firebase que sirve la web (web/terceros/firebase/) a partir del paquete npm
 * instalado (node_modules/firebase/, fijado en package.json y package-lock.json). La web no usa empaquetador en
 * desarrollo ni un CDN: sirve desde su propio origen los módulos ESM que el paquete trae en su raíz, los mismos que
 * Google publica en gstatic.
 *
 * Cada módulo se copia con dos cambios, que procedencia.json declara junto a las huellas del original y de la copia:
 * la importación absoluta de gstatic pasa a ser relativa (si no, el navegador pediría el módulo a otro origen y la
 * política de seguridad lo bloquearía) y se retira la referencia al mapa de código, que no se publica.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ejecutar, orden } from '../comun/opciones.ts';

const USO = 'node herramientas/terceros/firebase.ts [--comprobar]';
const RAIZ = new URL('../../', import.meta.url);
const PAQUETE = 'firebase';
const ORIGEN = new URL(`node_modules/${PAQUETE}/`, RAIZ);
const DESTINO = new URL(`web/terceros/${PAQUETE}/`, RAIZ);
const PROCEDENCIA = 'procedencia.json';

/** El módulo del que dependen los demás; es el único que no importa nada. */
const MODULO_BASE = 'firebase-app.js';
/** Los módulos que usa el Keeper (web/scripts/keeper/firebase.js) y el subpaquete que da sus tipos. */
export const MODULOS: Readonly<Record<string, string>> = {
  [MODULO_BASE]: 'firebase/app',
  'firebase-ai.js': 'firebase/ai',
  'firebase-app-check.js': 'firebase/app-check',
  'firebase-remote-config.js': 'firebase/remote-config',
};

/**
 * El paquete npm declara la licencia Apache-2.0 en su package.json y en la cabecera de sus módulos, pero no trae el
 * archivo. Se toma el texto canónico (apache.org/licenses/LICENSE-2.0.txt) que el repositorio ya conserva, y se exige
 * su huella: la misma que registra web/terceros/embeddinggemma/procedencia.json para esa dirección.
 */
const LICENCIA = { nombre: 'Apache-2.0', archivo: 'LICENSE', fuente: 'web/terceros/embeddinggemma/LICENSE' };
const SHA256_DE_APACHE_2_0 = 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30';

const MODIFICACION =
  `En ${Object.keys(MODULOS)
    .filter((modulo) => modulo !== MODULO_BASE)
    .join(', ')}, la única importación absoluta ` +
  `(https://www.gstatic.com/firebasejs/<versión>/${MODULO_BASE}) pasa a ser ./${MODULO_BASE}, para que el navegador ` +
  'cargue el módulo desde el propio origen. En los cuatro módulos se retira la referencia final al mapa de código ' +
  '(sourceMappingURL), que no se publica. Nada más cambia. Los .d.ts no vienen de estos módulos: reexportan los ' +
  'tipos del subpaquete correspondiente para la comprobación de tipos y no se publican.';

/** Huellas de un archivo de la copia: la de sus bytes en el paquete (null si no viene de él) y la de la copia. */
interface Huellas {
  original: string | null;
  copia: string;
}

/** El contenido de procedencia.json. */
export interface Procedencia {
  paquetes: Record<string, { version: string; integrity: string; licencia: string }>;
  modificacion: string;
  archivos: Record<string, Huellas>;
}

/** La copia entera: el contenido de cada archivo, por su nombre, incluida la procedencia. */
export type Copia = ReadonlyMap<string, string>;

function sha256(contenido: string): string {
  return createHash('sha256').update(contenido).digest('hex');
}

function fragmentos(texto: string, buscado: string): number {
  return texto.split(buscado).length - 1;
}

/**
 * La copia de un módulo del paquete: con la importación de gstatic hecha relativa y sin la referencia a su mapa.
 *
 * @param modulo - El nombre del módulo en la raíz del paquete.
 * @param original - Su contenido en el paquete.
 * @param version - La versión del paquete, que forma parte de la dirección de gstatic.
 * @throws Si el módulo no tiene exactamente la forma esperada: una versión nueva del SDK se revisa a mano.
 */
export function copiaDelModulo(modulo: string, original: string, version: string): string {
  const absoluta = `from"https://www.gstatic.com/firebasejs/${version}/${MODULO_BASE}"`;
  const importaciones = fragmentos(original, absoluta);
  const esperadas = modulo === MODULO_BASE ? 0 : 1;
  if (importaciones !== esperadas) {
    throw new Error(`${modulo}: se esperaban ${esperadas} importaciones de gstatic y hay ${importaciones}`);
  }
  const mapa = `\n//# sourceMappingURL=${modulo}.map\n`;
  if (fragmentos(original, 'sourceMappingURL=') !== 1 || !original.endsWith(mapa)) {
    throw new Error(`${modulo}: no termina con la referencia a su mapa de código`);
  }
  const copia = original.slice(0, -mapa.length).replace(absoluta, `from"./${MODULO_BASE}"`);
  if (/\bfrom\s*["']https?:|\bimport\s*\(\s*["']https?:|\bimport\s*["']https?:/.test(copia)) {
    throw new Error(`${modulo}: la copia aún importa de otro origen`);
  }
  return copia;
}

/** Los tipos de un módulo de la copia: los del subpaquete del que sale, sin declarar nada propio. */
function tiposDelModulo(subpaquete: string): string {
  return `// Tipos del módulo vecino: los del subpaquete npm del que es copia (herramientas/terceros/firebase.ts).\nexport * from '${subpaquete}';\n`;
}

/** La versión fijada y la integridad del paquete, según package.json y package-lock.json. */
function paqueteFijado(raiz: URL): { version: string; integrity: string } {
  const { devDependencies } = JSON.parse(readFileSync(new URL('package.json', raiz), 'utf8')) as {
    devDependencies: Record<string, string>;
  };
  const bloqueo = JSON.parse(readFileSync(new URL('package-lock.json', raiz), 'utf8')) as {
    packages: Record<string, { version?: string; integrity?: string }>;
  };
  const { version, integrity } = bloqueo.packages[`node_modules/${PAQUETE}`] ?? {};
  const instalado = JSON.parse(readFileSync(new URL('package.json', ORIGEN), 'utf8')) as {
    version: string;
    license: string;
  };
  const fijada = devDependencies[PAQUETE];
  if (!version || !integrity || fijada !== version || instalado.version !== version) {
    throw new Error(
      `${PAQUETE} debe estar fijado a una versión exacta e instalado: package.json dice ${fijada}, ` +
        `package-lock.json ${version} y node_modules ${instalado.version}`,
    );
  }
  if (instalado.license !== LICENCIA.nombre) {
    throw new Error(`${PAQUETE} declara la licencia ${instalado.license} y se esperaba ${LICENCIA.nombre}`);
  }
  return { version, integrity };
}

/**
 * La copia que corresponde al paquete instalado, sin escribir nada.
 *
 * @param raiz - La raíz del repositorio.
 * @returns El contenido de cada archivo de web/terceros/firebase/, con procedencia.json al final.
 */
export function copiaEsperada(raiz: URL = RAIZ): Copia {
  const { version, integrity } = paqueteFijado(raiz);
  const copia = new Map<string, string>();
  const archivos: Procedencia['archivos'] = {};
  for (const [modulo, subpaquete] of Object.entries(MODULOS)) {
    const original = readFileSync(new URL(modulo, ORIGEN), 'utf8');
    const contenido = copiaDelModulo(modulo, original, version);
    const tipos = tiposDelModulo(subpaquete);
    copia.set(modulo, contenido);
    copia.set(modulo.replace(/\.js$/, '.d.ts'), tipos);
    archivos[modulo] = { original: sha256(original), copia: sha256(contenido) };
    archivos[modulo.replace(/\.js$/, '.d.ts')] = { original: null, copia: sha256(tipos) };
  }
  const licencia = readFileSync(new URL(LICENCIA.fuente, raiz), 'utf8');
  if (sha256(licencia) !== SHA256_DE_APACHE_2_0) {
    throw new Error(`${LICENCIA.fuente} no es el texto canónico de la licencia ${LICENCIA.nombre}`);
  }
  copia.set(LICENCIA.archivo, licencia);
  archivos[LICENCIA.archivo] = { original: null, copia: sha256(licencia) };
  const procedencia: Procedencia = {
    paquetes: { [PAQUETE]: { version, integrity, licencia: LICENCIA.nombre } },
    modificacion: MODIFICACION,
    archivos,
  };
  copia.set(PROCEDENCIA, `${JSON.stringify(procedencia, null, 2)}\n`);
  return copia;
}

/** Los archivos de la copia que faltan en `destino` o no coinciden con lo esperado. */
export function archivosDistintos(esperada: Copia, destino: URL = DESTINO): string[] {
  return [...esperada].flatMap(([archivo, contenido]) => {
    const ruta = new URL(archivo, destino);
    return existsSync(ruta) && readFileSync(ruta, 'utf8') === contenido ? [] : [archivo];
  });
}

/** Comprueba la copia sin escribir, o la reescribe desde el paquete instalado. */
function principal(): void {
  const { values } = orden(USO).leer({ options: { comprobar: { type: 'boolean' } } });
  const esperada = copiaEsperada();
  const distintos = archivosDistintos(esperada);
  const carpeta = fileURLToPath(DESTINO);
  if (values.comprobar === true) {
    if (distintos.length > 0) {
      throw new Error(
        `no coinciden con node_modules/${PAQUETE} en ${carpeta}: ${distintos.join(', ')}; ` +
          'la copia se reproduce con npm run terceros:firebase',
      );
    }
    console.log(`Copia de ${PAQUETE} al día en ${carpeta} (${esperada.size} archivos)`);
    return;
  }
  if (distintos.length === 0) {
    console.log(`Copia de ${PAQUETE} ya al día en ${carpeta}; no se escribe nada`);
    return;
  }
  mkdirSync(DESTINO, { recursive: true });
  for (const archivo of distintos) {
    writeFileSync(new URL(archivo, DESTINO), esperada.get(archivo) ?? '');
  }
  console.log(`Copia de ${PAQUETE} escrita en ${carpeta}: ${distintos.join(', ')}`);
}

if (import.meta.main) {
  await ejecutar(principal, `Copia de ${PAQUETE}`);
}
