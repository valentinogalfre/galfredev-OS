import './wall.css';
import logoUrl from '../../../app/src/main/assets/remote/logo.svg';
import { JUEGOS, fecha, gano, leer, personas, porJuego, records, tiempo, type Partida } from './registro';
import { tarjeta } from './tarjeta';

/**
 * El historial en la pared, con el control remoto: los lados cambian de pestaña, arriba y abajo recorren.
 * `?demo` muestra partidas de ejemplo sin guardar nada, para ver la pantalla en la compu.
 */

const ui = document.getElementById('ui')!;
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

function ejemplo(): Partida[] {
  const hora = 3600000;
  const t0 = Date.now() - 30 * hora;
  const gente: [string, string][] = [['Vale', '#e4a32b'], ['Fede', '#3b82f6'], ['Juli', '#3ecf8e'], ['Tincho', '#ff4438'], ['Cami', '#a855f7'], ['Nacho', '#22d3ee'], ['Sofi', '#ec4899'], ['Lucho', '#f97316']];
  const fila = (i: number, puesto: number, valor: string) => ({ nombre: gente[i][0], color: gente[i][1], puesto, valor });
  return [
    { cuando: t0, juego: 'carrera', detalle: 'Costanera · 3 vueltas', coop: false, filas: [fila(0, 1, '1:42.3'), fila(1, 2, '+2.1 s'), { nombre: 'Bot', color: '#6b6862', puesto: 3, valor: '+6.0 s', bot: true }], datos: [['Mejor vuelta', '32.8 s'], ['Pista', 'Costanera']], marca: { etiqueta: 'Mejor carrera', valor: 102.3, texto: tiempo(102.3), menorEsMejor: true } },
    { cuando: t0 + hora, juego: 'futbol', detalle: 'Partido a 5 goles', coop: false, equipos: [{ nombre: 'Rojo', color: '#e5484d', tantos: 5 }, { nombre: 'Azul', color: '#3e7bfa', tantos: 3 }], filas: [{ ...fila(2, 1, '3 goles'), equipo: 0 }, { ...fila(3, 1, '2 goles'), equipo: 0 }, { ...fila(0, 2, '2 goles'), equipo: 1 }, { ...fila(1, 2, '1 gol'), equipo: 1 }], datos: [['Resultado', '5 a 3'], ['Duración', '4:12']] },
    { cuando: t0 + 2 * hora, juego: 'gravedad', detalle: 'Reactor · rondas', coop: false, filas: [fila(4, 1, '212 pts'), fila(0, 2, '180 pts'), fila(5, 3, '140 pts'), fila(1, 4, '96 pts')], datos: [['Rondas', '3'], ['Llegaron', '3 de 4']], marca: { etiqueta: 'Más puntos', valor: 212, texto: '212 pts' } },
    { cuando: t0 + 3 * hora, juego: 'corte', titulo: 'Volvió la luz', detalle: 'Normal', coop: true, gano: true, filas: [fila(0, 1, 'Electricista matriculado'), fila(6, 1, 'Amigo del gato'), fila(7, 1, 'Ángel de la guarda')], datos: [['Pisos', '5 de 5'], ['Tiempo', '9:42'], ['Sombras', '61'], ['Sustos', '14']], marca: { etiqueta: 'Edificio entero', valor: 582, texto: tiempo(582), menorEsMejor: true } },
    { cuando: t0 + 4 * hora, juego: 'enjambre', detalle: 'Difícil', coop: true, gano: true, filas: [fila(0, 1, 'Nivel 14'), fila(1, 1, 'Nivel 13'), fila(2, 1, 'Nivel 12'), fila(3, 1, 'Nivel 12')], datos: [['Sector', '4 de 4'], ['Tiempo', '18:40'], ['Bajas', '1.930'], ['Jefes', '4']], marca: { etiqueta: 'Sector', valor: 4, texto: 'Sector 4' } },
    { cuando: t0 + 5 * hora, juego: 'kermes', detalle: 'Noche de 6 puestos', coop: false, filas: gente.map((_, i) => fila(i, i + 1, `${24 - i * 3} fichas`)), datos: [['Puestos', '6'], ['Robos', '5'], ['Más apostador', 'Fede']] },
    { cuando: t0 + 6 * hora, juego: 'carrera', detalle: 'Costanera · 3 vueltas', coop: false, filas: [fila(0, 1, '1:39.9'), fila(2, 2, '+0.8 s'), fila(1, 3, '+4.4 s')], datos: [['Mejor vuelta', '31.9 s'], ['Pista', 'Costanera']], marca: { etiqueta: 'Mejor carrera', valor: 99.9, texto: tiempo(99.9), menorEsMejor: true } }
  ];
}

const demo = new URLSearchParams(location.search).has('demo');
const lista: Partida[] = (demo ? ejemplo() : leer(localStorage)).slice().reverse();
const tabla = personas(lista.slice().reverse());
const marcas = records(lista);
const cuenta = porJuego(lista);

const TABS = ['Partidas', 'Récords', 'Jugadores'] as const;
let tab = 0;
const sel = [0, 0, 0];
const VISIBLES = 8;
const largo = () => [lista.length, marcas.length, tabla.length][tab];

function ganadores(p: Partida): string {
  const humanos = p.filas.filter((f) => !f.bot);
  if (p.equipos) return `${p.equipos[0].nombre} ${p.equipos[0].tantos} – ${p.equipos[1].tantos} ${p.equipos[1].nombre}`;
  if (p.coop) return (p.titulo ? p.titulo + ' · ' : p.gano ? 'Ganaron: ' : 'Cayeron: ') + humanos.map((f) => f.nombre).join(', ');
  const primeros = p.filas.filter((f) => gano(p, f));
  return primeros.length ? primeros.map((f) => f.nombre).join(' y ') : 'Sin ganador';
}

function ventana<T>(items: T[], elegido: number): { desde: number; items: T[] } {
  const desde = Math.max(0, Math.min(items.length - VISIBLES, elegido - Math.floor(VISIBLES / 2)));
  return { desde, items: items.slice(desde, desde + VISIBLES) };
}

function cuerpo(): string {
  if (lista.length === 0) {
    return `<div class="vacio"><h2>Todavía no hay partidas</h2><p>Cada partida que termine en cualquier juego queda guardada acá, con su podio y sus números.</p></div>`;
  }
  if (tab === 0) {
    const v = ventana(lista, sel[0]);
    const filas = v.items.map((p, i) => `<div class="fila ${v.desde + i === sel[0] ? 'on' : ''}"><span class="rot cu">${fecha(p.cuando)}</span><span class="rot ju">${JUEGOS[p.juego]}</span><b>${esc(ganadores(p))}</b><span class="de">${esc(p.detalle)}</span></div>`).join('');
    return `<div class="col">${filas}</div><div class="lado"><canvas id="tarjeta" width="1080" height="1350"></canvas><span class="rot">La imagen se baja desde el celular al terminar</span></div>`;
  }
  if (tab === 1) {
    if (marcas.length === 0) return `<div class="vacio"><h2>Sin récords todavía</h2><p>Aparecen cuando se juega una partida con marca: tiempos, oleadas, sectores o puntos.</p></div>`;
    const v = ventana(marcas, sel[1]);
    return `<div class="col"><div class="cab rot"><span style="width:170px">Juego</span><span class="gr">Dónde</span><span style="width:240px">Marca</span><span style="width:260px">Quién</span><span style="width:150px;text-align:right">Cuándo</span></div>${v.items.map((r, i) => `<div class="fila ${v.desde + i === sel[1] ? 'on' : ''}"><span class="rot ju">${JUEGOS[r.juego]}</span><span class="de" style="flex:1;margin:0;max-width:none">${esc(r.detalle)}</span><b style="flex:none;width:240px;color:var(--cinta)">${esc(r.texto)}</b><span class="de" style="width:260px;margin:0;color:var(--hueso)">${esc(r.quien)}</span><span class="rot cu" style="text-align:right">${fecha(r.cuando)}</span></div>`).join('')}</div>`;
  }
  const v = ventana(tabla, sel[2]);
  return `<div class="col"><div class="cab rot"><span style="width:40px">#</span><span class="gr">Jugador</span><span style="width:190px">Más jugado</span><span class="n">Jugadas</span><span class="n">Ganadas</span><span class="n">Podios</span><span class="n">Racha</span><span class="n">Mejor</span></div>${v.items.map((q, i) => `<div class="fila ${v.desde + i === sel[2] ? 'on' : ''}"><span class="rot pos">${v.desde + i + 1}</span><i style="background:${q.color}"></i><b>${esc(q.nombre)}</b><span class="rot" style="width:190px;flex:none">${JUEGOS[q.favorito]}</span><span class="n">${q.jugadas}</span><span class="n oro">${q.victorias}</span><span class="n">${q.podios}</span><span class="n">${q.racha}</span><span class="n">${q.mejorRacha}</span></div>`).join('')}</div>`;
}

function render(): void {
  const total = lista.length;
  const juegos = (Object.keys(cuenta) as (keyof typeof cuenta)[]).filter((g) => cuenta[g] > 0).map((g) => `${JUEGOS[g]} <b>${cuenta[g]}</b>`).join(' · ');
  ui.innerHTML = `
    <div class="top"><div><img src="${logoUrl}" alt="galfredev"><h1>Historial</h1></div>
      <div class="tabs">${TABS.map((t, i) => `<span class="tab ${i === tab ? 'on' : ''}">${t}</span>`).join('')}</div></div>
    <div class="cuerpo">${cuerpo()}</div>
    <div class="pie rot"><span class="cuenta">${total} ${total === 1 ? 'partida' : 'partidas'}${juegos ? ' · ' + juegos : ''}</span><span class="teclas">◀ ▶ <b>pestaña</b> · ▲ ▼ <b>recorrer</b></span></div>`;
  const lienzo = document.getElementById('tarjeta') as HTMLCanvasElement | null;
  if (lienzo && lista[sel[0]]) void tarjeta(lista[sel[0]], lienzo);
}

function tecla(key: string): boolean {
  if (key === 'left') tab = (tab + TABS.length - 1) % TABS.length;
  else if (key === 'right' || key === 'ok') tab = (tab + 1) % TABS.length;
  else if (key === 'up') sel[tab] = Math.max(0, sel[tab] - 1);
  else if (key === 'down') sel[tab] = Math.min(Math.max(0, largo() - 1), sel[tab] + 1);
  else return false;
  render();
  return true;
}

(window as unknown as { carreraKey: typeof tecla }).carreraKey = tecla;
window.addEventListener('keydown', (e) => {
  const k = ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok' } as Record<string, string>)[e.key];
  if (k && tecla(k)) e.preventDefault();
});

function escala(): void {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  ui.style.transform = `scale(${s})`;
  ui.style.left = `${(window.innerWidth - 1280 * s) / 2}px`;
  ui.style.top = `${(window.innerHeight - 720 * s) / 2}px`;
}
window.addEventListener('resize', escala);
escala();
render();
