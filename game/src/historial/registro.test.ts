import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { agregar, clave, guardar, leer, personas, records, tiempo, TOPE, type Partida } from './registro.ts';

const caja = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => (m.has(k) ? m.get(k)! : null), setItem: (k: string, v: string) => { m.set(k, v); } };
};

const carrera = (cuando: number, orden: string[], seg = 80): Partida => ({
  cuando, juego: 'carrera', detalle: 'Costanera · 3 vueltas', coop: false,
  filas: orden.map((nombre, i) => ({ nombre, color: '#ffffff', puesto: i + 1, valor: '', bot: nombre === 'Bot' })),
  datos: [], marca: { etiqueta: 'Mejor carrera', valor: seg, texto: tiempo(seg), menorEsMejor: true }
});

describe('historial', () => {
  it('guarda y vuelve a leer, y descarta lo que no entiende', () => {
    const c = caja();
    guardar(c, carrera(1, ['Vale', 'Fede']));
    assert.equal(leer(c).length, 1);
    c.setItem('gd.historial.1', '[{"juego":"otro"},7,null]');
    assert.deepEqual(leer(c), []);
    c.setItem('gd.historial.1', 'roto');
    assert.deepEqual(leer(c), []);
  });

  it('se queda con las últimas 200', () => {
    let lista: Partida[] = [];
    for (let i = 0; i < TOPE + 5; i++) lista = agregar(lista, carrera(i, ['Vale']));
    assert.equal(lista.length, TOPE);
    assert.equal(lista[0].cuando, 5);
    assert.equal(lista[TOPE - 1].cuando, TOPE + 4);
  });

  it('junta a la misma persona aunque cambie mayúsculas o espacios', () => {
    assert.equal(clave('  VALE  '), clave('vale'));
    const t = personas([carrera(1, ['Vale', 'Fede']), carrera(2, [' vale ', 'Fede'])]);
    assert.equal(t.length, 2);
    assert.equal(t[0].nombre, 'vale');
    assert.equal(t[0].jugadas, 2);
    assert.equal(t[0].victorias, 2);
  });

  it('cuenta rachas: la actual se corta al perder, la mejor queda', () => {
    const t = personas([
      carrera(1, ['Vale', 'Fede']), carrera(2, ['Vale', 'Fede']), carrera(3, ['Vale', 'Fede']),
      carrera(4, ['Fede', 'Vale']), carrera(5, ['Vale', 'Fede'])
    ]);
    const vale = t.find((p) => p.nombre === 'Vale')!;
    assert.equal(vale.victorias, 4);
    assert.equal(vale.racha, 1);
    assert.equal(vale.mejorRacha, 3);
    const fede = t.find((p) => p.nombre === 'Fede')!;
    assert.equal(fede.racha, 0);
    assert.equal(fede.mejorRacha, 1);
  });

  it('los bots no entran en la tabla y no le sacan la victoria a nadie más que en el puesto', () => {
    const t = personas([carrera(1, ['Bot', 'Vale'])]);
    assert.equal(t.length, 1);
    assert.equal(t[0].victorias, 0);
  });

  it('en cooperativo gana o pierde el equipo entero', () => {
    const p: Partida = {
      cuando: 1, juego: 'enjambre', detalle: 'Normal', coop: true, gano: true,
      filas: [{ nombre: 'Vale', color: '#fff', puesto: 1, valor: '' }, { nombre: 'Fede', color: '#fff', puesto: 2, valor: '' }], datos: []
    };
    const t = personas([p, { ...p, cuando: 2, gano: false }]);
    assert.equal(t.length, 2);
    for (const q of t) { assert.equal(q.victorias, 1); assert.equal(q.racha, 0); assert.equal(q.podios, 0); }
  });

  it('el récord es la mejor marca por juego y detalle, respetando si menos es mejor', () => {
    const r = records([carrera(1, ['Vale', 'Fede'], 90), carrera(2, ['Fede', 'Vale'], 75), carrera(3, ['Vale', 'Fede'], 82)]);
    assert.equal(r.length, 1);
    assert.equal(r[0].texto, '1:15.0');
    assert.equal(r[0].quien, 'Fede');
  });
});
