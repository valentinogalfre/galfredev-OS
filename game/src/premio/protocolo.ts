import type { Comun } from '../pared/sala.ts';
import type { Premio } from '../pared/premios.ts';
import type { Circuito } from './circuitos/trazados.ts';
import type { Sorpresa } from './sim.ts';

export type Vueltas = 2 | 3 | 5;
/** Lo que la pared le cuenta a todos los celulares. La carrera en sí va aparte, en cuadros. */
export interface EstadoPremio extends Comun {
  circuito: Circuito;
  /** Los cuatro circuitos seguidos, por puntos; si no, una carrera sola. */
  copa: boolean;
  vueltas: Vueltas;
  /** Hasta cuántos se completa con vecinos que manejan solos. */
  bots: 0 | 4 | 7;
  /** Qué vehículo eligió cada uno. */
  autos: Record<number, number>;
  paso: 'corre' | 'mesa';
  /** Cuál de las carreras de la copa es, desde 0. */
  numero: number;
  /** Los que están en la pista: número, vehículo, color, cara, nombre y lo que lleva puesto. */
  corren?: [number, number, number, number, string, number][];
  /** Al terminar: número, puntos en total y los que sumó recién. */
  tabla?: [number, number, number][];
  premios?: Premio[];
  /** Quién tiene la mejor vuelta de este circuito, y si es de ahora. */
  record?: { n: string; t: number; ya?: boolean };
}

/** Lo que siente un solo celular. */
export type Aviso = { e: 'muro' | 'choque' | 'empuje' | 'cae' | 'turbo' | 'listo' | 'largada' | 'ahogado' | 'cosa' | 'barrera' | 'vuelta' | 'llega' | 'aviso' | 'aliento' | 'goma' | 'cuenta' | 'ya'; v?: number };

/** Lo que se avisa antes de cada sorpresa, y qué hacer. */
export const AVISOS: Record<Sorpresa, (lado: number) => [string, string]> = {
  tren: () => ['¡Viene el tren!', 'Esperá, o pasalo por la rampa'],
  llamas: () => ['¡Llamas en la ruta!', 'Con la bocina se apuran'],
  aguacero: () => ['¡Se larga con todo!', 'Ojo con los charcos'],
  viento: (lado) => [lado > 0 ? '‹ ‹ ¡Viento!' : '¡Viento! › ›', `Te lleva para la ${lado > 0 ? 'izquierda' : 'derecha'}`],
};
