# Configuración

Los archivos de esta carpeta declaran políticas y parámetros de instalación. No contienen credenciales.
La autoridad y la precedencia de cada ajuste se describen en la [guía de configuración](../docs/configuracion.md).

- [Cloudflare](cloudflare/README.md): plantillas y requisitos del adaptador de alojamiento.
- `identidad-web.json`: perfil genérico común para la red del producto.
- `dependencias-python.lock.json`: versiones, artefactos y huellas admitidos para preparar Python.

Los lectores validan las configuraciones antes de aplicarlas. Los valores de ejemplo no habilitan servicios
ni acreditan que una instalación tenga Access, correo o programación remota operativos.
Los secretos pertenecen al entorno de despliegue; nunca se copian a `web/`, `datos/` ni al artefacto público.
