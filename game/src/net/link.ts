import { DEAD_MS, pulse } from './pulse';

export interface Link {
  send(message: object): void;
  close(): void;
}

/**
 * La conexión con la sala. Si se corta, vuelve a intentar sola y se presenta de nuevo con [hello]:
 * así un celular que perdió el Wi-Fi un segundo vuelve a su mismo lugar.
 */
export function connect<M>(hello: () => object, onMessage: (message: M) => void, onLine: (up: boolean) => void): Link {
  // En la prueba del proyector el juego corre solo, sin celulares: no hay sala a la que llamar.
  if (new URLSearchParams(location.search).has('prueba')) return { send() {}, close() {} };
  const host = (window as unknown as { CarreraHost?: Bridge }).CarreraHost;
  return host ? overBridge(host, hello, onMessage, onLine) : overSocket(hello, onMessage, onLine);
}

/** Lo que el launcher le presta a la pared: está en el mismo equipo que la sala y no necesita la red. */
interface Bridge {
  open(): void;
  send(text: string): void;
  /** Los mensajes pendientes como una lista JSON, o `null` si el canal se cerró. */
  poll(): string | null;
  /** Cierra el juego y vuelve al inicio del proyector. */
  exit?(): void;
}

function overBridge<M>(host: Bridge, hello: () => object, onMessage: (message: M) => void, onLine: (up: boolean) => void): Link {
  let up = false;
  const open = () => {
    host.open();
    host.send(JSON.stringify(hello()));
    up = true;
    onLine(true);
  };
  const timer = setInterval(() => {
    if (!up) return;
    const waiting = host.poll();
    if (waiting === null || waiting === undefined) {
      up = false;
      onLine(false);
      setTimeout(open, 500);
      return;
    }
    if (waiting === '[]') return;
    for (const message of JSON.parse(waiting) as M[]) onMessage(message);
  }, 16);
  // Diferido: quien llama recibe el enlace antes del primer onLine, como con el WebSocket.
  setTimeout(open, 0);
  return {
    send(message) {
      if (up) host.send(JSON.stringify(message));
    },
    close() {
      up = false;
      clearInterval(timer);
    },
  };
}

/** El código con que la sala cierra la conexión que otra reemplazó. */
const REPLACED = 4001;

/** Cada cuánto se mira si la conexión sigue viva. */
const LOOK_MS = 1000;

function overSocket<M>(hello: () => object, onMessage: (message: M) => void, onLine: (up: boolean) => void): Link {
  let socket: WebSocket | null = null;
  let closed = false;
  let wait = 300;
  let sent = 0;
  let heard = 0;
  let beat = 0;
  let looked = Date.now();
  const write = (ws: WebSocket, message: object) => {
    sent = Date.now();
    ws.send(JSON.stringify(message));
  };
  // Late acá y no en cada juego: el que se olvidaba perdía la conexión cada doce segundos con el celular quieto.
  const timer = setInterval(() => {
    const ws = socket;
    const now = Date.now();
    // Recién despierto (la pantalla estuvo apagada, o cargaba el 3D) lo que llegó todavía no se leyó.
    if (now - looked > 3 * LOOK_MS) heard = Math.max(heard, now - DEAD_MS + 2 * LOOK_MS);
    looked = now;
    if (ws?.readyState !== WebSocket.OPEN) return;
    const next = pulse(now, sent, heard);
    if (next === 'ping') write(ws, { t: 'ping', n: ++beat });
    else if (next === 'dead') {
      // Cerrar una conexión muerta puede tardar: se la suelta y se abre otra ya.
      drop(ws);
      ws.close();
    }
  }, LOOK_MS);
  /** Se perdió la conexión: avisa y vuelve a intentar, cada vez más espaciado. */
  const drop = (ws: WebSocket) => {
    if (socket !== ws) return;
    socket = null;
    onLine(false);
    setTimeout(open, wait);
    wait = Math.min(wait * 2, 3000);
  };
  /** La sala dijo que no: insistir solo daría la misma respuesta varias veces por segundo. */
  const giveUp = () => {
    closed = true;
    clearInterval(timer);
    socket?.close();
  };
  const open = () => {
    if (closed) return;
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/carrera/socket`);
    socket = ws;
    ws.onopen = () => {
      heard = Date.now();
      write(ws, hello());
      onLine(true);
    };
    ws.onmessage = (event) => {
      heard = Date.now();
      try {
        const message = JSON.parse(String(event.data)) as { t?: string };
        if (message.t === 'pong') return;
        // Recién acá se entró: abrir la conexión no quiere decir que la sala lo acepte.
        if (message.t === 'joined') wait = 300;
        if (message.t === 'error') giveUp();
        onMessage(message as M);
      } catch {
        // Un mensaje que no se entiende no tira la conexión.
      }
    };
    ws.onclose = (event) => {
      // El mismo volante se abrió en otro lado: volver a entrar solo sería pelearle el auto.
      if (socket === ws && event.code === REPLACED) {
        giveUp();
        onLine(false);
        return onMessage({ t: 'error', code: 'moved' } as M);
      }
      if (!closed) return drop(ws);
      if (socket === ws) onLine(false);
    };
  };
  open();
  return {
    send(message) {
      if (socket?.readyState === WebSocket.OPEN) write(socket, message);
    },
    close: giveUp,
  };
}
