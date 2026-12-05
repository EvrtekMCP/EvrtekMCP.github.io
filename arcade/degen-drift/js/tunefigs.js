// DEGEN DRIFT: tuning's readout (11-30, ruling 53): what a setup does, in figures a stopwatch would give. Each is driven in
// js/car.js itself on an endless flat lot (as js/stats.js's are), a few ms each, worked out as a slider moves (ui.js
// tuneReads). Pure JS: tools/setup.mjs measures the sliders with them too.
import { Car } from './car.js?v=1.2.8';
import * as ST from './stats.js?v=1.2.8';

const H = 1 / 120, DEG = 180 / Math.PI;
const FLAT = { closest: () => ({ i: 0, f: 0, s: 0, lat: 0 }), heightAt: () => 0, halfAt: () => 1e6, point: (s, l, o = [0, 0, 0]) => { o[0] = 0; o[1] = 0; o[2] = 0; return o; }, headingAt: () => 0, psi: [0], tx: [0], tz: [1], grade: [0], zones: [], ds: (a, b) => b - a };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// a car rolling straight at v m/s, in the gear the box would hold there
export function rolling(T, v) {
  const c = new Car(FLAT, T); c.reset(0); c.vz = v; c.speed = v; c.u = v; c.ws = v; c.wheelSpin = v; c.vRoad = v; c.slipping = false;
  const C = T.car, k = 60 / (2 * Math.PI) * C.finalDrive / C.wheelRadius; let g = 1;
  for (let h = C.gears.length; h >= 1; h--) if (v * C.gears[h - 1] * k >= C.shiftDownRpm * 1.05) { g = h; break; }
  c.gear = g; c.rpm = v * C.gears[g - 1] * k; return c;
}
// a drift held on a bend of R m at a throttle by steady hands (tools/driftpad.mjs onRadius): its speed, its angle, how well held
function drift(T, R, th, settle, span) {
  const v = 40 / 3.6, c = new Car(FLAT, T); c.reset(0, 0);
  c.psi = 30 / DEG; c.vz = v; c.r = v / R; c.ws = v * 1.4; c.gear = 2; c.intent = 1;
  let t = 0, n = 0, sv = 0, sb = 0, sv2 = 0, bMin = 99, bMax = 0, off = 0, w = v / R, iE = 0, th0 = 0;
  while (t < settle + span) {
    const want = c.speed / R, e = (want - w) / Math.max(0.2, want); iE = clamp(iE + e * H, -3, 3); c.intent = 1;
    c.step(H, { steer: clamp(0.15 + e * 6 + iE * 4, -0.9, 0.9), throttle: th, brake: 0, handbrake: 0, analog: true, ai: true }); c.events.length = 0; t += H;
    const a = Math.atan2(c.vx, c.vz); let d = a - th0; th0 = a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    w += (d / H - w) * Math.min(1, H * 12);
    if (t > settle) { const b = Math.abs(c.beta) * DEG; n++; sv += c.speed; sv2 += c.speed * c.speed; sb += b; bMin = Math.min(bMin, b); bMax = Math.max(bMax, b); off = Math.max(off, Math.abs(c.speed / Math.max(1e-3, w) / R - 1)); }
  }
  const m = sv / n; return { kmh: m * 3.6, beta: sb / n, q: (1 - ss(0.05, 0.16, off)) * ss(9, 16, bMin) * (1 - ss(50, 60, bMax)) * (1 - ss(0.3, 1.2, Math.sqrt(Math.max(0, sv2 / n - m * m)))) };
}
// the speed a slide carries on a 45 m bend at 36 degrees: the throttles that hold one, a line through their speeds and
// angles. In steps (a drive each), so a screen can spread them over its frames; the last gives the answer
const THROTTLES = [0.3, 0.45, 0.6, 0.75, 0.92];
function slideSteps(T, R = 45) {
  const P = [];
  return THROTTLES.map((th, i) => () => {
    const r = drift(T, R, th, 5, 1.5); if (isFinite(r.kmh) && r.q > 1e-3) P.push([r.beta - 36, Math.log(r.kmh), r.q]);
    if (i < THROTTLES.length - 1 || !P.length) return null;
    const W = P.reduce((x, p) => x + p[2], 0), mx = P.reduce((x, p) => x + p[0] * p[2], 0) / W, my = P.reduce((x, p) => x + p[1] * p[2], 0) / W;
    const b = (P.reduce((x, p) => x + p[2] * (p[0] - mx) * (p[1] - my), 0) - 0.24) / (P.reduce((x, p) => x + p[2] * (p[0] - mx) ** 2, 0) + 60);
    return Math.exp(my - b * mx);
  });
}
// a slow moment mid-drift on a 60 m bend (40 km/h, 30 degrees), the gas flat: the seconds back to 70 (tools/driftpad.mjs regain)
export function regain(T, R = 60) {
  const v = 40 / 3.6, c = new Car(FLAT, T); c.reset(0, 0);
  c.psi = 30 / DEG; c.vz = v; c.r = v / R; c.ws = v * 1.4; c.gear = 2; c.intent = 1;
  let t = 0, w = v / R, iE = 0, th0 = 0;
  while (t < 12 && c.speed < 70 / 3.6) {
    const want = c.speed / R, e = (want - w) / Math.max(0.2, want); iE = clamp(iE + e * H, -3, 3); c.intent = 1;
    c.step(H, { steer: clamp(0.15 + e * 6 + iE * 4, -0.9, 0.9), throttle: 1, brake: 0, handbrake: 0, analog: true, ai: true }); c.events.length = 0; t += H;
    const a = Math.atan2(c.vx, c.vz); let d = a - th0; th0 = a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    w += (d / H - w) * Math.min(1, H * 12);
  }
  return t;
}
// a third of the wheel at 90 km/h: the heading 0.6 s on (deg)
export function turnIn(T) { const c = rolling(T, 25); for (let t = 0; t < 0.6; t += H) c.step(H, { throttle: 0.3, steer: 0.35, analog: true }); return c.psi * DEG; }
// a drift at 60 km/h: thrown the other way, the seconds to 15 degrees the other side; let go of (the gas off), the seconds it
// lasts (what reaches the next zone)
function sliding(T) { const c = rolling(T, 60 / 3.6); c.psi = 30 / DEG; c.intent = 1; c.r = 0.5; for (let t = 0; t < 1; t += H) { c.intent = 1; c.step(H, { throttle: 0.7, steer: 0.1, analog: true, ai: true }); } return c; }
export function flick(T) { const c = sliding(T); let t = 0; while (t < 4 && c.beta * DEG < 15) { c.intent = 1; c.step(H, { throttle: 0.6, steer: -0.8, analog: true, ai: true }); t += H; } return t; }
export function hold(T) { const c = sliding(T); let t = 0; while (t < 4 && Math.abs(c.beta) * DEG > 9) { c.step(H, { throttle: 0, steer: 0, analog: true, ai: true }); t += H; } return t; }
// brakes: stopped from 100 at 60% of the pedal (m); the path's bend in a second from 110 with the wheel on, flat on the pedal
// and at 60% (deg); how far the tail comes out of line at 60% with more wheel (the rears' slip, deg)
export function stop60(T) { const c = rolling(T, 100 / 3.6); let d = 0; for (let t = 0; c.speed > 0.3 && t < 20; t += H) { c.step(H, { brake: 0.6, analog: true }); d += c.speed * H; } return d; }
export function brakeTurn(T, brake = 1, steer = 0.5) { const c = rolling(T, 110 / 3.6); for (let t = 0; t < 1; t += H) c.step(H, { brake, steer, analog: true }); return Math.atan2(c.vx, c.vz) * DEG; }
export function tail(T) { const c = rolling(T, 110 / 3.6); let m = 0; for (let t = 0; t < 1.2; t += H) { c.step(H, { brake: 0.6, steer: 0.45, analog: true }); m = Math.max(m, Math.abs(c.alphaR)); } return m * DEG; }
// flat out at 140 with a fifth of the wheel for a second: the rear tires' most slip (deg)
export function wander(T) { const c = rolling(T, 140 / 3.6); let m = 0; for (let t = 0; t < 2.5; t += H) { c.step(H, { throttle: 1, steer: t < 1 ? 0.2 : 0, analog: true }); m = Math.max(m, Math.abs(c.alphaR)); } return m * DEG; }

// the readout: a name, its unit, its decimals, which way is better, and how it is worked out from a tune (of, or steps: the
// last one's answer); and which of them a tab of sliders shows (the ones its sliders move)
const ALL = {
  top: { name: 'TOP', unit: 'km/h', dp: 1, good: 1, of: (T) => ST.figures(T).top },
  acc: { name: '0-160', unit: 's', dp: 2, good: -1, of: (T) => ST.figures(T).acc },
  regain: { name: 'REGAIN', unit: 's', dp: 2, good: -1, of: (T) => regain(T) },
  brk: { name: '100-0', unit: 'm', dp: 1, good: -1, of: (T) => ST.figures(T).brk },
  stop60: { name: '60% PEDAL', unit: 'm', dp: 1, good: -1, of: stop60 },
  bturn: { name: 'BRAKE TURN', unit: '°', dp: 1, good: 1, of: (T) => brakeTurn(T) },
  trail: { name: 'TRAIL TURN', unit: '°', dp: 1, good: 1, of: (T) => brakeTurn(T, 0.6, 0.3) },
  tail: { name: 'TAIL', unit: '°', dp: 1, good: -1, of: tail },
  slide: { name: 'SLIDE', unit: 'km/h', dp: 1, good: 1, steps: slideSteps },
  angle: { name: 'ANGLE', unit: '°', dp: 1, good: 1, of: (T) => drift(T, 60, 0.6, 5, 1.5).beta },
  turn: { name: 'TURN-IN', unit: '°', dp: 1, good: 1, of: turnIn },
  flick: { name: 'FLICK', unit: 's', dp: 2, good: -1, of: flick },
  hold: { name: 'HOLD', unit: 's', dp: 2, good: 1, of: hold },
  wander: { name: 'WANDER', unit: '°', dp: 1, good: -1, of: wander },
};
for (const [id, f] of Object.entries(ALL)) f.id = id;
const TABS = {
  tires: ['top', 'acc', 'brk', 'slide', 'turn', 'flick', 'hold', 'wander'],
  chassis: ['acc', 'regain', 'brk', 'slide', 'turn', 'flick', 'hold', 'wander'],
  brakes: ['brk', 'stop60', 'bturn', 'trail', 'tail'],
  aero: ['top', 'acc', 'regain', 'brk', 'slide', 'turn', 'flick', 'wander'],
  drive: ['top', 'acc', 'regain', 'slide', 'angle', 'turn', 'flick', 'hold'],
};
export const readsFor = (tab) => (TABS[tab] || TABS.tires).map((id) => ALL[id]);
