/**
 * Los cuadros llegan por wifi unas treinta veces por segundo, algunos tarde y de a dos. Esto los vuelve un movimiento
 * parejo: dibuja apenas atrás de lo último que llegó y, si uno se demora, sigue la línea que traían un ratito.
 */
import { entre, type Cuadro } from './cuadro.ts';

/** Cuánto más atrás que el mejor wifi se dibuja, y hasta cuánto se adivina si no llega nada, en milisegundos. */
const ATRASO = 30, ADIVINA = 150;

export class Reproductor {
  private cola: Cuadro[] = [];
  /** Lo que hay que sumarle al reloj del celular para tener el de la carrera. */
  private corre = 0; private visto = 0;

  llega(c: Cuadro, ahora: number): void {
    const u = this.cola[this.cola.length - 1], d = c.t - ahora;
    // Empezó otra carrera, o arrancó la cuenta: el reloj se pone de nuevo.
    if (!u || c.t < u.t - 400 || c.fase !== u.fase) { if (u && c.t < u.t - 400) this.cola = []; this.corre = d; }
    // El que llegó más rápido dice la hora. De a poco se afloja, por si los dos relojes no andan igual.
    else this.corre = Math.max(d, this.corre - (ahora - this.visto) * 0.02);
    this.visto = ahora;
    const v = this.cola[this.cola.length - 1];
    if (v && c.t < v.t) return;
    if (v && c.t === v.t) this.cola.pop();
    this.cola.push(c);
    if (this.cola.length > 8) this.cola.shift();
  }

  /** Lo que hay que dibujar ahora. */
  en(ahora: number): Cuadro | null {
    const l = this.cola, u = l[l.length - 1];
    if (!u) return null;
    const t = Math.min(ahora + this.corre - ATRASO, u.t + ADIVINA);
    for (let i = l.length - 2; i >= 0; i--) if (l[i].t <= t && t <= l[i + 1].t) return entre(l[i], l[i + 1], (t - l[i].t) / (l[i + 1].t - l[i].t));
    if (t < u.t) return l[0];
    // Más adelante de lo que se sabe: la línea entre el último y uno de hace un rato, que tiembla menos que con el anterior.
    let a = l[0];
    for (const c of l) if (c.t <= u.t - 60) a = c;
    return a === u || u.t - a.t < 1 ? u : entre(a, u, 1 + (t - u.t) / (u.t - a.t));
  }

  vaciar(): void { this.cola = []; }
}
