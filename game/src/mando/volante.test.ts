import assert from 'node:assert/strict';
import test from 'node:test';
import { doblado } from './volante.ts';

const gira = ([x, y]: [number, number], grados: number): [number, number] => { const a = (grados * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };

test('el volante lee cuánto se apartó del centro, se lo agarre como se lo agarre', () => {
  // Acostado, parado, y con la gravedad contada al revés: el mismo giro da lo mismo.
  for (const centro of [[9.8, 0], [0, 9.8], [-7, -7], [-9.8, 0], [4, 0]] as [number, number][]) {
    assert.equal(doblado(centro, centro), 0);
    assert.equal(doblado(centro, gira(centro, 1.5)), 0);
    assert.ok(Math.abs(doblado(centro, gira(centro, 32)) + 1) < 1e-6);
    assert.ok(Math.abs(doblado(centro, gira(centro, -80)) - 1) < 1e-6);
    const medio = doblado(centro, gira(centro, -16));
    assert.ok(medio > 0.42 && medio < 0.52, String(medio));
  }
});
