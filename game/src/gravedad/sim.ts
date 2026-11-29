import { COURSE_METERS, COLORS, MAX_PLAYERS, type MapId, type ModeId, type PowerKind } from './protocol.ts';

const DIFFICULTY: Record<MapId, [number, number]> = { lab: [0, 0.55], reactor: [0.1, 0.7], inversor: [0.2, 0.85], caos: [0.3, 1] };

export const WORLD_W = 1280;
export const WORLD_H = 720;
export const TICK = 1 / 60;

const RUNNER_R = 16;
const GRAVITY = 2150;
const MAX_VY = 1080;
const BASE_SPEED = 300;
const MAX_SPEED = 480;
const COYOTE_S = 0.14;
const BUFFER_S = 0.18;
/** Caídas que se perdonan por ronda: a la tercera quedás afuera. */
export const LIVES = 3;
/** Lo que mira para adelante un bot: 1,4 segundos, al mismo paso que la partida. */
const GHOST_DT = 1 / 60;
const GHOST_STEPS = 84;
/** Cuánto por debajo del borde de una plataforma todavía se trepa solo. */
const LEDGE = 50;
const FLOOR_Y = 588;
const CEIL_Y = 132;
const MID_Y = 360;

export type PlatKind = 'solid' | 'moving' | 'crumble' | 'boost';

export interface Platform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatKind;
  baseY: number;
  amp: number;
  freq: number;
  phase: number;
  crumbleT: number; // -1 = intacto, >= 0 = contando para romperse
  broken: boolean;
}

export interface Zone {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'lowg' | 'flip';
}

export interface Portal {
  id: number;
  x: number;
  y: number;
  toX: number;
  toY: number;
  r: number;
}

export interface Spark {
  x: number;
  y: number;
  taken: boolean;
}

export interface Pickup {
  id: number;
  x: number;
  y: number;
  kind: PowerKind;
  taken: boolean;
}

export interface Runner {
  id: number;
  name: string;
  color: number;
  bot: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: 1 | -1; // 1 = cae hacia abajo (piso), -1 = cae hacia arriba (techo)
  grounded: boolean;
  coyote: number;
  buffer: number;
  alive: boolean;
  originX: number;
  arrived: boolean;
  shield: boolean;
  turboT: number;
  invulnT: number;
  airFlips: number;
  lives: number;
  falls: number;
  sparks: number;
  /** Segundo de la ronda en que cruzó la meta; -1 si no llegó. */
  arrivedAt: number;
  portalCd: number;
  flipZoneId: number;
  meters: number;
  botSkill: number;
  botCd: number;
  trailX: Float32Array;
  trailY: Float32Array;
  trailHead: number;
  trailCount: number;
}

export type SimEvent =
  | { kind: 'flip'; id: number; x: number; y: number; dir: 1 | -1; color: number }
  | { kind: 'land'; id: number; x: number; y: number; dir: 1 | -1; color: number }
  | { kind: 'power'; id: number; name: string; power: PowerKind; x: number; y: number; color: number }
  | { kind: 'shield'; id: number; x: number; y: number; color: number }
  | { kind: 'portal'; id: number; x: number; y: number; toX: number; toY: number; color: number }
  | { kind: 'die'; id: number; x: number; y: number; color: number }
  | { kind: 'fall'; id: number; x: number; y: number; color: number; lives: number }
  | { kind: 'spark'; id: number; x: number; y: number; color: number }
  | { kind: 'arrive'; id: number; x: number; y: number; color: number; place: number }
  | { kind: 'roundEnd'; winnerId: number | null };

export interface RosterSeed {
  id: number;
  name: string;
  color: number;
  bot: boolean;
}

/** Generador determinístico liviano (Mulberry32) para pistas reproducibles en tests. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class GravitySim {
  readonly map: MapId;
  readonly mode: ModeId;
  runners: Runner[] = [];
  platforms: Platform[] = [];
  zones: Zone[] = [];
  portals: Portal[] = [];
  pickups: Pickup[] = [];
  sparks: Spark[] = [];
  arrivals = 0;
  events: SimEvent[] = [];

  camX = 0;
  speed = BASE_SPEED;
  time = 0;
  meters = 0;
  slowMo = 0;
  finished = false;
  winnerId: number | null = null;

  private rng: () => number;
  private nextId = 1;
  private genX = 0;
  private pieces = 0;
  readonly finishX: number;
  readonly lengthMeters: number;
  private lastSafeSide: 1 | -1 = 1;
  private startX = 240;

  constructor(map: MapId, mode: ModeId, seeds: RosterSeed[], seed = Date.now()) {
    this.map = map;
    this.lengthMeters = COURSE_METERS[map];
    this.finishX = this.startX + this.lengthMeters * 22;
    this.mode = mode;
    this.rng = mulberry32(seed);
    this.initLevel();
    this.initRunners(seeds);
  }

  private initLevel(): void {
    // Plataforma inicial larga arriba y abajo para una largada limpia y sin trampas.
    this.addPlatform(0, FLOOR_Y, 1180, 32, 'solid');
    this.addPlatform(0, CEIL_Y - 32, 1180, 32, 'solid');
    this.genX = 1180;
    this.ensureAhead(WORLD_W * 2.4);
  }

  private initRunners(seeds: RosterSeed[]): void {
    const list = seeds.slice(0, MAX_PLAYERS);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const trailLen = 14;
      this.runners.push({
        id: s.id,
        name: s.name,
        color: s.color || COLORS[i % COLORS.length],
        bot: s.bot,
        x: this.startX + (list.length - 1 - i) * 54,
        y: FLOOR_Y - RUNNER_R,
        vx: BASE_SPEED,
        vy: 0,
        dir: 1,
        grounded: true,
        coyote: COYOTE_S,
        buffer: 0,
        alive: true,
        originX: this.startX + (list.length - 1 - i) * 54,
        arrived: false,
        shield: false,
        turboT: 0,
        invulnT: 0,
        airFlips: 0,
        lives: LIVES,
        falls: 0,
        sparks: 0,
        arrivedAt: -1,
        portalCd: 0,
        flipZoneId: 0,
        meters: 0,
        botSkill: 0.5 + (i % 4) * 0.12,
        botCd: 0,
        trailX: new Float32Array(trailLen),
        trailY: new Float32Array(trailLen),
        trailHead: 0,
        trailCount: 0,
      });
    }
  }

  private ghosting = false;
  private emit(ev: SimEvent): void {
    if (!this.ghosting) this.events.push(ev);
  }

  private addPlatform(x: number, y: number, w: number, h: number, kind: PlatKind, amp = 0, freq = 0): Platform {
    const p: Platform = {
      id: this.nextId++,
      x,
      y,
      w,
      h,
      kind,
      baseY: y,
      amp,
      freq,
      phase: this.rng() * Math.PI * 2,
      crumbleT: -1,
      broken: false,
    };
    this.platforms.push(p);
    return p;
  }

  private pickPower(): PowerKind {
    const kinds: PowerKind[] = ['escudo', 'pulso', 'turbo', 'doble', 'quiebre'];
    return kinds[Math.floor(this.rng() * kinds.length)];
  }

  /** Genera bloques de obstáculos diseñados a mano por mapa, siempre garantizando un camino jugable. */
  ensureAhead(targetX: number): void {
    while (this.genX < Math.min(targetX, this.finishX)) {
      // La pista arranca mansa y aprieta hacia la meta; cada mapa tiene su piso y su techo.
      const span = DIFFICULTY[this.map];
      const difficulty = span[0] + (span[1] - span[0]) * Math.min(1, this.genX / this.finishX);
      const roll = this.rng();
      const from = this.platforms.length;
      this.pieces++;

      // Cada cinco piezas, una recta para respirar y juntar.
      if (this.pieces % 5 === 0) {
        this.genBreather();
      } else if (this.map === 'reactor' && roll < 0.3) {
        this.genReactorElevator(difficulty);
      } else if (this.map === 'inversor' && roll < 0.3) {
        this.genPortalChasm(difficulty);
      } else if (this.map === 'caos' && roll < 0.3) {
        this.genFragileBridge(difficulty);
      } else if (roll < 0.46) {
        this.genDualRoute(difficulty);
      } else if (roll < 0.6) {
        this.genSlalom(difficulty);
      } else if (roll < 0.74) {
        this.genGravityStairs(difficulty);
      } else if (roll < 0.88) {
        this.genPillars(difficulty);
      } else {
        this.genLowGVault(difficulty);
      }
      this.laySparks(from);
      // Entre pieza y pieza, piso y techo enteros: se llega de cualquier lado y se elige por dónde entrar.
      if (this.platforms.length - from > 2 || this.zones.length) this.strip();
    }
  }

  /** Chispas sobre las plataformas de la pieza: lo que se junta siempre está donde se puede pisar. */
  private laySparks(from: number): void {
    let rows = 0;
    for (let i = from; i < this.platforms.length && rows < 2; i++) {
      const p = this.platforms[i];
      if (p.w < 170 || p.h > 40 || p.kind === 'crumble' || p.kind === 'moving' || this.rng() < 0.35) continue;
      const y = p.y + p.h * 0.5 > MID_Y + 40 ? p.y - 30 : p.y + p.h * 0.5 < MID_Y - 40 ? p.y + p.h + 30 : p.y - 30;
      const cx = p.x + p.w * 0.5;
      for (let k = -1; k <= 1; k++) this.sparks.push({ x: cx + k * 44, y, taken: false });
      rows++;
    }
  }

  private gap(difficulty: number): number {
    return Math.round(20 + difficulty * 110);
  }

  private strip(): void {
    const x0 = this.genX - 30;
    this.addPlatform(x0, FLOOR_Y, 370, 32, 'solid');
    this.addPlatform(x0, CEIL_Y - 32, 370, 32, 'solid');
    this.genX = x0 + 370;
  }

  /** Recta de respiro: piso y techo enteros, y un poder en el medio para el que cruce. */
  private genBreather(): void {
    const x0 = this.genX - 12;
    this.addPlatform(x0, FLOOR_Y, 560, 32, 'solid');
    this.addPlatform(x0, CEIL_Y - 32, 560, 32, 'solid');
    this.pickups.push({ id: this.nextId++, x: x0 + 300, y: MID_Y, kind: this.pickPower(), taken: false });
    this.genX = x0 + 560;
  }

  /** Peine: no hay huecos, hay pilares. Uno en el piso, otro en el techo: se pasa cambiando de lado. */
  private genPillars(difficulty: number): void {
    const n = 3;
    const spacing = Math.round(380 - difficulty * 40);
    const x0 = this.genX - 12;
    const len = 300 + n * spacing;
    this.addPlatform(x0, FLOOR_Y, len, 32, 'solid');
    this.addPlatform(x0, CEIL_Y - 32, len, 32, 'solid');
    let side: 1 | -1 = this.rng() < 0.5 ? 1 : -1;
    const tall = Math.round(120 + difficulty * 50);
    for (let i = 0; i < n; i++) {
      const px = x0 + 330 + i * spacing;
      if (side === 1) this.addPlatform(px, FLOOR_Y - tall, 44, tall, 'solid');
      else this.addPlatform(px, CEIL_Y, 44, tall, 'solid');
      side = side === 1 ? -1 : 1;
    }
    this.lastSafeSide = side;
    this.genX = x0 + len;
  }

  /** Set-piece 1: Doble ruta riesgo/recompensa (camino seguro + isla central con poder garantizado). */
  private genDualRoute(difficulty: number): void {
    const gap = this.gap(difficulty);
    const x0 = this.genX + gap;
    const segW = 460;
    const safeSide = this.lastSafeSide === 1 ? -1 : 1;
    this.lastSafeSide = safeSide;

    const safeY = safeSide === 1 ? FLOOR_Y : CEIL_Y - 28;
    const oppY = safeSide === 1 ? CEIL_Y - 28 : FLOOR_Y;
    this.addPlatform(x0 - 45, safeY, segW + 60, 28, 'solid');
    this.addPlatform(x0 + 40, oppY, segW - 90, 28, this.rng() < 0.45 ? 'boost' : 'solid');

    // Isla central elevada con poder garantizado para el que se anime a arriesgar.
    const midKind: PlatKind = this.map === 'caos' ? 'crumble' : 'solid';
    this.addPlatform(x0 + 130, MID_Y - 12, 190, 24, midKind);
    this.pickups.push({
      id: this.nextId++,
      x: x0 + 225,
      y: MID_Y - 46,
      kind: this.pickPower(),
      taken: false,
    });
    this.genX = x0 + segW;
  }

  /** Set-piece 2: Slalom clásico de G-Switch (alternancia rítmica piso/techo con rampas de velocidad). */
  private genSlalom(difficulty: number): void {
    let x = this.genX;
    const steps = 3;
    let side = this.lastSafeSide;
    for (let s = 0; s < steps; s++) {
      side = side === 1 ? -1 : 1;
      const gap = this.gap(difficulty);
      const w = Math.round(230 - difficulty * 35);
      x += gap;
      const y = side === 1 ? FLOOR_Y - (s % 2) * 26 : CEIL_Y - 28 + (s % 2) * 26;
      const kind: PlatKind = s === 1 && this.rng() < 0.6 ? 'boost' : (this.map === 'caos' && this.rng() < 0.35 ? 'crumble' : 'solid');
      this.addPlatform(x - 36, y, w + 48, 28, kind);
      if (s === 1 && (this.map === 'inversor' || this.map === 'caos')) {
        this.zones.push({ id: this.nextId++, x: x + w * 0.5, y: CEIL_Y - 10, w: 22, h: FLOOR_Y - CEIL_Y + 20, kind: 'flip' });
      }
      x += w;
    }
    this.lastSafeSide = side;
    this.genX = x;
  }

  /** Set-piece 3: Escaleras de gravedad (terrazas ascendentes/descendentes con poder en la cima). */
  private genGravityStairs(difficulty: number): void {
    const gap = this.gap(difficulty);
    const x0 = this.genX + gap;
    const side: 1 | -1 = this.rng() < 0.5 ? 1 : -1;
    this.lastSafeSide = side;

    for (let i = 0; i < 3; i++) {
      const px = x0 + i * 170;
      const py = side === 1 ? FLOOR_Y - i * 44 : CEIL_Y - 28 + i * 44;
      this.addPlatform(px - 28, py, 165, 26, i === 2 ? 'boost' : 'solid');
    }
    // Techo/piso opuesto de rescate al final.
    const oppY = side === 1 ? CEIL_Y - 28 : FLOOR_Y;
    this.addPlatform(x0 + 180, oppY, 310, 28, 'solid');
    if (this.rng() < 0.65) {
      this.pickups.push({
        id: this.nextId++,
        x: x0 + 390,
        y: side === 1 ? FLOOR_Y - 140 : CEIL_Y + 140,
        kind: this.pickPower(),
        taken: false,
      });
    }
    this.genX = x0 + 500;
  }

  /** Set-piece 4: Ascensor del Reactor (plataformas móviles en contrafase + campo baja-G). */
  private genReactorElevator(difficulty: number): void {
    const gap = this.gap(difficulty);
    const x0 = this.genX + gap;
    this.zones.push({ id: this.nextId++, x: x0, y: CEIL_Y, w: 540, h: FLOOR_Y - CEIL_Y, kind: 'lowg' });

    // Suben y bajan poco: el borde siempre queda a un paso de treparse.
    this.addPlatform(x0 - 40, FLOOR_Y - 14, 240, 28, 'moving', 26, 1.9);
    this.addPlatform(x0 + 60, CEIL_Y - 14, 380, 28, 'moving', 26, 1.9);
    this.addPlatform(x0 + 360, FLOOR_Y - 12, 220, 28, 'boost');

    this.pickups.push({
      id: this.nextId++,
      x: x0 + 270,
      y: MID_Y,
      kind: this.pickPower(),
      taken: false,
    });
    this.lastSafeSide = 1;
    this.genX = x0 + 560;
  }

  /** Set-piece 5: Salto de Portal (portal que cruza un abismo + láser inversor). */
  private genPortalChasm(difficulty: number): void {
    const gap = this.gap(difficulty);
    const x0 = this.genX + gap;
    const fromFloor = this.lastSafeSide === 1;

    const entryY = fromFloor ? FLOOR_Y : CEIL_Y - 28;
    const exitY = fromFloor ? CEIL_Y - 28 : FLOOR_Y;
    this.addPlatform(x0 - 45, entryY, 240, 28, 'solid');
    this.addPlatform(x0 + 260, exitY, 320, 28, 'solid');
    // Plataforma alternativa opuesta por si alguien no entra al portal.
    this.addPlatform(x0 + 80, exitY, 170, 26, 'solid');

    this.portals.push({
      id: this.nextId++,
      x: x0 + 130,
      y: fromFloor ? entryY - 52 : entryY + 80,
      toX: x0 + 340,
      toY: fromFloor ? exitY + 82 : exitY - 52,
      r: 28,
    });
    if (this.rng() < 0.65) {
      this.zones.push({ id: this.nextId++, x: x0 + 470, y: CEIL_Y - 10, w: 22, h: FLOOR_Y - CEIL_Y + 20, kind: 'flip' });
    }
    this.lastSafeSide = fromFloor ? -1 : 1;
    this.genX = x0 + 560;
  }

  /** Set-piece 6: Puente frágil del Caos (se rompe bajo el puntero, obligando a los de atrás a invertir). */
  private genFragileBridge(difficulty: number): void {
    const gap = this.gap(difficulty);
    const x0 = this.genX + gap;
    const side: 1 | -1 = this.rng() < 0.5 ? 1 : -1;
    const bridgeY = side === 1 ? FLOOR_Y : CEIL_Y - 28;
    const escapeY = side === 1 ? CEIL_Y - 28 : FLOOR_Y;

    for (let i = 0; i < 4; i++) {
      this.addPlatform(x0 - 30 + i * 135, bridgeY, 128, 28, 'crumble');
    }
    // Pista de escape en el lado opuesto con huecos.
    this.addPlatform(x0 + 90, escapeY, 180, 26, 'solid');
    this.addPlatform(x0 + 350, escapeY, 200, 26, 'boost');

    this.pickups.push({
      id: this.nextId++,
      x: x0 + 260,
      y: MID_Y,
      kind: this.pickPower(),
      taken: false,
    });
    this.lastSafeSide = side === 1 ? -1 : 1;
    this.genX = x0 + 540;
  }

  /** Set-piece 7: Bóveda de baja gravedad (gran salto flotante con poder en el aire). */
  private genLowGVault(difficulty: number): void {
    const gap = this.gap(difficulty);
    const x0 = this.genX + gap;
    this.zones.push({ id: this.nextId++, x: x0 - 20, y: CEIL_Y, w: 640, h: FLOOR_Y - CEIL_Y, kind: 'lowg' });
    this.addPlatform(x0 - 45, FLOOR_Y, 220, 28, 'solid');
    // El techo es largo: flotando se llega más lejos de lo que parece.
    this.addPlatform(x0 + 120, CEIL_Y - 28, 430, 28, 'solid');
    this.addPlatform(x0 + 430, FLOOR_Y, 260, 28, 'boost');
    this.pickups.push({
      id: this.nextId++,
      x: x0 + 300,
      y: MID_Y,
      kind: this.pickPower(),
      taken: false,
    });
    this.lastSafeSide = 1;
    this.genX = x0 + 680;
  }

  /** Pide invertir la gravedad de un jugador. Si está en el aire, guarda buffer o usa doble salto. */
  flip(id: number): boolean {
    const r = this.runners.find((u) => u.id === id);
    if (!r || !r.alive || this.finished) return false;
    return this.tryFlip(r, true);
  }

  private tryFlip(r: Runner, allowBuffer: boolean): boolean {
    if (r.grounded || r.coyote > 0) {
      r.dir = r.dir === 1 ? -1 : 1;
      r.grounded = false;
      r.coyote = 0;
      r.buffer = 0;
      r.vy = r.dir * 260;
      this.emit({ kind: 'flip', id: r.id, x: r.x, y: r.y, dir: r.dir, color: r.color });
      return true;
    }
    if (r.airFlips > 0) {
      r.airFlips--;
      r.dir = r.dir === 1 ? -1 : 1;
      r.vy = r.dir * 280;
      r.buffer = 0;
      this.emit({ kind: 'flip', id: r.id, x: r.x, y: r.y, dir: r.dir, color: r.color });
      return true;
    }
    if (allowBuffer) r.buffer = BUFFER_S;
    return false;
  }

  step(dt = TICK): void {
    this.events.length = 0;
    if (this.finished) return;

    const effDt = this.slowMo > 0 ? dt * 0.35 : dt;
    if (this.slowMo > 0) this.slowMo = Math.max(0, this.slowMo - dt);
    this.time += effDt;

    const speedRate = this.map === 'caos' ? 3.4 : 2.4;
    this.speed = Math.min(MAX_SPEED, BASE_SPEED + this.time * speedRate);

    // Mover plataformas oscilantes y actualizar pisos frágiles.
    for (let i = 0; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      if (p.kind === 'moving' && !p.broken) {
        p.y = p.baseY + Math.sin(this.time * p.freq + p.phase) * p.amp;
      }
      if (p.crumbleT >= 0 && !p.broken) {
        p.crumbleT += effDt;
        if (p.crumbleT >= 0.42) p.broken = true;
      }
    }

    // Referencia del puntero para mantener pelotón y mover cámara.
    let leadX = this.camX + 420;

    for (let i = 0; i < this.runners.length; i++) {
      const r = this.runners[i];
      if (!r.alive) continue;
      if (r.x > leadX) leadX = r.x;
    }

    for (let i = 0; i < this.runners.length; i++) {
      const r = this.runners[i];
      if (!r.alive) continue;
      if (r.bot) this.thinkBot(r, effDt);
      this.stepRunner(r, effDt, leadX);
    }

    // Actualizar cámara siguiendo suavemente al puntero.
    let newLead = this.camX + 420;
    let aliveCount = 0;
    for (let i = 0; i < this.runners.length; i++) {
      const r = this.runners[i];
      if (!r.alive) continue;
      aliveCount++;

      if (r.x > newLead) newLead = r.x;
    }
    // La pantalla nunca frena: el que se traba contra un frente queda atrás.
    const desiredCam = Math.max(this.camX, newLead - WORLD_W * 0.38);
    this.camX = Math.max(this.camX + this.speed * 0.8 * effDt, this.camX + (desiredCam - this.camX) * Math.min(1, effDt * 8.5));


    this.ensureAhead(this.camX + WORLD_W * 2.2);
    this.pruneBehind(this.camX - 360);

    if (aliveCount === 0) {
      this.finished = true;
      this.winnerId = this.ranking()[0]?.id ?? null;
      this.emit({ kind: 'roundEnd', winnerId: this.winnerId });
    }
  }

  private stepRunner(r: Runner, dt: number, leadX: number, camX = this.camX): boolean {
    const ghost = this.ghosting;
    if (r.turboT > 0) r.turboT = Math.max(0, r.turboT - dt);
    if (r.invulnT > 0) r.invulnT = Math.max(0, r.invulnT - dt);
    if (r.portalCd > 0) r.portalCd = Math.max(0, r.portalCd - dt);
    if (r.coyote > 0) r.coyote = Math.max(0, r.coyote - dt);
    if (r.buffer > 0) r.buffer = Math.max(0, r.buffer - dt);

    // Velocidad horizontal: base + leve ayuda si quedó un poco atrás, o turbo.
    const gapBehind = Math.max(0, leadX - r.x);
    const catchup = Math.min(55, gapBehind * 0.12);
    const targetVx = (this.speed + catchup) * (r.turboT > 0 ? 1.36 : 1);
    r.vx += (targetVx - r.vx) * Math.min(1, dt * 7);

    // Comprobar zonas (baja gravedad / láser inversor).
    let gravScale = 1;
    for (let i = 0; i < this.zones.length; i++) {
      const z = this.zones[i];
      if (r.x >= z.x && r.x <= z.x + z.w && r.y >= z.y && r.y <= z.y + z.h) {
        if (z.kind === 'lowg') gravScale = 0.56;
        else if (z.kind === 'flip' && r.flipZoneId !== z.id) {
          r.flipZoneId = z.id;
          r.dir = r.dir === 1 ? -1 : 1;
          r.grounded = false;
          r.vy = r.dir * 240;
          this.emit({ kind: 'flip', id: r.id, x: r.x, y: r.y, dir: r.dir, color: r.color });
        }
      }
    }

    const prevX = r.x;
    const prevY = r.y;
    const wasGrounded = r.grounded;
    r.grounded = false;

    // Avance horizontal y choque contra frentes de plataformas.
    r.x += r.vx * dt;
    if (r.turboT <= 0 && r.invulnT <= 0) {
      for (let i = 0; i < this.platforms.length; i++) {
        const p = this.platforms[i];
        if (p.broken) continue;
        if (r.y + RUNNER_R - 4 > p.y && r.y - RUNNER_R + 4 < p.y + p.h) {
          if (prevX + RUNNER_R <= p.x + 6 && r.x + RUNNER_R > p.x) {
            // Si le faltó poco para pisar, se trepa al borde en vez de quedar trabado.
            if (r.dir === 1 && r.y + RUNNER_R - p.y <= LEDGE) { r.y = p.y - RUNNER_R; r.vy = 0; continue; }
            if (r.dir === -1 && p.y + p.h - (r.y - RUNNER_R) <= LEDGE) { r.y = p.y + p.h + RUNNER_R; r.vy = 0; continue; }
            r.x = p.x - RUNNER_R;
            r.vx = Math.min(r.vx, 40);
          }
        }
      }
    }

    // Gravedad y avance vertical.
    r.vy += r.dir * GRAVITY * gravScale * dt;
    if (r.vy > MAX_VY) r.vy = MAX_VY;
    if (r.vy < -MAX_VY) r.vy = -MAX_VY;
    r.y += r.vy * dt;

    // Colisión vertical con plataformas.
    for (let i = 0; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      if (p.broken) continue;
      if (r.x + RUNNER_R - 3 <= p.x || r.x - RUNNER_R + 3 >= p.x + p.w) continue;

      if (r.dir === 1 && r.vy >= 0) {
        if (prevY + RUNNER_R <= p.y + 14 && r.y + RUNNER_R >= p.y) {
          r.y = p.y - RUNNER_R;
          r.vy = 0;
          r.grounded = true;
          r.coyote = COYOTE_S;
          if (!ghost && p.kind === 'crumble' && p.crumbleT < 0) p.crumbleT = 0;
          if (p.kind === 'boost') r.turboT = Math.max(r.turboT, 0.95);
          if (!wasGrounded) this.emit({ kind: 'land', id: r.id, x: r.x, y: p.y, dir: 1, color: r.color });
        }
      } else if (r.dir === -1 && r.vy <= 0) {
        const bot = p.y + p.h;
        if (prevY - RUNNER_R >= bot - 14 && r.y - RUNNER_R <= bot) {
          r.y = bot + RUNNER_R;
          r.vy = 0;
          r.grounded = true;
          r.coyote = COYOTE_S;
          if (!ghost && p.kind === 'crumble' && p.crumbleT < 0) p.crumbleT = 0;
          if (p.kind === 'boost') r.turboT = Math.max(r.turboT, 0.95);
          if (!wasGrounded) this.emit({ kind: 'land', id: r.id, x: r.x, y: bot, dir: -1, color: r.color });
        }
      }
    }

    // Ejecutar flip en buffer apenas aterriza.
    if (r.grounded && r.buffer > 0) {
      this.tryFlip(r, false);
    }

    // Portales.
    if (r.portalCd <= 0) {
      for (let i = 0; i < this.portals.length; i++) {
        const po = this.portals[i];
        const dx = r.x - po.x;
        const dy = r.y - po.y;
        if (dx * dx + dy * dy <= (po.r + RUNNER_R) * (po.r + RUNNER_R)) {
          r.x = po.toX;
          r.y = po.toY;
          r.vy = 0;
          r.portalCd = 0.6;
          this.emit({ kind: 'portal', id: r.id, x: po.x, y: po.y, toX: po.toX, toY: po.toY, color: r.color });
          break;
        }
      }
    }

    if (ghost) {
      // El fantasma solo quiere saber si esto termina mal: caer, quedar atrás o trabarse contra un frente.
      return r.y < -55 || r.y > WORLD_H + 55 || r.x < camX - 55 || r.vx < this.speed * 0.5;
    }

    // Chispas: un punto cada una.
    for (let i = 0; i < this.sparks.length; i++) {
      const sp = this.sparks[i];
      if (sp.taken) continue;
      const dx = r.x - sp.x;
      const dy = r.y - sp.y;
      if (dx * dx + dy * dy <= 34 * 34) {
        sp.taken = true;
        r.sparks++;
        this.emit({ kind: 'spark', id: r.id, x: sp.x, y: sp.y, color: r.color });
      }
    }

    // Recoger poderes (activación automática al tocarlos).
    for (let i = 0; i < this.pickups.length; i++) {
      const pk = this.pickups[i];
      if (pk.taken) continue;
      const dx = r.x - pk.x;
      const dy = r.y - pk.y;
      if (dx * dx + dy * dy <= (24 + RUNNER_R) * (24 + RUNNER_R)) {
        pk.taken = true;
        this.applyPower(r, pk.kind, pk.x, pk.y);
      }
    }

    // Estela (ring buffer fijo, cero allocs por frame).
    r.trailX[r.trailHead] = r.x;
    r.trailY[r.trailHead] = r.y;
    r.trailHead = (r.trailHead + 1) % r.trailX.length;
    if (r.trailCount < r.trailX.length) r.trailCount++;

    // La grilla es escalonada: todos parten al 0% y cruzan la misma meta al 100%.
    const fraction = Math.max(0, Math.min(1, (r.x - r.originX) / (this.finishX - r.originX)));
    r.meters = Math.max(r.meters, this.lengthMeters * fraction);
    this.meters = Math.max(this.meters, r.meters);
    if (fraction === 1) {
      r.arrived = true; r.alive = false; r.arrivedAt = this.time;
      this.arrivals++;
      this.emit({ kind: 'arrive', id: r.id, x: r.x, y: r.y, color: r.color, place: this.arrivals });
      return false;
    }

    // Caída fuera de pantalla o quedado atrás.
    const out = r.y < -55 || r.y > WORLD_H + 55 || r.x < this.camX - 55;
    if (out) {
      if (r.shield) {
        r.shield = false;
        r.invulnT = 1.1;
        this.rescueRunner(r, leadX);
        this.emit({ kind: 'shield', id: r.id, x: r.x, y: r.y, color: r.color });
      } else if (r.lives > 1) {
        // Una caída perdonada: vuelve atrás del pelotón, con un respiro sin choques.
        r.lives--;
        r.falls++;
        const fx = Math.max(this.camX + 20, r.x), fy = Math.max(30, Math.min(WORLD_H - 30, r.y));
        r.invulnT = 1.4;
        this.rescueRunner(r, this.camX + 340);
        this.emit({ kind: 'fall', id: r.id, x: fx, y: fy, color: r.color, lives: r.lives });
      } else {
        r.lives = 0;
        r.falls++;
        r.alive = false;
        this.emit({ kind: 'die', id: r.id, x: Math.max(this.camX + 20, r.x), y: Math.max(30, Math.min(WORLD_H - 30, r.y)), color: r.color });
      }
    }
    return false;
  }

  private rescueRunner(r: Runner, leadX: number): void {
    // Busca una plataforma segura cerca del puntero.
    const wantX = Math.max(this.camX + 240, leadX - 40);
    let best: Platform | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      if (p.broken || p.w < 80) continue;
      const cx = p.x + p.w * 0.5;
      const d = Math.abs(cx - wantX);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    if (best) {
      r.x = Math.max(best.x + 30, Math.min(best.x + best.w - 30, wantX));
      if (best.y > MID_Y) {
        r.dir = 1;
        r.y = best.y - RUNNER_R - 4;
      } else {
        r.dir = -1;
        r.y = best.y + best.h + RUNNER_R + 4;
      }
    } else {
      r.x = wantX;
      r.y = MID_Y;
    }
    r.vy = 0;
    r.vx = this.speed;
    r.buffer = 0;
    r.flipZoneId = 0;
  }

  private applyPower(r: Runner, kind: PowerKind, x: number, y: number): void {
    this.emit({ kind: 'power', id: r.id, name: r.name, power: kind, x, y, color: r.color });
    if (kind === 'escudo') {
      r.shield = true;
    } else if (kind === 'turbo') {
      r.turboT = 2.3;
    } else if (kind === 'doble') {
      r.airFlips = Math.min(3, r.airFlips + 2);
    } else if (kind === 'pulso') {
      for (let i = 0; i < this.runners.length; i++) {
        const other = this.runners[i];
        if (other.id === r.id || !other.alive || other.invulnT > 0) continue;
        other.dir = other.dir === 1 ? -1 : 1;
        other.grounded = false;
        other.vy = other.dir * 280;
        this.emit({ kind: 'flip', id: other.id, x: other.x, y: other.y, dir: other.dir, color: other.color });
      }
    } else if (kind === 'quiebre') {
      // Convierte en frágil la plataforma que el corredor pisa o dejó justo atrás.
      for (let i = 0; i < this.platforms.length; i++) {
        const p = this.platforms[i];
        if (p.broken) continue;
        if (p.x + p.w >= r.x - 220 && p.x <= r.x + 60) {
          p.kind = 'crumble';
          if (p.crumbleT < 0) p.crumbleT = 0.08;
        }
      }
    }
  }

  /**
   * El bot mira para adelante con un fantasma de sí mismo: si seguir así termina mal y cambiar
   * de lado ahora termina mejor, cambia. [botSkill] es qué tan seguido reacciona a tiempo.
   */
  private thinkBot(r: Runner, dt: number): void {
    r.botCd -= dt;
    if (r.botCd > 0) return;
    r.botCd = 0.05;
    if (!r.grounded && r.coyote <= 0 && r.airFlips === 0) return;
    // El reflejo propone, el fantasma decide: así lo que hace el bot es lo mismo que lo que imagina.
    const want = r.grounded && this.reflex(r);
    const stay = this.rollout(r, false);
    if (stay >= GHOST_STEPS && !want) return;
    const flip = this.rollout(r, true);
    if (want ? flip < stay : flip <= stay) return;
    if (this.rng() < r.botSkill) this.tryFlip(r, false);
    else r.botCd = 0.1 + this.rng() * 0.16;
  }

  private ghost: Runner | null = null;
  /** Cuántos pasos sobrevive el fantasma, cambiando de lado ya o no; después sigue con el reflejo simple. */
  private rollout(r: Runner, flipNow: boolean): number {
    const g = this.ghost || (this.ghost = { ...r, trailX: new Float32Array(1), trailY: new Float32Array(1) });
    g.x = r.x; g.y = r.y; g.vx = r.vx; g.vy = r.vy; g.dir = r.dir; g.grounded = r.grounded; g.coyote = r.coyote;
    g.buffer = 0; g.turboT = r.turboT; g.invulnT = r.invulnT; g.airFlips = r.airFlips; g.portalCd = r.portalCd; g.flipZoneId = r.flipZoneId;
    this.ghosting = true;
    if (flipNow) this.tryFlip(g, false);
    let n = 0;
    let cd = flipNow ? 0.2 : 0;
    for (; n < GHOST_STEPS; n++) {
      const ahead = this.speed * GHOST_DT * (n + 1);
      if (cd > 0) cd -= GHOST_DT;
      else if (g.grounded && this.reflex(g)) { this.tryFlip(g, false); cd = 0.2; }
      if (this.stepRunner(g, GHOST_DT, g.x, this.camX + ahead)) break;
    }
    this.ghosting = false;
    return n;
  }

  /** El reflejo simple: se acaba el piso o viene un frente, y del otro lado hay dónde caer. */
  private reflex(r: Runner): boolean {
    const probeX = r.x + 60 + r.vx * 0.1;
    const wallAhead = this.hasWallAhead(r.x, r.y, 30 + r.vx * 0.16);
    if (this.hasPlatformUnder(probeX, r.y, r.dir) && !wallAhead) return false;
    return wallAhead || this.hasPlatformUnder(probeX + r.vx * 0.3, r.y, r.dir === 1 ? -1 : 1);
  }

  private hasPlatformUnder(x: number, y: number, dir: 1 | -1): boolean {
    for (let i = 0; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      if (p.broken) continue;
      if (x < p.x - 10 || x > p.x + p.w + 10) continue;
      if (dir === 1 && p.y >= y - 10) return true;
      if (dir === -1 && p.y + p.h <= y + 10) return true;
    }
    return false;
  }

  private hasWallAhead(x: number, y: number, dist: number): boolean {
    for (let i = 0; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      if (p.broken) continue;
      if (p.x >= x && p.x <= x + dist && y + RUNNER_R - 4 > p.y && y - RUNNER_R + 4 < p.y + p.h) {
        return true;
      }
    }
    return false;
  }

  private pruneBehind(minX: number): void {
    if (this.platforms.length > 60) {
      this.platforms = this.platforms.filter((p) => !p.broken && p.x + p.w > minX);
    }
    if (this.zones.length > 20) {
      this.zones = this.zones.filter((z) => z.x + z.w > minX);
    }
    if (this.portals.length > 12) {
      this.portals = this.portals.filter((p) => p.toX > minX);
    }
    if (this.pickups.length > 24) {
      this.pickups = this.pickups.filter((p) => !p.taken && p.x > minX);
    }
  }

  percent(meters: number): number {
    return Math.max(0, Math.min(100, Math.floor(100 * meters / this.lengthMeters)));
  }

  ranking(): Runner[] {
    return this.runners.slice().sort((a, b) => b.meters - a.meters);
  }
}
