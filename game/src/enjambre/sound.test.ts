import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIPS } from '../assets/enjambre-clips.ts';
// @ts-expect-error: la herramienta que arma el archivo es JavaScript suelto, sin tipos.
import { SOUNDS, SR } from '../../tools/sonido/enjambre.mjs';

describe('los sonidos de Enjambre', () => {
  const wav = readFileSync(new URL('../assets/enjambre.wav', import.meta.url));
  const seconds = (wav.length - 44) / 2 / SR;

  it('el archivo es el que arma la herramienta: cada sonido está, entero y en su lugar', () => {
    const sounds = SOUNDS as Record<string, Float32Array>;
    assert.deepEqual(Object.keys(CLIPS), Object.keys(sounds));
    for (const [name, [from, length]] of Object.entries(CLIPS)) {
      assert.equal(Math.round(length * SR), sounds[name].length, name);
      assert.ok(from + length <= seconds + 1e-6, name);
      const at = 44 + Math.round(from * SR) * 2;
      for (const i of [0, sounds[name].length >> 1, sounds[name].length - 1]) assert.equal(wav.readInt16LE(at + i * 2), Math.round(sounds[name][i] * 32767) + 0, name);
    }
  });

  it('ninguno satura, ninguno queda mudo y los que no dan vueltas terminan en silencio', () => {
    for (const [name, data] of Object.entries(SOUNDS as Record<string, Float32Array>)) {
      let peak = 0, sum = 0;
      for (const x of data) { assert.ok(Number.isFinite(x), name); peak = Math.max(peak, Math.abs(x)); sum += x * x; }
      assert.ok(peak <= 0.91 && peak > 0.5, `${name} pico ${peak}`);
      assert.ok(Math.sqrt(sum / data.length) > 0.02, `${name} mudo`);
      if (!name.startsWith('music')) assert.ok(Math.abs(data[data.length - 1]) < 0.01, `${name} corta en seco`);
    }
  });

  it('la música empalma: el final de la vuelta sigue en el principio sin salto', () => {
    for (const name of ['music1', 'music2']) {
      const data = (SOUNDS as Record<string, Float32Array>)[name];
      let step = 0;
      for (let i = 1; i < data.length; i++) step = Math.max(step, Math.abs(data[i] - data[i - 1]));
      assert.ok(Math.abs(data[0] - data[data.length - 1]) <= step, name);
    }
  });
});
