// The deal finder itself: hash routes, search, filters and sorting.
// The whole state lives in the hash, so a filtered view is a link you can
// share — and so a screenshot can open the site already filtered.
//
//   #/                                   the deal board
//   #/?q=airpods&cat=Audio&store=Amazon&min=40&sort=pct
//                                         the board, filtered
//   #/deal/<id>                          one deal's page
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from './data.js';
import { dealPage, dealRows, homePage, missingPage } from './views.js';
import { dealScore, discountPct, dollarsSaved, verdictRank } from './verdict.js';

const app = document.getElementById('app');

const CATEGORIES = ['All', ...new Set(deals.map((d) => d.category))].sort((a, b) =>
  a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b),
);
const STORES = ['All', ...new Set(deals.map((d) => d.store))].sort((a, b) =>
  a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b),
);

export function totals() {
  const count = deals.length;
  const stores = new Set(deals.map((d) => d.store)).size;
  const newLows = deals.filter((d) => d.verdict === 'NEW LOW').length;
  const avgPct = Math.round(deals.reduce((s, d) => s + discountPct(d), 0) / count);
  const totalSaved = deals.reduce((s, d) => s + dollarsSaved(d), 0);
  return { count, stores, newLows, avgPct, totalSaved };
}

function readState() {
  const params = new URLSearchParams(location.hash.replace(/^#\/\??/, ''));
  const q = params.get('q') ?? '';
  const cat = params.get('cat') ?? 'All';
  const store = params.get('store') ?? 'All';
  const min = Number(params.get('min') ?? 0) || 0;
  const sort = params.get('sort') ?? 'best';
  return {
    q,
    cat: CATEGORIES.includes(cat) ? cat : 'All',
    store: STORES.includes(store) ? store : 'All',
    min: [0, 20, 30, 40, 50].includes(min) ? min : 0,
    sort: ['best', 'pct', 'saved', 'price', 'az'].includes(sort) ? sort : 'best',
    categories: CATEGORIES,
    stores: STORES,
  };
}

function writeState(state, replace) {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.cat !== 'All') params.set('cat', state.cat);
  if (state.store !== 'All') params.set('store', state.store);
  if (state.min) params.set('min', String(state.min));
  if (state.sort !== 'best') params.set('sort', state.sort);
  const query = params.toString();
  const next = query ? `#/?${query}` : '#/';
  if (replace) history.replaceState(null, '', next);
  else location.hash = next;
}

export function applyFilters(state) {
  const q = state.q.trim().toLowerCase();
  let out = deals.filter((d) => {
    if (state.cat !== 'All' && d.category !== state.cat) return false;
    if (state.store !== 'All' && d.store !== state.store) return false;
    if (discountPct(d) < state.min) return false;
    if (q && !`${d.title} ${d.store} ${d.category} ${d.verdict}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const by = {
    best: (a, b) => verdictRank(a.verdict) - verdictRank(b.verdict) || discountPct(b) - discountPct(a) || dollarsSaved(b) - dollarsSaved(a),
    pct: (a, b) => discountPct(b) - discountPct(a) || dollarsSaved(b) - dollarsSaved(a),
    saved: (a, b) => dollarsSaved(b) - dollarsSaved(a) || discountPct(b) - discountPct(a),
    price: (a, b) => a.price - b.price,
    az: (a, b) => a.title.localeCompare(b.title),
  };
  out = [...out].sort(by[state.sort]);
  return out;
}

function bindControls(state) {
  const search = app.querySelector('#q');
  const sort = app.querySelector('#sort');
  const min = app.querySelector('#min');
  const grid = app.querySelector('#grid');
  const countLine = app.querySelector('#count-line');

  const refreshGrid = () => {
    const filtered = applyFilters(state);
    grid.innerHTML = dealRows(filtered);
    countLine.innerHTML = `Showing <strong>${filtered.length}</strong> of ${deals.length} deals${state.q ? ` for “${state.q.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`)}”` : ''}${state.min ? ` at ${state.min}% off or more` : ''}.`;
  };

  search.addEventListener('input', () => {
    state.q = search.value;
    writeState(state, true);
    refreshGrid();
  });
  sort.addEventListener('change', () => {
    state.sort = sort.value;
    writeState(state, true);
    refreshGrid();
  });
  min.addEventListener('change', () => {
    state.min = Number(min.value);
    writeState(state, true);
    refreshGrid();
  });
  app.querySelectorAll('#cat-chips button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.cat = btn.dataset.cat;
      writeState(state, true);
      render();
    });
  });
  app.querySelectorAll('#store-chips button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.store = btn.dataset.store;
      writeState(state, true);
      render();
    });
  });
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Not found'} | DealSieve — Black Friday 2026`;
    app.innerHTML = found ? dealPage(found, deals) : missingPage();
  } else {
    const state = readState();
    document.title = 'DealSieve — Real Black Friday deals, checked 27 Nov 2026';
    app.innerHTML = homePage(state, applyFilters(state), totals());
    bindControls(state);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();

// Keep the score helper reachable from the console for spot checks.
window.__dealScore = dealScore;
