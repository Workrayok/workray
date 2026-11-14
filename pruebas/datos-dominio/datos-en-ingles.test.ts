// El inglés de los datos: el dominio sirve lo oficial marcado como oficial, la traducción de los nombres cortos como
// traducción y el castellano, marcado, donde no hay inglés (CNO-11, grupos de 1 a 3 cifras). Con el paquete real,
// ingles.json trae lo que dice su contrato y la ruta de grupos lo pone al lado de cada título con el sufijo `_en`.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { ContextoApi } from '../../src/api/contexto-api.ts';
import { hijos } from '../../src/api/rutas/grupos.ts';
import {
  alternativasEscoEn,
  textoDeTareaEn,
  tituloCnoEn,
  tituloEscoEn,
  tituloIscoEn,
} from '../../src/dominio/datos-en-idioma.ts';
import { esDatosIngles } from '../../src/dominio/esquemas-paquete.ts';
import type { Datos } from '../../src/dominio/tipos-paquete.ts';
import { cargarDatos } from '../../src/plataforma/node/datos.ts';

const CARPETA = fileURLToPath(new URL('../../datos/', import.meta.url));

function inglesDePrueba(): NonNullable<Datos['ingles']> {
  return {
    idioma: 'en',
    marca: 'traducido con IA',
    estado: 'oficial',
    aviso_traduccion: '',
    tareas: { tarea: { corto: 'Short', texto: 'official text' }, soloOit: { texto: 'only in English' } },
    grupos: { '1234': 'ISCO group' },
    ocupaciones: { oficio: 'Trade' },
    alternativas: { oficio: ['Craft'] },
    fuentes: {
      oit: { cita: '' },
      esco: { cita: '', licencia: '', modificaciones: '', version: '', consultado: '' },
    },
  };
}

function datosDePrueba(): Datos {
  return {
    esco: {
      competencias: [],
      ocupaciones: {
        oficio: { uri: 'oficio', titulo: 'Oficio', isco08: '1234', competencias: [], alternativos: ['Menester'] },
      },
    },
    oit: { fuente: { cita: '', aviso_adaptacion: '' }, ocupaciones: {}, tareas: {} },
    clasificaciones: {
      cno11: { '4321': { titulo: 'Grupo CNO', nivel: '4', padre: '432' } },
      isco08_es: { '1': 'Gran grupo', '1234': 'Grupo ISCO' },
      isco08_a_cno11: {},
    },
    cambra: {
      fuente: '',
      estado: '',
      ocupados_cno3: {},
      contratacion_cno4: {},
      variacion_contratacion_total: 0,
      genero: { mujeres_exposicion_media_o_alta: 0, hombres_exposicion_media_o_alta: 0, pagina_impresa: 0 },
    },
    textos: {
      tareas: { tarea: { corto: 'Corto', texto_es: 'Texto', ia_podria: 'IA', lo_tuyo: 'Lo tuyo' } },
      competencias_por_ocupacion: {},
      aviso_traduccion: '',
    },
    catalan: {
      idioma: 'ca',
      marca: '',
      estado: '',
      aviso_traduccion: '',
      tareas: { tarea: { corto: 'Curt', texto: 'Text' } },
      grupos: { '1': 'Gran grup', '1234': 'Grup ISCO' },
      ocupaciones: { oficio: 'Ofici' },
      grupos_cno11: { '4321': 'Grup CNO' },
      fuente_grupos: { cita: '', licencia: '', consultado: '' },
    },
    ingles: inglesDePrueba(),
  };
}

test('en inglés, los títulos oficiales llegan marcados como oficiales y lo que no tiene inglés, en castellano', () => {
  const datos = datosDePrueba();
  assert.deepEqual(tituloIscoEn(datos, '1234', 'en'), { texto: 'ISCO group', idioma: 'en', oficial: true });
  assert.deepEqual(tituloIscoEn(datos, '1', 'en'), { texto: 'Gran grupo', idioma: 'es' });
  assert.deepEqual(tituloIscoEn(datos, '1', 'ca'), { texto: 'Gran grup', idioma: 'ca', oficial: true });
  assert.equal(tituloIscoEn(datos, 'inexistente', 'en'), null);
  // La CNO-11 no tiene nombre oficial inglés: ni se inventa ni se cuela el catalán.
  assert.deepEqual(tituloCnoEn(datos, '4321', 'en'), { texto: 'Grupo CNO', idioma: 'es' });
  assert.deepEqual(tituloCnoEn(datos, '4321', 'ca'), { texto: 'Grup CNO', idioma: 'ca', oficial: true });
  assert.deepEqual(tituloEscoEn(datos, 'oficio', 'en'), { texto: 'Trade', idioma: 'en', oficial: true });
  assert.deepEqual(tituloEscoEn(datos, 'oficio', 'ca'), { texto: 'Ofici', idioma: 'ca' });
});

test('en inglés, la tarea trae su texto oficial y su nombre corto traducido; lo demás, en castellano', () => {
  const datos = datosDePrueba();
  assert.deepEqual(textoDeTareaEn(datos, 'tarea', 'texto', 'en'), {
    texto: 'official text',
    idioma: 'en',
    oficial: true,
  });
  assert.deepEqual(textoDeTareaEn(datos, 'tarea', 'corto', 'en'), { texto: 'Short', idioma: 'en' });
  assert.deepEqual(textoDeTareaEn(datos, 'tarea', 'ia_podria', 'en'), { texto: 'IA', idioma: 'es' });
  assert.deepEqual(textoDeTareaEn(datos, 'tarea', 'lo_tuyo', 'en'), { texto: 'Lo tuyo', idioma: 'es' });
  // La tarea que la OIT solo publica en inglés: su texto oficial sí; un nombre corto, no lo hay en ningún idioma.
  assert.deepEqual(textoDeTareaEn(datos, 'soloOit', 'texto', 'en'), {
    texto: 'only in English',
    idioma: 'en',
    oficial: true,
  });
  assert.equal(textoDeTareaEn(datos, 'soloOit', 'corto', 'en'), null);
  assert.equal(textoDeTareaEn(datos, 'soloOit', 'texto', 'es'), null);
  assert.equal(textoDeTareaEn(datos, 'inexistente', 'texto', 'en'), null);
});

test('sin ingles.json, o sin el dato, el inglés cae al castellano marcado; un hueco vacío no cuenta', () => {
  const { ingles: _ingles, ...sinIngles } = datosDePrueba();
  assert.deepEqual(tituloIscoEn(sinIngles, '1234', 'en'), { texto: 'Grupo ISCO', idioma: 'es' });
  assert.deepEqual(tituloEscoEn(sinIngles, 'oficio', 'en'), { texto: 'Oficio', idioma: 'es' });
  assert.deepEqual(textoDeTareaEn(sinIngles, 'tarea', 'texto', 'en'), { texto: 'Texto', idioma: 'es' });
  assert.deepEqual(textoDeTareaEn(sinIngles, 'tarea', 'corto', 'en'), { texto: 'Corto', idioma: 'es' });
  const datos = datosDePrueba();
  assert.ok(datos.ingles);
  datos.ingles.tareas.tarea = { texto: 'official text', corto: '' };
  datos.ingles.ocupaciones.oficio = '';
  assert.deepEqual(textoDeTareaEn(datos, 'tarea', 'corto', 'en'), { texto: 'Corto', idioma: 'es' });
  assert.deepEqual(tituloEscoEn(datos, 'oficio', 'en'), { texto: 'Oficio', idioma: 'es' });
});

test('las denominaciones alternativas son las oficiales inglesas y, si no las hay, las castellanas', () => {
  const datos = datosDePrueba();
  assert.deepEqual(alternativasEscoEn(datos, 'oficio', 'en'), [{ texto: 'Craft', idioma: 'en', oficial: true }]);
  assert.deepEqual(alternativasEscoEn(datos, 'oficio', 'ca'), [{ texto: 'Menester', idioma: 'es' }]);
  assert.deepEqual(alternativasEscoEn(datos, 'oficio', 'es'), [{ texto: 'Menester', idioma: 'es' }]);
  assert.deepEqual(alternativasEscoEn(datos, 'inexistente', 'en'), []);
});

const DATOS = cargarDatos(CARPETA);

test('ingles.json del paquete: oficial de la OIT y de ESCO, con su forma, su huella y sin grupos que no existen', () => {
  const ingles = DATOS.ingles;
  assert.ok(ingles && esDatosIngles(ingles));
  assert.equal(ingles.idioma, 'en');
  assert.equal(ingles.estado, 'oficial');
  assert.equal(ingles.aviso_traduccion, DATOS.oit.fuente.aviso_adaptacion);
  assert.deepEqual(Object.keys(ingles.tareas), Object.keys(DATOS.oit.tareas));
  for (const [id, tarea] of Object.entries(DATOS.oit.tareas)) {
    assert.equal(ingles.tareas[id]?.texto, tarea.texto_en, id);
  }
  const codigos = Object.keys(ingles.grupos);
  assert.deepEqual(codigos, Object.keys(DATOS.oit.ocupaciones));
  assert.ok(codigos.every((codigo) => /^\d{4}$/.test(codigo)));
  assert.deepEqual(Object.keys(ingles.ocupaciones), Object.keys(DATOS.esco.ocupaciones));
  assert.ok(Object.keys(ingles.alternativas).every((esco) => Object.hasOwn(DATOS.esco.ocupaciones, esco)));
  const manifiesto = JSON.parse(readFileSync(`${CARPETA}manifiesto.json`, 'utf8'));
  const huella = createHash('sha256')
    .update(readFileSync(`${CARPETA}ingles.json`))
    .digest('hex');
  assert.equal(manifiesto['ingles.json'].sha256, huella);
});

const CORRECTO = 200;
const CIFRAS_DE_UN_GRUPO_CON_FICHA = 4;

/** Lo que la ruta de grupos usa del contexto: los datos y los orígenes de las cabeceras. */
const CONTEXTO = { datos: DATOS, origenesPermitidos: [] } as unknown as ContextoApi;

async function hijosDe(padre: string, idioma: string): Promise<Record<string, unknown>[]> {
  const url = new URL(`https://grupos.test/api/grupos?padre=${padre}&idioma=${idioma}`);
  const respuesta = await hijos(CONTEXTO, new Request(url), url);
  assert.equal(respuesta.status, CORRECTO);
  return ((await respuesta.json()) as { hijos: Record<string, unknown>[] }).hijos;
}

test('/api/grupos?idioma=en pone al lado el título oficial inglés, o null si el grupo no lo tiene', async () => {
  const grandes = await hijosDe('', 'en');
  assert.ok(grandes.length > 0);
  assert.ok(grandes.every((grupo) => grupo.titulo_en === null && grupo.titulo_ca === null));
  const conFicha = (await hijosDe('422', 'en')).filter(
    (grupo) => String(grupo.isco08).length === CIFRAS_DE_UN_GRUPO_CON_FICHA,
  );
  assert.ok(conFicha.length > 0);
  for (const grupo of conFicha) {
    assert.equal(grupo.titulo_en, DATOS.oit.ocupaciones[String(grupo.isco08)]?.titulo_en);
    assert.equal(grupo.titulo_ca, null);
  }
  const enCatalan = await hijosDe('', 'ca');
  assert.ok(enCatalan.every((grupo) => typeof grupo.titulo_ca === 'string' && grupo.titulo_en === null));
  assert.ok(
    (await hijosDe('', 'es')).every(
      (grupo) => !Object.hasOwn(grupo, 'titulo_ca') && !Object.hasOwn(grupo, 'titulo_en'),
    ),
  );
});
