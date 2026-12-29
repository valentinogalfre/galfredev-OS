import type { Persona } from '../mando/persona.ts';

/** Los vecinos que juegan solos, siempre los mismos: se les termina tomando cariño. */
export const BOTS: readonly Persona[] = [
  { n: 'Norma', c: 4, f: 10 }, { n: 'Cacho', c: 5, f: 4, a: 1 }, { n: 'Beba', c: 7, f: 8, a: 7 }, { n: 'Tito', c: 6, f: 5 }, { n: 'Chiche', c: 2, f: 7, a: 5 }, { n: 'Pocho', c: 3, f: 9, a: 6 },
];
/** Desde qué número van los bots, para no pisar los de la sala. */
export const BOT = 100;
