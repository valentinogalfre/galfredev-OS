/**
 * La simulación de Enjambre. Corre solo en la pared: los celulares mandan hacia dónde van y la pared
 * decide todo lo demás. No dibuja nada; lo que hay para mostrar sale por [events].
 */
import {
  CONTRACT_BONUS, DIFFICULTIES, HEROES, INCIDENTS, ITEMS, ITEM_MAX, MAX_ITEMS, MAX_PLAYERS, MAX_SKILLS, RARITIES, SKILLS, SKILL_MAX, gemTier,
  type Card, type Difficulty, type HeroId, type ItemId, type SkillId,
} from './protocol.ts';
import {
  GH, GW, POOL, TILE, blocked, breakCrack, buildMap, flowField, openGate, sectorAt, solid, tileAt,
  type GameMap, type Poi,
} from './map.ts';

export const VIEW_HW = 17;
export const VIEW_HH = 9.5;
export const MAX_ENEMIES = 180;
export const MAX_SHOTS = 160;
export const MAX_FOE_SHOTS = 80;
export const MAX_GEMS = 220;
export const MAX_MINES = 24;
const PLAYER_R = 0.45;
const CELL = 4;
const CW = Math.ceil((GW * TILE) / CELL);
const CH = Math.ceil((GH * TILE) / CELL);
const QUOTA = [240, 340, 440, 60];
/** Si el grupo se queda dando vueltas, el jefe despierta igual a los cuatro minutos. */
const SECTOR_LIMIT = 240;
const PICK_TIME = 14;

export type EnemyKind = 'bug' | 'acaro' | 'glitch' | 'gusano' | 'troyano' | 'dorado' | 'daemon' | 'overflow' | 'null' | 'leak' | 'nodo' | 'kernel' | 'loop' | 'gc' | 'ransom';
/** Cuántos segundos tarda un caído en reiniciarse solo si nadie lo levanta. */
export const REBOOT: { [k: string]: number } = { normal: 25, dificil: 60, pesadilla: 90 };
export const REVIVE_RADIUS = 1.8;
export const REVIVE_TIME = 2.2;

/** Dejar el 100 % para cuando el jugador ya está de pie. */
export function rescuePercent(p: Player): number {
  return Math.min(99, Math.floor(p.reviveT * 100 / REVIVE_TIME));
}

export const KINDS: readonly EnemyKind[] = ['bug', 'acaro', 'glitch', 'gusano', 'troyano', 'dorado', 'daemon', 'overflow', 'null', 'leak', 'nodo', 'kernel', 'loop', 'gc', 'ransom'];
const IS_BOSS: { [k: string]: boolean } = { null: true, leak: true, nodo: true, kernel: true, loop: true, gc: true, ransom: true };

interface KindSpec { hp: number; speed: number; dmg: number; r: number; xp: number }
const SPEC: Record<EnemyKind, KindSpec> = {
  bug: { hp: 14, speed: 3.2, dmg: 4, r: 0.5, xp: 1 },
  acaro: { hp: 8, speed: 5.2, dmg: 3, r: 0.35, xp: 1 },
  glitch: { hp: 26, speed: 2.6, dmg: 5, r: 0.55, xp: 2 },
  gusano: { hp: 90, speed: 2.0, dmg: 10, r: 0.85, xp: 5 },
  troyano: { hp: 18, speed: 4.4, dmg: 12, r: 0.5, xp: 2 },
  dorado: { hp: 120, speed: 6.2, dmg: 0, r: 0.6, xp: 60 },
  daemon: { hp: 70, speed: 0.9, dmg: 4, r: 0.7, xp: 6 },
  overflow: { hp: 30, speed: 3.0, dmg: 6, r: 0.55, xp: 3 },
  loop: { hp: 2900, speed: 5, dmg: 13, r: 2.0, xp: 40 },
  gc: { hp: 5600, speed: 3.1, dmg: 14, r: 2.4, xp: 50 },
  ransom: { hp: 3000, speed: 0, dmg: 14, r: 2.0, xp: 50 },
  null: { hp: 3600, speed: 3.4, dmg: 14, r: 2.0, xp: 40 },
  leak: { hp: 1900, speed: 2.6, dmg: 12, r: 2.4, xp: 14 },
  nodo: { hp: 190, speed: 0, dmg: 14, r: 1.2, xp: 10 },
  kernel: { hp: 12000, speed: 2.8, dmg: 16, r: 2.8, xp: 80 },
};

export interface Enemy {
  alive: boolean;
  id: number;
  kind: EnemyKind;
  x: number; y: number;
  vx: number; vy: number;
  hp: number; maxHp: number;
  r: number; speed: number; dmg: number;
  elite: boolean; boss: boolean;
  /** Cuánto le queda de marca de Webhook, y cuánto daño de más recibe. */
  mark: number; markAmp: number;
  slow: number; stun: number;
  orbCd: number; auraCd: number; biteCd: number; shootCd: number;
  flash: number;
  /** Para los jefes: el reloj de su rutina, en qué paso está y su generación o número de nodo. */
  t: number; mode: number; gen: number;
  /** El reloj de la mecánica especial de jefes y minijefes. */
  aux: number;
  shielded: boolean;
  /** Qué minijefe es (índice en `MINIS`), o -1. */
  mini: number;
  /** Adónde va a caer: lo usan los que se teletransportan. */
  tx: number; ty: number;
}

/** `pow` es el daño extra que le fueron sumando las cartas raras; `contract`, si además tiene el objeto de su sponsor. */
export interface OwnedSkill { id: SkillId; lv: number; evo: boolean; cd: number; aux: number; pow: number; contract: boolean }
export interface OwnedItem { id: ItemId; lv: number; pts: number }

export interface Player {
  id: number; name: string; color: number; hero: HeroId;
  x: number; y: number; dirX: number; dirY: number; moving: boolean;
  hp: number; maxHp: number; downed: boolean; reviveT: number; receivingHelp: boolean;
  /** Segundos que lleva caído: pasado REBOOT se levanta solo, para que nadie mire la partida entera desde el piso. */
  downT: number;
  kills: number;
  dashT: number; dashCd: number; dashDx: number; dashDy: number;
  invuln: number; ult: number; ultT: number; hitFlash: number;
  skills: OwnedSkill[]; items: OwnedItem[];
  cards: Card[]; picked: boolean; rerolls: number;
  inX: number; inY: number; inDash: boolean; inUlt: boolean; dashPending: boolean; ultPending: boolean;
  dmg: number; cdMul: number; area: number; speed: number; regen: number; magnet: number; crit: number; armor: number; luck: number; charge: number;
  duck: boolean; novaBudget: number;
}

export interface Shot {
  alive: boolean; x: number; y: number; vx: number; vy: number; life: number; dmg: number; r: number;
  pierce: number;
  /** 0 Deploy, 1 misil, 2 dron, 3 Fork, 4 fragmento, 5 definitiva. */
  kind: number;
  owner: number; target: number; last: number; flags: number;
}
/** Una zona de peligro: avisa en el piso durante `t` segundos y después explota. */
export interface Hazard { alive: boolean; x: number; y: number; r: number; t: number; total: number; dmg: number }
export const MAX_HAZARDS = 20;
/** Los minijefes: sale uno al azar, cada uno con su maña. */
export const MINIS: readonly { kind: EnemyKind; name: string; hint: string }[] = [
  { kind: 'bug', name: 'STACK OVERFLOW', hint: 'Salta y aplasta: salgan del círculo' },
  { kind: 'acaro', name: 'RACE CONDITION', hint: 'Rápido y tira en abanico' },
  { kind: 'gusano', name: 'FORK BOMB', hint: 'Al morir se multiplica' },
  { kind: 'glitch', name: 'ZERO DAY', hint: 'Anillos de tiros y zonas marcadas' },
  { kind: 'troyano', name: 'PHISHING', hint: 'Aparece donde marca el piso' },
  { kind: 'gusano', name: 'MEMORY HOG', hint: 'Te tironea hacia él y suelta un anillo' },
  { kind: 'glitch', name: 'SPAGHETTI CODE', hint: 'Marca una fila de explosiones hacia vos' },
  { kind: 'bug', name: 'CRYPTOMINER', hint: 'Embiste y deja el piso minado' },
];
export interface FoeShot { alive: boolean; x: number; y: number; vx: number; vy: number; life: number; dmg: number }
/** kind: 0 experiencia, 1 vida. */
export interface Gem { alive: boolean; x: number; y: number; v: number; kind: number }
export interface Mine { alive: boolean; x: number; y: number; owner: number; dmg: number; r: number; life: number; chain: boolean }

export interface SimEvent {
  t: string;
  x?: number; y?: number; x2?: number; y2?: number;
  r?: number; d?: number; c?: number; id?: number; k?: string; s?: string; p?: number[];
}

export interface PlayerSeed { id: number; name: string; color: number; hero: HeroId }

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lvOf = (list: readonly { id: string; lv: number }[], id: string): number => {
  for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i].lv;
  return 0;
};

export class EnjambreSim {
  readonly map: GameMap;
  readonly difficulty: Difficulty;
  players: Player[] = [];
  enemies: Enemy[] = [];
  shots: Shot[] = [];
  foeShots: FoeShot[] = [];
  gems: Gem[] = [];
  mines: Mine[] = [];
  hazards: Hazard[] = [];
  events: SimEvent[] = [];

  time = 0;
  level = 1;
  xp = 0;
  sector = 0;
  sectorKills = 0;
  sectorTime = 0;
  bossUp = false;
  /** Segundos que lleva la pelea con el jefe. Pasados los 150 se recalienta y cada golpe le duele más. */
  bossClock = 0;
  /** Jugando solo no hay quien te levante: un respaldo por sector te salva una vez. */
  backup = 0;
  secrets = 0;
  enemyCount = 0;
  /** El centro del grupo: ahí mira la cámara. */
  cx = 0;
  cy = 0;
  over = false;
  won = false;
  /** Si hay cartas para elegir, por qué. El juego queda en pausa mientras. */
  pick: 'nivel' | 'cofre' | 'token' | null = null;
  pickTime = 0;

  private rng: () => number;
  private nextId = 1;
  private pendingPicks: ('nivel' | 'cofre' | 'token')[] = [];
  private spawnBank = 0;
  /** Qué jefe despierta en cada sector: uno de dos, al azar. */
  bossKinds: EnemyKind[];
  /** El incidente del sector (índice en `INCIDENTS`), o -1. */
  incident = -1;
  private incidentT = 6;
  private lastMini = -1;
  private eliteT = 50;
  private surgeT = 75;
  private goldT = 40;
  private fieldT = 0;
  private terminalT = 0;
  private hpMul: number;
  private dmgMul: number;
  private xpMul = 1;
  private field = new Uint8Array(GW * GH);
  private queue = new Int32Array(GW * GH);
  private cellHead = new Int16Array(CW * CH);
  private cellNext = new Int16Array(MAX_ENEMIES);
  /** El resultado de la última [query]: índices de enemigos. */
  near = new Int16Array(MAX_ENEMIES);

  constructor(difficulty: Difficulty, seeds: PlayerSeed[], seed = Date.now()) {
    this.map = buildMap();
    this.difficulty = difficulty;
    this.rng = mulberry32(seed);
    const coin = mulberry32(seed ^ 0x5eed);
    this.bossKinds = [coin() < 0.5 ? 'null' : 'loop', coin() < 0.5 ? 'leak' : 'gc', coin() < 0.5 ? 'nodo' : 'ransom', 'kernel'];
    const diff = DIFFICULTIES.find((d) => d.id === difficulty) ?? DIFFICULTIES[0];
    const list = seeds.slice(0, MAX_PLAYERS);
    this.hpMul = diff.hp * (1 + 0.35 * (list.length - 1));
    this.dmgMul = diff.dmg;
    this.backup = list.length === 1 ? 1 : 0;
    for (let i = 0; i < MAX_ENEMIES; i++) {
      this.enemies.push({ alive: false, id: 0, kind: 'bug', x: 0, y: 0, vx: 0, vy: 0, hp: 0, maxHp: 0, r: 0, speed: 0, dmg: 0, elite: false, boss: false, mark: 0, markAmp: 0, slow: 0, stun: 0, orbCd: 0, auraCd: 0, biteCd: 0, shootCd: 0, flash: 0, t: 0, aux: 0, mode: 0, gen: 0, shielded: false, mini: -1, tx: 0, ty: 0 });
    }
    for (let i = 0; i < MAX_SHOTS; i++) this.shots.push({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, dmg: 0, r: 0, pierce: 0, kind: 0, owner: 0, target: -1, last: 0, flags: 0 });
    for (let i = 0; i < MAX_FOE_SHOTS; i++) this.foeShots.push({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, dmg: 0 });
    for (let i = 0; i < MAX_HAZARDS; i++) this.hazards.push({ alive: false, x: 0, y: 0, r: 0, t: 0, total: 0, dmg: 0 });
    for (let i = 0; i < MAX_GEMS; i++) this.gems.push({ alive: false, x: 0, y: 0, v: 0, kind: 0 });
    for (let i = 0; i < MAX_MINES; i++) this.mines.push({ alive: false, x: 0, y: 0, owner: 0, dmg: 0, r: 0, life: 0, chain: false });
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const hero = HEROES.find((h) => h.id === s.hero) ?? HEROES[0];
      const a = (i / Math.max(1, list.length)) * Math.PI * 2;
      const p: Player = {
        id: s.id, name: s.name, color: s.color, hero: hero.id,
        x: this.map.spawn.x + Math.cos(a) * 1.4, y: this.map.spawn.y + Math.sin(a) * 1.4, dirX: 1, dirY: 0, moving: false,
        hp: hero.hp, maxHp: hero.hp, downed: false, reviveT: 0, receivingHelp: false, downT: 0, kills: 0,
        dashT: 0, dashCd: 0, dashDx: 1, dashDy: 0, invuln: 0, ult: 0, ultT: 0, hitFlash: 0,
        skills: [{ id: hero.start, lv: 1, evo: false, cd: 0.5, aux: 0, pow: 0, contract: false }], items: [],
        cards: [], picked: false, rerolls: 2,
        inX: 0, inY: 0, inDash: false, inUlt: false, dashPending: false, ultPending: false,
        dmg: 1, cdMul: 1, area: 1, speed: hero.speed, regen: 0, magnet: 2.6, crit: 0.05, armor: 0, luck: 0, charge: 1,
        duck: false, novaBudget: 0,
      };
      this.players.push(p);
      this.refresh(p);
      p.hp = p.maxHp;
    }
    this.cellHead.fill(-1);
    this.centroid();
    this.say('SECTOR 01', 'Sala de racks');
  }

  // --- Lo que piden los celulares ---

  setInput(id: number, x: number, y: number, dash: boolean, ult: boolean): void {
    const p = this.byId(id);
    if (!p) return;
    p.inX = Math.max(-1, Math.min(1, x || 0));
    p.inY = Math.max(-1, Math.min(1, y || 0));
    // El puente puede entregar el toque y la suelta en el mismo cuadro.
    // Recordar el flanco y su dirección, no solo el último estado del botón.
    if (!this.pick && !p.downed) {
      if (dash && !p.inDash && p.dashCd <= 0.12) {
        p.dashPending = true;
        const m = Math.hypot(p.inX, p.inY);
        p.dashDx = m > 0.12 ? p.inX / m : p.dirX;
        p.dashDy = m > 0.12 ? p.inY / m : p.dirY;
      }
      if (ult && !p.inUlt && p.ult >= 1) p.ultPending = true;
    }
    p.inDash = dash;
    p.inUlt = ult;
  }

  releaseInput(id: number): void {
    const p = this.byId(id);
    if (!p) return;
    p.inX = p.inY = 0;
    p.ultPending = p.dashPending = p.inDash = p.inUlt = false;
  }

  choose(id: number, i: number): boolean {
    const p = this.byId(id);
    if (!p || !this.pick || p.picked || !p.cards[i]) return false;
    this.apply(p, p.cards[i]);
    p.picked = true;
    if (this.players.every((u) => u.picked)) this.closePick();
    return true;
  }

  reroll(id: number): boolean {
    const p = this.byId(id);
    if (!p || !this.pick || p.picked || p.rerolls <= 0) return false;
    p.rerolls--;
    p.cards = this.deal(p, this.pick);
    return true;
  }

  byId(id: number): Player | undefined {
    for (let i = 0; i < this.players.length; i++) if (this.players[i].id === id) return this.players[i];
    return undefined;
  }

  xpNeed(): number {
    const l = this.level;
    return Math.round((6 + 5 * l + 0.6 * l * l) * (1 + 0.5 * (this.players.length - 1)));
  }

  /** Cuántas bajas despiertan al jefe del sector: más jugadores, más bichos por matar. */
  quota(): number {
    return Math.round(QUOTA[this.sector] * (1 + 0.3 * (this.players.length - 1)));
  }

  /** De 0 a 1: cuánto falta para que despierte el jefe del sector. */
  progress(): number {
    return this.bossUp ? 1 : Math.min(1, Math.max(this.sectorKills / this.quota(), this.sectorTime / (this.sector === 3 ? 45 : SECTOR_LIMIT)));
  }

  /** Adónde hay que ir: el jefe despierto o, si no, nada. */
  goal(): { x: number; y: number } | null {
    if (!this.bossUp) return null;
    for (let i = 0; i < MAX_ENEMIES; i++) if (this.enemies[i].alive && this.enemies[i].boss && !this.enemies[i].shielded) return this.enemies[i];
    return null;
  }

  // --- El paso ---

  step(dt: number): void {
    if (this.over || this.won) return;
    if (this.pick) {
      this.pickTime -= dt;
      if (this.pickTime <= 0) {
        for (let i = 0; i < this.players.length; i++) {
          const p = this.players[i];
          if (!p.picked && p.cards[0]) this.apply(p, p.cards[0]);
          p.picked = true;
        }
        this.closePick();
      }
      return;
    }
    this.time += dt;
    this.sectorTime += dt;
    this.bossClock = this.bossUp ? this.bossClock + dt : 0;
    this.movePlayers(dt);
    this.centroid();
    this.fieldT -= dt;
    if (this.fieldT <= 0) {
      this.fieldT = 0.4;
      flowField(this.map, this.cx, this.cy, this.field, this.queue);
    }
    this.direct(dt);
    this.moveEnemies(dt);
    this.hash();
    for (let i = 0; i < this.players.length; i++) this.cast(this.players[i], i, dt);
    this.moveShots(dt);
    this.moveFoeShots(dt);
    this.tickHazards(dt);
    this.tickMines(dt);
    this.collect(dt);
    this.visit(dt);
    if (this.players.every((p) => p.downed)) {
      this.over = true;
      this.emit({ t: 'over' });
    }
    if (!this.pick && this.pendingPicks.length && !this.over && !this.won) this.openPick(this.pendingPicks.shift()!);
  }

  // --- Jugadores ---

  /** Recalcula lo que dan los objetos y el héroe. */
  refresh(p: Player): void {
    const hero = HEROES.find((h) => h.id === p.hero) ?? HEROES[0];
    const it = (id: ItemId) => { for (let i = 0; i < p.items.length; i++) if (p.items[i].id === id) return p.items[i].pts; return 0; };
    p.dmg = 1 + 0.12 * it('dano');
    p.cdMul = Math.pow(0.91, it('cadencia'));
    p.area = (1 + 0.12 * it('area')) * (p.hero === 'data' ? 1.2 : 1);
    p.speed = hero.speed * (1 + 0.07 * it('velocidad'));
    const maxHp = Math.round(hero.hp + 20 * it('vida'));
    p.hp += maxHp - p.maxHp;
    p.maxHp = maxHp;
    p.regen = 0.6 * it('regen');
    p.magnet = 2.6 * (1 + 0.3 * it('iman')) * (p.hero === 'data' ? 1.35 : 1);
    p.crit = 0.05 + 0.08 * it('critico') + (p.hero === 'sec' ? 0.15 : 0);
    p.armor = Math.min(0.6, 0.07 * it('armadura'));
    p.luck = it('suerte');
    p.charge = 1 + 0.15 * it('carga');
    for (let i = 0; i < p.skills.length; i++) {
      const sk = p.skills[i];
      const fam = SKILLS.find((x) => x.id === sk.id)!.sponsor;
      sk.contract = p.items.some((o) => ITEMS.find((x) => x.id === o.id)!.sponsor === fam);
    }
    let xp = 1;
    for (let i = 0; i < this.players.length; i++) {
      const o = this.players[i].items.find((x) => x.id === 'xp');
      if (o) xp += 0.08 * o.pts;
    }
    this.xpMul = xp;
  }

  private movePlayers(dt: number): void {
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      p.hitFlash = Math.max(0, p.hitFlash - dt);
      p.invuln = Math.max(0, p.invuln - dt);
      p.dashCd = Math.max(0, p.dashCd - dt);
      p.ultT = Math.max(0, p.ultT - dt);
      p.novaBudget = Math.min(5, p.novaBudget + dt * 5);
      if (p.downed) {
        p.ultPending = p.dashPending = false;
        this.revive(p, dt);
        continue;
      }
      if (p.regen > 0) p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
      let mx = p.inX;
      let my = p.inY;
      const m = Math.hypot(mx, my);
      p.moving = m > 0.12;
      if (p.moving) {
        p.dirX = mx / m;
        p.dirY = my / m;
        if (m > 1) { mx = p.dirX; my = p.dirY; }
      } else {
        mx = my = 0;
      }
      if (p.dashPending && p.dashCd <= 0) {
        p.dashPending = false;
        p.dashT = 0.18;
        p.dashCd = p.hero === 'sec' ? 1.1 : 1.6;
        p.invuln = Math.max(p.invuln, 0.3);
        this.emit({ t: 'dash', x: p.x, y: p.y, id: p.id });
      }
      if (p.ultPending && p.ult >= 1) this.ultimate(p, i);
      p.ultPending = false;
      let vx: number;
      let vy: number;
      if (p.dashT > 0) {
        p.dashT -= dt;
        vx = p.dashDx * 22;
        vy = p.dashDy * 22;
        const broke = breakCrack(this.map, p.x + p.dashDx * 0.9, p.y + p.dashDy * 0.9, PLAYER_R);
        if (broke) {
          this.secrets++;
          this.emit({ t: 'crack', x: broke.x, y: broke.y });
          this.say('PARED FALSA', 'Encontraron un cuarto escondido');
        }
      } else {
        const sp = p.speed * (p.ultT > 0 && p.hero === 'sec' ? 1.6 : 1) * (tileAt(this.map, p.x, p.y) === POOL ? 0.6 : 1);
        vx = mx * sp;
        vy = my * sp;
      }
      const nx = p.x + vx * dt;
      if (!blocked(this.map, nx, p.y, PLAYER_R)) p.x = nx;
      const ny = p.y + vy * dt;
      if (!blocked(this.map, p.x, ny, PLAYER_R)) p.y = ny;
    }
  }

  /** El centro del grupo, y la correa: nadie se va de la pantalla que comparten. */
  private centroid(): void {
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < this.players.length; i++) { sx += this.players[i].x; sy += this.players[i].y; }
    const n = Math.max(1, this.players.length);
    this.cx = sx / n;
    this.cy = sy / n;
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      const tx = Math.max(this.cx - VIEW_HW + 1.5, Math.min(this.cx + VIEW_HW - 1.5, p.x));
      const ty = Math.max(this.cy - VIEW_HH + 1.5, Math.min(this.cy + VIEW_HH - 1.5, p.y));
      if (tx !== p.x && !blocked(this.map, tx, p.y, PLAYER_R)) p.x = tx;
      if (ty !== p.y && !blocked(this.map, p.x, ty, PLAYER_R)) p.y = ty;
    }
  }

  private revive(p: Player, dt: number): void {
    let helped = false;
    for (let j = 0; j < this.players.length; j++) {
      const q = this.players[j];
      if (q === p || q.downed) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      const drones = q.skills.some((s) => s.id === 'agente' && s.evo);
      if (d < REVIVE_RADIUS || (drones && d < 10)) { helped = true; break; }
    }
    // Lo ya levantado no se pierde: en medio de una horda se revive de a pasadas.
    p.receivingHelp = helped;
    if (helped) p.reviveT += dt;
    p.downT += dt;
    const alone = p.downT >= REBOOT[this.difficulty];
    if (p.reviveT >= REVIVE_TIME || alone) {
      p.receivingHelp = false;
      p.downed = false;
      p.reviveT = 0;
      p.hp = p.maxHp * (alone ? 0.3 : 0.5);
      p.invuln = 2;
      this.emit({ t: 'up', id: p.id, x: p.x, y: p.y });
    }
  }

  hurt(p: Player, dmg: number): void {
    if (p.downed || p.invuln > 0 || p.dashT > 0) return;
    p.hp -= dmg * this.dmgMul * (1 - p.armor);
    p.hitFlash = 0.25;
    p.invuln = 0.35;
    this.emit({ t: 'hurt', id: p.id, x: p.x, y: p.y });
    if (p.hp <= 0 && this.backup > 0) {
      this.backup--;
      p.hp = p.maxHp * 0.4;
      p.invuln = 2;
      this.emit({ t: 'backup', id: p.id, x: p.x, y: p.y });
    } else if (p.hp <= 0) {
      p.hp = 0;
      p.downed = true;
      p.receivingHelp = false;
      p.reviveT = 0;
      p.downT = 0;
      this.emit({ t: 'down', id: p.id, x: p.x, y: p.y });
    }
  }

  private ultimate(p: Player, pi: number): void {
    p.ult = 0;
    this.emit({ t: 'ult', id: p.id, x: p.x, y: p.y, k: p.hero });
    if (p.hero === 'dev') {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        this.shoot(5, pi, p.x, p.y, Math.cos(a) * 16, Math.sin(a) * 16, 40 * p.dmg, 0.5, 1.4, 6);
      }
    } else if (p.hero === 'ops') {
      for (let j = 0; j < this.players.length; j++) {
        const q = this.players[j];
        if (q.downed) continue;
        q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.4);
        q.invuln = 3;
      }
    } else if (p.hero === 'data') {
      this.blast(p.x, p.y, 12 * p.area, 70 * p.dmg, pi, 2);
      this.emit({ t: 'nova', x: p.x, y: p.y, r: 12 * p.area, c: 2 });
    } else {
      p.ultT = 6;
    }
  }

  // --- Enemigos ---

  spawn(kind: EnemyKind, x: number, y: number, elite = false): Enemy | null {
    for (let i = 0; i < MAX_ENEMIES; i++) {
      const e = this.enemies[i];
      if (e.alive) continue;
      const s = SPEC[kind];
      const boss = !!IS_BOSS[kind];
      const inc = this.incidentId();
      const scale = (1 + 0.55 * this.sector + this.time / 240) * this.hpMul * (elite ? 6 : 1) * (inc === 'densidad' ? 0.8 : inc === 'blindaje' ? 1.3 : 1);
      e.alive = true;
      e.id = this.nextId++;
      e.kind = kind;
      e.x = x; e.y = y; e.vx = 0; e.vy = 0;
      e.maxHp = Math.round(s.hp * (boss ? this.hpMul * (1 + 0.25 * this.sector) * (1 + 0.2 * (this.players.length - 1)) : kind === 'dorado' ? this.hpMul : scale));
      e.hp = e.maxHp;
      e.r = s.r * (elite ? 1.5 : 1);
      e.speed = s.speed * (inc === 'overclock' && !boss ? 1.2 : 1);
      e.dmg = s.dmg * (1 + 0.25 * this.sector) * (1 + 0.07 * (this.players.length - 1)) * (elite ? 1.3 : 1);
      e.elite = elite; e.boss = boss;
      e.mark = 0; e.markAmp = 0; e.slow = 0; e.stun = 0;
      e.orbCd = 0; e.auraCd = 0; e.biteCd = 0; e.shootCd = 1 + this.rng() * 2;
      e.flash = 0; e.t = 0; e.aux = 0; e.mode = 0; e.gen = 0; e.shielded = false; e.mini = -1; e.tx = x; e.ty = y;
      this.enemyCount++;
      return e;
    }
    return null;
  }

  /** Un lugar caminable fuera de la pantalla desde el que se llega al grupo. */
  private spawnSpot(): { x: number; y: number } | null {
    for (let tries = 0; tries < 14; tries++) {
      const a = this.rng() * Math.PI * 2;
      const d = 19 + this.rng() * 9;
      const x = this.cx + Math.cos(a) * d;
      const y = this.cy + Math.sin(a) * d * 0.7;
      if (Math.abs(x - this.cx) < VIEW_HW + 1 && Math.abs(y - this.cy) < VIEW_HH + 1) continue;
      const tx = Math.floor(x / TILE);
      const ty = Math.floor(y / TILE);
      if (tx < 0 || ty < 0 || tx >= GW || ty >= GH) continue;
      if (this.field[ty * GW + tx] === 255) continue;
      return { x, y };
    }
    return null;
  }

  /** El director: cuántos bichos entran, de cuáles, y cuándo despierta el jefe. */
  private direct(dt: number): void {
    const s = this.sector;
    const n = this.players.length;
    if (this.incidentId() === 'ddos' && !this.bossUp) {
      this.incidentT -= dt;
      if (this.incidentT <= 0) { this.incidentT = 6.5; this.zoneAll(2.6, 1.3, 9 * (1 + 0.25 * s)); }
    }
    if (!this.bossUp && (this.sectorKills >= this.quota() || this.sectorTime > (s === 3 ? 45 : SECTOR_LIMIT))) this.wakeBoss();
    const rate = (0.9 + s * 0.7 + Math.min(2.4, this.sectorTime / 60) + Math.min(1, this.time / 60) * 0.5) * (1 + 0.45 * (n - 1)) * (this.bossUp ? 0.4 : 1) * (this.incidentId() === 'densidad' ? 1.35 : 1);
    this.spawnBank += rate * dt;
    const cap = Math.min(MAX_ENEMIES - 24, 60 + s * 25 + n * 12);
    while (this.spawnBank >= 1) {
      this.spawnBank -= 1;
      if (this.enemyCount >= cap) { this.spawnBank = 0; break; }
      const at = this.spawnSpot();
      if (!at) continue;
      const roll = this.rng();
      let kind: EnemyKind = 'bug';
      if (s >= 1 && roll < 0.22) kind = 'acaro';
      else if (roll < 0.34 && this.time > 25) kind = 'glitch';
      else if (s >= 1 && roll < 0.42) kind = 'troyano';
      else if (s >= 2 && roll < 0.5) kind = 'gusano';
      else if (roll < 0.57 && (s >= 1 || this.sectorTime > 110) && this.countOf('overflow') < 3 + s * 2) kind = 'overflow';
      else if (s >= 1 && roll < 0.61 && this.countOf('daemon') < 3) kind = 'daemon';
      else if (s === 0 && roll > 0.9 && this.time > 40) kind = 'acaro';
      this.spawn(kind, at.x, at.y);
    }
    this.eliteT -= dt;
    if (this.eliteT <= 0 && !this.bossUp) {
      this.eliteT = this.incidentId() === 'fiebre' ? 38 : 55;
      const at = this.spawnSpot();
      if (at) {
        let pick = Math.floor(this.rng() * MINIS.length);
        if (pick === this.lastMini) pick = (pick + 1) % MINIS.length;
        this.lastMini = pick;
        const mini = MINIS[pick];
        const e = this.spawn(mini.kind, at.x, at.y, true);
        if (e) {
          e.mini = pick;
          // Un ácaro o un glitch inflados seis veces siguen siendo poca cosa: los minijefes parten de una vida pareja.
          e.maxHp = Math.round(Math.max(e.maxHp, 260 * (1 + 0.55 * s) * this.hpMul));
          e.hp = e.maxHp;
          e.r = Math.max(e.r, 1.1);
          if (mini.kind === 'acaro') e.speed *= 0.8;
          this.say(`MINIJEFE: ${mini.name}`, mini.hint);
        }
      }
    }
    this.surgeT -= dt;
    if (this.surgeT <= 0 && !this.bossUp) {
      this.surgeT = 70;
      this.say('PICO DE TRÁFICO', 'Viene un enjambre');
      for (let k = 0; k < 14 + s * 3; k++) {
        const at = this.spawnSpot();
        if (at) this.spawn('acaro', at.x, at.y);
      }
    }
    this.goldT -= dt;
    if (this.goldT <= 0) {
      this.goldT = this.incidentId() === 'fiebre' ? 45 : 95;
      const at = this.spawnSpot();
      if (at) {
        this.spawn('dorado', at.x, at.y);
        this.say('NO ES UN BUG', 'Es una feature: atrapen al dorado');
      }
    }
  }

  private countOf(kind: EnemyKind): number {
    let n = 0;
    for (let i = 0; i < MAX_ENEMIES; i++) if (this.enemies[i].alive && this.enemies[i].kind === kind) n++;
    return n;
  }

  incidentId(): string {
    return this.incident >= 0 ? INCIDENTS[this.incident].id : '';
  }

  /** Las tres llaves del Ransomware: mientras quede una, no se lo puede tocar. */
  private spawnKeys(e: Enemy): void {
    const base = this.rng() * Math.PI * 2;
    for (let k = 0; k < 3; k++) {
      const a = base + (k / 3) * Math.PI * 2;
      let d = 8;
      while (d > 2 && blocked(this.map, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 1.2)) d -= 1.5;
      const key = this.spawn('nodo', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d);
      if (key) { key.gen = 10 + k; key.maxHp = Math.round(key.maxHp * 0.8); key.hp = key.maxHp; key.shootCd = 1.5 + k * 0.6; }
    }
    e.shielded = true;
  }

  private wakeBoss(): void {
    const s = this.sector;
    const at = this.map.boss[s];
    const kind = this.bossKinds[s];
    this.bossUp = true;
    if (kind !== 'nodo') {
      const e = this.spawn(kind, at.x, at.y);
      if (e && kind === 'ransom') { e.aux = 4; this.spawnKeys(e); }
      if (e && kind === 'gc') e.aux = 5;
    } else {
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const e = this.spawn('nodo', at.x + Math.cos(a) * 6, at.y + Math.sin(a) * 6);
        if (e) { e.gen = k; e.shielded = k !== 0; e.shootCd = 1 + k * 0.45; }
      }
    }
    this.emit({ t: 'boss', k: kind, x: at.x, y: at.y });
  }

  private nearestPlayer(x: number, y: number): Player | null {
    let best: Player | null = null;
    let bd = 1e9;
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      if (p.downed) continue;
      const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  private moveEnemies(dt: number): void {
    for (let i = 0; i < MAX_ENEMIES; i++) {
      const e = this.enemies[i];
      if (!e.alive) continue;
      e.flash = Math.max(0, e.flash - dt);
      e.mark = Math.max(0, e.mark - dt);
      e.slow = Math.max(0, e.slow - dt);
      e.orbCd -= dt; e.auraCd -= dt; e.biteCd -= dt;
      if (e.stun > 0) { e.stun -= dt; continue; }
      const p = this.nearestPlayer(e.x, e.y);
      if (!p) continue;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      // Lo que quedó muy atrás vuelve a entrar por otro lado en vez de ocupar lugar.
      if (!e.boss && dist > 44) { e.alive = false; this.enemyCount--; continue; }
      let ax = dx / dist;
      let ay = dy / dist;
      let speed = e.speed * (e.slow > 0 ? 0.6 : 1);
      if (e.boss) speed = this.bossMind(e, p, dist, ax, ay, dt);
      else if (e.elite) speed = this.miniMind(e, p, dist, ax, ay, speed, dt);
      else if (e.kind === 'dorado') { ax = -ax; ay = -ay; if (dist > 16) speed = 0; }
      else if (e.kind === 'glitch' && !e.elite) {
        e.shootCd -= dt;
        if (dist < 12) {
          if (dist < 8) speed = 0;
          if (e.shootCd <= 0) { e.shootCd = 2.4; this.foeShoot(e.x, e.y, ax * 7, ay * 7, 8); }
        }
      } else if (e.kind === 'daemon') {
        e.shootCd -= dt;
        if (dist < 16 && e.shootCd <= 0 && this.enemyCount < MAX_ENEMIES - 30) {
          e.shootCd = 5;
          this.emit({ t: 'spark', x: e.x, y: e.y, c: 5 });
          for (let k = 0; k < 2; k++) {
            const a = this.rng() * Math.PI * 2;
            if (!blocked(this.map, e.x + Math.cos(a) * 1.2, e.y + Math.sin(a) * 1.2, 0.4)) this.spawn('acaro', e.x + Math.cos(a) * 1.2, e.y + Math.sin(a) * 1.2);
          }
        }
      } else if (e.kind === 'overflow') {
        // El ariete: se planta, avisa con una línea y embiste derecho.
        e.aux -= dt;
        if (e.mode === 0 && dist < 9 && e.aux <= 0) {
          e.mode = 1; e.t = 0.7; e.vx = ax; e.vy = ay;
          this.emit({ t: 'tele', x: e.x, y: e.y, x2: e.x + ax * 8, y2: e.y + ay * 8 });
        } else if (e.mode === 1) {
          speed = 0;
          e.t -= dt;
          if (e.t <= 0) { e.mode = 2; e.t = 0.55; }
        } else if (e.mode === 2) {
          speed = 12;
          e.t -= dt;
          if (e.t <= 0) { e.mode = 0; e.aux = 3.5; }
        }
      } else if (e.kind === 'troyano' && dist < 1.6) {
        this.emit({ t: 'boom', x: e.x, y: e.y, r: 2.5, c: 1 });
        for (let j = 0; j < this.players.length; j++) {
          const q = this.players[j];
          if (Math.hypot(q.x - e.x, q.y - e.y) < 2.5) this.hurt(q, e.dmg);
        }
        this.kill(e, -1);
        continue;
      }
      if ((e.boss && (e.kind === 'null' || e.kind === 'kernel' || e.kind === 'loop') || e.kind === 'overflow' || e.mini === 7) && e.mode === 2) { ax = e.vx; ay = e.vy; }
      else if (dist > 6 && (!e.boss || (e.speed > 0 && e.mode === 0))) {
        // Lejos del grupo baja por el campo de distancias para rodear las paredes.
        const tx = Math.floor(e.x / TILE);
        const ty = Math.floor(e.y / TILE);
        let best = this.field[ty * GW + tx];
        let bx = 0;
        let by = 0;
        if (tx > 0 && this.field[ty * GW + tx - 1] < best) { best = this.field[ty * GW + tx - 1]; bx = -1; by = 0; }
        if (tx < GW - 1 && this.field[ty * GW + tx + 1] < best) { best = this.field[ty * GW + tx + 1]; bx = 1; by = 0; }
        if (ty > 0 && this.field[(ty - 1) * GW + tx] < best) { best = this.field[(ty - 1) * GW + tx]; bx = 0; by = -1; }
        if (ty < GH - 1 && this.field[(ty + 1) * GW + tx] < best) { bx = 0; by = 1; }
        if (bx !== 0 || by !== 0) {
          const gx = (tx + bx + 0.5) * TILE - e.x;
          const gy = (ty + by + 0.5) * TILE - e.y;
          const g = Math.hypot(gx, gy) || 1;
          ax = gx / g; ay = gy / g;
        }
      }
      if (e.kind === 'dorado' && e.mode === 0) { ax = -dx / dist; ay = -dy / dist; }
      const nx = e.x + ax * speed * dt;
      const ny = e.y + ay * speed * dt;
      const rr = Math.min(e.r, 0.8);
      if (!blocked(this.map, nx, e.y, rr)) e.x = nx;
      else if (e.boss && e.mode === 2) e.mode = 0;
      if (!blocked(this.map, e.x, ny, rr)) e.y = ny;
      else if (e.boss && e.mode === 2) e.mode = 0;
      if (dist < e.r + PLAYER_R + 0.15 && e.biteCd <= 0 && e.dmg > 0) {
        e.biteCd = 0.6;
        this.hurt(p, e.dmg);
      }
    }
  }

  /** Dos salidas opuestas salvo en la última fase del Kernel. */
  private pulse(e: Enemy, angle: number, speed: number, single = false): void {
    for (let k = 2; k <= 16; k++) {
      if (!single && Math.abs(k - 9) < 2) continue;
      const a = angle + k * Math.PI / 9;
      this.foeShoot(e.x, e.y, Math.cos(a) * speed, Math.sin(a) * speed, 9);
    }
  }

  /** El barrido se fija al anunciarlo. Cruzá en perpendicular o seguí detrás. */
  private sweep(x: number, y: number, dx: number, dy: number, dmg: number): void {
    let sound = true;
    for (let i = -2; i <= 2; i++) {
      const sx = x + i * 3.1 * dx;
      const sy = y + i * 3.1 * dy;
      if (blocked(this.map, sx, sy, 0.2)) continue;
      this.zone(sx, sy, 1.85, 1.05 + (i + 2) * 0.24, dmg, sound);
      sound = false;
    }
  }

  /** La rutina de cada jefe. Devuelve a qué velocidad se mueve este paso. */
  private bossMind(e: Enemy, p: Player, dist: number, ax: number, ay: number, dt: number): number {
    e.t += dt;
    e.shootCd -= dt;
    if (e.kind === 'loop') {
      if (e.gen === 0 && e.hp < e.maxHp * 0.5) {
        e.gen = 1;
        this.say('STACK TRACE', 'Tres brazos. Entrá cuando deje de girar');
        this.emit({ t: 'phase', x: e.x, y: e.y });
      }
      // Alterna el sentido cada vuelta. La descarga termina con dos pasos libres.
      const cycle = e.t % 8;
      if (cycle >= 5) {
        if (cycle - dt < 5) this.pulse(e, Math.atan2(ay, ax), 4.5);
        e.mode = 0;
        return 0;
      }
      if (e.shootCd <= 0) {
        e.shootCd = e.gen ? 0.26 : 0.32;
        const arms = e.gen ? 3 : 2;
        const spin = Math.floor(e.t / 8) % 2 ? -1 : 1;
        for (let k = 0; k < arms; k++) {
          const a = spin * cycle * 1.35 + (k / arms) * Math.PI * 2;
          this.foeShoot(e.x, e.y, Math.cos(a) * 5.5, Math.sin(a) * 5.5, 8);
        }
      }
      // Da vueltas alrededor del jugador, a unos seis metros.
      const radial = dist > 7 ? 1 : dist < 5 ? -1 : 0;
      const ox = -ay * 0.9 + ax * radial * 0.6;
      const oy = ax * 0.9 + ay * radial * 0.6;
      const on = Math.hypot(ox, oy) || 1;
      e.vx = ox / on; e.vy = oy / on;
      e.mode = 2;
      return e.speed * (e.gen ? 1.25 : 1);
    }
    if (e.kind === 'gc') {
      if (e.gen === 0 && e.hp < e.maxHp * 0.5) {
        e.gen = 1;
        this.say('STOP THE WORLD', 'Segunda fase: aspira más seguido y suelta bichos');
        this.emit({ t: 'phase', x: e.x, y: e.y });
      }
      e.aux -= dt;
      if (e.mode === 0) {
        if (e.shootCd <= 0) {
          e.shootCd = 1.7;
          const a = Math.atan2(ay, ax);
          const half = e.gen ? 2 : 1;
          for (let k = -half; k <= half; k++) this.foeShoot(e.x, e.y, Math.cos(a + k * 0.2) * 7, Math.sin(a + k * 0.2) * 7, 9);
        }
        if (e.aux <= 0) {
          e.mode = 1; e.t = 0;
          this.emit({ t: 'phase', x: e.x, y: e.y });
          this.zone(e.x, e.y, 5.5, 1.7, e.dmg * 1.6);
        }
        return e.speed;
      }
      // Aspirando: tironea a todos hacia la boca; el que no sale del círculo, cobra.
      for (let j = 0; j < this.players.length; j++) {
        const q = this.players[j];
        if (q.downed || q.dashT > 0) continue;
        const qx = e.x - q.x;
        const qy = e.y - q.y;
        const qd = Math.hypot(qx, qy);
        if (qd < 1 || qd > 16 || e.t > 1.05) continue;
        const nx = q.x + (qx / qd) * 3.8 * dt;
        const ny = q.y + (qy / qd) * 3.8 * dt;
        if (!blocked(this.map, nx, q.y, PLAYER_R)) q.x = nx;
        if (!blocked(this.map, q.x, ny, PLAYER_R)) q.y = ny;
      }
      if (e.t > 1.7) {
        e.mode = 0; e.t = 0; e.aux = e.gen ? 5.5 : 8;
        if (e.gen) {
          this.pulse(e, Math.atan2(ay, ax), 5);
          for (let k = 0; k < 5 && this.enemyCount < MAX_ENEMIES - 14; k++) {
            const a = (k / 5) * Math.PI * 2;
            if (!blocked(this.map, e.x + Math.cos(a) * 4, e.y + Math.sin(a) * 4, 0.5)) this.spawn('bug', e.x + Math.cos(a) * 4, e.y + Math.sin(a) * 4);
          }
        }
      }
      return 0;
    }
    if (e.kind === 'ransom') {
      const keys = this.countOf('nodo');
      if (e.gen === 0 && keys === 0) {
        e.mode = 0;
        e.gen = 1; e.shielded = false; e.vx = 10;
        this.say('SIN CIFRADO', '¡Peguen ahora! Las llaves vuelven en 10 segundos');
        this.emit({ t: 'phase', x: e.x, y: e.y });
      } else if (e.gen === 1) {
        e.vx -= dt;
        if (e.vx <= 0) {
          e.gen = 0;
          this.spawnKeys(e);
          this.say('RE-CIFRADO', 'Rompan las tres llaves otra vez');
        }
      }
      const rage = e.hp < e.maxHp * 0.4;
      if (e.mode === 0 && e.shootCd <= 0) {
        e.shootCd = rage ? 0.8 : 1.2;
        this.foeShoot(e.x, e.y, ax * 7.5, ay * 7.5, 9);
      }
      e.aux -= dt;
      if (e.shielded && e.mode === 0 && e.aux <= 0) {
        // Marca dónde va a caer, cerca de un jugador, y un segundo después aparece ahí.
        for (let tries = 0; tries < 8; tries++) {
          const a = this.rng() * Math.PI * 2;
          const tx = p.x + Math.cos(a) * 5.5;
          const ty = p.y + Math.sin(a) * 5.5;
          if (blocked(this.map, tx, ty, 1.6)) continue;
          e.tx = tx; e.ty = ty; e.mode = 1; e.t = 0;
          this.zone(tx, ty, 3.4, 1, e.dmg * 1.3);
          break;
        }
        e.aux = rage ? 3.8 : 5.5;
      } else if (e.mode === 1 && e.t > 1) {
        this.emit({ t: 'spark', x: e.x, y: e.y, c: 5 });
        e.x = e.tx; e.y = e.ty; e.mode = 0;
        this.pulse(e, Math.atan2(p.y - e.y, p.x - e.x), rage ? 6 : 5);
        e.shootCd = 1.25;
      }
      return 0;
    }
    if (e.kind === 'null' || e.kind === 'kernel') {
      const rage = e.kind === 'kernel' && e.hp < e.maxHp * 0.5;
      if (e.kind === 'null' && e.gen === 0 && e.hp < e.maxHp * 0.5) {
        e.gen = 1;
        this.say('SEGMENTATION FAULT', 'Segunda fase: marca el piso antes de embestir');
        this.emit({ t: 'phase', x: e.x, y: e.y });
      }
      if (e.kind === 'kernel') {
        if (rage && e.gen === 0) { e.gen = 1; this.emit({ t: 'bsod' }); this.emit({ t: 'phase', x: e.x, y: e.y }); }
        if (e.gen === 1 && e.hp < e.maxHp * 0.25) {
          e.gen = 2; e.aux = 1.5;
          this.say('KERNEL PANIC', 'Última fase: anillos con un hueco, búsquenlo');
          this.emit({ t: 'phase', x: e.x, y: e.y });
        }
        // Tres compases separados: espiral, barrido, anillo. Nunca se
        // cierra la salida de un anillo con una carga o una marca individual.
        if (e.gen === 2) {
          e.mode = 0;
          e.aux -= dt;
          if (e.aux <= 0) {
            e.aux = 2.9;
            // El hueco se desplaza a cada lado del jugador más cercano.
            e.vx = e.vx > 0 ? -1 : 1;
            this.pulse(e, Math.atan2(ay, ax) + e.vx * Math.PI / 4, 5.5, true);
          }
          return dist > 10 ? e.speed : 0;
        }
        if (rage && e.mode === 0 && e.t >= 1.45 && e.t - dt < 1.45) {
          this.sweep(p.x, p.y, -ay, ax, e.dmg);
        }
        if (e.mode === 0 && e.shootCd <= 0 && (rage ? e.t < 1.45 : e.t % 4 < 3)) {
          e.shootCd = rage ? 0.24 : 0.26;
          const a = e.t * 1.72;
          this.foeShoot(e.x, e.y, Math.cos(a) * 6.5, Math.sin(a) * 6.5, 9);
          this.foeShoot(e.x, e.y, -Math.cos(a) * 6.5, -Math.sin(a) * 6.5, 9);
        }
      }
      if (e.mode === 0) {
        if (e.t > (e.kind === 'null' ? 3 : rage ? 4 : 1e9)) {
          e.mode = 1; e.t = 0; e.vx = ax; e.vy = ay;
          this.emit({ t: 'tele', x: e.x, y: e.y, x2: e.x + ax * 16, y2: e.y + ay * 16 });
          // Segunda fase: mientras toma carrera marca el piso bajo cada uno.
          if (e.kind === 'null' && e.gen === 1) this.sweep(p.x, p.y, ax, ay, e.dmg);
        }
        if (e.orbCd < -8 && this.enemyCount < MAX_ENEMIES - 14) {
          e.orbCd = 0;
          const kind: EnemyKind = e.kind === 'null' ? 'bug' : 'acaro';
          const count = e.kind === 'null' ? 6 : 10;
          for (let k = 0; k < count; k++) {
            const a = (k / count) * Math.PI * 2;
            const sx = e.x + Math.cos(a) * 4;
            const sy = e.y + Math.sin(a) * 4;
            if (!blocked(this.map, sx, sy, 0.5)) this.spawn(kind, sx, sy);
          }
        }
        return e.mode === 1 ? 0 : e.speed * (rage ? 1.3 : 1);
      }
      if (e.mode === 1) {
        if (e.t > 0.8) { e.mode = 2; e.t = 0; }
        return 0;
      }
      if (e.t > 0.75) { e.mode = 0; e.t = 0; return 0; }
      return 20;
    }
    if (e.kind === 'leak') {
      if (e.gen === 0 && e.shootCd <= 0) {
        e.shootCd = 3;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + e.t;
          this.foeShoot(e.x, e.y, Math.cos(a) * 5, Math.sin(a) * 5, 9);
        }
      }
      // La fuga: el grande marca el piso bajo cada uno; los medianos dejan un charco donde están.
      e.aux -= dt;
      if (e.aux <= 0 && e.gen < 2) {
        e.aux = e.gen === 0 ? 4.5 : 5 + this.rng() * 2;
        if (e.gen === 0) {
          // Una gota por persona y un eco retrasado hacia el jefe.
          for (const q of this.players) {
            if (q.downed) continue;
            const d = Math.hypot(e.x - q.x, e.y - q.y);
            this.zone(q.x, q.y, 2.5, 1.25, e.dmg);
            if (d > 5) this.zone(q.x + (e.x - q.x) * 4 / d, q.y + (e.y - q.y) * 4 / d, 2.2, 1.95, e.dmg, false);
          }
        }
        else if (dist < 12) this.zone(e.x, e.y, 3, 1, e.dmg);
      }
      return e.speed * (1 + e.gen * 0.45);
    }
    // Un nodo de la botnet: quieto, tira al que tiene más cerca.
    const left = e.shootCd <= 0 || (!e.shielded && e.aux <= dt) ? this.countOf('nodo') : 0;
    if (e.shootCd <= 0 && dist < 22) {
      // Cuantos menos nodos quedan, más rápido tiran.
      e.shootCd = e.gen >= 10 ? 2.6 : 1.2 + 0.2 * left;
      this.foeShoot(e.x, e.y, ax * 7.5, ay * 7.5, 9);
    }
    // El nodo activo barre filas y columnas alternadas alrededor del equipo.
    if (!e.shielded && e.gen < 10) {
      e.aux -= dt;
      if (e.aux <= 0) {
        e.aux = left <= 2 ? 3.5 : 5.5;
        e.mode = e.mode === 0 ? 3 : 0;
        this.sweep(this.cx, this.cy, e.mode === 3 ? 1 : 0, e.mode === 3 ? 0 : 1, e.dmg);
        if (left <= 2) for (let k = 0; k < 8; k++) this.foeShoot(e.x, e.y, Math.cos(k * Math.PI / 4 + e.t) * 6, Math.sin(k * Math.PI / 4 + e.t) * 6, 9);
      }
    }
    return 0;
  }

  /** La maña de cada minijefe. Devuelve a qué velocidad se mueve este paso. */
  private miniMind(e: Enemy, p: Player, dist: number, ax: number, ay: number, speed: number, dt: number): number {
    e.aux -= dt;
    if (e.mode === 1) {
      // Plantado mientras carga el golpe.
      e.t -= dt;
      if (e.t <= 0) {
        if (e.mini === 4) { this.emit({ t: 'spark', x: e.x, y: e.y, c: 5 }); e.x = e.tx; e.y = e.ty; e.mode = 0; }
        else if (e.mini === 7) { e.mode = 2; e.t = 1; }
        else e.mode = 0;
      }
      return 0;
    }
    if (e.mode === 2) {
      // El Cryptominer embiste y va dejando el piso minado.
      e.t -= dt;
      e.shootCd -= dt;
      if (e.shootCd <= 0) { e.shootCd = 0.22; this.zone(e.x, e.y, 1.7, 0.7, e.dmg * 0.7); }
      if (e.t <= 0) e.mode = 0;
      return speed * 3;
    }
    if (e.aux > 0 || dist > 14) return speed;
    if (e.mini === 4) {
      e.aux = 4;
      const tx = p.x - p.dirX * 2.5;
      const ty = p.y - p.dirY * 2.5;
      if (!blocked(this.map, tx, ty, 0.8)) {
        e.tx = tx; e.ty = ty; e.mode = 1; e.t = 0.9;
        this.zone(tx, ty, 3, 0.9, e.dmg * 1.3);
      }
    } else if (e.mini === 5) {
      e.aux = 5;
      for (let k = 0; k < 14; k++) this.foeShoot(e.x, e.y, Math.cos((k / 14) * Math.PI * 2) * 5, Math.sin((k / 14) * Math.PI * 2) * 5, 8);
      for (let j = 0; j < this.players.length; j++) {
        const q = this.players[j];
        const qd = Math.hypot(e.x - q.x, e.y - q.y);
        if (q.downed || qd < 2 || qd > 12) continue;
        const nx = q.x + ((e.x - q.x) / qd) * 2.5;
        const ny = q.y + ((e.y - q.y) / qd) * 2.5;
        if (!blocked(this.map, nx, ny, PLAYER_R)) { q.x = nx; q.y = ny; }
      }
      this.emit({ t: 'phase', x: e.x, y: e.y });
    } else if (e.mini === 6) {
      e.aux = 3.6;
      for (let k = 1; k <= 5; k++) this.zone(e.x + ax * k * 2.4, e.y + ay * k * 2.4, 1.9, 0.6 + k * 0.18, e.dmg);
    } else if (e.mini === 7) {
      e.aux = 4; e.mode = 1; e.t = 0.6; e.vx = ax; e.vy = ay;
      this.emit({ t: 'tele', x: e.x, y: e.y, x2: e.x + ax * 12, y2: e.y + ay * 12 });
    } else if (e.kind === 'bug') {
      e.aux = 4.5; e.mode = 1; e.t = 1;
      this.zone(e.x, e.y, 4.5, 1, e.dmg * 1.5);
    } else if (e.kind === 'acaro') {
      e.aux = 2.8;
      const a = Math.atan2(ay, ax);
      for (let k = -2; k <= 2; k++) this.foeShoot(e.x, e.y, Math.cos(a + k * 0.22) * 8, Math.sin(a + k * 0.22) * 8, 8);
    } else if (e.kind === 'gusano') {
      e.aux = 5;
      this.zone(p.x, p.y, 3, 1.1, e.dmg);
    } else {
      e.aux = 3.5;
      for (let k = 0; k < 10; k++) this.foeShoot(e.x, e.y, Math.cos(k * Math.PI / 5 + e.id) * 6, Math.sin(k * Math.PI / 5 + e.id) * 6, 8);
      this.zone(p.x, p.y, 2.8, 1.1, e.dmg);
    }
    return speed;
  }

  /** Marca el piso: avisa [delay] segundos y después lastima a quien siga adentro. */
  zone(x: number, y: number, r: number, delay: number, dmg: number, announce = true): void {
    for (let i = 0; i < MAX_HAZARDS; i++) {
      const h = this.hazards[i];
      if (h.alive) continue;
      h.alive = true; h.x = x; h.y = y; h.r = r; h.t = delay; h.total = delay; h.dmg = dmg;
      if (announce) this.emit({ t: 'warn', x, y, r, d: delay });
      return;
    }
  }

  /** Una zona bajo cada jugador en pie: con más jugadores hay más piso que esquivar. */
  private zoneAll(r: number, delay: number, dmg: number): void {
    for (let j = 0; j < this.players.length; j++) {
      const q = this.players[j];
      if (!q.downed) this.zone(q.x, q.y, r, delay, dmg);
    }
  }

  private tickHazards(dt: number): void {
    for (let i = 0; i < MAX_HAZARDS; i++) {
      const h = this.hazards[i];
      if (!h.alive) continue;
      h.t -= dt;
      if (h.t > 0) continue;
      h.alive = false;
      this.emit({ t: 'slam', x: h.x, y: h.y, r: h.r });
      for (let j = 0; j < this.players.length; j++) {
        const q = this.players[j];
        if (Math.hypot(q.x - h.x, q.y - h.y) < h.r) this.hurt(q, h.dmg);
      }
    }
  }

  private foeShoot(x: number, y: number, vx: number, vy: number, dmg: number): void {
    for (let i = 0; i < MAX_FOE_SHOTS; i++) {
      const f = this.foeShots[i];
      if (f.alive) continue;
      f.alive = true; f.x = x; f.y = y; f.vx = vx; f.vy = vy; f.life = 4.5; f.dmg = dmg * (1 + 0.2 * this.sector);
      return;
    }
  }

  private readonly firewallRadius = new Float64Array(MAX_PLAYERS);

  private moveFoeShots(dt: number): void {
    // El radio se mantiene durante todo el paso, incluso si llegan 80 disparos.
    for (let j = 0; j < this.players.length; j++) {
      const p = this.players[j];
      const wall = p.skills.find((s) => s.id === 'firewall' && s.evo);
      this.firewallRadius[j] = wall ? 3.2 * p.area * (1 + 0.2 * Math.min(2, wall.lv / 2)) : 0;
    }
    for (let i = 0; i < MAX_FOE_SHOTS; i++) {
      const f = this.foeShots[i];
      if (!f.alive) continue;
      f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt;
      if (f.life <= 0 || solid(tileAt(this.map, f.x, f.y))) { f.alive = false; continue; }
      for (let j = 0; j < this.players.length; j++) {
        const p = this.players[j];
        if (p.downed) continue;
        const dx = p.x - f.x, dy = p.y - f.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < this.firewallRadius[j] ** 2) { f.alive = false; this.emit({ t: 'spark', x: f.x, y: f.y, c: 6 }); break; }
        if (d2 < (PLAYER_R + 0.3) ** 2) { f.alive = false; this.hurt(p, f.dmg); break; }
      }
    }
  }

  private hash(): void {
    this.cellHead.fill(-1);
    for (let i = 0; i < MAX_ENEMIES; i++) {
      const e = this.enemies[i];
      if (!e.alive) continue;
      const c = Math.max(0, Math.min(CH - 1, Math.floor(e.y / CELL))) * CW + Math.max(0, Math.min(CW - 1, Math.floor(e.x / CELL)));
      this.cellNext[i] = this.cellHead[c];
      this.cellHead[c] = i;
    }
  }

  /** Llena [near] con los enemigos a menos de [r] de (x, y) y devuelve cuántos son. */
  query(x: number, y: number, r: number): number {
    let n = 0;
    const x0 = Math.max(0, Math.floor((x - r - 3) / CELL));
    const x1 = Math.min(CW - 1, Math.floor((x + r + 3) / CELL));
    const y0 = Math.max(0, Math.floor((y - r - 3) / CELL));
    const y1 = Math.min(CH - 1, Math.floor((y + r + 3) / CELL));
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        for (let i = this.cellHead[cy * CW + cx]; i >= 0; i = this.cellNext[i]) {
          const e = this.enemies[i];
          if (!e.alive) continue;
          const rr = r + e.r;
          if ((e.x - x) * (e.x - x) + (e.y - y) * (e.y - y) <= rr * rr) this.near[n++] = i;
        }
      }
    }
    return n;
  }

  /** El enemigo más cercano a (x, y) dentro de [r], o el de más vida si [strong]. -1 si no hay. */
  pickTarget(x: number, y: number, r: number, strong = false, skip = -1, unmarked = false): number {
    const n = this.query(x, y, r);
    let best = -1;
    let score = strong ? -1 : 1e9;
    for (let k = 0; k < n; k++) {
      const i = this.near[k];
      const e = this.enemies[i];
      if (e.id === skip || e.shielded || (unmarked && e.mark > 0)) continue;
      // Un jefe en rango pesa como si estuviera más cerca: los tiros no se distraen con la horda.
      const v = strong ? e.hp : ((e.x - x) * (e.x - x) + (e.y - y) * (e.y - y)) * (e.boss ? 0.2 : 1);
      if (strong ? v > score : v < score) { score = v; best = i; }
    }
    return best;
  }

  /** Le pega a un enemigo. [owner] es el índice del jugador, o -1. */
  hit(e: Enemy, dmg: number, owner: number): void {
    if (!e.alive) return;
    if (e.shielded) { this.emit({ t: 'spark', x: e.x, y: e.y, c: 5 }); return; }
    const p = owner >= 0 ? this.players[owner] : null;
    let d = dmg;
    let crit = false;
    if (p && (p.ultT > 0 && p.hero === 'sec' || this.rng() < p.crit)) { d *= 2; crit = true; }
    if (e.mark > 0) d *= 1 + e.markAmp;
    if (e.boss && this.bossClock > 150) d *= 1 + (this.bossClock - 150) / 45;
    e.hp -= d;
    e.flash = 0.12;
    if (crit || d >= 40) this.emit({ t: 'hit', x: e.x, y: e.y, d: Math.round(d), c: crit ? 1 : 0 });
    if (e.hp <= 0) this.kill(e, owner);
  }

  /** Daño en área. [stun] aturde esos segundos. */
  blast(x: number, y: number, r: number, dmg: number, owner: number, stun = 0, push = 0): void {
    const n = this.query(x, y, r);
    // La lista se copia: un golpe puede matar, partir un jefe y llenar [near] de nuevo.
    const list = Array.prototype.slice.call(this.near, 0, n) as number[];
    for (let k = 0; k < list.length; k++) {
      const e = this.enemies[list[k]];
      if (!e.alive) continue;
      if (stun > 0 && !e.boss) e.stun = Math.max(e.stun, stun);
      if (push > 0 && !e.boss) {
        const d = Math.hypot(e.x - x, e.y - y) || 1;
        const px = e.x + ((e.x - x) / d) * push;
        const py = e.y + ((e.y - y) / d) * push;
        if (!blocked(this.map, px, py, 0.4)) { e.x = px; e.y = py; }
      }
      this.hit(e, dmg, owner);
    }
  }

  private kill(e: Enemy, owner: number): void {
    // Se copia lo que hace falta: lo que nazca de esta baja puede ocupar este mismo lugar del pool.
    const { kind, boss, gen, maxHp, r, dmg, x, y, mini } = e;
    e.alive = false;
    this.enemyCount--;
    this.emit({ t: 'die', x: e.x, y: e.y, k: e.kind, r: e.r, c: e.elite ? 1 : 0 });
    const p = owner >= 0 ? this.players[owner] : null;
    if (p) {
      p.kills++;
      p.ult = Math.min(1, p.ult + (e.boss ? 0.3 : 1 / 55) * p.charge);
      const hook = p.skills.find((s) => s.id === 'webhook');
      if (hook && hook.evo && e.mark > 0) {
        for (let k = 0; k < 2; k++) {
          const t = this.pickTarget(e.x, e.y, 6, false, e.id, true);
          if (t >= 0) { this.enemies[t].mark = 8; this.enemies[t].markAmp = e.markAmp; }
        }
      }
    }
    if (!e.boss && e.kind !== 'dorado') this.sectorKills++;
    const inc = this.incidentId();
    const xp = SPEC[e.kind].xp * (e.elite ? 8 : 1) * (e.mark > 0 && e.markAmp > 0.5 ? 2 : 1) * (inc === 'overclock' ? 1.25 : 1);
    if (xp > 0) this.drop(e.x, e.y, xp, 0);
    // Cada tanto un bicho cualquiera suelta un cristal que vale mucho más: conviene ir a buscarlo.
    if (!e.boss && !e.elite) {
      const lucky = this.rng();
      if (lucky < 0.004) this.drop(e.x - 0.5, e.y, 25, 0);
      else if (lucky < 0.03) this.drop(e.x - 0.5, e.y, 5, 0);
    }
    if (this.rng() < (e.elite ? 1 : inc === 'blindaje' ? 0.03 : 0.012)) this.drop(e.x + 0.5, e.y, 20, 1);
    if (e.elite) this.pendingPicks.push('cofre');
    if (e.elite && mini === 2) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        if (!blocked(this.map, x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, 0.4)) this.spawn('acaro', x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5);
      }
    }
    if (kind === 'leak' && gen < 2) {
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        const c = this.spawn('leak', x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6);
        if (c) {
          c.gen = gen + 1;
          c.maxHp = Math.round(maxHp * 0.32);
          c.hp = c.maxHp;
          c.r = r * 0.62;
          c.dmg = dmg * 0.75;
        }
      }
    }
    if (kind === 'nodo') {
      for (let i = 0; i < MAX_ENEMIES; i++) {
        const o = this.enemies[i];
        if (o.alive && o.kind === 'nodo') {
          o.shielded = false;
          o.aux = 2.5;
          break;
        }
      }
    }
    if (boss && !this.enemies.some((o) => o.alive && o.boss)) this.bossDown(x, y);
    // La onda de Automatización va al final: puede matar a otros y reusar este lugar del pool.
    if (p && !boss && p.novaBudget >= 1 && !this.over && p.skills.some((sk) => sk.id === 'flujo' && sk.evo)) {
      p.novaBudget -= 1;
      this.emit({ t: 'nova', x, y, r: 2.2, c: 9 });
      this.blast(x, y, 2.2, 10 * p.dmg, owner);
    }
  }

  private bossDown(x: number, y: number): void {
    this.bossUp = false;
    this.backup = this.players.length === 1 ? 1 : 0;
    for (let i = 0; i < MAX_FOE_SHOTS; i++) this.foeShots[i].alive = false;
    for (let i = 0; i < MAX_HAZARDS; i++) this.hazards[i].alive = false;
    for (let j = 0; j < this.players.length; j++) {
      const p = this.players[j];
      if (p.downed) { p.downed = false; p.receivingHelp = false; p.reviveT = 0; p.hp = p.maxHp * 0.5; }
      else p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3);
    }
    if (this.sector === 3) {
      this.won = true;
      this.emit({ t: 'win', x, y });
      return;
    }
    openGate(this.map, this.sector);
    this.emit({ t: 'gate', c: this.sector, x, y });
    this.sector++;
    this.sectorKills = 0;
    this.sectorTime = 0;
    this.pendingPicks.push('token');
    this.incident = Math.floor(this.rng() * INCIDENTS.length);
    this.incidentT = 8;
    this.say(`SECTOR 0${this.sector + 1}`, `Incidente: ${INCIDENTS[this.incident].name}. ${INCIDENTS[this.incident].desc}`);
  }

  // --- Lo que se levanta del piso ---

  drop(x: number, y: number, v: number, kind: number): void {
    let free = -1;
    for (let i = 0; i < MAX_GEMS; i++) {
      if (!this.gems[i].alive) { free = i; break; }
    }
    if (free < 0) {
      // Sin lugar, la experiencia se suma a una gema que ya está: nada se pierde.
      const g = this.gems[Math.floor(this.rng() * MAX_GEMS)];
      if (kind === 0 && g.kind === 0) g.v += v;
      return;
    }
    const g = this.gems[free];
    g.alive = true; g.x = x; g.y = y; g.v = v; g.kind = kind;
  }

  private collect(dt: number): void {
    for (let i = 0; i < MAX_GEMS; i++) {
      const g = this.gems[i];
      if (!g.alive) continue;
      for (let j = 0; j < this.players.length; j++) {
        const p = this.players[j];
        if (p.downed) continue;
        const dx = p.x - g.x;
        const dy = p.y - g.y;
        const d = Math.hypot(dx, dy);
        if (d < 0.7) {
          g.alive = false;
          if (g.kind === 1) p.hp = Math.min(p.maxHp, p.hp + g.v);
          else this.gain(g.v);
          this.emit({ t: 'gem', x: g.x, y: g.y, c: g.kind, id: p.id, d: g.kind ? 0 : gemTier(g.v) });
          break;
        }
        if (d < p.magnet) {
          const pull = 14 * dt / d;
          g.x += dx * pull;
          g.y += dy * pull;
        }
      }
    }
  }

  gain(xp: number): void {
    this.xp += xp * this.xpMul;
    while (this.xp >= this.xpNeed()) {
      this.xp -= this.xpNeed();
      this.level++;
      this.pendingPicks.push('nivel');
      this.emit({ t: 'lvl', c: this.level });
    }
  }

  /** Los secretos del mapa: se activan parándose encima. */
  private visit(dt: number): void {
    let onTerminal = false;
    for (let k = 0; k < this.map.pois.length; k++) {
      const poi = this.map.pois[k];
      if (poi.used) continue;
      for (let j = 0; j < this.players.length; j++) {
        const p = this.players[j];
        if (p.downed || Math.hypot(p.x - poi.x, p.y - poi.y) > 1.6) continue;
        if (poi.kind === 'terminal') {
          onTerminal = true;
          this.terminalT += dt;
          if (this.terminalT < 1.5) break;
        }
        this.use(poi, p);
        break;
      }
    }
    if (!onTerminal) this.terminalT = 0;
  }

  /** De 0 a 1: cuánto lleva cargado el comando de la terminal. */
  terminalCharge(): number {
    return Math.min(1, this.terminalT / 1.5);
  }

  private use(poi: Poi, p: Player): void {
    poi.used = true;
    this.secrets++;
    this.emit({ t: 'poi', k: poi.kind, x: poi.x, y: poi.y, id: p.id });
    if (poi.kind === 'cofre') {
      this.pendingPicks.push('cofre');
      this.say('COFRE ESCONDIDO', 'Las mejoras de acá valen doble');
    } else if (poi.kind === 'e404') {
      this.pendingPicks.push('cofre');
      this.say('404', 'Acá no hay nada. Bueno, casi nada');
    } else if (poi.kind === 'cafe') {
      this.secrets--;
      for (let j = 0; j < this.players.length; j++) {
        const q = this.players[j];
        if (!q.downed) q.hp = q.maxHp;
      }
      this.say('CAFÉ', 'Vida al máximo para todo el equipo');
    } else if (poi.kind === 'pato') {
      p.duck = true;
      this.say('PATO DE GOMA', `${p.name} ya tiene a quién explicarle el bug`);
    } else {
      this.say('sudo rm -rf /bichos', 'Comando ejecutado');
      for (let i = 0; i < MAX_ENEMIES; i++) {
        const e = this.enemies[i];
        if (e.alive && !e.boss && Math.abs(e.x - this.cx) < VIEW_HW + 4 && Math.abs(e.y - this.cy) < VIEW_HH + 4) this.kill(e, -1);
      }
      this.emit({ t: 'nova', x: poi.x, y: poi.y, r: 22, c: 0 });
    }
  }

  // --- Cartas ---

  private openPick(why: 'nivel' | 'cofre' | 'token'): void {
    this.pick = why;
    this.pickTime = PICK_TIME;
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      p.cards = this.deal(p, why);
      p.picked = false;
      this.releaseInput(p.id);
    }
  }

  private closePick(): void {
    this.pick = null;
    for (let i = 0; i < this.players.length; i++) { this.players[i].cards = []; this.players[i].picked = false; }
    if (this.pendingPicks.length) this.openPick(this.pendingPicks.shift()!);
  }

  /** La rareza de una carta: la suerte, el nivel del equipo y los cofres la empujan para arriba. */
  private rarity(p: Player, why: 'nivel' | 'cofre' | 'token'): number {
    const up = p.luck * 0.05 + Math.min(0.12, this.level * 0.006);
    const legend = 0.02 + up * 0.25;
    const epic = 0.1 + up * 0.6;
    const rare = 0.27 + up;
    const r = this.rng();
    const got = r < legend ? 3 : r < legend + epic ? 2 : r < legend + epic + rare ? 1 : 0;
    return why === 'cofre' ? Math.max(2, got) : got;
  }

  /**
   * Tres cartas para un jugador. Lo que ya tiene y lo del mismo sponsor sale más seguido; las del
   * cofre son épicas o mejores y el token ofrece evoluciones.
   */
  deal(p: Player, why: 'nivel' | 'cofre' | 'token'): Card[] {
    const pool: Card[] = [];
    const out: Card[] = [];
    const famOfItem = (id: string) => ITEMS.find((x) => x.id === id)!.sponsor;
    const famOfSkill = (id: string) => SKILLS.find((x) => x.id === id)!.sponsor;
    if (why === 'token') {
      for (let i = 0; i < p.skills.length && out.length < 3; i++) {
        if (!p.skills[i].evo) out.push({ kind: 'evo', id: p.skills[i].id, level: p.skills[i].lv, rarity: 3 });
      }
    }
    if (out.length < 3) {
      for (let i = 0; i < SKILLS.length; i++) {
        const sk = SKILLS[i];
        const lv = lvOf(p.skills, sk.id);
        if (lv >= SKILL_MAX || (lv === 0 && p.skills.length >= MAX_SKILLS)) continue;
        const pair = p.items.some((o) => famOfItem(o.id) === sk.sponsor);
        const c: Card = { kind: 'skill', id: sk.id, level: lv + 1, rarity: 0 };
        if (lv === 0 && pair) c.contract = true;
        pool.push(c);
        if (lv > 0 || pair) pool.push(c);
      }
      for (let i = 0; i < ITEMS.length; i++) {
        const it = ITEMS[i];
        const lv = lvOf(p.items, it.id);
        if (lv >= ITEM_MAX || (lv === 0 && p.items.length >= MAX_ITEMS)) continue;
        const pair = p.skills.some((o) => famOfSkill(o.id) === it.sponsor);
        const c: Card = { kind: 'item', id: it.id, level: lv + 1, rarity: 0 };
        if (lv === 0 && pair) c.contract = true;
        pool.push(c);
        if (pair) pool.push(c);
      }
    }
    while (out.length < 3 && pool.length) {
      const c = pool.splice(Math.floor(this.rng() * pool.length), 1)[0];
      if (out.some((o) => o.kind === c.kind && o.id === c.id)) continue;
      c.rarity = this.rarity(p, why);
      out.push(c);
    }
    while (out.length < 3) out.push({ kind: 'heal', id: `cura${out.length}`, level: 0, rarity: 0 });
    return out;
  }

  private apply(p: Player, c: Card): void {
    if (c.kind !== 'heal') this.emit({ t: 'got', id: p.id, x: p.x, y: p.y, c: c.rarity, k: c.id, s: c.kind });
    if (c.kind === 'heal') { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.5); return; }
    const rar = RARITIES[c.rarity] || RARITIES[0];
    if (c.kind === 'item') {
      const own = p.items.find((i) => i.id === c.id);
      if (own) { own.lv = c.level; own.pts += rar.points; }
      else p.items.push({ id: c.id as ItemId, lv: c.level, pts: rar.points });
      if (c.id === 'suerte') p.rerolls += Math.ceil(rar.points);
    } else {
      const own = p.skills.find((s) => s.id === c.id);
      if (c.kind === 'evo') { if (own) own.evo = true; return; }
      if (own) { own.lv = c.level; own.pow += rar.power; }
      else p.skills.push({ id: c.id as SkillId, lv: c.level, evo: false, cd: 0.3, aux: 0, pow: rar.power, contract: false });
    }
    this.refresh(p);
    if (c.contract) this.emit({ t: 'contrato', id: p.id, x: p.x, y: p.y, k: c.kind === 'item' ? ITEMS.find((x) => x.id === c.id)!.sponsor : SKILLS.find((x) => x.id === c.id)!.sponsor });
  }

  // --- Habilidades ---

  private shoot(kind: number, owner: number, x: number, y: number, vx: number, vy: number, dmg: number, r: number, life: number, pierce: number, target = -1, flags = 0): void {
    for (let i = 0; i < MAX_SHOTS; i++) {
      const s = this.shots[i];
      if (s.alive) continue;
      s.alive = true; s.kind = kind; s.owner = owner; s.x = x; s.y = y; s.vx = vx; s.vy = vy;
      s.dmg = dmg; s.r = r; s.life = life; s.pierce = pierce; s.target = target; s.last = 0; s.flags = flags;
      this.emit({ t: 'fire', x, y, x2: vx, y2: vy, c: kind, id: this.players[owner] ? this.players[owner].id : -1 });
      return;
    }
  }

  private cast(p: Player, pi: number, dt: number): void {
    if (p.downed) return;
    const extra = p.hero === 'dev' ? 1 : 0;
    const push = p.hero === 'ops' ? 1.6 : 1;
    if (p.duck) {
      p.novaBudget += 0;
      if (Math.floor(this.time / 4) !== Math.floor((this.time - dt) / 4)) {
        this.emit({ t: 'nova', x: p.x, y: p.y, r: 3.5, c: 12, s: 'cuac' });
        this.blast(p.x, p.y, 3.5, 14 * p.dmg, pi, 0, 1);
      }
    }
    for (let k = 0; k < p.skills.length; k++) {
      const s = p.skills[k];
      const lv = s.lv;
      const pw = p.dmg * (1 + s.pow + (s.contract ? CONTRACT_BONUS : 0));
      s.cd -= dt;
      if (s.id === 'realtime') {
        const count = 2 + (lv >= 2 ? 1 : 0) + (lv >= 4 ? 1 : 0) + (lv >= 6 ? 2 : 0);
        const rad = (lv >= 5 ? 4.4 : 3.2) * p.area;
        const dmg = 9 * (lv >= 3 ? 1.3 : 1) * pw;
        for (let ring = 0; ring < (s.evo ? 2 : 1); ring++) {
          const rr = ring ? rad * 1.6 : rad;
          for (let o = 0; o < count; o++) {
            const a = (ring ? -1 : 1) * this.time * 2.6 + (o / count) * Math.PI * 2;
            const ox = p.x + Math.cos(a) * rr;
            const oy = p.y + Math.sin(a) * rr;
            const n = this.query(ox, oy, 0.6);
            for (let q = 0; q < n; q++) {
              const e = this.enemies[this.near[q]];
              if (e.orbCd > 0) continue;
              e.orbCd = 0.45;
              this.hit(e, dmg, pi);
              if (n > MAX_ENEMIES) break;
            }
          }
        }
        continue;
      }
      if (s.id === 'firewall') {
        if (s.cd > 0) continue;
        s.cd = 0.5;
        const rad = 3.2 * (1 + (lv >= 2 ? 0.2 : 0) + (lv >= 4 ? 0.2 : 0)) * p.area;
        const dmg = 7 * (1 + (lv >= 3 ? 0.35 : 0) + (lv >= 6 ? 0.45 : 0)) * pw;
        const n = this.query(p.x, p.y, rad);
        const list = Array.prototype.slice.call(this.near, 0, n) as number[];
        for (let q = 0; q < list.length; q++) {
          const e = this.enemies[list[q]];
          if (!e.alive) continue;
          if (lv >= 5) e.slow = 1;
          if (!e.boss) {
            const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
            const px = e.x + ((e.x - p.x) / d) * 0.35 * push;
            const py = e.y + ((e.y - p.y) / d) * 0.35 * push;
            if (!blocked(this.map, px, py, 0.4)) { e.x = px; e.y = py; }
          }
          this.hit(e, dmg, pi);
        }
        continue;
      }
      if (s.id === 'agente') {
        if (s.cd > 0) continue;
        s.cd = (lv >= 2 ? 0.55 : 0.8) * p.cdMul;
        const drones = 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0);
        const dmg = 10 * (1 + (lv >= 4 ? 0.35 : 0) + (lv >= 6 ? 0.4 : 0)) * pw;
        for (let d = 0; d < drones; d++) {
          const a = this.time * 1.5 + (d / drones) * Math.PI * 2;
          const ox = p.x + Math.cos(a) * 2;
          const oy = p.y + Math.sin(a) * 2;
          const t = this.pickTarget(ox, oy, 11);
          if (t < 0) continue;
          const e = this.enemies[t];
          const dist = Math.hypot(e.x - ox, e.y - oy) || 1;
          this.shoot(2, pi, ox, oy, ((e.x - ox) / dist) * 20, ((e.y - oy) / dist) * 20, dmg, 0.3, 0.8, 0);
        }
        continue;
      }
      if (s.cd > 0) continue;
      if (s.id === 'deploy') {
        const t = this.pickTarget(p.x, p.y, 14);
        if (t < 0) { s.cd = 0.15; continue; }
        s.cd = 0.9 * p.cdMul;
        const e = this.enemies[t];
        const base = Math.atan2(e.y - p.y, e.x - p.x);
        const count = 1 + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 1 : 0) + extra;
        const dmg = 14 * (1 + (lv >= 3 ? 0.3 : 0) + (lv >= 6 ? 0.4 : 0)) * pw;
        for (let c = 0; c < count; c++) {
          const a = base + (c - (count - 1) / 2) * 0.16;
          this.shoot(0, pi, p.x, p.y, Math.cos(a) * 17, Math.sin(a) * 17, dmg, 0.35, 1.1, lv >= 4 ? 2 : 0, -1, s.evo ? 1 : 0);
        }
      } else if (s.id === 'razonar') {
        let t = this.pickTarget(p.x, p.y, 11);
        if (t < 0) { s.cd = 0.15; continue; }
        s.cd = (lv >= 5 ? 1.6 : 2.2) * p.cdMul;
        const jumps = 3 + (lv >= 2 ? 2 : 0) + (lv >= 4 ? 2 : 0);
        const dmg = 16 * (1 + (lv >= 3 ? 0.3 : 0) + (lv >= 6 ? 0.4 : 0)) * pw;
        const pts = [p.x, p.y];
        let x = p.x;
        let y = p.y;
        const seen: number[] = [];
        for (let j = 0; j < jumps && t >= 0; j++) {
          const e = this.enemies[t];
          x = e.x; y = e.y;
          pts.push(x, y);
          seen.push(e.id);
          this.hit(e, dmg, pi);
          if (s.evo) {
            const side = this.pickTarget(x, y, 5, false, e.id);
            if (side >= 0 && seen.indexOf(this.enemies[side].id) < 0) {
              pts.push(this.enemies[side].x, this.enemies[side].y, x, y);
              this.hit(this.enemies[side], dmg * 0.6, pi);
            }
          }
          const n = this.query(x, y, 7);
          t = -1;
          let bd = 1e9;
          for (let q = 0; q < n; q++) {
            const o = this.enemies[this.near[q]];
            if (!o.alive || o.shielded || seen.indexOf(o.id) >= 0) continue;
            const d = (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y);
            if (d < bd) { bd = d; t = this.near[q]; }
          }
        }
        this.emit({ t: 'zap', p: pts, c: 1 });
      } else if (s.id === 'rayo') {
        const t = this.pickTarget(p.x, p.y, 14, true);
        if (t < 0) { s.cd = 0.15; continue; }
        s.cd = (lv >= 3 ? 1.9 : 2.6) * p.cdMul;
        const dmg = 45 * (1 + (lv >= 2 ? 0.35 : 0) + (lv >= 4 ? 0.35 : 0) + (lv >= 6 ? 0.5 : 0)) * pw;
        const targets = [t];
        if (lv >= 5) {
          const second = this.pickTarget(p.x, p.y, 14, true, this.enemies[t].id);
          if (second >= 0) targets.push(second);
        }
        for (let q = 0; q < targets.length; q++) {
          const e = this.enemies[targets[q]];
          const ex = e.x;
          const ey = e.y;
          this.emit({ t: 'beam', x: p.x, y: p.y, x2: ex, y2: ey, c: 3 });
          if (s.evo) {
            const len = Math.hypot(ex - p.x, ey - p.y) || 1;
            for (let step = 1.5; step < len; step += 1.5) this.blast(p.x + ((ex - p.x) / len) * step, p.y + ((ey - p.y) / len) * step, 0.9, dmg * 0.4, pi);
          }
          this.hit(e, dmg, pi);
        }
      } else if (s.id === 'autocompletar') {
        const t = this.pickTarget(p.x, p.y, 16);
        if (t < 0) { s.cd = 0.15; continue; }
        s.cd = 2.4 * p.cdMul;
        const count = 1 + (lv >= 2 ? 1 : 0) + (lv >= 4 ? 1 : 0) + (lv >= 6 ? 2 : 0) + extra;
        const dmg = 20 * (lv >= 3 ? 1.3 : 1) * pw;
        for (let c = 0; c < count; c++) {
          const a = this.rng() * Math.PI * 2;
          this.shoot(1, pi, p.x, p.y, Math.cos(a) * 9, Math.sin(a) * 9, dmg, 0.4, 3, 0, t, (lv >= 5 ? 1 : 0) | (s.evo ? 2 : 0));
        }
      } else if (s.id === 'contenedor') {
        s.cd = 3 * p.cdMul;
        const count = 1 + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 1 : 0);
        const dmg = 40 * (1 + (lv >= 3 ? 0.35 : 0) + (lv >= 6 ? 0.45 : 0)) * pw;
        for (let c = 0; c < count; c++) {
          for (let i = 0; i < MAX_MINES; i++) {
            const m = this.mines[i];
            if (m.alive) continue;
            m.alive = true;
            m.x = p.x + (this.rng() - 0.5) * 3;
            m.y = p.y + (this.rng() - 0.5) * 3;
            m.owner = pi; m.dmg = dmg; m.r = (lv >= 4 ? 3.4 : 2.6) * p.area; m.life = 14; m.chain = s.evo;
            break;
          }
        }
      } else if (s.id === 'tab') {
        s.cd = 1.3 * p.cdMul;
        const dmg = 22 * (1 + (lv >= 2 ? 0.3 : 0) + (lv >= 5 ? 0.3 : 0)) * (lv >= 4 ? 1.7 : 1) * pw;
        const len = (lv >= 3 ? 7 : 5) * p.area;
        const dirs = s.evo ? 4 : lv >= 6 ? 2 : 1;
        for (let d = 0; d < dirs; d++) {
          const a = Math.atan2(p.dirY, p.dirX) + (dirs === 4 ? (d * Math.PI) / 2 : d * Math.PI);
          const dx = Math.cos(a);
          const dy = Math.sin(a);
          this.emit({ t: 'slash', x: p.x, y: p.y, x2: p.x + dx * len, y2: p.y + dy * len, c: 8 });
          for (let step = 1; step < len; step += 1.4) this.blast(p.x + dx * step, p.y + dy * step, 1.2, dmg / 2, pi, 0, 0.2 * push);
        }
      } else if (s.id === 'flujo') {
        s.cd = (lv >= 4 ? 3 : 4) * p.cdMul;
        const rad = 5 * (1 + (lv >= 2 ? 0.25 : 0) + (lv >= 5 ? 0.25 : 0)) * p.area;
        const dmg = 26 * (1 + (lv >= 3 ? 0.35 : 0) + (lv >= 6 ? 0.45 : 0)) * pw;
        this.emit({ t: 'nova', x: p.x, y: p.y, r: rad, c: 9 });
        this.blast(p.x, p.y, rad, dmg, pi, 0, 0.5 * push);
      } else if (s.id === 'fork') {
        const t = this.pickTarget(p.x, p.y, 13);
        if (t < 0) { s.cd = 0.15; continue; }
        s.cd = 1.5 * p.cdMul;
        const e = this.enemies[t];
        const base = Math.atan2(e.y - p.y, e.x - p.x);
        const count = 1 + (lv >= 4 ? 1 : 0) + extra;
        const dmg = 18 * (1 + (lv >= 2 ? 0.3 : 0) + (lv >= 5 ? 0.3 : 0)) * pw;
        for (let c = 0; c < count; c++) {
          const a = base + (c - (count - 1) / 2) * 0.3;
          this.shoot(3, pi, p.x, p.y, Math.cos(a) * 13, Math.sin(a) * 13, dmg, 0.4, 0.75, 0, -1, (lv >= 3 ? 1 : 0) | (lv >= 6 ? 2 : 0) | (s.evo ? 4 : 0));
        }
      } else if (s.id === 'webhook') {
        s.cd = 5 * p.cdMul;
        const marks = 1 + (lv >= 2 ? 1 : 0) + (lv >= 4 ? 1 : 0);
        const amp = 0.25 + (lv >= 3 ? 0.15 : 0) + (lv >= 6 ? 0.2 : 0) + (lv >= 5 ? 0.3 : 0);
        for (let m = 0; m < marks; m++) {
          const t = this.pickTarget(p.x, p.y, 14, true, -1, true);
          if (t < 0) break;
          this.enemies[t].mark = 8;
          this.enemies[t].markAmp = amp;
          this.emit({ t: 'mark', x: this.enemies[t].x, y: this.enemies[t].y, c: 11 });
        }
      }
    }
  }

  private moveShots(dt: number): void {
    for (let i = 0; i < MAX_SHOTS; i++) {
      const s = this.shots[i];
      if (!s.alive) continue;
      if (s.kind === 1) {
        // El misil dobla hacia su blanco; si lo perdió, busca otro.
        let e = s.target >= 0 ? this.enemies[s.target] : null;
        if (!e || !e.alive) {
          s.target = this.pickTarget(s.x, s.y, 12);
          e = s.target >= 0 ? this.enemies[s.target] : null;
        }
        if (e) {
          const d = Math.hypot(e.x - s.x, e.y - s.y) || 1;
          s.vx += ((e.x - s.x) / d) * 60 * dt;
          s.vy += ((e.y - s.y) / d) * 60 * dt;
          const v = Math.hypot(s.vx, s.vy) || 1;
          s.vx = (s.vx / v) * 13;
          s.vy = (s.vy / v) * 13;
        }
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      let done = s.life <= 0;
      if (solid(tileAt(this.map, s.x, s.y))) {
        if (s.kind === 4 && (s.flags & 2) && s.pierce > 0) { s.vx = -s.vx; s.vy = -s.vy; s.pierce--; s.x += s.vx * dt * 2; s.y += s.vy * dt * 2; }
        else done = true;
      }
      if (!done) {
        const n = this.query(s.x, s.y, s.r);
        for (let q = 0; q < n; q++) {
          const e = this.enemies[this.near[q]];
          if (!e.alive || e.id === s.last) continue;
          s.last = e.id;
          const dmg = s.dmg;
          const owner = s.owner;
          if (s.pierce > 0 && s.kind !== 4) s.pierce--;
          else if (s.kind !== 4 || !(s.flags & 4)) done = true;
          this.emit({ t: 'imp', x: s.x, y: s.y, c: s.kind });
          this.hit(e, dmg, owner);
          break;
        }
      }
      if (!done) continue;
      s.alive = false;
      const p = this.players[s.owner];
      if (s.kind === 0 && (s.flags & 1)) {
        this.emit({ t: 'boom', x: s.x, y: s.y, r: 2.5, c: 0 });
        this.blast(s.x, s.y, 2.5 * p.area, s.dmg * 0.7, s.owner);
      } else if (s.kind === 1) {
        if (s.flags & 1) {
          this.emit({ t: 'boom', x: s.x, y: s.y, r: 2.2, c: 4 });
          this.blast(s.x, s.y, 2.2 * p.area, s.dmg * 0.8, s.owner);
        }
        if (s.flags & 2) {
          const t = this.pickTarget(s.x, s.y, 12);
          if (t >= 0) this.shoot(1, s.owner, s.x, s.y, 0, -9, s.dmg * 0.7, 0.4, 2.5, 0, t, s.flags & 1);
        }
      } else if (s.kind === 3) {
        const parts = s.flags & 1 ? 5 : 3;
        const base = Math.atan2(s.vy, s.vx);
        for (let k = 0; k < parts; k++) {
          const a = base + (k / parts) * Math.PI * 2;
          this.shoot(4, s.owner, s.x, s.y, Math.cos(a) * 12, Math.sin(a) * 12, s.dmg * (s.flags & 4 ? 1 : 0.5), 0.35, s.flags & 4 ? 0.9 : 0.5, 2, -1, s.flags);
        }
      }
    }
  }

  private tickMines(dt: number): void {
    for (let i = 0; i < MAX_MINES; i++) {
      const m = this.mines[i];
      if (!m.alive) continue;
      m.life -= dt;
      if (m.life <= 0) { m.alive = false; continue; }
      if (this.query(m.x, m.y, 1.2) > 0) this.explode(m);
    }
  }

  private explode(m: Mine): void {
    m.alive = false;
    this.emit({ t: 'boom', x: m.x, y: m.y, r: m.r, c: 7 });
    this.blast(m.x, m.y, m.r, m.dmg, m.owner, 0.6);
    if (!m.chain) return;
    for (let i = 0; i < MAX_MINES; i++) {
      const o = this.mines[i];
      if (o.alive && Math.hypot(o.x - m.x, o.y - m.y) < 6) this.explode(o);
    }
  }

  // --- Avisos ---

  private emit(e: SimEvent): void {
    if (this.events.length < 160) this.events.push(e);
  }

  private say(title: string, sub: string): void {
    this.events.push({ t: 'say', s: title, k: sub });
  }

  /** En qué sector está parado el grupo, que puede no ser el que toca. */
  here(): number {
    return sectorAt(this.cx, this.cy);
  }
}
