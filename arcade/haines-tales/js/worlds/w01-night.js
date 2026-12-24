'use strict';
// World 1, level 1-3: who works in the depot at night and what moves there.
//
//   forklift   an old yellow truck without a driver. It charges whoever it sees, and whoever gets onto its fork is lifted:
//              seven tiles up, every time. Its roof is a floor, its wreck is a step.
//   lookout    a lit office window high on the wall, and the Postmaster's shadow on the blind
//   hatch13    a swing door: whoever stands behind it sleeps until its link rings
//   trolley13  a flat cart that rolls off with whoever jumps on to it
//
// How to use them: design/worlds/w01-mk13.md. Proof: node tools/w01-mk13-check.js.

if (typeof sfxAdd === 'function') {
  sfxAdd('w01.beep', [0.1, 0.13, 1], function (t, B) { tone('square', 1180, 1180, 0.11, 0.09, t, B); tone('sine', 1180, 1180, 0.12, 0.08, t, B); });
  sfxAdd('w01.fork', [0.2, 0.42, 1], function (t, B) { tone('square', 340, 300, 0.05, 0.16, t, B); tone('triangle', 720, 690, 0.36, 0.15, t, B); tone('triangle', 1130, 1090, 0.24, 0.08, t, B); hiss('bandpass', 2600, 1400, 3, 0.08, 0.2, t, B); });
  sfxAdd('w01.rev', [0.3, 0.62, 1], function (t, B) { tone('sawtooth', 64, 176, 0.56, 0.17, t, B); tone('square', 48, 132, 0.56, 0.08, t, B); hiss('lowpass', 300, 900, 1, 0.5, 0.10, t, B); });
  sfxAdd('w01.cough', [0.18, 0.37, 1], function (t, B) { tone('sawtooth', 120, 52, 0.12, 0.17, t, B); hiss('bandpass', 700, 260, 2, 0.12, 0.18, t, B); tone('sawtooth', 96, 44, 0.14, 0.14, t + 0.17, B); hiss('bandpass', 520, 200, 2, 0.14, 0.15, t + 0.17, B); });
  sfxAdd('w01.bump', [0.3, 0.45, 1], function (t, B) { tone('sine', 130, 40, 0.3, 0.42, t, B); hiss('lowpass', 1700, 240, 1, 0.24, 0.38, t, B); tone('triangle', 520, 480, 0.4, 0.13, t + 0.02, B); tone('triangle', 910, 860, 0.3, 0.08, t + 0.05, B); });
  sfxAdd('w01.hoist', [0.09, 0.13, 1], function (t, B) { tone('sawtooth', 150, 190, 0.1, 0.06, t, B); hiss('bandpass', 1500, 2100, 6, 0.05, 0.08, t, B); });
  sfxAdd('w01.ding', [0.15, 0.4, 1], function (t, B) { tone('sine', 1320, 1318, 0.36, 0.14, t, B); tone('sine', 2640, 2630, 0.18, 0.05, t, B); });
  sfxAdd('w01.honk', [0.25, 0.36, 1], function (t, B) { tone('sawtooth', 233, 226, 0.13, 0.11, t, B); tone('sawtooth', 185, 150, 0.2, 0.12, t + 0.14, B); });
  sfxAdd('w01.sigh', [0.4, 0.95, 1], function (t, B) { hiss('bandpass', 1400, 320, 1.5, 0.8, 0.2, t, B); tone('triangle', 300, 92, 0.7, 0.13, t + 0.05, B); });
  sfxAdd('w01.step13', [0.13, 0.1, 0], function (t, B) { tone('sine', 104, 58, 0.09, 0.2, t, B); hiss('lowpass', 500, 200, 1, 0.05, 0.08, t, B); });
  sfxAdd('w01.slat', [0.12, 0.16, 0], function (t, B) { hiss('bandpass', 3400, 2300, 5, 0.04, 0.16, t, B); hiss('bandpass', 2900, 2000, 5, 0.05, 0.12, t + 0.06, B); });
  sfxAdd('w01.cord', [0.2, 0.22, 0], function (t, B) { hiss('highpass', 4200, 2600, 1, 0.03, 0.22, t, B); tone('triangle', 1500, 700, 0.05, 0.12, t, B); tone('sine', 190, 90, 0.16, 0.1, t + 0.02, B); });
  sfxAdd('w01.whistle13', [0.5, 0.62, 0], function (t, B) { for (var i = 0; i < 9; i++) tone('sine', i & 1 ? 2350 : 2560, i & 1 ? 2560 : 2350, 0.065, 0.13, t + i * 0.06, B); hiss('bandpass', 2500, 2500, 6, 0.54, 0.1, t, B); });
  sfxAdd('w01.hmpf', [0.3, 0.42, 0], function (t, B) { tone('sawtooth', 124, 96, 0.13, 0.13, t, B); tone('sawtooth', 142, 78, 0.22, 0.14, t + 0.16, B); hiss('bandpass', 480, 300, 2, 0.3, 0.07, t, B); });
  sfxAdd('w01.topple', [0.3, 0.43, 0], function (t, B) { hiss('lowpass', 1500, 260, 1, 0.2, 0.3, t, B); for (var i = 0; i < 5; i++) { tone('triangle', 1900 - i * 210, 1500 - i * 180, 0.08, 0.1, t + 0.04 + i * 0.07, B); hiss('highpass', 4200, 5600, 1, 0.05, 0.12, t + 0.04 + i * 0.07, B); } });
  sfxAdd('w01.hatch', [0.3, 0.33, 0], function (t, B) { tone('sine', 150, 46, 0.24, 0.36, t, B); hiss('lowpass', 2000, 300, 1, 0.2, 0.34, t, B); tone('triangle', 240, 420, 0.16, 0.06, t + 0.14, B); });
  sfxAdd('w01.flap13', [0.2, 0.24, 0], function (t, B) { hiss('bandpass', 520, 260, 1.5, 0.16, 0.12, t, B); tone('triangle', 330, 250, 0.1, 0.04, t, B); });
  sfxAdd('w01.castor', [0.05, 0.1, 0], function (t, B) { hiss('bandpass', 900, 700, 3, 0.05, 0.09, t, B); });
}

// --- the forklift ---------------------------------------------------------------
// s0: 0 driving, 1 turning round, 2 the wind-up, 3 charging, 4 seeing stars, 5 lifting, 6 skidding to a stop, 7 the battery coughs
// t0 the state's clock, t1 until the next cough, t2 the road its wheels have done, v0 how high the top of the fork is over the
// floor, v1 how far the body bounces on its springs, n0 its fork's place in Things plus one, n1 a pause before the next charge.
var FORK = { reach: 51, low: 6, carry: 16, up: 7 * 32 };

function forkOf(f) { var t = f.n0 ? Things.a[f.n0 - 1] : null; return t && !t.gone && t.kind === TH_FORK13 && t.s0 === Foes.a.indexOf(f) + 1 ? t : null; }
function forkRiding(f) { return P.onHat >= 0 && Foes.a[P.onHat] === f; }
// What is in front of the tip of the fork: 0 nothing, 1 a wall, 2 the end of the floor.
function forkAhead(f, d) {
  var tip = Math.floor((d > 0 ? f.x + f.w + FORK.reach + 1 : f.x - FORK.reach - 1) / TS), foot = f.y + f.h, y;
  for (y = Math.floor((foot - 4) / TS); y >= Math.floor((foot - f.h + 8) / TS); y--) if (isBlocking(tileAt(tip, y))) return 1;
  var x = (d > 0 ? f.x + f.w : f.x) + d * 6, v = tileAt(Math.floor(x / TS), Math.floor((foot + 4) / TS));
  return isBlocking(v) || v === ONEWAY || surfaceBelow(x, foot - 4, 12) >= 0 ? 0 : 2;
}
function forkSees(f) {
  var dx = P.x + P.w * 0.5 - f.x - f.w * 0.5, foot = P.y + P.h, own = f.y + f.h;
  return Math.abs(dx) < f.num.see * TS && foot > own - TS * 3.4 && foot < own + 10 && !forkRiding(f) &&
         hasLineOfSight(f.x + f.w * 0.5, f.y + 24, P.x + P.w * 0.5, P.y + P.h * 0.5);
}
function forkTurn(f) { f.s0 = 1; f.t0 = f.num.turn; f.vx = 0; f.vs = 0; }
function forkBump(f) {
  f.s0 = 4; f.t0 = f.num.open; f.vx = -f.facing * 110; f.v1 = 7;
  var x = f.facing > 0 ? f.x + f.w + FORK.reach : f.x - FORK.reach, y = f.y + f.h;
  foeSound(f, 'w01.bump'); feelShake(0.35); fxSpark(x, y - 8, -f.facing, 8); fxCloud(x, y, -f.facing, 4); fxStar(x, y - 40, 5);
  if (forkRiding(f)) { P.vy = -300; P.grounded = false; f.safeT = 0.6; }                   // whoever stood on the roof is shaken off his feet
  if (f.link) thingSignal(f.link, true);
}

function forkliftStep(f, dt) {
  var n = f.num, d = f.facing, t = forkOf(f), dx = P.x + P.w * 0.5 - f.x - f.w * 0.5, was = f.v0, at;
  if (!t) { t = thingSpawn(TH_FORK13, f.x, f.y + f.h - f.v0, 49); if (t) { t.s0 = Foes.a.indexOf(f) + 1; f.n0 = t.i + 1; } }
  if (forkRiding(f)) f.safeT = 0.35;                                                       // stepping down off it is not running into it
  if (f.n1 > 0) f.n1 -= dt;
  f.v1 = approach(f.v1, 0, 26 * dt);
  if (f.s0 === 5) {
    f.vx = approach(f.vx, 0, 2600 * dt);
    if (t && t.s1) f.v0 = t.v0; else { f.s0 = 0; f.n1 = 0.5; f.v0 = FORK.low; }
  } else if (f.s0 === 1) {
    at = f.t0; f.t0 -= dt; f.vx = 0;
    if (f.vs < 3 && f.t0 <= n.turn - f.vs * n.turn / 3) { f.vs++; foeSound(f, 'w01.beep'); }
    if (at > n.turn * 0.5 && f.t0 <= n.turn * 0.5) f.facing = -d;
    if (f.t0 <= 0) f.s0 = 0;
  } else if (f.s0 === 2) {
    f.vx = 0; f.v0 = approach(f.v0, FORK.low, 160 * dt);
    if (was > FORK.low && f.v0 === FORK.low) { foeSound(f, 'w01.fork'); at = f.x + (d > 0 ? f.w + 34 : -34); fxSpark(at, f.y + f.h - 3, 0, 6); fxDust(at, f.y + f.h, d, 3); f.v1 = 3; }
    if (f.tellT > 0 && f.tellT < n.tell - 0.3 && f.vs !== 9) { f.vs = 9; foeSound(f, 'w01.rev'); }
    if (f.vs === 9 && f.age % 5 === 0) fxCloud(f.x + (d > 0 ? 14 : f.w - 14), f.y + f.h, -d, 1);
    if (!foeTell(f, n.tell)) { f.s0 = 3; f.t0 = n.secs; f.v1 = 4; }
  } else if (f.s0 === 3) {
    f.t0 -= dt; f.v0 = FORK.low; at = forkAhead(f, d);
    if (at === 1) forkBump(f);
    else if (at === 2 || f.t0 <= 0) { f.s0 = 6; f.t0 = n.rest; foeSound(f, 'w01.honk'); if (at === 2) { f.vx = 0; f.v1 = 6; } }
    else { f.vx = approach(f.vx, d * n.charge * TS, 2400 * dt); if (f.age % 4 === 0) { fxCloud(f.x + (d > 0 ? 6 : f.w - 6), f.y + f.h, -d, 1); fxSpark(f.x + (d > 0 ? f.w + 20 : -20), f.y + f.h - 2, -d, 1); } }
  } else if (f.s0 === 4) {
    f.t0 -= dt; f.vx = approach(f.vx, 0, 420 * dt);
    if (forkAhead(f, -d) === 2) f.vx = 0;
    if (f.t0 <= 0) { f.s0 = 0; f.n1 = 0.4; }
  } else if (f.s0 === 6) {
    f.t0 -= dt; at = forkAhead(f, d);
    if (at === 1 && Math.abs(f.vx) > 130) forkBump(f);
    else { if (at) f.vx = 0; f.vx = approach(f.vx, 0, 900 * dt); if (Math.abs(f.vx) > 60 && f.age % 3 === 0) fxDust(f.x + f.w * 0.5, f.y + f.h, d, 2); if (f.t0 <= 0) { f.s0 = 0; f.n1 = 0.4; } }
  } else if (f.s0 === 7) {
    f.t0 -= dt; f.vx = approach(f.vx, 0, 500 * dt);
    if (f.t0 <= 0) { f.s0 = 0; f.t1 = n.cough; f.v1 = 2; }
  } else {
    var leash = f.leash || n.leash * TS, off = f.x - f.homeX;
    f.v0 = approach(f.v0, FORK.carry, 60 * dt);
    if (forkSees(f) && f.n1 <= 0 && Math.abs(dx) > f.w * 0.5 + 10) {
      if (dx * d > 0) { f.s0 = 2; f.vs = 0; f.seen = true; } else forkTurn(f);
    } else if (forkAhead(f, d) || off * d > leash) forkTurn(f);
    else {
      f.vx = approach(f.vx, d * n.speed * TS, 300 * dt);
      f.t1 -= dt;
      if (f.t1 <= 0) { f.s0 = 7; f.t0 = 0.55; foeSound(f, 'w01.cough'); f.v1 = 5; at = f.x + (d > 0 ? 6 : f.w - 6); fxCloud(at, f.y + f.h * 0.55, -d, 3, '#6c6878'); }
    }
  }
  f.t2 += f.vx * dt;
  foeGravity(f, dt, TUNE.dogGravity);
}

var FOE_FORKLIFT = foeKind({
  id: 'forklift', name: 'FORKLIFT', w: 2.6, h: 2.4, hp: 5, score: 250, heavy: true, stomp: 'solid', ride: true, brim: 0, wake: 1000, sends: true, col: '#e8b030',
  num: { speed: 3, charge: 10, secs: 1.3, tell: 0.9, open: 1.2, rest: 0.8, turn: 0.72, see: 12, leash: 8, cough: 3.4, touch: 18, hold: 1.3, up: 7 },
  // Only its face hurts, and only while it drives: it can be walked up to from behind, and nobody who slides off its roof is run over.
  touch: function (f) {
    if (f === FOE_ASK) return f.num.touch;
    if (f.s0 !== 0 && f.s0 !== 3) return 0;
    var in_ = f.facing > 0 ? f.x + f.w - P.x : P.x + P.w - f.x;
    return in_ < 9 || in_ > f.w * 0.5 + P.w ? 0 : f.num.touch;
  },
  revive: function (f) { f.v0 = FORK.carry; f.n0 = 0; f.t1 = 1.6 + (Math.round(f.homeX / TS) % 4) * 0.5; },
  step: forkliftStep,
  hit: function (f, how, dirX) { if (how === 'mail' || how === 'blast') { foeSound(f, 'w01.clang'); f.v1 = 3; } },
  dead: function (f) {
    f.dieT = 0.02;
    var t = thingSpawn(TH_WRECK13, f.x + 2, f.y, f.w - 4), k = forkOf(f);
    if (t) { t.s0 = Foes.a.indexOf(f) + 1; t.s1 = f.facing; t.n0 = f.x; t.n1 = f.y + f.h; }
    if (k) { k.s2 = 1; k.n1 = f.y + f.h; }
    foeSound(f, 'w01.sigh');
  },
  paint: function (f, cx, cy) { forkliftDraw(f, cx, cy); return true; },
  over: function (f, cx, cy) { forkliftShine(f, cx, cy); }
});

// Its fork: a floor of its own that goes up. Made by the truck, gone with it.
// v1, t1 the picture's corner, for drawing it. s0 whose, s1: 0 it hangs there, 1 up, 2 held, 3 down, 4 on the floor with him still on it; s2: its truck is beaten. v0 how high, n0 from
// where, n1 to where, t0 the clock.
function forkLiftOff(t, f) {
  var foot = f.y + f.h, y = foot - t.v0, x0 = Math.min(t.x, P.x), x1 = Math.max(t.x + t.w, P.x + P.w), top = foot - f.num.up * TS, r, c;
  // As high as there is room for a man on it, and no higher.
  for (r = Math.floor((y - 1) / TS); r >= Math.floor((top - standHeight() - 6) / TS) && r >= 0; r--)
    for (c = Math.floor(x0 / TS); c <= Math.floor((x1 - 0.01) / TS); c++) if (isBlocking(tileAt(c, r))) { top = Math.max(top, (r + 1) * TS + standHeight() + 6); r = -1; break; }
  t.s1 = 1; t.t0 = 0; t.n0 = t.v0; t.n1 = Math.max(t.v0, foot - top);
  f.s0 = 5; f.v1 = 3; f.tellT = 0;
  thingSfx(t, 'w01.fork');
}
var TH_FORK13 = thingKind({
  id: 'fork13', name: "The forklift's fork", w: 1, h: 1, own: true, tip: 'The forklift brings it along.',
  reset: function (t) { t.v0 = FORK.carry; t.s1 = t.s2 = 0; t.h = 8; },
  step: function (t, dt) {
    var f = t.s0 ? Foes.a[t.s0 - 1] : null, k;
    if (!f || f.kind !== FOE_FORKLIFT || (f.alive ? f.n0 !== t.i + 1 : !t.s2)) { t.gone = true; return; }
    if (t.s2) { t.v0 = approach(t.v0, FORK.low, 230 * dt); t.y = t.n1 - t.v0; return; }
    if (t.s1 === 1 || t.s1 === 3) {
      k = Math.min(1, (t.t0 += dt) / (t.s1 === 1 ? 1 : 0.9));
      var q = k * k * (3 - 2 * k); t.v0 = t.s1 === 1 ? t.n0 + (t.n1 - t.n0) * q : t.n1 + (FORK.low - t.n1) * q;
      if (Math.floor(t.t0 * 9) !== Math.floor((t.t0 - dt) * 9)) thingSfx(t, 'w01.hoist');
      if (k >= 1) { if (t.s1 === 1) { t.s1 = 2; t.t0 = f.num.hold; thingSfx(t, 'w01.ding'); } else { t.s1 = 4; t.t0 = 0.7; thingSfx(t, 'w01.fork'); } }
    } else if (t.s1 === 2) { t.t0 -= dt; if (t.t0 <= 0) { t.s1 = 3; t.t0 = 0; } }
    else if (t.s1 === 4) { t.t0 -= dt; if (t.t0 <= 0 || !t.rider && t.t0 < 0.5) { if (t.rider) forkLiftOff(t, f); else t.s1 = 0; } }
    else t.v0 = f.v0;
    t.x = f.facing > 0 ? f.x + f.w + 2 : f.x - FORK.reach; t.y = f.y + f.h - t.v0; t.n2 = 0;
    // It runs under his soles: up he goes. Its back rest keeps him off the truck until he is over the roof.
    if (!t.s1 && f.s0 !== 1 && P.grounded && P.vy >= 0 && Math.abs(P.y + P.h - f.y - f.h) < 3 && Math.min(P.x + P.w, t.x + t.w) - Math.max(P.x, t.x) > 9 && !blockedBox(P.x, t.y - P.h, P.w, P.h)) {
      playerUnride(); P.y = t.y - P.h; P.vx *= 0.25; P.vy = 0;
      fxCloud(P.x + P.w * 0.5, t.y, 1, 2); fxCloud(P.x + P.w * 0.5, t.y, -1, 2);
      forkLiftOff(t, f);
    }
    if (t.s1 === 1 && t.rider && Math.abs(P.vx) < 30) { k = t.x + t.w * 0.5 - P.x - P.w * 0.5; moveEntity(P, Math.max(-70 * dt, Math.min(70 * dt, k)), 0); }      // and to the middle of it
    if (t.s1 && (t.rider || P.y + P.h > t.y - 4) && P.y + P.h > f.y + 2 && P.x + P.w > f.x - 4 && P.x < f.x + f.w + 4 && P.x + P.w > t.x - 8 && P.x < t.x + t.w + 8) {
      k = f.facing > 0 ? f.x + f.w + 4 - P.x : f.x - 4 - P.w - P.x;
      if (k * f.facing > 0) { moveEntity(P, k, 0); if (P.vx * f.facing < 0) P.vx = 0; }
    }
  },
  land: function (t, e) { var f = Foes.a[t.s0 - 1]; if (e === P && !t.s2 && f && f.alive && (t.s1 === 0 || t.s1 === 4)) forkLiftOff(t, f); },
  surface: function (t, s) {
    var f = t.s0 ? Foes.a[t.s0 - 1] : null;
    if (!f || !t.s2 && f.s0 === 1) return false;
    s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true;
  },
  // Going up it is painted here, between two ticks like the man on it; the rest of the time the truck paints it.
  drawBack: function (t, cx, cy) { t.v1 = cx; t.t1 = cy; },
  draw: function (t, cx, cy) {
    var f = t.s0 ? Foes.a[t.s0 - 1] : null; if (!f || !t.s1 || !f.alive) return;
    forkDraw(Math.round(f.x + f.w * 0.5 - t.v1), Math.round(f.y + f.h - t.t1), Math.round(t.y - cy), f.facing, 0);
  }
});

// What is left of it: a step for the rest of the level. v0 how far it has sunk. n0, n1 where the truck stood; s1 which way it looked.
var TH_WRECK13 = thingKind({
  id: 'wreck13', name: 'A beaten forklift', w: 3, h: 2, own: true, tip: 'What is left of a forklift.',
  reset: function (t) { t.v0 = 0; t.t0 = 0; },
  step: function (t, dt) {
    var f = t.s0 ? Foes.a[t.s0 - 1] : null; if (!f || f.alive || f.kind !== FOE_FORKLIFT) { t.gone = true; return; }
    t.t0 += dt; var was = t.v0; t.v0 = Math.min(10, t.t0 < 0.25 ? 0 : (t.t0 - 0.25) * 24); t.y = t.n1 - f.h + t.v0;
    if (was < 10 && t.v0 >= 10) { fxCloud(t.x + 8, t.n1, -1, 3); fxCloud(t.x + t.w - 8, t.n1, 1, 3); thingSfx(t, 'land'); }
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  draw: function (t, cx, cy) { wreckDraw(t, cx, cy); }
});

sprAdd([
  { sheet: 'w01-forklift.png', clip: 'forklift.body', x: 0, y: 0, w: 120, h: 96, frames: 4, fps: 5, loop: true, ox: 54, oy: 92 },
  { sheet: 'w01-forklift.png', clip: 'forklift.wheels', x: 0, y: 98, w: 96, h: 24, frames: 5, ox: 48, oy: 24 },
  { sheet: 'w01-forklift.png', clip: 'forklift.face', x: 0, y: 124, w: 42, h: 30, frames: 10, ox: -3, oy: 47 },
  { sheet: 'w01-forklift.png', clip: 'forklift.mast', x: 0, y: 160, w: 16, h: 74, frames: 3, ox: -34, oy: 74 },
  { sheet: 'w01-forklift.png', clip: 'forklift.fork', x: 56, y: 160, w: 60, h: 48, frames: 1, ox: -37, oy: 47 },
  { sheet: 'w01-forklift.png', clip: 'forklift.wreck', x: 120, y: 160, w: 120, h: 96, frames: 1, ox: 54, oy: 92 },
  { sheet: 'w01-forklift.png', clip: 'forklift.head', x: 244, y: 160, w: 120, h: 96, frames: 1, ox: 54, oy: 92 }
]);
var FORK_MOOD = { awake: 0, doze: 1, glare: 2, rush: 3, dizzy: 4, up: 5, puzzled: 6, ouch: 7, off: 8, dim: 9 };
// mx the middle of the truck, foot the floor, fy the top of the blades, all on the screen; d which way it looks.
function forkDraw(mx, foot, fy, d) {
  var up = foot - fy - FORK.low, i;
  for (i = 3; i >= 0; i--) if (!i || up > 40) sprDraw(bx, 'forklift.mast', Math.min(i, 2), mx, foot - 2 - Math.round((up - 36) * i / 3), d < 0);        // each section comes up out of the one before
  sprDraw(bx, 'forklift.fork', 0, mx, fy + FORK.low, d < 0);
}
function forkMood(f) {
  if (f.hurtT > 0) return 'ouch';
  if (!f.awake) return f.age % 260 < 14 ? 'awake' : 'doze';
  if (f.s0 === 0) return forkRiding(f) ? 'up' : f.age % 170 < 8 ? 'doze' : 'awake';
  return ['', 'puzzled', 'glare', 'rush', 'dizzy', 'up', 'puzzled', 'dim'][f.s0];
}
function forkliftDraw(f, cx, cy) {
  var mx = Math.round(f.x + f.w * 0.5 - cx), foot = Math.round(f.y + f.h - cy), d = f.facing, t = forkOf(f), ridden = forkRiding(f), dx = 0, dy = 0, k = foeTelling(f);
  if (f.s0 === 1 && !ridden && Math.abs(f.t0 - f.num.turn * 0.5) < 0.14 && sprDraw(bx, 'forklift.head', 0, mx, foot, false)) return;       // half way round it looks at you
  if (!ridden) {                                             // nobody on the roof: it may shake as it likes
    dy = Math.round(Math.sin(f.age * 0.8) * f.v1 * 0.45);
    if (f.awake && f.s0 !== 4 && f.s0 !== 7 && (f.age >> 2) & 1 && f.s0 !== 5) dy -= 1;
    if (f.s0 === 2) dx = -d * Math.round(Math.min(1, k * 2) * 4) + ((f.age >> 1) & 1);
    if (f.s0 === 3) dx = -d * 2;
  }
  if (!(t && t.s1)) forkDraw(mx, foot, foot - Math.round(f.v0), d);
  sprDraw(bx, 'forklift.body', f.awake ? f.s0 === 3 ? 2 : Math.abs(f.vx) > 20 ? (f.age >> 3) % 4 : (f.age >> 5) % 2 : 0, mx + dx, foot + dy, d < 0);
  sprDraw(bx, 'forklift.face', FORK_MOOD[forkMood(f)], mx + dx, foot + dy, d < 0);
  var roll = f.s0 === 2 && k > 0.3 ? f.age >> 1 : Math.floor(f.t2 * d / 2.4);                                                             // they spin before it goes
  sprDraw(bx, 'forklift.wheels', ((roll % 4) + 4) % 4, mx, foot, d < 0);
  if (f.s0 < 2 || f.s0 === 5 || f.s0 === 7) for (var i = 0; i < 3; i++) {                                                                   // the mug steams
    var q = (f.age * 0.35 + i * 7) % 21; thR(q > 14 ? '#8c98b0' : '#d8e4e8', mx + dx + d * 14 + Math.round(Math.sin(q * 0.5 + i) * 2) - 1, foot + dy - 58 - Math.round(q * 0.6), q > 14 ? 1 : 2, 2);
  }
}
// The light of its lamps, and the stars when it has run its head in.
function forkliftShine(f, cx, cy) {
  if (f.s0 === 1 && Math.abs(f.t0 - f.num.turn * 0.5) < 0.14) return;
  var mx = f.x + f.w * 0.5 - cx, foot = f.y + f.h - cy, d = f.facing, k = foeTelling(f), i, a, m = forkMood(f);
  var on = m === 'doze' || m === 'dim' || m === 'ouch' ? 0.1 : f.s0 === 2 ? 0.45 + 0.5 * ((f.age >> (k > 0.6 ? 2 : 3)) & 1) : f.s0 === 3 ? 0.9 : 0.3;
  drawHalo(mx + d * 13, foot - 39, 24, '#ffb45e', on); drawHalo(mx + d * 32, foot - 39, 24, '#ffb45e', on);
  if (f.s0 === 2 || f.s0 === 3) for (i = 0; i < 3; i++) drawHalo(mx + d * (80 + i * 46), foot - 30 + i * 6, 34 + i * 12, '#ffc070', on * (0.42 - i * 0.12));        // the beam, on the way it is going to take
  if (f.s0 !== 4) return;
  for (i = 0; i < 4; i++) {
    a = f.age * 0.13 + i * Math.PI / 2; var x = Math.round(mx + d * 22 + Math.cos(a) * 34), y = Math.round(foot - 58 + Math.sin(a) * 7), b = Math.sin(a) > -0.3 ? 2 : 1;
    thR('#7a4a12', x - 4 - b, y - 2, 8 + b * 2, 4); thR('#7a4a12', x - 2, y - 4 - b, 4, 8 + b * 2); thR(b > 1 ? '#ffe27a' : '#e2a33a', x - 3 - b, y - 1, 6 + b * 2, 2); thR(b > 1 ? '#ffe27a' : '#e2a33a', x - 1, y - 3 - b, 2, 6 + b * 2);
  }
}
function wreckDraw(t, cx, cy) {
  var mx = Math.round(t.n0 + 41.6 - cx), foot = Math.round(t.n1 - cy), dy = Math.round(t.v0), d = t.s1;
  var f = Foes.a[t.s0 - 1], k = f && f.n0 ? Things.a[f.n0 - 1] : null, dark = t.t0 > 0.9 || t.t0 > 0.35 && (Math.floor(t.t0 * 16) & 1);
  forkDraw(mx, foot, k && k.s2 ? foot - Math.round(k.v0) : foot - FORK.low, d);
  bx.save(); bx.beginPath(); bx.rect(mx - 70, foot - 120, 140, 120); bx.clip();
  sprDraw(bx, 'forklift.wreck', 0, mx, foot + dy, d < 0); sprDraw(bx, 'forklift.face', dark ? 8 : 9, mx, foot + dy, d < 0); sprDraw(bx, 'forklift.wheels', dy > 4 ? 4 : 0, mx, foot, d < 0);
  bx.restore();
  if (!dark) { drawHalo(mx + d * 13, foot - 39 + dy, 24, '#ffb45e', 0.25); drawHalo(mx + d * 32, foot - 39 + dy, 24, '#ffb45e', 0.25); }
  if (t.t0 < 3) for (var i = 0; i < 3; i++) { var q = (t.t0 * 14 + i * 7) % 21; thR(q > 13 ? '#5c6078' : '#8c90a0', mx + d * 22 + Math.round(Math.sin(q * 0.4 + i) * 3), foot - 52 + dy - Math.round(q), q > 13 ? 2 : 4, q > 13 ? 2 : 4); }
}

// --- the window with the shadow ----------------------------------------------------
// It hangs on the wall behind him and plays one short scene when he comes by. Fast enough for somebody at a run; for somebody who
// dawdles the shadow keeps pace until he is nearly under it.
// s0: 0 waiting, 1 he walks in and keeps up, 2 he looks out between the slats, 3 his act, 4 over. t0 the clock of that, t1 of the whole.
// v0 the shadow's middle (px from the left edge of the glass), v1 how fast it goes, n0 which way it looks, t2 the glass rattles,
// s1 the light: 1 on, 0 off. n1 how far the knocked thing has come down, 0 to 1, s2 what has been done already.
var LOOK13 = { peek: 0.55, ring: [0.3, 0.32, 0.62, 0] };        // how long he looks; and when in his act it happens
function lookNear(t) { return Math.abs(P.x + P.w * 0.5 - t.x - t.w * 0.5); }
function lookGo(t, s) { t.s0 = s; t.t0 = 0; }
var TH_LOOKOUT = thingKind({
  id: 'lookout', name: "The Postmaster's window", w: 6, h: 4, behind: true, sends: true, alters: false,
  tip: 'A lit office window on the wall behind. When he comes near, the Postmaster\'s shadow walks along with him, looks out between the slats and does what its scene says. Scenes 1 and 2 ring the link. Never in his way, never hurts. Once each; back at a flag it is as before.',
  props: {
    scene: { def: 0, min: 0, max: 3, step: 1, name: 'Scene (0 light out, 1 whistle, 2 fist, 3 nobody there)' },
    near: { def: 14, min: 4, max: 30, step: 1, name: 'Starts when he is this near (tiles)' }
  },
  reset: function (t) { t.s0 = 0; t.s1 = 1; t.s2 = 0; t.t0 = t.t1 = t.t2 = 0; t.v0 = -60; t.v1 = 0; t.n0 = 1; t.n1 = 0; t.on = false; },
  respawn: function (t) { t.def.reset(t); },
  mail: function (t, m) {                                      // a letter hits the glass and flies on: whoever is behind it starts
    if (t.t2 <= 0 && m.x > t.x + 14 && m.x < t.x + t.w - 14 && m.y > t.y + 14 && m.y < t.y + t.h - 14) { t.t2 = 0.4; sfx('w01.slat', m.x, m.y); }
    return false;
  },
  step: function (t, dt) {
    var px = P.x + P.w * 0.5 - t.x, far = lookNear(t), sc = t.num.scene | 0, q;
    if (t.t2 > 0) t.t2 -= dt;
    if (t.s0 === 0) {
      if (far > t.num.near * TS || Math.abs(P.y + P.h * 0.5 - t.y - t.h * 0.5) > TS * 14) return;
      lookGo(t, sc === 3 ? 3 : 1); t.v0 = px < t.w * 0.5 ? -50 : t.w + 50; if (sc === 3) thingSfx(t, 'door');
      return;
    }
    if (t.s0 === 4 && t.t0 > 3 && t.t1 > 12) return;
    t.t0 += dt; t.t1 += dt;
    if (t.s0 === 1) {
      var want = Math.max(48, Math.min(t.w - (sc === 2 ? 98 : 48), t.w * 0.5 + (px - t.w * 0.5) * 0.4)), v = Math.max(-420, Math.min(420, (want - t.v0) * 7));
      t.v0 += v * dt; t.v1 += Math.abs(v) * dt; if (Math.abs(v) > 12) t.n0 = v > 0 ? 1 : -1;
      if (Math.floor(t.v1 / 34) !== t.s2) { t.s2 = Math.floor(t.v1 / 34); thingSfx(t, 'w01.step13'); }
      if (t.t0 > 0.45 && far < TS * 9 || t.t0 > 6) { lookGo(t, 2); t.n0 = px > t.v0 ? 1 : -1; thingSfx(t, 'w01.slat'); }
    } else if (t.s0 === 2) {
      t.n0 = px > t.v0 ? 1 : -1;
      if (sc === 2) t.v0 = approach(t.v0, t.w - 98, 160 * dt);
      if (t.t0 >= LOOK13.peek) { lookGo(t, 3); t.s2 = 0; if (sc) thingSfx(t, 'w01.slat'); if (sc === 2) thingSfx(t, 'w01.hmpf'); }
    } else if (t.s0 === 3 && sc < 3) {
      if (!t.s2 && t.t0 >= LOOK13.ring[sc]) {
        t.s2 = 1; t.on = true;
        if (sc === 0) { t.s1 = 0; thingSfx(t, 'w01.cord'); }
        else { thingSfx(t, sc === 1 ? 'w01.whistle13' : 'w01.topple'); if (sc === 2) { feelShake(0.12); t.t2 = 0.4; } thingSignal(t.link, true); }
      }
      if (sc === 2 && t.t0 > 0.42) t.n1 = Math.min(1, t.n1 + dt / 0.2);
      q = sc === 0 ? 1.6 : sc === 1 ? 1.15 : 1.9;
      if (t.t0 > q) lookGo(t, 4);
    } else if (t.s0 === 4 && sc === 1 && t.t0 < 2.5) { t.v0 += 150 * t.n0 * dt; t.v1 += 150 * dt; }                    // the whistle put away, he goes
  },
  draw: function (t, cx, cy) { lookDraw(t, cx, cy); }
});
sprAdd([
  { sheet: 'w01-lookout.png', clip: 'lookout.lit', x: 0, y: 0, w: 172, h: 102, frames: 1, ox: 0, oy: 0 }, { sheet: 'w01-lookout.png', clip: 'lookout.dark', x: 174, y: 0, w: 172, h: 102, frames: 1, ox: 0, oy: 0 },
  { sheet: 'w01-lookout.png', clip: 'lookout.office', x: 348, y: 0, w: 172, h: 102, frames: 1, ox: 0, oy: 0 }, { sheet: 'w01-lookout.png', clip: 'lookout.frame', x: 0, y: 104, w: 192, h: 128, frames: 1, ox: 0, oy: 0 },
  { sheet: 'w01-lookout.png', clip: 'lookout.walk', x: 0, y: 272, w: 124, h: 102, frames: 5, ox: 56, oy: 0 }, { sheet: 'w01-lookout.png', clip: 'lookout.act', x: 0, y: 376, w: 124, h: 102, frames: 5, ox: 56, oy: 0 },
  { sheet: 'w01-lookout.png', clip: 'lookout.oh', x: 0, y: 480, w: 124, h: 102, frames: 1, ox: 56, oy: 0 },
  { sheet: 'w01-lookout.png', clip: 'lookout.slit', x: 196, y: 104, w: 58, h: 28, frames: 4, ox: 28, oy: 13 }, { sheet: 'w01-lookout.png', clip: 'lookout.eyes', x: 196, y: 134, w: 58, h: 28, frames: 3, ox: 28, oy: 13 },
  { sheet: 'w01-lookout.png', clip: 'lookout.chair', x: 196, y: 166, w: 46, h: 62, frames: 4, ox: 22, oy: 61 },
  { sheet: 'w01-lookout.png', clip: 'lookout.cup', x: 384, y: 166, w: 40, h: 102, frames: 1, ox: 20, oy: 0 }, { sheet: 'w01-lookout.png', clip: 'lookout.shelf', x: 426, y: 166, w: 44, h: 102, frames: 1, ox: 22, oy: 0 }
]);
// The light behind the blind is a light: it does not turn blue with the hall. A shadow may only move up and down by whole slats (6 px).
function lookDraw(t, cx, cy) {
  var x = Math.round(t.x - cx) + (t.t2 > 0 ? (Math.floor(t.t2 * 40) & 1) * 2 - 1 : 0), y = Math.round(t.y - cy), gx = x + 10, gy = y + 10, sc = t.num.scene | 0, was = SPR.tint;
  var mx = gx + Math.round(t.v0 - 10), left = t.n0 < 0, px = P.x + P.w * 0.5 - t.x - t.v0, look = px < -90 ? 0 : px > 90 ? 2 : 1, k, q, i;
  if (sc === 3 || t.s1) SPR.tint = null;
  bx.save(); bx.beginPath(); bx.rect(gx, gy, 172, 102); bx.clip();
  if (sc === 3) {
    sprDraw(bx, 'lookout.office', 0, gx, gy);
    k = t.s0 ? 15 * (1 - Math.exp(-t.t1 * 0.75)) : 0; q = Math.floor(k) % 6;                                  // the chair he has just jumped out of
    sprDraw(bx, 'lookout.chair', [0, 1, 2, 3, 0, 1][q], gx + 82, gy + 101, q > 2);
    for (i = 0; i < 4; i++) { k = (Things.now * 9 + i * 6) % 24; thR(k > 15 ? '#e4b478' : '#fff4dc', gx + 116 + Math.round(Math.sin(k * 0.4 + i) * 2), gy + 69 - Math.round(k), k > 15 ? 1 : 2, 2); }
    k = t.s0 ? Math.round(Math.sin(t.t1 * 7) * 7 * Math.exp(-t.t1 * 0.8)) : 0;                                  // and the cord still swings
    for (i = 0; i < 26; i++) thR('#20141c', gx + 16 + Math.round(k * i * i / 676), gy + 10 + i, 1, 1); thR('#dc9830', gx + 14 + k, gy + 36, 5, 5);
  } else if (!t.s1) {
    sprDraw(bx, 'lookout.dark', 0, gx, gy);
    if (t.s0 === 3 && t.t0 > 0.45 && t.t0 < 1.35) sprDraw(bx, 'lookout.eyes', t.t0 < 0.52 || t.t0 > 1.28 || t.t0 > 0.86 && t.t0 < 0.95 ? 2 : look ? 1 : 0, mx, gy + 35);       // but he is still there
  } else {
    sprDraw(bx, 'lookout.lit', 0, gx, gy);
    if (sc === 2) { sprDraw(bx, 'lookout.shelf', 0, gx + 146, gy); if (t.n1 < 1) sprDraw(bx, 'lookout.cup', 0, gx + 146 + Math.round(t.n1 * 9), gy + Math.floor(t.n1 * t.n1 * 13) * 6); }
    if (t.s0 === 1 || t.s0 === 4 && sc === 1) sprDraw(bx, 'lookout.walk', Math.floor(t.v1 / 17) % 4, mx, gy, left);
    else if (t.s0 === 2) { sprDraw(bx, 'lookout.walk', 4, mx, gy); sprDraw(bx, 'lookout.slit', t.t0 < 0.06 || t.t0 > 0.3 && t.t0 < 0.36 ? 3 : look, mx, gy + 35); }
    else if (t.s0 === 3) {
      q = sc === 0 ? 2 : sc === 1 ? t.t0 < 0.3 ? 0 : 1 : t.t0 < 0.62 ? 3 + (Math.floor(t.t0 * 10) & 1) : 9;
      if (q === 9) sprDraw(bx, 'lookout.oh', 0, mx, gy); else sprDraw(bx, 'lookout.act', q, mx, gy, left && sc !== 2);
      if (q === 1) for (i = 0; i < 3; i++) {                                                                          // how shrill it is
        k = 12 + (Math.floor(t.t0 * 14) + i * 3) % 9 * 3; var hx = mx + t.n0 * (46 + k);
        thR('#5c3032', hx, gy + 40 - k * 0.5, 2, k); thR('#5c3032', hx - t.n0 * 2, gy + 38 - k * 0.5, 2, 3); thR('#5c3032', hx - t.n0 * 2, gy + 39 + k * 0.5, 2, 3);
      }
    } else if (t.s0 === 4 && sc === 2 && t.t0 < 1.4) sprDraw(bx, 'lookout.oh', 0, mx, gy + Math.floor(t.t0 * 13) * 6);      // down he goes to pick it up
  }
  bx.restore();
  SPR.tint = was;
  sprDraw(bx, 'lookout.frame', 0, x, y);
  if (sc === 3 || t.s1) drawHalo(x + 96, y + 66, 150, '#ff9c3e', t.t2 > 0 && Math.floor(t.t2 * 30) & 1 ? 0.12 : 0.24);
}

// --- the swing door ---------------------------------------------------------------
// Whoever the level puts inside its box is not there until its link rings. s0: 0 shut, 1 open. v0 how far the leaves stand open, v1 their
// speed (a spring that comes to rest open), t1 a knock from inside or out, t0 since when it is open.
function hatchHas(t, f) { var m = f.homeX + f.w * 0.5; return !f.def.boss && !f.summoned && m > t.x - 4 && m < t.x + t.w + 4 && Math.abs(f.homeY + f.h - t.y - t.h) < TS; }
var TH_HATCH13 = thingKind({
  id: 'hatch13', name: 'Swing door', w: 3, h: 3, behind: true, link: 1,
  tip: 'A shut swing door with light in its cracks. Put enemies on the floor inside its box: they are not there until its link rings, then the leaves fly open and they come out one after the other. Afterwards it stays open and is in nobody\'s way.',
  reset: function (t) { t.s0 = 0; t.v0 = t.v1 = t.t0 = t.t1 = 0; t.t2 = 2; t.n0 = 0; t.on = false; },
  // Near enough to see it, it stays as he left it, like the enemies (foesRespawned).
  respawn: function (t) { if (Math.abs(t.x + t.w * 0.5 - P.x - P.w * 0.5) >= TS * 20) t.def.reset(t); },
  signal: function (t, on) {
    if (!on || t.s0) return;
    var i, f, k = 0;
    t.s0 = 1; t.on = true; t.v1 = 9; thingSfx(t, 'w01.hatch'); feelShake(0.18);
    fxCloud(t.x + 10, t.y + t.h, -1, 3); fxCloud(t.x + t.w - 10, t.y + t.h, 1, 3);
    for (i = 0; i < Foes.n; i++) {
      f = Foes.a[i]; if (!hatchHas(t, f)) continue;
      foeRevive(f); f.awake = f.seen = true; f.forgetT = TUNE.dogForget; f.facing = P.x + P.w * 0.5 > f.x + f.w * 0.5 ? 1 : -1;
      f.holdT = 0.35 + 0.4 * k++; f.safeT = f.holdT;
    }
  },
  mail: function (t) { if (!t.s0 && t.t1 <= 0) { t.t1 = 0.3; thingSfx(t, 'w01.flap13'); } return false; },
  step: function (t, dt) {
    if (t.t1 > 0) t.t1 -= dt;
    if (!t.s0) {
      var any = 0;
      for (var i = 0; i < Foes.n; i++) { var f = Foes.a[i]; if (!hatchHas(t, f)) continue; any++; if (f.alive) { f.alive = false; f.dieT = 0; f.deadT = 1e9; } }
      t.n0 = any;
      if (any && Math.abs(P.x - t.x) < TS * 12 && (t.t2 -= dt) <= 0) { t.t2 = 1.7; t.t1 = 0.22; thingSfx(t, 'w01.flap13'); }      // somebody in there leans against it
      return;
    }
    t.t0 += dt;
    var was = t.v1;
    t.v1 += ((1 - t.v0) * 90 - t.v1 * 3.2) * dt; t.v0 += t.v1 * dt;
    if (t.v0 > 1.3) { t.v0 = 1.3; t.v1 = -t.v1 * 0.5; }
    if (was > 0 !== t.v1 > 0 && t.t0 < 1.6) thingSfx(t, 'w01.flap13');
  },
  draw: function (t, cx, cy) { hatchDraw(t, cx, cy); }
});
sprAdd([
  { sheet: 'w01-lookout-door.png', clip: 'hatch13.frame', x: 0, y: 0, w: 116, h: 110, frames: 1, ox: 58, oy: 110 }, { sheet: 'w01-lookout-door.png', clip: 'hatch13.lamp', x: 118, y: 0, w: 22, h: 14, frames: 2, ox: 10, oy: 14 },
  { sheet: 'w01-lookout-door.png', clip: 'hatch13.leaf', x: 0, y: 112, w: 54, h: 106, frames: 5, ox: 49, oy: 101 }
]);
function hatchDraw(t, cx, cy) {
  var mx = Math.round(t.x + t.w * 0.5 - cx), foot = Math.round(t.y + t.h - cy), k = Math.max(0, t.v0), was = SPR.tint, i, lit = t.s0 && t.t0 < 1.8 && Math.floor(t.t0 * 8) & 1;
  sprDraw(bx, 'hatch13.frame', 0, mx, foot);
  SPR.tint = null;                                               // in there the light is on
  bx.save(); bx.beginPath(); bx.rect(mx - 48, foot - 96, 96, 96); bx.clip(); sprDraw(bx, 'hatch13.frame', 0, mx, foot); bx.restore();
  sprDraw(bx, 'hatch13.lamp', lit ? 1 : 0, mx, foot - 107);
  SPR.tint = was;
  var push = !t.s0 && t.t1 > 0 ? Math.floor(t.t1 * 30) & 1 : 0, n = t.s0 ? Math.min(4, Math.round(k * 4)) : 0;
  sprDraw(bx, 'hatch13.leaf', n, mx - 0 - (n ? 0 : push), foot, false); sprDraw(bx, 'hatch13.leaf', n, mx + (n ? 0 : push), foot, true);
  if (!t.s0) {
    thR('#ffe098', mx - 46, foot - 1, 92, 1);                    // light under it
    if (t.n0 && t.t2 < 1.1) for (i = 0; i < 2; i++) thR('#20141c', mx - 28 + i * 7, foot - 68, 3, t.t2 < 0.1 || t.t2 > 1.02 ? 1 : 5);       // and somebody looking out
    drawHalo(mx - 25, foot - 70, 26, '#ffb45e', 0.35); drawHalo(mx + 25, foot - 70, 26, '#ffb45e', 0.35);
  } else drawHalo(mx, foot - 40, 110, '#ffa04a', 0.3 * Math.min(1, k));
  if (lit) drawHalo(mx, foot - 114, 30, '#ff5030', 0.8);
}

// --- the flat cart ------------------------------------------------------------------
// v0 how fast it rolls, v1 the road its castors have done, t1 it shakes. It keeps to its floor: a wall or an edge stops it.
function cartFree(t, d, by) {
  var x = d > 0 ? t.x + t.w + by : t.x - by, c = Math.floor(x / TS), foot = t.y + t.h, v = tileAt(Math.floor((x - d * 14) / TS), Math.floor((foot + 4) / TS));
  return !isBlocking(tileAt(c, Math.floor((foot - 6) / TS))) && !isBlocking(tileAt(c, Math.floor((t.y + 4) / TS))) && (isBlocking(v) || v === ONEWAY);
}
var TH_TROLLEY13 = thingKind({
  id: 'trolley13', name: 'Flat cart', w: 4, h: 1, stretch: '',
  tip: 'A flat hand cart on four castors. Whoever runs or jumps on to it with speed rolls off with it, about 14 tiles at a full run, slower and slower. A letter gives it a push. It knocks over who stands in its way.',
  props: { roll: { def: 14, min: 3, max: 30, step: 1, name: 'Rolls this far at a full run (tiles)' } },
  reset: function (t) { t.v0 = t.v1 = t.t1 = t.t0 = 0; t.x = t.px = t.homeX; t.y = t.py = t.homeY; },
  respawn: function (t) { if (Math.abs(t.homeX - P.x) >= TS * 20 || !t.rider) t.def.reset(t); },
  land: function (t, e, speed) {
    if (e !== P) return;
    t.t1 = 0.2; thingSfx(t, 'w01.clang'); fxDust(P.x + P.w * 0.5, t.y, 0, 3);
    if (Math.abs(e.vx) < 120) return;
    var v = Math.max(-1, Math.min(1, e.vx / TUNE.maxRun)) * Math.sqrt(2 * 205 * t.num.roll * TS);
    if (Math.abs(v) < Math.abs(t.v0) && v * t.v0 > 0) return;
    e.vx = 0; t.v0 = v;                                          // the speed goes into the cart, and he stands on it
  },
  mail: function (t, m) { if (Math.abs(t.v0) > 160) return false; t.v0 += (m.vx > 0 ? 1 : -1) * 150; t.t1 = 0.12; sfx('w01.clang', m.x, m.y); puff(m.x, m.y, m.vx > 0 ? -80 : 80, -40, 3, '#c4ced8'); return true; },
  step: function (t, dt) {
    if (t.t1 > 0) t.t1 -= dt;
    // Run into at speed, it takes him along: one step up, without breaking his stride.
    if (!t.v0 && P.grounded && !P.crouch && Math.abs(P.vx) > 200 && Math.abs(P.y + P.h - t.y - t.h) < 3) {
      var into = P.vx > 0 ? P.x + P.w - t.x : t.x + t.w - P.x;
      if (into > 2 && into < 34 && !blockedBox(P.x, t.y - P.h, P.w, P.h)) { P.y = t.y - P.h; P.vy = 0; moveEntity(P, P.vx > 0 ? 14 : -14, 0); }
    }
    if (!t.v0) return;
    var d = t.v0 > 0 ? 1 : -1, go = t.v0 * dt, i, f;
    if (!cartFree(t, d, Math.abs(go) + 1)) {
      if (Math.abs(t.v0) > 90) { thingSfx(t, 'w01.bump'); fxSpark(d > 0 ? t.x + t.w : t.x, t.y + 14, -d, 5); feelShake(0.15);
        if (t.rider) { playerUnride(); P.grounded = false; P.vy = -430; P.vx = d * 330; } }       // the cart stays, he does not
      t.v0 = Math.abs(t.v0) > 90 && cartFree(t, -d, 3) ? -t.v0 * 0.18 : 0; return;
    }
    // Who leans into it while it rolls rides at its front end; a jump takes him off.
    if (t.rider && P.vx * d > 0 && Math.abs(t.v0) > 120) { i = d > 0 ? t.x + t.w - P.w - 10 : t.x + 10; if ((P.x - i) * d >= -4) P.vx = 0; }
    t.x += go; t.v1 += go;
    if (Math.floor(t.v1 / 30) !== Math.floor((t.v1 - go) / 30)) thingSfx(t, 'w01.castor');
    if (Math.abs(t.v0) > 170) for (i = 0; i < Foes.n; i++) {
      f = Foes.a[i];
      if (!f.alive || f.def.boss || f.safeT > 0 || f.x + f.w < t.x || f.x > t.x + t.w + (t.rider ? 14 : 0) || f.y + f.h < t.y + (t.rider ? -46 : 6) || f.y > t.y + t.h) continue;
      f.safeT = 0.6; fxStar(f.x + f.w * 0.5, f.y + 10, 5); foeHurt(f, 3, d, 'blast'); if (f.alive && !f.def.heavy) { f.vy = -300; f.vx = d * 260; f.grounded = false; }
      t.v0 *= f.def.heavy ? -0.3 : 0.95; if (f.def.heavy) return;
    }
    t.v0 = approach(t.v0, 0, 205 * dt);
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  draw: function (t, cx, cy) { cartDraw(t, cx, cy); }
});
sprAdd([{ sheet: 'w01-forklift-cart.png', clip: 'trolley13.cart', x: 0, y: 0, w: 136, h: 84, frames: 4, ox: 4, oy: 82 }]);
function cartDraw(t, cx, cy) {
  sprDraw(bx, 'trolley13.cart', ((Math.floor(t.v1 / 2.4) % 4) + 4) % 4, Math.round(t.x - cx) + (t.t1 > 0 && !t.rider ? (Math.floor(t.t1 * 40) & 1) : 0), Math.round(t.y + t.h - cy), false);
}
