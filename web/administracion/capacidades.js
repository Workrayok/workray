// Una capacidad ausente nunca habilita una acción administrativa.
/** @typedef {{controles:boolean,actualizacion:boolean,vigilante:boolean,recorrido:boolean}} Capacidades */
/** @param {(capacidades:Capacidades)=>void} recibir */
export function consultarCapacidades(recibir) {
  void fetch('/capacidades-panel.json', { cache: 'no-store' })
    .then(async (respuesta) => {
      if (!respuesta.ok) {
        return;
      }
      const dato = await respuesta.json();
      if (
        dato?.version !== 1 ||
        typeof dato.controles !== 'boolean' ||
        typeof dato.actualizacion !== 'boolean' ||
        (dato.vigilante !== undefined && typeof dato.vigilante !== 'boolean') ||
        (dato.recorrido !== undefined && typeof dato.recorrido !== 'boolean')
      ) {
        return;
      }
      recibir({
        controles: dato.controles,
        actualizacion: dato.actualizacion,
        vigilante: dato.vigilante === true,
        recorrido: dato.recorrido === true,
      });
    })
    .catch(() => {});
}

/** Al abrir, consulta las dos políticas sin reemplazar un borrador que ya se esté editando.
 * @param {Pick<ReturnType<typeof import('./cliente.js').crearClientePanel>, 'abrir'|'consultarSecciones'>} cliente
 * @param {()=>boolean} tieneBorrador @param {()=>import('./cliente.js').EstadoClientePanel|null} ultimo
 * @param {()=>Promise<void>|undefined} consultarRecorrido */
export async function abrirPanelYConsultar(cliente, tieneBorrador, ultimo, consultarRecorrido) {
  const estado = await cliente.abrir();
  if (estado?.estado === 'activa' && !estado.secciones && !tieneBorrador()) {
    await cliente.consultarSecciones();
  }
  const actual = ultimo();
  if (actual?.estado === 'activa' && !actual.ocupado) {
    await consultarRecorrido();
  }
}
