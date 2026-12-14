import { buildPads, padsOf } from './world/pads';
import { anotar, soltar } from './historial/compartir';
import { hex, tiempo, type Partida } from './historial/registro';
import * as THREE from 'three';
import { wallRenderer } from './render/meter';
import { isLegacyDevice } from './wall-resolution';
import './style.css';
import { mountSound } from './audio';
import { bakeLight } from './world/bake';
import { Marks } from './world/marks';
import { encodeFrame } from './net/frame';
import { beat, newCup, over, scoreRace, ROUNDS, type Cup, type Records } from './sim/cup';
import { mountHud } from './hud';
import { mountLobby } from './host/lobby';
import { mountMap } from './map';
import { Session } from './host/session';
import type { Command, Shared } from './net/protocol';
import { Race, TUNING, type RaceEvent } from './sim/race';
import { animate, bakeMatcap, buildCar, Fleet, nameTag, repaint, loadCarKits } from './world/car';
import { Puffs } from './world/spray';
import { buildTrack, curvature, place } from './world/track';
import { THEMES, liveriesOf } from './themes';

const NAMES = ['Vale', 'Tino', 'Maxi', 'Sofi', 'Nacho', 'Lu'];
/** Los autos que nadie maneja. */
const BOTS = ['Rayo', 'Tuerca', 'Nafta', 'Pistón', 'Bujía', 'Llanta', 'Cardán'];
/** Sin nadie conectado, la carrera de exhibición lleva esta cantidad de autos; la sala no pasa del segundo número. */
const MIN_CARS = 6, MAX_CARS = 8;
/** Cuánto se espera a los que faltan desde que llega el primero. */
const GRACE = 30;
/** Hasta dónde se abre la cámara de la maqueta para que entren todos los que manejan. */
const MAX_SPAN = 80;
const GRID_S = -14;

const query = new URLSearchParams(location.search);
const key = query.get('t') ?? 'puna';
/** Tres vueltas, salvo que la dirección pida otra cosa. */
const LAPS = Math.max(1, Math.min(9, Math.round(Number(query.get('vueltas'))) || 3));
const theme = THEMES[key] ?? THEMES.puna;
// Con [time] la carrera se adelanta sola hasta ese segundo y se dibuja un cuadro: sirve para capturas.
const frozen = query.has('time') ? Number(query.get('time')) : null;
const view = query.get('cam') ?? 'chase';
// Calidad alta: sombras, reflejos, resplandor y barniz en la pintura. La baja es la que apunta al proyector.
const fine = query.get('q') !== 'bajo';
// En la maqueta el primer auto se maneja con el teclado; con [demo] corren todos solos.
const demo = query.has('demo') || frozen !== null;
// Dentro del launcher la dirección trae el secreto de la sala: la pared pasa a ser el anfitrión.
const hash = new URLSearchParams(location.hash.slice(1));
const secret = hash.get('s');
const hosting = secret !== null;
/**
 * Con la sala abierta cada uno maneja desde su celular, y la pared pasa a ser la transmisión: una cámara de
 * espectador que corta de toma en toma. «cam=tele» la prende también en la maqueta.
 */
const directed = view === 'tele' || (hosting && view === 'chase');
const SHOTS = ['persecucion', 'costado', 'frente', 'aerea', 'grua'] as const;

document.querySelectorAll<HTMLAnchorElement>('#pick a').forEach((link) => {
  if (link.id === 'cam') link.href = `?t=${key}&cam=${view === 'tv' ? 'chase' : 'tv'}`;
  else if (link.getAttribute('href') === `?t=${key}`) link.classList.add('on');
});
if (frozen !== null || hosting) document.getElementById('pick')!.style.display = 'none';

const keys = new Set<string>();
addEventListener('keydown', (e) => keys.add(e.code));
addEventListener('keyup', (e) => keys.delete(e.code));

/**
 * Lo que la pared recuerda mientras la carrera está abierta, de una pista a la otra. Al cerrarla se olvida: un mal
 * momento del equipo no lo deja con menos nitidez para siempre.
 */
function recall(name: string): string | null {
  try { return sessionStorage.getItem(`carrera.${name}`); } catch { return null; }
}
function remember(name: string, value: string): void {
  try { sessionStorage.setItem(`carrera.${name}`, value); } catch { /* sin almacenamiento, no se recuerda */ }
}

/** Lo que la pared guarda para siempre, aunque se apague el proyector: los récords. */
function kept<T>(name: string, fallback: T): T {
  try { return (JSON.parse(localStorage.getItem(`carrera.${name}`) ?? 'null') as T | null) ?? fallback; } catch { return fallback; }
}
function keep(name: string, value: unknown): void {
  try { localStorage.setItem(`carrera.${name}`, JSON.stringify(value)); } catch { /* sin almacenamiento, no se guarda */ }
}

async function start(): Promise<void> {
  // El proyector arranca en su resolución real; si no llega a los cuadros, el medidor de abajo la va bajando.
  // Si este equipo ya tuvo que bajar la nitidez en esta pista, arranca ahí: no vuelve a tropezar buscándola en cada carrera.
  const legacy = isLegacyDevice();
  const remembered = Number(recall(`nitidez.${key}`)) || Infinity;
  const startScale = query.has('px') ? Number(query.get('px')) : Math.min(devicePixelRatio, legacy ? 1 : 1.5, remembered);
  // Los rótulos se pintan en texturas: la tipografía tiene que estar cargada antes.
  const [kits] = await Promise.all([loadCarKits(fine), document.fonts.load('800 64px Archivo'), document.fonts.load('500 16px "Geist Mono"')]);

  if (!fine && query.get('salida') !== 'srgb') {
    // La curva de salida exacta cuesta una potencia por canal en cada punto de la pantalla (medido en el proyector: unos
    // 3 ms por cuadro). La raíz cuadrada da casi la misma imagen por una fracción.
    THREE.ShaderChunk.colorspace_pars_fragment = THREE.ShaderChunk.colorspace_pars_fragment.replace(
      /vec4 sRGBTransferOETF[^}]*\}/, 'vec4 sRGBTransferOETF( in vec4 value ) { return vec4( sqrt( value.rgb * 1.12 ), value.a ); }');
  }
  const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('view') as HTMLCanvasElement, antialias: query.get('aa') === '1', precision: query.get('prec') === 'media' || (!query.has('prec') && legacy) ? 'mediump' : 'highp', powerPreference: 'high-performance' });
  renderer.setPixelRatio(startScale);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMappingExposure = theme.exposure;
  {
    // En el proyector no hay consola a mano: esta línea queda en el registro del equipo y dice con qué se está dibujando.
    const gl = renderer.getContext();
    const gpu = gl.getExtension('WEBGL_debug_renderer_info');
    console.info(`carrera: ${gl.getParameter(gl.VERSION)} · ${gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : 'gpu sin nombre'} · ${innerWidth}x${innerHeight} · calidad ${fine ? 'alta' : 'baja'}`);
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 6000);
  const track = buildTrack(theme.layout, theme.half);
  const world = theme.build({ scene, track, anisotropy: Math.min(fine ? 8 : 2, renderer.capabilities.getMaxAnisotropy()), fine });

  // Los reflejos de la pintura salen del mundo de verdad, fotografiado una vez desde la pista.
  const probe = new THREE.Object3D(), ahead = new THREE.Object3D();
  place(track, theme.start, 0, probe);
  probe.position.y += 1.6;
  scene.traverse((o) => { if (o.name === 'sky') o.position.copy(probe.position); });
  const pmrem = new THREE.PMREMGenerator(renderer);
  const surroundings = pmrem.fromScene(scene, 0, 0.3, 5000, { position: probe.position });
  pmrem.dispose();
  // En el proyector el reflejo por píxel es lo más caro del cuadro (medido: de 13 a 28 cuadros por segundo al sacarlo).
  // El entorno se fotografía igual, pero una sola vez sobre una esfera, y los autos toman el brillo de esa foto.
  const matcap = fine ? null : bakeMatcap(renderer, surroundings.texture, theme.night ?? false);
  if (fine) scene.environment = surroundings.texture; else surroundings.dispose();
  if (query.get('niebla') === '0') scene.fog = null;
  if (query.get('salida') === 'lineal') renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  if (!fine && query.get('luz') !== 'viva') bakeLight(scene);

  /** En las capturas de un instante fijo no hay nada que oír. */
  const sound = frozen !== null || query.get('sonido') === '0' ? null : mountSound();
  // Para inspeccionar la escena desde las herramientas del navegador mientras se mide.
  if (query.has('dbg')) (window as unknown as { dbg: unknown }).dbg = { scene, renderer, sound };

  const course = { length: track.length, half: track.half, wall: theme.wall, curvature: (s: number) => curvature(track, s), pads: padsOf(theme, track) };
  const padArt = buildPads(track, course.pads);
  scene.add(padArt.group);
  /** Los autos para elegir: los seis de la pista y dos más con otra pintura. */
  const liveries = liveriesOf(theme);
  /** Qué auto lleva cada lugar de la grilla. */
  let livery: number[] = [];
  const styleOf = (i: number) => liveries[livery[i] ?? i % liveries.length];
  // Perillas de medición: «sin=marcas,estela,modelos» apaga lo que se sumó último, para saber cuánto cuesta cada cosa.
  const knobs = new Set((query.get('sin') ?? '').split(','));
  const fleet = matcap ? new Fleet(kits, matcap, theme.night ?? false, liveries.some((look) => look.underglow !== undefined), 8) : null;
  if (fleet) scene.add(fleet.group);
  const showHud = query.get('hud') !== '0';
  const cars: THREE.Group[] = [];
  let counted = -1;
  const tags: THREE.Sprite[] = [];
  /** Quién maneja cada auto de la grilla: el número de jugador en la sala, o null si es un bot. */
  let grid: (number | null)[] = [];
  let names: string[] = [];
  let race!: Race;
  let hud: ReturnType<typeof mountHud> | null = null;

  /** Arma la grilla: una carrera nueva con un auto por cada uno, parados detrás de la línea. */
  function line(drivers: (number | null)[], labels: string[], looks: number[] = drivers.map((_, i) => i % liveries.length), shapes: number[] = drivers.map((_, i) => i % kits.length)): void {
    grid = drivers;
    names = labels;
    livery = looks;
    if (knobs.has('modelos')) shapes = shapes.map(() => 0);
    race = new Race(course, LAPS, grid.map((id) => id === null));
    while (cars.length > grid.length) scene.remove(cars.pop()!);
    grid.forEach((_, i) => {
      // El auto se arma de nuevo solo si cambió de modelo: el esqueleto (ejes, ruedas) es distinto en cada uno.
      if (cars[i]?.userData.model === shapes[i]) return;
      if (cars[i]) scene.remove(cars[i]);
      cars[i] = buildCar(kits[shapes[i]][0], styleOf(i), fine, theme.night ?? false, fleet !== null, shapes[i]);
      scene.add(cars[i]);
    });
    cars.forEach((car, i) => repaint(car, styleOf(i)));
    // Cada uno encuentra su auto por el nombre que lleva encima; los automáticos no llevan nada.
    for (const tag of tags.splice(0)) {
      tag.removeFromParent();
      tag.material.map?.dispose();
      tag.material.dispose();
    }
    grid.forEach((id, i) => {
      if (id === null) return;
      const tag = nameTag(names[i], styleOf(i).paint);
      cars[i].add(tag);
      tags.push(tag);
    });
    hud = showHud ? mountHud({ track: theme.name, laps: LAPS, cinta: theme.trail === undefined, players: grid.map((_, i) => ({ name: names[i], paint: styleOf(i).paint })) }) : null;
  }
  // En la maqueta el primer auto es del teclado (jugador 0) y el resto corre solo.
  line(theme.cars.map((_, i) => (demo || hosting || i > 0 ? null : 0)), hosting ? BOTS : NAMES);
  const dust = theme.spray ? new Puffs({ ...theme.spray, life: 0.9, rise: 1.2 }, 480) : null;
  const sparks = new Puffs({ color: 0xffb060, opacity: 1, size: 0.5, additive: true, life: 0.45, rise: -14 }, 240);
  (sparks.points.material as THREE.ShaderMaterial).uniforms.color.value.multiplyScalar(6);
  scene.add(sparks.points);
  if (dust) scene.add(dust.points);
  // El humo de las gomas al derrapar: claro de día, azulado bajo las luces de la noche.
  const smoke = new Puffs({ color: theme.night ? 0x9aa6c4 : 0xe6e0d6, opacity: theme.night ? 0.13 : 0.15, size: 2.6, additive: false, life: 0.7, rise: 1.6 }, 320);
  scene.add(smoke.points);

  const marks = knobs.has('marcas') ? null : new Marks();
  if (marks) scene.add(marks.mesh);
  if (fleet) fleet.trails = !knobs.has('estela');
  const across = new THREE.Vector3();

  const sun = fine ? world.sun : undefined;
  const range = world.shadowRange ?? 45;
  if (sun) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -range;
    sun.shadow.camera.right = sun.shadow.camera.top = range;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 700;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    scene.add(sun.target);
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && !(mesh.material as THREE.Material).transparent && o.name !== 'sky') mesh.receiveShadow = true;
    });
  }
  const sunDir = sun ? sun.position.clone().normalize() : null;

  if (fine) {
    const { mirror } = await import('./world/mirror');
    const pixels = renderer.getDrawingBufferSize(new THREE.Vector2()).multiplyScalar(0.5).floor();
    for (const { flat, y, look } of world.mirrors ?? []) scene.add(mirror(flat, y, pixels, { ...look, fog: scene.fog as THREE.FogExp2 }));
  }
  // El posprocesado solo se baja en calidad alta: el proyector no carga ni compila esa librería.
  const composer = fine ? (await import('./render/fx')).buildComposer(renderer, scene, camera, theme.grade, world.rays) : null;
  if (!composer) renderer.toneMapping = query.get('tone') === 'aces' ? THREE.ACESFilmicToneMapping : query.get('tone') === 'no' ? THREE.NoToneMapping : THREE.LinearToneMapping;

  // La estela del que va primero: una cinta apoyada en el asfalto, que se rehace cada cuadro.
  const TRAIL = 40;
  const trail = theme.trail === undefined ? null : new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: theme.trail, fog: false, side: THREE.DoubleSide }));
  if (trail) {
    trail.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((TRAIL + 1) * 6), 3));
    const index: number[] = [];
    for (let k = 0; k < TRAIL; k++) index.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
    trail.geometry.setIndex(index);
    trail.frustumCulled = false;
    scene.add(trail);
  }

  /** Lo que acompaña a la cámara. Se busca una vez: recorrer la escena entera en cada cuadro era trabajo tirado. */
  const skies: THREE.Object3D[] = [];
  scene.traverse((o) => { if (o.name === 'sky') skies.push(o); });
  let shake = 0, eye = GRID_S, eyeLane = 0, span = 0, fov = 60, clock = 0, snap = true;
  const at = new THREE.Vector3();

  // --- La sala: solo cuando la pared corre dentro del launcher ---
  let stage: Shared['phase'] = hosting ? 'lobby' : 'countdown';
  let results: Shared['results'] = [];
  let card: Partida | null = null;
  let resultPaint: number[] = [];
  let firstFinish = 0, sinceTold = 0, sinceFrame = 0;
  const buzz: number[] = [];
  const lobby = hosting ? mountLobby(hash.get('qr') ?? '') : null;
  /** El auto que eligió cada uno. Sobrevive al cambio de pista, que recarga la página. */
  const picks = new Map<number, number>((query.get('autos') ?? '').split('-').filter(Boolean).map((pair) => pair.split('.').map(Number) as [number, number]));
  /** Cuántos rivales automáticos quiere el que lidera. También sobrevive al cambio de pista. */
  let bots = Math.min(MAX_CARS - 1, Math.max(0, Number(query.get('bots') ?? 2) || 0));
  const paintOf = (id: number) => liveries[picks.get(id) ?? -1]?.paint ?? 0x6b6862;
  /** El modelo que eligió cada uno. También sobrevive al cambio de pista. */
  const shapes = new Map<number, number>((query.get('modelos') ?? '').split('-').filter(Boolean).map((pair) => pair.split('.').map(Number) as [number, number]));
  const shapeOf = (id: number) => Math.min(kits.length - 1, shapes.get(id) ?? 0);
  /** El campeonato sobrevive al cambio de pista, pero no a cerrar la carrera. Uno ya terminado no se retoma. */
  let cup: Cup = ((saved: Cup | null) => (saved && !over(saved) ? saved : newCup(saved?.rounds ?? 3)))(JSON.parse(recall('copa') ?? 'null'));
  const saveCup = (next: Cup) => remember('copa', JSON.stringify((cup = next)));
  /** Los récords son de cada pista con su cantidad de vueltas. El número cambia si cambia la física: no se comparan. */
  const recordsKey = `records-1.${theme.name}.${LAPS}`;
  let records = kept<Records>(recordsKey, { lap: null, race: null });
  let fresh: { byLap: number | null; byRace: number | null } = { byLap: null, byRace: null };

  function share(): void {
    if (!session) return;
    const leadName = session.seats.find((seat) => seat.id === session!.lead)?.name ?? null;
    session.share({
      phase: stage, track: theme.name, laps: LAPS, bots, room: MAX_CARS - Math.min(MAX_CARS, session.seats.filter((seat) => seat.on).length), lead: session.lead, results, card, cup, record: { ...records, ...fresh }, secure: Number(hash.get('tls')) || 0,
      players: session.seats.map((seat) => ({ id: seat.id, name: seat.name, paint: paintOf(seat.id), model: shapeOf(seat.id), on: seat.on, boss: seat.boss === true })),
      cars: grid.map((id, i) => ({ id, name: names[i], look: livery[i], model: cars[i].userData.model as number })),
      racing: stage === 'lobby' ? [] : grid.filter((id): id is number => id !== null),
    });
    const waiting = stage === 'lobby' || stage === 'results';
    hud?.show(!waiting);
    if (!waiting) return lobby?.hide();
    lobby?.show({
      track: theme.name, laps: LAPS, lead: leadName, bots: grid.filter((id) => id === null).length,
      players: session.seats.map((seat) => ({ name: seat.name, paint: paintOf(seat.id), on: seat.on })),
      results: stage === 'results' ? results.map((r, i) => ({
        name: r.name, time: r.time, best: r.best, paint: resultPaint[i], record: r.id !== null && r.id === fresh.byLap,
        gain: cup.rounds > 1 && r.id !== null ? cup.table.find((row) => row.id === r.id)?.last ?? null : null,
      })) : null,
      cup: cup.rounds > 1 ? { rounds: cup.rounds, done: cup.done, over: over(cup), table: cup.table.map((row) => ({ name: row.name, points: row.points, paint: paintOf(row.id) })) } : null,
      points: session.seats.map((seat) => (cup.rounds > 1 && cup.done > 0 ? cup.table.find((row) => row.id === seat.id)?.points ?? 0 : null)),
      record: records.lap,
    });
  }

  /** Sienta en la grilla a los que están conectados y completa con bots. */
  function seat(): void {
    const seats = session!.seats.filter((s) => s.on).slice(0, MAX_CARS);
    const fill = seats.length ? Math.min(bots, MAX_CARS - seats.length) : MIN_CARS;
    // Cada uno con el auto que eligió si sigue libre, o el primero que quede; los bots, con lo que sobra.
    const free = liveries.map((_, k) => k);
    const take = (wanted?: number) => free.splice(Math.max(0, free.indexOf(wanted ?? -1)), 1)[0];
    for (const s of seats) picks.set(s.id, take(picks.get(s.id)));
    line([...seats.map((s) => s.id), ...Array<null>(fill).fill(null)], [...seats.map((s) => s.name), ...BOTS.slice(0, fill)], [...seats.map((s) => picks.get(s.id)!), ...Array.from({ length: fill }, () => take())],
      // Los automáticos se reparten entre los modelos, para que la grilla no sea toda igual.
      [...seats.map((s) => shapeOf(s.id)), ...Array.from({ length: fill }, (_, k) => k % kits.length)]);
    snap = true;
  }

  function launch(): void {
    if (stage !== 'lobby') return;
    stage = 'countdown';
    card = null;
    soltar();
    results = [];
    firstFinish = 0;
    snap = true;
    race.start();
    share();
  }

  function toLobby(): void {
    stage = 'lobby';
    card = null;
    soltar();
    results = [];
    fresh = { byLap: null, byRace: null };
    // Después de la tabla final, el campeonato siguiente arranca de cero.
    if (over(cup)) saveCup(newCup(cup.rounds));
    seat();
    share();
  }

  /** El auto de al lado, salteando los que ya tienen dueño. */
  function otherCar(id: number, step: number): void {
    const seats = session!.seats.filter((s) => s.on).slice(0, MAX_CARS);
    if (stage !== 'lobby' || !seats.some((s) => s.id === id)) return;
    const taken = new Set(seats.filter((s) => s.id !== id).map((s) => picks.get(s.id)));
    let next = picks.get(id) ?? 0;
    do next = (next + step + liveries.length) % liveries.length; while (taken.has(next));
    picks.set(id, next);
    seat();
    share();
  }

  /** Otra pista es otra página: el mundo anterior se suelta entero, que en un equipo con poca memoria importa. */
  function otherTrack(step: number, laps = LAPS): void {
    if (stage !== 'lobby' && stage !== 'results') return;
    const all = Object.keys(THEMES);
    query.set('vueltas', String(Math.max(1, Math.min(9, laps))));
    if (session?.handed != null) query.set('mando', String(session.handed)); else query.delete('mando');
    query.set('bots', String(bots));
    query.set('autos', [...picks].map(([id, look]) => `${id}.${look}`).join('-'));
    query.set('modelos', [...shapes].map(([id, shape]) => `${id}.${shape}`).join('-'));
    query.set('t', all[(all.indexOf(THEMES[key] ? key : 'puna') + step + all.length) % all.length]);
    location.replace(`?${query.toString()}${location.hash}`);
  }

  function obey(command: Command, from: number | null = null): void {
    if (command.a === 'track') otherTrack(command.d);
    // Las vueltas cambian la carrera entera (y sus récords): se arma de nuevo, como al cambiar de pista.
    else if (command.a === 'laps') { if (LAPS + command.d >= 1 && LAPS + command.d <= 9) otherTrack(0, LAPS + (command.d === -1 ? -1 : 1)); }
    else if (command.a === 'restart') {
      if (stage !== 'lobby') toLobby();
      launch();
    }
    else if (command.a === 'close') (window as unknown as { CarreraHost?: { exit?(): void } }).CarreraHost?.exit?.();
    else if (command.a === 'kick') { if (typeof command.id === 'number' && command.id !== from) session?.drop(command.id); }
    else if (command.a === 'lead') {
      if (!session || !session.seats.some((s) => s.id === command.id && s.on)) return;
      session.handed = command.id;
      share();
    }
    else if (command.a === 'bots') {
      if (stage !== 'lobby') return;
      const room = MAX_CARS - Math.min(MAX_CARS, session!.seats.filter((s) => s.on).length);
      bots = Math.max(0, Math.min(room, bots) + (command.d === -1 ? -1 : 1));
      bots = Math.min(room, bots);
      seat();
      share();
    }
    else if (command.a === 'rounds') {
      // La cantidad de carreras se elige antes de la primera: después, la tabla ya está corriendo.
      if (stage !== 'lobby' || cup.done > 0) return;
      const at = Math.max(0, ROUNDS.indexOf(cup.rounds)) + (command.d === -1 ? -1 : 1);
      saveCup(newCup(ROUNDS[Math.max(0, Math.min(ROUNDS.length - 1, at))]));
      share();
    }
    else if (command.a === 'cup') {
      if (stage !== 'lobby') return;
      saveCup(newCup(cup.rounds));
      share();
    }
    else if (command.a === 'start') launch();
    // Volver a la sala se puede en cualquier momento: la carrera que se estaba corriendo no cuenta.
    else if (stage !== 'lobby') toLobby();
  }

  const session = hosting ? new Session(secret, {
    roster() {
      if (stage === 'lobby') seat();
      // En plena carrera, el auto del que se cayó lo lleva un bot hasta que vuelva.
      else grid.forEach((id, i) => { race.cars[i].bot = id === null || !session!.seats.some((s) => s.id === id && s.on); });
      share();
    },
    command(from, command) {
      if (command.a === 'car') otherCar(from, command.d === -1 ? -1 : 1);
      else if (command.a === 'model') {
        // El modelo no es exclusivo: dos pueden manejar el mismo, los distingue la pintura.
        if (stage !== 'lobby') return;
        shapes.set(from, (shapeOf(from) + (command.d === -1 ? -1 : 1) + kits.length) % kits.length);
        seat();
        share();
      }
      else if (session!.rules(from)) obey(command, from);
    },
  }) : null;
  if (session && query.has('mando')) session.handed = Number(query.get('mando'));
  if (hosting) {
    // El control remoto del proyector también maneja la sala.
    const remote = (key: string) => {
      sound?.wake();
      if (key === 'left' || key === 'right') otherTrack(key === 'left' ? -1 : 1);
      // En plena carrera OK no hace nada: un toque de más en el control no la corta.
      else if (key === 'ok' && stage === 'lobby') obey({ a: 'start' });
      else if (key === 'ok' && stage === 'results') obey({ a: 'lobby' });
    };
    // En el proyector las teclas las manda el launcher; en una notebook, el teclado.
    (window as unknown as { carreraKey: typeof remote }).carreraKey = remote;
    addEventListener('keydown', (e) => remote(e.code === 'ArrowLeft' ? 'left' : e.code === 'ArrowRight' ? 'right' : e.code === 'Enter' || e.code === 'NumpadEnter' ? 'ok' : ''));
    share();
  }

  /** Lo de la sala que pasa cuadro a cuadro: volantes que entran, la carrera que termina, y el aviso a cada celular. */
  function host(events: RaceEvent[], order: number[], dt: number): void {
    for (const event of events) {
      if (event.type === 'finish' && firstFinish === 0) firstFinish = race.clock;
      if (event.type === 'wall' || event.type === 'hit') buzz[event.car] = Math.max(buzz[event.car] ?? 0, Math.min(1, event.force));
      // La plataforma y la caída de un salto también se sienten en la mano.
      if (event.type === 'pad') buzz[event.car] = Math.max(buzz[event.car] ?? 0, 0.3);
      if (event.type === 'land') buzz[event.car] = Math.max(buzz[event.car] ?? 0, 0.25 + event.force * 0.4);
    }
    if (stage === 'countdown' && race.phase !== 'countdown') stage = 'race';
    if (stage === 'race') {
      const humansIn = grid.every((id, i) => id === null || race.cars[i].bot || race.cars[i].finished !== null);
      if (race.phase === 'done' || (firstFinish > 0 && race.clock - firstFinish > (humansIn ? 3 : GRACE))) {
        stage = 'results';
        results = order.map((i) => ({ id: grid[i], name: names[i], time: race.cars[i].finished, best: race.cars[i].best }));
        resultPaint = order.map((i) => styleOf(i).paint);
        // Una carrera de exhibición, sin jugadores, no mueve ni la tabla ni los récords.
        if (results.some((r) => r.id !== null)) {
          const beaten = beat(records, results);
          fresh = { byLap: beaten.lap, byRace: beaten.race };
          if (fresh.byLap !== null || fresh.byRace !== null) keep(recordsKey, (records = beaten.records));
          if (cup.rounds > 1) saveCup(scoreRace(cup, results));
          const ganador = results[0].time;
          card = anotar({
            cuando: Date.now(), juego: 'carrera', detalle: `${theme.name} · ${LAPS === 1 ? '1 vuelta' : `${LAPS} vueltas`}`, coop: false,
            filas: results.map((r, i) => ({
              nombre: r.name, color: hex(resultPaint[i]), puesto: i + 1, bot: r.id === null,
              valor: r.time === null ? 'No llegó' : i === 0 || ganador === null ? tiempo(r.time) : `+${(r.time - ganador).toFixed(1)} s`,
            })),
            datos: [['Pista', theme.name], ['Vueltas', String(LAPS)], ['Mejor vuelta', ((b: number[]) => (b.length ? tiempo(Math.min(...b)) : '—'))(results.map((r) => r.best).filter((b): b is number => b !== null))]],
            marca: ganador !== null && results[0].id !== null ? { etiqueta: 'Mejor carrera', valor: ganador, texto: tiempo(ganador), menorEsMejor: true } : undefined,
          });
        }
      }
    }
    share();
    // Treinta veces por segundo, la carrera entera para que cada celular la dibuje desde su auto. En la sala alcanza
    // con dos: los autos están quietos en la grilla y cada celular muestra el suyo.
    sinceFrame += dt;
    if (sinceFrame >= (stage === 'lobby' ? 0.5 : 0.033)) {
      sinceFrame = 0;
      session!.stream(encodeFrame({ clock: race.clock, cars: race.cars.map((car) => ({ s: car.s, d: car.d, heading: car.yaw + car.slip, steer: car.steer - car.slip * 1.5, v: car.v, boosting: car.boosting, braking: car.braking || car.lifting, drifting: car.drifting, offTrack: car.offTrack, air: car.air, surge: car.surge > 0 })) }));
    }
    sinceTold += dt;
    if (sinceTold < 0.1 || stage === 'lobby') return;
    sinceTold = 0;
    grid.forEach((id, i) => {
      if (id === null || race.cars[i].bot) return;
      const car = race.cars[i];
      session!.tell(id, { place: order.indexOf(i) + 1, of: grid.length, lap: car.lap, nitro: Math.round(car.nitro * 100) / 100, speed: Math.round(car.v * 3.6), off: car.offTrack, plus: car.air > 0 ? 'aire' : car.surge > 0 ? 'boost' : car.draft > 0.5 ? 'rebufo' : car.flow >= 1 ? 'ritmo' : '', buzz: buzz[i] ?? 0 });
      buzz[i] = 0;
    });
  }

  function react(events: RaceEvent[], focus: number): void {
    for (const event of events) {
      if (event.type !== 'wall' && event.type !== 'hit') continue;
      const car = race.cars[event.car];
      // Las chispas saltan del lado del golpe, hacia atrás y hacia arriba.
      const side = event.type === 'wall' ? Math.sign(car.d) : Math.sign(race.cars[event.other].d - car.d) || 1;
      place(track, car.s, car.d + side * 1.05, probe);
      for (let k = 0; k < 6 + event.force * 22; k++) sparks.emit(at.copy(probe.position).setY(probe.position.y + 0.35), 0, 3 + event.force * 4, 0, 7 + event.force * 8);
      if (event.type === 'hit' && event.other === focus) shake = Math.max(shake, 0.25 + event.force * 0.6);
    }
  }

  /** La transmisión: qué toma está al aire, cuánto le queda, a quién sigue, y dónde quedó plantada la cámara de costado. */
  let shot = 0, shotLeft = 0, subject = 0, camS = 0, camSide = 1, turn = 0;
  function direct(order: number[], dt: number): number {
    shotLeft -= dt;
    const passed = SHOTS[shot] === 'costado' && subject < race.cars.length && race.cars[subject].s > camS + 38;
    if (shotLeft > 0 && !passed && subject < race.cars.length) return subject;
    // La transmisión es de los que manejan. Se busca la pelea más apretada en la que haya alguno y se sigue al que
    // viene de atrás: adelante suyo queda el que quiere pasar. Sin peleas, se va pasando de un jugador al siguiente.
    const running = order.filter((i) => race.cars[i].finished === null);
    const people = running.filter((i) => grid[i] !== null);
    let pick = people.length ? people[turn++ % people.length] : running[0] ?? order[0], gap = 22;
    for (let k = 1; k < running.length; k++) {
      if (people.length && grid[running[k]] === null && grid[running[k - 1]] === null) continue;
      const close = race.cars[running[k - 1]].s - race.cars[running[k]].s;
      // Si el de atrás es automático, la cámara se queda con el jugador que lo tiene encima.
      const who = grid[running[k]] !== null || !people.length ? running[k] : running[k - 1];
      if (close < gap && who !== subject) { gap = close; pick = who; }
    }
    subject = pick;
    shot = (shot + 1 + (Math.random() < 0.35 ? 1 : 0)) % SHOTS.length;
    shotLeft = 5 + Math.random() * 3;
    camS = race.cars[subject].s + 70;
    camSide = Math.random() < 0.5 ? -1 : 1;
    snap = true;
    return subject;
  }

  if (query.has('dbg')) (window as unknown as { dbg: { air?: unknown } }).dbg.air = () => ({ shot: SHOTS[shot], left: shotLeft, subject, name: names[subject], grid, order: race.order() });
  const drawMap = hosting || query.has('mapa') ? (() => {
    const canvas = document.createElement('canvas');
    canvas.id = 'map';
    document.body.appendChild(canvas);
    const paint = mountMap(canvas, track, undefined, course.pads);
    return (on: boolean) => {
      canvas.style.display = on ? 'block' : 'none';
      if (on) paint(race.cars.map((car, i) => ({ s: car.s, d: car.d, color: `#${styleOf(i).paint.toString(16).padStart(6, '0')}`, me: grid[i] !== null })));
    };
  })() : null;
  let sinceMap = 0;

  function frame(dt: number, draw = true): void {
    if (session) grid.forEach((id, i) => { if (id !== null && !race.cars[i].bot) Object.assign(race.inputs[i], session.input(id)); });
    else if (!demo) {
      const input = race.inputs[0];
      input.steer = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0);
      input.brake = keys.has('ArrowDown') || keys.has('Space');
      input.nitro = keys.has('ArrowUp') || keys.has('ShiftLeft');
      input.drift = keys.has('KeyX') || keys.has('ControlLeft');
    }
    // A quiénes sigue la cámara: a los que manejan. Si no maneja nadie, al segundo, que siempre tiene a quién pasar.
    let watched = grid.map((id, i) => (id !== null && !race.cars[i].bot ? i : -1)).filter((i) => i >= 0);
    if (!watched.length) watched = [race.order()[Math.min(1, grid.length - 1)]];
    const events = race.advance(dt);
    const order = race.order();
    const front = Math.max(...watched.map((i) => race.cars[i].s));
    // Los que quedaron demasiado atrás salen de cuadro: la cámara se queda con el grupo de adelante.
    const onAir = directed && stage !== 'lobby';
    const inShot = onAir ? [direct(order, dt)] : watched.filter((i) => race.cars[i].s >= front - MAX_SPAN);
    // Lo que se oye: en la transmisión, el auto que está al aire y los dos que tiene más cerca.
    const heard = onAir ? order.slice().sort((a, b) => Math.abs(race.cars[a].s - race.cars[inShot[0]].s) - Math.abs(race.cars[b].s - race.cars[inShot[0]].s)).slice(0, 3) : inShot;
    const back = Math.min(...inShot.map((i) => race.cars[i].s));
    const focus = inShot.reduce((a, b) => (race.cars[b].s > race.cars[a].s ? b : a));
    for (const event of events) if ((event.type === 'wall' || event.type === 'hit') && inShot.includes(event.car)) shake = Math.max(shake, 0.25 + event.force * 0.6);
    react(events, focus);
    if (session) host(events, order, dt);
    if (sound) {
      for (const event of events) {
        if (event.type === 'wall' && heard.includes(event.car)) sound.crash(event.force);
        else if (event.type === 'hit' && (heard.includes(event.car) || heard.includes(event.other))) sound.crash(event.force);
        else if (event.type === 'lap' && heard.includes(event.car)) sound.lap();
        else if (event.type === 'pad' && heard.includes(event.car)) sound.pad();
        else if (event.type === 'land' && heard.includes(event.car)) sound.land(event.force);
        else if (event.type === 'finish' && watched.includes(event.car)) sound.finish();
      }
      // Un tono por cada segundo de la cuenta regresiva y otro, más agudo, al largar.
      const count = race.phase === 'countdown' ? Math.ceil(-race.clock) : race.phase === 'race' ? 0 : -1;
      if (count !== counted) {
        if (count > 0) sound.count(false); else if (count === 0 && counted > 0) sound.count(true);
        counted = count;
      }
      sound.update(heard.map((i) => race.cars[i]), dt, race.phase === 'countdown' || race.phase === 'race');
    }
    clock += dt;
    padArt.tick(dt);

    cars.forEach((mesh, i) => {
      const car = race.cars[i];
      place(track, car.s, car.d, mesh);
      // En un salto el auto sube, levanta la trompa al despegar y la baja al caer.
      if (car.air > 0) {
        mesh.position.y += car.air;
        mesh.rotateX(Math.max(-0.22, Math.min(0.22, -car.rise * 0.03)));
      }
      // Derrapando, la cola se cruza y las ruedas de adelante apuntan para el otro lado.
      mesh.rotateY(car.yaw + car.slip);
      animate(mesh, { metres: car.s, steer: car.steer - car.slip * 1.5, speed: car.v, boosting: car.boosting, braking: car.braking || car.lifting, time: clock, rough: car.offTrack });
      // Las ruedas traseras levantan polvo o agua: más cuanto más rápido, y mucho más fuera del asfalto.
      if (dust && car.v > 12 && Math.random() < (car.offTrack ? 1 : car.v / 140)) {
        place(track, car.s - 1.9, car.d + (Math.random() < 0.5 ? -0.85 : 0.85), probe);
        dust.emit(at.copy(probe.position).setY(probe.position.y + 0.15), 0, 0.6, 0, car.offTrack ? 3 : 1.4);
      }
      // Derrapando o clavando los frenos, las ruedas de atrás dejan su huella en el asfalto.
      const marking = !car.offTrack && (car.drifting || (car.braking && car.v > 25));
      [-0.85, 0.85].forEach((side, w) => {
        if (!marks) return;
        if (!marking) return marks.lay(i * 2 + w, null);
        place(track, car.s - 1.7, car.d + side - Math.sin(car.slip) * 1.7, probe);
        marks.lay(i * 2 + w, at.copy(probe.position).setY(probe.position.y + 0.03), across.set(1, 0, 0).applyQuaternion(probe.quaternion));
      });
      // El humo sale de las dos ruedas de atrás, por tiempo y no por cuadro: a 30 cuadros no es la mitad de humo.
      if (car.drifting) for (const side of [-0.85, 0.85]) {
        if (Math.random() > dt * 26 * Math.min(1, Math.abs(car.slip) * 4)) continue;
        place(track, car.s - 1.7, car.d + side - Math.sin(car.slip) * 1.7, probe);
        smoke.emit(at.copy(probe.position).setY(probe.position.y + 0.2), 0, 0.8, 0, 1.2);
      }
    });
    
    smoke.update(dt);
    dust?.update(dt);
    sparks.update(dt);

    const lead = race.cars[order[0]], me = race.cars[focus];
    if (trail) {
      const p = trail.geometry.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k <= TRAIL; k++) {
        for (const side of [0, 1]) {
          place(track, lead.s - 2.2 - k * 2, lead.d + (side ? -1.1 : 1.1), probe);
          p.setXYZ(k * 2 + side, probe.position.x, probe.position.y + 0.035, probe.position.z);
        }
      }
      p.needsUpdate = true;
    }

    // La cámara sigue al auto con un poco de retraso, se abre con la velocidad y tiembla con los golpes.
    const cut = frozen !== null || snap;
    snap = false;
    const ease = Math.min(1, dt * 6);
    const lane = inShot.reduce((sum, i) => sum + race.cars[i].d, 0) / inShot.length;
    eye += ((stage === 'lobby' ? GRID_S : back) - eye) * (cut ? 1 : Math.min(1, dt * 10));
    eyeLane += (lane - eyeLane) * (cut ? 1 : ease);
    span += (front - back - span) * (cut ? 1 : Math.min(1, dt * 2.5));
    let wide = stage === 'lobby' ? 44 : view === 'tv' ? 30 : view === 'foto' ? 38 : 58 + (me.v / TUNING.topSpeed) * 8 + (me.boosting ? 7 : 0);
    shake = Math.max(0, shake - dt * 1.8);
    if (stage === 'lobby') {
      // En la sala la cámara da vueltas despacio alrededor de la grilla: cada uno ve aparecer su auto.
      const turn = clock * 0.11;
      place(track, GRID_S + Math.cos(turn) * 17, Math.sin(turn) * (track.half - 1.6), probe);
      place(track, GRID_S, 0, ahead);
      camera.position.set(probe.position.x, probe.position.y + 2 + Math.sin(turn * 0.7) * 0.5, probe.position.z);
      camera.lookAt(ahead.position.x, ahead.position.y + 0.6, ahead.position.z);
    } else if (directed) {
      const car = cars[focus], kind = race.phase === 'countdown' ? 'largada' : SHOTS[shot];
      if (kind === 'largada') {
        // Antes de largar, de frente a la grilla y subiendo despacio.
        place(track, GRID_S + 24, 0, probe);
        place(track, GRID_S + 9, 0, ahead);
        camera.position.copy(probe.position).setY(probe.position.y + 4.2 + Math.max(0, race.clock + TUNING.countdown) * 0.5);
        camera.lookAt(ahead.position.x, ahead.position.y + 0.2, ahead.position.z);
        wide = 40;
      } else if (kind === 'costado') {
        // Plantada al borde de la pista: ve venir al auto, lo sigue con la lente y lo deja pasar.
        place(track, camS, camSide * (track.half - 0.7), probe);
        camera.position.copy(probe.position).setY(probe.position.y + 3.4);
        camera.lookAt(car.position.x, car.position.y + 0.5, car.position.z);
        wide = Math.max(10, Math.min(46, (2 * Math.atan(5 / Math.max(1, camera.position.distanceTo(car.position))) * 180) / Math.PI));
      } else if (kind === 'frente') {
        // Baja y por delante, mirando hacia atrás: el auto se viene encima.
        place(track, eye + 12.5, eyeLane + camSide * 2.4, probe);
        camera.position.copy(probe.position).setY(probe.position.y + 1.1);
        camera.lookAt(car.position.x, car.position.y + 0.55, car.position.z);
        wide = 42;
      } else if (kind === 'aerea') {
        place(track, eye - 20, eyeLane * 0.5, probe);
        place(track, eye + 12, eyeLane * 0.5, ahead);
        camera.position.copy(probe.position).setY(probe.position.y + 22);
        camera.lookAt(ahead.position);
        wide = 46;
      } else if (kind === 'grua') {
        place(track, eye + 44, -track.half + 0.6, probe);
        camera.position.copy(probe.position).setY(probe.position.y + 6.2);
        camera.lookAt(car.position);
        wide = 22;
      } else {
        place(track, eye - 7.2, eyeLane * 0.85, probe);
        place(track, eye + 16, eyeLane * 0.4, ahead);
        camera.position.set(probe.position.x + (Math.random() - 0.5) * shake * 0.5, probe.position.y + 1.9 + (Math.random() - 0.5) * shake * 0.5, probe.position.z);
        camera.lookAt(ahead.position.x, ahead.position.y + 0.8, ahead.position.z);
      }
    } else if (view === 'tv') {
      // Una grúa sobre el borde de la pista: nada del costado se le cruza por delante.
      place(track, eye + 44, -track.half + 0.6, probe);
      camera.position.set(probe.position.x, probe.position.y + 6.2, probe.position.z);
      camera.lookAt(cars[focus].position);
    } else if (view === 'foto') {
      // De cerca y a la altura del auto, para juzgar el modelo y la pintura.
      place(track, eye - 5.2, eyeLane - 4.4, probe);
      camera.position.set(probe.position.x, probe.position.y + 1.25, probe.position.z);
      camera.lookAt(cars[focus].position.x, cars[focus].position.y + 0.6, cars[focus].position.z);
    } else {
      // Con varios manejando, la cámara retrocede y sube lo que haga falta para que entren todos.
      place(track, eye - 7.4 - span * 0.3, eyeLane * 0.85, probe);
      place(track, eye + span * 0.6 + 18, eyeLane * 0.35, ahead);
      camera.position.set(probe.position.x + (Math.random() - 0.5) * shake * 0.5, probe.position.y + 2.25 + span * 0.2 + (Math.random() - 0.5) * shake * 0.5, probe.position.z);
      camera.lookAt(ahead.position.x, ahead.position.y + 0.8, ahead.position.z);
    }
    const prevFov = fov;
    fov += (wide - fov) * (cut ? 1 : ease);
    const fovChanged = Math.abs(fov - prevFov) > 0.01;
    if (fovChanged) {
      camera.fov = fov;
      // Los carteles miden lo mismo en la pantalla con cualquier lente: sin esto, una toma cerrada los agranda.
      const lens = Math.tan((fov * Math.PI) / 360) / Math.tan(Math.PI / 6);
      for (const tag of tags) tag.scale.set((tag.userData.wide as number) * lens, (tag.userData.tall as number) * lens, 1);
    }
    if (drawMap && (sinceMap += dt) >= 0.066) {
      sinceMap = 0;
      drawMap(stage === 'race' || stage === 'countdown');
    }
    // En la sala el código ocupa la izquierda: la imagen se corre para que la grilla quede en lo que se ve.
    const waiting = hosting && (stage === 'lobby' || stage === 'results');
    let projDirty = fovChanged || viewDirty;
    if (waiting !== lastWaiting || (waiting && viewDirty)) {
      lastWaiting = waiting;
      if (waiting) camera.setViewOffset(viewW, viewH, -viewH * 0.23, 0, viewW, viewH);
      else if (camera.view) camera.clearViewOffset();
      projDirty = true;
    }
    if (projDirty) {
      viewDirty = false;
      camera.updateProjectionMatrix();
    }
    if (sun && sunDir) {
      // Las sombras acompañan al pelotón: la luz se para siempre a la misma distancia de él.
      place(track, eye + 14, 0, probe);
      sun.target.position.copy(probe.position);
      sun.position.copy(probe.position).addScaledVector(sunDir, 300);
    }
    for (const dome of skies) dome.position.copy(camera.position);
    if (hud) {
      for (let i = 0; i < race.cars.length; i++) {
        const car = race.cars[i];
        hudGap[i] = (lead.s - car.s) / Math.max(20, car.v);
        hudNitro[i] = car.nitro;
      }
      hudGap.length = race.cars.length;
      hudNitro.length = race.cars.length;
      hud.update({ order, lap: me.lap, clock: race.clock, done: race.phase === 'done', gap: hudGap, nitro: hudNitro });
    }
    if (!draw) return;
    camera.updateMatrixWorld();
    fleet?.sync(cars, camera);
    if (composer) composer.render(); else renderer.render(scene, camera);
  }

  let viewW = innerWidth, viewH = innerHeight, viewDirty = true, lastWaiting = false;
  const hudGap: number[] = [], hudNitro: number[] = [];
  function resize(): void {
    viewW = innerWidth;
    viewH = innerHeight;
    viewDirty = true;
    renderer.setSize(viewW, viewH, false);
    composer?.setSize(viewW, viewH);
    camera.aspect = viewW / viewH;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // Si el equipo pierde el contexto gráfico, se empieza de nuevo: la sala sigue en el launcher.
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 500); });

  if (!hosting) race.start();
  if (frozen !== null) {
    // Se corre sin dibujar hasta el segundo pedido, y los últimos cuadros con efectos para que haya polvo y chispas.
    race.advance(0);
    for (let t = -TUNING.countdown; t < frozen - 1; t += 1 / 60) race.advance(1 / 60);
    renderer.info.autoReset = false;
    for (let k = 0; k < 60; k++) frame(1 / 60, k === 59);
    document.title = `listo ${renderer.info.render.calls} ${renderer.info.render.triangles}`;
  } else {
    // En calidad baja, si no alcanza, se dibuja con menos puntos antes que con menos cuadros.
    const meter = query.has('fps') ? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fps' })) : null;
    let last = performance.now(), frames = 0, since = last, scale = startScale, settled = false, slow = 0;
    // Perillas de medición: «sin=autos,mundo,cielo» apaga partes de la escena y «fin» espera a la GPU para saber cuánto tarda de verdad.
    const off = new Set((query.get('sin') ?? '').split(','));
    if (off.size > 1 || !off.has('')) for (const o of scene.children) {
      const kind = o === fleet?.group || cars.includes(o as THREE.Group) ? 'autos' : o.name === 'sky' ? 'cielo' : (o as THREE.Light).isLight ? 'luz' : 'mundo';
      if (off.has(kind)) o.visible = false;
    }
    const gl = renderer.getContext(), pixel = new Uint8Array(4), wait = query.has('fin');
    let cpu = 0, gpu = 0;
    const shouldDraw = wallRenderer(() => !meter);
    renderer.setAnimationLoop(() => {
      const now = performance.now();
      const idle = hosting && stage === 'lobby' && !meter && !wait;
      frame(Math.min(0.1, (now - last) / 1000), shouldDraw(now, idle));
      last = now;
      const drawn = performance.now();
      if (wait) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      cpu += drawn - now;
      gpu += performance.now() - drawn;
      if (++frames < 90) return;
      const fps = (frames * 1000) / (now - since);
      frames = 0;
      since = now;
      // La primera tanda incluye la carga; recién después el número dice algo.
      // Primero la fluidez: se baja la nitidez si no llega a 56, pero por debajo de la mitad de la pantalla solo si va
      // realmente mal. Hacen falta dos tandas seguidas para que un tropiezo aislado no cueste resolución.
      slow = settled && fps < (scale > 1 ? 56 : 48) ? slow + 1 : 0;
      if (!fine && !query.has('px') && slow >= 2 && scale > 0.55) {
        scale = Math.max(0.55, Math.round((scale - 0.15) * 100) / 100);
        renderer.setPixelRatio(scale);
        resize();
        slow = 0;
        remember(`nitidez.${key}`, String(scale));
      }
      settled = true;
      if (meter) meter.textContent = `${fps.toFixed(0)} FPS · ${Math.round(scale * 100)}% · ${renderer.info.render.triangles} TRI · ${renderer.info.render.calls} DIB · cpu ${(cpu / 90).toFixed(1)} · gpu ${(gpu / 90).toFixed(1)}`;
      cpu = gpu = 0;
    });
  }
}

void start();
