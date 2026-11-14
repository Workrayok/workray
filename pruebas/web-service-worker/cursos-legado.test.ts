import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { textoPoliticaCache } from '../../herramientas/web/politica-cache.ts';
import { politicaSeccionesInicial, SECCIONES_WEB } from '../../src/administracion/secciones-web.js';
import { BASES, pedir, servicio } from './ayudas.ts';

const HTML = '<h1>Copia conocida</h1>';
const HUELLA = createHash('sha256').update(HTML).digest('hex');
const REVISION = 7;
const NO_DISPONIBLE = 503;
for (const base of BASES) {
  test(`caché v1 se conserva pero no autoriza secciones sin identidad: ${base}`, async () => {
    const sw = servicio(base, {
      politica: textoPoliticaCache(),
      archivos: ['inicio.html', 'biblioteca.html', 'cursos.html'],
      paginasSecciones: [
        ['biblioteca.html', HUELLA],
        ['cursos.html', HUELLA],
      ],
    });
    const { cursos: _curso, ...legadas } = politicaSeccionesInicial();
    const documento = { version: 1, revision: REVISION, secciones: legadas };
    const contenido = JSON.stringify(documento);
    const ids = SECCIONES_WEB.map(({ id }) => id).filter((id) => id !== 'cursos');
    const clave = `${sw.urlDe('secciones.json')}?revision=${REVISION}&estado=${ids.map((id) => Number(documento.secciones[id])).join('')}`;
    sw.guardadas.set(`faro-secciones:${base}`, new Map([[clave, Response.json(documento)]]));
    sw.guardadas.set(sw.nombreCopia, new Map([[sw.urlDe('biblioteca.html'), new Response(HTML)]]));
    assert.equal((await pedir(sw, 'biblioteca.html')).estado, NO_DISPONIBLE);
    assert.equal((await pedir(sw, 'cursos.html')).estado, NO_DISPONIBLE);
    assert.equal(await sw.guardadas.get(`faro-secciones:${base}`)?.get(clave)?.clone().text(), contenido);
  });
}
