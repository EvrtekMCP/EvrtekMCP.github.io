// DEGEN DRIFT: foes paced to the player (12-06 (3), ruling 76; Evrtek after 1.3.0-store2 with his son: "the bosses might need a
// little bit of rubber banding ... can we have some level of competition that bases itself on the quality of the player so that a
// great player wins but feels like it was competitive?"). Pure JS (the game and tools/duels.mjs, tools/economy.mjs share it).
//   1. THE READ (skillRead): how good the player is, from what the save already knows: the best score on each course against
//      that course's star lines, as a star position (0 nothing, 1 to 3 the stars, 4 DEGENERATE, 5 well past it), less what the
//      number of tries there would lift a best by luck alone (a best of 20 tries says less than a best of 1), over the hardest
//      courses driven (where the player is now). On the scale tools/economy.mjs plays its players on: the average player runs
//      from about 1.7 to 2.4, the prodigy about 3. Nothing bought counts: not the car, not the parts, not the credits.
//   2. THE PACE (matchedPace): the foe's pace (js/duel/rival.js: how hard it drives its own car) from the read, between two
//      marks on its row in data/foes.js MATCH: pace, at a great read (TUNING.duels.refRead), set so a practised player wins
//      most fights by a little; low, at an average one (lowRead), set so an average player wins the first foes more often than
//      not and the later ones less; in a straight line between, so a foe sits a little under a great player's pace and further
//      under an average one's. Under lowRead only perStarLow slower a star (a new player is not handed the fight); over refRead
//      perStarUp faster. Never under floor, never over the row's ceil: the fastest its car goes round its road cleanly
//      (measured: tools/duels.mjs --ceiling; the rows: tools/duels.mjs --pace, the win rates by pace).
//   3. THE BAND (bandTarget, applied by duel.js Leg and rival.js): in the race, a foe that falls behind pushes (up to push, never
//      past its ceiling), and one far ahead eases a little (to ease, and a touch off the gas). It moves slowly (bandRate a second),
//      so it reads as a driver trying harder or settling, never a jump or a brake. In the chase leg it pushes from a car's
//      length (the count's own gap), so the five seconds in a row are a fight.
// Nothing on the screen says any of it. TUNING.duels.match 0 is the fixed staircase (TUNING.duels.stairs); band 0 no band.
import { TUNING } from '../config.js?v=1.3.2-garage1';
import { COURSES } from '../courses/index.js?v=1.3.2-garage1';
import { FOES, MATCH } from '../data/foes.js?v=1.3.2-garage1';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const BY_ID = new Map(COURSES.map((c) => [c.id, c]));

// a score as a star position on a course: 0 at nothing, 1/2/3 at the star lines, 4 at DEGENERATE, 5 at 1.15 times that
export function starPos(score, course) {
  const L = [0, ...course.stars, course.degenerate, course.degenerate * 1.15];
  if (!(score > 0)) return 0;
  for (let k = 0; k < L.length - 1; k++) if (score < L[k + 1]) return k + (score - L[k]) / (L[k + 1] - L[k]);
  return L.length - 1;
}
// how far above its mean the best of n tries lands, in spreads (the expected largest of n draws from a bell curve)
const EMAX = [0, 0, 0.564, 0.846, 1.029, 1.163, 1.267, 1.352, 1.424, 1.485, 1.539, 1.586, 1.629, 1.668, 1.703, 1.736, 1.766, 1.794, 1.82, 1.844, 1.867];
export const bestLift = (n) => (n <= 1 ? 0 : n < EMAX.length ? EMAX[n] : Math.sqrt(2 * Math.log(n)) - (Math.log(Math.log(n)) + Math.log(4 * Math.PI)) / (2 * Math.sqrt(2 * Math.log(n))));

// THE READ: the save's star position, a number (see above); with nothing driven yet, noRead (an average player's first hour)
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

// THE PACE a foe drives at against a read (its MATCH row; ceil caps it, floor holds it)
export function matchedPace(foe, read) {
  const D = TUNING.duels, M = MATCH[foe.step - 1];
  const p = read >= D.refRead ? M.pace + D.perStarUp * (read - D.refRead)
    : read >= D.lowRead ? M.low + (M.pace - M.low) * (read - D.lowRead) / (D.refRead - D.lowRead)
    : M.low - D.perStarLow * (D.lowRead - read);
  return +clamp(p, D.floor, M.ceil).toFixed(4);
}

// THE BAND: the pace it reaches for at a gap (lead: m you are ahead, + you, - the foe), in the chase leg or not. + it pushes,
// - it eases. The Leg moves the foe toward this at bandRate a second
export function bandTarget(lead, chase) {
  const D = TUNING.duels;
  if (lead > 0) return D.push * (chase ? smooth(D.chaseFrom, D.chaseFull, lead) : smooth(D.pushFrom, D.pushFull, lead));
  return -D.ease * smooth(D.easeFrom, D.easeFull, -lead);
}

// the foe's numbers for a duel against this save: its row, and with match on, its pace from the read and the ceiling for the band
export function matchCfg(base, p, read = null) {
  if (!(TUNING.duels.match > 0) || !base) return base;
  const foe = FOES.find((f) => f.id === base.foe), M = MATCH[foe.step - 1], q = read ?? skillRead(p), pace = matchedPace(foe, q);
  return Object.assign({}, base, { pace, gas: 1, mistakes: M.mistakes, ceil: M.ceil, floor: TUNING.duels.floor, read: q, band: TUNING.duels.band > 0 });
}
