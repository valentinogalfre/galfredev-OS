import { Game } from './juego.ts';

/**
 * Cigarrillo 43. El pregonero canta de espaldas y se da vuelta cuando se le ocurre: el que siga caminando vuelve para atrás.
 * Quien juega con el celular en la mano tiene que quedarse quieto de verdad, porque el celular lo delata.
 */
export type CigarrilloState = 'canta' | 'gira' | 'mira' | 'vuelve';
export const CIGARRILLO = { FAR: 20, SPEED: 2.1, RUN: 3.4, BACK: 5, TURN: 0.42, GRACE: 0.2 };

export class Cigarrillo extends Game {
  readonly id = 'cigarrillo';
  state: CigarrilloState = 'canta';
  /** Cuánto caminó cada uno, de 0 a [CIGARRILLO.FAR]. */
  readonly at: number[];
  readonly speed: number[];
  /** Segundos que le quedan volviendo a los empujones. */
  readonly caught: number[];
  readonly arrived: number[];
  /** Por dónde va la canción, de 0 a 1: la cuenta se apura cada vez. */
  song = 0;
  turns = 0;
  private t = 0;
  private len = 0;
  private looked = 0;
  private order = 0;
  private readonly nerve: number[];

  constructor(n: number, seed: number, dur = 60) {
    super(n, dur, seed);
    this.at = new Array<number>(n).fill(0);
    this.speed = new Array<number>(n).fill(0);
    this.caught = new Array<number>(n).fill(0);
    this.arrived = new Array<number>(n).fill(0);
    this.nerve = new Array<number>(n).fill(0);
    this.sing();
  }

  private sing(): void {
    this.state = 'canta';
    // Al principio canta entero; después corta donde se le da la gana.
    this.len = this.turns === 0 ? 2.8 : 1.1 + this.rng() * Math.max(1.2, 2.9 - this.turns * 0.2);
    this.t = 0;
    this.emit('canta', -1, { n: this.len });
  }

  tap(): void { /* acá no se toca: se camina apretando */ }

  protected tick(dt: number): void {
    this.t += dt;
    if (this.state === 'canta') {
      this.song = Math.min(1, this.t / this.len);
      if (this.t >= this.len) { this.state = 'gira'; this.t = 0; this.turns++; this.emit('gira', -1); }
    } else if (this.state === 'gira') {
      if (this.t >= CIGARRILLO.TURN) { this.state = 'mira'; this.t = 0; this.looked = 0; this.len = 1.2 + this.rng() * 1.5; this.emit('mira', -1); }
    } else if (this.state === 'mira') {
      this.looked += dt;
      if (this.t >= this.len) { this.state = 'vuelve'; this.t = 0; this.emit('vuelve', -1); }
    } else if (this.t >= 0.35) this.sing();

    for (let s = 0; s < this.n; s++) {
      if (this.arrived[s]) continue;
      if (this.caught[s] > 0) {
        this.caught[s] -= dt;
        this.speed[s] = 0;
        this.at[s] = Math.max(0, this.at[s] - (CIGARRILLO.BACK / 1.1) * dt);
        continue;
      }
      const want = this.hold[s] ? CIGARRILLO.SPEED + (CIGARRILLO.RUN - CIGARRILLO.SPEED) * Math.min(1, this.speed[s] / CIGARRILLO.SPEED) : 0;
      // Arrancar cuesta un poco y frenar también: soltar tarde se paga.
      this.speed[s] += (want - this.speed[s]) * Math.min(1, dt * (want > this.speed[s] ? 3.2 : 13));
      if (this.speed[s] < 0.05) this.speed[s] = 0;
      this.at[s] += this.speed[s] * dt;
      if (this.state === 'mira' && this.looked > CIGARRILLO.GRACE && (this.speed[s] > 0.35 || this.moves[s])) {
        this.caught[s] = 1.1;
        this.buzz[s] = 260;
        this.emit('descubre', s, { big: this.moves[s] && this.speed[s] <= 0.35 });
        continue;
      }
      if (this.at[s] >= CIGARRILLO.FAR) {
        this.at[s] = CIGARRILLO.FAR;
        this.arrived[s] = ++this.order;
        this.score[s] = 200 - this.order * 10;
        this.speed[s] = 0;
        this.buzz[s] = 150;
        this.emit('llega', s, { n: this.order });
      } else this.score[s] = Math.floor((this.at[s] / CIGARRILLO.FAR) * 100);
    }
    // Con todos menos uno del otro lado no hay nada más que ver.
    if (this.order >= Math.max(1, this.n - 1)) this.done = true;
  }

  bot(s: number, skill: number, dt: number): void {
    if (this.arrived[s] || this.caught[s] > 0) { this.setInput(s, 0, 0, false); return; }
    if (this.state === 'canta') {
      if (this.t <= dt * 1.5) this.nerve[s] = 0.45 + skill * 0.2 + this.rng() * 0.5;
      // Cada uno frena antes de que termine, según el coraje que tenga ese rato.
      this.setInput(s, 0, 0, this.t > 0.12 + (1 - skill) * 0.3 && this.song < this.nerve[s]);
      this.botT[s] = this.rng() < 0.12 + (1 - skill) * 0.16 ? 0.75 : 0.1 + (1 - skill) * 0.2;
    } else if (this.state === 'gira' || this.state === 'mira') {
      this.botT[s] -= dt;
      if (this.botT[s] <= 0) this.setInput(s, 0, 0, false);
    }
  }

  now(s: number): string { return this.arrived[s] ? 'llego' : this.caught[s] > 0 ? 'mal' : this.state === 'gira' || this.state === 'mira' ? 'quieto' : ''; }

  hud(s: number): string {
    if (this.arrived[s]) return `Llegaste ${this.arrived[s]}.º`;
    if (this.caught[s] > 0) return '¡Te vio!';
    return this.state === 'gira' || this.state === 'mira' ? '¡Quieto!' : `${Math.round(CIGARRILLO.FAR - this.at[s])} pasos`;
  }
}
