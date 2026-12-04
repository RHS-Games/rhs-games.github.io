import { randInt, rotation } from '../daily.ts';
import { roundGame, screen, type Play } from '../game.ts';
import { matchAnswer, normalize } from '../data/geo.ts';
import { entries, type TriviaEntry } from '../data/trivia.ts';
import { esc, get } from '../ui.ts';

const groups: [string, string][] = [
  ['UN member country', 'UN members'],
  ...['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'].map((r): [string, string] => [
    `UN member in ${r}`,
    r,
  ]),
  ['landlocked UN member', 'Landlocked UN members'],
  ['UN member larger than 1 million km²', 'Countries above 1 million km²'],
  ['chemical element', 'Chemical elements'],
  ['mammal', 'Mammals'],
  ['2025 Major League Baseball team', '2025 MLB teams'],
  ['game system', 'Game systems'],
  ['movie from our family film archive', 'Movie archive'],
  ['movie from the archive released before 2000', 'Movies before 2000'],
];
export const blacklistRounds = groups
  .flatMap(([label, tag]) =>
    [...'aeiostnrldm'].map((letter) => {
      const valid = (p: TriviaEntry) => p.tags.includes(tag);
      const allowed = entries.filter((p) => valid(p) && !normalize(p.name).includes(letter));
      return { label, letter, valid, allowed };
    }),
  )
  .filter((q) => q.allowed.length >= 4);
export const play: Play = (ctx) => {
  const rounds = rotation(blacklistRounds, ctx.seed, 7).sort((a, b) => b.allowed.length - a.allowed.length);
  roundGame(ctx, rounds, 100, (q, i, answer) => {
    const seconds = 24 - i * 2,
      random = ctx.round(i);
    const blocked = i >= 3 ? q.allowed[randInt(random, 0, q.allowed.length - 1)] : undefined;
    const examples = q.allowed
      .filter((p) => p !== blocked)
      .slice(0, 3)
      .map((p) => p.name)
      .join(', ');
    screen(
      ctx,
      `Round ${i + 1} of 7`,
      `Find an answer · ${q.label}`,
      `<p>Its listed name must avoid <strong>${q.letter.toUpperCase()}</strong>.${blocked ? ` Also banned: <strong>${esc(blocked.name)}</strong>.` : ''}</p><div class="timerbar"><span></span></div><div class="feedback"><b data-seconds>${seconds}</b> seconds left</div><form data-answer class="entry"><input aria-label="Your answer" autocomplete="off" required><button class="btn game-primary">Check answer</button></form><div class="feedback" data-msg aria-live="polite"></div><div data-feedback></div>`,
    );
    const input = get<HTMLInputElement>(ctx.root, 'input'),
      msg = get(ctx.root, '[data-msg]'),
      bar = get(ctx.root, '.timerbar span'),
      timer = get(ctx.root, '[data-seconds]');
    input.focus({ preventScroll: true });
    let live = true;
    const start = performance.now();
    const remaining = () => Math.max(0, seconds - (performance.now() - start) / 1000);
    function tick() {
      if (!live) return;
      const left = remaining();
      timer.textContent = String(Math.ceil(left));
      bar.style.transform = `scaleX(${left / seconds})`;
      if (left > 0) ctx.after(100, tick);
      else {
        live = false;
        answer(0, 'Time expired', `<p>Possible answers: ${esc(examples)}.</p>`);
      }
    }
    ctx.after(100, tick);
    get(ctx.root, 'form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!live) return;
      if (!remaining()) {
        tick();
        return;
      }
      const found = matchAnswer(entries.filter(q.valid), input.value);
      const why = !found
        ? 'Answer not found in this category’s bundled list.'
        : !q.valid(found)
          ? 'That answer does not fit the category.'
          : found === blocked
            ? 'That answer is specifically banned.'
            : normalize(found.name).includes(q.letter)
              ? `The common name contains ${q.letter.toUpperCase()}.`
              : '';
      if (why) {
        msg.textContent = `${input.value.trim()} · ${why}`;
        input.select();
        return;
      }
      live = false;
      answer(
        Math.round(65 + (35 * remaining()) / seconds),
        found!.name,
        `<p><b>${esc(found!.name)}</b> fits both rules.</p>`,
      );
    });
  });
};
