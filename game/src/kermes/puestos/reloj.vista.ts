import * as THREE from 'three';
import type { Game, GameEvent } from './juego.ts';
import { RELOJ, type Reloj } from './reloj.ts';
import { Stand, enFila, type Ctx } from './vista.ts';

/** El cuadrante: diez números y el siete marcado. */
function dial(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 384;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#fff4e0'; g.fillRect(0, 0, 384, 384);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let k = 1; k <= 10; k++) {
    const a = (k / 10) * Math.PI * 2 - Math.PI / 2, x = 192 + Math.cos(a) * 146, y = 192 + Math.sin(a) * 146, goal = k === RELOJ.GOAL;
    if (goal) { g.fillStyle = '#c8283c'; g.beginPath(); g.arc(x, y, 38, 0, 7); g.fill(); }
    g.fillStyle = goal ? '#fff4e0' : '#2a1420';
    g.font = `800 ${goal ? 56 : 42}px Archivo, sans-serif`;
    g.fillText(String(k), x, y + 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** El reloj de la plaza: tapa la ruleta y después se tapa él. */
export class RelojStand extends Stand {
  readonly cam = [0, 5.4, 17.6, 0, 3.1, -0.6] as const;
  private readonly clock = new THREE.Group();
  private readonly hand = new THREE.Group();
  private readonly lid: THREE.Mesh;
  private readonly marks: THREE.Mesh[] = [];

  constructor(ctx: Ctx) {
    super(ctx);
    const flat = (g: THREE.BufferGeometry, color: number, z: number, parent: THREE.Object3D = this.clock) => {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color }));
      m.position.z = z;
      parent.add(m);
      return m;
    };
    flat(new THREE.CircleGeometry(3.5, 40), 0xc8283c, 0);
    const face = new THREE.Mesh(new THREE.CircleGeometry(3.1, 40), new THREE.MeshBasicMaterial({ map: dial() }));
    face.position.z = 0.02;
    this.clock.add(face);
    const needle = flat(new THREE.PlaneGeometry(0.2, 2.5), 0x2a2030, 0.06, this.hand);
    needle.position.y = 1.05;
    flat(new THREE.CircleGeometry(0.28, 16), 0xf2b134, 0.08, this.hand);
    this.clock.add(this.hand);
    // La tapa es una sombrilla de feria, vista de arriba.
    const lid = new THREE.CircleGeometry(3.14, 32).toNonIndexed(), tint: number[] = [];
    for (let i = 0; i < 32; i++) { const c = new THREE.Color((i >> 1) % 2 ? 0xfff4e0 : 0xc8283c); for (let v = 0; v < 3; v++) tint.push(c.r, c.g, c.b); }
    lid.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    this.lid = new THREE.Mesh(lid, new THREE.MeshBasicMaterial({ vertexColors: true }));
    this.lid.position.z = 0.1;
    this.clock.add(this.lid);
    for (let i = 0; i < 8; i++) { const m = flat(new THREE.PlaneGeometry(0.12, 2.6), 0xffffff, 0.12); m.visible = false; this.marks.push(m); }
    this.clock.position.set(0, 4.3, -1.2);
    this.clock.visible = false;
    this.group.add(this.clock);
  }

  protected build(): void {
    this.clock.visible = true;
    this.marks.forEach((m) => { m.visible = false; });
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      d.mesh.position.set(enFila(s, this.n), 0, 4.4);
      d.mesh.rotation.y = 0;
      if (s < this.marks.length) (this.marks[s].material as THREE.MeshBasicMaterial).color.setHex(this.ctx.color(s));
    }
  }

  update(game: Game, dt: number): void {
    const g = game as Reloj;
    this.hand.rotation.z = -(Math.min(10, g.time) / 10) * Math.PI * 2;
    const cover = g.hidden ? 1 : 0, now = this.lid.scale.x;
    this.lid.scale.setScalar(Math.max(0.001, now + (cover - now) * Math.min(1, dt * 9)));
    this.lid.visible = this.lid.scale.x > 0.01;
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s], played = g.at[s] >= 0;
      d.mood = g.done ? (Math.abs(g.error(s)) < 0.5 && played ? 'festejo' : 'bronca') : played ? 'guino' : 'normal';
      d.pose = g.done ? (Math.abs(g.error(s)) < 0.5 && played ? 'festeja' : 'triste') : 'quieto';
      // Recién al final se ve dónde tocó cada uno.
      const m = this.marks[s];
      m.visible = g.done && played;
      const a = Math.PI / 2 - (g.at[s] / 10) * Math.PI * 2;
      m.position.set(Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0.12);
      m.rotation.z = a - Math.PI / 2;
    }
  }

  sign(game: Game): string | null { return (game as Reloj).hidden ? `Al ${RELOJ.GOAL} justo` : null; }

  event(game: Game, e: GameEvent): void {
    if (e.t !== 'toca') return;
    this.ctx.sound.ready();
    this.ctx.dolls[e.s].hop = 1;
    void game;
  }

  clear(): void { super.clear(); this.clock.visible = false; }
}
