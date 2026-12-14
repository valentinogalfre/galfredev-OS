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
/** Pasos de nitidez del lienzo 2D: del tamaño completo hasta 5/8 (800x450 sobre 1280x720). */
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

export interface Arcade {
  /** Llamar una vez por cuadro mientras se juega. */
  tick(now: number): void;
  rest(): void;
  fps(): number;
}

/** Ajusta el lienzo a la pared y lo achica por pasos si la partida no llega a los cuadros; [onResize] rehace lo cacheado. */
export function fitArcade(canvas: HTMLCanvasElement, key = '', onResize?: () => void): Arcade {
  const legacy = isLegacyDevice();
  const governor = new FrameGovernor(key ? recallStep(key) : 0);
  function resize(): void {
    const full = wallPixels(innerWidth,innerHeight,devicePixelRatio,legacy);
    const w = Math.max(16, Math.round(full*SHARP_STEPS[governor.step]/16)*16);
    if (canvas.width!==w || canvas.height!==w*9/16) {
      canvas.width = w; canvas.height = w*9/16;
      if (ready && onResize) onResize();
    }
  }
  let ready = false;
  resize(); ready = true; window.addEventListener('resize',resize);
  return {
    tick(now) {
      if (!governor.tick(now)) return;
      if (key) rememberStep(key, governor.step);
      resize();
    },
    rest() { governor.rest(); },
    fps() { return governor.fps; },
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
