import { rotation } from '../daily.ts';
import { controls, screen, type Play } from '../game.ts';
import { store } from '../store.ts';
import { clamp, esc, get, time, tone } from '../ui.ts';

type Point = [number, number];
interface Track {
  id: string;
  name: string;
  points: Point[];
  width: number;
  accent: string;
}
const W = 850,
  H = 480,
  LAPS = 3,
  STEPS = 20,
  GATES = 8;
export const tracks: Track[] = [
  {
    id: 'switchyard',
    name: 'Switchyard',
    width: 74,
    accent: '#f5957f',
    points: [
      [223, 115],
      [434, 87],
      [672, 107],
      [741, 221],
      [693, 366],
      [503, 380],
      [354, 304],
      [249, 370],
      [147, 320],
      [121, 212],
    ],
  },
  {
    id: 'backlot',
    name: 'Backlot',
    width: 70,
    accent: '#f7c677',
    points: [
      [190, 99],
      [351, 94],
      [470, 157],
      [606, 90],
      [722, 143],
      [737, 299],
      [655, 375],
      [440, 371],
      [239, 381],
      [121, 299],
      [114, 175],
    ],
  },
  {
    id: 'night-shift',
    name: 'Night Shift',
    width: 65,
    accent: '#a7a7fc',
    points: [
      [196, 114],
      [386, 99],
      [540, 111],
      [703, 88],
      [758, 203],
      [664, 345],
      [532, 371],
      [434, 289],
      [317, 346],
      [155, 362],
      [96, 236],
    ],
  },
  {
    id: 'greenline',
    name: 'Greenline',
    width: 78,
    accent: '#82e8b6',
    points: [
      [202, 107],
      [432, 104],
      [666, 112],
      [741, 239],
      [680, 365],
      [438, 367],
      [224, 358],
      [110, 246],
    ],
  },
  {
    id: 'overlook',
    name: 'Overlook',
    width: 68,
    accent: '#8bdcfc',
    points: [
      [175, 127],
      [310, 81],
      [483, 100],
      [576, 187],
      [716, 152],
      [757, 272],
      [659, 379],
      [487, 371],
      [363, 309],
      [226, 388],
      [103, 321],
      [92, 208],
    ],
  },
  {
    id: 'crosstown',
    name: 'Crosstown',
    width: 72,
    accent: '#ef9fd6',
    points: [
      [197, 119],
      [365, 109],
      [535, 94],
      [703, 133],
      [751, 253],
      [647, 362],
      [508, 397],
      [370, 369],
      [318, 254],
      [179, 316],
      [103, 254],
      [111, 168],
    ],
  },
];
function cubic(a: number, b: number, c: number, d: number, t: number) {
  return (
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t)
  );
}
export function circuit(track: Track): Point[] {
  const { points } = track,
    n = points.length;
  return points.flatMap((b, i) => {
    const a = points[(i + n - 1) % n],
      c = points[(i + 1) % n],
      d = points[(i + 2) % n];
    return Array.from(
      { length: STEPS },
      (_, j) => [cubic(a[0], b[0], c[0], d[0], j / STEPS), cubic(a[1], b[1], c[1], d[1], j / STEPS)] as Point,
    );
  });
}
function distance2(x: number, y: number, p: Point) {
  return (x - p[0]) ** 2 + (y - p[1]) ** 2;
}
export function nearest(points: Point[], x: number, y: number) {
  let idx = 0,
    d = Infinity;
  points.forEach((p, i) => {
    const value = distance2(x, y, p);
    if (value < d) {
      idx = i;
      d = value;
    }
  });
  return { idx, d: Math.sqrt(d) };
}
export const play: Play = (ctx) => {
  const [track] = rotation(tracks, ctx.seed, 1),
    points = circuit(track),
    n = points.length;
  const gates = Array.from({ length: GATES }, (_, i) => Math.floor((n * i) / GATES));
  const ghostKey = `apex-${track.id}`,
    ghost = store.state.ghosts[ghostKey];
  screen(
    ctx,
    '',
    '',
    `<div class="game-hud"><span><b>${esc(track.name)}</b></span><span>Lap <b data-lap>1/${LAPS}</b></span><span>Checkpoint <b data-gate>0/${GATES}</b></span><span>Time <b data-timer>0:00.00</b></span><span>Ghost <b>${ghost ? time(ghost.time) : '—'}</b></span></div><div class="canvas-frame"><canvas width="${W}" height="${H}" tabindex="0" aria-label="Apex track. Use arrows or WASD to drive and Space to drift."></canvas><div class="canvas-overlay"><p>${track.name} · ${LAPS} laps</p><button class="btn game-primary" data-race>Start race</button></div></div><div class="touch-controls"><button class="btn subtle" data-key="left" aria-label="Steer left">◀</button><button class="btn subtle" data-key="right" aria-label="Steer right">▶</button><button class="btn subtle" data-key="brake">Brake</button><button class="btn subtle" data-key="gas">Gas</button><button class="btn subtle" data-key="drift">Drift</button><button class="btn subtle" data-pause disabled>Pause</button></div>`,
    'arcade-screen',
  );
  const canvas = get<HTMLCanvasElement>(ctx.root, 'canvas'),
    c = canvas.getContext('2d')!;
  const input = controls(ctx, {
    ArrowUp: 'gas',
    KeyW: 'gas',
    ArrowDown: 'brake',
    KeyS: 'brake',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'drift',
    Escape: 'pause',
    KeyP: 'pause',
  });
  const overlay = get(ctx.root, '.canvas-overlay'),
    button = get(ctx.root, '[data-race]'),
    pause = get<HTMLButtonElement>(ctx.root, '[data-pause]');
  const lapEl = get(ctx.root, '[data-lap]'),
    gateEl = get(ctx.root, '[data-gate]'),
    timer = get(ctx.root, '[data-timer]');
  let [x, y] = points[0],
    heading = Math.atan2(points[2][1] - y, points[2][0] - x),
    vx = 0,
    vy = 0,
    speed = 0;
  let started = false,
    paused = true,
    elapsed = 0,
    lastSample = -120,
    lap = 1,
    nextGate = 1,
    lastIndex = 0,
    faultFlash = 0,
    ghostIndex = 0;
  const laps: number[] = [],
    samples: number[][] = [];
  const background = document.createElement('canvas');
  background.width = W;
  background.height = H;
  const bc = background.getContext('2d')!;
  bc.fillStyle = '#191e26';
  bc.fillRect(0, 0, W, H);
  bc.strokeStyle = '#242c37';
  bc.lineWidth = 1;
  for (let px = 0; px < W; px += 27) {
    bc.beginPath();
    bc.moveTo(px, 0);
    bc.lineTo(px, H);
    bc.stroke();
  }
  for (let py = 0; py < H; py += 27) {
    bc.beginPath();
    bc.moveTo(0, py);
    bc.lineTo(W, py);
    bc.stroke();
  }
  const road = () => {
    bc.beginPath();
    points.forEach(([px, py], i) => (i ? bc.lineTo(px, py) : bc.moveTo(px, py)));
    bc.closePath();
    bc.stroke();
  };
  bc.lineJoin = 'round';
  bc.lineCap = 'round';
  bc.lineWidth = track.width + 9;
  bc.strokeStyle = '#111219';
  road();
  bc.lineWidth = track.width + 5;
  bc.strokeStyle = track.accent;
  road();
  bc.lineWidth = track.width;
  bc.strokeStyle = '#373c4a';
  road();
  bc.lineWidth = 1.5;
  bc.strokeStyle = '#6a6c7d';
  bc.setLineDash([7, 10]);
  road();
  bc.setLineDash([]);
  function gate(i: number, color: string, width: number) {
    const idx = gates[i],
      [px, py] = points[idx],
      p = points[(idx + 1) % n],
      angle = Math.atan2(p[1] - py, p[0] - px) + Math.PI / 2,
      dx = Math.cos(angle) * track.width * 0.48,
      dy = Math.sin(angle) * track.width * 0.48;
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(px - dx, py - dy);
    c.lineTo(px + dx, py + dy);
    c.stroke();
  }
  function car(px: number, py: number, a: number, color: string, alpha = 1) {
    c.save();
    c.translate(px, py);
    c.rotate(a);
    c.globalAlpha = alpha;
    c.fillStyle = '#13141c';
    c.fillRect(-11, -9, 19, 18);
    c.fillStyle = color;
    c.fillRect(-13, -7, 26, 14);
    c.fillStyle = '#241e35';
    c.fillRect(-1, -5, 7, 10);
    c.fillStyle = '#f7f5ff';
    c.fillRect(10, -6, 3, 3);
    c.fillRect(10, 3, 3, 3);
    c.restore();
  }
  function toggle() {
    started = true;
    paused = !paused;
    overlay.hidden = !paused;
    pause.disabled = paused;
    if (paused) {
      get(overlay, 'p').textContent = 'Race paused';
      button.textContent = 'Resume race';
      button.focus({ preventScroll: true });
    } else canvas.focus({ preventScroll: true });
  }
  button.addEventListener('click', toggle);
  pause.addEventListener('click', toggle);
  ctx.on(document, 'visibilitychange', () => {
    if (document.hidden && started && !paused) toggle();
  });
  ctx.loop((dt) => {
    if (input.take('pause') && started) toggle();
    if (!paused) {
      elapsed += dt * 1000;
      const { keys } = input,
        gas = keys.has('gas'),
        brake = keys.has('brake'),
        drift = keys.has('drift') && Math.abs(speed) > 65;
      speed += ((gas ? 250 : 0) - (brake ? 380 : 0)) * dt;
      speed *= Math.exp(-(gas || brake ? 0.48 : 2.7) * dt);
      speed = clamp(speed, -92, 310);
      const turn = Number(keys.has('right')) - Number(keys.has('left'));
      heading += turn * clamp(Math.abs(speed) / 46) * Math.sign(speed) * (drift ? 3.18 : 2.48) * dt;
      const response = 1 - Math.exp(-(drift ? 3.35 : 11) * dt);
      vx += (Math.cos(heading) * speed - vx) * response;
      vy += (Math.sin(heading) * speed - vy) * response;
      const xx = x + vx * dt,
        yy = y + vy * dt;
      const near = nearest(points, xx, yy);
      if (near.d > track.width / 2 - 6) {
        speed *= 0.68;
        vx *= 0.45;
        vy *= 0.45;
        faultFlash = 0.22;
        const [cx, cy] = points[near.idx];
        x = xx + (cx - xx) * 0.23;
        y = yy + (cy - yy) * 0.23;
      } else {
        x = xx;
        y = yy;
      }
      const idx = nearest(points, x, y).idx,
        advance = (idx - lastIndex + n) % n,
        target = (gates[nextGate % GATES] - lastIndex + n) % n;
      if (advance > 0 && advance < STEPS / 2 && target > 0 && target <= advance) {
        if (nextGate === GATES) {
          laps.push(elapsed - laps.reduce((sum, value) => sum + value, 0));
          if (lap === LAPS) {
            samples.push([elapsed, x, y, heading]);
            store.ghost(ghostKey, { time: elapsed, frames: samples });
            const score = Math.max(1, Math.round(10000000 / Math.max(1, elapsed)));
            ctx.finish(
              score,
              undefined,
              `${time(elapsed)} · ${track.name}`,
              laps.map((value, i) => ({ label: `Lap ${i + 1}`, value: time(value), score: 0 })),
            );
            return;
          }
          lap++;
          nextGate = 1;
          lapEl.textContent = `${lap}/${LAPS}`;
        } else nextGate++;
        gateEl.textContent = `${nextGate - 1}/${GATES}`;
        tone();
      }
      lastIndex = idx;
      if (elapsed - lastSample >= 95 && samples.length < 4900) {
        samples.push([elapsed, x, y, heading]);
        lastSample = elapsed;
      }
      timer.textContent = time(elapsed);
    }
    c.drawImage(background, 0, 0);
    gate(0, '#eeedf65f', 5);
    gate(nextGate % GATES, track.accent, 3);
    if (ghost?.frames.length && elapsed < ghost.time) {
      while (ghostIndex + 1 < ghost.frames.length && ghost.frames[ghostIndex + 1][0] < elapsed) ghostIndex++;
      const a = ghost.frames[ghostIndex],
        b = ghost.frames[ghostIndex + 1] ?? a,
        f = clamp((elapsed - a[0]) / Math.max(1, b[0] - a[0]));
      car(a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f, '#c7b4ff', 0.38);
    }
    faultFlash = Math.max(0, faultFlash - dt);
    car(x, y, heading, faultFlash ? '#ffe4bc' : track.accent);
  });
};
