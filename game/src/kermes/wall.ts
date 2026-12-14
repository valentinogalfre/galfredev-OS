/**
 * La pared de Noche de Kermés: la plaza, la ruleta, los puestos y el podio.
 * Acá corre la noche (night.ts); los celulares solo mandan lo que tocan.
 */
import './wall.css';
import * as THREE from 'three';
import { connect } from '../net/link';
import { wallRenderer } from '../render/meter';
import { isLegacyDevice } from '../wall-resolution';
import { avatarUrl } from './avatar.ts';
import { Doll, Sparks, UNIFORMS, hexRgb, loadAssets, worldMaterial, type Models } from './gfx.ts';
import { Night, TIMES } from './night.ts';
import { closeNight, load, profileOf, save, type Saved } from './progress.ts';
import {
  CHAPTERS, COLORS, GAMES, LENGTHS, MAX_PLAYERS, chapterAt, cleanLook, cosmeticsOf, emptyStats, gameOf, prizeOf, toWire,
  type Command, type FromRoom, type GameId, type Look, type Mine, type NightLength, type Phase, type PrizeId, type RosterEntry, type Seat, type Shared, type Stats, type Unlock,
} from './protocol.ts';
import { Sound } from './sound.ts';
import { anotar, soltar } from '../historial/compartir';
import type { Partida } from '../historial/registro';
import { makeStands, type Ctx, type SortijaStand, type Stand, type Tone } from './stands.ts';

const query = new URLSearchParams(location.search);
const hash = new URLSearchParams(location.hash.slice(1));
const secret = hash.get('s') ?? '';
const qrCode = hash.get('qr') ?? '';
const demo = query.has('demo');
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rgbCss = (hex: number) => `rgb(${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255})`;
const TAU = Math.PI * 2;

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
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${path}"/></svg>`;
}

// --- La escena ---
const canvas = document.getElementById('escena') as HTMLCanvasElement;
// Lo que este proyector aguantó la vez pasada: así no arranca cada partida a los tirones hasta volver a bajar.
const legacy = isLegacyDevice();
const SHARP = 'gd.kermes.nitidez';
let proven = ((): number => { try { return Number(localStorage.getItem(SHARP)) || (legacy ? 0.85 : 1); } catch { return legacy ? 0.85 : 1; } })();
// El suavizado de bordes solo se puede elegir al arrancar, y en GPUs chicas cuadruplica el consumo del framebuffer.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: query.has('aa') ? query.get('aa') !== '0' : (!legacy && proven >= 1), precision: legacy ? 'mediump' : 'highp', powerPreference: 'high-performance' });
let scale = Number(query.get('px')) || Math.min(legacy ? 0.85 : 1, window.devicePixelRatio || 1, proven);
renderer.setPixelRatio(scale);
renderer.setSize(innerWidth, innerHeight, false);
renderer.setClearColor(UNIFORMS.uFog.value);
const scene = new THREE.Scene();
const FOV = 40;
const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.5, 170);
const ui = document.createElement('div');
ui.id = 'ui';
document.body.appendChild(ui);
const panel = document.createElement('div');
ui.appendChild(panel);
const floats = document.createElement('div');
ui.appendChild(floats);

let viewW = innerWidth;
let viewH = innerHeight;
let uiH = (viewH * 1280) / viewW;
function fit(): void {
  viewW = innerWidth;
  viewH = innerHeight;
  uiH = (viewH * 1280) / viewW;
  camera.aspect = viewW / viewH;
  camera.updateProjectionMatrix();
  renderer.setSize(viewW, viewH, false);
  ui.style.transform = `scale(${viewW / 1280})`;
  ui.style.height = `${uiH}px`;
}
addEventListener('resize', fit);
fit();

// --- Lo que se guarda y lo que se configura ---
const saved: Saved = load(localStorage);
const sound = new Sound();
interface Settings { length: NightLength['id']; bots: number; volume: number }
const settings: Settings = { length: 'normal', bots: 3, volume: 8 };
try { Object.assign(settings, JSON.parse(localStorage.getItem('gd.kermes.ajustes') || '{}')); } catch { /* quedan los de fábrica */ }
settings.bots = Math.max(0, Math.min(7, settings.bots | 0));
settings.volume = Math.max(0, Math.min(10, settings.volume | 0));
if (!LENGTHS.some((l) => l.id === settings.length)) settings.length = 'normal';
sound.setVolume(settings.volume / 10);
const keep = () => { try { localStorage.setItem('gd.kermes.ajustes', JSON.stringify(settings)); } catch { /* sin almacenamiento */ } };

// --- La sala ---
interface Slot { id: number; name: string; look: Look; stats: Stats; on: boolean; bot: boolean }
const slots = new Map<number, Slot>();
let leadId: number | null = null;
let night: Night | null = null;
/** Los asientos de la noche en curso, en el mismo orden que `night.seats`. */
let table: Slot[] = [];
let unlocks: Unlock[] = [];
let newChapter = -1;
let chapter = chapterAt(saved.nights);
const BOT_NAMES = ['Don Anselmo', 'La Tota', 'Rulo', 'Chiche', 'La Negra', 'Pocho', 'Mecha'];

function botSlot(k: number, taken: Set<number>): Slot {
  const pick = (part: 'pelo' | 'cara' | 'gorro' | 'extra') => { const all = cosmeticsOf(part); return all[(k * 5 + part.length * 3 + 2) % all.length].id; };
  let color = (k * 3 + 5) % COLORS.length;
  while (taken.has(color)) color = (color + 1) % COLORS.length;
  taken.add(color);
  return { id: -1 - k, name: BOT_NAMES[k % BOT_NAMES.length], look: { color, pelo: pick('pelo'), cara: pick('cara'), gorro: pick('gorro'), extra: pick('extra') }, stats: emptyStats(), on: true, bot: true };
}

/** Quiénes están en la plaza: la gente y, hasta completar, los muñecos del club. */
function seatsNow(): Slot[] {
  if (night) return table;
  const people = Array.from(slots.values()).filter((s) => s.on).slice(0, MAX_PLAYERS);
  const taken = new Set(people.map((p) => p.look.color));
  const wanted = Math.max(settings.bots, people.length < 2 ? 2 - people.length : 0);
  const bots = Math.min(wanted, MAX_PLAYERS - people.length);
  for (let k = 0; k < bots; k++) people.push(botSlot(k, taken));
  return people;
}

const phaseNow = (): Phase => (night ? night.phase : 'lobby');
/** La musiquita de fondo de la plaza; adentro de un puesto manda el puesto. */
function ambient(): void {
  const p = phaseNow();
  if (p !== 'ensayo' && p !== 'play' && p !== 'score') sound.music(0.3);
}

function makeShared(): Shared {
  const list = seatsNow();
  const game = night && night.game;
  const seats: Seat[] = list.map((s, i) => {
    const n = night ? night.seats[i] : null;
    return {
      id: s.id, name: s.name, look: s.look, on: s.on, bot: s.bot, chips: n ? n.chips : 0, held: n ? n.prizes.length : 0, ready: n ? n.ready : false,
      score: game ? Math.round(game.score[i] * 10) / 10 : 0, alive: game ? game.alive[i] : true,
    };
  });
  return {
    phase: phaseNow(), lead: leadId, length: settings.length, bots: settings.bots, round: night ? night.round : 0, rounds: night ? night.rounds : (LENGTHS.find((l) => l.id === settings.length) as NightLength).rounds,
    final: night ? night.final : false, game: night && night.phase !== 'spin' ? night.gameId : null, left: night ? Math.ceil(night.left) : 0, seats,
    rows: night ? night.rows : [], picker: night ? night.picker : null, offer: night ? night.offer : [], chooser: night && night.phase === 'spin' ? night.chooser : null, choices: night && night.phase === 'spin' ? night.choices : [],
    awards: night ? night.awards : [], unlocks, chapter, newChapter, note: night ? night.note : '', volume: settings.volume, card,
  };
}

let lastAll = '';
let lastAllAt = 0;
// Medir cada intento por separado del último envío evita serializar una sala quieta a cada cuadro.
let lastCheckAt = -Infinity;
const lastMine = new Map<number, string>();
function broadcast(force = false): void {
  const now = performance.now();
  if (leadGoneAt && now - leadGoneAt > LEAD_WAIT) passLead();
  const minGap = slots.size >= 5 ? 160 : 120;
  if (!force && now - lastCheckAt < minGap) return;
  lastCheckAt = now;
  const sh = makeShared();
  const wire = toWire(sh);
  const text = JSON.stringify(wire);
  if (text !== lastAll || now - lastAllAt > 1000) { lastAll = text; lastAllAt = now; link.send({ t: 'all', d: wire }); }
  const order = night ? night.standing() : [];
  seatsNow().forEach((s, i) => {
    if (s.bot) return;
    const n = night ? night.seats[i] : null;
    const game = night && night.game;
    const buzz = game ? game.buzz[i] : 0;
    if (game) game.buzz[i] = 0;
    const mine: Mine = {
      look: s.look, ready: n ? n.ready : false, alive: game ? game.alive[i] : true, row: sh.rows.find((r) => r.id === s.id) || null,
      awards: sh.awards.filter((a) => a.id === s.id), unlock: (unlocks.find((u) => u.id === s.id) || { names: [] }).names, place: Math.max(0, order.indexOf(i)),
      prizes: n ? n.prizes : [], bet: n ? n.bet : 0, used: n ? n.used : null, stats: s.stats, buzz, hud: game && night && (night.phase === 'play' || night.phase === 'ensayo') ? game.hud(i) : '',
    };
    const key = JSON.stringify(mine);
    if (key === lastMine.get(s.id) && !buzz) return;
    lastMine.set(s.id, key);
    link.send({ t: 'to', id: s.id, d: mine });
  });
}

let lastRoster: RosterEntry[] = [];
let leadGoneAt = 0;
const LEAD_WAIT = 8000;
function passLead(): void {
  const next = lastRoster.find((e) => e.on && slots.has(e.id));
  leadId = next ? next.id : null;
  leadGoneAt = 0;
}

const link = connect<FromRoom>(
  () => ({ t: 'host', secret }),
  (msg) => {
    if (msg.t === 'roster') {
      const roster = msg.players as RosterEntry[];
      const seen = new Set(roster.map((e) => e.id));
      for (const id of Array.from(slots.keys())) if (!seen.has(id) && !(night && table.some((s) => s.id === id))) slots.delete(id);
      for (const e of roster) {
        const old = slots.get(e.id);
        if (old) {
          if (!old.on && e.on) lastMine.delete(e.id);
          old.on = e.on;
          continue;
        }
        if (!e.on) continue;
        // La sala guarda a los que se fueron por si vuelven; si no hay lugar, el que llega ocupa el de uno que no está.
        if (slots.size >= MAX_PLAYERS) { const gone = Array.from(slots.values()).find((s) => !s.on && !table.includes(s)); if (gone) slots.delete(gone.id); }
        if (slots.size >= MAX_PLAYERS) continue;
        const name = e.name || `Jugador ${e.id}`;
        const profile = profileOf(saved, name);
        const look = cleanLook(profile.look, profile.stats, slots.size);
        const used = new Set(Array.from(slots.values()).map((s) => s.look.color));
        while (used.has(look.color) && used.size < COLORS.length) look.color = (look.color + 1) % COLORS.length;
        slots.set(e.id, { id: e.id, name, look, stats: profile.stats, on: true, bot: false });
        lastMine.delete(e.id);
      }
      for (const s of table) { const e = roster.find((r) => r.id === s.id); if (!s.bot) s.on = !!e && e.on; }
      lastRoster = roster;
      const lead = roster.find((e) => e.id === leadId);
      // Si el que manda perdió la señal un momento, se lo espera: no pierde el mando por un corte de wifi.
      if (lead && slots.has(lead.id) && !lead.on) { if (!leadGoneAt) leadGoneAt = performance.now(); } else { leadGoneAt = 0; if (!lead || !slots.has(lead.id)) passLead(); }
      broadcast(true);
    } else if (msg.t === 'in') {
      if (night) night.input(msg.id, msg.x, msg.y, !!msg.n);
    } else if (msg.t === 'cmd') handleCommand(msg.id, msg.d);
  },
  () => undefined,
);

function cycle<T>(list: T[], now: T, d: number): T {
  const i = list.indexOf(now);
  return list[(i + d + list.length) % list.length];
}

function handleCommand(id: number, cmd: Command): void {
  ambient();
  const slot = slots.get(id);
  const isLead = id === leadId;
  const d = 'd' in cmd && cmd.d === -1 ? -1 : 1;
  if (cmd.a === 'look' && slot && !night) {
    if (cmd.part === 'color') {
      const used = new Set(Array.from(slots.values()).filter((s) => s !== slot).map((s) => s.look.color));
      const free = COLORS.map((_, i) => i).filter((i) => !used.has(i));
      slot.look = { ...slot.look, color: cycle(free, slot.look.color, d) };
    } else {
      const mine = cosmeticsOf(cmd.part).filter((c) => c.got(slot.stats)).map((c) => c.id);
      if (mine.length) slot.look = { ...slot.look, [cmd.part]: cycle(mine, slot.look[cmd.part], d) };
    }
    const doll = dolls[seatsNow().indexOf(slot)];
    if (doll) doll.hop = 1;
    sound.ready();
  } else if (cmd.a === 'wear' && slot && !night) {
    // El celular elige tocando: se respeta solo si el color está libre o la cosa ya es suya.
    if (cmd.part === 'color') {
      const c = Math.floor(Number(cmd.id));
      const taken = Array.from(slots.values()).some((s) => s !== slot && s.look.color === c);
      if (c >= 0 && c < COLORS.length && !taken) slot.look = { ...slot.look, color: c };
    } else {
      const item = cosmeticsOf(cmd.part).find((c) => c.id === cmd.id);
      if (item && item.got(slot.stats)) slot.look = { ...slot.look, [cmd.part]: item.id };
    }
    const doll = dolls[seatsNow().indexOf(slot)];
    if (doll) doll.hop = 1;
    sound.ready();
  } else if (cmd.a === 'length' && isLead && !night) { settings.length = cycle(LENGTHS.map((l) => l.id), settings.length, d); keep(); }
  else if (cmd.a === 'bots' && isLead && !night) { settings.bots = Math.max(0, Math.min(7, settings.bots + d)); keep(); }
  else if (cmd.a === 'volume' && isLead) { settings.volume = Math.max(0, Math.min(10, settings.volume + d)); sound.setVolume(settings.volume / 10); sound.count(); keep(); }
  else if (cmd.a === 'start' && isLead && !night) startNight();
  else if (cmd.a === 'lobby' && isLead && night) toLobby();
  else if (cmd.a === 'close' && isLead) { const host = (window as unknown as { CarreraHost?: { exit?: () => void } }).CarreraHost; if (host && host.exit) host.exit(); }
  else if (cmd.a === 'skip' && isLead && night) night.skip();
  else if (night) {
    const before = night.seats[night.indexOf(id)];
    const was = before ? before.ready : false;
    night.command(id, cmd);
    if (before && before.ready && !was) { sound.ready(); const doll = dolls[night.indexOf(id)]; if (doll) { doll.hop = 1; doll.mood = 'guino'; } }
  }
  broadcast(true);
}

function startNight(): void {
  table = seatsNow();
  if (table.length < 2) return;
  const rounds = (LENGTHS.find((l) => l.id === settings.length) as NightLength).rounds;
  night = new Night(table.map((s) => ({ id: s.id, name: s.name, bot: s.bot })), Number(query.get('rondas')) || rounds, (Math.random() * 1e9) | 0);
  const forced = query.get('juego') as GameId | null;
  if (forced && GAMES.some((g) => g.id === forced)) { night.force = forced; night.gameId = forced; night.events.push('gira'); }
  card = null;
  soltar();
  unlocks = [];
  newChapter = -1;
  sound.whoosh();
}

function toLobby(): void {
  leaveStand();
  card = null;
  soltar();
  night = null;
  table = [];
  unlocks = [];
  newChapter = -1;
  for (const s of slots.values()) { const p = profileOf(saved, s.name); s.stats = p.stats; }
  dress();
}

// --- El mundo ---
let models: Models | null = null;
let world: THREE.ShaderMaterial;
const teamMats: THREE.ShaderMaterial[] = [];
const dolls: Doll[] = [];
let stands: Record<GameId, Stand> | null = null;
let standList: Stand[] = [];
let activeStand: Stand | null = null;
const plaza = new THREE.Group();
scene.add(plaza);
const deco: Record<string, THREE.Mesh> = {};
const wheel = new THREE.Group();
const prizeStand = new THREE.Group();
const prizeItems = new THREE.Group();
const podium = new THREE.Group();
const STAND_AT: Record<GameId, number> = { martillo: 180, patos: 216, chocadores: 252, latas: 288, sillas: 324, sortija: 0 };

function around(group: THREE.Object3D, deg: number, r: number): void {
  const a = (deg * Math.PI) / 180;
  group.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  group.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
}

/** Los focos: cada uno, dónde está y de qué color. Los últimos son los de las guirnaldas, que llegan con la historia. */
const bulbs: number[] = [];
let garlandFrom = 0;
const BULB = [[1, 0.78, 0.42], [1, 0.45, 0.3], [0.5, 0.8, 1], [0.6, 1, 0.5]];
const lights = new Sparks(700, true);
const confetti = new Sparks(260, false);
scene.add(lights.points, confetti.points);

function wheelFace(): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const draw = () => {
    const fill = ['#f1ede6', '#e4a32b', '#c9482f', '#f1ede6', '#3f6f9c', '#c9482f'];
    GAMES.forEach((game, i) => {
      const a = -Math.PI / 2 + (i * TAU) / 6;
      g.fillStyle = fill[i];
      g.beginPath(); g.moveTo(256, 256); g.arc(256, 256, 254, a - TAU / 12, a + TAU / 12); g.closePath(); g.fill();
      g.strokeStyle = '#17130f'; g.lineWidth = 5; g.stroke();
      g.save();
      g.translate(256, 256); g.rotate(a + Math.PI / 2);
      g.fillStyle = fill[i] === '#f1ede6' || fill[i] === '#e4a32b' ? '#17130f' : '#f1ede6';
      g.font = '800 34px Archivo, sans-serif'; g.textAlign = 'center';
      g.fillText(game.id.toUpperCase(), 0, -190);
      g.font = '800 64px Archivo, sans-serif';
      g.fillText(String(i + 1), 0, -112);
      g.restore();
    });
    g.fillStyle = '#17130f'; g.beginPath(); g.arc(256, 256, 44, 0, 7); g.fill();
  };
  draw();
  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  const fonts = (document as unknown as { fonts?: { load(f: string): Promise<unknown> } }).fonts;
  if (fonts) fonts.load('800 34px Archivo').then(() => { draw(); tex.needsUpdate = true; }).catch(() => undefined);
  return new THREE.Mesh(new THREE.CircleGeometry(3.12, 36), new THREE.MeshBasicMaterial({ map: tex }));
}

function buildWorld(m: Models): void {
  models = m;
  world = worldMaterial();
  const add = (name: string, parent: THREE.Object3D = plaza) => { const mesh = new THREE.Mesh(m[name], world); mesh.frustumCulled = false; parent.add(mesh); return mesh; };
  add('plaza');
  for (const name of ['deco_banderines', 'deco_cartel', 'deco_globos', 'deco_faroles']) deco[name] = add(name);
  const pie = add('ruleta_pie');
  pie.position.set(0, 0, -2);
  wheel.position.set(0, 4.1, -1.75);
  add('ruleta_aro', wheel);
  const face = wheelFace();
  face.position.z = 0.02;
  wheel.add(face);
  plaza.add(wheel);
  around(prizeStand, 128, 21);
  add('set_premios', prizeStand);
  prizeStand.add(prizeItems);
  // Los estantes del fondo, llenos de premios que nadie se lleva.
  const shelf = ['p_osito', 'pato', 'p_trompo', 'p_farol', 'p_osito', 'p_honda', 'pato', 'p_herradura'];
  for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++) {
    const item = add(shelf[(k + row * 3) % shelf.length], prizeStand);
    item.position.set(-2.7 + k * 0.9, 1.35 + row * 0.9, -1.5);
    item.rotation.y = (k * 1.3 + row) % 1 - 0.5;
    item.scale.setScalar(0.85);
  }
  around(podium, 52, 21);
  add('podio', podium);
  plaza.add(prizeStand, podium);
  for (let i = 0; i < MAX_PLAYERS; i++) {
    teamMats.push(worldMaterial());
    const doll = new Doll(m);
    doll.mesh.visible = false;
    plaza.add(doll.mesh);
    dolls.push(doll);
  }
  const ctx: Ctx = {
    models: m, world, dolls, sound,
    team: (seat) => teamMats[seat % MAX_PLAYERS],
    color: (seat) => { const s = seatsNow()[seat]; return COLORS[(s ? s.look.color : seat) % COLORS.length]; },
    label: (from, x, y, z, text, tone) => { tmp.set(x, y, z); from.localToWorld(tmp); label(tmp.x, tmp.y, tmp.z, text, tone); },
    burst: (from, x, y, z, n, hex, speed, life) => { tmp.set(x, y, z); from.localToWorld(tmp); burst(tmp.x, tmp.y, tmp.z, n, hex, speed, life); },
    shake: (v) => { shake = Math.max(shake, v); },
  };
  stands = makeStands(ctx);
  standList = Object.values(stands);
  for (const id of Object.keys(stands) as GameId[]) {
    const stand = stands[id];
    around(stand.group, STAND_AT[id], 30);
    plaza.add(stand.group);
    stand.group.updateMatrixWorld(true);
    // Una fila de focos en el frente de cada puesto.
    for (let k = 0; k < 9; k++) { tmp.set(-6 + k * 1.5, 5.4, -1.2); stand.group.localToWorld(tmp); bulbs.push(tmp.x, tmp.y, tmp.z, k % 2); }
  }
  for (const g of [prizeStand, podium]) {
    g.updateMatrixWorld(true);
    for (let k = 0; k < 6; k++) { tmp.set(-3 + k * 1.2, g === podium ? 4.6 : 4.5, g === podium ? -1.5 : -1); g.localToWorld(tmp); bulbs.push(tmp.x, tmp.y, tmp.z, k % 2); }
  }
  for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; bulbs.push(Math.cos(a) * 3.45, 4.1 + Math.sin(a) * 3.45, -1.6, k % 2 ? 1 : 0); }
  garlandFrom = bulbs.length / 4;
  for (let k = 0; k < 8; k++) {
    const a0 = ((k + 0.5) * TAU) / 8;
    const a1 = ((k + 1.5) * TAU) / 8;
    for (let j = 0; j <= 9; j++) {
      const t = j / 10;
      bulbs.push(Math.cos(a0) * 15 * (1 - t) + Math.cos(a1) * 15 * t, 6.7 - Math.sin(t * Math.PI) * 1.2, -(Math.sin(a0) * 15 * (1 - t) + Math.sin(a1) * 15 * t), (j + k) % 4);
    }
    // Y una guirnalda de cada poste a la punta de la ruleta.
    if (k % 2 === 0) for (let j = 1; j <= 9; j++) { const t = j / 10; bulbs.push(Math.cos(a0) * 15 * (1 - t), 6.7 + t * 1.6 - Math.sin(t * Math.PI) * 1.6, -Math.sin(a0) * 15 * (1 - t) - 2 * t, j % 4); }
  }
  dress();
}

/** Viste la plaza según el capítulo de la historia. */
function dress(): void {
  chapter = chapterAt(saved.nights);
  if (!models) return;
  deco.deco_banderines.visible = chapter >= 2;
  deco.deco_cartel.visible = chapter >= 3;
  deco.deco_globos.visible = chapter >= 4;
  deco.deco_faroles.visible = chapter >= 6;
  if (stands) (stands.sortija as SortijaStand).turning = chapter >= 5;
}

// --- Chispas, papel picado y textos ---
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; r: number; g: number; b: number; paper: boolean }
const bits: Bit[] = [];
const tmp = new THREE.Vector3();
let shake = 0;

const MAX_BITS = legacy ? 180 : 420;
function burst(x: number, y: number, z: number, n: number, hex: number, speed: number, life: number, paper = false): void {
  const [r, g, b] = hexRgb(hex);
  const count = legacy ? Math.ceil(n * 0.6) : n;
  for (let i = 0; i < count && bits.length < MAX_BITS; i++) {
    const a = Math.random() * TAU;
    const up = Math.random();
    const v = speed * (0.4 + Math.random() * 0.6);
    bits.push({ x, y, z, vx: Math.cos(a) * v * (1 - up * 0.5), vy: (paper ? 0.2 : 0.6 + up) * v, vz: Math.sin(a) * v * (1 - up * 0.5), life: life * (0.6 + Math.random() * 0.4), max: life, r, g, b, paper });
  }
}

interface Float { el: HTMLDivElement; x: number; y: number; z: number; t: number; life: number; follow: THREE.Object3D | null }
const floatPool: Float[] = Array.from({ length: 16 }, () => {
  const el = document.createElement('div');
  el.className = 'flota';
  el.style.display = 'none';
  floats.appendChild(el);
  return { el, x: 0, y: 0, z: 0, t: 9, life: 1, follow: null };
});
function label(x: number, y: number, z: number, text: string, tone: Tone | 'nombre', life = 1.1, follow: THREE.Object3D | null = null): void {
  let f = floatPool.find((p) => p.t >= p.life);
  if (!f) f = floatPool.reduce((a, b) => (a.t > b.t ? a : b));
  f.x = x; f.y = y; f.z = z; f.t = 0; f.life = life; f.follow = follow;
  f.el.className = `flota ${tone}`;
  f.el.textContent = text;
  f.el.style.display = 'block';
}

// --- La ruleta ---
let wheelFrom = 0;
let wheelTo = 0;
let wheelT = 9;
const WHEEL_TIME = 3.6;
let lastNotch = 0;
function spinWheel(game: GameId): void {
  const i = GAMES.findIndex((g) => g.id === game);
  wheelFrom = wheel.rotation.z % TAU;
  wheelTo = (i * TAU) / 6 + TAU * 4;
  if (wheelTo - wheelFrom < TAU * 3.5) wheelTo += TAU;
  wheelT = 0;
}

// --- Dónde se para cada uno cuando no hay puesto ---
function leaveStand(): void {
  if (activeStand) activeStand.clear();
  activeStand = null;
  ambient();
  for (const d of dolls) {
    plaza.add(d.mesh);
    d.mesh.scale.setScalar(1);
    d.mesh.rotation.set(0, 0, 0);
    d.baseY = 0;
    d.pose = 'quieto';
    d.mood = 'normal';
  }
  home = null;
}

/** En qué grupo están parados los muñecos ahora: la plaza, el puesto de premios o el podio. */
let home: THREE.Object3D | null = null;
function gather(to: THREE.Object3D, n: number, at: (i: number) => [number, number, number, number], snap: boolean, dt: number): void {
  for (let i = 0; i < n; i++) {
    const d = dolls[i];
    if (d.mesh.parent !== to) { to.add(d.mesh); snap = true; }
    const [x, y, z, rot] = at(i);
    const k = snap || home !== to ? 1 : Math.min(1, dt * 5);
    const moving = Math.hypot(x - d.mesh.position.x, z - d.mesh.position.z) > 0.15;
    d.mesh.position.x += (x - d.mesh.position.x) * k;
    d.mesh.position.z += (z - d.mesh.position.z) * k;
    d.baseY = y;
    d.mesh.rotation.y += (rot - d.mesh.rotation.y) * Math.min(1, dt * 8 + (k === 1 ? 1 : 0));
    if (moving && d.pose === 'quieto') d.pose = 'camina';
    else if (!moving && d.pose === 'camina') d.pose = 'quieto';
  }
  home = to;
}

/** A los costados de la ruleta, mirando un poco hacia ella. */
const besideWheel = (i: number): [number, number, number, number] => {
  const side = i % 2 ? 1 : -1;
  const k = i >> 1;
  return [side * (4.6 + k * 1.75), 0, 1.6 + k * 0.5, -side * 0.35];
};

// --- La cámara ---
const camPos = new THREE.Vector3(0, 14, 44);
const camAim = new THREE.Vector3(0, 3, 0);
const goalPos = new THREE.Vector3();
const goalAim = new THREE.Vector3();
function aimAt(from: THREE.Object3D | null, v: readonly number[]): void {
  goalPos.set(v[0], v[1], v[2]);
  goalAim.set(v[3], v[4], v[5]);
  // En una pantalla más angosta la cámara se aleja para que entre lo mismo.
  const wide = Math.max(1, 1.7 / camera.aspect);
  goalPos.sub(goalAim).multiplyScalar(wide).add(goalAim);
  if (from) { from.localToWorld(goalPos); from.localToWorld(goalAim); }
}

// --- La pantalla ---
const avatars = new Map<string, string>();
function face(look: Look, mood: 'normal' | 'festejo' | 'bronca' = 'normal'): string {
  const key = JSON.stringify(look) + mood;
  let url = avatars.get(key);
  if (!url) { url = avatarUrl(look, 104, mood); avatars.set(key, url); }
  return url;
}

function seatRow(sh: Shared): string {
  const playing = sh.phase === 'play' || sh.phase === 'ensayo';
  const compact = sh.seats.length >= 5 ? ' compacta' : '';
  return `<div class="mesa${compact}">${sh.seats.map((s) => {
    const cls = ['silla', s.ready && (sh.phase === 'bet') ? 'listo' : '', playing && !s.alive ? 'fuera' : '', s.on ? '' : 'off', sh.picker === s.id || sh.chooser === s.id ? 'elige' : ''].join(' ');
    return `<div class="${cls}" style="--c:${rgbCss(COLORS[s.look.color])}"><img src="${face(s.look, playing && !s.alive ? 'bronca' : 'normal')}" alt=""><div class="nom">${esc(s.name)}</div>`
      + `<div class="fic"><b>${s.chips}</b>fichas${s.held ? ` · ${s.held} ★` : ''}</div>${playing && sh.game !== 'chocadores' && sh.game !== 'sillas' ? `<div class="pts">${s.score}</div>` : ''}</div>`;
  }).join('')}</div>`;
}

function topBar(sh: Shared, middle: string, clock: boolean): string {
  const total = sh.game && sh.phase === 'play' ? gameOf(sh.game).seconds : sh.phase === 'bet' ? TIMES.bet : sh.phase === 'prize' ? TIMES.prize : 10;
  const lit = Math.ceil((sh.left / total) * 10);
  const dots = Array.from({ length: 10 }, (_, i) => `<span class="${i < lit ? 'on' : ''}"></span>`).join('');
  return `<div class="top"><div class="marca">Noche de Kerm<i>é</i>s<small>${sh.final ? 'ÚLTIMO PUESTO · VALE DOBLE' : `PUESTO ${sh.round + 1} DE ${sh.rounds}`}</small></div>${middle}`
    + `<div class="reloj ${sh.left <= 5 && clock ? 'poco' : ''}">${clock ? `<b>${sh.left}</b><div class="focos">${dots}</div>` : ''}</div></div>`;
}

function render(sh: Shared): string {
  const name = (id: number | null) => { const s = sh.seats.find((x) => x.id === id); return s ? esc(s.name) : ''; };
  if (sh.phase === 'lobby') {
    const ch = CHAPTERS[sh.chapter];
    const next = CHAPTERS[sh.chapter + 1];
    const people = sh.seats.filter((s) => !s.bot).length;
    const length = LENGTHS.find((l) => l.id === sh.length) as NightLength;
    return `<div class="sala"><div class="logo"><div class="rot">Sportivo La Cinta presenta</div><h1>Noche de<br>Kerm<i>é</i>s</h1></div>`
      + `<div class="cuento"><div class="rot">Capítulo ${sh.chapter + 1} · ${saved.nights} ${saved.nights === 1 ? 'noche jugada' : 'noches jugadas'}</div><h3>${esc(ch.title)}</h3><p>${esc(ch.text)}</p>`
      + `<div class="sig">${next ? `Próximo capítulo en ${next.nights - saved.nights} ${next.nights - saved.nights === 1 ? 'noche' : 'noches'}` : 'La kermés está completa'}</div></div>`
      + (qrCode ? `<div class="entrada">${qrSvg(qrCode)}<b>Entrá con tu celular</b><span>Escaneá, poné tu nombre y armá tu muñeco</span></div>` : '')
      + `<div class="ajustes"><div>Noche<b>${length.name.replace('Noche ', '')} · ${length.rounds} puestos</b></div><div>Muñecos del club<b>${sh.seats.filter((s) => s.bot).length}</b></div><div>Volumen<b>${sh.volume}</b></div>`
      + `<div>${people ? `${name(sh.lead)} da comienzo` : 'Esperando gente'}<b>${people}/${MAX_PLAYERS}</b></div></div>${seatRow(sh)}</div>`;
  }
  if (sh.phase === 'spin') {
    const mid = sh.chooser !== null
      ? `<div class="cartel alto doble"><h1>Último puesto</h1><p>${name(sh.chooser)} va último y elige dónde se define la noche. Vale doble.</p><div class="opciones">${sh.choices.map((g) => `<div>${esc(gameOf(g).name)}</div>`).join('')}</div></div>`
      : '';
    return topBar(sh, '', false) + mid + seatRow(sh);
  }
  const spec = gameOf(sh.game || 'latas');
  const title = `<div class="puesto"><span class="rot">Puesto de ${esc(spec.sponsor)}</span><h2>${esc(spec.name)}</h2><p>${esc(spec.rule)}</p></div>`;
  if (sh.phase === 'bet') {
    return topBar(sh, title, true) + `<div class="cartel medio"><h1>Hagan sus apuestas</h1><p>En secreto, desde el celular: hasta 3 fichas. Si quedás en la mitad de arriba, las doblás.</p></div>`
      + (sh.note ? `<div class="aviso">${esc(sh.note)}</div>` : '') + seatRow(sh);
  }
  if (sh.phase === 'ensayo') return topBar(sh, title, false) + `<div class="cartel bajo"><h1>Ensayo</h1><p>Probá el control. Esto no cuenta.</p></div>` + seatRow(sh);
  if (sh.phase === 'play') return topBar(sh, title, true) + seatRow(sh);
  if (sh.phase === 'score') {
    return topBar(sh, '', false) + `<div class="tabla"><h2>${esc(spec.name)}${sh.final ? ' · doble' : ''}</h2>${sh.rows.map((r, i) => {
      const s = sh.seats.find((x) => x.id === r.id) as Seat;
      const bet = r.bet ? (r.betWon > 0 ? `<div class="ap si">Apuesta +${r.betWon}</div>` : `<div class="ap no">Apuesta ${r.betWon}</div>`) : '<div class="ap">Sin apuesta</div>';
      return `<div class="fila ${r.place === 0 ? 'gano' : ''}" style="animation-delay:${(i * 0.12).toFixed(2)}s"><div class="lug">${r.place + 1}°</div><img src="${face(s.look, r.place === 0 ? 'festejo' : r.place === sh.rows.length - 1 ? 'bronca' : 'normal')}" alt="">`
        + `<div class="nom">${esc(s.name)}</div><div class="uso">${r.used ? esc(prizeOf(r.used).name) : ''}</div>${bet}<div class="mas">+${r.won}</div></div>`;
    }).join('')}</div>` + seatRow(sh);
  }
  if (sh.phase === 'prize') {
    return topBar(sh, `<div class="puesto"><span class="rot">Puesto de premios · elige primero el último</span><h2>Le toca a ${name(sh.picker)}</h2>`
      + `<div class="mostrador">${sh.offer.map((p) => `<div>${esc(prizeOf(p).name)}</div>`).join('')}</div></div>`, true) + seatRow(sh);
  }
  const order = sh.seats.slice().sort((a, b) => b.chips - a.chips);
  const winner = night ? sh.seats[night.standing()[0]] : order[0];
  const ch = sh.newChapter >= 0 ? CHAPTERS[sh.newChapter] : null;
  return `<div class="final"><div class="gana"><div class="rot">La noche es de</div><h1>${esc(winner.name)}</h1></div>`
    + `<div class="galardones">${sh.awards.map((a, i) => { const s = sh.seats.find((x) => x.id === a.id) as Seat; return `<div class="galardon" style="--c:${rgbCss(COLORS[s.look.color])};animation-delay:${(0.7 + i * 0.25).toFixed(2)}s"><b>${esc(a.name)}</b><span>${esc(s.name)} · ${esc(a.why)}</span></div>`; }).join('')}</div>`
    + `<div class="nuevo">${ch ? `<div class="caja cap"><div class="rot">Capítulo nuevo</div><b>${esc(ch.title)}</b><span>${esc(ch.text)}</span></div>` : ''}`
    + sh.unlocks.map((u, i) => { const s = sh.seats.find((x) => x.id === u.id) as Seat; return `<div class="caja" style="--c:${rgbCss(COLORS[s.look.color])};animation-delay:${(1.2 + i * 0.25).toFixed(2)}s"><div class="rot">${esc(s.name)} desbloqueó</div><b>${u.names.map(esc).join(' · ')}</b></div>`; }).join('')
    + `</div><div class="sigue rot">${name(sh.lead) || 'El anfitrión'} decide desde el celular: otra noche o salir</div>${seatRow(sh)}</div>`;
}

let lastHtml = '';
let paintedAt = 0;
let paintedPhase = '';
/** La pantalla se rearma diez veces por segundo, o en el acto si cambió la fase. */
function paint(): void {
  const now = performance.now();
  if (now - paintedAt < 100 && paintedPhase === phaseNow()) return;
  paintedAt = now;
  paintedPhase = phaseNow();
  const html = models ? render(makeShared()) : '<div class="cartel medio"><p>Armando la kermés…</p></div>';
  if (html !== lastHtml) { lastHtml = html; panel.innerHTML = html; }
}

// --- Lo que pasa en la noche ---
function onNightEvent(e: string): void {
  if (!night || !stands) return;
  if (e === 'gira') { leaveStand(); spinWheel(night.gameId); sound.whoosh(); }
  else if (e === 'robo') { sound.steal(); shake = 0.3; }
  else if (e === 'cubre') sound.shield();
  else if (e === 'ensayo' || e === 'larga') {
    if (activeStand) activeStand.clear();
    activeStand = stands[night.gameId];
    table.forEach((s, i) => { (teamMats[i].uniforms.uTeam.value as THREE.Color).setHex(COLORS[s.look.color]); });
    activeStand.enter(night.game!);
    home = null;
    if (e === 'ensayo') nameTags = 0.4;
    if (e === 'larga') sound.go(); else { sound.whoosh(); sound.music(0); }
  } else if (e === 'fichas') {
    sound.end();
    night.rows.forEach((r, i) => { if (r.won) sound.coin(0.5 + i * 0.12); });
    night.rows.forEach((r) => {
      const d = dolls[night!.indexOf(r.id)];
      if (r.place === 0) { d.pose = d.pose === 'sentado' || d.pose === 'maneja' ? d.pose : 'festeja'; d.mood = 'festejo'; }
      else if (r.place === night!.rows.length - 1) { d.pose = d.pose === 'sentado' || d.pose === 'maneja' ? d.pose : 'triste'; d.mood = 'bronca'; } else d.mood = 'normal';
    });
    sound.cheer();
  } else if (e === 'lider') sound.leader();
  else if (e === 'premio') sound.prize();
  else if (e === 'podio') finishNight();
}

function finishNight(): void {
  if (!night) return;
  leaveStand();
  const people = table.map((s, i) => ({ id: s.id, name: s.name, tally: night!.seats[i].tally, look: s.look, bot: s.bot })).filter((p) => !p.bot);
  if (people.length && !demo) {
    const out = closeNight(saved, people);
    unlocks = out.unlocks;
    newChapter = out.newChapter;
    save(localStorage, saved);
    for (const s of table) if (!s.bot) s.stats = profileOf(saved, s.name).stats;
  }
  if (!demo) {
    const n = night;
    const hexa = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
    const mano = n.awards.find((a) => a.name === 'Mano de oro');
    const robos = n.seats.reduce((t, s) => t + s.tally.robos, 0);
    card = anotar({
      cuando: Date.now(), juego: 'kermes', coop: false, detalle: `Noche de ${n.rounds} puestos`,
      filas: n.standing().map((i, place) => ({ nombre: table[i].name, color: hexa(COLORS[table[i].look.color]), puesto: place + 1, valor: `${n.seats[i].chips} ${n.seats[i].chips === 1 ? 'ficha' : 'fichas'}`, bot: table[i].bot })),
      datos: [['Puestos', String(n.rounds)], ['Robos', String(robos)], ['Mano de oro', mano ? table[n.indexOf(mano.id)].name : '—']],
    }, 20);
  }
  sound.fanfare();
  sound.cheer();
  podiumT = 0;
}
let podiumT = 0;
let card: Partida | null = null;
/** Cuenta regresiva para mostrar el nombre sobre cada muñeco, una vez que el puesto los acomodó. */
let nameTags = 0;

let prizeKey = '';
const PRIZE_MODEL: Record<PrizeId, string> = { herradura: 'p_herradura', honda: 'p_honda', patito: 'pato', trompo: 'p_trompo', farol: 'p_farol', osito: 'p_osito' };
function showPrizes(offer: PrizeId[]): void {
  const key = offer.join();
  if (key === prizeKey || !models) return;
  prizeKey = key;
  for (const c of prizeItems.children.slice()) prizeItems.remove(c);
  const step = Math.min(1.25, 6.2 / Math.max(1, offer.length));
  offer.forEach((p, i) => {
    const mesh = new THREE.Mesh(models![PRIZE_MODEL[p]], world);
    mesh.position.set((i - (offer.length - 1) / 2) * step, 1.22, 0.6);
    mesh.scale.setScalar(p === 'patito' ? 1.2 : 1.6);
    prizeItems.add(mesh);
  });
}

// --- El cuadro ---
let time = 0;
let last = performance.now();
let acc = 0;
let lastLeft = 0;
let slow = 0;
let frames = 0;
let work = 0;
let fpsAt = last;
let fpsText = '';
const showFps = query.has('fps');
const fpsEl = document.createElement('div');
fpsEl.className = 'fps';
if (showFps) ui.appendChild(fpsEl);
const STEP = 1 / 60;
const CONFETTI = [0xe4a32b, 0xc9482f, 0xf1ede6, 0x3f6f9c, 0x4fd97a, 0xff7eb6];

const shouldDraw = wallRenderer(() => !showFps);
function frame(now: number): void {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000;
  last = now;
  const dt = Math.min(0.05, raw);
  time += dt;
  UNIFORMS.uTime.value = time;
  if (!models || !stands) { paint(); return; }

  // La noche avanza a paso fijo, así una pared lenta juega lo mismo que una rápida.
  if (night) {
    acc = Math.min(acc + dt, 0.1);
    while (acc >= STEP) {
      acc -= STEP;
      night.step(STEP);
      if (night.events.length) { const ev = night.events.splice(0); for (const e of ev) onNightEvent(e); }
      const game = night.game;
      if (game && activeStand && game.events.length) { const ev = game.events.splice(0); for (const e of ev) activeStand.event(game, e); }
    }
  }
  const phase = phaseNow();
  const list = seatsNow();
  const n = list.length;
  dolls.forEach((d, i) => {
    d.mesh.visible = i < n && (d.mesh.visible || !activeStand);
    if (i < n) d.setLook(list[i].look);
  });

  // Dónde está cada uno y a dónde mira la cámara.
  let dim = 1;
  if (phase === 'lobby') {
    gather(plaza, n, (i) => [(i - (n - 1) / 2) * 1.9, 0, 4.2 + Math.abs(i - (n - 1) / 2) * 0.25, 0], false, dt);
    aimAt(null, [0, 4.4, 15.5, 0, 2.9, 0]);
    list.forEach((s, i) => { if (s.bot && dolls[i].pose === 'quieto') dolls[i].pose = 'baila'; else if (!s.bot && dolls[i].pose === 'baila') dolls[i].pose = 'quieto'; });
  } else if (phase === 'spin' || phase === 'bet') {
    gather(plaza, n, besideWheel, false, dt);
    for (let i = 0; i < n; i++) if (dolls[i].pose === 'baila' || dolls[i].pose === 'festeja' || dolls[i].pose === 'triste') dolls[i].pose = 'quieto';
    aimAt(null, phase === 'spin' ? [0, 5, 15.5, 0, 3.6, -1.5] : [0, 5.4, 17, 0, 3, -1]);
  } else if ((phase === 'ensayo' || phase === 'play' || phase === 'score') && activeStand && night) {
    if (night.game && phase !== 'score') activeStand.update(night.game, dt, time);
    if (nameTags > 0 && (nameTags -= dt) <= 0) {
      table.forEach((s, i) => label(0, 0, 0, s.name, 'nombre', 5, dolls[i].mesh));
    }
    aimAt(activeStand.group, activeStand.cam);
    if (phase === 'score') dim = 0.5;
    if (phase === 'play') {
      const left = Math.ceil(night.left);
      if (left !== lastLeft && left <= 3 && left > 0) sound.count();
      lastLeft = left;
    }
  } else if (phase === 'prize' && night) {
    showPrizes(night.offer);
    const picker = night.picker === null ? -1 : night.indexOf(night.picker);
    gather(prizeStand, n, (i) => {
      if (i === picker) return [0, 0, 2.5, Math.PI];
      const side = i % 2 ? 1 : -1;
      return [side * (4.4 + (i >> 1) * 1.5), 0, 2.2 + (i >> 1) * 0.4, -side * 0.5];
    }, false, dt);
    for (let i = 0; i < n; i++) { if (dolls[i].pose === 'festeja' || dolls[i].pose === 'triste') dolls[i].pose = 'quieto'; dolls[i].mood = i === picker ? 'festejo' : 'normal'; }
    aimAt(prizeStand, [0, 4.8, 11.5, 0, 1.9, 0.5]);
  } else if (phase === 'podium' && night) {
    podiumT += dt;
    const order = night.standing();
    gather(podium, n, (i) => {
      const place = order.indexOf(i);
      if (place === 0) return [0, 1.6, 0, 0];
      if (place === 1) return [-1.9, 1.1, 0, 0.15];
      if (place === 2) return [1.9, 0.8, 0, -0.15];
      const k = place - 3;
      const side = k % 2 ? 1 : -1;
      return [side * (3.9 + (k >> 1) * 1.5), 0, 0.9, -side * 0.3];
    }, podiumT < 0.2, dt);
    order.forEach((i, place) => {
      dolls[i].pose = place === 0 ? 'festeja' : place < 3 ? 'baila' : place === n - 1 && n > 3 ? 'triste' : 'quieto';
      dolls[i].mood = place < 3 ? 'festejo' : place === n - 1 && n > 3 ? 'bronca' : 'normal';
    });
    aimAt(podium, [0, 4.4, 12.5, 0, 2.3, 0]);
    podium.getWorldPosition(tmp);
    if (Math.random() < dt * 14) burst(tmp.x + (Math.random() - 0.5) * 9, 8.5, tmp.z + (Math.random() - 0.5) * 3, 3, CONFETTI[(Math.random() * 6) | 0], 2.2, 3.4, true);
    if (chapter >= 7 && Math.random() < dt * 0.9) {
      burst(tmp.x + (Math.random() - 0.5) * 26, 13 + Math.random() * 6, tmp.z - 10 - Math.random() * 10, 44, CONFETTI[(Math.random() * 6) | 0], 9, 1.5);
      sound.firework();
    }
  }
  for (let i = 0; i < n; i++) dolls[i].update(dt, time);
  if (activeStand) activeStand.idle(dt, time);
  else for (let i = 0; i < standList.length; i++) standList[i].idle(dt, time);
  prizeItems.children.forEach((c, i) => { c.rotation.y = time * 0.8 + i; c.position.y = 1.22 + Math.abs(Math.sin(time * 2 + i)) * 0.08; });
  UNIFORMS.uDim.value += (dim - UNIFORMS.uDim.value) * Math.min(1, dt * 6);

  // La ruleta: frena sola y hace clac en cada gajo.
  if (wheelT < WHEEL_TIME) {
    wheelT += dt;
    const k = Math.min(1, wheelT / WHEEL_TIME);
    wheel.rotation.z = wheelFrom + (wheelTo - wheelFrom) * (1 - (1 - k) ** 3);
    const notch = Math.floor((wheel.rotation.z / TAU) * 12);
    if (notch !== lastNotch) { lastNotch = notch; sound.clack(); }
    if (k >= 1) { sound.land(); burst(0, 7.6, -1.4, 26, 0xffd58a, 5, 0.8); shake = 0.2; }
  } else if (phase === 'lobby') wheel.rotation.z += dt * 0.25;

  // Cámara: viaja suave de un lugar al otro, con un poco de temblor cuando algo pega.
  const k = 1 - Math.exp(-dt * 2.6);
  camPos.lerp(goalPos, k);
  camAim.lerp(goalAim, 1 - Math.exp(-dt * 3.4));
  shake = Math.max(0, shake - dt * 1.6);
  camera.position.copy(camPos);
  camera.position.x += (Math.random() - 0.5) * shake * 0.5;
  camera.position.y += (Math.random() - 0.5) * shake * 0.5 + Math.sin(time * 0.6) * 0.06;
  camera.lookAt(camAim);

  // Focos, chispas y papel picado.
  const px = (renderer.domElement.height / (2 * Math.tan((FOV * Math.PI) / 360)));
  lights.begin();
  confetti.begin();
  const count = (chapter >= 1 ? bulbs.length / 4 : garlandFrom);
  for (let i = 0; i < count; i++) {
    const c = BULB[bulbs[i * 4 + 3]];
    const tw = 0.75 + 0.25 * Math.sin(time * 3 + i * 1.7);
    lights.add(bulbs[i * 4], bulbs[i * 4 + 1], bulbs[i * 4 + 2], c[0] * tw, c[1] * tw, c[2] * tw, 0.9, 0.99);
  }
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.life -= dt;
    if (b.life <= 0) { bits[i] = bits[bits.length - 1]; bits.pop(); continue; }
    if (b.paper) { b.vy = Math.max(-1.6, b.vy - 3 * dt); b.vx += Math.sin(time * 5 + i) * dt * 2; }
    else b.vy -= 9 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    const a = Math.min(0.99, b.life / b.max + 0.1);
    if (b.paper) confetti.add(b.x, b.y, b.z, b.r, b.g, b.b, 0.28, 0.99);
    else lights.add(b.x, b.y, b.z, b.r * a, b.g * a, b.b * a, 0.42, 0.99);
  }
  lights.end(px);
  confetti.end(px);

  if (shouldDraw(now, phase === 'lobby' && !showFps)) renderer.render(scene, camera);

  // Los textos que flotan siguen a su lugar en el mundo.
  const sx = 1280;
  const sy = uiH;
  for (const f of floatPool) {
    if (f.t >= f.life) { if (f.el.style.display !== 'none') f.el.style.display = 'none'; continue; }
    f.t += dt;
    if (f.follow) { f.follow.getWorldPosition(tmp); tmp.y += 2.5; } else tmp.set(f.x, f.y + f.t * 1.1, f.z);
    tmp.project(camera);
    const pop = Math.min(1, f.t * 8);
    f.el.style.transform = `translate(${((tmp.x + 1) / 2) * sx}px,${((1 - tmp.y) / 2) * sy}px) scale(${0.5 + pop * 0.5})`;
    f.el.style.opacity = String(Math.min(1, (f.life - f.t) * 4));
  }

  paint();
  broadcast();

  // Si la pared no llega, se dibuja con menos puntos antes que con menos cuadros.
  frames++;
  work += performance.now() - now;
  if (raw > 0.024) slow++;
  if (now - fpsAt >= 1000) {
    fpsText = `${frames} cps · ${(work / Math.max(1, frames)).toFixed(1)} ms · ${renderer.info.render.calls} llamadas · ${renderer.info.render.triangles} tri · x${scale.toFixed(2)}`;
    if (showFps) fpsEl.textContent = fpsText;
    if (!query.has('px') && slow > frames * 0.5 && scale > 0.5) { scale = Math.max(0.5, scale - 0.1); renderer.setPixelRatio(scale); renderer.setSize(innerWidth, innerHeight, false); }
    // Se anota recién con la partida andando: lo que se bajó durante la carga solo queda si hizo falta sostenerlo.
    if (scale < proven && performance.now() > 15000) { proven = scale; try { localStorage.setItem(SHARP, String(scale)); } catch { /* sin almacenamiento */ } }
    frames = 0; slow = 0; work = 0; fpsAt = now;
  }
}

loadAssets(renderer.capabilities.maxTextureSize, legacy).then((m) => {
  buildWorld(m);
  if (demo) {
    settings.bots = Math.max(2, Math.min(8, Number(query.get('n')) || 4));
    if (!query.has('sala')) startNight();
  }
  (window as unknown as Record<string, unknown>).kermes = { get night() { return night; }, start: startNight, lobby: toLobby, get fps() { return fpsText; }, saved };
}).catch((err) => { panel.innerHTML = `<div class="cartel medio"><p>No se pudo armar la kermés: ${esc(String(err))}</p></div>`; });
requestAnimationFrame(frame);
addEventListener('pointerdown', () => ambient(), { once: true });
