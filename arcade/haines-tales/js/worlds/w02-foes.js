'use strict';
// World 2, High Street. The five enemies of this world, each one question:
//
//   WINDER    winds the awning in.                    Go now, or wait? A letter makes him drop the crank.
//   TROLLEY   a train that gets longer.               How long is it now? A letter takes the last one off.
//   PIGEON    a flock that comes down where you were. Can I leave this spot?
//   MARSHAL   a rope across the street, low or high.  Over, or under? The glove says which.
//   SNATCHER  takes what you carry, and runs.         Is it worth chasing?

// --- shared ------------------------------------------------------------------
// Holds a painted clip still at a point of it, 0 to 1, so a finer sheet with more frames shows the same moment.
function w2Pose(f, clip, k) {
  var c = SPR.clips[clip];
  if (!f.anim) f.anim = animMake();
  animPlay(f.anim, clip);
  if (c) f.anim.t = (Math.min(c.frames - 1, Math.floor(k * c.frames)) + 0.5) / c.fps;
  f.rate = 0;
  return clip;
}
// Plays a clip once through in `secs`.
function w2Fit(f, clip, secs) { var c = SPR.clips[clip]; if (c) f.rate = c.frames / c.fps / secs; return clip; }
function w2Mid(e) { return e.x + e.w * 0.5; }
function w2Near(f, tiles, rows) { return Math.abs(w2Mid(P) - w2Mid(f)) < tiles * TS && Math.abs(P.y + P.h - f.y - f.h) < rows * TS; }
// The first footing at or under a point, within `reach` px: ground, a ledge or a moving part. -1: none.
function w2Floor(x, y, reach) {
  var best = surfaceBelow(x, y, reach), tx = Math.floor(x / TS);
  for (var ty = Math.max(0, Math.ceil(y / TS - 0.01)); ty * TS <= y + reach && ty < World.h; ty++) {
    var v = tileAt(tx, ty);
    if ((isBlocking(v) || v === ONEWAY) && !isBlocking(tileAt(tx, ty - 1))) return best < 0 ? ty * TS : Math.min(best, ty * TS);
  }
  return best;
}
// Is there something to walk on `ahead` px in front of it?
function w2Edge(f, dir, ahead) { return w2Floor((dir > 0 ? f.x + f.w : f.x) + dir * ahead, f.y + f.h - 4, TS * 1.2) < 0; }
function w2Turn(f) { f.facing = w2Mid(P) >= w2Mid(f) ? 1 : -1; }
// Out of breath: the open moment looks the same on all five.
function w2Pant(f) { if (f.age % 16 === 0) puff(w2Mid(f) + f.facing * f.w * 0.5, f.y + f.h * 0.3, f.facing * 50, -30, 2, '#ffffff'); }

w2Sfx('clang', 0.30, 1, function (t, B) { tone('square', 880, 610, 0.10, 0.09, t, B); tone('triangle', 1470, 1180, 0.22, 0.13, t, B); hiss('bandpass', 3400, 1800, 3, 0.06, 0.24, t, B); tone('triangle', 1180, 990, 0.12, 0.08, t + 0.12, B); });
w2Sfx('rattle', 0.22, 1, function (t, B) { for (var i = 0; i < 4; i++) hiss('bandpass', 2600 + i * 300, 1900, 6, 0.03, 0.16, t + i * 0.04, B); });
w2Sfx('hook', 0.24, 1, function (t, B) { hiss('bandpass', 2900, 1500, 3, 0.05, 0.30, t, B); tone('square', 320, 260, 0.07, 0.10, t, B); tone('square', 480, 440, 0.09, 0.10, t + 0.09, B); });
w2Sfx('flap', 0.34, 1, function (t, B) { for (var i = 0; i < 5; i++) hiss('lowpass', 1100 + i * 160, 380, 1, 0.05, 0.20, t + i * 0.055, B); });
w2Sfx('coo', 0.30, 1, function (t, B) { tone('sine', 420, 520, 0.09, 0.13, t, B); tone('sine', 520, 380, 0.18, 0.14, t + 0.09, B); });
w2Sfx('swoop', 0.29, 1, function (t, B) { hiss('bandpass', 2600, 700, 2, 0.22, 0.24, t, B); });
w2Sfx('rope', 0.26, 1, function (t, B) { tone('sine', 190, 90, 0.10, 0.36, t, B); hiss('lowpass', 1500, 400, 1, 0.06, 0.26, t, B); tone('triangle', 1250, 1240, 0.16, 0.08, t + 0.05, B); });
w2Sfx('trip', 0.28, 0, function (t, B) { tone('triangle', 260, 520, 0.10, 0.20, t, B); tone('triangle', 520, 170, 0.16, 0.18, t + 0.10, B); });
w2Sfx('hehe', 0.34, 1, function (t, B) { for (var i = 0; i < 4; i++) tone('square', 760 - i * 40, 620 - i * 40, 0.05, 0.05, t + i * 0.08, B); });
w2Sfx('snatch', 0.22, 0, function (t, B) { hiss('bandpass', 900, 3800, 2, 0.12, 0.26, t, B); tone('square', 640, 980, 0.08, 0.08, t + 0.10, B); });
w2Sfx('drop', 0.30, 0, function (t, B) { tone('triangle', 523, 523, 0.07, 0.16, t, B); tone('triangle', 784, 784, 0.07, 0.16, t + 0.07, B); tone('triangle', 1046, 1040, 0.15, 0.16, t + 0.14, B); });

// ===========================================================================
// THE AWNING WINDER.  s0: 0 pottering, 1 cranking, 2 holding it shut, 3 out of breath, 4 swinging the crank
//                     n1: which awning he has, its place in Things plus one.  t0: how long is left
// ===========================================================================
function winderAwning(f) {
  var t = f.n1 > 0 && f.n1 <= Things.n ? Things.a[f.n1 - 1] : null;
  return t && t.kind === TH_WINDAWNING ? t : null;
}
function winderDrop(f) {
  var t = winderAwning(f);
  if (t) awnSpring(t);
  foeSound(f, 'w02.clang'); fxSpark(w2Mid(f) + f.facing * 14, f.y + f.h * 0.6, 0, 6); fxChips(w2Mid(f) + f.facing * 14, f.y + f.h * 0.6, 3, W2.stoneL);
  f.s0 = 3; f.t0 = f.num.rest + 0.4; f.n1 = 0;
}
function stepWinder(f, dt) {
  var t = winderAwning(f), home = f.homeX + f.w * 0.5, n = f.num;
  if (f.vt > 0) f.vt -= dt;
  if (f.s0 === 0) {
    if (f.t0 > 0) f.t0 -= dt;
    // Two steps this way and two steps that, always at his post, with an eye on the street.
    if (f.grounded) f.vx = f.facing * 24;
    if ((w2Mid(f) - home) * f.facing > TS * 0.8 || f.hitX || w2Edge(f, f.facing, 6)) f.facing = -f.facing;
    if (f.t0 <= 0 && f.grounded && w2Near(f, n.near, 9)) {
      t = awnNear(home, f.homeY - TS, f.leash || n.reach * TS);
      if (t ? t.n1 === 0 : w2Near(f, 3.5, 2)) { f.n1 = t ? Things.a.indexOf(t) + 1 : 0; f.s0 = 1; w2Turn(f); }
    }
  } else if (f.s0 === 1) {
    f.vx = 0;
    var on = foeTell(f, n.tell);
    if (t) awnWind(t, on ? (1 - f.tellT / f.tellDur) * W2_SHUT * 0.97 : 1, f);
    if (f.vt <= 0) { foeSound(f, 'w02.crank'); f.vt = 0.15; }
    if (!on) { f.s0 = t ? 2 : 4; f.t0 = t ? n.shut : 0.8; f.vt = 0; }
  } else if (f.s0 === 2) {
    // Leaning on it. The last half second he slips, and the roller jumps: it is about to come out.
    f.vx = 0; f.t0 -= dt;
    if (t) awnWind(t, f.t0 < 0.5 ? 0.86 + 0.14 * Math.abs(Math.sin(f.t0 * 22)) : 1, f);
    if (f.t0 < 0.5 && f.vt <= 0) { foeSound(f, 'w02.crank'); f.vt = 0.16; }
    if (f.t0 <= 0) { f.s0 = 3; f.t0 = n.rest; f.n1 = 0; }
  } else if (f.s0 === 4) {
    f.t0 -= dt; f.vx = w2Edge(f, f.facing, 8) ? 0 : f.facing * 90;
    if (f.vt <= 0) { foeSound(f, 'w02.crank'); f.vt = 0.12; }
    if (f.t0 <= 0) { f.s0 = 3; f.t0 = n.rest; }
  } else {
    f.vx = 0; f.t0 -= dt; w2Pant(f);
    if (f.t0 <= 0) { f.s0 = 0; f.t0 = n.open; }
  }
  // The crank itself, going round in front of him.
  if ((f.s0 === 1 && f.tellT < f.tellDur * 0.7) || f.s0 === 4) {
    var cx = w2Mid(f) + f.facing * 26, cy = f.y + f.h * 0.62;
    w2Each(function () { if (P.x < cx + 12 && P.x + P.w > cx - 12 && P.y < cy + 16 && P.y + P.h > cy - 16) playerHurt(f.def.touch, f.facing); });
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
var FOE_WINDER = foeKind({
  id: 'winder', name: 'AWNING WINDER', w: 1.25, h: 2.1, hp: 3, touch: 12, score: 100, col: '#d85040',
  num: { near: 9, reach: 9, tell: 1, shut: 2.5, rest: 1, open: 1.6 },
  step: stepWinder,
  hit: function (f, how) { if (f.s0 === 1 || f.s0 === 2 || f.s0 === 4) { winderDrop(f); if (how !== 'stomp') f.stunT = 0.9; } },
  dead: function (f) { var t = winderAwning(f); if (t) awnSpring(t); },
  anim: function (f) {
    if (foeOuch(f)) return 'winder.hurt';
    if (f.s0 === 1) return w2Pose(f, 'winder.wind', ((f.tellDur - f.tellT) * (f.tellT < 0.5 ? 3.4 : 2.4)) % 1);
    if (f.s0 === 4) return w2Pose(f, 'winder.wind', (f.age / 60 * 4) % 1);
    if (f.s0 === 2) return w2Pose(f, 'winder.wind', f.t0 < 0.5 && (f.age >> 2 & 1) ? 0.5 : 0.7);
    if (f.s0 === 3) return w2Pose(f, 'winder.wind', (f.age >> 4) & 1 ? 0.99 : 0.1);
    f.rate = 0.55; return 'winder.move';
  },
  draw: function (f, cx, cy) {
    var x = Math.round(w2Mid(f) - cx), y = Math.round(f.y + f.h - cy), d = f.facing;
    thR(W2_INK, x - 20, y - 50, 40, 46); for (var i = 0; i < 4; i++) { thR(foeCol(f, i & 1 ? W2.creamL : W2.red), x - 18 + i * 9, y - 48, 9, 42); }
    w2Disc(x, y - 56, 14, '#f0b088', '#ffd0a8'); thR(W2_INK, x - 16, y - 54, 32, 6); thR(W2_INK, x + d * 5 - 2, y - 62, 4, 4);
    thR(W2_INK, x - 14, y - 6, 10, 6); thR(W2_INK, x + 4, y - 6, 10, 6);
    var a = f.s0 === 1 || f.s0 === 4 ? f.age * 0.5 : -0.8; for (i = 0; i < 12; i++) thR(W2.stoneL, x + d * 14 + Math.round(Math.cos(a) * i * 2), y - 34 + Math.round(Math.sin(a) * i * 2), 4, 4);
  }
});

// ===========================================================================
// THE TROLLEY TRAIN.  n0: how many.  n1: the clock for the next one.  s0: 0 rolling, 1 rearing up, 2 charging, 3 dazed
// ===========================================================================
var TROLLEY_CAR = 34;                                    // px each one behind the first sticks out: they nest
function trolleyFloorBehind(f) {
  var x = f.facing > 0 ? f.x - TROLLEY_CAR : f.x + f.w;
  return !blockedBox(x, f.y, TROLLEY_CAR, f.h - 4) && w2Floor(x + TROLLEY_CAR * 0.5, f.y + f.h - 4, TS) >= 0;
}
function trolleyAdd(f) {
  if (f.n0 >= f.num.max || !trolleyFloorBehind(f)) return false;
  if (f.facing > 0) f.x -= TROLLEY_CAR;
  f.n0++; f.w += TROLLEY_CAR; f.t2 = 0.25;
  var x = f.facing > 0 ? f.x : f.x + f.w;
  foeSound(f, 'w02.hook'); fxSpark(x + f.facing * 20, f.y + f.h * 0.5, -f.facing, 6); fxCloud(x, f.y + f.h, -f.facing, 3);
  return true;
}
function trolleyOff(f, dirX) {
  var x = f.facing > 0 ? f.x + 20 : f.x + f.w - 20;
  f.n0--; f.w -= TROLLEY_CAR; if (f.facing > 0) f.x += TROLLEY_CAR;
  f.hurtT = 0.12; f.n1 = 0;
  foeSound(f, 'w02.clang'); fxSpark(x, f.y + f.h * 0.4, dirX, 8); feelHit(0.2, x, f.y + f.h * 0.5);
  w2Bit(f, x, f.y + f.h, dirX * 170 - f.facing * 60, -340);
}
// A trolley that has come loose: it tumbles off, touches nobody, and is gone.
var W2_BIT = { dmg: 0, r: 0, life: 0.9, g: 1500, thru: true, draw: function (s, cx, cy) {
  bx.save(); bx.translate(Math.round(s.x - cx), Math.round(s.y - cy) - 20); bx.rotate(Math.round(s.spin * 0.9 / 0.4) * 0.4 * (s.vx < 0 ? -1 : 1)); w2TrolleyDraw(0, 24, 1, 2, null, 0, false); bx.restore();
} };
function w2Bit(f, x, y, vx, vy) { var s = shotFire(x, y, vx, vy, 2, W2_BIT); if (s) s.sent = false; }

function stepTrolley(f, dt) {
  var n = f.num, d = f.facing, i;
  if (f.t1 > 0) f.t1 -= dt;
  if (f.t2 > 0) f.t2 -= dt;
  if (f.vt > 0) f.vt -= dt;
  if (f.s0 === 0) {
    if (f.grounded) {
      if (f.hitX === d || (w2Edge(f, d, 4) && !f.ride)) { d = f.facing = -d; f.hitX = 0; foeSound(f, 'w02.rattle'); f.t1 = Math.max(f.t1, 0.4); }
      f.vx = d * n.speed;
      if (f.vt <= 0 && w2Near(f, 14, 8)) { foeSound(f, 'w02.rattle'); f.vt = 0.9; }
      // One more every five seconds, or at once from a parked one.
      f.n1 += dt;
      if (f.n1 > n.hook && trolleyAdd(f)) f.n1 = 0;
      for (i = 0; i < Things.n; i++) {
        var t = Things.a[i];
        if (t.kind === TH_SPARE && !t.s0 && f.x < t.x + t.w * 0.7 && f.x + f.w > t.x + t.w * 0.3 && Math.abs(t.y + t.h - f.y - f.h) < 8 && f.n0 < n.max && trolleyAdd(f)) { t.s0 = 1; f.n1 = 0; }
      }
      var gap = (w2Mid(P) - w2Mid(f)) * d - f.w * 0.5;
      if (f.t1 <= 0 && gap > TS && gap < n.see * TS && Math.abs(P.y + P.h - f.y - f.h) < TS * 2.2) f.s0 = 1;
    }
  } else if (f.s0 === 1) {
    f.vx = 0;
    if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = n.go; foeSound(f, 'w02.rattle'); fxDust(d > 0 ? f.x : f.x + f.w, f.y + f.h, -d, 8); }
  } else if (f.s0 === 2) {
    f.t0 -= dt; f.vx = d * n.charge;
    if (f.vt <= 0) { foeSound(f, 'w02.rattle'); f.vt = 0.2; fxDust(d > 0 ? f.x : f.x + f.w, f.y + f.h, -d, 2); }
    var crash = f.hitX === d;
    if (crash) { foeSound(f, 'w02.clang'); feelShake(0.3); fxSpark(d > 0 ? f.x + f.w : f.x, f.y + f.h * 0.5, -d, 8); }
    if (crash || f.t0 <= 0 || (!n.blind && f.grounded && w2Edge(f, d, 14))) { f.s0 = 3; f.t0 = n.rest; f.vx = crash ? -d * 60 : 0; f.hitX = 0; }
  } else {
    f.vx *= 0.9; f.t0 -= dt; w2Pant(f);
    if (f.t0 <= 0) { f.s0 = 0; f.t1 = 1.4; }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
var FOE_TROLLEY = foeKind({
  id: 'trolley', name: 'TROLLEY TRAIN', w: 1.5, h: 1.4, hp: 2, stun: 0.25, touch: 12, score: 80, col: '#aca8b0',
  num: { speed: 90, see: 8, tell: 0.8, charge: 300, go: 0.9, rest: 1, hook: 5, max: 4, start: 1, blind: 0 },
  // Rusty: slow to get going, heavy, no brakes: it charges straight off an edge, and takes longer to come round.
  vars: { rusty: { name: 'RUSTY TROLLEY', hp: 3, pal: { '#5a6078': '#a8602c' }, num: { speed: 60, charge: 340, go: 1.2, rest: 1.2, max: 3, start: 2, blind: 1 } } },
  revive: function (f) { f.n0 = f.num.start; f.w = TS * 1.5 + (f.n0 - 1) * TROLLEY_CAR; f.t1 = 0.6; },
  step: stepTrolley,
  hit: function (f, how, dirX) {
    if (how === 'mail' && f.n0 > 1) { trolleyOff(f, dirX); return 'eat'; }
    if (how === 'blast') while (f.n0 > 1) trolleyOff(f, dirX);
  },
  anim: function (f) {
    if (!f.alive || f.hurtT > 0 || f.stunT > 0) return 'trolley.hurt';
    if (f.s0 === 1) { var k = 1 - f.tellT / f.tellDur; return w2Pose(f, 'trolley.charge', k < 0.45 ? 0.1 : 0.3); }
    if (f.s0 === 2) return w2Pose(f, 'trolley.charge', (f.age >> 2) & 1 ? 0.6 : 0.9);
    if (f.s0 === 3) return w2Pose(f, 'trolley.hurt', (f.age >> 3) & 1 ? 0.1 : 0.9);
    f.rate = 0.9; return 'trolley.move';
  },
  paint: function (f, cx, cy) {
    if (!f.alive) return false;
    var y = Math.round(f.y + f.h - cy), d = f.facing, x = Math.round((d > 0 ? f.x + f.w - 24 : f.x + 24) - cx), i;
    for (i = f.n0 - 1; i >= 1; i--) {
      var hop = f.s0 === 2 ? ((f.age + i * 3 >> 2) & 1) * 2 : 0, late = i === f.n0 - 1 && f.t2 > 0 ? Math.round(f.t2 * 60) : 0;
      w2TrolleyDraw(x - d * (i * TROLLEY_CAR + late), y - hop, d, (f.age >> 3) + i, f.def.pal, 0, false);
    }
    w2TrolleyDraw(x, y, d, f.anim ? f.anim.frame : 0, f.def.pal, f.anim ? f.anim.clip : 0, true);
    return true;
  }
});

// ===========================================================================
// THE PIGEON FLOCK. Every bird is its own enemy; what makes them a flock is that a start runs through them.
//   s0: 0 sitting, 1 bursting up, 2 hanging over the spot he stood on, 3 coming down, 4 just landed, 5 going home
//   v0: 1 it sits on nothing (a wire). n0, n1: where it is going. t2: the start, on its way to this one. s2: goes left
// ===========================================================================
var PIGEON_UP = 4.4;                                     // tiles over the spot
function pigeonStart(f, secs) { if (f.alive && (f.s0 === 0 || f.s0 === 4) && f.t2 <= 0 && f.stunT <= 0) f.t2 = secs; }
function pigeonFlock(x, y, dirX) {
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (f.kind !== FOE_PIGEON || !f.alive) continue;
    var d = Math.abs(w2Mid(f) - x) / TS;
    if (d < 6.5 && Math.abs(f.y - y) < TS * 4) pigeonStart(f, 0.02 + d * 0.06);
  }
}
// His feet: coming down near it, or running right past.
function pigeonHears(f, n) {
  var px = w2Mid(P), far = Math.abs(px - w2Mid(f));
  if (!P.grounded || Math.abs(P.y + P.h - f.y - f.h) >= TS * 4) return;
  if (!P.wasGrounded && far < n.hear * TS || far < n.shy * TS && Math.abs(P.vx) > 60) pigeonFlock(px, f.y, 0);
}
function pigeonSlot(f) { var s = ((f.homeX / TS | 0) % 5 + 5) % 5; return (s - 2) * f.num.spread; }
function pigeonHang(f) {
  // Where he stands NOW. It comes down there, wherever he has got to by then.
  var x = w2Mid(P) + pigeonSlot(f), y = w2Floor(w2Mid(P), P.y + P.h - 6, TS * 9);
  var away = Math.abs(w2Mid(P) - f.homeX - f.w * 0.5) > f.num.leash * TS;
  if (away || y < 0) { f.s0 = 5; return; }
  if (w2Floor(x, y - 6, 12) < 0) x = w2Mid(P);            // no room beside him: they pile up
  f.n0 = x; f.n1 = y; f.s0 = 2;
}
function pigeonFly(f, x, y, secs, dt) { var k = Math.min(1, dt / secs * 3); f.x += (x - f.w * 0.5 - f.x) * k; f.y += (y - f.h - f.y) * k; }
function stepPigeon(f, dt) {
  var n = f.num, px = w2Mid(P);
  f.grounded = false;
  if (f.s0 !== 3) f.safeT = 0.05;                        // only coming down does it hurt
  if (f.s0 === 0 || f.s0 === 4) {
    if (!f.v1) { f.v1 = 1; f.v0 = w2Floor(w2Mid(f), f.y + f.h - 6, 12) < 0 ? 1 : 0; }
    f.vx = 0;
    if (f.v0) { f.vy = 0; f.y = f.homeY; }
    else {
      foeGravity(f, dt, 1800);
      if (!f.grounded && f.vy > 150) pigeonFlock(w2Mid(f), f.y, 0);       // what it sat on is gone
    }
    if (f.s0 === 4) { f.t0 -= dt; if (f.t0 <= 0) f.s0 = 0; }
    else w2Each(pigeonHears, f, n);
    if (f.vt > 0) f.vt -= dt; else if (Math.abs(px - w2Mid(f)) < TS * 10) { foeSound(f, 'w02.coo'); f.vt = 2.2 + (f.homeX / TS % 7) * 0.31; }
    if (f.t2 > 0) {
      f.t2 -= dt;
      if (f.t2 <= 0) {
        f.s0 = 1; f.t0 = 0.55 - 0.02; f.s2 = n.again; f.grounded = false; playerFree(f);
        f.vy = -430 - ((f.homeX / TS | 0) % 3) * 40; f.vx = (w2Mid(f) - px >= 0 ? 1 : -1) * (40 + ((f.homeX / TS | 0) % 4) * 26);
        foeSound(f, 'w02.flap'); fxPaper(w2Mid(f), f.y + 8, 0, 2, f.def.col);
      }
    }
    return;
  }
  f.ride = null;
  if (f.s0 === 1) {
    f.t0 -= dt; f.vy += 620 * dt; f.vx *= 0.98;
    f.x += f.vx * dt; f.y += f.vy * dt; f.facing = f.vx >= 0 ? 1 : -1;
    if (f.t0 <= 0) pigeonHang(f);
  } else if (f.s0 === 2) {
    pigeonFly(f, f.n0 + Math.sin(f.age * 0.12 + f.homeX) * 5, f.n1 - PIGEON_UP * TS + Math.sin(f.age * 0.2 + f.homeX) * 4, 0.45, dt);
    f.facing = f.n0 >= w2Mid(f) - 4 ? 1 : -1; f.vx = f.vy = 0;
    if (!foeTell(f, n.tell)) { f.s0 = 3; f.vy = 260; foeSound(f, 'w02.swoop'); }
  } else if (f.s0 === 3) {
    f.vy += 2400 * dt; f.y += f.vy * dt; f.x += (f.n0 - w2Mid(f)) * Math.min(1, dt * 14);
    if (f.y + f.h >= f.n1) {
      f.y = f.n1 - f.h; f.vy = 0; f.v1 = 0; puff(w2Mid(f), f.n1, 0, -40, 3, W2.creamL);
      if (f.s2 > 0) { f.s2--; f.s0 = 1; f.t0 = 0.4; f.vy = -430; f.vx = -f.facing * 60; foeSound(f, 'w02.flap'); }
      else { f.s0 = 4; f.t0 = n.rest; f.squashT = 0.12; }
    }
  } else {
    // Home, over everything's heads.
    pigeonFly(f, f.homeX + f.w * 0.5, f.homeY + f.h, 0.9, dt); f.vx = f.vy = 0; f.facing = f.homeX >= f.x ? 1 : -1;
    if (Math.abs(f.x - f.homeX) < 3 && Math.abs(f.y - f.homeY) < 3) { f.x = f.homeX; f.y = f.homeY; f.s0 = 4; f.t0 = 0.3; f.v1 = 0; }
  }
}
function playerFree(f) { f.ride = null; f.grip = 1; }
var FOE_PIGEON = foeKind({
  id: 'pigeon', name: 'PIGEON FLOCK', w: 1, h: 0.9, hp: 1, touch: 10, score: 30, flies: true, col: '#8894a8',
  num: { hear: 4.5, shy: 2, tell: 0.8, rest: 1, spread: 24, leash: 14, again: 0 },
  vars: {
    // The night train's: hard to see, sleeps through running feet, wider when it comes.
    night: { name: 'NIGHT PIGEON', pal: { '#5a6c88': '#4a4a9c', '#e88830': '#e8d060' }, num: { shy: 0.8, spread: 34, rest: 0.8 } },
    // The moor's: bigger temper, two letters, and it comes down twice.
    crow: { name: 'CROW', hp: 2, touch: 12, score: 60, pal: { '#5a6c88': '#34303c', '#e88830': '#b8a060', '#3c9088': '#4c3c6c' }, num: { hear: 5.5, again: 1, spread: 28 } }
  },
  step: stepPigeon,
  hit: function (f, how) { pigeonFlock(w2Mid(f), f.y, 0); fxPaper(w2Mid(f), f.y + 10, 0, 5, f.def.col); if (how === 'stomp') foeSound(f, 'w02.coo'); },
  anim: function (f) {
    if (foeOuch(f)) return 'pigeon.hurt';
    if (f.s0 === 0 || f.s0 === 4) { f.rate = f.s0 === 4 ? 2 : 0.7 + (f.homeX / TS % 3) * 0.2; return 'pigeon.idle'; }
    if (f.s0 === 3) return w2Pose(f, 'pigeon.fly', 0.4);
    f.rate = f.s0 === 2 ? 1.9 : 1.6; return 'pigeon.fly';
  },
  // The spot it has picked, on the ground.
  under: function (f, cx, cy) {
    if (!f.alive || (f.s0 !== 2 && f.s0 !== 3) || f.stunT > 0) return;
    var k = f.s0 === 3 ? 1 : 1 - f.tellT / Math.max(0.01, f.tellDur), w = Math.round(6 + k * 8) * 2;
    bx.fillStyle = 'rgba(28,22,38,' + (0.2 + k * 0.3).toFixed(2) + ')'; bx.fillRect(Math.round(f.n0 - cx) - w / 2, Math.round(f.n1 - cy) - 4, w, 4);
  },
  draw: function (f, cx, cy) {
    var x = Math.round(w2Mid(f) - cx), y = Math.round(f.y + f.h - cy), d = f.facing;
    w2Disc(x, y - 14, 12, foeCol(f, '#5a6c88'), '#aab6c8'); w2Disc(x + d * 10, y - 24, 7, foeCol(f, '#5a6c88')); thR(foeCol(f, '#e88830'), x + d * 18 - 3, y - 24, 6, 4);
    if (f.s0 && f.s0 !== 4) thR('#aab6c8', x - 16, y - ((f.age >> 2) & 1 ? 32 : 12), 32, 6);
  }
});

// ===========================================================================
// THE QUEUE MARSHAL.  s0: 0 walking up, 1 showing which, 2 the rope is across, 3 packing up.  n0: 1 the high one.  n1: one more after this
// ===========================================================================
var MARSHAL_HALF = 38;                                   // px from his middle to a post
function marshalPack(f, secs) { if (f.s0 === 2) foeSound(f, 'w02.rope'); f.s0 = 3; f.t0 = secs; }
function stepMarshal(f, dt) {
  var n = f.num, px = w2Mid(P), gap = px - w2Mid(f), far = Math.abs(gap) / TS;
  if (f.s0 === 0) {
    w2Turn(f);
    if (f.t1 > 0) f.t1 -= dt;
    var level = Math.abs(P.y + P.h - f.y - f.h) < TS * 4, home = f.homeX + f.w * 0.5, leash = f.leash || n.leash * TS;
    var go = far < n.see && level ? (far > 4.2 ? f.facing : 0) : Math.abs(home - w2Mid(f)) > 10 ? (home > w2Mid(f) ? 1 : -1) : 0;
    if (go && go === f.facing && (w2Mid(f) - home) * go > leash) go = 0;
    if (go && w2Edge(f, go, 8)) go = 0;
    // Somebody ran past him: he hurries.
    f.vx = f.grounded ? go * (far > 6 && far < n.see ? n.speed * 1.5 : n.speed) : f.vx;
    if (level && far < n.near && f.t1 <= 0 && f.grounded) { f.s0 = 1; f.n1 = n.twice; f.vx = 0; }
  } else if (f.s0 === 1) {
    f.vx = 0;
    if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = n.hold; foeSound(f, 'w02.rope'); feelShake(0.12); fxDust(w2Mid(f) - MARSHAL_HALF, f.y + f.h, -1, 4); fxDust(w2Mid(f) + MARSHAL_HALF, f.y + f.h, 1, 4); }
  } else if (f.s0 === 2) {
    f.vx = 0; f.t0 -= dt;
    var feet = f.y + f.h, top = f.n0 ? feet - 152 : feet - 32, bot = f.n0 ? feet - 53 : feet - 10;
    w2Each(function () { if (P.x < w2Mid(f) + MARSHAL_HALF && P.x + P.w > w2Mid(f) - MARSHAL_HALF && P.y < bot && P.y + P.h > top && playerHurt(n.rope, w2Mid(P) >= w2Mid(f) ? 1 : -1)) foeSound(f, 'w02.trip'); });
    if (f.t0 <= 0) {
      f.n0 = f.n0 ? 0 : 1;                               // the other one next time, always
      if (f.n1 > 0) { f.n1--; f.s0 = 1; } else marshalPack(f, n.rest);
    }
  } else {
    f.vx = 0; f.t0 -= dt; w2Pant(f);
    if (f.t0 <= 0) { f.s0 = 0; f.t1 = 0.5; }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
// The glove, a finger up over his hat; down at his shoes it is the same hand the other way round.
var MARSHAL_UP = ['...aaaa.....', '..abbbda....', '..abbbda....', '..abbbda....', '..abbbdaaaa.', 'aaabbbdbbbda', 'abdbbbbbaada', 'abbdbbbbbbda', 'abbbbbbbaada', '.abbbbbbbbda', '..abbbbbbda.', '..addddddda.', '...aeeccca..'],
  MARSHAL_DOWN = MARSHAL_UP.slice().reverse(),
  MARSHAL_PAL = { a: W2_INK, b: '#ffffff', d: '#c9c3dc', c: '#e2a33a', e: '#ffd070' }, MARSHAL_LOW = [24], MARSHAL_HIGH = [62, 104, 146];
var FOE_MARSHAL = foeKind({
  id: 'marshal', name: 'QUEUE MARSHAL', w: 1.1, h: 2.6, hp: 4, score: 120, heavy: true, col: '#6c3c78',
  touch: function (f) { return f.s0 === 0 ? 10 : 0; },   // once he has planted himself only the rope trips anybody
  num: { speed: 80, see: 11, near: 4.8, tell: 0.9, hold: 2, rest: 1.1, rope: 12, twice: 0, first: 0, leash: 10 },
  // Head Office's: grey, begins with the high one, and always does both, one straight after the other.
  vars: { office: { name: 'OFFICE MARSHAL', hp: 5, pal: { '#6c3c78': '#46506e' }, num: { twice: 1, first: 1, hold: 1.5, tell: 0.8 } } },
  revive: function (f) { f.n0 = f.num.first; f.t1 = 0.4; },
  step: stepMarshal,
  hit: function (f, how, dirX) {
    if (how === 'stomp') { marshalPack(f, 0.8); return; }
    if (how === 'blast') { marshalPack(f, 1.2); f.stunT = 1; return; }
    // On the march his posts are in front of him. He has to put them down.
    if (how === 'mail' && f.s0 === 0 && dirX === -f.facing) return 'block';
  },
  anim: function (f) {
    if (f.stunT > 0 || f.hurtT > 0 && f.s0 !== 1 && f.s0 !== 2) return 'marshal.hurt';
    if (f.s0 === 1) return w2Pose(f, 'marshal.rope', f.n0 ? 0.3 : 0.5);
    if (f.s0 === 2) return w2Pose(f, 'marshal.rope', f.n0 ? 0.99 : 0.7);
    if (f.s0 === 3) return w2Pose(f, 'marshal.rope', (f.age >> 4) & 1 ? 0.1 : 0.5);
    if (Math.abs(f.vx) < 8) return w2Pose(f, 'marshal.move', 0.05);
    f.rate = Math.abs(f.vx) / 90; return 'marshal.move';
  },
  over: function (f, cx, cy) {
    if (!f.alive || f.stunT > 0) return;
    var x = Math.round(w2Mid(f) - cx), y = Math.round(f.y + f.h - cy), i, s, k;
    if (f.s0 === 1) {                                    // the glove: up over his hat, or down at his shoes, pointing
      k = 1 - f.tellT / Math.max(0.01, f.tellDur); s = Math.round(Math.sin(k * 26) * 2) * 2;
      var gx = x + f.facing * 26, gy = f.n0 ? y - 122 + s : y - 30 + s;
      w2Pix(f.n0 ? MARSHAL_UP : MARSHAL_DOWN,
        MARSHAL_PAL, gx - 12, gy - 13, 2, false);
    }
    if (f.s0 !== 2) return;
    var up = f.n0 ? 152 : 46, ys = f.n0 ? MARSHAL_HIGH : MARSHAL_LOW, rise = Math.min(1, (f.num.hold - f.t0) * 12);
    for (i = 0; i < 2; i++) {
      var q = x + (i ? 1 : -1) * MARSHAL_HALF, h = Math.round(up * rise);
      // polished brass and a rope laid from two strands, in the tones of his sheet (design/art/w02-cast.js)
      thR(W2_INK, q - 4, y - h, 8, h); thR('#e2a33a', q - 3, y - h, 6, h); thR('#fff3c0', q - 2, y - h, 1, h); thR('#ffd070', q - 1, y - h, 1, h); thR('#b5732c', q + 1, y - h, 1, h); thR('#7a4326', q + 2, y - h, 1, h);
      w2Disc(q, y - h - 4, 7, '#b5732c', '#b5732c'); thR('#e2a33a', q - 5, y - h - 8, 8, 6); thR('#e2a33a', q - 3, y - h - 9, 6, 9); thR('#ffd070', q - 4, y - h - 8, 5, 3); thR('#fff3c0', q - 3, y - h - 7, 2, 2); thR('#7a4326', q - 2, y - h + 1, 5, 1);
      thR(W2_INK, q - 12, y - 6, 24, 6); thR('#e2a33a', q - 10, y - 4, 20, 1); thR('#ffd070', q - 9, y - 4, 10, 1); thR('#b5732c', q - 10, y - 3, 20, 1);
    }
    for (k = 0; k < ys.length; k++) for (i = -MARSHAL_HALF + 4; i < MARSHAL_HALF - 2; i += 2) {
      var sag = Math.round((1 - (i / MARSHAL_HALF) * (i / MARSHAL_HALF)) * 4) * 2, yy = y - Math.round(ys[k] * rise) + sag - 6;
      thR(W2_INK, x + i, yy - 2, 2, 12); thR('#ec7657', x + i, yy, 2, 2); thR('#c74431', x + i, yy + 2, 2, 3); thR('#a03030', x + i, yy + 5, 2, 2); thR('#6f2133', x + i, yy + 7, 2, 1);
      s = (i + 400) / 2 % 5; thR(s ? '#a03030' : '#6f2133', x + i, yy + s * 2, 2, s < 3 ? 2 : 0); if (s === 2) thR('#ffb08a', x + i, yy, 2, 1);
    }
  },
  draw: function (f, cx, cy) {
    var x = Math.round(w2Mid(f) - cx), y = Math.round(f.y + f.h - cy), d = f.facing, c = foeCol(f, '#6c3c78');
    thR(W2_INK, x - 14, y - 60, 28, 56); thR(c, x - 12, y - 58, 24, 46); thR(W2.gold, x - 4, y - 54, 2, 30); thR(W2.gold, x + 4, y - 54, 2, 30);
    w2Disc(x, y - 68, 10, '#f0b088'); thR('#f0b088', x + d * 10 - 4, y - 70, 10, 4); thR(W2_INK, x - 12, y - 84, 24, 8); thR(W2_INK, x - 10, y - 8, 8, 8); thR(W2_INK, x + 2, y - 8, 8, 8);
  }
});

// ===========================================================================
// THE SNATCHER.  s0: 0 in his doorway, 1 rubbing his hands, 2 the dash, 3 skidding, 4 away with it, 5 away with nothing
//                n0: what he has, an item number plus one.  t0: how long is left
// ===========================================================================
function snatcherTake(f) {
  // What powerSteal() picks, or else a package. Never anything that is his for good.
  if (P.ryeT > 0) { f.stunT = 1; f.s0 = 3; f.t0 = 1; return; }
  f.n0 = powerSteal() + 1;
  if (!f.n0 && P.grenades > 0) { P.grenades--; f.n0 = IT_PACKAGE + 1; }
  f.s0 = f.n0 ? 4 : 5; f.t0 = f.num.away; f.t1 = 0.5;
  foeSound(f, 'w02.snatch'); foeSound(f, 'w02.hehe'); fxPaper(w2Mid(P), P.y + P.h * 0.4, f.facing, 8); feelHit(0.25, w2Mid(P), P.y + P.h * 0.5);
}
function snatcherDrop(f) {
  if (!f.n0) return;
  itemSpawn(w2Mid(f) - ITEM_BOX * 0.5, f.y + f.h - ITEM_BOX - 6, f.n0 - 1, true);
  f.n0 = 0; foeSound(f, 'w02.drop'); fxStar(w2Mid(f), f.y, 5);
}
// Whoever is in his way: he takes it from the first one, and either of them can catch him.
function snatcherGrab(f) { if (f.s0 !== 2 || !aabbOverlap(P, f)) return false; snatcherTake(f); return true; }
function snatcherCaught(f) { if (!f.alive || P.knockT > 0 || !aabbOverlap(P, f)) return false; snatcherDrop(f); foeBeaten(f, P.vx >= 0 ? 1 : -1); return true; }
function stepSnatcher(f, dt) {
  var n = f.num;
  if (f.t1 > 0) f.t1 -= dt;
  if (f.s0 === 0) {
    f.vx = 0; w2Turn(f);
    if (f.t1 <= 0 && f.grounded && w2Near(f, n.see, 1.6) && hasLineOfSight(w2Mid(f), f.y + 8, w2Mid(P), P.y + P.h * 0.6)) { f.s0 = 1; f.vt = 0; }
  } else if (f.s0 === 1) {
    f.vx = 0;
    if (f.vt > 0) f.vt -= dt; else { foeSound(f, 'w02.hehe'); f.vt = 0.6; }
    if (f.tellT > 0.25) w2Turn(f);
    if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = n.reach * TS / n.dash; if (n.hop) { f.vy = -n.hop; f.grounded = false; } foeSound(f, 'w02.swoop'); fxDust(w2Mid(f), f.y + f.h, -f.facing, 8); }
  } else if (f.s0 === 2) {
    f.t0 -= dt; f.vx = f.facing * n.dash;
    if (f.age % 4 === 0) fxDust(w2Mid(f), f.y + f.h, -f.facing, 1);
    if (!w2Each(snatcherGrab, f) && (f.t0 <= 0 || f.hitX || (f.grounded && w2Edge(f, f.facing, 10)))) { f.s0 = 3; f.t0 = n.rest; }
  } else if (f.s0 === 3) {
    f.vx *= 0.92; f.t0 -= dt; w2Pant(f);
    if (f.age % 5 === 0 && Math.abs(f.vx) > 60) fxCloud(w2Mid(f), f.y + f.h, f.facing, 1);
    if (f.grounded && w2Edge(f, f.facing, 6)) f.vx = 0;
    if (f.t0 <= 0) { f.s0 = 0; f.t1 = 0.5; }
  } else {
    f.t0 -= dt; f.vx = f.facing * n.flee;
    if (f.grounded) {
      if (f.hitX === f.facing) {                         // over it, or if it is too high, back past him
        if (f.t2 > 0) { f.facing = -f.facing; f.t2 = 0; } else { f.vy = -640; f.t2 = 0.8; f.grounded = false; }
      } else if (w2Edge(f, f.facing, 10)) { f.vy = -600; f.grounded = false; }
    }
    if (f.t2 > 0) f.t2 -= dt;
    if (f.n0 && f.age % 5 === 0) fxStar(w2Mid(f) - f.facing * 12, f.y, 1);
    if (f.t1 <= 0 && w2Each(snatcherCaught, f)) return;
    if (f.t0 <= 0) { f.alive = false; f.dieT = 0; puff(w2Mid(f), f.y + f.h * 0.5, 0, -60, 10, W2.creamL); foeSound(f, 'w02.hehe'); return; }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
var FOE_SNATCHER = foeKind({
  id: 'snatcher', name: 'SNATCHER', w: 1.5, h: 1.1, hp: 2, touch: 0, score: 150, col: '#b8643c',
  num: { see: 7, tell: 0.8, dash: 460, reach: 8.5, rest: 1.1, flee: 330, away: 6, hop: 0 },
  // Wet, at the harbour: he leaps instead of running, slides further when he misses, and is slower on the way out.
  vars: { wet: { name: 'WET SNATCHER', pal: { '#d85040': '#3c78a8', '#8c5430': '#5c5a6c' }, num: { hop: 380, dash: 430, rest: 1.5, flee: 300 } } },
  step: stepSnatcher,
  hit: function (f, how) {
    snatcherDrop(f);
    if (f.s0 < 4 && how !== 'stomp') { f.s0 = 5; f.t0 = 3; f.facing = w2Mid(P) > w2Mid(f) ? -1 : 1; f.stunT = 0.4; }   // seen: a fright, and he is off
    else if (f.s0 === 4) f.s0 = 5;
  },
  anim: function (f) {
    if (foeOuch(f)) return 'snatcher.hurt';
    if (f.s0 === 0) return w2Pose(f, 'snatcher.grab', (f.age >> 5) & 1 ? 0.05 : 0.85);
    if (f.s0 === 1) return w2Pose(f, 'snatcher.grab', f.tellT > 0.22 ? 0.05 : 0.25);
    if (f.s0 === 2) return w2Pose(f, 'snatcher.grab', 0.5);
    if (f.s0 === 3) return w2Pose(f, 'snatcher.grab', 0.25);
    f.rate = 1.6; return 'snatcher.move';
  },
  over: function (f, cx, cy) {
    var x = Math.round(w2Mid(f) - cx), y = Math.round(f.y - cy), i;
    if (f.alive && f.s0 === 1 && f.stunT <= 0) {           // the hands, going round and round
      var a = Math.sin(f.age * 0.7) * 4;
      for (i = 0; i < 2; i++) { var q = x + f.facing * 26 + Math.round(i ? a : -a), r = y + 2 + i * 6; thR(W2_INK, q - 6, r - 5, 12, 10); thR('#c88454', q - 4, r - 3, 8, 6); thR('#f0b888', q - 4, r - 3, 8, 2); }
    }
    if (!f.alive || !f.n0) return;                        // what he has got, for everybody to see
    var by = y - 26 + Math.round(Math.sin(f.age * 0.2) * 2);
    w2Disc(x, by, 18, '#fff6dc', '#ffffff', '#e8cc94');
    if (PowerKinds[f.n0 - 1]) drawPowerIcon(f.n0 - 1, x, by);
    else if (!sprDraw(bx, ITEM_CLIP[f.n0 - 1], 0, x, by + 14, false)) thR(W2.gold, x - 6, by - 6, 12, 12);
  },
  draw: function (f, cx, cy) {
    var x = Math.round(w2Mid(f) - cx), y = Math.round(f.y + f.h - cy), d = f.facing, c = foeCol(f, '#8c5430');
    thR(W2_INK, x - 24, y - 22, 44, 18); thR(foeCol(f, '#d85040'), x - 22, y - 20, 40, 14); for (var i = -16; i < 16; i += 10) thR(W2.creamL, x + i, y - 20, 4, 14);
    w2Disc(x + d * 20, y - 24, 9, c); thR(W2.teal, x + d * 20 - 9, y - 34, 18, 5); w2Disc(x - d * 10, y - 28, 10, W2.creamD); thR(W2_INK, x - 16, y - 5, 8, 5); thR(W2_INK, x + 8, y - 5, 8, 5);
  }
});
