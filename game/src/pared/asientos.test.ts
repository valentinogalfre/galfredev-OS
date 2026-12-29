import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Asientos, ESPERA, QUIETO } from './asientos.ts';
import { CARAS, COLORES, limpio } from '../mando/persona.ts';
import { guardarYo, leerYo, pedido, presentarse } from '../mando/yo.ts';

const lista = (...ids: number[]) => ids.map((id) => ({ id, name: `J${id}`, on: true }));

describe('los asientos de la sala', () => {
  it('nadie repite color, ni siquiera si lo pide', () => {
    const a = new Asientos();
    a.llegaron(lista(1, 2, 3, 4, 5, 6, 7, 8), 0);
    assert.equal(new Set(a.lista().map((p) => p.c)).size, 8);
    a.llegaron(lista(1, 2), 0);
    a.soy(1, { c: 4 });
    a.soy(2, { c: 4 });
    assert.equal(a.todos.get(1)!.c, 4);
    assert.notEqual(a.todos.get(2)!.c, 4);
  });

  it('manda el primero; si llega el dueño del proyector, él; y si se lo pasan a otro, ese', () => {
    const a = new Asientos();
    a.llegaron(lista(3, 5), 0);
    assert.equal(a.lider, 3);
    a.llegaron([...lista(3, 5), { id: 6, name: 'Dueño', on: true, boss: true }], 0);
    assert.equal(a.lider, 6);
    a.pasado = 5;
    assert.equal(a.lider, 5);
    assert.ok(a.manda(6), 'el dueño siempre puede');
    assert.ok(!a.manda(3));
    a.llegaron([{ id: 3, name: 'J3', on: true }, { id: 5, name: 'J5', on: false }], 0);
    assert.equal(a.lider, 3, 'si se va el que mandaba, sigue otro');
  });

  it('lo que se lleva puesto se elige y se saca, y si no existe no se pone nada', () => {
    const a = new Asientos();
    a.llegaron(lista(1), 0);
    for (const [pide, queda] of [[3, 3], [undefined, 3], [99, 0], [2, 2], ['corona', 0], [7, 7], [0, 0]]) {
      a.soy(1, { p: pide });
      assert.equal(a.todos.get(1)!.a, queda, `pidió ${pide}`);
    }
  });

  it('lo que se eligió en el celular llega entero a la pared', () => {
    const a = new Asientos(), { t, d } = JSON.parse(JSON.stringify(presentarse({ n: 'Vale', c: 5, f: 9, a: 3 })));
    assert.equal(t, 'cmd');
    assert.equal(d.a, 'soy', 'ningún dato pisa el nombre del pedido');
    assert.equal(pedido('auto', { a: 9, v: 2 }).d.a, 'auto');
    a.llegaron(lista(1), 0);
    a.soy(1, d);
    const { n, c, f, a: puesto } = a.todos.get(1)!;
    assert.deepEqual({ n, c, f, puesto }, { n: 'Vale', c: 5, f: 9, puesto: 3 });
  });

  it('a quien se le corta se le guarda el lugar un rato, y su mando queda quieto', () => {
    const a = new Asientos();
    a.llegaron(lista(1), 1000);
    a.soy(1, { n: 'Vale', f: 3 });
    a.entro({ id: 1, s: 5, b: 1 });
    assert.deepEqual(a.entrada(1), { ...QUIETO, s: 1, b: true });
    a.llegaron([{ id: 1, name: 'J1', on: false }], 2000);
    assert.equal(a.entrada(1), QUIETO);
    assert.deepEqual(a.vencidos(2000 + ESPERA * 1000 - 1), []);
    a.llegaron([{ id: 1, name: 'J1', on: true }], 9000);
    assert.equal(a.todos.get(1)!.n, 'Vale', 'vuelve siendo quien era');
    a.llegaron([{ id: 1, name: 'J1', on: false }], 10000);
    assert.deepEqual(a.vencidos(10001 + ESPERA * 1000), [1]);
    assert.deepEqual(a.llegaron([], 99999), [1]);
  });

  it('un celular no puede mandar cualquier cosa', () => {
    const a = new Asientos();
    a.llegaron(lista(1), 0);
    const antes = { ...a.todos.get(1)! };
    a.soy(1, { n: '   ', c: 99, f: -1 });
    a.soy(77, { n: 'Nadie' });
    assert.deepEqual(a.todos.get(1), antes);
    a.entro({ id: 1, s: 'x', x: NaN, y: -9 });
    assert.deepEqual(a.entrada(1), { ...QUIETO, y: -1 });
  });
});

describe('quién soy, guardado en el celular', () => {
  const caja = (de: Record<string, string> = {}) => ({ getItem: (k: string) => de[k] ?? null, setItem: (k: string, v: string) => { de[k] = v; }, de });
  it('la primera vez toma el nombre de otro juego, y después recuerda todo', () => {
    const c = caja({ 'gd.jname': 'Vale' }), yo = leerYo(c, () => 0.5);
    assert.equal(yo.n, 'Vale');
    assert.ok(yo.c < COLORES.length && yo.f < CARAS.length);
    guardarYo(c, { ...yo, n: 'Valentino', zurdo: true });
    assert.deepEqual(leerYo(c, () => 0.1), { ...yo, n: 'Valentino', zurdo: true });
    assert.equal(c.de['futbol.name'], 'Valentino');
  });
  it('lo guardado antes de que hubiera accesorios sigue valiendo', () => {
    const yo = leerYo(caja({ 'gd.yo': '{"n":"Vale","c":3,"f":7,"zurdo":true,"vibra":true,"curva":2}' }));
    assert.deepEqual(yo, { n: 'Vale', c: 3, f: 7, a: 0, zurdo: true, vibra: true, curva: 2 });
  });
  it('si lo guardado está roto, empieza de cero en vez de trabarse', () => {
    assert.equal(leerYo(caja({ 'gd.yo': '{mal' }), () => 0).n, '');
    assert.equal(limpio('  Juan   Cruz   de los Palotes '), 'Juan Cruz de l');
  });
});
