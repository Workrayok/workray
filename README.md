# Faro

Faro es una herramienta de orientación sobre ocupaciones, tareas, formación y contexto laboral. El recorrido
utiliza motores propios y una copia comprobada de los datos en el dispositivo. La aplicación web puede instalarse
como PWA; los informes y sus PDF se generan localmente. Las estimaciones orientan: no predicen la pérdida
individual de empleo ni sustituyen una evaluación de la persona.

La plataforma de datos mantiene las fuentes, sus contratos, evidencias y actualizaciones. La administración
permite consultar su estado y gestionar las operaciones autorizadas. Los servicios API, MCP y A2A ofrecen
consultas factuales con los controles de acceso definidos por la instalación.

## Organización

| Carpeta | Responsabilidad |
| --- | --- |
| [`src/`](src/) | Dominio, presentación, servicios y adaptadores de ejecución. |
| [`motores/`](motores/) | Motores de ocupaciones y cursos, con sus contratos y pruebas. |
| [`compartido/`](compartido/) | Contratos compartidos entre componentes. |
| [`plataforma_datos/`](plataforma_datos/README.md) | Fuentes por tema, contratos, validación y orquestación de actualizaciones. |
| [`datos/`](datos/README.md) | Entrega identificada y comprobada que consumen la aplicación y los motores. |
| `var/` | Estado operativo privado, entradas de mantenimiento y registros. No se publica. |
| [`web/`](web/) | Interfaz, estilos, idiomas, PWA y recursos públicos. |
| [`config/`](config/) | Configuración declarativa y plantillas sin secretos. |
| [`herramientas/`](herramientas/) | Órdenes de preparación, construcción, diagnóstico y operación. |
| [`scripts/`](scripts/) | Verificación general del producto. |
| [`pruebas/`](pruebas/) | Pruebas de integración, web y servicios. Las pruebas de cada motor y tema acompañan a su código. |
| [`docs/`](docs/README.md) | Manuales de instalación, operación, seguridad y contratos. |
| `dist/` | Artefacto generado para despliegue. No se edita directamente. |

Código, almacén operativo y entrega pública tienen funciones distintas. Un clon del código no incluye todas
las entradas privadas necesarias para reconstruir los datos: su inventario y transferencia se describen en la
[guía de portabilidad](docs/portabilidad.md).

## Instalar y comprobar

Se requiere Node de la rama 24, desde 24.22.1 y anterior a 25, y Python de la rama 3.12 desde 3.12.15 en versión
final. `.python-version` y los contratos de dependencias fijan la configuración admitida. El mantenimiento usa
macOS ARM64 o Linux x86_64; otras plataformas requieren comprobación propia. Las dependencias pertenecen a esta
instalación y no deben enlazarse a entornos de otro proyecto.

Desde la carpeta del producto, en este orden, se instalan las dependencias. La primera línea evita que npm consulte
su registro para anunciar versiones nuevas, una consulta de red que ni la instalación ni la verificación necesitan.
Vale, en bash y en zsh, para las órdenes que se escriban después en esa misma terminal; en una terminal nueva hay que
repetirla.

```sh
export npm_config_update_notifier=false
NODE_OPTIONS="--require=./herramientas/red/identidad-http.cjs" npm ci --ignore-scripts --no-audit --no-fund --update-notifier=false
python3.12 -m plataforma_datos.orquestacion.preparar_dependencias "$PWD"
```

El preparador Python crea una `.venv` nueva; no sustituye una existente. Comprueba las ruedas y sus huellas
fijadas en `config/dependencias-python.lock.json` antes de instalarlas sin red mediante pip. La
[confianza TLS](docs/confianza-tls.md) utiliza certificados explícitos y una semilla oficial comprobada.
`requirements.txt` fija las dependencias de mantenimiento y `requirements-dev.txt` añade las de verificación.

Después se instalan los navegadores de Playwright que usan las pruebas de navegador de la verificación, con la misma
orden que la [comprobación en navegadores](pruebas/navegadores/README.md):

```sh
env -i PATH="$PATH" HOME="$HOME" TMPDIR="${TMPDIR:-/tmp}" LANG=C.UTF-8 \
  ${PLAYWRIGHT_BROWSERS_PATH+"PLAYWRIGHT_BROWSERS_PATH=$PLAYWRIGHT_BROWSERS_PATH"} \
  node --require "$PWD/herramientas/red/identidad-http.cjs" \
  "$PWD/node_modules/playwright-core/cli.js" install chromium firefox webkit
```

`env -i` deja fuera el resto del entorno, salvo `PLAYWRIGHT_BROWSERS_PATH` si está definida: esa variable indica
dónde se instalan los navegadores, y la verificación y los ensayos la transmiten al buscarlos, así que la instalación
tiene que usar la misma carpeta.

### Base ESCO para la verificación

La verificación comprueba el motor de ocupaciones con la biblioteca ESCO local,
`var/actualizacion/validados/esco/biblioteca-esco.sqlite`. Esa base no está en Git: se prepara en cada instalación
desde la captura de la versión 1.2.1 de ESCO obtenida de la API oficial de la Comisión Europea. La captura consta de
dos archivos: `biblioteca-api.zip` (83.090.283 bytes), con las páginas de la API, y `procedencia.json`
(146.203 bytes), con su origen, su licencia y su cita. Se recibe con la entrega, fuera de Git por su tamaño, y se
coloca en `var/actualizacion/originales/esco/`. En estas órdenes, `CAPTURA_ESCO` es la carpeta donde se ha recibido:

```sh
mkdir -p var/actualizacion/originales/esco
cp -p "${CAPTURA_ESCO:?indica la carpeta de la captura recibida}/biblioteca-api.zip" \
  "$CAPTURA_ESCO/procedencia.json" var/actualizacion/originales/esco/
shasum -a 256 -c plataforma_datos/ocupaciones/fuentes/esco/captura.sha256 &&
  .venv/bin/python -m plataforma_datos.ocupaciones.fuentes.esco.lector preparar &&
  .venv/bin/python -m plataforma_datos.ocupaciones.fuentes.esco.lector validar
```

`shasum` compara la captura recibida con las huellas versionadas en
[`captura.sha256`](plataforma_datos/ocupaciones/fuentes/esco/captura.sha256). En Linux, si no se dispone de `shasum`,
las tres órdenes encadenadas se escriben con `sha256sum`, que lee el mismo archivo:

```sh
sha256sum -c plataforma_datos/ocupaciones/fuentes/esco/captura.sha256 &&
  .venv/bin/python -m plataforma_datos.ocupaciones.fuentes.esco.lector preparar &&
  .venv/bin/python -m plataforma_datos.ocupaciones.fuentes.esco.lector validar
```

Si no indica `OK` para los dos archivos, la captura no es la de la entrega y las órdenes encadenadas no la
preparan. Las dos órdenes del lector preparan y validan la base sin red, en unos segundos. La orden
`.venv/bin/python -m plataforma_datos.ocupaciones.fuentes.esco.lector descargar` obtiene una captura nueva de la API:
es una actualización de datos, no reproduce necesariamente la huella fijada y no sirve para comprobar esta
entrega. La [fuente ESCO](plataforma_datos/ocupaciones/fuentes/esco/README.md) describe su alcance y su licencia.

La etapa «Base ESCO local», la primera de `npm run verificar` y de `npm test`, comprueba el resultado: la base
tiene que ser un archivo propio de esta instalación, no un enlace simbólico ni duro, y su huella tiene que coincidir
con la que fija `datos/manifiesto.json`. Un enlace duro no es una base propia: comparte el mismo archivo con otra
instalación. Una copia sí lo es, también un clon de APFS (`cp -c`), que se modifica con independencia del original.
Además, el informe `var/actualizacion/validados/esco/validacion.json` que escribe `lector validar` tiene que ser
también un archivo propio y registrar esa misma base y la captura que fija `captura.sha256`. Si falta algo o alguna
huella no coincide, la verificación falla y explica qué hacer; nunca omite la comprobación.

### Verificar

```sh
npm run verificar
```

### Web local y servidor

`web/` solo contiene fuentes. El motor del navegador (empaquetado con esbuild), el service worker con sus catálogos,
el marcador de versión, la barrera con su huella, los mapas de módulos, el SRI y el manifiesto del dispositivo existen
solo en la web construida: `npm run web:preparar` la construye en `.web-local/` y `npm run construir`, en `dist/`.
Ninguna de las dos consulta las fuentes de datos; `npm run web:comprobar` rechaza cualquier generado en `web/`.

Para utilizar el servidor local:

```sh
npm run servir
```

`servir` no sirve `web/`: sirve la web local construida en `.web-local/` por el mismo camino que la construcción
oficial, con sus mapas de módulos, su SRI y su marcador. Si falta o sus fuentes han cambiado, la construye antes de
escuchar; `npm run web:preparar` la construye sin arrancar el servidor. Tras editar, hay que parar `servir` y volver a
lanzarlo: solo comprueba las fuentes al arrancar.

La [operación local](docs/operacion-local.md) explica dirección, puerto, configuración y límites. El recorrido
usa el motor del dispositivo; los servicios de consulta y la administración tienen controles independientes.

## Mantener los datos y administrar

La [plataforma de datos](plataforma_datos/README.md) describe el ciclo de lectura, validación, admisión y entrega.
Cada fuente conserva identidad, periodo, alcance, licencia y comprobaciones. Repetir las mismas entradas no debe
duplicar registros ni renovar su fecha de observación. Una consulta fallida no acredita que el contenido haya
desaparecido. Los cursos, los enlaces y las cifras tienen políticas de vigencia diferentes.

La [administración](docs/administracion.md) requiere identidad autorizada, protección del alojamiento y almacén
persistente. Permite gestionar secciones públicas y conectividad, solicitar actualizaciones y consultar trabajos,
incidencias y activación. Se mantiene deshabilitada hasta configurar sus requisitos. No expone órdenes arbitrarias,
secretos ni una consola del sistema. Las [comprobaciones periódicas](docs/comprobaciones-periodicas.md) y la
[actualización remota](docs/actualizacion-remota.md) detallan la programación, recuperación y vigilancia.

Las órdenes `npm run datos:estado` y `npm run datos:catalogo` permiten consultar el estado y el inventario de
mantenimiento. La [orquestación](plataforma_datos/orquestacion/README.md) documenta las operaciones de actualización
y sus entradas. Los datos de `datos/` no se editan a mano: se generan desde sus fuentes admitidas.

## Construir y desplegar

```sh
npm run construir
npm run cloudflare:comprobar
npm run probar:navegadores
npm run probar:motor-empaquetado -- "$PWD/dist"
```

La construcción genera `dist/` con web, Worker e inventario comprobado; no despliega. Sin `--destino-cloudflare`,
`npm run construir` construye la variante privada de ensayo, que es la que comprueba `npm run probar:navegadores`; la
variante oficial se construye como indica la [guía de despliegue](docs/despliegue.md). La
[guía de construcción](docs/construccion-web.md) y la [guía de despliegue](docs/despliegue.md)
describen su composición, configuración y comprobación en el alojamiento. Los recursos administrativos requieren la protección del Worker: no se sirve su
carpeta como un sitio público independiente.

En una entrega sin historial Git, la construcción utiliza el identificador documentado de esa entrega:
`npm run construir -- --revision-codigo "<SHA-completo-de-la-entrega>"`. Debe corresponder al contenido recibido;
no sustituye las huellas de los archivos ni se inventa para completar la orden.

Los ensayos de [navegadores](pruebas/navegadores/README.md) cubren Chromium, Firefox y WebKit, recorrido ES/CA,
conexión, copia local y salida imprimible dentro de su alcance. Una comprobación local no acredita que estén
configurados Access, correo o programación remota en el alojamiento.

## Calidad, privacidad y contratos

`npm run verificar` comprueba tipos, estilo, generados y pruebas del conjunto. Incluye utilidades compartidas,
datos globales, Biblioteca, OpenAPI, integridad de la PWA, artefactos de datos y motor, y construcción aislada
de Cloudflare. Los controles contrastan las publicaciones con sus fuentes; no las reparan para obtener un resultado correcto.
`npm test`, `npm run tipos` y `npm run estilo` permiten ejecutar familias concretas. Las pruebas de Python
acompañan a cada tema de la plataforma. La [CI](.github/workflows/calidad.yml) configura estos controles para
el repositorio del despliegue. `npm run juntas:comprobar` comprueba las reglas del repositorio durante el desarrollo;
los ensayos de `npm run probar:navegadores` se ejecutan por separado y conservan su propio resultado.
La verificación general solo admite las omisiones de su lista cerrada (`scripts/resumen-pruebas.ts`): las 12 del motor
empaquetado, que necesitan una construcción. La comprobación que necesita la base ESCO local no se omite: sin la base,
la verificación falla en su etapa propia (véase «Base ESCO para la verificación»).
`npm run probar:motor-empaquetado -- <construcción>` las ejecuta sobre ella y termina con error si no aprueba
exactamente 12 de 12, sin fallos ni omisiones: las tres mediciones del banco en Node (normal, con ruido y sin
vectores) y una muestra en navegador de 50 casos, en Chromium, Firefox y WebKit, que compara el Worker del paquete con
el motor de las fuentes. La muestra tiene tres variantes propias del navegador, que no son la simulación de personas
del medidor: «normal» responde la primera opción de cada pregunta, «ruido» la sortea y «sin-vectores» retira la tabla
de vectores.

`npm run web:comprobar` verifica mapas de módulos, recursos y copia sin conexión. `npm run informe:comprobar`
coteja el informe de ejemplo con su generador. Ambas órdenes forman parte de la verificación general.

Los contratos públicos se generan con `npm run api:generar` y se comprueban con `npm run api:comprobar`.
La [API](docs/api/README.md) y el [acceso a datos](docs/api/socios.md) documentan consultas, credenciales, firmas
y límites. La [guía de conectividad](docs/conectividad.md) explica cómo activar cada canal e invitar a una
institución desde el panel. Las invitaciones conceden lectura de datos públicos, nunca administración.

Las credenciales y sesiones permanecen fuera del código y de la web pública. La configuración de red utiliza
una identidad genérica central, sin datos personales ni del equipo. Los archivos oficiales conservan sus bytes
y huellas; no se reformatean como código. Las pruebas técnicas no sustituyen la validación de la pertinencia
formativa de una recomendación.

[SECURITY.md](SECURITY.md) describe la comunicación de incidencias. El código mantiene los derechos indicados
en [LICENSE](LICENSE); los [avisos de terceros](AVISOS-DE-TERCEROS.md) reúnen las condiciones y atribuciones
de los componentes y materiales. El [registro de cambios](CHANGELOG.md) describe la versión y sus límites.
El [índice documental](docs/README.md) reúne las guías del producto.
