/** Revisión editorial estática de una instantánea concreta; no modifica hechos ni certifica competencias. */

import { jsonCanonico } from '../comun/jcs.ts';
import revisada from './clasificacion-revisada.json' with { type: 'json' };
import type { HechoCatalogo, OfertaCatalogo } from './contrato.ts';
import { firmaEditorial, hechoEditorial, identidadEditorial } from './firma-editorial.ts';
import type { TemaCurso } from './temas.ts';

export type NivelCurso = 'inicial' | 'intermedio' | 'avanzado';
export interface TextoClasificacion {
  readonly es: string;
  readonly ca: string;
  readonly en: string;
}
export interface EvidenciaClasificacion {
  readonly url: string;
  readonly sha256: string;
  readonly capturadoEl: string | null;
  readonly naturaleza?: string;
  readonly localizador?: string;
}
export interface NivelClasificado {
  readonly valor: NivelCurso | null;
  readonly origen: 'fuente' | 'faro' | 'por-confirmar';
  readonly literal: string | null;
  readonly motivo: TextoClasificacion;
  readonly evidencia: EvidenciaClasificacion | null;
  readonly alcance: string | null;
  readonly escala: string | null;
}
export interface MetadatosClasificados {
  readonly temas: readonly TemaCurso[];
  readonly motivoTemas: TextoClasificacion;
  readonly nivel: NivelClasificado;
}
/** Complemento vinculado a una unidad; la orientación Faro nunca es una declaración del proveedor. */
export interface IdiomaClasificado {
  readonly unidadId: string;
  readonly tipoUnidad: OfertaCatalogo['unidad']['tipo'];
  readonly valorOriginal: HechoCatalogo['valor'];
  readonly motivoOriginal: HechoCatalogo['motivo'];
  readonly modalidadOriginal: HechoCatalogo;
  readonly sincroniaOriginal: HechoCatalogo;
  readonly valores: readonly string[];
  readonly origen: 'fuente' | 'faro';
  readonly alcance: 'edicion' | 'norma-general' | 'orientacion';
  readonly confianza: 'alta' | 'alta-en-la-norma-general' | 'baja';
  readonly literal: string | null;
  readonly motivo: TextoClasificacion;
  readonly resumen?: TextoClasificacion;
  readonly evidencias: readonly EvidenciaClasificacion[];
  readonly anclajesEnOferta: readonly number[];
}
interface ProgramaRevisado extends MetadatosClasificados {
  readonly programaId: string;
  readonly titulo: string;
  readonly proveedorId: string;
  readonly idiomasClasificados?: readonly IdiomaClasificado[];
}
interface SidecarClasificacion {
  readonly schemaVersion: 1;
  readonly catalogoSha256: string;
  readonly programas: readonly ProgramaRevisado[];
  readonly unidadesRevisadas: Readonly<Record<string, string>>;
}
const DATOS = revisada as SidecarClasificacion;
Object.freeze(DATOS.unidadesRevisadas);
export const CLASIFICACION_CATALOGO_SHA256 = DATOS.catalogoSha256;

/** Datos locales de la composición revisada: las pruebas contrastan su SHA con la entrega admitida. */
function congelar<T>(valor: T): T {
  if (valor && typeof valor === 'object') {
    for (const parte of Object.values(valor)) {
      congelar(parte);
    }
    Object.freeze(valor);
  }
  return valor;
}
const POR_PROGRAMA = new Map(DATOS.programas.map((programa) => [programa.programaId, congelar(programa)]));
const POR_TITULO = new Map(DATOS.programas.map((programa) => [programa.titulo, programa.temas]));
const SIN_REVISION: MetadatosClasificados = congelar({
  temas: ['no-indicado'],
  motivoTemas: {
    es: 'No hay una revisión de materia vinculada a esta oferta.',
    ca: 'No hi ha una revisió de matèria vinculada a aquesta oferta.',
    en: 'There is no subject review linked to this offer.',
  },
  nivel: {
    valor: null,
    origen: 'por-confirmar',
    literal: null,
    motivo: {
      es: 'No hay una revisión de dificultad vinculada a esta oferta. Consulta el programa y los requisitos.',
      ca: 'No hi ha una revisió de dificultat vinculada a aquesta oferta. Consulta el programa i els requisits.',
      en: 'There is no difficulty review linked to this offer. Check the course program and its requirements.',
    },
    evidencia: null,
    alcance: null,
    escala: null,
  },
});
/** No reutiliza una clasificación si cambian título, programa o proveedor, aunque se conserve parte del ID. */
function programaRevisado(oferta: OfertaCatalogo): ProgramaRevisado | undefined {
  const programa = POR_PROGRAMA.get(oferta.unidad.programa_id);
  return programa?.titulo === oferta.titulo_programa &&
    programa.proveedorId === oferta.proveedor_id &&
    DATOS.unidadesRevisadas[identidadEditorial(oferta)] === firmaEditorial(oferta)
    ? programa
    : undefined;
}
/** El anclaje exige el cuerpo pertinente, sin convertir otra recepción de esos bytes en una revisión nueva. */
function evidenciaEnOferta(evidencia: EvidenciaClasificacion, oferta: OfertaCatalogo): boolean {
  return oferta.referencias.some((r) => r.url === evidencia.url && r.sha256 === evidencia.sha256);
}
/** Distingue declaración de la fuente, orientación de Faro y dificultad por confirmar. */
export function metadatosClasificados(oferta: OfertaCatalogo): MetadatosClasificados {
  const programa = programaRevisado(oferta);
  return programa && (!programa.nivel.evidencia || evidenciaEnOferta(programa.nivel.evidencia, oferta))
    ? programa
    : SIN_REVISION;
}
/** Permite conservar la API de títulos sin convertir un título nuevo en una revisión ya hecha. */
export function temasRevisados(titulo: string): readonly TemaCurso[] | null {
  return POR_TITULO.get(titulo) ?? null;
}
/** No sustituye hechos nuevos ni traslada una norma o inferencia a otra modalidad o sincronía. */
export function idiomaClasificadoDelCurso(oferta: OfertaCatalogo): IdiomaClasificado | null {
  const hecho = oferta.hechos.idiomas_declarados;
  return (
    programaRevisado(oferta)?.idiomasClasificados?.find(
      (idioma) =>
        idioma.unidadId === oferta.unidad.id &&
        idioma.tipoUnidad === oferta.unidad.tipo &&
        idioma.motivoOriginal === hecho.motivo &&
        JSON.stringify(idioma.valorOriginal) === JSON.stringify(hecho.valor) &&
        jsonCanonico(hechoEditorial(idioma.modalidadOriginal)) ===
          jsonCanonico(hechoEditorial(oferta.hechos.modalidad)) &&
        jsonCanonico(hechoEditorial(idioma.sincroniaOriginal)) ===
          jsonCanonico(hechoEditorial(oferta.hechos.sincronia)) &&
        idioma.anclajesEnOferta.length > 0 &&
        idioma.anclajesEnOferta.every((i) => {
          const evidencia = idioma.evidencias[i];
          return evidencia !== undefined && evidenciaEnOferta(evidencia, oferta);
        }),
    ) ?? null
  );
}
