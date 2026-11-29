// Casco de cerámica, visor de vidrio y orejas de radio. Se hornea una miniatura por color y silueta.
const shells = new Map<string, HTMLCanvasElement>();
export function mascot(color: string, variant: number): HTMLCanvasElement {
  const shape = Math.abs(variant)%3, key = color + shape;
  const cached = shells.get(key); if (cached) return cached;
  const tile = document.createElement('canvas'); tile.width = 96; tile.height = 88;
  const c = tile.getContext('2d')!; c.scale(2,2); c.translate(24,24);
  const oval = (x: number,y: number,rx: number,ry: number,fill: string | CanvasGradient, angle = 0) => {
    c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,Math.PI*2); c.fillStyle = fill; c.fill();
  };
  for (const side of [-1,1]) {
    const h = [6,9,4][shape];
    oval(side*10,-10-h/2,4,h,'#283742',side*0.38);
    oval(side*10,-11-h/2,2.5,h-1,color,side*0.38);
  }
  const enamel = c.createRadialGradient(-6,-10,0,1,1,21);
  enamel.addColorStop(0,'#fffaf0'); enamel.addColorStop(.4,color); enamel.addColorStop(.87,color); enamel.addColorStop(1,'#243544');
  oval(0,0,18,15,'#17232e'); oval(-.5,-1,16.8,14,enamel);
  const glass = c.createLinearGradient(0,-10,0,10); glass.addColorStop(0,'#52757a'); glass.addColorStop(.55,'#233543'); glass.addColorStop(1,'#121c29');
  oval(4,0,11.7,8.8,glass); oval(.5,-1,1.6,2.4,'#fff9e8'); oval(9,-1,1.6,2.4,'#fff9e8');
  oval(-1.5,3,2.2,1,'#d88587'); oval(11,3,1.7,1,'#d88587');
  c.strokeStyle = '#f1ede6'; c.lineWidth = 1; c.beginPath(); c.arc(4.8,1.6,2,0.15,2.9); c.stroke();
  oval(-7,-9,4.6,1.7,'rgba(255,255,255,.75)',-.4); oval(-14,0,2.6,4,'#d6d8ca');
  c.fillStyle = color; c.fillRect(-16,4,4,2);
  c.fillStyle = '#d8ddd3'; c.fillRect(-14,7,3,1);
  oval(7,-5,3.3,.8,'rgba(218,242,235,.54)',.12);
  if (shape === 1) {
    c.strokeStyle='#7c8b93'; c.lineWidth=1.5;
    c.beginPath(); c.moveTo(-13,-9); c.lineTo(-17,-19); c.stroke();
    oval(-17,-20,2.2,2.2,color);
  }
  shells.set(key,tile); return tile;
}
