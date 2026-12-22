import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ARRANQUE, Corte, INTENTOS, RONDA, pide, type Reglas } from './sim.ts';
import { ANCHO, celda, cx, cy, en } from './pisos.ts';
import { repartir } from './premios.ts';

const DT = 1 / 60;
const juego = (r: Partial<Reglas> = {}, n = 1, bots = 0) => {
  const j = new Corte({ modo: 'juntos', dificultad: 1, ...r }, Array.from({ length: n + bots }, (_, i) => ({ id: i + 1, bot: i >= n })));
  while (j.fase === 'viaje') j.paso(DT);
  j.sucesos.length = 0;
  return j;
};
/** Sin nadie que moleste, para mirar una regla sola. */
const calma = (j: Corte) => { (j as unknown as { llegan: number }).llegan = 1e9; j.sombras = []; return j; };
const pasar = (j: Corte, s: number) => { for (let i = 0; i < s * 60; i++) j.paso(DT); };

describe('corte de luz', () => {
  it('con los tres fusibles puestos vuelve la luz y se sube un piso', () => {
    const j = calma(juego()), v = j.vecinos[0];
    for (let k = 0; k < pide(1); k++) {
      const f = j.fusibles.find((o) => o.en === 'suelo')!;
      Object.assign(v, { x: f.x, y: f.y });
      j.paso(DT);
      assert.equal(v.fusible >= 0, true);
      Object.assign(v, { x: cx(j.plano.tablero), y: cy(j.plano.tablero) + 45 });
      pasar(j, 2);
    }
    assert.equal(j.fase, 'busca');
    calma(j);
    v.intocable = 1e9;
    pasar(j, 5);
    const va = j.arranque;
    assert.ok(va > 0.25 && va < 0.5);
    Object.assign(v, { x: 100, y: 100 });
    calma(j);
    pasar(j, 3);
    assert.ok(j.arranque - va < 0.01, 'si nadie cuida el tablero, no avanza');
    Object.assign(v, { x: cx(j.plano.tablero), y: cy(j.plano.tablero) + 45 });
    calma(j);
    pasar(j, ARRANQUE);
    assert.equal(j.fase, 'luces');
    assert.equal(v.cuenta.fusibles, 3);
    pasar(j, 7);
    assert.equal(j.piso, 1);
  });

  it('la sombra avanza a oscuras, se frena con luz y se quema', () => {
    const j = calma(juego()), v = j.vecinos[0];
    Object.assign(v, { x: cx(en(9, 5)), y: cy(en(9, 5)), mira: Math.PI, prendida: false, intocable: 0 });
    j.nacer('sombra', cx(en(16, 5)), cy(en(16, 5)));
    const s = j.sombras[0], x0 = s.x;
    pasar(j, 2);
    assert.ok(s.x < x0 - 30, `avanzó ${x0 - s.x}`);
    v.prendida = true;
    v.mira = 0;
    v.suelta = 0;
    const x1 = s.x;
    pasar(j, 0.4);
    assert.ok(Math.abs(s.x - x1) < 8, 'quieta en la luz');
    pasar(j, 1.4);
    assert.equal(j.sombras.length, 0);
    assert.equal(v.cuenta.quemadas, 1);
  });

  it('un ropero necesita dos linternas', () => {
    for (const [n, muere] of [[2, false], [3, true]] as const) {
      const j = calma(juego({}, n));
      j.vecinos.forEach((v, i) => Object.assign(v, { x: cx(en(9, 5)), y: cy(en(9, 5)) + i * 24, mira: 0, prendida: i < n - 1 }));
      j.nacer('ropero', cx(en(14, 5)), cy(en(14, 5)));
      pasar(j, 7);
      assert.equal(j.sombras.length === 0, muere, `con ${n - 1}`);
    }
  });

  it('tres sustos y al suelo; con la luz de otro se levanta', () => {
    const j = calma(juego({}, 2)), [a, b] = j.vecinos;
    Object.assign(a, { x: cx(en(9, 5)), y: cy(en(9, 5)) });
    Object.assign(b, { x: cx(en(13, 5)), y: cy(en(13, 5)), mira: 0 });
    for (let i = 0; i < 3; i++) { a.intocable = 0; j.asustar(a); }
    assert.equal(a.caido, true);
    pasar(j, 3);
    assert.equal(a.caido, true, 'sin luz sigue en el suelo');
    b.mira = Math.PI;
    b.suelta = 0;
    pasar(j, 3);
    assert.equal(a.caido, false);
    assert.equal(b.cuenta.levantadas, 1);
  });

  it('si caen todos se repite el piso, hasta quedarse sin intentos', () => {
    const j = calma(juego());
    for (let k = 0; k <= INTENTOS; k++) {
      while (j.fase === 'viaje') j.paso(DT);
      for (let i = 0; i < 3; i++) { j.vecinos[0].intocable = 0; j.asustar(j.vecinos[0]); }
      pasar(j, 5);
    }
    assert.equal(j.fase, 'fin');
    assert.equal(j.gano, false);
  });

  it('el generador se para, pide tres tirones y recarga', () => {
    const j = calma(juego()), v = j.vecinos[0], g = j.generador;
    g.queda = 0;
    Object.assign(v, { x: g.x, y: g.y + 45, bateria: 0.2 });
    j.tirar(1, 1);
    j.tirar(1, 1);
    assert.equal(g.queda, 0);
    j.tirar(1, 1);
    assert.ok(g.queda > 30);
    pasar(j, 3);
    assert.equal(v.bateria, 1);
    Object.assign(v, { x: 100, y: 100 });
    g.queda = 0;
    for (let i = 0; i < 5; i++) j.tirar(1, 1);
    assert.equal(g.queda, 0, 'de lejos no');
  });

  it('la ladrona se lleva un fusible y lo suelta si la queman', () => {
    const j = calma(juego({ desde: 2 })), v = j.vecinos[0], f = j.fusibles[0];
    v.prendida = false;
    j.nacer('ladrona', f.x, f.y);
    pasar(j, 2.2);
    assert.equal(f.en, 'robado');
    const s = j.sombras[0];
    s.vida = 0.01;
    j.tiradas.push({ tipo: 'bengala', x: s.x, y: s.y, vx: 0, vy: 0, a: 0, queda: 5, de: 1 });
    pasar(j, 0.2);
    assert.equal(f.en, 'suelo');
  });

  it('el jefe pierde un tercio por fusible y con el tercero se termina', () => {
    const j = juego({ desde: 4 }, 1), s = j.jefe!;
    calma(j);
    j.sombras = [s];
    j.vecinos[0].intocable = 1e9;
    const queman = () => { for (let i = 0; i < 60 * 30 && j.fase === 'busca'; i++) { j.tiradas = [0, 1, 2].map(() => ({ tipo: 'bengala' as const, x: s.x, y: s.y, vx: 0, vy: 0, a: 0, queda: 5, de: 1 })); j.sombras = j.sombras.filter((o) => o === s); j.paso(DT); } };
    queman();
    assert.equal(s.vida, s.tope);
    j.puestos = 1;
    queman();
    assert.ok(Math.abs(s.vida - s.tope * (2 / 3)) < 0.01);
    assert.equal(j.fase, 'busca');
    j.puestos = 3;
    queman();
    assert.equal(j.fase, 'luces');
  });

  it('en "Uno es la sombra" cada persona hace de sombra una vez y gana por susto o por tiempo', () => {
    const j = new Corte({ modo: 'sombra', dificultad: 1 }, [1, 2, 3].map((id) => ({ id, bot: false })));
    const fueron = new Set<number>();
    for (let k = 0; k < 60 * (RONDA + 20) * 3 && j.fase !== 'fin'; k++) {
      const s = j.vecinos.filter((v) => v.sombra);
      if (j.fase === 'busca') { assert.equal(s.length, 1); fueron.add(s[0].id); }
      j.paso(DT);
    }
    assert.equal(j.fase, 'fin');
    assert.equal(fueron.size, 3);
  });

  it('nadie queda adentro de una pared y todo se repite igual con la misma semilla', () => {
    const corre = () => {
      const j = new Corte({ modo: 'juntos', dificultad: 1, semilla: 5 }, [1, 2, 3].map((id) => ({ id, bot: true })));
      for (let i = 0; i < 60 * 90; i++) {
        j.paso(DT);
        for (const v of j.vecinos) assert.equal(j.plano.solido[celda(v.x, v.y)], 0);
        for (const s of j.sombras) if (s.tipo !== 'polilla') assert.equal(j.plano.muro[celda(s.x, s.y)], 0);
      }
      return j.vecinos.map((v) => `${v.x.toFixed(3)},${v.y.toFixed(3)}`).join(' ') + j.sombras.length + ANCHO;
    };
    assert.equal(corre(), corre());
  });
});

describe('los premios', () => {
  it('uno para cada vecino, sin repetir, y el que más hizo se lleva el suyo', () => {
    const nada = { fusibles: 0, quemadas: 0, levantadas: 0, sustos: 0, gato: 0, cuerda: 0, flashes: 0, pasos: 900, oscuras: 0 };
    const p = repartir([{ id: 1, cuenta: { ...nada, fusibles: 6 } }, { id: 2, cuenta: { ...nada, fusibles: 1, levantadas: 3 } }, { id: 3, cuenta: { ...nada, gato: 1 } }]);
    assert.deepEqual(p.map((o) => o.titulo), ['Electricista matriculado', 'Ángel de la guarda', 'Amigo del gato']);
    assert.equal(p[0].por, 'Puso 6 fusibles');
    assert.equal(p[2].por, '1 mimo en plena oscuridad');
    assert.equal(repartir(Array.from({ length: 8 }, (_, id) => ({ id, cuenta: { ...nada, pasos: 0 } }))).length, 8);
  });
});
