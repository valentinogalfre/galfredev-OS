/**
 * La noche: ruleta, apuesta, ensayo, puesto, reparto de fichas y premios, hasta el podio.
 * Corre en la pared. No dibuja ni habla con la red: recibe órdenes y avanza con `step`.
 */
import { Game, makeGame, rngOf, type Rng } from './games.ts';
import {
  GAMES, MAX_BET, MAX_PRIZES, PRIZES, emptyStats, payout,
  type Award, type Command, type GameId, type Phase, type PrizeId, type RoundRow, type Stats,
} from './protocol.ts';

export interface NightSeat {
  id: number;
  name: string;
  bot: boolean;
  chips: number;
  prizes: PrizeId[];
  bet: number;
  ready: boolean;
  used: PrizeId | null;
  /** Lo que sumó esta noche para su perfil. */
  tally: Stats;
  roundsWon: number;
  betChips: number;
  stolenFrom: number;
  midPlace: number;
}

export const TIMES = { choose: 12, spin: 4.5, bet: 14, ensayo: 6, tail: 1.6, score: 8, prize: 10 };
const BOT_SKILL = [0.75, 0.45, 0.6, 0.3, 0.85, 0.5, 0.65, 0.4];

export class Night {
  phase: Phase = 'spin';
  round = 0;
  final = false;
  gameId: GameId = 'latas';
  game: Game | null = null;
  left = 0;
  rows: RoundRow[] = [];
  picker: number | null = null;
  offer: PrizeId[] = [];
  chooser: number | null = null;
  choices: GameId[] = [];
  awards: Award[] = [];
  note = '';
  /** Lo que la pared tiene que hacer sonar o mostrar: 'gira', 'robo', 'cubre', 'fichas', 'lider', 'podio'… */
  events: string[] = [];
  /** Cambia cada vez que se arma un puesto nuevo, para que la pared sepa que tiene que reconstruir la escena. */
  gameSerial = 0;
  readonly seats: NightSeat[];
  readonly rounds: number;
  private readonly rng: Rng;
  private bag: GameId[] = [];
  private order: number[] = [];
  private respun = false;
  private tail = 0;

  constructor(players: { id: number; name: string; bot: boolean }[], rounds: number, seed: number) {
    this.rounds = rounds;
    this.rng = rngOf(seed);
    this.seats = players.map((p) => ({
      id: p.id, name: p.name, bot: p.bot, chips: 0, prizes: [], bet: 0, ready: false, used: null,
      tally: emptyStats(), roundsWon: 0, betChips: 0, stolenFrom: 0, midPlace: 0,
    }));
    this.startRound();
  }

  get n(): number { return this.seats.length; }
  indexOf(id: number): number { return this.seats.findIndex((s) => s.id === id); }

  /** Del primero al último por fichas de la noche. */
  standing(): number[] {
    return this.seats.map((_, i) => i).sort((a, b) => {
      const A = this.seats[a];
      const B = this.seats[b];
      return B.chips - A.chips || Number(B.prizes.includes('osito')) - Number(A.prizes.includes('osito')) || B.roundsWon - A.roundsWon || a - b;
    });
  }

  /** Para probar un puesto: la ruleta cae siempre ahí. */
  force: GameId | null = null;

  private nextGame(): GameId {
    if (this.force) return this.force;
    if (!this.bag.length) {
      this.bag = GAMES.map((g) => g.id);
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
      if (this.bag[this.bag.length - 1] === this.gameId && this.round > 0) this.bag.reverse();
    }
    return this.bag.pop() as GameId;
  }

  private startRound(): void {
    this.final = this.round === this.rounds - 1;
    this.respun = false;
    this.rows = [];
    this.note = '';
    this.game = null;
    for (const s of this.seats) { s.bet = 0; s.ready = false; s.used = null; }
    this.phase = 'spin';
    if (this.final && this.round > 0) {
      // El último puesto lo elige el que va último, entre tres.
      const last = this.standing()[this.n - 1];
      const pool = GAMES.map((g) => g.id).sort(() => this.rng() - 0.5).slice(0, 3);
      this.chooser = this.seats[last].id;
      this.choices = pool;
      this.left = TIMES.choose;
      if (this.seats[last].bot) this.choose(pool[Math.floor(this.rng() * 3)]);
      return;
    }
    this.spinTo(this.nextGame());
  }

  private choose(game: GameId): void {
    this.bag = this.bag.filter((g) => g !== game);
    this.spinTo(game);
  }

  private spinTo(game: GameId): void {
    this.chooser = null;
    this.choices = [];
    this.gameId = game;
    this.left = TIMES.spin;
    this.events.push('gira');
  }

  private startBet(): void {
    this.phase = 'bet';
    this.left = TIMES.bet;
    for (const s of this.seats) {
      s.ready = false;
      if (!s.bot) continue;
      s.bet = Math.min(s.chips, Math.floor(this.rng() * (MAX_BET + 1)));
      s.ready = true;
      const usable = s.prizes.filter((p) => (PRIZES.find((x) => x.id === p) as { active: boolean }).active && p !== 'trompo');
      if (usable.length && this.rng() < 0.5) this.use(s, usable[0]);
    }
  }

  private use(seat: NightSeat, prize: PrizeId): void {
    if (this.phase !== 'bet' || seat.used) return;
    const at = seat.prizes.indexOf(prize);
    const spec = PRIZES.find((p) => p.id === prize);
    if (at < 0 || !spec || !spec.active) return;
    if (prize === 'trompo' && this.respun) return;
    seat.prizes.splice(at, 1);
    seat.used = prize;
    if (prize === 'honda') this.steal(seat);
    else if (prize === 'trompo') {
      this.respun = true;
      this.note = `${seat.name} hizo girar la ruleta de nuevo`;
      let g = this.nextGame();
      if (g === this.gameId) g = this.nextGame();
      for (const s of this.seats) { s.ready = false; s.bet = 0; }
      this.phase = 'spin';
      this.spinTo(g);
    }
  }

  private steal(thief: NightSeat): void {
    const others = this.standing().filter((i) => this.seats[i] !== thief);
    if (!others.length) return;
    const target = this.seats[others[0]];
    const shield = target.prizes.indexOf('patito');
    if (shield >= 0) {
      target.prizes.splice(shield, 1);
      this.note = `${target.name} se cubrió de la honda de ${thief.name} con el patito`;
      this.events.push('cubre');
      return;
    }
    const got = Math.min(2, target.chips);
    target.chips -= got;
    thief.chips += got;
    thief.tally.robos++;
    target.tally.robado++;
    target.stolenFrom += got;
    this.note = `${thief.name} le sacó ${got} ${got === 1 ? 'ficha' : 'fichas'} a ${target.name}`;
    this.events.push('robo');
  }

  private startGame(practice: boolean): void {
    this.game = makeGame(this.gameId, this.n, Math.floor(this.rng() * 1e9));
    this.gameSerial++;
    this.phase = practice ? 'ensayo' : 'play';
    this.left = practice ? TIMES.ensayo : this.game.dur;
    this.tail = 0;
    this.events.push(practice ? 'ensayo' : 'larga');
  }

  /** Los asientos del mejor al peor en el puesto que terminó. */
  private placing(game: Game): number[] {
    return this.seats.map((_, i) => i).sort((a, b) => {
      const A = this.seats[a];
      const B = this.seats[b];
      return game.score[b] - game.score[a] || Number(B.prizes.includes('osito')) - Number(A.prizes.includes('osito')) || A.chips - B.chips || a - b;
    });
  }

  private settle(): void {
    const game = this.game as Game;
    const order = this.placing(game);
    const top = Math.max(1, Math.floor(this.n / 2));
    const before = this.standing()[0];
    this.rows = order.map((i, place) => {
      const s = this.seats[i];
      let paid = place;
      if (s.used === 'farol' && place === this.n - 1 && this.n > 2) paid = 1;
      let won = payout(paid) * (this.final ? 2 : 1);
      if (s.used === 'herradura') won *= 2;
      const betWon = place < top ? s.bet : -Math.min(s.bet, s.chips);
      s.chips = Math.max(0, s.chips + won + betWon);
      s.tally.fichas += won + Math.max(0, betWon);
      if (betWon > 0) { s.tally.apuestas++; s.betChips += betWon; }
      if (place === 0) {
        s.roundsWon++;
        s.tally.puestos++;
        s.tally.wins[this.gameId] = (s.tally.wins[this.gameId] || 0) + 1;
      }
      const feat = game.feats[i];
      if (this.gameId === 'latas') s.tally.doradas += feat;
      else if (this.gameId === 'martillo') s.tally.campanas += feat;
      else if (this.gameId === 'sortija') s.tally.sortijas += feat;
      return { id: s.id, place, score: Math.round(game.score[i] * 10) / 10, won, bet: s.bet, betWon, used: s.used, stolen: 0 };
    });
    this.order = order;
    if (this.round === Math.floor(this.rounds / 2) - 1) this.standing().forEach((i, place) => { this.seats[i].midPlace = place; });
    if (this.standing()[0] !== before) this.events.push('lider');
    this.phase = 'score';
    this.left = TIMES.score;
    this.events.push('fichas');
  }

  private startPrize(): void {
    this.phase = 'prize';
    const pool = PRIZES.map((p) => p.id).filter((p) => this.n > 2 || p !== 'farol');
    this.offer = Array.from({ length: Math.max(3, this.n + 1) }, () => pool[Math.floor(this.rng() * pool.length)]);
    // Eligen del último al primero del puesto.
    this.order = this.order.slice().reverse();
    for (const s of this.seats) s.ready = false;
    this.nextPicker();
  }

  private nextPicker(): void {
    const i = this.order.shift();
    if (i === undefined) {
      this.picker = null;
      this.offer = [];
      this.round++;
      this.startRound();
      return;
    }
    this.picker = this.seats[i].id;
    this.left = TIMES.prize;
    if (this.seats[i].bot) this.left = 1.2;
  }

  private take(seat: NightSeat, i: number): void {
    if (this.phase !== 'prize' || seat.id !== this.picker) return;
    const prize = this.offer[i];
    if (!prize) return;
    this.offer.splice(i, 1);
    // Con las manos llenas, el nuevo reemplaza al más viejo.
    if (seat.prizes.length >= MAX_PRIZES) seat.prizes.shift();
    seat.prizes.push(prize);
    seat.ready = true;
    this.events.push('premio');
    this.nextPicker();
  }

  private finishNight(): void {
    this.phase = 'podium';
    this.left = 0;
    this.game = null;
    const order = this.standing();
    const best = (value: (s: NightSeat) => number): NightSeat | null => {
      let top: NightSeat | null = null;
      for (const s of this.seats) if (value(s) > 0 && (!top || value(s) > value(top))) top = s;
      return top;
    };
    const give = (name: string, why: string, s: NightSeat | null) => { if (s) this.awards.push({ name, why, id: s.id }); };
    const endPlace = (s: NightSeat) => order.indexOf(this.seats.indexOf(s));
    give('Mano de oro', 'Ganó más puestos', best((s) => s.roundsWon));
    give('El remontador', 'Subió más lugares desde la mitad', best((s) => s.midPlace - endPlace(s)));
    give('El timbero', 'Ganó más fichas apostando', best((s) => s.betChips));
    give('El amarrete', 'Se guardó más premios sin usar', best((s) => s.prizes.length));
    give('Mala leche', 'Fue al que más le robaron', best((s) => s.stolenFrom));
    order.forEach((i, place) => {
      this.seats[i].tally.noches = 1;
      if (place === 0) this.seats[i].tally.ganadas = 1;
    });
    this.events.push('podio');
  }

  input(id: number, x: number, y: number, hold: boolean): void {
    const i = this.indexOf(id);
    if (i >= 0 && this.game && (this.phase === 'play' || this.phase === 'ensayo')) this.game.setInput(i, x, y, hold);
  }

  command(id: number, cmd: Command): void {
    const i = this.indexOf(id);
    if (i < 0) return;
    const seat = this.seats[i];
    if (cmd.a === 'tap') {
      if (this.game && (this.phase === 'play' || this.phase === 'ensayo')) this.game.tap(i, cmd.b ? 1 : 0);
    } else if (cmd.a === 'bet') {
      if (this.phase !== 'bet') return;
      seat.bet = Math.max(0, Math.min(MAX_BET, seat.chips, Math.floor(Number(cmd.n) || 0)));
      seat.ready = true;
    } else if (cmd.a === 'use') this.use(seat, cmd.prize);
    else if (cmd.a === 'choose') {
      if (this.phase === 'spin' && this.chooser === id && this.choices.includes(cmd.game)) this.choose(cmd.game);
    } else if (cmd.a === 'take') this.take(seat, Math.floor(Number(cmd.i) || 0));
  }

  /** Corta la espera de la fase: lo pide el que lidera la sala. */
  skip(): void {
    if (this.phase === 'play' && this.game) this.game.done = true;
    else if (this.phase !== 'podium') this.left = 0;
  }

  step(dt: number): void {
    if (this.phase === 'podium') return;
    this.left = Math.max(0, this.left - dt);
    if (this.phase === 'spin') {
      if (this.left > 0) return;
      if (this.chooser !== null) this.choose(this.choices[Math.floor(this.rng() * this.choices.length)]);
      else this.startBet();
    } else if (this.phase === 'bet') {
      if (this.left <= 0 || this.seats.every((s) => s.ready)) this.startGame(true);
    } else if (this.phase === 'ensayo' || this.phase === 'play') {
      const game = this.game as Game;
      this.seats.forEach((s, i) => { if (s.bot) game.bot(i, BOT_SKILL[i % BOT_SKILL.length], dt); });
      game.step(dt);
      if (this.phase === 'ensayo') {
        if (this.left <= 0 || game.done) this.startGame(false);
        return;
      }
      this.left = Math.max(0, game.dur - game.time);
      if (!game.done) return;
      this.tail += dt;
      if (this.tail >= TIMES.tail) this.settle();
    } else if (this.phase === 'score') {
      if (this.left > 0) return;
      if (this.final) this.finishNight();
      else this.startPrize();
    } else if (this.phase === 'prize') {
      if (this.left > 0) return;
      const seat = this.seats[this.indexOf(this.picker as number)];
      if (seat) this.take(seat, Math.floor(this.rng() * this.offer.length));
      else this.nextPicker();
    }
  }
}
