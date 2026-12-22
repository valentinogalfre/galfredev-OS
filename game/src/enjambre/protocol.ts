import type { Partida } from '../historial/registro';
/** Mensajes y catálogos compartidos entre la pared y los celulares de Enjambre. */

export type Phase = 'lobby' | 'play' | 'pick' | 'over' | 'won';
export type Difficulty = 'normal' | 'dificil' | 'pesadilla';

export const MAX_PLAYERS = 4;
export const MAX_SKILLS = 5;
export const MAX_ITEMS = 5;
export const SKILL_MAX = 6;
export const ITEM_MAX = 5;

export type HeroId = 'dev' | 'ops' | 'data' | 'sec';

export interface HeroSpec {
  id: HeroId;
  name: string;
  role: string;
  passive: string;
  start: SkillId;
  hp: number;
  speed: number;
}

export const HEROES: readonly HeroSpec[] = [
  { id: 'dev', name: 'Dev', role: 'Proyectiles', passive: '+1 proyectil en todo lo que dispara', start: 'deploy', hp: 90, speed: 7.2 },
  { id: 'ops', name: 'Ops', role: 'Aguante', passive: '+35 de vida y los golpes empujan más', start: 'firewall', hp: 135, speed: 6.6 },
  { id: 'data', name: 'Data', role: 'Área', passive: '+20% de área y recoge desde más lejos', start: 'realtime', hp: 100, speed: 7.0 },
  { id: 'sec', name: 'Sec', role: 'Críticos', passive: '+15% de crítico y esquiva más seguido', start: 'tab', hp: 95, speed: 7.8 },
];

export type SkillId =
  | 'deploy' | 'razonar' | 'realtime' | 'rayo' | 'autocompletar' | 'agente'
  | 'firewall' | 'contenedor' | 'tab' | 'flujo' | 'fork' | 'webhook';

export interface SkillSpec {
  id: SkillId;
  name: string;
  sponsor: string;
  color: string;
  desc: string;
  /** Lo que suma cada nivel, del 2 al 6. */
  levels: readonly string[];
  /** El nombre de la versión evolucionada, que se consigue con un token de jefe. */
  evo: string;
  evoDesc: string;
}

export const SKILLS: readonly SkillSpec[] = [
  { id: 'deploy', name: 'Deploy', sponsor: 'VERCEL', color: '#f1ede6', desc: 'Dispara un triángulo al bicho más cercano', levels: ['+1 proyectil', '+30% daño', 'Atraviesa 2 bichos', '+1 proyectil', '+40% daño'], evo: 'Deploy a producción', evoDesc: 'Cada triángulo explota al llegar' },
  { id: 'razonar', name: 'Razonamiento', sponsor: 'CLAUDE', color: '#d97757', desc: 'Un rayo que salta de bicho en bicho', levels: ['+2 saltos', '+30% daño', '+2 saltos', 'Más seguido', '+40% daño'], evo: 'Pensamiento extendido', evoDesc: 'El rayo se bifurca en cada salto' },
  { id: 'realtime', name: 'Realtime', sponsor: 'SUPABASE', color: '#3ecf8e', desc: 'Esferas que giran a tu alrededor', levels: ['+1 esfera', '+30% daño', '+1 esfera', 'Giran más lejos', '+2 esferas'], evo: 'Replicación', evoDesc: 'Un segundo anillo gira al revés' },
  { id: 'rayo', name: 'Rayo', sponsor: 'GROK', color: '#e4a32b', desc: 'Un haz al bicho más fuerte en rango', levels: ['+35% daño', 'Más seguido', '+35% daño', 'Haz doble', '+50% daño'], evo: 'Modo sin filtro', evoDesc: 'El haz barre todo lo que cruza' },
  { id: 'autocompletar', name: 'Autocompletar', sponsor: 'CODEX', color: '#6cc4f0', desc: 'Misiles que buscan solos', levels: ['+1 misil', '+30% daño', '+1 misil', 'Explotan en área', '+2 misiles'], evo: 'Agente de código', evoDesc: 'Cada misil lanza otro al explotar' },
  { id: 'agente', name: 'Agente', sponsor: 'DEVIN', color: '#38e8ff', desc: 'Un dron que dispara por vos', levels: ['Dispara más rápido', '+1 dron', '+35% daño', '+1 dron', '+40% daño'], evo: 'Sesiones en paralelo', evoDesc: 'Los drones levantan a los caídos' },
  { id: 'firewall', name: 'Firewall', sponsor: 'CLOUDFLARE', color: '#f48120', desc: 'Un anillo que quema y empuja', levels: ['+20% radio', '+35% daño', '+20% radio', 'Frena a los bichos', '+45% daño'], evo: 'Mitigación DDoS', evoDesc: 'Devuelve los proyectiles enemigos' },
  { id: 'contenedor', name: 'Contenedor', sponsor: 'DOCKER', color: '#2496ed', desc: 'Deja minas que atrapan y explotan', levels: ['+1 mina', '+35% daño', 'Explosión más grande', '+1 mina', '+45% daño'], evo: 'Orquestador', evoDesc: 'Las minas se encadenan entre sí' },
  { id: 'tab', name: 'Tab', sponsor: 'CURSOR', color: '#c9c4ba', desc: 'Un tajo en línea hacia donde vas', levels: ['+30% daño', 'Tajo más largo', 'Doble tajo', '+30% daño', 'Tajo hacia atrás'], evo: 'Tab Tab Tab', evoDesc: 'Tajo en las cuatro direcciones' },
  { id: 'flujo', name: 'Flujo', sponsor: 'N8N', color: '#ea4b71', desc: 'Una onda que sale cada tanto', levels: ['+25% radio', '+35% daño', 'Más seguido', '+25% radio', '+45% daño'], evo: 'Automatización', evoDesc: 'Cada baja dispara una onda chica' },
  { id: 'fork', name: 'Fork', sponsor: 'GITHUB', color: '#a371f7', desc: 'Un disparo que se parte en tres', levels: ['+30% daño', 'Se parte en cinco', '+1 disparo', '+30% daño', 'Los fragmentos rebotan'], evo: 'Merge', evoDesc: 'Los fragmentos vuelven y pegan doble' },
  { id: 'webhook', name: 'Webhook', sponsor: 'STRIPE', color: '#635bff', desc: 'Marca a un bicho: recibe más daño y suelta más', levels: ['+1 marca', '+15% daño recibido', '+1 marca', 'Suelta el doble', '+20% daño recibido'], evo: 'Suscripción', evoDesc: 'Las marcas se contagian al morir' },
];

export type ItemId = 'dano' | 'cadencia' | 'area' | 'velocidad' | 'vida' | 'regen' | 'iman' | 'critico' | 'armadura' | 'suerte' | 'xp' | 'carga';

export interface ItemSpec {
  id: ItemId;
  name: string;
  sponsor: string;
  /** Cuánto da cada punto. Una carta común da un punto; las raras dan más. */
  amount: number;
  /** El texto con `#` donde va el número. */
  text: string;
}

/** Cada sponsor tiene un objeto que va con lo que hace su habilidad. */
export const ITEMS: readonly ItemSpec[] = [
  { id: 'cadencia', name: 'Caché en el borde', sponsor: 'VERCEL', amount: 9, text: '−#% de espera entre ataques' },
  { id: 'critico', name: 'Pensar dos veces', sponsor: 'CLAUDE', amount: 8, text: '+#% de crítico' },
  { id: 'regen', name: 'Backup automático', sponsor: 'SUPABASE', amount: 0.6, text: '+# de vida por segundo' },
  { id: 'dano', name: 'GPU extra', sponsor: 'GROK', amount: 12, text: '+#% daño' },
  { id: 'carga', name: 'Tests automáticos', sponsor: 'CODEX', amount: 15, text: '+#% de carga de la definitiva' },
  { id: 'iman', name: 'Indexador', sponsor: 'DEVIN', amount: 30, text: '+#% alcance de recogida' },
  { id: 'armadura', name: 'Rate limit', sponsor: 'CLOUDFLARE', amount: 7, text: '−#% daño recibido' },
  { id: 'vida', name: 'Réplicas', sponsor: 'DOCKER', amount: 20, text: '+# de vida' },
  { id: 'velocidad', name: 'Atajo de teclado', sponsor: 'CURSOR', amount: 7, text: '+#% velocidad' },
  { id: 'area', name: 'Nodos en cadena', sponsor: 'N8N', amount: 12, text: '+#% área' },
  { id: 'suerte', name: 'Rama nueva', sponsor: 'GITHUB', amount: 1, text: '+# cambios de cartas y mejores rarezas' },
  { id: 'xp', name: 'Facturación', sponsor: 'STRIPE', amount: 8, text: '+#% de experiencia para el equipo' },
];

/** Por qué cada sponsor da lo que da: el lema que se lee en la carta. */
export const FAMILIES: { readonly [sponsor: string]: string } = {
  VERCEL: 'Despliegue al instante: disparos rápidos',
  CLAUDE: 'Piensa antes de pegar: cadenas y críticos',
  SUPABASE: 'Datos en tiempo real: órbitas y aguante',
  GROK: 'Sin filtro: daño bruto',
  CODEX: 'Escribe solo: misiles y definitiva',
  DEVIN: 'Trabaja por vos: drones y recogida',
  CLOUDFLARE: 'Nada pasa: escudo y armadura',
  DOCKER: 'Todo en su caja: minas y vida',
  CURSOR: 'Un tab y listo: tajos y velocidad',
  N8N: 'Una cosa dispara la otra: ondas y área',
  GITHUB: 'Ramas y más ramas: fragmentos y suerte',
  STRIPE: 'Todo se cobra: marcas y experiencia',
};

/** Tener la habilidad y el objeto del mismo sponsor firma un contrato: esa habilidad pega más. */
export const CONTRACT_BONUS = 0.25;

export interface RaritySpec {
  name: string;
  color: string;
  /** Daño extra permanente que una carta de habilidad le suma a esa habilidad. */
  power: number;
  /** Puntos que suma una carta de objeto. */
  points: number;
}

export const RARITIES: readonly RaritySpec[] = [
  { name: 'Común', color: '#c9c4ba', power: 0, points: 1 },
  { name: 'Rara', color: '#38e8ff', power: 0.1, points: 1.5 },
  { name: 'Épica', color: '#a371f7', power: 0.2, points: 2 },
  { name: 'Legendaria', color: '#e4a32b', power: 0.4, points: 3 },
];

const num = (n: number): string => String(Math.round(n * 10) / 10).replace('.', ',');

/** Lo que suma una carta de objeto de esa rareza. */
export function itemText(it: ItemSpec, rarity: number): string {
  const pts = RARITIES[rarity].points;
  return it.text.replace('#', num(it.id === 'suerte' ? Math.ceil(pts) : it.amount * pts));
}

/** Una carta de mejora: una habilidad, un objeto, la evolución de una habilidad o un premio al paso. */
export interface Card {
  kind: 'skill' | 'item' | 'evo' | 'heal';
  id: string;
  /** El nivel al que queda si la elegís. */
  level: number;
  /** Índice en `RARITIES`. */
  rarity: number;
  /** Elegirla firma el contrato con su sponsor. */
  contract?: boolean;
}

export interface CardText {
  /** El sponsor, o de dónde sale la carta. */
  from: string;
  color: string;
  title: string;
  /** Lo que hace. */
  desc: string;
  /** Lo que suma por su rareza, si suma algo. */
  bonus: string;
  /** Por qué te la ofrecen. */
  why: string;
}

/** Los textos de una carta: los mismos en la pared y en el celular. */
export function cardText(c: Card): CardText | null {
  const rar = RARITIES[c.rarity] || RARITIES[0];
  if (c.kind === 'heal') return { from: 'Mantenimiento', color: '#4fd97a', title: 'Reparar', desc: 'Recuperás la mitad de la vida', bonus: '', why: 'No queda nada más para subir' };
  if (c.kind === 'item') {
    const it = ITEMS.find((x) => x.id === c.id);
    if (!it) return null;
    const sk = SKILLS.find((x) => x.sponsor === it.sponsor);
    return {
      from: it.sponsor, color: sk ? sk.color : '#f1ede6', title: it.name, desc: itemText(it, c.rarity), bonus: '',
      why: c.contract && sk ? `Contrato con ${it.sponsor}: ${sk.name} pega ${CONTRACT_BONUS * 100}% más` : c.level > 1 ? `Ya lo tenés: nivel ${c.level - 1} → ${c.level}` : FAMILIES[it.sponsor],
    };
  }
  const sk = SKILLS.find((x) => x.id === c.id);
  if (!sk) return null;
  if (c.kind === 'evo') return { from: sk.sponsor, color: sk.color, title: sk.evo, desc: sk.evoDesc, bonus: '', why: `Evolución de ${sk.name}: premio del jefe` };
  return {
    from: sk.sponsor, color: sk.color, title: sk.name, desc: c.level === 1 ? sk.desc : sk.levels[c.level - 2],
    bonus: rar.power ? `+${rar.power * 100}% de daño para siempre` : '',
    why: c.contract ? `Contrato con ${sk.sponsor}: pega ${CONTRACT_BONUS * 100}% más` : c.level > 1 ? `Ya la tenés: nivel ${c.level - 1} → ${c.level}` : FAMILIES[sk.sponsor],
  };
}

export const PLAYER_COLORS = [0x4c8dff, 0xff5a5f, 0x4fd97a, 0xf4c430];

export interface SectorInfo {
  name: string;
  tag: string;
  boss: string;
}

export const SECTORS: readonly SectorInfo[] = [
  { name: 'Sala de racks', tag: 'SECTOR 01', boss: 'Null Pointer' },
  { name: 'Refrigeración', tag: 'SECTOR 02', boss: 'Memory Leak' },
  { name: 'Núcleo de red', tag: 'SECTOR 03', boss: 'Botnet' },
  { name: 'El kernel', tag: 'SECTOR 04', boss: 'Kernel Panic' },
];

/** La experiencia viene en cristales: el color dice cuánto vale. */
export const GEM_TIERS: readonly { name: string; min: number; color: string; text: string }[] = [
  { name: 'Bit', min: 0, color: '#38e8ff', text: 'Vale 1 o 2. Lo suelta casi todo.' },
  { name: 'Byte', min: 3, color: '#4fd97a', text: 'Vale de 3 a 9. Bichos grandes y, con suerte, cualquiera.' },
  { name: 'Mega', min: 10, color: '#a371f7', text: 'Vale de 10 a 39. Minijefes y golpes de suerte.' },
  { name: 'Giga', min: 40, color: '#e4a32b', text: 'Vale 40 o más. Jefes, el dorado y los minijefes pesados.' },
];
export function gemTier(v: number): number {
  return v >= 40 ? 3 : v >= 10 ? 2 : v >= 3 ? 1 : 0;
}

/** Los jefes: cada sector despierta a uno de dos, al azar. */
export const BOSSES: { readonly [kind: string]: { name: string; sector: number; hint: string } } = {
  null: { name: 'Null Pointer', sector: 0, hint: 'Toma carrera y embiste: correte de la línea roja.' },
  loop: { name: 'Infinite Loop', sector: 0, hint: 'Gira tirando en espiral y cada tanto se recalienta y frena: ahí se le pega.' },
  leak: { name: 'Memory Leak', sector: 1, hint: 'Al morir se parte en tres, dos veces. Limpiá los chicos.' },
  gc: { name: 'Garbage Collector', sector: 1, hint: 'Te aspira y aplasta: esquivá hacia afuera cuando marca el piso.' },
  nodo: { name: 'Botnet', sector: 2, hint: 'Solo un nodo está sin escudo a la vez. Cuantos menos quedan, más tiran.' },
  ransom: { name: 'Ransomware', sector: 2, hint: 'Tiene escudo hasta que rompan las tres llaves. Después, diez segundos para pegarle.' },
  kernel: { name: 'Kernel Panic', sector: 3, hint: 'Tres fases. En la última, los anillos tienen un solo hueco.' },
};

/** Cada sector, salvo el primero, llega con un incidente que cambia las reglas. */
export const INCIDENTS: readonly { id: string; name: string; desc: string }[] = [
  { id: 'overclock', name: 'Overclock', desc: 'Los bichos corren más y dan más experiencia' },
  { id: 'densidad', name: 'Fuga de procesos', desc: 'Entran muchos más bichos, pero más flojos' },
  { id: 'ddos', name: 'Lluvia de paquetes', desc: 'Cada tanto se marca el piso bajo cada uno' },
  { id: 'fiebre', name: 'Fiebre del oro', desc: 'Más dorados y más minijefes' },
  { id: 'blindaje', name: 'Parche de seguridad', desc: 'Bichos más duros que sueltan más vida' },
];

export const DIFFICULTIES: readonly { id: Difficulty; name: string; hp: number; dmg: number }[] = [
  { id: 'normal', name: 'Normal', hp: 1, dmg: 1 },
  { id: 'dificil', name: 'Difícil', hp: 1.5, dmg: 1.25 },
  { id: 'pesadilla', name: 'Pesadilla', hp: 2, dmg: 1.55 },
];

export interface SeatState {
  id: number;
  name: string;
  color: number;
  hero: HeroId;
  hp: number;
  maxHp: number;
  downed: boolean;
  /** Caído: segundos que faltan para levantarse solo. */
  back?: number;
  rescue?: { percent: number; active: boolean };
  /** Décimas de segundo para volver a esquivar. */
  dashWait?: number;
  kills: number;
  dashReady: boolean;
  /** De 0 a 1: cuánto falta para la definitiva. */
  ult: number;
  skills: { id: SkillId; lv: number; evo: boolean; pow: number; contract: boolean }[];
  items: { id: ItemId; lv: number; pts: number }[];
  cards: Card[];
  picked: boolean;
  rerolls: number;
  /** Para la hoja de stats: daño, velocidad de ataque, área y velocidad en porcentaje; crítico y armadura en puntos. */
  stats: { dmg: number; rate: number; area: number; speed: number; crit: number; armor: number };
}

/** Lo que se ajusta desde el celular del líder y queda guardado en el proyector. */
export interface Settings {
  /** Volumen general, de 0 a 10. */
  vol: number;
  /** Cuánto tiembla la cámara: 0 nada, 1 poco, 2 normal. */
  shake: number;
  /** Mostrar los números de daño. */
  nums: boolean;
  /** Mostrar los cuadros por segundo. */
  fps: boolean;
}
export const DEFAULT_SETTINGS: Settings = { vol: 7, shake: 2, nums: true, fps: true };

export interface Shared {
  phase: Phase;
  difficulty: Difficulty;
  lead: number | null;
  sector: number;
  level: number;
  time: number;
  pickTime: number;
  /** Por qué se eligen cartas: subida de nivel, cofre escondido o token de jefe. */
  pickWhy: 'nivel' | 'cofre' | 'token';
  secrets: number;
  seats: SeatState[];
  best: number;
  settings: Settings;
  /** El nombre del jefe de este sector y, si hay, el incidente. */
  boss: string;
  incident: string;
  /** La ficha de la partida que acaba de terminar, para la imagen del resultado. */
  card?: Partida | null;
}

export type Command =
  | { a: 'name'; name: string }
  | { a: 'hero'; hero: HeroId }
  | { a: 'difficulty'; difficulty: Difficulty }
  | { a: 'pick'; i: number }
  | { a: 'reroll' }
  | { a: 'set'; k: 'vol' | 'shake' | 'nums' | 'fps'; v: number }
  | { a: 'start' }
  | { a: 'again' }
  | { a: 'lobby' }
  | { a: 'exit' };

export interface RosterEntry {
  id: number;
  name: string;
  on: boolean;
}

export type FromRoom =
  | { t: 'roster'; players: RosterEntry[] }
  | { t: 'in'; id: number; s: number; x: number; y: number; b: boolean; n: boolean; k: boolean }
  | { t: 'cmd'; id: number; d: Command }
  | { t: 'joined'; id: number; key: string; name: string }
  | { t: 'all'; d: Shared }
  | { t: 'you'; d: { buzz?: number } }
  | { t: 'error'; code: 'room' | 'name' | 'full' | 'moved' | 'out' };
