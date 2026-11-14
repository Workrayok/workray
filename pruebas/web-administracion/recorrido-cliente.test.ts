import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { crearRouterAdministrativo } from '../../src/administracion/http.ts';
import { AlmacenSesionRecorridoSqlite } from '../../src/plataforma/acceso-publico/sesion-recorrido-sqlite.ts';
import { AlmacenPublicoSqlite } from '../../src/plataforma/acceso-publico/sqlite.ts';
import { EXTENSIONES } from '../../src/plataforma/extensiones.ts';
import { crearClientePanel, type EstadoClientePanel } from '../../web/administracion/cliente.js';
import { escribirSinAlarma } from '../ayudas/alarma-durable.ts';
import { motorPanel, OPCIONES_PANEL, POLITICA_PANEL } from '../ayudas/persistencia-panel.ts';

const ORIGEN = 'https://panel.example';
const CAMBIOS_ENVIADOS = 3;

function crearTransporte(
  router: (peticion: Request) => Promise<Response>,
  enviadas: string[],
  fallos: { perder: boolean; invalidar: boolean },
): typeof fetch {
  return async (ruta, opciones) => {
    enviadas.push(String(ruta));
    if (fallos.invalidar && String(ruta).endsWith('/recorrido/leer')) {
      return Response.json({ error: 'sesion_inactiva' }, { status: 403 });
    }
    const headers = new Headers(opciones?.headers);
    headers.set('origin', ORIGEN);
    headers.set('sec-fetch-site', 'same-origin');
    const respuesta = await router(new Request(new URL(String(ruta), ORIGEN), { ...opciones, headers }));
    if (fallos.perder && String(ruta).endsWith('/recorrido/cambiar')) {
      throw new TypeError('respuesta sintética perdida');
    }
    return respuesta;
  };
}

/** El modo al que cambia el panel: la primera extensión del registro o, sin extensiones, de nuevo el real. */
const modo = EXTENSIONES[0]?.id ?? 'real';

test('cliente usa la sesión sin exponerla, conserva el CAS y no reenvía un conflicto', async () => {
  const db = new DatabaseSync(':memory:');
  try {
    const sql = motorPanel(db);
    new AlmacenPublicoSqlite(sql, OPCIONES_PANEL);
    const almacen = new AlmacenSesionRecorridoSqlite(sql, { ahora: OPCIONES_PANEL.ahora, cubrir: escribirSinAlarma });
    await almacen.prepararPanel(POLITICA_PANEL);
    const router = crearRouterAdministrativo({
      origen: ORIGEN,
      almacen,
      recorrido: almacen,
      guardiaAdministrativa: async () => ({ emisor: 'https://fixture.cloudflareaccess.com', sujeto: 'administrador' }),
    });
    const enviadas: string[] = [];
    const fallos = { perder: false, invalidar: false };
    const pedir = crearTransporte(router, enviadas, fallos);
    const estados: EstadoClientePanel[] = [];
    const cliente = crearClientePanel({ pedir, alCambiar: (estado) => estados.push(estado) });
    assert.equal(await cliente.operarRecorrido(null), null);
    await cliente.abrir();
    const lectura = await cliente.operarRecorrido(null);
    assert.deepEqual(lectura, { estado: 'activa', recorrido: { version: 1, revision: 0, modo: 'real' } });
    const guardado = await cliente.operarRecorrido({ revisionEsperada: 0, modo });
    assert.deepEqual(guardado, { estado: 'cambiado', recorrido: { version: 1, revision: 1, modo } });
    const conflicto = await cliente.operarRecorrido({ revisionEsperada: 0, modo: 'real' });
    assert.deepEqual(conflicto, { estado: 'conflicto', recorrido: { version: 1, revision: 1, modo } });
    assert.equal(enviadas.filter((ruta) => ruta.endsWith('/recorrido/cambiar')).length, 2);
    fallos.perder = true;
    assert.equal(await cliente.operarRecorrido({ revisionEsperada: 1, modo: 'real' }), null);
    assert.deepEqual(await almacen.leerRecorrido(), { version: 1, revision: 2, modo: 'real' });
    fallos.perder = false;
    await cliente.comprobar();
    assert.equal(enviadas.filter((ruta) => ruta.endsWith('/recorrido/cambiar')).length, CAMBIOS_ENVIADOS);
    assert.deepEqual((await cliente.operarRecorrido(null))?.recorrido, { version: 1, revision: 2, modo: 'real' });
    fallos.invalidar = true;
    assert.equal(await cliente.operarRecorrido(null), null);
    assert.equal(estados.at(-1)?.estado, 'caducada');
    const antes = enviadas.length;
    assert.equal(await cliente.operarRecorrido(null), null);
    assert.equal(enviadas.length, antes);
    cliente.destruir();
  } finally {
    db.close();
  }
});
