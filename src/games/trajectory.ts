import world from '../data/trends.json' with { type: 'json' };
import extra from '../data/science-sports-trends.json' with { type: 'json' };
import technologyFilm from '../data/technology-film-trends.json' with { type: 'json' };
import gaming from '../data/gaming-trends.json' with { type: 'json' };
import { randInt, rotation } from '../daily.ts';
import { screen, type Play } from '../game.ts';
import { clamp, esc, fmt, get } from '../ui.ts';

type Series = {
  name: string;
  credit: string;
  source: string;
  unit: string;
  points: number[][];
  period?: string;
};
export const series: Series[] = [...world, ...gaming, ...extra, ...technologyFilm];
const W = 760,
  H = 330,
  L = 75,
  R = 18,
  T = 25,
  B = 53;
function graphDate(value: number, period?: string) {
  if (period !== 'month') return String(value);
  const m = new Date(Date.UTC(Math.floor(value / 12), value % 12, 1));
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(m);
}
export const play: Play = (ctx) => {
  const rng = ctx.round(0),
    [seriesData] = rotation(series, ctx.seed, 1);
  const count = randInt(rng, 11, 16),
    hidden = randInt(rng, 4, 6);
  const slices = seriesData.points.flatMap((_, i) => {
    const points = seriesData.points.slice(i, i + count);
    return points.length === count && points.every((p, j) => j === 0 || p[0] === points[j - 1][0] + 1)
      ? [points]
      : [];
  });
  const points = slices[randInt(rng, 0, slices.length - 1)],
    shown = count - hidden;
  const actual = points.map((p) => p[1]),
    min = Math.min(...actual),
    max = Math.max(...actual),
    span = Math.max(max - min, Math.abs(max) * 0.025, 0.00001);
  const low = min >= 0 ? Math.max(0, min - span * 0.25) : min - span * 0.25,
    high = max + span * 0.25;
  const predictions = Array(hidden).fill(actual[shown - 1]) as number[];
  const label = (n: number) => graphDate(points[n][0], seriesData.period);
  const range = (high - low) / 1000;
  let reveal = false,
    touched = false;
  screen(
    ctx,
    'Historical forecasting',
    seriesData.name,
    `<p>${esc(seriesData.unit)} · ${label(0)}–${label(count - 1)}. Draw on the shaded side or use the sliders.</p><div class="canvas-frame"><canvas width="${W}" height="${H}" aria-label="Historical series. Use the sliders to forecast each hidden point."></canvas></div><div class="graph-controls" data-answer>${predictions.map((v, i) => `<label>${label(shown + i)}<input type="range" min="0" max="1000" value="${Math.round((v - low) / range)}"><output>${fmt(v)}</output></label>`).join('')}</div><div class="button-row"><button class="btn game-primary" data-submit>Reveal actual line</button></div><div data-result></div><p><a class="text-link" href="${esc(seriesData.source)}" target="_blank" rel="noopener noreferrer">${esc(seriesData.credit)}</a></p>`,
  );
  const canvas = get<HTMLCanvasElement>(ctx.root, 'canvas'),
    c = canvas.getContext('2d')!;
  const sliders = [...ctx.root.querySelectorAll<HTMLInputElement>('[type=range]')];
  const outputs = [...ctx.root.querySelectorAll('output')];
  const x = (i: number) => L + ((W - L - R) * i) / (count - 1);
  const y = (v: number) => H - B - ((H - T - B) * (v - low)) / (high - low);
  function line(data: number[], offset: number, color: string, dash: number[] = []) {
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.setLineDash(dash);
    c.beginPath();
    data.forEach((v, i) => (i ? c.lineTo(x(i + offset), y(v)) : c.moveTo(x(i + offset), y(v))));
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = color;
    data.forEach((v, i) => {
      c.beginPath();
      c.arc(x(i + offset), y(v), 3, 0, Math.PI * 2);
      c.fill();
    });
  }
  function draw() {
    c.fillStyle = '#191b29';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#26313a';
    c.fillRect(x(shown - 1), T, W - R - x(shown - 1), H - B - T);
    c.font = '14px system-ui';
    c.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const v = low + ((high - low) * i) / 4,
        py = y(v);
      c.strokeStyle = '#394152';
      c.beginPath();
      c.moveTo(L, py);
      c.lineTo(W - R, py);
      c.stroke();
      c.fillStyle = '#d1cddd';
      c.fillText(
        new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 }).format(v),
        L - 8,
        py + 5,
      );
    }
    c.textAlign = 'center';
    c.fillStyle = '#d1cddd';
    for (let i = 0; i < count; i++)
      if (i === 0 || i === count - 1 || i === shown - 1 || i % 3 === 0) c.fillText(label(i), x(i), H - 22);
    line(actual.slice(0, shown), 0, '#e0e1ee');
    line([actual[shown - 1], ...predictions], shown - 1, '#c8a9ff', [5, 4]);
    if (reveal) line(actual.slice(shown - 1), shown - 1, '#72f0c4');
  }
  function set(i: number, value: number) {
    predictions[i] = clamp(value, low, high);
    sliders[i].value = String(Math.round((predictions[i] - low) / range));
    outputs[i].value = fmt(predictions[i]);
  }
  sliders.forEach((slider, i) =>
    slider.addEventListener('input', () => {
      touched = true;
      set(i, low + Number(slider.value) * range);
      draw();
    }),
  );
  let pointer = -1,
    previous: { i: number; v: number } | undefined;
  function plot(e: PointerEvent) {
    if (reveal) return;
    const rect = canvas.getBoundingClientRect(),
      px = ((e.clientX - rect.x) * W) / rect.width,
      py = ((e.clientY - rect.y) * H) / rect.height;
    if (px < x(shown - 1)) return;
    const i = clamp(Math.round(((px - L) / (W - L - R)) * (count - 1)) - shown, 0, hidden - 1),
      v = clamp(low + ((H - B - py) / (H - B - T)) * (high - low), low, high);
    if (previous && previous.i !== i) {
      const start = previous;
      for (let j = Math.min(i, start.i); j <= Math.max(i, start.i); j++)
        set(j, start.v + ((v - start.v) * (j - start.i)) / (i - start.i));
    }
    set(i, v);
    previous = { i, v };
    touched = true;
    draw();
  }
  ctx.on(canvas, 'pointerdown', (e) => {
    const ev = e as PointerEvent;
    if (reveal) return;
    ev.preventDefault();
    pointer = ev.pointerId;
    canvas.setPointerCapture(pointer);
    previous = undefined;
    plot(ev);
  });
  ctx.on(canvas, 'pointermove', (e) => {
    const ev = e as PointerEvent;
    if (ev.pointerId === pointer) plot(ev);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    ctx.on(canvas, event, () => {
      pointer = -1;
      previous = undefined;
    });
  const submit = get<HTMLButtonElement>(ctx.root, '[data-submit]');
  submit.addEventListener('click', () => {
    if (reveal) return;
    reveal = true;
    sliders.forEach((slider) => (slider.disabled = true));
    draw();
    const rmse = Math.sqrt(predictions.reduce((sum, v, i) => sum + (v - actual[shown + i]) ** 2, 0) / hidden);
    const score = Math.round(clamp(1 - rmse / (high - low)) * 1000);
    const result = get(ctx.root, '[data-result]');
    result.innerHTML = `<div class="result-panel"><b>${score} / 1,000 points</b><p>Green is the actual line. Purple is ${touched ? 'your prediction' : 'the starting estimate'}. Average error (RMSE): ${fmt(rmse)} ${esc(seriesData.unit)}.</p></div><button class="btn game-primary">See results</button>`;
    submit.disabled = true;
    const final = get(result, 'button');
    final.addEventListener('click', () =>
      ctx.finish(
        score,
        1000,
        `${score} / 1,000 points`,
        predictions.map((v, i) => ({
          label: label(shown + i),
          value: `${fmt(v)} vs ${fmt(actual[shown + i])}`,
          score: 0,
        })),
      ),
    );
    final.focus();
  });
  draw();
};
