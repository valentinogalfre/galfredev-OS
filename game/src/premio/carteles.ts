/** Todo lo que está escrito en la pared: el afiche de la sala, lo poco que se ve corriendo, la tabla y el final. */
import { esc } from '../pared/lamina';
import type { Premio } from '../pared/premios';
import type { Comun } from '../pared/sala';
import { caraUrl } from '../mando/cara';
import { color, type Persona } from '../mando/persona';
import { css } from '../lienzo/formas';
import { AUTOS } from './autos';
import { AFICHES } from './circuitos/afiches';
import { ORDEN, TRAZADOS, type Circuito } from './circuitos/trazados';
import type { Marca, Renglon } from './copa';
import { nivelDe, type Carrera } from './sim';

type Quien = (id: number) => Persona;
/** "0:34.52". */
export const reloj = (t: number): string => { const c = Math.round(t * 100), s = Math.floor(c / 100) % 60, d = c % 100; return `${Math.floor(c / 6000)}:${s < 10 ? '0' : ''}${s}.${d < 10 ? '0' : ''}${d}`; };
const tinte = (p: Persona): string => `--c:${css(color(p.c))}`;

export function afiche(o: { circuito: Circuito; copa: boolean; vueltas: number; gente: Comun['gente']; lider: number | null; auto: (id: number) => number; qr: string; record?: Marca }): string {
  const t = TRAZADOS[o.circuito];
  return `<i class="gp-marco gp-m1"></i><i class="gp-marco gp-m2"></i><i class="gp-marco gp-m3"></i>
    <ul class="gp-suben">${o.gente.map((g) => `<li class="${g.on ? '' : 'gp-ido'}" style="${tinte(g)}"><img src="${caraUrl(g, g.on ? 'feliz' : 'susto', 128)}" alt=""><b>${esc(g.n)}</b><span>${AUTOS[o.auto(g.id)].nombre}${g.id === o.lider ? ' · manda' : ''}</span></li>`).join('')}</ul>
    <div class="gp-pie ${o.qr ? 'gp-conqr' : ''}"><div class="gp-titulo"><h1 class="gp-largo${Math.ceil(t.nombre.length / 6)}">${t.nombre}</h1>
      <p>${o.copa ? '<b>Gran Premio</b> de cuatro circuitos, por puntos' : `<b>Una carrera</b> a ${o.vueltas} vueltas`}. ${o.copa ? 'Arranca en La Costanera.' : `${t.lema}.`}${o.record ? ` Mejor vuelta: ${esc(o.record.n)}, ${reloj(o.record.t)}` : ''}</p>
      <ol>${ORDEN.map((c) => `<li class="${c === o.circuito ? 'on' : ''}">${TRAZADOS[c].nombre}</li>`).join('')}</ol></div>
      ${o.qr ? `<div class="gp-entra"><p>${o.gente.length ? 'Hay lugar para ocho' : 'Escaneá y elegí tu vehículo'}</p><div class="gp-qr">${o.qr}</div></div>` : ''}</div>`;
}

export function cortina(c: Circuito): string {
  const a = AFICHES[c], t = TRAZADOS[c];
  // El mismo cielo en franjas del circuito, a pantalla llena.
  return `${a.cielo.slice().reverse().map(([, x], i, l) => `<i style="background:#${x};height:${100 / l.length + 0.2}%;top:${(100 / l.length) * i}%"></i>`).join('')}<s style="background:#${a.astro.color}"></s><s class="gp-suelo" style="background:#${a.suelo[0]}"></s><s class="gp-ruta" style="background:#${a.ruta.asfalto[0]}"></s><div><h1>${t.nombre}</h1><p>${t.lema}</p></div>`;
}

export function enCarrera(j: Carrera, quien: Quien, solo: number | null, numero: number): string {
  const orden = j.orden(), punta = orden[0], vuelta = Math.min(j.vueltas, Math.max(1, (solo !== null ? j.de(solo)!.vuelta : punta.vuelta) + 1)), yo = solo !== null ? orden.findIndex((c) => c.id === solo) : -1, nivel = yo >= 0 ? nivelDe(orden[yo].carga) : 0;
  return `<ol class="gp-orden">${orden.map((c, i) => { const p = quien(c.id); return `<li class="${c.id >= 100 ? 'gp-vecino' : ''}" style="${tinte(p)}"><i>${i + 1}</i><b>${esc(p.n)}</b></li>`; }).join('')}</ol>
    <div class="gp-vuelta"><b>${vuelta === j.vueltas ? 'Última vuelta' : `Vuelta ${vuelta} de ${j.vueltas}`}</b>${numero >= 0 ? `<span>Carrera ${numero + 1} de ${ORDEN.length}</span>` : ''}</div>
    ${yo >= 0 ? `<div class="gp-yo"><b>${yo + 1}<small>º</small></b><p class="gp-n${nivel}"><i></i><i></i><i></i></p></div>` : ''}`;
}

export function tablaMedia(t: readonly Renglon[], quien: Quien, j: Carrera, sigue: Circuito): string {
  const s = TRAZADOS[sigue];
  return `<div class="gp-hoja"><h1>Así va el Gran Premio</h1><ol>${t.map((r, i) => { const p = quien(r.id); return `<li style="${tinte(p)};animation-delay:${i * 70}ms"><i>${i + 1}</i><img src="${caraUrl(p, r.puesto === 1 ? 'feliz' : 'bien', 128)}" alt=""><b>${esc(p.n)}</b><span>${j.de(r.id) ? `Llegó ${r.puesto}.º` : 'No corrió'}</span><u>+${r.ultima}</u><em>${r.puntos}</em></li>`; }).join('')}</ol></div>
    <div class="gp-sigue"><p>Ahora viene</p><h2>${s.nombre}</h2><p>${s.lema}</p></div>`;
}

export function cuadroFinal(orden: number[], quien: Quien, premios: readonly Premio[], j: Carrera, copa: readonly Renglon[] | null, circuito: Circuito, record?: { n: string; t: number; ya?: boolean }): string {
  const de = (id: number) => premios.find((p) => p.id === id), g = quien(orden[0]), uno = de(orden[0]), valor = (id: number) => (copa ? `${copa.find((r) => r.id === id)?.puntos ?? 0} puntos` : reloj(j.de(id)?.llego ?? 0));
  return `<div class="gp-pie"><div class="gp-ganador" style="${tinte(g)}"><h1>Ganó ${esc(g.n)}</h1><p><b>${uno?.titulo ?? ''}</b><br>${uno?.por ?? ''} · ${valor(orden[0])}</p>${record?.ya ? `<p class="gp-record">Mejor vuelta de ${TRAZADOS[circuito].nombre}: ${esc(record.n)}, ${reloj(record.t)}</p>` : ''}</div>
    <ol>${orden.slice(1).map((id, i) => { const p = quien(id), t = de(id); return `<li style="${tinte(p)}"><i>${i + 2}</i><b>${esc(p.n)}</b><em>${t?.titulo ?? ''}</em><span>${t?.por ?? ''} · ${valor(id)}</span></li>`; }).join('')}</ol></div>`;
}
