/** Quién juega: un nombre, un color y una cara, los mismos en todos los juegos nuevos. */
export interface Persona { n: string; c: number; f: number }

/** Colores que no se confunden entre sí en la pared, tampoco con algo de luz en la pieza. */
export const COLORES: readonly { nombre: string; c: number }[] = [
  { nombre: 'Rojo', c: 0xf0423c }, { nombre: 'Azul', c: 0x3b7cff }, { nombre: 'Amarillo', c: 0xffc928 }, { nombre: 'Verde', c: 0x2fc56a },
  { nombre: 'Rosa', c: 0xff6fb5 }, { nombre: 'Celeste', c: 0x46cdf5 }, { nombre: 'Naranja', c: 0xff8a2b }, { nombre: 'Violeta', c: 0xa066ff },
];

export type Corte = 'corto' | 'rulos' | 'largo' | 'rodete' | 'pelado' | 'gorra' | 'flequillo' | 'colitas' | 'canas' | 'cresta' | 'ruleros' | 'vincha';
/** Las caras: piel, pelo y lo que las hace distintas de lejos. */
export const CARAS: readonly { piel: number; pelo: number; corte: Corte; barba?: boolean; lentes?: boolean }[] = [
  { piel: 0xf3c69b, pelo: 0x4a2c1b, corte: 'corto' },
  { piel: 0xc98a5e, pelo: 0x241712, corte: 'rulos' },
  { piel: 0xf6d2ae, pelo: 0xe0a33a, corte: 'largo' },
  { piel: 0x8f5a3a, pelo: 0x1c1411, corte: 'rodete' },
  { piel: 0xeab88c, pelo: 0x6b3d22, corte: 'pelado', barba: true },
  { piel: 0xf0c095, pelo: 0x2d1d16, corte: 'gorra', barba: true },
  { piel: 0xf5cfab, pelo: 0xb4462c, corte: 'flequillo', lentes: true },
  { piel: 0xb87a50, pelo: 0x2b1a14, corte: 'colitas' },
  { piel: 0xf0c7a2, pelo: 0xdcdcdc, corte: 'canas', lentes: true },
  { piel: 0xd99f72, pelo: 0x2ea3a0, corte: 'cresta' },
  { piel: 0xf4cda8, pelo: 0x8a5a38, corte: 'ruleros' },
  { piel: 0x6f4429, pelo: 0x15100e, corte: 'vincha' },
];

export const color = (i: number): number => COLORES[((i % COLORES.length) + COLORES.length) % COLORES.length].c;
export const cara = (i: number): (typeof CARAS)[number] => CARAS[((i % CARAS.length) + CARAS.length) % CARAS.length];

/** Un nombre que entra en la pared: sin espacios de más y hasta catorce letras. */
export const limpio = (texto: string): string => Array.from(String(texto).replace(/\s+/g, ' ').trim()).slice(0, 14).join('');

/** El primer color que nadie más tiene, empezando por el pedido. */
export function libre(pedido: number, ocupados: readonly number[]): number {
  const n = COLORES.length, desde = ((Math.floor(pedido) || 0) % n + n) % n;
  for (let i = 0; i < n; i++) if (ocupados.indexOf((desde + i) % n) < 0) return (desde + i) % n;
  return desde;
}
