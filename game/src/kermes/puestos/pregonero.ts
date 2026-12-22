/** El pregonero: el que conduce la noche. Lo usan los puestos donde él también juega. */
import * as THREE from 'three';
import type { Models } from '../gfx.ts';

export class Pregonero {
  readonly group = new THREE.Group();
  private readonly head: THREE.Mesh;
  private readonly arms: THREE.Mesh[] = [];
  /** Para dónde mira: el cuerpo y, antes que el cuerpo, la cabeza. */
  turn = 0;
  look = 0;
  /** Cuánto levanta cada brazo, en radianes: cero es colgando. */
  readonly lift = [0, 0];
  /** Rebota cuando canta. */
  beat = 0;
  private hop = 0;

  constructor(models: Models, material: THREE.Material) {
    const part = (name: string) => { const m = new THREE.Mesh(models[name], material); m.frustumCulled = false; this.group.add(m); return m; };
    part('preg_cuerpo');
    this.head = part('preg_cabeza');
    for (const x of [-0.56, 0.56]) { const arm = part('preg_brazo'); arm.position.set(x, 1.36, 0); this.arms.push(arm); }
  }

  jump(v = 1): void { this.hop = v; }

  update(dt: number, time: number): void {
    const k = Math.min(1, dt * 13);
    this.group.rotation.y += (this.turn - this.group.rotation.y) * k;
    const head = this.look - this.group.rotation.y;
    this.head.rotation.y += (head - this.head.rotation.y) * Math.min(1, dt * 24);
    this.head.rotation.z = Math.sin(time * 5) * 0.07 * this.beat;
    this.arms.forEach((arm, i) => {
      arm.rotation.x += (-this.lift[i] - arm.rotation.x) * Math.min(1, dt * 20);
      arm.rotation.z = (i ? 1 : -1) * (0.16 + Math.sin(time * 5 + i) * 0.05 * this.beat);
    });
    this.hop = Math.max(0, this.hop - dt * 3.4);
    this.group.position.y = Math.sin(Math.min(1, this.hop) * Math.PI) * 0.5 + Math.abs(Math.sin(time * 5)) * 0.1 * this.beat;
  }
}
