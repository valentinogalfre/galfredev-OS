import { azar } from '../lienzo/formas.ts';

/**
 * El edificio cortado al medio: una fila de departamentos que se arma sola. Cada cuarto tiene su piso, su techo, lo que
 * está atornillado, lo que está suelto y una puerta que puede estar arriba, abajo o en el medio.
 */
export const W = 1280;
export const H = 720;
/** Hasta dónde llega el cielo raso y dónde empieza el piso. */
export const TECHO = 100;
export const PISO = 636;
export const MEDIO = (TECHO + PISO) / 2;
/** Medio grosor de las paredes entre cuartos y alto de las puertas. */
export const PARED = 11;
export const PUERTA = 176;

export type Tipo = 'palier' | 'living' | 'cocina' | 'bano' | 'pieza' | 'juegos' | 'lavadero' | 'oficina' | 'boliche' | 'ascensor' | 'obra' | 'terraza';
/** 0: se patea. 1: te hace tropezar. 2: es un escalón. */
export type Peso = 0 | 1 | 2;
export interface Clase { w: number; h: number; peso: Peso; rueda?: boolean }
const cl = (w: number, h: number, peso: Peso, rueda = false): Clase => ({ w, h, peso, rueda });
export const CLASES = {
  libro: cl(28, 13, 0), plato: cl(28, 10, 0), pelota: cl(24, 24, 0, true), almohadon: cl(36, 24, 0), ojota: cl(28, 12, 0), patito: cl(27, 25, 0), taza: cl(22, 20, 0), jabon: cl(26, 14, 0), oso: cl(32, 36, 0), rollo: cl(22, 22, 0, true), disco: cl(30, 30, 0, true), balde: cl(28, 28, 0),
  silla: cl(42, 60, 1), planta: cl(42, 62, 1), pecera: cl(46, 44, 1), tele: cl(64, 48, 1), olla: cl(48, 36, 1), lavarropas: cl(56, 62, 1), caja: cl(48, 42, 1), parlante: cl(44, 64, 1), valija: cl(48, 42, 1), ventilador: cl(44, 62, 1), compu: cl(52, 46, 1), mochila: cl(40, 46, 1),
  sofa: cl(156, 52, 2), mesa: cl(126, 52, 2), escritorio: cl(130, 54, 2), banadera: cl(146, 48, 2), colchon: cl(150, 34, 2), tablon: cl(150, 26, 2),
} satisfies Record<string, Clase>;
export type Cosa = keyof typeof CLASES;

interface Ficha { nombre: string; ancho: [number, number]; chicas: Cosa[]; medianas: Cosa[]; muebles: Cosa[]; cuantas: [number, number, number]; /** Lo que hay atornillado, abajo y arriba. */ abajo: Mole[]; arriba: Mole[] }
/** Cosas fijas y altas: hay que pasarles por el otro lado. */
export type Mole = 'biblioteca' | 'heladera' | 'placard' | 'columna' | 'lampara' | 'campana' | 'termo' | 'andamio' | 'dispenser';
export const TIPOS: Record<Tipo, Ficha> = {
  palier: { nombre: 'Palier', ancho: [760, 760], chicas: ['ojota'], medianas: ['planta'], muebles: [], cuantas: [3, 1, 0], abajo: [], arriba: [] },
  living: { nombre: 'Living', ancho: [760, 960], chicas: ['libro', 'almohadon', 'taza'], medianas: ['tele', 'planta', 'pecera'], muebles: ['sofa', 'mesa'], cuantas: [13, 2, 1], abajo: ['biblioteca'], arriba: ['lampara'] },
  cocina: { nombre: 'Cocina', ancho: [700, 900], chicas: ['plato', 'taza', 'plato'], medianas: ['olla', 'silla', 'olla'], muebles: ['mesa'], cuantas: [18, 3, 1], abajo: ['heladera'], arriba: ['campana'] },
  bano: { nombre: 'Baño', ancho: [640, 780], chicas: ['patito', 'jabon', 'rollo'], medianas: ['ventilador'], muebles: ['banadera'], cuantas: [16, 1, 1], abajo: ['placard'], arriba: ['termo'] },
  pieza: { nombre: 'Dormitorio', ancho: [740, 920], chicas: ['ojota', 'almohadon', 'libro'], medianas: ['valija', 'ventilador'], muebles: ['colchon'], cuantas: [12, 2, 1], abajo: ['placard'], arriba: ['lampara'] },
  juegos: { nombre: 'Cuarto de los chicos', ancho: [780, 940], chicas: ['pelota', 'pelota', 'oso', 'patito'], medianas: ['mochila', 'caja'], muebles: [], cuantas: [34, 2, 0], abajo: ['biblioteca'], arriba: ['lampara'] },
  lavadero: { nombre: 'Lavadero', ancho: [680, 860], chicas: ['balde', 'jabon', 'ojota'], medianas: ['lavarropas', 'lavarropas', 'caja'], muebles: [], cuantas: [10, 3, 0], abajo: ['columna'], arriba: ['termo'] },
  oficina: { nombre: 'Estudio contable', ancho: [760, 940], chicas: ['libro', 'libro', 'taza'], medianas: ['compu', 'silla', 'ventilador'], muebles: ['escritorio'], cuantas: [20, 3, 1], abajo: ['dispenser'], arriba: ['lampara'] },
  boliche: { nombre: 'Boliche', ancho: [900, 1040], chicas: ['disco', 'disco', 'taza'], medianas: ['parlante', 'parlante'], muebles: [], cuantas: [14, 2, 0], abajo: [], arriba: [] },
  ascensor: { nombre: 'Ascensor', ancho: [620, 700], chicas: ['ojota'], medianas: [], muebles: [], cuantas: [3, 0, 0], abajo: [], arriba: [] },
  // Sin techo no hay adónde saltar: acá lo suelto se patea o se pisa, pero nunca hace tropezar.
  obra: { nombre: 'Obra', ancho: [860, 1000], chicas: ['balde'], medianas: [], muebles: ['tablon'], cuantas: [9, 0, 2], abajo: ['andamio'], arriba: ['columna'] },
  terraza: { nombre: 'Terraza', ancho: [1800, 1800], chicas: ['pelota'], medianas: [], muebles: [], cuantas: [6, 0, 0], abajo: [], arriba: [] },
};

export type Puerta = 'piso' | 'techo' | 'ambas' | 'medio' | 'nada';
/** Un bloque que no se atraviesa. [rebota]: la cama elástica, que te manda para el otro lado. */
export interface Fijo { x: number; y: number; w: number; h: number; que: Mole | 'pared' | 'mesada' | 'elastica'; lado: 1 | -1 }
export interface Cuarto {
  i: number; tipo: Tipo; x0: number; x1: number;
  /** Para dónde caen las cosas sueltas en este cuarto. */
  g: 1 | -1;
  /** Agujeros del piso y del techo, de izquierda a derecha. */
  abajo: [number, number][]; arriba: [number, number][];
  fijos: Fijo[]; puerta: Puerta;
  semilla: number;
  /** Acá la pared se mira dada vuelta. */
  volteado: boolean;
}
export interface Premio { x: number; y: number; que: 'empanada' | 'mate' | 'casco'; por: number }
export interface Edificio { cuartos: Cuarto[]; premios: Premio[]; fin: number }

/** Cuántos cuartos tiene cada piso del edificio, sin contar el palier y la terraza. */
export const LARGO = 20;
const MAZO: Tipo[] = ['living', 'cocina', 'bano', 'pieza', 'juegos', 'lavadero', 'oficina', 'boliche', 'ascensor', 'obra'];

/**
 * Arma un piso entero. [dif] va de 0 a 1 y dice cuánto aprieta; [paso] es lo que avanza la cámara por segundo, porque un
 * agujero que se salta a 300 no se salta a 450.
 */
export function construir(semilla: number, dif: number, rapidez: (avance: number) => number): Edificio {
  const r = azar(semilla * 7919 + 13), cuartos: Cuarto[] = [], premios: Premio[] = [];
  let x = 0, mazo: Tipo[] = [], antes: Tipo = 'palier';
  const saca = (): Tipo => {
    if (!mazo.length) { mazo = MAZO.slice(); for (let i = mazo.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [mazo[i], mazo[k]] = [mazo[k], mazo[i]]; } if (mazo[0] === antes) mazo.push(mazo.shift() as Tipo); }
    return (antes = mazo.shift() as Tipo);
  };
  const giro = dif > 0.2 ? 5 + Math.floor(r() * 7) : -9;
  for (let i = 0; i < LARGO + 2; i++) {
    const tipo: Tipo = i === 0 ? 'palier' : i === LARGO + 1 ? 'terraza' : i === 1 ? 'living' : saca(), f = TIPOS[tipo];
    const avance = i / LARGO, aprieta = Math.min(1, dif * (0.45 + 0.75 * avance)), v = rapidez(avance);
    const c: Cuarto = { i, tipo, x0: x, x1: x + Math.round(f.ancho[0] + r() * (f.ancho[1] - f.ancho[0])), g: i > 3 && r() < 0.12 + aprieta * 0.16 ? -1 : 1, abajo: [], arriba: [], fijos: [], puerta: 'ambas', semilla: Math.floor(r() * 1e9), volteado: i === giro || i === giro + 1 };
    x = c.x1;
    // Lo que separa una dificultad de la que sigue: darse vuelta lleva 0,65 s, y además hay que verlo venir.
    const aire = v * (1.32 - aprieta * 0.3), desde = c.x0 + Math.max(200, v * 0.62), hasta = c.x1 - Math.max(130, v * 0.42);
    const hueco = () => Math.round(v * (0.34 + r() * 0.12 + aprieta * 0.07));
    if (tipo === 'ascensor') {
      const w = Math.round(v * (0.42 + aprieta * 0.06)), a = (c.x0 + c.x1 - w) / 2;
      c.abajo.push([a, a + w]);
      c.arriba.push([a, a + w]);
    } else if (tipo === 'obra') {
      // El edificio todavía no tiene techo acá: el que va por arriba, se vuela.
      c.g = 1;
      c.arriba.push([c.x0 + Math.max(250, v * 0.8), c.x1 - 160]);
      c.fijos.push(mole('andamio', c.x0 + 380 + r() * 200, 1, 44));
    } else if (tipo !== 'palier' && tipo !== 'terraza' && tipo !== 'boliche') for (let p = desde + r() * 60; p < hasta; p += aire * (1 + r() * 0.3)) {
      const k = r();
      if (k < 0.3) { const w = hueco(); if (p + w < hasta + 40) { c.abajo.push([p, p + w]); p += w * 0.5; } } else if (k < 0.55) { const w = hueco(); if (p + w < hasta + 40) { c.arriba.push([p, p + w]); p += w * 0.5; } } else if (k < 0.72) c.fijos.push(mole(f.abajo[0], p, 1, 150 + r() * 70 + aprieta * 40));
      else if (k < 0.88) c.fijos.push(mole(f.arriba[0], p, -1, 130 + r() * 70 + aprieta * 40));
      else if (tipo === 'pieza' || tipo === 'juegos') c.fijos.push({ x: p, y: PISO - 40, w: 132, h: 40, que: 'elastica', lado: 1 });
      else if (tipo === 'cocina' || tipo === 'bano' || tipo === 'lavadero') c.fijos.push({ x: p, y: PISO - 56, w: 180, h: 56, que: 'mesada', lado: 1 });
    }
    if (i <= LARGO) {
      const k = r();
      c.puerta = i < 2 || tipo === 'boliche' ? 'ambas' : tipo === 'obra' || tipo === 'ascensor' ? 'ambas' : aprieta > 0.42 && k < 0.13 ? 'medio' : k < 0.5 - aprieta * 0.18 ? 'ambas' : k < 0.75 ? 'piso' : 'techo';
      // La que sigue no puede exigir el lado contrario apenas se cruza: por eso los cuartos empiezan despejados.
      for (const [a, b] of tapia(c.puerta)) c.fijos.push({ x: c.x1 - PARED, y: a, w: PARED * 2, h: b - a, que: 'pared', lado: a <= TECHO ? -1 : 1 });
    } else c.puerta = 'nada';
    c.fijos.sort((a, b) => a.x - b.x);
    // Las empanadas marcan por dónde conviene ir.
    if (i > 0 && i <= LARGO) {
      const filas = 1 + Math.floor(r() * 2);
      for (let n = 0; n < filas; n++) {
        const px = c.x0 + 160 + r() * (c.x1 - c.x0 - 380), lado = r() < 0.5 ? 1 : -1, sube = r() < 0.35;
        for (let q = 0; q < 4; q++) {
          const ex = px + q * 46, ey = sube ? MEDIO + lado * (190 - q * 110) : lado === 1 ? PISO - 44 : TECHO + 44;
          if (libre(c, ex, ey)) premios.push({ x: ex, y: ey, que: 'empanada', por: -1 });
        }
      }
      if (i % 3 === 2) premios.push({ x: c.x0 + (c.x1 - c.x0) * (0.35 + r() * 0.3), y: MEDIO, que: r() < 0.6 ? 'mate' : 'casco', por: -1 });
    }
    cuartos.push(c);
  }
  premios.sort((a, b) => a.x - b.x);
  return { cuartos, premios, fin: cuartos[LARGO + 1].x0 + 420 };
}

const ANCHOS: Record<Mole, number> = { biblioteca: 74, heladera: 78, placard: 92, columna: 52, lampara: 86, campana: 110, termo: 64, andamio: 110, dispenser: 50 };
function mole(que: Mole, x: number, lado: 1 | -1, alto: number): Fijo {
  const h = Math.round(alto), w = ANCHOS[que];
  return { x, y: lado === 1 ? PISO - h : TECHO, w, h, que, lado };
}

/** Los pedazos de pared que deja cada puerta, de arriba abajo. */
export function tapia(p: Puerta): [number, number][] {
  if (p === 'piso') return [[TECHO, PISO - PUERTA]];
  if (p === 'techo') return [[TECHO + PUERTA, PISO]];
  if (p === 'ambas') return [[TECHO + PUERTA, PISO - PUERTA]];
  if (p === 'medio') return [[TECHO, MEDIO - 104], [MEDIO + 104, PISO]];
  return [];
}

function libre(c: Cuarto, x: number, y: number): boolean {
  if (c.fijos.some((f) => x > f.x - 26 && x < f.x + f.w + 26 && y > f.y - 26 && y < f.y + f.h + 26)) return false;
  return !(y > MEDIO + 120 ? c.abajo : y < MEDIO - 120 ? c.arriba : []).some(([a, b]) => x > a - 20 && x < b + 20);
}
