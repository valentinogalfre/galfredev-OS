/**
 * El historial de la juntada: cada partida que termina en cualquier juego deja una ficha acá.
 * Vive en el almacenamiento del proyector (todas las paredes comparten origen), sin nube.
 * Los jugadores se reconocen por el nombre que escriben en el celular.
 */

export type GameId = 'carrera' | 'futbol' | 'corte' | 'patas' | 'gravedad' | 'horda' | 'enjambre' | 'kermes';

export const JUEGOS: Record<GameId, string> = {
  carrera: 'Gran Premio',
  futbol: 'Picadito',
  corte: 'Corte de luz',
  patas: 'Patas para arriba',
  gravedad: 'Gravedad',
  horda: 'Horda',
  enjambre: 'Data Center 2.0',
  kermes: 'Noche de Kermés'
};

export const ORDEN: readonly GameId[] = ['carrera', 'futbol', 'corte', 'patas', 'enjambre', 'kermes', 'gravedad', 'horda'];

/** Un renglón del podio. `bot` marca a los que no son personas: aparecen en la imagen pero no suman a la tabla. */
export interface Fila {
  nombre: string;
  /** Color del jugador, en `#rrggbb`. */
  color: string;
  /** 1 es el mejor. En cooperativo todos pueden compartir puesto. */
  puesto: number;
  /** Lo que se lee al lado del nombre: tiempo, puntos, goles. */
  valor: string;
  bot?: boolean;
  /** En juegos de dos equipos, de cuál de [Partida.equipos] es. */
  equipo?: 0 | 1;
}

export interface Equipo {
  nombre: string;
  color: string;
  tantos: number;
}

export interface Partida {
  /** Milisegundos desde 1970. */
  cuando: number;
  juego: GameId;
  /** Pista, mapa, modo: lo que distingue a esta partida dentro del juego. */
  detalle: string;
  /** Cooperativo: se gana o se pierde entre todos. */
  /** Titular de la tarjeta cuando "Victoria" o "Ganó Fulano" no cuentan lo que pasó (una horda sin final, por ejemplo). */
  titulo?: string;
  coop: boolean;
  /** Dos equipos enfrentados: la tarjeta muestra el marcador en vez del podio. Los ganadores llevan puesto 1; en un empate nadie. */
  equipos?: [Equipo, Equipo];
  /** Solo en cooperativo: si el equipo llegó al final. */
  gano?: boolean;
  filas: Fila[];
  /** Hasta cuatro datos destacados, como pares etiqueta y valor. */
  datos: [string, string][];
  /** Una cifra comparable entre partidas del mismo juego y detalle, para los récords. */
  marca?: { etiqueta: string; valor: number; texto: string; menorEsMejor?: boolean };
}

export const TOPE = 200;
const CLAVE = 'gd.historial.1';

type Caja = Pick<Storage, 'getItem' | 'setItem'>;

function valida(p: unknown): p is Partida {
  const x = p as Partida;
  return !!x && typeof x.cuando === 'number' && typeof x.juego === 'string' && x.juego in JUEGOS && Array.isArray(x.filas) && Array.isArray(x.datos);
}

export function leer(caja: Caja): Partida[] {
  try {
    const crudo = JSON.parse(caja.getItem(CLAVE) || '[]') as unknown;
    return Array.isArray(crudo) ? crudo.filter(valida) : [];
  } catch {
    return [];
  }
}

/** Suma la partida al final y recorta a las últimas [TOPE]. Devuelve la lista nueva. */
export function agregar(lista: readonly Partida[], partida: Partida): Partida[] {
  const todas = lista.concat([partida]);
  return todas.length > TOPE ? todas.slice(todas.length - TOPE) : todas;
}

export function guardar(caja: Caja, partida: Partida): Partida[] {
  const lista = agregar(leer(caja), partida);
  try { caja.setItem(CLAVE, JSON.stringify(lista)); } catch { /* sin almacenamiento, no se guarda */ }
  return lista;
}

export function borrar(caja: Caja): void {
  try { caja.setItem(CLAVE, '[]'); } catch { /* sin almacenamiento */ }
}

/** "  Vale " y "VALE" son la misma persona. */
export function clave(nombre: string): string {
  return nombre.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Quién ganó: en cooperativo todos si el equipo ganó; si no, los del puesto 1. */
export function gano(p: Partida, f: Fila): boolean {
  return p.coop ? p.gano === true : f.puesto === 1;
}

export interface Persona {
  nombre: string;
  color: string;
  jugadas: number;
  victorias: number;
  podios: number;
  /** Victorias seguidas hasta la última partida que jugó. */
  racha: number;
  mejorRacha: number;
  /** El juego que más jugó. */
  favorito: GameId;
  ultima: number;
}

/** La tabla de la gente, de más victorias a menos. Los bots no entran. */
export function personas(lista: readonly Partida[]): Persona[] {
  const mapa = new Map<string, Persona & { porJuego: Partial<Record<GameId, number>> }>();
  for (const p of lista) {
    const vistos = new Set<string>();
    for (const f of p.filas) {
      if (f.bot) continue;
      const k = clave(f.nombre);
      if (!k || vistos.has(k)) continue;
      vistos.add(k);
      let q = mapa.get(k);
      if (!q) {
        q = { nombre: f.nombre.trim(), color: f.color, jugadas: 0, victorias: 0, podios: 0, racha: 0, mejorRacha: 0, favorito: p.juego, ultima: 0, porJuego: {} };
        mapa.set(k, q);
      }
      q.nombre = f.nombre.trim();
      q.color = f.color;
      q.jugadas++;
      q.ultima = p.cuando;
      q.porJuego[p.juego] = (q.porJuego[p.juego] || 0) + 1;
      if (f.puesto <= 3 && !p.coop) q.podios++;
      if (gano(p, f)) {
        q.victorias++;
        q.racha++;
        if (q.racha > q.mejorRacha) q.mejorRacha = q.racha;
      } else {
        q.racha = 0;
      }
    }
  }
  const out: Persona[] = [];
  mapa.forEach((q) => {
    let top: GameId = q.favorito;
    for (const g of ORDEN) if ((q.porJuego[g] || 0) > (q.porJuego[top] || 0)) top = g;
    out.push({ nombre: q.nombre, color: q.color, jugadas: q.jugadas, victorias: q.victorias, podios: q.podios, racha: q.racha, mejorRacha: q.mejorRacha, favorito: top, ultima: q.ultima });
  });
  return out.sort((a, b) => b.victorias - a.victorias || b.jugadas - a.jugadas || a.nombre.localeCompare(b.nombre));
}

export interface Record_ {
  juego: GameId;
  detalle: string;
  etiqueta: string;
  texto: string;
  /** Los humanos de esa partida. */
  quien: string;
  cuando: number;
}

/** La mejor marca de cada juego y detalle (pista, mapa, dificultad). */
export function records(lista: readonly Partida[]): Record_[] {
  const mejor = new Map<string, Partida>();
  for (const p of lista) {
    if (!p.marca) continue;
    const k = `${p.juego}|${p.detalle}|${p.marca.etiqueta}`;
    const m = mejor.get(k);
    if (!m || (p.marca.menorEsMejor ? p.marca.valor < m.marca!.valor : p.marca.valor > m.marca!.valor)) mejor.set(k, p);
  }
  const out: Record_[] = [];
  mejor.forEach((p) => {
    const humanos = p.filas.filter((f) => !f.bot);
    const quien = p.coop ? humanos.map((f) => f.nombre).join(', ') : (humanos.sort((a, b) => a.puesto - b.puesto)[0] || p.filas[0] || { nombre: '' }).nombre;
    out.push({ juego: p.juego, detalle: p.detalle, etiqueta: p.marca!.etiqueta, texto: p.marca!.texto, quien, cuando: p.cuando });
  });
  return out.sort((a, b) => ORDEN.indexOf(a.juego) - ORDEN.indexOf(b.juego) || a.detalle.localeCompare(b.detalle));
}

/** Cuántas partidas tiene cada juego. */
export function porJuego(lista: readonly Partida[]): Record<GameId, number> {
  const out = { carrera: 0, futbol: 0, corte: 0, patas: 0, gravedad: 0, horda: 0, enjambre: 0, kermes: 0 };
  for (const p of lista) out[p.juego]++;
  return out;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const dos = (n: number) => (n < 10 ? '0' : '') + n;

/** "29 nov · 21:40" */
export function fecha(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MESES[d.getMonth()]} · ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

/** "1:23.4" a partir de segundos. */
export function tiempo(seg: number): string {
  const m = Math.floor(seg / 60);
  const s = seg - m * 60;
  return m > 0 ? `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}` : `${s.toFixed(1)} s`;
}

export function hex(color: number): string {
  return '#' + ('000000' + (color & 0xffffff).toString(16)).slice(-6);
}
