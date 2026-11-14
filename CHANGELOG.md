# Changelog

## Lightkeeper (unreleased)

Lightkeeper is the open release of Faro 1.0.0 for the #BuildHybridAI 2026 challenge. The first commit of the
repository is the Faro 1.0.0 source; these are the changes since then.

- The Keeper, a generative AI layer built on Firebase AI Logic. It understands the person's own description of their
  work, proposes the official tasks they mentioned, explains the report and answers questions about it. It runs on
  the device with Gemini Nano when Chrome offers it and uses Gemini in the cloud only with the person's permission,
  after removing the personal data it recognizes. Every answer says where it was made.
- Firebase App Check protects the cloud calls; Firebase Remote Config can change the cloud model, switch the cloud
  off and tune the on-device text limit.
- The Firebase SDK (`firebase` 13.3.0) is served from the site itself, with recorded provenance and hashes. The
  Content Security Policy admits exactly the Firebase origins the Keeper needs, and no request reaches Google before
  the person allows the cloud.
- English is a third language of the whole product, next to Spanish and Catalan. Occupational content in English comes
  from official sources only (ILO task statements and ESCO labels, in `datos/ingles.json`); the short task names
  translated with AI are marked as such. What exists only in Spanish or Catalan is shown in its original language.
- The occupation engine searches English descriptions when the Keeper is off
  (`motores/ocupaciones/src/busqueda/ingles.ts`). Its measurement bank gives the same reference fingerprints as in
  Faro 1.0.0, and its seal was renewed.
- The product name visible to people is Lightkeeper. Internal identifiers inherited from Faro keep their names.
- The source code is licensed under the Apache License 2.0 (`LICENSE`, `NOTICE`), replacing the all-rights-reserved
  terms of Faro. Third-party materials keep their own terms (`AVISOS-DE-TERCEROS.md`).
- Public documentation in English: `README.md`, `SECURITY.md`, `docs/README.md` and `docs/hybrid-ai.md`.
- The maintenance workflow (`.github/workflows/actualizar.yml`) does not start in a repository without the
  maintenance server configured, such as a public clone or a fork.

## Faro 1.0.0 (not released)

The first version of Faro, without an announced release date. Its notes are kept in Spanish, as written.

- Recorrido en castellano y catalán sobre ocupaciones, tareas, formación y contexto laboral; informes y PDF locales.
- Aplicación instalable como PWA, con copia sin conexión e integridad de los recursos y datos entregados.
- Plataforma de datos con contratos, evidencias, validación y registros; administración y consultas API, MCP y A2A sujetas a sus permisos.
- Clasificación de formación con materias, niveles e idiomas, distinguiendo declaraciones de las fuentes y orientaciones de Faro.
- Transferencia de originales grandes conservados por trozos, con comprobación del contenido y de cada archivo de la entrega.
- Verificación de la instalación, de los recursos generados y de las rutas de archivos servidos; pruebas editoriales separadas de las actualizaciones del catálogo.
- Las consultas de cursos canceladas se retiran de la cola o detienen su trabajador, sin impedir las consultas posteriores.
- La composición del catálogo resuelve la carpeta temporal del sistema antes de validar su frontera de escritura, incluidos los alias habituales de macOS.

Las estimaciones orientan y no predicen la pérdida individual de empleo. La configuración del alojamiento,
la adquisición periódica y la publicación de cada catálogo requieren su activación y comprobaciones propias;
la presencia del código no acredita una entrega pública activa ni una oferta formativa vigente.
