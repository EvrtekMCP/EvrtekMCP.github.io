
import { TUNING } from './config.js?v=1.5.2-t1';
const DEG = 180 / Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const tens = (v) => Math.round(v / 10) * 10;
export class Steps {
constructor() { this.reset(); }
reset() { this.holdM = 0; this.outT = 0; this.dir = 0; this.dirM = 0; this.held = 0; this.hold = false; this.swap = false; }
tick(dt, car, sliding, sweet) {
const Sc = TUNING.scoring, ds = (car.speed || 0) * dt;
this.hold = false; this.swap = false;
if (sweet) { this.outT = 0; this.holdM += ds; if (this.holdM >= Sc.holdM) { this.holdM -= Sc.holdM; this.hold = true; } }
else if (this.holdM > 0 && (this.outT += dt) > Sc.holdGrace) { this.holdM = 0; this.outT = 0; }
if (sliding) {
const d = car.beta > 0 ? 1 : -1;
if (d !== this.dir) { this.dir = d; this.dirM = 0; }
this.dirM += ds;
if (this.dirM >= Sc.switchHoldM && this.held !== d) { this.swap = this.held !== 0; this.held = d; }
}
}
}
export const speedFactor = (kmh) => clamp(kmh / TUNING.scoring.speedRefKmh, 0, TUNING.scoring.speedFactorMax);
export function angleFactor(angle) { const Sc = TUNING.scoring; return 1 - Sc.angleWeight + 2 * Sc.angleWeight * clamp((angle - Sc.minAngleDeg) / (Sc.angleIdealDeg - Sc.minAngleDeg), 0, 1); }
export const camPoints = (kmh) => Math.max(0, Math.round(kmh)) * TUNING.scoring.camPerKmh;
export const camRef = (track, id) => (track.course.cams && track.course.cams[id]) || 120;
export const camLap = (course) => (TUNING.scoring.cams > 0 ? (course.cams || []).reduce((a, k) => a + camPoints(k), 0) : 0);
export class DriftScore {
constructor(track) { this.track = track; this.events = []; this.steps = new Steps(); this.straights = true; this.zones = true; this.onward = true; this.reset(); }
reset() {
this.total = 0;
this.acc = 0;
this.mult = 1;
this.drifting = false; this.dropT = 0; this.driftT = 0;
this.zoneId = -1;
this.lastZoneId = -1;
this.linkOpen = false; this.linkT = 0;
this.inZone = false; this.sweet = false; this.zoneNear = null; this.offLine = 0;
this.rate = 0; this.angle = 0; this.speedF = 0;
this.steps.reset(); this.holdFrac = 0;
this.events.length = 0;
this.kissSeen = null; this.kissT = 9; this.kissAt = -1e9;
this.brushPts = 0; this.brushM = 0; this.brushOut = 0; this.brushAt = -1e9;
this.spinSum = 0; this.spinCalm = 0; this.spinTurns = 0; this.relWas = null; this.spinAt = -1e9;
this.spinDir = 0; this.spinStall = 0; this.spinWall = false; this.wallCool = 0; this.spinBack = 0; this.spinHalf = 1;
this.sWas = null; this.along = 0; this.far = 0; this.back = 0; this.swingAt = -1e9; this.swingPeak = 0; this.row = 0; this.camSeen = new Set();
this.stats = { chains: 0, bestChain: 0, links: 0, holds: 0, switches: 0, maxMult: 1, walls: 0, wiped: 0, zoneTime: 0, sweetTime: 0, driftTime: 0, maxAngle: 0, kisses: 0, kissPaid: 0, swings: 0, swingPts: 0, cams: 0, camPts: 0, camBest: 0,
chainLinks: 0, longDrift: 0, bestRow: 0, lostMost: 0, camSlides: 0,
switchPts: 0, brushes: 0, brushPts: 0, bestBrush: 0, spins: 0, spinPts: 0,
spinMoves: 0, spinBest: 0, spin720s: 0, spin1080s: 0, selfies: 0, selfiePts: 0 };
this.linksNow = 0; this.driftM = 0;
this.placeS = null; this.place = 0; this.peak = 0; this.fresh = true; this.closed = new Set();
}
get chainValue() { return Math.round(this.acc * this.mult); }
raise(type, by) {
const was = this.mult;
this.mult = Math.min(TUNING.scoring.multCap, this.mult + by);
this.stats.maxMult = Math.max(this.stats.maxMult, this.mult);
this.events.push({ type, mult: this.mult, add: this.mult - was });
}
update(dt, car) {
const Sc = TUNING.scoring, tr = this.track;
const angle = Math.abs(car.beta) * DEG, kmh = car.speed * 3.6;
this.angle = angle; this.follow(car);
const sliding = angle >= Sc.minAngleDeg && kmh >= Sc.minSpeedKmh && car.u > 0;
if (sliding) { this.dropT = 0; this.drifting = true; this.driftT += dt; this.driftM += car.speed * dt; if (this.driftM > this.stats.longDrift) this.stats.longDrift = this.driftM; this.stats.driftTime += dt; this.stats.maxAngle = Math.max(this.stats.maxAngle, angle); }
else if (this.drifting) { this.dropT += dt; if (this.dropT > Sc.dropGrace) { this.drifting = false; this.driftT = 0; this.driftM = 0; this.bank('ended'); } }
const kn = car.kisses || 0;
this.kissT += dt;
if (this.kissSeen === null || kn < this.kissSeen) this.kissSeen = kn;
else if (kn > this.kissSeen) {
this.kissSeen = kn; this.stats.kisses++;
const W = TUNING.wall, room = this.along >= this.kissAt + (W.kissGapM || 0);
const paid = !(W.kissPay > 0) ? (this.acc > 0 && this.kissT >= W.kissGap ? W.kissPoints : 0)
: this.zones && this.fresh && (this.acc > 0 || this.drifting) && kmh >= Sc.minSpeedKmh && this.kissT >= W.kissGap && room ? tens(W.kissPoints * speedFactor(kmh)) : 0;
if (paid > 0) { this.acc += paid; this.kissT = 0; this.kissAt = this.along; this.stats.kissPaid += paid; }
this.events.push({ type: 'kiss', points: paid, mult: this.mult });
}
const road = this.straights && (Sc.cams > 0 || Sc.swings > 0);
if (road || this.zones) this.cover(car, kmh, sliding);
const zn = this.zones ? tr.zoneAt(car.s) : null, shut = !this.fresh;
let inZone = false, sweet = false, off = 0;
if (zn) {
const t = tr.zoneT(zn, car.s), half = tr.halfAt(car.trackI, 0);
off = car.lat - tr.zoneLine(zn, t, half);
inZone = !shut && Math.abs(off) <= zn.zoneHalf; sweet = !shut && Math.abs(off) <= zn.sweetHalf;
}
this.zoneNear = zn; this.inZone = inZone; this.sweet = sweet; this.offLine = off;
this.rate = 0; this.speedF = 0;
const touching = TUNING.wall.grazes > 0 && car.contact > 0;
const fast = kmh >= Sc.minSpeedKmh;
if (inZone && this.drifting) {
this.row = 0;
if (this.zoneId !== zn.id) {
if (this.acc > 0 && this.lastZoneId !== zn.id && (this.linkOpen || this.lastZoneId >= 0)) {
this.stats.links++; this.stats.chainLinks = Math.max(this.stats.chainLinks, ++this.linksNow); this.raise('link', Sc.multStep);
} else if (this.acc === 0) this.events.push({ type: 'start' });
this.zoneId = zn.id; this.lastZoneId = zn.id; this.linkOpen = false; this.linkT = 0;
}
const sf = fast ? speedFactor(kmh) : 0;
this.speedF = sf;
this.rate = Sc.zonePointsPerM * sf * angleFactor(angle) * (sweet ? Sc.sweetMult : 1) * (touching ? TUNING.wall.grazePay : 1) * car.speed;
this.acc += this.rate * dt;
this.stats.zoneTime += dt; if (sweet) this.stats.sweetTime += dt;
} else if (this.zoneId >= 0) {
this.zoneId = -1;
if (this.acc > 0 && this.drifting) { this.linkOpen = true; this.linkT = Sc.linkWindow; this.events.push({ type: 'window' }); }
}
const st = this.steps;
st.tick(dt, car, sliding, inZone && this.drifting && sweet && !touching && fast);
const live = this.acc > 0;
if (live) {
if (st.hold) { this.stats.holds++; this.raise('hold', Sc.holdStep); }
if (st.swap && this.lastZoneId >= 0 && this.fresh) {
this.stats.switches++; this.raise('switch', Sc.switchStep);
if (zn && Sc.switchPoints > 0) { const p = tens(Sc.switchPoints * speedFactor(kmh)); this.acc += p; this.stats.switchPts += p; this.events[this.events.length - 1].points = p; }
}
}
if (road && Sc.swings > 0) {
if (st.swap) { if (!zn) this.swing(kmh, live); this.swingPeak = 0; }
if (sliding) this.swingPeak = Math.max(this.swingPeak, angle);
}
if (this.zones && TUNING.wall.brush > 0) this.brushStep(dt, car, kmh, sliding && fast && !touching);
if (this.zones && Sc.spins > 0) this.spinStep(dt, car, kmh);
this.holdFrac = this.acc > 0 ? clamp(st.holdM / Sc.holdM, 0, 1) : 0;
if (this.linkOpen) {
this.linkT -= dt;
if (this.linkT <= 0) { this.linkT = 0; this.linkOpen = false; this.bank('window'); }
}
}
follow(car) {
const tr = this.track, was = this.placeS; this.placeS = car.s;
if (!this.onward || !(TUNING.scoring.onward > 0)) { this.fresh = true; return; }
if (was === null) return;
const before = this.peak; this.place += tr.ds(was, car.s);
if (this.place > before) { this.peak = this.place; for (const z of tr.zones || []) { const d = tr.ds(car.s, z.s1); if (d <= 0 && d > before - this.peak && this.place >= z.len) this.closed.add(z.id); } }
this.fresh = this.place >= this.peak - (this.fresh ? 1 : 0);
}
cover(car, kmh, sliding) {
const Sc = TUNING.scoring, tr = this.track, was = this.sWas;
this.sWas = car.s;
if (was === null) return;
const ds = tr.ds(was, car.s);
if (Math.abs(ds) > 12) return;
this.along += ds; this.far = Math.max(this.far, this.along); this.back = Math.min(this.back, this.along);
if (this.straights && Sc.cams > 0 && ds > 0) for (const c of tr.cameras || []) {
const d = tr.ds(was, c.s);
if (d <= 0 || d > ds || this.camSeen.has(c.id)) continue;
this.camSeen.add(c.id);
if (c.launch && this.back < -6) continue;
const ref = camRef(tr, c.id), base = camPoints(kmh), slide = sliding && base > 0, extra = slide ? tens(base * Sc.camSlide) : 0, points = base + extra;
this.total += points; this.stats.cams++; if (slide) this.stats.camSlides++; this.stats.camPts += points; this.stats.camBest = Math.max(this.stats.camBest, kmh);
this.events.push({ type: 'camera', id: c.id, kmh, points, base, extra, slide, ref });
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
swing(kmh, live) {
const Sc = TUNING.scoring;
if (kmh < Sc.swingKmh || !this.fresh || this.along < this.far - 1 || this.along < this.swingAt + Sc.swingGapM) return;
this.swingAt = this.along; this.row++; this.stats.bestRow = Math.max(this.stats.bestRow, this.row);
const pts = Sc.swingPoints * Math.min(this.row, Sc.swingRowMax) * speedFactor(kmh) * angleFactor(this.swingPeak);
this.acc += pts; this.linkOpen = true; this.linkT = Sc.linkWindow;
this.stats.swings++; this.stats.swingPts += pts;
if (this.lastZoneId < 0 || !live) this.events.push({ type: 'switch', mult: this.mult, add: 0, start: !live });
Object.assign(this.events[this.events.length - 1], { style: Math.round(pts), row: this.row });
}
brushStep(dt, car, kmh, ok) {
const W = TUNING.wall, g = car.rearGap ?? Infinity, fresh = this.fresh && this.along >= this.far - 1;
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
endSpin() { this.spinSum = 0; this.spinTurns = 0; this.spinDir = 0; this.spinBack = 0; this.spinWall = false; this.spinBroke = false; this.spinCalm = 0; }
spinStep(dt, car, kmh) {
const Sc = TUNING.scoring, chain = Sc.spinChain > 0;
if (this.wallCool > 0) this.wallCool -= dt;
if (kmh < Sc.spinMinKmh) { this.endSpin(); this.relWas = null; return; }
const rel = car.psi - Math.atan2(car.vx, car.vz);
if (!Number.isFinite(rel)) return;
const d = this.relWas === null ? 0 : wrapA(rel - this.relWas);
this.relWas = rel;
if (chain) {
const dps = Math.abs(d) / dt * DEG;
const loose = Sc.spinLoose > 0 && this.spinTurns === 0 && Math.abs(this.spinSum) >= Math.PI / 2;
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
if (this.spinTurns === 0 && this.along < this.spinAt + Sc.spinGapM) { this.spinTurns = Sc.spinTurnsMax; return; }
if (chain && (this.spinWall || this.spinBroke) && this.spinTurns >= 1) { this.spinTurns++; return; }
if (this.place < this.peak - 15) { this.spinTurns = Sc.spinTurnsMax; return; }
const turn = ++this.spinTurns; this.spinAt = this.along;
let points;
if (chain) {
if (turn === 1) { this.spinHalf = Sc.spinHalving ? Math.pow(0.5, this.stats.spinMoves) : 1; this.stats.spinMoves++; }
const worth = [0, Sc.spinPoints, Sc.spin720, Sc.spin1080];
points = tens((worth[turn] - worth[turn - 1]) * this.spinHalf);
if (turn === 2) this.stats.spin720s++; if (turn === 3) this.stats.spin1080s++;
} else points = tens(Sc.spinPoints * Math.pow(0.5, this.stats.spins) * (turn > 1 ? Sc.spinRow : 1));
this.total += points; this.stats.spins++; this.stats.spinPts += points; this.stats.spinBest = Math.max(this.stats.spinBest, turn);
this.events.push({ type: 'spin', turns: turn, points, kmh: Math.round(kmh) });
}
bank(why) {
if (this.brushM > 0) this.endBrush();
if (this.acc > 0) {
const v = this.chainValue;
this.total += v; this.stats.chains++; this.stats.bestChain = Math.max(this.stats.bestChain, v);
this.events.push({ type: 'bank', value: v, mult: this.mult, why });
}
this.acc = 0; this.mult = 1; this.linkOpen = false; this.linkT = 0; this.zoneId = -1; this.lastZoneId = -1; this.linksNow = 0;
this.steps.reset(); this.holdFrac = 0; this.row = 0;
}
wipe(why = 'wall') {
const Sc = TUNING.scoring;
if (why === 'wall') this.stats.walls++;
const lost = Math.round(this.acc * this.mult * Sc.wallWipe);
if (lost > 0) this.stats.wiped += lost; if (why === 'wall' && lost > this.stats.lostMost) this.stats.lostMost = lost;
this.events.push({ type: 'wipe', lost, why });
this.brushPts = 0; this.brushM = 0; this.brushOut = 0; this.endSpin();
if (why === 'wall') this.wallCool = TUNING.scoring.spinWallS || 0;
if (Sc.wallWipe >= 1) { this.acc = 0; this.mult = 1; this.linkOpen = false; this.linkT = 0; this.zoneId = -1; this.lastZoneId = -1; this.steps.reset(); this.holdFrac = 0; this.row = 0; this.linksNow = 0; }
else this.acc *= 1 - Sc.wallWipe;
}
static rate(total, course) {
let stars = 0; for (const t of course.stars) if (total >= t) stars++;
const top = total >= course.degenerate;
return { stars, top, name: top ? TUNING.scoring.topTierName : null };
}
}

