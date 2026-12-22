import { ALCANCE, bajar, type Corte, type Vecino } from './sim.ts';
import { celda, cx as cxDe, cy as cyDe, distancias } from './pisos.ts';
import { seVe } from './luz.ts';

/**
 * El vecino que juega solo. Acompaña: alumbra lo que se acerca, levanta a los caídos y arranca el generador. Sale a
 * buscar fusibles por su cuenta solo si no hay personas, o si hace rato que nadie encuentra nada.
 */
export function pensar(j: Corte, v: Vecino, dt: number): void {
  const b = v.bot_, e = v.e;
  e.flash = e.cosa = false;
  if (v.caido) { e.mx = e.my = 0; return; }
  b.reloj -= dt;
  if (b.reloj <= 0) {
    b.reloj = 0.35 + j.azar() * 0.2;
    const antes = b.meta;
    elegir(j, v);
    if (b.meta >= 0 && (b.meta !== antes || b.plan === 'sigue')) distancias(j.plano, [b.meta], false, b.campo);
  }

  // Lo más peligroso que ve: hacia ahí va la luz.
  let foco = null, mide = 260, encima = 0;
  for (const s of j.sombras) {
    if (s.nace > 0.6 || s.tipo === 'polilla') continue;
    const d = Math.hypot(s.x - v.x, s.y - v.y);
    if (d < 120) encima++;
    const peso = d - (s.tipo === 'ladrona' && s.lleva >= 0 ? 90 : 0) - (s.tipo === 'jefe' ? 60 : 0);
    if (peso < mide && seVe(j.plano, v.x, v.y, s.x, s.y)) { mide = peso; foco = s; }
  }
  const caido = j.vecinos.find((o) => o.caido && Math.hypot(o.x - v.x, o.y - v.y) < 200 && seVe(j.plano, v.x, v.y, o.x, o.y));
  const [cx, cy] = b.meta >= 0 ? bajar(b.campo, j.plano.solido, v.x, v.y) : [0, 0];
  e.mx = cx;
  e.my = cy;
  e.ax = e.ay = 0;
  if (foco && mide < 200) {
    const d = Math.hypot(foco.x - v.x, foco.y - v.y) || 1;
    // Apunta con pulso de persona, no de máquina.
    const a = Math.atan2(foco.y - v.y, foco.x - v.x) + Math.sin(j.enPiso * 2.3 + b.suerte * 9) * 0.14;
    e.ax = Math.cos(a);
    e.ay = Math.sin(a);
    if (d < (v.fusible >= 0 ? 52 : 110)) { e.mx = e.mx * 0.3 - ((foco.x - v.x) / d) * 0.8; e.my = e.my * 0.3 - ((foco.y - v.y) / d) * 0.8; }
    else if (v.fusible < 0) { e.mx *= 0.35; e.my *= 0.35; }
    if ((encima >= 2 || d < 62) && v.flash <= 0 && b.suerte < 0.85) e.flash = true;
    if (v.cosa && encima >= 2) e.cosa = true;
  } else if (caido) {
    const d = Math.hypot(caido.x - v.x, caido.y - v.y) || 1;
    e.ax = (caido.x - v.x) / d;
    e.ay = (caido.y - v.y) / d;
    if (d < ALCANCE * 0.5) e.mx = e.my = 0;
  }
  // Con una polilla encima apaga un momento, como haría cualquiera.
  if (v.polillas > 0 ? v.prendida && j.azar() < dt * 1.2 : !v.prendida && j.azar() < dt * 1.6) j.apagarLinterna(v.id);
}

function elegir(j: Corte, v: Vecino): void {
  const b = v.bot_, plan = (nombre: string, x: number, y: number) => { b.plan = nombre; b.meta = celda(x, y); };
  const lejos = (o: { x: number; y: number }) => Math.hypot(o.x - v.x, o.y - v.y);
  const g = j.generador, tablero = j.plano.tablero;
  if (v.fusible >= 0) { b.plan = 'pone'; b.meta = pisable(j, tablero); return; }
  const caido = j.vecinos.filter((o) => o.caido).sort((p, q) => lejos(p) - lejos(q))[0];
  if (caido && b.suerte < 0.9) { plan('levanta', caido.x, caido.y); return; }
  if (v.bateria < 0.18 || (g.queda <= 0 && v.bateria < 0.5)) { b.plan = 'carga'; b.meta = pisable(j, celda(g.x, g.y)); return; }
  if (b.plan === 'carga' && v.bateria < 0.85 && g.queda > 0) return;
  if (j.arranque >= 0) {
    // A defender el tablero, cada uno en su lugar de la ronda.
    const k = pisable(j, tablero), a = (v.id * 2.4) % 6.28, x = cxDe(k) + Math.cos(a) * 60, y = cyDe(k) + Math.sin(a) * 60, m = celda(x, y);
    b.plan = 'cuida';
    b.meta = j.plano.solido[m] || !seVe(j.plano, cxDe(k), cyDe(k), x, y) ? k : m;
    return;
  }
  const personas = j.vecinos.filter((o) => !o.bot && !o.sombra && !o.caido);
  if (!personas.length || j.enPiso > 45 + j.puestos * 35) {
    // Cada bot va a uno distinto, y solo a los que alguien ya vio.
    const tomado = (x: number, y: number) => j.vecinos.some((o) => o !== v && o.bot && !o.caido && o.id < v.id && o.bot_.plan === 'busca' && o.bot_.meta === celda(x, y));
    const f = j.fusibles.filter((o) => o.en === 'suelo' && j.visto[celda(o.x, o.y)] && !tomado(o.x, o.y)).sort((p, q) => lejos(p) - lejos(q))[0];
    if (f) { plan('busca', f.x, f.y); return; }
    const s = j.jefe;
    if (s && (j.puestos >= j.faltan || (j.puestos >= 1 && s.vida > s.tope * (1 - j.puestos / j.faltan) + 1))) { if (lejos(s) > 230) plan('caza', s.x, s.y); else { b.plan = 'caza'; b.meta = -1; } return; }
    if (j.fusibles.some((o) => o.en === 'suelo')) { explorar(j, v); return; }
  }
  const lleva = j.vecinos.find((o) => o !== v && o.fusible >= 0 && !o.caido);
  if (lleva && !personas.length) { if (lejos(lleva) > 110) plan('sigue', lleva.x, lleva.y); else { b.plan = 'espera'; b.meta = -1; } return; }
  const amigo = personas.sort((p, q) => lejos(p) - lejos(q))[0] ?? j.vecinos.filter((o) => o !== v && !o.caido && !o.sombra)[0];
  if (amigo && lejos(amigo) > 90) plan('sigue', amigo.x, amigo.y); else { b.plan = 'espera'; b.meta = -1; }
}

/** Va a lo más cercano que nadie alumbró todavía, con algo de capricho para que no vayan todos juntos. */
function explorar(j: Corte, v: Vecino): void {
  const b = v.bot_, d = distancias(j.plano, [celda(v.x, v.y)], false, DESDE);
  if (b.plan === 'explora' && b.meta >= 0 && !j.visto[b.meta] && d[b.meta] > 1) return;
  let mejor = -1, mide = 1e9;
  for (let i = 0; i < d.length; i++) if (d[i] > 0 && !j.visto[i]) { const k = d[i] + j.azar() * 12; if (k < mide) { mide = k; mejor = i; } }
  if (mejor < 0) j.visto.fill(0);
  b.plan = 'explora';
  b.meta = mejor;
}
const DESDE = new Int16Array(420);

/** El casillero libre pegado a algo que no se puede pisar. */
function pisable(j: Corte, i: number): number {
  for (const k of [i + 28, i - 28, i + 1, i - 1]) if (!j.plano.solido[k]) return k;
  return i;
}
