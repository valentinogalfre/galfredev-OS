/** Los sonidos de la kermés, hechos con Web Audio: no hay archivos que cargar. */

/** La musiquita de calesita: nota (semitonos desde La 4) y duración en corcheas. Cero es silencio. */
const TUNE: readonly (readonly [number, number])[] = [
  [3, 1], [7, 1], [10, 1], [7, 1], [12, 2], [10, 2], [8, 1], [5, 1], [8, 1], [12, 1], [10, 2], [7, 2],
  [3, 1], [7, 1], [10, 1], [15, 1], [14, 2], [12, 2], [10, 1], [8, 1], [7, 1], [5, 1], [3, 3], [-99, 1],
];
const BASS = [3, 3, 8, 3, 3, 3, 10, 3];

export class Sound {
  private ctx: AudioContext | null = null;
  private bus: AudioNode | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private volume = 0.8;
  private last: Record<string, number> = {};
  private musicOn = false;
  private musicLevel = 0;
  private nextNote = 0;
  private noteIndex = 0;
  private tempo = 0.19;

  /** De 0 a 1. */
  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v)) * 1.2;
    if (this.master) this.master.gain.value = this.volume;
  }

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try { this.ctx = new AC(); } catch { return null; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => undefined);
    return this.ctx;
  }

  private out(ctx: AudioContext): AudioNode {
    if (!this.bus) {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 5;
      const master = ctx.createGain();
      master.gain.value = this.volume;
      this.master = master;
      comp.connect(master);
      master.connect(ctx.destination);
      this.bus = comp;
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0;
      this.musicGain.connect(comp);
      const len = Math.floor(ctx.sampleRate * 0.5);
      this.hiss = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return this.bus;
  }

  private often(key: string, gap: number): boolean {
    const now = performance.now();
    if (now - (this.last[key] || 0) < gap) return true;
    this.last[key] = now;
    return false;
  }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, delay = 0, to?: AudioNode): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const dest = to || this.out(ctx);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(28, f1), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private noise(dur: number, freq: number, q: number, vol: number, delay = 0, type: BiquadFilterType = 'bandpass'): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const dest = this.out(ctx);
    if (!this.hiss) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.hiss;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now, Math.random() * 0.3);
    src.stop(now + dur + 0.02);
  }

  // --- La noche ---
  /** El clac de la ruleta contra el puntero. */
  clack(): void { if (!this.often('clack', 30)) { this.noise(0.03, 2600, 3, 0.35); this.tone(900, 500, 0.03, 'square', 0.06); } }
  land(): void { [0, 4, 7, 12].forEach((n, i) => this.tone(523 * 2 ** (n / 12), 523 * 2 ** (n / 12), 0.22, 'triangle', 0.22, i * 0.08)); }
  coin(delay = 0): void { this.tone(1568, 1568, 0.07, 'square', 0.07, delay); this.tone(2093, 2093, 0.16, 'square', 0.07, delay + 0.06); }
  ready(): void { this.tone(660, 880, 0.09, 'triangle', 0.16); }
  steal(): void { this.noise(0.25, 900, 1.2, 0.3); this.tone(700, 180, 0.3, 'sawtooth', 0.14, 0.02); this.coin(0.25); }
  shield(): void { this.tone(880, 880, 0.08, 'square', 0.1); this.tone(400, 700, 0.14, 'square', 0.12, 0.07); this.tone(700, 500, 0.2, 'square', 0.1, 0.2); }
  prize(): void { this.tone(784, 784, 0.1, 'triangle', 0.2); this.tone(1175, 1175, 0.24, 'triangle', 0.2, 0.09); }
  whoosh(): void { this.noise(0.6, 500, 0.7, 0.22); }
  count(): void { this.tone(880, 880, 0.08, 'sine', 0.2); }
  go(): void { this.tone(1320, 1320, 0.3, 'sine', 0.24); this.noise(0.2, 3000, 1, 0.1); }
  end(): void { this.tone(880, 440, 0.5, 'triangle', 0.24); this.noise(0.4, 1200, 0.8, 0.16); }
  leader(): void { [0, 5, 9].forEach((n, i) => this.tone(659 * 2 ** (n / 12), 659 * 2 ** (n / 12), 0.14, 'square', 0.1, i * 0.07)); }
  fanfare(): void {
    const notes: [number, number, number][] = [[0, 0, 0.14], [0, 0.15, 0.14], [0, 0.3, 0.14], [0, 0.45, 0.4], [-4, 0.86, 0.4], [-2, 1.27, 0.4], [0, 1.68, 0.26], [-2, 1.95, 0.12], [0, 2.08, 0.9]];
    for (const [n, at, dur] of notes) {
      const f = 523.25 * 2 ** (n / 12);
      this.tone(f, f, dur, 'sawtooth', 0.12, at);
      this.tone(f * 1.5, f * 1.5, dur, 'triangle', 0.1, at);
      this.tone(f / 2, f / 2, dur, 'triangle', 0.14, at);
    }
  }
  firework(): void { this.tone(300, 1400, 0.5, 'sine', 0.06); this.noise(0.9, 1800, 0.5, 0.3, 0.5); this.tone(90, 40, 0.5, 'sine', 0.3, 0.5); }
  cheer(): void { this.noise(1.2, 1500, 0.4, 0.14); this.noise(1.0, 2600, 0.6, 0.08, 0.1); }

  // --- Los puestos ---
  throw(): void { if (!this.often('throw', 40)) this.noise(0.14, 1400, 1.5, 0.18); }
  can(gold: boolean): void {
    if (this.often('can', 25) && !gold) return;
    const f = gold ? 1900 : 1100 + Math.random() * 500;
    this.tone(f, f * 0.7, 0.09, 'square', gold ? 0.14 : 0.08);
    this.noise(0.12, f * 2, 4, 0.22);
    if (gold) { this.tone(2637, 2637, 0.3, 'sine', 0.14, 0.05); this.tone(3136, 3136, 0.4, 'sine', 0.1, 0.12); }
  }
  miss(): void { if (!this.often('miss', 60)) this.tone(180, 90, 0.1, 'sine', 0.2); }
  thud(power: number): void { this.tone(160, 50, 0.22, 'sine', 0.5); this.noise(0.1, 500, 0.8, 0.3); this.tone(300, 300 + power * 900, 0.45, 'triangle', 0.12, 0.03); }
  bell(): void { for (const [f, v] of [[1318, 0.3], [2637, 0.16], [3951, 0.08]]) this.tone(f, f, 1.2, 'sine', v, 0.4); }
  plant(): void { this.tone(523, 392, 0.16, 'triangle', 0.16); }
  bump(big: boolean): void { if (this.often('bump', 60)) return; this.tone(big ? 140 : 200, 60, 0.16, 'square', big ? 0.22 : 0.12); this.noise(0.1, 700, 1, big ? 0.34 : 0.18); }
  ram(): void { this.tone(200, 600, 0.18, 'sawtooth', 0.1); this.noise(0.2, 1800, 1.4, 0.12); }
  fall(): void { this.tone(900, 120, 0.6, 'sine', 0.22); this.noise(0.3, 400, 0.8, 0.3, 0.55); }
  crack(): void { this.noise(0.5, 300, 0.6, 0.4); this.tone(120, 50, 0.5, 'sawtooth', 0.18); }
  quack(good: boolean): void { const f = good ? 620 : 380; this.tone(f, f * 0.72, 0.12, 'sawtooth', 0.16); this.tone(f * 0.95, f * 0.6, 0.14, 'sawtooth', 0.14, 0.13); }
  splash(): void { if (!this.often('splash', 80)) { this.noise(0.25, 1100, 0.7, 0.2); this.tone(500, 200, 0.12, 'sine', 0.1); } }
  sit(): void { this.tone(260, 180, 0.09, 'square', 0.14); this.noise(0.06, 900, 1, 0.14); }
  trip(): void { this.tone(500, 150, 0.3, 'sawtooth', 0.14); this.noise(0.16, 500, 0.8, 0.2, 0.2); }
  lose(): void { this.tone(392, 185, 0.5, 'triangle', 0.2); }
  ring(bonus: boolean): void {
    this.tone(2093, 2093, 0.3, 'sine', 0.2); this.tone(3135, 3135, 0.4, 'sine', 0.1, 0.02);
    if (bonus) [0, 4, 7, 12].forEach((n, i) => this.tone(1046 * 2 ** (n / 12), 1046 * 2 ** (n / 12), 0.16, 'square', 0.08, 0.1 + i * 0.06));
  }
  slap(): void { this.noise(0.08, 1500, 1, 0.3); this.tone(220, 110, 0.2, 'square', 0.1, 0.03); }
  feint(): void { this.tone(600, 900, 0.07, 'triangle', 0.08); this.tone(900, 600, 0.07, 'triangle', 0.08, 0.07); }

  // --- La música ---
  /** `level` de 0 a 1; cero la corta en seco (así se oye la parada de las sillas). */
  music(level: number, fast = false): void {
    const ctx = this.ensure();
    if (!ctx) return;
    this.out(ctx);
    this.tempo = fast ? 0.15 : 0.19;
    if (level === this.musicLevel) return;
    this.musicLevel = level;
    const g = (this.musicGain as GainNode).gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setTargetAtTime(level, ctx.currentTime, level === 0 ? 0.015 : 0.12);
    if (level > 0 && !this.musicOn) {
      this.musicOn = true;
      this.nextNote = ctx.currentTime + 0.05;
      const pump = () => {
        if (!this.musicOn || !this.ctx) return;
        while (this.nextNote < this.ctx.currentTime + 0.25) this.playNote();
        setTimeout(pump, 90);
      };
      pump();
    } else if (level === 0) this.musicOn = false;
  }

  private playNote(): void {
    const ctx = this.ctx as AudioContext;
    const [n, len] = TUNE[this.noteIndex % TUNE.length];
    const delay = Math.max(0, this.nextNote - ctx.currentTime);
    const dest = this.musicGain as GainNode;
    if (n > -50) {
      const f = 440 * 2 ** (n / 12);
      this.tone(f, f, len * this.tempo * 0.92, 'square', 0.05, delay, dest);
      this.tone(f * 2, f * 2, len * this.tempo * 0.5, 'triangle', 0.05, delay, dest);
    }
    if (this.noteIndex % 2 === 0) {
      const b = 110 * 2 ** (BASS[(this.noteIndex >> 1) % BASS.length] / 12);
      this.tone(b, b, this.tempo * 1.6, 'triangle', 0.12, delay, dest);
    }
    this.nextNote += len * this.tempo;
    this.noteIndex++;
  }
}
