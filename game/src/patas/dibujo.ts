import { Atlas, type Letras } from '../lienzo/atlas.ts';
import type { Lienzo, Trozo } from '../lienzo/lienzo.ts';
import { TAU, azar, css } from '../lienzo/formas.ts';
import { PUESTOS, color, type Persona, type Pinta } from '../mando/persona.ts';
import { H, MEDIO, PARED, PISO, TECHO, W, type Cuarto, type Fijo, type Tipo } from './cuartos.ts';
import { lamina, type Lamina } from './cosas.ts';
import { ALTO, ESCOBAZO, type Corredor, type Patas, type Suelta } from './sim.ts';

/** De qué color es cada cuarto. Cada uno tiene el suyo, claro y pleno: es lo que ilumina la pieza donde está el proyector. */
interface Tema { pared: number; dibujo: number; tinta: keyof Lamina['patron']; a: number; zocalo: number }
export const TEMAS: Record<Tipo, Tema> = {
  palier: { pared: 0xf7e6c4, dibujo: 0xeed5a4, tinta: 'rombos', a: 1, zocalo: 0xc98a4a },
  living: { pared: 0xff9fb2, dibujo: 0xfb8aa1, tinta: 'rayas', a: 1, zocalo: 0xffffff },
  cocina: { pared: 0x8fe6ba, dibujo: 0xffffff, tinta: 'azulejo', a: 0.42, zocalo: 0xffffff },
  bano: { pared: 0x86d8f7, dibujo: 0xffffff, tinta: 'azulejo', a: 0.55, zocalo: 0xffffff },
  pieza: { pared: 0xccb0ff, dibujo: 0xe3d2ff, tinta: 'estrellas', a: 1, zocalo: 0xffffff },
  juegos: { pared: 0xffd75a, dibujo: 0xffe68f, tinta: 'lunares', a: 1, zocalo: 0xffffff },
  lavadero: { pared: 0xc6e9ff, dibujo: 0xaed9f5, tinta: 'grilla', a: 1, zocalo: 0x5a8cff },
  oficina: { pared: 0xffb56b, dibujo: 0xffa552, tinta: 'grilla', a: 1, zocalo: 0x9a4f22 },
  boliche: { pared: 0x8a4dff, dibujo: 0x9d68ff, tinta: 'lunares', a: 1, zocalo: 0xff4db8 },
  ascensor: { pared: 0xb7c3da, dibujo: 0xa3b1cc, tinta: 'rayas', a: 1, zocalo: 0xffcf2e },
  obra: { pared: 0x8fdcff, dibujo: 0xffffff, tinta: 'liso', a: 0, zocalo: 0xffcf2e },
  terraza: { pared: 0x7cd0ff, dibujo: 0xffffff, tinta: 'liso', a: 0, zocalo: 0xe8674a },
};
const NOMBRES: Record<Tipo, string> = { palier: 'Palier', living: 'Living', cocina: 'Cocina', bano: 'Baño', pieza: 'Pieza', juegos: 'Juegos', lavadero: 'Lavadero', oficina: 'Oficina', boliche: 'Boliche', ascensor: 'Ascensor', obra: 'En obra', terraza: 'Terraza' };
const NOCHE = 0x1b2450, LOSA = 0x2a3f9e, ADENTRO = 0x3b54c4, LINEA = 0xffffff, TALLE = 1.18;
/** Lo que mide de alto la losa que se ve; más allá está el piso de al lado. */
const ESPESOR = 50;
export const CONFETI = [0xff5d73, 0xffd23f, 0x4ea8ff, 0x3bceac, 0xffffff, 0xa066ff];

type Que = 'polvo' | 'chispa' | 'papel' | 'gota' | 'estrella' | 'aro' | 'sombra';
interface Mota { q: Que; x: number; y: number; vx: number; vy: number; queda: number; dura: number; tam: number; color: number; giro: number; cae: number }
interface Adorno { q: Trozo; x: number; y: number; a: number; color: number }
interface Vista { adornos: Adorno[]; aguaAbajo: number; aguaArriba: number }
export type Quien = (id: number) => Persona;

export class Escena {
  readonly lz: Lienzo;
  /** Las sombras de los rincones y los resplandores grandes. Son lo primero que se apaga si el equipo no llega. */
  lujo = true;
  readonly l: Lamina;
  readonly letras: Letras;
  motas: Mota[] = [];
  /** Un sacudón de cámara, y el cartelito que grita algo en un lugar del mundo. */
  temblor = 0;
  gritos: { texto: string; x: number; y: number; queda: number; color: string }[] = [];
  private t = 0;
  /** 1 derecho, −1 con la pared patas para arriba. */
  private vuelco = 1;
  private pulso = 0;
  private antes = 0;
  private vistas = new Map<Cuarto, Vista>();
  private readonly pat = new Map<number, { x: number; y: number; giro: number }[]>();

  constructor(lz: Lienzo, letras: Letras, atlas = new Atlas(2048, 1.75), sube = true) {
    this.lz = lz;
    this.letras = letras;
    this.l = lamina(atlas);
    if (sube) atlas.subir(lz);
  }

  // ───────────────────────── Efectos ─────────────────────────

  volar(q: Que, n: number, x: number, y: number, color: number | readonly number[], fuerza = 120, dura = 0.6, tam = 1, cae = 0, a0 = 0, abre = TAU): void {
    for (let i = 0; i < n && this.motas.length < 190; i++) {
      const a = a0 + (Math.random() - 0.5) * abre, v = fuerza * (0.35 + Math.random() * 0.85);
      this.motas.push({ q, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, queda: dura * (0.6 + Math.random() * 0.6), dura, tam: tam * (0.6 + Math.random() * 0.7), color: typeof color === 'number' ? color : color[i % color.length], giro: a, cae });
    }
  }
  gritar(texto: string, x: number, y: number, color = '#ffffff', dura = 1): void { if (this.gritos.length > 5) this.gritos.shift(); this.gritos.push({ texto, x, y, queda: dura, color }); }
  papelitos(camara: number): void { for (let i = 0; i < 6; i++) this.volar('papel', 14, camara + 110 + i * 212, 60, CONFETI, 260, 3.2, 1.2, 260, -Math.PI / 2, 2.4); }
  compas(): void { this.pulso = 1; }

  andar(dt: number, j: Patas | null): void {
    this.t += dt;
    this.pulso = Math.max(0, this.pulso - dt * 2.4);
    this.temblor = Math.max(0, this.temblor - dt * 3.2);
    for (const m of this.motas) {
      m.queda -= dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vy += m.cae * dt;
      const k = 1 - dt * (m.q === 'papel' ? 1.4 : m.q === 'gota' ? 0.4 : 3);
      m.vx *= k;
      if (m.q === 'papel') m.vy = Math.min(150, m.vy); else m.vy *= k;
      m.giro += dt * (m.q === 'papel' || m.q === 'estrella' ? 6 : 0);
    }
    this.motas = this.motas.filter((m) => m.queda > 0);
    // Los gritos viajan con la cámara: quedarse atrás los sacaba de la pared antes de poder leerlos.
    const corrio = j ? j.camara - this.antes : 0;
    this.antes = j ? j.camara : 0;
    for (const g of this.gritos) { g.queda -= dt; g.y -= dt * 30; if (Math.abs(corrio) < 200) g.x += corrio; }
    this.gritos = this.gritos.filter((g) => g.queda > 0);
    const meta = j && j.volteada ? -1 : 1;
    this.vuelco += Math.sign(meta - this.vuelco) * Math.min(Math.abs(meta - this.vuelco), dt * 3.6);
    if (!j) return;
    for (const [c, v] of this.vistas) {
      if (c.x1 < j.camara - 400 || !j.edificio.cuartos.includes(c)) { this.vistas.delete(c); continue; }
      if (c.tipo !== 'bano') continue;
      v.aguaAbajo += ((c.g === 1 ? 1 : 0) - v.aguaAbajo) * Math.min(1, dt * 5);
      v.aguaArriba += ((c.g === 1 ? 0 : 1) - v.aguaArriba) * Math.min(1, dt * 5);
      if (Math.abs(v.aguaAbajo - v.aguaArriba) < 0.75 && Math.random() < 0.7) this.volar('gota', 3, c.x0 + 30 + Math.random() * (c.x1 - c.x0 - 60), MEDIO + (Math.random() - 0.5) * 300, 0xffffff, 60, 0.5, 1.1, c.g * 900);
    }
  }

  // ───────────────────────── Los cuartos ─────────────────────────

  /** Lo que cuelga de las paredes: se decide una vez, siempre igual para el mismo cuarto. */
  private vista(c: Cuarto): Vista {
    const hay = this.vistas.get(c);
    if (hay) return hay;
    if (c.puerta === 'nada' && c.tipo === 'living') { const v = { adornos: [], aguaAbajo: 0, aguaArriba: 0 }; this.vistas.set(c, v); return v; }
    const { l } = this, r = azar(c.semilla ^ 77), adornos: Adorno[] = [], w = c.x1 - c.x0;
    const pon = (q: Trozo, x: number, y: number, a = 1, color = 0xffffff) => adornos.push({ q, x: c.x0 + x, y, a, color });
    const fila = (lista: Trozo[], y: number, aire: number) => { let x = 120 + r() * 60; for (let i = Math.floor(r() * lista.length); x < w - 90; i++) { const q = lista[i % lista.length]; pon(q, x + q.w / 2, y + (r() - 0.5) * 26); x += q.w + aire * (0.8 + r() * 0.5); } };
    if (c.tipo === 'palier') { pon(l.puerta, 640, PISO - 96); pon(l.buzones, 430, MEDIO - 40); pon(l.reloj, 545, MEDIO - 130); } else if (c.tipo === 'living') fila([l.ventana, l.cuadro[0], l.cuadro[1], l.ventanal, l.cuadro[2]], MEDIO - 20, 60);
    else if (c.tipo === 'cocina') fila([l.ventana, l.estante, l.reloj, l.estante], MEDIO - 20, 70);
    else if (c.tipo === 'bano') fila([l.espejo, l.ventana, l.estante], MEDIO - 30, 120);
    else if (c.tipo === 'pieza') fila([l.ventana, l.cuadro[1], l.poster, l.cuadro[2]], MEDIO - 20, 80);
    else if (c.tipo === 'juegos') fila([l.poster, l.ventana, l.estante, l.cuadro[0]], MEDIO - 20, 80);
    else if (c.tipo === 'lavadero') fila([l.ropa, l.ventana, l.ropa], MEDIO - 40, 70);
    else if (c.tipo === 'oficina') fila([l.ventanal, l.reloj, l.cuadro[0], l.estante], MEDIO - 20, 80);
    else if (c.tipo === 'obra') { pon(l.nube, 210, 190); pon(l.nube, w - 200, 260); pon(l.ciudad, 0, PISO - 170, 0.5, 0x6cb8ea); pon(l.ciudad, 640, PISO - 170, 0.5, 0x6cb8ea); pon(l.grua, w * 0.55, PISO - 260); pon(l.cartel.ojo, 145, MEDIO - 10); } else if (c.tipo === 'terraza') {
      pon(l.sol, 980, 170, 1); pon(l.nube, 560, 230); pon(l.nube, 1240, 260); pon(l.nube, 1600, 190);
      for (let x = 0; x < w; x += 640) pon(l.ciudad, x, PISO - 170, 0.45, 0x4fa3dc);
      pon(l.tanque, 1010, PISO - 82); pon(l.tender, 760, PISO - 58); pon(l.parrilla, 1240, PISO - 88);
    }
    const v: Vista = { adornos, aguaAbajo: c.g === 1 ? 1 : 0, aguaArriba: c.g === 1 ? 0 : 1 };
    this.vistas.set(c, v);
    return v;
  }

  private fondo(c: Cuarto, de: number, a: number): void {
    const { lz, l, t } = this, m = TEMAS[c.tipo], v = this.vista(c), x0 = Math.max(de, c.x0), x1 = Math.min(a, c.x1);
    const abierto = c.tipo === 'obra' || c.tipo === 'terraza';
    lz.caja(x0, abierto ? -40 : TECHO, x1 - x0, PISO - (abierto ? -40 : TECHO), m.pared);
    if (m.a > 0) {
      const q = l.patron[m.tinta];
      for (let x = c.x0 + Math.max(0, Math.floor((x0 - c.x0) / 134)) * 134; x < x1; x += 134) {
        const corte = Math.min(1, (c.x1 - x) / 134);
        const trozo = corte < 1 ? { ...q, u1: q.u0 + (q.u1 - q.u0) * corte, w: q.w * corte } : q;
        if (m.tinta === 'rayas') lz.pon(trozo, x, TECHO, 0, 1, 4, m.dibujo, m.a);
        else for (let y = 0; y < 4; y++) lz.pon(trozo, x, TECHO + y * 134, 0, 1, 1, m.dibujo, m.a);
      }
    }
    if (c.tipo === 'boliche') this.boliche(c, x0, x1);
    if (c.tipo === 'ascensor') {
      const [a0, b0] = c.abajo[0];
      lz.caja(a0, TECHO, b0 - a0, PISO - TECHO, 0x5a678a);
      for (let i = 1; i < 4; i++) lz.caja(a0 + ((b0 - a0) * i) / 4 - 2, TECHO - 60, 4, PISO - TECHO + 120, 0x3a4568);
      for (let y = -60 + ((t * 90) % 90); y < 660; y += 90) lz.caja(a0, y, b0 - a0, 5, 0x6d7ba0);
      for (const y of [TECHO + 150, PISO - 150]) lz.pon(l.flecha, a0 - 50, y, y > MEDIO ? Math.PI : 0, 0.8, 0.8, Math.sin(t * 6) > 0 ? 0xffcf2e : 0xffffff);
    }
    if (c.tipo === 'terraza' && this.lujo) lz.pon(l.halo, c.x0 + 980, 170, 0, 3.1 + Math.sin(t * 1.3) * 0.08, undefined, 0xfff0b0, 0.6, 1);
    for (const o of v.adornos) if (o.x + o.q.w > de && o.x - o.q.w < a) lz.pon(o.q, o.x, o.y, 0, 1, 1, o.color, o.a);
    if (!this.lujo) return;
    // La sombra de los rincones, donde la pared se junta con el techo, con el piso y con la de al lado: le da profundidad al corte.
    const franja = (x: number, y: number, giro: number, ancho: number, largo: number, a: number) => lz.pon(l.franja, x, y, giro, ancho / l.franja.w, largo / l.franja.h, NOCHE, a);
    if (!abierto) franja(x0, TECHO, 0, x1 - x0, 54, 0.3);
    franja(x1, PISO, Math.PI, x1 - x0, abierto ? 24 : 40, 0.24);
    franja(c.x0, PISO, -Math.PI / 2, PISO - TECHO, 48, 0.24);
    franja(c.x1, TECHO, Math.PI / 2, PISO - TECHO, 36, 0.18);
  }

  private boliche(c: Cuarto, x0: number, x1: number): void {
    const { lz, l, t } = this, k = [0xff4db8, 0x38d6ff, 0xffd23f, 0x3bf0a0], x = (c.x0 + c.x1) / 2;
    for (let i = 0; i < 6; i++) { const a = t * 0.7 + (i * TAU) / 6; lz.linea(x, MEDIO - 10, x + Math.cos(a) * 620, MEDIO - 10 + Math.sin(a) * 620, 46, k[i % 4], 0.16 + this.pulso * 0.16); }
    lz.caja(c.x0, TECHO - 40, c.x1 - c.x0, 40, LOSA);
    for (let q = Math.floor((x0 - c.x0) / 60); c.x0 + q * 60 < x1; q++) for (const y of [PISO - 12, TECHO]) lz.caja(c.x0 + q * 60 + 2, y, 56, 12, k[(q + Math.floor(t * 3) + (y > MEDIO ? 0 : 2)) % 4], 0.55 + this.pulso * 0.45);
    if (this.lujo) lz.pon(l.halo, x, MEDIO - 20, 0, 2.5 + this.pulso * 0.5, undefined, k[Math.floor(t * 2) % 4], 0.4 + this.pulso * 0.35, 1);
    lz.pon(l.bola, x, MEDIO - 20, Math.sin(t) * 0.05, 1.25 + this.pulso * 0.12);
  }

  /** Las losas de arriba y de abajo, con sus agujeros. */
  private losas(c: Cuarto, de: number, a: number): void {
    const { lz, l } = this, m = TEMAS[c.tipo], x0 = Math.max(de, c.x0), x1 = Math.min(a, c.x1);
    const abierta = c.tipo === 'terraza';
    for (const lado of [1, -1] as const) {
      const huecos = lado === 1 ? c.abajo : c.arriba, y = lado === 1 ? PISO : TECHO - ESPESOR;
      if (abierta && lado === -1) {
        for (let x = c.x0; x < c.x0 + 640; x += 320) lz.pon(l.parra, x, TECHO - 12);
        continue;
      }
      let x = x0;
      for (const [p, q] of [...huecos, [x1, x1] as [number, number]]) {
        const hasta = Math.max(x0, Math.min(x1, p));
        if (hasta > x) {
          lz.caja(x, y, hasta - x, ESPESOR, LOSA);
          lz.caja(x, lado === 1 ? y : TECHO - 6, hasta - x, 6, LINEA);
          lz.caja(x, lado === 1 ? PISO - 9 : TECHO, hasta - x, 9, m.zocalo, lado === 1 ? 1 : 0.8);
        }
        x = Math.max(x, Math.min(x1, q));
      }
      if (lado === 1) lz.caja(x0, PISO + ESPESOR, x1 - x0, H - PISO, ADENTRO); else if (c.tipo !== 'obra') lz.caja(x0, -40, x1 - x0, TECHO - ESPESOR + 40, ADENTRO);
      for (const [p, q] of huecos) if (q > x0 - 30 && p < x1 + 30) {
        // El agujero: se ve oscuro para abajo y con los bordes rotos.
        if (c.tipo !== 'obra') { lz.caja(p, lado === 1 ? PISO : TECHO - ESPESOR, q - p, ESPESOR, ADENTRO); lz.caja(p, lado === 1 ? PISO : TECHO - 14, q - p, 14, 0x141b40, 0.6); }
        if (c.tipo === 'ascensor') { for (const x2 of [p - 96, q]) lz.pon(l.cinta, x2, lado === 1 ? PISO - 10 : TECHO); continue; }
        const sy = lado === 1 ? 1 : -1, oy = lado === 1 ? PISO - 4 : TECHO + 4;
        lz.pon(l.roto, p - 2, oy, 0, 1, sy, LOSA);
        lz.pon(l.roto, q + 2, oy, 0, -1, sy, LOSA);
      }
    }
  }

  private muro(c: Cuarto): void {
    if (c.puerta === 'nada') return;
    const { lz } = this, x = c.x1 - PARED;
    for (const f of c.fijos) if (f.que === 'pared') {
      lz.caja(x, f.y, PARED * 2, f.h, LOSA);
      // El marco de la puerta, claro, para ver de lejos por dónde se pasa.
      if (f.y > TECHO + 1) lz.caja(x - 5, f.y - 3, PARED * 2 + 10, 10, LINEA);
      if (f.y + f.h < PISO - 1) lz.caja(x - 5, f.y + f.h - 7, PARED * 2 + 10, 10, LINEA);
    }
  }

  private fijo(f: Fijo): void {
    const { lz, l } = this;
    if (f.que === 'pared') return;
    if (f.que === 'mesada') { lz.pon(l.mesada, f.x, f.y); return; }
    if (f.que === 'elastica') { lz.pon(l.elastica, f.x, f.y); return; }
    const q = l.moles[f.que];
    lz.caja(f.x + 6, f.lado === 1 ? PISO - 9 : TECHO, f.w + 8, 9, NOCHE, 0.28);
    lz.pon(q, f.x, f.y, 0, f.w / q.w, f.h / q.h);
  }

  // ───────────────────────── La gente ─────────────────────────

  /**
   * Un vecino de perfil, armado con piezas que cuelgan de su centro. [giro] lo da vuelta entero; pasada la mitad se
   * espeja, así corre siempre para adelante aunque vaya por el techo.
   */
  corredor(p: Pinta, x: number, y: number, giro: number, o: { pasos: number; suelo: boolean; susto?: boolean; feliz?: boolean; quieto?: boolean; casco?: boolean; escoba?: number; a?: number }, k = TALLE): void {
    const { lz, l } = this, tinte = color(p.c), a = o.a ?? 1, m = Math.cos(giro) >= 0 ? 1 : -1, co = Math.cos(giro), se = Math.sin(giro);
    // Se dibuja un poco más grande de lo que ocupa, sin despegar los pies del piso.
    x += se * ALTO * (k - 1);
    y -= co * ALTO * (k - 1);
    const parte = (q: Trozo, lx: number, ly: number, ang: number, col = 0xffffff) => lz.pon(q, x + (co * lx * m - se * ly) * k, y + (se * lx * m + co * ly) * k, giro + ang * m, m * k, k, col, a);
    const f = (o.pasos / 40) * Math.PI, s = Math.sin(f), corre = o.suelo && !o.quieto, salta = corre ? -Math.abs(Math.cos(f)) * 2.6 : 0;
    const pierna = (sg: number, oscuro: number) => {
      const an = corre ? -sg * s * 0.95 : o.quieto ? sg * 0.12 : sg > 0 ? -0.95 : 0.7, lx = sg * 2.4, ly = 9 + salta;
      const largo = corre && sg * Math.cos(f) > 0.2 ? 13 : 16;
      parte(l.pierna, lx, ly, an, mezclado(tinte, oscuro));
      parte(l.pantufla, lx - Math.sin(an) * largo + 2, ly + Math.cos(an) * largo, an * 0.55);
    };
    const brazo = (sg: number, oscuro: number) => {
      const an = o.escoba !== undefined ? -1.1 : o.feliz ? (Math.sin(this.t * 13) * 0.25 - 2.55) * sg : corre ? sg * s * 1.25 : o.quieto ? sg * 0.2 : -2.2 * sg, lx = o.feliz ? sg * 8 : sg * -3, ly = -7 + salta;
      parte(l.manga, lx, ly, an, mezclado(tinte, oscuro));
      parte(l.mano, lx - Math.sin(an) * 15, ly + Math.cos(an) * 15, 0, 0xf2c09a);
    };
    pierna(-1, 0.22);
    brazo(-1, 0.22);
    pierna(1, 0);
    parte(l.torso, 0, 1 + salta, corre ? 0.12 : 0, tinte);
    if (o.escoba !== undefined) parte(l.escoba, 17, 32 - 18 * (1 - o.escoba), Math.PI);
    const cab = o.susto ? l.susto : o.feliz ? l.feliz : l.cabeza;
    parte(cab[p.f % cab.length], 1.5, -17 + salta * 1.3, corre ? 0.05 + s * 0.04 : 0);
    if (p.a && !(o.casco && PUESTOS[p.a].arriba)) parte(l.puesto[p.a][o.susto || o.feliz ? 0 : 1], 1.5, -17 + salta * 1.3, corre ? 0.05 + s * 0.04 : 0);
    if (o.casco) parte(l.casco, 1.5, -26 + salta * 1.3, 0);
    brazo(1, 0);
  }

  private gente(j: Patas, c: Corredor, p: Persona): void {
    const { lz, l, t } = this;
    if (c.burbuja > 0) {
      const late = 1 + Math.sin(t * 5 + c.id) * 0.03, avisa = c.burbuja < 1 && Math.sin(t * 30) > 0;
      this.corredor(p, c.x, c.y, Math.sin(t * 1.6 + c.id) * 0.35, { pasos: 0, suelo: false, a: 1 }, 1.05);
      lz.pon(l.burbuja, c.x, c.y, 0, late, 2 - late, avisa ? 0xffd0dc : 0xffffff);
      return;
    }
    const ve = c.intocable <= 0 || c.tropieza > 0 || Math.sin(t * 34) > -0.35, cuerpo = { pasos: c.pasos, suelo: c.suelo, susto: c.tropieza > 0, feliz: !!c.llego, casco: c.casco, quieto: j.fase === 'sala' || j.fase === 'cuenta' || c.traba > 0 || (!!c.llego && c.x > j.edificio.fin + 240) };
    // Con el mate deja una estela de sí mismo.
    let cola = this.pat.get(c.id);
    if (!cola) this.pat.set(c.id, (cola = []));
    if (c.turbo > 0) {
      lz.pon(l.halo, c.x - 10, c.y, 0, 1.25 + Math.sin(t * 16) * 0.12, undefined, color(p.c), 0.55, 1);
      cola.push({ x: c.x, y: c.y, giro: c.giro });
      if (cola.length > 9) cola.shift();
      for (let i = 0; i < cola.length - 2; i += 3) this.corredor(p, cola[i].x, cola[i].y, cola[i].giro, { ...cuerpo, a: 0.16 + i * 0.03 });
    } else if (cola.length) cola.length = 0;
    // La sombra en la superficie sobre la que cae.
    const suelo = c.dir === 1 ? PISO : TECHO, lejos = Math.abs(suelo - c.y) - ALTO;
    if (lejos < 330) lz.pon(l.polvo, c.x, suelo - c.dir * 3, 0, 1.3 - lejos / 500, 0.2, NOCHE, 0.34 * (1 - lejos / 330));
    if (ve) this.corredor(p, c.x, c.y, c.giro + (c.tropieza > 0 ? Math.sin(c.tropieza * 22) * 0.4 : 0), cuerpo);
    if (c.tropieza > 0) for (let i = 0; i < 3; i++) { const a = t * 7 + (i * TAU) / 3; lz.pon(l.estrella, c.x + Math.cos(a) * 24, c.y - c.dir * 36 + Math.sin(a) * 7, a, 0.75, 0.75, 0xffd23f); }
  }

  /** El nombre va del lado de la cabeza, sobre su color. Se ponen todos juntos: cambiar de lámina por cada uno sale caro. */
  private chapas(lista: readonly Corredor[], quien: Quien): void {
    const puestas: { x: number; y: number; w: number }[] = [];
    for (const c of lista.slice().sort((a, b) => b.x - a.x)) {
      const p = quien(c.id), q = this.letras.de(p.n || '—', 17, '#ffffff', css(color(p.c))), aire = c.burbuja > 0 ? 1 : c.dir;
      let y = c.burbuja > 0 ? c.y - 58 : c.y - c.dir * (66 + (c.casco ? 6 : 0));
      // En el pelotón, los nombres se apilan: tapados no los lee nadie.
      for (let i = 0; i < 4 && puestas.some((o) => Math.abs(o.x - c.x) < (o.w + q.w) / 2 && Math.abs(o.y - y) < q.h - 1); i++) y -= aire * (q.h + 1);
      puestas.push({ x: c.x, y, w: q.w });
      this.lz.pon(q, c.x, y, 0, 1, this.vuelco < 0 ? -1 : 1);
    }
  }

  private suelta(s: Suelta): void {
    const lista = this.l.sueltas[s.que], q = lista[s.tinte % lista.length];
    this.lz.pon(q, s.x, s.y, s.giro);
  }

  // ───────────────────────── El cuadro ─────────────────────────

  pintar(j: Patas, quien: Quien, a = 0): void {
    const { lz, l, t } = this, { cuartos, premios, fin } = j.edificio;
    const anda = j.fase === 'corre' && j.camara < fin - W * 0.52 ? a * j.rapidez / 60 : 0;
    const de = j.camara + anda - 60, hasta = de + W + 120, tira = this.temblor * this.temblor * 16;
    // Cuando la pared se da vuelta, se aleja un poco: así se ve que gira entera.
    const v = Math.sin((this.vuelco * Math.PI) / 2), aleja = 1 - 0.16 * (1 - Math.abs(v));
    lz.camara(j.camara + anda + W / 2 + Math.sin(t * 71) * tira, H / 2 + Math.cos(t * 57) * tira, aleja, Math.abs(v) < 0.02 ? 0.02 : v);
    let desde = j.en(Math.max(0, de)).i;
    const ultimo = j.en(hasta).i;
    if (de < 0) lz.caja(de, -40, -de, H + 80, ADENTRO);
    for (let i = desde; i <= ultimo; i++) this.fondo(cuartos[i], de, hasta);
    for (let i = desde; i <= ultimo; i++) { const c = cuartos[i]; if (c.tipo === 'bano') this.agua(c, 0.4); this.losas(c, de, hasta); }
    desde = Math.max(0, desde - 1);
    for (let i = desde; i <= ultimo; i++) { this.muro(cuartos[i]); for (const f of cuartos[i].fijos) if (f.x + f.w > de && f.x < hasta) this.fijo(f); }
    this.meta(j);
    for (const p of premios) if (p.por < 0 && p.x > de && p.x < hasta) {
      const y = p.y + Math.sin(t * 3.4 + p.x * 0.02) * 4;
      if (p.que !== 'empanada') lz.pon(l.halo, p.x, y, 0, 0.8 + Math.sin(t * 5) * 0.06, undefined, 0xffffff, 0.75);
      lz.pon(p.que === 'empanada' ? l.empanada : p.que === 'mate' ? l.mate : l.casco, p.x, y, Math.sin(t * 2.6 + p.x) * 0.14, p.que === 'casco' ? 1.35 : 1);
    }
    for (const s of j.sueltas) if (s.x + s.w > de && s.x - s.w < hasta) this.suelta(s);
    for (const c of j.corredores) if (!c.afuera && c.x > de && c.x < hasta) this.gente(j, c, quien(c.id));
    for (let i = desde; i <= ultimo; i++) if (cuartos[i].tipo === 'bano') this.agua(cuartos[i], 0.16);
    this.chapas(j.corredores.filter((c) => !c.afuera && c.x > de && c.x < hasta), quien);
    this.vecinosDeArriba(j, quien);
    for (const m of this.motas) {
      const k = m.queda / m.dura, q = m.q === 'sombra' ? l.polvo : l[m.q];
      lz.pon(q, m.x, m.y, m.giro, m.tam * (m.q === 'aro' ? 1.6 - k * 1.3 : m.q === 'polvo' ? 1.5 - k * 0.6 : 1), undefined, m.color, Math.min(1, k * 1.8));
    }
    for (const g of this.gritos) { const q = this.letras.de(g.texto, 30, g.color, '#1b2450'), k = Math.min(1, g.queda * 4), borde = q.w / 2 + 24; lz.pon(q, Math.max(j.camara + borde, Math.min(j.camara + W - borde, g.x)), g.y, -0.05, k, k * (this.vuelco < 0 ? -1 : 1)); }
    lz.camara(W / 2, H / 2);
    this.tablero(j, quien);
    lz.terminar();
  }

  /** La sala: un living para revolver, con el nombre del juego en la pared. */
  pintarSala(j: Patas, quien: Quien): void {
    const { lz, l, t } = this, c = j.edificio.cuartos[0], g = c.g;
    lz.camara(W / 2, H / 2);
    this.fondo(c, 0, W);
    this.losas(c, 0, W);
    this.cabeceo += ((g === 1 ? 0 : 1) - this.cabeceo) * 0.12;
    // El título también se da vuelta: siempre hay una palabra que está mal.
    lz.pon(l.titulo[0], 442, MEDIO - 84, this.cabeceo * Math.PI + Math.sin(t * 1.3) * 0.012);
    lz.pon(l.titulo[1], 442, MEDIO + 66, (1 + this.cabeceo) * Math.PI + Math.sin(t * 1.3 + 1) * 0.012);
    for (const s of j.sueltas) if (s.x < 850) this.suelta(s);
    for (const q of j.corredores) this.gente(j, q, quien(q.id));
    for (const m of this.motas) { const k = m.queda / m.dura; lz.pon(l.polvo, m.x, m.y, 0, m.tam * (1.5 - k * 0.6), undefined, m.color, Math.min(1, k * 1.8)); }
    this.chapas(j.corredores, quien);
    lz.caja(832, -10, W, H + 20, LOSA);
    lz.caja(822, -10, 10, H + 20, LINEA);
    lz.terminar();
  }
  private cabeceo = 0;

  /** El final: quien ganó queda parado, y todos los demás cuelgan del techo. [orden]: de primero a último. */
  pintarFin(orden: readonly number[], quien: Quien): void {
    const { lz, l, t } = this, m = TEMAS.living, otros = orden.slice(1), gana = orden[0];
    lz.camara(W / 2, H / 2);
    lz.caja(0, 0, W, H, m.pared);
    for (let x = 0; x < W; x += 134) lz.pon(l.patron.rayas, x, 0, 0, 1, 5, m.dibujo, 1);
    for (let i = 0; i < 12; i++) { const a = t * 0.16 + (i * TAU) / 12; lz.linea(W / 2, 480, W / 2 + Math.cos(a) * 900, 480 + Math.sin(a) * 900, 74, 0xffffff, 0.16); }
    lz.pon(l.halo, W / 2, 480, 0, 5.4, 4.6, 0xffffff, 0.8);
    lz.caja(0, 0, W, 40, LOSA);
    lz.caja(0, 34, W, 6, LINEA);
    lz.caja(0, 664, W, 60, LOSA);
    lz.caja(0, 664, W, 6, LINEA);
    const { mesa } = l.sueltas;
    lz.pon(mesa[0], W / 2, 664 - mesa[0].h * 0.72, 0, 1.44);
    for (const m of this.motas) { const k = m.queda / m.dura; lz.pon(m.q === 'sombra' ? l.polvo : l[m.q], m.x, m.y, m.giro, m.tam, undefined, m.color, Math.min(1, k * 1.8)); }
    otros.forEach((id, i) => {
      const x = ((i + 0.5) * W) / otros.length, k = 1.9;
      this.corredor(quien(id), x, 40 + ALTO + Math.abs(Math.sin(t * 3 + i * 1.7)) * 3, Math.PI + Math.sin(t * 1.6 + i) * 0.07, { pasos: 0, suelo: true, quieto: true, susto: Math.sin(t * 0.9 + i * 2) > 0.8 }, k);
    });
    if (gana !== undefined) this.corredor(quien(gana), W / 2, 664 - mesa[0].h * 1.44 - ALTO - Math.abs(Math.sin(t * 5)) * 16, 0, { pasos: 0, suelo: true, quieto: true, feliz: true }, 2.9);
    lz.terminar();
  }

  private agua(c: Cuarto, a: number): void {
    const { lz, l, t } = this, v = this.vista(c), w = c.x1 - c.x0;
    for (const [nivel, lado] of [[v.aguaAbajo, 1], [v.aguaArriba, -1]] as const) {
      const h = nivel * 104;
      if (h < 4) continue;
      const y = lado === 1 ? PISO - h : TECHO + h;
      lz.caja(c.x0 + PARED, lado === 1 ? y : TECHO, w - PARED * 2, h, 0x2f9be8, a);
      for (let x = -((t * 40) % 80); x < w; x += 80) { const x0 = Math.max(PARED, x), x1 = Math.min(w - PARED, x + 80); if (x1 > x0) lz.pon({ ...l.onda, u0: l.onda.u0 + ((x0 - x) / 80) * (l.onda.u1 - l.onda.u0), u1: l.onda.u0 + ((x1 - x) / 80) * (l.onda.u1 - l.onda.u0), w: x1 - x0 }, c.x0 + x0, y, 0, 1, lado, 0xe4f7ff, a + 0.2); }
    }
  }

  private meta(j: Patas): void {
    const { fin } = j.edificio, { lz, l, t } = this;
    if (fin > j.camara + W + 300) return;
    for (const x of [fin - 150, fin + 150]) lz.caja(x - 6, TECHO + 70, 12, PISO - TECHO - 70, LINEA);
    lz.pon(l.cartel.fin, fin, TECHO + 100, Math.sin(t * 2) * 0.01);
    if (Math.random() < 0.25) this.volar('polvo', 1, fin + 820 - 0 + (Math.random() - 0.5) * 90, PISO - 140, 0xffffff, 40, 1.6, 0.9, -60, -Math.PI / 2, 0.6);
  }

  /** Los que perdieron, parados en el piso de arriba y con la escoba para abajo. */
  private vecinosDeArriba(j: Patas, quien: Quien): void {
    let i = 0;
    for (const c of j.corredores) if (c.afuera) {
      const pega = Math.max(0, 1 - (ESCOBAZO - c.escoba) * 3.2), k = 0.72, x = j.camara + W - 80 - i++ * 66;
      this.corredor(quien(c.id), x, TECHO - 5 - ALTO, 0, { pasos: 0, suelo: true, quieto: true, escoba: c.escoba > 0 ? pega : 0.35 + Math.sin(this.t * 6 + i) * 0.35 }, k);
    }
  }

  /** La tira de arriba: por dónde va cada uno en el edificio. */
  private tablero(j: Patas, quien: Quien): void {
    const { lz, l } = this, x0 = 176, w = W - 352, y = 25, { cuartos, fin } = j.edificio;
    lz.caja(0, 0, W, 50, LOSA);
    lz.caja(x0 - 4, y - 9, w + 8, 18, LINEA);
    for (const c of cuartos) { const a = Math.min(1, c.x0 / fin), b = Math.min(1, c.x1 / fin); if (b > a) lz.caja(x0 + a * w + 1, y - 6, (b - a) * w - 2, 12, TEMAS[c.tipo].pared); }
    for (const c of j.corredores.slice().sort((p, q) => p.avance - q.avance)) {
      const q = quien(c.id), x = x0 + c.avance * w;
      lz.pon(l.polvo, x, y, 0, 1.25, 1.25, color(q.c), c.afuera ? 0.4 : 1);
      lz.pon(l.cabeza[q.f % l.cabeza.length], x, y + 3, 0, 0.72, 0.72, 0xffffff, c.afuera ? 0.4 : 1);
      if (q.a) lz.pon(l.puesto[q.a][1], x, y + 3, 0, 0.72, 0.72, 0xffffff, c.afuera ? 0.4 : 1);
    }
    const piso = this.letras.de(`Piso ${j.piso + 1} de ${j.reglas.pisos}`, 21);
    lz.pon(piso, 24 + piso.w / 2, y + 1);
    const v = this.letras.de(NOMBRES[j.en(j.camara + W / 2).tipo], 21);
    lz.pon(v, W - 24 - v.w / 2, y + 1);
  }
}

const mezclado = (c: number, k: number): number => (k ? ((((c >> 16) & 255) * (1 - k)) << 16) | ((((c >> 8) & 255) * (1 - k)) << 8) | ((c & 255) * (1 - k)) : c);

