/** Lo que vuela: polvo, fuego del turbo, humo y papelitos. Son recortes de un color que se achican; nada es transparente. */
import * as THREE from 'three';
import { hex, type Comunes, type RGB } from './tinta';

interface Chispa { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; crece: number; vida: number; dura: number; cae: number; c: RGB }

export class Chispas {
  readonly malla: THREE.Mesh;
  private readonly vivas: Chispa[] = [];
  private readonly lugar: THREE.InstancedBufferAttribute;
  private readonly tinta: THREE.InstancedBufferAttribute;
  private readonly geo = new THREE.InstancedBufferGeometry();
  private readonly max: number;

  constructor(u: Comunes, max: number) {
    this.max = max;
    const p: number[] = [], ids: number[] = [];
    for (let i = 0; i < 6; i++) p.push(Math.cos((i * Math.PI) / 3 + 0.3), Math.sin((i * Math.PI) / 3 + 0.3), 0);
    for (let i = 1; i < 5; i++) ids.push(0, i, i + 1);
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    this.geo.setIndex(ids);
    this.lugar = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    this.tinta = new THREE.InstancedBufferAttribute(new Uint8Array(max * 4), 4, true);
    this.lugar.setUsage(THREE.DynamicDrawUsage);
    this.tinta.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('aLugar', this.lugar);
    this.geo.setAttribute('aCol', this.tinta);
    this.malla = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({
      uniforms: { uBrillo: u.uBrillo },
      vertexShader: 'attribute vec4 aLugar; attribute vec4 aCol; varying vec3 vCol; void main() { vCol = aCol.rgb; vec4 mv = viewMatrix * vec4(aLugar.xyz, 1.0); mv.xy += position.xy * aLugar.w * clamp((-mv.z - 2.0) / 9.0, 0.0, 1.0); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uBrillo; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol * uBrillo, 1.0); }',
    }));
    this.malla.frustumCulled = false;
  }

  soltar(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, crece: number, dura: number, c: string, cae = 0): void {
    if (this.vivas.length < this.max) this.vivas.push({ x, y, z, vx, vy, vz, r, crece, vida: 0, dura, cae, c: hex(c) });
  }

  pasar(dt: number): void {
    const v = this.vivas, l = this.lugar.array as Float32Array, t = this.tinta.array as Uint8Array;
    let n = 0;
    for (let i = 0; i < v.length; i++) {
      const p = v[i];
      p.vida += dt;
      if (p.vida >= p.dura) continue;
      p.vy -= p.cae * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vx *= 1 - dt * 1.4; p.vz *= 1 - dt * 1.4;
      const k = p.vida / p.dura;
      l[n * 4] = p.x; l[n * 4 + 1] = p.y; l[n * 4 + 2] = p.z; l[n * 4 + 3] = Math.max(0, (p.r + p.crece * p.vida) * Math.min(1, (1 - k) * 2.2));
      t[n * 4] = p.c[0] * 255; t[n * 4 + 1] = p.c[1] * 255; t[n * 4 + 2] = p.c[2] * 255;
      v[n++] = p;
    }
    v.length = n;
    this.geo.instanceCount = n;
    this.malla.visible = n > 0;
    if (n) { this.lugar.needsUpdate = this.tinta.needsUpdate = true; }
  }
  vaciar(): void { this.vivas.length = 0; }
}

/** Lo que cae o sopla alrededor de la cámara: lluvia, nieve o ráfagas. Se mueve solo, en la placa. */
export class Caida {
  readonly malla: THREE.Mesh;
  private readonly geo = new THREE.InstancedBufferGeometry();
  private readonly u;
  private readonly max: number;

  constructor(u: Comunes, max: number) {
    this.max = max;
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1, 0], 3));
    this.geo.setIndex([0, 1, 2, 1, 0, 3]);
    const s = new Float32Array(max * 3);
    for (let i = 0; i < s.length; i++) s[i] = Math.random();
    this.geo.setAttribute('aSemilla', new THREE.InstancedBufferAttribute(s, 3));
    this.u = { uHora: u.uHora, uBrillo: u.uBrillo, uOjo: { value: new THREE.Vector3() }, uViento: { value: new THREE.Vector3(0, -40, 0) }, uTinta: { value: new THREE.Vector3(1, 1, 1) }, uForma: { value: new THREE.Vector2(0.02, 0.7) } };
    this.malla = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec3 aSemilla;
        uniform float uHora;
        uniform vec3 uOjo, uViento;
        uniform vec2 uForma;
        void main() {
          vec3 caja = vec3(56.0, 30.0, 56.0);
          vec3 p = mod(aSemilla * caja + uViento * (0.8 + aSemilla.z * 0.4) * uHora - uOjo, caja) - caja * 0.5 + uOjo;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          vec2 d = (viewMatrix * vec4(uViento, 0.0)).xy;
          d = normalize(d + vec2(0.0001));
          mv.xy += d * position.y * uForma.y + vec2(-d.y, d.x) * position.x * uForma.x;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: 'uniform vec3 uTinta; uniform float uBrillo; void main() { gl_FragColor = vec4(uTinta * uBrillo, 1.0); }',
    }));
    this.malla.frustumCulled = false;
    this.malla.visible = false;
  }

  /** [cuanto] de 0 a 1; el ancho y el largo de cada recorte, y hacia dónde va. */
  poner(cuanto: number, viento: RGB, ancho: number, largo: number, c: string, ojo: THREE.Vector3): void {
    const n = Math.round(this.max * cuanto);
    this.malla.visible = n > 0;
    this.geo.instanceCount = n;
    this.u.uViento.value.fromArray(viento);
    this.u.uForma.value.set(ancho, largo);
    this.u.uTinta.value.fromArray(hex(c));
    this.u.uOjo.value.copy(ojo);
  }
}
