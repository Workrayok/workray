# Banco de 240 personas de la hoja de ruta personal

Lo usa `pruebas/banco-hoja-240.test.ts` (con `pruebas/banco-hoja-240.ts`) para vigilar que la hoja de ruta personal de
formación no propone cursos incompatibles, cumple las reglas del plan y conserva la medición histórica por ocupación.
No acredita la utilidad para cada persona ni fija el criterio de aceptación del selector.

## Qué hay

- `personas.json`: 240 personas sintéticas, 2 por cada una de 120 ocupaciones. Cada persona tiene su ocupación (ESCO e
  ISCO-08), su situación laboral, el sector de su empresa, su provincia, cómo prefiere formarse, para qué, su nivel,
  sus horas y la posición de la tarea que quiere mejorar.
- `etiquetas.tsv`: 1.401 pares «ocupación|curso» con su etiqueta de referencia. P quiere decir que el curso le sirve,
  Pa que le sirve a medias y N que no le sirve. La columna `ronda` dice en qué ronda se etiquetó cada par.

## Procedencia

- Las personas son sintéticas. Se sortearon con semilla fija (20261021) a partir de proporciones de diseño, y la
  muestra de 240 se estratificó por gran grupo, situación, modalidad, para qué y horas. Ninguna es una persona real.
  Solo tienen valores de listas cerradas, sin nombres ni texto libre.
- La comarca no está en el banco. Se supone la de la capital de su provincia (Barcelonès, Gironès, Segrià o
  Tarragonès), y solo para quien no quiere formarse solo a distancia.
- Captura incorporada del 21/10/2026. Huellas SHA-256 de los originales:
  - `banco/personas.json` (las 960 personas): `2587bc75…74dd`;
  - `muestra-240.json`: `e50e70a7…5472`;
  - `etiquetas-temario.tsv`: `6335b8bb…d39c`;
  - `etiquetas-hoja-personal.tsv`: `e6f33e16…98d3`;
  - `etiquetas-hoja-personal-r4.tsv`: `f8f8e95d…7962`.

## Cómo se etiquetó

- Se siguió la rúbrica v2.1. Cada par lo etiquetaron dos evaluadores de IA a ciegas, y un tercero resolvió los
  desacuerdos. No fue una revisión humana. El registro de este banco no identifica las versiones de los evaluadores: no
  permite acreditar su independencia respecto al juez y al entrenamiento del ordenador.
- Ronda 2: 360 pares, con un acuerdo del 89,2 % y una kappa de 0,82.
- Ronda 3: 600 pares, con un acuerdo del 94,3 % y una kappa de 0,90. Hubo 34 desempates.
- Ronda 4: 441 pares, con un acuerdo del 95,7 % y una kappa de 0,93. Hubo 19 desempates.
- En ninguna ronda hubo un desacuerdo grave, es decir, un evaluador marcó P y el otro N.

## Cifras del 21/10/2026

Se midió con el paquete del repositorio y la bolsa de cursos de ese día. Los intervalos son del 95 % y se calcularon
remuestreando ocupaciones (2.000 veces, con semilla 20261021; función `intervalo`).

| | Antes de las reglas de acceso | Con las reglas |
|---|---|---|
| Hojas vacías | 2 | 10 |
| Cursos elegidos (media por hoja) | 732 (3,05) | 646 (2,69) |
| Incompatibles (motor y verificador) | 0 | 0 |
| Cursos con etiqueta | 100 % | 100 % |
| Le sirve (P) | 24,0 % [20,4; 28,9] | 24,8 % [20,9; 30,0] |
| P o Pa | 78,3 % [74,2; 83,6] | 77,1 % [72,7; 83,1] |
| No le sirve (N) | 21,7 % [16,4; 25,8] | 22,9 % [16,9; 27,3] |

- Las 8 hojas que se vacían con las reglas son de personas que quieren formarse solo de forma presencial y que viven
  fuera del Barcelonès. Lo único que tenían eran acciones previstas del Consorci (una en siete hojas y dos en la
  otra), que son presenciales y no publican dónde se imparten.
- Las 2 hojas que ya estaban vacías son de personas en paro que quieren formarse de forma presencial en Girona y en
  Lleida.

## Umbrales de regresión histórica

Estos umbrales conservan el resultado de aquella medición; no son criterios de calidad para entregar el selector.
Las etiquetas son «ocupación|curso», no «persona|necesidad|curso»: no distinguen dos personas del mismo oficio con
conocimientos u objetivos diferentes. El acuerdo entre evaluadores mide consistencia de la rúbrica, no utilidad real.
La cobertura del catálogo y la corrección de las hojas vacías requieren una referencia independiente adicional.

- La prueba falla si P o Pa baja del 72 % o si N pasa del 28 %. Cada umbral es el extremo de su intervalo de hoy,
  redondeado hacia fuera.
- También falla si menos del 95 % de lo elegido tiene etiqueta. En ese caso, primero hay que etiquetar los pares nuevos
  igual que aquí, y después revisar los umbrales con la nueva medición.
- Para repetir la medición, con sus intervalos: `node pruebas/banco-hoja-240.ts`.


## Alcance desde el 22/10/2026

El selector anterior se sustituirá después de cerrar la base de datos. Por decisión de
producto, su prueba histórica de precisión y cobertura de etiquetas queda **omitida de
forma explícita** en la batería. Se conservan el caso, sus aserciones, umbrales y datos;
no se rebaja el criterio ni se presenta esta omisión como una prueba aprobada. El fallo
conocido anterior era de cobertura: 622 de 656 cursos elegidos tenían etiqueta, por debajo
del 95 % exigido. La medición sigue disponible con `node pruebas/banco-hoja-240.ts`.

Las comprobaciones de acceso, incompatibilidades, carga y calendario de este banco siguen
activas mientras el selector anterior exista. La sustitución del motor llevará su propia
referencia por necesidad y persona; estas etiquetas por ocupación no la reemplazan.
