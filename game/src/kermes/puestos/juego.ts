/**
 * Lo que comparten todos los puestos. Cada uno es una partida corta que corre en la pared: recibe lo que manda cada
 * celular, avanza con `step` y deja un puntaje por asiento. No dibuja nada ni sabe de fichas: eso es de `night.ts`.
 */
import type { GameId } from '../protocol.ts';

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

/** Lo que tarda un toque en llegar del celular a la pared: donde importa el instante, se descuenta. */
export const LAG = 0.05;
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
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
  /** El celular siente que lo están moviendo. */
  readonly moves: boolean[];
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
    this.moves = new Array<boolean>(n).fill(false);
  }

  setInput(s: number, x: number, y: number, hold: boolean, moves = false): void {
    if (s < 0 || s >= this.n) return;
    this.ax[s] = clamp(Number(x) || 0, -1, 1);
    this.ay[s] = clamp(Number(y) || 0, -1, 1);
    this.hold[s] = !!hold;
    this.moves[s] = !!moves;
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

  /** Un toque. [b] dice cuál: el botón, el número o el asiento que se eligió; un tiro trae además hacia dónde y con cuánta fuerza. */
  abstract tap(s: number, b: number, x?: number, y?: number): void;
  /** Hace jugar un asiento solo; `skill` va de 0 (flojo) a 1 (fino). */
  abstract bot(s: number, skill: number, dt: number): void;
  /** En qué está ese asiento, en una palabra: el celular se pinta y vibra según eso. */
  now(_s: number): string { return ''; }
  /** Lo que el celular de ese asiento muestra además de los botones. */
  abstract hud(s: number): string;
  protected abstract tick(dt: number): void;
  protected finish(): void { /* la mayoría termina sola con el reloj */ }
}
