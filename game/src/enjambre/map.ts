/**
 * El mapa de Enjambre: cuatro sectores de un datacenter en un cuadrado de 2×2, unidos por compuertas que
 * abre el jefe de cada uno. Es una grilla de baldosas: chocar contra una pared es mirar una celda.
 */

export const TILE = 2;
export const SW = 44;
export const SH = 28;
export const GW = SW * 2;
export const GH = SH * 2;

export const FLOOR = 0;
export const WALL = 1;
/** Una compuerta cerrada. Se abre al caer el jefe del sector que la cuida. */
export const GATE = 2;
/** Una pared rajada: se rompe atravesándola con el esquive y esconde un cuarto. */
export const CRACK = 3;
/** Un charco de refrigerante: frena a quien lo pisa. */
export const POOL = 4;

export type PoiKind = 'cofre' | 'terminal' | 'pato' | 'cafe' | 'e404';

export interface Poi {
  kind: PoiKind;
  sector: number;
  x: number;
  y: number;
  used: boolean;
}

export interface GameMap {
  tiles: Uint8Array;
  /** De qué sector es cada compuerta, por celda. */
  gateOf: Int8Array;
  spawn: { x: number; y: number };
  boss: { x: number; y: number }[];
  pois: Poi[];
}

/** La esquina de cada sector, en baldosas. El orden es el del recorrido: una herradura. */
export const ORIGIN: readonly (readonly [number, number])[] = [[0, 0], [SW, 0], [SW, SH], [0, SH]];

export function sectorAt(x: number, y: number): number {
  const right = x >= SW * TILE;
  const low = y >= SH * TILE;
  return low ? (right ? 2 : 3) : right ? 1 : 0;
}

export function buildMap(): GameMap {
  const tiles = new Uint8Array(GW * GH);
  const gateOf = new Int8Array(GW * GH).fill(-1);
  const pois: Poi[] = [];
  const boss: { x: number; y: number }[] = [];
  const center = (tx: number, ty: number) => ({ x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE });

  for (let s = 0; s < 4; s++) {
    const ox = ORIGIN[s][0];
    const oy = ORIGIN[s][1];
    const set = (x: number, y: number, v: number) => {
      if (x >= 0 && y >= 0 && x < SW && y < SH) tiles[(oy + y) * GW + ox + x] = v;
    };
    const rect = (x: number, y: number, w: number, h: number, v: number) => {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, v);
    };
    /** Un cuarto escondido de 3×3 dentro de un bloque de 5×5, con la raja mirando a [side]. */
    const vault = (x: number, y: number, side: 'n' | 's' | 'e' | 'w', kind: PoiKind) => {
      rect(x, y, 5, 5, WALL);
      rect(x + 1, y + 1, 3, 3, FLOOR);
      if (side === 'n') set(x + 2, y, CRACK);
      else if (side === 's') set(x + 2, y + 4, CRACK);
      else if (side === 'w') set(x, y + 2, CRACK);
      else set(x + 4, y + 2, CRACK);
      const c = center(ox + x + 2, oy + y + 2);
      pois.push({ kind, sector: s, x: c.x, y: c.y, used: false });
    };
    const poi = (kind: PoiKind, x: number, y: number) => {
      const c = center(ox + x, oy + y);
      pois.push({ kind, sector: s, x: c.x, y: c.y, used: false });
    };

    rect(0, 0, SW, 1, WALL);
    rect(0, SH - 1, SW, 1, WALL);
    rect(0, 0, 1, SH, WALL);
    rect(SW - 1, 0, 1, SH, WALL);

    if (s === 0) {
      // Sala de racks: dos bancos dejan un pasillo de servicio ancho con cruces cada seis baldosas.
      for (const x of [9, 15, 21, 27]) {
        rect(x, 3, 2, x === 21 ? 4 : 6, WALL);
        rect(x, 18, 2, x === 9 ? 5 : 7, WALL);
      }
      // Los racks cortos crean cobertura lateral y dos líneas de avance hacia Null Pointer.
      rect(13, 12, 4, 2, WALL);
      rect(23, 14, 4, 2, WALL);
      vault(1, 21, 'e', 'cofre');
      vault(18, 1, 's', 'cofre');
      poi('terminal', 30, 24);
      poi('cafe', 3, 3);
      boss.push(center(ox + 36, oy + 13));
    } else if (s === 1) {
      // Refrigeración: dos serpentines con un paso seco al centro y retornos por el perímetro.
      rect(6, 5, 10, 2, WALL);
      rect(14, 7, 2, 4, WALL);
      rect(20, 5, 13, 2, WALL);
      rect(31, 7, 2, 5, WALL);
      rect(7, 14, 12, 2, WALL);
      rect(7, 16, 2, 4, WALL);
      rect(16, 20, 10, 2, WALL);
      rect(25, 12, 3, 2, WALL);
      rect(9, 8, 4, 4, POOL);
      rect(22, 8, 7, 3, POOL);
      rect(10, 17, 6, 3, POOL);
      rect(28, 13, 6, 3, POOL);
      vault(38, 1, 'w', 'cofre');
      vault(1, 22, 'n', 'pato');
      poi('cafe', 40, 10);
      boss.push(center(ox + 33, oy + 21));
    } else if (s === 2) {
      // Núcleo de red: la entrada abre al nodo, rodeado por cuatro bancos de conmutadores en L.
      // Los cruces anchos y el anillo exterior permiten rodear el nodo en ambas direcciones.
      rect(8, 6, 9, 2, WALL);
      rect(8, 8, 2, 3, WALL);
      rect(27, 6, 9, 2, WALL);
      rect(34, 8, 2, 3, WALL);
      rect(8, 20, 9, 2, WALL);
      rect(8, 17, 2, 3, WALL);
      rect(27, 20, 9, 2, WALL);
      rect(34, 17, 2, 3, WALL);
      vault(38, 22, 'w', 'e404');
      vault(1, 1, 'e', 'cofre');
      poi('terminal', 3, 24);
      poi('cafe', 40, 3);
      boss.push(center(ox + 22, oy + 14));
    } else {
      // El kernel: nave central y dos galerías laterales con pilares en pares.
      for (const x of [9, 20, 31]) {
        rect(x, 5, 3, 2, WALL);
        rect(x, 21, 3, 2, WALL);
      }
      rect(31, 10, 3, 2, WALL);
      rect(31, 16, 3, 2, WALL);
      vault(38, 1, 's', 'cofre');
      vault(1, 22, 'e', 'cofre');
      poi('cafe', 40, 24);
      boss.push(center(ox + 12, oy + 13));
    }
  }

  const gate = (sector: number, x: number, y: number, w: number, h: number) => {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        tiles[j * GW + i] = GATE;
        gateOf[j * GW + i] = sector;
      }
    }
  };
  gate(0, SW - 1, 12, 2, 4);
  gate(1, SW + 20, SH - 1, 4, 2);
  gate(2, SW - 1, SH + 12, 2, 4);

  return { tiles, gateOf, spawn: center(5, 13), boss, pois };
}

export function tileAt(map: GameMap, x: number, y: number): number {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (tx < 0 || ty < 0 || tx >= GW || ty >= GH) return WALL;
  return map.tiles[ty * GW + tx];
}

export function solid(tile: number): boolean {
  return tile === WALL || tile === GATE || tile === CRACK;
}

/** Si un círculo de radio [r] en (x, y) toca una pared. */
export function blocked(map: GameMap, x: number, y: number, r: number): boolean {
  return solid(tileAt(map, x - r, y - r)) || solid(tileAt(map, x + r, y - r)) || solid(tileAt(map, x - r, y + r)) || solid(tileAt(map, x + r, y + r));
}

export function openGate(map: GameMap, sector: number): void {
  for (let i = 0; i < map.tiles.length; i++) {
    if (map.gateOf[i] === sector) map.tiles[i] = FLOOR;
  }
}

/** Rompe las paredes rajadas que toca el círculo. Devuelve dónde rompió, o `null`. */
export function breakCrack(map: GameMap, x: number, y: number, r: number): { x: number; y: number } | null {
  const x0 = Math.floor((x - r) / TILE);
  const x1 = Math.floor((x + r) / TILE);
  const y0 = Math.floor((y - r) / TILE);
  const y1 = Math.floor((y + r) / TILE);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (tx < 0 || ty < 0 || tx >= GW || ty >= GH) continue;
      if (map.tiles[ty * GW + tx] === CRACK) {
        map.tiles[ty * GW + tx] = FLOOR;
        return { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE };
      }
    }
  }
  return null;
}

/**
 * La distancia en pasos de cada baldosa a (x, y), sin cruzar paredes. Los bichos bajan por este campo
 * para rodear los racks en vez de trabarse contra ellos. Lo que queda a más de [reach] pasos vale 255.
 */
export function flowField(map: GameMap, x: number, y: number, out: Uint8Array, queue: Int32Array, reach = 40): void {
  out.fill(255);
  const sx = Math.floor(x / TILE);
  const sy = Math.floor(y / TILE);
  if (sx < 0 || sy < 0 || sx >= GW || sy >= GH) return;
  let head = 0;
  let tail = 0;
  out[sy * GW + sx] = 0;
  queue[tail++] = sy * GW + sx;
  while (head < tail) {
    const at = queue[head++];
    const d = out[at];
    if (d >= reach) continue;
    const ax = at % GW;
    const ay = (at - ax) / GW;
    for (let k = 0; k < 4; k++) {
      const nx = ax + (k === 0 ? 1 : k === 1 ? -1 : 0);
      const ny = ay + (k === 2 ? 1 : k === 3 ? -1 : 0);
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const n = ny * GW + nx;
      if (out[n] !== 255 || solid(map.tiles[n])) continue;
      out[n] = d + 1;
      queue[tail++] = n;
    }
  }
}
