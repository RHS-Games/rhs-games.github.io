import { rotation, shuffle } from '../daily.ts';
import { roundGame, screen, type GameContext } from '../game.ts';
import { prices, quantities, type Estimate } from '../data/facts.ts';
import { esc, fmt, get } from '../ui.ts';

export function parseEstimate(value: string, unit: string) {
  const text = value
    .trim()
    .replace(/^\$\s*/, '')
    .replace(/,/g, '');
  const match = text.match(/^([+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(.*?)$/i);
  if (!match) return NaN;
  const suffix = match[2].toLowerCase();
  if (
    suffix &&
    ![
      unit.toLowerCase(),
      unit.toLowerCase().replace(/s$/, ''),
      ...(unit === 'USD' ? ['dollars', 'usd', '$'] : []),
    ].includes(suffix)
  )
    return NaN;
  return Number(match[1]);
}
export function proportional(guess: number, actual: number) {
  return Math.round(1000 * Math.exp(-Math.abs(Math.log(guess / actual))));
}
const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 3,
});
export function estimation(ctx: GameContext, isPrice = false) {
  const pool = isPrice ? prices : quantities;
  const retail = prices.filter((q) => !q.source.includes('bls.gov'));
  const groceries = prices.filter((q) => q.source.includes('bls.gov'));
  const rounds = isPrice
    ? shuffle(
        [
          ...rotation(retail, ctx.seed, 5),
          ...rotation(
            groceries.filter((_, i) => i % 7 < 4),
            ctx.seed.replace('/pricepoint/', '/pricepoint-produce/'),
            1,
          ),
          ...rotation(
            groceries.filter((_, i) => i % 7 >= 4),
            ctx.seed.replace('/pricepoint/', '/pricepoint-dairy/'),
            1,
          ),
        ],
        ctx.round(44),
      )
    : [
        ...rotation(
          pool.filter((q) => q.difficulty === 1),
          ctx.seed.replace('/ballpark/', '/ballpark-easy/'),
          2,
        ),
        ...shuffle(
          [
            ...rotation(
              pool.filter((q) => q.difficulty === 2 && q.category !== 'Geography'),
              ctx.seed.replace('/ballpark/', '/ballpark-medium/'),
              1,
            ),
            ...rotation(
              pool.filter((q) => q.difficulty === 2 && q.category === 'Geography'),
              ctx.seed.replace('/ballpark/', '/ballpark-area/'),
              1,
            ),
          ],
          ctx.round(42),
        ),
        ...shuffle(
          [
            ...rotation(
              pool.filter((q) => q.difficulty === 3 && q.category !== 'Geography'),
              ctx.seed.replace('/ballpark/', '/ballpark-hard/'),
              2,
            ),
            ...rotation(
              pool.filter((q) => q.difficulty === 3 && q.category === 'Geography'),
              ctx.seed.replace('/ballpark/', '/ballpark-world/'),
              1,
            ),
          ],
          ctx.round(43),
        ),
      ];
  roundGame(ctx, rounds, 1000, (q: Estimate, index, answer) => {
    screen(
      ctx,
      `Round ${index + 1} of 7 · ${q.category}`,
      q.question,
      `${isPrice ? `<p>${esc(q.explanation)} Reference period: ${esc(q.date)}.</p>` : ''}<form class="entry" data-answer><label for="estimate" class="muted">${isPrice ? 'US dollars' : esc(q.unit)}</label><input id="estimate" autocomplete="off" required placeholder="${isPrice ? 'e.g. 249.99' : 'Your estimate'}"><button class="btn game-primary">Submit estimate</button></form><div class="feedback" data-input-msg aria-live="polite"></div><div data-feedback></div>`,
    );
    const input = get<HTMLInputElement>(ctx.root, '#estimate');
    input.focus({ preventScroll: true });
    get(ctx.root, 'form').addEventListener('submit', (e) => {
      e.preventDefault();
      const guess = parseEstimate(input.value, q.unit);
      if (!Number.isFinite(guess) || guess < 0) {
        get(ctx.root, '[data-input-msg]').textContent = `Enter zero or a positive number in ${q.unit}.`;
        return;
      }
      get(ctx.root, '[data-input-msg]').textContent = '';
      const error = (Math.abs(guess - q.value) / q.value) * 100;
      const max = Math.max(guess, q.value);
      const display = (n: number) => (isPrice ? dollars.format(n) : `${fmt(n)} ${q.unit}`);
      answer(
        proportional(guess, q.value),
        `${display(guess)} vs ${display(q.value)}`,
        `<p><strong>${display(q.value)}</strong> · ${fmt(error)}% error</p><div class="meter-list">${[
          ['Your guess', guess],
          ['Reference', q.value],
        ]
          .map(
            ([label, n]) =>
              `<div><div class="meter-row"><span>${label}</span><b>${display(Number(n))}</b></div><div class="meter-track"><div class="meter-fill ${label === 'Your guess' ? 'guess' : ''}" style="width:${(Number(n) / max) * 100}%"></div></div></div>`,
          )
          .join(
            '',
          )}</div><p>${esc(q.explanation)} <small>${esc(q.date)}</small></p><a href="${esc(q.source)}" target="_blank" rel="noopener noreferrer">Reference source</a>`,
      );
    });
  });
}
export const play = (ctx: GameContext) => estimation(ctx);
