import type * as THREE from 'three';
import type { Game, GameEvent } from './juego.ts';
import { LATAS, type Latas } from './latas.ts';
import { Muchos, PERFIL, Stand, type Ctx } from './vista.ts';

const canY = (y: number) => 1.52 + (y - 0.5) * 0.62;

export class LatasStand extends Stand {
  readonly cam = [0, 5.2, 13, 0, 1.95, -1.7] as const;
  /** Las comunes y las doradas, cada grupo en una llamada; cada lata sabe en cuál está. */
  private readonly heap: readonly [Muchos, Muchos];
  private cans: { slot: number; gold: boolean; fall: number; vx: number; spin: number; pop: number; x: number; y: number; z: number; rx: number; rz: number }[] = [];
  private aims: THREE.Mesh[] = [];
  private balls: { mesh: THREE.Mesh; t: number; x0: number; x1: number; y1: number }[] = [];

  constructor(ctx: Ctx) {
    super(ctx, 'set_latas');
    const golden = LATAS.PILES.length;
    this.heap = [new Muchos(ctx.models.lata, ctx.many, golden * 5), new Muchos(ctx.models.lata_oro, ctx.many, golden)];
  }

  protected build(game: Game): void {
    const g = game as Latas;
    const used = [0, 0];
    this.cans = g.cans.map((c) => ({ slot: used[c.gold ? 1 : 0]++, gold: c.gold, fall: -1, vx: 0, spin: 0, pop: 0, x: c.x, y: canY(c.y), z: -1.7, rx: 0, rz: 0 }));
    this.temp.add(this.heap[0].mesh, this.heap[1].mesh);
    this.aims = [];
    this.balls = [];
    for (let s = 0; s < this.n; s++) {
      const aim = this.mesh('mira', this.ctx.team(s));
      aim.rotation.x = Math.PI / 2;
      aim.scale.setScalar(1.7);
      this.aims.push(aim);
      const d = this.ctx.dolls[s];
      d.mesh.position.set(-6 + (12 * (s + 0.5)) / this.n, 0, 2.7);
      d.mesh.rotation.y = PERFIL;
    }
  }

  update(game: Game, dt: number, time: number): void {
    const g = game as Latas;
    g.cans.forEach((c, i) => {
      const v = this.cans[i];
      if (c.up) {
        if (v.fall >= 0) { v.fall = -1; v.pop = 0.25; this.ctx.burst(this.group, c.x, canY(c.y) + 0.3, -1.7, 4, 0xf1ede6, 2, 0.3); }
        v.pop = Math.max(0, v.pop - dt);
        v.x = c.x; v.y = canY(c.y); v.z = -1.7; v.rx = v.rz = 0;
      } else {
        if (v.fall < 0) { v.fall = 0; v.vx = (Math.random() - 0.5) * 4; v.spin = (Math.random() - 0.5) * 16; }
        v.fall += dt;
        v.x += v.vx * dt;
        v.z -= 2.6 * dt;
        v.y = canY(c.y) + 3.2 * v.fall - 12 * v.fall * v.fall;
        v.rx -= 9 * dt;
        v.rz += v.spin * dt;
      }
      const { one } = this.heap[v.gold ? 1 : 0];
      one.position.set(v.x, v.y, v.z);
      one.rotation.set(v.rx, 0, v.rz);
      one.scale.setScalar(1 - v.pop * 2);
      this.heap[v.gold ? 1 : 0].put(v.slot, v.fall < 0 || (v.y > 0.1 && v.fall < 0.9));
    });
    for (let s = 0; s < this.n; s++) {
      const aim = this.aims[s];
      aim.position.set(g.cx[s], canY(g.cy[s]) + 0.3, -1.25);
      aim.rotation.z = time * 1.5;
      aim.visible = g.balls[s] > 0 || Math.sin(time * 18) > 0;
      const d = this.ctx.dolls[s];
      if (d.pose === 'tira' && d.act > 0.45) d.pose = 'quieto';
      if (d.mood !== 'normal' && d.act > 1.4) d.mood = 'normal';
      // Tira de tres cuartos, para que se le vea la cara, y se da vuelta a festejar.
      d.mesh.rotation.y += ((d.mood === 'festejo' ? 0 : PERFIL) - d.mesh.rotation.y) * Math.min(1, dt * 9);
    }
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      b.t += dt / LATAS.FLY;
      const k = Math.min(1, b.t);
      b.mesh.position.set(b.x0 + (b.x1 - b.x0) * k, 1.5 + (b.y1 - 1.5) * k + Math.sin(k * Math.PI) * 0.9, 2.4 + (-1.6 - 2.4) * k);
      if (b.t >= 1) { this.temp.remove(b.mesh); this.balls.splice(i, 1); }
    }
  }

  event(_game: Game, e: GameEvent): void {
    const { ctx } = this;
    if (e.t === 'tiro') {
      const d = ctx.dolls[e.s];
      d.gesture('tira');
      const mesh = this.mesh('pelota', ctx.team(e.s));
      this.balls.push({ mesh, t: 0, x0: d.mesh.position.x + 0.4, x1: e.x || 0, y1: canY(e.y || 0) + 0.3 });
      ctx.sound.throw();
    } else if (e.t === 'lata') {
      ctx.sound.can(!!e.big);
      ctx.burst(this.group, e.x || 0, canY(e.y || 0) + 0.3, -1.6, e.big ? 26 : 8, e.big ? 0xffd24a : 0xd9dee0, e.big ? 7 : 4, e.big ? 0.8 : 0.4);
      if (e.big || !ctx.quiet(e.s)) ctx.label(this.group, e.x || 0, canY(e.y || 0) + 0.9, -1.4, e.big ? '+3' : '+1', e.big ? 'oro' : 'bien');
      if (e.big) { ctx.shake(0.25); ctx.dolls[e.s].mood = 'festejo'; ctx.dolls[e.s].hop = 1; ctx.dolls[e.s].act = 0; }
    } else if (e.t === 'errado') {
      ctx.sound.miss();
      ctx.burst(this.group, e.x || 0, canY(e.y || 0) + 0.3, -1.75, 3, 0x8a5a34, 2, 0.25);
    } else if (e.t === 'pila') ctx.sound.sit();
  }
}
