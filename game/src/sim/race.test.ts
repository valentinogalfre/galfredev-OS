import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Race, TUNING, type Course, type RaceEvent } from './race.ts';

/** Un óvalo: dos rectas de 300 m unidas por dos curvas de radio 60 m. */
function oval(): Course {
  const straight = 300, radius = 60, arc = Math.PI * radius;
  const length = 2 * (straight + arc);
  return {
    length, half: 7, wall: 8.6,
    curvature(s) {
      const at = ((s % length) + length) % length;
      return at < straight || (at >= straight + arc && at < 2 * straight + arc) ? 0 : 1 / radius;
    },
  };
}

function run(race: Race, seconds: number) {
  const events: RaceEvent[] = [];
  for (let t = 0; t < seconds * 60; t++) events.push(...race.advance(1 / 60));
  return events;
}

describe('la carrera', () => {
  it('no se mueve hasta que termina la cuenta regresiva', () => {
    const race = new Race(oval(), 3, [true, true]);
    race.start();
    run(race, TUNING.countdown - 0.5);
    assert.equal(race.phase, 'countdown');
    assert.ok(race.cars.every((car) => car.v === 0));
  });

  it('una grilla de bots termina la carrera sin quedarse en el muro', () => {
    const race = new Race(oval(), 3, [true, true, true, true, true, true]);
    race.start();
    const events = run(race, 240);
    assert.equal(race.phase, 'done');
    assert.equal(events.filter((e) => e.type === 'finish').length, 6);
    assert.equal(new Set(race.order()).size, 6);
    // Ir contra el muro es la excepción, no la manera de doblar.
    assert.ok(events.filter((e) => e.type === 'wall').length < 40);
  });

  it('sin doblar, el auto se va afuera en la curva y el muro lo frena', () => {
    const race = new Race(oval(), 3, [false]);
    race.inputs[0].manual = true;
    race.start();
    const events = run(race, 20);
    assert.ok(events.some((e) => e.type === 'wall'));
    assert.ok(Math.abs(race.cars[0].d) <= 8.6 + 1e-6);
    // Con la ayuda puesta, el mismo auto sin nadie al volante no llega al muro.
    const helped = new Race(oval(), 3, [false]);
    helped.start();
    assert.ok(!run(helped, 20).some((e) => e.type === 'wall'));
  });

  it('el nitro gasta el tanque y pasa la velocidad máxima', () => {
    const race = new Race(oval(), 3, [false]);
    race.start();
    race.cars[0].nitro = 1;
    race.inputs[0].nitro = true;
    run(race, TUNING.countdown + 5.5);
    assert.ok(race.cars[0].v > TUNING.topSpeed);
    assert.ok(race.cars[0].nitro < 0.5);
  });

  it('fuera del asfalto el auto pierde velocidad', () => {
    const race = new Race(oval(), 3, [false]);
    race.start();
    race.inputs[0].manual = true;
    run(race, TUNING.countdown + 6);
    const before = race.cars[0].v;
    race.cars[0].d = 8;
    run(race, 2);
    assert.ok(race.cars[0].offTrack);
    assert.ok(race.cars[0].v < before * 0.8);
  });

  it('dos autos encimados se separan', () => {
    const race = new Race(oval(), 3, [false, false]);
    race.start();
    race.cars[0].d = 0;
    race.cars[1].d = 0.6;
    race.cars[1].s = race.cars[0].s;
    const events = run(race, TUNING.countdown + 0.5);
    assert.ok(events.some((e) => e.type === 'hit'));
    assert.ok(Math.abs(race.cars[0].d - race.cars[1].d) >= TUNING.carWidth - 1e-6);
  });

  it('el que quedó lejos del primero recibe un poco más de velocidad', () => {
    const top = (gap: number) => {
      const race = new Race({ length: 100000, half: 7, wall: 8.6, curvature: () => 0 }, 1, [true, true]);
      race.cars[0].s = gap;
      race.start();
      run(race, TUNING.countdown + 30);
      return race.cars[1].v;
    };
    // Treinta segundos derecho y sin errores: los dos van con el ritmo completo.
    const clean = TUNING.topSpeed * (1 + TUNING.flowGain);
    assert.ok(Math.abs(top(10) - clean) < 0.5);
    assert.ok(top(2000) > clean * (1 + TUNING.catchUp) - 0.5);
  });

  it('no hay elástico: el que queda muy atrás sigue donde está, con su nitro', () => {
    const race = new Race({ length: 100000, half: 7, wall: 8.6, curvature: () => 0 }, 1, [false, false]);
    race.cars[0].s = 400;
    race.cars[1].nitro = 1;
    race.start();
    run(race, TUNING.countdown + 3);
    assert.ok(race.cars[0].s - race.cars[1].s > 300, `quedó a ${race.cars[0].s - race.cars[1].s} m`);
    assert.equal(race.cars[1].nitro, 1);
  });
  it('después de pegarle al muro el auto queda tocado un rato y no llega a su máxima', () => {
    const straight = { length: 100000, half: 7, wall: 8.6, curvature: () => 0 };
    const after = (hit: boolean) => {
      const race = new Race(straight, 1, [false]);
      race.start();
      race.inputs[0].manual = true;
      run(race, TUNING.countdown + 14);
      let walls = 0;
      if (hit) {
        race.inputs[0].steer = 1;
        for (let t = 0; t < 240 && !walls; t++) walls += race.advance(1 / 60).filter((e) => e.type === 'wall').length;
        race.inputs[0].steer = 0;
        // De vuelta al medio del asfalto, para medir solo lo que dejó el golpe.
        race.cars[0].d = 0;
        race.cars[0].yaw = 0;
      } else run(race, 1);
      assert.equal(walls, hit ? 1 : 0);
      const start = race.cars[0].s;
      run(race, TUNING.shaken - 0.2);
      const shaken = race.cars[0].clean < 0, v = race.cars[0].v;
      run(race, 12);
      return { shaken, v, gone: race.cars[0].s - start, clean: race.cars[0].clean, end: race.cars[0].v };
    };
    const hit = after(true), free = after(false);
    assert.ok(hit.shaken && !free.shaken);
    assert.ok(hit.v <= TUNING.topSpeed * TUNING.shakenSpeed * 1.02, `${hit.v}`);
    assert.ok(hit.gone < free.gone - 20, `${hit.gone} contra ${free.gone}`);
    // Y se le pasa: vuelve a correr limpio y a su velocidad.
    assert.ok(hit.clean > 0 && hit.end > TUNING.topSpeed * 0.97, `${hit.end}`);
  });

  it('pegado detrás de otro auto se va más rápido que solo, y un toque al muro corta el ritmo', () => {
    const top = (lane: number) => {
      const race = new Race({ length: 100000, half: 7, wall: 8.6, curvature: () => 0 }, 1, [false, false]);
      race.start();
      run(race, TUNING.countdown + 25);
      // El de atrás se acomoda a doce metros del otro, en su línea o en la de al lado.
      const [ahead, behind] = race.cars;
      for (let t = 0; t < 600; t++) {
        behind.s = ahead.s - 12;
        behind.d = ahead.d + lane;
        race.advance(1 / 60);
      }
      return behind;
    };
    const tucked = top(0), beside = top(4);
    assert.ok(tucked.draft > 0.9 && beside.draft < 0.1);
    assert.ok(tucked.v > beside.v + TUNING.topSpeed * TUNING.draftGain * 0.5, `${tucked.v} contra ${beside.v}`);
    const race = new Race({ length: 100000, half: 7, wall: 8.6, curvature: () => 0 }, 1, [false]);
    race.start();
    run(race, TUNING.countdown + 12);
    assert.equal(race.cars[0].flow, 1);
    race.inputs[0].steer = 1;
    run(race, 2);
    assert.equal(race.cars[0].flow, 0);
  });

  it('derrapando el auto toma una curva que derecho no entra, y carga nitro', () => {
    // Una curva de 45 m de radio a fondo, con un piloto que busca el medio de la pista.
    const take = (drift: boolean) => {
      const race = new Race({ length: 100000, half: 7, wall: 8.6, curvature: (s) => (s > 400 ? 1 / 45 : 0) }, 1, [false]);
      race.start();
      const car = race.cars[0], input = race.inputs[0];
      while (car.s < 400) race.advance(1 / 60);
      car.nitro = 0;
      input.manual = true;
      input.drift = drift;
      let hitWall = false, slip = 0;
      for (let k = 0; k < 240; k++) {
        input.steer = Math.min(1, Math.max(-1, 1 - car.d * 0.3 - car.yaw * 4));
        if (race.advance(1 / 60).some((e) => e.type === 'wall')) hitWall = true;
        slip = Math.max(slip, car.slip);
      }
      return { hitWall, slip, nitro: car.nitro, speed: car.v };
    };
    const straight = take(false), sideways = take(true);
    assert.ok(straight.hitWall && straight.slip === 0);
    assert.ok(!sideways.hitWall && sideways.slip > 0.2);
    assert.ok(sideways.speed > 45 && sideways.speed < TUNING.topSpeed);
    assert.ok(sideways.nitro > 0.6);
  });

  it('la plataforma de empuje da velocidad de más por un rato, y solo al que la pisa', () => {
    const lane = (d: number) => {
      const race = new Race({ length: 100000, half: 7, wall: 8.6, curvature: () => 0, pads: [{ kind: 'boost', s: 600, d: 0, length: 12, half: 2 }] }, 1, [false]);
      race.cars[0].d = d;
      race.start();
      const events = run(race, TUNING.countdown + 14);
      return { top: race.cars[0].v, pads: events.filter((e) => e.type === 'pad').length };
    };
    const over = lane(0), beside = lane(5);
    assert.equal(over.pads, 1);
    assert.equal(beside.pads, 0);
    assert.ok(over.top > beside.top + 3, `${over.top} contra ${beside.top}`);
  });

  it('el automático frena para la horquilla, la dobla sin tocar el muro y va a pisar el empuje que le queda a mano', () => {
    // Una vuelta de 600 m: recta, una horquilla que se cierra hasta 20 m de radio, recta y otra horquilla.
    const bend = (s: number) => { const at = ((s % 300) + 300) % 300; return at > 190 ? 0.05 * Math.sin((Math.PI * (at - 190)) / 110) ** 2 : 0; };
    const race = new Race({ length: 600, half: 7, wall: 7.5, curvature: bend, pads: [{ kind: 'boost', s: 60, d: 2, length: 14, half: 2.4 }] }, 4, [true]);
    race.start();
    const events = run(race, TUNING.countdown + 90);
    assert.notEqual(race.cars[0].finished, null, 'no llegó');
    assert.equal(events.filter((e) => e.type === 'wall').length, 0);
    assert.ok(events.filter((e) => e.type === 'pad').length >= 3, 'no fue a buscar el empuje');
  });

  it('la rampa tira el auto al aire, vuelve a caer y caer en el asfalto da nitro', () => {
    const race = new Race({ length: 100000, half: 7, wall: 8.6, curvature: () => 0, pads: [{ kind: 'ramp', s: 600, d: 0, length: 6, half: 3 }] }, 1, [false]);
    race.start();
    let high = 0;
    const events = [];
    for (let t = 0; t < TUNING.countdown + 20; t += 1 / 60) {
      events.push(...race.advance(1 / 60));
      high = Math.max(high, race.cars[0].air);
    }
    assert.equal(events.filter((e) => e.type === 'jump').length, 1);
    assert.equal(events.filter((e) => e.type === 'land').length, 1);
    assert.ok(high > 1 && high < 4, `subió ${high} m`);
    assert.equal(race.cars[0].air, 0);
  });

  it('con el freno asistido, el que nunca frena dobla la horquilla sin tocar el muro; con freno manual se la come', () => {
    const bend = (s: number) => { const at = ((s % 300) + 300) % 300; return at > 190 ? 0.05 * Math.sin((Math.PI * (at - 190)) / 110) ** 2 : 0; };
    const lap = (manual: boolean) => {
      const race = new Race({ length: 600, half: 7, wall: 7.5, curvature: bend }, 3, [false]);
      race.start();
      const car = race.cars[0], input = race.inputs[0];
      input.manual = manual;
      let walls = 0, lifted = false;
      for (let k = 0; k < (TUNING.countdown + 120) * 60 && car.finished === null; k++) {
        // Un jugador que solo dobla: sigue la curva y vuelve al medio, sin tocar el freno nunca.
        input.steer = Math.min(1, Math.max(-1, (bend(car.s) * car.v * (1 - TUNING.assist)) / TUNING.turnRate - car.d * 0.15 - car.yaw * 3));
        walls += race.advance(1 / 60).filter((e) => e.type === 'wall').length;
        lifted = lifted || car.lifting;
      }
      return { walls, lifted, time: car.finished };
    };
    const helped = lap(false), alone = lap(true);
    assert.notEqual(helped.time, null, 'no llegó');
    assert.equal(helped.walls, 0);
    assert.ok(helped.lifted);
    assert.ok(alone.walls > 0 && !alone.lifted);
  });

  it('el automático que se escapa del mejor jugador afloja, y entre automáticos no', () => {
    const top = (bots: boolean[]) => {
      const race = new Race({ length: 100000, half: 7, wall: 8.6, curvature: () => 0 }, 1, bots);
      race.start();
      run(race, TUNING.countdown + 0.1);
      race.cars[0].s += 150;
      race.inputs[1].brake = !bots[1];
      let fastest = 0;
      for (let k = 0; k < 900; k++) { race.advance(1 / 60); fastest = Math.max(fastest, race.cars[0].v); }
      return fastest;
    };
    assert.ok(top([true, false]) < top([true, true]) * 0.93);
  });
});
