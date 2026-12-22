import { wallRenderer } from '../render/meter';
import { fitArcade, type Arcade } from '../wall-resolution';

export const PASO = 1 / 60;

export interface Bucle {
  /** Un paso fijo de 1/60 s de la partida. */
  paso(): void;
  /** Un dibujo. [a]: cuánto falta para el próximo paso, de 0 a 1. [dt]: segundos desde el anterior. */
  pintar(a: number, dt: number): void;
  /** En la sala se dibuja a 30 por segundo, y la nitidez no se mide. */
  esperando(): boolean;
}

/** El latido de la pared: la partida va siempre a 60 pasos por segundo, dibuje el equipo a lo que dibuje. */
export function andar(b: Bucle, arcade: Arcade | null): void {
  const toca = wallRenderer(() => !b.esperando());
  let antes = 0, resto = 0, pintado = 0;
  const cuadro = (ahora: number) => {
    requestAnimationFrame(cuadro);
    const dt = antes ? Math.min(0.1, (ahora - antes) / 1000) : PASO;
    antes = ahora;
    resto += dt;
    let pasos = 0;
    while (resto >= PASO && pasos < 6) { b.paso(); resto -= PASO; pasos++; }
    if (pasos === 6) resto = 0;
    const quieto = b.esperando();
    if (quieto) arcade?.rest(); else arcade?.tick(ahora);
    if (!toca(ahora, quieto)) return;
    const paso = pintado ? Math.min(0.1, (ahora - pintado) / 1000) : PASO;
    pintado = ahora;
    b.pintar(resto / PASO, paso);
  };
  requestAnimationFrame(cuadro);
}

export { fitArcade };
