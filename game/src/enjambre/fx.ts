/** Los efectos de Enjambre: chispas, anillos y rayos. Todo sale de pools fijos: nada se crea en la partida. */
import * as THREE from 'three';
import { glowTexture, softRing } from './gfx';

const MAX_SPARKS = 700;
const MAX_RINGS = 28;
const MAX_BOLTS = 40;

export interface Fx {
  group: THREE.Group;
  /** Chispas que salen de un punto. [up] es cuánto saltan. */
  burst(x: number, y: number, z: number, count: number, color: number, speed: number, size?: number, up?: number): void;
  /** Un anillo en el piso que crece hasta [r]. */
  ring(x: number, z: number, r: number, color: number, life?: number): void;
  /** Un rayo recto entre dos puntos. */
  bolt(x1: number, z1: number, x2: number, z2: number, color: number, width?: number, life?: number, y?: number): void;
  /** Un rayo quebrado que pasa por los puntos de [p] (x, z, x, z...). */
  zap(p: number[], color: number): void;
  update(dt: number): void;
}

export function buildFx(legacy = false): Fx {
  const maxSparks = legacy ? 260 : MAX_SPARKS;
  const maxRings = legacy ? 16 : MAX_RINGS;
  const maxBolts = legacy ? 24 : MAX_BOLTS;
  const group = new THREE.Group();

  // --- Chispas: un solo dibujo de puntos ---
  const sp = new Float32Array(maxSparks * 3);
  const sv = new Float32Array(maxSparks * 3);
  const sc = new Float32Array(maxSparks * 3);
  const ss = new Float32Array(maxSparks);
  const life = new Float32Array(maxSparks);
  const span = new Float32Array(maxSparks);
  const size = new Float32Array(maxSparks);
  let head = 0;
  let dirtySparks = false;
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage));
  sparkGeo.setAttribute('aColor', new THREE.BufferAttribute(sc, 3).setUsage(THREE.DynamicDrawUsage));
  sparkGeo.setAttribute('aSize', new THREE.BufferAttribute(ss, 1).setUsage(THREE.DynamicDrawUsage));
  const sparkMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      uniform float uScale;
      varying vec3 vColor;
      void main() {
        vColor = aColor;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec3 vColor;
      void main() {
        gl_FragColor = vec4(vColor, 1.0) * texture2D(uMap, gl_PointCoord).a;
      }`,
    uniforms: { uMap: { value: glowTexture() }, uScale: { value: 600 } },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  group.add(sparks);
  const tmp = new THREE.Color();

  // --- Anillos ---
  const ring = softRing(0.86, 1);
  const rings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; t: number; life: number; r: number }[] = [];
  for (let i = 0; i < maxRings; i++) {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, alphaMap: ring.alphaMap });
    const mesh = new THREE.Mesh(ring.geometry, mat);
    mesh.visible = mesh.matrixAutoUpdate = false;
    group.add(mesh);
    rings.push({ mesh, mat, t: 0, life: 0, r: 1 });
  }
  let ringHead = 0;

  // --- Rayos: un plano acostado, estirado entre dos puntos ---
  const boltGeo = new THREE.PlaneGeometry(1, 1);
  boltGeo.rotateX(-Math.PI / 2);
  const bolts: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; t: number; life: number }[] = [];
  for (let i = 0; i < maxBolts; i++) {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(boltGeo, mat);
    mesh.visible = mesh.matrixAutoUpdate = false;
    group.add(mesh);
    bolts.push({ mesh, mat, t: 0, life: 0 });
  }
  let boltHead = 0;

  const fx: Fx = {
    group,
    burst(x, y, z, count, color, speed, sz = 0.5, up = 1) {
      tmp.set(color);
      const n = legacy ? Math.max(1, Math.ceil(count * 0.55)) : count;
      dirtySparks = true;
      for (let i = 0; i < n; i++) {
        const k = head;
        head = (head + 1) % maxSparks;
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.35 + Math.random() * 0.65);
        sp[k * 3] = x;
        sp[k * 3 + 1] = y;
        sp[k * 3 + 2] = z;
        sv[k * 3] = Math.cos(a) * v;
        sv[k * 3 + 1] = (0.4 + Math.random()) * speed * 0.5 * up;
        sv[k * 3 + 2] = Math.sin(a) * v;
        sc[k * 3] = tmp.r;
        sc[k * 3 + 1] = tmp.g;
        sc[k * 3 + 2] = tmp.b;
        span[k] = life[k] = 0.35 + Math.random() * 0.45;
        size[k] = sz * (0.6 + Math.random() * 0.8);
      }
    },
    ring(x, z, r, color, lifeTime = 0.45) {
      const ring = rings[ringHead];
      ringHead = (ringHead + 1) % maxRings;
      ring.mesh.visible = true;
      ring.mesh.position.set(x, 0.12, z);
      ring.mesh.scale.set(0.01, 1, 0.01);
      ring.mesh.updateMatrix();
      ring.mat.color.set(color);
      ring.t = 0;
      ring.life = lifeTime;
      ring.r = r;
    },
    bolt(x1, z1, x2, z2, color, width = 0.3, lifeTime = 0.16, y = 0.9) {
      const b = bolts[boltHead];
      boltHead = (boltHead + 1) % maxBolts;
      const dx = x2 - x1;
      const dz = z2 - z1;
      b.mesh.visible = true;
      b.mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
      b.mesh.rotation.y = -Math.atan2(dz, dx);
      b.mesh.scale.set(Math.hypot(dx, dz), 1, width);
      b.mesh.updateMatrix();
      b.mat.color.set(color);
      b.t = 0;
      b.life = lifeTime;
    },
    zap(p, color) {
      for (let i = 0; i + 3 < p.length; i += 2) {
        const mx = (p[i] + p[i + 2]) / 2 + (Math.random() - 0.5) * 1.2;
        const mz = (p[i + 1] + p[i + 3]) / 2 + (Math.random() - 0.5) * 1.2;
        fx.bolt(p[i], p[i + 1], mx, mz, color, 0.22, 0.2);
        fx.bolt(mx, mz, p[i + 2], p[i + 3], color, 0.22, 0.2);
        fx.burst(p[i + 2], 0.8, p[i + 3], 3, color, 3, 0.4);
      }
    },
    update(dt) {
      let alive = 0;
      for (let k = 0; k < maxSparks; k++) {
        if (life[k] <= 0) {
          if (ss[k] !== 0) { ss[k] = 0; dirtySparks = true; }
          continue;
        }
        life[k] -= dt;
        sv[k * 3 + 1] -= 14 * dt;
        sp[k * 3] += sv[k * 3] * dt;
        sp[k * 3 + 1] = Math.max(0.05, sp[k * 3 + 1] + sv[k * 3 + 1] * dt);
        sp[k * 3 + 2] += sv[k * 3 + 2] * dt;
        ss[k] = life[k] > 0 ? size[k] * (life[k] / span[k]) : 0;
        alive++;
      }
      if (alive > 0 || dirtySparks) {
        sparkGeo.getAttribute('position').needsUpdate = true;
        sparkGeo.getAttribute('aColor').needsUpdate = true;
        sparkGeo.getAttribute('aSize').needsUpdate = true;
        dirtySparks = alive > 0;
      }
      for (let i = 0; i < maxRings; i++) {
        const r = rings[i];
        if (!r.mesh.visible) continue;
        r.t += dt;
        const k = r.t / r.life;
        if (k >= 1) {
          r.mesh.visible = false;
          continue;
        }
        const s = r.r * (1 - (1 - k) * (1 - k));
        r.mesh.scale.set(s, 1, s);
        r.mesh.updateMatrix();
        r.mat.opacity = 1 - k;
      }
      for (let i = 0; i < maxBolts; i++) {
        const b = bolts[i];
        if (!b.mesh.visible) continue;
        b.t += dt;
        if (b.t >= b.life) {
          b.mesh.visible = false;
          continue;
        }
        b.mat.opacity = 1 - b.t / b.life;
      }
    },
  };
  return fx;
}
