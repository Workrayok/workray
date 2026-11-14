# Nombres cortos de tarea en inglés

`tareas-corto.json` lleva el nombre corto en inglés de cada tarea oficial de la OIT: `{ "id de tarea": "nombre corto" }`.
Son traducciones hechas con IA a partir del nombre corto castellano (`datos/textos.json`), leyendo el texto oficial
inglés de cada tarea (`datos/oit.json`). No son textos oficiales: `datos/ingles.json` los marca como traducidos.

`herramientas/datos-ingles/componer.ts` los une al inglés oficial de la OIT y de ESCO para componer `datos/ingles.json`
(`npm run datos:ingles`) y anota la huella de este archivo en `datos/manifiesto.json`.
