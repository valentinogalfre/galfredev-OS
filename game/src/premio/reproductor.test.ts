import assert from 'node:assert/strict';
import test from 'node:test';
import type { Cuadro, Visto } from './cuadro.ts';
import { Reproductor } from './reproductor.ts';

const V = 50, auto = (t: number): Visto => ({ id: 1, auto: 0, s: (V * t) / 1000, d: 0, rumbo: 0, v: V, giro: 0, cola: 0, alto: 0, carga: 0, chupa: 0, turbo: false, derrapa: false, afuera: false, frena: false, tocado: false, llego: false, aprieta: false, bocina: false });
const cuadro = (t: number, fase: Cuadro['fase'] = 'corre'): Cuadro => ({ t, fase, autos: [auto(t)], cosas: [], sorpresa: null, tren: null });

test('con un wifi que tiembla, el auto avanza parejo y casi en el momento', () => {
  const r = new Reproductor();
  let azar = 7;
  const demoras = Array.from({ length: 300 }, () => { azar = (azar * 16807) % 2147483647; return 4 + (azar % 26) + (azar % 23 === 0 ? 70 : 0); });
  // Los mensajes salen cada 33 ms y no se adelantan entre ellos.
  const llegan: { a: number; t: number }[] = [];
  demoras.forEach((d, i) => { const t = i * 33; llegan.push({ t, a: Math.max(1000 + t + d, llegan[i - 1]?.a ?? 0) }); });
  let k = 0, antes = NaN, peor = 0, atras = 0, n = 0;
  for (let ahora = 1000; ahora < 1000 + 299 * 33; ahora += 16.67) {
    while (k < llegan.length && llegan[k].a <= ahora) { r.llega(cuadro(llegan[k].t), llegan[k].a); k++; }
    const c = r.en(ahora);
    if (!c || ahora < 1500) continue;
    const s = c.autos[0].s;
    if (!Number.isNaN(antes)) peor = Math.max(peor, Math.abs(s - antes - V * 0.01667));
    antes = s;
    atras += ahora - 1000 - (s / V) * 1000;
    n++;
  }
  // Nunca salta más que dos o tres cuadros de golpe, y se ve lo que pasó hace menos de seis centésimas.
  assert.ok(peor < 1.6, `salto de ${peor} m`);
  assert.ok(atras / n < 60, `${atras / n} ms atrás`);
});

test('si se corta no se va al infinito, y otra carrera empieza de cero', () => {
  const r = new Reproductor();
  for (let i = 0; i < 6; i++) r.llega(cuadro(i * 33), i * 33);
  assert.ok(r.en(5000)!.autos[0].s <= (V * (165 + 151)) / 1000);
  r.llega(cuadro(-3000, 'grilla'), 9000);
  assert.equal(r.en(9010)!.t, -3000);
  r.llega(cuadro(-3000, 'grilla'), 12000);
  r.llega(cuadro(-2980, 'cuenta'), 12020);
  r.llega(cuadro(-2947, 'cuenta'), 12053);
  assert.ok(r.en(12070)!.t <= -2900);
});
