/** El sistema de diseño se cumple: pared y celular solo usan lo que define tokens.css. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');
const tokens = read('./tokens.css');
const sheets = ['wall.css', 'phone.css', '../ui/celular.css'].map((name) => ({ name, css: read(`./${name}`).replace(/\/\*[\s\S]*?\*\//g, '') }));
const sources = ['wall.ts', 'phone.ts'].map((name) => ({ name, code: read(`./${name}`) }));
const TIMES = ['.08s', '.12s', '.16s', '.25s', '.45s', '.7s'];

function decls(css: string, prop: RegExp): string[] {
  const out: string[] = [];
  const re = /([\w-]+)\s*:\s*([^;{}]+)[;}]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(css))) if (prop.test(m[1])) out.push(`${m[1]}: ${m[2].trim()}`);
  return out;
}

for (const { name, css } of sheets) {
  test(`diseño - ${name} no define colores propios`, () => {
    assert.deepEqual(css.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g) || [], []);
  });

  test(`diseño - ${name} solo usa las tres letras y la escala de tamaños`, () => {
    const bad = decls(css, /^font(-size|-family|-weight)?$/).filter((d) => {
      if (/^font-weight/.test(d)) return true;
      if (/^font-family/.test(d)) return !/var\(--(titulo|texto|rotulo)\)/.test(d);
      if (/^font-size/.test(d)) return !/var\(--f[1-9]\)|vw/.test(d);
      // Solo los pesos que traen los archivos de letra: nada de negrita inventada por el navegador.
      return !/^font: ((700|800) (var\(--f[1-9]\)|[\d.]+vw)\/[\d.]+ var\(--titulo\)|500 (var\(--f[1-9]\)|[\d.]+vw)\/[\d.]+ var\(--(texto|rotulo)\))$/.test(d);
    });
    assert.deepEqual(bad, []);
  });

  test(`diseño - ${name} respeta la grilla de 4 en márgenes y rellenos`, () => {
    const bad = decls(css, /^(padding|margin|gap)(-\w+)?$/).filter((d) => (d.match(/-?[\d.]+px/g) || []).some((v) => {
      const n = Math.abs(parseFloat(v));
      return n > 2 && n % 4 !== 0;
    }));
    assert.deepEqual(bad, []);
  });

  test(`diseño - ${name} solo usa filetes de 1, 2 y 4 px`, () => {
    // La flecha al objetivo es un triángulo hecho con bordes: no es un filete.
    const bad = decls(css.replace(/\.flecha \{[^}]*\}/, ''), /^border(-(top|left|right|bottom))?$/).filter((d) => !/: (0|none|(1|2|4)px solid )/.test(d) && !/transparent/.test(d));
    assert.deepEqual(bad, []);
  });

  test(`diseño - ${name} solo usa los tiempos del sistema`, () => {
    const bad = decls(css, /^(transition|animation)(-delay|-duration)?$/).filter((d) => (d.match(/(?<![\w.-])\d*\.?\d+s\b/g) || []).some((v) => !TIMES.includes(v.replace(/^0/, ''))));
    assert.deepEqual(bad, []);
  });

  test(`diseño - ${name} no usa una variable que tokens.css no define`, () => {
    const local = new Set(['--c', '--r', '--k', '--w', '--h']);
    const bad = (css.match(/var\((--[\w-]+)/g) || []).map((v) => v.slice(4)).filter((v) => !local.has(v) && !tokens.includes(`${v}:`));
    assert.deepEqual([...new Set(bad)], []);
  });
}

for (const { name, code } of sources) {
  test(`diseño - ${name} no mete tamaños ni colores a mano en los estilos`, () => {
    const bad = (code.match(/style="[^"]*"/g) || []).filter((s) => /font-size:\s*\d|font-weight|#[0-9a-fA-F]{3,6}\b|font-family/.test(s));
    assert.deepEqual(bad, []);
  });
}

test('diseño - en la pared nada se escribe más chico que 12 px', () => {
  assert.equal(sheets[0].css.includes('var(--f1)'), false);
});

test('diseño - en el celular todo lo que se toca mide 44 px o más', () => {
  const css = sheets[1].css + sheets[2].css;
  for (const sel of ['.btn', '.wep-btn']) {
    const rule = new RegExp(`\\${sel} \\{[^}]*height: (\\d+)px`).exec(css);
    assert.ok(rule && Number(rule[1]) >= 44, sel);
  }
});
