import { Game } from './juego.ts';

/** Relámpago: pasan patos corriendo y hay que contar los amarillos. Se contesta con un número del 1 al 9. */
export const CUANTOS = { RUN: 6.2, SPEED: 5.4, WIDE: 7.5 };
export interface Pato { at: number; row: number; good: boolean }

export class Cuantos extends Game {
  readonly id = 'cuantos';
  readonly ducks: Pato[] = [];
  readonly right: number;
  readonly answer: number[];
  readonly when: number[];
  private readonly miss: number[];

  constructor(n: number, seed: number, dur = 11) {
    super(n, dur, seed);
    this.right = 3 + Math.floor(this.rng() * 7);
    const others = 3 + Math.floor(this.rng() * 5), total = this.right + others;
    const kinds = Array.from({ length: total }, (_, i) => i < this.right);
    for (let i = total - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    kinds.forEach((good, i) => this.ducks.push({ at: 0.2 + (i / total) * (CUANTOS.RUN - 2.9) + this.rng() * 0.25, row: Math.floor(this.rng() * 3), good }));
    this.answer = new Array<number>(n).fill(0);
    this.when = new Array<number>(n).fill(0);
    this.miss = Array.from({ length: n }, () => this.rng());
  }

  /** Dónde va ese pato, de -WIDE a WIDE. */
  x(d: Pato): number { return -CUANTOS.WIDE + (this.time - d.at) * CUANTOS.SPEED; }
  /** Ya pasaron todos: a contestar. */
  get asking(): boolean { return this.time >= CUANTOS.RUN; }

  tap(s: number, b: number): void {
    const v = Math.floor(b);
    if (this.done || this.answer[s] || v < 1 || v > 9 || this.time < 1) return;
    this.answer[s] = v;
    this.when[s] = this.time;
    this.buzz[s] = 25;
    this.emit('contesta', s);
  }

  protected tick(): void { if (this.asking && this.answer.every((a) => a > 0)) this.end(); }
  protected finish(): void { this.end(); }
  private end(): void {
    // Vale más acertar que apurarse; entre los que aciertan, gana el primero.
    for (let s = 0; s < this.n; s++) this.score[s] = this.answer[s] ? Math.max(1, 100 - Math.abs(this.answer[s] - this.right) * 20) + (this.dur - this.when[s]) * 0.5 : 0;
    this.done = true;
  }

  bot(s: number, skill: number): void {
    if (this.answer[s] || this.time < CUANTOS.RUN + 0.5 + this.miss[s] * 2.4) return;
    const off = this.miss[s] < 0.25 + skill * 0.5 ? 0 : this.miss[s] < 0.8 ? 1 : -1;
    this.tap(s, Math.max(1, Math.min(9, this.right + off)));
  }

  now(s: number): string { return this.answer[s] ? 'llego' : ''; }
  hud(s: number): string { return this.answer[s] ? `Dijiste ${this.answer[s]}` : this.asking ? '¿Cuántos eran?' : 'Contá los amarillos'; }
}
