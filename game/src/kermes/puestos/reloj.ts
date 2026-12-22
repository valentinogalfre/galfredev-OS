import { Game, LAG } from './juego.ts';

/** Relámpago: tocá a los siete segundos justos. El reloj se tapa a los dos. */
export const RELOJ = { GOAL: 7, HIDE: 2.2 };

export class Reloj extends Game {
  readonly id = 'reloj';
  /** En qué momento tocó cada uno, o -1. */
  readonly at: number[];
  private readonly plan: number[];

  constructor(n: number, seed: number, dur = 10) {
    super(n, dur, seed);
    this.at = new Array<number>(n).fill(-1);
    this.plan = Array.from({ length: n }, () => (this.rng() + this.rng() - 1));
  }

  get hidden(): boolean { return this.time > RELOJ.HIDE && !this.done && this.time < this.dur - 0.05; }

  tap(s: number): void {
    if (this.done || this.at[s] >= 0 || this.time < 0.4) return;
    this.at[s] = this.time - LAG;
    this.score[s] = Math.max(1, Math.round(1000 - Math.abs(this.error(s)) * 140));
    this.buzz[s] = 40;
    this.emit('toca', s);
  }

  /** Cuánto le erró, en segundos. */
  error(s: number): number { return this.at[s] - RELOJ.GOAL; }

  protected tick(): void { if (this.at.every((t) => t >= 0) && this.time > RELOJ.GOAL + 0.3) this.done = true; }

  bot(s: number, skill: number): void {
    if (this.at[s] < 0 && this.time >= RELOJ.GOAL + this.plan[s] * (0.4 + (1 - skill) * 2.6)) this.tap(s);
  }

  now(s: number): string { return this.at[s] < 0 ? '' : 'llego'; }
  hud(s: number): string { return this.at[s] < 0 ? 'A los 7 justos' : 'Ya está'; }
}
