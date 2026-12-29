import './celular.css';
import { celular, grupo, opcion } from '../mando/cel';
import { caraUrl } from '../mando/cara';
import { boton, palanca, vibrar, type Palanca } from '../mando/mando';
import { color } from '../mando/persona';
import { Volante } from '../mando/volante';
import { css } from '../lienzo/formas';
import { AUTOS } from './autos';
import { AFICHES } from './circuitos/afiches';
import { ORDEN, TRAZADOS } from './circuitos/trazados';
import type { Cuadro } from './cuadro';
import { AVISOS, type Aviso, type EstadoPremio } from './protocolo';
import { nivelDe, TRIBUNA } from './sim';
import { Ventana } from './ventana';

const PULSOS: Partial<Record<Aviso['e'], number | number[]>> = {
  empuje: [12, 20, 40], cosa: [70, 40, 90], barrera: [60, 40, 60], largada: [20, 30, 160], ahogado: [40, 60, 40, 60, 40], vuelta: [20, 40, 20], llega: [60, 50, 60, 50, 260], aviso: [30, 60, 30],
  aliento: [14, 30, 14, 30, 14], goma: [60, 30, 60], cuenta: 24, ya: [30, 20, 120],
};
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Tu parabrisas: el pulgar izquierdo dobla, el derecho hace todo lo demás. */
celular<EstadoPremio>((cel) => {
  const volante = new Volante(cel.gestos);
  let raiz: HTMLElement, ventana: Ventana, dedo: Palanca, aprieta = false, sensor = false, sinSensor = false, fotos: string[] = [], fotosDe = '', armando = 0, mira = -1, ultimo: Cuadro | null = null, hud = 0, cartel = 0, tirado = 0;
  try { sensor = localStorage.getItem('gd.volante') === '1'; } catch { /* sin almacenamiento */ }
  const q = (s: string) => raiz.querySelector(s) as HTMLElement;
  const pone = (s: string, html: string) => { const e = q(s); if (e.dataset.v !== html) { e.dataset.v = html; e.innerHTML = html; } };
  const conSensor = () => sensor && volante.vivo;
  const giro = () => (conSensor() ? volante.giro : -dedo.x);
  const mio = () => cel.estado?.gente.find((g) => g.id === cel.id);
  const nombre = (id: number) => esc(cel.estado?.corren?.find((c) => c[0] === id)?.[4] ?? '');

  /** El circuito y las fotos se arman en la sala, cuando nadie tocó nada por un rato: traba un instante. */
  function preparar(e: EstadoPremio): void {
    const cual = e.fase === 'sala' && e.copa ? ORDEN[0] : e.circuito, c = mio()?.c ?? 0, clave = `${cual} ${c}`;
    if (clave === fotosDe || ventana.ciega) return;
    clearTimeout(armando);
    armando = window.setTimeout(() => {
      void ventana.armar(cual).then((pudo) => {
        if (!pudo) return;
        fotosDe = clave;
        if (cel.estado?.fase === 'sala') { fotos = ventana.fotos(c); cel.refrescar(); }
        vestir();
      });
    }, e.fase === 'sala' ? 450 : 0);
  }
  function vestir(): void {
    const e = cel.estado;
    if (e?.corren) ventana.vestir(e.corren.map(([id, auto, c, f, , a]) => ({ id, auto, c, f, a })), cel.id);
  }

  function anuncio(titulo: string, sub = '', ms = 1700, clase = ''): void {
    const a = q('.vo-anuncio');
    a.className = `vo-anuncio on ${clase}`;
    a.innerHTML = `<b>${titulo}</b>${sub ? `<span>${sub}</span>` : ''}`;
    clearTimeout(cartel);
    cartel = window.setTimeout(() => a.classList.remove('on'), ms);
  }

  // ───────────── Cada cuadro ─────────────

  function tablero(c: Cuadro, e: EstadoPremio): void {
    const a = c.autos.find((o) => o.id === cel.id), corro = !!a && !a.llego, k = raiz.classList;
    k.toggle('vo-mira', !corro && c.fase === 'corre');
    k.toggle('vo-sensor', conSensor());
    k.toggle('vo-turbo', !!a?.turbo && corro);
    const n = c.t < 0 && c.fase === 'cuenta' ? Math.ceil(-c.t / 1000) : 0;
    pone('.vo-numero', n ? `<b>${n}</b>` : c.fase === 'corre' && c.t < 800 ? '<b>¡Ya!</b>' : '');
    if (a && corro) {
      const puesto = 1 + c.autos.filter((o) => o.id !== a.id && (o.llego || o.s > a.s)).length, vuelta = Math.min(e.vueltas, Math.max(1, Math.floor(a.s / ventana.largo) + 1)), nivel = nivelDe(a.carga), b = q('.vo-boton');
      pone('.vo-puesto', `<b>${puesto}<small>º</small></b><span>${vuelta === e.vueltas ? 'Última vuelta' : `Vuelta ${vuelta} de ${e.vueltas}`}</span>`);
      b.dataset.n = String(nivel);
      b.style.setProperty('--k', String(Math.round(Math.min(1, a.carga) * 100)));
      pone('.vo-boton p', c.fase === 'cuenta' || c.fase === 'grilla' ? '<b>Turbo</b>Apretá justo con el ¡ya!' : a.tocado && a.v < 12 ? '<b>Uh</b>' : a.turbo && !aprieta ? '<b>¡Turbo!</b>' : !aprieta ? '<b>Mantené</b>y doblá' : nivel === 0 ? '<b>Juntando</b>' : nivel === 3 ? '<b>¡Soltá!</b>' : '<b>Soltá</b>o juntá más');
    } else {
      const van = c.autos.filter((o) => !o.llego).sort((x, y) => y.s - x.s);
      if (!van.some((o) => o.id === mira)) mira = van[0]?.id ?? -1;
      pone('.vo-puesto', '');
      const llego = a?.llego, listo = performance.now() - tirado > TRIBUNA * 1000;
      pone('.vo-tribuna', `<h2>${llego ? `Llegaste ${1 + c.autos.filter((o) => o.llego && o.id !== cel.id && (llegadas.indexOf(o.id) + 1 || 99) < (llegadas.indexOf(cel.id) + 1 || 99)).length}.º` : 'Estás en la tribuna'}</h2>${van.length ? `<p>Metete en la carrera de otro:</p><ul>${van.slice(0, 5).sort((x, y) => x.id - y.id).map((o) => { const p = e.corren?.find((r) => r[0] === o.id); return `<li class="${o.id === mira ? 'on' : ''}" style="--c:${css(color(p?.[2] ?? 0))}"><button type="button" data-mira="${o.id}">${nombre(o.id)}</button><button type="button" data-mete="alienta" data-id="${o.id}" ${listo ? '' : 'disabled'}>Alentar</button><button type="button" data-mete="tira" data-id="${o.id}" ${listo ? '' : 'disabled'}>Tirarle una goma</button></li>`; }).join('')}</ul>` : '<p>Ya llegan todos.</p>'}`);
    }
  }
  /** En qué orden fueron llegando, según se vio. */
  let llegadas: number[] = [];

  function cuadro(ahora: number): void {
    requestAnimationFrame(cuadro);
    const e = cel.estado;
    if (e?.fase !== 'juego') return;
    const corro = ultimo?.autos.some((a) => a.id === cel.id && !a.llego), c = ventana.dibujar(ahora, corro ? cel.id : mira, corro ? giro() : null, corro || ultimo?.fase !== 'corre' ? 0 : 0.58);
    if (!c) return;
    for (const a of c.autos) if (a.llego && llegadas.indexOf(a.id) < 0) llegadas.push(a.id);
    if (c.t < 0) llegadas = [];
    ultimo = c;
    if (sensor) q('.vo-rueda').style.transform = `rotate(${-giro() * 60}deg)`;
    if (ahora - hud > 90) { hud = ahora; tablero(c, e); }
  }

  return {
    nombre: 'Gran Premio',
    ayuda: 'Con el pulgar izquierdo doblás. Con el derecho mantenés para derrapar y juntar, y soltás para el turbo. Un toque corto es la bocina.',
    acostado: true,
    gestos: () => sensor,
    sala: (e, manda) => {
      const a = e.autos[cel.id] ?? 0;
      return [
        `<section class="ce-grupo"><h3>Tu vehículo</h3><div class="vo-garaje">${AUTOS.map((x, i) => `<button type="button" class="${i === a ? 'on' : ''}" data-act="auto" data-v="${i}" aria-pressed="${i === a}">${fotos[i] ? `<img src="${fotos[i]}" alt="">` : '<i></i>'}<b>${x.nombre}</b><small>${x.don}</small></button>`).join('')}</div><p class="vo-dice">${AUTOS[a].dice}</p></section>`,
        grupo('Cómo doblás', opcion('volante', 'dedo', 'Con el pulgar', !sensor, 'Deslizás de lado a lado') + opcion('volante', 'sensor', 'Como un volante', sensor, sinSensor ? 'Este celular no deja usar el sensor' : 'Girás el celular')),
        manda ? grupo('Qué se corre', opcion('copa', 0, 'Una carrera', !e.copa, 'El circuito que elijas') + opcion('copa', 1, 'Gran Premio', e.copa, 'Los cuatro, por puntos')) : '',
        manda && !e.copa ? `<section class="ce-grupo"><h3>Dónde</h3><div class="vo-lugares">${ORDEN.map((c) => { const f = AFICHES[c]; return `<button type="button" class="${c === e.circuito ? 'on' : ''}" data-act="circuito" data-v="${c}" aria-pressed="${c === e.circuito}" style="--a:#${f.cielo[2][1]};--b:#${f.cielo[0][1]};--s:#${f.suelo[0]};--o:#${f.astro.color};--r:#${f.ruta.asfalto[0]}"><i></i><b>${TRAZADOS[c].nombre}</b></button>`; }).join('')}</div></section>` : '',
        manda ? grupo('Vueltas', ([2, 3, 5] as const).map((n) => opcion('vueltas', n, `${n} vueltas`, e.vueltas === n, `${['1', '2', '3'][[2, 3, 5].indexOf(n)]} min${e.copa ? ' cada una' : ''}`)).join('')) : '',
        manda ? grupo('Vecinos que corren solos', opcion('bots', 0, 'Ninguno', e.bots === 0) + opcion('bots', 4, 'Hasta ser 4', e.bots === 4) + opcion('bots', 7, 'Hasta ser 7', e.bots === 7)) : '',
      ].join('');
    },
    empezar: 'Largar',
    mando: `<div class="vo-mando"><canvas></canvas>
      <div class="gm-zona vo-dobla"></div><button type="button" class="vo-centro"><i class="vo-rueda"></i><span>Tocá para enderezar</span></button>
      <div class="vo-puesto"></div><div class="vo-numero"></div><div class="vo-anuncio"></div>
      <button type="button" class="vo-boton"><i></i><p></p></button>
      <div class="vo-tribuna"></div><div class="vo-tapa"></div></div>`,
    montar(r) {
      raiz = r.querySelector('.vo-mando') as HTMLElement;
      ventana = new Ventana(raiz.querySelector('canvas') as HTMLCanvasElement);
      dedo = palanca(q('.vo-dobla'), { alcance: 62, derecha: true, alMover: () => cel.ya() });
      boton(q('.vo-boton'), () => { aprieta = true; cel.ya(); }, () => { aprieta = false; cel.ya(); });
      q('.vo-centro').addEventListener('pointerdown', () => { volante.centrar(); vibrar(20); });
      q('.vo-tribuna').addEventListener('click', (ev) => {
        const b = (ev.target as Element).closest<HTMLElement>('button');
        if (!b) return;
        vibrar(12);
        if (b.dataset.mira) mira = Number(b.dataset.mira);
        else if (b.dataset.mete) { mira = Number(b.dataset.id); tirado = performance.now(); cel.pide(b.dataset.mete, { v: mira }); }
        hud = 0;
      });
      requestAnimationFrame(cuadro);
    },
    lee: () => ({ s: giro(), b: aprieta }),
    cuadro: (t) => ventana.llega(t),
    ver(e) {
      preparar(e);
      const espera = e.fase === 'juego' && (e.paso === 'mesa' || ventana.ciega);
      if (e.fase !== 'juego') { ventana.vaciar(); ultimo = null; llegadas = []; aprieta = false; }
      if (e.fase === 'juego') vestir();
      raiz.classList.toggle('vo-espera', espera);
      raiz.style.setProperty('--c', css(color(mio()?.c ?? 0)));
      const i = e.tabla?.findIndex((r) => r[0] === cel.id) ?? -1;
      pone('.vo-tapa', !espera ? '' : ventana.ciega && e.paso !== 'mesa' ? '<b>Mirá la pared</b><span>Este celular no puede dibujar la pista, pero maneja igual.</span>' : `<b>${i >= 0 ? `Vas ${i + 1}.º` : 'Así va'}</b><span>${i >= 0 ? `${e.tabla![i][1]} puntos, ${e.tabla![i][2]} en esta carrera` : ''}</span><span>Ahora viene ${TRAZADOS[ORDEN[Math.min(3, e.numero + 1)]].nombre}</span>${e.lider === cel.id ? '<button type="button" class="btn primary" data-act="sigue">Seguir</button>' : ''}`);
    },
    tuyo(d) {
      const { e, v = 0 } = d as unknown as Aviso;
      if (e === 'muro' || e === 'choque') { vibrar(Math.round(30 + v * 110)); ventana.detras.golpe(0.25 + v * 0.65); }
      else if (e === 'cae') { vibrar(Math.round(20 + v * 60)); ventana.detras.golpe(v * 0.6); }
      else if (e === 'listo') vibrar([0, 14, 22, 34][v]);
      else if (e === 'turbo') vibrar([20, 20, 40 + v * 50]);
      else vibrar(PULSOS[e] ?? 14);
      if (e === 'cosa') ventana.detras.golpe(0.6);
      if (e === 'largada') anuncio('¡Largada perfecta!', '', 1400, 'vo-bien');
      else if (e === 'ahogado') anuncio('Se te ahogó', 'Apretá justo cuando dice ¡ya!', 2000);
      else if (e === 'vuelta') anuncio(v === (cel.estado?.vueltas ?? 0) - 1 ? 'Última vuelta' : `Vuelta ${v + 1}`, '', 1400);
      else if (e === 'llega') { anuncio(v === 1 ? '¡Ganaste!' : `Llegaste ${v}.º`, '', 2600, 'vo-bien'); if (ultimo) ventana.festejo(ultimo.autos.find((a) => a.id === cel.id)?.s ?? 0); }
      else if (e === 'aliento') anuncio('¡Te alientan!', 'Vas con envión', 1300, 'vo-bien');
      else if (e === 'goma') anuncio('¡Cuidado, una goma!', '', 1300, 'vo-ojo');
      else if (e === 'aviso' && ultimo?.sorpresa) { const a = AVISOS[ultimo.sorpresa.que](ultimo.sorpresa.lado); anuncio(a[0], a[1], 2600, 'vo-ojo'); }
    },
    accion(a, v) {
      if (a !== 'volante') return false;
      sensor = v === 'sensor';
      const guarda = () => { try { localStorage.setItem('gd.volante', sensor ? '1' : '0'); } catch { /* sin almacenamiento */ } cel.refrescar(); };
      if (sensor) void cel.gestos.pedir().then((anda) => { if (!anda) { sensor = false; sinSensor = true; } guarda(); });
      guarda();
      return true;
    },
    fin(e) {
      const p = e.premios?.find((o) => o.id === cel.id), m = mio(), i = e.tabla?.findIndex((r) => r[0] === cel.id) ?? -1;
      const record = e.record?.ya ? `<p>Mejor vuelta de ${TRAZADOS[e.circuito].nombre}: ${esc(e.record.n)}</p>` : '';
      return p && m && i >= 0 ? `<div class="ce-puesto" style="--c:${css(color(m.c))}"><img src="${caraUrl(m, i === 0 ? 'feliz' : i < 3 ? 'bien' : 'susto', 360)}" alt=""><h1>${i === 0 ? 'Ganaste' : `Quedaste ${i + 1}.º`}</h1><p><b>${p.titulo}</b><br>${p.por}${e.copa ? ` · ${e.tabla![i][1]} puntos` : ''}</p>${record}</div>` : `<div class="ce-puesto"><h1>Terminó la carrera</h1>${record}</div>`;
    },
  };
});
