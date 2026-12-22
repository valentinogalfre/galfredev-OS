/** El celular de Enjambre: un trackpad para moverse, dos botones y las cartas de mejora. */
import './phone.css';
import { cabecera, estadoDe } from '../ui/cabecera';
import { connect } from '../net/link';
import { botonImagen, engancharImagen } from '../historial/compartir';
import { goFull, holdStill } from '../futbol/touch';
import { engancharAfuera, pantallaAfuera, type Afuera } from '../ui/afuera';
import { openGuide } from './guide';
import { makePreview, type Preview } from './preview';
import { DEFAULT_SETTINGS, DIFFICULTIES, HEROES, ITEMS, RARITIES, SECTORS, SKILLS, cardText, type Card, type Command, type Difficulty, type FromRoom, type HeroId, type SeatState, type Shared } from './protocol';

holdStill();
goFull();

const hash = new URLSearchParams(location.hash.slice(1));
const room = hash.get('r') ?? '';
const fromRemote = hash.get('c') === '1';
const app = document.getElementById('app')!;
const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const store = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
const buzz = (ms: number) => { if (navigator.vibrate) navigator.vibrate(ms); };

let myId: number | null = null;
let myKey = sessionStorage.getItem(`gd.enjambre.k.${room}`) || '';
let myName = hash.get('n') || localStorage.getItem('gd.jname') || '';
let lefty = localStorage.getItem('gd.enjambre.lefty') === '1';
let shared: Shared | null = null;
let online = false;
let menuOpen = false;
/** Por qué la sala lo dejó afuera, si lo dejó. */
let problem: Afuera | null = null;
let screen = '';
/** Lo que ya se dibujó en la pantalla de cartas: no se redibuja si no cambió, para no perder un toque. */
let drawn = '';
let joyX = 0;
let joyY = 0;
let dashing = false;
let ulting = false;
let wasDown = false;
let preview: Preview | null = null;
let releaseControls = () => {};

window.addEventListener('blur', () => releaseControls());
window.addEventListener('pagehide', () => releaseControls());
window.addEventListener('orientationchange', () => releaseControls());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseControls();
});

const link = connect<FromRoom>(
  () => ({ t: 'join', room, name: myName || 'Jugador', key: myKey }),
  (msg) => {
    if (msg.t === 'joined') {
      myId = msg.id;
      myKey = msg.key;
      if (!myName) myName = msg.name;
      try { sessionStorage.setItem(`gd.enjambre.k.${room}`, myKey); } catch { /* sin almacenamiento */ }
      const hero = localStorage.getItem('gd.enjambre.hero');
      if (hero) cmd({ a: 'hero', hero: hero as HeroId });
      render();
    } else if (msg.t === 'all') {
      shared = msg.d;
      render();
    } else if (msg.t === 'error') {
      problem = msg.code;
      if (msg.code === 'out') sessionStorage.removeItem(`gd.enjambre.k.${room}`);
      releaseControls();
      document.body.classList.remove('playing');
      render();
    }
  },
  (up) => {
    if (!up) releaseControls();
    online = up;
    sentInput = '';
    render();
  },
);

function cmd(d: Command): void {
  link.send({ t: 'cmd', d });
}

// Lo mismo que ya se mandó no se repite: con varios celulares, la sala recibe sólo los cambios y un latido.
let sentInput = '', sentAt = 0;
function sendInput(): void {
  if (!online || !shared || shared.phase !== 'play') return;
  const x = Math.round(joyX * 100) / 100, y = Math.round(joyY * 100) / 100;
  const n = dashing ? 1 : 0, k = ulting ? 1 : 0;
  const text = `${x},${y},${n},${k}`, now = Date.now();
  if (text === sentInput && now - sentAt < 240) return;
  sentInput = text; sentAt = now;
  link.send({ t: 'in', s: 0, x, y, b: 0, n, k });
}
setInterval(sendInput, 40);

function me(): SeatState | undefined {
  if (!shared || myId === null) return undefined;
  return shared.seats.find((s) => s.id === myId);
}

/** Los ajustes del proyector: los toca el líder y quedan guardados allá. */
function settingsHtml(s: Shared): string {
  const st = s.settings || DEFAULT_SETTINGS;
  const opt = (k: string, v: number, label: string, on: boolean) => `<button class="btn chico ${on ? 'on' : ''}" data-set="${k}" data-v="${v}">${label}</button>`;
  return `
    <div class="ajuste"><span>Volumen</span><div class="vol">
      <button class="btn chico" data-set="vol" data-v="${Math.max(0, st.vol - 1)}">−</button>
      <div class="vol-bar">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<i class="${n <= st.vol ? 'on' : ''}" data-set="vol" data-v="${n}"></i>`).join('')}</div>
      <button class="btn chico" data-set="vol" data-v="${Math.min(10, st.vol + 1)}">+</button>
    </div></div>
    <div class="ajuste"><span>Temblor de cámara</span><div>${opt('shake', 0, 'No', st.shake === 0)}${opt('shake', 1, 'Poco', st.shake === 1)}${opt('shake', 2, 'Normal', st.shake === 2)}</div></div>
    <div class="ajuste"><span>Números de daño</span><div>${opt('nums', 1, 'Sí', st.nums)}${opt('nums', 0, 'No', !st.nums)}</div></div>
    <div class="ajuste"><span>Cuadros por segundo</span><div>${opt('fps', 1, 'Ver', st.fps)}${opt('fps', 0, 'Ocultar', !st.fps)}</div></div>`;
}
function bindSettings(): void {
  app.querySelectorAll<HTMLElement>('[data-set]').forEach((node) => {
    node.onclick = () => cmd({ a: 'set', k: node.dataset.set as 'vol', v: Number(node.dataset.v) });
  });
}

/** La hoja del personaje: números, habilidades y objetos, con de dónde sale cada cosa. */
function sheetHtml(seat: SeatState): string {
  const st = seat.stats;
  const stat = (label: string, v: string) => `<div><small>${label}</small><b>${v}</b></div>`;
  return `
    <div class="hoja">${st ? stat('Daño', `${st.dmg}%`) + stat('Ritmo', `${st.rate}%`) + stat('Área', `${st.area}%`) + stat('Velocidad', `${st.speed}%`) + stat('Crítico', `${st.crit}%`) + stat('Armadura', `${st.armor}%`) : ''}</div>
    ${seat.skills.map((k) => {
      const sk = SKILLS.find((x) => x.id === k.id)!;
      const extra = Math.round((k.pow + (k.contract ? 0.25 : 0)) * 100);
      return `<div class="linea" style="--c:${sk.color}"><b>${k.evo ? sk.evo : sk.name}</b><small>${sk.sponsor} · nivel ${k.lv}${extra ? ` · +${extra}% daño` : ''}${k.contract ? ' · contrato' : ''}</small></div>`;
    }).join('')}
    ${seat.items.map((o) => {
      const it = ITEMS.find((x) => x.id === o.id)!;
      return `<div class="linea obj"><b>${it.name}</b><small>${it.sponsor} · nivel ${o.lv}</small></div>`;
    }).join('')}`;
}

function heroOf(id: HeroId) {
  return HEROES.find((h) => h.id === id) || HEROES[0];
}
function startOf(id: HeroId) {
  const start = heroOf(id).start;
  return SKILLS.find((k) => k.id === start) || SKILLS[0];
}

function cardHtml(c: Card, i: number): string {
  const t = cardText(c);
  if (!t) return '';
  const rar = RARITIES[c.rarity] || RARITIES[0];
  const tier = c.kind === 'evo' ? 'Evolución' : rar.name;
  return `<button class="cardx r${c.rarity}${c.kind === 'evo' ? ' evo' : ''}" data-card="${i}" style="--c:${t.color};--r:${rar.color}">
    <small><span>${t.from}</span><i>${tier}</i></small><b>${t.title}</b>${t.desc}
    ${t.bonus ? `<em>${t.bonus}</em>` : ''}<u>${t.why}</u></button>`;
}

function render(): void {
  if (problem) {
    screen = 'afuera';
    app.innerHTML = pantallaAfuera(problem);
    engancharAfuera(app);
    return;
  }
  if (!shared) {
    screen = 'wait';
    app.innerHTML = `<div class="screen"><div class="box"><span class="tag">Data Center 2.0</span><div class="title">Enjambre</div><div style="margin-top:8px;opacity:.75">${online ? 'Entrando a la sala…' : 'Buscando el proyector…'}</div></div></div>`;
    return;
  }
  const seat = me();
  const playing = shared.phase === 'play' && !!seat;
  document.body.classList.toggle('playing', playing && !menuOpen);
  if (!playing) {
    releaseControls();
    releaseControls = () => {};
    menuOpen = false;
    wasDown = false;
  }
  const isLead = myId !== null && shared.lead === myId;
  if (playing && seat) {
    drawn = '';
    const want = menuOpen ? `play|${JSON.stringify(shared.settings)}|${seat.skills.length}|${seat.items.length}` : 'play';
    if (screen !== want) {
      screen = want;
      drawPad(seat, isLead);
    }
    updatePad(seat);
    return;
  }
  if (shared.phase === 'pick' && seat) {
    screen = 'pick';
    const why = shared.pickWhy === 'cofre' ? 'Cofre escondido · épicas o mejores' : shared.pickWhy === 'token' ? 'Cayó el jefe' : `Nivel ${shared.level}`;
    const key = `pick|${seat.picked}|${JSON.stringify(seat.cards)}|${seat.rerolls}`;
    if (key !== drawn) {
      drawn = key;
      buzz(30);
      app.innerHTML = `
        <div class="screen">
          <div class="head" style="display:flex;justify-content:space-between;align-items:center">
            <div><span class="tag">${why}</span><div class="title">Elegí tu mejora</div></div>
            <div class="badge" id="pick-time">${shared.pickTime} s</div>
          </div>
          ${seat.picked
            ? '<div class="box" style="text-align:center;font-size:var(--f4)">Listo. Esperando al resto…</div>'
            : `<div class="cards">${seat.cards.map(cardHtml).join('')}</div>
               <button class="btn" id="reroll" ${seat.rerolls > 0 ? '' : 'disabled style="opacity:.4"'}>Cambiar cartas (${seat.rerolls})</button>`}
        </div>`;
      app.querySelectorAll<HTMLElement>('[data-card]').forEach((node) => {
        node.onclick = () => {
          buzz(15);
          // La elegida salta y las otras se apagan antes de que el proyector conteste.
          app.querySelectorAll<HTMLElement>('[data-card]').forEach((o) => o.classList.add(o === node ? 'elegida' : 'fuera'));
          cmd({ a: 'pick', i: Number(node.dataset.card) });
        };
      });
      const reroll = document.getElementById('reroll');
      if (reroll) reroll.onclick = () => cmd({ a: 'reroll' });
    } else {
      const time = document.getElementById('pick-time');
      if (time) time.textContent = `${shared.pickTime} s`;
    }
    return;
  }
  drawn = '';
  drawLobby(seat, isLead);
}

function drawLobby(seat: SeatState | undefined, isLead: boolean): void {
  const s = shared!;
  const key = `${s.phase}|${isLead}|${online}|${s.difficulty}|${seat ? `${seat.hero}${seat.name}${seat.color}` : 'x'}|${s.seats.length}|${lefty}|${JSON.stringify(s.settings)}`;
  if (screen === 'lobby' && key === drawn) return;
  // Mientras se escribe el nombre no se redibuja: se perdería lo escrito.
  if (screen === 'lobby' && document.activeElement && document.activeElement.id === 'name-in') return;
  screen = 'lobby';
  drawn = key;
  const ended = s.phase === 'over' || s.phase === 'won';
  const full = !seat && myId !== null;
  app.innerHTML = `
    <div class="screen">
      ${cabecera({ juego: 'Data Center 2.0', estado: estadoDe(online, isLead), color: seat ? hex(seat.color) : undefined, volver: fromRemote })}
      <div class="title-row"><div><span class="tag">Cooperativo · hasta 4</span><div class="title">Enjambre</div></div><button class="btn guide-btn" id="guia">Guía</button></div>
      ${full ? '<div class="box">La sala ya tiene cuatro jugadores. Mirá la partida desde el sillón.</div>' : ''}
      ${ended ? `
        <div class="box">
          <div class="label">${s.phase === 'won' ? 'Datacenter recuperado' : `Cayeron en ${SECTORS[s.sector].name}`}</div>
          <div style="font-size:var(--f5);margin-bottom:8px">Nivel ${s.level} · ${seat ? seat.kills : 0} bajas · ${s.secrets} secretos</div>
          ${isLead ? '<button class="btn primary" id="again">Jugar otra vez</button><button class="btn" id="to-lobby" style="width:100%;margin-top:8px">Volver a la sala</button>' : '<div style="opacity:.75">Esperando al líder…</div>'}
          ${botonImagen(s.card)}
        </div>` : ''}
      ${seat ? `
      <div class="box">
        <div class="label">Tu nombre</div>
        <div class="row">
          <input type="text" id="name-in" maxlength="14" value="${esc(seat.name)}" placeholder="Tu nombre">
          <button class="btn" id="save-name">Guardar</button>
        </div>
      </div>` : ''}
      ${seat && s.phase === 'lobby' ? `
      <div class="box vitrina" style="--c:${hex(seat.color)}">
        <div class="vitrina-arriba">
          <div class="vitrina-marco" id="vitrina"></div>
          <div class="vitrina-ficha">
            <div class="label">Tu personaje</div>
            <b>${heroOf(seat.hero).name}</b>
            <small>${heroOf(seat.hero).role}</small>
            <p>${heroOf(seat.hero).passive}</p>
            <div class="vitrina-datos"><span>Vida <b>${heroOf(seat.hero).hp}</b></span><span>Paso <b>${heroOf(seat.hero).speed}</b></span></div>
            <div class="vitrina-arma" style="--c:${startOf(seat.hero).color}">Arranca con <b>${startOf(seat.hero).name}</b></div>
          </div>
        </div>
        <div class="heroes">${HEROES.map((h) => `<button class="hero ${seat.hero === h.id ? 'on' : ''}" data-hero="${h.id}"><b>${h.name}</b><small>${h.role}</small></button>`).join('')}</div>
      </div>` : ''}
      <div class="box">
        <div class="label">Cómo se juega</div>
        <div class="legend" style="margin-bottom:12px">
          <div><b>TRACKPAD</b> Arrastrá para moverte</div>
          <div><b>ATAQUES</b> Salen solos</div>
          <div><b>ESQUIVE</b> Impulso sin daño; rompe paredes rajadas</div>
          <div><b>DEFINITIVA</b> Se carga matando bichos</div>
        </div>
        <button class="btn" id="guia2" style="width:100%;margin-bottom:8px">Ver la guía completa</button>
        <div class="row">
          <button class="btn ${!lefty ? 'on' : ''}" id="hand-r">Diestro</button>
          <button class="btn ${lefty ? 'on' : ''}" id="hand-l">Zurdo</button>
        </div>
      </div>
      ${isLead && s.phase === 'lobby' ? `
        <div class="box">
          <div class="label">Dificultad</div>
          <div class="row">${DIFFICULTIES.map((d) => `<button class="btn ${s.difficulty === d.id ? 'on' : ''}" data-diff="${d.id}">${d.name}</button>`).join('')}</div>
          <button class="btn primary" id="start">Entrar al datacenter</button>
        </div>
        <div class="box">
          <div class="label">Ajustes del proyector</div>
          ${settingsHtml(s)}
        </div>
        <button class="btn danger" id="exit-game" style="width:100%">Cerrar juego en el proyector</button>
      ` : s.phase === 'lobby' ? '<div class="box" style="text-align:center;opacity:.8">Esperando a que el líder arranque…</div>' : ''}
    </div>`;
  const on = (id: string, fn: () => void) => {
    const node = document.getElementById(id);
    if (node) node.onclick = fn;
  };
  on('guia', openGuide);
  on('guia2', openGuide);
  const slot = document.getElementById('vitrina');
  if (slot && seat) {
    if (!preview) preview = makePreview();
    preview.show(seat.hero, seat.color);
    slot.appendChild(preview.canvas);
  }
  on('save-name', () => {
    const val = (document.getElementById('name-in') as HTMLInputElement).value.trim().slice(0, 14);
    if (!val) return;
    myName = val;
    store('gd.jname', val);
    (document.activeElement as HTMLElement | null)?.blur();
    cmd({ a: 'name', name: val });
  });
  app.querySelectorAll<HTMLElement>('[data-hero]').forEach((node) => {
    node.onclick = () => {
      store('gd.enjambre.hero', node.dataset.hero!);
      cmd({ a: 'hero', hero: node.dataset.hero as HeroId });
    };
  });
  app.querySelectorAll<HTMLElement>('[data-diff]').forEach((node) => {
    node.onclick = () => cmd({ a: 'difficulty', difficulty: node.dataset.diff as Difficulty });
  });
  const hand = (value: boolean) => () => {
    lefty = value;
    store('gd.enjambre.lefty', value ? '1' : '0');
    render();
  };
  on('hand-r', hand(false));
  on('hand-l', hand(true));
  bindSettings();
  on('start', () => cmd({ a: 'start' }));
  on('again', () => cmd({ a: 'again' }));
  engancharImagen(app, ended ? s.card : null);
  on('to-lobby', () => cmd({ a: 'lobby' }));
  on('exit-game', () => cmd({ a: 'exit' }));
}

function drawPad(seat: SeatState, isLead: boolean): void {
  releaseControls();
  const previousScroll = app.querySelector('.modal-card')?.scrollTop;
  app.innerHTML = `
    <div class="pad" id="pad">
      <div class="hud-bar">
        <div class="hp-wrap">
          <span id="my-name" style="font-size:var(--f3);color:${hex(seat.color)}">${esc(seat.name)}</span>
          <div class="hp-bar"><div class="hp-ghost" id="hp-ghost"></div><div class="hp-fill" id="hp-fill"></div><b id="hp-num"></b></div>
        </div>
        <div class="mis" id="mis"></div>
        <button class="wep-btn" id="open-menu">Menú</button>
      </div>
      <div class="controls ${lefty ? 'lefty' : ''}">
        <div class="track" id="track">
          <div class="track-hint">Arrastrá para moverte</div>
          <div class="stick-base" id="stick-base"><div class="stick-knob" id="stick-knob"></div></div>
          <div class="caido">
            <div class="rescue-panel">
              <span id="rescue-title" role="status"></span>
              <b id="rescue-percent"></b>
              <div class="rescue-meter"><i id="rescue-fill"></i></div>
              <small id="caido-txt"></small>
            </div>
          </div>
        </div>
        <div class="botones">
          <button class="act-btn" id="btn-ult">
            <svg class="action-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M19 2 5 18h10l-2 12 14-17H17z"/></svg>
            DEFINITIVA<small id="ult-txt">Cargando</small><i id="ult-fill"></i>
          </button>
          <button class="act-btn ready" id="btn-dash">
            <svg class="action-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 5h7l9 11-9 11H3l9-11zM15 5h7l9 11-9 11h-7l9-11z"/></svg>
            ESQUIVE<small>Listo</small>
          </button>
        </div>
      </div>
    </div>
    ${menuOpen ? `
    <div class="modal"><div class="modal-card">
      <div class="title" style="margin-bottom:16px">${esc(seat.name)}</div>
      ${sheetHtml(seat)}
      ${isLead && shared ? `<div class="label" style="margin-top:8px">Ajustes del proyector</div>${settingsHtml(shared)}` : ''}
      <button class="btn on" id="m-resume">Seguir</button>
      <button class="btn" id="m-guia">Guía</button>
      ${isLead ? '<button class="btn" id="m-again">Reiniciar partida</button><button class="btn" id="m-lobby">Volver a la sala</button><button class="btn danger" id="m-exit">Cerrar en el proyector</button>' : ''}
    </div></div>` : ''}`;

  const track = document.getElementById('track')!;
  const base = document.getElementById('stick-base')!;
  const knob = document.getElementById('stick-knob')!;
  const pad = document.getElementById('pad')!;
  if (menuOpen) pad.inert = true;
  let reach = 56;
  let trackLeft = 0;
  let trackTop = 0;
  const enabled = () => online && !menuOpen && !wasDown && !document.hidden;
  let pid: number | null = null;
  let ox = 0;
  let oy = 0;
  const move = (e: PointerEvent) => {
    let dx = e.clientX - ox;
    let dy = e.clientY - oy;
    const d = Math.hypot(dx, dy);
    // Si el dedo se aleja, el centro lo sigue: nunca hay que volver para cambiar de dirección.
    if (d > reach) {
      ox += (dx / d) * (d - reach);
      oy += (dy / d) * (d - reach);
      dx = (dx / d) * reach;
      dy = (dy / d) * reach;
      place();
    }
    const dead = 6;
    const gain = d > dead ? (Math.min(d, reach) - dead) / ((reach - dead) * Math.min(d, reach)) : 0;
    const wasStill = joyX * joyX + joyY * joyY <= 0.12 ** 2;
    joyX = dx * gain;
    joyY = dy * gain;
    // El primer movimiento sale ya. El arrastre continuo conserva el límite de 25 Hz.
    if (wasStill && joyX * joyX + joyY * joyY > 0.12 ** 2) sendInput();
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  };
  const place = () => {
    base.style.transform = `translate(${ox - trackLeft}px,${oy - trackTop}px)`;
  };
  track.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (pid !== null || e.button !== 0 || !enabled()) return;
    const bounds = track.getBoundingClientRect();
    trackLeft = bounds.left;
    trackTop = bounds.top;
    reach = Math.max(28, Math.min(56, Math.min(bounds.width, bounds.height) * 0.3));
    pid = e.pointerId;
    track.setPointerCapture(e.pointerId);
    ox = e.clientX;
    oy = e.clientY;
    place();
    track.classList.add('on');
    move(e);
  });
  track.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    e.preventDefault();
    move(e);
  });
  const releaseStick = () => {
    const pointer = pid;
    pid = null;
    if (pointer !== null && track.hasPointerCapture(pointer)) track.releasePointerCapture(pointer);
    joyX = joyY = 0;
    track.classList.remove('on');
  };
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pid) return;
    releaseStick();
    sendInput();
  };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);
  track.addEventListener('lostpointercapture', end);

  const press = (id: string, set: (v: boolean) => void, ms: number) => {
    const b = document.getElementById(id)!;
    let pointer: number | null = null;
    let timer: number | undefined;
    const clear = () => {
      window.clearTimeout(timer);
      set(false);
      b.classList.remove('on');
    };
    const release = () => {
      const captured = pointer;
      pointer = null;
      if (captured !== null && b.hasPointerCapture(captured)) b.releasePointerCapture(captured);
    };
    const fire = () => {
      window.clearTimeout(timer);
      set(true);
      b.classList.add('on');
      buzz(ms);
      sendInput();
      // Un toque breve tiene que durar más de un paso de simulación en el proyector.
      timer = window.setTimeout(() => {
        clear();
        sendInput();
      }, 120);
    };
    b.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || pointer !== null || !enabled()) return;
      e.preventDefault();
      pointer = e.pointerId;
      b.setPointerCapture(pointer);
      fire();
    });
    b.addEventListener('pointerup', (e) => {
      if (e.pointerId === pointer) release();
    });
    const cancel = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      release();
      clear();
      sendInput();
    };
    b.addEventListener('pointercancel', cancel);
    b.addEventListener('lostpointercapture', cancel);
    b.addEventListener('keydown', (e) => {
      if ((e.key !== 'Enter' && e.key !== ' ') || !enabled()) return;
      e.preventDefault();
      if (!e.repeat) fire();
    });
    return () => { release(); clear(); };
  };
  const releaseDash = press('btn-dash', (v) => { dashing = v; }, 20);
  const releaseUlt = press('btn-ult', (v) => { ulting = v; }, 40);
  releaseControls = () => {
    releaseStick();
    releaseDash();
    releaseUlt();
    sendInput();
  };

  const sheet = app.querySelector('.modal-card');
  if (sheet && previousScroll !== undefined) sheet.scrollTop = previousScroll;

  const on = (id: string, fn: () => void) => {
    const node = document.getElementById(id);
    if (node) node.onclick = fn;
  };
  const redraw = (open: boolean) => () => {
    menuOpen = open;
    screen = '';
    render();
  };
  on('open-menu', redraw(true));
  bindSettings();
  on('m-resume', redraw(false));
  on('m-again', () => { menuOpen = false; cmd({ a: 'again' }); });
  on('m-lobby', () => { menuOpen = false; cmd({ a: 'lobby' }); });
  on('m-guia', openGuide);
  on('m-exit', () => { menuOpen = false; cmd({ a: 'exit' }); });
}

let skillsKey = '';
function updatePad(seat: SeatState): void {
  const fill = document.getElementById('hp-fill');
  if (fill) {
    const k = seat.hp / seat.maxHp;
    fill.style.width = `${Math.max(0, Math.min(100, k * 100))}%`;
    fill.style.background = seat.downed ? 'var(--caido)' : k > 0.4 ? 'var(--ok)' : 'var(--peligro)';
    const ghost = document.getElementById('hp-ghost');
    if (ghost) ghost.style.width = fill.style.width;
    const num = document.getElementById('hp-num');
    if (num) num.textContent = seat.downed ? 'CAÍDO' : `${Math.max(0, seat.hp)} / ${seat.maxHp}`;
  }
  const pad = document.getElementById('pad');
  pad?.classList.toggle('down', seat.downed);
  pad?.classList.toggle('receiving', seat.downed && !!seat.rescue?.active);
  if (seat.downed && !wasDown) {
    releaseControls();
    buzz(200);
  }
  wasDown = seat.downed;
  if (seat.downed && pad) {
    const percent = seat.rescue?.percent ?? 0;
    const active = !!seat.rescue?.active;
    const title = document.getElementById('rescue-title')!;
    const text = active ? 'Rescate en curso' : percent ? 'Progreso guardado' : 'Esperando ayuda';
    if (title.textContent !== text) title.textContent = text;
    document.getElementById('rescue-percent')!.textContent = `${percent}%`;
    document.getElementById('rescue-fill')!.style.transform = `scaleX(${percent / 100})`;
    document.getElementById('caido-txt')!.textContent = seat.back ? `Volvés automáticamente en ${seat.back} s` : 'Esperá a un compañero';
  }
  const dash = document.getElementById('btn-dash');
  if (dash) {
    dash.classList.toggle('ready', seat.dashReady);
    const txt = dash.querySelector('small');
    if (txt) txt.textContent = seat.dashReady ? 'Listo' : seat.dashWait ? `${(seat.dashWait / 10).toFixed(1).replace('.', ',')} s` : 'Recargando';
  }
  const ult = document.getElementById('btn-ult');
  if (ult) ult.classList.toggle('ready', seat.ult >= 1);
  const ultFill = document.getElementById('ult-fill');
  if (ultFill) ultFill.style.height = `${Math.round(seat.ult * 100)}%`;
  const ultTxt = document.getElementById('ult-txt');
  if (ultTxt) ultTxt.textContent = seat.ult >= 1 ? '¡Lista!' : `${Math.round(seat.ult * 100)}%`;
  const key = seat.skills.map((s) => `${s.id}${s.lv}${s.evo}`).join();
  const mis = document.getElementById('mis');
  if (mis && (key !== skillsKey || !mis.firstChild)) {
    skillsKey = key;
    mis.innerHTML = seat.skills.map((s) => {
      const skill = SKILLS.find((x) => x.id === s.id)!;
      return `<span class="${s.evo ? 'evo' : ''}" style="--c:${skill.color}"><em>${esc(skill.name)}</em>${s.lv}</span>`;
    }).join('');
  }
}

render();
