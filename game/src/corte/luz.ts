import { ALTO, ANCHO, T, X0, Y0, type Plano } from './pisos.ts';

/** Hasta dónde llega un rayo desde (x, y) hacia (dx, dy) antes de chocar con algo que tape la luz. (dx, dy) mide 1. */
export function rayo(p: Plano, x: number, y: number, dx: number, dy: number, tope: number): number {
  let gx = Math.floor((x - X0) / T), gy = Math.floor((y - Y0) / T);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
  const px = dx === 0 ? Infinity : Math.abs(T / dx), py = dy === 0 ? Infinity : Math.abs(T / dy);
  let tx = dx === 0 ? Infinity : (X0 + (gx + (dx > 0 ? 1 : 0)) * T - x) / dx;
  let ty = dy === 0 ? Infinity : (Y0 + (gy + (dy > 0 ? 1 : 0)) * T - y) / dy;
  for (;;) {
    let d: number;
    if (tx < ty) { d = tx; tx += px; gx += sx; } else { d = ty; ty += py; gy += sy; }
    if (d >= tope) return tope;
    if (gx < 0 || gy < 0 || gx >= ANCHO || gy >= ALTO || p.tapa[gy * ANCHO + gx]) return d;
  }
}

/** Si desde (x, y) se ve (a, b). */
export function seVe(p: Plano, x: number, y: number, a: number, b: number): boolean {
  const dx = a - x, dy = b - y, d = Math.hypot(dx, dy);
  return d < 1 || rayo(p, x, y, dx / d, dy / d, d) >= d;
}

/** Diferencia entre dos ángulos, de -π a π. */
export function entre(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Una luz que ilumina para un lado (con [medio] ángulo a cada lado) o para todos (medio = π). */
export interface Foco { x: number; y: number; a: number; medio: number; r: number; fuerza: number; color: number }

/** Cuánto ilumina [f] el punto (x, y): 0 nada, 1 de lleno. */
export function ilumina(p: Plano, f: Foco, x: number, y: number): number {
  const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy);
  if (d > f.r || f.fuerza <= 0.05) return 0;
  // Muy cerca, la luz pega aunque no se apunte justo: con el pulgar nadie apunta tan fino.
  if (f.medio < 3 && d > 18 && Math.abs(entre(Math.atan2(dy, dx), f.a)) > f.medio + 10 / d) return 0;
  return seVe(p, f.x, f.y, x, y) ? f.fuerza : 0;
}
