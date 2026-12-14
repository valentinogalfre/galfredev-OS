import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lobbyRenderer, FrameGovernor, SHARP_STEPS } from './wall-resolution.ts';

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
