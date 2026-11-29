import './compartir.css';
import { JUEGOS, guardar, type Partida } from './registro';
import { tarjeta } from './tarjeta';

/**
 * Lo que cada juego usa del historial. En la pared, [anotar] guarda la partida y muestra un rato la
 * tarjeta del podio en una esquina. En el celular, [botonImagen] pone el botón que abre la misma
 * tarjeta, dibujada ahí mismo con los datos que mandó la pared, para guardarla o compartirla.
 */

let enPared: HTMLElement | null = null;
let reloj = 0;

function quitar(): void {
  const el = enPared;
  if (!el) return;
  enPared = null;
  clearTimeout(reloj);
  el.classList.add('sale');
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 450);
}

/** Guarda la partida en el proyector y muestra la tarjeta en la pared durante `segundos`. Devuelve la misma partida. */
export function anotar(p: Partida, segundos = 14): Partida {
  try { guardar(localStorage, p); } catch { /* sin almacenamiento: la partida igual se muestra */ }
  quitar();
  const caja = document.createElement('div');
  caja.className = 'gd-tarjeta-pared';
  const lienzo = document.createElement('canvas');
  const pie = document.createElement('span');
  pie.textContent = 'Guardada en el historial';
  caja.appendChild(lienzo);
  caja.appendChild(pie);
  enPared = caja;
  void tarjeta(p, lienzo).then(() => { if (enPared === caja) document.body.appendChild(caja); });
  reloj = window.setTimeout(quitar, segundos * 1000);
  return p;
}

/** Saca la tarjeta de la pared antes de tiempo: al volver a la sala o empezar otra partida. */
export function soltar(): void {
  quitar();
}

function nombreArchivo(p: Partida): string {
  const d = new Date(p.cuando);
  const dos = (n: number) => (n < 10 ? '0' : '') + n;
  const juego = JUEGOS[p.juego].toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `galfredev-${juego}-${d.getFullYear()}${dos(d.getMonth() + 1)}${dos(d.getDate())}-${dos(d.getHours())}${dos(d.getMinutes())}.png`;
}

/** Abre la tarjeta a pantalla completa en el celular, con el enlace para bajarla. */
let abriendo = false;

export function verImagen(p: Partida): void {
  if (abriendo || document.querySelector('.gd-imagen')) return;
  abriendo = true;
  void tarjeta(p).then((lienzo) => {
    abriendo = false;
    const url = lienzo.toDataURL('image/png');
    const capa = document.createElement('div');
    capa.className = 'gd-imagen';
    capa.innerHTML = `<img alt="Podio de la partida"><p>Tocá Guardar, o mantené apretada la imagen para guardarla o compartirla.</p><div><a>Guardar</a><button type="button">Cerrar</button></div>`;
    (capa.querySelector('img') as HTMLImageElement).src = url;
    const baja = capa.querySelector('a') as HTMLAnchorElement;
    baja.href = url;
    baja.download = nombreArchivo(p);
    // El toque que abrió la capa no tiene que caer también sobre sus botones.
    const desde = Date.now();
    const temprano = () => Date.now() - desde < 400;
    baja.addEventListener('click', (e) => { if (temprano()) e.preventDefault(); });
    (capa.querySelector('button') as HTMLButtonElement).onclick = () => { if (!temprano() && capa.parentNode) capa.parentNode.removeChild(capa); };
    document.body.appendChild(capa);
  }, () => { abriendo = false; });
}

export function botonImagen(p: Partida | null | undefined): string {
  return p ? '<button type="button" class="gd-boton-imagen" data-gd-imagen>Guardar imagen del podio</button>' : '';
}

let actual: Partida | null = null;
let escucha = false;
let bajo: { x: number; y: number } | null = null;

function sobreBoton(e: Event): boolean {
  const t = e.target as Element | null;
  return !!t && typeof t.closest === 'function' && !!t.closest('[data-gd-imagen]');
}

/**
 * Los celulares redibujan la pantalla con cada estado que llega, así que el botón puede cambiarse por otro igual
 * entre que el dedo baja y sube. Por eso no se escucha el botón sino el documento, y el toque vale por dónde cae.
 */
export function engancharImagen(_raiz: ParentNode, p: Partida | null | undefined): void {
  actual = p || null;
  if (escucha) return;
  escucha = true;
  document.addEventListener('pointerdown', (e) => { bajo = actual && sobreBoton(e) ? { x: e.clientX, y: e.clientY } : null; }, true);
  document.addEventListener('pointerup', (e) => {
    const b = bajo;
    bajo = null;
    if (!b || !actual || Math.abs(e.clientX - b.x) + Math.abs(e.clientY - b.y) > 24) return;
    const abajo = document.elementFromPoint(e.clientX, e.clientY);
    if (abajo && abajo.closest('[data-gd-imagen]')) verImagen(actual);
  }, true);
  document.addEventListener('click', (e) => { if (actual && sobreBoton(e)) verImagen(actual); }, true);
}
