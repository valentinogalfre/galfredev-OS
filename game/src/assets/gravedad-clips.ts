// Lo arma tools/sonido/gravedad.mjs: no tocar a mano. Cada sonido, dónde empieza y cuánto dura, en segundos.
export const CLIPS = {
  flipUp: [0, 0.3],
  flipDown: [0.32997732426303855, 0.3],
  land: [0.6599546485260771, 0.16],
  power: [0.8499319727891157, 0.7],
  pulse: [1.5799092970521542, 0.8],
  shield: [2.409886621315193, 0.8],
  spark: [3.2398639455782314, 0.3],
  fall: [3.56984126984127, 0.7],
  arrive: [4.299818594104308, 1],
  die: [5.329795918367347, 0.7],
  beep: [6.059773242630386, 0.25002267573696146],
  beepHigh: [6.339773242630385, 0.6],
  win: [6.969750566893424, 1.6],
} as const;
