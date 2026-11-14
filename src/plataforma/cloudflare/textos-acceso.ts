import type { Idioma } from '../../comun/idioma.ts';

/**
 * Textos del acceso privado en cada idioma, con una sola fuente. La pantalla de acceso del portal
 * (acceso-web-pagina.ts) los usa todos: su guion los aplica y su HTML inicial lleva los del catalán, salvo el aviso de
 * carga fallida, que se ve justo cuando el guion no ha arrancado y por eso el HTML lleva las tres frases. Cada botón de
 * idioma nombra el siguiente del ciclo: castellano, catalán, inglés. El acceso al recorrido (acceso-recorrido.ts) toma de aquí, en los
 * tres idiomas, los avisos de demasiados intentos y de servicio no disponible. Viven
 * aparte de la pantalla para que el acceso al recorrido no cargue con la imagen ni el estilo de la portada.
 */
export const TEXTOS_ACCESO = {
  es: {
    pestana: 'Lightkeeper · Acceso privado',
    titulo: 'Acceso privado',
    descripcion: 'Escribe tu usuario y tu contraseña para entrar.',
    usuario: 'Usuario',
    clave: 'Contraseña',
    continuar: 'Continuar',
    volver: 'Cambiar de usuario',
    entrar: 'Entrar',
    'error-credenciales': 'El usuario o la contraseña no son correctos. Compruébalos y vuelve a intentarlo.',
    'error-intentos': 'Has hecho muchos intentos seguidos. Espera un cuarto de hora y vuelve a intentarlo.',
    'error-servicio': 'Ahora no se puede entrar en Lightkeeper. Vuelve a intentarlo dentro de un rato.',
    progreso: 'Entrando…',
    'carga-fallida': 'El acceso no se ha podido cargar. Recarga la página para volver a intentarlo.',
    idioma: 'Cambiar el idioma al catalán',
    portada: 'Lightkeeper, volver a la portada',
    claro: 'Cambiar al tema claro',
    oscuro: 'Cambiar al tema oscuro',
  },
  ca: {
    pestana: 'Lightkeeper · Accés privat',
    titulo: 'Accés privat',
    descripcion: 'Escriu el teu usuari i la contrasenya per entrar.',
    usuario: 'Usuari',
    clave: 'Contrasenya',
    continuar: 'Continua',
    volver: 'Canvia d’usuari',
    entrar: 'Entra',
    'error-credenciales': 'L’usuari o la contrasenya no són correctes. Comprova’ls i torna-ho a provar.',
    'error-intentos': 'Has fet molts intents seguits. Espera un quart d’hora i torna-ho a provar.',
    'error-servicio': 'Ara no es pot entrar a Lightkeeper. Torna-ho a provar d’aquí a una estona.',
    progreso: 'Entrant…',
    'carga-fallida': 'L’accés no s’ha pogut carregar. Torna a carregar la pàgina per tornar-ho a provar.',
    idioma: 'Canvia l’idioma a l’anglès',
    portada: 'Lightkeeper, torna a la portada',
    claro: 'Canvia al tema clar',
    oscuro: 'Canvia al tema fosc',
  },
  en: {
    pestana: 'Lightkeeper · Private access',
    titulo: 'Private access',
    descripcion: 'Enter your username and password to sign in.',
    usuario: 'Username',
    clave: 'Password',
    continuar: 'Continue',
    volver: 'Change user',
    entrar: 'Sign in',
    'error-credenciales': 'The username or password is not correct. Check them and try again.',
    'error-intentos': 'You have made many attempts in a row. Wait a quarter of an hour and try again.',
    'error-servicio': 'You cannot sign in to Lightkeeper right now. Try again in a while.',
    progreso: 'Signing in…',
    'carga-fallida': 'The access page could not load. Reload the page to try again.',
    idioma: 'Switch the language to Spanish',
    portada: 'Lightkeeper, back to the home page',
    claro: 'Switch to the light theme',
    oscuro: 'Switch to the dark theme',
  },
} as const;

/** Los textos propios de la página del acceso al recorrido (acceso-recorrido.ts), en cada idioma. */
export const TEXTOS_ACCESO_RECORRIDO: Readonly<
  Record<Idioma, { titulo: string; clave: string; entrar: string; rechazo: string }>
> = {
  es: {
    titulo: 'Acceso al recorrido',
    clave: 'Contraseña',
    entrar: 'Entrar',
    rechazo: 'No se ha podido acceder. Vuelve a intentarlo.',
  },
  ca: {
    titulo: 'Accés al recorregut',
    clave: 'Contrasenya',
    entrar: 'Entrar',
    rechazo: 'No s’ha pogut accedir. Torna-ho a provar.',
  },
  en: {
    titulo: 'Access to the journey',
    clave: 'Password',
    entrar: 'Sign in',
    rechazo: 'Access was not possible. Try again.',
  },
};
