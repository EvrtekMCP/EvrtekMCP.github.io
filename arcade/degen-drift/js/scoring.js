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
// Pure JS; every number lives in TUNING.scoring.
import { TUNING } from './config.js?v=1.2.8';

const DEG = 180 / Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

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

// 11-30 (ruling 52): what a camera pays at a speed. ref: the camera's own speed (a clean fast lap in the course's level build:
// courses/*.js cams), full: its points there. Nothing under camFloor of it, then the way to it to the power camCurve (the
// last 10 km/h matter most), up to camTop times; in tens
export function camPoints(kmh, ref, full) {
  const Sc = TUNING.scoring, f = clamp((kmh / ref - Sc.camFloor) / (1 - Sc.camFloor), 0, 9);
  return Math.round(full * Math.min(Sc.camTop, Math.pow(f, Sc.camCurve)) / 10) * 10;
}
// a camera's own speed and its points there: the course's cams (km/h, one each, in the order the run meets them) and its share
export const camRef = (track, id) => (track.course.cams && track.course.cams[id]) || 120;
export const camFull = (track) => TUNING.scoring.camShare * (track.course.degenerate || 0) / Math.max(1, (track.cameras || []).length);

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
    this.kissSeen = null; this.kissT = 9; // 11-25: the car's kiss count last seen; s since a kiss was paid
    // 11-30: the road covered since the run began (m, less what was backed over), the furthest of it, where the last paid
    // switchback was, the most slide since it, how many in a row; the cameras taken
    this.sWas = null; this.along = 0; this.far = 0; this.back = 0; this.swingAt = -1e9; this.swingPeak = 0; this.row = 0; this.camSeen = new Set();
    this.stats = { chains: 0, bestChain: 0, links: 0, holds: 0, switches: 0, maxMult: 1, walls: 0, wiped: 0, zoneTime: 0, sweetTime: 0, driftTime: 0, maxAngle: 0, kisses: 0, kissPaid: 0, swings: 0, swingPts: 0, cams: 0, camPts: 0, camBest: 0,
      // 12-01, for the achievements (nothing here scores): the most links in one chain, the longest drift (m, unbroken), the most switchbacks
      // in a row on a straight, the biggest chain a wall took, cameras taken sideways
      chainLinks: 0, longDrift: 0, bestRow: 0, lostMost: 0, camSlides: 0 };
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
      const W = TUNING.wall, paid = this.acc > 0 && this.kissT >= W.kissGap ? W.kissPoints : 0;
      if (paid > 0) { this.acc += paid; this.kissT = 0; this.stats.kissPaid += paid; }
      this.events.push({ type: 'kiss', points: paid, mult: this.mult });
    }

    // 11-30: the road covered, and the cameras' lines
    const road = this.straights && (Sc.cams > 0 || Sc.swings > 0);
    if (road) this.cover(car, kmh, sliding);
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
      if (st.swap && this.lastZoneId >= 0) { this.stats.switches++; this.raise('switch', Sc.switchStep); } // (11-30: a chain no zone has fed yet, one begun on a straight, takes no step for it)
    }
    if (road && Sc.swings > 0) {
      if (st.swap) { if (!zn) this.swing(kmh, live); this.swingPeak = 0; }
      if (sliding) this.swingPeak = Math.max(this.swingPeak, angle); // the way it is being held now
    }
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
    if (Sc.cams > 0 && ds > 0) for (const c of tr.cameras || []) {
      const d = tr.ds(was, c.s); // to the line from where the car was
      if (d <= 0 || d > ds || this.camSeen.has(c.id)) continue;
      this.camSeen.add(c.id);
      if (c.launch && this.back < -6) continue; // backed up off the grid for a longer run at it: not taken
      const ref = camRef(tr, c.id), base = camPoints(kmh, ref, camFull(tr)), slide = sliding && base > 0, points = slide ? Math.round(base * (1 + Sc.camSlide) / 10) * 10 : base;
      this.total += points; this.stats.cams++; if (slide) this.stats.camSlides++; this.stats.camPts += points; this.stats.camBest = Math.max(this.stats.camBest, kmh);
      this.events.push({ type: 'camera', id: c.id, kmh, points, slide, ref });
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

  bank(why) {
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
