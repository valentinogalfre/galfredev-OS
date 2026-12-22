export const esc = (t: string): string => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Un bloque de la pared que solo se rehace si cambió: tocar la página de más le saca cuadros al juego. */
export function lamina(clase: string, en: HTMLElement = document.body): (html: string | null) => HTMLElement {
  const el = document.createElement('section');
  el.className = clase;
  el.style.display = 'none';
  en.appendChild(el);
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
