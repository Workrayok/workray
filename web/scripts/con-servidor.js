// Si a esta web la sirve el servidor de Node (el modo institucional heredado de Faro), el único que responde la
// encuesta del piloto y su invitación, la conectividad, la activación de acceso y la salud del servidor (/api/salud).
// En las fuentes vale true, porque la web local la sirve ese servidor. La construcción publicable, la de Firebase
// Hosting, que no tiene servidor, reescribe este archivo con el interruptor de herramientas/web/web-sin-servidor.ts
// (LA_WEB_PUBLICADA_TIENE_SERVIDOR, en falso): allí nada de eso se ofrece ni se pide.

/** Si la web tiene el servidor de Node detrás. */
export const CON_SERVIDOR = true;
