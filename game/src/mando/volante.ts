import type { Gestos } from './gestos.ts';

/** Con cuántos grados de giro del celular el volante está a fondo. */
const TOPE = 32;

/**
 * Cuánto se dobló, de -1 a 1 (positivo es a la izquierda). Se mide para dónde tira la gravedad dentro del plano de la
 * pantalla y cuánto se apartó de [derecho]: así da igual si se lo sostiene parado o recostado, si la pantalla giró, y con
 * qué signo cuenta la gravedad cada sistema.
 */
export function doblado(derecho: readonly [number, number], ahora: readonly [number, number], tope = TOPE): number {
  const [nx, ny] = derecho, [x, y] = ahora, angulo = Math.atan2(nx * y - ny * x, nx * x + ny * y), g = Math.max(-1, Math.min(1, -angulo / ((tope * Math.PI) / 180)));
  // Una zona muerta chica en el medio: el pulso de la mano no hace zigzaguear a nadie.
  return Math.abs(g) < 0.06 ? 0 : (g - Math.sign(g) * 0.06) / 0.94;
}

/** El celular como volante. Usa los sensores que ya prendió [Gestos], pero los promedia menos: acá la demora se nota. */
export class Volante {
  private derecho: [number, number] | null = null;
  private va: [number, number] | null = null;

  private readonly gestos: Gestos;

  constructor(gestos: Gestos) {
    this.gestos = gestos;
    addEventListener('devicemotion', (e) => {
      const g = e.accelerationIncludingGravity;
      // Apoyado en la mesa la gravedad casi no cae en el plano de la pantalla: no hay giro que leer.
      if (!g || g.x === null || g.y === null || Math.hypot(g.x, g.y) < 2.5) return;
      const [x, y] = this.va ?? [g.x, g.y];
      this.va = [x + (g.x - x) * 0.4, y + (g.y - y) * 0.4];
      this.derecho = this.derecho ?? this.va;
    });
  }
  get vivo(): boolean { return this.gestos.vivo && this.va !== null; }
  get giro(): number { return this.va && this.derecho ? doblado(this.derecho, this.va) : 0; }
  /** Como se lo tiene ahora pasa a ser «derecho». */
  centrar(): void { this.derecho = this.va; }
}
