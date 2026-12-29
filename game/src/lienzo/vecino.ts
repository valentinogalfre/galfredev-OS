import type { Atlas, Pincel } from './atlas.ts';
import type { Lienzo, Trozo } from './lienzo.ts';
import { TAU, caja, disco, ovalo, trazo } from './formas.ts';
import { dibujarCabeza, dibujarPuesto } from '../mando/cara.ts';
import { CARAS, PUESTOS, color, type Pinta } from '../mando/persona.ts';

/**
 * Los vecinos del edificio, en piyama. Se arman con piezas: las doce cabezas ya dibujadas y un cuerpo blanco que la
 * placa tiñe del color de cada uno. Así entran todos en una sola lámina.
 */
export interface Piezas { cabeza: Trozo[][]; susto: Trozo[]; feliz: Trozo[]; puesto: Trozo[][]; cuerpo: Trozo[]; pie: Trozo; manga: Trozo; mano: Trozo }

const piyama = (c: Pincel, lado: 0 | 1 | 2): void => {
  const w = lado === 1 ? 17 : 21;
  caja(c, -w / 2, -17, w, 19, 7, '#ffffff');
  // Las rayas salen del mismo color, más oscuro.
  for (let i = -1; i <= 1; i++) { c.fillStyle = '#c9c9c9'; c.fillRect(i * 6 - 1, -15, 2, 15); }
  if (lado === 0) { c.fillStyle = '#ffffff'; c.fillRect(-1.6, -16, 3.2, 17); for (const y of [-11, -5]) disco(c, 0, y, 1.3, '#7a7a7a'); trazo(c, [-5, -16.4, 0, -12, 5, -16.4], 2, '#a8a8a8'); }
};

export function piezas(a: Atlas): Piezas {
  const cabeza = CARAS.map((_, i) => (['frente', 'lado', 'nuca'] as const).map((l) => a.suma(37, 40, (c) => { c.scale(0.68, 0.68); dibujarCabeza(c, i, l); }, 0.5, 0.6)));
  const gesto = (g: 'susto' | 'feliz') => CARAS.map((_, i) => a.suma(37, 40, (c) => { c.scale(0.68, 0.68); dibujarCabeza(c, i, 'frente', g); }, 0.5, 0.6));
  return {
    cabeza, susto: gesto('susto'), feliz: gesto('feliz'), puesto: puestos(a.suma.bind(a), 0.68),
    cuerpo: ([0, 1, 2] as const).map((l) => a.suma(24, 24, (c) => piyama(c, l), 0.5, 0.86)),
    pie: a.suma(13, 10, (c) => { ovalo(c, 0, 0, 5.6, 4, '#fff1f6'); ovalo(c, 1, -1.4, 3.4, 2, '#ff9ec7'); }),
    manga: a.suma(15, 9, (c) => { trazo(c, [-4, 0, 4, 0], 7, '#ffffff'); }),
    mano: a.suma(9, 9, (c) => disco(c, 0, 0, 3.8, '#ffffff')),
  };
}

/** Lo que se lleva puesto, de frente, de costado y de espaldas: va encima de la cabeza y con su mismo centro, así sirve para todas. */
export function puestos(suma: Atlas['suma'], k: number): Trozo[][] {
  return PUESTOS.map((_, i) => (i ? (['frente', 'lado', 'nuca'] as const).map((l) => suma(58 * k, 64 * k, (c) => { c.scale(k, k); dibujarPuesto(c, i, l); }, 0.5, 40 / 64)) : []));
}

export interface Pose { x: number; y: number; mira: number; /** Lo que caminó, en puntos: mueve los pies. */ pasos: number; anda: boolean; susto?: boolean; feliz?: boolean; tirado?: boolean; salto?: number; a?: number }

/** Un vecino parado en (x, y): ese es el punto entre los pies. */
export function vecino(lz: Lienzo, p: Piezas, q: Pinta, o: Pose, escala = 1): void {
  const tinte = color(q.c), a = o.a ?? 1, s = escala, co = Math.cos(o.mira), se = Math.sin(o.mira);
  if (o.tirado) {
    lz.pon(p.cuerpo[1], o.x - 4 * s, o.y - 4 * s, Math.PI / 2, s, s, tinte, a);
    lz.pon(p.susto[q.f % p.susto.length], o.x + 13 * s, o.y - 5 * s, 1.35, s, s, 0xffffff, a);
    if (q.a) lz.pon(p.puesto[q.a][0], o.x + 13 * s, o.y - 5 * s, 1.35, s, s, 0xffffff, a);
    return;
  }
  const lado = Math.abs(co) > 0.62 ? 1 : se < 0 ? 2 : 0, dir = lado === 1 && co < 0 ? -1 : 1;
  const ola = o.anda ? Math.sin((o.pasos / 13) * Math.PI) : 0, y = o.y - (o.salto ?? 0) - Math.abs(ola) * 1.8 * s;
  for (const k of [-1, 1]) lz.pon(p.pie, o.x + (lado === 1 ? k * ola * 5 : k * 4.6) * s, o.y - (o.salto ?? 0) - (lado === 1 ? 0 : Math.max(0, k * ola) * 3) * s, 0, dir * s, s, 0xffffff, a);
  lz.pon(p.cuerpo[lado], o.x, y - 1 * s, o.anda ? ola * 0.05 : 0, dir * s, s, tinte, a);
  const cab = o.susto ? p.susto[q.f % p.susto.length] : o.feliz ? p.feliz[q.f % p.feliz.length] : p.cabeza[q.f % p.cabeza.length][lado];
  lz.pon(cab, o.x, y - 24 * s, o.anda ? ola * 0.06 : 0, dir * s, s, 0xffffff, a);
  if (q.a) lz.pon(p.puesto[q.a][o.susto || o.feliz ? 0 : lado], o.x, y - 24 * s, o.anda ? ola * 0.06 : 0, dir * s, s, 0xffffff, a);
}

export { TAU };
