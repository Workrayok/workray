# Confianza TLS del mantenimiento Python

El mantenimiento HTTPS utiliza **certifi 2026.10.23**, fijado en los requisitos y
el lock de ruedas. La versión de Python, OpenSSL o pip no sustituye por sí sola
la actualización de las raíces de confianza. No se modifica el almacén del
sistema operativo.

`plataforma_datos/comun/confianza_tls.py` verifica la versión instalada y los bytes
de `certifi/cacert.pem`, dentro de la dependencia instalada, antes de construir el contexto. Exige certificado válido,
hostname correcto y TLS 1.2 o superior. No carga CA del sistema, HOME, cwd o
variables `SSL_CERT_FILE`/`SSL_CERT_DIR`, ni habilita `SSLKEYLOGFILE`.

Los clientes urllib común, Cibernàrium y bootstrap reciben ese contexto
explícitamente. El cliente urllib3 de mantenimiento también lo recibe. El SDK
S3 recibe la ruta de la misma CA ya verificada; conserva firmas, autenticación,
destinos y límites. Como el SDK oficial interpreta `SSLKEYLOGFILE` al crear su
propio contexto, una variable no vacía se rechaza antes de construir la sesión.
No se modifica el entorno para ocultar esa configuración.

El contrato `.python-version` fija Python **3.12.15**: el provisionador selecciona
esa versión y el producto admite versiones finales desde ese parche dentro de
la misma rama 3.12. Bootstrap y verificador reutilizan la misma comprobación
local; una versión mayor de otra rama no se admite implícitamente. El campo
`python` del lock identifica la rama, no sustituye este mínimo de parche.

## Preparación sin confianza circular

La carpeta entregada incluye una semilla pública en
`plataforma_datos/comun/confianza_tls/`: PEM íntegro, licencia original y
procedencia de la rueda oficial. La semilla procede del mismo artefacto fijado,
no de un almacén particular ni de una selección manual de raíces.

El preparador verifica la semilla antes del primer envío, sin importar certifi.
Descarga solo las ruedas fijadas, con HTTPS, límites, identidad y pausas del
transporte vigente, y comprueba sus tamaños y SHA-256. Después crea un venv
**nuevo** e instala desde archivos locales:

1. Pip **26.2.2** como única primera rueda.
2. Las demás dependencias, incluido certifi fijado.
3. `pip check` y la comprobación de versión de pip, versión de certifi e igualdad
   de la CA con la semilla admitida.

Las invocaciones de pip usan aislamiento, `--no-index`, `--no-deps`,
`--require-hashes`, solo ruedas y ninguna caché. El pip inicial de ensurepip
instala únicamente un archivo local verificado; no acredita la procedencia de
la semilla ni necesita una consulta TLS. Un fallo no acredita la instalación y
retira solo la reserva propia del preparador. Nunca se actualiza un venv
preexistente, compartido o ajeno.

La ausencia o alteración del paquete, la versión, la CA, la semilla o su
procedencia produce un error; no permite volver al almacén antiguo. El checkout
y el venv deben permanecer privados y sin escritores concurrentes durante su
uso. Las rutas se resuelven desde los archivos del producto y del paquete.

## Actualización de la confianza

Una actualización requiere verificar el artefacto oficial y cambiar juntos el
pin de certifi, requisitos, lock, semilla íntegra, licencia, procedencia y huellas
del helper. La semilla y el certifi instalado deben conservar exactamente los
mismos bytes. `procedencia.json` conserva la URL, versión, tamaño, SHA-256 y
fecha de adquisición real del artefacto. La fecha de instalación no acredita
una nueva adquisición de datos.

Este paquete oficial de certificados coincide con la lista de raíces de Mozilla del 20/10/2026 (118 raíces). No contiene
emSign ECC Root CA-G3 (huella SHA-256 `86a1ecba089c4a8d3bbe2734c612ba341d813e043cf9e8a862cd5c57a36bbe6b`) ni emSign Root
CA - C1 ni emSign ECC Root CA - C3, que Mozilla retiró. Las raíces se cambian solo actualizando el artefacto oficial
completo; no se editan a mano.

Esta política cubre el HTTPS Python del producto y el bootstrap de sus ruedas.
Git, curl, npm, Node, los navegadores y los provisionadores externos mantienen
sus propios almacenes y requieren sus comprobaciones correspondientes. No se
modifican sus políticas ni se declara realizada una consulta remota por haber
instalado dependencias. El comportamiento de URL HTTP permanece sin cambios.
