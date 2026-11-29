/**
 * Mide el balance de Enjambre con partidas enteras jugadas por bots.
 *   node tools/enjambre/balance.ts            todas las combinaciones
 *   node tools/enjambre/balance.ts '[[4,"dificil"]]'
 * Dos bots: el "bueno" esquiva bichos, tiros y zonas marcadas; el "flojo" reacciona tarde y
 * no mira el piso. Un juego bien medido lo gana casi siempre el bueno en normal y casi nunca
 * el flojo en difícil.
 */
import { EnjambreSim } from '../../src/enjambre/sim.ts';
import { GW, GH, TILE, blocked, flowField } from '../../src/enjambre/map.ts';
const HE = ['dev', 'ops', 'data', 'sec'] as const;
const field = new Uint8Array(GW * GH), queue = new Int32Array(GW * GH);
const runs: [number, 'normal' | 'dificil' | 'pesadilla'][] = process.argv[2] ? JSON.parse(process.argv[2]) : [1, 2, 3, 4].flatMap((n) => (['normal', 'dificil', 'pesadilla'] as const).map((d) => [n, d] as [number, typeof d]));
const SEEDS = Array.from({ length: Number(process.argv[3]) || 4 }, (_, i) => i + 1);
console.log('jug dificultad bot | gana | minutos | caídas | sector | pelea de jefe (s) por sector | por jefe | dónde mueren');
for (const [n, diff] of runs) for (const flojo of [false, true]) {
  let wins = 0, stuck = 0, tSum = 0, dSum = 0, secSum = 0; const fights: number[][] = [[], [], [], []]; const byBoss: { [k: string]: number[] } = {}; const diedAt: { [k: string]: number } = {};
  for (const seed of SEEDS) {
    const sim = new EnjambreSim(diff, Array.from({ length: n }, (_, i) => ({ id: i + 1, name: 'J', color: i, hero: HE[i] })), seed);
    let downs = 0, sector = 0, bossAt = -1, maxE = 0, hasField = false;
    for (let i = 0; i < 30 * 60 * 40 && !sim.over && !sim.won; i++) {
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
      sim.step(1 / 30);
      for (const e of sim.events) if (e.t === 'down') downs++;
      sim.events.length = 0;
      maxE = Math.max(maxE, sim.enemyCount);
      if (sim.bossUp && bossAt < 0) bossAt = sim.time;
      if (sim.sector !== sector || (sim.won && bossAt >= 0)) { fights[sector].push(sim.time - bossAt); (byBoss[sim.bossKinds[sector]] = byBoss[sim.bossKinds[sector]] || []).push(sim.time - bossAt); sector = sim.sector; bossAt = -1; }
      if (sim.pick) for (const p of sim.players) sim.choose(p.id, 0);
    }
    if (sim.won) wins++; else if (!sim.over) stuck++;
    if (sim.over) { const w = sim.bossUp ? sim.bossKinds[sim.sector] : `sector${sim.sector + 1}`; diedAt[w] = (diedAt[w] || 0) + 1; }
    tSum += sim.time; dSum += downs; secSum += sim.sector + (sim.won ? 1 : 0);
  }
  const avg = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : '-');
  console.log(`${n} ${diff} ${flojo ? 'flojo' : 'bueno'} | ${wins}/${SEEDS.length}${stuck ? ` (${stuck} trabadas)` : ''} | ${(tSum / SEEDS.length / 60).toFixed(1)} | ${(dSum / SEEDS.length).toFixed(1)} | ${(secSum / SEEDS.length).toFixed(1)} | ${fights.map(avg).join(' ')} | ${Object.keys(byBoss).sort().map((k) => `${k}:${avg(byBoss[k])}`).join(' ')} | muere en ${Object.keys(diedAt).sort().map((k) => `${k}:${diedAt[k]}`).join(' ') || '-'}`);
}
