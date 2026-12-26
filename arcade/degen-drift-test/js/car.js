
import { TUNING } from './config.js?v=1.4.2-smooth1';
const DEG = Math.PI / 180, G = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function tire(alpha, peak, slide, fall) {
const x = Math.abs(alpha) / peak;
const g = x < 1 ? x * (2 - x) : 1 - (1 - slide) * sstep(0, 1, (Math.abs(alpha) - peak) / fall);
return alpha < 0 ? -g : g;
}
export class Car {
constructor(track, tune) {
this.track = track;
this.T = tune || TUNING;
this.events = [];
this.nosCharge = 1;
this.reset(0, 0);
}
setTune(T) { this.T = T; }
reset(s, lat = 0) {
const p = this.track.point(s, lat);
this.x = p[0]; this.z = p[2]; this.y = p[1];
this.psi = this.track.headingAt(s);
this.vx = 0; this.vz = 0; this.r = 0;
this.u = 0; this.w = 0; this.speed = 0; this.beta = 0;
this.steerIn = 0; this.delta = 0;
this.ax = 0; this.ay = 0;
this.gear = 1; this.rpm = this.T.car.idleRpm; this.wheelSpin = 0; this.ws = 0; this.reverse = false; this.cut = 0;
this.vRoad = 0; this.shiftT = 9; this.lastUp = true; this.overT = 0; this.slipping = true; this.launchT = 0; this.held = false;
this.intent = 0; this.liftT = 9; this.turnT = 0; this.bigT = 0; this.flickT = 9; this.flickSide = 0; this.calmT = 0; this.grip = 0;
this.flickPeak = 0; this.flickArm = null; this.sd = 0;
this.bigMem = 0; this.bigSide = 0; this.exitT = 0; this.exitGap = 0; this.exitOut = false; this.exitK = 0; this.quietT = 0; this.throwSide = 0; this.throwT = 0;
this.aid = 0; this.gm = 0;
this.asks = this.asks || { hand: 0, stab: 0, flick: 0, big: 0 }; this.askWhy = this.askWhy || '';
this.spin = 0; this.slipF = 0; this.slipR = 0; this.alphaF = 0; this.alphaR = 0;
this.loadF = 0.5; this.wheelRot = 0; this.boost = 0; this.nosOn = false;
this.hint = -1; this.contact = 0; this.scrape = 0; this.noContact = 1; this.touchFired = false;
this.grazeFired = false; this.wallPeak = 0;
this.kissFired = false; this.kisses = 0;
this.touch = { closing: 0, into: 0, angle: 0, part: 'side', side: 0, rel: 0, x: 0, z: 0, hit: false };
this.s = s; this.lat = lat; this.trackI = 0;
this.throttle = 0; this.brake = 0; this.handbrake = 0;
this.events.length = 0;
this.locate(); this.y0 = this.y; this.rot0 = 0; this.dt0 = 0;
}
ahead(t) {
this.back(); t = Math.min(t, 1 / 30); if (!(t > 1e-6) || !this.dt0) return; const O = (this.own ||= {}), k = Math.min(1, t / this.dt0);
O.x = this.x; O.y = this.y; O.z = this.z; O.psi = this.psi; O.rot = this.wheelRot;
O.sx = this.x += this.vx * t; O.sz = this.z += this.vz * t; O.sp = this.psi += this.r * t; this.y += (this.y - this.y0) * k; this.wheelRot += (this.wheelRot - this.rot0) * k; this.shown = true;
}
back() {
if (!this.shown) return; this.shown = false; const O = this.own; if (this.x !== O.sx || this.z !== O.sz || this.psi !== O.sp) return;
this.x = O.x; this.y = O.y; this.z = O.z; this.psi = O.psi; this.wheelRot = O.rot;
}
between(A, before = A.calmBefore ?? 40, after = A.calmAfter ?? 25, rampM = A.calmRamp ?? 20) {
const Z = this.track.zones; if (!Z || !Z.length) return 0;
const s = this.s, ramp = Math.max(1, rampM);
let near = 0;
for (const z of Z) { const c = Math.min(this.track.ds(z.s0, s) + before, this.track.ds(s, z.s1) + after); if (c > -ramp) near = Math.max(near, sstep(-ramp, 0, c)); }
return 1 - near;
}
straightaway(A) {
const W = this.track.straightaways; if (!W || !W.length) return 0;
const s = this.s, inM = Math.max(1, A.stIn ?? 20), ob = A.stOutBefore ?? 50, orM = Math.max(1, A.stOutRamp ?? 30);
let f = 0;
for (const w of W) { const d0 = this.track.ds(w.s0, s), d1 = this.track.ds(s, w.s1); if (d0 < 0 || d1 < 0 || d0 > w.len) continue; f = Math.max(f, Math.min(sstep(0, inM, d0), sstep(ob, ob + orM, d1))); }
return f;
}
locate() {
const q = this.track.closest(this.x, this.z, this.hint);
this.hint = q.i; this.trackI = q.i; this.s = q.s; this.lat = q.lat;
this.y = this.track.heightAt(q.i, q.f);
return q;
}
step(dt, inp) {
this.back(); this.y0 = this.y; this.rot0 = this.wheelRot; this.dt0 = dt;
const TT = this.T, C = TT.car, T = TT.tires, S = TT.steer, A = TT.assist;
const m = C.mass, L = C.wheelbase, b = L * C.frontWeight, a = L - b;
const I = m * a * b * C.yawInertiaScale;
const sp = Math.sin(this.psi), cp = Math.cos(this.psi);
let u = this.vx * sp + this.vz * cp;
let w = this.vx * cp - this.vz * sp;
let r = this.r;
const speed = Math.hypot(u, w), kmh = speed * 3.6;
const target = clamp(inp.steer || 0, -1, 1);
const SA = A.straightAid || 0;
const gmWant = SA > 0 ? Math.min(1, SA) * sstep(S.gripFromKmh, S.gripFullKmh, kmh) * (1 - (this.intent || 0)) : 0;
this.gm = (this.gm ?? gmWant) + (gmWant - (this.gm ?? gmWant)) * Math.min(1, dt / Math.max(dt, S.modeLag || 0.15));
if (inp.analog) this.steerIn += (target - this.steerIn) * Math.min(1, dt * 18);
else {
const toward = target !== 0 && (Math.sign(target) === Math.sign(this.steerIn) || this.steerIn === 0);
const rate = (toward ? S.rate * (1 - this.gm * (1 - (S.keyGripShare ?? 1))) : S.returnRate) * dt;
this.steerIn += clamp(target - this.steerIn, -rate, rate);
}
const range = (S.highSpeedDeg + (S.maxDeg - S.highSpeedDeg) / (1 + (kmh / S.highSpeedKmh) ** 2)) * DEG;
const cg = inp.ai ? 1 : 1 - this.gm * (1 - (S.centreGain ?? 1)), wheel = this.steerIn * (cg + (1 - cg) * this.steerIn * this.steerIn);
const beta = speed > 0.5 ? Math.atan2(w, Math.abs(u)) : 0;
this.beta = u >= 0 ? beta : 0;
const assistFade = sstep(A.lowSpeedKmh, A.lowSpeedKmh + 15, kmh) * (u > 0 ? 1 : 0);
const ST = (A.straightaway || 0) > 0 && !inp.ai ? Math.min(1, A.straightaway) * this.straightaway(A) : 0;
this.st = ST;
const assist = S.counterAssist * clamp(beta, -S.counterMaxDeg * DEG, S.counterMaxDeg * DEG) * assistFade;
const catchSteer = (this.catchK || 0) * (A.calmSteer || 0) * clamp(beta, -(A.calmSteerMaxDeg ?? 8) * DEG, (A.calmSteerMaxDeg ?? 8) * DEG) * assistFade;
const pull = (S.pullDeg || 0) * DEG * clamp(speed / 10, 0, 1);
const delta = clamp(wheel * range + assist + catchSteer + pull, -S.lockDeg * DEG, S.lockDeg * DEG);
this.delta = delta;
const held = !!inp.hold, pedal = clamp(inp.throttle || 0, 0, 1);
let throttle = held ? 0 : pedal, brake = held ? 1 : clamp(inp.brake || 0, 0, 1);
const hand = held ? 1 : clamp(inp.handbrake || 0, 0, 1);
let spinK = 0;
if ((A.spin || 0) > 0 && hand > 0.5 && speed > 4) { let rel = this.psi - Math.atan2(this.vx, this.vz); rel = Math.atan2(Math.sin(rel), Math.cos(rel)); spinK = Math.min(1, A.spin) * sstep(A.spinFromDeg * DEG, (A.spinFromDeg + 20) * DEG, Math.abs(rel)); }
this.spinK = spinK;
if (held) { this.reverse = false; if (this.gear < 1) this.gear = 1; }
if (this.reverse) { if (throttle > 0.05 || brake < 0.05) { if (u > -0.5) this.reverse = false; } }
if (!held && !this.reverse && brake > 0.3 && throttle < 0.05 && u < 0.6 && u > -0.5) this.reverse = true;
let powerMul = 1;
if (C.turbo) {
const want = throttle * clamp((this.rpm - 2800) / 2500, 0, 1);
this.boost += (want - this.boost) * Math.min(1, dt / Math.max(0.05, TT.turbo.spool) * (want > this.boost ? 1 : 3));
powerMul *= 0.8 + 0.2 * this.boost;
} else this.boost = throttle;
const baseMul = powerMul;
this.nosOn = !!(C.nos && inp.nos && this.nosCharge > 0 && throttle > 0.1 && !this.reverse);
if (this.nosOn) { powerMul += TT.nos.power; this.nosCharge = Math.max(0, this.nosCharge - dt / TT.nos.seconds); }
if (C.band) powerMul *= 1 - C.band * (1 - sstep(C.bandLo ?? 0.3, C.bandHi ?? 0.75, this.rpm / C.redline));
if (this.cut > 0) { this.cut -= dt; powerMul *= 0.3; }
let drive = 0;
const top = C.topSpeedKmh / 3.6 * (this.nosOn ? 1.06 : 1);
if (this.reverse) {
drive = -brake * C.maxDrive * C.reverseShare * (u < -8 ? 0 : 1);
brake = throttle; throttle = 0;
}
this.throttle = throttle; this.brake = brake; this.handbrake = hand;
const CB = (A.calm || 0) > 0 && !inp.ai ? Math.min(1, A.calm) * this.between(A) : 0;
const mix = (a, b) => (b == null ? a : a + (b - a) * CB);
const kickSteer = mix(A.kickSteer, A.calmKickSteer), flickSteer = mix(A.flickSteer, A.calmFlickSteer), flickGap = mix(A.flickGap, A.calmFlickGap), powerSteer = mix(A.powerSteer, A.calmPowerSteer);
const aidSteer = mix(A.aidSteer, A.calmAidSteer), aidSteerOff = mix(A.aidSteerOff, A.calmAidSteerOff), aidSlipDeg = mix(A.aidSlipDeg, A.calmAidSlipDeg), aidSlipOffDeg = mix(A.aidSlipOffDeg, A.calmAidSlipOffDeg);
const SD = (A.steady || 0) > 0 && !inp.ai ? Math.min(1, A.steady) * this.between(A, A.steadyBefore ?? 40, A.steadyAfter ?? 0, A.steadyRamp ?? 15) : 0;
const LG = A.launchGrip || 0, ab0 = Math.abs(this.beta);
const counter = SD > 0.5 && this.steerIn * this.beta > 0 && ab0 > (A.steadyCounterDeg ?? 2) * DEG;
const stI = counter ? 0 : Math.abs(this.steerIn);
let grip = 0, sa = 0, power = 0;
if (LG > 0 || SA > 0) {
const st = Math.abs(this.steerIn), cart = A.lowSpeedKmh;
if (throttle < 0.25) this.offT = (this.offT || 0) + dt; else if (this.offT) { this.lastOff = this.offT; this.offT = 0; }
this.liftT = throttle < 0.25 ? 0 : (this.liftT ?? 9) + dt;
this.turnT = st >= kickSteer ? (this.turnT ?? 0) + dt : 0;
const ask = (why) => { if ((this.intent || 0) < 0.999) { this.asks[why] = (this.asks[why] || 0) + 1; this.askWhy = why; } this.intent = 1; this.exitT = 0; this.exitOut = false; this.quietT = 0; if (why === 'flick') { this.throwSide = Math.sign(this.steerIn); this.throwT = 0; } const hold = Math.max(CB, why === 'flick' ? 0 : SD); if (hold > 0) this.calmT = Math.min(this.calmT || 0, A.intentKeep * (1 - hold)); };
if (hand > 0.05 && kmh > cart) ask('hand');
const quick = CB < 0.5 || (this.lastOff || 0) <= (A.calmKickLift ?? 9);
if (throttle > 0.75 && this.liftT < A.kickRise && this.turnT >= A.kickHold && kmh >= A.kickKmh && quick) ask('stab');
const fsBig = flickSteer + Math.max(0, (A.steadyFlickSteer ?? 0) - flickSteer) * SD;
if (st >= flickSteer) {
const side = Math.sign(this.steerIn);
if (this.flickSide && side !== this.flickSide && this.flickT < flickGap && kmh >= A.kickKmh && (SD <= 0 || (this.flickPeak || 0) >= fsBig - 1e-9)) this.flickArm = { side, t: 0 };
if (side !== this.flickSide) this.flickPeak = 0;
this.flickPeak = Math.max(this.flickPeak || 0, st);
this.flickSide = side; this.flickT = 0;
} else this.flickT = (this.flickT ?? 9) + dt;
const fa = this.flickArm;
if (fa) { if (Math.sign(this.steerIn) === fa.side && st >= fsBig - 1e-9) { this.flickArm = null; if (!(this.quietT > 0 && SD > 0.5)) ask('flick'); } else if (Math.sign(this.steerIn) !== fa.side || (fa.t += dt) > flickGap) this.flickArm = null; }
if (this.throwSide && ((Math.sign(this.steerIn) !== this.throwSide && st > 0.1) || (this.throwT = (this.throwT || 0) + dt) > (A.steadySwingKeep ?? 1.5))) this.throwSide = 0;
this.bigT = stI >= powerSteer ? (this.bigT ?? 0) + dt : 0;
power = this.bigT >= A.kickHold ? sstep(powerSteer, Math.max(0.95, powerSteer + 0.02), stI) * sstep(A.kickKmh, A.kickKmh + 20, kmh) : 0;
if (power > 0.5) { this.bigMem = A.steadyBigKeep ?? 0; this.bigSide = Math.sign(this.steerIn); } else this.bigMem = Math.max(0, (this.bigMem || 0) - dt);
const bigLate = SD > 0 && this.bigMem > 0 && Math.sign(this.beta) === -this.bigSide;
if ((power > 0.5 || bigLate) && ab0 > A.holdMinDeg * DEG && !(this.quietT > 0 && SD > 0.5 && Math.sign(this.steerIn) !== this.throwSide)) ask('big');
this.calmT = ab0 > A.intentDeg * DEG || hand > 0.05 ? 0 : (this.calmT ?? 0) + dt;
if (this.calmT > A.intentKeep || kmh < cart) this.intent = Math.max(0, (this.intent || 0) - dt / A.intentFade);
const exG = A.steadyExitGas ?? 0.5, stH = 1 - ST * (1 - (A.stExitHold ?? 1));
const exGas = throttle >= exG + ST * ((A.stExitGas ?? exG) - exG) || (ST > 0.5 && throttle <= (A.stExitLift ?? -1));
const exS = A.steadyExitSteer ?? 0.25, exitOn = SD * (A.steadyExit || 0) > 0.5 && (this.intent || 0) > 0 && hand < 0.05 && exGas
&& this.steerIn * this.beta > 0 && ab0 > (A.steadyExitDeg ?? 12) * DEG && Math.abs(this.steerIn) >= exS;
if (exitOn) { this.exitT = (this.exitT || 0) + dt; this.exitGap = 0; }
else { this.exitGap = (this.exitGap || 0) + dt; if (this.exitGap > (A.steadyExitGap ?? 0.3) || (this.steerIn * this.beta < 0 && Math.abs(this.steerIn) >= exS)) this.exitT = 0; }
if (this.exitT >= (A.steadyExitHold ?? 0.35) * stH) this.exitOut = true;
if (this.exitOut) {
this.quietT = A.steadyExitQuiet ?? 0;
if (ab0 < (A.steadyExitDeg ?? 12) * DEG) this.intent = Math.max(0, (this.intent || 0) - dt / A.intentFade);
if (!(this.intent > 0)) { this.exitOut = false; this.exitT = 0; }
} else this.quietT = Math.max(0, (this.quietT || 0) - dt);
this.exitK = Math.max(0, Math.min(1, (this.exitK || 0) + (this.exitOut ? dt : -dt) / Math.max(dt, A.steadyExitFade ?? 0.3)));
grip = LG * (1 - sstep(A.gripFullKmh, Math.max(A.gripOffKmh, A.gripFullKmh + 1), kmh)) * (1 - (this.intent || 0)) * (1 - power);
if (SA > 0) sa = Math.min(1, SA) * (1 - (this.intent || 0)) * (1 - power)
* (1 - sstep(aidSteer, Math.max(aidSteerOff, aidSteer + 0.01), stI))
* (1 - sstep(aidSlipDeg * DEG, Math.max(aidSlipOffDeg, aidSlipDeg + 0.1) * DEG, ab0));
}
const sdCatch = SD > 0 ? SD * (A.steadyCatch ?? 1) * (1 - sstep(A.steadyCatchSteer ?? 0.5, Math.max(A.steadyCatchSteerOff ?? 0.8, (A.steadyCatchSteer ?? 0.5) + 0.01), stI)) : 0;
const catchK = Math.max(CB, sdCatch) * (1 - (this.intent || 0));
this.grip = grip; this.aid = sa; this.cb = CB; this.catchK = catchK; this.sd = SD;
const shift = C.transferScale * m * this.ax * C.cgHeight / L;
const Fzf = Math.max(m * G * 0.12, m * G * b / L - shift + (C.downF || 0) * u * u);
const Fzr = Math.max(m * G * 0.12, m * G * a / L + shift + (C.downR || 0) * u * u);
this.loadF = Fzf / (Fzf + Fzr);
const vmin = 2.0;
const dOn = (T.drift || T.driftFront) ? sstep(A.holdMinDeg * DEG, (A.holdMinDeg + 7) * DEG, Math.abs(this.beta)) * (u > 4 ? 1 : 0) * clamp(this.intent || 0, 0, 1) * (1 - CB) : 0;
const dgR = 1 + ((T.drift ?? 1) - 1) * dOn, dgF = 1 + ((T.drift ?? 1) - 1 + (T.driftFront || 0)) * dOn;
const cd = Math.cos(delta), sd = Math.sin(delta);
const fvx = u, fvy = w + a * r;
const flon = fvx * cd + fvy * sd, flat = -fvx * sd + fvy * cd;
const alphaF = Math.atan2(flat, Math.max(Math.abs(flon), vmin));
const surf = this.surfGrip ?? 1;
const capF = T.muFront * Fzf * surf * dgF * (1 - spinK * (1 - (A.spinFront ?? 1)));
let fLat = -capF * tire(alphaF, T.peakFrontDeg * DEG, T.slideFront, T.falloffDeg * DEG);
const fLon = -Math.sign(flon) * Math.min(brake * C.brakeForce * C.brakeFront, capF * (C.brakeCapF ?? 1)) * clamp(Math.abs(flon) * 2, 0, 1);
const fRoom = Math.sqrt(Math.max(0, capF * capF - fLon * fLon));
fLat = clamp(fLat, -fRoom, fRoom);
const Fxf = fLon * cd - fLat * sd, Fyf = fLon * sd + fLat * cd;
const rvx = u, rvy = w - b * r;
const alphaR = Math.atan2(rvy, Math.max(Math.abs(rvx), vmin));
const capR = T.muRear * Fzr * surf * dgR;
let Frx, Fry, spin = 0;
if (hand > 0.05) {
const v = Math.hypot(rvx, rvy) + 0.6, grip = capR * C.handbrakeGrip;
const latFree = -capR * tire(alphaR, T.peakRearDeg * DEG, T.slideRear, T.falloffDeg * DEG);
const hb = Math.min(1, hand * 1.2);
Frx = (-rvx / v * grip) * hb; Fry = (-rvy / v * grip) * hb + latFree * (1 - hb);
this.ws = 0;
} else if (this.reverse || rvx < -0.5) {
const brakeR = brake * C.brakeForce * (1 - C.brakeFront) * clamp(Math.abs(rvx) * 2, 0, 1);
const latDemand = -capR * tire(alphaR, T.peakRearDeg * DEG, T.slideRear, T.falloffDeg * DEG);
Frx = clamp(drive - Math.sign(rvx) * brakeR, -capR, capR);
const room = Math.sqrt(Math.max(0, capR * capR - Frx * Frx));
Fry = clamp(latDemand, -room, room);
this.ws = rvx;
} else {
const brakeR = Math.min(brake * C.brakeForce * (1 - C.brakeFront), capR * (C.brakeCapR ?? 0.92));
const pw = C.powerKW * 1000 * powerMul, lim = u > top ? 0 : 1 - sstep(top * 0.94, top, u) * 0.85;
const maxD = C.maxDrive * Math.min(powerMul, 1.6);
const demandAt = (ws) => throttle * Math.min(maxD, pw / Math.max(ws, 1)) * lim - brakeR;
const vden = Math.max(Math.abs(rvx), 3), kP = T.peakSlipRatio, aP = Math.tan(T.peakRearDeg * DEG);
const fall = T.falloffDeg / T.peakRearDeg;
let fy = 0;
const force = (ws) => {
const nx = (ws - rvx) / vden / kP, ny = rvy / vden / aP, n = Math.hypot(nx, ny);
if (n < 1e-6) { fy = 0; return 0; }
const g = n < 1 ? n * (2 - n) : 1 - (1 - T.slideRear) * sstep(0, 1, (n - 1) / fall);
fy = -capR * g * ny / n;
return capR * g * nx / n;
};
const M = C.wheelInertia, ws0 = clamp(this.ws, 0, rvx + 80);
let lo = 0, hi = Math.max(rvx, 0) + 80;
for (let it = 0; it < 22; it++) {
const mid = (lo + hi) / 2;
if (mid - ws0 - dt / M * (demandAt(mid) - force(mid)) > 0) hi = mid; else lo = mid;
}
this.ws = (lo + hi) / 2;
const aidTc = Math.max(sa, catchK * (A.calmTc ?? 1));
const tc = aidTc > 0 ? Math.max(grip, aidTc * sstep(0, A.aidBiteDeg * DEG, Math.abs(alphaR))) : grip;
if (tc > 0) { const wsMax = rvx + vden * kP * A.tcSlip; if (this.ws > wsMax) this.ws -= (this.ws - wsMax) * tc; }
Frx = force(this.ws); Fry = fy;
const extraW = C.powerStockKW ? (C.powerKW * powerMul - C.powerStockKW * baseMul) * 1000 : 0;
if (dOn > 0 && extraW > 0 && throttle > 0) Frx += Math.min((A.driftDriveCap ?? 0.35) * capR, (A.driftDrive || 0) * throttle * dOn * extraW / Math.max(rvx, 4)) * lim;
spin = clamp((this.ws - rvx) / Math.max(rvx, 4) / kP - 1, 0, 3) / 3;
}
this.spin = spin;
const drag = C.drag * u * Math.abs(u) + C.rolling * u;
const Fx = Fxf + Frx - drag;
const Fy = Fyf + Fry;
let tq = a * Fyf - b * Fry - A.yawDamping * r * clamp(speed / 6, 0, 1) * (1 - spinK);
if (spinK > 0 && this.steerIn * r > 0 && Math.abs(this.steerIn) > 0.3) tq += spinK * I * (A.spinPull ?? 0) * (Math.sign(r) * (A.spinRate ?? 0) * DEG - r) * (Math.abs(r) < (A.spinRate ?? 0) * DEG ? 1 : 0);
const ab = Math.abs(beta);
const over = ab - A.guardDeg * DEG;
if (over > 0 && hand < 0.05 && u > 0) tq += A.spinGuard * I * 40 * over * Math.sign(beta);
const bdotS = (beta - (this.prevBeta ?? beta)) / dt; this.prevBeta = beta;
if (catchK > 0 && u > 4 && hand < 0.05) tq += catchK * I * ((A.calmCatchK || 0) * beta + (A.calmCatchD || 0) * bdotS) * sstep(A.lowSpeedKmh / 3.6, A.lowSpeedKmh / 3.6 + 5, speed);
if (A.driftHold > 0 && u > 4 && hand < 0.05) {
const on = sstep(A.holdMinDeg * DEG, (A.holdMinDeg + 7) * DEG, ab) * sstep(A.lowSpeedKmh / 3.6, A.lowSpeedKmh / 3.6 + 5, speed);
if (on > 0) {
const sg = Math.sign(beta), into = -sg * this.steerIn;
const tgt = clamp(A.holdBaseDeg + A.holdThrottleDeg * throttle + A.holdSteerDeg * into, 0, A.guardDeg) * DEG * (1 - Math.max(grip, sa, catchK, this.exitK || 0));
const bdot = (ab - (this.prevAb ?? ab)) / dt;
tq += -sg * on * A.driftHold * I * (A.holdK * (tgt - ab) - A.holdD * bdot);
}
}
this.prevAb = ab;
const fx = sp, fz = cp, lx = cp, lz = -sp;
const gr = this.track.grade[this.trackI] || 0, ttx = this.track.tx[this.trackI], ttz = this.track.tz[this.trackI];
this.vx += ((Fx * fx + Fy * lx) / m - G * gr * ttx * 0.9) * dt;
this.vz += ((Fx * fz + Fy * lz) / m - G * gr * ttz * 0.9) * dt;
r += tq / I * dt;
u = this.vx * sp + this.vz * cp; w = this.vx * cp - this.vz * sp;
const low = 1 - sstep(0, A.lowSpeedKmh / 3.6, Math.hypot(u, w));
if (low > 0) {
const k = Math.min(1, low * dt * 12);
r += (u * Math.tan(delta) / L - r) * k;
w -= w * k;
if (Math.abs(u) < 0.08 && throttle < 0.02 && drive === 0) { u *= 0.9; if (Math.abs(u) < 0.02) u = 0; }
this.vx = u * sp + w * cp; this.vz = u * cp - w * sp;
}
this.r = r;
this.psi += r * dt;
this.x += this.vx * dt; this.z += this.vz * dt;
this.ax += ((Fx / m) - this.ax) * Math.min(1, dt * 10);
this.ay += ((Fy / m) - this.ay) * Math.min(1, dt * 8);
this.u = u; this.w = w; this.speed = Math.hypot(this.vx, this.vz);
this.alphaF = alphaF; this.alphaR = alphaR;
this.walls(dt);
const sideSlideR = Math.abs(rvy) > 1.2 ? clamp((Math.abs(alphaR) - T.peakRearDeg * DEG) / (25 * DEG), 0, 1) : 0;
this.slipR = Math.max(sideSlideR * clamp(speed / 6, 0, 1), clamp(spin, 0, 1), hand > 0.05 ? clamp(speed / 10, 0, 1) : 0);
this.slipF = Math.abs(alphaF) > T.peakFrontDeg * DEG * 1.6 ? clamp(speed / 12, 0, 1) * 0.6 : 0;
const targetWs = hand > 0.05 ? 0 : Math.abs(this.ws);
this.wheelSpin += (targetWs - this.wheelSpin) * Math.min(1, dt * (hand > 0.05 ? 20 : 10));
this.wheelRot += (this.reverse ? -1 : 1) * Math.max(this.wheelSpin, Math.abs(u) * 0.5) / C.wheelRadius * dt;
if (held) this.throttle = pedal;
this.held = held;
this.gearbox(dt, held ? pedal : throttle);
}
gearbox(dt, throttle) {
const C = this.T.car, B = this.T.gearbox, k = 60 / (2 * Math.PI) * C.finalDrive / C.wheelRadius;
const toRpm = (g) => this.wheelSpin * C.gears[g - 1] * k;
this.vRoad += (this.speed - this.vRoad) * Math.min(1, dt / B.smooth);
const road = (g) => this.vRoad * C.gears[g - 1] * k;
this.shiftT += dt;
if (this.reverse) { this.gear = -1; this.rpm += (Math.max(C.idleRpm, toRpm(1)) - this.rpm) * Math.min(1, dt * 8); return; }
if (this.gear < 1) this.gear = 1;
const g = this.gear, bog = C.redline * B.bogShare, sliding = Math.abs(this.beta) > B.slideDeg * DEG;
this.overT = toRpm(g) >= C.redline * B.overRev ? this.overT + dt : 0;
const way = (up) => this.lastUp === up || this.shiftT >= B.reverseGap;
const overRev = this.overT > 0.25 && this.speed > this.vRoad - 0.25 && g < C.gears.length && road(g + 1) >= bog * 1.15;
let to = g;
if (this.handbrake < 0.05 && this.shiftT >= B.minGap) {
if (g < C.gears.length && way(true) && ((!sliding && road(g) >= C.shiftUpRpm) || overRev)) to = g + 1;
else if (g > 1 && way(false)) {
const gas = throttle > B.onThrottle || sliding, land = gas ? bog * 1.1 : C.shiftDownRpm;
if (road(g) < (gas ? bog : C.shiftDownRpm)) { to = 1; for (let h = g - 1; h > 1; h--) if (road(h) >= land) { to = h; break; } }
}
}
if (to !== g) {
const up = to > g; this.gear = to; this.shiftT = 0; this.lastUp = up; this.overT = 0;
if (up) { this.cut = B.shiftCut; this.events.push({ type: 'shift', gear: to, up: true, cut: B.shiftCut }); }
else this.events.push({ type: 'shift', gear: to, up: false });
}
const wheel = toRpm(this.gear), K = 140;
if (this.speed * C.gears[Math.max(0, this.gear - 1)] * k < C.idleRpm) this.slipping = true;
if (!this.slipping || this.held) this.launchT = 0; else if (throttle > 0.05 || this.launchT > 0) this.launchT += dt;
let target = wheel;
if (this.slipping) {
const dip = (C.launchDip || 0) * Math.min(1, this.launchT / (C.launchBite || 0.6));
const slipTo = C.idleRpm + throttle * ((C.launchRpm || C.redline * 0.5) * (1 - dip) - C.idleRpm + (C.launchLean || 0) * wheel), x = (wheel - slipTo) / K;
target = slipTo + K * (x > 30 ? x : Math.log1p(Math.exp(x)));
if (x > 3) this.slipping = false;
}
target = Math.max(target, C.idleRpm);
const knee = C.shiftUpRpm, room = (C.redline - knee) / 2;
if (target > knee) target = knee + room * (1 - Math.exp(-(target - knee) / room));
this.rpm += (target - this.rpm) * Math.min(1, dt * 14);
}
walls(dt) {
const W = this.T.wall, C = this.T.car, tr = this.track;
const q = this.locate(), qi = q.i, qf = q.f, qlat = q.lat;
const lim = tr.halfAt(qi, qf) + 0.55;
const rel = this.psi - tr.psi[qi];
const ext = Math.abs(C.halfLength * Math.sin(rel)) + Math.abs(C.halfWidth * Math.cos(rel));
const lx = tr.tz[qi], lz = -tr.tx[qi];
const sp = Math.sin(this.psi), cp = Math.cos(this.psi);
const judging = W.grazes > 0;
const sr = Math.sin(rel), acr = Math.abs(Math.cos(rel)); this.rearGap = Infinity;
for (const side of [1, -1]) if (side * sr < 0) this.rearGap = Math.min(this.rearGap, lim - (side * qlat - side * C.halfLength * sr + C.halfWidth * acr));
let touched = false;
for (const side of [1, -1]) {
const over = side * qlat + ext - lim;
if (over <= 0) continue;
touched = true;
const dx = lx * side, dz = lz * side, wallRel = Math.atan2(dx * cp - dz * sp, dx * sp + dz * cp);
const c = this.contactAt(side, rel, wallRel);
if (judging) this.judge(c);
this.x -= lx * side * over; this.z -= lz * side * over;
const vn = (this.vx * lx + this.vz * lz) * side;
if (vn > 0) {
const tx = -lz, tz = lx;
let vt = this.vx * tx + this.vz * tz;
vt *= Math.pow(W.scrub, clamp(vn / 4, 0.15, 1.5));
const vnOut = -vn * W.restitution;
this.vx = tx * vt + lx * side * vnOut; this.vz = tz * vt + lz * side * vnOut;
this.r *= 1 - clamp(vn / 10, 0, 0.6);
this.r += -side * Math.sign(Math.sin(rel)) * clamp(vn, 0, 8) * 0.06 * (Math.abs(Math.sin(rel)) > 0.1 ? 1 : 0);
if (vn > 1.0) this.events.push({ type: 'impact', speed: vn, rel: wallRel, side, graze: judging && !this.touchFired, x: c.x, z: c.z });
if (!judging && vn > W.wipeSpeed && !this.touchFired) { this.events.push({ type: 'wall', speed: vn, side, rel: wallRel }); this.touchFired = true; }
}
}
if (touched) {
this.noContact = 0; this.scrape += dt;
if (!judging && this.scrape > W.scrapeTime && !this.touchFired) { this.events.push({ type: 'wall', speed: 0.5, side: 0, rel: 0 }); this.touchFired = true; }
this.contact = 1;
} else {
this.noContact += dt; this.contact = 0;
if (this.noContact > 0.35) { this.scrape = 0; this.touchFired = false; this.grazeFired = false; this.kissFired = false; this.wallPeak = 0; }
}
this.locate();
}
contactAt(side, rel, wallRel) {
const C = this.T.car, tr = this.track, t = this.touch;
const sr = Math.sin(rel), cr = Math.cos(rel), sp = Math.sin(this.psi), cp = Math.cos(this.psi);
const fx = side * sr >= 0 ? C.halfLength : -C.halfLength, ly = side * cr >= 0 ? C.halfWidth : -C.halfWidth;
const ox = fx * sp + ly * cp, oz = fx * cp - ly * sp;
const vx = this.vx + this.r * (fx * cp - ly * sp), vz = this.vz - this.r * (fx * sp + ly * cp);
const k = tr.closest(this.x + ox, this.z + oz, this.hint).i;
const nx = tr.tz[k] * side, nz = -tr.tx[k] * side;
t.closing = Math.max(0, vx * nx + vz * nz);
t.into = Math.max(0, this.vx * nx + this.vz * nz);
t.angle = Math.atan2(Math.abs(sr), Math.abs(cr)) / DEG;
const W = this.T.wall, flankDeg = fx < 0 && W.kisses > 0 ? Math.max(W.noseDeg, W.kissDeg) : W.noseDeg;
t.part = t.angle <= flankDeg ? 'side' : fx > 0 ? 'front' : 'rear';
if (W.kisses > 0) {
const mvx = this.vx - this.r * ly * sp, mvz = this.vz - this.r * ly * cp;
const km = tr.closest(this.x + ly * cp, this.z - ly * sp, this.hint).i;
t.flank = Math.max(0, (mvx * tr.tz[km] - mvz * tr.tx[km]) * side);
} else t.flank = t.closing;
t.side = side; t.rel = wallRel; t.x = this.x + ox; t.z = this.z + oz; t.hit = false; t.kiss = false;
return t;
}
judge(c) {
const W = this.T.wall, flank = W.kisses > 0 && c.part === 'side';
const speed = flank ? c.flank : c.closing;
c.hit = flank ? speed > W.kissSpeed : speed > W.grazeSpeed || c.part === 'front';
const tail = (W.rearKiss || 0) > 0 && c.part === 'rear' && Math.abs(this.beta) >= (W.kissSlideDeg ?? 12) * DEG;
c.kiss = (flank || tail) && !c.hit;
this.wallPeak = Math.max(this.wallPeak, speed);
if (this.touchFired) return;
const e = { type: c.hit ? 'wall' : 'graze', speed, side: c.side, rel: c.rel, part: c.part, angle: c.angle, x: c.x, z: c.z };
if (c.hit) { e.grazed = this.grazeFired || this.kissFired; this.events.push(e); this.touchFired = true; }
else if (c.kiss) { if (!this.kissFired) { e.type = 'kiss'; this.events.push(e); this.kissFired = true; this.kisses = (this.kisses || 0) + 1; } }
else if (!this.grazeFired) { this.events.push(e); this.grazeFired = true; }
}
wheelPos(k, out) {
const C = this.T.car, L = C.wheelbase, b = L * C.frontWeight, a = L - b;
const fwd = k < 2 ? a : -b, side = (k % 2 === 0 ? 1 : -1) * 0.8;
const sp = Math.sin(this.psi), cp = Math.cos(this.psi);
out[0] = this.x + sp * fwd + cp * side; out[2] = this.z + cp * fwd - sp * side; out[1] = this.y;
return out;
}
}

