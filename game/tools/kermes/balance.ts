/**
 * Juega noches enteras con los muñecos del club y cuenta quién gana y cuánto dura cada puesto:
 *
 *   node tools/kermes/balance.ts [noches por caso]
 *
 * Cada muñeco tiene una habilidad fija (ver BOT_SKILL en night.ts). Sirve para comparar: un puesto donde
 * siempre gana el más fino no deja remontar, y uno donde gana cualquiera es una moneda.
 */
import { Night } from '../../src/kermes/night.ts';
import { FLASHES, GAMES, LENGTHS } from '../../src/kermes/protocol.ts';

const NIGHTS = Number(process.argv[2]) || 150;
const SKILL = [0.75, 0.45, 0.6, 0.3, 0.85, 0.5, 0.65, 0.4];
const pad = (v: string | number, n: number) => String(v).padStart(n);

const PLAN = LENGTHS[1].plan;
console.log(`Noches normales (${PLAN}), ${NIGHTS} por caso.\n`);
console.log('jug | noche | gana el más fino | gana el más flojo | 1° con fichas | último | robos');
for (const n of [2, 3, 4, 6, 8]) {
  let minutes = 0;
  let bestWins = 0;
  let worstWins = 0;
  let top = 0;
  let low = 0;
  let steals = 0;
  const skills = SKILL.slice(0, n);
  const best = skills.indexOf(Math.max(...skills));
  const worst = skills.indexOf(Math.min(...skills));
  for (let k = 0; k < NIGHTS; k++) {
    const night = new Night(Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `B${i}`, bot: true })), PLAN, 1000 + k * 7 + n);
    let t = 0;
    while (night.phase !== 'podium' && t < 3600) { night.step(1 / 30); t += 1 / 30; if (night.game) night.game.events.length = 0; }
    minutes += t / 60;
    const order = night.standing();
    if (order[0] === best) bestWins++;
    if (order[0] === worst) worstWins++;
    top += night.seats[order[0]].chips;
    low += night.seats[order[n - 1]].chips;
    steals += night.seats.reduce((a, s) => a + s.tally.robos, 0);
  }
  console.log(`${pad(n, 3)} | ${pad((minutes / NIGHTS).toFixed(1), 4)}m | ${pad(Math.round((bestWins / NIGHTS) * 100), 15)}% | ${pad(Math.round((worstWins / NIGHTS) * 100), 16)}% | ${pad((top / NIGHTS).toFixed(1), 13)} | ${pad((low / NIGHTS).toFixed(1), 6)} | ${pad((steals / NIGHTS).toFixed(1), 5)}`);
}

console.log('\nPor puesto, con 4 jugadores: cuánto dura y cuántas veces lo gana cada uno (de más fino a más flojo).');
for (const g of [...GAMES, ...FLASHES]) {
  const wins = [0, 0, 0, 0];
  let secs = 0;
  const ROUNDS = NIGHTS * 2;
  for (let k = 0; k < ROUNDS; k++) {
    const night = new Night([0, 1, 2, 3].map((i) => ({ id: i + 1, name: `B${i}`, bot: true })), g.seconds < 20 ? 'rp' : 'pp', 500 + k * 13);
    night.force = g.id;
    // El primer paso se sorteó antes de poder fijarlo: vale desde el que ya salió con el puesto que se mide.
    let t = 0;
    while (night.gameId !== g.id && t < 40) { night.at = -1; night.nextStep(); t++; }
    t = 0;
    while (t < 300 && night.phase !== 'score') {
      night.step(1 / 30);
      if (night.phase === 'play') secs += 1 / 30;
      if (night.game) night.game.events.length = 0;
      t += 1 / 30;
    }
    const row = night.rows.find((r) => r.place === 0);
    if (row) wins[row.id - 1]++;
  }
  const bySkill = [0, 2, 1, 3].map((i) => `${Math.round((wins[i] / ROUNDS) * 100)}%`);
  console.log(`${g.name.padEnd(20)} ${pad((secs / ROUNDS).toFixed(0), 3)} s   ${bySkill.join('  ')}`);
}
