import { seeded } from './daily.ts';
import { store } from './store.ts';
import type { GameMeta } from './registry.ts';

const paths: Record<string, string> = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-12 5h2m3 0h2"/>',
  chart: '<path d="M4 3v17h17M9 16v-4m5 4V8m5 8V4"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  shuffle: '<path d="M3 6h3c4 0 6 12 10 12h5m-4-4 4 4-4 4M3 18h3c4 0 6-12 10-12h5m-4-4 4 4-4 4"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  star: '<path d="m12 3 2.7 5.8 6.3.8-4.6 4.5 1.1 6.4-5.5-3-5.5 3 1.1-6.4L3 9.6l6.3-.8z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  play: '<path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/>',
  trophy: '<path d="M8 4h8v7a4 4 0 0 1-8 0zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 3v4m-4 1h8"/>',
  flame: '<path d="M13 3c1 5-3 6-2 10 2 0 3-2 4-4 3 2 4 4 4 6a7 7 0 0 1-14 0c0-4 3-6 4-9 0 4 2 5 2 5"/>',
  bolt: '<path d="m13 2-8 12h6l-1 8 9-13h-7z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
};
export const icon = (name: string, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? paths.bolt}</svg>`;
export const esc = (value: unknown) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  );
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
export const fmt = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 }).format(n);
export function time(ms: number) {
  const centiseconds = Math.floor(ms / 10);
  const minutes = Math.floor(centiseconds / 6000);
  const seconds = (centiseconds % 6000) / 100;
  return `${minutes}:${seconds.toFixed(2).padStart(5, '0')}`;
}
export function get<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string) {
  return root.querySelector<T>(selector)!;
}
export async function copy(value: string, button: HTMLElement) {
  try {
    await navigator.clipboard.writeText(value);
    button.textContent = 'Copied';
  } catch {
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('aria-label', 'Shareable summary');
    button.insertAdjacentElement('afterend', field);
    field.select();
    button.textContent = 'Summary selected';
  }
}
let audio: AudioContext | undefined;
export function tone(high = true) {
  if (!store.state.sound) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
    const oscillator = audio.createOscillator(),
      gain = audio.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = high ? 520 : 190;
    gain.gain.setValueAtTime(store.state.volume * 0.16, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.15);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + 0.16);
  } catch {
    /* Audio is optional. */
  }
}

const art: Record<string, string> = {
  ballpark:
    '<circle cx="0" cy="0" r="46"/><circle cx="0" cy="0" r="32" opacity=".6"/><circle cx="0" cy="0" r="17"/><circle cx="0" cy="0" r="4" fill="currentColor"/><path d="M-65 0h22M43 0h22M0-63v20M0 43v20M1-1l38-30"/><circle cx="39" cy="-31" r="5" fill="currentColor"/>',
  instinct:
    '<path d="M-69 11h32l11-23 17 43 17-63 18 43h41M-69 31h138M-69-32h138" stroke-linejoin="round"/><circle cx="8" cy="-32" r="5" fill="currentColor"/><circle cx="-9" cy="31" r="5" fill="currentColor"/>',
  apex: '<path d="M-53 30C-75 17-67-23-41-28l44-7c18-4 38 0 49 17 15 23 7 49-16 51-17 2-24-15-34-16s-17 19-31 20c-9 0-19-3-24-7Z" stroke-width="13" opacity=".55"/><path d="M-53 30C-75 17-67-23-41-28l44-7c18-4 38 0 49 17 15 23 7 49-16 51-17 2-24-15-34-16s-17 19-31 20c-9 0-19-3-24-7Z" stroke-dasharray="4 5"/><rect x="-70" y="-11" width="11" height="20" rx="2" transform="rotate(17 -65 0)" fill="currentColor"/>',
  chronology:
    '<path d="M-67 23H67M-43 23v-37m43 37v-50m43 50V-1"/><rect x="-64" y="-31" width="35" height="17" rx="3"/><rect x="-18" y="-45" width="35" height="17" rx="3"/><rect x="27" y="-18" width="35" height="17" rx="3"/><circle cx="-43" cy="23" r="5" fill="currentColor"/><circle cy="23" r="5" fill="currentColor"/><circle cx="43" cy="23" r="5" fill="currentColor"/>',
  majority:
    '<path d="M-64 38H64"/><rect x="-49" y="6" width="20" height="31" rx="3" fill="currentColor" opacity=".4"/><rect x="-11" y="-36" width="23" height="73" rx="3" fill="currentColor"/><rect x="30" y="-10" width="20" height="47" rx="3" fill="currentColor" opacity=".65"/><path d="M-61-26h32m62-2h26"/>',
  intersection:
    Array.from(
      { length: 9 },
      (_, i) =>
        `<rect x="${(i % 3) * 31 - 45}" y="${Math.floor(i / 3) * 29 - 41}" width="26" height="24" rx="3" ${[1, 4, 5, 7].includes(i) ? 'fill="currentColor" opacity=".68"' : ''}/>`,
    ).join('') + '<path d="m-5-1 4 4 8-9" stroke="#10252c"/>',
  trajectory:
    '<path d="M-64-39v80H68m-132-22 23-16 19 9 22-26 16 6" stroke-width="3"/><path d="m16-8 17-24 18 12 17-23" stroke-dasharray="4 5" stroke-width="3"/><path d="M16-42v82" opacity=".46"/><circle cx="16" cy="-8" r="4" fill="currentColor"/>',
  spectrum:
    '<circle cx="-24" cy="0" r="35" fill="#af85ff" fill-opacity=".73"/><circle cx="24" cy="0" r="35" fill="#f5a9db" fill-opacity=".67"/><path d="M0-47v94M-72 0H72" stroke-dasharray="3 6" opacity=".7"/><circle r="7" fill="#ffe1f6"/>',
  overclock:
    '<circle r="41"/><circle r="50" stroke-dasharray="3 7" opacity=".7"/><path d="M0-58v9m0 98v9m-58-58h9m98 0h9M-31 28l11-12m40 0 11 12M5-29-15 4H0l-5 24L17-8H2z" fill="currentColor"/>',
  pricepoint:
    '<path d="m-48-27 43-15 56 51-32 32-55-50z" fill="currentColor" fill-opacity=".25"/><circle cx="-24" cy="-19" r="5"/><path d="M-23-19c-11-19-36-25-40-9s15 15 25 15m42 1c6-9 19 1 13 7-3 2-8-2-12 2-6 7 7 16 12 8M0-15 22 8"/>',
  'one-shot':
    '<path d="M-67 33h41V20H1V4h25V-15h41m-45 48h43m-37 0 6-10 6 10 6-10 6 10 6-10 6 10"/><rect x="-13" y="-11" width="15" height="15" rx="3" fill="currentColor"/><path d="M46-15v-28l19 7-19 8"/>',
  blacklist:
    '<rect x="-63" y="-26" width="34" height="49" rx="4"/><rect x="-17" y="-26" width="34" height="49" rx="4"/><rect x="29" y="-26" width="34" height="49" rx="4"/><path d="m-55 9 9-21 9 21m-14-8h10m35-14 12 22m0-22L-6 9m46-22v22m0-22h13M40-2h10m-25-36L-24 37" stroke-width="3"/>',
  lockdown:
    '<rect x="-45" y="-44" width="90" height="87" rx="6"/><rect x="-35" y="-34" width="70" height="67" rx="5"/><circle r="20"/><circle r="6" fill="currentColor"/><path d="M0-20v13m0 14v13M-20 0h13M7 0h13m13-18h10m-10 36h10"/>',
  stacked:
    '<path d="M-45 32 0 48l45-16v-13L0 3l-45 16zM-35 13 0 26l35-13V0L0-13-35 0zM-25-7 0 2l25-9v-13L0-29l-25 9zM-14-32 0-27l14-5v-10L0-47l-14 5z" fill="currentColor" fill-opacity=".24"/><path d="M-45 19 0 35l45-16M0 35v13M-35 0 0 13 35 0M0 13v13M-25-20 0-11l25-9M0-11V2"/>',
};
export function thumbnail(game: GameMeta) {
  const random = seeded(game.id);
  const specks = Array.from(
    { length: 20 },
    () =>
      `<circle cx="${Math.round(random() * 300)}" cy="${Math.round(random() * 140)}" r="${random() > 0.75 ? 1.7 : 1}" fill="currentColor" opacity=".3"/>`,
  ).join('');
  return `<svg class="thumb-art" viewBox="0 0 300 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 28h300M0 56h300M0 84h300M0 112h300M25 0v140M50 0v140M75 0v140M100 0v140M125 0v140M150 0v140M175 0v140M200 0v140M225 0v140M250 0v140M275 0v140" stroke="currentColor" opacity=".12"/><circle cx="150" cy="70" r="56" fill="currentColor" opacity=".055"/>${specks}<g transform="translate(150 71)" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${art[game.id]}</g></svg>`;
}
export function heroArt() {
  return `<svg class="hero-art" viewBox="0 0 570 340" fill="none" aria-hidden="true">
  <defs><pattern id="hero-grid" width="29" height="29" patternUnits="userSpaceOnUse"><path d="M29 0H0V29" stroke="#c2afff" opacity=".15"/></pattern></defs>
  <path d="M43 0H570V340H43z" fill="url(#hero-grid)"/><g stroke="#9883dd" opacity=".55"><circle cx="345" cy="167" r="144"/><circle cx="345" cy="167" r="118" stroke-dasharray="3 7"/><circle cx="345" cy="167" r="93"/><path d="M345 5v324M178 167h332"/></g>
  <path d="m345 49 116 68v102l-116 68-116-68V117z" fill="#221842" stroke="#8065c8" stroke-width="2"/>
  <path d="m345 65 102 60-102 60-102-60z" fill="#ab90fa" stroke="#d1bfff" stroke-width="2"/>
  <path d="m243 125 102 60v86l-102-60z" fill="#553a96" stroke="#9d7ee5" stroke-width="2"/>
  <path d="m447 125-102 60v86l102-60z" fill="#382565" stroke="#9d7ee5" stroke-width="2"/>
  <path d="m345 88 62 37-62 37-62-37z" fill="#392565"/><path d="m346 101-22 25 18 3-5 20 26-28-20-2 9-15z" fill="#d9caff"/>
  <path d="m262 155 62 37m-62-16 40 24m-40-3 26 15m84-7 53-31m-53 50 53-31" stroke="#bda4f9" stroke-width="2" opacity=".7"/>
  <path d="M221 61h-34v31m283-31h34v31m-34 178h34v-31m-283 31h-34v-31" stroke="#b8a0fc" stroke-width="2"/>
  <g fill="#d9c7ff"><circle cx="131" cy="110" r="3"/><circle cx="513" cy="142" r="4"/><circle cx="212" cy="234" r="3"/><circle cx="449" cy="50" r="3"/><path d="M467 232h16v2h-16zM474 225h2v16h-2zM164 179h14v2h-14zM170 173h2v14h-2z"/></g>
  </svg>`;
}
