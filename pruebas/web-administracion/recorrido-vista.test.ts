import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearVistaRecorrido } from '../../web/administracion/vista-recorrido.js';

class Elemento extends EventTarget {
  hidden = false;
  disabled = false;
  checked = false;
  textContent = '';
  marcas = new Set<string>();
  closest() {
    return {
      classList: {
        toggle: (nombre: string, activo: boolean) => (activo ? this.marcas.add(nombre) : this.marcas.delete(nombre)),
      },
    };
  }
  click() {
    this.dispatchEvent(new Event('click'));
  }
  cambiar() {
    this.dispatchEvent(new Event('change'));
  }
}
const paso = () => new Promise((resolver) => setImmediate(resolver));
function crearVista() {
  return {
    raiz: new Elemento(),
    consultar: new Elemento(),
    guardar: new Elemento(),
    campos: new Elemento(),
    real: new Elemento(),
    opciones: { demo: new Elemento() },
    estado: new Elemento(),
  };
}
test('una lectura tardía tras cerrar no reactiva la vista ni confirma un modo', async () => {
  const vista = crearVista();
  let resolver: (valor: { estado: 'activa'; recorrido: { version: 1; revision: number; modo: 'demo' } }) => void =
    () => {};
  const pendiente = new Promise<{ estado: 'activa'; recorrido: { version: 1; revision: number; modo: 'demo' } }>(
    (r) => {
      resolver = r;
    },
  );
  const control = crearVistaRecorrido(
    vista as unknown as Parameters<typeof crearVistaRecorrido>[0],
    () => pendiente,
    (clave) => clave,
  );
  control.mostrar(true);
  vista.consultar.click();
  control.mostrar(false);
  resolver({ estado: 'activa', recorrido: { version: 1, revision: 0, modo: 'demo' } });
  await paso();
  assert.equal(vista.raiz.hidden, true);
  assert.equal(vista.opciones.demo.checked, false);
  assert.equal(vista.estado.textContent, '');
});
