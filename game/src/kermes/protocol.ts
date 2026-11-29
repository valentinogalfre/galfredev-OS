import type { Partida } from '../historial/registro.ts';
/** Mensajes y catálogos compartidos entre la pared y los celulares de Noche de Kermés. */

export const MAX_PLAYERS = 8;
export const MAX_PRIZES = 2;
export const MAX_BET = 3;

export type Phase = 'lobby' | 'spin' | 'bet' | 'ensayo' | 'play' | 'score' | 'prize' | 'podium';

/** Los colores de jugador, en el orden en que se reparten. */
export const COLORS = [0x38c8e8, 0xff5a5f, 0x4fd97a, 0xa371f7, 0xff7a1a, 0xff7eb6, 0xc6e04a, 0xa8d4f0];
export const COLOR_NAMES = ['Cian', 'Coral', 'Verde', 'Violeta', 'Naranja', 'Rosa', 'Lima', 'Celeste'];

// --- Los puestos ---
export type GameId = 'latas' | 'martillo' | 'chocadores' | 'patos' | 'sillas' | 'sortija';
/** Qué muestra el celular para jugar cada puesto. */
export type Control = 'pad+boton' | 'boton' | 'riel+mantener' | 'riel+boton' | 'mira+boton';

export interface GameSpec {
  id: GameId;
  name: string;
  /** La única instrucción que se lee en la pared. */
  rule: string;
  /** La táctica, en el celular, durante el ensayo. */
  tip: string;
  control: Control;
  /** El rótulo del botón principal y, si lo hay, del secundario. */
  button: string;
  second?: string;
  seconds: number;
  sponsor: string;
}

export const GAMES: readonly GameSpec[] = [
  { id: 'latas', name: 'Tiro a las latas', rule: 'Volteá latas. La dorada vale tres.', tip: 'Mové el dedo para apuntar. La dorada sostiene la pila: si cae, caen las de arriba y son tuyas.', control: 'mira+boton', button: 'Tirar', seconds: 60, sponsor: 'VERCEL' },
  { id: 'martillo', name: 'El martillo', rule: 'Pegá cuando la pesa esté bien arriba. Tres golpes, suman todos.', tip: 'En cada golpe la pesa va más rápido. Si pasás la marca suena la campana y suma 15.', control: 'boton', button: 'Golpear', seconds: 45, sponsor: 'GROK' },
  { id: 'chocadores', name: 'Autitos chocadores', rule: 'No te caigas de la pista. El último en pie gana.', tip: 'La embestida te deja un momento sin volante: no la tires cerca del borde.', control: 'pad+boton', button: 'Embestir', seconds: 75, sponsor: 'CURSOR' },
  { id: 'patos', name: 'Pesca de patos', rule: 'Pescá patos. El dorado vale 5 y el negro resta 2.', tip: 'La caña tarda en bajar: soltala un poco antes de que pase el pato.', control: 'riel+mantener', button: 'Bajar la caña', seconds: 60, sponsor: 'SUPABASE' },
  { id: 'sillas', name: 'Sillas musicales', rule: 'Cuando pare la música, sentate.', tip: 'Hay paradas falsas: si tocás con música, tropezás.', control: 'riel+boton', button: 'Sentarme', seconds: 70, sponsor: 'N8N' },
  { id: 'sortija', name: 'La sortija', rule: 'Agarrá la sortija cuando pases.', tip: 'El sortijero amaga: si tocás de más, perdés la mano una vuelta.', control: 'boton', button: 'Agarrar', seconds: 50, sponsor: 'STRIPE' },
];
export const gameOf = (id: GameId): GameSpec => GAMES.find((g) => g.id === id) || GAMES[0];

// --- Los premios ---
export type PrizeId = 'herradura' | 'honda' | 'patito' | 'trompo' | 'farol' | 'osito';

export interface PrizeSpec {
  id: PrizeId;
  name: string;
  kind: string;
  desc: string;
  /** Se usa con un toque antes del puesto; los demás trabajan solos. */
  active: boolean;
}

export const PRIZES: readonly PrizeSpec[] = [
  { id: 'herradura', name: 'Herradura', kind: 'Suerte', desc: 'En este puesto tus fichas valen doble.', active: true },
  { id: 'honda', name: 'Honda', kind: 'Robo', desc: 'Le sacás 2 fichas al que va primero.', active: true },
  { id: 'patito', name: 'Patito', kind: 'Defensa', desc: 'Te cubre solo del próximo robo.', active: false },
  { id: 'trompo', name: 'Trompo', kind: 'Control', desc: 'Hacés girar la ruleta de nuevo.', active: true },
  { id: 'farol', name: 'Farol', kind: 'Seguro', desc: 'Si en este puesto salís último, cobrás como segundo.', active: true },
  { id: 'osito', name: 'Osito', kind: 'Desempate', desc: 'Mientras lo tengas, ganás los empates.', active: false },
];
export const prizeOf = (id: PrizeId): PrizeSpec => PRIZES.find((p) => p.id === id) || PRIZES[0];

/** Fichas por lugar en un puesto; del cuarto para abajo, una. */
export const PAYOUT = [5, 3, 2, 1];
export const payout = (place: number): number => PAYOUT[Math.min(place, PAYOUT.length - 1)];

export interface NightLength { id: 'corta' | 'normal' | 'larga'; name: string; rounds: number }
export const LENGTHS: readonly NightLength[] = [
  { id: 'corta', name: 'Noche corta', rounds: 5 },
  { id: 'normal', name: 'Noche normal', rounds: 8 },
  { id: 'larga', name: 'Noche larga', rounds: 12 },
];

// --- El personaje ---
export type Part = 'pelo' | 'cara' | 'gorro' | 'extra';
export const PARTS: readonly { id: Part; name: string }[] = [
  { id: 'pelo', name: 'Peinado' }, { id: 'cara', name: 'Cara' }, { id: 'gorro', name: 'Gorro' }, { id: 'extra', name: 'Accesorio' },
];

/** Lo que cuenta el perfil de cada uno, guardado en el proyector por nombre. */
export interface Stats {
  noches: number;
  ganadas: number;
  fichas: number;
  puestos: number;
  robos: number;
  robado: number;
  apuestas: number;
  campanas: number;
  doradas: number;
  sortijas: number;
  /** Puestos ganados de cada juego. */
  wins: Partial<Record<GameId, number>>;
}
export const emptyStats = (): Stats => ({ noches: 0, ganadas: 0, fichas: 0, puestos: 0, robos: 0, robado: 0, apuestas: 0, campanas: 0, doradas: 0, sortijas: 0, wins: {} });

export interface Cosmetic {
  part: Part;
  id: string;
  name: string;
  /** Cómo se consigue, en una frase; vacío si viene de entrada. */
  how: string;
  got: (s: Stats) => boolean;
}

const free = () => true;
export const COSMETICS: readonly Cosmetic[] = [
  { part: 'pelo', id: 'pelado', name: 'Pelado', how: '', got: free },
  { part: 'pelo', id: 'flequillo', name: 'Flequillo', how: '', got: free },
  { part: 'pelo', id: 'rulos', name: 'Rulos', how: '', got: free },
  { part: 'pelo', id: 'colita', name: 'Colita', how: 'Jugá una noche', got: (s) => s.noches >= 1 },
  { part: 'pelo', id: 'cresta', name: 'Cresta', how: 'Ganá en los autitos chocadores', got: (s) => (s.wins.chocadores || 0) >= 1 },
  { part: 'pelo', id: 'rodete', name: 'Rodete', how: 'Ganá en las sillas musicales', got: (s) => (s.wins.sillas || 0) >= 1 },
  { part: 'pelo', id: 'afro', name: 'Afro', how: 'Juntá 100 fichas entre todas tus noches', got: (s) => s.fichas >= 100 },
  { part: 'pelo', id: 'largo', name: 'Pelo largo', how: 'Jugá 5 noches', got: (s) => s.noches >= 5 },

  { part: 'cara', id: 'contento', name: 'Contento', how: '', got: free },
  { part: 'cara', id: 'picaro', name: 'Pícaro', how: '', got: free },
  { part: 'cara', id: 'serio', name: 'Serio', how: '', got: free },
  { part: 'cara', id: 'pecas', name: 'Pecas', how: 'Ganá un puesto', got: (s) => s.puestos >= 1 },
  { part: 'cara', id: 'bigote', name: 'Bigote', how: 'Tocá la campana del martillo', got: (s) => s.campanas >= 1 },
  { part: 'cara', id: 'anteojos', name: 'Anteojos', how: 'Ganá 3 apuestas', got: (s) => s.apuestas >= 3 },
  { part: 'cara', id: 'parche', name: 'Parche', how: 'Robá 3 veces con la honda', got: (s) => s.robos >= 3 },
  { part: 'cara', id: 'payaso', name: 'Payaso', how: 'Que te roben 5 veces', got: (s) => s.robado >= 5 },

  { part: 'gorro', id: 'nada', name: 'Sin gorro', how: '', got: free },
  { part: 'gorro', id: 'papel', name: 'Gorro de papel', how: '', got: free },
  { part: 'gorro', id: 'boina', name: 'Boina', how: '', got: free },
  { part: 'gorro', id: 'visera', name: 'Visera', how: 'Voltéa 3 latas doradas', got: (s) => s.doradas >= 3 },
  { part: 'gorro', id: 'lana', name: 'Gorro de lana', how: 'Jugá 3 noches', got: (s) => s.noches >= 3 },
  { part: 'gorro', id: 'pato', name: 'Gorro de pato', how: 'Ganá en la pesca de patos', got: (s) => (s.wins.patos || 0) >= 1 },
  { part: 'gorro', id: 'galera', name: 'Galera', how: 'Ganá una noche', got: (s) => s.ganadas >= 1 },
  { part: 'gorro', id: 'corona', name: 'Corona', how: 'Ganá 5 noches', got: (s) => s.ganadas >= 5 },

  { part: 'extra', id: 'nada', name: 'Sin accesorio', how: '', got: free },
  { part: 'extra', id: 'panuelo', name: 'Pañuelo', how: '', got: free },
  { part: 'extra', id: 'mono', name: 'Moño', how: '', got: free },
  { part: 'extra', id: 'escarapela', name: 'Escarapela', how: 'Agarrá 10 sortijas', got: (s) => s.sortijas >= 10 },
  { part: 'extra', id: 'delantal', name: 'Delantal', how: 'Ganá 10 puestos', got: (s) => s.puestos >= 10 },
  { part: 'extra', id: 'capa', name: 'Capa', how: 'Ganá un puesto de cada juego', got: (s) => GAMES.every((g) => (s.wins[g.id] || 0) >= 1) },
];

export const cosmeticsOf = (part: Part): Cosmetic[] => COSMETICS.filter((c) => c.part === part);

export interface Look { color: number; pelo: string; cara: string; gorro: string; extra: string }
export const defaultLook = (n: number): Look => ({
  color: n % COLORS.length,
  pelo: ['flequillo', 'rulos', 'pelado'][n % 3],
  cara: ['contento', 'picaro', 'serio'][n % 3],
  gorro: ['papel', 'nada', 'boina'][n % 3],
  extra: ['nada', 'panuelo', 'mono'][n % 3],
});

/** Deja el look en algo que el perfil tiene: lo que no, vuelve a lo primero de la lista. */
export function cleanLook(look: Partial<Look> | undefined, stats: Stats, n: number): Look {
  const base = defaultLook(n);
  const out: Look = { ...base };
  if (look && typeof look.color === 'number' && look.color >= 0 && look.color < COLORS.length) out.color = look.color | 0;
  for (const p of PARTS) {
    const wanted = look ? look[p.id] : undefined;
    const item = COSMETICS.find((c) => c.part === p.id && c.id === wanted);
    if (item && item.got(stats)) out[p.id] = item.id;
  }
  return out;
}

// --- La historia ---
export interface Chapter { nights: number; title: string; text: string; /** Lo que aparece en la plaza. */ adds: string }
export const CHAPTERS: readonly Chapter[] = [
  { nights: 0, title: 'El club apagado', text: 'El Sportivo La Cinta lleva dos inviernos sin kermés. La comisión juntó seis puestos, una ruleta vieja y un cable de focos. Esta noche se prueba si prende.', adds: 'La ruleta y los seis puestos' },
  { nights: 1, title: 'Los primeros focos', text: 'Prendió. Don Anselmo, el pregonero, colgó la primera guirnalda de punta a punta: «si hay luz, la gente viene».', adds: 'Guirnaldas de focos sobre la plaza' },
  { nights: 2, title: 'Banderines', text: 'Las chicas de la comisión cosieron banderines con retazos del taller. Ninguno es igual a otro, y así quedó mejor.', adds: 'Banderines entre los postes' },
  { nights: 3, title: 'El cartel', text: 'Apareció el cartel del año 74 en el depósito. Le faltaba la tilde: la repusieron con cinta amarilla y nadie quiso cambiarla.', adds: 'El cartel de la entrada' },
  { nights: 5, title: 'Globos', text: 'El kiosco de la esquina donó una garrafa de helio. Los globos se atan bajo, porque el viento del sur se los lleva.', adds: 'Globos en los puestos' },
  { nights: 7, title: 'La calesita', text: 'Vino el nieto del calesitero con la manija original. La calesita vuelve a girar y la sortija es la misma de siempre.', adds: 'La calesita gira toda la noche' },
  { nights: 10, title: 'Barrio entero', text: 'Ya no entran las mesas. Se armó una fila de faroles hasta la vereda y el club volvió a tener socios en lista de espera.', adds: 'Faroles hasta la vereda' },
  { nights: 14, title: 'Fuegos', text: 'Con lo recaudado se pagó el techo del salón. Sobró para fuegos artificiales: cada podio, de ahora en más, se festeja mirando para arriba.', adds: 'Fuegos artificiales en el podio' },
];
/** El capítulo abierto con tantas noches jugadas en este proyector. */
export function chapterAt(nights: number): number {
  let n = 0;
  for (let i = 0; i < CHAPTERS.length; i++) if (nights >= CHAPTERS[i].nights) n = i;
  return n;
}

// --- Lo que se dicen ---
export interface Seat {
  id: number;
  name: string;
  look: Look;
  on: boolean;
  bot: boolean;
  /** Fichas de la noche. */
  chips: number;
  /** Cuántos premios guarda; cuáles, solo lo sabe su celular. */
  held: number;
  /** Ya apostó, o ya eligió premio. */
  ready: boolean;
  /** Puntaje en el puesto que se juega. */
  score: number;
  /** Sigue jugando el puesto (en los de eliminación). */
  alive: boolean;
}

export interface RoundRow { id: number; place: number; score: number; won: number; bet: number; betWon: number; used: PrizeId | null; stolen: number }
export interface Award { name: string; why: string; id: number }
export interface Unlock { id: number; names: string[] }

export interface Shared {
  phase: Phase;
  lead: number | null;
  length: NightLength['id'];
  bots: number;
  round: number;
  rounds: number;
  final: boolean;
  game: GameId | null;
  /** Segundos que le quedan a la fase. */
  left: number;
  seats: Seat[];
  /** El resultado del último puesto, cuando se reparten las fichas. */
  rows: RoundRow[];
  /** Quién elige premio ahora y qué queda en el mostrador. */
  picker: number | null;
  offer: PrizeId[];
  /** En la última ronda, quién elige el puesto y entre cuáles. */
  chooser: number | null;
  choices: GameId[];
  awards: Award[];
  unlocks: Unlock[];
  chapter: number;
  /** Capítulo que se abrió con esta noche, o -1. */
  newChapter: number;
  /** Un aviso corto para todos: quién robó, quién se cubrió. */
  note: string;
  volume: number;
  /** La ficha de la noche que acaba de terminar, para la imagen del podio. */
  card?: Partida | null;
}

/** Lo que viaja a todos los celulares: lo justo, para que el mensaje sea corto aunque haya ocho jugando. */
export interface PublicSeat { id: number; name: string; color: number; chips: number; bot: boolean }
export type Wire = Omit<Shared, 'seats' | 'rows' | 'awards' | 'unlocks'> & { seats: PublicSeat[] };

export function toWire(sh: Shared): Wire {
  return {
    phase: sh.phase, lead: sh.lead, length: sh.length, bots: sh.bots, round: sh.round, rounds: sh.rounds, final: sh.final, game: sh.game, left: sh.left,
    picker: sh.picker, offer: sh.offer, chooser: sh.chooser, choices: sh.choices, chapter: sh.chapter, newChapter: sh.newChapter, note: sh.note, volume: sh.volume, card: sh.phase === 'podium' ? sh.card : null,
    seats: sh.seats.map((s) => ({ id: s.id, name: s.name, color: s.look.color, chips: s.chips, bot: s.bot })),
  };
}

/** Lo que la pared le cuenta en privado a cada celular. */
export interface Mine {
  look: Look;
  ready: boolean;
  alive: boolean;
  /** Su fila en el reparto del último puesto, sus galardones, lo que desbloqueó y su lugar en la noche. */
  row: RoundRow | null;
  awards: Award[];
  unlock: string[];
  place: number;
  prizes: PrizeId[];
  bet: number;
  used: PrizeId | null;
  stats: Stats;
  /** Avisos del puesto: 0 nada, o milisegundos de vibración. */
  buzz: number;
  /** Estado propio del puesto que el celular necesita dibujar (aguja del martillo, pelotas, mano). */
  hud: string;
}

export type Command =
  | { a: 'look'; part: Part | 'color'; d: 1 | -1 }
  | { a: 'wear'; part: Part | 'color'; id: string | number }
  | { a: 'length'; d: 1 | -1 } | { a: 'bots'; d: 1 | -1 } | { a: 'volume'; d: 1 | -1 }
  | { a: 'start' } | { a: 'lobby' } | { a: 'close' } | { a: 'skip' }
  | { a: 'bet'; n: number } | { a: 'use'; prize: PrizeId }
  | { a: 'choose'; game: GameId }
  | { a: 'take'; i: number }
  | { a: 'tap'; b: 0 | 1 };

export interface RosterEntry { id: number; name: string; on: boolean; boss?: boolean }

export type FromRoom =
  | { t: 'joined'; id: number; key: string; name: string }
  | { t: 'error'; code: 'room' | 'name' | 'full' | 'moved' | 'out' }
  | { t: 'all'; d: Wire }
  | { t: 'you'; d: Mine }
  | { t: 'host'; on: boolean }
  | { t: 'roster'; players: RosterEntry[] }
  | { t: 'in'; id: number; s: number; x: number; y: number; b: boolean; n: boolean; k: boolean }
  | { t: 'cmd'; id: number; d: Command };
