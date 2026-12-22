import type * as THREE from 'three';
import type { Bomba } from './bomba.ts';
import type { Game, GameEvent } from './juego.ts';
import { Stand, type Ctx } from './vista.ts';

export class BombaStand extends Stand {
  readonly cam = [0, 8.2, 12.4, 0, 1.7, -0.4] as const;
  private ball!: THREE.Mesh;
  private wet: number[] = [];
  private drop = 0;

  constructor(ctx: Ctx) { super(ctx, 'set_bomba'); }

  /** En ronda, abierta hacia la pantalla para que se vean todas las caras. */
  private spot(s: number): [number, number, number] {
    const t = this.n === 1 ? 0.5 : s / (this.n - 1), ang = Math.PI * (1.06 + t * 0.88);
    return [Math.cos(ang) * 6, Math.sin(ang) * 4.6 + 1.6, Math.atan2(-Math.cos(ang) * 0.55, 1)];
  }

  protected build(): void {
    this.ball = this.mesh('bomba');
    this.drop = 0;
    this.wet = new Array<number>(this.n).fill(0);
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s], [x, z, r] = this.spot(s);
      d.mesh.position.set(x, 0, z);
      d.mesh.rotation.y = r;
      d.baseY = 0.25;
    }
  }

  update(game: Game, dt: number, time: number): void {
    const g = game as Bomba;
    const size = 0.75 + g.air * 1.15, nervous = g.air * g.air;
    const hand = (s: number): [number, number, number] => { const [x, z, r] = this.spot(s); return [x + Math.sin(r) * 0.75, 1.75 + size * 0.34, z + Math.cos(r) * 0.75]; };
    this.ball.visible = g.state !== 'revento';
    if (g.state === 'arma') {
      // Cae del tanque a las manos del que arranca.
      const [x, y, z] = hand(g.who), k = Math.min(1, (this.drop += dt / 0.8));
      this.ball.position.set(x * k, y + (1 - k) * 3.2 + Math.sin(k * Math.PI) * 1.4, z * k - (1 - k) * 5);
    } else if (g.state === 'vuela') {
      const a = hand(g.from), b = hand(g.who), k = Math.min(1, g.fly);
      this.ball.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * 2.4, a[2] + (b[2] - a[2]) * k);
    } else if (g.state === 'mano') this.ball.position.set(...hand(g.who));
    const wob = Math.sin(time * (8 + nervous * 34)) * (0.03 + nervous * 0.1);
    this.ball.scale.set(size * (1 + wob), size * (1 - wob), size * (1 + wob));
    this.ball.rotation.z = Math.sin(time * 6) * 0.2;
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s], [x, z, r] = this.spot(s);
      this.wet[s] = Math.max(0, this.wet[s] - dt);
      const mine = g.who === s && (g.state === 'mano' || g.state === 'vuela' || g.state === 'arma');
      d.mesh.position.x = x; d.mesh.position.z = z;
      if (this.wet[s] > 0) { d.pose = 'triste'; d.mood = 'bronca'; d.mesh.rotation.y = r; continue; }
      d.pose = mine ? 'sostiene' : g.state === 'revento' ? 'festeja' : 'quieto';
      d.mood = mine ? (g.air > 0.55 ? 'susto' : 'normal') : g.state === 'revento' ? 'festejo' : 'normal';
      // Todos miran la bomba.
      const [bx, bz] = [this.ball.position.x - x, this.ball.position.z - z];
      const to = mine || g.state === 'revento' ? r : Math.max(-1.1, Math.min(1.1, Math.atan2(bx, Math.max(0.4, bz + 3))));
      d.mesh.rotation.y += (to - d.mesh.rotation.y) * Math.min(1, dt * 7);
    }
  }

  sign(game: Game): string | null {
    const g = game as Bomba;
    return g.state === 'arma' ? (g.round ? 'Otra vuelta' : 'Ahí va…') : null;
  }

  event(game: Game, e: GameEvent): void {
    const { ctx } = this, g = game as Bomba;
    if (e.t === 'pasa') { ctx.dolls[e.s].gesture('tira'); ctx.sound.throw(); }
    else if (e.t === 'agarra') { ctx.sound.squeak(g.air); ctx.dolls[e.s].hop = 0.6; }
    else if (e.t === 'revienta') {
      const [x, z] = this.spot(e.s);
      this.wet[e.s] = 2;
      this.drop = 0;
      ctx.sound.splash(); ctx.sound.pop();
      ctx.shake(0.5);
      ctx.burst(this.group, x, 2, z + 0.6, 90, 0x7fd0ff, 8, 1);
      ctx.label(this.group, x, 3.3, z, '¡Empapado!', 'mal');
      ctx.dolls[e.s].flash(0.6);
    }
  }
}
