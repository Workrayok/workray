import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ALCANCES_CLASIFICACION,
  CatalogoNoValido,
  CERTEZAS_CLASIFICACION,
  ESTADOS_CLASIFICACION,
  IDIOMAS_CLASIFICACION,
  MOTIVOS_POR_CONFIRMAR,
  NIVELES_CLASIFICACION,
  type ReferenciaEntregaCatalogo,
  VERSION_CATALOGO,
  VERSION_CATALOGO_CON_CLASIFICACION,
} from '../../src/catalogo-cursos/contrato.ts';
import { esClasificacion, MATERIAS_CLASIFICACION } from '../../src/catalogo-cursos/forma-clasificacion.ts';
import { leerCatalogo } from '../../src/catalogo-cursos/lectura.ts';
import { REFERENCIA } from '../../web/scripts/catalogo-cursos/referencia.js';
import { objeto } from '../ayudas/objeto-json.ts';

const VIGENTE = new Uint8Array(readFileSync(new URL(`../../web/${REFERENCIA.ruta}`, import.meta.url)));
const EJEMPLOS = objeto(
  JSON.parse(readFileSync(new URL('../fixtures/clasificacion-catalogo-ejemplos.json', import.meta.url), 'utf8')),
);
const VALIDOS = objeto(EJEMPLOS.validos);
const INVALIDOS = (EJEMPLOS.invalidos as unknown[]).map((caso) => objeto(caso));
/** «AAAA-MM-DDTHH:MM:SS»: un instante del catálogo hasta los segundos enteros. */
const HASTA_LOS_SEGUNDOS = 19;
const MILIS_POR_SEGUNDO = 1000;

/**
 * El primer segundo entero después del corte de la entrega vigente. Sale de su propio corte, no de una fecha fija,
 * así que es posterior con cualquier paquete, también con el de mañana.
 */
function capturaPosteriorAlCorte(): string {
  const { corte_proyeccion_utc: corte } = leerCatalogo(VIGENTE, REFERENCIA);
  const segundo = Date.parse(`${corte.slice(0, HASTA_LOS_SEGUNDOS)}Z`);
  assert.ok(Number.isFinite(segundo), corte);
  return `${new Date(segundo + MILIS_POR_SEGUNDO).toISOString().slice(0, HASTA_LOS_SEGUNDOS)}Z`;
}

/** La entrega vigente con otra versión y el bloque en su primera oferta; el lector no recalcula la revisión. */
function conClasificacion(version: number, bloque: unknown): readonly [Uint8Array, ReferenciaEntregaCatalogo] {
  const dato = objeto(JSON.parse(new TextDecoder().decode(VIGENTE)));
  dato.schema_version = version;
  const [primera] = dato.ofertas as Record<string, unknown>[];
  assert.ok(primera);
  primera.clasificacion = structuredClone(bloque);
  const bytes = new TextEncoder().encode(JSON.stringify(dato));
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  return [bytes, { sha256, bytes: bytes.byteLength, revision: REFERENCIA.revision }];
}

test('la entrega vigente de la web, en la versión 6 y sin clasificación, se sigue leyendo', () => {
  const catalogo = leerCatalogo(VIGENTE, REFERENCIA);
  assert.equal(catalogo.schema_version, VERSION_CATALOGO);
  assert.ok(catalogo.ofertas.every((oferta) => oferta.clasificacion === undefined));
});

test('se admite un ejemplo completo de cada estado, solos y juntos', () => {
  for (const [nombre, bloque] of Object.entries(VALIDOS)) {
    assert.ok(esClasificacion(bloque), nombre);
    const leida = leerCatalogo(...conClasificacion(VERSION_CATALOGO_CON_CLASIFICACION, bloque)).ofertas[0];
    assert.deepEqual(leida?.clasificacion, bloque, nombre);
  }
});

test('cada incumplimiento del contrato se rechaza, igual que en el productor', () => {
  for (const caso of INVALIDOS) {
    assert.equal(esClasificacion(caso.bloque), false, String(caso.caso));
    assert.throws(
      () => leerCatalogo(...conClasificacion(VERSION_CATALOGO_CON_CLASIFICACION, caso.bloque)),
      CatalogoNoValido,
      String(caso.caso),
    );
  }
});

test('la versión 6 no admite el bloque y la 7 sin bloques se lee como la 6', () => {
  assert.throws(() => leerCatalogo(...conClasificacion(VERSION_CATALOGO, VALIDOS.completo)), CatalogoNoValido);
  const dato = objeto(JSON.parse(new TextDecoder().decode(VIGENTE)));
  dato.schema_version = VERSION_CATALOGO_CON_CLASIFICACION;
  const bytes = new TextEncoder().encode(JSON.stringify(dato));
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const catalogo = leerCatalogo(bytes, { sha256, bytes: bytes.byteLength, revision: REFERENCIA.revision });
  assert.equal(catalogo.ofertas.length, leerCatalogo(VIGENTE, REFERENCIA).ofertas.length);
});

test('una evidencia de clasificación posterior al corte de la entrega se rechaza', () => {
  const bloque = structuredClone(objeto(VALIDOS.fuente));
  const [evidencia] = objeto(bloque.idioma).evidencias as Record<string, unknown>[];
  assert.ok(evidencia);
  evidencia.capturado_utc = capturaPosteriorAlCorte();
  assert.ok(esClasificacion(bloque));
  assert.throws(() => leerCatalogo(...conClasificacion(VERSION_CATALOGO_CON_CLASIFICACION, bloque)), CatalogoNoValido);
});

test('los vocabularios coinciden con los del esquema público', () => {
  const esquema = objeto(
    JSON.parse(
      readFileSync(new URL('../../plataforma_datos/cursos/esquemas/entrega_catalogo.json', import.meta.url), 'utf8'),
    ),
  );
  const definiciones = objeto(esquema.$defs);
  const admitidos = (nombre: string, campo: string): unknown => {
    const valor = objeto(objeto(objeto(definiciones[`dato_${nombre}`]).properties)[campo]);
    const [, admitido] = valor.anyOf as Record<string, unknown>[];
    assert.ok(admitido);
    return admitido.enum ?? objeto(admitido.items).enum;
  };
  assert.deepEqual(admitidos('idioma', 'valores'), [...IDIOMAS_CLASIFICACION]);
  assert.deepEqual(admitidos('nivel', 'valor'), [...NIVELES_CLASIFICACION]);
  assert.deepEqual(admitidos('materia', 'valores'), [...MATERIAS_CLASIFICACION].sort());
  const propiedades = objeto(objeto(definiciones.dato_nivel).properties);
  assert.deepEqual(objeto(propiedades.estado).enum, [...ESTADOS_CLASIFICACION]);
  assert.deepEqual(objeto(propiedades.alcance).enum, [null, ...ALCANCES_CLASIFICACION]);
  assert.deepEqual(objeto(propiedades.certeza).enum, [null, ...CERTEZAS_CLASIFICACION]);
  assert.deepEqual(objeto(propiedades.motivo_por_confirmar).enum, [null, ...MOTIVOS_POR_CONFIRMAR]);
});
