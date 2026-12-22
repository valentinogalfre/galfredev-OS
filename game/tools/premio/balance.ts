// Corre carreras de bots y dice cuánto dura cada circuito y qué tan parejos están los vehículos:
//   node tools/premio/balance.ts [carreras por circuito] [circuito]
import { AUTOS } from '../../src/premio/autos.ts';
import { ORDEN, rutaDe, TRAZADOS, type Circuito } from '../../src/premio/circuitos/trazados.ts';
import { Carrera } from '../../src/premio/sim.ts';

const cuantas = Number(process.argv[2]) || 12, solo = process.argv[3] as Circuito | undefined;
for (const c of solo ? [solo] : ORDEN) {
  const { ruta, pista } = rutaDe(c);
  let chico = Infinity;
  for (const k of pista.k) chico = Math.min(chico, 1 / Math.max(1e-6, Math.abs(k)));
  const gana = AUTOS.map(() => 0), puesto = AUTOS.map(() => 0), golpes = AUTOS.map(() => 0), sola: number[] = [];
  let vuelta = 0, fuera = 0, dura = 0, puntas = 0, muros = 0, trompos = 0, n = 0;
  for (let i = 0; i < cuantas; i++) {
    // Dos de cada uno, en lugares de la grilla que van rotando.
    const r = new Carrera(ruta, 3, Array.from({ length: 8 }, (_, k) => ({ id: k, auto: (k + i) % 4, bot: true })), i * 77 + 5);
    r.largar();
    for (let t = 0; t < 60 * 400 && r.fase !== 'fin'; t++) { r.paso(); r.sucesos.length = 0; }
    r.orden().forEach((o, p) => { if (p === 0) gana[o.auto]++; puesto[o.auto] += p + 1; golpes[o.auto] += o.cuenta.golpes; muros += o.cuenta.muros; trompos += o.cuenta.trompos; vuelta += o.mejor ?? 99; fuera += o.cuenta.banquina; puntas += o.cuenta.turbos; n++; });
    dura += r.reloj;
  }
  // Cada uno solo en la ruta: lo que vale sin que nadie lo moleste.
  AUTOS.forEach((_, auto) => {
    const r = new Carrera(ruta, 2, [{ id: 0, auto, bot: true }], 3);
    r.gente[0].mano = 0.7;
    r.largar();
    for (let t = 0; t < 60 * 300 && r.fase !== 'fin'; t++) r.paso();
    sola.push(r.gente[0].mejor ?? 99);
  });
  console.log(`${TRAZADOS[c].nombre}: ${Math.round(ruta.largo)} m, curva más cerrada ${chico.toFixed(0)} m, mejor vuelta ${(vuelta / n).toFixed(1)} s, 3 vueltas ${(dura / cuantas).toFixed(0)} s, banquina ${(fuera / n).toFixed(1)} s, turbos ${(puntas / n).toFixed(1)}, muros ${(muros / n).toFixed(1)}, trompos ${(trompos / n).toFixed(1)}`);
  AUTOS.forEach((a, k) => console.log(`   ${a.nombre.padEnd(13)} gana ${String(gana[k]).padStart(2)}  puesto medio ${(puesto[k] / (cuantas * 2)).toFixed(1)}  empujones ${(golpes[k] / (cuantas * 2)).toFixed(1)}  solo ${sola[k].toFixed(1)} s`));
}
