import test from 'node:test';
import assert from 'node:assert/strict';
import { enLetras, equipo, palabra, resumir, titular, type Toma } from './medida.ts';

const toma = (juego: string, fps: number): Toma => ({ juego, fps, piso: Math.round(fps * 0.7), js: 6.2, ancho: 1280 });

test('el promedio y los peores momentos salen de lo que tardó cada cuadro', () => {
  const parejo = resumir(Array(300).fill(1000 / 60), Array(300).fill(4.04));
  assert.deepEqual(parejo, { fps: 60, piso: 60, js: 4 });
  const conTirones = resumir([...Array(90).fill(20), ...Array(10).fill(100)], [5]);
  assert.equal(conTirones.piso, 10);
  assert.ok(conTirones.fps > 30 && conTirones.fps < 40);
  assert.equal(resumir([], []).fps, 0);
});

test('un televisor de treinta cuadros cuenta como que anda bien', () => {
  assert.equal(palabra(29), 'Bien');
  assert.equal(palabra(60), 'Fluido');
  assert.equal(palabra(20), 'Justo');
  assert.equal(palabra(9), 'No llega');
  assert.equal(palabra(0), 'No abrió');
});

test('el titular nombra a los que se van a trabar', () => {
  assert.equal(titular([toma('Gran Premio', 60), toma('Enjambre', 50)])[0], 'Anda todo fluido');
  assert.match(titular([toma('Gran Premio', 60), toma('Enjambre', 31)])[1], /Enjambre/);
  assert.match(titular([toma('Gran Premio', 20), toma('Patas para arriba', 60), toma('Enjambre', 12)])[1], /Gran Premio y Enjambre\./);
  assert.equal(titular([toma('Gran Premio', 12), toma('Enjambre', 12)])[0], 'A este equipo le cuesta');
});

test('reconoce el proyector por cómo se presenta', () => {
  const e = equipo('Mozilla/5.0 (Linux; Android 9; Fika P8 Build/PPR1; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/66.0.3359.158 Mobile Safari/537.36', 'Mali-G31', '1280x720', 4, 1);
  assert.equal(e.modelo, 'Fika P8');
  assert.equal(e.android, '9');
  assert.equal(e.webview, '66');
  assert.equal(equipo('Mozilla/5.0 (Linux; Android 11; TV) Chrome/90.0', '', '1x1', 1, 1).modelo, 'TV');
  assert.equal(equipo('Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0', '', '1x1', 8, 8).modelo, 'Computadora');
});

test('lo del código QR entra siempre, aunque el nombre de la placa sea larguísimo', () => {
  const tomas = ['Gran Premio', 'Noche de Kermés', 'Corte de luz', 'Patas para arriba', 'Enjambre'].map((j) => toma(j, 60));
  const e = equipo('Android 9; Un proyector con un nombre largo) Chrome/66.0', 'ANGLE (Una placa con un nombre que no termina más, con ñ y todo) '.repeat(3), '1280x720', 4, 1);
  const texto = enLetras(e, tomas, '22/12');
  assert.ok(Buffer.byteLength(texto) <= 210, String(Buffer.byteLength(texto)));
  assert.match(texto, /Enjambre 60\/42 js6\.2 1280$/);
});
