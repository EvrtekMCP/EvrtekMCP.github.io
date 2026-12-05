// DEGEN DRIFT: the four bars (Evrtek 11-28: "an area on screen that shows attributes like: Top Speed, Acceleration,
// Handling, Braking ... the bars would all be the same length and the amount of fill in the bar tells you that car's
// quality"; MCP projects/driftline-garage.md section 3). Every number comes from the physics, never typed by hand:
//   TOP SPEED     the speed where the car's own drive force meets its drag (js/car.js's force balance at full throttle in
//                 the gear its box holds there, the limiter, the power band and the boost), solved, not raced: the same
//                 number a 70 s flat-out run settles on (tools/stats.mjs checks it within 1%)
//   ACCELERATION  0-160 km/h, raced in js/car.js itself on a flat endless road: the launch clutch, the traction control,
//                 the gearbox and its shift cuts, the turbo's spool; the driver holds the rear tyres at their peak slip
//                 (feathers the gas, as a good driver does: flat out a big engine only spins its tyres) and opens the
//                 nitrous from 80 km/h, so every horse the car has counts
//   BRAKING       100-0 km/h, braked in js/car.js itself: the brake force, its balance and the tyres' grip, the weight
//   HANDLING      a cornering index from the tune: the tyres' grip (calibrated against the physics' own skidpad, the most
//                 lateral g it holds at 70 km/h: tools/stats.mjs), the steering lock (lock and the counter-steer's reach),
//                 the weight it throws about (mass, yaw inertia, centre of gravity, weight transfer) and the balance of
//                 the slide (the drift hold, the diff's lock, the handbrake, the tyres' slide grip)
//                 11-28 (ruling 44): the grip term is the grip sideways, the skidpad's times the root of the drift grip the
//                 parts add (car.js): HANDLING shows the speed a drift carries; ACCELERATION, the power, shows its regain
// Each bar is a share of ONE fixed scale for the whole game (SCALE): a stock starter sits about a third full, a fully built
// top car nearly fills it. Pure JS, no DOM: the game, the economy sim and the tests share it.
import { Car } from './car.js?v=1.2.8';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const DT = 1 / 120;
// an endless flat straight that always reports the car on its centre line (as tools/sim.mjs --tests)
const FLAT = { closest: () => ({ i: 0, f: 0, s: 0, lat: 0 }), heightAt: () => 0, halfAt: () => 1e6, point: (s, l, o = [0, 0, 0]) => { o[0] = 0; o[1] = 0; o[2] = 0; return o; }, headingAt: () => 0, psi: [0], tx: [0], tz: [1], grade: [0], zones: [] };

// the scale: [empty, full] for each figure (km/h; s for 0-160; m/s^2 for the pull at 150; m for 100-0; the handling
// index). ACCELERATION is 0-160 and the pull at 150, half each
export const SCALE = { top: [150, 290], acc: [15.5, 6.5], pull: [1.5, 16.5], brk: [52, 30], hnd: [0, 1] };
export const ACC_MIX = 0.5;
export const BARS = [
  { id: 'top', name: 'TOP SPEED' }, { id: 'acc', name: 'ACCELERATION' }, { id: 'hnd', name: 'HANDLING' }, { id: 'brk', name: 'BRAKING' },
];

// ---- the drive force at full throttle against the drag at u m/s, in the gear the box holds there (js/car.js's own
// numbers: the boost at these revs, the power band, the limiter; extra: a share of power added, as the nitrous does)
function netForce(T, u, extra = 0) {
  const C = T.car, k = 60 / (2 * Math.PI) * C.finalDrive / C.wheelRadius, top = C.topSpeedKmh / 3.6, G = C.gears;
  let g = 1; while (g < G.length && u * G[g - 1] * k >= C.shiftUpRpm) g++;
  const rpm = u * G[g - 1] * k;
  let mul = 1 + extra;
  if (C.turbo) mul *= 0.8 + 0.2 * clamp((rpm - 2800) / 2500, 0, 1);           // the boost at full throttle and these revs
  if (C.band) mul *= 1 - C.band * (1 - sstep(C.bandLo ?? 0.3, C.bandHi ?? 0.75, rpm / C.redline));
  const lim = u > top ? 0 : 1 - sstep(top * 0.94, top, u) * 0.85;
  const drive = Math.min(C.maxDrive * Math.min(mul, 1.6), C.powerKW * 1000 * mul / Math.max(u, 1)) * lim;
  return drive - (C.drag * u * u + C.rolling * u);
}
// ---- the engine's pull at 150 km/h (m/s^2): what it puts down once the tyres are past their launch, the force balance
// over the mass, with the nitrous's worth spread over 10 s flat out (a 2.5 s bottle: a quarter of its 45% extra power).
// Up to 150-185 km/h the big cars are held by their rear tyres in a straight line (0-160 cannot see their power), and
// in a drift the tyres are sliding anyway: power is what holds the speed and the angle there
export function pull(T, kmh = 150) {
  const nos = T.car.nos ? Math.min(1, (T.nos.seconds || 0) / 10) * T.nos.power : 0;
  return Math.max(0, netForce(T, kmh / 3.6, nos)) / T.car.mass;
}
// ---- top speed: the drive force at full throttle against the drag, in the gear the box holds at that speed
export function topSpeed(T) {
  const top = T.car.topSpeedKmh / 3.6, net = (u) => netForce(T, u);
  // from a crawl up: the first speed where the drive no longer beats the drag
  let lo = 5, hi = top;
  for (let u = 5; u <= top; u += 0.5) { if (net(u) <= 0) { hi = u; break; } lo = u; }
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (net(m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2 * 3.6;
}

// ---- 0-160: raced in the physics, the gas feathered at the rear tyres' peak slip, the nitrous from 80 km/h
export function zeroTo160(T, max = 40) {
  const c = new Car(FLAT, T); c.reset(0);
  let t = 0, thr = 1;
  const kP = T.tires.peakSlipRatio;
  while (t < max) {
    const sl = (c.ws - c.u) / Math.max(c.u, 3) / kP;
    thr = clamp(thr + (sl > 1 ? -0.08 : 0.04), 0.05, 1);
    // the bottle opens from 80 km/h once the tyres can take more (full gas held): not wasted as wheelspin
    c.step(DT, { throttle: thr, nos: c.speed * 3.6 >= 80 && thr >= 0.999 });
    t += DT;
    if (c.speed * 3.6 >= 160) return t;
  }
  return max;
}
// ---- 100-0: braked in the physics, the pedal flat
export function hundredTo0(T) {
  const c = new Car(FLAT, T); c.reset(0); c.vz = 100 / 3.6; c.speed = c.vz; c.vRoad = c.vz; c.gear = 3;
  let t = 0, d = 0;
  while (c.speed > 0.3 && t < 20) { c.step(DT, { brake: 1 }); t += DT; d += c.speed * DT; }
  return d;
}
// ---- handling: the cornering index (0-1 on its own scale)
// grip: the steady-state cornering limit of js/car.js's two axles at 70 km/h, solved: each axle's side force against its
// tyres' peak (the rear's share of its grip less what holding the speed takes), so the lateral g the car holds in a
// steady circle (tools/stats.mjs drives that circle in the physics and checks this within 0.05 g); lock: the steering
// lock with half the counter-steer's reach; weight: the mass the tyres must turn (yaw inertia and the weight thrown by the
// centre of gravity); balance: how the slide is held (the drift hold, the diff's lock on the gas, the handbrake's bite,
// the tyres' grip once sliding)
export const HANDLING = {
  w: { grip: 0.42, lock: 0.2, weight: 0.23, balance: 0.15 },
  grip: [0.95, 1.38], lock: [72, 100], weight: [1750, 900], balance: [0.5, 1.3], // 11-28 (ruling 44): grip's top 1.2 -> 1.38 (it carries the drift grip now)
};
export function gripLimit(T, kmh = 70) {
  const C = T.car, Ti = T.tires, u = kmh / 3.6, g = 9.81, L = C.wheelbase, b = L * C.frontWeight, a = L - b;
  const Fzr = C.mass * g * a / L, drag = C.drag * u * u + C.rolling * u, room = Math.sqrt(Math.max(0, 1 - (drag / (Ti.muRear * Fzr)) ** 2));
  // 11-30: the downforce's share at this speed, each axle's
  const kf = 1 + (C.downF || 0) * u * u / (C.mass * g * b / L), kr = 1 + (C.downR || 0) * u * u / Fzr;
  return Math.min(Ti.muFront * kf, Ti.muRear * room * kr);
}
export function cornering(T) {
  const C = T.car, Ti = T.tires, S = T.steer, A = T.assist, H = HANDLING;
  const latG = gripLimit(T);
  // 11-28 (ruling 44): the grip term is the grip the car has sideways: the limit on grip times the drift grip's share of
  // the speed it carries (the square root: the speed round a bend goes as the root of the grip), front counted half
  const dEff = (T.tires.drift ?? 1) + 0.5 * (T.tires.driftFront || 0), gripD = latG * Math.sqrt(dEff);
  const lock = S.lockDeg + 0.5 * S.counterMaxDeg;
  const weight = C.mass * C.yawInertiaScale * (1 + 1.2 * (C.cgHeight * C.transferScale - 0.5));
  const balance = A.driftHold + (A.holdThrottleDeg - 24) / 40 + (0.5 - C.handbrakeGrip) * 1.5 + (Ti.slideRear - 0.8) * 6 + (0.12 - Ti.peakSlipRatio) * 4;
  const n = (v, [a, b]) => (v - a) / (b - a);
  const idx = H.w.grip * n(gripD, H.grip) + H.w.lock * n(lock, H.lock) + H.w.weight * n(weight, H.weight) + H.w.balance * n(balance, H.balance);
  return { idx, latG, gripD, lock, weight, balance };
}

// the figures and the bars (0-100, on SCALE) for a tune (garage.js deriveTune), worked out once per tune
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
