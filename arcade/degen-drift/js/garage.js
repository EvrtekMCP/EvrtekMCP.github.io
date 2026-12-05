// DRIFTLINE: the garage's arithmetic. What a car is (base tuning + its own numbers + fitted upgrade levels + damage),
// what it is worth on a course (the ability rating against the course's difficulty), what a run pays, what repairs
// cost, and the saved progress. Pure JS: the economy simulator (tools/economy.mjs) uses it too.
// No pay-to-win: credits come from play only, and nothing is ever sold.
import { TUNING } from './config.js?v=1.2.8';
import { CARS, STARTERS, carById } from './data/cars.js?v=1.2.8';
import { tally } from './career.js?v=1.2.8';
import * as ST from './stats.js?v=1.2.8';
import { CATEGORIES, COSMETICS, SETUP, category, cosmetic } from './data/upgrades.js?v=1.2.8';
import { COURSES, REGIONS } from './courses/index.js?v=1.2.8';
import { FOES } from './data/foes.js?v=1.2.8';
import { SLOT_COUNT, META, activeSlot, slotKey, slotKeys, LEGACY } from './slots.js?v=1.2.8';
import { STORE } from './store.js?v=1.2.8';
import { valid as validName, check as checkName } from './playername.js?v=1.2.8';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const PARTS = ['engine', 'fl', 'fr', 'rl', 'rr', 'body'];
export const PART_NAMES = { engine: 'Engine', fl: 'Front left', fr: 'Front right', rl: 'Rear left', rr: 'Rear right', body: 'Bodywork' };
const PART_PRICE = { engine: 'engine', fl: 'front', fr: 'front', rl: 'rear', rr: 'rear', body: 'body' };
// how much each category counts toward the ability rating
const WEIGHT = { engine: 3, induction: 2, nos: 1.5, tires: 2, diff: 1.5, angle: 1.5, suspension: 1.2, weight: 1.2, brakes: 0.8, transmission: 0.8, exhaust: 0.5 };

function newCarState(car) {
  const levels = {}; for (const c of CATEGORIES) levels[c.id] = 0;
  const owned = {}, pick = {}; for (const c of COSMETICS) { owned[c.id] = [c.options[0].id]; pick[c.id] = c.options[0].id; }
  const setup = {}; for (const k of SETUP) setup[k.id] = 0;
  if (car.prize) Object.assign(levels, car.fitted); // 12-01: a foe's one-off comes as it raced
  return { levels, owned, pick, setup, damage: { engine: 0, fl: 0, fr: 0, rl: 0, rr: 0, body: 0 } };
}
// 11-28: a new profile has not picked its ride yet (picked false): it holds the KESTREL until PICK YOUR RIDE swaps in the
// starter it chose (pickStarter), before its first race. name: the player's name for the garage's sign (js/playername.js;
// asked for after NEW GAME's slot, changed in Settings), null with none (skipped, or a save from before 11-28 (6))
export function newProgress() {
  return { v: SAVE_VERSION, curve7: 1, sealed12: 1, credits: TUNING.economy.startCredits, xp: 0, car: CARS[0].id, garage: [CARS[0].id], cars: { [CARS[0].id]: newCarState(CARS[0]) }, best: {}, firsts: {}, runs: 0, earned: 0, picked: false, name: null };
}
// 11-28 (6): the player's name. raw: what was typed; '' or null takes the name away (the sign reads THE GARAGE). Returns
// playername.js check()'s answer for a typed name (nothing changes unless it is ok), or { ok: true, name: null }
export function setName(p, raw) {
  if (raw == null || String(raw).trim() === '') { p.name = null; return { ok: true, name: null, why: null, msg: '' }; }
  const c = checkName(raw); if (c.ok) p.name = c.name; return c;
}
export const carState = (p, id = p.car) => (p.cars[id] ||= newCarState(carById(id)));

// ---- levels and progression (Evrtek 11-27 (4); the numbers are config.js TUNING.progression)
// Levels 1-100 from XP; XP never goes down and is never bought. Courses open by stars (skill is the fast lane); cars and
// every part tier open by level. A course already finished stays open, and a car or part already owned stays usable.
const PR = () => TUNING.progression;
export const MAX_LEVEL = 100;
// the XP from level L to L + 1: the curve's anchors, and a geometric curve between them
function stepOf(C, ks, L) {
  if (L <= ks[0]) return C[ks[0]];
  if (L >= ks[ks.length - 1]) return C[ks[ks.length - 1]];
  let i = 0; while (ks[i + 1] < L) i++;
  const a = ks[i], b = ks[i + 1];
  return Math.round(C[a] * Math.pow(C[b] / C[a], (L - a) / (b - a)) / 10) * 10;
}
// the XP it takes to reach each level (AT[L]), worked out again only when the curve's numbers change (the tuning panel)
let sig = '', AT = null;
function table() {
  const C = PR().curve, s = JSON.stringify(C); if (s === sig) return AT;
  const ks = Object.keys(C).map(Number).sort((a, b) => a - b); AT = [0, 0];
  for (let L = 1; L < MAX_LEVEL; L++) AT[L + 1] = AT[L] + stepOf(C, ks, L);
  sig = s; return AT;
}
export const xpToNext = (L) => { const T = table(); return L >= MAX_LEVEL ? 0 : T[L + 1] - T[L]; };
export const xpAtLevel = (L) => table()[Math.max(1, Math.min(MAX_LEVEL, L))];
// where a total of XP puts you: the level, the XP into it, the XP it takes, the share of the bar
export function levelInfo(xp) {
  const T = table(); xp = Math.max(0, xp || 0);
  if (xp >= T[MAX_LEVEL]) return { level: MAX_LEVEL, into: 0, need: 0, frac: 1, at: T[MAX_LEVEL], max: true };
  let lo = 1, hi = MAX_LEVEL; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= xp) lo = m; else hi = m; }
  const need = T[lo + 1] - T[lo];
  return { level: lo, into: xp - T[lo], need, frac: (xp - T[lo]) / need, at: T[lo] };
}
export const levelOf = (p) => levelInfo(p.xp).level;
export const starsOf = (p) => Object.values(p.best || {}).reduce((a, b) => a + ((b && b.stars) || 0), 0);
const openAll = () => !!PR().unlockAll;
// what a course needs: its region's stars, or its own (a world's last map's); null when it is open, else { stars, have }.
// 12-01 (later; Evrtek: "Let's keep the unlocks based on stars not based on beating the zone boss. Boss fights are optional."):
// stars alone (1.2.0 asked for the foe of the world before too). A world's foe is wanted only for the ending (js/duel/slips.js
// owed) and to crown its world. Nothing open or raced in a career from before goes shut (p.open: MIGRATE[6], sealed12; a best)
export function starsFor(course) { const P = PR(); return Math.max(P.regionStars[course.region] || 0, (P.courseStars || {})[course.id] || 0); }
export function courseLock(p, course, stars = starsOf(p)) {
  if (openAll() || (p.best && p.best[course.id]) || (p.open && p.open[course.id])) return null; // 12-01: open since 1.0.0 (MIGRATE[6]), open still
  const need = starsFor(course);
  return stars >= need ? null : { stars: need, have: stars };
}
// the courses open now (to say afterwards what a race opened)
export const openIds = (p) => new Set(COURSES.filter((c) => !courseLock(p, c)).map((c) => c.id));
export const carLevel = (id) => PR().cars[id] || 0; // (a one-off has none: won, it is yours whatever your level)
export const partLevel = (catId, tier) => ((PR().parts[catId] || {})[tier]) || 0;
export const carLocked = (p, id, L = levelOf(p)) => !openAll() && !ownsCar(p, id) && L < carLevel(id);
export const partLocked = (p, catId, tier, L = levelOf(p)) => !openAll() && L < partLevel(catId, tier);
// the course's suggested level range, and where a level sits against it: in it, normal XP; under it, a bonus; over it, little
export function range(course) { const r = PR().range[course.id]; return r ? { lo: r.lo, hi: r.hi } : { lo: 1, hi: MAX_LEVEL }; }
export function fit(L, course) {
  const P = PR(), r = range(course);
  if (L < r.lo) return { kind: 'under', mult: 1 + P.underMax * clamp((r.lo - L) / P.underSpan, 0, 1), by: r.lo - L };
  if (L > r.hi) return { kind: 'over', mult: Math.max(P.overFloor, 1 - (1 - P.overFloor) * (L - r.hi) / P.overSpan), by: L - r.hi };
  return { kind: 'in', mult: 1, by: 0 };
}
export const courseXp = (course) => PR().xpBase * (1 + course.difficulty * PR().xpPerDiff) * ((PR().xpCourse || {})[course.id] || 1);
// The XP a finished run (or a duel) earns, as the steps the results screen counts through: the base, then each
// modifier in turn (how it went, the range), then the first-time XP. duel: { won, firstWin } for a duel.
export function runXp(p, result, course, duel = null) {
  const P = PR(), base = courseXp(course), L = levelOf(p), first = (p.firsts && p.firsts[course.id]) || { clear: false, stars: 0, top: false };
  const steps = []; let x = base;
  const mul = (k, m, extra) => { if (Math.abs(m - 1) < 0.005) return; x *= m; steps.push(Object.assign({ k, mult: m, total: Math.round(x) }, extra)); };
  const add = (k, v, extra) => { if (v <= 0) return; x += v; steps.push(Object.assign({ k, add: Math.round(v), total: Math.round(x) }, extra)); };
  if (duel) mul(duel.won ? 'duelwon' : 'duellost', duel.won ? P.duelWin : P.duelLoss);
  else if (result.top) mul('deg', P.xpDegenerate);
  else mul('stars', P.xpStars[result.stars] ?? 1, { stars: result.stars });
  const f = fit(L, course); mul(f.kind, f.mult, { by: f.by });
  if (duel) { if (duel.won && duel.firstWin) add('firstwin', P.firstDuelWin * base); }
  else {
    if (!first.clear) add('first', P.firstClear * base, { finish: !result.stars && !result.top }); // 12-03: FIRST FINISH without a star
    if (result.stars > first.stars) add('newstar', (result.stars - first.stars) * P.firstStar * base, { n: result.stars - first.stars });
    if (result.top && !first.top) add('firstdeg', P.firstDegenerate * base);
  }
  const total = Math.round(x);
  return { base: Math.round(base), steps, total, fit: f, apply() { p.xp = (p.xp || 0) + total; } };
}
// what opened between two moments (level, stars): regions and the boss by stars, cars and part tiers by level. Cars first,
// then courses, then the parts the car being driven can take, then the rest.
// was (12-01): the courses open before (openIds), to say only what this race opened
export function openedBetween(p, L0, S0, L1, S1, was = null) {
  if (openAll()) return [];
  const out = [], seen = new Set();
  for (const c of COURSES) { const need = starsFor(c); if (was ? !was.has(c.id) && !courseLock(p, c, S1) : need > S0 && need <= S1 && !courseLock(p, c, S1) && !(p.best && p.best[c.id]) && !(p.open && p.open[c.id])) { const key = need === (PR().regionStars[c.region] || 0) ? 'region:' + c.region : 'course:' + c.id; if (seen.has(key)) continue; seen.add(key); out.push(key.startsWith('region') ? { kind: 'region', id: c.region, stars: need } : { kind: 'course', id: c.id, name: c.name, stars: need }); } }
  for (const car of CARS) { const n = carLevel(car.id); if (n > L0 && n <= L1) out.unshift({ kind: 'car', id: car.id, name: car.name, level: n }); }
  const mine = [], rest = [];
  for (const cat of CATEGORIES) cat.levels.forEach((lv, i) => { const n = partLevel(cat.id, i + 1); if (n > L0 && n <= L1) (i < maxLevel(p.car, cat.id) ? mine : rest).push({ kind: 'part', id: cat.id, tier: i + 1, name: cat.id === 'induction' ? carById(p.car).induction.name : lv.name, art: cat.art, level: n }); });
  return out.concat(mine, rest);
}
// the next thing a level opens (for a level-up that opened nothing yet, and the badges)
export function nextUnlock(p, L = levelOf(p)) {
  let best = null;
  for (const car of CARS) { const n = carLevel(car.id); if (n > L && (!best || n < best.level)) best = { kind: 'car', id: car.id, name: car.name, level: n }; }
  for (const cat of CATEGORIES) cat.levels.forEach((lv, i) => { const n = partLevel(cat.id, i + 1); if (n > L && i < maxLevel(p.car, cat.id) && (!best || n < best.level)) best = { kind: 'part', id: cat.id, tier: i + 1, name: cat.id === 'induction' ? carById(p.car).induction.name : lv.name, art: cat.art, level: n }; });
  return best;
}

// ---- 11-28, PICK YOUR RIDE (MCP projects/driftline-garage.md section 2): a new profile picks one of the three starters,
// free, before its first race; the other two stay in the car shop at level 1 for their starter price. A save that has
// played (every save from before 11-28: the v4 -> v5 migration) has picked already.
export const needsPick = (p) => !p.picked || !!p.repick;
export function pickStarter(p, id) {
  const c = STARTERS.find((x) => x.id === id); if (!c || !needsPick(p)) return false;
  // 12-01 (ruling 55): repick, the basic starter after your last car went for slips (js/duel/slips.js settleLoss put a stock one in
  // the garage so a save always has a car; this swaps it for the class you pick, once)
  p.garage = [id]; p.cars = { [id]: newCarState(c) }; p.car = id; p.picked = true; delete p.repick; return true;
}

// ---- 11-28, the four bars (js/stats.js): TOP SPEED, ACCELERATION, HANDLING, BRAKING for a car as built (its parts and
// its setup, never its dents), 0-100 on the game's one scale. A car not owned is shown stock. preview: { cat } fits that
// part's next level (or { cat, tier }); the bars then read what the car would be with it.
export function tuneFor(p, carId = p.car, preview = null) {
  const q = { car: carId, cars: { [carId]: JSON.parse(JSON.stringify(ownsCar(p, carId) && p.cars[carId] ? p.cars[carId] : newCarState(carById(carId)))) } };
  const st = q.cars[carId]; st.damage = { engine: 0, fl: 0, fr: 0, rl: 0, rr: 0, body: 0 };
  if (preview) { const max = maxLevel(carId, preview.cat), n = preview.tier || Math.min(max, (st.levels[preview.cat] || 0) + 1); if (n >= 1 && n <= max) st.levels[preview.cat] = Math.max(st.levels[preview.cat] || 0, n); }
  return deriveTune(q);
}
export const bars = (p, carId = p.car, preview = null) => ST.bars(tuneFor(p, carId, preview));

// ---- cars: bought with credits, kept for good; switching is free
export function ownsCar(p, id) { return p.garage.includes(id); }
export function buyCar(p, id) {
  const c = carById(id); if (!c || c.id !== id || c.prize || ownsCar(p, id) || p.credits < c.price || carLocked(p, id)) return false;
  p.credits -= c.price; p.garage.push(id); carState(p, id); p.car = id; tally(p, 'carsBought'); tally(p, 'spent', c.price); return true;
}
// Evrtek 11-25: sell any car but the last; it returns a share of the car's price and a
// smaller share of what its parts and looks cost (economy.resaleCar / resaleParts). Bought again later, it starts stock.
// own: only what its owner paid for (a one-off's own fitted parts left out)
export function partsSpent(p, id, own = false) {
  const st = p.cars[id]; if (!st) return 0; let s = 0; const gift = own ? carById(id).fitted || {} : {};
  for (const cat of CATEGORIES) for (let L = 1 + (gift[cat.id] || 0); L <= (st.levels[cat.id] || 0); L++) s += levelPrice(id, cat.id, L);
  for (const cos of COSMETICS) for (const o of st.owned[cos.id] || []) if (o !== cos.options[0].id) s += cosmeticPrice(id, cos.id, o);
  return s;
}
// 12-01 (ruling 55): a foe's one-off sells for its own low price (a trophy, never a payday), and for what you fitted to it since
export function saleValue(p, id) { const E = TUNING.economy, c = carById(id); return Math.round(((c.prize ? c.sale : c.price * E.resaleCar) + partsSpent(p, id, true) * E.resaleParts) / 50) * 50; }
// what a car counts for as a stake: its price and everything fitted to it
export const carValue = (p, id) => carById(id).price + partsSpent(p, id);
// 11-30 (ruling 53, the car shop): the car you drive can be sold too, never the last; you then drive the best of the rest
// 12-01: nothing is sold with a stake on the table
export function canSell(p, id) { return ownsCar(p, id) && p.garage.length > 1 && !(p.slips && p.slips.pending); }
export function nextDrive(p, id) {
  if (p.car !== id) return p.car;
  return p.garage.filter((x) => x !== id).reduce((a, x) => (a && rating(p, a, false) >= rating(p, x, false) ? a : x), null);
}
export function sellCar(p, id) {
  if (!canSell(p, id)) return false;
  p.credits += saleValue(p, id); p.car = nextDrive(p, id); p.garage = p.garage.filter((x) => x !== id); delete p.cars[id]; tally(p, 'carsSold'); return true;
}
export function switchCar(p, id) { if (!ownsCar(p, id) || (p.slips && p.slips.pending)) return false; p.car = id; carState(p, id); return true; }

// ---- upgrades
export function maxLevel(carId, catId) { return carById(carId).levels[catId] || 0; }
export function levelPrice(carId, catId, level) { // level is 1-based: the price of fitting that level
  const c = category(catId), L = c && c.levels[level - 1];
  return L ? Math.round(L.price * carById(carId).partScale / 50) * 50 : Infinity;
}
export function nextLevel(p, catId) { const st = carState(p), n = st.levels[catId] + 1; return n <= maxLevel(p.car, catId) ? n : 0; }
export function buyLevel(p, catId) {
  const n = nextLevel(p, catId); if (!n || partLocked(p, catId, n)) return false;
  const price = levelPrice(p.car, catId, n); if (p.credits < price) return false;
  p.credits -= price; carState(p).levels[catId] = n; tally(p, 'partsBought'); tally(p, 'spent', price); return true;
}
export function cosmeticPrice(carId, cosId, optId) { const o = cosmetic(cosId).options.find((x) => x.id === optId); return o ? Math.round(o.price * carById(carId).partScale / 50) * 50 : Infinity; }
export function buyCosmetic(p, cosId, optId) {
  const st = carState(p);
  if (st.owned[cosId].includes(optId)) { st.pick[cosId] = optId; return true; }
  const price = cosmeticPrice(p.car, cosId, optId); if (p.credits < price) return false;
  p.credits -= price; st.owned[cosId].push(optId); st.pick[cosId] = optId; tally(p, 'looksBought'); tally(p, 'spent', price); return true;
}
// what the car looks like: its cosmetics, and the upgrades that show (calipers, ride height, carbon bonnet, pipes)
// tryOn (11-29): looks being tried on, not bought: { paint: 'violet', ... } over the car's own picks
export function looks(p, tryOn = null) {
  // 12-01: a one-off's own looks stand where the shop's stock ones would
  const st = carState(p), car = carById(p.car), own = { rims: 'rim', smoke: 'smoke', glow: 'glow', decal: 'decal' };
  const val = (id) => { const opts = cosmetic(id).options, o = opts.find((x) => x.id === ((tryOn && tryOn[id]) || st.pick[id])); if (o === opts[0] && car.look && car.look[own[id]] !== undefined) return car.look[own[id]]; return o ? o.value : null; };
  return { paint: val('paint') || car.paint, rim: val('rims'), smoke: val('smoke'), glow: val('glow'), decal: val('decal'), plate: car.plate || null, decalCol: (car.look && car.look.decalCol) || null,
    brakes: st.levels.brakes, ride: st.levels.suspension, carbon: st.levels.weight >= 3, exhaust: st.levels.exhaust };
}
// 11-28: any car's looks for the garage stage: its own if owned, stock if not (its paint, its own rims, nothing fitted)
export function looksOf(p, carId, tryOn = null) {
  if (ownsCar(p, carId)) return looks(Object.assign({}, p, { car: carId }), tryOn);
  const c = carById(carId); if (c.prize) return looks({ car: carId, cars: { [carId]: newCarState(c) } });
  return { paint: c.paint, rim: 'spoke', smoke: null, glow: null, decal: null, brakes: 0, ride: 0, carbon: false, exhaust: 0 };
}
export function soundHints(p) {
  const st = carState(p), car = carById(p.car), out = { preset: car.sound };
  for (const c of CATEGORIES) for (let k = 0; k < st.levels[c.id]; k++) Object.assign(out, c.levels[k].sound || {});
  if (st.levels.induction > 0) { if (car.induction.kind === 'super') { out.super = 1; delete out.turbo; } else out.turbo = 1; }
  if (st.levels.weight >= 2) out.strip = 1;
  return out;
}

// ---- tuning (data/upgrades.js SETUP)
// the part a slider needs on this car: [category, level], the best the car can fit where it cannot fit that level; null
// when none is needed (or none fits)
export function setupNeed(carId, k) { if (!k.need) return null; const n = Math.min(k.need[1], maxLevel(carId, k.need[0])); return n > 0 ? [k.need[0], n] : null; }
export function setupOpen(st, carId, k) { const n = setupNeed(carId, k); return !n || (st.levels[n[0]] || 0) >= n[1] || (!!k.old && (st.levels.suspension || 0) >= 2); }
// how far a slider goes: 0 locked, half without adjustable coilovers (wide), 1
export function setupRange(st, carId, k) { return !setupOpen(st, carId, k) ? 0 : k.wide && (st.levels.suspension || 0) < 2 ? 0.5 : 1; }
// the sliders on a tune. All in the middle changes nothing, to the last bit (tools/setup.mjs). Each trades one thing for
// another; the ranges are set so the best whole setup is worth a few percent (tools/setup.mjs --search)
function applySetup(T, carId, st) {
  const u = {}, set = st.setup || {}; let any = false;
  for (const k of SETUP) { const r = setupRange(st, carId, k); u[k.id] = clamp(set[k.id] || 0, -r, r); if (u[k.id]) any = true; }
  if (!any) return;
  const C = T.car, Ti = T.tires, S = T.steer, A = T.assist;
  const up = (v) => Math.max(0, v), dn = (v) => Math.max(0, -v);
  // tires: soft grips more and rolls heavier; hard answers the wheel sooner, rolls freer and lets go sooner
  Ti.muFront -= 0.016 * u.pf; Ti.peakFrontDeg -= 0.35 * u.pf; C.rolling -= 1.6 * u.pf; C.topSpeedKmh *= 1 + 0.004 * u.pf;
  Ti.muRear -= 0.014 * u.pr; Ti.peakRearDeg -= 0.35 * u.pr; C.rolling -= 1.6 * u.pr; C.topSpeedKmh *= 1 + 0.004 * u.pr;
  // camber: the fronts' bite once sliding, out of their grip standing up straight (braking); toe out: a sharper nose that
  // wanders and scrubs
  Ti.driftFront += 0.05 * u.camber; Ti.muFront -= 0.014 * u.camber;
  Ti.peakFrontDeg -= 0.35 * u.toe; A.yawDamping *= 1 - 0.08 * u.toe; C.rolling += 0.9 * u.toe;
  // springs: stiff answers sooner and swings sooner; soft squats, so it drives off the line and out of a slide better
  C.transferScale *= 1 - 0.1 * u.springs; A.yawDamping *= 1 - 0.07 * u.springs; Ti.peakFrontDeg -= 0.25 * u.springs; Ti.peakRearDeg -= 0.25 * u.springs;
  // the anti-roll bars: loose turns in and breaks away sooner, planted drives
  Ti.muRear -= 0.015 * u.balance; Ti.muFront += 0.01 * u.balance;
  // steering: more lock turns the wheels further for the same thumb, quicker in and twitchier on a straight; held keeps the
  // slide for you and turns in later
  S.lockDeg += 4 * u.lock; S.counterMaxDeg += 3 * u.lock; S.maxDeg += 2 * u.lock; S.highSpeedDeg += 0.35 * u.lock;
  A.driftHold *= 1 + 0.06 * u.assist; S.counterAssist = clamp(S.counterAssist + 0.025 * u.assist, 0, 1);
  // brakes: to the rear frees the fronts to steer under the pedal, to the front keeps the rears rolling; pressure stops
  // shorter, less of it steers while it stops
  C.brakeFront = clamp(C.brakeFront + 0.06 * u.bias, 0.45, 0.75); C.brakeForce *= 1 + 0.12 * u.press;
  C.brakeCapF = 1 - 0.03 * dn(u.bias) - 0.03 * dn(u.press); C.brakeCapR = 0.92 - 0.17 * up(u.bias) + 0.04 * dn(u.bias) + 0.04 * u.press;
  // aero: load with the speed squared on its axle (less of it lifts a little), paid for in drag and top speed
  C.downF = 0.14 * up(u.df) - 0.1 * dn(u.df); C.downR = 0.16 * up(u.dr) - 0.05 * dn(u.dr);
  C.drag *= 1 + 0.06 * u.df + 0.08 * u.dr; C.topSpeedKmh *= 1 - 0.01 * u.df - 0.015 * u.dr;
  // the diff: locked on the gas drives both rears into a bigger angle, steadier, and pushes the nose; locked off it holds the angle
  Ti.peakSlipRatio -= 0.008 * u.accel; A.holdThrottleDeg += 2 * u.accel; A.driftHold *= 1 + 0.04 * u.accel; Ti.slideRear += 0.008 * u.accel; A.yawDamping *= 1 + 0.06 * u.accel; Ti.muFront -= 0.008 * u.accel;
  A.holdBaseDeg += 1.2 * u.decel;
  // gearing: short pulls harder, most of all out of a slow moment in a slide; long reaches a higher top speed
  C.finalDrive *= 1 + 0.04 * u.gearing; C.maxDrive *= 1 + 0.05 * u.gearing; C.powerKW *= 1 + 0.02 * u.gearing; C.topSpeedKmh *= 1 - 0.03 * u.gearing;
  A.driftDrive *= 1 + 0.1 * u.gearing; A.driftDriveCap *= 1 + 0.1 * u.gearing;
}

// The car the next run drives: base tuning, then the car's own numbers, then fitted levels, then damage. The debug
// panel edits the base (TUNING); this is rebuilt from it at every start and after every hit.
export function deriveTune(p) {
  const T = JSON.parse(JSON.stringify(TUNING)), D = TUNING.damage, car = carById(p.car), st = carState(p);
  for (const [grp, vals] of Object.entries(car.tune || {})) Object.assign(T[grp], vals);
  const fx = { power: 0, top: 0, mass: 0, muFront: 0, muRear: 0, slideRear: 0, brake: 0, handbrakeGrip: 0, lockDeg: 0, counterMaxDeg: 0, cgHeight: 0, transferScale: 0, driftHold: 0, holdThrottleDeg: 0, peakSlipRatio: 0, shiftCut: 0, nosSeconds: 0, boost: 0, drift: 0, driftFront: 0 };
  for (const c of CATEGORIES) for (let k = 0; k < Math.min(st.levels[c.id], maxLevel(p.car, c.id)); k++) for (const [key, v] of Object.entries(c.levels[k].fx)) fx[key] += v;
  for (const [key, v] of Object.entries(car.bonus || {})) fx[key] += v; // 12-01: a one-off's own
  const d = st.damage;
  T.car.powerStockKW = T.car.powerKW; // 11-28 (ruling 44): the car's own power, stock (car.js's drift drive measures the parts' from it)
  T.car.powerKW *= (1 + fx.power + fx.boost) * (1 - D.engPower * clamp(d.engine, 0, 1));
  T.car.maxDrive *= 1 + (fx.power + fx.boost) * 0.5;
  T.car.topSpeedKmh = (T.car.topSpeedKmh + fx.top) * (1 - D.engTop * clamp(d.engine, 0, 1));
  T.car.mass += fx.mass;
  T.car.brakeForce *= 1 + fx.brake;
  T.car.handbrakeGrip += fx.handbrakeGrip;
  T.car.cgHeight += fx.cgHeight; T.car.transferScale += fx.transferScale;
  T.tires.muFront = (T.tires.muFront + fx.muFront) * (1 - D.frontGrip * clamp((d.fl + d.fr) / 2, 0, 1));
  T.tires.muRear = (T.tires.muRear + fx.muRear) * (1 - D.rearGrip * clamp((d.rl + d.rr) / 2, 0, 1));
  T.tires.slideRear += fx.slideRear; T.tires.peakSlipRatio += fx.peakSlipRatio;
  T.tires.drift = (T.tires.drift ?? 1) + fx.drift; T.tires.driftFront = (T.tires.driftFront || 0) + fx.driftFront; // 11-28 (ruling 44)
  T.steer.lockDeg += fx.lockDeg; T.steer.counterMaxDeg += fx.counterMaxDeg;
  T.steer.pullDeg = (clamp(d.fl, 0, 1) - clamp(d.fr, 0, 1)) * D.steerPullDeg; // + pulls left (toward the worse corner)
  T.assist.driftHold += fx.driftHold; T.assist.holdThrottleDeg += fx.holdThrottleDeg;
  T.gearbox.shiftCut = Math.max(0.04, T.gearbox.shiftCut + fx.shiftCut);
  const kind = car.induction ? car.induction.kind : 'turbo';
  T.car.turbo = !!T.car.turbo || (fx.boost > 0 && kind === 'turbo'); // a turbo spools; a supercharger is there at once
  T.car.super = fx.boost > 0 && kind === 'super';
  applySetup(T, p.car, st);
  T.car.nos = fx.nosSeconds > 0; T.nos.seconds = fx.nosSeconds || T.nos.seconds;
  return T;
}

// Ability rating, 0-100: the car's own range (data/cars.js rating [stock, full]), how much of its upgrade tree is
// fitted (weighted), then its condition.
export function rating(p, carId = p.car, worn = true) {
  const car = carById(carId), st = carState(p, carId);
  let got = 0, all = 0;
  for (const [id, w] of Object.entries(WEIGHT)) { const m = car.levels[id] || 0; if (!m) continue; all += w; got += w * Math.min(st.levels[id], m) / m; }
  const frac = all ? got / all : 0;
  return Math.round((car.rating[0] + (car.rating[1] - car.rating[0]) * frac) * (worn ? 1 - 0.25 * (1 - condition(p, carId) / 100) : 1));
}
export function verdict(carRating, difficulty) {
  const d = carRating - difficulty;
  return d >= 0 ? { word: 'Recommended', cls: 'ok' } : d >= -12 ? { word: 'Tough', cls: 'warn' } : { word: 'Very tough', cls: 'bad' };
}
export function condition(p, carId = p.car) {
  const d = carState(p, carId).damage, w = d.engine * 0.3 + (d.fl + d.fr) * 0.15 + (d.rl + d.rr) * 0.12 + d.body * 0.16;
  return Math.round(100 * (1 - clamp(w, 0, 1)));
}

// ---- what a finished run pays: the entry, points, stars, the top tier, and first-time bonuses; all times the
// course's pay factor (harder courses pay more)
// the early-play boost (Evrtek 11-25): low at the easiest course, high at the hardest, on a cosine S-curve between
export function payBoost(difficulty) {
  const B = TUNING.economy.payBoost; if (!B) return 1;
  const t = clamp((difficulty - B.from) / (B.to - B.from), 0, 1), s = (1 - Math.cos(Math.PI * t)) / 2;
  return 1 + B.low + (B.high - B.low) * s;
}
// (11-27 (2)'s payCut, the outclassed and bored-crowd cuts, went with the levels, 11-27 (4): the range moves XP instead)
export function payout(p, result, course) {
  const E = TUNING.economy, f = (1 + course.difficulty * E.payPerDifficulty) * payBoost(course.difficulty), lines = [];
  const first = (p.firsts[course.id] ||= { clear: false, stars: 0, top: false });
  lines.push(['Entry', E.entryPay * f]);
  const cam = Math.min(result.cam || 0, result.score); // 11-30: of it, what the speed cameras paid
  lines.push(['Points', ((result.score - cam) * E.perPoint + cam * (E.perCamPoint ?? E.perPoint)) * f]);
  if (result.stars > 0) lines.push([result.stars === 1 ? '1 star' : result.stars + ' stars', E.starPay[result.stars] * f]);
  if (result.top) lines.push([TUNING.scoring.topTierName, E.degeneratePay * f]);
  if (!first.clear) lines.push([result.stars || result.top ? 'First clear' : 'First finish', E.firstClearPay * f]); // 12-03: no star, no clear (the same pay)
  if (result.stars > first.stars) lines.push(['New stars', (result.stars - first.stars) * E.firstStarPay * f]);
  if (result.top && !first.top) lines.push(['First ' + TUNING.scoring.topTierName, E.firstDegeneratePay * f]);
  for (const l of lines) l[1] = Math.round(l[1]);
  return { lines, total: lines.reduce((a, l) => a + l[1], 0), apply() { first.clear = true; first.stars = Math.max(first.stars, result.stars); first.top = first.top || result.top; } };
}

// ---- damage: a wall hit, sorted by where it landed. rel: the wall's direction from the car, relative to its nose
// (radians, + to the left); speed: m/s into the wall. Returns the part hit.
export function hit(p, rel, speed) {
  const D = TUNING.damage, d = carState(p).damage;
  const a = Math.abs(Math.atan2(Math.sin(rel), Math.cos(rel))), left = Math.sin(rel) > 0;
  const part = a < D.headOnDeg * Math.PI / 180 ? 'engine' : a < Math.PI * 0.42 ? (left ? 'fl' : 'fr') : a < Math.PI * 0.62 ? 'body' : (left ? 'rl' : 'rr');
  const amt = Math.max(0, speed - D.minHit) * D.perHit;
  d.body = clamp(d.body + Math.min(speed, 10) * 0.006, 0, 1); // every knock scuffs the paint
  d[part] = clamp(d[part] + amt, 0, 1);
  return { part, amt };
}
export function repairCost(p) {
  const E = TUNING.economy, d = carState(p).damage, sc = carById(p.car).partScale;
  let c = 0; for (const k of PARTS) c += d[k] * E.repair[PART_PRICE[k]] * sc;
  return Math.round(Math.min(c, E.repairCap * sc));
}
export function patchCost(p) { return Math.round(repairCost(p) * TUNING.economy.patchShare); }
export function repair(p, patch = false) {
  const cost = patch ? patchCost(p) : repairCost(p), d = carState(p).damage;
  if (cost <= 0 || p.credits < cost) return false;
  p.credits -= cost; tally(p, 'repairs'); tally(p, 'repairSpent', cost); tally(p, 'spent', cost);
  for (const k of PARTS) d[k] = patch ? d[k] * (1 - TUNING.economy.patchFix) : 0;
  return true;
}

// ---- saved progress (this browser only)
// ---- saved progress (this browser only): versioned, migrated forward, never wiped by an update
// The save carries its own version (SAVE_VERSION). Loading reads the newest key there is (older keys too), runs every
// migration from its version up to now, keeps any field it does not know (a newer build's data survives an older one),
// and keeps a copy of the save as it was found under BACKUP before the first write of a migrated one. A save that
// cannot be read is kept in BACKUP too, never thrown away. Each future change of shape adds one step to MIGRATE.
export const SAVE_VERSION = 7;
// v3 -> v4 (11-27 (4), the levels): the XP an old save's play would have earned. Every course finished: its first clear,
// its stars and its first DEGENERATE as first-time XP; every other run as a replay of a course it finished (the average of
// their base XP at their best stars, in range); every duel course won once (the duel record) its first-win XP. Its cars
// and parts stay owned and usable whatever its level; every course it finished stays open.
export function oldXp(s, duelsWon = []) {
  const P = PR(), done = COURSES.filter((c) => (s.firsts && s.firsts[c.id] && s.firsts[c.id].clear) || (s.best && s.best[c.id]));
  let xp = 0, rep = 0;
  for (const c of done) {
    const f = (s.firsts && s.firsts[c.id]) || {}, b = (s.best && s.best[c.id]) || {}, st = Math.max(f.stars || 0, b.stars || 0), top = !!(f.top || b.top), base = courseXp(c);
    xp += base * (P.firstClear + st * P.firstStar + (top ? P.firstDegenerate : 0));
    rep += base * (top ? P.xpDegenerate : P.xpStars[st] ?? 1);
  }
  if (done.length) xp += Math.max(0, (s.runs || 0) - done.length) * rep / done.length;
  for (const id of duelsWon) { const c = COURSES.find((x) => x.id === id); if (c) xp += P.firstDuelWin * courseXp(c); }
  return Math.round(xp);
}
const duelsWonSaved = () => { try { const r = JSON.parse(STORE.getItem(LEGACY.duels) || '{}'); return Object.keys(r).filter((k) => r[k] && r[k].won > 0); } catch (e) { return []; } };
const KEY = LEGACY.progress;                 // v3 to v5: the one career's key (since v6 each slot has its own: js/slots.js)
const OLD_KEYS = LEGACY.old;
const BACKUP = 'driftline.progress.backup';  // the last save found old, broken, erased or deleted, kept aside
const MIGRATE = {
  // v1 (0.1.0's first shape, never shipped live): one car's levels and damage at the top level
  1: (s) => { const n = newProgress(); const st = n.cars.kestrel; Object.assign(st.levels, s.levels || {}); if (s.damage) Object.assign(st.damage, s.damage); return Object.assign(n, { credits: s.credits ?? n.credits, best: s.best || {}, firsts: s.firsts || {}, runs: s.runs || 0, earned: s.earned || 0, v: 2 }); },
  // v2 -> v3: the key loses its version suffix; every car gets the fields added since (setup sheet, decals, glow)
  2: (s) => Object.assign(s, { v: 3 }),
  // v3 -> v4: XP for what it has done (oldXp above); the 11-27 (2) list of recent courses (the bored crowd) goes
  // (12-01: at the rate it was earned at, the 15% off being for runs to come; 6 below then puts it on the new curve)
  3: (s) => { s.xp = Math.round(oldXp(s, duelsWonSaved()) / 0.85); delete s.recent; s.v = 4; return s; },
  // v4 -> v5 (11-28, PICK YOUR RIDE): a save that has played keeps everything and skips the pick; one that never raced,
  // bought or earned a thing (the game opened once and left) is a new profile and picks
  4: (s) => { s.picked = !!((s.runs || 0) > 0 || (s.xp || 0) > 0 || (s.garage || []).length > 1 || Object.keys(s.best || {}).length || (s.credits ?? TUNING.economy.startCredits) !== TUNING.economy.startCredits); s.v = 5; return s; },
  // v5 -> v6 (11-28, ruling 43: three save slots): the career moves into slot 1 (migrateLegacy below) and carries the
  // time it was last played (a slot card shows it); one from before has none, so it reads as played the day it moved
  5: (s) => { if (!s.last) s.last = Date.now(); s.v = 6; return s; },
};
// v6 -> v7 (12-01, ruling 55): the XP curve and the star gates of 1.0.0, kept here so a career crosses over whole: the level it
// had and its place in it (its XP is moved to the same place on the new curve), and every course that stood open to it stays
// open (p.open) whatever the gates are now
const OLD6 = {
  curve: { 1: 930, 5: 930, 10: 930, 20: 930, 30: 960, 40: 1270, 50: 2180, 60: 2970, 70: 3520, 80: 3630, 90: 3800, 99: 3840 },
  stars: { harbour: 0, canyon: 6, mountain: 13, neon: 22, summit: 30 }, boss: 41,
  courses: { harbour: ['drydock-run', 'salt-pier', 'ember-bay'], canyon: ['red-mesa', 'dust-devil', 'scorpion-gulch'], mountain: ['pine-hollow', 'cedar-switchbacks', 'widowmaker-gorge'], neon: ['afterglow-boulevard', 'chrome-district', 'midnight-interchange'], summit: ['frostline-pass', 'skyline-ridge', 'cloudbreak-crown'] },
};
export function xpFrom6(xp) {
  const C = OLD6.curve, ks = Object.keys(C).map(Number).sort((a, b) => a - b); let at = 0, L = 1;
  for (; L < MAX_LEVEL; L++) { const need = stepOf(C, ks, L); if (xp < at + need) return Math.round(xpAtLevel(L) + (xp - at) / need * xpToNext(L)); at += need; }
  return Math.round(xpAtLevel(MAX_LEVEL) + (xp - at));
}
MIGRATE[6] = (s) => {
  if (!s.curve7) s.xp = xpFrom6(Math.max(0, s.xp || 0)); // (12-01: an old page left open writes a v7 career back as v6; the mark says its XP has crossed over)
  s.curve7 = 1;
  const stars = starsOf(s), open = Object.assign({}, s.open);
  for (const [r, n] of Object.entries(OLD6.stars)) if (stars >= n) for (const id of OLD6.courses[r]) if (id !== 'cloudbreak-crown' || stars >= OLD6.boss) open[id] = 1;
  s.open = open; s.v = 7; return s;
};
// 12-01 (later): the gates moved (stars alone, higher counts: config.js regionStars). A career from before (no sealed12 mark: 1.2.0,
// 1.2.1, or anything older coming through MIGRATE) keeps open every course that stood open to it under 1.2's gates, its stars and
// the foe of the world before. Its own XP, stars and slips are not touched. Once marked it is judged by the gates of now (and a
// course raced is open for good anyway), so loading it again changes nothing
const GATES12 = { stars: { harbour: 0, canyon: 7, mountain: 14, neon: 25, summit: 37, caldera: 49, starway: 61 }, course: { 'blacktide-market': 5, 'snakebite-spine': 12, 'sawblade-drop': 23, 'feedback-loop': 35, 'cloudbreak-crown': 47, 'rim-of-fire': 59, 'last-exit': 72 } };
function seal12(s) {
  if (s.sealed12) return s;
  const stars = starsOf(s), won = (s.slips && s.slips.won) || {}, open = Object.assign({}, s.open);
  for (const c of COURSES) {
    const i = REGIONS.findIndex((r) => r.id === c.region), guard = i > 0 ? FOES.find((f) => f.region === REGIONS[i - 1].id) : null;
    if (stars >= Math.max(GATES12.stars[c.region] || 0, GATES12.course[c.id] || 0) && (!guard || won[guard.id])) open[c.id] = 1;
  }
  if (Object.keys(open).length) s.open = open;
  s.sealed12 = 1; return s;
}
// 12-03 (Custos's 1.2.7 bug hunt, F2): each slot keeps its own copy aside (it had been one key for all three, and the slot list
// rewrote it on every draw while a slot could not be read). Outside the slot's own keys, so deleting a slot keeps it; written only
// when it would change
const backupKey = (n) => (n ? `driftline.backup.s${n}` : BACKUP);
function keepAside(n, raw) { try { const k = backupKey(n); if (raw != null && STORE.getItem(k) !== raw) STORE.setItem(k, raw); } catch (e) { /* full */ } }
const LS = () => { try { return globalThis.localStorage ? STORE : null; } catch (e) { return null; } };
function readSaved(keys = [KEY, ...OLD_KEYS], n = 0) {
  const ls = LS(); if (!ls) return null;
  for (const k of keys) { const raw = ls.getItem(k); if (raw == null) continue; try { return { key: k, raw, s: JSON.parse(raw) }; } catch (e) { keepAside(n, raw); return null; } }
  return null;
}
// bring any saved shape up to now, filling every car's state from a fresh one (fields added later get their defaults)
export function migrate(s) {
  if (!s || typeof s !== 'object') return null;
  let v = s.v || 1;
  while (v < SAVE_VERSION) { if (!MIGRATE[v]) return null; s = MIGRATE[v](s); v = s.v; }
  seal12(s);
  const n = newProgress(), out = Object.assign(n, s, { v: SAVE_VERSION });
  // 12-03 (Custos's 1.2.7 bug hunt, F3): a field of the wrong type (a hand-edited save, or a future bug) goes back to its default
  // rather than breaking the slot menu or the payout
  const obj = (x) => x && typeof x === 'object' && !Array.isArray(x), d = newProgress();
  for (const f of ['best', 'firsts', 'cars', 'open', 'ach']) if (f in out && !obj(out[f])) out[f] = d[f] === undefined ? {} : d[f];
  if (!Array.isArray(out.garage)) out.garage = ['kestrel'];
  out.cars = out.cars || {};
  out.garage = (out.garage || ['kestrel']).filter((id, i, arr) => carById(id).id === id && arr.indexOf(id) === i);
  if (!out.garage.length) out.garage = ['kestrel'];
  for (const id of out.garage) {
    const fresh = newCarState(carById(id)), st = out.cars[id] || fresh;
    out.cars[id] = Object.assign({}, st, { levels: Object.assign(fresh.levels, st.levels), owned: Object.assign(fresh.owned, st.owned), pick: Object.assign(fresh.pick, st.pick), setup: Object.assign(fresh.setup, st.setup), damage: Object.assign(fresh.damage, st.damage) });
  }
  if (!out.garage.includes(out.car)) out.car = out.garage[0];
  if (!isFinite(out.credits) || out.credits < 0) out.credits = 0;
  if (!isFinite(out.xp) || out.xp < 0) out.xp = 0;
  if (!out.cams || typeof out.cams !== 'object') out.cams = {}; // 11-30: none before
  if (!out.slips || typeof out.slips !== 'object') out.slips = {}; // 12-01: none before
  if (!out.tally || typeof out.tally !== 'object') out.tally = {};
  out.name = validName(out.name); // 11-28 (6): none before (null), and one that breaks the rules is dropped, never shown
  return out;
}
// ---- 11-28 (ruling 43): the slots. A slot's career, as saved (migrated forward and written back if it was older), or
// null when the slot holds none (a save that cannot be read is kept aside under BACKUP and the slot reads empty)
export function loadSlot(n) {
  const k = slotKey('progress', n), found = k && readSaved([k], n); if (!found) return null;
  let out = null; try { out = migrate(JSON.parse(JSON.stringify(found.s))); } catch (e) { out = null; }
  if (!out) { keepAside(n, found.raw); return null; }
  if ((found.s && found.s.v) !== SAVE_VERSION) { keepAside(n, found.raw); try { STORE.setItem(k, JSON.stringify(out)); } catch (e) { /* not saved; play on */ } }
  return out;
}
// ---- 11-30 (ruling 52): the best speed at each of a course's cameras, in the career: cams[course] = { r: its road, k: [km/h] }.
// A course whose road has changed (road, as a ghost reads it) starts its cameras afresh. A save of 1.0.0 has none; 1.0.0
// opening this one keeps them as it keeps every field it does not know
export const camBests = (p, c) => { const b = p.cams && p.cams[c.id]; return b && b.r === (c.road || 1) && Array.isArray(b.k) ? b.k : []; };
// a pass at kmh: returns the best before it (0: the first pass), and keeps the better one
export function keepCam(p, c, id, kmh) {
  const k = camBests(p, c).slice(), was = k[id] || 0, v = Math.round(kmh);
  if (v > was) { for (let i = 0; i < id; i++) k[i] = k[i] || 0; k[id] = v; (p.cams ||= {})[c.id] = { r: c.road || 1, k }; }
  return was;
}
export const slotKeyOf = () => slotKey('progress');
// the active slot's career (a new one when it holds none)
export const loadProgress = (n = activeSlot()) => loadSlot(n) || newProgress();
// kept in the active slot, stamped with the time (the card's "last played"); with no slot active nothing is kept
export function saveProgress(p) { const k = slotKey('progress'); if (!k) return; try { p.v = SAVE_VERSION; p.last = Date.now(); STORE.setItem(k, JSON.stringify(p)); } catch (e) { /* not saved; play on */ } }
// a slot is filled once its career has picked its ride (a slot left at PICK YOUR RIDE, or erased, reads EMPTY)
export function slotInfo(n) {
  const p = loadSlot(n);
  if (!p || !p.picked) return { n, filled: false };
  return { n, filled: true, level: levelOf(p), xp: p.xp, car: p.car, type: carById(p.car).type, stars: starsOf(p), last: p.last || 0, name: p.name || null, champ: !!p.champ, full: !!(p.ach && p.ach.full) };
}
export const slots = () => Array.from({ length: SLOT_COUNT }, (_, i) => { try { return slotInfo(i + 1); } catch (e) { return { n: i + 1, filled: false }; } }); // (F3: one bad slot reads EMPTY, never stops the menu)
export const firstEmpty = () => { const e = slots().find((x) => !x.filled); return e ? e.n : null; };
// delete a slot: its career, duel record, tips and ghosts (the career kept aside under BACKUP, as an erase always was)
export function deleteSlot(n) {
  const ls = LS(); if (!ls || !slotKey('progress', n)) return false;
  try { const raw = ls.getItem(slotKey('progress', n)); if (raw) keepAside(n, raw); for (const k of slotKeys(ls, n)) ls.removeItem(k); } catch (e) { return false; }
  return true;
}
// Settings > Erase my progress: the active slot, deleted the same way
export function resetProgress() { const n = activeSlot(); if (n) deleteSlot(n); return newProgress(); }
// once, on the first start of a build with slots: the one career from before (save v5 or older, under the old keys)
// moves to slot 1 with its duel record, tips and ghosts, losing nothing; the old save is kept as BACKUP. A save that
// never picked its ride (the game opened and left) is no career: it is kept aside, and the slots start empty.
export function migrateLegacy() {
  const ls = LS(); if (!ls) return { moved: false };
  try { if (ls.getItem(META)) return { moved: false }; } catch (e) { return { moved: false }; }
  const found = readSaved(); let moved = false;
  if (found) {
    const out = migrate(JSON.parse(JSON.stringify(found.s)));
    try { ls.setItem(BACKUP, found.raw); } catch (e) { /* full */ }
    if (out && out.picked && !ls.getItem(slotKey('progress', 1))) {
      try {
        ls.setItem(slotKey('progress', 1), JSON.stringify(out));
        const copy = (from, to) => { const v = ls.getItem(from); if (v != null) ls.setItem(to, v); };
        copy(LEGACY.duels, slotKey('duels', 1)); copy(LEGACY.tips, slotKey('tips', 1));
        const ghosts = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(LEGACY.ghost)) ghosts.push(k); }
        for (const k of ghosts) copy(k, slotKey('ghost.' + k.slice(LEGACY.ghost.length), 1));
        for (const k of [KEY, ...OLD_KEYS, LEGACY.duels, LEGACY.tips, ...ghosts]) ls.removeItem(k);
        moved = true;
      } catch (e) { return { moved: false }; } // not written (storage full): left as it was, tried again next start
    } else { for (const k of [KEY, ...OLD_KEYS]) ls.removeItem(k); }
  }
  try { ls.setItem(META, JSON.stringify({ v: 1 })); } catch (e) { /* tried again next start */ }
  return { moved };
}
