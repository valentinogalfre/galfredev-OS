/** El escenario de Enjambre: piso, paredes, compuertas, paredes rajadas, charcos, carteles y secretos. */
import * as THREE from 'three';
import { CRACK, GATE, GH, GW, POOL, SH, SW, TILE, WALL, type GameMap } from './map';
import { SKILLS } from './protocol';
import { UNIFORMS, boardTexture, floorTexture, glowTexture, modelMaterial, stageMaterial, wallTexture, type Models } from './gfx';

const WALL_H = 2;
const CHUNK_W = 11;
const CHUNK_H = 7;
/** El tinte de cada sector: racks neutros, frío, red y kernel. */
const TINT: readonly (readonly [number, number, number])[] = [[1, 1, 1.05], [0.8, 1.05, 1.2], [1.1, 0.9, 1.25], [1.3, 0.85, 0.8]];
const FLOOR_TINT: readonly (readonly [number, number, number])[] = [[1, 1, 1], [0.62, 0.95, 1.25], [1.02, 0.74, 1.28], [1.35, 0.7, 0.62]];

const sectorOf = (tx: number, ty: number) => (ty >= SH ? (tx >= SW ? 2 : 3) : tx >= SW ? 1 : 0);

class Quads {
  pos: number[] = [];
  uv: number[] = [];
  tint: number[] = [];
  nor: number[] = [];
  idx: number[] = [];

  /** Un cuadrilátero por sus cuatro esquinas, en sentido antihorario visto de frente. */
  add(p: number[], uv: number[], tint: readonly number[], n: readonly number[]): void {
    const base = this.pos.length / 3;
    for (let i = 0; i < 4; i++) {
      this.pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
      this.uv.push(uv[i * 2], uv[i * 2 + 1]);
      this.tint.push(tint[0], tint[1], tint[2]);
      this.nor.push(n[0], n[1], n[2]);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aTint', new THREE.Float32BufferAttribute(this.tint, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

export interface Stage {
  group: THREE.Group;
  /** Baja la compuerta del sector. */
  openGate(sector: number): void;
  /** Saca la pared rajada que está en (x, y). */
  breakCrack(x: number, y: number): void;
  /** Lo que se ve de cada secreto, en el orden de `map.pois`. */
  pois: THREE.Object3D[];
  /** El centro de cada compuerta, para señalarla. */
  gates: { x: number; y: number }[];
  /** [x], [z]: el centro de lo que se mira. Los pedazos de mapa que quedan lejos ni se le ofrecen al motor. */
  update(dt: number, x: number, z: number): void;
}

/** Hasta dónde puede verse un pedazo de mapa desde el centro de la cámara, con margen para el temblor. */
const VE_X = 32, VE_Z = 31;

export function buildStage(map: GameMap, geo: Models, arcade = false): Stage {
  const group = new THREE.Group();
  // Lo que no se mueve nunca va aparte: se ubica una sola vez y el motor no lo vuelve a calcular en cada cuadro.
  const still = new THREE.Group();
  group.add(still);
  const chunks: { x: number; z: number; m: THREE.Mesh }[] = [];
  const wallMat = stageMaterial(wallTexture(), true, arcade);
  const floorMat = stageMaterial(floorTexture(arcade), false);
  const isWall = (tx: number, ty: number) => tx < 0 || ty < 0 || tx >= GW || ty >= GH || map.tiles[ty * GW + tx] === WALL;

  for (let cy = 0; cy < GH; cy += CHUNK_H) {
    for (let cx = 0; cx < GW; cx += CHUNK_W) {
      const walls = new Quads();
      const floor = new Quads();
      for (let ty = cy; ty < Math.min(GH, cy + CHUNK_H); ty++) {
        for (let tx = cx; tx < Math.min(GW, cx + CHUNK_W); tx++) {
          const s = sectorOf(tx, ty);
          const x0 = tx * TILE;
          const x1 = x0 + TILE;
          const z0 = ty * TILE;
          const z1 = z0 + TILE;
          if (!isWall(tx, ty)) {
            const u0 = (tx % 4) / 4;
            const v0 = (ty % 4) / 4;
            floor.add([x0, 0, z0, x0, 0, z1, x1, 0, z1, x1, 0, z0], [u0, v0, u0, v0 + 0.25, u0 + 0.25, v0 + 0.25, u0 + 0.25, v0], FLOOR_TINT[s], [0, 1, 0]);
            continue;
          }
          const t = TINT[s];
          // La tapa usa una franja oscura de la textura; los lados, el estilo del sector.
          const vt = 1 - (s * 256 + 250) / 1024;
          const left = isWall(tx - 1, ty) ? 0 : -1;
          const right = isWall(tx + 1, ty) ? 0 : 1;
          const back = isWall(tx, ty - 1) ? 0 : -1;
          const front = isWall(tx, ty + 1) ? 0 : 1;
          const capUV = arcade ? [left, back, left, front, right, front, right, back] : [0.1, vt, 0.1, vt, 0.2, vt, 0.2, vt];
          walls.add([x0, WALL_H, z0, x0, WALL_H, z1, x1, WALL_H, z1, x1, WALL_H, z0], capUV, [t[0] * 1.5, t[1] * 1.5, t[2] * 1.5], [0, 1, 0]);
          const half = (tx + ty) % 2 ? 0.5 : 0;
          const u0 = half;
          const u1 = half + 0.5;
          const va = 1 - (s * 256) / 1024;
          const vb = 1 - (s * 256 + 256) / 1024;
          const uvs = [u0, va, u0, vb, u1, vb, u1, va];
          if (!isWall(tx, ty + 1)) walls.add([x0, WALL_H, z1, x0, 0, z1, x1, 0, z1, x1, WALL_H, z1], uvs, t, [0, 0.35, 1]);
          if (!isWall(tx, ty - 1)) walls.add([x1, WALL_H, z0, x1, 0, z0, x0, 0, z0, x0, WALL_H, z0], uvs, t, [0, 0, -1]);
          if (!isWall(tx + 1, ty)) walls.add([x1, WALL_H, z1, x1, 0, z1, x1, 0, z0, x1, WALL_H, z0], uvs, t, [1, 0.1, 0]);
          if (!isWall(tx - 1, ty)) walls.add([x0, WALL_H, z0, x0, 0, z0, x0, 0, z1, x0, WALL_H, z1], uvs, t, [-1, 0.1, 0]);
        }
      }
      for (const [q, mat] of [[walls, wallMat], [floor, floorMat]] as const) {
        if (!q.idx.length) continue;
        const m = new THREE.Mesh(q.build(), mat);
        still.add(m);
        chunks.push({ x: (cx + CHUNK_W / 2) * TILE, z: (cy + CHUNK_H / 2) * TILE, m });
      }
    }
  }

  // Compuertas, paredes rajadas y charcos: pocas piezas, cada una suelta para poder sacarla.
  const gateMat = modelMaterial();
  const gateGeo = boxGeo(TILE, WALL_H + 0.4, TILE, [0.9, 0.36, 0.05], [1, 0.75, 0.2]);
  const crackGeo = boxGeo(TILE, WALL_H, TILE, [0.2, 0.2, 0.24], [0.22, 0.9, 1]);
  const gateMeshes: THREE.Mesh[][] = [[], [], []];
  const gateSum = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const cracks = new Map<number, THREE.Mesh>();
  const pools = new Quads();
  for (let ty = 0; ty < GH; ty++) {
    for (let tx = 0; tx < GW; tx++) {
      const tile = map.tiles[ty * GW + tx];
      const x = (tx + 0.5) * TILE;
      const z = (ty + 0.5) * TILE;
      if (tile === GATE) {
        const m = new THREE.Mesh(gateGeo, gateMat);
        m.position.set(x, (WALL_H + 0.4) / 2, z);
        m.updateMatrix();
        m.matrixAutoUpdate = false;
        const s = map.gateOf[ty * GW + tx];
        gateMeshes[s].push(m);
        gateSum[s][0] += x;
        gateSum[s][1] += z;
        gateSum[s][2]++;
        group.add(m);
      } else if (tile === CRACK) {
        const m = new THREE.Mesh(crackGeo, gateMat);
        m.position.set(x, WALL_H / 2, z);
        m.updateMatrix();
        m.matrixAutoUpdate = false;
        cracks.set(ty * GW + tx, m);
        group.add(m);
      } else if (tile === POOL) {
        pools.add([x - 1, 0.03, z - 1, x - 1, 0.03, z + 1, x + 1, 0.03, z + 1, x + 1, 0.03, z - 1], [0, 0, 0, 1, 1, 1, 1, 0], [0.1, 0.7, 0.9], [0, 1, 0]);
      }
    }
  }
  const poolMat = new THREE.MeshBasicMaterial({ color: 0x1fb6d9, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  if (pools.idx.length) still.add(new THREE.Mesh(pools.build(), poolMat));

  // El detalle de cada sector: la arena del jefe marcada en el piso y luces sueltas con su color.
  const ACCENT: readonly (readonly [number, number, number])[] = [arcade ? [1, 0.16, 0.11] : [0.95, 0.62, 0.12], [0.15, 0.75, 1], [0.7, 0.3, 1], [1, 0.2, 0.15]];
  for (let s = 0; s < map.boss.length && s < 4; s++) {
    const c = ACCENT[s];
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0], c[1], c[2]), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const [r0, r1] of [[8.6, 9], [6.2, 6.32], [1.4, 1.6]]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48).rotateX(-Math.PI / 2), mat);
      ring.position.set(map.boss[s].x, 0.035, map.boss[s].y);
      still.add(ring);
    }
  }
  const lights = new Quads();
  for (let ty = 1; ty < GH - 1; ty++) {
    for (let tx = 1; tx < GW - 1; tx++) {
      if (isWall(tx, ty) || map.tiles[ty * GW + tx] !== 0) continue;
      const h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      // Al pie de las paredes hay más luz que en el medio de la sala.
      const edge = isWall(tx, ty - 1) || isWall(tx - 1, ty) || isWall(tx + 1, ty);
      if (h % 100 >= (edge ? 16 : 3)) continue;
      const c = ACCENT[sectorOf(tx, ty)];
      const x = (tx + 0.5) * TILE;
      const z = (ty + 0.5) * TILE;
      const r = edge ? 1.5 : 2.4;
      const k = edge ? 0.5 : 0.3;
      lights.add([x - r, 0.02, z - r, x - r, 0.02, z + r, x + r, 0.02, z + r, x + r, 0.02, z - r], [0, 0, 0, 1, 1, 1, 1, 0], [c[0] * k, c[1] * k, c[2] * k], [0, 1, 0]);
    }
  }
  if (lights.idx.length) {
    const g = lights.build();
    g.setAttribute('color', g.getAttribute('aTint'));
    still.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: glowTexture(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  }

  // Los carteles de los sponsors, pintados en el piso de cada sector.
  const spots: readonly (readonly [number, number])[] = [[14, 9], [28, 18], [36, 5], [20, 24]];
  let n = 0;
  for (let s = 0; s < 4; s++) {
    const ox = [0, SW, SW, 0][s];
    const oy = [0, 0, SH, SH][s];
    for (const [tx, ty] of spots) {
      const sk = n < SKILLS.length ? SKILLS[n] : null;
      n++;
      if (map.tiles[(oy + ty) * GW + ox + tx] === WALL) continue;
      const tex = sk ? boardTexture(sk.sponsor, sk.name.toUpperCase(), sk.color) : boardTexture('GALFREDEV', 'STUDIO', '#e4a32b');
      const board = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.75), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.6, depthWrite: false }));
      board.rotation.x = -Math.PI / 2;
      board.position.set((ox + tx) * TILE, 0.04, (oy + ty) * TILE);
      still.add(board);
    }
  }

  // Los secretos: su modelo y un halo que avisa que hay algo.
  const propMat = modelMaterial();
  const halos: THREE.Sprite[] = [];
  const pois = map.pois.map((p) => {
    const holder = new THREE.Group();
    const mesh = new THREE.Mesh(geo[p.kind], propMat);
    mesh.rotation.y = p.kind === 'pato' ? 0.6 : 0;
    holder.add(mesh);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: p.kind === 'terminal' ? 0x3ecf8e : p.kind === 'cafe' ? 0xe4a32b : p.kind === 'e404' ? 0xff4438 : 0xf4c430, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }));
    halo.scale.set(5, 5, 1);
    halo.position.y = 1;
    holder.add(halo);
    halos.push(halo);
    holder.position.set(p.x, 0, p.y);
    group.add(holder);
    return holder as THREE.Object3D;
  });

  still.updateMatrixWorld(true);
  still.updateMatrixWorld = () => undefined;
  const falling: THREE.Mesh[] = [];
  let clock = 0, seenX = Infinity, seenZ = Infinity;
  return {
    group,
    pois,
    gates: gateSum.map((g) => ({ x: g[0] / g[2], y: g[1] / g[2] })),
    openGate(sector) {
      for (const m of gateMeshes[sector] ?? []) falling.push(m);
    },
    breakCrack(x, y) {
      const key = Math.floor(y / TILE) * GW + Math.floor(x / TILE);
      const m = cracks.get(key);
      if (m) {
        group.remove(m);
        cracks.delete(key);
      }
    },
    update(dt, x, z) {
      clock += dt;
      if (Math.abs(x - seenX) > 1 || Math.abs(z - seenZ) > 1) {
        seenX = x;
        seenZ = z;
        for (const c of chunks) c.m.visible = Math.abs(c.x - x) < VE_X + (CHUNK_W * TILE) / 2 && Math.abs(c.z - z) < VE_Z + (CHUNK_H * TILE) / 2;
      }
      poolMat.opacity = 0.24 + Math.sin(clock * 2) * 0.08;
      for (let i = 0; i < halos.length; i++) {
        const k = 4.4 + Math.sin(clock * 3 + i) * 0.8;
        halos[i].scale.set(k, k, 1);
      }
      for (let i = falling.length - 1; i >= 0; i--) {
        const m = falling[i];
        m.position.y -= dt * 2.2;
        m.updateMatrix();
        if (m.position.y < -(WALL_H + 0.4) / 2) {
          group.remove(m);
          falling.splice(i, 1);
        }
      }
      void UNIFORMS;
    },
  };
}

/** Una caja con el color en el vértice: [body] en los lados, [glow] en una banda que brilla. */
function boxGeo(w: number, h: number, d: number, body: number[], glow: number[]): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, 1, 5, 1).toNonIndexed();
  const pos = g.getAttribute('position');
  const colors = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i += 3) {
    // Cada triángulo entero de un color: las franjas alternadas brillan.
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3 / h + 0.5;
    const stripe = Math.floor(y * 5) % 2 === 1 && Math.abs(y - 0.5) < 0.49;
    for (let k = 0; k < 3; k++) {
      const c = stripe ? glow : body;
      colors.set([c[0], c[1], c[2], stripe ? 0 : 1], (i + k) * 4);
    }
  }
  g.setAttribute('aColor', new THREE.BufferAttribute(colors, 4));
  return g;
}
