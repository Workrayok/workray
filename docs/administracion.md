# Administración del servicio

## Alcance y criterios de presentación

El panel reúne la operación de la plataforma de datos y de sus consumidores web/PWA.
Este apartado fija criterios de presentación; las operaciones descritas después
identifican las capacidades disponibles en el código. Su configuración y comprobación
en el alojamiento receptor son necesarias antes de utilizarlas allí.

| Bloque | Responsabilidad |
| --- | --- |
| Salud de la base | Salud global, por tema y por fuente; vigencia de la entrega servida, última comprobación, incidencias, derivados afectados y diagnóstico comprensible. |
| Actualizaciones | Calendario según cada fuente, ejecución manual mediante la misma cadena, progreso, resultados, reintentos y registro. |
| Página web | Disponibilidad independiente de cada sección del menú. Inicio permanece disponible; cada sección desactivada retira sus enlaces y su acceso directo. |
| Acceso y seguridad | Sesión administrativa, acceso por código de un solo uso para identidades autorizadas y controles separados de API, MCP y A2A. |

Las IA propias del recorrido se ejecutan en el dispositivo y no dependen de una
conexión a un modelo de lenguaje. El panel no ofrece interruptores de inferencia ni
un selector de modelos externos. No se ofrece una sección independiente de chatbot;
el recorrido web y los canales de integración de datos se conservan.

Los cambios de conectividad conservan sesión, revisión, permisos de acceso y estados persistidos.
No abren permisos por omisión ni descartan claves guardadas para simplificar un formulario.
Los documentos conservados no habilitan capacidades por sí solos; los cambios de conectividad
no modifican los motores locales.

La salud de la entrega y el resultado del último intento se muestran por separado.
Cada luz procede de reglas comprobadas y del registro: verde para datos utilizables
dentro de su plazo, ámbar para una incidencia con servicio conservado o revisión
vencida, rojo para una condición que exige intervención. Sin evidencia se indica
«sin comprobar», nunca verde. Una fuente con oferta retirada conserva su diagnóstico;
ocultar una sección no oculta fallos ni detiene sus actualizaciones. Las fuentes
candidatas todavía no activadas se distinguen de las que alimentan la entrega.

Los indicadores son estáticos, con texto y forma además de color. Cada magnitud
muestra qué mide y su unidad; no se inventa un porcentaje de salud. La fecha pública
corresponde a la entrega activa y su vigencia, no a la apertura del panel ni a la
última compilación. El [vigilante](../src/administracion/vigilante.md) permite una comprobación explícita desde
la CLI de mantenimiento y desde el panel, si está configurado y preparado. Node usa la lectura local; Cloudflare
usa el último recibo admitido. No instala una tarea automática ni envía avisos.

La actualización manual y la programada comparten validación, idempotencia, exclusión
de ejecuciones incompatibles y recuperación. Pulsar repetidamente no duplica trabajos
ni evita requisitos. El mantenimiento opera fuera del móvil; la web/PWA consume una
entrega validada. La configuración y prueba del alojamiento remoto se cierran durante
el despliegue, sin presentar el ensayo local como activación remota.

### Lectura y uso sin conocimientos técnicos

El diseño final presenta primero un resumen comprensible y después tarjetas por tema
y fuente. Cada tarjeta responde qué ocurre, si afecta a lo que muestra Faro y cuál
es la siguiente acción. El lenguaje es cercano y preciso: «Al día», «No se pudo
comprobar» o «Necesita atención», siempre con texto junto al indicador estático.
«Reintentando» solo aparece mientras exista una ejecución confirmada; una fecha
prevista se expresa como «Próxima comprobación», sin fingir actividad.

El detalle separa el último intento de la última comprobación válida y muestra sus
fechas. Una incidencia puede explicar «La última consulta falló; conservamos los
datos comprobados el…» cuando ambos hechos estén acreditados. La pantalla no exige
leer JSON, rutas, huellas ni trazas para comprender la situación. Las evidencias y
el diagnóstico técnico quedan en un nivel secundario, con los límites de acceso
administrativo existentes; no se exponen secretos ni mensajes remotos sin filtrar.

La actividad global permite abrir el detalle de una fuente y seguir sus intentos
y decisiones por los identificadores comunes. Acciones como «Buscar actualizaciones»
y «Ver qué ocurrió» explican su efecto y muestran el resultado confirmado. El diseño
se comprobará en móvil, con teclado y sin depender del color. Este apartado fija
criterios de aceptación; todavía no acredita la pantalla final instalada.

El backend administrativo permite cambiar la disponibilidad de REST, MCP y A2A.
Está separado de las credenciales de consulta. No permite ejecutar órdenes, editar código ni modificar datos oficiales.
La pantalla de `/administracion` permite abrir una sesión, consultar estos controles, guardar cambios, solicitar y seguir
un trabajo de actualización, retirar o reconciliar su solicitud, consultar el registro de activación,
gestionar secciones públicas, invitar instituciones, revisar sus accesos y cerrar el panel.
Este documento describe esas operaciones y su montaje en el servidor.

## Uso del panel

Después de identificarse, «Abrir panel aquí» toma la sesión administrativa. Abrir solo la página no desplaza a nadie.
La apertura lee los controles y las secciones; también consulta el modo de recorrido cuando la capacidad está disponible.
Mientras se desconoce la disponibilidad no muestra interruptores como si estuvieran apagados. Una lectura automática
no sustituye un borrador de secciones existente.

La sesión y sus avisos permanecen visibles. El panel se organiza en siete apartados: Conectividad, Secciones,
Instituciones, Accesos, Fuentes, Actualizaciones e Historial. La navegación conserva los borradores y admite teclado.
Seleccionar interruptores prepara un cambio; «Guardar cambios» lo envía al servidor con la revisión que se ha leído.
La pantalla muestra los valores confirmados. Si otra operación ha cambiado la revisión, presenta los valores actuales
para revisarlos y no sobrescribe el cambio.

El token de sesión solo se conserva en la memoria de esa página: no se copia a otras pestañas, cookies ni almacenamiento del navegador.
Una recarga exige volver a abrirla explícitamente. La pantalla visible comprueba periódicamente su vigencia y al
recuperar el foco. Durante un trabajo alterna esa lectura con su seguimiento; ambas comprueban la sesión en el servidor.
El sondeo no prolonga la sesión; la actividad de la persona sí puede renovarla. Cuando se detecta otra
apertura, se retiran los controles y aparece el aviso de sesión sustituida. El servidor rechaza las acciones de la sesión
anterior desde la sustitución, aunque la pestaña esté suspendida y todavía no haya recibido el aviso.

Ante un fallo de red se bloquea la edición. La reconexión consulta el estado sin recuperar por la fuerza una sesión
sustituida ni repetir cambios pendientes de confirmación. «Cerrar panel» elimina el token de esta página; si la conexión
falla, el cierre remoto no queda confirmado y la sesión del servidor conserva su caducidad.

La página y sus recursos requieren Access antes de leer archivos, llevan `no-store` y quedan fuera de la caché PWA.
No cargan recursos externos ni usan scripts en línea. La construcción comprueba todos sus módulos y genera SRI para
el módulo de entrada; no utiliza el mapa de módulos público. Servir el HTML no necesita abrir el almacén de controles.

## Secciones públicas

La apertura consulta las secciones y «Consultar secciones» permite volver a leerlas. El panel muestra siete grupos: Qué es IA, Faro (con «Cómo funciona»), Empezar e informe de ejemplo,
Biblioteca (con «Guías»), Cursos, Datos globales y Comprobar. «Guardar secciones» aplica los interruptores mediante la sesión
y la revisión compartidas con los controles de conectividad. Cada operación conserva los campos de la otra;
no borra credenciales, cuotas, revocaciones ni datos. Cuando cambia la revisión se exige consultar explícitamente
el formulario afectado antes de volver a guardar. Consultar puede sustituir un borrador, previa confirmación.
Una respuesta perdida no provoca un reenvío automático.

La disponibilidad se aplica en el servidor a las páginas de cada grupo y, en el navegador, a sus enlaces y a
la copia sin conexión. Una sección desactivada devuelve `404`; una autoridad ilegible, `503`. Inicio, información
y créditos, accesibilidad, verificación y la página sin conexión permanecen disponibles. Los recursos compartidos,
el paquete de datos y los servicios REST/MCP/A2A conservan sus controles independientes: esto no es un mecanismo
para convertir datos ya publicados en privados.

«Cómo funciona» está dentro de `que-es-faro.html` y las guías dentro de `biblioteca.html`.
Los interruptores de Faro y Biblioteca gobiernan esas páginas completas. El permiso de Empezar abarca todos los
recorridos instalados y el informe de ejemplo; el selector de recorrido es independiente de ese permiso.

La instalación ofrece el recorrido real. El panel de administración conserva la consulta del estado y permite recuperar un estado heredado mediante «Empezar Original» y «Guardar recorrido» con la revisión consultada.

El modo guardado es `real` o `demo`. `GET /modo-recorrido.json` y `HEAD /modo-recorrido.json` lo devuelven con `no-store` si está instalado. Si queda guardado un modo retirado, responden `503` hasta que una persona administradora lo cambie explícitamente a real. No se borran los estados conservados.

`GET /secciones.json` y `HEAD /secciones.json` ofrecen una proyección pública `{version: 2, revision, secciones}`
sin credenciales, con `no-store`. Las instalaciones nuevas tienen las secciones activas, incluida Cursos, que
solo muestra la oferta admitida y vigente. Una instalación administrada conserva la política en su autoridad
SQLite, incluido cualquier apagado de Cursos; reiniciar no restablece los interruptores. Los campos de compatibilidad de la política almacenada no
se exponen como interruptores y se conservan al guardar.

La copia desconectada utiliza la última política válida recibida; no puede conocer una retirada posterior hasta
reconectarse. Si nunca recibió una política válida, las páginas opcionales quedan indisponibles. Una pestaña abierta
revisa al volver a estar visible o recuperar conexión: oculta el contenido de una sección retirada sin borrar
el relato en memoria. «Borrar todo» conserva la política pública de la entidad, que no contiene datos de la persona.

La instalación omite el HTML de los grupos apagados. Al reabrir un grupo, solo incorpora páginas cuyas huellas
correspondan a la versión instalada; si ya existe otra edición, se debe actualizar Faro desde el inicio.
Una política parcial, contradictoria o un error HTTP no se convierten en permiso para abrir secciones.

## Consulta del estado de los datos

La lectura del estado de los datos muestra una observación fechada de la instalación de mantenimiento: política de cada
fuente, fecha de referencia, reconstrucción local y evidencia de consulta oficial por conjunto. No descarga fuentes, no inicia una actualización
ni acredita qué generación está sirviendo la web. La ausencia de intentos se muestra como tal; un registro defectuoso
no se presenta como una comprobación correcta.

La vista muestra primero el estado global de las comprobaciones y el resumen por temas, con la misma prioridad
de incidencias y sin contar candidatas. No es un indicador de salud del producto ni alimenta el indicador público.
Las tarjetas de fuente conservan nombre, estado y última comprobación de cada conjunto. El diagnóstico, qué hacer
y las demás fechas quedan en un desplegable accesible. Los filtros de fuente y estado solo cambian la presentación.
El detalle técnico permanece disponible en un apartado desplegable independiente.
Una incidencia no queda oculta por una reconstrucción local correcta ni por otras fuentes comprobadas del tema.

La instantánea `version: 4` añade identidad, nombre, tema y modalidad leídos de las fichas operativas validadas.
Las candidatas, los lectores preparados y los productores externos se presentan aparte, sin incluirlos en el agregado
operativo ni concederles permiso de ejecución. Una revisión manual no se presenta como fallo de descarga ni como
revisión ya completada. El próximo intervalo se calcula con las reglas por día UTC del planificador; no es un TTL,
una promesa de ejecución instalada ni una afirmación de que el dato anterior haya dejado de ser válido.

Los contratos 1–3 continúan leyéndose sin añadirles metadatos o hechos retrospectivos. En ellos el tema no conservado
se declara desconocido. El seguimiento remoto desconocido también puede ser nulo en v4: no se inventa un resultado
a partir de la fecha del intento. El estado describe la comprobación de las fuentes, no la salud de una entrega activa.
El cotejo con la versión servida sigue pendiente de una observación específica.

La instantánea privada `version: 2` añade la última operación de cada fuente y el alcance, cadencia y revisión
necesaria de los conjuntos declarados. La última comprobación oficial conserva su fecha, ciclo y huella de evidencia;
una reconstrucción local o un fallo posterior no los renueva. El resultado de la última operación se muestra por
separado. Una operación registrada «en curso» no demuestra que el proceso siga activo, y una consulta prevista
no acredita una respuesta recibida. Los productores externos y los catálogos manuales también permanecen visibles.

Las instantáneas `version: 1` siguen siendo legibles sin transformarlos ni añadirles evidencia retrospectiva.
En ellos la pantalla indica que esa información no está disponible. Los nuevos instantes conservan microsegundos;
el cierre del recibo conserva su precisión de segundos y la relación entre ambos se comprueba a esa precisión.
No se modifican los bytes de los recibos conservados ni sus huellas. Este contrato administrativo no cambia
la versión de la API pública de consultas.

La cobertura describe los recursos comprobables y sus límites. Una edición conocida puede estar consultada y
seguir necesitando revisión de sucesoras. Ninguno de estos estados, por sí solo, significa «Todo actualizado»:
también hace falta completar la cobertura prevista y comprobar la versión que sirve la web.

La operación exige Access y la sesión administrativa antes de leer, y vuelve a comprobar la sesión antes de devolver
el resultado. No prolonga la sesión por sí misma. Solo se transmiten campos delimitados: no se envían rutas de disco,
mensajes internos ni registros de ejecución. El resultado permanece en la memoria de la página mientras la sesión esté activa.

En Node, la consulta utiliza el Python de `.venv` y las entradas operativas de `var/actualizacion` de esa instalación,
con plazo y tamaño limitados. No acepta órdenes, rutas ni parámetros de ejecución desde el navegador. La composición
portable permite aportar un lector de estado a otro alojamiento; sin ese lector la consulta indica que no está disponible.
El adaptador Worker no ejecuta Python ni deduce el estado de mantenimiento a partir del paquete público.
Lee la observación conservada con el recibo autenticado del último trabajo. El recibo y esa observación se guardan
en una misma transacción, ligados a la solicitud, la revisión de reserva y la huella del cuerpo recibido.
Se conserva la fecha original de observación: consultar o repetir el recibo no la renueva.
Si el último trabajo todavía no tiene una observación admitida, la consulta indica que no está disponible;
no reutiliza la de un trabajo anterior. Un recibo rechazado puede aportar el estado de los módulos fallidos,
sin convertirlo en un candidato válido. La lectura exige la misma sesión antes y después de consultar el almacén.

## Comprobación del vigilante

En Actualizaciones, «Comprobar estado» evalúa y registra decisiones en la autoridad administrativa; el historial
paginado muestra decisiones previas. La CLI local permite preparar, verificar y consultar historial según la guía del
vigilante. La preparación es explícita y no se realiza al consultar. «Comprobar estado» es distinto de «Actualizar datos»:
no consulta fuentes ni despacha trabajos. La evaluación indica su hora, origen, áreas evaluadas e incidencias
persistidas; las fechas de cada fuente y del último intento conservan su significado. La ausencia de una incidencia
no certifica el producto completo, el pulso continuo no está instrumentado y no se observa la entrega servida.

Node lee la instalación local fuera de la transacción y vuelve a comprobar la sesión al guardar. Cloudflare solo
utiliza el último recibo admitido; sin recibo informa la ausencia de observación. Las decisiones y el historial no
se crean ni migran al consultar. Si falta política habilitada o preparación, la capacidad no está disponible. Una política inválida devuelve un aviso específico y no interrumpe el resto de la administración. Un
corte incompatible o una revisión de historial distinta se comunica como conflicto. Si se pierde la respuesta a una
comprobación, su resultado puede ser incierto y no se repite automáticamente.

## Trabajo de actualización

«Consultar o seguir trabajo» obtiene el último estado confirmado y habilita las solicitudes cuando no hay un trabajo
pendiente. «Buscar actualizaciones» solicita una ejecución; «Reintentar módulos pendientes» solicita el reintento de los
módulos que lo necesiten, que puede terminar sin pendientes. Cada solicitud vuelve a leer la revisión del trabajo antes
de enviarse, utiliza un identificador nuevo y bloquea envíos simultáneos desde la página. Esa revisión es independiente
de la de los controles de conectividad.

Una solicitud con respuesta perdida queda sin confirmar: la página exige consultar el estado antes de permitir otra.
No reenvía automáticamente. La consulta puede recuperar el trabajo que el servidor ya reservó. Si esta capacidad no está
configurada o falla, las solicitudes quedan bloqueadas; los controles de conectividad confirmados siguen disponibles.

El seguimiento visible alterna con la comprobación de sesión y se limita a doce consultas automáticas por trabajo o
gesto explícito de seguimiento. Después se puede continuar mediante «Consultar o seguir trabajo». No renueva la sesión
ni sigue consultando en una pestaña oculta. La pantalla distingue solicitud incierta, trabajo en curso y resultado final.
«Candidato validado» no acredita activación; «sin pendientes» tampoco acredita que todas las fuentes estén al día.

«Retirar solicitud» pide retirar la reserva mostrada; el servidor solo lo admite si todavía no tiene inicio confirmado.
No cancela una ejecución de GitHub. «Reconciliar estado consultado» consulta la ejecución conocida y registra su fin
si corresponde; no valida un candidato ni publica una versión. Ambas acciones requieren confirmación explícita y una
lectura fresca del mismo trabajo. Si entretanto aparece otra reserva, la acción se detiene para revisarla.
Ante una respuesta perdida se exige consultar el estado: no se repite automáticamente la operación.

El núcleo de mantenimiento dispone de un trabajo global durable, separado de los controles de
conectividad. Su adopción es explícita mediante `prepararTrabajos`; utiliza el mismo almacén
SQLite de la sesión sin reiniciar credenciales, cuotas o revocaciones. Reservar exige una sesión
vigente y la revisión leída. La reserva se confirma antes de enviar la petición al ejecutor GitHub;
solo una reserva nueva permite el envío. Repetir una petición no vuelve a ejecutar el trabajo.

La correlación utiliza el identificador de solicitud y la revisión de reserva asignada por el
servidor. El ejecutor recibe ambos y debe devolverlos sin cambiarlos. Una respuesta de una reserva
anterior se rechaza aunque reutilice el mismo identificador. Los pins OIDC se conservan con la
reserva. El receptor verifica la identidad firmada y el cuerpo completo antes de registrar un
recibo. Su autorización es independiente del acceso humano al panel y de las claves de consulta.

Una pérdida de respuesta deja el despacho incierto: no se reenvía ni se libera por un simple plazo.
Una reserva nueva sin permiso de inicio puede retirarse con sesión y revisión vigentes. Una ejecución
conocida se reconcilia consultando su terminación remota; ese cierre sin recibo nunca acredita un candidato.
El resultado del candidato tampoco acredita qué versión está activa. Las operaciones HTTP están montadas en
Node y Workers. Su [configuración privada](actualizacion-remota.md) permanece deshabilitada por
defecto. El aprovisionamiento local prepara una copia independiente de código y datos verificados.
El [workflow y la activación](actualizacion-remota.md) requieren configurar y comprobar el despliegue receptor.
El seguimiento y el desglose por fuente no sustituyen el cotejo de la versión servida. Un resultado correcto de
reconstrucción tampoco demuestra que se haya consultado una edición nueva de la fuente oficial.

## Registro de activación

«Consultar activación registrada» muestra la última activación conservada por el servidor y la fecha de su último
cambio. Distingue reserva, preparación, subida, promoción, confirmación y rechazo. Una confirmación registrada
no acredita qué versión se sirve actualmente ni que todas las fuentes estén al día.

La lectura exige Access y sesión vigente antes y después de acceder al almacén; no renueva la sesión ni habilita
la activación. No prepara un almacén nuevo, solicita despliegues ni consulta servicios externos. Si la capacidad o
el registro no están disponibles, la pantalla lo indica. Un registro existente sin activaciones se distingue de una
lectura fallida. Las revisiones anteriores o contradictorias no sustituyen una observación más reciente.

Solo se devuelve la referencia de solicitud, fase, fechas, identificadores de versión/despliegue y un código de error
delimitado. El trabajo privado, sus identidades y la evidencia interna no se transmiten al navegador. Al cerrar o
sustituir la sesión se retira esta información de la página, sin guardarla en almacenamiento del navegador.

## Configuración de acceso

La administración está apagada por defecto. La entidad configura una aplicación de Cloudflare Access exclusiva para
`/administracion` y sus subrutas, con acceso por código de un solo uso al correo de las personas administradoras
permitidas. Esa audiencia debe ser distinta de la usada para proteger el recorrido público. No habilitar acceso anónimo
ni reutilizar credenciales de máquinas como identidad administrativa. Faro verifica el JWT firmado en cada operación,
además de la protección del alojamiento.

```dotenv
FARO_ADMINISTRACION=si
FARO_ADMIN_ORIGEN=https://faro.example.org
FARO_ADMIN_ACCESS_EQUIPO=equipo-de-la-entidad
FARO_ADMIN_ACCESS_AUD=<audiencia de la aplicación administrativa>
```

`FARO_ADMIN_ORIGEN` es el origen completo, sin barra final ni ruta. Nunca se obtiene de cabeceras reenviadas por el
cliente. El servidor local admite explícitamente HTTP en bucle local, por ejemplo `http://127.0.0.1:8787`; sigue
exigiendo un JWT administrativo válido. No incorpora un acceso de pruebas que eluda la identidad.

Es obligatorio `FARO_SECRETO_FIRMA`, secreto estable de al menos 32 caracteres generado aleatoriamente. Los secretos se proporcionan al servidor, nunca al navegador, a Git ni a un chat. Un cambio de secreto no
es un interruptor de disponibilidad: afecta a los tokens firmados y requiere una rotación planificada.

En Cloudflare se necesita el enlace privado del entorno (binding) `REGISTRO_SOCIOS`, de clase `AccesoPublicoDurable`, y
su migración SQLite. La [plantilla de Cloudflare](../config/cloudflare/README.md) describe su declaración y
enrutamiento. El Worker debe atender `/administracion` y todas sus subrutas antes que los recursos estáticos. El enlace
`ASSETS` debe entregar los archivos exactos de `web/administracion`, sin redirecciones de HTML ni sustituciones por una
portada genérica. Una publicación estática que eluda el Worker no es un despliegue administrativo válido. La
comprobación del despliegue receptor debe confirmar esta protección, el acceso a los recursos y el rechazo de peticiones
anónimas. En Node se utiliza `registro/acceso-publico/clientes.sqlite`, calculado desde la instalación. Se conservan en
el mismo almacén las instituciones invitadas, sus claves, cuotas y revocaciones, los accesos, la política administrativa
y la sesión activa. No se sustituye un almacén dañado por otro vacío ni por una copia en memoria.

## Autoridad de los controles

Al preparar una instalación nueva se adopta la configuración inicial de servicios y permisos. Si ya hay una política
válida, reiniciar conserva su revisión, sus valores y la sesión activa. Después, los cambios se realizan mediante la
operación administrativa autenticada; editar los interruptores iniciales del entorno no sobrescribe esa política.
Cada petición consulta una captura de la política vigente sin reconstruir el servicio ni reiniciar sus contadores.

| Control | Efecto |
| --- | --- |
| API deshabilitada | Cierra las consultas REST para aplicaciones; conserva sus credenciales. |
| API habilitada | Atiende claves institucionales vigentes y permite activar invitaciones válidas. |
| MCP / A2A | Habilita o deshabilita cada protocolo y su descubrimiento. |

Apagar la API institucional retira sus rutas OAuth, consultas y activación pública sin borrar instituciones,
claves ni revocaciones. MCP y A2A son independientes y no requieren esas claves. Crear o retirar invitaciones
exige siempre la sesión del panel; una clave de lectura no autoriza administrar Faro.

La conectividad factual no habilita inferencia externa. Un requisito de Access configurado
para el despliegue conserva su protección general y no sustituye la identidad administrativa.

Si no se puede leer el estado administrativo, los canales controlados quedan indisponibles; las consultas
deterministas del recorrido conservan su funcionamiento. Una configuración básica de acceso inválida se rechaza,
sin convertirla en acceso abierto. El catálogo de servicios utiliza `no-store` y refleja la política vigente.

## Sesión única y operaciones

Todos los puntos de acceso bajo `/administracion/api/` usan POST y JSON. Exigen un origen idéntico al configurado,
`X-Faro-Panel: 1` y la identidad administrativa. Excepto al abrir, requieren además `X-Faro-Sesion`.
Las lecturas de cuerpo tienen un plazo de cinco segundos y un máximo de 4 KiB.
Los límites de la API pública no cambian.

| Ruta relativa | Cuerpo | Operación |
| --- | --- | --- |
| `sesion/abrir` | `{}` | Crea un token aleatorio y sustituye la sesión global anterior. |
| `sesion/estado` | `{}` | Comprueba la sesión sin prolongar su actividad. |
| `sesion/actividad` | `{}` | Renueva la actividad de una sesión vigente. |
| `sesion/cerrar` | `{}` | Cierra la sesión presentada. |
| `controles/leer` | `{}` | Devuelve controles y revisión. |
| `controles/cambiar` | `{revisionEsperada, politica}` | Cambia la política si coinciden sesión y revisión. |
| `secciones/leer` | `{}` | Consulta las nueve claves de disponibilidad v2 y su revisión compartida; dos son legadas y no tienen interruptor propio. |
| `secciones/cambiar` | `{revisionEsperada, secciones}` | Cambia solo las secciones con sesión y revisión vigentes. |
| `datos/estado` | `{}` | Consulta el estado de la instalación de mantenimiento, si tiene lector. |
| `datos/comprobar-estado` | `{}` | Evalúa y registra un corte del vigilante sin actualizar ni publicar. |
| `datos/vigilante/historial` | `{}` o `{limite, despuesDe, revisionEsperada}` | Lee una página con revisión; máximo 50 filas. |
| `datos/vigilante/preparar` | `{}` | Preparación operativa explícita en Cloudflare, con política del servidor y sesión vigente. |
| `datos/trabajo` | `{}` | Consulta el último trabajo y su revisión, sin renovar actividad. |
| `datos/activacion` | `{}` | Lee el registro de activación existente; no coteja la versión servida ni activa efectos. |
| `datos/actualizar` | `{solicitudId, accion, revisionEsperada}` | Reserva y solicita una ejecución; no confirma que esté activa. |
| `datos/retirar` | `{solicitudId, revisionReserva, revisionEsperada}` | Retira con CAS una reserva sin inicio confirmado; no cancela trabajos iniciados. |
| `datos/reconciliar` | `{solicitudId, revisionReserva}` | Comprueba la ejecución remota conocida; no activa ni valida datos por su estado en GitHub. |

La proyección de controles tiene `version: 2`, `api`, `mcp`, `a2a` y `revision`. Los valores de `api` son
`deshabilitada` y `habilitada`; los otros dos controles son booleanos. El cambio se confirma en una transacción:
una revisión antigua devuelve conflicto y no sobrescribe otro cambio.

El documento privado conserva también las secciones y tiene versión 4. Leer un formato conservado no escribe
ni rejuvenece su registro. La siguiente operación válida conserva las secciones y adopta el formato actual.
Los contratos de controles, secciones y almacenamiento tienen versiones independientes. Un documento
incompleto o corrupto se rechaza; nunca se sustituye por valores que abran servicios.

Una nueva apertura invalida inmediatamente los permisos de la sesión anterior, incluso para la misma identidad en
otra pestaña. El servidor responde `409` con `sesion_sustituida`; el cliente debe retirar sus controles y mostrar
«Tu sesión se ha cerrado porque el panel se ha abierto en otro lugar». No debe reabrir automáticamente la sesión.
La sesión caduca tras 15 minutos sin actividad o, como máximo, ocho horas desde su apertura. El token se conserva
solo en la memoria de la página y el servidor guarda su huella, no el valor original. Las respuestas son `no-store`.

Las pruebas del producto verifican los adaptadores con HTTP, SQLite y JWT firmados de prueba. No sustituyen la
comprobación de las cuentas, la política real de Access, los enlaces del entorno y el dominio del despliegue receptor.


## Instituciones y accesos

**Instituciones** presenta nombre, correo administrativo opcional, estado, última conexión y consultas.
El [procedimiento de invitación](conectividad.md) explica entrega, activación y relevo. La institución o cada
sistema tiene identidad propia. Un enlace vence a los siete días y solo puede consumirse una vez. Faro conserva
huellas de los secretos; no permite recuperarlos. Durante el relevo pueden coexistir dos claves; retirarlas
revoca también el uso de los tokens que dependían de ellas.

Las operaciones del panel comparten su protección de identidad, origen, sesión y revisión. Una respuesta
perdida no causa reintento automático de una mutación. Una nueva consulta confirma el estado antes de continuar.
Ni el correo opcional ni las claves se incorporan al paquete público.

**Accesos** muestra fecha y hora, institución, consulta y resultado de la API, con paginación de 50 filas.
MCP y A2A ofrecen recuentos diarios por herramienta o habilidad. El nombre de cliente MCP se presenta como
declarado; no acredita la identidad del asistente. Un fallo del registro no se presenta como «sin accesos».

La política única está en [`LIMITES_CONECTIVIDAD`](../src/administracion/instituciones.ts): 100 instituciones,
dos claves activas por institución, 1.000 consultas por institución y hora, 10.000 consultas globales por hora,
20 tokens por institución y hora y 1.000 peticiones globales de credenciales por hora. Se conservan como máximo
10.000 filas operativas durante 30 días; MCP admite 64 nombres declarados distintos al día y agrupa los demás.
No se guardan IP, cabeceras, argumentos, contenido de las consultas ni secretos en ese registro.

Node usa SQLite transaccional; Cloudflare usa un Durable Object con SQLite. Ambos montajes comparten los contratos
y las reglas de retención. El almacén dañado falla de forma explícita: no se sustituye por memoria ni por otro vacío.
Para trasladar o respaldar una instalación se necesita una imagen SQLite consistente y privada, nunca una copia
parcial durante una escritura. La construcción local comprueba los adaptadores; el alojamiento receptor requiere
comprobar Access, enlaces del entorno, secretos y funcionamiento antes de activarlos.

El selector protegido de modo de recorrido pertenece al Worker unificado principal: el panel lo ofrece solo cuando
`/capacidades-panel.json` declara `recorrido: true`. El Worker privado de ensayo y el servidor Node local declaran
`recorrido: false`; en ellos no se consulta ni se cambia ese selector desde el panel. La ausencia del campo se interpreta
como capacidad no disponible. Esta declaración identifica la función montada, no garantiza que su autoridad esté
operativa. El servidor Node local usa HTTP y no reproduce la puerta HTTPS de la variante inactiva del Worker.
