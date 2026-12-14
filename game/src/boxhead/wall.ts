import './wall.css';
import '../arcade-wall.css';
import { wallRenderer } from '../render/meter';
import { fitArcade, isLegacyDevice } from '../wall-resolution';
import { finishFloor } from './arena-finish';
import { capsule, drawDrop } from './drop-pod';
import logoUrl from '../../../app/src/main/assets/remote/logo.svg';
import { connect } from '../net/link';
import { SPONSORS, drawSponsorBoard, sponsorStrip, onGalleryReady } from '../sponsors';
import {
  ARENAS,
  CHARACTERS,
  MAX_PLAYERS,
  MODES,
  PLAYER_COLORS,
  WEAPON_BY_ID,
  WEAPONS,
  type ArenaId,
  type Command,
  type FromRoom,
  type ModeId,
  type Phase,
  type RosterEntry,
  type SeatState,
  type Shared,
} from './protocol';
import { BoxheadSim, PLAN_W, PLAN_H, ARENA_SCALE, TICK, WORLD_H, WORLD_W, type Enemy, type Player, type PlayerSeed } from './sim';
import { Sound } from './sound';
import { anotar, soltar } from '../historial/compartir';
import { tiempo, type Partida } from '../historial/registro';
import { drawProjectile } from './armory';
import { drawFighter } from './fighter';

const hash = new URLSearchParams(location.hash.slice(1));
const secret = hash.get('s') ?? '';
const qrCode = hash.get('qr') ?? '';

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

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

// --- Canvas principal + capa cacheada de piso y sangre persistente (0 costo por frame) ---
const canvas = document.getElementById('arena') as HTMLCanvasElement;
const arcade = fitArcade(canvas, 'horda', () => { if (sim) bakeFloor(); });
const ctx = canvas.getContext('2d', { alpha: false })!;

const floorCanvas = document.createElement('canvas');
floorCanvas.width = PLAN_W;
floorCanvas.height = PLAN_H;
const floorCtx = floorCanvas.getContext('2d', { alpha: false })!;

const hud = document.createElement('div');
hud.className = 'hud';
document.body.appendChild(hud);

const overlay = document.createElement('div');
overlay.className = 'overlay';
document.body.appendChild(overlay);

// --- Estado de la sala ---
const sound = new Sound();
sound.prepare();
window.addEventListener('pointerdown', () => sound.prepare());
window.addEventListener('keydown', () => sound.prepare());
let phase: Phase = 'lobby';
let arenaId: ArenaId = 'plaza';
let modeId: ModeId = 'coop';
let friendlyFire = false;
let leadId: number | null = null;
let card: Partida | null = null;
let bestWave = Number(localStorage.getItem('gd.boxhead.wave') || '0') || 0;
let perkTime = 0;
let shake = 0;

interface Slot {
  id: number;
  name: string;
  color: number;
  look: number;
}
const slots = new Map<number, Slot>();
let sim: BoxheadSim | null = null;

// Pools fijos de humo cuadrado, flashes y textos flotantes (cero GC en Fika P8).
const legacy = isLegacyDevice();
const MAX_SMOKE = legacy ? 45 : 90;
const smX = new Float32Array(MAX_SMOKE);
const smY = new Float32Array(MAX_SMOKE);
const smVx = new Float32Array(MAX_SMOKE);
const smVy = new Float32Array(MAX_SMOKE);
const smSize = new Float32Array(MAX_SMOKE);
const smLife = new Float32Array(MAX_SMOKE);
const smColor: string[] = new Array(MAX_SMOKE).fill('#ff9933');
let smHead = 0;

const MAX_FLOAT = legacy ? 12 : 20;
const flX = new Float32Array(MAX_FLOAT);
const flY = new Float32Array(MAX_FLOAT);
const flLife = new Float32Array(MAX_FLOAT);
const flText: string[] = new Array(MAX_FLOAT).fill('');
const flColor: string[] = new Array(MAX_FLOAT).fill('#fff');
let flHead = 0;

function spawnSmoke(x: number, y: number, count: number, speed: number, color: string, size: number): void {
  for (let i = 0; i < count; i++) {
    const idx = smHead;
    smHead = (smHead + 1) % MAX_SMOKE;
    const ang = Math.random() * Math.PI * 2;
    const sp = speed * (0.3 + Math.random() * 0.85);
    smX[idx] = x;
    smY[idx] = y;
    smVx[idx] = Math.cos(ang) * sp;
    smVy[idx] = Math.sin(ang) * sp;
    smSize[idx] = size * (0.7 + Math.random() * 0.6);
    smLife[idx] = 0.32 + Math.random() * 0.25;
    smColor[idx] = color;
  }
}

function spawnFloat(x: number, y: number, text: string, color: string): void {
  const idx = flHead;
  flHead = (flHead + 1) % MAX_FLOAT;
  flX[idx] = x;
  flY[idx] = y;
  flLife[idx] = 0.9;
  flText[idx] = text;
  flColor[idx] = color;
}

function bakeFloor(): void {
  floorCanvas.width = canvas.width; floorCanvas.height = canvas.height;
  const px = canvas.width/PLAN_W; floorCtx.setTransform(px,0,0,px,0,0);
  const arena = sim ? sim.arena : arenaId;
  // Base de color según el mapa (0 costo por frame: se dibuja una sola vez).
  floorCtx.fillStyle = arena === 'cementerio' ? '#2c332d'
    : arena === 'estacion' ? '#33363c'
    : arena === 'laberinto' ? '#36383e'
    : '#3c3f45';
  floorCtx.fillRect(0, 0, PLAN_W, PLAN_H);

  // Grilla de baldosas.
  const tile = arena === 'cementerio' ? 48 : 64;
  floorCtx.strokeStyle = 'rgba(0,0,0,0.18)';
  floorCtx.lineWidth = 1;
  floorCtx.beginPath();
  for (let x = 0; x <= PLAN_W; x += tile) {
    floorCtx.moveTo(x, 0);
    floorCtx.lineTo(x, PLAN_H);
  }
  for (let y = 0; y <= PLAN_H; y += tile) {
    floorCtx.moveTo(0, y);
    floorCtx.lineTo(PLAN_W, y);
  }
  floorCtx.stroke();

  // Detalles ambientales únicos por mapa.
  if (arena === 'plaza') {
    // Medallón central de la plaza + sendas peatonales.
    floorCtx.fillStyle = 'rgba(255,255,255,0.045)';
    floorCtx.beginPath();
    floorCtx.arc(PLAN_W * 0.5, PLAN_H * 0.5, 130, 0, Math.PI * 2);
    floorCtx.fill();
    floorCtx.strokeStyle = 'rgba(255, 212, 71, 0.22)';
    floorCtx.lineWidth = 3;
    floorCtx.beginPath();
    floorCtx.arc(PLAN_W * 0.5, PLAN_H * 0.5, 118, 0, Math.PI * 2);
    floorCtx.stroke();
    floorCtx.fillStyle = 'rgba(255,255,255,0.07)';
    for (let i = -2; i <= 2; i++) {
      floorCtx.fillRect(600 + i * 22, 60, 12, 38);
      floorCtx.fillRect(600 + i * 22, PLAN_H - 98, 12, 38);
    }
  } else if (arena === 'laberinto') {
    // Sectores pintados en el piso del búnker.
    floorCtx.fillStyle = 'rgba(255,255,255,0.07)';
    floorCtx.font = '600 42px Archivo, sans-serif';
    floorCtx.textAlign = 'center';
    floorCtx.textBaseline = 'middle';
    floorCtx.fillText('A1', 160, 120);
    floorCtx.fillText('B2', 1120, 120);
    floorCtx.fillText('C3', 160, 600);
    floorCtx.fillText('D4', 1120, 600);
  } else if (arena === 'estacion') {
    // Vías de tren dobles + durmientes + líneas amarillas de andén.
    floorCtx.fillStyle = '#25272b';
    floorCtx.fillRect(420, 0, 440, PLAN_H);
    floorCtx.fillStyle = '#4a3d33';
    for (let y = 16; y < PLAN_H; y += 26) {
      floorCtx.fillRect(450, y, 120, 9);
      floorCtx.fillRect(710, y, 120, 9);
    }
    floorCtx.fillStyle = '#757c85';
    floorCtx.fillRect(470, 0, 8, PLAN_H);
    floorCtx.fillRect(542, 0, 8, PLAN_H);
    floorCtx.fillRect(730, 0, 8, PLAN_H);
    floorCtx.fillRect(802, 0, 8, PLAN_H);
    floorCtx.fillStyle = 'rgba(255, 208, 56, 0.55)';
    floorCtx.fillRect(410, 0, 8, PLAN_H);
    floorCtx.fillRect(862, 0, 8, PLAN_H);
  } else if (arena === 'cementerio') {
    // Caminos de tierra en cruz + halos cálidos de antorchas.
    floorCtx.fillStyle = '#3b372c';
    floorCtx.fillRect(PLAN_W * 0.5 - 48, 0, 96, PLAN_H);
    floorCtx.fillRect(0, PLAN_H * 0.5 - 48, PLAN_W, 96);
    const torches = [[296, 225], [984, 225], [296, 495], [984, 495]];
    for (let i = 0; i < torches.length; i++) {
      const [tx, ty] = torches[i];
      const g = floorCtx.createRadialGradient(tx, ty, 6, tx, ty, 95);
      g.addColorStop(0, 'rgba(255, 168, 56, 0.22)');
      g.addColorStop(1, 'rgba(255, 168, 56, 0)');
      floorCtx.fillStyle = g;
      floorCtx.beginPath();
      floorCtx.arc(tx, ty, 95, 0, Math.PI * 2);
      floorCtx.fill();
    }
  }

  // Desgaste fijo: poros de piedra, juntas saltadas, balasto o musgo según el lugar.
  const patina = arena === 'cementerio' ? '#7e8a52' : arena === 'estacion' ? '#ba8c67' : '#cad1be';
  let seed = 751;
  const noise = () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
  for (let n=0;n<4200;n++) {
    const x=noise()*PLAN_W, y=noise()*PLAN_H;
    floorCtx.fillStyle=n%3 ? 'rgba(12,14,17,.17)' : patina;
    floorCtx.globalAlpha=n%3 ? 1 : .18;
    floorCtx.fillRect(x,y,1+noise()*(arena==='cementerio'?8:4),1+noise()*2);
  }
  floorCtx.globalAlpha=1;
  floorCtx.lineWidth=2; floorCtx.strokeStyle='rgba(8,9,11,.28)'; floorCtx.beginPath();
  for (let n=0;n<64;n++) {
    const x=noise()*PLAN_W,y=noise()*PLAN_H;
    floorCtx.moveTo(x,y); floorCtx.lineTo(x+6,y+3); floorCtx.lineTo(x+9,y+2); floorCtx.lineTo(x+16,y+7);
  }
  floorCtx.stroke();

  finishFloor(floorCtx, arena);
  floorCtx.setTransform(px/ARENA_SCALE,0,0,px/ARENA_SCALE,0,0);
  if (!sim) return;
  // Sombras proyectadas de las paredes (fijas en el piso).
  floorCtx.fillStyle = 'rgba(0,0,0,0.3)';
  for (let i = 0; i < sim.walls.length; i++) {
    const w = sim.walls[i];
    floorCtx.fillRect(w.x + 8, w.y + 10, w.w, w.h);
  }
  const top = arena === 'cementerio' ? '#737568' : arena === 'estacion' ? '#64727a' : arena === 'plaza' ? '#ae9f8c' : '#7a8184';
  let sign = 0;
  for (const w of sim.walls) {
    floorCtx.fillStyle = '#38393a'; floorCtx.fillRect(w.x,w.y,w.w,w.h);
    floorCtx.fillStyle = top; floorCtx.fillRect(w.x,w.y-12,w.w,w.h);
    floorCtx.fillStyle = 'rgba(255,255,235,.34)'; floorCtx.fillRect(w.x,w.y-12,w.w,3);
    floorCtx.strokeStyle = 'rgba(20,21,23,.5)'; floorCtx.lineWidth=2; floorCtx.beginPath();
    for (let x=w.x+36; x<w.x+w.w-2; x+=56) {
      floorCtx.moveTo(x,w.y-10); floorCtx.lineTo(x,w.y+w.h);
    }
    for (let y=w.y+22; y<w.y+w.h-12; y+=40) {
      floorCtx.moveTo(w.x,y); floorCtx.lineTo(w.x+w.w,y);
    }
    floorCtx.stroke(); floorCtx.strokeRect(w.x,w.y-12,w.w,w.h);
    floorCtx.fillStyle = 'rgba(12,16,18,.38)';
    floorCtx.fillRect(w.x + w.w - 4, w.y - 9, 4, w.h - 2);
    floorCtx.fillStyle = 'rgba(230,223,194,.55)';
    for (let x = w.x + 8; x < w.x + w.w - 3; x += 56) {
      floorCtx.fillRect(x, w.y - 6, 3, 3);
      floorCtx.fillRect(x, w.y + w.h - 20, 3, 3);
    }
    if (w.w > WORLD_W / 3 && (w.y === 0 || w.y + w.h === WORLD_H)) {
      // Placas embutidas en los cuatro paños horizontales; nunca ocupan la puerta.
      const count = w.y === 0 ? 2 : 3, width = 110, height = width / 4;
      const y = w.y + (w.h-height)/2 - 2;
      const windowX = w.x + w.w / count;
      floorCtx.fillStyle = '#494f4e'; floorCtx.fillRect(windowX-26,y,52,height);
      floorCtx.fillStyle = '#858a7b'; floorCtx.fillRect(windowX-24,y+2,48,height-5);
      floorCtx.fillStyle = '#393e3b';
      for (const offset of [-10,7]) {
        floorCtx.fillRect(windowX+offset,y+6,8,8);
        floorCtx.fillRect(windowX+offset-2,y+15,12,10);
      }
      for(let j=-20;j<=20;j+=10) floorCtx.fillRect(windowX+j,y,2,height);
      for (let i=0; i<count; i++) {
        const x = w.x + (i+.5)*w.w/count - width/2;
        floorCtx.fillStyle = '#373c3d'; floorCtx.fillRect(x-5,y-2,width+10,height+5);
        drawSponsorBoard(floorCtx, SPONSORS[sign++], x,y,width,height,.92);
        floorCtx.fillStyle = '#adada7';
        floorCtx.fillRect(x-4,y+3,2,2); floorCtx.fillRect(x+width+2,y+height-6,2,2);
      }
    }
  }
  // Señalización interior pegada a las cuatro entradas.
  for (const [x, y, angle] of [
    [PLAN_W / 2, 29, 0], [PLAN_W / 2, PLAN_H - 29, Math.PI],
    [29, PLAN_H / 2, -Math.PI / 2], [PLAN_W - 29, PLAN_H / 2, Math.PI / 2],
  ]) {
    floorCtx.save();
    floorCtx.setTransform(px, 0, 0, px, 0, 0);
    floorCtx.translate(x, y);
    floorCtx.rotate(angle);
    floorCtx.fillStyle = '#242327';
    floorCtx.fillRect(-94, 0, 188, 15);
    floorCtx.fillStyle = '#c47b35';
    floorCtx.beginPath();
    for (let stripe = -90; stripe <= 70; stripe += 20) {
      floorCtx.moveTo(stripe, 15);
      floorCtx.lineTo(stripe + 8, 0);
      floorCtx.lineTo(stripe + 18, 0);
      floorCtx.lineTo(stripe + 10, 15);
      floorCtx.closePath();
    }
    floorCtx.fill();
    floorCtx.fillStyle = '#ff6f4b';
    floorCtx.fillRect(-105, 2, 7, 10);
    floorCtx.fillRect(98, 2, 7, 10);
    floorCtx.restore();
  }
}

function stampShell(x: number, y: number): void {
  floorCtx.fillStyle = '#d4aa38';
  floorCtx.globalAlpha = 0.72;
  floorCtx.fillRect(x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 14, 4, 2);
  floorCtx.globalAlpha = 1;
}

function stampBlood(x: number, y: number, big: boolean, color: string): void {
  floorCtx.save(); floorCtx.translate(x,y); floorCtx.rotate(Math.random()*Math.PI*2);
  floorCtx.globalAlpha = .55;
  if (big) {
    floorCtx.fillStyle = '#591723'; floorCtx.beginPath(); floorCtx.ellipse(0,0,21,12,0,0,Math.PI*2); floorCtx.fill();
  }
  floorCtx.fillStyle = color; floorCtx.globalAlpha = .56;
  for (let i=0; i<(big?13:5); i++) {
    const t=Math.random(), ox=t*t*(big?58:21)-8, oy=(Math.random()-.5)*(big?32:15);
    floorCtx.beginPath(); floorCtx.ellipse(ox,oy,2+(1-t)*8,1+(1-t)*4,0,0,Math.PI*2); floorCtx.fill();
  }
  floorCtx.fillStyle='#be3543'; floorCtx.fillRect(-6,-3,6,2); floorCtx.restore();
}

function stampScorch(x: number, y: number, r: number): void {
  floorCtx.fillStyle = '#1d1d1f';
  floorCtx.globalAlpha = 0.42;
  floorCtx.beginPath();
  floorCtx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  floorCtx.fill();
  floorCtx.globalAlpha = 1;
}

function makeShared(): Shared {
  const seats: SeatState[] = [];
  if (sim) {
    for (let i = 0; i < sim.players.length; i++) {
      const p = sim.players[i];
      seats.push({
        id: p.id,
        name: p.name,
        color: p.color,
        look: p.look,
        hp: Math.ceil(p.hp),
        maxHp: p.maxHp,
        downed: p.downed,
        dead: p.dead,
        score: p.score,
        kills: p.kills,
        weapon: p.weapon,
        ammo: p.ammo[p.weapon],
        unlocked: p.unlocked.slice(),
        dashReady: p.dashCd <= 0,
        perkChoices: p.perkChoices.slice(),
        pickedPerk: p.pickedPerk,
      });
    }
  } else {
    for (const s of slots.values()) {
      seats.push({
        id: s.id,
        name: s.name,
        color: s.color,
        look: s.look,
        hp: 100,
        maxHp: 100,
        downed: false,
        dead: false,
        score: 0,
        kills: 0,
        weapon: 'pistol',
        ammo: -1,
        unlocked: ['pistol', 'uzi'],
        dashReady: true,
        perkChoices: [],
        pickedPerk: false,
      });
    }
  }
  return {
    phase,
    arena: arenaId,
    mode: modeId,
    friendlyFire,
    wave: sim ? sim.wave : 1,
    combo: sim ? sim.combo : 0,
    lead: leadId,
    perkTime: Math.ceil(perkTime),
    seats,
    bestWave,
    card,
  };
}

let lastBroadcast = 0;
function broadcast(force = false): void {
  const now = performance.now();
  if (!force && now - lastBroadcast < 140) return;
  lastBroadcast = now;
  link.send({ t: 'all', d: makeShared() });
}

function startMatch(): void {
  card = null;
  soltar();
  sound.prepare();
  const seeds: PlayerSeed[] = [];
  for (const s of slots.values()) {
    seeds.push({ id: s.id, name: s.name, color: s.color, look: s.look });
  }
  if (seeds.length === 0) {
    for (let i = 0; i < Math.max(1, demoPlayers); i++) {
      seeds.push({ id: -1 - i, name: CHARACTERS[i % CHARACTERS.length].name, color: PLAYER_COLORS[i % PLAYER_COLORS.length], look: i % CHARACTERS.length });
    }
  }
  sim = new BoxheadSim(arenaId, modeId, friendlyFire, seeds, Date.now());
  bakeFloor();
  phase = 'play';
  perkTime = 0;
  renderOverlay();
  broadcast(true);
}

/** La horda terminada. En cooperativo no hay final: cuenta como ganada la que supera la mejor oleada del proyector. */
function ficha(s: BoxheadSim, record: boolean): Partida {
  const coop = modeId === 'coop';
  const orden = s.players.slice().sort((a, b) => b.score - a.score);
  const bajas = orden.reduce((n, p) => n + p.kills, 0);
  let puesto = 0;
  return {
    cuando: Date.now(), juego: 'horda', coop, gano: coop ? record : undefined,
    titulo: coop ? `Oleada ${s.wave}${record ? ' · récord' : ''}` : undefined,
    detalle: `${ARENAS.find((a) => a.id === arenaId)?.name ?? arenaId} · ${coop ? 'cooperativo' : 'duelo'}`,
    filas: orden.map((p, i) => {
      if (i === 0 || p.score !== orden[i - 1].score) puesto = i + 1;
      return { nombre: p.name, color: hex(p.color), puesto, valor: `${Math.round(p.score)} pts`, bot: p.id < 0 };
    }),
    datos: [['Oleada', String(s.wave)], ['Bajas', String(bajas)], ['Tiempo', tiempo(s.time)]],
    marca: orden.some((p) => p.id >= 0) ? { etiqueta: 'Oleada', valor: s.wave, texto: `Oleada ${s.wave}` } : undefined,
  };
}

function goLobby(): void {
  card = null;
  soltar();
  phase = 'lobby';
  sim = null;
  renderOverlay();
  broadcast(true);
}

// --- Conexión con la sala ---
const link = connect<FromRoom>(
  () => ({ t: 'host', secret }),
  (msg) => {
    if (msg.t === 'roster') {
      const seen = new Set<number>();
      let firstOn: number | null = null;
      for (const e of msg.players as RosterEntry[]) {
        seen.add(e.id);
        if (e.on && firstOn === null) firstOn = e.id;
        if (!slots.has(e.id) && slots.size < MAX_PLAYERS) {
          slots.set(e.id, {
            id: e.id,
            name: e.name || `Jugador ${e.id}`,
            color: PLAYER_COLORS[(e.id - 1) % PLAYER_COLORS.length],
            look: (e.id - 1) % CHARACTERS.length,
          });
        }
      }
      for (const id of Array.from(slots.keys())) {
        if (!seen.has(id)) slots.delete(id);
      }
      if (leadId === null || !seen.has(leadId)) leadId = firstOn;
      renderOverlay();
      broadcast(true);
    } else if (msg.t === 'in') {
      if (sim && phase === 'play') {
        sim.setInput(msg.id, msg.x, msg.y, !!msg.k, !!msg.n, !!msg.b);
      }
    } else if (msg.t === 'cmd') {
      handleCommand(msg.id, msg.d);
    }
  },
  () => { /* */ },
);

function handleCommand(id: number, cmd: Command): void {
  const isLead = id === leadId || leadId === null;
  const slot = slots.get(id);
  if (cmd.a === 'name' && slot) {
    slot.name = String(cmd.name || '').trim().slice(0, 14) || slot.name;
    renderOverlay();
    broadcast(true);
  } else if (cmd.a === 'color' && slot) {
    if (PLAYER_COLORS.indexOf(cmd.color) >= 0) slot.color = cmd.color;
    renderOverlay();
    broadcast(true);
  } else if (cmd.a === 'look' && slot) {
    if (cmd.look >= 0 && cmd.look < CHARACTERS.length) slot.look = Math.floor(cmd.look);
    renderOverlay();
    broadcast(true);
  } else if (cmd.a === 'arena' && isLead && phase === 'lobby') {
    if (ARENAS.some((a) => a.id === cmd.arena)) arenaId = cmd.arena;
    renderOverlay();
    broadcast(true);
  } else if (cmd.a === 'mode' && isLead && phase === 'lobby') {
    if (MODES.some((m) => m.id === cmd.mode)) modeId = cmd.mode;
    renderOverlay();
    broadcast(true);
  } else if (cmd.a === 'ff' && isLead && phase === 'lobby') {
    friendlyFire = !!cmd.on;
    renderOverlay();
    broadcast(true);
  } else if (cmd.a === 'weapon' && sim && phase === 'play') {
    sim.cycleWeapon(id, cmd.dir);
    broadcast(true);
  } else if (cmd.a === 'setWeapon' && sim && phase === 'play') {
    sim.setWeapon(id, cmd.weapon);
    broadcast(true);
  } else if (cmd.a === 'perk' && sim && phase === 'perk') {
    if (sim.pickPerk(id, cmd.perk)) {
      sound.pickup();
      if (sim.allPerksPicked()) nextWave();
      else broadcast(true);
    }
  } else if (cmd.a === 'start' && isLead && phase === 'lobby') {
    startMatch();
  } else if (cmd.a === 'again' && isLead) {
    startMatch();
  } else if (cmd.a === 'lobby' && isLead) {
    goLobby();
  } else if (cmd.a === 'kick' && isLead && cmd.id !== id) {
    link.send({ t: 'to', id: cmd.id, d: { kicked: true } });
    link.send({ t: 'drop', id: cmd.id });
  } else if (cmd.a === 'exit' && isLead) {
    const host = (window as unknown as { CarreraHost?: { exit?: () => void } }).CarreraHost;
    if (host && host.exit) host.exit();
  }
}

function nextWave(): void {
  if (!sim) return;
  sim.startWave(sim.wave + 1);
  phase = 'play';
  sound.wave();
  renderOverlay();
  broadcast(true);
}

// Teclado en compu / control remoto.
window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (phase === 'lobby' || phase === 'over')) startMatch();
});

// --- Overlays ---
function renderOverlay(): void {
  if (phase === 'play') {
    overlay.classList.add('hidden');
    return;
  }
  overlay.classList.remove('hidden');

  if (phase === 'lobby') {
    const arenaChips = ARENAS.map((a) => `<div class="chip ${a.id === arenaId ? 'on' : ''}">${a.name}</div>`).join('');
    const modeChips = MODES.map((m) => `<div class="chip ${m.id === modeId ? 'on' : ''}">${m.name}</div>`).join('');
    const seatHtml = slots.size === 0
      ? '<div class="seat" style="opacity:0.6">Esperando hasta 6 celulares…</div>'
      : Array.from(slots.values()).map((s) => `<div class="seat"><span class="dot" style="background:${hex(s.color)}"></span>${esc(s.name)}${s.id === leadId ? ' ★' : ''}</div>`).join('');
    overlay.innerHTML = `
      <div class="card">
        <div class="col-main">
          <div class="brand"><img src="${logoUrl}" alt=""><span>galfredev · Boxhead</span></div>
          <h1>Boxhead: Horda</h1>
          <div class="sub">Hasta 6 jugadores contra la horda. Mejor oleada: <b>${bestWave || 1}</b></div>
          <div class="chips">${arenaChips}</div>
          <div class="chips">${modeChips}<div class="chip ${friendlyFire ? 'on' : ''}">Fuego amigo: ${friendlyFire ? 'Sí' : 'No'}</div></div>
          <div class="roster">${seatHtml}</div>
          <div class="hint-bar">El líder (★) elige mapa y arranca desde su celular. Entre oleadas todos eligen mejora.</div>
          ${sponsorStrip()}
        </div>
        <div class="col-qr">
          <div class="qr-box">${qrSvg(qrCode)}</div>
          <div class="qr-hint">Escaneá para entrar con tu celular</div>
        </div>
      </div>`;
    return;
  }

  if (phase === 'perk' && sim) {
    const rows = sim.players.map((p) => `
      <div class="podium-row">
        <div class="podium-left"><span class="dot" style="background:${hex(p.color)}"></span>${esc(p.name)}</div>
        <div>${p.pickedPerk ? 'Listo ✓' : 'Eligiendo mejora en su celular…'}</div>
      </div>`).join('');
    overlay.innerHTML = `
      <div class="card podium">
        <div class="brand" style="justify-content:center"><img src="${logoUrl}" alt=""><span>Oleada ${sim.wave} superada</span></div>
        <h1>Elegí tu mejora</h1>
        <div class="sub">Siguiente oleada en ${Math.ceil(perkTime)} s</div>
        <div class="podium-list">${rows}</div>
      </div>`;
    return;
  }

  if (phase === 'over' && sim) {
    const sorted = sim.players.slice().sort((a, b) => b.score - a.score);
    const rows = sorted.map((p, idx) => `
      <div class="podium-row ${idx === 0 ? 'first' : ''}">
        <div class="podium-left"><span class="dot" style="background:${hex(p.color)}"></span>${idx + 1}. ${esc(p.name)}</div>
        <div>${p.score} pts · ${p.kills} bajas</div>
      </div>`).join('');
    overlay.innerHTML = `
      <div class="card podium">
        <div class="brand" style="justify-content:center"><img src="${logoUrl}" alt=""><span>Fin de la horda</span></div>
        <h1>Llegaron a la oleada ${sim.wave}</h1>
        <div class="sub">Récord del proyector: oleada ${bestWave}</div>
        <div class="podium-list">${rows}</div>
        <div class="hint-bar">El líder puede reiniciar o volver a la sala desde su celular.</div>
      </div>`;
  }
}

// --- Dibujo 2.5D estilo clásico Boxhead ---
const actors: (Enemy | Player)[] = [];
const byDepth = (a: Enemy | Player, b: Enemy | Player) => a.y-b.y || a.id-b.id;
let lastHud = '';
function draw(dt: number): void {
  const pixelScale = canvas.width/1280; ctx.setTransform(pixelScale,0,0,pixelScale,0,0);
  if (!sim) {
    ctx.fillStyle = '#25272b';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    return;
  }

  ctx.save();
  if (shake > 0) {
    const s = shake * 12;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    shake = Math.max(0, shake - dt * 4);
  }

  // 1. Piso + sangre acumulada en 1 sola llamada!
  ctx.scale(1/ARENA_SCALE,1/ARENA_SCALE);
  ctx.drawImage(floorCanvas, 0, 0, WORLD_W, WORLD_H);

  if (sim.supplyBeacon) drawDrop(ctx, sim.supplyBeacon, sim.time);

  // 3. Cajas y aumentos 3D flotantes (con animación de levitación, brillo y rotación).
  const blink = Math.floor(sim.time * 6) % 2 === 0;
  for (let i = 0; i < sim.crates.length; i++) {
    const c = sim.crates[i];
    if (c.kind === 'supply') { capsule(ctx, c.x, c.y, 1); continue; }
    const isPower = c.kind !== 'ammo' && c.kind !== 'med';
    const bob = Math.sin(sim.time * 5.2 + c.id) * (isPower ? 6 : 3);
    const spinW = isPower ? 0.72 + Math.abs(Math.cos(sim.time * 3.1 + c.id)) * 0.35 : 1;
    const sz = isPower ? 24 : 20;
    const halfW = (sz * spinW) * 0.5;
    const halfH = sz * 0.5;
    const cy = c.y - 6 - bob;

    // Sombra dinámica en el piso (se achica cuando sube el aumento)
    const shScale = 1 - bob * 0.03;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 9, 13 * shScale, 6 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    const style =
      c.kind === 'double' ? { top: '#e4a32b', side: '#9e6b12', txt: '#111', icon: '2X', halo: 'rgba(228,163,43,0.35)' }
      : c.kind === 'frenzy' ? { top: '#ff7b33', side: '#a63e0c', txt: '#111', icon: '⚡', halo: 'rgba(255,123,51,0.35)' }
      : c.kind === 'shield' ? { top: '#38e8ff', side: '#117e96', txt: '#111', icon: '🛡', halo: 'rgba(56,232,255,0.35)' }
      : c.kind === 'freeze' ? { top: '#6cc4f0', side: '#23688f', txt: '#111', icon: '❄', halo: 'rgba(108,196,240,0.35)' }
      : c.kind === 'magnet' ? { top: '#c48bff', side: '#6d39a8', txt: '#111', icon: 'M', halo: 'rgba(196,139,255,0.35)' }
      : c.kind === 'nuke' ? { top: '#ff5555', side: '#941818', txt: '#fff', icon: '☢', halo: 'rgba(255,85,85,0.4)' }
      : c.kind === 'med' ? { top: blink ? '#ffffff' : '#ff4466', side: '#991b30', txt: '#e63946', icon: '+', halo: 'rgba(255,68,102,0.22)' }
      : { top: blink ? '#f1c257' : '#c98a1a', side: '#784f08', txt: '#111', icon: 'A', halo: 'rgba(228,163,43,0.2)' };

    // Halo pulsante en el piso
    ctx.strokeStyle = style.halo;
    ctx.lineWidth = isPower ? 3 : 2;
    ctx.beginPath();
    ctx.arc(c.x, c.y + 4, (isPower ? 18 : 14) + Math.sin(sim.time * 6 + c.id) * 2.5, 0, Math.PI * 2);
    ctx.stroke();

    // Cubo 2.5D (cara frontal + cara superior biselada)
    ctx.fillStyle = style.side;
    ctx.fillRect(c.x - halfW, cy - halfH + 5, halfW * 2, sz);
    ctx.fillStyle = style.top;
    ctx.fillRect(c.x - halfW, cy - halfH, halfW * 2, sz);
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillRect(c.x - halfW, cy - halfH, halfW * 2, 4);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x - halfW, cy - halfH, halfW * 2, sz);

    ctx.fillStyle = style.txt;
    ctx.font = '800 13px Archivo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.icon, c.x, cy + 1);
  }

  // 4. Props 2.5D: barriles cilíndricos, minas, muros falsos, torretas.
  for (let i = 0; i < sim.props.length; i++) {
    const pr = sim.props[i];
    if (pr.kind === 'barrel') {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(pr.x + 4, pr.y + 10, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a81919';
      ctx.fillRect(pr.x - 12, pr.y - 14, 24, 26);
      ctx.fillStyle = '#e03131';
      ctx.fillRect(pr.x - 9, pr.y - 14, 14, 26);
      ctx.fillStyle = '#e4a32b';
      ctx.fillRect(pr.x - 12, pr.y - 3, 24, 6);
      // Tapa superior 3D del barril
      ctx.fillStyle = '#ff6b57';
      ctx.beginPath();
      ctx.ellipse(pr.x, pr.y - 14, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 2;
      ctx.strokeRect(pr.x - 12, pr.y - 14, 24, 26);
    } else if (pr.kind === 'mine') {
      ctx.fillStyle = '#262626';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = blink ? '#ff3333' : '#661111';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'wall') {
      ctx.fillStyle = '#8b6e4b';
      ctx.fillRect(pr.x - 18, pr.y - 18, 36, 36);
      ctx.strokeStyle = '#2a1f14';
      ctx.lineWidth = 2;
      ctx.strokeRect(pr.x - 18, pr.y - 18, 36, 36);
    } else if (pr.kind === 'turret') {
      ctx.fillStyle = '#334433';
      ctx.fillRect(pr.x - 12, pr.y - 12, 24, 24);
      ctx.strokeStyle = '#7dff6b';
      ctx.lineWidth = 2;
      ctx.strokeRect(pr.x - 12, pr.y - 12, 24, 24);
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(pr.x, pr.y);
      ctx.lineTo(pr.x + pr.aimX * 18, pr.y + pr.aimY * 18);
      ctx.stroke();
    }
  }

  actors.length = 0;
  for (const enemy of sim.enemies) actors.push(enemy);
  for (const player of sim.players) actors.push(player);
  actors.sort(byDepth);
  for (const actor of actors) {
    if ('weapon' in actor) drawPlayer(actor); else drawEnemy(actor);
  }

  for (const bullet of sim.projectiles) drawProjectile(ctx, bullet);

  // 8. Humo y fuego cuadrado de explosiones (icónico de Boxhead).
  for (let i = 0; i < MAX_SMOKE; i++) {
    if (smLife[i] <= 0) continue;
    smLife[i] -= dt;
    smX[i] += smVx[i] * dt;
    smY[i] += smVy[i] * dt;
    ctx.globalAlpha = Math.max(0, smLife[i] * 2);
    ctx.fillStyle = smColor[i];
    const s = smSize[i];
    ctx.fillRect(smX[i] - s * 0.5, smY[i] - s * 0.5, s, s);
  }
  ctx.globalAlpha = 1;

  // 9. Textos flotantes (+Munición, ¡Reanimado!).
  ctx.font = '600 14px Archivo, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < MAX_FLOAT; i++) {
    if (flLife[i] <= 0) continue;
    flLife[i] -= dt;
    flY[i] -= dt * 28;
    ctx.globalAlpha = Math.max(0, flLife[i]);
    ctx.fillStyle = flColor[i];
    ctx.fillText(flText[i], flX[i], flY[i]);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Barra de jefe arriba si hay un jefe vivo.
  const boss = sim.enemies.find((e) => e.kind === 'boss');
  if (boss) {
    const bw = 360;
    const bx = (PLAN_W - bw) * 0.5;
    ctx.fillStyle = 'rgba(14, 14, 18, 0.85)';
    ctx.fillRect(bx - 6, 62, bw + 12, 22);
    ctx.fillStyle = '#331115';
    ctx.fillRect(bx, 68, bw, 10);
    ctx.fillStyle = '#ff2a38';
    ctx.fillRect(bx, 68, bw * Math.max(0, boss.hp / boss.maxHp), 10);
    ctx.fillStyle = '#ffd447';
    ctx.font = '600 11px Archivo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEFE DEMONIO', PLAN_W * 0.5, 58);
  }

  // HUD superior.
  let totalScore = 0;
  for (let i = 0; i < sim.players.length; i++) totalScore += sim.players[i].score;
  const hudKey = `${sim.wave}|${sim.enemies.length}|${sim.combo}|${totalScore}|${bestWave}`;
  if (hudKey !== lastHud) {
    lastHud = hudKey;
    const mult = Math.min(25, 1 + Math.floor(sim.combo / 3));
    hud.innerHTML = `
    <div class="pill">Oleada ${sim.wave} <small>Enemigos ${sim.enemies.length}</small></div>
    ${sim.combo >= 3 ? `<div class="pill combo-pill">COMBO x${mult} <small>${sim.combo} bajas</small></div>` : ''}
    <div class="pill">${totalScore} pts <small>Récord Ol. ${bestWave || 1}</small></div>`;
  }
}

const shadeCache = new Map<string, [string, string]>();
function shades(paint: string): [string, string] {
  let s = shadeCache.get(paint);
  if (s) return s;
  const m = /^#([0-9a-f]{6})$/i.exec(paint);
  if (!m) { s = [paint, paint]; shadeCache.set(paint, s); return s; }
  const v = parseInt(m[1], 16), r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  const mix = (tr: number, tg: number, tb: number, a: number) =>
    `rgb(${Math.round(r * (1 - a) + tr * a)},${Math.round(g * (1 - a) + tg * a)},${Math.round(b * (1 - a) + tb * a)})`;
  s = [mix(255, 255, 224, 0.32), mix(12, 15, 18, 0.42)];
  shadeCache.set(paint, s);
  return s;
}

// Cara frontal, tapa y lateral con una misma luz oblicua para toda la arena.
function blockHead(x: number, y: number, w: number, h: number, lift: number, paint: string): void {
  const [topCol, sideCol] = shades(paint);
  ctx.fillStyle = paint; ctx.fillRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + lift, y - lift); ctx.lineTo(x + w + lift, y - lift);
  ctx.lineTo(x + w, y); ctx.closePath(); ctx.fillStyle = topCol; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + lift, y - lift); ctx.lineTo(x + w + lift, y + h - lift);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fillStyle = sideCol; ctx.fill();
}

function drawEnemy(en: Enemy): void {
  const s = en.r;
  const frozen = sim ? sim.freezeT > 0 : false;
  const bob = frozen || !sim ? 0 : Math.abs(Math.sin(sim.time * 9 + en.id)) * 3;
  // Sombra.
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  if (legacy) {
    ctx.fillRect(en.x - s * 0.85, en.y + s * 0.42, s * 1.75, s * 0.56);
  } else {
    ctx.beginPath();
    ctx.ellipse(en.x + 2, en.y + s * 0.72, s * 0.95, s * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const bodyCol = en.hitFlash > 0
    ? '#ffffff'
    : frozen ? '#5ab8e8'
    : en.kind === 'boss' ? '#990018'
    : en.kind === 'demon' ? '#d91e2a'
    : en.kind === 'bloater' ? '#6d8a2d'
    : en.kind === 'runner' ? '#9ed468'
    : '#766e65';
  const headCol = en.hitFlash > 0
    ? '#ffffff'
    : frozen ? '#9ee2ff'
    : en.kind === 'boss' || en.kind === 'demon' ? '#ff2a38'
    : en.kind === 'runner' ? '#adc698' : '#c7c2a9';

  // Botas desparejas y mangas cortadas: mantiene la silueta cuadrada en movimiento.
  ctx.fillStyle = '#313237';
  ctx.fillRect(en.x-s*.64,en.y+s*.47,s*.46,s*.45-bob*.45);
  ctx.fillRect(en.x+s*.18,en.y+s*.48,s*.47,s*.36+bob*.45);
  ctx.fillStyle = bodyCol;
  ctx.fillRect(en.x-s*.92,en.y-bob,s*.30,s*.53);
  ctx.fillRect(en.x+s*.65,en.y+s*.08-bob,s*.34,s*.49);
  // Torso cuadrado + cabeza cuadrada 2.5D (con relieve superior y bobbing).
  ctx.fillStyle = bodyCol;
  ctx.fillRect(en.x - s * 0.72, en.y - s * 0.3 - bob, s * 1.44, s * 1.0);
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 2;
  ctx.strokeRect(en.x - s * 0.72, en.y - s * 0.3 - bob, s * 1.44, s * 1.0);

  blockHead(en.x-s*.82,en.y-s*1.2-bob,s*1.64,s*1.08,s*.32,headCol);
  ctx.fillStyle = '#53242a'; ctx.fillRect(en.x-s*.53,en.y-s*.55-bob,s*.2,s*.28);
  ctx.fillStyle = '#292928'; ctx.fillRect(en.x-s*.25,en.y-s*.42-bob,s*.67,s*.14);
  ctx.fillStyle = '#dad3b7'; ctx.fillRect(en.x,en.y-s*.42-bob,s*.12,s*.1);

  // Cuernos para demonios y corona para jefes.
  if (en.kind === 'demon' || en.kind === 'boss') {
    ctx.fillStyle = en.kind === 'boss' ? '#ffd447' : '#2a0808';
    ctx.fillRect(en.x - s * 0.65, en.y - s * 1.42, 5, s * 0.3);
    ctx.fillRect(en.x + s * 0.65 - 5, en.y - s * 1.42, 5, s * 0.3);
  }

  // Ojos mirando hacia el objetivo.
  const ex = en.aimX * s * 0.25;
  const ey = en.aimY * s * 0.15;
  ctx.fillStyle = en.kind === 'demon' || en.kind === 'boss' ? '#ffe566' : '#111';
  ctx.fillRect(en.x + ex - 5, en.y - s * 0.75 + ey - bob, 3, 3);
  ctx.fillRect(en.x + ex + 2, en.y - s * 0.75 + ey - bob, 3, 3);

  // Barra de vida solo para jefes o enemigos heridos.
  if (en.kind === 'boss' || en.hp < en.maxHp) {
    const bw = s * 2;
    ctx.fillStyle = '#111';
    ctx.fillRect(en.x - bw * 0.5, en.y - s * 1.48, bw, 5);
    ctx.fillStyle = en.kind === 'boss' ? '#ffd447' : '#e63946';
    ctx.fillRect(en.x - bw * 0.5, en.y - s * 1.48, bw * Math.max(0, en.hp / en.maxHp), 5);
  }
}

function drawPlayer(p: Player): void {
  if (p.dead) return;
  const col = hex(p.color);

  // Sombra.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 11, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (p.downed) {
    // Jugador caído + aro de reanimación.
    ctx.strokeStyle = '#ff5555';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
    ctx.stroke();
    if (p.reviveT > 0) {
      ctx.strokeStyle = '#7dff6b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, -Math.PI / 2, -Math.PI / 2 + (p.reviveT / 1.5) * Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = col;
    ctx.fillRect(p.x - 13, p.y - 6, 26, 12);
    ctx.fillStyle = (CHARACTERS[p.look] || CHARACTERS[0]).skin;
    ctx.fillRect(p.x - 8, p.y - 10, 16, 12);
    ctx.fillStyle = '#fff';
    ctx.font = '600 12px Archivo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`AYUDA ${Math.ceil(p.bleedT)}s`, p.x, p.y - 26);
    return;
  }

  // Auras de aumentos activos (Escudo, 2X Daño, Frenesí, Imán).
  if (p.shieldHp > 0) {
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 2, 23, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (p.doubleT > 0 || p.frenzyT > 0) {
    ctx.strokeStyle = p.doubleT > 0 ? '#e4a32b' : '#ff7b33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 2, 19 + Math.sin((sim ? sim.time : 0) * 10) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Contorno oscuro para mantener visible la dirección de mira en cualquier piso.
  ctx.strokeStyle = '#111519';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(p.x + p.aimX * 18, p.y + p.aimY * 18);
  ctx.lineTo(p.x + p.aimX * 34, p.y + p.aimY * 34);
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.stroke();

  const moving = Math.hypot(p.vx, p.vy) > 25;
  const bob = moving && sim ? Math.abs(Math.sin(sim.time * 13 + p.id)) * 3.2 : 0;

  const cooldown = WEAPON_BY_ID[p.weapon].cooldown / (p.rateMult * (p.frenzyT > 0 ? 2.1 : 1));
  const since = cooldown - p.fireCd;
  drawFighter(ctx, p.x, p.y, {
    look: p.look,
    color: col,
    aimX: p.aimX,
    aimY: p.aimY,
    bob,
    stride: moving && sim ? (sim.time * 2.1 + p.id * 0.37) % 1 : 0,
    weapon: p.weapon,
    recoil: Math.min(3, Math.max(0, 1 - since / .055) * 2),
    flash: p.fireCd > 0 ? Math.max(0, 1 - since / .05) : 0,
    hit: p.hitFlash > 0,
    dash: p.dashT > 0,
  });

  // Nombre corto + barrita de vida.
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px Archivo, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#111519';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeText(p.name, p.x, p.y - 44);
  ctx.fillText(p.name, p.x, p.y - 44);
  ctx.fillStyle = '#111';
  ctx.fillRect(p.x - 16, p.y - 40, 32, 4);
  ctx.fillStyle = p.hp > 40 ? '#7dff6b' : '#ff5555';
  ctx.fillRect(p.x - 16, p.y - 40, 32 * (p.hp / p.maxHp), 4);
}

// boxhead.html?demo=6 larga una partida sin celulares, con los personajes caminando en ronda y disparando.
const demoQuery = new URLSearchParams(location.search).get('demo');
const demoPlayers = demoQuery === null ? 0 : Math.max(1, Math.min(MAX_PLAYERS, Number(demoQuery) || 6));
const demoPose = new URLSearchParams(location.search).has('pose');
function driveDemo(): void {
  if (!sim) return;
  for (let i = 0; i < sim.players.length; i++) {
    const p = sim.players[i];
    const a = sim.time * 0.7 + i * 1.05;
    if (demoPose) {
      // Formados en fila y girando en el lugar: sirve para mirar armas y personajes de cerca.
      p.x = WORLD_W / 2 + (i - (sim.players.length - 1) / 2) * 90; p.y = WORLD_H / 2;
      sim.setInput(p.id, 0, 0, false, false, false);
      p.hp = p.maxHp; p.aimX = Math.cos(a); p.aimY = Math.sin(a); p.fireCd = (sim.time * 3 + i * 0.3) % 1 < 0.2 ? WEAPON_BY_ID[p.weapon].cooldown : 0;
    } else sim.setInput(p.id, Math.cos(a), Math.sin(a), true, false, false);
    const want = WEAPONS[(i + Math.floor(sim.time / 6)) % WEAPONS.length].id;
    if (p.weapon !== want) { p.unlocked = WEAPONS.map((w) => w.id); p.weapon = want; }
  }
}

// --- Loop principal ---
let lastTs = performance.now();
let acc = 0;

const shouldDraw = wallRenderer();
function loop(ts: number): void {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;

  if (phase === 'play' && sim) {
    acc += dt;
    while (acc >= TICK) {
      acc -= TICK;
      if (demoPlayers > 0) driveDemo();
      sim.step(TICK);
      for (let i = 0; i < sim.events.length; i++) {
        const ev = sim.events[i];
        if (ev.kind === 'shot') {
          sound.shot(ev.weapon);
          if (ev.weapon === 'pistol' || ev.weapon === 'uzi' || ev.weapon === 'shotgun') {
            stampShell(ev.x, ev.y);
            const spread = ev.weapon === 'shotgun' ? 4 : 1, len = ev.weapon === 'pistol' ? 22 : 31;
            spawnSmoke(ev.x + ev.ax*len, ev.y + ev.ay*len, spread, 45, '#d6b98a', ev.weapon==='uzi' ? 3 : 5);
          } else if (ev.weapon === 'railgun') {
            spawnSmoke(ev.x + ev.ax*35, ev.y + ev.ay*35, 2, 68, '#bbd3d4', 4);
          } else if (ev.weapon === 'rocket') {
            spawnSmoke(ev.x-ev.ax*7,ev.y-ev.ay*7,4,65,'#a89f91',7);
          }
        } else if (ev.kind === 'blood') {
          stampBlood(ev.x, ev.y, ev.big, ev.color);
          if (ev.big) spawnSmoke(ev.x, ev.y, 6, 120, ev.color, 7);
        } else if (ev.kind === 'death') {
          sound.death(ev.enemy);
        } else if (ev.kind === 'podInbound') {
          sound.inbound();
        } else if (ev.kind === 'podLand') {
          sound.land();
          shake = Math.max(shake,.26); spawnSmoke(ev.x,ev.y,9,80,'#9c9688',8);
        } else if (ev.kind === 'boom') {
          sound.boom(ev.r);
          shake = 0.8;
          stampScorch(ev.x, ev.y, ev.r);
          spawnSmoke(ev.x, ev.y, 16, 230, '#ff8822', 14);
          spawnSmoke(ev.x, ev.y, 10, 140, '#444444', 18);
        } else if (ev.kind === 'pickup') {
          sound.pickup();
          spawnFloat(ev.x, ev.y - 16, ev.label, ev.color);
        } else if (ev.kind === 'dash') {
          sound.dash();
          spawnSmoke(ev.x, ev.y, 5, 90, hex(ev.color), 8);
        } else if (ev.kind === 'waveClear') {
          if (sim.wave > bestWave) {
            bestWave = sim.wave;
            try { localStorage.setItem('gd.boxhead.wave', String(bestWave)); } catch { /* */ }
          }
          phase = 'perk';
          perkTime = 12;
          sound.wave();
          renderOverlay();
          broadcast(true);
        } else if (ev.kind === 'gameOver') {
          card = anotar(ficha(sim, sim.wave > 1 && sim.wave > bestWave));
          if (sim.wave > bestWave) {
            bestWave = sim.wave;
            try { localStorage.setItem('gd.boxhead.wave', String(bestWave)); } catch { /* */ }
          }
          phase = 'over';
          renderOverlay();
          broadcast(true);
        }
      }
      if (phase !== 'play') break;
    }
    broadcast(false);
  } else if (phase === 'perk' && sim) {
    perkTime -= dt;
    renderOverlay();
    broadcast(false);
    if (perkTime <= 0) {
      // Auto-elige la primera opción para quien no tocó a tiempo.
      for (let i = 0; i < sim.players.length; i++) {
        const p = sim.players[i];
        if (!p.pickedPerk && p.perkChoices.length > 0) sim.pickPerk(p.id, p.perkChoices[0]);
      }
      nextWave();
    }
  }

  if (phase === 'play' && sim) arcade.tick(ts); else arcade.rest();
  if (shouldDraw(ts, phase === 'lobby')) draw(dt);
  requestAnimationFrame(loop);
}

// Exponer helper mínimo para depuración si hace falta.

if (demoPlayers > 0) setTimeout(startMatch, 400);
renderOverlay();
requestAnimationFrame(loop);

onGalleryReady(() => { if (sim) bakeFloor(); });
