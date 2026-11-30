/**
 * Un jugador automático para medir el balance (tools/enjambre/balance.ts) y para mirar partidas enteras en la compu
 * (?demo&bot). El "bueno" esquiva bichos, tiros y zonas marcadas; el "flojo" reacciona tarde y no mira el piso.
 */
import type { EnjambreSim } from './sim.ts';
import { GW, GH, TILE, blocked, flowField } from './map.ts';

const field = new Uint8Array(GW * GH), queue = new Int32Array(GW * GH);
let hasField = false;

/** Mueve a todos los jugadores un paso; `i` es el número de paso de la partida. */
export function drive(sim: EnjambreSim, i: number, flojo = false): void {
  const goal = sim.goal();
  if (i % 15 === 0) { hasField = !!goal; if (goal) flowField(sim.map, goal.x, goal.y, field, queue, 250); }
  for (const p of sim.players) {
    if (p.downed) continue;
    if (flojo && (i + p.id * 3) % 12 !== 0) continue;
    const k = sim.query(p.x, p.y, 7);
    const near = Array.from(sim.near.slice(0, k));
    const mate = sim.players.find((o) => o.downed);
    let bx = 0, by = 0, bs = -1e9;
    for (let a = 0; a < 16; a++) {
      const dx = Math.cos(a / 16 * Math.PI * 2), dy = Math.sin(a / 16 * Math.PI * 2);
      const x = p.x + dx * 1.6, y = p.y + dy * 1.6;
      if (blocked(sim.map, p.x + dx * 0.5, p.y + dy * 0.5, 0.45) || blocked(sim.map, x, y, 0.45)) continue;
      let s = 0;
      for (const q of near) { const e = sim.enemies[q]; const d = Math.max(0.3, Math.hypot(x - e.x, y - e.y) - e.r); s -= (e.boss ? 10 : 2) / (d * d); }
      for (const f of sim.foeShots) if (f.alive) { const d = Math.max(0.3, Math.hypot(x - (f.x + f.vx * 0.25), y - (f.y + f.vy * 0.25))); if (d < 3) s -= 4 / (d * d); }
      if (!flojo) for (const h of sim.hazards) if (h.alive && Math.hypot(x - h.x, y - h.y) < h.r + 0.6) s -= 8;
      let best = 10, gs = 0;
      for (const g of sim.gems) if (g.alive) { const d0 = Math.hypot(g.x - p.x, g.y - p.y); if (d0 < best) { best = d0; gs = d0 - Math.hypot(g.x - x, g.y - y); } }
      s += gs * 0.25;
      if (mate) s += (Math.hypot(mate.x - p.x, mate.y - p.y) - Math.hypot(mate.x - x, mate.y - y)) * 0.8;
      else if (goal && hasField) {
        const here = field[Math.floor(p.y / TILE) * GW + Math.floor(p.x / TILE)], there = field[Math.floor(y / TILE) * GW + Math.floor(x / TILE)];
        if (here > 4) s += (here - there) * 0.5;
      }
      if (s > bs) { bs = s; bx = dx; by = dy; }
    }
    sim.setInput(p.id, bx, by, !flojo && bs < -6 && i % 10 === 0, p.ult >= 1 && k > 5);
  }
}
