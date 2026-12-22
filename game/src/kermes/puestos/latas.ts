import { Game } from './juego.ts';

export interface Can { x: number; y: number; up: boolean; gold: boolean; by: number }
const CAN_AT: readonly [number, number][] = [[-0.9, 0.5], [0, 0.5], [0.9, 0.5], [-0.45, 1.5], [0.45, 1.5], [0, 2.5]];
const SUPPORT: readonly (readonly number[])[] = [[], [], [], [0, 1], [1, 2], [3, 4]];
export const LATAS = { W: 6, H: 3.4, PILES: [-4.5, -1.5, 1.5, 4.5], BALLS: 6, FLY: 0.42, R: 0.5, RGOLD: 0.36 };

export class Latas extends Game {
  readonly id = 'latas';
  readonly cans: Can[] = [];
  readonly cx: number[];
  readonly cy: number[];
  readonly balls: number[];
  readonly reload: number[];
  readonly shots: { s: number; x: number; y: number; t: number }[] = [];
  private readonly pileT = LATAS.PILES.map(() => 0);
  private readonly idle = LATAS.PILES.map(() => 0);
  private readonly botAim: number[];

  constructor(n: number, seed: number, dur = 60) {
    super(n, dur, seed);
    for (const px of LATAS.PILES) for (let i = 0; i < 6; i++) this.cans.push({ x: px + CAN_AT[i][0], y: CAN_AT[i][1], up: true, gold: i === 1, by: -1 });
    this.cx = Array.from({ length: n }, (_, i) => -4.5 + (9 * (i + 0.5)) / n);
    this.cy = new Array<number>(n).fill(LATAS.H / 2);
    for (let i = 0; i < n; i++) this.ax[i] = this.cx[i] / LATAS.W;
    this.balls = new Array<number>(n).fill(LATAS.BALLS);
    this.reload = new Array<number>(n).fill(0);
    this.botAim = new Array<number>(n).fill(-1);
  }

  tap(s: number, b: number): void {
    if (b !== 0 || this.done || this.balls[s] <= 0) return;
    this.balls[s]--;
    if (this.balls[s] === 0) this.reload[s] = 2.2;
    this.shots.push({ s, x: this.cx[s] + (this.rng() - 0.5) * 0.16, y: this.cy[s] + (this.rng() - 0.5) * 0.16, t: LATAS.FLY });
    this.emit('tiro', s, { x: this.cx[s], y: this.cy[s] });
  }

  protected tick(dt: number): void {
    for (let s = 0; s < this.n; s++) {
      // La mira va donde está el dedo en el trackpad: se apunta, no se maneja.
      const k = Math.min(1, dt * 16);
      this.cx[s] += (this.ax[s] * LATAS.W - this.cx[s]) * k;
      this.cy[s] += ((1 - this.ay[s]) * 0.5 * LATAS.H - this.cy[s]) * k;
      if (this.reload[s] > 0) {
        this.reload[s] -= dt;
        if (this.reload[s] <= 0) { this.balls[s] = LATAS.BALLS; this.buzz[s] = 20; }
      }
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const shot = this.shots[i];
      shot.t -= dt;
      if (shot.t > 0) continue;
      this.shots.splice(i, 1);
      this.land(shot.s, shot.x, shot.y);
    }
    for (let p = 0; p < LATAS.PILES.length; p++) {
      const pile = this.cans.slice(p * 6, p * 6 + 6);
      const up = pile.filter((c) => c.up).length;
      if (up === 6) { this.idle[p] = 0; continue; }
      this.idle[p] += dt;
      if (up === 0 && this.pileT[p] <= 0) this.pileT[p] = 1.1;
      // Una pila a medio voltear que nadie toca se rearma sola, para que no queden latas sueltas toda la ronda.
      if (up > 0 && this.idle[p] > 9 && this.pileT[p] <= 0) this.pileT[p] = 0.01;
      if (this.pileT[p] > 0) {
        this.pileT[p] -= dt;
        if (this.pileT[p] <= 0) {
          for (const c of pile) { c.up = true; c.by = -1; }
          this.idle[p] = 0;
          this.emit('pila', -1, { x: LATAS.PILES[p] });
        }
      }
    }
  }

  private land(s: number, x: number, y: number): void {
    let hit = -1;
    let best = 9;
    for (let i = 0; i < this.cans.length; i++) {
      const c = this.cans[i];
      if (!c.up) continue;
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < (c.gold ? LATAS.RGOLD : LATAS.R) && d < best) { best = d; hit = i; }
    }
    if (hit < 0) return this.emit('errado', s, { x, y });
    const p = Math.floor(hit / 6) * 6;
    this.idle[p / 6] = 0;
    const fall = (i: number) => {
      const c = this.cans[i];
      c.up = false;
      c.by = s;
      this.score[s] += c.gold ? 3 : 1;
      if (c.gold) this.feats[s]++;
      this.emit('lata', s, { x: c.x, y: c.y, big: c.gold, n: i });
    };
    fall(hit);
    for (let again = true; again;) {
      again = false;
      for (let k = 3; k < 6; k++) {
        if (this.cans[p + k].up && SUPPORT[k].some((j) => !this.cans[p + j].up)) { fall(p + k); again = true; }
      }
    }
    this.buzz[s] = this.cans[hit].gold ? 60 : 25;
  }

  bot(s: number, skill: number, dt: number): void {
    let t = this.botAim[s];
    if (t < 0 || !this.cans[t].up) {
      const up = this.cans.map((c, i) => (c.up ? i : -1)).filter((i) => i >= 0);
      if (!up.length) { this.setInput(s, 0, 0, false); return; }
      const gold = up.filter((i) => this.cans[i].gold);
      t = gold.length && this.rng() < 0.25 + skill * 0.6 ? gold[Math.floor(this.rng() * gold.length)] : up[Math.floor(this.rng() * up.length)];
      this.botAim[s] = t;
      this.botT[s] = 0.25 + (1 - skill) * 0.5;
    }
    const c = this.cans[t];
    const d = Math.hypot(c.x - this.cx[s], c.y - this.cy[s]);
    // Lleva el dedo hacia la lata; el flojo, más despacio.
    const gx = c.x / LATAS.W;
    const gy = 1 - (2 * c.y) / LATAS.H;
    const reach = (0.9 + skill * 1.6) * dt;
    const mx = gx - this.ax[s];
    const my = gy - this.ay[s];
    const m = Math.hypot(mx, my);
    this.setInput(s, m <= reach ? gx : this.ax[s] + (mx / m) * reach, m <= reach ? gy : this.ay[s] + (my / m) * reach, false);
    this.botT[s] -= dt;
    if (d < 0.14 + (1 - skill) * 0.42 && this.botT[s] <= 0 && this.balls[s] > 0) {
      this.tap(s, 0);
      this.botT[s] = 0.5 + (1 - skill) * 0.6;
      this.botAim[s] = -1;
    }
  }

  hud(s: number): string {
    return this.balls[s] > 0 ? `Pelotas ${this.balls[s]}` : 'Recargando';
  }
}
