import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CRACK, FLOOR, GATE, GH, GW, ORIGIN, SH, SW, TILE, WALL, buildMap, openGate, sectorAt, tileAt } from './map.ts';

/** Las baldosas a las que se llega caminando desde la salida, con las compuertas y rajas que se indiquen abiertas. */
function reach(open: (tile: number) => boolean, map = buildMap()): { map: ReturnType<typeof buildMap>; seen: Uint8Array } {
  const seen = new Uint8Array(GW * GH);
  const start = Math.floor(map.spawn.y / TILE) * GW + Math.floor(map.spawn.x / TILE);
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const at = stack.pop()!;
    const col = at % GW;
    const neighbors = [at + GW, at - GW];
    if (col + 1 < GW) neighbors.push(at + 1);
    if (col > 0) neighbors.push(at - 1);
    for (const n of neighbors) {
      if (n < 0 || n >= GW * GH || seen[n]) continue;
      const t = map.tiles[n];
      if (t === WALL || !open(t)) continue;
      seen[n] = 1;
      stack.push(n);
    }
  }
  return { map, seen };
}
const at = (x: number, y: number) => Math.floor(y / TILE) * GW + Math.floor(x / TILE);

test('con todo abierto se llega a los cuatro jefes y a cada secreto', () => {
  const { map, seen } = reach(() => true);
  map.boss.forEach((b, s) => {
    assert.equal(seen[at(b.x, b.y)], 1, `jefe del sector ${s}`);
    assert.equal(sectorAt(b.x, b.y), s);
  });
  for (const p of map.pois) assert.equal(seen[at(p.x, p.y)], 1, `${p.kind} del sector ${p.sector}`);
});

test('sin vencer al jefe no se sale del primer sector', () => {
  const { map, seen } = reach((t) => t !== GATE);
  assert.equal(seen[at(map.boss[0].x, map.boss[0].y)], 1);
  assert.equal(seen[at(map.boss[1].x, map.boss[1].y)], 0);
});

test('los cuartos escondidos no se alcanzan sin romper la raja', () => {
  const { map, seen } = reach((t) => t !== CRACK);
  const hidden = map.pois.filter((p) => p.kind === 'cofre' || p.kind === 'pato' || p.kind === 'e404');
  assert.ok(hidden.length >= 7);
  for (const p of hidden) assert.equal(seen[at(p.x, p.y)], 0, `${p.kind} del sector ${p.sector}`);
});

test('abrir una compuerta deja pasar solo al sector que sigue', () => {
  const map = buildMap();
  openGate(map, 0);
  let gates = 0;
  for (let i = 0; i < map.tiles.length; i++) if (map.tiles[i] === GATE) gates++;
  assert.equal(gates, 16);
});

test('cada compuerta habilita al siguiente jefe y mantiene cerrados los demás sectores', () => {
  const map = buildMap();
  for (let unlocked = 0; unlocked < map.boss.length; unlocked++) {
    const { seen } = reach((tile) => tile === FLOOR, map);
    map.boss.forEach((boss, sector) => {
      assert.equal(seen[at(boss.x, boss.y)], Number(sector <= unlocked), `jefe del sector ${sector}`);
    });
    openGate(map, unlocked);
  }
});

test('cada jefe tiene una zona seca despejada para maniobrar y ubicar nodos', () => {
  const map = buildMap();
  map.boss.forEach(({ x, y }, sector) => {
    for (let dy = -8; dy <= 8; dy += TILE) {
      for (let dx = -8; dx <= 8; dx += TILE) {
        assert.equal(tileAt(map, x + dx, y + dy), FLOOR, `sector ${sector}: ${dx}, ${dy}`);
      }
    }
  });
});

test('cada sector permite avanzar por cualquiera de los lados del corredor central', () => {
  const sections = [
    { axis: 'x', crossing: 21, split: 14 },
    { axis: 'y', crossing: 18, split: 22 },
    { axis: 'y', crossing: 10, split: 22 },
    { axis: 'x', crossing: 25, split: 14 },
  ];
  sections.forEach(({ axis, crossing, split }, sector) => {
    const [ox, oy] = ORIGIN[sector];
    for (const firstSideClosed of [true, false]) {
      const map = buildMap();
      for (let gate = 0; gate < sector; gate++) openGate(map, gate);
      const span = axis === 'x' ? SH : SW;
      for (let i = 1; i < span - 1; i++) {
        if ((i < split) !== firstSideClosed) continue;
        const [x, y] = axis === 'x' ? [ox + crossing, oy + i] : [ox + i, oy + crossing];
        map.tiles[y * GW + x] = WALL;
      }

      const destination = sector === 3
        ? map.pois.find((poi) => poi.sector === 3 && poi.kind === 'cafe')!
        : map.boss[sector];
      const { seen } = reach((tile) => tile === FLOOR, map);
      assert.equal(seen[at(destination.x, destination.y)], 1, `sector ${sector}, cierre del primer lado: ${firstSideClosed}`);
    }
  });
});
