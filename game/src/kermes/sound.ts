/**
 * Los sonidos de la kermés. Están armados de antemano en un solo archivo (tools/sonido/juegos.mjs): bronces, maderas,
 * campanas y un organito de calesita, en vez de pitidos hechos al vuelo. La mesa les pone un tope de voces.
 */
import { Mixer, type Loop } from '../mezcla';
import { CLIPS } from '../assets/kermes-clips';
import bankUrl from '../assets/kermes.wav?url';

const vary = (): number => 0.95 + Math.random() * 0.1;

export class Sound {
  private readonly mix = new Mixer(14, 1);
  private last: Record<string, number> = {};
  private musicLevel = 0;
  private fast = false;
  private song: Loop | null = null;
  private want = 0;
  private wantFast = false;
  private retry = 0;

  constructor() { this.mix.load(bankUrl); }

  /** De 0 a 1. */
  setVolume(v: number): void { this.mix.setVolume(v); }

  private often(key: string, gap: number): boolean {
    const now = performance.now();
    if (now - (this.last[key] || 0) < gap) return true;
    this.last[key] = now;
    return false;
  }

  // --- La noche ---
  /** El clac de la ruleta contra el puntero. */
  clack(): void { if (!this.often('clack', 30)) this.mix.play(CLIPS.clack, 0.3, vary()); }
  land(): void { this.mix.play(CLIPS.land, 0.5, 1, 0, 2); }
  coin(delay = 0): void { this.mix.play(CLIPS.coin, 0.3, vary(), delay, 1); }
  ready(): void { this.mix.play(CLIPS.ready, 0.36, 1, 0, 1); }
  steal(): void { this.mix.play(CLIPS.steal, 0.5, 1, 0, 2); }
  shield(): void { this.mix.play(CLIPS.shield, 0.45, 1, 0, 2); }
  prize(): void { this.mix.play(CLIPS.prize, 0.45, 1, 0, 2); }
  whoosh(): void { this.mix.play(CLIPS.whoosh, 0.36, 1, 0, 1); }
  count(): void { this.mix.play(CLIPS.count, 0.4, 1, 0, 2); }
  go(): void { this.mix.play(CLIPS.go, 0.5, 1, 0, 2); }
  end(): void { this.mix.play(CLIPS.end, 0.5, 1, 0, 2); }
  leader(): void { this.mix.play(CLIPS.leader, 0.4, 1, 0, 1); }
  fanfare(): void { this.mix.play(CLIPS.fanfare, 0.6, 1, 0, 2); }
  firework(): void { this.mix.play(CLIPS.firework, 0.5, vary(), 0, 1); }
  cheer(): void { this.mix.play(CLIPS.cheer, 0.4, vary(), 0, 1); }

  // --- Los puestos ---
  throw(): void { if (!this.often('throw', 40)) this.mix.play(CLIPS.throw, 0.26, vary()); }
  can(gold: boolean): void {
    if (gold) this.mix.play(CLIPS.canGold, 0.5, 1, 0, 2);
    else if (!this.often('can', 25)) this.mix.play(CLIPS.can, 0.34, 0.85 + Math.random() * 0.4);
  }
  miss(): void { if (!this.often('miss', 60)) this.mix.play(CLIPS.miss, 0.3); }
  /** El martillazo, y la pesa que sube más aguda cuanto más fuerte fue. */
  thud(power: number): void { this.mix.play(CLIPS.thud, 0.6, 1, 0, 2); this.mix.play(CLIPS.rise, 0.3, 0.7 + power * 0.9, 0.03, 1); }
  bell(): void { this.mix.play(CLIPS.bell, 0.55, 1, 0.4, 2); }
  plant(): void { this.mix.play(CLIPS.plant, 0.36, 1, 0, 1); }
  bump(big: boolean): void { if (!this.often('bump', 60)) this.mix.play(big ? CLIPS.bumpBig : CLIPS.bump, big ? 0.5 : 0.32, vary(), 0, big ? 1 : 0); }
  ram(): void { this.mix.play(CLIPS.ram, 0.34, vary(), 0, 1); }
  fall(): void { this.mix.play(CLIPS.fall, 0.45, 1, 0, 1); }
  crack(): void { this.mix.play(CLIPS.crack, 0.55, 1, 0, 2); }
  quack(good: boolean): void { this.mix.play(good ? CLIPS.quackGood : CLIPS.quackBad, 0.4, vary(), 0, 1); }
  splash(): void { if (!this.often('splash', 80)) this.mix.play(CLIPS.splash, 0.34, vary()); }
  sit(): void { this.mix.play(CLIPS.sit, 0.4, vary(), 0, 1); }
  trip(): void { this.mix.play(CLIPS.trip, 0.4, 1, 0, 1); }
  lose(): void { this.mix.play(CLIPS.lose, 0.45, 1, 0, 2); }
  ring(bonus: boolean): void { this.mix.play(bonus ? CLIPS.ringBonus : CLIPS.ring, 0.5, 1, 0, 2); }
  slap(): void { this.mix.play(CLIPS.slap, 0.4, vary(), 0, 1); }
  feint(): void { this.mix.play(CLIPS.feint, 0.26, 1); }

  // --- La música ---
  /** `level` de 0 a 1; cero la corta en seco (así se oye la parada de las sillas). */
  music(level: number, fast = false): void {
    this.want = level;
    this.wantFast = fast;
    this.tune();
  }

  /** Pone la música como se pidió; si el archivo todavía no bajó o la placa duerme, insiste hasta que pueda. */
  private tune(): void {
    const level = this.want, fast = this.wantFast;
    if (level === this.musicLevel && (fast === this.fast || level === 0)) return;
    if (level > 0 && (!this.mix.wake() || !this.mix.ready || !this.mix.running)) {
      if (!this.retry) this.retry = window.setTimeout(() => { this.retry = 0; this.tune(); }, 400);
      return;
    }
    if (this.song && (level === 0 || fast !== this.fast)) { this.song.stop(0.04); this.song = null; }
    this.musicLevel = level;
    this.fast = fast;
    if (level === 0) return;
    if (this.song) this.song.level(level * 0.5);
    else this.song = this.mix.loop(fast ? CLIPS.musicFast : CLIPS.music, level * 0.5, 0.2);
  }
}
