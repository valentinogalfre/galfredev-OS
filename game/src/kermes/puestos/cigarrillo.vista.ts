import * as THREE from 'three';
import { CIGARRILLO, type Cigarrillo } from './cigarrillo.ts';
import type { Game, GameEvent } from './juego.ts';
import { Pregonero } from './pregonero.ts';
import { Stand, type Ctx } from './vista.ts';

const START = -8.2, END = 7.9;

export class CigarrilloStand extends Stand {
  readonly cam = [1.1, 7.2, 15.2, 1.1, 2.3, -0.3] as const;
  private readonly preg: Pregonero;
  private readonly keeper = new THREE.Group();

  constructor(ctx: Ctx) {
    super(ctx, 'set_cigarrillo');
    this.preg = new Pregonero(ctx.models, ctx.world);
    this.keeper.add(this.preg.group);
    this.keeper.position.set(9.6, 0.24, -0.4);
    this.keeper.scale.setScalar(1.65);
    this.group.add(this.keeper);
  }

  private lane(s: number): number { return this.n === 1 ? 0 : -3.5 + (7 * s) / (this.n - 1); }

  protected build(): void {
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      d.mesh.position.set(START, 0, this.lane(s));
      d.mesh.rotation.y = Math.PI / 2 - 0.35;
      d.baseY = 0.24;
    }
  }

  update(game: Game, dt: number, time: number): void {
    const g = game as Cigarrillo;
    const looking = g.state === 'gira' || g.state === 'mira';
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      d.mesh.position.x = START + (END - START) * (g.at[s] / CIGARRILLO.FAR) + (g.arrived[s] ? 0.5 : 0);
      d.mesh.position.z += (this.lane(s) - d.mesh.position.z) * Math.min(1, dt * 4);
      if (g.arrived[s]) { d.pose = 'festeja'; d.mood = 'festejo'; d.mesh.rotation.y += (0 - d.mesh.rotation.y) * Math.min(1, dt * 6); continue; }
      if (g.caught[s] > 0) { d.pose = 'tropieza'; d.mood = 'susto'; continue; }
      d.pose = g.speed[s] > 0.35 ? 'camina' : looking ? 'estatua' : 'quieto';
      d.mood = looking ? 'susto' : 'normal';
      // El que quedó quieto a tiempo tiembla un poco: aguantar cuesta.
      d.mesh.rotation.z = looking && g.speed[s] <= 0.35 ? Math.sin(time * 38 + s) * 0.012 : 0;
    }
    const p = this.preg;
    // Mientras canta les da la espalda; la cabeza se da vuelta antes que el cuerpo.
    p.turn = looking ? -Math.PI / 2 + 0.5 : Math.PI / 2 + 0.35;
    p.look = looking ? -Math.PI / 2 + 0.62 : Math.PI / 2 + 0.35;
    p.beat = g.state === 'canta' ? 1 : 0;
    p.lift[0] = p.lift[1] = g.state === 'mira' ? 1.5 : g.state === 'canta' ? 2.2 : 0.2;
    p.update(dt, time);
  }

  sign(game: Game): string | null {
    const g = game as Cigarrillo;
    if (g.done) return null;
    if (g.state === 'mira' || g.state === 'gira') return '¡Quietos!';
    if (g.state !== 'canta') return null;
    return ['Cigarrillo…', 'cuarenta…', 'y…'][Math.min(2, Math.floor(g.song * 3))];
  }

  event(game: Game, e: GameEvent): void {
    const { ctx } = this, g = game as Cigarrillo;
    if (e.t === 'canta') ctx.sound.sing(e.n || 2);
    else if (e.t === 'gira') { ctx.sound.sing(0); ctx.sound.turn(); this.preg.jump(0.8); }
    else if (e.t === 'mira') ctx.shake(0.1);
    else if (e.t === 'descubre') {
      const d = ctx.dolls[e.s];
      d.gesture('tropieza');
      ctx.sound.whistle();
      ctx.label(this.group, d.mesh.position.x, 2.9, d.mesh.position.z, e.big ? '¡Se movió!' : '¡Te vi!', 'mal');
      ctx.burst(this.group, d.mesh.position.x, 0.5, d.mesh.position.z, 12, 0xd99a55, 3, 0.5);
    } else if (e.t === 'llega') {
      ctx.sound.arrive();
      ctx.label(this.group, END, 3.2, this.lane(e.s), `${e.n}.º`, e.n === 1 ? 'oro' : 'bien');
      ctx.burst(this.group, END, 1.8, this.lane(e.s), 24, ctx.color(e.s), 5, 0.8);
      if (g.arrived.filter(Boolean).length === 1) ctx.shake(0.2);
    }
  }

  clear(): void { super.clear(); this.ctx.sound.sing(0); }
  idle(dt: number, time: number): void { if (!this.n) { this.preg.beat = 0.4; this.preg.update(dt, time); } }
}
