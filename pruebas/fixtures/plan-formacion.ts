/** Plan sintético para ejercicios de presentación; no representa una oferta publicada. */
import assert from 'node:assert/strict';
import type { HojaConfirmada } from '../../web/scripts/recorrido/estado.js';
import { casoDeFormacion } from './seleccion-formacion.ts';

const LONGITUD_SHA256 = 64;

export function planDePrueba(idioma: 'es' | 'ca' | 'en' = 'es'): HojaConfirmada['plan'] {
  const caso = casoDeFormacion();
  const recurso = caso.seleccion.camino?.recursos[0];
  assert.ok(recurso);
  const razon = { es: 'Materia de prueba', ca: 'Matèria de prova', en: 'Test subject' };
  return {
    version: 1,
    elecciones: [
      {
        bloque: 'ia',
        oferta: recurso.oferta,
        aprendizaje: recurso.ficha,
        proveedor: 'Proveedor de prueba',
        motivo: razon,
      },
      {
        bloque: 'digital',
        oferta: { ...recurso.oferta, unidad: { ...recurso.oferta.unidad, id: 'curso-digital-prueba' } },
        aprendizaje: null,
        proveedor: 'Proveedor de prueba',
        motivo: razon,
      },
    ],
    confirmadoEl: caso.seleccion.calculado_el,
    fuente: { ruta: 'fixture.json', sha256: 'a'.repeat(LONGITUD_SHA256), revision: 'revision-prueba' },
    requisitosConfirmados: [],
    disponibilidad: { dias: [1], minutosPorDia: 30 },
    preferencias: {
      inicio: '2026-10-23',
      nivel: 'inicial',
      nivelDigital: 'inicial',
      idiomas: [...caso.preferencias.idiomas],
      modalidad: caso.preferencias.modalidad,
      aceptaRegistro: true,
    },
    objetivo: 'Objetivo sintético',
    idioma,
    perfil: null,
  };
}
