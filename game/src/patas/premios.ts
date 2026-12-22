import type { Corredor, Cuenta } from './sim.ts';
import { cuantos, repartir as reparte, type Premio, type Titulo } from '../pared/premios.ts';

const TITULOS: Titulo<Cuenta>[] = [
  { titulo: 'Vecino insoportable', peso: 1.2, de: (c) => c.bromas, por: (n) => `Hizo tropezar a ${cuantos(n, 'vecino', 'vecinos')}` },
  { titulo: 'Se comió la docena', peso: 0.35, de: (c) => c.empanadas, por: (n) => cuantos(n, 'empanada', 'empanadas') },
  { titulo: 'Se llevó todo puesto', peso: 0.8, de: (c) => c.tropezones, por: (n) => cuantos(n, 'tropezón', 'tropezones') },
  { titulo: 'Visita al de abajo', peso: 1.6, de: (c) => c.caidas, por: (n) => `Se cayó ${cuantos(n, 'vez', 'veces')}` },
  { titulo: 'Cabeza de trompo', peso: 0.16, de: (c) => c.vueltas, por: (n) => `Se dio vuelta ${cuantos(n, 'vez', 'veces')}` },
  { titulo: 'Mate y a correr', peso: 2, de: (c) => c.mates, por: (n) => cuantos(n, 'mate', 'mates') },
  { titulo: 'Camina por los muebles', peso: 0.5, de: (c) => c.escalones, por: (n) => `Pisó ${cuantos(n, 'mueble', 'muebles')}` },
];
export const repartir = (gente: readonly Pick<Corredor, 'id' | 'cuenta'>[]): Premio[] => reparte(TITULOS, gente, { titulo: 'Vecino ejemplar', por: 'No molestó a nadie' });
