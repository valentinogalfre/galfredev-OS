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
export function fitArcade(canvas: HTMLCanvasElement): void {
  const legacy = isLegacyDevice();
  function resize(): void {
    const w = wallPixels(innerWidth,innerHeight,devicePixelRatio,legacy);
    if (canvas.width!==w || canvas.height!==w*9/16) {
      canvas.width = w; canvas.height = w*9/16;
    }
  }
  resize(); window.addEventListener('resize',resize);
}
