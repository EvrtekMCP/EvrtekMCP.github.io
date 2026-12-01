// DEGEN DRIFT: the career's counters and the game's events (12-01, ruling 55: the achievements come after this and read both;
// nothing on screen reads them yet). Pure JS: the game, the Node tools and the tests share it.
//
// COUNTERS, kept in the career (p.tally, saved with it, a slot each). A save from before 12-01 starts them at nothing, but
// what a career already knows it keeps: p.runs, p.earned, p.best, p.firsts, p.garage, p.cams, the duel record.
//   runs (finished) clears stars3 degenerates (runs at each) clean (no wall hit all run) noStars
//   seconds metres (raced) driftS zoneS sweetS (seconds) links holds switches swings kisses chains
//   bestChain bestRun maxMult topKmh maxAngle (the highest) walls wiped cams camBest (passes; the highest)
//   runs:<region> runs:<course> (finished runs there) type:<class> (finished runs in a class of car)
//   duels duelsWon duelsLost outright chased decider (won outright; by the chase leg's countdown; went to a third leg)
//   slips slipsWon slipsLost (races for slips) foe:<id> (raced for slips) down:<id> (beaten) carsWon carsLost forfeits
//   carsBought carsSold partsBought looksBought repairs repairSpent spent levelUps tunes (setups changed, once a visit)
//   prizeRuns (finished runs in a won car) starterRuns (in a starter) wins (the game won: the last foe beaten)
//
// EVENTS, as they happen: on(type, fn) or on('*', fn); emit(type, data). data.p is the career.
//   run     { course, region, score, stars, top, first, newBest, stats, car, clean, seconds }    a finished run
//   duel    { course, foe, won, slips, outright, decider, car, legs }                            a finished duel
//   slips   { foe, course, how: 'open' | 'stake' | 'won' | 'lost' | 'refused' | 'forfeit' | 'resume', car, value }
//   camera  { course, id, kmh, best }      kiss {}      level { from, to }      opened { list }
//   car     { how: 'buy' | 'sell' | 'won' | 'lost' | 'pick', id }      part { cat, tier, car }      look { cos, opt, car }
//   won     { runs, seconds, level }       the game won (the last foe beaten)      share {}      slot { n, fresh }
export function tally(p, key, n = 1) { if (!p) return 0; const t = (p.tally ||= {}); return (t[key] = (t[key] || 0) + n); }
export function most(p, key, v) { if (!p || !(v > 0)) return 0; const t = (p.tally ||= {}); return (t[key] = Math.max(t[key] || 0, v)); }
export const count = (p, key) => (p && p.tally && p.tally[key]) || 0;

const listeners = new Map();
export function on(type, fn) { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); return () => { const L = listeners.get(type); L.splice(L.indexOf(fn), 1); }; }
export function emit(type, data = {}) { for (const k of [type, '*']) for (const fn of listeners.get(k) || []) { try { fn(data, type); } catch (e) { console.error(e); } } }

// a finished run's counters. r: { course, stars, top, score, stats (scoring.js), seconds, metres, topKmh, car (data/cars.js) }
export function countRun(p, r) {
  const s = r.stats || {};
  for (const [k, v] of [['runs', 1], ['runs:' + r.course.region, 1], ['runs:' + r.course.id, 1], ['type:' + r.car.type, 1], ['seconds', r.seconds || 0], ['metres', r.metres || 0], ['driftS', s.driftTime], ['zoneS', s.zoneTime], ['sweetS', s.sweetTime],
    ['links', s.links], ['holds', s.holds], ['switches', s.switches], ['swings', s.swings], ['kisses', s.kisses], ['chains', s.chains], ['walls', s.walls], ['wiped', s.wiped], ['cams', s.cams]]) if (v > 0) tally(p, k, v);
  if (r.stars >= 3) tally(p, 'stars3'); if (r.top) tally(p, 'degenerates'); if (!s.walls) tally(p, 'clean'); if (r.stars > 0) tally(p, 'clears'); else tally(p, 'noStars');
  if (r.car.prize) tally(p, 'prizeRuns'); if (r.car.starter) tally(p, 'starterRuns');
  for (const [k, v] of [['bestChain', s.bestChain], ['bestRun', r.score], ['maxMult', s.maxMult], ['topKmh', r.topKmh], ['maxAngle', s.maxAngle], ['camBest', s.camBest]]) most(p, k, Math.round((v || 0) * 10) / 10);
}
export function countDuel(p, d) {
  tally(p, 'duels'); tally(p, d.won ? 'duelsWon' : 'duelsLost');
  if (d.won && d.outright) tally(p, 'outright'); if (d.won && d.chased) tally(p, 'chased'); if (d.decider) tally(p, 'decider');
}
