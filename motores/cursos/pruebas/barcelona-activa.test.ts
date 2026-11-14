// Selección de enlaces de Barcelona Activa con fechas inyectadas y datos autónomos, sin paquete ni informe completo.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { EdicionCibernarium } from '../../../compartido/contratos/tipos-barcelona-activa.ts';
import { cibernariumDelInforme, type DatosBarcelonaActiva, fichaDeBarcelonaActiva } from '../src/barcelona-activa.ts';

const HOY = '2026-10-10';
const DATOS: DatosBarcelonaActiva = {
  cita: 'Barcelona Activa · consulta de prueba',
  consulta: '2026-10-07',
  url_ficha: 'https://treball.barcelonactiva.cat/ca/cataleg-ocupacions?idFicha=',
  url_actividad: 'https://cibernarium.barcelonactiva.cat/ficha-actividad?activityId=',
  ocupaciones: { '1112.1': 'uuid-1' },
  cibernarium: [
    { id: '3', titulo: 'Tercera', inicio: '2026-11-02', fin: '2026-11-02', modalidad: 'presencial' },
    { id: '1', titulo: 'Hoy', inicio: HOY, fin: '2026-10-12', modalidad: 'en-linea' },
    { id: '2', titulo: 'Segunda', inicio: '2026-10-11', fin: '2026-10-20', modalidad: 'en-linea' },
    { id: '4', titulo: 'Empezada', inicio: '2026-10-09', fin: '2026-10-30', modalidad: 'presencial' },
  ],
};

function datosCon(actividades: DatosBarcelonaActiva['cibernarium']): DatosBarcelonaActiva {
  return { ...DATOS, cibernarium: actividades };
}

function formaciones(datos: DatosBarcelonaActiva, hoy: string = HOY) {
  const informe = cibernariumDelInforme(datos, hoy);
  assert.ok(informe, 'la muestra debe tener formaciones seleccionadas');
  return informe.formaciones;
}

test('la ficha solo coincide con el código ESCO exacto y conserva la dirección oficial', () => {
  assert.equal(fichaDeBarcelonaActiva(DATOS, '1112.1'), `${DATOS.url_ficha}uuid-1`);
  for (const esco of ['1112', '1112.1.1', '1112.2', '', null]) {
    assert.equal(fichaDeBarcelonaActiva(DATOS, esco), null);
  }
  assert.equal(fichaDeBarcelonaActiva(undefined, '1112.1'), null);
});

test('una propiedad heredada no es una ficha del catálogo', () => {
  for (const esco of ['constructor', 'toString', '__proto__']) {
    assert.equal(fichaDeBarcelonaActiva(DATOS, esco), null);
  }
});

test('una clave propia se consulta aunque su nombre coincida con una propiedad heredada', () => {
  for (const esco of ['constructor', 'toString', '__proto__']) {
    const datos = { ...DATOS, ocupaciones: { [esco]: 'ficha-propia' } };
    assert.equal(fichaDeBarcelonaActiva(datos, esco), `${DATOS.url_ficha}ficha-propia`);
  }
  assert.equal(fichaDeBarcelonaActiva({ ...DATOS, ocupaciones: { '1112.1': '' } }, '1112.1'), null);
});

test('las próximas preceden a las en línea iniciadas y conservan todos sus campos y la cita', () => {
  assert.deepEqual(cibernariumDelInforme(DATOS, HOY), {
    formaciones: [
      {
        titulo: 'Segunda',
        enlace: `${DATOS.url_actividad}2`,
        inicio: '2026-10-11',
        fin: '2026-10-20',
        modalidad: 'en-linea',
        inscripcionAbierta: false,
      },
      {
        titulo: 'Tercera',
        enlace: `${DATOS.url_actividad}3`,
        inicio: '2026-11-02',
        fin: '2026-11-02',
        modalidad: 'presencial',
        inscripcionAbierta: false,
      },
      {
        titulo: 'Hoy',
        enlace: `${DATOS.url_actividad}1`,
        inicio: HOY,
        fin: '2026-10-12',
        modalidad: 'en-linea',
        inscripcionAbierta: false,
      },
    ],
    fuente: DATOS.cita,
    consulta: DATOS.consulta,
  });
});

test('la modalidad presencial solo se selecciona antes del inicio', () => {
  const datos = datosCon([{ id: 'p', titulo: 'Presencial', inicio: HOY, fin: '2026-10-12', modalidad: 'presencial' }]);
  assert.equal(formaciones(datos, '2026-10-09')[0]?.inscripcionAbierta, false);
  for (const hoy of [HOY, '2026-10-11', '2026-10-12']) {
    assert.equal(cibernariumDelInforme(datos, hoy), null);
  }
});

test('sin revisión no se acredita inscripción aunque la en línea incluye el inicio y el día anterior al fin, y excluye el fin', () => {
  const datos = datosCon([{ id: 'l', titulo: 'En línea', inicio: HOY, fin: '2026-10-12', modalidad: 'en-linea' }]);
  assert.equal(formaciones(datos, '2026-10-09')[0]?.inscripcionAbierta, false);
  assert.equal(formaciones(datos)[0]?.inscripcionAbierta, false);
  assert.equal(formaciones(datos, '2026-10-11')[0]?.inscripcionAbierta, false);
  assert.equal(cibernariumDelInforme(datos, '2026-10-12'), null);
  assert.equal(cibernariumDelInforme(datos, '2026-10-13'), null);
});

test('una actividad de un solo día se selecciona únicamente antes de ese día en ambas modalidades', () => {
  for (const modalidad of ['en-linea', 'presencial'] as const) {
    const datos = datosCon([{ id: 'u', titulo: 'Un día', inicio: HOY, fin: HOY, modalidad }]);
    assert.equal(formaciones(datos, '2026-10-09')[0]?.inscripcionAbierta, false);
    assert.equal(cibernariumDelInforme(datos, HOY), null);
  }
});

test('el orden usa inicio para próximas y fin para iniciadas, con desempate alfabético catalán', () => {
  const datos = datosCon([
    { id: 'f2', titulo: 'Zebra', inicio: '2026-10-11', fin: '2026-12-01', modalidad: 'presencial' },
    { id: 'f1', titulo: 'Ànec', inicio: '2026-10-11', fin: '2026-12-02', modalidad: 'en-linea' },
    { id: 'f3', titulo: 'Abans', inicio: '2026-10-12', fin: '2026-10-12', modalidad: 'presencial' },
    { id: 'a3', titulo: 'Abans', inicio: '2026-10-01', fin: '2026-10-12', modalidad: 'en-linea' },
    { id: 'a2', titulo: 'Zebra', inicio: '2026-10-02', fin: '2026-10-11', modalidad: 'en-linea' },
    { id: 'a1', titulo: 'Ànec', inicio: '2026-10-03', fin: '2026-10-11', modalidad: 'en-linea' },
  ]);
  assert.deepEqual(
    formaciones(datos).map(({ enlace }) => enlace.slice(DATOS.url_actividad.length)),
    ['f1', 'f2', 'f3', 'a1', 'a2', 'a3'],
  );
});

test('los empates completos conservan el orden de entrada dentro de cada bloque', () => {
  const datos = datosCon([
    { id: 'p2', titulo: 'Igual', inicio: '2026-10-11', fin: '2026-10-20', modalidad: 'presencial' },
    { id: 'a2', titulo: 'Igual', inicio: '2026-10-02', fin: '2026-10-12', modalidad: 'en-linea' },
    { id: 'p1', titulo: 'Igual', inicio: '2026-10-11', fin: '2026-10-12', modalidad: 'en-linea' },
    { id: 'a1', titulo: 'Igual', inicio: '2026-10-03', fin: '2026-10-12', modalidad: 'en-linea' },
  ]);
  assert.deepEqual(
    formaciones(datos).map(({ enlace }) => enlace.slice(DATOS.url_actividad.length)),
    ['p2', 'p1', 'a2', 'a1'],
  );
});

test('sin paquete, sin actividades o sin ninguna seleccionable el resultado es null', () => {
  assert.equal(cibernariumDelInforme(undefined, HOY), null);
  assert.equal(cibernariumDelInforme(datosCon([]), HOY), null);
  assert.equal(cibernariumDelInforme(DATOS, '2026-11-02'), null);
});

test('la selección y las fichas conservan intactos el paquete, las actividades y su orden', () => {
  const datos = structuredClone(DATOS);
  const antes = structuredClone(datos);
  for (const actividad of datos.cibernarium) {
    Object.freeze(actividad);
  }
  Object.freeze(datos.cibernarium);
  Object.freeze(datos.ocupaciones);
  Object.freeze(datos);
  assert.ok(cibernariumDelInforme(datos, HOY));
  assert.equal(fichaDeBarcelonaActiva(datos, '1112.1'), `${DATOS.url_ficha}uuid-1`);
  assert.deepEqual(datos, antes);
});

const REVISADAS = new URL(
  '../../../plataforma_datos/cursos/fuentes/barcelonactiva/cibernarium-ediciones-revisadas.json',
  import.meta.url,
);
function horarioFijo(
  continuaDeclarada: boolean,
  plazas: EdicionCibernarium['plazas'] = null,
): DatosBarcelonaActiva['cibernarium'][number] {
  const { entradas } = JSON.parse(readFileSync(REVISADAS, 'utf8')) as {
    entradas: { edicion: EdicionCibernarium }[];
  };
  const base = entradas.find((e) => e.edicion.sincronia === 'horario-fijo')?.edicion;
  assert.ok(base);
  return {
    id: 'fijo',
    titulo: 'Horari fix',
    inicio: '2026-10-01',
    fin: '2026-10-20',
    modalidad: 'en-linea',
    edicion: {
      ...base,
      vinculacion: 'fechas-coincidentes',
      sincronia: 'horario-fijo',
      disponibilidad: { desde: '2026-10-01', hasta: '2026-10-20' },
      inscripcion: { ...base.inscripcion, continuaDeclarada },
      plazas,
    },
  };
}

test('una edición de horario fijo con inscripción confirmada se conserva al empezar; sin ella, no', () => {
  const confirmada = datosCon([horarioFijo(true)]);
  const [conservada] = formaciones(confirmada, HOY);
  assert.equal(conservada?.inscripcionAbierta, true);
  assert.equal(cibernariumDelInforme(confirmada, '2026-10-21'), null);
  assert.equal(cibernariumDelInforme(datosCon([horarioFijo(false)]), HOY), null);
  assert.equal(formaciones(datosCon([horarioFijo(false)]), '2026-09-30')[0]?.inscripcionAbierta, false);
});

test('«sin-plazas» acreditado en una edición vinculada no se ofrece; una revisión posterior con plazas la reabre', () => {
  const agotada = horarioFijo(false, 'sin-plazas');
  assert.equal(cibernariumDelInforme(datosCon([agotada]), '2026-09-30'), null);
  assert.ok(agotada.edicion);
  const posterior = {
    ...agotada,
    edicion: {
      ...agotada.edicion,
      plazas: 'disponibles-publicadas' as const,
      evidencia: { ...agotada.edicion.evidencia, observadoUTC: '2026-09-29T10:00:00Z' },
    },
  };
  const [reabierta] = formaciones(datosCon([posterior]), '2026-09-30');
  assert.equal(reabierta?.edicion?.plazas, 'disponibles-publicadas');
  // Un desconocido no se convierte en agotado: sin dato de plazas se sigue ofreciendo según sus fechas.
  assert.equal(formaciones(datosCon([horarioFijo(false, null)]), '2026-09-30').length, 1);
});
