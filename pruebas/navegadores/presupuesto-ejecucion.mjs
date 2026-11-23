// Un escenario del presupuesto de rendimiento medido, comprobado y anotado (presupuesto-rendimiento.mjs): dentro del
// límite total de su condición (presupuesto-plazo.mjs), con lo medido anotado tras cada hito y, si la medida no vale
// o el ensayo no puede medir, con el fallo añadido a lo medido, sin perderlo. Cada medida dice qué la sirvió
// (`servidoPor`): el fixture con el servidor de Node local y la construcción medida (su carpeta, la huella de su
// artefacto.json, su revisión y la VERSION de su service worker), comprobada al cargarla (servible() de
// paquete-comun.mjs).
import assert from 'node:assert/strict';
import { ESTADO_HTTP } from '../../src/comun/estados-http.ts';
import { crearFixture } from './fixture.ts';
import { bytesPorSegundo, CONDICIONES } from './presupuesto-condiciones.mjs';
import { medir } from './presupuesto-medida.mjs';
import { crearPlazoTotal, ESTADO } from './presupuesto-plazo.mjs';

/**
 * Lo que sirve el escenario (servible()): el servidor y la construcción. Está comprobado si la construcción se cargó
 * con su descriptor y sus huellas; sin construcción, consta sin comprobar.
 */
export function procedenciaDe(construccion) {
  const medida = construccion?.construccion ?? null;
  return { servidor: construccion?.servidor ?? null, construccion: medida, comprobado: Boolean(medida) };
}

/**
 * Lo que el ensayo exige para que la medición valga (`medida`, con lo que la sirvió); el resto se anota sin fallar.
 */
export function comprobarMedida(medida, nombreCondicion) {
  assert.deepEqual(medida.errores, [], 'El servidor del ensayo y el de arriba no han fallado');
  assert.equal(medida.servidor.sinIdentidadEsperada, 0, 'El navegador llega siempre con la identidad de la condición');
  assert.equal(medida.estadoNavegacion, ESTADO_HTTP.correcto, 'La página responde');
  if (!CONDICIONES[nombreCondicion].bajada) {
    const { interfaz, analisis } = medida.hitos;
    assert.ok(interfaz.alcanzado, `Sin red limitada la interfaz llega a estar usable: ${interfaz.error ?? ''}`);
    assert.ok(analisis?.alcanzado ?? true, `Sin red limitada el primer análisis llega: ${analisis?.error ?? ''}`);
  }
  assert.equal(medida.servidoPor?.comprobado, true, 'Lo que sirvió el escenario está comprobado, no solo declarado');
}

/**
 * Un escenario medido y anotado. `anotar` recibe lo medido tras cada hito y al final. Si la medida no vale o el ensayo
 * no puede medirlo, se anota lo medido (o lo último anotado) con `estado: fallo del arnés`, el estado que tenía al
 * medirlo y el `fallo`, y la prueba falla. `piezas` sustituye a medir() y al plazo en las pruebas sin navegador.
 */
export async function escenarioMedido(
  { sesion, motor, servible: construccion, nombreCondicion },
  escenario,
  anotar,
  { medirCon = medir, plazoTotal = crearPlazoTotal(CONDICIONES[nombreCondicion].limiteTotalMs) } = {},
) {
  const condicion = CONDICIONES[nombreCondicion];
  const servidoPor = procedenciaDe(construccion);
  let ultima = null;
  const anotarUltima = (medida) => {
    ultima = { ...medida, servidoPor: medida.servidoPor ?? servidoPor };
    anotar(ultima);
  };
  try {
    const medida = await medirCon({
      sesion,
      motor,
      escenario,
      condicion: { ...condicion, nombre: nombreCondicion, bytesPorSegundo: bytesPorSegundo(condicion) },
      arriba: async () => Object.assign(await crearFixture(construccion.artefacto), { procedencia: servidoPor }),
      plazoTotal,
      alAvanzar: anotarUltima,
    });
    anotarUltima(medida);
    comprobarMedida(ultima, nombreCondicion);
  } catch (error) {
    const fallo = String(error).split('\n')[0];
    anotar({ ...(ultima ?? { servidoPor }), estado: ESTADO.fallo, estadoAlMedir: ultima?.estado ?? null, fallo });
    throw error;
  } finally {
    plazoTotal.detener();
  }
}
