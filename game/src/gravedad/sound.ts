import { Mixer } from '../mezcla';

/** Efectos sintéticos livianos (sin archivos externos), por la mesa de sonido que comparten los juegos. */
export class Sound {
  private readonly mix = new Mixer(8, 0.9);
  muted = false;

  private tone(freq0: number, freq1: number, dur: number, type: OscillatorType, vol: number, delay = 0): void {
    if (!this.muted) this.mix.tone(freq0, Math.max(30, freq1), dur, type, vol, delay);
  }

  flip(dir: 1 | -1): void {
    this.tone(dir === -1 ? 260 : 520, dir === -1 ? 580 : 210, 0.09, 'triangle', 0.14);
  }

  land(): void {
    this.tone(130, 58, 0.05, 'sine', 0.08);
  }

  power(): void {
    this.tone(440, 880, 0.14, 'triangle', 0.14);
  }

  pulse(): void {
    this.tone(180, 48, 0.24, 'sawtooth', 0.16);
  }

  shield(): void {
    this.tone(520, 980, 0.18, 'sine', 0.16);
  }

  spark(): void {
    this.tone(1320, 1760, 0.05, 'sine', 0.07);
  }

  fall(): void {
    this.tone(420, 110, 0.2, 'triangle', 0.14);
  }

  arrive(): void {
    this.tone(660, 990, 0.12, 'triangle', 0.14);
    this.tone(990, 1320, 0.2, 'triangle', 0.13, 0.1);
  }

  die(): void {
    this.tone(240, 62, 0.22, 'sawtooth', 0.14);
  }

  beep(high: boolean): void {
    this.tone(high ? 880 : 440, high ? 880 : 440, high ? 0.18 : 0.09, 'sine', 0.14);
  }

  win(): void {
    this.tone(523, 784, 0.14, 'triangle', 0.14);
    this.tone(659, 1046, 0.22, 'triangle', 0.14, 0.11);
  }
}
