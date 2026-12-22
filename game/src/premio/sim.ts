/**
 * La carrera, sin nada de dibujo: corre igual en la pared, en un test o en una prueba de balance.
 * Todo vive en coordenadas de ruta: metros recorridos (s) y metros a la izquierda del eje (d).
 */
import { AUTOS, type Auto } from './autos.ts';

export interface Franja { tipo: 'empuje' | 'rampa'; s: number; d: number; largo: number; medio: number }
export type Sorpresa = 'llamas' | 'tren' | 'aguacero' | 'viento';
/** Lo que la carrera necesita saber del circuito. */
export interface Ruta {
  largo: number;
  /** Medio ancho del asfalto. */
  medio: number;
  /** A cuántos metros del eje está el guardarraíl. */
  muro: number;
  /** Curvatura en [s], en 1/metros: positiva si dobla a la izquierda. */
  curva(s: number): number;
  franjas: Franja[];
  /** Qué pasa una vez por vuelta, y a qué altura de la ruta. */
  sorpresa: Sorpresa;
  donde: number;
}

/** Lo que manda cada celular: el volante (-1 es todo a la derecha) y su único botón. */
export interface Mando { giro: number; boton: boolean }

export interface Corredor {
  id: number;
  auto: number;
  bot: boolean;
  s: number; d: number;
  /** Velocidad, en m/s; rumbo respecto de la ruta y cuánto está doblando, positivos a la izquierda. */
  v: number; rumbo: number; giro: number;
  /** Cuánto cruzó la cola, en radianes: es lo que se ve, no cambia por dónde va. */
  cola: number;
  /** El turbo que lleva juntado mientras aprieta, de 0 a 1, y los segundos que le quedan del que soltó. */
  carga: number; turbo: number;
  derrapa: boolean; afuera: boolean; frena: boolean;
  /** Segundos de trompo, y segundos que sigue tocado después de un golpe. */
  trompo: number; tocado: number;
  /** En el aire: altura y velocidad con que sube o baja. */
  alto: number; sube: number;
  /** Cuánto lo chupa el de adelante, de 0 a 1. */
  chupa: number;
  vuelta: number;
  /** Hora de llegada, o null si sigue corriendo. */
  llego: number | null;
  mejor: number | null; desde: number;
  /** Hace cuánto aprieta el botón, y hace cuánto tocó bocina. */
  aprieta: number; bocina: number;
  /** Para los bots: lo bueno que es (0 a 1) y su manía de carril. */
  mano: number; carril: number;
  cuenta: Cuenta;
}
/** Lo que hizo cada uno, para el título que se lleva al final. */
export interface Cuenta { derrape: number; turbos: number; golpes: number; muros: number; chupada: number; aire: number; llamas: number; bocinas: number; banquina: number; trompos: number }

/** Lo que se cruza en la ruta: llamas, cubiertas que tira la tribuna, charcos y el tren. */
export interface Cosa { id: number; tipo: 'llama' | 'cubierta' | 'charco'; s: number; d: number; vs: number; vd: number; radio: number; /** Segundos que le quedan. */ vida: number; pego: boolean }

export type Suceso =
  | { t: 'muro'; id: number; fuerza: number } | { t: 'choque'; id: number; otro: number; fuerza: number }
  | { t: 'empuje'; id: number } | { t: 'salta'; id: number } | { t: 'cae'; id: number; fuerza: number }
  | { t: 'turbo'; id: number; nivel: number } | { t: 'listo'; id: number; nivel: number } | { t: 'bocina'; id: number }
  | { t: 'largada'; id: number; bien: boolean }
  | { t: 'cosa'; id: number; tipo: Cosa['tipo'] } | { t: 'barrera'; id: number }
  | { t: 'vuelta'; id: number; vuelta: number; tiempo: number; mejor: boolean } | { t: 'llega'; id: number; puesto: number }
  | { t: 'aviso'; que: Sorpresa; lado: number } | { t: 'empieza'; que: Sorpresa; lado: number } | { t: 'termina'; que: Sorpresa }
  | { t: 'tira'; id: number; de: number } | { t: 'alienta'; id: number; de: number };

export type Fase = 'grilla' | 'cuenta' | 'corre' | 'fin';

export const REGLAS = {
  tope: 60, pique: 15, freno: 38,
  /** Aceleración de costado que aguanta antes de irse de trompa. */
  agarre: 27, volante: 1.5,
  /** Cuánto de la curva toma el auto solo. Con 1 no haría falta doblar. */
  sola: 0.4, ayuda: 0.55, borde: 0.65,
  /** Derrapando dobla esto de más y corre esto de menos. */
  derrapeAgarre: 2.1, derrapeTope: 0.9, derrapeDesde: 18,
  /** El turbo: cuánto se junta por segundo doblando y derecho, qué tan lleno está cada nivel y cuánto dura. */
  cargaCurva: 0.62, cargaRecta: 0.26, niveles: [0.3, 0.62, 0.96], dura: [0.75, 1.35, 2.2], turboTope: 1.27, turboPique: 2.3,
  /** Un toque más corto que esto es la bocina. */
  toque: 0.2,
  empujeDura: 1.25, gravedad: 19,
  /** Lo que gana el que quedó lejos del primero. */
  alcance: 0.1, alcanceDesde: 25, alcanceLleno: 180,
  chupada: 0.07, chupadaDesde: 3, chupadaHasta: 26, chupadaAncho: 1.7,
  /** Un bot que se escapa del mejor de los que juegan afloja hasta este tanto. */
  afloja: 0.16, aflojaDesde: 8, aflojaLleno: 80,
  animo: 0.72, levanta: 26,
  cuenta: 3,
} as const;
/** Cuántos metros antes se avisa la sorpresa, y cuánto dura cada una. */
export const SORPRESA = { aviso: 330, llamas: 9, tren: 5.2, aguacero: 11, viento: 7 } as const;
/** Lo que tarda la tribuna en poder hacer otra cosa. */
export const TRIBUNA = 4;

export const PASO = 1 / 60;
const tope = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** El dado de la carrera: con la misma semilla sale la misma. */
export function dado(semilla: number): () => number {
  let a = semilla | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Carrera {
  readonly gente: Corredor[] = [];
  readonly mandos = new Map<number, Mando>();
  readonly cosas: Cosa[] = [];
  readonly sucesos: Suceso[] = [];
  readonly ruta: Ruta;
  readonly vueltas: number;
  fase: Fase = 'grilla';
  /** Segundos desde la largada; negativo en la cuenta regresiva. */
  reloj: number = -REGLAS.cuenta;
  /** La sorpresa de esta vuelta: para qué lado va, cuánto lleva desde que se avisó y si ya empezó. */
  sorpresa: { que: Sorpresa; lado: number; t: number; viva: boolean } | null = null;
  /** Por dónde va la trompa del tren, en metros a la izquierda del eje; fuera de escena, null. */
  tren: number | null = null;
  private readonly azar: () => number;
  private vistas = 0;
  private llegados = 0;
  private numero = 1;
  private readonly tribuna = new Map<number, number>();

  constructor(ruta: Ruta, vueltas: number, quienes: { id: number; auto: number; bot: boolean }[], semilla = 1) {
    this.ruta = ruta;
    this.vueltas = vueltas;
    this.azar = dado(semilla);
    quienes.forEach((q, i) => {
      this.gente.push({
        id: q.id, auto: q.auto, bot: q.bot, s: -8 - Math.floor(i / 2) * 10.5 - (i % 2) * 4, d: (i % 2 ? -1 : 1) * ruta.medio * 0.46,
        v: 0, rumbo: 0, giro: 0, cola: 0, carga: 0, turbo: 0, derrapa: false, afuera: false, frena: false, trompo: 0, tocado: 0, alto: 0, sube: 0, chupa: 0,
        vuelta: 0, llego: null, mejor: null, desde: 0, aprieta: 0, bocina: 9, mano: 0.35 + this.azar() * 0.6, carril: this.azar() - 0.5,
        cuenta: { derrape: 0, turbos: 0, golpes: 0, muros: 0, chupada: 0, aire: 0, llamas: 0, bocinas: 0, banquina: 0, trompos: 0 },
      });
      this.mandos.set(q.id, { giro: 0, boton: false });
    });
  }

  de(id: number): Corredor | undefined { return this.gente.find((c) => c.id === id); }
  largar(): void { if (this.fase === 'grilla') this.fase = 'cuenta'; }

  /** Del primero al último. */
  orden(): Corredor[] {
    const k = (c: Corredor) => (c.llego !== null ? 1e9 - c.llego : c.s);
    return this.gente.slice().sort((a, b) => k(b) - k(a));
  }

  /** Alguien que llegó tarde agarra el volante de uno que venía manejando solo, en el lugar en que esté. */
  relevar(bot: number, id: number): boolean {
    const c = this.de(bot);
    if (!c || !c.bot || c.llego !== null || this.de(id)) return false;
    c.id = id;
    c.bot = false;
    c.carga = c.aprieta = 0;
    this.mandos.delete(bot);
    this.mandos.set(id, { giro: 0, boton: false });
    return true;
  }

  /** Se termina acá: los que faltan quedan en el orden en que venían, con la hora a la que hubieran llegado. */
  cortar(): void {
    for (const c of this.orden()) if (c.llego === null) c.llego = this.reloj + Math.max(0.1, (this.vueltas * this.ruta.largo - c.s) / (REGLAS.tope * 0.8));
    this.fase = 'fin';
  }

  /** Alguien que no está corriendo se mete igual: alienta a uno, o le tira una cubierta adelante. Devuelve si pudo. */
  meterse(de: number, a: number, que: 'alienta' | 'tira'): boolean {
    const c = this.de(a), yo = this.de(de);
    if (this.fase !== 'corre' || !c || c.llego !== null || (yo && yo.llego === null) || this.reloj - (this.tribuna.get(de) ?? -99) < TRIBUNA) return false;
    this.tribuna.set(de, this.reloj);
    if (que === 'alienta') c.turbo = Math.max(c.turbo, 0.9);
    else this.cosa('cubierta', c.s + Math.max(38, c.v * 1.5), tope(c.d + (this.azar() - 0.5) * 7, -this.ruta.medio, this.ruta.medio), 0.95, 9, -4, (this.azar() - 0.5) * 3);
    this.sucesos.push({ t: que, id: a, de });
    return true;
  }

  private cosa(tipo: Cosa['tipo'], s: number, d: number, radio: number, vida: number, vs = 0, vd = 0): void {
    if (this.cosas.length < 14) this.cosas.push({ id: this.numero++, tipo, s, d, vs, vd, radio, vida, pego: false });
  }

  paso(): void {
    if (this.fase === 'grilla' || this.fase === 'fin') return;
    this.reloj += PASO;
    const largo = this.fase === 'cuenta';
    if (largo) {
      this.largada();
      if (this.reloj < 0) return;
      this.fase = 'corre';
    }
    const punta = Math.max(...this.gente.map((c) => c.s)), persona = Math.max(-Infinity, ...this.gente.filter((c) => !c.bot).map((c) => c.s));
    this.sorprender(punta);
    this.chupar();
    for (const c of this.gente) {
      const m = this.mandos.get(c.id)!;
      if (c.bot) this.manejar(c, m);
      this.boton(c, m);
      this.mover(c, m, punta, persona);
    }
    this.chocar();
    this.cruzar();
    for (const c of this.gente) this.contar(c);
    if (this.llegados === this.gente.length) this.fase = 'fin';
  }

  /** La largada: quien aprieta justo cuando dice «ya» sale con turbo; quien se queda acelerando desde antes, ahogado. */
  private largada(): void {
    for (const c of this.gente) {
      const m = this.mandos.get(c.id)!;
      if (c.bot) m.boton = this.reloj > -0.3 * (1.6 - c.mano) && c.mano > 0.5;
      if (m.boton) c.aprieta += PASO; else c.aprieta = 0;
      if (this.reloj < 0) continue;
      if (c.aprieta > 0 && c.aprieta < 0.42) { c.turbo = 1.1; this.sucesos.push({ t: 'largada', id: c.id, bien: true }); }
      else if (c.aprieta > 1.1) { c.tocado = 1.1; this.sucesos.push({ t: 'largada', id: c.id, bien: false }); }
      c.aprieta = 0;
      c.carga = 0;
    }
  }

  /** El único botón. Apretado carga turbo (doblando, además derrapa); al soltar, sale. Un toquecito es la bocina. */
  private boton(c: Corredor, m: Mando): void {
    const a = AUTOS[c.auto];
    c.bocina += PASO;
    const puede = c.llego === null && c.trompo <= 0;
    if (m.boton && puede) {
      c.aprieta += PASO;
      if (c.aprieta < REGLAS.toque) return;
      const antes = nivelDe(c.carga);
      c.derrapa = !c.afuera && c.alto <= 0 && c.v > REGLAS.derrapeDesde && (c.derrapa || Math.abs(c.giro) > 0.22);
      c.carga = Math.min(1, c.carga + (c.derrapa ? REGLAS.cargaCurva : REGLAS.cargaRecta) * a.carga * PASO);
      if (nivelDe(c.carga) > antes) this.sucesos.push({ t: 'listo', id: c.id, nivel: nivelDe(c.carga) });
      return;
    }
    if (c.aprieta > 0) {
      const nivel = nivelDe(c.carga);
      if (puede && nivel > 0) {
        c.turbo = Math.max(c.turbo, REGLAS.dura[nivel - 1]);
        c.cuenta.turbos++;
        this.sucesos.push({ t: 'turbo', id: c.id, nivel });
      } else if (c.aprieta <= REGLAS.toque && c.bocina > 0.5) this.tocar(c);
    }
    c.aprieta = c.carga = 0;
    c.derrapa = false;
  }

  /** La bocina no es de adorno: corre a las llamas que tenga adelante. */
  tocar(c: Corredor): void {
    c.bocina = 0;
    c.cuenta.bocinas++;
    this.sucesos.push({ t: 'bocina', id: c.id });
    for (const o of this.cosas) if (o.tipo === 'llama' && !o.pego && o.s - c.s > 0 && o.s - c.s < 95) o.vd = Math.sign(o.vd || 1) * 9.5;
  }

  private mover(c: Corredor, m: Mando, punta: number, persona: number): void {
    const { ruta } = this, R = REGLAS, a = AUTOS[c.auto], fin = c.llego !== null, k = ruta.curva(c.s);
    const llueve = this.sorpresa?.que === 'aguacero' && this.sorpresa.viva;
    // El volante ya trae parte de lo que pide la curva: soltar la palanca no cruza el auto.
    const inclina = c.bot ? 0 : ((k * c.v * (1 - R.sola)) / R.volante) * R.ayuda;
    // Cerca del borde, yéndose para afuera, el auto tira solo hacia el asfalto: salirse cuesta, pero hay que buscarlo.
    const lado = Math.sign(c.d), yendose = Math.max(0, Math.sin(c.rumbo) * lado);
    const borde = c.bot ? 0 : -lado * tope((Math.abs(c.d) - (ruta.medio - 2.5)) / 2.5, 0, 1) * Math.min(1, yendose * 6 + 0.25) * R.borde;
    const quiere = fin ? tope(-c.d * 0.1 - c.rumbo * 2, -1, 1) : tope(m.giro + inclina + borde, -1, 1);
    c.giro += (quiere - c.giro) * Math.min(1, PASO * 13);
    c.afuera = Math.abs(c.d) > ruta.medio + 0.3;
    c.frena = false;
    c.turbo = Math.max(0, c.turbo - PASO);
    c.tocado = Math.max(0, c.tocado - PASO);
    c.cola += ((c.derrapa ? tope(c.giro * 2, -1, 1) * 0.5 : 0) - c.cola) * Math.min(1, PASO * 5);
    if (c.derrapa) c.cuenta.derrape += PASO;
    if (c.afuera && !fin) c.cuenta.banquina += PASO;

    let max = R.tope * a.tope * (c.derrapa ? R.derrapeTope : 1) * (1 + R.chupada * a.chupada * c.chupa);
    if (c.afuera) max *= a.tierra;
    if (c.turbo > 0) max *= R.turboTope;
    else if (c.aprieta > R.toque && !c.derrapa) max *= 0.94;
    max *= 1 + R.alcance * tope((punta - c.s - R.alcanceDesde) / (R.alcanceLleno - R.alcanceDesde), 0, 1);
    // El bot que se escapa afloja: la carrera se define entre la gente.
    if (c.bot && persona > -Infinity) max *= 1 - R.afloja * tope((c.s - persona - R.aflojaDesde) / (R.aflojaLleno - R.aflojaDesde), 0, 1);
    if (c.tocado > 0) max *= 0.74;
    if (fin) max *= 0.42;
    this.franjas(c);
    const vuela = c.alto > 0;
    if (c.trompo > 0) {
      c.trompo -= PASO;
      c.rumbo += PASO * 9 * Math.sign(c.rumbo || 1);
      c.v *= 1 - PASO * 1.6;
      if (c.trompo <= 0) c.rumbo = 0;
    } else if (vuela) { /* En el aire sigue con lo que traía. */ }
    else if (!fin && !c.afuera && this.rapido(c, (c.bot ? 0.66 + c.mano * 0.1 : R.animo) * a.agarre * (c.derrapa ? R.derrapeAgarre : 1) * (llueve ? 0.8 : 1), R.levanta / R.freno)) {
      // Nadie se come el muro por no encontrar el freno: no hay. El auto levanta solo antes de la curva; derrapando, mucho menos.
      c.v = Math.max(0, c.v - R.levanta * PASO);
      c.frena = true;
    } else if (c.v < max) c.v += R.pique * a.pique * (c.turbo > 0 ? R.turboPique : 1) * (1 - c.v / max) * PASO + 0.6 * PASO;
    else c.v -= (c.v - max) * (c.afuera ? 2.2 : 0.8) * PASO;

    if (c.trompo <= 0) {
      const agarre = R.agarre * a.agarre * (c.afuera ? 0.55 : 1) * (c.derrapa ? R.derrapeAgarre : 1) * (llueve ? 0.8 : 1);
      const limite = agarre / Math.max(c.v, 9);
      const dobla = vuela ? k * c.v : tope(c.giro * R.volante * a.volante, -limite, limite) + k * c.v * R.sola;
      c.rumbo = tope(c.rumbo + (dobla - k * c.v) * PASO, -1.1, 1.1);
      c.rumbo -= c.rumbo * Math.min(1, PASO * 0.9) * (1 - Math.abs(c.giro));
    }
    const avanza = c.trompo > 0 ? c.v : c.v * Math.cos(c.rumbo);
    c.s += (avanza / Math.max(0.4, 1 - c.d * k)) * PASO;
    if (c.trompo <= 0) c.d += c.v * Math.sin(c.rumbo) * PASO;
    // Las ráfagas corren a todos para el mismo lado; al que pesa menos y al que es más alto, más.
    if (this.sorpresa?.que === 'viento' && this.sorpresa.viva && !fin) c.d += this.sorpresa.lado * (2.1 + 1.5 * Math.sin(this.sorpresa.t * 5)) * (a.id === 'mudanza' || a.id === 'moto' ? 1.25 : 1) * PASO;

    if (Math.abs(c.d) > ruta.muro) {
      const l = Math.sign(c.d), contra = Math.max(0, Math.sin(c.rumbo) * l) * c.v;
      c.d = l * ruta.muro;
      c.rumbo = -c.rumbo * 0.35 - l * 0.04;
      c.v *= 1 - Math.min(0.55, 0.12 + contra * 0.05);
      if (contra > 1.5) {
        this.sucesos.push({ t: 'muro', id: c.id, fuerza: Math.min(1, contra / 14) });
        c.tocado = Math.max(c.tocado, 1.6);
        c.cuenta.muros++;
        this.soltar(c);
      }
      if (contra > 14) this.trompo(c, 0.8);
    }
  }

  /** Un golpe hace perder lo que se venía cargando. */
  private soltar(c: Corredor): void { c.carga = 0; c.turbo = Math.min(c.turbo, 0.2); }
  private trompo(c: Corredor, t: number): void { if (c.trompo <= 0) c.cuenta.trompos++; c.trompo = Math.max(c.trompo, t); this.soltar(c); }

  /** Lo pintado en la ruta: la flecha empuja y la rampa tira el auto al aire. */
  private franjas(c: Corredor): void {
    if (c.alto > 0) {
      c.sube -= REGLAS.gravedad * PASO;
      c.alto += c.sube * PASO;
      c.cuenta.aire += PASO;
      if (c.alto > 0) return;
      this.sucesos.push({ t: 'cae', id: c.id, fuerza: tope(-c.sube / 12, 0, 1) });
      c.alto = c.sube = 0;
      if (!c.afuera) c.turbo = Math.max(c.turbo, 0.5);
      return;
    }
    if (c.llego !== null || c.trompo > 0) return;
    const L = this.ruta.largo, en = ((c.s % L) + L) % L;
    for (const f of this.ruta.franjas) {
      if (en < f.s || en > f.s + f.largo || Math.abs(c.d - f.d) > f.medio) continue;
      if (f.tipo === 'empuje') {
        if (c.turbo < REGLAS.empujeDura - 0.4) this.sucesos.push({ t: 'empuje', id: c.id });
        c.turbo = Math.max(c.turbo, REGLAS.empujeDura);
      } else if (c.v > 20) {
        c.sube = tope(c.v * 0.165, 4.5, 11);
        c.alto = 0.01;
        this.sucesos.push({ t: 'salta', id: c.id });
      }
      return;
    }
  }

  private chupar(): void {
    const R = REGLAS;
    for (const c of this.gente) {
      const atras = this.gente.some((o) => o !== c && o.s - c.s > R.chupadaDesde && o.s - c.s < R.chupadaHasta && Math.abs(o.d - c.d) < R.chupadaAncho && o.v > 20);
      c.chupa += ((atras ? 1 : 0) - c.chupa) * Math.min(1, PASO * (atras ? 1.4 : 3));
      if (c.chupa > 0.5 && c.llego === null) c.cuenta.chupada += PASO;
    }
  }

  private chocar(): void {
    const L = this.ruta.largo, g = this.gente;
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
      const A = g[i], B = g[j], a = AUTOS[A.auto], b = AUTOS[B.auto];
      // La diferencia se mide dentro de la vuelta: a un rezagado también se lo choca.
      let ds = (B.s - A.s) % L;
      if (ds > L / 2) ds -= L; else if (ds < -L / 2) ds += L;
      const dd = B.d - A.d, enS = (a.largo + b.largo) / 2 - Math.abs(ds), enD = (a.ancho + b.ancho) / 2 - Math.abs(dd);
      if (enS <= 0 || enD <= 0 || Math.abs(A.alto - B.alto) > 1.2) continue;
      // Quién se corre lo decide el peso: el colectivo ni se entera.
      const pa = b.masa / (a.masa + b.masa), pb = 1 - pa, l = Math.sign(dd || 1);
      if (enD < enS) {
        A.d -= enD * pa * l;
        B.d += enD * pb * l;
        A.rumbo -= 0.12 * pa * l;
        B.rumbo += 0.12 * pb * l;
        A.v *= 1 - 0.03 * pa;
        B.v *= 1 - 0.03 * pb;
        if (enD > 0.12) this.golpe(A, B, Math.min(1, 0.2 + enD * 1.6), pa, pb);
      } else {
        const [ad, at] = ds > 0 ? [B, A] : [A, B], pAd = ds > 0 ? pb : pa, pAt = 1 - pAd, cierra = at.v - ad.v;
        ad.s += enS * pAd;
        at.s -= enS * pAt;
        if (cierra <= 0) continue;
        ad.v += cierra * 1.35 * pAd;
        at.v -= cierra * 1.35 * pAt;
        if (cierra > 1.5) this.golpe(A, B, Math.min(1, cierra / 16), pa, pb);
      }
    }
  }
  private golpe(A: Corredor, B: Corredor, fuerza: number, pa: number, pb: number): void {
    const u = this.sucesos[this.sucesos.length - 1];
    if (u && u.t === 'choque' && u.id === A.id && u.otro === B.id) return;
    this.sucesos.push({ t: 'choque', id: A.id, otro: B.id, fuerza });
    if (pb > 0.5) A.cuenta.golpes++; else B.cuenta.golpes++;
    // Al liviano un golpe fuerte lo hace trompear.
    if (fuerza > 0.75 && pa > 0.68) this.trompo(A, 0.6);
    if (fuerza > 0.75 && pb > 0.68) this.trompo(B, 0.6);
  }

  // ───────────────────────── La sorpresa de cada vuelta ─────────────────────────

  /** Una por vuelta, cuando el primero se acerca al lugar. Se avisa antes: enterarse tarde no es gracioso. */
  private sorprender(punta: number): void {
    const { ruta } = this, X = SORPRESA, s = this.sorpresa;
    if (!s) {
      const lugar = this.vistas * ruta.largo + ruta.donde;
      if (this.vistas < this.vueltas && punta > lugar - X.aviso) {
        this.vistas++;
        this.sorpresa = { que: ruta.sorpresa, lado: this.azar() < 0.5 ? -1 : 1, t: 0, viva: false };
        this.sucesos.push({ t: 'aviso', que: ruta.sorpresa, lado: this.sorpresa.lado });
      }
    } else {
      s.t += PASO;
      if (!s.viva && s.t > (s.que === 'tren' ? 1.7 : 1.6)) {
        s.viva = true;
        this.sucesos.push({ t: 'empieza', que: s.que, lado: s.lado });
        const lugar = (this.vistas - 1) * ruta.largo + ruta.donde;
        if (s.que === 'llamas') for (let i = 0; i < 6; i++) this.cosa('llama', lugar + (i % 3) * 13 + this.azar() * 6, -s.lado * (ruta.medio + 2 + i * 1.9), 1, 14, 0, s.lado * (2.3 + this.azar() * 1.3));
        if (s.que === 'aguacero') for (let i = 0; i < 4; i++) this.cosa('charco', lugar - 60 + i * 62 + this.azar() * 20, (i % 2 ? -1 : 1) * ruta.medio * (0.2 + this.azar() * 0.4), 2.7, 14);
        if (s.que === 'tren') this.tren = TREN.desde;
      }
      if (this.tren !== null) { this.tren += TREN.v * PASO; if (this.tren > TREN.hasta) this.tren = null; }
      const dura = X[s.que];
      if (s.viva && s.t > dura + 1.6 && this.tren === null) { this.sucesos.push({ t: 'termina', que: s.que }); this.sorpresa = null; }
    }
  }

  /** Si el tren está tapando la ruta en este momento. */
  tapada(): boolean {
    return this.tren !== null && this.tren > -this.ruta.muro - 1 && this.tren - TREN.largo < this.ruta.muro + 1;
  }

  private cruzar(): void {
    const L = this.ruta.largo;
    for (const o of this.cosas) {
      o.vida -= PASO;
      o.s += o.vs * PASO;
      o.d += o.vd * PASO;
      if (o.tipo === 'llama') { if (Math.abs(o.d) > this.ruta.muro + 9 && Math.sign(o.d) === Math.sign(o.vd)) o.vida = 0; }
      if (o.tipo === 'cubierta') { o.vs *= 1 - PASO * 0.3; if (Math.abs(o.d) > this.ruta.medio) o.vd = -o.vd; }
      for (const c of this.gente) {
        if (c.llego !== null || c.alto > 1.1 || o.pego) continue;
        const a = AUTOS[c.auto];
        let ds = (o.s - c.s) % L;
        if (ds > L / 2) ds -= L; else if (ds < -L / 2) ds += L;
        if (Math.abs(ds) > a.largo / 2 + o.radio || Math.abs(o.d - c.d) > a.ancho / 2 + o.radio * 0.8) continue;
        if (o.tipo === 'charco') {
          // El charco no se rompe: patina mientras lo pisa.
          if (c.tocado < 0.2) this.sucesos.push({ t: 'cosa', id: c.id, tipo: 'charco' });
          c.v *= 1 - 0.9 * PASO * (0.4 + a.tropiezo);
          c.tocado = Math.max(c.tocado, 0.25 + a.tropiezo * 0.5);
          continue;
        }
        o.pego = true;
        o.vida = Math.min(o.vida, 1.4);
        // Sale despedida para adelante y para el costado; nadie se lastima.
        o.vs = c.v * 0.8;
        o.vd = (Math.sign(o.d - c.d) || 1) * 9;
        c.v *= 1 - a.tropiezo;
        c.tocado = Math.max(c.tocado, a.tropiezo * 1.4);
        if (a.tropiezo > 0.2) this.soltar(c);
        if (o.tipo === 'llama') c.cuenta.llamas++;
        this.sucesos.push({ t: 'cosa', id: c.id, tipo: o.tipo });
      }
    }
    for (let i = this.cosas.length - 1; i >= 0; i--) if (this.cosas[i].vida <= 0) this.cosas.splice(i, 1);
    if (!this.tapada()) return;
    // El tren no se lleva a nadie: el que llega frena contra la barrera, salvo que venga volando.
    const lugar = this.ruta.donde - 7;
    for (const c of this.gente) {
      if (c.llego !== null || c.alto > 0.4) continue;
      const falta = (((lugar - c.s) % L) + L) % L, justo = AUTOS[c.auto].largo / 2;
      if (falta > 70 + justo || falta < 0) continue;
      const v = Math.sqrt(2 * REGLAS.freno * Math.max(0, falta - justo)) * 0.96;
      if (c.v > v) {
        if (falta - justo < 1.5 && c.v > 6) this.sucesos.push({ t: 'barrera', id: c.id });
        c.v = v;
        c.frena = true;
      }
    }
  }

  private contar(c: Corredor): void {
    const vuelta = Math.floor(c.s / this.ruta.largo);
    if (vuelta <= c.vuelta || c.llego !== null) return;
    c.vuelta = vuelta;
    const tiempo = this.reloj - c.desde, mejor = c.mejor === null || tiempo < c.mejor;
    if (mejor) c.mejor = tiempo;
    c.desde = this.reloj;
    if (vuelta >= this.vueltas) {
      c.llego = this.reloj;
      this.sucesos.push({ t: 'llega', id: c.id, puesto: ++this.llegados });
    } else this.sucesos.push({ t: 'vuelta', id: c.id, vuelta, tiempo, mejor });
  }

  // ───────────────────────── Los que manejan solos ─────────────────────────

  /** ¿Hay que levantar ya para llegar a cada curva a la velocidad que aguanta? */
  private rapido(c: Corredor, animo: number, muerde: number): boolean {
    const R = REGLAS, ve = 12 + c.v * 0.9;
    for (let n = 0; n <= 6; n++) {
      const lejos = ve * 0.4 * n, k = Math.abs(this.ruta.curva(c.s + lejos));
      if (k < 1e-4) continue;
      const v = Math.sqrt((R.agarre * animo) / (k * (1 - R.sola * 0.3)));
      if (c.v > Math.sqrt(v * v + 2 * R.freno * muerde * Math.max(0, lejos - 6)) * 1.04) return true;
    }
    return false;
  }

  private manejar(c: Corredor, m: Mando): void {
    const { ruta } = this, a = AUTOS[c.auto], ve = 12 + c.v * 0.9, L = ruta.largo, H = ruta.medio, en = ((c.s % L) + L) % L;
    const k0 = ruta.curva(c.s), k1 = ruta.curva(c.s + ve), cerca = Math.min(1, Math.abs(k1) * 60);
    let va = tope(Math.sign(k1) * cerca * H * 0.55 + c.carril * H * 0.9 * (1 - cerca), -H + 1.6, H - 1.6);
    for (const f of ruta.franjas) {
      const falta = (((f.s - en) % L) + L) % L;
      if (f.tipo === 'empuje' && falta < ve * 2.5 && Math.abs(f.d - c.d) < 5 && Math.abs(k1) < 0.006) va = f.d;
      // La rampa del paso a nivel: los que manejan mejor la usan cuando viene el tren.
      if (f.tipo === 'rampa' && f.medio < H * 0.6 && falta < ve * 3 && this.sorpresa?.que === 'tren' && c.mano > 0.55) va = f.d;
    }
    for (const o of this.gente) if (o !== c && o.s > c.s && o.s - c.s < 7 + c.v * 0.5 && Math.abs(o.d - c.d) < 2.7 && o.v < c.v + 2) {
      // El colectivo, si puede, no esquiva: empuja.
      if (a.id === 'colectivo' && AUTOS[o.auto].masa < 2 && c.mano > 0.5) continue;
      va = tope(o.d + (o.d > c.d ? -3.2 : 3.2), -H + 1.3, H - 1.3);
    }
    for (const o of this.cosas) {
      const falta = o.s - c.s;
      if (o.pego || falta < 0 || falta > 14 + c.v * (0.5 + c.mano * 0.6)) continue;
      const estara = o.d + o.vd * (falta / Math.max(15, c.v));
      if (Math.abs(estara - va) < o.radio + 2.2 && a.tropiezo > 0.2) va = tope(estara + (estara > 0 ? -1 : 1) * (o.radio + 3), -H + 1.2, H - 1.2);
      if (o.tipo === 'llama' && c.bocina > 2.5 && this.azar() < 0.02) this.tocar(c);
    }
    const mira = Math.atan2(va - c.d, ve), sostiene = (k0 * c.v * (1 - REGLAS.sola)) / (REGLAS.volante * a.volante);
    const sopla = this.sorpresa?.que === 'viento' && this.sorpresa.viva ? -this.sorpresa.lado * 0.12 : 0;
    m.giro = tope(sostiene + (mira - c.rumbo) * 2.6 + (k1 - k0) * 9 + sopla, -1, 1);
    // En la curva cerrada carga derrapando y suelta al salir; en una recta larga, a veces, también.
    const dobla = Math.abs(k0) > 0.0095 - c.mano * 0.003 && c.v > REGLAS.derrapeDesde + 3;
    m.boton = dobla ? c.carga < 0.97 : c.derrapa ? Math.abs(k1) > 0.008 : false;
  }
}

/** Cuánto turbo hay juntado: 0 si todavía no sirve, y de 1 a 3. */
export function nivelDe(carga: number): number { return REGLAS.niveles.filter((n) => carga >= n).length; }
/** El tren sale de la ciudad, a la derecha de la ruta, y se va por el puente, a la izquierda. En metros desde el eje. */
export const TREN = { desde: -150, hasta: 430, v: 45, largo: 58 } as const;
export type { Auto };
