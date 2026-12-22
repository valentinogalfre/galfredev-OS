/** Las cuentas de la prueba del proyector, sin pantalla: de los cuadros medidos a una palabra que se entienda. */

export interface Toma {
  juego: string;
  /** Cuadros por segundo en promedio. 0 si el juego no abrió. */
  fps: number;
  /** Los cuadros por segundo en los peores momentos: uno de cada veinte cuadros tarda esto o más. */
  piso: number;
  /** Milisegundos de código por cuadro. Si es bajo y los cuadros no alcanzan, lo que falta es placa. */
  js: number;
  /** De cuántos puntos de ancho terminó dibujando: los juegos achican el dibujo solos para no trabarse. */
  ancho: number;
}

export interface Equipo { modelo: string; android: string; webview: string; placa: string; pantalla: string; nucleos: number; memoria: number }

const orden = (l: number[]) => l.slice().sort((a, b) => a - b);

/** [cuadros]: cuánto pasó entre un dibujo y el siguiente, en milisegundos. [js]: cuánto tardó el código de cada uno. */
export function resumir(cuadros: number[], js: number[]): Pick<Toma, 'fps' | 'piso' | 'js'> {
  if (!cuadros.length) return { fps: 0, piso: 0, js: 0 };
  const total = cuadros.reduce((n, c) => n + c, 0), lentos = orden(cuadros), codigo = orden(js);
  return {
    fps: Math.round((cuadros.length * 1000) / total),
    piso: Math.round(1000 / lentos[Math.min(lentos.length - 1, Math.floor(lentos.length * 0.95))]),
    js: codigo.length ? Math.round(codigo[codigo.length >> 1] * 10) / 10 : 0,
  };
}

/** Con 30 parejos se juega bien; el margen es porque un televisor de 30 mide 29 y pico. */
export function palabra(fps: number): 'Fluido' | 'Bien' | 'Justo' | 'No llega' | 'No abrió' {
  return fps >= 45 ? 'Fluido' : fps >= 28 ? 'Bien' : fps >= 18 ? 'Justo' : fps > 0 ? 'No llega' : 'No abrió';
}

export function titular(tomas: Toma[]): [string, string] {
  const peor = tomas.reduce((a, b) => (b.fps < a.fps ? b : a)), flojos = tomas.filter((t) => t.fps < 28);
  if (peor.fps >= 45) return ['Anda todo fluido', 'Este proyector puede con todos los juegos.'];
  if (!flojos.length) return ['Anda bien', `El que más le cuesta es ${peor.juego}, y se juega sin problema.`];
  if (flojos.length === tomas.length) return ['A este equipo le cuesta', 'Reinicialo y probá de nuevo: con otras apps abiertas queda menos memoria.'];
  const nombres = flojos.map((t) => t.juego);
  return [flojos.length === 1 ? 'Casi todo anda bien' : 'Algunos le cuestan', `Se van a trabar: ${nombres.join(', ').replace(/, ([^,]*)$/, ' y $1')}.`];
}

export function equipo(agente: string, placa: string, pantalla: string, nucleos: number, memoria: number): Equipo {
  const android = /Android ([\d.]+)(?:; ([^;)]+?))?(?: Build\/[^;)]*)?[;)]/.exec(agente), chrome = /Chrom(?:e|ium)\/(\d+)/.exec(agente);
  return { modelo: android?.[2] ?? 'Computadora', android: android?.[1] ?? '', webview: chrome?.[1] ?? '?', placa: placa || 'sin 3D', pantalla, nucleos, memoria };
}

/** El código QR del launcher llega hasta acá. */
const TOPE = 210;

/** Todo en letras, para llevárselo escaneando el código: se pega en un chat y se entiende. */
export function enLetras(e: Equipo, tomas: Toma[], dia: string): string {
  const bytes = (s: string) => encodeURIComponent(s).replace(/%../g, '.').length;
  // De cada juego alcanza con la primera palabra: el lugar es para los números.
  const filas = tomas.map((t) => `${t.juego.split(' ')[0]} ${t.fps ? `${t.fps}/${t.piso} js${t.js} ${t.ancho}` : 'no abre'}`);
  const texto = (placa: string) => [`Prueba ${dia}`, `${e.modelo.slice(0, 24)} A${e.android} WV${e.webview}`, `${placa} ${e.pantalla} ${e.nucleos}n ${e.memoria}G`, ...filas].join('\n');
  let placa = e.placa;
  while (placa && bytes(texto(placa)) > TOPE) placa = placa.slice(0, -1);
  return texto(placa);
}
