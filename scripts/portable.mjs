import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';

const outDir = await mkdtemp(join(tmpdir(), 'rhs-unblocked-'));
try {
  const logo = 'data:image/svg+xml;base64,' + (await readFile('public/logo.svg')).toString('base64');
  await build({
    mode: 'portable',
    publicDir: false,
    plugins: [
      {
        name: 'inline-brand-logo',
        transform(code, id) {
          if (id.endsWith('/src/main.ts')) return code.replaceAll('/logo.svg', logo);
        },
      },
    ],
    build: {
      outDir,
      modulePreload: false,
      rolldownOptions: { output: { codeSplitting: false } },
    },
  });
  const html = await readFile(join(outDir, 'index.html'), 'utf8');
  const assets = await readdir(join(outDir, 'assets'));
  const [js, css] = await Promise.all(
    ['js', 'css'].map((ext) => {
      const files = assets.filter((file) => file.endsWith('.' + ext));
      if (files.length !== 1) throw Error('Expected a single ' + ext + ' asset for offline play.');
      return readFile(join(outDir, 'assets', files[0]), 'utf8');
    }),
  );
  const portable = html
    .replace(
      /<script type="module"[^>]*><\/script>/,
      () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
    )
    .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
    .replaceAll('/logo.svg', logo);
  await mkdir('offline', { recursive: true });
  await writeFile('offline/RHS-Unblocked.html', portable);
  console.log('Wrote offline/RHS-Unblocked.html');
} finally {
  await rm(outDir, { recursive: true, force: true });
}
