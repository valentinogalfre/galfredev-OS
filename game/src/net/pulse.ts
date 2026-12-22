/** Cada cuánto se avisa que se sigue ahí si no se mandó nada: la sala corta a los doce segundos de silencio. */
export const PING_MS = 3000;

/** Sin escuchar nada en este tiempo, aunque se preguntó varias veces, la conexión está muerta. */
export const DEAD_MS = 10000;

/**
 * Qué hacer con una conexión abierta, según hace cuánto se mandó y se escuchó algo. Al cambiar de Wi-Fi o al
 * volver de tener la pantalla apagada, el navegador puede tardar minutos en darse cuenta de que se cortó.
 */
export function pulse(now: number, sent: number, heard: number): 'ping' | 'dead' | null {
  if (now - heard >= DEAD_MS) return 'dead';
  return now - sent >= PING_MS || now - heard >= PING_MS ? 'ping' : null;
}
