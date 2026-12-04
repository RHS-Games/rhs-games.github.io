import { displayDay, randInt, rotation, shuffle } from '../daily.ts';
import { screen, type Play } from '../game.ts';
import { events, type EventFact } from '../data/events.ts';
import { esc, get } from '../ui.ts';

export function pairScore(items: EventFact[]) {
  let good = 0,
    total = 0;
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++) {
      if (items[i].date === items[j].date) continue;
      total++;
      if (items[i].date < items[j].date) good++;
    }
  return { good, total, score: total ? Math.round((1000 * good) / total) : 1000 };
}
export const play: Play = (ctx) => {
  const rng = ctx.round(0),
    count = randInt(rng, 5, 8);
  const items = shuffle(rotation(events, ctx.seed, 8).slice(0, count), rng);
  let dragging = -1;
  screen(
    ctx,
    `${count} events · Timeline`,
    'Earliest to latest',
    '<p>Drag events into order or use the move buttons.</p><ol class="timeline" aria-label="Your timeline"></ol><button class="btn game-primary" data-submit>Check timeline</button><div aria-live="polite" class="feedback" data-msg></div>',
  );
  const list = get(ctx.root, '.timeline');
  function move(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || to >= items.length) return;
    items.splice(to, 0, items.splice(from, 1)[0]);
    draw();
    get(ctx.root, '[data-msg]').textContent = `Moved to position ${to + 1}.`;
  }
  function draw() {
    list.innerHTML = items
      .map(
        (item, i) =>
          `<li draggable="true" data-i="${i}"><span class="muted">${i + 1}</span><span>${esc(item.name)}</span><span class="timeline-arrows"><button class="btn subtle" aria-label="Move ${esc(item.name)} earlier" data-step="-1" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn subtle" aria-label="Move ${esc(item.name)} later" data-step="1" ${i === items.length - 1 ? 'disabled' : ''}>↓</button></span></li>`,
      )
      .join('');
  }
  list.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLElement>('[data-step]');
    if (!btn) return;
    const to = Number(btn.closest<HTMLElement>('li')!.dataset.i) + Number(btn.dataset.step);
    move(Number(btn.closest<HTMLElement>('li')!.dataset.i), to);
    (
      list.children[to].querySelector<HTMLElement>(`[data-step="${btn.dataset.step}"]:not(:disabled)`) ||
      list.children[to].querySelector<HTMLElement>('button:not(:disabled)')
    )?.focus();
  });
  list.addEventListener('dragstart', (e) => {
    dragging = Number((e.target as HTMLElement).closest<HTMLElement>('li')?.dataset.i);
    e.dataTransfer?.setData('text/plain', String(dragging));
  });
  list.addEventListener('dragover', (e) => {
    e.preventDefault();
    list.querySelector('.drag-target')?.classList.remove('drag-target');
    (e.target as Element).closest('li')?.classList.add('drag-target');
  });
  list.addEventListener('dragend', () => list.querySelector('.drag-target')?.classList.remove('drag-target'));
  list.addEventListener('drop', (e) => {
    e.preventDefault();
    list.querySelector('.drag-target')?.classList.remove('drag-target');
    const to = Number((e.target as Element).closest<HTMLElement>('li')?.dataset.i);
    if (Number.isInteger(dragging) && Number.isInteger(to)) move(dragging, to);
  });
  get(ctx.root, '[data-submit]').addEventListener('click', () => {
    const { good, total, score } = pairScore(items);
    const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date));
    screen(
      ctx,
      'Timeline revealed',
      `${good} of ${total} pairs correct`,
      `<ol class="timeline">${sorted.map((item, i) => `<li><span class="muted">${i + 1}</span><span>${esc(item.name)}</span><a class="text-link" href="${esc(item.source)}" target="_blank" rel="noopener noreferrer">${displayDay(item.date)}</a></li>`).join('')}</ol><button class="btn game-primary" data-final>See score</button>`,
    );
    const button = get(ctx.root, '[data-final]');
    button.addEventListener('click', () =>
      ctx.finish(
        score,
        1000,
        `${score} / 1,000 points`,
        sorted.map((item) => ({ label: item.name, value: displayDay(item.date), score: 0 })),
      ),
    );
    button.focus();
  });
  draw();
};
