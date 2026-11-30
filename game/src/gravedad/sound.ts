import { Mixer, type Span } from '../mezcla';
import { CLIPS } from '../assets/gravedad-clips';
import bankUrl from '../assets/gravedad.wav?url';

/** Los sonidos de Gravedad, armados de antemano en un archivo (tools/sonido/juegos.mjs) y con tope de voces. */
export class Sound {
  private readonly mix = new Mixer(8, 1);
  muted = false;

  constructor() { this.mix.load(bankUrl); }

  private play(span: Span, vol: number, prio = 0, delay = 0): void {
    if (!this.muted) this.mix.play(span, vol, 0.97 + Math.random() * 0.06, delay, prio);
  }

  flip(dir: 1 | -1): void { this.play(dir === -1 ? CLIPS.flipUp : CLIPS.flipDown, 0.3); }
  land(): void { this.play(CLIPS.land, 0.2); }
  power(): void { this.play(CLIPS.power, 0.4, 1); }
  pulse(): void { this.play(CLIPS.pulse, 0.5, 1); }
  shield(): void { this.play(CLIPS.shield, 0.4, 1); }
  spark(): void { this.play(CLIPS.spark, 0.22); }
  fall(): void { this.play(CLIPS.fall, 0.4, 1); }
  arrive(): void { this.play(CLIPS.arrive, 0.45, 2); }
  die(): void { this.play(CLIPS.die, 0.45, 1); }
  beep(high: boolean): void { this.play(high ? CLIPS.beepHigh : CLIPS.beep, 0.4, 2); }
  win(): void { this.play(CLIPS.win, 0.5, 2); }
}
