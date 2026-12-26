
import { TUNING } from '../config.js?v=1.4.2-smooth1';
import * as G from '../garage.js?v=1.4.2-smooth1';
import { CARS, CLASSES, carById } from '../data/cars.js?v=1.4.2-smooth1';
import { COSMETICS } from '../data/upgrades.js?v=1.4.2-smooth1';
import { COURSES, REGIONS } from '../courses/index.js?v=1.4.2-smooth1';
import { FOES } from '../data/foes.js?v=1.4.2-smooth1';
import { count, tally } from '../career.js?v=1.4.2-smooth1';
import { LIST, LAST, PAY, byId } from './list.js?v=1.4.2-smooth1';
const sum = (a) => a.reduce((x, y) => x + y, 0);
export const SHORTEST = 1288;
export const CAMERAS = sum(COURSES.map((c) => (c.cams || []).length));
const bought = (p, id) => { const st = p.cars[id], gift = carById(id).fitted || {}; return st ? sum(Object.entries(carById(id).levels).map(([k, max]) => (st.levels[k] === undefined ? 0 : Math.max(0, Math.min(max, st.levels[k]) - (gift[k] || 0))))) : 0; };
export const isStock = (p, id = p.car) => bought(p, id) === 0 && !carById(id).prize;
export const isTuned = (p, id = p.car) => Object.values((p.cars[id] || {}).setup || {}).some((v) => v);
export const isFull = (p, id) => { const st = p.cars[id]; return !!st && Object.keys(st.levels).every((k) => (st.levels[k] || 0) >= G.maxLevel(id, k)); };
const looksOn = (p, id) => { const st = p.cars[id]; return st ? COSMETICS.filter((c) => (st.owned[c.id] || []).some((o) => o !== c.options[0].id)).length : 0; };
const looksBought = (p, id) => { const st = p.cars[id]; return st ? sum(COSMETICS.map((c) => (st.owned[c.id] || []).filter((o) => o !== c.options[0].id).length)) : 0; };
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
function opened(p, region) {
const cs = COURSES.filter((c) => c.region === region); if (cs.some((c) => best(p, c) || (p.open && p.open[c.id]))) return true;
return G.starsOf(p) >= (TUNING.progression.regionStars[region] || 0);
}
const cams = (p) => COURSES.flatMap((c) => G.camBests(p, c).map((kmh, id) => ({ c, id, kmh: kmh || 0 })).filter((x) => x.kmh > 0 && x.id < (c.cams || []).length));
const inRecord = (duels, k) => sum(Object.values(duels || {}).map((r) => (r && r[k]) || 0));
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
clearAway: (p) => Math.max(0, count(p, 'outright') - count(p, 'chased')),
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
const PROOF = {
zero: (p) => (COURSES.some((c) => best(p, c) && best(p, c).score === 0) ? 1 : 0),
};
export function measure(p, a, duels = {}) { const i = a.how.indexOf(':'), k = i < 0 ? a.how : a.how.slice(0, i); return MEASURES[k](p, duels, i < 0 ? null : a.how.slice(i + 1)) || 0; }
export function state(p, a, duels = {}) {
const A = p.ach || {}, got = (A.got && A.got[a.id]) || 0, have = Math.min(a.n, Math.max(0, measure(p, a, duels)));
return { have: got ? a.n : have, n: a.n, frac: got ? 1 : Math.min(1, have / a.n), got, old: !!(A.old && A.old[a.id]) };
}
export const got = (p) => Object.keys((p.ach && p.ach.got) || {}).filter((id) => byId(id)).length;
export const complete = (p) => !!(p.ach && p.ach.full);
export function book(p) { const A = (p.ach && typeof p.ach === 'object' ? p.ach : (p.ach = {})); A.v = 1; if (!A.got || typeof A.got !== 'object') A.got = {}; if (!A.old || typeof A.old !== 'object') A.old = {}; return A; }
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

