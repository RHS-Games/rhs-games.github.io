import rows from './countries.json' with { type: 'json' };
export interface Place {
  name: string;
  region: string;
  subgroup: string;
  area: number;
  inland: boolean;
  aliases: string[];
}
export const places = rows.map(
  ([name, region, subgroup, area, inland, aliases]) =>
    ({ name, region, subgroup, area, inland, aliases }) as Place,
);
export const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]/g, '');
export function close(a: string, b: string) {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0,
    j = 0,
    changes = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++changes > 1) return false;
    if (a.length === b.length && a[i] === b[j + 1] && a[i + 1] === b[j]) {
      i += 2;
      j += 2;
      continue;
    }
    if (a.length >= b.length) i++;
    if (b.length >= a.length) j++;
  }
  return changes + (a.length - i) + (b.length - j) <= 1;
}
export interface Named {
  name: string;
  aliases: string[];
}
export function matchAnswer<T extends Named>(items: T[], raw: string) {
  const value = normalize(raw);
  if (!value) return undefined;
  const exact = items.find((item) => [item.name, ...item.aliases].some((text) => normalize(text) === value));
  if (exact) return exact;
  const matches = items.filter((item) =>
    [item.name, ...item.aliases].some((text) => close(value, normalize(text))),
  );
  return matches.length === 1 ? matches[0] : undefined;
}
