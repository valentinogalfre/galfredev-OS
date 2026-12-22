import { Atlas, type Hoja, type Letras, type Pincel } from '../lienzo/atlas.ts';
import type { Blanco, Lienzo, Trozo } from '../lienzo/lienzo.ts';
import { TAU, brillo, caja, css, disco, mezcla, ovalo, poli, trazo } from '../lienzo/formas.ts';
import { piezas, vecino, type Piezas } from '../lienzo/vecino.ts';
import { cara, color, type Persona } from '../mando/persona.ts';
import { ARRANQUE, CUIDAR, PONER, REFLECTORES, type Bicho, type Corte, type Cosa, type Sombra, type Vecino } from './sim.ts';
import { cx, cy } from './pisos.ts';
import { rayo, type Foco } from './luz.ts';

type Pinta = (c: Pincel) => void;
const COLOR_OJOS: Record<Bicho, number> = { sombra: 0xff4a4a, polilla: 0xffffff, ladrona: 0x5cffb0, ropero: 0x6ab8ff, jefe: 0xff3a5c };
const OJOS_JEFE = [[-22, -40, 1.9], [24, -42, 1.7], [0, -62, 1.2], [-44, -20, 0.9], [46, -18, 1], [2, -20, 1.3]] as const;

/** El cuerpo de una sombra: casi negro, con un filo violeta para que se recorte sobre los pisos claros. */
const tinieblas = (c: Pincel, dibuja: () => void): void => {
  dibuja();
  c.fillStyle = '#150a26';
  c.fill();
  c.strokeStyle = '#6f3bb0';
  c.lineWidth = 2;
  c.lineJoin = 'round';
  c.stroke();
};

export const FIGURAS: Record<'sombra' | 'ropero' | 'ladrona' | 'jefe', (k: number) => Pinta> = {
  sombra: (k) => (c) => tinieblas(c, () => {
    c.beginPath();
    c.moveTo(-9, -36);
    c.quadraticCurveTo(0, -48, 9, -36);
    c.quadraticCurveTo(13, -28, 12, -22);
    // Los brazos, largos y en alto.
    c.quadraticCurveTo(20, -30 - k * 2, 22, -40 + k * 3);
    c.quadraticCurveTo(25, -24, 14, -13);
    c.lineTo(14, 0);
    for (let i = 0; i < 4; i++) { const x = 14 - i * 7; c.quadraticCurveTo(x - 1.5, 9 + ((i + k) % 3) * 3, x - 3.5, 1); c.quadraticCurveTo(x - 5, -3, x - 7, 1); }
    c.lineTo(-14, -13);
    c.quadraticCurveTo(-25, -24, -22, -40 - k * 3);
    c.quadraticCurveTo(-20, -30 + k * 2, -12, -22);
    c.quadraticCurveTo(-13, -28, -9, -36);
    c.closePath();
  }),
  ropero: (k) => (c) => {
    tinieblas(c, () => {
      c.beginPath();
      c.moveTo(-26, -52);
      c.lineTo(-12, -58 - k);
      c.lineTo(12, -58 + k);
      c.lineTo(26, -52);
      c.lineTo(34, -30);
      c.lineTo(30, -10 + k * 2);
      c.lineTo(24, -20);
      c.lineTo(25, 4);
      c.lineTo(10, 2);
      c.lineTo(6, 8);
      c.lineTo(-6, 8);
      c.lineTo(-10, 2);
      c.lineTo(-25, 4);
      c.lineTo(-24, -20);
      c.lineTo(-30, -10 - k * 2);
      c.lineTo(-34, -30);
      c.closePath();
    });
    trazo(c, [0, -34, 0, 0], 2, '#6f3bb0');
    disco(c, -5, -15, 2, '#a66bff');
    disco(c, 5, -15, 2, '#a66bff');
  },
  ladrona: (k) => (c) => {
    // De frente, con la bolsa al hombro y la remera a rayas. Primero el filo de todo y después el relleno, así queda una sola mancha.
    const p = (k - 1) * 3;
    for (const [suma, tinta] of [[4, '#6f3bb0'], [0, '#150a26']] as const) {
      trazo(c, [-5, -8, -6, 3 - p], 8 + suma, tinta);
      trazo(c, [6, -8, 7, 3 + p], 8 + suma, tinta);
      disco(c, 18, -20, 13 + suma / 2, tinta);
      trazo(c, [18, -32, 21, -40], 7 + suma, tinta);
      trazo(c, [0, -12, 0, -19], 21 + suma, tinta);
      trazo(c, [8, -20, 16, -33], 6 + suma, tinta);
      trazo(c, [-9, -19, -15, -8], 6 + suma, tinta);
      disco(c, 0, -33, 11.5 + suma / 2, tinta);
      // La gorra.
      ovalo(c, -1, -43, 13 + suma / 2, 5 + suma / 2, tinta, -0.12);
    }
    c.lineCap = 'butt';
    for (const y of [-18, -12, -6]) { c.fillStyle = '#a66bff'; c.fillRect(-9.5, y, 19, 2.6); }
    trazo(c, [15, -31, 22, -34], 2.4, '#a66bff');
  },
  jefe: (k) => (c) => tinieblas(c, () => {
    c.beginPath();
    const n = 30;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU - Math.PI / 2, abajo = Math.sin(a) > 0.1;
      const r = (abajo ? 66 : 58) + (i % 2 ? 15 : -3) * (abajo ? 1.2 : 0.65) + Math.sin(i * 1.7 + k * 2.1) * 5;
      const x = Math.cos(a) * r * 1.08, y = Math.sin(a) * r * 0.86 - 22;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.closePath();
  }),
};
/** Dos ojos cortados en diagonal hacia el medio: eso es lo que los hace malos. */
const mirada = (k: number, tinta: string): Pinta => (c) => {
  for (const l of [-1, 1]) {
    c.save();
    c.beginPath();
    c.moveTo(0, k ? -1 : 1.5);
    c.lineTo(l * 13, k ? -9 : -5);
    c.lineTo(l * 13, 8);
    c.lineTo(0, 8);
    c.clip();
    ovalo(c, l * 6, 0, 4.6, 6, tinta, l * -0.3);
    c.restore();
  }
};
const con = (c: Pincel, x: number, y: number, k: number, que: Pinta): void => { c.save(); c.translate(x, y); c.scale(k, k); que(c); c.restore(); };
/** La sombra con sus ojos puestos, para los carteles. */
export const retrato = (tipo: keyof typeof FIGURAS): Pinta => (c) => {
  FIGURAS[tipo](1)(c);
  const tinta = css(COLOR_OJOS[tipo]);
  if (tipo === 'jefe') for (const [x, y, k] of OJOS_JEFE) con(c, x, y, k, mirada(1, tinta));
  else if (tipo === 'ropero') { con(c, 0, -44, 1.5, mirada(0, tinta)); con(c, 0, -31, 0.9, mirada(0, tinta)); } else con(c, 0, tipo === 'ladrona' ? -34 : -35, tipo === 'ladrona' ? 0.9 : 1.05, mirada(0, tinta));
};
export const polilla = (abre: boolean): Pinta => (c) => {
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s * (abre ? 1 : 0.45), 1);
    ovalo(c, 9, -4, 10, 8, '#d9cbf2', -0.45);
    ovalo(c, 7, 6, 7, 5.5, '#a994d6', 0.4);
    disco(c, 11, -5, 3.2, '#5a3f8f');
    disco(c, 11, -5, 1.4, '#ffd35c');
    c.restore();
  }
  ovalo(c, 0, 0, 2.8, 8, '#4a3576');
  trazo(c, [-1, -7, -5, -13], 1.4, '#4a3576');
  trazo(c, [1, -7, 5, -13], 1.4, '#4a3576');
};
export const fusible: Pinta = (c) => {
  caja(c, -6, -13, 12, 26, 4, '#fff4dc');
  caja(c, -7, -15, 14, 8, 3, '#ffb52e');
  caja(c, -7, 7, 14, 8, 3, '#ffb52e');
  poli(c, [2, -6, -4, 1, -0.5, 1, -2, 7, 4, -1, 0.5, -1], '#e8413c');
};
export const COSAS: Record<Cosa, Pinta> = {
  pila: (c) => { caja(c, -7, -12, 14, 25, 3, '#2fc56a'); caja(c, -3, -15, 6, 4, 1, '#d8dde6'); c.fillStyle = '#1c1a26'; c.fillRect(-7, 3, 14, 10); poli(c, [2, -8, -4, 0, -0.5, 0, -2, 6, 4, -2, 0.5, -2], '#ffffff'); },
  bengala: (c) => { c.save(); c.rotate(0.5); caja(c, -4, -10, 8, 25, 3, '#e8413c'); caja(c, -4, 5, 8, 4, 1, '#fff4dc'); disco(c, 0, -13, 5.5, '#ffb52e'); disco(c, 0, -14, 2.6, '#ffffff'); c.restore(); },
  te: (c) => { ovalo(c, 0, 10, 14, 4, '#ffffff'); caja(c, -10, -5, 20, 15, 6, '#ff7bac'); ovalo(c, 0, -5, 10, 3.6, '#c97b3d'); trazo(c, [10, -1, 15, 2, 10, 6], 3, '#ff7bac'); trazo(c, [-3, -10, -5, -15], 2, '#ffffff'); trazo(c, [3, -10, 5, -15], 2, '#ffffff'); },
  reflector: (c) => { trazo(c, [0, 2, -9, 15], 3, '#7c7889'); trazo(c, [0, 2, 9, 15], 3, '#7c7889'); caja(c, -12, -14, 24, 17, 4, '#ffb52e'); caja(c, -8, -11, 16, 11, 2, '#fffbe6'); },
};
const gatoSentado: Pinta = (c) => { ovalo(c, 0, 0, 8, 9, '#23202e'); disco(c, 0, -11, 7, '#23202e'); poli(c, [-7, -13, -5, -21, -1, -16], '#23202e'); poli(c, [7, -13, 5, -21, 1, -16], '#23202e'); ovalo(c, 0, 1, 3.6, 5, '#ffffff'); trazo(c, [7, 7, 14, 4, 13, -4], 3.4, '#23202e'); };
const gatoAnda = (k: number): Pinta => (c) => { for (const [x, s] of [[-8, 1], [-4, -1], [5, 1], [9, -1]]) trazo(c, [x, 0, x + s * k * 3, 8], 3.2, '#23202e'); ovalo(c, 0, -2, 12, 6, '#23202e'); disco(c, 12, -9, 6, '#23202e'); poli(c, [8, -11, 8, -18, 12, -14], '#23202e'); poli(c, [16, -11, 17, -18, 12.5, -14], '#23202e'); trazo(c, [-11, -4, -17, -10, -15, -17], 3.2, '#23202e'); };

export interface Lamina extends Piezas {
  halo: Trozo; haz: Trozo; chispa: Trozo; humo: Trozo; aro: Trozo[]; sombra: Trozo[]; ropero: Trozo[]; ladrona: Trozo[]; jefe: Trozo[]; polilla: Trozo[]; ojos: Trozo[]; ojosCerrados: Trozo; ojosGato: Trozo;
  fusible: Trozo; cosas: Record<Cosa, Trozo>; gato: Trozo[]; linterna: Trozo; lampara: Trozo; pantalla: Trozo; tablero: Trozo; luzVerde: Trozo; perilla: Trozo; corazon: Trozo; reflector: Trozo; rueda: Trozo; caja: Trozo;
}

export function lamina(atlas: Atlas): Lamina {
  const s = atlas.suma.bind(atlas), tres = (f: (k: number) => Pinta, w: number, h: number, ay: number, d?: number) => [0, 1, 2].map((k) => s(w, h, f(k), 0.5, ay, d));
  return {
    ...piezas(atlas),
    halo: s(128, 128, (c) => brillo(c, 64), 0.5, 0.5, 1),
    // El haz de la linterna: a lo largo se apaga, y a lo ancho tiene el centro más fuerte y los bordes suaves.
    haz: s(64, 64, (c) => {
      for (let y = 0; y < 64; y++) {
        const v = Math.abs((y + 0.5) / 32 - 1), borde = Math.min(1, (1 - v) * 3.2) * (0.72 + 0.28 * (1 - v) * (1 - v));
        const g = c.createLinearGradient(0, 0, 64, 0);
        for (let i = 0; i <= 8; i++) { const u = i / 8, k = borde * Math.pow(1 - u, 0.75) * (u < 0.06 ? 0.85 : 1); g.addColorStop(u, `rgba(255,255,255,${k.toFixed(3)})`); }
        c.fillStyle = g;
        c.fillRect(0, y, 64, 1);
      }
    }, 0, 0, 1),
    chispa: s(20, 20, (c) => { brillo(c, 10, 0.2); }, 0.5, 0.5, 1.5),
    humo: s(40, 40, (c) => { for (let i = 0; i < 6; i++) disco(c, Math.cos(i * 1.05) * 9, Math.sin(i * 1.05) * 9, 9 - (i % 3), '#ffffff'); }, 0.5, 0.5, 1),
    // La ronda del suelo: tantos gajos como sustos le quedan.
    aro: [1, 2, 3].map((n) => s(46, 26, (c) => { c.scale(1, 0.55); c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = '#ffffff'; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(0, 0, 19, Math.PI / 2 - 0.86 + (i - 1) * (TAU / 3), Math.PI / 2 + 0.86 + (i - 1) * (TAU / 3)); c.stroke(); } })),
    sombra: tres(FIGURAS.sombra, 54, 66, 0.79), ropero: tres(FIGURAS.ropero, 72, 74, 0.85), ladrona: tres(FIGURAS.ladrona, 62, 62, 0.86), jefe: tres(FIGURAS.jefe, 190, 168, 0.62, 1.5),
    polilla: [s(44, 34, polilla(true), 0.5, 0.55), s(44, 34, polilla(false), 0.5, 0.55)],
    ojos: [0, 1].map((k) => s(26, 16, mirada(k, '#ffffff'))),
    ojosCerrados: s(26, 14, (c) => { for (const x of [-6, 6]) trazo(c, x < 0 ? [x - 4, -3, x + 3, 0, x - 4, 3] : [x + 4, -3, x - 3, 0, x + 4, 3], 2.4, '#ffffff'); }),
    ojosGato: s(20, 12, (c) => { for (const x of [-4, 4]) { ovalo(c, x, 0, 3, 3.6, '#ffffff'); ovalo(c, x, 0, 0.9, 3, '#2b2b00'); } }),
    fusible: s(20, 34, fusible), cosas: { pila: s(20, 34, COSAS.pila), bengala: s(32, 40, COSAS.bengala), te: s(36, 36, COSAS.te), reflector: s(30, 36, COSAS.reflector) },
    gato: [s(34, 36, gatoSentado, 0.5, 0.7), s(44, 34, gatoAnda(1), 0.5, 0.65), s(44, 34, gatoAnda(-1), 0.5, 0.65)],
    linterna: s(24, 12, (c) => { caja(c, -8, -3, 12, 6, 2, '#30323f'); poli(c, [3, -3, 9, -5, 9, 5, 3, 3], '#ffb52e'); caja(c, 8, -5, 2.4, 10, 1, '#fffbe6'); }, 0.4, 0.5),
    lampara: s(20, 58, (c) => { ovalo(c, 0, 22, 9, 4, '#33303f'); trazo(c, [0, 20, 0, -14], 3, '#7c7889'); }, 0.5, 0.88),
    pantalla: s(30, 24, (c) => poli(c, [-7, -10, 7, -10, 13, 9, -13, 9], '#ffffff')),
    tablero: s(54, 60, (c) => { caja(c, -24, -27, 48, 54, 5, '#8d99ab'); caja(c, -20, -23, 40, 46, 3, '#39465c'); poli(c, [3, -20, -4, -10, 0, -10, -3, -2, 5, -13, 1, -13], '#ffb52e'); }),
    caja: s(9, 15, (c) => caja(c, -3.5, -6.5, 7, 13, 2, '#ffffff')),
    luzVerde: s(12, 12, (c) => disco(c, 0, 0, 4, '#ffffff')),
    perilla: s(16, 28, (c) => { trazo(c, [0, -12, 0, 6], 2.4, '#fff4dc'); caja(c, -6, 5, 12, 6, 3, '#e8413c'); }, 0.5, 0.1),
    corazon: s(22, 20, (c) => { c.fillStyle = '#ff5c8d'; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-16, -3, -8, -13, 0, -5); c.bezierCurveTo(8, -13, 16, -3, 0, 8); c.fill(); }),
    reflector: s(40, 48, (c) => { trazo(c, [-9, 18, 0, -4, 9, 18], 4, '#4b5068'); caja(c, -16, -20, 32, 22, 5, '#ffb52e'); caja(c, -11, -16, 22, 14, 3, '#fffbe6'); }, 0.5, 0.8),
    rueda: s(56, 56, (c) => { c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.stroke(); }),
  };
}

export interface Chispa { x: number; y: number; vx: number; vy: number; queda: number; dura: number; tam: number; color: number; tipo: 'chispa' | 'humo' | 'papel' | 'corazon'; giro: number }
const CONFETI = [0xff5d73, 0xffd23f, 0x4ea8ff, 0x3bceac, 0xffffff, 0xa066ff];

export class Escena {
  readonly lz: Lienzo;
  readonly l: Lamina;
  readonly letras: Letras;
  readonly luz: Blanco;
  private readonly suave: Blanco;
  /** Cuánto se ve en lo oscuro: la "luz de luna". */
  luna = 0.05;
  /** 0 a oscuras, 1 con toda la luz. */
  dia = 0;
  chispas: Chispa[] = [];
  destellos: { x: number; y: number; queda: number; r: number }[] = [];
  private t = 0;
  private readonly orden: { y: number; pinta: () => void }[] = [];

  constructor(lz: Lienzo, letras: Letras, atlas = new Atlas(2048, 2), sube = true) {
    this.lz = lz;
    this.letras = letras;
    this.l = lamina(atlas);
    if (sube) atlas.subir(lz);
    this.luz = lz.lugar(320, 180);
    this.suave = lz.lugar(320, 180);
  }

  // ───────────────────────── Efectos ─────────────────────────

  volar(tipo: Chispa['tipo'], n: number, x: number, y: number, color: number | readonly number[], fuerza = 90, dura = 0.7, tam = 1): void {
    for (let i = 0; i < n && this.chispas.length < 170; i++) {
      const a = Math.random() * TAU, v = fuerza * (0.3 + Math.random() * 0.9);
      this.chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (tipo === 'papel' ? 90 : 20), queda: dura * (0.6 + Math.random() * 0.6), dura, tam: tam * (0.6 + Math.random() * 0.7), color: typeof color === 'number' ? color : color[i % color.length], tipo, giro: a });
    }
  }
  papelitos(): void { for (let i = 0; i < 6; i++) this.volar('papel', 14, 110 + i * 212, 60, CONFETI, 220, 3.4, 1); }

  andar(dt: number): void {
    this.t += dt;
    for (const c of this.chispas) {
      c.queda -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.tipo === 'papel') { c.vy = Math.min(120, c.vy + 260 * dt); c.vx *= 1 - dt * 1.2; c.giro += dt * 7; } else if (c.tipo === 'corazon') { c.vx *= 1 - dt * 3; c.vy = -36; } else { c.vx *= 1 - dt * 3; c.vy = c.vy * (1 - dt * 3) - 26 * dt; }
    }
    this.chispas = this.chispas.filter((c) => c.queda > 0);
    for (const d of this.destellos) d.queda -= dt * 2.6;
    this.destellos = this.destellos.filter((d) => d.queda > 0);
  }

  // ───────────────────────── La luz ─────────────────────────

  private readonly v = new Float32Array(16);
  /** Un foco sobre el mapa de luz: un abanico de rayos que se corta en las paredes. */
  foco(j: Corte, f: Foco): void {
    const { lz, l, v } = this, todo = f.medio > 3, n = todo ? 44 : Math.max(8, Math.ceil(f.medio * 30)), de = todo ? 0 : f.a - f.medio, paso = (todo ? TAU : f.medio * 2) / n;
    let x0 = 0, y0 = 0, d0 = 0;
    for (let i = 0; i <= n; i++) {
      const a = de + paso * i, dx = Math.cos(a), dy = Math.sin(a), golpe = rayo(j.plano, f.x, f.y, dx, dy, f.r);
      // Entra un poco en la pared, así se ve de qué está hecha.
      const d = Math.min(f.r, golpe + 22), x = f.x + dx * d, y = f.y + dy * d;
      if (i) {
        const va = todo ? 0.5 : (i - 1) / n, vb = todo ? 0.5 : i / n;
        v[0] = v[12] = f.x; v[1] = v[13] = f.y; v[2] = v[14] = 0.02; v[3] = va; v[15] = vb;
        v[4] = x0; v[5] = y0; v[6] = d0 / f.r; v[7] = va;
        v[8] = x; v[9] = y; v[10] = d / f.r; v[11] = vb;
        lz.cuatro(l.haz, v, f.color, f.fuerza, 1);
      }
      x0 = x; y0 = y; d0 = d;
    }
  }

  private alumbrar(j: Corte): void {
    const { lz, l } = this;
    lz.hacia(this.luz, 0);
    for (const f of j.focos) this.foco(j, f);
    for (const v of j.vecinos) if (!v.sombra) lz.pon(l.halo, v.x, v.y - 10, 0, 0.95, 0.95, 0xffe9c4, v.caido ? 0.28 : v.prendida ? 0.72 : 0.3, 1);
    for (const f of j.fusibles) if (f.en !== 'puesto') { const k = f.en === 'robado' ? 0.5 : Math.max(0, Math.sin(this.t * 1.7 + f.x) - 0.55) * 1.3; lz.pon(l.halo, f.x, f.y, 0, 0.62, 0.62, 0xffb52e, k, 1); }
    for (const d of this.destellos) lz.pon(l.halo, d.x, d.y, 0, d.r / 64, d.r / 64, 0xffffff, Math.min(1, d.queda * 1.6), 1);
    if (j.arranque >= 0) { const i = j.plano.tablero; lz.pon(l.halo, cx(i), cy(i) + 20, 0, 1.6 + j.arranque * 1.6, 1.6 + j.arranque * 1.6, 0xffc46b, 0.35 + 0.35 * j.arranque + 0.15 * Math.sin(this.t * (6 + j.arranque * 20)), 1); }
    lz.difuminar(this.luz, this.suave);
    lz.pantalla();
  }

  /** La sala: [luces] pinta lo que alumbra y [figuras] lo que se ve. */
  sombrear(luces: () => void, figuras: () => void, base: number): void {
    const { lz } = this;
    lz.hacia(this.luz, 0);
    luces();
    lz.difuminar(this.luz, this.suave);
    lz.pantalla();
    figuras();
    lz.oscurecer(this.suave, 0.1, base);
  }

  // ───────────────────────── El cuadro ─────────────────────────

  pintar(j: Corte, fondo: Trozo, quien: (id: number) => Pick<Persona, 'n' | 'c' | 'f'>): void {
    const { lz, l, t } = this;
    this.letras.subir();
    const oscuro = this.dia < 1;
    if (oscuro) this.alumbrar(j);
    lz.pon(fondo, 0, 0);
    this.cosas(j, quien);
    this.orden.length = 0;
    for (const s of j.sombras) if (s.tipo !== 'polilla') this.orden.push({ y: s.y, pinta: () => this.sombra(j, s) });
    for (const v of j.vecinos) this.orden.push({ y: v.y, pinta: () => this.gente(j, v, quien(v.id)) });
    for (const la of j.lamparas) this.orden.push({ y: la.y + 4, pinta: () => { lz.pon(l.lampara, la.x, la.y); lz.pon(l.pantalla, la.x, la.y - 42, 0, 1, 1, la.queda > 0 ? 0xfff0b8 : 0xc96a4a); } });
    if (j.gato) { const g = j.gato, anda = g.meta >= 0 && g.mimo <= 0; this.orden.push({ y: g.y, pinta: () => lz.pon(l.gato[anda ? 1 + (Math.floor(t * 7) % 2) : 0], g.x, g.y - 4, 0, g.giro, 1) }); }
    this.orden.sort((a, b) => a.y - b.y);
    for (const o of this.orden) o.pinta();
    for (const s of j.sombras) if (s.tipo === 'polilla') lz.pon(l.polilla[Math.floor(t * 14 + s.fase) % 2], s.x, s.y - 14, Math.sin(t * 3 + s.fase) * 0.4);
    if (oscuro) lz.oscurecer(this.suave, 0.13, Math.max(this.luna, this.dia) + (j.fogonazo > 0 ? Math.min(0.95, j.fogonazo) * (Math.sin(t * 40) > -0.6 ? 1 : 0.35) : 0));
    this.encima(j, quien);
    lz.terminar();
  }

  private cosas(j: Corte, quien: (id: number) => Pick<Persona, 'n' | 'c' | 'f'>): void {
    const { lz, l, t } = this;
    for (const c of j.cosas) lz.pon(l.cosas[c.tipo], c.x, c.y - 6 + Math.sin(t * 3 + c.x) * 2.5, 0, 0.92);
    for (const f of j.fusibles) if (f.en === 'suelo') lz.pon(l.fusible, f.x, f.y - 6 + Math.sin(t * 3 + f.x) * 3, Math.sin(t * 2 + f.y) * 0.16, 1.05);
    // La ronda de cada uno va en el suelo, con un poco de luz propia para que nadie se pierda a oscuras.
    for (const v of j.vecinos) if (!v.sombra && !v.caido) lz.pon(l.aro[Math.max(0, Math.min(2, v.vidas - 1))], v.x, v.y + 11, 0, 1.12, 1.12, color(quien(v.id).c));
    for (const c of j.tiradas) lz.pon(c.tipo === 'bengala' ? l.cosas.bengala : l.cosas.reflector, c.x, c.y - 4, c.tipo === 'bengala' ? c.queda * (Math.abs(c.vx) > 5 ? 9 : 0) : 0, 0.8);
    const i = j.plano.tablero, x = cx(i), y = cy(i) - 6;
    lz.pon(l.tablero, x, y);
    if (j.generador.queda <= 0 && this.dia < 1) lz.pon(l.perilla, j.generador.x + 18, j.generador.y - 4 + (j.generador.tirones % 1) * 12);
    if (j.jefe || j.plano.piso.boton === 'AZ') for (let k = 0; k < j.faltan; k++) lz.pon(l.reflector, REFLECTORES[k][0], REFLECTORES[k][1]);
  }

  private sombra(j: Corte, s: Sombra): void {
    const { lz, l, t } = this, tipo = s.tipo as 'sombra' | 'ropero' | 'ladrona' | 'jefe', arde = s.luz > 0.2;
    const nace = s.nace > 0 ? Math.max(0, 1 - s.nace) : 1, tiembla = arde ? Math.sin(t * 60 + s.fase) * 1.6 : 0, late = Math.sin(t * 5 + s.fase) * 0.05;
    const k = Math.floor(t * 7 + s.fase) % 3, da = tipo === 'jefe' ? 0.62 + 0.38 * (s.vida / s.tope) : 1, mira = s.vx > 5 ? -1 : 1;
    lz.pon(l[tipo][k], s.x + tiembla, s.y + 8, 0, da * (1 + late) * (tipo === 'ladrona' ? mira : 1), da * (1 - late) * (0.3 + nace * 0.7), 0xffffff, 0.94 * nace);
    if (s.lleva >= 0 && tipo === 'ladrona') lz.pon(l.fusible, s.x + 18 * mira, s.y - 34, 0.5, 0.75);
    void j;
  }

  private gente(j: Corte, v: Vecino, q: Pick<Persona, 'n' | 'c' | 'f'>): void {
    const { lz, l, t } = this;
    if (v.sombra) {
      if (v.afuera > 0) return;
      const k = Math.floor(t * 9) % 3;
      lz.pon(l.sombra[k], v.x, v.y + 8, 0, 1.2, 1.2 * (v.intocable > 0 ? 0.8 : 1), 0xffffff, 0.95);
      return;
    }
    if (v.intocable > 0 && !v.caido && j.fase === 'busca' && v.intocable < 1.9 && Math.sin(t * 26) > 0.45) return;
    const anda = Math.hypot(v.vx, v.vy) > 14, fiesta = j.fase === 'luces', mira = fiesta ? Math.PI / 2 : v.mira;
    const co = Math.cos(mira), se = Math.sin(mira), mano = cara(q.f).piel;
    const luz = () => { if (v.caido || fiesta) return; const x = v.x + co * 15, y = v.y - 12 + se * 9; lz.pon(l.linterna, x, y, mira, 1, co < 0 ? -1 : 1); lz.pon(l.mano, x - co * 3, y - se * 3, 0, 1, 1, mano); };
    if (se < -0.3) luz();
    vecino(lz, l, q, { x: v.x, y: v.y + 9, mira, pasos: v.cuenta.pasos, anda: anda && !v.caido, tirado: v.caido, susto: v.intocable > 1.1 && j.enPiso > 3 && !fiesta, feliz: fiesta, salto: fiesta ? Math.abs(Math.sin(t * 7 + v.id)) * 13 : 0 });
    if (se >= -0.3) luz();
    if (v.fusible >= 0) lz.pon(l.fusible, v.x, v.y - 48 + Math.sin(t * 6) * 2, 0, 0.95);
  }

  /** Un vecino con su linterna en alto, para la sala. */
  persona(q: Pick<Persona, 'n' | 'c' | 'f'>, x: number, y: number, t: number, s: number): void {
    vecino(this.lz, this.l, q, { x, y, mira: Math.PI / 2, pasos: 0, anda: false, salto: Math.max(0, Math.sin(t * 2.2 + x)) * 4 }, s);
  }

  /** Lo que se ve aunque esté todo negro: ojos, chispas, la ronda de cada uno y las luces del tablero. */
  private encima(j: Corte, quien: (id: number) => Pick<Persona, 'n' | 'c' | 'f'>): void {
    const { lz, l, t } = this, noche = this.dia < 0.8;
    if (noche) for (const s of j.sombras) this.ojos(s);
    if (noche && j.gato && Math.sin(t * 0.9) > -0.93) lz.pon(l.ojosGato, j.gato.x + (j.gato.meta >= 0 ? j.gato.giro * 12 : 0), j.gato.y - (j.gato.meta >= 0 ? 13 : 15), 0, 1, 1, 0xe5ff5c);
    const g = j.generador;
    if (noche) lz.pon(l.luzVerde, g.x - 17, g.y + 2, 0, 1, 1, g.queda > 6 ? 0x5cff7a : g.queda > 0 ? (Math.sin(t * 18) > 0 ? 0xffc928 : 0x3a2c00) : Math.sin(t * 6) > 0 ? 0xff3b3b : 0x3a0000);
    for (const la of j.lamparas) if (noche && la.queda <= 0) lz.pon(l.luzVerde, la.x, la.y - 40, 0, 0.55, 0.55, 0xffb52e, la.espera > 0 ? 0.12 : 0.5 + 0.3 * Math.sin(t * 2 + la.x));
    const i = j.plano.tablero, x = cx(i), y = cy(i) - 6, n = j.faltan, paso = Math.min(11, 38 / n);
    for (let k = 0; k < n; k++) lz.pon(l.caja, x + (k - (n - 1) / 2) * paso, y + 12, 0, Math.min(1, paso / 10), 1, k < j.puestos ? 0x5cff7a : 0xffb52e, k < j.puestos ? 1 : noche ? 0.3 + 0.3 * Math.sin(t * 4 + k) : 0.4);
    if (j.arranque >= 0 && noche) {
      const lleno = Math.floor(j.arranque * 40), r = CUIDAR;
      for (let k = 0; k < 40; k++) { const a = -Math.PI / 2 + (k / 40) * TAU, si = k < lleno; lz.pon(l.luzVerde, x + Math.cos(a) * r, y + Math.sin(a) * r, 0, si ? 1.5 : 0.8, si ? 1.5 : 0.8, si ? 0x5cff7a : j.cuidan ? 0xffb52e : 0xff3b3b, si ? 1 : 0.55); }
    }
    for (const v of j.vecinos) {
      const q = quien(v.id), c = color(q.c);
      if (v.sombra) {
        if (v.afuera > 0 || !noche) continue;
        lz.pon(l.ojos[Math.floor(t * 3) % 7 ? 1 : 0], v.x, v.y - 34, 0, 1.45, 1.45, 0xff2a2a, v.aguante < 0.5 && Math.sin(t * 30) > 0 ? 0.4 : 1);
        continue;
      }
      if (v.poniendo > 0) lz.linea(v.x - 24, v.y - 72, v.x - 24 + 48 * Math.min(1, v.poniendo / PONER), v.y - 72, 7, 0x5cff7a);
      if (v.caido) {
        lz.pon(l.rueda, v.x, v.y - 2, 0, 1, 0.6, c, 0.35 + 0.35 * Math.sin(t * 8));
        for (let k = 0; k < 14 * v.vuelve; k++) { const a = -Math.PI / 2 + (k / 14) * TAU; lz.pon(l.luzVerde, v.x + Math.cos(a) * 24, v.y - 2 + Math.sin(a) * 14, 0, 1.1, 1.1, 0xffffff); }
      }
      lz.pon(this.letras.de(q.n, 15, '#ffffff', noche ? 'rgba(0,0,0,.55)' : 'rgba(26,16,48,.62)'), v.x, v.y + 30, 0, 1, 1, 0xffffff, noche ? 0.82 : 1);
      if (noche && v.prendida && v.bateria < 0.2 && !v.bot && Math.sin(t * 7) > 0) lz.pon(l.cosas.pila, v.x + 24, v.y - 40, 0, 0.6, 0.6, 0xff6a5a);
    }
    for (const c of j.tiradas) if (c.tipo === 'bengala') { lz.pon(l.halo, c.x, c.y - 8, 0, 0.4 + Math.random() * 0.14, undefined, 0xff8a5c, 0.8, 1); if (Math.random() < 0.5) this.volar('chispa', 1, c.x, c.y - 10, 0xffc27a, 130, 0.4, 0.7); }
    for (const s of j.sombras) if (s.luz > 0.2 && s.nace <= 0 && Math.random() < 0.4) this.volar('chispa', 1, s.x + (Math.random() - 0.5) * 24, s.y - 14 - Math.random() * 26, [0xff9d3c, 0xffd76a, 0xff5d3c], 40, 0.6, 0.8);
    for (const c of this.chispas) {
      const k = Math.min(1, c.queda / (c.dura * 0.5));
      if (c.tipo === 'papel') lz.pon(lz.blanco, c.x, c.y, c.giro, 11 * c.tam, 11 * c.tam * Math.abs(Math.sin(c.giro * 1.3)), c.color, k);
      else if (c.tipo === 'corazon') lz.pon(l.corazon, c.x, c.y, 0, c.tam, c.tam, 0xffffff, k);
      else if (c.tipo === 'humo') lz.pon(l.humo, c.x, c.y, c.giro, c.tam * (1.6 - k), undefined, c.color, k * 0.7);
      else lz.pon(l.chispa, c.x, c.y, 0, c.tam, c.tam, c.color, k, 1);
    }
  }

  private ojos(s: Sombra): void {
    const { lz, l, t } = this;
    if (s.tipo === 'polilla') { lz.pon(l.chispa, s.x, s.y - 14, 0, 0.5, 0.5, 0xc8b0ff, 0.45, 1); return; }
    const c = COLOR_OJOS[s.tipo], arde = s.luz > 0.2, parpadea = Math.sin(t * 1.3 + s.fase * 3) > 0.96, a = s.nace > 0 ? Math.max(0, 1 - s.nace * 0.8) * (Math.sin(s.nace * 30) > 0 ? 1 : 0.3) : 1;
    if (parpadea) return;
    if (s.tipo === 'jefe') {
      const da = 0.62 + 0.38 * (s.vida / s.tope);
      for (const [x, y, k] of OJOS_JEFE) lz.pon(arde ? l.ojosCerrados : l.ojos[Math.sin(t * 2 + x) > 0.8 ? 0 : 1], s.x + x * da, s.y + y * da + 8, 0, k * da, k * da, c, a);
      return;
    }
    const y = s.y - (s.tipo === 'ropero' ? 36 : s.tipo === 'ladrona' ? 26 : 27);
    lz.pon(arde ? l.ojosCerrados : l.ojos[0], s.x, y, 0, s.tipo === 'ropero' ? 1.5 : s.tipo === 'ladrona' ? 0.9 : 1.05, undefined, arde ? 0xffd76a : c, a);
    if (s.tipo === 'ropero') lz.pon(arde ? l.ojosCerrados : l.ojos[0], s.x, y + 13, 0, 0.9, undefined, arde ? 0xffd76a : c, a);
  }
}

/** Un dibujo suelto como imagen, para los carteles y el celular. */
export function figura(pinta: Pinta, w: number, h: number, ax: number, ay: number, d = 3, nueva?: Hoja): string {
  const papel = nueva ? nueva(w * d, h * d) : { canvas: Object.assign(document.createElement('canvas'), { width: w * d, height: h * d }), c: null as unknown as Pincel };
  const c = nueva ? papel.c : ((papel.canvas as HTMLCanvasElement).getContext('2d') as Pincel);
  c.scale(d, d);
  c.translate(w * ax, h * ay);
  pinta(c);
  return (papel.canvas as HTMLCanvasElement).toDataURL();
}

export { ARRANQUE, css, mezcla };
