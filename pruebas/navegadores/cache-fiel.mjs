// La caché HTTP del navegador como contra el dominio real, para los ensayos que cuentan lo que se pide o miden una
// segunda visita (presupuesto-condiciones.mjs, presupuesto-medida.mjs y descargas-js.mjs). Dos piezas, una por motor
// que la perdería:
// - Chromium no guarda en su caché HTTP nada que llegue con error de certificado (net/http/http_cache_transaction.cc):
//   el certificado sintético del servidor del ensayo se da por válido solo en su perfil, por su huella SPKI;
// - el contexto efímero que Playwright da a WebKit (newContext) no tiene caché HTTP, solo la de memoria de la página:
//   en WebKit cada contexto es un perfil persistente, nuevo y vacío.
import { createHash, X509Certificate } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { entornoDelNavegador, MOTORES, PLAZO_DE_ARRANQUE_MS } from './paquete-comun.mjs';
import { abrirNavegador, arrancarConPlazo } from './recursos-del-caso.mjs';

/**
 * La huella SPKI del certificado sintético del servidor del ensayo (SHA-256 de su clave pública, en base64: RFC 7469,
 * 2.4), la que Chromium admite en `--ignore-certificate-errors-spki-list`.
 */
const SPKI_DEL_ENSAYO = createHash('sha256')
  .update(
    new X509Certificate(readFileSync(new URL('./tls-sintetico.pem', import.meta.url))).publicKey.export({
      type: 'spki',
      format: 'der',
    }),
  )
  .digest('base64');

/** El argumento de Chromium que da por válido, solo en su perfil, el certificado sintético del ensayo. */
export const CERTIFICADO_DEL_ENSAYO_EN_CHROMIUM = `--ignore-certificate-errors-spki-list=${SPKI_DEL_ENSAYO}`;

/**
 * Un contexto con perfil limpio y la caché HTTP del navegador, con las `opciones` de contexto dadas, en la `sesion` de
 * `arrancar` (paquete-comun.mjs). En Chromium y Firefox, un contexto nuevo del navegador arrancado. En WebKit, un
 * perfil persistente en una carpeta nueva y vacía dentro de la carpeta temporal de la sesión, que se retira al
 * cerrarla: el primer uso es el de un perfil limpio y la recarga sale de su caché HTTP, como en Safari. Cerrar el
 * contexto cierra ese WebKit. Si la sesión lleva los recursos de su caso (`arrancar` con `recursos`), ese WebKit es un
 * recurso más del caso, que su after cierra aunque el caso venza, y solo se toman por suyos los procesos que había al
 * vencer, no los del caso siguiente (abrirNavegador y arrancarConPlazo con los recursos del caso).
 */
export function contextoConCache(sesion, motor, opciones) {
  if (motor !== 'webkit') {
    return sesion.navegador.newContext(opciones);
  }
  const { recursos } = sesion;
  const lanzar = () =>
    arrancarConPlazo(
      () =>
        MOTORES.webkit.launchPersistentContext(mkdtempSync(join(sesion.temporal, 'perfil-')), {
          headless: true,
          timeout: PLAZO_DE_ARRANQUE_MS,
          ...opciones,
          env: entornoDelNavegador(sesion.temporal),
        }),
      'el navegador webkit no llegó a arrancar con un perfil nuevo (contextoConCache)',
      PLAZO_DE_ARRANQUE_MS,
      { recursos },
    );
  return recursos ? abrirNavegador(recursos, 'el navegador webkit con un perfil nuevo', lanzar) : lanzar();
}
