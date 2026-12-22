import { Game, LAG, clamp } from './juego.ts';

/**
 * La cinchada. Dos equipos, una soga y un bombo: el tirón que vale es el que cae justo con el golpe.
 * Al mejor de tres. Los equipos se compensan: si uno tiene menos gente, cada uno pesa más.
 */
export const CINCHADA = { WIN: 3, FIRST: 0.82, LAST: 0.46, WINDOW: 0.2, ROUND: 16 };
export type CinchadaState = 'tensa' | 'tira' | 'cayo';

export class Cinchada extends Game {
  readonly id = 'cinchada';
  state: CinchadaState = 'tensa';
  /** De qué lado está cada uno: -1 a la izquierda, 1 a la derecha. */
  readonly side: number[];
  /** Dónde está el pañuelo: negativo es que gana la izquierda. */
  rope = 0;
  vel = 0;
  readonly rounds = [0, 0];
  /** Segundos entre golpes, y cuándo cae el próximo. */
  every: number = CINCHADA.FIRST;
  next = 1.6;
  prev = 0;
  beat = 0;
  /** Cómo salió el último tirón de cada uno, de 0 a 1, y hace cuánto. */
  readonly pull: number[];
  readonly since: number[];
  readonly skillSum: number[];
  private readonly pulls: number[];
  private readonly used: number[];
  private readonly weight: number[];
  private t = 0;

  constructor(n: number, seed: number, dur = 60) {
    super(n, dur, seed);
    // Los lados se sortean de a pares para que no juegue siempre el mismo contra el mismo.
    const order = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    this.side = new Array<number>(n).fill(1);
    order.forEach((s, i) => { this.side[s] = i % 2 ? 1 : -1; });
    const left = this.side.filter((v) => v < 0).length, right = n - left;
    this.weight = this.side.map((v) => 1 / Math.max(1, v < 0 ? left : right));
    this.pull = new Array<number>(n).fill(0);
    this.since = new Array<number>(n).fill(9);
    this.skillSum = new Array<number>(n).fill(0);
    this.pulls = new Array<number>(n).fill(0);
    this.used = new Array<number>(n).fill(-1);
  }

  /** Si el golpe más cercano es el que ya sonó, visto desde el momento en que tocó el celular. */
  private late(): boolean { return this.time - LAG - this.prev < this.next - this.time + LAG; }
  /** Cuánto le falta al golpe más cercano: negativo si ya pasó. */
  off(): number { return (this.late() ? this.prev : this.next) - (this.time - LAG); }

  tap(s: number): void {
    if (this.done || this.state === 'cayo') return;
    const k = this.beat + (this.late() ? 0 : 1);
    // Un tirón por golpe: aporrear el botón no sirve.
    if (this.used[s] === k) { this.vel -= this.side[s] * this.weight[s] * 0.12; return; }
    this.used[s] = k;
    const good = Math.max(0, 1 - Math.abs(this.off()) / CINCHADA.WINDOW);
    this.pull[s] = good;
    this.since[s] = 0;
    this.pulls[s]++;
    if (this.state !== 'tira') return;
    this.skillSum[s] += good;
    this.vel += this.side[s] * this.weight[s] * (0.15 + good * good * 1.25);
    this.buzz[s] = good > 0.55 ? 45 : 12;
    this.emit('tiron', s, { n: good, big: good > 0.75 });
  }

  protected tick(dt: number): void {
    this.t += dt;
    for (let s = 0; s < this.n; s++) this.since[s] += dt;
    if (this.time >= this.next) {
      this.beat++;
      this.prev = this.next;
      if (this.state === 'tira') this.every = Math.max(CINCHADA.LAST, this.every - 0.012);
      this.next += this.every;
      this.emit('bombo', -1, { n: this.beat });
    }
    if (this.state === 'tensa') {
      if (this.t > 1.6 && this.beat >= 1) { this.state = 'tira'; this.t = 0; this.emit('tiren', -1); }
      return;
    }
    if (this.state === 'cayo') {
      this.vel = 0;
      if (this.t < 1.7) return;
      if (this.rounds[0] >= 2 || this.rounds[1] >= 2) { this.settleScores(); this.done = true; return; }
      this.rope = 0;
      this.state = 'tensa';
      this.t = 0;
      return;
    }
    this.vel *= Math.exp(-dt * 1.7);
    this.rope = clamp(this.rope + this.vel * dt * 1.5, -CINCHADA.WIN, CINCHADA.WIN);
    if (Math.abs(this.rope) >= CINCHADA.WIN || (this.t > CINCHADA.ROUND && Math.abs(this.rope) > 0.05)) this.fall(this.rope < 0 ? 0 : 1);
  }

  private fall(team: number): void {
    this.rounds[team]++;
    this.state = 'cayo';
    this.t = 0;
    const won = team === 0 ? -1 : 1;
    this.rope = won * CINCHADA.WIN;
    for (let s = 0; s < this.n; s++) this.buzz[s] = this.side[s] === won ? 120 : 300;
    this.emit('cayo', -1, { n: team, big: this.rounds[team] >= 2 });
    this.settleScores();
  }

  /** Primero el equipo que ganó; adentro de cada equipo, el que mejor llevó el compás. */
  private settleScores(): void {
    for (let s = 0; s < this.n; s++) {
      const mine = this.side[s] < 0 ? 0 : 1;
      this.score[s] = (this.rounds[mine] - this.rounds[1 - mine]) * 100 + Math.round(this.compas(s) * 99);
    }
  }

  /** Qué tan parejo tiró, de 0 a 1. */
  compas(s: number): number { return this.skillSum[s] / Math.max(6, this.pulls[s]); }

  protected finish(): void {
    if (this.state === 'tira' && this.rope !== 0) this.rounds[this.rope < 0 ? 0 : 1]++;
    this.settleScores();
  }

  bot(s: number, skill: number, dt: number): void {
    if (this.state === 'cayo') return;
    if (this.botT[s] > 0) { this.botT[s] -= dt; if (this.botT[s] <= 0) this.tap(s); return; }
    if (this.used[s] >= this.beat + 1) return;
    const left = this.next - this.time;
    // Se decide un rato antes de cada golpe: el flojo llega tarde o temprano.
    if (left < 0.24 && left > 0.1) {
      if (this.rng() < 0.03 + (1 - skill) * 0.07) { this.used[s] = this.beat + 1; return; }
      this.botT[s] = Math.max(0.01, left + LAG + (this.rng() - 0.5) * (0.12 + (1 - skill) * 0.34));
    }
  }

  now(s: number): string { return this.state === 'cayo' ? (this.rope * this.side[s] > 0 ? 'llego' : 'mal') : this.since[s] < 0.4 && this.pull[s] > 0.6 ? 'justo' : ''; }

  hud(s: number): string {
    if (this.state === 'tensa') return this.side[s] < 0 ? 'Tirás para la izquierda' : 'Tirás para la derecha';
    if (this.state === 'cayo') return this.rope * this.side[s] > 0 ? '¡La ganaron!' : 'Al barro';
    if (this.since[s] > 1.2) return 'Con el bombo';
    return this.pull[s] > 0.75 ? '¡Justo!' : this.pull[s] > 0.35 ? 'Bien' : 'Fuera de compás';
  }
}
