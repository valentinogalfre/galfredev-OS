/**
 * La tinta: cómo se pinta todo en Gran Premio. Sin texturas ni reflejos: cada cara lleva un color plano y tres tonos (al
 * sol, a media luz y en sombra), y la niebla avanza en franjas, como las tintas de un afiche. Es también lo más barato que
 * puede pintar el proyector: la cuenta se hace por vértice y por píxel queda una mezcla.
 */
import * as THREE from 'three';

export type RGB = [number, number, number];
export const hex = (h: string): RGB => [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
export const mezcla = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** Las tintas de un lugar. */
export interface Tintas {
  /** De dónde viene el sol. */
  sol: RGB;
  /** Por cuánto se multiplica un color al sol, a media luz y en sombra. */
  luz: RGB; medio: RGB; sombra: RGB;
  niebla: string;
  /** Entre qué distancias aparece la niebla, y cuánto tapa al final. */
  cerca: number; lejos: number; tapa: number;
}

/** De qué lado de los dos cortes cae una cara. */
const AL_SOL = 0.52, A_MEDIAS = 0.06;
export function tono(t: Tintas, n: RGB): RGB {
  const nl = n[0] * t.sol[0] + n[1] * t.sol[1] + n[2] * t.sol[2];
  return nl > AL_SOL ? t.luz : nl > A_MEDIAS ? t.medio : t.sombra;
}

export function normal(v: RGB): RGB { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

/** Lo que comparten todos los materiales de un mundo. */
export function comunes() {
  return {
    uSol: { value: new THREE.Vector3(0, 1, 0) },
    uLuz: { value: new THREE.Vector3(1, 1, 1) }, uMedio: { value: new THREE.Vector3(1, 1, 1) }, uSombra: { value: new THREE.Vector3(1, 1, 1) },
    uNiebla: { value: new THREE.Vector3() },
    /** Desde dónde, uno sobre cuánto, y cuánto tapa. */
    uBruma: { value: new THREE.Vector3(100, 0.01, 1) },
    uHora: { value: 0 },
    /** Cuánto se apaga todo: la lluvia, el corte entre pantallas. */
    uBrillo: { value: 1 },
  };
}
export type Comunes = ReturnType<typeof comunes>;
export function entintar(u: Comunes, t: Tintas): void {
  const s = normal(t.sol);
  u.uSol.value.set(s[0], s[1], s[2]);
  u.uLuz.value.fromArray(t.luz);
  u.uMedio.value.fromArray(t.medio);
  u.uSombra.value.fromArray(t.sombra);
  u.uNiebla.value.fromArray(hex(t.niebla));
  u.uBruma.value.set(t.cerca, 1 / (t.lejos - t.cerca), t.tapa);
}

const NIEBLA_V = /* glsl */ `
  uniform vec3 uBruma;
  varying float vBruma;
  void bruma(vec4 mv) { vBruma = clamp((-mv.z - uBruma.x) * uBruma.y, 0.0, 1.0); }
`;
/** Seis franjas de niebla, no un degradé: es lo que hace que lo lejano parezca papel recortado. */
const NIEBLA_F = /* glsl */ `
  uniform vec3 uNiebla;
  uniform vec3 uBruma;
  uniform float uBrillo;
  varying float vBruma;
  vec3 lejos(vec3 c) { return mix(c, uNiebla, floor(vBruma * 6.0 + 0.5) / 6.0 * uBruma.z) * uBrillo; }
`;

/** El paisaje: el color ya viene con su tono puesto. */
export function materialMundo(u: Comunes): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `attribute vec3 aCol; varying vec3 vCol; ${NIEBLA_V}
      void main() { vCol = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); bruma(mv); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vCol; ${NIEBLA_F}
      void main() { gl_FragColor = vec4(lejos(vCol), 1.0); }`,
  });
}

/** El cielo y los cerros del fondo: color y nada más. */
export function materialCielo(u: Comunes): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uBrillo: u.uBrillo }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aCol; varying vec3 vCol; void main() { vCol = aCol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uBrillo; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol * uBrillo, 1.0); }',
  });
}

/** Lo que cambia en cada modelo que se mueve. */
export interface Propios {
  uPinta: { value: THREE.Vector3 };
  /** Vuelta de las ruedas, cuánto doblan las de adelante, cuánto se sacude la carga y el paso de las patas. */
  uGiro: { value: THREE.Vector4 };
  /** Un color que se le suma, para el turbo y los golpes. */
  uSuma: { value: THREE.Vector3 };
}
export const propios = (): Propios => ({ uPinta: { value: new THREE.Vector3(1, 1, 1) }, uGiro: { value: new THREE.Vector4() }, uSuma: { value: new THREE.Vector3() } });

/**
 * Un modelo que se mueve: el tono se calcula en cada vértice con su normal, y las piezas (ruedas, patas, brazos) giran
 * acá mismo, así un vehículo entero es un solo dibujo.
 */
export function materialModelo(u: Comunes, p: Propios, instancias = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...u, ...p }, defines: instancias ? { MUCHOS: 1 } : {},
    vertexShader: /* glsl */ `
      attribute vec3 aNor;
      attribute vec4 aCol;
      attribute vec4 aEje;
      #ifdef MUCHOS
        attribute vec4 aPinta;
      #endif
      uniform vec3 uSol, uLuz, uMedio, uSombra, uPinta, uSuma;
      uniform vec4 uGiro;
      uniform float uHora;
      varying vec3 vCol;
      ${NIEBLA_V}
      vec3 enX(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c); }
      vec3 enY(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s); }
      vec3 enZ(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z); }
      void main() {
        vec3 p = position, n = aNor;
        vec4 giro = uGiro;
        vec3 pinta = uPinta;
        #ifdef MUCHOS
          pinta = aPinta.rgb;
          giro = vec4(aPinta.a);
        #endif
        if (aEje.w > 0.5) {
          vec3 q = p - aEje.xyz;
          if (aEje.w < 1.5) { q = enX(q, giro.x); n = enX(n, giro.x); }
          else if (aEje.w < 2.5) { q = enY(enX(q, giro.x), giro.y); n = enY(enX(n, giro.x), giro.y); }
          else if (aEje.w < 3.5) { q = enZ(q, giro.z); q.y += abs(giro.z) * 1.4; }
          else if (aEje.w < 4.5) { float a = sin(giro.w + aEje.x * 9.0 + aEje.z * 3.0) * 0.55; q = enX(q, a); n = enX(n, a); }
          else if (aEje.w < 5.5) { float a = sin(giro.w * 2.0) * 0.1; q = enX(q, a); }
          else { q.y += abs(sin(uHora * 7.0 + aEje.z * 6.283 + giro.x)) * 0.5; }
          p = q + aEje.xyz;
        }
        mat4 m = modelMatrix;
        #ifdef MUCHOS
          m = modelMatrix * instanceMatrix;
        #endif
        float nl = dot(normalize(mat3(m) * n), uSol);
        vec3 c = aCol.rgb;
        if (aCol.a < 0.25) c *= pinta;
        vec3 t = nl > ${AL_SOL} ? uLuz : nl > ${A_MEDIAS} ? uMedio : uSombra;
        vCol = (aCol.a > 0.25 && aCol.a < 0.75 ? c : c * t) + uSuma;
        vec4 mv = viewMatrix * (m * vec4(p, 1.0));
        bruma(mv);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec3 vCol; ${NIEBLA_F}
      void main() { gl_FragColor = vec4(lejos(vCol), 1.0); }`,
  });
}

/** Los carteles pintados: la única textura del juego. */
export function materialCartel(u: Comunes, textura: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...u, uHoja: { value: textura } },
    vertexShader: `varying vec2 vUv; ${NIEBLA_V} void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); bruma(mv); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uHoja; varying vec2 vUv; ${NIEBLA_F} void main() { gl_FragColor = vec4(lejos(texture2D(uHoja, vUv).rgb), 1.0); }`,
  });
}
