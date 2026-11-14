# Ejecutor de actualización

La actualización remota utiliza un workflow fijo de GitHub y el almacén administrativo existente.
Su configuración es privada del servidor. No se envían desde el navegador rutas, órdenes,
destinos, secretos ni identidades de confianza. La capacidad está apagada si no se define
`FARO_ACTUALIZACION_GITHUB`.

## Configuración de la entidad

`FARO_ACTUALIZACION_GITHUB` contiene un objeto JSON con esta estructura; sustituir los marcadores
por los datos del repositorio y de la revisión autorizada:

```json
{
  "version": 1,
  "destino": {
    "propietario": "entidad",
    "repositorio": "herramienta",
    "workflow": "actualizar.yml",
    "ref": "main"
  },
  "confianza": {
    "audiencia": "https://dominio-de-la-entidad/mantenimiento/resultado",
    "repositorioId": "<identificador numérico del repositorio>",
    "propietarioId": "<identificador numérico del propietario>",
    "ref": "refs/heads/main",
    "workflowRef": "entidad/herramienta/.github/workflows/actualizar.yml@refs/heads/main",
    "workflowSha": "<SHA completo del workflow autorizado>",
    "sha": "<SHA completo del código autorizado>"
  }
}
```

La audiencia debe coincidir con `FARO_ADMIN_ORIGEN` seguido de `/mantenimiento/resultado`.
Repositorio, workflow y referencia de despacho deben corresponder a la identidad fijada.
Las referencias admitidas son ramas y etiquetas. Cambiar la revisión autorizada exige actualizar
sus valores de confianza; no se deducen del recibo ni de un token recibido.

`FARO_ACTUALIZACION_GITHUB_TOKEN` es un secreto independiente, limitado al repositorio y a Actions:
necesita despachar y consultar ejecuciones. Se configura en el alojamiento, nunca en ese JSON, en Git ni en la web.
La composición conserva una copia de la configuración: cambiarla requiere recomponer el servicio.
Un error de esta capacidad deja indisponible la actualización, conservando los controles y las
consultas cuya configuración es válida. No se reemplaza un trabajo corrupto por otro vacío.

## Solicitud y resultado

`POST /administracion/api/datos/actualizar` exige Access, origen, sesión administrativa y revisión
vigentes. La acción es `actualizar-datos` o `reintentar-pendientes`. Un trabajo nuevo en curso devuelve
`202`; un conflicto de revisión o trabajo ocupado, `409`. Repetir la misma intención consulta su
resultado sin volver a despachar. `POST /administracion/api/datos/trabajo`, con cuerpo `{}`, permite
consultar el estado. Ninguna de estas respuestas confirma una versión activa.

`actualizar-datos` ejecuta la [búsqueda de actualizaciones](comprobaciones-periodicas.md) a demanda:
consulta las fuentes automáticas del plan sin esperar a que venza su intervalo y vuelve a preparar
y validar todos los módulos, también los de entradas locales. Así se aplican los preparadores del
código autorizado aunque sus originales no hayan cambiado. Una reconstrucción local no se registra
como una consulta oficial reciente. Los originales manuales e históricos se conservan.
`reintentar-pendientes` mantiene la selección y las esperas de los módulos fallidos, y añade las fuentes
cuyo último intento remoto falló o se cortó y cuyo reintento escalonado ha llegado. Estas dos acciones
comparten el mismo coordinador, sus controles de admisión y su cerrojo.

## Programación diaria

El adaptador Cloudflare ofrece una entrada interna `scheduled`. Utiliza el mismo almacén durable,
workflow, permiso de inicio y motor que la solicitud a demanda, con la acción `comprobar-programada`.
Esta acción selecciona las fuentes cuya cadencia por fechas UTC ha vencido y los consumidores que necesitan reconstrucción;
no se admite como acción enviada desde el panel ni se expone mediante otra ruta HTTP.

La instalación debe configurar un único Cron Trigger diario en UTC y la variable privada
`FARO_ACTUALIZACION_PROGRAMADA`. Por ejemplo, para comprobar cada día a las 04:15 UTC:

```json
{"version":1,"habilitada":true,"cron":"15 4 * * *"}
```

El horario debe coincidir exactamente con `triggers.crons` de la configuración de Cloudflare.
Se admite un minuto y una hora concretos, sin listas, rangos ni ceros iniciales. La ausencia de la variable
o `habilitada:false` no reserva trabajos. Una configuración inválida hace fallar la ejecución programada;
no impide servir la web ni habilita una configuración alternativa. Node no instala un temporizador.

El horario se aprovisiona expresamente en Cloudflare: subir o activar una versión no instala los Cron
Triggers. El adaptador conserva ese campo de la configuración, pero no ejecuta `triggers deploy`.
Antes de habilitar la periodicidad deben estar comprobados el workflow, su confianza, el almacén privado
y la activación descrita más abajo. Mantener la activación deshabilitada conserva los candidatos para revisión;
no actualiza la web automáticamente.

La reserva consume el instante lógico del evento en la misma transacción que el trabajo. Una marca
monotónica impide repetirlo después de un reinicio, de otro trabajo o de una respuesta perdida. Los eventos
de más de seis horas se omiten; no se ejecuta una cola de días atrasados. Un trabajo incierto o en curso,
una activación pendiente o un candidato validado aún sin resolución impiden otra actualización programada.
Ese evento queda consumido; no se reintenta al liberar el trabajo. Solo una reserva nueva autoriza un despacho.

Los recibos nuevos usan la versión 2. `sin-pendientes` significa que no había módulos fallidos para reintentar
o selección automática para la acción programada. No construye ni activa otro artefacto, no renueva las fechas
de consulta y no afirma «Todo actualizado». Los lectores conservan la versión 1 con sus acciones originales;
un reenvío mantiene sus bytes exactos. Un intento ejecutado conserva su diario y generación operativa también
si resulta rechazado, siempre que esa generación pueda comprobarse íntegramente.

Esta protección del candidato corresponde a la programación automática. Una solicitud manual posterior
puede sustituir el último trabajo terminado; una activación ya reservada conserva su propia copia del trabajo.

## Permiso de inicio y recibo

El workflow recibe `solicitud_id`, `revision_reserva` y `accion`. Antes de construir o actualizar la copia,
solicita permiso a `POST /mantenimiento/inicio`, con JSON `{solicitudId, revisionReserva, accion}` y
`Authorization: Bearer <OIDC>`. Usa la misma audiencia configurada para el servicio de resultados.
El receptor devuelve `200` y estado `aplicado` o `repetido`; una respuesta incierta no autoriza
a ejecutar. Para comenzar el motor desde cero, el ejecutor exige `aplicado`. Un `repetido` sin recibo
ya conservado se detiene: podría corresponder a otra invocación que comenzó el motor. Repetir ese
inicio con la misma ejecución es idempotente en el servidor. El servidor asocia la reserva
al identificador de ejecución, exige el intento `1` y rechaza reservas retiradas o terminadas.
El cuerpo se limita a 4 KiB y el plazo a cinco segundos.

Su último paso de construcción
envía el recibo del candidato, añadiendo `solicitudId` y `revisionReserva` sin modificarlos, a
`POST /mantenimiento/resultado`, con `Content-Type: application/json` y `Authorization: Bearer <OIDC>`.
Este punto utiliza la identidad OIDC de GitHub, no una sesión humana de Access ni una clave de la API.
La política del alojamiento debe permitir que llegue a ese receptor autenticado sin exigirle el
código por correo del panel; no se debe abrir el acceso anónimo a `/administracion`.

Los receptores comprueban firma, audiencia, repositorio, workflow, revisión de código, ejecución e
intento. El de resultado también valida el recibo y el estado de datos. Guarda de forma atómica el resumen,
la huella del cuerpo completo y la observación por fuente cuando el recibo la aporta, sin conservar el JWT ni
publicar rutas o registros internos. La observación mantiene su fecha y queda ligada a esa reserva y ese recibo;
no se presenta como estado de un trabajo posterior ni como prueba de activación. Una repetición debe conservar
los mismos bytes. Los recibos de otra reserva se rechazan incluso si reutilizan el identificador.
Un trabajo nuevo no admite un resultado válido o sin pendientes sin permiso de inicio confirmado.
Un rechazo de construcción puede cerrar el trabajo sin ese permiso, pero nunca acredita un candidato.

El receptor admite como máximo 132 KiB y tiene un plazo de cinco segundos. El espacio de rutas
`/mantenimiento` no sirve archivos estáticos, incluso con la capacidad deshabilitada. El enlace del entorno
de almacenamiento usa rutas internas que no se exponen en la API pública.

## Recuperación de una ejecución interrumpida

Estas operaciones requieren la misma identidad, origen y sesión administrativa que el resto del panel:

- `POST /administracion/api/datos/retirar`, con `{solicitudId, revisionReserva, revisionEsperada}`:
  retira una reserva nueva que aún no tiene inicio confirmado. La revisión y la sesión se comprueban
  en la transacción. El permiso de inicio tardío queda denegado; no se cancela una ejecución ya iniciada.
- `POST /administracion/api/datos/reconciliar`, con `{solicitudId, revisionReserva}`: consulta el
  identificador de ejecución almacenado mediante un GET autenticado a GitHub. Coteja repositorio,
  propietario, código, workflow, evento e intento. Solo `completed` con una conclusión reconocida
  permite registrar `ejecucion-sin-recibo`, sin huella de candidato ni veredicto de validación.

Si GitHub sigue ejecutando, no responde o no permite comprobar esos datos, el trabajo no se libera.
Un `404`, una petición de cancelación o un timeout no demuestran terminación. Un recibo admitido
durante la consulta no se sobrescribe. Las respuestas al navegador contienen solo el estado público.
No se renueva la sesión por sondear ni se reenvía el despacho automáticamente.

El documento privado de trabajos pasa a versión 2. La preparación migra los documentos válidos de
versión 1 conservando su revisión, trabajo y reloj. Esos trabajos se identifican como anteriores al
protocolo: no se les atribuye un permiso de inicio ni se permite retirarlos suponiendo que no empezaron.
Sus recibos mantienen las comprobaciones originales; si se conoce el identificador remoto, pueden
reconciliarse. La migración no reinicia sesiones, credenciales, controles ni cuotas.

## Preparar la copia candidata

El aprovisionamiento local combina una revisión autorizada del código con una generación operativa verificada.
Requiere Git y Python de la instalación de mantenimiento. Las revisiones completas y la huella
esperada proceden de la configuración privada del ejecutor; no se toman del contenido recibido.
La revisión del código nuevo puede ser distinta de la que produjo los datos anteriores.

Desde una instalación con sus dependencias de Python preparadas:

```sh
.venv/bin/python -m plataforma_datos.orquestacion.aprovisionar_candidato \
  /ruta/al/checkout /ruta/privada/candidato-nuevo \
  --revision-codigo "<SHA-de-la-revision-autorizada>" \
  --generacion /ruta/privada/generacion-base \
  --revision-generacion "<SHA-que-produjo-la-generacion>" \
  --sha256-generacion "<SHA256-esperado-del-manifiesto>"
```

Las rutas son ejemplos; sustituirlas por las del ejecutor y entrecomillarlas cuando contengan espacios.
El destino debe ser nuevo, fuera del checkout y de la generación, bajo una carpeta privada del job.
Ningún otro escritor debe modificar esas entradas ni la carpeta de destino durante la operación.
El checkout debe ser la raíz de su repositorio de trabajo y contener ya los objetos necesarios:
no se descargan objetos ausentes. La extracción del código admite hasta 20.000 archivos en el árbol,
64 MiB por archivo incorporado y 512 MiB en conjunto, con un plazo de 60 segundos. Estos límites
son distintos de los de la generación de datos, que se verifica por separado.
El código se extrae de los objetos de esa revisión: no se incorporan cambios del directorio de trabajo,
archivos sin seguimiento, `.git`, dependencias instaladas, perfiles privados, credenciales o sesiones.
Los recursos estáticos versionados se conservan. Los árboles `datos/` y `var/actualizacion/` se
obtienen juntos de la generación, después de comprobar sus huellas, inventario y admisión.
Los originales cartográficos, que no forman parte de la actualización periódica, se conservan
separadamente para reconstruir el globo conforme a la [guía de construcción](construccion-web.md).

La copia se prepara en un temporal propio y solo se publica en su destino cuando está completa.
Un destino existente se rechaza. Una interrupción puede dejar un temporal propio; no autoriza
a utilizarlo. El resumen JSON identifica ambas revisiones y la generación, sin rutas internas.
Preparar esta copia no instala dependencias, descarga fuentes, firma ni activa una versión.
Las dependencias fijadas se preparan previamente en el mismo checkout; el ejecutor las enlaza a
la copia privada y no utiliza dependencias de otra revisión. Ejecuta `plataforma_datos.orquestacion.candidato` en un proceso separado
y conserva su recibo fuera de la copia. Los artefactos web deben reconstruirse y verificarse antes de servirla.

## Ejecutar y conservar el trabajo

`plataforma_datos.orquestacion.ejecutar_mantenimiento` compone el aprovisionamiento, el candidato, el almacén privado
y los receptores autenticados. Requiere un checkout privado e intacto de la revisión del evento, Node
admitido por `package.json`, sus dependencias fijadas y `.venv` con `requirements-dev.txt`. El proceso
de preparación debe terminar antes de proporcionar las credenciales del almacén. No ejecutar código
de pull requests ni admitir órdenes, referencias de Git o destinos como entradas libres del despacho.

El contexto del job tiene que proporcionar estas variables; los tres argumentos del despacho se pasan
como variables de entorno, nunca interpolados dentro de una orden de shell:

| Variable | Procedencia |
| --- | --- |
| `GITHUB_ACTIONS`, `GITHUB_EVENT_NAME`, `GITHUB_WORKSPACE`, `GITHUB_SHA` | Runner de GitHub; evento `workflow_dispatch` |
| `GITHUB_RUN_ID`, `GITHUB_RUN_ATTEMPT` | Runner; intento `1` para construcción, resultado y activación inicial; intentos posteriores solo para recuperar una activación existente |
| `ACTIONS_ID_TOKEN_REQUEST_URL`, `ACTIONS_ID_TOKEN_REQUEST_TOKEN` | Runner con permiso `id-token: write`; no son secretos permanentes de Faro |
| `FARO_SOLICITUD_ID`, `FARO_REVISION_RESERVA`, `FARO_ACCION` | Los inputs `solicitud_id`, `revision_reserva` y `accion` del despacho |
| `FARO_ACTUALIZACION_ORIGEN` | Origen HTTPS administrativo autorizado, sin ruta ni barra final |
| `FARO_ALMACEN_S3` y sus dos secretos | [Configuración privada del almacén](almacenamiento-datos.md) |

Con `checkout` y `trabajos` sustituidos por directorios privados del runner:

```sh
.venv/bin/python -m plataforma_datos.orquestacion.ejecutar_mantenimiento ejecutar \
  "/ruta/checkout" "/ruta/privada/trabajos"
```

La herramienta comprueba la identidad, la revisión y el árbol versionado antes de abrir conexiones.
Un directorio exclusivo por ejecución y el permiso del servidor impiden repetir el motor. El candidato
recibe un entorno limitado, con HOME y temporales propios; no hereda las claves S3, OIDC, proveedores
de IA ni la configuración administrativa. El recibo pasa por el mismo lector de contrato que utiliza
el servidor. Si el candidato es válido, el ejecutor conserva primero su generación operativa y
exporta la construcción completa de Cloudflare desde ese mismo candidato. La exportación tiene un
plazo de cinco minutos y recibe el mismo entorno filtrado. Se comprueba y conserva el artefacto
antes de escribir el recibo, el índice del intento y la referencia operativa. Un rechazo o una
ejecución sin pendientes no construyen un artefacto. Las operaciones de almacenamiento se
comprueban mediante lectura posterior.

El índice privado vincula la construcción, el código autorizado y el paquete del recibo. También
coteja el SHA-256 completo del manifiesto del paquete con el de la generación operativa; la huella
corta no sustituye esa comparación. Si falla la construcción, su conservación o el cotejo, no se
escribe el índice ni se confirma el resultado al servidor. Los archivos locales solo están disponibles
mientras exista el directorio privado del job; un runner efímero no garantiza conservarlos después.
No se convierte ese fallo en un candidato admitido ni se repite el motor.

Si solo quedó pendiente confirmar el resultado, dentro del **mismo job e intento autorizado**, se puede
invocar `reanudar` con los mismos argumentos. Recupera el recibo privado y completa su confirmación
sin ejecutar el motor ni reconstruir el artefacto. Para los índices privados de versión 2 vuelve a
comprobar los marcadores y sus vínculos; no descarga todo el contenido ni acredita una activación.
Los índices de versión 1 se reenvían conservando su formato y recibo originales, sin atribuirles una
construcción que no registraron. Si ya existe un trabajo posterior, se rechaza el reenvío; el recibo antiguo
permanece disponible para auditoría. `reanudar` sigue limitado al intento `1`: no recupera resultados desde
un reintento de GitHub. «Re-run jobs» solo permite la recuperación de una activación existente descrita más abajo.
No se debe automatizar la repetición de `ejecutar` tras cualquier error. Sin índice durable no se
puede reanudar un motor cuya ejecución es incierta; corresponde comprobar la terminación remota
y conciliar el trabajo mediante el protocolo anterior.

Cada fase obtiene un JWT nuevo para la audiencia fijada. Las peticiones usan TLS, el perfil genérico central (UA y tres pistas),
cuerpos acotados y no siguen redirecciones ni reintentos automáticos. El cliente aplica un presupuesto
de 15 segundos por fase, con conexión y lectura de socket limitadas a cinco segundos; una operación
ya iniciada de DNS o del sistema puede añadir margen. El job debe imponer también un plazo global.
Un error no imprime cuerpos, rutas privadas ni credenciales, ni se interpreta como permiso o éxito.

## Workflow de GitHub

El producto incluye `.github/workflows/actualizar.yml`. Se ejecuta solo por `workflow_dispatch`,
con los tres argumentos anteriores; no admite órdenes ni referencias de código como entradas.
El intento original construye el candidato; los posteriores solo recuperan una activación existente
y requieren que siga habilitada esa capacidad. El servidor debe reservar el trabajo antes del despacho.
Una ejecución manual sin una reserva autorizada no obtiene permiso para iniciar el motor.

El runner `ubuntu-24.04` (x64) utiliza Node **24.22.1**, que corrige los avisos de seguridad de
Node.js del 21/10/2026, y Python **3.12.15** de su caché preinstalada. Si la caché no trae ese Node,
la preparación descarga `node-v24.22.1-linux-x64.tar.xz` y su `SHASUMS256.txt` de
`https://nodejs.org/dist/v24.22.1/` con la UA y las tres pistas del perfil genérico central, solo por HTTPS, y se detiene
sin extraerlo si su SHA-256 no coincide con la suma oficial. Después comprueba las versiones exactas;
no acepta otro runtime como sustituto y no descarga Python. Si GitHub retira Python de su imagen o hay
que cambiar de Node, debe actualizarse `herramientas/mantenimiento/preparar-runner.sh` y comprobar el
entorno antes de autorizar la nueva revisión.
Las versiones de Python de mantenimiento distintas de las verificadas requieren su propio ensayo.

La secuencia es:

1. Recuperar con Git el SHA del evento, sin hooks, submódulos, redirecciones ni credenciales persistidas.
   La credencial temporal tiene solo permiso de lectura del contenido; no se incluye en la URL ni en argumentos.
2. Preparar dependencias sin credenciales de almacenamiento y con OIDC vacío. npm usa el lockfile,
   conserva los paquetes opcionales de plataforma y no ejecuta scripts de instalación. Una transformación
   mínima de esbuild confirma que su binario está disponible. Python descarga únicamente las ruedas del lock,
   coteja tamaño y SHA-256 e instala con pip sin índices, resolución ni red; después ejecuta `pip check`.
3. Solo en el intento `1`, invocar el supervisor con los inputs como variables de entorno,
   la identidad OIDC del job y los secretos S3. El candidato y sus órdenes reciben un entorno filtrado.
   En Linux, la biblioteca de Python se deriva de la instalación del intérprete, sin heredar rutas
   de bibliotecas arbitrarias.
4. Si la entidad habilita la activación, recuperar el artefacto validado y activar esa versión en el intento `1`.
   En intentos posteriores, invocar `recuperar` sobre la activación original, sin motor ni reenvío del recibo.
   Las credenciales Cloudflare solo se incorporan a este paso; nunca llegan al candidato.

Configurar en el repositorio privado las variables `FARO_ACTUALIZACION_ORIGEN` y `FARO_ALMACEN_S3`,
y los secretos `FARO_ALMACEN_ACCESS_KEY_ID` y `FARO_ALMACEN_SECRET_ACCESS_KEY`. No introducir en el
repositorio la credencial de despacho del servidor ni claves de IA. La referencia operativa del bucket
debe haberse inicializado conforme a la [guía del almacén](almacenamiento-datos.md).
Los valores de confianza del servidor deben coincidir con el repositorio, el workflow y la revisión autorizados.
Restringir quién puede modificar esa rama, el workflow y sus secretos: el código autorizado del job
forma parte de la confianza del ejecutor.

El job solo concede `contents: read` e `id-token: write`. No usa una cola global de Actions que pueda
reemplazar trabajos pendientes: la reserva y el permiso del servidor son la autoridad de exclusión.
Hay un máximo de seis horas y veinte minutos para el job, veinte minutos para preparar dependencias,
cinco horas y media para el supervisor y veinte minutos para la fase optativa de activación; el motor mantiene además su propio plazo de cinco horas. Un timeout o cancelación
no produce un resultado válido ni reinicia el trabajo. La conciliación exige verificar su terminación.
No hay reintentos automáticos del workflow. Sin habilitar la activación no se publica. Los datos y las construcciones se conservan
en el almacén privado configurado; no se adjuntan como artefactos descargables de GitHub Actions.

Las solicitudes realizadas por Git, npm y el descargador de ruedas usan la UA y las tres pistas del perfil genérico central. La preparación y
las órdenes del motor deshabilitan el aviso de nuevas versiones de npm para evitar su consulta automática.
El workflow no utiliza acciones de checkout o instalación que sustituyan esa cabecera. Las comunicaciones internas
entre el runner y GitHub pertenecen a la infraestructura de GitHub y no se configuran desde el producto.
La fase optativa de activación utiliza el CLI oficial Wrangler mediante un adaptador exclusivo de su proceso:
comprueba su versión y las huellas del lanzador y del paquete construido antes de cargarlo, y aplica las cuatro
cabeceras a ambos despachadores conservando el agente original. Un cambio de transporte detiene el lanzamiento hasta
revisar esa compatibilidad; no hay una excepción para APIs autenticadas. No modifica tokens, destinos, TLS
ni archivos de `node_modules`. Esto no acredita un despliegue real.

`config/identidad-web.json` es la copia pública del generador Python, sin HOME ni opciones privadas.
Para comprobar el perfil vigente sin modificarlo, ejecutar
`python -m plataforma_datos.comun.exportar_identidad_web --comprobar`. Para contrastarlo con una versión
concreta, añadir `--version VERSION`; para actualizarlo de forma explícita, ejecutar
`python -m plataforma_datos.comun.exportar_identidad_web --version VERSION`. Comprobar también los valores
públicos de bootstrap de Git/curl y sus pruebas. La fuente mensual de versiones
no activa automáticamente sus propuestas. Las APIs no reciben negociación HTML ni de idioma.
APT es aprovisionamiento separado: solo se configura su UA genérica, sin atribuirle las tres pistas.


El lock Python fija también las huellas de `requirements.txt` y `requirements-dev.txt`. Al cambiar una
dependencia, actualizar conjuntamente versiones, ruedas de las plataformas admitidas, tamaños y SHA-256
obtenidos de PyPI, y verificar una instalación nueva. El preparador no resuelve ni regenera ese lock
durante un trabajo. Las pruebas locales del workflow no acreditan su ejecución real en Linux o GitHub.

## Observar la construcción servida

En Cloudflare, `GET /mantenimiento/construccion` devuelve `{version: 1, versionId: "<UUID>"}`
tomando el identificador del enlace oficial `CF_VERSION_METADATA`. La ruta requiere la administración
y la configuración de actualización habilitadas, un token OIDC de GitHub válido para la misma audiencia
configurada. Admite el intento `1` y los posteriores válidamente firmados; comprueba la confianza
fijada de repositorio, workflow y revisión. Esa lectura no concede permiso de recuperación.
Una sesión humana de Access o una clave pública de consulta no sustituyen esa identidad.

La lectura exige el origen y la ruta exactos, sin consulta ni cuerpo, y responde con `no-store`.
No utiliza IA, SQL ni recursos estáticos; tampoco reserva trabajos, modifica estado o autoriza
una activación. Un enlace ausente o inválido no se sustituye por una etiqueta del despliegue,
por el último trabajo ni por el número de versión de `/api/salud`.

`ClienteMantenimientoGitHub.observar_construccion()` obtiene un JWT nuevo para esa lectura y
valida la respuesta cerrada de hasta 1 KiB. Conserva TLS, el perfil genérico central (UA y tres pistas), ausencia de redirecciones y
reintentos, y el plazo de fase de 15 segundos. No guarda ni imprime el JWT. El adaptador Node no
declara una identidad de Cloudflare y no ofrece esta ruta.

El identificador observado acredita qué versión atendió esa petición. Para confirmar una activación
también hacen falta la asociación privada entre artefacto conservado y versión subida, el estado del
despliegue del proveedor y el cotejo de los manifiestos web. La lectura por sí sola no demuestra
propagación global ni que un navegador haya abandonado su copia anterior.

## Límites de la integración

La construcción no firma ni activa datos por sí sola. La activación optativa se describe a continuación;
un recibo válido no sustituye comprobar la generación que sirve la web. El ejecutor operativo debe recuperar
la generación privada, construir el candidato, conservar su estado coherente y terminar antes de
enviar el recibo final. La CLI publica su recibo completo de forma atómica, sin sobrescribir un archivo
existente; un corte puede dejar un temporal, pero no un recibo final parcialmente escrito.
La [transferencia de generaciones](almacenamiento-datos.md) permite conservar y recuperar sus archivos
en un almacén privado S3 compatible, con configuración y credenciales propias del ejecutor.
El workflow incluido no sustituye configurar y ensayar el entorno de la entidad, comprobar su
bucket ni verificar la activación. Esos pasos deben completarse antes de ofrecer la actualización
desde la pantalla. Las comprobaciones locales no acreditan una ejecución en GitHub ni un despliegue activo.

## Activar el candidato validado

La activación automática requiere `FARO_ACTIVACION_AUTOMATICA=si` tanto en el servidor como en las
variables del repositorio. Ausente o `no`, queda deshabilitada; una configuración inválida no bloquea
la web, las consultas ni la construcción. Configurar además:

| Nombre | Ubicación y función |
| --- | --- |
| `FARO_ORIGEN_PUBLICO` | Variable del repositorio: origen HTTPS de la web, sin ruta ni barra final |
| `FARO_CLOUDFLARE_CONFIGURACION_JSON` | Secreto del repositorio: configuración completa de la instalación en JSON estricto |
| `CLOUDFLARE_API_TOKEN` | Secreto del repositorio con los permisos necesarios para versiones y despliegue del Worker y sus recursos |
| `CLOUDFLARE_ACCOUNT_ID` | Variable del repositorio: cuenta de la entidad, coherente con `account_id` del JSON |

El JSON debe describir la instalación real: nombre, cuenta, compatibilidad, enlaces del entorno, migraciones,
variables y ajustes existentes. No usar una plantilla incompleta para actualizar una instalación.
El adaptador conserva esos campos y cambia solo `main`, `base_dir` y `assets.directory` para apuntar
al artefacto verificado. Exige los enlaces `REGISTRO_SOCIOS`, `ASSETS` y
`CF_VERSION_METADATA`, las reglas Data del producto y recursos servidos primero por el Worker.
No admite configuración heredada, TOML/JSONC, `env`, compilaciones adicionales ni rutas auxiliares.
Un campo no admitido se rechaza; nunca se descarta silenciosamente. Wrangler conserva las variables
remotas al subir. Los horarios requieren su aprovisionamiento separado mediante `triggers deploy`;
activar una versión no los instala. Las migraciones pendientes requieren
aprovisionamiento previo; `versions upload` no las realiza. La configuración inicial de la entidad
es independiente de este circuito de actualización.

`POST /mantenimiento/activacion` acepta exclusivamente `leer`, `reservar` y `paso` para el intento `1`,
y `leer-recuperacion`, `recuperar` y `paso-recuperacion` para intentos posteriores. Las lecturas solo
llevan `operacion`; las demás operaciones añaden su `solicitud`. Usa OIDC, audiencia y pins del
actualizador, cuerpo/respuesta limitados a 16 KiB y plazo de cinco segundos. Una credencial de consulta
o una sesión de Access no concede este permiso. La lectura autenticada permite conocer la revisión
actual; cada escritura comprueba de nuevo en SQL la reserva, identidad, ejecución y revisión esperada.

La secuencia durable es `reservada → preparada → subiendo → subida → promoviendo → confirmada`:

1. Fijar una copia del trabajo terminado y validado, con inicio confirmado, tupla del intento y huella
   del recibo. Un trabajo nuevo no puede cambiar esa selección durante la activación.
2. Recuperar el índice privado versión 2 y el artefacto de esa tupla. Cotejar sus bytes, código,
   paquete, generación y manifiesto web, sin reconstruir ni mover la referencia operativa.
3. Registrar la evidencia y el despliegue anterior. Solo una transición `aplicado` a `subiendo`
   permite `wrangler versions upload --no-bundle --keep-vars`. La etiqueta es la intención UUID y
   el mensaje, la huella completa del artefacto; no contienen datos personales ni secretos.
4. Asociar la versión devuelta a esa evidencia. Solo `aplicado` a `promoviendo` permite desplegarla
   al 100 %. El adaptador vuelve a comprobar el despliegue anterior antes del cambio.
5. Confirmar únicamente cuando coincidan el despliegue oficial de una sola versión, la identidad
   servida por `/mantenimiento/construccion` y los bytes de `/firmas/manifiesto.json` de la web.
   La consulta pública del manifiesto no recibe el JWT privado.

La reserva se guarda en la misma autoridad durable del panel. No se restauran sesiones, credenciales,
cuotas ni controles desde el candidato. Un fallo de red o una respuesta perdida no libera una fase
incierta ni autoriza repetir el efecto. `repetido` nunca equivale a permiso de subir o desplegar.
Una evidencia local demostrablemente incompatible puede cerrar `reservada` o `preparada` como
`rechazada`; un fallo temporal de recuperación conserva el estado para investigarlo.

Para inspeccionar una operación incierta se puede usar `reconciliar` en el mismo job e intento:

```sh
.venv/bin/python -m plataforma_datos.orquestacion.ejecutar_mantenimiento reconciliar \
  "/ruta/checkout" "/ruta/privada/trabajos" \
  --configuracion-cloudflare "/ruta/privada/cloudflare.json" \
  --origen-publico "https://web-de-la-entidad"
```

El archivo de configuración debe tener permisos `0600` y estar fuera del checkout. El workflow lo
crea en una carpeta privada y lo retira al terminar. En `subiendo`, reconciliar solo admite una única
versión con etiqueta y huella coincidentes; en `promoviendo`, solo observa y confirma. La lista oficial
muestra las últimas diez versiones: no encontrar una coincidencia no demuestra que la subida no ocurrió.
Después de recuperar `subida`, una invocación explícita de `activar` puede obtener el permiso de promoción.
No se repite automáticamente un efecto ni se activa una versión anterior por haber fallado la nueva.
La entidad debe mantener un único escritor de despliegues mientras opera este circuito. La comprobación
del despliegue anterior detecta cambios ya visibles, pero no constituye un cerrojo de Cloudflare frente
a un cambio simultáneo desde su Dashboard u otro CLI. No realizar esos cambios en paralelo.

### Recuperar la activación cuando el run ya terminó

«Re-run jobs» de GitHub permite recuperar la activación del **mismo run**, con un intento nuevo real
(`2`, `3`, etc.). No es un nuevo despacho ni un reenvío de resultado: mantiene los tres inputs,
el identificador del run, el código y el workflow originales. El run original debe haber utilizado
ya el workflow con esta vía de recuperación; cambiar los archivos actuales del repositorio no la
incorpora a una ejecución antigua.

1. Comprobar que existe una activación de ese trabajo validado y que se conservan su índice privado
   versión 2, recibo y artefacto exactos. Esta vía no crea una activación ausente ni convierte
   un recibo pendiente de admisión en candidato autorizado.
2. Mantener el código, workflow y pins de confianza originales. La configuración vigente del servidor
   debe admitirlos y `FARO_ACTIVACION_AUTOMATICA=si` debe seguir habilitada tanto allí como en el
   repositorio. No cambiar esos valores para hacer pasar otra identidad ni lanzar un workflow nuevo
   con los mismos inputs como sustituto del run original.
3. En GitHub Actions, abrir la ejecución original ya terminada y utilizar «Re-run jobs». El nuevo
   intento recupera el mismo SHA y prepara las dependencias, pero omite la construcción, el motor
   y el aviso de resultado. El paso optativo invoca el comando privado `recuperar`, con los mismos
   argumentos de activación y la identidad OIDC real del intento actual; no se añaden inputs ni
   controles al panel.
4. El consumidor coteja la activación, el índice, los bytes del recibo y el artefacto conservado antes
   de pedir el relevo. El servidor consulta el intento anterior exacto (`N-1`) en GitHub y exige que
   esté `completed`, con la misma ejecución y confianza. El relevo aplica CAS sobre la revisión de
   activación y conserva su instantánea, evidencias y huellas originales. Desde ese momento solo el
   intento vigente puede avanzar; quedan cercados el intento `1` y los supervisores anteriores.
   Repetir el relevo usa la revisión base de su concesión y no concede un efecto nuevo.
5. Revisar la fase confirmada y los registros del nuevo intento. En `reservada` puede preparar la
   evidencia. En `preparada`, antes del relevo y de subir, exige que el despliegue y la versión única
   al 100 % sigan siendo los anteriores registrados. En `subiendo` solo observa: necesita una única
   versión con la etiqueta y huella exactas para registrar `subida`. Desde `subida` puede solicitar
   una promoción con CAS aplicado; en `promoviendo` solo observa las tres comprobaciones de
   confirmación, sin volver a desplegar. Una activación terminal permanece sin efectos nuevos.

Si falta el índice, el recibo, la activación o el artefacto, si su retención ha vencido o sus bytes
no concuerdan, la recuperación se detiene. No reconstruye el candidato ni vuelve a ejecutar el motor,
ni reenvía un recibo ni sustituye la selección por otro trabajo. Un resultado sin admitir sigue sujeto
al protocolo de trabajo y a `reanudar` dentro del intento `1`; esta recuperación no lo amplía.

Cero coincidencias de una subida incierta no prueban ausencia de efecto; varias coincidencias tampoco
identifican una versión segura. Ninguno de esos casos permite repetir la subida. Una promoción incierta
solo se confirma si coinciden el proveedor, la construcción servida y el manifiesto; no se repite el despliegue.
Los errores de transporte conservan la incertidumbre para investigarla, sin reiniciar fases ni liberar
el trabajo por silencio.

Un cambio externo visible en el despliegue o la versión anterior detiene la recuperación antes de la
subida desde `preparada`; el adaptador conserva además su cotejo previo a desplegar. Estas observaciones
no constituyen CAS remoto ni excluyen un cambio posterior desde Dashboard u otro CLI. Mantener un único
escritor y no intentar resolver el conflicto repitiendo efectos o cambiando las huellas esperadas.

La confirmación acredita las observaciones realizadas, no la propagación mundial ni la caché de cada
dispositivo. Las pruebas locales usan proveedor y transporte simulados: la configuración real, Access,
bucket, workflow y activación deben ensayarse en el alojamiento de la entidad antes de declarar el
circuito operativo. Esta vía no promete recuperación desatendida de cualquier interrupción.
