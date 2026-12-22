/** El campeonato y los récords. No sabe nada de pantallas ni de celulares. */
export const PUNTOS = [10, 8, 6, 5, 4, 3, 2, 1] as const;

export interface Renglon { id: number; puntos: number; ganadas: number; /** Lo que sumó en la última carrera, y en qué puesto llegó. */ ultima: number; puesto: number }

/** La tabla después de una carrera, con [llegada] del primero al último. Los vecinos también suman: ganarles vale. */
export function sumar(tabla: readonly Renglon[], llegada: readonly number[]): Renglon[] {
  const t = tabla.map((r) => ({ ...r, ultima: 0, puesto: 99 }));
  llegada.forEach((id, i) => {
    let r = t.find((o) => o.id === id);
    if (!r) t.push((r = { id, puntos: 0, ganadas: 0, ultima: 0, puesto: 99 }));
    r.ultima = PUNTOS[i] ?? 0;
    r.puesto = i + 1;
    r.puntos += r.ultima;
    if (i === 0) r.ganadas++;
  });
  // A igualdad de puntos va adelante el que ganó más carreras, y si no, el que mejor llegó en esta.
  return t.sort((a, b) => b.puntos - a.puntos || b.ganadas - a.ganadas || a.puesto - b.puesto);
}

/** Quien llega tarde a la copa sigue con los puntos del vecino al que le sacó el volante. */
export function heredar(tabla: readonly Renglon[], de: number, a: number): Renglon[] {
  return tabla.map((r) => (r.id === de ? { ...r, id: a } : r));
}

export interface Marca { n: string; t: number }
type Caja = Pick<Storage, 'getItem' | 'setItem'>;
const CLAVE = 'gd.premio.records';

export function records(caja: Caja): Record<string, Marca> {
  try {
    const r = JSON.parse(caja.getItem(CLAVE) || '{}') as Record<string, Marca>, van: Record<string, Marca> = {};
    if (r && typeof r === 'object') for (const k of Object.keys(r)) if (r[k] && typeof r[k].n === 'string' && r[k].t > 0) van[k] = { n: r[k].n, t: r[k].t };
    return van;
  } catch { return {}; }
}

/** Anota la vuelta si es la mejor del circuito. Devuelve si lo fue. */
export function batir(caja: Caja, circuito: string, m: Marca): boolean {
  const r = records(caja);
  if (r[circuito] && r[circuito].t <= m.t) return false;
  r[circuito] = m;
  try { caja.setItem(CLAVE, JSON.stringify(r)); } catch { /* sin almacenamiento, vale para esta vez */ }
  return true;
}
