import { Game, TAU, clamp } from './juego.ts';

/**
 * Los autitos. El que se cae no se queda mirando: desde la baranda les tira baldazos de agua jabonosa a los que siguen,
 * y el que pisa el charco patina.
 */
export interface Car { x: number; y: number; vx: number; vy: number; ang: number; ram: number; cd: number; lock: number; out: number }
export const CHOQUE = { R: [9, 7.6, 6.2, 4.8], EVERY: 20, CAR: 0.8 };
/** El baldazo: cuánto tarda en caer, cuánto dura el charco, su radio y cada cuánto se puede tirar. */
export const JABON = { FLY: 0.55, LIFE: 4.5, R: 1.7, WAIT: 2.6, MAX: 5 };
export interface Charco { s: number; x: number; y: number; t: number }

export class Chocadores extends Game {
  readonly id = 'chocadores';
  readonly cars: Car[];
  radius = CHOQUE.R[0];
  /** Los charcos: `t` arranca negativo mientras el agua va por el aire. */
  readonly soap: Charco[] = [];
  /** Adónde apunta cada uno de los que tiran desde afuera. */
  readonly aim: { x: number; y: number }[];
  private gone = 0;

  constructor(n: number, seed: number, dur = 75) {
    super(n, dur, seed);
    this.aim = Array.from({ length: n }, () => ({ x: 0, y: 0 }));
    this.cars = Array.from({ length: n }, (_, i) => {
      const a = (TAU * i) / n;
      return { x: Math.cos(a) * 5.2, y: Math.sin(a) * 5.2, vx: 0, vy: 0, ang: a + Math.PI, ram: 0, cd: 1, lock: 0, out: 0 };
    });
  }

  tap(s: number, b: number): void {
    const c = this.cars[s];
    if (b !== 0 || this.done || c.cd > 0) return;
    if (!this.alive[s]) {
      if (this.soap.length >= JABON.MAX) return;
      // Cuantos más hay afuera, más tarda en llenarse cada balde: la pista tiene que seguir siendo pista.
      c.cd = JABON.WAIT + this.gone * 0.6;
      this.soap.push({ s, x: this.aim[s].x, y: this.aim[s].y, t: -JABON.FLY });
      this.emit('balde', s);
      return;
    }
    c.vx += Math.cos(c.ang) * 11;
    c.vy += Math.sin(c.ang) * 11;
    c.ram = 0.35;
    c.lock = 0.6;
    c.cd = 2.5;
    this.emit('embiste', s, { x: c.x, y: c.y });
  }

  /** Si ese auto está pisando jabón. */
  slips(c: Car): boolean { return this.soap.some((p) => p.t >= 0 && Math.hypot(p.x - c.x, p.y - c.y) < JABON.R); }

  protected tick(dt: number): void {
    const stage = Math.min(CHOQUE.R.length - 1, Math.floor(this.time / CHOQUE.EVERY));
    const target = CHOQUE.R[stage];
    if (this.radius > target) {
      if (this.radius === CHOQUE.R[stage - 1]) this.emit('achica', -1, { n: stage });
      this.radius = Math.max(target, this.radius - dt * 0.9);
    }
    for (const p of this.soap) {
      const was = p.t;
      p.t += dt;
      if (was < 0 && p.t >= 0) this.emit('jabon', p.s, { x: p.x, y: p.y });
    }
    if (this.soap.length && this.soap[0].t > JABON.LIFE) this.soap.shift();
    for (let s = 0; s < this.n; s++) {
      const c = this.cars[s];
      c.cd = Math.max(0, c.cd - dt);
      if (!this.alive[s]) {
        c.out += dt;
        const p = this.aim[s];
        p.x += this.ax[s] * 10 * dt;
        p.y += this.ay[s] * 10 * dt;
        const far = Math.hypot(p.x, p.y) / this.radius;
        if (far > 1) { p.x /= far; p.y /= far; }
        continue;
      }
      c.ram = Math.max(0, c.ram - dt);
      c.lock = Math.max(0, c.lock - dt);
      const m = Math.hypot(this.ax[s], this.ay[s]);
      const grip = this.slips(c) ? 0.25 : 1;
      if (c.lock <= 0 && m > 0.15) {
        c.vx += this.ax[s] * 22 * grip * dt;
        c.vy += this.ay[s] * 22 * grip * dt;
        c.ang = Math.atan2(this.ay[s], this.ax[s]);
      }
      const drag = Math.exp(-2.2 * grip * dt);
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
        c.cd = 1.4;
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
    const c = this.cars[s];
    if (!this.alive[s]) {
      // Desde afuera apunta a cualquiera de los que quedan, sin mucho apuro.
      const foe = this.cars.findIndex((_, o) => this.alive[o] && (o + s) % 2 === Math.floor(this.time / 6) % 2);
      const to = foe < 0 ? { x: 0, y: 0 } : this.cars[foe], p = this.aim[s];
      const dx = to.x - p.x, dy = to.y - p.y;
      this.setInput(s, clamp(dx, -1, 1) * 0.6, clamp(dy, -1, 1) * 0.6, false);
      if (c.cd <= 0 && Math.hypot(dx, dy) < 1.5 && this.rng() < dt * 0.5) this.tap(s, 0);
      return;
    }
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
    const safe = d < this.radius * (0.68 - skill * 0.2);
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
    if (!this.alive[s]) return this.cars[s].cd > 0 ? 'Se llena el balde' : '¡Tirales agua!';
    return this.cars[s].cd > 0 ? 'Embestida cargando' : 'Embestida lista';
  }
}
