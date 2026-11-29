import type { WeaponId } from './protocol';
import type { Projectile } from './sim';

// Cada arma se dibuja una vez, de costado y con la boca a la derecha, en un lienzo cuatro veces
// más denso que la pantalla; después solo se estampa girada.
const ART_W = 46;
const ART_H = 22;
const ART_X = 6;
const ART_Y = 11;
const DENSITY = 4;

const STEEL = '#8d9aa0';
const STEEL_HI = '#cfd8d8';
const STEEL_LO = '#566267';
const BLACK = '#1b2226';
const WOOD = '#9a6b42';
const WOOD_LO = '#6e4a2c';
const OLIVE = '#77834f';
const OLIVE_LO = '#525c36';
const BRASS = '#d0aa55';
const RED = '#c04a3c';
const CYAN = '#8fe6ee';

type Pen = CanvasRenderingContext2D;

function box(c: Pen, x: number, y: number, w: number, h: number, fill: string, r = 0.6): void {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
  c.fill();
}

function poly(c: Pen, fill: string, pts: number[]): void {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fill();
}

/** Un cañón con brillo arriba y sombra abajo. */
function barrel(c: Pen, x: number, y: number, w: number, h: number, base = STEEL): void {
  box(c, x, y, w, h, base, 0.4);
  box(c, x, y, w, h * 0.3, STEEL_HI, 0.3);
  box(c, x, y + h * 0.72, w, h * 0.28, STEEL_LO, 0.3);
}

const art: Record<WeaponId, (c: Pen) => void> = {
  pistol(c) {
    poly(c, BLACK, [0, 0, 5, 0, 4, 7, -1, 7]);
    box(c, 1, 0.5, 3, 5.5, WOOD_LO, 0.5);
    barrel(c, -1, -3.6, 15, 3.8);
    box(c, 10, -3.6, 1, 3.8, STEEL_LO, 0);
    box(c, 12.2, -4.4, 1.2, 1, BLACK, 0.2);
    box(c, -0.6, -4.3, 1.6, 1, BLACK, 0.2);
    c.strokeStyle = BLACK; c.lineWidth = 0.8;
    c.beginPath(); c.arc(6.4, 1.2, 1.9, 0, Math.PI); c.stroke();
  },
  uzi(c) {
    poly(c, BLACK, [1, 0, 6, 0, 5.4, 7.5, 0.6, 7.5]);
    box(c, 7.5, 0.5, 3, 8.5, STEEL_LO, 0.5);
    box(c, 7.5, 7.6, 3, 1.4, BLACK, 0.4);
    box(c, -3, -4.2, 18, 4.6, BLACK, 0.8);
    box(c, -3, -4.2, 18, 1.3, STEEL_LO, 0.6);
    barrel(c, 15, -3, 6, 2.2);
    box(c, 20, -3.6, 2, 3.4, BLACK, 0.5);
    box(c, 3, -5.3, 4, 1.2, STEEL, 0.4);
    c.strokeStyle = STEEL_LO; c.lineWidth = 1;
    c.beginPath(); c.moveTo(-3, -3); c.lineTo(-7.5, -3); c.lineTo(-7.5, 2.4); c.stroke();
  },
  shotgun(c) {
    poly(c, WOOD, [-11, -2.6, -2, -3.2, 1, -0.2, -2, 1.6, -11, 3.4]);
    poly(c, WOOD_LO, [-11, 1.6, -2, 0.6, -2, 1.6, -11, 3.4]);
    poly(c, BLACK, [-1, -0.4, 3.4, -0.4, 2.6, 5, -0.8, 5]);
    box(c, -2, -4, 9, 4, STEEL_LO, 0.6);
    barrel(c, 6.5, -4, 24, 2.3);
    barrel(c, 6.5, -1.5, 19, 1.9, STEEL_LO);
    box(c, 11, -1.9, 9.5, 3.4, WOOD, 0.9);
    for (let i = 0; i < 4; i++) box(c, 12.4 + i * 2, -1.5, 0.7, 2.6, WOOD_LO, 0);
    box(c, 29, -4.9, 1, 1, BRASS, 0.3);
  },
  rocket(c) {
    box(c, -9, -4.6, 34, 6, OLIVE, 1.4);
    box(c, -9, -4.6, 34, 1.7, '#98a56c', 1);
    box(c, -9, -0.2, 34, 1.6, OLIVE_LO, 1);
    poly(c, OLIVE_LO, [-9, -5.6, -13, -6.6, -13, 3.4, -9, 2.4]);
    box(c, 3, -5, 1.6, 6.8, BLACK, 0.3);
    box(c, 15, -5, 1.6, 6.8, BLACK, 0.3);
    poly(c, BLACK, [1, 1.4, 5.4, 1.4, 4.8, 7, 1, 7]);
    box(c, 10.5, 1.4, 2.6, 4.6, BLACK, 0.5);
    box(c, 6, -7.6, 5, 2.6, BLACK, 0.6);
    box(c, 7, -7, 3, 1.3, CYAN, 0.3);
    poly(c, RED, [25, -3.9, 30.5, -1.6, 25, 0.7]);
    box(c, 23.4, -4.2, 1.8, 5.2, BRASS, 0.3);
  },
  railgun(c) {
    poly(c, BLACK, [-10, -3.4, -2, -3.4, 0, 0, -2, 2.6, -10, 2.6]);
    box(c, -9, -2.2, 5, 3.4, STEEL_LO, 0.6);
    poly(c, BLACK, [0, 0, 4.6, 0, 3.8, 6.6, 0, 6.6]);
    box(c, -2, -5, 14, 5.4, STEEL_LO, 0.8);
    box(c, -1, -4.2, 12, 1.4, STEEL, 0.5);
    barrel(c, 12, -5, 20, 1.7);
    barrel(c, 12, -1.3, 20, 1.7);
    box(c, 12, -3.2, 18.5, 1.8, CYAN, 0.2);
    box(c, 12, -2.7, 18.5, 0.7, '#ffffff', 0.2);
    for (let i = 0; i < 4; i++) box(c, 14 + i * 4.4, -5.4, 1.4, 6.2, BLACK, 0.3);
    box(c, 2, -7.2, 7, 2.2, BLACK, 0.6);
    box(c, 8, -6.8, 1, 1.4, CYAN, 0.2);
  },
  grenade(c) {
    c.fillStyle = OLIVE;
    c.beginPath(); c.ellipse(4, 0, 5, 5.8, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#98a56c';
    c.beginPath(); c.ellipse(2.6, -1.8, 2.2, 2.6, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = OLIVE_LO; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(-0.6, -1.6); c.lineTo(8.6, -1.6); c.moveTo(-0.6, 1.8); c.lineTo(8.6, 1.8);
    c.moveTo(2.4, -5.4); c.lineTo(2.4, 5.4); c.moveTo(5.6, -5.4); c.lineTo(5.6, 5.4); c.stroke();
    box(c, 2.2, -8, 3.6, 2.6, STEEL, 0.5);
    poly(c, STEEL_HI, [5.6, -7.4, 9.6, -6.4, 9.2, -1.4, 8, -1.6, 8.2, -5.4, 5.6, -6]);
    c.strokeStyle = BRASS; c.lineWidth = 0.8;
    c.beginPath(); c.arc(0.6, -7, 1.6, 0, Math.PI * 2); c.stroke();
  },
  barrel(c) {
    box(c, -1, -8, 12, 16, RED, 1.6);
    box(c, -1, -8, 3.4, 16, '#d8695b', 1.4);
    box(c, 8, -8, 3, 16, '#8e3429', 1.4);
    box(c, -1.6, -5.4, 13.2, 1.6, STEEL_LO, 0.4);
    box(c, -1.6, 3.6, 13.2, 1.6, STEEL_LO, 0.4);
    poly(c, BRASS, [5, -3, 8.4, 2.6, 1.6, 2.6]);
    box(c, 4.6, -1, 0.9, 2.2, BLACK, 0.2);
    box(c, 4.6, 1.6, 0.9, 0.7, BLACK, 0.2);
  },
  wall(c) {
    box(c, -3, -6, 18, 12, '#aab0a8', 0.8);
    box(c, -3, -6, 18, 2.2, '#d9dccf', 0.6);
    box(c, -3, 3.8, 18, 2.2, '#6c736f', 0.6);
    c.strokeStyle = '#6c736f'; c.lineWidth = 0.6;
    c.beginPath(); c.moveTo(-3, -1.6); c.lineTo(15, -1.6); c.moveTo(-3, 1.8); c.lineTo(15, 1.8);
    c.moveTo(3, -6); c.lineTo(3, -1.6); c.moveTo(10, -6); c.lineTo(10, -1.6);
    c.moveTo(0, -1.6); c.lineTo(0, 1.8); c.moveTo(7, -1.6); c.lineTo(7, 1.8); c.moveTo(13, -1.6); c.lineTo(13, 1.8);
    c.moveTo(3, 1.8); c.lineTo(3, 6); c.moveTo(10, 1.8); c.lineTo(10, 6); c.stroke();
  },
  mine(c) {
    c.fillStyle = OLIVE_LO;
    c.beginPath(); c.ellipse(5, 2.4, 9, 4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = OLIVE;
    c.beginPath(); c.ellipse(5, 0.6, 9, 4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#98a56c';
    c.beginPath(); c.ellipse(5, -0.2, 5.4, 2.2, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = RED;
    c.beginPath(); c.ellipse(5, -0.8, 2, 1.1, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffb3a6';
    c.beginPath(); c.ellipse(4.4, -1.1, 0.8, 0.4, 0, 0, Math.PI * 2); c.fill();
  },
};

/** Dónde queda la boca de cada arma, en unidades de dibujo desde la empuñadura. */
export const MUZZLE: Record<WeaponId, number> = {
  pistol: 14, uzi: 22, shotgun: 30.5, rocket: 30, railgun: 32, grenade: 9, barrel: 11, wall: 15, mine: 14,
};

const cache = new Map<WeaponId, HTMLCanvasElement>();
export function weaponSprite(weapon: WeaponId): HTMLCanvasElement {
  let image = cache.get(weapon);
  if (!image) {
    image = document.createElement('canvas');
    image.width = ART_W * DENSITY; image.height = ART_H * DENSITY;
    const c = image.getContext('2d')!;
    c.scale(DENSITY, DENSITY);
    c.translate(ART_X + 8, ART_Y);
    // Contorno oscuro: el arma se despega del piso sin importar el mapa.
    c.shadowColor = 'rgba(8, 10, 12, .9)'; c.shadowBlur = 1.2 * DENSITY;
    c.lineJoin = 'round'; c.lineCap = 'round';
    art[weapon](c);
    cache.set(weapon, image);
  }
  return image;
}

/** Tamaño del arma en la pared, por unidad de dibujo. */
const HELD = 1.45;

export function heldWeapon(c: CanvasRenderingContext2D, w: WeaponId,
  x: number, y: number, ax: number, ay: number, recoil: number, flash = 0): void {
  const image = weaponSprite(w);
  c.save(); c.translate(x, y);
  // Espejar al apuntar a la izquierda mantiene la empuñadura hacia abajo.
  const s = ax < 0 ? -1 : 1;
  c.transform(ax, ay, -ay * s, ax * s, 0, 0);
  c.drawImage(image, (6 - recoil) - (ART_X + 8) * HELD, -ART_Y * HELD, ART_W * HELD, ART_H * HELD);
  if (flash > 0 && (w === 'pistol' || w === 'uzi' || w === 'shotgun' || w === 'rocket' || w === 'railgun')) {
    const mx = 6 - recoil + MUZZLE[w] * HELD;
    const my = (w === 'railgun' ? -2.3 : w === 'rocket' ? -1.6 : -2.2) * HELD;
    const big = w === 'shotgun' || w === 'rocket' ? 1.5 : w === 'railgun' ? 1.2 : 1;
    const len = (7 + 9 * flash) * big;
    c.globalAlpha = Math.min(1, flash * 1.4);
    c.fillStyle = w === 'railgun' ? '#bff6ff' : '#ffd36b';
    c.beginPath();
    c.moveTo(mx, my - 1.2); c.lineTo(mx + len * 0.45, my - 4.2 * big); c.lineTo(mx + len * 0.6, my - 1.4);
    c.lineTo(mx + len, my); c.lineTo(mx + len * 0.6, my + 1.4); c.lineTo(mx + len * 0.45, my + 4.2 * big);
    c.lineTo(mx, my + 1.2); c.closePath(); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(mx + len * 0.22, my, len * 0.24, 1.6 * big, 0, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
  }
  c.restore();
}

/** Una trazadora: halo de color que se afina hacia atrás y un núcleo casi blanco adelante. */
function tracer(c: CanvasRenderingContext2D, b: Projectile, tail: number, width: number, glow: string, core: string): void {
  const tx = b.x - b.vx * tail, ty = b.y - b.vy * tail;
  const sp = Math.hypot(b.vx, b.vy) || 1;
  const nx = -b.vy / sp * width * 0.5, ny = b.vx / sp * width * 0.5;
  c.globalAlpha = 0.5;
  c.fillStyle = glow;
  c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x + nx * 1.9, b.y + ny * 1.9); c.lineTo(b.x - nx * 1.9, b.y - ny * 1.9); c.closePath(); c.fill();
  c.globalAlpha = 1;
  const hx = b.x - b.vx * tail * 0.45, hy = b.y - b.vy * tail * 0.45;
  c.fillStyle = core;
  c.beginPath(); c.moveTo(hx, hy); c.lineTo(b.x + nx, b.y + ny); c.lineTo(b.x + b.vx / sp * width, b.y + b.vy / sp * width);
  c.lineTo(b.x - nx, b.y - ny); c.closePath(); c.fill();
}

export function drawProjectile(c: CanvasRenderingContext2D, b: Projectile): void {
  if (b.skin === 'grenade') {
    const h = Math.max(0, Math.sin(Math.PI * b.life / .72)) * 17;
    c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(b.x, b.y, 6, 3, 0, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(b.x, b.y - 4 - h); c.rotate(b.life * 14);
    c.fillStyle = OLIVE; c.beginPath(); c.ellipse(0, 0, 4.6, 5.4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#98a56c'; c.beginPath(); c.ellipse(-1.2, -1.6, 1.8, 2.2, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = STEEL_HI; c.fillRect(-1.6, -7.4, 3.2, 2.6);
    c.restore();
    return;
  }
  if (b.skin === 'demon') {
    const sp = Math.hypot(b.vx, b.vy) || 1;
    c.globalAlpha = 0.35; c.fillStyle = '#ff7a2e';
    c.beginPath(); c.arc(b.x, b.y, b.r * 2, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1; c.fillStyle = b.color;
    c.beginPath(); c.moveTo(b.x - b.vx / sp * b.r * 3.2, b.y - b.vy / sp * b.r * 3.2);
    c.arc(b.x, b.y, b.r, Math.atan2(b.vy, b.vx) + Math.PI * 0.5, Math.atan2(b.vy, b.vx) - Math.PI * 0.5);
    c.closePath(); c.fill();
    c.fillStyle = '#ffe39a'; c.beginPath(); c.arc(b.x, b.y, b.r * 0.5, 0, Math.PI * 2); c.fill();
    return;
  }
  if (b.skin === 'rocket') {
    const sp = Math.hypot(b.vx, b.vy) || 1;
    const ux = b.vx / sp, uy = b.vy / sp;
    const flick = 0.75 + 0.25 * Math.sin(b.life * 90);
    c.save(); c.translate(b.x, b.y); c.transform(ux, uy, -uy, ux, 0, 0);
    c.globalAlpha = 0.45; c.fillStyle = '#ff9a3c';
    c.beginPath(); c.moveTo(-7, -4); c.lineTo(-30 * flick, 0); c.lineTo(-7, 4); c.closePath(); c.fill();
    c.globalAlpha = 1; c.fillStyle = '#fff1b8';
    c.beginPath(); c.moveTo(-7, -2); c.lineTo(-18 * flick, 0); c.lineTo(-7, 2); c.closePath(); c.fill();
    c.fillStyle = OLIVE_LO; c.beginPath(); c.moveTo(-8, -5); c.lineTo(-3, -2.6); c.lineTo(-3, 2.6); c.lineTo(-8, 5); c.closePath(); c.fill();
    c.fillStyle = '#c9cfc0'; c.fillRect(-6, -2.6, 11, 5.2);
    c.fillStyle = '#eef1e4'; c.fillRect(-6, -2.6, 11, 1.6);
    c.fillStyle = RED; c.beginPath(); c.moveTo(5, -2.6); c.lineTo(11, 0); c.lineTo(5, 2.6); c.closePath(); c.fill();
    c.restore();
    return;
  }
  if (b.skin === 'railgun') {
    tracer(c, b, .07, 9, '#38e8ff', '#eaffff');
    return;
  }
  if (b.skin === 'shotgun') { tracer(c, b, .022, 3.4, b.color, '#fff6cf'); return; }
  if (b.skin === 'uzi') { tracer(c, b, .03, 3, b.color, '#fff6cf'); return; }
  tracer(c, b, .04, 4.2, b.color, '#fffbe6');
}
