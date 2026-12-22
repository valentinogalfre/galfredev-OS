import { caja, css, disco, mezcla, ovalo, TAU } from '../lienzo/formas.ts';
import type { Pincel } from '../lienzo/atlas.ts';
import { cara, color, type Persona } from './persona.ts';

export type Gesto = 'bien' | 'feliz' | 'susto';
export type Lado = 'frente' | 'lado' | 'nuca';

/** La cara con los hombros, con el centro en el medio de la cabeza y un radio de 20. Es la del celular, la sala y el podio. */
export function dibujarCara(c: Pincel, quien: Pick<Persona, 'c' | 'f'>, gesto: Gesto = 'bien'): void {
  c.save();
  c.beginPath();
  c.rect(-40, -40, 80, 72);
  c.clip();
  ovalo(c, 0, 42, 27, 22, css(color(quien.c)));
  c.restore();
  caja(c, -6, 12, 12, 14, 5, css(mezcla(cara(quien.f).piel, 0x7a3b1d, 0.28)));
  dibujarCabeza(c, quien.f, 'frente', gesto, color(quien.c));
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
export function caraUrl(quien: Pick<Persona, 'c' | 'f'>, gesto: Gesto = 'bien', lado = 96): string {
  const clave = `${quien.c}|${quien.f}|${gesto}|${lado}`;
  let url = guardadas.get(clave);
  if (!url) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = lado;
    const c = canvas.getContext('2d') as Pincel;
    c.scale(lado / 72, lado / 72);
    c.translate(36, 38);
    dibujarCara(c, quien, gesto);
    url = canvas.toDataURL();
    guardadas.set(clave, url);
  }
  return url;
}
