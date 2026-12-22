import { Game, TAU, clamp, turn } from './juego.ts';

export interface Duck { val: number; slot: number; state: 'agua' | 'arriba' | 'viaja'; t: number; from: number; by: number }
export const PATOS = { SLOTS: 12, VALUES: [5, 5, 1, 1, 1, 1, 1, 1, -2, -2], REACH: 0.2, DOWN: 0.55, UP: 0.35, SHOW: 1, TRAVEL: 1.5, SPIN: 0.22 };

export class Patos extends Game {
  readonly id = 'patos';
  readonly ducks: Duck[];
  /** Cuánto giró el estanque. */
  spin = 0;
  /** Dónde está la caña de cada uno, y cuánto bajó de 0 a 1. */
  readonly rod: number[];
  readonly down: number[];
  private readonly rising: boolean[];
  private readonly goal: number[];

  constructor(n: number, seed: number, dur = 60) {
    super(n, dur, seed);
    const slots = Array.from({ length: PATOS.SLOTS }, (_, i) => i);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    this.ducks = PATOS.VALUES.map((val, i) => ({ val, slot: slots[i], state: 'agua' as const, t: 0, from: slots[i], by: -1 }));
    this.rod = Array.from({ length: n }, (_, i) => (TAU * i) / n);
    this.down = new Array<number>(n).fill(0);
    this.rising = new Array<boolean>(n).fill(false);
    this.goal = new Array<number>(n).fill(-1);
  }

  /** El ángulo de un pato en el estanque, contando el giro y el viaje a su lugar nuevo. */
  angleOf(d: Duck): number {
    const to = (TAU * d.slot) / PATOS.SLOTS;
    if (d.state !== 'viaja') return this.spin + to;
    const from = (TAU * d.from) / PATOS.SLOTS;
    const k = 1 - d.t / PATOS.TRAVEL;
    return this.spin + from + turn(to - from) * (k * k * (3 - 2 * k));
  }

  tap(): void { /* la caña baja mientras se mantiene apretado */ }

  protected tick(dt: number): void {
    this.spin += PATOS.SPIN * dt;
    for (const d of this.ducks) {
      if (d.state === 'agua') continue;
      d.t -= dt;
      if (d.t > 0) continue;
      if (d.state === 'arriba') {
        const used = new Set(this.ducks.map((o) => o.slot));
        const free = Array.from({ length: PATOS.SLOTS }, (_, i) => i).filter((i) => !used.has(i));
        d.from = d.slot;
        d.slot = free[Math.floor(this.rng() * free.length)];
        d.state = 'viaja';
        d.t = PATOS.TRAVEL;
      } else {
        d.state = 'agua';
        d.by = -1;
      }
    }
    for (let s = 0; s < this.n; s++) {
      if (this.down[s] === 0) this.rod[s] += this.ax[s] * 2.4 * dt;
      if (this.rising[s]) {
        this.down[s] = Math.max(0, this.down[s] - dt / PATOS.UP);
        if (this.down[s] === 0 && !this.hold[s]) this.rising[s] = false;
        continue;
      }
      if (!this.hold[s]) { this.down[s] = Math.max(0, this.down[s] - dt / PATOS.UP); continue; }
      this.down[s] = Math.min(1, this.down[s] + dt / PATOS.DOWN);
      if (this.down[s] < 1) continue;
      this.rising[s] = true;
      let got: Duck | null = null;
      let best = PATOS.REACH;
      for (const d of this.ducks) {
        if (d.state !== 'agua') continue;
        const off = Math.abs(turn(this.angleOf(d) - this.rod[s]));
        if (off < best) { best = off; got = d; }
      }
      if (!got) { this.emit('nada', s); continue; }
      got.state = 'arriba';
      got.t = PATOS.SHOW;
      got.by = s;
      this.score[s] += got.val;
      this.buzz[s] = got.val > 0 ? 40 : 150;
      this.emit('pato', s, { n: got.val, x: this.ducks.indexOf(got), big: got.val >= 5 });
    }
  }

  bot(s: number, skill: number, dt: number): void {
    if (this.rising[s] || this.down[s] > 0) { this.setInput(s, 0, 0, this.down[s] > 0 && !this.rising[s]); return; }
    this.botT[s] -= dt;
    let g = this.goal[s];
    if (g < 0 || this.ducks[g].state !== 'agua' || this.botT[s] < -6) {
      // El fino va al dorado y esquiva al negro; el flojo agarra lo que tiene cerca.
      let best = -1;
      let bestV = -9;
      this.ducks.forEach((d, i) => {
        if (d.state !== 'agua') return;
        const v = d.val - Math.abs(turn(this.angleOf(d) - this.rod[s])) * 0.5 + this.rng() * (1 - skill) * 3;
        if (v > bestV) { bestV = v; best = i; }
      });
      g = this.goal[s] = best;
      this.botT[s] = 0.2 + (1 - skill) * 0.6;
    }
    if (g < 0) { this.setInput(s, 0, 0, false); return; }
    // Apunta adelante de donde va a estar el pato cuando la caña termine de bajar.
    const off = turn(this.angleOf(this.ducks[g]) + PATOS.SPIN * PATOS.DOWN - this.rod[s]);
    const close = Math.abs(off) < 0.06 + (1 - skill) * 0.12;
    this.setInput(s, close ? 0 : clamp(off * 4, -1, 1), 0, close && this.botT[s] <= 0);
    if (close && this.botT[s] <= 0) this.goal[s] = -1;
  }

  hud(s: number): string {
    return `Llevás ${this.score[s]}`;
  }
}
