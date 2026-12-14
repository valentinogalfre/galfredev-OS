/** Los botones disparan click. Las palancas y zonas de juego usan Pointer Events. */
export function holdStill(): void {
  const active = { passive: false };
  const stop = (e: Event) => { if (e.cancelable) e.preventDefault(); };
  const editable = 'input, textarea, select, [contenteditable]';
  for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu']) {
    document.addEventListener(type, (e) => {
      if (!(e.target as Element)?.closest?.(editable)) stop(e);
    }, active);
  }

  // iOS puede ignorar el viewport. Bloquear el gesto sin perder el segundo comando
  // ni generar un click al terminar de desplazar una lista.
  let last = -Infinity, x = 0, y = 0, moved = false;
  document.addEventListener('touchstart', (e) => {
    moved = e.touches.length !== 1;
    x = e.touches[0].clientX;
    y = e.touches[0].clientY;
    if (moved) last = -Infinity;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (Math.abs(t.clientX - x) > 8 || Math.abs(t.clientY - y) > 8) moved = true;
    if (e.touches.length > 1) stop(e);
  }, active);
  document.addEventListener('touchcancel', () => { last = -Infinity; moved = true; });
  document.addEventListener('touchend', (e) => {
    const target = e.target as Element;
    if (moved || e.touches.length || target.closest(editable)) { last = -Infinity; return; }
    const now = performance.now(), quick = now - last < 400;
    last = now;
    if (!quick || !e.cancelable || e.defaultPrevented) return;
    e.preventDefault();
    // El control que reaccionó a pointerdown no debe volver a dispararse.
    if (!target.isConnected || target.closest('.zone, .kick, .flip-zone, .pad.nitro, .pad.brake')) return;
    target.closest<HTMLElement>('button, a, [role="button"], [data-set], [data-act]')?.click();
  }, active);

  const fit = () => {
    const view = window.visualViewport;
    const root = document.documentElement.style;
    root.setProperty('--w', Math.round(view?.width ?? innerWidth) + 'px');
    root.setProperty('--h', Math.round(view?.height ?? innerHeight) + 'px');
  };
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', () => setTimeout(fit, 250));
  window.visualViewport?.addEventListener('resize', fit);
}

/** Pantalla completa solo por pedido explícito, incluso al volver de otro programa. */
export function goFull(): void {
  const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  const doc = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
  const full = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
  const sync = () => {
    root.classList.toggle('gd-full', full());
    document.querySelectorAll('.gd-expand').forEach(b => b.setAttribute('aria-pressed', String(full())));
  };
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  document.addEventListener('click', async e => {
    if (!(e.target as Element).closest('.gd-expand')) return;
    document.getElementById('gd-hint')?.remove();
    try {
      if (full()) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else doc.webkitExitFullscreen?.();
        return;
      }
      if (root.requestFullscreen && doc.fullscreenEnabled) {
        await root.requestFullscreen({ navigationUI: 'hide' });
        return;
      }
      if (root.webkitRequestFullscreen) { root.webkitRequestFullscreen(); return; }
    } catch { /* El navegador puede rechazar la solicitud incluso desde un toque. */ }
    const hint = document.createElement('button');
    hint.id = 'gd-hint';
    hint.type = 'button';
    hint.textContent = /iPhone|iPad|iPod/.test(navigator.userAgent)
      ? 'Para ocultar las barras, usá Compartir → Agregar a inicio y abrí el mando desde ahí. Si hace falta, volvé a escanear el QR.'
      : 'El navegador no permite pantalla completa. El mando ya se ajusta al área visible.';
    hint.onclick = () => hint.remove();
    document.body.appendChild(hint);
    setTimeout(() => hint.remove(), 8000);
  });
}
