import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CRACK, GATE, GH, GW, TILE, WALL, buildMap, openGate, sectorAt } from './map.ts';

/** Las baldosas a las que se llega caminando desde la salida, con las compuertas y rajas que se indiquen abiertas. */
function reach(open: (tile: number) => boolean): { map: ReturnType<typeof buildMap>; seen: Uint8Array } {
  const map = buildMap();
  const seen = new Uint8Array(GW * GH);
  const start = Math.floor(map.spawn.y / TILE) * GW + Math.floor(map.spawn.x / TILE);
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const at = stack.pop()!;
    for (const n of [at + 1, at - 1, at + GW, at - GW]) {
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
