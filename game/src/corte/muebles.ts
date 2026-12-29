import type { Pincel } from '../lienzo/atlas.ts';
import { TAU, azar, brillo, caja, css, disco, mezcla, ovalo, poli, trazo } from '../lienzo/formas.ts';
import { ALTO, ANCHO, H, T, W, X0, Y0, en, sueloEn, type Mueble, type Plano, type Suelo } from './pisos.ts';

/**
 * El piso entero, a plena luz: es la misma imagen que se ve de a pedazos con la linterna y toda junta cuando vuelve la
 * luz. Se dibuja una sola vez, mientras viaja el ascensor. Los muebles se ven un poco desde el frente, para que tengan
 * cuerpo sin tapar lo que hay atrás.
 */
const claro = (n: number, k = 0.25) => css(mezcla(n, 0xffffff, k));
const oscuro = (n: number, k = 0.25) => css(mezcla(n, 0x1a1030, k));

/** Un bloque con tapa y frente: la base de casi todos los muebles. */
function bloque(c: Pincel, x: number, y: number, w: number, h: number, alto: number, color: number, r = 5): void {
  // La sombra de contacto se abre en tres pasos: queda pegada al mueble y se va apagando sobre el piso.
  for (const [k, a] of [[6, 0.07], [3, 0.09], [0, 0.16]]) caja(c, x + 2 - k, y + 6 - k, w - 1 + k * 2, h - 2 + k * 2, r + k, `rgba(26,16,48,${a})`);
  caja(c, x, y + alto * 0.4, w, h - alto * 0.4, r, oscuro(color, 0.3));
  caja(c, x, y - alto * 0.6, w, h - alto * 0.4, r, css(color));
}

function suelo(c: Pincel, tipo: Suelo, a: number, b: number, x: number, y: number, gx: number, gy: number): void {
  c.fillStyle = css(a);
  c.fillRect(x, y, T, T);
  c.fillStyle = css(b);
  if (tipo === 'damero') { const m = T / 2; c.fillRect(x + ((gx + gy) % 2 ? 0 : m), y, m, m); c.fillRect(x + ((gx + gy) % 2 ? m : 0), y + m, m, m); if ((gx + gy) % 2) { c.fillStyle = css(a); } }
  else if (tipo === 'parquet') { for (let i = 0; i < 3; i++) { c.fillRect(x, y + i * 15 + 13.4, T, 1.6); c.fillRect(x + ((gx * 17 + i * 21 + gy * 9) % T), y + i * 15, 1.6, 14); } }
  else if (tipo === 'baldosa' || tipo === 'azulejo') { c.fillRect(x, y, T, 1.6); c.fillRect(x, y, 1.6, T); if (tipo === 'azulejo') { c.fillRect(x, y + T / 2, T, 1.6); c.fillRect(x + T / 2, y, 1.6, T); } }
  else if (tipo === 'cemento' || tipo === 'membrana') { if (tipo === 'membrana') { if (gx % 4 === 0) c.fillRect(x, y, 2, T); if (gy % 5 === 0) c.fillRect(x, y, T, 2); } else if ((gx * 7 + gy * 13) % 5 === 0) { c.fillRect(x + 8, y + 20, 12, 2); c.fillRect(x + 28, y + 8, 7, 2); } }
  else if (tipo === 'alfombra') { for (let i = 0; i < 4; i++) disco(c, x + 6 + (i % 2) * 22, y + 7 + (i >> 1) * 22, 2.4, css(b)); }
  else if (tipo === 'granito') { for (let i = 0; i < 6; i++) c.fillRect(x + ((gx * 31 + i * 17 + gy * 7) % 42), y + ((gy * 29 + i * 23 + gx * 11) % 42), 2.6, 2.6); }
  else if (tipo === 'pasto') { for (let i = 0; i < 5; i++) trazo(c, [x + ((i * 19 + gx * 11) % 40) + 2, y + ((i * 13 + gy * 17) % 36) + 8, x + ((i * 19 + gx * 11) % 40) + 4, y + ((i * 13 + gy * 17) % 36) + 2], 2, css(b)); }
  else if (tipo === 'goma') { if ((gx + gy) % 2) c.fillRect(x, y, T, T); c.fillStyle = 'rgba(26,16,48,.1)'; c.fillRect(x, y, T, 1.5); c.fillRect(x, y, 1.5, T); }
}

type Dibujo = (c: Pincel, x: number, y: number, w: number, h: number, m: Mueble) => void;
const MUEBLES: Record<string, Dibujo> = {
  a(c, x, y, w, h, m) {
    // Un auto visto de arriba; el color sale de dónde está estacionado.
    const color = [0xe8413c, 0x2d7dd2, 0xf5b700, 0x3a9d5d][(m.y + m.x) % 4], u = x + 7, ancho = w - 14;
    for (const ry of [0.17, 0.74]) { caja(c, u - 4, y + h * ry, 9, 24, 3, '#1c1a26'); caja(c, u + ancho - 5, y + h * ry, 9, 24, 3, '#1c1a26'); }
    caja(c, u + 3, y + 10, ancho, h - 12, 18, 'rgba(26,16,48,.3)');
    caja(c, u, y + 4, ancho, h - 12, 18, oscuro(color, 0.28));
    caja(c, u, y + 1, ancho, h - 14, 18, css(color));
    caja(c, u + 6, y + h * 0.27, ancho - 12, h * 0.5, 12, '#22324a');
    caja(c, u + 9, y + h * 0.37, ancho - 18, h * 0.28, 9, claro(color, 0.18));
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.fillRect(u + 13, y + h * 0.3, 16, 4);
    for (const dx of [8, ancho - 18]) { caja(c, u + dx, y + 3, 10, 6, 3, '#fff6cf'); caja(c, u + dx, y + h - 20, 10, 5, 2, '#ff6b5e'); }
  },
  c(c, x, y, w, h, m) {
    const manta = [0x4c6fff, 0xff7a59, 0x37b28a][m.x % 3];
    bloque(c, x + 4, y + 8, w - 8, h - 10, 12, 0x9b6238, 7);
    caja(c, x + 8, y + 2, w - 16, h - 14, 8, '#fff8ea');
    const dos = w > 60;
    for (let i = 0; i < (dos ? 2 : 1); i++) caja(c, x + 13 + i * (w / 2 - 5), y + 6, (w - 26 - (dos ? 6 : 0)) / (dos ? 2 : 1), 19, 7, '#dfe9ff');
    caja(c, x + 8, y + h * 0.34, w - 16, h * 0.66 - 14, 8, css(manta));
    c.fillStyle = claro(manta, 0.35);
    c.fillRect(x + 8, y + h * 0.34 + 3, w - 16, 8);
    for (let i = 0; i < 4; i++) disco(c, x + 20 + (i * 23) % (w - 34), y + h * 0.55 + (i * 17) % (h * 0.28), 4, claro(manta, 0.2));
  },
  r(c, x, y, w, h) {
    bloque(c, x + 3, y + 4, w - 6, h - 6, 24, 0x8a5230, 4);
    caja(c, x + 7, y - 6, w - 14, h - 22, 3, claro(0x8a5230, 0.14));
    const puertas = Math.max(1, Math.round(w / 45));
    for (let i = 0; i < puertas; i++) { caja(c, x + 6 + (i * (w - 12)) / puertas, y + h - 18, (w - 12) / puertas - 3, 13, 2, '#6d3e22'); disco(c, x + 12 + ((i + 0.5) * (w - 12)) / puertas, y + h - 11, 2, '#f2c14e'); }
  },
  b(c, x, y, w, h) {
    bloque(c, x + 4, y + 2, w - 8, h - 4, 22, 0x7a4a2a, 3);
    const l = ['#e8413c', '#ffd35c', '#2d7dd2', '#3a9d5d', '#fff4dc', '#ff8fb1'];
    for (let k = 0; k < Math.floor((h - 24) / 13); k++) for (let i = 0; i < Math.floor((w - 18) / 6); i++) { c.fillStyle = l[(i * 5 + k * 3) % 6]; c.fillRect(x + 9 + i * 6, y - 5 + k * 13 + (i % 3), 5, 10 - (i % 3)); }
  },
  m(c, x, y, w, h) {
    for (const [a, b] of [[0.18, 0.05], [0.82, 0.05], [0.18, 0.95], [0.82, 0.95]]) if (w > 50 && h > 50) { ovalo(c, x + w * a, y + h * b, 11, 8, '#c9713f'); }
    bloque(c, x + 6, y + 10, w - 12, h - 18, 14, 0xc78345, 9);
    caja(c, x + 14, y + 8, w - 28, h - 32, 5, '#fff4dc');
    for (let i = 0; i < Math.max(1, Math.round((w * h) / 4050)); i++) { const px = x + w * (0.3 + (i % 2) * 0.4), py = y + 14 + Math.floor(i / 2) * 26 + 10; disco(c, px, py, 9, '#ffffff'); disco(c, px, py, 6, ['#ff8f5c', '#7ccf6b'][i % 2]); }
  },
  p(c, x, y, w, h) {
    if (w > 50) {
      // En la azotea, la parrilla.
      bloque(c, x + 4, y + 2, w - 8, h - 6, 16, 0xb24a34, 3);
      caja(c, x + 12, y - 2, w - 24, h - 22, 3, '#2a2230');
      for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#ff7b3a' : '#8f8a99'; c.fillRect(x + 16 + i * 10, y, 4, h - 26); }
      return;
    }
    ovalo(c, x + w / 2 + 2, y + h - 6, 15, 8, 'rgba(26,16,48,.25)');
    poli(c, [x + 12, y + 20, x + w - 12, y + 20, x + w - 16, y + h - 4, x + 16, y + h - 4], '#d0633f');
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; ovalo(c, x + w / 2 + Math.cos(a) * 12, y + 14 + Math.sin(a) * 9, 11, 5.5, i % 2 ? '#2f9e5b' : '#43bd6f', a); }
    ovalo(c, x + w / 2, y + 10, 7, 9, '#6fdc8c');
  },
  o(c, x, y, w, h) { bloque(c, x + 5, y + 6, w - 10, h - 8, 26, 0xe9d9b8, 10); caja(c, x + 11, y - 4, w - 22, 14, 7, '#fff7e4'); },
  v(c, x, y, w, h) {
    const n = Math.max(1, Math.round(w / 45));
    for (let i = 0; i < n; i++) { bloque(c, x + i * 45 + 3, y + 4, 39, h - 6, 18, 0xf1f5fb, 5); caja(c, x + i * 45 + 8, y - 3, 29, 6, 2, '#b8c6d9'); disco(c, x + i * 45 + 22, y + 17, 12, '#8ea3bd'); disco(c, x + i * 45 + 22, y + 17, 9, ['#4fb8e8', '#ff9ec0', '#8fdc7a'][i % 3]); disco(c, x + i * 45 + 19, y + 14, 3, 'rgba(255,255,255,.8)'); }
  },
  s(c, x, y, w, h) {
    const color = 0xe55d87;
    bloque(c, x + 2, y + 4, w - 4, h - 6, 14, color, 12);
    if (w >= h) { caja(c, x + 5, y - 2, w - 10, 13, 7, claro(color, 0.22)); const n = Math.round(w / 45); for (let i = 0; i < n; i++) caja(c, x + 8 + (i * (w - 16)) / n, y + 13, (w - 16) / n - 3, h - 26, 6, claro(color, 0.12)); }
    else { caja(c, x + 4, y - 2, 14, h - 14, 7, claro(color, 0.22)); const n = Math.round(h / 45); for (let i = 0; i < n; i++) caja(c, x + 20, y + 4 + (i * (h - 20)) / n, w - 30, (h - 20) / n - 3, 6, claro(color, 0.12)); }
  },
  k(c, x, y, w, h) {
    bloque(c, x + 1, y + 2, w - 2, h - 4, 18, 0xf3efe6, 3);
    const n = Math.round(w / 45);
    for (let i = 0; i < n; i++) {
      const u = x + i * 45;
      caja(c, u + 4, y + h - 17, 37, 12, 2, '#3aa6a0');
      if (i % 3 === 0) { caja(c, u + 7, y - 2, 30, 20, 3, '#30323f'); for (const [a, b] of [[15, 4], [29, 4], [15, 13], [29, 13]]) disco(c, u + a, y + b, 3.6, '#ff8b4a'); }
      else if (i % 3 === 1) { caja(c, u + 7, y - 2, 30, 19, 5, '#b9c7d6'); trazo(c, [u + 22, y - 4, u + 22, y + 6], 3, '#7f8fa3'); }
      else { disco(c, u + 16, y + 6, 7, '#e8413c'); disco(c, u + 29, y + 8, 6, '#ffd35c'); }
    }
  },
  h(c, x, y, w, h) { bloque(c, x + 3, y + 2, w - 6, h - 4, 26, 0xeaf3ff, 6); caja(c, x + 7, y + h - 22, w - 14, 16, 3, '#cfe0f5'); caja(c, x + w - 13, y + h - 20, 3, 12, 1, '#8ba4c4'); for (let i = 0; i < 3; i++) disco(c, x + 13 + i * 9, y + h - 17 + (i % 2) * 5, 2.4, ['#e8413c', '#ffc928', '#3a9d5d'][i]); },
  x(c, x, y, w, h) { for (let i = 0; i < Math.round(w / 45); i++) for (let k = 0; k < Math.round(h / 45); k++) { const u = x + i * 45, v = y + k * 45; bloque(c, u + 4, v + 6, 36, 36, 16, 0xcf9a5c, 3); c.fillStyle = '#e9c08a'; c.fillRect(u + 18, v - 3, 8, 30); } },
  e(c, x, y, w, h, m) { bloque(c, x + 5, y + 4, w - 10, h - 8, 14, 0xd9a066, 4); caja(c, x + 10, y + h * 0.18, w - 20, 22, 3, '#25344d'); caja(c, x + 13, y + h * 0.18 + 3, w - 26, 15, 2, ['#4fd0e0', '#9be37c', '#ffb35c'][(m.x + m.y) % 3]); caja(c, x + 13, y + h * 0.55, w - 26, 9, 2, '#f7f1e3'); },
  i(c, x, y, w, h) { caja(c, x + 9, y, w - 18, 14, 4, '#ffffff'); ovalo(c, x + w / 2 + 2, y + h * 0.62 + 3, 14, 15, 'rgba(26,16,48,.2)'); ovalo(c, x + w / 2, y + h * 0.6, 14, 15, '#ffffff'); ovalo(c, x + w / 2, y + h * 0.6, 8, 10, '#a9d8ee'); },
  u(c, x, y, w, h) { bloque(c, x + 3, y + 5, w - 6, h - 8, 12, 0xffffff, 16); caja(c, x + 11, y + 7, w - 22, h - 30, 12, '#8fd6f0'); for (let i = 0; i < 9; i++) disco(c, x + 20 + (i * 19) % (w - 40), y + 14 + (i * 13) % (h - 48), 5 + (i % 3), 'rgba(255,255,255,.85)'); disco(c, x + w - 24, y + 18, 7, '#ffc928'); },
  t(c, x, y, w, h) { bloque(c, x + 2, y + 14, w - 4, h - 18, 10, 0x5c3a28, 3); caja(c, x + 12, y - 8, w - 24, 32, 4, '#171722'); caja(c, x + 16, y - 5, w - 32, 25, 2, '#3f8cff'); poli(c, [x + 24, y + 20, x + 44, y - 5, x + 56, y - 5, x + 36, y + 20], 'rgba(255,255,255,.3)'); },
  y(c, x, y, w, h) { for (let i = 0; i < Math.round(w / 45); i++) { const u = x + i * 45 + 22.5; ovalo(c, u + 2, y + h - 8, 16, 8, 'rgba(26,16,48,.25)'); ovalo(c, u, y + h - 11, 13, 7, '#b9c0cc'); caja(c, u - 16, y + 8, 32, 26, 9, '#c22b57'); caja(c, u - 13, y + 1, 26, 17, 8, '#ff5c8d'); caja(c, u - 20, y + 14, 7, 17, 3, '#8f1c40'); caja(c, u + 13, y + 14, 7, 17, 3, '#8f1c40'); } },
  n(c, x, y, w, h) { bloque(c, x + 4, y + 10, w - 8, h - 14, 16, 0x36465e, 8); ovalo(c, x + w / 2, y + 15, 14, 10, '#eaf3ff'); ovalo(c, x + w / 2, y + 16, 9, 6, '#7ec8ea'); },
  j(c, x, y, w, h) { bloque(c, x + 3, y + 3, w - 6, h - 6, 14, 0xff4f79, 16); caja(c, x + 13, y + 8, w - 26, h - 32, 10, '#b8306a'); const r = azar(4); for (let i = 0; i < 52; i++) disco(c, x + 22 + r() * (w - 44), y + 16 + r() * (h - 50), 8, ['#ffd23f', '#3bceac', '#4ea8ff', '#ff8c42', '#ffffff'][i % 5]); },
  g(c, x, y, w, h) { ['#ff4f79', '#ffd23f', '#4ea8ff'].forEach((k, i) => { const u = x + w / 2 + (i - 1) * 13, v = y + 12 + (i % 2) * -8; trazo(c, [u, v + 12, x + w / 2, y + h - 4], 1.4, '#ffffff'); ovalo(c, u, v, 11, 13, k); ovalo(c, u - 4, v - 4, 3, 4, 'rgba(255,255,255,.6)'); }); },
  z(c, x, y, w, h) {
    for (let i = 0; i < Math.round(w / 45); i++) for (const v of [y - 4, y + h + 2]) ovalo(c, x + 22 + i * 45, v, 13, 9, ['#4ea8ff', '#ffd23f', '#3bceac'][i % 3]);
    bloque(c, x + 5, y + 8, w - 10, h - 14, 14, 0xffffff, 8);
    for (let i = 0; i < w / 18 - 1; i++) { c.fillStyle = i % 2 ? '#ff5d8f' : '#ffffff'; c.beginPath(); c.arc(x + 14 + i * 18, y + h - 14, 9, 0, Math.PI); c.fill(); }
    const m = x + w / 2, v = y + h * 0.34;
    ovalo(c, m, v + 12, 34, 20, '#ffe3ef'); ovalo(c, m, v + 2, 28, 16, '#ff9ec7'); ovalo(c, m, v - 8, 19, 11, '#fff4dc');
    for (let i = 0; i < 5; i++) { trazo(c, [m - 14 + i * 7, v - 10, m - 14 + i * 7, v - 22], 2.6, '#4ea8ff'); disco(c, m - 14 + i * 7, v - 25, 2.8, '#ffb52e'); }
    for (let i = 0; i < Math.round(w / 45); i++) if (Math.abs(x + 22 + i * 45 - m) > 40) { disco(c, x + 22 + i * 45, y + h * 0.4, 12, '#ffd23f'); poli(c, [x + 22 + i * 45, y + h * 0.4 + 7, x + 15 + i * 45, y + h * 0.4 - 5, x + 29 + i * 45, y + h * 0.4 - 5], '#e8413c'); }
  },
  Q(c, x, y, w, h) { const m = x + w / 2, r = w * 0.44; ovalo(c, m + 6, y + h * 0.62, r, r * 0.82, 'rgba(26,16,48,.3)'); caja(c, m - r, y + h * 0.05, r * 2, h * 0.62, 20, oscuro(0x5fa8d3, 0.25)); ovalo(c, m, y + h * 0.62, r, r * 0.55, oscuro(0x5fa8d3, 0.25)); ovalo(c, m, y + h * 0.1, r, r * 0.6, '#5fa8d3'); ovalo(c, m, y + h * 0.08, r * 0.7, r * 0.4, '#8cc8ea'); ovalo(c, m, y + h * 0.04, 10, 6, '#2f6d94'); },
  d(c, x, y, w, h) { trazo(c, [x + 4, y + 6, x + 4, y + h - 2], 4, '#6b5b4a'); trazo(c, [x + w - 4, y + 6, x + w - 4, y + h - 2], 4, '#6b5b4a'); trazo(c, [x + 4, y + 7, x + w - 4, y + 7], 2, '#ffffff'); const l = ['#ff7bac', '#fff4dc', '#5bc0eb', '#ffd23f']; for (let i = 0; i < Math.round(w / 45); i++) { caja(c, x + 9 + i * 44, y + 6, 36, h - 9, 2, l[i % 4]); c.fillStyle = 'rgba(26,16,48,.12)'; c.fillRect(x + 20 + i * 44, y + 8, 5, h - 14); } },
  G(c, x, y, w, h) { bloque(c, x - 5, y + 6, w + 10, h - 8, 20, 0xf0a202, 6); caja(c, x + 1, y - 2, w - 14, 16, 3, '#33303f'); for (let i = 0; i < 4; i++) { c.fillStyle = '#7c7889'; c.fillRect(x + 4 + i * 7, y + 1, 3, 10); } disco(c, x + w - 4, y + 7, 7, '#33303f'); caja(c, x + 2, y + h - 14, 12, 10, 3, '#1c1a26'); caja(c, x + w - 14, y + h - 14, 12, 10, 3, '#1c1a26'); },
};
MUEBLES.f = () => undefined;

export function pintarPiso(c: Pincel, p: Plano): void {
  const { piso } = p, muro = (x: number, y: number) => x < 0 || y < 0 || x >= ANCHO || y >= ALTO || !!p.muro[en(x, y)];
  c.fillStyle = oscuro(piso.pared, 0.55);
  c.fillRect(0, 0, W, H);
  if (piso.boton === 'AZ') ciudad(c);
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) if (!muro(x, y)) { const [tipo, a, b] = piso.suelos[sueloEn(piso, x, y)]; suelo(c, tipo, a, b, X0 + x * T, Y0 + y * T, x, y); }
  for (const [x, y, w, h, color, borde] of piso.alfombras) {
    caja(c, X0 + x * T + 4, Y0 + y * T + 4, w * T - 8, h * T - 8, 12, css(borde));
    caja(c, X0 + x * T + 10, Y0 + y * T + 10, w * T - 20, h * T - 20, 8, css(color));
    c.save();
    c.globalAlpha = 0.28;
    for (let i = 0; i < w * 2 - 1; i++) disco(c, X0 + x * T + 24 + i * T * 0.5, Y0 + (y + h / 2) * T, 6, css(borde));
    c.restore();
  }
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
    const u = X0 + x * T, v = Y0 + y * T;
    if (!muro(x, y)) {
      // La sombra que hace la pared de arriba sobre el piso, y el umbral de las puertas.
      if (muro(x, y - 1)) { const g = c.createLinearGradient(0, v, 0, v + 22); g.addColorStop(0, 'rgba(26,16,48,.4)'); g.addColorStop(1, 'rgba(26,16,48,0)'); c.fillStyle = g; c.fillRect(u, v, T, 22); }
      const rincon = (x0: number, y0: number, x1: number, y1: number, a: number) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(26,16,48,${a})`); g.addColorStop(1, 'rgba(26,16,48,0)'); c.fillStyle = g; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || T, Math.abs(y1 - y0) || T); };
      if (muro(x - 1, y)) rincon(u, v, u + 15, v, 0.26);
      if (muro(x + 1, y)) rincon(u + T, v, u + T - 10, v, 0.16);
      if (muro(x, y + 1)) rincon(u, v + T, u, v + T - 10, 0.16);
      if (piso.plano[y][x] === '+') { c.fillStyle = css(piso.zocalo); const h = muro(x, y - 1) || muro(x, y + 1); if (h) c.fillRect(u + T / 2 - 5, v, 10, T); else c.fillRect(u, v + T / 2 - 5, T, 10); }
      continue;
    }
    c.fillStyle = css(piso.pared);
    c.fillRect(u, v, T + 0.6, T + 0.6);
    if (!muro(x, y + 1)) {
      // La cara que se ve de la pared: empapelado, moldura y zócalo.
      c.fillStyle = claro(piso.pared, 0.3);
      c.fillRect(u, v + 17, T + 0.6, T - 17);
      c.fillStyle = claro(piso.pared, 0.42);
      for (let i = 0; i < 3; i++) c.fillRect(u + 4 + i * 15, v + 19, 5, T - 25);
      c.fillStyle = css(piso.zocalo);
      c.fillRect(u, v + T - 6, T + 0.6, 6);
      c.fillStyle = oscuro(piso.pared, 0.35);
      c.fillRect(u, v + 14, T + 0.6, 3);
    }
  }
  // El filo de las paredes: una línea clara que las separa del piso.
  c.fillStyle = claro(piso.pared, 0.5);
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
    if (!muro(x, y)) continue;
    const u = X0 + x * T, v = Y0 + y * T;
    if (!muro(x, y - 1) && y > 0) c.fillRect(u, v, T, 3);
    if (!muro(x - 1, y) && x > 0) c.fillRect(u, v, 3, T);
    if (!muro(x + 1, y) && x < ANCHO - 1) c.fillRect(u + T - 3, v, 3, T);
  }
  ascensor(c, p);
  cuadros(c, p);
  for (const m of p.muebles.slice().sort((a, b) => a.y + a.h - b.y - b.h)) (MUEBLES[m.tipo] ?? MUEBLES.x)(c, X0 + m.x * T, Y0 + m.y * T, m.w * T, m.h * T, m);
  const g = p.generador;
  MUEBLES.G(c, X0 + (g % ANCHO) * T, Y0 + Math.floor(g / ANCHO) * T, T, T, p.muebles[0]);
}

function ascensor(c: Pincel, p: Plano): void {
  const i = p.salida[0], x = X0 + (i % ANCHO) * T, y = Y0 + (Math.floor(i / ANCHO) - 1) * T;
  caja(c, x - 8, y - 6, T * 2 + 16, T + 6, 4, '#e8edf5');
  c.fillStyle = '#93a1b5';
  c.fillRect(x, y + 6, T * 2, T - 6);
  c.fillStyle = '#c3cedd';
  c.fillRect(x + 2, y + 8, T - 4, T - 8);
  c.fillRect(x + T + 2, y + 8, T - 4, T - 8);
  caja(c, x + T - 21, y - 5, 42, 12, 3, '#1c1a26');
  c.fillStyle = '#ffb52e';
  c.font = '800 11px Archivo, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(p.piso.boton, x + T, y + 1.5);
}

/** Cuadros y ventanas en las paredes que miran para acá, siempre en los mismos lugares. */
function cuadros(c: Pincel, p: Plano): void {
  const r = azar(p.piso.nombre.length * 31 + 5);
  for (let y = 0; y < ALTO - 1; y++) for (let x = 1; x < ANCHO - 1; x++) {
    const i = en(x, y);
    if (!p.muro[i] || p.muro[i + ANCHO] || p.piso.plano[y][x] === 'T' || p.salida.some((s) => Math.abs(s % ANCHO - x) < 2 && y === 0) || r() > 0.3) continue;
    const u = X0 + x * T, v = Y0 + y * T;
    if (y === 0) { caja(c, u + 7, v + 18, 31, 20, 2, '#ffffff'); c.fillStyle = '#20366b'; c.fillRect(u + 10, v + 20, 12, 15); c.fillRect(u + 24, v + 20, 12, 15); disco(c, u + 32, v + 25, 3, '#fff3c4'); }
    else { caja(c, u + 11, v + 19, 23, 18, 2, css(p.piso.zocalo)); c.fillStyle = ['#ff8f5c', '#5bc0eb', '#7ccf6b'][Math.floor(r() * 3)]; c.fillRect(u + 14, v + 22, 17, 12); }
  }
}

function ciudad(c: Pincel): void {
  const g = c.createLinearGradient(0, 0, 0, 50);
  g.addColorStop(0, '#1b1f5e');
  g.addColorStop(1, '#7a4a9e');
  c.fillStyle = g;
  c.fillRect(0, 0, W, 50);
  const r = azar(12);
  for (let x = 0; x < W; x += 34) { const h = 14 + r() * 28; c.fillStyle = '#141640'; c.fillRect(x, 50 - h, 31, h); for (let i = 0; i < 6; i++) if (r() > 0.4) { c.fillStyle = r() > 0.5 ? '#ffd76a' : '#ff9d5c'; c.fillRect(x + 4 + (i % 3) * 9, 54 - h + Math.floor(i / 3) * 9, 5, 5); } }
}

export { brillo };
