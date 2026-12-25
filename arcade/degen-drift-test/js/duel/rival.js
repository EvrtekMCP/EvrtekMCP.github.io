
const DEG = Math.PI / 180;
const PASS_HALF = 5.9;
const PASS_HYST = 1.0;
const SLOW_AHEAD = 8;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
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
const p = t <= zn.apexT ? smooth(t / zn.apexT) : 1 - smooth((t - zn.apexT) / (1 - zn.apexT));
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
this.pace = cfg.pace ?? 1; this.angle = cfg.angle ?? 34; this.mistakes = cfg.mistakes ?? 0.2; this.vmax = (cfg.vmax ?? 400) / 3.6;
this.gas = cfg.gas ?? 1; this.keep = cfg.keep ? 0.3 : 0;
this.pace0 = this.pace; this.gas0 = this.gas; this.band = 0; this.ceil = Math.max(this.pace0, cfg.ceil ?? this.pace0 + 1); this.floor = Math.min(this.pace0, cfg.floor ?? 0);
this.kSteer = 4; this.kRate = 3; this.bias = 0.35; this.flickTime = 0.22;
this.flick = 0; this.lastZone = -1; this.mistake = null; this.mt = 0; this.stuck = 0; this.off = 0;
this.p = [0, 0, 0]; this.log = [];
}
zoneAhead(s, within) {
const tr = this.track; let best = null, bd = Infinity;
if (this.toLine != null) within = Math.min(within, Math.max(0, this.toLine));
for (const zn of tr.zones) { const d = tr.ds(s, zn.s0); if (d > 0 && d < within && d < bd) { bd = d; best = zn; } }
return best ? { zn: best, d: bd } : null;
}
cornerSpeed(zn) {
const Rr = 1 / Math.max(zn.peak, 1e-3);
return clamp(Math.sqrt(0.92 * 9.81 * Rr) * (Rr < 40 ? 0.88 : 1.02), 11, 44) * this.pace * (this.carPace || 1);
}
drive(car, dt, other) {
const tr = this.track, s = car.s, v = car.speed;
if (this.band !== 0 || this.pace !== this.pace0) { this.pace = clamp(this.pace0 + this.band, this.floor, this.ceil); this.gas = this.gas0 * (1 + 2 * Math.min(0, this.band)); }
const inp = { steer: 0, throttle: 0, brake: 0, handbrake: 0, analog: true, ai: true };
const Tt = car.T.tires; this.carPace = Math.sqrt((Tt.drift ?? 1) + 0.5 * (Tt.driftFront || 0));
this.stuck = v < 2 && car.contact ? this.stuck + dt : v < 1 ? this.stuck + dt * 0.5 : 0;
if (this.stuck > 2.5) { car.reset(s + 2, 0); this.stuck = 0; this.log.push('reset'); return inp; }
const look = clamp(7 + v * 0.42, 9, 30), sa = s + look, za = tr.zoneAt(sa);
const ia = Math.floor(tr.wrapS(sa) / tr.step) % tr.n;
let latT = this.race ? tr.laneOff[ia] + this.race[ia] : za ? tr.zoneLine(za, tr.zoneT(za, sa), tr.half[ia]) : tr.laneOff[ia];
let want = 0;
if (other) {
const ahead = tr.ds(s, other.s), dl = other.lat - car.lat;
if (ahead > -2 && ahead < 16 && Math.abs(dl) < 2.6 && tr.half[ia] > PASS_HALF && !tr.zoneAt(s) && !za) {
const room = Math.max(0, tr.half[ia] - 1.6);
want = (other.lat > tr.laneOff[ia] ? -1 : 1) * Math.min(room, 2.4);
}
this.slowAhead = ahead > -2 && ahead < 25 && Math.abs(dl) < 3.2 && other.speed < SLOW_AHEAD;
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
if (zn && this.lastZone !== zn.id) {
this.lastZone = zn.id; this.mistake = null;
if (this.R() < this.mistakes) { const k = this.R(); this.mistake = k < 0.4 ? 'wide' : k < 0.75 ? 'lift' : 'late'; this.mt = 0; this.log.push(this.mistake + '@' + zn.id); }
if (this.mistake !== 'late' && Math.abs(car.beta) < 12 * DEG) this.flick = this.flickTime;
}
let vTarget = Math.min(this.vmax, car.T.car.topSpeedKmh / 3.6);
if (ahead) { const vc = this.cornerSpeed(ahead.zn), dist = Math.max(0, ahead.d - 6); vTarget = Math.min(vTarget, Math.sqrt(vc * vc + 2 * 6.0 * dist)); }
if (here) vTarget = Math.min(vTarget, this.cornerSpeed(here) * (this.mistake === 'late' ? 0.92 : 1));
const drift = zn && v > 9 && this.mistake !== 'late';
if (other) {
const gap = tr.ds(s, other.s), near = drift ? 5 : 8;
if (gap > 0 && gap < near && Math.abs(other.lat - car.lat) < 2.6 && v > other.speed - 0.5) vTarget = Math.min(vTarget, Math.max(this.slowAhead ? 3 : -9, other.speed - 0.5 - (near - gap) * 0.3));
}
if (drift) {
const side = zn.side, e = wrap(thDes - thV), ci = Math.floor(tr.wrapS(s + 8) / tr.step) % tr.n;
const wDes = v * tr.curvSmooth[ci] + e * this.kSteer;
let bias = this.bias, extra = 0;
if (this.mistake === 'wide') { bias = -0.05; extra = 0.12; }
inp.steer = clamp((wDes - this.wv) * this.kRate + side * bias, -1, 1);
inp.throttle = clamp(0.62 + (vTarget - v) * 0.1 + extra + (this.angle - 34) * 0.01, 0.32, 1);
if (this.keep && v > vTarget + 1) { inp.throttle = Math.min(inp.throttle, clamp(0.32 - (v - vTarget - 1) * 0.05, 0.1, 0.32)); if (v > vTarget + 3) inp.brake = clamp((v - vTarget - 3) * 0.08, 0, this.keep); }
if (here && this.mistake !== 'wide') { const w = -side * (car.lat - tr.zoneLine(here, tr.zoneT(here, s), tr.half[car.trackI])); if (w > 0) inp.throttle = Math.max(0.15, inp.throttle - w * 0.5); }
if (this.mistake === 'lift') { this.mt += dt; if (this.mt > 0.5 && this.mt < 1.1) inp.throttle = 0.22; }
if (this.flick > 0) { this.flick -= dt; inp.handbrake = 1; inp.throttle = 0.4; inp.steer = side * 0.65; }
} else {
const e = wrap(thDes - car.psi);
inp.steer = clamp(e * 2.4 - car.r * 0.12, -1, 1);
if (v > vTarget) { inp.brake = clamp((v - vTarget) * 0.5, 0.3, 1); inp.throttle = 0; }
else inp.throttle = clamp((vTarget - v) * 0.3 + 0.2, 0, 1);
const b = Math.abs(car.beta) / DEG;
if (b > 6) inp.throttle = Math.min(inp.throttle, clamp(1 - (b - 6) / 14, 0.15, 1));
if (b > 20) inp.throttle = Math.min(inp.throttle, 0.35);
inp.throttle *= this.gas;
}
return inp;
}
}

