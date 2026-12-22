import * as THREE from 'three';
import { CINCHADA, type Cinchada } from './cinchada.ts';
import type { Game, GameEvent } from './juego.ts';
import { Pregonero } from './pregonero.ts';
import { Stand, type Ctx } from './vista.ts';

export class CinchadaStand extends Stand {
  readonly cam = [0, 6.6, 14.2, 0, 2.1, -0.6] as const;
  private readonly preg: Pregonero;
  private readonly box = new THREE.Group();
  private readonly drum: THREE.Mesh;
  private readonly ring: THREE.Mesh;
  private rope!: THREE.Mesh;
  private hit = 0;
  /** El puesto de cada uno en la fila: 0 es el que está más cerca del barro. */
  private spot: number[] = [];

  constructor(ctx: Ctx) {
    super(ctx, 'set_cinchada');
    this.box.position.set(0, 1.1, -3.3);
    this.preg = new Pregonero(ctx.models, ctx.world);
    this.preg.group.position.z = -0.6;
    const man = new THREE.Group();
    man.add(this.preg.group);
    man.scale.setScalar(1.15);
    this.box.add(man);
    this.drum = this.mesh('bombo', ctx.world, this.box);
    this.drum.position.set(0, 1.0, 0.75);
    // El aro se cierra sobre el bombo y lo toca justo con el golpe: el compás también se ve.
    this.ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.12, 40), new THREE.MeshBasicMaterial({ color: 0xfff4e0, transparent: true, depthWrite: false }));
    this.ring.position.set(0, 1.0, 1.25);
    this.ring.visible = false;
    this.box.add(this.ring);
    this.group.add(this.box);
  }

  protected build(game: Game): void {
    const g = game as Cinchada, count = [0, 0];
    this.rope = this.mesh('soga');
    this.spot = g.side.map((v) => count[v < 0 ? 0 : 1]++);
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      d.baseY = 0.22;
      d.pose = 'tironea';
      d.mesh.rotation.y = -g.side[s] * (Math.PI / 2 - 0.4);
      d.mesh.position.set(g.side[s] * (4.4 + this.spot[s] * 1.45), 0, (this.spot[s] % 2 ? -0.28 : 0.28));
    }
  }

  update(game: Game, dt: number, time: number): void {
    const g = game as Cinchada;
    const fell = g.state === 'cayo', k = Math.min(1, dt * 10);
    const shift = g.rope * 0.95;
    this.rope.position.set(this.rope.position.x + (shift - this.rope.position.x) * k, 1.12 + Math.sin(time * 21) * 0.012, 0);
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s], lost = fell && g.rope * g.side[s] < 0;
      const goal = lost ? g.side[s] * (0.5 + this.spot[s] * 0.62) : g.side[s] * (4.4 + this.spot[s] * 1.45) + shift;
      d.mesh.position.x += (goal - d.mesh.position.x) * k;
      if (lost) { d.pose = 'tropieza'; d.mood = 'bronca'; continue; }
      if (fell) { d.pose = 'festeja'; d.mood = 'festejo'; continue; }
      if (d.pose !== 'tironea') d.pose = 'tironea';
      d.mood = g.since[s] < 0.4 ? (g.pull[s] > 0.6 ? 'festejo' : 'susto') : 'normal';
    }
    // Falta para el golpe: de 1 (recién sonó) a 0 (ahora).
    const left = Math.max(0, Math.min(1, (g.next - game.time) / g.every));
    this.ring.visible = !fell && !game.done;
    this.ring.scale.setScalar(0.98 + left * 1.25);
    (this.ring.material as THREE.MeshBasicMaterial).opacity = 1 - left * 0.75;
    this.hit = Math.max(0, this.hit - dt * 5);
    this.drum.scale.setScalar(1 + this.hit * 0.14);
    this.preg.lift[g.beat % 2] = 0.9 + left * 1.9;
    this.preg.lift[1 - (g.beat % 2)] = 0.9;
    this.preg.beat = 0.5;
    this.preg.update(dt, time);
  }

  sign(game: Game): string | null {
    const g = game as Cinchada;
    if (g.state === 'tensa') return g.rounds[0] + g.rounds[1] ? `${g.rounds[0]} a ${g.rounds[1]}` : 'Tensen la soga…';
    if (g.state === 'cayo') return g.rope < 0 ? '¡Ganó la izquierda!' : '¡Ganó la derecha!';
    return Math.abs(g.rope) > CINCHADA.WIN * 0.66 ? '¡Se cae!' : null;
  }

  event(game: Game, e: GameEvent): void {
    const { ctx } = this;
    if (e.t === 'bombo') { this.hit = 1; ctx.sound.drum((game as Cinchada).state === 'tira'); }
    else if (e.t === 'tiren') { ctx.sound.whistle(); ctx.label(this.group, 0, 5.2, -2, '¡Tiren!', 'oro'); }
    else if (e.t === 'tiron') {
      const d = ctx.dolls[e.s];
      d.act = 0;
      if (e.big) { ctx.burst(this.group, d.mesh.position.x, 0.4, d.mesh.position.z, 6, 0x9a6a3a, 3, 0.4); if (!ctx.quiet(e.s)) ctx.label(this.group, d.mesh.position.x, 2.7, 0, '¡Justo!', 'bien'); }
    } else if (e.t === 'cayo') {
      ctx.sound.mud();
      ctx.shake(0.4);
      ctx.burst(this.group, 0, 0.6, 0, 70, 0x7a4a2a, 8, 1);
      ctx.sound.cheer();
    }
  }

  idle(dt: number, time: number): void { if (!this.n) { this.preg.beat = 0.3; this.preg.lift[0] = this.preg.lift[1] = 0.9; this.preg.update(dt, time); } }
}
