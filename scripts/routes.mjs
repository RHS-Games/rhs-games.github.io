import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { games, pages, gamePath } from '../src/registry.ts';

const shell = await readFile('dist/index.html', 'utf8');
for (const route of pages) {
  const game = games.find((game) => gamePath(game.id) === route);
  const dir = 'dist' + route;
  await mkdir(dir, { recursive: true });
  await writeFile(
    dir + 'index.html',
    game ? shell.replace('RHS-Unblocked · The daily arcade', game.name + ' · RHS-Unblocked') : shell,
  );
}
await writeFile('dist/404.html', shell);
await writeFile('dist/.nojekyll', '');
