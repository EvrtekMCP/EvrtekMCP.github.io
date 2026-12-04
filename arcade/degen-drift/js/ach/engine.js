// DEGEN DRIFT: the achievements' arithmetic (12-01). What each one measures (from the career's counters, js/career.js, and from
// what any save already proves), what is earned, what it pays. Pure JS on the career: the game, the Node tools and tests share it.
// Kept in the career (p.ach, saved with it, so a slot each): { v: 1, got: { id: when }, old: { id: 1 } (what the save had already done
// when it first met the achievements, or when a build added one), full: when (the hundred), shown: 1 (its moment seen) }. A page from
// before them keeps the field as it keeps every field it does not know. An achievement earned is earned for good, whatever is sold,
// lost or measured afterwards; it pays once, on the way in (PAY by tier; never in p.earned, so it cannot earn the next one).
import { TUNING } from '../config.js?v=1.2.8';
import * as G from '../garage.js?v=1.2.8';
import { CARS, CLASSES, carById } from '../data/cars.js?v=1.2.8';
import { COSMETICS } from '../data/upgrades.js?v=1.2.8';
import { COURSES, REGIONS } from '../courses/index.js?v=1.2.8';
import { FOES } from '../data/foes.js?v=1.2.8';
import { count, tally } from '../career.js?v=1.2.8';
import { LIST, LAST, PAY, byId } from './list.js?v=1.2.8';

const sum = (a) => a.reduce((x, y) => x + y, 0);
// every finished race is a lap of the shortest course at least (1,288 m, AFTERGLOW BOULEVARD): what a career from before the
// counters has driven for sure
export const SHORTEST = 1288;
export const CAMERAS = sum(COURSES.map((c) => (c.cams || []).length));

// what a car is fitted with that was bought (a one-off's own parts left out), whether it is built to the last part
const bought = (p, id) => { const st = p.cars[id], gift = carById(id).fitted || {}; return st ? sum(Object.entries(carById(id).levels).map(([k, max]) => (st.levels[k] === undefined ? 0 : Math.max(0, Math.min(max, st.levels[k]) - (gift[k] || 0))))) : 0; };
export const isStock = (p, id = p.car) => bought(p, id) === 0 && !carById(id).prize;
export const isTuned = (p, id = p.car) => Object.values((p.cars[id] || {}).setup || {}).some((v) => v);
export const isFull = (p, id) => { const st = p.cars[id]; return !!st && Object.keys(st.levels).every((k) => (st.levels[k] || 0) >= G.maxLevel(id, k)); };
const looksOn = (p, id) => { const st = p.cars[id]; return st ? COSMETICS.filter((c) => (st.owned[c.id] || []).some((o) => o !== c.options[0].id)).length : 0; };
const looksBought = (p, id) => { const st = p.cars[id]; return st ? sum(COSMETICS.map((c) => (st.owned[c.id] || []).filter((o) => o !== c.options[0].id).length)) : 0; };

// what can be sold, lost or changed is noted while it is there (p.tally own:, full:), so it is never taken back
export function sweep(p) {
  for (const id of p.garage || []) {
    if (!count(p, 'own:' + id)) tally(p, 'own:' + id);
    const k = 'full:' + carById(id).type; if (!count(p, k) && isFull(p, id)) tally(p, k);
  }
  const kit = Math.max(0, ...(p.garage || []).map((id) => looksOn(p, id))); if (kit > count(p, 'lookKit')) { p.tally ||= {}; p.tally.lookKit = kit; }
}
const beaten = (p, id) => !!(p.slips && p.slips.won && p.slips.won[id]);
const best = (p, c) => (p.best && p.best[c.id]) || null;
const starsIn = (p, region) => sum(COURSES.filter((c) => c.region === region).map((c) => (best(p, c) || {}).stars || 0));
// a world is open (by its own gates, whatever the testing switch says: a course of it raced, kept open, or the stars and the foe)
function opened(p, region) {
  const cs = COURSES.filter((c) => c.region === region); if (cs.some((c) => best(p, c) || (p.open && p.open[c.id]))) return true;
  return G.starsOf(p) >= (TUNING.progression.regionStars[region] || 0); // 12-01: stars alone open a world
}
// the camera bests a career holds: [{ c, id, kmh }]
const cams = (p) => COURSES.flatMap((c) => G.camBests(p, c).map((kmh, id) => ({ c, id, kmh: kmh || 0 })).filter((x) => x.kmh > 0 && x.id < (c.cams || []).length));
// the duels of the record (its own key in the slot; the game hands it in), won or lost
const inRecord = (duels, k) => sum(Object.values(duels || {}).map((r) => (r && r[k]) || 0));

// what is measured: (p, duels, arg) => a number
export const MEASURES = {
  t: (p, d, key) => Math.max(count(p, key), PROOF[key] ? PROOF[key](p, d) : 0),
  runs: (p) => Math.max(p.runs || 0, count(p, 'runs') + count(p, 'duels')),
  open: (p, d, region) => (opened(p, region) ? 1 : 0),
  courses: (p) => COURSES.filter((c) => best(p, c) || (p.firsts && p.firsts[c.id] && p.firsts[c.id].clear)).length,
  level: (p) => G.levelOf(p),
  km: (p) => (count(p, 'metres') + Math.max(0, (p.runs || 0) - count(p, 'runs') - count(p, 'duels')) * SHORTEST) / 1000,
  driftMin: (p) => count(p, 'driftS') / 60,
  stars: (p) => G.starsOf(p),
  three: (p) => COURSES.filter((c) => (best(p, c) || {}).stars >= 3).length,
  region: (p, d, region) => starsIn(p, region),
  deg: (p) => COURSES.filter((c) => (best(p, c) || {}).top).length,
  degWorlds: (p) => REGIONS.filter((r) => COURSES.some((c) => c.region === r.id && (best(p, c) || {}).top)).length,
  cleanWorlds: (p) => REGIONS.filter((r) => count(p, 'clean:' + r.id)).length,
  cams: (p) => Math.max(count(p, 'cams'), cams(p).length),
  camTop: (p) => Math.max(count(p, 'camBest'), 0, ...cams(p).map((x) => x.kmh)),
  camSpots: (p) => cams(p).length,
  foe: (p, d, id) => (beaten(p, id) ? 1 : 0),
  staked: (p) => Math.max(count(p, 'slips'), Object.keys((p.slips && p.slips.won) || {}).length + sum(Object.values((p.slips && p.slips.lost) || {})), p.slips && p.slips.pending ? 1 : 0),
  duelsWon: (p, d) => Math.max(count(p, 'duelsWon'), inRecord(d, 'won'), Object.keys((p.slips && p.slips.won) || {}).length),
  lost: (p, d) => Math.max(count(p, 'duelsLost') + count(p, 'forfeits'), inRecord(d, 'lost'), sum(Object.values((p.slips && p.slips.lost) || {}))),
  clearAway: (p) => Math.max(0, count(p, 'outright') - count(p, 'chased')), // (the countdown's wins are outright too, and have their own)
  rematch: (p) => FOES.filter((f) => count(p, 'rematch:' + f.id)).length,
  encore: (p) => (p.champ && (p.runs || 0) > (p.champ.runs || 0) ? 1 : 0),
  cars: (p) => Object.keys(p.tally || {}).filter((k) => k.startsWith('own:')).length,
  shopCars: (p) => CARS.filter((c) => count(p, 'own:' + c.id)).length,
  parts: (p) => Math.max(count(p, 'partsBought'), sum((p.garage || []).map((id) => bought(p, id)))),
  full: (p) => CLASSES.filter((k) => count(p, 'full:' + k.id)).length,
  looks: (p) => Math.max(count(p, 'looksBought'), sum((p.garage || []).map((id) => looksBought(p, id)))),
  lookKit: (p) => count(p, 'lookKit'),
  tunes: (p) => Math.max(count(p, 'tunes'), (p.garage || []).some((id) => isTuned(p, id)) ? 1 : 0),
  spent: (p) => Math.max(count(p, 'spent'), sum((p.garage || []).map((id) => G.partsSpent(p, id, true)))),
  earned: (p) => p.earned || 0,
  classes: (p) => CLASSES.filter((k) => count(p, 'type:' + k.id)).length,
  named: (p) => (p.name ? 1 : 0),
  others: (p) => Object.keys((p.ach && p.ach.got) || {}).filter((id) => id !== LAST && byId(id)).length,
};
// the counters a save from before them still proves something of (the rest start from nothing)
const PROOF = {
  // a course whose best is zero points
  zero: (p) => (COURSES.some((c) => best(p, c) && best(p, c).score === 0) ? 1 : 0),
};
export function measure(p, a, duels = {}) { const i = a.how.indexOf(':'), k = i < 0 ? a.how : a.how.slice(0, i); return MEASURES[k](p, duels, i < 0 ? null : a.how.slice(i + 1)) || 0; }
// how far along one is: { have, n, frac, got (when, or 0), old }
export function state(p, a, duels = {}) {
  const A = p.ach || {}, got = (A.got && A.got[a.id]) || 0, have = Math.min(a.n, Math.max(0, measure(p, a, duels)));
  return { have: got ? a.n : have, n: a.n, frac: got ? 1 : Math.min(1, have / a.n), got, old: !!(A.old && A.old[a.id]) };
}
export const got = (p) => Object.keys((p.ach && p.ach.got) || {}).filter((id) => byId(id)).length;
export const complete = (p) => !!(p.ach && p.ach.full);

// the achievements' own part of a career (made the first time)
export function book(p) { const A = (p.ach && typeof p.ach === 'object' ? p.ach : (p.ach = {})); A.v = 1; if (!A.got || typeof A.got !== 'object') A.got = {}; if (!A.old || typeof A.old !== 'object') A.old = {}; return A; }
// what is newly earned: noted, paid, the hundredth with it when the ninety-nine are there. Asked again it finds nothing (nothing is ever
// earned or paid twice). old: what a save had done before (on its way in). Returns the achievements, in the list's order
export function check(p, { duels = {}, old = false, now = Date.now() } = {}) {
  const A = book(p), out = [];
  sweep(p);
  for (const pass of [0, 1]) for (const a of LIST) {
    if (A.got[a.id] || (a.id === LAST) !== !!pass) continue;
    if (measure(p, a, duels) < a.n) continue;
    A.got[a.id] = now; if (old) A.old[a.id] = 1;
    p.credits = (p.credits || 0) + pay(a); out.push(a);
  }
  if (!A.full && got(p) >= LIST.length) A.full = now;
  return out;
}
export const pay = (a) => (a.id === LAST ? 0 : PAY[a.tier]);
export const payAll = sum(LIST.map(pay));
