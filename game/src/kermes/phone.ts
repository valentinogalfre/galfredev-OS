/** El celular de Noche de Kermés: armás tu muñeco, apostás en secreto, jugás cada puesto y guardás tus premios. */
import './phone.css';
import { cabecera, estadoDe } from '../ui/cabecera';
import { engancharAfuera, pantallaAfuera, type Afuera } from '../ui/afuera';
import { connect, type Link } from '../net/link';
import { engancharImagen } from '../historial/compartir';
import { goFull, holdStill } from '../futbol/touch';
import { ajustes, despertar, transmitir, vibrar } from '../mando/mando';
import { Gestos, mudarse } from '../mando/gestos';
import { datosCel } from '../mando/hash';
import { cssColor, drawAvatar, type Mood } from './avatar.ts';
import { armarMando, entrada, inquieto, mandoHtml, sentir, soltar } from './mandos.ts';
import { apuesta, cartel, comoSeJuega, esc, menu, pasos, podio, reparto, ruleta, sala, type Solapa, type Vista } from './pantallas.ts';
import { defaultLook, emptyStats, gameOf, type Command, type FromRoom, type GameId, type GameSpec, type Mine, type Wire } from './protocol.ts';

holdStill();
goFull();

const room = datosCel.get('r') || '';
const app = document.getElementById('app') as HTMLElement;
const guarda = {
  get: (k: string) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } },
};

let id: number | null = null;
let nombre = (datosCel.get('n') || guarda.get('gd.jname')).trim().slice(0, 14);
let s: Wire | null = null;
let mine: Mine = { look: defaultLook(0), ready: false, alive: true, row: null, awards: [], unlock: [], place: 0, prizes: [], offer: [], bet: 0, used: null, stats: emptyStats(), buzz: 0, hud: '', now: '' };
let conocido = false;
let linea = false;
let problema: Afuera | null = null;
let link: Link | null = null;
let abierto = false;
/** Lo último que se dibujó: si no cambió no se toca, para no perder un toque a medio hacer. */
let dibujado = '';
let ficha = 0;
let fichaDe = -1;
let tab: Solapa = 'color';
/** Hasta cuándo festeja el retrato por un cambio. */
let festeja = 0;
let ahora = '';
let repite = 0;

const gestos = new Gestos();
ajustes.vibra = guarda.get('gd.kermes.vibra') !== 'no';
mudarse(() => id !== null);

const clave = 'gd.kermes.llave', deSala = 'gd.kermes.sala';
function entrar(): void {
  if (link || !nombre) return;
  const lead = datosCel.get('l');
  link = connect<FromRoom>(
    () => ({ t: 'join', room, name: nombre, key: guarda.get(deSala) === room ? guarda.get(clave) : '', ...(lead ? { lead } : {}) }),
    (m) => {
      if (m.t === 'joined') {
        id = m.id;
        problema = null;
        guarda.set(deSala, room);
        guarda.set(clave, m.key);
      } else if (m.t === 'all') s = m.d;
      else if (m.t === 'you') {
        mine = m.d;
        conocido = true;
        if (mine.buzz) vibrar(mine.buzz);
      } else if (m.t === 'error') {
        problema = m.code;
        link?.close();
        link = null;
      } else if (m.t === 'host' && !m.on) s = null;
      dibujar();
    },
    (si) => { linea = si; dibujar(); },
  );
}

const pide = (d: Command): void => link?.send({ t: 'cmd', d });
const vista = (): Vista | null => {
  const seat = s && id !== null ? s.seats.find((x) => x.id === id) : undefined;
  return s && id !== null && seat ? { s, mine, id, seat, lead: s.lead === id } : null;
};
/** El mando se ve desde la cuenta regresiva, para que los pulgares encuentren su lugar antes de que largue. */
const conMando = (): boolean => !!s && !abierto && (s.phase === 'play' || s.phase === 'ensayo' || s.phase === 'listos');
const jugando = (): boolean => !!s && !!vista() && (s.phase === 'play' || s.phase === 'ensayo');

transmitir(() => link, () => (jugando() ? { x: entrada.x, y: entrada.y, n: entrada.hold, m: inquieto(gestos) } : null));

// --- Dibujar ---
function encabezado(sub: string, v: Vista | null): string {
  const boton = v ? `<button type="button" class="btn chico" data-act="menu">${abierto ? 'Cerrar' : 'Menú'}</button>` : '';
  return cabecera({
    juego: `Kermés${sub ? ` · ${sub}` : ''}`, estado: v ? undefined : estadoDe(linea, false),
    extra: `${v && v.s.phase !== 'lobby' ? `<span class="tengo"><i></i>${v.seat.chips}</span>` : ''}${boton}`,
  }) + (v ? pasos(v.s) : '');
}

/** El puesto tal como lo juega este celular: el que ya perdió tiene otro botón. */
const deAfuera = (spec: GameSpec): GameSpec => (mine.alive || !spec.out ? spec : { ...spec, button: spec.out.button, control: spec.out.control, hold: false });

/** La pantalla de juego: el mando se dibuja una vez por puesto y de ahí en más solo cambian los textos y el color. */
function pantallaMando(v: Vista): string {
  const spec = gameOf(v.s.game || 'latas');
  const arriba = `<div class="arriba"><b class="reloj" data-reloj></b><div><span>${esc(spec.name)}</span><b data-hud></b></div><button type="button" class="btn chico" data-act="menu">Menú</button></div>`;
  if (!v.mine.alive && !spec.out) return `<div class="screen fija">${arriba}${cartel('Quedaste afuera', 'Mirá la pared: el puesto sigue.')}</div>`;
  return `<div class="screen fija" style="--c:${cssColor(v.seat.color)}">${arriba}${!v.mine.alive ? `<p class="ensayo"><b>Quedaste afuera, pero no se terminó.</b> ${esc(spec.out?.how || '')}</p>` : v.s.phase === 'ensayo' ? `<p class="ensayo"><b>Ensayo, no cuenta.</b> ${esc(spec.how[0])} ${esc(spec.how[1])}</p>` : ''}${mandoHtml(deAfuera(spec), v.s.seats, v.id)}</div>`;
}

function pantalla(): string {
  if (problema) return pantallaAfuera(problema);
  if (!nombre) return `<div class="screen centro">${encabezado('', null)}<div class="boleto"><h1>¿Cómo te llamás?</h1><p>Con ese nombre el proyector guarda tu muñeco y todo lo que ganes.</p><input id="nombre" type="text" maxlength="14" autocomplete="off" enterkeyhint="go" placeholder="Tu nombre"><button type="button" class="btn grande" data-act="name">Entrar</button></div></div>`;
  if (!linea || !s || id === null) return `<div class="screen">${encabezado('', null)}${cartel('Buscando la kermés', 'Tiene que estar abierta en la pared.', 'late')}</div>`;
  const v = vista();
  if (!v) return `<div class="screen">${encabezado('', null)}${cartel('La mesa está completa', 'Entrás en la próxima noche. Mientras tanto, mirá la pared.')}</div>`;
  if (!conocido) return `<div class="screen">${encabezado('', null)}${cartel('Entrando', '', 'late')}</div>`;
  if (conMando()) return pantallaMando(v);
  const final = s.final ? 'último puesto' : '';
  let sub = final, cuerpo: string;
  if (abierto) { sub = 'menú'; cuerpo = menu(v, puedeSentir()); }
  else if (s.phase === 'lobby') { sub = ''; cuerpo = sala(v, tab); }
  else if (s.phase === 'spin') cuerpo = ruleta(v);
  else if (s.phase === 'bet') {
    if (fichaDe !== s.step) { fichaDe = s.step; ficha = 0; }
    cuerpo = apuesta(v, Math.min(ficha, v.seat.chips));
  } else if (s.phase === 'score') cuerpo = reparto(v);
  else if (s.phase === 'podium') { sub = 'podio'; cuerpo = podio(v); }
  else cuerpo = comoSeJuega(gameOf(s.game || 'latas'), s.final);
  return `<div class="screen" style="--c:${cssColor(v.seat.color)}">${encabezado(sub, v)}${cuerpo}</div>`;
}

/** El iPhone pide permiso para contar cómo se mueve; en los demás alcanza con el primer toque. */
const puedeSentir = (): boolean => isSecureContext && typeof DeviceMotionEvent !== 'undefined' && !gestos.vivo;

let mandoDe = '';
function dibujar(): void {
  // Con el mando a la vista no se redibuja nada: solo cambia si cambió el puesto, si quedaste afuera o si entró o se fue alguien.
  const v = vista();
  const mando = v && conocido && linea && !problema && conMando() ? `${s?.step}|${s?.game}|${s?.phase === 'ensayo'}|${mine.alive}|${v.seat.color}|${gameOf(v.s.game || 'latas').control === 'caras' ? v.s.seats.map((x) => x.id).join() : ''}` : '';
  if (!mando || mando !== mandoDe) {
    const html = pantalla();
    if (html !== dibujado) {
      const escribe = document.activeElement?.id === 'nombre';
      if (escribe && !nombre && !problema) return;
      dibujado = html;
      // Al redibujar se conserva por dónde ibas leyendo.
      const era = app.querySelector('.screen'), alto = era ? era.scrollTop : 0, lado = app.querySelector('.solapas')?.scrollLeft || 0, misma = era?.className;
      app.innerHTML = html;
      const es = app.querySelector('.screen');
      if (es && es.className === misma) es.scrollTop = alto;
      const solapas = app.querySelector('.solapas');
      if (solapas) solapas.scrollLeft = lado;
      soltar();
      if (mando && app.querySelector('.mando') && v) armarMando(app, deAfuera(gameOf(v.s.game || 'latas')), gestos, (b, x, y) => { if (jugando()) pide(x === undefined ? { a: 'tap', b } : { a: 'tap', b, x: Math.round(x * 100) / 100, y: Math.round((y || 0) * 100) / 100 }); });
      else gestos.alTiron = () => undefined;
      retrato();
      app.querySelectorAll<HTMLCanvasElement>('canvas.mini').forEach((m) => drawAvatar(m.getContext('2d') as CanvasRenderingContext2D, JSON.parse(m.dataset.look as string), m.width, 'normal'));
      engancharImagen(app, s && s.phase === 'podium' ? s.card : null);
      engancharAfuera(app);
    }
  }
  mandoDe = mando;
  if (mando) refrescar();
  document.body.dataset.ahora = ahora = estado();
}

function poner(sel: string, texto: string): void {
  const el = app.querySelector(sel);
  if (el && el.textContent !== texto) el.textContent = texto;
}
function refrescar(): void {
  if (!s) return;
  poner('[data-reloj]', String(s.left));
  poner('[data-hud]', s.phase === 'listos' ? 'Preparate' : mine.hud);
  const globo = app.querySelector<HTMLElement>('.accion.globo');
  if (globo) globo.style.setProperty('--k', String(0.55 + Math.min(1, (Number(mine.hud) || 0) / 100) * 0.45));
}

/** En qué estás, en una palabra. Al cambiar, el celular vibra: se juega mirando la pared. */
function estado(): string {
  const nuevo = jugando() && !abierto ? (mine.alive ? mine.now : gameOf(s?.game || 'latas').out ? '' : 'mal') : '';
  if (nuevo !== ahora) {
    clearInterval(repite);
    const cada = sentir(nuevo);
    if (cada) repite = window.setInterval(() => vibrar(45), cada);
  }
  return nuevo;
}

/** El retrato está vivo: parpadea, y festeja cuando le cambiás algo. */
function retrato(): void {
  const lienzo = document.getElementById('yo') as HTMLCanvasElement | null;
  if (!lienzo) return;
  const t = Date.now(), fijo = lienzo.dataset.mood as Mood | undefined;
  const animo: Mood = t < festeja ? 'festejo' : fijo && fijo !== 'normal' ? fijo : t % 3600 < 130 ? 'parpadeo' : 'normal';
  const firma = `${animo}|${JSON.stringify(mine.look)}`;
  if (lienzo.dataset.firma === firma) return;
  lienzo.dataset.firma = firma;
  const c = lienzo.getContext('2d') as CanvasRenderingContext2D;
  c.clearRect(0, 0, lienzo.width, lienzo.height);
  drawAvatar(c, mine.look, lienzo.width, animo);
}
setInterval(retrato, 60);

// --- Tocar ---
app.addEventListener('click', (e) => {
  despertar();
  // Donde no hace falta permiso, con el primer toque ya se puede escuchar el movimiento.
  if (puedeSentir() && !(DeviceMotionEvent as unknown as { requestPermission?: unknown }).requestPermission) void gestos.pedir();
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
  if (!b || (b as HTMLButtonElement).disabled) return;
  const act = b.dataset.act as string, d = b.dataset.d === '-1' ? -1 : 1;
  if (act === 'name') {
    const campo = document.getElementById('nombre') as HTMLInputElement | null, puesto = (campo ? campo.value : '').trim().slice(0, 14);
    if (!puesto) { campo?.focus(); return; }
    campo?.blur();
    nombre = puesto;
    guarda.set('gd.jname', nombre);
    entrar();
  } else if (act === 'rename') {
    guarda.set('gd.jname', '');
    guarda.set(clave, '');
    link?.send({ t: 'leave' });
    datosCel.delete('n');
    location.hash = datosCel.toString();
    location.reload();
    return;
  } else if (act === 'menu') abierto = !abierto;
  else if (act === 'vibra') { ajustes.vibra = !ajustes.vibra; guarda.set('gd.kermes.vibra', ajustes.vibra ? 'si' : 'no'); }
  else if (act === 'sensor') void gestos.pedir().then(() => dibujar());
  else if (act === 'tab') tab = b.dataset.tab as Solapa;
  else if (act === 'wear') {
    const part = b.dataset.part as Solapa, cual = part === 'color' ? Number(b.dataset.id) : (b.dataset.id as string);
    // Se ve al instante en el celular; la pared confirma enseguida.
    mine = { ...mine, look: { ...mine.look, [part]: cual } };
    const seat = vista()?.seat;
    if (seat && part === 'color') seat.color = cual as number;
    festeja = Date.now() + 500;
    pide({ a: 'wear', part, id: cual });
  } else if (act === 'length' || act === 'bots' || act === 'volume') pide({ a: act, d });
  else if (act === 'start' || act === 'skip' || act === 'close' || act === 'lobby') { abierto = false; pide({ a: act }); }
  else if (act === 'pick') ficha = Number(b.dataset.n) || 0;
  else if (act === 'bet') pide({ a: 'bet', n: ficha });
  else if (act === 'use') pide({ a: 'use', prize: b.dataset.prize as Mine['prizes'][number] });
  else if (act === 'take') pide({ a: 'take', i: Number(b.dataset.i) || 0 });
  else if (act === 'choose') pide({ a: 'choose', game: b.dataset.game as GameId });
  vibrar(8);
  dibujar();
});
app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'nombre') app.querySelector<HTMLElement>('[data-act="name"]')?.click(); });

entrar();
dibujar();
