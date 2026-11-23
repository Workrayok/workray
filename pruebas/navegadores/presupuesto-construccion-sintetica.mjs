// Una construcción sintética con la forma de servible() (paquete-comun.mjs), para las pruebas sin navegador del
// presupuesto de rendimiento: una carpeta con un artefacto.json sin archivos de web, de modo que precomprimir()
// (presupuesto-servidor.mjs) no tenga nada que comprimir y lo servido conste con su huella.
import { createHash } from 'node:crypto';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** La construcción, en una carpeta temporal nueva; `retirar()` la borra. */
export function construccionSintetica() {
  const carpeta = mkdtempSync(join(realpathSync(tmpdir()), 'faro-construccion-sintetica-'));
  const descriptor = Buffer.from(JSON.stringify({ version: 1, archivos: [] }));
  writeFileSync(join(carpeta, 'artefacto.json'), descriptor);
  return {
    artefacto: { directorio: carpeta, fichas: new Map() },
    servidor: 'construcción sintética',
    construccion: { carpeta, sha256Artefacto: sha256(descriptor), revisionCodigo: null, version: null },
    retirar: () => rmSync(carpeta, { recursive: true, force: true }),
  };
}
