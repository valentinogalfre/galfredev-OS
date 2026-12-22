import type { Link } from '../net/link';

/**
 * Las piezas del mando. Todas trabajan en las medidas del mando ya acostado: si el celular está parado y no deja girar
 * la pantalla, el mando se dibuja girado y acá se traduce dónde cayó el dedo.
 */
export const parado = (): boolean => innerHeight > innerWidth;
let girado = false;
/** Si el mando de este juego va siempre acostado. */
export function acostar(si: boolean): void {
  girado = si;
  document.body.classList.toggle('gm-acostado', si);
  const o = screen.orientation as unknown as { lock?: (o: string) => Promise<void>; unlock?: () => void } | undefined;
  try { if (si) void o?.lock?.('landscape').catch(() => undefined); else o?.unlock?.(); } catch { /* sin permiso para girar */ }
}
export function punto(e: { clientX: number; clientY: number }): { x: number; y: number } {
  return girado && parado() ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };
}

export const ajustes = { vibra: true, curva: 1 };
export function vibrar(ms: number | number[]): void { if (ajustes.vibra) navigator.vibrate?.(ms); }

/** Que no se apague la pantalla mientras se juega. Solo se puede en la página segura; en la otra, alcanza con que la estén tocando. */
let despierto: { release(): Promise<void> } | null = null;
export function despertar(): void {
  const wl = (navigator as unknown as { wakeLock?: { request(t: string): Promise<{ release(): Promise<void>; addEventListener(t: string, f: () => void): void }> } }).wakeLock;
  if (!wl || despierto || document.visibilityState !== 'visible') return;
  wl.request('screen').then((l) => { despierto = l; l.addEventListener('release', () => { despierto = null; }); }).catch(() => undefined);
}
document.addEventListener('visibilitychange', despertar);

/** Dónde quedó la palanca, de -1 a 1, según cuánto se corrió el dedo. */
export function formar(dx: number, dy: number, alcance: number, curva: number): { x: number; y: number } {
  const lejos = Math.hypot(dx, dy);
  if (lejos === 0) return { x: 0, y: 0 };
  const k = Math.min(1, lejos / (alcance * [1.2, 1, 0.75][curva]));
  // Una zona quieta en el medio: el temblor del pulgar no mueve a nadie.
  const m = k < 0.12 ? 0 : (k - 0.12) / 0.88;
  return { x: (dx / lejos) * m, y: (dy / lejos) * m };
}

export interface Palanca { x: number; y: number; tocada: boolean }
/**
 * Una palanca que aparece donde se apoya el dedo y lo sigue si se va lejos: nunca hay que mirar el celular para
 * encontrarla. [alMover] avisa cada cambio; [alSoltar], cuánto duró el toque y si se movió.
 */
export function palanca(zona: HTMLElement, o: { alcance?: number; /** Solo de lado a lado: que el pulgar suba o baje no cambia nada. */ derecha?: boolean; alMover?: (p: Palanca) => void; alSoltar?: (ms: number, movio: boolean) => void } = {}): Palanca {
  const p: Palanca = { x: 0, y: 0, tocada: false }, alcance = o.alcance ?? 56;
  zona.insertAdjacentHTML('beforeend', '<div class="gm-aro"><i></i></div>');
  const aro = zona.querySelector('.gm-aro') as HTMLElement, bola = aro.querySelector('i') as HTMLElement;
  let dedo = -1, ox = 0, oy = 0, desde = 0, movio = false;
  const lugar = () => {
    // El origen de la zona dentro del mando: las cajas que da el navegador ya vienen giradas.
    const r = zona.getBoundingClientRect();
    return girado && parado() ? { x: r.top, y: innerWidth - r.right } : { x: r.left, y: r.top };
  };
  const mover = (e: PointerEvent) => {
    const at = punto(e);
    let dx = at.x - ox, dy = at.y - oy;
    if (o.derecha) { oy = at.y; dy = 0; }
    const lejos = Math.hypot(dx, dy);
    if (lejos > 8) movio = true;
    if (lejos > alcance * 1.35) {
      const sobra = 1 - (alcance * 1.35) / lejos;
      ox += dx * sobra;
      oy += dy * sobra;
      dx = at.x - ox;
      dy = at.y - oy;
      const l = lugar();
      aro.style.left = `${ox - l.x}px`;
      aro.style.top = `${oy - l.y}px`;
    }
    Object.assign(p, formar(dx, dy, alcance, ajustes.curva));
    const tope = Math.min(1, alcance / (Math.hypot(dx, dy) || 1));
    bola.style.transform = `translate(${dx * tope}px,${dy * tope}px)`;
    o.alMover?.(p);
  };
  zona.addEventListener('pointerdown', (e) => {
    if (dedo !== -1) return;
    e.preventDefault();
    dedo = e.pointerId;
    try { zona.setPointerCapture(dedo); } catch { /* el dedo ya se levantó */ }
    const at = punto(e), l = lugar();
    ox = at.x;
    oy = at.y;
    desde = performance.now();
    movio = false;
    p.tocada = true;
    aro.style.left = `${ox - l.x}px`;
    aro.style.top = `${oy - l.y}px`;
    aro.classList.add('gm-on');
    mover(e);
  });
  zona.addEventListener('pointermove', (e) => { if (e.pointerId === dedo) mover(e); });
  for (const tipo of ['pointerup', 'pointercancel'] as const) zona.addEventListener(tipo, (e) => {
    if (e.pointerId !== dedo) return;
    dedo = -1;
    p.x = p.y = 0;
    p.tocada = false;
    aro.classList.remove('gm-on');
    aro.style.left = aro.style.top = bola.style.transform = '';
    o.alMover?.(p);
    if (tipo === 'pointerup') o.alSoltar?.(performance.now() - desde, movio);
  });
  return p;
}

/** Un botón que responde al apoyar, no al levantar. */
export function boton(el: HTMLElement, baja: () => void, sube: () => void = () => undefined, pulso = 12): void {
  let dedo = -1;
  el.addEventListener('pointerdown', (e) => {
    if (dedo !== -1) return;
    e.preventDefault();
    e.stopPropagation();
    dedo = e.pointerId;
    try { el.setPointerCapture(dedo); } catch { /* el dedo ya se levantó */ }
    el.classList.add('gm-on');
    if (pulso) vibrar(pulso);
    baja();
  });
  for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(tipo, (e) => {
    if (e.pointerId !== dedo) return;
    dedo = -1;
    el.classList.remove('gm-on');
    sube();
  });
}

/** Un tirón con el dedo: hacia dónde y con cuánta fuerza, en puntos por milisegundo. */
export function deslizar(zona: HTMLElement, alTirar: (dx: number, dy: number, fuerza: number) => void, minimo = 40): void {
  let dedo = -1, x = 0, y = 0, t = 0;
  zona.addEventListener('pointerdown', (e) => { if (dedo === -1) { dedo = e.pointerId; ({ x, y } = punto(e)); t = performance.now(); } });
  const fin = (e: PointerEvent) => {
    if (e.pointerId !== dedo) return;
    dedo = -1;
    const p = punto(e), dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy);
    if (d >= minimo) alTirar(dx / d, dy / d, d / Math.max(16, performance.now() - t));
  };
  zona.addEventListener('pointerup', fin);
  zona.addEventListener('pointercancel', () => { dedo = -1; });
}

export type Lectura = Partial<Record<'s' | 'x' | 'y', number>> & Partial<Record<'b' | 'n' | 'k' | 'm', boolean>>;
/** Manda el mando a la pared: hasta 30 veces por segundo si cambia, y cada tanto igual, para que nadie quede caminando solo. */
export function transmitir(link: () => Link | null, lee: () => Lectura | null): { ya(): void } {
  let antes = '', cuando = 0;
  const manda = (fuerza: boolean) => {
    const l = lee();
    if (!l) { antes = ''; return; }
    const r = (v = 0) => Math.round(v * 100) / 100, b = (v = false) => (v ? 1 : 0);
    const d = { s: r(l.s), x: r(l.x), y: r(l.y), b: b(l.b), n: b(l.n), k: b(l.k), m: b(l.m) };
    const texto = JSON.stringify(d), ahora = Date.now();
    if (!fuerza && texto === antes && ahora - cuando < 240) return;
    antes = texto;
    cuando = ahora;
    link()?.send({ t: 'in', ...d });
  };
  setInterval(() => manda(false), 33);
  return { ya: () => manda(true) };
}
