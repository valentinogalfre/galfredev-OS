import { Game } from './juego.ts';

/** Relámpago: el pregonero tira tortas. Agachate cuando te la tira, no cuando amaga. Tres tortas. */
export type TortazoState = 'espera' | 'amaga' | 'tira' | 'mira';
export const TORTAZO = { PIES: 3, WINDOW: 0.95 };

export class Tortazo extends Game {
  readonly id = 'tortazo';
  state: TortazoState = 'espera';
  pie = 0;
  t = 0;
  /** En qué va cada uno con esta torta: 0 parado, 1 agachado a tiempo, 2 se comió el amague, 3 torta en la cara. */
  readonly duck: number[];
  private readonly react: number[];
  private len = 0;
  private feints = 0;

  constructor(n: number, seed: number, dur = 14) {
    super(n, dur, seed);
    this.duck = new Array<number>(n).fill(0);
    this.react = new Array<number>(n).fill(0);
    this.go('espera', 1.1 + this.rng());
    this.feints = this.rng() < 0.5 ? 1 : 0;
  }

  private go(state: TortazoState, len: number): void {
    this.state = state;
    this.t = 0;
    this.len = len;
  }

  tap(s: number): void {
    if (this.done || this.duck[s]) return;
    if (this.state === 'tira') {
      this.duck[s] = 1;
      this.react[s] = this.t;
      const first = this.duck.filter((d) => d === 1).length === 1;
      this.score[s] += Math.max(1, Math.round((1 - this.t / TORTAZO.WINDOW) * 10)) + (first ? 3 : 0);
      this.buzz[s] = 30;
      this.emit('agacha', s, { big: first });
    } else if (this.state === 'amaga' || this.state === 'espera') {
      this.duck[s] = 2;
      this.buzz[s] = 160;
      this.emit('pica', s);
    }
  }

  protected tick(dt: number): void {
    this.t += dt;
    if (this.t < this.len) return;
    if (this.state === 'espera') {
      if (this.feints > 0) { this.feints--; this.go('amaga', 0.6); this.emit('amaga', -1); return; }
      this.go('tira', TORTAZO.WINDOW);
      this.emit('tira', -1);
    } else if (this.state === 'amaga') this.go('espera', 0.6 + this.rng() * 1.3);
    else if (this.state === 'tira') {
      for (let s = 0; s < this.n; s++) if (this.duck[s] !== 1) { this.duck[s] = 3; this.buzz[s] = 300; this.emit('torta', s); }
      this.go('mira', 0.9);
    } else {
      this.pie++;
      if (this.pie >= TORTAZO.PIES) { this.done = true; return; }
      this.duck.fill(0);
      this.feints = Math.floor(this.rng() * 2.4);
      this.go('espera', 0.7 + this.rng() * 1.1);
    }
  }

  bot(s: number, skill: number, dt: number): void {
    if (this.duck[s]) { this.botT[s] = 0; return; }
    if (this.state === 'espera' || this.state === 'mira') { this.botT[s] = 0; return; }
    if (this.botT[s] === 0) this.botT[s] = this.state === 'amaga' && this.rng() > 0.1 + (1 - skill) * 0.4 ? 99 : 0.24 + (1 - skill) * 0.4 + this.rng() * 0.25;
    this.botT[s] -= dt;
    if (this.botT[s] <= 0) { this.tap(s); this.botT[s] = 0; }
  }

  now(s: number): string { return ['', 'llego', 'mal', 'mal'][this.duck[s]]; }
  hud(s: number): string { return ['Esperá…', '¡Zafaste!', 'Era un amague', 'Torta'][this.duck[s]]; }
}
