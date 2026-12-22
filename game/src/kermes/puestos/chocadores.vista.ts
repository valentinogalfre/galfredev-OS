import type * as THREE from 'three';
import { worldMaterial } from '../gfx.ts';
import type { Game, GameEvent } from './juego.ts';
import { CHOQUE, JABON, type Chocadores } from './chocadores.ts';
import { Stand, alFondo, clamp01, type Ctx } from './vista.ts';

export class ChocadoresStand extends Stand {
  readonly cam = [0, 19, 16, 0, 0, 1] as const;
  private cars: THREE.Mesh[] = [];
  private rings: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; outer: number }[] = [];
  private gone: number[] = [];
  private puddles: THREE.Mesh[] = [];
  private aims: THREE.Mesh[] = [];

  constructor(ctx: Ctx) { super(ctx, 'set_chocadores'); }

  protected build(): void {
    this.mesh('pista_0');
    this.rings = [1, 2, 3].map((k) => {
      const mat = worldMaterial();
      return { mesh: this.mesh(`pista_${k}`, mat), mat, outer: CHOQUE.R[3 - k] };
    });
    this.cars = [];
    this.gone = [];
    this.puddles = Array.from({ length: JABON.MAX }, () => this.mesh('charco'));
    this.aims = Array.from({ length: this.n }, (_, s) => { const m = this.mesh('mira', this.ctx.team(s)); m.scale.setScalar(2.4); return m; });
    for (let s = 0; s < this.n; s++) {
      const car = this.mesh('auto', this.ctx.team(s));
      this.cars.push(car);
      this.gone.push(0);
      const d = this.ctx.dolls[s];
      car.add(d.mesh);
      d.mesh.position.set(0, 0, -0.05);
      d.mesh.rotation.y = 0;
      d.mesh.scale.setScalar(0.8);
      d.baseY = 0.1;
      d.pose = 'maneja';
    }
  }

  update(game: Game, dt: number, time: number): void {
    const g = game as Chocadores;
    for (const r of this.rings) {
      const drop = clamp01((r.outer - g.radius) / 1.4);
      const warn = g.radius - r.outer < 0.02 && drop === 0 && g.time % CHOQUE.EVERY > CHOQUE.EVERY - 3;
      r.mat.uniforms.uGlow.value = warn && Math.sin(time * 16) > 0 ? 0.25 : 0;
      r.mesh.position.y = -drop * drop * 7;
      r.mesh.visible = drop < 1;
    }
    this.puddles.forEach((m, i) => {
      const p = g.soap[i];
      m.visible = !!p;
      if (!p) return;
      const k = clamp01(1 + p.t / JABON.FLY), d = this.ctx.dolls[p.s].mesh.position;
      // Primero vuela desde quien lo tiró; después se queda en el piso y se va secando.
      m.position.set(d.x + (p.x - d.x) * k, 0.34 + Math.sin(k * Math.PI) * 3.4 + i * 0.004, d.z + (p.y - d.z) * k);
      m.scale.setScalar(p.t < 0 ? 0.3 : Math.min(1, 0.3 + p.t * 6) * clamp01((JABON.LIFE - p.t) * 1.6));
    });
    for (let s = 0; s < this.n; s++) {
      const c = g.cars[s];
      this.aims[s].visible = false;
      const car = this.cars[s];
      const d = this.ctx.dolls[s];
      if (!g.alive[s]) {
        this.gone[s] += dt;
        const t = this.gone[s];
        car.position.set(c.x + c.vx * 0.05 * t, 0.3 - 9 * t * t, c.y + c.vy * 0.05 * t);
        car.rotation.x += dt * 5;
        car.visible = t < 1.2;
        d.mood = 'susto';
        this.aims[s].visible = t > 1.2;
        this.aims[s].position.set(g.aim[s].x, 0.5, g.aim[s].y);
        if (t < 1.2) continue;
        // Ya fuera, se para en el borde con el balde.
        const a = alFondo(s, this.n);
        if (d.mesh.parent === car) { this.temp.add(d.mesh); d.mesh.scale.setScalar(1); d.baseY = -0.1; d.pose = 'festeja'; }
        d.mesh.position.set(Math.cos(a) * 9.8, 0, Math.sin(a) * 9.2);
        d.mesh.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
        d.mood = 'festejo';
        continue;
      }
      car.position.set(c.x, 0.3 + (c.ram > 0 ? 0.08 : 0), c.y);
      const slip = g.slips(c) ? Math.sin(time * 9 + s) * 0.7 : 0;
      car.rotation.set(0, Math.PI / 2 - c.ang + slip, 0);
      d.mood = slip ? 'susto' : c.lock > 0 ? 'bronca' : c.ram > 0 ? 'festejo' : 'normal';
      if (c.ram > 0 && Math.random() < 0.5) this.ctx.burst(this.group, c.x, 0.5, c.y, 1, this.ctx.color(s), 1.5, 0.3);
    }
  }

  event(_game: Game, e: GameEvent): void {
    const { ctx } = this;
    if (e.t === 'choque') {
      ctx.sound.bump(!!e.big);
      ctx.burst(this.group, e.x || 0, 0.9, e.y || 0, e.big ? 16 : 6, 0xffe2a0, e.big ? 7 : 4, 0.35);
      if (e.big) ctx.shake(0.3);
    } else if (e.t === 'balde') { ctx.sound.whoosh(); ctx.dolls[e.s].gesture('tira'); }
    else if (e.t === 'jabon') { ctx.sound.splat(); ctx.burst(this.group, e.x || 0, 0.7, e.y || 0, 12, 0xe6f6ff, 5, 0.45); }
    else if (e.t === 'embiste') ctx.sound.ram();
    else if (e.t === 'cae') {
      ctx.sound.fall();
      ctx.shake(0.35);
      ctx.label(this.group, e.x || 0, 2, e.y || 0, '¡AFUERA!', 'mal');
    } else if (e.t === 'achica') { ctx.sound.crack(); ctx.shake(0.5); }
  }
}
