// Installation, offline copy and diagnostic texts in English. They are merged into the en.js dictionary.

/**
 * Read-only dictionary (key -> text) in English with the installation, offline copy and diagnostic texts.
 * @type {Readonly<Record<string, string>>}
 */
export const TEXTOS_INSTALACION = {
  // ---------- Check Lightkeeper (doctor.html and scripts/doctor/) ----------
  'doctor.descripcion':
    'Check Lightkeeper: find out in a few seconds whether Lightkeeper works properly on this device and what to do if something fails.',
  'doctor.titulo': 'Check · Lightkeeper',
  'doctor.rotulo': 'Check Lightkeeper',
  'doctor.titulo-principal': 'Check Lightkeeper on this device',
  'doctor.entradilla':
    'In a few seconds, Lightkeeper looks at your browser, the connection, the server and the copy saved for offline use, and tells you what to do in each case.',
  'doctor.privacidad.titulo': 'What is checked and what is not',
  'doctor.privacidad.texto':
    'Only how Lightkeeper works is checked. Nothing of yours: not what you have described, your tasks, your report or your occupation. Further down you can see the full check report exactly as it will come out; it does not leave this device unless you download it or send it.',
  'doctor.repetir': 'Check again',
  'doctor.estado.comprobando': 'Checking…',
  'doctor.estado.hecho': 'Checked: {bien} fine, {atencion} worth reviewing and {fallo} not working.',
  'doctor.resultado.titulo': 'Result',
  'doctor.fecha': 'Date:',
  'doctor.version': 'Lightkeeper version:',
  'doctor.version.desconocida': 'unknown (the server is not responding)',
  'doctor.navegador': 'Browser:',
  'doctor.que-hacer': 'What to do:',
  'doctor.semaforo.bien': 'Fine',
  'doctor.semaforo.atencion': 'Attention',
  'doctor.semaforo.fallo': 'Not working',
  'doctor.informe.titulo': 'What the report contains',
  'doctor.informe.texto':
    'This is the full report. It is all the PDF contains and, if you send it, all the email contains.',
  'doctor.informe.cabecera': 'Check Lightkeeper: technical report',
  'doctor.pdf': 'Download report (PDF)',
  'doctor.pdf.archivo': 'Check Lightkeeper · report {fecha}',
  'doctor.pdf.ayuda': 'In the window that opens, choose “Save as PDF.”',
  'doctor.correo': 'Send by email',
  'doctor.correo.ayuda': 'Your email app opens with the summary written in; attach the PDF before sending it.',
  'doctor.correo.asunto': 'Check Lightkeeper: report {fecha}',
  'doctor.correo.adjunto': 'The report is attached as a PDF.',
  'doctor.navegador.nombre': 'Browser',
  'doctor.navegador.completo.detalle': 'It has everything Lightkeeper needs.',
  'doctor.navegador.completo.accion': 'Nothing to do.',
  'doctor.navegador.sin-copia.detalle': 'Missing: {faltan}.',
  'doctor.navegador.sin-copia.accion':
    'Lightkeeper works, but it will not be able to save a copy for offline use. If you can, update your browser.',
  'doctor.navegador.viejo.detalle': 'Missing: {faltan}.',
  'doctor.navegador.viejo.accion': 'Update your browser or open Lightkeeper in a more recent one.',
  'doctor.conexion.nombre': 'Connection',
  'doctor.conexion.con-red.detalle': 'There is a connection to the Lightkeeper server.',
  'doctor.conexion.con-red.accion': 'Nothing to do.',
  'doctor.conexion.sin-red.detalle': 'This device has no internet connection.',
  'doctor.conexion.sin-red.accion':
    'Offline, you can read the saved pages. To do the journey, its download for offline use must have finished. If access is protected, you need a connection to verify it.',
  'doctor.conexion.sin-servidor.detalle': 'There is a network, but the Lightkeeper server is not answering.',
  'doctor.conexion.sin-servidor.accion': 'Check again in a few minutes. If it continues, save this check report.',
  'doctor.servidor.nombre': 'Lightkeeper server',
  'doctor.servidor.responde.detalle': 'Responding. Version {version}.',
  'doctor.servidor.responde.accion': 'Nothing to do.',
  'doctor.servidor.sin-respuesta.detalle': 'Not responding.',
  'doctor.servidor.sin-respuesta.accion': 'Check the connection first.',
  'doctor.servidor.error.detalle': 'It responded with an error ({estado}).',
  'doctor.servidor.error.accion': 'Reload the page. If it continues, save this check report.',
  'doctor.copia.nombre': 'Copy for offline use',
  'doctor.copia.no-admite.detalle': 'This browser does not save copies of Lightkeeper.',
  'doctor.copia.no-admite.accion': 'Lightkeeper works just the same with a connection.',
  'doctor.copia.sin-copia.detalle': 'No copy has been saved yet.',
  'doctor.copia.sin-copia.accion': 'Reload the page once while connected.',
  'doctor.copia.anterior.detalle': 'The saved copy ({instalada}) is older than the one on the server ({publicada}).',
  'doctor.copia.anterior.accion': 'Close all Lightkeeper tabs and open it again: it will update itself.',
  'doctor.copia.al-dia.detalle': 'Saved and up to date ({instalada}).',
  'doctor.copia.al-dia.accion': 'Nothing to do.',
  'doctor.copia.sin-comparar.detalle':
    'Saved ({instalada}); offline, it cannot be compared with the one on the server.',
  'doctor.copia.sin-comparar.accion': 'Nothing to do.',
  'doctor.espacio.nombre': 'Storage',
  'doctor.espacio.holgado.detalle': 'Lightkeeper uses {usado}; {libre} free.',
  'doctor.espacio.holgado.accion': 'Nothing to do.',
  'doctor.espacio.justo.detalle': 'Storage is running low: {libre}.',
  'doctor.espacio.justo.accion': 'Free up storage on the device so Lightkeeper can save its copy.',
  'doctor.espacio.sin-dato.detalle': 'The browser does not say how much storage is left.',
  'doctor.espacio.sin-dato.accion': 'Nothing to do.',
  'doctor.idioma.nombre': 'Language',
  'doctor.idioma.castellano.detalle': 'Lightkeeper is in Spanish; your browser prefers “{navegador}.”',
  'doctor.idioma.castellano.accion': 'You can change the language with the flag button at the top.',
  'doctor.idioma.catalan.detalle': 'Lightkeeper is in Catalan; your browser prefers “{navegador}.”',
  'doctor.idioma.catalan.accion': 'You can change the language with the flag button at the top.',
  'doctor.idioma.ingles.detalle': 'Lightkeeper is in English; your browser prefers “{navegador}.”',
  'doctor.idioma.ingles.accion': 'You can change the language with the flag button at the top.',
  'doctor.verificable':
    'To verify that the engine and the data Lightkeeper downloads are the ones that were published, open {0}.',

  // ---------- Offline (sin-conexion.html) ----------
  'sin-conexion.descripcion':
    'Lightkeeper offline: this page is not available right now. Try again when you have a connection.',
  'sin-conexion.rotulo': 'Offline',
  'sin-conexion.texto':
    'You can read the saved sections or try again with a connection. To do the journey, its download for offline use must have finished.',
  'sin-conexion.titulo': 'Offline · Lightkeeper',
  'sin-conexion.titulo-principal': 'This page is not available',
  'sin-conexion.volver': 'Back to home',

  // ---------- Service worker status pages (herramientas/web/servicio/politica-del-servicio.ts) ----------
  'servicio.acceso-sin-conexion': 'Checking your access requires a connection. Try again when you have a connection.',
  'servicio.no-comprobada':
    'It was not possible to check whether this section is available. Try again in a little while.',
  'servicio.otra-version':
    'This page belongs to another version of Lightkeeper. Go back to home to load the current version.',
  'servicio.retirada': 'This section is turned off. You can go back to home to keep using Lightkeeper.',

  // ---------- Offline copy of the journey (scripts/recorrido/preparacion.js) ----------
  'copia-sin-conexion.detenida':
    'The offline copy could not be completed. Lightkeeper keeps working with a connection.',
  'copia-sin-conexion.empezar': 'You can start now. The offline copy is still being prepared.',
  'copia-sin-conexion.lista': 'The offline copy is ready.',

  // ---------- “Install Lightkeeper” link and new version notice (scripts/instalacion.js) ----------
  'instalacion.actualizar': 'Update',
  'instalacion.confirmar':
    'Updating reloads the page and erases what you have done on it, because Lightkeeper does not save it anywhere. Update now?',
  'instalacion.mas-tarde': 'Later',
  'instalacion.mas-tarde-nombre': 'Update later',
  'instalacion.otra-pestana':
    'Lightkeeper is open in another tab with something unfinished. Finish there or close that tab, and press “Update” again.',
  'instalacion.titulo': 'Install Lightkeeper',
  'instalacion.version-anuncio':
    'A new version of Lightkeeper is available. Updating reloads the page and erases what you have done on it. If you like, finish first or save your report as a PDF, and press “Update” when you are done.',
  'instalacion.version-nombre': 'New version of Lightkeeper',
  'instalacion.version-nueva':
    'A new version of Lightkeeper is available. Updating reloads the page and erases what you have done on it: if you like, finish first or save your report as a PDF.',

  // ---------- Install Lightkeeper (instalar.html and scripts/instalar.js) ----------
  // The steps keep the literal menu names of each browser.
  'instalar.descripcion':
    'Install Lightkeeper as an app on your computer or phone: how to do it in Brave, Chrome, Edge, Safari and Firefox.',
  'instalar.titulo': 'Installation · Lightkeeper',
  'instalar.rotulo': 'App',
  'instalar.entradilla':
    'Use Lightkeeper as an app on your computer or phone, with its own icon and in its own window. It is the same website, with the same data and the same privacy. Choose your browser.',
  'instalar.navegadores': 'Install by browser',
  'instalar.chromium.titulo': 'Brave, Chrome and Edge',
  'instalar.chromium.intro': 'These browsers can install Lightkeeper as an app.',
  'instalar.boton': 'Download and install Lightkeeper',
  'instalar.boton.nota': 'The browser opens a window asking whether you want to install it.',
  'instalar.abierta': 'Lightkeeper is already installed: you are using it as an app.',
  'instalar.instalada': 'Lightkeeper is installed. You can now open it from its icon, like any other app.',
  'instalar.manual':
    'Right now the browser does not open its install window from this page. Install it from the install icon in the address bar or from the browser menu:',
  'instalar.brave':
    '{0}: the “Install” icon in the address bar or, in the main menu, “Save and share” › “Install Lightkeeper…”.',
  'instalar.chrome':
    '{0}: the “Install” button in the address bar or, in the More menu, “Cast, save, and share” › “Install page as app…”. On Android, More › “Add to Home screen” › “Install”.',
  'instalar.edge':
    '{0}: it lets you know when the site can be installed; if not, in “Settings and more” (…), “More tools” › “Apps” › “Install this site as an app”.',
  'instalar.ya-instalada': 'If you have already installed it, look for it among your apps.',
  'instalar.safari-firefox.titulo': 'Safari and Firefox',
  'instalar.mac.titulo': 'Safari on Mac',
  'instalar.mac.1': 'Open Lightkeeper in Safari. You need macOS Sonoma 14 or later.',
  'instalar.mac.2':
    'In the menu bar, choose File › “Add to Dock”. You can also click the Share button in the toolbar and choose “Add to Dock”.',
  'instalar.mac.3': 'Click “Add”. Lightkeeper appears in the Dock and among the apps in Spotlight.',
  'instalar.iphone.titulo': 'Safari on iPhone or iPad',
  'instalar.iphone.1': 'Open Lightkeeper in Safari.',
  'instalar.iphone.2':
    'Tap the “Page Menu” button and then “Share”. If your tabs are at the top or bottom, tap the “Share” button directly.',
  'instalar.iphone.3':
    'Scroll down the list and tap “Add to Home Screen”. If it is not there, tap “Edit Actions” at the end of the list and add it.',
  'instalar.iphone.4': 'Turn on “Open as Web App” and tap “Add”.',
  'instalar.iphone.otros': 'On iPhone and iPad you can also do this from the Share menu in Chrome, Edge or Firefox.',
  'instalar.firefox.titulo': 'Firefox',
  'instalar.firefox.ordenador':
    'On a computer, Firefox does not install Lightkeeper as an app on Mac or Linux. On Windows, from version 143, it can pin it to the taskbar so it opens in a simple window.',
  'instalar.firefox.android':
    'On Android, Firefox does not install it as an app: it can add a shortcut to the home screen that opens Lightkeeper in the browser. Look for it in the Firefox menu.',
  'instalar.alternativa':
    'If your browser does not let you install it, you can use Lightkeeper in a tab, with everything it offers, or install it from Brave, Chrome or Edge.',
  'no-existe.descripcion':
    'The address may be mistyped, or the page may have moved. You can go back to the home page and continue from there.',
  'no-existe.texto':
    'The address may be mistyped, or the page may have moved. You can go back to the home page and continue from there.',
  'no-existe.titulo': 'Page not found · Lightkeeper',
  'no-existe.titulo-principal': 'This page does not exist',
  'no-existe.volver': 'Go to the home page',
};
