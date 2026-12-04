import { randInt } from '../daily.ts';
import { roundGame, screen, type Play } from '../game.ts';
import { clamp, get } from '../ui.ts';

export function hsl(h: number, s: number, l: number) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map((n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  });
}
export const hex = (rgb: number[]) => '#' + rgb.map((n) => n.toString(16).padStart(2, '0')).join('');
function oklab(rgb: number[]) {
  const [r, g, b] = rgb.map((n) => {
    n /= 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
export function colorDistance(a: number[], b: number[]) {
  const aa = oklab(a),
    bb = oklab(b);
  return Math.hypot(...aa.map((v, i) => v - bb[i]));
}
export const play: Play = (ctx) => {
  const start = randInt(ctx.round(0), 0, 359);
  const targets = Array.from({ length: 5 }, (_, i) => {
    const rng = ctx.round(i + 1);
    return hsl(
      (start + 72 * i + randInt(rng, -24, 24) + 360) % 360,
      randInt(rng, 35, 94),
      randInt(rng, 27, 77),
    );
  });
  roundGame(ctx, targets, 200, (target, i, answer) => {
    const targetHex = hex(target);
    screen(
      ctx,
      `Color ${i + 1} of 5`,
      'Memorize the color',
      `<div class="swatches"><div class="swatch" data-target><span>Target color</span></div><div class="swatch" data-mix><span>Your mix</span></div></div><p data-memory-status aria-live="polite">Ready when you are.</p><button class="btn game-primary" data-reveal>Show color for 3 seconds</button><form data-answer hidden><div class="sliders">${['Hue', 'Saturation', 'Lightness'].map((label, i) => `<label>${label}<input type="range" min="0" max="${i ? 100 : 359}" value="${[180, 55, 50][i]}"><output>${[180, 55, 50][i]}</output></label>`).join('')}<label>Color picker<input type="color" value="#39c6c6"></label></div><button class="btn game-primary" type="submit">Lock in color</button></form><div data-feedback></div>`,
    );
    const targetBox = get(ctx.root, '[data-target]'),
      mix = get(ctx.root, '[data-mix]'),
      status = get(ctx.root, '[data-memory-status]');
    const form = get<HTMLFormElement>(ctx.root, 'form'),
      picker = get<HTMLInputElement>(form, '[type=color]');
    const ranges = [...form.querySelectorAll<HTMLInputElement>('[type=range]')];
    const outputs = [...form.querySelectorAll('output')];
    let chosen = hsl(180, 55, 50);
    picker.value = hex(chosen);
    mix.style.background = picker.value;
    get(ctx.root, '[data-reveal]').addEventListener(
      'click',
      (e) => {
        (e.currentTarget as HTMLElement).hidden = true;
        targetBox.style.background = targetHex;
        status.textContent = 'Study the target.';
        ctx.after(3000, () => {
          targetBox.style.background = '';
          status.textContent = 'Recreate the color from memory.';
          form.hidden = false;
          ranges[0].focus({ preventScroll: true });
        });
      },
      { once: true },
    );
    function paint() {
      picker.value = hex(chosen);
      mix.style.background = picker.value;
    }
    ranges.forEach((input) =>
      input.addEventListener('input', () => {
        const [h, s, l] = ranges.map((r, i) => {
          outputs[i].value = r.value + (i ? '%' : '°');
          return Number(r.value);
        });
        chosen = hsl(h, s, l);
        paint();
      }),
    );
    picker.addEventListener('input', () => {
      chosen = picker.value
        .slice(1)
        .match(/../g)!
        .map((n) => parseInt(n, 16));
      paint();
      const [r, g, b] = chosen.map((x) => x / 255),
        max = Math.max(r, g, b),
        min = Math.min(r, g, b),
        delta = max - min;
      const light = (max + min) / 2,
        sat = delta ? delta / (1 - Math.abs(2 * light - 1)) : 0;
      const hue = delta
        ? (max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4) * 60
        : 0;
      [(hue + 360) % 360, sat * 100, light * 100].forEach((n, i) => {
        ranges[i].value = String(Math.round(n));
        outputs[i].value = ranges[i].value + (i ? '%' : '°');
      });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      targetBox.style.background = targetHex;
      status.textContent = 'Target and mix revealed.';
      const distance = colorDistance(target, chosen);
      answer(
        Math.round(clamp(1 - distance / 0.38) * 200),
        `${hex(chosen).toUpperCase()} vs ${targetHex.toUpperCase()}`,
        `<p>Target <b>${targetHex.toUpperCase()}</b> · Your mix <b>${hex(chosen).toUpperCase()}</b></p><p>OKLab color distance ${distance.toFixed(3)}. A perfect match is 0.000.</p>`,
      );
    });
  });
};
