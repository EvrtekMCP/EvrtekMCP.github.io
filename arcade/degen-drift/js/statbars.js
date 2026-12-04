// DEGEN DRIFT: the four bars on screen (11-28, the garage build; the numbers are js/stats.js's, from the physics). Four
// bars of one length, each filled to the car's share of the game's one scale: TOP SPEED, ACCELERATION, HANDLING, BRAKING.
// With a part previewed, what it would change: a gain in the second colour past the fill, a loss as the fill pulled back
// in the hot colour, and a small +/- in bar points beside it. No sentences.
import { BARS } from './stats.js?v=1.2.8';

const f1 = (v) => Math.max(0, Math.min(100, v)).toFixed(1);
// now, next: { top, acc, hnd, brk } (0-100); next is the preview (or null)
export function barsHtml(now, next = null, cls = '') {
  const rows = BARS.map(({ id, name }) => {
    const a = now[id], b = next ? next[id] : a, d = b - a, lo = Math.min(a, b), hi = Math.max(a, b), n = Math.round(d);
    const seg = next && hi - lo >= 0.05 ? `<i class="${d > 0 ? 'sg' : 'sl'}" style="left:${f1(lo)}%;width:${f1(hi - lo)}%"></i>` : '';
    const fig = next && n !== 0 ? `<b class="sd ${n > 0 ? 'up' : 'down'}">${n > 0 ? '+' : '−'}${Math.abs(n)}</b>` : '<b class="sd"></b>';
    return `<div class="sbar" data-k="${id}" role="meter" aria-label="${name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(b)}"><span class="sn">${name}</span><span class="st"><i class="sf" style="width:${f1(lo)}%"></i>${seg}</span>${fig}</div>`;
  });
  return `<div class="sbars ${cls}">${rows.join('')}</div>`;
}
