import assert from 'node:assert/strict';
import test from 'node:test';
import { rutaDe } from './circuitos/trazados.ts';
import { entre, escribir, leer, retrato } from './cuadro.ts';
import { Carrera } from './sim.ts';

function enCarrera(segundos: number): Carrera {
  const c = new Carrera(rutaDe('puna').ruta, 3, Array.from({ length: 8 }, (_, id) => ({ id: id + 1, auto: id % 4, bot: true })), 3);
  c.largar();
  for (let i = 0; i < segundos * 60; i++) { c.paso(); c.sucesos.length = 0; }
  return c;
}

test('un instante va y vuelve sin perder nada que se note', () => {
  for (const s of [0, 2, 9, 24, 40, 90]) {
    const a = retrato(enCarrera(s)), b = leer(escribir(a))!;
    assert.equal(b.fase, a.fase);
    assert.ok(Math.abs(b.t - a.t) <= 1);
    assert.deepEqual(b.sorpresa, a.sorpresa);
    assert.equal(b.autos.length, 8);
    a.autos.forEach((p, i) => {
      const q = b.autos[i];
      assert.ok(q.id === p.id && q.auto === p.auto && Math.abs(q.s - p.s) < 0.03 && Math.abs(q.d - p.d) < 0.01 && Math.abs(q.v - p.v) < 0.03 && Math.abs(q.alto - p.alto) < 0.01);
      assert.ok(q.turbo === p.turbo && q.derrapa === p.derrapa && q.llego === p.llego);
    });
    assert.equal(b.cosas.length, a.cosas.length);
  }
});

test('entra en un mensaje de la sala aun con todo pasando a la vez', () => {
  const c = retrato(enCarrera(24));
  c.cosas = Array.from({ length: 14 }, (_, id) => ({ id, tipo: 'cubierta' as const, s: 300, d: 1, vd: 1, pego: false }));
  assert.ok(escribir(c).length < 400);
});

test('lo que llega roto no se dibuja', () => {
  const t = escribir(retrato(enCarrera(9)));
  assert.equal(leer(''), null);
  assert.equal(leer(t.slice(0, 40)), null);
  assert.equal(leer('¡hola!'), null);
});

test('entre dos instantes va por el medio, y un salto largo no se barre', () => {
  const a = retrato(enCarrera(9)), b = retrato(enCarrera(9.5)), m = entre(a, b, 0.5);
  assert.ok(Math.abs(m.autos[0].s - (a.autos[0].s + b.autos[0].s) / 2) < 1e-6);
  b.autos[0].s += 500;
  assert.equal(entre(a, b, 0.5).autos[0].s, b.autos[0].s);
});
