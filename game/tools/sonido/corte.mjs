// Los sonidos de Corte de luz. Todo sale de cuentas, sin grabaciones de nadie:
//   node tools/sonido/corte.mjs
import { fileURLToPath } from 'node:url';
import { SR, TAU, reseed, rnd, buf, semi, voice, noise, filter, drive, echo, room, finish, wrap, bell, thump, writeOgg } from './sinte.mjs';

const C5 = 523.25, TOOL = 'tools/sonido/corte.mjs';
const make = (seconds, fill, mix = 0.2, time = 0.6, peak = 0.9) => { const b = buf(seconds); fill(b); return finish(mix > 0 ? room(b, mix, time) : b, peak); };
const knock = (b, f, vol = 1, at = 0, dur = 0.09) => { voice(b, { f0: f, f1: f * 0.8, dur, vol, at, fm: 1.2, ratio: 2.76, fmk: 9, k: 6, a: 0.001 }); noise(b, { f0: f * 3, f1: f * 1.5, dur: 0.02, vol: vol * 0.5, at, q: 1.2, k: 6 }); };
/** Un acorde de susurros: ruido con formantes de boca, sin decir nada. */
const whisper = (b, at, dur, vol) => { for (let i = 0; i < Math.floor(dur / 0.11); i++) noise(b, { f0: 1500 + rnd() * 2600, f1: 1200 + rnd() * 2400, dur: 0.05 + rnd() * 0.08, vol: vol * (0.5 + rnd() * 0.5), at: at + i * 0.11 + rnd() * 0.04, q: 3.2, a: 0.015, k: 3 }); };
/** Chispazo eléctrico: cincuenta hercios cortados a los tirones. */
const zap = (b, at, dur, vol) => { const t = buf(dur); voice(t, { f0: 100, dur, wave: 'saw', k: 0.6, hold: dur * 0.7 }); noise(t, { f0: 4200, f1: 2600, dur, vol: 0.9, q: 0.8, k: 0.8 }); let on = 1; for (let i = 0; i < t.length; i++) { if (i % 180 === 0) on = rnd() > 0.38 ? 1 : 0.05; t[i] *= on; } drive(t, 3); const o = Math.floor(at * SR); for (let i = 0; i < t.length && o + i < b.length; i++) b[o + i] += t[i] * vol; };

reseed(41);
const S = {};
S.click = make(0.12, (b) => { knock(b, 1900, 1, 0, 0.025); knock(b, 1300, 0.6, 0.018, 0.03); }, 0.08, 0.2);
S.susto = make(1.5, (b) => { for (const [n, v] of [[0, 0.5], [1, 0.45], [6, 0.4], [11, 0.3]]) voice(b, { f0: 311 * semi(n), f1: 330 * semi(n), dur: 0.9, vol: v, wave: 'saw', a: 0.004, k: 2.2, vib: 0.02, vibHz: 9 }); thump(b, 62, 0.5, 1.4); noise(b, { f0: 3000, f1: 700, dur: 0.4, vol: 0.5, q: 0.8, k: 3 }); }, 0.3, 1);
S.cae = make(1.8, (b) => { voice(b, { f0: 620, f1: 90, dur: 0.9, vol: 0.7, wave: 'tri', k: 1.1, vib: 0.03, vibHz: 8 }); thump(b, 70, 0.4, 1.3, 0.72); noise(b, { f0: 800, f1: 200, dur: 0.3, vol: 0.7, kind: 'lp', at: 0.72 }); }, 0.26, 0.8);
S.vuelve = make(1.1, (b) => { [0, 4, 7, 12].forEach((n, i) => { bell(b, C5 * semi(n), 0.5, 0.7, i * 0.07); voice(b, { f0: C5 * semi(n) / 2, dur: 0.18, vol: 0.3, at: i * 0.07, wave: 'tri', k: 2 }); }); }, 0.24, 0.7);
S.agarra = make(0.8, (b) => { knock(b, 1450, 0.7); bell(b, 1175, 0.4, 0.8, 0.04); bell(b, 1760, 0.5, 0.6, 0.11); }, 0.22, 0.6);
S.suelta = make(0.5, (b) => { knock(b, 900, 0.9); knock(b, 760, 0.6, 0.11); knock(b, 700, 0.35, 0.19); }, 0.14, 0.4);
S.pone = make(1.9, (b) => { knock(b, 220, 1.2, 0, 0.12); thump(b, 78, 0.35, 1.4, 0.02); zap(b, 0.06, 0.7, 0.5); voice(b, { f0: 98, f1: 196, dur: 1.2, vol: 0.4, at: 0.1, wave: 'saw', a: 0.1, k: 1.4 }); bell(b, 784, 0.8, 0.5, 0.12); bell(b, 1175, 0.8, 0.4, 0.2); }, 0.26, 0.8);
S.arranca = make(2.4, (b) => { voice(b, { f0: 46, f1: 110, dur: 2.1, vol: 0.9, wave: 'saw', a: 0.3, k: 0.6, hold: 1.5 }); zap(b, 0, 0.35, 0.5); zap(b, 0.7, 0.25, 0.35); zap(b, 1.35, 0.3, 0.4); for (let i = 0; i < 3; i++) { voice(b, { f0: 440, dur: 0.22, vol: 0.35, at: 0.2 + i * 0.6, wave: 'sq', k: 1, hold: 0.16 }); } filter(b, 'lp', 5200); }, 0.22, 0.7);
S.luces = make(4.2, (b) => {
  zap(b, 0, 0.3, 0.5); thump(b, 65, 0.7, 1.4, 0.28);
  for (const [n, at] of [[-12, 0.28], [0, 0.28], [4, 0.36], [7, 0.44], [12, 0.52], [16, 0.6], [19, 0.68]]) { voice(b, { f0: C5 * semi(n), dur: 2.6, vol: 0.3, at, wave: 'saw', a: 0.02, k: 1.8, vib: 0.004, vibHz: 5 }); bell(b, C5 * semi(n + 12), 1.4, 0.3, at); }
  noise(b, { f0: 5000, f1: 9000, dur: 1.6, vol: 0.22, kind: 'hp', at: 0.28, k: 2.5 });
  filter(b, 'lp', 7000);
}, 0.28, 1.1);
S.quema = make(0.8, (b) => { noise(b, { f0: 900, f1: 5200, dur: 0.45, vol: 0.9, q: 1.1, a: 0.01, k: 2.4 }); voice(b, { f0: 520, f1: 1500, dur: 0.32, vol: 0.35, wave: 'tri', k: 1.5, vib: 0.05, vibHz: 24 }); for (let i = 0; i < 7; i++) knock(b, 1500 + rnd() * 1800, 0.25, 0.05 + rnd() * 0.35, 0.02); }, 0.2, 0.5);
S.nace = make(1.6, (b) => { whisper(b, 0, 1.1, 0.8); voice(b, { f0: 70, f1: 58, dur: 1.3, vol: 0.5, wave: 'tri', a: 0.4, k: 1 }); }, 0.4, 1.3, 0.7);
S.flash = make(0.9, (b) => { knock(b, 2600, 0.8, 0, 0.02); noise(b, { f0: 7000, f1: 2200, dur: 0.16, vol: 1, kind: 'hp', k: 4 }); voice(b, { f0: 1800, f1: 7800, dur: 0.6, vol: 0.14, at: 0.12, a: 0.05, k: 1.5 }); thump(b, 130, 0.1, 0.7); }, 0.16, 0.5);
S.cuerda = make(0.55, (b) => { for (let i = 0; i < 9; i++) knock(b, 340 + i * 26, 0.6, i * 0.03, 0.02); const t = buf(0.4); voice(t, { f0: 58, f1: 34, dur: 0.38, wave: 'saw', k: 2 }); drive(t, 4); for (let i = 0; i < t.length; i++) b[i + Math.floor(0.1 * SR)] += t[i] * 0.7; }, 0.12, 0.3);
S.motor = make(1.7, (b) => { let at = 0; for (let i = 0; i < 22; i++) { thump(b, 72 + i, 0.07, 0.9, at); at += 0.16 - i * 0.0045; } }, 0.14, 0.4);
S.tose = make(1.5, (b) => { for (const [at, v] of [[0, 1], [0.12, 0.7], [0.4, 0.9], [0.52, 0.5], [0.95, 0.8]]) { thump(b, 60, 0.12, v, at); noise(b, { f0: 500, f1: 180, dur: 0.14, vol: v * 0.8, at, q: 0.7 }); } }, 0.18, 0.5);
S.cosa = make(0.6, (b) => { bell(b, 880, 0.2, 0.8); bell(b, 1319, 0.35, 0.8, 0.07); }, 0.18, 0.4);
S.bengala = make(1.4, (b) => { noise(b, { f0: 2600, f1: 5200, dur: 1.2, vol: 0.8, q: 0.7, a: 0.03, k: 1.2, hold: 0.5 }); for (let i = 0; i < 26; i++) knock(b, 1600 + rnd() * 2600, 0.3, rnd() * 1.1, 0.015); }, 0.14, 0.4);
S.sinpila = make(0.9, (b) => { voice(b, { f0: 720, f1: 170, dur: 0.6, vol: 0.7, wave: 'tri', k: 1 }); knock(b, 1500, 0.5, 0.62, 0.02); }, 0.14, 0.4);
S.polilla = make(0.7, (b) => { for (let i = 0; i < 13; i++) noise(b, { f0: 420, f1: 260, dur: 0.035, vol: 0.9 * (1 - i / 20), at: i * 0.042, q: 0.9, k: 3 }); }, 0.12, 0.3);
S.roba = make(1.1, (b) => { [12, 11, 7, 6].forEach((n, i) => voice(b, { f0: 392 * semi(n), dur: 0.14, vol: 0.55, at: i * 0.11, wave: 'sq', k: 2 })); whisper(b, 0.3, 0.6, 0.5); filter(b, 'lp', 4200); }, 0.24, 0.6);
S.miau = make(1, (b) => { const t = buf(0.75); voice(t, { f0: 520, f1: 760, dur: 0.24, wave: 'saw', a: 0.05, k: 0.4 }); const u = buf(0.75); voice(u, { f0: 760, f1: 430, dur: 0.42, wave: 'saw', a: 0.01, k: 1.2 }); for (let i = 0; i < u.length && i + 4600 < t.length; i++) t[i + 4600] += u[i]; filter(t, 'bp', 1500, 1.3); for (let i = 0; i < t.length; i++) b[i] += t[i]; }, 0.16, 0.4);
S.ronron = make(1.7, (b) => { const t = buf(1.6); noise(t, { f0: 190, dur: 1.6, q: 1, a: 0.2, k: 0.8, hold: 1 }); for (let i = 0; i < t.length; i++) b[i] += t[i] * (0.35 + 0.65 * Math.pow(Math.max(0, Math.sin((TAU * 25 * i) / SR)), 2)); bell(b, 1319, 0.5, 0.12, 0.2); bell(b, 1760, 0.6, 0.1, 0.36); }, 0.1, 0.3);
S.rugido = make(2.4, (b) => { const t = buf(2); voice(t, { f0: 92, f1: 44, dur: 1.9, wave: 'saw', a: 0.08, k: 1.2, vib: 0.06, vibHz: 17 }); noise(t, { f0: 420, f1: 160, dur: 1.8, vol: 1.2, q: 0.8, a: 0.08, k: 1.4 }); drive(t, 4); for (let i = 0; i < t.length; i++) b[i] += t[i]; }, 0.36, 1.2);
S.foco = make(1.5, (b) => { knock(b, 160, 1.3, 0, 0.14); thump(b, 60, 0.4, 1.2); voice(b, { f0: 120, dur: 1.2, vol: 0.4, wave: 'saw', a: 0.06, k: 1.4 }); noise(b, { f0: 3800, dur: 0.8, vol: 0.12, q: 2, a: 0.1 }); }, 0.34, 1.1);
S.ascensor = make(1.9, (b) => { bell(b, 988, 0.9, 0.8); bell(b, 784, 1, 0.8, 0.32); thump(b, 90, 0.2, 0.5, 0.9); noise(b, { f0: 300, f1: 700, dur: 0.7, vol: 0.35, at: 0.95, q: 0.8, a: 0.15 }); }, 0.24, 0.7);
S.todos = make(3, (b) => { [0, -1, -2, -5].forEach((n, i) => { voice(b, { f0: 233 * semi(n), dur: 1.1, vol: 0.5, at: i * 0.42, wave: 'saw', a: 0.03, k: 1.4, vib: 0.01, vibHz: 5 }); voice(b, { f0: 117 * semi(n), dur: 1.1, vol: 0.5, at: i * 0.42, wave: 'tri', a: 0.03, k: 1.4 }); }); thump(b, 50, 0.7, 1.3, 1.26); filter(b, 'lp', 3600); }, 0.32, 1.2);
S.final = make(4.6, (b) => {
  for (const [n, at, dur] of [[0, 0, 0.18], [4, 0.2, 0.18], [7, 0.4, 0.18], [12, 0.6, 0.5], [9, 1.15, 0.24], [11, 1.4, 0.24], [12, 1.66, 1.6]]) for (const [m, v] of [[0, 0.5], [-5, 0.25], [-12, 0.35]]) voice(b, { f0: C5 * semi(n + m), dur, vol: v, at, wave: 'saw', a: 0.015, k: 1.2, hold: dur * 0.6, vib: 0.005, vibHz: 5.5 });
  for (const at of [0, 0.6, 1.15, 1.66]) thump(b, 82, 0.3, 1, at);
  noise(b, { f0: 6000, f1: 9000, dur: 1.6, vol: 0.2, kind: 'hp', at: 1.66, k: 2 });
  filter(b, 'lp', 6500);
}, 0.26, 1);
S.latido = make(0.9, (b) => { thump(b, 52, 0.16, 1.2); thump(b, 46, 0.16, 0.8, 0.24); }, 0.1, 0.3);

/** Para lo que da vueltas: solo lleva el volumen, sin apagar el final, que es donde empalma. */
const nivel = (b, tope) => { let m = 0; for (const x of b) m = Math.max(m, Math.abs(x)); return b.map((x) => (x * tope) / m); };

/** El fondo del corte: una nota grave que respira, un goteo y maderas que crujen. */
function noche() {
  const len = Math.round(16 * SR), b = buf(17.5);
  for (const [f, v, hz] of [[55, 0.5, 0.0625], [55.4, 0.4, 0.125], [82.4, 0.24, 0.1875], [116.5, 0.1, 0.125]]) for (let i = 0; i < len; i++) b[i] += Math.sin((TAU * Math.round(f * 16) * i) / len) * v * (0.6 + 0.4 * Math.sin(TAU * hz * (i / SR)));
  for (const at of [1.6, 5.1, 8.9, 13.2]) { voice(b, { f0: 1500, f1: 2300, dur: 0.06, vol: 0.12, at, k: 4 }); voice(b, { f0: 1300, f1: 2000, dur: 0.05, vol: 0.06, at: at + 0.16, k: 4 }); }
  for (const at of [3.4, 10.7]) for (let i = 0; i < 9; i++) knock(b, 190 + i * 9, 0.1, at + i * 0.045 + rnd() * 0.02, 0.03);
  whisper(b, 6.6, 1.3, 0.05);
  return nivel(wrap(echo(room(b, 0.3, 1.4), 0.38, 0.3, 0.2), len), 0.6);
}
S.musicNoche = noche();

/** Mientras levanta la luz: un pulso que no afloja, cuatro compases que dan vueltas. */
function aguante() {
  const paso = 60 / 150 / 2, n = 64, len = Math.round(n * paso * SR), b = buf(n * paso + 1.2);
  const bajo = [0, 0, 12, 0, 0, 12, 0, 10, 0, 0, 12, 0, 3, 5, 6, 5], raiz = [0, 0, -4, -2];
  for (let i = 0; i < n; i++) {
    const at = i * paso, r = raiz[Math.floor(i / 16)], f = 73.4 * semi(bajo[i % 16] + r);
    voice(b, { f0: f, dur: paso * 0.92, vol: 0.55, at, wave: 'saw', a: 0.004, k: 2.4 });
    voice(b, { f0: f / 2, dur: paso * 0.92, vol: 0.5, at, wave: 'tri', a: 0.004, k: 2 });
    if (i % 4 === 0) thump(b, 58, 0.16, 1.1, at);
    if (i % 8 === 4) { noise(b, { f0: 1900, f1: 900, dur: 0.13, vol: 0.55, q: 0.8, at, k: 4 }); }
    noise(b, { f0: 8000, dur: 0.03, vol: i % 2 ? 0.16 : 0.08, kind: 'hp', at, k: 5 });
    if (i % 16 === 8) for (const m of [0, 3, 6]) voice(b, { f0: 293.7 * semi(m + r), dur: paso * 5, vol: 0.13, at, wave: 'saw', a: 0.02, k: 2, vib: 0.01, vibHz: 6 });
  }
  filter(b, 'lp', 5200, 0.7);
  return nivel(wrap(room(b, 0.14, 0.5), len), 0.8);
}
S.musicAguante = aguante();

export { S as SONIDOS };
if (process.argv[1] === fileURLToPath(import.meta.url)) writeOgg('corte', S, TOOL);
