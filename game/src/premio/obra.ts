/**
 * Quien arma el paisaje: recibe caras y modelos, les pone el tono según el sol, y los reparte en sectores. Cada sector
 * es un solo dibujo, y los que quedan fuera de cámara no se dibujan.
 */
import * as THREE from 'three';
import { hex, mezcla, normal, tono, type RGB, type Tintas } from './tinta';
import type { Modelo } from './modelos';

const LADO = 170;
interface Sector { pos: number[]; col: number[]; ids: number[] }
/** Un número al azar que siempre sale igual en el mismo lugar. */
export function azar(a: number, b: number): number { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
/** Un relieve suave, de 0 a 1. */
export function ruido(x: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (azar(i, j) * (1 - a) + azar(i + 1, j) * a) * (1 - b) + (azar(i, j + 1) * (1 - a) + azar(i + 1, j + 1) * a) * b;
}
export const cerros = (x: number, z: number): number => ruido(x, z) * 0.6 + ruido(x * 2.1 + 7, z * 2.1) * 0.28 + ruido(x * 4.3, z * 4.3 + 3) * 0.12;

export class Obra {
  readonly tintas: Tintas;
  private readonly sectores = new Map<string, Sector>();
  private readonly sol: RGB;

  constructor(tintas: Tintas) { this.tintas = { ...tintas, sol: normal(tintas.sol) }; this.sol = this.tintas.sol; }

  private sector(x: number, z: number): Sector {
    const k = `${Math.floor(x / LADO)},${Math.floor(z / LADO)}`;
    let s = this.sectores.get(k);
    if (!s) this.sectores.set(k, (s = { pos: [], col: [], ids: [] }));
    return s;
  }

  /** Una cara plana con sus puntos en sentido contrario al reloj. Con [brilla] va el color tal cual. */
  cara(p: RGB[], color: RGB, brilla = false): void {
    const a = p[0], b = p[1], c = p[2], n = normal([(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]);
    const t: RGB = brilla ? [1, 1, 1] : tono(this.tintas, n), s = this.sector(a[0], a[2]), de = s.pos.length / 3;
    for (const q of p) { s.pos.push(q[0], q[1], q[2]); s.col.push(Math.min(255, color[0] * t[0] * 255), Math.min(255, color[1] * t[1] * 255), Math.min(255, color[2] * t[2] * 255), 255); }
    for (let i = 1; i < p.length - 1; i++) s.ids.push(de, de + i, de + i + 1);
  }

  /** Un modelo quieto. [tinte] reemplaza lo que se pinta del jugador; [sobre] dice la altura del piso, para tirarle la sombra. */
  poner(m: Modelo, x: number, y: number, z: number, giro = 0, escala = 1, tinte: RGB = [1, 1, 1], sobre?: (x: number, z: number) => number, color?: RGB): void {
    const s = this.sector(x, z), de = s.pos.length / 3, c = Math.cos(giro), n = Math.sin(giro), k = m.eje.length;
    for (let i = 0; i < k; i++) {
      const px = m.pos[i * 3] * escala, py = m.pos[i * 3 + 1] * escala, pz = m.pos[i * 3 + 2] * escala, nx = m.nor[i * 3], nz = m.nor[i * 3 + 2];
      s.pos.push(x + px * c + pz * n, y + py, z - px * n + pz * c);
      const a = m.col[i * 4 + 3], t = a === 128 ? null : tono(this.tintas, [nx * c + nz * n, m.nor[i * 3 + 1], -nx * n + nz * c]);
      for (let q = 0; q < 3; q++) s.col.push(Math.min(255, m.col[i * 4 + q] * (a === 0 ? tinte[q] : 1) * (t ? t[q] : 1)));
      s.col.push(255);
    }
    for (let i = 0; i < m.indice.length; i++) s.ids.push(de + m.indice[i]);
    if (sobre && color) this.sombra(m, x, y, z, c, n, escala, sobre, color);
  }

  /** La sombra es una mancha plana, como la recortaría un afichista: el contorno de lo que tapa el sol. */
  private sombra(m: Modelo, x: number, y: number, z: number, c: number, n: number, e: number, sobre: (x: number, z: number) => number, color: RGB): void {
    const sx = -this.sol[0] / Math.max(0.25, this.sol[1]), sz = -this.sol[2] / Math.max(0.25, this.sol[1]), puntos: [number, number][] = [];
    const salto = Math.max(1, Math.floor(m.eje.length / 160));
    for (let i = 0; i < m.eje.length; i += salto) {
      const px = m.pos[i * 3] * e, py = Math.max(0, m.pos[i * 3 + 1] * e), pz = m.pos[i * 3 + 2] * e;
      puntos.push([x + px * c + pz * n + sx * py, z - px * n + pz * c + sz * py]);
    }
    const borde = contorno(puntos);
    if (borde.length < 3) return;
    // Si el piso cae mucho, la mancha quedaría en el aire: ahí no va.
    if (borde.some(([a, b]) => Math.abs(sobre(a, b) - y) > 3.2)) return;
    this.cara(borde.map(([a, b]): RGB => [a, sobre(a, b) + 0.09, b]).reverse(), color, true);
  }

  /** Los sectores ya armados. */
  mallas(material: THREE.Material): THREE.Mesh[] {
    const r: THREE.Mesh[] = [];
    for (const s of this.sectores.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.pos), 3));
      g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(s.col), 4, true));
      g.setIndex(new THREE.BufferAttribute(s.pos.length / 3 > 65535 ? new Uint32Array(s.ids) : new Uint16Array(s.ids), 1));
      g.computeBoundingSphere();
      const o = new THREE.Mesh(g, material);
      o.matrixAutoUpdate = false;
      r.push(o);
    }
    this.sectores.clear();
    return r;
  }
}

/** El polígono que envuelve a los puntos, en sentido contrario al reloj visto con z hacia arriba. */
function contorno(p: [number, number][]): [number, number][] {
  const o = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cruz = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const media = (l: [number, number][]) => { const r: [number, number][] = []; for (const q of l) { while (r.length > 1 && cruz(r[r.length - 2], r[r.length - 1], q) <= 0.02) r.pop(); r.push(q); } r.pop(); return r; };
  return media(o).concat(media(o.reverse()));
}

export { hex, mezcla, type RGB };
