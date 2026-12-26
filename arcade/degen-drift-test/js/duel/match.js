
import { TUNING } from '../config.js?v=1.4.2-smooth1';
import { COURSES } from '../courses/index.js?v=1.4.2-smooth1';
import { FOES, MATCH } from '../data/foes.js?v=1.4.2-smooth1';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const BY_ID = new Map(COURSES.map((c) => [c.id, c]));
export function starPos(score, course) {
const L = [0, ...course.stars, course.degenerate, course.degenerate * 1.15];
if (!(score > 0)) return 0;
for (let k = 0; k < L.length - 1; k++) if (score < L[k + 1]) return k + (score - L[k]) / (L[k + 1] - L[k]);
return L.length - 1;
}
const EMAX = [0, 0, 0.564, 0.846, 1.029, 1.163, 1.267, 1.352, 1.424, 1.485, 1.539, 1.586, 1.629, 1.668, 1.703, 1.736, 1.766, 1.794, 1.82, 1.844, 1.867];
export const bestLift = (n) => (n <= 1 ? 0 : n < EMAX.length ? EMAX[n] : Math.sqrt(2 * Math.log(n)) - (Math.log(Math.log(n)) + Math.log(4 * Math.PI)) / (2 * Math.sqrt(2 * Math.log(n))));
export function skillRead(p) {
const D = TUNING.duels, tally = (p && p.tally) || {}, rows = [];
for (const [id, b] of Object.entries((p && p.best) || {})) {
const c = BY_ID.get(id); if (!c || !b || !(b.score > 0)) continue;
const n = Math.max(1, tally['runs:' + id] || 1);
rows.push({ d: c.difficulty, x: starPos(b.score, c) - D.readSd * bestLift(n) });
}
if (!rows.length) return D.noRead;
rows.sort((a, b) => b.d - a.d);
const use = rows.slice(0, D.readCourses);
return +(use.reduce((a, r) => a + r.x, 0) / use.length).toFixed(3);
}
export function matchedPace(foe, read) {
const D = TUNING.duels, M = MATCH[foe.step - 1];
const p = read >= D.refRead ? M.pace + D.perStarUp * (read - D.refRead)
: read >= D.lowRead ? M.low + (M.pace - M.low) * (read - D.lowRead) / (D.refRead - D.lowRead)
: M.low - D.perStarLow * (D.lowRead - read);
return +clamp(p, D.floor, M.ceil).toFixed(4);
}
export function bandTarget(lead, chase) {
const D = TUNING.duels;
if (lead > 0) return D.push * (chase ? smooth(D.chaseFrom, D.chaseFull, lead) : smooth(D.pushFrom, D.pushFull, lead));
return -D.ease * smooth(D.easeFrom, D.easeFull, -lead);
}
export function matchCfg(base, p, read = null) {
if (!(TUNING.duels.match > 0) || !base) return base;
const foe = FOES.find((f) => f.id === base.foe), M = MATCH[foe.step - 1], q = read ?? skillRead(p), pace = matchedPace(foe, q);
return Object.assign({}, base, { pace, gas: 1, mistakes: M.mistakes, ceil: M.ceil, floor: TUNING.duels.floor, read: q, band: TUNING.duels.band > 0 });
}

