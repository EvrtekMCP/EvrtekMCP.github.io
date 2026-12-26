
import { Car } from './car.js?v=1.4.2-smooth1';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const DT = 1 / 120;
const FLAT = { closest: () => ({ i: 0, f: 0, s: 0, lat: 0 }), heightAt: () => 0, halfAt: () => 1e6, point: (s, l, o = [0, 0, 0]) => { o[0] = 0; o[1] = 0; o[2] = 0; return o; }, headingAt: () => 0, psi: [0], tx: [0], tz: [1], grade: [0], zones: [] };
export const SCALE = { top: [150, 290], acc: [15.5, 6.5], pull: [1.5, 16.5], brk: [52, 30], hnd: [0, 1] };
export const ACC_MIX = 0.5;
export const BARS = [
{ id: 'top', name: 'TOP SPEED' }, { id: 'acc', name: 'ACCELERATION' }, { id: 'hnd', name: 'HANDLING' }, { id: 'brk', name: 'BRAKING' },
];
function netForce(T, u, extra = 0) {
const C = T.car, k = 60 / (2 * Math.PI) * C.finalDrive / C.wheelRadius, top = C.topSpeedKmh / 3.6, G = C.gears;
let g = 1; while (g < G.length && u * G[g - 1] * k >= C.shiftUpRpm) g++;
const rpm = u * G[g - 1] * k;
let mul = 1 + extra;
if (C.turbo) mul *= 0.8 + 0.2 * clamp((rpm - 2800) / 2500, 0, 1);
if (C.band) mul *= 1 - C.band * (1 - sstep(C.bandLo ?? 0.3, C.bandHi ?? 0.75, rpm / C.redline));
const lim = u > top ? 0 : 1 - sstep(top * 0.94, top, u) * 0.85;
const drive = Math.min(C.maxDrive * Math.min(mul, 1.6), C.powerKW * 1000 * mul / Math.max(u, 1)) * lim;
return drive - (C.drag * u * u + C.rolling * u);
}
export function pull(T, kmh = 150) {
const nos = T.car.nos ? Math.min(1, (T.nos.seconds || 0) / 10) * T.nos.power : 0;
return Math.max(0, netForce(T, kmh / 3.6, nos)) / T.car.mass;
}
export function topSpeed(T) {
const top = T.car.topSpeedKmh / 3.6, net = (u) => netForce(T, u);
let lo = 5, hi = top;
for (let u = 5; u <= top; u += 0.5) { if (net(u) <= 0) { hi = u; break; } lo = u; }
for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (net(m) > 0) lo = m; else hi = m; }
return (lo + hi) / 2 * 3.6;
}
export function zeroTo160(T, max = 40) {
const c = new Car(FLAT, T); c.reset(0);
let t = 0, thr = 1;
const kP = T.tires.peakSlipRatio;
while (t < max) {
const sl = (c.ws - c.u) / Math.max(c.u, 3) / kP;
thr = clamp(thr + (sl > 1 ? -0.08 : 0.04), 0.05, 1);
c.step(DT, { throttle: thr, nos: c.speed * 3.6 >= 80 && thr >= 0.999 });
t += DT;
if (c.speed * 3.6 >= 160) return t;
}
return max;
}
export function hundredTo0(T) {
const c = new Car(FLAT, T); c.reset(0); c.vz = 100 / 3.6; c.speed = c.vz; c.vRoad = c.vz; c.gear = 3;
let t = 0, d = 0;
while (c.speed > 0.3 && t < 20) { c.step(DT, { brake: 1 }); t += DT; d += c.speed * DT; }
return d;
}
export const HANDLING = {
w: { grip: 0.42, lock: 0.2, weight: 0.23, balance: 0.15 },
grip: [0.95, 1.38], lock: [72, 100], weight: [1750, 900], balance: [0.5, 1.3],
};
export function gripLimit(T, kmh = 70) {
const C = T.car, Ti = T.tires, u = kmh / 3.6, g = 9.81, L = C.wheelbase, b = L * C.frontWeight, a = L - b;
const Fzr = C.mass * g * a / L, drag = C.drag * u * u + C.rolling * u, room = Math.sqrt(Math.max(0, 1 - (drag / (Ti.muRear * Fzr)) ** 2));
const kf = 1 + (C.downF || 0) * u * u / (C.mass * g * b / L), kr = 1 + (C.downR || 0) * u * u / Fzr;
return Math.min(Ti.muFront * kf, Ti.muRear * room * kr);
}
export function cornering(T) {
const C = T.car, Ti = T.tires, S = T.steer, A = T.assist, H = HANDLING;
const latG = gripLimit(T);
const dEff = (T.tires.drift ?? 1) + 0.5 * (T.tires.driftFront || 0), gripD = latG * Math.sqrt(dEff);
const lock = S.lockDeg + 0.5 * S.counterMaxDeg;
const weight = C.mass * C.yawInertiaScale * (1 + 1.2 * (C.cgHeight * C.transferScale - 0.5));
const balance = A.driftHold + (A.holdThrottleDeg - 24) / 40 + (0.5 - C.handbrakeGrip) * 1.5 + (Ti.slideRear - 0.8) * 6 + (0.12 - Ti.peakSlipRatio) * 4;
const n = (v, [a, b]) => (v - a) / (b - a);
const idx = H.w.grip * n(gripD, H.grip) + H.w.lock * n(lock, H.lock) + H.w.weight * n(weight, H.weight) + H.w.balance * n(balance, H.balance);
return { idx, latG, gripD, lock, weight, balance };
}
const cache = new Map();
const keyOf = (T) => JSON.stringify([T.car, T.tires, T.gearbox, T.nos, T.turbo, T.steer.lockDeg, T.steer.counterMaxDeg, T.assist.driftHold, T.assist.holdThrottleDeg, T.assist.driftDrive]);
export function figures(T) {
const key = keyOf(T); let f = cache.get(key);
if (f) return f;
const h = cornering(T);
f = { top: topSpeed(T), acc: zeroTo160(T), pull: pull(T), brk: hundredTo0(T), hnd: h.idx, latG: h.latG };
if (cache.size > 96) cache.delete(cache.keys().next().value);
cache.set(key, f);
return f;
}
export const fill = (id, v) => { const [a, b] = SCALE[id]; return clamp(100 * (v - a) / (b - a), 0, 100); };
export function bars(T) {
const f = figures(T);
return { top: fill('top', f.top), acc: ACC_MIX * fill('acc', f.acc) + (1 - ACC_MIX) * fill('pull', f.pull), hnd: fill('hnd', f.hnd), brk: fill('brk', f.brk), f };
}
export const overall = (b) => (b.top + b.acc + b.hnd + b.brk) / 4;

