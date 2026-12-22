import type { Comun } from '../pared/sala.ts';
import type { Premio } from '../pared/premios.ts';
import type { Fase } from './sim.ts';

/** Lo que la pared le cuenta a todos los celulares. */
export interface EstadoPatas extends Comun {
  pisos: 1 | 3 | 5;
  dif: 0 | 1 | 2;
  /** Hasta cuántos se completa con vecinos que corren solos. */
  bots: 0 | 4 | 6;
  piso: number;
  paso: Fase;
  premios?: (Premio & { puntos: number })[];
}

/** Lo que la pared le cuenta a uno solo, hasta diez veces por segundo y solo si cambió. */
export interface MiEstado {
  /** Vidas; para dónde tira, tal como se ve en la pared (1 abajo, −1 arriba); en qué cuarto está; en qué puesto va. */
  v: number; d: 1 | -1; q: number; p: number;
  /** En la burbuja; afuera de la carrera; ya llegó; con mate; con casco. */
  bu: 0 | 1; af: 0 | 1; ll: 0 | 1; tu: 0 | 1; ca: 0 | 1;
}
export type Aviso = { e: 'tropieza' | 'cae' | 'pop' | 'empanada' | 'mate' | 'casco' | 'llega' | 'afuera' | 'broma' | 'sacudon' | 'elastica' | 'compas' | 'larga' | 'pego' };
