import { randInt, rotation, shuffle } from '../daily.ts';
import { screen, type Play } from '../game.ts';
import { esc, get, icon, time, tone } from '../ui.ts';

interface Room {
  name: string;
  wall: string;
  floor: string;
  accent: string;
  device: string;
  locker: string;
  wallNote: string;
  desk: string;
  exit: string;
}
const rooms: Room[] = [
  {
    name: 'The Last Broadcast',
    wall: '#23283e',
    floor: '#343a58',
    accent: '#a4b1ff',
    device: 'Signal relay',
    locker: 'Equipment cabinet',
    wallNote: 'Frequency chart',
    desk: 'Producer’s desk',
    exit: 'Studio door',
  },
  {
    name: 'After Hours at the Observatory',
    wall: '#262039',
    floor: '#3a2d58',
    accent: '#d6a9fc',
    device: 'Telescope relay',
    locker: 'Sample cabinet',
    wallNote: 'Constellation chart',
    desk: 'Logbook table',
    exit: 'Service hatch',
  },
  {
    name: 'Night at Platform Four',
    wall: '#232d32',
    floor: '#32464d',
    accent: '#a1e4d5',
    device: 'Switchboard',
    locker: 'Dispatch locker',
    wallNote: 'Service diagram',
    desk: 'Ticket window',
    exit: 'Platform gate',
  },
  {
    name: 'The Archive Below',
    wall: '#302733',
    floor: '#483544',
    accent: '#ffc6af',
    device: 'Index terminal',
    locker: 'Specimen safe',
    wallNote: 'Inventory chart',
    desk: 'Archivist’s table',
    exit: 'Security shutter',
  },
  {
    name: 'The Last Light',
    wall: '#23322f',
    floor: '#354741',
    accent: '#b5ef9f',
    device: 'Beacon relay',
    locker: 'Supply chest',
    wallNote: 'Coastline map',
    desk: 'Keeper’s desk',
    exit: 'Workshop door',
  },
];
const symbolSet = ['Circle', 'Triangle', 'Diamond', 'Square', 'Cross', 'Star'];
const patterns = [
  { id: 'step', label: 'Add the same amount each time.' },
  { id: 'growing', label: 'The jumps grow by one each time.' },
  { id: 'alternating', label: 'Two jump sizes alternate.' },
] as const;
export function makeRoom(rng: () => number) {
  const symbols = shuffle(symbolSet, rng).slice(0, 4);
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng).slice(0, 4);
  const order = shuffle(symbols, rng).slice(0, 3),
    pattern = patterns[randInt(rng, 0, patterns.length - 1)];
  const base = randInt(rng, 2, 13),
    step = randInt(rng, 2, 7),
    other = step + randInt(rng, 1, 4);
  const series = [base];
  for (let i = 0; i < 4; i++)
    series.push(
      series[i] + (pattern.id === 'step' ? step : pattern.id === 'growing' ? step + i : i % 2 ? other : step),
    );
  const missing = series.pop()!,
    relay = order.map((name) => digits[symbols.indexOf(name)]).join('');
  const seal = randInt(rng, 1, 9),
    exitOrder = shuffle([0, 1, 2, 3], rng);
  const values = [relay[0], String(missing % 10), String(seal), relay[2]];
  const exit = exitOrder.map((i) => values[i]).join('');
  return { symbols, digits, order, pattern, series, missing, relay, seal, exit, exitOrder };
}
export function validRoom(p: ReturnType<typeof makeRoom>) {
  if (
    new Set(p.symbols).size !== 4 ||
    new Set(p.order).size !== 3 ||
    p.order.some((s) => !p.symbols.includes(s))
  )
    return false;
  const [a, b, c, d] = p.series,
    step = b - a;
  const next =
    p.pattern.id === 'step' ? d + step : p.pattern.id === 'growing' ? d + (d - c) + 1 : d + (c - b);
  const relay = p.order.map((s) => p.digits[p.symbols.indexOf(s)]).join('');
  return (
    next === p.missing &&
    relay === p.relay &&
    new Set(p.exitOrder).size === 4 &&
    p.exitOrder.map((i) => [relay[0], next % 10, p.seal, relay[2]][i]).join('') === p.exit &&
    /^\d{4}$/.test(p.exit)
  );
}
const symbols: Record<string, string> = {
  Circle: '●',
  Triangle: '▲',
  Diamond: '◆',
  Square: '■',
  Cross: '✚',
  Star: '★',
};
export const play: Play = (ctx) => {
  const [room] = rotation(rooms, ctx.seed, 1),
    puzzle = makeRoom(ctx.round(0));
  if (!validRoom(puzzle)) throw Error('Invalid room puzzle.');
  const objects = [room.wallNote, room.desk, room.device, room.locker, room.exit],
    icons = ['chart', 'grid', 'bolt', 'settings', 'arrow'];
  screen(
    ctx,
    'Escape room',
    room.name,
    `<div class="game-hud"><span>Time <b data-timer>0:00.00</b></span><span>Locks <b data-locks>0/3</b></span><span>Hints <b data-hints>0</b></span></div>
  <div class="room-scene" style="--wall:${room.wall};--floor:${room.floor};--room-accent:${room.accent}"><svg viewBox="0 0 720 230" role="img" aria-label="A room with a wall chart, desk, relay, locked cabinet and exit."><path d="M0 0H720V230H0z" fill="var(--wall)"/><path d="M0 179H720V230H0z" fill="var(--floor)"/><path d="M0 179h720M0 229l130-50m89 50 45-50m94 50v-50m92 50-42-50m200 50-106-50" stroke="var(--room-accent)" opacity=".25"/><path d="M35 0v179m650 0V0" stroke="var(--room-accent)" opacity=".22"/><g stroke="var(--room-accent)" stroke-width="3" fill="var(--wall)"><rect x="67" y="42" width="108" height="75" rx="5"/><path d="M81 101l25-36 25 21 27-24M81 100h78" opacity=".65"/><path d="M104 178v-35h131v35m-149-36h166v-13H86z" fill="var(--floor)"/><rect x="278" y="82" width="92" height="61" rx="6"/><path d="M291 103h17m10 0h17m10 0h12m-66 16h37"/><rect x="409" y="66" width="106" height="112" rx="4" fill="var(--floor)"/><path d="M409 120h106m-61-21h18m-18 50h18"/><path d="M552 178V42h105v136m-40-61h16" fill="var(--floor)"/></g><text x="604" y="32" fill="var(--room-accent)" text-anchor="middle" font-size="15" font-family="system-ui" font-weight="700">EXIT</text></svg></div>
  <div class="room-map">${objects.map((name, i) => `<button class="btn subtle room-object" aria-pressed="false" data-object="${i}">${icon(icons[i], 19)} ${esc(name)}</button>`).join('')}</div><div class="data-panel room-note" data-note><p>Inspect an object to begin. The exit needs a four-digit code.</p></div><p><b>Inventory</b> <span data-inventory>Empty</span></p><button class="btn subtle" data-hint>Use hint · −100 points</button><p data-tip role="status"></p>`,
  );
  const note = get(ctx.root, '[data-note]'),
    bag = get(ctx.root, '[data-inventory]'),
    timer = get(ctx.root, '[data-timer]');
  let relayOpen = false,
    cabinetOpen = false,
    hasCard = false,
    hints = 0,
    elapsed = 0;
  const buttons = [...ctx.root.querySelectorAll<HTMLButtonElement>('[data-object]')];
  function choose(i: number) {
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    const forms = (label: string, length: number) =>
      `<form class="entry"><input aria-label="${label}" autocomplete="off" inputmode="numeric" pattern="[0-9]{${length}}" maxlength="${length}" type="text" placeholder="${length} digits" required><button class="btn game-primary">Enter code</button></form><p data-error role="status"></p>`;
    const labels = ['first relay digit', 'last digit of the cabinet code', 'card digit', 'last relay digit'];
    const instructions = puzzle.exitOrder.map((n) => labels[n]).join(' → ');
    const bodies = [
      `<p>The chart assigns each symbol a digit.</p><div class="room-clues">${puzzle.symbols.map((s, j) => `<span title="${s}">${symbols[s]} <b>${puzzle.digits[j]}</b><small>${s}</small></span>`).join('')}</div>`,
      `<p>A note gives the relay order: <b>${puzzle.order.map((s) => symbols[s] + ' ' + s).join(' → ')}</b>.</p><p>A second note reads: Exit keypad order: <b>${instructions}</b>.</p>`,
      relayOpen
        ? '<p class="earned">Relay online. The cabinet keypad has power.</p>'
        : `<p>Convert the three symbols on the desk to digits using the wall chart.</p>${forms('Relay code', 3)}`,
      cabinetOpen
        ? hasCard
          ? '<p class="earned">The cabinet is empty. Your card is in the inventory.</p>'
          : `<p>A stamped access card sits inside.</p><button class="btn game-primary" data-take>Take access card</button>`
        : relayOpen
          ? `<p>Complete the sequence to open the cabinet. ${puzzle.pattern.label}</p><p class="sequence">${puzzle.series.join(' · ')} · ?</p>${forms('Cabinet code', String(puzzle.missing).length)}`
          : '<p>The keypad is dark. Power the relay first.</p>',
      hasCard
        ? `<p>The door reads your access card. Enter the four digits in the order described on the desk.</p>${forms('Exit code', 4)}`
        : '<p>The display prompts you to present an access card.</p>',
    ];
    note.innerHTML = `<h3>${esc(objects[i])}</h3>${bodies[i]}`;
    note.querySelector('[data-take]')?.addEventListener('click', () => {
      hasCard = true;
      bag.textContent = `Access card · stamped ${puzzle.seal}`;
      tone();
      choose(3);
    });
    note.querySelector('form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = get<HTMLInputElement>(note, 'input'),
        code = input.value;
      const answer = i === 2 ? puzzle.relay : i === 3 ? String(puzzle.missing) : puzzle.exit;
      if (code !== answer) {
        get(note, '[data-error]').textContent = 'Code rejected. Check the clues.';
        input.select();
        tone(false);
        return;
      }
      tone();
      if (i === 2) {
        relayOpen = true;
        get(ctx.root, '[data-locks]').textContent = '1/3';
        choose(i);
      }
      if (i === 3) {
        cabinetOpen = true;
        get(ctx.root, '[data-locks]').textContent = '2/3';
        choose(i);
        get(note, '[data-take]').focus();
      }
      if (i === 4) {
        const score = Math.max(0, 1000 - hints * 100 - Math.floor(elapsed / 30_000) * 15);
        ctx.finish(score, 1000, `Escaped in ${time(elapsed)} · ${score} points`, [
          { label: 'Room', value: room.name, score: 0 },
          { label: 'Hints', value: String(hints), score: 0 },
        ]);
      }
    });
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => choose(i)));
  get(ctx.root, '[data-hint]').addEventListener('click', () => {
    const index = relayOpen ? (hasCard ? 2 : 1) : 0;
    const tips = [
      `Read the chart in the order shown at the desk. The first symbol is ${puzzle.order[0]}.`,
      cabinetOpen ? 'Take the access card from the open cabinet.' : puzzle.pattern.label,
      `Use the instructions on the desk. Start with the ${['first relay digit', 'last digit of the cabinet code', 'card digit', 'last relay digit'][puzzle.exitOrder[0]]}.`,
    ];
    const tip = get(ctx.root, '[data-tip]');
    if (tip.textContent === tips[index]) return;
    hints++;
    get(ctx.root, '[data-hints]').textContent = String(hints);
    tip.textContent = tips[index];
  });
  const started = performance.now();
  ctx.loop(() => {
    elapsed = performance.now() - started;
    timer.textContent = time(elapsed);
  });
  buttons[0].focus({ preventScroll: true });
};
