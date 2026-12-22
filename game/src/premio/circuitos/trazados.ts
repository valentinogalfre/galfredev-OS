import { curvatura, trazar, type Pista } from '../pista.ts';
import type { Franja, Ruta, Sorpresa } from '../sim.ts';

export type Circuito = 'puna' | 'costanera' | 'selva' | 'fin';
export const ORDEN: readonly Circuito[] = ['costanera', 'selva', 'puna', 'fin'];

/** Lo que un circuito es para la carrera: por dónde va, qué tiene pintado y qué pasa una vez por vuelta. */
export interface Trazado {
  nombre: string;
  lema: string;
  puntos: [number, number, number][];
  medio: number;
  /** Dónde está el guardarraíl. Más que [medio] deja salir a la banquina. */
  muro: number;
  /** En fracciones de vuelta y de ancho: dónde empiezan (0 a 1) y en qué carril (-1 a 1). La rampa sin carril cruza toda la ruta. */
  franjas: { tipo: Franja['tipo']; en: number; carril?: number }[];
  sorpresa: Sorpresa;
  /** A qué altura de la vuelta pasa. */
  donde: number;
}

export const TRAZADOS: Record<Circuito, Trazado> = {
  costanera: {
    nombre: 'La Costanera', lema: 'Río, choripán y paso a nivel',
    puntos: [
      [0, 0, 0], [160, 0, 0], [300, 0, 0], [350, 0, 34], [360, 1, 112], [338, 4, 190], [285, 7, 240], [215, 8, 236], [178, 7, 188],
      [184, 4, 120], [150, 2, 74], [108, 1, 98], [100, 0, 172], [66, 0, 236], [0, 0, 254], [-55, 0, 226], [-105, 0, 246], [-158, 0, 196],
      [-140, 0, 125], [-170, 0, 65], [-140, 0, 18], [-90, 0, 0],
    ],
    medio: 7.6, muro: 10.5,
    franjas: [{ tipo: 'empuje', en: 0.05, carril: 0.55 }, { tipo: 'rampa', en: 0.148, carril: -0.5 }, { tipo: 'empuje', en: 0.33, carril: -0.5 }, { tipo: 'empuje', en: 0.6, carril: 0.5 }, { tipo: 'empuje', en: 0.955, carril: -0.55 }],
    sorpresa: 'tren', donde: 0.165,
  },
  selva: {
    nombre: 'La Selva', lema: 'Tierra colorada y chaparrones',
    puntos: [
      [0, 6, 0], [170, 6, 0], [250, 9, 38], [262, 14, 115], [205, 18, 158], [135, 20, 128], [72, 20, 160], [70, 17, 225], [135, 12, 262],
      [215, 9, 250], [272, 8, 288], [250, 10, 345], [160, 14, 358], [45, 18, 340], [-60, 16, 322], [-118, 11, 250], [-92, 8, 172],
      [-130, 6, 98], [-80, 6, 14],
    ],
    medio: 7, muro: 11.5,
    franjas: [{ tipo: 'empuje', en: 0.04, carril: -0.5 }, { tipo: 'rampa', en: 0.265 }, { tipo: 'empuje', en: 0.47, carril: 0.5 }, { tipo: 'rampa', en: 0.665 }, { tipo: 'empuje', en: 0.7, carril: -0.4 }, { tipo: 'empuje', en: 0.93, carril: 0.5 }],
    sorpresa: 'aguacero', donde: 0.62,
  },
  puna: {
    nombre: 'La Puna', lema: 'Cuesta arriba, con llamas',
    // La cuesta sube en zigzag hasta los 58 metros, cruza el abra y baja de corrido.
    puntos: [
      [0, 0, 0], [140, 3, -20], [260, 10, 20], [330, 18, 74], [312, 25, 146], [218, 30, 142], [152, 34, 182], [168, 40, 232],
      [275, 44, 222], [340, 50, 272], [308, 56, 346], [180, 58, 390], [70, 54, 404], [-20, 46, 372], [-90, 36, 300], [-70, 28, 210],
      [-150, 18, 150], [-230, 8, 60], [-180, 2, -30], [-90, 0, -20],
    ],
    medio: 6.8, muro: 12,
    franjas: [{ tipo: 'empuje', en: 0.022, carril: 0.5 }, { tipo: 'rampa', en: 0.51 }, { tipo: 'empuje', en: 0.545, carril: -0.5 }, { tipo: 'empuje', en: 0.79, carril: 0.5 }],
    sorpresa: 'llamas', donde: 0.615,
  },
  fin: {
    nombre: 'El Fin del Mundo', lema: 'Nieve, faro y un viento bárbaro',
    puntos: [
      [0, 3, 0], [150, 3, -12], [275, 6, 10], [365, 14, 72], [388, 23, 165], [325, 32, 236], [232, 38, 226], [172, 42, 278], [194, 46, 356],
      [130, 48, 414], [30, 46, 404], [-34, 40, 334], [-116, 32, 322], [-186, 24, 252], [-166, 16, 172], [-226, 10, 100], [-204, 5, 22], [-112, 3, -8],
    ],
    medio: 7, muro: 11,
    franjas: [{ tipo: 'empuje', en: 0.03, carril: -0.5 }, { tipo: 'empuje', en: 0.41, carril: 0.5 }, { tipo: 'rampa', en: 0.575 }, { tipo: 'empuje', en: 0.62, carril: -0.5 }, { tipo: 'empuje', en: 0.94, carril: 0.5 }],
    sorpresa: 'viento', donde: 0.12,
  },
};

const hechas = new Map<Circuito, { pista: Pista; ruta: Ruta }>();
/** La ruta de un circuito, ya medida. La usan igual la pared, cada celular y las pruebas. */
export function rutaDe(c: Circuito): { pista: Pista; ruta: Ruta } {
  const ya = hechas.get(c);
  if (ya) return ya;
  const t = TRAZADOS[c], pista = trazar(t.puntos, t.medio);
  const ruta: Ruta = {
    largo: pista.largo, medio: t.medio, muro: t.muro, curva: (s) => curvatura(pista, s), sorpresa: t.sorpresa, donde: t.donde * pista.largo,
    franjas: t.franjas.map((f) => ({
      tipo: f.tipo, s: f.en * pista.largo, d: (f.carril ?? 0) * (t.medio - 0.8),
      largo: f.tipo === 'empuje' ? 14 : 7,
      medio: f.carril === undefined ? t.medio - 0.6 : 2.3,
    })),
  };
  const r = { pista, ruta };
  hechas.set(c, r);
  return r;
}
