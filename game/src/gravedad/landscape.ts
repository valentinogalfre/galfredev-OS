import type { MapId } from './protocol';

const palettes = {
  lab: ['#11263b','#173a50','#225469','#a4e7df'], reactor: ['#192b2b','#23413a','#365648','#c8e597'],
  inversor: ['#29223c','#3e3055','#594367','#ecc6e1'], caos: ['#2e232b','#4a3135','#68433b','#edba84'],
};
let current: MapId | undefined, panel: HTMLCanvasElement;
export function skyline(ctx: CanvasRenderingContext2D, map: MapId, cam: number): void {
  if (map!==current) {
    current=map; panel=document.createElement('canvas'); panel.width=1024; panel.height=438;
    const g=panel.getContext('2d')!, colors=palettes[map];
    // El halo, la arquitectura y los tres planos se hornean juntos, no en cada cuadro.
    const halo = g.createRadialGradient(748, 108, 12, 748, 108, 164);
    halo.addColorStop(0, colors[3]); halo.addColorStop(1, 'transparent');
    g.globalAlpha = .26; g.fillStyle = halo; g.fillRect(584, 0, 328, 272);
    g.globalAlpha = 1; g.fillStyle = colors[1];
    if (map === 'inversor') {
      for (const [x,y,r] of [[748,104,58],[666,68,14]]) {
        g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
        g.strokeStyle=colors[2]; g.lineWidth=4; g.stroke();
      }
      g.beginPath(); g.ellipse(748,104,97,14,-.32,0,Math.PI*2); g.stroke();
    } else {
      for (let i=0; i<5; i++) {
        const x=72+i*185, y=72+(i*47%64);
        if (map === 'reactor') {
          g.beginPath(); g.moveTo(x,y); g.bezierCurveTo(x+8,y+52,x+15,y+61,x-14,215);
          g.lineTo(x+98,215); g.bezierCurveTo(x+65,y+61,x+71,y+52,x+80,y); g.closePath(); g.fill();
          g.fillStyle=colors[2]; g.fillRect(x,y,80,5);
          g.fillStyle=colors[1];
        } else if (map === 'lab') {
          g.fillRect(x,y+32,74,146); g.fillRect(x+8,y+26,58,6); g.fillRect(x+49,y,3,28);
          g.fillStyle=colors[2]; for(let k=0;k<5;k++) g.fillRect(x+8+k*12,y+48,7,3);
          g.fillStyle=colors[1];
        } else {
          g.fillRect(x,y,20,158); g.fillRect(x+48,y+35,15,125);
          g.fillStyle=colors[2]; g.fillRect(x-2,y,24,6); g.fillRect(x+46,y+35,19,6);
          g.fillStyle=colors[1];
        }
      }
    }
    for (let layer=0;layer<3;layer++) {
      g.fillStyle=colors[layer]; g.beginPath(); g.moveTo(0,438);
      for (let i=0;i<=32;i++) {
        const a=i*Math.PI/16, h=146+layer*47+Math.sin(a*3+layer)*27+Math.cos(a*5-layer)*16;
        g.lineTo(i*32,h); if (map==='lab' || map==='reactor') g.lineTo((i+1)*32,h);
      }
      g.lineTo(1024,438); g.closePath(); g.fill();
    }
    // Operarios sobre una pasarela en la distancia, nunca en las plataformas jugables.
    g.fillStyle=colors[0]; g.fillRect(218,162,118,4);
    g.fillRect(224,166,4,76); g.fillRect(329,166,4,76);
    for(const x of [236,251,314]) {
      g.fillRect(x,150,4,4); g.fillRect(x-1,155,6,7);
    }
    g.fillStyle=colors[3];
    for (let i=0;i<74;i++) {
      const x=i*137%1024, y=263+(i*53%48); g.globalAlpha=.20+(i%4)*.09;
      g.fillRect(x,y,i%6===0?9:3,2);
    }
    const depth = g.createLinearGradient(0,286,0,438);
    depth.addColorStop(0,'rgba(8,14,22,0)'); depth.addColorStop(1,'rgba(8,14,22,.80)');
    g.globalAlpha=1; g.fillStyle=depth; g.fillRect(0,286,1024,152);
  }
  const offset=-(cam*.12%1024); ctx.globalAlpha=.72;
  for (let x=offset;x<1280;x+=1024) ctx.drawImage(panel,x,282);
  ctx.globalAlpha=1;
}
