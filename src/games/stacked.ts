import { controls, screen, type Play } from '../game.ts';
import { get, tone } from '../ui.ts';

interface Block {
  x: number;
  w: number;
}
export function overlap(base: Block, moving: Block): Block {
  const x = Math.max(base.x, moving.x);
  return { x, w: Math.max(0, Math.min(base.x + base.w, moving.x + moving.w) - x) };
}
export const play: Play = (ctx) => {
  screen(
    ctx,
    '',
    '',
    `<div class="game-hud"><span>Score <b data-score>0</b></span><span>Tower <b data-height>0</b></span><span>Perfect combo <b data-combo>0</b></span></div><div class="canvas-frame" style="max-width:560px"><canvas width="560" height="390" tabindex="0" aria-label="Stacked tower. Press Space to drop a block."></canvas></div><div class="touch-controls"><button class="btn game-primary" data-drop>Drop block · Space</button></div>`,
    'arcade-screen',
  );
  const canvas = get<HTMLCanvasElement>(ctx.root, 'canvas'),
    c = canvas.getContext('2d')!;
  const control = controls(ctx, { Space: 'drop' });
  const scoreEl = get(ctx.root, '[data-score]'),
    heightEl = get(ctx.root, '[data-height]'),
    comboEl = get(ctx.root, '[data-combo]');
  const blocks: Block[] = [{ x: 190, w: 180 }];
  let moving: Block = { x: 0, w: 180 },
    speed = 160,
    direction = 1,
    camera = 0,
    score = 0,
    combo = 0,
    feedback = 0;
  const falling: { x: number; w: number; level: number; y: number; v: number }[] = [];
  const palette = ['#65d5ef', '#86b3fb', '#aca4ff', '#ceb0ff', '#7aecd5', '#a4ed91'];
  function drop() {
    if (ctx.signal.aborted) return;
    const prev = blocks.at(-1)!,
      perfect = Math.abs(moving.x - prev.x) <= 6;
    let rest = perfect ? { ...prev } : overlap(prev, moving);
    if (!rest.w) {
      ctx.finish(score, undefined, `${score} points · ${blocks.length - 1} blocks`);
      return;
    }
    if (perfect) {
      combo++;
      score += 10 + combo * 3;
      feedback = 0.65;
      if (combo % 4 === 0) {
        const w = Math.min(180, rest.w + 10);
        rest = { x: Math.max(0, Math.min(560 - w, rest.x - (w - rest.w) / 2)), w };
      }
    } else {
      combo = 0;
      score += 10;
      const x = moving.x < prev.x ? moving.x : rest.x + rest.w;
      falling.push({ x, w: moving.w - rest.w, level: blocks.length, y: 0, v: 25 });
    }
    tone(perfect);
    blocks.push(rest);
    speed = Math.min(570, 160 + blocks.length * 12);
    direction = blocks.length % 2 ? 1 : -1;
    moving = { x: direction === 1 ? 0 : 560 - rest.w, w: rest.w };
    scoreEl.textContent = String(score);
    heightEl.textContent = String(blocks.length - 1);
    comboEl.textContent = String(combo);
  }
  ctx.on(canvas, 'pointerdown', (e) => {
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    drop();
  });
  get(ctx.root, '[data-drop]').addEventListener('click', drop);
  canvas.focus({ preventScroll: true });
  ctx.loop((dt) => {
    if (control.take('drop')) drop();
    moving.x += direction * speed * dt;
    if (moving.x < 0 || moving.x + moving.w > 560) {
      moving.x = Math.max(0, Math.min(560 - moving.w, moving.x));
      direction *= -1;
    }
    camera += (Math.max(0, blocks.length * 23 - 165) - camera) * Math.min(1, dt * 9);
    c.fillStyle = '#181925';
    c.fillRect(0, 0, 560, 390);
    c.strokeStyle = '#26283a';
    c.lineWidth = 1;
    for (let x = 0; x <= 560; x += 28) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 390);
      c.stroke();
    }
    for (let y = camera % 23; y < 390; y += 23) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(560, y);
      c.stroke();
    }
    function draw(block: Block, level: number, offset = 0) {
      const y = 348 - level * 23 + camera + offset;
      if (y < -25 || y > 410) return;
      c.fillStyle = palette[level % palette.length];
      c.fillRect(block.x, y, block.w, 20);
      c.fillStyle = '#ffffff48';
      c.fillRect(block.x, y, block.w, 3);
      c.fillStyle = '#19182c36';
      c.fillRect(block.x, y + 16, block.w, 4);
    }
    blocks.forEach((block, level) => draw(block, level));
    draw(moving, blocks.length);
    for (let i = falling.length - 1; i >= 0; i--) {
      const f = falling[i];
      f.v += 620 * dt;
      f.y += f.v * dt;
      draw(f, f.level, f.y);
      if (f.y > 430) falling.splice(i, 1);
    }
    if (feedback > 0) {
      feedback -= dt;
      c.textAlign = 'center';
      c.font = 'bold 22px system-ui';
      c.fillStyle = '#b8ffe4';
      c.fillText(combo >= 4 ? `Perfect ×${combo}` : 'Perfect', 280, 54);
    }
  });
};
