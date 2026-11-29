import { CHARACTERS, type WeaponId } from './protocol';
import { heldWeapon } from './armory';

type Pen = CanvasRenderingContext2D;

function shade(c: Pen, x: number, y: number, w: number, h: number, lift: number, paint: string): void {
  c.fillStyle = paint; c.fillRect(x, y, w, h);
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + lift, y - lift); c.lineTo(x + w + lift, y - lift);
  c.lineTo(x + w, y); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,224,.28)'; c.fill();
  c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w + lift, y - lift); c.lineTo(x + w + lift, y + h - lift);
  c.lineTo(x + w, y + h); c.closePath(); c.fillStyle = paint; c.fill(); c.fillStyle = 'rgba(12,15,18,.42)'; c.fill();
}

/** Un brazo: hombro redondo, bíceps que abulta y antebrazo hasta la mano. */
function arm(c: Pen, sx: number, sy: number, hx: number, hy: number, thick: number, skin: string, dark: string): void {
  // El codo cae un poco: el brazo no es un palo recto.
  const ex = (sx + hx) * 0.5, ey = (sy + hy) * 0.5 + 3;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#14181b'; c.lineWidth = thick + 2.4;
  c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(hx, hy); c.stroke();
  c.strokeStyle = skin; c.lineWidth = thick;
  c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
  c.lineWidth = thick * 0.78;
  c.beginPath(); c.moveTo(ex, ey); c.lineTo(hx, hy); c.stroke();
  c.fillStyle = skin;
  c.beginPath(); c.arc((sx + ex) * 0.5, (sy + ey) * 0.5 - 0.6, thick * 0.66, 0, Math.PI * 2); c.fill();
  c.fillStyle = dark;
  c.beginPath(); c.arc((sx + ex) * 0.5 + 0.6, (sy + ey) * 0.5 + thick * 0.34, thick * 0.3, 0, Math.PI); c.fill();
}

export interface FighterPose {
  look: number;
  color: string;
  aimX: number;
  aimY: number;
  bob: number;
  /** Paso de 0 a 1 para alternar las botas. */
  stride: number;
  weapon: WeaponId;
  recoil: number;
  flash: number;
  hit: boolean;
  dash: boolean;
}

export function drawFighter(c: Pen, x: number, y: number, f: FighterPose): void {
  const who = CHARACTERS[f.look] || CHARACTERS[0];
  const skin = f.dash ? '#fff5d9' : who.skin;
  const half = 11 + who.build * 4;
  const top = y - 5 - f.bob;
  const armW = 4.2 + who.build * 2;
  const gx = x + f.aimX * 15, gy = y + 4 - f.bob + f.aimY * 8;
  const front = f.aimX >= 0 ? 1 : -1;
  const backSx = x - front * (half - 1), frontSx = x + front * (half - 1);

  // Botas: una adelante y otra atrás según el paso.
  const step = Math.sin(f.stride * Math.PI * 2) * 2.4;
  c.fillStyle = '#23292e';
  c.fillRect(x - 10, y + 9 + step, 8, 6); c.fillRect(x + 2, y + 9 - step, 8, 6);
  c.fillStyle = '#3d464d';
  c.fillRect(x - 10, y + 9 + step, 8, 2); c.fillRect(x + 2, y + 9 - step, 8, 2);

  // El brazo de atrás va por debajo del torso.
  if (f.aimY <= 0.35) arm(c, backSx, top + 4, gx + f.aimX * 11, gy + f.aimY * 11, armW, skin, who.skinLo);

  // Torso en cuña: hombros anchos, cintura angosta.
  c.fillStyle = f.hit ? '#ffffff' : f.color;
  c.strokeStyle = '#14181b'; c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x - half, top); c.lineTo(x + half, top); c.lineTo(x + half - 3, top + 9);
  c.lineTo(x + 9, top + 16); c.lineTo(x - 9, top + 16); c.lineTo(x - half + 3, top + 9);
  c.closePath(); c.fill(); c.stroke();
  // Chaleco con placas y cinturón.
  c.fillStyle = '#263039';
  c.beginPath(); c.moveTo(x - half + 4, top + 1); c.lineTo(x + half - 4, top + 1); c.lineTo(x + 7, top + 12); c.lineTo(x - 7, top + 12); c.closePath(); c.fill();
  c.fillStyle = '#3a4650'; c.fillRect(x - 6, top + 2, 5, 4); c.fillRect(x + 1, top + 2, 5, 4);
  c.fillStyle = '#b7a881'; c.fillRect(x - 6, top + 8, 5, 3); c.fillRect(x + 1, top + 8, 5, 3);
  c.fillStyle = '#14181b'; c.fillRect(x - 9, top + 13, 18, 2);
  c.fillStyle = '#d0aa55'; c.fillRect(x - 2, top + 13, 4, 2);
  // Hombros.
  c.fillStyle = skin;
  c.beginPath(); c.arc(x - half + 1, top + 3, armW * 0.72, 0, Math.PI * 2); c.arc(x + half - 1, top + 3, armW * 0.72, 0, Math.PI * 2); c.fill();

  // Cabeza.
  const hx = x - 13, hy = y - 24 - f.bob;
  shade(c, hx, hy, 26, 19, 6, skin);
  c.fillStyle = who.skinLo; c.fillRect(hx, hy + 15, 26, 4);
  // Pelo.
  c.fillStyle = who.hair;
  if (who.style === 'corto') {
    c.fillRect(hx, hy - 1, 26, 5); c.beginPath(); c.moveTo(hx, hy - 1); c.lineTo(hx + 6, hy - 7); c.lineTo(hx + 32, hy - 7); c.lineTo(hx + 26, hy - 1); c.closePath(); c.fill();
  } else if (who.style === 'afro') {
    c.beginPath(); c.arc(hx + 6, hy - 3, 7, 0, Math.PI * 2); c.arc(hx + 16, hy - 6, 8, 0, Math.PI * 2); c.arc(hx + 26, hy - 4, 7, 0, Math.PI * 2);
    c.arc(hx + 1, hy + 4, 4, 0, Math.PI * 2); c.arc(hx + 30, hy + 2, 4, 0, Math.PI * 2); c.fill();
  } else if (who.style === 'cresta') {
    c.beginPath(); c.moveTo(hx + 9, hy); c.lineTo(hx + 12, hy - 12); c.lineTo(hx + 16, hy - 6); c.lineTo(hx + 19, hy - 13); c.lineTo(hx + 23, hy - 6);
    c.lineTo(hx + 25, hy - 11); c.lineTo(hx + 23, hy); c.closePath(); c.fill();
  } else if (who.style === 'largo') {
    c.fillRect(hx - 2, hy - 2, 30, 6); c.fillRect(hx - 3, hy, 5, 22); c.fillRect(hx + 24, hy, 5, 22);
    c.beginPath(); c.moveTo(hx - 2, hy - 2); c.lineTo(hx + 5, hy - 8); c.lineTo(hx + 33, hy - 8); c.lineTo(hx + 28, hy - 2); c.closePath(); c.fill();
  } else if (who.style === 'gorra') {
    c.fillRect(hx - 1, hy - 3, 28, 7);
    c.beginPath(); c.moveTo(hx - 1, hy - 3); c.lineTo(hx + 5, hy - 9); c.lineTo(hx + 32, hy - 9); c.lineTo(hx + 27, hy - 3); c.closePath(); c.fill();
    c.fillRect(front > 0 ? hx + 20 : hx - 8, hy + 2, 14, 3);
  }
  // Vincha del color del jugador: es lo que lo distingue entre seis.
  c.fillStyle = f.color; c.fillRect(hx, hy + 3, 26, 4);
  // Barba.
  if (who.beard) {
    c.fillStyle = who.hair; c.fillRect(hx + 3, hy + 14, 20, 5); c.fillRect(hx + 1, hy + 10, 4, 7); c.fillRect(hx + 21, hy + 10, 4, 7);
  }
  // Ojos: blanco y pupila, mirando a donde apunta.
  const ex = f.aimX * 3.4, ey = f.aimY * 1.6;
  c.fillStyle = '#f6f2e6';
  c.fillRect(x + ex - 7, hy + 9 + ey, 5, 4); c.fillRect(x + ex + 2, hy + 9 + ey, 5, 4);
  c.fillStyle = '#14181b';
  c.fillRect(x + ex - 5.4 + f.aimX * 1.2, hy + 10 + ey, 2.4, 3); c.fillRect(x + ex + 3.6 + f.aimX * 1.2, hy + 10 + ey, 2.4, 3);
  // Cejas duras.
  c.fillStyle = who.style === 'pelado' ? who.skinLo : who.hair;
  c.fillRect(x + ex - 8, hy + 7 + ey, 6, 1.6); c.fillRect(x + ex + 2, hy + 7 + ey, 6, 1.6);

  if (f.aimY > 0.35) arm(c, backSx, top + 4, gx + f.aimX * 11, gy + f.aimY * 11, armW, skin, who.skinLo);
  heldWeapon(c, f.weapon, x + f.aimX * 4, y + 4 - f.bob + f.aimY * 2, f.aimX, f.aimY, f.recoil, f.flash);
  // El brazo de adelante agarra la empuñadura, por encima del arma.
  arm(c, frontSx, top + 4, gx, gy + 1, armW, skin, who.skinLo);
  c.fillStyle = skin; c.beginPath(); c.arc(gx, gy + 1, armW * 0.5, 0, Math.PI * 2); c.fill();
}
