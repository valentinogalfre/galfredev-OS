/**
 * Cómo se dibuja la kermés: un solo material con el atlas de texturas y la luz ya horneada en los vértices,
 * y el muñeco, que es una sola malla cuyas piezas se giran en el shader.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import modelsUrl from '../assets/kermes.glb?url';
import atlasUrl from '../assets/kermes-atlas.jpg';
import { faceStrip, MOODS, type Mood } from './avatar.ts';
import { COLORS, type Look } from './protocol.ts';

export type Models = Record<string, THREE.BufferGeometry>;
export const hexRgb = (hex: number): [number, number, number] => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

export const UNIFORMS = {
  uAtlas: { value: null as THREE.Texture | null },
  uTime: { value: 0 },
  /** Cuánto se apaga el mundo (cuando un cartel pide atención). */
  uDim: { value: 1 },
  /** El color de la noche: lo que queda lejos se va para ahí. Va en pantalla, sin convertir. */
  uFog: { value: raw(0x4a3180) },
  /** Dónde está la fiesta: x, z y radio de lo que queda bien iluminado. Afuera de ahí es de noche. */
  uStage: { value: new THREE.Vector4(0, 0, 16, 1) },
};
/** Un color tal como se ve en la pantalla. */
function raw(hex: number): THREE.Color { const [r, g, b] = hexRgb(hex); return new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace); }

function fitAtlas(tex: THREE.Texture, maxTex: number, legacy: boolean): THREE.Texture {
  const img = tex.image as HTMLImageElement | undefined;
  const cap = legacy ? Math.min(maxTex, 1024) : maxTex;
  if (img && (img.width > cap || img.height > cap)) {
    const c = document.createElement('canvas');
    c.width = Math.min(img.width, cap);
    c.height = Math.min(img.height, cap);
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      tex.dispose();
      const small = new THREE.CanvasTexture(c);
      small.flipY = false;
      small.colorSpace = THREE.NoColorSpace;
      small.generateMipmaps = false;
      small.minFilter = THREE.LinearFilter;
      small.magFilter = THREE.LinearFilter;
      small.needsUpdate = true;
      return small;
    }
  }
  tex.flipY = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = !legacy;
  tex.minFilter = legacy ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  tex.anisotropy = legacy ? 1 : 2;
  return tex;
}

export async function loadAssets(maxTex = 2048, legacy = false): Promise<Models> {
  const [gltf, rawAtlas] = await Promise.all([new GLTFLoader().loadAsync(modelsUrl), new THREE.TextureLoader().loadAsync(atlasUrl)]);
  UNIFORMS.uAtlas.value = fitAtlas(rawAtlas, maxTex, legacy);
  const geo: Models = {};
  gltf.scene.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const g = mesh.geometry;
    const color = g.getAttribute('_col');
    if (color) {
      g.setAttribute('aColor', color);
      g.deleteAttribute('_col');
    } else if (!g.getAttribute('aColor')) {
      const n = g.getAttribute('position').count;
      const white = new Float32Array(n * 4);
      white.fill(1);
      g.setAttribute('aColor', new THREE.BufferAttribute(white, 4));
    }
    geo[mesh.name] = g;
  });
  return geo;
}

/** La luz de la noche, por vértice: cálida donde está la fiesta, violeta en el resto. */
const NIGHT = /* glsl */ `
  uniform vec4 uStage;
  varying vec3 vNight;
  vec3 night(vec3 world) {
    float k = 1.0 - smoothstep(uStage.z * 0.72, uStage.z * 1.55, distance(world.xz, uStage.xy));
    return mix(vec3(0.56, 0.44, 0.96), vec3(1.0), k * uStage.w);
  }
`;
/**
 * De la cuenta de luz a la pantalla. La curva no llega nunca al blanco: por más focos que se junten, la lona crema sigue
 * siendo crema y el amarillo, amarillo.
 */
const FOG = /* glsl */ `
  vec3 lit = (1.0 - exp(c * -1.55)) * uDim;
  float fogK = clamp((vDepth - 46.0) / 80.0, 0.0, 0.7);
  gl_FragColor = vec4(mix(lit, uFog * uDim, fogK), 1.0);
`;

/** El material del mundo. `team` es el color con que se pinta lo que el modelo marcó como del jugador. */
export function worldMaterial(team = 0xffffff): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...UNIFORMS, uTeam: { value: raw(team) }, uGlow: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec4 aColor;
      uniform vec3 uTeam;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vDepth;
      ${NIGHT}
      void main() {
        vUv = uv;
        vec4 at = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          at = instanceMatrix * at;
        #endif
        vNight = night((modelMatrix * at).xyz);
        vColor = aColor.rgb * mix(uTeam, vec3(1.0), aColor.a) * vNight;
        vec4 mv = modelViewMatrix * at;
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform float uDim;
      uniform float uGlow;
      uniform vec3 uFog;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vDepth;
      void main() {
        vec3 tex = texture2D(uAtlas, vUv).rgb;
        vec3 c = tex * vColor * 1.12 + uGlow;
        ${FOG}
      }`,
  });
}

/** Le cambia el color del jugador a un material. */
export function paintTeam(mat: THREE.ShaderMaterial, hex: number): void {
  const [r, g, b] = hexRgb(hex);
  (mat.uniforms.uTeam.value as THREE.Color).setRGB(r, g, b, THREE.LinearSRGBColorSpace);
}

/** El cielo: una cúpula con el degradé pintado en los vértices. */
export function skyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uDim: UNIFORMS.uDim },
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 aColor; varying vec3 vColor; void main() { vColor = aColor.rgb; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vColor; uniform float uDim; void main() { gl_FragColor = vec4(vColor * uDim, 1.0); }',
  });
}

/** Lo que brilla solo: focos, chispas, papel picado. Puntos con color y tamaño propios. */
export function sparkMaterial(additive: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uPx: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `
      attribute vec4 aSpark;
      uniform float uPx;
      varying vec3 vColor;
      varying float vA;
      void main() {
        vColor = aSpark.rgb;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vA = fract(aSpark.a);
        gl_PointSize = floor(aSpark.a) / 8.0 * uPx / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: additive
      ? /* glsl */ `
      varying vec3 vColor;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float k = max(0.0, 1.0 - d);
        gl_FragColor = vec4(vColor * (k * k * 1.6 + step(d, 0.3)) * vA, 1.0);
      }`
      : /* glsl */ `
      varying vec3 vColor;
      varying float vA;
      void main() {
        vec2 p = abs(gl_PointCoord - 0.5);
        if (p.x > 0.5 || p.y > 0.28) discard;
        gl_FragColor = vec4(vColor, vA);
      }`,
  });
}

/** Un montón de puntos que se llenan cada cuadro. El alfa va en la parte decimal del tamaño. */
export class Sparks {
  readonly points: THREE.Points;
  private readonly pos: Float32Array;
  private readonly data: Float32Array;
  private n = 0;
  readonly max: number;
  constructor(max: number, additive: boolean) {
    this.max = max;
    this.pos = new Float32Array(max * 3);
    this.data = new Float32Array(max * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSpark', new THREE.BufferAttribute(this.data, 4).setUsage(THREE.DynamicDrawUsage));
    this.points = new THREE.Points(g, sparkMaterial(additive));
    this.points.frustumCulled = false;
  }
  begin(): void { this.n = 0; }
  add(x: number, y: number, z: number, r: number, g: number, b: number, size: number, alpha = 0.99): void {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.data[i * 4] = r; this.data[i * 4 + 1] = g; this.data[i * 4 + 2] = b;
    this.data[i * 4 + 3] = Math.floor(size * 8) + Math.min(0.99, Math.max(0.01, alpha));
  }
  end(px: number): void {
    const g = this.points.geometry;
    g.setDrawRange(0, this.n);
    this.points.visible = this.n > 0;
    // Se manda a la placa lo que se usa, no el lugar entero.
    if (this.n) for (const k of ['position', 'aSpark']) {
      const a = g.getAttribute(k) as THREE.BufferAttribute;
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.n * a.itemSize);
      a.needsUpdate = true;
    }
    (this.points.material as THREE.ShaderMaterial).uniforms.uPx.value = px;
  }
}

// --- El muñeco ---
/** Qué hueso mueve cada pieza: 0 cuerpo, 1 cabeza, 2 brazo izquierdo, 3 brazo derecho, 4 y 5 piernas. La cara va con la cabeza y lleva 6. */
const PIVOTS = [new THREE.Vector3(0, 0.55, 0), new THREE.Vector3(0, 1.1, 0), new THREE.Vector3(-0.4, 1.05, 0), new THREE.Vector3(0.4, 1.05, 0), new THREE.Vector3(-0.17, 0.55, 0), new THREE.Vector3(0.17, 0.55, 0)];

function merge(parts: { g: THREE.BufferGeometry; bone: number }[]): THREE.BufferGeometry {
  let count = 0;
  for (const p of parts) count += (p.g.index ? p.g.index.count : p.g.getAttribute('position').count);
  const pos = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const col = new Float32Array(count * 4);
  const bone = new Float32Array(count);
  let o = 0;
  for (const p of parts) {
    const P = p.g.getAttribute('position');
    if (!p.g.hasAttribute('normal')) p.g.computeVertexNormals();
    const N = p.g.getAttribute('normal');
    const U = p.g.getAttribute('uv');
    const C = p.g.getAttribute('aColor');
    const idx = p.g.index;
    const n = idx ? idx.count : P.count;
    for (let k = 0; k < n; k++, o++) {
      const i = idx ? idx.getX(k) : k;
      pos[o * 3] = P.getX(i); pos[o * 3 + 1] = P.getY(i); pos[o * 3 + 2] = P.getZ(i);
      normals[o * 3] = N.getX(i); normals[o * 3 + 1] = N.getY(i); normals[o * 3 + 2] = N.getZ(i);
      if (U) { uv[o * 2] = U.getX(i); uv[o * 2 + 1] = U.getY(i); }
      if (C) { col[o * 4] = C.getX(i); col[o * 4 + 1] = C.getY(i); col[o * 4 + 2] = C.getZ(i); col[o * 4 + 3] = C.getW(i); } else col.fill(1, o * 4, o * 4 + 4);
      bone[o] = p.bone;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 4));
  g.setAttribute('aBone', new THREE.BufferAttribute(bone, 1));
  return g;
}

function dollMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...UNIFORMS, uTeam: { value: new THREE.Color(0xffffff) }, uFace: { value: null as THREE.Texture | null }, uMood: { value: 0 },
      uPivot: { value: PIVOTS }, uRot: { value: PIVOTS.map(() => new THREE.Vector2()) }, uFlash: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aColor;
      attribute float aBone;
      uniform vec3 uTeam;
      uniform vec3 uPivot[6];
      uniform vec2 uRot[6];
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vFace;
      varying float vDepth;
      varying float vRim;
      void main() {
        vFace = step(5.5, aBone);
        int b = int(aBone > 5.5 ? 1.0 : aBone + 0.5);
        vec3 pivot = uPivot[0];
        vec2 rot = uRot[0];
        for (int i = 1; i < 6; i++) if (i == b) { pivot = uPivot[i]; rot = uRot[i]; }
        vec3 p = position - pivot;
        if (b == 1) p *= 1.28;
        float c = cos(rot.x); float s = sin(rot.x);
        p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
        vec3 n = vec3(normal.x, normal.y * c - normal.z * s, normal.y * s + normal.z * c);
        c = cos(rot.y); s = sin(rot.y);
        n = normalize(normalMatrix * vec3(n.x * c - n.y * s, n.x * s + n.y * c, n.z));
        p = vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z) + pivot;
        vUv = uv;
        vColor = aColor.rgb * mix(uTeam, vec3(1.0), aColor.a);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vDepth = -mv.z;
        float edge = 1.0 - abs(n.z);
        vRim = edge * edge * (0.6 + 0.4 * n.y);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform sampler2D uFace;
      uniform float uMood;
      uniform float uDim;
      uniform float uFlash;
      uniform vec3 uFog;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vFace;
      varying float vDepth;
      varying float vRim;
      void main() {
        vec3 c;
        if (vFace > 0.5) {
          vec4 f = texture2D(uFace, vec2((vUv.x + uMood) / 8.0, vUv.y));
          if (f.a < 0.4) discard;
          // La cara ya viene pintada: se compensa la curva para que el blanco de los ojos quede blanco.
          c = f.rgb * 1.7 + 0.02;
        } else {
          c = texture2D(uAtlas, vUv).rgb * vColor * 1.12 + uFlash;
          c += vec3(0.42, 0.30, 0.16) * vRim;
        }
        ${FOG}
      }`,
  });
}

export type Pose = 'quieto' | 'camina' | 'festeja' | 'triste' | 'tira' | 'golpea' | 'sentado' | 'maneja' | 'pesca' | 'agarra' | 'tropieza' | 'baila' | 'tironea' | 'sostiene' | 'agachado' | 'estatua';

/** Un muñeco: una malla, un material, y sus huesos movidos a mano. */
export class Doll {
  readonly mesh: THREE.Mesh;
  private readonly mat: THREE.ShaderMaterial;
  private readonly rot: THREE.Vector2[];
  private faceTex: THREE.CanvasTexture | null = null;
  private look: Look | null = null;
  pose: Pose = 'quieto';
  mood: Mood = 'normal';
  /** Tiempo desde el último gesto corto (tirar, golpear, agarrar). */
  act = 9;
  private blink = Math.random() * 4;
  private readonly phase = Math.random() * 7;
  /** Dónde está el piso para este muñeco: la pose lo levanta de ahí. */
  baseY = 0;
  hop = 0;

  private readonly models: Models;

  constructor(models: Models) {
    this.models = models;
    this.mat = dollMaterial();
    this.rot = this.mat.uniforms.uRot.value as THREE.Vector2[];
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.rotation.order = 'YXZ';
  }

  setLook(look: Look): void {
    const before = this.look;
    if (before && before.color === look.color && before.pelo === look.pelo && before.cara === look.cara
      && before.gorro === look.gorro && before.extra === look.extra) return;
    const faceChanged = before?.cara !== look.cara;
    this.look = { ...look };
    const m = this.models;
    const parts = [
      { g: m.cuerpo, bone: 0 }, { g: m.cabeza, bone: 1 }, { g: m.brazo_i, bone: 2 }, { g: m.brazo_d, bone: 3 }, { g: m.pierna_i, bone: 4 }, { g: m.pierna_d, bone: 5 }, { g: m.cara, bone: 6 },
    ];
    if (m[`pelo_${look.pelo}`]) parts.push({ g: m[`pelo_${look.pelo}`], bone: 1 });
    if (m[`gorro_${look.gorro}`]) parts.push({ g: m[`gorro_${look.gorro}`], bone: 1 });
    if (m[`extra_${look.extra}`]) parts.push({ g: m[`extra_${look.extra}`], bone: 0 });
    this.mesh.geometry.dispose();
    this.mesh.geometry = merge(parts);
    paintTeam(this.mat, COLORS[look.color % COLORS.length]);
    if (faceChanged) {
      if (this.faceTex) this.faceTex.dispose();
      this.faceTex = new THREE.CanvasTexture(faceStrip(look.cara));
      // El modelo trae la V de la cara hacia abajo, como el canvas: sin voltear, los ojos quedan arriba.
      this.faceTex.flipY = false;
      this.faceTex.generateMipmaps = false;
      this.faceTex.minFilter = THREE.LinearFilter;
      this.mat.uniforms.uFace.value = this.faceTex;
    }
  }

  gesture(pose: Pose): void { this.pose = pose; this.act = 0; }
  flash(v: number): void { this.mat.uniforms.uFlash.value = v; }

  update(dt: number, time: number): void {
    this.act += dt;
    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 2 + Math.random() * 4;
    const mood: Mood = this.mood === 'normal' && this.blink < 0 ? 'parpadeo' : this.mood;
    this.mat.uniforms.uMood.value = Math.max(0, MOODS.indexOf(mood));
    const flash = this.mat.uniforms.uFlash;
    flash.value = Math.max(0, flash.value - dt * 2.5);
    const t = time * 1 + this.phase;
    const r = this.rot;
    const set = (i: number, x: number, z = 0) => { r[i].x += (x - r[i].x) * Math.min(1, dt * 14); r[i].y += (z - r[i].y) * Math.min(1, dt * 14); };
    let y = 0;
    let lean = 0;
    const breathe = Math.sin(t * 2.2) * 0.03;
    switch (this.pose) {
      case 'camina': {
        const w = Math.sin(time * 11 + this.phase);
        set(2, w * 0.8); set(3, -w * 0.8); set(4, -w * 0.7); set(5, w * 0.7); set(1, 0, w * 0.05); set(0, 0);
        y = Math.abs(Math.cos(time * 11 + this.phase)) * 0.09;
        lean = 0.1;
        break;
      }
      case 'festeja': {
        const j = Math.abs(Math.sin(time * 7 + this.phase));
        set(2, 0, -2.6 + Math.sin(time * 14) * 0.25); set(3, 0, 2.6 - Math.sin(time * 14) * 0.25); set(4, 0, -0.12 * j); set(5, 0, 0.12 * j); set(1, -0.18); set(0, 0);
        y = j * 0.42;
        break;
      }
      case 'baila': {
        const w = Math.sin(time * 6 + this.phase);
        set(2, 0, -1.2 + w * 0.5); set(3, 0, 1.2 + w * 0.5); set(4, w * 0.25); set(5, -w * 0.25); set(1, 0, w * 0.16); set(0, 0, w * 0.06);
        y = Math.abs(w) * 0.1;
        break;
      }
      case 'triste':
        set(2, 0.15, -0.05); set(3, 0.15, 0.05); set(4, 0); set(5, 0); set(1, 0.42, Math.sin(t * 1.5) * 0.06); set(0, 0.1);
        lean = 0.12;
        break;
      case 'tira': {
        const k = Math.min(1, this.act / 0.32);
        set(3, k < 0.4 ? 2.6 : -1.9 + (k - 0.4) * 2.2, 0.2); set(2, -0.3, -0.2); set(4, 0.2); set(5, -0.25); set(1, -0.05); set(0, 0);
        lean = k < 0.4 ? -0.12 : 0.2;
        break;
      }
      case 'golpea': {
        const k = Math.min(1, this.act / 0.3);
        const a = k < 0.5 ? 2.9 : -1.6 + (k - 0.5) * 1.2;
        set(2, a, -0.25); set(3, a, 0.25); set(4, 0, -0.14); set(5, 0, 0.14); set(1, k < 0.5 ? -0.3 : 0.25); set(0, 0);
        lean = k < 0.5 ? -0.2 : 0.32;
        break;
      }
      case 'agarra': {
        const k = Math.min(1, this.act / 0.4);
        set(3, 0, 2.5 * (1 - k * 0.3)); set(2, -1.1, -0.15); set(4, -1.25, -0.25); set(5, -1.25, 0.25); set(1, 0, -0.15); set(0, 0);
        break;
      }
      case 'sentado':
        set(2, -1.0 + breathe, -0.1); set(3, -1.0 + breathe, 0.1); set(4, -1.4, -0.12); set(5, -1.4, 0.12); set(1, breathe); set(0, 0);
        y = -0.32;
        break;
      case 'maneja':
        set(2, -1.25, 0.2 + Math.sin(time * 9 + this.phase) * 0.1); set(3, -1.25, -0.2 + Math.sin(time * 9 + this.phase) * 0.1); set(4, -1.4); set(5, -1.4); set(1, 0, Math.sin(time * 5 + this.phase) * 0.08); set(0, 0);
        break;
      case 'pesca':
        set(2, -1.35, 0.3); set(3, -1.35, -0.3); set(4, 0, -0.1); set(5, 0, 0.1); set(1, 0.2); set(0, 0);
        lean = 0.12;
        break;
      case 'tropieza': {
        const k = Math.min(1, this.act / 0.25);
        set(2, -2.4, -0.6); set(3, -2.6, 0.6); set(4, 0.5); set(5, -0.3); set(1, 0.3); set(0, 0);
        lean = 1.25 * k;
        y = -0.25 * k;
        break;
      }
      case 'tironea': {
        // Tirando de la soga: el cuerpo para atrás, y el tirón que se marca con cada gesto.
        const k = Math.max(0, 1 - this.act / 0.35);
        set(2, -1.45, 0.25); set(3, -1.45, -0.25); set(4, -0.5 - k * 0.3, -0.1); set(5, 0.35 + k * 0.2, 0.1); set(1, -0.12 - k * 0.25); set(0, 0);
        lean = -0.28 - k * 0.34;
        y = -0.08;
        break;
      }
      case 'sostiene':
        set(2, -1.7 + breathe, 0.35); set(3, -1.7 + breathe, -0.35); set(4, 0, -0.1); set(5, 0, 0.1); set(1, -0.2, Math.sin(time * 9) * 0.06); set(0, 0);
        y = Math.abs(Math.sin(time * 10)) * 0.05;
        break;
      case 'agachado':
        set(2, -0.6, 0.7); set(3, -0.6, -0.7); set(4, -1.5, -0.3); set(5, -1.5, 0.3); set(1, 0.6); set(0, 0.2);
        y = -0.5;
        lean = 0.3;
        break;
      case 'estatua':
        // Quieto de verdad: ni respira. Con un pie en el aire, que es como queda uno en el cigarrillo cuarenta y tres.
        set(2, 0.7, -0.35); set(3, -0.9, 0.35); set(4, -0.6); set(5, 0.1); set(1, 0); set(0, 0);
        lean = 0.06;
        break;
      default:
        set(2, breathe * 2, -0.06 - breathe); set(3, -breathe * 2, 0.06 + breathe); set(4, 0); set(5, 0); set(1, breathe, Math.sin(t * 0.7) * 0.07); set(0, 0);
        y = breathe * 0.4;
    }
    this.hop = Math.max(0, this.hop - dt * 3);
    this.mesh.position.y = this.baseY + y + Math.sin(Math.min(1, this.hop) * Math.PI) * 0.5;
    this.mesh.rotation.x += (lean - this.mesh.rotation.x) * Math.min(1, dt * 12);
  }
}

