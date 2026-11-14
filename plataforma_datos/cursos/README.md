# Cursos

Código y contratos de formación: los lectores de cada fuente (`fuentes/<id>/lector.py`) y el catálogo SQLite V10,
con su admisión, su composición en la actualización (`componer_catalogo.py`) y su entrega a la aplicación
(`entrega_catalogo.py`). El catálogo separa proveedor, programa, edición, variante de modalidad, centro y anuncio.
Conserva evidencias, observaciones y versiones sin decidir utilidad para una persona, selección, elegibilidad ni
inscripción.

El código requiere Python 3.12 y SQLite con JSON1 y FTS5. No contiene SQLite, capturas externas ni datos personales.
La cadena de actualización trabaja con el catálogo admitido de la instalación, en
`var/actualizacion/validados/catalogo-cursos/` (`almacen_catalogo.RUTA`). Las herramientas manuales reciben sus bases
y capturas como argumentos; están en [operaciones manuales de datos](../../docs/operacion-manual-datos.md).

## Estructura

- `catalogo.py`: validación, transacciones, procedencia e historia SQLite V10.
- `contrato_fichas.py`: hechos publicados, periodos, modalidad y costes separados.
- `contrato_aprendizaje.py`: aprendizaje previsto y referencias, sin equivalencias implícitas.
- `vigencia.py`: evaluación pura con observaciones y política explícitas; no consulta reloj, red ni SQLite.
- `fuentes/<id>/`: una casa por fuente, con su lector y auxiliares. FUNDAE y
  Barcelona Activa alojan también sus adaptadores candidatos en su propia casa.
- `fuentes/hp_life/lector.py` y `fuentes/claude_academy/lector.py`: lectores puros
  candidatos; `fuente.json` y README generado describen su lectura sin habilitar actualización ni publicación.
- `herramientas/normalizar_investigacion.py`: conversión explícita de investigación
  contrastada; no es otra fuente ni un productor registrado.
- `esquemas/`: contratos JSON y registro de aprendizaje; son recursos del paquete.
- `pruebas/`: datos sintéticos y pruebas sin red. Las capturas reales son entradas externas de ensayo.

## Destinatarios y procedencia

`normalizar_destinatarios.py` aplica el vocabulario versionado de `esquemas/` y
sus alias exactos. Conserva el texto publicado, las evidencias, los desconocidos
y la clasificación de origen; una recomendación de público no acredita un
requisito excluyente ni admisión personal. Los códigos propuestos siguen
identificados como propuestas.

La generación amplía `normalizar_datos_edicion` solo al proporcionar las dos
configuraciones explícitas. Sin ellas conserva su salida anterior. Las validaciones
`validar_datos_edicion` y `validar_lote_fichas` exigen ambas reglas si el resultado
recibido contiene `destinatario`, tanto en programas como en ediciones. La recepción
rechaza una traza ausente o modificada; conserva la ficha sin repararla. La validación
operativa exige tipos, versión y huellas de las reglas, y recalcula la procedencia;
el fragmento JSON Schema documenta la forma, sin requerir un evaluador adicional.

Repetir una normalización conserva el primer original. La clasificación
editorial de la investigación se conserva aparte cuando no acredita un hecho
publicado en la ficha actual.

## Entrada y salida

`esquemas/contrato.json` describe lotes 1, 2 y 3. Un lote tiene observación UTC,
fuente y colecciones de entidades con identidades estables. Los formatos 2 y 3
amplían oferta y aprendizaje respectivamente; no convierten variantes o anuncios
en ediciones confirmadas. Los otros esquemas documentan registro y vigencia.

El núcleo recibe un diccionario o JSON y una ruta de base explícita. Devuelve
recuentos e identificadores de ejecución. Guarda negocio, evidencias e historia;
una ausencia en una entrada parcial no borra entidades. La conciliación de una
fuente exige un censo completo acreditado. Publicación en catálogo no equivale a
matrícula abierta, plaza ni acceso personal.

La API de conciliación agrupa el censo en `InstantaneaCatalogo` y sus opciones de
verificación en `OpcionesCiclo`, ambos con argumentos nombrados. Las llamadas son
`conciliar_instantanea(base, instantanea)` e
`importar_y_conciliar(base, entrada, instantanea, opciones=opciones)`. Los objetos
no convierten valores ni sustituyen la validación del núcleo. Las firmas de
`cargar_lote` y `cargar_lotes` se conservan.

Las importaciones compuestas usan el conjunto completo de sus adaptadores:
`lotes` y `canales_temporales`, más controles e incidencias. No descartar canales
para importar solo sus lotes. Una captura real antigua, un solape conflictivo o
la omisión de un canal ya protegido deja la entrada pendiente y revierte toda la
operación. La misma captura con negocio idéntico se puede repetir. Los tiempos
y vínculos de canal se guardan fuera del negocio; no generan por sí solos una
versión de programa o edición.

Sin atribución comprobada campo a canal, un cambio compuesto con un canal
repetido queda pendiente aunque sea una actualización parcial legítima. Una
fuente auxiliar nueva no autoriza rejuvenecer otra antigua. El control de
llegada no certifica precisión de extracción, autenticidad remota ni ausencia
de una reversión editorial del servidor.

El sello de cada canal describe el estado realmente guardado, incluso cuando
aprendizaje conserva decisiones revisadas.

## Escritura del catálogo V10

SQLite V10 distingue la revisión local de datos de una nueva observación remota.
Una corrección con las mismas capturas conserva sus fechas y referencias; no
acredita vigencia nueva. Las escrituras comprueban la integridad y actualizan
entidades, historia y búsqueda en la misma transacción.

## Uso

La [guía de operaciones manuales](../../docs/operacion-manual-datos.md) reúne las órdenes, APIs y pruebas soportadas.

Desde la raíz del repositorio, las entradas son módulos convencionales:

```sh
python -m plataforma_datos.cursos.catalogo --help
python -m plataforma_datos.cursos.fuentes.fundae.digitalizate --help
python -m plataforma_datos.cursos.fuentes.barcelonactiva.robot_cibernarium --help
python -m plataforma_datos.cursos.herramientas.normalizar_investigacion --help
```

El núcleo admite un lote simple explícito:

```sh
python -m plataforma_datos.cursos.catalogo importar --base candidata.sqlite3 --entrada lote.json
python -m plataforma_datos.cursos.catalogo resumen --base candidata.sqlite3
```

Los adaptadores protegen sus importaciones compuestas mediante sus APIs:

```python
from plataforma_datos.cursos.fuentes.fundae.digitalizate import importar_captura

resultado = importar_captura(base_candidata, raiz_capturas)
```

Las rutas relativas de argumentos se resuelven respecto al cwd del llamador;
los recursos internos se resuelven desde el paquete. Para ejecutar desde otra
carpeta sin instalarlo, la raíz del repositorio debe estar en el `PYTHONPATH`
estándar de Python. Este paquete no modifica `sys.path` ni presume instalación
global.

## Conservación y comprobaciones

Los errores revierten entidades, pruebas, observaciones y conciliación en la
misma transacción. El detalle de un rechazo temporal se conserva junto a la
captura externa; no se crea una falsa ejecución admitida. Cibernàrium distingue
captura completa y publicación confirmada, y guarda el rechazo en su informe.

Las pruebas del paquete se ejecutan con:

```sh
python -m unittest discover -s plataforma_datos/cursos/pruebas -t .
```

La evaluación pura de vigencia recibe `ahora` y política explícitos; sus estados
no activan una oferta automáticamente. Los cuatro adaptadores conservan los
hechos y los desconocidos de sus fuentes. No se redistribuyen cuerpos externos
con este paquete; la licencia del repositorio no extiende permisos sobre datos,
textos o condiciones de terceros.

## Fuentes ocupacionales y catálogo de Cursos

`plataforma_datos.orquestacion.reconstruir.FUENTES_EN_ORDEN` conserva los productores
de los recursos ocupacionales en `datos/`. El catálogo SQLite y su recurso estático público
tienen la admisión y composición comunes descritas abajo; importar un candidato
no sustituye los recursos ocupacionales ni acredita la activación de una instalación.

| Fuente | Canal y alcance | Aplicación al catálogo compartido |
| --- | --- | --- |
| FUNDAE y Digitalízate | El lector conserva las ediciones ocupacionales; `adquisicion.py` consulta los índices públicos en `catalogos/`. | `actualizacion.py` registra presencia por identidad. La pertenencia a un índice no acredita matrícula, gratuidad ni admisión personal. |
| Barcelona Activa | El lector conserva las fichas ocupacionales y consulta el censo Cibernàrium en `cibernarium/`. | `actualizacion.py` atribuye campos API y registra observaciones por edición nativa, con controles de matrícula y calendario propios. |
| HP LIFE | Recepciones de fichas y declaraciones de formación. | `actualizacion.py` conserva recursos nativos y evalúa la oferta continua acreditada. |
| Cibervoluntarios | Censo, materiales y declaraciones públicas vinculadas a cada recurso. | `actualizacion.py` aplica hechos y vigencia; los alias de otro catálogo necesitan identidad demostrada. |
| Claude Academy | Índice oficial, FAQ, fichas conocidas y altas enlazadas. | `actualizacion.py` aplica hechos y vigencia, separando formación, certificado y práctica. |

La ubicación no activa una fuente. `fuente.json` declara su operación y sus
conjuntos; sus README se generan desde esa autoridad. Una fuente sin consultas
registradas comienza en SIN_INTENTO: importar, restaurar o mover archivos no
acredita una consulta. La instalación programa los módulos declarados; el catálogo
compartido requiere su inicialización y admisión explícitas.

Los canales recurrentes FUNDAE y Cibernàrium comparten la casa de sus lectores
ocupacionales, conservan sus salidas y solo aplican los campos bajo su contrato.
SOC, Consorci, Agència, acreditación, Citilab, formación abierta, certificados,
ACTIC y memoria FP.CAT mantienen sus propios contratos en `fuentes/<id>/`.

La sustitución del productor de una entrega requiere cambiar su registro y retirar
la ruta anterior en el mismo cambio, con sus consumidores y pruebas. El control
`comprobar_registro` rechaza dos productores para la misma casa de datos aunque
se registren con nombres distintos. El cierre debe conservar entradas, resultados
y contratos; una candidata más amplia no pasa a ser oferta disponible por el
hecho de tener más registros.

## Contratos y operaciones del catálogo candidato

Los documentos de cada componente conservan sus contratos y límites de conexión:

- [Atribución de campos a canales](atribucion_temporal.md): cambios parciales con capturas y responsabilidades explícitas.
- [Registro de vigencia](registro_vigencia.md): evaluaciones, unidades tipadas e historia sin reevaluación al leer.
- [Admisión cotidiana](admision_catalogo.md): auditoría de una instantánea cerrada y vínculo con las entradas.
- [Entrega del catálogo](entrega_catalogo.md): proyección pública y linaje privado de una instantánea admitida.
- [Conexión pública de Cursos](PUBLICACION.md): `publicar_catalogo.publicar`, que escribe el recurso estático público del
  catálogo y su referencia por SHA a partir de una entrega admitida.
- [Preparación de HP LIFE](fuentes/hp_life/ACTUALIZACION.md): `actualizacion.py` de HP LIFE, que añade sus
  recepciones a una copia de una instantánea V10 admitida y obtiene su admisión común.


## Primera creación V10

Una base nueva nace directamente en el formato V10:

```sh
python -m plataforma_datos.cursos.crear_catalogo --base candidata.sqlite3
```

La base nace vacía y no acreditada como oferta: conserva únicamente el esquema
V10 verificado. La importación, evaluación de evidencia, admisión y publicación
siguen siendo pasos explícitos. Repetir sobre una V10 íntegra solo la audita,
sin vaciar filas ni modificar bytes o fechas. Una base de otra versión se rechaza.

La creación prepara y audita una base privada antes de promoverla con exclusión.
Un corte no capturable puede conservar una carpeta .crear-catalogo-* junto al
destino, para revisión; no publica una base parcial ni impide crear de nuevo.
El enlace final y los directorios se sincronizan antes de retirar la candidata.
La repetición recupera solo un alias temporal propio del mismo inode y SHA,
bajo exclusión de creadores; cualquier hardlink ajeno mantiene el rechazo sin
retirar archivos. No se purgan automáticamente los demás intentos anteriores.

## Operación del catálogo compartido

La única SQLite operativa es `var/actualizacion/validados/catalogo-cursos/catalogo.sqlite3`.
El mismo directorio conserva su control de inventario, admisión y evidencias históricas.
La inicialización requiere una entrada explícitamente admitida y no comprueba fuentes ni renueva fechas.
Un cambio de los contratos de admisión exige revalidar esos mismos bytes antes de utilizarlos con la revisión nueva.

`hp_life`, `cibervoluntarios`, `claude_academy`, `fundae` y `barcelonactiva`
son módulos independientes del ciclo común,
con originales, preparación, controles y salud por fuente. Consultan secuencialmente y sin cuentas.
HP y Ciber reconsultan sus canales conocidos; Academy une identidades conocidas y enlaces
nativos del índice oficial. La ausencia en un índice parcial no acredita retirada.
El productor HP aplica sus recepciones al registro nativo y evalúa la disponibilidad con las reglas existentes.
Ciber aplica sus recepciones mediante el contrato por recurso; su mera presencia en el censo
no concede ofertas públicas. FUNDAE comprueba pertenencia al catálogo sin sustituir la prueba
directa de acceso. Cibernàrium conserva la identidad de cada edición, su calendario y matrícula;
una edición ausente del censo mantiene su historia y no se declara cerrada por ausencia.
Academy aplica las recepciones admitidas a la misma SQLite: altas sin edición inventada,
cambios limitados a título y contenido bajo contrato, anclaje previo sobre negocio idéntico
y evaluación de oferta publicada continua. Si el primer contenido ya cambió, solo admite
el cambio después de reproducir el contenido anterior desde la captura histórica vinculada.
Sin ancla acreditada conserva la entidad y registra un pendiente concreto, sin ofrecerla.

Tras los módulos, `python -m plataforma_datos.cursos.componer_catalogo` prepara en la candidata
la SQLite, el DTO público admitido y su referencia por SHA. La promoción del paquete común incluye
`datos/`, `web/` y la instantánea compartida en la misma transacción. Un error de otra fuente conserva
la última salida buena; el consumidor filtra el vencimiento con su propio reloj, sin consultar la base privada.
El exportador de generaciones existente conserva la instantánea cerrada y sus pruebas, y admite fuentes sin
versión buena cuyos originales todavía no existen. Ni copiar ni restaurar acredita una consulta remota.

El registro de competencias DigComp conocido no acredita niveles de entrada o salida de un curso.
Las propuestas y los campos desconocidos conservan su alcance; no se asignan niveles por el título.

El último conjunto bueno de cada fuente conserva `procedencia-admitida.json` con sus bytes y SHA exactos.
El índice plano de originales conserva todos los cuerpos, recibos e intentos; no se archiva una copia
acumulativa de ese índice por cada consulta. Una denegación conserva el intento nuevo y el índice admitido anterior.


El control de la instantánea declara `conservacion.version = 1` e identifica el único índice actual
regenerable, `indices/control-hp.json`, ligado a su procedencia y SHA exactos. El índice vigente
sigue siendo plano. Las entradas anteriores sin ese contrato se conservan completas como prefijo
histórico; no se reclasifica ni elimina ningún archivo existente al adoptar el contrato compacto.

Cada nueva admisión HP conserva un recibo inmutable por SHA con huellas de la instantánea de entrada/salida,
admisiones, código del productor y de admisión, corte explícito, recepciones del lote y referencias
a las evaluaciones realmente registradas en SQLite. El recibo no contiene el inventario acumulado
ni acredita una consulta remota nueva. El control actual se recompone sin añadir copias históricas
nuevas de índices regenerables; todos los cuerpos, recibos, intentos, admisiones y el prefijo histórico
siguen indexados y participan en la exportación y recuperación existentes.


La regla `oferta-publicada-continua-1` exige curso completo declarado gratuito,
identidad de ficha/CTA/destino, destinatarios y requisitos constatados con apoyos
localizados. Una muestra, un precio contrario, un CTA ajeno, un cierre o una
condición desconocida no acreditan la oferta. La política de fuente y su versión
deben estar registradas también al seleccionar la entrega. No exige que todo
curso sea sin cuenta; gratuidad de formación, registro, productos/prácticas y
certificado son dimensiones distintas. El primer texto didáctico observado
acredita ese destino, no que se hayan recorrido todas las lecciones ni ejecutado
vídeos, prácticas, quizzes o acreditaciones. No se crean fechas comerciales ni
se marca acceso sin registro. La próxima revisión interna (TTL técnico) parte
del apoyo pertinente más antiguo, solo avisa en el panel y no cambia al copiar,
admitir, componer o restaurar; no retira la oferta.

Cada aplicación Academy conserva cuerpos y recibos únicos y un recibo compacto
inmutable con entrada/salida SQLite, conjunto, método, código, contrato, corte
y resultados por recurso. No contiene el índice ni el historial acumulados.
Las observaciones y sus revisiones se conservan en el registro V10 común. El
control plano y el recibo participan en la exportación/restauración existentes;
no hay otra base, publicador o programador para Academy. Los campos no
actualizados por el contrato conservan sus hechos y fechas anteriores; no
se asignan idiomas, niveles, competencias, elegibilidad o acceso por título.


Antes de activar la renovación de una fuente V2 se conservan también las
pruebas físicas de sus canales temporales históricos, con rutas y SHA exactos
y mediante un índice de entrada explícito. La admisión de integridad de SQLite
no descarga ni fabrica los archivos ausentes. Los extractos derivados conservan
su naturaleza y fecha anteriores; no se presentan como capturas nuevas. La
candidata operativa completa reúne esas pruebas dentro de la instantánea para poder
actualizar después de exportar y restaurar, sin depender de rutas del taller.


La revisión comercial Academy interpreta campos propios de precio/fee/tuition e
inscripción, controles de compra y metadatos Course/Offer ligados a la ficha.
Recorre texto visible y etiquetas, conservando el contexto de complementos. Una
condición propia de pago, inscripción cerrada o comercial no resuelta impide
acreditar la oferta aunque la portada diga que los cursos son gratuitos. Las
declaraciones contradictorias permanecen inciertas; un texto técnico o condicional
no se convierte en cierre comercial. Precios opcionales de prácticas, productos o
certificado permanecen separados del coste de formación. Los metadatos Free
identificados constituyen un apoyo, nunca una excepción para tapar otra condición
específica. El método versionado conserva el HTML y sus localizadores; no es un
intérprete universal de prosa ni realiza matrícula o compras.


## Contenido compartido y eventos en V10

La fábrica crea directamente la versión vigente V10, y la admisión exige V10: no migra ninguna entrada.

`contenidos_vigencia` comparte nodos inmutables de texto, soportes y estructura.
Cada observación/evaluación conserva sus parámetros de evento, IDs, fechas,
resultados, revisiones y huellas lógicas originales. Las referencias se verifican
por SHA y solo apuntan a nodos anteriores: no encadenan inventarios históricos.
La conversión completa y su versión se confirman en una única transacción SQLite.
Un corte revierte con el diario existente. No reevalúa, rejuvenece, elimina
consultas ni ejecuta VACUUM: las páginas libres físicas pueden seguir asignadas.

En las recepciones comunes Academy/Ciber, cada nueva consulta guarda un evento
fechado y una referencia a los metadatos estables únicos por SHA, además del
cuerpo único. El lector reconstruye el recibo original completo y comprueba su
SHA antes de interpretarlo. Un fallo conserva su causa y fechas. Los recibos
históricos íntegros siguen siendo pruebas inmutables; no se reescriben ni se
pierden sus referencias. Los metadatos de los informes y recibos futuros se
comparten igualmente dentro de la instantánea. Sus eventos conservan todos los
campos originales y permiten reconstruirlos exactamente con `leer_documento`.

Una consulta Academy cuyo cuerpo y negocio son idénticos no vuelve a insertar
atribuciones ni versiones nativas. Su observación de vigencia y recibos HTTP sí
se conservan. Repetir **la misma captura** no añade contenido, eventos ni archivos.
Una readmisión por un método distinto es una interpretación local trazable,
no otra consulta a la fuente. El crecimiento de los eventos y de los índices
actuales es lineal; no se promete tamaño constante de la historia conservada.
