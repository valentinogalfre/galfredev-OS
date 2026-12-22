import { Game } from './juego.ts';

/**
 * La bomba de agua. Un globo que se infla y pasa de mano en mano: mientras lo tenés sumás, y si revienta te quedás sin lo de esa vuelta.
 * Se pasa eligiendo a quién. Nadie sabe cuándo explota.
 */
export const BOMBA = { FLY: 0.45, HOLD_MIN: 0.35, PER_SEC: 3, MIN: 5.5, MAX: 13, TAIL: 2.2, LOSE: 8 };
export type BombaState = 'arma' | 'vuela' | 'mano' | 'revento';

export class Bomba extends Game {
  readonly id = 'bomba';
  state: BombaState = 'arma';
  /** Quién la tiene, o a quién le llega. */
  who = -1;
  from = -1;
  /** De 0 a 1: cuánto se infló. Al llegar a 1 revienta. */
  air = 0;
  fly = 0;
  /** Lo que sumó cada uno en esta vuelta y todavía no cobró. */
  readonly pot: number[];
  round = 0;
  /** Hace cuánto la tiene. */
  held = 0;
  private fuse = 0;
  private t = 0;
  private readonly wets: number[];

  constructor(n: number, seed: number, dur = 55) {
    super(n, dur, seed);
    this.pot = new Array<number>(n).fill(0);
    this.wets = new Array<number>(n).fill(0);
    this.arm();
  }

  private arm(): void {
    this.state = 'arma';
    this.t = 0;
    this.air = 0;
    this.pot.fill(0);
    this.fuse = Math.max(3.4, BOMBA.MIN + this.rng() * (BOMBA.MAX - BOMBA.MIN) - this.round * 0.7);
    // Arranca el que va ganando: la ventaja también quema.
    let top = Math.floor(this.rng() * this.n);
    if (this.round > 0) for (let s = 0; s < this.n; s++) if (this.score[s] > this.score[top]) top = s;
    this.who = top;
    this.from = -1;
  }

  tap(s: number, to: number): void {
    if (this.done || this.state !== 'mano' || s !== this.who || this.held < BOMBA.HOLD_MIN) return;
    const t = Math.floor(to);
    if (t === s || t < 0 || t >= this.n) return;
    this.from = s;
    this.who = t;
    this.state = 'vuela';
    this.fly = 0;
    this.buzz[s] = 25;
    this.emit('pasa', s, { n: t });
  }

  protected tick(dt: number): void {
    this.t += dt;
    if (this.state === 'arma') {
      if (this.t > 0.9) { this.state = 'mano'; this.held = 0; this.buzz[this.who] = 90; this.emit('agarra', this.who); }
      return;
    }
    if (this.state === 'revento') {
      if (this.t < BOMBA.TAIL) return;
      // Si no da para otra vuelta entera, se termina acá.
      if (this.dur - this.time < 5) { this.done = true; return; }
      this.round++;
      this.arm();
      return;
    }
    this.air = Math.min(1, this.air + dt / this.fuse);
    if (this.state === 'vuela') {
      this.fly += dt / BOMBA.FLY;
      if (this.fly >= 1) { this.state = 'mano'; this.held = 0; this.buzz[this.who] = 90; this.emit('agarra', this.who); }
      return;
    }
    this.held += dt;
    // Más llena, más paga: tenerla al final es donde está la plata.
    this.pot[this.who] += dt * BOMBA.PER_SEC * (1 + this.air * 2);
    if (this.air >= 1) this.burst();
  }

  private burst(): void {
    this.state = 'revento';
    this.t = 0;
    const s = this.who;
    this.wets[s]++;
    this.pot[s] = 0;
    this.score[s] = Math.max(0, this.score[s] - BOMBA.LOSE);
    this.buzz[s] = 400;
    for (let i = 0; i < this.n; i++) if (i !== s) this.score[i] += Math.round(this.pot[i]);
    this.emit('revienta', s, { big: true });
  }

  protected finish(): void {
    // Se acabó el tiempo con la bomba en el aire: cobra todo el mundo lo que había juntado.
    if (this.state !== 'revento') for (let i = 0; i < this.n; i++) this.score[i] += Math.round(this.pot[i]);
  }

  bot(s: number, skill: number, dt: number): void {
    if (this.state !== 'mano' || this.who !== s) { this.botT[s] = 0; return; }
    if (this.botT[s] === 0) this.botT[s] = 0.5 + this.rng() * (1.6 + (1 - skill) * 1.4) * (1.15 - this.air);
    this.botT[s] -= dt;
    if (this.botT[s] > 0) return;
    // Casi siempre se la tira al que va ganando.
    let to = -1;
    for (let i = 0; i < this.n; i++) if (i !== s && i !== this.from && (to < 0 || this.score[i] + this.pot[i] > this.score[to] + this.pot[to])) to = i;
    if (to < 0 || this.rng() < 0.35) do to = Math.floor(this.rng() * this.n); while (to === s);
    this.tap(s, to);
    this.botT[s] = 0;
  }

  now(s: number): string { return this.state === 'revento' ? (this.who === s ? 'mal' : '') : this.who !== s ? '' : this.state === 'mano' ? 'mia' : 'viene'; }

  hud(s: number): string {
    if (this.state === 'revento') return this.who === s ? '¡Empapado!' : 'Zafaste';
    if (this.who === s) return this.state === 'mano' ? `¡La tenés! +${Math.round(this.pot[s])}` : '¡Te viene!';
    return this.pot[s] > 0 ? `Juntaste ${Math.round(this.pot[s])}` : 'Atento';
  }
}
