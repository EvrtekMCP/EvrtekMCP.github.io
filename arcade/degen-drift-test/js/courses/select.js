// DEGEN DRIFT: the course list, as two screens (12-02, Evrtek on 1.2.4: "The menus system is also too busy. For example, we
// don't need to see all the worlds in the same screen as the courses"):
//   WORLDS  the seven as big cards (12-01, ruling 55): the world's crest, its name in the lettering, its stars (and a crown
//           once its foe is beaten), or the padlock and the stars it needs (a locked world still opens, to look at). The
//           current world is lit. One more card, when the game has one: the proving grounds (ui.js provingGrounds()).
//   A WORLD its four courses as cards and its foe as a fifth beside them (12-01 later, Evrtek: "The boss fight should also be
//           its own 'course' select"; js/duel/slipsui.js bossCard), under the world's crest and name; Garage (as the one list had) and Back (the worlds).
// A course card is a small map of the road, the name, the difficulty, the length, your best (stars and the Degenerate badge;
// three empty stars before a first run), and (11-27 (4), the levels) its suggested level range coloured against yours. A
// locked card shows the padlock, the stars it needs and how close you are (pictures and numbers, no sentences), and still
// opens to look at. Picking opens its course card at once (11-18 (2): its world is built when a race on it launches, under the
// tip screen, main.js launch). Drawn as plain DOM inside js/ui.js's screen.
import { REGIONS, COURSES, DIFF_MAX, STAR_MAX } from './index.js?v=1.3.2-garage1';
import { FOES } from '../data/foes.js?v=1.3.2-garage1';
import * as S from '../duel/slips.js?v=1.3.2-garage1';
import { SlipsUI, bossCard } from '../duel/slipsui.js?v=1.3.2-garage1';
import { miniMap } from './route.js?v=1.3.2-garage1';
import * as G from '../garage.js?v=1.3.2-garage1';
import * as ART from '../art.js?v=1.3.2-garage1';
import { crest, verdictHtml, starLock, levelRow } from '../levelui.js?v=1.3.2-garage1';
import * as EM from '../emblems.js?v=1.3.2-garage1';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('en-US');
// each region's colour on the list (its sky, roughly)
export const REGION_TINT = { harbour: '#ff7a3c', canyon: '#ff9a3a', mountain: '#6aa8ff', neon: '#ff3fa4', summit: '#d8d0ff', caldera: '#ff6a2a', starway: '#5affc8' };

// the road's length from its control points (closed), cached on the course
export function courseKm(c) {
  if (c._km) return c._km;
  let L = 0; const P = c.points; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  return (c._km = L / 1000);
}
export function mapSvg(c, w = 132, h = 84, cls = 'cmap') {
  const m = ((c._map ||= {})[`${w}x${h}`] ||= miniMap(c, w, h)), tint = REGION_TINT[c.region] || '#36f2ff';
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path d="${m.d}" fill="none" stroke="rgba(0,0,0,0.55)" stroke-width="5" stroke-linejoin="round"/><path d="${m.d}" fill="none" stroke="${tint}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="${m.start[0]}" cy="${m.start[1]}" r="3.4" fill="#fff"/></svg>`;
}
const stars = (n, top) => `<span class="stars">${[0, 1, 2].map((i) => ART.star(i < n, 13)).join('')}</span>${top ? ' <b class="deg">DEGENERATE</b>' : ''}`;

// a world in numbers: its courses, the stars won there and the most there are, its lock (every course in it locked: the
// first one's lock, the stars it needs), its foe and whether it is beaten
export function worldOf(p, id, starN = G.starsOf(p)) {
  const cs = COURSES.filter((c) => c.region === id), foe = FOES.find((f) => f.region === id);
  const got = cs.reduce((a, c) => a + ((p.best[c.id] && p.best[c.id].stars) || 0), 0);
  const lock = cs.every((c) => G.courseLock(p, c, starN)) ? G.courseLock(p, cs[0], starN) : null;
  return { cs, foe, got, max: cs.length * 3, lock, won: !!(foe && S.beaten(p, foe.id)) };
}
const starCount = (got, max, won) => `<span class="wst">${EM.star(16)}<b class="num">${got}</b><small class="num">/${max}</small>${won ? SlipsUI.crown(16) : ''}</span>`;

// 12-02: the one way into the proving grounds (a free-drive area another builder is making): a card on the worlds screen
// that calls ui.provingGrounds() (js/ui.js: whichever of ui.openProvingGrounds, game.openProvingGrounds or
// window.openProvingGrounds is a function), and is not drawn while none is
const PG_ICON = '<svg class="pgic" viewBox="0 0 64 64" aria-hidden="true"><path d="M8 50h48" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.5"/><path d="M24 50l6-34h4l6 34z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M26.5 37h11M28.3 27h7.4" stroke="currentColor" stroke-width="3"/><path d="M44 22c4 2 8 2 12 0M8 22c4-2 8-2 12 0" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.65"/></svg>';

export function worldList(ui) {
  const g = ui.g, p = g.progress, starN = G.starsOf(p), cur = ui.region || g.cardCourse.region;
  const cards = REGIONS.map((r, i) => {
    const W = worldOf(p, r.id, starN);
    return `<button class="wcard ${r.id === cur ? 'cur' : ''} ${W.lock ? 'locked' : ''} ${W.won ? 'won' : ''}" data-act="region" data-region="${r.id}" style="--tint:${REGION_TINT[r.id]};--i:${i}" aria-label="${esc(r.name)}${W.lock ? ', locked' : ''}">
      ${crest(r.id, 96, 'wcrest')}${ART.title(r.name.toUpperCase(), 'wname', W.lock ? 'grey' : 'chrome')}
      <span class="wmeta">${W.lock ? starLock(W.lock) : starCount(W.got, W.max, W.won)}</span></button>`;
  }).join('');
  const pg = ui.provingGrounds() ? `<button class="wcard pg" data-act="proving" style="--tint:#36f2ff;--i:${REGIONS.length}" aria-label="Proving grounds">${PG_ICON}${ART.title('PROVING GROUNDS', 'wname', 'cyan')}<span class="wmeta"><span class="wtag">FREE DRIVE</span></span></button>` : '';
  return `<div class="wlist panel fp">
    <div class="chead">${ART.title('WORLDS')}${starCount(starN, STAR_MAX, false).replace('class="wst"', 'class="wst total"')}${levelRow(p, { share: false })}</div>
    <div class="pbody"><div class="wcards">${cards}${pg}</div></div>
    <div class="pfoot"><button class="btn back" data-act="title" data-back>Back</button></div>
  </div>`;
}

export function courseList(ui) {
  const g = ui.g, p = g.progress, cur = g.cardCourse, starN = G.starsOf(p);
  const region = ui.region || cur.region, reg = REGIONS.find((r) => r.id === region) || REGIONS[0], W = worldOf(p, reg.id, starN);
  const cards = W.cs.map((c) => {
    const best = p.best[c.id], on = c.id === cur.id, lock = G.courseLock(p, c, starN);
    return `<button class="ccard ${on ? 'cur' : ''} ${lock ? 'locked' : ''}" data-act="pick" data-id="${c.id}" style="--tint:${REGION_TINT[c.region]}">
      ${mapSvg(c)}
      <span class="cnum">COURSE ${c.number}</span>
      ${ART.title(c.name, 'cname')}
      <span class="cdiff"><i style="width:${(100 * c.difficulty / DIFF_MAX).toFixed(1)}%"></i></span>
      <span class="cmeta">DIFFICULTY <span class="num">${c.difficulty}</span> &middot; ${courseKm(c).toFixed(1)} km</span>
      <span class="cbest">${stars(best ? best.stars : 0, best && best.top)}${best ? ` <span class="num">${fmt(best.score)}</span>` : ''}</span>
      ${lock ? starLock(lock, 'verdict') : verdictHtml(p, c)} <!-- 12-03 (ruling 67): the course card's one recommendation, here too -->
    </button>`;
  }).join('') + (W.foe ? bossCard(p, W.foe, starN, REGION_TINT[reg.id]) : '');
  if (W.foe) SlipsUI.warm(g, W.foe); // 12-03 (ruling 70): its intro sting fetched while its card is up
  // 11-16 (fit): the head stays put, the cards scroll if they must, and Back sits in a bar that never scrolls (on Evrtek's
  // iPhone they were the last thing in a panel taller than the screen)
  return `<div class="clist panel fp" data-region="${reg.id}" style="--tint:${REGION_TINT[reg.id]}">
    <div class="chead">${crest(reg.id, 44, 'whead')}${ART.title(reg.name.toUpperCase(), 'wtitle')}${W.lock ? starLock(W.lock) : starCount(W.got, W.max, W.won)}</div>
    <div class="pbody"><div class="ccards${W.foe ? ' five' : ''}">${cards}</div></div>
    <div class="pfoot"><button class="btn" data-act="garage">Garage</button><button class="btn back" data-act="worlds" data-back>Back</button></div>
  </div>`;
}

// pick a course: its card, at once (11-18 (2): it was the loading screen and a build here; choosing is a few ms)
export function pick(ui, id) {
  ui.g.choose(id); ui.region = ui.g.cardCourse.region;
  ui.course();
}
