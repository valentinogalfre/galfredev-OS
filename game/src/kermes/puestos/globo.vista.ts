import type * as THREE from 'three';
import type { Globo } from './globo.ts';
import type { Game, GameEvent } from './juego.ts';
import { Stand, enFila, type Ctx } from './vista.ts';

export class GloboStand extends Stand {
  readonly cam = [0, 5.4, 16.8, 0, 2.9, 0] as const;
  private balls: THREE.Mesh[] = [];

  constructor(ctx: Ctx) { super(ctx); }

  protected build(): void {
    this.balls = [];
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      d.mesh.position.set(enFila(s, this.n), 0, 3.6);
      d.mesh.rotation.y = 0;
      this.balls.push(this.mesh('globo_j', this.ctx.team(s)));
    }
  }

  update(game: Game, dt: number, time: number): void {
    const g = game as Globo;
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s], b = this.balls[s], r = 0.45 + g.size[s] * 1.45, strain = g.strain(s);
      b.visible = !g.popped[s];
      const w = Math.sin(time * 46 + s) * 0.05 * strain;
      b.scale.set(r * (1 + w), r * (1 - w), r * (1 + w));
      const up = g.tied[s] ? 0.5 + Math.sin(time * 2 + s) * 0.12 : 0;
      b.position.set(d.mesh.position.x, b.position.y + (2.05 + r * 0.55 + up - b.position.y) * Math.min(1, dt * 12), 3.7);
      if (g.popped[s]) { d.pose = 'triste'; d.mood = 'bronca'; }
      else if (g.tied[s]) { d.pose = 'festeja'; d.mood = 'festejo'; }
      else { d.pose = 'sostiene'; d.mood = strain > 0.2 ? 'susto' : 'normal'; }
    }
  }

  event(_game: Game, e: GameEvent): void {
    const { ctx } = this, x = ctx.dolls[e.s].mesh.position.x;
    if (e.t === 'revienta') { ctx.sound.pop(); ctx.shake(0.2); ctx.burst(this.group, x, 3, 3.7, 34, ctx.color(e.s), 7, 0.7); ctx.label(this.group, x, 3.4, 3.7, '¡Pum!', 'mal'); }
    else if (e.t === 'ata') { ctx.sound.ready(); ctx.label(this.group, x, 4.4, 3.7, String(Math.round((e.n || 0) * 100)), 'bien'); }
  }
}
