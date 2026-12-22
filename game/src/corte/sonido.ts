import { Mixer, type Loop, type Span } from '../mezcla';
import { CLIPS } from '../assets/corte-clips';
import url from '../assets/corte.ogg';
import type { Suceso } from './sim';

/** Lo que se oye: un fondo grave mientras está todo negro, y una música que aprieta cuando vuelve la luz. */
export class Sonido {
  readonly mesa = new Mixer(14, 0.95);
  private fondo: Loop | null = null;
  private cual = '';
  private nacio = 0;

  constructor() { this.mesa.load(url); }

  suena(n: keyof typeof CLIPS, vol = 1, tono = 1, prio = 1): void { this.mesa.play(CLIPS[n] as Span, vol, tono, 0, prio); }

  /** Qué fondo corresponde: '' es silencio. */
  ambiente(n: '' | 'musicNoche' | 'musicAguante'): void {
    if (n === this.cual || (n && !this.mesa.ready)) return;
    this.cual = n;
    this.fondo?.stop(n === 'musicAguante' ? 0.4 : 1.2);
    this.fondo = n ? this.mesa.loop(CLIPS[n] as Span, n === 'musicNoche' ? 0.55 : 0.6, n === 'musicNoche' ? 2.4 : 0.5) : null;
  }

  suceso(s: Suceso, ahora: number): void {
    const vario = 0.94 + Math.random() * 0.12;
    switch (s.t) {
      case 'susto': this.suena('susto', 0.95, vario, 5); break;
      case 'cae': this.suena('cae', 1, 1, 5); break;
      case 'vuelve': this.suena('vuelve', 0.9, 1, 4); break;
      case 'agarra': this.suena('agarra', 0.9, 1, 4); break;
      case 'suelta': this.suena('suelta', 0.7, vario, 2); break;
      case 'pone': this.suena('pone', 1, 1, 6); break;
      case 'arranca': this.suena('arranca', 0.9, 1, 6); break;
      case 'luces': this.suena('luces', 1, 1, 9); break;
      case 'flash': this.suena('flash', 0.8, vario, 3); break;
      case 'cuerda': this.suena('cuerda', 0.9, vario, 3); break;
      case 'generador': this.suena('motor', 0.9, 1, 4); break;
      case 'tose': this.suena('tose', 0.9, 1, 4); break;
      case 'lampara': case 'prende': this.suena('click', 0.6, vario, 1); break;
      case 'cosa': this.suena('cosa', 0.7, 1, 2); break;
      case 'usa': this.suena('bengala', 0.7, vario, 2); break;
      case 'sinpila': this.suena('sinpila', 0.8, 1, 3); break;
      case 'polilla': this.suena('polilla', 0.9, vario, 2); break;
      case 'mimo': this.suena('ronron', 1, 1, 3); break;
      case 'roba': this.suena('roba', 0.9, 1, 4); break;
      case 'quema': this.suena('quema', s.tipo === 'jefe' ? 1 : 0.6, s.tipo === 'ropero' ? 0.7 : vario, 2); break;
      case 'golpejefe': this.suena('rugido', 0.9, vario, 4); break;
      case 'foco': this.suena('foco', 1, 1, 5); break;
      case 'nace':
        // Con muchas naciendo a la vez, un susurro alcanza.
        if (s.tipo === 'jefe') this.suena('rugido', 1, 0.8, 6);
        else if (ahora - this.nacio > 3200) { this.nacio = ahora; this.suena('nace', 0.5, vario, 0); }
        break;
      case 'piso': this.suena('ascensor', 0.8, 1, 5); break;
      case 'todos': this.suena('todos', 1, 1, 9); break;
      default: break;
    }
  }
}
