/** Los mandos de Noche de Kermés: uno por cada manera de jugar. Se arman una vez por puesto y mandan solos lo que hacen los dedos. */
import { ajustes, boton, palanca, vibrar } from '../mando/mando';
import type { Gestos } from '../mando/gestos';
import { cssColor, drawAvatar } from './avatar.ts';
import { unpackLook, type GameSpec, type PublicSeat } from './protocol.ts';

/** Lo que se está haciendo ahora mismo, tal como viaja a la pared. */
export const entrada = { x: 0, y: 0, hold: false };
export function soltar(): void { entrada.x = entrada.y = 0; entrada.hold = false; }

/** Desde cuánto movimiento se da por hecho que no está quieto: el pulso de una mano parada no llega. */
const INQUIETO = 1.5;
/** Cuánto hay que deslizar, contra el alto de la zona, para llegar al fondo de la mesa del sapo. */
const LARGO = 0.6;
const ANCHO = 0.36;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function mandoHtml(spec: GameSpec, seats: readonly PublicSeat[], id: number): string {
  const accion = (mas = '') => `<button type="button" class="btn accion ${mas}" data-accion><span>${esc(spec.button)}</span>${spec.hold ? '<small>Dejalo apretado</small>' : ''}</button>`;
  if (spec.control === 'mira') return `<div class="mando dos"><div class="pad mira" data-pad><i></i><span>Tu dedo es la mira</span></div>${accion()}</div>`;
  if (spec.control === 'palanca') return `<div class="mando dos"><div class="pad" data-pad><span>${spec.button === spec.out?.button ? 'Arrastrá para apuntar' : 'Arrastrá para manejar'}</span></div>${accion()}</div>`;
  if (spec.control === 'riel') return `<div class="mando"><div class="pad riel" data-pad><i></i><span>Deslizá a los lados</span></div>${accion()}</div>`;
  if (spec.control === 'tirar') return `<div class="mando"><div class="pad tiro" data-pad><u></u><i></i><span>Deslizá para arriba y soltá</span></div></div>`;
  if (spec.control === 'numeros') return `<div class="mando numeros">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" class="btn numero" data-toca="${n}">${n}</button>`).join('')}</div>`;
  if (spec.control === 'caras') {
    const otros = seats.map((s, i) => ({ s, i })).filter((x) => x.s.id !== id);
    return `<div class="mando caras ${otros.length < 3 ? 'pocas' : ''}">${otros.map(({ s, i }) => `<button type="button" class="btn cara" data-toca="${i}" style="--c:${cssColor(s.color)}"><canvas width="160" height="160" data-look="${s.look}" data-color="${s.color}"></canvas><b>${esc(s.name)}</b></button>`).join('')}</div>`;
  }
  return `<div class="mando">${accion(`enorme ${spec.id}`)}</div>`;
}

/** Le da vida al mando recién dibujado. [toca] manda un toque a la pared. */
export function armarMando(raiz: HTMLElement, spec: GameSpec, gestos: Gestos, toca: (b: number, x?: number, y?: number) => void): void {
  soltar();
  gestos.alTiron = () => undefined;
  raiz.querySelectorAll<HTMLCanvasElement>('.cara canvas').forEach((l) => {
    drawAvatar(l.getContext('2d') as CanvasRenderingContext2D, unpackLook(Number(l.dataset.color), l.dataset.look || ''), l.width, 'normal');
  });
  raiz.querySelectorAll<HTMLElement>('[data-toca]').forEach((b) => boton(b, () => {
    toca(Number(b.dataset.toca));
    if (spec.control === 'numeros') { raiz.querySelectorAll('.elegido').forEach((x) => x.classList.remove('elegido')); b.classList.add('elegido'); }
  }));
  const accion = raiz.querySelector<HTMLElement>('[data-accion]');
  if (accion) {
    if (spec.hold) boton(accion, () => { entrada.hold = true; }, () => { entrada.hold = false; });
    else if (spec.control === 'ritmo') {
      // El dedo y el tirón del celular valen lo mismo, pero un solo movimiento no puede contar dos veces.
      let ultimo = 0;
      const tirar = () => { const t = performance.now(); if (t - ultimo < 260) return; ultimo = t; toca(0); accion.classList.add('gm-on'); setTimeout(() => accion.classList.remove('gm-on'), 120); };
      boton(accion, tirar);
      gestos.alTiron = tirar;
    } else boton(accion, () => toca(0));
  }
  const pad = raiz.querySelector<HTMLElement>('[data-pad]');
  if (!pad) return;
  if (spec.control === 'palanca') { palanca(pad, { alcance: 64, alMover: (p) => { entrada.x = p.x; entrada.y = p.y; } }); return; }
  const bola = pad.querySelector('i') as HTMLElement;
  if (spec.control === 'mira') seguir(pad, (x, y, caja) => {
    // La mira es directa: el cuadro es la estantería y el dedo señala dónde va la pelota.
    const m = 28, w = caja.width / 2 - m, h = caja.height / 2 - m;
    entrada.x = tope((x - caja.left - m) / w - 1);
    entrada.y = tope((y - caja.top - m) / h - 1);
    bola.style.transform = `translate(${entrada.x * w}px,${entrada.y * h}px)`;
  });
  else if (spec.control === 'riel') seguir(pad, (x, _y, caja) => {
    const lejos = caja.width * 0.36;
    entrada.x = tope((x - caja.left - caja.width / 2) / lejos);
    bola.style.transform = `translate(${entrada.x * lejos}px,0)`;
  }, () => { entrada.x = 0; bola.style.transform = ''; });
  else if (spec.control === 'tirar') tiro(pad, bola, toca);
}

const tope = (v: number): number => Math.max(-1, Math.min(1, v));

/** Un dedo solo, desde que apoya hasta que suelta. */
function seguir(zona: HTMLElement, mueve: (x: number, y: number, caja: DOMRect) => void, suelta: () => void = () => undefined): void {
  let dedo = -1;
  zona.addEventListener('pointerdown', (e) => {
    if (dedo !== -1) return;
    e.preventDefault();
    dedo = e.pointerId;
    try { zona.setPointerCapture(dedo); } catch { /* el dedo ya se levantó */ }
    zona.classList.add('gm-on');
    mueve(e.clientX, e.clientY, zona.getBoundingClientRect());
  });
  zona.addEventListener('pointermove', (e) => { if (e.pointerId === dedo) mueve(e.clientX, e.clientY, zona.getBoundingClientRect()); });
  for (const tipo of ['pointerup', 'pointercancel'] as const) zona.addEventListener(tipo, (e) => {
    if (e.pointerId !== dedo) return;
    dedo = -1;
    zona.classList.remove('gm-on');
    suelta();
  });
}

/** Cómo se traduce un deslizamiento en un tiro del sapo: el recorrido del dedo es un mapa de la mesa, así que se aprende. */
export function tiroDe(dx: number, dy: number, ancho: number, alto: number): { x: number; y: number } {
  return { x: dx / (ancho * ANCHO), y: (-dy / (alto * LARGO)) * 0.95 };
}

function tiro(pad: HTMLElement, ficha: HTMLElement, toca: (b: number, x: number, y: number) => void): void {
  const guia = pad.querySelector('u') as HTMLElement;
  let ox = 0, oy = 0, dx = 0, dy = 0, dedo = -1;
  const pintar = () => {
    const largo = Math.hypot(dx, dy);
    ficha.style.transform = `translate(${dx}px,${dy}px)`;
    guia.style.transform = `rotate(${Math.atan2(dx, -dy)}rad) scaleY(${largo / 100})`;
  };
  pad.addEventListener('pointerdown', (e) => {
    if (dedo !== -1) return;
    e.preventDefault();
    dedo = e.pointerId;
    try { pad.setPointerCapture(dedo); } catch { /* el dedo ya se levantó */ }
    ox = e.clientX; oy = e.clientY; dx = dy = 0;
    pad.classList.remove('sale');
    pad.classList.add('gm-on');
    pintar();
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === dedo) { dx = e.clientX - ox; dy = Math.min(0, e.clientY - oy); pintar(); } });
  const fin = (tira: boolean) => (e: PointerEvent) => {
    if (e.pointerId !== dedo) return;
    dedo = -1;
    pad.classList.remove('gm-on');
    guia.style.transform = '';
    // Un toque suelto no es un tiro: así no se pierde una ficha sin querer.
    if (tira && dy < -28) {
      const t = tiroDe(dx, dy, pad.clientWidth, pad.clientHeight);
      toca(0, t.x, t.y);
      vibrar(20);
      ficha.style.transform = `translate(${dx * 2.4}px,${dy * 2.4}px) scale(.4)`;
      pad.classList.add('sale');
      setTimeout(() => { pad.classList.remove('sale'); ficha.style.transform = ''; }, 260);
    } else ficha.style.transform = '';
  };
  pad.addEventListener('pointerup', fin(true));
  pad.addEventListener('pointercancel', fin(false));
}

/** Si el celular delata que lo están moviendo. Sin sensores, nunca. */
export const inquieto = (gestos: Gestos): boolean => gestos.vivo && gestos.mueve > INQUIETO;

/** Lo que se siente en la mano cuando cambia en qué estás. Devuelve cada cuánto se repite, o 0. */
export function sentir(ahora: string): number {
  if (!ajustes.vibra) return 0;
  if (ahora === 'quieto') vibrar([70, 40, 70]);
  else if (ahora === 'viene') vibrar(25);
  else if (ahora === 'mia') { vibrar(45); return 520; }
  return 0;
}
