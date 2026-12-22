/**
 * La noche: ruleta, apuesta, puesto, reparto y premios, con un relámpago cada tanto, hasta el podio.
 * Corre en la pared. No dibuja ni habla con la red: recibe órdenes y avanza con `step`.
 *
 * Entre que termina un puesto y arranca el otro pasan menos de quince segundos: el premio se elige mientras se reparten
 * las fichas y gira la ruleta, cada uno en su celular y todos a la vez.
 */
import { makeGame } from './puestos/armar.ts';
import { rngOf, type Game, type Rng } from './puestos/juego.ts';
import {
  FLASHES, FLASH_PAY, GAMES, MAX_BET, MAX_PLAYERS, MAX_PRIZES, PRIZES, emptyStats, payout,
  type Award, type Command, type GameId, type Phase, type PrizeId, type RoundRow, type StandId, type Stats,
} from './protocol.ts';

export interface NightPlayer { id: number; name: string; bot: boolean; /** Los puestos que ya jugó alguna vez. */ knows?: readonly string[] }
export interface NightSeat {
  id: number;
  name: string;
  bot: boolean;
  /** Se le cortó el celular: hasta que vuelva, lo cubre un muñeco del club. */
  away: boolean;
  chips: number;
  prizes: PrizeId[];
  /** Los premios entre los que puede elegir ahora. */
  offer: PrizeId[];
  bet: number;
  ready: boolean;
  used: PrizeId | null;
  /** Lo que sumó esta noche para su perfil. */
  tally: Stats;
  knows: Set<string>;
  roundsWon: number;
  betChips: number;
  stolenFrom: number;
  midPlace: number;
}

export const TIMES = {
  choose: 6, spin: 2.7, bet: 4.6, betNew: 7, betMin: 1.6, ensayo: 7, listos: 2, listosCorto: 1.4, tail: 1, score: 4.4, scoreMin: 3,
  flashTitle: 2.4, flashScore: 2.6, final: 6,
};
const BOT_SKILL = [0.75, 0.45, 0.6, 0.3, 0.85, 0.5, 0.65, 0.4];

export class Night {
  phase: Phase = 'spin';
  /** Por qué paso va, dentro de [plan]. */
  at = 0;
  final = false;
  flash = false;
  gameId: GameId = 'latas';
  game: Game | null = null;
  left = 0;
  /** Cuánto dura la fase: para el reloj de la pared. */
  span = 1;
  rows: RoundRow[] = [];
  chooser: number | null = null;
  choices: StandId[] = [];
  awards: Award[] = [];
  note = '';
  /** Lo que la pared tiene que hacer sonar o mostrar: 'gira', 'robo', 'cubre', 'fichas', 'lider', 'podio'… */
  events: string[] = [];
  readonly seats: NightSeat[];
  readonly plan: string;
  private readonly rng: Rng;
  private bag: StandId[] = [];
  private flashes: GameId[] = [];
  private respun = false;
  private tail = 0;
  /** Qué tan fino está cada muñeco en este puesto: todos tienen su día. */
  private form: number[] = [];
  private readonly waiting: NightPlayer[] = [];

  constructor(players: NightPlayer[], plan: string, seed: number) {
    this.plan = plan;
    this.rng = rngOf(seed);
    this.seats = players.map((p) => this.seat(p));
    this.startStep();
  }

  private seat(p: NightPlayer): NightSeat {
    return {
      id: p.id, name: p.name, bot: p.bot, away: false, chips: 0, prizes: [], offer: [], bet: 0, ready: false, used: null,
      tally: emptyStats(), knows: new Set(p.knows || []), roundsWon: 0, betChips: 0, stolenFrom: 0, midPlace: 0,
    };
  }

  get n(): number { return this.seats.length; }
  indexOf(id: number): number { return this.seats.findIndex((s) => s.id === id); }
  /** Juega solo: es un muñeco del club o alguien que se quedó sin señal. */
  private auto(s: NightSeat): boolean { return s.bot || s.away; }

  /** Del primero al último por fichas de la noche. */
  standing(): number[] {
    return this.seats.map((_, i) => i).sort((a, b) => {
      const A = this.seats[a];
      const B = this.seats[b];
      return B.chips - A.chips || Number(B.prizes.includes('osito')) - Number(A.prizes.includes('osito')) || B.roundsWon - A.roundsWon || a - b;
    });
  }

  // --- Quién juega ---
  /** Llegó alguien con la noche empezada: entra en el próximo paso. Devuelve si va a tener lugar. */
  join(p: NightPlayer): boolean {
    if (this.indexOf(p.id) >= 0 || this.waiting.some((w) => w.id === p.id)) return true;
    if (this.phase === 'podium' || (this.n + this.waiting.length >= MAX_PLAYERS && this.seats.filter((s) => s.bot).length <= this.waiting.length)) return false;
    this.waiting.push(p);
    return true;
  }
  /** Se le fue o le volvió la señal a un celular. */
  present(id: number, on: boolean): void {
    const s = this.seats[this.indexOf(id)];
    if (s && !s.bot) s.away = !on;
    if (!on) { const w = this.waiting.findIndex((p) => p.id === id); if (w >= 0) this.waiting.splice(w, 1); }
  }

  /** Los que esperaban ocupan el lugar del muñeco que va último, con sus fichas; si no hay muñecos, entran como el más pobre. */
  private seatWaiting(): void {
    if (!this.waiting.length) return;
    for (const p of this.waiting.splice(0)) {
      const order = this.standing().filter((i) => this.seats[i].bot);
      const poor = Math.min(...this.seats.map((s) => s.chips));
      const fresh = this.seat(p);
      if (order.length) {
        const i = order[order.length - 1];
        fresh.chips = this.seats[i].chips;
        this.seats[i] = fresh;
      } else if (this.n < MAX_PLAYERS) { fresh.chips = poor; this.seats.push(fresh); }
      this.note = `Llegó ${p.name}`;
    }
    this.events.push('entra');
  }

  // --- Los pasos ---
  /** Para probar un puesto o un relámpago: sale siempre ese. */
  force: GameId | null = null;

  private shuffled<T>(list: T[]): T[] {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  private nextGame(): StandId {
    if (this.force && GAMES.some((g) => g.id === this.force)) return this.force as StandId;
    if (!this.bag.length) {
      this.bag = this.shuffled(GAMES.map((g) => g.id));
      if (this.bag[this.bag.length - 1] === this.gameId && this.at > 0) this.bag.reverse();
    }
    return this.bag.pop() as StandId;
  }

  private setPhase(phase: Phase, seconds: number): void {
    this.phase = phase;
    this.left = this.span = seconds;
  }

  private startStep(): void {
    this.note = '';
    this.seatWaiting();
    this.final = this.at === this.plan.length - 1;
    this.flash = this.plan[this.at] === 'r';
    this.respun = false;
    this.rows = [];
    this.game = null;
    for (const s of this.seats) { s.bet = 0; s.ready = false; s.used = null; }
    if (this.flash) {
      if (!this.flashes.length) this.flashes = this.shuffled(FLASHES.map((f) => f.id));
      this.gameId = this.force && FLASHES.some((f) => f.id === this.force) ? this.force : this.flashes.pop() as GameId;
      this.arm();
      this.setPhase('listos', TIMES.flashTitle);
      this.events.push('relampago');
      return;
    }
    if (this.final && this.at > 0) {
      // El último puesto lo elige el que va último, entre tres.
      const last = this.seats[this.standing()[this.n - 1]];
      this.setPhase('spin', TIMES.choose);
      this.chooser = last.id;
      this.choices = this.force ? [this.nextGame()] : this.shuffled(GAMES.map((g) => g.id)).slice(0, 3);
      if (this.auto(last)) this.choose(this.choices[Math.floor(this.rng() * this.choices.length)]);
      return;
    }
    this.spinTo(this.nextGame());
  }

  private choose(game: StandId): void {
    this.bag = this.bag.filter((g) => g !== game);
    this.spinTo(game);
  }

  private spinTo(game: StandId): void {
    this.chooser = null;
    this.choices = [];
    this.gameId = game;
    this.setPhase('spin', TIMES.spin);
    this.events.push('gira');
  }

  /** Si alguien de la mesa nunca jugó el puesto que salió. */
  get fresh(): boolean { return !this.flash && this.seats.some((s) => !s.bot && !s.knows.has(this.gameId)); }

  private startBet(): void {
    this.setPhase('bet', this.fresh ? TIMES.betNew : TIMES.bet);
    for (const s of this.seats) {
      // A quien no eligió premio le toca el primero.
      if (s.offer.length) this.keep(s, s.offer[0]);
      s.ready = false;
      if (!this.auto(s)) continue;
      s.bet = Math.min(s.chips, Math.floor(this.rng() * (MAX_BET + 1)));
      s.ready = true;
      const usable = s.prizes.filter((p) => (PRIZES.find((x) => x.id === p) as { active: boolean }).active && p !== 'trompo');
      if (s.bot && usable.length && this.rng() < 0.5) this.use(s, usable[0]);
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

  private arm(): void {
    this.game = makeGame(this.gameId, this.n, Math.floor(this.rng() * 1e9));
    this.tail = 0;
    this.form = this.seats.map((_, i) => Math.max(0.1, Math.min(0.95, BOT_SKILL[i % BOT_SKILL.length] + (this.rng() - 0.5) * 0.7)));
  }

  private startEnsayo(): void {
    this.arm();
    this.setPhase('ensayo', TIMES.ensayo);
    this.events.push('puesto', 'ensayo');
  }

  private startListos(after: boolean): void {
    this.arm();
    this.setPhase('listos', after ? TIMES.listosCorto : TIMES.listos);
    this.events.push('puesto', 'listos');
  }

  private startPlay(): void {
    this.setPhase('play', (this.game as Game).dur);
    for (const s of this.seats) { s.knows.add(this.gameId); s.tally.plays[this.gameId] = (s.tally.plays[this.gameId] || 0) + 1; }
    this.events.push('larga');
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
    const before = this.standing()[0];
    if (this.flash) {
      this.rows = order.map((i, place) => {
        const s = this.seats[i], won = game.score[i] > 0 ? FLASH_PAY[place] || 0 : 0;
        s.chips += won;
        s.tally.fichas += won;
        return { id: s.id, place, score: Math.round(game.score[i] * 10) / 10, won, bet: 0, betWon: 0, used: null, stolen: 0 };
      });
      if (this.standing()[0] !== before) this.events.push('lider');
      this.setPhase('score', TIMES.flashScore);
      this.events.push('fichas');
      return;
    }
    const top = Math.max(1, Math.floor(this.n / 2));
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
      else if (this.gameId === 'sapo') s.tally.sapos += feat;
      return { id: s.id, place, score: Math.round(game.score[i] * 10) / 10, won, bet: s.bet, betWon, used: s.used, stolen: 0 };
    });
    if (this.at === this.plan.length >> 1 || this.at === (this.plan.length >> 1) - 1) this.standing().forEach((i, place) => { this.seats[i].midPlace = place; });
    if (this.standing()[0] !== before) this.events.push('lider');
    this.setPhase('score', this.final ? TIMES.final : TIMES.score);
    this.events.push('fichas');
    if (!this.final) this.dealPrizes(order);
  }

  /** Cada uno elige el suyo en secreto y a la vez. Al último le ofrecen tres; a los demás, dos. */
  private dealPrizes(order: number[]): void {
    order.forEach((i, place) => {
      const s = this.seats[i];
      s.ready = false;
      s.offer = this.shuffled(PRIZES.map((p) => p.id).filter((p) => this.n > 2 || p !== 'farol')).slice(0, place === this.n - 1 ? 3 : 2);
      if (this.auto(s)) this.keep(s, s.offer[Math.floor(this.rng() * s.offer.length)]);
    });
  }

  private keep(seat: NightSeat, prize: PrizeId): void {
    if (seat.offer.indexOf(prize) < 0) return;
    seat.offer = [];
    // Con las manos llenas, el nuevo reemplaza al más viejo.
    if (seat.prizes.length >= MAX_PRIZES) seat.prizes.shift();
    seat.prizes.push(prize);
    seat.ready = true;
  }

  /** Pasa al paso que sigue. */
  nextStep(): void {
    this.at++;
    this.startStep();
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

  /** Si el mando de los celulares está vivo ahora. */
  private get live(): boolean { return !!this.game && (this.phase === 'play' || this.phase === 'ensayo'); }

  input(id: number, x: number, y: number, hold: boolean, moves = false): void {
    const i = this.indexOf(id);
    if (i >= 0 && this.live) (this.game as Game).setInput(i, x, y, hold, moves);
  }

  command(id: number, cmd: Command): void {
    const i = this.indexOf(id);
    if (i < 0) return;
    const seat = this.seats[i];
    if (cmd.a === 'tap') {
      const num = (v: unknown) => { const k = Number(v); return Number.isFinite(k) ? k : 0; };
      if (this.live) (this.game as Game).tap(i, num(cmd.b), num(cmd.x), num(cmd.y));
    } else if (cmd.a === 'bet') {
      if (this.phase !== 'bet') return;
      seat.bet = Math.max(0, Math.min(MAX_BET, seat.chips, Math.floor(Number(cmd.n) || 0)));
      seat.ready = true;
    } else if (cmd.a === 'use') this.use(seat, cmd.prize);
    else if (cmd.a === 'choose') {
      if (this.phase === 'spin' && this.chooser === id && this.choices.some((c) => c === cmd.game)) this.choose(cmd.game as StandId);
    } else if (cmd.a === 'take') {
      const prize = seat.offer[Math.floor(Number(cmd.i) || 0)];
      if (prize) { this.keep(seat, prize); this.events.push('premio'); }
    }
  }

  /** Corta la espera de la fase: lo pide el que lidera la sala. */
  skip(): void {
    if (this.phase === 'play' && this.game) this.game.done = true;
    else if (this.phase !== 'podium') this.left = 0;
  }

  step(dt: number): void {
    if (this.phase === 'podium') return;
    this.left = Math.max(0, this.left - dt);
    const spent = this.span - this.left, all = this.seats.every((s) => s.ready || this.auto(s));
    if (this.phase === 'spin') {
      if (this.left > 0) return;
      if (this.chooser !== null) this.choose(this.choices[Math.floor(this.rng() * this.choices.length)]);
      else this.startBet();
    } else if (this.phase === 'bet') {
      if (this.left <= 0 || (all && spent > TIMES.betMin)) { if (this.fresh) this.startEnsayo(); else this.startListos(false); }
    } else if (this.phase === 'listos') {
      if (this.left <= 0) this.startPlay();
    } else if (this.phase === 'ensayo' || this.phase === 'play') {
      const game = this.game as Game;
      this.seats.forEach((s, i) => { if (this.auto(s)) game.bot(i, this.form[i], dt); });
      game.step(dt);
      if (this.phase === 'ensayo') {
        if (this.left <= 0 || game.done) this.startListos(true);
        return;
      }
      this.left = Math.max(0, game.dur - game.time);
      if (!game.done) return;
      this.tail += dt;
      if (this.tail >= TIMES.tail) this.settle();
    } else if (this.phase === 'score') {
      if (this.left > 0 && !(all && !this.flash && !this.final && spent > TIMES.scoreMin)) return;
      if (this.final) this.finishNight();
      else this.nextStep();
    }
  }
}
