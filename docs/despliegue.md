# Despliegue

Workray es una web estática. Lo que se publica es la carpeta `web/` de una construcción, y se sirve desde
Firebase Hosting. El servidor de Node del repositorio (`npm run servir`) es el entorno local: sirve la misma web con
las mismas cabeceras y, además, la API y el panel para trabajar en el equipo. Firebase Hosting no ejecuta código del
repositorio.

## Construir lo que se publica

```sh
npm run construir
```

La orden construye la web desde las fuentes, la comprueba (mapas de módulos, SRI, CSP de los guiones, paquete de datos y
motor) y deja en `dist/`:

- `dist/web/`: la web publicable, sin lo que excluye `web/.assetsignore` (documentación, declaraciones, código de
  servidor y pruebas). Lleva la configuración del Keeper de la web publicada (`keeper.config.json` con el proyecto de
  Firebase y la clave del sitio de App Check, sin el token de depuración), el modo del recorrido
  (`modo-recorrido.json`) y la disponibilidad de las secciones (`secciones-v3.json`, la política inicial con la
  autoridad fija del sitio publicado), que en local responde el servidor de Node, y `404.html`, la página de una
  dirección que no existe (ver «Cabeceras»).
- `dist/firebase.json` y `dist/.firebaserc`: la configuración de Firebase Hosting (sitio `workray` del proyecto
  `rewire-2`), generada en la misma construcción (`herramientas/web/alojamiento-firebase.ts`).
- `dist/artefacto.json`: el descriptor de la salida, con la revisión del código, la huella del paquete y la huella y
  el tamaño de cada archivo de `dist/web/` y de los dos de Firebase. No se publica.

La construcción se niega a dejar una salida que contenga el token de depuración de App Check de la configuración
local, en cualquier archivo.

La orden devuelve `sha256Artefacto`, la huella del descriptor. Con ella se comprueba una copia trasladada antes de
publicarla:

```sh
node herramientas/web/salida-construida.ts dist --sha256 "$SHA256_ARTEFACTO"
```

La web local (`npm run web:preparar`, en `.web-local/`) sale del mismo camino de construcción; los detalles de las dos
están en [Construcción web](construccion-web.md).

## Cabeceras

La seguridad de la web depende de sus cabeceras: CSP con las huellas de los mapas de módulos, Trusted Types,
aislamiento de origen cruzado (COOP y COEP), los avisos del navegador, la integridad de los guiones en modo informe y
la caché. Su única fuente es `src/plataforma/cabeceras-web.ts`: el servidor de Node las pone en cada respuesta y la
construcción escribe con ellas las reglas de `dist/firebase.json`, archivo por archivo. Cada archivo cae en una sola
regla, así que lo que sirve Hosting no depende del orden en que aplica las reglas, y la construcción comprueba, ruta
por ruta, que coinciden con las del servidor de Node (`pruebas/web-publicacion/alojamiento-firebase.test.ts` lo fija).

- Lo que lleva la huella de su contenido en el nombre (`js/`, `motor/trozos/`) y el paquete de datos
  (`paquete/<huella>/`) se guardan un año sin volver a preguntar (`immutable`); lo demás, `no-cache`; el modo del
  recorrido y las secciones, `no-store`.
- Lo que el servidor de Node nunca sirve como archivo (el panel real en `administracion/`, el mantenimiento y las
  rutas de la API) va en el `ignore` de `firebase.json`: Hosting no lo publica.
- La raíz del sitio redirige a `inicio.html`, como en local. Es la única respuesta sin las cabeceras de la web:
  Hosting no aplica sus reglas de cabeceras a una redirección, que no tiene cuerpo; la portada sí las lleva.
- A una dirección que no existe, Hosting responde con 404 y su `404.html`, un nombre fijo que no se configura. La
  construcción lo escribe en `dist/web/` copiando byte a byte la `no-existe.html` ya construida, que sigue siendo la
  única fuente. Hosting le aplica las reglas del nombre `/404.html`, no las de la dirección pedida, y esa regla lleva
  las cabeceras con que el servidor de Node responde esa página: las de toda página, sin caché (`no-store`).

En la web publicada, App Check usa reCAPTCHA Enterprise. Por eso la CSP admite sus rutas `/recaptcha/` en `script-src`,
`frame-src` y `connect-src`, y Trusted Types admite dos políticas más, `goog#html` (la de reCAPTCHA) y `default` (la de
`web/scripts/keeper/recaptcha.js`, que solo deja pasar las dos direcciones del guion de reCAPTCHA). El aislamiento de
origen no cambia: reCAPTCHA sirve sus guiones y su marco con las cabeceras que exige COEP. La web solo carga reCAPTCHA
cuando la persona ha permitido la nube ([IA híbrida](hybrid-ai.md#production-app-check)).

## Probar lo que se publica

```sh
npm run probar:hosting
```

Levanta el emulador de Firebase Hosting (`firebase-tools`, en las dependencias de desarrollo) sobre `dist/`, sin el
servidor de Node, en `http://127.0.0.1:5057`. Comprueba las cabeceras reales de cada archivo publicado, que lo
reservado no se sirve y que la salida no lleva el token de depuración. Después recorre en Chromium la portada, el
panel de muestra y el recorrido hasta el informe, sin ninguna violación de CSP ni de Trusted Types, y recarga el
recorrido desde la copia sin conexión con el emulador apagado. El emulador arranca con un proyecto de demostración y
sin la sesión de Firebase del equipo, y el navegador corta toda petición a otro origen: nada sale del equipo.

## Publicar

La publicación es una orden manual, después de construir y probar, con una sesión de Firebase CLI que tenga acceso al
proyecto (`firebase login`):

```sh
npm run construir
npm run probar:hosting
cd dist && ../node_modules/.bin/firebase deploy --only hosting --project rewire-2
```

Publica `dist/web/` en el sitio `workray` (https://workray.web.app) con las cabeceras de `dist/firebase.json`.

## Actualizar los datos

Los datos se preparan en el equipo. `npm run datos:actualizar` descarga cada fuente según su política, prepara y valida
módulo a módulo y, al final, exporta el paquete a `datos/`; `npm run datos:exportar` vuelve a exportar, sin red, los
paquetes ya admitidos. Los datos nuevos llegan a la web con la construcción siguiente. El repositorio no trae una
actualización programada ni remota, ni una publicación de datos en Firebase.
