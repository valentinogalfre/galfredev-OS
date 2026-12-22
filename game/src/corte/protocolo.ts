import type { Comun } from '../pared/sala.ts';
import type { Cosa, Fase, Modo } from './sim.ts';

/** Lo que la pared le cuenta a todos los celulares. */
export interface EstadoCorte extends Comun {
  modo: Modo;
  dif: 0 | 1 | 2;
  /** Hasta cuántos se completa con vecinos que juegan solos: 0, 3 o 6. */
  bots: 0 | 3 | 6;
  /** La luz de luna, para las piezas que no quedan del todo oscuras. */
  luna: boolean;
  desde: number;
  piso: number;
  paso: Fase;
  premios?: { id: number; titulo: string; por: string }[];
  gano?: boolean;
}

/** Lo que la pared le cuenta a uno solo, varias veces por segundo pero solo si cambió. */
export interface MiEstado {
  /** Batería de 0 a 20, vidas, la cosa que lleva, si lleva un fusible, y qué tan cerca hay uno (0 a 3). */
  b: number; v: number; c: Cosa | ''; f: 0 | 1; cal: 0 | 1 | 2 | 3;
  /** Al lado del generador parado; prendida; polillas; en el suelo y cuánto falta (0 a 10); segundos para otro flash. */
  cu: 0 | 1; on: 0 | 1; po: number; ca: 0 | 1; vu: number; fl: number;
  /** Hace de sombra, y cuántos segundos falta para que vuelva. */
  so: 0 | 1; af: number;
}
export type Aviso = { e: 'susto' | 'cae' | 'vuelve' | 'agarra' | 'pone' | 'cosa' | 'sinpila' | 'mimo' | 'polilla' | 'luces' | 'cuerda' };
/** El mapa entero, solo para quien hace de sombra: vecinos (lugar, para dónde apunta y si está caído), fusibles y uno mismo. */
export interface Mapa { m: [number, number, number, number][]; q: [number, number][]; yo: [number, number]; k: number }
