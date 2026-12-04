import { randInt, shuffle } from '../daily.ts';
import { roundGame, screen, type Play } from '../game.ts';
import { clamp, get } from '../ui.ts';

const tests = [
  'Reaction time',
  'Angle estimation',
  'Time estimation',
  'Short-term memory',
  'Distance estimation',
  'Precision clicking',
  'Pattern recognition',
];
export const play: Play = (ctx) => {
  roundGame(
    ctx,
    tests,
    100,
    (test, i, answer) => {
      const rng = ctx.round(i);
      const show = (body: string) =>
        screen(ctx, `Test ${i + 1} of 7`, test, body + '<div data-feedback></div>');
      const done = (n: number, value: string, details: string) =>
        answer(Math.round(clamp(n) * 100), value, `<p>${details}</p>`);
      if (i === 0) {
        show(
          '<p>Press the button as soon as it says GO. Clicking early ends the test.</p><div class="task-area"><button class="btn game-primary" data-go>Start reaction test</button></div>',
        );
        const button = get<HTMLButtonElement>(ctx.root, '[data-go]');
        let state = 0,
          started = 0,
          device = 'keyboard';
        button.addEventListener('pointerdown', (e) => {
          device = e.pointerType === 'touch' ? 'touch' : 'mouse / pen';
          if (state) {
            e.preventDefault();
            react();
          }
        });
        const react = () => {
          if (state === 0) {
            state = 1;
            button.textContent = 'Wait…';
            button.classList.remove('game-primary');
            button.classList.add('subtle');
            ctx.after(randInt(rng, 1300, 3200), () => {
              if (state !== 1) return;
              requestAnimationFrame((now) => {
                if (ctx.signal.aborted || state !== 1) return;
                started = now;
                state = 2;
                button.textContent = 'GO';
                button.classList.replace('subtle', 'game-primary');
              });
            });
          } else if (state === 1) {
            state = 3;
            button.disabled = true;
            done(0, 'Too early', 'You pressed before the signal.');
          } else if (state === 2) {
            state = 3;
            button.disabled = true;
            const ms = performance.now() - started;
            done(
              1 - (ms - 165) / 480,
              `${Math.round(ms)} ms · ${device}`,
              `Reaction: <b>${Math.round(ms)} ms</b> (${device}).`,
            );
          }
        };
        button.addEventListener('click', (e) => {
          if (e.detail === 0) device = 'keyboard';
          react();
        });
        return;
      }
      if (i === 1 || i === 4) {
        const angle = i === 1,
          target = angle ? randInt(rng, 19, 159) : randInt(rng, 19, 91);
        const x = Math.cos((target * Math.PI) / 180) * 76,
          y = Math.sin((target * Math.PI) / 180) * 76;
        show(
          `<p>${angle ? 'Estimate the angle between the two rays in degrees.' : 'Estimate the length of the highlighted line as a percentage of the reference.'}</p><div class="task-area" style="color:var(--brand)">${angle ? `<svg width="240" height="118" viewBox="0 0 240 118" aria-label="Angle diagram"><path d="M195 101H119L${119 + x} ${101 - y}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>` : `<svg width="240" height="112" viewBox="0 0 240 112" aria-label="Distance diagram"><path d="M20 38h200" stroke="currentColor" opacity=".5" stroke-width="4"/><path d="M20 75h${target * 2}" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><text x="20" y="24" fill="currentColor" font-size="12">100% reference</text></svg>`}</div><form data-answer class="entry"><label for="guess" class="muted">${angle ? 'Degrees' : 'Percent'}</label><input id="guess" type="number" min="0" max="${angle ? 180 : 100}" required><button class="btn game-primary">Lock estimate</button></form>`,
        );
        get(ctx.root, 'form').addEventListener('submit', (e) => {
          e.preventDefault();
          const n = Number(get<HTMLInputElement>(ctx.root, '#guess').value),
            unit = angle ? '°' : '%';
          done(
            1 - Math.abs(n - target) / (angle ? 65 : 46),
            `${n}${unit} vs ${target}${unit}`,
            `Target <b>${target}${unit}</b> · error ${Math.abs(n - target)}${unit}.`,
          );
        });
        return;
      }
      if (i === 2) {
        const seconds = randInt(rng, 4, 9);
        let start = 0;
        show(
          `<p>Start the timer, then stop it when you think <b>${seconds} seconds</b> have passed.</p><div class="task-area"><button class="btn game-primary" data-mark>Start timer</button></div>`,
        );
        const b = get<HTMLButtonElement>(ctx.root, '[data-mark]');
        b.addEventListener('click', () => {
          if (!start) {
            start = performance.now();
            b.textContent = 'Stop timer';
            return;
          }
          b.disabled = true;
          const elapsed = (performance.now() - start) / 1000;
          done(
            1 - Math.abs(elapsed - seconds) / (seconds * 0.6),
            `${elapsed.toFixed(2)} s`,
            `You stopped at <b>${elapsed.toFixed(2)} s</b> against ${seconds} s.`,
          );
        });
        return;
      }
      if (i === 3) {
        const path = shuffle([...Array(9).keys()], rng).slice(0, 5);
        show(
          '<p>Watch five tiles flash, then repeat their order.</p><div class="task-area"><div class="memory-cells" data-answer></div></div><button class="btn game-primary" data-memory>Show sequence</button><div class="feedback" data-info role="status"></div>',
        );
        const area = get(ctx.root, '.memory-cells');
        area.innerHTML = Array.from({ length: 9 }, (_, n) => `<button disabled>${n + 1}</button>`).join('');
        const tiles = [...area.querySelectorAll('button')];
        let correct = 0;
        get(ctx.root, '[data-memory]').addEventListener(
          'click',
          (e) => {
            (e.currentTarget as HTMLButtonElement).disabled = true;
            path.forEach((tile, n) => {
              ctx.after(n * 520, () => tiles[tile].classList.add('lit'));
              ctx.after(n * 520 + 370, () => tiles[tile].classList.remove('lit'));
            });
            ctx.after(path.length * 520, () => {
              tiles.forEach((b) => (b.disabled = false));
              get(ctx.root, '[data-info]').textContent = 'Repeat the flashes in order.';
            });
          },
          { once: true },
        );
        tiles.forEach((tile, j) =>
          tile.addEventListener('click', () => {
            if (path[correct] === j) correct++;
            else {
              done(
                correct / 5,
                `${correct}/5 tiles`,
                `Correct sequence: ${path.map((n) => n + 1).join(' → ')}.`,
              );
              return;
            }
            get(ctx.root, '[data-info]').textContent = `${correct} / 5 correct`;
            if (correct === 5) done(1, '5/5 tiles', 'You remembered the complete sequence.');
          }),
        );
        return;
      }
      if (i === 5) {
        show(
          '<p>Hit five targets as quickly as possible. Aim for their centers.</p><div class="task-area precision-field"><button data-hit aria-label="Start precision test">Start</button></div><div class="feedback" data-info role="status"></div>',
        );
        let hits = 0,
          start = 0,
          error = 0,
          device = 'keyboard',
          armed = false,
          finished = false;
        const button = get<HTMLButtonElement>(ctx.root, '[data-hit]');
        const place = () => {
          button.style.left = `${armed ? randInt(rng, 13, 87) : 50}%`;
          button.style.top = `${armed ? randInt(rng, 16, 84) : 50}%`;
        };
        place();
        function finish() {
          finished = true;
          button.disabled = true;
          const elapsed = (performance.now() - start) / 1000;
          const pace = clamp(1 - (elapsed - 1.9) / 9);
          done(
            (hits / 5) *
              (device === 'keyboard' ? pace : pace * 0.65 + clamp(1 - error / Math.max(1, hits)) * 0.35),
            `${hits}/5 · ${elapsed.toFixed(2)} s · ${device}`,
            `${hits} targets in ${elapsed.toFixed(2)} seconds using ${device}.`,
          );
        }
        button.addEventListener('click', (e) => {
          if (finished) return;
          if (!armed) {
            armed = true;
            start = performance.now();
            button.textContent = '1';
            button.setAttribute('aria-label', 'Hit target');
            place();
            ctx.after(11_000, () => {
              if (!finished) finish();
            });
            return;
          }
          const rect = button.getBoundingClientRect(),
            touch = (e as PointerEvent).pointerType === 'touch';
          device = e.detail === 0 ? 'keyboard' : touch ? 'touch' : 'mouse / pen';
          if (e.detail)
            error += clamp(
              Math.hypot(e.clientX - rect.x - rect.width / 2, e.clientY - rect.y - rect.height / 2) /
                (rect.width / 2),
            );
          hits++;
          if (hits === 5) finish();
          else {
            button.textContent = String(hits + 1);
            get(ctx.root, '[data-info]').textContent = `${hits} / 5 targets`;
            place();
          }
        });
        return;
      }
      const offset = randInt(rng, 1, 6),
        step = randInt(rng, 2, 9);
      const sequence = Array.from({ length: 5 }, (_, j) => offset + step * j + (j * (j - 1)) / 2);
      const actual = sequence.at(-1)!;
      const options = shuffle([actual, actual - 1, actual + 2, actual + 4], rng);
      show(
        `<p>Which number completes the pattern?</p><div class="task-area"><strong style="font-size:clamp(20px,6vw,42px)">${sequence.slice(0, -1).join(' · ')} · ?</strong></div><div class="choices" data-answer>${options.map((n) => `<button class="btn subtle" data-n="${n}">${n}</button>`).join('')}</div>`,
      );
      ctx.root
        .querySelectorAll<HTMLButtonElement>('[data-n]')
        .forEach((b) =>
          b.addEventListener('click', () =>
            done(
              Number(b.dataset.n) === actual ? 1 : 0,
              `${b.dataset.n} vs ${actual}`,
              `The answer is <b>${actual}</b>. Each step increases by one.`,
            ),
          ),
        );
    },
    1000,
  );
};
