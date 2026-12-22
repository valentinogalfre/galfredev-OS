/**
 * Cómo se ve un puesto. La partida la lleva su juego; acá solo se dibuja lo que pasa: dónde está cada cosa, qué gesto
 * hace cada muñeco y qué suena. Cada puesto tiene la suya, en `<puesto>.vista.ts`.
 */
import * as THREE from 'three';
import type { Doll, Models } from '../gfx.ts';
import type { Sound } from '../sound.ts';
import type { Game, GameEvent } from './juego.ts';

export type Tone = 'bien' | 'mal' | 'oro' | 'liso';

export interface Ctx {
  models: Models;
  world: THREE.ShaderMaterial;
  /** El mismo material, para lo que va de a muchos: aparte, así la placa no cambia de programa a cada rato. */
  many: THREE.ShaderMaterial;
  /** El material pintado del color de ese asiento. */
  team(seat: number): THREE.ShaderMaterial;
  color(seat: number): number;
  dolls: Doll[];
  sound: Sound;
  /** Un texto que sube y se va, en un lugar del puesto. */
  label(from: THREE.Object3D, x: number, y: number, z: number, text: string, tone: Tone): void;
  burst(from: THREE.Object3D, x: number, y: number, z: number, n: number, hex: number, speed: number, life: number): void;
  shake(v: number): void;
  /** Si ese asiento lo juega un muñeco del club: no hace falta festejarle cada cosa con un cartel. */
  quiet(seat: number): boolean;
}

/** De tres cuartos hacia el puesto: se ve la cara sin dejar de mirar adonde juega. */
export const PERFIL = Math.PI * 0.72;
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export abstract class Stand {
  readonly group = new THREE.Group();
  /** Desde dónde mira la cámara y a dónde, en las coordenadas del puesto. */
  abstract readonly cam: readonly [number, number, number, number, number, number];
  protected readonly ctx: Ctx;
  protected n = 0;
  /** Lo que se arma para una partida y se tira al terminar. */
  protected readonly temp = new THREE.Group();
  private readonly set: THREE.BufferGeometry | null;

  /** [set] es el decorado fijo; los relámpagos no llevan, porque se juegan en la plaza. */
  constructor(ctx: Ctx, set?: string) {
    this.ctx = ctx;
    this.set = set ? ctx.models[set] : null;
    this.group.add(this.temp);
  }

  /** El decorado fijo: la plaza lo suma a la malla de todo lo que no se mueve. */
  takeSet(): THREE.BufferGeometry | null { return this.set; }

  protected mesh(name: string, material: THREE.Material = this.ctx.world, parent: THREE.Object3D = this.temp): THREE.Mesh {
    const m = new THREE.Mesh(this.ctx.models[name], material);
    m.frustumCulled = false;
    parent.add(m);
    return m;
  }

  /** Arranca una partida: trae a los muñecos y arma lo que haga falta. */
  enter(game: Game): void {
    this.clear();
    this.n = game.n;
    for (let s = 0; s < this.n; s++) {
      const d = this.ctx.dolls[s];
      this.temp.add(d.mesh);
      d.mesh.scale.setScalar(1);
      d.mesh.visible = true;
      d.baseY = 0;
      d.pose = 'quieto';
      d.mood = 'normal';
    }
    this.build(game);
  }

  clear(): void {
    this.n = 0;
    for (const child of this.temp.children.slice()) this.temp.remove(child);
  }

  protected abstract build(game: Game): void;
  abstract update(game: Game, dt: number, time: number): void;
  abstract event(game: Game, e: GameEvent): void;
  /** Lo que grita el pregonero ahora mismo, para el cartel grande. */
  sign(_game: Game): string | null { return null; }
  /** Lo que se mueve aunque no se esté jugando. */
  idle(_dt: number, _time: number): void { /* la mayoría se queda quieta */ }
}

/** Muchas cosas iguales en una sola llamada de dibujo: las latas, los patos. */
export class Muchos {
  readonly mesh: THREE.InstancedMesh;
  /** Se mueve esta y después se guarda con `put`. */
  readonly one = new THREE.Object3D();
  constructor(shape: THREE.BufferGeometry, material: THREE.Material, count: number) {
    this.mesh = new THREE.InstancedMesh(shape, material, count);
    this.mesh.frustumCulled = false;
  }
  put(i: number, visible = true): void {
    if (!visible) { this.one.position.y = -50; }
    this.one.updateMatrix();
    this.mesh.setMatrixAt(i, this.one.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Dónde se paran los que quedaron afuera: en ronda por el fondo, donde no los tapan los boletos. */
export const alFondo = (s: number, n: number): number => Math.PI + 0.12 + (Math.PI - 0.24) * ((s + 0.5) / n);

/** Dónde se para cada uno cuando se juega en fila, de frente a la pantalla. */
export const enFila = (s: number, n: number): number => (s - (n - 1) / 2) * Math.min(2.6, 14 / Math.max(1, n));
