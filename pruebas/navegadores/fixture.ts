/**
 * HTTP real en loopback sobre la web de una construcción (dist/web), sin API: lo que se publica es una web estática.
 * Cada archivo del inventario de la construcción se entrega con los bytes de `artefacto.leer` (comprobados contra su
 * descriptor, o los que ponga un ensayo que altera la construcción) y las cabeceras de la web del servidor de Node;
 * todo lo demás (la página de una dirección que no existe, los métodos no admitidos) lo atiende el servidor de Node del
 * repositorio. No emula el alojamiento ni TLS.
 */
import assert from 'node:assert/strict';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { huellasDeLosMapas } from '../../herramientas/web/huellas-de-los-mapas.ts';
import { ESTADO_HTTP } from '../../src/comun/estados-http.ts';
import { IDENTIDAD_WEB } from '../../src/comun/identidad-web.ts';
import { type CabecerasDeLaWeb, cabecerasDeLaWeb, tipoPropioDe } from '../../src/plataforma/cabeceras-web.ts';
import { crearServidor } from '../../src/plataforma/node/servidor.ts';
import type { Artefacto } from './artefacto.ts';

const TIPOS: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
};
export interface PeticionObservada {
  ruta: string;
  metodo: string;
  ua: string | undefined;
  /** El destino que declara el navegador (`sec-fetch-dest`: script, worker, serviceworker…), si lo declara. */
  destino?: string | undefined;
  /** El estado HTTP con que se ha respondido, anotado al terminar la respuesta; sin él, no terminó o se abortó. */
  estado?: number;
}

/** Lo que sirve la web de una carpeta: sus cabeceras y su servidor de Node, que no escucha. */
interface WebServida {
  readonly cabeceras: CabecerasDeLaWeb;
  readonly servidor: Server;
}

async function detener(servidor: Server): Promise<void> {
  if (servidor.listening) {
    servidor.closeAllConnections();
    await new Promise<void>((ok, fallo) => servidor.close((error) => (error ? fallo(error) : ok())));
  }
}

/**
 * La web que sirve ahora la construcción, una por carpeta: si la construcción cambia (actualizacion-sw.mjs,
 * conmutable), la petición siguiente la atiende la web nueva, en el mismo origen.
 */
function websDeLaConstruccion(artefacto: Artefacto): () => WebServida {
  const webs = new Map<string, WebServida>();
  return () => {
    const web = artefacto.web;
    let servida = webs.get(web);
    if (!servida) {
      const huellaMapaModulos = huellasDeLosMapas(web).join(' ');
      servida = {
        cabeceras: cabecerasDeLaWeb(huellaMapaModulos),
        servidor: crearServidor({
          api: async () => new Response(null, { status: ESTADO_HTTP.noEncontrado }),
          web,
          puerto: 0,
          anfitrion: '127.0.0.1',
          huellaMapaModulos,
        }),
      };
      webs.set(web, servida);
    }
    return servida;
  };
}

/** Un archivo del inventario con las cabeceras con que lo entrega el servidor de Node (plataforma/node/servidor.ts). */
function entregar(res: ServerResponse, ruta: string, cuerpo: Uint8Array | ReadableStream, servida: WebServida): void {
  res.writeHead(ESTADO_HTTP.correcto, {
    'cache-control': 'no-cache',
    ...servida.cabeceras.paraRuta(ruta),
    'content-type': tipoPropioDe(ruta) ?? TIPOS[extname(ruta)] ?? 'application/octet-stream',
  });
  if (res.req.method === 'HEAD') {
    res.end();
  } else if (cuerpo instanceof Uint8Array) {
    res.end(cuerpo);
  } else {
    // Un cuerpo en flujo que falla (un ensayo que corta la conexión) destruye la respuesta, como una red que se cae:
    // el navegador ve la conexión perdida. Lo mismo hace el servidor de Node (src/plataforma/node/envio-de-archivos.ts).
    // Con .pipe() el fallo quedaba sin recoger y tiraba el proceso de la prueba.
    pipeline(Readable.fromWeb(cuerpo), res).catch(() => res.destroy());
  }
}

function montarTransporte(artefacto: Artefacto, origen: () => string, peticiones: PeticionObservada[]) {
  const webActual = websDeLaConstruccion(artefacto);
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    assert.equal(req.headers.host, new URL(origen()).host);
    assert.equal(req.headers['user-agent'], IDENTIDAD_WEB['User-Agent']);
    const ruta = new URL(`${origen()}${req.url}`).pathname;
    const peticion: PeticionObservada = {
      ruta,
      metodo: req.method ?? 'GET',
      ua: req.headers['user-agent'],
      destino: req.headers['sec-fetch-dest'] as string | undefined,
    };
    peticiones.push(peticion);
    res.once('finish', () => {
      peticion.estado = res.statusCode;
    });
    const servida = webActual();
    const ficha = `web${decodeURIComponent(ruta)}`;
    if (['GET', 'HEAD'].includes(peticion.metodo) && artefacto.fichas.has(ficha)) {
      entregar(res, ruta, artefacto.leer(ficha), servida);
      return;
    }
    servida.servidor.emit('request', req, res);
  };
}

export async function crearFixture(artefacto: Artefacto) {
  const errores: string[] = [];
  const peticiones: PeticionObservada[] = [];
  let origen = '';
  const atender = montarTransporte(artefacto, () => origen, peticiones);
  const servidor = createServer((req, res) => {
    void atender(req, res).catch((error: unknown) => {
      errores.push(String(error));
      if (!res.headersSent) {
        res.writeHead(ESTADO_HTTP.errorInterno);
      }
      res.end();
    });
  });
  try {
    await new Promise<void>((ok, fallo) => {
      servidor.once('error', fallo);
      servidor.listen(0, '127.0.0.1', ok);
    });
    const direccion = servidor.address();
    assert(direccion && typeof direccion !== 'string');
    origen = `http://127.0.0.1:${direccion.port}`;
    return {
      origen,
      errores,
      peticiones,
      apagar: () => detener(servidor),
      cerrar: () => detener(servidor),
    };
  } catch (error) {
    await detener(servidor);
    throw error;
  }
}

export type Fixture = Awaited<ReturnType<typeof crearFixture>>;
