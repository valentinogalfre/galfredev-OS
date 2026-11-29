/**
 * Cómo se ve cada puesto. La partida la lleva `games.ts`; acá solo se dibuja lo que pasa:
 * dónde está cada cosa, qué gesto hace cada muñeco y qué suena.
 */
import * as THREE from 'three';
import { CHOQUE, LATAS, PATOS, type Chocadores, type Game, type GameEvent, type Latas, type Martillo, type Patos, type Sillas, type Sortija } from './games.ts';
import { worldMaterial, type Doll, type Models } from './gfx.ts';
import type { GameId } from './protocol.ts';
import type { Sound } from './sound.ts';

export type Tone = 'bien' | 'mal' | 'oro' | 'liso';

export interface Ctx {
  models: Models;
  world: THREE.ShaderMaterial;
  /** El material pintado del color de ese asiento. */
  team(seat: number): THREE.ShaderMaterial;
  color(seat: number): number;
  dolls: Doll[];
  sound: Sound;
  /** Un texto que sube y se va, en un lugar del puesto. */
  label(from: THREE.Object3D, x: number, y: number, z: number, text: string, tone: Tone): void;
  burst(from: THREE.Object3D, x: number, y: number, z: number, n: number, hex: number, speed: number, life: number): void;
  shake(v: number): void;
}

const TAU = Math.PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export abstract class Stand {
  readonly group = new THREE.Group();
  /** Desde dónde mira la cámara y a dónde, en las coordenadas del puesto. */
  abstract readonly cam: readonly [number, number, number, number, number, number];
  protected readonly ctx: Ctx;
  protected n = 0;
  /** Lo que se arma para una partida y se tira al terminar. */
  protected readonly temp = new THREE.Group();

  constructor(ctx: Ctx, set: string) {
    this.ctx = ctx;
    this.group.add(this.mesh(set));
    this.group.add(this.temp);
  }

  protected mesh(name: string, material: THREE.Material = this.ctx.world, parent: THREE.Object3D = this.temp): THREE.Mesh {
    const m = new THREE.Mesh(this.ctx.models[name], material);
    m.frustumCulled = false;
    if (parent !== this.temp || name.indexOf('set_') !== 0) parent.add(m);
    return m;
  }

  /** Arranca una partida: trae a los muñecos y arma lo que haga falta. */
  enter(game: Game): void {
    this.clear();
    this.n = game.n;
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      this.temp.add(d.mesh);
      d.mesh.scale.setScalar(1);
      d.mesh.visible = true;
      d.baseY = 0;
      d.pose = 'quieto';
      d.mood = 'normal';
    }
    this.build(game);
  }

  clear(): void {
    for (const child of this.temp.children.slice()) this.temp.remove(child);
  }

  protected abstract build(game: Game): void;
  abstract update(game: Game, dt: number, time: number): void;
  abstract event(game: Game, e: GameEvent): void;
  /** Lo que se mueve aunque no se esté jugando. */
  idle(_dt: number, _time: number): void { /* la mayoría se queda quieta */ }
}

// --- Tiro a las latas ---
const canY = (y: number) => 1.52 + (y - 0.5) * 0.62;

class LatasStand extends Stand {
  readonly cam = [0, 5.3, 12.6, 0, 2.2, -1.7] as const;
  private cans: { mesh: THREE.Mesh; fall: number; vx: number; spin: number; pop: number }[] = [];
  private aims: THREE.Mesh[] = [];
  private balls: { mesh: THREE.Mesh; t: number; x0: number; x1: number; y1: number }[] = [];

  constructor(ctx: Ctx) { super(ctx, 'set_latas'); }

  protected build(game: Game): void {
    const g = game as Latas;
    this.cans = g.cans.map((c) => {
      const mesh = this.mesh(c.gold ? 'lata_oro' : 'lata');
      mesh.position.set(c.x, canY(c.y), -1.7);
      return { mesh, fall: -1, vx: 0, spin: 0, pop: 0 };
    });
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
        v.mesh.visible = true;
        v.mesh.position.set(c.x, canY(c.y), -1.7);
        v.mesh.rotation.set(0, 0, 0);
        v.mesh.scale.setScalar(1 - v.pop * 2);
      } else {
        if (v.fall < 0) { v.fall = 0; v.vx = (Math.random() - 0.5) * 4; v.spin = (Math.random() - 0.5) * 16; }
        v.fall += dt;
        v.mesh.position.x += v.vx * dt;
        v.mesh.position.z -= 2.6 * dt;
        v.mesh.position.y = canY(c.y) + 3.2 * v.fall - 12 * v.fall * v.fall;
        v.mesh.rotation.x -= 9 * dt;
        v.mesh.rotation.z += v.spin * dt;
        v.mesh.visible = v.mesh.position.y > 0.1 && v.fall < 0.9;
      }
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
      ctx.label(this.group, e.x || 0, canY(e.y || 0) + 0.9, -1.4, e.big ? '+3' : '+1', e.big ? 'oro' : 'bien');
      if (e.big) { ctx.shake(0.25); ctx.dolls[e.s].mood = 'festejo'; ctx.dolls[e.s].hop = 1; ctx.dolls[e.s].act = 0; }
    } else if (e.t === 'errado') {
      ctx.sound.miss();
      ctx.burst(this.group, e.x || 0, canY(e.y || 0) + 0.3, -1.75, 3, 0x8a5a34, 2, 0.25);
    } else if (e.t === 'pila') ctx.sound.sit();
  }
}

/** De tres cuartos hacia el puesto: se ve la cara sin dejar de mirar adonde juega. */
const PERFIL = Math.PI * 0.72;

// --- El martillo ---
class MartilloStand extends Stand {
  readonly cam = [0, 5.4, 15.5, 0, 3.6, 0] as const;
  private pucks: THREE.Mesh[] = [];
  private marks: THREE.Mesh[] = [];
  private shown: number[] = [];
  private x(s: number): number { return (s - (this.n - 1) / 2) * Math.min(2.2, 15 / this.n); }

  constructor(ctx: Ctx) { super(ctx, 'set_martillo'); }

  protected build(): void {
    this.pucks = [];
    this.marks = [];
    this.shown = [];
    for (let s = 0; s < this.n; s++) {
      const tower = this.mesh('torre', this.ctx.team(s));
      tower.position.set(this.x(s), 0.2, -0.6);
      const puck = this.mesh('pesa');
      this.pucks.push(puck);
      const mark = this.mesh('mira', this.ctx.team(s));
      mark.rotation.x = Math.PI / 2;
      mark.scale.set(1.5, 1, 0.5);
      this.marks.push(mark);
      this.shown.push(0);
      const d = this.ctx.dolls[s];
      d.mesh.position.set(this.x(s) + 0.2, 0.2, 1.2);
      d.mesh.rotation.y = PERFIL;
    }
  }

  private h(v: number): number { return 0.9 + v * 5.2; }

  update(game: Game, dt: number): void {
    const g = game as Martillo;
    for (let s = 0; s < this.n; s++) {
      const target = g.wait[s] > 0 || g.planted[s] ? g.last[s] : g.needle(s);
      this.shown[s] += (Math.max(0, target) - this.shown[s]) * Math.min(1, dt * (g.wait[s] > 0 ? 9 : 30));
      this.pucks[s].position.set(this.x(s), this.h(this.shown[s]), -0.45);
      this.marks[s].position.set(this.x(s), this.h(g.bellFrom(s)), -0.4);
      this.marks[s].visible = !g.planted[s];
      const d = this.ctx.dolls[s];
      // Después de cada golpe se da vuelta a mostrar cómo le fue.
      const front = g.planted[s] || (g.wait[s] > 0 && d.act > 0.45);
      d.mesh.rotation.y += ((front ? 0 : PERFIL) - d.mesh.rotation.y) * Math.min(1, dt * 8);
      if (front) {
        d.pose = g.last[s] >= 0.8 ? 'festeja' : g.last[s] < 0.45 ? 'triste' : 'quieto';
        d.mood = g.last[s] >= 0.8 ? 'festejo' : g.last[s] < 0.45 ? 'bronca' : 'normal';
      } else if (d.pose !== 'golpea' || d.act > 0.6) { d.pose = 'quieto'; d.mood = 'normal'; }
    }
  }

  event(_game: Game, e: GameEvent): void {
    const { ctx } = this;
    if (e.t === 'golpe') {
      const v = e.n || 0;
      ctx.dolls[e.s].gesture('golpea');
      ctx.sound.thud(v);
      ctx.shake(0.15 + v * 0.3);
      ctx.burst(this.group, this.x(e.s), 0.6, 0, 8, 0xd8c8a8, 3, 0.4);
      ctx.label(this.group, this.x(e.s), this.h(v) + 0.5, 0, String(Math.round(v * 100) + (e.big ? 15 : 0)), e.big ? 'oro' : v < 0.45 ? 'mal' : 'bien');
      if (e.big) { ctx.sound.bell(); ctx.burst(this.group, this.x(e.s), 6.7, -0.4, 30, 0xffd24a, 7, 0.9); }
    }
  }
}

// --- Autitos chocadores ---
class ChocadoresStand extends Stand {
  readonly cam = [0, 19, 16, 0, 0, 1] as const;
  private cars: THREE.Mesh[] = [];
  private rings: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; outer: number }[] = [];
  private gone: number[] = [];

  constructor(ctx: Ctx) { super(ctx, 'set_chocadores'); }

  protected build(): void {
    this.mesh('pista_0');
    this.rings = [1, 2, 3].map((k) => {
      const mat = worldMaterial();
      return { mesh: this.mesh(`pista_${k}`, mat), mat, outer: CHOQUE.R[3 - k] };
    });
    this.cars = [];
    this.gone = [];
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
    for (let s = 0; s < this.n; s++) {
      const c = g.cars[s];
      const car = this.cars[s];
      const d = this.ctx.dolls[s];
      if (!g.alive[s]) {
        this.gone[s] += dt;
        const t = this.gone[s];
        car.position.set(c.x + c.vx * 0.05 * t, 0.3 - 9 * t * t, c.y + c.vy * 0.05 * t);
        car.rotation.x += dt * 5;
        car.visible = t < 1.2;
        d.mood = 'susto';
        continue;
      }
      car.position.set(c.x, 0.3 + (c.ram > 0 ? 0.08 : 0), c.y);
      car.rotation.set(0, Math.PI / 2 - c.ang, 0);
      d.mood = c.lock > 0 ? 'bronca' : c.ram > 0 ? 'festejo' : 'normal';
      if (c.ram > 0 && Math.random() < 0.5) this.ctx.burst(this.group, c.x, 0.5, c.y, 1, this.ctx.color(s), 1.5, 0.3);
    }
  }

  event(_game: Game, e: GameEvent): void {
    const { ctx } = this;
    if (e.t === 'choque') {
      ctx.sound.bump(!!e.big);
      ctx.burst(this.group, e.x || 0, 0.9, e.y || 0, e.big ? 16 : 6, 0xffe2a0, e.big ? 7 : 4, 0.35);
      if (e.big) ctx.shake(0.3);
    } else if (e.t === 'embiste') ctx.sound.ram();
    else if (e.t === 'cae') {
      ctx.sound.fall();
      ctx.shake(0.35);
      ctx.label(this.group, e.x || 0, 2, e.y || 0, '¡AFUERA!', 'mal');
    } else if (e.t === 'achica') { ctx.sound.crack(); ctx.shake(0.5); }
  }
}

// --- Pesca de patos ---
const POND = 3.7;

class PatosStand extends Stand {
  readonly cam = [0, 15.5, 15.5, 0, 0.6, 1.2] as const;
  private ducks: THREE.Mesh[] = [];
  private rods: THREE.Mesh[] = [];
  private hooks: THREE.Mesh[] = [];
  private readonly up = new THREE.Vector3(0, 1, 0);
  private readonly dir = new THREE.Vector3();

  constructor(ctx: Ctx) { super(ctx, 'set_patos'); }

  protected build(game: Game): void {
    const g = game as Patos;
    this.ducks = g.ducks.map((d) => { const m = this.mesh(d.val >= 5 ? 'pato_oro' : d.val < 0 ? 'pato_negro' : 'pato'); m.scale.setScalar(d.val >= 5 ? 1.7 : 1.45); return m; });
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
      const m = this.ducks[i];
      let y = 0.56 + Math.sin(time * 2.4 + i * 1.7) * 0.05;
      if (d.state === 'arriba') y = 0.56 + Math.min(1, (PATOS.SHOW - d.t) * 5) * 2.2;
      else if (d.state === 'viaja') y = 0.56 - Math.sin(clamp01(1 - d.t / PATOS.TRAVEL) * Math.PI) * 0.75;
      m.position.set(Math.cos(a) * POND, y, Math.sin(a) * POND);
      m.rotation.y = -a + (d.state === 'arriba' ? time * 9 : 0);
      m.rotation.z = Math.sin(time * 2 + i) * 0.08;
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
      ctx.label(this.group, x, 3.4, z, n > 0 ? `+${n}` : String(n), e.big ? 'oro' : n > 0 ? 'bien' : n < 0 ? 'mal' : 'liso');
      d.mood = n >= 5 ? 'festejo' : n < 0 ? 'bronca' : 'normal';
      if (n >= 5) d.hop = 1;
      if (e.big) ctx.burst(this.group, x, 2.8, z, 20, 0xffd24a, 6, 0.7);
    } else d.mood = 'susto';
  }
}

// --- Sillas musicales ---
class SillasStand extends Stand {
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
    if (playing !== this.wasMusic) { this.ctx.sound.music(playing ? 0.9 : 0, g.round >= 2); this.wasMusic = playing; }
    this.chairs.forEach((m, i) => {
      const c = g.chairs[i];
      m.visible = !!c;
      if (!c) return;
      m.position.set(Math.cos(c.a) * 3.5, 0.2, Math.sin(c.a) * 3.5);
      m.rotation.y = Math.atan2(Math.cos(c.a), Math.sin(c.a));
    });
    let out = 0;
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      const a = g.at[s];
      if (!g.alive[s]) {
        const k = out++;
        const tx = -7.2 + k * 1.5;
        d.mesh.position.x += (tx - d.mesh.position.x) * Math.min(1, dt * 4);
        d.mesh.position.z += (7.4 - d.mesh.position.z) * Math.min(1, dt * 4);
        d.mesh.rotation.y = 0;
        d.baseY = 0.2;
        d.pose = 'triste';
        d.mood = 'bronca';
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
    } else if (e.t === 'para') ctx.shake(0.12);
  }
}

// --- La sortija ---
const RIDE = 4.9;

class SortijaStand extends Stand {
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

export function makeStands(ctx: Ctx): Record<GameId, Stand> {
  return {
    latas: new LatasStand(ctx), martillo: new MartilloStand(ctx), chocadores: new ChocadoresStand(ctx),
    patos: new PatosStand(ctx), sillas: new SillasStand(ctx), sortija: new SortijaStand(ctx),
  };
}
export type { SortijaStand };
