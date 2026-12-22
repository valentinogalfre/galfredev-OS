import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIPS as enjambre } from './assets/enjambre-clips.ts';
import { CLIPS as kermes, HUELLA as huellaKermes } from './assets/kermes-clips.ts';
import { CLIPS as futbol } from './assets/futbol-clips.ts';
import { CLIPS as corte, HUELLA as huellaCorte } from './assets/corte-clips.ts';
import { CLIPS as premio, HUELLA as huellaPremio } from './assets/premio-clips.ts';
import { CLIPS as patas, HUELLA as huellaPatas } from './assets/patas-clips.ts';
// @ts-expect-error: las herramientas que arman los archivos son JavaScript suelto, sin tipos.
import { SOUNDS, SR } from '../tools/sonido/enjambre.mjs';
// @ts-expect-error: ídem.
import { BANKS } from '../tools/sonido/juegos.mjs';
// @ts-expect-error: ídem.
import { SONIDOS as bancoCorte } from '../tools/sonido/corte.mjs';
// @ts-expect-error: ídem.
import { SONIDOS as bancoPatas } from '../tools/sonido/patas.mjs';
// @ts-expect-error: ídem.
import { SONIDOS as bancoKermes } from '../tools/sonido/kermes.mjs';
// @ts-expect-error: ídem.
import { SONIDOS as bancoPremio } from '../tools/sonido/premio.mjs';
// @ts-expect-error: ídem.
import { lay } from '../tools/sonido/sinte.mjs';

type Bank = Record<string, Float32Array>;
const GAMES: [string, Record<string, readonly [number, number]>, Bank][] = [
  ['enjambre', enjambre, SOUNDS as Bank],
  ['futbol', futbol, (BANKS as Record<string, Bank>).futbol],
];

/** Los que van comprimidos: en vez de comparar muestra por muestra, se compara la huella de lo que se comprimió. */
const COMPRIMIDOS: [string, Record<string, readonly [number, number]>, Bank, string][] = [
  ['corte', corte, bancoCorte as Bank, huellaCorte],
  ['patas', patas, bancoPatas as Bank, huellaPatas],
  ['kermes', kermes, bancoKermes as Bank, huellaKermes],
  ['premio', premio, bancoPremio as Bank, huellaPremio],
];

/** Cuánto dura un archivo Ogg: la última página dice cuántas muestras hubo hasta ahí. */
function largoOgg(b: Buffer): number {
  const at = b.lastIndexOf('OggS');
  return Number(b.readBigInt64LE(at + 6)) / b.readUInt32LE(b.indexOf('vorbis') + 11);
}

for (const [game, clips, sounds, huella] of COMPRIMIDOS) describe(`el archivo de ${game}`, () => {
  it('es el que arma la herramienta, y le entran todos los sonidos', () => {
    const { clips: tabla, hash, total } = lay(sounds), ogg = readFileSync(new URL(`./assets/${game}.ogg`, import.meta.url));
    assert.equal(huella, hash, `rehacelo con node tools/sonido/${game}.mjs`);
    assert.deepEqual(clips, tabla);
    assert.ok(Math.abs(largoOgg(ogg) - total / SR) < 0.05, `${largoOgg(ogg)} s y tendrían que ser ${total / SR}`);
    assert.ok(ogg.length < 600 * 1024, `pesa ${ogg.length}`);
  });
});

for (const [game, clips, sounds] of GAMES) describe(`los sonidos de ${game}`, () => {
  const wav = readFileSync(new URL(`./assets/${game}.wav`, import.meta.url));
  const seconds = (wav.length - 44) / 2 / SR;

  it('el archivo es el que arma la herramienta: cada sonido está, entero y en su lugar', () => {
    assert.deepEqual(Object.keys(clips), Object.keys(sounds));
    for (const [name, [from, length]] of Object.entries(clips)) {
      assert.equal(Math.round(length * SR), sounds[name].length, name);
      assert.ok(from + length <= seconds + 1e-6, name);
      const at = 44 + Math.round(from * SR) * 2;
      for (const i of [0, sounds[name].length >> 1, sounds[name].length - 1]) assert.equal(wav.readInt16LE(at + i * 2), Math.round(sounds[name][i] * 32767) + 0, name);
    }
  });

});

for (const [game, , sounds] of [...GAMES, ...COMPRIMIDOS]) describe(`cómo suena ${game}`, () => {
  it('ninguno satura, ninguno queda mudo y los que no dan vueltas terminan en silencio', () => {
    for (const [name, data] of Object.entries(sounds)) {
      let peak = 0, sum = 0;
      for (const x of data) { assert.ok(Number.isFinite(x), name); peak = Math.max(peak, Math.abs(x)); sum += x * x; }
      assert.ok(peak <= 0.91 && peak > 0.5, `${name} pico ${peak}`);
      assert.ok(Math.sqrt(sum / data.length) > 0.02, `${name} mudo`);
      if (!name.startsWith('music')) assert.ok(Math.abs(data[data.length - 1]) < 0.01, `${name} corta en seco`);
    }
  });

  it('la música empalma: el final de la vuelta sigue en el principio sin salto', () => {
    for (const name of Object.keys(sounds).filter((k) => k.startsWith('music'))) {
      const data = sounds[name];
      let step = 0;
      for (let i = 1; i < data.length; i++) step = Math.max(step, Math.abs(data[i] - data[i - 1]));
      assert.ok(Math.abs(data[0] - data[data.length - 1]) <= step, name);
    }
  });
});
