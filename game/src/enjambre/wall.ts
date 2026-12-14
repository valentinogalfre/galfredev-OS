/** La pared de Enjambre: corre la partida, la dibuja en 3D y atiende a los celulares de la sala. */
import './wall.css';
import { Sharpness, maxScale } from './quality';
import '../arcade-wall.css';
import './access.css';
import * as THREE from 'three';
import logoUrl from '../../../app/src/main/assets/remote/logo.svg';
import { connect } from '../net/link';
import { wallRenderer } from '../render/meter';
import { isLegacyDevice } from '../wall-resolution';
import { EnjambreSim, KINDS, REBOOT, REVIVE_RADIUS, rescuePercent, MAX_ENEMIES, MAX_FOE_SHOTS, MAX_GEMS, MAX_HAZARDS, MAX_MINES, MAX_SHOTS, VIEW_HH, VIEW_HW, type EnemyKind, type Player, type PlayerSeed, type SimEvent } from './sim';
import {
  BOSSES, DEFAULT_SETTINGS, DIFFICULTIES, GEM_TIERS, HEROES, INCIDENTS, MAX_PLAYERS, PLAYER_COLORS, RARITIES, SECTORS, SKILLS, cardText, gemTier,
  type Card, type Command, type Difficulty, type FromRoom, type HeroId, type Phase, type RosterEntry, type SeatState, type Settings, type Shared,
} from './protocol';
import { GH, GW, TILE, WALL, buildMap } from './map';
import { drive } from './bot';
import { UNIFORMS, softRing, flatMaterial, flatQuad, glowMaterial, glowTexture, hex, instanced, loadModels, modelMaterial } from './gfx';
import { buildStage, type Stage } from './stage';
import { buildFx } from './fx';
import { Sound } from './sound';
import { anotar, soltar } from '../historial/compartir';
import { tiempo, type Partida } from '../historial/registro';

const query = new URLSearchParams(location.search);
const hash = new URLSearchParams(location.hash.slice(1));
const secret = hash.get('s') ?? '';
const qrCode = hash.get('qr') ?? '';
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const el = (cls: string, html = ''): HTMLDivElement => {
  const d = document.createElement('div');
  d.className = cls;
  d.innerHTML = html;
  document.body.appendChild(d);
  return d;
};

function qrSvg(code: string): string {
  const [side, bits] = code.split('-');
  const n = Number(side);
  if (!n || !bits) return '';
  let path = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const nibble = parseInt(bits[i >> 2] || '0', 16);
      if (nibble & (8 >> (i & 3))) path += `M${x} ${y}h1v1h-1z`;
    }
  }
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${path}" fill="#111"/></svg>`;
}

// --- La escena ---
const canvas = document.getElementById('escena') as HTMLCanvasElement;
// Lo que este proyector aguantó la vez pasada: así no arranca cada partida a los tirones hasta volver a bajar.
const legacy = isLegacyDevice();
const SHARP = 'gd.enjambre.nitidez';
let proven = ((): number => { try { return Number(localStorage.getItem(SHARP)) || (legacy ? 0.85 : 1); } catch { return legacy ? 0.85 : 1; } })();
// El suavizado de bordes solo se puede elegir al arrancar, y en GPUs chicas cuadruplica el consumo del framebuffer.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: query.get('aa') === '1', precision: legacy ? 'mediump' : 'highp', powerPreference: 'high-performance' });
let scale = Number(query.get('px')) || Math.min(maxScale(innerWidth, innerHeight, devicePixelRatio || 1, legacy), proven);
renderer.setPixelRatio(scale);
renderer.setSize(innerWidth, innerHeight, false);
renderer.setClearColor(0x08080a);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 1, 140);
/** Desde dónde mira la cámara, respecto del centro del grupo. Se estira hasta que entra toda la zona de juego. */
const VIEW = new THREE.Vector3(0, 32, 14);
let camDist = 1;
const focus = new THREE.Vector3();

function fitCamera(): void {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const corner = new THREE.Vector3();
  camDist = 0.5;
  for (let i = 0; i < 40; i++) {
    camera.position.copy(VIEW).multiplyScalar(camDist);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    let fits = true;
    for (const [x, z] of [[-VIEW_HW, -VIEW_HH], [VIEW_HW, -VIEW_HH], [-VIEW_HW, VIEW_HH], [VIEW_HW, VIEW_HH]]) {
      corner.set(x, 1.6, z).project(camera);
      if (Math.abs(corner.x) > 0.97 || Math.abs(corner.y) > 0.94) fits = false;
    }
    if (fits) break;
    camDist += 0.05;
  }
}
let viewW = innerWidth;
let viewH = innerHeight;
fitCamera();
addEventListener('resize', () => {
  viewW = innerWidth;
  viewH = innerHeight;
  const limit = maxScale(viewW, viewH, devicePixelRatio || 1, legacy);
  quality = new Sharpness(limit);
  if (!query.has('px') && scale > limit) {
    scale = limit;
    renderer.setPixelRatio(scale);
  }
  renderer.setSize(viewW, viewH, false);
  fitCamera();
});

// --- Lo que va arriba de la escena ---
const xpBar = el('xp', '<i></i>').firstElementChild as HTMLElement;
const hud = el('hud');
const meta = el('meta');
const bossBar = el('boss hidden');
const team = el('equipo');
const mapBox = el('mapa', '<canvas width="176" height="112"></canvas>');
const mini = (mapBox.firstElementChild as HTMLCanvasElement).getContext('2d')!;
const notice = el('aviso hidden');
const arrow = el('flecha hidden');
const bsod = el('bsod hidden', '<b>:(</b> KERNEL PANIC &nbsp; / &nbsp; FASE 2 · Esquivá el barrido');
const fpsBox = el('fps');
const overlay = el('overlay');
const labels: HTMLDivElement[] = [];
const labelX = [0, 0, 0, 0, 0, 0, 0, 0], labelY = [0, 0, 0, 0, 0, 0, 0, 0];
const labelText = ['', '', '', '', '', '', '', ''];
const labelColor = ['', '', '', '', '', '', '', ''];
const labelShown = [true, true, true, true, true, true, true, true];
for (let i = 0; i < MAX_PLAYERS; i++) labels.push(el('etiqueta'));
const numbers: { d: HTMLDivElement; t: number; x: number; y: number; z: number; shown: boolean }[] = [];
for (let i = 0; i < 14; i++) numbers.push({ d: el('numero'), t: 0, x: 0, y: 0, z: 0, shown: true });
let numberHead = 0;

// --- La sala ---
const sound = new Sound();
let phase: Phase = 'lobby';
let difficulty: Difficulty = 'normal';
let leadId: number | null = null;
const settings: Settings = Object.assign({}, DEFAULT_SETTINGS);
try {
  const saved = JSON.parse(localStorage.getItem('gd.enjambre.ajustes') || '{}') as Partial<Settings>;
  if (typeof saved.vol === 'number') settings.vol = Math.max(0, Math.min(10, saved.vol | 0));
  if (typeof saved.shake === 'number') settings.shake = Math.max(0, Math.min(2, saved.shake | 0));
  if (typeof saved.nums === 'boolean') settings.nums = saved.nums;
  if (typeof saved.fps === 'boolean') settings.fps = saved.fps;
} catch { /* sin almacenamiento */ }
sound.setVolume(settings.vol / 10);
const veil = el('destello');
let card: Partida | null = null;
let best = Number(localStorage.getItem('gd.enjambre.best') || '0') || 0;
interface Slot { id: number; name: string; color: number; hero: HeroId }
const slots = new Map<number, Slot>();
let sim: EnjambreSim | null = null;
let stage: Stage | null = null;
/** El datacenter vacío que se ve detrás de la sala de espera. */
let backdrop: Stage | null = null;
let shake = 0;
let noticeT = 0;
let bsodT = 0;

const skillOf = (id: string) => SKILLS.find((s) => s.id === id);

function seatOf(p: Player): SeatState {
  return {
    id: p.id, name: p.name, color: p.color, hero: p.hero, hp: Math.ceil(p.hp), maxHp: p.maxHp, downed: p.downed, back: p.downed && sim ? Math.ceil(REBOOT[sim.difficulty] - p.downT) : 0, kills: p.kills,
    rescue: p.downed ? { percent: rescuePercent(p), active: p.receivingHelp } : undefined,
    dashReady: p.dashCd <= 0, dashWait: p.dashCd > 0 ? Math.ceil(p.dashCd * 10) : undefined,
    ult: Math.floor(p.ult * 100) / 100,
    skills: p.skills.map((s) => ({ id: s.id, lv: s.lv, evo: s.evo, pow: s.pow, contract: s.contract })), items: p.items.map((i) => ({ id: i.id, lv: i.lv, pts: i.pts })),
    cards: p.cards, picked: p.picked, rerolls: p.rerolls,
    stats: { dmg: Math.round(p.dmg * 100), rate: Math.round(100 / p.cdMul), area: Math.round(p.area * 100), speed: Math.round((p.speed / (HEROES.find((h) => h.id === p.hero) || HEROES[0]).speed) * 100), crit: Math.round(p.crit * 100), armor: Math.round(p.armor * 100) },
  };
}

function makeShared(): Shared {
  const seats: SeatState[] = [];
  if (sim) for (const p of sim.players) seats.push(seatOf(p));
  else {
    slots.forEach((s) => seats.push({
      id: s.id, name: s.name, color: s.color, hero: s.hero, hp: 100, maxHp: 100, downed: false, kills: 0, dashReady: true, ult: 0,
      skills: [], items: [], cards: [], picked: false, rerolls: 0, stats: { dmg: 100, rate: 100, area: 100, speed: 100, crit: 5, armor: 0 },
    }));
  }
  return {
    phase, difficulty, lead: leadId, sector: sim ? sim.sector : 0, level: sim ? sim.level : 1, time: sim ? Math.floor(sim.time) : 0,
    pickTime: sim ? Math.ceil(sim.pickTime) : 0, pickWhy: (sim && sim.pick) || 'nivel', secrets: sim ? sim.secrets : 0, seats, best, settings, card,
    boss: sim ? BOSSES[sim.bossKinds[sim.sector]].name : '', incident: sim && sim.incident >= 0 ? INCIDENTS[sim.incident].name : '',
  };
}

let lastBroadcast = 0;
function broadcast(force = false): void {
  const now = performance.now();
  if (!force && now - lastBroadcast < 140) return;
  lastBroadcast = now;
  link.send({ t: 'all', d: makeShared() });
}

const link = connect<FromRoom>(
  () => ({ t: 'host', secret }),
  (msg) => {
    if (msg.t === 'roster') {
      const roster = msg.players as RosterEntry[];
      const seen = new Set<number>();
      let firstOn: number | null = null;
      for (const e of roster) {
        seen.add(e.id);
        if (e.on && firstOn === null) firstOn = e.id;
      }
      if (sim) for (const p of sim.players) {
        if (p.id >= 0 && !roster.some(e => e.id === p.id && e.on)) sim.releaseInput(p.id);
      }
      for (const id of Array.from(slots.keys())) if (!seen.has(id)) slots.delete(id);
      // La sala guarda a los que se fueron por si vuelven: en la espera, un lugar ocupado por alguien
      // desconectado se le da al que está esperando con el celular en la mano.
      for (const e of roster) {
        if (slots.has(e.id)) continue;
        if (slots.size >= MAX_PLAYERS && e.on && phase === 'lobby') {
          const gone = roster.find((o) => !o.on && slots.has(o.id));
          if (gone) slots.delete(gone.id);
        }
        if (slots.size >= MAX_PLAYERS || (!e.on && phase === 'lobby')) continue;
        const used = Array.from(slots.values());
        let n = 0;
        while (used.some((u) => u.color === PLAYER_COLORS[n % PLAYER_COLORS.length]) && n < MAX_PLAYERS) n++;
        slots.set(e.id, { id: e.id, name: e.name || `Jugador ${e.id}`, color: PLAYER_COLORS[n % PLAYER_COLORS.length], hero: HEROES[n % HEROES.length].id });
      }
      const lead = roster.find((e) => e.id === leadId);
      if (!lead || !lead.on || !slots.has(lead.id)) {
        const next = roster.find((e) => e.on && slots.has(e.id));
        leadId = next ? next.id : firstOn;
      }
      renderOverlay();
      broadcast(true);
    } else if (msg.t === 'in') {
      if (sim && phase === 'play') sim.setInput(msg.id, msg.x, msg.y, !!msg.n, !!msg.k);
    } else if (msg.t === 'cmd') {
      handleCommand(msg.id, msg.d);
    }
  },
  () => undefined,
);

function handleCommand(id: number, cmd: Command): void {
  const isLead = id === leadId || leadId === null;
  const slot = slots.get(id);
  if (cmd.a === 'name' && slot) slot.name = String(cmd.name || '').trim().slice(0, 14) || slot.name;
  else if (cmd.a === 'hero' && slot && phase === 'lobby') {
    if (HEROES.some((h) => h.id === cmd.hero)) slot.hero = cmd.hero;
  } else if (cmd.a === 'difficulty' && isLead && phase === 'lobby') {
    if (DIFFICULTIES.some((d) => d.id === cmd.difficulty)) difficulty = cmd.difficulty;
  } else if (cmd.a === 'pick' && sim && phase === 'pick') {
    const seat = sim.byId(id);
    const card = seat ? seat.cards[cmd.i | 0] : undefined;
    if (sim.choose(id, cmd.i | 0)) sound.pick(card ? card.rarity : 0);
    syncPhase();
  } else if (cmd.a === 'reroll' && sim && phase === 'pick') sim.reroll(id);
  else if (cmd.a === 'set' && isLead) {
    const v = Number(cmd.v) | 0;
    if (cmd.k === 'vol') { settings.vol = Math.max(0, Math.min(10, v)); sound.setVolume(settings.vol / 10); sound.pick(0); }
    else if (cmd.k === 'shake') settings.shake = Math.max(0, Math.min(2, v));
    else if (cmd.k === 'nums') settings.nums = v > 0;
    else if (cmd.k === 'fps') settings.fps = v > 0;
    try { localStorage.setItem('gd.enjambre.ajustes', JSON.stringify(settings)); } catch { /* sin almacenamiento */ }
    broadcast(true);
  }
  else if ((cmd.a === 'start' && isLead && phase === 'lobby') || (cmd.a === 'again' && isLead && (phase === 'over' || phase === 'won'))) {
    startMatch();
    return;
  } else if (cmd.a === 'lobby' && isLead) {
    goLobby();
    return;
  } else if (cmd.a === 'exit' && isLead) {
    const host = (window as unknown as { CarreraHost?: { exit?: () => void } }).CarreraHost;
    if (host && host.exit) host.exit();
    return;
  }
  renderOverlay();
  broadcast(true);
}

// --- Los modelos, una vez cargados ---
type Kit = Awaited<ReturnType<typeof loadModels>>;
let kit: Kit | null = null;
const enemyMesh = {} as Record<EnemyKind, THREE.InstancedMesh>;
const WOBBLE: Record<EnemyKind, number> = { bug: 12, acaro: 18, glitch: 5, gusano: 6, troyano: 10, dorado: 16, null: 3, leak: 2.5, nodo: 0, kernel: 1.5, daemon: 3, overflow: 8, loop: 1.5, gc: 2, ransom: 0 };
const CAP: Record<EnemyKind, number> = { bug: MAX_ENEMIES, acaro: MAX_ENEMIES, glitch: 80, gusano: 60, troyano: 80, dorado: 4, null: 2, leak: 16, nodo: 6, kernel: 2, daemon: 8, overflow: 60, loop: 2, gc: 2, ransom: 2 };
const rgbOf = (hexa: string): number[] => { const c = new THREE.Color(hexa); return [c.r, c.g, c.b]; };
const GEM_RGB = GEM_TIERS.map((g) => rgbOf(g.color));
const GEM_HEX = GEM_TIERS.map((g) => new THREE.Color(g.color).getHex());
const GEM_SIZE = [0.7, 0.95, 1.25, 1.6];
const HEAL_RGB = [1, 0.3, 0.38];
const world = new THREE.Group();
scene.add(world);
const fx = buildFx(legacy);
scene.add(fx.group);
const glowGeo = new THREE.OctahedronGeometry(0.5, 0);
const MAX_SPARKS = 64;
const shots = instanced(flatQuad(), flatMaterial('bolt'), MAX_SHOTS * 2 + MAX_SPARKS);
const foeShots = instanced(flatQuad(), flatMaterial('orb'), MAX_FOE_SHOTS);
const hazards = instanced(flatQuad(), flatMaterial('zone'), MAX_HAZARDS);
// Las amenazas se leen por encima de las estelas aliadas.
shots.renderOrder = 2;
foeShots.renderOrder = 3;
const gems = instanced(glowGeo, glowMaterial(false), MAX_GEMS);
const orbs = instanced(new THREE.IcosahedronGeometry(0.34, 0), glowMaterial(), 64);
const mines = instanced(new THREE.BoxGeometry(0.8, 0.5, 0.5), glowMaterial(false), MAX_MINES);
const shadowGeo = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
const shadows = new THREE.InstancedMesh(shadowGeo, new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.4, depthWrite: false }), MAX_ENEMIES + 8);
shadows.frustumCulled = false;
const shields = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.4, 1), new THREE.MeshBasicMaterial({ color: 0xff3df0, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }), 6);
shields.frustumCulled = false;
let drones: THREE.InstancedMesh | null = null;
scene.add(shadows, hazards, shots, foeShots, gems, orbs, mines, shields);

interface HeroRig { root: THREE.Group; body: THREE.Mesh; armL: THREE.Mesh; armR: THREE.Mesh; legL: THREE.Mesh; legR: THREE.Mesh; ring: THREE.Mesh; aura: THREE.Mesh; mat: THREE.ShaderMaterial; walk: number; angle: number; kick: number }
const rigs: HeroRig[] = [];
/** Los modelos se dibujan más grandes que su tamaño real en la partida: desde el sillón tienen que leerse. */
const LOOK = 1.45;
const RING_RADIUS = 1.02;
const ringGeo = softRing(0.8, RING_RADIUS, true);
const restingRing = softRing(0.8, RING_RADIUS);
const auraGeo = softRing(0.93, 1);
let duck: THREE.Mesh | null = null;

function buildRig(p: Player): HeroRig {
  const mat = modelMaterial(0, p.color);
  const root = new THREE.Group();
  const part = (name: string) => {
    const key = `hero_${p.hero}_${name}`;
    const m = new THREE.Mesh(kit!.geo[key], mat);
    m.position.copy(kit!.pivot[key]);
    root.add(m);
    return m;
  };
  const ring = new THREE.Mesh(ringGeo.geometry, new THREE.MeshBasicMaterial({ alphaMap: ringGeo.alphaMap, color: p.color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.position.y = 0.06;
  const aura = new THREE.Mesh(auraGeo.geometry, new THREE.MeshBasicMaterial({ alphaMap: auraGeo.alphaMap, color: 0xf48120, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  aura.position.y = 0.1;
  aura.visible = false;
  const holder = new THREE.Group();
  root.scale.setScalar(LOOK);
  holder.add(root, ring, aura);
  world.add(holder);
  return { root: holder, body: part('body'), armL: part('armL'), armR: part('armR'), legL: part('legL'), legR: part('legR'), ring, aura, mat, walk: 0, angle: 0, kick: 0 };
}

function clearMatch(): void {
  for (const r of rigs) world.remove(r.root);
  rigs.length = 0;
  if (stage) world.remove(stage.group);
  stage = null;
  if (backdrop) world.remove(backdrop.group);
  backdrop = null;
  if (duck) duck.visible = false;
  explored.fill(0);
  miniImg.data.fill(0);
  miniBackCtx.clearRect(0, 0, GW * 2, GH * 2);
  lastHudHtml = '';
  lastMetaHtml = '';
  lastBossHtml = '';
  bossBar.classList.add('hidden');
  arrow.classList.add('hidden');
}

function startMatch(): void {
  if (!kit) return;
  const seeds: PlayerSeed[] = [];
  slots.forEach((s) => seeds.push({ id: s.id, name: s.name, color: s.color, hero: s.hero }));
  if (seeds.length === 0) {
    // Demo en la compu: ?n=4 arma una mesa llena para mirar el HUD.
    const n = Math.max(1, Math.min(4, Number(query.get('n')) || 1));
    for (let i = 0; i < n; i++) seeds.push({ id: -1 - i, name: i ? 'Demo ' + (i + 1) : 'Demo', color: PLAYER_COLORS[i], hero: i ? HEROES[i].id : (query.get('heroe') as HeroId) || 'dev' });
  }
  card = null;
  soltar();
  clearMatch();
  sim = new EnjambreSim(difficulty, seeds, Date.now());
  stage = buildStage(sim.map, kit.geo, true);
  world.add(stage.group);
  for (const p of sim.players) rigs.push(buildRig(p));
  focus.set(sim.cx, 0, sim.cy);
  // Para probar en la compu: con ?demo la partida queda a mano en la consola.
  if (query.has('demo')) (window as unknown as { enjambre: EnjambreSim }).enjambre = sim;
  phase = 'play';
  renderOverlay();
  broadcast(true);
}

function goLobby(): void {
  phase = 'lobby';
  clearMatch();
  card = null;
  soltar();
  sim = null;
  if (kit) {
    backdrop = buildStage(buildMap(), kit.geo);
    world.add(backdrop.group);
  }
  renderOverlay();
  broadcast(true);
}

/** La fase que ven los celulares sale de la partida: jugando, eligiendo cartas, o terminada. */
function syncPhase(): void {
  if (!sim) return;
  const next: Phase = sim.won ? 'won' : sim.over ? 'over' : sim.pick ? 'pick' : 'play';
  if (next === phase) return;
  phase = next;
  if (next === 'won' || next === 'over') {
    const score = sim.sector * 1000 + (sim.won ? 5000 : 0) + sim.level * 10;
    const orden = sim.players.slice().sort((x, y) => y.kills - x.kills);
    const nombre = DIFFICULTIES.find((d) => d.id === sim!.difficulty)?.name ?? '';
    card = anotar({
      cuando: Date.now(), juego: 'enjambre', coop: true, gano: sim.won,
      titulo: sim.won ? 'Sistema estable' : 'Se cayó producción',
      detalle: `${nombre} · ${sim.won ? 'datacenter recuperado' : `cayeron en ${SECTORS[sim.sector].name}`}`,
      filas: orden.map((p) => ({ nombre: p.name, color: hex(p.color), puesto: 1, valor: `${p.kills} bajas`, bot: p.id < 0 })),
      datos: [['Sector', `${Math.min(SECTORS.length, sim.sector + 1)} de ${SECTORS.length}`], ['Tiempo', tiempo(sim.time)], ['Nivel', String(sim.level)], ['Secretos', String(sim.secrets)]],
      marca: { etiqueta: `Puntaje · ${nombre}`, valor: score, texto: `${score} pts` },
    });
    if (score > best) {
      best = score;
      try { localStorage.setItem('gd.enjambre.best', String(best)); } catch { /* sin almacenamiento */ }
    }
  }
  renderOverlay();
  broadcast(true);
}

// --- Teclado: para probar en la compu sin celular ---
const keys: Record<string, boolean> = {};
addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === 'Enter' && phase !== 'play' && phase !== 'pick') startMatch();
  if (sim && phase === 'pick' && '123'.indexOf(e.key) >= 0) {
    for (const p of sim.players) if (!p.picked) { sim.choose(p.id, Number(e.key) - 1); break; }
    sound.pick();
    syncPhase();
    renderOverlay();
  }
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

// --- Carteles ---
function cardHtml(c: Card): string {
  const t = cardText(c);
  if (!t) return '';
  const rar = RARITIES[c.rarity] || RARITIES[0];
  return `<div class="carta r${c.rarity}" style="--c:${t.color};--r:${rar.color}"><small><b>${t.from}</b> · <i>${c.kind === 'evo' ? 'EVOLUCIÓN' : rar.name}</i></small>${t.title}</div>`;
}

function renderOverlay(): void {
  const playing = phase === 'play';
  document.body.classList.toggle('en-partida', playing);
  overlay.classList.toggle('hidden', playing);
  for (const node of [hud, meta, team, mapBox]) node.style.display = phase === 'lobby' ? 'none' : '';
  if (playing) return;
  const brand = (text: string) => `<div class="brand" style="justify-content:center"><img src="${logoUrl}" alt=""><span>${text}</span></div>`;
  if (phase === 'lobby') {
    const seats = slots.size === 0
      ? '<div class="seat" style="opacity:.6">Esperando hasta 4 celulares…</div>'
      : Array.from(slots.values()).map((s) => `<div class="seat"><span class="dot" style="background:${hex(s.color)}"></span>${esc(s.name)} · ${HEROES.find((h) => h.id === s.hero)!.name}${s.id === leadId ? ' ★' : ''}</div>`).join('');
    const names: string[] = [];
    for (const s of SKILLS) if (names.indexOf(s.sponsor) < 0) names.push(s.sponsor);
    overlay.innerHTML = `
      <section class="access">
        <div class="brand"><img src="${logoUrl}" alt="galfredev"><span>Data Center 2.0 &nbsp; / &nbsp; Modo cooperativo</span></div>
        <h1>Enjambre</h1>
        <div class="sub">Los bichos tomaron el centro de datos. Abran paso entre los servidores y derroten a los cuatro jefes.</div>
        <div class="join-panel">
          <div class="code">${qrSvg(qrCode)}</div>
          <div class="join-info">
            <div class="status">Equipo &nbsp; ${slots.size} / 4</div>
            <h2>Escaneá para entrar</h2>
            <div>${kit ? 'El líder (★) inicia desde su celular.' : 'Cargando modelos…'}</div>
            <div class="roster">${seats}</div>
            <div class="chips">${DIFFICULTIES.map((d) => `<div class="chip ${d.id === difficulty ? 'on' : ''}">${d.name}</div>`).join('')}</div>
          </div>
        </div>
        <div class="sponsors-strip"><b>MEJORAS POR</b>${names.join(' · ')}</div>
      </section>`;
  } else if (phase === 'pick' && sim) {
    const why = sim.pick === 'cofre' ? 'Cofre escondido: épicas o mejores' : sim.pick === 'token' ? 'Cayó el jefe: evolucionen una habilidad' : `Nivel ${sim.level}`;
    overlay.innerHTML = `
      <div class="card podium" style="width:900px">
        ${brand(why)}
        <h1>Elijan su mejora</h1>
        <div class="sub">En el celular. Sigue en <span id="cuenta">${Math.ceil(sim.pickTime)}</span> s</div>
        <div class="podium-list">${sim.players.map((p) => `
          <div class="podium-row pick"><div class="podium-left"><span class="dot" style="background:${hex(p.color)}"></span>${esc(p.name)}${p.picked ? ' · Listo ✓' : ''}</div>
          ${p.picked ? '' : `<div class="cartas">${p.cards.map(cardHtml).join('')}</div>`}</div>`).join('')}</div>
      </div>`;
  } else if (sim) {
    const mm = Math.floor(sim.time / 60);
    const ss = String(Math.floor(sim.time % 60)).padStart(2, '0');
    overlay.innerHTML = `
      <div class="card podium">
        ${brand(phase === 'won' ? 'Datacenter recuperado' : `Cayeron en ${SECTORS[sim.sector].name}`)}
        <h1>${phase === 'won' ? 'Sistema estable' : 'Se cayó producción'}</h1>
        <div class="sub">${mm}:${ss} · nivel ${sim.level} · ${sim.secrets} secretos encontrados</div>
        <div class="podium-list">${sim.players.slice().sort((a, b) => b.kills - a.kills).map((p, i) => `
          <div class="podium-row ${i === 0 ? 'first' : ''}"><div class="podium-left"><span class="dot" style="background:${hex(p.color)}"></span>${esc(p.name)}</div><div>${p.kills} bajas</div></div>`).join('')}</div>
        <div class="hint-bar">El líder puede jugar de nuevo o volver a la sala desde su celular.</div>
      </div>`;
  }
}

function say(title: string, sub: string, rescue = false): void {
  notice.classList.toggle('rescue-hint', rescue);
  notice.innerHTML = `<b>${esc(title)}</b><span>${esc(sub)}</span>`;
  notice.classList.remove('hidden');
  noticeT = sub.length > 40 ? 4.5 : 3;
}

// --- Las fichas del equipo: nodos fijos, así las barras se animan en vez de saltar ---
interface Ficha { root: HTMLDivElement; kills: HTMLElement; hpNum: HTMLElement; hp: HTMLElement; ghost: HTMLElement; ult: HTMLElement; stats: HTMLElement; skills: HTMLElement; key: string; lastHp: number; owner: number }
const fichas: Ficha[] = [];
function renderTeam(): void {
  if (!sim) return;
  const reboot = REBOOT[sim.difficulty];
  while (fichas.length > sim.players.length) team.removeChild(fichas.pop()!.root);
  // De a dos o más las fichas pasan a tira compacta para dejar libre la arena.
  const compact = sim.players.length >= 2;
  team.classList.toggle('compacto', compact);
  sim.players.forEach((p, i) => {
    let f = fichas[i];
    if (!f || f.owner !== p.id) {
      const root = document.createElement('div');
      root.className = 'ficha';
      root.innerHTML = '<div class="nombre"><span></span><small></small></div><div class="vida"><u></u><i></i><b></b></div><div class="ulti"><i></i></div><div class="stats"></div><div class="skills"></div>';
      if (f) team.replaceChild(root, f.root); else team.appendChild(root);
      const hero = HEROES.find((h) => h.id === p.hero) || HEROES[0];
      (root.querySelector('.nombre span') as HTMLElement).innerHTML = `${esc(p.name)}<em>${hero.name}</em>`;
      root.style.setProperty('--c', hex(p.color));
      f = fichas[i] = {
        root, kills: root.querySelector('.nombre small') as HTMLElement, hpNum: root.querySelector('.vida b') as HTMLElement, hp: root.querySelector('.vida i') as HTMLElement,
        ghost: root.querySelector('.vida u') as HTMLElement, ult: root.querySelector('.ulti i') as HTMLElement, stats: root.querySelector('.stats') as HTMLElement,
        skills: root.querySelector('.skills') as HTMLElement, key: '', lastHp: p.hp, owner: p.id,
      };
    }
    const pct = p.downed ? rescuePercent(p) : Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
    f.hp.style.width = `${pct}%`;
    f.ghost.style.width = `${pct}%`;
    f.hpNum.textContent = p.downed ? `RESCATE ${pct}%` : (compact ? `${Math.ceil(p.hp)}/${p.maxHp}` : `${Math.ceil(p.hp)} / ${p.maxHp}`);
    f.kills.textContent = p.downed ? `${Math.ceil(reboot - p.downT)} s` : compact ? `${p.kills}` : `${p.kills} bajas`;
    f.ult.style.width = `${Math.round(p.ult * 100)}%`;
    if (p.hp < f.lastHp - 0.5) {
      f.root.classList.remove('golpe');
      requestAnimationFrame(() => f.root.classList.add('golpe'));
    }
    f.lastHp = p.hp;
    f.root.classList.toggle('caido', p.downed);
    f.root.classList.toggle('rescate', p.receivingHelp);
    f.root.classList.toggle('poca', !p.downed && pct < 30);
    f.root.classList.toggle('lista', p.ult >= 1 && !p.downed);
    // Lo que cambia poco se vuelve a armar solo cuando cambia: así la ficha nueva puede entrar animada.
    const key = p.skills.map((k) => `${k.id}${k.lv}${k.evo ? 'e' : ''}${k.contract ? 'c' : ''}`).join(',') + `|${p.items.length}|${p.dmg.toFixed(2)}${p.cdMul.toFixed(2)}${p.crit.toFixed(2)}${p.armor.toFixed(2)}`;
    if (key !== f.key) {
      const old = f.key.split('|')[0].split(',');
      f.key = key;
      f.stats.innerHTML = `<span>DAÑO <b>${Math.round(p.dmg * 100)}%</b></span><span>RITMO <b>${Math.round(100 / p.cdMul)}%</b></span><span>CRÍT <b>${Math.round(p.crit * 100)}%</b></span><span>ARM <b>${Math.round(p.armor * 100)}%</b></span>`;
      f.skills.innerHTML = p.skills.map((k) => {
        const sk = skillOf(k.id)!;
        const tag = `${k.id}${k.lv}${k.evo ? 'e' : ''}${k.contract ? 'c' : ''}`;
        return `<div class="sk ${k.evo ? 'evo' : ''} ${k.contract ? 'contrato' : ''} ${old.indexOf(tag) < 0 ? 'nueva' : ''}" style="--k:${sk.color}"><b>${sk.sponsor.slice(0, 2)}</b>${k.lv}</div>`;
      }).join('') + (p.items.length ? `<div class="sk obj">+${p.items.length}</div>` : '');
    }
  });
}

let hudT = 0;
let lastHudHtml = '';
let lastMetaHtml = '';
let lastBossHtml = '';
function renderHud(): void {
  if (!sim) return;
  const s = SECTORS[sim.sector];
  const mm = Math.floor(sim.time / 60);
  const ss = String(Math.floor(sim.time % 60)).padStart(2, '0');
  const hudHtml = `<div class="pill"><b>${s.tag}</b>${s.name}<small>${mm}:${ss}</small></div><div class="pill">NIVEL ${sim.level}<small>${sim.secrets} SECRETOS</small></div>`;
  if (hudHtml !== lastHudHtml) { lastHudHtml = hudHtml; hud.innerHTML = hudHtml; }
  xpBar.style.width = `${Math.min(100, (sim.xp / sim.xpNeed()) * 100)}%`;
  const metaHtml = sim.bossUp ? '' : `Señal de ${BOSSES[sim.bossKinds[sim.sector]].name}<div><i style="width:${Math.round(sim.progress() * 100)}%"></i></div>`;
  if (metaHtml !== lastMetaHtml) { lastMetaHtml = metaHtml; meta.innerHTML = metaHtml; }
  let hp = 0;
  let max = 0;
  for (const e of sim.enemies) if (e.alive && e.boss) { hp += e.hp; max += e.maxHp; }
  bossBar.classList.toggle('hidden', !sim.bossUp);
  notice.classList.toggle('boss-hint', sim.bossUp);
  if (sim.bossUp) {
    bossMax = Math.max(bossMax, max);
    const percent = Math.max(0, Math.min(100, Math.ceil(hp * 100 / Math.max(1, bossMax))));
    const bHtml = `<span>${BOSSES[sim.bossKinds[sim.sector]].name} · ${percent}%</span><div><i style="width:${percent}%"></i></div>`;
    if (bHtml !== lastBossHtml) { lastBossHtml = bHtml; bossBar.innerHTML = bHtml; }
  } else {
    bossMax = 0;
    lastBossHtml = '';
  }
  renderTeam();
  drawMini();
}
let bossMax = 0;

// --- Minimapa: se va destapando con lo que el grupo recorre ---
const explored = new Uint8Array(GW * GH);
const miniBack = document.createElement('canvas');
miniBack.width = GW * 2;
miniBack.height = GH * 2;
const miniBackCtx = miniBack.getContext('2d')!;
const miniImg = miniBackCtx.createImageData(GW * 2, GH * 2);
function drawMini(): void {
  if (!sim) return;
  const tx = Math.floor(sim.cx / TILE);
  const ty = Math.floor(sim.cy / TILE);
  let dirty = false;
  const data = miniImg.data;
  const tiles = sim.map.tiles;
  const y0 = Math.max(0, ty - 6), y1 = Math.min(GH - 1, ty + 6);
  const x0 = Math.max(0, tx - 10), x1 = Math.min(GW - 1, tx + 10);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const idx = y * GW + x;
      if (explored[idx]) continue;
      explored[idx] = 1;
      dirty = true;
      const t = tiles[idx];
      const r = t === WALL ? 70 : t === 0 || t === 4 ? 30 : 228;
      const g = t === WALL ? 70 : t === 0 || t === 4 ? 30 : 163;
      const b = t === WALL ? 80 : t === 0 || t === 4 ? 36 : 43;
      for (let k = 0; k < 4; k++) {
        const o = ((y * 2 + (k >> 1)) * GW * 2 + x * 2 + (k & 1)) * 4;
        data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = 255;
      }
    }
  }
  if (dirty) miniBackCtx.putImageData(miniImg, 0, 0);
  mini.clearRect(0, 0, GW * 2, GH * 2);
  mini.drawImage(miniBack, 0, 0);
  const dot = (x: number, y: number, color: string, r: number) => {
    mini.fillStyle = color;
    mini.fillRect(Math.round(x) - r, Math.round(y) - r, r * 2 + 1, r * 2 + 1);
  };
  sim.map.pois.forEach((p) => { if (!p.used && explored[Math.floor(p.y / TILE) * GW + Math.floor(p.x / TILE)]) dot(p.x, p.y, '#f4c430', 1); });
  const goal = target();
  if (goal) dot(goal.x, goal.y, '#ff4438', 2);
  for (const p of sim.players) if (!p.downed) dot(p.x, p.y, hex(p.color), 1);
  for (const p of sim.players) if (p.downed) {
    const x = Math.round(p.x), y = Math.round(p.y);
    dot(x, y, '#07131e', 4);
    mini.fillStyle = p.receivingHelp ? '#53f3ff' : '#ff7666';
    mini.fillRect(x - 3, y - 1, 7, 3);
    mini.fillRect(x - 1, y - 3, 3, 7);
  }
}

/** Adónde conviene ir: el jefe despierto, o la compuerta abierta si el grupo todavía no la cruzó. */
function target(): { x: number; y: number } | null {
  if (!sim || !stage) return null;
  const goal = sim.goal();
  if (goal) return goal;
  if (sim.sector > 0 && sim.here() !== sim.sector && sim.here() === sim.sector - 1) return stage.gates[sim.sector - 1];
  return null;
}

// --- Lo que pasa en la partida, a la vista ---
const SKILL_COLOR = [0xd97757, 0xd97757, 0x3ecf8e, 0xe4a32b, 0x6cc4f0, 0x38e8ff, 0xf48120, 0x2496ed, 0xc9c4ba, 0xea4b71, 0xa371f7, 0x635bff, 0xf4c430];
const DIE_COLOR: Record<string, number> = { bug: 0x38e8ff, acaro: 0xff3df0, glitch: 0xff3df0, gusano: 0xe4a32b, troyano: 0xff4438, dorado: 0xf4c430, null: 0xff4438, leak: 0x3ecf8e, nodo: 0xff3df0, kernel: 0xff4438, daemon: 0xff3df0, overflow: 0xff4438, loop: 0x38e8ff, gc: 0x4fd97a, ransom: 0xff4438 };

function popNumber(x: number, z: number, text: string, crit: boolean): void {
  if (!settings.nums) return;
  const n = numbers[numberHead];
  numberHead = (numberHead + 1) % numbers.length;
  n.d.textContent = text;
  n.d.className = crit ? 'numero crit' : 'numero';
  n.d.style.color = '';
  n.t = 0.7;
  n.x = x; n.y = 1.6; n.z = z;
}

/** El nombre de la mejora que acaba de agarrar alguien, subiendo desde su cabeza. */
let labelAt = 0, labelRow = 0;
function popLabel(x: number, z: number, text: string, color: string): void {
  const n = numbers[numberHead];
  numberHead = (numberHead + 1) % numbers.length;
  n.d.textContent = `+ ${text}`;
  n.d.className = 'numero mejora';
  n.d.style.color = color;
  n.t = 1.6;
  // Varias mejoras a la vez (todos eligen juntos) salen escalonadas, no una encima de otra.
  if (clock - labelAt > 0.6) labelRow = 0;
  labelAt = clock;
  n.x = x; n.y = 2.8 + labelRow++ * 1.5; n.z = z;
}

/** Un destello blanco de pantalla completa, para los cambios de fase. */
function flash(): void {
  if (settings.shake === 0) return;
  veil.classList.remove('on');
  void veil.offsetWidth;
  veil.classList.add('on');
}

function onEvent(e: SimEvent): void {
  const x = e.x || 0;
  const z = e.y || 0;
  switch (e.t) {
    case 'say': say(e.s || '', e.k || ''); if (/^(MINIJEFE|SECTOR 0[2-4]|PICO)/.test(e.s || '')) sound.alarm(); break;
    case 'die': {
      const big = (e.r || 0.5) > 1;
      fx.burst(x, 0.5, z, big ? 40 : e.c ? 18 : 7, DIE_COLOR[e.k || 'bug'], big ? 14 : 7, big ? 1.1 : 0.55);
      if (big || e.c) { fx.ring(x, z, (e.r || 1) * 3, DIE_COLOR[e.k || 'bug'], 0.5); shake = Math.max(shake, big ? 0.6 : 0.25); sound.boom(); } else sound.die();
      break;
    }
    case 'hit': popNumber(x, z, String(e.d), !!e.c); if (e.c) { fx.burst(x, 1, z, 8, 0xffe08a, 9, 0.45); sound.crit(); } break;
    case 'fire': {
      // El fogonazo sale de la boca del arma, apuntando hacia donde va el tiro.
      const k = e.c || 0;
      const sp = Math.hypot(e.x2 || 0, e.y2 || 0) || 1;
      const ux = (e.x2 || 0) / sp, uz = (e.y2 || 0) / sp;
      spark(7, x + ux * 0.9, z + uz * 0.9, Math.atan2(ux, uz), SHOT_SIZE[k] * (k === 2 ? 1.5 : 2.3), k, 0.085);
      fx.burst(x + ux * 0.9, 0.9, z + uz * 0.9, 2, SHOT_HEX[k], 5, 0.3, 0.2);
      sound.fire(k);
      if (sim) for (let i = 0; i < sim.players.length; i++) if (sim.players[i].id === e.id && rigs[i]) rigs[i].kick = 1;
      break;
    }
    case 'imp': {
      const k = e.c || 0;
      spark(8, x, z, Math.random() * 6.28, SHOT_SIZE[k] * (k === 1 || k === 5 ? 4.2 : 2.6), k, k === 1 || k === 5 ? 0.3 : 0.2);
      fx.burst(x, 0.9, z, k === 1 || k === 5 ? 9 : 4, SHOT_HEX[k], 8, 0.4, 0.4);
      sound.impact();
      break;
    }
    case 'gem': {
      if (e.c) { fx.burst(x, 0.6, z, 10, 0xff5068, 5, 0.5); sound.heal(); break; }
      const tier = e.d || 0;
      fx.burst(x, 0.4, z, 3 + tier * 5, GEM_HEX[tier], 3 + tier * 2, 0.35 + tier * 0.1);
      if (tier >= 2) fx.ring(x, z, 1.5 + tier, GEM_HEX[tier], 0.4);
      sound.gem(tier);
      break;
    }
    case 'hurt': shake = Math.max(shake, 0.35); fx.burst(x, 1, z, 10, 0xff4438, 6, 0.5); sound.hurt(); break;
    case 'down': fx.ring(x, z, 4, 0xff4438, 0.7); say('Compañero caído', 'Entrá al círculo para rescatarlo', true); break;
    case 'up': fx.ring(x, z, 3, 0x4fd97a, 0.6); fx.burst(x, 1, z, 24, 0x4fd97a, 8, 0.6); sound.pick(); break;
    case 'dash': fx.burst(x, 0.6, z, 10, 0xf1ede6, 4, 0.5, 0.3); sound.dash(); break;
    case 'ult': fx.ring(x, z, 9, 0xe4a32b, 0.7); fx.ring(x, z, 5, 0xf1ede6, 0.5); fx.burst(x, 1, z, 50, 0xe4a32b, 12, 0.8); shake = 0.5; sound.ult(); break;
    case 'nova': fx.ring(x, z, e.r || 3, SKILL_COLOR[e.c || 0], 0.4); if (e.s === 'cuac') sound.quack(); else if ((e.r || 0) > 2.5) sound.pulse(); break;
    case 'boom': fx.ring(x, z, e.r || 2, SKILL_COLOR[e.c || 0], 0.35); fx.burst(x, 0.5, z, 14, SKILL_COLOR[e.c || 0], 9, 0.7); shake = Math.max(shake, 0.2); sound.boom(); break;
    case 'zap': fx.zap(e.p || [], 0xffa27a); sound.zap(); break;
    case 'beam': fx.bolt(x, z, e.x2 || 0, e.y2 || 0, 0xffd27a, 0.7, 0.22); fx.bolt(x, z, e.x2 || 0, e.y2 || 0, 0xffffff, 0.2, 0.22); fx.burst(e.x2 || 0, 0.8, e.y2 || 0, 10, 0xe4a32b, 7, 0.6); sound.laser(); break;
    case 'slash': sound.slash(); fx.burst(e.x2 || 0, 0.8, e.y2 || 0, 6, 0xf1ede6, 6, 0.4); fx.bolt(x, z, e.x2 || 0, e.y2 || 0, 0xf1ede6, 1.1, 0.14, 0.7); break;
    case 'mark': fx.ring(x, z, 1.6, 0x635bff, 0.5); fx.burst(x, 1.4, z, 6, 0x635bff, 3, 0.4); sound.mark(); break;
    case 'spark': fx.burst(x, 1, z, 4, SKILL_COLOR[e.c || 0], 4, 0.4); break;
    case 'lvl': sound.level(); for (const p of sim!.players) { fx.ring(p.x, p.y, 4, 0xe4a32b, 0.6); fx.burst(p.x, 1, p.y, 20, 0xe4a32b, 7, 0.6); } break;
    case 'boss': say('ALERTA', BOSSES[e.k || 'null'].hint); shake = 0.8; sound.boss(); fx.ring(x, z, 12, 0xff4438, 1); break;
    case 'tele': fx.bolt(x, z, e.x2 || 0, e.y2 || 0, 0xff4438, 3.4, 0.8, 0.08); break;
    case 'bsod': bsod.classList.remove('hidden'); bsodT = 2.4; sound.warn(); break;
    case 'gate': stage!.openGate(e.c || 0); shake = 0.6; sound.secret(); break;
    case 'crack': stage!.breakCrack(x, z); fx.burst(x, 1.2, z, 40, 0x8d8d96, 9, 0.8); shake = 0.4; sound.boom(); sound.secret(); break;
    case 'poi': {
      const i = sim!.map.pois.findIndex((p) => p.x === x && p.y === z);
      if (i >= 0 && e.k !== 'terminal' && e.k !== 'cafe') stage!.pois[i].visible = false;
      fx.burst(x, 1, z, 40, 0xf4c430, 9, 0.7);
      fx.ring(x, z, 5, 0xf4c430, 0.6);
      sound.secret();
      break;
    }
    case 'win': sound.win(); for (let i = 0; i < 8; i++) fx.burst(x + (Math.random() - 0.5) * 16, 1, z + (Math.random() - 0.5) * 10, 40, SKILL_COLOR[i], 12, 0.9); break;
    case 'over': sound.lose(); break;
    case 'backup': fx.ring(x, z, 6, 0xf1ede6, 0.7); flash(); say('RESPALDO RESTAURADO', 'Te queda una sola vida hasta el próximo jefe'); sound.phase(); break;
    case 'warn': fx.ring(x, z, e.r || 3, 0xff4438, 0.3); sound.warn(); break;
    case 'slam': fx.ring(x, z, (e.r || 3) * 1.25, 0xff7a3c, 0.35); fx.burst(x, 0.4, z, 26, 0xff5a3c, 11, 0.7, 0.8); shake = Math.max(shake, 0.45); sound.slam(); break;
    case 'phase': fx.ring(x, z, 16, 0xff4438, 0.9); fx.ring(x, z, 9, 0xffffff, 0.6); fx.burst(x, 1.5, z, 60, 0xff4438, 15, 1); shake = 1; flash(); sound.phase(); break;
    case 'got': {
      const color = new THREE.Color((RARITIES[e.c || 0] || RARITIES[0]).color).getHex();
      fx.ring(x, z, 3 + (e.c || 0), color, 0.6);
      fx.burst(x, 1.2, z, 14 + (e.c || 0) * 12, color, 7 + (e.c || 0) * 2, 0.6, 1);
      const t = cardText({ kind: e.s as Card['kind'], id: e.k || '', level: 1, rarity: e.c || 0 });
      if (t) popLabel(x, z, t.title, (RARITIES[e.c || 0] || RARITIES[0]).color);
      break;
    }
    case 'contrato': say(`CONTRATO CON ${e.k}`, 'Habilidad y objeto del mismo sponsor: pega 25% más'); fx.ring(x, z, 5, 0xe4a32b, 0.8); fx.burst(x, 1, z, 30, 0xe4a32b, 8, 0.7); sound.secret(); break;
  }
}

// --- El cuadro ---
const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);
const v3 = new THREE.Vector3();
const sc = new THREE.Vector3();
const angles = new Float32Array(MAX_ENEMIES);
const prevX = new Float32Array(MAX_ENEMIES);
const prevY = new Float32Array(MAX_ENEMIES);
const counts = {} as Record<EnemyKind, number>;
/** Deploy verde lima, misil naranja, dron cian, Fork violeta, fragmento lila y definitiva dorada. Van en lineal: por eso tan saturados. */
const SHOT_COLOR: readonly (readonly [number, number, number])[] = [[0.41, 1, 0.08], [1, 0.14, 0.04], [0.03, 0.72, 1], [0.34, 0.1, 1], [0.6, 0.28, 1], [1, 0.55, 0.06]];
const SHOT_SIZE = [1, 1, 0.6, 1.1, 0.6, 1.5];
const SHOT_HEX = SHOT_COLOR.map((c) => new THREE.Color(c[0], c[1], c[2]).getHex());
/** Ancho y largo de cada tiro: los rápidos son trazos; Fork y su fragmento son cuadrados porque giran. */
const SHOT_W = [1.04, 1.18, 0.95, 1.6, 1.4, 1.1];
const SHOT_LEN = [3.8, 2.9, 4.2, 1.6, 1.4, 4.4];
/** Cuánto gira por segundo cada tiro; cero para los que van de punta. */
const SHOT_SPIN = [0, 0, 0, 9, 14, 0];

/** Fogonazos (7) e impactos (8): viven un instante y se dibujan con los tiros. */
const sparks: { kind: number; x: number; z: number; angle: number; size: number; shot: number; t: number; life: number }[] = [];
for (let i = 0; i < MAX_SPARKS; i++) sparks.push({ kind: 7, x: 0, z: 0, angle: 0, size: 1, shot: 0, t: 1, life: 1 });
let sparkHead = 0;
function spark(kind: number, x: number, z: number, angle: number, size: number, shot: number, life: number): void {
  const s = sparks[sparkHead];
  sparkHead = (sparkHead + 1) % MAX_SPARKS;
  s.kind = kind; s.x = x; s.z = z; s.angle = angle; s.size = size; s.shot = shot; s.t = 0; s.life = life;
}

function put(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, angle: number, sx: number, sy: number, sz: number, a: number, b: number, c: number, d: number): void {
  q.setFromAxisAngle(up, angle);
  m4.compose(v3.set(x, y, z), q, sc.set(sx, sy, sz));
  mesh.setMatrixAt(i, m4);
  const inst = mesh.geometry.getAttribute('aInst') as THREE.InstancedBufferAttribute;
  inst.setXYZW(i, a, b, c, d);
}
function flush(mesh: THREE.InstancedMesh, count: number): void {
  mesh.count = count;
  if (!count) return;
  mesh.instanceMatrix.clearUpdateRanges();
  mesh.instanceMatrix.addUpdateRange(0, count * 16);
  mesh.instanceMatrix.needsUpdate = true;
  const inst = mesh.geometry.getAttribute('aInst') as THREE.InstancedBufferAttribute | undefined;
  if (inst) {
    inst.clearUpdateRanges();
    inst.addUpdateRange(0, count * 4);
    inst.needsUpdate = true;
  }
}

function drawWorld(dt: number, t: number): void {
  if (!sim || !stage) return;
  // Enemigos: una tanda por tipo.
  for (const k of KINDS) counts[k] = 0;
  let nShadow = 0;
  let nShield = 0;
  for (let i = 0; i < MAX_ENEMIES; i++) {
    const e = sim.enemies[i];
    if (!e.alive) { prevX[i] = 0; continue; }
    if (prevX[i] !== 0) {
      const dx = e.x - prevX[i];
      const dy = e.y - prevY[i];
      if (dx * dx + dy * dy > 1e-5) {
        let diff = Math.atan2(dx, dy) - angles[i];
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        angles[i] += diff * Math.min(1, dt * 10);
      }
    } else angles[i] = Math.atan2(sim.cx - e.x, sim.cy - e.y);
    prevX[i] = e.x;
    prevY[i] = e.y;
    const mesh = enemyMesh[e.kind];
    if (!mesh || counts[e.kind] >= CAP[e.kind]) continue;
    let s = e.elite ? 1.9 : e.boss ? 1.15 : 1.35;
    let y = 0;
    let ang = angles[i];
    if (e.kind === 'leak') s = (e.r / 2.4) * 1.15;
    else if (e.kind === 'glitch') y = 0.2 + Math.sin(t * 3 + i) * 0.15;
    else if (e.kind === 'loop') { ang = t * 1.6; y = 0.2 + Math.sin(t * 2) * 0.15; } else if (e.kind === 'ransom') { ang = 0; if (e.mode === 1) s *= Math.max(0.2, 1 - e.t); } else if (e.kind === 'daemon') ang = 0;
    else if (e.kind === 'kernel') { ang = t * 0.3; y = 0.3 + Math.sin(t * 1.4) * 0.2; } else if (e.kind === 'nodo') ang = e.gen;
    const squash = e.boss && e.mode === 1 ? 0.8 : 1;
    put(mesh, counts[e.kind]++, e.x, y, e.y, ang, s / squash, s * squash, s / squash, Math.min(1, e.flash * 7) * (e.boss ? 0.28 : e.elite ? 0.5 : 0.8) + (e.mark > 0 ? 0.18 : 0), (i * 0.37) % 1, 0, 0);
    if (nShadow < shadows.count || nShadow < MAX_ENEMIES) {
      m4.makeScale(e.r * 1.1 * (e.elite ? 1.1 : 1), 1, e.r * 1.1).setPosition(e.x, 0.03, e.y);
      shadows.setMatrixAt(nShadow++, m4);
    }
    if (e.shielded && nShield < 6) {
      m4.makeScale(1, 1, 1).setPosition(e.x, 1.8, e.y);
      shields.setMatrixAt(nShield++, m4);
    }
  }
  for (const k of KINDS) if (enemyMesh[k]) flush(enemyMesh[k], counts[k]);
  flush(shields, nShield);

  // Héroes.
  let nOrb = 0;
  let nDrone = 0;
  for (let i = 0; i < sim.players.length; i++) {
    const p = sim.players[i];
    const r = rigs[i];
    r.root.position.set(p.x, 0, p.y);
    let diff = Math.atan2(p.dirX, p.dirY) - r.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    r.angle += diff * Math.min(1, dt * 14);
    const inner = r.root.children[0];
    inner.rotation.set(0, r.angle, 0);
    if (p.downed) {
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.3;
      // Mantener fijo el radio visible aunque el rescate se interrumpa.
      r.ring.scale.setScalar(REVIVE_RADIUS / RING_RADIUS);
    } else {
      const dashing = p.dashT > 0;
      r.walk += dt * (p.moving ? 13 : 0);
      const swing = p.moving ? Math.sin(r.walk) * 0.9 : 0;
      r.legL.rotation.x = swing;
      r.legR.rotation.x = -swing;
      // El retroceso: los brazos saltan al frente y el cuerpo se va un poco para atrás.
      r.kick = Math.max(0, r.kick - dt * 7);
      const kick = r.kick * r.kick;
      r.armL.rotation.x = dashing ? -1.6 : -swing * 0.8 * (1 - kick) - 1.5 * kick;
      r.armR.rotation.x = dashing ? -1.6 : swing * 0.8 * (1 - kick) - 1.5 * kick;
      inner.position.y = p.moving ? Math.abs(Math.sin(r.walk)) * 0.09 : Math.sin(t * 2.4 + i) * 0.03;
      inner.rotation.x = dashing ? 0.6 : (p.moving ? 0.12 : 0) - kick * 0.16;
      inner.scale.set(LOOK * (1 + kick * 0.05), LOOK * (1 - kick * 0.05), dashing ? LOOK * 1.25 : LOOK);
      r.ring.scale.setScalar(1 + (p.ult >= 1 ? Math.sin(t * 8) * 0.12 : 0));
      if (dashing) fx.burst(p.x, 0.7, p.y, 2, p.color, 1.5, 0.6, 0.2);
    }
    const ringMat = r.ring.material as THREE.MeshBasicMaterial;
    const shape = p.downed || p.dashCd > 0 ? restingRing : ringGeo;
    if (r.ring.geometry !== shape.geometry) {
      r.ring.geometry = shape.geometry;
      ringMat.alphaMap = shape.alphaMap;
    }
    r.ring.rotation.y = Math.atan2(p.dirX, p.dirY);
    ringMat.color.set(p.downed ? (p.receivingHelp ? 0x53f3ff : 0xff634d) : p.ult >= 1 ? 0xffffff : p.color);
    r.mat.uniforms.uDim.value = p.downed ? 0.45 : p.hitFlash > 0 ? 2.2 : p.invuln > 0 && !p.dashT && Math.sin(t * 40) > 0 ? 0.6 : 1;
    m4.makeScale(0.6, 1, 0.6).setPosition(p.x, 0.03, p.y);
    shadows.setMatrixAt(nShadow++, m4);
    let wall = 0;
    for (const s of p.skills) {
      if (s.id === 'realtime' && !p.downed) {
        const count = 2 + (s.lv >= 2 ? 1 : 0) + (s.lv >= 4 ? 1 : 0) + (s.lv >= 6 ? 2 : 0);
        const rad = (s.lv >= 5 ? 4.4 : 3.2) * p.area;
        for (let ring = 0; ring < (s.evo ? 2 : 1); ring++) {
          for (let o = 0; o < count && nOrb < 64; o++) {
            const a = (ring ? -1 : 1) * sim.time * 2.6 + (o / count) * Math.PI * 2;
            const rr = ring ? rad * 1.6 : rad;
            put(orbs, nOrb++, p.x + Math.cos(a) * rr, 0.8, p.y + Math.sin(a) * rr, 0, 1, 1, 1, 0.24, 0.9, 0.56, 3);
          }
        }
      } else if (s.id === 'firewall') wall = 3.2 * (1 + (s.lv >= 2 ? 0.2 : 0) + (s.lv >= 4 ? 0.2 : 0)) * p.area;
      else if (s.id === 'agente' && drones && !p.downed) {
        const n = 1 + (s.lv >= 3 ? 1 : 0) + (s.lv >= 5 ? 1 : 0);
        for (let d = 0; d < n && nDrone < 12; d++) {
          const a = sim.time * 1.5 + (d / n) * Math.PI * 2;
          put(drones, nDrone++, p.x + Math.cos(a) * 2, 1.7 + Math.sin(t * 5 + d) * 0.1, p.y + Math.sin(a) * 2, -a, 1.3, 1.3, 1.3, 0, 0, 0, 0);
        }
      }
    }
    r.aura.visible = wall > 0 && !p.downed;
    if (wall > 0) {
      r.aura.scale.setScalar(wall * (1 + Math.sin(t * 6) * 0.03));
      r.aura.rotation.y = t;
    }
    if (p.duck && duck) {
      duck.visible = true;
      duck.position.set(p.x - Math.sin(r.angle) * 1.3, Math.abs(Math.sin(t * 6)) * 0.15, p.y - Math.cos(r.angle) * 1.3);
      duck.rotation.y = r.angle;
    }
    // La etiqueta con el nombre, arriba de la cabeza.
    v3.set(p.x, 2.5, p.y).project(camera);
    // Si dos van pegados, los nombres se apilan en vez de pisarse.
    const lx = Math.round((v3.x * 0.5 + 0.5) * viewW);
    let ly = Math.round((-v3.y * 0.5 + 0.5) * viewH);
    const lh = Math.max(22, Math.round(viewH * 0.031));
    for (let j = 0; j < i; j++) if (Math.abs(labelX[j] - lx) < viewW * 0.07 && Math.abs(labelY[j] - ly) < lh) ly = labelY[j] - lh;
    if (lx !== labelX[i] || ly !== labelY[i]) {
      labelX[i] = lx; labelY[i] = ly;
      labels[i].style.transform = `translate(${lx}px,${ly}px) translate(-50%,-100%)`;
    }
    const lc = hex(p.color);
    if (lc !== labelColor[i]) { labelColor[i] = lc; labels[i].style.borderColor = lc; }
    const lt = p.downed ? `+ ${p.name} · ${p.receivingHelp ? 'Rescate' : 'Ayuda'}` : p.name;
    if (lt !== labelText[i]) { labelText[i] = lt; labels[i].textContent = lt; }
    if (!labelShown[i]) { labelShown[i] = true; labels[i].style.display = ''; }
  }
  for (let i = sim.players.length; i < MAX_PLAYERS; i++) {
    if (labelShown[i]) { labelShown[i] = false; labels[i].style.display = 'none'; }
  }
  flush(shadows, nShadow);
  flush(orbs, nOrb);
  if (drones) flush(drones, nDrone);

  // Tiros, gemas y minas.
  let n = 0;
  for (let i = 0; i < MAX_SHOTS; i++) {
    const s = sim.shots[i];
    if (!s.alive) continue;
    const c = SHOT_COLOR[s.kind];
    const k = SHOT_SIZE[s.kind];
    const spin = SHOT_SPIN[s.kind];
    const len = k * SHOT_LEN[s.kind];
    const sp = Math.hypot(s.vx, s.vy) || 1;
    // Los que van de punta se corren hacia atrás para que la cabeza quede donde el tiro pega.
    const back = spin ? 0 : len * 0.38;
    const x = s.x - (s.vx / sp) * back, z = s.y - (s.vy / sp) * back;
    if (scale >= 0.8 || s.kind === 5) put(shots, n++, s.x, 0.06, s.y, 0, k * 3, 1, k * 3, c[0] * 0.16, c[1] * 0.16, c[2] * 0.16, 6);
    put(shots, n++, x, 0.9, z, spin ? t * spin + i : Math.atan2(s.vx, s.vy), k * SHOT_W[s.kind], 1, len, c[0], c[1], c[2], s.kind + (i % 9) * 0.1);
    // Solo dejan chispas los que lo piden: humo del misil, polvo del Fork y brasas de la definitiva.
    if (s.kind === 1 && ((tick + i) & 1) === 0) fx.burst(x - (s.vx / sp) * 1.2, 0.9, z - (s.vy / sp) * 1.2, 1, 0x8a8f9c, 0.8, 0.55, 0.3);
    else if ((s.kind === 3 || s.kind === 5) && ((tick + i) & 3) === 0) fx.burst(s.x, 0.9, s.y, 1, SHOT_HEX[s.kind], 1.5, 0.35, 0);
  }
  for (let i = 0; i < MAX_SPARKS; i++) {
    const s = sparks[i];
    if (s.t >= s.life) continue;
    const k = s.t / s.life, c = SHOT_COLOR[s.shot], f = s.kind === 7 ? 1 - k * k : 1;
    const size = s.kind === 7 ? s.size * (0.7 + 0.5 * k) : s.size;
    put(shots, n++, s.x, 0.95, s.z, s.angle, size, 1, size, c[0] * f, c[1] * f, c[2] * f, s.kind + (s.kind === 8 ? k * 0.9 : 0));
    s.t += dt;
  }
  flush(shots, n);
  n = 0;
  for (let i = 0; i < MAX_FOE_SHOTS; i++) {
    const s = sim.foeShots[i];
    if (!s.alive) continue;
    const sp = Math.hypot(s.vx, s.vy) || 1;
    // La cabeza queda donde el tiro pega; la cola va hacia atrás.
    put(foeShots, n++, s.x - (s.vx / sp) * 0.69, 0.9, s.y - (s.vy / sp) * 0.69, Math.atan2(s.vx, s.vy), 1.6, 1, 3, 1, 0.008, 0.074, i);
  }
  flush(foeShots, n);
  n = 0;
  for (let i = 0; i < MAX_HAZARDS; i++) {
    const h = sim.hazards[i];
    if (!h.alive) continue;
    put(hazards, n++, h.x, 0.06, h.y, 0, h.r * 2, 1, h.r * 2, 1, 0.064, 0.018, 1 - h.t / h.total);
  }
  flush(hazards, n);
  n = 0;
  for (let i = 0; i < MAX_GEMS; i++) {
    const g = sim.gems[i];
    if (!g.alive) continue;
    // El cristal: el color y el tamaño dicen cuánto vale.
    const tier = g.kind ? -1 : gemTier(g.v);
    const k = g.kind ? 0.8 : GEM_SIZE[tier];
    const c = g.kind ? HEAL_RGB : GEM_RGB[tier];
    put(gems, n++, g.x, 0.5 + Math.sin(t * 4 + i) * 0.12, g.y, 0, k, k * 1.3, k, c[0], c[1], c[2], 2.5 + tier * 0.6);
  }
  flush(gems, n);
  n = 0;
  for (let i = 0; i < MAX_MINES; i++) {
    const mine = sim.mines[i];
    if (!mine.alive) continue;
    const blink = Math.sin(t * 8 + i) > 0 ? 1 : 0.4;
    put(mines, n++, mine.x, 0.25, mine.y, i, 1, 1, 1, 0.14 * blink, 0.59 * blink, 0.93 * blink, 0);
  }
  flush(mines, n);

  // Cámara: sigue al grupo con suavidad y tiembla con los golpes.
  focus.x += (sim.cx - focus.x) * Math.min(1, dt * 5);
  focus.z += (sim.cy - focus.z) * Math.min(1, dt * 5);
  shake = Math.max(0, shake - dt * 2.2);
  const sx = (Math.random() - 0.5) * shake * settings.shake * 0.5;
  const sz = (Math.random() - 0.5) * shake * settings.shake * 0.5;
  camera.position.set(focus.x + VIEW.x * camDist + sx, VIEW.y * camDist, focus.z + VIEW.z * camDist + sz);
  camera.lookAt(focus.x + sx, 0, focus.z + sz);
  UNIFORMS.uFocus.value.set(focus.x, focus.z);
  stage.update(dt);

  // La flecha que marca adónde ir, cuando eso no está en pantalla.
  const goal = target();
  let show = false;
  if (goal) {
    v3.set(goal.x, 1, goal.y).project(camera);
    if (Math.abs(v3.x) > 0.92 || Math.abs(v3.y) > 0.88) {
      const a = Math.atan2(v3.x, v3.y);
      const k = Math.min(0.9 / Math.abs(Math.sin(a) || 1e-6), 0.82 / Math.abs(Math.cos(a) || 1e-6));
      arrow.style.left = `${(Math.sin(a) * k * 0.5 + 0.5) * 100}%`;
      arrow.style.top = `${(-Math.cos(a) * k * 0.5 + 0.5) * 100}%`;
      arrow.style.transform = `rotate(${a}rad)`;
      show = true;
    }
  }
  arrow.classList.toggle('hidden', !show);
}

function drawNumbers(dt: number): void {
  for (const n of numbers) {
    if (n.t <= 0) {
      if (n.shown) { n.shown = false; n.d.style.display = 'none'; }
      continue;
    }
    n.t -= dt;
    n.y += dt * 2;
    v3.set(n.x, n.y, n.z).project(camera);
    if (!n.shown) { n.shown = true; n.d.style.display = ''; }
    n.d.style.opacity = String(Math.min(1, n.t * 3));
    n.d.style.transform = `translate(${Math.round((v3.x * 0.5 + 0.5) * viewW)}px,${Math.round((-v3.y * 0.5 + 0.5) * viewH)}px) translate(-50%,-50%)`;
  }
}

// --- El bucle ---
let last = performance.now();
let frames = 0;
let since = last, lastFrameAt = last;
let measuredPhase: Phase = phase;
let quality = new Sharpness(maxScale(viewW, viewH, devicePixelRatio || 1, legacy));
let stable = 0;
let clock = 0;
let tick = 0;
const showFps = query.has('fps');
/** En la compu, ?demo&bot juega sola la partida entera: sirve para mirarla de punta a punta. */
const autopilot = query.has('demo') && query.has('bot');
let botTick = 0;

const shouldDraw = wallRenderer(() => settings.fps && !showFps);
function loop(now: number): void {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  tick++;
  UNIFORMS.uTime.value = clock;

  sound.music(sim && (phase === 'play' || phase === 'pick') ? (sim.bossUp ? 2 : 1) : 0);
  if (sim && (phase === 'play' || phase === 'pick')) {
    if (phase === 'play' && sim.players[0].id === -1) {
      const x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
      const y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
      sim.setInput(-1, x, y, !!keys[' '], !!keys.e);
    }
    if (autopilot) {
      // ?bot=6 adelanta la partida seis veces; los pasos de más no se dibujan.
      for (let r = (Number(query.get('bot')) || 1) - 1; r >= 0; r--) {
        drive(sim, botTick++);
        if (sim.pick && (r > 0 || sim.pickTime < 9)) for (const p of sim.players) if (!p.picked) sim.choose(p.id, botTick % 3);
        if (r > 0) { sim.step(1 / 30); sim.events.length = 0; }
      }
    }
    sim.step(dt);
    for (let i = 0; i < sim.events.length; i++) onEvent(sim.events[i]);
    sim.events.length = 0;
    const was = phase;
    syncPhase();
    if (phase === 'pick' && was === 'pick') {
      const count = document.getElementById('cuenta');
      if (count) count.textContent = String(Math.ceil(sim.pickTime));
    }
    hudT -= dt;
    if (hudT <= 0) {
      hudT = 0.25;
      renderHud();
    }
    broadcast(false);
  }
  if (sim && stage && phase !== 'lobby') {
    drawWorld(phase === 'play' ? dt : 0, clock);
    drawNumbers(dt);
  } else {
    // En la sala, la cámara pasea sobre el datacenter vacío.
    for (let i = 0; i < MAX_PLAYERS; i++) {
      if (labelShown[i]) { labelShown[i] = false; labels[i].style.display = 'none'; }
    }
    if (backdrop) {
      const x = 44 + Math.sin(clock * 0.1) * 24;
      const z = 30 + Math.cos(clock * 0.13) * 12;
      camera.position.set(x + VIEW.x, VIEW.y * camDist * 0.7, z + VIEW.z * camDist);
      camera.lookAt(x, 0, z);
      UNIFORMS.uFocus.value.set(x, z);
      backdrop.update(dt);
    }
  }
  fx.update(dt);
  if (noticeT > 0) {
    noticeT -= dt;
    if (noticeT <= 0) notice.classList.add('hidden');
  }
  if (bsodT > 0) {
    bsodT -= dt;
    if (bsodT <= 0) bsod.classList.add('hidden');
  }
  if (shouldDraw(now, phase === 'lobby' && !showFps)) renderer.render(scene, camera);

  // Si el proyector no llega a 45 cuadros, se dibuja con menos puntos.
  if (now - lastFrameAt > 500 || phase !== measuredPhase) {
    since = now;
    quality.reset();
    stable = frames = 0;
    measuredPhase = phase;
  }
  lastFrameAt = now;
  frames++;
  if (now - since >= 1000) {
    const fps = (frames * 1000) / (now - since);
    fpsBox.style.display = showFps ? '' : 'none';
    if (showFps) fpsBox.textContent = `${fps.toFixed(0)} fps · ${renderer.info.render.calls} dibujos · ${Math.round(renderer.info.render.triangles / 1000)}k tri · x${scale}`;
    if (phase === 'play' && !query.has('px')) {
      const next = quality.sample(scale, fps);
      if (next !== scale) {
        scale = next;
        renderer.setPixelRatio(scale);
        stable = 0;
      } else if (++stable >= 5 && scale !== proven && sim && sim.time > 15) {
        proven = scale;
        try { localStorage.setItem(SHARP, String(scale)); } catch { /* sin almacenamiento */ }
      }
    }
    frames = 0;
    since = now;
  }
}

renderOverlay();
requestAnimationFrame(loop);

loadModels().then((loaded) => {
  kit = loaded;
  for (const k of KINDS) {
    enemyMesh[k] = instanced(loaded.geo[k], modelMaterial(WOBBLE[k]), CAP[k]);
    scene.add(enemyMesh[k]);
  }
  if (loaded.geo.gema) {
    const g = loaded.geo.gema.clone();
    g.setAttribute('aInst', gems.geometry.getAttribute('aInst'));
    gems.geometry = g;
  }
  drones = instanced(loaded.geo.dron, modelMaterial(), 12);
  scene.add(drones);
  duck = new THREE.Mesh(loaded.geo.pato, modelMaterial());
  duck.scale.setScalar(0.7);
  duck.visible = false;
  scene.add(duck);
  void glowTexture;
  if (phase === 'lobby') goLobby();
  renderOverlay();
  if (query.has('demo')) startMatch();
});
