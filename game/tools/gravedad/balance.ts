/**
 * Mide Gravedad con bots: cuántos llegan, hasta dónde y cuánto dura cada pista.
 *   node tools/gravedad/balance.ts [partidas]
 * Los bots no son personas: sirve para comparar un cambio contra otro.
 */
import { GravitySim, TICK } from '../../src/gravedad/sim.ts';
import { MAPS, COLORS } from '../../src/gravedad/protocol.ts';

const N = Number(process.argv[2]) || 30;
const SKILL = process.argv[3] ? Number(process.argv[3]) : -1;
const LIVES1 = process.argv[4] === '1';
console.log('mapa | llegan | % medio | segundos | caídas por bot');
for (const m of MAPS) {
  let arrived = 0, pct = 0, secs = 0, total = 0, falls = 0;
  for (let s = 1; s <= N; s++) {
    const seeds = [0, 1, 2, 3].map((i) => ({ id: -1 - i, name: 'B' + i, color: COLORS[i], bot: true }));
    const sim = new GravitySim(m.id, 'rondas', seeds, s * 7919);
    for (const r of sim.runners) { if (SKILL >= 0) r.botSkill = SKILL; if (LIVES1) r.lives = 1; }
    let guard = 0;
    while (!sim.finished && guard++ < 60 * 600) sim.step(TICK);
    secs += sim.time;
    for (const r of sim.runners) { total++; if (r.arrived) arrived++; pct += sim.percent(r.meters); falls += r.falls; }
  }
  console.log(`${m.id} | ${Math.round(100 * arrived / total)} % | ${Math.round(pct / total)} | ${Math.round(secs / N)} | ${(falls / total).toFixed(1)}`);
}
