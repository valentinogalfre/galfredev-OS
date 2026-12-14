/** Ventanas de un segundo. Recuperar resolución despacio y evitar rebotes. */
export class Sharpness {
  private slow = 0;
  private fast = 0;
  private ceiling: number;

  constructor(max: number) { this.ceiling = max; }

  reset(): void { this.slow = this.fast = 0; }

  sample(scale: number, fps: number): number {
    this.slow = fps < 45 ? this.slow + (fps < 28 ? 2 : 1) : 0;
    this.fast = fps >= 56 ? this.fast + 1 : 0;
    if (this.slow >= 2 && scale > 0.5) {
      this.reset();
      // No repetir durante esta sesión una calidad que el equipo no sostuvo.
      this.ceiling = Math.min(this.ceiling, scale - 0.05);
      return Math.max(0.5, Math.round((scale - 0.15) * 100) / 100);
    }
    if (this.fast >= 8 && scale < this.ceiling) {
      this.reset();
      return Math.min(this.ceiling, Math.round((scale + 0.05) * 100) / 100);
    }
    return scale;
  }
}

/** En pantallas densas, subir hacia Full HD solo si los cuadros lo permiten. */
export function maxScale(w: number, h: number, dpr: number, legacy: boolean): number {
  if (legacy) return Math.min(0.85, dpr);
  const hd = Math.min(1920 / w, 1080 / h);
  return Math.min(dpr, 1.5, Math.max(1, hd));
}
