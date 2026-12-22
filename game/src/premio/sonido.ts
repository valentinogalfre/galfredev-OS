import { Mixer, type Loop, type Span } from '../mezcla';
import { CLIPS } from '../assets/premio-clips';
import url from '../assets/premio.ogg';
import type { Circuito } from './circuitos/trazados';
import type { Cuadro } from './cuadro';
import { REGLAS, type Suceso } from './sim';

type Clip = keyof typeof CLIPS;
const TEMA: Record<Circuito, Clip> = { costanera: 'musicCostanera', selva: 'musicSelva', puna: 'musicPuna', fin: 'musicFin' };
const BOCINA = ['bocina0', 'bocina1', 'bocina2', 'bocina3'] as const;

/** Lo que se oye: la música de cada lugar, un motor (el del que se mira) y todo lo que se lleva puesto. */
export class Sonido {
  readonly mesa = new Mixer(14, 0.95);
  private fondo: Loop | null = null; private motor: Loop | null = null; private gomas: Loop | null = null;
  private cual = '';
  private choque = 0; private campana = 0; private marco = 0; private volumen = -1; private apurada = false;

  constructor() { this.mesa.load(url); }

  suena(n: Clip, vol = 1, tono = 1, prio = 1, tarda = 0): void { this.mesa.play(CLIPS[n] as Span, vol, tono, tarda, prio); }

  /** La música del circuito. En la última vuelta se apura. */
  ambiente(c: Circuito | null, vol: number, apuro = false): void {
    if (c && !this.mesa.ready) return;
    const clave = c ?? '';
    if (clave !== this.cual) {
      this.cual = clave;
      this.fondo?.stop(0.4);
      this.fondo = c ? this.mesa.loop(CLIPS[TEMA[c]] as Span, vol, 0.4) : null;
      this.volumen = vol;
      this.apurada = false;
    }
    if (vol !== this.volumen) { this.volumen = vol; this.fondo?.level(vol); }
    if (apuro !== this.apurada) { this.apurada = apuro; this.fondo?.pitch(apuro ? 1.07 : 1, 0.4); }
  }

  /** El motor y las gomas del que está en cámara. Con `null`, se callan. */
  marcha(c: Cuadro | null, foco: number, fuerte: number, ahora: number): void {
    // Quince veces por segundo alcanza: cada cambio es trabajo para la placa.
    if (!this.mesa.ready || ahora - this.marco < 66) return;
    this.marco = ahora;
    const a = c?.autos.find((o) => o.id === foco);
    if (!this.motor && a) { this.motor = this.mesa.loop(CLIPS.musicMotor as Span, 0, 0.1); this.gomas = this.mesa.loop(CLIPS.musicDerrape as Span, 0, 0.1); }
    if (!a) { this.motor?.level(0, 0.2); this.gomas?.level(0, 0.05); return; }
    const k = a.v / REGLAS.tope, base = [1.05, 0.72, 0.8, 1.55][a.auto];
    // Tres cambios: la altura sube, cae y vuelve a subir, que es lo que hace que un motor suene a que acelera.
    const cambio = Math.min(2.999, k * 3.2), vueltas = 0.62 + (cambio % 1) * 0.5 + Math.floor(cambio) * 0.16;
    this.motor?.pitch(base * (k < 0.04 && a.aprieta ? 0.95 : vueltas) * (a.turbo ? 1.18 : 1), 0.06);
    this.motor?.level(fuerte * (0.12 + Math.min(1, k) * 0.1 + (a.turbo ? 0.05 : 0)), 0.1);
    this.gomas?.level(a.derrapa ? fuerte * 0.2 : 0, 0.05);
  }

  /** [cerca]: si le pasa a alguien que juega o al que está en cámara. Lo demás suena bajito o no suena. */
  suceso(s: Suceso, cerca: boolean, auto: number, ahora: number): void {
    const vario = 0.94 + Math.random() * 0.12, v = cerca ? 1 : 0.35;
    switch (s.t) {
      case 'muro': this.suena('muro', v * (0.4 + s.fuerza * 0.5), vario, cerca ? 4 : 1); break;
      case 'choque': if (ahora - this.choque > 140) { this.choque = ahora; this.suena('choque', v * (0.3 + s.fuerza * 0.6), vario * (auto === 1 ? 0.8 : 1), cerca ? 3 : 0); } break;
      case 'empuje': if (cerca) this.suena('empuje', 0.6, 1, 2); break;
      case 'salta': if (cerca) this.suena('salta', 0.6, vario, 2); break;
      case 'cae': if (cerca) this.suena('cae', 0.35 + s.fuerza * 0.5, vario, 2); break;
      case 'listo': if (cerca) this.suena('listo', 0.4, [1, 1.19, 1.5][s.nivel - 1], 3); break;
      case 'turbo': this.suena('turbo', v * (0.35 + s.nivel * 0.15), [0.9, 1, 1.14][s.nivel - 1], cerca ? 4 : 1); break;
      case 'bocina': this.suena(BOCINA[auto], v * 0.6, 1, cerca ? 3 : 1); break;
      case 'largada': this.suena(s.bien ? 'turbo' : 'charco', v * 0.6, s.bien ? 1.1 : 0.6, 4); break;
      case 'cosa': this.suena(s.tipo === 'llama' ? 'llama' : s.tipo === 'cubierta' ? 'goma' : 'charco', v * 0.8, vario, 4); break;
      case 'barrera': this.suena('choque', v * 0.6, 0.8, 2); break;
      case 'vuelta': if (cerca) this.suena('vuelta', 0.6, s.mejor ? 1.12 : 1, 4); break;
      case 'llega': this.suena('llega', v * 0.9, s.puesto === 1 ? 1 : 0.84, 6); if (s.puesto === 1) this.suena('gente', 0.7, 1, 5, 0.2); break;
      case 'tira': this.suena('goma', 0.6, 0.8, 3); break;
      case 'alienta': this.suena('gente', 0.5, 1.15, 3); break;
      case 'aviso': this.suena('aviso', 0.6, 1, 6); break;
      case 'empieza': this.suena(s.que === 'tren' ? 'tren' : s.que === 'aguacero' ? 'trueno' : s.que === 'viento' ? 'viento' : 'llama', 0.85, s.que === 'llamas' ? 0.8 : 1, 6); break;
      default: break;
    }
  }

  /** La campana del paso a nivel, mientras está baja la barrera. */
  cruce(baja: boolean, ahora: number): void {
    if (!baja || ahora - this.campana < 1450) return;
    this.campana = ahora;
    this.suena('campana', 0.34, 1, 2);
  }
}
