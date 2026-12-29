import './pared.css';
import { Sala, carasHtml, consulta, esc, lamina } from '../pared/sala';
import { BOT, BOTS } from '../pared/bots';
import { andar, fitArcade } from '../lienzo/bucle';
import { abrirPlaca, Lienzo } from '../lienzo/lienzo';
import { Letras } from '../lienzo/atlas';
import { css } from '../lienzo/formas';
import { caraUrl } from '../mando/cara';
import { color, libre, type Persona } from '../mando/persona';
import { anotar, soltar } from '../historial/compartir';
import { hex, tiempo, type Partida } from '../historial/registro';
import { cuantos } from '../pared/premios';
import { pensar } from './bots';
import { H, MEDIO, PISO, TECHO, W } from './cuartos';
import { CONFETI, Escena } from './dibujo';
import { repartir } from './premios';
import { Patas, type Suceso } from './sim';
import { Sonido } from './sonido';
import type { Aviso, EstadoPatas, MiEstado } from './protocolo';

/** La pared de Patas para arriba: junta la carrera con lo que se ve, lo que suena y lo que sienten los celulares. */
const canvas = document.getElementById('patas') as HTMLCanvasElement;
const gl = abrirPlaca(canvas);
const alCostado = lamina('pa-sala'), grande = lamina('pa-grande'), mesa = lamina('pa-mesa'), cierre = lamina('pa-fin');
if (!gl) alCostado('<div class="pa-der"><h1>Patas para arriba</h1><p>Este equipo no puede dibujar el juego: le falta WebGL. Actualizá Android System WebView y probá de nuevo.</p></div>');
else arrancar(gl);

const DIFICULTAD = ['Tranqui', 'Normal', 'A las corridas'];

function arrancar(gl: WebGLRenderingContext): void {
  const lz = new Lienzo(gl, W, H), sonido = new Sonido();
  let escena: Escena | null = null;
  const ajuste = { pisos: 3 as 1 | 3 | 5, dif: 1 as 0 | 1 | 2, bots: 4 as 0 | 4 | 6 };
  let fase: EstadoPatas['fase'] = 'sala', j = juguete(), fin: Pick<EstadoPatas, 'premios' | 'carta'> = {}, orden: number[] = [];
  let latido = 0, numero = '', hasta = 0, fiesta = 0, juego = 0;
  const bots = new Map<number, Persona>(), dichos = new Map<number, string>();

  const sala: Sala<EstadoPatas> = new Sala<EstadoPatas>({
    estado: (): EstadoPatas => ({ fase, lider: sala.asientos.lider, gente: sala.gente(), ...ajuste, piso: j.piso, paso: j.fase, ...fin }),
    pide(a, d) {
      const manda = sala.asientos.manda(a.id), v = Number(d.v);
      if (d.a === 'toca') { if (fase !== 'fin') { sonido.mesa.wake(); j.tocar(a.id); } } else if (!manda) return;
      else if (d.a === 'empezar' || d.a === 'otra') empezar();
      else if (d.a === 'sala') volver();
      else if (fase !== 'sala') return;
      else if (d.a === 'pisos' && (v === 1 || v === 3 || v === 5)) ajuste.pisos = v;
      else if (d.a === 'dif' && v >= 0 && v <= 2) ajuste.dif = v as 0 | 1 | 2;
      else if (d.a === 'bots' && (v === 0 || v === 4 || v === 6)) ajuste.bots = v;
    },
    gente(idos) {
      if (fase === 'fin') return;
      for (const id of idos) j.sacar(id);
      for (const a of sala.asientos.presentes()) if (!j.de(a.id)) j.sumar(a.id, false);
      // A quien se le corta el wifi lo maneja un bot hasta que vuelva: su lugar no se pierde.
      for (const c of j.corredores) if (c.id < BOT) c.bot = !sala.asientos.todos.get(c.id)?.on;
      completar();
    },
    tecla(k) {
      if (k === 'ok') { if (fase !== 'juego') empezar(); return true; }
      if (k === 'back') { if (fase === 'sala') sala.salir(); else volver(); return true; }
      return false;
    },
  });

  const quien = (id: number): Persona => sala.asientos.todos.get(id) ?? bots.get(id) ?? BOTS[0];

  /** El cuarto de la sala: se puede revolver mientras entra la gente. */
  function juguete(): Patas { return new Patas({ pisos: 1, dificultad: 1, semilla: Math.floor(Math.random() * 1e6) + 1, sala: true }, []); }

  /** Los que faltan los ponen los vecinos de siempre; si llega gente, se van. En la sala solo están si no hay nadie. */
  function completar(): void {
    const personas = sala.asientos.presentes().length;
    const n = fase === 'sala' ? (personas ? 0 : 3) : Math.max(0, Math.max(ajuste.bots, personas ? 0 : 1) - personas);
    for (const c of j.corredores.filter((o) => o.id >= BOT)) if (c.id - BOT >= n) { j.sacar(c.id); bots.delete(c.id); }
    for (let i = 0; i < n; i++) if (!j.de(BOT + i)) { alojar(i); j.sumar(BOT + i, true); }
  }
  function alojar(i: number): void {
    const b = BOTS[i % BOTS.length], usados = sala.asientos.presentes().map((a) => a.c).concat(Array.from(bots.values()).map((o) => o.c));
    bots.set(BOT + i, { ...b, c: libre(b.c, usados) });
  }

  function empezar(): void {
    soltar();
    bots.clear();
    dichos.clear();
    fin = {};
    fase = 'juego';
    juego = 0;
    j = new Patas({ pisos: ajuste.pisos, dificultad: ajuste.dif, semilla: Math.floor(Math.random() * 1e6) + 1 }, sala.asientos.presentes().map((a) => ({ id: a.id, bot: false })));
    completar();
    if (escena) { escena.motas.length = 0; escena.gritos.length = 0; }
    sonido.mesa.wake();
  }

  function volver(): void {
    soltar();
    bots.clear();
    fase = 'sala';
    fin = {};
    numero = '';
    j = juguete();
    for (const a of sala.asientos.presentes()) j.sumar(a.id, false);
    completar();
  }

  function terminar(): void {
    fase = 'fin';
    numero = '';
    const tabla = j.tabla(), premios = repartir(tabla), suma = (k: keyof (typeof tabla)[number]['cuenta']) => tabla.reduce((n, c) => n + c.cuenta[k], 0);
    orden = tabla.map((c) => c.id);
    const carta: Partida = {
      cuando: Date.now(), juego: 'patas', coop: false, detalle: `${cuantos(j.reglas.pisos, 'piso', 'pisos')}, ${DIFICULTAD[j.reglas.dificultad].toLowerCase()}`,
      filas: tabla.map((c) => ({ nombre: quien(c.id).n, color: hex(color(quien(c.id).c)), puesto: 1 + tabla.filter((o) => o.puntos > c.puntos).length, valor: `${c.puntos} puntos`, bot: c.id >= BOT || undefined })),
      datos: [['Pisos', String(j.reglas.pisos)], ['Tiempo', tiempo(juego)], ['Vueltas', String(suma('vueltas'))], ['Empanadas', String(suma('empanadas'))]],
    };
    fin = { premios: premios.map((p) => ({ ...p, puntos: j.de(p.id)!.puntos })), carta };
    anotar(carta, 16);
    sonido.suena('fanfarria', 1, 1, 9);
    fiesta = 0;
  }

  // ───────────────────────── Lo que pasó en este paso ─────────────────────────

  const avisar = (id: number, e: Aviso['e']) => { if (id < BOT) sala.decir(id, { e }); };
  const todos = (e: Aviso['e']) => { for (const c of j.corredores) avisar(c.id, e); };
  const poner = (texto: string, clase: string, ms: number) => { numero = `<b class="${clase}">${texto}</b>`; hasta = performance.now() + ms; };

  function suceso(s: Suceso, e: Escena): void {
    sonido.suceso(s, performance.now(), 'id' in s && s.id < BOT);
    switch (s.t) {
      case 'vuelta': e.volar('polvo', 5, s.x, s.y - s.dir * 20, 0xffffff, 90, 0.45, 0.8); break;
      case 'tropieza': e.volar('estrella', 5, s.x, s.y, 0xffd23f, 240, 0.7, 0.9, 500); e.temblor = Math.max(e.temblor, 0.3); avisar(s.id, 'tropieza'); break;
      case 'cae': e.volar('polvo', 14, s.x, s.y, 0xffffff, 260, 0.7, 1.4); e.gritar(s.dir === 1 ? '¡Al de abajo!' : '¡Al de arriba!', Math.max(s.x, j.camara + 140), s.dir === 1 ? PISO - 70 : TECHO + 70, '#ffffff', 1.1); e.temblor = 0.7; avisar(s.id, 'cae'); break;
      case 'afuera': avisar(s.id, 'afuera'); e.gritar(`${quien(s.id).n} es el vecino de arriba`, j.camara + W / 2, TECHO + 60, '#ffd23f', 2.2); break;
      case 'broma': avisar(s.id, 'broma'); e.gritar(['¡Tomá!', '¡Perdón, vecino!', '¡Era joda!', '¡Ups!'][Math.floor(Math.random() * 4)], s.x, s.y - 90, css(color(quien(s.id).c)), 0.9); break;
      case 'pop': e.volar('gota', 12, s.x, s.y, 0xffffff, 260, 0.4, 1, 500); avisar(s.id, 'pop'); break;
      case 'empanada': e.volar('chispa', 5, s.x, s.y, 0xffd23f, 150, 0.4, 0.8); avisar(s.id, 'empanada'); break;
      case 'mate': e.volar('chispa', 20, s.x, s.y, [0x3bceac, 0xffffff], 330, 0.7, 1.2); e.gritar('¡Mate!', s.x, s.y - 60, '#7dffc8', 0.9); avisar(s.id, 'mate'); break;
      case 'casco': e.volar('chispa', 12, s.x, s.y, 0xffd23f, 240, 0.6, 1); avisar(s.id, 'casco'); break;
      case 'salto': e.volar('polvo', 5, s.x, s.y + s.dir * 24, 0xffffff, 120, 0.4, 0.8); break;
      case 'elastica': e.volar('aro', 2, s.x, s.y, 0xffffff, 30, 0.5, 1.3); avisar(s.id, 'elastica'); break;
      case 'llega':
        e.volar('papel', 26, s.x, s.y - 40, CONFETI, 420, 1.8, 1.1, 420, -Math.PI / 2, 2.2);
        e.gritar(s.puesto === 1 ? '¡Primero!' : `${s.puesto}.º`, s.x, s.y - 110, '#ffffff', 1.4);
        avisar(s.id, 'llega');
        break;
      case 'escobazo': e.temblor = 1; e.volar('aro', 1, s.x, s.y, 0xffffff, 10, 0.5, 2.2); e.volar('polvo', 14, s.x, s.y, 0xffffff, 340, 0.6, 1.2); e.gritar('¡PUM PUM PUM!', s.x, MEDIO, css(color(quien(s.id).c)), 1); avisar(s.id, 'pego'); for (const c of j.corredores) if (c.id !== s.id && !c.afuera) avisar(c.id, 'sacudon'); break;
      case 'golpe': if (s.fuerza > 520) { e.temblor = Math.max(e.temblor, 0.22); e.volar('polvo', 3, s.x, s.y, 0xffffff, 110, 0.4, 0.8); } break;
      case 'compas': e.compas(); for (const c of j.corredores) if (!c.afuera && j.en(c.x).tipo === 'boliche') avisar(c.id, 'compas'); break;
      case 'cuenta': poner(String(s.n), s.n % 2 ? '' : 'pa-vuelta', 900); break;
      case 'larga': poner('¡A correr!', 'pa-ya', 800); todos('larga'); break;
      case 'mesa': numero = ''; break;
      case 'fin': todos('larga'); terminar(); break;
      default: break;
    }
  }

  /** Lo que siente cada celular: solo se manda si cambió. */
  function contar(): void {
    const puestos = j.corredores.slice().sort((a, b) => (a.llego || 99) - (b.llego || 99) || b.avance - a.avance);
    for (const c of j.corredores) {
      if (c.bot || !sala.asientos.todos.get(c.id)?.on) continue;
      const si = (v: boolean) => (v ? 1 : 0);
      const d: MiEstado = { v: c.vidas, d: c.dir, q: j.fase === 'sala' ? 0 : j.en(c.x).i, p: puestos.indexOf(c) + 1, bu: si(c.burbuja > 0), af: si(c.afuera), ll: si(!!c.llego), tu: si(c.turbo > 0), ca: si(c.casco) };
      const texto = JSON.stringify(d);
      if (dichos.get(c.id) === texto) continue;
      dichos.set(c.id, texto);
      sala.decir(c.id, d);
    }
  }

  // ───────────────────────── Los carteles ─────────────────────────

  function carteles(ahora: number): void {
    alCostado(fase !== 'sala' ? null : `<div class="pa-der">
      ${sala.qr ? `<div class="pa-entra"><div class="gp-qr">${sala.qr}</div><p>Escaneá con la cámara.<br>Tu celular es un solo botón.</p></div>` : ''}
      ${sala.asientos.todos.size ? carasHtml(sala.gente(), sala.asientos.lider) : '<p class="pa-nadie">Entran hasta ocho vecinos.</p>'}
      <p class="pa-regla">Cada toque da vuelta la gravedad: la tuya y la de todo lo que haya en el cuarto. Corré por el techo, esquivá los muebles y tirale el sofá a los demás.
      <b>${cuantos(ajuste.pisos, 'piso', 'pisos')}, ${DIFICULTAD[ajuste.dif].toLowerCase()}</b></p></div>`);
    grande(fase === 'juego' && numero && ahora < hasta ? numero : null);
    const tabla = j.tabla();
    mesa(fase !== 'juego' || j.fase !== 'mesa' ? null : `<h2>${j.piso + 2 >= j.reglas.pisos ? 'Ahora, el último piso' : `Terminó el piso ${j.piso + 1}`}</h2><ol>${tabla.map((c, i) => { const q = quien(c.id); return `<li style="--c:${css(color(q.c))};animation-delay:${i * 90}ms"><img src="${caraUrl(q, c.llego === 1 ? 'feliz' : c.afuera ? 'susto' : 'bien', 128)}" alt=""><b>${esc(q.n)}</b><span>${c.llego ? `Llegó ${c.llego}.º` : c.afuera ? 'Quedó arriba' : 'No llegó'} · +${c.ganados}</span><em>${c.puntos}</em></li>`; }).join('')}</ol>`);
    const p = fin.premios, uno = p && p.find((o) => o.id === orden[0]);
    cierre(fase !== 'fin' || !p || !uno ? null : `<ul>${orden.slice(1).map((id) => { const o = p.find((q) => q.id === id)!, q = quien(id); return `<li style="--c:${css(color(q.c))}"><b>${esc(q.n)} · ${o.puntos}</b><em>${o.titulo}</em><span>${o.por}</span></li>`; }).join('')}</ul>
      <div class="pa-gana"><h1>Ganó ${esc(quien(uno.id).n)}</h1><em>${uno.titulo}</em><span>${uno.por} · ${uno.puntos} puntos</span></div>`);
  }

  // ───────────────────────── El cuadro ─────────────────────────

  const arcade = fitArcade(canvas, 'patas', () => undefined);
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  // Si el sistema le sacó la placa al juego, la forma segura de volver es armar todo de nuevo: la sala sigue viva.
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  andar({
    esperando: () => fase !== 'juego',
    paso() {
      if (!escena || fase === 'fin') return;
      if (fase === 'sala') { for (const c of j.corredores) if (c.bot && Math.random() < 0.007) j.tocar(c.id); } else { juego += 1 / 60; pensar(j, 1 / 60, Math.random); }
      const antes = j;
      j.paso(1 / 60);
      for (const s of antes.sucesos) suceso(s, escena);
      antes.sucesos.length = 0;
    },
    pintar(a, dt) {
      const ahora = performance.now();
      sala.latir(ahora);
      // El título se pinta con la letra del sistema de diseño: hasta que no está, no se arma la lámina.
      if (!escena) {
        if (document.fonts && !document.fonts.check('800 40px Archivo')) { void document.fonts.load('800 40px Archivo'); return; }
        escena = new Escena(lz, new Letras(lz, 2));
      }
      carteles(ahora);
      escena.lujo = arcade.sobra();
      escena.andar(dt, j);
      if (ahora - latido > 100) { latido = ahora; if (fase !== 'fin') contar(); }
      lz.empezar(0x2a3f9e);
      sonido.ambiente(fase === 'sala' ? 'musicSala' : fase === 'fin' || j.fase !== 'corre' ? '' : j.reglas.pisos > 1 && j.piso === j.reglas.pisos - 1 ? 'musicFinal' : 'musicEdificio');
      if (fase === 'sala') escena.pintarSala(j, quien);
      else if (fase === 'fin') { if ((fiesta -= dt) <= 0) { fiesta = 2.6; escena.papelitos(0); } escena.pintarFin(orden, quien); } else escena.pintar(j, quien, a);
    },
  }, arcade);

  completar();
  if (consulta.has('demo')) demostrar();
  /** Para mirar el juego sin celulares: `?demo&n=6&pisos=1`. */
  function demostrar(): void {
    if (consulta.get('demo') === 'sala') return;
    ajuste.bots = 0;
    ajuste.pisos = ([1, 3, 5] as const).find((n) => n === Number(consulta.get('pisos'))) ?? 3;
    ajuste.dif = (Number(consulta.get('dif') ?? 1) % 3) as 0 | 1 | 2;
    empezar();
    j.sacar(BOT);
    bots.clear();
    for (let i = 0; i < Math.min(6, Number(consulta.get('n')) || 6); i++) { alojar(i); j.sumar(BOT + i, true); }
    Object.assign(window, { patas: () => j, terminar, escena: () => escena });
  }
}
