/** Por qué la sala dejó afuera a este celular. */
export type Afuera = 'room' | 'name' | 'full' | 'moved' | 'out';

/** El aviso de quien quedó afuera, y si tiene sentido volver a probar desde acá. */
export const AFUERA: Record<Afuera, { titulo: string; texto: string; volver: boolean }> = {
  room: { titulo: 'Esta sala ya cerró', texto: 'Escaneá de nuevo el código de la pared.', volver: false },
  name: { titulo: 'Ese nombre no sirve', texto: 'Escaneá de nuevo el código y probá con otro.', volver: false },
  full: { titulo: 'La sala está llena', texto: 'Cuando alguien salga, entrás vos.', volver: true },
  moved: { titulo: 'Se abrió en otro lado', texto: 'Este control está abierto en otra pestaña o en otro celular.', volver: true },
  out: { titulo: 'Te sacaron de la sala', texto: 'Si fue sin querer, podés volver a entrar.', volver: true },
};

/** La pantalla del que quedó afuera, igual en todos los juegos. */
export function pantallaAfuera(code: Afuera): string {
  const a = AFUERA[code];
  return `<div class="screen"><div class="box"><div class="title">${a.titulo}</div><div style="margin-top:8px;opacity:.75">${a.texto}</div>`
    + `${a.volver ? '<button type="button" class="btn primary" style="margin-top:16px" data-volver>Volver a entrar</button>' : ''}</div></div>`;
}

/** Volver es recargar: la página se presenta de nuevo con el mismo nombre. */
export function engancharAfuera(root: ParentNode): void {
  const again = root.querySelector<HTMLElement>('[data-volver]');
  if (again) again.onclick = () => location.reload();
}
