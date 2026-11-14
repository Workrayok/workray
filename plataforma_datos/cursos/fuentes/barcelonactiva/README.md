# Barcelona Activa: ocupaciones y Cibernàrium

Generado de `fuente.json`; editar el descriptor y regenerar.

Una misma fuente conserva enlaces ocupacionales por ESCO exacto y mantiene el catálogo completo de Cibernàrium por actividad y edición nativas. El canal operativo usa la API pública y el normalizador existente; matrícula anunciada no equivale a plaza ni acceso al Campus.

ID: `barcelonactiva` · tema: `cursos` · institución: Barcelona Activa · Ajuntament de Barcelona.
Lector estático: `plataforma_datos.cursos.fuentes.barcelonactiva.lector`. Casa de datos: `barcelonactiva`.

## Alcance

- ESCO exacto/id ficha, id actividad/fechas/modalidad; revisión evidencia URL/captura/SHA/localizador con identidad edición
- Fechas/estado observado y plazas publicadas si la revisión lo acredita; botón no garantiza plaza

## Recursos y condiciones de uso

- `catalogo` (archivo): Catálogo ocupacional conservado manualmente; un enlace solo si ESCO tiene una ficha inequívoca.
  Ubicación: var/actualizacion/originales/barcelonactiva/barcelonactiva-cataleg-ocupacions-2026-10-07.html. Licencia: Aviso legal restrictivo declarado en lector.py; hechos mínimos y enlaces, sin reproducción de fichas.
- `cibernarium` (familia): Cuatro JSON históricos del 07/10/2026; conservan sus hechos, fechas y revisión propia.
  Ubicación: var/actualizacion/originales/barcelonactiva/. Licencia: Aviso legal restrictivo declarado en lector.py; hechos mínimos y enlaces, sin objetivos ni temarios.
- `cibernarium-operativo` (familia): Censo API completo, normas generales y apoyos HTML estrictamente identificados; cuerpos y recibos inmutables, selección actual por edición.
  Ubicación: var/actualizacion/originales/barcelonactiva/cibernarium/. Licencia: Aviso legal restrictivo; hechos mínimos y enlaces, sin redistribuir objetivos, temarios o fichas.

La licencia del código está en `LICENSE`; no concede derechos sobre recursos externos.

## Canales utilizados

- `barcelonactiva` (local): El catálogo ocupacional y las cuatro páginas históricas permanecen fijados; el canal remoto no renueva su fecha.
  Recursos: catalogo, cibernarium. Autenticación: No configurada en el lector; no se acredita requisito de futuros servicios.
  - 1 734 fichas ocupacionales y 53 actividades en copia fijada; revisión JSON factual incorporada y ligada al original exacto; no contenido protegido
- `cibernarium-operativo` (remoto): Originales, preparados y validados en cibernarium/ dentro de Barcelona Activa. La composición conjunta conserva otras fuentes y produce una candidata, nunca una instalación automática.
  Recursos: cibernarium-operativo. Autenticación: Consulta pública sin cuenta ni claves; inscripción requiere registro previo según norma general. No se entra al Campus.
  - Recepciones seriales con transporte central, al menos dos segundos por dominio; máximo 100 páginas de 15 actividades y 20 apoyos HTML nuevos o cambiados por ciclo.
  - Estado, calendario y matrícula propios de cada edición; no se fusionan por título ni se interpreta ausencia como baja.
  - DISP0 exige descripción y señales concordantes. Respuesta identificada incierta desplaza favor previo; error técnico conserva la prueba anterior, sin rejuvenecer su fecha, hasta una respuesta identificada posterior.

## Operación actual

Política: `diaria`. Consulta red: sí.
Frecuencia declarada: Censo Cibernàrium diario; catálogo ocupacional e históricos conservan sus fechas propias. Aviso de renovación: 1 días.
Originales: `barcelonactiva`.

| Conjunto | Clase | Alcance | Operación | Intervalo de consulta (días UTC) |
| --- | --- | --- | --- | --- |
| barcelonactiva | cambiante | contenido-actual-acotado | descargar | 1 |

El intervalo de consulta no es la frecuencia de publicación ni acredita una tarea instalada.
Dependencias: catalan.
Contratos y controles: lector.py:validar, adquisicion.py:calcular, actualizacion.py:aplicar, contrato-cibernarium.md.

Retirada: Se mantienen los controles de admisión y reconstrucción del lector actual; no se declara una conciliación genérica de entidades ni se interpreta un fallo como baja.

Conservación: Se conservan las rutas, originales, procedencias y revisiones actuales en var/actualizacion; este descriptor no habilita limpieza automática ni fija nuevos plazos de retención.

## Reproducción

```sh
python -m plataforma_datos.cursos.fuentes.barcelonactiva.lector preparar
python -m plataforma_datos.cursos.fuentes.barcelonactiva.lector validar
python -m plataforma_datos.contratos.fuentes --fuente barcelonactiva --tema cursos --comprobar
```
