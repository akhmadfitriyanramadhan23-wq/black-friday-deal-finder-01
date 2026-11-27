// HTML for every page of the deal finder, built from the deal data.
// Every value that comes from data is escaped before it goes into the
// page, so a stray character in a title can never break the markup.

import { SOURCES, comparisons } from './data.js';
import { checkedLabel, dealScore, discountPct, dollarsSaved, usd, verdictClass } from './verdict.js';

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const pct = (d) => discountPct(d);

function dealCard(d) {
  return `<article class="card">
  <div class="card-top"><span class="cat">${escape(d.category)}</span><span class="store store-${escape(d.store.toLowerCase().replace(/ /g, '-'))}">${escape(d.store)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="prices"><span class="now">${usd(d.price)}</span> <s class="was">${usd(d.was)}</s> <span class="off">−${pct(d)}%</span></p>
  <p class="save">You save ${usd(dollarsSaved(d))}</p>
  <p class="verdict ${verdictClass(d.verdict)}">${escape(d.verdict)}</p>
  <p class="evidence">${escape(d.evidence)}</p>
  <p class="meta">Checked ${checkedLabel(d.checked)} · ${escape(SOURCES[d.source])}</p>
  <p class="cta"><a href="${escape(d.url)}" rel="noopener nofollow" target="_blank">View at ${escape(d.store)} ↗</a> <a class="details" href="#/deal/${encodeURIComponent(d.id)}">Why this verdict →</a></p>
</article>`;
}

export function dealRows(dealList) {
  if (dealList.length === 0) {
    return '<li class="empty">No deal matches those filters. Loosen the discount or clear the search.</li>';
  }
  return dealList.map((d) => `<li>${dealCard(d)}</li>`).join('');
}

function compareTable() {
  return comparisons
    .map(
      (c) => `<section class="compare-one">
  <h3>${escape(c.product)}</h3>
  <table><thead><tr><th>Store</th><th>Price</th><th></th></tr></thead><tbody>
  ${c.rows
    .map((r, i) => {
      const cheapest = r.price === Math.min(...c.rows.map((x) => x.price));
      const link = r.dealId
        ? `<a href="#/deal/${encodeURIComponent(r.dealId)}">See deal →</a>`
        : '<span class="same">Same price</span>';
      return `<tr class="${cheapest ? 'cheapest' : ''}"><td>${escape(r.store)}${cheapest ? ' ★ cheapest' : ''}</td><td>${usd(r.price)}</td><td>${link}</td></tr>`;
    })
    .join('')}
  </tbody></table>
  <p class="note">${escape(c.note)}</p>
</section>`,
    )
    .join('');
}

export function homePage(state, filtered, totals) {
  return `<section class="hero">
  <p class="kicker">BLACK FRIDAY · 27–30 NOV 2026 · EVERY PRICE CHECKED TODAY</p>
  <h1>Real Black Friday deals, checked — not just claimed.</h1>
  <p class="lede">45 deals at Amazon, Walmart and Best Buy, each read at its store today, Friday 27 November 2026, with the sale price, the usual price, and an honest verdict on whether it is really a deal. No inflated “was” prices slip through: one listing below is flagged <strong>NOT A DEAL</strong>.</p>
  <ul class="stats">
    <li><strong>${totals.count}</strong> deals checked</li>
    <li><strong>${totals.stores}</strong> stores</li>
    <li><strong>${totals.newLows} NEW LOWs</strong> found</li>
    <li><strong>${totals.avgPct}%</strong> average cut</li>
    <li><strong>${usd(totals.totalSaved)}</strong> total savings</li>
  </ul>
</section>
<section class="controls" aria-label="Find a deal">
  <div class="control-row">
    <label class="search-label">Search <input id="q" type="search" placeholder="Try “AirPods”, “TV”, “Dyson”…" value="${escape(state.q)}"></label>
    <label>Sort
      <select id="sort">
        <option value="best" ${state.sort === 'best' ? 'selected' : ''}>Best deals first</option>
        <option value="pct" ${state.sort === 'pct' ? 'selected' : ''}>Biggest % off</option>
        <option value="saved" ${state.sort === 'saved' ? 'selected' : ''}>Biggest $ saved</option>
        <option value="price" ${state.sort === 'price' ? 'selected' : ''}>Lowest price</option>
        <option value="az" ${state.sort === 'az' ? 'selected' : ''}>A–Z</option>
      </select>
    </label>
    <label>Min. discount
      <select id="min">
        <option value="0" ${state.min === 0 ? 'selected' : ''}>Any discount</option>
        <option value="20" ${state.min === 20 ? 'selected' : ''}>20% off or more</option>
        <option value="30" ${state.min === 30 ? 'selected' : ''}>30% off or more</option>
        <option value="40" ${state.min === 40 ? 'selected' : ''}>40% off or more</option>
        <option value="50" ${state.min === 50 ? 'selected' : ''}>50% off or more</option>
      </select>
    </label>
  </div>
  <div class="chips" id="cat-chips">${state.categories
    .map(
      (c) =>
        `<button type="button" data-cat="${escape(c)}" class="${state.cat === c ? 'on' : ''}" aria-pressed="${state.cat === c}">${escape(c)}</button>`,
    )
    .join('')}</div>
  <div class="chips" id="store-chips">${state.stores
    .map(
      (s) =>
        `<button type="button" data-store="${escape(s)}" class="${state.store === s ? 'on' : ''}" aria-pressed="${state.store === s}">${escape(s)}</button>`,
    )
    .join('')}</div>
  <p class="count" id="count-line">Showing <strong>${filtered.length}</strong> of ${totals.count} deals${state.q ? ` for “${escape(state.q)}”` : ''}${state.min ? ` at ${state.min}% off or more` : ''}.</p>
</section>
<ul class="grid" id="grid">${dealRows(filtered)}</ul>
<section class="compare" id="compare">
  <h2>Same product, two stores — who is actually cheaper?</h2>
  <p>Four products are sold at more than one of our stores. The table checks the same item at each store, so a “deal” at one store cannot hide a lower price at another.</p>
  ${compareTable()}
</section>
<section class="method" id="how">
  <h2>How every price was checked</h2>
  <ol>
    <li><strong>Read, not scraped blindly.</strong> Each price was read on Friday 27 November 2026 from a deals source that names the store (Redmond Pie’s Black Friday tracker, TrendThread’s dated diary, DealNews deal pages, US Credit Cards 101) — the source is printed on every deal.</li>
    <li><strong>The maths must add up.</strong> The percentage off is computed from the two prices shown; if a store’s “was” price does not match the product’s standard price, the verdict says so.</li>
    <li><strong>Verdicts are ours, not the store’s.</strong> NEW LOW means the lowest price we have seen for that product; STRONG DEAL is a cut of 30% or more on a real list price; ROUTINE SALE is a small cut on a new product; NOT A DEAL is a “sale” against a “was” price nobody charges.</li>
    <li><strong>Prices move.</strong> Black Friday prices change through the day and stock runs out. Check the price at the store before you pay — the store link on each deal takes you there.</li>
  </ol>
  <p class="sources">Sources: Redmond Pie (100+ Black Friday tech deals, crawled 27 Nov 2026, 06:34 UTC) · TrendThread Black Friday Deals Diary 2026 (updated 27 Nov 2026) · DealNews (deal pages verified 27 Nov 2026) · US Credit Cards 101 (Black Friday guide, updated 27 Nov 2026). DealSieve is an independent finder; it is not affiliated with Amazon, Walmart, Best Buy or any brand listed.</p>
</section>`;
}

export function dealPage(d, siblings) {
  const others = siblings.filter((x) => x.id !== d.id && (x.category === d.category || x.store === d.store)).slice(0, 3);
  return `<p class="back"><a href="#/">← All ${escape(d.category)} deals</a></p>
<article class="detail">
  <div class="detail-top"><span class="cat">${escape(d.category)}</span><span class="store store-${escape(d.store.toLowerCase().replace(/ /g, '-'))}">${escape(d.store)}</span></div>
  <h1>${escape(d.title)}</h1>
  <p class="prices big"><span class="now">${usd(d.price)}</span> <s class="was">${usd(d.was)}</s> <span class="off">−${pct(d)}%</span></p>
  <p class="save big">You save ${usd(dollarsSaved(d))} (${pct(d)}% off the usual price)</p>
  <p class="verdict ${verdictClass(d.verdict)} big">${escape(d.verdict)} · Deal score ${dealScore(d)}/100</p>
  <h2>Why this verdict</h2>
  <p>${escape(d.evidence)}</p>
  <dl class="facts">
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${pct(d)}% — ${usd(dollarsSaved(d))} saved</dd>
    <dt>Price checked</dt><dd>${checkedLabel(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(SOURCES[d.source])}</dd>
  </dl>
  <p class="cta big"><a href="${escape(d.url)}" rel="noopener nofollow" target="_blank">View this product at ${escape(d.store)} ↗</a></p>
  <p class="fine">Prices change through Black Friday and stock runs out. The store link opens the store’s own search for this product — confirm the price at checkout before you buy.</p>
</article>
${others.length ? `<section class="more"><h2>More ${escape(d.category)} deals</h2><ul class="grid">${dealRows(others)}</ul></section>` : ''}`;
}

export function missingPage() {
  return `<h1>Deal not found</h1><p>There is no deal at this address. <a href="#/">See all 45 deals</a>.</p>`;
}
