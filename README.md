# RHS-Unblocked

An independent browser arcade with 14 original games and 12 daily challenges. The site is independently developed and has no official school affiliation.

**Production** [rhs-games.github.io](https://rhs-games.github.io/)

## Run locally

Requires Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

`npm test` checks time-zone transitions, daily determinism, scoring, and content invariants. It samples a year of generated grids, escape rooms, platform geometry, and mazes.

## Deployment

[The GitHub Actions workflow](.github/workflows/pages.yml) tests and builds pull requests and pushes to `main`. It deploys `dist/` to GitHub Pages from `main`. The repository's Pages source is **GitHub Actions**. The site uses root-relative asset URLs for the organization-level domain. [The route build step](scripts/routes.mjs) gives every game and dashboard a real `index.html` so direct links and refreshes work on static hosting.

## Offline preview

Download **RHS-Unblocked-offline** from a pull request's GitHub Actions run, unzip it, and open `RHS-Unblocked.html` in your browser. All 14 games are bundled. To make the file locally, run `npm run build:offline`. Browser settings determine whether progress is saved for a local HTML file. Online and offline copies keep separate progress.

## Architecture

- [Game registry](src/registry.ts) defines game IDs, routes, categories, controls and visual identity. Each module in [src/games](src/games) exports `play(context)` and loads only when someone starts that game.
- [Game context](src/game.ts) supplies round-specific random streams, timers, animation frames, input and results. Leaving a game aborts its active work. Canvas runs the arcade games and the forecasting graph.
- [Daily engine](src/daily.ts) uses the IANA `America/New_York` time zone and seeds games with the content version, date and game ID. Rounds use separate seeds. The dashboard detects midnight while open. An active run keeps its start date. Factual games use seeded rotations of local snapshots. Arcade practice uses independent seeds.
- [Storage](src/store.ts) keeps daily completions, practice records, One Shot claims, Apex ghosts, favorites, recent plays, and settings in versioned local storage. A streak counts consecutive Eastern dates with at least one completed daily. Settings can export and import local data.

To add a game, add its metadata in the registry and a same-ID game module. Give it a thumbnail in [src/ui.ts](src/ui.ts) and use the game context for cleanup and recording. If an existing challenge changes, update the content version so shared daily seeds identify the updated challenge set. Keep existing stored daily results associated with their original version.

## Content

| Game | Bundled content |
| --- | --- |
| Ballpark | 243 reference quantities, including 193 country-area entries |
| Pricepoint | 77 dated US reference prices, including 42 grocery prices |
| Chronology | 78 dated events, including 47 archived film releases |
| Majority | 42 prompts with clearly labeled simulated distributions |
| Intersection and Blacklist | 483 answer records and 150 valid Blacklist category/letter combinations |
| Trajectory | 55 real historical series and 2,817 observations |
| Apex, One Shot and Lockdown | 6 track layouts, 8 platform segment shapes and 5 room settings with randomized clues |

The snapshots in [src/data](src/data) are checked in. Game runtime uses local data only. Most source links are visible in the relevant game. To refresh the content, update the original records or supply fresh snapshots to the extraction scripts in [scripts](scripts). Review changed units, time ranges, ambiguous answers and duplicates, then run the tests and increment the content version. Daily rotation requires no refresh, scheduled job, commit, AI call or paid service.

### Sources and licenses

- Geography uses the [mledoze Countries database](https://github.com/mledoze/countries), adapted under the [Open Database License](src/data/COUNTRIES-LICENSE.md). The Holy See is excluded from the UN member subset.
- Ballpark uses NASA planetary facts, BIPM and NIST reference units, league rulebooks, and source-linked historical and entertainment facts. Pricepoint uses manufacturer launch announcements and official retail references plus [U.S. Bureau of Labor Statistics average prices](https://www.bls.gov/charts/consumer-price-index/consumer-price-index-average-price-data.htm). BLS figures are U.S. government data. Product records are factual excerpts with dates and links in [facts.ts](src/data/facts.ts).
- Chronology uses dates from museum, government, sports and publisher references. The film snapshot preserves a selection of factual title/date pairs from [Vega Datasets’ Movies archive](https://github.com/vega/vega-datasets/blob/main/data/movies.json), originally sourced from The Numbers. The dates identify the release recorded by that archive.
- Trivia uses factual labels from the [MASS mammals dataset](https://vincentarelbundock.github.io/Rdatasets/doc/MASS/mammals.html), [Lahman Baseball Database](https://sabr.org/lahman-database/), and film and gaming snapshots. Element names, symbols and atomic numbers were extracted from [Periodic-Table-JSON](https://github.com/Bowserinator/Periodic-Table-JSON), with attribution under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Trajectory uses [World Bank population](https://data.worldbank.org/indicator/SP.POP.TOTL) and [GDP](https://data.worldbank.org/indicator/NY.GDP.MKTP.CD) series, [ITU internet adoption via World Bank and FRED](https://fred.stlouisfed.org/series/ITNETUSERP2WLD), [NASA GISTEMP](https://data.giss.nasa.gov/gistemp/) (public domain), [Lahman team-season statistics](https://sabr.org/lahman-database/), [Steam Charts concurrency via TidyTuesday](https://github.com/rfordatascience/tidytuesday/tree/main/data/2021/2021-03-16), and [Nash Information Services ticket counts via Pew Research Center](https://www.pewresearch.org/chart/domestic-ticket-sales-plunged-during-the-pandemic-and-still-havent-recovered/). World Bank indicator pages identify their licenses and upstream data providers. The other snapshots retain selected factual observations with their original attribution.

## Limits

The browser's clock determines the active daily date. Shared scores and local saves are self-reported, and clearing browser storage also clears results and ghosts. An interrupted One Shot official attempt remains used for that day. The finite content pools repeat over time. Majority distributions are simulations. Pricepoint prices are historical reference values. A network connection is needed to load the site and its game modules. Normal gameplay makes no live data requests.
