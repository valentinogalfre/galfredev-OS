import './pared.css';
import { qrSvg } from '../pared/qr';
import { enLetras, equipo, palabra, resumir, titular, type Toma } from './medida';

/**
 * La prueba del proyector: corre cinco juegos de verdad, sin que nadie los maneje, y mide qué tan fluidos andan en
 * este equipo. Cada uno se abre en un marco, igual que se abre para jugar, y se cuentan los cuadros que dibuja.
 */

interface Escena { juego: string; url: string; lista(w: Hilos): boolean }
/** Lo que cada juego deja a mano cuando se lo abre con `?demo`. */
type Hilos = Window & { premio: { j(): { fase: string } }; kermes: { night: unknown }; corte(): unknown; patas(): unknown; enjambre: unknown;
  WebGLRenderingContext: typeof WebGLRenderingContext; WebGL2RenderingContext?: typeof WebGL2RenderingContext };

const ESCENAS: Escena[] = [
  { juego: 'Gran Premio', url: 'index.html?demo&prueba&n=4&c=costanera&t=8', lista: (w) => w.premio.j().fase === 'corre' },
  { juego: 'Noche de Kermés', url: 'kermes.html?demo&prueba&n=8', lista: (w) => !!w.kermes.night },
  { juego: 'Corte de luz', url: 'corte.html?demo&prueba&n=5&piso=2', lista: (w) => !!w.corte() },
  { juego: 'Patas para arriba', url: 'patas.html?demo&prueba&n=6&pisos=1', lista: (w) => !!w.patas() },
  { juego: 'Enjambre', url: 'enjambre.html?demo&prueba&bot&n=4', lista: (w) => !!w.enjambre },
];
/** Lo que tarda en acomodarse cada juego, lo que se lo mira y qué parte del final cuenta: antes todavía está eligiendo la nitidez. */
const ACOMODA = 2000, MIRA = 9000, CUENTA = 5000, PACIENCIA = 30000;
const GUARDA = 'gd.prueba', EN_CURSO = 'gd.prueba.va';

interface Guardado { cuando: number; tomas: Toma[] }

const ui = document.getElementById('ui')!, marco = document.getElementById('marco')!;
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const lee = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const anota = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* sin almacenamiento, no se recuerda */ } };

let corriendo = false;

/** Qué placa de video dice tener el equipo. */
function placa(): string {
  const lienzo = document.createElement('canvas'), gl = lienzo.getContext('webgl');
  if (!gl) return '';
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const nombre = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return nombre;
}

const este = equipo(navigator.userAgent, placa(), `${Math.round(innerWidth * devicePixelRatio)}x${Math.round(innerHeight * devicePixelRatio)}`,
  navigator.hardwareConcurrency || 0, (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 0);

/** Suelta la memoria de video ya mismo: con 1 GB, esperar a que el navegador lo haga solo deja dos juegos cargados a la vez. */
function cerrar(f: HTMLIFrameElement): void {
  try {
    f.contentDocument!.querySelectorAll('canvas').forEach((c) => {
      const gl = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null;
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    });
  } catch { /* si el juego no llegó a abrir, no hay nada que soltar */ }
  f.src = 'about:blank';
  f.remove();
}

async function medir(e: Escena): Promise<Toma> {
  const f = document.createElement('iframe');
  f.setAttribute('allow', 'autoplay');
  f.src = e.url;
  marco.appendChild(f);
  const w = f.contentWindow as Hilos, desde = performance.now();
  const lista = () => { try { return e.lista(f.contentWindow as Hilos); } catch { return false; } };
  while (!lista()) {
    if (performance.now() - desde > PACIENCIA) { cerrar(f); return { juego: e.juego, fps: 0, piso: 0, js: 0, ancho: 0 }; }
    await espera(150);
  }
  // Un cuadro cuenta si el juego dibujó algo: en las esperas algunos saltean cuadros a propósito.
  let dibujo = false, codigo = 0;
  for (const clase of [w.WebGLRenderingContext, w.WebGL2RenderingContext]) {
    if (!clase) continue;
    const p = clase.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
    for (const n of ['clear', 'drawArrays', 'drawElements']) {
      const de = p[n];
      p[n] = function (this: unknown, ...a: unknown[]) { dibujo = true; return de.apply(this, a); };
    }
  }
  const pide = w.requestAnimationFrame.bind(w);
  w.requestAnimationFrame = (hacer) => pide((t) => { const a = performance.now(); hacer(t); codigo += performance.now() - a; });
  await espera(ACOMODA);
  const cuadros: number[] = [], js: number[] = [];
  await new Promise<void>((fin) => {
    const empezo = performance.now();
    let antes = 0;
    const mira = () => {
      const ahora = performance.now(), va = ahora - empezo;
      if (dibujo) {
        if (antes && va > MIRA - CUENTA) { cuadros.push(ahora - antes); js.push(codigo); }
        antes = ahora;
        dibujo = false; codigo = 0;
      }
      if (va < MIRA) requestAnimationFrame(mira); else fin();
    };
    requestAnimationFrame(mira);
  });
  let ancho = 0;
  f.contentDocument!.querySelectorAll('canvas').forEach((c) => { ancho = Math.max(ancho, c.width); });
  cerrar(f);
  return { juego: e.juego, ...resumir(cuadros, js), ancho };
}

async function probar(): Promise<void> {
  corriendo = true;
  const tomas: Toma[] = [];
  document.body.classList.add('corre');
  for (const [i, e] of ESCENAS.entries()) {
    anota(EN_CURSO, e.juego);
    ui.innerHTML = `<div class="tira"><b>${i + 1} de ${ESCENAS.length}</b><span>${e.juego}</span></div>`;
    tomas.push(await medir(e));
    await espera(400);
  }
  anota(EN_CURSO, null);
  document.body.classList.remove('corre');
  const g: Guardado = { cuando: Date.now(), tomas };
  anota(GUARDA, JSON.stringify(g));
  corriendo = false;
  resultado(g);
}

function ficha(): string {
  const partes = [este.modelo, este.android && `Android ${este.android}`, `WebView ${este.webview}`, este.pantalla.replace('x', ' × '), este.nucleos && `${este.nucleos} núcleos`, este.memoria && `${este.memoria} GB`, este.placa];
  return partes.filter(Boolean).map((p) => esc(String(p))).join(' · ');
}

function inicio(cortada: string | null): void {
  ui.innerHTML = `<div class="hoja"><h1>Prueba del proyector</h1>
    <p>Corre cinco juegos solos, doce segundos cada uno, y te dice qué tan fluidos andan en este equipo.</p>
    ${cortada ? `<p class="ojo">La última prueba se cortó en ${esc(cortada)}. Si no la cerraste vos, lo más probable es que a este equipo no le alcance la memoria para ese juego.</p>` : ''}
    <span class="boton">OK para empezar</span>
    <div class="ficha">${ficha()}</div></div>`;
}

function resultado(g: Guardado): void {
  const [titulo, bajada] = titular(g.tomas), d = new Date(g.cuando), dia = `${d.getDate()}/${d.getMonth() + 1}`;
  const puente = (window as unknown as { CarreraHost?: { qr?(t: string): string } }).CarreraHost;
  const codigo = puente && puente.qr ? qrSvg(puente.qr(enLetras(este, g.tomas, dia))) : '';
  ui.innerHTML = `<div class="hoja"><h1>${titulo}</h1><p>${esc(bajada)}</p>
    <div class="cuerpo"><table><tr><th></th><th>Cuadros por segundo</th><th>En lo peor</th><th></th></tr>
      ${g.tomas.map((t) => `<tr class="${t.fps < 28 ? 'flojo' : ''}"><td>${t.juego}</td><td><b>${t.fps || '–'}</b></td><td>${t.piso || '–'}</td><td>${palabra(t.fps)}</td></tr>`).join('')}</table>
      ${codigo ? `<div class="qr">${codigo}<span>Escaneá para llevarte los números</span></div>` : ''}</div>
    <span class="boton">OK para probar de nuevo</span>
    <div class="ficha">${dia} · ${ficha()}</div></div>`;
}

function tecla(k: string): boolean {
  if (k !== 'ok' || corriendo) return false;
  void probar();
  return true;
}
(window as unknown as { carreraKey: typeof tecla }).carreraKey = tecla;
window.addEventListener('keydown', (e) => { if (e.key === 'Enter' && tecla('ok')) e.preventDefault(); });

const cortada = lee(EN_CURSO);
anota(EN_CURSO, null);
let previo: Guardado | null = null;
try { previo = JSON.parse(lee(GUARDA) ?? 'null') as Guardado | null; } catch { /* lo guardado no sirve: se empieza de cero */ }
if (previo && !cortada) resultado(previo); else inicio(cortada);
