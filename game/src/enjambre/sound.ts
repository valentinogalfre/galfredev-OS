/**
 * Los sonidos de Enjambre, hechos con Web Audio: no hay archivos que cargar.
 *
 * La paleta es la de una sala de servidores: graves redondos, tonos limpios y nada que chille.
 * Lo que se repite cien veces por minuto (tiros, bajas) suena bajito y grave; lo que importa
 * (subir de nivel, un jefe, un cristal que vale) suena claro y afinado en la menor.
 */
/** La menor pentatónica, en semitonos desde la: todo lo afinado sale de acá y nunca desentona. */
const PENTA = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
const note = (step: number, base = 220): number => base * Math.pow(2, PENTA[Math.max(0, Math.min(PENTA.length - 1, step))] / 12);
/** El bajo que acompaña: ocho pasos; el de jefe aprieta. */
const BASS = [[0, -1, 0, -1, 3, -1, 0, 2], [0, 0, 3, 0, 5, 0, 3, 2]];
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
      // Un pasabajos antes de todo: saca el filo que en el parlante del proyector se vuelve chicharra.
      const soft = ctx.createBiquadFilter();
      soft.type = 'lowpass';
      soft.frequency.value = 5200;
      soft.connect(comp);
      comp.connect(master);
      master.connect(ctx.destination);
      this.bus = soft;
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

  private combo = 0;
  private comboAt = 0;
  private mode = 0;
  private stepN = 0;
  private timer = 0;
  private hum: GainNode | null = null;

  /** La música de fondo: 0 nada, 1 el zumbido de la sala con un bajo tranquilo, 2 jefe. */
  music(mode: number): void {
    if (mode === this.mode) return;
    this.mode = mode;
    const ctx = this.ensure();
    if (!ctx) return;
    if (!this.hum) {
      // El zumbido: dos sierras graves apenas desafinadas, muy filtradas. Es el aire de la sala.
      const hum = ctx.createGain();
      hum.gain.value = 0;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 150;
      for (const f of [55, 55.6, 82.4]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.connect(lp);
        o.start();
      }
      lp.connect(hum);
      hum.connect(this.out(ctx));
      this.hum = hum;
    }
    this.hum.gain.setTargetAtTime(mode === 0 ? 0 : mode === 1 ? 0.07 : 0.1, ctx.currentTime, 0.6);
    if (this.timer) window.clearInterval(this.timer);
    this.timer = 0;
    if (mode > 0) this.timer = window.setInterval(() => this.beat(), mode === 2 ? 190 : 270);
  }

  private beat(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const n = this.stepN++;
    const step = BASS[this.mode === 2 ? 1 : 0][n % 8];
    if (step >= 0) this.tone(note(step, 55) * (n % 32 >= 24 ? 0.89 : 1), note(step, 55) * 0.98, 0.2, 'triangle', this.mode === 2 ? 0.1 : 0.06);
    if (this.mode === 2 && n % 2 === 0) this.noise(7000, 5000, 0.03, 0.02, 'highpass');
    if (this.mode === 2 && n % 4 === 0) this.tone(110, 40, 0.12, 'sine', 0.12);
  }

  die(): void { if (this.ok('die', 70)) { this.tone(240 + Math.random() * 60, 70, 0.07, 'sine', 0.06); this.noise(1200, 300, 0.05, 0.035, 'lowpass'); } }
  /** Juntar cristales seguidos sube una escala; los que valen más suenan con su octava. */
  gem(tier = 0): void {
    const now = performance.now();
    if (tier === 0 && now - (this.last.gem || 0) < 55) return;
    this.last.gem = now;
    this.combo = now - this.comboAt < 450 ? Math.min(8, this.combo + 1) : 0;
    this.comboAt = now;
    const f = note(this.combo, 880);
    this.tone(f, f * 1.01, 0.07, 'sine', 0.04);
    if (tier >= 1) this.tone(f * 1.5, f * 1.5, 0.12, 'triangle', 0.045, 0.03);
    if (tier >= 2) this.tone(f * 2, f * 2, 0.2, 'triangle', 0.05, 0.07);
    if (tier >= 3) { this.tone(f * 3, f * 3, 0.32, 'sine', 0.05, 0.12); this.noise(6000, 9000, 0.3, 0.02, 'highpass', 0.1); }
  }
  heal(): void { this.tone(note(2, 440), note(4, 440), 0.18, 'sine', 0.08); this.tone(note(5, 440), note(5, 440), 0.2, 'sine', 0.06, 0.1); }
  hurt(): void { if (this.ok('hurt', 150)) { this.tone(150, 50, 0.2, 'triangle', 0.18); this.noise(700, 160, 0.14, 0.12, 'lowpass'); } }
  dash(): void { this.noise(500, 3200, 0.14, 0.09); this.tone(220, 660, 0.1, 'sine', 0.05); }
  boom(): void { if (this.ok('boom', 90)) { this.noise(1000, 70, 0.36, 0.24, 'lowpass'); this.tone(110, 30, 0.34, 'sine', 0.24); } }
  zap(): void { if (this.ok('zap', 120)) { this.tone(note(7, 220), note(2, 220), 0.1, 'triangle', 0.05); this.noise(4200, 1800, 0.05, 0.03, 'bandpass'); } }

  /** El disparo de cada arma: 0 triángulo, 1 misil, 2 dron, 3 fork, 4 fragmento, 5 definitiva. Bajito: es lo que más se repite. */
  fire(kind: number): void {
    if (!this.ok(`fire${kind}`, kind === 4 ? 160 : 95)) return;
    const d = 0.96 + Math.random() * 0.08;
    if (kind === 0) { this.tone(520 * d, 180, 0.06, 'triangle', 0.05); this.noise(2400, 900, 0.03, 0.025); }
    else if (kind === 1) { this.noise(240, 1800, 0.22, 0.05); this.tone(140 * d, 300, 0.2, 'triangle', 0.04); }
    else if (kind === 2) this.tone(880 * d, 660, 0.05, 'sine', 0.035);
    else if (kind === 3) { this.tone(330 * d, 130, 0.1, 'triangle', 0.07); this.noise(1200, 500, 0.05, 0.03); }
    else if (kind === 4) this.tone(660 * d, 880, 0.04, 'sine', 0.025);
    else { this.tone(440 * d, 110, 0.14, 'triangle', 0.06); this.noise(2000, 600, 0.08, 0.04); }
  }
  /** El aviso de peligro: dos golpes graves, siempre los mismos, para que se aprenda. */
  warn(): void { if (this.ok('warn', 250)) { this.tone(note(5, 220), note(5, 220), 0.08, 'triangle', 0.09); this.tone(note(5, 220), note(5, 220), 0.08, 'triangle', 0.09, 0.13); } }
  slam(): void { if (this.ok('slam', 120)) { this.noise(800, 50, 0.42, 0.3, 'lowpass'); this.tone(85, 28, 0.42, 'sine', 0.28); } }
  phase(): void { this.tone(55, 220, 0.7, 'triangle', 0.16); this.noise(200, 3800, 0.7, 0.1); this.tone(110, 55, 0.8, 'triangle', 0.14, 0.6); }
  /** Un tiro que llega. */
  impact(): void { if (this.ok('impact', 60)) this.noise(1800 + Math.random() * 800, 600, 0.035, 0.04); }
  crit(): void { if (this.ok('crit', 90)) { this.tone(note(7, 440), note(8, 440), 0.08, 'triangle', 0.07); this.noise(3000, 1500, 0.04, 0.04); } }
  slash(): void { if (this.ok('slash', 90)) this.noise(700, 4200, 0.11, 0.1); }
  laser(): void { if (this.ok('laser', 120)) { this.tone(note(9, 220), note(0, 220), 0.22, 'triangle', 0.07); this.tone(note(4, 110), note(0, 110), 0.22, 'sine', 0.06); } }
  mark(): void { if (this.ok('mark', 200)) { this.tone(note(5, 440), note(5, 440), 0.05, 'sine', 0.06); this.tone(note(7, 440), note(7, 440), 0.09, 'sine', 0.06, 0.06); } }
  pulse(): void { if (this.ok('pulse', 160)) { this.tone(220, 60, 0.28, 'sine', 0.14); this.noise(400, 1800, 0.2, 0.04); } }
  level(): void { for (let i = 0; i < 4; i++) this.tone(note(i * 2, 440), note(i * 2, 440) * 1.01, 0.2, 'triangle', 0.11, i * 0.075); this.tone(110, 108, 0.5, 'sine', 0.12); }
  /** Elegir una carta suena más grande cuanto más rara es. */
  pick(rarity = 0): void {
    const steps = [[5], [5, 7], [5, 7, 9], [3, 5, 7, 9, 10]][Math.min(3, rarity)];
    for (let i = 0; i < steps.length; i++) this.tone(note(steps[i], 440), note(steps[i], 440) * 1.01, 0.18 + rarity * 0.06, 'triangle', 0.1, i * 0.07);
    if (rarity >= 3) { this.noise(5000, 8000, 0.5, 0.03, 'highpass', 0.2); this.tone(110, 108, 0.7, 'sine', 0.14); }
  }
  secret(): void { for (let i = 0; i < 3; i++) this.tone(note(4 + i * 2, 440), note(4 + i * 2, 440), 0.14, 'triangle', 0.07, i * 0.09); }
  /** Un minijefe o un incidente: una alarma corta de sala de servidores. */
  alarm(): void { for (let i = 0; i < 3; i++) { this.tone(note(3, 220), note(2, 220), 0.16, 'triangle', 0.1, i * 0.22); this.tone(note(3, 110), note(2, 110), 0.16, 'sine', 0.1, i * 0.22); } }
  boss(): void { this.tone(82, 41, 1, 'triangle', 0.24); this.tone(123, 61, 1, 'triangle', 0.14, 0.05); this.noise(180, 50, 1.1, 0.2, 'lowpass'); this.alarm(); }
  ult(): void { this.tone(110, 880, 0.36, 'triangle', 0.14); this.noise(300, 5000, 0.4, 0.1); this.tone(70, 35, 0.5, 'sine', 0.22, 0.3); }
  quack(): void { if (this.ok('quack', 400)) { this.tone(620, 380, 0.09, 'square', 0.08); this.tone(560, 340, 0.1, 'square', 0.08, 0.1); } }
  win(): void { for (let i = 0; i < 7; i++) this.tone(note(i + 2, 440), note(i + 2, 440) * 1.01, 0.26, 'triangle', 0.12, i * 0.11); }
  lose(): void { for (let i = 0; i < 4; i++) this.tone(note(6 - i * 2, 220), note(6 - i * 2, 220) * 0.94, 0.34, 'triangle', 0.12, i * 0.17); }
}
