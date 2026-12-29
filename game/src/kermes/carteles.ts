/**
 * Lo que se lee en la pared: el toldo, los boletos de cada jugador, la chapa del puesto, el grito del pregonero, el reparto
 * y el podio. Recibe el estado y arma HTML; cada bloque se rehace solo si cambió.
 */
import { esc, lamina } from '../pared/lamina';
import { avatarUrl } from './avatar.ts';
import { CHAPTERS, COLORS, MAX_PLAYERS, gameOf, isFlash, lengthOf, prizeOf, type Look, type Seat, type Shared } from './protocol.ts';

const rgbCss = (hex: number) => `rgb(${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255})`;
const RAYO = '<svg viewBox="0 0 20 28"><path d="M12 0L1 16h7L6 28 19 10h-8z"/></svg>';
const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

/** Cambia un texto solo si es otro: tocar la página de más también cuesta. */
const write = (el: Element, text: string): void => { if (el.textContent !== text) el.textContent = text; };

/** Lo que la pared sabe y el estado compartido no cuenta. */
export interface Extra {
  nights: number;
  qr: string;
  /** Del primero al último, por asiento. */
  order: number[];
  /** Lo que grita el pregonero en este momento. */
  sign: string | null;
  /** Alguien de la mesa no conoce el puesto que salió. */
  fresh: boolean;
  /** Segundos desde que empezó la fase. */
  spent: number;
}

export class Carteles {
  private readonly avatars = new Map<string, string>();
  private readonly head: (html: string | null) => HTMLElement;
  private readonly main: (html: string | null) => HTMLElement;
  private readonly table: (html: string | null) => HTMLElement;
  private readonly shout: (html: string | null) => HTMLElement;
  private readonly note: (html: string | null) => HTMLElement;

  constructor(ui: HTMLElement) {
    // El toldo no cambia nunca: se arma una vez.
    const side = 80, n = 16;
    const flaps = Array.from({ length: n }, (_, i) => `<path class="${i % 2 ? 'crema' : 'roja'}" d="M${i * side} 0h${side}v26q-${side / 2} 30-${side} 0z"/>`).join('');
    lamina('toldo', ui)(`<svg viewBox="0 0 ${side * n} 44">${flaps}</svg>`);
    this.head = lamina('cabeza', ui);
    this.main = lamina('centro', ui);
    this.table = lamina('mesa', ui);
    this.note = lamina('aviso', ui);
    this.shout = lamina('grito', ui);
  }

  face(look: Look, mood: 'normal' | 'festejo' | 'bronca' = 'normal'): string {
    const key = JSON.stringify(look) + mood;
    let url = this.avatars.get(key);
    if (!url) { url = avatarUrl(look, 104, mood); this.avatars.set(key, url); }
    return url;
  }

  say(html: string): void { this.main(`<div class="chapa sola"><p>${html}</p></div>`); }

  paint(sh: Shared, x: Extra): void {
    const name = (id: number | null): string => { const s = sh.seats.find((k) => k.id === id); return s ? esc(s.name) : ''; };
    const lobby = sh.phase === 'lobby', podium = sh.phase === 'podium';
    this.head(lobby || podium ? null : this.top(sh));
    if (podium) this.table(null); else this.seats(sh, x);
    this.note(sh.note && !lobby && !podium && sh.phase !== 'play' ? esc(sh.note) : null);
    this.shout(x.sign ? `<b>${esc(x.sign)}</b>` : null);
    this.main(lobby ? this.lobby(sh, x, name) : podium ? this.podium(sh, x, name) : this.middle(sh, x, name));
  }

  private top(sh: Shared): string {
    const steps = sh.plan.split('').map((c, i) => `<i class="${c === 'r' ? 'rayo' : ''}${i < sh.step ? ' ya' : ''}${i === sh.step ? ' va' : ''}">${c === 'r' ? RAYO : ''}</i>`).join('');
    const clock = sh.phase === 'play' || sh.phase === 'bet';
    return `<div class="noche"><b>${sh.final ? 'Vale doble' : 'Noche de Kermés'}</b><div class="pasos">${steps}</div></div>`
      + (clock ? `<div class="reloj${sh.left <= 5 && sh.phase === 'play' ? ' poco' : ''}"><b>${sh.left}</b></div>` : '');
  }

  /**
   * Los boletos. En pleno puesto cambian los puntos varias veces por segundo: se corrige el número en su lugar, porque
   * rehacerlos enteros, con sus dibujos, le sacaba cuadros al juego.
   */
  private seats(sh: Shared, x: Extra): void {
    const playing = sh.phase === 'play' || sh.phase === 'ensayo', lobby = sh.phase === 'lobby';
    const bare = sh.game === 'chocadores' || sh.game === 'sillas' || sh.game === 'reloj' || sh.game === 'cuantos';
    const right = lobby ? '' : playing && !bare ? 'pts' : 'fic';
    const el = this.table(sh.seats.map((s) => `<div style="--c:${rgbCss(COLORS[s.look.color])}"><img alt=""><div class="nom">${esc(s.name)}</div><div class="que"></div>${right ? `<div class="${right}"></div>` : ''}</div>`).join(''));
    sh.seats.forEach((s, i) => {
      const seat = el.children[i] as HTMLElement, img = seat.firstElementChild as HTMLImageElement;
      const cls = ['boleto', sh.seats.length > 6 ? 'fino' : '', s.ready && sh.phase === 'bet' ? 'listo' : '', playing && !s.alive ? 'fuera' : '', s.on ? '' : 'ido', sh.chooser === s.id ? 'elige' : ''].filter(Boolean).join(' ');
      const under = lobby ? (s.bot ? 'Del club' : s.id === sh.lead ? 'Manda' : 'Adentro') : !s.on ? 'Sin señal' : playing ? (s.alive ? `${many(s.chips, 'ficha', 'fichas')}` : 'Afuera') : `Va ${x.order.indexOf(i) + 1}.º`;
      const face = this.face(s.look, playing && !s.alive ? 'bronca' : 'normal');
      if (seat.className !== cls) seat.className = cls;
      if (img.src !== face) img.src = face;
      write(seat.children[2], under);
      if (right) write(seat.children[3], String(right === 'pts' ? s.score : s.chips));
    });
  }

  private lobby(sh: Shared, x: Extra, name: (id: number | null) => string): string {
    const ch = CHAPTERS[sh.chapter], next = CHAPTERS[sh.chapter + 1], people = sh.seats.filter((s) => !s.bot).length, len = lengthOf(sh.length);
    const left = next ? next.nights - x.nights : 0;
    return `<div class="sala"><div class="logo"><h1>Noche<br>de Kermés</h1></div>`
      + `<div class="cuento"><h3>${esc(ch.title)}</h3><p>${esc(ch.text)}</p><small>${next ? `${left === 1 ? 'Falta' : 'Faltan'} ${many(left, 'noche', 'noches')} para el próximo capítulo` : 'La kermés está completa'}</small></div>`
      + `<div class="entrada">${x.qr ? `${x.qr}<b>${people ? `${people} de ${MAX_PLAYERS} adentro` : 'Entrá con el celular'}</b>` : ''}<span>Noche ${len.name.toLowerCase()}, ${len.minutes} minutos</span><p>${people ? `${name(sh.lead)} arranca desde su celular` : 'Con OK arrancan los del club'}</p></div></div>`;
  }

  /** Entre puesto y puesto: qué salió, cómo se juega, quién elige y cómo se repartieron las fichas. */
  private middle(sh: Shared, x: Extra, name: (id: number | null) => string): string | null {
    if (sh.phase === 'spin') {
      if (sh.chooser === null) return null;
      return `<div class="chapa baja doble"><h2>El último puesto</h2><p>${name(sh.chooser)} va último, así que elige dónde se define la noche.</p><div class="opciones">${sh.choices.map((g) => `<div>${esc(gameOf(g).name)}</div>`).join('')}</div></div>`;
    }
    const spec = gameOf(sh.game || 'latas');
    if (sh.phase === 'bet') {
      return `<div class="chapa baja"><h2>${esc(spec.name)}</h2><p>${esc(spec.rule)}</p><small>${sh.final ? 'Último puesto: las fichas valen doble' : 'Apuesten en secreto desde el celular'}</small></div>`;
    }
    if (sh.phase === 'listos') {
      if (isFlash(spec.id)) return `<div class="chapa rayo"><i>${RAYO}</i><h2>${esc(spec.name)}</h2><p>${esc(spec.rule)}</p></div>`;
      return `<div class="cuenta" data-n="${Math.max(1, Math.ceil(sh.left))}"><b>${sh.left > 0 ? sh.left : '¡Ya!'}</b></div>`;
    }
    if (sh.phase === 'ensayo') return `<div class="pista">Ensayo: prueben el control, esto no cuenta</div>`;
    if (sh.phase === 'play') return x.spent < 3 && !isFlash(spec.id) ? `<div class="pista">${esc(spec.rule)}</div>` : null;
    return `<div class="reparto${sh.flash ? ' corto' : ''}"><h2>${esc(spec.name)}${sh.final ? ', doble' : ''}</h2>${sh.rows.map((r, i) => {
      const s = sh.seats.find((k) => k.id === r.id) as Seat;
      const bet = r.bet ? (r.betWon > 0 ? `<div class="ap si">Apuesta +${r.betWon}</div>` : `<div class="ap no">Apuesta ${r.betWon}</div>`) : '<div class="ap"></div>';
      return `<div class="fila${r.place === 0 ? ' gano' : ''}" style="--c:${rgbCss(COLORS[s.look.color])};animation-delay:${(i * 0.08).toFixed(2)}s"><div class="lug">${r.place + 1}</div><img src="${this.face(s.look, r.place === 0 ? 'festejo' : r.place === sh.rows.length - 1 ? 'bronca' : 'normal')}" alt="">`
        + `<div class="nom">${esc(s.name)}</div>${r.used ? `<div class="uso">${esc(prizeOf(r.used).name)}</div>` : ''}${sh.flash ? '' : bet}<div class="mas">${r.won ? `+${r.won}` : '–'}</div></div>`;
    }).join('')}${sh.flash || sh.final ? '' : '<p>Elijan su premio en el celular</p>'}</div>`;
  }

  private podium(sh: Shared, x: Extra, name: (id: number | null) => string): string {
    const by = (id: number) => sh.seats.find((s) => s.id === id) as Seat, c = (s: Seat) => rgbCss(COLORS[s.look.color]);
    const ch = sh.newChapter >= 0 ? CHAPTERS[sh.newChapter] : null;
    return `<div class="gana"><h1>${esc(sh.seats[x.order[0]].name)}</h1><p>se lleva la noche</p></div>`
      + `<div class="lista">${x.order.map((i, k) => { const s = sh.seats[i]; return `<div style="--c:${c(s)}"><i>${k + 1}</i><b>${esc(s.name)}</b><span>${s.chips}</span></div>`; }).join('')}</div>`
      + `<div class="galardones">${sh.awards.slice(0, 4).map((a, i) => { const s = by(a.id); return `<div style="--c:${c(s)};animation-delay:${(0.45 + i * 0.25).toFixed(2)}s"><b>${esc(a.name)}</b><span>${esc(s.name)}: ${esc(a.why.charAt(0).toLowerCase() + a.why.slice(1))}</span></div>`; }).join('')}`
      + (ch ? `<div class="cap"><b>Capítulo nuevo: ${esc(ch.title)}</b><span>${esc(ch.text)}</span></div>` : '')
      + sh.unlocks.slice(0, ch ? 1 : 2).map((u) => { const s = by(u.id); return `<div style="--c:${c(s)}"><b>${u.names.slice(0, 3).map(esc).join(', ')}</b><span>Para el muñeco de ${esc(s.name)}</span></div>`; }).join('')
      + `</div><div class="sigue">${name(sh.lead) || 'Quien maneja la sala'} elige en el celular: otra noche o salir</div>`;
  }
}
