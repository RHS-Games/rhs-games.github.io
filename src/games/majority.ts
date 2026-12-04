import { rotation, shuffle } from '../daily.ts';
import { roundGame, screen, type Play } from '../game.ts';
import { esc } from '../ui.ts';

const banks: [string, string, string, string, string][] = [
  ['What would you bring on a long bus ride?', 'Headphones', 'A book', 'A handheld console', 'A sketchbook'],
  ['What goes first on a game night snack table?', 'Pizza', 'Popcorn', 'Pretzels', 'Fruit'],
  ['Which game perk would you pick?', 'Double jump', 'Fast travel', 'Extra inventory', 'Wall run'],
  ['What would you add to an arcade?', 'Racing cabinets', 'Rhythm games', 'Pinball', 'Air hockey'],
  ['Which hobby would you try for a weekend?', 'Photography', 'Bouldering', 'Baking', 'Ceramics'],
  ['Pick a movie night genre.', 'Comedy', 'Action', 'Mystery', 'Animation'],
  ['Which place is best for a day trip?', 'Beach', 'Amusement park', 'National park', 'Big city'],
  ['What would you choose at a taco counter?', 'Chicken', 'Steak', 'Bean and cheese', 'Fish'],
  ['Which cold drink sounds best after a game?', 'Water', 'Lemonade', 'Iced tea', 'Smoothie'],
  [
    'What helps most with a tough puzzle?',
    'Taking a break',
    'Asking a friend',
    'Writing it out',
    'Trying a different strategy',
  ],
  ['Which animal would you watch on a wildlife camera?', 'Red panda', 'Otter', 'Snow leopard', 'Penguin'],
  ['Which kind of game would you replay?', 'Platformer', 'Racing', 'Strategy', 'Puzzle'],
  ['Pick a place to listen to music.', 'On a walk', 'In the car', 'At a concert', 'At home'],
  ['Choose a theme for an escape room.', 'Space station', 'Museum', 'Haunted library', 'Abandoned train'],
  ['Which weather makes for the best weekend?', 'Sunny and cool', 'Hot and sunny', 'Rainy', 'Snowy'],
  ['What belongs on the perfect desk?', 'Good lamp', 'Second monitor', 'Plants', 'Mechanical keyboard'],
  [
    'What is the best bonus feature in a game?',
    'Level editor',
    'Photo mode',
    'Costume colors',
    'Practice room',
  ],
  ['Which could you most easily give up for one day?', 'Social media', 'Music', 'Games', 'Streaming TV'],
  [
    'What would make a school club more fun?',
    'Tournaments',
    'Field trips',
    'Guest workshops',
    'Creative projects',
  ],
  ['Choose a sweet topping for pancakes.', 'Maple syrup', 'Chocolate chips', 'Strawberries', 'Whipped cream'],
  ['Which activity fits a rainy afternoon?', 'A movie', 'A board game', 'A baking project', 'A long nap'],
  [
    'Pick a starter for a cozy gaming setup.',
    'A good chair',
    'Great headphones',
    'A second screen',
    'A desk light',
  ],
  ['Which science exhibit would you visit first?', 'Planetarium', 'Robot lab', 'Aquarium', 'Dinosaur hall'],
  ['What would you grab from a breakfast table?', 'Pancakes', 'Eggs', 'Cereal', 'Yogurt'],
  [
    'Choose a feature for a neighborhood park.',
    'Basketball court',
    'Skate ramp',
    'Walking trail',
    'Outdoor stage',
  ],
  ['Which contest would you join on a team?', 'Trivia', 'Relay race', 'Scavenger hunt', 'Puzzle race'],
  ['What kind of phone photo do you take most often?', 'Friends', 'Food', 'Pets', 'Landscapes'],
  ['Which would make a school break better?', 'More outdoor time', 'A game room', 'Longer lunch', 'Open gym'],
  ['Pick a soundtrack for a race.', 'Hip-hop', 'Rock', 'Electronic', 'Orchestral'],
  ['Which desk accessory would you use most?', 'Water bottle', 'Notebook', 'Charging stand', 'Fidget toy'],
  ['What would you choose from a bakery?', 'Chocolate chip cookie', 'Cinnamon roll', 'Brownie', 'Muffin'],
  ['Which weather would you set for a racing game?', 'Clear skies', 'Light rain', 'Fog', 'Snow'],
  [
    'Which fictional map would you explore first?',
    'Floating islands',
    'Underwater city',
    'Space colony',
    'Underground tunnels',
  ],
  [
    'Which platformer challenge is most satisfying?',
    'Precise landing',
    'Fast route',
    'Secret room',
    'Long jump',
  ],
  ['Pick a multiplayer house rule.', 'Random teams', 'Best of three', 'Winner swaps out', 'Rematch whenever'],
  ['Which skill would you most like to master?', 'Drawing', 'An instrument', 'A new language', 'Cooking'],
  ['Which extra would you order with a sandwich?', 'Fries', 'Soup', 'Chips', 'A pickle'],
  [
    'Which should a video game tutorial teach first?',
    'Movement',
    'The goal',
    'Special abilities',
    'How to retry',
  ],
  ['Pick a screen-free evening activity.', 'Card games', 'Cooking', 'A bike ride', 'Reading'],
  ['Which makes a scavenger hunt better?', 'Photo clues', 'Riddles', 'A map', 'A time limit'],
  ['Choose a robot sidekick feature.', 'Flight', 'Extra storage', 'Translation', 'A flashlight'],
  ['Which level setting deserves more games?', 'Rooftops', 'Caves', 'Train stations', 'Forest canopies'],
];
const models = [
  [44, 27, 18, 11],
  [39, 32, 19, 10],
  [51, 21, 17, 11],
  [47, 23, 16, 14],
  [36, 29, 23, 12],
  [42, 31, 15, 12],
  [48, 24, 18, 10],
];
export const majorityCount = banks.length;
export const play: Play = (ctx) => {
  roundGame(ctx, rotation(banks, ctx.seed, 7), 100, ([prompt, ...answers], i, answer) => {
    const original = banks.findIndex((bank) => bank[0] === prompt);
    const distribution = models[original % models.length];
    const shown = shuffle(
      answers.map((text, j) => ({ text, pct: distribution[j] })),
      ctx.round(i),
    );
    screen(
      ctx,
      `Poll ${i + 1} of 7`,
      prompt,
      `<p>Predict the leading answer. The distribution uses simulated estimates.</p><div class="choices" data-answer>${shown.map(({ text }, j) => `<button class="btn subtle choice" data-choice="${j}">${esc(text)}</button>`).join('')}</div><div data-feedback></div>`,
    );
    ctx.root.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((button, j) =>
      button.addEventListener('click', () => {
        button.classList.add('selected');
        answer(
          Math.round((100 * shown[j].pct) / distribution[0]),
          `${shown[j].text} · ${shown[j].pct}% simulated`,
          `<p>Simulated estimates</p><div class="meter-list">${[...shown]
            .sort((a, b) => b.pct - a.pct)
            .map(
              ({ text, pct }) =>
                `<div><div class="meter-row"><span>${esc(text)}</span><b>${pct}%</b></div><div class="meter-track"><div class="meter-fill" style="width:${pct}%"></div></div></div>`,
            )
            .join('')}</div>`,
        );
      }),
    );
  });
};
