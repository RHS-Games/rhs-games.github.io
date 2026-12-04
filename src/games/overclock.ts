import { randInt, shuffle } from '../daily.ts';
import { controls, screen, type Play } from '../game.ts';
import { clamp, esc, get, tone } from '../ui.ts';

const W = 480,
  H = 224;
const modes = ['Targets', 'Pattern', 'Timing', 'Comparison', 'Maze', 'Dodge'];
type Cell = { x: number; y: number };
function tag(x: number, y: number) {
  return `${x},${y}`;
}
export function mazeFor(rng: () => number) {
  const size = 7,
    matrix = new Set<string>(),
    visited = new Set<string>();
  const path = [{ x: 0, y: 0 }];
  matrix.add('0,0');
  visited.add('0,0');
  while (path.length) {
    const { x, y } = path.at(-1)!;
    const next = shuffle(
      [
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2],
      ],
      rng,
    ).find(
      ([dx, dy]) =>
        x + dx >= 0 && x + dx < size && y + dy >= 0 && y + dy < size && !visited.has(tag(x + dx, y + dy)),
    );
    if (!next) {
      path.pop();
      continue;
    }
    const [dx, dy] = next;
    matrix.add(tag(x + dx / 2, y + dy / 2));
    matrix.add(tag(x + dx, y + dy));
    visited.add(tag(x + dx, y + dy));
    path.push({ x: x + dx, y: y + dy });
  }
  return matrix;
}
export const play: Play = (ctx) => {
  screen(
    ctx,
    '',
    '',
    `<div class="game-hud"><span>Stage <b data-stage>1</b></span><span>Lives <b data-lives>3</b></span><span>Combo <b data-combo>0</b></span><span>Score <b data-score>0</b></span></div><div class="timerbar"><span></span></div><h2 data-title></h2><p data-goal></p><div data-task></div><div class="touch-controls"><button class="btn subtle" data-key="left" aria-label="Left">◀</button><button class="btn subtle" data-key="up" aria-label="Up">▲</button><button class="btn subtle" data-key="down" aria-label="Down">▼</button><button class="btn subtle" data-key="right" aria-label="Right">▶</button><button class="btn game-primary" data-key="act">Act</button><button class="btn subtle" data-pause>Pause</button></div>`,
    'arcade-screen',
  );
  const input = controls(ctx, {
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'act',
    Escape: 'pause',
    KeyP: 'pause',
  });
  const hud = ['stage', 'lives', 'combo', 'score', 'title', 'goal', 'task'].map((id) =>
    get(ctx.root, `[data-${id}]`),
  );
  const [stageEl, livesEl, comboEl, scoreEl, title, goal, task] = hud;
  const bar = get(ctx.root, '.timerbar span'),
    pause = get(ctx.root, '[data-pause]');
  let stage = 0,
    lives = 3,
    combo = 0,
    score = 0,
    paused = false,
    phase = 0,
    clock = 0,
    limit = 0,
    draw: (dt: number) => void = () => {},
    act = () => {};
  let nextDelay = 0;
  const directions: [string, number, number][] = [
    ['left', -1, 0],
    ['up', 0, -1],
    ['right', 1, 0],
    ['down', 0, 1],
  ];
  function complete(success: boolean) {
    if (phase !== 1) return;
    phase = 2;
    nextDelay = 0.65;
    tone(success);
    if (success) {
      combo++;
      score += 75 + combo * 15 + stage * 5;
    } else {
      lives--;
      combo = 0;
    }
    title.textContent = success ? 'Stage clear' : 'Miss';
    goal.textContent = lives ? 'Next stage incoming…' : 'Run complete.';
    livesEl.textContent = String(lives);
    comboEl.textContent = String(combo);
    scoreEl.textContent = String(score);
  }
  function toggle() {
    paused = !paused;
    pause.textContent = paused ? 'Resume' : 'Pause';
    task.classList.toggle('over-paused', paused);
    task.inert = paused;
    input.clear();
  }
  pause.addEventListener('click', toggle);
  ctx.on(document, 'visibilitychange', () => {
    if (document.hidden && !paused) toggle();
  });
  function canvasTask(label: string) {
    task.innerHTML = `<div class="canvas-frame" style="max-width:480px"><canvas width="${W}" height="${H}" tabindex="0" aria-label="${esc(label)}"></canvas></div>`;
    const canvas = get<HTMLCanvasElement>(task, 'canvas');
    canvas.focus({ preventScroll: true });
    return { canvas, c: canvas.getContext('2d')! };
  }
  function background(c: CanvasRenderingContext2D) {
    c.fillStyle = '#202033';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#303049';
    for (let i = 0; i < W; i += 24) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, H);
      c.stroke();
    }
    for (let i = 0; i < H; i += 28) {
      c.beginPath();
      c.moveTo(0, i);
      c.lineTo(W, i);
      c.stroke();
    }
  }
  function build() {
    const mode = stage % modes.length,
      tier = Math.floor(stage / modes.length),
      rng = ctx.round(stage + 1);
    stage++;
    stageEl.textContent = String(stage);
    title.textContent = modes[mode];
    clock = 0;
    phase = 1;
    limit = [7, 7, 6, 5, 16, 6][mode];
    limit = Math.max(limit * 0.6, limit - tier * 0.44);
    draw = () => {};
    act = () => {};
    input.clear();
    if (mode === 0) {
      goal.textContent = 'Hit the numbered targets in sequence as they appear.';
      const count = Math.min(11, 4 + tier),
        positions = Array.from({ length: count }, () => [randInt(rng, 12, 88), randInt(rng, 16, 84)]);
      task.innerHTML =
        '<div class="task-area precision-field"><button data-target aria-label="Hit target">1</button></div>';
      const target = get<HTMLButtonElement>(task, 'button');
      let hits = 0;
      function move() {
        target.style.left = `${positions[hits][0]}%`;
        target.style.top = `${positions[hits][1]}%`;
        target.textContent = String(hits + 1);
      }
      move();
      target.addEventListener('click', () => {
        if (paused || phase !== 1) return;
        if (++hits === count) complete(true);
        else move();
      });
    }
    if (mode === 1) {
      goal.textContent = 'Remember the flashed tiles, then tap them in order.';
      const path = shuffle([...Array(9).keys()], rng).slice(0, Math.min(6, 3 + tier)),
        pace = Math.max(0.34, 0.59 - tier * 0.04);
      limit = Math.max(limit, path.length * pace + 3);
      task.innerHTML = `<div class="task-area"><div class="memory-cells">${Array.from({ length: 9 }, (_, i) => `<button disabled>${i + 1}</button>`).join('')}</div></div>`;
      const tiles = [...task.querySelectorAll('button')];
      let step = 0;
      tiles.forEach((tile, i) =>
        tile.addEventListener('click', () => {
          if (paused || phase !== 1 || clock < path.length * pace) return;
          if (path[step] !== i) complete(false);
          else if (++step === path.length) complete(true);
          else tile.classList.add('lit');
        }),
      );
      draw = () => {
        if (clock < path.length * pace) {
          const pos = Math.floor(clock / pace);
          tiles.forEach((tile, i) =>
            tile.classList.toggle('lit', path[pos] === i && clock % pace < pace * 0.68),
          );
        } else if (tiles[0].disabled) {
          tiles.forEach((tile) => {
            tile.disabled = false;
            tile.classList.remove('lit');
          });
          goal.textContent = 'Now repeat the tiles in order.';
        }
      };
    }
    if (mode === 2) {
      goal.textContent = 'Tap the field or press Space when the marker is inside the target.';
      const { canvas, c } = canvasTask('Timing bar. Press Space when the marker is inside the target.');
      const center = randInt(rng, 120, 360),
        half = Math.max(18, 45 - tier * 3);
      const marker = () =>
        30 + 420 * (0.5 + 0.5 * Math.sin(clock * (2.8 + Math.min(4, tier * 0.25)) - Math.PI / 2));
      act = () => complete(Math.abs(marker() - center) <= half);
      canvas.addEventListener('pointerdown', () => {
        if (!paused && phase === 1) act();
      });
      draw = () => {
        background(c);
        c.fillStyle = '#44445a';
        c.fillRect(30, 99, 420, 22);
        c.fillStyle = '#8de6b6';
        c.fillRect(center - half, 89, 2 * half, 42);
        c.fillStyle = '#fff0bd';
        c.fillRect(marker() - 4, 77, 8, 66);
      };
    }
    if (mode === 3) {
      goal.textContent = 'Choose the cluster with more dots.';
      const smaller = randInt(rng, 7, 13) + Math.min(6, tier);
      const larger = smaller + randInt(rng, 1, Math.max(2, 5 - tier));
      const values = shuffle([smaller, larger], rng);
      const winner = values.indexOf(larger);
      task.innerHTML = `<div class="choices over-comparison">${values
        .map((count, i) => {
          const dots = shuffle(
            Array.from({ length: 28 }, (_, n) => n),
            rng,
          ).slice(0, count);
          return `<button class="btn subtle" data-choice="${i}" aria-label="Cluster ${i + 1}, ${count} dots"><svg viewBox="0 0 160 84" aria-hidden="true">${dots.map((n) => `<circle cx="${14 + (n % 7) * 22 + randInt(rng, -4, 4)}" cy="${12 + Math.floor(n / 7) * 20 + randInt(rng, -3, 3)}" r="${randInt(rng, 3, 6)}" fill="currentColor"/>`).join('')}</svg></button>`;
        })
        .join('')}</div>`;
      task.querySelectorAll('button').forEach((button, i) =>
        button.addEventListener('click', () => {
          if (!paused) complete(i === winner);
        }),
      );
    }
    if (mode === 4) {
      goal.textContent = 'Guide the square through the maze with the arrows.';
      const { c } = canvasTask('Maze. Use arrow keys or the direction buttons.');
      const maze = mazeFor(rng),
        p = { x: 0, y: 0 };
      let repeat = 0;
      function move([, dx, dy]: [string, number, number]) {
        const next = { x: p.x + dx, y: p.y + dy };
        if (!maze.has(tag(next.x, next.y))) return;
        Object.assign(p, next);
        if (p.x === 6 && p.y === 6) complete(true);
      }
      draw = (dt) => {
        repeat -= dt;
        for (const dir of directions) {
          if (input.take(dir[0]) || (repeat <= 0 && input.keys.has(dir[0]))) {
            move(dir);
            repeat = 0.14;
            break;
          }
        }
        background(c);
        const tile = 27,
          ox = (W - 7 * tile) / 2,
          oy = (H - 7 * tile) / 2;
        maze.forEach((cell) => {
          const [x, y] = cell.split(',').map(Number);
          c.fillStyle = '#403a56';
          c.fillRect(ox + x * tile, oy + y * tile, tile - 1, tile - 1);
        });
        c.fillStyle = '#7fe3b1';
        c.fillRect(ox + 6 * tile + 4, oy + 6 * tile + 4, tile - 9, tile - 9);
        c.fillStyle = '#ffbc89';
        c.fillRect(ox + p.x * tile + 5, oy + p.y * tile + 5, tile - 11, tile - 11);
      };
    }
    if (mode === 5) {
      goal.textContent = 'Move away from the incoming obstacles until time runs out.';
      const { canvas, c } = canvasTask('Dodge the moving obstacles. Use arrows or drag.');
      const p: Cell = { x: W / 2, y: H / 2 },
        radius = 11,
        count = Math.min(11, 4 + tier),
        target: { point?: Cell } = {};
      const hazards = Array.from({ length: count }, (_, i) => ({
        y: randInt(rng, 15, H - 15),
        delay: i * 0.52,
        from: i % 2 ? 1 : -1,
        speed: randInt(rng, 115, 173) + Math.min(110, tier * 11),
      }));
      let dragging = false;
      const point = (e: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        target.point = {
          x: ((e.clientX - rect.x) * W) / rect.width,
          y: ((e.clientY - rect.y) * H) / rect.height,
        };
      };
      canvas.addEventListener('pointerdown', (e) => {
        dragging = true;
        canvas.setPointerCapture(e.pointerId);
        point(e);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (dragging) point(e);
      });
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
        canvas.addEventListener(event, () => {
          dragging = false;
          delete target.point;
        });
      draw = (dt) => {
        for (const [key, dx, dy] of directions)
          if (input.keys.has(key)) {
            p.x += dx * 220 * dt;
            p.y += dy * 220 * dt;
          }
        if (target.point) {
          const dx = target.point.x - p.x,
            dy = target.point.y - p.y,
            d = Math.hypot(dx, dy);
          if (d) {
            const step = Math.min(d, 285 * dt);
            p.x += (step * dx) / d;
            p.y += (step * dy) / d;
          }
        }
        p.x = clamp(p.x, radius + 3, W - radius - 3);
        p.y = clamp(p.y, radius + 3, H - radius - 3);
        background(c);
        c.fillStyle = '#ffa99a';
        for (const h of hazards) {
          if (clock < h.delay) continue;
          const d = ((clock - h.delay) * h.speed) % (W + 64),
            x = h.from > 0 ? W + 32 - d : d - 32;
          c.fillRect(x - 12, h.y - 9, 24, 18);
          if (Math.abs(p.x - x) < radius + 10 && Math.abs(p.y - h.y) < radius + 8) complete(false);
        }
        c.fillStyle = '#a7ffd6';
        c.beginPath();
        c.arc(p.x, p.y, radius, 0, 2 * Math.PI);
        c.fill();
      };
    }
  }
  build();
  ctx.loop((dt) => {
    if (input.take('pause')) toggle();
    if (paused) return;
    if (phase === 2) {
      nextDelay -= dt;
      if (nextDelay > 0) return;
      if (!lives) {
        ctx.finish(score, undefined, `${score} points · Stage ${stage}`);
        return;
      }
      build();
      return;
    }
    clock += dt;
    bar.style.transform = `scaleX(${clamp(1 - clock / limit)})`;
    if (input.take('act')) act();
    if (phase === 1) draw(dt);
    if (phase === 1 && clock >= limit) complete((stage - 1) % modes.length === 5);
  });
};
