// Los sonidos de Patas para arriba. Todo sale de cuentas, sin grabaciones de nadie:
//   node tools/sonido/patas.mjs
import { fileURLToPath } from 'node:url';
import { SR, reseed, rnd, buf, semi, voice, noise, filter, drive, room, finish, wrap, bell, thump, writeOgg } from './sinte.mjs';

const C5 = 523.25, TOOL = 'tools/sonido/patas.mjs';
const make = (seconds, fill, mix = 0.14, time = 0.4, peak = 0.9) => { const b = buf(seconds); fill(b); return finish(mix > 0 ? room(b, mix, time) : b, peak); };
const knock = (b, f, vol = 1, at = 0, dur = 0.09) => { voice(b, { f0: f, f1: f * 0.8, dur, vol, at, fm: 1.2, ratio: 2.76, fmk: 9, k: 6, a: 0.001 }); noise(b, { f0: f * 3, f1: f * 1.5, dur: 0.02, vol: vol * 0.5, at, q: 1.2, k: 6 }); };
/** Una placa de marimba: madera hueca, corta y redonda. */
const marimba = (b, f, vol, at) => { voice(b, { f0: f, dur: 0.42, vol, at, k: 5, a: 0.002 }); voice(b, { f0: f * 3.93, dur: 0.09, vol: vol * 0.35, at, k: 6, a: 0.001 }); noise(b, { f0: 2600, f1: 1200, dur: 0.012, vol: vol * 0.4, at, k: 5 }); };
/** Un metal chiquito y dibujado, como de circo de barrio. */
const bronce = (b, f, dur, vol, at) => { for (const d of [-0.05, 0.05]) voice(b, { f0: f * semi(d), dur, vol: vol * 0.5, at, wave: 'saw', a: 0.02, k: 1.2, hold: dur * 0.6, vib: 0.006, vibHz: 5.6 }); };

reseed(73);
const S = {};
// Darse vuelta: un silbido de émbolo, para arriba o para abajo.
S.sube = make(0.36, (b) => { voice(b, { f0: 330, f1: 1180, dur: 0.24, vol: 0.8, wave: 'tri', a: 0.008, k: 1.4 }); noise(b, { f0: 700, f1: 3400, dur: 0.2, vol: 0.4, q: 0.9, a: 0.02, k: 2 }); }, 0.1, 0.25);
S.baja = make(0.36, (b) => { voice(b, { f0: 1180, f1: 330, dur: 0.24, vol: 0.8, wave: 'tri', a: 0.008, k: 1.4 }); noise(b, { f0: 3400, f1: 700, dur: 0.2, vol: 0.4, q: 0.9, a: 0.02, k: 2 }); }, 0.1, 0.25);
S.tropieza = make(0.75, (b) => { knock(b, 420, 1.1, 0, 0.12); thump(b, 120, 0.16, 1); voice(b, { f0: 760, f1: 300, dur: 0.34, vol: 0.45, at: 0.06, wave: 'tri', vib: 0.09, vibHz: 16, k: 1.8 }); knock(b, 900, 0.5, 0.16, 0.05); knock(b, 700, 0.4, 0.27, 0.05); });
S.cae = make(1.3, (b) => { voice(b, { f0: 1500, f1: 170, dur: 0.85, vol: 0.75, wave: 'tri', k: 0.8, vib: 0.02, vibHz: 7 }); noise(b, { f0: 1100, f1: 260, dur: 0.24, vol: 0.9, kind: 'lp', at: 0.88, k: 3 }); thump(b, 70, 0.22, 1, 0.88); }, 0.2, 0.6);
S.afuera = make(1.5, (b) => { [7, 6, 5, 4].forEach((n, i) => bronce(b, 294 * semi(n), i === 3 ? 0.62 : 0.2, 0.8, i * 0.24)); filter(b, 'lp', 2600); }, 0.2, 0.6);
S.pop = make(0.3, (b) => { voice(b, { f0: 420, f1: 1500, dur: 0.05, vol: 1, k: 1 }); noise(b, { f0: 4200, f1: 1800, dur: 0.05, vol: 0.7, at: 0.04, k: 4 }); }, 0.12, 0.3);
S.empanada = make(0.36, (b) => { noise(b, { f0: 1700, f1: 900, dur: 0.05, vol: 0.7, q: 1.4, k: 3 }); noise(b, { f0: 1500, f1: 800, dur: 0.05, vol: 0.5, at: 0.08, q: 1.4, k: 3 }); bell(b, 1047, 0.24, 0.55, 0.05); }, 0.1, 0.25);
S.mate = make(1.1, (b) => { for (let i = 0; i < 9; i++) noise(b, { f0: 700 + i * 90 + rnd() * 300, f1: 1100 + i * 90, dur: 0.05, vol: 0.8, at: i * 0.045, q: 3, k: 2 }); [0, 4, 7, 12, 16].forEach((n, i) => marimba(b, C5 * semi(n), 0.7, 0.44 + i * 0.055)); }, 0.16, 0.4);
S.casco = make(0.45, (b) => { knock(b, 1250, 0.9, 0, 0.06); knock(b, 1650, 0.7, 0.09, 0.06); bell(b, 880, 0.3, 0.35, 0.09); });
S.salto = make(0.5, (b) => { voice(b, { f0: 190, f1: 520, dur: 0.3, vol: 0.9, wave: 'tri', vib: 0.05, vibHz: 22, k: 1.6 }); knock(b, 300, 0.6, 0, 0.06); });
S.elastica = make(0.95, (b) => { voice(b, { f0: 120, f1: 430, dur: 0.7, vol: 1, wave: 'tri', vib: 0.12, vibHz: 13, k: 1.4 }); voice(b, { f0: 240, f1: 860, dur: 0.6, vol: 0.4, wave: 'saw', vib: 0.12, vibHz: 13, k: 2 }); filter(b, 'lp', 2800); }, 0.16, 0.5);
S.llega = make(1.4, (b) => { [[0, 0], [4, 0.1], [7, 0.2], [12, 0.3]].forEach(([n, at]) => { bronce(b, C5 * semi(n), at === 0.3 ? 0.7 : 0.12, 0.6, at); marimba(b, C5 * 2 * semi(n), 0.4, at); }); noise(b, { f0: 6500, dur: 0.6, vol: 0.2, kind: 'hp', at: 0.3, k: 3 }); }, 0.2, 0.6);
S.escoba = make(0.95, (b) => { for (const [at, v] of [[0, 1], [0.17, 0.95], [0.34, 1.1]]) { knock(b, 170, v, at, 0.1); thump(b, 84, 0.16, 1.2 * v, at); } noise(b, { f0: 900, f1: 300, dur: 0.3, vol: 0.35, at: 0.4, q: 0.7, k: 2 }); }, 0.24, 0.5);
S.compas = make(0.6, (b) => { thump(b, 60, 0.26, 1.4); noise(b, { f0: 1900, f1: 900, dur: 0.14, vol: 0.6, q: 0.7, k: 4 }); voice(b, { f0: 1760, f1: 440, dur: 0.22, vol: 0.4, wave: 'saw', k: 2 }); }, 0.2, 0.5);
S.cuenta = make(0.4, (b) => { knock(b, 880, 0.9, 0, 0.1); bell(b, 880, 0.3, 0.5); });
S.larga = make(1.1, (b) => { bell(b, 1760, 0.5, 0.6); bronce(b, C5 * 2, 0.5, 0.8, 0); bronce(b, C5 * 1.5, 0.5, 0.6, 0); thump(b, 80, 0.3, 1.1); }, 0.2, 0.5);
S.fanfarria = make(2.9, (b) => {
  for (const [n, at, d] of [[7, 0, 0.13], [7, 0.16, 0.13], [7, 0.32, 0.13], [12, 0.48, 0.42], [9, 0.96, 0.2], [12, 1.2, 0.2], [16, 1.44, 0.95]]) for (const [m, v] of [[0, 0.8], [-5, 0.45], [-12, 0.5]]) bronce(b, C5 * semi(n + m), d, v, at);
  for (const at of [0, 0.48, 0.96, 1.44]) thump(b, 84, 0.24, 1, at);
  noise(b, { f0: 6200, dur: 1, vol: 0.22, kind: 'hp', at: 1.44, k: 2.4 });
  filter(b, 'lp', 5600);
}, 0.22, 0.8);
S.timbre = make(1.2, (b) => { bell(b, 880, 0.7, 0.8); bell(b, 698, 0.8, 0.8, 0.26); }, 0.24, 0.7);
S.mueble = make(0.4, (b) => { thump(b, 74, 0.2, 1.2); noise(b, { f0: 420, f1: 180, dur: 0.12, vol: 0.8, kind: 'lp', k: 3 }); }, 0.1, 0.25);
S.madera = make(0.4, (b) => { knock(b, 240, 1.1, 0, 0.09); knock(b, 330, 0.7, 0.05, 0.07); knock(b, 280, 0.4, 0.13, 0.06); }, 0.12, 0.3);
S.olla = make(0.9, (b) => { for (const [f, v] of [[610, 0.8], [1130, 0.6], [1790, 0.5], [2520, 0.3]]) voice(b, { f0: f, dur: 0.6, vol: v, k: 4, a: 0.001 }); knock(b, 700, 0.8, 0, 0.04); voice(b, { f0: 640, dur: 0.3, vol: 0.4, at: 0.13, k: 5 }); }, 0.16, 0.4);
S.vidrio = make(0.7, (b) => { knock(b, 520, 0.6, 0, 0.06); for (let i = 0; i < 6; i++) bell(b, 1900 + rnd() * 2400, 0.22, 0.3, 0.01 + rnd() * 0.12); noise(b, { f0: 5200, dur: 0.1, vol: 0.4, kind: 'hp', k: 4 }); }, 0.16, 0.4);
S.carton = make(0.3, (b) => { noise(b, { f0: 700, f1: 320, dur: 0.1, vol: 1, q: 0.8, k: 3 }); thump(b, 110, 0.1, 0.7); }, 0.08, 0.2);

const nivel = (b, tope) => { let m = 0; for (const x of b) m = Math.max(m, Math.abs(x)); return b.map((x) => (x * tope) / m); };

/** La banda del consorcio: tuba, marimba y rasguido a contratiempo. [vivo] es la del último piso, más rápida y con bronces. */
function banda(bpm, compases, vivo, solo = false) {
  const paso = 60 / bpm / 4, n = compases * 16, len = Math.round(n * paso * SR), b = buf(n * paso + 1);
  const acordes = [[0, 4, 7], [0, 4, 7], [5, 9, 12], [5, 9, 12], [2, 5, 9], [7, 11, 14], [0, 4, 7], [7, 11, 14]], base = 65.4;
  const tema = [
    [[0, 12], [3, 16], [6, 19], [8, 16], [11, 12], [14, 7]], [[0, 9], [3, 12], [6, 7], [10, 4], [12, 7]],
    [[0, 17], [3, 21], [6, 24], [8, 21], [11, 17], [14, 12]], [[0, 14], [3, 17], [6, 12], [10, 9], [12, 12]],
    [[0, 14], [2, 17], [4, 21], [8, 17], [10, 14], [12, 9]], [[0, 11], [2, 14], [4, 19], [8, 17], [10, 14], [12, 11]],
    [[0, 12], [3, 16], [6, 19], [8, 24], [12, 19]], [[0, 23], [2, 21], [4, 19], [6, 17], [8, 14], [10, 11], [12, 7]],
  ];
  for (let c = 0; c < compases; c++) {
    const a = acordes[c % 8], at0 = c * 16 * paso;
    // La tuba, a dos tiempos: tónica y quinta.
    [[0, a[0]], [4, a[2] - 12], [8, a[0]], [12, a[2] - 12], ...(vivo ? [[14, a[1]]] : [])].forEach(([p, m]) => { voice(b, { f0: base * semi(m), dur: paso * 2.6, vol: 0.62, at: at0 + p * paso, wave: 'tri', a: 0.012, k: 1.8 }); voice(b, { f0: base * 2 * semi(m), dur: paso * 2, vol: 0.16, at: at0 + p * paso, wave: 'saw', a: 0.012, k: 2.4 }); });
    if (!solo) for (const p of [2, 6, 10, 14]) for (const m of a) voice(b, { f0: 261.6 * semi(m), dur: 0.075, vol: 0.13, at: at0 + p * paso, wave: 'saw', a: 0.003, k: 3 });
    for (const [p, m] of tema[c % 8]) { marimba(b, 261.6 * semi(m), solo ? 0.34 : 0.42, at0 + p * paso); if (vivo) bronce(b, 261.6 * semi(m), paso * 1.6, 0.2, at0 + p * paso); }
    for (let p = 0; p < 16; p++) {
      const at = at0 + p * paso;
      // El rallador de cumbia: largo, corto, corto.
      if (!solo && p % 4 !== 1) noise(b, { f0: 4200, f1: 5200, dur: p % 4 === 0 ? 0.07 : 0.03, vol: p % 4 === 0 ? 0.15 : 0.1, q: 1.2, at, a: 0.004, k: 2.4 });
      if (!solo && p % 8 === 0) thump(b, 62, 0.13, 0.8, at);
      if (!solo && p % 8 === 4) noise(b, { f0: 1700, f1: 1000, dur: 0.09, vol: 0.34, q: 0.8, at, k: 4 });
      if (vivo && p % 2 === 0) noise(b, { f0: 8200, dur: 0.03, vol: 0.12, kind: 'hp', at, k: 5 });
    }
  }
  drive(b, 0.6);
  filter(b, 'lp', 6200, 0.7);
  return nivel(wrap(room(b, 0.12, 0.4), len), 0.8);
}
S.musicSala = banda(104, 8, false, true);
S.musicEdificio = banda(126, 8, false);
S.musicFinal = banda(144, 8, true);

export { S as SONIDOS };
if (process.argv[1] === fileURLToPath(import.meta.url)) writeOgg('patas', S, TOOL);
