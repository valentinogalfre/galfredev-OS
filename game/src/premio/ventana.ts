/** La ventana de cada celular a la carrera: la misma pista que la pared, vista desde atrás de su auto. */
import { AFICHES } from './circuitos/afiches';
import type { Circuito } from './circuitos/trazados';
import { Detras } from './camara';
import type { Cuadro, Visto } from './cuadro';
import { leer } from './cuadro';
import { Reproductor } from './reproductor';
import { AUTOS } from './autos';
import { Vista } from './vista';

const CLAVE = 'gd.premio.nitidez';

export class Ventana {
  readonly detras = new Detras();
  /** Si este celular no puede dibujar, se juega igual mirando la pared. */
  ciega = false;
  private vista: Vista | null = null;
  private lista: Promise<void> | null = null;
  private readonly cinta = new Reproductor();
  private antes = 0; private lentos = 0; private cuadros = 0; private nitidez = 1; private medidas = '';
  private readonly lienzo: HTMLCanvasElement;

  constructor(lienzo: HTMLCanvasElement) {
    this.lienzo = lienzo;
    try { this.nitidez = Math.min(1, Math.max(0.5, Number(localStorage.getItem(CLAVE)) || 1)); } catch { /* sin almacenamiento */ }
  }

  /** Deja armado un circuito. Traba el celular un momento, así que conviene pedirlo en la sala. */
  async armar(c: Circuito): Promise<boolean> {
    if (this.ciega) return false;
    try {
      this.vista = this.vista ?? new Vista(this.lienzo, { fino: false, suave: true });
      await (this.lista = this.lista ?? this.vista.preparar());
      this.vista.cargar(c);
      return true;
    } catch { this.ciega = true; return false; }
  }
  get circuito(): Circuito | null { return this.vista?.mundo?.cual ?? null; }
  get largo(): number { return this.vista?.mundo?.ruta.largo ?? 1; }

  /** Los cuatro vehículos con el color de cada uno, con el cielo del circuito atrás. */
  fotos(color: number): string[] {
    const v = this.vista, c = this.circuito;
    if (!v || !c) return [];
    this.medidas = '';
    return AUTOS.map((_, i) => v.foto(i, color, 440, 250, AFICHES[c].cielo[2][1], AFICHES[c].ruta.asfalto[0]));
  }

  vestir(gente: { id: number; c: number; f: number; auto: number }[], yo: number): void { this.vista?.vestir(gente, yo); }
  llega(texto: string): void { const c = leer(texto); if (c) this.cinta.llega(c, performance.now()); }
  vaciar(): void { this.cinta.vaciar(); }

  /** Dibuja lo de ahora, desde atrás de [quien]. [tapa]: qué parte de la izquierda está tapada, para centrar en lo que se ve. Con [giro], las ruedas propias ya se ven dobladas: no esperan la vuelta por el wifi. */
  dibujar(ahora: number, quien: number, giro: number | null, tapa = 0): Cuadro | null {
    const v = this.vista, c = this.cinta.en(ahora);
    if (!v?.mundo || !c) { this.antes = ahora; return c; }
    // En las pantallas de 120 alcanza con la mitad.
    if (ahora - this.antes < 12) return c;
    const paso = ahora - this.antes, dt = Math.min(0.1, paso / 1000);
    this.antes = ahora;
    this.medir(paso);
    const a = c.autos.find((o) => o.id === quien) ?? c.autos.reduce<Visto | undefined>((m, o) => (!m || o.s > m.s ? o : m), undefined);
    if (!a) return c;
    if (giro !== null && c.fase === 'corre') a.giro = a.giro * 0.3 + giro * 0.7;
    this.tamano(v, tapa);
    v.poner(c, dt);
    this.detras.poner(v.camara, v.mundo.pista, a, dt);
    v.dibujar();
    return c;
  }
  festejo(s: number): void { this.vista?.festejo(s, 30); }

  private tamano(v: Vista, tapa: number): void {
    const w = this.lienzo.offsetWidth, h = this.lienzo.offsetHeight, k = Math.min(devicePixelRatio || 1, 2, 1500 / Math.max(1, w)) * this.nitidez, clave = `${w} ${h} ${k} ${tapa}`;
    if (!w || clave === this.medidas) return;
    this.medidas = clave;
    v.pintor.setSize(Math.round(w * k), Math.round(h * k), false);
    v.camara.aspect = w / h;
    if (tapa) v.camara.setViewOffset(w, h, (-w * tapa) / 2, 0, w, h); else v.camara.clearViewOffset();
    v.camara.updateProjectionMatrix();
  }
  /** Si no llega a cincuenta por segundo, baja la nitidez: acá el pulso vale más que el detalle. */
  private medir(ms: number): void {
    if (ms > 200) return;
    this.cuadros++;
    this.lentos += ms;
    if (this.cuadros < 90) return;
    const medio = this.lentos / this.cuadros;
    this.cuadros = this.lentos = 0;
    if (medio < 20.5 || this.nitidez <= 0.5) return;
    this.nitidez = Math.max(0.5, this.nitidez * 0.84);
    try { localStorage.setItem(CLAVE, String(this.nitidez)); } catch { /* sin almacenamiento */ }
  }
}
