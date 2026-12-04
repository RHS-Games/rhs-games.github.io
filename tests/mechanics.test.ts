import assert from 'node:assert/strict';
import test from 'node:test';
import { dailyId, nextReset, dailySeed, seeded, rotation, dayOffset } from '../src/daily.ts';
import { games } from '../src/registry.ts';
import { colorDistance, hsl } from '../src/games/spectrum.ts';
import { parseEstimate, proportional } from '../src/games/ballpark.ts';
import { pairScore } from '../src/games/chronology.ts';
import { overlap } from '../src/games/stacked.ts';
import { gridFor, solution } from '../src/games/intersection.ts';
import { blacklistRounds } from '../src/games/blacklist.ts';
import { circuit, nearest, tracks } from '../src/games/apex.ts';
import { jumpReach, levelFor } from '../src/games/one-shot.ts';
import { makeRoom, validRoom } from '../src/games/lockdown.ts';
import { mazeFor } from '../src/games/overclock.ts';
import { series } from '../src/games/trajectory.ts';
import { quantities, prices } from '../src/data/facts.ts';
import { entries } from '../src/data/trivia.ts';
import { events } from '../src/data/events.ts';

test('Eastern day boundaries and 23-/25-hour DST dates', () => {
  const examples = [
    ['2026-03-08T04:59:59Z', '2026-03-07', '2026-03-08T05:00:00.000Z'],
    ['2026-03-08T05:00:00Z', '2026-03-08', '2026-03-09T04:00:00.000Z'],
    ['2026-11-01T04:00:00Z', '2026-11-01', '2026-11-02T05:00:00.000Z'],
    ['2026-11-02T04:59:59Z', '2026-11-01', '2026-11-02T05:00:00.000Z'],
    ['2026-11-02T05:00:00Z', '2026-11-02', '2026-11-03T05:00:00.000Z'],
  ];
  for (const [date, id, reset] of examples) {
    assert.equal(dailyId(Date.parse(date)), id);
    assert.equal(new Date(nextReset(Date.parse(date))).toISOString(), reset);
  }
});
test('14 distinct games, 12 daily, deterministic dated samples', () => {
  assert.equal(new Set(games.map((g) => g.id)).size, 14);
  assert.equal(games.filter((g) => g.daily).length, 12);
  const pool = Array.from({ length: 40 }, (_, i) => i);
  const keys = games.map((g) => dailySeed(g.id, '2026-02-01'));
  assert.equal(new Set(keys.map((key) => seeded(key)())).size, 14);
  assert.deepEqual(rotation(pool, keys[0], 7), rotation(pool, keys[0], 7));
  assert.notDeepEqual(rotation(pool, keys[0], 7), rotation(pool, dailySeed(games[0].id, '2026-02-02'), 7));
  assert.equal(new Set(rotation(pool, keys[0], 7)).size, 7);
});
test('core scoring and parsing', () => {
  assert.equal(parseEstimate('1,234.50 USD', 'USD'), 1234.5);
  assert.equal(parseEstimate('3.1e4 km²', 'km²'), 31000);
  assert.ok(Number.isNaN(parseEstimate('3 feet', 'yards')));
  assert.equal(proportional(100, 100), 1000);
  assert.equal(proportional(200, 100), 500);
  assert.equal(proportional(50, 100), 500);
  assert.deepEqual(hsl(0, 100, 50), [255, 0, 0]);
  assert.equal(colorDistance([255, 0, 0], [255, 0, 0]), 0);
  assert.ok(colorDistance([255, 0, 0], [0, 255, 0]) > colorDistance([255, 0, 0], [245, 0, 0]));
  assert.deepEqual(overlap({ x: 2, w: 10 }, { x: 6, w: 10 }), { x: 6, w: 6 });
  assert.equal(overlap({ x: 2, w: 10 }, { x: 12, w: 10 }).w, 0);
  const event = (date: string) => ({ name: 'Test', date, source: '' });
  assert.deepEqual(pairScore([event('2001'), event('2000'), event('2001')]), {
    good: 1,
    total: 2,
    score: 500,
  });
});
test('365 dates yield playable grids, rooms, mazes and platform geometry', () => {
  const grids = new Set(),
    rooms = new Set();
  for (let i = 0; i < 365; i++) {
    const day = dayOffset('2026-01-01', i);
    const rng = (id: string) => seeded(dailySeed(id, day));
    const grid = gridFor(rng('intersection'));
    assert.equal(new Set(solution(grid.cells)).size, 9);
    grids.add([...grid.rows, ...grid.cols].map((r) => r.label).join('|'));
    const room = makeRoom(rng('lockdown'));
    assert.ok(validRoom(room));
    rooms.add(room.exit);
    const { ground, hazards } = levelFor(rng('one-shot'));
    ground.slice(1).forEach((to, j) => {
      const from = ground[j];
      assert.ok(jumpReach(from.y - to.y) > to.x - from.x - from.w + 45);
      assert.ok(to.w > 150);
    });
    hazards.forEach((h) => assert.ok(ground.some((p) => h.x > p.x + 60 && h.x + h.w < p.x + p.w - 40)));
    const maze = mazeFor(rng('overclock')),
      seen = new Set(['0,0']),
      stack = ['0,0'];
    while (stack.length) {
      const [x, y] = stack.pop()!.split(',').map(Number);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const p = `${x + dx},${y + dy}`;
        if (maze.has(p) && !seen.has(p)) {
          seen.add(p);
          stack.push(p);
        }
      }
    }
    assert.ok(seen.has('6,6'));
  }
  assert.ok(grids.size > 350);
  assert.ok(rooms.size > 300);
  assert.ok(blacklistRounds.every((r) => r.allowed.length >= 4));
  assert.equal(solution([[1], [1]]), undefined);
});
test('track boundaries, checkpoint spacing and bundled data invariants', () => {
  for (const track of tracks) {
    const points = circuit(track);
    for (const [x, y] of points) {
      assert.ok(
        x > track.width / 2 && x < 850 - track.width / 2 && y > track.width / 2 && y < 480 - track.width / 2,
      );
      assert.equal(nearest(points, x, y).d, 0);
    }
    for (let i = 0; i < 8; i++) {
      const start = points[Math.floor((points.length * i) / 8)];
      const end = points[Math.floor((points.length * ((i + 1) % 8)) / 8)];
      assert.ok(Math.hypot(start[0] - end[0], start[1] - end[1]) > track.width);
    }
  }
  assert.ok([...quantities, ...prices].every((q) => q.value > 0 && q.source.startsWith('https://')));
  assert.equal(new Set(events.map((event) => event.name)).size, events.length);
  assert.ok(events.every((event) => !Number.isNaN(Date.parse(event.date))));
  assert.equal(entries.filter((e) => e.tags.includes('UN members')).length, 193);
  for (const item of series) {
    assert.ok(
      item.points.some(
        (_, i) =>
          item.points.slice(i, i + 16).length === 16 &&
          item.points.slice(i, i + 16).every((p, j) => p[0] === item.points[i][0] + j),
      ),
    );
    assert.ok(item.points.every(([, v]) => Number.isFinite(v)));
  }
});
