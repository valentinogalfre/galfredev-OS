import { Game } from './juego.ts';

export const MARTILLO = { SPEED: [0.7, 0.95, 1.25], BAND: [0.14, 0.1, 0.07], TRIES: 3, BONUS: 15 };

export class Martillo extends Game {
  readonly id = 'martillo';
  readonly tries: number[];
  /** El último golpe de cada uno, de 0 a 1, o -1 si todavía no pegó. Los tres golpes suman. */
  readonly last: number[];
  readonly bell: boolean[];
  readonly planted: boolean[];
  readonly wait: number[];
  private readonly phase: number[];

  constructor(n: number, seed: number, dur = 45) {
    super(n, dur, seed);
    this.tries = new Array<number>(n).fill(0);
    this.last = new Array<number>(n).fill(-1);
    this.wait = new Array<number>(n).fill(0);
    this.bell = new Array<boolean>(n).fill(false);
    this.planted = new Array<boolean>(n).fill(false);
    this.phase = Array.from({ length: n }, () => this.rng() * 2);
  }

  /** Dónde está la aguja de ese asiento, de 0 a 1. */
  needle(s: number): number {
    return 1 - Math.abs((this.phase[s] % 2) - 1);
  }

  /** Desde dónde suena la campana en el golpe que le toca a ese asiento. */
  bellFrom(s: number): number {
    return 1 - MARTILLO.BAND[Math.min(this.tries[s], MARTILLO.TRIES - 1)];
  }

  tap(s: number, b: number): void {
    if (this.done || this.planted[s] || this.wait[s] > 0) return;
    if (b !== 0 || this.tries[s] >= MARTILLO.TRIES) return;
    const v = this.needle(s);
    const bell = v >= this.bellFrom(s);
    this.last[s] = v;
    this.bell[s] = bell;
    this.tries[s]++;
    this.wait[s] = 1.5;
    this.score[s] += Math.round(v * 100) + (bell ? MARTILLO.BONUS : 0);
    if (bell) this.feats[s]++;
    this.buzz[s] = bell ? 120 : 30;
    this.emit('golpe', s, { n: v, big: bell });
    if (this.tries[s] >= MARTILLO.TRIES) this.planted[s] = true;
  }

  protected tick(dt: number): void {
    let open = false;
    for (let s = 0; s < this.n; s++) {
      if (this.wait[s] > 0) this.wait[s] -= dt;
      else if (!this.planted[s]) this.phase[s] += 2 * MARTILLO.SPEED[Math.min(this.tries[s], 2)] * dt;
      if (!this.planted[s] || this.wait[s] > 0) open = true;
    }
    if (!open) this.done = true;
  }

  bot(s: number, skill: number, dt: number): void {
    if (this.planted[s] || this.wait[s] > 0) return;
    this.botT[s] -= dt;
    const aim = 0.97 - (1 - skill) * 0.3;
    if (this.botT[s] <= 0 && this.needle(s) >= aim - this.rng() * (1 - skill) * 0.25) {
      this.tap(s, 0);
      this.botT[s] = 0.4;
    }
  }

  hud(s: number): string {
    if (this.planted[s]) return `Sumaste ${this.score[s]}`;
    return this.tries[s] === 0 ? 'Golpe 1 de 3' : `Golpe ${this.tries[s] + 1} de 3 · llevás ${this.score[s]}`;
  }
}
