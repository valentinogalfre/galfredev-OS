/** De un nombre a su partida: lo único que la noche necesita saber de los puestos. */
import type { GameId } from '../protocol.ts';
import { Bomba } from './bomba.ts';
import { Chocadores } from './chocadores.ts';
import { Cigarrillo } from './cigarrillo.ts';
import { Cinchada } from './cinchada.ts';
import { Cuantos } from './cuantos.ts';
import { Globo } from './globo.ts';
import type { Game } from './juego.ts';
import { Latas } from './latas.ts';
import { Martillo } from './martillo.ts';
import { Patos } from './patos.ts';
import { Reloj } from './reloj.ts';
import { Sapo } from './sapo.ts';
import { Sillas } from './sillas.ts';
import { Sortija } from './sortija.ts';
import { Tortazo } from './tortazo.ts';

const TODOS: Record<GameId, new (n: number, seed: number) => Game> = {
  latas: Latas, martillo: Martillo, chocadores: Chocadores, patos: Patos, sillas: Sillas, sortija: Sortija,
  cigarrillo: Cigarrillo, sapo: Sapo, cinchada: Cinchada, bomba: Bomba,
  globo: Globo, reloj: Reloj, tortazo: Tortazo, cuantos: Cuantos,
};
export const makeGame = (id: GameId, n: number, seed: number): Game => new TODOS[id](n, seed);
