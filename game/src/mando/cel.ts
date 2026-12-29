import '../ui/celular.css';
import './cel.css';
import { connect, type Link } from '../net/link';
import { cabecera, estadoDe } from '../ui/cabecera';
import { engancharAfuera, pantallaAfuera, type Afuera } from '../ui/afuera';
import { goFull, holdStill } from '../futbol/touch';
import { css } from '../lienzo/formas';
import { botonImagen, engancharImagen } from '../historial/compartir';
import type { Comun } from '../pared/sala';
import { CARAS, COLORES, PUESTOS, color, limpio } from './persona';
import { caraUrl, puestoUrl } from './cara';
import { guardarYo, leerYo, type Yo } from './yo';
import { acostar, ajustes, despertar, transmitir, vibrar, type Lectura } from './mando';
import { Gestos, mudarse } from './gestos';
import { datosCel } from './hash';

/** Lo que cada juego pone en el celular. Lo demás (entrar, la sala, los ajustes, volver si se corta) es igual en todos. */
export interface Juego<E extends Comun> {
  nombre: string;
  /** Cómo se juega, en una línea. */
  ayuda: string;
  /** El mando va acostado. */
  acostado: boolean;
  /** Si algo del juego se hace moviendo el celular. */
  gestos?: () => boolean;
  /** Lo que se puede elegir en la sala. */
  sala(e: E, manda: boolean): string;
  empezar: string;
  /** El mando, armado una sola vez. */
  mando: string;
  montar(raiz: HTMLElement): void;
  /** Lo que se manda a la pared mientras se juega; `null` si ahora no se manda nada. */
  lee(): Lectura | null;
  /** Llegó el estado de todos, o algo solo para este celular. */
  ver(e: E): void;
  tuyo(d: Record<string, unknown>): void;
  /** Un instante de la partida, si el juego los manda: llegan muchos por segundo y no rehacen la pantalla. */
  cuadro?(texto: string): void;
  fin(e: E): string;
  /** Un botón propio que se resuelve en el celular. Devuelve si era suyo; si no, el pedido va a la pared. */
  accion?(a: string, v: string): boolean;
}

export interface Cel<E extends Comun> {
  readonly yo: Yo;
  readonly gestos: Gestos;
  id: number;
  estado: E | null;
  pide(a: string, d?: object): void;
  /** Manda el mando en este instante, sin esperar el próximo turno. */
  ya(): void;
  /** Vuelve a dibujar la pantalla: algo propio del celular cambió. */
  refrescar(): void;
}

const esc = (t: string): string => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const opcion = (a: string, v: string | number, texto: string, on: boolean, sub = ''): string =>
  `<button type="button" class="ce-op ${on ? 'on' : ''}" data-act="${a}" data-v="${v}" aria-pressed="${on}"><b>${texto}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
export const grupo = (titulo: string, adentro: string): string => `<section class="ce-grupo"><h3>${titulo}</h3><div class="ce-ops">${adentro}</div></section>`;

export function celular<E extends Comun>(armar: (cel: Cel<E>) => Juego<E>): void {
  holdStill();
  goFull();
  const app = document.getElementById('app') as HTMLElement;
  const guarda = { get: (k: string) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } } };
  let link: Link | null = null, linea = false, problema: Afuera | null = null, menu = false, pantalla = '', visto = '', mandar: { ya(): void } | null = null;
  const cel: Cel<E> = {
    yo: leerYo({ getItem: (k) => guarda.get(k) || null, setItem: guarda.set }), gestos: new Gestos(), id: 0, estado: null,
    pide: (a, d = {}) => link?.send({ t: 'cmd', d: { a, ...d } }), ya: () => mandar?.ya(), refrescar: () => dibujar(),
  };
  const { yo } = cel, juego = armar(cel), room = datosCel.get('r') || '';
  const guardar = () => { guardarYo({ getItem: guarda.get, setItem: guarda.set }, yo); ajustes.vibra = yo.vibra; ajustes.curva = yo.curva; document.body.classList.toggle('gm-zurdo', yo.zurdo); };
  if (datosCel.get('n')) yo.n = limpio(datosCel.get('n') as string);
  guardar();
  if (juego.gestos) mudarse(() => cel.id > 0);

  // Dos capas: las pantallas, que se rehacen, y el mando, que se arma una vez y solo se muestra o se esconde.
  app.innerHTML = `<div class="ce-pantalla"></div><div class="ce-mando">${juego.mando}<button type="button" class="ce-menu" aria-label="Ajustes"><i></i><i></i><i></i></button><p class="ce-sin">Sin conexión. Volviendo…</p></div><div class="ce-hoja" hidden></div>`;
  const ver = app.querySelector('.ce-pantalla') as HTMLElement, mando = app.querySelector('.ce-mando') as HTMLElement, hoja = app.querySelector('.ce-hoja') as HTMLElement;
  juego.montar(mando);
  (mando.querySelector('.ce-menu') as HTMLElement).addEventListener('click', () => { menu = true; dibujar(); });

  function entrar(): void {
    link?.close();
    guardar();
    const clave = () => (guarda.get('gd.sala') === room ? guarda.get('gd.llave') : '');
    const lead = datosCel.get('l');
    link = connect<{ t: string } & Record<string, unknown>>(() => ({ t: 'join', room, name: yo.n, key: clave(), ...(lead ? { lead } : {}) }), (m) => {
      if (m.t === 'st') { juego.cuadro?.(m.d as string); return; }
      if (m.t === 'joined') {
        cel.id = m.id as number;
        guarda.set('gd.sala', room);
        guarda.set('gd.llave', String(m.key));
        cel.pide('soy', { n: yo.n, c: yo.c, f: yo.f, a: yo.a });
        despertar();
      } else if (m.t === 'all') {
        const e = cel.estado = m.d as E, mio = e.gente.find((g) => g.id === cel.id);
        // Si el color ya era de otro, la pared dio el más parecido: se ve ese, pero no se guarda como preferido.
        if (mio) color0 = mio.c;
        juego.ver(e);
      } else if (m.t === 'you') juego.tuyo(m.d as Record<string, unknown>);
      else if (m.t === 'host') { if (m.on === false) linea = false; } else if (m.t === 'error') problema = m.code as Afuera;
      dibujar();
    }, (arriba) => { linea = arriba; mando.classList.toggle('ce-cortado', !arriba); dibujar(); });
  }
  let color0 = yo.c;

  const manda = () => cel.estado?.lider === cel.id;
  const cabeza = () => cabecera({ juego: juego.nombre, estado: cel.id ? estadoDe(linea, manda()) : undefined, color: css(color(color0)), volver: datosCel.get('c') === '1' });
  const pinta = (html: string) => { if (html !== visto) { const y = (ver.querySelector('.screen') as HTMLElement | null)?.scrollTop ?? 0; ver.innerHTML = visto = html; const s = ver.querySelector('.screen') as HTMLElement | null; if (s && y) s.scrollTop = y; } };

  const editor = () => `<section class="ce-yo" style="--c:${css(color(color0))}">
    <button type="button" class="ce-flecha" data-act="cara" data-v="-1" aria-label="Cara anterior">‹</button>
    <img src="${caraUrl({ c: color0, f: yo.f, a: yo.a }, 'feliz', 240)}" alt="Tu personaje">
    <button type="button" class="ce-flecha" data-act="cara" data-v="1" aria-label="Cara siguiente">›</button>
    <div class="ce-colores">${COLORES.map((c, i) => { const de = cel.estado?.gente.find((g) => g.c === i && g.id !== cel.id && g.on); return `<button type="button" class="${i === color0 ? 'on' : ''}" ${de ? 'disabled' : ''} data-act="color" data-v="${i}" style="--c:${css(c.c)}" aria-label="${c.nombre}${de ? ', ocupado' : ''}"></button>`; }).join('')}</div>
    <div class="ce-puestos">${PUESTOS.map((p, i) => `<button type="button" class="${i === (yo.a ?? 0) ? 'on' : ''}" data-act="puesto" data-v="${i}" aria-label="${p.nombre}" aria-pressed="${i === (yo.a ?? 0)}">${i ? `<img src="${puestoUrl(i)}" alt="">` : '<i></i>'}</button>`).join('')}</div></section>`;

  function dibujar(): void {
    const e = cel.estado, fase = problema ? 'afuera' : !cel.id || !e ? 'entrar' : e.fase;
    if (fase !== pantalla) {
      const jugando = fase === 'juego';
      pantalla = fase;
      menu = false;
      mando.style.display = jugando ? '' : 'none';
      ver.style.display = jugando ? 'none' : '';
      acostar(jugando && juego.acostado);
      if (jugando) { despertar(); vibrar(30); (document.activeElement as HTMLElement | null)?.blur?.(); }
    }
    if (fase === 'afuera') { pinta(pantallaAfuera(problema as Afuera)); engancharAfuera(ver); }
    else if (fase === 'entrar') pinta(cel.id || link
      ? `<div class="screen ce-entrar">${cabeza()}<p class="ce-espera">Entrando a la sala…</p></div>`
      : `<div class="screen ce-entrar">${cabeza()}${editor()}<label class="ce-nombre"><span>Cómo te llamás</span><input type="text" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="go" value="${esc(yo.n)}" placeholder="Tu nombre"></label><button type="button" class="btn primary" data-act="entrar">Entrar</button><p class="ce-ayuda">${juego.ayuda}</p></div>`);
    else if (fase === 'sala' && e) {
      const jefe = e.gente.find((g) => g.id === e.lider);
      pinta(`<div class="screen ce-sala">${cabeza()}${editor()}<button type="button" class="ce-cambiar" data-act="nombre">${esc(yo.n)}<small>Cambiar nombre</small></button>
        <ul class="ce-gente">${e.gente.map((g) => `<li class="${g.on ? '' : 'ido'}" style="--c:${css(color(g.c))}"><img src="${caraUrl(g, 'bien', 96)}" alt=""><b>${esc(g.n)}</b>${g.id === e.lider ? '<small>manda</small>' : manda() ? `<span><button type="button" data-act="pasar" data-id="${g.id}">Pasar mando</button><button type="button" data-act="sacar" data-id="${g.id}">Sacar</button></span>` : ''}</li>`).join('')}</ul>
        ${juego.sala(e, manda())}<p class="ce-ayuda">${juego.ayuda}</p>
        <div class="ce-pie">${manda() ? `<button type="button" class="btn primary" data-act="empezar">${juego.empezar}</button>` : `<p class="ce-espera">${jefe ? `Empieza cuando ${esc(jefe.n)} quiera` : 'Esperando a que alguien mande'}</p>`}
        <button type="button" class="btn ce-ajustar" data-act="menu">Ajustes del mando</button></div></div>`);
    } else if (fase === 'fin' && e) pinta(`<div class="screen ce-fin">${cabeza()}${juego.fin(e)}${botonImagen(e.carta)}<div class="ce-pie">${manda() ? '<button type="button" class="btn primary" data-act="otra">Otra partida</button><button type="button" class="btn" data-act="sala">Volver a la sala</button>' : '<p class="ce-espera">Mirá la pared. Enseguida viene otra.</p>'}</div></div>`);
    if (fase === 'fin' && e) engancharImagen(ver, e.carta);
    hoja.hidden = !menu;
    if (menu) {
      const si = (a: string, texto: string, on: boolean) => `<button type="button" class="ce-llave ${on ? 'on' : ''}" data-act="${a}" aria-pressed="${on}"><b>${texto}</b><i></i></button>`;
      hoja.innerHTML = `<div class="ce-caja"><h2>Ajustes</h2>${si('zurdo', 'Soy zurdo: mandos al revés', yo.zurdo)}${si('vibra', 'Vibración', yo.vibra)}
        <div class="ce-ops">${['Suave', 'Normal', 'Rápida'].map((t, i) => opcion('curva', i, t, yo.curva === i)).join('')}</div>
        ${pantalla === 'juego' && manda() ? '<button type="button" class="btn danger" data-act="sala">Terminar y volver a la sala</button>' : ''}${pantalla === 'sala' && manda() ? '<button type="button" class="btn danger" data-act="cerrar">Cerrar el juego en la pared</button>' : ''}
        <button type="button" class="btn primary" data-act="listo">Listo</button></div>`;
    }
  }

  app.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const a = b.dataset.act as string, v = Number(b.dataset.v);
    const soy = () => { guardar(); if (cel.id) cel.pide('soy', { n: yo.n, c: yo.c, f: yo.f, a: yo.a }); };
    vibrar(8);
    if (a === 'entrar') {
      const n = limpio((ver.querySelector('input') as HTMLInputElement).value);
      if (!n) { (ver.querySelector('input') as HTMLInputElement).focus(); return; }
      yo.n = n;
      // El permiso de los sensores en iPhone solo se puede pedir desde un toque: se aprovecha este.
      if (juego.gestos?.()) void cel.gestos.pedir();
      entrar();
    } else if (a === 'cara') { leerNombre(); yo.f = (yo.f + v + CARAS.length) % CARAS.length; soy(); }
    else if (a === 'color') { leerNombre(); yo.c = color0 = v; soy(); }
    else if (a === 'puesto') { leerNombre(); yo.a = v; soy(); }
    else if (a === 'nombre') { const n = limpio(prompt('Tu nombre', yo.n) ?? ''); if (n) { yo.n = n; soy(); } }
    else if (a === 'zurdo') { yo.zurdo = !yo.zurdo; guardar(); }
    else if (a === 'vibra') { yo.vibra = !yo.vibra; guardar(); vibrar(40); }
    else if (a === 'curva') { yo.curva = v; guardar(); }
    else if (a === 'menu') menu = true;
    else if (a === 'listo') menu = false;
    else if (a === 'pasar' || a === 'sacar') cel.pide(a, { id: Number(b.dataset.id) });
    else if (!juego.accion?.(a, b.dataset.v ?? '')) {
      if (a === 'empezar' && juego.gestos?.()) void cel.gestos.pedir();
      if (a === 'sala' || a === 'cerrar') menu = false;
      cel.pide(a, b.dataset.v === undefined ? {} : { v: Number.isNaN(v) ? b.dataset.v : v });
    }
    dibujar();
  });
  /** Lo que se escribió no se pierde al cambiar la cara. */
  const leerNombre = () => { const i = ver.querySelector('input'); if (i) yo.n = limpio(i.value); };
  app.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.target as Element).matches('input')) (ver.querySelector('[data-act="entrar"]') as HTMLElement).click(); });

  mandar = transmitir(() => link, () => (pantalla === 'juego' && !menu && linea ? juego.lee() : null));
  if (!room) problema = 'room';
  // Quien ya jugó, o viene del control del proyector, entra derecho.
  else if (yo.n && (guarda.get('gd.sala') === room || datosCel.get('c') === '1' || datosCel.get('n'))) entrar();
  dibujar();
}
