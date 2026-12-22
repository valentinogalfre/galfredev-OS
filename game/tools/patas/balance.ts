// Carreras de bots para ver si la dificultad está bien:
//   node tools/patas/balance.ts [carreras] [dificultad] [habilidad]
import { Patas } from '../../src/patas/sim.ts';
import { pensar } from '../../src/patas/bots.ts';
import { azar } from '../../src/lienzo/formas.ts';
const N = Number(process.argv[2] ?? 10), SOLO = process.argv[3], HABIL = process.argv[4] ? Number(process.argv[4]) : -1;
for (const dificultad of [0, 1, 2] as const) if (!SOLO || SOLO === String(dificultad)) for (const gente of [1, 4, 8]) {
  let llegan = 0, total = 0, seg = 0, caidas = 0, tropiezos = 0, vueltas = 0, emp = 0, cosas = 0, avance = 0, bromas = 0;
  for (let s = 0; s < N; s++) {
    const j = new Patas({ pisos: 1, dificultad, semilla: s * 37 + 5 }, Array.from({ length: gente }, (_, id) => ({ id, bot: true }))), r = azar(s + 1);
    if (HABIL >= 0) for (const c of j.corredores) c.habil = HABIL;
    for (let i = 0; i < 60 * 200 && j.fase !== 'mesa'; i++) { pensar(j, 1 / 60, r); j.paso(1 / 60); j.sucesos.length = 0; cosas = Math.max(cosas, j.sueltas.length); }
    seg += j.enCarrera;
    for (const c of j.corredores) { total++; if (c.llego) llegan++; caidas += c.cuenta.caidas; tropiezos += c.cuenta.tropezones; vueltas += c.cuenta.vueltas; emp += c.cuenta.empanadas; avance += c.avance; bromas += c.cuenta.bromas; }
  }
  console.log(`dif ${dificultad} · ${gente}: llegan ${Math.round((llegan / total) * 100)} %, avance ${Math.round((avance / total) * 100)} %, ${Math.round(seg / N)} s, por cabeza: caídas ${(caidas / total).toFixed(1)}, tropezones ${(tropiezos / total).toFixed(1)}, vueltas ${(vueltas / total).toFixed(0)}, empanadas ${(emp / total).toFixed(0)}, bromas ${(bromas / total).toFixed(1)} · hasta ${cosas} cosas`);
}
