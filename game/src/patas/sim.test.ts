import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { azar } from '../lienzo/formas.ts';
import { pensar } from './bots.ts';
import { CLASES, LARGO, MEDIO, PISO, PUERTA, TECHO, construir } from './cuartos.ts';
import { repartir } from './premios.ts';
import { ALTO, MESA, Patas, VIDAS, type Reglas, type Suceso } from './sim.ts';

const DT = 1 / 60;
const juego = (n = 1, r: Partial<Reglas> = {}, bot = false) => {
  const j = new Patas({ pisos: 1, dificultad: 1, semilla: 5, ...r }, Array.from({ length: n }, (_, i) => ({ id: i + 1, bot })));
  while (j.fase === 'cuenta') j.paso(DT);
  j.sucesos.length = 0;
  return j;
};
/** Un pasillo liso y sin nada, para mirar una regla sola. */
const liso = (j: Patas) => { j.edificio = { ...j.edificio, cuartos: j.edificio.cuartos.map((c) => ({ ...c, tipo: 'palier' as const, abajo: [], arriba: [], fijos: [] })), premios: [] }; j.sueltas = []; (j as unknown as { hechos: number }).hechos = 1e9; return j; };
const pasar = (j: Patas, s: number): Suceso[] => { const van: Suceso[] = []; for (let i = 0; i < s * 60; i++) { j.paso(DT); van.push(...j.sucesos.splice(0)); } return van; };
const suelta = (j: Patas, que: keyof typeof CLASES, x: number, peso = CLASES[que].peso) => { const { w, h } = CLASES[que], s = { que, x, y: PISO - h / 2, vx: 0, vy: 0, w, h, peso, giro: 0, tarda: 0, quieta: true, cuarto: j.en(x).i, tinte: 0 }; j.sueltas.push(s); return s; };

describe('patas para arriba', () => {
  it('un toque lo da vuelta a uno y a todo lo que está suelto en su cuarto', () => {
    const j = liso(juego()), c = j.corredores[0], s = suelta(j, 'silla', c.x + 330);
    j.tocar(1);
    pasar(j, 0.8);
    assert.equal(c.dir, -1);
    assert.equal(c.y, TECHO + ALTO);
    assert.ok(s.y < MEDIO, 'la silla también se fue para arriba');
    assert.equal(c.vidas, VIDAS);
  });

  it('en el aire no se puede volver a tocar, pero un toque apenas antes de apoyar vale', () => {
    const j = liso(juego()), c = j.corredores[0];
    j.tocar(1);
    pasar(j, 0.1);
    j.tocar(1);
    pasar(j, 0.05);
    assert.equal(c.dir, -1);
    while (Math.abs(c.y - TECHO - ALTO) > 90) j.paso(DT);
    j.tocar(1);
    pasar(j, 0.3);
    assert.equal(c.dir, 1);
  });

  it('lo que diste vuelta no te hace tropezar a vos, pero sí a los demás, y suma una broma', () => {
    const j = liso(juego(2)), [a, b] = j.corredores;
    Object.assign(a, { x: j.camara + 500, lugar: 500 });
    Object.assign(b, { x: j.camara + 330, lugar: 330 });
    j.tocar(1);
    pasar(j, 0.7);
    suelta(j, 'silla', b.x + 60);
    j.tocar(1);
    const van = pasar(j, 0.6);
    assert.ok(van.some((s) => s.t === 'tropieza' && s.id === 2), 'el de atrás tropieza');
    assert.ok(van.some((s) => s.t === 'broma' && s.id === 1));
    assert.equal(a.cuenta.bromas, 1);
    assert.equal(a.cuenta.tropezones, 0);
  });

  it('caer por un agujero cuesta una vida y devuelve en una burbuja; sin vidas, se pasa a la escoba', () => {
    const j = liso(juego(2)), c = j.corredores[0];
    for (let v = VIDAS - 1; v >= 0; v--) {
      Object.assign(c, { burbuja: 0, x: j.camara - 40 });
      const van = pasar(j, 0.1);
      assert.ok(van.some((s) => s.t === 'cae' && s.id === 1));
      assert.equal(c.vidas, v);
      assert.equal(c.burbuja > 0, v > 0);
    }
    assert.equal(c.afuera, true);
    j.corredores[1].x = j.camara + 400;
    pasar(j, 1.5);
    j.tocar(1);
    j.tocar(1);
    assert.equal(j.sucesos.filter((s) => s.t === 'escobazo').length, 1, 'la escoba tiene que descansar entre golpe y golpe');
    assert.ok(j.corredores[1].vy < 0, 'el que corría pega un salto');
  });

  it('en la sala nadie avanza, pero el botón ya anda', () => {
    const j = new Patas({ pisos: 1, dificultad: 1, semilla: 9, sala: true }, [{ id: 1, bot: false }, { id: 2, bot: false }]);
    pasar(j, 2);
    const x = j.corredores.map((c) => c.x);
    j.tocar(2);
    pasar(j, 1);
    assert.deepEqual(j.corredores.map((c) => c.dir), [1, -1]);
    assert.ok(j.corredores.every((c, i) => Math.abs(c.x - x[i]) < 1));
    assert.equal(j.fase, 'sala');
  });

  it('entre piso y piso se muestra la tabla, el último va directo al final y los puntos se suman una sola vez', () => {
    const j = juego(4, { pisos: 3, dificultad: 0 }, true), r = azar(8);
    let mesas = 0, puntos = [0, 0, 0, 0];
    for (let i = 0; i < 60 * 400 && j.fase !== 'fin'; i++) {
      pensar(j, DT, r);
      const antes = j.fase;
      j.paso(DT);
      if (antes === 'corre' && (j.fase === 'mesa' || (j.fase as string) === 'fin')) {
        j.corredores.forEach((c, k) => assert.equal(c.puntos - puntos[k], c.ganados));
        puntos = j.corredores.map((c) => c.puntos);
        if (j.fase === 'mesa') { mesas++; assert.ok(j.t < MESA); }
      }
      j.sucesos.length = 0;
    }
    assert.equal(j.fase, 'fin');
    assert.equal(mesas, 2);
    assert.equal(j.piso, 2);
  });

  it('quien se va deja de correr y quien llega tarde entra en una burbuja', () => {
    const j = juego(2);
    pasar(j, 2);
    j.sacar(1);
    j.sumar(9, false);
    assert.deepEqual(j.corredores.map((c) => c.id), [2, 9]);
    assert.ok(j.de(9)!.burbuja > 0);
  });
});

describe('los edificios de patas para arriba', () => {
  it('cualquiera tiene por dónde pasar: nunca hay agujero arriba y abajo a la vez, ni una pared sin puerta', () => {
    for (let semilla = 1; semilla <= 120; semilla++) for (const dif of [0.12, 0.6, 1]) {
      const { cuartos, fin } = construir(semilla, dif, () => 400);
      assert.equal(cuartos[0].tipo, 'palier');
      assert.equal(cuartos[cuartos.length - 1].tipo, 'terraza');
      assert.ok(cuartos.length >= LARGO, `${cuartos.length} cuartos`);
      cuartos.forEach((c, i) => {
        if (i) assert.equal(c.x0, cuartos[i - 1].x1, 'los cuartos van pegados');
        // El pozo del ascensor es la excepción: está abierto de los dos lados y se cruza flotando, dándose vuelta en el aire de un salto.
        if (c.tipo === 'ascensor') assert.ok(c.abajo[0][1] - c.abajo[0][0] <= 400 * 0.75, `semilla ${semilla}: el pozo mide ${c.abajo[0][1] - c.abajo[0][0]}`);
        else for (const [a, b] of c.abajo) for (const [p, q] of c.arriba) assert.ok(b <= p || q <= a, `semilla ${semilla}, ${c.tipo}: agujero arriba y abajo`);
        for (const [a, b] of c.abajo.concat(c.arriba)) assert.ok(a >= c.x0 && b <= Math.max(c.x1, fin), `semilla ${semilla}, ${c.tipo}: agujero fuera del cuarto`);
        const muro = c.fijos.filter((f) => f.que === 'pared').reduce((h, f) => h + f.h, 0);
        assert.ok(PISO - TECHO - muro >= PUERTA - 1, `semilla ${semilla}, ${c.tipo}: la puerta es muy chica`);
      });
    }
  });

  it('se pueden correr enteros: un bot que no se equivoca casi nunca se cae', () => {
    let caidas = 0, llegan = 0;
    for (const dificultad of [0, 1, 2] as const) for (let semilla = 1; semilla <= 4; semilla++) {
      const j = juego(1, { dificultad, semilla: semilla * 37 }, true), r = azar(semilla);
      j.corredores[0].habil = 1;
      for (let i = 0; i < 60 * 90 && j.fase === 'corre'; i++) { pensar(j, DT, r); j.paso(DT); j.sucesos.length = 0; }
      caidas += j.corredores[0].cuenta.caidas;
      if (j.corredores[0].llego) llegan++;
    }
    assert.equal(llegan, 12);
    assert.ok(caidas <= 8, `${caidas} caídas en 12 carreras`);
  });
});

describe('los premios de patas para arriba', () => {
  it('un título para cada uno, ninguno repetido y por lo que más hizo', () => {
    const cuenta = { vueltas: 20, tropezones: 1, empanadas: 3, bromas: 0, caidas: 0, escalones: 0, mates: 0 };
    const p = repartir([{ id: 1, cuenta: { ...cuenta, bromas: 9 } }, { id: 2, cuenta: { ...cuenta, empanadas: 30 } }, { id: 3, cuenta: { ...cuenta, caidas: 3 } }]);
    assert.deepEqual(p.map((o) => o.titulo), ['Vecino insoportable', 'Se comió la docena', 'Visita al de abajo']);
    assert.equal(p[2].por, 'Se cayó 3 veces');
  });
});
