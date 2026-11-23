# Lightkeeper documentation

[`hybrid-ai.md`](hybrid-ai.md) describes the Keeper, the hybrid AI layer added for #BuildHybridAI, and is written in
English. The other manuals were written for Faro 1.0.0, the app Lightkeeper derives from, and are in Spanish, like the
code they document; they still apply to Lightkeeper. Each entry below says what the manual covers.

## First time here

Read in this order: the [README](../README.md) (what Lightkeeper is, the folder map and how to install, test and
serve it); [Arquitectura](arquitectura.md) (principles, parts, the path of a query and of a data point, quality and a
glossary); the [engines](../motores/README.md) and the [application code](../src/README.md); the
[web journey](../web/scripts/recorrido/README.md); the [data platform](../plataforma_datos/README.md) and the
[official package](../datos/README.md); [Construcción web](construccion-web.md) and [Despliegue](despliegue.md); and
the [verification harness](../scripts/README.md) and the [tests](../pruebas/README.md).

## The Keeper

- [Hybrid AI](hybrid-ai.md): how the Keeper uses Firebase AI Logic, the routing between Gemini Nano and the cloud,
  consent, App Check and Remote Config.

## Install, configure and run

- [Getting started](../README.md): requirements, local run, Firebase setup and tests (English).
- [Configuración](configuracion.md): every variable and secret, the environment bindings and which component reads
  each setting.
- [Operación local](operacion-local.md): the local server, its address and port, and the optional services.
- [Construcción web](construccion-web.md): how the site and the browser engine are built and checked.
- [Portabilidad](portabilidad.md): what a clone of the code contains, which operational inputs travel apart, and how
  to set up an independent installation.
- [Despliegue](despliegue.md): building, publishing and activating a deployment on Cloudflare.
- [Migración de Workers](migracion-workers.md): the prepared procedure to rename the production Cloudflare Workers.
- [Cloudflare](../config/cloudflare/README.md): the hosting adapter and its deployment requirements.
- [Comprobaciones de navegador](../pruebas/navegadores/README.md): the browser journeys in Chromium, Firefox and
  WebKit, their output and their limits.
- [Presupuesto de rendimiento](presupuesto-rendimiento.md): JavaScript size, times and traffic measured per scenario.

## Administer the service

- [Administración](administracion.md): the administration panel, its authorization, single session and allowed
  operations.
- [Motores locales](motores-locales.md): how the journey runs on the device and how it relates to the data services.
- [Conexiones administradas](conexiones-administradas.md): the panel's authority, security and service connectivity.
- [Actualización remota](actualizacion-remota.md): scheduling, activation and recovery of data update jobs, and the
  GitHub workflow that runs them.
- [Comprobaciones periódicas](comprobaciones-periodicas.md): what is checked on each source, what is rebuilt and what
  needs a human review.

## Data and contracts

- [Paquete oficial](../datos/README.md): purpose, provenance and terms of each official data set.
- [Cadena de actualización](../plataforma_datos/orquestacion/README.md): the modules, inputs and rebuild of the data.
- [Catálogo de datos](catalogo-de-datos.md): the metadata inventory that traces each source to its files and readers.
- [Operaciones manuales de datos](operacion-manual-datos.md): data operations run by hand on chosen inputs.
- [Almacenamiento](almacenamiento-datos.md): keeping and moving the private operational inputs and builds.
- [API y OpenAPI](api/README.md): the public API contract and how its OpenAPI description is generated.
- [Acceso a datos](api/socios.md): partner queries, credentials and limits.
- [Conectividad](conectividad.md): switching services on, inviting an institution and reviewing its use.
- [MCP y A2A](mcp.md): tools, discovery and permissions for agents.
- [Formación abierta](criterio-formacion-abierta.md): the criterion for including open training.
- [Regla de la acreditación](regla-de-la-acreditacion.md): how the hash-pinned rule behind the accreditation
  relations is used; the rule itself is [`acreditacion/norma-fijada.md`](acreditacion/norma-fijada.md) and must not be
  edited, because its SHA-256 hash identifies it.

The accreditation lists are supplied as operational inputs in `var/actualizacion/revisiones/acreditacion/`. Rebuilding
them from new judgments is not part of the delivered data chain; the
[periodic checks guide](comprobaciones-periodicas.md) defines that review.

## Code maintenance and terms

- [Guía de comentarios](guia-de-comentarios.md): how comments document contracts and decisions in the code.
- [Security](../SECURITY.md): reporting vulnerabilities and the scope of security (English).
- [Confianza TLS](confianza-tls.md): certificates, dependencies and checks of the maintenance connections.
- [License](../LICENSE): Apache License 2.0 for the original code; [NOTICE](../NOTICE) and the
  [third-party notices](../AVISOS-DE-TERCEROS.md) cover the materials it does not.

## Where the code lives

`src/` holds the application domain, the services and the platform adapters; `motores/`, the occupation and training
engines with their contracts and tests. `web/` holds the interface, including the Keeper in `web/scripts/keeper/`.
`scripts/` gathers the general checks and `herramientas/`, the build and operation commands. `plataforma_datos/`
organizes sources, contracts and updates by topic; `datos/` is the package the app reads. Node tests are in
`pruebas/` and `motores/<engine>/pruebas/`; Python tests sit next to each topic in `plataforma_datos/<topic>/pruebas/`.
