import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { crearVistaRecorrido } from '../../web/administracion/vista-recorrido.js';

class Elemento extends EventTarget {
  hidden = false;
  disabled = false;
  checked = false;
  textContent = '';
  etiqueta = { hidden: false, classList: { toggle() {} } };
  closest() {
    return this.etiqueta;
  }
  click() {
    this.dispatchEvent(new Event('click'));
  }
  cambiar() {
    this.dispatchEvent(new Event('change'));
  }
}
const paso = () => new Promise<void>((resolver) => setImmediate(resolver));
function vistaNueva() {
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
test('sin demo, el estado histórico permite recuperar real con la revisión confirmada', async () => {
  const vista = vistaNueva();
  const llamadas: unknown[] = [];
  const control = crearVistaRecorrido(
    vista as unknown as Parameters<typeof crearVistaRecorrido>[0],
    async (cambio) => {
      llamadas.push(cambio);
      return cambio
        ? { estado: 'cambiado', recorrido: { version: 1, revision: 8, modo: 'real' } }
        : { estado: 'activa', recorrido: { version: 1, revision: 7, modo: 'demo' } };
    },
    (clave) => clave,
    [],
  );
  control.mostrar(true);
  assert.equal(vista.opciones.demo.etiqueta.hidden, true);
  vista.consultar.click();
  await paso();
  assert.equal(vista.opciones.demo.etiqueta.hidden, false);
  assert.equal(vista.opciones.demo.checked, true);
  assert.equal(vista.opciones.demo.disabled, true);
  assert.match(vista.estado.textContent, /demo-retirada/u);
  vista.opciones.demo.checked = false;
  vista.real.checked = true;
  vista.real.cambiar();
  assert.equal(vista.guardar.disabled, false);
  vista.guardar.click();
  await paso();
  assert.deepEqual(llamadas, [null, { revisionEsperada: 7, modo: 'real' }]);
  assert.equal(vista.opciones.demo.etiqueta.hidden, true);
  assert.equal(vista.real.checked, true);
});
test('sin demo, una lectura fallida no habilita escritura ni inventa estado', async () => {
  const vista = vistaNueva();
  const control = crearVistaRecorrido(
    vista as unknown as Parameters<typeof crearVistaRecorrido>[0],
    async () => null,
    (clave) => clave,
    [],
  );
  control.mostrar(true);
  vista.consultar.click();
  await paso();
  assert.equal(vista.campos.disabled, true);
  assert.equal(vista.opciones.demo.etiqueta.hidden, true);
  assert.equal(vista.estado.textContent, 'panel.recorrido.no-disponible');
});

test('un conflicto conserva el aviso y exige otro guardado explícito con la revisión nueva', async () => {
  const vista = vistaNueva();
  const llamadas: unknown[] = [];
  const revisionInicial = 7;
  const control = crearVistaRecorrido(
    vista as unknown as Parameters<typeof crearVistaRecorrido>[0],
    async (cambio) => {
      llamadas.push(cambio);
      if (!cambio) {
        return { estado: 'activa', recorrido: { version: 1, revision: revisionInicial, modo: 'demo' } };
      }
      return cambio.revisionEsperada === revisionInicial
        ? { estado: 'conflicto', recorrido: { version: 1, revision: 8, modo: 'demo' } }
        : { estado: 'cambiado', recorrido: { version: 1, revision: 9, modo: 'real' } };
    },
    (clave) => clave,
    [],
  );
  control.mostrar(true);
  vista.consultar.click();
  await paso();
  vista.opciones.demo.checked = false;
  vista.real.checked = true;
  vista.real.cambiar();
  vista.guardar.click();
  await paso();
  assert.match(vista.estado.textContent, /conflicto/u);
  assert.match(vista.estado.textContent, /demo-retirada/u);
  assert.equal(llamadas.length, 2);
  vista.opciones.demo.checked = false;
  vista.real.checked = true;
  vista.real.cambiar();
  vista.guardar.click();
  await paso();
  assert.deepEqual(llamadas, [null, { revisionEsperada: 7, modo: 'real' }, { revisionEsperada: 8, modo: 'real' }]);
});

test('capacidad ausente mantiene el aviso y no consulta ni permite cambiar', async () => {
  const vista = vistaNueva();
  let llamadas = 0;
  const control = crearVistaRecorrido(
    vista as unknown as Parameters<typeof crearVistaRecorrido>[0],
    async () => {
      llamadas++;
      return null;
    },
    (clave) => clave,
  );
  control.mostrar(true, false, false);
  assert.equal(vista.raiz.hidden, false);
  assert.equal(vista.estado.textContent, 'panel.recorrido.capacidad-no-disponible');
  assert.equal(vista.consultar.disabled, true);
  assert.equal(vista.consultar.hidden, true);
  assert.equal(vista.campos.disabled, true);
  assert.equal(vista.campos.hidden, true);
  assert.equal(vista.guardar.hidden, true);
  await control.consultar();
  vista.consultar.click();
  vista.guardar.click();
  await paso();
  assert.equal(llamadas, 0);
});

/** Doble mínimo del DOM: lo justo para que la vista cree y coloque las opciones. */
class Nodo {
  hijos: (Nodo | string)[] = [];
  padre: Nodo | null = null;
  textContent = '';
  readonly etiqueta: string;
  constructor(etiqueta: string) {
    this.etiqueta = etiqueta;
  }
  append(...nuevos: (Nodo | string)[]) {
    for (const nuevo of nuevos) {
      if (nuevo instanceof Nodo) {
        nuevo.padre = this;
      }
      this.hijos.push(nuevo);
    }
  }
  after(nuevo: Nodo) {
    const hermanos = this.padre?.hijos ?? [];
    nuevo.padre = this.padre;
    hermanos.splice(hermanos.indexOf(this) + 1, 0, nuevo);
  }
  closest(selector: string): Nodo | null {
    return this.etiqueta === selector ? this : (this.padre?.closest(selector) ?? null);
  }
  addEventListener() {}
}

/** Un fieldset con la opción real dentro, y los globales que necesita elementosRecorrido para crear las demás. */
function montarSelector() {
  const campos = new Nodo('fieldset');
  const etiquetaReal = new Nodo('label');
  const real = new Nodo('input');
  campos.append(etiquetaReal);
  etiquetaReal.append(new Nodo('span'), real);
  const porId: Record<string, Nodo> = { 'campos-recorrido': campos, 'modo-real': real };
  const globales = {
    HTMLElement: Nodo,
    HTMLButtonElement: Nodo,
    HTMLFieldSetElement: Nodo,
    HTMLInputElement: Nodo,
    document: {
      getElementById: (id: string) => porId[id] ?? new Nodo('div'),
      createElement: (e: string) => new Nodo(e),
    },
  };
  for (const [clave, valor] of Object.entries(globales)) {
    Object.defineProperty(globalThis, clave, { configurable: true, value: valor });
  }
  return { campos, globales };
}

test('el panel trae Original; cada variante instalada añade su opción excluyente desde el registro', async () => {
  const html = readFileSync(new URL('../../web/administracion/index.html', import.meta.url), 'utf8');
  const grupo = /<fieldset id="campos-recorrido"[^>]*>([\s\S]*?)<\/fieldset>/u.exec(html)?.[1] ?? '';
  const entradas = [...grupo.matchAll(/<input\b[^>]*>/gu)].map(([etiqueta]) => ({
    id: /\bid="([^"]*)"/u.exec(etiqueta)?.[1],
    tipo: /\btype="([^"]*)"/u.exec(etiqueta)?.[1],
    nombre: /\bname="([^"]*)"/u.exec(etiqueta)?.[1],
    valor: /\bvalue="([^"]*)"/u.exec(etiqueta)?.[1],
  }));
  assert.deepEqual(entradas, [{ id: 'modo-real', tipo: 'radio', nombre: 'modo-recorrido', valor: 'real' }]);
  const { campos, globales } = montarSelector();
  try {
    const { elementosRecorrido } = await import('../../web/administracion/vista-recorrido.js');
    const { VARIANTES_INSTALADAS } = await import('../../web/scripts/variantes-disponibles.js');
    const vista = elementosRecorrido() as unknown as { opciones: Record<string, Nodo> };
    assert.deepEqual(Object.keys(vista.opciones), Object.keys(VARIANTES_INSTALADAS));
    const creadas = campos.hijos.slice(1).map((etiqueta) => {
      const nodo = etiqueta as Nodo & { className: string; htmlFor: string };
      const [rotulo, , entrada] = nodo.hijos as [Nodo, string, Nodo & Record<string, string>];
      return {
        clase: nodo.className,
        para: nodo.htmlFor,
        rotulo: rotulo.textContent,
        id: entrada.id,
        tipo: entrada.type,
        nombre: entrada.name,
        valor: entrada.value,
      };
    });
    assert.deepEqual(
      creadas,
      Object.entries(VARIANTES_INSTALADAS).map(([modo, variante]) => ({
        clase: 'interruptor',
        para: `modo-${modo}`,
        rotulo: variante.opcion.es,
        id: `modo-${modo}`,
        tipo: 'radio',
        nombre: 'modo-recorrido',
        valor: modo,
      })),
    );
  } finally {
    for (const clave of Object.keys(globales)) {
      Reflect.deleteProperty(globalThis, clave);
    }
  }
});

test('sin opción marcada no hay modo: Guardar sigue deshabilitado y no se envía nada', async () => {
  const vista = vistaNueva();
  const llamadas: unknown[] = [];
  const control = crearVistaRecorrido(
    vista as unknown as Parameters<typeof crearVistaRecorrido>[0],
    async (cambio) => {
      llamadas.push(cambio);
      return { estado: 'activa', recorrido: { version: 1, revision: 4, modo: 'real' } };
    },
    (clave) => clave,
    ['demo'],
  );
  control.mostrar(true);
  vista.consultar.click();
  await paso();
  assert.equal(vista.real.checked, true);
  vista.real.checked = false;
  vista.opciones.demo.checked = false;
  vista.real.cambiar();
  assert.equal(vista.guardar.disabled, true);
  vista.guardar.click();
  await paso();
  assert.deepEqual(llamadas, [null]);
});
