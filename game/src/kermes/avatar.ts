/**
 * El muñeco en dos dimensiones: la cara que se pega al modelo en la pared y el retrato que se ve en el celular.
 * Todo se dibuja con trazos, sin imágenes: así pared y celular muestran la misma cara.
 */
import { COLORS, type Look } from './protocol.ts';

export const MOODS = ['normal', 'festejo', 'bronca', 'susto', 'guino', 'parpadeo'] as const;
export type Mood = typeof MOODS[number];

const INK = '#17130f';
export const cssColor = (n: number): string => `#${COLORS[n % COLORS.length].toString(16).padStart(6, '0')}`;

type Ctx = CanvasRenderingContext2D;
const dot = (c: Ctx, x: number, y: number, r: number, fill = INK) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const line = (c: Ctx, pts: number[], w: number, color = INK) => {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
};
const arc = (c: Ctx, x: number, y: number, r: number, a0: number, a1: number, w: number, color = INK) => {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke();
};

/** Dibuja una cara en un cuadrado de lado `s` con la esquina en (x, y). */
export function drawFace(c: Ctx, face: string, mood: Mood, x: number, y: number, s: number): void {
  c.save();
  c.translate(x, y);
  c.scale(s / 100, s / 100);
  const ey = 42;
  const lx = 31;
  const rx = 69;
  // Las cejas dicen el ánimo; la forma de los ojos, quién es.
  const eye = (ex: number, left: boolean) => {
    const closed = mood === 'festejo' || mood === 'parpadeo' || (mood === 'guino' && left);
    if (face === 'parche' && !left) {
      c.fillStyle = INK; c.beginPath(); c.ellipse(ex, ey, 13, 11, 0, 0, 7); c.fill();
      line(c, [ex - 12, ey - 6, 14, 22], 4); line(c, [ex + 12, ey - 6, 96, 30], 4);
      return;
    }
    if (closed) return arc(c, ex, ey + 3, 8, Math.PI * 1.1, Math.PI * 1.9, 5);
    if (mood === 'susto') { dot(c, ex, ey, 11, '#fff'); dot(c, ex, ey, 4.5); arc(c, ex, ey, 11, 0, 7, 2.5); return; }
    if (face === 'picaro') { c.fillStyle = INK; c.beginPath(); c.ellipse(ex, ey, 8, 5.5, 0, 0, 7); c.fill(); dot(c, ex + 2.5, ey - 1.5, 1.8, '#fff'); return; }
    if (face === 'serio') { c.fillStyle = INK; c.fillRect(ex - 8, ey - 3, 16, 6.5); return; }
    dot(c, ex, ey, face === 'payaso' ? 6 : 7.5);
    dot(c, ex + 2.4, ey - 2.6, 2.2, '#fff');
  };
  eye(lx, true);
  eye(rx, false);
  const brow = mood === 'bronca' ? 9 : mood === 'susto' ? -5 : face === 'serio' ? 3 : face === 'picaro' ? 0 : -1;
  if (mood !== 'festejo' || face === 'serio') {
    line(c, [lx - 10, ey - 15 - brow * 0.6 + (face === 'picaro' ? -5 : 0), lx + 9, ey - 15 + brow * 0.6], 4.5);
    if (!(face === 'parche')) line(c, [rx - 9, ey - 15 + brow * 0.6, rx + 10, ey - 15 - brow * 0.6], 4.5);
  }
  if (face === 'pecas') for (const [px, py] of [[20, 57], [27, 61], [33, 56], [67, 56], [73, 61], [80, 57]]) dot(c, px, py, 1.9, 'rgba(23,19,15,.55)');
  if (face === 'anteojos') {
    arc(c, lx, ey, 14, 0, 7, 3.5); arc(c, rx, ey, 14, 0, 7, 3.5); line(c, [lx + 14, ey, rx - 14, ey], 3.5);
  }
  if (face === 'payaso') {
    dot(c, 50, 57, 9, '#e23b2e'); dot(c, 47, 54, 2.6, 'rgba(255,255,255,.7)');
    dot(c, 17, 62, 7, 'rgba(226,59,46,.45)'); dot(c, 83, 62, 7, 'rgba(226,59,46,.45)');
  }
  // La boca.
  const my = face === 'bigote' ? 79 : 72;
  if (mood === 'festejo') {
    c.fillStyle = INK; c.beginPath(); c.arc(50, my - 5, 15, 0, Math.PI); c.closePath(); c.fill();
    c.fillStyle = '#e8695a'; c.beginPath(); c.arc(50, my + 5, 7, Math.PI, 0); c.fill();
  } else if (mood === 'bronca') {
    arc(c, 50, my + 12, 13, Math.PI * 1.2, Math.PI * 1.8, 5);
  } else if (mood === 'susto') {
    c.fillStyle = INK; c.beginPath(); c.ellipse(50, my + 1, 7, 9.5, 0, 0, 7); c.fill();
  } else if (face === 'serio') {
    line(c, [40, my, 60, my], 5);
  } else if (face === 'picaro' || mood === 'guino') {
    arc(c, 52, my - 9, 15, Math.PI * 0.12, Math.PI * 0.72, 5);
  } else {
    arc(c, 50, my - 10, 15, Math.PI * 0.18, Math.PI * 0.82, 5);
  }
  if (face === 'bigote') {
    c.fillStyle = INK;
    c.beginPath(); c.moveTo(50, 62); c.quadraticCurveTo(34, 54, 22, 66); c.quadraticCurveTo(36, 74, 50, 67);
    c.quadraticCurveTo(64, 74, 78, 66); c.quadraticCurveTo(66, 54, 50, 62); c.fill();
  }
  c.restore();
}

/** La tira de caras que usa el modelo: un cuadro por ánimo. */
export function faceStrip(face: string, size = 128): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size * 8;
  canvas.height = size;
  const c = canvas.getContext('2d') as Ctx;
  MOODS.forEach((m, i) => drawFace(c, face, m, i * size, 0, size));
  return canvas;
}

const HAIR: Record<string, string> = { flequillo: '#5a3a22', rulos: '#2a1c14', colita: '#8a4b22', cresta: '#c9482f', rodete: '#141414', afro: '#3a2416', largo: '#d9b25a' };

/** El retrato: cabeza, hombros, peinado, gorro y accesorio, en un cuadrado de lado `s`. */
export function drawAvatar(c: Ctx, look: Look, s: number, mood: Mood = 'normal', x = 0, y = 0): void {
  c.save();
  c.translate(x, y);
  c.scale(s / 200, s / 200);
  const col = cssColor(look.color);
  const hair = HAIR[look.pelo] || '';
  const blob = (px: number, py: number, rx: number, ry: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, 7); c.fill(); };
  const rect = (px: number, py: number, w: number, h: number, r: number, fill: string) => {
    c.fillStyle = fill; c.beginPath();
    c.moveTo(px + r, py); c.arcTo(px + w, py, px + w, py + h, r); c.arcTo(px + w, py + h, px, py + h, r); c.arcTo(px, py + h, px, py, r); c.arcTo(px, py, px + w, py, r); c.fill();
  };
  // Lo que va detrás de la cabeza.
  if (look.extra === 'capa') rect(38, 150, 124, 60, 10, '#e4a32b');
  if (look.pelo === 'largo') rect(42, 70, 116, 110, 30, hair);
  if (look.pelo === 'afro') blob(100, 84, 82, 74, hair);
  if (look.pelo === 'colita') blob(160, 96, 16, 34, hair);
  // Hombros y cuello.
  rect(46, 158, 108, 60, 22, col);
  c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(46, 190, 108, 12);
  rect(88, 142, 24, 26, 6, col);
  // Cabeza.
  blob(100, 98, 58, 55, col);
  c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.ellipse(82, 72, 26, 18, -0.5, 0, 7); c.fill();
  // Peinado, por delante.
  if (look.pelo === 'flequillo') { c.fillStyle = hair; c.beginPath(); c.arc(100, 96, 59, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(120, 78, 96, 70); c.quadraticCurveTo(70, 80, 42, 92); c.fill(); }
  if (look.pelo === 'rulos') for (const [px, py] of [[52, 70], [70, 50], [94, 42], [118, 46], [140, 58], [152, 78]]) blob(px, py, 19, 19, hair);
  if (look.pelo === 'colita' || look.pelo === 'rodete' || look.pelo === 'largo') { c.fillStyle = hair; c.beginPath(); c.arc(100, 96, 59, Math.PI * 1.05, Math.PI * 1.95); c.quadraticCurveTo(100, 52, 44, 84); c.fill(); }
  if (look.pelo === 'rodete') { blob(100, 34, 22, 20, hair); c.fillStyle = '#c9482f'; c.fillRect(84, 48, 32, 6); }
  if (look.pelo === 'cresta') { c.fillStyle = hair; c.beginPath(); c.moveTo(72, 52); for (let i = 0; i < 5; i++) { c.lineTo(78 + i * 11, 14 + Math.abs(i - 2) * 7); c.lineTo(84 + i * 11, 44); } c.lineTo(72, 52); c.fill(); }
  if (look.pelo === 'afro') { c.fillStyle = hair; c.beginPath(); c.arc(100, 96, 60, Math.PI * 1.08, Math.PI * 1.92); c.quadraticCurveTo(100, 60, 44, 78); c.fill(); }
  // La cara.
  drawFace(c, look.cara, mood, 55, 58, 90);
  // Gorro.
  const g = look.gorro;
  if (g === 'papel') { c.fillStyle = '#f1ede6'; c.beginPath(); c.moveTo(48, 60); c.lineTo(100, 4); c.lineTo(152, 60); c.fill(); c.fillStyle = '#d8d2c6'; c.fillRect(44, 54, 112, 10); }
  if (g === 'boina') { blob(106, 46, 62, 20, '#c9482f'); c.fillStyle = '#c9482f'; c.fillRect(108, 20, 5, 10); }
  if (g === 'visera') { c.fillStyle = '#e4a32b'; c.beginPath(); c.arc(100, 70, 58, Math.PI, 0); c.fill(); rect(30, 60, 84, 14, 7, '#1b1b1a'); }
  if (g === 'lana') { c.fillStyle = '#3f6f9c'; c.beginPath(); c.arc(100, 74, 60, Math.PI, 0); c.fill(); rect(38, 62, 124, 20, 8, '#f1ede6'); blob(100, 14, 14, 14, '#f1ede6'); }
  if (g === 'pato') { blob(100, 44, 40, 26, '#f4c430'); blob(100, 22, 20, 18, '#f4c430'); rect(88, 26, 24, 9, 4, '#f07a1a'); dot(c, 92, 17, 3); dot(c, 108, 17, 3); }
  if (g === 'galera') { rect(60, -2, 80, 58, 4, '#141414'); c.fillStyle = '#e4a32b'; c.fillRect(60, 40, 80, 12); rect(36, 52, 128, 12, 6, '#141414'); }
  if (g === 'sapo') { c.fillStyle = '#58b04c'; c.beginPath(); c.arc(100, 78, 62, Math.PI, 0); c.fill(); rect(44, 66, 112, 14, 7, '#6cc45c'); for (const px of [72, 128]) { dot(c, px, 24, 17, '#6cc45c'); dot(c, px, 24, 11, '#fff'); dot(c, px, 25, 6); } line(c, [80, 56, 100, 60, 120, 56], 4, '#1f5a2a'); }
  if (g === 'corona') { c.fillStyle = '#f4c430'; c.beginPath(); c.moveTo(56, 60); c.lineTo(56, 22); c.lineTo(78, 42); c.lineTo(100, 14); c.lineTo(122, 42); c.lineTo(144, 22); c.lineTo(144, 60); c.fill(); }
  // Accesorio.
  const e = look.extra;
  if (e === 'panuelo') { c.fillStyle = '#c9482f'; c.beginPath(); c.moveTo(60, 150); c.lineTo(140, 150); c.lineTo(100, 190); c.fill(); rect(60, 146, 80, 12, 6, '#c9482f'); }
  if (e === 'mono') { c.fillStyle = '#e4a32b'; c.beginPath(); c.moveTo(100, 164); c.lineTo(72, 150); c.lineTo(72, 178); c.lineTo(100, 164); c.lineTo(128, 150); c.lineTo(128, 178); c.fill(); dot(c, 100, 164, 7, '#c98a1c'); }
  if (e === 'escarapela') { dot(c, 128, 182, 13, '#8fc4ea'); dot(c, 128, 182, 8, '#fff'); dot(c, 128, 182, 3.5, '#8fc4ea'); }
  if (e === 'delantal') { rect(66, 170, 68, 40, 6, '#f1ede6'); line(c, [70, 172, 88, 150], 5, '#f1ede6'); line(c, [130, 172, 112, 150], 5, '#f1ede6'); }
  if (e === 'salvavidas') { rect(28, 168, 144, 30, 15, '#fff4e0'); for (const px of [36, 90, 144]) { c.fillStyle = '#d8303f'; c.fillRect(px, 168, 20, 30); } }
  if (e === 'capa') rect(64, 146, 72, 12, 6, '#e4a32b');
  c.restore();
}

/** El retrato como imagen, para meterlo en el HTML. */
export function avatarUrl(look: Look, size = 96, mood: Mood = 'normal'): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  drawAvatar(canvas.getContext('2d') as Ctx, look, size, mood);
  return canvas.toDataURL();
}
