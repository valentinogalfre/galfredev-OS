import { Game } from './juego.ts';

/** Relámpago: inflá el globo todo lo que te animes. El que revienta no suma; de los que quedan, gana el más grande. */
export class Globo extends Game {
  readonly id = 'globo';
  /** Cuánto infló cada uno, de 0 a 1. Cada globo aguanta distinto y nadie sabe cuánto. */
  readonly size: number[];
  readonly popped: boolean[];
  readonly tied: boolean[];
  private readonly limit: number[];
  private readonly goal: number[];

  constructor(n: number, seed: number, dur = 10) {
    super(n, dur, seed);
    this.size = new Array<number>(n).fill(0.12);
    this.popped = new Array<boolean>(n).fill(false);
    this.tied = new Array<boolean>(n).fill(false);
    this.limit = Array.from({ length: n }, () => 0.66 + this.rng() * 0.34);
    this.goal = Array.from({ length: n }, () => this.rng());
  }

  /** Cuánto tiembla: avisa, pero tarde. */
  strain(s: number): number { return this.popped[s] ? 0 : Math.max(0, (this.size[s] - this.limit[s] + 0.14) / 0.14); }

  tap(): void { /* se infla apretando */ }

  protected tick(dt: number): void {
    let open = 0;
    for (let s = 0; s < this.n; s++) {
      if (this.popped[s] || this.tied[s]) continue;
      open++;
      if (this.hold[s]) {
        this.size[s] += dt * (0.13 + this.size[s] * 0.06);
        if (this.strain(s) > 0) this.buzz[s] = Math.max(this.buzz[s], 20);
        if (this.size[s] >= this.limit[s]) {
          this.popped[s] = true;
          this.alive[s] = false;
          this.score[s] = 0;
          this.buzz[s] = 300;
          this.emit('revienta', s, { n: this.size[s] });
          continue;
        }
      } else if (this.size[s] > 0.13 && this.size[s] < 0.99) {
        // Soltar es atarlo: no hay segunda oportunidad.
        this.tied[s] = true;
        this.emit('ata', s, { n: this.size[s] });
      }
      this.score[s] = Math.round(this.size[s] * 100);
    }
    if (!open) this.done = true;
  }

  bot(s: number, skill: number): void {
    const stop = 0.42 + skill * 0.2 + this.goal[s] * 0.28;
    this.setInput(s, 0, 0, this.time > 0.25 + this.goal[s] * 0.5 && this.size[s] < stop);
  }

  now(s: number): string { return this.popped[s] ? 'mal' : this.tied[s] ? 'llego' : ''; }
  hud(s: number): string { return this.popped[s] ? '¡Pum!' : this.tied[s] ? `Atado en ${this.score[s]}` : `${this.score[s]}`; }
}
