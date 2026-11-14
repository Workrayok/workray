// Autorización administrativa de Cloudflare Access, separada de las credenciales de consulta.
// La política de la aplicación de Access debe admitir únicamente a las personas administradoras mediante OTP.
// Aquí se verifica su JWT; no se implementa un login ni se convierte otro canal de consulta en administrador.

import type { VariablesDelEntorno } from '../comun/entorno.ts';
import { MS_POR_SEGUNDO } from '../comun/tiempo.ts';
import { crearVerificadorAccess, emisorDelEquipo, type PeticionHttp } from '../seguridad/access.ts';

/** Identidad estable de la persona: el sujeto solo es único dentro de su emisor. No incluye correo ni token. */
export interface PrincipalAdministrativo {
  readonly emisor: string;
  readonly sujeto: string;
}

/** null significa denegado, nunca ausencia opcional de un control. */
export type GuardiaAdministrativa = (peticion: Request) => Promise<PrincipalAdministrativo | null>;

/** Equipo administrativo en forma estricta: minúsculas, sin espacios, puertos, rutas ni credenciales. */
const EQUIPO_ADMIN = /^(?:https:\/\/)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.cloudflareaccess\.com)?\/?$/;
/** Claims y configuración de identidad no admiten espacios ni caracteres de control. */
const ESPACIOS_O_CONTROLES = /[\s\p{Cc}]/u;

function textoDeIdentidad(valor: unknown): valor is string {
  return typeof valor === 'string' && valor.length > 0 && !ESPACIOS_O_CONTROLES.test(valor);
}

/** La aplicación administrativa es obligatoria y su audiencia no puede reutilizar la pública configurada. */
function aplicacionAdministrativa(env: VariablesDelEntorno): { emisor: string; audiencia: string } {
  const equipo = env.FARO_ADMIN_ACCESS_EQUIPO ?? '';
  const audiencia = env.FARO_ADMIN_ACCESS_AUD;
  const emisor = textoDeIdentidad(equipo) && EQUIPO_ADMIN.test(equipo) ? emisorDelEquipo(equipo) : null;
  if (!emisor || !textoDeIdentidad(audiencia)) {
    throw new Error(
      'FARO_ADMIN_ACCESS_EQUIPO y FARO_ADMIN_ACCESS_AUD son obligatorias y deben identificar una aplicación de Cloudflare Access válida',
    );
  }
  if (audiencia === env.FARO_ACCESS_AUD?.trim()) {
    throw new Error('FARO_ADMIN_ACCESS_AUD debe ser distinta de FARO_ACCESS_AUD');
  }
  return { emisor, audiencia };
}

/** También se comprueba la forma completa de aud y los tiempos sin desbordamiento antes de obtener identidad. */
function claimsAdministrativas(claims: Readonly<Record<string, unknown>>, ahora: number): boolean {
  const audiencias = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  return (
    audiencias.every(textoDeIdentidad) &&
    claims.type === 'app' &&
    !Object.hasOwn(claims, 'common_name') &&
    typeof claims.exp === 'number' &&
    Number.isFinite(claims.exp * MS_POR_SEGUNDO) &&
    claims.exp * MS_POR_SEGUNDO > ahora &&
    (claims.nbf === undefined ||
      (typeof claims.nbf === 'number' &&
        Number.isFinite(claims.nbf * MS_POR_SEGUNDO) &&
        claims.nbf * MS_POR_SEGUNDO <= ahora)) &&
    textoDeIdentidad(claims.sub)
  );
}

/**
 * Construye la guardia o falla sin revelar la configuración. Cada instancia conserva su caché por emisor y audiencia.
 * El principal identifica al sujeto por su emisor y exige un JWT válido, también en localhost y ante otras credenciales.
 */
export function guardiaAdministrativaDelEntorno(
  env: VariablesDelEntorno,
  pedir: PeticionHttp = fetch,
  ahora: () => number = () => Date.now(),
): GuardiaAdministrativa {
  const aplicacion = aplicacionAdministrativa(env);
  const verificar = crearVerificadorAccess(aplicacion, pedir, ahora);
  return async (peticion) => {
    const claims = await verificar(peticion);
    if (!claims || !claimsAdministrativas(claims, ahora()) || typeof claims.sub !== 'string') {
      return null;
    }
    return Object.freeze({ emisor: aplicacion.emisor, sujeto: claims.sub });
  };
}
