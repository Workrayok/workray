# Security

Lightkeeper handles descriptions of people's work, which can contain personal data. Security issues include reading
or keeping those texts improperly, sending them anywhere the person has not allowed, tampering with a report, and
unauthorized access to data or administrative functions.

## Reporting a vulnerability

Use the channel published by the organization responsible for the deployment in `/.well-known/security.txt` or in
its security policy. Include how to reproduce the problem and its impact, with fictitious examples, and do not attach
keys or other people's personal data. Do not publish the details before their disclosure has been coordinated.

The responsible organization sets the contact, the response times and its fixing policy. The source ships without a
preassigned contact; whoever deploys it must configure a channel that is attended.

## Scope

- The Keeper: the routing between the device and the cloud, the consent to use the cloud, the personal data scrubbing
  before any cloud request, the Firebase configuration (App Check, Remote Config) and the Content Security Policy
  that admits only the Firebase origins it needs.
- Engine API, MCP, A2A, partner access, public configuration and browser resources.
- Personal data filtering, on-device processing and validation of the engines' inputs.
- Signatures, sessions, credentials, per-channel permissions, quotas and technical logs.
- Installation, update and offline operation of the product.

## Data protection

The engines and the data run on the device; the journey does not send what the person writes to any Lightkeeper
server. Before the person allows the cloud, the Keeper makes no request to Google. With that permission, the text goes
to Gemini through Firebase AI Logic after the shared filter (`src/seguridad/privacidad.ts`) removes the personal data
it recognizes; the filter does not guarantee universal anonymity. If the filter cannot be loaded, nothing is sent.

The engine does not store conversations or include request contents in its internal errors. Data queries and
administrative services have their own access controls and retention periods, which must be checked when the
deployment is configured.

A query credential cannot modify data or administer the service. Keys are kept outside the repository, as described
in the [configuration guide](docs/configuracion.md). `web/keeper.config.json`, which holds the Firebase configuration
and the App Check debug token, is ignored by Git and must never be committed. The
[local engines guide](docs/motores-locales.md) explains how the engines relate to the data services.

`/.well-known/security.txt` identifies the security contact of the deployment. The organization sets its contact,
policy and expiry with the variables described in [local operation](docs/operacion-local.md). Without a valid contact,
`security.txt` answers 404 and does not publish a fictitious one. The contact of the public pages is configured as
described in [publication contact](docs/contacto-publicacion.md). These guides are in Spanish.
