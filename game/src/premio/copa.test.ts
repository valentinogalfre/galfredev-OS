import assert from 'node:assert/strict';
import test from 'node:test';
import { batir, heredar, records, sumar } from './copa.ts';

const caja = (v: Record<string, string> = {}) => ({ getItem: (k: string) => v[k] ?? null, setItem: (k: string, x: string) => { v[k] = x; } });

test('los puntos se suman, y el empate lo gana quien ganó más carreras', () => {
  let t = sumar([], [1, 2, 3]);
  assert.deepEqual(t.map((r) => [r.id, r.puntos]), [[1, 10], [2, 8], [3, 6]]);
  t = sumar(t, [3, 2, 1]);
  assert.deepEqual(t.map((r) => [r.id, r.puntos, r.ultima]), [[3, 16, 10], [1, 16, 6], [2, 16, 8]]);
});

test('quien no corrió esta vez no suma, y no pierde lo que tenía', () => {
  const t = sumar(sumar([], [1, 2]), [2]);
  assert.deepEqual(t.map((r) => [r.id, r.puntos, r.ultima]), [[2, 18, 10], [1, 10, 0]]);
});

test('el que llega tarde se queda con los puntos del vecino que reemplaza', () => {
  assert.deepEqual(heredar(sumar([], [100, 1]), 100, 4).map((r) => r.id), [4, 1]);
});

test('el récord solo se cambia si se mejora, y aguanta lo que haya guardado', () => {
  const c = caja();
  assert.ok(batir(c, 'puna', { n: 'Beba', t: 38 }));
  assert.ok(!batir(c, 'puna', { n: 'Tito', t: 38.2 }));
  assert.ok(batir(c, 'puna', { n: 'Tito', t: 37.9 }));
  assert.deepEqual(records(c), { puna: { n: 'Tito', t: 37.9 } });
  assert.deepEqual(records(caja({ 'gd.premio.records': '{"puna":3,"fin":{"n":"A","t":"x"}}' })), {});
  assert.deepEqual(records(caja({ 'gd.premio.records': 'roto' })), {});
});
