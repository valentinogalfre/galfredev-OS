import { POD_DESCENT, POD_UNLATCH, type SupplyBeacon } from './sim';

/** Misma carcasa en vuelo, cerrada en tierra y abierta para recoger. */
export function capsule(c: CanvasRenderingContext2D, x: number, y: number, open: number): void {
  c.save(); c.translate(x,y);
  c.fillStyle='#161b1d'; c.fillRect(-22,-17,44,32);
  c.fillStyle='#76786b'; c.fillRect(-19,-14,38,24);
  c.fillStyle='#404944'; c.fillRect(-18,-5,36,16);
  c.fillStyle='#b09156'; c.fillRect(-18,-5,36,4);
  for (const side of [-1,1]) {
    c.fillStyle='#2c3534'; c.fillRect(side*14-3,-16,6,30);
    c.fillStyle='#a3a396'; c.fillRect(side*14-3,-16,2,21);
    c.fillStyle='#1d2425'; c.fillRect(side*16-5,11,11,5);
    c.fillStyle='#b8b7a2'; c.fillRect(side*16-5,11,11,2);
  }
  c.fillStyle='#202724'; c.fillRect(-11,-17,22,9);
  c.fillStyle=open ? '#a8c89c' : '#edb966'; c.fillRect(-4,-11,8,2);
  for (const side of [-1,1]) {
    c.save(); c.translate(side*18,-15); c.rotate(side*open*.98);
    c.fillStyle='#c5bda3'; c.fillRect(side===1?-18:0,-4,18,6);
    c.fillStyle='#687169'; c.fillRect(side===1?-16:2,-2,14,4);
    c.restore();
  }
  c.restore();
}

export function drawDrop(c: CanvasRenderingContext2D, pod: SupplyBeacon, time: number): void {
  const { x, y, timer } = pod;
  const t = Math.max(0, Math.min(1,(POD_DESCENT+POD_UNLATCH-timer)/POD_DESCENT));
  c.save(); c.translate(x,y);
  const radius=30+(1-t)*16;
  c.strokeStyle='rgba(225,192,119,.76)'; c.lineWidth=2;
  for(let i=0;i<4;i++) {
    c.beginPath(); c.ellipse(0,0,radius,radius*.52,0,i*Math.PI/2+.15,i*Math.PI/2+.98); c.stroke();
  }
  c.fillStyle='rgba(10,15,17,.34)'; c.beginPath();
  c.ellipse((1-t)*44,3,12+t*14,5+t*7,0,0,Math.PI*2); c.fill();
  if(t>0) {
    const height=(1-t)*(1-t)*245, drift=(1-t)*Math.sin(time*2.5)*20;
    c.save(); c.translate(drift,-height);
    if (t<.99) {
      const spread=32*(1-t*.35);
      c.strokeStyle='#b7b7aa'; c.lineWidth=1.5; c.beginPath();
      for(const side of [-1,1]) { c.moveTo(side*16,-16); c.lineTo(side*spread,-50); }
      c.stroke(); c.fillStyle='#a29c82'; c.beginPath();
      c.moveTo(-spread,-50); c.quadraticCurveTo(-spread*.68,-83,0,-82);
      c.quadraticCurveTo(spread*.8,-82,spread,-50);
      c.quadraticCurveTo(0,-61,-spread,-50); c.fill();
      c.fillStyle='#6d7164'; c.beginPath(); c.moveTo(-5,-81);
      c.quadraticCurveTo(-10,-70,-10,-57); c.lineTo(4,-58); c.lineTo(0,-82); c.fill();
    }
    capsule(c,0,0, t<1 ? 0 : Math.max(0,1-timer/POD_UNLATCH)); c.restore();
  }
  c.font='700 13px Archivo, sans-serif'; c.textAlign='center'; c.fillStyle='#f1e8d3';
  c.fillText(timer>POD_UNLATCH ? `CÁPSULA · ${Math.ceil(timer-POD_UNLATCH)} s` : 'ABRIENDO',0,35);
  c.restore();
}
