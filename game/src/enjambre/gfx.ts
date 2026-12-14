/** Lo que comparte todo lo que se dibuja en Enjambre: los modelos, el material y las texturas. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import modelsUrl from '../assets/enjambre.glb?url';

/** Lo que cambia cuadro a cuadro y leen todos los materiales. */
export const UNIFORMS = {
  uTime: { value: 0 },
  /** El centro del grupo: de ahí sale la luz. */
  uFocus: { value: new THREE.Vector2() },
  /** Hasta dónde llega esa luz, en metros. */
  uReach: { value: 26 },
};

const VERT = /* glsl */ `
attribute vec4 aColor;
#ifdef USE_INSTANCING
attribute vec4 aInst;
#endif
uniform float uTime;
uniform float uWobble;
uniform vec3 uTeam;
varying vec3 vColor;
varying float vGlow;
varying float vFlash;
varying vec3 vNormal;
varying vec2 vGround;
void main() {
  vec3 p = position;
  float flash = 0.0;
  mat4 world = modelMatrix;
  #ifdef USE_INSTANCING
  world = modelMatrix * instanceMatrix;
  flash = aInst.x;
  // El bicho camina: se hamaca y sube y baja, cada uno a su tiempo.
  float t = uTime * uWobble + aInst.y * 6.283;
  p.y += abs(sin(t)) * 0.07 * uWobble * step(0.01, p.y) / 10.0;
  p.x += sin(t + p.z * 4.0) * 0.012 * uWobble;
  #endif
  vec4 wp = world * vec4(p, 1.0);
  vNormal = normalize(mat3(world) * normal);
  vec3 c = aColor.rgb;
  if (c.r > 0.9 && c.g < 0.05 && c.b > 0.9) c = uTeam;
  vColor = c;
  vGlow = 1.0 - aColor.a;
  vFlash = flash;
  vGround = wp.xz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */ `
uniform vec2 uFocus;
uniform float uReach;
uniform float uDim;
varying vec3 vColor;
varying float vGlow;
varying float vFlash;
varying vec3 vNormal;
varying vec2 vGround;
void main() {
  vec3 n = normalize(vNormal);
  float sun = max(dot(n, normalize(vec3(-0.35, 0.8, 0.5))), 0.0);
  vec3 sky = mix(vec3(0.24, 0.24, 0.32), vec3(0.57, 0.62, 0.78), n.y * 0.5 + 0.5);
  vec3 lit = vColor * (sky + sun * vec3(1.15, 1.05, 0.9));
  float d = distance(vGround, uFocus);
  float near = 1.0 - smoothstep(uReach * 0.45, uReach, d);
  lit *= 0.25 + 0.75 * near;
  vec3 col = mix(lit, vColor * 1.7 * (0.5 + 0.5 * near), vGlow);
  col = mix(col, vec3(1.0), vFlash) * uDim;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

/** El material de todos los modelos. [wobble] es qué tan rápido camina (0, quieto). */
export function modelMaterial(wobble = 0, team = 0xff00ff): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uTime: UNIFORMS.uTime,
      uFocus: UNIFORMS.uFocus,
      uReach: UNIFORMS.uReach,
      uWobble: { value: wobble },
      uTeam: { value: new THREE.Color(team) },
      uDim: { value: 1 },
    },
  });
}

export type Models = Record<string, THREE.BufferGeometry>;

/** Carga los modelos y devuelve cada malla por su nombre, ya en su lugar respecto del origen de la pieza. */
export async function loadModels(): Promise<{ geo: Models; pivot: Record<string, THREE.Vector3> }> {
  const gltf = await new GLTFLoader().loadAsync(modelsUrl);
  const geo: Models = {};
  const pivot: Record<string, THREE.Vector3> = {};
  gltf.scene.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const g = mesh.geometry;
    // Blender exporta el color como atributo propio (_COL); el cargador lo deja en minúsculas.
    const color = g.getAttribute('_col');
    if (color) {
      g.setAttribute('aColor', color);
      g.deleteAttribute('_col');
    }
    geo[mesh.name] = g;
    pivot[mesh.name] = mesh.position.clone();
  });
  return { geo, pivot };
}

/** Un instanciado listo para llenar: con su atributo de destello y fase, y sin recorte por cámara. */
export function instanced(geometry: THREE.BufferGeometry, material: THREE.Material, count: number): THREE.InstancedMesh {
  const g = geometry.clone();
  g.setAttribute('aInst', new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4));
  const mesh = new THREE.InstancedMesh(g, material, count);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  (g.getAttribute('aInst') as THREE.InstancedBufferAttribute).setUsage(THREE.DynamicDrawUsage);
  return mesh;
}

/** Un material sin luz y con color por instancia, para lo que brilla: tiros, gemas, orbes. */
export function glowMaterial(additive = true): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute vec4 aInst;
      uniform float uTime;
      varying vec3 vColor;
      varying float vEdge;
      void main() {
        vColor = aInst.rgb;
        vec3 p = position;
        float a = uTime * aInst.w;
        p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
        vEdge = normal.y * 0.5 + 0.5;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vEdge;
      void main() {
        gl_FragColor = vec4(vColor * (0.7 + 0.6 * vEdge), 1.0);
        #include <colorspace_fragment>
      }`,
    uniforms: { uTime: UNIFORMS.uTime },
    transparent: additive,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: !additive,
  });
}

/**
 * Luz dibujada sobre un plano acostado, con color por instancia:
 * `bolt` dibuja los tiros de los jugadores, uno distinto por arma, más su luz en el piso, el fogonazo y el impacto; `orb` una esfera que late
 * y `zone` el aviso en el piso, que se llena a medida que `aInst.w` va de 0 a 1.
 */
export function flatMaterial(kind: 'bolt' | 'orb' | 'zone'): THREE.ShaderMaterial {
  const body = kind === 'bolt' ? /* glsl */ `
      // Cada arma tiene su dibujo: la parte entera de vW dice cuál y la fracción lleva una fase o un avance.
      float kd = floor(vW + 0.001);
      float ph = vW - kd;
      float ax = abs(vUv.x - 0.5) * 2.0;
      float y = vUv.y;
      vec2 c2 = (vUv - 0.5) * 2.0;
      float d = length(c2);
      vec3 col = vec3(0.0);
      // El alfa es lo que el tiro tapa del piso: con cuerpo opaco el color no se lava sobre baldosas claras.
      float al = 0.0;
      if (kd < 0.5) {
        // Deploy: un dardo de energía, cabeza redonda al blanco y cola que late hacia atrás.
        float h = 0.2;
        float k = clamp((y - h) / (1.0 - h), 0.0, 1.0);
        float w = y < h ? 0.8 * sqrt(y / h) : 0.8 * pow(1.0 - k, 0.7);
        float fade = pow(1.0 - k, 1.6);
        float shape = smoothstep(w + 0.02, w * 0.55, ax);
        float core = smoothstep(w * 0.45 + 0.02, w * 0.15, ax);
        float beat = 0.75 + 0.25 * sin(y * 34.0 - uTime * 40.0);
        float side = smoothstep(0.08, 0.0, abs(ax - 0.9 * (1.0 - k * 0.5))) * step(h, y) * fade * 0.35;
        col = vColor * (shape * fade * (y < h ? 1.0 : 0.7 * beat) + side) + vec3(1.0, 0.8, 0.5) * core * fade * (y < h ? 0.3 : 0.04);
        // Un filo oscuro alrededor: recorta el dardo contra el piso.
        al = smoothstep(w + 0.16, w + 0.02, ax) * pow(fade, 0.7) * (y < h ? 0.95 : 0.72);
      } else if (kd < 1.5) {
        // Misil: ojiva, cuerpo claro con una franja, aletas y una llama que tiembla.
        float wb = min(0.42, 0.42 * y / 0.18);
        float hull = step(y, 0.5) * smoothstep(wb + 0.05, wb - 0.05, ax);
        float wf = 0.42 + (y - 0.38) / 0.16 * 0.5;
        float fins = step(0.38, y) * step(y, 0.54) * smoothstep(wf + 0.05, wf - 0.05, ax);
        float band = hull * step(0.25, y) * step(y, 0.33);
        float fy = clamp((y - 0.5) / 0.5, 0.0, 1.0);
        float fw = 0.42 * (1.0 - fy) * (0.75 + 0.25 * sin(uTime * 60.0 + y * 30.0 + ph * 50.0));
        float flame = step(0.5, y) * smoothstep(fw + 0.06, fw * 0.3, ax) * (1.0 - fy);
        float hot = step(0.5, y) * smoothstep(fw * 0.45 + 0.02, 0.0, ax) * (1.0 - fy);
        al = max(hull, fins) * 0.92;
        col = vec3(0.7, 0.76, 0.9) * hull * (1.0 - band) * step(0.18, y) * (0.75 - 0.45 * ax) + vColor * (fins + band + step(y, 0.18) * hull) + vec3(1.0, 0.22, 0.02) * flame * 1.1 + vec3(1.0, 0.7, 0.25) * hot * 0.35;
      } else if (kd < 2.5) {
        // Dron: una aguja de láser a rayas, con una perla adelante.
        float k = 1.0 - y;
        float dash = 0.55 + 0.45 * step(0.5, fract(y * 5.0 - uTime * 9.0 + ph));
        float line = smoothstep(0.4, 0.0, ax) * pow(k, 0.8) * dash;
        float core = smoothstep(0.14, 0.0, ax) * k;
        float bead = smoothstep(0.16, 0.02, y) * smoothstep(1.0, 0.2, ax);
        col = vColor * (line * 1.0 + bead * 1.2) + vec3(1.0) * (core * 0.35 + bead * 0.4);
        al = min(1.0, line * 0.55 + bead * 0.8);
      } else if (kd < 3.5) {
        // Fork: el símbolo de la bifurcación, tres nodos unidos al centro, que gira en el aire.
        float lines = 0.0;
        float nodes = 0.0;
        float hearts = 0.0;
        for (int i = 0; i < 3; i++) {
          float a = float(i) * 2.0944;
          vec2 dir = vec2(sin(a), cos(a)) * 0.62;
          float t = clamp(dot(c2, dir) / 0.3844, 0.0, 1.0);
          lines += smoothstep(0.13, 0.02, length(c2 - dir * t));
          float nd = length(c2 - dir);
          nodes += smoothstep(0.27, 0.17, nd);
          hearts += smoothstep(0.14, 0.05, nd);
        }
        col = vColor * (min(lines, 1.0) * 0.8 + nodes * 1.0 + pow(max(0.0, 1.0 - d), 2.0) * 0.2) + vec3(1.0) * (hearts + smoothstep(0.2, 0.08, d)) * 0.3;
        al = min(1.0, lines + nodes) * 0.8;
      } else if (kd < 4.5) {
        // Fragmento: una esquirla en rombo, de borde neto.
        float m = abs(c2.x) * 1.6 + abs(c2.y);
        col = vColor * (smoothstep(0.78, 0.66, m) * 0.8 + smoothstep(0.1, 0.0, abs(m - 0.7)) * 1.2) + vec3(1.0) * smoothstep(0.34, 0.1, m) * 0.35;
        al = smoothstep(0.78, 0.66, m) * 0.8;
      } else if (kd < 5.5) {
        // Definitiva: un cometa con aro, cola ancha que ondea y dos hilos a los costados.
        float e = length(vec2(ax / 0.85, (y - 0.15) / 0.15));
        float k = clamp((y - 0.15) / 0.85, 0.0, 1.0);
        float w = 0.8 * (1.0 - k);
        float wav = sin(y * 26.0 - uTime * 30.0) * 0.14 * k;
        float px = abs((vUv.x - 0.5) * 2.0 + wav);
        float tail = step(0.15, y) * smoothstep(w + 0.03, w * 0.4, px) * pow(1.0 - k, 1.3);
        float hilos = step(0.15, y) * smoothstep(0.08, 0.0, abs(ax - 0.6 * (1.0 - k))) * (1.0 - k);
        col = vColor * (smoothstep(1.0, 0.7, e) + smoothstep(0.14, 0.0, abs(e - 0.86)) * 0.7 + tail * 0.8 + hilos * 0.5) + vec3(1.0) * (smoothstep(0.6, 0.2, e) * 0.5 + tail * smoothstep(w * 0.4 + 0.02, 0.0, px) * 0.15);
        al = min(1.0, smoothstep(1.0, 0.7, e) * 0.85 + tail * 0.45);
      } else if (kd < 6.5) {
        // La luz que cada tiro deja en el piso.
        col = vColor * pow(max(0.0, 1.0 - d), 2.2);
      } else if (kd < 7.5) {
        // Fogonazo: una estrella de cuatro puntas y un cono que se abre hacia adelante.
        float star = 0.12 / (abs(c2.x * c2.y) * 10.0 + 0.12) * pow(max(0.0, 1.0 - d), 1.5);
        float f = max(0.0, -c2.y);
        float cw = 0.1 + 0.45 * f;
        float cone = step(c2.y, 0.0) * smoothstep(cw, cw * 0.3, abs(c2.x)) * (1.0 - f);
        col = vColor * (star + cone * 0.9 + pow(max(0.0, 1.0 - d), 3.0) * 0.6) + vec3(1.0) * (smoothstep(0.3, 0.05, d) * 0.5 + cone * smoothstep(0.14, 0.0, abs(c2.x)) * 0.3);
      } else {
        // Impacto: un aro que se abre con rayos, y un destello que se apaga. La fracción de vW es el avance.
        float prog = ph / 0.9;
        float ang = atan(c2.y, c2.x);
        float ring = smoothstep(0.14, 0.0, abs(d - (0.25 + 0.65 * prog)));
        float rays = pow(abs(sin(ang * 4.0 + floor(vColor.r * 7.0 + vColor.b * 13.0))), 8.0) * smoothstep(0.3 + 0.65 * prog, 0.1, d);
        col = (vColor * (ring + rays * 0.9) + vec3(1.0) * smoothstep(0.4, 0.0, d) * (1.0 - prog) * 0.5) * (1.0 - prog);
      }`
    : kind === 'orb' ? /* glsl */ `
      // El tiro enemigo tiene que leerse entre cien luces y sobre piso claro: un disco oscuro detrás, aro neto,
      // cuatro púas que giran, centro rosado (nunca blanco) y una cola corta que dice para dónde va.
      vec2 q = vec2((vUv.x - 0.5) * 2.0, (vUv.y - 0.27) / 0.27);
      float d = length(q);
      float pulse = 0.8 + 0.2 * sin(uTime * 16.0 + vW);
      float ang = atan(q.y, q.x) + uTime * 6.0 + vW;
      float star = 0.74 + 0.24 * pow(abs(cos(ang * 2.0)), 6.0);
      float body = smoothstep(star + 0.04, star - 0.04, d);
      float rim = smoothstep(0.1, 0.0, abs(d - 0.6));
      float core = smoothstep(0.42, 0.22, d) * pulse;
      float ty = clamp((vUv.y - 0.27) / 0.73, 0.0, 1.0);
      float tw = 0.62 * (1.0 - ty);
      float tail = step(0.27, vUv.y) * smoothstep(tw + 0.05, tw * 0.4, abs(q.x)) * pow(1.0 - ty, 1.5) * (1.0 - body);
      float al = body * 0.97 + tail * 0.12;
      vec3 col = vColor * (body * 0.30 + rim * 1.18 + tail * 0.64) + vec3(1.0, 0.5, 0.58) * core * 0.9;`
    : /* glsl */ `
      float d = length(vUv - 0.5) * 2.0;
      float rim = smoothstep(0.06, 0.0, abs(d - 0.95));
      float fill = step(d, vW) * (0.22 + 0.1 * sin(uTime * 22.0));
      float edge = smoothstep(0.05, 0.0, abs(d - vW)) * 0.7;
      float stripes = step(0.5, fract((vUv.x + vUv.y) * 9.0 - uTime * 0.8)) * step(d, 0.95) * 0.07;
      vec3 col = vColor * (rim + fill + edge + stripes) * (0.6 + 0.4 * vW);`;
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute vec4 aInst;
      varying vec3 vColor;
      varying float vW;
      varying vec2 vUv;
      void main() {
        vColor = aInst.rgb;
        vW = aInst.w;
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vColor;
      varying float vW;
      varying vec2 vUv;
      void main() {${body}
        gl_FragColor = vec4(col, ${kind === 'zone' ? '0.0' : 'al'});
        #include <colorspace_fragment>
      }`,
    uniforms: { uTime: UNIFORMS.uTime },
    transparent: true,
    // Mezcla premultiplicada: con alfa 0 suma luz como siempre, y con alfa tapa lo de atrás.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
    depthWrite: false,
  });
}

/** Un plano acostado en el piso; la cabeza de una bala queda hacia +z. */
export function flatQuad(): THREE.BufferGeometry {
  return new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).rotateY(Math.PI);
}

let glowTex: THREE.Texture | null = null;

/** Un resplandor redondo, para partículas y halos. */
export function glowTexture(): THREE.Texture {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,.7)');
  g.addColorStop(0.6, 'rgba(255,255,255,.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

/** El piso del datacenter: placas técnicas con juntas, tornillos y una rejilla cada tanto. */
export function floorTexture(arcade = false): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2b2c33';
  ctx.fillRect(0, 0, 512, 512);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const x = tx * 128;
      const y = ty * 128;
      const shade = 36 + Math.floor(rnd() * 7);
      ctx.fillStyle = `rgb(${shade},${shade + 1},${shade + 8})`;
      ctx.fillRect(x + 2, y + 2, 124, 124);
      ctx.fillStyle = 'rgba(255,255,255,.05)';
      ctx.fillRect(x + 2, y + 2, 124, 2);
      ctx.fillRect(x + 2, y + 2, 2, 124);
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(x + 2, y + 124, 124, 2);
      ctx.fillRect(x + 124, y + 2, 2, 124);
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      for (const [sx, sy] of [[12, 12], [116, 12], [12, 116], [116, 116]]) {
        ctx.beginPath();
        ctx.arc(x + sx, y + sy, 3, 0, 7);
        ctx.fill();
      }
      const kind = rnd();
      if (kind < 0.22) {
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        for (let i = 0; i < 7; i++) ctx.fillRect(x + 28, y + 30 + i * 10, 72, 5);
      } else if (kind < 0.34) {
        ctx.strokeStyle = 'rgba(228,163,43,.27)';
        ctx.lineWidth = 6;
        ctx.setLineDash([12, 10]);
        ctx.strokeRect(x + 22, y + 22, 84, 84);
        ctx.setLineDash([]);
      } else if (kind < 0.5) {
        ctx.strokeStyle = 'rgba(56,232,255,.13)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 64);
        ctx.lineTo(x + 50, y + 64);
        ctx.lineTo(x + 78, y + 36);
        ctx.lineTo(x + 126, y + 36);
        ctx.stroke();
      }
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = `rgba(0,0,0,${0.04 + rnd() * 0.08})`;
        ctx.fillRect(x + rnd() * 120, y + rnd() * 120, 2 + rnd() * 10, 1 + rnd() * 3);
      }
    }
  }
  if (arcade) {
    // Circuito continuo en los cuatro bordes. El resplandor se hornea una vez.
    ctx.fillStyle = '#05131f';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 256) for (let x = 0; x < 512; x += 256) {
      ctx.save();
      ctx.translate(x, y);
      const panel = ctx.createLinearGradient(0, 0, 180, 256);
      panel.addColorStop(0, '#153441');
      panel.addColorStop(1, '#0b2130');
      ctx.fillStyle = panel;
      ctx.strokeStyle = '#204553';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(4, 4);
      ctx.lineTo(220, 4);
      ctx.lineTo(252, 36);
      ctx.lineTo(252, 252);
      ctx.lineTo(36, 252);
      ctx.lineTo(4, 220);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#295463';
      ctx.fillRect(117, 126, 22, 4);
      ctx.fillRect(126, 117, 4, 22);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i === 0 ? '#98504b' : '#071a27';
        ctx.fillRect(180 + i * 13, 218, 8, 20);
      }
      ctx.restore();
    }
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate(i * Math.PI / 2);
      for (const offset of [-16, 0, 16]) {
        ctx.save();
        ctx.translate(offset, 0);
        ctx.strokeStyle = offset ? '#1a495a' : '#207484';
        ctx.lineWidth = offset ? 4 : 6;
        ctx.shadowColor = '#00b9c9';
        ctx.shadowBlur = offset ? 0 : 16;
        ctx.beginPath();
        ctx.moveTo(0, -256);
        ctx.lineTo(0, -184 + offset * .5);
        ctx.lineTo(56, -128 + offset * .5);
        ctx.lineTo(56, -80 + offset * .5);
        ctx.stroke();
        ctx.fillStyle = offset ? '#245766' : '#39a2a9';
        ctx.fillRect(50, -86 + offset * .5, 12, 12);
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.fillStyle = '#25505d';
    ctx.font = 'bold 54px monospace';
    ctx.save();
    ctx.scale(1, -1);
    ctx.fillText('DC', 223, -237);
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * El frente de las paredes, cuatro estilos apilados: rack de servidores, caños de refrigeración, paneles
 * de red y blindaje del kernel. El alfa marca los leds para mantenerlos visibles en la sombra.
 */
export function wallTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const leds: [number, number, number, number, string][] = [];
  const led = (x: number, y: number, w: number, h: number, color: string) => leds.push([x, y, w, h, color]);
  for (let s = 0; s < 4; s++) {
    const y0 = s * 256;
    ctx.fillStyle = ['#1c1d22', '#1a2530', '#221a2c', '#2a1618'][s];
    ctx.fillRect(0, y0, 256, 256);
    if (s === 0) {
      for (let col = 0; col < 2; col++) {
        const x = col * 128;
        ctx.fillStyle = '#0f1013';
        ctx.fillRect(x + 6, y0 + 8, 116, 240);
        for (let u = 0; u < 9; u++) {
          const y = y0 + 14 + u * 26;
          ctx.fillStyle = u % 3 === 2 ? '#2a2c34' : '#22242b';
          ctx.fillRect(x + 10, y, 108, 22);
          ctx.fillStyle = '#0a0a0c';
          for (let v = 0; v < 6; v++) ctx.fillRect(x + 40 + v * 12, y + 5, 8, 12);
          led(x + 15, y + 5, 5, 4, rnd() < 0.2 ? '#e4a32b' : '#3ecf8e');
          led(x + 24, y + 5, 5, 4, rnd() < 0.12 ? '#ff4438' : '#38e8ff');
          if (rnd() < 0.5) led(x + 15, y + 13, 14, 3, '#38e8ff');
        }
      }
    } else if (s === 1) {
      for (let p = 0; p < 4; p++) {
        const y = y0 + 10 + p * 62;
        const g = ctx.createLinearGradient(0, y, 0, y + 46);
        g.addColorStop(0, '#5d7d92');
        g.addColorStop(0.4, '#2f4758');
        g.addColorStop(1, '#152330');
        ctx.fillStyle = g;
        ctx.fillRect(0, y, 256, 46);
        ctx.fillStyle = '#0d1820';
        for (const fx of [40, 168]) ctx.fillRect(fx, y - 4, 18, 54);
        led(100, y + 18, 40, 6, '#38e8ff');
      }
    } else if (s === 2) {
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          const x = col * 64 + 6;
          const y = y0 + r * 64 + 6;
          ctx.fillStyle = '#15101c';
          ctx.fillRect(x, y, 52, 52);
          ctx.strokeStyle = '#3a2b4d';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, 50, 50);
          for (let k = 0; k < 4; k++) {
            ctx.fillStyle = '#07050a';
            ctx.fillRect(x + 6 + k * 11, y + 30, 8, 10);
            led(x + 7 + k * 11, y + 22, 6, 4, rnd() < 0.5 ? '#ff3df0' : '#38e8ff');
          }
          led(x + 6, y + 8, 40, 3, '#ff3df0');
        }
      }
    } else {
      for (let r = 0; r < 2; r++) {
        for (let col = 0; col < 2; col++) {
          const x = col * 128 + 6;
          const y = y0 + r * 128 + 6;
          ctx.fillStyle = '#1b0e10';
          ctx.fillRect(x, y, 116, 116);
          ctx.strokeStyle = '#4a2326';
          ctx.lineWidth = 4;
          ctx.strokeRect(x + 2, y + 2, 112, 112);
          ctx.beginPath();
          ctx.moveTo(x + 8, y + 8);
          ctx.lineTo(x + 108, y + 108);
          ctx.moveTo(x + 108, y + 8);
          ctx.lineTo(x + 8, y + 108);
          ctx.stroke();
          led(x + 46, y + 52, 24, 12, '#ff4438');
        }
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(0, y0 + 246, 256, 10);
  }
  // Los leds van al final, con el alfa en casi cero: así el material sabe cuáles son.
  const img = ctx.getImageData(0, 0, 256, 1024);
  const paint = document.createElement('canvas').getContext('2d')!;
  for (const [x, y, w, h, color] of leds) {
    paint.fillStyle = color;
    paint.fillRect(0, 0, 1, 1);
    const px = paint.getImageData(0, 0, 1, 1).data;
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        const o = (j * 256 + i) * 4;
        img.data[o] = px[0];
        img.data[o + 1] = px[1];
        img.data[o + 2] = px[2];
        img.data[o + 3] = 40;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.premultiplyAlpha = false;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

/** El material del piso y de las paredes: una textura, el color del vértice y la luz del grupo. */
export function stageMaterial(map: THREE.Texture, leds: boolean, arcade = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute vec3 aTint;
      varying vec2 vUv;
      varying vec3 vTint;
      varying vec2 vGround;
      varying float vUp;
      void main() {
        vUv = uv;
        vTint = aTint;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vGround = wp.xz;
        vUp = normal.y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec2 uFocus;
      uniform float uReach;
      varying vec2 vUv;
      varying vec3 vTint;
      varying vec2 vGround;
      varying float vUp;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float d = distance(vGround, uFocus);
        float near = 1.0 - smoothstep(uReach * 0.45, uReach, d);
        float light = 0.16 + 0.84 * near;
        // Un charco de luz más cálida justo debajo del grupo.
        float pool = 1.0 - smoothstep(0.0, uReach * 0.5, d);
        vec3 col = tex.rgb * vTint * light * (1.18 + 0.53 * vUp) + tex.rgb * vec3(0.5, 0.36, 0.16) * pool;
        ${leds ? `
        // La tapa de la pared: lisa, con un borde más claro.
        vec2 cell = abs(fract(vGround / 2.0) - 0.5);
        float rim = smoothstep(0.42, 0.5, max(cell.x, cell.y));
        col = mix(col, vTint * light * (vec3(0.03, 0.032, 0.04) + rim * 0.035), step(0.9, vUp));
        ${arcade ? `
        // En las tapas, la UV solo alcanza +/-1 sobre los bordes que dan al pasillo.
        float edge = max(abs(vUv.x), abs(vUv.y));
        float rail = smoothstep(0.82, 0.91, edge);
        vec3 cap = vec3(0.008,0.019,0.038) * (0.5 + light) + rim * vec3(0.008,0.025,0.036);
        cap += (smoothstep(0.53,1.0,edge) * vec3(0.0,0.18,0.25) + rail * vec3(0.075,0.59,0.69)) * (0.23 + 0.77 * near);
        col = mix(col, cap, step(0.9, vUp));` : ''}
        float isLed = (1.0 - step(0.5, tex.a)) * (1.0 - step(0.9, vUp));
        col = mix(col, tex.rgb * (0.55 + 0.48 * near), isLed);` : ''}
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    uniforms: { uMap: { value: map }, uFocus: UNIFORMS.uFocus, uReach: UNIFORMS.uReach },
  });
}

/** Una textura con un cartel pintado: para los sponsors del piso. */
export function boardTexture(name: string, tag: string, accent: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = 'rgba(241,237,230,.3)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 508, 124);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 14, 128);
  ctx.fillStyle = '#f1ede6';
  ctx.font = '800 64px Archivo, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 36, 54);
  ctx.fillStyle = accent;
  ctx.font = '500 22px "Geist Mono", monospace';
  ctx.fillText(tag, 38, 104);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export { hex };
