// «Probar un ejemplo» en el paso 1: deja en la caja el ejemplo del idioma de la página, no envía nada y se retira en
// cuanto la persona escribe, envía o lo usa. En inglés tiene dos vías: con la IA, el relato largo, que lee el Keeper;
// sin ella, una frase corta, que el motor real lee y acierta (Nursing Professionals, ISCO-08 2221), y se cambia si la
// persona cambia la elección de la IA con el ejemplo intacto. En castellano y en catalán, siempre el relato.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { comprobarAtributos, pasoDePantalla } from '../../motores/ocupaciones/src/index.ts';
import { cargarDatos } from '../../src/plataforma/node/datos.ts';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { chooseKeeper, startKeeper, useKeeper } from '../../web/scripts/keeper/ui/core.js';
import { fijarIdioma, IDIOMAS, texto } from '../../web/scripts/textos.js';
import { keeperDoble } from '../web-keeper/ui-keeper-double.ts';
import { barra, base, documento, entorno, evento, nodo } from './dom.ts';

const RELATO_EN =
  'I work nights as a nurse on a hospital ward. I give patients their medication, check their vital signs, write up their charts and talk to families when something changes.';
/** La frase corta sin IA: un caso del banco inglés (motores/ocupaciones/pruebas/busqueda-ingles.test.ts). */
const CORTO_EN = 'I work as a nurse at the hospital';
/** Nursing Professionals (ISCO-08), la ocupación de la enfermera del ejemplo. */
const ENFERMERIA = '2221';

async function preparar(t: Parameters<typeof entorno>[0]) {
  entorno(t);
  base();
  const { campo, form } = barra();
  const boton = nodo('button', 'probar-ejemplo', form);
  boton.hidden = true;
  for (const idioma of IDIOMAS) {
    await cargarDiccionario(idioma);
  }
  const compositor = await import('../../web/scripts/recorrido/compositor.js');
  const ejemplo = await import('../../web/scripts/recorrido/ejemplo.js');
  const enviados: string[] = [];
  compositor.cambiarModo({ etiqueta: '', marcador: '', alEnviar: (escrito) => enviados.push(escrito) });
  compositor.iniciarCompositor();
  ejemplo.iniciarEjemplo();
  return { campo, form, boton, enviados, ejemplo };
}

test('el relato de ejemplo existe en los tres idiomas y el inglés es el del guion del vídeo', async () => {
  for (const idioma of IDIOMAS) {
    await cargarDiccionario(idioma);
    fijarIdioma(idioma);
    assert.notEqual(texto('recorrido.ejemplo.relato'), 'recorrido.ejemplo.relato', idioma);
    assert.match(texto('recorrido.ejemplo.boton'), /^\{0\}\S/, idioma);
  }
  fijarIdioma('en');
  assert.equal(texto('recorrido.ejemplo.relato'), RELATO_EN);
  assert.equal(texto('recorrido.ejemplo.corto'), CORTO_EN);
  assert.equal(texto('recorrido.ejemplo.boton'), '{0}Try an example');
});

/** Prepara el ejemplo con un Keeper en este dispositivo y la elección de la persona. */
async function conLaEleccion(t: Parameters<typeof entorno>[0], eleccion: 'device' | 'none') {
  const preparado = await preparar(t);
  useKeeper(keeperDoble().keeper);
  await startKeeper();
  await chooseKeeper(eleccion);
  return preparado;
}

test('en inglés, con la IA el ejemplo es el relato largo; sin ella, la frase corta', async (t) => {
  for (const [eleccion, esperado] of [
    ['device', RELATO_EN],
    ['none', CORTO_EN],
  ] as const) {
    const { campo, boton, enviados, ejemplo } = await conLaEleccion(t, eleccion);
    fijarIdioma('en');
    campo.value = '';
    ejemplo.ofrecerEjemplo();
    boton.dispatchEvent(evento('click'));
    assert.equal(campo.value, esperado, eleccion);
    assert.deepEqual(enviados, []);
  }
});

test('si la persona cambia la elección de la IA con el ejemplo intacto, el ejemplo cambia; si lo ha tocado, no', async (t) => {
  const { campo, boton, ejemplo } = await conLaEleccion(t, 'none');
  fijarIdioma('en');
  campo.value = '';
  ejemplo.ofrecerEjemplo();
  boton.dispatchEvent(evento('click'));
  assert.equal(campo.value, CORTO_EN);
  await chooseKeeper('device');
  assert.equal(campo.value, RELATO_EN);
  await chooseKeeper('none');
  assert.equal(campo.value, CORTO_EN);

  // Lo que la persona escribe es suyo: ya no se cambia.
  campo.value = `${CORTO_EN}, on nights`;
  campo.dispatchEvent(evento('input'));
  await chooseKeeper('device');
  assert.equal(campo.value, `${CORTO_EN}, on nights`);
});

test('en castellano y en catalán el ejemplo es el relato, con IA o sin ella', async (t) => {
  for (const idioma of ['es', 'ca'] as const) {
    for (const eleccion of ['device', 'none'] as const) {
      const { campo, boton, ejemplo } = await conLaEleccion(t, eleccion);
      fijarIdioma(idioma);
      campo.value = '';
      ejemplo.ofrecerEjemplo();
      boton.dispatchEvent(evento('click'));
      assert.equal(campo.value, texto('recorrido.ejemplo.relato'), `${idioma} ${eleccion}`);
    }
  }
});

test('la frase corta sin IA da Nursing Professionals con el motor real, como en el banco inglés', () => {
  const datos = cargarDatos(fileURLToPath(new URL('../../datos/', import.meta.url)));
  const atributos = comprobarAtributos(
    JSON.parse(
      readFileSync(
        new URL('../../motores/ocupaciones/src/recorrido/preguntas/atributos.json', import.meta.url),
        'utf8',
      ),
    ),
  );
  const pantalla = (respuestas: { pregunta: string; opcion: string }[]) =>
    pasoDePantalla(datos, atributos, { texto: CORTO_EN, idioma: 'en', respuestas }).paso;
  // Lo primero que propone el motor es enfermería: pregunta entre ella y la auxiliar, con ella delante, o la propone.
  const primero = pantalla([]);
  if (primero.tipo === 'propuesta') {
    assert.equal(primero.mejor.grupo, ENFERMERIA);
    return;
  }
  assert.equal(primero.tipo, 'pregunta');
  assert.equal(primero.pregunta.opciones[0]?.id, ENFERMERIA, JSON.stringify(primero.pregunta));
  const tras = pantalla([{ pregunta: primero.pregunta.id, opcion: ENFERMERIA }]);
  assert.equal(tras.tipo, 'propuesta', JSON.stringify(tras));
  assert.equal(tras.tipo === 'propuesta' ? tras.mejor.grupo : '', ENFERMERIA);
});

test('el ejemplo rellena la caja en el idioma de la página, no envía nada y se retira', async (t) => {
  const { campo, boton, enviados, ejemplo } = await conLaEleccion(t, 'device');
  fijarIdioma('en');
  ejemplo.ofrecerEjemplo();
  assert.equal(boton.hidden, false);
  boton.dispatchEvent(evento('click'));
  assert.equal(campo.value, RELATO_EN);
  assert.equal(documento.activeElement, campo);
  assert.deepEqual(enviados, []);
  assert.equal(boton.hidden, true);
});

test('el ejemplo desaparece en cuanto la persona escribe o envía, y vuelve con la caja vacía', async (t) => {
  const { campo, form, boton, enviados, ejemplo } = await preparar(t);
  fijarIdioma('es');
  ejemplo.ofrecerEjemplo();
  campo.value = 'S';
  campo.dispatchEvent(evento('input'));
  assert.equal(boton.hidden, true);

  campo.value = '';
  ejemplo.ofrecerEjemplo();
  assert.equal(boton.hidden, false);
  campo.value = 'Soy cocinero';
  form.dispatchEvent(evento('submit'));
  assert.deepEqual(enviados, ['Soy cocinero']);
  assert.equal(boton.hidden, true);

  // Una conversación nueva con algo escrito en la caja no lo ofrece: no pisaría lo de la persona.
  campo.value = 'Mi borrador';
  ejemplo.ofrecerEjemplo();
  assert.equal(boton.hidden, true);
});

test('recorrido.html trae el botón oculto, y la hoja lo limita al paso 1', () => {
  const html = readFileSync(new URL('../../web/recorrido.html', import.meta.url), 'utf8');
  assert.match(html, /<button\s+type="button"\s+class="rc-control rc-ejemplo"\s+id="probar-ejemplo"\s+hidden\s/);
  assert.match(html, /data-texto="recorrido\.ejemplo\.boton"/);
  const css = readFileSync(new URL('../../web/estilos/recorrido/barra-de-escritura.css', import.meta.url), 'utf8');
  assert.match(css, /body:not\(\[data-paso="1"\]\) \.rc-ejemplo \{\s*display: none;/);
});
