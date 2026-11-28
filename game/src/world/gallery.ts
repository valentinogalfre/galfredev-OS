import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GALLERY, SPONSORS } from '../sponsors';
import { place, type Track } from './track';

/** Una textura y dos mallas para toda la galería de cada circuito. */
export function roadsideGallery(scene: THREE.Scene, track: Track, offset: number, height: number, anisotropy: number): void {
  const prints: THREE.BufferGeometry[] = [], supports: THREE.BufferGeometry[] = [];
  const anchor = new THREE.Object3D();
  SPONSORS.forEach((_, i) => {
    const side = i % 2 ? 1 : -1;
    place(track, (i + 0.35) * track.length / SPONSORS.length, side * offset, anchor);
    anchor.rotateY(Math.PI + side * 0.5); anchor.position.y += height; anchor.updateMatrix();
    const face = new THREE.PlaneGeometry(12, 3), uv = face.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, (i%2 + uv.getX(j))/GALLERY.columns, 1-((i>>1)+1-uv.getY(j))/GALLERY.rows);
    prints.push(face.applyMatrix4(anchor.matrix));
    supports.push(new THREE.BoxGeometry(12.2,3.2,0.35).translate(0,0,-0.2).applyMatrix4(anchor.matrix));
    for (const x of [-4,4]) supports.push(new THREE.BoxGeometry(0.28,height+2,0.28).translate(x,-(height+2)/2,-0.22).applyMatrix4(anchor.matrix));
    if (i % 3 === 0) {
      for (const x of [-1.5, -.7, .6, 1.4]) {
        supports.push(new THREE.BoxGeometry(.48,.90,.34).translate(x,.94-height,.55).applyMatrix4(anchor.matrix));
        supports.push(new THREE.BoxGeometry(.32,.35,.32).translate(x,1.57-height,.55).applyMatrix4(anchor.matrix));
      }
    }
  });
  const map = new THREE.TextureLoader().load(GALLERY.url); map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(4, anisotropy);
  scene.add(new THREE.Mesh(mergeGeometries(prints)!, new THREE.MeshBasicMaterial({map, toneMapped:false})),
    new THREE.Mesh(mergeGeometries(supports)!, new THREE.MeshLambertMaterial({color:0x485058})));
}
