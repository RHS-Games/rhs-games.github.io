import { estimation } from './ballpark.ts';
import type { GameContext } from '../game.ts';
export const play = (ctx: GameContext) => estimation(ctx, true);
