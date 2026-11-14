# Presupuesto de rendimiento

> Las cifras siguientes son mediciones históricas de una versión anterior que incluía demostración. No acreditan el rendimiento de la aplicación actual sin ella.

Este documento recoge el presupuesto de rendimiento de la web medido en el commit 0398a1b8 el 02/11/2026 y explica
cómo se comprueba. Las órdenes y el detalle de cada ensayo están en las
[comprobaciones de navegador](../pruebas/navegadores/README.md).

## Qué se mide

El ensayo `pruebas/navegadores/presupuesto-rendimiento.mjs` mide cada escenario (portada, acceso, inicio, recorrido
real, recorrido de demostración e informe) en una primera visita con perfil limpio. La matriz medida tiene cuatro
condiciones: escritorio sin limitar, segunda visita en escritorio, móvil con 4G lenta y móvil con 3G. Las tres
primeras se midieron en Chromium, Firefox y WebKit, y la de 3G solo en Chromium. Cada medición se repitió tres veces.

De cada escenario se anotan los tiempos de cuatro hitos: la interfaz usable, el primer análisis completo en los
recorridos, la copia web lista y la copia completa lista en el dispositivo. También se anotan los megabytes servidos
por el servidor del ensayo, con su compresión.

## JavaScript por escenario

`pruebas/navegadores/descargas-js.mjs` cuenta en el servidor los JavaScript que descarga cada escenario en una primera
visita con perfil limpio, en direcciones distintas y en peticiones totales. La prueba falla si alguna de las dos
cifras supera el presupuesto de su escenario, que está en `pruebas/navegadores/presupuesto-descargas.mjs`. Ese
presupuesto es lo medido en 0398a1b8, el máximo de los tres motores:

| Escenario | Direcciones | Peticiones |
| --- | ---: | ---: |
| Portada | 0 | 0 |
| Acceso | 0 | 0 |
| Inicio | 70 | 82 |
| Recorrido real | 70 | 99 |
| Recorrido de demostración | 80 | 92 |
| Informe | 70 | 82 |

## Tiempos y tráfico

Los tiempos y el tráfico son un presupuesto de referencia, no un límite que haga fallar una prueba, porque dependen
del equipo que mide. Una medición que pase del máximo observado se revisa. Las tablas dan la mediana y, entre
paréntesis, el máximo, en segundos, y los megabytes servidos en la primera visita.

En escritorio:

| Escenario | Interfaz | Primer análisis | Copia completa | MB servidos |
| --- | ---: | ---: | ---: | ---: |
| Inicio | 0,24 (0,33) | — | 1,08 (1,24) | 25,1 |
| Recorrido real | 0,51 (0,54) | 1,87 (2,41) | 1,23 (1,38) | 25,1 |
| Recorrido de demostración | 0,47 (0,53) | 0,53 (0,59) | 1,24 (1,38) | 25,2 |
| Informe | 0,24 (0,36) | — | 1,06 (1,30) | 24,9 |

En móvil con 4G lenta:

| Escenario | Interfaz | Primer análisis | Copia completa | MB servidos |
| --- | ---: | ---: | ---: | ---: |
| Inicio | 3,7 (4,1) | — | 133 (138) | 25,3 |
| Recorrido real | 5,3 (5,5) | 93 (97) | 135 (139) | 25,1 |
| Recorrido de demostración | 7,4 (8,0) | 7,4 (8,1) | 138 (141) | 25,2 |
| Informe | 1,3 (1,3) | — | 132 (136) | 24,9 |

En móvil con 3G, medido solo en Chromium:

| Escenario | Interfaz | Primer análisis | Copia completa | MB servidos |
| --- | ---: | ---: | ---: | ---: |
| Inicio | 15,3 | — | 563 | 26,2 |
| Recorrido real | 14,8 | 368 | 564 | 25,8 |
| Recorrido de demostración | 21,1 | 21,2 | 570 | 25,9 |
| Informe | 1,8 | — | 555 | 25,7 |

La portada y la pantalla de acceso no descargan JavaScript. Su interfaz está lista en 0,2 s en escritorio, entre 0,4
y 0,5 s en 4G lenta y entre 1,3 y 1,8 s en 3G, y sirven entre 0,08 y 0,10 MB.

En la segunda visita, que se sirve desde la copia del dispositivo, la interfaz está lista entre 0,1 y 0,5 s, con
entre 1 y 31 peticiones al servidor y entre 0,04 y 0,42 MB servidos.

La primera visita sirve unos 25 MB, que son 56 MB sin comprimir. De ellos, 22,7 MB son datos del motor en JSON y
1,5 MB son JavaScript.

En móvil, el primer análisis del recorrido real llega a unos 93 s en 4G lenta y a unos 368 s en 3G, por la descarga
de los datos del motor.
