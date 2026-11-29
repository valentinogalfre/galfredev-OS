import { Mixer } from '../mezcla';

/** Los sonidos del fútbol, armados al vuelo: patada, silbato, gol y rebote. No hay archivos que bajar. */
export class Whistle {
  private readonly mix = new Mixer(10, 0.6);

  kick(power: number): void {
    this.mix.noise(500 + power * 900, 500 + power * 900, 0.12, 0.35 + power * 0.5, 'lowpass', 0, 0, 0.7);
    this.tone(90, 0.12, 0.4 * power + 0.2, 'sine', 40);
  }

  /** Corto para sacar del medio, tres para el final. */
  whistle(times = 1): void {
    for (let i = 0; i < times; i++) this.tone(2900, i === times - 1 ? 0.55 : 0.22, 0.16, 'square', 2700, i * 0.32);
  }

  goal(): void {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, 0.18, 'triangle', f, i * 0.09));
    this.whistle(1);
  }

  /** Rebote metálico en el palo o travesaño. */
  post(power = 0.8): void {
    this.tone(820, 0.24, 0.22 * power + 0.08, 'triangle', 760);
    this.tone(1240, 0.18, 0.14 * power + 0.05, 'sine', 1180);
  }

  /** Atajada: golpe firme + acento ascendente. */
  save(): void {
    this.tone(330, 0.14, 0.2, 'triangle', 520);
    this.tone(660, 0.22, 0.18, 'sine', 880, 0.06);
  }

  /** Empate y arranque del Gol de Oro. */
  golden(): void {
    [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.42, 0.18, 'sawtooth', f * 1.02, i * 0.08));
    this.whistle(2);
  }

  /** Cuenta regresiva de los últimos 10 segundos. */
  tick(urgent = false): void {
    this.tone(urgent ? 980 : 680, 0.07, urgent ? 0.15 : 0.09, 'sine', urgent ? 960 : 660);
  }

  /** Fanfarria al terminar el partido. */
  victory(): void {
    this.whistle(3);
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.55, 0.16, 'triangle', f, 0.45 + i * 0.08));
  }

  private tone(freq: number, length: number, level: number, type: OscillatorType, to: number, delay = 0): void {
    this.mix.tone(freq, to, length, type, level, delay, 1);
  }
}
