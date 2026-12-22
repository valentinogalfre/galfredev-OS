import { Mixer, type Loop, type Span } from '../mezcla';
import { CLIPS } from '../assets/patas-clips';
import url from '../assets/patas.ogg';
import type { Cosa } from './cuartos';
import type { Suceso } from './sim';

const DE: Partial<Record<Cosa, keyof typeof CLIPS>> = { olla: 'olla', pecera: 'vidrio', tele: 'vidrio', parlante: 'mueble', lavarropas: 'mueble', sofa: 'mueble', colchon: 'mueble', mesa: 'madera', escritorio: 'madera', silla: 'madera', tablon: 'madera', banadera: 'olla', caja: 'carton', valija: 'carton', mochila: 'carton' };

/** Lo que se oye: una música que camina por el edificio y el ruido de todo lo que se cae al techo. */
export class Sonido {
  readonly mesa = new Mixer(14, 0.95);
  private fondo: Loop | null = null;
  private cual = '';
  private golpe = 0;

  constructor() { this.mesa.load(url); }

  suena(n: keyof typeof CLIPS, vol = 1, tono = 1, prio = 1, tarda = 0): void { this.mesa.play(CLIPS[n] as Span, vol, tono, tarda, prio); }

  ambiente(n: '' | 'musicSala' | 'musicEdificio' | 'musicFinal'): void {
    if (n === this.cual || (n && !this.mesa.ready)) return;
    this.cual = n;
    this.fondo?.stop(0.5);
    this.fondo = n ? this.mesa.loop(CLIPS[n] as Span, n === 'musicSala' ? 0.4 : 0.52, 0.5) : null;
  }

  suceso(s: Suceso, ahora: number, cerca: boolean): void {
    const vario = 0.94 + Math.random() * 0.12;
    switch (s.t) {
      case 'vuelta': this.suena(s.dir === -1 ? 'sube' : 'baja', cerca ? 0.62 : 0.3, vario, 2); break;
      case 'tropieza': this.suena('tropieza', 0.85, vario, 4); break;
      case 'cae': this.suena('cae', 0.9, vario, 5); break;
      case 'afuera': this.suena('afuera', 0.9, 1, 5, 0.5); break;
      case 'pop': this.suena('pop', 0.8, vario, 3); break;
      case 'empanada': this.suena('empanada', 0.55, vario, 1); break;
      case 'mate': this.suena('mate', 0.95, 1, 4); break;
      case 'casco': this.suena('casco', 0.8, 1, 3); break;
      case 'salto': this.suena('salto', 0.7, vario, 2); break;
      case 'elastica': this.suena('elastica', 0.9, vario, 3); break;
      case 'llega': this.suena('llega', 0.9, s.puesto === 1 ? 1 : 0.84, 5); break;
      case 'escobazo': this.suena('escoba', 1, vario, 6); break;
      case 'compas': this.suena('compas', 0.8, 1, 3); break;
      case 'cuenta': this.suena('cuenta', 0.9, 1, 6); break;
      case 'larga': this.suena('larga', 1, 1, 6); break;
      case 'mesa': this.suena('fanfarria', 0.95, 1, 8); break;
      case 'piso': this.suena('timbre', 0.7, 1, 4); break;
      case 'golpe':
        // Cuando cae todo junto, con unos pocos golpes alcanza.
        if (ahora - this.golpe > 55) { this.golpe = ahora; this.suena(DE[s.que] ?? 'mueble', Math.min(0.75, s.fuerza / 1100), vario, 0); }
        break;
      default: break;
    }
  }
}
