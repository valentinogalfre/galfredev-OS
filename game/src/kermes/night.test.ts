import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeGame } from './puestos/armar.ts';
import { BOMBA, Bomba } from './puestos/bomba.ts';
import { Chocadores } from './puestos/chocadores.ts';
import { CIGARRILLO, Cigarrillo } from './puestos/cigarrillo.ts';
import { Cinchada } from './puestos/cinchada.ts';
import { Cuantos } from './puestos/cuantos.ts';
import { Globo } from './puestos/globo.ts';
import { LAG } from './puestos/juego.ts';
import { Latas } from './puestos/latas.ts';
import { MARTILLO, Martillo } from './puestos/martillo.ts';
import { Patos } from './puestos/patos.ts';
import { RELOJ, Reloj } from './puestos/reloj.ts';
import { HOYOS, SAPO, Sapo, fuerzaPara } from './puestos/sapo.ts';
import { Sillas } from './puestos/sillas.ts';
import { SORTIJA, Sortija } from './puestos/sortija.ts';
import { Tortazo } from './puestos/tortazo.ts';
import { Night, TIMES } from './night.ts';
import { CHAPTERS, COSMETICS, FLASHES, GAMES, LENGTHS, PRIZES, chapterAt, cleanLook, emptyStats, payout, standsIn, type GameId } from './protocol.ts';

const DT = 1 / 30;
const bots = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `B${i + 1}`, bot: true }));
const people = (n: number, knows = GAMES.map((g) => g.id as string)) => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: String.fromCharCode(65 + i), bot: false, knows }));
function runNight(n: number, plan: string, seed: number): Night {
  const night = new Night(bots(n), plan, seed);
  for (let i = 0; i < 30 * 60 * 40 && night.phase !== 'podium'; i++) night.step(DT);
  return night;
}
function until(night: Night, phase: string): void {
  for (let i = 0; i < 30 * 600 && night.phase !== phase; i++) night.step(DT);
  assert.equal(night.phase, phase);
}

test('cada puesto termina solo y deja un puntaje por asiento, de 2 a 8 jugadores', () => {
  for (const g of [...GAMES, ...FLASHES]) {
    for (const n of [2, 4, 8]) {
      const game = makeGame(g.id, n, 7 + n);
      for (let i = 0; i < 30 * 120 && !game.done; i++) {
        for (let s = 0; s < n; s++) game.bot(s, 0.6, DT);
        game.step(DT);
      }
      assert.ok(game.done, `${g.id} con ${n} no terminó`);
      assert.ok(game.time <= g.seconds + 0.1, `${g.id} se pasó del reloj`);
      assert.equal(game.score.length, n);
      assert.ok(game.score.every((v) => Number.isFinite(v)));
      assert.ok(new Set(game.score).size > 1 || g.id === 'martillo' || g.id === 'globo', `${g.id} con ${n}: todos empatados`);
    }
  }
});

test('latas: la dorada vale tres y tira las que sostiene', () => {
  const g = new Latas(2, 1);
  g.cx[0] = g.cans[1].x;
  g.cy[0] = g.cans[1].y;
  g.tap(0, 0);
  for (let i = 0; i < 30; i++) g.step(DT);
  // Dorada (3) + las dos del medio (2) + la de arriba (1).
  assert.equal(g.score[0], 6);
  assert.equal(g.feats[0], 1);
  assert.equal(g.cans.slice(0, 6).filter((c) => c.up).length, 2);
});

test('latas: seis pelotas por tanda y después recarga', () => {
  const g = new Latas(1, 1);
  g.cy[0] = 3.4;
  g.cx[0] = -2;
  for (let i = 0; i < 9; i++) g.tap(0, 0);
  assert.equal(g.balls[0], 0);
  for (let i = 0; i < 90; i++) g.step(DT);
  assert.equal(g.balls[0], 6);
});

test('martillo: son tres golpes y suman todos', () => {
  const g = new Martillo(1, 3);
  let sum = 0;
  for (let k = 0; k < 3; k++) {
    g.tap(0, 0);
    sum += Math.round(g.last[0] * 100) + (g.bell[0] ? MARTILLO.BONUS : 0);
    assert.equal(g.score[0], sum);
    for (let i = 0; i < 60; i++) g.step(DT);
  }
  g.tap(0, 0);
  assert.equal(g.score[0], sum, 'no hay cuarto golpe');
  assert.ok(g.done);
});

test('chocadores: el que se cae queda afuera y el último en pie gana', () => {
  const g = new Chocadores(2, 1);
  g.setInput(0, 1, 0, false);
  for (let i = 0; i < 30 * 20 && !g.done; i++) { g.cars[1].x = 0; g.cars[1].y = 3; g.cars[1].vx = 0; g.cars[1].vy = 0; g.step(DT); }
  assert.ok(g.done);
  assert.equal(g.alive[0], false);
  assert.ok(g.score[1] > g.score[0]);
});

test('chocadores: el que se cayó tira agua desde afuera y el que la pisa patina', () => {
  const run = (wet: boolean) => {
    const g = new Chocadores(3, 1);
    g.cars[0].x = 30;
    g.step(DT);
    assert.equal(g.alive[0], false);
    for (let i = 0; i < 90; i++) { g.cars.forEach((c, k) => { if (k) { c.x = k * 3 - 4.5; c.y = 0; c.vx = c.vy = 0; } }); g.step(DT); }
    g.aim[0].x = -1.5; g.aim[0].y = 0;
    if (wet) g.tap(0, 0);
    assert.equal(g.soap.length, wet ? 1 : 0);
    if (wet) { g.tap(0, 0); assert.equal(g.soap.length, 1, 'el balde tarda en llenarse'); }
    for (let i = 0; i < 24; i++) { g.cars[1].x = -1.5; g.cars[1].y = 0; g.cars[1].vx = 0; g.step(DT); }
    assert.equal(g.slips(g.cars[1]), wet);
    g.setInput(1, 0, 1, false);
    for (let i = 0; i < 12; i++) g.step(DT);
    return g.cars[1].vy;
  };
  assert.ok(run(true) < run(false) * 0.6);
});

test('patos: el dorado suma cinco, el negro resta dos y el pato cambia de lugar', () => {
  const g = new Patos(1, 5);
  assert.equal(g.ducks[9].val, -2);
  const d = g.ducks[0];
  const slot = d.slot;
  for (let i = 0; i < 30 * 8 && d.state === 'agua'; i++) {
    g.rod[0] = g.angleOf(d) + 0.01;
    g.setInput(0, 0, 0, true);
    g.step(DT);
  }
  assert.equal(g.score[0], 5);
  g.setInput(0, 0, 0, false);
  for (let i = 0; i < 30 * 4; i++) g.step(DT);
  assert.equal(d.state, 'agua');
  assert.notEqual(d.slot, slot);
});

test('sillas: tocar con música hace tropezar; siempre queda uno menos', () => {
  const g = new Sillas(3, 2);
  for (let i = 0; i < 60 && g.state !== 'musica'; i++) g.step(DT);
  g.tap(0, 0);
  assert.ok(g.stumble[0] > 0);
  let alive = 3;
  for (let i = 0; i < 30 * 70 && !g.done; i++) {
    g.step(DT);
    const now = g.alive.filter(Boolean).length;
    assert.ok(now === alive || now === alive - 1);
    alive = now;
  }
  assert.ok(g.done);
  assert.equal(alive, 1);
});

test('sillas: el que quedó afuera corta la música de mentira, de a uno y con respiro', () => {
  const g = new Sillas(4, 2);
  while (g.alive.every(Boolean)) g.step(DT);
  const out = g.alive.indexOf(false);
  while (g.state !== 'musica') g.step(DT);
  g.tap(out, 0);
  assert.equal(g.state, 'musica', 'recién arrancó: todavía no se puede');
  let cuts = 0;
  for (let i = 0; i < 30 * 6 && !cuts; i++) { g.step(DT); if (g.state === 'musica') { g.tap(out, 0); if ((g.state as string) === 'falsa') cuts++; } }
  if (!cuts) return;
  const s = g.alive.findIndex((a, k) => a && g.seat[k] < 0);
  g.tap(s, 0);
  assert.ok(g.stumble[s] > 0, 'el apurado tropieza');
  assert.ok(g.cut[out] > 0);
});

test('sortija: en la ventana suma, fuera de la ventana deja sin mano', () => {
  const g = new Sortija(1, 4);
  g.tap(0, 0);
  assert.equal(g.noHand[0] as number, 1);
  assert.equal(g.score[0], 0);
  let grabbed = 0;
  for (let i = 0; i < 30 * 50 && !g.done; i++) {
    g.step(DT);
    if ((g.noHand[0] as number) === 0 && Math.abs(g.off(0)) < 0.05 && g.armOut()) { const b = g.score[0]; g.tap(0, 0); if (g.score[0] > b) grabbed++; }
  }
  assert.ok(grabbed >= 5);
  assert.ok(g.score[0] >= grabbed * SORTIJA.RING);
});

// --- Los puestos nuevos ---
test('cigarrillo: apretar es caminar, y el que se mueve cuando mira vuelve para atrás', () => {
  const g = new Cigarrillo(3, 4);
  g.setInput(0, 0, 0, true);
  g.setInput(1, 0, 0, true);
  while (g.state === 'canta') g.step(DT);
  const before = g.at[0];
  assert.ok(before > 3, 'en la primera canción se avanza');
  g.setInput(1, 0, 0, false);
  while (g.state !== 'vuelve') g.step(DT);
  assert.ok(g.at[0] < before, 'al que siguió caminando lo mandan para atrás');
  assert.ok(g.at[1] >= before - 0.01, 'el que soltó a tiempo no pierde nada');
  assert.equal(g.at[2], 0);
});

test('cigarrillo: el celular delata al que soltó el botón pero no se quedó quieto', () => {
  const g = new Cigarrillo(2, 4);
  g.setInput(0, 0, 0, true);
  while (g.state !== 'gira') g.step(DT);
  g.setInput(0, 0, 0, false, true);
  while ((g.state as string) !== 'vuelve') g.step(DT);
  assert.ok(g.caught[0] > 0 || g.at[0] < 3);
  assert.ok(g.time < CIGARRILLO.FAR);
});

test('sapo: cada hoyo paga lo suyo, la boca del sapo paga diez y son seis fichas', () => {
  const g = new Sapo(1, 6);
  const wait = (s: number) => { for (let t = 0; t < s; t += DT) g.step(DT); };
  let sum = 0;
  for (const h of [HOYOS[1], HOYOS[3]]) { g.tap(0, 0, h.x, fuerzaPara(h.y)); wait(1); sum += h.val; assert.equal(g.score[0], sum); }
  g.tap(0, 0, g.frogAt(g.time + SAPO.FLY), fuerzaPara(g.frogY));
  wait(1);
  assert.equal(g.score[0], sum + SAPO.FROG);
  assert.equal(g.feats[0], 1);
  for (let i = 0; i < 6; i++) { g.tap(0, 0, 3, 0); wait(1); }
  assert.equal(g.tokens[0], 0);
  assert.equal(g.score[0], sum + SAPO.FROG, 'afuera no suma');
  assert.ok(g.done, 'sin fichas se termina');
});

test('cinchada: el que tira con el bombo le gana al que aporrea', () => {
  const g = new Cinchada(2, 3);
  const fine = 0, wild = 1;
  let beat = 0;
  for (let i = 0; i < 60 * 60 && !g.done; i++) {
    if (g.beat !== beat && g.time - g.prev >= LAG - 1 / 120) { beat = g.beat; g.tap(fine); }
    if (i % 8 === 0) g.tap(wild);
    g.step(1 / 60);
  }
  assert.ok(g.done);
  assert.ok(g.score[fine] > g.score[wild]);
  assert.equal(g.rounds[g.side[fine] < 0 ? 0 : 1], 2, 'gana al mejor de tres');
});

test('cinchada: con equipos desparejos pesa lo mismo cada lado', () => {
  const g = new Cinchada(5, 9);
  const count = [g.side.filter((v) => v < 0).length, g.side.filter((v) => v > 0).length].sort();
  assert.deepEqual(count, [2, 3]);
  while (g.state !== 'tira') g.step(DT);
  for (let s = 0; s < 5; s++) g.tap(s);
  assert.ok(Math.abs(g.vel) < 1e-9, 'todos a la vez no mueven la soga');
});

test('bomba: el que la tiene suma, pasarla la saca de la mano y al que le revienta pierde', () => {
  const g = new Bomba(3, 8);
  while (g.state !== 'mano') g.step(DT);
  const first = g.who, other = (first + 1) % 3;
  g.tap(other, first);
  assert.equal(g.who, first, 'solo la pasa quien la tiene');
  for (let t = 0; t < 1; t += DT) g.step(DT);
  assert.ok(g.pot[first] > 2);
  g.tap(first, first);
  assert.equal(g.state, 'mano', 'no se la puede pasar a sí mismo');
  g.tap(first, other);
  assert.equal(g.state, 'vuela');
  while (g.state !== 'revento') g.step(DT);
  assert.equal(g.who, other);
  assert.ok(g.score[first] > 0);
  assert.equal(g.score[other], 0);
  assert.ok(BOMBA.LOSE > 0);
});

test('relámpagos: globo, siete justos, tortazo y cuántos premian lo que dicen', () => {
  const globo = new Globo(2, 5);
  globo.setInput(0, 0, 0, true);
  globo.setInput(1, 0, 0, true);
  for (let t = 0; t < 1.5; t += DT) globo.step(DT);
  globo.setInput(1, 0, 0, false);
  while (!globo.done) globo.step(DT);
  assert.ok(globo.popped[0]);
  assert.ok(globo.tied[1]);
  assert.ok(globo.score[1] > globo.score[0]);

  const reloj = new Reloj(2, 5);
  while (reloj.time < 5) reloj.step(DT);
  reloj.tap(0);
  while (reloj.time < RELOJ.GOAL + LAG) reloj.step(DT);
  reloj.tap(1);
  reloj.tap(0);
  assert.ok(reloj.score[1] > reloj.score[0]);
  assert.ok(Math.abs(reloj.error(1)) < 0.05);

  const torta = new Tortazo(2, 5);
  let fooled = false;
  for (let i = 0; i < 30 * 20 && !torta.done; i++) {
    if (torta.state === 'tira' && !torta.duck[0]) torta.tap(0);
    if (torta.state === 'amaga' && !torta.duck[1]) { torta.tap(1); fooled = true; }
    torta.step(DT);
  }
  assert.ok(torta.done);
  assert.ok(torta.score[0] > torta.score[1]);
  assert.ok(fooled || torta.score[1] === 0);

  const cuantos = new Cuantos(2, 5);
  assert.equal(cuantos.ducks.filter((d) => d.good).length, cuantos.right);
  while (!cuantos.asking) cuantos.step(DT);
  cuantos.tap(1, cuantos.right > 1 ? cuantos.right - 1 : 2);
  cuantos.tap(0, cuantos.right);
  cuantos.step(DT);
  assert.ok(cuantos.done);
  assert.ok(cuantos.score[0] > cuantos.score[1]);
});

// --- La noche ---
test('una noche entera llega al podio con todos sus pasos, de 2 a 8 jugadores', () => {
  for (const n of [2, 3, 5, 8]) for (const { plan } of LENGTHS) {
    const night = runNight(n, plan, 11 * n);
    assert.equal(night.phase, 'podium');
    assert.equal(night.at, plan.length - 1);
    assert.ok(night.seats.every((s) => s.chips >= 0 && s.prizes.length <= 2));
    assert.ok(night.seats.some((s) => s.tally.ganadas === 1));
    assert.ok(night.awards.some((a) => a.name === 'Mano de oro'));
    assert.equal(night.seats.reduce((t, s) => t + s.roundsWon, 0), standsIn(plan));
  }
});

test('la ruleta no repite un puesto hasta que salieron todos', () => {
  const night = new Night(bots(2), 'p'.repeat(14), 5);
  const seen: GameId[] = [];
  let last = -1;
  for (let i = 0; i < 30 * 60 * 40 && seen.length < GAMES.length; i++) {
    night.step(DT);
    if (night.phase === 'bet' && night.at !== last) { last = night.at; seen.push(night.gameId); }
  }
  assert.equal(new Set(seen).size, GAMES.length);
});

test('entre puesto y puesto nadie espera más de quince segundos, aunque no toque nada', () => {
  const night = new Night(people(4), 'pppp', 21);
  let idle = 0, worst = 0;
  for (let i = 0; i < 30 * 60 * 20 && night.phase !== 'podium' && night.at < 3; i++) {
    const busy = night.phase === 'play' && !night.game!.done;
    idle = busy ? 0 : idle + DT;
    if (night.at > 0) worst = Math.max(worst, idle);
    night.step(DT);
  }
  assert.ok(worst > 5 && worst <= 15, `esperaron ${worst.toFixed(1)} s`);
});

test('el ensayo solo aparece si alguien de la mesa no conoce el puesto', () => {
  const phases = (knows: string[]) => {
    const night = new Night(people(2, knows), 'pp', 5), out: string[] = [];
    for (let i = 0; i < 30 * 40 && night.phase !== 'play'; i++) { night.step(DT); if (out[out.length - 1] !== night.phase) out.push(night.phase); }
    return out;
  };
  assert.deepEqual(phases(GAMES.map((g) => g.id)), ['spin', 'bet', 'listos', 'play']);
  assert.deepEqual(phases([]), ['spin', 'bet', 'ensayo', 'listos', 'play']);
});

test('un relámpago no tiene ruleta ni apuesta y paga dos y uno', () => {
  const night = new Night(people(3), 'rp', 4);
  assert.equal(night.phase, 'listos');
  assert.ok(FLASHES.some((f) => f.id === night.gameId));
  until(night, 'play');
  night.game!.score.splice(0, 3, 0, 9, 4);
  night.game!.done = true;
  until(night, 'score');
  assert.deepEqual(night.seats.map((s) => s.chips), [0, 2, 1]);
  assert.ok(night.seats.every((s) => s.offer.length === 0), 'no reparte premios');
  until(night, 'spin');
});

test('quien llega tarde toma el lugar del muñeco que va último en el próximo paso', () => {
  const night = new Night([...people(1), { id: -1, name: 'Rulo', bot: true }, { id: -2, name: 'Tota', bot: true }], 'ppp', 4);
  until(night, 'play');
  night.seats[1].chips = 9;
  night.seats[2].chips = 4;
  assert.equal(night.join({ id: 7, name: 'Tarde', bot: false }), true);
  assert.equal(night.indexOf(7), -1, 'no corta el puesto que se está jugando');
  night.game!.score.splice(0, 3, 30, 20, 10);
  night.game!.done = true;
  for (let i = 0; i < 30 * 30 && night.at === 0; i++) night.step(DT);
  assert.equal(night.n, 3);
  assert.equal(night.indexOf(-2), -1);
  assert.ok(night.seats[night.indexOf(7)].chips >= 4);
  const full = new Night(people(8), 'pp', 4);
  assert.equal(full.join({ id: 90, name: 'X', bot: false }), false, 'con ocho personas no hay lugar');
});

test('al que se queda sin señal lo cubre un muñeco y no frena a los demás', () => {
  const night = new Night(people(2), 'pp', 4);
  night.present(2, false);
  until(night, 'bet');
  night.command(1, { a: 'bet', n: 0 });
  for (let i = 0; i < 30 * 2; i++) night.step(DT);
  assert.notEqual(night.phase, 'bet');
  night.present(2, true);
  assert.equal(night.seats[1].away, false);
});

test('apuesta: se dobla en la mitad de arriba, se pierde abajo y nunca supera las fichas', () => {
  const night = new Night(people(2), 'ppppp', 3);
  until(night, 'bet');
  night.command(1, { a: 'bet', n: 3 });
  assert.equal(night.seats[0].bet, 0, 'sin fichas no hay apuesta');
  night.seats[0].chips = 10;
  night.seats[1].chips = 10;
  night.command(1, { a: 'bet', n: 9 });
  night.command(2, { a: 'bet', n: 2 });
  assert.equal(night.seats[0].bet, 3);
  until(night, 'play');
  night.game!.score.splice(0, 2, 50, 10);
  night.game!.done = true;
  until(night, 'score');
  assert.equal(night.seats[0].chips, 10 + payout(0) + 3);
  assert.equal(night.seats[1].chips, 10 + payout(1) - 2);
});

test('honda roba dos al primero; el patito lo cubre y se gasta', () => {
  const mk = () => {
    const night = new Night(people(3), 'ppppp', 3);
    until(night, 'bet');
    night.seats[0].chips = 9;
    night.seats[1].chips = 4;
    night.seats[1].prizes = ['honda'];
    return night;
  };
  let night = mk();
  night.command(2, { a: 'use', prize: 'honda' });
  assert.equal(night.seats[0].chips, 7);
  assert.equal(night.seats[1].chips, 6);
  assert.equal(night.seats[1].prizes.length, 0);
  assert.equal(night.seats[1].tally.robos, 1);
  night = mk();
  night.seats[0].prizes = ['patito'];
  night.command(2, { a: 'use', prize: 'honda' });
  assert.equal(night.seats[0].chips, 9);
  assert.equal(night.seats[0].prizes.length, 0);
});

test('herradura dobla las fichas del puesto y farol salva al último', () => {
  const night = new Night(people(4), 'ppppp', 3);
  until(night, 'bet');
  night.seats[0].prizes = ['herradura'];
  night.seats[3].prizes = ['farol'];
  night.command(1, { a: 'use', prize: 'herradura' });
  night.command(4, { a: 'use', prize: 'farol' });
  until(night, 'play');
  night.game!.score.splice(0, 4, 40, 30, 20, 10);
  night.game!.done = true;
  until(night, 'score');
  assert.deepEqual(night.seats.map((s) => s.chips), [payout(0) * 2, payout(1), payout(2), payout(1)]);
});

test('trompo cambia el puesto una sola vez por ronda', () => {
  const night = new Night(people(2), 'ppppp', 9);
  until(night, 'bet');
  const first = night.gameId;
  night.seats[0].prizes = ['trompo'];
  night.seats[1].prizes = ['trompo'];
  night.command(1, { a: 'use', prize: 'trompo' });
  assert.equal(night.phase, 'spin');
  assert.notEqual(night.gameId, first);
  until(night, 'bet');
  night.command(2, { a: 'use', prize: 'trompo' });
  assert.equal(night.phase, 'bet');
  assert.equal(night.seats[1].prizes.length, 1);
});

test('los premios se eligen a la vez, el último entre tres, y el último puesto vale doble', () => {
  const night = new Night(people(3), 'pp', 3);
  until(night, 'play');
  night.game!.score.splice(0, 3, 30, 20, 10);
  night.game!.done = true;
  until(night, 'score');
  assert.deepEqual(night.seats.map((s) => s.offer.length), [2, 2, 3]);
  const want = night.seats[2].offer[1];
  night.command(3, { a: 'take', i: 1 });
  assert.deepEqual(night.seats[2].prizes, [want]);
  night.command(3, { a: 'take', i: 0 });
  assert.equal(night.seats[2].prizes.length, 1, 'se elige una sola vez');
  until(night, 'spin');
  assert.equal(night.seats[0].offer.length, 2, 'se puede seguir eligiendo mientras gira la ruleta');
  assert.equal(night.final, true);
  assert.equal(night.chooser, 3, 'el que va último elige el último puesto');
  night.command(3, { a: 'choose', game: night.choices[1] });
  until(night, 'bet');
  assert.deepEqual(night.seats.map((s) => s.prizes.length), [1, 1, 1], 'al que no eligió le toca uno');
  const before = night.seats.map((s) => s.chips);
  until(night, 'play');
  night.game!.score.splice(0, 3, 30, 20, 10);
  night.game!.done = true;
  until(night, 'score');
  assert.equal(night.seats[0].chips - before[0], payout(0) * 2 + night.rows[0].betWon);
  until(night, 'podium');
});

test('un mal jugador también puede ganar la noche: nadie gana siempre', () => {
  const wins = new Array<number>(4).fill(0);
  for (let seed = 1; seed <= 24; seed++) wins[runNight(4, 'pprpprprp', seed * 13).standing()[0]]++;
  assert.ok(wins.filter((w) => w > 0).length >= 3, `ganadores: ${wins}`);
  assert.ok(Math.max(...wins) <= 16, `uno gana casi siempre: ${wins}`);
});

test('catálogos: todo lo que se desbloquea dice cómo, y lo de entrada alcanza para vestirse', () => {
  const zero = emptyStats();
  for (const part of ['pelo', 'cara', 'gorro', 'extra'] as const) {
    const list = COSMETICS.filter((c) => c.part === part);
    assert.ok(list.filter((c) => c.got(zero)).length >= 3);
    for (const c of list) assert.equal(c.how === '', c.got(zero), `${c.id}: frase y condición no coinciden`);
  }
  assert.equal(cleanLook({ color: 3, pelo: 'afro', cara: 'picaro', gorro: 'corona', extra: 'mono' }, zero, 0).pelo, 'flequillo');
  assert.equal(cleanLook({ pelo: 'afro' }, { ...zero, fichas: 100 }, 0).pelo, 'afro');
  assert.equal(chapterAt(0), 0);
  assert.equal(chapterAt(6), 4);
  assert.equal(chapterAt(99), CHAPTERS.length - 1);
  assert.equal(PRIZES.length, 6);
  assert.ok(TIMES.bet > 0);
});

test('perfiles: una noche suma al perfil, desbloquea cosas y abre capítulos', async () => {
  const { closeNight, load, save, profileOf } = await import('./progress.ts');
  const mem = new Map<string, string>();
  const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } };
  const saved = load(store);
  assert.equal(saved.nights, 0);
  const tally = { ...emptyStats(), noches: 1, ganadas: 1, puestos: 2, fichas: 20, wins: { patos: 1 }, plays: { patos: 2 } };
  const look = cleanLook(undefined, emptyStats(), 0);
  const out = closeNight(saved, [{ id: 7, name: ' Vale ', tally, look }]);
  assert.equal(out.newChapter, 1);
  assert.deepEqual(out.unlocks[0].names.sort(), ['Colita', 'Galera', 'Gorro de pato', 'Pecas'].sort());
  save(store, saved);
  const again = load(store);
  assert.equal(again.nights, 1);
  assert.equal(profileOf(again, 'vale').stats.wins.patos, 1);
  assert.equal(profileOf(again, 'vale').stats.plays.patos, 2);
  assert.equal(closeNight(again, [{ id: 7, name: 'VALE', tally, look }]).unlocks.length, 0);
  assert.equal(profileOf(again, 'Vale').stats.noches, 2);
});

test('el muñeco viaja en cuatro letras y llega igual', async () => {
  const { COSMETICS, PARTS, cosmeticsOf, defaultLook, packLook, unpackLook } = await import('./protocol.ts');
  for (const c of COSMETICS) {
    const look = { ...defaultLook(3), [c.part]: c.id };
    assert.equal(packLook(look).length, PARTS.length);
    assert.deepEqual(unpackLook(look.color, packLook(look)), look);
  }
  assert.ok(PARTS.every((p) => cosmeticsOf(p.id).length <= 36));
  assert.equal(unpackLook(2, '').color, 2);
});

test('lo que viaja a todos los celulares entra en un mensaje corto aunque haya ocho jugando', async () => {
  const { toWire, defaultLook } = await import('./protocol.ts');
  const seats = Array.from({ length: 8 }, (_, i) => ({ id: 100 + i, name: 'Maximilianooo'.slice(0, 14) + i, look: defaultLook(i), on: true, bot: false, chips: 120, held: 2, ready: true, score: 99.5, alive: true }));
  const wire = toWire({
    phase: 'spin', lead: 100, length: 'normal', bots: 7, plan: LENGTHS[2].plan, step: 13, final: true, flash: false, game: 'chocadores', left: 75, seats, rows: [],
    chooser: 107, choices: ['chocadores', 'martillo', 'sortija'], awards: [], unlocks: [],
    chapter: 7, newChapter: 7, note: 'Maximilianooo7 se cubrió de la honda de Maximilianooo6 con el patito', volume: 10,
  });
  // La sala corta la conexión de la pared si un mensaje pasa de 2048 bytes.
  assert.ok(new TextEncoder().encode(JSON.stringify({ t: 'all', d: wire })).length < 1500);
});
