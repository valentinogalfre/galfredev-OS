/** Los sonidos de Enjambre, hechos con Web Audio: no hay archivos que cargar. */
export class Sound {
  private ctx: AudioContext | null = null;
  private last: Record<string, number> = {};

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => undefined);
    return this.ctx;
  }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, delay = 0): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, f1), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  /** Deja pasar un sonido de cada tipo cada [gap] milisegundos: cien bajas juntas no son cien sonidos. */
  private ok(key: string, gap: number): boolean {
    const now = performance.now();
    if (now - (this.last[key] || 0) < gap) return false;
    this.last[key] = now;
    return true;
  }

  die(): void { if (this.ok('die', 70)) this.tone(300, 90, 0.07, 'square', 0.05); }
  gem(): void { if (this.ok('gem', 60)) this.tone(880, 1320, 0.05, 'triangle', 0.04); }
  hurt(): void { if (this.ok('hurt', 150)) this.tone(160, 60, 0.16, 'sawtooth', 0.14); }
  dash(): void { this.tone(280, 720, 0.09, 'triangle', 0.08); }
  boom(): void { if (this.ok('boom', 90)) this.tone(130, 32, 0.3, 'sawtooth', 0.16); }
  zap(): void { if (this.ok('zap', 110)) this.tone(1400, 300, 0.08, 'sawtooth', 0.05); }
  level(): void { for (let i = 0; i < 4; i++) this.tone(440 * Math.pow(1.26, i), 460 * Math.pow(1.26, i), 0.16, 'triangle', 0.11, i * 0.07); }
  pick(): void { this.tone(520, 1040, 0.14, 'triangle', 0.1); }
  secret(): void { for (let i = 0; i < 3; i++) this.tone(660 + i * 220, 700 + i * 220, 0.12, 'square', 0.07, i * 0.09); }
  boss(): void { this.tone(90, 50, 0.9, 'sawtooth', 0.2); this.tone(135, 70, 0.9, 'sawtooth', 0.12, 0.05); }
  ult(): void { this.tone(200, 1600, 0.35, 'sawtooth', 0.12); }
  quack(): void { if (this.ok('quack', 400)) { this.tone(620, 380, 0.09, 'square', 0.1); this.tone(560, 340, 0.1, 'square', 0.1, 0.1); } }
  win(): void { for (let i = 0; i < 6; i++) this.tone(392 * Math.pow(1.19, i), 400 * Math.pow(1.19, i), 0.22, 'triangle', 0.12, i * 0.11); }
  lose(): void { for (let i = 0; i < 4; i++) this.tone(330 / Math.pow(1.2, i), 300 / Math.pow(1.2, i), 0.3, 'sawtooth', 0.1, i * 0.16); }
}
