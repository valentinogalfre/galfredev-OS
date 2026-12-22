import { Game, TAU, clamp, turn } from './juego.ts';

/**
 * Las sillas. El que se queda sin silla pasa a ser parte del problema: puede cortar la música de mentira, y el que se
 * apure a sentarse tropieza.
 */
export type SillasState = 'musica' | 'falsa' | 'parada' | 'pausa';
export const SILLAS = { REACH: 0.42, STUMBLE: 1.2, STOP: 4.5, CUT: 4.5, CALM: 2 };

export class Sillas extends Game {
  readonly id = 'sillas';
  state: SillasState = 'pausa';
  /** Ángulo de cada jugador en la ronda, y en qué silla se sentó (-1 si está de pie). */
  readonly at: number[];
  readonly seat: number[];
  readonly stumble: number[];
  /** Segundos que le faltan a cada eliminado para poder amagar de nuevo. */
  readonly cut: number[];
  chairs: { a: number; by: number }[] = [];
  round = 0;
  private t = 1.2;
  private fakeAt = -1;
  /** Cuánto hace que la música suena de corrido: dos amagues pegados no se entienden. */
  private playing = 0;
  private gone = 0;

  constructor(n: number, seed: number, dur = 70) {
    super(n, dur, seed);
    this.at = Array.from({ length: n }, (_, i) => (TAU * i) / n);
    this.seat = new Array<number>(n).fill(-1);
    this.stumble = new Array<number>(n).fill(0);
    this.cut = new Array<number>(n).fill(0);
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
    if (b === 0 && !this.done && !this.alive[s]) this.fake(s);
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

  private fake(s: number): void {
    if (this.state !== 'musica' || this.cut[s] > 0 || this.playing < SILLAS.CALM || this.t < 0.9) return;
    this.cut[s] = SILLAS.CUT;
    this.playing = 0;
    this.state = 'falsa';
    this.fakeAt = this.t - 0.4;
    this.buzz[s] = 40;
    this.emit('falsa', s);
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
    for (let s = 0; s < this.n; s++) if (this.cut[s] > 0) this.cut[s] -= dt;
    this.playing = this.state === 'musica' ? this.playing + dt : 0;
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
    if (!this.alive[s]) { this.setInput(s, 0, 0, false); if (this.rng() < dt * 0.09) this.tap(s, 0); return; }
    if (this.seat[s] >= 0) { this.setInput(s, 0, 0, false); return; }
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
    if (!this.alive[s]) return this.cut[s] > 0 ? 'Ya amagaste' : 'Cortales la música';
    if (this.seat[s] >= 0) return 'Sentado';
    if (this.stumble[s] > 0) return 'Tropezaste';
    return this.state === 'parada' ? '¡Sentate!' : 'Caminá cerca de una silla';
  }
}
