/**
 * La carrera, sin nada de dibujo: corre igual en la pared, en un test o en un servidor.
 * Los autos viven en coordenadas de pista: metros recorridos (s) y metros a la izquierda del eje (d).
 */

/** Lo que la simulación necesita saber de la pista. */
export interface Course {
  length: number;
  /** Medio ancho del asfalto. */
  half: number;
  /** A cuántos metros del eje está el muro. */
  wall: number;
  /** Curvatura en [s], en 1/metros: positiva si dobla a la izquierda. */
  curvature(s: number): number;
  /** Lo que hay pintado en el asfalto: plataformas que empujan y rampas que hacen saltar. */
  pads?: Pad[];
}

/** Una franja del asfalto: dónde empieza (metros desde la largada), su carril, su largo y su medio ancho. */
export interface Pad { kind: 'boost' | 'ramp'; s: number; d: number; length: number; half: number }

/** Lo que manda cada celular. */
export interface Input {
  /** -1 es todo a la derecha, 1 todo a la izquierda. */
  steer: number;
  brake: boolean;
  nitro: boolean;
  drift: boolean;
  /** Freno manual: el auto no levanta solo antes de las curvas. */
  manual?: boolean;
}

export interface Car {
  s: number;
  d: number;
  /** Velocidad a lo largo del auto, en m/s. */
  v: number;
  /** Rumbo respecto de la pista, en radianes: positivo apunta a la izquierda. */
  yaw: number;
  /** Cuánto dobla ahora, de -1 a 1, ya suavizado: sirve para girar ruedas e inclinar el auto. */
  steer: number;
  /** Tanque de nitro, de 0 a 1. */
  nitro: number;
  boosting: boolean;
  braking: boolean;
  /** El auto levantó solo antes de una curva. */
  lifting: boolean;
  /** Va derrapando: dobla más de lo que da el agarre, a cambio de velocidad. */
  drifting: boolean;
  /** Cuánto cruzó la cola respecto de por dónde va, en radianes: es lo que se ve, no cambia el rumbo. */
  slip: number;
  offTrack: boolean;
  /** Segundos que le quedan de trompo tras un golpe fuerte. */
  spin: number;
  lap: number;
  /** Tiempo de llegada, o null si sigue corriendo. */
  finished: number | null;
  bot: boolean;
  /** Rebufo, de 0 a 1: va pegado detrás de otro auto y el aire le pesa menos. */
  draft: number;
  /** Ritmo, de 0 a 1: lleva un rato sin tocar muro, pasto ni a otro auto. */
  flow: number;
  /** Segundos desde el último error. */
  clean: number;
  /** Segundos que le quedan del empujón de una plataforma. */
  surge: number;
  /** En el aire: altura sobre el asfalto, en metros, y velocidad con que sube o baja. */
  air: number;
  rise: number;
  /** Mejor vuelta, en segundos, y cuándo empezó la que está dando. */
  best: number | null;
  lapStart: number;
}

export type RaceEvent =
  | { type: 'wall'; car: number; force: number }
  | { type: 'hit'; car: number; other: number; force: number }
  /** Pisó una plataforma de empuje, despegó de una rampa, o volvió a tocar el asfalto. */
  | { type: 'pad'; car: number } | { type: 'jump'; car: number } | { type: 'land'; car: number; force: number }
  | { type: 'lap'; car: number; lap: number }
  /** Quedó demasiado atrás y el elástico lo trajo a la cola del grupo. */
  | { type: 'finish'; car: number; place: number };

export type Phase = 'grid' | 'countdown' | 'race' | 'done';

export const TUNING = {
  topSpeed: 62,
  accel: 15,
  brake: 40,
  /** Aceleración lateral que aguanta el auto antes de irse de trompa. */
  grip: 26.5,
  turnRate: 1.5,
  /** Cuánto de la curva toma el auto solo. Con 1 no haría falta doblar. */
  assist: 0.38,
  nitroGain: 1.3,
  nitroBurn: 0.34,
  nitroFill: 0.07,
  /** Derrapando el auto dobla esto de más, corre esto de menos y carga el nitro así de rápido. */
  driftGrip: 2.1,
  driftSpeed: 0.88,
  driftFill: 0.2,
  driftFrom: 20,
  driftSlip: 0.5,
  offTrackSpeed: 0.45,
  offTrackGrip: 0.55,
  /** Las plataformas: cuánta velocidad de más dan, por cuántos segundos, y con qué fuerza se cae en un salto. */
  padGain: 0.24,
  padTime: 1.7,
  gravity: 19,
  /** Cuánta velocidad de más recibe el que quedó lejos del primero. */
  catchUp: 0.1,
  catchUpFrom: 30,
  catchUpFull: 200,
  /** Manejar bien da velocidad. El rebufo: a entre [draftFrom] y [draftTo] metros detrás de otro, en su misma línea. */
  draftGain: 0.07,
  draftFrom: 3,
  draftTo: 26,
  draftWidth: 1.7,
  /** El ritmo: tras [flowAfter] segundos sin errores la máxima empieza a subir, y llega a [flowGain] a los [flowFull]. */
  flowGain: 0.05,
  flowAfter: 3,
  flowFull: 9,
  carLength: 4.5,
  carWidth: 2.1,
  /** Sin tocar el freno, el auto levanta solo antes de la curva: a esta parte del agarre y con esta fuerza. Frenar a mano es más tarde y más fuerte. */
  /** Segundos que el auto queda tocado después de pegarle al muro, y cuánto de su velocidad máxima conserva. */
  shaken: 3,
  shakenSpeed: 0.72,
  liftNerve: 0.72,
  lift: 26,
  /** Con la ayuda, qué parte del volante que pide la curva pone el auto solo. */
  steerHelp: 0.5,
  /** Con la ayuda, cuánto volante pone el auto para no irse del asfalto cuando ya está en el borde. */
  edgeHelp: 0.6,
  /** Un automático que se escapa del mejor jugador afloja hasta este tanto; de [paceFrom] a [paceFull] metros. */
  pace: 0.14,
  paceFrom: 12,
  paceFull: 90,
  countdown: 3,
};

const STEP = 1 / 60;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export class Race {
  readonly cars: Car[] = [];
  readonly inputs: Input[] = [];
  phase: Phase = 'grid';
  /** Segundos desde la largada; negativo durante la cuenta regresiva. */
  clock = -TUNING.countdown;
  readonly course: Course;
  readonly laps: number;
  private carry = 0;
  private placed = 0;
  /** Por dónde va el primero, en metros. */
  private front = 0;
  /** Hasta dónde llegó el jugador que va más adelante; sin jugadores, -Infinity. */
  private best = -Infinity;
  /** Cuánto lleva cada auto fuera del alcance del elástico, en segundos. */

  constructor(course: Course, laps: number, bots: boolean[]) {
    this.course = course;
    this.laps = laps;
    // Grilla de a dos, escalonada, detrás de la línea.
    bots.forEach((bot, i) => {
      this.cars.push({
        s: -6 - Math.floor(i / 2) * 9 - (i % 2) * 3, d: (i % 2 ? -1 : 1) * course.half * 0.42,
        v: 0, yaw: 0, steer: 0, nitro: 0.35, boosting: false, braking: false, lifting: false, drifting: false, slip: 0, offTrack: false, spin: 0, lap: 0, finished: null, bot, draft: 0, flow: 0, clean: 0, surge: 0, air: 0, rise: 0, best: null, lapStart: 0,
      });
      this.inputs.push({ steer: 0, brake: false, nitro: false, drift: false });
    });
  }

  start(): void {
    if (this.phase === 'grid') this.phase = 'countdown';
  }

  /** Posiciones: índices de auto, del primero al último. */
  order(): number[] {
    const key = (c: Car) => (c.finished !== null ? 1e9 - c.finished : c.s);
    return this.cars.map((_, i) => i).sort((a, b) => key(this.cars[b]) - key(this.cars[a]));
  }

  /** Avanza [dt] segundos de reloj en pasos fijos. Devuelve lo que pasó, para efectos y vibración. */
  advance(dt: number): RaceEvent[] {
    const events: RaceEvent[] = [];
    this.carry = Math.min(this.carry + dt, 0.25);
    while (this.carry >= STEP) {
      this.carry -= STEP;
      this.tick(events);
    }
    return events;
  }

  private tick(events: RaceEvent[]): void {
    if (this.phase === 'grid' || this.phase === 'done') return;
    this.clock += STEP;
    if (this.phase === 'countdown') {
      if (this.clock < 0) return;
      this.phase = 'race';
    }
    this.front = Math.max(...this.cars.map((car) => car.s));
    this.best = Math.max(...this.cars.map((car) => (car.bot ? -Infinity : car.s)));
    this.reward();
    this.cars.forEach((car, i) => {
      if (car.bot) this.drive(car, this.inputs[i], i);
      this.move(car, this.inputs[i], i, events);
    });
    this.collide(events);
    this.cars.forEach((car, i) => {
      const lap = Math.floor(car.s / this.course.length);
      if (lap > car.lap && car.finished === null) {
        car.lap = lap;
        const took = this.clock - car.lapStart;
        if (car.best === null || took < car.best) car.best = took;
        car.lapStart = this.clock;
        if (lap >= this.laps) {
          car.finished = this.clock;
          events.push({ type: 'finish', car: i, place: ++this.placed });
        } else events.push({ type: 'lap', car: i, lap });
      }
    });
    if (this.placed === this.cars.length) this.phase = 'done';
  }

  private move(car: Car, input: Input, index: number, events: RaceEvent[]): void {
    const { course } = this, T = TUNING;
    const done = car.finished !== null;
    // Con la ayuda puesta, el volante ya trae parte de lo que pide la curva: soltar la palanca no cruza el auto.
    const lean = car.bot || input.manual ? 0 : ((course.curvature(car.s) * car.v * (1 - T.assist)) / T.turnRate) * T.steerHelp;
    // Y cerca del borde, yéndose para afuera, el auto tira solo hacia el asfalto: salirse cuesta, pero hay que buscarlo.
    const out = Math.sign(car.d), drifting = Math.max(0, Math.sin(car.yaw) * out);
    const edge = car.bot || input.manual ? 0 : -out * clamp((Math.abs(car.d) - (course.half - 2.5)) / 2.5, 0, 1) * Math.min(1, drifting * 6 + 0.25) * T.edgeHelp;
    const steerIn = done ? clamp(-car.d * 0.1 - car.yaw * 2, -1, 1) : clamp(input.steer + lean + edge, -1, 1);
    // El volante responde en menos de una décima: en una horquilla no hay tiempo para más.
    car.steer += (steerIn - car.steer) * Math.min(1, STEP * 13);
    car.offTrack = Math.abs(car.d) > course.half + 0.3;
    if (car.offTrack || car.spin > 0) car.clean = Math.min(car.clean, 0);
    car.braking = !done && input.brake;
    car.lifting = false;
    car.boosting = !done && input.nitro && car.nitro > 0 && car.spin <= 0 && !car.offTrack && car.air <= 0;
    // El derrape arranca doblando y se sostiene mientras se mantenga el botón y quede velocidad.
    car.drifting = !done && input.drift && car.spin <= 0 && !car.offTrack && car.air <= 0 && car.v > T.driftFrom && (car.drifting || Math.abs(car.steer) > 0.3);
    car.slip += ((car.drifting ? clamp(car.steer * 2, -1, 1) * T.driftSlip : 0) - car.slip) * Math.min(1, STEP * 5);
    car.nitro = clamp(car.nitro + (car.boosting ? -T.nitroBurn : car.drifting ? T.driftFill : T.nitroFill) * STEP, 0, 1);

    let top = T.topSpeed * (car.boosting ? T.nitroGain : 1) * (car.drifting ? T.driftSpeed : 1) * (car.offTrack ? T.offTrackSpeed : 1);
    top *= (1 + T.draftGain * car.draft) * (1 + T.flowGain * car.flow);
    this.pads(car, index, events);
    if (car.surge > 0) top *= 1 + T.padGain;
    const flying = car.air > 0;
    top *= 1 + T.catchUp * clamp((this.front - car.s - T.catchUpFrom) / (T.catchUpFull - T.catchUpFrom), 0, 1);
    // El automático que se escapa del mejor jugador afloja: la carrera se define entre la gente.
    if (car.bot && this.best > -Infinity) top *= 1 - T.pace * clamp((car.s - this.best - T.paceFrom) / (T.paceFull - T.paceFrom), 0, 1);
    if (car.clean < 0) top *= T.shakenSpeed;
    if (done) top *= 0.4;
    if (car.spin > 0) {
      // En trompo no hay control: el auto gira sobre sí mismo y pierde velocidad.
      car.spin -= STEP;
      car.yaw += STEP * 9 * Math.sign(car.yaw || 1);
      car.v *= 1 - STEP * 1.6;
      if (car.spin <= 0) car.yaw = 0;
    } else if (flying) {
      // En el aire no hay freno ni acelerador: el auto sigue con lo que traía.
    } else if (car.braking) {
      car.v = Math.max(0, car.v - T.brake * STEP);
    } else if (!car.bot && !done && !input.manual && !car.offTrack && this.tooFast(car, T.liftNerve * (car.drifting ? T.driftGrip : 1), T.lift / T.brake)) {
      // Nadie se come el muro por no encontrar el freno: el auto levanta solo, más temprano y más flojo que frenando a mano.
      car.v = Math.max(0, car.v - T.lift * STEP);
      car.lifting = true;
    } else if (car.v < top) {
      car.v += T.accel * (car.boosting ? 1.7 : car.surge > 0 ? 2.4 : 1) * (1 - car.v / top) * STEP + 0.6 * STEP;
    } else {
      car.v -= (car.v - top) * (car.offTrack ? 2.2 : 0.8) * STEP;
    }

    const k = course.curvature(car.s);
    if (car.spin <= 0) {
      // Lo que el auto puede doblar baja con la velocidad: pasado el agarre, se va de trompa.
      const grip = T.grip * (car.offTrack ? T.offTrackGrip : 1) * (car.drifting ? T.driftGrip : 1);
      const limit = grip / Math.max(car.v, 9);
      // Volando las ruedas no doblan: el auto sigue la pista como venía.
      const turn = flying ? k * car.v : clamp(car.steer * T.turnRate, -limit, limit) + k * car.v * T.assist;
      car.yaw += (turn - k * car.v) * STEP;
      car.yaw = clamp(car.yaw, -1.1, 1.1);
      // Sin volante el auto se endereza solo, despacio.
      car.yaw -= car.yaw * Math.min(1, STEP * 0.9) * (1 - Math.abs(car.steer));
    }
    const along = car.spin > 0 ? car.v : car.v * Math.cos(car.yaw);
    car.s += (along / Math.max(0.4, 1 - car.d * k)) * STEP;
    if (car.spin <= 0) car.d += car.v * Math.sin(car.yaw) * STEP;

    if (Math.abs(car.d) > course.wall) {
      const side = Math.sign(car.d);
      const into = Math.max(0, Math.sin(car.yaw) * side) * car.v;
      car.d = side * course.wall;
      car.yaw = -car.yaw * 0.35 - side * 0.04;
      // El muro cuesta más que frenar a tiempo: apoyarse en él no es una manera de doblar.
      car.v *= 1 - Math.min(0.6, 0.2 + into * 0.06);
      if (into > 1.5) {
        events.push({ type: 'wall', car: index, force: Math.min(1, into / 14) });
        // El muro no solo frena: corta el ritmo y se lleva parte del nitro.
        // Y deja el auto tocado un rato: con `clean` bajo cero no llega a su velocidad máxima.
        car.clean = -T.shaken;
        car.nitro *= 0.6;
      }
      if (into > 13) car.spin = 0.9;
    }
  }

  /** Lo pintado en el asfalto: la plataforma empuja mientras dure su efecto y la rampa tira el auto al aire. */
  private pads(car: Car, index: number, events: RaceEvent[]): void {
    const T = TUNING;
    car.surge = Math.max(0, car.surge - STEP);
    if (car.air > 0) {
      car.rise -= T.gravity * STEP;
      car.air += car.rise * STEP;
      if (car.air > 0) return;
      // Caer bien parado da nitro; caer fuera del asfalto no.
      events.push({ type: 'land', car: index, force: clamp(-car.rise / 12, 0, 1) });
      car.air = car.rise = 0;
      if (!car.offTrack) car.nitro = Math.min(1, car.nitro + 0.18);
      car.v *= 0.97;
      return;
    }
    if (car.finished !== null || car.spin > 0) return;
    const at = ((car.s % this.course.length) + this.course.length) % this.course.length;
    for (const pad of this.course.pads ?? []) {
      if (at < pad.s || at > pad.s + pad.length || Math.abs(car.d - pad.d) > pad.half) continue;
      if (pad.kind === 'boost') {
        if (car.surge < T.padTime - 0.5) events.push({ type: 'pad', car: index });
        car.surge = T.padTime;
      } else if (car.v > 22) {
        // Cuanto más rápido se llega, más alto y más lejos.
        car.rise = clamp(car.v * 0.16, 4.5, 10.5);
        car.air = 0.01;
        events.push({ type: 'jump', car: index });
      }
      return;
    }
  }

  /** Lo que se gana manejando bien: rebufo detrás de otro auto y ritmo por no cometer errores. */
  private reward(): void {
    const T = TUNING;
    for (const car of this.cars) {
      let behind = false;
      for (const other of this.cars) {
        const gap = other.s - car.s;
        if (other !== car && gap > T.draftFrom && gap < T.draftTo && Math.abs(other.d - car.d) < T.draftWidth && other.v > 20) behind = true;
      }
      car.draft += ((behind ? 1 : 0) - car.draft) * Math.min(1, STEP * (behind ? 1.2 : 3));
      car.clean += STEP;
      car.flow = clamp((car.clean - T.flowAfter) / (T.flowFull - T.flowAfter), 0, 1);
    }
  }

  private collide(events: RaceEvent[]): void {
    const { carLength, carWidth } = TUNING, L = this.course.length;
    for (let a = 0; a < this.cars.length; a++) for (let b = a + 1; b < this.cars.length; b++) {
      const A = this.cars[a], B = this.cars[b];
      // La diferencia de avance se mide dentro de la vuelta: un rezagado también se choca.
      let ds = (B.s - A.s) % L;
      if (ds > L / 2) ds -= L; else if (ds < -L / 2) ds += L;
      const dd = B.d - A.d;
      const overS = carLength - Math.abs(ds), overD = carWidth - Math.abs(dd);
      if (overS <= 0 || overD <= 0) continue;
      // El que va por el aire pasa por arriba del otro.
      if (Math.abs(A.air - B.air) > 1.1) continue;
      const closing = Math.abs(A.v - B.v);
      if (overD < overS) {
        // De costado: se separan y cada uno sale empujado hacia su lado.
        const push = (overD / 2) * Math.sign(dd || 1);
        A.d -= push;
        B.d += push;
        A.yaw -= 0.05 * Math.sign(dd || 1);
        B.yaw += 0.05 * Math.sign(dd || 1);
        A.v *= 0.985;
        B.v *= 0.985;
        events.push({ type: 'hit', car: a, other: b, force: Math.min(1, 0.2 + overD) });
        if (overD > 0.25) { A.clean = Math.min(A.clean, 0); B.clean = Math.min(B.clean, 0); }
      } else {
        // De atrás: el de adelante recibe el envión y el de atrás lo paga.
        const [front, back] = ds > 0 ? [B, A] : [A, B];
        front.s += overS / 2;
        back.s -= overS / 2;
        const shared = (front.v + back.v) / 2;
        front.v = shared + closing * 0.35;
        back.v = shared - closing * 0.35;
        if (closing > 1) events.push({ type: 'hit', car: a, other: b, force: Math.min(1, closing / 18) });
        // El que choca de atrás pierde el ritmo; al que le pegaron, no.
        if (closing > 4) back.clean = Math.min(back.clean, 0);
        if (closing > 20) back.spin = 0.8;
      }
    }
  }

  /**
   * Mira la pista de acá a lo que ve: ¿hay que frenar ya para llegar a cada curva a la velocidad que aguanta?
   * Una horquilla pide frenar desde lejos, una curva abierta casi nada. [nerve] es la parte del agarre a la que se anima.
   */
  private tooFast(car: Car, nerve: number, bite: number): boolean {
    const T = TUNING, look = 12 + car.v * 0.9;
    for (let n = 0; n <= 6; n++) {
      const dist = look * 0.4 * n, bend = Math.abs(this.course.curvature(car.s + dist));
      if (bend < 1e-4) continue;
      const safe = Math.sqrt((T.grip * nerve) / (bend * (1 - T.assist * 0.3)));
      if (car.v > Math.sqrt(safe * safe + 2 * T.brake * bite * Math.max(0, dist - 6)) * 1.04) return true;
    }
    return false;
  }

  /** Un piloto automático: busca la cuerda, esquiva al de adelante y frena si la curva no da. */
  private drive(car: Car, input: Input, index: number): void {
    const { course } = this, T = TUNING;
    const look = 12 + car.v * 0.9;
    const kNow = course.curvature(car.s), kAhead = course.curvature(car.s + look), kFar = course.curvature(car.s + look * 2.2);
    // La cuerda: por adentro de la curva que viene, cada bot con su manía de carril.
    const habit = (((index * 37) % 11) / 10 - 0.5) * course.half * 0.9;
    let target = clamp(Math.sign(kAhead) * Math.min(1, Math.abs(kAhead) * 60) * course.half * 0.6 + habit * (1 - Math.min(1, Math.abs(kAhead) * 60)), -course.half + 1.4, course.half - 1.4);
    // Si viene una plataforma de empuje a mano y la pista va derecha, se corre a pisarla.
    const L = course.length, here = ((car.s % L) + L) % L;
    for (const pad of course.pads ?? []) {
      const ahead = (((pad.s - here) % L) + L) % L;
      if (pad.kind === 'boost' && ahead < look * 2.5 && Math.abs(pad.d - car.d) < 5 && Math.abs(kAhead) < 0.006) target = pad.d;
    }
    for (let o = 0; o < this.cars.length; o++) {
      if (o === index) continue;
      const other = this.cars[o];
      const gap = other.s - car.s;
      if (gap > 0 && gap < 6 + car.v * 0.5 && Math.abs(other.d - car.d) < 2.6 && other.v < car.v + 2) {
        target = clamp(other.d + (other.d > car.d ? -3 : 3), -course.half + 1.2, course.half - 1.2);
      }
    }
    const aim = Math.atan2(target - car.d, look);
    // Lo que la curva pide de volante ahora mismo, más la corrección hacia su línea y un anticipo de la que viene.
    const hold = (kNow * car.v * (1 - T.assist)) / T.turnRate;
    input.steer = clamp(hold + (aim - car.yaw) * 2.6 + (kAhead - kNow) * 9, -1, 1);
    // Mira la pista de acá a lo que ve y frena lo justo para llegar a cada curva a la velocidad que aguanta:
    // una horquilla pide frenar desde lejos, una curva abierta casi nada.
    // Cada automático se anima a una parte distinta del agarre: hay rivales bravos y rivales tranquilos, y ninguno perfecto.
    const nerve = 0.64 + ((index * 7) % 5) * 0.04;
    input.brake = this.tooFast(car, nerve, 0.7);
    let tight = Math.abs(kFar);
    for (let n = 0; n <= 6; n++) tight = Math.max(tight, Math.abs(course.curvature(car.s + look * 0.4 * n)));
    // En la curva cerrada el bot cruza el auto en vez de pasarla derecho.
    input.drift = Math.abs(kNow) > 0.011 && car.v > T.driftFrom + 4;
    input.nitro = !input.brake && tight < 0.004 && Math.abs(car.yaw) < 0.08 && car.nitro > (car.boosting ? 0.02 : 0.6);
  }
}
