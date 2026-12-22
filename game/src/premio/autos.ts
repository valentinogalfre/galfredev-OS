/** Los que corren. Ninguno es un auto de carrera, y cada uno se maneja distinto. */
export interface Auto {
  id: 'remis' | 'colectivo' | 'mudanza' | 'moto';
  nombre: string;
  /** Lo que lo hace distinto, en dos palabras y en una línea. */
  don: string;
  dice: string;
  /** Lo que ocupa en la ruta, en metros. */
  largo: number;
  ancho: number;
  /** Cuánto pesa contra un remís: en un choque, el liviano se corre. */
  masa: number;
  /** Contra el remís: velocidad máxima, arranque, volante y agarre. */
  tope: number;
  pique: number;
  volante: number;
  agarre: number;
  /** Qué parte de su velocidad guarda en la banquina, y cuánto lo frena llevarse algo por delante (0, nada). */
  tierra: number;
  tropiezo: number;
  /** Cuánto más rápido carga el turbo, y cuánto rinde la chupada detrás de otro. */
  carga: number;
  chupada: number;
}

export const AUTOS: readonly Auto[] = [
  { id: 'remis', nombre: 'El remís', don: 'Se la banca', dice: 'Dobla bien, frena bien y no hace preguntas.', largo: 4.5, ancho: 2.0, masa: 1, tope: 1.01, pique: 1.05, volante: 1.02, agarre: 1.02, tierra: 0.5, tropiezo: 0.55, carga: 1.12, chupada: 1 },
  { id: 'colectivo', nombre: 'El colectivo', don: 'Empuja', dice: 'Al que toca lo saca de la ruta.', largo: 7.4, ancho: 2.5, masa: 3.2, tope: 1.042, pique: 0.94, volante: 0.97, agarre: 1.0, tierra: 0.5, tropiezo: 0.35, carga: 1.06, chupada: 1 },
  { id: 'mudanza', nombre: 'La mudanza', don: 'No se frena', dice: 'Banquina, llamas, lo que venga: sigue.', largo: 6.6, ancho: 2.4, masa: 2.3, tope: 1.055, pique: 0.9, volante: 0.95, agarre: 0.985, tierra: 0.86, tropiezo: 0.08, carga: 1.03, chupada: 1 },
  { id: 'moto', nombre: 'La moto', don: 'Se cuela', dice: 'Pasa por donde no hay lugar. Mejor que no la toquen.', largo: 2.3, ancho: 0.95, masa: 0.42, tope: 0.968, pique: 1.24, volante: 1.12, agarre: 1.02, tierra: 0.42, tropiezo: 0.75, carga: 1.08, chupada: 1.6 },
];
