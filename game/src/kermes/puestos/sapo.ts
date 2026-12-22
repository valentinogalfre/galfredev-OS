import { Game, clamp } from './juego.ts';

/**
 * El sapo. Seis fichas de bronce para embocar en la mesa: la boca del sapo es lo que más paga y nunca se queda quieta.
 * El tiro es un gesto: para dónde y con cuánta fuerza salió el dedo.
 */
export interface Hoyo { x: number; y: number; r: number; val: number }
/** La mesa, en su propia medida: -1 a 1 de ancho y 0 a 1 de fondo. */
export const HOYOS: readonly Hoyo[] = [
  { x: -0.62, y: 0.2, r: 0.17, val: 1 }, { x: 0, y: 0.16, r: 0.17, val: 1 }, { x: 0.62, y: 0.2, r: 0.17, val: 1 },
  { x: -0.4, y: 0.5, r: 0.15, val: 2 }, { x: 0.4, y: 0.5, r: 0.15, val: 2 },
  { x: -0.74, y: 0.82, r: 0.14, val: 3 }, { x: 0.74, y: 0.82, r: 0.14, val: 3 },
];
export const SAPO = { TOKENS: 6, FLY: 0.62, MOUTH: 0.17, FROG: 10, WAIT: 0.35 };
/** Con cuánta fuerza hay que tirar para llegar a esa parte de la mesa. */
export const fuerzaPara = (y: number): number => 0.3 + y * 0.55;

export interface Tiro { s: number; x: number; y: number; t: number }

export class Sapo extends Game {
  readonly id = 'sapo';
  readonly tokens: number[];
  readonly shots: Tiro[] = [];
  /** Dónde está el sapo sobre el fondo de la mesa. */
  frogX = 0;
  private readonly wait: number[];
  private readonly plan: number[];

  constructor(n: number, seed: number, dur = 45) {
    super(n, dur, seed);
    this.tokens = new Array<number>(n).fill(SAPO.TOKENS);
    this.wait = new Array<number>(n).fill(0);
    this.plan = new Array<number>(n).fill(-1);
    for (let s = 0; s < n; s++) this.botT[s] = 0.8 + this.rng() * 1.6;
  }

  /** El sapo se corre de lado a lado, cada vez más rápido. */
  frogAt(time: number): number { return Math.sin(time * 0.75 + (time * time) / 130) * 0.52; }
  readonly frogY = 0.74;

  tap(s: number, _b: number, x = 0, y = 0): void {
    if (this.done || this.tokens[s] <= 0 || this.wait[s] > 0) return;
    this.tokens[s]--;
    this.wait[s] = SAPO.WAIT;
    const power = clamp(y, 0, 1.4), side = clamp(x, -1.2, 1.2);
    this.shots.push({ s, x: side + (this.rng() - 0.5) * 0.05, y: (power - 0.3) / 0.55 + (this.rng() - 0.5) * 0.05, t: SAPO.FLY });
    this.emit('tiro', s, { x: side, y: power });
  }

  protected tick(dt: number): void {
    this.frogX = this.frogAt(this.time);
    for (let s = 0; s < this.n; s++) this.wait[s] = Math.max(0, this.wait[s] - dt);
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const f = this.shots[i];
      f.t -= dt;
      if (f.t > 0) continue;
      this.shots.splice(i, 1);
      this.land(f);
    }
    if (!this.shots.length && this.tokens.every((t) => t === 0)) this.done = true;
  }

  private land(f: Tiro): void {
    const { s, x, y } = f;
    if (Math.hypot(x - this.frogX, y - this.frogY) < SAPO.MOUTH) {
      this.score[s] += SAPO.FROG;
      this.feats[s]++;
      this.buzz[s] = 220;
      this.emit('sapo', s, { x: this.frogX, y: this.frogY, n: SAPO.FROG, big: true });
      return;
    }
    const hole = HOYOS.find((h) => Math.hypot(h.x - x, h.y - y) < h.r);
    if (hole) {
      this.score[s] += hole.val;
      this.buzz[s] = 50;
      this.emit('emboca', s, { x: hole.x, y: hole.y, n: hole.val });
      return;
    }
    const on = Math.abs(x) <= 1.02 && y >= -0.08 && y <= 1.08;
    this.emit(on ? 'rebota' : 'afuera', s, { x, y });
  }

  bot(s: number, skill: number, dt: number): void {
    if (this.tokens[s] <= 0) return;
    this.botT[s] -= dt;
    if (this.botT[s] > 0) return;
    this.botT[s] = 1.5 + this.rng() * 1.6 + (1 - skill);
    // El bueno se anima al sapo; el flojo va a lo seguro y ni así.
    this.plan[s] = this.rng() < 0.2 + skill * 0.45 ? HOYOS.length : Math.floor(this.rng() * HOYOS.length);
    const h = this.plan[s] === HOYOS.length ? { x: this.frogAt(this.time + SAPO.FLY), y: this.frogY } : HOYOS[this.plan[s]];
    const off = 0.1 + (1 - skill) * 0.34;
    this.tap(s, 0, h.x + (this.rng() - 0.5) * off * 2, fuerzaPara(h.y) + (this.rng() - 0.5) * off);
  }

  hud(s: number): string {
    const t = this.tokens[s];
    return t ? `${t} ${t === 1 ? 'ficha' : 'fichas'}` : 'Sin fichas';
  }
}
