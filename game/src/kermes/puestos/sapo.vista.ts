import * as THREE from 'three';
import type { Game, GameEvent } from './juego.ts';
import { HOYOS, SAPO, type Sapo } from './sapo.ts';
import { PERFIL, Stand, type Ctx } from './vista.ts';

/** La tapa de la mesa en el mundo: dónde cae el punto (x, y) del juego. */
const WIDE = 4.55, NEAR = 1.7, FAR = -4.2, LOW = 0.92, HIGH = 3.12;
const at = (x: number, y: number, up = 0): [number, number, number] => [x * WIDE, LOW + (HIGH - LOW) * y + up, NEAR + (FAR - NEAR) * y];

/** La tapa pintada: rojo, filete dorado y los hoyos con lo que vale cada uno. */
function top(): THREE.Mesh {
  const W = 768, H = 512, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const draw = () => {
    g.fillStyle = '#c8283c'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#f2b134'; g.lineWidth = 10; g.strokeRect(16, 16, W - 32, H - 32);
    g.lineWidth = 3; g.strokeRect(30, 30, W - 60, H - 60);
    const X = (x: number) => W / 2 + (x * W) / 2.16, Y = (y: number) => H - 24 - y * (H - 48);
    // El carril del sapo.
    g.fillStyle = '#8f1628'; g.beginPath();
    g.rect(X(-0.74) + 34, Y(0.74) - 54, X(0.74) - X(-0.74) - 68, 108); g.fill();
    g.strokeStyle = '#fff4e0'; g.setLineDash([14, 12]); g.lineWidth = 4;
    g.beginPath(); g.moveTo(X(-0.52), Y(0.74)); g.lineTo(X(0.52), Y(0.74)); g.stroke(); g.setLineDash([]);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const h of HOYOS) {
      const r = h.r * W * 0.33;
      g.fillStyle = '#f2b134'; g.beginPath(); g.ellipse(X(h.x), Y(h.y), r + 10, (r + 10) * 0.92, 0, 0, 7); g.fill();
      g.fillStyle = '#1d1016'; g.beginPath(); g.ellipse(X(h.x), Y(h.y), r, r * 0.92, 0, 0, 7); g.fill();
      g.fillStyle = '#fff4e0'; g.font = '800 38px Archivo, sans-serif';
      g.fillText(String(h.val), X(h.x) + (h.x > 0.5 ? -1 : 1) * (r + 32), Y(h.y) + r * 0.5);
    }
  };
  draw();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  const fonts = (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts;
  if (fonts) fonts.load('800 38px Archivo').then(() => { draw(); tex.needsUpdate = true; }).catch(() => undefined);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(WIDE * 2.16, Math.hypot(HIGH - LOW, FAR - NEAR) * 1.09), new THREE.ShaderMaterial({
    uniforms: { uMap: { value: tex } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(uMap, vUv).rgb * 0.96, 1.0); }',
  }));
  const [x, y, z] = at(0, 0.5, 0.05);
  mesh.position.set(x, y, z);
  mesh.rotation.x = -Math.PI / 2 + Math.atan2(HIGH - LOW, NEAR - FAR);
  return mesh;
}

export class SapoStand extends Stand {
  readonly cam = [0, 9.2, 15, 0, 1.3, -0.2] as const;
  private readonly frog: THREE.Mesh;
  private chips: { mesh: THREE.Mesh; x0: number; x: number; y: number; t: number; out: number }[] = [];
  private gulp = 0;

  constructor(ctx: Ctx) {
    super(ctx, 'set_sapo');
    this.group.add(top());
    this.frog = this.mesh('sapo', ctx.world, this.group);
  }

  protected build(): void {
    this.chips = [];
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      d.mesh.position.set(-6.4 + (12.8 * (s + 0.5)) / this.n, 0, 4.3 + (s % 2) * 0.5);
      d.mesh.rotation.y = PERFIL;
      d.baseY = 0.12;
    }
  }

  private frogTo(x: number, dt: number, time: number): void {
    const [px, py, pz] = at(x, 0.74, 0.02);
    this.gulp = Math.max(0, this.gulp - dt * 2.4);
    this.frog.position.set(px, py + Math.sin(this.gulp * Math.PI) * 0.9, pz);
    this.frog.rotation.x = 0.36;
    this.frog.scale.set(1.12, 1.12 * (1 + Math.sin(time * 4) * 0.04 + this.gulp * 0.25), 1.12);
  }

  update(game: Game, dt: number, time: number): void {
    const g = game as Sapo;
    this.frogTo(g.frogX, dt, time);
    for (let i = this.chips.length - 1; i >= 0; i--) {
      const c = this.chips[i];
      c.t += dt;
      const k = Math.min(1, c.t / SAPO.FLY), [x1, y1, z1] = at(c.x, Math.max(-0.35, Math.min(1.4, c.y)), 0.15);
      c.mesh.position.set(c.x0 + (x1 - c.x0) * k, 1.6 + (y1 - 1.6) * k + Math.sin(k * Math.PI) * 2.6, 3.9 + (z1 - 3.9) * k);
      c.mesh.rotation.set(time * 13, 0, time * 7);
      if (k >= 1) { this.temp.remove(c.mesh); this.chips.splice(i, 1); }
    }
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      if (d.pose === 'tira' && d.act > 0.5) d.pose = 'quieto';
      if (d.mood !== 'normal' && d.act > 1.6) d.mood = 'normal';
      d.mesh.rotation.y += ((d.mood === 'festejo' ? 0 : PERFIL) - d.mesh.rotation.y) * Math.min(1, dt * 9);
    }
  }

  event(_game: Game, e: GameEvent): void {
    const { ctx } = this, x = e.x || 0, y = e.y || 0;
    if (e.t === 'tiro') {
      const d = ctx.dolls[e.s];
      d.gesture('tira');
      const mesh = this.mesh('ficha_j', ctx.team(e.s));
      mesh.scale.setScalar(1.35);
      this.chips.push({ mesh, x0: d.mesh.position.x + 0.4, x, y: (y - 0.3) / 0.55, t: 0, out: 0 });
      ctx.sound.throw();
      return;
    }
    const [px, py, pz] = at(Math.max(-1.3, Math.min(1.3, x)), Math.max(-0.2, Math.min(1.2, y)), 0.3);
    if (e.t === 'sapo') {
      this.gulp = 1;
      ctx.sound.frog();
      ctx.shake(0.3);
      ctx.burst(this.group, px, py + 1, pz, 40, 0xffd24a, 7, 0.9);
      ctx.label(this.group, px, py + 2, pz, '¡Al sapo! +10', 'oro');
      const d = ctx.dolls[e.s];
      d.mood = 'festejo'; d.hop = 1; d.act = 0;
    } else if (e.t === 'emboca') {
      ctx.sound.coin();
      ctx.burst(this.group, px, py, pz, 8, 0xf2b134, 3, 0.4);
      if (!ctx.quiet(e.s)) ctx.label(this.group, px, py + 0.7, pz, `+${e.n}`, 'bien');
    } else if (e.t === 'rebota') { ctx.sound.miss(); ctx.burst(this.group, px, py, pz, 4, 0xfff4e0, 2, 0.3); }
    else ctx.sound.feint();
  }

  idle(dt: number, time: number): void { if (!this.n) this.frogTo(Math.sin(time * 0.7) * 0.5, dt, time); }
}
