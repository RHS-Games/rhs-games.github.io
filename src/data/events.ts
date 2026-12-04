import films from './films.json' with { type: 'json' };
export interface EventFact {
  name: string;
  date: string;
  source: string;
}
const rows: [string, string, string][] = [
  ['US patent issued for Bell’s telephone', '1876-03-07', 'https://patents.google.com/patent/US174465A/en'],
  ['Eiffel Tower inaugurated', '1889-03-31', 'https://www.toureiffel.paris/en/the-monument/history'],
  ['New York City’s first subway opens', '1904-10-27', 'https://www.nytransitmuseum.org/'],
  [
    'The Golden Gate Bridge opens to pedestrians',
    '1937-05-27',
    'https://www.goldengate.org/bridge/history-research/',
  ],
  [
    'The first United Nations Charter enters into force',
    '1945-10-24',
    'https://www.un.org/en/about-us/history-of-the-un',
  ],
  [
    'Brown v. Board of Education is decided',
    '1954-05-17',
    'https://www.archives.gov/milestone-documents/brown-v-board-of-education',
  ],
  ['Disneyland opens its gates for the dedication', '1955-07-17', 'https://d23.com/a-to-z/disneyland/'],
  [
    'The first Grammy Awards are presented',
    '1959-05-04',
    'https://www.grammy.com/awards/1st-annual-grammy-awards',
  ],
  [
    'The first American launches into space',
    '1961-05-05',
    'https://www.nasa.gov/mission/mercury-redstone-3/',
  ],
  ['Telstar 1 communications satellite launches', '1962-07-10', 'https://www.nasa.gov/history/'],
  [
    'The first Super Bowl takes place',
    '1967-01-15',
    'https://www.profootballhof.com/football-history/super-bowl-history/',
  ],
  ['Apollo 11 launches from Kennedy Space Center', '1969-07-16', 'https://www.nasa.gov/mission/apollo-11/'],
  ['First Earth Day is held', '1970-04-22', 'https://www.earthday.org/history/'],
  ['Skylab launches', '1973-05-14', 'https://www.nasa.gov/mission/skylab/'],
  ['Viking 1 lands on Mars', '1976-07-20', 'https://science.nasa.gov/mission/viking/'],
  ['Voyager 1 launches', '1977-09-05', 'https://science.nasa.gov/mission/voyager/voyager-1/'],
  ['Apple unveils the Macintosh', '1984-01-24', 'https://www.computerhistory.org/timeline/1984/'],
  ['Game Boy launches in Japan', '1989-04-21', 'https://www.nintendo.co.jp/corporate/en/history/index.html'],
  ['Berlin Wall border crossings open', '1989-11-09', 'https://www.stiftung-berliner-mauer.de/en'],
  [
    'Hubble’s first space servicing mission launches',
    '1993-12-02',
    'https://science.nasa.gov/mission/hubble/',
  ],
  [
    'Original PlayStation launches in Japan',
    '1994-12-03',
    'https://www.playstation.com/en-us/playstation-history/',
  ],
  ['Windows 95 launches', '1995-08-24', 'https://news.microsoft.com/'],
  ['Mars Pathfinder lands', '1997-07-04', 'https://science.nasa.gov/mission/mars-pathfinder/'],
  [
    'Original Xbox goes on sale in North America',
    '2001-11-15',
    'https://news.xbox.com/en-us/2021/11/15/xbox-20th-anniversary/',
  ],
  [
    'Beijing Summer Olympic opening ceremony',
    '2008-08-08',
    'https://www.olympics.com/en/olympic-games/beijing-2008',
  ],
  ['Minecraft 1.0 is released at MineCon', '2011-11-18', 'https://www.minecraft.net/en-us/about-minecraft'],
  ['New Horizons flies past Pluto', '2015-07-14', 'https://science.nasa.gov/mission/new-horizons/'],
  ['Nintendo Switch launches', '2017-03-03', 'https://www.nintendo.co.jp/corporate/en/history/index.html'],
  [
    'Perseverance rover lands on Mars',
    '2021-02-18',
    'https://science.nasa.gov/mission/mars-2020-perseverance/',
  ],
  ['Artemis I launches', '2022-11-16', 'https://www.nasa.gov/mission/artemis-i/'],
  [
    'Paris Summer Olympics opening ceremony',
    '2024-07-26',
    'https://www.olympics.com/en/olympic-games/paris-2024',
  ],
];
export const events: EventFact[] = [
  ...rows.map(([name, date, source]) => ({ name, date, source })),
  ...films.map(([title, date]) => ({
    name: `${title} · recorded theatrical release`,
    date,
    source: 'https://github.com/vega/vega-datasets/blob/main/data/movies.json',
  })),
];
