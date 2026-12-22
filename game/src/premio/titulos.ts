import type { Corredor, Cuenta } from './sim.ts';
import { cuantos, repartir as reparte, type Premio, type Titulo } from '../pared/premios.ts';

const segundos = (n: number, que: string): string => `${cuantos(n, 'segundo', 'segundos')} ${que}`;
const TITULOS: Titulo<Cuenta>[] = [
  { titulo: 'Rey del derrape', peso: 0.45, de: (c) => Math.round(c.derrape), por: (n) => segundos(n, 'de costado') },
  { titulo: 'Pie de plomo', peso: 0.8, de: (c) => c.turbos, por: (n) => cuantos(n, 'turbo', 'turbos') },
  { titulo: 'Autito chocador', peso: 0.9, de: (c) => c.golpes, por: (n) => `Se llevó puestos a ${n}` },
  { titulo: 'Amigo del guardarraíl', peso: 1.1, de: (c) => c.muros, por: (n) => cuantos(n, 'saludo', 'saludos') },
  { titulo: 'Va de colado', peso: 0.7, de: (c) => Math.round(c.chupada), por: (n) => segundos(n, 'pegado atrás de otro') },
  { titulo: 'Piloto de avión', peso: 1.3, de: (c) => Math.round(c.aire), por: (n) => segundos(n, 'en el aire') },
  { titulo: 'Peligro para la fauna', peso: 2.2, de: (c) => c.llamas, por: (n) => `Saludó a ${cuantos(n, 'llama', 'llamas')}` },
  { titulo: 'Bocina fácil', peso: 0.5, de: (c) => c.bocinas, por: (n) => cuantos(n, 'bocinazo', 'bocinazos') },
  { titulo: 'Turismo rural', peso: 0.8, de: (c) => Math.round(c.banquina), por: (n) => segundos(n, 'por la banquina') },
  { titulo: 'Trompo profesional', peso: 1.8, de: (c) => c.trompos, por: (n) => cuantos(n, 'trompo', 'trompos') },
];
export const repartir = (gente: readonly Pick<Corredor, 'id' | 'cuenta'>[]): Premio[] => reparte(TITULOS, gente, { titulo: 'Manejo defensivo', por: 'Ni un rayón' });

/** En la copa cuentan las cuatro carreras juntas. */
export function juntar(a: Cuenta | undefined, b: Cuenta): Cuenta {
  if (!a) return { ...b };
  const r = { ...a };
  for (const k of Object.keys(b) as (keyof Cuenta)[]) r[k] += b[k];
  return r;
}
