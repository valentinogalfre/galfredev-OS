import type { ArenaId } from './protocol';

/** Detalles del decorado sin colisión: sólo se pintan al preparar la arena. */
export function finishFloor(c: CanvasRenderingContext2D, arena: ArenaId): void {
  c.save();
  const labels = {
    estacion: ['ANDÉN', 'SERVICIO NOCTURNO'],
    laberinto: ['BÚNKER', 'SECTOR DE CONTENCIÓN'],
    plaza: ['PLAZA', 'PASEO CENTRAL'],
    cementerio: ['CRIPTA', 'PATIO DEL SILENCIO'],
  }[arena];
  for (const side of [0, 1]) {
    const x = side ? 1030 : 152, y = side ? 470 : 195;
    c.fillStyle = 'rgba(220,215,190,.32)';
    c.font = '800 15px Archivo, sans-serif';
    c.textAlign = 'left';
    c.fillText(`${labels[0]}  /  0${side + 1}`, x, y);
    c.fillRect(x, y + 7, 103, 2);
    c.font = '500 9px "Geist Mono", monospace';
    c.fillText(labels[1], x, y + 24);
  }
  if (arena === 'estacion') {
    for (const edge of [418, 854]) {
      for (let y = 0; y < 720; y += 24) {
        c.fillStyle = '#413c31';
        c.fillRect(edge - 3, y, 8, 13);
      }
    }
    for (const rail of [470, 542, 730, 802]) {
      c.fillStyle = '#a2a4a2';
      c.fillRect(rail + 1, 0, 2, 720);
      for (let y = 19; y < 720; y += 26) {
        c.fillStyle = '#100f11';
        c.fillRect(rail - 3, y, 14, 4);
        c.fillStyle = '#948678';
        c.fillRect(rail - 3, y, 2, 2);
        c.fillRect(rail + 9, y, 2, 2);
      }
    }
  }
  if (arena !== 'cementerio') {
    for (const x of [108, 1140]) for (const y of [118, 540]) {
      c.fillStyle = '#23292b';
      c.fillRect(x, y, 34, 20);
      c.strokeStyle = '#696b69';
      c.lineWidth = 1;
      c.strokeRect(x, y, 34, 20);
      for (let k = 4; k < 32; k += 4) c.strokeRect(x + k, y + 3, 1, 14);
    }
  }
  for (const [x, y] of [[280, 196], [980, 508]]) {
    const light = c.createRadialGradient(x, y, 10, x, y, 280);
    light.addColorStop(0, arena === 'cementerio' ? 'rgba(241,152,68,.16)' : 'rgba(255,225,173,.16)');
    light.addColorStop(1, 'rgba(255,225,173,0)');
    c.fillStyle = light;
    c.fillRect(x - 280, y - 280, 560, 560);
  }
  const shade = c.createRadialGradient(640, 360, 260, 640, 360, 720);
  shade.addColorStop(0, 'rgba(9,13,16,0)');
  shade.addColorStop(1, 'rgba(9,13,16,.36)');
  c.fillStyle = shade;
  c.fillRect(0, 0, 1280, 720);
  c.restore();
}
