import type { Lienzo, Textura, Trozo } from './lienzo.ts';

export type Pincel = CanvasRenderingContext2D;

/** Un lienzo suelto donde dibujar. En los tests se cambia por uno de mentira. */
export type Hoja = (w: number, h: number) => { canvas: TexImageSource; c: Pincel };
export const hoja: Hoja = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, c: canvas.getContext('2d') as Pincel };
};

/**
 * La lámina: todos los dibujos de un juego, hechos una sola vez con trazos y acomodados en una sola imagen.
 * Cada uno se dibuja en medidas del mundo con el origen en su punto de apoyo, a [densidad] puntos por unidad.
 */
export class Atlas {
  readonly t: Textura;
  /** Hasta dónde se llenó, de 0 a 1. */
  lleno = 0;
  private readonly lado: number;
  private readonly densidad: number;
  private readonly papel: ReturnType<Hoja>;
  private x = 2;
  private y = 2;
  private fila = 0;

  constructor(lado = 2048, densidad = 2, nueva: Hoja = hoja) {
    this.lado = lado;
    this.densidad = densidad;
    this.papel = nueva(lado, lado);
    this.t = { id: null, w: lado, h: lado };
  }

  /** Suma un dibujo de [w] × [h]. [ax] y [ay] son su punto de apoyo, de 0 a 1. */
  suma(w: number, h: number, pinta: (c: Pincel) => void, ax = 0.5, ay = 0.5, densidad = this.densidad): Trozo {
    const pw = Math.ceil(w * densidad), ph = Math.ceil(h * densidad), { c } = this.papel;
    if (this.x + pw + 2 > this.lado) {
      this.x = 2;
      this.y += this.fila + 4;
      this.fila = 0;
    }
    if (this.y + ph + 2 > this.lado) throw new Error(`La lámina de ${this.lado} no alcanza: falta lugar para ${pw}×${ph}`);
    const { x, y } = this;
    c.save();
    c.beginPath();
    c.rect(x - 1, y - 1, pw + 2, ph + 2);
    c.clip();
    c.translate(x + pw * ax, y + ph * ay);
    c.scale(densidad, densidad);
    pinta(c);
    c.restore();
    this.x += pw + 4;
    this.fila = Math.max(this.fila, ph);
    this.lleno = (this.y + this.fila) / this.lado;
    const l = this.lado;
    return { t: this.t, u0: x / l, v0: y / l, u1: (x + pw) / l, v1: (y + ph) / l, w: pw / densidad, h: ph / densidad, ax, ay };
  }

  /** Manda la lámina a la placa y suelta la copia: en un equipo de 1 GB, 16 MB de más se notan. */
  subir(lz: Lienzo): void {
    const nueva = lz.textura(this.papel.canvas);
    this.t.id = nueva.id;
    const papel = this.papel.canvas as HTMLCanvasElement;
    papel.width = papel.height = 1;
  }
}

/**
 * Los nombres y los números que cambian: una lámina chica que se rehace solo cuando aparece un texto nuevo.
 * Dibujar letras en cada cuadro es de lo más caro que hay en un lienzo.
 */
export class Letras {
  private readonly t: Textura = { id: null, w: 0, h: 0 };
  private readonly mapa = new Map<string, Trozo>();
  private readonly papel: ReturnType<Hoja>;
  private readonly lz: Lienzo;
  private readonly d: number;
  private readonly w = 1024;
  private readonly h = 512;
  private x = 2;
  private y = 2;
  /** Lo más alto del renglón en curso: mezclando tamaños, el de abajo no puede empezar antes. */
  private alto = 0;
  private sucio = false;

  constructor(lz: Lienzo, densidad = 2, nueva: Hoja = hoja) {
    this.lz = lz;
    this.d = densidad;
    this.papel = nueva(this.w, this.h);
  }

  /** El recorte de [texto] con esa letra. Si hay [placa], va sobre un fondo de ese color. */
  de(texto: string, px: number, color = '#ffffff', placa = '', fuente = "800 {px}px Archivo, sans-serif"): Trozo {
    const clave = `${texto}|${px}|${color}|${placa}`;
    const hay = this.mapa.get(clave);
    if (hay) return hay;
    const { c } = this.papel, d = this.d, letra = fuente.replace('{px}', String(px * d));
    c.font = letra;
    const aire = placa ? px * 0.42 : px * 0.12;
    const pw = Math.min(this.w - 8, Math.ceil(c.measureText(texto).width + aire * 2 * d)), ph = Math.ceil(px * 1.36 * d);
    if (this.x + pw + 2 > this.w) { this.x = 2; this.y += this.alto + 4; this.alto = 0; }
    if (this.y + ph + 2 > this.h) {
      // Se llenó: se empieza de nuevo. Pasa cuando ya se escribieron cientos de textos distintos.
      this.mapa.clear();
      c.clearRect(0, 0, this.w, this.h);
      this.x = this.y = 2;
      this.alto = 0;
    }
    this.alto = Math.max(this.alto, ph);
    const { x, y } = this;
    if (placa) {
      c.fillStyle = placa;
      c.beginPath();
      const r = ph * 0.28;
      c.moveTo(x + r, y);
      c.arcTo(x + pw, y, x + pw, y + ph, r);
      c.arcTo(x + pw, y + ph, x, y + ph, r);
      c.arcTo(x, y + ph, x, y, r);
      c.arcTo(x, y, x + pw, y, r);
      c.fill();
    }
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(texto, x + pw / 2, y + ph * 0.53);
    const q: Trozo = { t: this.t, u0: x / this.w, v0: y / this.h, u1: (x + pw) / this.w, v1: (y + ph) / this.h, w: pw / d, h: ph / d, ax: 0.5, ay: 0.5 };
    this.x += pw + 4;
    this.mapa.set(clave, q);
    this.sucio = true;
    return q;
  }

  /** Antes de dibujar el cuadro: si hay letras nuevas, se suben. */
  subir(): void {
    if (!this.sucio) return;
    this.sucio = false;
    const t = this.lz.textura(this.papel.canvas, 0, 0, null, this.t.id ? this.t : null);
    this.t.id = t.id;
    this.t.w = t.w;
    this.t.h = t.h;
  }

  /** La placa perdió todo: la próxima vez se sube de nuevo. */
  rehacer(): void { this.t.id = null; this.sucio = true; }
}
