export const categories = [
  'All Games',
  'Daily Challenges',
  'Arcade',
  'Trivia',
  'Logic',
  'Skill',
  'Racing',
] as const;
export type Category = (typeof categories)[number];
export interface GameMeta {
  id: string;
  name: string;
  description: string;
  categories: Category[];
  difficulty: 'Easy' | 'Medium' | 'Hard';
  accent: string;
  ink: string;
  daily: boolean;
  instructions: string;
}
export const games: GameMeta[] = [
  {
    id: 'ballpark',
    name: 'Ballpark',
    description: 'Get close enough to the real number.',
    categories: ['Trivia', 'Logic'],
    difficulty: 'Medium',
    accent: '#7ff0b3',
    ink: '#12382a',
    daily: true,
    instructions: 'Estimate seven real quantities. Closer guesses earn up to 1,000 points per question.',
  },
  {
    id: 'instinct',
    name: 'Instinct',
    description: 'Seven quick tests of your senses.',
    categories: ['Skill', 'Logic'],
    difficulty: 'Medium',
    accent: '#ffd578',
    ink: '#473415',
    daily: true,
    instructions:
      'Take seven tests covering reaction, angle, timing, memory, distance, precision and patterns. Each test contributes equally to your score.',
  },
  {
    id: 'apex',
    name: 'Apex',
    description: 'Race the clock and chase your ghost.',
    categories: ['Racing', 'Arcade', 'Skill'],
    difficulty: 'Hard',
    accent: '#ff8c79',
    ink: '#502622',
    daily: true,
    instructions:
      'Pass each checkpoint in sequence and finish three laps. Use WASD or the arrow keys to drive and Space to drift. Beat your fastest completed run on the same track.',
  },
  {
    id: 'chronology',
    name: 'Chronology',
    description: 'Put milestones in historical order.',
    categories: ['Trivia', 'Logic'],
    difficulty: 'Medium',
    accent: '#cfafff',
    ink: '#382450',
    daily: true,
    instructions:
      'Drag events or use the move buttons to arrange them from earliest to latest. Pairs sharing a date can be placed in either order.',
  },
  {
    id: 'majority',
    name: 'Majority',
    description: 'Pick the answer you think leads the pack.',
    categories: ['Trivia'],
    difficulty: 'Easy',
    accent: '#f7a7cb',
    ink: '#49243b',
    daily: true,
    instructions:
      'Pick the answer you think would be the most popular. Each round uses a labeled simulated distribution. The leading answer earns 100 points.',
  },
  {
    id: 'intersection',
    name: 'Intersection',
    description: 'Find an answer that fits both clues.',
    categories: ['Trivia', 'Logic'],
    difficulty: 'Hard',
    accent: '#7ed9f9',
    ink: '#163944',
    daily: true,
    instructions:
      'Select a square and guess something that matches both its row and column. You have nine guesses and can use each answer once.',
  },
  {
    id: 'trajectory',
    name: 'Trajectory',
    description: 'Draw what you think happens next.',
    categories: ['Logic', 'Skill'],
    difficulty: 'Medium',
    accent: '#75e6d1',
    ink: '#173a37',
    daily: true,
    instructions:
      'Continue a real historical graph on the shaded side. Drag to draw or set individual values with the sliders. The result compares your line with the recorded data.',
  },
  {
    id: 'spectrum',
    name: 'Spectrum',
    description: 'Memorize a color and mix it from memory.',
    categories: ['Skill'],
    difficulty: 'Easy',
    accent: '#c8abff',
    ink: '#332354',
    daily: true,
    instructions:
      'Study each color for three seconds. Mix it from memory with the sliders or color picker. Five rounds measure perceptual color similarity.',
  },
  {
    id: 'overclock',
    name: 'Overclock',
    description: 'Six rapid-fire games. Three lives.',
    categories: ['Arcade', 'Skill'],
    difficulty: 'Hard',
    accent: '#ffb376',
    ink: '#472a18',
    daily: false,
    instructions:
      'Clear increasingly fast microgames. Read the goal at the start of each stage. Three misses end your run. Consecutive wins build your combo.',
  },
  {
    id: 'pricepoint',
    name: 'Pricepoint',
    description: 'Guess what seven products cost.',
    categories: ['Trivia', 'Logic'],
    difficulty: 'Medium',
    accent: '#a5e985',
    ink: '#273c22',
    daily: true,
    instructions:
      'Guess the documented US price for seven products. Prices are tied to the stated reference period. Closer guesses earn more points.',
  },
  {
    id: 'one-shot',
    name: 'One Shot',
    description: 'Make every jump count. You get one life.',
    categories: ['Arcade', 'Skill'],
    difficulty: 'Hard',
    accent: '#ffca72',
    ink: '#483318',
    daily: true,
    instructions:
      'Reach the exit without touching spikes or moving hazards. Move with A/D or arrows. Jump with Space, W or Up. Daily gives you one attempt. Practice is unlimited.',
  },
  {
    id: 'blacklist',
    name: 'Blacklist',
    description: 'Think fast with one letter off-limits.',
    categories: ['Trivia', 'Logic'],
    difficulty: 'Hard',
    accent: '#ff97a4',
    ink: '#4a2230',
    daily: true,
    instructions:
      'Name something that fits the category and avoids the banned letter and any listed answers. You can retry within the time limit.',
  },
  {
    id: 'lockdown',
    name: 'Lockdown',
    description: 'Follow the clues and find a way out.',
    categories: ['Logic'],
    difficulty: 'Hard',
    accent: '#90aaff',
    ink: '#232e50',
    daily: true,
    instructions:
      'Inspect objects, decode patterns, collect items and unlock connected puzzles. Hints cost points. Your completion time is tracked.',
  },
  {
    id: 'stacked',
    name: 'Stacked',
    description: 'Drop blocks and build skyward.',
    categories: ['Arcade', 'Skill'],
    difficulty: 'Easy',
    accent: '#a6e2ff',
    ink: '#203a54',
    daily: false,
    instructions:
      'Tap the game area or press Space to drop the moving block. Overhangs fall. Perfect placements build a combo and can restore width.',
  },
];
export const ids = games.map((game) => game.id);
export const gamePath = (id: string) => `/games/${id}/`;
export const pages = ['/daily/', '/stats/', '/settings/', ...ids.map(gamePath)];
