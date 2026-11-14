# Selección de formación

Este módulo construye un camino de aprendizaje desde una entrega pública de Cursos y su compañero de
aprendizaje acreditado. Se ejecuta en el dispositivo, sin inferencia externa, consultas a proveedores ni
acceso al almacén privado. Su entrada en el recorrido es
[`formacion-acreditada.ts`](../plataforma/navegador/formacion-acreditada.ts).

## Autoridad de las entradas

El [lector del catálogo](../catalogo-cursos/README.md) comprueba las ofertas y conserva sus fechas. El compañero
aporta resultados previstos, requisitos publicados, evidencias y la revisión de las relaciones pedagógicas.
[`contenido_aprendizaje.py`](../../plataforma_datos/cursos/contenido_aprendizaje.py) obtiene el temario de la
recepción actual admitida; [`aprendizaje_entrega.py`](../../plataforma_datos/cursos/aprendizaje_entrega.py)
contrasta cada afirmación con el bloque completo y su contexto. Un texto antiguo que todavía figure entre las
evidencias no sustituye al contenido actual.

`cargarCompanero` exige ruta, tamaño y huella fijados por la publicación. `leerCompanero` comprueba el contrato,
las referencias al catálogo y al registro de competencias, los identificadores y la coherencia de la revisión.
No acepta que la persona elija una URL de aprendizaje. Una entrada ilegible o de otra entrega produce un error;
no se presenta como un catálogo vacío ni se sustituye por una selección anterior.

## Camino y condiciones

`seleccionarFormacion` recibe etapa, idiomas, modalidad, aceptación del registro, requisitos confirmados y
exclusiones, junto con el reloj de la plataforma. Solo considera ofertas vigentes con formación gratuita e idioma
acreditados. La lectura de una muestra no equivale a un idioma declarado. Los requisitos se confirman mediante
identificadores compuestos por programa y afirmación; cumplir el requisito de un curso no confirma el de otro.

Las etapas son objetivos propios del recorrido, no niveles oficiales ni una medición del dominio de la persona:

| Etapa | Objetivos del camino |
| --- | --- |
| Inicial | Realizar una tarea sencilla con IA, proteger los datos personales y contrastar el resultado. |
| Intermedia | Aplicar IA a una tarea real, mejorar las instrucciones y comprobar con criterios explícitos. |
| Avanzada | Diseñar un procedimiento verificable, documentar fuentes y límites y resolver un caso complejo mediante verificación rigurosa o automatización supervisada. |

Los caminos y su orden proceden de la revisión declarada en
[`aprendizaje-revisado.json`](../../config/formacion/aprendizaje-revisado.json). El selector no deduce
aprendizaje del título ni crea equivalencias entre escalas. Elige el primer camino completo admisible; si no
existe, puede mostrar uno parcial con sus objetivos todavía sin cubrir. Añade como máximo tres complementarios
con una aportación acreditada a la etapa, sin rellenar cupos.

Un camino completo significa que sus recursos elegibles cubren los objetivos declarados; no acredita que la
persona haya cursado la formación ni adquirido la competencia. Un requisito no publicado sigue siendo una
ausencia de información, no una declaración de acceso universal. El resultado conserva motivos de descarte,
requisitos por confirmar y recursos ausentes. La presentación traduce esos estados al castellano y al catalán;
no los convierte en disponibilidad o cobertura supuestas.

## Comprobación y mantenimiento

Las pruebas de [selección](../../pruebas/formacion/seleccion-formacion.test.ts),
[frontera](../../pruebas/formacion/seleccion-formacion-frontera.test.ts) y
[aprendizaje](../../pruebas/formacion/aprendizaje.test.ts) comprueban vigencia, idioma, condiciones, abstención y coherencia
entre las dos entregas. Las [pruebas del productor](../../plataforma_datos/cursos/pruebas/test_aprendizaje_entrega.py)
comprueban cambios de temario, contexto, requisitos y conservación de las fechas de recepción.

Ampliar la oferta requiere revisar evidencias del curso y declarar qué objetivos respalda; no exige añadir
excepciones por proveedor al selector. La ausencia de oferta suficiente es un resultado explícito del contrato.
