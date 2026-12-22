// Arma los sonidos del Picadito. Todo sale de cuentas, sin grabaciones de nadie:
//   node tools/sonido/juegos.mjs
// deja src/assets/futbol.wav con su tabla al lado. El resultado es siempre el mismo.
import { fileURLToPath } from 'node:url';
import { SR, TAU, reseed, buf, semi, voice, noise, filter, room, finish, wrap, bell, thump, write } from './sinte.mjs';

export { SR };
const C5 = 523.25;
/** Un sonido: [seconds] de lugar, lo que se le pone adentro y la sala que lo rodea. */
const make = (seconds, fill, mix = 0.16, time = 0.4) => { const b = buf(seconds); fill(b); return finish(mix > 0 ? room(b, mix, time) : b); };
/** Madera o chapa: un golpe seco con su resonancia. */
const knock = (b, f, vol = 1, at = 0, dur = 0.09) => { voice(b, { f0: f, f1: f * 0.8, dur, vol, at, fm: 1.2, ratio: 2.76, fmk: 9, k: 6, a: 0.001 }); noise(b, { f0: f * 3, f1: f * 1.5, dur: 0.02, vol: vol * 0.5, at, q: 1.2, k: 6 }); };
/** Metal de bronce: parciales que no son múltiplos, como una campana de verdad. */
const brass = (b, f, dur, vol = 1, at = 0) => { for (const [r, v, k] of [[1, 1, 3], [2.0, 0.5, 4], [2.76, 0.4, 5], [5.4, 0.22, 7], [8.9, 0.1, 9]]) voice(b, { f0: f * r, dur, vol: vol * v, at, k, a: 0.002 }); };
/** Una trompeta de banda: sierra redondeada con vibrato y su octava abajo. */
const horn = (b, f, dur, vol = 1, at = 0) => { voice(b, { f0: f, dur, vol, at, wave: 'saw', a: 0.025, k: 1.2, hold: dur * 0.6, vib: 0.006, vibHz: 5.5 }); voice(b, { f0: f / 2, dur, vol: vol * 0.6, at, wave: 'tri', a: 0.02, k: 1.2, hold: dur * 0.6 }); };
/** Gente: ruido con dos formantes que respira. */
const crowd = (b, dur, vol = 1, at = 0, lift = 1) => {
  noise(b, { f0: 700 * lift, f1: 1100 * lift, dur, vol, at, q: 0.6, a: dur * 0.15, k: 1.6, hold: dur * 0.35 });
  noise(b, { f0: 2200 * lift, f1: 2900 * lift, dur, vol: vol * 0.45, at: at + 0.03, q: 0.8, a: dur * 0.2, k: 1.8, hold: dur * 0.3 });
};

// ───────────────────────── Picadito ─────────────────────────
reseed(37);
const F = {};
/** El silbato del árbitro: un soplido angosto con la bolita adentro, que es lo que lo hace trinar. */
const whistle = (b, dur, at = 0, vol = 1) => {
  const w = buf(dur + 0.03);
  voice(w, { f0: 2850, f1: 2780, dur, a: 0.012, k: 0.6, hold: dur * 0.8, vib: 0.012, vibHz: 38 });
  voice(w, { f0: 3120, f1: 3050, dur, vol: 0.5, a: 0.012, k: 0.6, hold: dur * 0.8, vib: 0.012, vibHz: 38 });
  noise(w, { f0: 2900, dur, vol: 0.9, q: 9, a: 0.01, k: 0.6, hold: dur * 0.8 });
  for (let i = 0; i < w.length; i++) w[i] *= 0.72 + 0.28 * Math.sin((TAU * 38 * i) / SR);
  const o = Math.floor(at * SR);
  for (let i = 0; i < w.length && o + i < b.length; i++) b[o + i] += w[i] * vol;
};
F.whistle = make(0.45, (b) => whistle(b, 0.24), 0.12, 0.35);
F.whistleLong = make(0.85, (b) => whistle(b, 0.6), 0.14, 0.4);
// La pelota: el cuero suena a golpe sordo con un chasquido arriba. La mesa la afina según la fuerza.
F.kick = make(0.3, (b) => { thump(b, 105, 0.13, 1.2); noise(b, { f0: 1700, f1: 500, dur: 0.05, vol: 0.7, kind: 'lp', k: 5 }); noise(b, { f0: 3500, dur: 0.012, vol: 0.3, q: 1.5 }); }, 0.1, 0.25);
F.post = make(0.8, (b) => { voice(b, { f0: 830, f1: 810, dur: 0.5, fm: 1.8, ratio: 2.76, fmk: 6, k: 4, a: 0.001 }); voice(b, { f0: 1245, dur: 0.35, vol: 0.5, k: 5 }); voice(b, { f0: 2210, dur: 0.2, vol: 0.25, k: 7 }); thump(b, 140, 0.06, 0.5); }, 0.2, 0.5);
F.save = make(0.5, (b) => { thump(b, 150, 0.1, 1); noise(b, { f0: 1300, f1: 600, dur: 0.07, vol: 0.7, q: 0.8, k: 5 }); crowd(b, 0.35, 0.35, 0.06, 0.9); }, 0.14, 0.3);
F.goal = make(3, (b) => {
  crowd(b, 2.6, 1); crowd(b, 2.3, 0.7, 0.1, 1.3); crowd(b, 2.4, 0.5, 0.05, 0.7);
  [0, 4, 7, 12].forEach((n, i) => horn(b, C5 * semi(n), i === 3 ? 0.7 : 0.14, 0.4, 0.05 + i * 0.1));
  thump(b, 90, 0.2, 0.8, 0.02); thump(b, 90, 0.2, 0.6, 0.35);
}, 0.24, 0.8);
F.golden = make(1.8, (b) => { [0, 4, 7, 12].forEach((n, i) => { brass(b, 440 * semi(n), 0.7, 0.6, i * 0.08); horn(b, 440 * semi(n), 0.3, 0.3, i * 0.08); }); noise(b, { f0: 6000, f1: 9000, dur: 0.6, vol: 0.12, kind: 'hp', at: 0.3, k: 2.5 }); }, 0.26, 0.9);
F.tick = make(0.14, (b) => knock(b, 700, 1, 0, 0.06), 0.08, 0.2);
F.tickUrgent = make(0.2, (b) => { knock(b, 990, 1, 0, 0.08); bell(b, 1980, 0.08, 0.3); }, 0.1, 0.2);
F.victory = make(3.4, (b) => {
  for (const [n, at, dur] of [[0, 0, 0.14], [4, 0.16, 0.14], [7, 0.32, 0.14], [12, 0.48, 0.4], [7, 0.9, 0.14], [12, 1.06, 1]]) { horn(b, C5 * semi(n), dur, 0.6, at); horn(b, C5 * semi(n) * 1.25, dur, 0.25, at); thump(b, 98, 0.12, 0.5, at); }
  crowd(b, 2.4, 0.5, 0.4); crowd(b, 2, 0.3, 0.6, 1.3);
}, 0.24, 0.8);
export const FUTBOL = F;

export const BANKS = { futbol: F };
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [name, S] of Object.entries(BANKS)) write(name, S);

