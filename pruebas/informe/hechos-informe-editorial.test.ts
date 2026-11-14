import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comprobarHechosDelInforme, comprobarRegistroHechos } from '../../herramientas/web/comprobar-hechos-informe.ts';
import { MS_POR_DIA } from '../../src/comun/tiempo.ts';
import {
  CAPACIDAD_DE_LA_IA,
  HECHOS_DEL_INFORME,
  NORMAS_DE_ALTO_RIESGO,
  OFERTAS_QUE_MENCIONAN_IA,
  PROXIMA_TICH,
} from '../../src/dominio/hechos-del-informe-breve.ts';
import { leerHechosDelInforme } from '../../src/dominio/registro-hechos-del-informe.ts';

const HOY = '2026-10-23';
const CAPACIDAD_PUBLICADA = 20.6;
const HORAS_PUBLICADAS = 1.6;
const ANIO_REFERENCIA = 2026;
const ANUNCIOS_PUBLICADOS = 13;
const FLUJOS_DEL_ENSAYO = 108;
const PRESUPUESTO_DEL_ENSAYO = 500;
const FUERA_DE_PORCENTAJE = 101;
test('las cuatro afirmaciones mantienen valores y su significado propio', () => {
  assert.deepEqual(
    [CAPACIDAD_DE_LA_IA.pct, CAPACIDAD_DE_LA_IA.horasPersona, CAPACIDAD_DE_LA_IA.anio],
    [CAPACIDAD_PUBLICADA, HORAS_PUBLICADAS, ANIO_REFERENCIA],
  );
  assert.deepEqual(
    [OFERTAS_QUE_MENCIONAN_IA.deCada100, OFERTAS_QUE_MENCIONAN_IA.anio],
    [ANUNCIOS_PUBLICADOS, ANIO_REFERENCIA],
  );
  assert.equal(PROXIMA_TICH, '2026-11-11');
  assert.equal(NORMAS_DE_ALTO_RIESGO.aplicacion, '2027-12-02');
  const { capacidad, ofertas_ia, proxima_tich, normas } = HECHOS_DEL_INFORME.afirmaciones;
  assert.equal(capacidad.flujos_del_benchmark, FLUJOS_DEL_ENSAYO);
  assert.equal(capacidad.presupuesto_pasos, PRESUPUESTO_DEL_ENSAYO);
  assert.equal(ofertas_ia.poblacion, 'Anuncios de empleo de Indeed en España');
  assert.equal(ofertas_ia.fecha_corte, null);
  assert.equal(proxima_tich.tipo, 'prevision-de-publicacion');
  assert.equal(normas.tipo, 'aplicacion-normativa');
});

test('la previsión no puede hacerse pasar por aplicación normativa ni se acepta un hecho sin consumidor', () => {
  const alterado = structuredClone(HECHOS_DEL_INFORME);
  const incorrecto = {
    ...alterado,
    afirmaciones: { ...alterado.afirmaciones, normas: alterado.afirmaciones.proxima_tich },
  };
  assert.throws(() => leerHechosDelInforme(incorrecto), /contrato editorial/u);
  assert.throws(
    () => leerHechosDelInforme({ ...alterado, afirmaciones: { ...alterado.afirmaciones, extra: {} } }),
    /contrato editorial/u,
  );
});

test('no se usa una cifra sin medida, población, procedencia completa y huella', () => {
  for (const campo of ['medida', 'poblacion', 'fuente'] as const) {
    const copia = structuredClone(HECHOS_DEL_INFORME);
    const { [campo]: _retirado, ...sinCampo } = copia.afirmaciones.capacidad;
    assert.throws(
      () => leerHechosDelInforme({ ...copia, afirmaciones: { ...copia.afirmaciones, capacidad: sinCampo } }),
      /contrato editorial/u,
    );
  }
  const copia = structuredClone(HECHOS_DEL_INFORME);
  copia.afirmaciones.capacidad.fuente.captura_sha256 = 'sin evidencia';
  assert.throws(() => leerHechosDelInforme(copia), /contrato editorial/u);
  const conCampoAjeno = { ...HECHOS_DEL_INFORME, rutaPrivada: '/privado/no-publicar' };
  assert.throws(() => leerHechosDelInforme(conCampoAjeno), /contrato editorial/u);
});

test('rechaza magnitudes inválidas sin sustituirlas por otra cifra', () => {
  for (const porcentaje of [-1, FUERA_DE_PORCENTAJE, Number.NaN, Number.POSITIVE_INFINITY]) {
    const copia = structuredClone(HECHOS_DEL_INFORME);
    copia.afirmaciones.capacidad.porcentaje = porcentaje;
    assert.throws(() => leerHechosDelInforme(copia), /contrato editorial/u);
  }
});

test('fechas imposibles o procedencia posterior a revisión impiden construir el registro', () => {
  const copia = structuredClone(HECHOS_DEL_INFORME);
  copia.afirmaciones.proxima_tich.fecha = '2026-02-30';
  assert.throws(() => leerHechosDelInforme(copia), /contrato editorial/u);
  copia.afirmaciones.proxima_tich.fecha = PROXIMA_TICH;
  copia.afirmaciones.capacidad.fuente.revisado_captura = '2026-10-24';
  assert.throws(() => leerHechosDelInforme(copia), /cronología/u);
});

test('el plazo editorial no se renueva al validar ni se confunde con la fecha de publicación prevista', () => {
  const antes = JSON.stringify(HECHOS_DEL_INFORME);
  const primero = comprobarHechosDelInforme(HECHOS_DEL_INFORME, HOY);
  const ultimoDia = comprobarHechosDelInforme(HECHOS_DEL_INFORME, '2026-10-30');
  assert.equal(primero.vence, '2026-10-30');
  assert.equal(primero.revision_pendiente, false);
  assert.deepEqual(ultimoDia, primero);
  assert.equal(comprobarHechosDelInforme(HECHOS_DEL_INFORME, '2026-10-31').revision_pendiente, true);
  assert.equal(JSON.stringify(HECHOS_DEL_INFORME), antes);
  assert.throws(() => comprobarHechosDelInforme(HECHOS_DEL_INFORME, '2026-10-22'), /anterior/u);
});

test('el vencimiento editorial avisa sin invalidar cifras de su periodo ni bloquear la construcción', () => {
  const antes = JSON.stringify(HECHOS_DEL_INFORME);
  const caducado = new Date(
    Date.parse(`${HECHOS_DEL_INFORME.revision.fecha}T00:00:00Z`) +
      (HECHOS_DEL_INFORME.revision.plazo_dias + 1) * MS_POR_DIA,
  )
    .toISOString()
    .slice(0, 10);
  const resultado = comprobarRegistroHechos(undefined, caducado);
  assert.equal(resultado.revision_pendiente, true);
  assert.equal(JSON.stringify(HECHOS_DEL_INFORME), antes);
});

test('revisar una captura no inventa una consulta remota ni rejuvenece su fecha', () => {
  const fuente = HECHOS_DEL_INFORME.afirmaciones.proxima_tich.fuente;
  assert.equal(fuente.capturado, '2026-10-06');
  assert.equal(fuente.revisado_captura, '2026-10-23');
  assert.equal(HECHOS_DEL_INFORME.afirmaciones.normas.fuente.capturado, null);
  const alterado = structuredClone(HECHOS_DEL_INFORME);
  alterado.afirmaciones.proxima_tich.fuente.capturado = '2026-10-24';
  assert.throws(() => leerHechosDelInforme(alterado), /cronología/u);
});

test('una captura conocida no puede preceder a la publicación de la versión citada', () => {
  const alterado = structuredClone(HECHOS_DEL_INFORME);
  alterado.afirmaciones.capacidad.fuente.capturado = '2026-01-01';
  assert.throws(() => leerHechosDelInforme(alterado), /cronología/u);
  alterado.afirmaciones.capacidad.fuente.capturado = null;
  assert.doesNotThrow(() => leerHechosDelInforme(alterado));
});
