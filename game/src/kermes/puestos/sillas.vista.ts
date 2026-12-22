import type * as THREE from 'three';
import type { Game, GameEvent } from './juego.ts';
import { SILLAS, type Sillas } from './sillas.ts';
import { Stand, alFondo, type Ctx } from './vista.ts';

export class SillasStand extends Stand {
  readonly cam = [0, 13.5, 14, 0, 0.6, 0.4] as const;
  private chairs: THREE.Mesh[] = [];
  private notes: { mesh: THREE.Mesh; t: number }[] = [];
  private noteT = 0;
  private wasMusic = false;

  constructor(ctx: Ctx) { super(ctx, 'set_sillas'); }

  protected build(): void {
    this.chairs = Array.from({ length: Math.max(1, this.n - 1) }, () => this.mesh('silla'));
    this.notes = Array.from({ length: 6 }, () => ({ mesh: this.mesh('nota'), t: 9 }));
    this.wasMusic = false;
  }

  update(game: Game, dt: number, time: number): void {
    const g = game as Sillas;
    const playing = g.state === 'musica' && !g.done;
    if (playing !== this.wasMusic) { this.ctx.sound.music(playing ? 0.9 : 0, g.round >= 2 ? 'rapida' : 'feria'); this.wasMusic = playing; }
    this.chairs.forEach((m, i) => {
      const c = g.chairs[i];
      m.visible = !!c;
      if (!c) return;
      m.position.set(Math.cos(c.a) * 3.5, 0.2, Math.sin(c.a) * 3.5);
      m.rotation.y = Math.atan2(Math.cos(c.a), Math.sin(c.a));
    });
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      const a = g.at[s];
      if (!g.alive[s]) {
        const w = alFondo(s, this.n), tx = Math.cos(w) * 7.6, tz = Math.sin(w) * 7.2;
        d.mesh.position.x += (tx - d.mesh.position.x) * Math.min(1, dt * 4);
        d.mesh.position.z += (tz - d.mesh.position.z) * Math.min(1, dt * 4);
        d.mesh.rotation.y = Math.atan2(-tx, -tz);
        d.baseY = 0.2;
        if (g.cut[s] <= SILLAS.CUT - 0.8) d.pose = 'baila';
        d.mood = g.cut[s] > SILLAS.CUT - 0.8 ? 'festejo' : 'guino';
        continue;
      }
      const seated = g.seat[s] >= 0;
      const r = seated ? 3.75 : 5.3;
      d.mesh.position.x = Math.cos(a) * r;
      d.mesh.position.z = Math.sin(a) * r;
      d.baseY = seated ? 0.36 : 0.2;
      if (seated) {
        d.mesh.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
        d.pose = 'sentado';
        d.mood = 'festejo';
      } else {
        d.mesh.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
        d.pose = g.stumble[s] > 0 ? 'tropieza' : g.state === 'pausa' ? 'quieto' : g.state === 'parada' ? 'camina' : playing ? 'baila' : 'quieto';
        d.mood = g.stumble[s] > 0 ? 'susto' : g.state === 'parada' ? 'susto' : 'normal';
      }
    }
    this.noteT -= dt;
    if (playing && this.noteT <= 0) {
      this.noteT = 0.35;
      const free = this.notes.find((n) => n.t > 1.6);
      if (free) { free.t = 0; free.mesh.position.set((Math.random() - 0.5) * 0.8, 2.2, -0.4); }
    }
    for (const n of this.notes) {
      n.t += dt;
      n.mesh.visible = n.t < 1.6;
      n.mesh.position.y += dt * 1.6;
      n.mesh.position.x += Math.sin(time * 5 + n.t * 3) * dt * 0.8;
      n.mesh.scale.setScalar(1.4 * (1 - n.t / 1.6));
    }
  }

  clear(): void {
    super.clear();
    if (this.wasMusic) { this.ctx.sound.music(0); this.wasMusic = false; }
  }

  event(game: Game, e: GameEvent): void {
    const { ctx } = this;
    const g = game as Sillas;
    const at = (s: number): [number, number] => [Math.cos(g.at[s]) * 5, Math.sin(g.at[s]) * 5];
    if (e.t === 'tropieza') {
      ctx.dolls[e.s].gesture('tropieza');
      ctx.sound.trip();
      ctx.label(this.group, at(e.s)[0], 2.6, at(e.s)[1], '¡TODAVÍA NO!', 'mal');
    } else if (e.t === 'sienta') {
      ctx.sound.sit();
      ctx.burst(this.group, at(e.s)[0] * 0.75, 0.8, at(e.s)[1] * 0.75, 6, ctx.color(e.s), 3, 0.35);
    } else if (e.t === 'afuera') {
      ctx.sound.lose();
      ctx.label(this.group, at(e.s)[0], 2.8, at(e.s)[1], 'SIN SILLA', 'mal');
    } else if (e.t === 'falsa' && e.s >= 0) {
      const d = ctx.dolls[e.s];
      d.gesture('festeja');
      ctx.sound.whistle();
      ctx.label(d.mesh, 0, 3, 0, '¡AMAGUE!', 'oro');
    } else if (e.t === 'para') ctx.shake(0.12);
  }
}
