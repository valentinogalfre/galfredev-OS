import { CatmullRomCurve3, Vector3, type Object3D } from 'three';

/** Cada cuántos metros está medida la ruta. */
export const TRAMO = 2;

/** La ruta medida cada [TRAMO] metros: centro, hacia dónde va, el costado izquierdo (siempre horizontal) y cuánto dobla. */
export interface Pista {
  n: number;
  largo: number;
  medio: number;
  x: Float32Array; y: Float32Array; z: Float32Array;
  tx: Float32Array; ty: Float32Array; tz: Float32Array;
  ix: Float32Array; iz: Float32Array;
  k: Float32Array;
  /** Centro y radio del trazado visto de arriba. */
  centro: [number, number];
  radio: number;
}

export function trazar(puntos: readonly (readonly [number, number, number])[], medio: number): Pista {
  const curva = new CatmullRomCurve3(puntos.map(([x, y, z]) => new Vector3(x, y, z)), true, 'centripetal');
  curva.arcLengthDivisions = 1200;
  const largo = curva.getLength(), n = Math.round(largo / TRAMO), p = curva.getSpacedPoints(n);
  const f = () => new Float32Array(n), r: Pista = { n, largo, medio, x: f(), y: f(), z: f(), tx: f(), ty: f(), tz: f(), ix: f(), iz: f(), k: f(), centro: [0, 0], radio: 0 };
  let ax = Infinity, bx = -Infinity, az = Infinity, bz = -Infinity;
  for (let i = 0; i < n; i++) {
    const { x, y, z } = p[i], a = p[(i + n - 1) % n], b = p[(i + 1) % n], l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), h = Math.hypot(b.x - a.x, b.z - a.z);
    r.x[i] = x; r.y[i] = y; r.z[i] = z;
    r.tx[i] = (b.x - a.x) / l; r.ty[i] = (b.y - a.y) / l; r.tz[i] = (b.z - a.z) / l;
    r.ix[i] = (b.z - a.z) / h; r.iz[i] = -(b.x - a.x) / h;
    ax = Math.min(ax, x); bx = Math.max(bx, x); az = Math.min(az, z); bz = Math.max(bz, z);
  }
  // La curvatura, promediada en doce metros: así ni la carrera ni los bots saltan de un tramo a otro.
  for (let i = 0; i < n; i++) {
    const a = (i + n - 3) % n, b = (i + 3) % n;
    r.k[i] = ((r.tx[b] - r.tx[a]) * r.ix[i] + (r.tz[b] - r.tz[a]) * r.iz[i]) / (6 * TRAMO);
  }
  r.centro = [(ax + bx) / 2, (az + bz) / 2];
  r.radio = Math.hypot(bx - ax, bz - az) / 2;
  return r;
}

/** El tramo en que cae [s] metros. */
export const tramo = (p: Pista, s: number): number => ((Math.round(s / TRAMO) % p.n) + p.n) % p.n;
export const curvatura = (p: Pista, s: number): number => p.k[tramo(p, s)];

/** Un lugar de la ruta: el punto a [s] metros de la largada y [d] a la izquierda, con su rumbo y su pendiente. */
export interface Lugar { x: number; y: number; z: number; /** Giro alrededor del eje vertical para mirar hacia adelante, y cuánto sube. */ rumbo: number; sube: number; ix: number; iz: number; fx: number; fz: number }
export const nuevoLugar = (): Lugar => ({ x: 0, y: 0, z: 0, rumbo: 0, sube: 0, ix: 0, iz: 0, fx: 0, fz: 1 });
export function lugar(p: Pista, s: number, d: number, en: Lugar): Lugar {
  const f = (((s / TRAMO) % p.n) + p.n) % p.n, i = Math.floor(f) % p.n, j = (i + 1) % p.n, k = f - Math.floor(f), m = 1 - k;
  const ix = p.ix[i] * m + p.ix[j] * k, iz = p.iz[i] * m + p.iz[j] * k, l = Math.hypot(ix, iz) || 1;
  en.ix = ix / l;
  en.iz = iz / l;
  // El frente, en el plano: el costado izquierdo girado un cuarto.
  en.fx = -en.iz;
  en.fz = en.ix;
  en.x = p.x[i] * m + p.x[j] * k + en.ix * d;
  en.y = p.y[i] * m + p.y[j] * k;
  en.z = p.z[i] * m + p.z[j] * k + en.iz * d;
  en.rumbo = Math.atan2(en.fx, en.fz);
  en.sube = Math.asin(Math.max(-1, Math.min(1, p.ty[i] * m + p.ty[j] * k)));
  return en;
}
/** Para el suelo, el paisaje y los carteles: poner un objeto en la ruta mirando hacia adelante. */
export function poner(p: Pista, s: number, d: number, o: Object3D, paso = nuevoLugar()): void {
  const l = lugar(p, s, d, paso);
  o.position.set(l.x, l.y, l.z);
  o.rotation.set(-l.sube, l.rumbo, 0, 'YXZ');
}
