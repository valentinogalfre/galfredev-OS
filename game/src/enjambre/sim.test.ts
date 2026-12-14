import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EnjambreSim, REVIVE_RADIUS, rescuePercent, MAX_ENEMIES, MINIS, VIEW_HH, VIEW_HW, type PlayerSeed } from './sim.ts';
import { FAMILIES, ITEMS, SKILLS, gemTier, type HeroId } from './protocol.ts';
import { CRACK, GATE, tileAt } from './map.ts';

const HEROES: HeroId[] = ['dev', 'ops', 'data', 'sec'];
const seeds = (n: number): PlayerSeed[] =>
  Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `J${i + 1}`, color: i, hero: HEROES[i % 4] }));
const run = (sim: EnjambreSim, seconds: number) => {
  for (let i = 0; i < seconds * 30; i++) sim.step(1 / 30);
};
/** Elige la primera carta de todos hasta que no quede nada por elegir. */
const pickAll = (sim: EnjambreSim) => {
  for (let guard = 0; sim.pick && guard < 50; guard++) for (const p of sim.players) sim.choose(p.id, 0);
};

describe('Enjambre', () => {
  it('arranca con una habilidad por héroe y nadie adentro de una pared', () => {
    const sim = new EnjambreSim('normal', seeds(4), 1);
    assert.equal(sim.players.length, 4);
    for (const p of sim.players) {
      assert.equal(p.skills.length, 1);
      assert.equal(tileAt(sim.map, p.x, p.y), 0);
    }
  });

  it('no admite más de cuatro', () => {
    assert.equal(new EnjambreSim('normal', seeds(6), 1).players.length, 4);
  });

  it('la correa mantiene a todos en la pantalla que comparten', () => {
    const sim = new EnjambreSim('normal', seeds(2), 1);
    sim.setInput(1, 1, 0, false, false);
    sim.setInput(2, -1, 0, false, false);
    for (let i = 0; i < 300; i++) {
      sim.step(1 / 30);
      pickAll(sim);
      for (const p of sim.players) {
        assert.ok(Math.abs(p.x - sim.cx) <= VIEW_HW, 'x dentro de la vista');
        assert.ok(Math.abs(p.y - sim.cy) <= VIEW_HH, 'y dentro de la vista');
      }
    }
  });

  it('los bichos llegan, mueren y dejan experiencia que sube el nivel de todos', () => {
    const sim = new EnjambreSim('normal', seeds(1), 2);
    let died = 0;
    for (let i = 0; i < 40 * 30 && sim.level === 1; i++) {
      sim.step(1 / 30);
      died += sim.events.filter((e) => e.t === 'die').length;
      sim.events.length = 0;
      sim.players[0].hp = sim.players[0].maxHp;
      // Camina hacia la gema más cercana.
      const p = sim.players[0];
      let gx = 0;
      let gy = 0;
      let best = 1e9;
      for (const g of sim.gems) {
        const d = Math.hypot(g.x - p.x, g.y - p.y);
        if (g.alive && d < best) { best = d; gx = g.x - p.x; gy = g.y - p.y; }
      }
      const m = Math.hypot(gx, gy) || 1;
      sim.setInput(1, gx / m, gy / m, false, false);
    }
    assert.ok(died > 0, 'murió algún bicho');
    assert.equal(sim.level, 2);
    assert.equal(sim.pick, 'nivel');
  });

  it('elegir cartas pausa el juego, y sigue cuando eligieron todos', () => {
    const sim = new EnjambreSim('normal', seeds(2), 3);
    sim.gain(sim.xpNeed());
    sim.step(1 / 30);
    assert.equal(sim.pick, 'nivel');
    const t = sim.time;
    run(sim, 1);
    assert.equal(sim.time, t, 'el reloj no avanza');
    for (const p of sim.players) assert.equal(p.cards.length, 3);
    assert.ok(sim.choose(1, 0));
    assert.ok(!sim.choose(1, 1), 'no se elige dos veces');
    assert.equal(sim.pick, 'nivel');
    assert.ok(sim.choose(2, 2));
    assert.equal(sim.pick, null);
  });

  it('si alguien no elige, a los 14 segundos se elige sola la primera', () => {
    const sim = new EnjambreSim('normal', seeds(1), 3);
    sim.gain(sim.xpNeed());
    sim.step(1 / 30);
    const first = sim.players[0].cards[0];
    run(sim, 15);
    assert.equal(sim.pick, null);
    const p = sim.players[0];
    const got = first.kind === 'item' ? p.items.some((i) => i.id === first.id) : p.skills.some((s) => s.id === first.id && s.lv === first.level);
    assert.ok(got);
  });

  it('cambiar las cartas gasta un cambio y no deja pasar de cero', () => {
    const sim = new EnjambreSim('normal', seeds(1), 4);
    sim.gain(sim.xpNeed());
    sim.step(1 / 30);
    assert.ok(sim.reroll(1));
    assert.ok(sim.reroll(1));
    assert.ok(!sim.reroll(1));
  });

  it('las cartas nunca ofrecen una sexta habilidad ni pasan del nivel máximo', () => {
    const sim = new EnjambreSim('normal', seeds(1), 5);
    const p = sim.players[0];
    for (let i = 0; i < 80; i++) {
      for (const c of sim.deal(p, i % 3 === 0 ? 'cofre' : 'nivel')) {
        if (c.kind === 'skill') assert.ok(c.level <= 6);
        if (c.kind === 'item') assert.ok(c.level <= 5);
      }
      sim.gain(sim.xpNeed());
      sim.step(1 / 30);
      pickAll(sim);
    }
    assert.ok(p.skills.length <= 5);
    assert.ok(p.items.length <= 5);
  });

  it('las cartas del cofre son épicas o mejores y las evoluciones del jefe, legendarias', () => {
    const sim = new EnjambreSim('normal', seeds(1), 11);
    const p = sim.players[0];
    for (let i = 0; i < 40; i++) for (const c of sim.deal(p, 'cofre')) if (c.kind !== 'heal') assert.ok(c.rarity >= 2);
    assert.equal(sim.deal(p, 'token')[0].kind, 'evo');
    assert.equal(sim.deal(p, 'token')[0].rarity, 3);
  });

  it('en una subida de nivel salen las cuatro rarezas, y las comunes son las más frecuentes', () => {
    const sim = new EnjambreSim('normal', seeds(1), 12);
    const seen = [0, 0, 0, 0];
    for (let i = 0; i < 600; i++) for (const c of sim.deal(sim.players[0], 'nivel')) seen[c.rarity]++;
    assert.ok(seen[0] > seen[1] && seen[1] > seen[2] && seen[2] > seen[3] && seen[3] > 0);
  });

  it('una carta rara de habilidad le deja daño extra para siempre, y una de objeto da más puntos', () => {
    const sim = new EnjambreSim('normal', seeds(1), 13);
    const p = sim.players[0];
    sim.gain(sim.xpNeed());
    sim.step(1 / 30);
    p.cards = [{ kind: 'skill', id: p.skills[0].id, level: 2, rarity: 3 }];
    assert.ok(sim.choose(p.id, 0));
    assert.equal(p.skills[0].lv, 2);
    assert.equal(p.skills[0].pow, 0.4);
    sim.gain(sim.xpNeed());
    sim.step(1 / 30);
    p.cards = [{ kind: 'item', id: 'dano', level: 1, rarity: 2 }];
    assert.ok(sim.choose(p.id, 0));
    assert.equal(p.items[0].pts, 2);
    assert.ok(Math.abs(p.dmg - 1.24) < 1e-9);
  });

  it('la habilidad y el objeto del mismo sponsor firman un contrato', () => {
    const sim = new EnjambreSim('normal', seeds(1), 14);
    const p = sim.players[0];
    const fam = SKILLS.find((s) => s.id === p.skills[0].id)!.sponsor;
    const item = ITEMS.find((i) => i.sponsor === fam)!;
    let offered = false;
    for (let i = 0; i < 60 && !offered; i++) offered = sim.deal(p, 'nivel').some((c) => c.id === item.id && c.contract === true);
    assert.ok(offered);
    assert.equal(p.skills[0].contract, false);
    sim.gain(sim.xpNeed());
    sim.step(1 / 30);
    p.cards = [{ kind: 'item', id: item.id, level: 1, rarity: 0, contract: true }];
    sim.events.length = 0;
    assert.ok(sim.choose(p.id, 0));
    assert.equal(p.skills[0].contract, true);
    assert.ok(sim.events.some((e) => e.t === 'contrato' && e.k === fam));
  });

  it('cada sponsor tiene una habilidad, un objeto y un lema', () => {
    for (const s of SKILLS) {
      assert.equal(ITEMS.filter((i) => i.sponsor === s.sponsor).length, 1);
      assert.ok(FAMILIES[s.sponsor]);
    }
    assert.equal(ITEMS.length, SKILLS.length);
  });

  it('una zona marcada avisa, explota y solo lastima al que se queda adentro', () => {
    const sim = new EnjambreSim('normal', seeds(2), 21);
    const [a, b] = sim.players;
    b.x = a.x + 6;
    sim.zone(a.x, a.y, 3, 1, 10);
    assert.ok(sim.events.some((e) => e.t === 'warn'));
    const hpA = a.hp, hpB = b.hp;
    run(sim, 0.5);
    assert.equal(a.hp, hpA);
    run(sim, 0.7);
    assert.ok(a.hp < hpA);
    assert.equal(b.hp, hpB);
    assert.ok(sim.hazards.every((h) => !h.alive));
  });

  it('con más jugadores el jefe tiene más vida y los bichos pegan más', () => {
    const solo = new EnjambreSim('normal', seeds(1), 22);
    const four = new EnjambreSim('normal', seeds(4), 22);
    assert.ok(four.spawn('null', 10, 10)!.maxHp > solo.spawn('null', 10, 10)!.maxHp * 3);
    assert.ok(four.spawn('bug', 10, 10)!.maxHp > solo.spawn('bug', 10, 10)!.maxHp * 1.9);
    assert.ok(four.spawn('bug', 10, 10)!.dmg > solo.spawn('bug', 10, 10)!.dmg);
  });

  it('el Null Pointer entra en segunda fase a media vida y marca el piso', () => {
    const sim = new EnjambreSim('normal', seeds(2), 23);
    const p = sim.players[0];
    const boss = sim.spawn('null', p.x + 8, p.y)!;
    sim.bossUp = true;
    boss.hp = boss.maxHp * 0.4;
    for (const q of sim.players) q.hp = q.maxHp = 1e6;
    let phase = false, warn = false;
    for (let i = 0; i < 30 * 12; i++) {
      sim.step(1 / 30);
      boss.hp = Math.max(boss.hp, boss.maxHp * 0.3);
      for (const e of sim.events) { if (e.t === 'phase') phase = true; if (e.t === 'warn') warn = true; }
      sim.events.length = 0;
    }
    assert.ok(phase && warn);
  });

  it('hay ocho minijefes distintos', () => {
    assert.equal(MINIS.length, 8);
    assert.equal(new Set(MINIS.map((m) => m.name)).size, 8);
  });

  it('un caído al que nadie levanta se reinicia solo con poca vida', () => {
    const sim = new EnjambreSim('normal', seeds(2), 6);
    const [a, b] = sim.players;
    b.x = a.x + 30;
    sim.hurt(a, 9999);
    for (let i = 0; i < 30 * 24; i++) {
      b.hp = b.maxHp;
      b.invuln = 1;
      sim.step(1 / 30);
    }
    assert.ok(a.downed);
    for (let i = 0; i < 30 * 2 && a.downed; i++) {
      b.invuln = 1;
      sim.step(1 / 30);
    }
    assert.ok(!a.downed);
    assert.ok(a.hp <= a.maxHp * 0.3 + 1);
  });

  it('el indicador de rescate se pausa al salir del círculo y se limpia al revivir', () => {
    const sim = new EnjambreSim('normal', seeds(2), 6);
    const [a, b] = sim.players;
    sim.hurt(a, 9999);
    b.y = a.y;
    b.x = a.x + REVIVE_RADIUS - 0.1;
    run(sim, 0.5);
    const progress = rescuePercent(a);
    assert.ok(a.receivingHelp && progress > 0 && progress < 100);
    b.x = a.x + REVIVE_RADIUS + 0.1;
    run(sim, 0.5);
    assert.equal(a.receivingHelp, false);
    assert.equal(rescuePercent(a), progress);
    b.x = a.x + 0.6;
    run(sim, 1.8);
    assert.equal(a.downed, false);
    assert.equal(a.receivingHelp, false);
    assert.equal(rescuePercent(a), 0);
  });

  it('un caído se levanta con un compañero al lado, y si caen todos se termina', () => {
    const sim = new EnjambreSim('normal', seeds(2), 6);
    const [a, b] = sim.players;
    sim.hurt(a, 9999);
    assert.ok(a.downed);
    b.x = a.x + 0.6;
    b.y = a.y;
    for (let i = 0; i < 90 && a.downed; i++) {
      b.hp = b.maxHp;
      sim.step(1 / 30);
    }
    assert.ok(!a.downed);
    a.invuln = 0;
    b.invuln = 0;
    sim.hurt(a, 9999);
    sim.hurt(b, 9999);
    sim.step(1 / 30);
    assert.ok(sim.over);
  });

  it('el esquive rompe la pared rajada y cuenta el secreto', () => {
    const sim = new EnjambreSim('normal', seeds(1), 7);
    const p = sim.players[0];
    // El cuarto escondido del primer sector mira al este: la raja está en la baldosa (5, 23).
    assert.equal(tileAt(sim.map, 11, 47), CRACK);
    p.x = 13.2;
    p.y = 47;
    sim.setInput(1, -1, 0, false, false);
    sim.step(1 / 30);
    sim.setInput(1, -1, 0, true, false);
    run(sim, 0.4);
    assert.equal(tileAt(sim.map, 11, 47), 0);
    assert.ok(sim.secrets >= 1);
  });

  it('caminando no se cruza la pared rajada', () => {
    const sim = new EnjambreSim('normal', seeds(1), 7);
    const p = sim.players[0];
    p.x = 13.2;
    p.y = 47;
    sim.setInput(1, -1, 0, false, false);
    for (let i = 0; i < 60; i++) { p.hp = p.maxHp; sim.step(1 / 30); pickAll(sim); }
    assert.equal(tileAt(sim.map, 11, 47), CRACK);
    assert.ok(p.x > 12);
  });

  it('matar al jefe abre la compuerta, pasa de sector y reparte evoluciones', () => {
    const sim = new EnjambreSim('normal', seeds(1), 8);
    sim.sectorKills = 999;
    sim.step(1 / 30);
    assert.ok(sim.bossUp);
    const boss = sim.enemies.find((e) => e.alive && e.boss)!;
    assert.equal(boss.kind, 'null');
    assert.equal(tileAt(sim.map, 87, 27), GATE);
    sim.hit(boss, 1e9, 0);
    assert.equal(sim.sector, 1);
    assert.equal(tileAt(sim.map, 87, 27), 0);
    sim.step(1 / 30);
    assert.equal(sim.pick, 'token');
    assert.equal(sim.players[0].cards[0].kind, 'evo');
  });

  it('cada sector despierta a uno de dos jefes', () => {
    const seen = new Set<string>();
    for (let k = 0; k < 40; k++) new EnjambreSim('normal', seeds(1), k).bossKinds.forEach((b) => seen.add(b));
    assert.deepEqual(Array.from(seen).sort(), ['gc', 'kernel', 'leak', 'loop', 'nodo', 'null', 'ransom']);
  });

  it('al Ransomware no se lo toca hasta romper las tres llaves', () => {
    const sim = new EnjambreSim('normal', seeds(1), 9);
    sim.bossKinds[2] = 'ransom';
    sim.sector = 2;
    sim.sectorKills = 999;
    sim.step(1 / 30);
    const boss = sim.enemies.find((e) => e.alive && e.kind === 'ransom')!;
    const keys = () => sim.enemies.filter((e) => e.alive && e.kind === 'nodo');
    assert.equal(keys().length, 3);
    const hp = boss.hp;
    sim.hit(boss, 500, 0);
    assert.equal(boss.hp, hp, 'con llaves vivas no recibe daño');
    for (const k of keys()) sim.hit(k, 1e9, 0);
    sim.players[0].hp = 1e9;
    sim.step(1 / 30);
    assert.equal(boss.shielded, false);
    sim.hit(boss, 500, 0);
    assert.ok(boss.hp < hp);
    assert.equal(sim.sector, 2, 'romper las llaves no termina el sector');
    sim.hit(boss, 1e9, 0);
    assert.equal(sim.sector, 3);
  });

  it('Infinite Loop y Garbage Collector atacan y caen como cualquier jefe', () => {
    for (const [sector, kind] of [[0, 'loop'], [1, 'gc']] as const) {
      const sim = new EnjambreSim('normal', seeds(1), 4);
      sim.bossKinds[sector] = kind;
      sim.sector = sector;
      sim.sectorKills = 999;
      sim.step(1 / 30);
      const boss = sim.enemies.find((e) => e.alive && e.kind === kind)!;
      assert.ok(boss && boss.boss);
      let danger = 0;
      for (let i = 0; i < 30 * 12; i++) {
        sim.players[0].hp = 1e9;
        sim.players[0].x = boss.x + 6; sim.players[0].y = boss.y;
        sim.step(1 / 30);
        danger = Math.max(danger, sim.foeShots.filter((f) => f.alive).length + sim.hazards.filter((h) => h.alive).length);
        if (sim.pick) sim.choose(sim.players[0].id, 0);
      }
      assert.ok(danger > 3, `${kind} tiene que tirar algo`);
      sim.hit(boss, 1e9, 0);
      assert.equal(sim.sector, sector + 1);
      assert.ok(sim.incident >= 0, 'el sector siguiente llega con un incidente');
    }
  });

  it('el color del cristal sale de lo que vale', () => {
    assert.deepEqual([1, 2, 3, 9, 10, 39, 40, 500].map(gemTier), [0, 0, 1, 1, 2, 2, 3, 3]);
  });

  it('Memory Leak se parte dos veces antes de caer', () => {
    const sim = new EnjambreSim('normal', seeds(1), 9);
    sim.bossKinds[1] = 'leak';
    sim.sector = 1;
    sim.sectorKills = 999;
    sim.step(1 / 30);
    const bosses = () => sim.enemies.filter((e) => e.alive && e.kind === 'leak');
    assert.equal(bosses().length, 1);
    sim.hit(bosses()[0], 1e9, 0);
    assert.equal(bosses().length, 3);
    for (const b of bosses()) sim.hit(b, 1e9, 0);
    assert.equal(bosses().length, 9);
    assert.equal(sim.sector, 1);
    for (const b of bosses()) sim.hit(b, 1e9, 0);
    assert.equal(sim.sector, 2);
  });

  it('en la Botnet solo un nodo recibe daño a la vez', () => {
    const sim = new EnjambreSim('normal', seeds(1), 10);
    sim.sector = 2;
    sim.sectorKills = 999;
    sim.step(1 / 30);
    const nodes = () => sim.enemies.filter((e) => e.alive && e.kind === 'nodo');
    assert.equal(nodes().length, 5);
    for (let left = 5; left > 0; left--) {
      assert.equal(nodes().filter((n) => !n.shielded).length, 1);
      const shielded = nodes().find((n) => n.shielded);
      if (shielded) {
        sim.hit(shielded, 1e9, 0);
        assert.ok(shielded.alive, 'el escudo aguanta');
      }
      sim.hit(nodes().find((n) => !n.shielded)!, 1e9, 0);
    }
    assert.equal(sim.sector, 3);
  });

  it('caído Kernel Panic, se gana', () => {
    const sim = new EnjambreSim('normal', seeds(1), 11);
    sim.sector = 3;
    sim.sectorKills = 999;
    sim.step(1 / 30);
    sim.hit(sim.enemies.find((e) => e.alive && e.kind === 'kernel')!, 1e9, 0);
    assert.ok(sim.won);
  });

  it('la terminal borra los bichos de la pantalla pero no al jefe', () => {
    const sim = new EnjambreSim('normal', seeds(1), 12);
    const p = sim.players[0];
    const poi = sim.map.pois.find((q) => q.kind === 'terminal')!;
    p.x = poi.x;
    p.y = poi.y;
    sim.step(1 / 30);
    for (let i = 0; i < 12; i++) sim.spawn('bug', p.x + 5 + i * 0.3, p.y);
    const boss = sim.spawn('null', p.x - 8, p.y)!;
    for (let i = 0; i < 60; i++) { p.hp = p.maxHp; sim.step(1 / 30); }
    assert.ok(poi.used);
    assert.ok(boss.alive);
    assert.equal(sim.enemies.filter((e) => e.alive && e.kind === 'bug' && Math.hypot(e.x - p.x, e.y - p.y) < 9).length, 0);
  });

  it('cada habilidad, a nivel máximo y evolucionada, funciona sin romper nada', () => {
    for (const spec of SKILLS) {
      const sim = new EnjambreSim('normal', seeds(1), 13);
      const p = sim.players[0];
      p.skills = [{ id: spec.id, lv: 6, evo: true, cd: 0, aux: 0, pow: 0, contract: false }];
      for (let i = 0; i < 40; i++) sim.spawn(i % 5 === 0 ? 'gusano' : 'bug', p.x + 2 + (i % 8), p.y - 4 + Math.floor(i / 8) * 2);
      const before = sim.enemies.filter((e) => e.alive).reduce((s, e) => s + e.hp, 0);
      sim.setInput(1, 1, 0, false, false);
      for (let i = 0; i < 240; i++) { p.hp = p.maxHp; sim.step(1 / 30); pickAll(sim); }
      if (spec.id !== 'webhook') assert.ok(p.kills > 0 || sim.enemies.filter((e) => e.alive).reduce((s, e) => s + e.hp, 0) < before, spec.id);
      for (const e of sim.enemies) if (e.alive) assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.hp), spec.id);
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), spec.id);
    }
  });

  it('diez minutos de cuatro jugadores no pasan los topes ni se cuelgan', () => {
    const sim = new EnjambreSim('pesadilla', seeds(4), 14);
    let worst = 0;
    for (let i = 0; i < 600 * 30; i++) {
      const a = i / 90;
      for (const p of sim.players) {
        p.hp = p.maxHp;
        sim.setInput(p.id, Math.cos(a + p.id), Math.sin(a + p.id), i % 50 === 0, i % 200 === 0);
      }
      sim.step(1 / 30);
      pickAll(sim);
      sim.events.length = 0;
      worst = Math.max(worst, sim.enemyCount);
      if (sim.won) break;
    }
    assert.ok(worst <= MAX_ENEMIES);
    assert.equal(sim.enemies.filter((e) => e.alive).length, sim.enemyCount);
    assert.ok(sim.level > 5, `nivel ${sim.level}`);
  });
});

it('jugando solo, un respaldo por sector te salva una vez', () => {
  const sim = new EnjambreSim('normal', seeds(1), 1);
  const p = sim.players[0];
  sim.hurt(p, 9999);
  assert.equal(p.downed, false);
  assert.ok(p.hp > 0);
  assert.equal(sim.backup, 0);
  p.invuln = 0;
  sim.hurt(p, 9999);
  assert.equal(p.downed, true);
});

it('de a varios no hay respaldo: levanta el compañero', () => {
  const sim = new EnjambreSim('normal', seeds(2), 1);
  sim.hurt(sim.players[0], 9999);
  assert.equal(sim.players[0].downed, true);
});

it('Memory Leak fija un eco hacia el jefe por cada jugador en pie', () => {
  const sim = new EnjambreSim('normal', seeds(4), 7);
  const p = sim.players[0];
  sim.spawn('leak', p.x + 9, p.y);
  sim.bossUp = true;
  sim.players[3].downed = true;
  sim.step(1 / 30);
  const marks = sim.hazards.filter(h => h.alive);
  assert.equal(marks.length, 6);
  assert.ok(marks[1].total > marks[0].total);
  assert.ok(marks[1].x > marks[0].x);
  const x = marks[0].x;
  p.x += 2;
  sim.step(1 / 30);
  assert.equal(marks[0].x, x);
});

it('el barrido de Botnet se anuncia una sola vez y deja más de un segundo para cruzar', () => {
  const sim = new EnjambreSim('normal', seeds(2), 9);
  const at = sim.map.boss[0];
  for (const p of sim.players) { p.x = at.x; p.y = at.y; }
  sim.spawn('nodo', at.x + 6, at.y);
  sim.bossUp = true;
  sim.step(1 / 30);
  const marks = sim.hazards.filter(h => h.alive);
  assert.equal(marks.length, 5);
  assert.equal(sim.events.filter(e => e.t === 'warn').length, 1);
  assert.ok(marks.every((h, i) => h.t > 1 && h.y === marks[0].y && (!i || h.t > marks[i - 1].t)));
});

it('Kernel deja un hueco de lado alternado sin embestir durante los anillos', () => {
  const sim = new EnjambreSim('normal', seeds(1), 3);
  const p = sim.players[0];
  const boss = sim.spawn('kernel', p.x + 8, p.y)!;
  boss.hp = boss.maxHp * 0.2;
  sim.bossUp = true;
  sim.step(1 / 30);
  assert.equal(boss.gen, 2);
  for (const side of [1, -1]) {
    boss.aux = 0;
    sim.step(1 / 30);
    assert.equal(boss.mode, 0);
    assert.equal(boss.vx, side);
    const shots = sim.foeShots.filter(f => f.alive);
    assert.ok(shots.length >= 10 && shots.length <= 15);
    for (const f of shots) {
      assert.ok((-f.vx - side * f.vy) / Math.SQRT2 < 5.5 * 0.8);
      f.alive = false;
    }
  }
});

describe('Mando de Enjambre', () => {
  it('un toque entre cuadros conserva la dirección y dispara una sola vez', () => {
    const sim = new EnjambreSim('normal', seeds(4), 22);
    const p = sim.players[0];
    p.ult = 1;
    sim.setInput(1, 0, -1, true, true);
    sim.setInput(1, 1, 0, false, false);
    sim.step(1 / 30);
    assert.equal(p.dashDy, -1);
    assert.ok(p.dashT > 0);
    assert.equal(p.ult, 0);
    assert.equal(sim.players[1].dashT, 0);
    p.ult = 1;
    sim.step(1 / 30);
    assert.equal(p.ult, 1);
  });

  it('acepta el esquive en los últimos 120 ms sin repetir al mantener pulsado', () => {
    const sim = new EnjambreSim('normal', seeds(1), 10);
    const p = sim.players[0];
    p.dashCd = 0.1;
    sim.setInput(1, 1, 0, true, false);
    sim.step(0.05);
    assert.equal(p.dashT, 0);
    sim.step(0.05);
    assert.ok(p.dashT > 0);
    run(sim, 2);
    assert.equal(p.dashCd, 0);
  });

  it('no hay deriva en reposo ni esquives pendientes al perder el mando', () => {
    const sim = new EnjambreSim('normal', seeds(1), 4);
    const p = sim.players[0], x = p.x, y = p.y;
    sim.setInput(1, 0.06, -0.08, false, false);
    sim.step(1 / 30);
    sim.setInput(1, 1, 0, true, false);
    sim.releaseInput(1);
    sim.step(1 / 30);
    assert.equal(p.x, x);
    assert.equal(p.y, y);
    assert.equal(p.dashT, 0);
  });
});
