/** Mensajes y catálogos compartidos entre la pared y los celulares de Noche de Kermés. */
import type { Partida } from '../historial/registro.ts';

export const MAX_PLAYERS = 8;
export const MAX_PRIZES = 2;
export const MAX_BET = 3;

/**
 * Las etapas de la noche. Un relámpago pasa por las mismas que un puesto, pero sin ruleta, sin apuesta y sin ensayo:
 * `listos`, `play` y un `score` corto.
 */
export type Phase = 'lobby' | 'spin' | 'bet' | 'ensayo' | 'listos' | 'play' | 'score' | 'podium';

/** Los colores de jugador, en el orden en que se reparten. */
export const COLORS = [0x38c8e8, 0xff5a5f, 0x4fd97a, 0xa371f7, 0xff7a1a, 0xff7eb6, 0xc6e04a, 0xa8d4f0];
export const COLOR_NAMES = ['Cian', 'Coral', 'Verde', 'Violeta', 'Naranja', 'Rosa', 'Lima', 'Celeste'];

// --- Los puestos ---
export type StandId = 'latas' | 'martillo' | 'chocadores' | 'patos' | 'sillas' | 'sortija' | 'cigarrillo' | 'sapo' | 'cinchada' | 'bomba';
/** Los relámpagos: diez segundos entre puesto y puesto, sin explicación. */
export type FlashId = 'globo' | 'reloj' | 'tortazo' | 'cuantos';
export type GameId = StandId | FlashId;
/** Qué muestra el celular para jugar cada puesto. */
export type Control = 'mira' | 'palanca' | 'boton' | 'riel' | 'mantener' | 'tirar' | 'ritmo' | 'caras' | 'numeros';

export interface GameSpec<T extends GameId = GameId> {
  id: T;
  name: string;
  /** Cómo se lee en un gajo de la ruleta. */
  short: string;
  /** La única instrucción que se lee en la pared. */
  rule: string;
  /** Cómo se juega, en el celular: dos pasos que se leen de un vistazo. */
  how: readonly [string, string];
  control: Control;
  /** El rótulo del botón, y si hay que dejarlo apretado. */
  button: string;
  hold?: boolean;
  /** Lo que hace el que ya perdió: nadie se queda mirando. */
  out?: { how: string; button: string; control: Control };
  seconds: number;
}

export const GAMES: readonly GameSpec<StandId>[] = [
  { id: 'latas', name: 'Tiro a las latas', short: 'LATAS', rule: 'Volteá latas. La dorada vale tres.', how: ['Mové el dedo por el cuadro: la mira lo sigue.', 'La dorada sostiene la pila: si cae, las de arriba son tuyas.'], control: 'mira', button: 'Tirar', seconds: 60 },
  { id: 'cigarrillo', name: 'Cigarrillo 43', short: '43', rule: 'Caminá mientras canta. Cuando mira, nadie se mueve.', how: ['Dejá apretado para caminar.', 'Cuando el pregonero se da vuelta, soltá y no muevas ni el celular.'], control: 'mantener', button: 'Caminar', hold: true, seconds: 60 },
  { id: 'martillo', name: 'El martillo', short: 'MARTILLO', rule: 'Pegá cuando la pesa esté bien arriba. Tres golpes, suman todos.', how: ['La pesa sube y baja sola, cada vez más rápido.', 'Pegá bien arriba. Si pasás la marca suena la campana.'], control: 'boton', button: 'Golpear', seconds: 45 },
  { id: 'cinchada', name: 'La cinchada', short: 'CINCHADA', rule: 'Todos juntos con el bombo. El tirón fuera de compás no sirve.', how: ['Tocá, o pegale un tirón al celular, justo con el bombo.', 'Un solo tirón por golpe: aporrear te frena.'], control: 'ritmo', button: 'Tirar', seconds: 60 },
  { id: 'chocadores', name: 'Autitos chocadores', short: 'AUTITOS', rule: 'No te caigas de la pista. El último en pie gana.', how: ['Apoyá el pulgar y arrastrá para manejar.', 'Embestí para empujar a los demás. Ojo cerca del borde.'], control: 'palanca', button: 'Embestir', seconds: 75, out: { how: 'Apuntá y tirales agua con jabón: el que la pisa patina.', button: 'Tirar el balde', control: 'palanca' } },
  { id: 'sapo', name: 'El sapo', short: 'SAPO', rule: 'Embocá las fichas. La boca del sapo vale diez.', how: ['Deslizá la ficha para arriba y soltala.', 'Más largo, más lejos cae. Si te vas de costado, se va de costado.'], control: 'tirar', button: 'Tirar', seconds: 45 },
  { id: 'patos', name: 'Pesca de patos', short: 'PATOS', rule: 'Pescá patos. El dorado vale 5 y el negro resta 2.', how: ['Deslizá para caminar alrededor del estanque.', 'Dejá apretado para bajar la caña, un poco antes de que pase el pato.'], control: 'riel', button: 'Bajar la caña', hold: true, seconds: 60 },
  { id: 'bomba', name: 'La bomba de agua', short: 'BOMBA', rule: 'Mientras la tenés, sumás. Si te revienta en la mano, perdés.', how: ['Cuando la tengas, aguantá: cada segundo paga más.', 'Tocá una cara para tirársela antes de que explote.'], control: 'caras', button: '', seconds: 55 },
  { id: 'sillas', name: 'Sillas musicales', short: 'SILLAS', rule: 'Cuando pare la música, sentate.', how: ['Deslizá para apurarte o demorarte alrededor de las sillas.', 'Sentate cuando pare. Hay paradas falsas: si te apurás, tropezás.'], control: 'riel', button: 'Sentarme', seconds: 70, out: { how: 'Cortá la música de mentira: el que se siente, tropieza.', button: '¡Amagar!', control: 'boton' } },
  { id: 'sortija', name: 'La sortija', short: 'SORTIJA', rule: 'Agarrá la sortija cuando pases.', how: ['La calesita gira sola: tocá justo cuando pasás.', 'El sortijero amaga: si manoteás el aire, perdés una vuelta.'], control: 'boton', button: 'Agarrar', seconds: 50 },
];
export const FLASHES: readonly GameSpec<FlashId>[] = [
  { id: 'globo', name: 'El globo', short: 'GLOBO', rule: 'Inflalo lo más grande que puedas. Si revienta, nada.', how: ['Dejá apretado para inflar.', 'Al soltar queda atado: no hay segunda oportunidad.'], control: 'mantener', button: 'Inflar', hold: true, seconds: 10 },
  { id: 'reloj', name: 'Siete justos', short: 'RELOJ', rule: 'Tocá a los siete segundos exactos.', how: ['Contá hasta siete.', 'El reloj se tapa enseguida.'], control: 'boton', button: '¡Ahora!', seconds: 10 },
  { id: 'tortazo', name: 'Tortazo', short: 'TORTAZO', rule: 'Agachate cuando tire la torta. Ojo, que amaga.', how: ['Tocá apenas suelta la torta.', 'Si te agachás en el amague, te la comés.'], control: 'boton', button: 'Agacharme', seconds: 14 },
  { id: 'cuantos', name: '¿Cuántos eran?', short: 'CUÁNTOS', rule: 'Contá los patos amarillos.', how: ['Pasan corriendo una sola vez.', 'Tocá el número. Si acertás, gana el más rápido.'], control: 'numeros', button: '', seconds: 11 },
];
const ALL: readonly GameSpec[] = [...GAMES, ...FLASHES];
export const gameOf = (id: GameId): GameSpec => ALL.find((g) => g.id === id) || ALL[0];
export const isFlash = (id: GameId): id is FlashId => FLASHES.some((g) => g.id === id);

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

/** Un relámpago paga al primero y al segundo. */
export const FLASH_PAY = [2, 1];

/** Una noche es una lista de pasos: `p` es un puesto y `r`, un relámpago. */
export interface NightLength { id: 'corta' | 'normal' | 'larga'; name: string; minutes: number; plan: string }
export const LENGTHS: readonly NightLength[] = [
  { id: 'corta', name: 'Corta', minutes: 5, plan: 'pprprp' },
  { id: 'normal', name: 'Normal', minutes: 9, plan: 'pprpprpprp' },
  { id: 'larga', name: 'Larga', minutes: 13, plan: 'pprpprpprpprpp' },
];
export const lengthOf = (id: NightLength['id']): NightLength => LENGTHS.find((l) => l.id === id) || LENGTHS[1];
export const standsIn = (plan: string): number => plan.split('p').length - 1;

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
  sapos: number;
  /** Puestos ganados de cada juego. */
  wins: Partial<Record<GameId, number>>;
  /** Cuántas veces jugó cada puesto: el ensayo solo aparece si hay alguien que no lo conoce. */
  plays: Partial<Record<GameId, number>>;
}
export const emptyStats = (): Stats => ({ noches: 0, ganadas: 0, fichas: 0, puestos: 0, robos: 0, robado: 0, apuestas: 0, campanas: 0, doradas: 0, sortijas: 0, sapos: 0, wins: {}, plays: {} });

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
  { part: 'gorro', id: 'visera', name: 'Visera', how: 'Volteá 3 latas doradas', got: (s) => s.doradas >= 3 },
  { part: 'gorro', id: 'lana', name: 'Gorro de lana', how: 'Jugá 3 noches', got: (s) => s.noches >= 3 },
  { part: 'gorro', id: 'pato', name: 'Gorro de pato', how: 'Ganá en la pesca de patos', got: (s) => (s.wins.patos || 0) >= 1 },
  { part: 'gorro', id: 'galera', name: 'Galera', how: 'Ganá una noche', got: (s) => s.ganadas >= 1 },
  { part: 'gorro', id: 'corona', name: 'Corona', how: 'Ganá 5 noches', got: (s) => s.ganadas >= 5 },
  { part: 'gorro', id: 'sapo', name: 'Gorro de sapo', how: 'Embocá 3 veces en la boca del sapo', got: (s) => s.sapos >= 3 },

  { part: 'extra', id: 'nada', name: 'Sin accesorio', how: '', got: free },
  { part: 'extra', id: 'panuelo', name: 'Pañuelo', how: '', got: free },
  { part: 'extra', id: 'mono', name: 'Moño', how: '', got: free },
  { part: 'extra', id: 'escarapela', name: 'Escarapela', how: 'Agarrá 10 sortijas', got: (s) => s.sortijas >= 10 },
  { part: 'extra', id: 'delantal', name: 'Delantal', how: 'Ganá 10 puestos', got: (s) => s.puestos >= 10 },
  { part: 'extra', id: 'capa', name: 'Capa', how: 'Ganá en seis puestos distintos', got: (s) => GAMES.filter((g) => (s.wins[g.id] || 0) >= 1).length >= 6 },
  { part: 'extra', id: 'salvavidas', name: 'Salvavidas', how: 'Ganá en la bomba de agua', got: (s) => (s.wins.bomba || 0) >= 1 },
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

/** El muñeco en cuatro letras, una por parte: en el mensaje que va a todos cada byte cuenta. */
export const packLook = (look: Look): string => PARTS.map((p) => Math.max(0, cosmeticsOf(p.id).findIndex((c) => c.id === look[p.id])).toString(36)).join('');
export function unpackLook(color: number, text: string): Look {
  const out = { ...defaultLook(0), color };
  PARTS.forEach((p, i) => { const item = cosmeticsOf(p.id)[parseInt(text[i], 36)]; if (item) out[p.id] = item.id; });
  return out;
}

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
  { nights: 0, title: 'El club apagado', text: 'El Sportivo La Cinta lleva dos inviernos sin kermés. La comisión juntó diez puestos, una ruleta vieja y un cable de focos. Esta noche se prueba si prende.', adds: 'La ruleta y los diez puestos' },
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
  /** Los pasos de la noche y por cuál va. */
  plan: string;
  step: number;
  final: boolean;
  /** Lo que se juega es un relámpago. */
  flash: boolean;
  game: GameId | null;
  /** Segundos que le quedan a la fase. */
  left: number;
  seats: Seat[];
  /** El resultado del último puesto, cuando se reparten las fichas. */
  rows: RoundRow[];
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
export interface PublicSeat { id: number; name: string; color: number; /** El muñeco en cuatro letras; ver [packLook]. */ look: string; chips: number; bot: boolean; on: boolean; alive: boolean }
export type Wire = Omit<Shared, 'seats' | 'rows' | 'awards' | 'unlocks'> & { seats: PublicSeat[] };

export function toWire(sh: Shared): Wire {
  return {
    phase: sh.phase, lead: sh.lead, length: sh.length, bots: sh.bots, plan: sh.plan, step: sh.step, final: sh.final, flash: sh.flash, game: sh.game, left: sh.left,
    chooser: sh.chooser, choices: sh.choices, chapter: sh.chapter, newChapter: sh.newChapter, note: sh.note, volume: sh.volume, card: sh.phase === 'podium' ? sh.card : null,
    seats: sh.seats.map((s) => ({ id: s.id, name: s.name, color: s.look.color, look: packLook(s.look), chips: s.chips, bot: s.bot, on: s.on, alive: s.alive })),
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
  /** Los premios que le ofrecen ahora: elige uno, en secreto, mientras se reparten las fichas. */
  offer: PrizeId[];
  bet: number;
  used: PrizeId | null;
  stats: Stats;
  /** Avisos del puesto: 0 nada, o milisegundos de vibración. */
  buzz: number;
  /** Lo que el puesto le dice a este celular, en pocas palabras. */
  hud: string;
  /** En qué está este jugador, en una palabra: el celular cambia de color y de vibración con eso. */
  now: string;
}

export type Command =
  | { a: 'wear'; part: Part | 'color'; id: string | number }
  | { a: 'length'; d: 1 | -1 } | { a: 'bots'; d: 1 | -1 } | { a: 'volume'; d: 1 | -1 }
  | { a: 'start' } | { a: 'lobby' } | { a: 'close' } | { a: 'skip' }
  | { a: 'bet'; n: number } | { a: 'use'; prize: PrizeId }
  | { a: 'choose'; game: GameId }
  | { a: 'take'; i: number }
  | { a: 'tap'; b: number; x?: number; y?: number };

export interface RosterEntry { id: number; name: string; on: boolean; boss?: boolean }

export type FromRoom =
  | { t: 'joined'; id: number; key: string; name: string }
  | { t: 'error'; code: 'room' | 'name' | 'full' | 'moved' | 'out' }
  | { t: 'all'; d: Wire }
  | { t: 'you'; d: Mine }
  | { t: 'host'; on: boolean }
  | { t: 'roster'; players: RosterEntry[] }
  | { t: 'in'; id: number; s: number; x: number; y: number; b: boolean; n: boolean; k: boolean; m?: boolean }
  | { t: 'cmd'; id: number; d: Command };
