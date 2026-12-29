/**
 * La plaza: la ruleta, los diez puestos en ronda, el podio, los focos, el papel picado y la cámara.
 * No sabe de reglas ni de red: la pared le dice qué está pasando y ella lo muestra.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Doll, Sparks, UNIFORMS, hexRgb, loadAssets, paintTeam, skyMaterial, worldMaterial, type Models } from './gfx.ts';
import { GAMES, MAX_PLAYERS, type GameId } from './protocol.ts';
import type { Stand, Tone } from './puestos/vista.ts';
import { makeStands, type Stands } from './puestos/vistas.ts';
import type { Sound } from './sound.ts';

const TAU = Math.PI * 2;
const FOV = 40;
/** Lo que dura el giro de la ruleta. La noche espera un poco más antes de abrir la apuesta. */
const WHEEL_TIME = 2.3;
/** A cuántos metros del centro están los puestos, y cuánto alrededor del activo queda bien iluminado. */
const RING = 36;
const CONFETTI = [0xf2b134, 0xd8303f, 0xfff4e0, 0x3b7fc4, 0x4fd97a, 0xff7eb6];
const WHEEL = ['#c8283c', '#fff4e0', '#3b7fc4', '#f2b134', '#c8283c', '#fff4e0', '#4fa35a', '#f2b134', '#3b7fc4', '#fff4e0'];
const BULB = [[1, 0.8, 0.45], [1, 0.42, 0.36], [0.5, 0.8, 1], [0.7, 1, 0.55]];
const SPIN = GAMES.length;

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; r: number; g: number; b: number; paper: boolean }
interface Float { el: HTMLDivElement; x: number; y: number; z: number; t: number; life: number; follow: THREE.Object3D | null }
/** Dónde mira la cámara y qué parte de la plaza queda iluminada. */
export type Scene = 'sala' | 'ruleta' | 'puesto' | 'podio';

/** Un lienzo pintado que se repinta cuando llega la letra de la casa. */
function painted(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  draw(g);
  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  const fonts = (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts;
  if (fonts) fonts.load('800 34px Archivo').then(() => { g.clearRect(0, 0, w, h); draw(g); tex.needsUpdate = true; }).catch(() => undefined);
  return tex;
}

function wheelFace(): THREE.Mesh {
  const tex = painted(640, 640, (g) => {
    GAMES.forEach((game, i) => {
      const a = -Math.PI / 2 + (i * TAU) / SPIN, fill = WHEEL[i % WHEEL.length], light = fill === '#fff4e0' || fill === '#f2b134';
      g.fillStyle = fill;
      g.beginPath(); g.moveTo(320, 320); g.arc(320, 320, 318, a - TAU / SPIN / 2, a + TAU / SPIN / 2); g.closePath(); g.fill();
      g.strokeStyle = '#2a1420'; g.lineWidth = 5; g.stroke();
      g.save();
      g.translate(320, 320); g.rotate(a);
      g.fillStyle = light ? '#2a1420' : '#fff4e0';
      g.font = '800 39px Archivo, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
      g.fillText(game.short, 300, 2);
      g.restore();
    });
    g.fillStyle = '#2a1420'; g.beginPath(); g.arc(320, 320, 62, 0, 7); g.fill();
    g.fillStyle = '#f2b134'; g.beginPath(); g.arc(320, 320, 50, 0, 7); g.fill();
  });
  return new THREE.Mesh(new THREE.CircleGeometry(3.12, 40), new THREE.MeshBasicMaterial({ map: tex }));
}

/** Los letreros de los diez puestos: una sola textura y una sola malla. */
function boards(place: (i: number) => THREE.Object3D): THREE.Mesh {
  const rows = GAMES.length, tex = painted(1024, rows * 100, (g) => {
    GAMES.forEach((game, i) => {
      const y = i * 100;
      g.fillStyle = '#c8283c'; g.fillRect(0, y, 1024, 100);
      g.strokeStyle = '#fff4e0'; g.lineWidth = 6; g.strokeRect(9, y + 9, 1006, 82);
      g.fillStyle = '#fff4e0'; g.font = '800 62px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(game.name.toUpperCase(), 512, y + 54, 940);
    });
  });
  const pos: number[] = [], uv: number[] = [], v = new THREE.Vector3(), W = 4.6, H = 0.45;
  GAMES.forEach((_, i) => {
    const from = place(i), v0 = 1 - (i + 1) / rows, v1 = 1 - i / rows;
    const corner = (x: number, y: number, u: number, t: number) => { v.set(x * W, SIGN_AT[GAMES[i].id][0] + y * H, SIGN_AT[GAMES[i].id][1]); from.localToWorld(v); pos.push(v.x, v.y, v.z); uv.push(u, t); };
    corner(-1, -1, 0, v0); corner(1, -1, 1, v0); corner(1, 1, 1, v1);
    corner(-1, -1, 0, v0); corner(1, 1, 1, v1); corner(-1, 1, 0, v1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex }));
  m.frustumCulled = false;
  return m;
}
/** Alto y profundidad del letrero en cada puesto. */
const SIGN_AT: Record<string, [number, number]> = {
  latas: [5.75, 0.5], cigarrillo: [4.1, -5.2], martillo: [7.9, -3.1], cinchada: [4.7, -4.6], chocadores: [4.2, -10.9],
  sapo: [5.4, -5.2], patos: [6.4, -5.4], bomba: [6.0, -7.6], sillas: [4.6, -8.2], sortija: [8.0, -6.5],
};

export class Plaza {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly dolls: Doll[] = [];
  readonly teams: THREE.ShaderMaterial[] = [];
  active: Stand | null = null;
  time = 0;
  shake = 0;
  private stands!: Stands;
  private list: Stand[] = [];
  private readonly ground = new THREE.Group();
  private readonly wheel = new THREE.Group();
  private wheelGroup = new THREE.Group();
  private readonly podium = new THREE.Group();
  /** La vuelta al mundo del fondo. */
  private readonly fair = new THREE.Group();
  private readonly ride = new THREE.Group();
  private readonly deco: Record<string, THREE.Mesh> = {};
  private readonly bulbs: number[] = [];
  private garland = 0;
  private lightsCount = 0;
  private readonly lights: Sparks;
  private readonly confetti = new Sparks(240, false);
  private readonly stars: number[] = [];
  private readonly bits: Bit[] = [];
  private readonly floats: Float[];
  private readonly sound: Sound;
  private readonly legacy: boolean;
  private readonly tmp = new THREE.Vector3();
  private readonly camPos = new THREE.Vector3(0, 14, 44);
  private readonly camAim = new THREE.Vector3(0, 3, 0);
  private readonly goalPos = new THREE.Vector3();
  private readonly goalAim = new THREE.Vector3();
  private readonly stage = new THREE.Vector4(0, 0, 16, 1);
  private home: THREE.Object3D | null = null;
  private dim = 1;
  private spin = { from: 0, to: 0, t: 9, notch: 0 };
  private podiumT = 0;
  private fireworks = false;
  /** Quién está en cada asiento: color y si lo juega un muñeco. */
  private who: (seat: number) => { color: number; bot: boolean };

  constructor(o: { layer: HTMLElement; sound: Sound; legacy: boolean; who: (seat: number) => { color: number; bot: boolean } }) {
    this.sound = o.sound;
    this.legacy = o.legacy;
    this.who = o.who;
    this.camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.5, 220);
    this.lights = new Sparks(o.legacy ? 480 : 760, true);
    this.scene.add(this.ground, this.lights.points, this.confetti.points);
    this.floats = Array.from({ length: 16 }, () => {
      const el = document.createElement('div');
      el.className = 'flota';
      el.style.display = 'none';
      o.layer.appendChild(el);
      return { el, x: 0, y: 0, z: 0, t: 9, life: 1, follow: null };
    });
  }

  async build(maxTex: number): Promise<void> {
    const m: Models = await loadAssets(maxTex, this.legacy), world = worldMaterial();
    const add = (name: string, parent: THREE.Object3D = this.ground) => { const mesh = new THREE.Mesh(m[name], world); mesh.frustumCulled = false; parent.add(mesh); return mesh; };
    const sky = new THREE.Mesh(m.cielo, skyMaterial());
    sky.frustumCulled = false;
    // Va último: donde ya hay algo dibujado, el cielo no gasta nada.
    sky.renderOrder = 5;
    this.scene.add(sky);
    for (let k = 0; k < 46; k++) {
      const a = Math.random() * TAU, h = 0.2 + Math.random() * 0.6, r = Math.sqrt(1 - h * h) * 130;
      this.stars.push(Math.cos(a) * r, h * 130, Math.sin(a) * r, 1.6 + Math.random() * 2.2);
    }
    const lit = new THREE.Mesh(m.ventanas, new THREE.MeshBasicMaterial({ color: 0xffc66a }));
    lit.frustumCulled = false;
    this.ground.add(lit);
    add('vuelta', this.ride);
    this.ride.position.y = 14.4;
    this.fair.position.set(25, 0, -56);
    this.fair.rotation.y = -0.35;
    this.fair.add(this.ride);
    this.ground.add(this.fair);
    for (const name of ['deco_banderines', 'deco_cartel', 'deco_globos', 'deco_faroles']) this.deco[name] = add(name);
    this.wheel.position.set(0, 4.1, -1.75);
    add('ruleta_aro', this.wheel);
    const face = wheelFace();
    face.position.z = 0.02;
    this.wheel.add(face);
    this.wheelGroup.add(this.wheel);
    this.ground.add(this.wheelGroup);
    this.around(this.podium, 45, 21);
    this.ground.add(this.podium);
    for (let i = 0; i < MAX_PLAYERS; i++) {
      this.teams.push(worldMaterial());
      const doll = new Doll(m);
      doll.mesh.visible = false;
      this.ground.add(doll.mesh);
      this.dolls.push(doll);
    }
    this.stands = makeStands({
      models: m, world, many: worldMaterial(), dolls: this.dolls, sound: this.sound,
      team: (seat) => this.teams[seat % MAX_PLAYERS],
      color: (seat) => this.who(seat).color,
      quiet: (seat) => this.who(seat).bot,
      label: (from, x, y, z, text, tone) => { this.tmp.set(x, y, z); from.localToWorld(this.tmp); this.label(this.tmp.x, this.tmp.y, this.tmp.z, text, tone); },
      burst: (from, x, y, z, n, hex, speed, life) => { this.tmp.set(x, y, z); from.localToWorld(this.tmp); this.burst(this.tmp.x, this.tmp.y, this.tmp.z, n, hex, speed, life); },
      shake: (v) => { this.shake = Math.max(this.shake, v); },
    });
    this.list = Object.values(this.stands);
    const bulb = (from: THREE.Object3D | null, x: number, y: number, z: number, tone: number) => { this.tmp.set(x, y, z); if (from) from.localToWorld(this.tmp); this.bulbs.push(this.tmp.x, this.tmp.y, this.tmp.z, tone); };
    GAMES.forEach((g, i) => {
      const { group } = this.stands[g.id];
      this.around(group, (i * 360) / GAMES.length, RING);
      this.ground.add(group);
      group.updateMatrixWorld(true);
      // Un marco de focos alrededor de cada letrero.
      const [y, z] = SIGN_AT[g.id];
      for (let k = 0; k < 9; k++) bulb(group, -4.6 + k * 1.15, y + 0.62, z + 0.1, k % 2);
    });
    for (const id of ['globo', 'reloj', 'tortazo', 'cuantos'] as GameId[]) this.ground.add(this.stands[id].group);
    this.ground.add(boards((i) => this.stands[GAMES[i].id].group));
    // Todo lo que no se mueve va en una sola malla: el suelo, el barrio, los decorados, el podio y los pies de las ruedas.
    this.ground.updateMatrixWorld(true);
    const still = [m.plaza.clone(), m.podio.clone().applyMatrix4(this.podium.matrixWorld), m.vuelta_pie.clone().applyMatrix4(this.fair.matrixWorld), m.ruleta_pie.clone().translate(0, 0, -2)];
    for (const s of this.list) { const set = s.takeSet(); if (set) still.push(set.clone().applyMatrix4(s.group.matrixWorld)); }
    const mesh = new THREE.Mesh(mergeGeometries(still), world);
    mesh.frustumCulled = false;
    this.ground.add(mesh);
    for (let k = 0; k < 7; k++) bulb(this.podium, -3.6 + k * 1.2, 5.6 - Math.sin((k / 6) * Math.PI) * 0.8, -1.5, k % 2);
    this.lightsCount = this.bulbs.length / 4;
    for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; bulb(null, Math.cos(a) * 3.45, 4.1 + Math.sin(a) * 3.45, -1.6, k % 2); }
    this.garland = this.bulbs.length / 4;
    for (let k = 0; k < 8; k++) {
      // El tramo de adelante no va: ahí está la cámara.
      if (k === 5) continue;
      const a0 = ((k + 0.5) * TAU) / 8, a1 = ((k + 1.5) * TAU) / 8;
      for (let j = 0; j <= 9; j++) {
        const t = j / 10;
        bulb(null, Math.cos(a0) * 15 * (1 - t) + Math.cos(a1) * 15 * t, 6.7 - Math.sin(t * Math.PI) * 1.2, -(Math.sin(a0) * 15 * (1 - t) + Math.sin(a1) * 15 * t), (j + k) % 4);
      }
      // Y una guirnalda de cada poste a la punta de la ruleta.
      if (k % 2 === 0) for (let j = 1; j <= 9; j++) { const t = j / 10; bulb(null, Math.cos(a0) * 15 * (1 - t), 6.7 + t * 1.6 - Math.sin(t * Math.PI) * 1.6, -Math.sin(a0) * 15 * (1 - t) - 2 * t, j % 4); }
    }
  }

  get ready(): boolean { return this.list.length > 0; }

  private around(group: THREE.Object3D, deg: number, r: number): void {
    const a = (deg * Math.PI) / 180;
    group.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    group.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
  }

  /** Viste la plaza según el capítulo de la historia. */
  dress(chapter: number): void {
    if (!this.ready) return;
    this.deco.deco_banderines.visible = chapter >= 2;
    this.deco.deco_cartel.visible = chapter >= 3;
    this.deco.deco_globos.visible = chapter >= 4;
    this.deco.deco_faroles.visible = chapter >= 6;
    this.stands.sortija.turning = chapter >= 5;
    this.fireworks = chapter >= 7;
    this.lightsOn = chapter >= 1;
  }
  private lightsOn = false;

  // --- Lo que vuela ---
  burst(x: number, y: number, z: number, n: number, hex: number, speed: number, life: number, paper = false): void {
    const [r, g, b] = hexRgb(hex), count = this.legacy ? Math.ceil(n * 0.6) : n, max = this.legacy ? 170 : 420;
    for (let i = 0; i < count && this.bits.length < max; i++) {
      const a = Math.random() * TAU, up = Math.random(), v = speed * (0.4 + Math.random() * 0.6);
      this.bits.push({ x, y, z, vx: Math.cos(a) * v * (1 - up * 0.5), vy: (paper ? 0.2 : 0.6 + up) * v, vz: Math.sin(a) * v * (1 - up * 0.5), life: life * (0.6 + Math.random() * 0.4), max: life, r, g, b, paper });
    }
  }

  label(x: number, y: number, z: number, text: string, tone: Tone | 'nombre', life = 1.2, follow: THREE.Object3D | null = null): void {
    let f = this.floats.find((p) => p.t >= p.life);
    if (!f) f = this.floats.reduce((a, b) => (a.t > b.t ? a : b));
    f.x = x; f.y = y; f.z = z; f.t = 0; f.life = life; f.follow = follow;
    f.el.className = `flota ${tone}`;
    f.el.textContent = text;
    f.el.style.display = 'block';
  }

  /** El nombre de cada uno sobre su muñeco, un ratito. */
  names(list: string[]): void { list.forEach((name, i) => this.label(0, 0, 0, name, 'nombre', 4.5, this.dolls[i].mesh)); }

  // --- La ruleta ---
  spinTo(game: GameId): void {
    const i = GAMES.findIndex((g) => g.id === game), from = this.wheel.rotation.z % TAU;
    let to = (i * TAU) / SPIN + TAU * 3;
    if (to - from < TAU * 2.6) to += TAU;
    this.spin = { from, to, t: 0, notch: this.spin.notch };
  }

  private turnWheel(dt: number, idle: boolean): void {
    const w = this.spin;
    if (w.t < WHEEL_TIME) {
      w.t += dt;
      const k = Math.min(1, w.t / WHEEL_TIME);
      this.wheel.rotation.z = w.from + (w.to - w.from) * (1 - (1 - k) ** 3);
      const notch = Math.floor((this.wheel.rotation.z / TAU) * SPIN * 2);
      if (notch !== w.notch) { w.notch = notch; this.sound.clack(); }
      if (k >= 1) { this.sound.land(); this.burst(0, 7.6, -1.4, 26, 0xffd58a, 5, 0.8); this.shake = 0.2; }
    } else if (idle) this.wheel.rotation.z += dt * 0.25;
  }

  // --- Los muñecos ---
  /** Entra a un puesto: los muñecos pasan a ser suyos. */
  open(game: GameId, sim: Parameters<Stand['enter']>[0], colors: number[]): void {
    if (this.active) this.active.clear();
    this.active = this.stands[game];
    colors.forEach((c, i) => paintTeam(this.teams[i], c));
    this.active.enter(sim);
    this.home = null;
  }

  leave(): void {
    if (this.active) this.active.clear();
    this.active = null;
    for (const d of this.dolls) {
      this.ground.add(d.mesh);
      d.mesh.scale.setScalar(1);
      d.mesh.rotation.set(0, 0, 0);
      d.baseY = 0;
      d.pose = 'quieto';
      d.mood = 'normal';
    }
    this.home = null;
  }

  private gather(to: THREE.Object3D, n: number, at: (i: number) => [number, number, number, number], snap: boolean, dt: number): void {
    for (let i = 0; i < n; i++) {
      const d = this.dolls[i];
      if (d.mesh.parent !== to) { to.add(d.mesh); snap = true; }
      const [x, y, z, rot] = at(i);
      const k = snap || this.home !== to ? 1 : Math.min(1, dt * 5);
      const moving = Math.hypot(x - d.mesh.position.x, z - d.mesh.position.z) > 0.15;
      d.mesh.position.x += (x - d.mesh.position.x) * k;
      d.mesh.position.z += (z - d.mesh.position.z) * k;
      d.baseY = y;
      d.mesh.rotation.y += (rot - d.mesh.rotation.y) * Math.min(1, dt * 8 + (k === 1 ? 1 : 0));
      if (moving && d.pose === 'quieto') d.pose = 'camina';
      else if (!moving && d.pose === 'camina') d.pose = 'quieto';
    }
    this.home = to;
  }

  // --- La cámara ---
  private aim(from: THREE.Object3D | null, v: readonly number[], radius: number): void {
    this.goalPos.set(v[0], v[1], v[2]);
    this.goalAim.set(v[3], v[4], v[5]);
    // En una pantalla más angosta la cámara se aleja para que entre lo mismo.
    this.goalPos.sub(this.goalAim).multiplyScalar(Math.max(1, 1.7 / this.camera.aspect)).add(this.goalAim);
    if (from) { from.localToWorld(this.goalPos); from.localToWorld(this.goalAim); from.getWorldPosition(this.tmp); } else this.tmp.set(0, 0, 0);
    this.stage.set(this.tmp.x, this.tmp.z, radius, 1);
  }

  /** Acomoda a todos y apunta la cámara según lo que pasa. [order] es la tabla de la noche, para el podio. */
  stageFor(scene: Scene, n: number, dt: number, o: { bots?: boolean[]; order?: number[]; dim?: boolean } = {}): void {
    this.dim = o.dim ? 0.62 : 1;
    this.wheelGroup.visible = true;
    if (scene === 'sala') {
      this.podiumT = 0;
      const wide = Math.min(1.9, 13 / Math.max(1, n));
      this.gather(this.ground, n, (i) => [(i - (n - 1) / 2) * wide, 0, 4.6 + Math.abs(i - (n - 1) / 2) * 0.22, 0], false, dt);
      this.aim(null, [0, 4.6, 17.6, 0, 3.5, 0], 17);
      for (let i = 0; i < n; i++) { const bot = !!(o.bots && o.bots[i]); if (bot && this.dolls[i].pose === 'quieto') this.dolls[i].pose = 'baila'; else if (!bot && this.dolls[i].pose === 'baila') this.dolls[i].pose = 'quieto'; }
    } else if (scene === 'ruleta') {
      this.podiumT = 0;
      // A los costados de la ruleta, mirando un poco hacia ella.
      this.gather(this.ground, n, (i) => { const side = i % 2 ? 1 : -1, k = i >> 1; return [side * (4.6 + k * 1.75), 0, 1.6 + k * 0.5, -side * 0.35]; }, false, dt);
      for (let i = 0; i < n; i++) if (this.dolls[i].pose !== 'camina') this.dolls[i].pose = 'quieto';
      this.aim(null, [0, 4.9, 15.2, 0, 3.7, -1.5], 17);
    } else if (scene === 'puesto' && this.active) {
      const plaza = this.active.group.position.lengthSq() < 1;
      this.aim(this.active.group, this.active.cam, plaza ? 17 : 13);
    } else if (scene === 'podio') {
      this.podiumT += dt;
      const order = o.order || [];
      this.gather(this.podium, n, (i) => {
        const place = order.indexOf(i);
        if (place === 0) return [0, 1.6, 0, 0];
        if (place === 1) return [-1.9, 1.1, 0, 0.15];
        if (place === 2) return [1.9, 0.8, 0, -0.15];
        const k = place - 3, side = k % 2 ? 1 : -1;
        return [side * (3.9 + (k >> 1) * 1.5), 0, 0.9, -side * 0.3];
      }, this.podiumT < 0.2, dt);
      order.forEach((i, place) => {
        const d = this.dolls[i], last = place === n - 1 && n > 3;
        d.pose = place === 0 ? 'festeja' : place < 3 ? 'baila' : last ? 'triste' : 'quieto';
        d.mood = place < 3 ? 'festejo' : last ? 'bronca' : 'normal';
      });
      this.aim(this.podium, [0, 4.2, 12, 0, 2.5, 0], 12);
      this.podium.getWorldPosition(this.tmp);
      const { x, z } = this.tmp;
      if (Math.random() < dt * 14) this.burst(x + (Math.random() - 0.5) * 9, 8.5, z + (Math.random() - 0.5) * 3, 3, CONFETTI[(Math.random() * 6) | 0], 2.2, 3.4, true);
      if (this.fireworks && Math.random() < dt * 0.9) {
        this.burst(x * 1.4 + (Math.random() - 0.5) * 26, 13 + Math.random() * 6, z * 1.4 + Math.random() * 8, 44, CONFETTI[(Math.random() * 6) | 0], 9, 1.5);
        this.sound.firework();
      }
    }
  }

  /** Sin viaje: la cámara ya está donde tiene que estar. */
  snap(): void { this.camPos.copy(this.goalPos); this.camAim.copy(this.goalAim); UNIFORMS.uStage.value.copy(this.stage); }

  /** Un cuadro: mueve lo que queda y deja todo listo para dibujar. */
  update(dt: number, n: number, idleWheel: boolean, height: number): void {
    this.time += dt;
    const time = this.time;
    UNIFORMS.uTime.value = time;
    for (let i = 0; i < n; i++) this.dolls[i].update(dt, time);
    if (this.active) this.active.idle(dt, time);
    else for (const s of this.list) s.idle(dt, time);
    UNIFORMS.uDim.value += (this.dim - UNIFORMS.uDim.value) * Math.min(1, dt * 6);
    this.turnWheel(dt, idleWheel);

    // Viaja suave de un lugar al otro, con un poco de temblor cuando algo pega.
    const k = 1 - Math.exp(-dt * 3.1);
    this.camPos.lerp(this.goalPos, k);
    this.camAim.lerp(this.goalAim, 1 - Math.exp(-dt * 3.9));
    UNIFORMS.uStage.value.lerp(this.stage, k);
    this.shake = Math.max(0, this.shake - dt * 1.6);
    this.camera.position.copy(this.camPos);
    this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.5;
    this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.5 + Math.sin(time * 0.6) * 0.06;
    this.camera.lookAt(this.camAim);

    this.hide();
    const { lights, confetti, bulbs, stars } = this, px = height / (2 * Math.tan((FOV * Math.PI) / 360));
    lights.begin();
    confetti.begin();
    for (let i = 0; i < stars.length; i += 4) lights.add(stars[i], stars[i + 1], stars[i + 2], 0.9, 0.85, 1, stars[i + 3], 0.55 + 0.4 * Math.sin(time * 1.5 + i));
    const count = this.lightsOn ? bulbs.length / 4 : this.garland;
    for (let i = 0; i < count; i++) {
      if (!this.wheelGroup.visible && i >= this.lightsCount && i < this.garland) continue;
      const c = BULB[bulbs[i * 4 + 3]], tw = 0.78 + 0.22 * Math.sin(time * 3 + i * 1.7);
      lights.add(bulbs[i * 4], bulbs[i * 4 + 1], bulbs[i * 4 + 2], c[0] * tw, c[1] * tw, c[2] * tw, 0.9, 0.99);
    }
    this.ride.rotation.z = time * 0.12;
    if (this.fair.visible) for (let i = 0; i < 20; i++) {
      const a = time * 0.12 + (i * TAU) / 20, c = BULB[(i + ((time * 2) | 0)) % 4], x = Math.cos(a) * 12;
      // Está girada igual que el grupo: seno y coseno de -0,35.
      lights.add(25 + x * 0.939, 14.4 + Math.sin(a) * 12, -56 + x * 0.343, c[0], c[1], c[2], 1.7, 0.99);
    }
    const bits = this.bits;
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life -= dt;
      if (b.life <= 0) { bits[i] = bits[bits.length - 1]; bits.pop(); continue; }
      if (b.paper) { b.vy = Math.max(-1.6, b.vy - 3 * dt); b.vx += Math.sin(time * 5 + i) * dt * 2; } else b.vy -= 9 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const a = Math.min(0.99, b.life / b.max + 0.1);
      if (b.paper) confetti.add(b.x, b.y, b.z, b.r, b.g, b.b, 0.28, 0.99);
      else lights.add(b.x, b.y, b.z, b.r * a, b.g * a, b.b * a, 0.42, 0.99);
    }
    lights.end(px);
    confetti.end(px);
  }

  private readonly view = new THREE.Frustum();
  private readonly viewM = new THREE.Matrix4();
  private readonly ball = new THREE.Sphere(new THREE.Vector3(), 11);
  /** Los puestos que la cámara no ve no se dibujan. */
  private hide(): void {
    this.camera.updateMatrixWorld();
    this.view.setFromProjectionMatrix(this.viewM.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    for (const s of this.list) {
      this.ball.center.copy(s.group.position);
      this.ball.center.y += 3;
      s.group.visible = s === this.active || this.view.intersectsSphere(this.ball);
    }
  }

  /** Los textos que flotan siguen a su lugar en el mundo. [h] es el alto de la pantalla en sus unidades de 1280 de ancho. */
  overlay(dt: number, h: number): void {
    for (const f of this.floats) {
      if (f.t >= f.life) { if (f.el.style.display !== 'none') f.el.style.display = 'none'; continue; }
      f.t += dt;
      const t = this.tmp;
      if (f.follow) { f.follow.getWorldPosition(t); t.y += 2.5; } else t.set(f.x, f.y + f.t * 1.1, f.z);
      t.project(this.camera);
      const pop = Math.min(1, f.t * 8);
      f.el.style.transform = `translate(${(((t.x + 1) / 2) * 1280).toFixed(1)}px,${(((1 - t.y) / 2) * h).toFixed(1)}px) scale(${(0.5 + pop * 0.5).toFixed(2)})`;
      f.el.style.opacity = String(Math.min(1, (f.life - f.t) * 4));
    }
  }
}
