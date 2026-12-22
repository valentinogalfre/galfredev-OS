import { Game, TAU, turn } from './juego.ts';

export const SORTIJA = { WINDOW: 0.26, FEINT: 0.15, FEINT_AT: 0.55, DECIDE: 1.3, RING: 2, STREAK: 3, BONUS: 5 };

export class Sortija extends Game {
  readonly id = 'sortija';
  /** Cuánto giró la calesita. La sortija está en el ángulo 0. */
  spin = 0;
  readonly streak: number[];
  /** Vueltas que le quedan sin mano. */
  readonly noHand: number[];
  /** En esta pasada: 0 todavía no llegó, 1 es amague, 2 ya la agarró. */
  private readonly pass: number[];
  private readonly decided: boolean[];
  private readonly passes: number[];
  private readonly grace: number[];

  constructor(n: number, seed: number, dur = 50) {
    super(n, dur, seed);
    this.streak = new Array<number>(n).fill(0);
    this.noHand = new Array<number>(n).fill(0);
    this.pass = new Array<number>(n).fill(0);
    this.passes = new Array<number>(n).fill(0);
    this.grace = new Array<number>(n).fill(0);
    this.decided = new Array<boolean>(n).fill(false);
    this.spin = -2.2;
  }

  speed(): number {
    return 1.15 + 0.034 * this.time;
  }

  /** Cuánto le falta a ese caballo para llegar a la sortija: negativo antes, positivo después. */
  off(s: number): number {
    return turn(this.spin + (TAU * s) / this.n);
  }

  /** Si el sortijero tiene el brazo extendido ahora. */
  armOut(): boolean {
    for (let s = 0; s < this.n; s++) {
      const o = this.off(s);
      if (this.pass[s] === 1 && o > -SORTIJA.FEINT_AT && o < SORTIJA.WINDOW) return false;
    }
    return true;
  }

  tap(s: number, b: number): void {
    if (b !== 0 || this.done || this.grace[s] > 0 || this.noHand[s] > 0) return;
    const o = this.off(s);
    if (Math.abs(o) < SORTIJA.WINDOW && this.pass[s] === 0) {
      this.pass[s] = 2;
      this.grace[s] = 0.45;
      this.score[s] += SORTIJA.RING;
      this.feats[s]++;
      this.streak[s]++;
      const bonus = this.streak[s] >= SORTIJA.STREAK;
      if (bonus) { this.score[s] += SORTIJA.BONUS; this.streak[s] = 0; }
      this.buzz[s] = bonus ? 150 : 40;
      this.emit('sortija', s, { big: bonus });
      return;
    }
    if (this.pass[s] === 2) return;
    this.noHand[s] = 1;
    this.streak[s] = 0;
    this.grace[s] = 0.3;
    this.buzz[s] = 200;
    this.emit('manotazo', s);
  }

  protected tick(dt: number): void {
    this.spin += this.speed() * dt;
    for (let s = 0; s < this.n; s++) {
      this.grace[s] = Math.max(0, this.grace[s] - dt);
      const o = this.off(s);
      if (!this.decided[s] && o > -SORTIJA.DECIDE && o < 0) {
        this.decided[s] = true;
        this.pass[s] = this.passes[s] > 0 && this.rng() < SORTIJA.FEINT ? 1 : 0;
        if (this.pass[s] === 1) this.emit('amaga', s);
      }
      if (this.decided[s] && o > SORTIJA.WINDOW && o < 1.5) {
        if (this.noHand[s] > 0) this.noHand[s]--;
        else if (this.pass[s] === 0) this.streak[s] = 0;
        this.decided[s] = false;
        this.pass[s] = 0;
        this.passes[s]++;
        this.botT[s] = 0;
      }
    }
  }

  bot(s: number, skill: number): void {
    if (this.noHand[s] > 0 || !this.decided[s] || this.botT[s] !== 0) return;
    const o = this.off(s);
    // Decide una sola vez por pasada dónde va a tocar: el flojo toca corrido, y a veces cae en el amague.
    const aim = (this.rng() - 0.5) * (1 - skill) * 0.9;
    if (o < aim) return;
    this.botT[s] = 1;
    if (this.pass[s] === 1 && this.rng() > (1 - skill) * 0.6) return;
    this.tap(s, 0);
  }

  hud(s: number): string {
    if (this.noHand[s] > 0) return 'Sin mano esta vuelta';
    return this.streak[s] > 0 ? `${this.streak[s]} seguidas` : 'Esperá la sortija';
  }
}
