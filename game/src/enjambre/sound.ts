/**
 * Los sonidos de Enjambre. Están todos armados de antemano en un solo archivo (tools/sonido/enjambre.mjs): campanas
 * de vidrio, golpes con cuerpo y una sala chica alrededor, en vez de pitidos hechos al vuelo. En la partida cada
 * efecto es una sola fuente y hay un tope de voces, así la placa del proyector no se queda sin tiempo y el sonido
 * no se corta cuando hay cien bichos en pantalla.
 */
import { Mixer, type Loop, type Span } from '../mezcla';
import { CLIPS } from '../assets/enjambre-clips';
import bankUrl from '../assets/enjambre.wav?url';

/** La menor pentatónica, en semitonos: los cristales suben por acá y nunca desentonan. */
const PENTA = [0, 3, 5, 7, 10, 12, 15, 17, 19];
const vary = (): number => 0.96 + Math.random() * 0.08;
const FIRE0: Span[] = [CLIPS.fire0a, CLIPS.fire0b, CLIPS.fire0c], DIE: Span[] = [CLIPS.diea, CLIPS.dieb, CLIPS.diec], IMP: Span[] = [CLIPS.impa, CLIPS.impb];
const FIRE: Span[] = [CLIPS.fire0a, CLIPS.fire1, CLIPS.fire2, CLIPS.fire3, CLIPS.fire4, CLIPS.fire5];
const PICK: Span[] = [CLIPS.pick0, CLIPS.pick1, CLIPS.pick2, CLIPS.pick3];

/** Qué tan importante es cada cosa cuando no entran todas: 0 relleno, 1 lo que le pasa al jugador, 2 lo que no se puede perder. */
export class Sound {
  private readonly mix = new Mixer(12, 1);
  private last: Record<string, number> = {};
  private turn = 0;
  private combo = 0;
  private comboAt = 0;
  private mode = 0;
  private song: Loop | null = null;

  constructor() { this.mix.load(bankUrl); }

  /** Para medir cuánto se le pide a la placa. */
  get count(): { played: number; dropped: number; nodes: number } { return this.mix.count; }

  /** De 0 a 1. */
  setVolume(v: number): void { this.mix.setVolume(v); }

  /** Deja pasar un sonido de cada tipo cada [gap] milisegundos: cien bajas juntas no son cien sonidos. */
  private ok(key: string, gap: number): boolean {
    const now = performance.now();
    if (now - (this.last[key] || 0) < gap) return false;
    this.last[key] = now;
    return true;
  }

  /** La música de fondo: 0 nada, 1 la sala, 2 jefe. Si el archivo todavía no bajó, lo vuelve a intentar al próximo cuadro. */
  music(mode: number): void {
    if (mode === this.mode) return;
    if (mode > 0 && (!this.mix.wake() || !this.mix.ready || !this.mix.running)) return;
    this.mode = mode;
    if (this.song) this.song.stop(0.8);
    this.song = mode === 0 ? null : this.mix.loop(mode === 2 ? CLIPS.music2 : CLIPS.music1, mode === 2 ? 0.34 : 0.26, 1.2);
    if (mode > 0 && !this.song) this.mode = -1;
  }

  die(): void { if (this.ok('die', 80)) this.mix.play(DIE[this.turn++ % 3], 0.16, vary()); }
  /** Juntar cristales seguidos sube una escala; los que valen más suman su brillo. */
  gem(tier = 0): void {
    const now = performance.now();
    if (tier === 0 && now - (this.last.gem || 0) < 60) return;
    this.last.gem = now;
    this.combo = now - this.comboAt < 450 ? Math.min(8, this.combo + 1) : 0;
    this.comboAt = now;
    const pitch = Math.pow(2, PENTA[this.combo] / 12);
    this.mix.play(CLIPS.gem, 0.16 + tier * 0.03, pitch, 0, tier > 0 ? 1 : 0);
    if (tier === 1) this.mix.play(CLIPS.gem, 0.12, pitch * 1.5, 0.04, 1);
    if (tier >= 2) this.mix.play(CLIPS.gemBig, tier >= 3 ? 0.3 : 0.18, tier >= 3 ? 1 : 0.75, 0.03, 1);
  }
  heal(): void { this.mix.play(CLIPS.heal, 0.3, 1, 0, 1); }
  hurt(): void { if (this.ok('hurt', 150)) this.mix.play(CLIPS.hurt, 0.5, vary(), 0, 2); }
  dash(): void { this.mix.play(CLIPS.dash, 0.28, vary(), 0, 1); }
  boom(): void { if (this.ok('boom', 110)) this.mix.play(CLIPS.boom, 0.42, 0.9 + Math.random() * 0.2, 0, 1); }
  zap(): void { if (this.ok('zap', 130)) this.mix.play(CLIPS.zap, 0.16, vary()); }

  /** El disparo de cada arma: 0 triángulo, 1 misil, 2 dron, 3 fork, 4 fragmento, 5 definitiva. Bajito: es lo que más se repite. */
  fire(kind: number): void {
    if (!this.ok(`fire${kind}`, kind === 4 ? 170 : 105)) return;
    const k = Math.max(0, Math.min(5, kind));
    this.mix.play(k === 0 ? FIRE0[this.turn++ % 3] : FIRE[k], [0.14, 0.16, 0.09, 0.17, 0.07, 0.2][k], vary());
  }
  /** El aviso de peligro: dos golpes, siempre los mismos, para que se aprenda. */
  warn(): void { if (this.ok('warn', 250)) this.mix.play(CLIPS.warn, 0.3, 1, 0, 2); }
  slam(): void { if (this.ok('slam', 140)) this.mix.play(CLIPS.slam, 0.55, vary(), 0, 2); }
  phase(): void { this.mix.play(CLIPS.phase, 0.55, 1, 0, 2); }
  /** Un tiro que llega. */
  impact(): void { if (this.ok('impact', 70)) this.mix.play(IMP[this.turn++ % 2], 0.1, 0.9 + Math.random() * 0.25); }
  crit(): void { if (this.ok('crit', 110)) this.mix.play(CLIPS.crit, 0.2, vary(), 0, 1); }
  slash(): void { if (this.ok('slash', 90)) this.mix.play(CLIPS.slash, 0.24, vary()); }
  laser(): void { if (this.ok('laser', 130)) this.mix.play(CLIPS.laser, 0.2, vary()); }
  mark(): void { if (this.ok('mark', 200)) this.mix.play(CLIPS.mark, 0.2, 1, 0, 1); }
  pulse(): void { if (this.ok('pulse', 170)) this.mix.play(CLIPS.pulse, 0.3, vary()); }
  level(): void { this.mix.play(CLIPS.level, 0.5, 1, 0, 2); }
  /** Elegir una carta suena más grande cuanto más rara es. */
  pick(rarity = 0): void { this.mix.play(PICK[Math.max(0, Math.min(3, rarity))], 0.4, 1, 0, 2); }
  secret(): void { this.mix.play(CLIPS.secret, 0.35, 1, 0, 2); }
  /** Un minijefe o un incidente: una alarma corta de sala de servidores. */
  alarm(): void { this.mix.play(CLIPS.alarm, 0.36, 1, 0, 2); }
  boss(): void { this.mix.play(CLIPS.boss, 0.7, 1, 0, 2); }
  ult(): void { this.mix.play(CLIPS.ult, 0.55, 1, 0, 2); }
  quack(): void { if (this.ok('quack', 400)) this.mix.play(CLIPS.quack, 0.3, vary(), 0, 1); }
  win(): void { this.mix.play(CLIPS.win, 0.6, 1, 0, 2); }
  lose(): void { this.mix.play(CLIPS.lose, 0.55, 1, 0, 2); }
}
