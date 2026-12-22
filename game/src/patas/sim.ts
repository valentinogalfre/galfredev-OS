import { azar } from '../lienzo/formas.ts';
import { CLASES, MEDIO, PISO, TECHO, TIPOS, W, construir, type Cosa, type Cuarto, type Edificio } from './cuartos.ts';

/** Una carrera por adentro de un edificio en la que cada toque da vuelta la gravedad. Acá no se dibuja nada. */
export type Fase = 'sala' | 'cuenta' | 'corre' | 'mesa' | 'fin';
/** [sala]: un solo cuarto que no avanza, para jugar mientras entra la gente. */
export interface Reglas { pisos: 1 | 3 | 5; dificultad: 0 | 1 | 2; semilla: number; sala?: boolean }

/** Medio ancho y medio alto de un vecino corriendo. */
export const ANCHO = 13;
export const ALTO = 29;
export const VIDAS = 3;
const GRAVEDAD = 2700, TOPE = 1150, GRAVEDAD_COSAS = 1500, TOPE_COSAS = 820;
/** Hasta qué alto se sube solo, sin tropezar. */
const ESCALON = 60;
/** Lo que se perdona al caer de un borde, y lo que se recuerda un toque dado antes de tiempo. */
const PERDON = 0.12, MEMORIA = 0.2;
export const CUENTA = 3.2, MESA = 6;
/** Cada cuánto golpea el techo el vecino de arriba, y cada cuánto cambia la música del boliche. */
export const ESCOBAZO = 3.4, COMPAS = 1.7;
const POR_LLEGAR = [10, 7, 5, 4, 3, 2, 1, 1];
const RAPIDEZ: [number, number][] = [[255, 325], [300, 395], [345, 460]];

export interface Cuerpo { x: number; y: number; vy: number; dir: 1 | -1; suelo: boolean; aire: number; traba: number }
export interface Cuenta { vueltas: number; tropezones: number; empanadas: number; bromas: number; caidas: number; escalones: number; mates: number }
export interface Corredor extends Cuerpo {
  id: number; bot: boolean; habil: number; piensa: number;
  vidas: number;
  /** Segundos que faltan de cada cosa. */
  burbuja: number; tropieza: number; intocable: number; turbo: number; memoria: number; escoba: number;
  casco: boolean;
  /** Dónde quiere ir en la pantalla: corriendo limpio se va adelantando. */
  lugar: number;
  /** Se quedó sin vidas: es el vecino de arriba. */
  afuera: boolean;
  llego: number;
  /** El giro del cuerpo, solo para el dibujo, y lo que corrió. */
  giro: number; pasos: number;
  avance: number; puntos: number; ganados: number;
  cuenta: Cuenta;
}
export interface Suelta { que: Cosa; x: number; y: number; vx: number; vy: number; w: number; h: number; peso: 0 | 1 | 2; giro: number; tarda: number; quieta: boolean; cuarto: number; tinte: number }
export type Suceso =
  | { t: 'vuelta' | 'tropieza' | 'cae' | 'afuera' | 'burbuja' | 'pop' | 'empanada' | 'mate' | 'casco' | 'salto' | 'elastica'; id: number; x: number; y: number; dir: 1 | -1 }
  | { t: 'llega'; id: number; x: number; y: number; dir: 1 | -1; puesto: number }
  | { t: 'escobazo' | 'broma'; id: number; x: number; y: number }
  | { t: 'golpe'; que: Cosa; x: number; y: number; fuerza: number }
  | { t: 'compas'; x: number; y: number }
  | { t: 'cuenta'; n: number } | { t: 'larga' | 'mesa' | 'fin' | 'piso' };

export class Patas {
  readonly reglas: Reglas;
  fase: Fase = 'cuenta';
  piso = 0;
  /** Segundos en esta fase y en esta carrera. */
  t = 0; enCarrera = 0;
  camara = 0; rapidez = 0;
  edificio!: Edificio;
  corredores: Corredor[] = [];
  sueltas: Suelta[] = [];
  sucesos: Suceso[] = [];
  llegaron = 0;
  /** Quién revolvió cada cuarto por última vez, y hasta cuándo se le anota al que tropiece con eso. */
  private readonly bromas = new Map<number, { id: number; hasta: number }>();
  private hechos = 0;
  private premio = 0;
  private cierra = 0;
  private r: () => number;

  constructor(reglas: Reglas, gente: { id: number; bot: boolean }[]) {
    this.reglas = reglas;
    this.r = azar(reglas.semilla);
    for (const g of gente) this.sumar(g.id, g.bot);
    this.armar();
  }

  // ───────────────────────── La gente ─────────────────────────

  sumar(id: number, bot: boolean): void {
    if (this.de(id)) return;
    const i = this.corredores.length;
    this.corredores.push({
      id, bot, habil: 0.62 + 0.3 * this.r(), piensa: 0, x: this.camara + 300 - i * 34, y: PISO - ALTO, vy: 0, dir: 1, suelo: true, aire: 0, traba: 0, vidas: VIDAS, burbuja: 0, tropieza: 0, intocable: 0, turbo: 0, memoria: 0, escoba: 0, casco: false,
      lugar: 330 - i * 34, afuera: false, llego: 0, giro: 0, pasos: 0, avance: 0, puntos: 0, ganados: 0,
      cuenta: { vueltas: 0, tropezones: 0, empanadas: 0, bromas: 0, caidas: 0, escalones: 0, mates: 0 },
    });
    // Quien llega con la carrera andando entra en una burbuja.
    const c = this.corredores[i];
    if (this.fase === 'corre') { c.burbuja = 4; c.y = MEDIO; }
  }
  sacar(id: number): void { this.corredores = this.corredores.filter((c) => c.id !== id); }
  de(id: number): Corredor | undefined { return this.corredores.find((c) => c.id === id); }

  private armar(): void {
    if (this.reglas.sala) { this.armarSala(); return; }
    const { dificultad, semilla, pisos } = this.reglas, sube = pisos > 1 ? this.piso / (pisos - 1) : 0.5;
    this.edificio = construir(semilla + this.piso * 101, [0.12, 0.5, 0.85][dificultad] + sube * 0.15, (a) => this.vel(a));
    this.fase = 'cuenta';
    this.t = this.enCarrera = this.camara = this.llegaron = this.hechos = this.premio = this.cierra = 0;
    this.rapidez = this.vel(0);
    this.sueltas = [];
    this.bromas.clear();
    this.corredores.forEach((c, i) => {
      Object.assign(c, { x: 330 - i * 34, y: PISO - ALTO, vy: 0, dir: 1, suelo: true, vidas: VIDAS, burbuja: 0, tropieza: 0, intocable: 0, turbo: 0, memoria: 0, escoba: 0, casco: false, lugar: 330 - i * 34, afuera: false, llego: 0, giro: 0, avance: 0, ganados: 0, traba: 0 });
    });
    this.amoblar();
    this.sucesos.push({ t: 'piso' });
  }
  private armarSala(): void {
    this.fase = 'sala';
    this.edificio = { cuartos: [{ i: 0, tipo: 'living', x0: -60, x1: W + 60, g: 1, abajo: [], arriba: [], fijos: [], puerta: 'nada', semilla: this.reglas.semilla, volteado: false }], premios: [], fin: 9e9 };
    this.hechos = 0;
    this.amoblar();
  }
  /** En la sala nadie avanza: cada uno se para en su lugar y prueba el botón. */
  private esperar(dt: number): void {
    this.enCarrera += dt;
    const v = this.corredores;
    v.forEach((c, i) => {
      c.x += (90 + ((i + 0.5) * 700) / v.length - c.x) * Math.min(1, dt * 6);
      this.girar(c);
      this.mover(c, 0, dt, false);
      c.giro += ((c.dir === 1 ? 0 : Math.PI) - c.giro) * Math.min(1, dt * 9);
      c.memoria = Math.max(0, c.memoria - dt);
    });
    this.caer(dt);
  }
  private vel(avance: number): number { const [a, b] = RAPIDEZ[this.reglas.dificultad]; return a + (b - a) * Math.min(1, avance); }

  /** El cuarto donde cae [x]. */
  en(x: number): Cuarto {
    const { cuartos } = this.edificio;
    let a = 0, b = cuartos.length - 1;
    while (a < b) { const m = (a + b + 1) >> 1; if (cuartos[m].x0 <= x) a = m; else b = m - 1; }
    return cuartos[a];
  }
  get volteada(): boolean { return this.fase === 'corre' && this.en(this.camara + W * 0.5).volteado; }

  /** Llena de cosas los cuartos que están por aparecer, y se olvida de los que ya pasaron. */
  private amoblar(): void {
    const { cuartos } = this.edificio;
    while (this.hechos < cuartos.length && cuartos[this.hechos].x0 < this.camara + W + 500) {
      const c = cuartos[this.hechos++], f = TIPOS[c.tipo], r = azar(c.semilla);
      const listas = [f.chicas, f.medianas, f.muebles] as const, hueco = c.g === 1 ? c.abajo : c.arriba;
      for (const peso of [2, 1, 0] as const) for (let i = 0; i < f.cuantas[peso] && listas[peso].length; i++) {
        const que = listas[peso][Math.floor(r() * listas[peso].length)], { w, h } = CLASES[que];
        for (let prueba = 0; prueba < 12; prueba++) {
          const x = c.x0 + 60 + w / 2 + r() * (c.x1 - c.x0 - 120 - w);
          // Lo que hace tropezar no arranca pegado a la puerta: no daría tiempo a verlo.
          if (peso === 1 && (x < c.x0 + 210 || x > c.x1 - 90)) continue;
          if (hueco.some(([a, b]) => x + w / 2 > a - 8 && x - w / 2 < b + 8)) continue;
          if (c.fijos.some((o) => o.lado === c.g && x + w / 2 > o.x - 6 && x - w / 2 < o.x + o.w + 6)) continue;
          if (peso > 0 && this.sueltas.some((o) => o.cuarto === c.i && o.peso > 0 && Math.abs(o.x - x) < (o.w + w) / 2 + 60)) continue;
          this.sueltas.push({ que, x, y: c.g === 1 ? PISO - h / 2 : TECHO + h / 2, vx: 0, vy: 0, w, h, peso, giro: c.g === 1 ? 0 : Math.PI, tarda: 0, quieta: true, cuarto: c.i, tinte: Math.floor(r() * 6) });
          break;
        }
      }
    }
    const fuera = this.camara - 260;
    if (this.sueltas.length && this.sueltas[0].cuarto < this.en(Math.max(0, fuera)).i) this.sueltas = this.sueltas.filter((s) => cuartos[s.cuarto].x1 > fuera);
  }

  // ───────────────────────── Un paso ─────────────────────────

  paso(dt: number): void {
    const antes = this.t;
    this.t += dt;
    if (this.fase === 'sala') { this.esperar(dt); return; }
    if (this.fase === 'cuenta') {
      for (let n = 3; n > 0; n--) if (antes < CUENTA - n && this.t >= CUENTA - n) this.sucesos.push({ t: 'cuenta', n });
      if (this.t >= CUENTA) { this.fase = 'corre'; this.t = 0; this.sucesos.push({ t: 'larga' }); }
      return;
    }
    if (this.fase === 'mesa') {
      if (this.t < MESA) return;
      this.piso++;
      this.armar();
      return;
    }
    if (this.fase !== 'corre') return;
    this.enCarrera += dt;
    const { fin } = this.edificio;
    this.rapidez = this.vel(this.camara / fin);
    this.camara = Math.min(this.camara + this.rapidez * dt, fin - W * 0.52);
    this.amoblar();
    const compas = Math.floor(this.enCarrera / COMPAS) !== Math.floor((this.enCarrera - dt) / COMPAS);
    if (compas) this.bailar();
    for (const c of this.corredores) this.correr(c, dt);
    this.separar(dt);
    this.caer(dt);
    for (const c of this.corredores) if (!c.afuera && c.burbuja <= 0 && !c.llego) this.chocar(c);
    this.juntar();
    // Nadie se queda mirando para siempre: cuando la cámara ya frenó, hay ocho segundos para llegar.
    this.cierra += this.corredores.every((c) => c.afuera || c.llego) ? dt : this.camara >= fin - W * 0.52 ? dt * 0.3 : 0;
    if (this.cierra > 2.4) this.cerrar();
  }

  /** Los que van encimados se abren de a poco, así cada uno se ve. */
  private separar(dt: number): void {
    const v = this.corredores;
    for (let i = 0; i < v.length; i++) for (let k = i + 1; k < v.length; k++) {
      const p = v[i], q = v[k];
      if (p.afuera || q.afuera || p.llego || q.llego || Math.abs(p.x - q.x) > 44 || Math.abs(p.lugar - q.lugar) > 60) continue;
      const m = p.x === q.x ? (p.id < q.id ? 1 : -1) : Math.sign(p.x - q.x);
      p.lugar = Math.max(120, Math.min(880, p.lugar + m * dt * 60));
      q.lugar = Math.max(120, Math.min(880, q.lugar - m * dt * 60));
    }
  }

  /** En el boliche la música da vuelta a todos cada tanto. */
  private bailar(): void {
    const vistos = new Set<number>();
    for (const c of this.corredores) {
      const q = this.en(c.x);
      if (q.tipo !== 'boliche' || c.afuera || c.burbuja > 0) continue;
      vistos.add(q.i);
      c.dir = c.dir === 1 ? -1 : 1;
      c.suelo = false;
      c.vy = c.dir * 120;
    }
    vistos.forEach((i) => { const q = this.edificio.cuartos[i]; this.voltear(q, q.g === 1 ? -1 : 1); this.sucesos.push({ t: 'compas', x: (q.x0 + q.x1) / 2, y: MEDIO }); });
  }

  /** A nadie lo hace tropezar lo que él mismo acaba de dar vuelta. */
  suyo(id: number, cuarto: number, enUnRato = 0): boolean { const b = this.bromas.get(cuarto); return !!b && b.id === id && b.hasta > this.enCarrera + enUnRato; }

  private voltear(q: Cuarto, g: 1 | -1, quien = -1): void {
    if (q.g === g) return;
    if (quien >= 0) this.bromas.set(q.i, { id: quien, hasta: this.enCarrera + 1.3 }); else this.bromas.delete(q.i);
    q.g = g;
    for (const s of this.sueltas) if (s.cuarto === q.i) { s.tarda = this.r() * 0.2 + s.peso * 0.05; s.quieta = false; }
  }

  /** El toque: da vuelta al vecino y a todo lo que está suelto en su cuarto. */
  tocar(id: number): void {
    const c = this.de(id);
    if (!c || (this.fase !== 'corre' && this.fase !== 'sala')) return;
    if (c.afuera) this.escobazo(c);
    else if (c.burbuja > 0) { if (c.burbuja < 3.4) c.burbuja = Math.min(c.burbuja, 0.001); } else if (!c.llego) c.memoria = MEMORIA;
  }

  /** El que se quedó sin vidas golpea el techo del cuarto donde está el pelotón. */
  private escobazo(c: Corredor): void {
    if (c.escoba > 0) return;
    const viva = this.corredores.filter((o) => !o.afuera && !o.llego && o.burbuja <= 0);
    if (!viva.length) return;
    c.escoba = ESCOBAZO;
    const q = this.en(viva.reduce((m, o) => (o.x > m.x ? o : m)).x);
    this.bromas.set(q.i, { id: c.id, hasta: this.enCarrera + 1.8 });
    for (const s of this.sueltas) if (s.cuarto === q.i) { s.vy = -q.g * (330 + this.r() * 330); s.vx += (this.r() - 0.5) * 260; s.quieta = false; }
    for (const o of viva) if (this.en(o.x) === q && o.suelo && o.intocable <= 0) { o.vy = -o.dir * 460; o.suelo = false; o.aire = 1; }
    this.sucesos.push({ t: 'escobazo', id: c.id, x: Math.max(this.camara + 160, Math.min(this.camara + W - 160, (q.x0 + q.x1) / 2)), y: q.g === 1 ? PISO : TECHO });
  }

  private correr(c: Corredor, dt: number): void {
    for (const k of ['tropieza', 'intocable', 'turbo', 'memoria', 'escoba'] as const) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt);
    if (c.afuera) return;
    if (c.burbuja > 0) {
      c.burbuja -= dt;
      c.x += (this.camara + 380 - c.x) * Math.min(1, dt * 4) + this.rapidez * dt;
      c.y = MEDIO + Math.sin(this.enCarrera * 2.4 + c.id) * 26;
      if (c.burbuja <= 0) this.reventar(c);
      return;
    }
    if (!c.tropieza && !c.llego) c.lugar = Math.min(880, c.lugar + dt * (c.turbo > 0 ? 120 : c.lugar < 380 ? 26 : 9));
    else if (c.tropieza) c.lugar = Math.max(120, Math.min(c.lugar, c.x - this.camara));
    let v = c.llego ? 190 : this.ritmo(c, 0);
    if (this.en(c.x).tipo === 'bano' && this.mojado(c) && c.turbo <= 0) v *= 0.93;
    if (c.llego && c.x > this.edificio.fin + 250 + c.llego * 34) v = 0;
    this.girar(c);
    const x0 = c.x, resta = this.mover(c, v, dt, true);
    c.pasos += c.x - x0;
    // El cuerpo gira mientras cae: llega parado al otro lado.
    const meta = c.dir === 1 ? 0 : Math.PI;
    c.giro += (meta - c.giro) * Math.min(1, dt * 9);
    if (resta === 'elastica') { this.voltearSolo(c); this.sucesos.push({ t: 'elastica', id: c.id, x: c.x, y: c.y, dir: c.dir }); }
    if (resta === 'cae' || c.x < this.camara + 8) { this.perder(c); return; }
    const { fin } = this.edificio;
    c.avance = Math.max(c.avance, Math.min(1, c.x / fin));
    if (!c.llego && c.x >= fin) {
      c.llego = ++this.llegaron;
      c.dir = 1;
      c.ganados += POR_LLEGAR[Math.min(7, c.llego - 1)];
      this.sucesos.push({ t: 'llega', id: c.id, x: c.x, y: c.y, dir: 1, puesto: c.llego });
    }
  }
  /** Si tocó y está apoyado (o recién despegó), se da vuelta. */
  private girar(c: Corredor): void {
    if (c.memoria <= 0 || !(c.suelo || c.aire < PERDON)) return;
    c.memoria = 0;
    c.dir = c.dir === 1 ? -1 : 1;
    c.vy = c.dir * 190;
    c.suelo = false;
    c.aire = 1;
    c.cuenta.vueltas++;
    this.voltear(this.en(c.x), c.dir, c.id);
    this.sucesos.push({ t: 'vuelta', id: c.id, x: c.x, y: c.y, dir: c.dir });
  }

  /** A cuánto va a correr alguien dentro de [t] segundos: tropezado, lento; con mate, rápido; atrás, un poco más. */
  ritmo(c: Corredor, t: number): number {
    return this.rapidez * (1 + Math.max(-0.1, Math.min(0.2, (this.camara + c.lugar - c.x) / 420))) * (c.tropieza > t ? 0.4 : c.turbo > t ? 1.32 : 1);
  }
  private voltearSolo(c: Corredor): void { c.dir = c.dir === 1 ? -1 : 1; c.vy = c.dir * 700; c.suelo = false; c.aire = 1; }
  mojado(c: Cuerpo): boolean { const g = this.en(c.x).g; return g === 1 ? c.y > PISO - 120 : c.y < TECHO + 120; }

  /**
   * Mueve un cuerpo contra lo que está fijo: pisos, agujeros, paredes y muebles atornillados. Es la misma cuenta para la
   * gente y para lo que imagina un bot. [cosas]: si además pisa los muebles sueltos.
   */
  mover(c: Cuerpo, v: number, dt: number, cosas: boolean): '' | 'cae' | 'elastica' {
    const q = this.en(c.x), sig = this.edificio.cuartos[Math.min(q.i + 1, this.edificio.cuartos.length - 1)];
    let x = c.x + v * dt;
    c.traba = Math.max(0, c.traba - dt);
    for (const zona of q === sig ? [q] : [q, sig]) for (const f of zona.fijos) {
      if (x + ANCHO <= f.x || x - ANCHO >= f.x + f.w || c.y + ALTO <= f.y + 1 || c.y - ALTO >= f.y + f.h - 1) continue;
      const sube = c.dir === 1 ? c.y + ALTO - f.y : f.y + f.h - (c.y - ALTO);
      if (sube <= ESCALON && f.lado === c.dir) c.y -= c.dir * sube;
      else if (c.x + ANCHO <= f.x + 14) { x = f.x - ANCHO; c.traba = 0.1; }
    }
    c.x = x;
    c.vy = Math.max(-TOPE, Math.min(TOPE, c.vy + c.dir * GRAVEDAD * dt));
    const y0 = c.y;
    c.y += c.vy * dt;
    c.aire += dt;
    c.suelo = false;
    // Lo más cercano que haya debajo de los pies, para el lado que tira la gravedad.
    let tope = c.dir === 1 ? (hueco(q.abajo, x) ? 9e9 : PISO) : hueco(q.arriba, x) ? -9e9 : TECHO, que = '';
    const pies0 = y0 + c.dir * ALTO, pies = c.y + c.dir * ALTO;
    const pisa = (borde: number, nombre: string) => {
      // Solo cuenta si venía del lado de arriba de ese borde.
      if ((pies0 - borde) * c.dir <= 10 && (borde - tope) * c.dir < 0) { tope = borde; que = nombre; }
    };
    for (const zona of q === sig ? [q] : [q, sig]) for (const f of zona.fijos) if (x + ANCHO > f.x + 2 && x - ANCHO < f.x + f.w - 2) pisa(c.dir === 1 ? f.y : f.y + f.h, f.que);
    if (cosas) for (const s of this.sueltas) if (s.peso === 2 && Math.abs(s.x - x) < s.w / 2 + ANCHO - 4 && Math.abs(s.vy) < 90) pisa(s.y - (c.dir * s.h) / 2, 'mueble');
    if ((pies - tope) * c.dir >= 0) {
      const fuerte = Math.abs(c.vy);
      c.y = tope - c.dir * ALTO;
      if (que === 'elastica' && fuerte > 500) return 'elastica';
      c.vy = 0;
      c.suelo = true;
      c.aire = 0;
    }
    return c.y > PISO + 90 || c.y < TECHO - 90 ? 'cae' : '';
  }

  private perder(c: Corredor): void {
    c.vidas--;
    c.cuenta.caidas++;
    this.anotarBroma(c);
    this.sucesos.push({ t: 'cae', id: c.id, x: Math.max(this.camara + 30, c.x), y: Math.max(TECHO, Math.min(PISO, c.y)), dir: c.dir });
    c.tropieza = c.turbo = c.memoria = 0;
    c.casco = false;
    if (c.vidas <= 0) { c.afuera = true; c.escoba = 1.2; this.sucesos.push({ t: 'afuera', id: c.id, x: c.x, y: c.y, dir: c.dir }); return; }
    c.burbuja = 4;
    c.x = this.camara + 200;
    c.y = MEDIO;
    c.lugar = 380;
    c.vy = 0;
    this.sucesos.push({ t: 'burbuja', id: c.id, x: c.x, y: c.y, dir: 1 });
  }

  /** Se revienta la burbuja, si abajo o arriba hay dónde caer. */
  private reventar(c: Corredor): void {
    const lejos = c.x + this.rapidez * 0.75;
    const entero = (h: 'abajo' | 'arriba') => { const q = this.en(c.x), s = this.en(lejos); return !q[h].concat(s[h]).some(([a, b]) => b > c.x - 30 && a < lejos + 40); };
    const pared = (l: 1 | -1) => this.en(c.x).fijos.concat(this.en(lejos).fijos).some((f) => f.lado === l && f.h > ESCALON && f.x + f.w > c.x && f.x < lejos);
    const dir = entero('abajo') && !pared(1) ? 1 : entero('arriba') && !pared(-1) ? -1 : 0;
    if (!dir) { c.burbuja = 0.05; return; }
    c.burbuja = 0;
    Object.assign(c, { dir, vy: 0, suelo: false, aire: 1, intocable: 1.8, giro: dir === 1 ? 0 : Math.PI, memoria: 0 });
    this.sucesos.push({ t: 'pop', id: c.id, x: c.x, y: c.y, dir });
  }

  // ───────────────────────── Lo que está suelto ─────────────────────────

  private caer(dt: number): void {
    const { cuartos } = this.edificio, desde = this.camara - 220, hasta = this.camara + W + 260;
    let a = 0;
    while (a < this.sueltas.length) {
      const q = cuartos[this.sueltas[a].cuarto];
      let b = a;
      while (b < this.sueltas.length && this.sueltas[b].cuarto === q.i) b++;
      if (q.x1 > desde && q.x0 < hasta) this.caerEn(q, a, b, dt);
      a = b;
    }
  }

  private caerEn(q: Cuarto, a: number, b: number, dt: number): void {
    const agua = q.tipo === 'bano' ? 0.6 : 1;
    for (let i = a; i < b; i++) {
      const s = this.sueltas[i];
      if (s.quieta && s.vx === 0) continue;
      if (s.tarda > 0) { s.tarda -= dt; if (s.tarda > 0) continue; }
      s.vy = Math.max(-TOPE_COSAS * agua, Math.min(TOPE_COSAS * agua, s.vy + q.g * GRAVEDAD_COSAS * agua * dt));
      s.y += s.vy * dt;
      s.x += s.vx * dt;
      const mw = s.w / 2, mh = s.h / 2, { rueda } = CLASES[s.que] as { rueda?: boolean };
      if (s.x < q.x0 + 14 + mw) { s.x = q.x0 + 14 + mw; s.vx = Math.abs(s.vx) * 0.4; }
      if (s.x > q.x1 - 14 - mw) { s.x = q.x1 - 14 - mw; s.vx = -Math.abs(s.vx) * 0.4; }
      let piso = q.g === 1 ? (hueco(q.abajo, s.x) ? 9e9 : PISO) : hueco(q.arriba, s.x) ? -9e9 : TECHO;
      for (const f of q.fijos) {
        if (s.x + mw <= f.x || s.x - mw >= f.x + f.w) continue;
        const borde = q.g === 1 ? f.y : f.y + f.h;
        if ((s.y - s.vy * dt + q.g * mh - borde) * q.g <= 12) { if ((borde - piso) * q.g < 0) piso = borde; } else if (s.y + mh > f.y && s.y - mh < f.y + f.h) { s.x = s.x < f.x + f.w / 2 ? f.x - mw : f.x + f.w + mw; s.vx *= -0.3; }
      }
      if ((s.y + q.g * mh - piso) * q.g >= 0) {
        const fuerte = Math.abs(s.vy);
        s.y = piso - q.g * mh;
        if (fuerte > 260) { s.vy = -s.vy * (rueda ? 0.42 : 0.2); if (fuerte > 380 && s.peso) this.sucesos.push({ t: 'golpe', que: s.que, x: s.x, y: piso, fuerza: fuerte }); } else s.vy = 0;
        s.vx *= rueda ? 1 - dt * 1.2 : 1 - Math.min(1, dt * 9);
        if (Math.abs(s.vx) < 4) s.vx = 0;
      }
      // Caen parados, como los gatos: así de lejos se sabe siempre qué es cada cosa.
      const meta = q.g === 1 ? 0 : Math.PI;
      if (rueda) s.giro += (s.vx * dt) / mw; else s.giro += (meta - s.giro) * Math.min(1, dt * (5 - s.peso)) + (Math.abs(s.vy) > 200 ? Math.sin(s.tinte * 2.1) * dt * 1.6 : 0);
      s.quieta = s.vy === 0 && Math.abs(meta - s.giro) < 0.01;
      if (s.quieta && !rueda) s.giro = meta;
    }
    // Que no se encimen: el que está más arriba queda apoyado, y los que están a la par se corren.
    for (let i = a; i < b; i++) {
      const s = this.sueltas[i];
      for (let k = i + 1; k < b; k++) {
        const o = this.sueltas[k];
        if (s.quieta && o.quieta) continue;
        const dx = o.x - s.x, px = (s.w + o.w) / 2 - Math.abs(dx);
        if (px <= 0) continue;
        const dy = o.y - s.y, py = (s.h + o.h) / 2 - Math.abs(dy);
        if (py <= 0) continue;
        if (py < px * 0.7) {
          const alto = dy * q.g > 0 ? s : o, bajo = alto === s ? o : s;
          if (bajo.peso < alto.peso && !bajo.quieta) { bajo.vx += dx * (bajo === o ? 2 : -2); continue; }
          alto.y -= q.g * py;
          if (alto.vy * q.g > 0) alto.vy = bajo.vy * 0.5;
        } else {
          const m = dx >= 0 ? 1 : -1, pesoS = o.peso + 0.5, pesoO = s.peso + 0.5, suma = pesoS + pesoO;
          s.x -= m * px * (pesoS / suma) * 0.5;
          o.x += m * px * (pesoO / suma) * 0.5;
          s.quieta = o.quieta = false;
        }
      }
    }
    for (let i = a; i < b; i++) { const s = this.sueltas[i], m = s.h / 2; if (s.y > PISO - m && !hueco(q.abajo, s.x)) s.y = PISO - m; else if (s.y < TECHO + m && !hueco(q.arriba, s.x)) s.y = TECHO + m; }
    for (let i = b - 1; i >= a; i--) if (Math.abs(this.sueltas[i].y - MEDIO) > 560) this.sueltas.splice(i, 1);
  }

  /** Alguien contra lo suelto: lo chico se patea, lo mediano hace tropezar y los muebles se pisan. */
  private chocar(c: Corredor): void {
    for (const s of this.sueltas) {
      if (s.x - s.w / 2 > c.x + ANCHO) { if (s.x > c.x + 400) break; continue; }
      if (s.x + s.w / 2 < c.x - ANCHO || Math.abs(s.y - c.y) > s.h / 2 + ALTO - 3) continue;
      if (s.peso === 1 && Math.abs(s.x - c.x) > s.w / 2 + ANCHO - 7) continue;
      if (s.peso === 0 || c.turbo > 0 || (s.peso === 1 && this.suyo(c.id, s.cuarto))) {
        s.vx = this.rapidez * (1.15 + this.r() * 0.6) * (c.turbo > 0 ? 1.5 : 1);
        s.vy = -c.dir * (140 + this.r() * 260) * (c.turbo > 0 ? 1.8 : 1);
        s.quieta = false;
        continue;
      }
      const arriba = (s.y - (c.dir * s.h) / 2 - (c.y + c.dir * ALTO)) * c.dir;
      if (s.peso === 2) {
        if (arriba > -ESCALON && Math.abs(s.vy) < 140) { if (arriba < -3) { c.y = s.y - c.dir * (s.h / 2 + ALTO); c.vy = 0; c.suelo = true; c.aire = 0; c.cuenta.escalones++; } continue; }
        if (Math.abs(s.vy) < 140) continue;
      } else if (arriba > -s.h * 0.45 && !c.suelo && c.vy * c.dir > 0) {
        // Le cayó encima: rebota y sigue, y la cosa sale para el costado.
        c.vy = -c.dir * 430;
        s.vy = c.dir * 200;
        s.vx = 160;
        s.quieta = false;
        this.sucesos.push({ t: 'salto', id: c.id, x: c.x, y: c.y, dir: c.dir });
        c.cuenta.escalones++;
        continue;
      }
      if (c.intocable > 0) continue;
      s.vx = this.rapidez * (1.2 + this.r() * 0.4);
      s.vy = -c.dir * (260 + this.r() * 200);
      s.quieta = false;
      if (c.casco) { c.casco = false; c.intocable = 0.8; this.sucesos.push({ t: 'salto', id: c.id, x: c.x, y: c.y, dir: c.dir }); continue; }
      c.tropieza = 0.45;
      c.intocable = 1.25;
      c.cuenta.tropezones++;
      this.anotarBroma(c);
      this.sucesos.push({ t: 'tropieza', id: c.id, x: c.x, y: c.y, dir: c.dir });
    }
  }
  private anotarBroma(c: Corredor): void {
    const b = this.bromas.get(this.en(c.x).i), de = b && b.hasta > this.enCarrera ? this.de(b.id) : null;
    if (de && de !== c && de.cuenta.bromas < 40) { de.cuenta.bromas++; de.ganados++; this.sucesos.push({ t: 'broma', id: de.id, x: c.x, y: c.y }); }
  }

  private juntar(): void {
    const { premios } = this.edificio;
    while (this.premio < premios.length && premios[this.premio].x < this.camara - 60) this.premio++;
    for (let i = this.premio; i < premios.length && premios[i].x < this.camara + W; i++) {
      const p = premios[i];
      if (p.por >= 0) continue;
      const r = p.que === 'empanada' ? 24 : 40;
      for (const c of this.corredores) {
        if (c.afuera || c.burbuja > 0 || c.llego || Math.abs(c.x - p.x) > r + ANCHO || Math.abs(c.y - p.y) > r + ALTO - 6) continue;
        p.por = c.id;
        if (p.que === 'empanada') { c.cuenta.empanadas++; c.ganados++; } else if (p.que === 'mate') { c.turbo = 2.6; c.cuenta.mates++; } else c.casco = true;
        this.sucesos.push({ t: p.que, id: c.id, x: p.x, y: p.y, dir: c.dir });
        break;
      }
    }
  }

  private cerrar(): void {
    for (const c of this.corredores) { c.ganados += Math.round(c.avance * 10); c.puntos += c.ganados; }
    // El último piso va derecho al final: la tabla sería lo mismo dos veces.
    this.fase = this.piso + 1 >= this.reglas.pisos ? 'fin' : 'mesa';
    this.t = 0;
    this.sucesos.push({ t: this.fase });
  }

  /** De primero a último, en lo que va del partido. */
  tabla(): Corredor[] { return this.corredores.slice().sort((a, b) => b.puntos - a.puntos || b.cuenta.empanadas - a.cuenta.empanadas); }
}

const hueco = (lista: [number, number][], x: number): boolean => { for (const [a, b] of lista) if (x > a + 3 && x < b - 3) return true; return false; };
export { MEDIO, PISO, TECHO, W };
