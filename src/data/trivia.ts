import { places, type Named } from './geo.ts';
import elements from './elements.json' with { type: 'json' };
import mammals from './mammals.json' with { type: 'json' };
import teams from './teams.json' with { type: 'json' };
import films from './films.json' with { type: 'json' };
import gaming from './gaming-trends.json' with { type: 'json' };

export interface TriviaEntry extends Named {
  tags: string[];
}
export const entries: TriviaEntry[] = [
  ...places.map((p) => ({
    name: p.name,
    aliases: p.aliases,
    tags: [
      'UN members',
      p.region,
      ...(p.inland ? ['Landlocked UN members'] : []),
      ...(p.area > 1e6 ? ['Countries above 1 million km²'] : []),
    ],
  })),
  ...elements.map(([name, symbol, number]) => ({
    name: String(name),
    aliases: [
      String(symbol),
      ...(name === 'Aluminium' ? ['Aluminum'] : name === 'Sulfur' ? ['Sulphur'] : []),
    ],
    tags: ['Chemical elements', Number(number) <= 30 ? 'First 30 elements' : 'Elements 31–118'],
  })),
  ...mammals.map((text) => ({
    name: text,
    aliases: text === 'Grey wolf' ? ['Gray wolf'] : [],
    tags: ['Mammals'],
  })),
  ...teams.map((text) => ({ name: text, aliases: [text.split(' ').at(-1)!], tags: ['2025 MLB teams'] })),
  ...films.map(([name, date]) => ({
    name,
    aliases: name.startsWith('The ') ? [name.slice(4)] : [],
    tags: ['Movie archive', date < '2000' ? 'Movies before 2000' : 'Movies since 2000'],
  })),
  ...gaming.map((series) => ({
    name: series.name.split(' · ')[0],
    aliases: [],
    tags: ['Steam Charts games'],
  })),
  ...[
    'Game Boy',
    'Game Boy Color',
    'Game Boy Advance',
    'Nintendo 64',
    'Nintendo DS',
    'Nintendo 3DS',
    'Nintendo Switch',
    'Nintendo Switch 2',
    'Nintendo Wii',
    'Nintendo Wii U',
    'PlayStation',
    'PlayStation 2',
    'PlayStation 3',
    'PlayStation 4',
    'PlayStation 5',
    'PlayStation Vita',
    'Xbox',
    'Xbox 360',
    'Xbox One',
    'Xbox Series X',
    'Sega Dreamcast',
    'Sega Genesis',
  ].map((name) => ({ name, aliases: [], tags: ['Game systems'] })),
];
export const sources: Record<string, string> = {
  'UN members': 'https://www.un.org/en/about-us/member-states',
  Mammals: 'https://vincentarelbundock.github.io/Rdatasets/doc/MASS/mammals.html',
  'Chemical elements': 'https://iupac.org/what-we-do/periodic-table-of-elements/',
  '2025 MLB teams': 'https://sabr.org/lahman-database/',
  'Movie archive': 'https://github.com/vega/vega-datasets/blob/main/data/movies.json',
  'Steam Charts games': 'https://github.com/rfordatascience/tidytuesday/tree/main/data/2021/2021-03-16',
};
