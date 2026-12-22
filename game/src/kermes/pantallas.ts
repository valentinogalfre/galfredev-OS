/** Las pantallas del celular de Noche de Kermés, de a pedazos. Acá solo se escribe HTML: lo que se toca lo resuelve `phone.ts`. */
import { ajustes } from '../mando/mando';
import { botonImagen } from '../historial/compartir';
import { cssColor } from './avatar.ts';
import {
  CHAPTERS, COLORS, COLOR_NAMES, COSMETICS, FLASH_PAY, MAX_BET, PARTS, cosmeticsOf, gameOf, lengthOf, payout, prizeOf, standsIn,
  type GameSpec, type Mine, type Part, type PrizeId, type PublicSeat, type Wire,
} from './protocol.ts';

export interface Vista { s: Wire; mine: Mine; id: number; seat: PublicSeat; lead: boolean }
export type Solapa = Part | 'color';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fichas = (n: number) => `${n} ${n === 1 ? 'ficha' : 'fichas'}`;
const boton = (act: string, texto: string, clase = '', extra = '') => `<button type="button" class="btn ${clase}" data-act="${act}" ${extra}>${texto}</button>`;
/** Un mensaje solo en la pantalla. Mientras se espera a los demás, te acompaña tu muñeco. */
export const cartel = (texto: string, sub = '', espera: '' | 'late' | 'yo' = '') => `<div class="cartel">${espera === 'yo' ? '<canvas id="yo" width="360" height="360"></canvas>' : espera ? '<i class="late"></i>' : ''}<b>${texto}</b>${sub ? `<p>${sub}</p>` : ''}</div>`;
const pie = (html: string) => `<div class="pie">${html}</div>`;

function paso(titulo: string, valor: string, act: string, sub = ''): string {
  return `<div class="paso">${boton(act, '−', 'redondo', 'data-d="-1" aria-label="Menos"')}<div><span>${esc(titulo)}</span><b>${esc(valor)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${boton(act, '+', 'redondo', 'data-d="1" aria-label="Más"')}</div>`;
}

/** Por dónde va la noche: un punto por puesto y un rayo por relámpago. */
export function pasos(s: Wire): string {
  if (s.phase === 'lobby' || s.phase === 'podium') return '';
  return `<div class="pasos">${s.plan.split('').map((c, i) => `<i class="${c === 'r' ? 'rayo' : ''} ${i < s.step ? 'ya' : i === s.step ? 'va' : ''}"></i>`).join('')}</div>`;
}

export function menu(v: Vista, sensores: boolean): string {
  const { s, lead } = v;
  return `<div class="boleto"><h2>Menú</h2>`
    + (lead ? paso('Volumen de la pared', String(s.volume), 'volume') : '')
    + `<div class="fila"><div><b>Vibración</b><small>Te avisa sin que mires el celular</small></div>${boton('vibra', ajustes.vibra ? 'Sí' : 'No', ajustes.vibra ? 'on' : '')}</div>`
    + (sensores ? `<div class="fila"><div><b>Sentir el movimiento</b><small>Para el Cigarrillo 43 y la cinchada</small></div>${boton('sensor', 'Activar')}</div>` : '')
    + `</div>`
    + (lead && s.phase !== 'lobby' && s.phase !== 'podium' ? boton('skip', 'Saltear esta espera', 'ancho') : '')
    + (lead && s.phase !== 'lobby' ? boton('lobby', s.phase === 'podium' ? 'Volver a la plaza' : 'Cortar la noche', 'ancho') : '')
    + boton('rename', 'Cambiar mi nombre', 'ancho')
    + (lead ? boton('close', 'Cerrar la kermés', 'ancho peligro') : '<p class="aparte">El volumen y el largo de la noche los maneja quien abrió la kermés.</p>');
}

/** El probador: cada opción se ve puesta en tu muñeco antes de elegirla. */
function probador(v: Vista, tab: Solapa): string {
  const { s, mine, seat, id } = v;
  const solapas = [{ id: 'color', name: 'Color' } as { id: Solapa; name: string }].concat(PARTS)
    .map((p) => boton('tab', p.name, `solapa ${tab === p.id ? 'on' : ''}`, `data-tab="${p.id}"`)).join('');
  let cosas: string;
  if (tab === 'color') {
    const tomados = new Set(s.seats.filter((x) => x.id !== id).map((x) => x.color));
    cosas = COLORS.map((_, i) => `<button type="button" class="btn prenda ${seat.color === i ? 'on' : ''}" style="--c:${cssColor(i)}" data-act="wear" data-part="color" data-id="${i}" ${tomados.has(i) ? 'disabled' : ''}><i></i><b>${COLOR_NAMES[i]}</b>${tomados.has(i) ? '<small>Ocupado</small>' : ''}</button>`).join('');
  } else cosas = cosmeticsOf(tab).map((c) => {
    const tiene = c.got(mine.stats);
    return `<button type="button" class="btn prenda ${mine.look[tab] === c.id ? 'on' : ''} ${tiene ? '' : 'falta'}" data-act="wear" data-part="${tab}" data-id="${c.id}" ${tiene ? '' : 'disabled'}>`
      + `<canvas class="mini" width="144" height="144" data-look="${esc(JSON.stringify({ ...mine.look, [tab]: c.id }))}"></canvas><b>${esc(c.name)}</b>${tiene ? '' : `<small>${esc(c.how)}</small>`}</button>`;
  }).join('');
  return `<div class="probador"><div class="solapas">${solapas}</div><div class="ropero">${cosas}</div></div>`;
}

export function sala(v: Vista, tab: Solapa): string {
  const { s, mine, seat, lead } = v, st = mine.stats, largo = lengthOf(s.length), cap = CHAPTERS[s.chapter];
  const cosas = COSMETICS.filter((c) => c.got(st)).length;
  const jefe = s.seats.find((x) => x.id === s.lead);
  return `<div class="boleto yo"><canvas id="yo" width="360" height="360"></canvas><div><h1>${esc(seat.name)}</h1><p>${st.noches ? `${st.noches} ${st.noches === 1 ? 'noche' : 'noches'}, ${st.ganadas} ${st.ganadas === 1 ? 'ganada' : 'ganadas'}` : 'Tu primera noche'}</p><p>${cosas} de ${COSMETICS.length} cosas en el ropero</p></div></div>`
    + probador(v, tab)
    + (lead ? `<div class="boleto"><h2>La noche</h2>${paso('Largo', `${largo.name}, unos ${largo.minutes} minutos`, 'length', `${standsIn(largo.plan)} puestos y ${largo.plan.length - standsIn(largo.plan)} relámpagos`)}${paso('Muñecos del club', String(s.bots), 'bots', 'Juegan solos para completar la mesa')}</div>` : '')
    + `<div class="boleto"><h2>En la plaza</h2><div class="gente">${s.seats.map((x) => `<span style="--c:${cssColor(x.color)}"><i></i>${esc(x.name)}</span>`).join('')}</div></div>`
    + `<div class="cuento"><b>${esc(cap.title)}</b><p>${esc(cap.text)}</p></div>`
    + pie(lead ? boton('start', 'Empezar la noche', 'grande') : `<p class="aviso">Cuando estén todos, arranca ${esc(jefe ? jefe.name : 'quien abrió la kermés')}.</p>`);
}

function premio(id: PrizeId, boton = ''): string {
  const p = prizeOf(id);
  return `<div class="fila premio"><div><b>${esc(p.name)}</b><small>${esc(p.desc)}</small></div>${boton}</div>`;
}

function misPremios(v: Vista, usable: boolean): string {
  const { s, mine } = v;
  if (!mine.prizes.length && !mine.used) return '';
  return `<div class="boleto"><h2>Tus premios</h2>${mine.prizes.map((id) => {
    const p = prizeOf(id), puede = usable && !mine.used && !(id === 'farol' && s.seats.length < 3);
    return premio(id, p.active ? boton('use', 'Usar', '', `data-prize="${id}" ${puede ? '' : 'disabled'}`) : '<em>Trabaja solo</em>');
  }).join('')}${mine.used ? `<p class="usado">En este puesto usás: ${esc(prizeOf(mine.used).name)}</p>` : ''}</div>`;
}

/** Se elige en secreto y todos a la vez, mientras se reparten las fichas. */
function oferta(v: Vista): string {
  const { mine } = v;
  if (!mine.offer.length) return '';
  return `<div class="oferta"><h2>Elegí un premio</h2><p>${mine.offer.length > 2 ? 'Saliste último: elegís entre tres. ' : ''}${mine.prizes.length >= 2 ? 'Tenés las manos llenas: el nuevo reemplaza al más viejo.' : 'Los demás no ven cuál te llevás.'}</p>`
    + mine.offer.map((id, i) => { const p = prizeOf(id); return `<button type="button" class="btn carta" data-act="take" data-i="${i}"><b>${esc(p.name)}</b><small>${esc(p.desc)}</small></button>`; }).join('') + `</div>`;
}

export function ruleta(v: Vista): string {
  const { s, id } = v;
  if (s.chooser === id) return `<div class="oferta"><h2>Elegí el último puesto</h2><p>Vas último, así que decidís vos. Las fichas valen doble.</p>`
    + s.choices.map((g) => `<button type="button" class="btn carta" data-act="choose" data-game="${g}"><b>${esc(gameOf(g).name)}</b><small>${esc(gameOf(g).rule)}</small></button>`).join('') + `</div>`;
  const elige = s.chooser === null ? null : s.seats.find((x) => x.id === s.chooser);
  return (elige ? cartel(`Elige ${esc(elige.name)}`, 'Va último: decide con qué se cierra la noche.', 'yo') : cartel('Gira la ruleta', 'Mirá la pared.', v.mine.offer.length ? '' : 'yo')) + oferta(v) + (v.mine.offer.length ? '' : misPremios(v, false));
}

export function comoSeJuega(spec: GameSpec, final = false): string {
  return `<div class="boleto puesto"><h1>${esc(spec.name)}</h1><p>${esc(spec.rule)}${final ? ' Es el último: las fichas valen doble.' : ''}</p><ol><li>${esc(spec.how[0])}</li><li>${esc(spec.how[1])}</li></ol></div>`;
}

export function apuesta(v: Vista, elige: number): string {
  const { s, mine, seat } = v, max = Math.min(MAX_BET, seat.chips), listo = mine.ready, corte = Math.max(1, Math.floor(s.seats.length / 2));
  return comoSeJuega(gameOf(s.game || 'latas'), s.final)
    + (max ? `<div class="boleto"><h2>¿Cuánto te jugás?</h2><div class="apuesta">${[0, 1, 2, 3].map((n) => boton('pick', n ? String(n) : 'Nada', `ficha ${(listo ? mine.bet : elige) === n ? 'on' : ''}`, `data-n="${n}" ${n > max || listo ? 'disabled' : ''}`)).join('')}</div><p>${corte === 1 ? 'Si salís primero, ganás lo que apostaste.' : `Si salís entre los ${corte} primeros, ganás lo que apostaste.`} Si no, lo perdés.</p></div>` : '')
    + misPremios(v, !listo)
    + pie(listo ? `<p class="aviso bien">${mine.bet ? `Apostaste ${fichas(mine.bet)}` : 'Listo'}. Esperando a los demás.</p>` : boton('bet', elige && max ? `Apostar ${fichas(elige)}` : 'Estoy listo', 'grande'));
}

export function reparto(v: Vista): string {
  const { s, mine } = v, row = mine.row, spec = gameOf(s.game || 'latas');
  if (!row) return cartel('Se reparten las fichas', '', 'yo') + oferta(v);
  const detalle: string[] = [];
  if (row.betWon > 0) detalle.push(`Ganaste la apuesta: ${fichas(row.betWon)} más.`);
  else if (row.bet) detalle.push(`Perdiste la apuesta: ${fichas(-row.betWon)} menos.`);
  if (row.used) detalle.push(`Usaste: ${esc(prizeOf(row.used).name)}.`);
  const paga = s.flash ? FLASH_PAY : [0, 1, 2, 3].map((p) => payout(p) * (s.final ? 2 : 1));
  return `<div class="boleto salio ${row.place === 0 ? 'primero' : ''}"><div class="lugar">${row.place + 1}.º</div><div><h1>${row.won ? `+${fichas(row.won)}` : 'Sin fichas'}</h1><p>${esc(spec.name)}</p>${detalle.map((d) => `<p>${d}</p>`).join('')}</div></div>`
    + oferta(v)
    + (mine.offer.length ? '' : `<div class="boleto"><h2>Cómo paga${s.final ? ' el último puesto' : s.flash ? ' un relámpago' : ''}</h2><div class="paga">${paga.map((n, p) => `<div class="${row.place === p ? 'va' : ''}"><span>${p + 1}.º</span><b>${n}</b></div>`).join('')}</div></div>${misPremios(v, false)}`);
}

export function podio(v: Vista): string {
  const { s, mine, seat, lead } = v, cap = s.newChapter >= 0 ? CHAPTERS[s.newChapter] : null;
  return `<div class="boleto yo ${mine.place === 0 ? 'primero' : ''}"><canvas id="yo" width="360" height="360" data-mood="${mine.place === 0 ? 'festejo' : 'normal'}"></canvas><div><h1>${mine.place === 0 ? '¡Ganaste la noche!' : `Saliste ${mine.place + 1}.º`}</h1><p>${fichas(seat.chips)}</p></div></div>`
    + (mine.unlock.length ? `<div class="oferta"><h2>Nuevo en tu ropero</h2><p>${mine.unlock.map(esc).join(', ')}. Ya te lo podés poner en la plaza.</p></div>` : '')
    + (mine.awards.length ? `<div class="boleto"><h2>Tus galardones</h2>${mine.awards.map((a) => `<div class="fila"><div><b>${esc(a.name)}</b><small>${esc(a.why)}</small></div></div>`).join('')}</div>` : '')
    + (cap ? `<div class="cuento"><b>${esc(cap.title)}</b><p>${esc(cap.text)}</p><p>${esc(cap.adds)}.</p></div>` : '')
    + botonImagen(s.card)
    + pie(lead ? boton('lobby', 'Otra noche', 'grande') + boton('close', 'Salir', 'ancho') : '<p class="aviso">Quien abrió la kermés decide si va otra noche.</p>');
}
