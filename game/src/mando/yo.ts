import { CARAS, COLORES, limpio, puesto, type Persona } from './persona.ts';

/** Lo que este celular recuerda de su dueño, en todos los juegos: quién es y cómo le gusta el mando. */
export interface Yo extends Persona {
  zurdo: boolean;
  vibra: boolean;
  /** Cuánto hay que mover la palanca para ir a fondo: 0 suave, 1 normal, 2 rápida. */
  curva: number;
}
const CLAVE = 'gd.yo';
type Caja = Pick<Storage, 'getItem' | 'setItem'>;

/** La primera vez usa el nombre que ya se había escrito en otro juego, y una cara y un color al azar. */
export function leerYo(caja: Caja, azar: () => number = Math.random): Yo {
  const base: Yo = { n: '', c: Math.floor(azar() * COLORES.length), f: Math.floor(azar() * CARAS.length), a: 0, zurdo: false, vibra: true, curva: 1 };
  try {
    const guardado = JSON.parse(caja.getItem(CLAVE) || 'null') as Partial<Yo> | null;
    if (guardado && typeof guardado === 'object') return { ...base, ...guardado, n: limpio(guardado.n ?? ''), a: puesto(guardado.a) };
    for (const vieja of ['gd.jname', 'futbol.name', 'carrera.name']) {
      const n = limpio(caja.getItem(vieja) || '');
      if (n) return { ...base, n };
    }
  } catch { /* sin almacenamiento se empieza de cero */ }
  return base;
}

/** Guarda todo, y el nombre también donde lo buscan Picadito y Enjambre: así se escribe una sola vez. */
export function guardarYo(caja: Caja, yo: Yo): void {
  try {
    caja.setItem(CLAVE, JSON.stringify(yo));
    if (yo.n) for (const otra of ['gd.jname', 'futbol.name']) caja.setItem(otra, yo.n);
  } catch { /* sin almacenamiento dura lo que dure la página */ }
}
