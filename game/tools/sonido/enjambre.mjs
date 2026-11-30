// Arma los sonidos de Data Center 2.0: Enjambre. Todo sale de cuentas, sin grabaciones de nadie:
//   node tools/sonido/enjambre.mjs
// deja src/assets/enjambre.wav y src/assets/enjambre-clips.ts. El resultado es siempre el mismo.
import { fileURLToPath } from 'node:url';

import { SR, TAU, reseed, rnd, buf, semi, voice, svf, noise, filter, drive, echo, room, finish, wrap, bell, thump, write } from './sinte.mjs';
export { SR };

reseed(1);
const A = 220, PENTA = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24], note = (step, base = A) => base * semi(PENTA[step]);
const S = {};

// Tiros: lo que más se repite. Cortos, redondos y con tres variantes para que no martille.
for (let v = 0; v < 3; v++) {
  const b = buf(0.09), d = [1, 0.94, 1.07][v];
  voice(b, { f0: 620 * d, f1: 260 * d, dur: 0.07, fm: 0.8, ratio: 1.5, k: 5 });
  noise(b, { f0: 3200, f1: 1400, dur: 0.03, vol: 0.35, kind: 'bp', k: 6 });
  S['fire0' + 'abc'[v]] = finish(b);
}
{ const b = buf(0.34); noise(b, { f0: 300, f1: 2400, dur: 0.26, vol: 0.8, q: 1.4, a: 0.03, k: 2.5 }); voice(b, { f0: 180, f1: 340, dur: 0.22, vol: 0.5, wave: 'tri', k: 3 }); S.fire1 = finish(room(b, 0.12, 0.3)); }
{ const b = buf(0.07); voice(b, { f0: 1250, f1: 900, dur: 0.055, fm: 0.5, ratio: 2, k: 5 }); S.fire2 = finish(b); }
{ const b = buf(0.16); voice(b, { f0: 440, f1: 200, dur: 0.07, fm: 1.2, ratio: 2, k: 4 }); voice(b, { f0: 520, f1: 240, dur: 0.07, fm: 1.2, ratio: 2, k: 4, at: 0.055, vol: 0.8 }); noise(b, { f0: 1600, f1: 600, dur: 0.05, vol: 0.3 }); S.fire3 = finish(b); }
{ const b = buf(0.05); voice(b, { f0: 760, f1: 980, dur: 0.04, k: 5 }); S.fire4 = finish(b); }
{ const b = buf(0.3); voice(b, { f0: 520, f1: 130, dur: 0.16, fm: 2, ratio: 1.5, k: 3.5 }); noise(b, { f0: 2400, f1: 500, dur: 0.1, vol: 0.5 }); thump(b, 110, 0.14, 0.5); S.fire5 = finish(room(b, 0.15, 0.3)); }

// Bajas: un chasquido húmedo, no un pitido.
for (let v = 0; v < 3; v++) {
  const b = buf(0.11), d = [1, 1.12, 0.9][v];
  voice(b, { f0: 420 * d, f1: 150 * d, dur: 0.08, k: 5 });
  noise(b, { f0: 1500 * d, f1: 350, dur: 0.06, vol: 0.7, kind: 'lp', k: 5 });
  S['die' + 'abc'[v]] = finish(b);
}
for (let v = 0; v < 2; v++) { const b = buf(0.05); noise(b, { f0: 2400 - v * 500, f1: 800, dur: 0.04, q: 1.6, k: 6 }); S['imp' + 'ab'[v]] = finish(b); }
{ const b = buf(0.75); noise(b, { f0: 1800, f1: 110, dur: 0.42, kind: 'lp', k: 3.5 }); thump(b, 95, 0.36, 1.1); noise(b, { f0: 4000, f1: 1500, dur: 0.05, vol: 0.5, kind: 'hp' }); S.boom = finish(room(drive(b, 1.6), 0.22, 0.5)); }
{ const b = buf(0.95); noise(b, { f0: 1200, f1: 70, dur: 0.5, kind: 'lp', k: 3 }); thump(b, 70, 0.5, 1.4); thump(b, 140, 0.12, 0.6); S.slam = finish(room(drive(b, 2), 0.28, 0.7)); }
{ const b = buf(0.4); bell(b, 1320, 0.22, 0.8); bell(b, 1760, 0.2, 0.5, 0.03); noise(b, { f0: 5000, f1: 3000, dur: 0.03, vol: 0.4, kind: 'hp' }); S.crit = finish(room(b, 0.2, 0.35)); }

// Cristales: una sola campana; la mesa la afina sola según la racha.
{ const b = buf(0.3); bell(b, 880, 0.2, 1); S.gem = finish(room(b, 0.16, 0.3)); }
{ const b = buf(0.9); for (let i = 0; i < 5; i++) bell(b, 1760 * semi([0, 7, 12, 15, 19][i]), 0.3, 0.5, i * 0.045); noise(b, { f0: 7000, f1: 9000, dur: 0.35, vol: 0.12, kind: 'hp', a: 0.05, k: 2 }); S.gemBig = finish(room(b, 0.3, 0.6)); }
{ const b = buf(0.6); bell(b, note(2, 440), 0.22, 0.8); bell(b, note(5, 440), 0.3, 0.8, 0.11); S.heal = finish(room(b, 0.25, 0.5)); }
{ const b = buf(0.3); voice(b, { f0: 240, f1: 85, dur: 0.22, wave: 'tri', k: 3.5 }); noise(b, { f0: 900, f1: 200, dur: 0.16, vol: 0.8, kind: 'lp' }); S.hurt = finish(drive(b, 2.2)); }
{ const b = buf(0.26); noise(b, { f0: 500, f1: 3600, dur: 0.17, q: 1.2, a: 0.02, k: 2.5 }); voice(b, { f0: 240, f1: 700, dur: 0.12, vol: 0.3, k: 3 }); S.dash = finish(room(b, 0.12, 0.25)); }
{ const b = buf(0.2); noise(b, { f0: 3800, f1: 1600, dur: 0.12, q: 2.5, k: 3 }); for (let i = 0; i < b.length; i++) b[i] *= 0.55 + 0.45 * Math.sign(Math.sin((TAU * 95 * i) / SR)); voice(b, { f0: note(7), f1: note(2), dur: 0.1, vol: 0.5, fm: 2.5, ratio: 3, k: 4 }); S.zap = finish(b); }
{ const b = buf(0.3); for (const at of [0, 0.13]) voice(b, { f0: note(5), dur: 0.09, at, fm: 1, ratio: 2, fmk: 2, k: 2.5, a: 0.006 }); S.warn = finish(b); }
{ const b = buf(1.9); noise(b, { f0: 200, f1: 4200, dur: 0.75, q: 1.6, a: 0.3, k: 0.5 }); voice(b, { f0: 110, f1: 440, dur: 0.75, wave: 'saw', vol: 0.5, a: 0.3, k: 0.5 }); thump(b, 80, 0.6, 1.3, 0.72); noise(b, { f0: 2500, f1: 150, dur: 0.6, kind: 'lp', vol: 0.8, at: 0.72 }); S.phase = finish(room(drive(b, 1.5), 0.3, 0.9)); }
{ const b = buf(0.2); noise(b, { f0: 800, f1: 5200, dur: 0.12, q: 1.5, a: 0.01, k: 3 }); S.slash = finish(b); }
{ const b = buf(0.4); voice(b, { f0: note(9), f1: note(0), dur: 0.24, fm: 2.2, ratio: 2, fmk: 2, k: 3 }); voice(b, { f0: note(4, 110), f1: note(0, 110), dur: 0.24, wave: 'tri', vol: 0.6, k: 3 }); S.laser = finish(room(b, 0.15, 0.3)); }
{ const b = buf(0.25); bell(b, note(5, 440), 0.07, 0.8); bell(b, note(7, 440), 0.12, 0.8, 0.06); S.mark = finish(b); }
{ const b = buf(0.45); thump(b, 120, 0.3, 1); noise(b, { f0: 400, f1: 2000, dur: 0.22, vol: 0.4, q: 1.2, a: 0.02 }); S.pulse = finish(room(b, 0.18, 0.4)); }

// Lo que importa: afinado, con sala y con cuerpo.
{ const b = buf(1.6); for (let i = 0; i < 4; i++) bell(b, note(i * 2, 440), 0.34, 0.7, i * 0.075); for (const st of [0, 4, 7]) voice(b, { f0: note(0, 220) * semi(st), dur: 0.9, vol: 0.16, wave: 'saw', a: 0.05, k: 2.5, at: 0.22 }); thump(b, 110, 0.3, 0.5); S.level = finish(room(b, 0.3, 0.9)); }
for (let r = 0; r < 4; r++) {
  const steps = [[5], [5, 7], [5, 7, 9], [3, 5, 7, 9, 10]][r], b = buf(0.7 + r * 0.25);
  steps.forEach((st, i) => bell(b, note(st, 440), 0.24 + r * 0.07, 0.8, i * 0.07));
  if (r >= 2) for (const st of [0, 7]) voice(b, { f0: note(0, 220) * semi(st), dur: 0.6 + r * 0.1, vol: 0.14, wave: 'saw', a: 0.04, k: 2.5 });
  if (r >= 3) { noise(b, { f0: 5000, f1: 8500, dur: 0.6, vol: 0.12, kind: 'hp', at: 0.2, a: 0.1, k: 2 }); thump(b, 110, 0.4, 0.7); }
  S['pick' + r] = finish(room(b, 0.22 + r * 0.04, 0.5 + r * 0.15));
}
{ const b = buf(0.9); for (let i = 0; i < 3; i++) bell(b, note(4 + i * 2, 440), 0.22, 0.8, i * 0.09); S.secret = finish(room(b, 0.3, 0.7)); }
{ const b = buf(1); for (let i = 0; i < 3; i++) { voice(b, { f0: note(3), f1: note(2), dur: 0.17, at: i * 0.22, wave: 'saw', vol: 0.6, a: 0.01, k: 1.5 }); voice(b, { f0: note(3, 440), f1: note(2, 440), dur: 0.17, at: i * 0.22, fm: 1, ratio: 2, fmk: 1, k: 1.5, vol: 0.5 }); } S.alarm = finish(room(filter(b, 'lp', 3200), 0.2, 0.5)); }
{ const b = buf(2.4); for (const [f, at] of [[82, 0], [123, 0.05], [164, 0.1]]) voice(b, { f0: f * 2, f1: f, dur: 1.1, at, wave: 'saw', vol: 0.5, a: 0.03, k: 2 }); noise(b, { f0: 400, f1: 80, dur: 1.2, kind: 'lp', vol: 0.9, k: 2.5 }); thump(b, 75, 0.7, 1.4); for (let i = 0; i < 3; i++) voice(b, { f0: note(3), f1: note(2), dur: 0.17, at: 0.5 + i * 0.22, wave: 'saw', vol: 0.45, a: 0.01, k: 1.5 }); S.boss = finish(room(drive(b, 1.8), 0.3, 1.1)); }
{ const b = buf(1.5); voice(b, { f0: 110, f1: 880, dur: 0.38, wave: 'saw', vol: 0.6, a: 0.05, k: 0.5 }); noise(b, { f0: 300, f1: 5200, dur: 0.4, q: 1.4, a: 0.1, k: 0.6 }); thump(b, 85, 0.55, 1.4, 0.34); noise(b, { f0: 3000, f1: 200, dur: 0.5, kind: 'lp', at: 0.34 }); for (let i = 0; i < 3; i++) bell(b, note(4 + i * 2, 440), 0.3, 0.35, 0.36 + i * 0.05); S.ult = finish(room(drive(b, 1.5), 0.28, 0.8)); }
{ const b = buf(0.3); for (const [at, f] of [[0, 620], [0.1, 560]]) voice(b, { f0: f, f1: f * 0.6, dur: 0.1, at, fm: 3.5, ratio: 1, fmk: 1, k: 2, a: 0.008 }); S.quack = finish(filter(b, 'bp', 1300, 1.2)); }
{ const b = buf(2.2); for (let i = 0; i < 7; i++) bell(b, note(i + 2, 440), 0.4, 0.7, i * 0.11); for (const st of [0, 4, 7, 12]) voice(b, { f0: 220 * semi(st + 3), dur: 1.2, at: 0.66, vol: 0.14, wave: 'saw', a: 0.05, k: 2 }); thump(b, 130, 0.4, 0.6, 0.66); S.win = finish(room(b, 0.32, 1.1)); }
{ const b = buf(1.6); for (let i = 0; i < 4; i++) { voice(b, { f0: note(6 - i * 2), f1: note(6 - i * 2) * 0.94, dur: 0.4, at: i * 0.17, wave: 'saw', vol: 0.5, a: 0.02, k: 2.5 }); voice(b, { f0: note(6 - i * 2, 110), dur: 0.4, at: i * 0.17, wave: 'tri', vol: 0.5, k: 2.5 }); } S.lose = finish(room(filter(b, 'lp', 1800), 0.3, 1)); }

// La música: una vuelta de 32 pasos por modo. Colchón de acordes, bajo redondo y un motivo de campanas; la del jefe aprieta.
function song(step, boss) {
  const len = Math.round(step * 32 * SR), b = buf(step * 32 + 2.5);
  const chords = boss ? [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-5, -1, 2]] : [[0, 3, 7, 10], [-4, 0, 3, 7], [-7, -4, 0, 3], [-5, -2, 2, 5]];
  const pad = buf(step * 32 + 2.5);
  chords.forEach((ch, c) => {
    for (const st of ch) for (const det of [-0.06, 0.06]) voice(pad, { f0: 220 * semi(st + det), dur: step * 8 + 0.5, at: c * 8 * step, vol: boss ? 0.09 : 0.11, wave: 'saw', a: boss ? 0.05 : 0.5, k: 1.2, hold: step * 4 });
    const root = 110 * semi(ch[0] + (ch[0] < -5 ? 12 : 0));
    const line = boss ? [0, 0, 12, 0, 7, 0, 12, 10] : [0, -1, 0, -1, 7, -1, 0, 5];
    line.forEach((st, i) => { if (st >= 0) { voice(b, { f0: root * semi(st), dur: boss ? 0.17 : 0.3, at: (c * 8 + i) * step, vol: boss ? 0.5 : 0.36, fm: boss ? 1.6 : 0.9, ratio: 1, fmk: 4, k: 3.5 }); voice(b, { f0: root * semi(st) * 2, dur: 0.12, at: (c * 8 + i) * step, vol: 0.1, wave: 'tri', k: 5 }); } });
    const tune = boss ? [12, -1, 15, 12, -1, 19, 15, -1] : [-1, -1, 12, -1, -1, 15, -1, 10];
    tune.forEach((st, i) => { if (st >= 0 && (boss || c % 2 === 0)) bell(b, 440 * semi(ch[0] + st), 0.3, boss ? 0.1 : 0.12, (c * 8 + i) * step); });
  });
  filter(pad, 'lp', boss ? 1500 : 950, 0.8);
  for (let i = 0; i < b.length; i++) b[i] += pad[i];
  for (let n = 0; n < 32; n++) {
    const at = n * step;
    if (boss) {
      if (n % 4 === 0) { thump(b, 75, 0.14, 0.75, at); noise(b, { f0: 3000, f1: 800, dur: 0.012, vol: 0.2, at }); }
      if (n % 8 === 4) noise(b, { f0: 1800, f1: 900, dur: 0.11, vol: 0.3, at, q: 0.8 });
      if (n % 2 === 1) noise(b, { f0: 7000, f1: 6000, dur: 0.03, vol: 0.09, kind: 'hp', at });
    } else if (n % 4 === 2) noise(b, { f0: 6500, f1: 5000, dur: 0.04, vol: 0.035, kind: 'hp', at });
  }
  echo(b, step * 3, 0.3, boss ? 0.12 : 0.22);
  return finish(wrap(room(b, boss ? 0.14 : 0.26, boss ? 0.6 : 1.3), len), 0.8);
}
S.music1 = song(0.27, false);
S.music2 = song(0.19, true);

export const SOUNDS = S;

if (process.argv[1] === fileURLToPath(import.meta.url)) write('enjambre', S);
