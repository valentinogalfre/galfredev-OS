/**
 * El edificio, piso por piso. Cada plano son 28 × 15 casilleros de 45 puntos, con una franja libre arriba para el
 * marcador. Las letras iguales pegadas forman un solo mueble.
 *
 *   #  pared        + puerta     . , : ;  pisos (cada uno con su dibujo)
 *   E  ascensor     T tablero    G generador     L lámpara de pie
 *   f  un lugar posible para un fusible          q un lugar posible para una cosa
 */
export const T = 45, ANCHO = 28, ALTO = 15, X0 = 10, Y0 = 45;
export const W = 1280, H = 720;

export type Suelo = 'parquet' | 'baldosa' | 'damero' | 'cemento' | 'alfombra' | 'azulejo' | 'membrana' | 'granito' | 'pasto' | 'goma';
export interface Mueble { tipo: string; x: number; y: number; w: number; h: number }
export interface Piso {
  nombre: string;
  /** Lo que se lee en la chapa del ascensor. */
  boton: string;
  plano: string[];
  suelos: Record<'.' | ',' | ':' | ';', [Suelo, number, number]>;
  pared: number;
  zocalo: number;
  /** Alfombras y manchas del suelo: casillero, medida y color. */
  alfombras: [x: number, y: number, w: number, h: number, color: number, borde: number][];
}

/** Los muebles que tapan la luz; por encima de los demás se ve. */
export const ALTOS = 'rbhoqQtd';
/** Los que se pasan caminando por arriba. */
const PISABLES = 'gL';

export const PISOS: readonly Piso[] = [
  {
    nombre: 'Planta baja', boton: 'PB', pared: 0x2f5d62, zocalo: 0xf2c14e,
    suelos: { '.': ['cemento', 0x9aa3ad, 0x7f8994], ',': ['damero', 0xf4ead7, 0xd9573f], ':': ['parquet', 0xd99a5b, 0xb97a40], ';': ['azulejo', 0xbfe3e0, 0x8fc7c4] },
    alfombras: [[11, 2, 5, 3, 0x1f7a5c, 0xf2c14e], [22, 8, 4, 3, 0x3c6fd1, 0xf4ead7]],
    plano: [
      '############################',
      '#......#,,p,,EE,,p,,,#:::::#',
      '#.aa.f.#,,,,,,,,,,,,,#:cc:r#',
      '#.aa...#,,,,,,,,,,,,L#:cc:r#',
      '#.aa...+,,o,,,,,,o,,,+::::f#',
      '#.aa.L.#,,,,,,,,,,,,,#:q:::#',
      '#......#,,o,,,,,,o,,,#::mmL#',
      '#.....q###++##T##++#####+###',
      '#.aa...#;;;;;;;#,,,,,,,,,,,#',
      '#.aa...#;vvv;;f#,ss,,,,,,,p#',
      '#.aa...+;;;;;;;#,ss,,G,,,,,#',
      '#.aa...#;;;;;q;+,,,,,,,,,,q#',
      '#......#;kk;;;;#f,,o,,,,o,,#',
      '#f.xx..#;;;;;L;#,,,,,,,L,,f#',
      '############################',
    ],
  },
  {
    nombre: 'Lo de la abuela', boton: '1.º', pared: 0x7a4a86, zocalo: 0xffd9a0,
    suelos: { '.': ['parquet', 0xe0a666, 0xc48648], ',': ['alfombra', 0xf08a8a, 0xe57575], ':': ['parquet', 0xc98f5c, 0xae7644], ';': ['damero', 0xfff4dc, 0x6fc2a8] },
    alfombras: [[11, 9, 6, 4, 0x3f7cac, 0xffe3b3], [3, 3, 3, 3, 0xffc2d4, 0xffffff]],
    plano: [
      '############################',
      '#:cc::rr#,,,,EE,,,,#;kkkk;h#',
      '#:cc:::q#,,,,,,,,,,#;;;;;;h#',
      '#:cc::::+,,,,,,,,,,+;;;;;;;#',
      '#:::::L:#,,p,,,,p,L#;;mm;;f#',
      '#f:b::::#,,,,,,,,,,#;;mm;L;#',
      '#::b::::####+#T#+###;;;;;q;#',
      '###+#####..........####+####',
      '#;;;;;;;#.ttt....p.#:::::::#',
      '#;uu;;i;#..........#:mmm:::#',
      '#;uu;;;f+..ssss..q.+:mmm::f#',
      '#;;;;L;;#..........#:::::::#',
      '#;kk;;;;#f..G...L..#:e::b:q#',
      '#;;;;;q;+..........+:e::b::#',
      '############################',
    ],
  },
  {
    nombre: 'Peluquería Marta', boton: '2.º', pared: 0x1f4e79, zocalo: 0xff7bac,
    suelos: { '.': ['damero', 0xffffff, 0xff9fc0], ',': ['granito', 0xe8dcc8, 0xcbbda5], ':': ['alfombra', 0x4bb3a7, 0x3fa296], ';': ['azulejo', 0xffe08a, 0xf2c55c] },
    alfombras: [[14, 9, 5, 3, 0xff7bac, 0xfff1f6]],
    plano: [
      '############################',
      '#.y.y.y.#,,,EE,,,#:e::e::e:#',
      '#........#,,,,,,,#:e::e::e:#',
      '#........#,,p,p,,#::::::::f#',
      '#.L......+,,,,,,,+::::::::q#',
      '#........#,,,,,,,#:e::e::L:#',
      '#f.n.n.n.##+#T#+##:e::e::::#',
      '##+########,,,,,,#####++####',
      '#;;;;;;#,,,,,,,,,,,,#......#',
      '#;kk;;q#,ss,,,,,G,,,#.yy.L.#',
      '#;;;;;;+,ss,,,,,,,,,+......#',
      '#;;r;;;#,,,,,,,,,q,,#..y..f#',
      '#f;r;L;#L,p,,,,,p,,,#..y...#',
      '#;;;;;;+,,,,,,f,,,,,+q.....#',
      '############################',
    ],
  },
  {
    nombre: 'El cumpleaños', boton: '3.º', pared: 0x9c2f4f, zocalo: 0x4cd4c0,
    suelos: { '.': ['parquet', 0xf0bb73, 0xd99d52], ',': ['goma', 0x5bc0eb, 0xfde74c], ':': ['damero', 0xfff5e1, 0xf2a65a], ';': ['alfombra', 0x8b6fd6, 0x7c60c9] },
    alfombras: [[9, 9, 10, 3, 0xff5d73, 0xffe66d]],
    plano: [
      '############################',
      '#,,,,,,,#....EE....#:kkk::h#',
      '#,jjjj,,#..........#::::::h#',
      '#,jjjj,f+..g....g..+::::::q#',
      '#,jjjj,,#..........#::mm:::#',
      '#,,,,,L,#q........L#f:mm:L:#',
      '#,,x,,,,###+##T##+######+###',
      '####+###................#;;#',
      '#;;;;;;#..g..........g..#;;#',
      '#;cc;;;#...zzzzzzz......+;f#',
      '#;cc;;f+...zzzzzzz...G..#;;#',
      '#;;;;;;#................+;;#',
      '#;r;;L;#.p..........tt.q#r;#',
      '#;r;;q;+f......L........#;L#',
      '############################',
    ],
  },
  {
    nombre: 'La azotea', boton: 'AZ', pared: 0x3b3f73, zocalo: 0xff9d5c,
    suelos: { '.': ['membrana', 0xb9c4d6, 0xa3b0c6], ',': ['pasto', 0x6cc24a, 0x5bae3d], ':': ['baldosa', 0xf0a07a, 0xdd8a63], ';': ['cemento', 0xc7cbd1, 0xb1b6bd] },
    alfombras: [],
    plano: [
      '############################',
      '#..........,EE,..........f.#',
      '#.f.QQ....,,,,,,....QQ.....#',
      '#...QQ....,,,,,,....QQ..L..#',
      '#..........,,,,............#',
      '#.L..........T......dddd...#',
      '#......dddd................#',
      '#::::...........o.......q..#',
      '#::::.q...o...........::::.#',
      '#:mm:.................:pp:.#',
      '#:mm:....G....QQ......::::.#',
      '#::::.........QQ...L.......#',
      '#.......dddd.......xx....f.#',
      '#.f..L.........q...........#',
      '############################',
    ],
  },
];

export interface Plano {
  piso: Piso;
  /** Por casillero: 1 si no se puede caminar, 1 si tapa la luz, 1 si es pared. */
  solido: Uint8Array;
  tapa: Uint8Array;
  muro: Uint8Array;
  muebles: Mueble[];
  fusibles: number[];
  cosas: number[];
  lamparas: number[];
  salida: number[];
  tablero: number;
  generador: number;
}

export const en = (x: number, y: number): number => y * ANCHO + x;
export const cx = (i: number): number => X0 + (i % ANCHO + 0.5) * T;
export const cy = (i: number): number => Y0 + (Math.floor(i / ANCHO) + 0.5) * T;
/** El casillero en el que cae un punto. */
export const celda = (x: number, y: number): number => en(Math.max(0, Math.min(ANCHO - 1, Math.floor((x - X0) / T))), Math.max(0, Math.min(ALTO - 1, Math.floor((y - Y0) / T))));

export function leerPiso(piso: Piso): Plano {
  const n = ANCHO * ALTO, letra = (x: number, y: number) => piso.plano[y]?.[x] ?? '#';
  const p: Plano = { piso, solido: new Uint8Array(n), tapa: new Uint8Array(n), muro: new Uint8Array(n), muebles: [], fusibles: [], cosas: [], lamparas: [], salida: [], tablero: 0, generador: 0 };
  const visto = new Uint8Array(n);
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
    const c = letra(x, y), i = en(x, y);
    if (c === 'f') p.fusibles.push(i);
    else if (c === 'q' && piso.boton !== '') p.cosas.push(i);
    else if (c === 'E') p.salida.push(i);
    else if (c === 'T') p.tablero = i;
    else if (c === 'G') p.generador = i;
    else if (c === 'L') p.lamparas.push(i);
    if (c === '#' || (c === 'T' && letra(x - 1, y) === '#')) { p.solido[i] = p.tapa[i] = p.muro[i] = 1; }
    else if (/[a-zTGQ]/.test(c) && c !== 'f' && c !== 'q' && PISABLES.indexOf(c) < 0) {
      p.solido[i] = 1;
      if (ALTOS.indexOf(c) >= 0) p.tapa[i] = 1;
    }
    if (visto[i] || !/[a-zQ]/.test(c) || c === 'f' || c === 'q') continue;
    let w = 1, h = 1;
    while (letra(x + w, y) === c) w++;
    while (letra(x, y + h) === c) h++;
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) visto[en(x + a, y + b)] = 1;
    p.muebles.push({ tipo: c, x, y, w, h });
  }
  return p;
}

/** El piso que se ve debajo de un mueble: el del vecino más cercano que sea piso. */
export function sueloEn(piso: Piso, x: number, y: number): '.' | ',' | ':' | ';' {
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 0], [-3, 0], [4, 0], [-4, 0], [5, 0], [-5, 0]]) {
    const c = piso.plano[y + dy]?.[x + dx];
    if (c === '.' || c === ',' || c === ':' || c === ';') return c;
    if (c === '#' && dx === 0 && dy === 0) break;
  }
  return '.';
}

/**
 * Cuánto falta caminar desde cada casillero hasta el más cercano de [metas]. Es lo que usan las sombras y los bots para
 * encontrar el camino: se calcula una vez para todos en vez de una por cada uno.
 */
export function distancias(p: Plano, metas: readonly number[], sobreMuebles: boolean, salida: Int16Array): Int16Array {
  const cerrado = sobreMuebles ? p.muro : p.solido;
  salida.fill(-1);
  const cola = COLA;
  let fin = 0;
  for (const m of metas) if (salida[m] !== 0) { salida[m] = 0; cola[fin++] = m; }
  for (let k = 0; k < fin; k++) {
    const i = cola[k], d = salida[i] + 1;
    if (salida[i - 1] < 0 && !cerrado[i - 1]) { salida[i - 1] = d; cola[fin++] = i - 1; }
    if (salida[i + 1] < 0 && !cerrado[i + 1]) { salida[i + 1] = d; cola[fin++] = i + 1; }
    if (salida[i - ANCHO] < 0 && !cerrado[i - ANCHO]) { salida[i - ANCHO] = d; cola[fin++] = i - ANCHO; }
    if (salida[i + ANCHO] < 0 && !cerrado[i + ANCHO]) { salida[i + ANCHO] = d; cola[fin++] = i + ANCHO; }
  }
  return salida;
}
const COLA = new Int16Array(ANCHO * ALTO * 2);
