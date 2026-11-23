# Configuración de la instalación

Este índice reúne los puntos de configuración existentes. La entidad aporta sus cuentas, dominio,
servicios, límites y secretos; los esquemas, valores admitidos y procedimientos permanecen en las
guías enlazadas. Una plantilla no acredita una instalación operativa ni una comprobación del alojamiento.

## Dónde se configura

| Vía | Uso y fuente |
| --- | --- |
| Node local | [`.dev.vars.example`](../.dev.vars.example) es la plantilla opcional de `.dev.vars`; `FARO_PERFIL` selecciona `.dev.vars.<nombre>` desde la raíz del producto. [Operación local](operacion-local.md). |
| Web estática | La construcción de `npm run web:preparar` se publica tal cual en Firebase Hosting: no lee variables ni secretos del alojamiento. Las variables de esta página son del servidor de Node. [Construcción de la web](construccion-web.md). |
| Mantenimiento remoto | Servidor y repositorio de GitHub tienen configuraciones distintas; el workflow aporta además la identidad de cada intento. [Actualización y recuperación](actualizacion-remota.md). |

En Node, `FARO_PERFIL` selecciona el perfil privado del servicio. El servidor admite solo su lista
explícita de opciones del proceso, y el perfil prevalece cuando contiene la misma opción. No asumir
que exportar cualquier variable sobrescribe el perfil. Los lectores son
[`servidor-local.ts`](../herramientas/servidor/servidor-local.ts) y
[`entorno.ts`](../src/plataforma/node/entorno.ts).

Los perfiles privados, las claves y las configuraciones de cuenta quedan fuera de Git y de `web/`.
Los secretos de la instalación se entregan por su mecanismo privado; no se copian a las plantillas
ni a una página pública. Los motores locales no necesitan claves de proveedores de inferencia.

## Servicio, web y acceso

| Grupo | Variables | Dónde configurar | Lector y guía |
| --- | --- | --- | --- |
| Arranque local | `FARO_PUERTO`, `FARO_PERFIL` | Proceso Node; perfil privado seleccionado para las opciones del servicio | [Servidor local](../herramientas/servidor/servidor-local.ts), [lector de perfiles](../src/plataforma/node/entorno.ts); [operación local](operacion-local.md). |
| Servicios | `FARO_MCP`, `FARO_A2A`, `FARO_API_SOCIOS` | Semillas de una instalación nueva; apagadas por defecto | [Configuración común](../src/plataforma/configuracion.ts); [conectividad](conectividad.md). Activar un canal exige administración y almacén persistente. La política del panel es la autoridad. |
| Plazo de petición | `FARO_PLAZO_PETICION_S` | Proceso Node o perfil privado; segundos enteros de 1 o más, con 50 segundos por defecto si falta o está vacía | [Lector del plazo](../src/api/plazo.ts). Por ejemplo, `60` fija un minuto. El valor debe poder convertirse a milisegundos como entero seguro; una configuración no válida se rechaza. |
| Cuotas de conectividad | `LIMITES_CONECTIVIDAD` | Política acotada del producto, no una variable del despliegue | [Contrato de instituciones](../src/administracion/instituciones.ts); [cuotas y conservación](administracion.md#instituciones-y-accesos). |
| Administración | `FARO_ADMINISTRACION`, `FARO_ADMIN_ORIGEN`, `FARO_ADMIN_ACCESS_EQUIPO`, `FARO_ADMIN_ACCESS_AUD` | Servidor y aplicación administrativa de Cloudflare Access, con administradores autorizados | [Configuración administrativa](../src/administracion/configuracion.ts), [Access administrativo](../src/plataforma/acceso-administrativo.ts); [administración](administracion.md). Necesita además firma estable, cuotas y almacenamiento. |
| Access del servicio | `FARO_ACCESS_DECLARACION`, `FARO_ACCESS_EQUIPO`, `FARO_ACCESS_AUD` | Aplicación de Access del servicio; audiencia distinta de la administrativa | [Cerrojo del servicio](../src/plataforma/cerrojo-access.ts). Solo con `FARO_ACCESS_DECLARACION=pruebas-con-relatos-ficticios` la API exige Access y lee equipo y audiencia; ausente o `si`, no hay cerrojo. Otro valor deja la API en 503. No sustituye Access administrativo ni activa inferencia. |
| Orígenes admitidos | `FARO_ORIGENES` | Orígenes web autorizados por el servicio | [Variables del servicio](../src/plataforma/variables-del-servicio.ts); [controles de seguridad](../src/seguridad/README.md). CORS no sustituye la autenticación. |
| Información del servicio | `FARO_FORMACION_ABIERTA`, `FARO_CITILAB_PAGO`, `FARO_CAMINO_A_MANO` | Configuración del despliegue | [Configuración común](../src/plataforma/configuracion.ts); [criterio de formación abierta](criterio-formacion-abierta.md). Modifican opciones o información servida; no son credenciales. |
| Contacto de seguridad | `FARO_SEGURIDAD_CONTACTO`, `FARO_SEGURIDAD_POLITICA`, `FARO_SEGURIDAD_CADUCA` | Configuración de la entidad | [Lector de security.txt](../src/plataforma/seguridad-txt.ts); [operación local](operacion-local.md#contacto-de-seguridad), [SECURITY.md](../SECURITY.md). |

Con administración habilitada, reiniciar o editar los interruptores iniciales no sobrescribe la
política ni las secciones ya adoptadas en el almacén. Los cambios de esos
controles se realizan mediante las operaciones autenticadas del [panel](administracion.md).
Access de administradores, credenciales OAuth de consulta y autorización OIDC del workflow son
identidades distintas.

## Motores locales y límites del servicio

El recorrido utiliza los motores locales. No se configuran proveedores externos de inferencia ni
permisos para habilitarlos. Las consultas factuales conservan sus cuotas, firmas y controles de acceso.
Los [plazos de petición](../src/api/plazo.ts) y los [límites por ventana](../src/seguridad/limitador.ts) de MCP, las
invitaciones y OAuth protegen el servicio; el servidor de Node no identifica la red de quien pide, así que cada límite
lo es del servidor entero. Las [instituciones](administracion.md#instituciones-y-accesos) tienen cuotas de consultas y credenciales; las invitaciones no conceden acceso administrativo.

## Secretos y firmas

Rotar un secreto de firma afecta a los tokens que lo utilizan y requiere una rotación planificada.
No restablecer credenciales, cuotas, revocaciones ni otros registros durables para adoptar una plantilla.
Producción y ensayo tienen valores independientes: no se copian de una instalación a otra ni se leen de ella para
preparar otro entorno. Los valores no van en argumentos, archivos de configuración, salidas de órdenes ni el
repositorio.

| Grupo | Nombres | Dónde configurar | Lector y guía |
| --- | --- | --- | --- |
| Firma del servicio | `FARO_SECRETO_FIRMA`, `FARO_SECRETO_FIRMA_ANTERIOR` | Mecanismo privado de secretos del servidor; la anterior se conserva durante una rotación planificada | [Configuración](../src/plataforma/configuracion.ts), [firma](../src/seguridad/firma.ts); [administración](administracion.md), [seguridad](../src/seguridad/README.md). Al menos 32 bytes UTF-8 (32 caracteres con administración); sin ella, la API responde 503. No reutilizar como maestra de cifrado. |
| Firma de respuestas MCP | `FARO_FIRMA_MCP_CLAVES` | Secreto que contiene también claves privadas | [Lector de claves](../src/api/mcp/firma-de-respuesta.ts); [firmas MCP](mcp.md#límites). No es un manifiesto de huellas ni una clave OAuth. |

La API solo admite su lista cerrada de variables ([`variables-del-servicio.ts`](../src/plataforma/variables-del-servicio.ts)).

Los tokens de GitHub, las claves S3 y el token Cloudflare también son secretos;
sus ubicaciones se indican en las tablas correspondientes. Los manifiestos y SHA-256 de construcción
son evidencias generadas, no sustituyen las firmas ni se modifican para aceptar un contenido distinto.

## Códigos de estado del acceso

Una respuesta 401 obliga a indicar con `WWW-Authenticate` cómo identificarse (RFC 9110, 15.5.2). Faro solo la usa
donde ese esquema existe y el servidor lo acepta: `Bearer` en la API de socios y en las llamadas de mantenimiento, y
`Basic` en la emisión de tokens. La sesión del panel se identifica con una cookie y una cabecera propia, que no tienen
esquema HTTP, y por eso no responde 401.

| Situación | Respuesta |
| --- | --- |
| Sesión del panel ausente, cerrada o caducada | 403 con `{"error":"sesion_inactiva"}` |
| Carga de una página (GET) con sesión en una dirección que no existe, también `/no-existe.html` por su nombre | 404 sin caché con la página de Faro que lo explica y lleva a Inicio (`web/no-existe.html`), con las cabeceras de toda página |
| Módulo, dato, API o `HEAD` con sesión en una dirección que no existe | 404 sin cuerpo |
| `POST /avisos-del-navegador` | La respuesta del punto de avisos: 204, o 400, 415 o 429 si el envío no se admite, y 500 ante un fallo interno |

Una carga de página se reconoce por `Sec-Fetch-Mode: navigate` o `Sec-Fetch-Dest: document`; si faltan, o si la
reenvía el service worker, por aceptar `text/html`. Ninguna de estas respuestas se guarda (`Cache-Control: no-store`)
y el service worker no conserva lo que no sea un 200 de esta versión.

## Actualización y almacén privado

| Grupo | Nombres | Dónde configurar | Lector y guía |
| --- | --- | --- | --- |
| Ejecutor autorizado | `FARO_ACTUALIZACION_GITHUB` | Configuración privada del servidor: destino fijo y pins OIDC | [Configuración del actualizador](../src/administracion/configuracion-actualizacion.ts); [ejecutor remoto](actualizacion-remota.md#configuración-de-la-entidad). |
| Credencial de Actions | `FARO_ACTUALIZACION_GITHUB_TOKEN` | Secreto del servidor para despachar y consultar; no se entrega al candidato | [Configuración del actualizador](../src/administracion/configuracion-actualizacion.ts); [ejecutor remoto](actualizacion-remota.md). |
| Actualización a demanda | `FARO_ACTUALIZACION_DEMANDA` | Variable no secreta del Worker principal, de 1 KiB como mucho; el Worker la pasa tal cual a la autoridad, que la vuelve a leer: `{"version":1,"habilitada":…,"actores":[…],"separacionMin":…,"maxDia":…,"maxMes":{"actualizar-datos":…,"comprobar-vencidas":…,"actualizar-cursos":…},"presupuestoMinMes":…,"reservaProgramadaMin":…}`, con esas claves exactas. `actores` lleva de 0 a 8 identificadores numéricos de cuenta de GitHub, sin repetir. Techos que fija el código: `separacionMin` de 30 a 10.080 minutos; `maxDia` de 1 a 6; cada `maxMes` de 0 (cierra esa acción) a 186; `presupuestoMinMes` de 1 a 50.000; `reservaProgramadaMin` de 1 a 1.440. Ausente, deshabilitada o fuera de esos techos, la vía queda cerrada y `POST /mantenimiento/reserva` responde `404`; nunca se corrige un valor. Exige `FARO_ACTUALIZACION_GITHUB` | [Configuración de la demanda](../src/administracion/configuracion-demanda.ts), [receptor](../src/administracion/reserva-a-demanda.ts); [reserva a demanda](actualizacion-remota.md#la-reserva-a-demanda-en-el-servidor). |
| Periodicidad y activación | `FARO_ACTUALIZACION_PROGRAMADA`, `FARO_ACTIVACION_AUTOMATICA` | Servidor/Worker; activación también en las variables del repositorio. Una publicación detenida se cierra desde el panel, sin variables. El Cron Trigger se aprovisiona aparte. `FARO_ACTUALIZACION_PROGRAMADA` es `{"version":1,"habilitada":…,"cron":"…"}` y admite `"pausaHasta":"AAAA-MM-DD"` (una fecha real; si no lo es, la configuración no es válida): solo se admite con `habilitada: false`. Con la programación apagada, sin pausa o con la pausa vencida, el vigilante da la incidencia `programacion_apagada`: el panel la muestra por la configuración y el aviso lo envía el evento diario, así que solo llega mientras el Cron Trigger siga configurado; con una pausa vigente (hasta ese día UTC, incluido), queda conforme y el panel dice su último día | [Programación](../src/administracion/configuracion-programada.ts), [capacidad de activación](../src/administracion/configuracion-activacion.ts); [programación diaria](actualizacion-remota.md#programación-diaria), [activación](actualizacion-remota.md#activar-el-candidato-validado). |
| Vigilante y avisos | `FARO_VIGILANTE` (variable), `FARO_AVISO_URL` (secreto) | Worker principal y entorno de su Durable Object. La dirección de avisos es `https:` y sin credenciales; sin ella no se envían avisos | [Configuración del vigilante](../src/administracion/configuracion-vigilante.ts), [canal de avisos](../src/administracion/envio-aviso.ts); [vigilante](../src/administracion/vigilante.md#avisos-desde-el-evento-programado), [despliegue](despliegue.md#avisos-del-vigilante). No confundir con `FARO_AVISO`, el ejecutable de avisos de la herramienta local. |
| Avisos por correo | `AVISOS_CORREO` (enlace `send_email`), `FARO_AVISO_REMITENTE` (variable) | Worker principal. El enlace va sin `destination_address`: el destino es la dirección que guarda el panel, tiene que estar dada de alta como verificada en la cuenta de Cloudflare y solo recibe avisos cuando el panel la tiene como `verificado` (tras un aviso de prueba aceptado). Enviar a direcciones verificadas en la cuenta no requiere plan de pago. `FARO_AVISO_REMITENTE` es una sola dirección ASCII del dominio del servicio o de un subdominio (por ejemplo `avisos@` seguido del dominio de `FARO_ADMIN_ORIGEN`), nunca una dirección personal. Sin el enlace o sin un remitente admitido no hay canal de correo y el resto funciona igual. Si también hay `FARO_AVISO_URL`, los dos canales comparten el registro de lo avisado: el correo va primero y basta con que uno entregue el aviso | [Canal de correo](../src/administracion/envio-aviso-correo.ts), [mensaje](../src/administracion/mensaje-aviso-correo.ts), [aviso de prueba](../src/administracion/prueba-aviso-correo.ts); [destino de los avisos](administracion.md). |
| Orígenes del runner | `FARO_ACTUALIZACION_ORIGEN`, `FARO_ORIGEN_PUBLICO` | Variables del repositorio de GitHub; origen administrativo y web pública respectivamente | [Supervisor](../plataforma_datos/orquestacion/ejecutar_mantenimiento.py), [activación](../plataforma_datos/orquestacion/activacion.py); [workflow](actualizacion-remota.md#workflow-de-github). |
| S3 compatible | `FARO_ALMACEN_S3` | Entorno privado de herramientas de transferencia; secreto del repositorio para los workflows, porque su punto de acceso lleva la cuenta | [Lector S3 explícito](../plataforma_datos/orquestacion/transferir_generacion.py); [almacén de datos](almacenamiento-datos.md). El JSON no contiene credenciales. |
| Claves del almacén | `FARO_ALMACEN_ACCESS_KEY_ID`, `FARO_ALMACEN_SECRET_ACCESS_KEY` | Secretos de la herramienta o del repositorio, con permisos acotados al almacén | [Lector S3](../plataforma_datos/orquestacion/transferir_generacion.py); [almacenamiento](almacenamiento-datos.md). No se adoptan perfiles AWS ambientales como alternativa. |
| Despliegue de versiones | `FARO_CLOUDFLARE_CONFIGURACION_JSON`, `FARO_CLOUDFLARE_CURSOS_CONFIGURACION_JSON`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Los cuatro son secretos del repositorio: la configuración del Worker principal, la del Worker de Cursos, el token con permiso sobre los dos y la cuenta, que así no aparece en el registro de Actions. Solo los recibe la fase de activación/recuperación | [Workflow](../.github/workflows/actualizar.yml), [adaptador](../herramientas/cloudflare/versiones.ts); [activación y recuperación](actualizacion-remota.md#activar-el-candidato-validado). |

El servidor comprueba identidad y revisión en cada operación. Un candidato validado no demuestra
versión activa. La [recuperación de un run terminado](actualizacion-remota.md#recuperar-la-activación-cuando-el-run-ya-terminó)
usa el mismo run y código, con intento posterior y activación existente; no reejecuta el motor ni
admite un resultado nuevo. El [procedimiento completo](actualizacion-remota.md) conserva sus límites
ante evidencia ausente, efectos inciertos y escritores externos.

## Identidad inyectada, campos generados y herramientas

| Familia | Procedencia y tratamiento | Lector o guía |
| --- | --- | --- |
| `GITHUB_ACTIONS`, `GITHUB_EVENT_NAME`, `GITHUB_WORKSPACE`, `GITHUB_SHA`, `GITHUB_RUN_ID`, `GITHUB_RUN_ATTEMPT`, `RUNNER_TEMP`, `RUNNER_TOOL_CACHE`, `GITHUB_SERVER_URL`, `GITHUB_REPOSITORY`, `GITHUB_PATH`, `GITHUB_ENV` | GitHub/runner. No elegir identificadores ni fingir un intento `1`. El preparador controla su entorno temporal y sus rutas | [Workflow](../.github/workflows/actualizar.yml), [preparador](../herramientas/mantenimiento/preparar-runner.sh); [contrato del runner](actualizacion-remota.md#ejecutar-y-conservar-el-trabajo). |
| `ACTIONS_ID_TOKEN_REQUEST_URL`, `ACTIONS_ID_TOKEN_REQUEST_TOKEN` | Capacidad OIDC efímera proporcionada por GitHub al supervisor, no secretos permanentes de la entidad | [Cliente privado](../plataforma_datos/orquestacion/cliente_mantenimiento.py); [inicio y recibo](actualizacion-remota.md#permiso-de-inicio-y-recibo). |
| `FARO_SOLICITUD_ID`, `FARO_REVISION_RESERVA`, `FARO_ACCION` | Derivadas de los tres inputs del despacho reservado por el servidor. No son ajustes persistentes ni órdenes libres | [Supervisor](../plataforma_datos/orquestacion/ejecutar_mantenimiento.py); [workflow](actualizacion-remota.md#workflow-de-github). |
| Documentos, revisiones, recibos, índices y huellas administrativos | Autoridad durable del servicio; no editar estos registros a mano ni borrar documentos conservados porque ya no habiliten una capacidad | [Autoridades administrativas](conexiones-administradas.md), [almacenamiento](almacenamiento-datos.md). |
| `FARO_WEB_DE_PRUEBA` | Carpeta web del ensayo local; no es una opción del perfil de publicación | [Servidor local](../herramientas/servidor/servidor-local.ts). |
| `FARO_HOY` | Fecha explícita para reproducir validaciones de fuentes; no acredita una consulta oficial realizada ese día | [Fuente abierta](../plataforma_datos/cursos/fuentes/abierta/lector.py); [cadena de datos](../plataforma_datos/orquestacion/README.md). |
| `FARO_AVISO` | Ejecutable confiable del administrador para avisos de la herramienta local; no es una orden recibida por HTTP y no se hereda al candidato | [Estado de actualización](../plataforma_datos/orquestacion/estado_de_la_actualizacion.py); [cadena de datos](../plataforma_datos/orquestacion/README.md). |

El servicio conserva configuración y estado durable con funciones distintas. Cambiar dominio, cuenta
o claves exige seguir la guía correspondiente y comprobar la instalación receptora; no se
restablecen almacenes ni controles para hacer coincidir una plantilla.
