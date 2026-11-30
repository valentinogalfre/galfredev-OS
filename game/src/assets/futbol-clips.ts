// Lo arma tools/sonido/futbol.mjs: no tocar a mano. Cada sonido, dónde empieza y cuánto dura, en segundos.
export const CLIPS = {
  whistle: [0, 0.4500226757369615],
  whistleLong: [0.48, 0.8500226757369614],
  kick: [1.36, 0.3],
  post: [1.6899773242630385, 0.8],
  save: [2.519954648526077, 0.5],
  goal: [3.0499319727891154, 3],
  golden: [6.079909297052154, 1.8],
  tick: [7.909886621315192, 0.1400453514739229],
  tickUrgent: [8.079909297052154, 0.2],
  victory: [8.309886621315194, 3.4],
} as const;
