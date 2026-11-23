# Identidad de los transportes

El generador de `plataforma_datos.comun.perfil_web` es la única implementación del perfil de Chrome.
`config/identidad-web.json` contiene solo UA y tres pistas públicas, sin HOME, cuentas, idioma ni opciones
privadas. Python, TypeScript, Worker y preloads consumen este mismo archivo. Python comprueba además que
la versión y las pistas coincidan con el generador canónico. Una configuración ausente o inválida impide
la consulta; no se toma otra del equipo ni se recuperan valores implícitos. No se incluyen cabeceras de
navegación HTML en APIs. El perfil HTML se define en el módulo común y no lee archivos personales.

Tras revisar una actualización del perfil, regenerar y comprobar desde la raíz:

```sh
python -m plataforma_datos.comun.exportar_identidad_web --version 156.0.0.0
python -m plataforma_datos.comun.exportar_identidad_web --comprobar
```

Git antes del checkout y curl antes de instalar Node necesitan valores públicos de bootstrap. Sus literales
se contrastan con el JSON en `workflow-mantenimiento.test.ts`; se actualizan conjuntamente, sin otro algoritmo
GREASE. La versión del ejemplo se sustituye por la versión contrastada. La escritura exige una versión
explícita y sustituye el archivo completo; repetirla con el mismo perfil no lo modifica. El exportador
no lee ni modifica configuraciones personales. La fuente mensual no activa automáticamente un nuevo perfil.

`identidad-http.cjs` se precarga exclusivamente en los instaladores npm y Playwright. Conserva opciones,
destinos, cuerpo, llamadas de retorno y verificación TLS de `http`/`https`; sobrescribe las cuatro cabeceras antes del
primer envío. Los procesos hijos de Playwright heredan el preload por `execArgv`. APT recibe únicamente
una UA genérica mediante `configurar-apt.ts`: no se le atribuye soporte de las tres pistas.

Las capturas y recibos históricos conservan su identidad observada.
