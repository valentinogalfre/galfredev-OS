// Cientos de partidas jugadas por bots para ver si la dificultad está bien:
//   node tools/corte/balance.ts [partidas] [dificultad]
import { Corte } from '../../src/corte/sim.ts';
const N = Number(process.argv[2] ?? 20), SOLO = process.argv[3];
for (const dificultad of [0, 1, 2] as const) if (!SOLO || SOLO === String(dificultad)) for (const gente of [1, 2, 4, 8]) {
  let gano = 0, tiempo = 0, pisos = 0, sustos = 0;
  const porPiso = [0, 0, 0, 0, 0], veces = [0, 0, 0, 0, 0], cae = [0, 0, 0, 0, 0];
  for (let s = 0; s < N; s++) {
    const j = new Corte({ modo: 'juntos', dificultad, semilla: s + 1 }, Array.from({ length: gente }, (_, i) => ({ id: i + 1, bot: true })));
    let i = 0;
    for (; i < 60 * 60 * 40 && j.fase !== 'fin'; i++) {
      j.paso(1 / 60);
      for (const e of j.sucesos) { if (e.t === 'luces') { porPiso[j.piso] += j.enPiso; veces[j.piso]++; } else if (e.t === 'todos') cae[j.piso]++; else if (e.t === 'susto' || e.t === 'cae') sustos++; }
      j.sucesos.length = 0;
    }
    if (j.gano) gano++;
    pisos += j.piso + (j.gano ? 1 : 0);
    tiempo += i / 3600;
  }
  console.log(`dif ${dificultad} · ${gente} bots: gana ${Math.round((gano / N) * 100)} %, pisos ${(pisos / N).toFixed(1)}, ${(tiempo / N).toFixed(1)} min, sustos ${(sustos / N).toFixed(0)} | s por piso ${porPiso.map((t, k) => (veces[k] ? Math.round(t / veces[k]) : '-')).join(' ')} | caídas ${cae.join(' ')}`);
}
