
export function tally(p, key, n = 1) { if (!p) return 0; const t = (p.tally ||= {}); return (t[key] = (t[key] || 0) + n); }
export function most(p, key, v) { if (!p || !(v > 0)) return 0; const t = (p.tally ||= {}); return (t[key] = Math.max(t[key] || 0, v)); }
export const count = (p, key) => (p && p.tally && p.tally[key]) || 0;
const listeners = new Map();
export function on(type, fn) { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); return () => { const L = listeners.get(type); L.splice(L.indexOf(fn), 1); }; }
export function emit(type, data = {}) { for (const k of [type, '*']) for (const fn of listeners.get(k) || []) { try { fn(data, type); } catch (e) { console.error(e); } } }
export function countRun(p, r) {
const s = r.stats || {};
for (const [k, v] of [['runs', 1], ['runs:' + r.course.region, 1], ['runs:' + r.course.id, 1], ['type:' + r.car.type, 1], ['seconds', r.seconds || 0], ['metres', r.metres || 0], ['driftS', s.driftTime], ['zoneS', s.zoneTime], ['sweetS', s.sweetTime],
['links', s.links], ['holds', s.holds], ['switches', s.switches], ['swings', s.swings], ['kisses', s.kisses], ['chains', s.chains], ['walls', s.walls], ['wiped', s.wiped], ['cams', s.cams], ['brushes', (r.odd || {}).brushes]]) if (v > 0) tally(p, k, v);
if (r.stars >= 3) tally(p, 'stars3'); if (r.top) tally(p, 'degenerates'); if (!s.walls) tally(p, 'clean'); if (r.stars > 0) tally(p, 'clears'); else tally(p, 'noStars');
if (r.car.prize) tally(p, 'prizeRuns'); if (r.car.starter) tally(p, 'starterRuns');
for (const [k, v] of [['bestChain', s.bestChain], ['bestRun', r.score], ['maxMult', s.maxMult], ['topKmh', r.topKmh], ['maxAngle', s.maxAngle], ['camBest', s.camBest],
['chainLinks', s.chainLinks], ['longDrift', s.longDrift], ['bestRow', s.bestRow], ['lostMost', s.lostMost], ['holdsRun', s.holds], ['kissRun', s.kisses], ['wallRun', s.walls]]) most(p, k, Math.round((v || 0) * 10) / 10);
const o = r.odd || {};
for (const [k, v] of [['brushRun', o.brushes], ['tailM', o.tailM], ['wrongM', o.wrongM], ['parkS', o.parkS], ['slowS', r.seconds], ['brokenPct', r.cond == null ? 0 : 100 - r.cond]]) most(p, k, Math.round(v || 0));
if (!s.walls) tally(p, 'clean:' + r.course.region);
if (!(r.score > 0)) tally(p, 'zero');
if (r.stars >= 3) { if (!s.walls && !o.brushes && !s.kisses) tally(p, 'flawless'); if (s.chains > 0 && s.chains <= 4) tally(p, 'fewChains'); if (r.stock) tally(p, 'stock3'); if (r.tuned) tally(p, 'tuned3'); }
}
export function countDuel(p, d) {
tally(p, 'duels'); tally(p, d.won ? 'duelsWon' : 'duelsLost');
if (d.won && d.outright) tally(p, 'outright'); if (d.won && d.chased) tally(p, 'chased'); if (d.decider) tally(p, 'decider');
if (!d.won) { if (d.foe) tally(p, 'lostTo:' + d.foe); return; }
if (d.decider) tally(p, 'deciderWon');
if (d.type) tally(p, 'dwin:' + d.type);
if (d.foe && !d.slips) tally(p, 'rematch:' + d.foe);
if (d.foe && (count(p, 'lostTo:' + d.foe) || (p.slips && p.slips.lost && p.slips.lost[d.foe]))) tally(p, 'revenge');
if (d.contacts === 0) tally(p, 'untouched');
if (d.near) tally(p, 'minStake'); if (d.under) tally(p, 'underdog');
}

