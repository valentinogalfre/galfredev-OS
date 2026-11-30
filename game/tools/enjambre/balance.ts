/**
 * Mide el balance de Enjambre con partidas enteras jugadas por bots.
 *   node tools/enjambre/balance.ts            todas las combinaciones
 *   node tools/enjambre/balance.ts '[[4,"dificil"]]'
 * Dos bots: el "bueno" esquiva bichos, tiros y zonas marcadas; el "flojo" reacciona tarde y
 * no mira el piso. Un juego bien medido lo gana casi siempre el bueno en normal y casi nunca
 * el flojo en difícil.
 */
import { EnjambreSim } from '../../src/enjambre/sim.ts';
import { drive } from '../../src/enjambre/bot.ts';
const HE = ['dev', 'ops', 'data', 'sec'] as const;
const runs: [number, 'normal' | 'dificil' | 'pesadilla'][] = process.argv[2] ? JSON.parse(process.argv[2]) : [1, 2, 3, 4].flatMap((n) => (['normal', 'dificil', 'pesadilla'] as const).map((d) => [n, d] as [number, typeof d]));
const SEEDS = Array.from({ length: Number(process.argv[3]) || 4 }, (_, i) => i + 1);
console.log('jug dificultad bot | gana | minutos | caídas | sector | pelea de jefe (s) por sector | por jefe | dónde mueren');
for (const [n, diff] of runs) for (const flojo of [false, true]) {
  let wins = 0, stuck = 0, tSum = 0, dSum = 0, secSum = 0; const fights: number[][] = [[], [], [], []]; const byBoss: { [k: string]: number[] } = {}; const diedAt: { [k: string]: number } = {};
  for (const seed of SEEDS) {
    const sim = new EnjambreSim(diff, Array.from({ length: n }, (_, i) => ({ id: i + 1, name: 'J', color: i, hero: HE[i] })), seed);
    let downs = 0, sector = 0, bossAt = -1, maxE = 0;
    for (let i = 0; i < 30 * 60 * 40 && !sim.over && !sim.won; i++) {
      drive(sim, i, flojo);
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
