// Activation of an institutional invitation, without recovering secrets.
/** @type {Readonly<Record<string,string>>} */
export const TEXTOS_ACTIVACION = {
  'activacion.titulo': 'Activate access · Lightkeeper',
  'activacion.descripcion': 'Activate your institution’s access to Lightkeeper data.',
  'activacion.encabezado': 'Activate access',
  'activacion.encabezado-nombre': 'Activate access for {nombre}',
  'activacion.intro': 'This invitation lets you generate an access key for your institution.',
  'activacion.estado.consultando': 'Checking the invitation…',
  'activacion.estado.preparada': 'The invitation is available. Select “Generate key” when you are ready to save it.',
  'activacion.estado.generando': 'Generating the key. Wait for the response without closing this page.',
  'activacion.estado.clave': 'Key generated. The link has now been used.',
  'activacion.estado.retirada':
    'The invitation has been removed from this page. Open the original link again if you have not used it yet.',
  'activacion.estado.invitacion-no-disponible':
    'The invitation is not available. It may have expired or already been used. Ask for a new invitation.',
  'activacion.estado.servicio-no-disponible': 'We could not check the invitation. Please try again.',
  'activacion.estado.sin-conexion':
    'The invitation cannot be checked while you are offline. Connect to the internet and try again.',
  'activacion.estado.respuesta-invalida':
    'The response does not allow the invitation to be checked. Ask for a new invitation.',
  'activacion.estado.resultado-desconocido':
    'We could not confirm that the key was generated. It may have been created, and it cannot be recovered. Ask for a new invitation; do not use this link again.',
  'activacion.generar': 'Generate key',
  'activacion.repetir': 'Check again',
  'activacion.caduca': 'The invitation expires on {fecha}.',
  'activacion.clave.titulo': 'Save your credentials',
  'activacion.clave.una-vez': 'Save both values now. Lightkeeper cannot show them again.',
  'activacion.cliente': 'Institution identifier (client_id)',
  'activacion.secreto': 'Secret key (client_secret)',
  'activacion.servidor':
    'Store the key only on your institution’s server. Never include it in a website or in code that runs in a browser.',
  'activacion.copiar': 'Copy credentials',
  'activacion.copiado': 'Credentials copied. Store them on your institution’s server.',
  'activacion.copia-manual': 'Copy and save the identifier and the secret key. You can select each field.',
  'activacion.enlace':
    'The link expires after seven days and is used up when the key is generated. If you lose the key or the response does not arrive, ask whoever manages Lightkeeper for a new invitation.',
  'activacion.sin-script': 'Turn on JavaScript to use the invitation. Opening this page does not use up the link.',
};
