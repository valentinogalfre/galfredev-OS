import logoUrl from '../../../app/src/main/assets/remote/logo.svg';
import { JUEGOS, fecha, type Fila, type Partida } from './registro';

/** La imagen del podio: 1080×1350, lista para mandar por WhatsApp o subir a una historia. */
export const ANCHO = 1080;
export const ALTO = 1350;

const CARBON = '#111111';
const CARBON2 = '#1b1b1a';
const HUESO = '#f1ede6';
const CINTA = '#e4a32b';
const TENUE = 'rgba(241, 237, 230, .6)';
const LINEA = 'rgba(241, 237, 230, .16)';
const TITULO = "'Archivo', sans-serif";
const TEXTO = "'Instrument Sans', system-ui, sans-serif";
const ROTULO = "'Geist Mono', monospace";
const M = 72;

type Ctx = CanvasRenderingContext2D;

/** Rótulo en mayúsculas con las letras separadas: el canvas viejo no sabe de `letter-spacing`. */
function rotulo(c: Ctx, texto: string, x: number, y: number, px: number, color: string, alinear: 'left' | 'right' | 'center' = 'left'): number {
  const t = texto.toUpperCase();
  const paso = px * 0.14;
  c.font = `500 ${px}px ${ROTULO}`;
  c.fillStyle = color;
  c.textAlign = 'left';
  let ancho = 0;
  for (let i = 0; i < t.length; i++) ancho += c.measureText(t[i]).width + paso;
  ancho -= paso;
  let cx = alinear === 'left' ? x : alinear === 'right' ? x - ancho : x - ancho / 2;
  for (let i = 0; i < t.length; i++) {
    c.fillText(t[i], cx, y);
    cx += c.measureText(t[i]).width + paso;
  }
  return ancho;
}

/** Achica la letra hasta que entre; si ni así, corta con puntos suspensivos. */
function ajustar(c: Ctx, texto: string, max: number, peso: number, px: number, familia: string, minimo: number): string {
  let t = texto;
  let size = px;
  c.font = `${peso} ${size}px ${familia}`;
  while (c.measureText(t).width > max && size > minimo) {
    size -= 2;
    c.font = `${peso} ${size}px ${familia}`;
  }
  while (c.measureText(t).width > max && t.length > 2) t = t.slice(0, -2).trim() + '…';
  return t;
}

function ficha(c: Ctx, x: number, y: number, r: number, color: string): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = 'rgba(241, 237, 230, .85)';
  c.stroke();
}

/** La cinta de la marca: una franja ámbar cruzando la esquina, con sus rayas. */
function cinta(c: Ctx): void {
  c.save();
  c.translate(ANCHO - 150, 150);
  c.rotate(Math.PI / 4);
  c.fillStyle = CINTA;
  c.fillRect(-400, -30, 800, 60);
  c.fillStyle = 'rgba(17, 17, 17, .22)';
  for (let x = -400; x < 400; x += 44) {
    c.beginPath();
    c.moveTo(x, 30); c.lineTo(x + 18, 30); c.lineTo(x + 48, -30); c.lineTo(x + 30, -30);
    c.closePath();
    c.fill();
  }
  c.restore();
}

export function titular(p: Partida): string {
  if (p.titulo) return p.titulo;
  if (p.coop) return p.gano ? 'Victoria' : 'Derrota';
  if (p.equipos) return p.equipos[0].tantos === p.equipos[1].tantos ? 'Empate' : `Ganó ${p.equipos[p.equipos[0].tantos > p.equipos[1].tantos ? 0 : 1].nombre}`;
  const primeros = p.filas.filter((f) => f.puesto === 1);
  if (primeros.length === 0) return 'Final';
  if (primeros.length > 2) return 'Empate';
  return (primeros.length === 2 ? 'Ganaron ' : 'Ganó ') + primeros.map((f) => f.nombre).join(' y ');
}

function podio(c: Ctx, filas: Fila[], top: number, base: number): void {
  // Segundo a la izquierda, primero al medio, tercero a la derecha, como en un podio de verdad.
  const orden = filas.length >= 3 ? [1, 0, 2] : filas.length === 2 ? [1, 0] : [0];
  const hueco = 24;
  const ancho = Math.min(300, (ANCHO - M * 2 - hueco * (orden.length - 1)) / orden.length);
  const total = ancho * orden.length + hueco * (orden.length - 1);
  const alto = [base - top - 150, (base - top - 150) * 0.74, (base - top - 150) * 0.54];
  orden.forEach((idx, col) => {
    const f = filas[idx];
    const x = (ANCHO - total) / 2 + col * (ancho + hueco);
    const h = alto[idx];
    const y = base - h;
    c.fillStyle = CARBON2;
    c.fillRect(x, y, ancho, h);
    c.strokeStyle = LINEA;
    c.lineWidth = 2;
    c.strokeRect(x + 1, y + 1, ancho - 2, h - 2);
    c.fillStyle = f.color;
    c.fillRect(x, y, ancho, 10);
    c.textAlign = 'center';
    c.fillStyle = idx === 0 ? CINTA : 'rgba(241, 237, 230, .22)';
    c.font = `800 ${idx === 0 ? 190 : 140}px ${TITULO}`;
    c.save();
    c.beginPath();
    c.rect(x, y, ancho, h);
    c.clip();
    c.fillText(String(f.puesto), x + ancho / 2, y + Math.min(idx === 0 ? 200 : 160, h - 16));
    c.restore();
    ficha(c, x + ancho / 2, y - 112, 18, f.color);
    c.fillStyle = HUESO;
    c.fillText(ajustar(c, f.nombre, ancho - 8, 800, idx === 0 ? 46 : 38, TITULO, 24), x + ancho / 2, y - 48);
    if (f.valor) {
      c.fillStyle = idx === 0 ? CINTA : TENUE;
      c.fillText(ajustar(c, f.valor, ancho - 8, 500, 26, ROTULO, 18), x + ancho / 2, y - 14);
    }
  });
}

function lista(c: Ctx, filas: Fila[], top: number, alto: number, columnas: number, numerar: boolean): void {
  const hueco = 16;
  const ancho = (ANCHO - M * 2 - hueco * (columnas - 1)) / columnas;
  filas.forEach((f, i) => {
    const x = M + (i % columnas) * (ancho + hueco);
    const y = top + Math.floor(i / columnas) * (alto + 12);
    c.fillStyle = CARBON2;
    c.fillRect(x, y, ancho, alto);
    c.fillStyle = f.color;
    c.fillRect(x, y, 8, alto);
    const medio = y + alto / 2;
    c.textAlign = 'left';
    c.fillStyle = TENUE;
    c.font = `500 ${Math.round(alto * 0.34)}px ${ROTULO}`;
    if (numerar) c.fillText(String(f.puesto), x + 28, medio + alto * 0.12);
    c.textAlign = 'right';
    c.fillStyle = CINTA;
    const valor = ajustar(c, f.valor, ancho * 0.42, 500, Math.round(alto * 0.34), ROTULO, 16);
    const anchoValor = c.measureText(valor).width;
    c.fillText(valor, x + ancho - 22, medio + alto * 0.12);
    c.textAlign = 'left';
    c.fillStyle = HUESO;
    c.fillText(ajustar(c, f.nombre, ancho - (numerar ? 100 : 60) - anchoValor, 800, Math.round(alto * 0.42), TITULO, 18), x + (numerar ? 70 : 30), medio + alto * 0.14);
  });
}

function datos(c: Ctx, pares: [string, string][], top: number): void {
  const n = Math.min(4, pares.length);
  if (n === 0) return;
  const hueco = 16;
  const ancho = (ANCHO - M * 2 - hueco * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const x = M + i * (ancho + hueco);
    c.strokeStyle = LINEA;
    c.lineWidth = 2;
    c.strokeRect(x + 1, top + 1, ancho - 2, 128);
    rotulo(c, pares[i][0].slice(0, Math.floor((ancho - 40) / 14)), x + 20, top + 40, 18, TENUE);
    c.textAlign = 'left';
    c.fillStyle = HUESO;
    c.fillText(ajustar(c, pares[i][1], ancho - 40, 800, 48, TITULO, 24), x + 20, top + 100);
  }
}

/** Dos equipos: el marcador grande arriba y cada plantel en su columna. */
function marcador(c: Ctx, p: Partida, top: number, base: number): void {
  const eq = p.equipos!;
  const hueco = 16;
  const ancho = (ANCHO - M * 2 - hueco) / 2;
  const gana = eq[0].tantos === eq[1].tantos ? -1 : eq[0].tantos > eq[1].tantos ? 0 : 1;
  for (let i = 0; i < 2; i++) {
    const x = M + i * (ancho + hueco);
    c.fillStyle = CARBON2;
    c.fillRect(x, top, ancho, 280);
    c.fillStyle = eq[i].color;
    c.fillRect(x, top, ancho, 12);
    rotulo(c, eq[i].nombre, x + ancho / 2, top + 64, 24, TENUE, 'center');
    c.textAlign = 'center';
    c.fillStyle = gana === i ? CINTA : HUESO;
    c.font = `800 176px ${TITULO}`;
    c.fillText(String(eq[i].tantos), x + ancho / 2, top + 232);
    const plantel = p.filas.filter((f) => f.equipo === i).slice(0, 6);
    const alto = Math.min(72, Math.floor((base - top - 300) / Math.max(1, plantel.length)) - 10);
    plantel.forEach((f, k) => {
      const y = top + 300 + k * (alto + 10);
      c.fillStyle = CARBON2;
      c.fillRect(x, y, ancho, alto);
      c.fillStyle = eq[i].color;
      c.fillRect(x, y, 8, alto);
      c.textAlign = 'right';
      c.fillStyle = CINTA;
      const valor = ajustar(c, f.valor, ancho * 0.4, 500, Math.round(alto * 0.34), ROTULO, 16);
      const anchoValor = c.measureText(valor).width;
      c.fillText(valor, x + ancho - 20, y + alto * 0.62);
      c.textAlign = 'left';
      c.fillStyle = HUESO;
      c.fillText(ajustar(c, f.nombre, ancho - 70 - anchoValor, 800, Math.round(alto * 0.42), TITULO, 18), x + 28, y + alto * 0.64);
    });
  }
}

/** Dibuja la tarjeta. Sincrónico: el logo y las letras ya tienen que estar cargados (ver [tarjeta]). */
export function dibujar(lienzo: HTMLCanvasElement, p: Partida, logo?: HTMLImageElement | null): void {
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const c = lienzo.getContext('2d')!;
  c.fillStyle = CARBON;
  c.fillRect(0, 0, ANCHO, ALTO);
  cinta(c);
  c.textBaseline = 'alphabetic';

  if (logo && logo.width > 0) c.drawImage(logo, M, M, (48 * logo.width) / logo.height, 48);
  else { c.fillStyle = HUESO; c.textAlign = 'left'; c.font = `800 48px ${TITULO}`; c.fillText('galfredev', M, M + 40); }

  rotulo(c, JUEGOS[p.juego], M, 218, 26, CINTA);
  c.textAlign = 'left';
  c.fillStyle = HUESO;
  c.fillText(ajustar(c, titular(p), ANCHO - M * 2 - 120, 800, 104, TITULO, 52), M, 322);
  c.fillStyle = TENUE;
  c.fillText(ajustar(c, p.detalle, ANCHO - M * 2, 500, 32, TEXTO, 22), M, 374);

  const filas = p.filas.slice().sort((a, b) => a.puesto - b.puesto);
  const pieDatos = p.datos.length > 0 ? 1090 : 1218;
  if (p.equipos) marcador(c, p, 430, pieDatos - 20);
  else if (p.coop) {
    // En cooperativo no hay escalones: el equipo entero, parejo.
    const columnas = filas.length > 4 ? 2 : 1;
    const renglones = Math.ceil(filas.length / columnas);
    const alto = Math.min(120, Math.floor((pieDatos - 440) / Math.max(1, renglones)) - 12);
    lista(c, filas, 440, alto, columnas, false);
  } else {
    const arriba = filas.slice(0, 3);
    const resto = filas.slice(3, 9);
    const renglones = Math.ceil(resto.length / 2);
    const base = pieDatos - 28 - (renglones > 0 ? renglones * 76 + 16 : 0);
    podio(c, arriba, 420, base);
    c.fillStyle = HUESO;
    c.fillRect(M, base, ANCHO - M * 2, 4);
    if (resto.length > 0) lista(c, resto, base + 28, 64, 2, true);
  }
  datos(c, p.datos, 1090);

  c.fillStyle = LINEA;
  c.fillRect(M, 1250, ANCHO - M * 2, 2);
  rotulo(c, fecha(p.cuando), M, 1296, 22, TENUE);
  rotulo(c, 'galfredev OS', ANCHO - M, 1296, 22, TENUE, 'right');
}

let logoListo: Promise<HTMLImageElement | null> | null = null;

function cargarLogo(): Promise<HTMLImageElement | null> {
  if (!logoListo) {
    logoListo = new Promise((ok) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => ok(null);
      img.src = logoUrl;
    });
  }
  return logoListo;
}

function cargarLetras(): Promise<unknown> {
  const fuentes = (document as Document & { fonts?: { load(f: string): Promise<unknown> } }).fonts;
  if (!fuentes || !fuentes.load) return Promise.resolve();
  const espera = Promise.all([fuentes.load(`800 40px ${TITULO}`), fuentes.load(`500 20px ${TEXTO}`), fuentes.load(`500 20px ${ROTULO}`)]);
  // Si una letra no llega, la imagen sale igual con la del sistema.
  return Promise.race([espera, new Promise((ok) => setTimeout(ok, 1500))]).catch(() => undefined);
}

/** La tarjeta ya dibujada, esperando antes al logo y a las letras de la marca. */
export function tarjeta(p: Partida, lienzo?: HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const destino = lienzo || document.createElement('canvas');
  return Promise.all([cargarLogo(), cargarLetras()]).then(([logo]) => {
    dibujar(destino, p, logo);
    return destino;
  });
}
