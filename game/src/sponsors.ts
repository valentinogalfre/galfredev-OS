import gallery from './assets/brands/gallery.png';

// Cada celda contiene el arte oficial con su margen de seguridad, no texto compuesto.
export const SPONSORS = ['Claude', 'Supabase', 'Vercel', 'Grok', 'Codex', 'Devin', 'galfredev', 'Next.js', 'Turborepo', 'Godot'] as const;
export const GALLERY = { url: gallery, columns: 2, rows: 8, cellW: 512, cellH: 128 };
let image: HTMLImageElement | undefined;
function atlas(): HTMLImageElement {
  if (!image) { image = new Image(); image.src = gallery; }
  return image;
}
export function onGalleryReady(draw: () => void): void {
  const img = atlas();
  if (img.complete && img.naturalWidth) draw();
  else img.addEventListener('load', draw, { once: true });
}
export function sponsorStrip(): string {
  return `<div class="sponsors-strip"><b>GALERÍA TECH · SIN AFILIACIÓN</b><div style="display:flex;flex-wrap:wrap;margin-top:5px">${SPONSORS.map((name,i) => `<span role="img" aria-label="${name}" style="width:72px;height:18px;margin:2px;background:url('${gallery}') ${-(i%2)*72}px ${-(i>>1)*18}px / 144px 144px"></span>`).join('')}</div></div>`;
}
export function drawSponsorBoard(ctx: CanvasRenderingContext2D, name: typeof SPONSORS[number], x: number, y: number, w: number, h: number, alpha = 1): void {
  const img = atlas();
  if (!img.naturalWidth) return;
  const i = SPONSORS.indexOf(name), scale = Math.min(w / GALLERY.cellW, h / GALLERY.cellH);
  const dw = GALLERY.cellW * scale, dh = GALLERY.cellH * scale;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.drawImage(img, (i%2)*512, (i>>1)*128, 512, 128, x+(w-dw)/2, y+(h-dh)/2, dw, dh);
  ctx.restore();
}
