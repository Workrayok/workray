// «Probar un ejemplo» en el paso 1: deja en la caja el relato de ejemplo del idioma de la página, no envía nada y se
// retira en cuanto la persona escribe, envía o lo usa.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { fijarIdioma, IDIOMAS, texto } from '../../web/scripts/textos.js';
import { barra, base, documento, entorno, evento, nodo } from './dom.ts';

const RELATO_EN =
  'I work nights as a nurse on a hospital ward. I give patients their medication, check their vital signs, write up their charts and talk to families when something changes.';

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
  assert.equal(texto('recorrido.ejemplo.boton'), '{0}Try an example');
});

test('el ejemplo rellena la caja en el idioma de la página, no envía nada y se retira', async (t) => {
  const { campo, boton, enviados, ejemplo } = await preparar(t);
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
