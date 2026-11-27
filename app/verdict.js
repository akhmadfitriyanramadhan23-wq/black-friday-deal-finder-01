// Verdicts and money maths for the deal finder. Everything here is computed
// from the deal's own two prices, so the numbers on screen always add up:
// the percentage off is derived from price and was, never typed in by hand.

import { VERDICTS } from './data.js';

// Rank of a verdict, strongest first. Sorting "best first" uses this,
// then the percentage off, then the dollars saved.
export const verdictRank = (verdict) => {
  const i = VERDICTS.indexOf(verdict);
  return i === -1 ? VERDICTS.length : i;
};

export const discountPct = (d) => Math.round((1 - d.price / d.was) * 100);

export const dollarsSaved = (d) => d.was - d.price;

export const usd = (n) => `$${Number(n).toLocaleString('en-US')}`;

// A 0-100 score for sorting and for the "deal score" shown on a detail
// page: the discount carries most of it, the dollars saved the rest, and
// the verdict caps it — a ROUTINE SALE can never outscore a NEW LOW.
export function dealScore(d) {
  const pct = discountPct(d);
  const saved = dollarsSaved(d);
  let score = Math.min(70, pct * 1.4) + Math.min(30, saved / 12);
  if (d.verdict === 'NOT A DEAL') score = Math.min(score, 8);
  if (d.verdict === 'ROUTINE SALE') score = Math.min(score, 45);
  if (d.verdict === 'SOLID DEAL') score = Math.min(score, 68);
  if (d.verdict === 'STRONG DEAL') score = Math.min(score, 86);
  return Math.round(score);
}

// Short label + colour class for a verdict badge.
export function verdictClass(verdict) {
  return `verdict-${verdict.toLowerCase().replace(/ /g, '-')}`;
}

// "27 Nov 2026, 13:34 WIB" from an ISO time. Prices were checked in
// Jakarta time (WIB, UTC+7); the page shows WIB so a shopper knows how
// fresh the check is.
export function checkedLabel(iso) {
  const dt = new Date(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  const hour = (dt.getUTCHours() + 7) % 24;
  const mm = String(dt.getUTCMinutes()).padStart(2, '0');
  return `${dd} ${months[dt.getUTCMonth()]} ${dt.getUTCFullYear()}, ${String(hour).padStart(2, '0')}:${mm} WIB`;
}
