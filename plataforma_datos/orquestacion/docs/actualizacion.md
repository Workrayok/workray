# Actualización por módulos

## Actualización por módulos

`actualizar.py` coordina las fuentes con `modulos.py` (dependencias) y
`piezas_de_la_actualizacion.py` (políticas y comparación). Requiere macOS o Linux, Python y Node
con las dependencias del producto instaladas, y las entradas operativas de cada fuente.
No es una instalación inicial ni una orden de despliegue: actualiza una copia operativa ya preparada.

```sh
npm run datos:actualizar -- --ensayo
npm run datos:actualizar
npm run datos:actualizar -- --pendientes
npm run datos:estado
```

La primera orden ensaya sin sustituir las fuentes ni los datos y recursos web vigentes; sí crea informes y estado.
La segunda intenta todos los módulos. La tercera parte de los reintentos vencidos: si cambia una
publicación, recompone también sus consumidores con los originales conservados, sin descargarlos,
y comprueba el paquete final. Solo el registro de comprobaciones remotas permite descargar: una fuente
se consulta cuando vence su reintento remoto; un módulo que solo falló en local (una orden rechazada o
una recomposición en rojo) se reintenta sin descarga y la fuente sigue con su cadencia. El ensayo conserva su selección
inicial porque no publica cambios.
El estado muestra fechas, plazos, revisión pendiente de las fichas y última ejecución; necesita las fichas
preparadas de formación abierta. No consulta la red ni escribe datos.

Las políticas evitan admitir silenciosamente una edición incompatible:

| Política | Tratamiento |
| --- | --- |
| Diaria / Mensual | Descarga y admite una captura nueva solo tras superar preparación y validación; el descriptor fija la cadencia. |
| Edición | Descarga, pero un cambio de original requiere revisión y aceptación explícita. |
| Fija | Conserva la edición declarada y comprueba sus originales. |
| Manual | Comprueba la entrada aportada por una persona e informa de su antigüedad. |
| Redactada | Prepara o valida el contenido propio; no genera texto con IA durante la actualización. |

Las políticas renovables no instalan tareas periódicas: permiten admitir capturas compatibles
mediante la misma validación. En la fuente Formación, esta operación renueva solo la oferta del SOC. Los catálogos
EURES, SEPE,
especialidades del SOC y DigComp conservan sus ediciones manuales y requieren revisión propia.
Su fila de seguimiento manual usa la fecha más antigua de esos originales y del SEPE; consultar
la oferta SOC no rejuvenece esa fecha. Si falta evidencia de alguno, la fecha queda desconocida.
Una descarga o una reconstrucción correcta no acredita por sí sola la vigencia de todas las fuentes.

El coordinador trabaja en serie, con una pausa de 5 segundos antes de cada fuente que descarga de
la red, incluida la primera. Una descarga fallida se reintenta una vez tras 60 segundos.
Las órdenes tienen un límite de 45 minutos; `procesos.py` cierra el grupo de procesos que ha creado
al terminar o agotar el plazo. Cada fuente puede aplicar además sus propios límites y pausas.
No se terminan procesos ajenos por su nombre. Las órdenes reciben un entorno explícito que excluye
claves de IA, selección de perfiles y programas de aviso.

`--area "ruta externa/nueva"` permite elegir una carpeta que todavía no exista y no se solape con
el producto. La copia excluye secretos, perfiles, registro local, Git, cachés y estado de ejecuciones;
reutiliza mediante enlaces las dependencias instaladas. Los demás archivos deben ser propios, sin
enlaces simbólicos. `--conservar-area` retiene el ensayo. `--sin-descargar FUENTE` utiliza esta vez
la captura existente de esa fuente; puede repetirse. `--pausa SEGUNDOS` admite una duración finita
no negativa. El transporte mantiene además un mínimo de dos segundos entre consultas al mismo host.

Un cerrojo impide dos actualizaciones simultáneas. `sustitucion.py` comprueba las copias y usa
un diario por módulo para recuperar una sustitución interrumpida. Esto permite recuperación tras
un corte de proceso; no ofrece una transacción indivisible entre todas las carpetas para lectores
simultáneos ni una garantía ante avería física del almacenamiento. Ejecutar fuera del árbol que
sirve tráfico y sin otros escritores. Un fallo de recuperación conserva los respaldos y exige
intervención antes de continuar. Si falla el exportador, el área se conserva para revisar su respaldo.

Cada módulo admite sus carpetas operativas completas o conserva la versión anterior. Los módulos
siguientes leen únicamente versiones admitidas; una dependencia modificada obliga a revalidar las
versiones conservadas que la usan. Las carpetas nuevas o desaparecidas requieren revisión explícita.
El módulo final exporta el paquete e incorpora el global admitido, contrastándolo de nuevo con sus
veinte agregados. Construye los datos globales de la web, el informe de ejemplo y el paquete publicado.
Después ejecuta `npm run verificar` y `npm run web:preparar`: este último construye la web local (mapas,
catálogos, el motor empaquetado y su manifiesto) y coteja los artefactos construidos, no solo sus fuentes;
la web construida no forma parte de la entrega.
Con todas las comprobaciones correctas, sustituye `datos/` y `web/` con un único
diario recuperable. `src/plataforma/mapa-de-modulos.ts` no se promueve: es una plantilla neutra que no cambia. No firma
ni despliega la entrega.
La construcción local requiere `web/firmas/` sin firmas anteriores; no las elimina automáticamente.
Se detiene la sustitución si desaparece un archivo declarado, pierde más del 20 % de entradas o cambia
una entrada fijada o vinculada a vectores que deban regenerarse. No se ajustan cifras para superar los controles.
La oferta SOC admite una excepción delimitada: pueden cambiar los cursos, la fecha de su copia y sus
dos contadores de cobertura si ambos documentos cumplen el contrato conocido y conservan íntegros
los catálogos, las correspondencias, las citas y su orden. Una pérdida superior al 20 % de cursos
también detiene la sustitución, aunque el catálogo de especialidades tenga más entradas.

| Código de salida | Resultado |
| --- | --- |
| `0` | Verde: los módulos ejecutados se admitieron o no cambiaron; un ensayo lo indica. |
| `3` | Ámbar: al menos un módulo conserva su última versión admitida. |
| `1` | Rojo: no se puede continuar con coherencia o el cerrojo está ocupado. |
| `2` | Argumentos de la orden incorrectos. |

`estado_de_la_actualizacion.py` y `informe_de_la_actualizacion.py` escriben estado e informes
Markdown/JSON en `var/actualizacion/ejecuciones/`. Los módulos en ámbar se reintentan tras 1, 2, 4 y,
a partir del cuarto fallo consecutivo, 8 días. `--pendientes` debe invocarse desde el planificador
elegido por la entidad: el programa no instala tareas periódicas por sí mismo. Un estado defectuoso
se diagnostica, sin convertirlo silenciosamente en una ejecución correcta.
El informe conserva el final de la salida de cada paso fallido, también el de la composición, en el
Markdown y en el JSON (`diagnostico`). Sale saneado: de una ruta queda su nombre final y se ocultan
credenciales, correos y la identidad del equipo. Se acota a 8 KiB por paso y 32 KiB en total; un fallo
que ya no cabe consta sin detalle, pero consta.

Los avisos quedan en `avisos.log`. Opcionalmente, `FARO_AVISO` señala un ejecutable del administrador,
invocado sin shell y con el mensaje como único argumento; sus errores también se registran.
El programa de aviso es configuración de mantenimiento y no se propaga a las órdenes de las fuentes.

### Consultas periódicas contra las fuentes

`--programada` selecciona consultas oficiales vencidas; `--buscar-actualizaciones` permite comprobarlas
a demanda con el mismo motor. `planificacion_de_comprobaciones.py` distingue conjuntos y cadencias;
`ejecucion_observada.py` y `plataforma_datos/comun/observacion_remota.py` registran las lecturas HTTP completas de cada
intento. `seguimiento_de_comprobaciones.py` las vincula a la admisión del módulo y
`comprobaciones_remotas.py` conserva el estado privado y las interrupciones.

Cada conjunto declara su intervalo en `fuente.json`; los canales recurrentes de cursos
usan un intervalo diario. Las demás consultas respetan la cadencia de su descriptor. Una reconstrucción local no renueva
la consulta remota. Consultar una edición conocida
no descubre su sucesora, y una consulta parcial no significa «Todo actualizado». Las órdenes no instalan
tareas periódicas ni activan versiones; su alcance y recuperación se describen en
[Comprobaciones periódicas](../../../docs/comprobaciones-periodicas.md).

### Candidato para un ejecutor de mantenimiento

`candidato.py` ofrece tres acciones cerradas: `actualizar-datos`, `reintentar-pendientes` y
`comprobar-programada`. La última selecciona las consultas vencidas y se utiliza desde el programador
interno del alojamiento; no es una acción libre del navegador.
Trabaja sobre una instalación privada completa, con dependencias y entradas operativas presentes,
reservada para esa ejecución y que no sirve tráfico. La ruta es configuración del ejecutor;
no se acepta una ruta ni una orden enviada desde el navegador.

```sh
.venv/bin/python -m plataforma_datos.orquestacion.candidato actualizar-datos "/ruta/instalacion candidata" \
  --recibo "/ruta/recibos/intento.json"
```

El recibo debe estar fuera del candidato y no existir todavía. Describe el resultado y el estado
de fuentes y módulos, sin rutas, mensajes internos ni registros libres. Un candidato validado
incluye la identidad del paquete obtenida del mismo lector que utiliza Faro y un cotejo de
sus artefactos. Un resultado ámbar conserva su diagnóstico y se rechaza para la activación;
un reintento sin pendientes o una comprobación programada sin selección no ejecutan la cadena ni
declaran un nuevo paquete. Los recibos nuevos usan la versión 2; los anteriores siguen siendo legibles
y se reenvían sin convertirlos ni cambiar sus bytes.

El recibo no acredita que una versión esté activa. Este componente no firma, no despliega ni
cambia el servicio que recibe tráfico. El ejecutor que lo integra debe conservar el estado
operativo coherente, autenticar el resultado y comprobar por separado la activación.

### Traslado de una generación operativa

`generacion_operativa.py` reúne el paquete vigente de `datos/` y las entradas que necesita la cadena
periódica en `var/actualizacion/`. Incluye originales declarados con su procedencia, preparados,
conjuntos admitidos, revisiones e historial funcional del Consorci. Conserva el estado de ejecución
y el registro privado de comprobaciones si existen; una instalación sin intentos mantiene esa ausencia,
sin fabricar un resultado correcto. Un registro presente defectuoso impide trasladar la generación.

La exportación toma el cerrojo de actualización y exige que no haya sustituciones pendientes de
recuperación. Escribe en un directorio nuevo `manifiesto.json` y `contenido/`. El manifiesto vincula
la revisión de código, el inventario exacto y las huellas SHA-256. La restauración exige tanto esa
revisión como la huella del manifiesto obtenidas de configuración privada confiable, comprueba
todos los archivos y solo admite un destino nuevo. No mezcla ni sobrescribe una instalación.

```sh
.venv/bin/python -m plataforma_datos.orquestacion.generacion_operativa exportar "/ruta/instalacion" \
  --destino "/ruta/generacion nueva" --revision-codigo <commit completo>
.venv/bin/python -m plataforma_datos.orquestacion.generacion_operativa restaurar "/ruta/generacion nueva" \
  --destino "/ruta/datos restaurados" --revision-codigo <commit completo> \
  --sha256-manifiesto <huella del recibo de exportacion>
```

El destino restaurado contiene `datos/` y `var/`, sin código ni dependencias. El ejecutor debe
incorporar ambos árboles en su copia privada del código correspondiente antes de construir el
candidato; no basta con restaurar `var/` sobre un paquete antiguo. La herramienta no descarga,
firma, publica ni activa datos, y una huella no sustituye la autenticación del almacén de origen.

Quedan fuera secretos, informes y registros libres de ejecución y microdatos no redistribuibles. También quedan
fuera los originales cartográficos del globo: sus recursos publicados pertenecen al código y
la cadena periódica no los reconstruye. La [entrega completa](../../../docs/construccion-web.md#datos-globales-y-globo)
conserva esos originales para la reconstrucción cartográfica explícita. Esta generación de datos
no sustituye al paquete completo de transferencia de la aplicación.

#### Generación exportada con otra revisión del código

Una generación solo se verifica y se restaura con el código de la revisión que la exportó (`revisionCodigo` en su
recibo y en su manifiesto), porque la admisión del catálogo de cursos firma el código que la auditó. La
[guía de portabilidad](../../../docs/portabilidad.md#generación-exportada-con-otra-revisión-del-código) explica cómo
pasar una generación a una revisión nueva sin relajar esa admisión.

### Módulos de actualización

`modulos.py` declara el orden y las dependencias comprobadas. La tabla se contrasta en las pruebas.
Además requiere las revisiones, la captura SEPE de formación y los conjuntos admitidos de
`ia-nacional` y `encuestas-isco4`, que se preparan por sus órdenes específicas.

<!-- tabla de módulos: comprobada contra modulos.py -->
| Módulo | Entradas de otros módulos |
| --- | --- |
| `esco` | — |
| `oit` | — |
| `clasificaciones` | `oit` |
| `cambra` | `clasificaciones` |
| `hechos_informe` | — |
| `cataluna` | `clasificaciones`, `cambra` |
| `ocupados` | `clasificaciones`, `cambra`, `cataluna` |
| `censo` | `clasificaciones`, `cataluna`, `ocupados` |
| `tich` | `clasificaciones` |
| `salarios` | `clasificaciones` |
| `formacion` | `esco` |
| `consorci` | `formacion` |
| `agencia` | — |
| `acreditacion` | `esco`, `clasificaciones`, `cataluna`, `formacion`, `agencia` |
| `citilab` | — |
| `abierta` | — |
| `lecturas` | — |
| `enlaces_lecturas` | `lecturas` |
| `derechos` | — |
| `textos` | `oit` |
| `idescat` | `clasificaciones` |
| `catalan` | `esco`, `oit`, `clasificaciones`, `textos`, `idescat` |
| `nombres` | `esco`, `oit`, `cataluna`, `formacion`, `textos`, `idescat`, `catalan` |
| `sectores` | `clasificaciones`, `cataluna` |
| `empresas` | `sectores` |
| `observatori` | `clasificaciones`, `cataluna` |
| `necesidades` | `clasificaciones` |
| `perfiles` | `esco`, `clasificaciones`, `cataluna`, `formacion`, `agencia`, `acreditacion` |
| `certificados2016` | `esco`, `clasificaciones`, `cataluna`, `formacion`, `agencia`, `acreditacion`, `perfiles` |
| `actic` | — |
| `barcelonactiva` | `catalan` |
| `fundae` | — |
| `memoria` | — |
| `hp_life` | — |
| `cibervoluntarios` | — |
| `claude_academy` | — |
| `territorios` | — |
| `mundo_eurostat` | `tich`, `empresas` |
| `ilostat` | `territorios`, `mundo_eurostat` |
| `tic_llars` | `tich` |
| `clima_empresarial` | — |
| `ue_eurostat` | — |
| `decada_digital` | — |
| `eurobarometro` | — |
| `ceo_panel` | — |
| `ia_nacional_isl` | — |
| `ia_nacional_gbr` | — |
| `ia_nacional_bra` | — |
| `ia_nacional_che` | — |
| `ia_nacional_isr` | — |
| `ia_nacional_kor` | — |
| `datos_globales` | `clasificaciones`, `idescat`, `empresas`, `territorios`, `mundo_eurostat`, `ilostat`, `tic_llars`, `clima_empresarial`, `ue_eurostat`, `decada_digital`, `eurobarometro`, `ceo_panel`, `ia_nacional_isl`, `ia_nacional_gbr`, `ia_nacional_bra`, `ia_nacional_che`, `ia_nacional_isr`, `ia_nacional_kor` |
| `paquete` | Todos los módulos y las entradas externas admitidas. |

Para reconstruir desde capturas locales, `npm run datos:reconstruir` ejecuta preparación y validación
en orden y exporta al final; `--sin-paquete` omite la exportación. `--descargar` añade las descargas.
Esta orden escribe directamente las etapas operativas: usarla en una copia aislada, sin otros
escritores. Para actualizar una instalación existente con recuperación y versiones conservadas,
utilizar `datos:actualizar`.

La sustitución del paquete del motor no despliega la web, no firma sus recursos ni publica por sí
sola el agregado global. La preparación de esos recursos y su verificación pertenecen al proceso de
publicación de una versión completa; no se debe servir una mezcla de recursos de versiones distintas.

