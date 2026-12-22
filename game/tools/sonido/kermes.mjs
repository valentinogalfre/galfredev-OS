// Los sonidos de Noche de Kermés. Todo sale de cuentas, sin grabaciones de nadie:
//   node tools/sonido/kermes.mjs
import { fileURLToPath } from 'node:url';
import { SR, reseed, rnd, buf, semi, voice, noise, filter, drive, room, finish, wrap, bell, thump, writeOgg } from './sinte.mjs';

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

reseed(11);
const K = {};
K.clack = make(0.08, (b) => knock(b, 1500, 1, 0, 0.04), 0.08, 0.2);
K.land = make(1.3, (b) => [0, 4, 7, 12].forEach((n, i) => bell(b, C5 * semi(n), 0.6, 0.8, i * 0.08)), 0.22, 0.6);
K.coin = make(0.5, (b) => { brass(b, 2350, 0.3, 0.7); brass(b, 3140, 0.35, 0.6, 0.06); }, 0.12, 0.3);
K.ready = make(0.3, (b) => { bell(b, 660, 0.14, 0.8); bell(b, 880, 0.18, 0.8, 0.07); }, 0.12, 0.3);
K.steal = make(0.9, (b) => { noise(b, { f0: 2400, f1: 500, dur: 0.26, vol: 0.8, q: 1.4, a: 0.02, k: 2.5 }); voice(b, { f0: 760, f1: 190, dur: 0.3, vol: 0.5, wave: 'tri', k: 2.5, vib: 0.02, vibHz: 14 }); brass(b, 2350, 0.25, 0.5, 0.3); brass(b, 1760, 0.3, 0.5, 0.38); }, 0.16);
K.shield = make(0.8, (b) => { knock(b, 420, 1); brass(b, 620, 0.5, 0.7, 0.01); voice(b, { f0: 400, f1: 760, dur: 0.22, vol: 0.4, at: 0.08, k: 3 }); }, 0.2, 0.5);
K.prize = make(0.9, (b) => { bell(b, 784, 0.3, 0.8); bell(b, 1175, 0.5, 0.8, 0.09); bell(b, 1568, 0.5, 0.4, 0.18); }, 0.22, 0.6);
K.whoosh = make(0.8, (b) => noise(b, { f0: 250, f1: 1500, dur: 0.6, q: 0.8, a: 0.25, k: 2.5 }), 0.1);
K.count = make(0.25, (b) => knock(b, 880, 1, 0, 0.12), 0.12, 0.3);
K.go = make(0.8, (b) => { brass(b, 1320, 0.55, 0.8); bell(b, 2640, 0.4, 0.3); noise(b, { f0: 5000, f1: 2500, dur: 0.15, vol: 0.2, kind: 'hp' }); }, 0.2, 0.5);
K.end = make(1.3, (b) => { brass(b, 880, 0.9, 0.8); brass(b, 660, 0.9, 0.7, 0.16); }, 0.25, 0.7);
K.leader = make(0.8, (b) => [0, 5, 9].forEach((n, i) => { bell(b, 659 * semi(n), 0.3, 0.7, i * 0.07); horn(b, 659 * semi(n), 0.12, 0.25, i * 0.07); }), 0.18, 0.5);
K.fanfare = make(3.6, (b) => {
  for (const [n, at, dur] of [[0, 0, 0.14], [0, 0.15, 0.14], [0, 0.3, 0.14], [0, 0.45, 0.4], [-4, 0.86, 0.4], [-2, 1.27, 0.4], [0, 1.68, 0.26], [-2, 1.95, 0.12], [0, 2.08, 0.9]]) {
    horn(b, C5 * semi(n), dur, 0.6, at); horn(b, C5 * semi(n) * 1.5, dur, 0.3, at); thump(b, 98, 0.12, 0.5, at);
  }
  noise(b, { f0: 6000, f1: 3000, dur: 0.6, vol: 0.25, kind: 'hp', at: 2.08, k: 3 });
}, 0.24, 0.8);
K.firework = make(2.2, (b) => {
  voice(b, { f0: 400, f1: 1700, dur: 0.5, vol: 0.2, k: 0.5, a: 0.1, vib: 0.03, vibHz: 20 }); noise(b, { f0: 1500, f1: 4000, dur: 0.5, vol: 0.12, q: 3, a: 0.2, k: 0.5 });
  thump(b, 70, 0.5, 1.2, 0.5); noise(b, { f0: 3000, f1: 300, dur: 0.5, vol: 0.9, kind: 'lp', at: 0.5, k: 3 });
  for (let i = 0; i < 22; i++) noise(b, { f0: 5000 + (i % 5) * 600, dur: 0.03, vol: 0.28 * (1 - i / 26), at: 0.62 + i * 0.045 + (i % 3) * 0.012, q: 3, k: 5 });
}, 0.3, 1.1);
K.cheer = make(1.8, (b) => { crowd(b, 1.4, 1); crowd(b, 1.2, 0.6, 0.12, 1.25); for (let i = 0; i < 9; i++) noise(b, { f0: 1800 + (i % 4) * 300, dur: 0.02, vol: 0.5, at: 0.15 + i * 0.11 + (i % 2) * 0.03, q: 2, k: 6 }); }, 0.22, 0.6);
K.throw = make(0.25, (b) => noise(b, { f0: 900, f1: 2600, dur: 0.14, q: 1.5, a: 0.04, k: 3 }), 0.06);
K.can = make(0.4, (b) => { voice(b, { f0: 1300, f1: 1100, dur: 0.16, fm: 2.2, ratio: 3.37, fmk: 10, k: 6, a: 0.001 }); noise(b, { f0: 3800, f1: 2200, dur: 0.07, vol: 0.6, q: 2.5, k: 5 }); voice(b, { f0: 2950, dur: 0.1, vol: 0.25, k: 7 }); }, 0.14, 0.3);
K.canGold = make(1.1, (b) => { voice(b, { f0: 1900, f1: 1700, dur: 0.16, fm: 2, ratio: 3.37, fmk: 10, k: 6, a: 0.001 }); bell(b, 2637, 0.5, 0.7, 0.05); bell(b, 3136, 0.6, 0.6, 0.12); bell(b, 3951, 0.6, 0.35, 0.19); }, 0.24, 0.6);
K.miss = make(0.25, (b) => { thump(b, 150, 0.1, 0.8); noise(b, { f0: 500, f1: 200, dur: 0.08, vol: 0.5, kind: 'lp' }); }, 0.08);
K.thud = make(0.6, (b) => { thump(b, 85, 0.3, 1.3); knock(b, 260, 0.7); noise(b, { f0: 900, f1: 200, dur: 0.12, vol: 0.6, kind: 'lp', k: 5 }); }, 0.16, 0.4);
// La pesa que sube por la torre: la mesa la afina según la fuerza del golpe.
K.rise = make(0.7, (b) => { voice(b, { f0: 300, f1: 900, dur: 0.45, vol: 0.6, wave: 'tri', a: 0.02, k: 1.5 }); noise(b, { f0: 2000, f1: 5000, dur: 0.45, vol: 0.2, q: 4, a: 0.05, k: 1.5 }); }, 0.1);
K.bell = make(2, (b) => { brass(b, 1318, 1.6, 1); noise(b, { f0: 6000, dur: 0.02, vol: 0.4, kind: 'hp' }); }, 0.28, 1);
K.plant = make(0.4, (b) => { knock(b, 523, 0.9); knock(b, 392, 0.8, 0.08); }, 0.12, 0.3);
K.bump = make(0.35, (b) => { thump(b, 170, 0.14, 0.8); noise(b, { f0: 1400, f1: 500, dur: 0.07, vol: 0.5, q: 0.9, k: 5 }); voice(b, { f0: 230, f1: 300, dur: 0.12, vol: 0.3, at: 0.03, wave: 'tri', k: 4, vib: 0.03, vibHz: 28 }); }, 0.1, 0.3);
K.bumpBig = make(0.6, (b) => { thump(b, 110, 0.26, 1.3); noise(b, { f0: 1800, f1: 300, dur: 0.14, vol: 0.8, kind: 'lp', k: 4 }); voice(b, { f0: 180, f1: 260, dur: 0.2, vol: 0.35, at: 0.04, wave: 'tri', k: 3, vib: 0.04, vibHz: 24 }); brass(b, 700, 0.2, 0.2); }, 0.18, 0.4);
K.ram = make(0.45, (b) => { voice(b, { f0: 180, f1: 620, dur: 0.2, vol: 0.5, wave: 'saw', a: 0.02, k: 1.5 }); noise(b, { f0: 600, f1: 2800, dur: 0.22, vol: 0.5, q: 1.5, a: 0.04, k: 2 }); }, 0.1);
K.fall = make(1.2, (b) => { voice(b, { f0: 950, f1: 130, dur: 0.6, vol: 0.6, k: 0.8, a: 0.03, vib: 0.02, vibHz: 9 }); thump(b, 90, 0.2, 1, 0.56); noise(b, { f0: 600, f1: 200, dur: 0.2, vol: 0.6, kind: 'lp', at: 0.56 }); }, 0.14);
K.crack = make(0.9, (b) => { for (let i = 0; i < 7; i++) knock(b, 300 + (i % 3) * 170, 0.8 - i * 0.07, i * 0.035 + (i % 2) * 0.01, 0.06); thump(b, 80, 0.4, 1, 0.05); noise(b, { f0: 2000, f1: 200, dur: 0.4, vol: 0.5, kind: 'lp', at: 0.05, k: 3 }); }, 0.18, 0.5);
const quack = (f) => make(0.45, (b) => { for (const at of [0, 0.14]) { const q = buf(0.16); voice(q, { f0: f * (at ? 0.95 : 1), f1: f * 0.68, dur: 0.13, wave: 'saw', a: 0.008, k: 2 }); filter(q, 'bp', f * 2.4, 2.2); for (let i = 0; i < q.length && Math.floor(at * SR) + i < b.length; i++) b[Math.floor(at * SR) + i] += q[i]; } }, 0.08, 0.25);
K.quackGood = quack(620);
K.quackBad = quack(360);
K.splash = make(0.55, (b) => { noise(b, { f0: 2600, f1: 700, dur: 0.3, q: 0.7, a: 0.01, k: 3 }); voice(b, { f0: 520, f1: 180, dur: 0.1, vol: 0.5, k: 4 }); for (let i = 0; i < 5; i++) voice(b, { f0: 900 + i * 260, f1: 1400 + i * 300, dur: 0.035, vol: 0.25, at: 0.12 + i * 0.05, k: 4 }); }, 0.14, 0.3);
K.sit = make(0.25, (b) => { thump(b, 190, 0.09, 0.9); noise(b, { f0: 1200, f1: 600, dur: 0.05, vol: 0.5, q: 0.9 }); knock(b, 330, 0.4, 0.02, 0.05); }, 0.08, 0.2);
K.trip = make(0.6, (b) => { voice(b, { f0: 620, f1: 170, dur: 0.3, vol: 0.6, wave: 'tri', k: 1.5, vib: 0.03, vibHz: 16 }); thump(b, 120, 0.14, 0.9, 0.24); noise(b, { f0: 700, f1: 300, dur: 0.12, vol: 0.5, kind: 'lp', at: 0.24 }); }, 0.1);
K.lose = make(1, (b) => { horn(b, 392, 0.28, 0.6); horn(b, 311, 0.28, 0.6, 0.26); voice(b, { f0: 262, f1: 175, dur: 0.4, vol: 0.6, at: 0.52, wave: 'saw', a: 0.02, k: 1.5, vib: 0.02, vibHz: 6 }); }, 0.18, 0.5);
K.ring = make(0.9, (b) => { brass(b, 2093, 0.6, 0.9); bell(b, 3135, 0.4, 0.4, 0.02); }, 0.22, 0.6);
K.ringBonus = make(1.3, (b) => { brass(b, 2093, 0.6, 0.8); [0, 4, 7, 12].forEach((n, i) => bell(b, 1046 * semi(n), 0.4, 0.6, 0.1 + i * 0.06)); }, 0.24, 0.7);
K.slap = make(0.3, (b) => { noise(b, { f0: 2400, f1: 900, dur: 0.06, q: 0.9, k: 5 }); thump(b, 200, 0.1, 0.5, 0.005); }, 0.1, 0.25);
K.feint = make(0.3, (b) => { voice(b, { f0: 600, f1: 920, dur: 0.07, vol: 0.7, wave: 'tri', k: 2 }); voice(b, { f0: 920, f1: 600, dur: 0.08, vol: 0.7, at: 0.07, wave: 'tri', k: 2 }); }, 0.08);

/** La calesita: un organito a vapor con su bajo de vals, que da vueltas sin costura. */
const TUNE = [[3, 1], [7, 1], [10, 1], [7, 1], [12, 2], [10, 2], [8, 1], [5, 1], [8, 1], [12, 1], [10, 2], [7, 2], [3, 1], [7, 1], [10, 1], [15, 1], [14, 2], [12, 2], [10, 1], [8, 1], [7, 1], [5, 1], [3, 3], [-99, 1]];
const BASS = [3, 3, 8, 3, 3, 3, 10, 3, 3, 3, 8, 3, 3, 3, 10, 3];
function calesita(step) {
  const len = Math.round(32 * step * SR), b = buf(32 * step + 1.2);
  let at = 0;
  for (const [n, eighths] of TUNE) {
    if (n > -50) {
      const f = 440 * semi(n), dur = eighths * step * 0.92;
      // Dos caños apenas desafinados entre sí y uno una octava arriba: el batido es lo que lo hace organito.
      voice(b, { f0: f, dur, at, vol: 0.34, wave: 'tri', a: 0.012, k: 1, hold: dur * 0.7, vib: 0.004, vibHz: 6 });
      voice(b, { f0: f * 1.006, dur, at, vol: 0.22, wave: 'sq', a: 0.015, k: 1, hold: dur * 0.7 });
      voice(b, { f0: f * 2, dur: dur * 0.7, at, vol: 0.14, a: 0.01, k: 2 });
      noise(b, { f0: f * 3, dur: 0.03, at, vol: 0.05, q: 2, k: 4 });
    }
    at += eighths * step;
  }
  BASS.forEach((n, i) => {
    const t = i * 2 * step, f = 110 * semi(n);
    voice(b, { f0: f, dur: step * 1.7, at: t, vol: 0.5, wave: 'tri', a: 0.008, k: 2.5 });
    voice(b, { f0: f * 2, dur: step * 0.8, at: t + step, vol: 0.16, wave: 'sq', a: 0.008, k: 3 });
    voice(b, { f0: f * 3, dur: step * 0.8, at: t + step, vol: 0.12, wave: 'sq', a: 0.008, k: 3 });
    noise(b, { f0: 7000, dur: 0.03, at: t + step, vol: 0.05, kind: 'hp', k: 5 });
  });
  filter(b, 'lp', 4200, 0.7);
  return finish(wrap(room(b, 0.2, 0.7), len), 0.8);
}
K.music = calesita(0.19);
K.musicFast = calesita(0.15);

// --- Los puestos que se sumaron: el pregonero, el sapo, la cinchada, la bomba y los relámpagos ---
/** Una sílaba cantada: cuerdas vocales de sierra pasadas por la boca de esa vocal, con su consonante adelante. */
const BOCA = { a: [760, 1300], e: [500, 1900], i: [310, 2300], o: [500, 900] };
const silaba = (b, f, vocal, at, dur, con) => {
  const q = buf(dur + 0.05), [f1, f2] = BOCA[vocal];
  voice(q, { f0: f * 0.94, f1: f, dur, wave: 'saw', a: 0.02, k: 0.7, hold: dur * 0.75, vib: dur > 0.3 ? 0.018 : 0.004, vibHz: 6 });
  const uno = filter(q.slice(), 'bp', f1, 3.2), dos = filter(q.slice(), 'bp', f2, 5);
  for (let i = 0; i < q.length; i++) { const j = Math.floor(at * SR) + i; if (j < b.length) b[j] += uno[i] * 1.1 + dos[i] * 0.8 + q[i] * 0.06; }
  if (con === 's') noise(b, { f0: 5600, dur: 0.07, vol: 0.4, at: at - 0.05, kind: 'hp', k: 1.5 });
  if (con === 'k') noise(b, { f0: 1500, dur: 0.03, vol: 0.7, at: at - 0.02, q: 1.4, k: 5 });
  if (con === 'r') for (let i = 0; i < 4; i++) noise(b, { f0: 900, dur: 0.012, vol: 0.5, at: at - 0.06 + i * 0.02, q: 1, k: 3 });
};
// «Cigarrillo cuarenta y tres»: ocho sílabas, y la última larga. La pared lo estira o lo apura.
K.canta = make(2, (b) => {
  [['i', 0, 's'], ['a', 0, 'k'], ['i', 3, 'r'], ['o', 0, ''], ['a', 5, 'k'], ['e', 3, 'r'], ['i', 5, ''], ['e', 7, 's']].forEach(([v, n, c], i) => silaba(b, 196 * semi(n), v, 0.08 + i * 0.19 + (i > 3 ? 0.06 : 0), i === 7 ? 0.42 : 0.16, c));
}, 0.1, 0.3);
K.gira = make(0.6, (b) => { noise(b, { f0: 400, f1: 2400, dur: 0.16, vol: 0.7, q: 1, a: 0.04, k: 2 }); horn(b, 740, 0.24, 0.8, 0.1); horn(b, 1047, 0.24, 0.6, 0.1); thump(b, 110, 0.16, 1, 0.1); }, 0.16, 0.4);
const bolita = (b, dur, at = 0) => { for (const f of [2050, 2390]) voice(b, { f0: f, dur, vol: 0.5, at, a: 0.01, k: 0.6, hold: dur * 0.85, vib: 0.03, vibHz: 34 }); noise(b, { f0: 2300, dur, vol: 0.4, at, q: 4, a: 0.01, k: 0.6, hold: dur * 0.85 }); };
K.silbato = make(0.7, (b) => { bolita(b, 0.12); bolita(b, 0.34, 0.17); }, 0.16, 0.4);
K.llega = make(0.7, (b) => { [0, 5, 9].forEach((n, i) => bell(b, 880 * semi(n), 0.3, 0.7, i * 0.06)); }, 0.18, 0.4);
// El sapo de bronce: canta la rana y suena a chapa.
K.croa = make(0.9, (b) => { for (const [at, v] of [[0, 1], [0.24, 0.9]]) for (let i = 0; i < 9; i++) voice(b, { f0: 210 + i * 9, f1: 150, dur: 0.022, vol: 0.9 * v, at: at + i * 0.021, wave: 'saw', a: 0.002, k: 2 }); filter(b, 'lp', 1500, 1.6); brass(b, 520, 0.5, 0.4, 0.02); }, 0.18, 0.4);
K.bombo = make(0.7, (b) => { thump(b, 58, 0.4, 1.5); noise(b, { f0: 420, f1: 140, dur: 0.12, vol: 0.8, kind: 'lp', k: 4 }); noise(b, { f0: 7200, dur: 0.16, vol: 0.18, kind: 'hp', k: 3 }); }, 0.2, 0.5);
K.barro = make(0.8, (b) => { noise(b, { f0: 1300, f1: 260, dur: 0.3, vol: 1, kind: 'lp', k: 3 }); for (let i = 0; i < 7; i++) voice(b, { f0: 260 + rnd() * 240, f1: 520 + rnd() * 300, dur: 0.05, vol: 0.5, at: 0.05 + i * 0.05, k: 3 }); thump(b, 80, 0.18, 0.9); }, 0.14, 0.4);
K.goma = make(0.22, (b) => { voice(b, { f0: 520, f1: 690, dur: 0.15, vol: 0.9, wave: 'saw', a: 0.02, k: 1, hold: 0.08, vib: 0.05, vibHz: 46 }); filter(b, 'bp', 1500, 1.3); }, 0.06, 0.2);
K.revienta = make(0.8, (b) => { noise(b, { f0: 6000, f1: 700, dur: 0.12, vol: 1.3, kind: 'lp', a: 0.0005, k: 5 }); thump(b, 150, 0.16, 1.2); voice(b, { f0: 1400, f1: 260, dur: 0.24, vol: 0.4, at: 0.06, wave: 'tri', vib: 0.08, vibHz: 26, k: 2 }); }, 0.2, 0.5);
K.torta = make(0.5, (b) => { noise(b, { f0: 1900, f1: 420, dur: 0.12, vol: 1.1, kind: 'lp', k: 3 }); thump(b, 130, 0.12, 1); for (let i = 0; i < 4; i++) voice(b, { f0: 420 + rnd() * 200, f1: 240, dur: 0.05, vol: 0.4, at: 0.1 + i * 0.05, k: 3 }); }, 0.1, 0.25);
K.relampago = make(1.1, (b) => { [0, 4, 7, 11, 12].forEach((n, i) => horn(b, C5 * semi(n), i === 4 ? 0.45 : 0.07, 0.7, i * 0.07)); noise(b, { f0: 7000, dur: 0.5, vol: 0.3, kind: 'hp', at: 0.28, k: 3 }); thump(b, 90, 0.2, 1, 0.28); }, 0.2, 0.5);

const nivel = (b, tope) => { let m = 0; for (const x of b) m = Math.max(m, Math.abs(x)); return b.map((x) => (x * tope) / m); };
/** El galope de los puestos: bombo, platillo y una trompeta de murga que no para. Doce segundos y vuelve a empezar. */
function galope(bpm) {
  const paso = 60 / bpm / 2, n = 64, len = Math.round(n * paso * SR), b = buf(n * paso + 1);
  const acordes = [[0, 4, 7], [0, 4, 7], [7, 11, 14], [7, 11, 14], [7, 11, 14], [7, 11, 14], [0, 4, 7], [0, 4, 7], [5, 9, 12], [5, 9, 12], [0, 4, 7], [0, 4, 7], [2, 6, 9], [7, 11, 14], [0, 4, 7], [0, 4, 7]];
  const tema = [12, 11, 12, 16, 19, 16, 12, -1, 11, 10, 11, 14, 17, 14, 11, -1, 14, 13, 14, 17, 19, 17, 14, 11, 12, 16, 14, 11, 12, -1, 7, -1, 17, 16, 17, 21, 24, 21, 17, -1, 16, 15, 16, 19, 24, 19, 16, -1, 18, 14, 18, 21, 19, 17, 14, 11, 12, 7, 11, 14, 12, -1, 12, -1];
  for (let i = 0; i < n; i++) {
    const at = i * paso, a = acordes[i >> 2], f = 261.6;
    if (i % 2 === 0) { voice(b, { f0: 65.4 * semi(i % 4 ? a[2] - 12 : a[0]), dur: paso * 1.5, vol: 0.62, at, wave: 'tri', a: 0.008, k: 2 }); thump(b, 60, 0.14, 0.8, at); }
    else { for (const m of a) voice(b, { f0: f * semi(m), dur: 0.06, vol: 0.13, at, wave: 'saw', a: 0.003, k: 3 }); noise(b, { f0: 7600, dur: 0.05, vol: 0.16, kind: 'hp', at, k: 4 }); }
    if (tema[i] >= 0) { horn(b, f * semi(tema[i]), paso * 0.8, 0.26, at); voice(b, { f0: f * 2 * semi(tema[i]), dur: paso * 0.6, vol: 0.1, at, wave: 'sq', a: 0.004, k: 2 }); }
  }
  drive(b, 0.7);
  filter(b, 'lp', 6000, 0.7);
  return nivel(wrap(room(b, 0.12, 0.35), len), 0.8);
}
K.galope = galope(152);

export { K as SONIDOS };
if (process.argv[1] === fileURLToPath(import.meta.url)) writeOgg('kermes', K, 'tools/sonido/kermes.mjs');
