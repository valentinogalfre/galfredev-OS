import type * as THREE from 'three';
import { TAU, type Game, type GameEvent } from './juego.ts';
import type { Sortija } from './sortija.ts';
import { Stand, type Ctx } from './vista.ts';

const RIDE = 4.9;

export class SortijaStand extends Stand {
  readonly cam = [11.5, 5.4, 13.5, 2.6, 2, 0] as const;
  private readonly ride: THREE.Mesh;
  private readonly arm: THREE.Mesh;
  private horses: THREE.Mesh[] = [];
  private spin = 0;
  private armOut = 1;
  /** La calesita gira sola cuando la historia ya la arregló. */
  turning = false;

  constructor(ctx: Ctx) {
    super(ctx, 'set_sortija');
    this.ride = this.mesh('calesita', ctx.world, this.group);
    this.arm = this.mesh('brazo', ctx.world, this.group);
    this.arm.position.set(7.5, 2.75, 0);
    this.arm.rotation.y = -Math.PI / 2;
  }

  protected build(): void {
    this.horses = [];
    for (let s = 0; s < this.n; s++) {
      const horse = this.mesh('caballo', this.ctx.team(s));
      this.horses.push(horse);
      const d = this.ctx.dolls[s];
      horse.add(d.mesh);
      d.mesh.position.set(0, 0, 0.05);
      d.mesh.rotation.y = 0;
      d.mesh.scale.setScalar(0.85);
      d.baseY = 1.05;
      d.pose = 'sentado';
    }
  }

  idle(dt: number): void {
    if (this.turning) { this.spin += dt * 0.35; this.ride.rotation.y = -this.spin; }
  }

  update(game: Game, dt: number, time: number): void {
    const g = game as Sortija;
    this.spin = g.spin;
    this.ride.rotation.y = -g.spin;
    this.armOut += ((g.armOut() ? 1 : 0) - this.armOut) * Math.min(1, dt * 14);
    this.arm.rotation.y = -Math.PI / 2 + (1 - this.armOut) * 1.2;
    for (let s = 0; s < this.n; s++) {
      const a = g.spin + (TAU * s) / this.n;
      const h = this.horses[s];
      h.position.set(Math.cos(a) * RIDE, 0.45 + Math.sin(time * 3 + s * 1.9) * 0.22, Math.sin(a) * RIDE);
      h.rotation.y = -a;
      const d = this.ctx.dolls[s];
      if (d.pose === 'agarra' && d.act > 0.5) d.pose = 'sentado';
      if (g.noHand[s] > 0) d.mood = 'bronca';
      else if (d.mood !== 'normal' && d.act > 0.9) d.mood = 'normal';
    }
  }

  event(_game: Game, e: GameEvent): void {
    const { ctx } = this;
    if (e.t === 'sortija') {
      ctx.dolls[e.s].gesture('agarra');
      ctx.dolls[e.s].mood = 'festejo';
      ctx.sound.ring(!!e.big);
      ctx.burst(this.group, 6, 2.4, 0, e.big ? 30 : 10, 0xffd24a, e.big ? 7 : 4, e.big ? 0.9 : 0.5);
      ctx.label(this.group, 6, 3.6, 0, e.big ? '¡RACHA! +7' : '+2', e.big ? 'oro' : 'bien');
    } else if (e.t === 'manotazo') {
      ctx.dolls[e.s].gesture('agarra');
      ctx.sound.slap();
      const h = this.horses[e.s];
      ctx.label(this.group, h.position.x, 3.6, h.position.z, 'SIN MANO', 'mal');
    } else if (e.t === 'amaga') ctx.sound.feint();
  }
}
