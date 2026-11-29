/**
 * Los seis puestos. Cada uno es una partida corta que corre en la pared: recibe lo que manda cada celular,
 * avanza con `step` y deja un puntaje por asiento. No dibuja nada ni sabe de fichas: eso es de `night.ts`.
 */
import type { GameId } from './protocol.ts';

export type Rng = () => number;
export function rngOf(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface GameEvent { t: string; s: number; x?: number; y?: number; n?: number; big?: boolean }

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** La diferencia entre dos ángulos, entre -π y π. */
export const turn = (a: number): number => {
  let d = (a + Math.PI) % TAU;
  if (d < 0) d += TAU;
  return d - Math.PI;
};

export abstract class Game {
  abstract readonly id: GameId;
  time = 0;
  done = false;
  readonly score: number[];
  readonly alive: boolean[];
  readonly ax: number[];
  readonly ay: number[];
  readonly hold: boolean[];
  /** Vibración pendiente para cada celular, en milisegundos. */
  readonly buzz: number[];
  /** Lo que cuenta para los desbloqueos: doradas, campanas o sortijas, según el puesto. */
  readonly feats: number[];
  events: GameEvent[] = [];
  protected readonly rng: Rng;
  /** Reloj propio de cada muñeco del club. */
  protected readonly botT: number[];

  readonly n: number;
  readonly dur: number;

  constructor(n: number, dur: number, seed: number) {
    this.n = n;
    this.dur = dur;
    this.rng = rngOf(seed);
    const zeros = () => new Array<number>(n).fill(0);
    this.score = zeros();
    this.ax = zeros();
    this.ay = zeros();
    this.buzz = zeros();
    this.feats = zeros();
    this.botT = zeros();
    this.alive = new Array<boolean>(n).fill(true);
    this.hold = new Array<boolean>(n).fill(false);
  }

  setInput(s: number, x: number, y: number, hold: boolean): void {
    if (s < 0 || s >= this.n) return;
    this.ax[s] = clamp(Number(x) || 0, -1, 1);
    this.ay[s] = clamp(Number(y) || 0, -1, 1);
    this.hold[s] = !!hold;
  }

  step(dt: number): void {
    if (this.done) return;
    this.time += dt;
    this.tick(dt);
    if (this.time >= this.dur && !this.done) {
      this.finish();
      this.done = true;
    }
  }

  protected emit(t: string, s: number, more: Partial<GameEvent> = {}): void {
    if (this.events.length < 64) this.events.push({ t, s, ...more });
  }

  abstract tap(s: number, b: number): void;
  /** Hace jugar un asiento solo; `skill` va de 0 (flojo) a 1 (fino). */
  abstract bot(s: number, skill: number, dt: number): void;
  /** Lo que el celular de ese asiento muestra además de los botones. */
  abstract hud(s: number): string;
  protected abstract tick(dt: number): void;
  protected finish(): void { /* la mayoría termina sola con el reloj */ }
}

// --- Tiro a las latas ---
export interface Can { x: number; y: number; up: boolean; gold: boolean; by: number }
const CAN_AT: readonly [number, number][] = [[-0.9, 0.5], [0, 0.5], [0.9, 0.5], [-0.45, 1.5], [0.45, 1.5], [0, 2.5]];
const SUPPORT: readonly (readonly number[])[] = [[], [], [], [0, 1], [1, 2], [3, 4]];
export const LATAS = { W: 6, H: 3.4, PILES: [-4, 0, 4], BALLS: 6, FLY: 0.42, R: 0.5, RGOLD: 0.36 };

export class Latas extends Game {
  readonly id = 'latas';
  readonly cans: Can[] = [];
  readonly cx: number[];
  readonly cy: number[];
  readonly balls: number[];
  readonly reload: number[];
  readonly shots: { s: number; x: number; y: number; t: number }[] = [];
  private readonly pileT = [0, 0, 0];
  private readonly idle = [0, 0, 0];
  private readonly botAim: number[];

  constructor(n: number, seed: number, dur = 60) {
    super(n, dur, seed);
    for (const px of LATAS.PILES) for (let i = 0; i < 6; i++) this.cans.push({ x: px + CAN_AT[i][0], y: CAN_AT[i][1], up: true, gold: i === 1, by: -1 });
    this.cx = Array.from({ length: n }, (_, i) => -4.5 + (9 * (i + 0.5)) / n);
    this.cy = new Array<number>(n).fill(1.6);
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
      this.cx[s] = clamp(this.cx[s] + this.ax[s] * 7 * dt, -LATAS.W, LATAS.W);
      this.cy[s] = clamp(this.cy[s] - this.ay[s] * 5 * dt, 0, LATAS.H);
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
    for (let p = 0; p < 3; p++) {
      const pile = this.cans.slice(p * 6, p * 6 + 6);
      const up = pile.filter((c) => c.up).length;
      if (up === 6) { this.idle[p] = 0; continue; }
      this.idle[p] += dt;
      if (up === 0 && this.pileT[p] <= 0) this.pileT[p] = 1.6;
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
    const dx = c.x - this.cx[s];
    const dy = c.y - this.cy[s];
    const d = Math.hypot(dx, dy);
    this.setInput(s, clamp(dx * 2, -1, 1), clamp(-dy * 2, -1, 1), false);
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

// --- El martillo ---
export const MARTILLO = { SPEED: [0.7, 0.95, 1.25], BAND: [0.14, 0.1, 0.07], TRIES: 3, BONUS: 15 };

export class Martillo extends Game {
  readonly id = 'martillo';
  readonly tries: number[];
  /** El último golpe de cada uno, de 0 a 1, o -1 si todavía no pegó. */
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
    if (b === 1) {
      if (this.tries[s] >= 1) { this.planted[s] = true; this.emit('planta', s); }
      return;
    }
    if (this.tries[s] >= MARTILLO.TRIES) return;
    const v = this.needle(s);
    const bell = v >= this.bellFrom(s);
    this.last[s] = v;
    this.bell[s] = bell;
    this.tries[s]++;
    this.wait[s] = 1.5;
    this.score[s] = Math.round(v * 100) + (bell ? MARTILLO.BONUS : 0);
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
    // Se planta con un golpe bueno; cuanto más fino, más exigente antes de arriesgar.
    if (this.tries[s] >= 1 && this.last[s] > 0.72 + this.rng() * 0.2 - skill * 0.05) return this.tap(s, 1);
    this.botT[s] -= dt;
    const aim = 0.97 - (1 - skill) * 0.3;
    if (this.botT[s] <= 0 && this.needle(s) >= aim - this.rng() * (1 - skill) * 0.25) {
      this.tap(s, 0);
      this.botT[s] = 0.4;
    }
  }

  hud(s: number): string {
    if (this.planted[s]) return `Te quedás con ${this.score[s]}`;
    return this.tries[s] === 0 ? 'Golpe 1 de 3' : `Golpe ${this.tries[s] + 1} de 3 · tenés ${this.score[s]}`;
  }
}

// --- Autitos chocadores ---
export interface Car { x: number; y: number; vx: number; vy: number; ang: number; ram: number; cd: number; lock: number; out: number }
export const CHOQUE = { R: [9, 7.6, 6.2, 4.8], EVERY: 20, CAR: 0.8 };

export class Chocadores extends Game {
  readonly id = 'chocadores';
  readonly cars: Car[];
  radius = CHOQUE.R[0];
  private gone = 0;

  constructor(n: number, seed: number, dur = 75) {
    super(n, dur, seed);
    this.cars = Array.from({ length: n }, (_, i) => {
      const a = (TAU * i) / n;
      return { x: Math.cos(a) * 5.2, y: Math.sin(a) * 5.2, vx: 0, vy: 0, ang: a + Math.PI, ram: 0, cd: 1, lock: 0, out: 0 };
    });
  }

  tap(s: number, b: number): void {
    const c = this.cars[s];
    if (b !== 0 || this.done || !this.alive[s] || c.cd > 0) return;
    c.vx += Math.cos(c.ang) * 11;
    c.vy += Math.sin(c.ang) * 11;
    c.ram = 0.35;
    c.lock = 0.6;
    c.cd = 2.5;
    this.emit('embiste', s, { x: c.x, y: c.y });
  }

  protected tick(dt: number): void {
    const stage = Math.min(CHOQUE.R.length - 1, Math.floor(this.time / CHOQUE.EVERY));
    const target = CHOQUE.R[stage];
    if (this.radius > target) {
      if (this.radius === CHOQUE.R[stage - 1]) this.emit('achica', -1, { n: stage });
      this.radius = Math.max(target, this.radius - dt * 0.9);
    }
    for (let s = 0; s < this.n; s++) {
      const c = this.cars[s];
      if (!this.alive[s]) { c.out += dt; continue; }
      c.cd = Math.max(0, c.cd - dt);
      c.ram = Math.max(0, c.ram - dt);
      c.lock = Math.max(0, c.lock - dt);
      const m = Math.hypot(this.ax[s], this.ay[s]);
      if (c.lock <= 0 && m > 0.15) {
        c.vx += this.ax[s] * 22 * dt;
        c.vy += this.ay[s] * 22 * dt;
        c.ang = Math.atan2(this.ay[s], this.ax[s]);
      }
      const drag = Math.exp(-2.2 * dt);
      c.vx *= drag;
      c.vy *= drag;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
    }
    for (let a = 0; a < this.n; a++) {
      if (!this.alive[a]) continue;
      for (let b = a + 1; b < this.n; b++) {
        if (!this.alive[b]) continue;
        const A = this.cars[a];
        const B = this.cars[b];
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        const d = Math.hypot(dx, dy);
        if (d >= CHOQUE.CAR * 2 || d < 1e-4) continue;
        const nx = dx / d;
        const ny = dy / d;
        const push = (CHOQUE.CAR * 2 - d) / 2;
        A.x -= nx * push; A.y -= ny * push;
        B.x += nx * push; B.y += ny * push;
        const rel = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
        if (rel < 0) {
          A.vx += nx * rel; A.vy += ny * rel;
          B.vx -= nx * rel; B.vy -= ny * rel;
        }
        // El que embiste empuja de más y se frena: por eso conviene acertar.
        if (A.ram > 0) { B.vx += nx * 7; B.vy += ny * 7; A.vx *= 0.4; A.vy *= 0.4; A.ram = 0; }
        if (B.ram > 0) { A.vx -= nx * 7; A.vy -= ny * 7; B.vx *= 0.4; B.vy *= 0.4; B.ram = 0; }
        this.buzz[a] = 40;
        this.buzz[b] = 40;
        this.emit('choque', a, { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, big: -rel > 6 });
      }
    }
    let left = 0;
    for (let s = 0; s < this.n; s++) {
      if (!this.alive[s]) continue;
      const c = this.cars[s];
      if (Math.hypot(c.x, c.y) > this.radius + 0.25) {
        this.alive[s] = false;
        this.score[s] = this.gone++;
        this.buzz[s] = 200;
        this.emit('cae', s, { x: c.x, y: c.y });
      } else left++;
    }
    if (left <= 1 && this.n > 1) { this.finish(); this.done = true; }
  }

  protected finish(): void {
    for (let s = 0; s < this.n; s++) {
      if (this.alive[s]) this.score[s] = this.n + 1 - Math.hypot(this.cars[s].x, this.cars[s].y) / this.radius;
    }
  }

  bot(s: number, skill: number, dt: number): void {
    if (!this.alive[s]) return;
    const c = this.cars[s];
    const d = Math.hypot(c.x, c.y);
    let tx = 0;
    let ty = 0;
    let foe = -1;
    let near = 99;
    for (let o = 0; o < this.n; o++) {
      if (o === s || !this.alive[o]) continue;
      const dd = Math.hypot(this.cars[o].x - c.x, this.cars[o].y - c.y);
      if (dd < near) { near = dd; foe = o; }
    }
    const safe = d < this.radius * (0.45 + skill * 0.25);
    if (safe && foe >= 0) { tx = this.cars[foe].x - c.x; ty = this.cars[foe].y - c.y; } else { tx = -c.x; ty = -c.y; }
    const m = Math.hypot(tx, ty) || 1;
    const wob = (1 - skill) * 0.5;
    this.setInput(s, tx / m + (this.rng() - 0.5) * wob, ty / m + (this.rng() - 0.5) * wob, false);
    this.botT[s] -= dt;
    if (safe && foe >= 0 && near < 3.2 && c.cd <= 0 && this.botT[s] <= 0) {
      const f = this.cars[foe];
      // Solo embiste si el otro queda entre él y el borde.
      if (Math.hypot(f.x, f.y) > d || this.rng() > skill) this.tap(s, 0);
      this.botT[s] = 0.6 + (1 - skill);
    }
  }

  hud(s: number): string {
    if (!this.alive[s]) return 'Te caíste';
    return this.cars[s].cd > 0 ? 'Embestida cargando' : 'Embestida lista';
  }
}

// --- Pesca de patos ---
export interface Duck { val: number; slot: number; state: 'agua' | 'arriba' | 'viaja'; t: number; from: number; by: number }
export const PATOS = { SLOTS: 12, VALUES: [-2, -2, -1, 0, 1, 1, 2, 3, 4, 5], REACH: 0.2, DOWN: 0.55, UP: 0.35, SHOW: 1, TRAVEL: 1.5, SPIN: 0.22 };

export class Patos extends Game {
  readonly id = 'patos';
  readonly ducks: Duck[];
  /** Cuánto giró el estanque. */
  spin = 0;
  /** Dónde está la caña de cada uno, y cuánto bajó de 0 a 1. */
  readonly rod: number[];
  readonly down: number[];
  private readonly rising: boolean[];
  private readonly memo: Map<number, number>[];
  private readonly goal: number[];

  constructor(n: number, seed: number, dur = 60) {
    super(n, dur, seed);
    const slots = Array.from({ length: PATOS.SLOTS }, (_, i) => i);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    this.ducks = PATOS.VALUES.map((val, i) => ({ val, slot: slots[i], state: 'agua' as const, t: 0, from: slots[i], by: -1 }));
    this.rod = Array.from({ length: n }, (_, i) => (TAU * i) / n);
    this.down = new Array<number>(n).fill(0);
    this.rising = new Array<boolean>(n).fill(false);
    this.memo = Array.from({ length: n }, () => new Map<number, number>());
    this.goal = new Array<number>(n).fill(-1);
  }

  /** El ángulo de un pato en el estanque, contando el giro y el viaje a su lugar nuevo. */
  angleOf(d: Duck): number {
    const to = (TAU * d.slot) / PATOS.SLOTS;
    if (d.state !== 'viaja') return this.spin + to;
    const from = (TAU * d.from) / PATOS.SLOTS;
    const k = 1 - d.t / PATOS.TRAVEL;
    return this.spin + from + turn(to - from) * (k * k * (3 - 2 * k));
  }

  tap(): void { /* la caña baja mientras se mantiene apretado */ }

  protected tick(dt: number): void {
    this.spin += PATOS.SPIN * dt;
    for (const d of this.ducks) {
      if (d.state === 'agua') continue;
      d.t -= dt;
      if (d.t > 0) continue;
      if (d.state === 'arriba') {
        const used = new Set(this.ducks.map((o) => o.slot));
        const free = Array.from({ length: PATOS.SLOTS }, (_, i) => i).filter((i) => !used.has(i));
        d.from = d.slot;
        d.slot = free[Math.floor(this.rng() * free.length)];
        d.state = 'viaja';
        d.t = PATOS.TRAVEL;
      } else {
        d.state = 'agua';
        d.by = -1;
      }
    }
    for (let s = 0; s < this.n; s++) {
      if (this.down[s] === 0) this.rod[s] += this.ax[s] * 2.4 * dt;
      if (this.rising[s]) {
        this.down[s] = Math.max(0, this.down[s] - dt / PATOS.UP);
        if (this.down[s] === 0 && !this.hold[s]) this.rising[s] = false;
        continue;
      }
      if (!this.hold[s]) { this.down[s] = Math.max(0, this.down[s] - dt / PATOS.UP); continue; }
      this.down[s] = Math.min(1, this.down[s] + dt / PATOS.DOWN);
      if (this.down[s] < 1) continue;
      this.rising[s] = true;
      let got: Duck | null = null;
      let best = PATOS.REACH;
      for (const d of this.ducks) {
        if (d.state !== 'agua') continue;
        const off = Math.abs(turn(this.angleOf(d) - this.rod[s]));
        if (off < best) { best = off; got = d; }
      }
      if (!got) { this.emit('nada', s); continue; }
      got.state = 'arriba';
      got.t = PATOS.SHOW;
      got.by = s;
      this.score[s] += got.val;
      this.buzz[s] = got.val > 0 ? 40 : 150;
      this.emit('pato', s, { n: got.val, x: this.ducks.indexOf(got), big: got.val >= 4 });
      // Todos vieron el número; se lo acuerda el que está atento.
      for (let o = 0; o < this.n; o++) this.memo[o].set(this.ducks.indexOf(got), got.val);
    }
  }

  bot(s: number, skill: number, dt: number): void {
    if (this.rising[s] || this.down[s] > 0) { this.setInput(s, 0, 0, this.down[s] > 0 && !this.rising[s]); return; }
    this.botT[s] -= dt;
    let g = this.goal[s];
    if (g < 0 || this.ducks[g].state !== 'agua' || this.botT[s] < -6) {
      // El flojo se olvida de lo que vio; el fino va al mejor que recuerda y evita los malos.
      let best = -1;
      let bestV = -9;
      this.ducks.forEach((d, i) => {
        if (d.state !== 'agua') return;
        const known = this.memo[s].has(i) && this.rng() < 0.35 + skill * 0.6;
        const v = (known ? (this.memo[s].get(i) as number) : 1.2) - Math.abs(turn(this.angleOf(d) - this.rod[s])) * 0.5 + this.rng() * (1 - skill) * 3;
        if (v > bestV) { bestV = v; best = i; }
      });
      g = this.goal[s] = best;
      this.botT[s] = 0.2 + (1 - skill) * 0.6;
    }
    if (g < 0) { this.setInput(s, 0, 0, false); return; }
    // Apunta adelante de donde va a estar el pato cuando la caña termine de bajar.
    const off = turn(this.angleOf(this.ducks[g]) + PATOS.SPIN * PATOS.DOWN - this.rod[s]);
    const close = Math.abs(off) < 0.06 + (1 - skill) * 0.12;
    this.setInput(s, close ? 0 : clamp(off * 4, -1, 1), 0, close && this.botT[s] <= 0);
    if (close && this.botT[s] <= 0) this.goal[s] = -1;
  }

  hud(s: number): string {
    return `Llevás ${this.score[s]}`;
  }
}

// --- Sillas musicales ---
export type SillasState = 'musica' | 'falsa' | 'parada' | 'pausa';
export const SILLAS = { REACH: 0.42, STUMBLE: 1.2, STOP: 4.5 };

export class Sillas extends Game {
  readonly id = 'sillas';
  state: SillasState = 'pausa';
  /** Ángulo de cada jugador en la ronda, y en qué silla se sentó (-1 si está de pie). */
  readonly at: number[];
  readonly seat: number[];
  readonly stumble: number[];
  chairs: { a: number; by: number }[] = [];
  round = 0;
  private t = 1.2;
  private fakeAt = -1;
  private gone = 0;

  constructor(n: number, seed: number, dur = 70) {
    super(n, dur, seed);
    this.at = Array.from({ length: n }, (_, i) => (TAU * i) / n);
    this.seat = new Array<number>(n).fill(-1);
    this.stumble = new Array<number>(n).fill(0);
    this.setChairs();
  }

  private left(): number[] {
    const out: number[] = [];
    for (let s = 0; s < this.n; s++) if (this.alive[s]) out.push(s);
    return out;
  }

  private setChairs(): void {
    const k = Math.max(0, this.left().length - 1);
    const off = this.rng() * TAU;
    this.chairs = Array.from({ length: k }, (_, i) => ({ a: off + (TAU * i) / Math.max(1, k), by: -1 }));
    this.seat.fill(-1);
  }

  tap(s: number, b: number): void {
    if (b !== 0 || this.done || !this.alive[s] || this.seat[s] >= 0 || this.stumble[s] > 0) return;
    if (this.state !== 'parada') {
      if (this.state === 'pausa') return;
      this.stumble[s] = SILLAS.STUMBLE;
      this.buzz[s] = 150;
      this.emit('tropieza', s);
      return;
    }
    let best = -1;
    let bestD = SILLAS.REACH;
    this.chairs.forEach((c, i) => {
      const d = Math.abs(turn(c.a - this.at[s]));
      if (c.by < 0 && d < bestD) { bestD = d; best = i; }
    });
    if (best < 0) return;
    this.sit(s, best);
  }

  private sit(s: number, i: number): void {
    this.chairs[i].by = s;
    this.seat[s] = i;
    this.at[s] = this.chairs[i].a;
    this.buzz[s] = 40;
    this.emit('sienta', s);
  }

  protected tick(dt: number): void {
    const speed = 1.1 * (1 + 0.08 * this.round);
    for (const s of this.left()) {
      if (this.stumble[s] > 0) { this.stumble[s] -= dt; continue; }
      if (this.seat[s] >= 0 || this.state === 'pausa') continue;
      const x = this.ax[s];
      this.at[s] += dt * (this.state === 'parada' ? (Math.abs(x) < 0.2 ? speed : 1.7 * x) : speed * (1 + 0.6 * x));
    }
    this.t -= dt;
    if (this.state === 'pausa') {
      if (this.t <= 0) {
        this.state = 'musica';
        this.t = 3.5 + this.rng() * 3.5;
        this.fakeAt = this.rng() < 0.5 ? 1 + this.rng() * (this.t - 2) : -1;
        this.emit('musica', -1);
      }
    } else if (this.state === 'musica') {
      if (this.fakeAt > 0 && this.t <= this.fakeAt) {
        this.state = 'falsa';
        this.fakeAt = this.t - 0.4;
        this.emit('falsa', -1);
      } else if (this.t <= 0) {
        this.state = 'parada';
        this.t = SILLAS.STOP;
        this.emit('para', -1);
      }
    } else if (this.state === 'falsa') {
      if (this.t <= this.fakeAt) { this.state = 'musica'; this.fakeAt = -1; this.emit('musica', -1); }
    } else {
      const free = this.chairs.filter((c) => c.by < 0);
      if (free.length && this.t > 0) return;
      // Se acabó el tiempo: las sillas libres van al que está más cerca.
      for (const c of free) {
        let who = -1;
        let near = 99;
        for (const s of this.left()) {
          const d = Math.abs(turn(c.a - this.at[s]));
          if (this.seat[s] < 0 && d < near) { near = d; who = s; }
        }
        if (who >= 0) this.sit(who, this.chairs.indexOf(c));
      }
      for (const s of this.left()) {
        if (this.seat[s] >= 0) continue;
        this.alive[s] = false;
        this.score[s] = this.gone++;
        this.buzz[s] = 250;
        this.emit('afuera', s);
      }
      const left = this.left();
      if (left.length <= 1) {
        for (const s of left) this.score[s] = this.n;
        this.done = true;
        return;
      }
      this.round++;
      this.setChairs();
      this.state = 'pausa';
      this.t = 1.6;
    }
  }

  protected finish(): void {
    // Se acabó el reloj con varios en pie: quedan empatados arriba de los eliminados.
    for (const s of this.left()) this.score[s] = this.n;
  }

  bot(s: number, skill: number, dt: number): void {
    if (!this.alive[s] || this.seat[s] >= 0) { this.setInput(s, 0, 0, false); return; }
    let best = -1;
    let off = 99;
    this.chairs.forEach((c, i) => {
      if (c.by >= 0) return;
      const d = turn(c.a - this.at[s]);
      if (Math.abs(d) < Math.abs(off)) { off = d; best = i; }
    });
    if (this.state === 'falsa') {
      if (this.botT[s] === 0) this.botT[s] = this.rng() < (1 - skill) * 0.45 ? 0.2 : -1;
      if (this.botT[s] > 0) { this.botT[s] -= dt; if (this.botT[s] <= 0) { this.tap(s, 0); this.botT[s] = -1; } }
      return;
    }
    if (this.state !== 'parada') {
      this.botT[s] = 0;
      // Con música conviene demorarse cerca de una silla y apurar entre silla y silla.
      this.setInput(s, best >= 0 && Math.abs(off) < 0.5 ? -1 : skill, 0, false);
      return;
    }
    if (this.botT[s] === 0) this.botT[s] = 0.22 + (1 - skill) * 0.5 + this.rng() * 0.15;
    this.botT[s] -= dt;
    if (this.botT[s] > 0 || best < 0) return;
    this.setInput(s, clamp(off * 5, -1, 1) || 1, 0, false);
    if (Math.abs(off) < SILLAS.REACH * 0.8) this.tap(s, 0);
  }

  hud(s: number): string {
    if (!this.alive[s]) return 'Te quedaste sin silla';
    if (this.seat[s] >= 0) return 'Sentado';
    if (this.stumble[s] > 0) return 'Tropezaste';
    return this.state === 'parada' ? '¡Sentate!' : 'Caminá cerca de una silla';
  }
}

// --- La sortija ---
export const SORTIJA = { WINDOW: 0.26, FEINT: 0.25, FEINT_AT: 0.55, DECIDE: 1.3, RING: 2, STREAK: 3, BONUS: 5 };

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

export function makeGame(id: GameId, n: number, seed: number): Game {
  switch (id) {
    case 'latas': return new Latas(n, seed);
    case 'martillo': return new Martillo(n, seed);
    case 'chocadores': return new Chocadores(n, seed);
    case 'patos': return new Patos(n, seed);
    case 'sillas': return new Sillas(n, seed);
    default: return new Sortija(n, seed);
  }
}
