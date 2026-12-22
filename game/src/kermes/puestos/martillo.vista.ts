import type * as THREE from 'three';
import type { Game, GameEvent } from './juego.ts';
import type { Martillo } from './martillo.ts';
import { PERFIL, Stand, type Ctx } from './vista.ts';

export class MartilloStand extends Stand {
  readonly cam = [0, 5.4, 15.5, 0, 3.6, 0] as const;
  private pucks: THREE.Mesh[] = [];
  private marks: THREE.Mesh[] = [];
  private shown: number[] = [];
  private x(s: number): number { return (s - (this.n - 1) / 2) * Math.min(2.2, 15 / this.n); }

  constructor(ctx: Ctx) { super(ctx, 'set_martillo'); }

  protected build(): void {
    this.pucks = [];
    this.marks = [];
    this.shown = [];
    for (let s = 0; s < this.n; s++) {
      const tower = this.mesh('torre', this.ctx.team(s));
      tower.position.set(this.x(s), 0.2, -0.6);
      const puck = this.mesh('pesa');
      this.pucks.push(puck);
      const mark = this.mesh('mira', this.ctx.team(s));
      mark.rotation.x = Math.PI / 2;
      mark.scale.set(1.5, 1, 0.5);
      this.marks.push(mark);
      this.shown.push(0);
      const d = this.ctx.dolls[s];
      d.mesh.position.set(this.x(s) + 0.2, 0.2, 1.2);
      d.mesh.rotation.y = PERFIL;
    }
  }

  private h(v: number): number { return 0.9 + v * 5.2; }

  update(game: Game, dt: number): void {
    const g = game as Martillo;
    for (let s = 0; s < this.n; s++) {
      const target = g.wait[s] > 0 || g.planted[s] ? g.last[s] : g.needle(s);
      this.shown[s] += (Math.max(0, target) - this.shown[s]) * Math.min(1, dt * (g.wait[s] > 0 ? 9 : 30));
      this.pucks[s].position.set(this.x(s), this.h(this.shown[s]), -0.45);
      this.marks[s].position.set(this.x(s), this.h(g.bellFrom(s)), -0.4);
      this.marks[s].visible = !g.planted[s];
      const d = this.ctx.dolls[s];
      // Después de cada golpe se da vuelta a mostrar cómo le fue.
      const front = g.planted[s] || (g.wait[s] > 0 && d.act > 0.45);
      d.mesh.rotation.y += ((front ? 0 : PERFIL) - d.mesh.rotation.y) * Math.min(1, dt * 8);
      if (front) {
        d.pose = g.last[s] >= 0.8 ? 'festeja' : g.last[s] < 0.45 ? 'triste' : 'quieto';
        d.mood = g.last[s] >= 0.8 ? 'festejo' : g.last[s] < 0.45 ? 'bronca' : 'normal';
      } else if (d.pose !== 'golpea' || d.act > 0.6) { d.pose = 'quieto'; d.mood = 'normal'; }
    }
  }

  event(_game: Game, e: GameEvent): void {
    const { ctx } = this;
    if (e.t === 'golpe') {
      const v = e.n || 0;
      ctx.dolls[e.s].gesture('golpea');
      ctx.sound.thud(v);
      ctx.shake(0.15 + v * 0.3);
      ctx.burst(this.group, this.x(e.s), 0.6, 0, 8, 0xd8c8a8, 3, 0.4);
      ctx.label(this.group, this.x(e.s), this.h(v) + 0.5, 0, String(Math.round(v * 100) + (e.big ? 15 : 0)), e.big ? 'oro' : v < 0.45 ? 'mal' : 'bien');
      if (e.big) { ctx.sound.bell(); ctx.burst(this.group, this.x(e.s), 6.7, -0.4, 30, 0xffd24a, 7, 0.9); }
    }
  }
}
