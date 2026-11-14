# Interfaz web y PWA

Las páginas HTML, los estilos y los módulos de interfaz se mantienen aquí. Los textos traducibles viven en
`idiomas/`; el recorrido se comunica con el motor del dispositivo mediante su trabajador.

| Carpeta | Contenido |
| --- | --- |
| `scripts/`, `estilos/`, `idiomas/` | Interacción, presentación y textos de la interfaz. |
| `administracion/` | Interfaz del panel, servida únicamente con sus controles de acceso. |
| `motor/`, `paquete/`, `firmas/` | Recursos generados del motor, datos y referencias de integridad. No editar. |
| `datos/`, `recursos/` | Recursos públicos admitidos para las páginas. |
| `imagenes/`, `tipografias/`, `terceros/` | Material gráfico y bibliotecas con sus condiciones de uso. |
| `service-worker/` | Componentes de la copia local y su comprobación. |

`service-worker.js` contiene código y listas generadas: las listas se regeneran con las herramientas de web,
no se corrigen huellas a mano. La [guía de construcción](../docs/construccion-web.md) explica las fuentes,
los generadores, la política de caché y las comprobaciones.

`.assetsignore` delimita lo publicable y excluye esta documentación. La construcción produce `dist/` y
comprueba sus referencias antes de promoverlo. Los almacenes privados, registros de mantenimiento y secretos
no pertenecen a esta carpeta ni a la copia sin conexión.
