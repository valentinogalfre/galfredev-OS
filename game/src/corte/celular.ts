import './celular.css';
import { celular, grupo, opcion } from '../mando/cel';
import { boton, palanca, punto, vibrar } from '../mando/mando';
import { ALTO, ANCHO, PISOS, T, X0, Y0, leerPiso } from './pisos';
import type { EstadoCorte, Mapa, MiEstado } from './protocolo';
import type { Cosa } from './sim';

const NOMBRE: Record<Cosa, string> = { pila: 'Pila', bengala: 'Bengala', reflector: 'Reflector', te: 'Té' };
const DIBUJO: Record<Cosa, string> = {
  pila: '<rect x="12" y="8" width="16" height="26" rx="3"/><rect x="16" y="4" width="8" height="5" rx="1"/><path class="n" d="M21 12l-6 10h4l-1 8 7-11h-4z"/>',
  bengala: '<g transform="rotate(30 20 20)"><rect x="15" y="13" width="10" height="24" rx="3"/><circle cx="20" cy="8" r="6"/></g>',
  reflector: '<rect x="6" y="5" width="28" height="19" rx="4"/><path d="M18 24l-8 12M22 24l8 12" stroke="currentColor" stroke-width="4"/><rect class="n" x="11" y="9" width="18" height="11" rx="2"/>',
  te: '<path d="M8 14h20v12a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7z"/><path d="M28 17h3a4 4 0 0 1 0 9h-3" fill="none" stroke="currentColor" stroke-width="3"/><path d="M14 10V4M21 10V4" stroke="currentColor" stroke-width="3"/>',
};
const vidasSvg = (n: number) => [0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');

/** El celular es la linterna: la pantalla alumbra de verdad, y se va apagando con la pila. */
celular<EstadoCorte>((cel) => {
  let yo: MiEstado = { b: 20, v: 3, c: '', f: 0, cal: 0, cu: 0, on: 1, po: 0, ca: 0, vu: 0, fl: 0, so: 0, af: 0 }, mapa: Mapa | null = null;
  let flash = false, usa = false, raiz: HTMLElement, tibio = 0, susto = 0;
  let mueve = { x: 0, y: 0 }, apunta = { x: 0, y: 0 };
  const q = <T extends Element = HTMLElement>(s: string) => raiz.querySelector(s) as T;

  function pintar(): void {
    const c = raiz.classList;
    c.toggle('co-apagada', !yo.on || yo.b <= 0);
    c.toggle('co-suelo', !!yo.ca);
    c.toggle('co-soy', !!yo.so);
    c.toggle('co-cuerda', !!yo.cu && !yo.so);
    raiz.style.setProperty('--luz', String(yo.on && !yo.ca ? 0.25 + (yo.b / 20) * 0.75 : 0));
    raiz.style.setProperty('--pila', String(yo.b / 20));
    q('.co-vidas').innerHTML = vidasSvg(yo.v);
    q('.co-lleva').textContent = yo.f ? 'Llevás un fusible: al tablero' : yo.po ? 'Polillas: apagá la linterna' : yo.on && yo.b > 0 && yo.b < 5 ? 'Poca pila: al generador' : '';
    const u = q('.co-usa');
    u.classList.toggle('co-hay', !!yo.c);
    u.innerHTML = yo.c ? `<svg viewBox="0 0 40 40">${DIBUJO[yo.c]}</svg><b>${NOMBRE[yo.c]}</b>` : '<b>Sin nada</b>';
    const b = q('.co-flash');
    b.classList.toggle('co-espera', yo.fl > 0);
    b.innerHTML = yo.so ? `<b>${yo.fl > 0 ? yo.fl : 'Embestir'}</b>` : `<b>${yo.fl > 0 ? yo.fl : 'Flash'}</b>`;
    q('.co-vuelve i').style.transform = `scaleX(${yo.vu / 10})`;
    if (yo.so) dibujarMapa();
  }

  // ───────────────────────── El mapa de quien hace de sombra ─────────────────────────

  const fondos: HTMLCanvasElement[] = [];
  function fondo(k: number): HTMLCanvasElement {
    if (fondos[k]) return fondos[k];
    const l = document.createElement('canvas'), plano = leerPiso(PISOS[k]), c = l.getContext('2d') as CanvasRenderingContext2D, t = 24;
    l.width = ANCHO * t;
    l.height = ALTO * t;
    for (let i = 0; i < ANCHO * ALTO; i++) {
      c.fillStyle = plano.muro[i] ? '#6f3bb0' : plano.solido[i] ? '#3d2a63' : '#1c1130';
      c.fillRect((i % ANCHO) * t, Math.floor(i / ANCHO) * t, t, t);
    }
    return (fondos[k] = l);
  }
  function dibujarMapa(): void {
    if (!mapa) return;
    const l = q<HTMLCanvasElement>('.co-mapa'), c = l.getContext('2d') as CanvasRenderingContext2D, k = l.width / (ANCHO * T);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(fondo(mapa.k), 0, 0, l.width, l.height);
    c.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
    for (const [x, y] of mapa.q) { c.fillStyle = '#ffd23f'; c.fillRect(x - 9, y - 16, 18, 32); }
    for (const [x, y, a, caido] of mapa.m) {
      c.fillStyle = 'rgba(255,241,207,.28)';
      if (!caido) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, 200, a / 10 - 0.36, a / 10 + 0.36); c.fill(); }
      c.fillStyle = caido ? '#8d8a99' : '#ffffff';
      c.beginPath();
      c.arc(x, y, 19, 0, 7);
      c.fill();
    }
    c.fillStyle = '#ff3b3b';
    c.globalAlpha = yo.af > 0 ? 0.35 : 1;
    c.beginPath();
    c.arc(mapa.yo[0], mapa.yo[1], 24, 0, 7);
    c.fill();
    c.globalAlpha = 1;
  }

  // ───────────────────────── El mando ─────────────────────────

  return {
    nombre: 'Corte de luz',
    ayuda: 'Tu celular es la linterna. El pulgar izquierdo camina y el derecho apunta.',
    acostado: true,
    sala: (e, manda) => (!manda ? `<p class="ce-nota">${e.modo === 'juntos' ? 'Todos juntos contra la oscuridad' : 'Uno hace de sombra, por turnos'}. ${['Tranqui', 'Normal', 'De terror'][e.dif]}.</p>` : [
      grupo('Cómo jugamos', opcion('modo', 'juntos', 'Todos juntos', e.modo === 'juntos', 'Cinco pisos y un jefe') + opcion('modo', 'sombra', 'Uno es la sombra', e.modo === 'sombra', 'Por turnos, contra los demás')),
      grupo('Miedo', ['Tranqui', 'Normal', 'De terror'].map((t, i) => opcion('dif', i, t, e.dif === i)).join('')),
      grupo('Vecinos que ayudan solos', opcion('bots', 0, 'Ninguno', e.bots === 0) + opcion('bots', 3, 'Hasta ser 3', e.bots === 3) + opcion('bots', 6, 'Hasta ser 6', e.bots === 6)),
      e.modo === 'juntos' ? grupo('Empezar en', PISOS.map((p, i) => opcion('desde', i, p.nombre, e.desde === i)).join('')) : '',
      grupo('La pieza', opcion('luna', 1, 'Luz de luna', e.luna, 'Si no queda bien a oscuras')),
    ].join('')),
    empezar: 'Cortar la luz',
    mando: `<div class="co-mando">
      <div class="co-zona co-camina"><span>Caminar</span></div>
      <div class="co-zona co-apunta"><span>Apuntar</span></div>
      <canvas class="co-mapa" width="${ANCHO * 24}" height="${ALTO * 24}"></canvas>
      <div class="co-tira"><div class="co-vidas"></div><div class="co-pila"><i></i></div></div>
      <p class="co-lleva"></p>
      <button type="button" class="co-usa"></button><button type="button" class="co-flash"></button>
      <div class="co-piola"><p>Tirá de la cuerda</p><div class="co-hilo"><i></i></div></div>
      <div class="co-caido"><h2>Te desmayaste</h2><p>Quedate quieto: tus vecinos te están despertando con la luz.</p><div class="co-vuelve"><i></i></div></div>
      <p class="co-ayuda">Tocá del lado derecho para apagar y prender</p></div>`,
    montar(r) {
      raiz = r.querySelector('.co-mando') as HTMLElement;
      mueve = palanca(q('.co-camina'));
      apunta = palanca(q('.co-apunta'), {
        // Un toque corto, sin arrastrar, apaga y prende.
        alSoltar: (ms, movio) => { if (ms < 260 && !movio && !yo.so && !yo.ca) { cel.pide('luz'); yo.on = yo.on ? 0 : 1; vibrar(18); pintar(); } },
      });
      boton(q('.co-flash'), () => { flash = true; if (yo.fl <= 0 && !yo.so && yo.b > 0) { raiz.classList.remove('co-foto'); void raiz.offsetWidth; raiz.classList.add('co-foto'); } }, () => { flash = false; }, 30);
      boton(q('.co-usa'), () => { usa = true; }, () => { usa = false; }, 20);
      // La cuerda del generador: agarrarla y tirar para abajo.
      const hilo = q('.co-hilo'), perilla = q('.co-hilo i');
      let dedo = -1, y0 = 0, t0 = 0, dy = 0;
      hilo.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); dedo = e.pointerId; try { hilo.setPointerCapture(dedo); } catch { /* ya se levantó */ } y0 = punto(e).y; t0 = performance.now(); dy = 0; });
      hilo.addEventListener('pointermove', (e) => {
        if (e.pointerId !== dedo) return;
        const antes = Math.floor(dy / 26);
        dy = Math.max(0, Math.min(170, punto(e).y - y0));
        if (Math.floor(dy / 26) > antes) vibrar(9);
        perilla.style.transform = `translateY(${dy}px)`;
      });
      for (const tipo of ['pointerup', 'pointercancel'] as const) hilo.addEventListener(tipo, (e) => {
        if (e.pointerId !== dedo) return;
        dedo = -1;
        perilla.style.transform = '';
        if (dy > 60) { cel.pide('cuerda', { f: Math.min(1, dy / Math.max(60, performance.now() - t0)) }); vibrar(55); }
      });
      // El corazón se acelera cerca de un fusible: se encuentra con la mano, no con los ojos.
      setInterval(() => {
        if (cel.estado?.fase !== 'juego' || !yo.cal || yo.so || yo.ca) return;
        if (++tibio % [0, 8, 4, 2][yo.cal] === 0) vibrar([0, 12, 18, 26][yo.cal]);
      }, 170);
      pintar();
    },
    lee() {
      const apuntando = Math.hypot(apunta.x, apunta.y) > 0.12;
      return { s: mueve.x, y: mueve.y, x: apuntando ? Math.atan2(apunta.y, apunta.x) / Math.PI : 0, m: apuntando, b: flash, n: usa };
    },
    ver(e) {
      raiz.classList.toggle('co-luces', e.paso === 'luces');
      raiz.classList.toggle('co-viaja', e.paso === 'viaje');
    },
    tuyo(d) {
      if (d.e) {
        const e = d.e as string;
        if (e === 'susto' || e === 'cae') {
          vibrar(e === 'cae' ? [200, 60, 420] : [60, 40, 160]);
          raiz.classList.add('co-susto');
          clearTimeout(susto);
          susto = window.setTimeout(() => raiz.classList.remove('co-susto'), 420);
        } else vibrar(({ agarra: [30, 40, 30], pone: [40, 30, 40, 30, 90], vuelve: [30, 60, 60], cosa: 24, sinpila: [90, 60, 90], mimo: Array.from({ length: 24 }, (_, i) => (i % 2 ? 22 : 16)), polilla: [12, 20, 12, 20, 12], luces: [60, 50, 60, 50, 200] } as Record<string, number | number[]>)[e] ?? 14);
        return;
      }
      yo = { ...yo, ...(d as Partial<MiEstado>) };
      if (d.mapa) mapa = d.mapa as Mapa;
      pintar();
    },
    fin(e) {
      const p = e.premios?.find((o) => o.id === cel.id);
      return `<h1>${e.modo === 'sombra' ? 'Amaneció' : e.gano ? 'Volvió la luz' : 'Se apagó todo'}</h1>${p ? `<p class="co-premio"><b>${p.titulo}</b>${p.por}</p>` : ''}`;
    },
  };
});
