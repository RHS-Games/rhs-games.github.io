export const VERSION = '1';
const eastern = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function dailyId(time: number | Date = Date.now()) {
  const parts = eastern.formatToParts(time);
  const get = (type: string) => parts.find((part) => part.type === type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function nextReset(now = Date.now()) {
  const day = dailyId(now);
  let start = now,
    end = now + 26 * 3600_000;
  while (end - start > 1) {
    const mid = Math.floor((start + end) / 2);
    if (dailyId(mid) === day) start = mid;
    else end = mid;
  }
  return end;
}
export function dayOffset(day: string, offset: number) {
  return new Date(Date.parse(day + 'T12:00:00Z') + offset * 86400_000).toISOString().slice(0, 10);
}
export function displayDay(day: string) {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(day + 'T12:00:00Z'));
}
export function countdown(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
export function seeded(key: string) {
  let state = 2166136261;
  for (let i = 0; i < key.length; i++) state = Math.imul(state ^ key.charCodeAt(i), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), 1 | state);
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}
export const dailySeed = (id: string, day: string) => `${VERSION}/${id}/${day}`;
export const practiceSeed = (id: string) =>
  `${VERSION}/${id}/practice/${Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-')}`;
export const randInt = (rng: () => number, min: number, max: number) =>
  min + Math.floor(rng() * (max - min + 1));
export function shuffle<T>(items: readonly T[], rng: () => number) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function rotation<T>(items: readonly T[], seed: string, count: number) {
  const last = seed.split('/').at(-1)!;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(last)) return shuffle(items, seeded(seed)).slice(0, count);
  const day = Math.floor(Date.parse(last + 'T00:00:00Z') / 86400_000);
  const series = shuffle(items, seeded(seed.slice(0, -last.length)));
  return Array.from(
    { length: Math.min(count, series.length) },
    (_, i) => series[(((day * count + i) % series.length) + series.length) % series.length],
  );
}
