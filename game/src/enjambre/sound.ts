/** Los sonidos de Enjambre, hechos con Web Audio: no hay archivos que cargar. */
export class Sound {
  private ctx: AudioContext | null = null;
  private last: Record<string, number> = {};
  private bus: AudioNode | null = null;
  private master: GainNode | null = null;
  private volume = 0.9;

  /** De 0 a 1. */
  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v)) * 1.3;
    if (this.master) this.master.gain.value = this.volume;
  }

  private hiss: AudioBuffer | null = null;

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

  /** Todo pasa por un compresor: cien sonidos juntos no saturan el parlante del proyector. */
  private out(ctx: AudioContext): AudioNode {
    if (!this.bus) {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 6;
      const master = ctx.createGain();
      master.gain.value = this.volume;
      this.master = master;
      comp.connect(master);
      master.connect(ctx.destination);
      this.bus = comp;
      const len = Math.floor(ctx.sampleRate * 0.5);
      this.hiss = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return this.bus;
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
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.out(ctx));
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  /** Ruido filtrado: el cuerpo de los golpes, las explosiones y los tajos. */
  private noise(f0: number, f1: number, dur: number, vol: number, kind: BiquadFilterType = 'bandpass', delay = 0): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const bus = this.out(ctx);
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.hiss;
    const filter = ctx.createBiquadFilter();
    filter.type = kind;
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(f0, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(now, Math.random() * 0.2, dur + 0.02);
  }

  /** Deja pasar un sonido de cada tipo cada [gap] milisegundos: cien bajas juntas no son cien sonidos. */
  private ok(key: string, gap: number): boolean {
    const now = performance.now();
    if (now - (this.last[key] || 0) < gap) return false;
    this.last[key] = now;
    return true;
  }

  die(): void { if (this.ok('die', 55)) { this.noise(2400, 500, 0.07, 0.07); this.tone(340, 90, 0.08, 'square', 0.04); } }
  gem(): void { if (this.ok('gem', 60)) this.tone(880 + Math.random() * 260, 1500, 0.05, 'triangle', 0.035); }
  hurt(): void { if (this.ok('hurt', 150)) { this.tone(170, 55, 0.18, 'sawtooth', 0.14); this.noise(900, 200, 0.12, 0.12, 'lowpass'); } }
  dash(): void { this.noise(600, 4200, 0.13, 0.1); this.tone(280, 760, 0.09, 'triangle', 0.05); }
  boom(): void { if (this.ok('boom', 90)) { this.noise(1400, 90, 0.34, 0.26, 'lowpass'); this.tone(120, 30, 0.32, 'sine', 0.22); } }
  zap(): void { if (this.ok('zap', 110)) { this.tone(1700, 260, 0.09, 'sawtooth', 0.05); this.noise(5200, 2000, 0.06, 0.05, 'highpass'); } }

  /** El disparo de cada arma: 0 triángulo, 1 misil, 2 dron, 3 fork, 4 fragmento, 5 definitiva. */
  fire(kind: number): void {
    if (!this.ok(`fire${kind}`, kind === 4 ? 140 : 75)) return;
    const d = 0.94 + Math.random() * 0.12;
    if (kind === 0) { this.tone(1150 * d, 320, 0.09, 'square', 0.045); this.noise(4200, 1600, 0.04, 0.05, 'highpass'); }
    else if (kind === 1) { this.noise(300, 2600, 0.24, 0.07); this.tone(190 * d, 420, 0.2, 'sawtooth', 0.03); }
    else if (kind === 2) this.tone(1900 * d, 1250, 0.05, 'sine', 0.05);
    else if (kind === 3) { this.tone(520 * d, 180, 0.11, 'triangle', 0.08); this.noise(1800, 700, 0.05, 0.05); }
    else if (kind === 4) this.tone(900 * d, 1500, 0.04, 'triangle', 0.03);
    else { this.tone(700 * d, 160, 0.14, 'sawtooth', 0.05); this.noise(3000, 800, 0.08, 0.05); }
  }
  warn(): void { if (this.ok('warn', 250)) { this.tone(880, 880, 0.07, 'square', 0.05); this.tone(880, 880, 0.07, 'square', 0.05, 0.12); } }
  slam(): void { if (this.ok('slam', 120)) { this.noise(900, 60, 0.4, 0.3, 'lowpass'); this.tone(90, 28, 0.4, 'sine', 0.26); } }
  phase(): void { this.tone(60, 240, 0.7, 'sawtooth', 0.14); this.noise(200, 5000, 0.7, 0.12); this.tone(110, 55, 0.8, 'square', 0.1, 0.6); }
  /** Un tiro que llega. */
  impact(): void { if (this.ok('impact', 45)) this.noise(3200 + Math.random() * 1500, 900, 0.04, 0.06); }
  crit(): void { if (this.ok('crit', 80)) { this.tone(1500, 2400, 0.07, 'triangle', 0.07); this.noise(5000, 2500, 0.05, 0.06, 'highpass'); } }
  slash(): void { if (this.ok('slash', 90)) this.noise(900, 6500, 0.11, 0.12); }
  laser(): void { if (this.ok('laser', 110)) { this.tone(2300, 380, 0.2, 'sawtooth', 0.06); this.tone(1150, 190, 0.2, 'square', 0.03); } }
  mark(): void { if (this.ok('mark', 200)) { this.tone(1320, 1320, 0.05, 'sine', 0.06); this.tone(1760, 1760, 0.08, 'sine', 0.06, 0.06); } }
  pulse(): void { if (this.ok('pulse', 160)) { this.tone(260, 70, 0.26, 'sine', 0.14); this.noise(500, 2400, 0.2, 0.05); } }
  level(): void { for (let i = 0; i < 4; i++) this.tone(440 * Math.pow(1.26, i), 460 * Math.pow(1.26, i), 0.16, 'triangle', 0.11, i * 0.07); }
  /** Elegir una carta suena más grande cuanto más rara es. */
  pick(rarity = 0): void {
    const notes = [[523], [523, 784], [523, 659, 988], [523, 659, 784, 1047, 1568]][Math.min(3, rarity)];
    for (let i = 0; i < notes.length; i++) this.tone(notes[i], notes[i] * 1.01, 0.16 + rarity * 0.05, 'triangle', 0.1, i * 0.065);
    if (rarity >= 3) this.noise(6000, 9000, 0.5, 0.04, 'highpass', 0.2);
  }
  secret(): void { for (let i = 0; i < 3; i++) this.tone(660 + i * 220, 700 + i * 220, 0.12, 'square', 0.07, i * 0.09); }
  boss(): void { this.tone(90, 50, 0.9, 'sawtooth', 0.2); this.tone(135, 70, 0.9, 'sawtooth', 0.12, 0.05); this.noise(200, 60, 1, 0.2, 'lowpass'); }
  ult(): void { this.tone(200, 1600, 0.35, 'sawtooth', 0.12); this.noise(400, 7000, 0.4, 0.12); this.tone(80, 40, 0.5, 'sine', 0.2, 0.3); }
  quack(): void { if (this.ok('quack', 400)) { this.tone(620, 380, 0.09, 'square', 0.1); this.tone(560, 340, 0.1, 'square', 0.1, 0.1); } }
  win(): void { for (let i = 0; i < 6; i++) this.tone(392 * Math.pow(1.19, i), 400 * Math.pow(1.19, i), 0.22, 'triangle', 0.12, i * 0.11); }
  lose(): void { for (let i = 0; i < 4; i++) this.tone(330 / Math.pow(1.2, i), 300 / Math.pow(1.2, i), 0.3, 'sawtooth', 0.1, i * 0.16); }
}
