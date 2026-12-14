/** La guía del celular: qué significa cada color, cada poder y cada bicho. Sale toda de los catálogos del juego. */
import { BOSSES, CONTRACT_BONUS, FAMILIES, GEM_TIERS, HEROES, INCIDENTS, ITEMS, RARITIES, SKILLS } from './protocol';

const TACTICS: Record<string, string> = {
  null: 'A media vida deja una cadena de explosiones. Salí de costado.',
  loop: 'Cada ocho segundos invierte el giro. Pasá por una de las dos aberturas.',
  leak: 'Tras la primera marca explota otra hacia el jefe. Esquivá hacia afuera.',
  gc: 'La succión termina antes del golpe. Seguí corriendo hasta salir del círculo.',
  nodo: 'Los barridos alternan filas y columnas. Cruzá por donde ya explotó.',
  ransom: 'Al aterrizar dispara un anillo con dos salidas. Sin escudo se queda quieto.',
  kernel: 'En la segunda fase, cruzá el barrido y salí de la embestida. Al final alterná de lado.',
};

const FOES: readonly { name: string; text: string }[] = [
  { name: 'Bug', text: 'El de siempre. Solo no hace nada; de a cincuenta te encierran.' },
  { name: 'Ácaro', text: 'Chiquito y rápido. Poca vida: cualquier área lo limpia.' },
  { name: 'Glitch', text: 'Flota y aguanta. Viene mezclado para tapar a los demás.' },
  { name: 'Gusano', text: 'Lento, enorme y pega fuerte. No lo dejes llegar.' },
  { name: 'Troyano', text: 'Corre hacia vos y explota. Matalo lejos o esquivá.' },
  { name: 'Overflow', text: 'Se planta, marca una línea roja y embiste derecho. Salí de la línea.' },
  { name: 'Daemon', text: 'Un nido quieto que escupe ácaros. Mientras viva, no paran de salir.' },
  { name: 'Dorado', text: 'No ataca: escapa. Si lo atrapan suelta un cristal Giga.' },
];
const MINI_TEXT: readonly [string, string][] = [
  ['Stack Overflow', 'Salta y aplasta: salí del círculo.'],
  ['Race Condition', 'Rápido, tira en abanico.'],
  ['Fork Bomb', 'Al morir se parte en varios.'],
  ['Zero Day', 'Anillos de tiros y zonas marcadas.'],
  ['Phishing', 'Aparece donde marca el piso, a tu espalda.'],
  ['Memory Hog', 'Te tironea hacia él y suelta un anillo.'],
  ['Spaghetti Code', 'Una fila de explosiones que avanza hacia vos.'],
  ['Cryptominer', 'Embiste y deja el piso minado.'],
];

const TABS: readonly { id: string; name: string; html: () => string }[] = [
  {
    id: 'jugar', name: 'Jugar', html: () => `
      <p>Vos solo te movés: <b>los ataques salen solos</b> hacia el bicho más cercano. Ganar es pararse bien, juntar experiencia y elegir buenas mejoras.</p>
      ${row('var(--hueso)', 'Trackpad', 'Arrastrá el dedo para moverte. El centro te sigue.')}
      ${row('var(--hueso)', 'Esquive', 'Un impulso corto sin recibir daño. Rompe paredes rajadas: atrás hay secretos.')}
      ${row('var(--cinta)', 'Definitiva', 'Se carga matando. Cada personaje tiene la suya.')}
      ${row('var(--peligro)', 'Piso rojo', 'Todo lo que va a doler se marca antes en el piso. Salí del dibujo.')}
      ${row('var(--ok)', 'Caídos', 'Entrá al círculo de tu compañero para levantarlo. Cuando se pone celeste, el rescate avanza. Si salís, se guarda el progreso. Si nadie llega, se reinicia solo con poca vida (25 s en normal, 60 en difícil, 90 en pesadilla). Jugando solo tenés un respaldo por sector.')}
      <h3>Personajes</h3>
      ${HEROES.map((h) => row('var(--cinta)', `${h.name} · ${h.role}`, `${h.passive}. Vida ${h.hp}.`)).join('')}`,
  },
  {
    id: 'xp', name: 'Experiencia', html: () => `
      <p>Los bichos sueltan cristales. La experiencia es <b>de todo el equipo</b>: al subir de nivel cada uno elige una mejora. El color dice cuánto vale.</p>
      ${GEM_TIERS.map((g) => row(g.color, g.name, g.text, 'gema')).join('')}
      ${row('#ff5068', 'Vida', 'El cristal rojo no da experiencia: cura al que lo junta.', 'gema')}
      <p>Si ves un violeta o un dorado tirado, vale la pena desviarse.</p>`,
  },
  {
    id: 'mejoras', name: 'Mejoras', html: () => `
      <p>Cada carta tiene una rareza. Cuanto más rara, más fuerte llega.</p>
      ${RARITIES.map((r) => row(r.color, r.name, r.power ? `Habilidades: +${Math.round(r.power * 100)}% de daño para siempre. Objetos: valen ${r.points} puntos.` : 'La carta base.')).join('')}
      ${row('var(--hueso)', 'Evolución', 'La da el jefe de cada sector: transforma una habilidad que ya tenés.')}
      ${row('var(--cinta)', 'Contrato', `Tener la habilidad y el objeto del mismo sponsor: esa habilidad pega ${Math.round(CONTRACT_BONUS * 100)}% más.`)}
      <h3>Habilidades</h3>
      ${SKILLS.map((s) => row(s.color, `${s.name} · ${s.sponsor}`, `${s.desc}. Evoluciona a <b>${s.evo}</b>: ${s.evoDesc.toLowerCase()}.`)).join('')}
      <h3>Objetos</h3>
      ${ITEMS.map((o) => row('var(--tenue)', `${o.name} · ${o.sponsor}`, `${o.text.replace('#', String(o.amount))} por punto. ${FAMILIES[o.sponsor] || ''}`)).join('')}`,
  },
  {
    id: 'bichos', name: 'Bichos', html: () => `
      ${FOES.map((f) => row('var(--peligro)', f.name, f.text)).join('')}
      <h3>Minijefes</h3>
      <p>Cada tanto aparece uno al azar, con su maña. Sueltan un cristal Mega o Giga y vida.</p>
      ${MINI_TEXT.map((m) => row('var(--cinta)', m[0], m[1])).join('')}`,
  },
  {
    id: 'jefes', name: 'Jefes', html: () => `
      <p>Los tres primeros sectores sortean <b>uno de dos jefes</b>. En el último te espera Kernel Panic.</p>
      ${Object.keys(BOSSES).map((k) => row('var(--peligro)', `${BOSSES[k].name} · sector ${BOSSES[k].sector + 1}`, BOSSES[k].hint + ' ' + (TACTICS[k] || ''))).join('')}
      <h3>Incidentes</h3>
      <p>Del sector 2 en adelante, cada sector llega con un incidente al azar.</p>
      ${INCIDENTS.map((i) => row('var(--cinta)', i.name, `${i.desc}.`)).join('')}`,
  },
];

function row(color: string, title: string, text: string, kind = ''): string {
  return `<div class="g-fila ${kind}" style="--c:${color}"><i></i><div><b>${title}</b><span>${text}</span></div></div>`;
}

let root: HTMLDivElement | null = null;
let tab = 'jugar';

export function openGuide(): void {
  if (!root) {
    root = document.createElement('div');
    root.className = 'guia';
    document.body.appendChild(root);
  }
  const draw = () => {
    const cur = TABS.find((t) => t.id === tab) || TABS[0];
    root!.innerHTML = `
      <div class="g-cab"><div><span class="tag">Data Center 2.0</span><div class="title">Guía</div></div><button class="btn" id="g-cerrar">Cerrar</button></div>
      <div class="g-tabs">${TABS.map((t) => `<button class="btn ${t.id === cur.id ? 'on' : ''}" data-tab="${t.id}">${t.name}</button>`).join('')}</div>
      <div class="g-cuerpo">${cur.html()}</div>`;
    root!.querySelectorAll<HTMLElement>('[data-tab]').forEach((n) => { n.onclick = () => { tab = n.dataset.tab!; draw(); }; });
    (root!.querySelector('#g-cerrar') as HTMLElement).onclick = () => { root!.classList.remove('abierta'); };
  };
  draw();
  root.classList.add('abierta');
}
