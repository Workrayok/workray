/**
 * Despacho privado del enlace del entorno (binding). La identidad Access y el origen se verifican antes, en la
 * frontera HTTP.
 */
import { esRevisionControles, leerPoliticaControles, type PoliticaControles } from '../../administracion/controles.ts';
import { type AlmacenPreparacionPanel, leerAccesoSesionPanel } from '../../administracion/sesion.ts';

function objeto(valor: unknown, claves: string): valor is Record<string, unknown> {
  return (
    valor !== null &&
    typeof valor === 'object' &&
    !Array.isArray(valor) &&
    Object.keys(valor).sort().join(',') === claves
  );
}
/** Solo captura errores del contrato, nunca errores de ejecución del almacén. */
function entradaValida(cuerpo: unknown, cambio: boolean) {
  try {
    if (cambio) {
      if (!objeto(cuerpo, 'acceso,politica,revisionEsperada') || !esRevisionControles(cuerpo.revisionEsperada)) {
        return undefined;
      }
      return {
        acceso: leerAccesoSesionPanel(cuerpo.acceso),
        revisionEsperada: cuerpo.revisionEsperada,
        politica: leerPoliticaControles(cuerpo.politica),
      };
    }
    return objeto(cuerpo, 'acceso') ? { acceso: leerAccesoSesionPanel(cuerpo.acceso) } : undefined;
  } catch {
    return undefined;
  }
}
/** undefined indica ruta o entrada inválida; el adaptador aplica la respuesta HTTP uniforme. */
export async function operarSesionDurable(
  almacen: AlmacenPreparacionPanel,
  ruta: string,
  cuerpo: unknown,
): Promise<unknown> {
  if (ruta === '/panel/preparar' && objeto(cuerpo, 'politica')) {
    let politica: PoliticaControles;
    try {
      politica = leerPoliticaControles(cuerpo.politica);
    } catch {
      return undefined;
    }
    return { controles: await almacen.prepararPanel(politica) };
  }
  if (ruta === '/panel/activar' && objeto(cuerpo, '')) {
    await almacen.activarSesionPanel();
    return { correcto: true };
  }
  const entrada = entradaValida(cuerpo, ruta === '/panel/cambiar');
  if (!entrada) {
    return undefined;
  }
  if ('politica' in entrada && entrada.politica && entrada.revisionEsperada !== undefined) {
    return almacen.cambiarControlesDeSesion(entrada.acceso, entrada.revisionEsperada, entrada.politica);
  }
  switch (ruta) {
    case '/panel/abrir':
      return almacen.abrirSesion(entrada.acceso);
    case '/panel/estado':
      return almacen.comprobarSesion(entrada.acceso);
    case '/panel/actividad':
      return almacen.mantenerSesion(entrada.acceso);
    case '/panel/cerrar':
      return almacen.cerrarSesion(entrada.acceso);
    case '/panel/leer':
      return almacen.leerControlesDeSesion(entrada.acceso);
    default:
      return undefined;
  }
}
