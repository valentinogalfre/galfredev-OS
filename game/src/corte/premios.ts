import type { Cuenta, Vecino } from './sim.ts';
import { cuantos, repartir as reparte, type Premio, type Titulo } from '../pared/premios.ts';

const TITULOS: Titulo<Cuenta>[] = [
  { titulo: 'Electricista matriculado', peso: 3, de: (c) => c.fusibles, por: (n) => `Puso ${cuantos(n, 'fusible', 'fusibles')}` },
  { titulo: 'Ángel de la guarda', peso: 4, de: (c) => c.levantadas, por: (n) => `Levantó a ${cuantos(n, 'vecino', 'vecinos')}` },
  { titulo: 'Terror de las sombras', peso: 0.8, de: (c) => c.quemadas, por: (n) => `Quemó ${cuantos(n, 'sombra', 'sombras')}` },
  { titulo: 'Amigo del gato', peso: 5, de: (c) => c.gato, por: (n) => `${cuantos(n, 'mimo', 'mimos')} en plena oscuridad` },
  { titulo: 'Encargado del generador', peso: 4, de: (c) => c.cuerda, por: (n) => `Lo arrancó ${cuantos(n, 'vez', 'veces')}` },
  { titulo: 'Paparazzi', peso: 0.7, de: (c) => c.flashes, por: (n) => cuantos(n, 'flash', 'flashes') },
  { titulo: 'Corazón de pollo', peso: 0.9, de: (c) => c.sustos, por: (n) => cuantos(n, 'susto', 'sustos') },
  { titulo: 'Camina dormido', peso: 0.12, de: (c) => Math.floor(c.oscuras), por: (n) => `${cuantos(n, 'segundo', 'segundos')} con la linterna apagada` },
  { titulo: 'Maratonista de pasillo', peso: 0.012, de: (c) => Math.floor(c.pasos / 45), por: (n) => `${cuantos(n, 'metro', 'metros')} en pantuflas` },
];

export const repartir = (gente: readonly Pick<Vecino, 'id' | 'cuenta'>[]): Premio[] => reparte(TITULOS, gente, { titulo: 'Vecino ilustre', por: 'Estuvo hasta el final' });
