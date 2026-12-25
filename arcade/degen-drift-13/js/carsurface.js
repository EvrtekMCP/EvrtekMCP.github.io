
const APRON = 0.95, SHOULDER = 0.88;
export class Surface {
constructor(track) {
this.track = track;
this.kerb = new Float32Array(track.n);
for (const zn of track.zones) {
const a = zn.s0 + zn.len * Math.max(0.1, zn.apexT - 0.35), b = zn.s0 + zn.len * Math.min(0.95, zn.apexT + 0.3);
for (let s = a; s < b; s += track.step) this.kerb[Math.floor(track.wrapS(s) / track.step) % track.n] = zn.side;
}
this.grip = 1;
}
under(car) {
const tr = this.track, i = car.trackI, half = tr.half[i], k = this.kerb[i];
const lo = tr.laneOff ? tr.laneOff[i] : 0, lh = tr.laneHalf ? Math.min(half, tr.laneHalf[i]) : half, apron = half - lh > 0.3;
let out = 'asphalt', grip = 1;
for (const side of [1, -1]) {
const lat = car.lat + side * 0.8, ax = Math.abs(lat - lo);
if (ax > lh) { if (apron) { out = 'kerb'; grip = Math.min(grip, APRON); } else { out = 'gravel'; grip = Math.min(grip, SHOULDER); } }
else if (out === 'asphalt' && k && k * (lat - lo) > 0 && ax > lh - 1.05) out = 'kerb';
}
this.grip = grip;
return out;
}
space(car) { const k = this.track.kind[car.trackI]; return k === 2 ? 'tunnel' : k === 3 ? 'bridge' : 'open'; }
acoustics(car, out = {}) {
const tr = this.track, i = car.trackI, lim = tr.half[i] + 0.55;
out.wl = Math.max(0.3, lim - car.lat); out.wr = Math.max(0.3, lim + car.lat); out.kind = tr.kind[i];
return out;
}
paint(car) {
const tr = this.track, i = car.trackI, lo = tr.laneOff ? tr.laneOff[i] : 0, lh = tr.laneHalf ? tr.laneHalf[i] : tr.half[i];
const rel = car.psi - tr.psi[i], sr = Math.sin(rel), cr = Math.cos(rel), C = car.T && car.T.car, a = C && C.wheelbase ? C.wheelbase * (C.frontWeight || 0.5) : 1.3;
const s = tr.wrapS(car.s - a * cr), dash = ((s / 10) % 1 + 1) % 1 < 0.42, start = s < 2.4;
let on = 0;
for (const side of [1, -1]) {
const x = car.lat - a * sr + side * 0.8 * cr - lo, ax = Math.abs(x);
if (Math.abs(ax - (lh - 0.42)) < 0.1 || (dash && ax < 0.09) || (start && ax < lh - 0.4)) on += 0.5;
}
return on;
}
}

