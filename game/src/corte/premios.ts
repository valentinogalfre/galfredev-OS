import type { Cuenta, Vecino } from './sim.ts';

/** Un título para cada uno, y ninguno repetido: el que más se destacó en algo se lo lleva; a los demás les toca lo que les quede mejor. */
const TITULOS: { titulo: string; peso: number; de: (c: Cuenta) => number; por: (n: number) => string }[] = [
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
const cuantos = (n: number, uno: string, muchos: string): string => `${n} ${n === 1 ? uno : muchos}`;

export function repartir(gente: readonly Pick<Vecino, 'id' | 'cuenta'>[]): { id: number; titulo: string; por: string }[] {
  const quedan = TITULOS.slice(), faltan = gente.slice(), van: { id: number; titulo: string; por: string }[] = [];
  while (faltan.length) {
    let mejor: { v: (typeof faltan)[number]; t: (typeof quedan)[number]; k: number } | null = null;
    for (const v of faltan) for (const t of quedan) {
      // Cuenta la diferencia con los demás, no el número solo.
      const n = t.de(v.cuenta), otros = gente.filter((o) => o !== v).reduce((m, o) => Math.max(m, t.de(o.cuenta)), 0), k = (n - otros * 0.5) * t.peso;
      if (n >= 1 && (!mejor || k > mejor.k)) mejor = { v, t, k };
    }
    if (!mejor) { for (const v of faltan) van.push({ id: v.id, titulo: 'Vecino ilustre', por: 'Estuvo hasta el final' }); break; }
    van.push({ id: mejor.v.id, titulo: mejor.t.titulo, por: mejor.t.por(mejor.t.de(mejor.v.cuenta)) });
    quedan.splice(quedan.indexOf(mejor.t), 1);
    faltan.splice(faltan.indexOf(mejor.v), 1);
  }
  return gente.map((v) => van.find((p) => p.id === v.id)!);
}
