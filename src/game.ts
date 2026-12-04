import { seeded } from './daily.ts';
import type { GameMeta } from './registry.ts';
import type { Mode, Result } from './store.ts';
import { get, esc, fmt, tone } from './ui.ts';

export interface GameContext {
  root: HTMLElement;
  game: GameMeta;
  seed: string;
  day: string;
  mode: Mode;
  signal: AbortSignal;
  round: (n: number) => () => number;
  finish: (score: number, max: number | undefined, summary: string, parts?: Result['parts']) => void;
  on: (target: EventTarget, event: string, callback: EventListener) => void;
  after: (ms: number, callback: () => void) => number;
  loop: (callback: (delta: number, now: number) => void) => void;
}
export type Play = (context: GameContext) => void;
export function context(
  root: HTMLElement,
  game: GameMeta,
  seed: string,
  day: string,
  mode: Mode,
  signal: AbortSignal,
  finish: GameContext['finish'],
): GameContext {
  return {
    root,
    game,
    seed,
    day,
    mode,
    signal,
    finish,
    round: (n) => seeded(`${seed}/round/${n}`),
    on: (target, event, callback) => target.addEventListener(event, callback, { signal }),
    after(ms, callback) {
      const cancel = () => clearTimeout(timer);
      const timer = window.setTimeout(() => {
        signal.removeEventListener('abort', cancel);
        if (!signal.aborted) callback();
      }, ms);
      signal.addEventListener('abort', cancel, { once: true });
      return timer;
    },
    loop(callback) {
      let frame = 0,
        prev = performance.now();
      const tick = (now: number) => {
        if (signal.aborted) return;
        callback(Math.min(0.045, Math.max(0, (now - prev) / 1000)), now);
        prev = now;
        if (!signal.aborted) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true });
    },
  };
}
export function screen(ctx: GameContext, label: string, title: string, body: string, className = '') {
  ctx.root.innerHTML = `<div class="game-screen ${className}"><div class="eyebrow">${esc(label)}</div><h2>${esc(title)}</h2>${body}</div>`;
}
export function nextButton(ctx: GameContext, next: () => void, label = 'Next round') {
  get(ctx.root, '[data-next]').addEventListener('click', next, { once: true });
  get(ctx.root, '[data-next]').textContent = label;
  get(ctx.root, '[data-next]').focus();
}
export interface RoundPart {
  label: string;
  value: string;
  score: number;
}
export function roundGame<T>(
  ctx: GameContext,
  items: T[],
  maxPerRound: number,
  draw: (item: T, index: number, answer: (score: number, value: string, html: string) => void) => void,
  finalMax = items.length * maxPerRound,
) {
  let index = 0,
    total = 0,
    locked = false;
  const parts: RoundPart[] = [];
  function render() {
    locked = false;
    draw(items[index], index, (score, value, html) => {
      if (locked || ctx.signal.aborted) return;
      locked = true;
      total += score;
      parts.push({ label: `Round ${index + 1}`, value, score });
      tone(score >= maxPerRound * 0.55);
      const target = get(ctx.root, '[data-feedback]');
      target.innerHTML = `<div class="result-panel"><div class="result-top"><b>+${fmt(score)} points</b><span>${fmt(total)} total</span></div>${html}</div><button class="btn primary" data-next></button>`;
      ctx.root
        .querySelectorAll<HTMLInputElement | HTMLButtonElement>('[data-answer] input,[data-answer] button')
        .forEach((el) => (el.disabled = true));
      nextButton(
        ctx,
        () => {
          index++;
          if (index === items.length) {
            const scaled = Math.round((total * finalMax) / (items.length * maxPerRound));
            ctx.finish(scaled, finalMax, `${fmt(scaled)} / ${fmt(finalMax)} points`, parts);
          } else render();
        },
        index === items.length - 1 ? 'See results' : 'Next round',
      );
    });
  }
  render();
}
export function controls(ctx: GameContext, allowed: Record<string, string>) {
  const keys = new Set<string>(),
    pressed = new Set<string>();
  const buttons = new Map<number, { action: string; button: HTMLElement }>();
  const down = (action: string) => {
    if (!keys.has(action)) pressed.add(action);
    keys.add(action);
  };
  const release = (action: string) => {
    if (![...buttons.values()].some((item) => item.action === action)) keys.delete(action);
  };
  ctx.on(window, 'keydown', (e) => {
    const ev = e as KeyboardEvent,
      action = allowed[ev.code];
    const target = ev.target;
    if (
      !action ||
      ev.ctrlKey ||
      ev.metaKey ||
      (target instanceof HTMLElement && /INPUT|SELECT|TEXTAREA/.test(target.tagName)) ||
      (target instanceof HTMLElement &&
        target.tagName === 'BUTTON' &&
        ev.code === 'Space' &&
        !target.dataset.key)
    )
      return;
    ev.preventDefault();
    if (!ev.repeat) down(action);
  });
  ctx.on(window, 'keyup', (e) => {
    const action = allowed[(e as KeyboardEvent).code];
    if (action) release(action);
  });
  ctx.on(window, 'blur', () => {
    keys.clear();
    pressed.clear();
    for (const item of buttons.values()) item.button.classList.remove('held');
    buttons.clear();
  });
  for (const button of ctx.root.querySelectorAll<HTMLElement>('[data-key]')) {
    const action = button.dataset.key!;
    ctx.on(button, 'pointerdown', (e) => {
      const ev = e as PointerEvent;
      ev.preventDefault();
      button.setPointerCapture(ev.pointerId);
      buttons.set(ev.pointerId, { action, button });
      button.classList.add('held');
      down(action);
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
      ctx.on(button, event, (e) => {
        buttons.delete((e as PointerEvent).pointerId);
        release(action);
        button.classList.remove('held');
      });
  }
  return { keys, take: (action: string) => pressed.delete(action), clear: () => pressed.clear() };
}
