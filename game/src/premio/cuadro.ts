/** Un instante de la carrera, tal como lo necesita quien lo dibuja, y cómo viaja a los celulares. */
import type { Carrera, Cosa, Fase, Sorpresa } from './sim.ts';

export interface Visto {
  id: number; auto: number;
  s: number; d: number; rumbo: number; v: number; giro: number; cola: number; alto: number;
  carga: number; chupa: number;
  turbo: boolean; derrapa: boolean; afuera: boolean; frena: boolean; tocado: boolean; llego: boolean; aprieta: boolean; bocina: boolean;
}
export interface Cuadro {
  /** Milisegundos de la carrera; negativos en la cuenta regresiva. */
  t: number;
  fase: Fase;
  autos: Visto[];
  cosas: { id: number; tipo: Cosa['tipo']; s: number; d: number; vd: number; pego: boolean }[];
  sorpresa: { que: Sorpresa; lado: number; viva: boolean } | null;
  tren: number | null;
}

/** La carrera ahora mismo, adelantada [resto] segundos: la pared no dibuja justo cuando la simulación da un paso. */
export function retrato(c: Carrera, resto = 0): Cuadro {
  const corre = c.fase === 'corre' || c.fase === 'fin';
  return {
    t: Math.round((c.reloj + resto) * 1000), fase: c.fase,
    autos: c.gente.map((g) => ({
      id: g.id, auto: g.auto, s: g.s + (corre ? g.v * Math.cos(g.rumbo) * resto : 0), d: g.d + (corre && g.trompo <= 0 ? g.v * Math.sin(g.rumbo) * resto : 0),
      rumbo: g.rumbo, v: g.v, giro: g.giro, cola: g.cola, alto: Math.max(0, g.alto + g.sube * resto), carga: g.carga, chupa: g.chupa,
      turbo: g.turbo > 0, derrapa: g.derrapa, afuera: g.afuera, frena: g.frena, tocado: g.tocado > 0, llego: g.llego !== null, aprieta: g.aprieta > 0.2, bocina: g.bocina < 0.45,
    })),
    cosas: c.cosas.map((o) => ({ id: o.id, tipo: o.tipo, s: o.s + o.vs * resto, d: o.d + o.vd * resto, vd: o.vd, pego: o.pego })),
    sorpresa: c.sorpresa && { que: c.sorpresa.que, lado: c.sorpresa.lado, viva: c.sorpresa.viva }, tren: c.tren,
  };
}

// Va en letras y no en JSON: un instante con ocho autos entra en unos 250 bytes, y sale treinta veces por segundo.
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const FASES: Fase[] = ['grilla', 'cuenta', 'corre', 'fin'], COSAS: Cosa['tipo'][] = ['llama', 'cubierta', 'charco'], SORPRESAS: Sorpresa[] = ['llamas', 'tren', 'aguacero', 'viento'];
const VUELTA = Math.PI * 2;

/** [n] letras para un número entre [a] y [b]. */
function pone(v: number, a: number, b: number, n: number): string {
  const top = 64 ** n - 1;
  let q = Math.round(Math.min(1, Math.max(0, (v - a) / (b - a))) * top), r = '';
  for (let i = 0; i < n; i++) { r = LETRAS[q % 64] + r; q = Math.floor(q / 64); }
  return r;
}
const gira = (a: number): number => a - VUELTA * Math.round(a / VUELTA);

export function escribir(c: Cuadro): string {
  const x = c.sorpresa;
  let r = pone(c.t, -10000, 900000, 4) + LETRAS[FASES.indexOf(c.fase)] + LETRAS[x ? 1 + SORPRESAS.indexOf(x.que) * 4 + (x.lado > 0 ? 2 : 0) + (x.viva ? 1 : 0) : 0] + pone(c.tren ?? -300, -300, 500, 2) + LETRAS[c.autos.length] + LETRAS[c.cosas.length];
  for (const a of c.autos) {
    const f = [a.turbo, a.derrapa, a.afuera, a.frena, a.tocado, a.llego], g = [a.aprieta, a.bocina];
    r += pone(a.id, 0, 4095, 2) + LETRAS[a.auto] + pone(a.s, -100, 9000, 3) + pone(a.d, -20, 20, 2) + pone(gira(a.rumbo), -Math.PI, Math.PI, 2) + pone(a.v, 0, 110, 2) + pone(a.giro, -1, 1, 1) + pone(a.cola, -0.6, 0.6, 1) + pone(a.alto, 0, 12, 2) + pone(a.carga, 0, 1, 1) + pone(a.chupa, 0, 1, 1) + LETRAS[bits(f)] + LETRAS[bits(g)];
  }
  for (const o of c.cosas) r += LETRAS[o.id % 64] + LETRAS[COSAS.indexOf(o.tipo) * 4 + (o.pego ? 2 : 0) + (o.vd > 0 ? 1 : 0)] + pone(o.s, -100, 9000, 3) + pone(o.d, -40, 40, 2);
  return r;
}
const bits = (l: boolean[]): number => l.reduce((n, v, i) => n + (v ? 1 << i : 0), 0);

export function leer(t: string): Cuadro | null {
  let i = 0, mal = false;
  const letra = () => { const q = LETRAS.indexOf(t[i++] ?? '?'); if (q < 0) mal = true; return Math.max(0, q); };
  const saca = (a: number, b: number, n: number) => { let q = 0; for (let k = 0; k < n; k++) q = q * 64 + letra(); return a + (q / (64 ** n - 1)) * (b - a); };
  const hora = Math.round(saca(-10000, 900000, 4)), fase = FASES[letra()], x = letra() - 1, tren = saca(-300, 500, 2), na = letra(), nc = letra();
  if (mal || !fase || na > 8 || nc > 14) return null;
  const c: Cuadro = { t: hora, fase, autos: [], cosas: [], sorpresa: x < 0 ? null : { que: SORPRESAS[x >> 2] ?? 'llamas', lado: x & 2 ? 1 : -1, viva: (x & 1) > 0 }, tren: tren < -290 ? null : tren };
  for (let k = 0; k < na; k++) {
    const id = Math.round(saca(0, 4095, 2)), auto = letra(), s = saca(-100, 9000, 3), d = saca(-20, 20, 2), rumbo = saca(-Math.PI, Math.PI, 2), v = saca(0, 110, 2), giro = saca(-1, 1, 1), cola = saca(-0.6, 0.6, 1), alto = saca(0, 12, 2), carga = saca(0, 1, 1), chupa = saca(0, 1, 1), f = letra(), g = letra();
    c.autos.push({ id, auto: auto & 3, s, d, rumbo, v, giro: Math.abs(giro) < 0.02 ? 0 : giro, cola: Math.abs(cola) < 0.012 ? 0 : cola, alto, carga, chupa, turbo: !!(f & 1), derrapa: !!(f & 2), afuera: !!(f & 4), frena: !!(f & 8), tocado: !!(f & 16), llego: !!(f & 32), aprieta: !!(g & 1), bocina: !!(g & 2) });
  }
  for (let k = 0; k < nc; k++) { const id = letra(), q = letra(); c.cosas.push({ id, tipo: COSAS[q >> 2] ?? 'charco', pego: (q & 2) > 0, vd: q & 1 ? 1 : -1, s: saca(-100, 9000, 3), d: saca(-40, 40, 2) }); }
  return mal ? null : c;
}

/** Entre dos instantes: el celular dibuja más seguido de lo que le llegan. */
export function entre(a: Cuadro, b: Cuadro, k: number): Cuadro {
  const m = (x: number, y: number) => x + (y - x) * k;
  return {
    ...b, t: m(a.t, b.t), tren: a.tren !== null && b.tren !== null ? m(a.tren, b.tren) : b.tren,
    autos: b.autos.map((q) => {
      const p = a.autos.find((o) => o.id === q.id);
      if (!p || Math.abs(p.s - q.s) > 40) return q;
      return { ...q, s: m(p.s, q.s), d: m(p.d, q.d), rumbo: p.rumbo + gira(q.rumbo - p.rumbo) * k, v: m(p.v, q.v), giro: m(p.giro, q.giro), cola: m(p.cola, q.cola), alto: Math.max(0, m(p.alto, q.alto)), carga: q.carga < p.carga ? q.carga : m(p.carga, q.carga), chupa: m(p.chupa, q.chupa) };
    }),
    cosas: b.cosas.map((q) => { const p = a.cosas.find((o) => o.id === q.id && o.tipo === q.tipo); return p && Math.abs(p.s - q.s) < 30 ? { ...q, s: m(p.s, q.s), d: m(p.d, q.d) } : q; }),
  };
}
