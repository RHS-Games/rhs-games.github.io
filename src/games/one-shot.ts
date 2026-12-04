import { randInt } from '../daily.ts';
import { controls, screen, type Play } from '../game.ts';
import { clamp, get, time, tone } from '../ui.ts';

type Rect = { x: number; y: number; w: number; h: number };
interface Hazard extends Rect {
  amp?: number;
  phase?: number;
}
const W = 800,
  H = 390,
  SPEED = 270,
  JUMP = 565,
  GRAVITY = 1550,
  PLAYER_W = 20,
  PLAYER_H = 27;
const roomShapes = [
  { gap: 73, width: 176, dy: -25, spikes: false },
  { gap: 98, width: 172, dy: 17, spikes: false },
  { gap: 65, width: 201, dy: -19, spikes: true },
  { gap: 103, width: 166, dy: 24, spikes: false },
  { gap: 74, width: 186, dy: 8, spikes: true },
  { gap: 87, width: 185, dy: -12, spikes: false },
  { gap: 68, width: 205, dy: 15, spikes: true },
  { gap: 105, width: 172, dy: -8, spikes: false },
];
export function levelFor(rng: () => number) {
  const ground: Rect[] = [{ x: 0, y: 304, w: 200, h: 96 }],
    hazards: Hazard[] = [];
  for (let i = 0; i < 12; i++) {
    const prev = ground.at(-1)!,
      shape = roomShapes[randInt(rng, 0, roomShapes.length - 1)];
    const y = clamp(prev.y + shape.dy, 209, 320),
      next = { x: prev.x + prev.w + shape.gap, y, w: shape.width, h: 400 - y };
    ground.push(next);
    if (shape.spikes && i > 0) hazards.push({ x: next.x + 81, y: y - 16, w: 31, h: 16 });
    if (i > 1 && i % 4 === 2 && !shape.spikes)
      hazards.push({ x: next.x + 80, y: y - 26, w: 21, h: 21, amp: 23, phase: rng() * Math.PI * 2 });
  }
  const end = ground.at(-1)!,
    finish = { x: end.x + end.w - 29, y: end.y - 65, w: 22, h: 65 };
  return { ground, hazards, finish };
}
export function jumpReach(height: number) {
  return (SPEED * (JUMP + Math.sqrt(JUMP * JUMP - 2 * GRAVITY * height))) / GRAVITY;
}
const intersects = (a: Rect, b: Rect) =>
  a.x + 2 < b.x + b.w && a.x + a.w - 2 > b.x && a.y + 2 < b.y + b.h && a.y + a.h - 2 > b.y;
export const play: Play = (ctx) => {
  const { ground, hazards, finish } = levelFor(ctx.round(0));
  screen(
    ctx,
    '',
    '',
    `<div class="game-hud"><span>Progress <b data-progress>0%</b></span><span>Time <b data-timer>0:00.00</b></span><span>${ctx.mode === 'daily' ? 'Official attempt' : 'Practice'}</span></div><div class="canvas-frame"><canvas width="${W}" height="${H}" tabindex="0" aria-label="One Shot platformer. Move with arrows or A and D. Jump with Space."></canvas><div class="canvas-overlay"><p>Reach the exit. Keep moving.</p><button class="btn game-primary" data-run>Begin run</button></div></div><div class="touch-controls"><button class="btn subtle" data-key="left" aria-label="Move left">◀</button><button class="btn subtle" data-key="right" aria-label="Move right">▶</button><button class="btn game-primary" data-key="jump">Jump</button><button class="btn subtle" data-pause disabled>Pause</button></div>`,
    'arcade-screen',
  );
  const canvas = get<HTMLCanvasElement>(ctx.root, 'canvas'),
    c = canvas.getContext('2d')!;
  const inputs = controls(ctx, {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'jump',
    ArrowUp: 'jump',
    KeyW: 'jump',
    Escape: 'pause',
    KeyP: 'pause',
  });
  const player: Rect = { x: 35, y: ground[0].y - PLAYER_H, w: PLAYER_W, h: PLAYER_H };
  const overlay = get(ctx.root, '.canvas-overlay'),
    start = get(ctx.root, '[data-run]'),
    pause = get<HTMLButtonElement>(ctx.root, '[data-pause]');
  const progressEl = get(ctx.root, '[data-progress]'),
    timer = get(ctx.root, '[data-timer]');
  let vx = 0,
    vy = 0,
    camera = 0,
    lastGround = 0,
    jumpBuffer = 0,
    elapsed = 0,
    farthest = 0,
    paused = true,
    started = false,
    grounded = true,
    dust = 0,
    progress = 0;
  function complete(won: boolean) {
    const msg = won ? `Cleared in ${time(elapsed)}` : `${progress}% reached · ${time(elapsed)}`;
    const score = won ? 1000 + Math.round(10000000 / Math.max(1, elapsed)) : progress * 10;
    ctx.finish(score, undefined, msg, [
      { label: 'Progress', value: won ? '100%' : `${progress}%`, score: 0 },
      { label: 'Time', value: time(elapsed), score: 0 },
    ]);
  }
  function toggle() {
    started = true;
    paused = !paused;
    overlay.hidden = !paused;
    pause.disabled = paused;
    inputs.clear();
    if (paused) {
      get(overlay, 'p').textContent = 'Run paused';
      start.textContent = 'Resume run';
      start.focus({ preventScroll: true });
    } else canvas.focus({ preventScroll: true });
  }
  pause.addEventListener('click', toggle);
  start.addEventListener('click', toggle);
  ctx.on(document, 'visibilitychange', () => {
    if (document.hidden && started && !paused) toggle();
  });
  function step(dt: number) {
    elapsed += dt * 1000;
    const dir = Number(inputs.keys.has('right')) - Number(inputs.keys.has('left'));
    vx += (dir * SPEED - vx) * Math.min(1, dt * (grounded ? 16 : 9));
    if (inputs.take('jump')) jumpBuffer = 0.12;
    jumpBuffer -= dt;
    lastGround -= dt;
    if (jumpBuffer > 0 && lastGround > 0) {
      vy = -JUMP;
      jumpBuffer = 0;
      lastGround = 0;
      grounded = false;
      dust = 0.19;
      tone();
    }
    if (!inputs.keys.has('jump') && vy < -245) vy = Math.max(vy, -245);
    vy += GRAVITY * dt;
    const prevBottom = player.y + player.h,
      prevX = player.x;
    player.x = Math.max(0, player.x + vx * dt);
    if (player.x !== prevX && !grounded)
      for (const block of ground) {
        if (player.y + player.h <= block.y + 3 || player.y >= block.y + block.h) continue;
        if (vx > 0 && prevX + player.w <= block.x && player.x + player.w > block.x) {
          player.x = block.x - player.w;
          vx = 0;
        }
        if (vx < 0 && prevX >= block.x + block.w && player.x < block.x + block.w) {
          player.x = block.x + block.w;
          vx = 0;
        }
      }
    player.y += vy * dt;
    grounded = false;
    for (const block of ground)
      if (
        vy >= 0 &&
        prevBottom <= block.y + 1 &&
        player.y + player.h >= block.y &&
        player.x + player.w - 2 > block.x &&
        player.x + 2 < block.x + block.w
      ) {
        if (vy > 180) dust = 0.15;
        player.y = block.y - player.h;
        vy = 0;
        grounded = true;
        lastGround = 0.11;
        break;
      }
    farthest = Math.max(farthest, player.x - 35);
    progress = Math.min(99, Math.floor((100 * farthest) / (finish.x - 35)));
    if (intersects(player, finish)) {
      complete(true);
      return;
    }
    if (
      hazards.some((h) =>
        intersects(player, { ...h, y: h.y - (h.amp ? Math.sin(elapsed / 420 + (h.phase ?? 0)) * h.amp : 0) }),
      ) ||
      player.y > H + 35
    )
      complete(false);
  }
  ctx.loop((dt) => {
    if (inputs.take('pause') && started) toggle();
    if (!paused) {
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
      for (let i = 0; i < steps && !ctx.signal.aborted; i++) step(dt / steps);
      if (ctx.signal.aborted) return;
      progressEl.textContent = `${progress}%`;
      timer.textContent = time(elapsed);
    }
    camera += (Math.max(0, Math.min(finish.x + 110 - W, player.x - W * 0.37)) - camera) * Math.min(1, dt * 7);
    dust = Math.max(0, dust - dt);
    c.fillStyle = '#1a1928';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#242031';
    for (let i = 0; i < 12; i++) {
      const x = ((((i * 112 - camera * 0.31) % 1008) + 1008) % 1008) - 95;
      c.fillRect(x, 198 + (i % 3) * 21, 63, H);
    }
    c.fillStyle = '#333047';
    c.font = '700 13px system-ui';
    c.save();
    c.translate(-camera, 0);
    for (let i = 0; i < ground.length; i++) {
      const b = ground[i];
      if (b.x + b.w < camera || b.x > camera + W) continue;
      c.fillStyle = '#30293d';
      c.fillRect(b.x, b.y, b.w, b.h);
      c.fillStyle = '#b58f55';
      c.fillRect(b.x, b.y, b.w, 5);
      c.fillStyle = '#63523e';
      for (let x = b.x + 12; x < b.x + b.w - 8; x += 14) {
        c.fillRect(x, b.y + 12, 8, 2);
      }
      c.fillStyle = '#8d7c86';
      c.fillText(String(i + 1).padStart(2, '0'), b.x + 8, b.y + 34);
    }
    for (const h of hazards) {
      if (h.x < camera - 40 || h.x > camera + W) continue;
      c.fillStyle = h.amp ? '#f6af73' : '#ff899d';
      if (h.amp) {
        const y = h.y - Math.sin(elapsed / 420 + (h.phase ?? 0)) * h.amp;
        c.beginPath();
        c.arc(h.x + h.w / 2, y + h.h / 2, h.w / 2, 0, 2 * Math.PI);
        c.fill();
        c.fillStyle = '#5d355b';
        c.fillRect(h.x + 7, y + 7, 7, 7);
      } else
        for (let x = h.x; x < h.x + h.w; x += h.w / 3) {
          c.beginPath();
          c.moveTo(x, h.y + h.h);
          c.lineTo(x + h.w / 6, h.y);
          c.lineTo(x + h.w / 3, h.y + h.h);
          c.fill();
        }
    }
    c.fillStyle = '#82ecc2';
    c.fillRect(finish.x, finish.y, 5, finish.h);
    c.fillRect(finish.x, finish.y, 29, 17);
    c.fillText('EXIT', finish.x - 34, finish.y + 14);
    if (dust > 0) {
      c.fillStyle = '#efd6a8aa';
      c.fillRect(player.x - 5, player.y + player.h - 2, (12 * dust) / 0.19, 3);
    }
    c.fillStyle = '#ffce77';
    c.fillRect(player.x, player.y, player.w, player.h);
    c.fillStyle = '#352840';
    c.fillRect(player.x + (vx < 0 ? 1 : 9), player.y + 5, 10, 7);
    c.fillStyle = '#fff0d9';
    c.fillRect(player.x + 3, player.y + 1, 14, 2);
    c.restore();
  });
};
