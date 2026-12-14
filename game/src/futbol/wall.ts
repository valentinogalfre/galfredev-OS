import { wallRenderer } from '../render/meter';
import { FrameGovernor, SHARP_STEPS, isLegacyDevice, recallStep, rememberStep } from '../wall-resolution';
import './wall.css';
import logoUrl from '../../../app/src/main/assets/remote/logo.svg';
import { connect } from '../net/link';
import { SPONSORS, drawSponsorBoard, onGalleryReady } from '../sponsors';
import { BALL, FIELDS, Match, PLAYER, TICK, type Disc, type Field } from './sim';
import { GOALS, KITS, MINUTES, TEMPOS, cleanAvatar, type Command, type FromRoom, type Phase, type Seat, type Shared, type Team, type Wish } from './protocol';
import { Whistle } from './sound';
import { anotar, soltar } from '../historial/compartir';
import { tiempo, type Partida } from '../historial/registro';

const hash = new URLSearchParams(location.hash.slice(1));
const secret = hash.get('s') ?? '';
const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;
const esc = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** El QR llega ya calculado por el launcher: lado, guion y los módulos en hexadecimal, fila por fila. */
function qrSvg(code: string): string {
  const [side, bits] = code.split('-'), n = Number(side);
  if (!n || !bits) return '';
  let path = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      if ((parseInt(bits[i >> 2], 16) >> (3 - (i & 3))) & 1) path += `M${x + 4} ${y + 4}h1v1h-1z`;
    }
  }
  return `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#f1ede6"/><path d="${path}" fill="#111111"/></svg>`;
}

// ---- La sala ----

interface Person extends Seat { joined: number; gone: number }
const people = new Map<number, Person>();
const inputs = new Map<number, { x: number; y: number; k: boolean }>();
const room = { field: 1, minutes: 1, goals: 0, tempo: 0, kits: [0, 1] as [number, number] };
let phase: Phase = 'lobby';
let paused = false;
let match: Match | null = null;
let last: Shared['last'] = null;
let card: Partida | null = null;
let scorers: { team: 0 | 1; name: string; own: boolean }[] = [];
let saveCounts = new Map<string, number>();
let kickCounts = new Map<string, number>();
let lastClockTick = -1;
let order = 0;

const seated = () => Array.from(people.values()).sort((a, b) => a.joined - b.joined);
const lead = () => seated().find((p) => p.on) ?? null;
const field = (): Field => FIELDS[room.field];

/** El que entra va al equipo con menos gente; si están parejos, a la izquierda. */
function emptier(): 0 | 1 {
  let left = 0, right = 0;
  for (const p of people.values()) if (p.on) p.team === 0 ? left++ : p.team === 1 ? right++ : 0;
  return right < left ? 1 : 0;
}

function place(p: Person): void {
  if (!match) return;
  if (p.on && p.team !== 2) {
    if (match.players.get(p.id)?.team !== p.team) match.add(p.id, p.team);
  } else match.remove(p.id);
}

function onRoster(list: { id: number; name: string; on: boolean }[]): void {
  const here = new Set(list.map((p) => p.id));
  for (const id of Array.from(people.keys())) {
    if (!here.has(id)) {
      people.delete(id);
      inputs.delete(id);
      match?.remove(id);
    }
  }
  for (const seat of list) {
    let p = people.get(seat.id);
    if (!p) {
      p = { id: seat.id, name: seat.name, team: emptier(), avatar: cleanAvatar(seat.name) || '?', on: seat.on, joined: order++, gone: seat.on ? 0 : Date.now() };
      p.avatar = cleanAvatar(Array.from(seat.name)[0] ?? '?');
      people.set(seat.id, p);
    }
    if (p.on && !seat.on) p.gone = Date.now();
    p.on = seat.on;
    p.name = seat.name;
    place(p);
  }
  changed();
}

function start(): void {
  const tempo = TEMPOS[room.tempo];
  match = new Match(field(), MINUTES[room.minutes] * 60 * 60, GOALS[room.goals], tempo.speed, tempo.kick);
  for (const p of people.values()) place(p);
  match.reset();
  phase = 'play';
  paused = false;
  card = null;
  soltar();
  last = null;
  scorers = [];
  saveCounts = new Map();
  kickCounts = new Map();
  lastClockTick = -1;
  drawField();
  sound.whistle();
  changed();
}

function stop(): void {
  phase = 'lobby';
  paused = false;
  card = null;
  soltar();
  match = null;
  changed();
}

function exit(): void {
  const bridge = (window as unknown as { CarreraHost?: { exit?: () => void } }).CarreraHost;
  if (bridge && bridge.exit) bridge.exit();
  else history.back();
}

const turn = (i: number, d: number, n: number) => (i + d + n) % n;

function onCommand(id: number, d: Command | Wish): void {
  const p = people.get(id);
  if (!p || !d || typeof d !== 'object') return;
  if (d.a === 'team') {
    if (d.team === 0 || d.team === 1 || d.team === 2) p.team = d.team;
    place(p);
    return changed();
  }
  if (d.a === 'avatar') {
    p.avatar = cleanAvatar(String(d.v)) || p.avatar;
    return changed();
  }
  if (lead()?.id !== id) return;
  const step = (d as { d?: number }).d === -1 ? -1 : 1;
  switch (d.a) {
    case 'field': if (phase !== 'play') room.field = turn(room.field, step, FIELDS.length); drawField(); break;
    case 'time': if (phase !== 'play') room.minutes = turn(room.minutes, step, MINUTES.length); break;
    case 'goals': if (phase !== 'play') room.goals = turn(room.goals, step, GOALS.length); break;
    case 'tempo': if (phase !== 'play') room.tempo = turn(room.tempo, step, TEMPOS.length); break;
    case 'kit': {
      const team = d.team === 1 ? 1 : 0, other = room.kits[1 - team];
      let next = turn(room.kits[team], step, KITS.length);
      if (next === other) next = turn(next, step, KITS.length);
      room.kits[team] = next;
      drawField();
      break;
    }
    case 'shuffle': {
      const playing = seated().filter((q) => q.on && q.team !== 2);
      for (let i = playing.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1)), t = playing[i];
        playing[i] = playing[j];
        playing[j] = t;
      }
      playing.forEach((q, i) => { q.team = (i % 2) as Team; place(q); });
      break;
    }
    case 'start': start(); return;
    case 'stop': stop(); return;
    case 'pause': if (phase === 'play') paused = !paused; break;
    case 'exit': exit(); return;
  }
  changed();
}

function receive(message: FromRoom): void {
  if (message.t === 'roster') onRoster(message.players);
  else if (message.t === 'in') {
    const input = { x: +message.x || 0, y: +message.y || 0, k: !!message.k };
    inputs.set(message.id, input);
  } else if (message.t === 'cmd') onCommand(message.id, message.d);
}

let sentText = '';
let dirty = true;
function changed(): void {
  dirty = true;
}

function shared(): Shared {
  return {
    phase, paused,
    field: field().name,
    minutes: MINUTES[room.minutes],
    goals: GOALS[room.goals],
    tempo: TEMPOS[room.tempo].name,
    kits: [room.kits[0], room.kits[1]],
    players: seated().map(({ id, name, team, avatar, on }) => ({ id, name, team, avatar, on })),
    score: match ? [match.score[0], match.score[1]] : [0, 0],
    clock: match ? match.clock : MINUTES[room.minutes] * 60,
    overtime: !!match && match.overtime,
    lead: lead()?.id ?? null,
    last,
    winner: phase === 'over' && match ? match.winner : null,
    card: phase === 'over' ? card : null,
  };
}

function share(force = false): void {
  const d = shared(), text = JSON.stringify(d);
  if (!force && text === sentText) return;
  sentText = text;
  link.send({ t: 'all', d });
  paintBoard(d);
}

/** Fuera del partido, el que se fue hace rato deja su lugar: la lista muestra a los que están. */
const GONE_MS = 45000;
setInterval(() => {
  if (phase === 'play') return;
  const now = Date.now();
  for (const p of people.values()) if (!p.on && p.gone && now - p.gone > GONE_MS) link.send({ t: 'drop', id: p.id });
}, 5000);

const link = connect<FromRoom>(() => ({ t: 'host', secret }), receive, (up) => {
  document.body.classList.toggle('offline', !up);
  if (up) share(true);
});

// ---- La pared ----

const sound = new Whistle();
const canvas = document.getElementById('cancha') as HTMLCanvasElement;
const ctx = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
const back = document.createElement('canvas');
const logo = new Image();
logo.onload = () => drawField();
logo.src = logoUrl;

document.body.insertAdjacentHTML('beforeend', `
  <div id="oro"></div>
  <div id="flash"></div>
  <header id="marcador"></header>
  <section id="sala" class="lamina"></section>
  <div id="gol"><b>¡GOOOOL!</b><span></span><em></em></div>
  <div id="aviso"><b></b><span></span></div>
  <div id="pausa" class="lamina chica"><b>PAUSA</b><span>El que lidera la sala la saca desde el celular</span></div>
  <div id="fuera">Se cortó la sala. Volviendo a conectar…</div>`);
const board = document.getElementById('marcador') as HTMLElement;
const lobby = document.getElementById('sala') as HTMLElement;
const goalBanner = document.getElementById('gol') as HTMLElement;
const calloutBanner = document.getElementById('aviso') as HTMLElement;
const flashEl = document.getElementById('flash') as HTMLElement;
const oroEl = document.getElementById('oro') as HTMLElement;
const pauseBanner = document.getElementById('pausa') as HTMLElement;
const qrCode = qrSvg(hash.get('qr') ?? '');

let view = { scale: 1, cx: 0, cy: 0, dpr: 1, w: 0, h: 0 };

const legacy = isLegacyDevice();
const governor = new FrameGovernor(recallStep('futbol'));
function layout(): void {
  const w = window.innerWidth, h = window.innerHeight;
  const maxW = legacy ? 1280 : 1920;
  const dpr = Math.min(window.devicePixelRatio || 1, legacy ? 1.5 : 2, maxW / Math.max(1, w)) * SHARP_STEPS[governor.step];
  canvas.width = back.width = Math.round(w * dpr);
  canvas.height = back.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  view = { scale: 1, cx: w / 2, cy: h * 0.54, dpr, w, h };
  drawField();
}

function fit(f: Field): void {
  const top = view.h * 0.12, room = view.h - top - view.h * 0.03;
  view.scale = Math.min((view.w * 0.96) / (2 * (f.w + f.depth + f.margin * 0.4)), room / (2 * (f.h + f.margin * 0.6)));
  view.cy = top + room / 2;
}

function world(c: CanvasRenderingContext2D, shake = { x: 0, y: 0 }): void {
  const k = view.scale * view.dpr;
  c.setTransform(k, 0, 0, k, (view.cx + shake.x) * view.dpr, (view.cy + shake.y) * view.dpr);
}

/** Lo que no se mueve, dibujado una vez: el pasto, las líneas, los arcos con los colores de cada equipo. */
function drawField(): void {
  const f = field(), c = back.getContext('2d') as CanvasRenderingContext2D;
  if (!back.width) return;
  fit(f);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#111111';
  c.fillRect(0, 0, back.width, back.height);
  world(c);
  const ow = f.w + f.margin, oh = f.h + f.margin;
  c.fillStyle = '#1f5e3a';
  roundRect(c, -ow, -oh, ow * 2, oh * 2, 18);
  c.fill();
  // Vallas de sponsors tech/IA alrededor del estadio (pintadas una vez en el fondo: 0 FPS).
  c.fillStyle = '#19472e';
  for (const side of [-1, 1]) for (let i=0;i<28;i++) {
    const x = (i-13.5)*f.w/16, y = side*(oh-4) + (i%3)-1;
    c.beginPath(); c.arc(x,y-2,2.2,0,Math.PI*2); c.fill();
    c.fillRect(x-3,y,6,3);
  }
  const boardCount = 6, bw = (f.w * 1.92) / boardCount, bh = Math.max(18, f.margin * 0.44);
  for (let i = 0; i < boardCount; i++) {
    const bx = -f.w * 0.96 + i * bw + 4;
    drawSponsorBoard(c, SPONSORS[i % SPONSORS.length], bx, -f.h - bh - 8, bw - 8, bh, 0.92);
    drawSponsorBoard(c, SPONSORS[(i + boardCount) % SPONSORS.length], bx, f.h + 8, bw - 8, bh, 0.92);
  }
  const stripes = 10, sw = (f.w * 2) / stripes;
  for (let i = 0; i < stripes; i++) {
    c.fillStyle = i % 2 ? '#276744' : '#225f3e';
    c.fillRect(-f.w + i * sw, -f.h, sw + 0.5, f.h * 2);
  }
  // El desgaste y las marcas se pintan sobre la misma capa cacheada del césped.
  let seed = 43;
  c.fillStyle = 'rgba(216,245,182,.09)';
  for (let i = 0; i < 950; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = (seed / 4294967296 * 2 - 1) * (f.w - 4);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const y = (seed / 4294967296 * 2 - 1) * (f.h - 4);
    c.fillRect(x, y, 3, 1.5);
  }
  c.strokeStyle = '#dcead8';
  c.lineWidth = 3.5;
  c.strokeRect(-f.w, -f.h, f.w * 2, f.h * 2);
  c.beginPath();
  c.moveTo(0, -f.h);
  c.lineTo(0, f.h);
  c.stroke();
  c.beginPath();
  c.arc(0, 0, f.circle, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = 'rgba(241,237,230,0.85)';
  c.beginPath();
  c.arc(0, 0, 4, 0, Math.PI * 2);
  c.fill();
  const box = f.goal + f.h * 0.3, deep = f.w * 0.22;
  for (const side of [-1, 1]) {
    c.strokeRect(side < 0 ? -f.w : f.w - deep, -box, deep, box * 2);
    const inner = deep * 0.34, goalBox = f.goal * 0.77;
    c.strokeRect(side < 0 ? -f.w : f.w - inner, -goalBox, inner, goalBox * 2);
    c.beginPath();
    for (const end of [-1, 1]) {
      const angle = side < 0 ? (end < 0 ? 0 : -Math.PI / 2) : (end < 0 ? Math.PI / 2 : Math.PI);
      c.moveTo(side * f.w + Math.cos(angle) * 12, end * f.h + Math.sin(angle) * 12);
      c.arc(side * f.w, end * f.h, 12, angle, angle + Math.PI / 2);
    }
    c.stroke();
    c.beginPath();
    c.arc(side * (f.w - deep * 0.72), 0, 3, 0, Math.PI * 2);
    c.fill();
  }
  for (const team of [0, 1] as const) {
    const side = team === 0 ? -1 : 1, kit = KITS[room.kits[team]], x = side * f.w;
    c.fillStyle = 'rgba(17,17,17,0.45)';
    c.fillRect(side < 0 ? x - f.depth : x, -f.goal, f.depth, f.goal * 2);
    c.strokeStyle = 'rgba(241,237,230,0.22)';
    c.lineWidth = 1;
    c.beginPath();
    for (let y = -f.goal + 8; y < f.goal; y += 8) {
      c.moveTo(x, y);
      c.lineTo(x + side * f.depth, y);
    }
    for (let dx = 8; dx < f.depth; dx += 8) {
      c.moveTo(x + side * dx, -f.goal);
      c.lineTo(x + side * dx, f.goal);
    }
    c.stroke();
    c.strokeStyle = hex(kit.color);
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x, -f.goal);
    c.lineTo(x + side * f.depth, -f.goal);
    c.lineTo(x + side * f.depth, f.goal);
    c.lineTo(x, f.goal);
    c.stroke();
    for (const y of [-f.goal, f.goal]) {
      c.fillStyle = hex(kit.color);
      c.beginPath();
      c.arc(x, y, 8, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#111111';
      c.lineWidth = 2;
      c.stroke();
    }
  }
  if (logo.complete && logo.naturalWidth) {
    const lw = 90, lh = (lw * logo.naturalHeight) / logo.naturalWidth;
    c.globalAlpha = 0.13;
    c.drawImage(logo, -lw / 2, f.h * 0.42 - lh / 2, lw, lh);
    c.globalAlpha = 1;
  }
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// Efectos: aros de patada, papelitos del gol, la estela de la pelota y el temblor.
interface Ring { x: number; y: number; t: number; color: string }
interface Bit { x: number; y: number; vx: number; vy: number; t: number; color: string; spin: number }
const rings: Ring[] = [];
const bits: Bit[] = [];
const trail: { x: number; y: number }[] = [];
let quake = 0;
let goalTimer = 0;
let calloutTimer = 0;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function flash(color: string): void {
  flashEl.style.background = color;
  flashEl.classList.remove('on');
  void flashEl.offsetWidth;
  flashEl.classList.add('on');
}

function showCallout(title: string, sub: string, kind: 'save' | 'post' | 'golden', duration = 1.6): void {
  (calloutBanner.querySelector('b') as HTMLElement).textContent = title;
  const sp = calloutBanner.querySelector('span') as HTMLElement;
  sp.textContent = sub;
  sp.style.display = sub ? 'inline-block' : 'none';
  calloutBanner.className = kind;
  void calloutBanner.offsetWidth;
  calloutBanner.classList.add('on');
  calloutTimer = duration;
}

function celebrate(team: 0 | 1, by: number | null, own: boolean, tied: boolean): void {
  const f = field(), x = team === 0 ? f.w : -f.w, kit = KITS[room.kits[team]];
  const who = by === null ? '' : people.get(by)?.name ?? '';
  const isGoldenWin = !!match && match.overtime;
  last = { team, name: who, own };
  if (who) scorers.push({ team, name: who, own });
  for (let i = 0; i < 95; i++) {
    const a = Math.random() * Math.PI * 2, v = 2.2 + Math.random() * 6.2;
    bits.push({ x, y: (Math.random() - 0.5) * f.goal, vx: Math.cos(a) * v - (team === 0 ? 2.4 : -2.4), vy: Math.sin(a) * v, t: 1.15, color: Math.random() < 0.65 ? hex(kit.color) : Math.random() < 0.5 ? '#e4a32b' : '#f1ede6', spin: Math.random() * 6 });
  }
  rings.push({ x, y: 0, t: 1.3, color: hex(kit.color) });
  quake = isGoldenWin ? 1.4 : 1.05;
  goalTimer = 2.3;
  (goalBanner.querySelector('b') as HTMLElement).textContent = isGoldenWin ? '¡GOL DE ORO!' : own ? '¡EN CONTRA!' : '¡GOOOOL!';
  (goalBanner.querySelector('span') as HTMLElement).textContent = who ? (own ? `${who} · punto para ${KITS[room.kits[team]].name}` : who) : KITS[room.kits[team]].name;
  const sub = goalBanner.querySelector('em') as HTMLElement;
  if (tied && match) {
    sub.textContent = `¡EMPATE ${match.score[0]} – ${match.score[1]}!`;
    sub.style.display = 'inline-block';
  } else if (isGoldenWin) {
    sub.textContent = `GANÓ ${KITS[room.kits[team]].name.toUpperCase()}`;
    sub.style.display = 'inline-block';
  } else {
    sub.textContent = '';
    sub.style.display = 'none';
  }
  goalBanner.style.color = isGoldenWin ? '#e4a32b' : hex(kit.color);
  goalBanner.classList.remove('on');
  void goalBanner.offsetWidth;
  goalBanner.classList.add('on');
  flash(isGoldenWin ? 'rgba(228,163,43,0.34)' : `${hex(kit.color)}44`);
  sound.goal();
  changed();
}

function celebrateEnd(): void {
  const f = field();
  const winnerKit = match && (match.winner === 0 || match.winner === 1) ? hex(KITS[room.kits[match.winner]].color) : '#e4a32b';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 65; i++) {
      const a = (side < 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.4;
      const v = 3 + Math.random() * 6.5;
      bits.push({ x: side * f.w * 0.9, y: (Math.random() - 0.5) * f.h * 1.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1.4, color: Math.random() < 0.6 ? winnerKit : Math.random() < 0.5 ? '#e4a32b' : '#f1ede6', spin: Math.random() * 6 });
    }
  }
  flash('rgba(228,163,43,0.28)');
  sound.victory();
}

function tick(): void {
  if (!match || phase !== 'play' || paused) return;
  for (const [id, p] of match.players) {
    const input = inputs.get(id);
    p.input.x = input ? input.x : 0;
    p.input.y = input ? input.y : 0;
    p.input.kick = !!input && input.k;
  }
  match.step();
  if (match.state === 'play' && match.limitTicks > 0 && !match.overtime) {
    const sec = match.clock;
    if (sec <= 10 && sec > 0 && sec !== lastClockTick) {
      lastClockTick = sec;
      sound.tick(sec <= 3);
    }
  }
  for (const e of match.drain()) {
    if (e.type === 'kick') {
      const d = match.players.get(e.id)?.disc;
      const p = people.get(e.id);
      if (p) kickCounts.set(p.name, (kickCounts.get(p.name) ?? 0) + 1);
      if (d) rings.push({ x: d.x, y: d.y, t: 1, color: '#f1ede6' });
      sound.kick(e.power);
    } else if (e.type === 'post') {
      rings.push({ x: e.x, y: e.y, t: 1, color: '#e4a32b' });
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3.5;
        bits.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.7, color: i % 2 ? '#e4a32b' : '#f1ede6', spin: Math.random() * 6 });
      }
      quake = Math.max(quake, 0.35);
      showCallout('¡PALO!', '', 'post', 1.15);
      sound.post(e.power);
    } else if (e.type === 'save') {
      const who = people.get(e.id)?.name ?? '';
      if (who) saveCounts.set(who, (saveCounts.get(who) ?? 0) + 1);
      rings.push({ x: e.x, y: e.y, t: 1.2, color: '#6cc4f0' });
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2, v = 1.6 + Math.random() * 4;
        bits.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.85, color: i % 2 ? '#6cc4f0' : '#f1ede6', spin: Math.random() * 6 });
      }
      quake = Math.max(quake, 0.45);
      flash('rgba(108,196,240,0.2)');
      showCallout('¡ATAJADA!', who ? `Gran tapada de ${who}` : 'Salvada en la línea', 'save', 1.65);
      sound.save();
    } else if (e.type === 'golden') {
      quake = 0.8;
      flash('rgba(228,163,43,0.34)');
      showCallout('EMPATE · ¡GOL DE ORO!', 'El próximo gol gana el partido', 'golden', 2.8);
      sound.golden();
      changed();
    } else if (e.type === 'goal') celebrate(e.team, e.by, e.own, e.tied);
    else if (e.type === 'kickoff') changed();
    else if (e.type === 'end') {
      phase = 'over';
      card = anotar(ficha());
      celebrateEnd();
      changed();
    }
  }
}

function disc(d: Disc, a: number): { x: number; y: number } {
  return { x: lerp(d.px, d.x, a), y: lerp(d.py, d.y, a) };
}

function render(a: number, dt: number): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  quake = Math.max(0, quake - dt * 2);
  const shake = { x: (Math.random() - 0.5) * quake * 12, y: (Math.random() - 0.5) * quake * 12 };
  ctx.drawImage(back, shake.x * view.dpr, shake.y * view.dpr);
  world(ctx, shake);
  const ball = match ? disc(match.ball, a) : { x: 0, y: 0 };
  // La estela de la pelota cuando va rápido.
  trail.push(ball);
  if (trail.length > 9) trail.shift();
  if (match && Math.hypot(match.ball.vx, match.ball.vy) > 4) {
    for (let i = 1; i < trail.length; i++) {
      ctx.strokeStyle = `rgba(241,237,230,${(i / trail.length) * 0.35})`;
      ctx.lineWidth = BALL.r * 2 * (i / trail.length);
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();
    }
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.t -= dt * 3;
    if (r.t <= 0) { rings.splice(i, 1); continue; }
    ctx.globalAlpha = Math.min(1, r.t * 0.85);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3.2 * Math.min(1, r.t);
    ctx.beginPath();
    ctx.arc(r.x, r.y, PLAYER.r + PLAYER.reach + (1 - Math.min(1, r.t)) * 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (match) {
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 160);
    for (const [id, p] of match.players) {
      const person = people.get(id), kit = KITS[room.kits[p.team]], at = disc(p.disc, a);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.arc(at.x + 3, at.y + 4, PLAYER.r, 0, Math.PI * 2);
      ctx.fill();
      // El que saca titila mientras espera.
      if (match.state === 'kickoff' && match.kickoff === p.team) {
        ctx.strokeStyle = `rgba(228,163,43,${0.3 + pulse * 0.5})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(at.x, at.y, PLAYER.r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = hex(kit.color);
      ctx.beginPath();
      ctx.arc(at.x, at.y, PLAYER.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#121a19';
      ctx.stroke();
      if (p.input.kick) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fff6d8';
        ctx.stroke();
      }
      ctx.fillStyle = hex(kit.ink);
      ctx.font = `800 ${PLAYER.r}px Archivo, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(person?.avatar ?? '', at.x, at.y + 1);
      if (person) {
        ctx.font = '800 12px Archivo, sans-serif';
        const label = person.name.length > 12 ? `${person.name.slice(0, 11)}…` : person.name;
        let tw = labelWidths.get(label);
        if (tw === undefined) {
          tw = ctx.measureText(label).width + 8;
          labelWidths.set(label, tw);
        }
        ctx.fillStyle = '#162321';
        ctx.fillRect(at.x - tw / 2, at.y + PLAYER.r + 4, tw, 14);
        ctx.fillStyle = person.on ? '#f1ede6' : '#a19c92';
        ctx.fillText(label, at.x, at.y + PLAYER.r + 11.5);
      }
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.arc(ball.x + 2, ball.y + 3, BALL.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#101517';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#fcfff4';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const roll = match ? (match.ball.x + match.ball.y) / BALL.r : 0;
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(ball.x + Math.cos(roll) * 3.5, ball.y + Math.sin(roll) * 3.5, 3, 0, Math.PI * 2);
  ctx.fill();
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.t -= dt * 0.55;
    if (b.t <= 0) { bits.splice(i, 1); continue; }
    b.x += b.vx;
    b.y += b.vy;
    b.vx *= 0.96;
    b.vy *= 0.96;
    b.spin += 0.2;
    ctx.globalAlpha = Math.min(1, b.t * 1.5);
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x - 3, b.y - 1.5 * Math.abs(Math.cos(b.spin)) - 0.5, 6, 3 * Math.abs(Math.cos(b.spin)) + 1);
    ctx.globalAlpha = 1;
  }
  if (goalTimer > 0) {
    goalTimer -= dt;
    if (goalTimer <= 0) goalBanner.classList.remove('on');
  }
  if (calloutTimer > 0) {
    calloutTimer -= dt;
    if (calloutTimer <= 0) calloutBanner.classList.remove('on');
  }
}

// ---- Láminas: marcador y sala ----

let boardText = '';
let lobbyText = '';
const labelWidths = new Map<string, number>();
function paintBoard(d: Shared): void {
  const k0 = KITS[d.kits[0]], k1 = KITS[d.kits[1]];
  const urgent = d.phase === 'play' && !d.overtime && d.minutes > 0 && d.clock <= 10 && d.clock > 0;
  const time = d.phase === 'lobby' ? 'SALA' : d.overtime ? 'GOL DE ORO' : clock(d.clock);
  const html = `
    <img class="logo" src="${logoUrl}" alt="">
    <div class="equipo"><i style="background:${hex(k0.color)}"></i>${esc(k0.name)}</div>
    <div class="goles">${d.score[0]}<span>–</span>${d.score[1]}</div>
    <div class="equipo der">${esc(k1.name)}<i style="background:${hex(k1.color)}"></i></div>
    <div class="reloj${d.overtime ? ' oro' : urgent ? ' urgente' : ''}">${time}</div>`;
  if (html !== boardText) {
    boardText = html;
    board.innerHTML = html;
  }
  oroEl.classList.toggle('on', d.phase === 'play' && d.overtime);
  pauseBanner.classList.toggle('on', d.paused);
  lobby.classList.toggle('on', d.phase !== 'play');
  if (d.phase !== 'play') {
    const lh = d.phase === 'over' ? overHtml(d) : lobbyHtml(d);
    if (lh !== lobbyText) {
      lobbyText = lh;
      lobby.innerHTML = lh;
    }
  }
}

function column(d: Shared, team: Team): string {
  const list = d.players.filter((p) => p.team === team);
  const here = list.filter((p) => p.on).length;
  const kit = team === 2 ? null : KITS[d.kits[team]];
  const head = kit ? `<i style="background:${hex(kit.color)}"></i>${esc(kit.name)}` : 'Afuera';
  const rows = list.map((p) => `<li class="${p.on ? '' : 'off'}"><b style="${kit ? `background:${hex(kit.color)};color:${hex(kit.ink)}` : ''}">${esc(p.avatar)}</b>${esc(p.name)}${p.id === d.lead ? '<em>LIDERA</em>' : ''}</li>`).join('');
  return `<div class="columna"><h3>${head}<span>${here}</span></h3><ul>${rows || '<li class="vacio">—</li>'}</ul></div>`;
}

function rules(d: Shared): string {
  return `CANCHA ${d.field.toUpperCase()} · ${d.minutes ? `${d.minutes} MIN` : 'SIN RELOJ'} · ${d.goals ? `A ${d.goals} GOLES` : 'SIN LÍMITE'} · RITMO ${d.tempo.toUpperCase()}`;
}

function lobbyHtml(d: Shared): string {
  const leader = d.players.find((p) => p.id === d.lead);
  const cue = leader ? `${esc(leader.name)} arranca el partido desde su celular` : 'Escaneá el código para entrar a la cancha';
  return `
    <div class="entrar">
      <span class="tag">PICADITO · ESTILO HAXBALL</span>
      <h1>Fútbol</h1>
      <p>Escaneá, elegí equipo y jugá con el trackpad y el botón de patear.</p>
      ${qrCode ? `<div class="qr">${qrCode}</div><span class="tag">MISMA RED WI-FI QUE EL PROYECTOR</span>` : ''}
    </div>
    <div class="equipos">
      <span class="tag">${rules(d)}</span>
      <div class="columnas">${column(d, 0)}${column(d, 1)}${column(d, 2)}</div>
      <div class="cinta">${cue}</div>
      <span class="tag gris">CONTROL · ◀ ▶ CANCHA · OK JUGAR · ATRÁS SALIR</span>
    </div>`;
}

/** El partido terminado, para el historial y la imagen. En un empate no gana nadie. */
function ficha(): Partida {
  const m = match!;
  const goles = new Map<string, number>();
  for (const g of scorers) if (!g.own) goles.set(g.name, (goles.get(g.name) ?? 0) + 1);
  const equipo = (t: 0 | 1) => ({ nombre: KITS[room.kits[t]].name, color: hex(KITS[room.kits[t]].color), tantos: m.score[t] });
  // Los lugares guardados de celulares que se fueron no jugaron este partido, salvo que hayan llegado a hacer un gol.
  const filas = seated().filter((p) => p.team !== 2 && (m.players.has(p.id) || goles.has(p.name))).map((p) => {
    const n = goles.get(p.name) ?? 0;
    const t = p.team as 0 | 1;
    return { nombre: p.name, color: hex(KITS[room.kits[t]].color), puesto: m.winner === t ? 1 : 2, valor: n === 1 ? '1 gol' : `${n} goles`, equipo: t };
  });
  const mejor = Array.from(goles.entries()).sort((a, b) => b[1] - a[1])[0];
  const atajadas = Array.from(saveCounts.values()).reduce((a, n) => a + n, 0);
  const reglas = [GOALS[room.goals] ? `a ${GOALS[room.goals]} goles` : '', MINUTES[room.minutes] ? `${MINUTES[room.minutes]} min` : ''].filter(Boolean).join(' · ') || 'sin límite';
  return {
    cuando: Date.now(), juego: 'futbol', detalle: `${field().name} · ${reglas}${m.overtime ? ' · gol de oro' : ''}`, coop: false,
    equipos: [equipo(0), equipo(1)], filas,
    datos: [['Duración', tiempo(m.ticks * TICK)], ['Goleador', mejor ? `${mejor[0]} (${mejor[1]})` : '—'], ['Atajadas', String(atajadas)]],
  };
}

function overHtml(d: Shared): string {
  const title = d.winner === 0 || d.winner === 1 ? `Campeón · ${esc(KITS[d.kits[d.winner]].name)}` : 'Empate final';
  const color = d.winner === 0 || d.winner === 1 ? hex(KITS[d.kits[d.winner]].color) : '#e4a32b';
  const count = new Map<string, number>();
  for (const s of scorers) if (!s.own) count.set(s.name, (count.get(s.name) ?? 0) + 1);
  const list = Array.from(count.entries()).sort((a, b) => b[1] - a[1]).map(([n, g]) => `<li><b>${g}</b>${esc(n)}</li>`).join('');
  const topSave = Array.from(saveCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  const totalKicks = Array.from(kickCounts.values()).reduce((sum, n) => sum + n, 0);
  const totalSaves = Array.from(saveCounts.values()).reduce((sum, n) => sum + n, 0);
  const leader = d.players.find((p) => p.id === d.lead);
  return `
    <div class="final">
      <span class="tag">${d.overtime ? 'FINAL POR GOL DE ORO' : 'FINAL DEL PARTIDO'} · ${rules(d)}</span>
      <h1 style="color:${color}">${title}</h1>
      <div class="resultado">${d.score[0]} – ${d.score[1]}</div>
      ${list ? `<span class="tag">GOLEADORES</span><ul class="goleadores">${list}</ul>` : ''}
      <div class="stats">
        ${topSave ? `<span><em>GUANTE DE ORO</em><b>${esc(topSave[0])} (${topSave[1]})</b></span>` : ''}
        <span><em>REMATES</em><b>${totalKicks}</b></span>
        ${totalSaves ? `<span><em>ATAJADAS</em><b>${totalSaves}</b></span>` : ''}
      </div>
      <div class="cinta">${leader ? `${esc(leader.name)} elige la revancha o volver a la sala` : 'OK para la revancha'}</div>
    </div>`;
}

// ---- El control remoto del proyector ----

(window as unknown as { carreraKey?: (key: string) => boolean }).carreraKey = (key: string) => {
  if (key === 'left' || key === 'right') {
    if (phase === 'play') return false;
    room.field = turn(room.field, key === 'left' ? -1 : 1, FIELDS.length);
    drawField();
    changed();
    return true;
  }
  if (key === 'ok') {
    if (phase === 'play') paused = !paused;
    else start();
    changed();
    return true;
  }
  if (key === 'back' && phase !== 'lobby') {
    stop();
    return true;
  }
  return false;
};
document.addEventListener('keydown', (e) => {
  const key = e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : e.key === 'Enter' ? 'ok' : e.key === 'Escape' ? 'back' : '';
  const handled = key && (window as unknown as { carreraKey: (k: string) => boolean }).carreraKey(key);
  if (handled) e.preventDefault();
});

// ---- El reloj ----

window.addEventListener('resize', layout);
layout();
if ((document as unknown as { fonts?: { ready: Promise<unknown> } }).fonts) {
  void (document as unknown as { fonts: { ready: Promise<unknown> } }).fonts.ready.then(() => { drawField(); dirty = true; });
}

let then = performance.now(), acc = 0, shareAcc = 0;
const shouldDraw = wallRenderer();
function frame(now: number): void {
  const dt = Math.min(0.25, (now - then) / 1000);
  then = now;
  acc += dt;
  while (acc >= TICK) {
    tick();
    acc -= TICK;
  }
  shareAcc += dt;
  // El reloj del marcador cambia una vez por segundo; los demás cambios salen al momento.
  if (dirty || shareAcc > 0.25) {
    dirty = false;
    shareAcc = 0;
    share();
  }
  if (phase !== 'play' || paused) governor.rest();
  else if (governor.tick(now)) { rememberStep('futbol', governor.step); layout(); }
  if (shouldDraw(now, phase === 'lobby')) render(acc / TICK, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

onGalleryReady(drawField);
