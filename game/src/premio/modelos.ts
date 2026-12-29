/** Lee los modelos que arma tools/premio/modelos.py: un índice en JSON y, detrás, los vértices y los triángulos. */
import * as THREE from 'three';
import url from '../assets/premio.bin?url';

export interface Modelo {
  /** Tres números por vértice, en metros y con el frente hacia +Z. */
  pos: Float32Array;
  nor: Float32Array;
  /** Rojo, verde, azul y de qué se trata: 0 se pinta del jugador, 128 es una luz, 255 es color propio. */
  col: Uint8Array;
  eje: Uint8Array;
  ejes: [number, number, number, number][];
  indice: Uint16Array;
}
export type Modelos = Record<string, Modelo>;

interface Ficha { v: [number, number]; i: [number, number]; e: number; ejes: Modelo['ejes'] }
const PASO = 16;

export function leer(b: ArrayBuffer): Modelos {
  const largo = new DataView(b).getUint32(0, true), texto = new Uint8Array(b, 4, largo);
  let json = '';
  for (let i = 0; i < largo; i++) json += String.fromCharCode(texto[i]);
  const fichas = JSON.parse(json) as Record<string, Ficha>, base = 4 + largo, r: Modelos = {};
  for (const [nombre, f] of Object.entries(fichas)) {
    const n = f.v[1], v = new DataView(b, base + f.v[0], n * PASO);
    const m: Modelo = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Uint8Array(n * 4), eje: new Uint8Array(n), ejes: f.ejes, indice: new Uint16Array(b, base + f.i[0], f.i[1]) };
    for (let i = 0; i < n; i++) {
      const o = i * PASO;
      for (let k = 0; k < 3; k++) { m.pos[i * 3 + k] = (v.getInt16(o + k * 2, true) / 32767) * f.e; m.nor[i * 3 + k] = v.getInt8(o + 6 + k) / 127; }
      m.eje[i] = v.getUint8(o + 9);
      for (let k = 0; k < 4; k++) m.col[i * 4 + k] = v.getUint8(o + 10 + k);
    }
    apoyar(m);
    r[nombre] = m;
  }
  return r;
}

/**
 * La sombra de contacto: lo que está cerca del piso, o mira para abajo, recibe menos luz. Se calcula una sola vez al
 * cargar y queda en el color de cada vértice, así que se ve en cada cuadro sin que la placa haga una cuenta más. Las
 * luces y lo que gira no la llevan: en una rueda, el lado oscuro daría vueltas con ella.
 */
function apoyar(m: Modelo): void {
  let abajo = Infinity, arriba = -Infinity;
  for (let i = 1; i < m.pos.length; i += 3) { abajo = Math.min(abajo, m.pos[i]); arriba = Math.max(arriba, m.pos[i]); }
  const hasta = Math.min(9, Math.max(0.6, (arriba - abajo) * 0.62));
  for (let i = 0; i < m.eje.length; i++) {
    const gira = m.ejes[m.eje[i]][3];
    if (m.col[i * 4 + 3] === 128 || (gira > 0.5 && gira < 2.5)) continue;
    const k = Math.min(1, (m.pos[i * 3 + 1] - abajo) / hasta), luz = (0.7 + 0.3 * k * (2 - k)) * (m.nor[i * 3 + 1] < -0.4 ? 0.86 : 1);
    for (let q = 0; q < 3; q++) m.col[i * 4 + q] = Math.round(m.col[i * 4 + q] * luz);
  }
}

export async function cargarModelos(): Promise<Modelos> { return leer(await (await fetch(url)).arrayBuffer()); }

const hechas = new WeakMap<Modelo, THREE.BufferGeometry>();
/** La malla de un modelo que se mueve, lista para la placa. */
export function malla(m: Modelo): THREE.BufferGeometry {
  let g = hechas.get(m);
  if (g) return g;
  g = new THREE.BufferGeometry();
  const n = m.eje.length, eje = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) eje.set(m.ejes[m.eje[i]], i * 4);
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
  g.setAttribute('aNor', new THREE.BufferAttribute(m.nor, 3));
  g.setAttribute('aCol', new THREE.BufferAttribute(m.col, 4, true));
  g.setAttribute('aEje', new THREE.BufferAttribute(eje, 4));
  g.setIndex(new THREE.BufferAttribute(m.indice, 1));
  g.computeBoundingSphere();
  hechas.set(m, g);
  return g;
}
