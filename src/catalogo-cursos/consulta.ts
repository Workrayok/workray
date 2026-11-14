/** Consulta de presentación: solo formación gratuita acreditada y vigente; el lector conserva su autoridad temporal. */

import type { Idioma } from '../comun/idioma.ts';
import { sinAcentos } from '../comun/texto.ts';
import { contieneBusqueda, palabrasBuscadas } from './busqueda.ts';
import { diaDeCursado } from './calendarios.ts';
import { idiomaClasificadoDelCurso, metadatosClasificados } from './clasificacion.ts';
import type { EntregaCatalogo, OfertaCatalogo } from './contrato.ts';
import { ofertasVigentes } from './lectura.ts';
import type { TemaCurso } from './temas.ts';
import { instanteCatalogo, relojCatalogo } from './vigencia.ts';

export interface FiltrosCatalogo {
  readonly texto: string;
  readonly idioma: string;
  readonly modalidad: string;
  readonly nivel?: string;
  readonly tema?: string;
  readonly orden?: string;
}
export const CAMPOS_FILTRO = ['idioma', 'nivel', 'modalidad', 'tema'] as const;
export type CampoFiltro = (typeof CAMPOS_FILTRO)[number];
export interface ContextoConsulta {
  readonly idioma: Idioma;
  readonly nombresTemas: ReadonlyMap<TemaCurso, string>;
}
export interface ConsultaCatalogo {
  readonly ofertas: readonly OfertaCatalogo[];
  readonly total: number;
  readonly cuentas: ReadonlyMap<CampoFiltro, ReadonlyMap<string, number>>;
}
interface FilaConsulta {
  readonly oferta: OfertaCatalogo;
  readonly proveedor: string;
  readonly temas: readonly TemaCurso[];
}
const MICROS_POR_MILI = 1_000n;
// Mayor espera que admite setTimeout; volver a mirar antes del límite no cambia la lista.
const MAX_ESPERA_MS = 2_147_483_647;
const CONTEXTO_POR_DEFECTO: ContextoConsulta = { idioma: 'es', nombresTemas: new Map() };
const INDICES = new WeakMap<EntregaCatalogo, ReadonlyMap<string, FilaConsulta>>();
const NOMBRES_IDIOMA: Readonly<Record<string, string>> = {
  espanol: 'es',
  castellano: 'es',
  castella: 'es',
  spanish: 'es',
  castilian: 'es',
  catala: 'ca',
  catalan: 'ca',
  ingles: 'en',
  angles: 'en',
  english: 'en',
};
/** Normaliza declaraciones completas; no interpreta palabras sueltas de una frase o un horario. */
function idiomaComparable(valor: string): string {
  const literal = valor.trim();
  const nombre = sinAcentos(literal).replace(/\s+/gu, ' ');
  const codigo = /^(es|ca|en)(?:[-_][a-z0-9]{2,8})*$/u.exec(nombre)?.[1];
  return codigo ?? (Object.hasOwn(NOMBRES_IDIOMA, nombre) ? (NOMBRES_IDIOMA[nombre] ?? literal) : literal);
}
/** Prioriza las declaraciones; usa el complemento solo con sus guardas originales.
 * La procedencia y las limitaciones de normas e inferencias se consultan en idiomaClasificadoDelCurso. */
export function idiomasDelCurso(oferta: OfertaCatalogo): readonly string[] {
  const idioma = oferta.hechos.idiomas_declarados;
  if (idioma.motivo !== 'conocido' || !Array.isArray(idioma.valor)) {
    return idiomaClasificadoDelCurso(oferta)?.valores ?? ['no-indicado'];
  }
  const valores = [...new Set(idioma.valor.map(idiomaComparable).filter(Boolean))];
  return valores.length ? valores : (idiomaClasificadoDelCurso(oferta)?.valores ?? ['no-indicado']);
}
/** «Gratis parcial» y costes desconocidos no se convierten en gratuidad. Una cantidad positiva contradice la etiqueta. */
export function formacionGratuita(oferta: OfertaCatalogo): boolean {
  const tipo = oferta.hechos.coste_formacion_tipo;
  const coste = oferta.hechos.coste_formacion;
  return (
    tipo.motivo === 'conocido' &&
    tipo.valor === 'gratis_formacion' &&
    (coste.motivo !== 'conocido' || coste.valor === 0)
  );
}
function identidad(oferta: OfertaCatalogo): string {
  return JSON.stringify([oferta.unidad.tipo, oferta.unidad.id]);
}
function indice(catalogo: EntregaCatalogo): ReadonlyMap<string, FilaConsulta> {
  let filas = INDICES.get(catalogo);
  if (!filas) {
    const proveedores = new Map(catalogo.proveedores.map((p) => [p.id, p.nombre]));
    filas = new Map(
      catalogo.ofertas.map((oferta) => [
        identidad(oferta),
        {
          oferta,
          proveedor: proveedores.get(oferta.proveedor_id) ?? '',
          temas: metadatosClasificados(oferta).temas,
        },
      ]),
    );
    INDICES.set(catalogo, filas);
  }
  return filas;
}
/** Sincronía no acredita fechas, matrícula abierta ni disponibilidad «cuando quieras». */
function valoresDeFiltro(fila: FilaConsulta, campo: CampoFiltro): readonly string[] {
  const { hechos } = fila.oferta;
  switch (campo) {
    case 'tema':
      return fila.temas;
    case 'nivel':
      return [metadatosClasificados(fila.oferta).nivel.valor ?? 'no-indicado'];
    case 'idioma':
      return idiomasDelCurso(fila.oferta);
    case 'modalidad': {
      const modalidad = hechos.modalidad;
      if (modalidad.motivo !== 'conocido') {
        return [];
      }
      return modalidad.valor === 'mixta' ? ['en-linea', 'presencial'] : [String(modalidad.valor)];
    }
  }
}
function cumple(fila: FilaConsulta, filtros: FiltrosCatalogo, salvo?: CampoFiltro): boolean {
  return CAMPOS_FILTRO.every(
    (campo) => !filtros[campo] || campo === salvo || valoresDeFiltro(fila, campo).includes(filtros[campo]),
  );
}
function cuentasDe(filas: readonly FilaConsulta[], filtros: FiltrosCatalogo) {
  return new Map(
    CAMPOS_FILTRO.map((campo) => {
      const resto = filas.filter((fila) => cumple(fila, filtros, campo));
      const cuentas = new Map<string, number>([['todo', resto.length]]);
      for (const fila of resto) {
        for (const valor of valoresDeFiltro(fila, campo)) {
          cuentas.set(valor, (cuentas.get(valor) ?? 0) + 1);
        }
      }
      return [campo, cuentas] as const;
    }),
  );
}
function compararFechas(x: string | undefined, y: string | undefined): number {
  if (x === y) {
    return 0;
  }
  if (x === undefined) {
    return 1;
  }
  if (y === undefined) {
    return -1;
  }
  return x < y ? -1 : 1;
}
/** Fechas acreditadas primero; los desconocidos conservan un orden alfabético estable. */
export function consultarCatalogo(
  catalogo: EntregaCatalogo,
  filtros: FiltrosCatalogo,
  ahora: number,
  contexto: ContextoConsulta = CONTEXTO_POR_DEFECTO,
): ConsultaCatalogo {
  const preparadas = indice(catalogo);
  const vigentes = ofertasVigentes(catalogo, ahora).filter(formacionGratuita);
  const palabras = palabrasBuscadas(filtros.texto);
  const filas = vigentes.flatMap((oferta) => {
    const fila = preparadas.get(identidad(oferta));
    if (!fila) {
      throw new Error('La oferta vigente no pertenece a la instantánea de consulta');
    }
    const texto = `${oferta.titulo_programa} ${fila.proveedor} ${fila.temas.join(' ')} ${fila.temas.map((tema) => contexto.nombresTemas.get(tema) ?? '').join(' ')}`;
    return contieneBusqueda(texto, palabras) ? [{ ...fila, oferta }] : [];
  });
  const orden = new Intl.Collator(contexto.idioma, { sensitivity: 'base', numeric: true });
  const fechas = new Map(vigentes.map((o) => [identidad(o), diaDeCursado(o, ahora)]));
  const ofertas = filas
    .filter((fila) => cumple(fila, filtros))
    .map(({ oferta }) => oferta)
    .sort((a, b) => {
      const porFecha =
        filtros.orden === 'nombre' ? 0 : compararFechas(fechas.get(identidad(a)), fechas.get(identidad(b)));
      return (
        porFecha || orden.compare(a.titulo_programa, b.titulo_programa) || orden.compare(identidad(a), identidad(b))
      );
    });
  return { ofertas, total: vigentes.length, cuentas: cuentasDe(filas, filtros) };
}
/**
 * Espera hasta el límite publicado más próximo, redondeada hacia arriba para no ofrecer después de él.
 * Sin límites publicados el reloj no cambia la lista y no hay nada que programar.
 */
export function proximaRevision(catalogo: EntregaCatalogo, ahora: number): number | null {
  const reloj = relojCatalogo(ahora);
  let menor: bigint | undefined;
  for (const oferta of ofertasVigentes(catalogo, ahora)) {
    if (oferta.cierra_el !== null) {
      const diferencia = instanteCatalogo(oferta.cierra_el) - reloj;
      menor = menor === undefined || diferencia < menor ? diferencia : menor;
    }
  }
  return menor === undefined ? null : Math.min(Number((menor + MICROS_POR_MILI - 1n) / MICROS_POR_MILI), MAX_ESPERA_MS);
}
