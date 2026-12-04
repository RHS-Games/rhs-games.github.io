import { cover } from './covers.ts';
import { gamePath, type GameMeta } from './registry.ts';
import { clamp, get, icon } from './ui.ts';

const wrap = (index: number, length: number) => ((index % length) + length) % length;

function playCopy(game: GameMeta, portable: boolean) {
  const href = (portable ? '#' : '') + gamePath(game.id) + (game.daily ? '?mode=daily' : '');
  return `<span class="spotlight-category"><i></i> ${game.daily ? 'Featured daily' : 'Featured arcade'}</span>
    <h1>${game.name}</h1>
    <p>${game.description}</p>
    <div class="spotlight-actions"><a class="btn spotlight-play" data-nav href="${href}">${icon('play', 17)} Play now</a><span>${game.categories[0]}</span></div>`;
}

export function spotlightMarkup(games: GameMeta[]) {
  return `<section class="spotlight" aria-label="Featured games">
    <div class="spotlight-stage">
      ${games
        .map(
          (
            game,
            index,
          ) => `<article class="spotlight-slide" style="--accent:${game.accent};--ink:${game.ink}">
        ${cover(game)}
        <button class="spotlight-select" data-feature-index="${index}" aria-label="Feature ${game.name}"></button>
      </article>`,
        )
        .join('')}
    </div>
    <div class="spotlight-controls">
      <div class="spotlight-dots" aria-label="Featured games">${games.map((game, index) => `<button data-feature-index="${index}" data-feature-dot aria-label="Show ${game.name}" aria-pressed="false"></button>`).join('')}</div>
      <div class="spotlight-arrows"><button class="btn icon-btn subtle" data-feature-step="-1" aria-label="Previous featured game">${icon('back', 15)}</button><button class="btn icon-btn subtle" data-feature-step="1" aria-label="Next featured game">${icon('arrow', 15)}</button></div>
    </div>
    <p class="sr-only" role="status"></p>
  </section>`;
}

export function mountSpotlight(
  panel: HTMLElement,
  games: GameMeta[],
  initial: number,
  portable: boolean,
  onSelect: (index: number) => void,
) {
  const stage = get(panel, '.spotlight-stage');
  const slides = [...stage.querySelectorAll<HTMLElement>('.spotlight-slide')];
  const selectors = slides.map((slide) => get<HTMLButtonElement>(slide, '.spotlight-select'));
  const dots = [...panel.querySelectorAll<HTMLButtonElement>('[data-feature-dot]')];
  const status = get(panel, '[role="status"]');
  const copy = document.createElement('div');
  copy.className = 'spotlight-copy';
  const length = games.length;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let position = initial;
  let shown = -1;
  let target = initial;
  let frame = 0;
  let wheel: { goal: number; velocity: number; inputAt: number; frameAt: number } | undefined;

  function paint(next: number) {
    position = next;
    const active = wrap(Math.round(position), length);
    slides.forEach((slide, index) => {
      const offset = wrap(index - position + length / 2, length) - length / 2;
      const depth = Math.abs(offset);
      const far = clamp(depth - 1);
      const edge = Math.max(depth - 2, 0);
      slide.style.setProperty('--slide-side', String(Math.sign(offset)));
      slide.style.setProperty('--slide-near', String(clamp(depth)));
      slide.style.setProperty('--slide-far', String(far));
      slide.style.setProperty('--slide-edge', String(edge));
      slide.style.setProperty('--slide-opacity', String(clamp(1 - far * 0.2 - edge * 2)));
      slide.style.setProperty('--slide-copy-opacity', String(clamp(1 - depth * 1.1)));
      slide.style.zIndex = String(Math.round(60 - depth * 20));
    });

    if (active === shown) return;
    if (shown >= 0) {
      slides[shown].classList.remove('spotlight-main');
      selectors[shown].hidden = false;
      dots[shown].setAttribute('aria-pressed', 'false');
    }
    shown = active;
    slides[shown].classList.add('spotlight-main');
    selectors[shown].hidden = true;
    dots[shown].setAttribute('aria-pressed', 'true');
    copy.innerHTML = playCopy(games[shown], portable);
    slides[shown].append(copy);
  }

  function snap(next: number) {
    cancelAnimationFrame(frame);
    wheel = undefined;
    target = next;
    const selected = wrap(next, length);
    onSelect(selected);
    status.textContent = `Featured game: ${games[selected].name}`;
    if (reducedMotion.matches || Math.abs(next - position) < 0.01) {
      paint(selected);
      target = selected;
      return;
    }
    const from = position;
    const start = performance.now();
    const duration = Math.min(370, 170 + Math.abs(next - from) * 110);
    function tick(now: number) {
      const fraction = clamp((now - start) / duration);
      const eased = 1 - (1 - fraction) ** 3;
      paint(fraction === 1 ? selected : from + (next - from) * eased);
      if (fraction < 1) frame = requestAnimationFrame(tick);
      else target = selected;
    }
    frame = requestAnimationFrame(tick);
  }

  const events = new AbortController();
  const options = { signal: events.signal };
  let drag: { id: number; x: number; y: number; from: number; step: number; moving: boolean } | undefined;
  let suppressClick = false;

  function animateWheel(now: number) {
    if (!wheel) return;
    const elapsed = clamp(now - wheel.frameAt, 0, 32);
    const idle = now - wheel.inputAt;
    wheel.frameAt = now;
    if (reducedMotion.matches) {
      const next = Math.round(wheel.goal);
      if (idle > 65) snap(next);
      else {
        paint(next);
        frame = requestAnimationFrame(animateWheel);
      }
      return;
    }
    if (idle > 65) {
      const decay = Math.exp(-elapsed / 58);
      wheel.goal += wheel.velocity * 58 * (1 - decay);
      wheel.velocity *= decay;
      if (Math.abs(wheel.velocity) < 0.001 || idle > 230) {
        snap(Math.round(wheel.goal));
        return;
      }
    }
    paint(position + (wheel.goal - position) * (1 - Math.exp(-elapsed / 30)));
    frame = requestAnimationFrame(animateWheel);
  }

  stage.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || drag?.moving) return;
      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? stage.clientWidth
            : 1;
      const distance = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!distance) return;
      event.preventDefault();
      const now = performance.now();
      const advance = clamp((distance * unit) / clamp(stage.clientWidth * 0.26, 96, 155), -3, 3);
      if (!wheel) {
        cancelAnimationFrame(frame);
        wheel = { goal: position, velocity: 0, inputAt: now - 44, frameAt: now };
        frame = requestAnimationFrame(animateWheel);
      }
      const speed = advance / clamp(now - wheel.inputAt, 18, 70);
      const previous = Math.sign(speed) === Math.sign(wheel.velocity) ? wheel.velocity : 0;
      wheel.velocity = clamp(previous * 0.35 + speed * 0.65, -0.016, 0.016);
      wheel.goal += advance;
      wheel.inputAt = now;
    },
    { ...options, passive: false },
  );

  stage.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        from: position,
        step: Math.max(70, stage.clientWidth * 0.31),
        moving: false,
      };
    },
    options,
  );

  stage.addEventListener(
    'pointermove',
    (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moving) {
        if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
          drag = undefined;
          return;
        }
        if (Math.abs(dx) <= 8) return;
        cancelAnimationFrame(frame);
        wheel = undefined;
        drag.from = position;
        drag.moving = true;
        suppressClick = true;
        stage.setPointerCapture(event.pointerId);
        stage.classList.add('is-dragging');
      }
      paint(drag.from - dx / drag.step);
    },
    options,
  );

  function endDrag(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    const gesture = drag;
    drag = undefined;
    if (!gesture.moving) return;
    stage.classList.remove('is-dragging');
    const next =
      event.type === 'pointerup'
        ? Math.round(gesture.from - (event.clientX - gesture.x) / gesture.step)
        : Math.round(gesture.from);
    snap(next);
  }

  for (const event of ['pointerup', 'pointercancel'] as const) {
    stage.addEventListener(event, endDrag, options);
  }

  stage.addEventListener(
    'lostpointercapture',
    (event) => {
      if (event.target === stage) endDrag(event);
    },
    options,
  );

  stage.addEventListener(
    'pointerleave',
    () => {
      if (drag && !drag.moving) drag = undefined;
    },
    options,
  );

  stage.addEventListener('dragstart', (event) => event.preventDefault(), options);
  stage.addEventListener(
    'click',
    (event) => {
      if (suppressClick && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
      }
      suppressClick = false;
    },
    { ...options, capture: true },
  );

  panel.addEventListener(
    'click',
    (event) => {
      const control = (event.target as Element).closest<HTMLButtonElement>(
        '[data-feature-step], [data-feature-index]',
      );
      if (!control) return;
      if (control.dataset.featureStep) {
        snap(target + Number(control.dataset.featureStep));
        return;
      }
      const index = Number(control.dataset.featureIndex);
      const offset = wrap(index - position + length / 2, length) - length / 2;
      snap(Math.round(position + offset));
      if (control.matches('.spotlight-select')) dots[index].focus({ preventScroll: true });
    },
    options,
  );

  paint(initial);
  return () => {
    cancelAnimationFrame(frame);
    events.abort();
  };
}
