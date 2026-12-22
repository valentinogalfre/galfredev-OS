/** Un circuito armado: la ruta, el terreno, el cielo y los adornos, todo en tinta plana. */
import * as THREE from 'three';
import { rutaDe, TRAZADOS, type Circuito } from './circuitos/trazados';
import { azar, cerros, hex, mezcla, Obra, type RGB } from './obra';
import { lugar, nuevoLugar, type Pista } from './pista';
import { materialCartel, materialCielo, materialMundo, type Comunes, type Tintas } from './tinta';
import type { Modelo, Modelos } from './modelos';
import { TREN, type Ruta } from './sim';

/** Cómo es un lugar, dicho en tintas. */
export interface Afiche {
  tintas: Tintas;
  /** El cielo en franjas, del horizonte para arriba: hasta qué altura (0 a 1) llega cada una. */
  cielo: [number, string][];
  /** El sol o la luna: hacia dónde está, qué tamaño tiene y sus aros. */
  astro: { rumbo: number; alto: number; radio: number; color: string; aros: [number, string][] };
  /** Los cerros del fondo, del más lejano al más cercano: distancia, altura, color y perfil. */
  fondo: { lejos: number; color: string; perfil(a: number): number }[];
  /** Los colores del piso, en manchas; el último es el de las laderas empinadas. */
  suelo: string[];
  empinado: string;
  /** La altura del terreno lejos de la ruta. */
  relieve(x: number, z: number, d: number): number;
  ruta: { asfalto: [string, string]; linea: string; borde: string; banquina: string; piano: [string, string]; baranda: string };
  sombraSuelo: string;
  empuje: string;
  adornar(m: Mundo): void;
  /** Lo que se escribe en los carteles de la ruta. */
  carteles: string[];
}

export class Mundo {
  readonly raiz = new THREE.Group();
  readonly cielo = new THREE.Group();
  readonly pista: Pista;
  readonly ruta: Ruta;
  readonly cual: Circuito;
  readonly afiche: Afiche;
  readonly obra: Obra;
  readonly modelos: Modelos;
  /** Dónde hay tribuna, para poner a la gente que salta. */
  readonly tribunas: { x: number; y: number; z: number; giro: number }[] = [];
  /** Lugares que el juego anima: cascadas, humo, faros. */
  readonly puntos: { que: 'humo' | 'haz' | 'cascada'; x: number; y: number; z: number; giro: number; ancho?: number; alto?: number }[] = [];
  private readonly l = nuevoLugar();
  private nx = 0; private nz = 0; private x0 = 0; private z0 = 0;
  private altos = new Float32Array(0);
  private lejos = new Float32Array(0);
  private readonly letreros: { x: number; y: number; z: number; giro: number; ancho: number; alto: number; hoja: number }[] = [];
  private readonly sombra: RGB;

  constructor(cual: Circuito, afiche: Afiche, modelos: Modelos, u: Comunes) {
    const { pista, ruta } = rutaDe(cual);
    this.cual = cual;
    this.pista = pista;
    this.ruta = ruta;
    this.afiche = afiche;
    this.modelos = modelos;
    this.obra = new Obra(afiche.tintas);
    this.sombra = hex(afiche.sombraSuelo);
    this.medir();
    this.terreno();
    this.calzada();
    this.senales();
    afiche.adornar(this);
    for (const o of this.obra.mallas(materialMundo(u))) this.raiz.add(o);
    this.pintarCarteles(u);
    this.armarCielo(u);
  }

  // ───────────── El terreno ─────────────

  /** La altura y la distancia a la ruta en cada punto de la grilla. */
  private medir(): void {
    const p = this.pista, margen = 150, [cx, cz] = p.centro;
    let ax = Infinity, bx = -Infinity, az = Infinity, bz = -Infinity;
    for (let i = 0; i < p.n; i++) { ax = Math.min(ax, p.x[i]); bx = Math.max(bx, p.x[i]); az = Math.min(az, p.z[i]); bz = Math.max(bz, p.z[i]); }
    this.x0 = ax - margen; this.z0 = az - margen;
    this.nx = Math.ceil((bx - ax + margen * 2) / CELDA) + 1;
    this.nz = Math.ceil((bz - az + margen * 2) / CELDA) + 1;
    this.altos = new Float32Array(this.nx * this.nz);
    this.lejos = new Float32Array(this.nx * this.nz);
    const muro = this.ruta.muro;
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = this.x0 + i * CELDA, z = this.z0 + j * CELDA;
      let cerca = Infinity, suma = 0, pesos = 0;
      for (let k = 0; k < p.n; k += 3) {
        const dx = p.x[k] - x, dz = p.z[k] - z, q = dx * dx + dz * dz;
        if (q < cerca) cerca = q;
        const w = 1 / (q * q + 60);
        suma += p.y[k] * w;
        pesos += w;
      }
      const d = Math.sqrt(cerca), a = i + j * this.nx, k = suave((d - muro - 5) / 44);
      this.lejos[a] = d;
      this.altos[a] = (suma / pesos - 1.15) * (1 - k) + this.afiche.relieve(x - cx, z - cz, d) * k;
    }
  }

  private grilla(de: Float32Array, x: number, z: number): number {
    const u = Math.min(this.nx - 1.001, Math.max(0, (x - this.x0) / CELDA)), v = Math.min(this.nz - 1.001, Math.max(0, (z - this.z0) / CELDA));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = i + j * this.nx;
    // El mismo corte en triángulos con que se dibuja: así nada flota ni se hunde.
    return a + b < 1 ? de[o] + (de[o + 1] - de[o]) * a + (de[o + this.nx] - de[o]) * b : de[o + this.nx + 1] + (de[o + this.nx] - de[o + this.nx + 1]) * (1 - a) + (de[o + 1] - de[o + this.nx + 1]) * (1 - b);
  }
  piso = (x: number, z: number): number => this.grilla(this.altos, x, z);
  /** Metros hasta la ruta. */
  distancia(x: number, z: number): number { return this.grilla(this.lejos, x, z); }

  private terreno(): void {
    const { suelo, empinado } = this.afiche, tonos = suelo.map(hex), cuesta = hex(empinado), n = this.nx;
    // El borde de la grilla se estira hasta el horizonte.
    const px = (i: number) => this.x0 + i * CELDA + (i === 0 ? -700 : i === this.nx - 1 ? 700 : 0), pz = (j: number) => this.z0 + j * CELDA + (j === 0 ? -700 : j === this.nz - 1 ? 700 : 0);
    const v = (i: number, j: number): RGB => [px(i), this.altos[i + j * n], pz(j)];
    for (let j = 0; j < this.nz - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1);
      for (const t of [[a, c, b], [b, c, d]]) {
        const mx = (t[0][0] + t[1][0] + t[2][0]) / 3, mz = (t[0][2] + t[1][2] + t[2][2]) / 3;
        // Lo que queda tapado por la ruta no se dibuja.
        if (Math.max(...t.map((q) => this.distancia(q[0], q[2]))) < this.ruta.muro - 1) continue;
        const alto = Math.max(t[0][1], t[1][1], t[2][1]) - Math.min(t[0][1], t[1][1], t[2][1]);
        const mancha = Math.min(tonos.length - 1, Math.floor(cerros(mx / 95 + 3, mz / 95) * 1.25 * tonos.length - 0.1 * tonos.length));
        this.obra.cara(t, alto > CELDA * 0.72 ? cuesta : tonos[Math.max(0, mancha)]);
      }
    }
  }

  // ───────────── La ruta ─────────────

  private calzada(): void {
    const { pista: p, ruta: r, obra } = this, t = this.afiche.ruta, H = r.medio, M = r.muro, paso = 2;
    const asfalto = t.asfalto.map(hex), linea = hex(t.linea), borde = hex(t.borde), banquina = hex(t.banquina), piano = t.piano.map(hex), n = Math.floor(p.n / paso);
    const punto = (i: number, d: number, alto = 0): RGB => [p.x[i] + p.ix[i] * d, p.y[i] + alto, p.z[i] + p.iz[i] * d];
    /** En una curva cerrada, lo de adentro no puede pasarse del centro. */
    const corto = (i: number, d: number) => { const k = p.k[i], tope = 0.86 / Math.max(1e-4, Math.abs(k)); return d * k > 0 ? Math.sign(d) * Math.min(Math.abs(d), tope) : d; };
    const tira = (i: number, j: number, a: number, b: number, c: RGB, ha = 0, hb = 0) => obra.cara([punto(j, corto(j, a), ha), punto(j, corto(j, b), hb), punto(i, corto(i, b), hb), punto(i, corto(i, a), ha)], c);
    for (let q = 0; q < n; q++) {
      const i = q * paso, j = q === n - 1 ? 0 : i + paso, k = Math.abs(p.k[i]), curva = k > 0.0075;
      const piso = asfalto[Math.floor(q / 4) % 2], raya = q % 3 === 0 ? linea : piso;
      // De derecha a izquierda: pollera, banquina, borde, asfalto, raya del medio y lo mismo del otro lado.
      tira(i, j, -0.14, 0.14, raya);
      for (const s of [-1, 1]) {
        const de = (a: number, b: number, c: RGB, ha = 0, hb = 0) => (s > 0 ? tira(i, j, a, b, c, ha, hb) : tira(i, j, -b, -a, c, hb, ha));
        de(0.14, H, piso);
        if (curva) de(H, H + 0.95, piano[q % 2], 0, 0.06);
        else de(H, H + 0.3, borde);
        de(curva ? H + 0.95 : H + 0.3, M + 1.3, banquina, curva ? 0.06 : 0, -0.05);
        // La pollera baja hasta el terreno.
        const x0 = corto(i, s * (M + 1.3)), x1 = corto(i, s * (M + 7)), y0 = corto(j, s * (M + 1.3)), y1 = corto(j, s * (M + 7));
        const a = punto(i, x0, -0.05), b = punto(i, x1), c = punto(j, y1), d = punto(j, y0, -0.05);
        b[1] = Math.min(p.y[i], this.piso(b[0], b[2])) - 0.35;
        c[1] = Math.min(p.y[j], this.piso(c[0], c[2])) - 0.35;
        obra.cara(s > 0 ? [d, c, b, a] : [a, b, c, d], banquina);
        // Baranda del lado de afuera de las curvas y donde la banquina cae.
        const afuera = curva && p.k[i] * s < 0, cae = p.y[i] - this.piso(...sinY(punto(i, corto(i, s * (M + 14))))) > 3.4;
        if ((afuera || cae) && Math.abs(x0) > M) this.guarda(i, j, s, punto, hex(t.baranda), q);
      }
    }
    for (const f of r.franjas) this.pintada(f);
    // La raya de largada, a cuadros.
    for (let a = 0; a < 3; a++) for (let b = 0; b < 12; b++) {
      const w = (H * 2) / 12, d0 = -H + b * w;
      this.parche(-2 + a * 1.3, -2 + (a + 1) * 1.3, d0, d0 + w, (a + b) % 2 ? hex('f1ede6') : hex('1b1a1f'), 0.03);
    }
    // Los lugares de la grilla.
    for (let i = 0; i < 8; i++) {
      const s = -8 - Math.floor(i / 2) * 10.5 - (i % 2) * 4 + 3.4, d = (i % 2 ? -1 : 1) * H * 0.46;
      this.parche(s, s + 0.3, d - 1.5, d + 1.5, linea, 0.03);
      for (const l of [-1.5, 1.25]) this.parche(s - 2, s, d + l, d + l + 0.25, linea, 0.03);
    }
  }

  private guarda(i: number, j: number, s: number, punto: (i: number, d: number, alto?: number) => RGB, color: RGB, q: number): void {
    const M = (this.ruta.muro + 0.75) * s, a = punto(i, M, 0.42), b = punto(j, M, 0.42), c = punto(j, M, 0.86), d = punto(i, M, 0.86), claro = q % 2 ? color : mezcla(color, [1, 1, 1], 0.4);
    this.obra.cara([a, b, c, d], claro);
    this.obra.cara([d, c, b, a], claro);
    const p = punto(i, M + 0.12 * s, -0.4), t = punto(i, M + 0.12 * s, 0.8), w = 0.12;
    this.obra.cara([[p[0] - w, p[1], p[2] - w], [p[0] + w, p[1], p[2] + w], [t[0] + w, t[1], t[2] + w], [t[0] - w, t[1], t[2] - w]], mezcla(color, [0, 0, 0], 0.5));
    this.obra.cara([[t[0] - w, t[1], t[2] - w], [t[0] + w, t[1], t[2] + w], [p[0] + w, p[1], p[2] + w], [p[0] - w, p[1], p[2] - w]], mezcla(color, [0, 0, 0], 0.5));
  }

  /** Un punto pegado a la ruta. */
  en(s: number, d: number, alto = 0): RGB { const l = lugar(this.pista, s, d, this.l); return [l.x, l.y + alto, l.z]; }
  /** Un rectángulo pintado sobre el asfalto, cortado en tramos para que siga la curva. */
  parche(s0: number, s1: number, d0: number, d1: number, c: RGB, alto: number, alto1 = alto, brilla = false): void {
    const n = Math.max(1, Math.round((s1 - s0) / 4));
    for (let i = 0; i < n; i++) {
      const a = s0 + ((s1 - s0) * i) / n, b = s0 + ((s1 - s0) * (i + 1)) / n, ha = alto + ((alto1 - alto) * i) / n, hb = alto + ((alto1 - alto) * (i + 1)) / n;
      this.obra.cara([this.en(b, d0, hb), this.en(b, d1, hb), this.en(a, d1, ha), this.en(a, d0, ha)], c, brilla);
    }
  }

  private pintada(f: Ruta['franjas'][number]): void {
    const { d, medio: m } = f, oscuro = hex('1b1a1f'), claro = hex(this.afiche.empuje);
    if (f.tipo === 'empuje') {
      this.parche(f.s, f.s + f.largo, d - m, d + m, oscuro, 0.03);
      for (let k = 0; k < 4; k++) for (const l of [-1, 1]) {
        const s = f.s + 0.8 + k * 3.2, p = [[s, 0], [s + 1.5, 0], [s, l * (m - 0.35)], [s - 1.5 + 1.1, l * (m - 0.35)]];
        const q = [this.en(p[3][0] + 0.4, d + p[3][1], 0.06), this.en(p[0][0] + 1.4, d, 0.06), this.en(p[1][0] + 1.6, d, 0.06), this.en(p[2][0] + 1.7, d + p[2][1], 0.06)];
        this.obra.cara(l > 0 ? q : q.reverse(), claro, true);
      }
      return;
    }
    const h = 1.15, w = (m * 2) / 8;
    for (let k = 0; k < 8; k++) this.parche(f.s, f.s + f.largo, d - m + k * w, d - m + (k + 1) * w, k % 2 ? hex('f1ede6') : hex('c8372d'), 0.04, h);
    const e = f.s + f.largo;
    this.obra.cara([this.en(e, d - m, 0), this.en(e, d - m, h), this.en(e, d + m, h), this.en(e, d + m, 0)], oscuro);
    for (const l of [-1, 1]) { const q = [this.en(f.s, d + l * m, 0), this.en(e, d + l * m, h), this.en(e, d + l * m, 0)]; this.obra.cara(l > 0 ? q : q.reverse(), hex('8a2a24')); }
  }

  // ───────────── Poner cosas ─────────────

  modelo(n: string): Modelo { return this.modelos[n]; }

  /** Al costado de la ruta, mirando para donde va. [d] metros a la izquierda. */
  alCostado(n: string, s: number, d: number, giro = 0, escala = 1, apoyado = false): void {
    const l = lugar(this.pista, s, d, this.l), y = apoyado ? l.y : Math.min(this.piso(l.x, l.z), l.y + 30);
    this.obra.poner(this.modelos[n], l.x, y, l.z, l.rumbo + giro, escala, [1, 1, 1], apoyado ? undefined : this.piso, this.sombra);
  }

  /** En cualquier lado, apoyado en el piso. */
  suelto(n: string, x: number, z: number, giro = 0, escala = 1, hundido = 0): void {
    this.obra.poner(this.modelos[n], x, this.piso(x, z) - hundido, z, giro, escala, [1, 1, 1], this.piso, this.sombra);
  }

  /** Reparte [cuantos] de [cuales] entre [cerca] y [lejos] metros de la ruta, siempre igual. [vale] descarta lugares. */
  regar(cuales: string[], cuantos: number, cerca: number, lejos: number, semilla: number, escala: [number, number] = [0.8, 1.25], vale: (x: number, z: number) => boolean = () => true): void {
    const p = this.pista;
    let puestos = 0;
    for (let i = 0; i < cuantos * 6 && puestos < cuantos; i++) {
      const a = azar(i + 1, semilla), b = azar(i + 1, semilla + 17), c = azar(i + 1, semilla + 31), k = Math.floor(a * p.n), l = c < 0.5 ? -1 : 1;
      const d = this.ruta.muro + cerca + (lejos - cerca) * b * b, x = p.x[k] + p.ix[k] * d * l, z = p.z[k] + p.iz[k] * d * l;
      if (this.distancia(x, z) < this.ruta.muro + cerca - 1.5 || !vale(x, z)) continue;
      this.suelto(cuales[Math.floor(azar(i, semilla + 5) * cuales.length)], x, z, azar(i, semilla + 9) * 6.283, escala[0] + (escala[1] - escala[0]) * azar(i, semilla + 13), 0.15);
      puestos++;
    }
  }

  /** Las vías: salen de atrás de la estación, cruzan la ruta y siguen por un puente. */
  vias(): void {
    const { donde } = this.ruta, l = lugar(this.pista, donde, 0, nuevoLugar()), o = hex('8b7f86'), riel = hex('d9d4c8'), madera = hex('6a4a3a');
    const p = (a: number, d: number, alto: number): RGB => [l.x + l.fx * a + l.ix * d, l.y + alto, l.z + l.fz * a + l.iz * d];
    const tapa = (a0: number, a1: number, d0: number, d1: number, alto: number, c: RGB) => this.obra.cara([p(a1, d0, alto), p(a1, d1, alto), p(a0, d1, alto), p(a0, d0, alto)], c);
    for (let d = TREN.desde - 70; d < TREN.hasta + 80; d += 10) {
      const enRuta = Math.abs(d + 5) < this.ruta.muro + 6;
      tapa(-2.6, 2.6, d, d + 10, enRuta ? 0.02 : 0.1, o);
      if (!enRuta) {
        for (const s of [-1, 1]) { const q = [p(s * 2.6, d, 0.1), p(s * 2.6, d + 10, 0.1), p(s * 2.6, d + 10, -1.4), p(s * 2.6, d, -1.4)]; this.obra.cara(s > 0 ? q : q.reverse(), mezcla(o, [0, 0, 0], 0.3)); }
        for (let k = 0; k < 4; k++) tapa(-1.7, 1.7, d + k * 2.5 + 0.6, d + k * 2.5 + 1.4, 0.16, madera);
        const m = p(0, d + 5, 0);
        if (this.piso(m[0], m[2]) < l.y - 2.2 && Math.floor(d / 10) % 2) for (const s of [-1.6, 1.6]) for (const g of [0, 1]) { const q = [p(s - 0.4, d + 5, -9), p(s + 0.4, d + 5, -9), p(s + 0.4, d + 5, -1.3), p(s - 0.4, d + 5, -1.3)]; this.obra.cara(g ? q : q.reverse(), madera); }
      }
      for (const s of [-0.9, 0.9]) tapa(s - 0.08, s + 0.08, d, d + 10, 0.24, riel);
    }
    const e = p(0, TREN.desde - 18, 0);
    for (const s of [-13, 13]) { const q = p(s, TREN.desde - 4, 0); this.suelto('edificio2', q[0], q[2], l.rumbo + Math.PI / 2, 0.8, 1); }
    this.suelto('edificio2', e[0] - l.ix * 30, e[2] - l.iz * 30, l.rumbo, 1.1, 1);
  }

  /** Un salto de agua con su barranca: la roca en escalones, y arriba el monte. */
  salto(s: number, d: number, ancho: number, alto: number): void {
    const p = this.en(s, d), r = this.en(s, 0), giro = Math.atan2(r[0] - p[0], r[2] - p[2]), c = Math.cos(giro), n = Math.sin(giro), y = this.piso(p[0], p[2]) - 3, roca = ['8a4a38', '7a3f34', '9c5a42'].map(hex), W = ancho / 2;
    const q = (x: number, h: number, f: number): RGB => [p[0] + c * x + n * f, y + h, p[2] - n * x + c * f];
    // Vista de atrás o de costado es una loma: el lomo baja hasta el piso, y la roca es solo la cara del agua.
    const monte = ['3f8a4d', '357a47'].map(hex), atras = -44, lomos: { a: number; b: number; h: number; f: number }[] = [];
    for (let i = -2; i < 8; i++) {
      const a = -W * 1.7 + (i + 2) * W * 0.34, m = a + W * 0.17, fuera = Math.max(0, Math.abs(m) / W - 0.92);
      lomos.push({ a, b: a + W * 0.34, h: alto * (1 - fuera * 0.62) + Math.sin(i * 2.3) * 1.6, f: -0.6 - fuera * 7 + Math.cos(i * 1.9) * 1.1 });
    }
    lomos.forEach(({ a, b, h, f }, i) => {
      const m = (a + b) / 2, t = roca[(i + 4) % 3], medio = f - 15;
      this.obra.cara([q(a, 0, f + 1.4), q(b, 0, f + 1.4), q(b, h, f), q(a, h, f)], t);
      this.obra.cara([q(a, h, f), q(b, h, f), q(b, h * 0.86, medio), q(a, h * 0.86, medio)], monte[0]);
      this.obra.cara([q(a, h * 0.86, medio), q(b, h * 0.86, medio), q(b, 1, atras), q(a, 1, atras)], monte[1]);
      for (const g of [1, 0]) {
        const o = lomos[g ? i - 1 : i + 1], x = g ? a : b, l = [q(x, 0, f + 1.4), q(x, h, f), q(x, h * 0.86, medio), q(x, 1, atras)];
        if (o) { if (o.h < h + 0.1 || o.f < f) this.obra.cara(g ? l : l.reverse(), t); continue; }
        // La punta termina en una ladera de pasto.
        const e = x + (g ? -W : W) * 0.55, p0 = q(e, 0, f - 8), falda = [[q(x, 0, f + 1.4), q(x, h, f), p0], [q(x, h, f), q(x, h * 0.86, medio), p0], [q(x, h * 0.86, medio), q(x, 1, atras), p0]];
        for (const [k, c] of falda.entries()) this.obra.cara(g ? c : c.reverse(), monte[k % 2]);
      }
      const o = q(m, h * 0.92 - 0.4, f - 6 - (i % 3) * 3);
      this.obra.poner(this.modelos[i % 2 ? 'selva1' : 'selva3'], o[0], o[1], o[2], i, 1);
    });
    this.puntos.push({ que: 'cascada', x: p[0], y, z: p[2], giro, ancho: ancho * 0.8, alto: alto - 0.6 });
    // La pileta, al pie.
    const borde: RGB[] = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832, o = q(Math.cos(a) * W * 1.1, 0, 7 + Math.sin(a) * 7); borde.push([o[0], Math.max(y + 3.1, this.piso(o[0], o[2]) + 0.12), o[2]]); }
    this.obra.cara(borde.reverse(), hex('8fd6cf'), true);
  }

  tribuna(s: number, d: number): void {
    const l = lugar(this.pista, s, d, this.l), y = this.piso(l.x, l.z);
    this.tribunas.push({ x: l.x, y: Math.max(y, l.y - 1.4), z: l.z, giro: l.rumbo + (d > 0 ? -1 : 1) * (Math.PI / 2) + Math.PI });
  }

  /** Un cartel con algo escrito. [hoja] es su lugar en la lista de carteles; el 0 es el de la largada. */
  cartel(s: number, d: number, ancho: number, alto: number, hoja: number, sube = 1.2, giro = 0): void {
    const l = lugar(this.pista, s, d, this.l), y = Math.max(this.piso(l.x, l.z), l.y - 1.2) + sube;
    this.letreros.push({ x: l.x, y, z: l.z, giro: l.rumbo + Math.PI + giro, ancho, alto, hoja });
    const c = Math.cos(l.rumbo + giro), n = Math.sin(l.rumbo + giro), o = hex('1b1a1f');
    // El dorso, de madera: de atrás también es un cartel.
    this.obra.cara([[l.x - c * ancho / 2 + n * 0.05, y, l.z + n * ancho / 2 + c * 0.05], [l.x + c * ancho / 2 + n * 0.05, y, l.z - n * ancho / 2 + c * 0.05], [l.x + c * ancho / 2 + n * 0.05, y + alto, l.z - n * ancho / 2 + c * 0.05], [l.x - c * ancho / 2 + n * 0.05, y + alto, l.z + n * ancho / 2 + c * 0.05]], hex('9a7350'));
    for (const e of [-0.34, 0.34]) {
      const x = l.x + c * ancho * e + n * 0.2, z = l.z - n * ancho * e + c * 0.2;
      for (const g of [0, 1]) { const q: RGB[] = [[x - c * 0.12, y - sube - 0.6, z + n * 0.12], [x + c * 0.12, y - sube - 0.6, z - n * 0.12], [x + c * 0.12, y + 0.3, z - n * 0.12], [x - c * 0.12, y + 0.3, z + n * 0.12]]; this.obra.cara(g ? q : q.reverse(), o); }
    }
  }

  private senales(): void {
    const { pista: p, ruta: r } = this, L = r.largo;
    this.alCostado('arco', 0, 0, 0, Math.max(1, (r.muro + 1.4) / 10.4), true);
    // La flecha, antes de cada curva cerrada y del lado de afuera.
    let ultima = -99;
    for (let s = 0; s < L; s += 4) {
      const k = p.k[Math.floor(((s + 26) % L) / 2) % p.n];
      if (Math.abs(k) < 0.021 || s - ultima < 46) continue;
      ultima = s;
      for (let i = 0; i < 3; i++) {
        const l = lugar(p, s + 24 + i * 11, -Math.sign(k) * (r.muro + 2.6), this.l);
        // El modelo apunta a la izquierda; para la derecha se lo da vuelta de atrás y se pinta igual de los dos lados.
        this.obra.poner(k > 0 ? this.modelos.flecha : espejo(this.modelos.flecha), l.x, Math.max(l.y - 0.5, this.piso(l.x, l.z)), l.z, l.rumbo, 1.35);
      }
    }
  }

  private pintarCarteles(u: Comunes): void {
    const textos = [TRAZADOS[this.cual].nombre.toUpperCase(), ...this.afiche.carteles], hoja = document.createElement('canvas'), F = 8, A = 512, B = 128;
    hoja.width = A * 2; hoja.height = B * F;
    const c = hoja.getContext('2d')!, fondos = ['#e4a32b', '#c8372d', '#f1ede6', '#1b1a1f', '#2f7f86'];
    textos.slice(0, F * 2).forEach((t, i) => {
      const x = (i % 2) * A, y = Math.floor(i / 2) * B, f = i === 0 ? '#1b1a1f' : fondos[(i * 2 + 1) % 5], claro = f === '#f1ede6' || f === '#e4a32b';
      c.fillStyle = f;
      c.fillRect(x, y, A, B);
      c.strokeStyle = claro ? '#1b1a1f' : '#f1ede6';
      c.lineWidth = 5;
      if (i) c.strokeRect(x + 9, y + 9, A - 18, B - 18);
      c.fillStyle = i === 0 ? '#e4a32b' : claro ? '#1b1a1f' : '#f1ede6';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      let q = i === 0 ? 104 : 74;
      do { c.font = `800 ${q}px Archivo, sans-serif`; q -= 2; } while (c.measureText(t).width > A - 44 && q > 18);
      c.fillText(t, x + A / 2, y + B / 2 + 4);
    });
    // El de la largada va colgado del arco, de los dos lados.
    const l = lugar(this.pista, 0, 0, this.l), e = Math.max(1, (this.ruta.muro + 1.4) / 10.4);
    for (const [g, corre] of [[Math.PI, -0.34], [0, 0.34]]) this.letreros.push({ x: l.x + l.fx * corre * e, y: l.y + 6.15 * e, z: l.z + l.fz * corre * e, giro: l.rumbo + g, ancho: 9.6 * e, alto: 2.4 * e, hoja: 0 });
    const n = this.letreros.length, pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), ids: number[] = [];
    this.letreros.forEach((o, i) => {
      const cx = (Math.cos(o.giro) * o.ancho) / 2, cz = (-Math.sin(o.giro) * o.ancho) / 2, h = Math.min(o.hoja, F * 2 - 1), u0 = (h % 2) / 2, v0 = 1 - (Math.floor(h / 2) + 1) / F;
      pos.set([o.x - cx, o.y, o.z - cz, o.x + cx, o.y, o.z + cz, o.x + cx, o.y + o.alto, o.z + cz, o.x - cx, o.y + o.alto, o.z - cz], i * 12);
      uv.set([u0, v0, u0 + 0.5, v0, u0 + 0.5, v0 + 1 / F, u0, v0 + 1 / F], i * 8);
      ids.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = new THREE.BufferGeometry(), tex = new THREE.CanvasTexture(hoja);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 2;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(ids);
    this.raiz.add(new THREE.Mesh(g, materialCartel(u, tex)));
  }

  // ───────────── El cielo ─────────────

  private armarCielo(u: Comunes): void {
    const pos: number[] = [], col: number[] = [], ids: number[] = [], R = 1500;
    const cara = (p: RGB[], c: RGB) => { const de = pos.length / 3; for (const q of p) { pos.push(...q); col.push(...c.map((v) => v * 255), 255); } for (let i = 1; i < p.length - 1; i++) ids.push(de, de + i, de + i + 1); };
    // Franjas parejas de color, como las tintas de un afiche: la de abajo llega hasta más allá del horizonte.
    let antes = -0.25;
    for (const [h, c] of this.afiche.cielo) {
      const lados = 20, y0 = Math.sin((antes * Math.PI) / 2), y1 = Math.sin((h * Math.PI) / 2), r0 = Math.sqrt(1 - y0 * y0), r1 = Math.sqrt(Math.max(0, 1 - y1 * y1)), rgb = hex(c);
      for (let i = 0; i < lados; i++) {
        const a = (i / lados) * 6.2832, b = ((i + 1) / lados) * 6.2832;
        cara([[Math.cos(a) * r0 * R, y0 * R, Math.sin(a) * r0 * R], [Math.cos(b) * r0 * R, y0 * R, Math.sin(b) * r0 * R], [Math.cos(b) * r1 * R, y1 * R, Math.sin(b) * r1 * R], [Math.cos(a) * r1 * R, y1 * R, Math.sin(a) * r1 * R]], rgb);
      }
      antes = h;
    }
    const s = this.afiche.astro, disco = (radio: number, c: RGB, d: number) => {
      const cx = Math.sin(s.rumbo) * Math.cos(s.alto), cy = Math.sin(s.alto), cz = Math.cos(s.rumbo) * Math.cos(s.alto), lx = Math.cos(s.rumbo), lz = -Math.sin(s.rumbo), ux = -Math.sin(s.rumbo) * Math.sin(s.alto), uy = Math.cos(s.alto), uz = -Math.cos(s.rumbo) * Math.sin(s.alto), p: RGB[] = [];
      for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.2832, x = Math.cos(a) * radio, y = Math.sin(a) * radio; p.push([(cx + lx * x + ux * y) * d, (cy + uy * y) * d, (cz + lz * x + uz * y) * d]); }
      cara(p, c);
    };
    s.aros.forEach(([r, c], i) => disco(r, hex(c), R * 0.96 - i * 14));
    disco(s.radio, hex(s.color), R * 0.96 - s.aros.length * 14);
    this.afiche.fondo.forEach((f) => {
      const n = 96, c = hex(f.color);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832;
        cara([[Math.sin(a) * f.lejos, -120, Math.cos(a) * f.lejos], [Math.sin(b) * f.lejos, -120, Math.cos(b) * f.lejos], [Math.sin(b) * f.lejos, f.perfil(b), Math.cos(b) * f.lejos], [Math.sin(a) * f.lejos, f.perfil(a), Math.cos(a) * f.lejos]], c);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(col), 4, true));
    g.setIndex(ids);
    const o = new THREE.Mesh(g, materialCielo(u));
    o.frustumCulled = false;
    // Va último: donde ya hay algo dibujado, el cielo no gasta nada.
    o.renderOrder = 5;
    this.cielo.add(o);
  }

  tirar(): void {
    for (const g of [this.raiz, this.cielo]) g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const t = (m.material as THREE.ShaderMaterial).uniforms.uHoja; if (t) (t.value as THREE.Texture).dispose(); (m.material as THREE.Material).dispose(); });
  }
}

/** Los metros de cada cuadro del terreno. */
const CELDA = 10;
const suave = (k: number): number => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
const sinY = (p: RGB): [number, number] => [p[0], p[2]];
const espejos = new WeakMap<Modelo, Modelo>();
/** El mismo modelo, del otro lado. */
function espejo(m: Modelo): Modelo {
  let e = espejos.get(m);
  if (e) return e;
  e = { ...m, pos: m.pos.slice(), nor: m.nor.slice(), indice: m.indice.slice() };
  for (let i = 0; i < e.pos.length; i += 3) { e.pos[i] *= -1; e.nor[i] *= -1; }
  for (let i = 0; i < e.indice.length; i += 3) { const a = e.indice[i]; e.indice[i] = e.indice[i + 1]; e.indice[i + 1] = a; }
  espejos.set(m, e);
  return e;
}
