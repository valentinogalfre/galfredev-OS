import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ALTO, ANCHO, PISOS, celda, cx, cy, distancias, en, leerPiso } from './pisos.ts';
import { rayo, seVe } from './luz.ts';

for (const piso of PISOS) describe(piso.nombre, () => {
  const p = leerPiso(piso);

  it('mide lo que tiene que medir y está cerrado', () => {
    assert.equal(piso.plano.length, ALTO);
    piso.plano.forEach((f, y) => assert.equal(f.length, ANCHO, `renglón ${y}: ${f}`));
    for (let x = 0; x < ANCHO; x++) assert.ok(p.muro[en(x, 0)] && p.muro[en(x, ALTO - 1)]);
    for (let y = 0; y < ALTO; y++) assert.ok(p.muro[en(0, y)] && p.muro[en(ANCHO - 1, y)]);
  });

  it('desde el ascensor se llega caminando a todos lados', () => {
    assert.equal(p.salida.length, 2);
    const d = distancias(p, p.salida, false, new Int16Array(ANCHO * ALTO));
    const lejos = [];
    for (let i = 0; i < d.length; i++) if (!p.solido[i] && d[i] < 0) lejos.push(`${i % ANCHO},${Math.floor(i / ANCHO)}`);
    assert.deepEqual(lejos, []);
    for (const [que, i] of [['tablero', p.tablero], ['generador', p.generador]] as const) assert.ok([i - 1, i + 1, i - ANCHO, i + ANCHO].some((j) => d[j] >= 0), que);
  });

  it('tiene lugar para los tres fusibles, las lámparas y las cosas', () => {
    assert.ok(p.fusibles.length >= 4, `fusibles ${p.fusibles.length}`);
    assert.ok(p.lamparas.length >= 3 && p.cosas.length >= 3, `lámparas ${p.lamparas.length}, cosas ${p.cosas.length}`);
    const d = distancias(p, [p.tablero], false, new Int16Array(ANCHO * ALTO));
    assert.ok(p.fusibles.filter((f) => d[f] >= 7).length >= 4, `lejos del tablero: ${p.fusibles.map((f) => d[f])}`);
  });
});

describe('la luz', () => {
  const p = leerPiso(PISOS[0]);
  it('la frena la pared y no un mueble bajo', () => {
    const desde = en(9, 5), ae = en(24, 5);
    assert.ok(!seVe(p, cx(desde), cy(desde), cx(ae), cy(ae)));
    assert.ok(seVe(p, cx(en(1, 3)), cy(en(1, 3)), cx(en(5, 3)), cy(en(5, 3))));
  });
  it('llega justo hasta la cara de la pared', () => {
    const i = en(9, 5);
    assert.ok(Math.abs(rayo(p, cx(i), cy(i), -1, 0, 999) - 67.5) < 0.01);
    assert.equal(rayo(p, cx(i), cy(i), 1, 0, 100), 100);
    assert.equal(celda(cx(i), cy(i)), i);
  });
});
