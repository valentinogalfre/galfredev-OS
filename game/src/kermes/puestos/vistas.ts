/** Todos los puestos armados, listos para poner en la plaza. */
import type { GameId } from '../protocol.ts';
import { BombaStand } from './bomba.vista.ts';
import { ChocadoresStand } from './chocadores.vista.ts';
import { CigarrilloStand } from './cigarrillo.vista.ts';
import { CinchadaStand } from './cinchada.vista.ts';
import { CuantosStand } from './cuantos.vista.ts';
import { GloboStand } from './globo.vista.ts';
import { LatasStand } from './latas.vista.ts';
import { MartilloStand } from './martillo.vista.ts';
import { PatosStand } from './patos.vista.ts';
import { RelojStand } from './reloj.vista.ts';
import { SapoStand } from './sapo.vista.ts';
import { SillasStand } from './sillas.vista.ts';
import { SortijaStand } from './sortija.vista.ts';
import { TortazoStand } from './tortazo.vista.ts';
import type { Ctx, Stand } from './vista.ts';

export interface Stands extends Record<GameId, Stand> { sortija: SortijaStand }
export const makeStands = (ctx: Ctx): Stands => ({
  latas: new LatasStand(ctx), martillo: new MartilloStand(ctx), chocadores: new ChocadoresStand(ctx), patos: new PatosStand(ctx),
  sillas: new SillasStand(ctx), sortija: new SortijaStand(ctx), cigarrillo: new CigarrilloStand(ctx), sapo: new SapoStand(ctx),
  cinchada: new CinchadaStand(ctx), bomba: new BombaStand(ctx),
  globo: new GloboStand(ctx), reloj: new RelojStand(ctx), tortazo: new TortazoStand(ctx), cuantos: new CuantosStand(ctx),
});
