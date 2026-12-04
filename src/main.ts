import './style.css';
import './dashboard.css';
import { categories, games, gamePath, type Category, type GameMeta } from './registry.ts';
import { countdown, dailyId, dailySeed, displayDay, nextReset, practiceSeed } from './daily.ts';
import { store, streak, storageAvailable, type Mode } from './store.ts';
import { context, type Play } from './game.ts';
import { cover } from './covers.ts';
import { copy, esc, fmt, get, icon, thumbnail, tone } from './ui.ts';

const portable = import.meta.env.MODE === 'portable';
const route = () =>
  portable
    ? new URL(location.hash.startsWith('#/') ? location.hash.slice(1) : '/', 'https://rhs-games.github.io')
    : location;
const modules = import.meta.glob<{ play: Play }>('./games/*.ts');
const app = get(document, '#app');
let day = dailyId(),
  reset = nextReset(),
  routeToken = 0;
let abort: AbortController | undefined,
  active = false;
let category: Category = 'All Games',
  search = '',
  collection: 'all' | 'recent' | 'favorites' = 'all';
const dailyGames = games.filter((g) => g.daily);
const showcase = ['apex', 'spectrum', 'lockdown', 'one-shot', 'stacked'];
const libraryOrder = [...showcase, ...games.map((game) => game.id).filter((id) => !showcase.includes(id))];
let featuredIndex = 0;
const gameFor = (id: string) => games.find((game) => game.id === id);
const achievements = () =>
  [
    ['First clear', 'Finish any game.', store.state.played > 0],
    ['Daily regular', 'Play on three consecutive Eastern dates.', streak(day) >= 3],
    [
      'Full circuit',
      'Complete all 12 dailies on the same date.',
      Object.values(store.state.daily).some((r) => dailyGames.every((g) => store.result(g.id, r.day))),
    ],
    [
      'Arcade sampler',
      'Finish five different games.',
      new Set([...Object.values(store.state.daily), ...Object.values(store.state.practice)].map((r) => r.id))
        .size >= 5,
    ],
  ] as const;
const brand = `<a data-nav href="/" class="brand" aria-label="RHS-Unblocked home"><img src="/logo.svg" alt="" width="38" height="38"><span>RHS<span class="brand-dash">-</span>Unblocked</span></a>`;

function sidebar(path: string) {
  const activeView = path === '/' && collection === 'favorites' ? '/?view=favorites' : path;
  const dailyDone = dailyGames.filter((game) => store.result(game.id, day)).length;
  const quickPlay = [...new Set([...store.state.recent, 'apex', 'spectrum', 'lockdown', 'stacked'])]
    .slice(0, 4)
    .map((id) => gameFor(id)!);
  return `<aside class="sidebar">
    ${brand}
    <nav class="sidebar-nav" aria-label="Main navigation">
      ${[
        ['/', 'grid', 'Library'],
        ['/daily/', 'calendar', 'Daily'],
        ['/?view=favorites', 'star', 'Saved'],
        ['/stats/', 'chart', 'Stats'],
      ]
        .map(
          ([href, glyph, label]) =>
            `<a data-nav href="${href}" ${activeView === href ? 'aria-current="page"' : ''}>${icon(glyph, 17)}<span>${label}</span></a>`,
        )
        .join('')}
    </nav>
    <section class="quick-play" aria-label="Quick play">
      <h2>Quick play</h2>
      ${quickPlay.map((game) => `<a data-nav href="${gamePath(game.id)}" style="--accent:${game.accent};--ink:${game.ink}"><span class="quick-art">${cover(game)}</span><span><b>${game.name}</b><small>${game.categories[0]}</small></span>${icon('play', 13)}</a>`).join('')}
    </section>
    <a data-nav href="/daily/" class="daily-widget">
      <span>${icon('calendar', 15)}<b>Daily challenges</b><small>${dailyDone}/12</small></span>
      <progress value="${dailyDone}" max="12" aria-label="Daily challenges completed"></progress>
      ${clock()}
    </a>
  </aside>`;
}
function header(path: string) {
  return `<header class="dashboard-top">
    <form class="dashboard-search" role="search"><label for="game-search">${icon('search', 17)}<span class="sr-only">Search games</span></label><input id="game-search" type="search" placeholder="Search for games" value="${esc(search)}" autocomplete="off"><kbd aria-hidden="true">/</kbd></form>
    <div class="top-actions">
      <a data-nav href="/?view=favorites" class="btn icon-btn subtle top-saved" aria-label="Saved games" title="Saved games">${icon('star', 17)}</a>
      <button data-random class="btn icon-btn subtle" aria-label="Random game" title="Random game">${icon('shuffle', 17)}</button>
      <a data-nav href="/settings/" class="btn icon-btn subtle" aria-label="Settings" title="Settings" ${path === '/settings/' ? 'aria-current="page"' : ''}>${icon('settings', 17)}</a>
      <a data-nav href="/stats/" class="profile-link" aria-label="Personal stats"><span class="profile-mark">${icon('bolt', 17)}</span><span><b>Local player</b><small>Personal stats</small></span></a>
    </div>
  </header>`;
}
const footer = `<footer class="footer"><div class="wrap"><span><b>RHS-Unblocked</b><span class="footer-divider"> / </span>Independent browser arcade</span><span>Independently developed. No official school affiliation.</span></div></footer>`;
function clock() {
  return `<span class="reset-clock">${icon('clock', 15)} <span>Resets in</span> <b data-clock>${countdown(reset - Date.now())}</b></span>`;
}
function status(game: GameMeta) {
  if (!game.daily) return '';
  return store.result(game.id, day)
    ? `<span class="daily-badge done">${icon('check', 12)} Done</span>`
    : `<span class="daily-badge"><i></i> Daily</span>`;
}
function card(game: GameMeta) {
  const fav = store.state.favorites.includes(game.id);
  return `<article class="card" style="--accent:${game.accent};--ink:${game.ink}"><a data-nav href="${gamePath(game.id)}" class="card-link" aria-label="Play ${game.name}"><div class="thumb">${cover(game)}<div class="card-status">${status(game)}</div></div><div class="card-info"><div class="card-title"><h3>${game.name}</h3><span class="card-arrow">${icon('arrow', 17)}</span></div><p>${game.description}</p><div class="card-meta"><span>${game.categories.join(' · ')}</span><span class="difficulty ${game.difficulty.toLowerCase()}"><i></i>${game.difficulty}</span></div></div></a><button class="card-fav ${fav ? 'saved' : ''}" data-fav="${game.id}" aria-label="Favorite ${game.name}" aria-pressed="${fav}">${icon('star', 16)}</button></article>`;
}
function featuredView() {
  const activeGame = gameFor(showcase[featuredIndex])!;
  const length = showcase.length;
  const offsets = [-2, -1, 1, 2];
  return `<div class="spotlight-stage">
    ${offsets
      .map((offset) => {
        const index = (featuredIndex + offset + length) % length;
        const game = gameFor(showcase[index])!;
        return `<button class="spotlight-peek peek-${offset < 0 ? 'left' : 'right'} peek-${Math.abs(offset)}" data-feature-index="${index}" aria-label="Feature ${game.name}" style="--accent:${game.accent};--ink:${game.ink}">${cover(game)}</button>`;
      })
      .join('')}
    <article class="spotlight-main" style="--accent:${activeGame.accent};--ink:${activeGame.ink}">
      ${cover(activeGame)}
      <div class="spotlight-copy">
        <span class="spotlight-category"><i></i> ${activeGame.daily ? 'Featured daily' : 'Featured arcade'}</span>
        <h1>${activeGame.name}</h1>
        <p>${activeGame.description}</p>
        <div class="spotlight-actions"><a class="btn spotlight-play" data-nav href="${gamePath(activeGame.id)}${activeGame.daily ? '?mode=daily' : ''}">${icon('play', 17)} Play now</a><span>${activeGame.categories[0]}</span></div>
      </div>
    </article>
  </div>
  <div class="spotlight-controls">
    <div class="spotlight-dots" aria-label="Featured games">${showcase.map((id, i) => `<button data-feature-index="${i}" data-feature-dot aria-label="Show ${gameFor(id)!.name}" aria-pressed="${i === featuredIndex}"></button>`).join('')}</div>
    <div class="spotlight-arrows"><button class="btn icon-btn subtle" data-feature-step="-1" aria-label="Previous featured game">${icon('back', 15)}</button><button class="btn icon-btn subtle" data-feature-step="1" aria-label="Next featured game">${icon('arrow', 15)}</button></div>
  </div>`;
}
function library() {
  const completed = dailyGames.filter((g) => store.result(g.id, day)).length;
  return `<section class="spotlight" aria-label="Featured games">${featuredView()}</section>
  <section class="library-section" id="library" aria-label="Game library">
    <div class="section-heading"><div><h2 id="library-title">Game library <span class="counter">14</span></h2><p class="sr-only" id="library-count" role="status"></p></div><a href="/daily/" data-nav class="text-link library-daily">Daily challenges ${icon('arrow', 16)}</a></div>
    <div class="filterbar"><div class="filters" aria-label="Categories">${categories.map((val) => `<button data-category="${val}" aria-pressed="${category === val}">${val}</button>`).join('')}</div><div class="collections"><button data-collection="recent" aria-pressed="${collection === 'recent'}">${icon('clock', 16)} Recent</button><button data-collection="favorites" aria-pressed="${collection === 'favorites'}">${icon('star', 16)} Favorites</button></div></div>
    <div class="card-grid" id="grid"></div>
  </section>
  <aside class="library-summary"><span>${icon('calendar')} <b>${completed} of 12</b> daily challenges completed</span><span>${icon('flame')} <b>${streak(day)}</b> day streak</span><a data-nav href="/stats/" class="text-link">Personal stats ${icon('arrow', 16)}</a></aside>`;
}
function portableLinks(root: ParentNode) {
  if (!portable) return;
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a[data-nav][href^="/"]')) {
    link.setAttribute('href', '#' + link.getAttribute('href'));
  }
}
function populate() {
  const grid = document.getElementById('grid');
  if (!grid) return;
  const list =
    collection === 'recent'
      ? store.state.recent.map(gameFor).filter((g): g is GameMeta => !!g)
      : libraryOrder.map((id) => gameFor(id)!);
  const q = search.trim().toLowerCase();
  const filtered = list.filter(
    (g) =>
      (collection !== 'favorites' || store.state.favorites.includes(g.id)) &&
      (category === 'All Games' ||
        (category === 'Daily Challenges' ? g.daily : g.categories.includes(category))) &&
      `${g.name} ${g.description} ${g.categories.join(' ')}`.toLowerCase().includes(q),
  );
  grid.innerHTML = filtered.length
    ? filtered.map(card).join('')
    : `<div class="empty">${q ? 'No games match your search.' : collection === 'favorites' ? 'Favorite games using the star on a game card.' : collection === 'recent' ? 'Your recently played games will appear here.' : 'No games in this view.'}</div>`;
  const main = get(app, '#main');
  main.classList.toggle('library-filtered', !!q || collection !== 'all');
  const label =
    collection === 'favorites' ? 'Saved games' : collection === 'recent' ? 'Recently played' : 'Game library';
  get(app, '#library-title').innerHTML = `${label} <span class="counter">${filtered.length}</span>`;
  get(app, '#library-count').textContent = `${filtered.length} games shown`;
  portableLinks(grid);
}
function dailyPage() {
  const complete = dailyGames.filter((game) => store.result(game.id, day));
  const dates = [...new Set(Object.values(store.state.daily).map((r) => r.day))]
    .filter((date) => date !== day)
    .sort()
    .reverse()
    .slice(0, 20);
  return `<section class="page-intro"><div class="eyebrow">${icon('calendar', 17)} ${displayDay(day)}</div><h1>Daily challenges</h1><p>Play today’s challenges in any order. Everyone gets the same set.</p></section>
  <div class="dash-stats"><div>${icon('check')} <b>${complete.length}/12</b> Completed</div><div>${icon('flame')} <b>${streak(day)}</b> day streak</div><div>${clock()}</div></div>
  <div class="daily-list">${dailyGames
    .map((g) => {
      const r = store.result(g.id, day);
      return `<a data-nav class="daily-row" href="${gamePath(g.id)}?mode=daily" style="--accent:${g.accent};--ink:${g.ink}"><span class="row-art">${thumbnail(g)}</span><span><b>${g.name}</b><small>${g.categories.join(' · ')}</small></span><span class="row-score">${r ? `${icon('check', 15)} ${esc(r.summary)}` : g.id === 'one-shot' && store.state.attempts.includes(day) ? 'Attempt used' : 'Play daily'}</span>${icon('arrow', 17)}</a>`;
    })
    .join('')}</div>
  <button class="btn primary" data-share-daily>${icon('copy', 16)} Copy daily summary</button>
  <section class="home-section"><h2>Previous results</h2>${
    dates.length
      ? dates
          .map(
            (date) =>
              `<details class="data-panel"><summary>${displayDay(date)}</summary><ul>${dailyGames
                .map((g) => {
                  const r = store.result(g.id, date);
                  return r ? `<li>${g.name} · ${esc(r.summary)}</li>` : '';
                })
                .join('')}</ul></details>`,
          )
          .join('')
      : '<p class="muted">Past daily results will appear here.</p>'
  }</section>`;
}
function statsPage() {
  const results = [...Object.values(store.state.daily), ...Object.values(store.state.practice)];
  return `<section class="page-intro"><div class="eyebrow">${icon('chart')} Your arcade</div><h1>Personal stats</h1><p>Records and achievements are saved in this browser.</p></section><div class="dash-stats"><div>${icon('play')} <b>${store.state.played}</b> games finished</div><div>${icon('flame')} <b>${streak(day)}</b> day streak</div><div>${icon('trophy')} <b>${achievements().filter((a) => a[2]).length}/4</b> achievements</div></div><section class="home-section"><h2>Personal records</h2><div class="record-list">${games
    .map((g) => {
      const daily = results
        .filter((r) => r.id === g.id && r.mode === 'daily')
        .sort((a, b) => b.score - a.score)[0];
      const practice = store.state.practice[g.id];
      return `<div class="record"><a data-nav href="${gamePath(g.id)}">${g.name}</a><span>${daily ? 'Daily · ' + esc(daily.summary) : '—'}</span><span>${practice ? 'Practice · ' + esc(practice.summary) : '—'}</span></div>`;
    })
    .join(
      '',
    )}</div></section><section class="home-section"><h2>Achievements</h2><div class="achievement-grid">${achievements()
    .map(
      ([name, about, earned]) =>
        `<div class="data-panel"><span class="${earned ? 'earned' : 'muted'}">${icon(earned ? 'trophy' : 'star')} ${earned ? 'Unlocked' : 'Locked'}</span><h3>${name}</h3><p>${about}</p></div>`,
    )
    .join('')}</div></section>`;
}
function settingsPage() {
  return `<section class="page-intro"><div class="eyebrow">${icon('settings')} Your arcade</div><h1>Settings</h1><p>Customize your arcade and manage the data saved in this browser.</p></section><div class="settings-stack"><section class="data-panel"><h2>Appearance</h2><label class="setting">Theme <select id="theme"><option value="dark" ${store.state.theme === 'dark' ? 'selected' : ''}>Dark</option><option value="light" ${store.state.theme === 'light' ? 'selected' : ''}>Light</option></select></label></section><section class="data-panel"><h2>Sound</h2><label class="setting">Game effects <input type="checkbox" id="sound" ${store.state.sound ? 'checked' : ''}></label><label class="setting">Volume <input type="range" id="volume" min="0" max="1" step=".05" value="${store.state.volume}"></label></section><section class="data-panel"><h2>Local data</h2><p>Results are tied to this browser and device. Export a backup to move your progress. Importing replaces the local save.</p>${storageAvailable ? '' : '<p class="notice">Storage is unavailable. Progress will last until you close or refresh this page.</p>'}<div class="button-row"><button class="btn subtle" data-export>Export save</button><label class="btn subtle file-btn">Import save<input id="import" type="file" accept=".json,application/json"></label></div><p id="import-status" role="status"></p></section><section class="data-panel"><h2>Content sources</h2><p>Games use bundled reference snapshots. Individual fact reveals link to their sources.</p><a class="text-link" href="https://github.com/RHS-Games/rhs-games.github.io#content">Data credits and licenses</a></section></div>`;
}
function gamePage(g: GameMeta) {
  const latest = store.result(g.id, day);
  const used = g.id === 'one-shot' && store.state.attempts.includes(day);
  const record = store.state.practice[g.id];
  return `<a class="text-link back-link" data-nav href="/">${icon('back', 17)} Game library</a><div class="game-head" style="--accent:${g.accent};--ink:${g.ink}"><div class="game-title-art">${thumbnail(g)}</div><div><div class="eyebrow">${g.categories.join(' · ')} <span class="muted">/ ${g.difficulty}</span></div><h1>${g.name}</h1><p>${g.description}</p></div></div><div class="game-shell" style="--accent:${g.accent};--ink:${g.ink}"><div class="game-toolbar"><div><span id="mode-label">Game setup</span> <span class="muted" id="session-day"></span></div><div id="game-tools"></div></div><div id="game-stage"><div class="game-screen game-lobby"><div class="eyebrow">How to play</div><h2>Ready to play?</h2><p>${g.instructions}</p>${record ? `<p>Practice record · ${esc(record.summary)}</p>` : ''}${latest ? `<p class="notice">Today’s result · ${esc(latest.summary)}</p>` : used ? `<p class="notice">Today’s official attempt has been used.</p>` : ''}<div class="button-row">${g.daily ? `<button class="btn game-primary" data-start="daily" ${latest || used ? 'disabled' : ''}>${icon('play', 16)} Start daily</button>` : ''}<button class="btn ${g.daily ? 'subtle' : 'game-primary'}" data-start="practice">${icon('play', 16)} ${g.daily ? 'Unlimited practice' : 'Start game'}</button></div></div></div></div>`;
}
function applyTheme() {
  document.documentElement.dataset.theme = store.state.theme;
}
function render() {
  abort?.abort();
  abort = undefined;
  active = false;
  routeToken++;
  const { pathname, search: query } = route();
  const params = new URLSearchParams(query);
  const view = params.get('view');
  if (pathname === '/') collection = view === 'favorites' || view === 'recent' ? view : 'all';
  const path = pathname === '/' ? '/' : pathname.replace(/\/+$/, '') + '/';
  const game = path.match(/^\/games\/([a-z-]+)\/$/)?.[1];
  const g = game ? gameFor(game) : undefined;
  document.title = g ? `${g.name} · RHS-Unblocked` : 'RHS-Unblocked · The daily arcade';
  const body = g
    ? gamePage(g)
    : path === '/daily/'
      ? dailyPage()
      : path === '/stats/'
        ? statsPage()
        : path === '/settings/'
          ? settingsPage()
          : path === '/'
            ? library()
            : `<section class="page-intro"><h1>Page not found</h1><a data-nav href="/" class="btn primary">Return to the arcade</a></section>`;
  app.innerHTML = `<div class="arcade-shell">${sidebar(path)}<div class="arcade-content">${header(path)}
    <main class="wrap ${g ? 'game-main' : ''}" id="main" tabindex="-1">${body}</main>
    ${footer}</div></div>`;
  applyTheme();
  populate();
  portableLinks(app);
  if (g && params.get('mode') === 'daily')
    app.querySelector<HTMLElement>('[data-start="daily"]:not([disabled])')?.focus({ preventScroll: true });
}
function navigate(url: string) {
  const current = route();
  if (current.pathname + current.search !== url) history.pushState({}, '', portable ? '#' + url : url);
  scrollTo(0, 0);
  render();
}
async function start(g: GameMeta, mode: Mode) {
  if (
    mode === 'daily' &&
    (!g.daily || store.result(g.id, day) || (g.id === 'one-shot' && store.state.attempts.includes(day)))
  )
    return;
  abort?.abort();
  const controller = new AbortController();
  abort = controller;
  active = true;
  const token = routeToken,
    sessionDay = dailyId(),
    seed = mode === 'daily' ? dailySeed(g.id, sessionDay) : practiceSeed(g.id);
  const stage = get(app, '#game-stage'),
    tools = get(app, '#game-tools');
  get(app, '#mode-label').textContent = mode === 'daily' ? 'Daily challenge' : 'Unlimited';
  get(app, '#session-day').textContent = mode === 'daily' ? displayDay(sessionDay) : '';
  tools.innerHTML =
    g.id === 'one-shot' && mode === 'daily'
      ? ''
      : `<button class="btn subtle compact" data-restart="${mode}">Restart</button>`;
  stage.innerHTML = '<div class="game-screen" role="status">Loading game…</div>';
  try {
    const module = await modules[`./games/${g.id}.ts`]();
    if (controller.signal.aborted || token !== routeToken) return;
    if (mode === 'daily' && g.id === 'one-shot') {
      const claim = () => (controller.signal.aborted ? false : store.claim(sessionDay));
      const accepted = navigator.locks ? await navigator.locks.request('rhs-one-shot', claim) : claim();
      if (controller.signal.aborted || token !== routeToken) return;
      if (!accepted) {
        render();
        return;
      }
    }
    store.visit(g.id);
    module.play(
      context(stage, g, seed, sessionDay, mode, controller.signal, (score, max, summary, parts) => {
        if (controller.signal.aborted) return;
        active = false;
        controller.abort();
        tone(score > 0);
        const r = store.record({ id: g.id, day: sessionDay, mode, score, max, summary, parts });
        tools.innerHTML = '';
        stage.innerHTML = `<div class="game-screen result-screen"><div class="eyebrow">${icon('trophy', 17)} ${mode === 'daily' ? 'Daily result' : 'Final result'}</div><h2>${esc(r.summary)}</h2><p>${mode === 'daily' ? displayDay(sessionDay) : 'Unlimited play'}</p>${parts?.length ? `<ul class="parts">${parts.map((p) => `<li><b>${esc(p.label)}</b><span>${esc(p.value)}</span></li>`).join('')}</ul>` : ''}<div class="button-row"><button class="btn game-primary" data-start="practice">${g.daily ? 'Play practice' : 'Play again'}</button><button class="btn subtle" id="share-result">${icon('copy', 16)} Copy result</button>${g.daily ? '<a class="btn subtle" href="/daily/" data-nav>Daily dashboard</a>' : ''}</div></div>`;
        portableLinks(stage);
        get(stage, '[data-start]').focus({ preventScroll: true });
        get(stage, '#share-result').addEventListener(
          'click',
          (e) =>
            void copy(
              `RHS-Unblocked · ${g.name} · ${mode === 'daily' ? sessionDay : 'Unlimited'}\n${r.summary}\nhttps://rhs-games.github.io${gamePath(g.id)}`,
              e.currentTarget as HTMLElement,
            ),
        );
      }),
    );
  } catch (error) {
    console.error(error);
    controller.abort();
    active = false;
    stage.innerHTML = `<div class="game-screen"><h2>Game could not load</h2><button class="btn subtle" data-start="${mode}">Try again</button></div>`;
  }
}
app.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('a,button');
  if (!el) return;
  if (el instanceof HTMLAnchorElement && el.hasAttribute('data-nav')) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(el.getAttribute('href')!.replace(/^#/, ''));
    return;
  }
  if ('random' in el.dataset) {
    const pool = games.filter((g) => gamePath(g.id) !== route().pathname);
    navigate(gamePath(pool[Math.floor(Math.random() * pool.length)].id));
  }
  if (el.dataset.fav) {
    store.favorite(el.dataset.fav);
    if (collection === 'favorites') populate();
    else {
      const saved = store.state.favorites.includes(el.dataset.fav);
      el.classList.toggle('saved', saved);
      el.setAttribute('aria-pressed', String(saved));
    }
  }
  if (el.dataset.category) {
    category = el.dataset.category as Category;
    app
      .querySelectorAll<HTMLElement>('[data-category]')
      .forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.category === category)));
    populate();
  }
  if (el.dataset.collection) {
    const next = el.dataset.collection;
    navigate(collection === next ? '/' : '/?view=' + next);
    get(app, `[data-collection="${next}"]`).focus({ preventScroll: true });
  }
  if (el.dataset.featureIndex || el.dataset.featureStep) {
    const step = Number(el.dataset.featureStep ?? 0);
    featuredIndex = el.dataset.featureIndex
      ? Number(el.dataset.featureIndex)
      : (featuredIndex + step + showcase.length) % showcase.length;
    const panel = get(app, '.spotlight');
    panel.innerHTML = featuredView();
    portableLinks(panel);
    get(
      panel,
      step ? `[data-feature-step="${step}"]` : `[data-feature-dot][data-feature-index="${featuredIndex}"]`,
    ).focus({ preventScroll: true });
  }
  const mode = el.dataset.start || el.dataset.restart;
  if (mode) {
    const g = gameFor(route().pathname.split('/')[2]);
    if (g) void start(g, mode as Mode);
  }
  if ('shareDaily' in el.dataset) {
    const rows = dailyGames.flatMap((g) => {
      const r = store.result(g.id, day);
      return r ? [`${g.name} · ${r.summary}`] : [];
    });
    void copy(
      `RHS-Unblocked Daily · ${day}\n${rows.length}/12 finished\n${rows.join('\n')}\nhttps://rhs-games.github.io/daily/`,
      el,
    );
  }
  if ('export' in el.dataset) {
    const url = URL.createObjectURL(new Blob([store.export()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rhs-unblocked-save.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
});
app.addEventListener('submit', (event) => {
  if (!(event.target instanceof HTMLFormElement) || !event.target.matches('.dashboard-search')) return;
  event.preventDefault();
  if (route().pathname !== '/') navigate('/');
  else populate();
});
document.addEventListener('keydown', (event) => {
  const target = event.target;
  if (
    event.key !== '/' ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    active ||
    (target instanceof HTMLElement && (target.matches('input, textarea, select') || target.isContentEditable))
  )
    return;
  event.preventDefault();
  get(app, '#game-search').focus();
});
app.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.type === 'search') {
    search = el.value;
    populate();
  }
  if (el.id === 'volume') store.setVolume(Number(el.value));
});
app.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id === 'theme') {
    store.setTheme(el.value === 'light' ? 'light' : 'dark');
    applyTheme();
  }
  if (el.id === 'sound') {
    store.setSound(el.checked);
    tone();
  }
  if (el.id === 'import' && el.files?.[0]) {
    const status = get(app, '#import-status');
    void el.files[0]
      .text()
      .then((raw) => {
        store.import(raw);
        render();
        get(app, '#import-status').textContent = 'Save imported.';
      })
      .catch(() => {
        status.textContent = 'Could not import this save.';
      });
  }
});
window.addEventListener('popstate', render);
if (portable)
  get(document, '.skip').addEventListener('click', (event) => {
    event.preventDefault();
    get(document, '#main').focus();
  });
function updateClock() {
  const now = Date.now(),
    current = dailyId(now);
  if (current !== day) {
    day = current;
    reset = nextReset(now);
    if (!active) render();
  }
  for (const el of app.querySelectorAll('[data-clock]')) el.textContent = countdown(reset - now);
}
setInterval(updateClock, 1000);
document.addEventListener('visibilitychange', updateClock);
render();
