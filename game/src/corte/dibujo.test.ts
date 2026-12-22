import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Lienzo } from '../lienzo/lienzo.ts';
import { Atlas, Letras } from '../lienzo/atlas.ts';
import { hojaFalsa, placaFalsa } from '../lienzo/placa-falsa.ts';
import { Escena } from './dibujo.ts';
import { Corte } from './sim.ts';
import { PISOS } from './pisos.ts';

/** El proyector tiene una placa de televisor: lo que entra en estos topes corre a 60 cuadros ahí. */
const DIBUJOS = 40, TROZOS = 3000;

describe('lo que cuesta dibujar Corte de luz', () => {
  it('ocho vecinos y el piso lleno entran en el tope, en los cinco pisos', () => {
    const placa = placaFalsa(), lz = new Lienzo(placa.gl), atlas = new Atlas(2048, 2, hojaFalsa);
    const escena = new Escena(lz, new Letras(lz, 2, hojaFalsa), atlas);
    assert.ok(atlas.lleno <= 1, `la lámina no entra: ${atlas.lleno}`);
    const fondo = lz.entera(lz.textura(null, 4, 4), 1280, 720);
    for (let piso = 0; piso < PISOS.length; piso++) {
      const j = new Corte({ modo: 'juntos', dificultad: 2, desde: piso, semilla: 5 + piso }, Array.from({ length: 8 }, (_, id) => ({ id, bot: true })));
      let dibujos = 0, trozos = 0;
      for (let i = 0; i < 60 * 40 && j.fase !== 'fin'; i++) {
        j.paso(1 / 60);
        j.sucesos.length = 0;
        if (i % 6) continue;
        escena.andar(0.1);
        lz.empezar();
        escena.pintar(j, fondo, (id) => ({ n: `Vecino ${id}`, c: id % 8, f: id % 12 }));
        dibujos = Math.max(dibujos, lz.costo.dibujos);
        trozos = Math.max(trozos, lz.costo.trozos);
      }
      if (process.env.VER) console.log(PISOS[piso].nombre, dibujos, trozos, atlas.lleno.toFixed(2));
      assert.ok(dibujos <= DIBUJOS && trozos <= TROZOS, `${PISOS[piso].nombre}: ${dibujos} llamadas y ${trozos} trozos`);
    }
  });
});
