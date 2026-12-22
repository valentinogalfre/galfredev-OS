export interface Titulo<C> { titulo: string; /** Cuánto pesa una unidad de esto contra una de otra cosa. */ peso: number; de(c: C): number; por(n: number): string }
export interface Premio { id: number; titulo: string; por: string }
export const cuantos = (n: number, uno: string, muchos: string): string => `${n} ${n === 1 ? uno : muchos}`;

/** Un título para cada uno, y ninguno repetido: el que más se destacó en algo se lo lleva; a los demás les toca lo que les quede mejor. */
export function repartir<C>(titulos: readonly Titulo<C>[], gente: readonly { id: number; cuenta: C }[], resto: Omit<Premio, 'id'>): Premio[] {
  const quedan = titulos.slice(), faltan = gente.slice(), van: Premio[] = [];
  while (faltan.length) {
    let mejor: { v: { id: number; cuenta: C }; t: Titulo<C>; k: number } | null = null;
    for (const v of faltan) for (const t of quedan) {
      // Cuenta la diferencia con los demás, no el número solo.
      const n = t.de(v.cuenta), otros = gente.filter((o) => o !== v).reduce((m, o) => Math.max(m, t.de(o.cuenta)), 0), k = (n - otros * 0.5) * t.peso;
      if (n >= 1 && (!mejor || k > mejor.k)) mejor = { v, t, k };
    }
    if (!mejor) { for (const v of faltan) van.push({ id: v.id, ...resto }); break; }
    const { v, t } = mejor;
    van.push({ id: v.id, titulo: t.titulo, por: t.por(t.de(v.cuenta)) });
    quedan.splice(quedan.indexOf(t), 1);
    faltan.splice(faltan.indexOf(v), 1);
  }
  return gente.map((v) => van.find((p) => p.id === v.id)!);
}
