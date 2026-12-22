/**
 * Lo que queda guardado en el proyector entre noche y noche: el perfil de cada uno, por nombre,
 * y cuántas noches lleva la kermés (de ahí sale el capítulo de la historia).
 */
import { COSMETICS, chapterAt, emptyStats, type GameId, type Look, type Stats, type Unlock } from './protocol.ts';

export interface Profile { stats: Stats; look?: Partial<Look> }
export interface Saved { nights: number; profiles: Record<string, Profile> }

export interface Store { getItem(key: string): string | null; setItem(key: string, value: string): void }
const KEY = 'gd.kermes.club';
/** Cuántos perfiles se guardan: los que hace más que no juegan se van primero. */
const MAX_PROFILES = 60;

export const keyOf = (name: string): string => name.trim().toLowerCase();

export function load(store: Store): Saved {
  try {
    const raw = JSON.parse(store.getItem(KEY) || '{}') as Partial<Saved>;
    const profiles: Record<string, Profile> = {};
    for (const [k, p] of Object.entries(raw.profiles || {})) {
      if (p && typeof p === 'object') profiles[k] = { stats: { ...emptyStats(), ...(p.stats || {}), wins: { ...((p.stats || {}).wins || {}) }, plays: { ...((p.stats || {}).plays || {}) } }, look: p.look };
    }
    return { nights: Math.max(0, Number(raw.nights) || 0), profiles };
  } catch {
    return { nights: 0, profiles: {} };
  }
}

export function save(store: Store, saved: Saved): void {
  const keys = Object.keys(saved.profiles);
  // Los objetos guardan el orden en que se escribieron: el que jugó último queda al final.
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_PROFILES))) delete saved.profiles[k];
  try { store.setItem(KEY, JSON.stringify(saved)); } catch { /* sin almacenamiento, la noche se juega igual */ }
}

export function profileOf(saved: Saved, name: string): Profile {
  return saved.profiles[keyOf(name)] || { stats: emptyStats() };
}

export function add(a: Stats, b: Stats): Stats {
  const join = (x: Stats['wins'], y: Stats['wins']): Stats['wins'] => {
    const out = { ...x };
    for (const g of Object.keys(y) as GameId[]) out[g] = (out[g] || 0) + (y[g] || 0);
    return out;
  };
  return {
    noches: a.noches + b.noches, ganadas: a.ganadas + b.ganadas, fichas: a.fichas + b.fichas, puestos: a.puestos + b.puestos,
    robos: a.robos + b.robos, robado: a.robado + b.robado, apuestas: a.apuestas + b.apuestas,
    campanas: a.campanas + b.campanas, doradas: a.doradas + b.doradas, sortijas: a.sortijas + b.sortijas, sapos: a.sapos + b.sapos,
    wins: join(a.wins, b.wins), plays: join(a.plays, b.plays),
  };
}

/** Cierra una noche: suma lo de cada uno a su perfil y devuelve qué desbloqueó y si se abrió un capítulo. */
export function closeNight(saved: Saved, players: { id: number; name: string; tally: Stats; look: Look }[]): { unlocks: Unlock[]; newChapter: number } {
  const unlocks: Unlock[] = [];
  for (const p of players) {
    const k = keyOf(p.name);
    const before = profileOf(saved, p.name).stats;
    const after = add(before, p.tally);
    const names = COSMETICS.filter((c) => !c.got(before) && c.got(after)).map((c) => c.name);
    if (names.length) unlocks.push({ id: p.id, names });
    delete saved.profiles[k];
    saved.profiles[k] = { stats: after, look: p.look };
  }
  const was = chapterAt(saved.nights);
  saved.nights++;
  const now = chapterAt(saved.nights);
  return { unlocks, newChapter: now > was ? now : -1 };
}
