# FUNDAE: índices públicos y ediciones conservadas

Generado de `fuente.json`; editar el descriptor y regenerar.

Los índices públicos de Digitalízate y formación subvencionada registran presencia de programas; las ediciones previamente comprobadas conservan sus hechos y fechas en un canal separado. La presencia no acredita acceso individual.

ID: `fundae` · tema: `cursos` · institución: FUNDAE · Fundación Estatal para la Formación en el Empleo.
Lector estático: `plataforma_datos.cursos.fuentes.fundae.lector`. Casa de datos: `fundae`.

## Alcance

- Difusión por especialidad/centro/colectivos, procedencia SHA/fecha; contactos nunca exportados
- Preinscripción publicada no garantiza plaza; inicio de clases no publicado en este conjunto

## Recursos y condiciones de uso

- `respuestas` (familia): Tres respuestas API de cada una de las 24 ediciones fijadas el 21/10/2026; nunca se exportan contactos.
  Ubicación: var/actualizacion/originales/fundae/. Licencia: desconocida; no acreditada por este descriptor.
- `buscador` (url): Referencia pública de oferta; no es un permiso para activar la descarga de la API.
  Ubicación: https://experienciafundae.es/formacion-subvencionada. Licencia: desconocida; no acreditada por este descriptor.
- `catalogos` (familia): Tres índices públicos: espacio, Digitalízate y formación subvencionada. Se conservan hechos de presencia, sin reproducir contactos ni acreditar convocatorias.
  Ubicación: https://agora.fundae.es/Buscador/. Licencia: desconocida; no acreditada por este descriptor.

La licencia del código está en `LICENSE`; no concede derechos sobre recursos externos.

## Canales utilizados

- `fundae` (local): Las 24 ediciones conservadas no se actualizan ni rejuvenecen con la lectura de índices.
  Recursos: respuestas, buscador. Autenticación: Buscador sin registro según lector; productor local no autentica; requisitos/cuotas API no acreditados.
  - Tres respuestas conservadas por edición; no se deduce disponibilidad actual de sus fechas históricas.
- `catalogos-publicos` (remoto): Originales, preparados y admisión bajo catalogos/ dentro de la misma casa FUNDAE; un fallo conserva la versión admitida y sus fechas.
  Recursos: catalogos. Autenticación: Sin cuenta, cookies ni claves.
  - Consultas secuenciales mediante transporte central, al menos dos segundos por dominio.
  - Ausencia sin censo acreditado no implica baja; una presencia no acredita acceso, matrícula ni gratuidad individual.

## Operación actual

Política: `diaria`. Consulta red: sí.
Frecuencia declarada: Consulta diaria de índices públicos; las ediciones conservadas mantienen su fecha original y requieren comprobación individual. Aviso de renovación: 1 días.
Originales: `fundae`.

| Conjunto | Clase | Alcance | Operación | Intervalo de consulta (días UTC) |
| --- | --- | --- | --- | --- |
| fundae | cambiante | contenido-actual-acotado | descargar | 1 |

El intervalo de consulta no es la frecuencia de publicación ni acredita una tarea instalada.
Dependencias: ninguna declarada.
Contratos y controles: lector.py:validar, adquisicion.py:calcular, contrato-catalogos.md.

Retirada: Se mantienen los controles de admisión y reconstrucción del lector actual; no se declara una conciliación genérica de entidades ni se interpreta un fallo como baja.

Conservación: Se conservan las rutas, originales, procedencias y revisiones actuales en var/actualizacion; este descriptor no habilita limpieza automática ni fija nuevos plazos de retención.

## Reproducción

```sh
python -m plataforma_datos.cursos.fuentes.fundae.lector preparar
python -m plataforma_datos.cursos.fuentes.fundae.lector validar
python -m plataforma_datos.contratos.fuentes --fuente fundae --tema cursos --comprobar
```
