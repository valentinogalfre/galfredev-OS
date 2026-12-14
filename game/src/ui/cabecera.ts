import './cabecera.css';
import logoUrl from '../../../app/src/main/assets/remote/logo.svg';

export type Estado = 'lider' | 'conectado' | 'sin';

const TEXTO: Record<Estado, string> = { lider: 'Líder', conectado: 'Conectado', sin: 'Sin conexión' };

export interface Cabecera {
  /** El nombre del juego, tal como va al lado de la marca. */
  juego: string;
  estado?: Estado;
  /** El color del jugador: pinta el punto del estado. */
  color?: string;
  /** Si se llegó desde el control remoto, muestra cómo volver. */
  volver?: boolean;
  /** Algo propio del juego a la derecha, antes del estado. */
  extra?: string;
}

/** La misma cabecera para todos los celulares. */
export function cabecera(c: Cabecera): string {
  const expand = (navigator as Navigator & { standalone?: boolean }).standalone ? '' :
    `<button type="button" class="gd-expand" aria-label="Pantalla completa" aria-pressed="${document.documentElement.classList.contains('gd-full')}"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 8V2H8 M12 2H18V8 M18 12V18H12 M8 18H2V12"/></svg></button>`;
  const estado = c.estado
    ? `<span class="gd-estado ${c.estado}"><i${c.color && c.estado !== 'sin' ? ` style="background:${c.color}"` : ''}></i>${TEXTO[c.estado]}</span>`
    : '';
  return `<header class="gd-head"><div class="gd-marca"><img src="${logoUrl}" alt="galfredev"><span class="gd-juego">${c.juego}</span></div>`
    + `<div class="head-right">${c.volver ? '<a class="back-remote" href="/">← Control</a>' : ''}${c.extra || ''}${estado}${expand}</div></header>`;
}

export function estadoDe(online: boolean, lider: boolean): Estado {
  return !online ? 'sin' : lider ? 'lider' : 'conectado';
}
