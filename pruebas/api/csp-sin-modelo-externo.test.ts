/** La raíz servida por Node conserva la CSP base y no llama a la API ni a un modelo externo. */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { IncomingMessage, type OutgoingHttpHeaders } from 'node:http';
import { Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { PORTADA } from '../../src/plataforma/cabeceras-web.ts';
import { crearServidor } from '../../src/plataforma/node/servidor.ts';
import { POLITICA_DE_CONTENIDOS } from '../../src/plataforma/politica-de-contenidos.ts';

const PUERTO_SINTETICO = 80;

class RespuestaSintetica {
  estado = 0;
  cuerpo = '';
  readonly cabeceras: OutgoingHttpHeaders = {};
  getHeader(nombre: string) {
    return this.cabeceras[nombre];
  }
  setHeader(nombre: string, valor: string) {
    this.cabeceras[nombre] = valor;
    return this;
  }
  writeHead(estado: number, cabeceras: OutgoingHttpHeaders) {
    this.estado = estado;
    Object.assign(this.cabeceras, cabeceras);
    return this;
  }
  end(cuerpo = '') {
    this.cuerpo = cuerpo;
    return this;
  }
}

test('Node redirige la raíz a la portada con la CSP base sin invocar la API ni la inferencia', (t) => {
  const carpeta = mkdtempSync(join(tmpdir(), 'Modelo externo Año 2026 '));
  const web = join(carpeta, 'web');
  mkdirSync(web);
  t.after(() => rmSync(carpeta, { recursive: true, force: true }));
  const servidor = crearServidor({
    web,
    archivoAutoridadSecciones: join(carpeta, 'autoridad-secciones.sqlite'),
    puerto: PUERTO_SINTETICO,
    anfitrion: '127.0.0.1',
    api: async () => assert.fail('No se debe invocar API ni inferencia'),
  });
  assert.equal(servidor.listening, false);
  const socket = new Socket();
  t.after(() => socket.destroy());
  const peticion = new IncomingMessage(socket);
  peticion.headers.host = '127.0.0.1';
  peticion.method = 'GET';
  peticion.url = '/';
  const respuesta = new RespuestaSintetica();
  servidor.emit('request', peticion, respuesta);
  assert.equal(respuesta.cabeceras['content-security-policy'], POLITICA_DE_CONTENIDOS);
  assert.equal(respuesta.cabeceras.location, PORTADA);
});
