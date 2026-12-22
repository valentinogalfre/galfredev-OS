import './pared.css';
import { Sala, carasHtml, consulta, esc, lamina } from '../pared/sala';
import { BOT, BOTS } from '../pared/bots';
import { andar, fitArcade } from '../lienzo/bucle';
import { abrirPlaca, Lienzo, type Textura } from '../lienzo/lienzo';
import { Letras } from '../lienzo/atlas';
import { TAU, azar, caja, css, disco } from '../lienzo/formas';
import { caraUrl } from '../mando/cara';
import { color, libre, type Persona } from '../mando/persona';
import { anotar, soltar } from '../historial/compartir';
import { hex, tiempo, type Partida } from '../historial/registro';
import { Escena, retrato, figura, fusible, polilla } from './dibujo';
import { pintarPiso } from './muebles';
import { ALTO, ANCHO, H, PISOS, T, W, X0, Y0, celda } from './pisos';
import { Corte, INTENTOS, RONDA, SUELTO, type Suceso, type Vecino } from './sim';
import { repartir } from './premios';
import { Sonido } from './sonido';
import type { Aviso, EstadoCorte, Mapa, MiEstado } from './protocolo';

/** La pared de Corte de luz: junta lo que pasa en el edificio con lo que se ve, lo que suena y lo que sienten los celulares. */
const canvas = document.getElementById('corte') as HTMLCanvasElement;
const gl = abrirPlaca(canvas);
const titulo = lamina('co-sala'), marcador = lamina('co-marcador'), puertas = lamina('co-puertas'), cartel = lamina('co-cartel'), cierre = lamina('co-fin'), grito = lamina('co-grito');
if (!gl) titulo('<h1>Corte de luz</h1><p>Este equipo no puede dibujar el juego: le falta WebGL. Actualizá Android System WebView y probá de nuevo.</p>');
else arrancar(gl);

function arrancar(gl: WebGLRenderingContext): void {
  const lz = new Lienzo(gl, W, H), escena = new Escena(lz, new Letras(lz, 2)), sonido = new Sonido();
  const ajuste = { modo: 'juntos' as 'juntos' | 'sombra', dif: 1 as 0 | 1 | 2, bots: 3 as 0 | 3 | 6, luna: false, desde: 0 };
  let fase: EstadoCorte['fase'] = 'sala', j: Corte | null = null, fondo: Textura | null = null, mural: Textura | null = null, fin: Pick<EstadoCorte, 'premios' | 'gano' | 'carta'> = {};
  let pide = -1, t = 0, latido = 0, gritando = 0;
  const bots = new Map<number, Persona>(), dichos = new Map<number, string>();

  const sala: Sala<EstadoCorte> = new Sala<EstadoCorte>({
    estado: (): EstadoCorte => ({ fase, lider: sala.asientos.lider, gente: sala.gente(), ...ajuste, piso: j ? j.piso : 0, paso: j ? j.fase : 'viaje', ...fin }),
    pide(a, d) {
      const manda = sala.asientos.manda(a.id), v = Number(d.v);
      if (d.a === 'cuerda') j?.tirar(a.id, Math.max(0, Math.min(1, Number(d.f) || 0)));
      else if (d.a === 'luz') j?.apagarLinterna(a.id);
      else if (!manda) return;
      else if (d.a === 'empezar' || d.a === 'otra') empezar();
      else if (d.a === 'sala') volver();
      else if (fase !== 'sala') return;
      else if (d.a === 'modo') ajuste.modo = d.v === 'sombra' ? 'sombra' : 'juntos';
      else if (d.a === 'dif' && v >= 0 && v <= 2) ajuste.dif = v as 0 | 1 | 2;
      else if (d.a === 'bots' && (v === 0 || v === 3 || v === 6)) ajuste.bots = v;
      else if (d.a === 'luna') ajuste.luna = !ajuste.luna;
      else if (d.a === 'desde' && v >= 0 && v < PISOS.length) ajuste.desde = v;
    },
    gente(idos) {
      if (!j || fase !== 'juego') return;
      for (const id of idos) j.sacar(id);
      for (const a of sala.asientos.presentes()) if (!j.vecino(a.id)) j.sumar(a.id, false);
      // A quien se le corta el wifi lo maneja un bot hasta que vuelva: nadie queda parado en la oscuridad.
      for (const v of j.vecinos) if (v.id < BOT) v.bot = !sala.asientos.todos.get(v.id)?.on;
      completar();
    },
    tecla(k) {
      if (k === 'ok') { if (fase !== 'juego') empezar(); return true; }
      if (k === 'back') { if (fase === 'sala') sala.salir(); else volver(); return true; }
      return false;
    },
  });

  const quien = (id: number): Persona => sala.asientos.todos.get(id) ?? bots.get(id) ?? BOTS[0];

  /** Los que faltan los ponen los vecinos de siempre; si llega gente, se van. */
  function completar(): void {
    if (!j) return;
    const personas = sala.asientos.presentes().length, hacen = Math.max(0, Math.max(ajuste.bots, personas || ajuste.modo === 'sombra' ? 0 : 1) - personas);
    // En "Uno es la sombra" siempre tiene que haber a quién asustar.
    const n = ajuste.modo === 'sombra' && personas < 2 ? Math.max(2, hacen) : hacen;
    for (const v of j.vecinos.filter((o) => o.bot)) if (v.id - BOT >= n) { j.sacar(v.id); bots.delete(v.id); }
    for (let i = 0; i < n; i++) if (!j.vecino(BOT + i)) { alojar(i); j.sumar(BOT + i, true); }
  }
  function alojar(i: number): void {
    const b = BOTS[i % BOTS.length], usados = sala.asientos.presentes().map((a) => a.c).concat(Array.from(bots.values()).map((o) => o.c));
    bots.set(BOT + i, { ...b, c: libre(b.c, usados) });
  }

  function empezar(): void {
    soltar();
    bots.clear();
    fin = {};
    const personas = sala.asientos.presentes();
    const semilla = Math.floor(Math.random() * 1e6) + 1;
    j = new Corte({ modo: ajuste.modo, dificultad: ajuste.dif, desde: ajuste.desde, semilla }, personas.map((a) => ({ id: a.id, bot: false })));
    completar();
    pide = -1;
    fase = 'juego';
    dichos.clear();
    escena.luna = ajuste.luna ? 0.17 : 0.05;
    sonido.mesa.wake();
  }

  function volver(): void {
    soltar();
    j = null;
    fase = 'sala';
    fin = {};
    if (fondo) { lz.soltar(fondo); fondo = null; }
    pide = -1;
  }

  function terminar(c: Corte): void {
    fase = 'fin';
    const gente = c.vecinos.slice().sort((a, b) => b.puntos - a.puntos), premios = repartir(c.vecinos);
    const juntos = c.reglas.modo === 'juntos', pisos = c.piso - c.reglas.desde + (c.gano ? 1 : 0);
    const suma = (k: keyof Vecino['cuenta']) => c.vecinos.reduce((n, v) => n + v.cuenta[k], 0);
    const puesto = (v: Vecino) => (juntos ? 1 : 1 + gente.filter((o) => o.puntos > v.puntos).length);
    const carta: Partida = {
      cuando: Date.now(), juego: 'corte', coop: juntos, detalle: juntos ? `${['Tranqui', 'Normal', 'De terror'][c.reglas.dificultad]}${c.reglas.desde ? ` desde ${PISOS[c.reglas.desde].nombre}` : ''}` : 'Uno es la sombra',
      titulo: juntos ? (c.gano ? 'Volvió la luz' : `A oscuras en ${PISOS[c.piso].nombre}`) : undefined, gano: juntos ? c.gano : undefined,
      filas: gente.map((v) => ({ nombre: quien(v.id).n, color: hex(color(quien(v.id).c)), puesto: puesto(v), valor: juntos ? premios.find((p) => p.id === v.id)!.titulo : `${v.puntos} puntos`, bot: v.id >= BOT || undefined })),
      datos: juntos ? [['Pisos', `${pisos} de ${c.rondas}`], ['Tiempo', tiempo(c.total)], ['Sombras', String(suma('quemadas'))], ['Sustos', String(suma('sustos'))]] : [['Rondas', String(c.rondas)], ['Sustos', String(suma('sustos'))]],
      marca: juntos && c.gano && c.reglas.desde === 0 ? { etiqueta: 'Edificio entero', valor: c.total, texto: tiempo(c.total), menorEsMejor: true } : undefined,
    };
    fin = { premios, gano: c.gano, carta };
    anotar(carta, 16);
    sonido.ambiente('');
    if (c.gano || !juntos) { sonido.suena('final', 1, 1, 9); escena.papelitos(); }
  }

  // ───────────────────────── Lo que pasó en este paso ─────────────────────────

  const avisar = (id: number, e: Aviso['e']) => { if (id < BOT) sala.decir(id, { e }); };
  function suceso(c: Corte, s: Suceso): void {
    sonido.suceso(s, performance.now());
    const { x, y } = s;
    if (s.t === 'susto' || s.t === 'cae') { escena.volar('humo', 10, x, y - 16, 0x5b2f96, 130, 0.6, 1); avisar(s.id, s.t); }
    else if (s.t === 'vuelve') { escena.volar('corazon', 5, x, y - 30, 0xffffff, 60, 1.2, 0.8); avisar(s.id, 'vuelve'); }
    else if (s.t === 'agarra' || s.t === 'cosa' || s.t === 'sinpila' || s.t === 'polilla' || s.t === 'cuerda') { avisar(s.id, s.t); if (s.t === 'agarra' || s.t === 'cosa') escena.volar('chispa', 12, x, y - 16, 0xffd76a, 110, 0.6, 0.9); if (s.t === 'cuerda') escena.volar('humo', 4, x, y - 8, 0x8d8a99, 60, 0.7, 0.7); }
    else if (s.t === 'mimo') { escena.volar('corazon', 7, x, y - 24, 0xffffff, 70, 1.6, 0.9); avisar(s.id, 'mimo'); }
    else if (s.t === 'pone') {
      escena.volar('chispa', 40, x, y, [0xffd76a, 0xffffff, 0x5cff7a], 260, 0.9, 1.2);
      avisar(s.id, 'pone');
      const faltan = c.faltan - c.puestos;
      gritar(faltan ? `${faltan === 1 ? 'Falta uno' : `Faltan ${faltan}`}` : c.jefe ? 'Ahora sí: ¡todos contra el Apagón!' : '¡Aguanten! Está volviendo la luz', faltan ? 1800 : 3600);
    } else if (s.t === 'flash') escena.destellos.push({ x: x + Math.cos(s.v ?? 0) * 70, y: y + Math.sin(s.v ?? 0) * 70, queda: 1, r: 200 });
    else if (s.t === 'quema') { escena.volar('chispa', s.tipo === 'jefe' ? 60 : 16, x, y - 18, [0xff9d3c, 0xffd76a, 0xff5d3c], s.tipo === 'jefe' ? 320 : 120, 0.8, 1.1); escena.volar('humo', s.tipo === 'jefe' ? 24 : 6, x, y - 16, 0x2a1242, 70, 0.9, s.tipo === 'jefe' ? 2.4 : 1); }
    else if (s.t === 'golpejefe') escena.volar('humo', 18, x, y, 0x5b2f96, 260, 0.8, 1.6);
    else if (s.t === 'foco') { escena.destellos.push({ x, y, queda: 1.2, r: 300 }); }
    else if (s.t === 'generador') gritar('Generador en marcha', 1500);
    else if (s.t === 'roba') gritar('¡La ladrona se lleva un fusible!', 2200);
    else if (s.t === 'luces') { escena.papelitos(); gritar(c.reglas.modo === 'sombra' ? 'Volvió la luz: pierde la sombra' : c.ultimoPiso ? 'Volvió la luz a todo el edificio' : '¡Volvió la luz!', 5200); for (const v of c.vecinos) avisar(v.id, 'luces'); }
    else if (s.t === 'todos') gritar(c.reglas.modo === 'sombra' ? 'Gana la sombra' : c.intentos ? `Se desmayaron todos. ${c.intentos === 1 ? 'Queda un intento' : `Quedan ${c.intentos} intentos`}` : 'Se desmayaron todos', 3800);
    else if (s.t === 'fin') terminar(c);
  }
  function gritar(texto: string, ms: number): void { grito(`<b>${texto}</b>`); clearTimeout(gritando); gritando = window.setTimeout(() => grito(null), ms); }

  // ───────────────────────── Lo que siente cada celular ─────────────────────────

  function contar(c: Corte): void {
    for (const v of c.vecinos) {
      if (v.bot || !sala.asientos.todos.get(v.id)?.on) continue;
      const cerca = v.fusible >= 0 ? 9e9 : c.fusibles.reduce((m, f) => (f.en === 'suelo' || f.en === 'robado' ? Math.min(m, Math.hypot(f.x - v.x, f.y - v.y)) : m), 9e9);
      const d: MiEstado = {
        b: Math.ceil(v.bateria * 20), v: v.vidas, c: v.cosa ?? '', f: v.fusible >= 0 ? 1 : 0, cal: cerca < 110 ? 3 : cerca < 200 ? 2 : cerca < 320 ? 1 : 0,
        cu: c.generador.queda <= 0 && !v.caido && !v.sombra && c.fase === 'busca' && Math.hypot(c.generador.x - v.x, c.generador.y - v.y) < 82 ? 1 : 0,
        on: v.prendida ? 1 : 0, po: v.polillas, ca: v.caido ? 1 : 0, vu: Math.round(v.vuelve * 10), fl: Math.ceil(v.flash), so: v.sombra ? 1 : 0, af: Math.ceil(v.afuera),
      };
      let texto = JSON.stringify(d), mapa: Mapa | null = null;
      if (v.sombra) {
        mapa = { m: c.vecinos.filter((o) => !o.sombra).map((o) => [Math.round(o.x), Math.round(o.y), Math.round(o.mira * 10), o.caido ? 1 : 0]), q: c.fusibles.filter((f) => f.en !== 'puesto').map((f) => [Math.round(f.x), Math.round(f.y)]), yo: [Math.round(v.x), Math.round(v.y)], k: c.piso };
        texto += JSON.stringify(mapa);
      }
      if (dichos.get(v.id) === texto) continue;
      dichos.set(v.id, texto);
      sala.decir(v.id, mapa ? { ...d, mapa } : d);
    }
  }

  // ───────────────────────── Los carteles ─────────────────────────

  const PELIGROS: Record<number, [string, string, string]> = {
    0: [figura(retrato('sombra'), 60, 70, 0.5, 0.78), 'Las sombras', 'Solo avanzan a oscuras. Alumbralas hasta que se quemen: de a dos es mucho más rápido.'],
    1: [figura(polilla(true), 48, 40, 0.5, 0.55), 'Polillas', 'Se te pegan a la linterna y la tapan. Apagala un segundo y se van.'],
    2: [figura(retrato('ladrona'), 66, 64, 0.42, 0.86), 'La ladrona', 'Viene por los fusibles que están en el suelo. Si la quemás, lo suelta.'],
    3: [figura(retrato('ropero'), 76, 78, 0.5, 0.84), 'El ropero', 'Una linterna apenas lo frena. Hacen falta dos.'],
    4: [figura(retrato('jefe'), 196, 172, 0.5, 0.62, 2), 'El Apagón', 'Cada fusible enciende un reflector. Con luz de sobra, se le saca un pedazo.'],
  };
  const fus = figura(fusible, 20, 34, 0.5, 0.5);

  function carteles(): void {
    titulo(fase !== 'sala' ? null : `<div class="co-izq"></div><div class="co-der">
      ${sala.qr ? `<div class="co-entra"><div class="gp-qr">${sala.qr}</div><p>Escaneá con la cámara<br>y tu celular es la linterna</p></div>` : ''}
      ${sala.asientos.todos.size ? carasHtml(sala.gente(), sala.asientos.lider) : '<p class="co-nadie">El edificio está vacío. Entran hasta ocho.</p>'}
      <p class="co-regla">${ajuste.modo === 'juntos' ? 'Se cortó la luz. Encuentren los fusibles, piso por piso, antes de que los encuentren a ustedes.' : 'Uno hace de sombra y ve todo el piso en su celular. Los demás, a buscar fusibles.'}<br><b>${['Tranqui', 'Normal', 'De terror'][ajuste.dif]}</b></p></div>`);
    const c = j;
    puertas(c && fase === 'juego' ? '<i></i><i></i>' : null);
    document.body.classList.toggle('co-cerrado', !!c && c.fase === 'viaje');
    if (!c || fase !== 'juego') { marcador(null); cartel(null); } else {
      const p = c.plano.piso, juntos = c.reglas.modo === 'juntos';
      marcador(c.fase === 'viaje' ? null : `<b class="co-piso">${p.nombre}</b><span class="co-fus">${c.fusibles.map((_, i) => `<img src="${fus}" class="${i < c.puestos ? 'si' : ''}" alt="">`).join('')}</span><b class="co-resta">${juntos ? (c.intentos < INTENTOS ? `Intentos: ${c.intentos + 1}` : '') : `${Math.max(0, Math.ceil(RONDA - c.enPiso))}`}</b>`);
      const turno = c.vecinos.find((v) => v.sombra);
      const peligro = juntos ? PELIGROS[c.piso] : null;
      cartel(c.fase !== 'viaje' ? null : `<div class="co-botonera">${PISOS.map((o, i) => `<span class="${i === c.piso ? 'aca' : i < c.piso ? 'ya' : ''}">${o.boton}</span>`).reverse().join('')}</div><div class="co-dicho"><h2>${p.nombre}</h2>${peligro ? `<div class="co-peligro"><img src="${peligro[0]}" alt=""><p><b>${peligro[1]}</b>${peligro[2]}</p></div>` : turno ? `<div class="co-peligro"><img src="${PELIGROS[0][0]}" alt=""><p><b>${esc(quien(turno.id).n)} es la sombra</b>Los demás: ${c.faltan} fusibles antes de que se cumplan los ${RONDA} segundos.</p></div>` : ''}</div>`);
    }
    cierre(fase !== 'fin' || !fin.premios || !c ? null : `<h1>${c.reglas.modo === 'sombra' ? `${esc(quien(c.vecinos.slice().sort((a, b) => b.puntos - a.puntos)[0].id).n)} gana la noche` : c.gano ? 'Volvió la luz' : 'Se apagó todo'}</h1>
      <ul>${fin.premios.map((p) => { const q = quien(p.id), v = c.vecino(p.id); return `<li style="--c:${css(color(q.c))}"><img src="${caraUrl(q, c.gano ? 'feliz' : 'susto', 160)}" alt=""><b>${esc(q.n)}</b><em>${p.titulo}</em><span>${c.reglas.modo === 'sombra' && v ? `${v.puntos} puntos` : p.por}</span></li>`; }).join('')}</ul>`);
  }

  // ───────────────────────── El cuadro ─────────────────────────

  /** Un fondo de pantalla completa, a la nitidez del lienzo. Se rehace al cambiar de piso, con el ascensor en pantalla. */
  function telon(pinta: (c: CanvasRenderingContext2D) => void, previa: Textura | null): Textura {
    const papel = document.createElement('canvas');
    papel.width = canvas.width;
    papel.height = canvas.height;
    const c = papel.getContext('2d') as CanvasRenderingContext2D;
    c.scale(papel.width / W, papel.height / H);
    pinta(c);
    return lz.textura(papel, 0, 0, null, previa);
  }

  const arcade = fitArcade(canvas, 'corte', () => { pide = -1; mural = mural ? telon(pintarMural, mural) : null; });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  // Si el sistema le sacó la placa al juego, la forma segura de volver es armar todo de nuevo: la sala sigue viva.
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  andar({
    esperando: () => fase !== 'juego',
    paso() {
      if (!j) return;
      for (const v of j.vecinos) if (!v.bot) {
        const a = sala.asientos.todos.get(v.id), e = a?.on ? sala.asientos.entrada(v.id) : null;
        // El pulgar izquierdo viaja en s e y; el derecho manda solo el ángulo, en x, y m avisa si está apuntando.
        v.e = e ? { mx: e.s, my: e.y, ax: e.m ? Math.cos(e.x * Math.PI) : 0, ay: e.m ? Math.sin(e.x * Math.PI) : 0, flash: e.b, cosa: e.n } : SUELTO();
      }
      j.paso(1 / 60);
      for (const s of j.sucesos) suceso(j, s);
      j.sucesos.length = 0;
    },
    pintar(_, dt) {
      t += dt;
      const ahora = performance.now();
      sala.latir(ahora);
      if (j && pide !== j.piso) {
        pide = j.piso;
        const plano = j.plano;
        fondo = telon((c) => pintarPiso(c, plano), fondo);
      }
      carteles();
      escena.andar(dt);
      if (j && ahora - latido > 100) { latido = ahora; contar(j); }
      lz.empezar(0);
      if (!j || !fondo) { sonido.ambiente(''); pintarSala(); return; }
      const luces = j.fase === 'luces' || (j.fase === 'fin' && (j.gano || j.reglas.modo === 'sombra'));
      // La luz vuelve como vuelve siempre: amaga dos veces y después se queda.
      escena.dia = luces ? (j.fase === 'fin' || j.t > 0.75 ? 1 : (j.t > 0.12 && j.t < 0.2) || (j.t > 0.34 && j.t < 0.5) ? 0.75 : 0.05) : 0;
      if (luces && j.fase === 'luces' && Math.random() < 0.06) escena.volar('papel', 10, 60 + Math.random() * 1160, 50, [0xff5d73, 0xffd23f, 0x4ea8ff, 0x3bceac], 160, 3, 1);
      sonido.ambiente(j.fase === 'busca' ? (j.arranque >= 0 || j.jefe ? 'musicAguante' : 'musicNoche') : '');
      if (j.fase === 'viaje') { lz.terminar(); return; }
      escena.pintar(j, lz.entera(fondo, W, H), quien);
    },
  }, arcade);

  // ───────────────────────── La sala ─────────────────────────

  function pintarMural(c: CanvasRenderingContext2D): void {
    // La medianera del edificio, de ladrillo, con el nombre del juego pintado: se lee a medida que la recorren las linternas.
    const r = azar(3);
    c.fillStyle = '#8f3f34';
    c.fillRect(0, 0, W, H);
    for (let y = 0; y < 36; y++) for (let x = -1; x < 27; x++) { c.fillStyle = ['#a94c3d', '#9d4638', '#b65745', '#a3493b'][Math.floor(r() * 4)]; c.fillRect(x * 50 + (y % 2) * 25 + 1.5, y * 20 + 1.5, 47, 17); }
    for (const [x, y] of [[860, 30], [1080, 30], [860, 590], [1080, 590], [330, -70], [560, -70]]) {
      caja(c, x, y, 130, 118, 4, '#f4ead7');
      const luz = r() > 0.35;
      c.fillStyle = luz ? '#ffd35c' : '#24406e';
      c.fillRect(x + 9, y + 9, 52, 100);
      c.fillRect(x + 69, y + 9, 52, 100);
      caja(c, x - 8, y + 116, 146, 12, 3, '#d9c7a4');
      disco(c, x + 26, y + 111, 11, '#3a9d5d'); disco(c, x + 42, y + 107, 9, '#e8413c'); disco(c, x + 98, y + 110, 10, '#2f9e5b');
    }
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    for (const [texto, y] of [['CORTE', 306], ['DE LUZ', 520]] as const) {
      c.font = '800 100px Archivo, sans-serif';
      c.font = `800 ${Math.floor((100 * 730) / c.measureText(texto).width)}px Archivo, sans-serif`;
      c.save();
      c.translate(52, y);
      c.fillStyle = '#241238';
      c.fillText(texto, 9, 9);
      c.fillStyle = '#ffd23f';
      c.fillText(texto, 0, 0);
      c.restore();
    }
    c.fillStyle = '#463048';
    c.fillRect(0, 652, W, 68);
    c.fillStyle = '#6a4a63';
    for (let x = 0; x < W; x += 64) c.fillRect(x, 652, 61, 26);
  }

  const abanico = new Float32Array(16);
  function pintarSala(): void {
    if (!mural) {
      if (!document.fonts || document.fonts.check('800 40px Archivo')) mural = telon(pintarMural, null);
      else { void document.fonts.load('800 40px Archivo').then(() => undefined); lz.terminar(); return; }
    }
    escena.letras.subir();
    const estan = sala.asientos.presentes(), gente: (Persona & { id: number })[] = estan.length ? estan : BOTS.slice(0, 3).map((b, i) => ({ ...b, id: BOT + i }));
    const lugar = (i: number) => 90 + ((i + 0.5) * 700) / gente.length;
    const telonDeFondo = lz.entera(mural, W, H);
    escena.sombrear(() => gente.forEach((g, i) => {
      const x = lugar(i), a = -Math.PI / 2 + Math.sin(t * (0.42 + i * 0.07) + g.id * 2.1) * 0.62, medio = 0.2, r = 760;
      for (let k = 0; k < 10; k++) {
        const u = a - medio + (k / 10) * medio * 2, w = a - medio + ((k + 1) / 10) * medio * 2;
        [x, 620, 0.02, k / 10, x + Math.cos(u) * r, 620 + Math.sin(u) * r, 1, k / 10, x + Math.cos(w) * r, 620 + Math.sin(w) * r, 1, (k + 1) / 10, x, 620, 0.02, (k + 1) / 10].forEach((n, m) => { abanico[m] = n; });
        lz.cuatro(escena.l.haz, abanico, 0xfff1cf, 1, 1);
      }
      lz.pon(escena.l.halo, x, 625, 0, 1.6, 1.6, 0xffe9c4, 0.8, 1);
    }), () => {
      lz.pon(telonDeFondo, 0, 0);
      gente.forEach((g, i) => escena.persona(g, lugar(i), 676, t, 1.75));
    }, 0.07);
    gente.forEach((g, i) => lz.pon(escena.letras.de(g.n, 22, '#ffffff', css(color(g.c))), lugar(i), 702));
    lz.terminar();
  }

  if (consulta.has('demo')) demostrar();
  /** Para mirar el juego sin celulares: `?demo&n=4&piso=2`. */
  function demostrar(): void {
    ajuste.bots = 0;
    ajuste.desde = Math.min(PISOS.length - 1, Number(consulta.get('piso')) || 0);
    ajuste.dif = (Number(consulta.get('dif') ?? 1) % 3) as 0 | 1 | 2;
    ajuste.luna = consulta.has('luna');
    if (consulta.get('demo') === 'sala') return;
    empezar();
    for (let i = 0; i < Math.min(6, Number(consulta.get('n')) || 4); i++) { alojar(i); j!.sumar(BOT + i, true); }
    j!.sucesos.length = 0;
    Object.assign(window, { corte: () => j, escena, celda, casa: { T, ANCHO, ALTO, X0, Y0, TAU } });
  }
}
