import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chocadores, Latas, Martillo, Patos, Sillas, Sortija, makeGame, MARTILLO, SORTIJA } from './games.ts';
import { Night, TIMES } from './night.ts';
import { CHAPTERS, COSMETICS, GAMES, PRIZES, chapterAt, cleanLook, emptyStats, payout, type GameId } from './protocol.ts';

const DT = 1 / 30;
const bots = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `B${i + 1}`, bot: true }));
function runNight(n: number, rounds: number, seed: number): Night {
  const night = new Night(bots(n), rounds, seed);
  for (let i = 0; i < 30 * 60 * 40 && night.phase !== 'podium'; i++) night.step(DT);
  return night;
}
function until(night: Night, phase: string): void {
  for (let i = 0; i < 30 * 600 && night.phase !== phase; i++) night.step(DT);
  assert.equal(night.phase, phase);
}

test('cada puesto termina solo y deja un puntaje por asiento, de 2 a 8 jugadores', () => {
  for (const g of GAMES) {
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
      assert.ok(new Set(game.score).size > 1 || g.id === 'martillo', `${g.id} con ${n}: todos empatados`);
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

test('martillo: vale el último golpe y se puede plantar', () => {
  const g = new Martillo(1, 3);
  g.tap(0, 1);
  assert.equal(g.planted[0], false, 'no se planta sin haber pegado');
  g.tap(0, 0);
  const first = g.score[0];
  for (let i = 0; i < 60; i++) g.step(DT);
  g.tap(0, 0);
  assert.equal(g.score[0], Math.round(g.last[0] * 100) + (g.bell[0] ? MARTILLO.BONUS : 0));
  assert.ok(first >= 0);
  for (let i = 0; i < 60; i++) g.step(DT);
  g.tap(0, 1);
  assert.ok(g.planted[0]);
  for (let i = 0; i < 60; i++) g.step(DT);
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

test('patos: pescar suma el número del pato y el pato cambia de lugar', () => {
  const g = new Patos(1, 5);
  const d = g.ducks[9];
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

test('una noche entera llega al podio con todas las rondas, de 2 a 8 jugadores', () => {
  for (const n of [2, 3, 5, 8]) {
    const night = runNight(n, 5, 11 * n);
    assert.equal(night.phase, 'podium');
    assert.equal(night.round, 4);
    assert.ok(night.seats.every((s) => s.chips >= 0 && s.prizes.length <= 2));
    assert.ok(night.seats.some((s) => s.tally.ganadas === 1));
    assert.ok(night.awards.some((a) => a.name === 'Mano de oro'));
  }
});

test('la ruleta no repite un puesto hasta que salieron los seis', () => {
  const night = new Night(bots(2), 12, 5);
  const seen: GameId[] = [];
  let last = -1;
  for (let i = 0; i < 30 * 60 * 40 && seen.length < 6; i++) {
    night.step(DT);
    if (night.phase === 'bet' && night.round !== last) { last = night.round; seen.push(night.gameId); }
  }
  assert.equal(new Set(seen).size, 6);
});

test('apuesta: se dobla en la mitad de arriba, se pierde abajo y nunca supera las fichas', () => {
  const night = new Night([{ id: 1, name: 'A', bot: false }, { id: 2, name: 'B', bot: false }], 5, 3);
  until(night, 'bet');
  night.command(1, { a: 'bet', n: 3 });
  assert.equal(night.seats[0].bet, 0, 'sin fichas no hay apuesta');
  night.seats[0].chips = 10;
  night.seats[1].chips = 10;
  night.command(1, { a: 'bet', n: 9 });
  night.command(2, { a: 'bet', n: 2 });
  assert.equal(night.seats[0].bet, 3);
  until(night, 'play');
  night.game!.score[0] = 50;
  night.game!.done = true;
  until(night, 'score');
  assert.equal(night.seats[0].chips, 10 + payout(0) + 3);
  assert.equal(night.seats[1].chips, 10 + payout(1) - 2);
});

test('honda roba dos al primero; el patito lo cubre y se gasta', () => {
  const mk = () => {
    const night = new Night([{ id: 1, name: 'A', bot: false }, { id: 2, name: 'B', bot: false }, { id: 3, name: 'C', bot: false }], 5, 3);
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
  const night = new Night([1, 2, 3, 4].map((id) => ({ id, name: `P${id}`, bot: false })), 5, 3);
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
  const night = new Night([{ id: 1, name: 'A', bot: false }, { id: 2, name: 'B', bot: false }], 5, 9);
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

test('los premios se eligen del último al primero y el último puesto vale doble', () => {
  const night = new Night([1, 2, 3].map((id) => ({ id, name: `P${id}`, bot: false })), 2, 3);
  until(night, 'play');
  night.game!.score.splice(0, 3, 30, 20, 10);
  night.game!.done = true;
  until(night, 'prize');
  assert.equal(night.picker, 3);
  assert.equal(night.offer.length, 4);
  night.command(1, { a: 'take', i: 0 });
  assert.equal(night.picker, 3, 'no elige quien no tiene el turno');
  night.command(3, { a: 'take', i: 0 });
  assert.equal(night.picker, 2);
  night.command(2, { a: 'take', i: 0 });
  night.command(1, { a: 'take', i: 0 });
  assert.equal(night.phase, 'spin');
  assert.equal(night.final, true);
  assert.equal(night.chooser, 3, 'el que va último elige el último puesto');
  night.command(3, { a: 'choose', game: night.choices[1] });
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
  for (let seed = 1; seed <= 24; seed++) wins[runNight(4, 8, seed * 13).standing()[0]]++;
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
  const tally = { ...emptyStats(), noches: 1, ganadas: 1, puestos: 2, fichas: 20, wins: { patos: 1 } };
  const look = cleanLook(undefined, emptyStats(), 0);
  const out = closeNight(saved, [{ id: 7, name: ' Vale ', tally, look }]);
  assert.equal(out.newChapter, 1);
  assert.deepEqual(out.unlocks[0].names.sort(), ['Colita', 'Galera', 'Gorro de pato', 'Pecas'].sort());
  save(store, saved);
  const again = load(store);
  assert.equal(again.nights, 1);
  assert.equal(profileOf(again, 'vale').stats.wins.patos, 1);
  assert.equal(closeNight(again, [{ id: 7, name: 'VALE', tally, look }]).unlocks.length, 0);
  assert.equal(profileOf(again, 'Vale').stats.noches, 2);
});

test('lo que viaja a todos los celulares entra en un mensaje corto aunque haya ocho jugando', async () => {
  const { toWire, defaultLook, PRIZES } = await import('./protocol.ts');
  const seats = Array.from({ length: 8 }, (_, i) => ({ id: 100 + i, name: 'Maximilianooo'.slice(0, 14) + i, look: defaultLook(i), on: true, bot: false, chips: 120, held: 2, ready: true, score: 99.5, alive: true }));
  const wire = toWire({
    phase: 'prize', lead: 100, length: 'normal', bots: 7, round: 11, rounds: 12, final: true, game: 'chocadores', left: 75, seats, rows: [], picker: 107,
    offer: Array.from({ length: 9 }, (_, i) => PRIZES[i % PRIZES.length].id), chooser: 107, choices: ['chocadores', 'martillo', 'sortija'], awards: [], unlocks: [],
    chapter: 7, newChapter: 7, note: 'Maximilianooo7 se cubrió de la honda de Maximilianooo6 con el patito', volume: 10,
  });
  // La sala corta la conexión de la pared si un mensaje pasa de 2048 bytes.
  assert.ok(new TextEncoder().encode(JSON.stringify({ t: 'all', d: wire })).length < 1500);
});
