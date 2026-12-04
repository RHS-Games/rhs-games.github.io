import { shuffle } from '../daily.ts';
import { screen, type Play } from '../game.ts';
import { matchAnswer, normalize } from '../data/geo.ts';
import { entries, type TriviaEntry } from '../data/trivia.ts';
import { esc, get } from '../ui.ts';

type Rule = { label: string; test: (p: TriviaEntry) => boolean };
const rowRules: Rule[] = [
  'Africa',
  'Americas',
  'Asia',
  'Europe',
  'Oceania',
  'Chemical elements',
  'Mammals',
  '2025 MLB teams',
  'Movie archive',
  'Steam Charts games',
  'Game systems',
].map((label) => ({ label, test: (p) => p.tags.includes(label) }));
const colRules: Rule[] = [
  ...[...'aeiorts'].map((letter) => ({
    label: `Contains ${letter.toUpperCase()}`,
    test: (p: TriviaEntry) => normalize(p.name).includes(letter),
  })),
  { label: 'Starts A–M', test: (p) => normalize(p.name)[0] < 'n' },
  { label: 'Starts N–Z', test: (p) => normalize(p.name)[0] >= 'n' },
  { label: '6+ characters', test: (p) => normalize(p.name).length >= 6 },
  { label: '7 or fewer characters', test: (p) => normalize(p.name).length <= 7 },
  { label: 'Two or more words', test: (p) => p.name.trim().includes(' ') },
  { label: 'One word', test: (p) => !p.name.trim().includes(' ') },
];
export function solution<T>(cells: T[][], used = new Set<T>()): T[] | undefined {
  if (!cells.length) return [];
  const [cell, ...rest] = cells;
  for (const item of cell) {
    if (used.has(item)) continue;
    used.add(item);
    const next = solution(rest, used);
    used.delete(item);
    if (next) return [item, ...next];
  }
  return undefined;
}
export function gridFor(rng: () => number) {
  for (let i = 0; i < 90; i++) {
    const rows = shuffle(rowRules, rng).slice(0, 3),
      cols = shuffle(colRules, rng).slice(0, 3);
    const cells = rows.flatMap((row) => cols.map((col) => entries.filter((p) => row.test(p) && col.test(p))));
    if (cells.every((cell) => cell.length >= 2) && solution(cells)) return { rows, cols, cells };
  }
  throw new Error('Could not generate a solvable grid.');
}
export const play: Play = (ctx) => {
  const { rows, cols, cells } = gridFor(ctx.round(0));
  const filled: Array<TriviaEntry | undefined> = new Array(9).fill(undefined);
  let selected = 0,
    guesses = 9;
  screen(
    ctx,
    'Trivia grid · 3 × 3',
    'Find the intersection',
    `<p>Use the bundled answer lists. Geographic rows use UN member countries. Punctuation and spaces are ignored when counting characters.</p><div class="intersection-grid"><span></span>${cols.map((col) => `<b>${col.label}</b>`).join('')}${rows.map((row, r) => `<b>${row.label}</b>${cols.map((col, c) => `<button data-cell="${r * 3 + c}" aria-label="${row.label}, ${col.label}"></button>`).join('')}`).join('')}</div><form class="entry" data-answer><input list="entries" aria-label="Grid answer" autocomplete="off" required><datalist id="entries"></datalist><button class="btn game-primary">Submit guess</button></form><div class="feedback" data-msg role="status"></div><p><b data-count>9</b> guesses left</p><div data-done></div>`,
  );
  const input = get<HTMLInputElement>(ctx.root, 'input'),
    list = get(ctx.root, 'datalist'),
    msg = get(ctx.root, '[data-msg]'),
    form = get(ctx.root, 'form');
  const buttons = [...ctx.root.querySelectorAll<HTMLButtonElement>('[data-cell]')];
  function draw() {
    buttons.forEach((button, i) => {
      button.textContent = filled[i]?.name ?? '＋';
      button.classList.toggle('solved', !!filled[i]);
      button.disabled = !!filled[i] || !guesses;
      button.setAttribute('aria-pressed', String(i === selected));
    });
    get(ctx.root, '[data-count]').textContent = String(guesses);
  }
  buttons.forEach((button, i) =>
    button.addEventListener('click', () => {
      selected = i;
      draw();
      input.focus({ preventScroll: true });
    }),
  );
  input.addEventListener('input', () => {
    const term = normalize(input.value);
    list.innerHTML = term
      ? entries
          .filter((p) => [p.name, ...p.aliases].some((s) => normalize(s).includes(term)))
          .slice(0, 12)
          .map((p) => `<option value="${esc(p.name)}"></option>`)
          .join('')
      : '';
  });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!guesses || filled[selected] || selected < 0) return;
    const found = matchAnswer(
      entries.filter((item) => rows[Math.floor(selected / 3)].test(item)),
      input.value,
    );
    guesses--;
    if (!found) msg.textContent = 'That entry could not be matched to the selected row.';
    else if (filled.includes(found)) msg.textContent = `${found.name} has already been used.`;
    else if (!cells[selected].includes(found)) msg.textContent = `${found.name} does not match both labels.`;
    else {
      const taken = new Set(filled.filter((p): p is TriviaEntry => !!p));
      taken.add(found);
      if (
        !solution(
          cells.filter((_, i) => i !== selected && !filled[i]),
          taken,
        )
      )
        msg.textContent = `${found.name} fits here, but is needed in another square.`;
      else {
        filled[selected] = found;
        msg.textContent = `${found.name} fits both labels.`;
        selected = filled.findIndex((p) => !p);
        input.value = '';
      }
    }
    draw();
    if (guesses && selected !== -1) return;
    form.setAttribute('hidden', '');
    const count = filled.filter(Boolean).length;
    const taken = new Set(filled.filter((p): p is TriviaEntry => !!p));
    const rest =
      solution(
        cells.filter((_, i) => !filled[i]),
        taken,
      ) ?? [];
    const parts = filled.map((p, i) => ({
      label: `${rows[Math.floor(i / 3)].label} · ${cols[i % 3].label}`,
      value: p?.name ?? `Example: ${rest.shift()?.name ?? '—'}`,
      score: p ? 1 : 0,
    }));
    get(ctx.root, '[data-done]').innerHTML = '<button class="btn game-primary">See grid results</button>';
    const done = get(ctx.root, '[data-done] button');
    done.addEventListener('click', () => ctx.finish(count, 9, `${count} / 9 squares`, parts));
    done.focus();
  });
  draw();
};
