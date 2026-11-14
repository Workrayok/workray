# HP LIFE: actualización de negocio y condiciones generales

Generado de `fuente.json`; editar el descriptor y regenerar.

Productor del catálogo Cursos: recepción pública y control propios, conservación de hechos y preparación de la única SQLite compartida; la entrega final usa admisión, proyección y publicación comunes.

ID: `hp_life` · tema: `cursos` · institución: HP LIFE.
Lector estático: `plataforma_datos.cursos.fuentes.hp_life.lector`. Casa de datos: `hp_life`.

## Alcance

- Consulta secuencialmente las URLs de fichas conocidas y lee html_next, json_next y extractos históricos curso_observado. Las condiciones generales y los dos scripts de inscripción conservan sus pruebas y fechas independientes; no se rejuvenecen al consultar una ficha.
- Conserva identidad nativa, código, título, idioma declarado y body íntegro. Estado, privacidad, tipo, fechas, duración y requisitos se conservan sin inferir disponibilidad, horas, elegibilidad, producto o coste de práctica.
- Separa hash del cuerpo y de respuesta original; recibido_utc y fecha_declarada_utc no se sustituyen. HTTP desconocido solo se acepta en observados sin recepción atribuida ni original conservado.
- Las condiciones generales de FAQ no rellenan requisitos individuales o destinatarios específicos del curso. No explora lecciones protegidas ni acredita idioma íntegro del material por idioma de ficha.

## Recursos y condiciones de uso

- `fichas` (familia): Familia de URLs de curso para validar identidad nativa e idioma. Next es formato de captura observado, no una API oficial configurada.
  Ubicación: https://www.life-global.org/{idioma}/course/{id}-{slug}. Licencia: desconocida; no acreditada por este descriptor.
- `faq` (url): FAQ española leída en captura independiente para declaraciones generales de gratuidad, registro, certificación y destinatario.
  Ubicación: https://www.life-global.org/es/help. Licencia: desconocida; no acreditada por este descriptor.
- `capturas` (familia): Cuerpo y CapturaHpLife explícitos, incluidos derivados históricos con su alcance original; sin lectura de rutas locales.
  Ubicación: desconocida. Licencia: desconocida; no acreditada por este descriptor.

La licencia del código está en `LICENSE`; no concede derechos sobre recursos externos.

## Canales utilizados

- `entrada-local` (local): Parser puro de capturas históricas; el canal remoto usa la operación común declarada y conserva su propia recepción.
  Recursos: fichas, faq, capturas. Autenticación: La lectura de capturas locales no usa credenciales ni acredita una consulta nueva.
  - Integridad del cuerpo suministrado no acredita exhaustividad del sitio o autenticidad del original remoto.
  - Una fecha histórica declarada no se convierte en recepción nueva ni en vigencia actual.
  - Campos opcionales ausentes quedan desconocidos; Published/Public/SelfPaced no se promueven a oferta disponible.
- `consulta-publica` (remoto): Operación declarada en el ciclo común, con salud y recibo por fuente; la extracción conserva campos y desconocidos propios.
  Recursos: fichas. Autenticación: Ninguna. Sin cuentas, cookies, claves, login, CAPTCHA o bypass.
  - Transporte e identidad comunes; serie y al menos dos segundos por dominio.
  - Identidades nativas conocidas, sin convertir HTTP200 o mera presencia en acceso confirmado.

## Operación actual

Política: `diaria`. Consulta red: sí.
Frecuencia declarada: Consulta de identidades conocidas cada día; no declara publicación mensual ni renueva pruebas históricas. Aviso de renovación: 1 días.
Originales: `hp_life`.

| Conjunto | Clase | Alcance | Operación | Intervalo de consulta (días UTC) |
| --- | --- | --- | --- | --- |
| hp_life | cambiante | contenido-actual-acotado | descargar | 1 |

El intervalo de consulta no es la frecuencia de publicación ni acredita una tarea instalada.
Dependencias: ninguna declarada.
Contratos y controles: lector.py:CapturaHpLife, lector.py:extraer_ficha, lector.py:extraer_condiciones_generales, contrato-lectura.md, plataforma_datos/cursos/pruebas/test_lectura_hp_life.py, plataforma_datos/cursos/operacion_fuente.py, plataforma_datos/cursos/componer_catalogo.py.

Retirada: Un error de transporte no da de baja ni renueva la última comprobación. Solo una respuesta identificada contraria participa como hecho nuevo; una ausencia sin censo acreditado no borra entidades ni historia.

Conservación: Cuerpos deduplicados por SHA y recibos inmutables por consulta. Fechas de recepción, revisión e ingestión separadas. La composición final conserva la instantánea de una fuente fallida y promueve conjuntamente SQLite, recurso y referencia; sin limpieza automática.

## Reproducción

```sh
python -m plataforma_datos.cursos.fuentes.hp_life.lector preparar
python -m plataforma_datos.cursos.fuentes.hp_life.lector validar
python -m plataforma_datos.contratos.fuentes --fuente hp_life --tema cursos --comprobar
```
