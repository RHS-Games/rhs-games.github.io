import type { GameMeta } from './registry.ts';
import { thumbnail } from './ui.ts';
import apex from './art/apex.svg?raw';
import spectrum from './art/spectrum.svg?raw';
import oneShot from './art/one-shot.svg?raw';
import lockdown from './art/lockdown.svg?raw';
import stacked from './art/stacked.svg?raw';

const covers = new Map(
  Object.entries({ apex, spectrum, 'one-shot': oneShot, lockdown, stacked }).map(([id, svg]) => [
    id,
    'data:image/svg+xml,' + encodeURIComponent(svg),
  ]),
);

export function cover(game: GameMeta) {
  const source = covers.get(game.id);
  return source
    ? `<img class="game-cover" src="${source}" alt="" width="920" height="470">`
    : `<div class="symbol-cover">${thumbnail(game)}</div>`;
}
