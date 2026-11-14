# Operación local

El servidor Node compone la API y sirve la web local construida en `.web-local/`, no las fuentes de `web/`,
escuchando exclusivamente en `127.0.0.1`. Si esa web falta o sus fuentes han cambiado, la construye antes de escuchar,
igual que `npm run web:preparar`; solo lo comprueba al arrancar, así que tras editar las fuentes hay que volver a
lanzarlo. Requiere la versión de Node indicada en el [README](../README.md). El recorrido utiliza los motores
locales;
las consultas de datos y los informes no requieren un proveedor externo de inferencia.

```sh
npm run servir
```

El puerto predeterminado es 8787. Para cambiarlo en macOS o Linux:

```sh
FARO_PUERTO=8790 npm run servir
```

Para ejecutarlo desde otra carpeta, usar la ruta del programa entre comillas:

```sh
node "/ruta con espacios/faro/herramientas/servidor/servidor-local.ts"
```

Las rutas del paquete canónico y de los recursos web se calculan desde los módulos de la instalación.
No necesitan un enlace hacia otra copia del proyecto. El perfil privado del servicio se selecciona como
se describe en «Configuración».
El paquete canónico está en `datos/`; la captura web de datos globales se genera con `npm run globales:generar`.

## Configuración

Si se necesita un perfil local, copiar [.dev.vars.example](../.dev.vars.example) como `.dev.vars` en la raíz.
`FARO_PERFIL=local` selecciona `.dev.vars.local` en esa misma raíz. Los perfiles privados quedan fuera de Git.
El servidor admite solo su lista explícita de opciones del proceso; el perfil prevalece para una opción presente
en ambas vías. Los ajustes disponibles y sus lectores están en el [índice de configuración](configuracion.md).

MCP, A2A y la API institucional se entregan apagados. Habilitar un canal requiere preparar la
[administración](administracion.md), su identidad y su almacén persistente. Los valores `FARO_MCP`, `FARO_A2A`
y `FARO_API_SOCIOS` solo inicializan una instalación nueva; después se usan los interruptores del panel.
Las [invitaciones institucionales](conectividad.md) entregan las credenciales de la API. MCP y A2A sirven
consultas públicas sin clave. Habilitar un servicio no lo despliega ni acredita su acceso desde otro equipo.

Con [administración habilitada](administracion.md), la política durable controla la conectividad y las secciones.
Los valores iniciales del entorno no sobrescriben los cambios adoptados en el almacén al reiniciar.
El panel no selecciona modelos ni registra o rota claves de proveedores de inferencia. Los documentos durables,
sus revisiones, credenciales y recibos se conservan: dejar de ofrecer una capacidad no autoriza borrarlos.

La configuración básica de acceso para socios se valida antes de arrancar: un error no se sustituye por acceso
abierto. Access, las sesiones administrativas y los límites del servicio conservan sus comprobaciones independientes.
La configuración local no instala ni acredita las protecciones del alojamiento remoto.

## Contacto de seguridad

- `FARO_SEGURIDAD_CONTACTO`: dirección `mailto:` o página HTTPS del responsable.
- `FARO_SEGURIDAD_POLITICA`: página HTTPS de la política; si falta, el campo se omite.
- `FARO_SEGURIDAD_CADUCA`: fecha de caducidad del archivo `security.txt`, con zona horaria si incluye hora.

No hay contacto preasignado. Sin `FARO_SEGURIDAD_CONTACTO`, o si no contiene una dirección admitida,
`/.well-known/security.txt` responde 404 sin caché. Al configurar un contacto válido, publica ese contacto y
la caducidad indicada; si falta una caducidad válida, utiliza la fecha fija documentada en el
[generador](../src/plataforma/seguridad-txt.ts), que debe revisarse al publicar. La
[política de seguridad](../SECURITY.md) describe la responsabilidad de la entidad que despliega la aplicación.

## Disponibilidad de la web

El servidor ofrece la API local y la web/PWA construida en `.web-local/web`, con el motor del navegador, su manifiesto
y la copia sin conexión, según la [guía de construcción](construccion-web.md). Si falta o sus fuentes han cambiado,
`npm run servir` la construye antes de escuchar (`npm run web:preparar` lo hace sin arrancar el servidor); no
despliega el Worker. Es una preparación local a partir del código y los datos incluidos.
Si la web servida no lleva el motor del navegador, el arranque lo advierte. La disponibilidad de la API de datos se
comprueba
independientemente de ese recurso.

## Recorrido local

El recorrido usa los motores locales; no hay una opción para activar inferencia externa ni es necesario configurar
un proveedor para utilizarlo. El servidor prepara la configuración pública correspondiente sin incluir secretos.
El funcionamiento sin conexión requiere los artefactos del motor y una copia local completa y comprobada,
según la [guía de construcción](construccion-web.md). Arrancar el servidor no acredita esa instalación sin conexión.
