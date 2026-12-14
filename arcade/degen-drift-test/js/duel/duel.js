// DEGEN DRIFT: the downhill duels (day 4), the rules as pure JS (the game and tools/duels.mjs share them).
// Evrtek (12-01, ruling 63): "The duel should have a distance calculator that gains you points as you are ahead. by the end of
// the run you have a total score based on the distance you maintained. The second run with you behind operates the opposite
// way. If by the end of the race the score you accumulate is higher than the opponent's then you win."
//   - Two legs on a duel course: in leg 1 you start in front, in leg 2 you chase. The two legs' totals decide.
//   - Through a leg, whoever is ahead on the road banks points for the gap held: RULES.pts a second for every metre of it past
//     a dead band (side by side, trading paint, is level). Held over time, so a gap in the slow corners (where it shrinks in
//     metres) counts as much as the same gap in seconds on a straight (where it stretches): metres x seconds is seconds of gap
//     x metres of road. It counts from a few seconds in, the grid's head start is no lead. A car off the road banks nothing.
//   - The leg ends when either car crosses the line: what was held on the way is the score; there is no bonus at the line (it
//     would count the gap twice and make the duel a race to the line again). A contact you cause costs RULES.contactPts.
//   - Clear away (outright): a lead big enough that the leader all but never loses the duel from there, measured, not guessed
//     (tools/duels.mjs --clear: 2,240 duels played out without it, from weak to strong against every foe): 100 m on the road, held
//     3 s, once the leader is 40% down the leg, by whoever also leads the duel on points; in leg 2 and the decider, either way. Of
//     639 duels it would have ended, the side it handed the duel to went on to lose 1. In leg 1 no lead was safe: the chaser of
//     leg 2 can still get by and win on the countdown (300 m up in leg 1, the rival still lost 5 of 31), so leg 1 has none.
//   - The chase (12-01, Evrtek): the chaser who gets by and holds it while a count of five runs down on the screen wins the duel
//     there and then. You in leg 2. Never in the decider. chaseStep() says what counts. The rival chasing in leg 1 could have the
//     same (RULES.rivalChase); measured, it ended most duels a few hundred metres into leg 1, so it is off.
//   - Sudden death (day 5): two legs that end within RULES.tie of each other go to a third leg, led by whoever is behind on
//     points; that leg alone decides.
//   - The rival is a car like yours (same physics, its own tune and parts) driven by rival.js on a racing line (a duel draws no
//     drift zones and scores none), with the odd mistake you can pounce on. It never gets help from the physics.
import { TUNING } from '../config.js?v=1.3.2-garage1';
import * as G from '../garage.js?v=1.3.2-garage1';
import { CATEGORIES } from '../data/upgrades.js?v=1.3.2-garage1';
import { FOES, STAIRS, STAIRS_125 } from '../data/foes.js?v=1.3.2-garage1';
import { camLap } from '../scoring.js?v=1.3.2-garage1';
import { matchCfg, bandTarget } from './match.js?v=1.3.2-garage1';

// who you race on each world's last map (js/data/foes.js): 12-01 (ruling 55), seven foes in their own one-off cars, the ones
// you win from them. A rival's strength is its car and how hard it drives it: 12-02, its step on the staircase (data/foes.js
// STAIRS: pace, which sets its throttle too (gas), mistakes, top speed; keep: it keeps to its pace in a bend). Win rates by
// the stand-ins, people's thumbs and the foe's own hands, in the car a player has when the foe comes up (tools/duels.mjs):
// WORKBENCH 12-02. (The friendly three of day 4 to 11-28, SIDEWINDER on DUST DEVIL, TIMBER on CEDAR and HALO on CLOUDBREAK,
// are in git.)
export const DUELS = Object.fromEntries(FOES.map((f) => { const S = (TUNING.duels.stairs === 1 ? STAIRS_125 : STAIRS)[f.step - 1]; return [f.course, { foe: f.id, rival: f.car.id, who: f.who, paint: f.car.look.paint, parts: null, step: S.step, pace: S.pace, gas: S.gas ?? S.pace, keep: 1, angle: f.angle, mistakes: S.mistakes, vmax: S.top ?? undefined, line: f.card, racing: true }]; }));
// 12-06 (3) (ruling 76): the foe's numbers for a duel against this save. With TUNING.duels.match on, its pace comes from the save's
// skill read (js/duel/match.js) and it carries the band; off, its row of the staircase as above. read: a read to use in place of
// the save's (the tools)
export const duelCfg = (courseId, p, read = null) => matchCfg(DUELS[courseId], p, read);
export const RULES = {
  pts: 10,          // points a second for each metre of lead past the dead band
  dead: 3,           // m: closer than this the two are level and nobody banks
  warm: 8,           // s into the leg, and...
  warmM: 120,        // ...m down the road (the leader) before a gap counts: the grid's 8 m head start is no lead
  hyst: 1,           // m past level before a pass is called (no Passed!/got by ping-pong side by side)
  contactPts: 2000,  // what a contact you cause costs (a 10 m lead held 25 s)
  // day 5: a touch is one incident until the cars have been apart this long (or it has gone on rubMax seconds), and it
  // costs you only if you drove into the rival at hitSpeed or more; a slow lean side by side is a rub and costs nothing
  hitSpeed: 2.0, apart: 0.6, rubMax: 2.5,
  tie: 2500,         // two legs closer than this go to a sudden-death third leg (about one duel in twenty between even drivers)
  // clear away, measured (tools/duels.mjs --clear): this far ahead on the road (m), held this long (s), once the leader is this
  // share of the leg down the road, in these legs (3: the decider), the leader on the road leading the duel on points too.
  // on: 0 turns it off (the measuring runs)
  clear: { on: 1, m: 100, hold: 3, from: 0.4, legs: [2, 3], points: 1 },
  rivalChase: 0,     // 1: the rival chasing in leg 1 has the same countdown you have in leg 2 (measured: it ends most duels in leg 1; off)
};
const onRoad = (tr, c) => Math.abs(c.lat) <= tr.half[c.trackI] + 0.6;

// two cars touching: each as two circles along its length; push apart, trade the closing speed (a soft knock), and
// say who drove into whom. Returns null or { fault: 'player' | 'rival', speed }.
const C = [1.25, -1.25], R = 1.02;
export function contact(a, b) {
  let best = null;
  if (Math.abs((a.y || 0) - (b.y || 0)) > 3) return null; // 12-01: on two levels of a road that passes over itself
  for (const ca of C) for (const cb of C) {
    const ax = a.x + Math.sin(a.psi) * ca, az = a.z + Math.cos(a.psi) * ca, bx = b.x + Math.sin(b.psi) * cb, bz = b.z + Math.cos(b.psi) * cb;
    const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
    if (d < 2 * R && (!best || d < best.d)) best = { d, nx: dx / (d || 1), nz: dz / (d || 1) };
  }
  if (!best) return null;
  const { d, nx, nz } = best, push = (2 * R - d) / 2 + 0.01;
  a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
  // closing speeds along the normal: who was moving into whom
  const va = a.vx * nx + a.vz * nz, vb = -(b.vx * nx + b.vz * nz), closing = va + vb;
  if (closing > 0) {
    const j = closing * 0.6; // equal masses, restitution 0.2: each gives up most of its closing speed
    a.vx -= nx * j; a.vz -= nz * j; b.vx += nx * j; b.vz += nz * j;
    a.r *= 0.7; b.r *= 0.7;
  }
  return { fault: va >= vb ? 'a' : 'b', speed: Math.max(0, closing) };
}

const newCount = () => ({ on: false, t: 0, n: 0, wait: false, best: 0, won: false });
// One leg. The game (or the simulator) steps the player's car itself; the leg steps the rival, watches both, and keeps
// the score. Distances are along the road from the duel's start line; the finish is one lap on from the front slot.
// before: the duel's balance coming into this leg (the legs before it; 0 in the decider, which stands alone)
export class Leg {
  constructor(track, course, player, rival, driver, playerLeads, decider = false, before = 0) {
    const G = course.duel.grid, front = G[0][0], back = G[1][0];
    this.track = track; this.cfg = DUELS[course.id]; this.player = player; this.rival = rival; this.driver = driver;
    this.playerLeads = playerLeads; this.decider = decider; this.before = before;
    this.pStart = playerLeads ? front : back; this.rStart = playerLeads ? back : front;
    this.finishAt = front + track.length;
    this.pDist = this.pStart; this.rDist = this.rStart; this.pPrevS = null; this.rPrevS = null;
    this.t = 0; this.rFinishT = null; this.pFinishT = null; this.contacts = 0; this.bumps = 0; this.rubs = 0; this.touch = null;
    this.pPts = 0; this.rPts = 0; this.pen = 0; this.counting = false; this.best = 0; this.worst = 0; // the gap held, the most each way (m)
    this.chasing = !playerLeads && !decider; this.chase = newCount(); this.resets = 0; this.resetT = -99; this.pMax = -1e9; // 12-01: the countdown
    this.rChasing = playerLeads && !decider && RULES.rivalChase > 0; this.rchase = newCount(); this.pResetT = -99; this.rMax = -1e9; this.pXZ = null;
    this.clearT = 0; this.clearSide = 0; this.outright = null; this.by = null; this.done = false; this.events = []; this.passes = 0; this.wasAhead = playerLeads;
    this.leadOn = Math.sign(before); // who leads the duel on points (1 you, -1 the rival, 0 nobody yet)
    this.bandHi = 0; this.bandLo = 0; // 12-06 (3): the most the band pushed and eased this leg (the tools read them)
  }
  // the grid slots: [s, lateral] for the player and the rival
  slots(course) { const G = course.duel.grid; return this.playerLeads ? { player: G[0], rival: G[1] } : { player: G[1], rival: G[0] }; }
  // metres the player is ahead (negative: behind)
  lead() { return this.pDist - this.rDist; }
  // this leg's score so far (yours less the rival's less what your contacts cost), and the duel's with the legs before it
  score() { return this.pPts - this.rPts - this.pen; }
  balance() { return this.before + this.score(); }
  // how far down the leg the leader is (0..1)
  progress() { const len = this.finishAt - Math.min(this.pStart, this.rStart); return Math.max(0, Math.min(1, (Math.max(this.pDist, this.rDist) - Math.min(this.pStart, this.rStart)) / len)); }
  // a fixed step of the race (1/120 s), after the player's car has stepped
  step(dt, racing = true) {
    if (this.done) return;
    const tr = this.track;
    if (racing) {
      this.driver.toLine = this.finishAt - this.rDist; // 12-06: it races to the line, not to the bend past it (rival.js zoneAhead)
      const inp = this.driver.drive(this.rival, dt, this.player);
      this.rival.step(dt, inp);
      for (const e of this.rival.events) if (e.type === 'shift') this.events.push({ type: 'rshift', up: e.up, cut: e.cut }); // for its voice
      this.rival.events.length = 0;
      this.t += dt;
    }
    // distance along the road for both (the sum of small steps, so a lap counts)
    if (this.pPrevS !== null) this.pDist += tr.ds(this.pPrevS, this.player.s); this.pPrevS = this.player.s;
    if (this.rPrevS !== null) this.rDist += tr.ds(this.rPrevS, this.rival.s); this.rPrevS = this.rival.s;
    if (!racing) return;
    // the line: either car over it ends the leg (yours comes in through playerFinished, from the game's own lap)
    if (this.rFinishT === null && this.rDist >= this.finishAt) { this.rFinishT = this.t; this.events.push({ type: 'rivalFinished' }); this.end(null); return; }
    // you put back on the road (R): seen as a jump with no speed, for the rival's countdown
    { const P = this.player, j = this.pXZ && (P.x - this.pXZ[0]) ** 2 + (P.z - this.pXZ[1]) ** 2 > 2.5 ** 2 && P.speed < 1; this.pXZ = [P.x, P.z]; if (j) this.pResetT = this.t; }
    // contact: the one who drove in pays (only the player can pay; the rival's knock just costs it speed). One incident
    // per touch, so leaning on each other through a corner is one rub, not a penalty every second
    const c = contact(this.player, this.rival);
    if (c) {
      if (this.touch && this.t - this.touch.t0 > RULES.rubMax) this.touch = null;
      if (!this.touch) { this.touch = { t0: this.t, hit: false, bump: false }; this.rubs++; this.events.push({ type: 'rub', speed: c.speed }); }
      this.touch.t = this.t;
      if (c.speed >= RULES.hitSpeed) {
        if (c.fault === 'a' && !this.touch.hit) { this.touch.hit = true; this.contacts++; this.pen += RULES.contactPts; this.events.push({ type: 'contact', fault: 'player', speed: c.speed, pts: RULES.contactPts }); }
        else if (c.fault === 'b' && !this.touch.bump) { this.touch.bump = true; this.bumps++; this.events.push({ type: 'contact', fault: 'rival', speed: c.speed }); }
      }
    } else if (this.touch && this.t - this.touch.t > RULES.apart) this.touch = null;
    // passes on the road (a metre past level, so side by side does not call them back and forth)
    const L = this.lead();
    // 12-06 (3) (ruling 76): the band. The foe reaches for a push when behind and an ease when far ahead (match.js bandTarget), at
    // bandRate a second at most, so it reads as trying harder or settling. In the chase leg it pushes from a car's length
    const dr = this.driver;
    if (dr && dr.cfg && dr.cfg.band && TUNING.duels.band > 0) {
      const want = bandTarget(L, this.chasing), r = TUNING.duels.bandRate * dt;
      dr.band += Math.max(-r, Math.min(r, want - dr.band));
      this.bandHi = Math.max(this.bandHi, dr.band); this.bandLo = Math.min(this.bandLo, dr.band);
    }
    if (this.wasAhead ? L < -RULES.hyst : L > RULES.hyst) { this.wasAhead = !this.wasAhead; this.passes++; this.events.push({ type: this.wasAhead ? 'pass' : 'passed' }); }
    // the gap banked: from the warm-up on, the leader on the road, past the dead band
    if (!this.counting && this.t >= RULES.warm && Math.max(this.pDist - this.pStart, this.rDist - this.rStart) >= RULES.warmM) { this.counting = true; this.events.push({ type: 'counting' }); }
    if (this.counting) {
      const g = Math.abs(L) - RULES.dead;
      if (g > 0) { if (L > 0 ? onRoad(tr, this.player) : onRoad(tr, this.rival)) { if (L > 0) this.pPts += g * RULES.pts * dt; else this.rPts += g * RULES.pts * dt; } }
      this.best = Math.max(this.best, L); this.worst = Math.min(this.worst, L);
    }
    // who leads the duel on points (a turning point: a sound in the game)
    const b = this.balance(), on = b > 0 ? 1 : b < 0 ? -1 : this.leadOn;
    if (on !== this.leadOn) { if (this.leadOn !== 0 || this.counting) this.events.push({ type: on > 0 ? 'lead' : 'lost' }); this.leadOn = on; }
    this.clearStep(dt, L);
    if (this.done) return;
    if (this.chasing && this.pFinishT === null) this.chaseStep(dt);
    if (this.rChasing && !this.done) this.rChaseStep(dt);
  }
  // clear away: RULES.clear.m ahead on the road, held RULES.clear.hold seconds, once the leader is RULES.clear.from of the leg
  // down the road and leads the duel on points too, in the legs it is for; either way. clearT counts the hold (with clearSide:
  // 1 you, -1 the rival)
  clearOn() { const K = RULES.clear; return K.on > 0 && K.legs.includes(this.decider ? 3 : this.playerLeads ? 1 : 2); }
  clearStep(dt, L) {
    const K = RULES.clear, side = this.clearOn() && this.counting && this.progress() >= K.from && Math.abs(L) >= K.m && (!K.points || Math.sign(this.balance()) === Math.sign(L)) ? Math.sign(L) : 0;
    if (side && side === this.clearSide) this.clearT += dt; else { if (this.clearSide && !side) this.events.push({ type: 'clear', how: 'off' }); this.clearT = side ? dt : 0; this.clearSide = side; if (side) this.events.push({ type: 'clear', how: 'on', side }); }
    if (side && this.clearT >= K.hold) { this.by = 'clear'; this.end(side > 0 ? 'win' : 'lose'); }
  }
  // 12-01, the chase leg's countdown: ahead by the road for TUNING.chase.seconds and the duel is won. What counts: the leg well
  // under way (seconds and metres past the line, so no fluke off the grid), a car's length clear by distance along the road
  // (never across it: a cut or a spin gains nothing, and backing over the line only loses metres), on the road, moving on over
  // new road at a speed, and the rival moving too and not just put back on it. Between a level nose and a length clear, or
  // while any of that fails, the count waits; the rival ahead again starts it over
  // 12-06 (ruling 74, Evrtek: "you need to hold that 5-second window of being far enough ahead for a 5-second consecutive, not
  // 5 seconds in total during a race"): with TUNING.chase.consecutive (on), it never waits: whatever breaks it once it runs (back
  // inside a length, off the road, too slow, the rival put back on it) sets it back to nothing, and the 'off' event says how far
  // it had got (t), for the HUD's ring to snap back from. consecutive 0 is the waiting count of 12-01
  chaseStep(dt) {
    const resets = this.driver && this.driver.log ? this.driver.log.filter((x) => x === 'reset').length : 0;
    if (resets !== this.resets) { this.resets = resets; this.resetT = this.t; this.count(this.chase, 'chase', null); }
    const forward = this.pDist > this.pMax - 0.5; this.pMax = Math.max(this.pMax, this.pDist);
    this.countOn(dt, this.chase, 'chase', this.lead(), this.pDist, this.rDist, this.player, this.rival, forward, this.resetT, 'win');
  }
  // 12-01 (ruling 63): the same for the rival chasing you in leg 1 (RULES.rivalChase); you put back on the road starts it over
  rChaseStep(dt) {
    if (this.pResetT === this.t) this.count(this.rchase, 'rchase', null);
    const forward = this.rDist > this.rMax - 0.5; this.rMax = Math.max(this.rMax, this.rDist);
    this.countOn(dt, this.rchase, 'rchase', -this.lead(), this.rDist, this.pDist, this.rival, this.player, forward, this.pResetT, 'lose');
  }
  count(ch, type, how) { if (ch.on && how === null) this.events.push({ type, how: 'off', t: ch.t }); ch.on = false; ch.t = 0; if (how === null) { ch.n = 0; ch.wait = false; } }
  countOn(dt, ch, type, L, myDist, itsDist, me, it, forward, itsResetT, outcome) {
    const C = TUNING.chase, tr = this.track;
    if (!(C.on > 0) || this.done || this.rFinishT !== null) { ch.on = false; ch.t = 0; return; }
    if (L <= 0) { this.count(ch, type, null); return; }
    const started = this.t > C.warmup && myDist > C.startM && itsDist > C.startM * 0.5;
    const ok = started && L >= C.gapM && forward && me.u > 0 && me.speed * 3.6 >= C.minKmh && it.speed * 3.6 >= C.minKmh && Math.abs(me.lat) <= tr.half[me.trackI] + 0.6 && this.t - itsResetT > C.resetWait;
    if (!ok && C.consecutive > 0) { if (ch.on) this.count(ch, type, null); return; } // (12-06: broken, back to nothing)
    ch.wait = !ok;
    if (!ok) return;
    if (!ch.on) { ch.on = true; ch.t = 0; ch.n = C.seconds + 1; }
    ch.t += dt; ch.best = Math.max(ch.best, ch.t);
    const n = Math.ceil(C.seconds - ch.t - 1e-6);
    if (n !== ch.n) { ch.n = n; this.events.push({ type, how: 'tick', n }); }
    if (ch.t >= C.seconds) { ch.won = true; this.by = type; this.end(outcome); }
  }
  // the player's lap is done (main.js's finish, through the duel)
  playerFinished() { if (this.pFinishT === null) this.pFinishT = this.t; this.end(null); }
  end(outright) {
    if (this.done) return;
    this.done = true; this.outright = outright; this.finalGap = this.lead();
    this.events.push({ type: 'end', outright, by: this.by });
  }
  result() {
    return { you: Math.round(this.pPts), rival: Math.round(this.rPts), contacts: this.contacts, pen: this.pen, score: Math.round(this.score()),
      gapM: Math.round(this.finalGap ?? this.lead()), best: Math.round(this.best), worst: Math.round(this.worst), outright: this.outright, by: this.by,
      chased: this.by === 'chase' || this.by === 'rchase', passes: this.passes, playerLeads: this.playerLeads, t: +this.t.toFixed(1), at: +this.progress().toFixed(3) };
  }
}

// the whole duel from its legs: an outright leg decides it; otherwise the two legs' scores add up, and a sudden-death
// third leg (when the two were within RULES.tie) decides it on its own
export function verdict(legs) {
  const o = legs.find((l) => l.outright);
  const total = legs.reduce((a, l) => a + l.score, 0);
  if (o) return { won: o.outright === 'win', outright: o.outright, chased: !!o.chased, by: o.by || null, total, suddenDeath: legs.length > 2 };
  if (legs.length > 2) return { won: legs[2].score !== 0 ? legs[2].score > 0 : total > 0, outright: null, total, suddenDeath: true };
  return { won: total > 0, outright: null, total, suddenDeath: false };
}
// after two legs: does it go to sudden death?
export const suddenDeath = (legs) => legs.length === 2 && !legs.some((l) => l.outright) && Math.abs(legs[0].score + legs[1].score) < RULES.tie;
// who leads a leg: you in leg 1, the rival in leg 2, and in sudden death whoever is behind on points
export const playerLeads = (legNo, legs) => (legNo === 1 ? true : legNo === 2 ? false : legs[0].score + legs[1].score < 0);

// what a duel pays: off a decent run on the same course (the cars builder's payout() on a copy of the player's
// progress with that course's first-time bonuses already taken), a bit more for a win, still something for a loss,
// and a first-win bonus per course
export const DUEL_PAY = { win: 1.6, lose: 0.8, outright: 0.2, firstWin: 1.0 };
export function duelPay(payout, progress, course, outcome, firstWin) {
  const p = JSON.parse(JSON.stringify(progress)); p.firsts[course.id] = { clear: true, stars: 3, top: true };
  const decent = Math.round((course.stars[0] + course.stars[1]) / 2 - 0.55 * camLap(course)); // (11-30: less what those lines ask of the speed cameras: a duel has none, and pays what it did; 12-06: camLap, the cameras' part of the lines under the one rule)
  const base = payout(p, { score: decent, stars: 1, top: false }, course).total;
  const lines = [['Duel entry', base * (outcome.won ? DUEL_PAY.win : DUEL_PAY.lose)]];
  if (outcome.won && outcome.outright) lines.push(['Outright', base * DUEL_PAY.outright]);
  if (outcome.won && firstWin) lines.push(['First win here', base * DUEL_PAY.firstWin]);
  for (const l of lines) l[1] = Math.round(l[1]);
  return { lines, total: lines.reduce((a, l) => a + l[1], 0), base };
}

// a car's tune with a share of its parts fitted (the rival's own progress, never the player's): the cars builder's
// deriveTune() on a fresh progress for that car
export function carProgress(id, frac) {
  const p = G.newProgress(); p.car = id; p.garage = [id];
  const st = G.carState(p, id);
  if (frac != null) for (const c of CATEGORIES) st.levels[c.id] = Math.round(G.maxLevel(id, c.id) * frac); // (none: a one-off, as it comes)
  return p;
}
export function carTune(id, frac) { return G.deriveTune(carProgress(id, frac)); }
carTune.rating = (id, frac) => G.rating(carProgress(id, frac), id);
