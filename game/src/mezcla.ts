/**
 * La mesa de sonido que comparten los juegos.
 *
 * En el proyector el sonido se cortaba cuando había mucho en pantalla: cada efecto armaba tres o cuatro nodos de
 * Web Audio con sus curvas, a razón de decenas por segundo, y la placa se quedaba sin tiempo. Acá cada efecto es una
 * sola fuente que entra por una voz ya armada, y hay un tope de voces: lo que no entra no suena, en vez de trabar
 * todo lo demás.
 */
export type Span = readonly [from: number, length: number];
export interface Loop { level(value: number, glide?: number): void; pitch(value: number, glide?: number): void; stop(fade?: number): void }

interface Voice { gain: GainNode; until: number; prio: number; node: AudioScheduledSourceNode | null }

/** La placa de sonido, o null si este navegador no tiene. */
export function openAudio(): AudioContext | null {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  let ctx: AudioContext;
  try {
    // Con más colchón la placa aguanta que el juego se trabe un cuadro; los navegadores viejos no aceptan el pedido.
    try { ctx = new AC({ latencyHint: 'playback' }); } catch { ctx = new AC(); }
  } catch {
    return null;
  }
  // Si el sistema duerme la placa en medio de la partida, nadie la despertaba hasta el próximo efecto.
  window.setInterval(() => { if (ctx.state !== 'running') ctx.resume().catch(() => undefined); }, 1500);
  return ctx;
}

export class Mixer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private readonly voices: Voice[] = [];
  private bank: AudioBuffer | null = null;
  private hiss: AudioBuffer | null = null;
  private url = '';
  private volume = 1;
  /** Para medir: cuántos efectos sonaron, cuántos se descartaron por el tope y cuántos nodos se armaron. */
  readonly count = { played: 0, dropped: 0, nodes: 0 };

  private readonly max: number;
  private readonly gain: number;

  constructor(max = 12, gain = 0.9) {
    this.max = max;
    this.gain = gain;
  }

  /** De 0 a 1. */
  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.volume * this.gain;
  }

  /** Las grabaciones del juego: un solo archivo que se baja y se descomprime una vez. */
  load(url: string): void {
    this.url = url;
    if (this.ctx) this.fetch(this.ctx);
  }

  get ready(): boolean { return this.bank !== null; }
  get running(): boolean { return this.ctx !== null && this.ctx.state === 'running'; }
  get now(): number { return this.ctx ? this.ctx.currentTime : 0; }

  private fetch(ctx: AudioContext): void {
    const url = this.url;
    if (!url || this.bank) return;
    this.url = '';
    fetch(url).then((r) => r.arrayBuffer())
      // Con las dos funciones y no con la promesa: es la forma que entienden todos los navegadores.
      .then((bytes) => ctx.decodeAudioData(bytes, (buffer) => { this.bank = buffer; }, () => undefined))
      .catch(() => undefined);
  }

  /** Arma la placa la primera vez y la despierta si el sistema la durmió. */
  wake(): AudioContext | null {
    if (!this.ctx) {
      this.ctx = openAudio();
      if (!this.ctx) return null;
      const ctx = this.ctx;
      const master = ctx.createGain();
      master.gain.value = this.volume * this.gain;
      // En vez de un compresor, que es lo más caro de la placa: una curva que redondea los picos.
      const soft = ctx.createWaveShaper(), curve = new Float32Array(257);
      for (let i = 0; i < 257; i++) { const x = (i - 128) / 128; curve[i] = Math.abs(x) < 0.6 ? x : Math.sign(x) * (0.6 + 0.4 * Math.tanh((Math.abs(x) - 0.6) / 0.4)); }
      soft.curve = curve;
      master.connect(soft);
      soft.connect(ctx.destination);
      this.master = master;
      for (let i = 0; i < this.max; i++) {
        const gain = ctx.createGain();
        gain.gain.value = 0;
        gain.connect(master);
        this.voices.push({ gain, until: 0, prio: 0, node: null });
      }
      const len = Math.floor(ctx.sampleRate * 0.5);
      this.hiss = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.fetch(ctx);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => undefined);
    return this.ctx;
  }

  /** Una voz libre; si no hay, la más floja que valga menos que [prio]; si tampoco, nada. */
  private voice(ctx: AudioContext, prio: number, until: number): Voice | null {
    const now = ctx.currentTime;
    let pick: Voice | null = null;
    for (const v of this.voices) if (v.until <= now) { pick = v; break; }
    if (!pick) {
      for (const v of this.voices) if (v.prio < prio && (!pick || v.prio < pick.prio || (v.prio === pick.prio && v.until < pick.until))) pick = v;
      if (!pick) { this.count.dropped++; return null; }
      try { pick.node?.stop(); } catch { /* ya había terminado */ }
    }
    pick.gain.gain.cancelScheduledValues(0);
    pick.until = until;
    pick.prio = prio;
    this.count.played++;
    return pick;
  }

  /** Un pedazo del archivo, una vez. [pitch] lo acelera o lo frena; [prio] decide quién queda cuando no entran todos. */
  play(span: Span, vol = 1, pitch = 1, delay = 0, prio = 0): void {
    const ctx = this.wake();
    if (!ctx || !this.bank || ctx.state !== 'running') return;
    const at = ctx.currentTime + delay, v = this.voice(ctx, prio, at + span[1] / pitch);
    if (!v) return;
    const src = ctx.createBufferSource();
    this.count.nodes++;
    src.buffer = this.bank;
    src.playbackRate.value = pitch;
    v.gain.gain.setValueAtTime(vol, at);
    src.connect(v.gain);
    src.start(at, span[0], span[1]);
    v.node = src;
  }

  /** Un pedazo del archivo dando vueltas: la música. */
  loop(span: Span, vol: number, fade = 1): Loop | null {
    const ctx = this.wake();
    if (!ctx || !this.bank || !this.master) return null;
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = this.bank;
    src.loop = true;
    src.loopStart = span[0];
    src.loopEnd = span[0] + span[1];
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(vol, ctx.currentTime, fade / 3);
    src.connect(gain);
    gain.connect(this.master);
    src.start(0, span[0]);
    return {
      level: (value, glide = 0.3) => gain.gain.setTargetAtTime(value, ctx.currentTime, glide),
      pitch: (value, glide = 0.1) => src.playbackRate.setTargetAtTime(value, ctx.currentTime, glide),
      stop: (out = 1) => {
        gain.gain.setTargetAtTime(0, ctx.currentTime, out / 3);
        try { src.stop(ctx.currentTime + out * 1.5); } catch { /* ya estaba parada */ }
        window.setTimeout(() => { src.disconnect(); gain.disconnect(); }, out * 1500 + 200);
      },
    };
  }

  /** Calla en seco todo lo que suena con esa prioridad: la música de las sillas cuando para. */
  hush(prio: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const v of this.voices) if (v.prio === prio && v.until > now) {
      v.gain.gain.cancelScheduledValues(0);
      v.gain.gain.setTargetAtTime(0, now, 0.012);
      try { v.node?.stop(now + 0.08); } catch { /* ya había terminado */ }
      v.until = now + 0.08;
    }
  }

  /** Un tono que va de [f0] a [f1]: para los juegos que arman sus efectos al vuelo. */
  tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, delay = 0, prio = 0): void {
    const ctx = this.wake();
    if (!ctx) return;
    const at = ctx.currentTime + delay, v = this.voice(ctx, prio, at + dur + 0.02);
    if (!v) return;
    const osc = ctx.createOscillator();
    this.count.nodes++;
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), at);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    const g = v.gain.gain;
    g.setValueAtTime(0.0001, at);
    g.linearRampToValueAtTime(vol, at + 0.005);
    g.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(v.gain);
    osc.start(at);
    osc.stop(at + dur + 0.02);
    v.node = osc;
  }

  /** Ruido filtrado que barre de [f0] a [f1]: golpes, soplidos y explosiones. */
  noise(f0: number, f1: number, dur: number, vol: number, kind: BiquadFilterType = 'bandpass', delay = 0, prio = 0, q = 0.9): void {
    const ctx = this.wake();
    if (!ctx || !this.hiss) return;
    const at = ctx.currentTime + delay, v = this.voice(ctx, prio, at + dur + 0.02);
    if (!v) return;
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    this.count.nodes += 2;
    src.buffer = this.hiss;
    src.loop = true;
    filter.type = kind;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(40, f0), at);
    if (f1 !== f0) filter.frequency.exponentialRampToValueAtTime(Math.max(40, f1), at + dur);
    const g = v.gain.gain;
    g.setValueAtTime(vol, at);
    g.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(filter);
    filter.connect(v.gain);
    src.start(at, Math.random() * 0.2);
    src.stop(at + dur + 0.02);
    v.node = src;
  }
}
