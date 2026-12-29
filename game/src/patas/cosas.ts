import type { Atlas, Pincel } from '../lienzo/atlas.ts';
import type { Trozo } from '../lienzo/lienzo.ts';
import { TAU, brillo, caja, disco, ovalo, poli, trazo } from '../lienzo/formas.ts';
import { CARAS } from '../mando/persona.ts';
import { dibujarCabeza } from '../mando/cara.ts';
import { puestos } from '../lienzo/vecino.ts';
import { CLASES, type Cosa, type Mole } from './cuartos.ts';

/**
 * Todo lo que hay en el edificio, dibujado una sola vez. Hay un código para leerlo de lejos: lo que se patea es chico y
 * sin borde, lo que hace tropezar tiene borde oscuro y lo que se puede pisar tiene una tabla clara arriba.
 */
export type Pinta = (c: Pincel) => void;
export const NOCHE = '#1b2450';
/** Solo el centro de un dibujo, de costado a costado: estirado, el borde no se aclara. */
const recorta = (q: Trozo): Trozo => { const m = (q.u1 - q.u0) / 4; return { ...q, u0: q.u0 + m, u1: q.u1 - m }; };
const borde = (c: Pincel, ancho = 3): void => { c.lineWidth = ancho; c.strokeStyle = NOCHE; c.lineJoin = 'round'; c.stroke(); };
const bloque = (c: Pincel, x: number, y: number, w: number, h: number, r: number, color: string, ancho = 3): void => { caja(c, x, y, w, h, r, color); borde(c, ancho); };
const raya = (c: Pincel, x: number, y: number, w: number, h: number, color: string): void => { c.fillStyle = color; c.fillRect(x, y, w, h); };

/** Cada cosa suelta, centrada. Las que tienen varios colores vienen repetidas. */
export const SUELTAS: Record<Cosa, Pinta[]> = {
  libro: ['#e8413c', '#2f7de1', '#2fa56a', '#f0a020'].map((k) => (c) => { caja(c, -14, -6.5, 28, 13, 2, k); raya(c, -10, -3.6, 24, 7.2, '#fff8e8'); raya(c, -10, -0.6, 24, 1.2, '#e2d6bd'); }),
  plato: [(c) => { ovalo(c, 0, -1, 14, 4.6, '#ffffff'); ovalo(c, 0, -2, 9, 2.4, '#bfe0f5'); caja(c, -6, 2, 12, 3, 1, '#d6e3ee'); }],
  pelota: [['#ff4d5e', '#ffffff'], ['#2f7de1', '#ffd23f'], ['#2fc58a', '#ffffff'], ['#ff8a2a', '#1b2450']].map(([a, b]) => (c) => { disco(c, 0, 0, 12, a); c.save(); c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.clip(); raya(c, -12, -3.4, 24, 6.8, b); c.restore(); disco(c, -4.5, -6, 2.4, 'rgba(255,255,255,.75)'); }),
  almohadon: [['#ffd23f', '#f0a020'], ['#7c5cff', '#5a3fd6'], ['#ff6f91', '#d94a70']].map(([a, b]) => (c) => { c.fillStyle = a; c.beginPath(); c.moveTo(-18, -12); c.quadraticCurveTo(0, -8, 18, -12); c.quadraticCurveTo(14, 0, 18, 12); c.quadraticCurveTo(0, 8, -18, 12); c.quadraticCurveTo(-14, 0, -18, -12); c.fill(); disco(c, 0, 0, 2.6, b); trazo(c, [-9, -4, -3, -1], 1.6, b); trazo(c, [9, -4, 3, -1], 1.6, b); }),
  ojota: ['#ff4d5e', '#2fc5c0', '#ffd23f'].map((k) => (c) => { ovalo(c, 0, 3, 14, 4.4, k); trazo(c, [-5, 1, 2, -4.5, 8, 1.5], 2.6, '#ffffff'); }),
  patito: [(c) => { ovalo(c, -1, 5, 12, 7.6, '#ffd23f'); disco(c, 5, -5, 7, '#ffd23f'); poli(c, [11, -6, 14, -3.5, 10.5, -2], '#ff7a2f'); disco(c, 7, -6.5, 1.4, NOCHE); ovalo(c, -4, 4, 5.5, 3.2, '#f0b41f', -0.3); }],
  taza: ['#ff6f91', '#2f7de1'].map((k) => (c) => { c.strokeStyle = k; c.lineWidth = 3; c.beginPath(); c.arc(7, 0, 4.4, -1.4, 1.4); c.stroke(); caja(c, -10, -9, 17, 19, 4, k); raya(c, -10, -3, 17, 4, '#ffffff'); }),
  jabon: [(c) => { caja(c, -13, -7, 26, 14, 6, '#ff9ec7'); ovalo(c, 0, -0.5, 8, 3.4, '#ffc4dd'); disco(c, 9, -7, 3, 'rgba(255,255,255,.9)'); disco(c, 4, -8, 2, 'rgba(255,255,255,.9)'); }],
  oso: [(c) => { for (const s of [-1, 1]) { disco(c, s * 8, -14, 4.6, '#b5703a'); ovalo(c, s * 11, 2, 4.4, 6, '#b5703a', s * 0.5); ovalo(c, s * 7, 14, 6, 4, '#a2602e'); } ovalo(c, 0, 5, 10.5, 11, '#b5703a'); disco(c, 0, -8, 10, '#c07d45'); ovalo(c, 0, -5, 5, 3.8, '#f3d9b4'); disco(c, 0, -6.6, 1.7, NOCHE); disco(c, -4, -10, 1.4, NOCHE); disco(c, 4, -10, 1.4, NOCHE); ovalo(c, 0, 6, 6, 7, '#f3d9b4'); }],
  rollo: [(c) => { disco(c, 0, 0, 11, '#ffffff'); disco(c, 0, 0, 8, '#e6edf5'); disco(c, 0, 0, 5.6, '#ffffff'); disco(c, 0, 0, 3.4, '#b78a5a'); }],
  disco: ['#ff4d5e', '#ffd23f', '#38d6ff'].map((k) => (c) => { disco(c, 0, 0, 15, '#191432'); for (const r of [12.4, 9.6]) { c.strokeStyle = '#4a3f7a'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } disco(c, 0, 0, 5.8, k); disco(c, 0, 0, 1.4, '#ffffff'); }),
  balde: ['#2f7de1', '#ff8a2a'].map((k) => (c) => { c.strokeStyle = '#d6e3ee'; c.lineWidth = 2; c.beginPath(); c.arc(0, -8, 10, Math.PI, 0); c.stroke(); poli(c, [-13, -9, 13, -9, 9, 14, -9, 14], k); caja(c, -14, -11, 28, 5, 2, '#ffffff'); }),
  silla: [(c) => { for (const [a, k] of [[11, NOCHE], [6, '#ffb13d']] as const) { trazo(c, [-15, -25, -15, 25], a, k); trazo(c, [-15, 4, 15, 4, 15, 25], a, k); trazo(c, [-15, -18, -12, -18], a, k); } bloque(c, -19, -28, 9, 24, 4, '#ff6b4a', 2.4); bloque(c, -19, 0, 38, 8, 4, '#ff6b4a', 2.4); }],
  planta: [(c) => { for (const [a, k] of [[11, NOCHE], [6.5, '#23a05e']] as const) for (const [x, y] of [[-15, -20], [-7, -27], [7, -26], [15, -17]]) { c.strokeStyle = k; c.lineWidth = a; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 6); c.quadraticCurveTo(x * 0.2, -14, x, y); c.stroke(); } c.beginPath(); c.moveTo(-16, 5); c.lineTo(16, 5); c.lineTo(12, 29); c.lineTo(-12, 29); c.closePath(); c.fillStyle = '#e85d3a'; c.fill(); borde(c); bloque(c, -18, 1, 36, 8, 3, '#ff7a55', 2.4); }],
  pecera: [(c) => { disco(c, 0, 1, 20.5, '#e3f7ff'); borde(c); c.save(); c.beginPath(); c.arc(0, 1, 18.5, 0, TAU); c.clip(); raya(c, -22, -7, 44, 30, '#5cc3f2'); raya(c, -22, 14, 44, 10, '#ffd98a'); c.restore(); ovalo(c, -2, 4, 7.5, 4.8, '#ff7a2f'); poli(c, [5, 4, 11, -1, 11, 9], '#ff7a2f'); disco(c, -5, 3, 1.3, NOCHE); trazo(c, [8, 14, 8, 6], 2, '#23a05e'); caja(c, -13, -22, 26, 6, 3, '#ffffff'); borde(c, 2.4); }],
  tele: [(c) => { trazo(c, [0, -14, -10, -23], 3, NOCHE); trazo(c, [0, -14, 10, -23], 3, NOCHE); bloque(c, -30, -15, 60, 36, 6, '#ff8a2a'); caja(c, -24, -10, 38, 26, 5, '#bff3e6'); poli(c, [-24, 12, -10, -2, -2, 6, 4, 1, 14, 12, 14, 14, -24, 14], '#2fc58a'); disco(c, 22, -5, 3, NOCHE); disco(c, 22, 5, 3, NOCHE); trazo(c, [-18, 21, -20, 23], 4, NOCHE); trazo(c, [18, 21, 20, 23], 4, NOCHE); }],
  olla: [(c) => { trazo(c, [-22, -3, 22, -3], 7, NOCHE); bloque(c, -18, -8, 36, 25, 6, '#e8413c'); raya(c, -14, -3, 5, 15, 'rgba(255,255,255,.35)'); bloque(c, -20, -12, 40, 7, 3, '#ff6b5c', 2.4); disco(c, 0, -14.5, 3.6, NOCHE); }],
  lavarropas: [(c) => { bloque(c, -26, -29, 52, 58, 5, '#ffffff'); raya(c, -24.5, -27.5, 49, 11, '#d6e3ee'); disco(c, 17, -22, 3.4, '#2f7de1'); raya(c, -20, -24, 16, 4, NOCHE); disco(c, 0, 6, 17, NOCHE); disco(c, 0, 6, 13.5, '#8fd8f7'); c.save(); c.beginPath(); c.arc(0, 6, 13.5, 0, TAU); c.clip(); ovalo(c, -4, 14, 11, 7, '#ff6f91', 0.4); ovalo(c, 8, 12, 7, 6, '#ffd23f'); c.restore(); }],
  caja: [(c) => { bloque(c, -22, -19, 44, 38, 3, '#d99a55'); raya(c, -5, -18, 10, 36, '#f0c37f'); trazo(c, [9, 10, 9, 3], 2.4, NOCHE); trazo(c, [6, 5, 9, 2, 12, 5], 2.4, NOCHE); trazo(c, [16, 10, 16, 3], 2.4, NOCHE); }],
  parlante: [(c) => { bloque(c, -20, -30, 40, 60, 5, '#3a2f6b'); for (const [y, r] of [[-15, 9], [11, 14]]) { disco(c, 0, y, r, '#ff4db8'); disco(c, 0, y, r * 0.68, '#1c1540'); disco(c, 0, y, r * 0.26, '#ff9ee0'); } }],
  valija: [(c) => { trazo(c, [-7, -14, -7, -19, 7, -19, 7, -14], 3.6, NOCHE); bloque(c, -22, -14, 44, 33, 6, '#2fa5a0'); raya(c, -14, -12.5, 5, 30, '#ffd98a'); raya(c, 9, -12.5, 5, 30, '#ffd98a'); disco(c, 0, 3, 5.5, '#ff6b4a'); }],
  ventilador: [(c) => { trazo(c, [0, 0, 0, 26], 6, NOCHE); bloque(c, -14, 23, 28, 6, 3, '#5a6fd6', 2.4); disco(c, 0, -10, 20, NOCHE); disco(c, 0, -10, 17, '#e3f7ff'); for (let i = 0; i < 3; i++) ovalo(c, Math.cos(i * TAU / 3 + 0.5) * 8, -10 + Math.sin(i * TAU / 3 + 0.5) * 8, 8.4, 5, '#5a8cff', i * TAU / 3 + 0.5); disco(c, 0, -10, 3.6, '#ff4d5e'); }],
  compu: [(c) => { bloque(c, -24, -21, 48, 32, 5, '#f3ead6'); caja(c, -19, -17, 38, 23, 3, '#244a7a'); for (const [x, y, w] of [[-15, -13, 18], [-15, -8, 26], [-15, -3, 12]]) raya(c, x, y, w, 2.4, '#7ff0b8'); trazo(c, [0, 12, 0, 17], 9, NOCHE); bloque(c, -16, 15, 32, 6, 2, '#d8cbb0', 2.4); }],
  mochila: [(c) => { trazo(c, [-6, -17, -5, -21, 5, -21, 6, -17], 3.4, NOCHE); bloque(c, -17, -18, 34, 39, 10, '#ff4d8d'); bloque(c, -11, 1, 22, 15, 4, '#ffd23f', 2.4); trazo(c, [-10, -7, 10, -7], 2.4, NOCHE); }],
  sofa: [(c) => { bloque(c, -64, -24, 128, 36, 10, '#3f6fe8'); bloque(c, -76, -10, 24, 32, 9, '#5583f5'); bloque(c, 52, -10, 24, 32, 9, '#5583f5'); bloque(c, -53, -4, 53, 20, 6, '#6f98ff', 2.4); bloque(c, 0, -4, 53, 20, 6, '#6f98ff', 2.4); raya(c, -62, -24, 124, 4, '#dfe9ff'); for (const x of [-60, 60]) raya(c, x - 4, 20, 8, 6, NOCHE); }],
  mesa: [(c) => { for (const x of [-46, 46]) trazo(c, [x, -14, x * 1.14, 24], 8, NOCHE); for (const x of [-46, 46]) trazo(c, [x, -14, x * 1.14, 23], 3.4, '#d98a4a'); bloque(c, -62, -25, 124, 13, 4, '#ffd98a'); raya(c, -59, -24, 118, 4, '#fff3d6'); }],
  escritorio: [(c) => { bloque(c, -58, -14, 34, 40, 3, '#b86b3a'); for (const y of [-7, 5, 17]) trazo(c, [-46, y, -36, y], 3, '#ffd98a'); trazo(c, [54, -14, 54, 26], 8, NOCHE); bloque(c, -64, -26, 128, 13, 3, '#e8955a'); raya(c, -61, -25, 122, 4, '#ffe3c4'); }],
  banadera: [(c) => { for (const x of [-48, 48]) trazo(c, [x, 14, x, 22], 6, '#ffb52e'); c.beginPath(); c.moveTo(-70, -20); c.lineTo(70, -20); c.quadraticCurveTo(66, 18, 40, 18); c.lineTo(-40, 18); c.quadraticCurveTo(-66, 18, -70, -20); c.fillStyle = '#ffffff'; c.fill(); borde(c); bloque(c, -73, -24, 146, 9, 4, '#ffffff'); raya(c, -50, -8, 60, 5, '#d6e8f5'); }],
  colchon: [(c) => { bloque(c, -75, -17, 150, 34, 12, '#ffffff'); c.save(); c.beginPath(); c.rect(-73, -15, 146, 30); c.clip(); for (let x = -70; x < 80; x += 16) raya(c, x, -6, 7, 23, '#9cc4ff'); c.restore(); raya(c, -64, -15.5, 128, 5, '#eaf2ff'); }],
  tablon: [(c) => { bloque(c, -75, -13, 150, 13, 2, '#f0c37f'); raya(c, -72, -12, 144, 3.4, '#ffe9c4'); trazo(c, [-50, -6, -20, -6], 1.6, '#c98f4a'); trazo(c, [10, -5, 48, -5], 1.6, '#c98f4a'); for (const x of [-48, 48]) bloque(c, x - 14, 0, 28, 13, 1, '#e8674a', 2.4); }],
};

/** Lo atornillado: se dibuja de 240 de alto (el andamio, de 44) y se estira hasta lo que mida. Los de arriba cuelgan con la punta para abajo. */
export const ALTO_MOLE = 240;
export const MOLES: Record<Mole, Pinta> = {
  biblioteca: (c) => { bloque(c, 2, 2, 70, 236, 3, '#a4532d', 4); for (let i = 0; i < 5; i++) { const y = 10 + i * 46; raya(c, 9, y, 56, 38, '#6b2f1c'); let x = 11; for (let k = 0; x < 58; k++) { const w = 6 + ((i * 3 + k * 5) % 4) * 1.6, h = 24 + ((i * 7 + k * 3) % 5) * 2.6; raya(c, x, y + 38 - h, w, h, ['#ffd23f', '#ff5d73', '#3fc6b4', '#fff4dc', '#5a8cff', '#ff8a2a'][(i * 2 + k) % 6]); x += w + 1.4; } } },
  heladera: (c) => { bloque(c, 2, 2, 74, 236, 9, '#ff6b5c', 4); trazo(c, [4, 84, 74, 84], 4, NOCHE); trazo(c, [14, 46, 14, 72], 5, '#ffffff'); trazo(c, [14, 98, 14, 140], 5, '#ffffff'); caja(c, 38, 26, 22, 26, 2, '#ffd23f'); raya(c, 42, 32, 14, 2.4, '#b5803a'); raya(c, 42, 38, 10, 2.4, '#b5803a'); disco(c, 49, 26, 3, '#2f7de1'); caja(c, 34, 116, 28, 20, 2, '#ffffff'); poli(c, [38, 132, 46, 120, 52, 128, 55, 124, 59, 132], '#2fc58a'); },
  placard: (c) => { bloque(c, 2, 2, 88, 236, 4, '#7c5cff', 4); for (const x of [8, 48]) { caja(c, x, 12, 36, 104, 3, '#9a80ff'); caja(c, x, 126, 36, 102, 3, '#9a80ff'); } trazo(c, [46, 6, 46, 234], 3, NOCHE); disco(c, 38, 122, 4, '#ffd23f'); disco(c, 54, 122, 4, '#ffd23f'); },
  columna: (c) => { bloque(c, 4, 2, 44, 236, 2, '#c9ced9', 4); for (let y = 24; y < 230; y += 34) { raya(c, 6, y, 40, 3, '#aab2c2'); raya(c, y % 68 < 34 ? 20 : 32, y - 30, 3, 30, '#aab2c2'); } raya(c, 6, 198, 40, 9, '#ffcf2e'); raya(c, 6, 216, 40, 9, '#ffcf2e'); },
  lampara: (c) => { raya(c, 39, 0, 8, 16, NOCHE); c.beginPath(); c.moveTo(14, 14); c.lineTo(72, 14); c.quadraticCurveTo(90, 120, 66, 236); c.lineTo(20, 236); c.quadraticCurveTo(-4, 120, 14, 14); c.fillStyle = '#fff3c4'; c.fill(); borde(c, 4); c.save(); c.clip(); for (let y = 34; y < 236; y += 24) raya(c, 0, y, 86, 3.4, '#f0cf7a'); raya(c, 12, 20, 14, 210, 'rgba(255,255,255,.55)'); c.restore(); raya(c, 20, 232, 46, 7, NOCHE); },
  campana: (c) => { bloque(c, 14, -6, 82, 184, 2, '#b8c6d8', 4); raya(c, 24, 0, 12, 174, '#dbe5f0'); for (const y of [50, 110]) raya(c, 16, y, 78, 4, '#8fa1ba'); poli(c, [14, 176, 96, 176, 107, 236, 3, 236], '#dbe5f0'); borde(c, 4); disco(c, 42, 212, 5, '#ff4d5e'); disco(c, 58, 212, 5, '#ffd23f'); disco(c, 74, 212, 5, '#2fc58a'); },
  termo: (c) => { trazo(c, [18, 0, 18, 14], 6, NOCHE); trazo(c, [46, 0, 46, 14], 6, NOCHE); bloque(c, 2, 10, 60, 226, 22, '#ffffff', 4); raya(c, 12, 34, 9, 170, '#d6e8f5'); disco(c, 34, 180, 11, NOCHE); disco(c, 34, 180, 8, '#ffffff'); trazo(c, [34, 180, 39, 175], 2.4, '#ff4d5e'); caja(c, 26, 60, 22, 30, 3, '#5cc3f2'); poli(c, [37, 66, 43, 78, 37, 85, 31, 78], '#ffffff'); },
  andamio: (c) => { trazo(c, [10, 18, 34, 40], 5, NOCHE); trazo(c, [34, 18, 10, 40], 5, NOCHE); trazo(c, [76, 18, 100, 40], 5, NOCHE); trazo(c, [100, 18, 76, 40], 5, NOCHE); bloque(c, 1, 2, 108, 17, 2, '#ffcf2e', 3); raya(c, 5, 4, 100, 5, '#fff0b0'); },
  dispenser: (c) => { bloque(c, 6, 2, 38, 92, 12, '#8fd8f7', 4); raya(c, 13, 20, 6, 60, 'rgba(255,255,255,.7)'); bloque(c, 2, 90, 46, 148, 4, '#ffffff', 4); raya(c, 10, 104, 30, 30, '#d6e3ee'); caja(c, 13, 108, 9, 12, 2, '#5a8cff'); caja(c, 28, 108, 9, 12, 2, '#ff4d5e'); },
};

export interface Lamina {
  sueltas: Record<Cosa, Trozo[]>; moles: Record<Mole, Trozo>; mesada: Trozo; elastica: Trozo;
  cabeza: Trozo[]; susto: Trozo[]; feliz: Trozo[]; puesto: Trozo[][]; torso: Trozo; pierna: Trozo; manga: Trozo; mano: Trozo; pantufla: Trozo; burbuja: Trozo; casco: Trozo; escoba: Trozo; estrella: Trozo;
  empanada: Trozo; mate: Trozo; polvo: Trozo; chispa: Trozo; halo: Trozo; franja: Trozo; papel: Trozo; gota: Trozo; aro: Trozo; onda: Trozo;
  patron: Record<'rayas' | 'azulejo' | 'lunares' | 'estrellas' | 'rombos' | 'ladrillo' | 'grilla' | 'liso', Trozo>;
  titulo: Trozo[]; ventana: Trozo; ventanal: Trozo; cuadro: Trozo[]; reloj: Trozo; espejo: Trozo; estante: Trozo; poster: Trozo; ropa: Trozo; bola: Trozo; cartel: Record<'ojo' | 'fin', Trozo>;
  zocalo: Trozo; roto: Trozo; cinta: Trozo; nube: Trozo; ciudad: Trozo; parra: Trozo; parrilla: Trozo; tender: Trozo; tanque: Trozo; buzones: Trozo; puerta: Trozo; grua: Trozo; flecha: Trozo; sol: Trozo;
}

const rotulo = (c: Pincel, texto: string, px: number, color: string, x = 0, y = 0): void => { c.font = `800 ${px}px Archivo, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(texto, x, y); };

export function lamina(a: Atlas): Lamina {
  const s = a.suma.bind(a);
  const sueltas = {} as Record<Cosa, Trozo[]>, moles = {} as Record<Mole, Trozo>;
  // De mayor a menor: la lámina se llena por filas y así no se desperdicia.
  const anchos: Record<Mole, number> = { biblioteca: 74, heladera: 78, placard: 92, columna: 52, lampara: 86, campana: 110, termo: 64, andamio: 110, dispenser: 50 };
  for (const k of Object.keys(MOLES) as Mole[]) moles[k] = s(anchos[k], k === 'andamio' ? 44 : ALTO_MOLE, MOLES[k], 0, 0, 1.25);
  const ciudad = s(640, 170, (c) => { let x = 0; for (let i = 0; x < 640; i++) { const w = 34 + ((i * 37) % 40), h = 50 + ((i * 53) % 110); raya(c, x, 170 - h, w + 1, h, '#ffffff'); c.save(); c.globalCompositeOperation = 'destination-out'; for (let y = 178 - h; y < 160; y += 16) for (let q = 7; q < w - 8; q += 13) if ((i + y + q) % 3) raya(c, x + q, y, 6, 8, 'rgba(0,0,0,.45)'); c.restore(); if (i % 3 === 0) { raya(c, x + w / 2 - 9, 170 - h - 12, 18, 12, '#ffffff'); } x += w; } }, 0, 0, 1);
  const parra = s(320, 74, (c) => { raya(c, 0, 0, 320, 9, '#8a4a26'); for (let x = 12; x < 320; x += 38) raya(c, x, 0, 8, 24, '#a4602f'); for (let i = 0; i < 44; i++) ovalo(c, (i * 73) % 320, 12 + ((i * 29) % 26), 15, 11, ['#2fa556', '#48c06a', '#238a48'][i % 3], (i * 1.3) % 3); for (const x of [40, 118, 200, 282]) for (let k = 0; k < 9; k++) disco(c, x + ((k * 7) % 15) - 7, 36 + k * 3, 4.6, k % 2 ? '#7c3fae' : '#9a5cd0'); }, 0, 0, 1.25);
  const patron = (dibuja: Pinta): Trozo => s(134, 134, (c) => { c.save(); c.beginPath(); c.rect(0, 0, 134, 134); c.clip(); dibuja(c); c.restore(); }, 0, 0, 1);
  const cada = (n: number, f: (x: number, y: number, i: number) => void) => { const p = 134 / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) f((x + 0.5) * p, (y + 0.5) * p, x + y); };
  const patrones: Lamina['patron'] = {
    rayas: patron((c) => { for (let i = 0; i < 2; i++) raya(c, i * 67, -1, 33.5, 136, '#ffffff'); }),
    azulejo: patron((c) => { for (let i = 0; i <= 4; i++) { raya(c, i * 33.5 - 1.2, -1, 2.4, 136, '#ffffff'); raya(c, -1, i * 33.5 - 1.2, 136, 2.4, '#ffffff'); } }),
    lunares: patron((c) => cada(2, (x, y) => { disco(c, x - 16, y - 16, 9, '#ffffff'); disco(c, x + 17, y + 17, 9, '#ffffff'); })),
    estrellas: patron((c) => cada(2, (x, y, i) => { const p: number[] = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 5 : 12, an = (k / 10) * TAU - Math.PI / 2; p.push(x + (i % 2 ? 9 : -9) + Math.cos(an) * r, y + Math.sin(an) * r); } poli(c, p, '#ffffff'); })),
    rombos: patron((c) => cada(2, (x, y) => poli(c, [x, y - 30, x + 17, y, x, y + 30, x - 17, y], '#ffffff'))),
    ladrillo: patron((c) => { for (let y = 0; y < 6; y++) { raya(c, -1, y * 22.33 - 1.2, 136, 2.4, '#ffffff'); for (let x = 0; x < 3; x++) raya(c, x * 44.7 + (y % 2 ? 22 : 0) - 1.2, y * 22.33, 2.4, 22.33, '#ffffff'); } }),
    grilla: patron((c) => { for (let i = 0; i < 5; i++) raya(c, i * 26.8 + 13, -1, 1.8, 136, '#ffffff'); raya(c, -1, 66, 136, 1.8, '#ffffff'); }),
    liso: patron(() => undefined),
  };
  for (const k of Object.keys(SUELTAS) as Cosa[]) { const { w, h } = CLASES[k]; sueltas[k] = SUELTAS[k].map((f) => s(w + 8, h + 8, f)); }
  const cabeza = (l: 'lado' | 'frente', g?: 'susto' | 'feliz') => CARAS.map((_, i) => s(40, 43, (c) => { c.scale(0.74, 0.74); dibujarCabeza(c, i, l, g); }, 0.5, 0.6));
  return {
    sueltas, moles, ciudad, parra, patron: patrones,
    mesada: s(180, 56, (c) => { bloque(c, 3, 8, 174, 48, 2, '#ff9a5c', 4); for (const x of [10, 66, 122]) { caja(c, x, 18, 48, 32, 2, '#ffb884'); trazo(c, [x + 18, 25, x + 30, 25], 3, NOCHE); } bloque(c, 1, 2, 178, 11, 3, '#ffffff', 3); }, 0, 0),
    elastica: s(132, 40, (c) => { for (const x of [16, 116]) trazo(c, [x, 14, x > 60 ? x + 8 : x - 8, 38], 7, NOCHE); bloque(c, 3, 6, 126, 13, 6, '#ff3f7f', 4); raya(c, 14, 8, 104, 5, '#ffd23f'); for (let x = 22; x < 116; x += 14) trazo(c, [x, 20, x + 7, 27, x + 14, 20], 2.4, NOCHE); }, 0, 0),
    cabeza: cabeza('lado'), susto: cabeza('frente', 'susto'), feliz: cabeza('frente', 'feliz'), puesto: puestos(s, 0.74),
    torso: s(28, 30, (c) => { caja(c, -10.5, -12, 21, 24, 8, '#ffffff'); borde(c, 2.6); for (const x of [-5, 1, 7]) raya(c, x - 1, -10, 2.2, 20, '#c4c4c4'); }),
    pierna: s(16, 24, (c) => { trazo(c, [0, 0, 0, 15], 12, NOCHE); trazo(c, [0, 0, 0, 15], 7.6, '#ffffff'); raya(c, -0.9, 0, 1.8, 16, '#c4c4c4'); }, 0.5, 0.25),
    manga: s(14, 22, (c) => { trazo(c, [0, 0, 0, 11], 10.4, NOCHE); trazo(c, [0, 0, 0, 11], 6, '#ffffff'); }, 0.5, 0.25),
    mano: s(10, 10, (c) => { disco(c, 0, 0, 4, '#ffffff'); }),
    pantufla: s(22, 13, (c) => { caja(c, -7, -4, 17, 9, 4.4, '#ff8fc0'); borde(c, 2.2); disco(c, 5, -1.6, 2.6, '#ffffff'); }, 0.42, 0.5),
    burbuja: s(92, 92, (c) => { const g = c.createRadialGradient(0, 0, 14, 0, 0, 42); g.addColorStop(0, 'rgba(190,235,255,.10)'); g.addColorStop(0.8, 'rgba(170,225,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,.75)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 42, 0, TAU); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke(); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 32, 3.5, 4.4); c.stroke(); }),
    casco: s(36, 22, (c) => { c.beginPath(); c.arc(0, 6, 14, Math.PI, 0); c.closePath(); c.fillStyle = '#ffcf2e'; c.fill(); borde(c, 2.6); caja(c, -17, 4, 34, 5, 2, '#ffcf2e'); borde(c, 2.4); raya(c, -3, -7, 6, 11, '#fff0b0'); }, 0.5, 0.7),
    escoba: s(24, 96, (c) => { trazo(c, [0, 6, 0, 84], 7, NOCHE); trazo(c, [0, 6, 0, 84], 3.6, '#e8a45a'); poli(c, [-7, -2, 7, -2, 11, 20, -11, 20], '#ffd23f'); borde(c, 2.4); caja(c, -8, -4, 16, 7, 2, '#ff4d5e'); }, 0.5, 0.1),
    estrella: s(22, 22, (c) => { const p: number[] = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 4.4 : 10, an = (k / 10) * TAU - Math.PI / 2; p.push(Math.cos(an) * r, Math.sin(an) * r); } poli(c, p, '#ffffff'); }),
    empanada: s(38, 28, (c) => { c.beginPath(); c.moveTo(-16, 7); c.quadraticCurveTo(-15, -12, 0, -12); c.quadraticCurveTo(15, -12, 16, 7); c.quadraticCurveTo(0, 13, -16, 7); c.fillStyle = '#f5b451'; c.fill(); borde(c, 2.4); for (let i = 0; i < 7; i++) { const u = i / 6, x = -14 + u * 28, y = 6 + Math.sin(u * Math.PI) * 3; trazo(c, [x, y, x + 1.4, y - 5], 2.2, '#c97a24'); } ovalo(c, -3, -5, 6, 3, '#ffd98a', -0.2); }),
    mate: s(40, 50, (c) => { trazo(c, [4, -2, 13, -21], 7, NOCHE); trazo(c, [4, -2, 13, -21], 3.4, '#dfe6ee'); c.beginPath(); c.moveTo(-10, -7); c.quadraticCurveTo(-19, 6, -10, 17); c.quadraticCurveTo(0, 23, 10, 17); c.quadraticCurveTo(19, 6, 10, -7); c.closePath(); c.fillStyle = '#a4532d'; c.fill(); borde(c, 3); ovalo(c, 0, -7, 11, 4.4, '#5fb04a'); c.lineWidth = 2.6; c.strokeStyle = '#dfe6ee'; c.stroke(); }, 0.5, 0.55),
    polvo: s(30, 30, (c) => { for (let i = 0; i < 6; i++) disco(c, Math.cos(i * 1.05) * 6.4, Math.sin(i * 1.05) * 6.4, 7 - (i % 3), '#ffffff'); }, 0.5, 0.5, 1.25),
    chispa: s(20, 20, (c) => brillo(c, 10, 0.2), 0.5, 0.5, 1.25), halo: s(128, 128, (c) => brillo(c, 64), 0.5, 0.5, 0.75),
    // La sombra de los rincones, ya difuminada: oscura en el borde de arriba y nada en el de abajo. Se estira de punta a punta.
    franja: recorta(s(12, 40, (c) => { const g = c.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-1, -1, 14, 42); }, 0, 0)),
    papel: s(10, 8, (c) => raya(c, -4, -3, 8, 6, '#ffffff')), gota: s(10, 14, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(6, 2, 0, 5); c.quadraticCurveTo(-6, 2, 0, -6); c.fill(); }),
    aro: s(120, 120, (c) => { c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 54, 0, TAU); c.stroke(); }, 0.5, 0.5, 1),
    onda: s(80, 14, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, 14); for (let x = 0; x <= 80; x += 4) c.lineTo(x, 6 + Math.sin((x / 80) * TAU) * 4); c.lineTo(80, 14); c.fill(); }, 0, 1),
    titulo: ['PATAS PARA', 'ARRIBA'].map((texto, i) => s(i ? 520 : 700, 150, (c) => { let px = 100; c.font = `800 ${px}px Archivo, sans-serif`; px = Math.floor((px * (i ? 500 : 680)) / c.measureText(texto).width); px = Math.min(px, 138); rotulo(c, texto, px, NOCHE, 6, 9); rotulo(c, texto, px, i ? '#ffd23f' : '#ffffff', 0, 3); }, 0.5, 0.5, 1.25)),
    ventana: s(132, 156, (c) => { caja(c, -62, -74, 124, 142, 6, '#ffffff'); raya(c, -52, -64, 104, 122, '#8fd8ff'); poli(c, [-52, 6, -24, -26, 0, 0, 22, -20, 52, 12, 52, 58, -52, 58], '#b7e8ff'); disco(c, 28, -40, 11, '#fff3b0'); raya(c, -4, -66, 8, 126, '#ffffff'); raya(c, -54, -6, 108, 8, '#ffffff'); caja(c, -68, 62, 136, 13, 4, '#ffffff'); }, 0.5, 0.5, 1.25),
    ventanal: s(230, 170, (c) => { caja(c, -112, -82, 224, 164, 6, '#ffffff'); raya(c, -102, -72, 204, 144, '#7cc8ff'); let x = -102; for (let i = 0; x < 100; i++) { const w = Math.min(102 - x, 22 + ((i * 31) % 22)), h = 34 + ((i * 47) % 66); raya(c, x, 72 - h, w, h, i % 2 ? '#a9dcff' : '#c4e8ff'); x += w; } for (const q of [-36, 32]) raya(c, q, -74, 7, 148, '#ffffff'); }, 0.5, 0.5, 1),
    cuadro: [
      s(92, 72, (c) => { caja(c, -44, -34, 88, 68, 3, '#ffffff'); raya(c, -36, -26, 72, 52, '#ffe3a0'); poli(c, [-36, 26, -14, -8, 4, 14, 16, 0, 36, 26], '#ff8a5c'); disco(c, 18, -12, 7, '#ff4d5e'); }, 0.5, 0.5, 1.25),
      s(64, 80, (c) => { caja(c, -30, -38, 60, 76, 3, '#ffffff'); raya(c, -23, -31, 46, 62, '#a6e3da'); ovalo(c, 0, 26, 18, 15, '#5a6fd6'); disco(c, 0, 0, 13, '#ffd9b8'); c.fillStyle = '#6b3a24'; c.beginPath(); c.arc(0, -3, 13.4, Math.PI, 0); c.fill(); }, 0.5, 0.5, 1.25),
      s(70, 70, (c) => { caja(c, -33, -33, 66, 66, 3, '#ffffff'); raya(c, -26, -26, 52, 52, '#2a2f5c'); disco(c, -6, 4, 14, '#ffd23f'); disco(c, 8, -8, 9, '#ff4db8'); raya(c, 2, 6, 20, 14, '#38d6ff'); }, 0.5, 0.5, 1.25),
    ],
    reloj: s(58, 58, (c) => { disco(c, 0, 0, 27, '#ffffff'); disco(c, 0, 0, 22, '#fff8e8'); for (let i = 0; i < 12; i++) disco(c, Math.cos((i * TAU) / 12) * 18, Math.sin((i * TAU) / 12) * 18, i % 3 ? 1 : 2, NOCHE); trazo(c, [0, 0, 0, -13], 3, NOCHE); trazo(c, [0, 0, 9, 4], 3, '#ff4d5e'); }, 0.5, 0.5, 1.25),
    espejo: s(86, 116, (c) => { ovalo(c, 0, 0, 41, 56, '#ffffff'); ovalo(c, 0, 0, 33, 48, '#d3f1ff'); trazo(c, [-14, 10, 10, -20], 5, '#ffffff'); trazo(c, [-4, 18, 12, -2], 3, '#ffffff'); }, 0.5, 0.5, 1),
    estante: s(120, 60, (c) => { caja(c, -58, 20, 116, 9, 2, '#ffffff'); for (const [x, w, h, k] of [[-50, 12, 34, '#ffd98a'], [-36, 10, 28, '#ff9a8a'], [-24, 14, 38, '#a6e3da'], [18, 22, 20, '#ffd1e3']] as const) caja(c, x, 20 - h, w, h, 3, k); }, 0.5, 0.5, 1.25),
    poster: s(86, 112, (c) => { raya(c, -41, -54, 82, 108, '#ffffff'); raya(c, -36, -49, 72, 98, '#ff4d5e'); disco(c, 0, -8, 25, '#ffd23f'); poli(c, [-9, -24, -9, 8, 20, -8], '#2a2f5c'); rotulo(c, 'ROCK', 21, '#ffffff', 0, 34); }, 0.5, 0.5, 1.25),
    ropa: s(150, 74, (c) => { trazo(c, [-74, -32, 0, -26, 74, -32], 2.4, '#ffffff'); poli(c, [-58, -29, -28, -28, -26, -18, -32, -17, -32, 14, -54, 14, -54, -17, -60, -18], '#ff8fa0'); raya(c, -14, -27, 13, 40, '#8fc4ff'); raya(c, 3, -27, 13, 40, '#8fc4ff'); raya(c, -14, -27, 30, 10, '#8fc4ff'); raya(c, 32, -28, 26, 30, '#ffe08a'); }, 0.5, 0.5, 1.25),
    bola: s(76, 100, (c) => { raya(c, -2, -50, 4, 24, '#ffffff'); c.save(); c.beginPath(); c.arc(0, 8, 34, 0, TAU); c.clip(); raya(c, -36, -30, 72, 80, '#aeb9ff'); for (let y = -3; y < 5; y++) for (let x = -5; x < 6; x++) raya(c, x * 9 + (y % 2) * 1.5, 8 + y * 9, 7.6, 7.6, ['#ffffff', '#d7dcff', '#8f9cf5', '#ffd1f3'][(x * 3 + y * 5 + 40) % 4]); c.restore(); }, 0.5, 0.42, 1.25),
    cartel: {
      ojo: s(196, 74, (c) => { bloque(c, -94, -33, 188, 66, 8, '#ffcf2e', 4); rotulo(c, '¡NO TOQUES!', 25, NOCHE, 0, -7); rotulo(c, 'acá no hay techo', 15, NOCHE, 0, 17); }, 0.5, 0.5, 1.5),
      fin: s(330, 74, (c) => { for (let i = 0; i < 22; i++) for (let k = 0; k < 5; k++) raya(c, -165 + i * 15, -37 + k * 15, 15, 15, (i + k) % 2 ? NOCHE : '#ffffff'); caja(c, -112, -29, 224, 58, 8, '#ff4d5e'); rotulo(c, 'LLEGADA', 40, '#ffffff', 0, 2); }, 0.5, 0.5, 1.25),
    },
    zocalo: s(64, 12, (c) => { raya(c, 0, 0, 64, 12, '#ffffff'); raya(c, 0, 8, 64, 4, '#d5dcec'); }, 0, 0, 1),
    roto: s(22, 58, (c) => { poli(c, [0, 0, 16, 0, 10, 10, 19, 20, 8, 30, 16, 42, 6, 52, 12, 58, 0, 58], '#ffffff'); }, 0, 0),
    cinta: s(96, 10, (c) => { c.save(); c.beginPath(); c.rect(0, 0, 96, 10); c.clip(); raya(c, 0, 0, 96, 10, '#ffcf2e'); for (let x = -8; x < 100; x += 16) poli(c, [x, 10, x + 8, 10, x + 14, 0, x + 6, 0], NOCHE); c.restore(); }, 0, 0),
    nube: s(150, 56, (c) => { ovalo(c, 0, 12, 70, 14, '#ffffff'); disco(c, -26, 2, 19, '#ffffff'); disco(c, 6, -6, 22, '#ffffff'); disco(c, 34, 4, 15, '#ffffff'); }, 0.5, 0.5, 1),
    parrilla: s(190, 180, (c) => { bloque(c, -88, -20, 176, 108, 4, '#e8674a', 4); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) raya(c, -84 + x * 35 + (y % 2) * 16, -14 + y * 20, 2, 18, '#c44a30'); for (let y = 1; y < 5; y++) raya(c, -86, -16 + y * 20, 172, 2, '#c44a30'); caja(c, -56, 18, 112, 66, 6, '#3a1f2a'); for (let i = 0; i < 7; i++) disco(c, -42 + i * 14, 74 - (i % 2) * 5, 8, i % 2 ? '#ff7a2f' : '#ffcf2e'); bloque(c, -92, -30, 184, 13, 3, '#dfe6ee', 4); for (let x = -80; x < 88; x += 12) trazo(c, [x, -31, x, -38], 2, NOCHE); for (const [x, k] of [[-56, '#a4442a'], [-10, '#c9602f'], [38, '#a4442a']] as const) { ovalo(c, x, -42, 21, 8, k); trazo(c, [x - 10, -45, x + 8, -45], 2, '#ffd98a'); } }, 0.5, 0.49, 1.25),
    tender: s(230, 120, (c) => { for (const x of [-108, 108]) trazo(c, [x, 58, x, -52], 7, '#ffffff'); trazo(c, [-108, -46, 0, -36, 108, -46], 3, '#ffffff'); raya(c, -84, -42, 46, 58, '#ff8fa0'); raya(c, -26, -38, 40, 44, '#ffd23f'); raya(c, 26, -39, 58, 66, '#5cc3f2'); for (const y of [-22, -4, 14]) raya(c, 26, y, 58, 7, '#ffffff'); }, 0.5, 0.5, 1),
    tanque: s(130, 170, (c) => { for (const x of [-42, 42]) trazo(c, [x, 20, x, 82], 9, '#5a6fd6'); trazo(c, [-42, 78, 42, 26], 5, '#5a6fd6'); caja(c, -56, -66, 112, 92, 14, '#ffffff'); raya(c, -56, -40, 112, 8, '#d3e3f5'); raya(c, -56, -8, 112, 8, '#d3e3f5'); caja(c, -30, -80, 60, 17, 6, '#ffffff'); }, 0.5, 0.5, 1),
    buzones: s(120, 84, (c) => { for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { caja(c, -58 + x * 30, -40 + y * 28, 27, 25, 3, '#ffffff'); raya(c, -52 + x * 30, -33 + y * 28, 15, 3, '#c9a24a'); } }, 0.5, 0.5, 1),
    puerta: s(104, 196, (c) => { caja(c, -50, -96, 100, 192, 4, '#ffffff'); raya(c, -42, -88, 84, 184, '#d9833f'); for (const [x, y] of [[-32, -78], [4, -78], [-32, 2], [4, 2]]) caja(c, x, y, 28, 66, 3, '#c26e2e'); disco(c, 33, 0, 5, '#ffd98a'); caja(c, -14, -90, 28, 9, 2, '#ffd98a'); }, 0.5, 0.5, 1),
    grua: s(300, 210, (c) => { trazo(c, [-60, 100, -60, -70], 14, '#ffcf2e'); for (let y = -60; y < 100; y += 26) trazo(c, [-66, y, -54, y + 26], 3, '#d9a010'); trazo(c, [-140, -70, 140, -70], 10, '#ffcf2e'); trazo(c, [-60, -100, 120, -72], 3, '#d9a010'); trazo(c, [-60, -100, -130, -72], 3, '#d9a010'); trazo(c, [-60, -72, -60, -100], 8, '#ffcf2e'); caja(c, -142, -66, 34, 26, 3, '#8f98ab'); trazo(c, [98, -66, 98, 20], 2.4, NOCHE); caja(c, 74, 20, 48, 20, 2, '#e8674a'); }, 0.5, 0.5, 1),
    flecha: s(44, 60, (c) => { poli(c, [0, -28, 20, -4, 8, -4, 8, 28, -8, 28, -8, -4, -20, -4], '#ffffff'); }, 0.5, 0.5, 1),
    sol: s(140, 140, (c) => { disco(c, 0, 0, 46, '#fff3b0'); for (let i = 0; i < 12; i++) trazo(c, [Math.cos((i * TAU) / 12) * 54, Math.sin((i * TAU) / 12) * 54, Math.cos((i * TAU) / 12) * 66, Math.sin((i * TAU) / 12) * 66], 6, '#fff3b0'); }, 0.5, 0.5, 1),
  };
}
