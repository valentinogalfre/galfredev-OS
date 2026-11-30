import { Mixer } from '../mezcla';
import { CLIPS } from '../assets/futbol-clips';
import bankUrl from '../assets/futbol.wav?url';

/** Los sonidos del fútbol, armados de antemano en un archivo (tools/sonido/juegos.mjs): pelota, silbato, palo y tribuna. */
export class Whistle {
  private readonly mix = new Mixer(10, 1);

  constructor() { this.mix.load(bankUrl); }

  /** Más fuerte y más agudo cuanto más fuerte fue la patada. */
  kick(power: number): void { this.mix.play(CLIPS.kick, 0.25 + power * 0.4, 0.85 + power * 0.35); }

  /** Corto para sacar del medio, tres para el final. */
  whistle(times = 1, delay = 0): void {
    for (let i = 0; i < times; i++) this.mix.play(i === times - 1 && times > 1 ? CLIPS.whistleLong : CLIPS.whistle, 0.4, 1, delay + i * 0.32, 2);
  }

  goal(): void { this.mix.play(CLIPS.goal, 0.6, 1, 0, 2); this.whistle(1); }

  /** Rebote metálico en el palo o travesaño. */
  post(power = 0.8): void { this.mix.play(CLIPS.post, 0.25 + power * 0.3, 0.97 + Math.random() * 0.06, 0, 1); }

  /** Atajada: golpe firme y la tribuna que respira. */
  save(): void { this.mix.play(CLIPS.save, 0.45, 1, 0, 1); }

  /** Empate y arranque del Gol de Oro. */
  golden(): void { this.mix.play(CLIPS.golden, 0.55, 1, 0, 2); this.whistle(2); }

  /** Cuenta regresiva de los últimos 10 segundos. */
  tick(urgent = false): void { this.mix.play(urgent ? CLIPS.tickUrgent : CLIPS.tick, urgent ? 0.4 : 0.28, 1, 0, 1); }

  /** Pitazo final y fanfarria. */
  victory(): void { this.whistle(3); this.mix.play(CLIPS.victory, 0.6, 1, 0.45, 2); }
}
