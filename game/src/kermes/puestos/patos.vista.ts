import * as THREE from 'three';
import type { Game, GameEvent } from './juego.ts';
import { PATOS, type Patos } from './patos.ts';
import { Muchos, Stand, clamp01, type Ctx } from './vista.ts';

const POND = 3.7;

export class PatosStand extends Stand {
  readonly cam = [0, 15.5, 15.5, 0, 0.6, 1.2] as const;
  /** Los comunes, los dorados y los negros: cada clase en una llamada. */
  private readonly flock: Record<string, Muchos> = {};
  private ducks: { kind: Muchos; slot: number; size: number }[] = [];
  private rods: THREE.Mesh[] = [];
  private hooks: THREE.Mesh[] = [];
  private readonly up = new THREE.Vector3(0, 1, 0);
  private readonly dir = new THREE.Vector3();

  constructor(ctx: Ctx) { super(ctx, 'set_patos'); }

  protected build(game: Game): void {
    const g = game as Patos;
    const used: Record<string, number> = {};
    this.ducks = g.ducks.map((d) => {
      const name = d.val >= 5 ? 'pato_oro' : d.val < 0 ? 'pato_negro' : 'pato';
      if (!this.flock[name]) this.flock[name] = new Muchos(this.ctx.models[name], this.ctx.many, g.ducks.length);
      used[name] = (used[name] || 0) + 1;
      return { kind: this.flock[name], slot: used[name] - 1, size: d.val >= 5 ? 1.7 : 1.45 };
    });
    for (const name of Object.keys(used)) { this.flock[name].mesh.count = used[name]; this.temp.add(this.flock[name].mesh); }
    this.rods = [];
    this.hooks = [];
    for (let s = 0; s < this.n; s++) {
      this.rods.push(this.mesh('cana', this.ctx.team(s)));
      this.hooks.push(this.mesh('anzuelo', this.ctx.team(s)));
      this.ctx.dolls[s].pose = 'pesca';
    }
  }

  update(game: Game, _dt: number, time: number): void {
    const g = game as Patos;
    g.ducks.forEach((d, i) => {
      const a = g.angleOf(d);
      const { kind, slot, size } = this.ducks[i], m = kind.one;
      let y = 0.66 + Math.sin(time * 2.4 + i * 1.7) * 0.05;
      if (d.state === 'arriba') y = 0.66 + Math.min(1, (PATOS.SHOW - d.t) * 5) * 2.2;
      else if (d.state === 'viaja') y = 0.66 - Math.sin(clamp01(1 - d.t / PATOS.TRAVEL) * Math.PI) * 0.75;
      m.position.set(Math.cos(a) * POND, y, Math.sin(a) * POND);
      m.rotation.y = -a + (d.state === 'arriba' ? time * 9 : 0);
      m.rotation.z = Math.sin(time * 2 + i) * 0.08;
      m.scale.setScalar(size);
      kind.put(slot);
    });
    for (let s = 0; s < this.n; s++) {
      const a = g.rod[s];
      const d = this.ctx.dolls[s];
      const px = Math.cos(a) * 7.1;
      const pz = Math.sin(a) * 7.1;
      d.mesh.position.set(px, 0, pz);
      d.mesh.rotation.y = Math.atan2(-px, -pz);
      d.pose = Math.abs(g.ax[s]) > 0.15 && g.down[s] === 0 ? 'camina' : 'pesca';
      if (d.mood !== 'normal' && d.act > 1.2) d.mood = 'normal';
      const hx = Math.cos(a) * 6.4;
      const hz = Math.sin(a) * 6.4;
      const tx = Math.cos(a) * POND;
      const tz = Math.sin(a) * POND;
      const ty = 3.4 - g.down[s] * 0.5;
      const rod = this.rods[s];
      rod.position.set(hx, 1.0, hz);
      this.dir.set(tx - hx, ty - 1.0, tz - hz);
      rod.scale.set(1, this.dir.length() / 2.6, 1);
      rod.quaternion.setFromUnitVectors(this.up, this.dir.normalize());
      const hook = this.hooks[s];
      const hy = 2.7 - g.down[s] * 2.0;
      hook.position.set(tx, hy, tz);
      hook.scale.set(1, Math.max(0.05, (ty - hy) / 2.2), 1);
    }
  }

  event(game: Game, e: GameEvent): void {
    const { ctx } = this;
    const g = game as Patos;
    const a = g.rod[e.s];
    const x = Math.cos(a) * POND;
    const z = Math.sin(a) * POND;
    ctx.sound.splash();
    ctx.burst(this.group, x, 0.7, z, 10, 0xbfe9f2, 4, 0.45);
    const d = ctx.dolls[e.s];
    d.act = 0;
    if (e.t === 'pato') {
      const n = e.n || 0;
      ctx.sound.quack(n > 0);
      if (e.big || !ctx.quiet(e.s)) ctx.label(this.group, x, 3.4, z, n > 0 ? `+${n}` : String(n), e.big ? 'oro' : n > 0 ? 'bien' : n < 0 ? 'mal' : 'liso');
      d.mood = n >= 5 ? 'festejo' : n < 0 ? 'bronca' : 'normal';
      if (n >= 5) d.hop = 1;
      if (e.big) ctx.burst(this.group, x, 2.8, z, 20, 0xffd24a, 6, 0.7);
    } else d.mood = 'susto';
  }
}
