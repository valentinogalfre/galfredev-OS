/** Sponsors tech & IA compartidos en los cuatro juegos de galfredev OS. */
export interface Sponsor {
  name: string;
  tag: string;
  accent: string;
}

export const SPONSORS: readonly Sponsor[] = [
  { name: 'CLAUDE', tag: 'ANTHROPIC', accent: '#d97757' },
  { name: 'SUPABASE', tag: 'POSTGRES', accent: '#3ecf8e' },
  { name: 'VERCEL', tag: 'DEPLOY', accent: '#f1ede6' },
  { name: 'GROK', tag: 'xAI', accent: '#e4a32b' },
  { name: 'CODEX', tag: 'OPENAI', accent: '#6cc4f0' },
  { name: 'DEVIN', tag: 'COGNITION', accent: '#38e8ff' },
  { name: 'GALFREDEV', tag: 'STUDIO', accent: '#e4a32b' },
];

/** Dibuja un cartel de sponsor con estética editorial galfredev OS sobre un canvas 2D. */
export function drawSponsorBoard(
  ctx: CanvasRenderingContext2D,
  s: Sponsor,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.88,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#111111';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(241, 237, 230, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = s.accent;
  ctx.fillRect(x, y, 4, h);
  ctx.fillStyle = '#f1ede6';
  ctx.font = `800 ${Math.max(10, Math.round(h * 0.44))}px Archivo, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s.name, x + w / 2 + 2, y + h * 0.52);
  ctx.restore();
}
