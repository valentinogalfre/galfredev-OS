import './phone.css';
import { cabecera, estadoDe } from '../ui/cabecera';
import { connect } from '../net/link';
import { botonImagen, engancharImagen } from '../historial/compartir';
import { goFull, holdStill } from '../futbol/touch';
import { engancharAfuera, pantallaAfuera, type Afuera } from '../ui/afuera';
import { ARRIVE_BONUS, COLORS, COURSE_METERS, MAPS, MODES, POWERS, TRACK_GUIDE, type Command, type FromRoom, type PowerKind, type Seat, type Shared } from './protocol';

holdStill();
goFull();

const hash = new URLSearchParams(location.hash.slice(1));
const room = hash.get('r') ?? '';
const fromRemote = hash.get('c') === '1';
const presetName = hash.get('n') ?? '';
const app = document.getElementById('app')!;

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

let myId: number | null = null;
let myKey = sessionStorage.getItem(`gd.gravedad.k.${room}`) || '';
let myName = presetName || localStorage.getItem('gd.jname') || localStorage.getItem('gd.gravedad.n') || '';
let vibeOn = localStorage.getItem('gd.gravedad.vibe') !== '0';
let shared: Shared | null = null;
let online = false;
let menuOpen = false;
/** Por qué la sala lo dejó afuera, si lo dejó. */
let problem: Afuera | null = null;
let guideOpen = false;
let pressPulse = false;

const link = connect<FromRoom>(
  () => ({ t: 'join', room, name: myName || 'Jugador', key: myKey }),
  (msg) => {
    if (msg.t === 'joined') {
      myId = msg.id;
      myKey = msg.key;
      if (!myName) myName = msg.name;
      try { sessionStorage.setItem(`gd.gravedad.k.${room}`, myKey); } catch { /* */ }
      render();
    } else if (msg.t === 'all') {
      shared = msg.d;
      document.body.classList.toggle('playing', shared.phase === 'play' || shared.phase === 'count');
      render();
    } else if (msg.t === 'error') {
      problem = msg.code;
      if (msg.code === 'out') sessionStorage.removeItem(`gd.gravedad.k.${room}`);
      document.body.classList.remove('playing');
      render();
    }
  },
  (up) => {
    online = up;
    render();
  },
);

function cmd(d: Command): void {
  link.send({ t: 'cmd', d });
}

function triggerFlip(): void {
  link.send({ t: 'in', s: 0, x: 0, y: 0, b: 0, n: 0, k: 1 });
  setTimeout(() => link.send({ t: 'in', s: 0, x: 0, y: 0, b: 0, n: 0, k: 0 }), 55);
  if (vibeOn && navigator.vibrate) navigator.vibrate(18);
  pressPulse = true;
  const zone = document.getElementById('flip-zone');
  if (zone) {
    zone.classList.add('hit');
    setTimeout(() => {
      pressPulse = false;
      zone.classList.remove('hit');
    }, 80);
  }
}

function mySeat(): Seat | undefined {
  if (!shared || myId === null) return undefined;
  return shared.seats.find((s) => s.id === myId);
}

function render(): void {
  if (problem) {
    app.innerHTML = pantallaAfuera(problem);
    engancharAfuera(app);
    return;
  }
  if (!shared) {
    app.innerHTML = `<div class="screen"><div class="box"><div class="title">Gravedad</div><div style="margin-top:8px;opacity:0.75">${online ? 'Conectando a la sala…' : 'Buscando el proyector…'}</div></div></div>`;
    return;
  }

  const isLead = myId !== null && shared.lead === myId;
  const seat = mySeat();
  const colorHex = seat ? hex(seat.color) : '#38e8ff';

  // Pantalla de juego: 1 botón gigante (sin mirar el celu).
  if (shared.phase === 'play' || shared.phase === 'count' || shared.phase === 'round') {
    const alive = seat ? seat.alive : false;
    const dir = seat ? seat.dir : 1;
    const arrow = dir === 1 ? '▲' : '▼';
    const powerBadges: string[] = [];
    if (seat?.shield) powerBadges.push('Escudo');
    if (seat?.turbo) powerBadges.push('Turbo');
    if (seat && seat.airFlips > 0) powerBadges.push(`Doble x${seat.airFlips}`);

  const bg = !alive && shared.phase === 'play'
      ? '#111111'
      : dir === 1
        ? `linear-gradient(180deg, #111111 0%, ${colorHex}2b 100%)`
        : `linear-gradient(0deg, #111111 0%, ${colorHex}2b 100%)`;

    app.innerHTML = `
      <div class="pad" style="background:${bg}">
        <div class="top-bar">
          <div class="status-chip" style="border-color:${colorHex}">${esc(seat ? seat.name : myName)} · ${seat?.percent ?? 0}% · ${livesText(seat)}${powerBadges.length ? ` · ${powerBadges.join(' · ')}` : ''}</div>
          <button class="menu-btn" id="open-menu">Menú</button>
        </div>
        <button class="flip-zone ${pressPulse ? 'hit' : ''}" id="flip-zone" ${!alive && shared.phase === 'play' ? 'disabled' : ''}>
          <div class="arrow" style="color:${alive ? colorHex : '#777'}">${shared.phase === 'count' ? '●' : alive ? arrow : '✕'}</div>
          <div class="flip-text">${shared.phase === 'count' ? 'Preparate' : shared.phase === 'round' ? 'Fin de ronda' : seat?.arrived ? '¡Meta!' : alive ? 'Invertir' : 'Eliminado'}</div>
          <div class="flip-sub">${alive ? 'Tocá en cualquier parte de la pantalla' : seat?.arrived ? `Llegaste con ${seat.sparks} chispas` : 'Esperando la siguiente ronda'}</div>
        </button>
      </div>
      ${menuOpen ? renderMenu(isLead) : ''}`;

    const zone = document.getElementById('flip-zone');
    if (zone && shared.phase === 'play' && alive) {
      zone.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        triggerFlip();
      });
    }
    bindMenu(isLead);
    return;
  }

  // Lobby o pantalla final.
  const swatches = COLORS.map((c) => `<div class="swatch ${seat && seat.color === c ? 'on' : ''}" data-color="${c}" style="background:${hex(c)}"></div>`).join('');
  const mapBtns = MAPS.map((m) => `<button class="btn ${shared!.map === m.id ? 'on' : ''}" data-map="${m.id}">${m.name}</button>`).join('');
  const modeBtns = MODES.map((m) => `<button class="btn ${shared!.mode === m.id ? 'on' : ''}" data-mode="${m.id}">${m.name}</button>`).join('');
  const botBtns = [0, 1, 2, 3, 4].map((b) => `<button class="btn ${shared!.bots === b ? 'on' : ''}" data-bots="${b}">${b}</button>`).join('');

  app.innerHTML = `
    <div class="screen">
      ${cabecera({ juego: 'Gravedad', estado: estadoDe(online, isLead), color: colorHex, volver: fromRemote })}
      <div class="title-row">
        <div><span class="tag">Carrera · 1 botón</span><div class="title">Gravedad</div></div>
        <button class="btn guide-btn" id="open-guide">Guía</button>
      </div>

      ${shared.phase === 'over' ? `
        <div class="box">
          <div class="label">Resultado</div>
          <div style="font-size:20px;font-weight:600;margin-bottom:8px">${shared.winner ? `Primer puesto: ${esc(shared.winner)}` : 'Partida terminada'}</div>
          <div style="opacity:0.75;margin-bottom:10px">Tu recorrido: ${seat?.percent ?? 0}% · Total: ${seat?.points ?? 0} puntos</div>
          ${isLead ? `<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>` : '<div style="opacity:0.7">Esperando al líder…</div>'}
          ${botonImagen(shared.card)}
        </div>` : ''}

      <div class="box">
        <div class="label">Tu corredor</div>
        <div class="row" style="margin-bottom:10px">
          <input type="text" id="name-in" maxlength="14" value="${esc(seat ? seat.name : myName)}" placeholder="Tu nombre">
          <button class="btn" id="save-name" style="margin:0 0 0 8px">Guardar</button>
        </div>
        <div class="swatches">${swatches}</div>
      </div>

      ${isLead && shared.phase === 'lobby' ? `
        <div class="box">
          <div class="label">Mapa</div>
          <div class="row">${mapBtns}</div>
          <div class="map-note">${COURSE_METERS[shared.map]} m · ${MAP_NOTE[shared.map]}</div>
          <div class="label" style="margin-top:6px">Modo</div>
          <div class="row">${modeBtns}</div>
          <div class="label" style="margin-top:6px">Bots</div>
          <div class="row">${botBtns}</div>
          <button class="btn primary" id="start">Empezar</button>
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      ` : shared.phase === 'lobby' ? `
        <div class="box" style="text-align:center;opacity:0.8">Esperando a que el líder largue la partida…</div>
      ` : ''}
    </div>
    ${guideOpen ? renderGuide() : ''}`;

  const guideBtn = document.getElementById('open-guide');
  if (guideBtn) guideBtn.onclick = () => { guideOpen = true; render(); };
  const guideClose = document.getElementById('close-guide');
  if (guideClose) guideClose.onclick = () => { guideOpen = false; render(); };

  const saveBtn = document.getElementById('save-name');
  const nameIn = document.getElementById('name-in') as HTMLInputElement | null;
  if (saveBtn && nameIn) {
    saveBtn.onclick = () => {
      const val = nameIn.value.trim().slice(0, 14);
      if (!val) return;
      myName = val;
      try { localStorage.setItem('gd.jname', val); } catch { /* */ }
      cmd({ a: 'name', name: val });
    };
  }
  app.querySelectorAll<HTMLElement>('[data-color]').forEach((el) => {
    el.onclick = () => cmd({ a: 'color', color: Number(el.dataset.color) });
  });
  app.querySelectorAll<HTMLElement>('[data-map]').forEach((el) => {
    el.onclick = () => cmd({ a: 'map', map: el.dataset.map as Shared['map'] });
  });
  app.querySelectorAll<HTMLElement>('[data-mode]').forEach((el) => {
    el.onclick = () => cmd({ a: 'mode', mode: el.dataset.mode as Shared['mode'] });
  });
  app.querySelectorAll<HTMLElement>('[data-bots]').forEach((el) => {
    el.onclick = () => cmd({ a: 'bots', bots: Number(el.dataset.bots) });
  });
  const startBtn = document.getElementById('start');
  if (startBtn) startBtn.onclick = () => cmd({ a: 'start' });
  const againBtn = document.getElementById('again');
  if (againBtn) againBtn.onclick = () => cmd({ a: 'again' });
  engancharImagen(document, shared.phase === 'over' ? shared.card : null);
  const lobbyBtn = document.getElementById('to-lobby');
  if (lobbyBtn) lobbyBtn.onclick = () => cmd({ a: 'lobby' });
  const exitBtn = document.getElementById('exit-game');
  if (exitBtn) exitBtn.onclick = () => cmd({ a: 'exit' });
}

const MAP_NOTE: Record<Shared['map'], string> = {
  lab: 'la más tranquila, para aprender',
  reactor: 'pisos que suben y bajan',
  inversor: 'zonas que te dan vuelta solas',
  caos: 'de todo, y cada vez más rápido',
};

function livesText(seat: Seat | undefined): string {
  if (!seat) return '';
  return seat.lives === 1 ? 'última vida' : `${seat.lives} vidas`;
}

const GLYPH: Record<PowerKind, string> = {
  escudo: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" fill="none"/>',
  pulso: '<circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="6" fill="none"/><circle cx="12" cy="12" r="9.5" fill="none" opacity=".5"/>',
  turbo: '<path d="M14 2L5 13h6l-2 9 9-12h-6z" fill="currentColor" stroke="none"/>',
  doble: '<path d="M5 11l7-7 7 7M5 20l7-7 7 7" fill="none"/>',
  quiebre: '<path d="M2 8h7l2 4-4 4H2M22 8h-6l2 4-4 4h8" fill="none"/>',
};

function token(kind: PowerKind): string {
  return `<span class="token" style="color:${POWERS[kind].color}"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${GLYPH[kind]}</svg></span>`;
}

function renderGuide(): string {
  const powers = (Object.keys(POWERS) as PowerKind[]).map((k) => `
    <div class="g-row">
      ${token(k)}
      <div class="g-text"><b style="color:${POWERS[k].color}">${POWERS[k].label}</b><span>${POWERS[k].what}</span><i>${POWERS[k].tip}</i></div>
    </div>`).join('');
  const track = TRACK_GUIDE.map((t) => `
    <div class="g-row">
      <span class="chip" style="background:${t.color}"></span>
      <div class="g-text"><b>${t.name}</b><span>${t.what}</span></div>
    </div>`).join('');
  return `
    <div class="modal guide" id="guide">
      <div class="guide-card">
        <div class="guide-head"><div class="title">Guía</div><button class="btn" id="close-guide">Cerrar</button></div>
        <div class="guide-body">
          <div class="label">Cómo se juega</div>
          <p>Tu corredor avanza solo. Tocá la pantalla para dar vuelta la gravedad y pasar del piso al techo.</p>
          <p>Tenés 3 vidas por ronda: si te caés, volvés un poco más atrás. Sin vidas quedás afuera hasta la próxima.</p>
          <div class="label">Puntos</div>
          <p>1 punto por cada 1 % de pista, 1 por chispa, y un extra por llegar a la meta: ${ARRIVE_BONUS.join(', ')} según el orden.</p>
          <div class="label">Fichas de poder</div>
          <p>Giran en la pista. Se usan solas al tocarlas.</p>
          ${powers}
          <div class="label">En la pista</div>
          ${track}
        </div>
      </div>
    </div>`;
}

function renderMenu(isLead: boolean): string {
  return `
    <div class="modal" id="modal">
      <div class="modal-card">
        <div class="title" style="margin-bottom:14px">Menú</div>
        <button class="btn on" id="m-resume">Seguir</button>
        ${isLead ? `
          <button class="btn" id="m-again">Reiniciar partida</button>
          <button class="btn" id="m-lobby">Volver a la sala</button>
          <button class="btn danger" id="m-exit">Cerrar en el proyector</button>
        ` : ''}
      </div>
    </div>`;
}

function bindMenu(isLead: boolean): void {
  const openBtn = document.getElementById('open-menu');
  if (openBtn) openBtn.onclick = () => { menuOpen = true; render(); };
  const resume = document.getElementById('m-resume');
  if (resume) resume.onclick = () => { menuOpen = false; render(); };
  if (isLead) {
    const again = document.getElementById('m-again');
    if (again) again.onclick = () => { menuOpen = false; cmd({ a: 'again' }); };
    const lobby = document.getElementById('m-lobby');
    if (lobby) lobby.onclick = () => { menuOpen = false; cmd({ a: 'lobby' }); };
    const exit = document.getElementById('m-exit');
    if (exit) exit.onclick = () => { menuOpen = false; cmd({ a: 'exit' }); };
  }
}

render();
