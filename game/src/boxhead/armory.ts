import type { WeaponId } from './protocol';
import type { Projectile } from './sim';

// Perfiles de utilería de 32×13, vistos de costado; la boca mira a la derecha.
const profiles: Record<WeaponId, readonly string[]> = {
  pistol:  ['  hhhhhhhhh', '  ssssssssb', '  ssddddd  ', '  bb  d    ', '  bbdd     '],
  uzi:     ['    hhhhhhhhh  ', ' dhhssssssssshh', ' ddddsbbbssssbb', '    bb ds     ', '    bb dd     ', '       dd     '],
  shotgun: ['       hhhhhhhhhhhhhhh', '  wwwwwssssssssssssssb', ' wwwwwdbbbbwwwwwbbbbbb', ' www  bb   wwwww      '],
  rocket:  ['  bb             bb ', ' bhhhhhhhhhhhhhhhoo ', 'boooggggggggggggooo ', 'boooggggggggggggooo ', ' boogggsssbbbsssooo ', '  bb   bb dd     bb '],
  railgun: ['      ss    hhhhhhhhhh', ' wwwsssssssshsssssssso', ' wwwssccsccsccccccccco', ' ww bbbbbbbbhbbbbbbbbo', '     bb               '],
  grenade: ['   hh  ', '   bhh ', '  ggg b', ' gogg b', ' ggggd ', ' dgggd ', '  ddd  '],
  barrel:  ['  hhhhhh  ', ' hrrrrrrh ', ' brrrorrb ', ' ssssssss ', ' brrrorrb ', ' brrrorrb ', ' ssssssss '],
  wall:    [' hhhhhhhhhhhh', ' ssssbsssssss', ' ssssbsssssss', ' bbbbbbbbbbbb', ' ssssssssbsss', ' dddddddddddd'],
  mine:    ['     r    ', '   ghhgg  ', '  ggggggd ', ' dgggggggd', ' bbbbbbbbb'],
};
const ink: Record<string,string> = {
  h:'#d4d4ba',s:'#829093',b:'#1e282b',d:'#394346',w:'#926b49',
  g:'#75805a',o:'#c2a666',c:'#a2d8dc',r:'#ad5043',
};
const cache = new Map<WeaponId, HTMLCanvasElement>();
export function weaponSprite(weapon: WeaponId): HTMLCanvasElement {
  let image = cache.get(weapon);
  if (!image) {
    const rows = profiles[weapon];
    image = document.createElement('canvas');
    image.width = Math.max(...rows.map(row=>row.length)); image.height = rows.length;
    const c = image.getContext('2d')!;
    rows.forEach((row,y) => {
      for (let x=0;x<row.length;x++) if (ink[row[x]]) {
        c.fillStyle=ink[row[x]]; c.fillRect(x,y,1,1);
      }
    });
    cache.set(weapon,image);
  }
  return image;
}

export function heldWeapon(c: CanvasRenderingContext2D, w: WeaponId,
  x: number, y: number, ax: number, ay: number, recoil: number): void {
  const image=weaponSprite(w), wpx=image.width*1.5, hpx=image.height*1.5;
  c.save(); c.translate(x,y);
  // Espejar al apuntar a la izquierda mantiene la empuñadura hacia abajo.
  const s=ax<0 ? -1 : 1;
  c.transform(ax,ay,-ay*s,ax*s,0,0);
  c.imageSmoothingEnabled=false;
  c.drawImage(image,4-recoil,-hpx*.5,wpx,hpx);
  c.fillStyle='#d3aa84'; c.fillRect(5-recoil,1,5,4);
  c.restore();
}

export function drawProjectile(c: CanvasRenderingContext2D, b: Projectile): void {
  if (b.skin === 'grenade') {
    const h = Math.max(0, Math.sin(Math.PI*b.life/.72))*17;
    c.fillStyle='rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(b.x,b.y,6,3,0,0,Math.PI*2); c.fill();
    c.fillStyle='#99a778'; c.fillRect(b.x-4,b.y-5-h,8,8);
    c.fillStyle='#dee0bf'; c.fillRect(b.x-1,b.y-7-h,4,2); return;
  }
  if (b.skin === 'demon') {
    c.fillStyle=b.color; c.beginPath(); c.arc(b.x,b.y,b.r,0,Math.PI*2); c.fill();
    c.fillStyle='#ffce79'; c.fillRect(b.x-2,b.y-2,4,4); return;
  }
  const rail=b.skin==='railgun', rocket=b.skin==='rocket', pellet=b.skin==='shotgun';
  const tail=rail ? .045 : rocket ? .035 : pellet ? .006 : b.skin==='uzi' ? .013 : .021;
  c.strokeStyle=rocket ? '#d39766' : rail ? '#7fafb7' : b.color;
  c.lineWidth=rocket ? 4 : rail ? 3 : pellet ? 2.5 : 2;
  c.beginPath(); c.moveTo(b.x-b.vx*tail,b.y-b.vy*tail); c.lineTo(b.x,b.y); c.stroke();
  if (rocket) {
    c.strokeStyle='#baba9e'; c.lineWidth=6; c.beginPath(); c.moveTo(b.x,b.y);
    c.lineTo(b.x+b.vx*.014,b.y+b.vy*.014); c.stroke();
  } else if (rail) {
    c.strokeStyle='#e4efea'; c.lineWidth=1; c.stroke();
  }
}
