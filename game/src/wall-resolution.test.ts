import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lobbyRenderer, wallPixels, FrameGovernor, Nitidez, PASOS, SHARP_STEPS } from './wall-resolution.ts';

function run(g: FrameGovernor, from: number, seconds: number, fps: number): { now: number; drops: number } {
  let now = from, drops = 0;
  for (let i = 0; i < seconds * fps; i++) { now += 1000 / fps; if (g.tick(now)) drops++; }
  return { now, drops };
}

test('a 60 cuadros no baja la nitidez', () => {
  const g = new FrameGovernor();
  assert.equal(run(g, 1000, 10, 60).drops, 0);
  assert.equal(g.step, 0);
  assert.ok(Math.abs(g.fps - 60) < 2);
});

test('lento sostenido baja de a un paso y nunca pasa del último', () => {
  const g = new FrameGovernor();
  const a = run(g, 1000, 4, 20);
  assert.equal(a.drops, 1);
  assert.equal(g.step, 1);
  run(g, a.now, 60, 20);
  assert.equal(g.step, SHARP_STEPS.length - 1);
});

test('un tirón corto o una pausa no bajan la nitidez', () => {
  const g = new FrameGovernor();
  let t = run(g, 1000, 2, 20).now;
  t = run(g, t, 3, 60).now;
  t = run(g, t + 5000, 2, 20).now;
  g.rest();
  run(g, t, 2, 20);
  assert.equal(g.step, 0);
});

test('40 cuadros sostenidos ya son pocos: baja un paso', () => {
  const g = new FrameGovernor();
  assert.equal(run(g, 1000, 4, 40).drops, 1);
});

test('la sala dibuja a 30 Hz y la partida responde desde el primer cuadro', () => {
  const draw = lobbyRenderer();
  for (const hz of [60, 120]) {
    let frames = 0;
    for (let i = 0; i < hz; i++) if (draw(i * 1000 / hz, true)) frames++;
    assert.equal(frames, 30);
    assert.ok(draw(999, false));
    assert.ok(draw(1000, false));
  }
});

test('una pausa separa las ventanas lentas aunque el juego siga abierto', () => {
  const g = new FrameGovernor();
  const before = run(g, 1000, 2.5, 20);
  assert.equal(run(g, before.now + 5000, 2.5, 20).drops, 0);
});

/** Un equipo de mentira: [cuadro] dice cuánto tarda cada cuadro según con cuántos puntos se dibuja. */
function jugar(n: Nitidez, segundos: number, cuadro: (puntos: number, i: number) => number, desde = 1000): { ahora: number; pasos: number[] } {
  let ahora = desde;
  const pasos: number[] = [], hasta = desde + segundos * 1000;
  for (let i = 0; ahora < hasta; i++) { ahora += cuadro(PASOS[n.paso] ** 2, i); if (n.tick(ahora)) pasos.push(n.paso); }
  return { ahora, pasos };
}
/** Con la pantalla a 60, un cuadro que no llega espera al refresco siguiente. */
const refresco = (ms: number) => Math.ceil(ms / 16.7 - 0.01) * 16.7;

test('si falta placa, achica hasta que va parejo y se queda ahí', () => {
  const n = new Nitidez();
  jugar(n, 40, (p) => Math.max(16.7, 26 * p));
  assert.ok(n.paso === 1 || n.paso === 2, String(n.paso));
  assert.ok(n.fps > 45);
});

test('un promedio de 50 con uno de cada cinco cuadros tarde ya es andar a los tirones', () => {
  const n = new Nitidez();
  const { pasos } = jugar(n, 8, (p, i) => (p > 0.7 && i % 5 === 0 ? 33.4 : 16.7));
  assert.equal(pasos[0], 1);
});

test('si achicar no ayuda, vuelve a la nitidez de antes y no insiste', () => {
  const n = new Nitidez(1);
  const { pasos } = jugar(n, 60, (_, i) => (i % 3 ? 16.7 : 33.4));
  assert.deepEqual(pasos, [2, 3, 1]);
});

test('un televisor de treinta cuadros juega nítido', () => {
  const n = new Nitidez();
  jugar(n, 60, () => 33.4);
  assert.equal(n.paso, 0);
});

test('con margen de sobra recupera nitidez; si no la aguanta, vuelve y no prueba más', () => {
  const sobra = new Nitidez(4);
  jugar(sobra, 90, () => 16.7);
  assert.equal(sobra.paso, 0);
  const justo = new Nitidez(3);
  const { pasos } = jugar(justo, 90, (p) => refresco(26 * p));
  assert.deepEqual(pasos, [2, 1, 2]);
});

test('un tirón de carga no deja borroso el resto de la partida', () => {
  const n = new Nitidez();
  const { ahora } = jugar(n, 6, () => 45);
  assert.ok(n.paso > 0);
  jugar(n, 60, () => 16.7, ahora);
  assert.equal(n.paso, 0);
});

test('la nitidez se cuenta en puntos de la pantalla y no de la página', () => {
  // El Fika P8: la página mide 853x480 y cada punto suyo son uno y medio de los de verdad.
  assert.equal(wallPixels(853, 480, 1.5, true), 1280);
  assert.equal(wallPixels(1280, 720, 1, true), 1280);
});
