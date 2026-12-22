// El sintetizador con el que se arman los sonidos de los juegos: voces, ruido filtrado, sala y armado del archivo.
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const SR = 22050;
export const TAU = Math.PI * 2;
let seed = 1;
/** Cada juego arranca su ruido del mismo lugar: así su archivo sale siempre igual. */
export function reseed(n = 1) { seed = n; }
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const buf = (s) => new Float32Array(Math.ceil(s * SR));
export const semi = (n) => Math.pow(2, n / 12);

/** Una voz: seno, triángulo, sierra redondeada o campana de FM, con el tono yendo de f0 a f1. */
export function voice(out, o) {
  const { f0, f1 = o.f0, dur, vol = 1, at = 0, wave = 'sine', a = 0.004, k = 4, fm = 0, ratio = 2, fmk = 6, vib = 0, vibHz = 5, hold = 0 } = o;
  const n = Math.floor(dur * SR), start = Math.floor(at * SR);
  let ph = 0;
  for (let i = 0; i < n && start + i < out.length; i++) {
    const t = i / SR, x = t / dur;
    const f = f0 * Math.pow(f1 / f0, x) * (1 + vib * Math.sin(TAU * vibHz * t));
    ph += (TAU * f) / SR;
    const env = Math.min(1, t / a) * (t < hold ? 1 : Math.exp((-k * (t - hold)) / (dur - hold))) * Math.min(1, (dur - t) / 0.012);
    let s;
    if (wave === 'sine') s = Math.sin(ph + (fm ? fm * Math.exp(-fmk * x) * Math.sin(ph * ratio) : 0));
    else if (wave === 'tri') s = (2 / Math.PI) * Math.asin(Math.sin(ph));
    else { s = 0; const top = Math.min(10, Math.floor(SR / 2.2 / f)); for (let h = 1; h <= top; h++) s += Math.sin(ph * h) / h * (wave === 'sq' ? (h % 2 ? 1 : 0) : 1); s *= 0.6; }
    out[start + i] += s * env * vol;
  }
}

/** Un filtro de dos polos que no se desarma aunque barra rápido. */
export function svf(kind, q) {
  let a = 0, b = 0;
  return (x, fc) => {
    const g = Math.tan((Math.PI * Math.min(fc, SR * 0.45)) / SR), kk = 1 / q, a1 = 1 / (1 + g * (g + kk)), a2 = g * a1, a3 = g * a2;
    const v3 = x - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3;
    a = 2 * v1 - a; b = 2 * v2 - b;
    return kind === 'lp' ? v2 : kind === 'bp' ? v1 : x - kk * v1 - v2;
  };
}

/** Ruido filtrado que barre de f0 a f1. */
export function noise(out, o) {
  const { f0, f1 = o.f0, dur, vol = 1, at = 0, kind = 'bp', q = 0.9, a = 0.002, k = 4, hold = 0 } = o;
  const n = Math.floor(dur * SR), start = Math.floor(at * SR), flt = svf(kind, q);
  for (let i = 0; i < n && start + i < out.length; i++) {
    const t = i / SR, x = t / dur;
    const env = Math.min(1, t / a) * (t < hold ? 1 : Math.exp((-k * (t - hold)) / (dur - hold))) * Math.min(1, (dur - t) / 0.012);
    out[start + i] += flt(rnd() * 2 - 1, f0 * Math.pow(f1 / f0, x)) * env * vol;
  }
}

export function filter(b, kind, fc, q = 0.7) { const f = svf(kind, q); for (let i = 0; i < b.length; i++) b[i] = f(b[i], fc); return b; }
export function drive(b, amt) { const d = Math.tanh(amt); for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * amt) / d; return b; }
export function echo(b, delay, fb, mix) { const d = Math.floor(delay * SR); const wet = new Float32Array(b.length); for (let i = d; i < b.length; i++) { wet[i] = b[i - d] + wet[i - d] * fb; } for (let i = 0; i < b.length; i++) b[i] += wet[i] * mix; return b; }

/** Una sala chica: cuatro peines y dos pasatodos. Es lo que hace que no suene a chip. */
export function room(b, mix = 0.2, time = 0.6, damp = 0.45) {
  const wet = new Float32Array(b.length);
  for (const len of [1116, 1188, 1277, 1356]) {
    const d = Math.floor((len * SR) / 44100), line = new Float32Array(d), fb = Math.pow(0.001, d / SR / time);
    let p = 0, lp = 0;
    for (let i = 0; i < b.length; i++) { const y = line[p]; lp = y * (1 - damp) + lp * damp; line[p] = b[i] + lp * fb; p = (p + 1) % d; wet[i] += y * 0.25; }
  }
  for (const len of [556, 441]) {
    const d = Math.floor((len * SR) / 44100), line = new Float32Array(d);
    let p = 0;
    for (let i = 0; i < b.length; i++) { const y = line[p], x = wet[i]; line[p] = x + y * 0.5; wet[i] = y - x * 0.5; p = (p + 1) % d; }
  }
  for (let i = 0; i < b.length; i++) b[i] = b[i] * (1 - mix * 0.4) + wet[i] * mix;
  return b;
}

/** Lleva el pico a [peak] y apaga los últimos milisegundos para que no haga clic. */
export function finish(b, peak = 0.9) {
  let top = 0;
  for (let i = 0; i < b.length; i++) top = Math.max(top, Math.abs(b[i]));
  const g = top > 0 ? peak / top : 1, fade = Math.min(b.length, Math.floor(0.02 * SR));
  for (let i = 0; i < b.length; i++) b[i] *= g * Math.min(1, (b.length - i) / fade);
  return b;
}
/** Para lo que da vueltas: la cola que se pasa del final vuelve al principio, y el empalme no se oye. */
export function wrap(b, len) { const out = b.slice(0, len); for (let i = len; i < b.length; i++) out[(i - len) % len] += b[i]; return out; }

/** Una campana de vidrio: lo que suena cuando algo vale. */
export const bell = (out, f, dur, vol, at = 0) => { voice(out, { f0: f, dur, vol, at, fm: 1.6, ratio: 3.5, fmk: 7, k: 5 }); voice(out, { f0: f * 2.01, dur: dur * 0.6, vol: vol * 0.25, at, k: 6 }); };
/** Un golpe con cuerpo: se oye en un parlante chico porque lleva armónicos, no solo el grave. */
export const thump = (out, f, dur, vol, at = 0) => { const t = buf(dur); voice(t, { f0: f * 2.2, f1: f * 0.7, dur, k: 5, a: 0.002 }); drive(t, 2.5); for (let i = 0; i < t.length; i++) { const j = Math.floor(at * SR) + i; if (j < out.length) out[j] += t[i] * vol; } };

/** Los sonidos de [S] uno atrás del otro, en 16 bits, y dónde quedó cada uno. */
export function lay(S) {
  const gap = Math.floor(0.03 * SR), names = Object.keys(S), total = names.reduce((n, k) => n + S[k].length + gap, 0);
  const pcm = Buffer.alloc(total * 2), clips = {};
  let at = 0;
  for (const k of names) {
    for (let i = 0; i < S[k].length; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, S[k][i])) * 32767), (at + i) * 2);
    clips[k] = [at / SR, S[k].length / SR];
    at += S[k].length + gap;
  }
  return { pcm, clips, total, hash: createHash('sha256').update(pcm).digest('hex').slice(0, 16) };
}

/**
 * Igual que [write] pero comprimido: Vorbis pesa la octava parte y lo entiende el navegador del proyector. La huella de
 * los sonidos queda anotada en la tabla, para que un test avise si el archivo quedó viejo. Necesita ffmpeg.
 */
export function writeOgg(name, S, tool) {
  const { pcm, clips, total, hash } = lay(S), dir = join(dirname(fileURLToPath(import.meta.url)), '../../src/assets');
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '3', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', join(dir, `${name}.ogg`)], { input: pcm });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
  const lines = Object.entries(clips).map(([k, [from, length]]) => `  ${k}: [${from}, ${length}],`);
  writeFileSync(join(dir, `${name}-clips.ts`), `// Lo arma ${tool}: no tocar a mano. Cada sonido, dónde empieza y cuánto dura, en segundos.\nexport const HUELLA = '${hash}';\nexport const CLIPS = {\n${lines.join('\n')}\n} as const;\n`);
  console.log(`${name}: ${lines.length} sonidos, ${(total / SR).toFixed(1)} s`);
}

/** Deja src/assets/<name>.wav y src/assets/<name>-clips.ts con todos los sonidos de [S] uno atrás del otro. */
export function write(name, S) {
  const gap = Math.floor(0.03 * SR), names = Object.keys(S);
  const total = names.reduce((n, k) => n + S[k].length + gap, 0);
  const pcm = Buffer.alloc(44 + total * 2);
  pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + total * 2, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22);
  pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(total * 2, 40);
  let at = 0;
  const lines = [];
  for (const k of names) {
    for (let i = 0; i < S[k].length; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, S[k][i])) * 32767), 44 + (at + i) * 2);
    lines.push(`  ${k}: [${at / SR}, ${S[k].length / SR}],`);
    at += S[k].length + gap;
  }
  const dir = join(dirname(fileURLToPath(import.meta.url)), '../../src/assets');
  writeFileSync(join(dir, `${name}.wav`), pcm);
  writeFileSync(join(dir, `${name}-clips.ts`), `// Lo arma tools/sonido/${name}.mjs: no tocar a mano. Cada sonido, dónde empieza y cuánto dura, en segundos.\nexport const CLIPS = {\n${lines.join('\n')}\n} as const;\n`);
  console.log(`${name}: ${names.length} sonidos, ${(total / SR).toFixed(1)} s, ${(pcm.length / 1024).toFixed(0)} kB`);
}
