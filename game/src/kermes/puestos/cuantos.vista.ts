import type * as THREE from 'three';
import type { Cuantos } from './cuantos.ts';
import type { Game, GameEvent } from './juego.ts';
import { Stand, enFila, type Ctx } from './vista.ts';

export class CuantosStand extends Stand {
  readonly cam = [0, 7, 18.4, 0, 1.5, 1.4] as const;
  private ducks: THREE.Mesh[] = [];

  constructor(ctx: Ctx) { super(ctx); }

  protected build(game: Game): void {
    const g = game as Cuantos;
    this.ducks = g.ducks.map((d, i) => { const m = this.mesh(d.good ? 'pato_am' : i % 2 ? 'pato_negro' : 'pato'); m.scale.setScalar(1.7); m.visible = false; return m; });
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      d.mesh.position.set(enFila(s, this.n), 0, 2.2);
      d.mesh.rotation.y = 0;
    }
  }

  update(game: Game, dt: number, time: number): void {
    const g = game as Cuantos;
    g.ducks.forEach((d, i) => {
      const m = this.ducks[i], x = g.x(d) * 1.35;
      m.visible = x > -10.5 && x < 10.5;
      m.position.set(x, Math.abs(Math.sin(time * 12 + i * 2)) * 0.34, 4.4 + d.row * 1.5);
      m.rotation.set(0, Math.PI / 2 + Math.sin(time * 12 + i) * 0.12, Math.sin(time * 12 + i * 2) * 0.16);
    });
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s], right = g.answer[s] === g.right;
      d.pose = g.done ? (right ? 'festeja' : 'triste') : 'quieto';
      d.mood = g.done ? (right ? 'festejo' : 'bronca') : g.answer[s] ? 'guino' : 'normal';
      // Las cabezas siguen a los patos, como en el tenis.
      const to = g.asking ? 0 : Math.sin(time * 1.6 + s * 0.3) * 0.7;
      d.mesh.rotation.y += (to - d.mesh.rotation.y) * Math.min(1, dt * 6);
    }
  }

  sign(game: Game): string | null { const g = game as Cuantos; return g.done ? `Eran ${g.right}` : g.asking ? '¿Cuántos eran?' : null; }

  event(_game: Game, e: GameEvent): void { if (e.t === 'contesta') { this.ctx.sound.ready(); this.ctx.dolls[e.s].hop = 1; } }
}
