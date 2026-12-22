import './pared.css';
import { connect, type Link } from '../net/link';
import { Asientos, type Asiento } from './asientos';
import { caraUrl } from '../mando/cara';
import { css } from '../lienzo/formas';
import { color } from '../mando/persona';
import { qrSvg } from './qr';
import type { Partida } from '../historial/registro';

/** Lo que todos los juegos nuevos le cuentan a los celulares. Cada uno suma lo suyo. */
export interface Comun {
  fase: 'sala' | 'juego' | 'fin';
  lider: number | null;
  gente: { id: number; n: string; c: number; f: number; on: boolean }[];
  /** Cómo salió, para guardar la imagen de recuerdo desde el celular. */
  carta?: Partida;
}

interface Opciones<E extends Comun> {
  /** Lo que se comparte con todos. */
  estado(): E;
  /** Un pedido de un celular que no es de los comunes. */
  pide(quien: Asiento, d: { a: string } & Record<string, unknown>): void;
  /** Cambió la gente. [idos]: los que perdieron el lugar. */
  gente(idos: number[]): void;
  /** Las teclas del control del proyector. Devuelve si la usó. */
  tecla(t: 'left' | 'right' | 'ok' | 'back'): boolean;
}

export const datos = new URLSearchParams(location.hash.slice(1));
export const consulta = new URLSearchParams(location.search);

/** La pared dentro de la sala: quién está, qué toca cada uno, y contarles a todos cómo va. */
export class Sala<E extends Comun> {
  readonly asientos = new Asientos();
  readonly qr = qrSvg(datos.get('qr') ?? '');
  private readonly link: Link;
  private readonly o: Opciones<E>;
  private dicho = '';
  private antes = 0;

  constructor(o: Opciones<E>) {
    this.o = o;
    const cartel = document.createElement('div');
    cartel.className = 'gp-corte';
    cartel.textContent = 'Se cortó la sala. Volviendo a conectar…';
    document.body.appendChild(cartel);
    this.link = connect<Record<string, unknown> & { t: string }>(() => ({ t: 'host', secret: datos.get('s') ?? '' }), (m) => this.recibe(m), (up) => {
      document.body.classList.toggle('gp-sin', !up && !consulta.has('demo'));
      if (up) this.dicho = '';
    });
    (window as unknown as { carreraKey: (t: string) => boolean }).carreraKey = (t) => o.tecla(t as 'ok');
    addEventListener('keydown', (e) => {
      const t = ({ ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', Escape: 'back' } as const)[e.key as 'Enter'];
      if (t) o.tecla(t);
    });
    setInterval(() => {
      if (o.estado().fase === 'juego') return;
      for (const id of this.asientos.vencidos(Date.now())) this.link.send({ t: 'drop', id });
    }, 4000);
  }

  private recibe(m: Record<string, unknown> & { t: string }): void {
    if (m.t === 'roster') {
      const idos = this.asientos.llegaron(m.players as [], Date.now());
      this.o.gente(idos);
    } else if (m.t === 'in') this.asientos.entro(m as { id: number } & typeof m);
    else if (m.t === 'cmd') {
      const a = this.asientos.todos.get(m.id as number), d = m.d as { a: string } & Record<string, unknown>;
      if (!a || !d || typeof d !== 'object') return;
      if (d.a === 'soy') { this.asientos.soy(a.id, d as { n?: unknown }); this.o.gente([]); }
      else if (d.a === 'pasar') { if (this.asientos.manda(a.id)) this.asientos.pasado = Number(d.id); }
      else if (d.a === 'sacar') { if (this.asientos.manda(a.id) && d.id !== a.id) this.link.send({ t: 'drop', id: Number(d.id) }); }
      else if (d.a === 'cerrar') { if (this.asientos.manda(a.id)) this.salir(); }
      else this.o.pide(a, d);
    }
  }

  /** Una vez por cuadro: si algo cambió, se cuenta. A lo sumo diez veces por segundo. */
  latir(ahora: number): void {
    if (ahora - this.antes < 100) return;
    this.antes = ahora;
    const d = this.o.estado(), texto = JSON.stringify(d);
    if (texto === this.dicho) return;
    this.dicho = texto;
    this.link.send({ t: 'all', d });
  }

  /** Algo para un solo celular. */
  decir(id: number, d: object): void { this.link.send({ t: 'to', id, d }); }

  gente(): Comun['gente'] { return this.asientos.lista().map(({ id, n, c, f, on }) => ({ id, n, c, f, on })); }

  salir(): void {
    const puente = (window as unknown as { CarreraHost?: { exit?: () => void } }).CarreraHost;
    if (puente && puente.exit) puente.exit(); else history.back();
  }
}

export const esc = (t: string): string => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Las caras de los que están, para la sala de cualquier juego. */
export function carasHtml(gente: Comun['gente'], lider: number | null, extra: (id: number) => string = () => ''): string {
  return `<ul class="gp-gente">${gente.map((g) => `<li class="${g.on ? '' : 'gp-ido'}" style="--c:${css(color(g.c))}"><img src="${caraUrl(g, g.on ? 'feliz' : 'susto', 128)}" alt=""><b>${esc(g.n)}</b>${g.id === lider ? '<i>Manda</i>' : ''}${extra(g.id)}</li>`).join('')}</ul>`;
}

/** Un bloque de la pared que solo se rehace si cambió: tocar la página de más le saca cuadros al juego. */
export function lamina(clase: string): (html: string | null) => HTMLElement {
  const el = document.createElement('section');
  el.className = clase;
  el.style.display = 'none';
  document.body.appendChild(el);
  let hay: string | null = null;
  return (html) => {
    if (html !== hay) {
      if (html !== null) el.innerHTML = html;
      el.style.display = html === null ? 'none' : '';
      hay = html;
    }
    return el;
  };
}
