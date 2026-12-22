import assert from 'node:assert/strict';
import test from 'node:test';
import { AUTOS } from './autos.ts';
import { ORDEN, rutaDe } from './circuitos/trazados.ts';
import { Carrera, nivelDe, PASO, REGLAS, SORPRESA, type Ruta, type Suceso } from './sim.ts';

const recta = (o: Partial<Ruta> = {}): Ruta => ({ largo: 4000, medio: 7, muro: 11, curva: () => 0, franjas: [], sorpresa: 'llamas', donde: 3900, ...o });
const yo = (auto = 0) => ({ id: 1, auto, bot: false });
function andar(c: Carrera, s: number, cada: (t: number) => void = () => undefined): Suceso[] {
  const todo: Suceso[] = [];
  for (let t = 0; t < Math.round(s / PASO); t++) { cada(t * PASO); c.paso(); todo.push(...c.sucesos.splice(0)); }
  return todo;
}
/** Una carrera ya largada, sin turbo de largada. */
function corriendo(ruta: Ruta, quienes = [yo()]): Carrera {
  const c = new Carrera(ruta, 3, quienes);
  c.largar();
  andar(c, REGLAS.cuenta + 0.1);
  return c;
}

test('la grilla: nadie se mueve hasta que larga, y arrancan todos detrás de la línea sin tocarse', () => {
  const c = new Carrera(recta(), 3, Array.from({ length: 8 }, (_, id) => ({ id, auto: id % 4, bot: true })));
  andar(c, 1);
  assert.equal(c.fase, 'grilla');
  for (const a of c.gente) {
    assert.ok(a.s < 0 && a.v === 0);
    for (const b of c.gente) if (a !== b) assert.ok(Math.abs(a.s - b.s) >= (AUTOS[a.auto].largo + AUTOS[b.auto].largo) / 2 || Math.abs(a.d - b.d) >= (AUTOS[a.auto].ancho + AUTOS[b.auto].ancho) / 2);
  }
  c.largar();
  andar(c, REGLAS.cuenta - 0.1);
  assert.ok(c.gente.every((a) => a.v === 0));
});

test('acelera solo: sin tocar nada va derecho y llega cerca de su máxima', () => {
  for (let auto = 0; auto < AUTOS.length; auto++) {
    const c = corriendo(recta(), [yo(auto)]);
    andar(c, 18);
    assert.ok(c.gente[0].v > REGLAS.tope * AUTOS[auto].tope * 0.9, AUTOS[auto].id);
    assert.ok(Math.abs(c.gente[0].d) < 5);
  }
});

test('la largada: apretar justo da turbo, quedarse apretando desde antes ahoga', () => {
  for (const [desde, bien] of [[REGLAS.cuenta - 0.2, true], [0.5, false]] as const) {
    const c = new Carrera(recta(), 3, [yo()]);
    c.largar();
    const s = andar(c, REGLAS.cuenta + 0.1, (t) => { c.mandos.get(1)!.boton = t >= desde; });
    assert.deepEqual(s.filter((o) => o.t === 'largada').map((o) => (o as { bien: boolean }).bien), [bien]);
  }
  const c = new Carrera(recta(), 3, [yo()]);
  c.largar();
  assert.equal(andar(c, REGLAS.cuenta + 0.1).filter((o) => o.t === 'largada').length, 0);
});

test('un solo botón: apretar carga, soltar sale con turbo, y un toquecito es la bocina', () => {
  const c = corriendo(recta()), m = c.mandos.get(1)!;
  andar(c, 4);
  m.boton = true;
  andar(c, 0.1);
  m.boton = false;
  const bocina = andar(c, 0.1);
  assert.ok(bocina.some((s) => s.t === 'bocina') && !bocina.some((s) => s.t === 'turbo'));
  andar(c, 1);
  m.boton = true;
  const cargando = andar(c, 2);
  assert.ok(cargando.some((s) => s.t === 'listo'));
  assert.ok(nivelDe(c.gente[0].carga) >= 1);
  const antes = c.gente[0].v;
  m.boton = false;
  assert.ok(andar(c, 0.05).some((s) => s.t === 'turbo'));
  andar(c, 0.7);
  assert.ok(c.gente[0].v > antes + 3);
});

test('doblando carga más del doble de rápido que derecho', () => {
  const carga = (giro: number) => {
    const c = corriendo(recta({ curva: () => (giro ? 0.012 : 0) }));
    andar(c, 5);
    const m = c.mandos.get(1)!;
    m.boton = true;
    m.giro = giro;
    andar(c, 0.8);
    return c.gente[0].carga;
  };
  assert.ok(carga(0.5) > carga(0) * 2);
});

test('sin tocar nada, ningún circuito deja a nadie clavado contra el guardarraíl', () => {
  for (const nombre of ORDEN) {
    const c = corriendo(rutaDe(nombre).ruta);
    andar(c, 25);
    assert.ok(c.gente[0].s > 500, `${nombre}: ${c.gente[0].s}`);
  }
});

test('todos los circuitos se terminan con cualquier vehículo, y casi sin pegarle al muro', () => {
  for (const nombre of ORDEN) {
    const { ruta } = rutaDe(nombre), c = new Carrera(ruta, 2, Array.from({ length: 8 }, (_, id) => ({ id, auto: id % 4, bot: true })), 9);
    c.largar();
    andar(c, 150);
    assert.equal(c.fase, 'fin', nombre);
    for (const a of c.gente) assert.ok(a.cuenta.muros < 4 && a.mejor! > 20 && a.mejor! < 60, `${nombre} ${a.id}`);
  }
});

test('el colectivo empuja y la moto se corre', () => {
  const c = corriendo(recta(), [{ id: 1, auto: 1, bot: false }, { id: 2, auto: 3, bot: false }]);
  const [cole, moto] = c.gente;
  Object.assign(cole, { s: 100, d: 0, v: 40 });
  Object.assign(moto, { s: 100, d: 1.2, v: 40 });
  andar(c, 0.1);
  assert.ok(Math.abs(cole.d) < 0.25 && moto.d > 1.55);
});

test('la mudanza no se frena con una llama; la moto sí', () => {
  const queda = (auto: number) => {
    const c = corriendo(recta(), [yo(auto)]), a = c.gente[0];
    Object.assign(a, { s: 100, d: 0, v: 50 });
    c.cosas.push({ id: 1, tipo: 'llama', s: 104, d: 0, vs: 0, vd: 0, radio: 1, vida: 5, pego: false });
    const s = andar(c, 0.2);
    assert.ok(s.some((o) => o.t === 'cosa'));
    return a.v;
  };
  assert.ok(queda(2) > 42);
  assert.ok(queda(3) < 18);
});

test('la bocina corre a las llamas que están adelante', () => {
  const c = corriendo(recta()), a = c.gente[0];
  Object.assign(a, { s: 100, v: 30 });
  c.cosas.push({ id: 1, tipo: 'llama', s: 150, d: 0, vs: 0, vd: 2, radio: 1, vida: 9, pego: false }, { id: 2, tipo: 'llama', s: 60, d: 0, vs: 0, vd: 2, radio: 1, vida: 9, pego: false });
  c.tocar(a);
  assert.ok(c.cosas[0].vd > 8 && c.cosas[1].vd === 2);
});

test('la sorpresa pasa una vez por vuelta, y se avisa antes de que el primero llegue', () => {
  for (const nombre of ORDEN) {
    const { ruta } = rutaDe(nombre), c = new Carrera(ruta, 3, [{ id: 1, auto: 0, bot: true }, { id: 2, auto: 1, bot: true }], 4);
    c.largar();
    let avisos = 0;
    for (let t = 0; t < 60 * 200 && c.fase !== 'fin'; t++) {
      c.paso();
      for (const s of c.sucesos.splice(0)) if (s.t === 'aviso') {
        const falta = avisos * ruta.largo + ruta.donde - Math.max(...c.gente.map((g) => g.s));
        assert.ok(falta > 200 && falta <= SORPRESA.aviso, `${nombre} ${falta}`);
        avisos++;
      }
    }
    assert.equal(avisos, 3, nombre);
  }
});

test('el tren frena al que llega por la ruta y no al que viene saltando', () => {
  const { ruta } = rutaDe('costanera');
  for (const vuela of [false, true]) {
    const c = corriendo(ruta), a = c.gente[0];
    Object.assign(c, { sorpresa: { que: 'tren', lado: 1, t: 2, viva: true }, tren: 0 });
    Object.assign(a, { s: ruta.donde - 14, d: 0, v: 50, alto: vuela ? 3 : 0, sube: vuela ? 6 : 0 });
    andar(c, 0.6);
    assert.equal(a.s > ruta.donde, vuela);
  }
});

test('la tribuna: solo quien no está corriendo, y no todo el tiempo', () => {
  const c = corriendo(recta(), [yo(), { id: 2, auto: 0, bot: false }]);
  assert.equal(c.meterse(2, 1, 'tira'), false);
  c.de(2)!.llego = 5;
  assert.equal(c.meterse(2, 1, 'tira'), true);
  assert.equal(c.cosas.length, 1);
  assert.equal(c.meterse(2, 1, 'alienta'), false);
  andar(c, 4.1);
  assert.equal(c.meterse(2, 1, 'alienta'), true);
  assert.ok(c.de(1)!.turbo > 0.8);
  // Quien mira sin haber entrado a la carrera también puede.
  assert.equal(c.meterse(77, 1, 'alienta'), true);
});

test('con la misma semilla sale la misma carrera', () => {
  const corre = () => { const c = new Carrera(rutaDe('puna').ruta, 1, Array.from({ length: 6 }, (_, id) => ({ id, auto: id % 4, bot: true })), 21); c.largar(); andar(c, 70); return c.gente.map((g) => g.llego); };
  assert.deepEqual(corre(), corre());
});

test('el que llega tarde agarra el volante de un bot, y el corte respeta el orden en que venían', () => {
  const { ruta } = rutaDe('costanera'), c = new Carrera(ruta, 3, [yo(), { id: 100, auto: 1, bot: true }, { id: 101, auto: 2, bot: true }]);
  c.largar();
  andar(c, 9);
  assert.equal(c.relevar(1, 5), false);
  const s = c.de(100)!.s;
  assert.ok(c.relevar(100, 5));
  assert.ok(!c.de(100) && c.de(5)!.s === s && !c.de(5)!.bot);
  andar(c, 1);
  const antes = c.orden().map((o) => o.id);
  c.cortar();
  assert.equal(c.fase, 'fin');
  assert.deepEqual(c.orden().map((o) => o.id), antes);
});
