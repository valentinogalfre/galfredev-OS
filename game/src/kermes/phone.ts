/** El celular de Noche de Kermés: armás tu muñeco, apostás en secreto, jugás cada puesto y guardás tus premios. */
import './phone.css';
import { connect, type Link } from '../net/link';
import { goFull, holdStill } from '../futbol/touch';
import { drawAvatar } from './avatar.ts';
import {
  CHAPTERS, COLORS, COLOR_NAMES, COSMETICS, LENGTHS, MAX_BET, PARTS, cosmeticsOf, defaultLook, emptyStats, gameOf, payout, prizeOf,
  type Command, type FromRoom, type GameId, type Mine, type NightLength, type Part, type PublicSeat, type Wire,
} from './protocol.ts';

holdStill();
goFull();

const hash = new URLSearchParams(location.hash.slice(1));
const room = hash.get('r') ?? '';
const app = document.getElementById('app')!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rgb = (hex: number) => `rgb(${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255})`;
const store = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
const buzz = (ms: number) => { if (navigator.vibrate) navigator.vibrate(ms); };

let myId: number | null = null;
let myKey = sessionStorage.getItem(`gd.kermes.k.${room}`) || '';
let myName = (hash.get('n') || localStorage.getItem('gd.jname') || '').trim();
let shared: Wire | null = null;
let mine: Mine = { look: defaultLook(0), ready: false, alive: true, row: null, awards: [], unlock: [], place: 0, prizes: [], bet: 0, used: null, stats: emptyStats(), buzz: 0, hud: '' };
let gotMine = false;
let online = false;
let problem = '';
let menuOpen = false;
let albumOpen = false;
let link: Link | null = null;
/** Lo último que se dibujó: si no cambió no se toca, para no perder un toque a medio hacer. */
let drawn = '';
let padX = 0;
let padY = 0;
let holding = false;
let betPick = 0;
let betRound = -1;

function join(): void {
  if (link || !myName) return;
  link = connect<FromRoom>(
    () => ({ t: 'join', room, name: myName, key: myKey }),
    (msg) => {
      if (msg.t === 'joined') {
        myId = msg.id;
        myKey = msg.key;
        problem = '';
        try { sessionStorage.setItem(`gd.kermes.k.${room}`, myKey); } catch { /* sin almacenamiento */ }
      } else if (msg.t === 'all') shared = msg.d;
      else if (msg.t === 'you') {
        mine = msg.d;
        gotMine = true;
        if (mine.buzz) buzz(mine.buzz);
      } else if (msg.t === 'error') {
        problem = msg.code === 'full' ? 'La kermés está llena: entran ocho.' : msg.code === 'room' ? 'Esa sala ya no existe. Escaneá de nuevo el código de la pared.' : msg.code === 'moved' ? 'Entraste desde otro lado con este nombre.' : 'No se pudo entrar. Probá de nuevo.';
      } else if (msg.t === 'host' && !msg.on) shared = null;
      render();
    },
    (up) => { online = up; render(); },
  );
}

const cmd = (d: Command): void => { if (link) link.send({ t: 'cmd', d }); };
const me = (): PublicSeat | undefined => (shared && myId !== null ? shared.seats.find((s) => s.id === myId) : undefined);
const playing = (): boolean => !!shared && (shared.phase === 'play' || shared.phase === 'ensayo');

let sentInput = '';
setInterval(() => {
  if (!link || !playing()) return;
  const text = `${Math.round(padX * 100) / 100},${Math.round(padY * 100) / 100},${holding ? 1 : 0}`;
  if (text === sentInput && !padX && !padY && !holding) return;
  sentInput = text;
  link.send({ t: 'in', s: 0, x: Math.round(padX * 100) / 100, y: Math.round(padY * 100) / 100, b: 0, n: holding ? 1 : 0, k: 0 });
}, 40);

// La sala corta al celular que no dice nada por un rato: un latido la mantiene abierta en la plaza y en las esperas.
let beat = 0;
setInterval(() => { if (link) link.send({ t: 'ping', n: ++beat }); }, 2000);

// --- Pedazos de pantalla ---
function head(s: Wire | null, sub: string): string {
  const seat = me();
  return `<header><div><div class="marca">Noche de Kerm<i>é</i>s</div><div class="tag">${esc(sub)}</div></div>`
    + `<div class="head-right">${seat && s && s.phase !== 'lobby' ? `<div class="fichas"><b>${seat.chips}</b> fichas</div>` : ''}<button class="btn chico" data-act="menu">${menuOpen ? 'Cerrar' : 'Menú'}</button></div></header>`;
}

function stepper(label: string, value: string, act: string, sub = ''): string {
  return `<div class="paso"><button class="btn flecha" data-act="${act}" data-d="-1" aria-label="Anterior">‹</button><div class="medio"><div class="tag">${esc(label)}</div><b>${esc(value)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`
    + `<button class="btn flecha" data-act="${act}" data-d="1" aria-label="Siguiente">›</button></div>`;
}

function menuHtml(s: Wire): string {
  const lead = s.lead === myId;
  return `<div class="box"><div class="label">Menú</div>`
    + (lead ? stepper('Volumen de la pared', String(s.volume), 'volume') : `<p class="nota">El volumen y el largo de la noche los maneja quien entró primero.</p>`)
    + (lead && s.phase !== 'lobby' && s.phase !== 'podium' ? `<button class="btn ancho" data-act="skip">Saltear esta espera</button>` : '')
    + (lead && s.phase !== 'lobby' ? `<button class="btn ancho" data-act="lobby">${s.phase === 'podium' ? 'Volver a la plaza' : 'Cortar la noche y volver a la plaza'}</button>` : '')
    + (lead ? `<button class="btn ancho peligro" data-act="close">Cerrar la kermés</button>` : '')
    + `<button class="btn ancho" data-act="rename">Cambiar mi nombre</button></div>`;
}

function albumHtml(): string {
  const stats = mine.stats;
  return PARTS.map((p) => `<div class="label">${p.name}</div><div class="album">${cosmeticsOf(p.id).map((c) => {
    const got = c.got(stats);
    return `<div class="cosa ${got ? 'si' : ''}"><b>${esc(c.name)}</b><small>${got ? (c.how ? 'Desbloqueado' : 'De entrada') : esc(c.how)}</small></div>`;
  }).join('')}</div>`).join('');
}

function lobbyHtml(s: Wire, seat: PublicSeat): string {
  const lead = s.lead === myId;
  const stats = mine.stats;
  const count = (part: Part) => { const all = cosmeticsOf(part); return `${all.filter((c) => c.got(stats)).length} de ${all.length}`; };
  const nameOf = (part: Part) => (COSMETICS.find((c) => c.part === part && c.id === mine.look[part]) || { name: '' }).name;
  const total = COSMETICS.filter((c) => c.got(stats)).length;
  const length = LENGTHS.find((l) => l.id === s.length) as NightLength;
  const ch = CHAPTERS[s.chapter];
  return `<div class="retrato" style="--c:${rgb(COLORS[seat.color])}"><canvas id="yo" width="240" height="240" data-look="${esc(Object.values(mine.look).join('-'))}"></canvas><div><div class="tag">Tu muñeco</div><div class="title">${esc(seat.name)}</div>`
    + `<div class="nota">${stats.noches} ${stats.noches === 1 ? 'noche' : 'noches'} · ${stats.ganadas} ganadas · ${stats.puestos} puestos</div></div></div>`
    + `<div class="box">${stepper('Color', COLOR_NAMES[seat.color], 'look-color')}${PARTS.map((p) => stepper(p.name, nameOf(p.id), `look-${p.id}`, count(p.id))).join('')}</div>`
    + `<button class="btn ancho" data-act="album">${albumOpen ? 'Cerrar el álbum' : `Álbum: ${total} de ${COSMETICS.length} cosas`}</button>`
    + (albumOpen ? `<div class="box">${albumHtml()}</div>` : '')
    + `<div class="box"><div class="label">Capítulo ${s.chapter + 1}</div><b class="cap">${esc(ch.title)}</b><p class="nota">${esc(ch.text)}</p></div>`
    + (lead
      ? `<div class="box"><div class="label">La noche</div>${stepper('Largo', `${length.name} · ${length.rounds} puestos`, 'length')}${stepper('Muñecos del club', String(s.bots), 'bots', 'Juegan solos para completar')}</div>`
        + `<button class="btn grande" data-act="start">Empezar la noche</button>`
      : `<div class="box espera">Cuando estén todos, ${esc((s.seats.find((x) => x.id === s.lead) || { name: 'el anfitrión' }).name)} da comienzo.</div>`);
}

function prizesHtml(s: Wire, usable: boolean): string {
  if (!mine.prizes.length) return `<div class="box"><div class="label">Tus premios</div><p class="nota">Todavía no tenés ninguno. Después de cada puesto se elige uno; el último elige primero.</p></div>`;
  return `<div class="box"><div class="label">Tus premios</div>${mine.prizes.map((id) => {
    const p = prizeOf(id);
    const can = usable && p.active && !mine.used && !(id === 'farol' && s.seats.length < 3);
    return `<div class="premio"><div><div class="tag">${esc(p.kind)}</div><b>${esc(p.name)}</b><small>${esc(p.desc)}</small></div>`
      + (p.active ? `<button class="btn ${can ? 'on' : ''}" data-act="use" data-prize="${id}" ${can ? '' : 'disabled'}>Usar</button>` : `<div class="tag solo">Solo</div>`) + `</div>`;
  }).join('')}${mine.used ? `<p class="nota">Usaste: ${esc(prizeOf(mine.used).name)}.</p>` : ''}</div>`;
}

function betHtml(s: Wire, seat: PublicSeat): string {
  const spec = gameOf(s.game || 'latas');
  const max = Math.min(MAX_BET, seat.chips);
  if (betRound !== s.round) { betRound = s.round; betPick = 0; }
  betPick = Math.min(betPick, max);
  const top = Math.max(1, Math.floor(s.seats.length / 2));
  const done = mine.ready;
  return `<div class="box"><div class="tag">Sale</div><div class="title">${esc(spec.name)}</div><p class="nota">${esc(spec.rule)}${s.final ? ' Es el último: vale doble.' : ''}</p></div>`
    + `<div class="box"><div class="label">Tu apuesta, en secreto</div><div class="apuesta">${[0, 1, 2, 3].map((n) => `<button class="btn ficha ${betPick === n ? 'on' : ''}" data-act="pick" data-n="${n}" ${n > max || done ? 'disabled' : ''}>${n}</button>`).join('')}</div>`
    + `<p class="nota">${max === 0 ? 'Todavía no tenés fichas para apostar.' : `Si quedás entre los ${top} primeros, ganás lo apostado. Si no, lo perdés.`}</p></div>`
    + prizesHtml(s, !done)
    + `<button class="btn grande ${done ? 'on' : ''}" data-act="bet" ${done ? 'disabled' : ''}>${done ? `Listo · apostaste ${mine.bet}` : betPick ? `Apostar ${betPick} y listo` : 'Paso, sin apostar'}</button>`;
}

function controlHtml(s: Wire): string {
  const spec = gameOf(s.game || 'latas');
  const out = !mine.alive;
  const top = `<div class="juego-top"><div><div class="tag">${s.phase === 'ensayo' ? 'Ensayo · no cuenta' : `Quedan ${s.left} s`}</div><b>${esc(spec.name)}</b></div><div class="hud" id="hud">${esc(mine.hud)}</div></div>`
    + (s.phase === 'ensayo' ? `<p class="nota tip">${esc(spec.tip)}</p>` : '');
  if (out) return `${top}<div class="box espera">Quedaste afuera de este puesto. Mirá la pared.</div>`;
  const second = spec.second ? `<button class="btn accion dos" data-tap="1">${esc(spec.second)}</button>` : '';
  if (spec.control === 'pad+boton') return `${top}<div class="mando"><div class="pad" id="pad"><i id="perilla"></i><span class="tag">Arrastrá para mover</span></div><button class="btn accion" data-tap="0">${esc(spec.button)}</button></div>`;
  if (spec.control === 'boton') return `${top}<div class="mando col"><button class="btn accion enorme" data-tap="0">${esc(spec.button)}</button>${second}</div>`;
  const hold = spec.control === 'riel+mantener';
  return `${top}<div class="mando col"><div class="pad riel" id="pad"><i id="perilla"></i><span class="tag">Deslizá a los lados</span></div>`
    + `<button class="btn accion" ${hold ? 'data-hold="1"' : 'data-tap="0"'}>${esc(spec.button)}${hold ? '<small>Mantené apretado</small>' : ''}</button></div>`;
}

function scoreHtml(s: Wire): string {
  const row = mine.row;
  if (!row) return `<div class="box espera">Se reparten las fichas.</div>`;
  return `<div class="box resultado"><div class="tag">${esc(gameOf(s.game || 'latas').name)}</div><div class="lugar">${row.place + 1}°</div><div class="gano">+${row.won} fichas</div>`
    + (row.bet ? `<p class="nota ${row.betWon > 0 ? 'bien' : 'mal'}">Apuesta: ${row.betWon > 0 ? `ganaste ${row.betWon}` : `perdiste ${-row.betWon}`}</p>` : '')
    + (row.used ? `<p class="nota">Usaste ${esc(prizeOf(row.used).name)}.</p>` : '') + `</div>`
    + `<div class="box"><div class="label">Cómo paga un puesto</div><p class="nota">${[0, 1, 2, 3].map((p) => `${p + 1}° ${payout(p) * (s.final ? 2 : 1)}`).join(' · ')}</p></div>`;
}

function prizeHtml(s: Wire): string {
  const picker = s.seats.find((x) => x.id === s.picker);
  if (s.picker !== myId) return `<div class="box espera">Elige ${esc(picker ? picker.name : '…')}. Va primero el que salió último.</div>${prizesHtml(s, false)}`;
  return `<div class="box"><div class="tag">Te toca · ${s.left} s</div><div class="title">Elegí un premio</div>${mine.prizes.length >= 2 ? `<p class="nota">Tenés las manos llenas: el nuevo reemplaza al más viejo.</p>` : ''}</div>`
    + s.offer.map((id, i) => { const p = prizeOf(id); return `<button class="btn carta" data-act="take" data-i="${i}"><span class="tag">${esc(p.kind)}</span><b>${esc(p.name)}</b><small>${esc(p.desc)}</small></button>`; }).join('');
}

function podiumHtml(s: Wire, seat: PublicSeat): string {
  const place = mine.place + 1;
  const got = mine.unlock.length ? { names: mine.unlock } : null;
  const awards = mine.awards;
  const ch = s.newChapter >= 0 ? CHAPTERS[s.newChapter] : null;
  return `<div class="box resultado"><div class="tag">Terminó la noche</div><div class="lugar">${place}°</div><div class="gano">${seat.chips} fichas</div></div>`
    + (awards.length ? `<div class="box"><div class="label">Tus galardones</div>${awards.map((a) => `<div class="premio"><div><b>${esc(a.name)}</b><small>${esc(a.why)}</small></div></div>`).join('')}</div>` : '')
    + (got ? `<div class="box nuevo"><div class="label">Desbloqueaste</div><b class="cap">${got.names.map(esc).join(' · ')}</b><p class="nota">Ya los podés usar en tu muñeco.</p></div>` : '')
    + (ch ? `<div class="box nuevo"><div class="label">Capítulo nuevo</div><b class="cap">${esc(ch.title)}</b><p class="nota">${esc(ch.text)}</p><p class="nota">${esc(ch.adds)}.</p></div>` : '')
    + (s.lead === myId ? `<button class="btn grande" data-act="lobby">Otra noche</button><button class="btn ancho" data-act="close">Salir</button>` : `<div class="box espera">El anfitrión decide si va otra noche.</div>`);
}

function render(): void {
  let html: string;
  let sub = '';
  if (!myName) {
    html = `<div class="screen"><header><div class="marca">Noche de Kerm<i>é</i>s</div></header><div class="box"><div class="title">¿Cómo te llamás?</div>`
      + `<p class="nota">Con ese nombre el proyector guarda tu muñeco y todo lo que vayas desbloqueando.</p><div class="row"><input id="nombre" type="text" maxlength="14" autocomplete="off" placeholder="Tu nombre"><button class="btn on" data-act="name">Entrar</button></div></div></div>`;
  } else if (problem) {
    html = `<div class="screen">${head(null, 'Sin entrar')}<div class="box espera">${esc(problem)}</div><button class="btn ancho" data-act="rename">Cambiar mi nombre</button></div>`;
  } else if (!online || !shared || myId === null || (!gotMine && me())) {
    html = `<div class="screen">${head(null, 'Conectando')}<div class="box espera">Buscando la kermés…</div></div>`;
  } else {
    const s = shared;
    const seat = me();
    let body: string;
    if (!seat) { sub = 'Mirando'; body = `<div class="box espera">La noche ya empezó. Entrás en la próxima.</div>`; }
    else if (menuOpen) { sub = 'Menú'; body = menuHtml(s); }
    else if (s.phase === 'lobby') { sub = 'La plaza'; body = lobbyHtml(s, seat); }
    else if (s.phase === 'spin') {
      sub = s.final ? 'Último puesto' : `Puesto ${s.round + 1} de ${s.rounds}`;
      body = s.chooser === myId
        ? `<div class="box"><div class="tag">Vas último · ${s.left} s</div><div class="title">Elegí el último puesto</div><p class="nota">Vale doble. Elegí el que mejor te sale.</p></div>${s.choices.map((g) => `<button class="btn carta" data-act="choose" data-game="${g}"><b>${esc(gameOf(g).name)}</b><small>${esc(gameOf(g).rule)}</small></button>`).join('')}`
        : `<div class="box espera">${s.chooser !== null ? 'El que va último elige el puesto final.' : 'Gira la ruleta. Mirá la pared.'}</div>${prizesHtml(s, false)}`;
    } else if (s.phase === 'bet') { sub = s.final ? 'Último puesto · doble' : `Puesto ${s.round + 1} de ${s.rounds}`; body = betHtml(s, seat); }
    else if (s.phase === 'ensayo' || s.phase === 'play') { sub = s.phase === 'ensayo' ? 'Ensayo' : 'Jugando'; body = controlHtml(s); }
    else if (s.phase === 'score') { sub = 'Reparto'; body = scoreHtml(s); }
    else if (s.phase === 'prize') { sub = 'Premios'; body = prizeHtml(s); }
    else { sub = 'Podio'; body = podiumHtml(s, seat); }
    html = `<div class="screen ${playing() && !menuOpen ? 'fija' : ''}" style="--c:${rgb(COLORS[seat ? seat.color : 0])}">${head(s, sub)}${body}</div>`;
  }
  // Mientras se juega, el reloj y el texto del puesto cambian sin redibujar los botones.
  const key = playing() && !menuOpen ? html.replace(/Quedan \d+ s/, '').replace(/<div class="hud" id="hud">[^<]*/, '').replace(/<b>\d+<\/b> fichas/, '') : html;
  if (key === drawn) {
    const hud = document.getElementById('hud');
    if (hud && hud.textContent !== mine.hud) hud.textContent = mine.hud;
    return;
  }
  const typing = document.activeElement && document.activeElement.id === 'nombre';
  if (typing && !myName) return;
  drawn = key;
  padX = 0; padY = 0; holding = false;
  app.innerHTML = html;
  wire();
}

function wire(): void {
  const canvas = document.getElementById('yo') as HTMLCanvasElement | null;
  const seat = me();
  if (canvas && seat) drawAvatar(canvas.getContext('2d') as CanvasRenderingContext2D, mine.look, 240, 'normal');
  const pad = document.getElementById('pad');
  const knob = document.getElementById('perilla');
  if (pad && knob) {
    const rail = pad.classList.contains('riel');
    let id = -1;
    let ox = 0;
    let oy = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const reach = rail ? pad.clientWidth * 0.36 : Math.min(pad.clientWidth, pad.clientHeight) * 0.3;
      let dx = (e.clientX - ox) / reach;
      let dy = rail ? 0 : (e.clientY - oy) / reach;
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      padX = dx; padY = dy;
      knob.style.transform = `translate(${dx * reach}px,${dy * reach}px)`;
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1; padX = 0; padY = 0;
      knob.style.transform = '';
      pad.classList.remove('on');
    };
    pad.addEventListener('pointerdown', (e) => {
      if (id !== -1) return;
      id = e.pointerId;
      const box = pad.getBoundingClientRect();
      // El riel se mide desde el medio; el trackpad, desde donde apoyaste el dedo.
      ox = rail ? box.left + box.width / 2 : e.clientX;
      oy = e.clientY;
      pad.setPointerCapture(e.pointerId);
      pad.classList.add('on');
      move(e);
      e.preventDefault();
    });
    pad.addEventListener('pointermove', move);
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
  }
  app.querySelectorAll<HTMLElement>('[data-tap]').forEach((b) => {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      cmd({ a: 'tap', b: b.dataset.tap === '1' ? 1 : 0 });
      b.classList.add('pulsa');
      setTimeout(() => b.classList.remove('pulsa'), 120);
      buzz(8);
    });
  });
  app.querySelectorAll<HTMLElement>('[data-hold]').forEach((b) => {
    const set = (v: boolean) => (e: Event) => { e.preventDefault(); holding = v; b.classList.toggle('pulsa', v); };
    b.addEventListener('pointerdown', (e) => { b.setPointerCapture((e as PointerEvent).pointerId); set(true)(e); });
    b.addEventListener('pointerup', set(false));
    b.addEventListener('pointercancel', set(false));
  });
}

app.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
  if (!b || (b as HTMLButtonElement).disabled) return;
  const act = b.dataset.act as string;
  const d = b.dataset.d === '-1' ? -1 : 1;
  if (act === 'name') {
    const input = document.getElementById('nombre') as HTMLInputElement | null;
    const name = (input ? input.value : '').trim().slice(0, 14);
    if (!name) return;
    myName = name;
    store('gd.jname', name);
    join();
  } else if (act === 'rename') {
    store('gd.jname', '');
    try { sessionStorage.removeItem(`gd.kermes.k.${room}`); } catch { /* sin almacenamiento */ }
    if (link) link.send({ t: 'leave' });
    location.hash = `r=${room}`;
    location.reload();
    return;
  } else if (act === 'menu') menuOpen = !menuOpen;
  else if (act === 'album') albumOpen = !albumOpen;
  else if (act.indexOf('look-') === 0) cmd({ a: 'look', part: act.slice(5) as Part | 'color', d });
  else if (act === 'length' || act === 'bots' || act === 'volume') cmd({ a: act, d });
  else if (act === 'start' || act === 'skip' || act === 'close') cmd({ a: act });
  else if (act === 'lobby') { menuOpen = false; cmd({ a: 'lobby' }); }
  else if (act === 'pick') betPick = Number(b.dataset.n) || 0;
  else if (act === 'bet') cmd({ a: 'bet', n: betPick });
  else if (act === 'use') cmd({ a: 'use', prize: b.dataset.prize as Mine['prizes'][number] });
  else if (act === 'take') cmd({ a: 'take', i: Number(b.dataset.i) || 0 });
  else if (act === 'choose') cmd({ a: 'choose', game: b.dataset.game as GameId });
  buzz(6);
  render();
});
app.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.target as HTMLElement).id === 'nombre') (app.querySelector('[data-act="name"]') as HTMLElement).click();
});

join();
render();
