// Ensayo: cuántos JavaScript descarga cada escenario en una primera visita con perfil limpio. Se cuentan en el servidor
// (fixture.ts) todas las peticiones GET de la página, de sus Workers y del service worker cuyo destino es un script, un
// Worker o un service worker, o cuya ruta acaba en .js o .mjs, hasta que se cumplen las dos condiciones: el hito del
// escenario y el service worker activado. Se informan dos cifras: direcciones
// distintas y peticiones totales (una dirección que piden la página y la precarga cuenta dos veces en la segunda).
// Aparte, cuántas de esas peticiones son repeticiones de autenticación, con la regla del presupuesto
// (presupuesto-cifras.mjs): siguen contando en las dos cifras.
// En Chromium se contrasta con las peticiones que ve el propio contexto. Cada escenario falla si alguna cifra supera
// su presupuesto (presupuesto-descargas.mjs). Los dos criterios de JavaScript, el del servidor y el del contexto, son
// los del presupuesto de rendimiento (presupuesto-criterios.mjs).
// La construcción se sirve con el fixture (fixture.ts), que da su web con el servidor de Node local.
//
//   node pruebas/navegadores/descargas-js.mjs --artefacto minima=<dist> [--artefacto …] [--motor chromium …] \
//     [--salida <carpeta>]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { ESTADO_HTTP } from '../../src/comun/estados-http.ts';
import { contextoConCache } from './cache-fiel.mjs';
import { crearFixture } from './fixture.ts';
import {
  argumentos,
  arrancar,
  esperarServiceWorkerActivado,
  OPCIONES_DE_CONTEXTO,
  preferenciasDelRecorrido,
  primerMensaje,
  servible,
} from './paquete-comun.mjs';
import { repeticionesDeAutenticacion } from './presupuesto-cifras.mjs';
import { esJavaScriptDelContexto, esJavaScriptDelServidor } from './presupuesto-criterios.mjs';
import { comprobarPresupuesto, presupuestoDe } from './presupuesto-descargas.mjs';

/** El idioma de la página ya aplicado: su diccionario se ha cargado. */
async function idiomaAplicado(pagina) {
  await pagina.waitForFunction(() => document.documentElement.lang === 'es' && document.readyState === 'complete');
}

const ESCENARIOS = [
  { nombre: 'inicio', ruta: '/inicio.html', hito: idiomaAplicado },
  { nombre: 'recorrido real', ruta: '/recorrido.html', hito: (p) => primerMensaje(p) },
  {
    nombre: 'informe',
    ruta: '/informe-ejemplo.html',
    hito: (p) => p.locator('#contenido').first().waitFor({ state: 'visible' }),
  },
];

/** El presupuesto de cada escenario, comprobado antes de arrancar ningún navegador: si falta uno, la prueba falla aquí. */
const PRESUPUESTO = Object.fromEntries(ESCENARIOS.map(({ nombre }) => [nombre, presupuestoDe(nombre)]));

/** Las dos cifras de una lista de rutas pedidas. */
const cifras = (rutas) => ({ direcciones: new Set(rutas).size, peticiones: rutas.length });

/**
 * El contexto del escenario, con perfil limpio y la caché HTTP del navegador como contra el dominio real
 * (cache-fiel.mjs): lo que la página ya ha descargado y el service worker vuelve a pedir puede salir de ella. En
 * Chromium anota además las peticiones de JavaScript que ve el propio contexto.
 */
async function contextoContado(sesion, motor) {
  const contexto = await contextoConCache(sesion, motor, { ...OPCIONES_DE_CONTEXTO });
  await contexto.addInitScript(preferenciasDelRecorrido);
  const vistas = motor === 'chromium' ? [] : null;
  contexto.on('request', (peticion) => {
    const ruta = new URL(peticion.url()).pathname;
    const tipo = peticion.resourceType();
    if (vistas && peticion.method() === 'GET' && esJavaScriptDelContexto({ ruta, tipo })) {
      vistas.push({ ruta, tipo, desde: peticion.serviceWorker() ? 'service worker' : 'página o Worker' });
    }
  });
  return { contexto, vistas };
}

/** Las dos condiciones: el hito del escenario y el service worker activado. */
async function hitoYServiceWorker(pagina, escenario) {
  await escenario.hito(pagina);
  return esperarServiceWorkerActivado(pagina);
}

async function medir({ sesion, motor, construccion, escenario }) {
  const fixture = await crearFixture(construccion.artefacto);
  const { contexto, vistas } = await contextoContado(sesion, motor);
  try {
    const pagina = await contexto.newPage();
    const respuesta = await pagina.goto(`${fixture.origen}${escenario.ruta}`);
    assert.equal(respuesta?.status(), ESTADO_HTTP.correcto, `${escenario.ruta} responde`);
    const serviceWorker = await hitoYServiceWorker(pagina, escenario);
    // Las dos condiciones se han cumplido: aquí termina el recuento.
    const deJavaScript = fixture.peticiones.filter((p) => p.metodo === 'GET' && esJavaScriptDelServidor(p));
    const servidor = deJavaScript.map((p) => ({ ruta: p.ruta, destino: p.destino ?? null }));
    const contraste = vistas ? [...vistas] : null;
    assert.deepEqual(fixture.errores, [], 'El servidor de pruebas no ha fallado');
    return {
      hito: true,
      serviceWorker,
      ...cifras(servidor.map((p) => p.ruta)),
      repeticionesDeAutenticacion: repeticionesDeAutenticacion(deJavaScript),
      urls: servidor,
      contraste: contraste
        ? { ...cifras(contraste.map((p) => p.ruta)), urls: contraste }
        : 'el contexto no ve las peticiones del service worker en este motor',
    };
  } finally {
    await contexto.close();
    await fixture.cerrar();
  }
}

const opciones = argumentos();
const registro = {};
const salida = opciones.salida;
if (salida) {
  mkdirSync(salida, { recursive: true });
}
after(() => {
  for (const [nombre, porMotor] of Object.entries(registro)) {
    const texto = `${JSON.stringify({ presupuesto: PRESUPUESTO, ...porMotor }, null, 1)}\n`;
    if (salida) {
      writeFileSync(join(salida, `descargas-${nombre}.json`), texto);
    }
  }
});

for (const { nombre, carpeta } of opciones.artefactos) {
  const construccion = await servible(carpeta);
  registro[nombre] = {
    artefacto: carpeta,
    servidor: construccion.servidor,
    construccion: construccion.construccion,
  };
  for (const motor of opciones.motores) {
    test(`descargas JS de ${nombre} en ${motor}: dentro del presupuesto de cada escenario`, async (t) => {
      const sesion = await arrancar(motor);
      registro[nombre][motor] = {};
      try {
        for (const escenario of ESCENARIOS) {
          await t.test(escenario.nombre, async () => {
            let medida;
            try {
              medida = await medir({ sesion, motor, construccion, escenario });
            } catch (error) {
              registro[nombre][motor][escenario.nombre] = { hito: false, error: String(error).split('\n')[0] };
              throw error;
            }
            registro[nombre][motor][escenario.nombre] = medida;
            const { dentro, motivo } = comprobarPresupuesto(escenario.nombre, medida);
            assert.ok(dentro, `${nombre} · ${motor} · ${escenario.nombre}: ${motivo}`);
          });
        }
      } finally {
        await sesion.cerrar();
      }
    });
  }
}
