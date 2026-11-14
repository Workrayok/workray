# Operaciones manuales de datos

Estas operaciones trabajan con entradas y bases elegidas por quien las ejecuta. Se realizan desde la raíz del
repositorio con el entorno Python de la instalación. Preparar o importar una candidata no la activa ni la publica en
la aplicación. Las consultas y sus evidencias no prueban por sí mismas matrícula, plaza o acceso personal.

## Importar capturas

Digitalízate tiene un adaptador independiente. Sin `--base` prepara y escribe en stdout los lotes y su control; con
`--base` importa los lotes y canales completos en la base indicada, que debe ser un catálogo V10 creado con
`python -m plataforma_datos.cursos.crear_catalogo --base CANDIDATA`. La importación no
concilia ausencias ni demuestra vigencia actual.

```sh
python -m plataforma_datos.cursos.fuentes.fundae.digitalizate --captura CAPTURA [--base CANDIDATA]
```

Los corchetes indican un argumento opcional y no forman parte de la orden. También se puede llamar a
`importar_captura(base, raiz_captura)` desde el módulo. La raíz debe contener la captura y su
manifiesto admitido; los lotes se importan con sus canales temporales, sin convertir fechas distintas en una sola.

Para Cibernàrium, la operación sobre capturas existentes no consulta la red y conserva sus instantáneas en una
salida explícita. La base es de investigación, fuera de la aplicación:

```sh
python -m plataforma_datos.cursos.fuentes.barcelonactiva.robot_cibernarium \
  --desde-capturas CAPTURA --salida INSTANTANEAS --base BASE_INVESTIGACION
```

El modo `--consultar` del mismo módulo realiza consultas reales y requiere sus entradas, identidad y condiciones de
operación; no forma parte de la orden offline anterior. Véase el
[contrato del robot](../plataforma_datos/cursos/fuentes/barcelonactiva/robot_cibernarium.py).

## Conciliar un censo

Las APIs de `plataforma_datos.cursos.catalogo` reciben un `InstantaneaCatalogo` con proveedor, ámbito, identificadores,
total, integridad del censo, errores y observación. La conciliación autónoma trabaja sobre una base existente:

```python
from plataforma_datos.cursos.catalogo import conciliar_instantanea, importar_y_conciliar

resultado_censo = conciliar_instantanea(base, instantanea)
resultado_ciclo = importar_y_conciliar(base, entrada, instantanea, opciones=opciones)
```

Para un ciclo de fuente que importa datos y actualiza pertenencias se usa `importar_y_conciliar`: confirma ambos en
una misma transacción y revierte todo si falla. Las opciones y las evidencias deben corresponder a la entrada real;
no se sustituye un censo completo por un lote parcial. Las formas de `InstantaneaCatalogo` y `OpcionesCiclo` están en
el [catálogo](../plataforma_datos/cursos/catalogo.py).

## Consultar vigencia e historia

Las funciones de `plataforma_datos.cursos.registro_vigencia` leen el catálogo elegido. El límite de página es de 1 a
100. Para continuar un listado de ediciones se devuelve el cursor junto con la revisión que debe acompañar la petición
siguiente; si cambia la revisión se reinicia la lectura. Los historiales usan el cursor anterior devuelto:

```python
from plataforma_datos.cursos import registro_vigencia as vigencia

pagina = vigencia.listar_ediciones(base, limite=50)
siguiente = vigencia.listar_ediciones(
    base, limite=50, despues_de=pagina["siguiente"], revision_esperada=pagina["revision"]
)
historia_edicion = vigencia.historial_decisiones(base, edicion_id, limite=50, antes_de=cursor)
historia_unidad = vigencia.historial_unidad(base, tipo="recurso", id=programa_id, limite=50, antes_de=cursor)
```

Continuar solo cuando `pagina["siguiente"]` exista; para la primera página de historial se omite `antes_de`. Los
registros conservan decisiones y evidencias, no son una lista de ofertas publicadas. Leer una página no sustituye la
auditoría completa de integridad. Los demás tipos, cursores y límites se describen en el
[registro de vigencia](../plataforma_datos/cursos/registro_vigencia.md).

## Consultar el aprendizaje de un programa

La orden `aprendizaje` del catálogo lee el aprendizaje previsto de un programa y comprueba cada referencia contra el
registro de aprendizaje con el que se decidió. Imprime el resultado en JSON, o `null` si el programa no existe. Es una
consulta de diagnóstico: no cambia la base ni acredita oferta. Sin base, termina con código 2 y no la crea.

```sh
python -m plataforma_datos.cursos.catalogo aprendizaje --base BASE --programa PROGRAMA_ID
```

## Productores externos de IA y trabajo

`ia_nacional` (uso de la IA por las empresas fuera de la UE) y `encuestas_isco4` (exposición calculada con microdatos
de encuestas) no forman parte de la actualización automática. Se ejecutan a mano con las órdenes de «Reproducción» de
su README (`python -m plataforma_datos.ia_y_trabajo.fuentes.<fuente>.lector preparar` y `validar`). Sus conjuntos
validados, `var/actualizacion/validados/ia-nacional` y `validados/encuestas-isco4`, son entradas externas de la cadena:
la composición de datos globales los lee, pero ninguna actualización los escribe. Conservar solo esos conjuntos
permite recomponer los datos globales, pero no reconstruirlos: para eso hacen falta sus entradas operativas.

## Grupos de competencias ESCO

`python -m plataforma_datos.ocupaciones.fuentes.esco.piezas.grupos_competencias_esco --comprobar` comprueba, sin
escribir nada, que `motores/ocupaciones/src/busqueda/grupos-de-competencias.json` corresponde a la base ESCO validada y
a `datos/esco.json`. Sin `--comprobar`, la herramienta reescribe ese archivo del motor protegido: solo con
autorización y, después, banco idéntico y sello renovado. Si el paquete no tiene las competencias de la base en su
orden, se detiene sin escribir; antes hay que exportar el paquete ESCO.

## Versión de Chrome del perfil web

La fuente `versiones_navegadores` está registrada como candidata: ninguna actualización automática la descarga ni
cambia la identidad de red. Para renovar la versión de Chrome de `plataforma_datos/comun/perfil_web.py`
(`VERSION_CHROME`), una persona ejecuta, con red, `python -m plataforma_datos.comun.fuentes.versiones_navegadores.lector
descargar`, después `preparar` y `validar`, y `python -m plataforma_datos.contratos.fuentes --fuente
versiones_navegadores --tema comun --comprobar`. Con la versión estable admitida a la vista, se cambia `VERSION_CHROME`
a mano en un cambio revisado, junto con sus pruebas (`plataforma_datos/comun/pruebas/test_red_perfil.py`). Un error o
una respuesta incompleta no sustituye la última admisión.

## Formatos persistidos y versiones

| Formato | Se escribe | Se lee | Notas |
|---|---|---|---|
| Catálogo de cursos (SQLite, `PRAGMA user_version`) | V10, con `crear_catalogo` o al importar el primer lote | V10 en la actualización, la admisión y la entrega | No hay migraciones: una base de otra versión se rechaza al abrirla |
| Vigencia del catálogo (evaluaciones y observaciones) | Formato 3, con el contenido estable compartido | Formato 3 | El catálogo admitido (`cd5d230a…`) tiene sus 2.188 evaluaciones en formato 3 y todo su contenido compartido |
| Admisión del catálogo (`validacion.json`) | 1, o 2 con índices de evidencias | 1 y 2 | Lleva la huella del código que la auditó; `python -m plataforma_datos.cursos.revalidar_catalogo` la repite cuando ese código cambia |
| Evidencias del catálogo | Por trozos | Enteras o por trozos | `python -m plataforma_datos.cursos.migrar_trozos_catalogo --almacen RUTA` convierte un almacén entero |
| Índice de trabajos de mantenimiento | 2, o 3 cuando el recibo se compacta con catálogo | 1, 2 y 3 | La activación exige 2 o 3 |
| Recibo de mantenimiento | 3, con el catálogo | 1, 2 y 3 | Los recibos 1 y 2 pueden estar en el almacén remoto de trabajos |
| Instantáneas del panel | 5 | 1 a 5 | — |
| Estado de la actualización (`ejecuciones/estado.json`) | 5, con 53 módulos | 5 | Solo `python -m plataforma_datos.orquestacion.migrar_estado_actualizacion` convierte, en un paso y con respaldo, los estados sin versión (47 módulos), 2 (48), 3 y 4 (49) a 5, y amplía a 53 los estados 5 de 49 o 52 módulos. Repetirla no cambia nada. El lector admite en 5 el origen de una migración anterior y la integridad sin huella histórica |
| Registro de comprobaciones remotas | 2 | 1 y 2 | Cada actualización que no es un ensayo convierte un registro 1 antes de consultar las fuentes, con una escritura atómica; si ya es 2 o no existe, no escribe. Un registro 1 no se amplía sin convertirlo |

## Órdenes soportadas

- Actualización y paquete: `npm run datos:actualizar`, `datos:exportar`, `datos:catalogo`, `datos:estado` y
  `datos:reconstruir` (módulos de `plataforma_datos.orquestacion`).
- Catálogo de cursos: `python -m plataforma_datos.cursos.crear_catalogo --base BASE`,
  `python -m plataforma_datos.cursos.revalidar_catalogo` y `python -m plataforma_datos.cursos.catalogo` (`importar`,
  `buscar`, `resumen` y `aprendizaje`).
- Operaciones manuales: las de este documento (Digitalízate, Cibernàrium desde capturas, conciliación, consultas de
  vigencia y aprendizaje, ESCO, versión de Chrome y productores externos de IA y trabajo).
- Descriptores y README de las fuentes: `python -m plataforma_datos.contratos.fuentes --tema TEMA [--comprobar]`.

## Comprobar las operaciones

Las pruebas siguientes usan fixtures y bases temporales; no exigen capturas reales ni realizan publicaciones:

```sh
python -m unittest \
  plataforma_datos.cursos.pruebas.test_adaptador_digitalizate \
  plataforma_datos.cursos.pruebas.test_robot_cibernarium \
  plataforma_datos.cursos.pruebas.test_catalogo \
  plataforma_datos.cursos.pruebas.test_contrato_aprendizaje \
  plataforma_datos.cursos.pruebas.test_registro_vigencia \
  plataforma_datos.cursos.pruebas.test_vigencia_recurso_sin_edicion
```

La prueba de captura real de Digitalízate solo se activa cuando se proporciona expresamente su ruta. El aislamiento de
red de la verificación general y los requisitos de desarrollo se explican en el [README de pruebas](../pruebas/README.md).
