import { CARAS, COLORES, libre, limpio, puesto, type Persona } from '../mando/persona.ts';

export interface Asiento extends Persona {
  id: number;
  on: boolean;
  /** El celular del dueño del proyector. */
  jefe: boolean;
  /** Cuándo se fue, en milisegundos; 0 si está. */
  fue: number;
}
export interface Entrada { s: number; x: number; y: number; b: boolean; n: boolean; k: boolean; m: boolean }
export const QUIETO: Readonly<Entrada> = { s: 0, x: 0, y: 0, b: false, n: false, k: false, m: false };

/** Los segundos que se le guarda el lugar en la sala a quien se fue. Jugando no se saca a nadie: su lugar lo toma un bot. */
export const ESPERA = 20;

/**
 * Quién está sentado, sin saber de la red ni de la pantalla. Lleva los colores para que no se repitan, quién manda y a
 * quién hay que sacar: en los juegos viejos, el que se desconectaba quedaba parado en medio de la partida.
 */
export class Asientos {
  readonly todos = new Map<number, Asiento>();
  readonly entradas = new Map<number, Entrada>();
  /** A quién le pasaron el mando. */
  pasado: number | null = null;

  lista(): Asiento[] { return Array.from(this.todos.values()); }
  presentes(): Asiento[] { return this.lista().filter((a) => a.on); }

  /** Manda a quien se lo pasaron; si no, el dueño del proyector; si no, el primero que entró. */
  get lider(): number | null {
    const on = this.presentes();
    return (on.find((a) => a.id === this.pasado) ?? on.find((a) => a.jefe) ?? on[0])?.id ?? null;
  }

  manda(id: number): boolean {
    const a = this.todos.get(id);
    return !!a && a.on && (a.jefe || id === this.lider);
  }

  /** La lista que manda la sala cada vez que alguien entra o sale. Devuelve los que ya no están. */
  llegaron(lista: { id: number; name: string; on: boolean; boss?: boolean }[], ahora: number): number[] {
    const idos: number[] = [];
    for (const id of Array.from(this.todos.keys())) if (!lista.some((p) => p.id === id)) { this.todos.delete(id); this.entradas.delete(id); idos.push(id); }
    for (const p of lista) {
      const a = this.todos.get(p.id);
      if (!a) {
        const c = libre(p.id - 1, this.lista().map((o) => o.c));
        this.todos.set(p.id, { id: p.id, n: limpio(p.name) || 'Jugador', c, f: (p.id * 5) % CARAS.length, on: p.on, jefe: p.boss === true, fue: p.on ? 0 : ahora });
        continue;
      }
      a.jefe = p.boss === true;
      if (a.on && !p.on) { a.fue = ahora; this.entradas.delete(p.id); }
      if (p.on) a.fue = 0;
      a.on = p.on;
    }
    return idos;
  }

  /** Lo que cada uno eligió ser. Un color ocupado se cambia por el libre más cercano. */
  soy(id: number, d: { n?: unknown; c?: unknown; f?: unknown; a?: unknown }): void {
    const a = this.todos.get(id);
    if (!a) return;
    if (typeof d.n === 'string' && limpio(d.n)) a.n = limpio(d.n);
    if (typeof d.c === 'number' && d.c >= 0 && d.c < COLORES.length) a.c = libre(d.c, this.lista().filter((o) => o.id !== id && o.on).map((o) => o.c));
    if (typeof d.f === 'number' && d.f >= 0 && d.f < CARAS.length) a.f = Math.floor(d.f);
    if (d.a !== undefined) a.a = puesto(d.a);
  }

  entro(m: { id: number } & Partial<Record<keyof Entrada, unknown>>): void {
    const num = (v: unknown) => Math.max(-1, Math.min(1, Number(v) || 0));
    this.entradas.set(m.id, { s: num(m.s), x: num(m.x), y: num(m.y), b: !!m.b, n: !!m.n, k: !!m.k, m: !!m.m });
  }

  entrada(id: number): Entrada { return this.entradas.get(id) ?? QUIETO; }

  /** A quiénes sacar: los que se fueron hace rato. */
  vencidos(ahora: number): number[] {
    return this.lista().filter((a) => !a.on && a.fue && ahora - a.fue > ESPERA * 1000).map((a) => a.id);
  }
}
