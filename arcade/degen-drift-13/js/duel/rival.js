// DEGEN DRIFT: the duel rival's driving. The same hands a player has (steer, throttle, brake, handbrake), the same
// technique as the test driver (a handbrake flick to turn in, the slide aimed down the zone's line, the angle held on
// the throttle), plus what a rival needs: its own pace and angle (per course, duel.js DUELS), a line that goes round
// you rather than through you when you are in the way, and mistakes you can pounce on: running wide, lifting
// mid-corner, turning in late on grip. Mistakes come from a seeded draw at each zone, so a duel can be replayed.
// If it ends up stopped against a wall it resets onto the road, as a player would (R).
// 12-01 (ruling 63): a duel has no drift zones, so the rival there drives a racing line (cfg.racing) instead of the zones'
// outside lines: in wide at the turn-in, toward the inside at the apex, out wide again (raceLine below). The zones are still
// how it knows where the corners are (they are the road's bends, found from its curvature); nothing is drawn or scored by
// them in a duel. Without cfg.racing it drives the zone lines as before (the stars', walls' and scores' tools use it so).
// 12-02 (the staircase, data/foes.js STAIRS): two more dials, so a foe can be driven gently as well as hard, by its hands alone
// (never the physics, never a rubber band): cfg.keep, it keeps to its pace in a bend (over it, it lifts below the slide's
// throttle and brushes the brake, where before the slide's floor of throttle carried it past: pace 0.6 was only 7 s a lap slower
// than 0.99 on BLACKTIDE MARKET, measured), so a slow foe grips round and a fast one slides; and cfg.gas, the share of the
// throttle it uses out of the bends and down the straights. Neither is set for the four bot stand-ins or the tools that drive
// zone lines, so their numbers stand; tools/duels.mjs's people (average, skilled) use both, at a person's pace.
const DEG = Math.PI / 180;
const PASS_HALF = 5.9; // half the road's width it needs to go round you
const PASS_HYST = 1.0;  // 12-06 (3): m more road on the other side before a pass round a crawling car changes sides
const SLOW_AHEAD = 8;  // 12-06: m/s (29 km/h); a car ahead slower than this is stopped or crawling, and is gone round wherever there is road
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// the racing line, once per road: for every sample, where across the road the line runs (m from the centre line). Through each
// bend it starts on the bend's outside line (the zone's, edgeGap in from the lane's outside edge) at the turn-in, eases to the
// lane's middle at the apex (where the bend's curvature peaks) and back out to the outside line by the exit; the lane's middle
// between bends; smoothed round the loop (about 2 x 7 m) so an S runs from one bend into the next instead of jumping across.
// Aimed through its own look-ahead, the car cuts inside of what it aims at, so the middle at the apex is driven as the inside
// half (measured on the seven foes' roads: 0.14 to 0.35 of the lane's half-width inside, mid-bend). Measured against the zone
// line, the foe alone with no mistakes: 683 s for the seven roads against 695, 60 wall hits against 54, no resets, on the road.
export const RACE = { smooth: 7 };
const smooth = (x) => x * x * (3 - 2 * x);
const LINES = new WeakMap();
export function raceLine(tr) {
  let L = LINES.get(tr); if (L) return L;
  const n = tr.n, a = new Float32Array(n);
  for (const zn of tr.zones) {
    const steps = Math.ceil(zn.len / tr.step);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, i = Math.floor(tr.wrapS(zn.s0 + t * zn.len) / tr.step) % n;
      const p = t <= zn.apexT ? smooth(t / zn.apexT) : 1 - smooth((t - zn.apexT) / (1 - zn.apexT)); // 0 turn-in, 1 apex, 0 exit
      a[i] = (tr.zoneLine(zn, t, tr.half[i]) - tr.laneOff[i]) * (1 - p);
    }
  }
  const w = Math.max(1, Math.round(RACE.smooth / tr.step));
  const sm = (x) => { const o = new Float32Array(n); let s = 0; for (let k = -w; k <= w; k++) s += x[(k + n) % n]; for (let i = 0; i < n; i++) { o[i] = s / (2 * w + 1); s += x[(i + w + 1) % n] - x[(i - w + n) % n]; } return o; };
  L = sm(sm(a)); LINES.set(tr, L);
  return L;
}

export class Rival {
  constructor(track, cfg, seed = 1) {
    this.track = track; this.cfg = cfg; this.R = rng(seed); this.race = cfg.racing ? raceLine(track) : null;
    this.pace = cfg.pace ?? 1; this.angle = cfg.angle ?? 34; this.mistakes = cfg.mistakes ?? 0.2; this.vmax = (cfg.vmax ?? 400) / 3.6; // 12-01: vmax (km/h), as fast as it cares to go down a straight (a foe's car is quicker than anything in the shop: how hard it is driven is its dial, never the physics)
    this.gas = cfg.gas ?? 1; this.keep = cfg.keep ? 0.3 : 0; // 12-02: the staircase's dials (above); keep: the most brake it brushes on in a slide
    // 12-06 (3) (ruling 76, the band: js/duel/match.js): duel.js Leg moves this.band (a share of pace, + it pushes, - it eases) slowly
    // with the gap; its pace is its own plus the band, never past its car's clean ceiling (cfg.ceil) nor under cfg.floor, and easing
    // takes a touch off the gas too (never the brake). With no band, nothing here changes
    this.pace0 = this.pace; this.gas0 = this.gas; this.band = 0; this.ceil = Math.max(this.pace0, cfg.ceil ?? this.pace0 + 1); this.floor = Math.min(this.pace0, cfg.floor ?? 0);
    this.kSteer = 4; this.kRate = 3; this.bias = 0.35; this.flickTime = 0.22;
    this.flick = 0; this.lastZone = -1; this.mistake = null; this.mt = 0; this.stuck = 0; this.off = 0;
    this.p = [0, 0, 0]; this.log = [];
  }
  // (12-06: toLine, m to the leg's finish when a duel's Leg says so: a bend past the line is none of its business; before, it
  // lifted on the run to the line for the first bend of the next lap, on LAST EXIT's long last straight among others)
  zoneAhead(s, within) {
    const tr = this.track; let best = null, bd = Infinity;
    if (this.toLine != null) within = Math.min(within, Math.max(0, this.toLine));
    for (const zn of tr.zones) { const d = tr.ds(s, zn.s0); if (d > 0 && d < within && d < bd) { bd = d; best = zn; } }
    return best ? { zn: best, d: bd } : null;
  }
  cornerSpeed(zn) {
    const Rr = 1 / Math.max(zn.peak, 1e-3);
    // the pace after the floor (day 5): in the tightest hairpins the floor held every driver to the same 11 m/s
    return clamp(Math.sqrt(0.92 * 9.81 * Rr) * (Rr < 40 ? 0.88 : 1.02), 11, 44) * this.pace * (this.carPace || 1);
  }
  // car: the rival's car; dt: step; other: the player's car (to drive round, never at)
  drive(car, dt, other) {
    const tr = this.track, s = car.s, v = car.speed;
    if (this.band !== 0 || this.pace !== this.pace0) { this.pace = clamp(this.pace0 + this.band, this.floor, this.ceil); this.gas = this.gas0 * (1 + 2 * Math.min(0, this.band)); } // 12-06 (3): the band
    const inp = { steer: 0, throttle: 0, brake: 0, handbrake: 0, analog: true, ai: true }; // 11-25 ai: no thumbs, so no response curve (car.js)
    // 11-28 (ruling 44): it knows its car. The drift grip its parts add carries more speed round a bend (as the root of the
    // grip: tools/driftpad.mjs), so its corner pace rises with it; a stock car, 1
    const Tt = car.T.tires; this.carPace = Math.sqrt((Tt.drift ?? 1) + 0.5 * (Tt.driftFront || 0));
    // stopped against something: back onto the road, as a player would
    this.stuck = v < 2 && car.contact ? this.stuck + dt : v < 1 ? this.stuck + dt * 0.5 : 0;
    if (this.stuck > 2.5) { car.reset(s + 2, 0); this.stuck = 0; this.log.push('reset'); return inp; }
    // the line: the zone's racing line near a zone, the middle otherwise, shifted round the other car if it is in the way
    const look = clamp(7 + v * 0.42, 9, 30), sa = s + look, za = tr.zoneAt(sa);
    const ia = Math.floor(tr.wrapS(sa) / tr.step) % tr.n;
    let latT = this.race ? tr.laneOff[ia] + this.race[ia] : za ? tr.zoneLine(za, tr.zoneT(za, sa), tr.half[ia]) : tr.laneOff[ia];
    let want = 0;
    if (other) {
      const ahead = tr.ds(s, other.s), dl = other.lat - car.lat;
      // go round on the side with more road, but only where there is road to do it (not on a narrow touge, and not
      // mid-slide in a zone, where a wider line only finds the wall): otherwise follow and wait for a mistake. Day 5:
      // 12 m of road at least (CEDAR's 11 m had the two cars leaning on each other for whole straights)
      if (ahead > -2 && ahead < 16 && Math.abs(dl) < 2.6 && tr.half[ia] > PASS_HALF && !tr.zoneAt(s) && !za) {
        const room = Math.max(0, tr.half[ia] - 1.6);
        want = (other.lat > tr.laneOff[ia] ? -1 : 1) * Math.min(room, 2.4);
      }
      // 12-06 (ruling 74): a car stopped or crawling just ahead (spun, put back on the road, feeling its way) is gone round
      // wherever there is road beside it, zone or not: before, it waited behind it (tools/duels.mjs --gaps: HALO stood under
      // 25 km/h for up to 6.4 s behind a new player crawling at 0-26 km/h on CLOUDBREAK CROWN). The side with more road
      this.slowAhead = ahead > -2 && ahead < 25 && Math.abs(dl) < 3.2 && other.speed < SLOW_AHEAD;
      // 12-06 (3): the side, once picked, is kept until the other has PASS_HYST m more road. Before, a car crawling down the middle
      // flipped the choice at every wobble across it, and the foe swung back and forth behind it at its crawl (tools/duels.mjs --gaps:
      // HALO under 25 km/h for 4.1 s beside a new player on CLOUDBREAK CROWN, once ruling 76 paced it to that player)
      if (this.slowAhead) {
        const hw = tr.half[ia] - 1.4, room = (sd) => hw - sd * other.lat, more = room(1) > room(-1) ? 1 : -1;
        if (!this.passSide || (more !== this.passSide && room(more) > room(this.passSide) + PASS_HYST)) this.passSide = more;
        want = clamp(other.lat + this.passSide * 3.0, -hw, hw) - latT;
      }
    } else this.slowAhead = false;
    if (!this.slowAhead) this.passSide = 0;
    this.off += (want - this.off) * Math.min(1, dt * 2.5);
    latT = clamp(latT + this.off, -tr.half[ia] + 1.4, tr.half[ia] - 1.4);
    tr.point(sa, latT, this.p);
    const thDes = Math.atan2(this.p[0] - car.x, this.p[2] - car.z);
    const thV = v > 1 ? Math.atan2(car.vx, car.vz) : car.psi;
    const wv = this.thPrev === undefined ? 0 : wrap(thV - this.thPrev) / dt;
    this.wv = (this.wv ?? 0) + (wv - (this.wv ?? 0)) * Math.min(1, dt * 20); this.thPrev = thV;

    const here = tr.zoneAt(s), ahead = this.zoneAhead(s, 140);
    const zn = here || (ahead && ahead.d < 18 ? ahead.zn : null);
    // a new zone: maybe a mistake in it
    if (zn && this.lastZone !== zn.id) {
      this.lastZone = zn.id; this.mistake = null;
      if (this.R() < this.mistakes) { const k = this.R(); this.mistake = k < 0.4 ? 'wide' : k < 0.75 ? 'lift' : 'late'; this.mt = 0; this.log.push(this.mistake + '@' + zn.id); }
      if (this.mistake !== 'late' && Math.abs(car.beta) < 12 * DEG) this.flick = this.flickTime;
    }
    let vTarget = Math.min(this.vmax, car.T.car.topSpeedKmh / 3.6);
    if (ahead) { const vc = this.cornerSpeed(ahead.zn), dist = Math.max(0, ahead.d - 6); vTarget = Math.min(vTarget, Math.sqrt(vc * vc + 2 * 6.0 * dist)); }
    if (here) vTarget = Math.min(vTarget, this.cornerSpeed(here) * (this.mistake === 'late' ? 0.92 : 1)); // 11-18: was x1.15
    const drift = zn && v > 9 && this.mistake !== 'late';
    // don't drive into the back of you: ease off when closing and nowhere to go, a car's length and more back; mid-slide
    // only when about to touch, so its own drift does not fold up behind you (day 5)
    if (other) {
      const gap = tr.ds(s, other.s), near = drift ? 5 : 8;
      if (gap > 0 && gap < near && Math.abs(other.lat - car.lat) < 2.6 && v > other.speed - 0.5) vTarget = Math.min(vTarget, Math.max(this.slowAhead ? 3 : -9, other.speed - 0.5 - (near - gap) * 0.3)); // (12-06: going round a stopped car, at walking pace, not to a stop)
    }
    if (drift) {
      const side = zn.side, e = wrap(thDes - thV), ci = Math.floor(tr.wrapS(s + 8) / tr.step) % tr.n;
      const wDes = v * tr.curvSmooth[ci] + e * this.kSteer;
      let bias = this.bias, extra = 0;
      if (this.mistake === 'wide') { bias = -0.05; extra = 0.12; }
      inp.steer = clamp((wDes - this.wv) * this.kRate + side * bias, -1, 1);
      inp.throttle = clamp(0.62 + (vTarget - v) * 0.1 + extra + (this.angle - 34) * 0.01, 0.32, 1);
      // 12-02 keep: over its pace in the slide, off the throttle's floor (to 0.1 at 5 m/s over) and, 3 m/s over, the brake brushed
      if (this.keep && v > vTarget + 1) { inp.throttle = Math.min(inp.throttle, clamp(0.32 - (v - vTarget - 1) * 0.05, 0.1, 0.32)); if (v > vTarget + 3) inp.brake = clamp((v - vTarget - 3) * 0.08, 0, this.keep); }
      // 11-18: eyes for the outside wall, now that the line rides it: a slide running wide of the line lifts, half the
      // throttle per metre (not when running wide is the mistake it is making)
      // (12-01, on the racing line too: wide of the bend's outside line, the wall's side; the racing line's swing toward the
      // middle at the apex is not a slide running wide)
      if (here && this.mistake !== 'wide') { const w = -side * (car.lat - tr.zoneLine(here, tr.zoneT(here, s), tr.half[car.trackI])); if (w > 0) inp.throttle = Math.max(0.15, inp.throttle - w * 0.5); }
      if (this.mistake === 'lift') { this.mt += dt; if (this.mt > 0.5 && this.mt < 1.1) inp.throttle = 0.22; }
      if (this.flick > 0) { this.flick -= dt; inp.handbrake = 1; inp.throttle = 0.4; inp.steer = side * 0.65; }
    } else {
      const e = wrap(thDes - car.psi);
      inp.steer = clamp(e * 2.4 - car.r * 0.12, -1, 1);
      if (v > vTarget) { inp.brake = clamp((v - vTarget) * 0.5, 0.3, 1); inp.throttle = 0; }
      else inp.throttle = clamp((vTarget - v) * 0.3 + 0.2, 0, 1);
      // on the straights, a hand on the throttle like a good driver's: a big engine that steps the tail out gets eased
      // back before the slide grows (the test driver's version only lifts past 20 degrees)
      const b = Math.abs(car.beta) / DEG;
      if (b > 6) inp.throttle = Math.min(inp.throttle, clamp(1 - (b - 6) / 14, 0.15, 1));
      if (b > 20) inp.throttle = Math.min(inp.throttle, 0.35);
      inp.throttle *= this.gas; // 12-02: the share of the throttle it uses here (1: as before)
    }
    return inp;
  }
}
