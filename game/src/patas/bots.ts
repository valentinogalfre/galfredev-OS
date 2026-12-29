import { ALTO, ANCHO, COMPAS, PISO, TECHO, type Corredor, type Cuerpo, type Patas } from './sim.ts';

/**
 * Los vecinos que corren solos. Cada uno imagina qué pasa si se da vuelta ya, dentro de un rato o no se da vuelta, con
 * la misma cuenta que mueve a la gente, y elige lo que mejor sale. Algunos reaccionan mejor que otros.
 */
const PASOS = 46, DT = 1 / 30, ESPERAS = [-1, 0, 0.13, 0.28, 0.46, 0.66];
const f: Cuerpo = { x: 0, y: 0, vy: 0, dir: 1, suelo: true, aire: 0, traba: 0 };

function imaginar(j: Patas, c: Corredor, espera: number): number {
  Object.assign(f, { x: c.x, y: c.y, vy: c.vy, dir: c.dir, suelo: c.suelo, aire: c.aire, traba: 0 });
  let nota = 0, gira = espera, giroEn = -1;
  const g0 = j.en(c.x).g;
  let ultimo: unknown = null;
  for (let i = 0; i < PASOS; i++) {
    const t = i * DT, q = j.en(f.x);
    if (gira >= 0 && t >= gira && f.suelo) { f.dir = f.dir === 1 ? -1 : 1; f.vy = f.dir * 190; f.suelo = false; f.aire = 1; gira = -1; giroEn = t; }
    // Si más adelante se queda sin piso, da por hecho que se va a dar vuelta de nuevo.
    else if (gira < 0 && f.suelo && t > 0.1 && (f.dir === 1 ? q.abajo : q.arriba).some(([a, b]) => f.x + 26 > a && f.x < b)) { f.dir = f.dir === 1 ? -1 : 1; f.vy = f.dir * 190; f.suelo = false; nota -= 0.2; }
    if (q.tipo === 'boliche' && Math.floor((j.enCarrera + t) / COMPAS) !== Math.floor((j.enCarrera + t - DT) / COMPAS)) { f.dir = f.dir === 1 ? -1 : 1; f.vy = f.dir * 120; f.suelo = false; }
    const r = j.mover(f, j.ritmo(c, t), DT, false);
    if (r === 'cae') return i / PASOS - 3 + nota;
    if (r === 'elastica') { f.dir = f.dir === 1 ? -1 : 1; f.vy = f.dir * 700; }
    if (f.traba > 0) nota -= 0.12;
    // Lo suelto: dónde va a estar cuando llegue hasta ahí.
    for (const s of j.sueltas) {
      if (s.peso !== 1 || Math.abs(s.x + s.vx * t * 0.4 - f.x) > s.w / 2 + ANCHO) continue;
      const vuelta = giroEn >= 0 && s.cuarto === j.en(c.x).i && f.dir !== g0, cae = Math.max(0, t - (vuelta ? giroEn + 0.15 : 0)), g = vuelta ? -g0 : j.edificio.cuartos[s.cuarto].g;
      const y = Math.max(TECHO + s.h / 2, Math.min(PISO - s.h / 2, s.y + s.vy * cae + g * 750 * cae * cae));
      if (vuelta && t < giroEn + 1.3) continue;
      if (Math.abs(y - f.y) < s.h / 2 + ALTO - 4 && s !== ultimo && !j.suyo(c.id, s.cuarto, t)) { nota -= 0.6; ultimo = s; }
    }
  }
  return nota + (espera < 0 ? 0.06 : 0) - (f.suelo ? 0 : 0.02);
}

/** Cuántos pueden imaginar en un mismo paso. Si piensan todos juntos, ese cuadro llega tarde. */
const POR_PASO = 2;

export function pensar(j: Patas, dt: number, azar: () => number): void {
  if (j.fase !== 'corre') return;
  for (const c of j.corredores) {
    if (!c.bot) continue;
    c.piensa -= dt;
    if (c.piensa > 0 || (c.suelo && !c.llego && !c.afuera && c.burbuja <= 0)) continue;
    c.piensa = 0.07;
    if (c.afuera) { if (c.escoba <= 0 && azar() < 0.05) j.tocar(c.id); } else if (c.burbuja > 0 && c.burbuja < 2.6 && azar() < 0.1) j.tocar(c.id);
  }
  // Los que tienen que decidir hacen fila: pasa primero el que más espera.
  for (let n = 0; n < POR_PASO; n++) {
    let c: Corredor | null = null;
    for (const o of j.corredores) if (o.bot && o.piensa <= 0 && (!c || o.piensa < c.piensa)) c = o;
    if (!c) return;
    c.piensa = 0.07;
    let mejor = -9e9, cual = -1;
    for (const e of ESPERAS) { const nota = imaginar(j, c, e); if (nota > mejor + 0.001) { mejor = nota; cual = e; } }
    // El que no es tan hábil a veces se da cuenta tarde.
    if (cual === 0) { if (azar() < c.habil) j.tocar(c.id); else c.piensa = 0.1 + azar() * 0.16; }
  }
}
