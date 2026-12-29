import { caja, css, disco, mezcla, ovalo, poli, trazo, TAU } from '../lienzo/formas.ts';
import type { Pincel } from '../lienzo/atlas.ts';
import { PUESTOS, cara, color, type Pinta } from './persona.ts';

export type Gesto = 'bien' | 'feliz' | 'susto';
export type Lado = 'frente' | 'lado' | 'nuca';

/** La cara con los hombros, con el centro en el medio de la cabeza y un radio de 20. Es la del celular, la sala y el podio. */
export function dibujarCara(c: Pincel, quien: Pinta, gesto: Gesto = 'bien'): void {
  c.save();
  // Con algo en la cabeza todo se achica un poco: si no, la galera queda cortada por el borde redondo.
  if (PUESTOS[quien.a ?? 0]?.arriba) { c.translate(0, 5); c.scale(0.9, 0.9); }
  c.save();
  c.beginPath();
  c.rect(-40, -40, 80, 72);
  c.clip();
  ovalo(c, 0, 42, 27, 22, css(color(quien.c)));
  c.restore();
  caja(c, -6, 12, 12, 14, 5, css(mezcla(cara(quien.f).piel, 0x7a3b1d, 0.28)));
  dibujarCabeza(c, quien.f, 'frente', gesto, color(quien.c));
  dibujarPuesto(c, quien.a);
  c.restore();
}

/** Lo que lleva puesto, en las mismas medidas que la cabeza y siempre encima de ella: llega hasta 38 para arriba. */
export function dibujarPuesto(c: Pincel, i = 0, lado: Lado = 'frente'): void {
  const que = PUESTOS[i]?.id, giro = lado === 'lado', atras = lado === 'nuca';
  c.save();
  if (que === 'boina') {
    ovalo(c, giro ? -3 : 3, -18, 24, 10.5, '#c23148', giro ? -0.14 : 0.12);
    caja(c, -19.5, -16, 39, 6.5, 3, '#8c1d33');
    trazo(c, [giro ? -4 : 4, -27, giro ? -3 : 5, -31], 3.4, '#8c1d33');
  } else if (que === 'galera') {
    caja(c, -15.5, -37, 31, 26, 3, '#453a75');
    caja(c, -15.5, -20, 31, 6, 0.5, '#ffd23f');
    caja(c, -25, -15, 50, 6, 3, '#574a8f');
  } else if (que === 'corona') {
    poli(c, [-18, -11, -20, -30, -10.5, -21, 0, -35, 10.5, -21, 20, -30, 18, -11], '#ffcf2e');
    caja(c, -18.6, -15, 37.2, 6, 2, '#f0a020');
    for (const [x, y] of [[-20, -30], [0, -34.5], [20, -30]]) disco(c, x, y, 2.6, '#fff1b8');
    for (const [x, k] of [[-10, '#3bceac'], [0, '#ff4d5e'], [10, '#3bceac']] as [number, string][]) disco(c, x, -12, 2.2, k);
  } else if (que === 'bonete') {
    poli(c, [-13, -12, 0, -35, 13, -12], '#46cdf5');
    poli(c, [-9, -19, -5.6, -25, 9, -19, 13, -12], '#ffffff');
    caja(c, -14, -14.5, 28, 5, 2.5, '#ff6fb5');
    disco(c, 0, -33.5, 4.2, '#ff6fb5');
  } else if (que === 'auriculares') {
    c.lineCap = 'round';
    c.lineWidth = 5;
    c.strokeStyle = '#eef2ff';
    c.beginPath();
    if (giro) { c.moveTo(-5, 2); c.lineTo(-3, -21.5); } else c.arc(0, 0, 22.5, Math.PI * 1.02, TAU - 0.06);
    c.stroke();
    if (giro) { disco(c, -5, 3, 8.6, '#ff4d5e'); disco(c, -5, 3, 4.4, '#eef2ff'); } else for (const x of [-22, 22]) caja(c, x - 5, -7, 10, 19, 5, '#ff4d5e');
  } else if (que === 'lentes' && !atras) {
    const sep = giro ? 5.6 : 7.4, w = giro ? 10.6 : 13.4;
    if (giro) { trazo(c, [2, -2, -12, -1], 2.6, '#17131f'); c.translate(6.5, 0); } else trazo(c, [-19.4, -2.4, 19.4, -2.4], 2.6, '#17131f');
    for (const x of [-sep, sep]) { caja(c, x - w / 2, -5, w, 10.6, 4, '#17131f'); trazo(c, [x - 2.6, 1.6, x + 1.4, -2.4], 1.8, '#7f8fd8'); }
  } else if (que === 'mono') {
    c.translate(giro ? -5 : atras ? -11 : 11, giro ? -21 : -19);
    c.rotate(giro ? -0.2 : atras ? -0.32 : 0.32);
    for (const k of [-1, 1]) { poli(c, [0, 0, k * 13, -8.5, k * 14.5, 0, k * 13, 8.5], '#ff4db8'); trazo(c, [k * 4, 0, k * 10, 0], 1.8, '#c41f86'); }
    disco(c, 0, 0, 4.2, '#c41f86');
  }
  c.restore();
}

/** Solo la cabeza, mirando para adelante, para la derecha o de espaldas. Radio 20. */
export function dibujarCabeza(c: Pincel, i: number, lado: Lado = 'frente', gesto: Gesto = 'bien', ropa = color(i)): void {
  const f = cara(i), piel = css(f.piel), pelo = css(f.pelo), atras = lado === 'nuca', giro = lado === 'lado' ? 6.5 : 0;
  c.save();
  c.lineCap = c.lineJoin = 'round';
  if (f.corte === 'largo' && !atras) caja(c, -23, -16, lado === 'lado' ? 34 : 46, 44, 18, pelo);
  if (f.corte === 'colitas') { disco(c, -24, 4, 9, pelo); if (!giro) disco(c, 24, 4, 9, pelo); }
  if (f.corte === 'rodete') disco(c, giro ? -15 : 0, giro ? -20 : -25, 9, pelo);
  if (f.corte === 'rulos') for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI; disco(c, Math.cos(a) * 19, Math.sin(a) * 17 - 3, 9, pelo); }
  if (!giro) disco(c, 19.5, 2, 4.5, piel);
  if (!giro) disco(c, -19.5, 2, 4.5, piel);
  ovalo(c, 0, 1, 19.5, 20, piel);
  c.fillStyle = pelo;
  if (f.corte !== 'pelado') {
    if (atras) {
      ovalo(c, 0, -1, 20.4, 19.5, pelo);
      if (f.corte === 'largo') caja(c, -22, -14, 44, 42, 17, pelo);
    } else {
      c.beginPath();
      c.arc(0, -1, 20.6, Math.PI * (giro ? 0.72 : 1.04), TAU - (giro ? 0.35 : 0.12));
      if (giro) { c.quadraticCurveTo(8, -12, 0, -9); c.quadraticCurveTo(-7, -4, -8, 5); c.quadraticCurveTo(-9, 12, -13, 13); }
      else if (f.corte === 'flequillo' || f.corte === 'colitas' || f.corte === 'largo') { c.quadraticCurveTo(8, -3, -2, -7); c.quadraticCurveTo(-12, -3, -20, -3); }
      else { c.quadraticCurveTo(12, -13, 0, -11); c.quadraticCurveTo(-13, -12, -20, -3); }
      c.fill();
    }
  }
  if (giro) disco(c, -6, 3, 4.6, css(mezcla(f.piel, 0x7a3b1d, 0.16)));
  c.fillStyle = pelo;
  if (f.corte === 'cresta') for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(-11 + k * 5, -17); c.lineTo(-8 + k * 4.4, -33 + Math.abs(k - 2) * 3); c.lineTo(-4 + k * 5, -17); c.fill(); }
  if (f.corte === 'ruleros') { for (let k = 0; k < 4; k++) caja(c, -20 + k * 10.4, -27 + Math.abs(k - 1.5) * 3, 9, 13, 3, k % 2 ? '#ff9ec7' : '#7fd8f2'); if (atras) for (let k = 0; k < 3; k++) caja(c, -15 + k * 10.4, -10, 9, 13, 3, k % 2 ? '#7fd8f2' : '#ff9ec7'); }
  if (f.corte === 'gorra') { caja(c, -21, -23, 42, 17, 9, css(ropa)); if (!atras) caja(c, giro ? 6 : -14, -11, giro ? 24 : 28, 6, 3, css(mezcla(ropa, 0, 0.3))); }
  if (f.corte === 'vincha') { c.fillStyle = css(mezcla(ropa, 0xffffff, 0.45)); c.beginPath(); c.arc(0, 0, 20.8, Math.PI * 1.1, TAU - 0.31); c.arc(0, 4, 20.8, TAU - 0.4, Math.PI * 1.13, true); c.fill(); }
  if (atras) { c.restore(); return; }
  if (f.barba) { c.fillStyle = pelo; c.beginPath(); if (giro) { c.arc(1, 4, 17, 0.12, Math.PI * 0.78); c.quadraticCurveTo(-7, 6, 1, 6.5); c.quadraticCurveTo(10, 5, 17.6, 6); } else { c.arc(0, 4, 17.6, 0.1, Math.PI - 0.1); c.quadraticCurveTo(-8, 6, 0, 6); c.quadraticCurveTo(8, 6, 17.5, 5.8); } c.fill(); }
  // Los ojos y la boca; de costado se corren todos para adelante.
  c.translate(giro, 0);
  const ojo = gesto === 'susto' ? 4.6 : 2.9, sep = giro ? 5.6 : 7.2;
  for (const x of [-sep, sep]) {
    if (gesto === 'susto') disco(c, x, -0.5, 5.6, '#ffffff');
    if (gesto === 'feliz') { c.strokeStyle = '#23130c'; c.lineWidth = 2.8; c.beginPath(); c.arc(x, 1.2, 3.6, Math.PI * 1.1, TAU - 0.3); c.stroke(); } else disco(c, x, 0, ojo * 0.95, '#23130c');
  }
  if (f.lentes) { c.strokeStyle = '#23130c'; c.lineWidth = 2; for (const x of [-sep, sep]) { c.beginPath(); c.arc(x, 0, giro ? 5.4 : 6.6, 0, TAU); c.stroke(); } }
  c.strokeStyle = f.barba ? '#fff3e6' : '#23130c';
  c.fillStyle = '#7a1f1c';
  c.lineWidth = 2.6;
  c.beginPath();
  if (gesto === 'susto') { c.ellipse(0, 11.5, 4.4, 5.6, 0, 0, TAU); c.fill(); }
  else if (gesto === 'feliz') { c.arc(0, 7, giro ? 5.6 : 7.4, 0.05, Math.PI - 0.05); c.closePath(); c.fill(); }
  else { c.arc(0, 6, giro ? 5 : 6.6, 0.35, Math.PI - 0.35); c.stroke(); }
  c.restore();
}

const guardadas = new Map<string, string>();
/** La cara como imagen, para poner en el HTML. */
export function caraUrl(quien: Pinta, gesto: Gesto = 'bien', lado = 96): string {
  return imagen(`${quien.c}|${quien.f}|${quien.a || 0}|${gesto}|${lado}`, lado, (c) => dibujarCara(c, quien, gesto));
}
/** Solo lo que se lleva puesto, para elegirlo. */
export function puestoUrl(i: number, lado = 72): string {
  return imagen(`puesto|${i}|${lado}`, lado, (c) => {
    // Cada uno, centrado en lo suyo: el moño va a un costado y los auriculares bajan hasta las orejas.
    const { id } = PUESTOS[i], [x, y, k] = id === 'mono' ? [-11, 19, 1.9] : id === 'auriculares' ? [0, 6, 1.15] : id === 'lentes' ? [0, -2, 1.5] : [0, 23, 1.25];
    c.translate(0, -2);
    c.scale(k, k);
    c.translate(x, y);
    dibujarPuesto(c, i);
  });
}
function imagen(clave: string, lado: number, pinta: (c: Pincel) => void): string {
  let url = guardadas.get(clave);
  if (!url) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = lado;
    const c = canvas.getContext('2d') as Pincel;
    c.scale(lado / 72, lado / 72);
    c.translate(36, 38);
    pinta(c);
    url = canvas.toDataURL();
    guardadas.set(clave, url);
  }
  return url;
}
