import type { Pincel } from './atlas.ts';

/** Trazos de todos los días, para no repetirlos en cada juego. */
export const TAU = Math.PI * 2;
export const css = (color: number): string => `#${('000000' + (color & 0xffffff).toString(16)).slice(-6)}`;

export function disco(c: Pincel, x: number, y: number, r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

export function ovalo(c: Pincel, x: number, y: number, rx: number, ry: number, color: string, giro = 0): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, giro, 0, TAU);
  c.fill();
}

export function caja(c: Pincel, x: number, y: number, w: number, h: number, r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.fill();
}

export function poli(c: Pincel, puntos: number[], color: string): void {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < puntos.length; i += 2) c.lineTo(puntos[i], puntos[i + 1]);
  c.closePath();
  c.fill();
}

export function trazo(c: Pincel, puntos: number[], ancho: number, color: string): void {
  c.strokeStyle = color;
  c.lineWidth = ancho;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i < puntos.length; i += 2) c.lineTo(puntos[i], puntos[i + 1]);
  c.stroke();
}

/** Un color entre otros dos. */
export function mezcla(a: number, b: number, t: number): number {
  const m = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s;
  return m(16) | m(8) | m(0);
}

/** Una mancha de luz que se apaga hacia el borde. */
export function brillo(c: Pincel, r: number, medio = 0.35): void {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(medio, 'rgba(255,255,255,.42)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(-r, -r, r * 2, r * 2);
}

/** Azar que se repite: la misma semilla da siempre lo mismo. */
export function azar(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
