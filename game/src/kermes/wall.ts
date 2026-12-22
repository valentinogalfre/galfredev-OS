/**
 * La pared de Noche de Kermés: la sala, los asientos y el cuadro a cuadro.
 * La noche corre en night.ts, el mundo está en plaza.ts y lo que se lee, en carteles.ts. Los celulares solo mandan lo que tocan.
 */
import './wall.css';
import * as THREE from 'three';
import { anotar, soltar } from '../historial/compartir';
import type { Partida } from '../historial/registro';
import { connect } from '../net/link';
import { esc } from '../pared/lamina';
import { qrSvg } from '../pared/qr';
import { wallRenderer } from '../render/meter';
import { isLegacyDevice } from '../wall-resolution';
import { Carteles } from './carteles.ts';
import { Night } from './night.ts';
import { Plaza } from './plaza.ts';
import { closeNight, load, profileOf, save, type Saved } from './progress.ts';
import {
  COLORS, FLASHES, GAMES, LENGTHS, MAX_PLAYERS, chapterAt, cleanLook, cosmeticsOf, emptyStats, lengthOf, standsIn, toWire,
  type Command, type FromRoom, type GameId, type Look, type Mine, type NightLength, type Phase, type RosterEntry, type Seat, type Shared, type Stats, type Unlock,
} from './protocol.ts';
import { Sound, type Theme } from './sound.ts';

const query = new URLSearchParams(location.search);
const hash = new URLSearchParams(location.hash.slice(1));
const secret = hash.get('s') ?? '';
const qr = qrSvg(hash.get('qr') ?? '', '#fff4e0', '#2a1420');
const demo = query.has('demo');

// --- La pantalla ---
const canvas = document.getElementById('escena') as HTMLCanvasElement;
// Lo que este proyector aguantó la vez pasada: así no arranca cada partida a los tirones hasta volver a bajar.
const legacy = isLegacyDevice();
const SHARP = 'gd.kermes.nitidez';
let proven = ((): number => { try { return Number(localStorage.getItem(SHARP)) || (legacy ? 0.85 : 1); } catch { return legacy ? 0.85 : 1; } })();
// El suavizado de bordes solo se puede elegir al arrancar, y en GPUs chicas cuadruplica el consumo del framebuffer.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: query.has('aa') ? query.get('aa') !== '0' : (!legacy && proven >= 1), precision: legacy ? 'mediump' : 'highp', powerPreference: 'high-performance' });
let scale = Number(query.get('px')) || Math.min(legacy ? 0.85 : 1, window.devicePixelRatio || 1, proven);
renderer.setPixelRatio(scale);
renderer.setClearColor(0x241f52);
const ui = document.createElement('div');
ui.id = 'ui';
document.body.appendChild(ui);
const floats = document.createElement('div');
ui.appendChild(floats);
const signs = new Carteles(ui);
const cut = document.createElement('div');
cut.className = 'corte';
cut.textContent = 'Se cortó la sala. Volviendo a conectar…';
ui.appendChild(cut);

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

const plaza = new Plaza({ layer: floats, sound, legacy, who: (seat) => { const s = seatsNow()[seat]; return { color: COLORS[(s ? s.look.color : seat) % COLORS.length], bot: !s || s.bot }; } });
let uiH = 720;
function fit(): void {
  uiH = (innerHeight * 1280) / innerWidth;
  plaza.camera.aspect = innerWidth / innerHeight;
  plaza.camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
  // Cambiar el tamaño borra el cuadro: se dibuja en el acto para que no parpadee.
  if (plaza.ready) renderer.render(plaza.scene, plaza.camera);
  ui.style.transform = `scale(${innerWidth / 1280})`;
  ui.style.height = `${uiH}px`;
}
addEventListener('resize', fit);
fit();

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
const BOT_NAMES = ['Don Anselmo', 'La Tota', 'Rulo', 'Chiche', 'La Negra', 'Pocho', 'Mecha', 'Titi'];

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
  if (p === 'lobby' || p === 'spin' || p === 'bet' || p === 'podium') sound.music(0.3);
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
    phase: phaseNow(), lead: leadId, length: settings.length, bots: settings.bots, plan: night ? night.plan : lengthOf(settings.length).plan, step: night ? night.at : 0,
    final: night ? night.final : false, flash: night ? night.flash : false, game: night && night.phase !== 'spin' ? night.gameId : null, left: night ? Math.ceil(night.left) : 0, seats,
    rows: night ? night.rows : [], chooser: night && night.phase === 'spin' ? night.chooser : null, choices: night && night.phase === 'spin' ? night.choices : [],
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
  const order = night ? night.standing() : [], live = !!night && (night.phase === 'play' || night.phase === 'ensayo');
  seatsNow().forEach((s, i) => {
    if (s.bot) return;
    const n = night ? night.seats[i] : null;
    const game = night && night.game;
    const buzz = game ? game.buzz[i] : 0;
    if (game) game.buzz[i] = 0;
    const mine: Mine = {
      look: s.look, ready: n ? n.ready : false, alive: game ? game.alive[i] : true, row: sh.rows.find((r) => r.id === s.id) || null,
      awards: sh.awards.filter((a) => a.id === s.id), unlock: (unlocks.find((u) => u.id === s.id) || { names: [] }).names, place: Math.max(0, order.indexOf(i)),
      prizes: n ? n.prizes : [], offer: n ? n.offer : [], bet: n ? n.bet : 0, used: n ? n.used : null, stats: s.stats, buzz, hud: live && game ? game.hud(i) : '', now: live && game ? game.now(i) : '',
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
  const here = lastRoster.filter((e) => e.on && slots.has(e.id));
  // Manda quien abrió la kermés desde su control; si no está, el que llegó primero.
  const next = here.find((e) => e.boss) || here[0];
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
      if (night) for (const s of slots.values()) {
        night.present(s.id, s.on);
        // El que llega con la noche empezada entra en el próximo puesto.
        if (s.on && night.indexOf(s.id) < 0) night.join({ id: s.id, name: s.name, bot: false, knows: Object.keys(s.stats.plays) });
      }
      lastRoster = roster;
      const lead = roster.find((e) => e.id === leadId);
      // Si el que manda perdió la señal un momento, se lo espera: no pierde el mando por un corte de wifi.
      if (lead && slots.has(lead.id) && !lead.on) { if (!leadGoneAt) leadGoneAt = performance.now(); } else { leadGoneAt = 0; if (!lead || !slots.has(lead.id)) passLead(); }
      broadcast(true);
    } else if (msg.t === 'in') {
      if (night) night.input(msg.id, msg.x, msg.y, !!msg.n, !!msg.m);
    } else if (msg.t === 'cmd') handleCommand(msg.id, msg.d);
  },
  (up) => { document.body.classList.toggle('sin-sala', !up && !demo); if (up) lastAll = ''; },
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
  if (cmd.a === 'wear' && slot && !night) {
    // El celular elige tocando: se respeta solo si el color está libre o la cosa ya es suya.
    if (cmd.part === 'color') {
      const c = Math.floor(Number(cmd.id));
      const taken = Array.from(slots.values()).some((s) => s !== slot && s.look.color === c);
      if (c >= 0 && c < COLORS.length && !taken) slot.look = { ...slot.look, color: c };
    } else {
      const item = cosmeticsOf(cmd.part).find((c) => c.id === cmd.id);
      if (item && item.got(slot.stats)) slot.look = { ...slot.look, [cmd.part]: item.id };
    }
    const doll = plaza.dolls[seatsNow().indexOf(slot)];
    if (doll) doll.hop = 1;
    sound.ready();
  } else if (cmd.a === 'length' && isLead && !night) { settings.length = cycle(LENGTHS.map((l) => l.id), settings.length, d); keep(); }
  else if (cmd.a === 'bots' && isLead && !night) { settings.bots = Math.max(0, Math.min(7, settings.bots + d)); keep(); }
  else if (cmd.a === 'volume' && isLead) { settings.volume = Math.max(0, Math.min(10, settings.volume + d)); sound.setVolume(settings.volume / 10); sound.count(); keep(); }
  else if (cmd.a === 'start' && isLead && !night) startNight();
  else if (cmd.a === 'lobby' && isLead && night) toLobby();
  else if (cmd.a === 'close' && isLead) leave();
  else if (cmd.a === 'skip' && isLead && night) night.skip();
  else if (night) {
    const before = night.seats[night.indexOf(id)];
    const was = before ? before.ready : false;
    night.command(id, cmd);
    if (before && before.ready && !was && cmd.a === 'bet') { sound.ready(); const doll = plaza.dolls[night.indexOf(id)]; if (doll) { doll.hop = 1; doll.mood = 'guino'; } }
  }
  broadcast(true);
}

function leave(): void {
  const host = (window as unknown as { CarreraHost?: { exit?: () => void } }).CarreraHost;
  if (host && host.exit) host.exit(); else history.back();
}

function startNight(): void {
  if (!plaza.ready) return;
  table = seatsNow();
  if (table.length < 2) return;
  const forced = query.get('juego') as GameId | null, plan = query.get('plan') || (FLASHES.some((g) => g.id === forced) ? 'rp' : lengthOf(settings.length).plan);
  const next = new Night(table.map((s) => ({ id: s.id, name: s.name, bot: s.bot, knows: Object.keys(s.stats.plays) })), plan, (Math.random() * 1e9) | 0);
  if (forced && [...GAMES, ...FLASHES].some((g) => g.id === forced)) { next.force = forced; next.at = -1; next.events.length = 0; next.nextStep(); }
  night = next;
  card = null;
  soltar();
  unlocks = [];
  newChapter = -1;
  sound.whoosh();
}

function toLobby(): void {
  plaza.leave();
  card = null;
  soltar();
  night = null;
  table = [];
  unlocks = [];
  newChapter = -1;
  for (const s of slots.values()) s.stats = profileOf(saved, s.name).stats;
  chapter = chapterAt(saved.nights);
  plaza.dress(chapter);
  ambient();
}

/** El control del proyector alcanza para arrancar, seguir y salir, aunque no haya ningún celular. */
(window as unknown as { carreraKey: (k: string) => boolean }).carreraKey = (k) => {
  if (k === 'ok') { if (!night) startNight(); else if (night.phase === 'podium') toLobby(); return true; }
  if (k === 'back') { if (night) toLobby(); else leave(); return true; }
  return false;
};

// --- Lo que pasa en la noche ---
/** Con qué música se juega cada puesto. Los que no están se juegan escuchando: el pregonero, el bombo o la rueda. */
const MUSIC: Partial<Record<GameId, Theme>> = { latas: 'galope', chocadores: 'galope', sapo: 'galope', patos: 'galope', bomba: 'galope', sortija: 'feria', globo: 'galope', tortazo: 'galope', cuantos: 'feria' };
function onNightEvent(e: string): void {
  if (!night) return;
  if (e === 'gira') { plaza.leave(); ambient(); plaza.spinTo(night.gameId); sound.whoosh(); }
  else if (e === 'entra') {
    // Alguien ocupó un asiento: la mesa se rearma en el orden de la noche.
    const old = table;
    table = night.seats.map((s) => old.find((t) => t.id === s.id) || slots.get(s.id) || { id: s.id, name: s.name, look: cleanLook(undefined, emptyStats(), 0), stats: emptyStats(), on: true, bot: s.bot });
    sound.arrive();
  } else if (e === 'robo') { sound.steal(); plaza.shake = 0.3; }
  else if (e === 'cubre') sound.shield();
  else if (e === 'relampago' || e === 'puesto') {
    if (e === 'relampago') { plaza.leave(); sound.flash(); }
    sound.music(0);
    if (night.game) plaza.open(night.gameId, night.game, table.map((s) => COLORS[s.look.color]));
    if (e === 'puesto') sound.whoosh();
  } else if (e === 'listos') { plaza.names(table.map((s) => s.name)); lastLeft = 0; }
  else if (e === 'larga') { sound.go(); const theme = MUSIC[night.gameId]; if (theme) sound.music(0.2, theme); }
  else if (e === 'fichas') {
    sound.music(0);
    sound.end();
    const sitting = (p: string) => p === 'sentado' || p === 'maneja';
    night.rows.forEach((r, i) => {
      if (r.won) sound.coin(0.5 + i * 0.12);
      const d = plaza.dolls[night!.indexOf(r.id)], last = r.place === night!.rows.length - 1;
      if (r.place === 0) { if (!sitting(d.pose)) d.pose = 'festeja'; d.mood = 'festejo'; }
      else if (last) { if (!sitting(d.pose)) d.pose = 'triste'; d.mood = 'bronca'; } else d.mood = 'normal';
    });
    sound.cheer();
  } else if (e === 'lider') sound.leader();
  else if (e === 'premio') sound.prize();
  else if (e === 'podio') finishNight();
}

let card: Partida | null = null;
function finishNight(): void {
  if (!night) return;
  plaza.leave();
  const n = night;
  if (!demo) {
    // Solo cuenta para el perfil quien estaba jugando con su celular.
    const people = table.map((s, i) => ({ id: s.id, name: s.name, tally: n.seats[i].tally, look: s.look, bot: s.bot })).filter((p) => !p.bot);
    if (people.length) {
      const out = closeNight(saved, people);
      unlocks = out.unlocks;
      newChapter = out.newChapter;
      save(localStorage, saved);
      for (const s of table) if (!s.bot) s.stats = profileOf(saved, s.name).stats;
    }
    const hexa = (c: number) => `#${c.toString(16).padStart(6, '0')}`, best = n.awards.find((a) => a.name === 'Mano de oro');
    const stands = standsIn(n.plan);
    card = anotar({
      cuando: Date.now(), juego: 'kermes', coop: false, detalle: `Noche de ${stands} puestos`,
      filas: n.standing().map((i, place) => ({ nombre: table[i].name, color: hexa(COLORS[table[i].look.color]), puesto: place + 1, valor: `${n.seats[i].chips} ${n.seats[i].chips === 1 ? 'ficha' : 'fichas'}`, bot: table[i].bot })),
      datos: [['Puestos', String(stands)], ['Robos', String(n.seats.reduce((t, s) => t + s.tally.robos, 0))], ['Mano de oro', best ? table[n.indexOf(best.id)].name : '—']],
    }, 20);
  }
  ambient();
  sound.fanfare();
  sound.cheer();
}

// --- El cuadro ---
let last = performance.now();
let acc = 0;
let lastLeft = 0;
let slow = 0;
let frames = 0;
let work = 0;
let fpsAt = last;
let fpsText = '';
let paintedAt = 0;
let paintedPhase = '';
const showFps = query.has('fps');
const fpsEl = document.createElement('div');
fpsEl.className = 'fps';
if (showFps) ui.appendChild(fpsEl);
const STEP = 1 / 60;
const shouldDraw = wallRenderer(() => !showFps);

/** La pantalla se rearma diez veces por segundo, o en el acto si cambió la fase. */
function paint(now: number, sign: string | null): void {
  const phase = phaseNow();
  if (now - paintedAt < 100 && paintedPhase === phase + (sign || '')) return;
  paintedAt = now;
  paintedPhase = phase + (sign || '');
  if (!plaza.ready) { signs.say('Armando la kermés…'); return; }
  signs.paint(makeShared(), {
    nights: saved.nights, qr, sign, order: night ? night.standing() : seatsNow().map((_, i) => i), fresh: !!night && night.fresh, spent: night ? night.span - night.left : 0,
  });
}

function frame(now: number): void {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000;
  last = now;
  const dt = Math.min(0.05, raw);
  if (!plaza.ready) { paint(now, null); return; }

  // La noche avanza a paso fijo, así una pared lenta juega lo mismo que una rápida.
  if (night) {
    acc = Math.min(acc + dt, 0.1);
    while (night && acc >= STEP) {
      acc -= STEP;
      night.step(STEP);
      if (night.events.length) { const ev = night.events.splice(0); for (const e of ev) onNightEvent(e); }
      const game = night.game;
      if (game && plaza.active && game.events.length) { const ev = game.events.splice(0); for (const e of ev) plaza.active.event(game, e); }
    }
  }
  const phase = phaseNow(), list = seatsNow(), n = list.length;
  plaza.dolls.forEach((d, i) => {
    d.mesh.visible = i < n && (d.mesh.visible || !plaza.active);
    if (i < n) d.setLook(list[i].look);
  });

  let sign: string | null = null;
  const playing = phase === 'listos' || phase === 'ensayo' || phase === 'play' || phase === 'score';
  if (phase === 'lobby') plaza.stageFor('sala', n, dt, { bots: list.map((s) => s.bot) });
  else if (phase === 'podium' && night) plaza.stageFor('podio', n, dt, { order: night.standing() });
  else if (playing && plaza.active && night) {
    if (night.game && phase !== 'score') {
      plaza.active.update(night.game, dt, plaza.time);
      if (phase !== 'listos') sign = plaza.active.sign(night.game);
    }
    plaza.stageFor('puesto', n, dt, { dim: phase === 'score' });
    // La cuenta: antes de largar y en los últimos tres segundos.
    const left = Math.ceil(night.left);
    if ((phase === 'listos' && !night.flash) || (phase === 'play' && left <= 3)) { if (left !== lastLeft && left > 0) sound.count(); lastLeft = left; }
  } else plaza.stageFor('ruleta', n, dt);

  plaza.update(dt, n, phase === 'lobby', renderer.domElement.height);
  if (shouldDraw(now, phase === 'lobby' && !showFps)) renderer.render(plaza.scene, plaza.camera);
  plaza.overlay(dt, uiH);
  paint(now, sign);
  broadcast();

  // Si la pared no llega, se dibuja con menos puntos antes que con menos cuadros.
  frames++;
  work += performance.now() - now;
  if (raw > 0.024) slow++;
  if (now - fpsAt >= 1000) {
    fpsText = `${frames} cps · ${(work / Math.max(1, frames)).toFixed(1)} ms · ${renderer.info.render.calls} llamadas · ${renderer.info.render.triangles} tri · x${scale.toFixed(2)}`;
    if (showFps) fpsEl.textContent = fpsText;
    if (!query.has('px') && slow > frames * 0.5 && scale > 0.5) { scale = Math.max(0.5, scale - 0.1); renderer.setPixelRatio(scale); fit(); }
    // Se anota recién con la partida andando: lo que se bajó durante la carga solo queda si hizo falta sostenerlo.
    if (scale < proven && performance.now() > 15000) { proven = scale; try { localStorage.setItem(SHARP, String(scale)); } catch { /* sin almacenamiento */ } }
    frames = 0; slow = 0; work = 0; fpsAt = now;
  }
}

plaza.build(renderer.capabilities.maxTextureSize).then(() => {
  plaza.dress(query.has('capitulo') ? Number(query.get('capitulo')) : chapter);
  if (demo) {
    settings.bots = Math.max(2, Math.min(8, Number(query.get('n')) || 4));
    if (!query.has('sala')) startNight();
  }
  (window as unknown as Record<string, unknown>).kermes = { get night() { return night; }, start: startNight, lobby: toLobby, snap: () => plaza.snap(), get fps() { return fpsText; }, saved };
}).catch((err) => { signs.say(`No se pudo armar la kermés: ${esc(String(err))}`); });
requestAnimationFrame(frame);
addEventListener('pointerdown', () => ambient(), { once: true });
