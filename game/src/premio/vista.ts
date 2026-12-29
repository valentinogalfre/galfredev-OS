/** Dibuja una carrera. La usan igual la pared, con sus cámaras de televisión, y cada celular, detrás de su auto. */
import * as THREE from 'three';
import { dibujarCara } from '../mando/cara';
import { PUESTOS, color, type Pinta } from '../mando/persona';
import { AUTOS } from './autos';
import { AFICHES } from './circuitos/afiches';
import type { Circuito } from './circuitos/trazados';
import { Caida, Chispas } from './chispas';
import type { Cuadro, Visto } from './cuadro';
import { cargarModelos, malla, type Modelos } from './modelos';
import { Mundo } from './mundo';
import { lugar, nuevoLugar, type Lugar } from './pista';
import { nivelDe } from './sim';
import { comunes, entintar, hex, materialModelo, propios, type Propios } from './tinta';

/** Quién va en cada auto. */
export interface Corredor extends Pinta { id: number; auto: number }
interface Coche { o: THREE.Mesh; p: Propios; auto: number; vuelta: number; paso: number; cabeceo: number; v: number; estela: number }
const NOMBRES = AUTOS.map((a) => a.id);
/** Los que se ven un poco más grandes que lo que chocan: desde el sillón se agradece. */
const TALLE = 1.1;
const MUCHOS = 14;
const FUEGO = ['fff1c4', 'ffd257', 'ff8a3c'];

export class Vista {
  readonly escena = new THREE.Scene();
  readonly camara = new THREE.PerspectiveCamera(60, 16 / 9, 0.4, 3200);
  readonly pintor: THREE.WebGLRenderer;
  readonly u = comunes();
  readonly chispas: Chispas;
  mundo: Mundo | null = null;
  /** La posición de cada auto en el mundo, para las cámaras y los nombres. */
  readonly sitios = new Map<number, Lugar & { alto: number; v: number }>();
  private modelos!: Modelos;
  private readonly coches = new Map<number, Coche>();
  private readonly caida: Caida;
  private readonly sueltos = new THREE.Group();
  private llamas!: THREE.InstancedMesh; private cubiertas!: THREE.InstancedMesh; private gente!: THREE.InstancedMesh;
  private sombras!: THREE.InstancedMesh; private charcos!: THREE.InstancedMesh; private luces!: THREE.InstancedMesh; private brasas!: THREE.InstancedMesh;
  private readonly tren: THREE.Mesh[] = [];
  private readonly barreras: { o: THREE.Mesh; p: Propios }[] = [];
  private readonly volando: { o: THREE.Mesh; p: Propios; que: string }[] = [];
  private agua: THREE.Mesh | null = null;
  private haz: THREE.Mesh | null = null;
  private chapas: THREE.InstancedMesh | null = null;
  private quienes = '';
  private lluvia = 0; private soplo = 0; private abajo = 0; private hora = 0; private humo = 0;
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly v = new THREE.Vector3(); private readonly w = new THREE.Vector3(1, 1, 1); private readonly l = nuevoLugar();

  constructor(lienzo: HTMLCanvasElement, o: { fino: boolean; suave: boolean }) {
    this.pintor = new THREE.WebGLRenderer({ canvas: lienzo, antialias: o.suave, alpha: false, stencil: false, powerPreference: 'high-performance' });
    this.pintor.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.pintor.info.autoReset = false;
    this.chispas = new Chispas(this.u, o.fino ? 220 : 130);
    this.caida = new Caida(this.u, o.fino ? 420 : 240);
    this.escena.add(this.chispas.malla, this.caida.malla, this.sueltos);
  }

  async preparar(): Promise<void> {
    this.modelos = await cargarModelos();
    const muchos = (n: string, cuantos: number) => {
      const g = malla(this.modelos[n]).clone(), o = new THREE.InstancedMesh(g, materialModelo(this.u, propios(), true), cuantos);
      g.setAttribute('aPinta', new THREE.InstancedBufferAttribute(new Float32Array(cuantos * 4).fill(1), 4));
      o.frustumCulled = false;
      o.count = 0;
      this.escena.add(o);
      return o;
    };
    this.llamas = muchos('llama', MUCHOS);
    this.cubiertas = muchos('cubierta', MUCHOS);
    this.gente = muchos('gente', 24);
    const mancha = (lados: number, c: string, alfa: number, cuantos: number, sumar = false) => {
      const p = [0, 0, 0], ids: number[] = [];
      for (let i = 0; i < lados; i++) { const a = (i / lados) * 6.2832 + Math.PI / lados, k = lados === 4 ? 1.35 : 1; p.push(Math.cos(a) * k, 0, Math.sin(a) * k); ids.push(0, ((i + 1) % lados) + 1, i + 1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(ids);
      const o = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
        uniforms: { uTinta: { value: new THREE.Vector4(...hex(c), alfa) }, uBrillo: this.u.uBrillo }, transparent: true, depthWrite: false, blending: sumar ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: `${sumar ? 'attribute float aAlfa; ' : ''}varying float vAlfa; void main() { vAlfa = ${sumar ? 'aAlfa' : '1.0'}; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`,
        fragmentShader: 'uniform vec4 uTinta; uniform float uBrillo; varying float vAlfa; void main() { gl_FragColor = vec4(uTinta.rgb * uBrillo, uTinta.a * vAlfa); }',
      }), cuantos);
      o.frustumCulled = false;
      o.count = 0;
      o.renderOrder = 2;
      this.escena.add(o);
      return o;
    };
    this.sombras = mancha(8, '1d1030', 0.42, 8 + MUCHOS);
    this.charcos = mancha(9, 'bfe6e6', 0.7, 6);
    // La luz de los faros sobre la ruta: tres franjas que se abren y se apagan, como todo lo demás, a los saltos.
    this.luces = mancha(4, 'ffd98a', 0.34, 8, true);
    const f = new THREE.BufferGeometry(), pf: number[] = [], af: number[] = [], jf: number[] = [];
    for (const [a, b, k] of [[0, 4.5, 1], [4.5, 10, 0.6], [10, 17, 0.28]]) { const de = pf.length / 3; pf.push(-0.8 - a * 0.17, 0, a, 0.8 + a * 0.17, 0, a, 0.8 + b * 0.17, 0, b, -0.8 - b * 0.17, 0, b); af.push(k, k, k, k); jf.push(de, de + 2, de + 1, de, de + 3, de + 2); }
    f.setAttribute('position', new THREE.Float32BufferAttribute(pf, 3));
    f.setAttribute('aAlfa', new THREE.Float32BufferAttribute(af, 1));
    f.setIndex(jf);
    this.luces.geometry = f;
    // Lo que el fuego del turbo ilumina en el asfalto: un abanico que se apaga hacia el borde. Hace de resplandor sin filtrar la pantalla entera.
    this.brasas = mancha(12, 'ff8a3c', 0.75, 8, true);
    this.brasas.geometry.setAttribute('aAlfa', new THREE.Float32BufferAttribute([1].concat(Array(12).fill(0)), 1));
  }

  // ───────────── El circuito ─────────────

  cargar(cual: Circuito): void {
    if (this.mundo?.cual === cual) return;
    if (this.mundo) { this.escena.remove(this.mundo.raiz, this.mundo.cielo); this.mundo.tirar(); }
    for (const o of this.sueltos.children.slice()) this.sueltos.remove(o);
    this.tren.length = this.barreras.length = this.volando.length = 0;
    this.agua = this.haz = null;
    this.chispas.vaciar();
    this.lluvia = this.soplo = this.abajo = 0;
    const a = AFICHES[cual];
    entintar(this.u, a.tintas);
    const m = this.mundo = new Mundo(cual, a, this.modelos, this.u);
    this.escena.add(m.raiz, m.cielo);
    m.tribunas.forEach((t, i) => {
      this.m.compose(this.v.set(t.x, t.y, t.z), this.q.setFromEuler(this.e.set(0, t.giro, 0)), this.w.set(1.25, 1.25, 1.25));
      this.gente.setMatrixAt(i, this.m);
      (this.gente.geometry.getAttribute('aPinta') as THREE.InstancedBufferAttribute).setW(i, i * 1.7);
    });
    this.gente.count = m.tribunas.length;
    this.gente.instanceMatrix.needsUpdate = true;
    if (m.ruta.sorpresa === 'tren') this.armarTren(m);
    for (const que of ({ costanera: ['avion', 'globo'], selva: ['tucan', 'tucan', 'tucan'], puna: ['globo', 'globo'], fin: [] } as Record<Circuito, string[]>)[cual]) {
      const p = propios(), o = new THREE.Mesh(malla(this.modelos[que]), materialModelo(this.u, p));
      this.volando.push({ o, p, que });
      this.sueltos.add(o);
    }
    this.armarAgua(m);
  }

  private armarTren(m: Mundo): void {
    const p = propios(), o = new THREE.Mesh(malla(this.modelos.tren), materialModelo(this.u, p));
    o.visible = false;
    this.tren.push(o);
    this.sueltos.add(o);
    for (const s of [-7.4, 7.4]) for (const l of [-1, 1]) {
      const g = propios(), b = new THREE.Mesh(malla(this.modelos.barrera), materialModelo(this.u, g));
      lugar(m.pista, m.ruta.donde + s, l * (m.ruta.muro + 0.4), this.l);
      b.position.set(this.l.x, this.l.y - 0.3, this.l.z);
      // El brazo sale hacia el centro de la ruta.
      b.rotation.y = this.l.rumbo - (l * Math.PI) / 2;
      b.scale.setScalar(m.ruta.muro / 8.6);
      this.barreras.push({ o: b, p: g });
      this.sueltos.add(b);
    }
  }

  private armarAgua(m: Mundo): void {
    const pos: number[] = [], uv: number[] = [], ids: number[] = [];
    for (const c of m.puntos.filter((p) => p.que === 'cascada')) {
      const lx = Math.cos(c.giro), lz = -Math.sin(c.giro), fx = Math.sin(c.giro), fz = Math.cos(c.giro), W = c.ancho! / 2, H = c.alto!, n = 6;
      // La roca de atrás y, adelante, el agua en paños de distinta altura.
      for (let i = 0; i < n; i++) {
        const a = -W + (i * 2 * W) / n, b = a + (2 * W) / n, h = H * (0.86 + 0.14 * Math.sin(i * 2.4)), sale = 1.2 + Math.sin(i * 1.7), de = pos.length / 3;
        for (const [x, y, z] of [[a, 0, sale + 2.4], [b, 0, sale + 2.4], [b, h, sale], [a, h, sale]]) pos.push(c.x + lx * x + fx * z, c.y + y, c.z + lz * x + fz * z);
        uv.push(i, 0, i + 1, 0, i + 1, h / 7, i, h / 7);
        ids.push(de, de + 1, de + 2, de, de + 2, de + 3);
      }
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(ids);
      this.agua = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: { uHora: this.u.uHora, uBrillo: this.u.uBrillo }, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
        // Tres tintas que bajan a los saltos: espuma, agua clara y agua.
        fragmentShader: `uniform float uHora, uBrillo; varying vec2 vUv;
          void main() { float c = floor(vUv.x * 3.0), k = fract(vUv.y * 0.55 + uHora * (0.75 + 0.13 * mod(c * 7.0, 4.0)) + c * 0.37);
          vec3 a = k < 0.34 ? vec3(0.97, 1.0, 0.94) : k < 0.66 ? vec3(0.76, 0.92, 0.86) : vec3(0.5, 0.79, 0.77);
          gl_FragColor = vec4((vUv.y < 0.45 ? vec3(0.97, 1.0, 0.94) : a) * uBrillo, 1.0); }`,
      }));
      this.sueltos.add(this.agua);
    }
    const f = m.puntos.find((p) => p.que === 'haz');
    if (f) {
      const g = new THREE.BufferGeometry(), p: number[] = [], i: number[] = [];
      for (const s of [1, -1]) { const de = p.length / 3; p.push(0, 0.5, 0, 0, -0.5, 0, s * 190, -20, -15, s * 190, -20, 15); i.push(de, de + 2, de + 3, de + 1, de + 2, de + 3); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(i);
      this.haz = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uBrillo: this.u.uBrillo }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uBrillo; void main() { gl_FragColor = vec4(vec3(1.0, 0.9, 0.55) * uBrillo, 0.2); }' }));
      this.haz.position.set(f.x, f.y, f.z);
      this.haz.renderOrder = 6;
      this.haz.frustumCulled = false;
      this.sueltos.add(this.haz);
    }
  }

  // ───────────── La gente ─────────────

  /** Quiénes corren: de qué color va cada uno y la cara que lleva arriba. */
  vestir(gente: Corredor[], sinCara: number | null = null): void {
    const clave = JSON.stringify([gente, sinCara]);
    if (clave === this.quienes) return;
    this.quienes = clave;
    for (const c of this.coches.values()) { this.escena.remove(c.o); (c.o.material as THREE.Material).dispose(); }
    this.coches.clear();
    for (const g of gente) {
      const p = propios(), h = color(g.c), o = new THREE.Mesh(malla(this.modelos[NOMBRES[g.auto]]), materialModelo(this.u, p));
      p.uPinta.value.set(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);
      o.scale.setScalar(TALLE);
      o.rotation.order = 'YXZ';
      o.visible = false;
      this.escena.add(o);
      this.coches.set(g.id, { o, p, auto: g.auto, vuelta: 0, paso: g.id, cabeceo: 0, v: 0, estela: 0 });
    }
    this.pintarCaras(gente.filter((g) => g.id !== sinCara));
  }

  private pintarCaras(gente: Corredor[]): void {
    if (this.chapas) { this.escena.remove(this.chapas); const m = this.chapas.material as THREE.ShaderMaterial; (m.uniforms.uHoja.value as THREE.Texture).dispose(); m.dispose(); this.chapas.geometry.dispose(); this.chapas = null; }
    if (!gente.length) return;
    const hoja = document.createElement('canvas'), T = 128;
    hoja.width = T * 4; hoja.height = T * 2;
    const c = hoja.getContext('2d')!;
    gente.forEach((g, i) => {
      const x = (i % 4) * T, y = Math.floor(i / 4) * T, h = color(g.c);
      c.fillStyle = `rgb(${(h >> 16) & 255},${(h >> 8) & 255},${h & 255})`;
      c.fillRect(x, y, T, T);
      c.save();
      c.beginPath(); c.arc(x + T / 2, y + T / 2, T * 0.42, 0, 7); c.fillStyle = '#f1ede6'; c.fill(); c.clip();
      c.translate(x + T / 2, y + T / 2 + 3); const k = T / (PUESTOS[g.a ?? 0]?.arriba ? 68 : 58);
      c.scale(k, k);
      dibujarCara(c, g, 'feliz');
      c.restore();
    });
    const p: number[] = [], uv: number[] = [], ids: number[] = [], n = 22;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; p.push(Math.cos(a), Math.sin(a), 0); uv.push(0.5 + Math.cos(a) * 0.49, 0.5 + Math.sin(a) * 0.49); if (i > 1) ids.push(0, i - 1, i); }
    // La punta que señala al auto.
    p.push(-0.34, -0.9, 0, 0, -1.6, 0, 0.34, -0.9, 0); uv.push(0.02, 0.02, 0.02, 0.02, 0.02, 0.02); ids.push(n, n + 1, n + 2);
    const g = new THREE.BufferGeometry(), t = new THREE.CanvasTexture(hoja);
    t.colorSpace = THREE.NoColorSpace;
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ids);
    const o = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      uniforms: { uHoja: { value: t }, uBrillo: this.u.uBrillo },
      // La matriz trae el lugar y el tamaño; en el casillero libre, qué cara es.
      vertexShader: 'varying vec2 vUv; void main() { vec4 l = instanceMatrix[3]; float i = instanceMatrix[1][0]; vUv = vec2((mod(i, 4.0) + uv.x) / 4.0, 1.0 - (floor(i / 4.0) + 1.0 - uv.y) / 2.0); vec4 mv = viewMatrix * vec4(l.xyz, 1.0); mv.xy += position.xy * instanceMatrix[0][0] * clamp(-mv.z * 0.072 / projectionMatrix[1][1], 0.42, 4.0); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D uHoja; uniform float uBrillo; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(uHoja, vUv).rgb * uBrillo, 1.0); }',
    }), 8);
    o.frustumCulled = false;
    o.renderOrder = 4;
    o.userData.ids = gente.map((x) => x.id);
    this.chapas = o;
    this.escena.add(o);
  }

  // ───────────── Un cuadro ─────────────

  poner(c: Cuadro, dt: number, caras = true): void {
    const m = this.mundo;
    if (!m) return;
    this.hora += dt;
    this.u.uHora.value = this.hora % 1000;
    this.humo += dt;
    const largos: number[] = [];
    let ns = 0, nl = 0, nb = 0;
    const sol = m.obra.tintas.sol, corre = c.fase !== 'grilla';
    for (const a of c.autos) {
      const k = this.coches.get(a.id);
      if (!k) continue;
      const l = lugar(m.pista, a.s, a.d, nuevoLugar()), A = AUTOS[a.auto], acelera = (a.v - k.v) / Math.max(dt, 1e-3);
      k.v = a.v;
      k.vuelta = (k.vuelta + (a.v * dt) / 0.42) % 6.2832;
      k.paso += dt * (4 + a.v * 0.5);
      k.cabeceo += (Math.max(-0.09, Math.min(0.09, -acelera * 0.0016)) - k.cabeceo) * Math.min(1, dt * 7);
      const tiembla = a.afuera && a.alto <= 0 ? Math.sin(k.paso * 3.1) * 0.045 * Math.min(1, a.v / 25) : 0, ronca = a.v < 1 && corre ? Math.sin(this.hora * 44 + a.id) * 0.008 : 0;
      k.o.visible = true;
      k.o.position.set(l.x, l.y + a.alto + 0.02 + ronca, l.z);
      k.o.rotation.set(-l.sube + k.cabeceo - (a.alto > 0 ? 0.06 : 0), l.rumbo + a.rumbo + a.cola, tiembla + (A.id === 'moto' ? -a.giro * 0.5 : a.giro * 0.075) * Math.min(1, a.v / 24));
      k.p.uGiro.value.set(k.vuelta, a.giro * 0.42 - a.cola * 0.7, Math.sin(k.paso * 0.9) * (0.012 + a.v * 0.0004) + a.giro * 0.05 + tiembla, 0);
      const brilla = a.turbo ? 0.1 + 0.05 * Math.sin(this.hora * 40) : 0;
      k.p.uSuma.value.set(brilla, brilla * 0.7, 0);
      this.sitios.set(a.id, { ...l, alto: a.alto, v: a.v });
      this.estela(a, k, l, dt);
      // La sombra se corre para donde manda el sol, más cuanto más alto va.
      const h = 0.9 + a.alto;
      this.e.set(-l.sube, l.rumbo + a.rumbo + a.cola, 0);
      this.m.compose(this.v.set(l.x - sol[0] * h * 0.7, l.y + 0.07, l.z - sol[2] * h * 0.7), this.q.setFromEuler(this.e), this.w.set(A.ancho * 0.72, 1, A.largo * 0.62));
      this.sombras.setMatrixAt(ns++, this.m);
      if (m.cual === 'fin' && a.alto < 1) {
        const r = l.rumbo + a.rumbo + a.cola, h = A.largo * 0.52;
        this.m.compose(this.v.set(l.x + Math.sin(r) * h, l.y + 0.1, l.z + Math.cos(r) * h), this.q.setFromEuler(this.e), this.w.set(A.ancho / 1.9, 1, 1));
        this.luces.setMatrixAt(nl++, this.m);
      }
      if (a.turbo && a.alto < 1.5) {
        const r = l.rumbo + a.rumbo + a.cola, h = A.largo * 0.7, late = 1 + 0.12 * Math.sin(this.hora * 37 + a.id);
        this.m.compose(this.v.set(l.x - Math.sin(r) * h, l.y + 0.12, l.z - Math.cos(r) * h), this.q.setFromEuler(this.e), this.w.set((A.ancho * 0.7 + 1.1) * late, 1, 3.4 * late));
        this.brasas.setMatrixAt(nb++, this.m);
      }
      largos.push(a.id);
    }
    for (const [id, k] of this.coches) if (largos.indexOf(id) < 0) k.o.visible = false;
    ns = this.cosas(c, m, ns);
    this.sombras.count = ns;
    this.sombras.instanceMatrix.needsUpdate = true;
    this.luces.count = nl;
    this.luces.visible = nl > 0;
    if (nl) this.luces.instanceMatrix.needsUpdate = true;
    this.brasas.count = nb;
    this.brasas.visible = nb > 0;
    if (nb) this.brasas.instanceMatrix.needsUpdate = true;
    this.clima(c, m, dt);
    this.ambiente(m);
    if (this.chapas) {
      const ids = this.chapas.userData.ids as number[];
      let n = 0;
      if (caras) ids.forEach((id, i) => {
        const s = this.sitios.get(id), k = this.coches.get(id);
        if (!s || !k || !k.o.visible) return;
        this.m.identity();
        this.m.elements[0] = 0.72;
        this.m.elements[4] = i;
        this.m.setPosition(s.x, s.y + s.alto + [2.9, 4.4, 5.0, 3.5][k.auto], s.z);
        this.chapas!.setMatrixAt(n++, this.m);
      });
      this.chapas.count = n;
      this.chapas.visible = n > 0;
      if (n) this.chapas.instanceMatrix.needsUpdate = true;
    }
    this.chispas.pasar(dt);
  }

  /** El fuego del turbo, el polvo de la banquina y las chispas del derrape, del color de lo que ya juntó. */
  private estela(a: Visto, k: Coche, l: Lugar, dt: number): void {
    k.estela += dt;
    if (k.estela < 0.035 || a.v < 6) return;
    k.estela = 0;
    const A = AUTOS[a.auto], c = Math.cos(a.rumbo + a.cola), n = Math.sin(a.rumbo + a.cola), fx = l.fx * c + l.ix * n, fz = l.fz * c + l.iz * n, ix = l.ix * c - l.fx * n, iz = l.iz * c - l.fz * n, y = l.y + a.alto, r = () => Math.random() - 0.5, B = A.largo * 0.55, v = a.v;
    if (a.turbo) for (const s of A.ancho > 1.5 ? [-0.5, 0.5] : [0]) this.chispas.soltar(l.x - fx * B + ix * s, y + 0.5, l.z - fz * B + iz * s, l.fx * v * 0.72 + r() * 2, 0.6 + r(), l.fz * v * 0.72 + r() * 2, 0.42, 0.5, 0.22 + Math.random() * 0.1, FUEGO[Math.floor(Math.random() * 3)]);
    if (a.alto > 0) return;
    const nivel = nivelDe(a.carga), s = a.giro > 0 ? -1 : 1;
    if (a.derrapa) {
      const p = B * 0.8;
      for (const g of [-1, 1]) this.chispas.soltar(l.x - fx * p + ix * g * A.ancho * 0.45, y + 0.25, l.z - fz * p + iz * g * A.ancho * 0.45, l.fx * v * 0.35 + ix * s * -2 + r() * 2, 0.9 + Math.random(), l.fz * v * 0.35 + iz * s * -2 + r() * 2, 0.24, 1.5, 0.34, nivel ? ['ffffff', 'ffd257', 'ff5a3c'][nivel - 1] : AFICHES[this.mundo!.cual].ruta.banquina);
      if (nivel) for (let i = 0; i < nivel; i++) this.chispas.soltar(l.x - fx * p + ix * s * -A.ancho * 0.5, y + 0.15, l.z - fz * p + iz * s * -A.ancho * 0.5, l.fx * v * 0.7 + r() * 9, 3 + Math.random() * 3, l.fz * v * 0.7 + r() * 9, 0.13, 0, 0.3, ['ffffff', 'ffd257', 'ff5a3c'][nivel - 1], 14);
    } else if (nivel && a.aprieta) this.chispas.soltar(l.x - fx * B, y + 0.35, l.z - fz * B, l.fx * v * 0.8 + r() * 3, 1.4, l.fz * v * 0.8 + r() * 3, 0.14, 0.2, 0.24, ['ffffff', 'ffd257', 'ff5a3c'][nivel - 1]);
    if (a.afuera) this.chispas.soltar(l.x - fx * B * 0.8 + ix * r() * 2, y + 0.3, l.z - fz * B * 0.8 + iz * r() * 2, l.fx * v * 0.2 + r() * 3, 1.6 + Math.random() * 1.6, l.fz * v * 0.2 + r() * 3, 0.5, 1.9, 0.6, AFICHES[this.mundo!.cual].ruta.banquina);
  }

  private cosas(c: Cuadro, m: Mundo, ns: number): number {
    let a = 0, b = 0, q = 0;
    for (const o of c.cosas) {
      const l = lugar(m.pista, o.s, o.d, this.l), alto = o.pego && o.tipo !== 'charco' ? 1.6 : 0, y = Math.abs(o.d) > m.ruta.muro ? Math.max(m.piso(l.x, l.z), l.y - 0.6) : l.y;
      if (o.tipo === 'charco') {
        this.m.compose(this.v.set(l.x, l.y + 0.05, l.z), this.q.setFromEuler(this.e.set(-l.sube, l.rumbo, 0)), this.w.set(2.6, 1, 3.4));
        this.charcos.setMatrixAt(q++, this.m);
        continue;
      }
      const t = o.tipo === 'llama' ? this.llamas : this.cubiertas, i = o.tipo === 'llama' ? a++ : b++;
      if (o.tipo === 'llama') this.e.set(o.pego ? this.hora * 9 : 0, l.rumbo + (o.vd > 0 ? Math.PI / 2 : -Math.PI / 2), o.pego ? this.hora * 5 : 0);
      else this.e.set(0, l.rumbo + Math.PI, o.pego ? this.hora * 7 : 0);
      this.m.compose(this.v.set(l.x, y + alto, l.z), this.q.setFromEuler(this.e), this.w.set(1.25, 1.25, 1.25));
      t.setMatrixAt(i, this.m);
      (t.geometry.getAttribute('aPinta') as THREE.InstancedBufferAttribute).setW(i, this.hora * (o.tipo === 'llama' ? 13 : 16) + o.id);
      this.m.compose(this.v.set(l.x, y + 0.07, l.z), this.q.setFromEuler(this.e.set(0, l.rumbo, 0)), this.w.set(1.1, 1, 0.8));
      this.sombras.setMatrixAt(ns++, this.m);
    }
    for (const [t, n] of [[this.llamas, a], [this.cubiertas, b]] as const) { t.count = n; t.visible = n > 0; if (n) { t.instanceMatrix.needsUpdate = true; t.geometry.getAttribute('aPinta').needsUpdate = true; } }
    this.charcos.count = q;
    this.charcos.visible = q > 0;
    if (q) this.charcos.instanceMatrix.needsUpdate = true;
    if (this.tren.length) {
      const t = this.tren[0];
      t.visible = c.tren !== null;
      if (c.tren !== null) {
        lugar(m.pista, m.ruta.donde, 0, this.l);
        t.position.set(this.l.x + this.l.ix * c.tren, this.l.y + 0.05, this.l.z + this.l.iz * c.tren);
        t.rotation.y = Math.atan2(this.l.ix, this.l.iz);
      }
    }
    return ns;
  }

  /** La lluvia, la nieve y las ráfagas; y las barreras, que son del mismo aviso. */
  private clima(c: Cuadro, m: Mundo, dt: number): void {
    const x = c.sorpresa, va = (de: number, a: number, k: number) => de + (a - de) * Math.min(1, dt * k);
    this.lluvia = va(this.lluvia, x?.que === 'aguacero' && x.viva ? 1 : 0, 1.6);
    this.soplo = va(this.soplo, x?.que === 'viento' && x.viva ? 1 : 0, 2.4);
    this.abajo = va(this.abajo, x?.que === 'tren' ? 1 : 0, 3.2);
    this.u.uBrillo.value = 1 - this.lluvia * 0.2;
    for (const b of this.barreras) b.p.uGiro.value.set(-1.35 * (1 - this.abajo), 0, 0, 0);
    const ojo = this.camara.position;
    if (this.lluvia > 0.02) this.caida.poner(this.lluvia, [6, -46, 4], 0.022, 0.75, 'dff3ee', ojo);
    else if (this.soplo > 0.02 && x) { const l = lugar(m.pista, m.ruta.donde, 0, this.l); this.caida.poner(1, [l.ix * x.lado * 44, -5, l.iz * x.lado * 44], 0.03, 0.2 + this.soplo * 1.5, 'ffffff', ojo); }
    else this.caida.poner(m.cual === 'fin' ? 0.8 : 0, [1.5, -3.4, 1], 0.055, 0.055, 'ffffff', ojo);
  }

  private ambiente(m: Mundo): void {
    const t = this.hora;
    this.volando.forEach(({ o, p, que }, i) => {
      const [cx, cz] = m.pista.centro;
      if (que === 'avion') { const k = (t * 34) % 1600; o.position.set(cx + 800 - k, 96, cz + 60 + k * 0.1); o.rotation.set(0.05, -Math.PI / 2, 0); }
      else if (que === 'globo') { o.position.set(cx + Math.cos(t * 0.02 + i * 2.6) * 150, 74 + i * 20 + Math.sin(t * 0.4 + i) * 3, cz + Math.sin(t * 0.02 + i * 2.6) * 130); o.scale.setScalar(1.7); }
      else { const a = t * 0.16 + i * 2.1, r = 90 + i * 30; o.position.set(cx + Math.cos(a) * r, 42 + i * 5 + Math.sin(t * 2 + i) * 2, cz + Math.sin(a) * r); o.rotation.y = -a; o.scale.setScalar(2.4); p.uGiro.value.w = t * 11 + i; }
    });
    if (this.haz) this.haz.rotation.y = t * 0.7;
    if (this.humo > 0.3) { this.humo = 0; for (const h of m.puntos) if (h.que === 'humo' && Math.hypot(h.x - this.camara.position.x, h.z - this.camara.position.z) < 130) this.chispas.soltar(h.x, h.y, h.z, 0.8, 2.4, 0.3, 0.4, 0.7, 2, 'f1ede6'); }
  }

  /** Papelitos sobre la ruta: la llegada y el podio. */
  festejo(s: number, cuantos = 26): void {
    if (!this.mundo) return;
    const l = lugar(this.mundo.pista, s, 0, this.l);
    for (let i = 0; i < cuantos; i++) { const d = (Math.random() - 0.5) * 18; this.chispas.soltar(l.x + l.ix * d, l.y + 7 + Math.random() * 5, l.z + l.iz * d, (Math.random() - 0.5) * 8, 1 + Math.random() * 3, (Math.random() - 0.5) * 8, 0.24, 0, 2.2 + Math.random(), ['e4a32b', 'c8372d', 'f1ede6', '2f8f8a', 'ff6fb5'][i % 5], 4.5); }
  }

  /** Un vehículo solo, de tres cuartos, con la luz del circuito: para elegirlo en el celular. Devuelve una imagen. */
  foto(auto: number, c: number, ancho: number, alto: number, fondo: string, suelo: string): string {
    const p = propios(), h = color(c), o = new THREE.Mesh(malla(this.modelos[NOMBRES[auto]]), materialModelo(this.u, p)), e = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, ancho / alto, 0.5, 80), A = AUTOS[auto];
    p.uPinta.value.set(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);
    // Parado sobre un redondel de asfalto.
    const piso = new THREE.Mesh(new THREE.CircleGeometry(A.largo * 0.5 + 1.1, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(...hex(suelo)) }));
    piso.rotation.x = -Math.PI / 2;
    piso.position.y = -0.02;
    e.add(piso, o);
    const lejos = 4.6 + A.largo * 1.62;
    cam.position.set(lejos * 0.66, 2.1 + A.largo * 0.3, lejos * 0.75);
    cam.lookAt(0, A.ancho > 2.2 ? 1.25 : 0.7, 0);
    const antes = this.pintor.getSize(new THREE.Vector2());
    this.pintor.setSize(ancho, alto, false);
    this.pintor.setClearColor(new THREE.Color(...hex(fondo)), 1);
    this.pintor.render(e, cam);
    const url = this.pintor.domElement.toDataURL('image/jpeg', 0.9);
    this.pintor.setClearColor(0x000000, 1);
    this.pintor.setSize(antes.x, antes.y, false);
    (o.material as THREE.Material).dispose();
    piso.geometry.dispose();
    (piso.material as THREE.Material).dispose();
    return url;
  }

  dibujar(): void {
    if (this.mundo) this.mundo.cielo.position.set(this.camara.position.x * 0.94, this.camara.position.y * 0.6, this.camara.position.z * 0.94);
    this.pintor.info.reset();
    this.pintor.render(this.escena, this.camara);
  }
}
