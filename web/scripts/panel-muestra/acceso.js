// La simulación del inicio de sesión de la muestra del panel: el usuario se escribe solo, letra a letra, después la
// contraseña de ejemplo punto a punto, aparece «Sesión iniciada» y se abre el panel. Es una sola pasada, sin bucles.
//
// No hay autenticación: no existe ningún campo de formulario, nada se envía y nada se guarda. Por eso este módulo no
// toca la red ni el almacenamiento del navegador; recibe de fuera cómo pintar, cómo esperar y cómo abrir el panel, y
// así se prueba igual en Node que en el navegador.

/** La página del panel que se abre al terminar. */
export const DESTINO = 'panel-muestra.html';
/** Los puntos que enseña la contraseña de ejemplo: no hay contraseña, solo su aspecto. */
export const PUNTOS_DE_LA_CLAVE = 10;
/** Lo que tarda cada letra o cada punto en aparecer, en milisegundos: un ritmo de escritura que se puede seguir. */
export const PAUSA_POR_LETRA = 70;
/** Lo que se ve «Sesión iniciada» antes de abrir el panel, en milisegundos, también sin movimiento. */
export const PAUSA_ANTES_DE_ABRIR = 900;

/**
 * @typedef {object} Paso
 * @property {string} usuario Lo escrito del usuario hasta este paso.
 * @property {string} clave Los puntos de la contraseña hasta este paso.
 * @property {boolean} iniciada Si ya se enseña «Sesión iniciada».
 */

/**
 * Los pasos de la simulación, en orden: una letra o un punto por paso y, al final, la sesión iniciada.
 * @param {string} usuario El nombre que se escribe solo, en el idioma de la página.
 * @param {number} [puntos] Los puntos de la contraseña.
 * @returns {Paso[]} Los pasos; el último lleva `iniciada: true`.
 */
export function pasosDeLaSimulacion(usuario, puntos = PUNTOS_DE_LA_CLAVE) {
  const letras = [...usuario];
  /** @type {Paso[]} */
  const pasos = letras.map((_, i) => ({ usuario: letras.slice(0, i + 1).join(''), clave: '', iniciada: false }));
  for (let i = 1; i <= puntos; i += 1) {
    pasos.push({ usuario, clave: '•'.repeat(i), iniciada: false });
  }
  pasos.push({ usuario, clave: '•'.repeat(puntos), iniciada: true });
  return pasos;
}

/**
 * Espera `ms` milisegundos, o hasta que se cancele la simulación.
 * @param {number} ms La espera.
 * @param {AbortSignal} senal Se cancela al cerrar el diálogo.
 * @returns {Promise<boolean>} true si se cumplió la espera; false si se canceló antes.
 */
export function esperarSalvoCancelacion(ms, senal) {
  return new Promise((resolver) => {
    if (senal.aborted) {
      resolver(false);
      return;
    }
    const plazo = setTimeout(() => resolver(true), ms);
    senal.addEventListener(
      'abort',
      () => {
        clearTimeout(plazo);
        resolver(false);
      },
      { once: true },
    );
  });
}

/**
 * @typedef {object} Simulacion
 * @property {string} usuario El nombre que se escribe solo.
 * @property {boolean} conMovimiento false con prefers-reduced-motion: todo aparece de una vez.
 * @property {(paso: Paso) => void} pintar Escribe un paso en el diálogo.
 * @property {(destino: string) => void} abrir Abre el panel.
 * @property {AbortSignal} senal Se cancela si la persona cierra el diálogo: no se abre nada.
 * @property {(ms: number, senal: AbortSignal) => Promise<boolean>} [esperar] Cómo esperar (en las pruebas, sin reloj).
 */

/**
 * Hace la simulación una vez y abre el panel, salvo que se cancele.
 * @param {Simulacion} simulacion Lo que necesita para pintar, esperar y abrir.
 * @returns {Promise<boolean>} true si abrió el panel; false si se canceló.
 */
export async function simularAcceso({
  usuario,
  conMovimiento,
  pintar,
  abrir,
  senal,
  esperar = esperarSalvoCancelacion,
}) {
  const pasos = pasosDeLaSimulacion(usuario);
  const mostrados = conMovimiento ? pasos : pasos.slice(-1);
  for (const paso of mostrados) {
    if (senal.aborted) {
      return false;
    }
    pintar(paso);
    const pausa = paso.iniciada ? PAUSA_ANTES_DE_ABRIR : PAUSA_POR_LETRA;
    if (!(await esperar(pausa, senal))) {
      return false;
    }
  }
  abrir(DESTINO);
  return true;
}
