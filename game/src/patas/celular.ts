import './celular.css';
import { celular, grupo, opcion } from '../mando/cel';
import { caraUrl } from '../mando/cara';
import { color } from '../mando/persona';
import { vibrar } from '../mando/mando';
import { css } from '../lienzo/formas';
import { ESCOBAZO, VIDAS } from './sim';
import type { Aviso, EstadoPatas, MiEstado } from './protocolo';

const PULSOS: Record<Aviso['e'], number | number[]> = {
  tropieza: [50, 40, 90], cae: [180, 60, 320], afuera: [90, 60, 90, 60, 400], pop: 30, empanada: 12, mate: [20, 30, 20, 30, 80], casco: [25, 30, 25], llega: [60, 50, 60, 50, 220],
  broma: [16, 40, 16, 40, 16], sacudon: [40, 50, 40, 50, 40], elastica: [14, 20, 30, 20, 60], compas: 40, larga: [30, 40, 120], pego: [60, 70, 60, 70, 60],
};
const DIFICULTAD = ['Tranqui', 'Normal', 'A las corridas'];

/** Un solo botón, del tamaño de la pantalla. Quien quiera, en vez de tocar da vuelta el celular de verdad. */
celular<EstadoPatas>((cel) => {
  let yo: MiEstado = { v: VIDAS, d: 1, q: 0, p: 1, bu: 0, af: 0, ll: 0, tu: 0, ca: 0 };
  let raiz: HTMLElement, cabeza = false, lado = 0, susto = 0, cara = '', sinSensor = false;
  try { cabeza = localStorage.getItem('gd.cabeza') === '1'; } catch { /* sin almacenamiento */ }
  const q = (s: string) => raiz.querySelector(s) as HTMLElement;

  function pintar(): void {
    const e = cel.estado, mio = e?.gente.find((g) => g.id === cel.id), c = raiz.classList;
    if (mio) {
      raiz.style.setProperty('--c', css(color(mio.c)));
      const url = caraUrl(mio, yo.af || c.contains('pa-golpe') ? 'susto' : yo.ll ? 'feliz' : 'bien', 320);
      if (url !== cara) { cara = url; (q('.pa-yo') as HTMLImageElement).src = url; }
    }
    c.toggle('pa-techo', yo.d === -1);
    c.toggle('pa-burbuja', !!yo.bu);
    c.toggle('pa-afuera', !!yo.af);
    c.toggle('pa-turbo', !!yo.tu);
    c.toggle('pa-espera', e?.paso === 'mesa' || e?.paso === 'cuenta');
    q('.pa-vidas').innerHTML = Array.from({ length: VIDAS }, (_, i) => `<i class="${i < yo.v ? 'on' : ''}"></i>`).join('');
    q('.pa-puesto').textContent = yo.af ? '' : `${yo.p}.º`;
    q('.pa-dice').textContent = e?.paso === 'cuenta' ? 'Preparate' : e?.paso === 'mesa' ? 'Mirá la pared' : yo.af ? 'Golpeá el techo' : yo.ll ? '¡Llegaste!' : yo.bu ? 'Tocá para bajar de la burbuja' : cabeza ? 'Dalo vuelta' : 'Tocá';
  }

  function toca(): void {
    vibrar(14);
    cel.pide('toca');
    if (!raiz) return;
    raiz.classList.remove('pa-toque');
    void raiz.offsetWidth;
    raiz.classList.add('pa-toque');
  }

  // El celular de cabeza: solo importa que haya cambiado de lado, así da igual cómo cuente los ejes cada marca.
  setInterval(() => {
    if (!cabeza || !cel.gestos.vivo || cel.estado?.fase !== 'juego') return;
    const { gy } = cel.gestos, ahora = Math.abs(gy) < 4 ? lado : Math.sign(gy);
    if (ahora !== lado) { if (lado && cel.estado.paso === 'corre') toca(); lado = ahora; }
  }, 16);

  return {
    nombre: 'Patas para arriba',
    ayuda: 'Un solo botón: cada toque da vuelta la gravedad. Mirá la pared, no el celular.',
    acostado: false,
    gestos: () => cabeza,
    sala: (e, manda) => [
      '<button type="button" class="pa-prueba" data-act="toca"><b>Probá el botón</b><small>Da vuelta el cuarto de la pared</small></button>',
      grupo('Cómo te das vuelta', opcion('modo', 'toque', 'Tocando', !cabeza, 'Toda la pantalla es el botón') + opcion('modo', 'cabeza', 'De verdad', cabeza, sinSensor ? 'Este celular no deja usar el sensor' : 'Ponés el celular de cabeza')),
      manda ? grupo('Cuántos pisos', ([1, 3, 5] as const).map((n) => opcion('pisos', n, n === 1 ? '1 piso' : `${n} pisos`, e.pisos === n, `${['1', '4', '7'][(n - 1) / 2]} min`)).join('')) : '',
      manda ? grupo('Velocidad', DIFICULTAD.map((t, i) => opcion('dif', i, t, e.dif === i)).join('')) : '',
      manda ? grupo('Vecinos que corren solos', opcion('bots', 0, 'Ninguno', e.bots === 0) + opcion('bots', 4, 'Hasta ser 4', e.bots === 4) + opcion('bots', 6, 'Hasta ser 6', e.bots === 6)) : '',
    ].join(''),
    empezar: 'A correr',
    mando: `<div class="pa-mando"><div class="pa-losa"></div><div class="pa-losa pa-otra"></div>
      <div class="pa-tira"><div class="pa-vidas"></div><b class="pa-puesto"></b></div>
      <div class="pa-cuerpo"><img class="pa-yo" alt=""></div>
      <p class="pa-dice"></p><div class="pa-escoba"><i></i></div></div>`,
    montar(r) {
      raiz = r.querySelector('.pa-mando') as HTMLElement;
      raiz.addEventListener('pointerdown', (ev) => { ev.preventDefault(); toca(); });
      pintar();
    },
    lee: () => ({}),
    ver: () => pintar(),
    tuyo(d) {
      if (d.e) {
        const e = d.e as Aviso['e'];
        vibrar(PULSOS[e] ?? 14);
        if (e === 'tropieza' || e === 'cae' || e === 'sacudon') {
          raiz.classList.add('pa-golpe');
          clearTimeout(susto);
          susto = window.setTimeout(() => { raiz.classList.remove('pa-golpe'); pintar(); }, 450);
          pintar();
        } else if (e === 'pego' || e === 'afuera') {
          const b = q('.pa-escoba i');
          b.style.animation = 'none';
          void b.offsetWidth;
          b.style.animation = `pa-carga ${e === 'pego' ? ESCOBAZO : 1.2}s linear both`;
        }
        return;
      }
      yo = d as unknown as MiEstado;
      pintar();
    },
    accion(a, v) {
      if (a !== 'modo') return false;
      const quiere = v === 'cabeza';
      cabeza = quiere;
      lado = 0;
      if (quiere) void cel.gestos.pedir().then((anda) => { if (!anda) { cabeza = false; sinSensor = true; } guardar(); });
      guardar();
      return true;
    },
    fin(e) {
      const p = e.premios?.find((o) => o.id === cel.id), mio = e.gente.find((g) => g.id === cel.id), lugar = e.premios ? 1 + e.premios.filter((o) => p && o.puntos > p.puntos).length : 0;
      return p && mio ? `<div class="ce-puesto" style="--c:${css(color(mio.c))}"><img class="${lugar > 1 ? 'pa-colgado' : ''}" src="${caraUrl(mio, lugar === 1 ? 'feliz' : 'susto', 360)}" alt=""><h1>${lugar === 1 ? 'Ganaste' : `Quedaste ${lugar}.º`}</h1><p><b>${p.titulo}</b><br>${p.por} · ${p.puntos} puntos</p></div>` : '<h1>Terminó la carrera</h1>';
    },
  };
  function guardar(): void { try { localStorage.setItem('gd.cabeza', cabeza ? '1' : '0'); } catch { /* sin almacenamiento */ } cel.refrescar(); }
});
