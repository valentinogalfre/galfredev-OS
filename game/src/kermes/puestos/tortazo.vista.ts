import * as THREE from 'three';
import type { Game, GameEvent } from './juego.ts';
import { Pregonero } from './pregonero.ts';
import { TORTAZO, type Tortazo } from './tortazo.ts';
import { PERFIL, Stand, enFila, type Ctx } from './vista.ts';

export class TortazoStand extends Stand {
  readonly cam = [0, 6.6, 18.6, 0, 2.1, 0.6] as const;
  private readonly preg: Pregonero;
  private readonly box = new THREE.Group();
  private readonly held: THREE.Mesh;
  private pies: THREE.Mesh[] = [];

  constructor(ctx: Ctx) {
    super(ctx);
    this.preg = new Pregonero(ctx.models, ctx.world);
    this.box.add(this.preg.group);
    this.box.position.set(0, 0.6, -0.2);
    this.box.scale.setScalar(1.5);
    this.held = this.mesh('torta', ctx.world, this.box);
    this.box.visible = false;
    this.group.add(this.box);
  }

  protected build(): void {
    this.box.visible = true;
    this.pies = [];
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      d.mesh.position.set(enFila(s, this.n), 0, 5.4);
      d.mesh.rotation.y = PERFIL;
      const p = this.mesh('torta');
      p.visible = false;
      this.pies.push(p);
    }
  }

  update(game: Game, dt: number, time: number): void {
    const g = game as Tortazo, throwing = g.state === 'tira', fake = g.state === 'amaga';
    // El amague levanta el brazo igual que el tiro, pero la torta no sale.
    const wind = g.state === 'espera' ? 1.5 + Math.sin(time * 3) * 0.12 : fake ? 1.5 + Math.sin(Math.min(1, g.t / 0.5) * Math.PI) * 1.5 : throwing ? Math.max(0.4, 2.9 - g.t * 9) : 0.4;
    this.preg.lift[1] = wind;
    this.preg.lift[0] = 0.5;
    this.preg.look = this.preg.turn = Math.sin(time * 1.3) * 0.25;
    this.preg.update(dt, time);
    this.held.visible = !throwing && g.state !== 'mira';
    this.held.position.set(0.56, 1.36 - Math.cos(wind) * 0.86, Math.sin(wind) * 0.86);
    this.held.rotation.x = wind * 0.5;
    const fly = throwing ? Math.min(1, g.t / TORTAZO.WINDOW) : 0;
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s], x = d.mesh.position.x, p = this.pies[s], hit = g.duck[s] === 3;
      p.visible = throwing;
      const k = fly * fly * 0.4 + fly * 0.6;
      p.position.set(1.1 + (x - 1.1) * k, 3.6 + (1.7 - 3.6) * k + Math.sin(k * Math.PI) * 1.3, 0.9 + (4.9 - 0.9) * k);
      p.rotation.x = 1.2 + fly * 0.5;
      p.scale.setScalar(1.15);
      d.pose = g.duck[s] === 1 || g.duck[s] === 2 ? 'agachado' : hit ? 'triste' : 'quieto';
      d.mood = hit ? 'bronca' : g.duck[s] === 1 ? 'festejo' : g.duck[s] === 2 ? 'susto' : throwing ? 'susto' : 'normal';
      const turn = g.state === 'mira' ? 0 : PERFIL;
      d.mesh.rotation.y += (turn - d.mesh.rotation.y) * Math.min(1, dt * 9);
    }
  }

  sign(game: Game): string | null { return (game as Tortazo).state === 'tira' ? '¡Ahí va!' : null; }

  event(_game: Game, e: GameEvent): void {
    const { ctx } = this;
    if (e.t === 'tira') { ctx.sound.whoosh(); ctx.sound.throw(); }
    else if (e.t === 'amaga') ctx.sound.feint();
    else {
      const x = ctx.dolls[e.s].mesh.position.x;
      if (e.t === 'agacha') { if (e.big) ctx.label(this.group, x, 2.8, 5, '¡Primero!', 'oro'); }
      else if (e.t === 'pica') ctx.label(this.group, x, 2.8, 5, 'Era amague', 'mal');
      else if (e.t === 'torta') { ctx.sound.splat(); ctx.shake(0.3); ctx.burst(this.group, x, 1.8, 5, 26, 0xfff4e0, 5, 0.7); ctx.dolls[e.s].flash(0.5); }
    }
  }

  clear(): void { super.clear(); this.box.visible = false; }
}
