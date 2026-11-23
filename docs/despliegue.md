# Despliegue

Lightkeeper es una web estática. Lo que se publica es la carpeta `web/` de una construcción, y se sirve desde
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
  servidor y pruebas).
- `dist/artefacto.json`: el descriptor de la salida, con la revisión del código, la huella del paquete y la huella y
  el tamaño de cada archivo de `dist/web/`. No se publica.

La orden devuelve `sha256Artefacto`, la huella del descriptor. Con ella se comprueba una copia trasladada antes de
publicarla:

```sh
node herramientas/web/salida-construida.ts dist --sha256 "$SHA256_ARTEFACTO"
```

La web local (`npm run web:preparar`, en `.web-local/`) sale del mismo camino de construcción; los detalles de las dos
están en [Construcción web](construccion-web.md).

## Cabeceras

La seguridad de la web depende de sus cabeceras: CSP con las huellas de los mapas de módulos, Trusted Types,
aislamiento de origen cruzado (COOP y COEP) y la marca `X-Faro-Portal: publico` en la respuesta de `inicio.html`, que
permite navegar sin red desde la copia del dispositivo. El servidor local las pone todas
(`src/plataforma/cabeceras-web.ts`). Un alojamiento estático tiene que declararlas en su propia configuración.

## Publicar

El repositorio no incluye la configuración de Firebase Hosting ni una orden de publicación. Lo que se publica es la
carpeta `dist/web/` de una construcción comprobada con su `sha256Artefacto`.

## Actualizar los datos

Los datos se preparan en el equipo. `npm run datos:actualizar` descarga cada fuente según su política, prepara y valida
módulo a módulo y, al final, exporta el paquete a `datos/`; `npm run datos:exportar` vuelve a exportar, sin red, los
paquetes ya admitidos. Los datos nuevos llegan a la web con la construcción siguiente. El repositorio no trae una
actualización programada ni remota, ni una publicación de datos en Firebase.
