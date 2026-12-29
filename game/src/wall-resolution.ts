/** Detecta WebView viejo (Chromium < 80, ej. FIKA P8 con Android 9) o equipos con poca RAM. */
export function isLegacyDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = /(?:Chrome|Chromium)\/(\d+)/.exec(navigator.userAgent);
  const ram = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (!!ua && Number(ua[1]) < 80) || (ram !== undefined && ram <= 2);
}

/** Mundo fijo en 16:9; nunca se reserva un 4K para mostrar una superficie HD. */
export function wallPixels(cssW: number, cssH: number, dpr: number, legacy: boolean): number {
  const scale = Math.min(cssW/1280, cssH/720) * Math.min(2,dpr || 1);
  return Math.max(16,Math.round(Math.min(legacy ? 1 : 1.5, scale)*80)*16);
}
/** Pasos de nitidez del picadito: del tamaño completo hasta 5/8 (800x450 sobre 1280x720). */
export const SHARP_STEPS = [1, 0.875, 0.75, 0.625];

/**
 * Mide los cuadros por segundo de la partida y, si el equipo no llega, pide bajar un paso de nitidez.
 * Sin DOM: recibe la hora de cada cuadro y devuelve `true` cuando hay que achicar el lienzo.
 */
export class FrameGovernor {
  step: number;
  /** Los cuadros por segundo de la última ventana medida; 0 si todavía no hay ninguna. */
  fps = 0;
  private last = 0;
  private from = 0;
  private frames = 0;
  private slow = 0;
  private readonly floor: number;
  private readonly patience: number;

  constructor(step = 0, floor = 45, patience = 3) {
    this.floor = floor; this.patience = patience;
    this.step = Math.max(0, Math.min(SHARP_STEPS.length - 1, Math.floor(step) || 0));
  }

  tick(now: number): boolean {
    // Un hueco largo (pausa, pantalla tapada) no es lentitud: se empieza a medir de nuevo.
    if (!this.last || now - this.last > 400) {
      this.last = this.from = now; this.frames = 0; this.slow = 0;
      return false;
    }
    this.last = now; this.frames++;
    if (now - this.from < 1000) return false;
    this.fps = this.frames * 1000 / (now - this.from);
    this.from = now; this.frames = 0;
    this.slow = this.fps < this.floor ? this.slow + 1 : 0;
    if (this.slow < this.patience || this.step >= SHARP_STEPS.length - 1) return false;
    this.slow = 0; this.step++;
    return true;
  }

  /** Fuera de la partida no se mide: la sala y el podio no cuentan como lentitud. */
  rest(): void { this.last = 0; this.slow = 0; }
}

/** El paso con que arrancar: uno más nítido que el último que hizo falta, para volver a probar cada vez. */
export function recallStep(key: string): number {
  try { return Math.max(0, (Number(localStorage.getItem(`gd.${key}.paso`)) || 0) - 1); } catch { return 0; }
}
export function rememberStep(key: string, step: number): void {
  try { localStorage.setItem(`gd.${key}.paso`, String(step)); } catch { /* sin almacenamiento, se vuelve a medir */ }
}

/** Pasos de nitidez de los juegos con Nitidez: del tamaño completo a la mitad (640x360 sobre 1280x720). */
export const PASOS = [1, 0.875, 0.75, 0.625, 0.5];
/** Un cuadro que tarda más que esto se perdió al menos un refresco de 60: es lo que se siente como un tirón. */
const TARDE = 24;

/**
 * Elige con cuántos puntos dibujar para que la partida vaya pareja. Mira los cuadros por segundo y también los que
 * llegan tarde: un promedio de 50 puede ser la mitad del tiempo a 60 y la otra mitad a los tirones.
 *
 * Achicar solo sirve si lo que falta es placa de video. Si después de bajar dos pasos todo sigue igual, lo que falta es
 * otra cosa: se vuelve a la nitidez de antes, porque dibujar borroso no estaba comprando nada. Y si sobra margen un rato,
 * prueba con más puntos. Sin DOM: recibe la hora de cada cuadro y devuelve `true` cuando cambió el paso.
 */
export class Nitidez {
  paso: number;
  /** Los cuadros por segundo de la última ventana medida; 0 si todavía no hay ninguna. */
  fps = 0;
  private antes = 0; private desde = 0; private cuadros = 0; private tarde = 0;
  private asienta = 1; private lentas = 0; private parejas = 0; private sueltas = 0; private suma = 0;
  /** Hasta qué paso se puede afinar y hasta cuál achicar en esta partida, según lo que ya se probó. */
  private techo = 0; private fondo = PASOS.length - 1;
  /** Lo que se está probando: desde qué paso se bajó y cuánto tardaba un cuadro entonces. */
  private baja: { de: number; ms: number } | null = null;
  private sube = 0;

  constructor(paso = 0) { this.paso = Math.max(0, Math.min(PASOS.length - 1, Math.floor(paso) || 0)); }

  tick(ahora: number): boolean {
    const ms = ahora - this.antes;
    // Un hueco largo (pausa, pantalla tapada) no es lentitud: se empieza a medir de nuevo.
    if (!this.antes || ms > 400) { this.antes = this.desde = ahora; this.cuadros = this.tarde = this.lentas = this.parejas = this.sueltas = 0; this.suma = 0; return false; }
    this.antes = ahora;
    this.cuadros++;
    if (ms > TARDE) this.tarde++;
    const va = ahora - this.desde;
    if (va < 1000) return false;
    const medio = va / this.cuadros, tarde = this.tarde / this.cuadros;
    this.fps = 1000 / medio;
    this.desde = ahora;
    this.cuadros = this.tarde = 0;
    // Cambiar el tamaño del dibujo cuesta un tirón: la ventana de después no dice nada.
    if (this.asienta > 0) { this.asienta--; return false; }
    return this.ventana(medio, tarde);
  }

  private ventana(medio: number, tarde: number): boolean {
    if (this.fps < 45 || tarde > 0.15) { this.lentas++; this.suma += medio; this.parejas = this.sueltas = 0; }
    else { this.lentas = 0; this.suma = 0; this.parejas++; this.sueltas = this.fps >= 56 && tarde < 0.05 ? this.sueltas + 1 : 0; }
    if (this.sube > 0) {
      this.sube--;
      if (this.lentas < 2) return false;
      // Se había afinado y no lo aguantó: vuelve, y en esta partida no se prueba más.
      this.sube = 0;
      this.techo = this.paso + 1;
      return this.a(this.techo);
    }
    if (this.lentas >= 3) {
      const ms = this.suma / this.lentas, b = this.baja;
      this.lentas = 0;
      this.suma = 0;
      if (b && (this.paso - b.de >= 2 || this.paso >= this.fondo)) {
        this.baja = null;
        if (ms > b.ms * 0.92) { this.fondo = b.de; return this.a(b.de); }
      }
      if (this.paso >= this.fondo) return false;
      this.baja = this.baja ?? { de: this.paso, ms };
      return this.a(this.paso + 1);
    }
    if (this.parejas >= 3) this.baja = null;
    if (this.sueltas < 10 || this.paso <= this.techo) return false;
    this.sube = 5;
    return this.a(this.paso - 1);
  }

  private a(paso: number): boolean {
    this.paso = paso;
    this.lentas = this.parejas = this.sueltas = 0;
    this.suma = 0;
    this.asienta = 1;
    return true;
  }

  /** Fuera de la partida no se mide: la sala y el podio no cuentan como lentitud. */
  rest(): void { this.antes = 0; this.lentas = this.parejas = this.sueltas = 0; this.suma = 0; }
}

const clave = (juego: string) => `gd.${juego}.paso`;
/** El paso con que quedó este equipo la última vez, o [nuevo] si nunca jugó. */
export function pasoGuardado(juego: string, nuevo = 0): number {
  try { const v = localStorage.getItem(clave(juego)); return v === null ? nuevo : Number(v) || 0; } catch { return nuevo; }
}

export interface Arcade {
  /** Llamar una vez por cuadro mientras se juega. */
  tick(now: number): void;
  rest(): void;
  fps(): number;
}

/**
 * Ajusta el lienzo a la pared, en puntos reales de la pantalla, y elige la nitidez mientras se juega. [nuevo] es el paso
 * con que arranca un equipo viejo la primera vez; [cambia] rehace lo que dependa del tamaño.
 */
export function fitArcade(canvas: HTMLCanvasElement, juego = '', cambia?: (ancho: number, alto: number) => void, nuevo = 0): Arcade & { ancho(): number; sobra(): boolean } {
  const legacy = isLegacyDevice(), nitidez = new Nitidez(juego ? pasoGuardado(juego, legacy ? nuevo : 0) : 0);
  // Para mirar el juego con otra nitidez: `?px=0.5`.
  const fijo = Number(new URLSearchParams(location.search).get('px')) || 0;
  let listo = false, ancho = 0;
  function resize(): void {
    const lleno = wallPixels(innerWidth, innerHeight, devicePixelRatio, legacy), w = Math.max(16, Math.round((lleno * (fijo || PASOS[nitidez.paso])) / 16) * 16);
    if (ancho === w) return;
    ancho = w;
    if (canvas.width !== w || canvas.height !== (w * 9) / 16) { canvas.width = w; canvas.height = (w * 9) / 16; }
    if (listo && cambia) cambia(w, (w * 9) / 16);
  }
  resize(); listo = true; window.addEventListener('resize', resize);
  return {
    tick(now) {
      if (fijo || !nitidez.tick(now)) return;
      if (juego) rememberStep(juego, nitidez.paso);
      resize();
    },
    rest() { nitidez.rest(); },
    fps() { return nitidez.fps; },
    ancho() { return ancho; },
    /** Si el equipo llega con toda la nitidez: solo ahí vale la pena sumar adornos. */
    sobra() { return nitidez.paso === 0; },
  };
}

/** Solo limita el fondo de la sala. La simulación y las entradas siguen en cada cuadro. */
export function lobbyRenderer() {
  let last = -Infinity;
  return (now: number, waiting: boolean): boolean => {
    if (!waiting) {
      last = -Infinity;
      return true;
    }
    if (now - last < 1000 / 30 - 0.5) return false;
    last = now;
    return true;
  };
}
