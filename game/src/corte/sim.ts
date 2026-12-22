import { azar } from '../lienzo/formas.ts';
import { ALTO, ANCHO, PISOS, T, celda, cx, cy, distancias, leerPiso, type Plano } from './pisos.ts';
import { entre, ilumina, seVe, type Foco } from './luz.ts';
import { pensar } from './bots.ts';

/**
 * Corte de luz, sin pantalla: qué pasa en el edificio. La pared le da lo que hace cada mando y dibuja lo que queda.
 * Todo está en puntos de la pared y segundos.
 */
export type Modo = 'juntos' | 'sombra';
export type Fase = 'viaje' | 'busca' | 'luces' | 'apagon' | 'fin';
export type Cosa = 'pila' | 'bengala' | 'reflector' | 'te';
export type Bicho = 'sombra' | 'polilla' | 'ladrona' | 'ropero' | 'jefe';

export interface Mando { mx: number; my: number; ax: number; ay: number; flash: boolean; cosa: boolean }
export const SUELTO = (): Mando => ({ mx: 0, my: 0, ax: 0, ay: 0, flash: false, cosa: false });

export interface Cuenta { fusibles: number; quemadas: number; levantadas: number; sustos: number; gato: number; cuerda: number; flashes: number; pasos: number; oscuras: number }
export interface Vecino {
  id: number; bot: boolean; e: Mando; antes: Mando;
  x: number; y: number; vx: number; vy: number;
  /** Para dónde apunta la linterna, y cuánto hace que no se la apunta a mano. */
  mira: number; suelta: number;
  prendida: boolean; bateria: number; polillas: number;
  vidas: number; intocable: number; caido: boolean; vuelve: number;
  fusible: number; poniendo: number; cosa: Cosa | null; flash: number;
  /** En "Uno es la sombra", quien hace de sombra: no lleva linterna y lo queman. */
  sombra: boolean; aguante: number; afuera: number;
  cuenta: Cuenta; puntos: number;
  bot_: { plan: string; meta: number; reloj: number; campo: Int16Array; suerte: number };
}
export interface Sombra {
  id: number; tipo: Bicho; x: number; y: number; vx: number; vy: number;
  vida: number; tope: number; luz: number; nace: number; edad: number; fase: number;
  /** El fusible que se lleva la ladrona, el vecino al que se le pegó la polilla, o cuánto hace que el jefe está acorralado. */
  lleva: number; huye: number;
}
export interface Fusible { x: number; y: number; en: 'suelo' | 'mano' | 'robado' | 'puesto'; de: number }
export interface Tirada { tipo: Cosa; x: number; y: number; vx: number; vy: number; a: number; queda: number; de: number }
export interface Lampara { x: number; y: number; queda: number; espera: number }
export interface Gato { x: number; y: number; meta: number; mimo: number; espera: number; giro: number }

export type Suceso =
  | { t: 'susto' | 'cae' | 'vuelve' | 'agarra' | 'suelta' | 'pone' | 'flash' | 'cuerda' | 'prende' | 'cosa' | 'usa' | 'sinpila' | 'mimo' | 'polilla'; id: number; x: number; y: number; v?: number }
  | { t: 'nace' | 'quema' | 'roba' | 'golpejefe'; x: number; y: number; tipo: Bicho; id?: number }
  | { t: 'generador' | 'tose' | 'arranca' | 'luces' | 'piso' | 'todos' | 'fin' | 'lampara' | 'foco'; x: number; y: number };

export interface Reglas { modo: Modo; dificultad: 0 | 1 | 2; desde?: number; hasta?: number; semilla?: number }

export const RADIO = 12, ALCANCE = 270, ABRE = 0.4, VIDAS = 3, INTENTOS = 2;
/** Cuántos fusibles pide el tablero según cuánta gente hay para buscarlos. */
export const pide = (gente: number): number => (gente <= 2 ? 3 : gente <= 4 ? 4 : gente <= 6 ? 5 : 6);
/** Segundos quieto frente al tablero para poner un fusible: hay que cubrir a quien lo pone. */
export const PONER = 1.8;
/** Cuánto tarda en volver la luz con todo puesto, y a qué distancia del tablero hay que aguantar. */
export const ARRANQUE = 15, CUIDAR = 165;
const PASEO = 152, CARGADO = 126, GATEANDO = 42;
const DURA: Record<Bicho, number> = { sombra: 1.5, polilla: 0.5, ladrona: 1.6, ropero: 5.5, jefe: 90 };
const PRISA: Record<Bicho, number> = { sombra: 84, polilla: 104, ladrona: 118, ropero: 58, jefe: 52 };
/** Cuánto dura una ronda de "Uno es la sombra" antes de que gane la sombra. */
export const RONDA = 150;

export class Corte {
  readonly reglas: Required<Reglas>;
  readonly vecinos: Vecino[] = [];
  readonly sucesos: Suceso[] = [];
  readonly focos: Foco[] = [];
  /** De quién es cada foco; 0 si no es de nadie. */
  readonly dueno: number[] = [];
  plano!: Plano;
  piso = 0;
  fase: Fase = 'viaje';
  /** Segundos en esta fase, en este piso y en toda la partida. */
  t = 0; enPiso = 0; total = 0;
  sombras: Sombra[] = [];
  fusibles: Fusible[] = [];
  cosas: { tipo: Cosa; x: number; y: number }[] = [];
  tiradas: Tirada[] = [];
  lamparas: Lampara[] = [];
  gato: Gato | null = null;
  generador = { x: 0, y: 0, queda: 0, tirones: 0, toco: 0 };
  /** Cuánto queda del fogonazo que alumbra todo cuando se pone un fusible. */
  fogonazo = 0;
  puestos = 0;
  /** Con todos los fusibles puestos, la instalación tarda en levantar: cuánto va, de 0 a 1, y si hay alguien cuidándola. */
  arranque = -1;
  cuidan = 0;
  /** Cuántos fusibles pide este piso. */
  faltan = 3;
  /** Los casilleros que ya alumbró alguien: los bots no saben más que lo que se vio. */
  readonly visto = new Uint8Array(ANCHO * ALTO);
  intentos = INTENTOS;
  gano = false;
  /** Quién gana la ronda en "Uno es la sombra". */
  ganaSombra = false;
  ultimo = 0;
  readonly azar: () => number;
  private serie = 0;
  private llegan = 0;
  private repone = 0;
  private ola = 0;
  private readonly campo = new Int16Array(ANCHO * ALTO);
  private readonly campoFus = new Int16Array(ANCHO * ALTO);
  private campoEn = 0;
  private turnos: number[] = [];

  constructor(reglas: Reglas, gente: { id: number; bot: boolean }[]) {
    this.reglas = { desde: 0, hasta: PISOS.length - 1, semilla: 1, ...reglas };
    this.azar = azar(this.reglas.semilla * 7919 + 17);
    for (const g of gente) this.vecinos.push(this.nuevo(g.id, g.bot));
    if (reglas.modo === 'sombra') {
      // Hace de sombra cada persona una vez, hasta cuatro rondas. Los bots nunca.
      this.turnos = this.vecinos.filter((v) => !v.bot).map((v) => v.id);
      for (let i = this.turnos.length - 1; i > 0; i--) { const j = Math.floor(this.azar() * (i + 1)); [this.turnos[i], this.turnos[j]] = [this.turnos[j], this.turnos[i]]; }
      this.turnos.length = Math.min(4, this.turnos.length);
      this.reglas.desde = 0;
      this.reglas.hasta = this.turnos.length - 1;
    }
    this.subir(this.reglas.desde);
  }

  get rondas(): number { return this.reglas.hasta - this.reglas.desde + 1; }
  get jefe(): Sombra | undefined { return this.sombras.find((s) => s.tipo === 'jefe'); }
  vecino(id: number): Vecino | undefined { return this.vecinos.find((v) => v.id === id); }
  dado(n: number): number { return Math.floor(this.azar() * n); }

  private nuevo(id: number, bot: boolean): Vecino {
    return {
      id, bot, e: SUELTO(), antes: SUELTO(), x: 0, y: 0, vx: 0, vy: 0, mira: Math.PI / 2, suelta: 9, prendida: true, bateria: 1, polillas: 0,
      vidas: VIDAS, intocable: 2, caido: false, vuelve: 0, fusible: -1, poniendo: 0, cosa: null, flash: 0, sombra: false, aguante: 1, afuera: 0,
      cuenta: { fusibles: 0, quemadas: 0, levantadas: 0, sustos: 0, gato: 0, cuerda: 0, flashes: 0, pasos: 0, oscuras: 0 }, puntos: 0,
      bot_: { plan: '', meta: -1, reloj: this.azar() * 0.4, campo: new Int16Array(ANCHO * ALTO), suerte: this.azar() },
    };
  }

  /** Entra alguien con la partida empezada: sale del ascensor de este piso. */
  sumar(id: number, bot: boolean): void {
    if (this.vecino(id)) return;
    const v = this.nuevo(id, bot);
    this.vecinos.push(v);
    this.ubicar(v, this.vecinos.length);
  }

  /** Se fue: lo que tenía queda en el suelo. */
  sacar(id: number): void {
    const i = this.vecinos.findIndex((v) => v.id === id);
    if (i < 0) return;
    this.soltar(this.vecinos[i]);
    const eraSombra = this.vecinos[i].sombra;
    this.vecinos.splice(i, 1);
    if (eraSombra && this.fase === 'busca') { this.ganaSombra = false; this.prender(); }
  }

  private ubicar(v: Vecino, k: number): void {
    const s = this.plano.salida, i = s[k % s.length];
    v.x = cx(i) + (Math.floor(k / 2) % 3 - 1) * 16;
    v.y = cy(i) + T * (0.35 + Math.floor(k / 6) * 0.7);
    v.mira = Math.PI / 2;
  }

  private subir(piso: number): void {
    const n = PISOS.length;
    this.piso = piso;
    // En "Uno es la sombra" se juega en los primeros cuatro: la azotea es del jefe.
    this.plano = leerPiso(PISOS[this.reglas.modo === 'sombra' ? piso % (n - 1) : piso]);
    this.fase = 'viaje';
    this.t = this.enPiso = 0;
    this.sombras = [];
    this.cosas = [];
    this.tiradas = [];
    this.fogonazo = 0;
    this.puestos = 0;
    this.arranque = -1;
    this.llegan = [8, 4, 2.5][this.reglas.dificultad];
    this.repone = 18;
    this.ola = 0;
    const p = this.plano;
    this.lamparas = p.lamparas.map((i) => ({ x: cx(i), y: cy(i), queda: 0, espera: 0 }));
    this.generador = { x: cx(p.generador), y: cy(p.generador), queda: 40, tirones: 0, toco: 0 };
    this.visto.fill(0);
    this.faltan = pide(this.vecinos.filter((v) => v.id !== this.turnos[piso - this.reglas.desde]).length);
    this.fusibles = this.lugares(p.fusibles, this.faltan, 8).map((i) => ({ x: cx(i), y: cy(i), en: 'suelo', de: 0 }));
    // Con mucha gente no alcanzan los lugares buenos: el resto va donde podría haber otra cosa.
    if (this.fusibles.length < this.faltan) for (const i of this.lugares(p.cosas, this.faltan - this.fusibles.length, 6)) this.fusibles.push({ x: cx(i), y: cy(i), en: 'suelo', de: 0 });
    for (const i of this.lugares(p.cosas.filter((i) => !this.fusibles.some((f) => celda(f.x, f.y) === i)), 3, 0)) this.cosas.push({ tipo: this.cosaAlAzar(), x: cx(i), y: cy(i) });
    const lejos = p.fusibles[this.dado(p.fusibles.length)];
    this.gato = piso === 0 ? null : { x: cx(lejos), y: cy(lejos), meta: -1, mimo: 0, espera: 0, giro: 1 };
    const turno = this.turnos[piso - this.reglas.desde];
    this.vecinos.forEach((v, k) => {
      this.ubicar(v, k);
      v.sombra = v.id === turno;
      Object.assign(v, { vx: 0, vy: 0, vidas: VIDAS, caido: false, vuelve: 0, bateria: 1, prendida: true, polillas: 0, fusible: -1, poniendo: 0, intocable: 2.5, flash: 0, aguante: 1, afuera: 0 });
      v.bot_.plan = '';
      if (v.sombra) this.alRincon(v);
    });
    if (p.piso.boton === 'AZ') this.nacer('jefe', cx(ANCHO * 11 + 14), cy(ANCHO * 11 + 14));
    this.calcularCampos();
    this.sucesos.push({ t: 'piso', x: 0, y: 0 });
  }

  /** Elige [n] lugares separados entre sí y a más de [lejos] pasos del tablero. */
  private lugares(de: readonly number[], n: number, lejos: number): number[] {
    const d = distancias(this.plano, [this.plano.tablero], false, new Int16Array(ANCHO * ALTO));
    const quedan = de.filter((i) => d[i] >= lejos), van: number[] = [];
    while (van.length < n && quedan.length) {
      // De tres al azar, el que quede más lejos de los ya elegidos: nunca caen los tres en la misma pieza.
      let mejor = -1, mide = -1;
      for (let k = 0; k < 3; k++) {
        const j = this.dado(quedan.length), i = quedan[j];
        const cerca = van.length ? Math.min(...van.map((o) => Math.hypot(cx(o) - cx(i), cy(o) - cy(i)))) : this.azar();
        if (cerca > mide) { mide = cerca; mejor = j; }
      }
      van.push(quedan.splice(mejor, 1)[0]);
    }
    return van;
  }

  private cosaAlAzar(): Cosa {
    const r = this.azar();
    return r < 0.34 ? 'pila' : r < 0.62 ? 'bengala' : r < 0.82 ? 'te' : 'reflector';
  }

  // ───────────────────────── Un paso ─────────────────────────

  paso(dt: number): void {
    this.t += dt;
    this.fogonazo = Math.max(0, this.fogonazo - dt);
    if (this.fase === 'viaje') {
      if (this.t > 3.4) { this.fase = 'busca'; this.t = 0; }
      return;
    }
    if (this.fase === 'fin') return;
    if (this.fase === 'luces') {
      for (const v of this.vecinos) if (!v.caido) this.andar(v, dt, 1);
      if (this.t > (this.ultimoPiso ? 9 : 6.5)) this.seguir();
      return;
    }
    if (this.fase === 'apagon') {
      if (this.t > 4.2) this.reintentar();
      return;
    }
    this.enPiso += dt;
    this.total += dt;
    for (const v of this.vecinos) if (v.bot) pensar(this, v, dt);
    this.encender();
    for (const v of this.vecinos) if (v.sombra) this.acechar(v, dt); else this.vivir(v, dt);
    this.mirar();
    this.campoEn -= dt;
    if (this.campoEn <= 0) { this.campoEn = 0.22; this.calcularCampos(); }
    for (const s of this.sombras) this.mover(s, dt);
    for (const v of this.vecinos) v.polillas = 0;
    for (const s of this.sombras) if (s.tipo === 'polilla' && s.lleva) { const v = this.vecino(s.lleva); if (v) v.polillas++; }
    this.sombras = this.sombras.filter((s) => s.vida > 0);
    this.casa(dt);
    this.mandar(dt);
    if (this.arranque >= 0) {
      const i = this.plano.tablero;
      this.cuidan = this.vecinos.filter((v) => !v.sombra && !v.caido && Math.hypot(v.x - cx(i), v.y - cy(i)) < CUIDAR).length;
      if (this.cuidan) this.arranque += dt / ARRANQUE;
      if (this.arranque >= 1) { this.prender(); return; }
    }
    if (this.gato) this.maullar(this.gato, dt);
    this.acomodar();
    const pie = this.vecinos.filter((v) => !v.sombra);
    if (pie.length && pie.every((v) => v.caido)) this.apagar();
    else if (this.reglas.modo === 'sombra' && this.enPiso > RONDA) this.apagar();
  }

  get ultimoPiso(): boolean { return this.piso >= this.reglas.hasta; }

  private apagar(): void {
    this.fase = 'apagon';
    this.t = 0;
    this.ganaSombra = true;
    if (this.reglas.modo === 'sombra') for (const v of this.vecinos) if (v.sombra) v.puntos += 4;
    this.sucesos.push({ t: 'todos', x: 0, y: 0 });
  }

  private reintentar(): void {
    if (this.reglas.modo === 'sombra') { this.seguir(); return; }
    if (this.intentos <= 0) { this.terminar(false); return; }
    this.intentos--;
    this.subir(this.piso);
  }

  private seguir(): void {
    if (this.ultimoPiso) this.terminar(true); else this.subir(this.piso + 1);
  }

  private terminar(gano: boolean): void {
    this.gano = gano;
    this.fase = 'fin';
    this.t = 0;
    this.sucesos.push({ t: 'fin', x: 0, y: 0 });
  }

  /** Vuelve la luz: todas las sombras se queman de una. */
  private prender(): void {
    for (const s of this.sombras) this.sucesos.push({ t: 'quema', x: s.x, y: s.y, tipo: s.tipo });
    this.sombras = [];
    this.ganaSombra = false;
    this.fase = 'luces';
    this.t = 0;
    for (const v of this.vecinos) {
      if (this.reglas.modo === 'sombra' && !v.sombra) v.puntos += 2;
      if (v.caido) { v.caido = false; v.vidas = 1; }
      v.polillas = 0;
    }
    this.sucesos.push({ t: 'luces', x: this.plano ? cx(this.plano.tablero) : 0, y: cy(this.plano.tablero) });
  }

  /** Todo lo que alumbra ahora mismo. */
  private encender(): void {
    const f = this.focos, d = this.dueno;
    f.length = d.length = 0;
    for (const v of this.vecinos) {
      if (v.sombra || v.caido || !v.prendida) continue;
      const seca = v.bateria <= 0, tapada = v.polillas > 0 ? Math.pow(0.55, v.polillas) : 1;
      f.push({ x: v.x, y: v.y - 4, a: v.mira, medio: ABRE, r: ALCANCE * (seca ? 0.36 : 1) * (0.55 + 0.45 * tapada), fuerza: (seca ? 0.6 : 1) * tapada, color: 0xfff1cf });
      d.push(v.id);
    }
    for (const l of this.lamparas) if (l.queda > 0) { f.push({ x: l.x, y: l.y, a: 0, medio: Math.PI, r: 128, fuerza: Math.min(1, l.queda), color: 0xffd38a }); d.push(0); }
    const g = this.generador;
    if (g.queda > 0) { f.push({ x: g.x, y: g.y, a: 0, medio: Math.PI, r: 138, fuerza: g.queda < 6 && Math.sin(this.enPiso * 23) > 0.3 ? 0.4 : 1, color: 0xffb35c }); d.push(0); }
    for (const c of this.tiradas) {
      if (c.tipo === 'bengala') f.push({ x: c.x, y: c.y, a: 0, medio: Math.PI, r: 150 + Math.sin(c.queda * 31) * 8, fuerza: Math.min(1, c.queda), color: 0xff6a5a });
      else f.push({ x: c.x, y: c.y, a: c.a, medio: 0.62, r: 380, fuerza: Math.min(1, c.queda), color: 0xf4f7ff });
      d.push(c.de);
    }
    // En la azotea, cada fusible enciende un reflector de los grandes que barre la terraza.
    if (this.jefe) for (let i = 0; i < this.puestos; i++) {
      const [x, y] = REFLECTORES[i];
      f.push({ x, y, a: Math.atan2(360 - y, 640 - x) + Math.sin(this.enPiso * 0.55 + i * 2) * 0.45, medio: 0.24, r: 760, fuerza: 1, color: 0xf4f7ff });
      d.push(0);
    }
  }

  private cual = 0;
  /** Anota lo que alcanza a verse. Un foco por paso: en un cuarto de segundo pasan todos. */
  private mirar(): void {
    if (this.fogonazo > 1.2) this.visto.fill(1);
    if (!this.focos.length) return;
    const f = this.focos[++this.cual % this.focos.length], x0 = Math.max(1, Math.floor((f.x - f.r - 10) / T)), x1 = Math.min(ANCHO - 2, Math.ceil((f.x + f.r) / T)), y0 = Math.max(1, Math.floor((f.y - f.r - 45) / T)), y1 = Math.min(ALTO - 2, Math.ceil((f.y + f.r) / T));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * ANCHO + x; if (!this.visto[i] && !this.plano.solido[i] && ilumina(this.plano, f, cx(i), cy(i)) > 0.2) this.visto[i] = 1; }
  }

  /** Cuánta luz recibe un punto: la de varios juntos suma más que la de uno por vez. */
  luzEn(x: number, y: number): number {
    let n = 0;
    for (const f of this.focos) n += ilumina(this.plano, f, x, y);
    return this.fogonazo > 0 ? Math.max(n, 1) : n;
  }

  // ───────────────────────── Los vecinos ─────────────────────────

  private vivir(v: Vecino, dt: number): void {
    const e = v.e, a = v.antes;
    v.intocable = Math.max(0, v.intocable - dt);
    v.flash = Math.max(0, v.flash - dt);
    this.andar(v, dt, v.caido ? GATEANDO / PASEO : v.fusible >= 0 ? CARGADO / PASEO : 1);
    if (v.caido) { this.levantar(v, dt); this.recordar(v); return; }

    const g = this.generador, enGen = g.queda > 0 && Math.hypot(g.x - v.x, g.y - v.y) < 112;
    if (enGen) v.bateria = Math.min(1, v.bateria + dt * 0.34);
    else if (v.prendida) {
      const habia = v.bateria > 0;
      v.bateria = Math.max(0, v.bateria - dt / [105, 84, 70][this.reglas.dificultad]);
      if (habia && v.bateria <= 0) this.sucesos.push({ t: 'sinpila', id: v.id, x: v.x, y: v.y });
    } else { v.bateria = Math.min(1, v.bateria + dt * 0.05); v.cuenta.oscuras += dt; }

    if (e.flash && !a.flash && v.flash <= 0 && v.bateria > 0.1) this.fogonear(v);
    if (e.cosa && !a.cosa && v.cosa) this.usar(v);

    for (const c of this.cosas) if (Math.hypot(c.x - v.x, c.y - v.y) < 28) {
      if (c.tipo === 'pila') { if (v.bateria > 0.92) continue; v.bateria = 1; }
      else if (c.tipo === 'te') { if (v.vidas >= VIDAS) continue; v.vidas++; }
      else if (v.cosa) continue; else v.cosa = c.tipo;
      this.sucesos.push({ t: 'cosa', id: v.id, x: c.x, y: c.y });
      c.x = -99;
    }
    this.cosas = this.cosas.filter((c) => c.x > 0);

    if (v.fusible < 0) {
      const k = this.fusibles.findIndex((f) => f.en === 'suelo' && Math.hypot(f.x - v.x, f.y - v.y) < 27);
      if (k >= 0) {
        v.fusible = k;
        Object.assign(this.fusibles[k], { en: 'mano', de: v.id });
        this.sucesos.push({ t: 'agarra', id: v.id, x: v.x, y: v.y });
      }
    } else {
      Object.assign(this.fusibles[v.fusible], { x: v.x, y: v.y });
      const i = this.plano.tablero;
      if (Math.hypot(cx(i) - v.x, cy(i) - v.y) < 64) {
        v.poniendo += dt;
        if (v.poniendo > PONER) this.poner(v);
      } else v.poniendo = 0;
    }
    for (const l of this.lamparas) if (l.queda <= 0 && l.espera <= 0 && Math.hypot(l.x - v.x, l.y - v.y) < 30) {
      l.queda = 15;
      this.sucesos.push({ t: 'lampara', x: l.x, y: l.y });
    }
    if (g.queda <= 0 && v.bot && Math.hypot(g.x - v.x, g.y - v.y) < 72 && this.enPiso > g.toco) { g.toco = this.enPiso + 0.8; this.tirar(v.id, 1); }
    this.recordar(v);
  }

  private recordar(v: Vecino): void { v.antes.flash = v.e.flash; v.antes.cosa = v.e.cosa; }

  private andar(v: Vecino, dt: number, k: number): void {
    const e = v.e, m = Math.min(1, Math.hypot(e.mx, e.my)), ang = Math.atan2(e.my, e.mx);
    const tx = m > 0.05 ? Math.cos(ang) * m * PASEO * k : 0, ty = m > 0.05 ? Math.sin(ang) * m * PASEO * k : 0;
    const f = Math.min(1, dt * 13);
    v.vx += (tx - v.vx) * f;
    v.vy += (ty - v.vy) * f;
    const x = v.x, y = v.y;
    this.correr(v, v.vx * dt, v.vy * dt, RADIO, this.plano.solido);
    v.cuenta.pasos += Math.hypot(v.x - x, v.y - y);
    v.suelta += dt;
    let quiere = v.mira;
    if (Math.hypot(e.ax, e.ay) > 0.25) { quiere = Math.atan2(e.ay, e.ax); v.suelta = 0; } else if (m > 0.3 && v.suelta > 0.7) quiere = ang;
    v.mira += entre(quiere, v.mira) * Math.min(1, dt * 15);
  }

  /** Un redondo contra los casilleros, un eje por vez: si choca de un lado, resbala por el otro. */
  correr(o: { x: number; y: number }, dx: number, dy: number, r: number, mapa: Uint8Array): void {
    if (dx) { const n = o.x + dx, b = n + (dx > 0 ? r : -r); if (!mapa[celda(b, o.y - r * 0.8)] && !mapa[celda(b, o.y + r * 0.8)]) o.x = n; else if (Math.abs(dy) < 0.2) this.rodear(o, b, true, r, mapa); }
    if (dy) { const n = o.y + dy, b = n + (dy > 0 ? r : -r); if (!mapa[celda(o.x - r * 0.8, b)] && !mapa[celda(o.x + r * 0.8, b)]) o.y = n; else if (Math.abs(dx) < 0.2) this.rodear(o, b, false, r, mapa); }
  }

  /** Quien empuja contra el marco de una puerta se acomoda solo hacia la abertura. */
  private rodear(o: { x: number; y: number }, b: number, horizontal: boolean, r: number, mapa: Uint8Array): void {
    for (const s of [-1, 1]) {
      const libre = horizontal ? !mapa[celda(b, o.y + s * T * 0.62)] && !mapa[celda(o.x, o.y + s * (r + 2))] : !mapa[celda(o.x + s * T * 0.62, b)] && !mapa[celda(o.x + s * (r + 2), o.y)];
      if (libre) { if (horizontal) o.y += s * 1.4; else o.x += s * 1.4; return; }
    }
  }

  private levantar(v: Vecino, dt: number): void {
    let ayuda = 0, quien = 0;
    for (const o of this.vecinos) if (o !== v && !o.caido && !o.sombra) {
      const cerca = Math.hypot(o.x - v.x, o.y - v.y) < 46;
      const k = this.focos.length ? this.focos.findIndex((_, i) => this.dueno[i] === o.id) : -1;
      if (cerca || (k >= 0 && ilumina(this.plano, this.focos[k], v.x, v.y) > 0.3)) { ayuda++; quien = o.id; }
    }
    v.vuelve = Math.max(0, Math.min(1, v.vuelve + (ayuda ? (dt * (0.7 + 0.3 * ayuda)) / 2 : -dt * 0.15)));
    if (v.vuelve >= 1) {
      Object.assign(v, { caido: false, vuelve: 0, vidas: 2, intocable: 2.5, prendida: true });
      v.bateria = Math.max(v.bateria, 0.35);
      const o = this.vecino(quien);
      if (o) { o.cuenta.levantadas++; o.puntos++; }
      this.sucesos.push({ t: 'vuelve', id: v.id, x: v.x, y: v.y, v: quien });
    }
  }

  private fogonear(v: Vecino): void {
    v.flash = 4.5;
    v.bateria = Math.max(0, v.bateria - 0.22);
    v.cuenta.flashes++;
    this.sucesos.push({ t: 'flash', id: v.id, x: v.x, y: v.y, v: v.mira });
    for (const s of this.sombras) {
      const dx = s.x - v.x, dy = s.y - v.y, d = Math.hypot(dx, dy);
      if (d > 185 || (d > 60 && Math.abs(entre(Math.atan2(dy, dx), v.mira)) > 1.1) || !seVe(this.plano, v.x, v.y, s.x, s.y)) continue;
      if (s.tipo === 'polilla') { s.vida = 0; this.quemar(s, v.id); continue; }
      const k = s.tipo === 'jefe' ? 0.2 : 1.3;
      s.vx += (dx / (d || 1)) * 420 * k;
      s.vy += (dy / (d || 1)) * 420 * k;
      if (s.tipo !== 'jefe') { s.vida -= 0.9; if (s.vida <= 0) this.quemar(s, v.id); }
    }
    for (const o of this.vecinos) if (o.sombra && o.afuera <= 0 && Math.hypot(o.x - v.x, o.y - v.y) < 170 && seVe(this.plano, v.x, v.y, o.x, o.y)) this.chamuscar(o, 0.45, v.id);
  }

  private usar(v: Vecino): void {
    const tipo = v.cosa as Cosa, tira = tipo === 'bengala';
    v.cosa = null;
    this.tiradas.push({ tipo, x: v.x, y: v.y, vx: tira ? Math.cos(v.mira) * 430 : 0, vy: tira ? Math.sin(v.mira) * 430 : 0, a: v.mira, queda: tira ? 10 : 24, de: v.id });
    this.sucesos.push({ t: 'usa', id: v.id, x: v.x, y: v.y });
  }

  soltar(v: Vecino): void {
    if (v.fusible < 0) return;
    const f = this.fusibles[v.fusible];
    Object.assign(f, { en: 'suelo', de: 0, x: v.x, y: v.y });
    v.fusible = -1;
    v.poniendo = 0;
    this.sucesos.push({ t: 'suelta', id: v.id, x: v.x, y: v.y });
  }

  private poner(v: Vecino): void {
    this.fusibles[v.fusible].en = 'puesto';
    this.fusibles[v.fusible].de = v.id;
    v.fusible = -1;
    v.poniendo = 0;
    v.cuenta.fusibles++;
    v.puntos += 2;
    this.puestos++;
    this.ultimo = v.id;
    this.fogonazo = 1.5;
    this.ola = 1 + this.reglas.dificultad + Math.floor(this.vecinos.length / 3);
    this.sucesos.push({ t: 'pone', id: v.id, x: cx(this.plano.tablero), y: cy(this.plano.tablero), v: this.puestos });
    if (this.jefe) { const [x, y] = REFLECTORES[this.puestos - 1]; this.sucesos.push({ t: 'foco', x, y }); }
    if (this.puestos >= this.faltan && !this.jefe) {
      this.arranque = 0;
      this.llegan = 0.6;
      this.sucesos.push({ t: 'arranca', x: cx(this.plano.tablero), y: cy(this.plano.tablero) });
    }
  }

  /** Tiran de la cuerda del generador. Arranca al tercer tirón. */
  tirar(id: number, fuerza: number): void {
    const v = this.vecino(id), g = this.generador;
    if (!v || v.caido || v.sombra || g.queda > 0 || this.fase !== 'busca' || Math.hypot(g.x - v.x, g.y - v.y) > 84) return;
    g.tirones += Math.min(1, 0.5 + fuerza * 0.5);
    this.sucesos.push({ t: 'cuerda', id, x: g.x, y: g.y });
    if (g.tirones < 2.9) return;
    g.tirones = 0;
    g.queda = [70, 52, 42][this.reglas.dificultad];
    v.cuenta.cuerda++;
    v.puntos++;
    this.sucesos.push({ t: 'generador', x: g.x, y: g.y });
  }

  apagarLinterna(id: number): void {
    const v = this.vecino(id);
    if (!v || v.caido || v.sombra) return;
    v.prendida = !v.prendida;
    this.sucesos.push({ t: 'prende', id, x: v.x, y: v.y, v: v.prendida ? 1 : 0 });
  }

  asustar(v: Vecino): void {
    if (v.intocable > 0 || v.caido || v.sombra) return;
    v.vidas--;
    v.cuenta.sustos++;
    v.intocable = 2;
    this.soltar(v);
    if (v.vidas <= 0) { v.caido = true; v.vuelve = 0; this.sucesos.push({ t: 'cae', id: v.id, x: v.x, y: v.y }); }
    else this.sucesos.push({ t: 'susto', id: v.id, x: v.x, y: v.y, v: v.vidas });
  }

  // ───────────────────────── Quien hace de sombra ─────────────────────────

  private alRincon(v: Vecino): void {
    const i = this.rincon(4);
    v.x = cx(i);
    v.y = cy(i);
  }

  private acechar(v: Vecino, dt: number): void {
    if (v.afuera > 0) {
      v.afuera -= dt;
      if (v.afuera <= 0) { this.alRincon(v); v.aguante = 1; }
      return;
    }
    const luz = this.luzEn(v.x, v.y), e = v.e;
    v.flash = Math.max(0, v.flash - dt);
    v.intocable = Math.max(0, v.intocable - dt);
    // Con el botón embiste: medio segundo a toda carrera, para el que se descuida.
    if (e.flash && !v.antes.flash && v.flash <= 0) { v.flash = 3.2; v.intocable = 0.42; this.sucesos.push({ t: 'usa', id: v.id, x: v.x, y: v.y }); }
    this.recordar(v);
    const k = v.intocable > 0 ? 2.4 : luz > 0.2 ? 0.34 : 0.84, m = Math.min(1, Math.hypot(e.mx, e.my)), a = Math.atan2(e.my, e.mx);
    const f = Math.min(1, dt * 9);
    v.vx += ((m > 0.05 ? Math.cos(a) * m * PASEO * k : 0) - v.vx) * f;
    v.vy += ((m > 0.05 ? Math.sin(a) * m * PASEO * k : 0) - v.vy) * f;
    if (m > 0.1) v.mira = a;
    this.correr(v, v.vx * dt, v.vy * dt, RADIO, this.plano.muro);
    if (luz > 0.2) this.chamuscar(v, dt * 0.5 * juntas(luz), this.quienAlumbra(v.x, v.y));
    else v.aguante = Math.min(1, v.aguante + dt * 0.12);
    if (v.afuera > 0) return;
    for (const o of this.vecinos) if (!o.sombra && !o.caido && o.intocable <= 0 && Math.hypot(o.x - v.x, o.y - v.y) < 27) {
      this.asustar(o);
      v.puntos += o.caido ? 2 : 1;
      v.cuenta.quemadas++;
      v.afuera = 2.4;
      return;
    }
  }

  private chamuscar(v: Vecino, cuanto: number, quien: number): void {
    v.aguante -= cuanto;
    if (v.aguante > 0) return;
    v.afuera = 5;
    const o = this.vecino(quien);
    if (o) { o.cuenta.quemadas++; o.puntos++; }
    this.sucesos.push({ t: 'quema', x: v.x, y: v.y, tipo: 'sombra', id: quien });
  }

  // ───────────────────────── Las sombras ─────────────────────────

  private calcularCampos(): void {
    distancias(this.plano, this.vecinos.filter((v) => !v.caido && !v.sombra).map((v) => celda(v.x, v.y)), true, this.campo);
    distancias(this.plano, this.fusibles.filter((f) => f.en === 'suelo').map((f) => celda(f.x, f.y)), true, this.campoFus);
  }

  /** Un casillero oscuro y lejos de todos, para que algo aparezca sin que nadie lo vea nacer. */
  rincon(pasos: number): number {
    let mejor = this.plano.fusibles[0], mide = -1;
    for (let k = 0; k < 26; k++) {
      const i = this.dado(ANCHO * ALTO);
      if (this.plano.solido[i] || this.campo[i] < 0) continue;
      const d = this.campo[i];
      if (d < pasos || this.luzEn(cx(i), cy(i)) > 0) continue;
      const v = Math.min(d, 14) + this.azar() * 6;
      if (v > mide) { mide = v; mejor = i; }
    }
    return mejor;
  }

  nacer(tipo: Bicho, x: number, y: number): void {
    const vida = DURA[tipo] * [0.8, 1, 1.25][this.reglas.dificultad] * (tipo === 'jefe' ? 1 : 1 + this.piso * 0.06);
    this.sombras.push({ id: ++this.serie, tipo, x, y, vx: 0, vy: 0, vida, tope: vida, luz: 0, nace: tipo === 'jefe' ? 2 : 1.1, edad: 0, fase: this.azar() * 9, lleva: tipo === 'ladrona' ? -1 : 0, huye: 0 });
    this.sucesos.push({ t: 'nace', x, y, tipo });
  }

  /** Cuándo y qué manda la oscuridad: más con el tiempo, con cada fusible puesto y con más gente. */
  private mandar(dt: number): void {
    this.llegan -= dt;
    if (this.llegan > 0) return;
    const gente = this.vecinos.filter((v) => !v.sombra).length, p = this.piso, dif = this.reglas.dificultad;
    const cuantas = this.sombras.filter((s) => s.tipo !== 'jefe').length;
    const apuro = Math.min(1, this.enPiso / 150);
    let tope = 2 + gente * (0.8 + dif * 0.5) + p * 0.8 + apuro * 3 + this.puestos;
    let cada = Math.max(0.7, ([7.5, 5.6, 4.4][dif] - p * 0.4 - apuro * 1.6) / (0.55 + gente * 0.45));
    if (this.reglas.modo === 'sombra') { tope = 2; cada = 9; }
    // Mientras levanta la luz vienen todas juntas: es el final de cada piso.
    if (this.arranque >= 0) { tope = 5 + gente * (1.7 + dif * 0.8) + p; cada = Math.max(0.22, [2, 1.45, 1.1][dif] / (0.5 + gente * 0.5)); }
    if (this.ola > 0) { this.ola--; cada = 0.8; tope += 3; }
    this.llegan = cada * (0.75 + this.azar() * 0.5);
    if (cuantas >= tope) return;
    const hay = (t: Bicho) => this.sombras.filter((s) => s.tipo === t).length;
    const r = this.azar();
    let tipo: Bicho = 'sombra';
    if (this.reglas.modo === 'juntos') {
      if (p >= 1 && r < 0.22 && hay('polilla') < 1 + gente / 3) tipo = 'polilla';
      else if (p >= 2 && r < 0.42 && !hay('ladrona') && this.fusibles.some((f) => f.en === 'suelo') && this.enPiso > 18) tipo = 'ladrona';
      else if (p >= 3 && r < 0.58 && hay('ropero') < 1 + dif) tipo = 'ropero';
    }
    const i = this.rincon(this.arranque >= 0 ? 5 : 6);
    this.nacer(tipo, cx(i), cy(i));
  }

  private quemar(s: Sombra, quien: number): void {
    const v = this.vecino(quien);
    if (v) { v.cuenta.quemadas++; if (s.tipo === 'ropero') v.puntos++; }
    if (s.tipo === 'ladrona' && s.lleva >= 0) { const f = this.fusibles[s.lleva]; if (f.en === 'robado') Object.assign(f, { en: 'suelo', de: 0, x: s.x, y: s.y }); }
    this.sucesos.push({ t: 'quema', x: s.x, y: s.y, tipo: s.tipo, id: quien });
  }

  private quienAlumbra(x: number, y: number): number {
    for (let i = 0; i < this.focos.length; i++) if (this.dueno[i] && ilumina(this.plano, this.focos[i], x, y) > 0.2) return this.dueno[i];
    return 0;
  }

  private mover(s: Sombra, dt: number): void {
    s.edad += dt;
    if (s.nace > 0) { s.nace -= dt; return; }
    if (s.tipo === 'polilla') { this.volar(s, dt); return; }
    const luz = s.luz = this.luzEn(s.x, s.y), jefe = s.tipo === 'jefe';
    // Un ropero aguanta la luz de uno solo: lo frena, pero hacen falta dos para quemarlo.
    const solos = this.vecinos.length === 1, hiere = jefe || s.tipo === 'ropero' ? (luz > (solos ? 0.2 : 1.2) ? juntas(luz) * 0.8 : 0) : luz > 0.2 ? juntas(luz) : 0;
    if (hiere > 0) {
      s.vida -= hiere * dt * (jefe ? 2.6 : 1);
      if (jefe) {
        // Al jefe no se lo termina con linternas: cada tercio pide un fusible más.
        const piso = s.tope * (1 - this.puestos / this.faltan);
        if (s.vida <= piso) {
          s.vida = piso;
          // Acorralado y sin que le puedan sacar más, se escurre a la otra punta: si no, taparía el tablero para siempre.
          if (piso > 0 && (s.lleva += dt) > 1.6) {
            const i = this.rincon(9);
            this.sucesos.push({ t: 'golpejefe', x: s.x, y: s.y, tipo: 'jefe' });
            Object.assign(s, { x: cx(i), y: cy(i), vx: 0, vy: 0, lleva: 0, nace: 2.2 });
            return;
          }
        }
        if (s.vida <= 0) { this.quemar(s, this.quienAlumbra(s.x, s.y)); this.prender(); return; }
      } else if (s.vida <= 0) { this.quemar(s, this.quienAlumbra(s.x, s.y)); return; }
    } else if (!jefe) s.vida = Math.min(s.tope, s.vida + dt * 0.18);
    const roce = Math.max(0, 1 - dt * 7);
    s.vx *= roce;
    s.vy *= roce;
    let tx = 0, ty = 0;
    if (luz <= 0.2 || (jefe && hiere <= 0)) {
      const [x, y] = this.rumbo(s), v = PRISA[s.tipo] * [0.82, 1, 1.2][this.reglas.dificultad] * (1 + this.piso * 0.05) * (0.92 + 0.16 * Math.sin(s.fase + s.edad * 2));
      tx = x * v;
      ty = y * v;
    }
    this.correr(s, (tx + s.vx) * dt, (ty + s.vy) * dt, jefe ? 26 : 11, this.plano.muro);
    // Entre ellas se empujan: si no, terminan todas en el mismo punto y parecen una sola.
    for (const o of this.sombras) if (o !== s && o.tipo !== 'polilla') {
      const dx = s.x - o.x, dy = s.y - o.y, d = Math.hypot(dx, dy), min = jefe || o.tipo === 'jefe' ? 48 : 24;
      if (d > 0 && d < min && !jefe) this.correr(s, (dx / d) * (min - d) * 0.12, (dy / d) * (min - d) * 0.12, 11, this.plano.muro);
    }
    if (jefe) this.apagon(s, dt);
    if (s.tipo === 'ladrona') { this.robar(s, dt); return; }
    if (luz > 0.2 && !jefe) return;
    for (const v of this.vecinos) if (!v.sombra && !v.caido && v.intocable <= 0 && Math.hypot(v.x - s.x, v.y - s.y) < (jefe ? 58 : s.tipo === 'ropero' ? 30 : 23)) {
      this.asustar(v);
      if (s.tipo === 'sombra') { s.vida = 0; return; }
      const d = Math.hypot(v.x - s.x, v.y - s.y) || 1;
      s.vx -= ((v.x - s.x) / d) * 300;
      s.vy -= ((v.y - s.y) / d) * 300;
      return;
    }
  }

  /** Para dónde va: derecho si ya lo ve cerca; si no, por el camino más corto. */
  private rumbo(s: Sombra): [number, number] {
    const campo = s.tipo === 'ladrona' ? this.campoFus : this.campo, i = celda(s.x, s.y);
    if (s.tipo === 'ladrona' && s.lleva >= 0) return this.hacia(s, s.huye);
    if (s.tipo !== 'ladrona') {
      let cerca: Vecino | null = null, d0 = 130;
      for (const v of this.vecinos) if (!v.caido && !v.sombra) { const d = Math.hypot(v.x - s.x, v.y - s.y); if (d < d0) { d0 = d; cerca = v; } }
      if (cerca && seVe(this.plano, s.x, s.y, cerca.x, cerca.y)) return [(cerca.x - s.x) / (d0 || 1), (cerca.y - s.y) / (d0 || 1)];
    } else if (campo[i] === 0) {
      const f = this.fusibles.find((o) => o.en === 'suelo' && celda(o.x, o.y) === i);
      if (f) { const d = Math.hypot(f.x - s.x, f.y - s.y) || 1; return [(f.x - s.x) / d, (f.y - s.y) / d]; }
    }
    return bajar(campo, this.plano.muro, s.x, s.y);
  }

  private hacia(s: Sombra, meta: number): [number, number] {
    return bajar(distancias(this.plano, [meta], true, LIBRE), this.plano.muro, s.x, s.y);
  }

  private robar(s: Sombra, dt: number): void {
    if (s.lleva < 0) {
      const k = this.fusibles.findIndex((f) => f.en === 'suelo' && Math.hypot(f.x - s.x, f.y - s.y) < 20);
      if (k < 0) { if (this.campoFus[celda(s.x, s.y)] < 0) s.vida = 0; return; }
      s.lleva = k;
      s.huye = this.rincon(9);
      s.edad = 0;
      Object.assign(this.fusibles[k], { en: 'robado', de: -s.id });
      this.sucesos.push({ t: 'roba', x: s.x, y: s.y, tipo: 'ladrona' });
      return;
    }
    const f = this.fusibles[s.lleva];
    f.x = s.x;
    f.y = s.y;
    if (celda(s.x, s.y) !== s.huye && s.edad < 14) return;
    Object.assign(f, { en: 'suelo', de: 0 });
    s.lleva = -1;
    s.vida = 0;
    void dt;
  }

  private volar(s: Sombra, dt: number): void {
    if (s.lleva) {
      const v = this.vecino(s.lleva);
      if (!v || v.caido || !v.prendida) { s.lleva = 0; s.huye = 3; return; }
      s.x += (v.x + Math.cos(v.mira) * 16 - s.x) * Math.min(1, dt * 12);
      s.y += (v.y - 6 + Math.sin(v.mira) * 16 - s.y) * Math.min(1, dt * 12);
      return;
    }
    s.huye = Math.max(0, s.huye - dt);
    let meta: Vecino | null = null, d0 = 620;
    if (!s.huye) for (const v of this.vecinos) if (v.prendida && !v.caido && !v.sombra && v.polillas < 2) { const d = Math.hypot(v.x - s.x, v.y - s.y); if (d < d0) { d0 = d; meta = v; } }
    const a = meta ? Math.atan2(meta.y - s.y, meta.x - s.x) + Math.sin(s.edad * 3.1 + s.fase) * 0.9 : s.fase + s.edad * 0.7;
    s.x = Math.max(60, Math.min(1220, s.x + Math.cos(a) * PRISA.polilla * dt));
    s.y = Math.max(95, Math.min(670, s.y + Math.sin(a) * PRISA.polilla * dt));
    for (const c of this.tiradas) if (c.tipo === 'bengala' && Math.hypot(c.x - s.x, c.y - s.y) < 40) { s.vida = 0; this.quemar(s, c.de); return; }
    if (meta && d0 < 24) { s.lleva = meta.id; meta.polillas++; this.sucesos.push({ t: 'polilla', id: meta.id, x: s.x, y: s.y }); }
  }

  /** El Apagón: por donde pasa se apaga todo, y cada tanto se le desprenden sombras. */
  private apagon(s: Sombra, dt: number): void {
    for (const l of this.lamparas) if (l.queda > 0 && Math.hypot(l.x - s.x, l.y - s.y) < 95) { l.queda = 0; l.espera = 14; }
    if (this.generador.queda > 0 && Math.hypot(this.generador.x - s.x, this.generador.y - s.y) < 105) this.generador.queda = 0;
    s.huye -= dt;
    if (s.huye > 0) return;
    s.huye = Math.max(3, 7.5 - this.puestos * 0.7 - this.reglas.dificultad * 0.6);
    const cuantas = Math.round(1 + this.puestos * Math.min(1, this.vecinos.length / 4));
    for (let i = 0; i < cuantas; i++) {
      const a = this.azar() * Math.PI * 2;
      this.nacer('sombra', s.x + Math.cos(a) * 60, s.y + Math.sin(a) * 60);
      Object.assign(this.sombras[this.sombras.length - 1], { vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, nace: 0.4 });
    }
    this.sucesos.push({ t: 'golpejefe', x: s.x, y: s.y, tipo: 'jefe' });
  }

  // ───────────────────────── La casa ─────────────────────────

  private casa(dt: number): void {
    for (const l of this.lamparas) {
      if (l.queda > 0) { l.queda -= dt; if (l.queda <= 0) l.espera = 20; } else l.espera = Math.max(0, l.espera - dt);
    }
    const g = this.generador;
    if (g.queda > 0) {
      const antes = g.queda;
      g.queda = Math.max(0, g.queda - dt);
      if (antes > 6 && g.queda <= 6) this.sucesos.push({ t: 'tose', x: g.x, y: g.y });
    } else g.tirones = Math.max(0, g.tirones - dt * 0.35);
    for (const c of this.tiradas) {
      c.queda -= dt;
      if (c.vx || c.vy) {
        const x = c.x, y = c.y;
        this.correr(c, c.vx * dt, c.vy * dt, 5, this.plano.tapa);
        if (Math.abs(c.x - x) < 0.01) c.vx *= -0.4;
        if (Math.abs(c.y - y) < 0.01) c.vy *= -0.4;
        const k = Math.max(0, 1 - dt * 2.6);
        c.vx = Math.abs(c.vx) < 6 ? 0 : c.vx * k;
        c.vy = Math.abs(c.vy) < 6 ? 0 : c.vy * k;
      }
    }
    this.tiradas = this.tiradas.filter((c) => c.queda > 0);
    this.repone -= dt;
    if (this.repone <= 0) {
      this.repone = 20;
      const libres = this.plano.cosas.filter((i) => !this.cosas.some((c) => celda(c.x, c.y) === i));
      if (libres.length && this.cosas.length < 4) { const i = libres[this.dado(libres.length)]; this.cosas.push({ tipo: this.cosaAlAzar(), x: cx(i), y: cy(i) }); }
    }
  }

  private maullar(g: Gato, dt: number): void {
    const luz = this.luzEn(g.x, g.y);
    let quien: Vecino | null = null;
    for (const v of this.vecinos) if (!v.caido && !v.sombra && Math.hypot(v.x - g.x, v.y - g.y) < 48) quien = v;
    if (quien) {
      if (g.espera <= 0) g.mimo += dt;
      if (g.mimo > 1.1) { g.mimo = 0; g.espera = 9; quien.cuenta.gato++; this.sucesos.push({ t: 'mimo', id: quien.id, x: g.x, y: g.y }); }
    } else g.mimo = 0;
    g.espera -= dt;
    if (quien || luz > 0.2) return;
    if (g.meta < 0 || celda(g.x, g.y) === g.meta) { if (this.azar() < dt * 0.4) g.meta = this.rincon(0); return; }
    const [x, y] = bajar(distancias(this.plano, [g.meta], false, LIBRE), this.plano.solido, g.x, g.y);
    if (x) g.giro = Math.sign(x);
    this.correr(g, x * 74 * dt, y * 74 * dt, 8, this.plano.solido);
  }

  /** Los vecinos no se enciman. */
  private acomodar(): void {
    const v = this.vecinos;
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
      if (v[i].sombra || v[j].sombra) continue;
      const dx = v[i].x - v[j].x, dy = v[i].y - v[j].y, d = Math.hypot(dx, dy) || 1;
      if (d >= 22) continue;
      const k = ((22 - d) / d) * 0.25;
      this.correr(v[i], dx * k, dy * k, RADIO, this.plano.solido);
      this.correr(v[j], -dx * k, -dy * k, RADIO, this.plano.solido);
    }
  }
}

/** Dónde están los reflectores grandes de la azotea. */
export const REFLECTORES: readonly [number, number][] = [[70, 105], [1210, 105], [1210, 650], [70, 650], [640, 660], [640, 105]];
const LIBRE = new Int16Array(ANCHO * ALTO);

/** Dos linternas juntas queman más del doble que una: conviene ayudarse. */
export function juntas(luz: number): number { return luz <= 1 ? luz : 1 + (luz - 1) * 1.7; }

/** El paso siguiente cuesta abajo por un mapa de distancias, sin cortar esquinas. */
export function bajar(campo: Int16Array, cerrado: Uint8Array, x: number, y: number): [number, number] {
  const i = celda(x, y), aca = campo[i];
  let mejor = i, mide = aca < 0 ? 32000 : aca;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const j = i + b * ANCHO + a, d = campo[j];
    if (d === undefined || d < 0 || cerrado[j] || (a && b && (cerrado[i + a] || cerrado[i + b * ANCHO]))) continue;
    const c = d + (a && b ? 0.4 : 0);
    if (c < mide) { mide = c; mejor = j; }
  }
  const dx = cx(mejor) - x, dy = cy(mejor) - y, d = Math.hypot(dx, dy);
  return d < 2 ? [0, 0] : [dx / d, dy / d];
}
