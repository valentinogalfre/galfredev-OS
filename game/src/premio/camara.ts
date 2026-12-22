/** La cámara de atrás del auto. La usan los celulares, y la pared cuando juega uno solo. */
import type { PerspectiveCamera } from 'three';
import type { Visto } from './cuadro';
import { lugar, nuevoLugar, type Pista } from './pista';

const va = (de: number, a: number, k: number): number => de + (a - de) * Math.min(1, k);

export class Detras {
  private quien = -1;
  private d = 0; private lejos = 9; private angulo = 62; private rolido = 0; private alto = 0; private sacudon = 0; private hora = 0;
  private readonly p = nuevoLugar(); private readonly m = nuevoLugar();

  /** Un golpe, de 0 a 1. */
  golpe(fuerza: number): void { this.sacudon = Math.max(this.sacudon, fuerza); }

  poner(c: PerspectiveCamera, pista: Pista, a: Visto, dt: number): void {
    const nuevo = a.id !== this.quien, k = nuevo ? 1 : dt, alta = a.auto === 1 || a.auto === 2;
    this.quien = a.id;
    this.hora += dt;
    this.d = va(this.d, a.d, nuevo ? 1 : k * 7);
    // Con turbo se abre y se queda un poco atrás: se siente el envión.
    this.lejos = va(this.lejos, (alta ? 11.4 : 9.4) + (a.turbo ? 2.2 : 0) - (a.frena ? 1.2 : 0), nuevo ? 1 : k * 3);
    this.angulo = va(this.angulo, 58 + a.v * 0.12 + (a.turbo ? 9 : 0), nuevo ? 1 : k * 4);
    this.rolido = va(this.rolido, a.giro * 0.035 + a.cola * 0.05, nuevo ? 1 : k * 4);
    this.alto = va(this.alto, a.alto, nuevo ? 1 : k * 3);
    this.sacudon = Math.max(0, this.sacudon - dt * 2.4);
    const p = lugar(pista, a.s - this.lejos, this.d * 0.86, this.p), m = lugar(pista, a.s + 15, this.d * 0.6, this.m), t = this.sacudon * this.sacudon * 0.55, tiembla = a.afuera && a.v > 12 ? 0.05 : 0;
    c.position.set(p.x + Math.sin(this.hora * 71) * (t + tiembla), p.y + (alta ? 5.1 : 4.1) + this.alto * 0.45 + Math.sin(this.hora * 83) * (t + tiembla), p.z + Math.cos(this.hora * 67) * t);
    c.lookAt(m.x, m.y + 1.1 + this.alto * 0.35, m.z);
    c.rotateZ(this.rolido);
    if (Math.abs(c.fov - this.angulo) > 0.05) { c.fov = this.angulo; c.updateProjectionMatrix(); }
  }
}
