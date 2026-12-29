/**
 * El motor 2D de los juegos nuevos. En el proyector, cada trazo de un lienzo 2D cuesta por separado: Horda hacía 559
 * por cuadro. Acá todo son cuadraditos recortados de una misma lámina, que viajan juntos a la placa: mil dibujos
 * cuestan casi lo mismo que uno.
 *
 * Las medidas son las del mundo de cada juego (1280 × 720 por defecto), no las de la pantalla.
 */

export interface Textura { id: WebGLTexture | null; w: number; h: number }

/** Un recorte de la lámina. [ax] y [ay] dicen, de 0 a 1, qué punto cae donde se lo pone. */
export interface Trozo { t: Textura; u0: number; v0: number; u1: number; v1: number; w: number; h: number; ax: number; ay: number }

/** Un dibujo que no va a la pantalla sino a una textura chica: la luz de Corte de luz. */
export interface Blanco extends Textura { fbo: WebGLFramebuffer | null }

const VS = 'attribute vec2 p;attribute vec2 u;attribute vec4 c;uniform vec4 m;varying highp vec2 vu;varying lowp vec4 vc;void main(){gl_Position=vec4(p*m.xy+m.zw,0.,1.);vu=u;vc=c;}';
// Las coordenadas en alta precisión: con media, una lámina de 2048 tiembla un punto entero en las placas Mali.
const FS = 'precision mediump float;uniform sampler2D s;varying highp vec2 vu;varying lowp vec4 vc;void main(){gl_FragColor=texture2D(s,vu)*vc;}';
/** La oscuridad: lo dibujado se multiplica por la luz y encima se suma un poco de su color, como polvo en el haz. */
const FS_LUZ = 'precision mediump float;uniform sampler2D s;uniform vec2 k;varying highp vec2 vu;varying lowp vec4 vc;void main(){vec3 l=texture2D(s,vu).rgb;float a=max(l.r,max(l.g,l.b));gl_FragColor=vec4(l*k.x*vc.rgb,min(1.,a+k.y));}';
/** Cuatro lecturas corridas en diagonal: con el filtro de la placa, alcanzan para borrar los escalones de una luz chica. */
const FS_SUAVE = 'precision mediump float;uniform sampler2D s;uniform highp vec2 k;varying highp vec2 vu;varying lowp vec4 vc;void main(){gl_FragColor=(texture2D(s,vu+k)+texture2D(s,vu-k)+texture2D(s,vu+vec2(k.x,-k.y))+texture2D(s,vu+vec2(-k.x,k.y)))*.25*vc;}';

const MAX = 2048;
const BYTES = 16;

export class Lienzo {
  readonly gl: WebGLRenderingContext;
  readonly w: number;
  readonly h: number;
  /** Lo que costó el último cuadro: llamadas a la placa y cuadraditos. Los topes se controlan con esto. */
  readonly costo = { dibujos: 0, trozos: 0 };
  /** Un puntito blanco, para rectángulos y líneas de color pleno. */
  blanco!: Trozo;
  private readonly f32 = new Float32Array(MAX * 4 * (BYTES / 4));
  private readonly u16 = new Uint16Array(this.f32.buffer);
  private readonly u32 = new Uint32Array(this.f32.buffer);
  private n = 0;
  private tex: Textura | null = null;
  private vbo: WebGLBuffer | null = null;
  private normal!: Programa;
  private luz!: Programa;
  private suave!: Programa;
  private actual: Programa | null = null;
  private dibujos = 0;
  private trozos = 0;
  /** Escala y corrimiento del mundo a la pantalla, y si se dibuja dado vuelta (en una textura). */
  private cam = { x: 0, y: 0, z: 1, giro: 1, vuelco: 1 };

  constructor(gl: WebGLRenderingContext, w = 1280, h = 720) {
    this.gl = gl;
    this.w = w;
    this.h = h;
    this.preparar();
  }

  /** Arma lo que vive en la placa. Se llama de nuevo si el sistema se la sacó al juego. */
  preparar(): void {
    const gl = this.gl;
    this.n = 0;
    this.tex = null;
    this.actual = null;
    this.normal = programa(gl, VS, FS);
    this.luz = programa(gl, VS, FS_LUZ);
    this.suave = programa(gl, VS, FS_SUAVE);
    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    const orden = new Uint16Array(MAX * 6);
    for (let i = 0, v = 0; i < orden.length; i += 6, v += 4) orden.set([v, v + 1, v + 2, v, v + 2, v + 3], i);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, orden, gl.STATIC_DRAW);
    for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, BYTES, 0);
    gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, BYTES, 8);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, BYTES, 12);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const punto = this.textura(null, 1, 1, new Uint8Array([255, 255, 255, 255]));
    this.blanco = { t: punto, u0: 0.5, v0: 0.5, u1: 0.5, v1: 0.5, w: 1, h: 1, ax: 0.5, ay: 0.5 };
  }

  /** Sube una imagen. Con [previa] se pisa esa misma, sin pedir más memoria. */
  textura(imagen: TexImageSource | null, w = 0, h = 0, datos: Uint8Array | null = null, previa: Textura | null = null): Textura {
    const gl = this.gl;
    this.volcar();
    const ancho = imagen ? (imagen as HTMLCanvasElement).width : w, alto = imagen ? (imagen as HTMLCanvasElement).height : h;
    const t = previa ?? { id: gl.createTexture(), w: ancho, h: alto };
    gl.bindTexture(gl.TEXTURE_2D, t.id);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    if (imagen) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, datos);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    t.w = ancho;
    t.h = alto;
    this.tex = null;
    return t;
  }

  /** Pisa un pedazo de una textura, con la esquina en [x], [y]: mandar la imagen entera por una palabra nueva traba el cuadro. */
  remendar(t: Textura, imagen: TexImageSource, x: number, y: number): void {
    const gl = this.gl;
    this.volcar();
    gl.bindTexture(gl.TEXTURE_2D, t.id);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
    this.tex = null;
  }

  soltar(t: Textura): void { this.gl.deleteTexture(t.id); }

  /** Una textura en la que se puede dibujar. */
  lugar(w: number, h: number): Blanco {
    const gl = this.gl, t = this.textura(null, w, h), fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.id, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { id: t.id, w, h, fbo };
  }

  /** Empieza un cuadro en la pantalla. */
  empezar(fondo = 0x000000): void {
    this.dibujos = this.trozos = 0;
    this.pantalla();
    this.limpiar(fondo);
  }

  /** Vuelve a dibujar en la pantalla. */
  pantalla(): void {
    const gl = this.gl;
    this.volcar();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    this.cam.giro = 1;
    this.camara(this.w / 2, this.h / 2, 1);
  }

  /** Pasa a dibujar en [b]. */
  hacia(b: Blanco, fondo = 0x000000): void {
    const gl = this.gl;
    this.volcar();
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbo);
    gl.viewport(0, 0, b.w, b.h);
    this.cam.giro = -1;
    this.limpiar(fondo);
    this.camara(this.w / 2, this.h / 2, 1);
  }

  private limpiar(color: number): void {
    const gl = this.gl;
    gl.clearColor(((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /** Qué punto del mundo queda en el centro, y con cuánto aumento. [vuelco] en −1 deja todo patas para arriba. */
  camara(x: number, y: number, z = 1, vuelco = 1): void {
    this.volcar();
    Object.assign(this.cam, { x, y, z, vuelco });
    this.actual = null;
  }

  /** El recorte de una textura entera, para fondos. */
  entera(t: Textura, w = t.w, h = t.h, ax = 0, ay = 0): Trozo {
    return { t, u0: 0, v0: 0, u1: 1, v1: 1, w, h, ax, ay };
  }

  /** Pone un recorte. [suma] de 0 a 1 lo hace brillar sobre lo de abajo en vez de taparlo. */
  pon(q: Trozo, x: number, y: number, giro = 0, sx = 1, sy = sx, color = 0xffffff, a = 1, suma = 0): void {
    if (a <= 0) return;
    if (this.tex !== q.t || this.n >= MAX) this.cambiar(q.t);
    const w = q.w * sx, h = q.h * sy, l = -q.ax * w, t = -q.ay * h, r = l + w, b = t + h;
    const c = tinta(color, a, suma);
    if (giro === 0) {
      this.punta(x + l, y + t, q.u0, q.v0, c, 0);
      this.punta(x + r, y + t, q.u1, q.v0, c, 1);
      this.punta(x + r, y + b, q.u1, q.v1, c, 2);
      this.punta(x + l, y + b, q.u0, q.v1, c, 3);
    } else {
      const co = Math.cos(giro), se = Math.sin(giro);
      this.punta(x + l * co - t * se, y + l * se + t * co, q.u0, q.v0, c, 0);
      this.punta(x + r * co - t * se, y + r * se + t * co, q.u1, q.v0, c, 1);
      this.punta(x + r * co - b * se, y + r * se + b * co, q.u1, q.v1, c, 2);
      this.punta(x + l * co - b * se, y + l * se + b * co, q.u0, q.v1, c, 3);
    }
    this.n++;
  }

  /** Un rectángulo de color, desde su esquina. */
  caja(x: number, y: number, w: number, h: number, color: number, a = 1, suma = 0): void {
    this.pon(this.blanco, x + w / 2, y + h / 2, 0, w, h, color, a, suma);
  }

  /** Una línea de color. */
  linea(x0: number, y0: number, x1: number, y1: number, ancho: number, color: number, a = 1, suma = 0): void {
    const dx = x1 - x0, dy = y1 - y0;
    this.pon(this.blanco, (x0 + x1) / 2, (y0 + y1) / 2, Math.atan2(dy, dx), Math.hypot(dx, dy), ancho, color, a, suma);
  }

  /** Cuatro puntas sueltas con su lugar en el recorte: para haces de luz, cintas y sombras. Las coordenadas van de 0 a 1 dentro de [q]. */
  cuatro(q: Trozo, v: ArrayLike<number>, color = 0xffffff, a = 1, suma = 0): void {
    if (a <= 0) return;
    if (this.tex !== q.t || this.n >= MAX) this.cambiar(q.t);
    const c = tinta(color, a, suma), du = q.u1 - q.u0, dv = q.v1 - q.v0;
    for (let i = 0; i < 4; i++) this.punta(v[i * 4], v[i * 4 + 1], q.u0 + v[i * 4 + 2] * du, q.v0 + v[i * 4 + 3] * dv, c, i);
    this.n++;
  }

  /** Copia [de] en [a] con los bordes ablandados. Se hace en chico, así que no cuesta. */
  difuminar(de: Blanco, a: Blanco): void {
    this.hacia(a);
    this.tapar(de);
    this.volcar(this.suave, 1.25 / de.w, 1.25 / de.h);
  }

  /** Un cuadradito del tamaño de toda la pantalla, con [b] adentro. */
  private tapar(b: Blanco): void {
    this.volcar();
    this.tex = null;
    this.cambiar(b);
    const c = tinta(0xffffff, 1, 0);
    const { x, y, z } = this.cam, mw = this.w / 2 / z, mh = this.h / 2 / z;
    // La textura quedó con su origen abajo a la izquierda: se lee al derecho porque al dibujarla se dio vuelta.
    this.punta(x - mw, y - mh, 0, 0, c, 0);
    this.punta(x + mw, y - mh, 1, 0, c, 1);
    this.punta(x + mw, y + mh, 1, 1, c, 2);
    this.punta(x - mw, y + mh, 0, 1, c, 3);
    this.n++;
  }

  /** Oscurece toda la pantalla según la luz de [b]: [polvo] es cuánto se ve el haz en el aire y [base] cuánta luz hay siempre. */
  oscurecer(b: Blanco, polvo: number, base: number): void {
    const gl = this.gl;
    this.tapar(b);
    gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
    this.volcar(this.luz, polvo, base);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** Cierra el cuadro y anota lo que costó. */
  terminar(): void {
    this.volcar();
    this.costo.dibujos = this.dibujos;
    this.costo.trozos = this.trozos;
  }

  private punta(x: number, y: number, u: number, v: number, c: number, i: number): void {
    const at = (this.n * 4 + i) * 4;
    this.f32[at] = x;
    this.f32[at + 1] = y;
    this.u16[at * 2 + 4] = u * 65535;
    this.u16[at * 2 + 5] = v * 65535;
    this.u32[at + 3] = c;
  }

  private cambiar(t: Textura): void {
    if (this.n) this.volcar();
    if (this.tex === t) return;
    this.tex = t;
    this.gl.bindTexture(this.gl.TEXTURE_2D, t.id);
  }

  private volcar(p = this.normal, kx = 0, ky = 0): void {
    const gl = this.gl;
    if (!this.n) return;
    if (this.actual !== p) {
      this.actual = p;
      gl.useProgram(p.id);
      const { x, y, z, giro, vuelco } = this.cam, ex = (2 * z) / this.w, ey = ((-2 * z) / this.h) * giro * vuelco;
      gl.uniform4f(p.m, ex, ey, -x * ex, -y * ey);
    }
    if (p.k) gl.uniform2f(p.k, kx, ky);
    gl.bufferData(gl.ARRAY_BUFFER, this.f32.subarray(0, this.n * 16), gl.STREAM_DRAW);
    gl.drawElements(gl.TRIANGLES, this.n * 6, gl.UNSIGNED_SHORT, 0);
    this.dibujos++;
    this.trozos += this.n;
    this.n = 0;
    if (p !== this.normal) this.actual = null;
  }
}

interface Programa { id: WebGLProgram; m: WebGLUniformLocation | null; k: WebGLUniformLocation | null }

function programa(gl: WebGLRenderingContext, vs: string, fs: string): Programa {
  const id = gl.createProgram() as WebGLProgram;
  for (const [tipo, texto] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(tipo) as WebGLShader;
    gl.shaderSource(s, texto);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('lienzo:', gl.getShaderInfoLog(s));
    gl.attachShader(id, s);
  }
  ['p', 'u', 'c'].forEach((n, i) => gl.bindAttribLocation(id, i, n));
  gl.linkProgram(id);
  return { id, m: gl.getUniformLocation(id, 'm'), k: gl.getUniformLocation(id, 'k') };
}

/** El color como lo quiere la placa: ya multiplicado por su transparencia, y con el orden de bytes de la memoria. */
export function tinta(color: number, a: number, suma: number): number {
  if (a >= 1 && suma === 0) return (0xff000000 | ((color & 255) << 16) | (color & 0xff00) | ((color >> 16) & 255)) >>> 0;
  const k = a > 1 ? 1 : a;
  return (((k * (1 - suma) * 255) << 24) | (((color & 255) * k) << 16) | ((((color >> 8) & 255) * k) << 8) | (((color >> 16) & 255) * k)) >>> 0;
}

/** El contexto con lo justo: sin profundidad, sin suavizado y sin transparencia con la página. */
export function abrirPlaca(canvas: HTMLCanvasElement): WebGLRenderingContext | null {
  const pedido: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
  return (canvas.getContext('webgl', pedido) ?? canvas.getContext('experimental-webgl', pedido)) as WebGLRenderingContext | null;
}
