import { lobbyRenderer } from '../wall-resolution';
import './meter.css';

/** Contar solo los cuadros dibujados, incluso en la sala limitada a 30 Hz. */
export function wallRenderer(visible: () => boolean = () => true) {
  const draw = lobbyRenderer();
  const meter = document.createElement('div');
  meter.className = 'gd-fps';
  meter.hidden = true;
  document.body.appendChild(meter);
  let from = -1, frames = 0, lobby = false;
  return (now: number, waiting: boolean): boolean => {
    if (!draw(now, waiting)) return false;
    if (from < 0 || lobby !== waiting || now - from > 3000) {
      from = now;
      frames = 0;
      lobby = waiting;
      meter.hidden = true;
      return true;
    }
    frames++;
    if (now - from >= 1000) {
      meter.hidden = !visible();
      const text = Math.round(frames * 1000 / (now - from)) + ' FPS';
      if (!meter.hidden && meter.textContent !== text) meter.textContent = text;
      from = now;
      frames = 0;
    }
    return true;
  };
}
