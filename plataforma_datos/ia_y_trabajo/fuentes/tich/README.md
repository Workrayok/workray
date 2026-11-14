# INE: Encuesta sobre equipamiento y uso de TIC en los hogares

Generado de `fuente.json`; editar el descriptor y regenerar.

Uso declarado de la IA generativa en el trabajo por grupo de ocupación: microdatos de la TIC-H 2025 del INE.

ID: `tich` · tema: `ia_y_trabajo` · institución: Instituto Nacional de Estadística (INE).
Lector estático: `plataforma_datos.ia_y_trabajo.fuentes.tich.lector`. Casa de datos: `tich`.

## Alcance

- La Encuesta sobre Equipamiento y Uso de TIC en los Hogares (TIC-H) 2025 preguntó por primera vez si la persona había usado alguna herramienta de IA generativa en los tres meses anteriores y para qué. El INE publica el uso por trabajo solo en tres grupos (ocupaciones manuales, no manuales y TIC, tabla 76444); sus microdatos públicos traen la ocupación a 2 cifras de la ISCO-08 (`OCUPACION`), con la que aquí se calcula para cada grupo:
- - el porcentaje ponderado (factor `FACTOR_P`) de personas ocupadas que usaron IA generativa por motivos de trabajo; - su intervalo del 95 %: el de Korn–Graubard (proporcion_de_encuesta), Clopper–Pearson con el tamaño efectivo de Kish, n_ef = (Σw)² / Σw², ajustado por los grados de libertad del diseño (secciones menos estratos). Recoge la pérdida de precisión de los pesos, no la de los conglomerados: el contraste con los errores que publica el INE la mide.
- Solo se da un grupo con 100 personas encuestadas o más (`MIN_MUESTRA`) y que pase la regla de publicación de proporciones del NCHS (proporcion_de_encuesta.regla_nchs); si no, su gran grupo, si pasa. Cataluña se da aparte en lo que su muestra permite (manuales, no manuales y grandes grupos de 100 o más). Cada grupo lleva su clase, manual o no manual (`clase_por_isco2`): con ella el informe da, de quienes no la usan, cuántos no saben cómo, con la cifra de Cataluña del Idescat (`tic_llars`), que exportar_paquete añade al paquete.
- El paso desde la CNO-11 sale de la correspondencia oficial del INE que Faro ya tiene (clasificaciones), pero la TIC-H no llega a la ISCO-08 por ese camino: el entrevistador anota la ocupación directamente a 2 cifras con la lista del anexo II de la metodología (pregunta 73a). Donde los dos caminos llevan a las mismas personas a grupos distintos, el paso no usa el grupo de 2 cifras: los grandes grupos 1 y 4 se dan enteros, y el 25 y el 35 forman un bloque (`GRANDES_GRUPOS_ENTEROS`, `BLOQUES`).
- Controles con alarma: los microdatos reproducen las cifras publicadas de la tabla 76444 (población de cada grupo y 7,7 %, 33,7 % y 73,0 % de uso por trabajo); y la regla de los bloques se comprueba sola con la EPA en la ISCO-08 a 2 cifras (Eurostat `lfsa_egai2d`): con otro año de la TIC-H, un grupo que la entrevista reparta de otra forma que la correspondencia detiene la validación. Python estándar.

## Recursos y condiciones de uso

- `recurso-01` (url): INE, TIC-H 2025: microdatos (fichero del cuestionario y de miembros)
  Ubicación: https://www.ine.es/ftp/microdatos/tich/datos_2025.zip. Licencia: Creative Commons Reconocimiento 4.0 (CC BY 4.0), según el aviso legal del INE (https://www.ine.es/dyngs/AYU/index.htm?cid=125): citar la fuente («Elaboración propia con datos extraídos del sitio web del INE: www.ine.es»), mencionar la fecha de la última actualización y no sugerir que el INE participa, patrocina o apoya la reutilización.
- `recurso-02` (url): INE, TIC-H 2025, tabla 76444: uso de IA generativa por características socioeconómicas
  Ubicación: https://www.ine.es/jaxi/files/tpx/es/csv_bdsc/76444.csv. Licencia: Creative Commons Reconocimiento 4.0 (CC BY 4.0), según el aviso legal del INE (https://www.ine.es/dyngs/AYU/index.htm?cid=125): citar la fuente («Elaboración propia con datos extraídos del sitio web del INE: www.ine.es»), mencionar la fecha de la última actualización y no sugerir que el INE participa, patrocina o apoya la reutilización.
- `recurso-03` (url): INE, TIC-H 2025, tabla 76849: errores estándar relativos de la utilización de TIC y del teletrabajo de las personas de 16 a 74 años, por comunidad autónoma; contraste del intervalo, no se publica
  Ubicación: https://www.ine.es/jaxi/files/tpx/es/csv_bdsc/76849.csv. Licencia: Creative Commons Reconocimiento 4.0 (CC BY 4.0), según el aviso legal del INE (https://www.ine.es/dyngs/AYU/index.htm?cid=125): citar la fuente («Elaboración propia con datos extraídos del sitio web del INE: www.ine.es»), mencionar la fecha de la última actualización y no sugerir que el INE participa, patrocina o apoya la reutilización.
- `recurso-04` (url): Eurostat, EPA 2025 (lfsa_egai2d): personas ocupadas de 15 a 74 años en España por grupo ISCO-08 de 2 cifras, en miles; control del paso desde la CNO-11, no se publica
  Ubicación: https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/lfsa_egai2d?format=JSON&lang=EN&geo=ES&time=2025&age=Y15-74&sex=T&unit=THS_PER. Licencia: Aviso de copyright de Eurostat (https://ec.europa.eu/eurostat/help/copyright-notice, consultado el 06/10/2026), que aplica la Decisión 2011/833/UE de la Comisión: reutilización autorizada, también comercial, citando la fuente; una versión filtrada se cita con el enlace del conjunto y la fecha de consulta.
- `recurso-05` (url): INEbase: catálogo de resultados y microdatos de la operación TIC-H
  Ubicación: https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176741&menu=resultados&idp=1254735976608. Licencia: Creative Commons Reconocimiento 4.0 (CC BY 4.0), según el aviso legal del INE (https://www.ine.es/dyngs/AYU/index.htm?cid=125): citar la fuente («Elaboración propia con datos extraídos del sitio web del INE: www.ine.es»), mencionar la fecha de la última actualización y no sugerir que el INE participa, patrocina o apoya la reutilización.

La licencia del código está en `LICENSE`; no concede derechos sobre recursos externos.

## Canales utilizados

- `consulta` (remoto): Descubre la edición en INEbase y lee microdatos y tablas de la edición revisada, con contraste Eurostat. La selección de edición y su semántica se validan; no es una API general de ofertas o personas.
  Recursos: recurso-01, recurso-02, recurso-03, recurso-04, recurso-05. Autenticación: El lector no configura credenciales de autenticación para estos recursos públicos; no acredita acceso a otros servicios.
  - Cuotas y límites oficiales de servicio no acreditados por este descriptor; rigen los límites de transporte y validación del lector.
  - Este descriptor no acredita la disponibilidad remota actual; una URL conservada no acredita consulta satisfactoria ni una tarea instalada.

## Operación actual

Política: `edición`. Consulta red: sí.
Frecuencia declarada: anual (TIC-H del INE). Aviso de renovación: no definido días.
Originales: `tich`.

| Conjunto | Clase | Alcance | Operación | Intervalo de consulta (días UTC) |
| --- | --- | --- | --- | --- |
| tich | cambiante | descubre-edicion | descargar | 7 |

El intervalo de consulta no es la frecuencia de publicación ni acredita una tarea instalada.
Dependencias: clasificaciones.
Contratos y controles: lector.py:preparar, lector.py:validar, plataforma_datos/orquestacion/admision.py:exigir_admitido.

Retirada: Se conserva la admisión del conjunto y sus guardas actuales. Un fallo o una ausencia de captura no se convierte en retirada de entidades ni en disponibilidad confirmada.

Conservación: Originales, procedencias, preparados y validaciones conservan sus casas actuales en var/actualizacion. Esta ficha no habilita limpieza automática ni cambia fechas históricas, periodos, licencias o retención.

## Reproducción

```sh
python -m plataforma_datos.ia_y_trabajo.fuentes.tich.lector preparar
python -m plataforma_datos.ia_y_trabajo.fuentes.tich.lector validar
python -m plataforma_datos.contratos.fuentes --fuente tich --tema ia_y_trabajo --comprobar
```
