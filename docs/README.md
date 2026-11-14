# Documentación de Faro

## Instalar, configurar y operar

- [Inicio e instalación](../README.md): requisitos, dependencias y comprobaciones.
- [Configuración](configuracion.md): variables, secretos, enlaces del entorno y autoridad de cada ajuste.
- [Operación local](operacion-local.md): arranque y funcionamiento del recorrido local.
- [Construcción web](construccion-web.md): generación y comprobación de la salida publicable.
- [Portabilidad y transferencia](portabilidad.md): código, entradas operativas e instalación independiente.
- [Despliegue](despliegue.md): entrega, publicación y activación del mantenimiento.
- [Cloudflare](../config/cloudflare/README.md): adaptación al alojamiento y requisitos de despliegue.
- [Comprobaciones de navegador](../pruebas/navegadores/README.md): recorridos, salida y límites del ensayo.
- [Presupuesto de rendimiento](presupuesto-rendimiento.md): JavaScript, tiempos y tráfico medidos por escenario.

## Administrar el servicio

- [Panel administrativo](administracion.md): autorización, sesión única y operaciones permitidas.
- [Motores locales](motores-locales.md): ejecución del recorrido y servicios de consulta.
- [Conexiones administradas](conexiones-administradas.md): autoridad, seguridad y conectividad del servicio.
- [Actualización remota](actualizacion-remota.md): programación, activación y recuperación de trabajos.
- [Comprobaciones periódicas](comprobaciones-periodicas.md): qué se consulta, qué se reconstruye y qué requiere revisión.

## Datos y contratos

- [Paquete oficial](../datos/README.md): función, procedencia y condiciones de los datos utilizados.
- [Cadena de actualización](../plataforma_datos/orquestacion/README.md): módulos, entradas y reconstrucción.
- [Almacenamiento y recuperación](almacenamiento-datos.md): conservación y traslado de entradas operativas.
- [API y OpenAPI](api/README.md): contrato público y generación de su documentación.
- [Acceso a datos](api/socios.md): consultas, credenciales y límites.
- [Conectividad e invitaciones](conectividad.md): encender servicios, conceder acceso y consultar su uso.
- [MCP y A2A](mcp.md): herramientas, descubrimiento y permisos.
- [Formación abierta](criterio-formacion-abierta.md): condiciones de inclusión de la oferta.
- [Regla de acreditación](regla-de-la-acreditacion.md): documento fijado por huella que respalda las relaciones admitidas.

Las listas de acreditación se suministran como entradas operativas en
`var/actualizacion/revisiones/acreditacion/`. Su reconstrucción a partir de nuevos juicios no forma parte
de la cadena entregada; la [guía periódica](comprobaciones-periodicas.md) delimita esa revisión.
El documento de la regla conserva su identidad criptográfica; no debe editarse como una guía de instalación.

## Mantenimiento del código y condiciones

- [Guía de comentarios](guia-de-comentarios.md): contratos, decisiones y documentación útil del código.
- [Seguridad](../SECURITY.md): comunicación de incidencias y límites de responsabilidad operativa.
- [Confianza TLS](confianza-tls.md): certificados, dependencias y comprobaciones de las conexiones de mantenimiento.
- [Licencia del código](../LICENSE): condiciones vigentes de distribución.

`src/` contiene el dominio de la aplicación, los servicios y los adaptadores de plataforma; `motores/`,
los motores de ocupaciones y cursos con sus contratos y pruebas. `web/` contiene los recursos de la interfaz.
`scripts/` reúne las comprobaciones generales y `herramientas/`, las órdenes de construcción y operación.
`plataforma_datos/` organiza fuentes, contratos y actualización por temas; `datos/` es la entrega que consume la app.
Las pruebas Node están en `pruebas/` y `motores/<motor>/pruebas/`; las de Python acompañan a cada tema en
`plataforma_datos/<tema>/pruebas/`, incluida la orquestación común.
La plantilla de entorno y las del adaptador Cloudflare se describen en la guía de configuración.
