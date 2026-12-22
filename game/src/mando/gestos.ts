import { datosCel } from './hash';

/**
 * Lo que el celular siente al moverse. Los sensores solo andan en la página segura, así que si el proyector tiene su
 * dirección segura el celular se muda a ella al entrar. Si no se puede, cada juego deja un botón en su lugar.
 */
export function mudarse(adentro: () => boolean): void {
  const puerto = datosCel.get('p');
  if (isSecureContext || !puerto || !/^\d+\.\d+\.\d+\.\d+$/.test(location.hostname)) return;
  const segura = `https://${location.hostname.replace(/\./g, '-')}.local-ip.sh:${puerto}`;
  const tarde = new Promise<never>((_, no) => setTimeout(no, 3000));
  Promise.race([fetch(`${segura}${location.pathname}`, { mode: 'no-cors', cache: 'no-store' }), tarde])
    .then(() => { if (!adentro()) location.replace(`${segura}${location.pathname}${location.hash}&h=${location.port || '80'}`); })
    .catch(() => undefined);
}

export class Gestos {
  /** Si el celular está contando cómo se mueve. */
  vivo = false;
  /** Para dónde tira la gravedad en los ejes de la pantalla, en m/s². */
  gx = 0; gy = 0; gz = 0;
  /** Cuánto se está moviendo: 0 es apoyado en la mesa; caminando pasa de 2. */
  mueve = 0;
  /** Un sacudón seco, con su fuerza en m/s². */
  alTiron: (fuerza: number) => void = () => undefined;
  /** Hacia dónde apunta el celular, en radianes y a la derecha positivo. Solo sirve como diferencia. */
  rumbo = 0;
  private hayRumbo = false;
  private pico = 0;
  private quieto = 0;
  private oye = false;

  /** Pide permiso si hace falta (iPhone). Tiene que llamarse desde un toque. */
  async pedir(): Promise<boolean> {
    if (this.vivo) return true;
    if (typeof DeviceMotionEvent === 'undefined') return false;
    const ask = (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
    if (ask) { try { if ((await ask.call(DeviceMotionEvent)) !== 'granted') return false; } catch { return false; } }
    if (!this.oye) {
      this.oye = true;
      addEventListener('devicemotion', (e) => this.lee(e));
      addEventListener('deviceorientation', (e) => { if (e.alpha !== null) { this.rumbo = (-e.alpha * Math.PI) / 180; this.hayRumbo = true; } });
    }
    await new Promise((ya) => setTimeout(ya, 500));
    return this.vivo;
  }

  get apunta(): boolean { return this.vivo && this.hayRumbo; }

  private lee(e: DeviceMotionEvent): void {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x === null || g.y === null || g.z === null) return;
    // La gravedad es lo que queda quieto; el movimiento, lo que se aparta de ella.
    const k = this.vivo ? 0.12 : 1;
    this.gx += (g.x - this.gx) * k;
    this.gy += (g.y - this.gy) * k;
    this.gz += (g.z - this.gz) * k;
    this.vivo = true;
    const a = e.acceleration, m = a && a.x !== null ? Math.hypot(a.x, a.y ?? 0, a.z ?? 0) : Math.hypot(g.x - this.gx, g.y - this.gy, g.z - this.gz);
    this.mueve += (m - this.mueve) * 0.2;
    const ahora = performance.now();
    if (m > 11) this.pico = Math.max(this.pico, m);
    else if (this.pico && ahora > this.quieto) { this.alTiron(this.pico); this.pico = 0; this.quieto = ahora + 160; }
    else this.pico = 0;
  }
}
