import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Lienzo } from '../lienzo/lienzo.ts';
import { Atlas, Letras } from '../lienzo/atlas.ts';
import { azar } from '../lienzo/formas.ts';
import { hojaFalsa, placaFalsa } from '../lienzo/placa-falsa.ts';
import { pensar } from './bots.ts';
import { Escena } from './dibujo.ts';
import { Patas } from './sim.ts';

/** El proyector tiene una placa de televisor: lo que entra en estos topes corre a 60 cuadros ahí. */
const DIBUJOS = 40, TROZOS = 3000;
const quien = (id: number) => ({ n: `Vecino ${id}`, c: id % 8, f: id % 12, a: id % 8 });

describe('lo que cuesta dibujar Patas para arriba', () => {
  const lz = new Lienzo(placaFalsa().gl), atlas = new Atlas(2048, 1.75, hojaFalsa), escena = new Escena(lz, new Letras(lz, 2, hojaFalsa), atlas);

  it('la lámina entra en una sola textura', () => assert.ok(atlas.lleno <= 1, `${atlas.lleno}`));

  it('ocho vecinos por el edificio entero entran en el tope', () => {
    for (let semilla = 1; semilla <= 3; semilla++) {
      const j = new Patas({ pisos: 1, dificultad: 2, semilla }, Array.from({ length: 8 }, (_, id) => ({ id, bot: true }))), r = azar(semilla);
      let dibujos = 0, trozos = 0;
      for (let i = 0; i < 60 * 90 && j.fase !== 'fin'; i++) {
        pensar(j, 1 / 60, r);
        j.paso(1 / 60);
        for (const s of j.sucesos) if (s.t === 'cae') { escena.volar('polvo', 14, s.x, s.y, 0xffffff); escena.gritar('¡Al de abajo!', s.x, s.y); }
        j.sucesos.length = 0;
        if (i % 6) continue;
        escena.andar(0.1, j);
        lz.empezar();
        escena.pintar(j, quien);
        dibujos = Math.max(dibujos, lz.costo.dibujos);
        trozos = Math.max(trozos, lz.costo.trozos);
      }
      if (process.env.VER) console.log(semilla, dibujos, trozos, atlas.lleno.toFixed(2));
      assert.ok(dibujos <= DIBUJOS && trozos <= TROZOS, `edificio ${semilla}: ${dibujos} llamadas y ${trozos} trozos`);
    }
  });

  it('la sala y el final también', () => {
    const j = new Patas({ pisos: 1, dificultad: 1, semilla: 4, sala: true }, Array.from({ length: 8 }, (_, id) => ({ id, bot: true })));
    for (const pinta of [() => escena.pintarSala(j, quien), () => escena.pintarFin([3, 1, 2, 0, 4, 5, 6, 7], quien)]) {
      lz.empezar();
      pinta();
      assert.ok(lz.costo.dibujos <= DIBUJOS && lz.costo.trozos <= TROZOS, `${lz.costo.dibujos} llamadas y ${lz.costo.trozos} trozos`);
    }
  });
});
