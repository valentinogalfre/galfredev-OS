// Los sonidos del Gran Premio. Todo sale de cuentas, sin grabaciones de nadie:
//   node tools/sonido/premio.mjs
import { fileURLToPath } from 'node:url';
import { SR, reseed, rnd, buf, semi, voice, noise, filter, drive, room, finish, wrap, bell, thump, writeOgg } from './sinte.mjs';

const TOOL = 'tools/sonido/premio.mjs', C4 = 261.63;
const make = (seconds, fill, mix = 0.14, time = 0.4, peak = 0.9) => { const b = buf(seconds); fill(b); return finish(mix > 0 ? room(b, mix, time) : b, peak); };
const nivel = (b, tope) => { let m = 0; for (const x of b) m = Math.max(m, Math.abs(x)); return b.map((x) => (x * tope) / m); };

// ───────────── Los instrumentos ─────────────

/** Acordeón: dos lengüetas apenas desafinadas y el fuelle, que empuja. */
const fuelle = (b, f, dur, vol, at) => { for (const d of [-0.07, 0.07]) voice(b, { f0: f * semi(d), dur, vol: vol * 0.42, at, wave: 'sq', a: 0.018, k: 1.6, hold: dur * 0.65 }); voice(b, { f0: f * 2 * semi(0.05), dur, vol: vol * 0.16, at, wave: 'saw', a: 0.02, k: 1.8, hold: dur * 0.6 }); };
const bajo = (b, f, dur, vol, at) => { voice(b, { f0: f, dur, vol, at, wave: 'tri', a: 0.006, k: 2.4 }); voice(b, { f0: f * 2, dur: dur * 0.6, vol: vol * 0.3, at, wave: 'saw', a: 0.006, k: 4 }); };
const piano = (b, f, dur, vol, at) => { voice(b, { f0: f, dur, vol, at, fm: 1.1, ratio: 1, fmk: 5, k: 5, a: 0.002 }); voice(b, { f0: f * 2.003, dur: dur * 0.6, vol: vol * 0.35, at, k: 6, a: 0.002 }); };
/** Cuerda pellizcada: charango y guitarra. */
const cuerda = (b, f, dur, vol, at) => { voice(b, { f0: f, dur, vol: vol * 0.7, at, wave: 'saw', k: 6, a: 0.001 }); voice(b, { f0: f * semi(0.06), dur: dur * 0.8, vol: vol * 0.4, at, wave: 'tri', k: 5, a: 0.001 }); noise(b, { f0: 3600, f1: 2400, dur: 0.012, vol: vol * 0.5, at, k: 5 }); };
const rasguido = (b, notas, dur, vol, at, sube = false) => (sube ? notas.slice().reverse() : notas).forEach((f, i) => cuerda(b, f, dur, vol, at + i * 0.007));
/** Quena: aire y una nota que tiembla. */
const quena = (b, f, dur, vol, at) => { voice(b, { f0: f * 0.985, f1: f, dur: 0.05, vol: vol * 0.7, at, a: 0.02, k: 1 }); voice(b, { f0: f, dur, vol, at: at + 0.02, a: 0.03, k: 1.4, hold: dur * 0.7, vib: 0.008, vibHz: 5.4 }); voice(b, { f0: f * 2, dur, vol: vol * 0.2, at: at + 0.02, a: 0.03, k: 2, hold: dur * 0.5 }); noise(b, { f0: f * 2, dur, vol: vol * 0.24, at, q: 3, a: 0.02, k: 2 }); };
const bombo = (b, vol, at, f = 58) => thump(b, f, 0.16, vol, at);
const aro = (b, vol, at) => { noise(b, { f0: 1900, f1: 1200, dur: 0.07, vol, at, q: 0.8, k: 4 }); voice(b, { f0: 320, f1: 190, dur: 0.05, vol: vol * 0.6, at, k: 4 }); };
const plato = (b, vol, at, dur = 0.035) => noise(b, { f0: 8000, dur, vol, kind: 'hp', at, k: 5 });

// ───────────── La música: una para cada circuito ─────────────

/** La segunda voz: dos grados más abajo dentro de la misma escala, que es lo que hace que suene a dúo y no a choque. */
const segunda = (m, escala) => { const n = escala.length, i = escala.indexOf(((m % 12) + 12) % 12), j = i - 2; return i < 0 ? m : m - escala[i] + (j < 0 ? escala[j + n] - 12 : escala[j]); };
const MAYOR = [0, 2, 4, 5, 7, 9, 11], CINCO = [0, 3, 5, 7, 10];

const armar = (paso, pasos, compases, fill, corte = 6800) => {
  const n = pasos * compases, len = Math.round(n * paso * SR), b = buf(n * paso + 1.2);
  fill(b, (c, p) => (c * pasos + p) * paso);
  drive(b, 0.6);
  filter(b, 'lp', corte, 0.7);
  return nivel(wrap(room(b, 0.12, 0.4), len), 0.8);
};
reseed(41);
const S = {};

/** La Costanera: un cuarteto, con el bajo y el piano haciendo tunga-tunga. */
S.musicCostanera = armar(0.0985, 16, 8, (b, t) => {
  const F = C4 * semi(5), acordes = [[0, 4, 7], [7, 11, 14], [7, 11, 17], [0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14], [0, 4, 7]];
  const tema = [
    [[0, 12, 2], [2, 16, 2], [4, 19, 3], [8, 19, 2], [10, 17, 2], [12, 16, 4]], [[0, 14, 2], [2, 17, 2], [4, 23, 3], [8, 19, 2], [10, 17, 2], [12, 14, 4]],
    [[0, 14, 2], [2, 17, 2], [4, 19, 3], [8, 17, 2], [10, 16, 2], [12, 14, 4]], [[0, 16, 2], [2, 19, 2], [4, 24, 4], [10, 19, 2], [12, 16, 4]],
    [[0, 21, 3], [3, 21, 1], [4, 24, 3], [8, 21, 2], [10, 19, 2], [12, 17, 4]], [[0, 19, 3], [3, 19, 1], [4, 24, 3], [8, 19, 2], [10, 17, 2], [12, 16, 4]],
    [[0, 17, 2], [2, 16, 2], [4, 14, 2], [6, 16, 2], [8, 17, 2], [10, 19, 2], [12, 23, 4]], [[0, 24, 4], [6, 19, 2], [8, 24, 4], [14, 7, 1], [15, 11, 1]],
  ];
  for (let c = 0; c < 8; c++) {
    const a = acordes[c];
    for (const [p, m] of [[0, a[0]], [4, a[2] > 12 ? 7 : a[2]], [8, a[0]], [12, a[2] > 12 ? 2 : a[2]]]) { bajo(b, (F / 4) * semi(m), 0.32, 0.72, t(c, p)); for (const m2 of a) piano(b, F * semi(m2 % 12), 0.16, 0.13, t(c, p + 2)); }
    for (const [p, m, d] of tema[c]) { fuelle(b, F * semi(m), d * 0.095, 0.5, t(c, p)); if (d > 2) fuelle(b, F * semi(segunda(m, MAYOR)), d * 0.095, 0.24, t(c, p)); }
    for (let p = 0; p < 16; p++) { if (p % 4 === 0) bombo(b, 0.85, t(c, p)); if (p % 8 === 4) aro(b, 0.4, t(c, p)); if (p % 2 === 0) plato(b, p % 4 === 2 ? 0.2 : 0.1, t(c, p)); if ([3, 6, 11, 14].includes(p)) noise(b, { f0: 5200, dur: 0.03, vol: 0.14, q: 2, at: t(c, p), k: 4 }); }
  }
});

/** La Selva: un chamamé, con el acordeón en seis y el bajo en tres. */
S.musicSelva = armar(0.0905, 12, 12, (b, t) => {
  const G = C4 * semi(7), I = [0, 4, 7], V = [2, 7, 11], IV = [0, 5, 9], acordes = [I, I, V, V, V, V, I, I, IV, I, V, I];
  const tema = [
    [[0, 7, 2], [2, 12, 2], [4, 16, 2], [6, 19, 4], [10, 16, 2]], [[0, 24, 2], [2, 23, 2], [4, 21, 2], [6, 19, 6]],
    [[0, 14, 2], [2, 17, 2], [4, 19, 2], [6, 23, 4], [10, 19, 2]], [[0, 21, 2], [2, 19, 2], [4, 17, 2], [6, 14, 6]],
    [[0, 11, 2], [2, 14, 2], [4, 17, 2], [6, 19, 4], [10, 17, 2]], [[0, 23, 2], [2, 21, 2], [4, 19, 2], [6, 17, 6]],
    [[0, 16, 2], [2, 19, 2], [4, 24, 2], [6, 28, 4], [10, 24, 2]], [[0, 26, 2], [2, 24, 2], [4, 19, 2], [6, 16, 6]],
    [[0, 21, 1], [1, 21, 1], [2, 21, 2], [4, 24, 2], [6, 21, 3], [9, 17, 3]], [[0, 19, 1], [1, 19, 1], [2, 19, 2], [4, 24, 2], [6, 19, 3], [9, 16, 3]],
    [[0, 17, 2], [2, 16, 2], [4, 14, 2], [6, 11, 2], [8, 14, 2], [10, 17, 2]], [[0, 16, 2], [2, 12, 2], [4, 7, 2], [6, 12, 5]],
  ];
  for (let c = 0; c < 12; c++) {
    const a = acordes[c];
    [[0, a[0]], [4, a[2]], [8, a[1]]].forEach(([p, m]) => bajo(b, (G / 4) * semi(m), 0.3, 0.75, t(c, p)));
    // El rasguido: golpe, chasquido, y dos que suben.
    for (const [p, v, s] of [[0, 0.2, 0], [4, 0.12, 0], [6, 0.18, 1], [8, 0.14, 0], [10, 0.12, 1]]) rasguido(b, a.concat(a[0] + 12).map((m) => (G / 2) * semi(m)), 0.16, v, t(c, p), !!s);
    for (const [p, m, d] of tema[c]) { fuelle(b, (G / 2) * semi(m), d * 0.088, 0.46, t(c, p)); fuelle(b, (G / 2) * semi(segunda(m, MAYOR)), d * 0.088, 0.26, t(c, p)); }
    for (let p = 0; p < 12; p++) { if (p % 6 === 0) bombo(b, 0.8, t(c, p)); if (p % 4 === 0) aro(b, 0.16, t(c, p)); if (p % 2 === 0) plato(b, p % 6 === 4 ? 0.2 : 0.1, t(c, p)); }
  }
});

/** La Puna: un carnavalito. Charango, bombo y quena, en cinco notas. */
S.musicPuna = armar(0.104, 16, 8, (b, t) => {
  const A = C4 * semi(-3), m7 = [0, 3, 7], C = [3, 7, 10], Gm = [-2, 2, 5], acordes = [m7, C, C, m7, m7, C, Gm, m7];
  const tema = [
    [[0, 12, 2], [2, 15, 1], [3, 17, 1], [4, 19, 4], [8, 19, 2], [10, 22, 1], [11, 19, 1], [12, 17, 4]], [[0, 15, 2], [2, 17, 1], [3, 15, 1], [4, 12, 2], [6, 15, 2], [8, 10, 4], [12, 15, 4]],
    [[0, 15, 2], [2, 19, 1], [3, 22, 1], [4, 24, 4], [8, 22, 2], [10, 24, 1], [11, 22, 1], [12, 19, 4]], [[0, 17, 2], [2, 19, 1], [3, 17, 1], [4, 15, 2], [6, 12, 6], [12, 12, 2]],
    [[0, 24, 3], [3, 27, 1], [4, 24, 4], [8, 22, 2], [10, 19, 2], [12, 22, 4]], [[0, 22, 3], [3, 24, 1], [4, 22, 4], [8, 19, 2], [10, 15, 2], [12, 19, 4]],
    [[0, 17, 2], [2, 19, 1], [3, 17, 1], [4, 14, 2], [6, 10, 2], [8, 14, 2], [10, 17, 2], [12, 19, 2], [14, 17, 2]], [[0, 15, 2], [2, 17, 1], [3, 15, 1], [4, 12, 8]],
  ];
  for (let c = 0; c < 8; c++) {
    const a = acordes[c], n = [a[0] + 12, a[1] + 12, a[2] + 12, a[0] + 24].map((m) => A * semi(m));
    for (let q = 0; q < 4; q++) { rasguido(b, n, 0.17, 0.2, t(c, q * 4)); rasguido(b, n, 0.08, 0.13, t(c, q * 4 + 2), true); rasguido(b, n, 0.08, 0.13, t(c, q * 4 + 3)); }
    for (const [p, m] of [[0, a[0]], [6, a[0]], [8, a[2]], [14, a[2]]]) bajo(b, (A / 2) * semi(m), 0.32, 0.6, t(c, p));
    for (const [p, m, d] of tema[c]) { quena(b, A * semi(m), d * 0.1, 0.5, t(c, p)); if (c > 3) quena(b, A * semi(segunda(m, CINCO)), d * 0.1, 0.26, t(c, p)); }
    for (let p = 0; p < 16; p++) { if (p % 8 === 0) bombo(b, 1, t(c, p), 50); if (p % 8 === 6 || p % 8 === 4) bombo(b, 0.55, t(c, p), 74); if (p % 4 === 2 || p % 4 === 3) noise(b, { f0: 3800, dur: 0.03, vol: 0.16, q: 1.4, at: t(c, p), k: 4 }); }
  }
}, 7600);

/** El Fin del Mundo: una milonga apurada, con el bajo en tres, tres y dos, y campanitas de frío. */
S.musicFin = armar(0.105, 16, 8, (b, t) => {
  const D = C4 * semi(2), i = [0, 3, 7], iv = [5, 8, 12], V = [7, 11, 14], VI = [-4, 0, 3], acordes = [i, i, iv, V, i, VI, V, i];
  const tema = [
    [[0, 12, 1], [1, 11, 1], [2, 12, 1], [3, 15, 3], [6, 14, 1], [7, 12, 1], [8, 19, 4], [14, 15, 2]], [[0, 14, 1], [1, 12, 1], [2, 11, 1], [3, 12, 3], [8, 7, 2], [10, 8, 2], [12, 7, 4]],
    [[0, 17, 1], [1, 16, 1], [2, 17, 1], [3, 20, 3], [6, 19, 1], [7, 17, 1], [8, 24, 4], [14, 20, 2]], [[0, 19, 1], [1, 17, 1], [2, 14, 1], [3, 11, 3], [8, 14, 2], [10, 17, 2], [12, 19, 4]],
    [[0, 24, 3], [3, 22, 3], [6, 20, 2], [8, 19, 3], [11, 15, 3], [14, 12, 2]], [[0, 20, 3], [3, 19, 3], [6, 15, 2], [8, 12, 3], [11, 15, 3], [14, 20, 2]],
    [[0, 19, 1], [1, 20, 1], [2, 19, 1], [3, 17, 3], [6, 14, 2], [8, 11, 2], [10, 14, 2], [12, 17, 2], [14, 14, 2]], [[0, 12, 3], [3, 7, 3], [6, 3, 2], [8, 0, 4]],
  ];
  for (let c = 0; c < 8; c++) {
    const a = acordes[c];
    for (const [p, m, v] of [[0, a[0], 0.8], [3, a[0], 0.55], [6, a[2] - 12, 0.6], [8, a[0], 0.7], [11, a[0], 0.55], [14, a[2] - 12, 0.6]]) bajo(b, (D / 2) * semi(m), 0.24, v, t(c, p));
    for (const p of [0, 3, 6, 8, 11, 14]) for (const m of a) fuelle(b, D * semi(m), 0.07, 0.13, t(c, p));
    for (const [p, m, d] of tema[c]) fuelle(b, D * semi(m), Math.min(0.42, d * 0.098), 0.55, t(c, p));
    for (let p = 0; p < 16; p += 2) bell(b, D * 4 * semi(a[(p / 2) % 3] % 12), 0.22, 0.06, t(c, p));
    for (let p = 0; p < 16; p++) { if ([0, 3, 6, 8, 11, 14].includes(p)) bombo(b, p % 8 ? 0.5 : 0.9, t(c, p)); if (p % 8 === 4) aro(b, 0.36, t(c, p)); if (p % 2 === 0) plato(b, 0.12, t(c, p)); }
  }
});

/** El motor: vueltas enteras de cada armónico, para que empalme. El juego le cambia la altura con la velocidad. */
S.musicMotor = (() => {
  const n = SR, b = new Float32Array(n), r = buf(1.1);
  noise(r, { f0: 420, dur: 1.09, vol: 0.5, q: 0.8, a: 0.05, k: 0.1, hold: 1 });
  for (let i = 0; i < n; i++) {
    const w = (Math.PI * 2 * i) / n;
    let s = 0;
    for (const [h, v] of [[36, 0.5], [72, 0.9], [108, 0.35], [144, 0.55], [216, 0.3], [288, 0.22], [360, 0.1], [432, 0.1]]) s += Math.sin(w * h + h) * v;
    b[i] = Math.tanh(s * (0.8 + 0.25 * Math.sin(w * 18))) * 0.7;
  }
  const z = wrap(r, n);
  for (let i = 0; i < n; i++) b[i] += z[i] * 0.2;
  return nivel(b, 0.7);
})();
/** Las gomas de costado. */
S.musicDerrape = (() => {
  const n = Math.round(SR * 0.8), r = buf(1);
  noise(r, { f0: 1500, f1: 1540, dur: 0.99, vol: 1, q: 5, a: 0.1, k: 0.4, hold: 0.8 });
  noise(r, { f0: 2350, f1: 2300, dur: 0.99, vol: 0.5, q: 7, a: 0.1, k: 0.4, hold: 0.8 });
  return nivel(wrap(r, n), 0.75);
})();

// ───────────── Los efectos ─────────────

S.turbo = make(1.0, (b) => { noise(b, { f0: 300, f1: 2600, dur: 0.55, vol: 1, q: 0.8, a: 0.02, k: 2 }); voice(b, { f0: 120, f1: 420, dur: 0.5, vol: 0.7, wave: 'saw', a: 0.01, k: 2 }); thump(b, 70, 0.22, 1); }, 0.14, 0.4);
S.listo = make(0.3, (b) => { bell(b, 1318, 0.22, 0.8); voice(b, { f0: 660, f1: 1320, dur: 0.07, vol: 0.5, wave: 'tri', k: 1 }); }, 0.08, 0.2);
S.empuje = make(0.8, (b) => { [0, 7, 12].forEach((n, i) => voice(b, { f0: 440 * semi(n), f1: 460 * semi(n), dur: 0.16, vol: 0.5, at: i * 0.045, wave: 'sq', k: 2 })); noise(b, { f0: 700, f1: 4200, dur: 0.4, vol: 0.7, q: 0.8, at: 0.04, k: 2 }); }, 0.12, 0.3);
S.bocina0 = make(0.5, (b) => { for (const f of [392, 494]) voice(b, { f0: f, dur: 0.26, vol: 0.6, wave: 'saw', a: 0.008, k: 0.8, hold: 0.2 }); filter(b, 'lp', 3000); }, 0.12, 0.3);
S.bocina1 = make(1.0, (b) => { for (const f of [196, 247, 294]) voice(b, { f0: f * 0.97, f1: f, dur: 0.66, vol: 0.5, wave: 'saw', a: 0.03, k: 0.8, hold: 0.55 }); noise(b, { f0: 900, dur: 0.6, vol: 0.18, q: 0.6, a: 0.04, k: 1 }); filter(b, 'lp', 2400); }, 0.18, 0.5);
S.bocina2 = make(1.1, (b) => { [[0, 0], [0, 0.12], [4, 0.24], [7, 0.36], [12, 0.48]].forEach(([n, at]) => { for (const d of [0, 0.08]) voice(b, { f0: 349 * semi(n + d), dur: at === 0.48 ? 0.3 : 0.1, vol: 0.55, at, wave: 'saw', a: 0.006, k: 0.9, hold: at === 0.48 ? 0.24 : 0.07 }); }); filter(b, 'lp', 3400); }, 0.14, 0.4);
S.bocina3 = make(0.42, (b) => { for (const at of [0, 0.13]) for (const f of [740, 880]) voice(b, { f0: f, dur: 0.09, vol: 0.5, at, wave: 'sq', a: 0.004, k: 0.8, hold: 0.07 }); filter(b, 'lp', 4200); }, 0.1, 0.2);
S.muro = make(0.7, (b) => { thump(b, 84, 0.2, 1.3); noise(b, { f0: 1500, f1: 500, dur: 0.3, vol: 0.9, q: 0.7, k: 3 }); for (const f of [510, 890, 1370]) voice(b, { f0: f, f1: f * 0.96, dur: 0.34, vol: 0.3, k: 4 }); }, 0.14, 0.4);
S.choque = make(0.55, (b) => { thump(b, 110, 0.14, 1.2); noise(b, { f0: 900, f1: 380, dur: 0.14, vol: 1, q: 0.8, k: 3 }); for (const f of [330, 620, 1010]) voice(b, { f0: f, dur: 0.2, vol: 0.3, at: 0.01, k: 5 }); noise(b, { f0: 5000, dur: 0.12, vol: 0.2, kind: 'hp', at: 0.04, k: 4 }); }, 0.12, 0.3);
S.salta = make(0.7, (b) => { voice(b, { f0: 260, f1: 980, dur: 0.42, vol: 0.8, wave: 'tri', k: 1.4 }); noise(b, { f0: 500, f1: 2600, dur: 0.4, vol: 0.5, q: 0.8, a: 0.02, k: 2 }); }, 0.14, 0.4);
S.cae = make(0.6, (b) => { thump(b, 64, 0.24, 1.4); noise(b, { f0: 1100, f1: 300, dur: 0.2, vol: 0.8, q: 0.7, k: 3 }); for (const at of [0.08, 0.16]) voice(b, { f0: 240, f1: 420, dur: 0.07, vol: 0.4, at, wave: 'saw', k: 2 }); }, 0.12, 0.3);
S.llama = make(0.95, (b) => { voice(b, { f0: 430, f1: 330, dur: 0.6, vol: 0.9, wave: 'saw', a: 0.03, k: 1.2, hold: 0.35, vib: 0.07, vibHz: 24 }); voice(b, { f0: 860, f1: 640, dur: 0.5, vol: 0.4, wave: 'sq', a: 0.03, k: 1.6, vib: 0.07, vibHz: 24 }); filter(b, 'bp', 1150, 0.9); }, 0.14, 0.4);
S.goma = make(0.5, (b) => { voice(b, { f0: 170, f1: 420, dur: 0.3, vol: 1, wave: 'tri', vib: 0.1, vibHz: 18, k: 2 }); thump(b, 120, 0.1, 0.9); }, 0.1, 0.3);
S.charco = make(0.7, (b) => { noise(b, { f0: 900, f1: 3400, dur: 0.16, vol: 0.8, q: 0.7, k: 2 }); noise(b, { f0: 3200, f1: 1300, dur: 0.4, vol: 0.7, q: 0.7, at: 0.08, k: 3 }); for (let i = 0; i < 5; i++) voice(b, { f0: 500 + rnd() * 700, f1: 1100 + rnd() * 600, dur: 0.05, vol: 0.3, at: 0.16 + i * 0.06, k: 2 }); }, 0.12, 0.3);
S.tren = make(2.4, (b) => { for (const [at, d] of [[0, 0.5], [0.66, 1.05]]) for (const f of [311, 370, 466]) voice(b, { f0: f * 0.98, f1: f, dur: d, vol: 0.42, at, wave: 'saw', a: 0.05, k: 0.9, hold: d * 0.8 }); noise(b, { f0: 1100, dur: 1.7, vol: 0.14, q: 0.6, a: 0.06, k: 1 }); filter(b, 'lp', 2600); }, 0.3, 0.9);
S.campana = make(1.5, (b) => { for (let i = 0; i < 5; i++) { bell(b, i % 2 ? 1050 : 1245, 0.34, 0.8, i * 0.24); voice(b, { f0: 2490, dur: 0.05, vol: 0.2, at: i * 0.24, k: 4 }); } }, 0.18, 0.5);
S.trueno = make(2.2, (b) => { noise(b, { f0: 2400, f1: 160, dur: 0.3, vol: 0.9, q: 0.5, k: 2 }); noise(b, { f0: 170, f1: 70, dur: 1.9, vol: 2.4, kind: 'lp', at: 0.06, k: 2.6 }); thump(b, 44, 0.6, 1.2, 0.05); }, 0.3, 0.9);
S.viento = make(2.4, (b) => { noise(b, { f0: 420, f1: 1250, dur: 1.1, vol: 1, q: 2.6, a: 0.5, k: 1 }); noise(b, { f0: 1250, f1: 380, dur: 1.4, vol: 1, q: 2.6, a: 0.3, at: 0.8, k: 1.4 }); }, 0.2, 0.7);
S.cuenta = make(0.5, (b) => { voice(b, { f0: 523, dur: 0.3, vol: 0.8, wave: 'sq', a: 0.004, k: 1.6, hold: 0.12 }); thump(b, 90, 0.14, 0.8); filter(b, 'lp', 3600); }, 0.14, 0.4);
S.ya = make(1.1, (b) => { for (const n of [0, 7, 12]) voice(b, { f0: 523 * 2 * semi(n - 12), dur: 0.7, vol: 0.45, wave: 'sq', a: 0.005, k: 1.4, hold: 0.34 }); noise(b, { f0: 6000, dur: 0.5, vol: 0.3, kind: 'hp', k: 3 }); thump(b, 70, 0.3, 1.2); filter(b, 'lp', 5200); }, 0.2, 0.5);
S.vuelta = make(1.0, (b) => { bell(b, 1175, 0.6, 0.8); bell(b, 1568, 0.7, 0.7, 0.12); }, 0.2, 0.5);
S.ultima = make(1.7, (b) => { for (let i = 0; i < 6; i++) bell(b, 1397, 0.4, 0.8, i * 0.13); bell(b, 2093, 0.7, 0.5, 0.78); }, 0.2, 0.5);
S.llega = make(1.5, (b) => { [[0, 0], [4, 0.09], [7, 0.18], [12, 0.27]].forEach(([n, at]) => { for (const d of [-0.06, 0.06]) voice(b, { f0: 523 * semi(n + d), dur: at === 0.27 ? 0.8 : 0.12, vol: 0.4, at, wave: 'saw', a: 0.012, k: 1.4, hold: at === 0.27 ? 0.4 : 0.07 }); }); noise(b, { f0: 6200, dur: 0.8, vol: 0.24, kind: 'hp', at: 0.27, k: 2.6 }); filter(b, 'lp', 5200); }, 0.22, 0.6);
S.aviso = make(0.75, (b) => { for (const at of [0, 0.17, 0.34]) for (const n of [0, 6]) voice(b, { f0: 698 * semi(n), dur: 0.12, vol: 0.45, at, wave: 'sq', a: 0.004, k: 1, hold: 0.08 }); filter(b, 'lp', 3600); }, 0.14, 0.3);
/** La tribuna: muchas gargantas chicas que suben. */
S.gente = make(2.2, (b) => { for (let i = 0; i < 46; i++) { const f = 280 + rnd() * 520, at = rnd() * 0.5; voice(b, { f0: f * 0.8, f1: f * (1 + rnd() * 0.3), dur: 0.8 + rnd() * 0.7, vol: 0.12, at, wave: 'saw', a: 0.14, k: 2, vib: 0.03, vibHz: 4 + rnd() * 4 }); } noise(b, { f0: 1300, f1: 1700, dur: 1.9, vol: 0.9, q: 0.7, a: 0.25, k: 2.4 }); filter(b, 'bp', 1200, 0.5); }, 0.24, 0.7);
S.fanfarria = make(3.0, (b) => {
  for (const [n, at, d] of [[7, 0, 0.12], [7, 0.15, 0.12], [7, 0.3, 0.12], [12, 0.45, 0.4], [7, 0.9, 0.18], [12, 1.1, 0.18], [16, 1.3, 0.18], [19, 1.5, 0.95]]) for (const [m, v] of [[0, 0.5], [-5, 0.3], [-12, 0.34]]) for (const e of [-0.06, 0.06]) voice(b, { f0: 523 * semi(n + m + e), dur: d, vol: v, at, wave: 'saw', a: 0.016, k: 1.2, hold: d * 0.6, vib: 0.005, vibHz: 5.5 });
  for (const at of [0, 0.45, 0.9, 1.5]) thump(b, 74, 0.24, 1.1, at);
  noise(b, { f0: 6200, dur: 1.1, vol: 0.26, kind: 'hp', at: 1.5, k: 2.4 });
  filter(b, 'lp', 5400);
}, 0.22, 0.8);

export { S as SONIDOS };
if (process.argv[1] === fileURLToPath(import.meta.url)) writeOgg('premio', S, TOOL);
