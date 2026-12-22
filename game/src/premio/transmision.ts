/**
 * La transmisión: con dos o más jugando, la pared es la tele. Busca la pelea más pareja entre la gente y va cortando
 * entre cámaras, como un partido. Con uno solo no hay nada que buscar: se queda atrás de su auto, que se puede manejar.
 */
import type { Cuadro, Visto } from './cuadro';
import type { Vista } from './vista';
import { Detras } from './camara';
import { lugar, nuevoLugar } from './pista';

export type Toma = 'detras' | 'costado' | 'aire' | 'frente' | 'meta' | 'grilla' | 'podio';
/** Los segundos que dura cada toma, como mucho; ninguna se corta antes de [MINIMO]. */
const DURA: Record<Toma, number> = { detras: 7.5, costado: 6, aire: 6, frente: 4.6, meta: 99, grilla: 99, podio: 99 };
const MINIMO = 2.4;

export class Transmision {
  private readonly atras = new Detras();
  toma: Toma = 'aire';
  foco = -1;
  private t = 0; private lado = 1; private ancla = 0; private antes: Toma = 'aire'; private llega = false; private cambio = true;
  private readonly p = nuevoLugar(); private readonly q = nuevoLugar();
  private tapado = 0; private mx = 0; private my = 0; private mz = 0;

  /** Corta ya a otra toma. */
  cortar(a: Toma, foco = this.foco): void {
    this.antes = this.toma;
    this.toma = a;
    this.foco = foco;
    this.t = 0;
    this.cambio = true;
    this.lado = Math.random() < 0.5 ? -1 : 1;
  }

  /** Los carteles tapan parte del dibujo: esto corre la escena para que quede centrada en lo que se ve. En vw, de 100 por 56,25. */
  encuadre(v: Vista, tapaIzq: number, tapaAbajo: number): void {
    const clave = tapaIzq * 1000 + tapaAbajo;
    if (clave === this.tapado) return;
    this.tapado = clave;
    if (clave) v.camara.setViewOffset(100, 56.25, -tapaIzq / 2, tapaAbajo / 2, 100, 56.25);
    else v.camara.clearViewOffset();
  }

  empezar(): void { this.llega = false; this.foco = -1; this.t = 99; }

  /** Un golpe fuerte sacude la cámara si es del que se está mirando. */
  golpe(id: number, fuerza: number): void { if (id === this.foco && this.toma === 'detras') this.atras.golpe(fuerza); }

  /**
   * [gente]: a quiénes seguir primero. [solo]: a quién seguir siempre. [meta]: a cuántos metros termina la carrera.
   */
  poner(v: Vista, c: Cuadro, dt: number, gente: (id: number) => boolean, solo: number | null, meta: number): void {
    const m = v.mundo;
    if (!m || !c.autos.length) return;
    this.t += dt;
    if (solo !== null && c.fase !== 'grilla' && this.toma !== 'podio') {
      const a = c.autos.find((o) => o.id === solo);
      if (a && !a.llego) { this.toma = 'detras'; this.foco = solo; this.atras.poner(v.camara, m.pista, a, dt); return; }
    }
    // La grúa de la largada se queda hasta que arrancan: ahí sale el helicóptero atrás del pelotón.
    if (this.toma === 'grilla' && c.fase === 'corre' && c.t > 900) { this.cortar('aire', this.pelea(c.autos, gente)); }
    if (this.toma !== 'grilla' && this.toma !== 'podio') this.dirigir(c, gente, meta);
    const a = c.autos.find((o) => o.id === this.foco) ?? c.autos[0];
    this[this.toma](v, a, dt, c, meta);
    this.cambio = false;
  }

  /** ¿Hace falta otra toma? ¿De quién? */
  private dirigir(c: Cuadro, gente: (id: number) => boolean, meta: number): void {
    const corren = c.autos.filter((a) => !a.llego), punta = corren.reduce<Visto | null>((m, a) => (!m || a.s > m.s ? a : m), null);
    if (!punta) return;
    // Cuando alguien está por llegar, la cámara de la meta; si después no viene nadie, vuelve con los que siguen corriendo.
    const viene = corren.find((a) => meta - a.s < 140 && (!this.llega || gente(a.id)));
    if (viene && this.toma !== 'meta' && (!this.llega || this.t > 1.2)) { this.llega = true; this.cortar('meta', viene.id); return; }
    const actual = c.autos.find((a) => a.id === this.foco), paso = this.toma === 'costado' && actual && actual.s > this.ancla + 34;
    if (this.toma === 'meta') { if (this.t < 3.2 || corren.some((a) => meta - a.s < 140)) return; }
    else if (actual && !actual.llego && !paso && this.t < DURA[this.toma]) return;
    if (this.t < MINIMO && actual && !paso) return;
    const foco = this.pelea(corren, gente), ops = (['detras', 'costado', 'aire', 'frente', 'detras', 'costado'] as const).filter((o) => o !== this.toma && (o !== this.antes || Math.random() < 0.3));
    this.cortar(ops[Math.floor(Math.random() * ops.length)] ?? 'detras', foco);
    if (this.toma === 'costado') this.ancla = (c.autos.find((a) => a.id === foco)?.s ?? 0) + 95;
  }

  /** Quien corre más cerca de otro, y mejor si son dos personas. Se devuelve al de atrás: así el otro entra en cuadro. */
  private pelea(corren: Visto[], gente: (id: number) => boolean): number {
    let mejor = corren[0].id, puntos = -1e9;
    const algun = corren.some((a) => gente(a.id));
    for (const a of corren) {
      if (algun && !gente(a.id)) continue;
      let cerca = 60, otro = false;
      for (const b of corren) if (b !== a && b.s >= a.s && b.s - a.s < cerca) { cerca = b.s - a.s; otro = gente(b.id); }
      const p = 60 - cerca + (otro ? 25 : 0) + (a.id === this.foco ? -12 : 0) + Math.random() * 14;
      if (p > puntos) { puntos = p; mejor = a.id; }
    }
    return mejor;
  }

  private mirar(v: Vista, x: number, y: number, z: number, k: number): void {
    const q = this.cambio ? 1 : Math.min(1, k);
    this.mx += (x - this.mx) * q; this.my += (y - this.my) * q; this.mz += (z - this.mz) * q;
    v.camara.lookAt(this.mx, this.my, this.mz);
  }
  private lente(v: Vista, f: number): void { if (Math.abs(v.camara.fov - f) > 0.05) { v.camara.fov = f; v.camara.updateProjectionMatrix(); } }

  private detras(v: Vista, a: Visto, dt: number): void { this.atras.poner(v.camara, v.mundo!.pista, a, dt); }
  private costado(v: Vista, a: Visto, dt: number): void {
    const m = v.mundo!, p = lugar(m.pista, this.ancla, this.lado * (m.ruta.muro + 0.3), this.p), l = lugar(m.pista, a.s + 2, a.d, this.q), x = p.x - l.x, z = p.z - l.z, lejos = Math.hypot(x, z);
    v.camara.position.set(p.x, Math.max(p.y + 2.3, m.piso(p.x, p.z) + 1.6), p.z);
    this.lente(v, Math.max(15, Math.min(52, (2 * Math.atan(7.5 / Math.max(6, lejos)) * 180) / Math.PI)));
    this.mirar(v, l.x, l.y + 1.6, l.z, dt * 12);
  }
  private aire(v: Vista, a: Visto, dt: number): void {
    const m = v.mundo!, p = lugar(m.pista, a.s - 24 + this.t * 2.5, 0, this.p), l = lugar(m.pista, a.s + 12, a.d * 0.5, this.q), lado = this.lado * (15 + this.t * 1.4), k = this.cambio ? 1 : Math.min(1, dt * 2.6), c = v.camara.position;
    c.x += (p.x + p.ix * lado - c.x) * k;
    c.y += (Math.max(p.y + 21 - this.t * 0.9, m.piso(p.x + p.ix * lado, p.z + p.iz * lado) + 9) - c.y) * k;
    c.z += (p.z + p.iz * lado - c.z) * k;
    this.lente(v, 47);
    this.mirar(v, l.x, l.y + 1, l.z, dt * 7);
  }
  private frente(v: Vista, a: Visto, dt: number, c: Cuadro): void {
    // Va adelante de todo el pelotón: si alguien se cruza entre la cámara y el que se mira, se corre.
    const punta = c.autos.reduce((n, o) => (o.s > a.s && o.s < a.s + 24 ? Math.max(n, o.s - a.s) : n), 0);
    this.ancla = this.cambio ? punta : this.ancla + (punta - this.ancla) * Math.min(1, dt * 2.5);
    const m = v.mundo!, p = lugar(m.pista, a.s + this.ancla + 10.5 - this.t * 0.7, a.d * 0.7 + this.lado * 2.6, this.p), l = lugar(m.pista, a.s - 3, a.d * 0.85, this.q);
    v.camara.position.set(p.x, p.y + 2.1, p.z);
    this.lente(v, 50);
    this.mirar(v, l.x, l.y + 1.7 + a.alto * 0.7, l.z, dt * 16);
  }
  private meta(v: Vista, a: Visto, dt: number, c: Cuadro, meta: number): void {
    const m = v.mundo!, p = lugar(m.pista, meta + 21, this.lado * (m.ruta.medio + 1.4), this.p);
    // Mira al que viene más cerca de la raya, y se queda ahí para los que siguen.
    const viene = c.autos.filter((o) => o.s < meta + 6).sort((x, y) => y.s - x.s)[0], l = lugar(m.pista, Math.max(meta - 90, Math.min(meta + 2, viene ? viene.s : meta - 14)), 0, this.q);
    v.camara.position.set(p.x, p.y + 3.4, p.z);
    this.lente(v, 40);
    this.mirar(v, l.x, l.y + 2.4, l.z, dt * 5);
    if (a.llego) this.foco = a.id;
  }
  /** Antes de largar: una grúa que baja por la grilla. */
  private grilla(v: Vista, _a: Visto, dt: number): void {
    const m = v.mundo!, k = Math.min(1, this.t / 5.2), e = k * k * (3 - 2 * k), p = lugar(m.pista, -46 + e * 58, (1 - e) * 9 - e * 4.6, this.p), l = lugar(m.pista, -26 + e * 10, 0, this.q);
    v.camara.position.set(p.x, p.y + 11 - e * 8.7, p.z);
    this.lente(v, 52);
    this.mirar(v, l.x, l.y + 1.6, l.z, dt * 9);
  }
  /** Los tres primeros, parados en la raya, y la cámara que va y viene. */
  private podio(v: Vista, _a: Visto, dt: number): void {
    const m = v.mundo!, a = Math.sin(this.t * 0.22) * 0.5, c = lugar(m.pista, 8, 0, this.q), r = 13.5;
    v.camara.position.set(c.x + (c.fx * Math.cos(a) + c.ix * Math.sin(a)) * r, c.y + 2.5 + Math.sin(this.t * 0.17) * 0.5, c.z + (c.fz * Math.cos(a) + c.iz * Math.sin(a)) * r);
    this.lente(v, 44);
    this.mirar(v, c.x, c.y + 3.1, c.z, dt * 9);
  }
}
