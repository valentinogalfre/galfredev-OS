/** El sistema de diseño se cumple también en la kermés: pared y celular solo usan lo que definen los tokens. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');
const tokens = read('./tokens.css') + read('../enjambre/tokens.css');
const sheets = ['wall.css', 'phone.css'].map((name) => ({ name, css: read(`./${name}`).replace(/\/\*[\s\S]*?\*\//g, '') }));
const sources = ['wall.ts', 'carteles.ts', 'plaza.ts', 'phone.ts', 'pantallas.ts', 'mandos.ts'].map((name) => ({ name, code: read(`./${name}`) }));
const TIMES = ['.08s', '.12s', '.16s', '.25s', '.45s', '.7s'];

function decls(css: string, prop: RegExp): string[] {
  const out: string[] = [];
  const re = /([\w-]+)\s*:\s*([^;{}]+)[;}]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(css))) if (prop.test(m[1])) out.push(`${m[1]}: ${m[2].trim()}`);
  return out;
}

for (const { name, css } of sheets) {
  test(`kermés - ${name} no define colores propios`, () => {
    assert.deepEqual(css.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g) || [], []);
  });

  test(`kermés - ${name} solo usa las tres letras y la escala de tamaños`, () => {
    const bad = decls(css, /^font(-size|-family|-weight)?$/).filter((d) => {
      if (/^font-weight/.test(d)) return true;
      if (/^font-family/.test(d)) return !/var\(--(titulo|texto|rotulo)\)/.test(d);
      if (/^font-size/.test(d)) return !/var\(--f[1-9]\)|vw/.test(d);
      // Solo los pesos que traen los archivos de letra: nada de negrita inventada por el navegador.
      return !/^font: ((700|800) (var\(--f[1-9]\)|[\d.]+vw)\/[\d.]+ var\(--titulo\)|500 (var\(--f[1-9]\)|[\d.]+vw)\/[\d.]+ var\(--(texto|rotulo)\))$/.test(d);
    });
    assert.deepEqual(bad, []);
  });

  test(`kermés - ${name} respeta la grilla de 4 en márgenes y rellenos`, () => {
    const bad = decls(css, /^(padding|margin|gap)(-\w+)?$/).filter((d) => (d.match(/-?[\d.]+px/g) || []).some((v) => {
      const n = Math.abs(parseFloat(v));
      return n > 2 && n % 4 !== 0;
    }));
    assert.deepEqual(bad, []);
  });

  test(`kermés - ${name} solo usa filetes de 1, 2 y 4 px`, () => {
    // La flecha al objetivo es un triángulo hecho con bordes: no es un filete.
    const bad = decls(css.replace(/\.flecha \{[^}]*\}/, ''), /^border(-(top|left|right|bottom))?$/).filter((d) => !/: (0|none|(1|2|4)px (solid|dashed) )/.test(d) && !/transparent/.test(d));
    assert.deepEqual(bad, []);
  });

  test(`kermés - ${name} solo usa los tiempos del sistema`, () => {
    const bad = decls(css, /^(transition|animation)(-delay|-duration)?$/).filter((d) => (d.match(/(?<![\w.-])\d*\.?\d+s\b/g) || []).some((v) => !TIMES.includes(v.replace(/^0/, ''))));
    assert.deepEqual(bad, []);
  });

  test(`kermés - ${name} no usa una variable que tokens.css no define`, () => {
    const local = new Set(['--c', '--r', '--k', '--w', '--h']);
    const bad = (css.match(/var\((--[\w-]+)/g) || []).map((v) => v.slice(4)).filter((v) => !local.has(v) && !tokens.includes(`${v}:`));
    assert.deepEqual([...new Set(bad)], []);
  });
}

for (const { name, code } of sources) {
  test(`kermés - ${name} no mete tamaños ni colores a mano en los estilos`, () => {
    const bad = (code.match(/style="[^"]*"/g) || []).filter((s) => /font-size:\s*\d|font-weight|#[0-9a-fA-F]{3,6}\b|font-family/.test(s));
    assert.deepEqual(bad, []);
  });
}

test('kermés - en la pared nada se escribe más chico que 12 px', () => {
  assert.equal(sheets[0].css.includes('var(--f1)'), false);
});

test('kermés - en el celular todo lo que se toca mide 44 px o más', () => {
  const css = sheets[1].css;
  const heights = [...css.matchAll(/\.btn[\w.-]* \{[^}]*?[ ;](?:min-)?height: (\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(heights.length >= 4);
  assert.deepEqual(heights.filter((h) => h < 44), []);
});

test('kermés - los tokens propios no pisan los de la marca', () => {
  const own = [...read('./tokens.css').matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]);
  assert.deepEqual(own.filter((v) => !v.startsWith('--k-')), []);
});
