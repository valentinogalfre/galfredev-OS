/** El celular de Noche de Kermés: armás tu muñeco, apostás en secreto, jugás cada puesto y guardás tus premios. */
import './phone.css';
import { cabecera } from '../ui/cabecera';
import { connect, type Link } from '../net/link';
import { botonImagen, engancharImagen } from '../historial/compartir';
import { goFull, holdStill } from '../futbol/touch';
import { drawAvatar, type Mood } from './avatar.ts';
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
let link: Link | null = null;
/** Lo último que se dibujó: si no cambió no se toca, para no perder un toque a medio hacer. */
let drawn = '';
let padX = 0;
let padY = 0;
let holding = false;
let betPick = 0;
let betRound = -1;
/** Qué parte del muñeco se está eligiendo, y hasta cuándo festeja el retrato por un cambio. */
let tab: Part | 'color' = 'color';
let cheer = 0;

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
let sentAt = 0;
setInterval(() => {
  if (!link || !playing()) return;
  const x = Math.round(padX * 100) / 100;
  const y = Math.round(padY * 100) / 100;
  const n = holding ? 1 : 0;
  const text = `${x},${y},${n}`;
  const now = Date.now();
  if (text === sentInput && ((!x && !y && !n) || now - sentAt < 240)) return;
  sentInput = text;
  sentAt = now;
  link.send({ t: 'in', s: 0, x, y, b: 0, n, k: 0 });
}, 40);

// La sala corta al celular que no dice nada por un rato: un latido la mantiene abierta en la plaza y en las esperas.
let beat = 0;
setInterval(() => { if (link) link.send({ t: 'ping', n: ++beat }); }, 2000);

// --- Pedazos de pantalla ---
/** Cómo se juega cada puesto, en dos pasos que se leen de un vistazo. */
const HOW: Record<GameId, [string, string]> = {
  latas: ['Mové el dedo por el cuadro: la mira lo sigue.', 'Tocá Tirar. Seis pelotas y recargás.'],
  martillo: ['La pesa sube y baja sola.', 'Tocá Golpear cuando esté bien arriba. Son tres golpes.'],
  chocadores: ['Arrastrá para manejar.', 'Embestí para empujar a los demás afuera.'],
  patos: ['Deslizá para caminar alrededor del estanque.', 'Mantené apretado para bajar la caña sobre un pato.'],
  sillas: ['Deslizá para caminar alrededor de las sillas.', 'Cuando la música pare, tocá Sentarme cerca de una.'],
  sortija: ['La calesita gira sola.', 'Tocá Agarrar justo cuando pasás por la sortija.'],
};

function head(s: Wire | null, sub: string): string {
  const seat = me();
  const steps = s && s.phase !== 'lobby' && s.phase !== 'podium'
    ? `<div class="tramo">${Array.from({ length: s.rounds }, (_, i) => `<i class="${i < s.round ? 'ya' : i === s.round ? 'va' : ''}"></i>`).join('')}</div>` : '';
  return cabecera({
    juego: `Kermés · ${esc(sub)}`,
    extra: `${seat && s && s.phase !== 'lobby' ? `<div class="fichas"><b>${seat.chips}</b><span>${seat.chips === 1 ? "ficha" : "fichas"}</span></div>` : ''}<button class="btn chico" data-act="menu">${menuOpen ? 'Cerrar' : 'Menú'}</button>`,
  }) + steps;
}

function stepper(label: string, value: string, act: string, sub = ''): string {
  return `<div class="paso"><button class="btn flecha" data-act="${act}" data-d="-1" aria-label="Menos">‹</button><div class="medio"><div class="tag">${esc(label)}</div><b>${esc(value)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`
    + `<button class="btn flecha" data-act="${act}" data-d="1" aria-label="Más">›</button></div>`;
}

function menuHtml(s: Wire): string {
  const lead = s.lead === myId;
  return `<div class="box"><div class="label">Menú</div>`
    + (lead ? stepper('Volumen de la pared', String(s.volume), 'volume') : `<p class="nota">El volumen y el largo de la noche los maneja quien entró primero.</p>`)
    + `</div>`
    + (lead && s.phase !== 'lobby' && s.phase !== 'podium' ? `<button class="btn ancho" data-act="skip">Saltear esta espera</button>` : '')
    + (lead && s.phase !== 'lobby' ? `<button class="btn ancho" data-act="lobby">${s.phase === 'podium' ? 'Volver a la plaza' : 'Cortar la noche y volver a la plaza'}</button>` : '')
    + `<button class="btn ancho" data-act="rename">Cambiar mi nombre</button>`
    + (lead ? `<button class="btn ancho peligro" data-act="close">Cerrar la kermés</button>` : '');
}

/** El probador: cada opción se ve puesta en tu muñeco antes de elegirla. */
function wardrobeHtml(s: Wire, seat: PublicSeat): string {
  const stats = mine.stats;
  const tabs = [{ id: 'color', name: 'Color' } as { id: Part | 'color'; name: string }].concat(PARTS)
    .map((p) => `<button class="btn tab ${tab === p.id ? 'on' : ''}" data-act="tab" data-tab="${p.id}">${p.name}</button>`).join('');
  let tiles: string;
  if (tab === 'color') {
    const taken = new Set(s.seats.filter((x) => x.id !== myId).map((x) => x.color));
    tiles = COLORS.map((c, i) => `<button class="btn tile color ${seat.color === i ? 'on' : ''}" style="--c:${rgb(c)}" data-act="wear" data-part="color" data-id="${i}" ${taken.has(i) ? 'disabled' : ''}>`
      + `<i></i><b>${COLOR_NAMES[i]}</b>${taken.has(i) ? '<small>Ocupado</small>' : ''}</button>`).join('');
  } else {
    const part = tab;
    tiles = cosmeticsOf(part).map((c) => {
      const got = c.got(stats);
      const look = { ...mine.look, [part]: c.id };
      return `<button class="btn tile ${mine.look[part] === c.id ? 'on' : ''} ${got ? '' : 'falta'}" data-act="wear" data-part="${part}" data-id="${c.id}" ${got ? '' : 'disabled'}>`
        + `<canvas class="mini" width="144" height="144" data-look="${esc(JSON.stringify(look))}"></canvas><b>${esc(c.name)}</b>${got ? '' : `<small>${esc(c.how)}</small>`}</button>`;
    }).join('');
  }
  return `<div class="tabs">${tabs}</div><div class="grilla">${tiles}</div>`;
}

function lobbyHtml(s: Wire, seat: PublicSeat): string {
  const lead = s.lead === myId;
  const stats = mine.stats;
  const total = COSMETICS.filter((c) => c.got(stats)).length;
  const length = LENGTHS.find((l) => l.id === s.length) as NightLength;
  const ch = CHAPTERS[s.chapter];
  const others = s.seats.map((x) => `<span class="quien" style="--c:${rgb(COLORS[x.color])}"><i></i>${esc(x.name)}</span>`).join('');
  return `<div class="heroe"><canvas id="yo" width="360" height="360"></canvas><div class="quien-soy"><div class="tag">Tu muñeco</div><div class="title">${esc(seat.name)}</div>`
    + `<div class="cifras"><div><b>${stats.noches}</b><span>${stats.noches === 1 ? 'noche' : 'noches'}</span></div><div><b>${stats.ganadas}</b><span>ganadas</span></div><div><b>${total}/${COSMETICS.length}</b><span>cosas</span></div></div></div></div>`
    + wardrobeHtml(s, seat)
    + `<div class="box"><div class="label">En la plaza · ${s.seats.length}</div><div class="gente">${others}</div></div>`
    + `<div class="box cinta"><div class="label">Capítulo ${s.chapter + 1}</div><b class="cap">${esc(ch.title)}</b><p class="nota">${esc(ch.text)}</p></div>`
    + (lead
      ? `<div class="box"><div class="label">La noche</div>${stepper('Largo', `${length.name} · ${length.rounds} puestos`, 'length')}${stepper('Muñecos del club', String(s.bots), 'bots', 'Juegan solos para completar')}</div>`
        + `<div class="pie"><button class="btn grande" data-act="start">Empezar la noche</button></div>`
      : `<div class="pie"><div class="box espera">Cuando estén todos, ${esc((s.seats.find((x) => x.id === s.lead) || { name: 'el anfitrión' }).name)} da comienzo.</div></div>`);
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

function gameCard(s: Wire, id: GameId, tagText: string): string {
  const spec = gameOf(id);
  const how = HOW[id];
  return `<div class="box puesto"><div class="tag">${esc(tagText)} · ${esc(spec.sponsor)}</div><div class="title">${esc(spec.name)}</div><p class="nota">${esc(spec.rule)}${s.final ? ' Es el último: vale doble.' : ''}</p>`
    + `<ol class="como"><li><i>1</i>${esc(how[0])}</li><li><i>2</i>${esc(how[1])}</li></ol></div>`;
}

function betHtml(s: Wire, seat: PublicSeat): string {
  const max = Math.min(MAX_BET, seat.chips);
  if (betRound !== s.round) { betRound = s.round; betPick = 0; }
  betPick = Math.min(betPick, max);
  const top = Math.max(1, Math.floor(s.seats.length / 2));
  const done = mine.ready;
  return gameCard(s, s.game || 'latas', 'Sale')
    + `<div class="box"><div class="label">Tu apuesta, en secreto</div><div class="apuesta">${[0, 1, 2, 3].map((n) => `<button class="btn ficha ${betPick === n ? 'on' : ''}" data-act="pick" data-n="${n}" ${n > max || done ? 'disabled' : ''}>${n}</button>`).join('')}</div>`
    + `<p class="nota">${max === 0 ? 'Todavía no tenés fichas para apostar.' : `Si quedás entre los ${top} primeros, ganás lo apostado. Si no, lo perdés.`}</p></div>`
    + prizesHtml(s, !done)
    + `<div class="pie"><button class="btn grande ${done ? 'on' : ''}" data-act="bet" ${done ? 'disabled' : ''}>${done ? `Listo · apostaste ${mine.bet}` : betPick ? `Apostar ${betPick} y listo` : 'Paso, sin apostar'}</button></div>`;
}

function controlHtml(s: Wire): string {
  const spec = gameOf(s.game || 'latas');
  const out = !mine.alive;
  const top = `<div class="juego-top"><div><div class="tag">${s.phase === 'ensayo' ? 'Ensayo · no cuenta' : `Quedan ${s.left} s`}</div><b>${esc(spec.name)}</b></div><div class="hud" id="hud">${esc(mine.hud)}</div></div>`
    + (s.phase === 'ensayo' ? `<p class="nota tip">${esc(HOW[spec.id][0])} ${esc(HOW[spec.id][1])}</p>` : '');
  if (out) return `${top}<div class="box espera">Quedaste afuera de este puesto. Mirá la pared.</div>`;
  const action = (extra = '', inner = '') => `<button class="btn accion ${extra}" ${inner}>${esc(spec.button)}`;
  if (spec.control === 'mira+boton') return `${top}<div class="mando"><div class="pad mira" id="pad"><i id="perilla"></i><span class="tag">Tu dedo es la mira</span></div>${action('', 'data-tap="0"')}</button></div>`;
  if (spec.control === 'pad+boton') return `${top}<div class="mando"><div class="pad" id="pad"><i id="perilla"></i><span class="tag">Arrastrá para manejar</span></div>${action('', 'data-tap="0"')}</button></div>`;
  if (spec.control === 'boton') return `${top}<div class="mando col">${action('enorme', 'data-tap="0"')}</button></div>`;
  const hold = spec.control === 'riel+mantener';
  return `${top}<div class="mando col"><div class="pad riel" id="pad"><i id="perilla"></i><span class="tag">Deslizá a los lados</span></div>`
    + `${action('', hold ? 'data-hold="1"' : 'data-tap="0"')}${hold ? '<small>Mantené apretado</small>' : ''}</button></div>`;
}

function scoreHtml(s: Wire): string {
  const row = mine.row;
  if (!row) return `<div class="box espera">Se reparten las fichas.</div>`;
  return `<div class="box resultado"><div class="tag">${esc(gameOf(s.game || 'latas').name)}</div><div class="lugar">${row.place + 1}°</div><div class="gano">+${row.won} ${row.won === 1 ? "ficha" : "fichas"}</div>`
    + (row.bet ? `<p class="nota ${row.betWon > 0 ? 'bien' : 'mal'}">Apuesta: ${row.betWon > 0 ? `ganaste ${row.betWon}` : `perdiste ${-row.betWon}`}</p>` : '')
    + (row.used ? `<p class="nota">Usaste ${esc(prizeOf(row.used).name)}.</p>` : '') + `</div>`
    + `<div class="box"><div class="label">Cómo paga ${s.final ? 'el último puesto' : 'un puesto'}</div><div class="paga">${[0, 1, 2, 3].map((p) => `<div class="${row.place === p ? 'yo' : ''}"><span>${p + 1}°</span><b>${payout(p) * (s.final ? 2 : 1)}</b></div>`).join('')}</div></div>`;
}

function prizeHtml(s: Wire): string {
  const picker = s.seats.find((x) => x.id === s.picker);
  if (s.picker !== myId) return `<div class="box espera">Elige ${esc(picker ? picker.name : '…')}. Va primero el que salió último.</div>${prizesHtml(s, false)}`;
  return `<div class="box cinta"><div class="tag">Te toca · ${s.left} s</div><div class="title">Elegí un premio</div>${mine.prizes.length >= 2 ? `<p class="nota">Tenés las manos llenas: el nuevo reemplaza al más viejo.</p>` : ''}</div>`
    + s.offer.map((id, i) => { const p = prizeOf(id); return `<button class="btn carta" data-act="take" data-i="${i}"><span class="tag">${esc(p.kind)}</span><b>${esc(p.name)}</b><small>${esc(p.desc)}</small></button>`; }).join('');
}

function podiumHtml(s: Wire, seat: PublicSeat): string {
  const place = mine.place + 1;
  const awards = mine.awards;
  const ch = s.newChapter >= 0 ? CHAPTERS[s.newChapter] : null;
  return `<div class="heroe podio"><canvas id="yo" width="360" height="360" data-mood="${place === 1 ? 'festejo' : 'normal'}"></canvas><div class="quien-soy"><div class="tag">Terminó la noche</div><div class="lugar">${place}°</div><div class="gano">${seat.chips} ${seat.chips === 1 ? "ficha" : "fichas"}</div></div></div>`
    + (awards.length ? `<div class="box"><div class="label">Tus galardones</div>${awards.map((a) => `<div class="premio"><div><b>${esc(a.name)}</b><small>${esc(a.why)}</small></div></div>`).join('')}</div>` : '')
    + (mine.unlock.length ? `<div class="box cinta"><div class="label">Desbloqueaste</div><b class="cap">${mine.unlock.map(esc).join(' · ')}</b><p class="nota">Ya los podés usar en tu muñeco.</p></div>` : '')
    + (ch ? `<div class="box cinta"><div class="label">Capítulo nuevo</div><b class="cap">${esc(ch.title)}</b><p class="nota">${esc(ch.text)}</p><p class="nota">${esc(ch.adds)}.</p></div>` : '')
    + botonImagen(s.card)
    + (s.lead === myId ? `<div class="pie"><button class="btn grande" data-act="lobby">Otra noche</button></div><button class="btn ancho" data-act="close">Salir</button>` : `<div class="box espera">El anfitrión decide si va otra noche.</div>`);
}

function render(): void {
  let html: string;
  let sub = '';
  if (!myName) {
    html = `<div class="screen entrada">${cabecera({ juego: 'Noche de Kermés' })}<div class="box cinta"><div class="title">¿Cómo te llamás?</div>`
      + `<p class="nota">Con ese nombre el proyector guarda tu muñeco y todo lo que vayas desbloqueando.</p><div class="row"><input id="nombre" type="text" maxlength="14" autocomplete="off" placeholder="Tu nombre"><button class="btn on" data-act="name">Entrar</button></div></div></div>`;
  } else if (problem) {
    html = `<div class="screen">${head(null, 'sin entrar')}<div class="box espera">${esc(problem)}</div><button class="btn ancho" data-act="rename">Cambiar mi nombre</button></div>`;
  } else if (!online || !shared || myId === null || (!gotMine && me())) {
    html = `<div class="screen">${head(null, 'conectando')}<div class="box espera"><span class="late"></span>Buscando la kermés…</div></div>`;
  } else {
    const s = shared;
    const seat = me();
    let body: string;
    if (!seat) { sub = 'mirando'; body = `<div class="box espera">La noche ya empezó. Entrás en la próxima.</div>`; }
    else if (menuOpen) { sub = 'menú'; body = menuHtml(s); }
    else if (s.phase === 'lobby') { sub = 'la plaza'; body = lobbyHtml(s, seat); }
    else if (s.phase === 'spin') {
      sub = s.final ? 'último puesto' : `puesto ${s.round + 1} de ${s.rounds}`;
      body = s.chooser === myId
        ? `<div class="box cinta"><div class="tag">Vas último · ${s.left} s</div><div class="title">Elegí el último puesto</div><p class="nota">Vale doble. Elegí el que mejor te sale.</p></div>${s.choices.map((g) => `<button class="btn carta" data-act="choose" data-game="${g}"><b>${esc(gameOf(g).name)}</b><small>${esc(gameOf(g).rule)}</small></button>`).join('')}`
        : `<div class="box espera"><span class="late"></span>${s.chooser !== null ? 'El que va último elige el puesto final.' : 'Gira la ruleta. Mirá la pared.'}</div>${prizesHtml(s, false)}`;
    } else if (s.phase === 'bet') { sub = s.final ? 'último puesto · doble' : `puesto ${s.round + 1} de ${s.rounds}`; body = betHtml(s, seat); }
    else if (s.phase === 'ensayo' || s.phase === 'play') { sub = s.phase === 'ensayo' ? 'ensayo' : 'jugando'; body = controlHtml(s); }
    else if (s.phase === 'score') { sub = 'reparto'; body = scoreHtml(s); }
    else if (s.phase === 'prize') { sub = 'premios'; body = prizeHtml(s); }
    else { sub = 'podio'; body = podiumHtml(s, seat); }
    html = `<div class="screen ${playing() && !menuOpen ? 'fija' : ''}" style="--c:${rgb(COLORS[seat ? seat.color : 0])}">${head(s, sub)}${body}</div>`;
  }
  // Mientras se juega, el reloj y el texto del puesto cambian sin redibujar los botones.
  const key = playing() && !menuOpen ? html.replace(/Quedan \d+ s/, '').replace(/<div class="hud" id="hud">[^<]*/, '').replace(/<b>\d+<\/b><span>fichas/, '') : html;
  if (key === drawn) {
    const hud = document.getElementById('hud');
    if (hud && hud.textContent !== mine.hud) hud.textContent = mine.hud;
    return;
  }
  const typing = document.activeElement && document.activeElement.id === 'nombre';
  if (typing && !myName) return;
  drawn = key;
  padX = 0; padY = 0; holding = false;
  // Al redibujar se conserva por dónde ibas leyendo.
  const old = app.firstElementChild;
  const scroll = old ? old.scrollTop : 0;
  const strip = app.querySelector('.tabs');
  const side = strip ? strip.scrollLeft : 0;
  app.innerHTML = html;
  if (app.firstElementChild) app.firstElementChild.scrollTop = scroll;
  const strip2 = app.querySelector('.tabs');
  if (strip2) strip2.scrollLeft = side;
  wire();
}

/** El retrato está vivo: parpadea, y festeja cuando le cambiás algo. */
function portrait(): void {
  const canvas = document.getElementById('yo') as HTMLCanvasElement | null;
  if (!canvas) return;
  const now = Date.now();
  const fixed = canvas.dataset.mood as Mood | undefined;
  const mood: Mood = now < cheer ? 'festejo' : fixed || (now % 3600 < 130 ? 'parpadeo' : 'normal');
  const sig = `${mood}|${JSON.stringify(mine.look)}`;
  if (canvas.dataset.sig === sig) return;
  canvas.dataset.sig = sig;
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  c.clearRect(0, 0, canvas.width, canvas.height);
  drawAvatar(c, mine.look, canvas.width, mood);
}
setInterval(portrait, 60);

function wire(): void {
  portrait();
  engancharImagen(app, shared && shared.phase === 'podium' ? shared.card : null);
  app.querySelectorAll<HTMLCanvasElement>('canvas.mini').forEach((m) => {
    drawAvatar(m.getContext('2d') as CanvasRenderingContext2D, JSON.parse(m.dataset.look as string), m.width, 'normal');
  });
  const pad = document.getElementById('pad');
  const knob = document.getElementById('perilla');
  if (pad && knob) {
    const rail = pad.classList.contains('riel');
    const aim = pad.classList.contains('mira');
    let id = -1;
    let ox = 0;
    let oy = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      if (aim) {
        // La mira es absoluta: el cuadro es la estantería y el dedo señala dónde va la pelota.
        const box = pad.getBoundingClientRect();
        const m = 28;
        padX = Math.max(-1, Math.min(1, ((e.clientX - box.left - m) / (box.width - m * 2)) * 2 - 1));
        padY = Math.max(-1, Math.min(1, ((e.clientY - box.top - m) / (box.height - m * 2)) * 2 - 1));
        knob.style.transform = `translate(${padX * (box.width / 2 - m)}px,${padY * (box.height / 2 - m)}px)`;
        return;
      }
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
      id = -1;
      pad.classList.remove('on');
      if (aim) return;
      padX = 0; padY = 0;
      knob.style.transform = '';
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
  else if (act === 'tab') tab = b.dataset.tab as Part | 'color';
  else if (act === 'wear') {
    const part = b.dataset.part as Part | 'color';
    const id = part === 'color' ? Number(b.dataset.id) : (b.dataset.id as string);
    // Se ve al instante en el celular; la pared confirma enseguida.
    mine = { ...mine, look: { ...mine.look, [part]: id } };
    const seat = me();
    if (seat && part === 'color') seat.color = id as number;
    cheer = Date.now() + 500;
    cmd({ a: 'wear', part, id });
  } else if (act === 'length' || act === 'bots' || act === 'volume') cmd({ a: act, d });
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
