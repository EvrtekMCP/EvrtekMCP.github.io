// DRIFTLINE: drift scoring, built to Evrtek's ruling (2026-11-15, via Dirigent):
//   - every corner has a zone on the road (a band along the drift line) with a tighter sweet spot inside it;
//   - points come only while drifting inside a zone, scaled by speed (the more the better) and, less, by angle; the
//     sweet spot pays more. 11-28 (ruling 42, "speed pays"): by the METRE drifted, times a speed factor linear in speed
//     (v / 80 km/h: 40 km/h pays half of 80 over the same zone); under the minimum speed nothing pays;
//   - leaving a zone still drifting opens a short link window; reaching a NEW zone still drifting links the chain and
//     raises the multiplier (to a cap);
//   - the drift ending, or the window running out, banks the chain: its points times the multiplier;
//   - touching a wall wipes the unbanked points and the multiplier. 11-19 (Evrtek: "if you graze the wall gently, then
//     I don't want that to be a punishment"): only a HIT does (car.js judges every contact); a GRAZE keeps the chain,
//     its multiplier and its points, but the wall pays nothing while the car touches it (wall.grazePay) and touching
//     is no time on the sweet spot, so riding the wall is never a drift. 11-25: a WALL KISS (the flank meeting the
//     wall flat and light) keeps the chain too, and adds a little to it (wall.kissPoints).
// 11-18 (Evrtek's multiplier, after test v12): two more ways up for the same multiplier, while a chain is live:
//   - HOLD the sweet spot: every holdM metres held in it (still sliding) is a step (11-28: was every second, which a
//     slow car earned in fewer metres);
//   - a SWITCHBACK: a slide one way, then a flip to a slide the other way, each held at least switchHoldM metres (11-28:
//     was half a second), is a step. A flick held less than that counts for nothing and breaks nothing. It works
//     anywhere the chain is live: inside one bend, through an S, between zones in the link window.
//   The link stays as it was (a step, and the window that carries the chain from zone to zone). The cap is higher.
// 11-30 (ruling 52, Evrtek: "we need more to do on straight aways. either points for style of doing switch backs, or bonuses
// for a top speeds being achieved"), both, so each straight is a choice (config.js: cams, swings; each can be off alone,
// and with both off this is 1.0.0's scoring to the last digit: tools/test/straights.mjs):
//   - SPEED CAMERAS (track.js findCameras): the speed as the car crosses the painted line, forward, once a run, pays at
//     once into the total (camPoints below: steep near the top), and camSlide more for crossing it at a drift angle. The
//     chain is not touched, and a wall afterwards cannot take it;
//   - a SWITCHBACK ON A STRAIGHT (outside the zones' road) also pays style points into the chain, more for each in a row,
//     and refills the link window, so a good driver carries one chain down the straight to the next zone; with no chain
//     live it starts one. Only over swingKmh, and only on new road: further along than the car has been this run and
//     swingGapM past the last one paid, so weaving in place, circling, backing up and riding a stretch again pay nothing.
//     A chain begun on a straight takes the +1s only once a zone has fed it, so weaving the straights alone is worth little.
// 12-06 (ruling 74, Evrtek's store play notes on 1.3.0; config.js has his words by each number):
//   - a SWITCHBACK in a zone puts switchPoints (by the speed factor) into the chain beside its +1, so it pays at x10 too;
//   - a SPEED CAMERA pays one rule everywhere: camPerKmh a km/h (camPoints). It paid a share of the course's line, judged
//     against each camera's own speed, so the same speed paid 30 times more on one road than another;
//   - the WALL BRUSH: drifting with the tail inside wall.brushGap of a wall, never touching (car.js rearGap), pays by the
//     metre, by how close and by the speed factor, into the chain as it ends; the WALL KISS (a light touch while sliding: the
//     flank or, now, a rear corner) pays wall.kissPoints by the speed factor, once each wall.kissGapM of new road;
//   - THE 360: the heading against the travel, counted round through one spin (spinStep): a full turn banks spinPoints at once.
//   None of it in a duel (zones off there). Each has its own switch in config.js; all off is 1.3.0's scoring.
// 12-06 (3) (ruling 76, Evrtek after 1.3.0-store2):
//   - THE 720 AND THE 1080 ("a 720 doesn't mean you've done a few 360s, you need to do 2 consecutive 360s in short order"): the
//     turns count only through ONE unbroken spin, the heading going round one way with no stall (spinStep). A 360 pays as before;
//     the second full turn of the same spin is a 720, the third a 1080, each a big payout of its own (spin720, spin1080);
//   - THE REVERSE SELFIE ("extra style points for being able to hit a mid point of a 360 at the time where the speed camera takes
//     your picture"): a camera's picture taken mid-spin with the car facing back against its travel pays a bonus on top (cover).
// Pure JS; every number lives in TUNING.scoring.
import { TUNING } from './config.js?v=1.3.2-garage1';

const DEG = 180 / Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const tens = (v) => Math.round(v / 10) * 10;

// 11-18: the hold and switchback count, shared with the duel's drift meter (js/duel/duel.js). tick() once a step:
// sliding = past the slide angle; sweet = in the sweet spot while drifting. Afterwards hold / swap say whether a hold
// step or a switchback came due this tick; holdM is the metres toward the next hold step (the HUD's ring). 11-28: both
// count the metres the car travels (car.speed x dt), never the seconds, so the same zone gives the same steps at any speed.
export class Steps {
  constructor() { this.reset(); }
  reset() { this.holdM = 0; this.outT = 0; this.dir = 0; this.dirM = 0; this.held = 0; this.hold = false; this.swap = false; }
  tick(dt, car, sliding, sweet) {
    const Sc = TUNING.scoring, ds = (car.speed || 0) * dt;
    this.hold = false; this.swap = false;
    // the sweet spot, held without a break (a moment past its edge is no break; the time out of it does not count)
    if (sweet) { this.outT = 0; this.holdM += ds; if (this.holdM >= Sc.holdM) { this.holdM -= Sc.holdM; this.hold = true; } }
    else if (this.holdM > 0 && (this.outT += dt) > Sc.holdGrace) { this.holdM = 0; this.outT = 0; }
    // the way the slide is held: a new way held switchHoldM metres is a switchback from the last way held that long
    if (sliding) {
      const d = car.beta > 0 ? 1 : -1;
      if (d !== this.dir) { this.dir = d; this.dirM = 0; }
      this.dirM += ds;
      if (this.dirM >= Sc.switchHoldM && this.held !== d) { this.swap = this.held !== 0; this.held = d; }
    }
  }
}

// 11-28 (ruling 42): the factors a zone pays by, shared with the duel's drift meter. Speed: linear, v / speedRefKmh (to the
// cap); angle, the lesser factor: 1 - angleWeight at the slide angle to 1 + angleWeight at angleIdealDeg and past it
export const speedFactor = (kmh) => clamp(kmh / TUNING.scoring.speedRefKmh, 0, TUNING.scoring.speedFactorMax);
export function angleFactor(angle) { const Sc = TUNING.scoring; return 1 - Sc.angleWeight + 2 * Sc.angleWeight * clamp((angle - Sc.minAngleDeg) / (Sc.angleIdealDeg - Sc.minAngleDeg), 0, 1); }

// what a camera pays at a speed: 12-06 (ruling 74), camPerKmh for every whole km/h, the same on every camera of every course
// (142 km/h, 1,420). Until 12-06 it was a share of the course's DEGENERATE line on a curve against each camera's own speed
export const camPoints = (kmh) => Math.max(0, Math.round(kmh)) * TUNING.scoring.camPerKmh;
// a camera's own speed (km/h): what a clean fast lap in the course's level build passes it at (courses/*.js cams, one each, in
// the order the run meets them). Since 12-06 it pays nothing by it: the HUD's cue shows it as the speed to beat until there is a best
export const camRef = (track, id) => (track.course.cams && track.course.cams[id]) || 120;
// what the clean fast lap's cameras pay together on a course (its cams at their own speeds): the part of the star lines that
// asks for cameras (tools/starlines.mjs) and what a duel, which has none, leaves out of its pay (duel.js)
export const camLap = (course) => (TUNING.scoring.cams > 0 ? (course.cams || []).reduce((a, k) => a + camPoints(k), 0) : 0);

export class DriftScore {
  constructor(track) { this.track = track; this.events = []; this.steps = new Steps(); this.straights = true; this.zones = true; this.reset(); } // straights: cameras and paid switchbacks (a duel has neither); zones (12-01, ruling 63): a duel scores none
  reset() {
    this.total = 0;          // banked
    this.acc = 0;            // the live chain, before the multiplier
    this.mult = 1;
    this.drifting = false; this.dropT = 0; this.driftT = 0;
    this.zoneId = -1;        // the zone being scored in right now (-1 none)
    this.lastZoneId = -1;    // the zone the chain last scored in
    this.linkOpen = false; this.linkT = 0;
    this.inZone = false; this.sweet = false; this.zoneNear = null; this.offLine = 0;
    this.rate = 0; this.angle = 0; this.speedF = 0; // rate: points a second right now; speedF: the speed factor paying (0 under the minimum)
    this.steps.reset(); this.holdFrac = 0;
    this.events.length = 0;
    this.kissSeen = null; this.kissT = 9; this.kissAt = -1e9; // 11-25: the car's kiss count last seen; s since a kiss was paid; 12-06: where (road covered)
    // 12-06: the brush under way (points, m held, s out of the gap; where the last paid one ended) and the spin (the turn counted,
    // s straight, turns paid in it, the heading against the travel last step, where the last paid one was)
    this.brushPts = 0; this.brushM = 0; this.brushOut = 0; this.brushAt = -1e9;
    this.spinSum = 0; this.spinCalm = 0; this.spinTurns = 0; this.relWas = null; this.spinAt = -1e9;
    this.spinDir = 0; this.spinStall = 0; this.spinWall = false; this.wallCool = 0; this.spinBack = 0; this.spinHalf = 1; // 12-06 (3): the way it turns, s stalled, how far back against it, this spin's halving
    // 11-30: the road covered since the run began (m, less what was backed over), the furthest of it, where the last paid
    // switchback was, the most slide since it, how many in a row; the cameras taken
    this.sWas = null; this.along = 0; this.far = 0; this.back = 0; this.swingAt = -1e9; this.swingPeak = 0; this.row = 0; this.camSeen = new Set();
    this.stats = { chains: 0, bestChain: 0, links: 0, holds: 0, switches: 0, maxMult: 1, walls: 0, wiped: 0, zoneTime: 0, sweetTime: 0, driftTime: 0, maxAngle: 0, kisses: 0, kissPaid: 0, swings: 0, swingPts: 0, cams: 0, camPts: 0, camBest: 0,
      // 12-01, for the achievements (nothing here scores): the most links in one chain, the longest drift (m, unbroken), the most switchbacks
      // in a row on a straight, the biggest chain a wall took, cameras taken sideways
      chainLinks: 0, longDrift: 0, bestRow: 0, lostMost: 0, camSlides: 0,
      // 12-06 (ruling 74): what switchbacks paid; the brushes and their points, the best; the full turns paid and their points
      switchPts: 0, brushes: 0, brushPts: 0, bestBrush: 0, spins: 0, spinPts: 0,
      // 12-06 (3) (ruling 76): the spins paid (each 360, 720 or 1080 once), the most turns in one, the 720s and 1080s; reverse selfies and their points
      spinMoves: 0, spinBest: 0, spin720s: 0, spin1080s: 0, selfies: 0, selfiePts: 0 };
    this.linksNow = 0; this.driftM = 0;
  }
  get chainValue() { return Math.round(this.acc * this.mult); }
  // a step up the multiplier (to the cap); the event says what earned it and what it added (0 at the cap)
  raise(type, by) {
    const was = this.mult;
    this.mult = Math.min(TUNING.scoring.multCap, this.mult + by);
    this.stats.maxMult = Math.max(this.stats.maxMult, this.mult);
    this.events.push({ type, mult: this.mult, add: this.mult - was });
  }

  update(dt, car) {
    const Sc = TUNING.scoring, tr = this.track;
    const angle = Math.abs(car.beta) * DEG, kmh = car.speed * 3.6;
    this.angle = angle;
    const sliding = angle >= Sc.minAngleDeg && kmh >= Sc.minSpeedKmh && car.u > 0;
    if (sliding) { this.dropT = 0; this.drifting = true; this.driftT += dt; this.driftM += car.speed * dt; if (this.driftM > this.stats.longDrift) this.stats.longDrift = this.driftM; this.stats.driftTime += dt; this.stats.maxAngle = Math.max(this.stats.maxAngle, angle); }
    else if (this.drifting) { this.dropT += dt; if (this.dropT > Sc.dropGrace) { this.drifting = false; this.driftT = 0; this.driftM = 0; this.bank('ended'); } }
    // 11-25 the wall kiss (car.js judge: the flank meeting the wall flat and light): the chain and its multiplier were
    // never at risk; each new kiss adds wall.kissPoints to a live chain (at most one in wall.kissGap s), which the
    // multiplier then pays on when it banks. The 'kiss' event carries what it paid (0 with no chain, or too soon)
    const kn = car.kisses || 0;
    this.kissT += dt;
    if (this.kissSeen === null || kn < this.kissSeen) this.kissSeen = kn;
    else if (kn > this.kissSeen) {
      this.kissSeen = kn; this.stats.kisses++;
      // 12-06: by the speed factor (was kissPoints flat); to a live chain as before, or sliding (a kiss may start one); fast
      // enough, never in a duel, and one each kissGapM of new road
      const W = TUNING.wall, room = this.along >= this.kissAt + (W.kissGapM || 0);
      const paid = !(W.kissPay > 0) ? (this.acc > 0 && this.kissT >= W.kissGap ? W.kissPoints : 0) // (kissPay 0: 11-25's flat kiss to a live chain)
        : this.zones && (this.acc > 0 || this.drifting) && kmh >= Sc.minSpeedKmh && this.kissT >= W.kissGap && room ? tens(W.kissPoints * speedFactor(kmh)) : 0;
      if (paid > 0) { this.acc += paid; this.kissT = 0; this.kissAt = this.along; this.stats.kissPaid += paid; }
      this.events.push({ type: 'kiss', points: paid, mult: this.mult });
    }

    // 11-30: the road covered, and the cameras' lines
    const road = this.straights && (Sc.cams > 0 || Sc.swings > 0);
    if (road || this.zones) this.cover(car, kmh, sliding); // (12-06: the road covered counts for the kisses, brushes and spins too)
    // where the car sits against the zone bands
    const zn = this.zones ? tr.zoneAt(car.s) : null;
    let inZone = false, sweet = false, off = 0;
    if (zn) {
      const t = tr.zoneT(zn, car.s), half = tr.halfAt(car.trackI, 0);
      off = car.lat - tr.zoneLine(zn, t, half);
      inZone = Math.abs(off) <= zn.zoneHalf; sweet = Math.abs(off) <= zn.sweetHalf;
    }
    this.zoneNear = zn; this.inZone = inZone; this.sweet = sweet; this.offLine = off;

    this.rate = 0; this.speedF = 0;
    const touching = TUNING.wall.grazes > 0 && car.contact > 0; // 11-19: on the wall this step (a graze, or a hit)
    const fast = kmh >= Sc.minSpeedKmh; // 11-28: under the minimum speed nothing pays (not even in the drop grace)
    if (inZone && this.drifting) {
      this.row = 0; // 11-30: a run of switchbacks is one straight's
      if (this.zoneId !== zn.id) {
        // into a zone: a new zone inside an open window links the chain
        if (this.acc > 0 && this.lastZoneId !== zn.id && (this.linkOpen || this.lastZoneId >= 0)) {
          this.stats.links++; this.stats.chainLinks = Math.max(this.stats.chainLinks, ++this.linksNow); this.raise('link', Sc.multStep);
        } else if (this.acc === 0) this.events.push({ type: 'start' });
        this.zoneId = zn.id; this.lastZoneId = zn.id; this.linkOpen = false; this.linkT = 0;
      }
      // 11-28: per metre (car.speed x dt), times the speed factor (linear): points a second go as the speed squared
      const sf = fast ? speedFactor(kmh) : 0;
      this.speedF = sf;
      this.rate = Sc.zonePointsPerM * sf * angleFactor(angle) * (sweet ? Sc.sweetMult : 1) * (touching ? TUNING.wall.grazePay : 1) * car.speed;
      this.acc += this.rate * dt;
      this.stats.zoneTime += dt; if (sweet) this.stats.sweetTime += dt;
    } else if (this.zoneId >= 0) {
      // out of the band (past the zone's end, or off its line): the link window opens and drains
      this.zoneId = -1;
      if (this.acc > 0 && this.drifting) { this.linkOpen = true; this.linkT = Sc.linkWindow; this.events.push({ type: 'window' }); }
    }
    // 11-18: holds and switchbacks, counted while there is a chain for them to multiply
    const st = this.steps;
    st.tick(dt, car, sliding, inZone && this.drifting && sweet && !touching && fast);
    const live = this.acc > 0;
    if (live) {
      if (st.hold) { this.stats.holds++; this.raise('hold', Sc.holdStep); }
      if (st.swap && this.lastZoneId >= 0) {
        this.stats.switches++; this.raise('switch', Sc.switchStep); // (11-30: a chain no zone has fed yet, one begun on a straight, takes no step for it)
        // 12-06 (ruling 74): in a zone it pays too, whatever the multiplier (on a straight swing() pays its style points)
        if (zn && Sc.switchPoints > 0) { const p = tens(Sc.switchPoints * speedFactor(kmh)); this.acc += p; this.stats.switchPts += p; this.events[this.events.length - 1].points = p; }
      }
    }
    if (road && Sc.swings > 0) {
      if (st.swap) { if (!zn) this.swing(kmh, live); this.swingPeak = 0; }
      if (sliding) this.swingPeak = Math.max(this.swingPeak, angle); // the way it is being held now
    }
    // 12-06 (ruling 74): the wall brush and the 360 (a duel scores neither: zones off)
    if (this.zones && TUNING.wall.brush > 0) this.brushStep(dt, car, kmh, sliding && fast && !touching);
    if (this.zones && Sc.spins > 0) this.spinStep(dt, car, kmh);
    this.holdFrac = this.acc > 0 ? clamp(st.holdM / Sc.holdM, 0, 1) : 0;
    if (this.linkOpen) {
      this.linkT -= dt;
      if (this.linkT <= 0) { this.linkT = 0; this.linkOpen = false; this.bank('window'); }
    }
  }

  // 11-30: how far along the road the car is, and a camera's line crossed forward
  cover(car, kmh, sliding) {
    const Sc = TUNING.scoring, tr = this.track, was = this.sWas;
    this.sWas = car.s;
    if (was === null) return;
    const ds = tr.ds(was, car.s);
    if (Math.abs(ds) > 12) return; // put back on the road (R), not driven
    this.along += ds; this.far = Math.max(this.far, this.along); this.back = Math.min(this.back, this.along);
    if (this.straights && Sc.cams > 0 && ds > 0) for (const c of tr.cameras || []) {
      const d = tr.ds(was, c.s); // to the line from where the car was
      if (d <= 0 || d > ds || this.camSeen.has(c.id)) continue;
      this.camSeen.add(c.id);
      if (c.launch && this.back < -6) continue; // backed up off the grid for a longer run at it: not taken
      const ref = camRef(tr, c.id), base = camPoints(kmh), slide = sliding && base > 0, extra = slide ? tens(base * Sc.camSlide) : 0, points = base + extra;
      this.total += points; this.stats.cams++; if (slide) this.stats.camSlides++; this.stats.camPts += points; this.stats.camBest = Math.max(this.stats.camBest, kmh);
      this.events.push({ type: 'camera', id: c.id, kmh, points, base, extra, slide, ref });
      // 12-06 (3) (ruling 76) THE REVERSE SELFIE: the picture taken mid-spin (a spin under way, a quarter turn of it or more) with the car
      // facing back against its travel (within camBackDeg of reversed): camBackPerKmh a km/h on top, its own callout
      if (Sc.camBack > 0 && Sc.spins > 0 && Sc.spinChain > 0 && Math.abs(this.spinSum) >= Math.PI / 2 && this.spinStall <= Sc.spinStallS) {
        const rel = wrapA(car.psi - Math.atan2(car.vx, car.vz));
        if (Math.abs(rel) >= Math.PI - Sc.camBackDeg / DEG) {
          const bonus = Math.max(0, Math.round(kmh)) * Sc.camBackPerKmh;
          this.total += bonus; this.stats.selfies++; this.stats.selfiePts += bonus;
          this.events.push({ type: 'selfie', id: c.id, kmh, points: bonus, deg: Math.round(Math.abs(rel) * DEG) });
        }
      }
    }
  }
  // 11-30: a switchback on a straight. The +1 a live chain takes for it is 1.0.0's (raise, above); on new road and fast
  // enough it pays style points and refills the window, or starts a chain (the +1 waits for a zone to feed that one)
  swing(kmh, live) {
    const Sc = TUNING.scoring;
    if (kmh < Sc.swingKmh || this.along < this.far - 1 || this.along < this.swingAt + Sc.swingGapM) return;
    this.swingAt = this.along; this.row++; this.stats.bestRow = Math.max(this.stats.bestRow, this.row);
    const pts = Sc.swingPoints * Math.min(this.row, Sc.swingRowMax) * speedFactor(kmh) * angleFactor(this.swingPeak);
    this.acc += pts; this.linkOpen = true; this.linkT = Sc.linkWindow;
    this.stats.swings++; this.stats.swingPts += pts;
    if (this.lastZoneId < 0 || !live) this.events.push({ type: 'switch', mult: this.mult, add: 0, start: !live });
    Object.assign(this.events[this.events.length - 1], { style: Math.round(pts), row: this.row });
  }

  // 12-06 (ruling 74) THE WALL BRUSH: sliding, fast, off the wall, the tail inside brushGap of it (car.js rearGap) on new road:
  // each metre pays brushPerM by how close (1 at the wall, 0 at brushGap) and the speed factor, to brushMax; out of the gap
  // longer than brushGrace, it ends, and what it made goes into the chain as one (a brush of under brushMinM pays nothing)
  brushStep(dt, car, kmh, ok) {
    const W = TUNING.wall, g = car.rearGap ?? Infinity, fresh = this.along >= this.far - 1;
    if (ok && g > 0 && g <= W.brushGap && fresh && this.brushPts < W.brushMax && (this.brushM > 0 || this.along >= this.brushAt + (W.brushGapM || 0))) {
      const ds = car.speed * dt;
      this.brushPts = Math.min(W.brushMax, this.brushPts + W.brushPerM * (1 - g / W.brushGap) * speedFactor(kmh) * ds); this.brushM += ds; this.brushOut = 0;
    } else if (this.brushM > 0 && ((this.brushOut += dt) > W.brushGrace || this.brushPts >= W.brushMax)) this.endBrush();
  }
  endBrush() {
    const W = TUNING.wall, pts = tens(this.brushPts);
    if (this.brushM >= W.brushMinM && pts > 0) {
      this.acc += pts; this.stats.brushes++; this.stats.brushPts += pts; this.stats.bestBrush = Math.max(this.stats.bestBrush, pts); this.brushAt = this.along;
      this.events.push({ type: 'brush', points: pts, m: Math.round(this.brushM), mult: this.mult });
    }
    this.brushPts = 0; this.brushM = 0; this.brushOut = 0;
  }
  // 12-06 (ruling 74) THE 360: the heading against the way the car is going (not the slide angle, which stops at a reverse),
  // added up step by step through one spin. A full turn of it banks at once; under spinMinKmh, a wall hit (wipe) or the car
  // straight again for spinCalmS ends the spin. What a turn pays: spinPoints, halved for every turn paid before it this run, and
  // spinRow times for the second and third turns of one spin; spinGapM of new road from the last spin paid
  // 12-06 (3) (ruling 76, Evrtek: "you need to do 2 consecutive 360s in short order to call it a 720, and then also a 1080"): with
  // spinChain on, the turns build only through ONE unbroken spin. It is over when the heading stalls (turning under spinStallDps for
  // more than spinStallS), turns back the other way (spinBackDeg against the spin), or under spinMinKmh, or at a wall hit (wipe).
  // Separate 360s never add up. A full turn pays THE 360 (spinPoints, halved for each spin paid before it this run); the second full
  // turn of the same spin is THE 720 and the third THE 1080: each pays what brings the spin to spin720 / spin1080 in all (by the same
  // halving). spinChain 0 is ruling 74's count (over only when straight again: spinCalm) and its pay (spinRow)
  endSpin() { this.spinSum = 0; this.spinTurns = 0; this.spinDir = 0; this.spinBack = 0; this.spinWall = false; this.spinBroke = false; this.spinCalm = 0; }
  spinStep(dt, car, kmh) {
    const Sc = TUNING.scoring, chain = Sc.spinChain > 0;
    if (this.wallCool > 0) this.wallCool -= dt; // 12-06 (Dirigent, ruling 76 "legit"): a spin that starts off a wall hit is no 720 or 1080
    if (kmh < Sc.spinMinKmh) { this.endSpin(); this.relWas = null; return; }
    const rel = car.psi - Math.atan2(car.vx, car.vz);
    if (!Number.isFinite(rel)) return;
    const d = this.relWas === null ? 0 : wrapA(rel - this.relWas);
    this.relWas = rel;
    if (chain) {
      const dps = Math.abs(d) / dt * DEG;
      // 12-07 (Dirigent, Evrtek: 'times where i feel like a 360 didn't pay'): before its first full turn a stall or a turn back no longer
      // ends the spin (ruling 74's 360: over only when straight again, slow or at a wall); it marks it broken: a 360 at most, never a 720
      const loose = Sc.spinLoose > 0 && this.spinTurns === 0 && Math.abs(this.spinSum) >= Math.PI / 2; // (a quarter turn in: before that a break just starts the count again)
      if (dps < Sc.spinStallDps) { if ((this.spinStall += dt) > Sc.spinStallS) { if (loose) this.spinBroke = true; else this.endSpin(); } } else this.spinStall = 0;
      if (this.spinDir !== 0 && d * this.spinDir < 0) { if ((this.spinBack += Math.abs(d)) * DEG > Sc.spinBackDeg) { if (loose) this.spinBroke = true; else this.endSpin(); } } else if (d * this.spinDir > 0) this.spinBack = 0;
      if (this.spinDir === 0 && dps >= Sc.spinStallDps) { this.spinDir = Math.sign(d); this.spinWall = this.wallCool > 0; }
      if (loose || this.spinStall <= Sc.spinStallS) this.spinSum += d;
      if (loose) { if (Math.abs(wrapA(rel)) * DEG < Sc.spinCalmDeg) { if ((this.spinCalm += dt) > Sc.spinCalmS) this.endSpin(); } else this.spinCalm = 0; }
    } else {
      this.spinSum += d;
      if (Math.abs(wrapA(rel)) * DEG < Sc.spinCalmDeg) { if ((this.spinCalm += dt) > Sc.spinCalmS) { this.spinSum = 0; this.spinTurns = 0; } } else this.spinCalm = 0;
    }
    if (this.spinTurns >= Sc.spinTurnsMax || Math.abs(this.spinSum) < 2 * Math.PI * (this.spinTurns + 1)) return;
    if (this.spinTurns === 0 && this.along < this.spinAt + Sc.spinGapM) { this.spinTurns = Sc.spinTurnsMax; return; } // too soon after the last: this one pays nothing
    if (chain && (this.spinWall || this.spinBroke) && this.spinTurns >= 1) { this.spinTurns++; return; } // off a wall: its 360 pays as before, never a 720 or 1080
    const turn = ++this.spinTurns; this.spinAt = this.along;
    let points;
    if (chain) {
      if (turn === 1) { this.spinHalf = Sc.spinHalving ? Math.pow(0.5, this.stats.spinMoves) : 1; this.stats.spinMoves++; } // 12-08: spinHalving 0 = every 360 pays in full (Evrtek)
      const worth = [0, Sc.spinPoints, Sc.spin720, Sc.spin1080];
      points = tens((worth[turn] - worth[turn - 1]) * this.spinHalf);
      if (turn === 2) this.stats.spin720s++; if (turn === 3) this.stats.spin1080s++; // (a 1080 was a 720 on its way)
    } else points = tens(Sc.spinPoints * Math.pow(0.5, this.stats.spins) * (turn > 1 ? Sc.spinRow : 1));
    this.total += points; this.stats.spins++; this.stats.spinPts += points; this.stats.spinBest = Math.max(this.stats.spinBest, turn);
    this.events.push({ type: 'spin', turns: turn, points, kmh: Math.round(kmh) });
  }

  bank(why) {
    if (this.brushM > 0) this.endBrush(); // 12-06: a brush under way goes into the chain before it banks
    if (this.acc > 0) {
      const v = this.chainValue;
      this.total += v; this.stats.chains++; this.stats.bestChain = Math.max(this.stats.bestChain, v);
      this.events.push({ type: 'bank', value: v, mult: this.mult, why });
    }
    this.acc = 0; this.mult = 1; this.linkOpen = false; this.linkT = 0; this.zoneId = -1; this.lastZoneId = -1; this.linksNow = 0;
    this.steps.reset(); this.holdFrac = 0; this.row = 0; // a new chain counts its holds and switchbacks afresh
  }

  // a wall hit (or a reset): the unbanked chain is lost (a graze never calls this)
  wipe(why = 'wall') {
    const Sc = TUNING.scoring;
    if (why === 'wall') this.stats.walls++;
    const lost = Math.round(this.acc * this.mult * Sc.wallWipe);
    if (lost > 0) this.stats.wiped += lost; if (why === 'wall' && lost > this.stats.lostMost) this.stats.lostMost = lost;
    this.events.push({ type: 'wipe', lost, why });
    this.brushPts = 0; this.brushM = 0; this.brushOut = 0; this.endSpin(); // 12-06: a brush under way, and a spin, end with it
    if (why === 'wall') this.wallCool = TUNING.scoring.spinWallS || 0;
    if (Sc.wallWipe >= 1) { this.acc = 0; this.mult = 1; this.linkOpen = false; this.linkT = 0; this.zoneId = -1; this.lastZoneId = -1; this.steps.reset(); this.holdFrac = 0; this.row = 0; this.linksNow = 0; }
    else this.acc *= 1 - Sc.wallWipe;
  }

  // stars for a total on a course: 0-3, plus the top tier
  static rate(total, course) {
    let stars = 0; for (const t of course.stars) if (total >= t) stars++;
    const top = total >= course.degenerate;
    return { stars, top, name: top ? TUNING.scoring.topTierName : null };
  }
}
