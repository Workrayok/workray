import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PROBLEMAS } from '../../src/api/problemas.ts';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { RAIZ_DE_LOS_PROBLEMAS } from '../../web/scripts/protocolo-web.js';
import {
  avisosDeModeracion,
  ERROR_DE_PLAZO,
  ERROR_SIN_LIMPIEZA,
  ERRORES_DEL_MOTOR,
  ErrorFaro,
  errorDeCancelacion,
  errorDeLaRespuesta,
  esCancelacion,
  motivoDelFallo,
  sePuedeReintentar,
} from '../../web/scripts/recorrido/api/errores.js';
import { fijarIdioma, traducible } from '../../web/scripts/textos.js';

await cargarDiccionario('es');
await cargarDiccionario('ca');

const CONTENIDO_NO_ADMITIDO = 422,
  SERVICIO_NO_DISPONIBLE = 503,
  PROHIBIDO = 403,
  SALIDA_INVALIDA = 502;

test('problemas reconocidos coinciden con contrato real y conservan motivos/distinciones', () => {
  for (const problema of Object.values(ERRORES_DEL_MOTOR)) {
    assert.ok(Object.hasOwn(PROBLEMAS, problema));
  }
  const moderacion = errorDeLaRespuesta(CONTENIDO_NO_ADMITIDO, {
    type: `${RAIZ_DE_LOS_PROBLEMAS}contenido_no_admitido`,
  });
  assert.equal(motivoDelFallo(moderacion), 'contenido');
  assert.equal(avisosDeModeracion(moderacion).length, 0);
  const sinServicio = errorDeLaRespuesta(SERVICIO_NO_DISPONIBLE, {});
  assert.equal(motivoDelFallo(sinServicio), 'servicioNoDisponible');
  assert.equal(sePuedeReintentar(sinServicio), false);
  const cancelada = errorDeCancelacion();
  assert.equal(esCancelacion(cancelada), true);
});

test('moderación conserva solo avisos válidos y mensaje bilingüe sin alterar el cuerpo', () => {
  const cuerpo = { avisos: [{ tipo: 'ayuda', texto: 'Aviso' }, { tipo: 1, texto: 'no' }, null] };
  const error = errorDeLaRespuesta(CONTENIDO_NO_ADMITIDO, cuerpo);
  assert.deepEqual(avisosDeModeracion(error), [{ tipo: 'ayuda', texto: 'Aviso' }]);
  assert.equal(error.datos, cuerpo);
  fijarIdioma('es');
  const es = errorDeLaRespuesta(SERVICIO_NO_DISPONIBLE, {}).message;
  fijarIdioma('ca');
  const ca = errorDeLaRespuesta(SERVICIO_NO_DISPONIBLE, {}).message;
  assert.notEqual(es, ca);
  fijarIdioma('es');
});

test('un rechazo no identificado conserva su motivo general sin inventar la causa', () => {
  const respuesta = errorDeLaRespuesta(PROHIBIDO, { type: `${RAIZ_DE_LOS_PROBLEMAS}problema_desconocido` });
  assert.equal(motivoDelFallo(respuesta), 'otro');
  assert.equal(sePuedeReintentar(respuesta), true);
  for (const idioma of ['es', 'ca']) {
    fijarIdioma(idioma);
    assert.equal(
      errorDeLaRespuesta(PROHIBIDO, { type: `${RAIZ_DE_LOS_PROBLEMAS}problema_desconocido` }).message,
      errorDeLaRespuesta(PROHIBIDO, {}).message,
    );
  }
  fijarIdioma('es');
  const salida = errorDeLaRespuesta(SALIDA_INVALIDA, { type: `${RAIZ_DE_LOS_PROBLEMAS}salida_invalida` });
  assert.equal(motivoDelFallo(salida), 'salida');
  assert.equal(sePuedeReintentar(salida), true);
});

test('el fallo del filtro local conserva la protección y permite buscar en la clasificación oficial', () => {
  for (const idioma of ['es', 'ca']) {
    fijarIdioma(idioma);
    const fallo = new ErrorFaro(traducible(ERROR_SIN_LIMPIEZA), 0);
    assert.equal(motivoDelFallo(fallo), 'sinLimpieza');
    assert.equal(sePuedeReintentar(fallo), false);
    assert.match(fallo.message, /(?:en este dispositivo|en aquest dispositiu)/);
    assert.match(fallo.message, /class?ificaci[oó]n? oficial/i);
    assert.doesNotMatch(fallo.message, /(?:seguir sin IA|continuar sense IA)/i);
  }
  fijarIdioma('es');
});

test('plazo y fallo sin respuesta conservan sus causas y el reintento', () => {
  for (const idioma of ['es', 'ca']) {
    fijarIdioma(idioma);
    const plazo = new ErrorFaro(traducible(ERROR_DE_PLAZO), 0);
    const sinRespuesta = new ErrorFaro(traducible('recorrido.error.generico'), 0);
    assert.equal(motivoDelFallo(plazo), 'tarda');
    assert.equal(motivoDelFallo(sinRespuesta), 'conexion');
    assert.equal(sePuedeReintentar(plazo), true);
    assert.equal(sePuedeReintentar(sinRespuesta), true);
  }
  fijarIdioma('es');
});
