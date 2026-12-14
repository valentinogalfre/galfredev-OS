import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sharpness, maxScale } from './quality.ts';

test('recupera nitidez solo con margen sostenido y respeta el límite del proyector', () => {
  const q = new Sharpness(0.85);
  for (let i = 0; i < 7; i++) assert.equal(q.sample(0.8, 60), 0.8);
  q.reset();
  for (let i = 0; i < 7; i++) assert.equal(q.sample(0.8, 58), 0.8);
  assert.equal(q.sample(0.8, 58), 0.85);
  for (let i = 0; i < 12; i++) assert.equal(q.sample(0.85, 60), 0.85);
});

test('un bajón fuerte reduce de inmediato y no vuelve a probar el nivel fallido', () => {
  const q = new Sharpness(1);
  assert.equal(q.sample(0.65, 42), 0.65);
  assert.equal(q.sample(0.65, 50), 0.65);
  assert.equal(q.sample(0.65, 24), 0.5);
  let scale = 0.5;
  for (let i = 0; i < 40; i++) scale = q.sample(scale, 60);
  assert.equal(scale, 0.6);
  assert.equal(q.sample(scale, 40), 0.6);
  assert.equal(q.sample(scale, 40), 0.5);
});

test('los píxeles extra se habilitan solo en pantallas densas y hasta Full HD', () => {
  assert.equal(maxScale(1280, 720, 2, false), 1.5);
  assert.equal(maxScale(1280, 720, 1, false), 1);
  assert.equal(maxScale(1280, 720, 2, true), 0.85);
  assert.equal(maxScale(1920, 1080, 2, false), 1);
});
