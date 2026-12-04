import { dailyId, dayOffset, VERSION } from './daily.ts';
import { ids } from './registry.ts';
export type Mode = 'daily' | 'practice';
export interface Result {
  id: string;
  mode: Mode;
  day: string;
  version: string;
  score: number;
  max?: number;
  summary: string;
  at: number;
  parts?: { label: string; value: string; score: number }[];
}
export interface Ghost {
  time: number;
  frames: number[][];
}
interface State {
  schema: 1;
  theme: 'dark' | 'light';
  sound: boolean;
  volume: number;
  favorites: string[];
  recent: string[];
  daily: Record<string, Result>;
  practice: Record<string, Result>;
  attempts: string[];
  ghosts: Record<string, Ghost>;
  played: number;
}
const key = 'rhs-unblocked.v1';
const blank = (): State => ({
  schema: 1,
  theme: 'dark',
  sound: false,
  volume: 0.25,
  favorites: [],
  recent: [],
  daily: Object.create(null),
  practice: Object.create(null),
  attempts: [],
  ghosts: Object.create(null),
  played: 0,
});
const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const isResult = (v: unknown): v is Result =>
  isObject(v) &&
  typeof v.id === 'string' &&
  ids.includes(v.id) &&
  (v.mode === 'daily' || v.mode === 'practice') &&
  typeof v.score === 'number' &&
  Number.isFinite(v.score) &&
  typeof v.summary === 'string' &&
  typeof v.at === 'number' &&
  typeof v.day === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(v.day) &&
  Number.isFinite(Date.parse(v.day + 'T00:00:00Z')) &&
  Number.isFinite(v.at) &&
  typeof v.version === 'string';
function decode(raw: unknown): State {
  if (!isObject(raw) || raw.schema !== 1) throw Error('Choose a valid RHS-Unblocked export.');
  const clean = blank();
  clean.theme = raw.theme === 'light' ? 'light' : 'dark';
  clean.sound = raw.sound === true;
  if (typeof raw.volume === 'number' && Number.isFinite(raw.volume))
    clean.volume = Math.max(0, Math.min(1, raw.volume));
  for (const field of ['favorites', 'recent'] as const)
    if (Array.isArray(raw[field]))
      clean[field] = [
        ...new Set(raw[field].filter((v): v is string => typeof v === 'string' && ids.includes(v))),
      ];
  if (Array.isArray(raw.attempts))
    clean.attempts = [
      ...new Set(
        raw.attempts.filter((v): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)),
      ),
    ];
  if (isObject(raw.daily))
    for (const v of Object.values(raw.daily))
      if (isResult(v) && v.mode === 'daily') clean.daily[`${v.day}/${v.id}`] = v;
  if (isObject(raw.practice))
    for (const v of Object.values(raw.practice))
      if (isResult(v) && v.mode === 'practice') clean.practice[v.id] = v;
  if (isObject(raw.ghosts))
    for (const [k, v] of Object.entries(raw.ghosts))
      if (
        /^[\w-]{1,40}$/.test(k) &&
        isObject(v) &&
        typeof v.time === 'number' &&
        Number.isFinite(v.time) &&
        Array.isArray(v.frames)
      ) {
        clean.ghosts[k] = {
          time: v.time,
          frames: v.frames
            .filter(
              (f) =>
                Array.isArray(f) &&
                f.length === 4 &&
                f.every((n) => typeof n === 'number' && Number.isFinite(n)),
            )
            .slice(0, 5000),
        };
      }
  if (typeof raw.played === 'number' && Number.isSafeInteger(raw.played))
    clean.played = Math.max(0, raw.played);
  return clean;
}
let state = blank();
export let storageAvailable = true;
try {
  const raw = localStorage.getItem(key);
  if (raw) state = decode(JSON.parse(raw));
} catch {
  /* Start with defaults after a malformed export or blocked storage. */
}
const save = () => {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
};
save();
export const store = {
  get state() {
    return state;
  },
  setTheme(theme: State['theme']) {
    state.theme = theme;
    save();
  },
  setSound(sound: boolean) {
    state.sound = sound;
    save();
  },
  setVolume(volume: number) {
    state.volume = volume;
    save();
  },
  favorite(id: string) {
    state.favorites = state.favorites.includes(id)
      ? state.favorites.filter((x) => x !== id)
      : [...state.favorites, id];
    save();
  },
  visit(id: string) {
    state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 8);
    save();
  },
  result(id: string, day = dailyId()) {
    return state.daily[`${day}/${id}`];
  },
  claim(day: string) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) state = decode(JSON.parse(raw));
    } catch {
      /* Keep the in-memory attempt available when storage is blocked. */
    }
    if (state.attempts.includes(day)) return false;
    state.attempts.push(day);
    save();
    return true;
  },
  record(result: Omit<Result, 'at' | 'version'>) {
    const value: Result = { ...result, at: Date.now(), version: VERSION };
    if (result.mode === 'daily') {
      const id = `${result.day}/${result.id}`;
      if (state.daily[id]) return state.daily[id];
      state.daily[id] = value;
    } else if (!state.practice[result.id] || state.practice[result.id].score < result.score)
      state.practice[result.id] = value;
    state.played++;
    save();
    return value;
  },
  ghost(key: string, data: Ghost) {
    if (!state.ghosts[key] || data.time < state.ghosts[key].time) {
      state.ghosts[key] = data;
      save();
    }
  },
  export() {
    return JSON.stringify(state, null, 2);
  },
  import(raw: string) {
    state = decode(JSON.parse(raw));
    save();
  },
};
if (typeof window !== 'undefined')
  window.addEventListener('storage', (event) => {
    if (event.key === key && event.newValue) {
      try {
        state = decode(JSON.parse(event.newValue));
      } catch {
        /* Ignore invalid changes from another tab. */
      }
    }
  });
export function streak(today = dailyId()) {
  const days = new Set(Object.values(state.daily).map((result) => result.day));
  let day = days.has(today) ? today : dayOffset(today, -1);
  let count = 0;
  while (days.has(day)) {
    count++;
    day = dayOffset(day, -1);
  }
  return count;
}
