import './pared.css';
import { Sala, consulta, lamina } from '../pared/sala';
import { BOT, BOTS } from '../pared/bots';
import { andar, fitArcade } from '../lienzo/bucle';
import { isLegacyDevice, pasoGuardado } from '../wall-resolution';
import { color, libre, type Persona } from '../mando/persona';
import { anotar, soltar } from '../historial/compartir';
import { hex, type Partida } from '../historial/registro';
import { AUTOS } from './autos';
import { afiche, cortina, cuadroFinal, enCarrera, reloj, tablaMedia } from './carteles';
import { batir, heredar, records, sumar, type Renglon } from './copa';
import { ORDEN, rutaDe, TRAZADOS, type Circuito } from './circuitos/trazados';
import { escribir, retrato, type Cuadro } from './cuadro';
import { AVISOS, type Aviso, type EstadoPremio, type Vueltas } from './protocolo';
import { Carrera, PASO, REGLAS, type Cuenta, type Suceso } from './sim';
import { Sonido } from './sonido';
import { juntar, repartir } from './titulos';
import { Transmision } from './transmision';
import { Vista } from './vista';

/** La pared del Gran Premio: corre la carrera, la transmite, la cuenta y se la manda a los celulares. */
const canvas = document.getElementById('premio') as HTMLCanvasElement;
const poster = lamina('gp-afiche'), arriba = lamina('gp-corre'), medio = lamina('gp-aviso'), tabla = lamina('gp-tabla'), final = lamina('gp-final'), telon = lamina('gp-telon');
let vista: Vista | null = null;
try { vista = new Vista(canvas, { fino: true, suave: !isLegacyDevice() && pasoGuardado('premio') === 0 }); } catch { /* sin WebGL */ }
if (!vista) poster('<div class="gp-pie"><h1>Gran Premio</h1><p>Este equipo no puede dibujar el juego: le falta WebGL. Actualizá Android System WebView y probá de nuevo.</p></div>');
else arrancar(vista);

/** Los segundos que se espera a los que faltan después de que llegó la primera persona, y de que llegaron todas. */
const ESPERA = 26, YA_TODOS = 3.4;
/** Los segundos de la tabla entre dos carreras de la copa. */
const DESCANSO = 8.5;

function arrancar(vista: Vista): void {
  const sonido = new Sonido(), tv = new Transmision();
  const ajuste = { circuito: 'costanera' as Circuito, copa: false, vueltas: 3 as Vueltas, bots: 7 as 0 | 4 | 7 };
  /** El vehículo que eligió cada uno; quien no eligió, tiene uno al azar que no cambia. */
  const autos = new Map<number, number>(), bots = new Map<number, Persona>();
  let fase: EstadoPremio['fase'] = 'sala', paso: EstadoPremio['paso'] = 'corre', numero = 0, circuito: Circuito = ajuste.circuito, listo = false, armando = false;
  let j: Carrera, renglones: Renglon[] = [], cuentas = new Map<number, Cuenta>(), fin: Pick<EstadoPremio, 'premios' | 'carta' | 'record'> = {};
  let espera = 0, primera = -1, todas = -1, mandado = 0, cartel: { titulo: string; sub: string; hasta: number; clase: string } | null = null, cuenta = 0, festejo = 0, mejorVuelta: { id: number; t: number } | null = null, podio: Cuadro | null = null;

  const sala: Sala<EstadoPremio> = new Sala<EstadoPremio>({
    estado: (): EstadoPremio => ({
      fase, paso, numero, lider: sala.asientos.lider, gente: sala.gente(), circuito: fase === 'sala' ? ajuste.circuito : circuito, copa: ajuste.copa, vueltas: ajuste.vueltas, bots: ajuste.bots,
      autos: sala.asientos.lista().reduce<Record<number, number>>((o, a) => { o[a.id] = auto(a.id); return o; }, {}),
      ...(fase === 'juego' ? { corren: j.gente.map((c): [number, number, number, number, string, number] => { const p = quien(c.id); return [c.id, c.auto, p.c, p.f, p.n, p.a ?? 0]; }) } : {}),
      ...(fase === 'fin' || paso === 'mesa' ? { tabla: renglones.map((r): [number, number, number] => [r.id, r.puntos, r.ultima]) } : {}),
      ...(fase === 'sala' ? { record: marca() } : fin),
    }),
    pide(a, d) {
      const manda = sala.asientos.manda(a.id), v = d.v;
      sonido.mesa.wake();
      if (d.a === 'auto') { if (typeof v === 'number' && AUTOS[v] && fase === 'sala') { autos.set(a.id, v); const c = j.de(a.id); if (c) c.auto = v; vestir(); } }
      else if (d.a === 'alienta' || d.a === 'tira') { if (fase === 'juego') j.meterse(a.id, Number(v), d.a); }
      else if (!manda) return;
      else if (d.a === 'empezar' || d.a === 'otra') { if (fase !== 'juego') empezar(); }
      else if (d.a === 'sigue') { if (paso === 'mesa') espera = Math.min(espera, 0.1); }
      else if (d.a === 'sala') volver();
      else if (fase !== 'sala') return;
      else if (d.a === 'circuito' && TRAZADOS[v as Circuito]) elegir(v as Circuito);
      else if (d.a === 'copa') ajuste.copa = v === 1;
      else if (d.a === 'vueltas' && (v === 2 || v === 3 || v === 5)) ajuste.vueltas = v;
      else if (d.a === 'bots' && (v === 0 || v === 4 || v === 7)) ajuste.bots = v;
    },
    gente(idos) {
      for (const id of idos) autos.delete(id);
      if (!listo || fase === 'fin') return;
      if (fase === 'sala') { mostrar(); return; }
      for (const a of sala.asientos.presentes()) if (!j.de(a.id)) subir(a.id);
      // A quien se le corta el wifi lo maneja un vecino hasta que vuelva: su lugar no se pierde.
      for (const c of j.gente) if (c.id < BOT) c.bot = !sala.asientos.todos.get(c.id)?.on;
      vestir();
    },
    tecla(k) {
      sonido.mesa.wake();
      if (k === 'ok') { if (fase !== 'juego') empezar(); else if (paso === 'mesa') espera = Math.min(espera, 0.1); return true; }
      if (k === 'back') { if (fase === 'sala') sala.salir(); else volver(); return true; }
      if (fase !== 'sala') return false;
      elegir(ORDEN[(ORDEN.indexOf(ajuste.circuito) + (k === 'right' ? 1 : ORDEN.length - 1)) % ORDEN.length]);
      return true;
    },
  });

  // ───────────────────────── Quiénes ─────────────────────────

  const quien = (id: number): Persona => sala.asientos.todos.get(id) ?? bots.get(id) ?? BOTS[0];
  function auto(id: number): number {
    let a = autos.get(id);
    if (a === undefined) autos.set(id, (a = id >= BOT ? [1, 0, 2, 3, 0, 1][(id - BOT) % 6] : (id - 1) % AUTOS.length));
    return a;
  }
  const marca = () => records(localStorage)[fase === 'sala' ? ajuste.circuito : circuito];
  const vestir = () => vista.vestir(j.gente.map((c) => { const p = quien(c.id); return { id: c.id, c: p.c, f: p.f, a: p.a, auto: c.auto }; }), fase === 'juego' ? solo() : null);

  /** Los que faltan los ponen los vecinos de siempre. */
  function parrilla(hasta: number): { id: number; auto: number; bot: boolean }[] {
    const gente = sala.asientos.presentes(), usados = gente.map((a) => a.c), n = Math.min(BOTS.length, Math.max(gente.length ? 0 : 1, hasta - gente.length));
    bots.clear();
    for (let i = 0; i < n && gente.length + i < 8; i++) { const b = BOTS[i], c = libre(b.c, usados); usados.push(c); bots.set(BOT + i, { ...b, c }); }
    // La gente larga atrás: hay más carrera.
    return Array.from(bots.keys()).map((id) => ({ id, auto: auto(id), bot: true })).concat(gente.map((a) => ({ id: a.id, auto: auto(a.id), bot: false })));
  }

  /** Alguien que entró con la carrera andando agarra el volante del vecino que venga más parejo con la gente. */
  function subir(id: number): void {
    const de = j.gente.filter((c) => c.id >= BOT && c.llego === null), gente = j.gente.filter((c) => c.id < BOT), medio = gente.length ? gente.reduce((n, c) => n + c.s, 0) / gente.length : 0;
    const c = de.sort((a, b) => Math.abs(a.s - medio) - Math.abs(b.s - medio))[0];
    if (paso === 'mesa' || !c) return;
    const viejo = c.id;
    if (!j.relevar(viejo, id)) return;
    autos.set(id, c.auto);
    bots.delete(viejo);
    renglones = heredar(renglones, viejo, id);
    const cu = cuentas.get(viejo);
    if (cu) { cuentas.delete(viejo); cuentas.set(id, cu); }
  }

  // ───────────────────────── La sala: el afiche, con la carrera andando adentro ─────────────────────────

  function mostrar(): void {
    const gente = sala.asientos.presentes(), van = new Set(j ? j.gente.map((c) => c.id) : []);
    // Si nadie entró ni salió, la carrera del afiche sigue como estaba.
    if (j && j.ruta === rutaDe(ajuste.circuito).ruta && gente.every((a) => van.has(a.id)) && j.gente.every((c) => c.id >= BOT || sala.asientos.todos.get(c.id)?.on)) { vestir(); return; }
    const antes = j && j.ruta === rutaDe(ajuste.circuito).ruta ? j.orden()[0].s % j.ruta.largo : 60;
    j = new Carrera(rutaDe(ajuste.circuito).ruta, 9999, parrilla(5).map((q) => ({ ...q, bot: true })), Math.random() * 1e6);
    j.largar();
    j.reloj = 0;
    j.gente.forEach((c, i) => { c.s = antes + 40 - i * 11; c.d = (i % 2 ? -1 : 1) * 2.4; c.v = 40; });
    vestir();
    tv.empezar();
  }

  function elegir(c: Circuito): void {
    if (c === ajuste.circuito && listo) return;
    ajuste.circuito = c;
    void preparar(c).then(() => { if (fase === 'sala') mostrar(); });
  }

  /** Armar un circuito traba la pared un momento: antes se baja el telón, que es otro afiche. */
  async function preparar(c: Circuito): Promise<void> {
    if (vista.mundo?.cual === c) { circuito = c; telon(null); return; }
    armando = true;
    telon(cortina(c));
    await new Promise((ya) => setTimeout(ya, 260));
    circuito = c;
    vista.cargar(c);
    armando = false;
    // Mientras se armaba pudieron haber elegido otro.
    if (fase === 'sala' && ajuste.circuito !== c) return preparar(ajuste.circuito);
    telon(null);
  }

  // ───────────────────────── La carrera ─────────────────────────

  function empezar(): void {
    if (armando || !listo) return;
    soltar();
    fin = {};
    renglones = [];
    cuentas = new Map();
    numero = 0;
    podio = null;
    fase = 'juego';
    void largar(ajuste.copa ? ORDEN[0] : ajuste.circuito);
  }

  async function largar(c: Circuito): Promise<void> {
    paso = 'corre';
    j = new Carrera(rutaDe(c).ruta, ajuste.vueltas, parrilla(ajuste.bots), Math.random() * 1e6);
    await preparar(c);
    if (fase !== 'juego') return;
    vestir();
    primera = todas = -1;
    mejorVuelta = null;
    cartel = null;
    cuenta = 0;
    espera = 3.2;
    tv.empezar();
    tv.cortar('grilla');
  }

  function volver(): void {
    soltar();
    fin = {};
    podio = null;
    fase = 'sala';
    paso = 'corre';
    cartel = null;
    void preparar(ajuste.circuito).then(mostrar);
  }

  /** Llegaron todos, o se terminó de esperar. */
  function cerrar(): void {
    const orden = j.orden();
    renglones = sumar(renglones, orden.map((c) => c.id));
    for (const c of j.gente) cuentas.set(c.id, juntar(cuentas.get(c.id), c.cuenta));
    if (mejorVuelta && mejorVuelta.id < BOT) {
      const ya = batir(localStorage, circuito, { n: quien(mejorVuelta.id).n, t: Math.round(mejorVuelta.t * 100) / 100 });
      if (ya) fin = { record: { n: quien(mejorVuelta.id).n, t: mejorVuelta.t, ya } };
    }
    cartel = null;
    if (ajuste.copa && numero < ORDEN.length - 1) {
      paso = 'mesa';
      espera = DESCANSO;
      sonido.suena('fanfarria', 0.8, 1.06, 7);
      return;
    }
    const tablaFinal = ajuste.copa ? renglones.map((r) => j.de(r.id)!).filter(Boolean) : orden, premios = repartir(tablaFinal.map((c) => ({ id: c.id, cuenta: cuentas.get(c.id)! })));
    const mejor = mejorVuelta && { etiqueta: 'Mejor vuelta', valor: mejorVuelta.t, texto: reloj(mejorVuelta.t), menorEsMejor: true }, suma = (k: keyof Cuenta) => Array.from(cuentas.values()).reduce((n, c) => n + c[k], 0);
    const carta: Partida = {
      cuando: Date.now(), juego: 'carrera', coop: false, detalle: ajuste.copa ? 'Gran Premio, cuatro circuitos' : `${TRAZADOS[circuito].nombre}, ${ajuste.vueltas} vueltas`,
      filas: tablaFinal.map((c, i) => ({ nombre: quien(c.id).n, color: hex(color(quien(c.id).c)), puesto: i + 1, valor: ajuste.copa ? `${renglones.find((r) => r.id === c.id)!.puntos} puntos` : reloj(c.llego ?? 0), bot: c.id >= BOT || undefined })),
      datos: [ajuste.copa ? ['Carreras', '4'] : ['Mejor vuelta', mejorVuelta ? reloj(mejorVuelta.t) : ''], ['Turbos', String(suma('turbos'))], ['Topetazos', String(suma('golpes'))], ['Bocinazos', String(suma('bocinas'))]],
      ...(mejor && mejorVuelta!.id < BOT && !ajuste.copa ? { marca: mejor } : {}),
    };
    fase = 'fin';
    fin = { ...fin, premios, carta };
    anotar(carta, 15);
    sonido.suena('fanfarria', 1, 1, 9);
    sonido.suena('gente', 0.8, 1, 8, 0.6);
    // Los tres primeros, parados en la raya.
    const c = retrato(j), pone = (id: number, s: number, d: number, rumbo: number) => ({ ...c.autos.find((a) => a.id === id)!, s, d, rumbo, v: 0, giro: 0, cola: 0, alto: 0, turbo: false, derrapa: false, afuera: false, frena: false, llego: true, carga: 0 });
    podio = { ...c, fase: 'corre', cosas: [], sorpresa: null, tren: null, autos: tablaFinal.slice(0, 3).map((o, i) => pone(o.id, [10, 7.5, 6.5][i], [0, 4.7, -4.7][i], [0.35, -0.3, 0.3][i])) };
    festejo = 0;
    tv.cortar('podio');
  }

  // ───────────────────────── Lo que pasó en este paso ─────────────────────────

  const avisar = (id: number, e: Aviso['e'], v?: number) => { if (id < BOT) sala.decir(id, v === undefined ? { e } : { e, v }); };
  const todos = (e: Aviso['e'], v?: number) => { for (const a of sala.asientos.presentes()) avisar(a.id, e, v); };
  const anunciar = (titulo: string, sub = '', ms = 2600, clase = '') => { cartel = { titulo, sub, hasta: performance.now() + ms, clase }; };

  function suceso(s: Suceso): void {
    const id = 'id' in s ? s.id : -1, cerca = id >= 0 && (id < BOT || id === tv.foco), c = id >= 0 ? j.de(id) : undefined;
    if (fase === 'juego') sonido.suceso(s, cerca, c?.auto ?? 0, performance.now());
    switch (s.t) {
      case 'muro': avisar(id, 'muro', s.fuerza); tv.golpe(id, 0.3 + s.fuerza * 0.6); break;
      case 'choque': avisar(s.id, 'choque', s.fuerza); avisar(s.otro, 'choque', s.fuerza); tv.golpe(s.id, s.fuerza * 0.7); tv.golpe(s.otro, s.fuerza * 0.7); break;
      case 'empuje': case 'barrera': avisar(id, s.t); break;
      case 'cae': avisar(id, 'cae', s.fuerza); tv.golpe(id, s.fuerza * 0.6); break;
      case 'turbo': case 'listo': avisar(id, s.t, s.nivel); break;
      case 'largada': avisar(id, s.bien ? 'largada' : 'ahogado'); break;
      case 'cosa': avisar(id, 'cosa'); tv.golpe(id, 0.5); break;
      case 'vuelta':
        if (fase !== 'juego') break;
        anotarVuelta(id, s.tiempo);
        avisar(id, 'vuelta', s.vuelta);
        if (s.vuelta === j.vueltas - 1 && !j.gente.some((o) => o !== c && o.vuelta >= s.vuelta)) { sonido.suena('ultima', 0.8, 1, 7); anunciar('Última vuelta', `Va primero ${quien(id).n}`); }
        break;
      case 'llega': {
        anotarVuelta(id, c!.mejor === null ? 1e9 : c!.mejor);
        avisar(id, 'llega', s.puesto);
        vista.festejo(c!.s, s.puesto === 1 ? 40 : 14);
        if (s.puesto === 1) anunciar(`¡Ganó ${quien(id).n}!`, '', 3400, 'gp-gano');
        if (id < BOT && primera < 0) primera = j.reloj;
        if (!j.gente.some((o) => o.id < BOT && !o.bot && o.llego === null) && todas < 0) todas = j.reloj;
        break;
      }
      case 'aviso': if (fase === 'juego') { todos('aviso'); const a = AVISOS[s.que](s.lado); anunciar(a[0], a[1], 2900, 'gp-ojo'); } break;
      case 'alienta': avisar(id, 'aliento'); anunciar(`${quien(s.de).n} alienta a ${quien(id).n}`, '', 1500, 'gp-chico'); break;
      case 'tira': avisar(id, 'goma'); anunciar(`${quien(s.de).n} le tiró una goma a ${quien(id).n}`, '', 1700, 'gp-chico'); break;
      default: break;
    }
  }
  function anotarVuelta(id: number, t: number): void { if (t < 1e8 && (!mejorVuelta || t < mejorVuelta.t)) mejorVuelta = { id, t }; }

  /** Con una sola persona corriendo, la pared es su parabrisas. */
  const solo = (): number | null => { const g = j.gente.filter((c) => c.id < BOT && !c.bot); return g.length === 1 && g[0].llego === null ? g[0].id : null; };

  // ───────────────────────── Los carteles ─────────────────────────

  let ultimoOrden = 0, htmlOrden: string | null = null;
  function carteles(ahora: number): void {
    const s = fase === 'sala';
    poster(s ? afiche({ circuito: ajuste.circuito, copa: ajuste.copa, vueltas: ajuste.vueltas, gente: sala.gente(), lider: sala.asientos.lider, auto, qr: sala.qr, record: marca() }) : null);
    if (fase === 'juego' && paso === 'corre' && !armando) {
      // El orden cambia todo el tiempo: contarlo cuatro veces por segundo alcanza y no toca la página de más.
      if (ahora - ultimoOrden > 250) { ultimoOrden = ahora; htmlOrden = enCarrera(j, quien, solo(), ajuste.copa ? numero : -1); }
      arriba(htmlOrden);
    } else { arriba(null); ultimoOrden = 0; }
    if (fase === 'juego' && j.fase === 'cuenta' && !armando) { const n = Math.ceil(-j.reloj); medio(`<div class="gp-numero" data-n="${n}"><b>${n}</b></div>`); }
    else if (fase === 'juego' && j.fase === 'corre' && j.reloj < 0.9) medio('<div class="gp-numero gp-ya"><b>¡Ya!</b></div>');
    else medio(cartel && ahora < cartel.hasta && fase === 'juego' && paso === 'corre' ? `<div class="gp-anuncio ${cartel.clase}"><b>${cartel.titulo}</b>${cartel.sub ? `<span>${cartel.sub}</span>` : ''}</div>` : null);
    tabla(paso === 'mesa' && fase === 'juego' ? tablaMedia(renglones, quien, j, ORDEN[numero + 1]) : null);
    final(fase === 'fin' && fin.premios ? cuadroFinal(ajuste.copa ? renglones.map((r) => r.id) : j.orden().map((c) => c.id), quien, fin.premios, j, ajuste.copa ? renglones : null, circuito, fin.record) : null);
  }

  // ───────────────────────── El cuadro ─────────────────────────

  const arcade = fitArcade(canvas, 'premio', (w, h) => vista.pintor.setSize(w, h, false));
  vista.pintor.setSize(canvas.width, canvas.height, false);
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  // Si el sistema le sacó la placa al juego, la forma segura de volver es armar todo de nuevo: la sala sigue viva.
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  function andarPaso(): void {
    if (fase === 'fin') return;
    if (fase === 'juego') {
      if (paso === 'mesa') {
        // Mientras se mira la tabla, siguen dando vueltas atrás.
        j.fase = 'corre';
        j.paso();
        j.sucesos.length = 0;
        espera -= PASO;
        if (espera <= 0) { numero++; void largar(ORDEN[numero]); }
        return;
      }
      if (j.fase === 'grilla') { if ((espera -= PASO) <= 0) j.largar(); return; }
      for (const c of j.gente) if (!c.bot) { const m = j.mandos.get(c.id)!, e = sala.asientos.entrada(c.id); m.giro = e.s; m.boton = e.b; }
    }
    const antes = j.fase;
    j.paso();
    for (const s of j.sucesos) suceso(s);
    j.sucesos.length = 0;
    if (fase !== 'juego') return;
    if (j.fase === 'cuenta') { const n = Math.ceil(-j.reloj); if (n !== cuenta && n > 0) { cuenta = n; sonido.suena('cuenta', 0.8, 1, 8); todos('cuenta', n); } }
    if (antes === 'cuenta' && j.fase === 'corre') { sonido.suena('ya', 1, 1, 8); todos('ya'); }
    // Nadie espera de más: cuando llegó toda la gente, o hace rato que llegó la primera, los demás quedan como vienen.
    if (j.fase === 'corre' && ((todas >= 0 && j.reloj - todas > YA_TODOS) || (primera >= 0 && j.reloj - primera > ESPERA))) j.cortar();
    if (j.fase === 'fin') cerrar();
  }

  void vista.preparar().then(async () => {
    if (document.fonts) await Promise.race([document.fonts.load('800 40px Archivo'), new Promise((ya) => setTimeout(ya, 2500))]);
    if (consulta.has('demo')) { ajuste.circuito = ORDEN.find((c) => c === consulta.get('c')) ?? ajuste.circuito; ajuste.vueltas = (Number(consulta.get('vueltas')) || 3) as Vueltas; }
    await preparar(ajuste.circuito);
    listo = true;
    mostrar();
    andar({
      esperando: () => fase !== 'juego',
      paso: () => { if (!armando) andarPaso(); },
      pintar(a, dt) {
        const ahora = performance.now();
        sala.latir(ahora);
        carteles(ahora);
        if (armando) return;
        const c = fase === 'fin' && podio ? podio : retrato(j, a * PASO), gente = (id: number) => id < BOT;
        vista.poner(c, dt);
        tv.encuadre(vista, fase === 'juego' && paso === 'mesa' ? 60 : 0, fase === 'sala' ? 15.5 : fase === 'fin' ? 17 : paso === 'mesa' ? 15 : 0);
        tv.poner(vista, c, dt, gente, fase === 'juego' ? solo() : null, fase === 'sala' ? 1e9 : j.vueltas * j.ruta.largo);
        if (fase === 'fin' && (festejo -= dt) <= 0) { festejo = 0.5; vista.festejo(9, 9); }
        vista.dibujar();
        // Treinta veces por segundo, si alguien lo está dibujando en su celular.
        if (fase === 'juego' && paso === 'corre' && ahora - mandado > 31 && sala.asientos.presentes().length) { mandado = ahora; sala.cuadro(escribir(c)); }
        sonido.ambiente(circuito, fase === 'sala' ? 0.26 : paso === 'mesa' || fase === 'fin' ? 0.3 : 0.42, fase === 'juego' && j.gente.some((o) => o.vuelta >= j.vueltas - 1) && j.fase === 'corre');
        sonido.marcha(fase === 'juego' && paso === 'corre' ? c : null, tv.foco, 1, ahora);
        if (fase === 'juego') sonido.cruce(j.sorpresa?.que === 'tren', ahora);
      },
    }, arcade);
    if (consulta.has('demo')) demostrar();
  }).catch((e) => {
    console.error(e);
    poster('<div class="gp-pie"><h1>Gran Premio</h1><p>No se pudo cargar el juego. Volvé atrás y entrá de nuevo.</p></div>');
  });

  /** Para mirar el juego sin celulares: `?demo&n=4&c=puna&t=20`. */
  function demostrar(): void {
    const que = consulta.get('demo'), n = Number(consulta.get('n') ?? 3), t = Number(consulta.get('t') ?? 0);
    Object.assign(window, { premio: { j: () => j, cerrar: () => { j.cortar(); cerrar(); }, tv, vista, sala, empezar } });
    // Con `?demo=real` juegan celulares de verdad, y solo quedan a mano los hilos para probar.
    if (que === 'real') return;
    sala.asientos.llegaron(Array.from({ length: n }, (_, i) => ({ id: i + 1, name: ['Vale', 'Sofi', 'Tomi', 'Lu', 'Nacho', 'Cami', 'Fede', 'Juli'][i], on: true })), Date.now());
    ajuste.copa = consulta.has('copa');
    mostrar();
    if (que === 'sala') return;
    empezar();
    const adelanta = () => {
      if (armando || !vista.mundo) { setTimeout(adelanta, 60); return; }
      // Los de mentira manejan como un vecino, pero cuentan como gente.
      espera = 0;
      j.gente.forEach((c) => { c.bot = true; });
      j.largar();
      for (let i = 0; i < (REGLAS.cuenta + t) * 60 && j.fase !== 'fin'; i++) { j.paso(); j.sucesos.length = 0; }
      if (consulta.has('uno')) j.gente.forEach((c) => { if (c.id === 1) { c.bot = false; } });
    };
    adelanta();
  }
}
