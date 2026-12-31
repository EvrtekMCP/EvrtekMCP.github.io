'use strict';
// ---------------------------------------------------------------------------
// FEEL: hit pause, shake, flash, squash, the beat of a death, and the bursts
// of dust, sparks and paper. Contract section 8.
//
// NOTHING IN HERE CHANGES WHAT HAPPENS, only how it looks. The rules run on in
// player.js, enemy.js and items.js; this file holds the picture still for a few
// frames, or moves the camera a few pixels. That is why the node tools load it
// and get the same numbers with it as without it: Feel.on is false where there
// is no page, and every function below is then a no-op.
//
//   feelHit(power, x, y)      one thing struck another. 0.15 a letter landing,
//                             0.35 a kill, 0.5 him getting hurt, 0.8 a blast,
//                             1 a boss changing phase. Pause, shake, sparks,
//                             rumble, all scaled by it.
//   feelShake(power)          shake alone (a door slamming, a truck landing).
//   feelLand(speed)           his landing, by how fast he came down.
//   feelFlash(colour, a, s)   the whole picture, briefly.
//   fxDust fxCloud fxSpark fxPaper fxChips fxStar fxRing   bursts; see below.
// ---------------------------------------------------------------------------

var FEEL_PAUSE_MAX = 6;       // steps of 1/60 s
var FEEL_SHAKE_MAX = 7;       // world px
var FEEL_SHAKE_SECS = 0.25;
var DEATH_STEPS = 34;         // the fall, the pose, the picture closing: 0.57 s
var DEATH_PIT_STEPS = 16;     // out of a gap there is nobody left to look at
var IRIS_STEPS = 13;          // how long the circle takes to close, and to open

var Feel = {
  on: typeof document !== 'undefined',
  hold: 0,                                    // steps of hit pause left
  amp: 0, shakeT: 0, sx: 0, sy: 0, n: 0,      // shake; sx, sy are what the renderer adds
  flashC: '#ffffff', flashA: 0, flashT: 0, flashMax: 1, flashGap: 0,
  sq: 0, sqV: 0,                              // squash in px: + short and wide, - tall and thin
  dead: 0, deadMax: 0, deadOver: false,       // steps of the death beat left
  dx: 0, dy: 0, dw: 0, dh: 0, dface: 1, dpit: false, dcx: 0, dcy: 0,
  iris: 0,                                    // steps of opening left, after the beat
  dustX: 0
};

// A new life in a new place starts with a still picture.
function feelReset() {
  Feel.hold = 0; Feel.amp = 0; Feel.shakeT = 0; Feel.sx = Feel.sy = 0;
  Feel.flashT = 0; Feel.sq = Feel.sqV = 0;
  Feel.dead = 0; Feel.deadOver = false; Feel.iris = 0;
}

// Is this point on the screen, or near enough to be felt? A thing blown up two
// screens away must not shake the picture.
function feelNear(x, y) {
  if (x === undefined || typeof Cam === 'undefined') return true;
  var m = TS * 3;
  return x > Cam.x - m && x < Cam.x + view.w + m && y > Cam.y - m && y < Cam.y + view.h + m;
}

function feelShake(power) {
  if (!Feel.on) return;
  var a = FEEL_SHAKE_MAX * Math.max(0, Math.min(1, power)) * TUNE.shake;
  // The larger of the two, never the sum: ten small hits are not an earthquake.
  if (a >= Feel.amp * Feel.shakeT / FEEL_SHAKE_SECS) { Feel.amp = a; Feel.shakeT = FEEL_SHAKE_SECS; }
}

function feelHit(power, x, y) {
  if (!Feel.on || !(power > 0) || !feelNear(x, y)) return;
  if (power > 1) power = 1;
  if (TUNE.hitPause) Feel.hold = Math.max(Feel.hold, Math.round(FEEL_PAUSE_MAX * power));
  if (Duo.on) Feel.hold = Math.min(Feel.hold, 3);           // one is hit, both would stand still: keep it short
  feelShake(power);
  if (x !== undefined) {
    fxSpark(x, y, 0, 2 + Math.round(power * 9));
    if (power >= 0.3) fxStar(x, y, 1 + Math.round(power * 3));
  }
  if (typeof padRumble === 'function') padRumble(power, 0.08 + power * 0.22);
}

// Never more than about two a second, and never quite opaque: a flash is a
// thing some players cannot have, and nobody needs a strobe.
function feelFlash(colour, a, secs) {
  if (!Feel.on || !TUNE.flashes || Feel.flashGap > 0) return;
  Feel.flashC = colour || '#ffffff';
  Feel.flashA = Math.min(0.55, a === undefined ? 0.4 : a);
  Feel.flashMax = Feel.flashT = secs || 0.14;
  Feel.flashGap = 0.45;
}

function feelLand(speed) {
  if (!Feel.on) return;
  var hard = Math.min(1, Math.max(0, speed) / 1120);     // 1120: as fast as he can fall
  var x = P.x + P.w * 0.5, y = P.y + P.h;
  Feel.sqV += 0.7 + hard * 1.7;
  fxCloud(x - P.w * 0.3, y, -1, 1 + Math.round(hard * 2));
  fxCloud(x + P.w * 0.3, y, 1, 1 + Math.round(hard * 2));
  if (speed > 1000) { feelShake(0.22); fxDust(x, y, 0, 6); if (typeof padRumble === 'function') padRumble(0.2, 0.08); }
}

function feelJump(air) {
  if (!Feel.on) return;
  Feel.sq = Math.min(Feel.sq, 0); Feel.sqV = -1.9;
  var x = P.x + P.w * 0.5, y = P.y + P.h;
  if (air) { fxCloud(x - 8, y, -1, 2); fxCloud(x + 8, y, 1, 2); }
  else fxCloud(x - P.facing * 6, y, -P.facing, 2);
}

// Once a step from drainFx(): what his feet do to the street. Dust at full run,
// a spray when he digs in to turn, a scrape down a wall.
function feelFeet() {
  if (!Feel.on) return;
  var x = P.x + P.w * 0.5, y = P.y + P.h;
  if (P.grounded && !P.crouch) {
    var fast = Math.abs(P.vx) > TUNE.maxRun * 0.9;
    if (Input.x !== 0 && P.vx * Input.x < -70 && P.knockT <= 0) {
      if (Feel.n % 2 === 0) fxDust(x + (P.vx > 0 ? 10 : -10), y - 2, P.vx > 0 ? 1 : -1, 2);
    } else if (fast && Math.abs(P.x - Feel.dustX) > TS * 2.4) {
      Feel.dustX = P.x;
      fxCloud(x - (P.vx > 0 ? 12 : -12), y, P.vx > 0 ? -1 : 1, 1);
    }
  } else if (P.sliding && Feel.n % 5 === 0) {
    fxDust(P.wallDir > 0 ? P.x + P.w : P.x, P.y + P.h * 0.92, -P.wallDir, 1);
  }
}

// --- The beat of a death ---------------------------------------------------
// playerDie() puts him back at the checkpoint in the same step, and always has;
// every rule about it stays there. This remembers where he fell, and the
// renderer keeps showing that place while the simulation waits, so a death can
// be SEEN: he goes over, the picture closes round him, and opens where he
// starts again. Half a second, and then he can move.
function feelDeath() {
  if (typeof Flow !== 'undefined' && Flow.on && Flow.mode !== 'free') return;   // the story has its own (flowDeath)
  if (!Feel.on || typeof Cam === 'undefined' || (typeof titleActive === 'function' && titleActive())) return;
  Feel.dpit = P.y > World.py || P.lost;
  Feel.deadMax = Feel.dead = Feel.dpit ? DEATH_PIT_STEPS : DEATH_STEPS;
  Feel.deadOver = false;
  Feel.dx = P.x; Feel.dy = P.y; Feel.dw = P.w; Feel.dh = P.h; Feel.dface = P.facing;
  Feel.dcx = Cam.x; Feel.dcy = Cam.y;
  Feel.hold = 0; Feel.sq = Feel.sqV = 0;
}

// Lets the renderer ask one question. True from the hit until the picture has
// closed; when it was the last life, true until something starts him again.
function feelDying() { return Feel.dead > 0 || Feel.deadOver; }

// --- The clock -------------------------------------------------------------
// First thing in a step, before anything moves. True means: hold everything.
function feelHold(dt) {
  if (!Feel.on) return false;
  Feel.n++;
  if (Feel.shakeT > 0) {
    Feel.shakeT -= dt;
    var k = Math.max(0, Feel.shakeT / FEEL_SHAKE_SECS), a = Feel.amp * k * k;
    // Two rates that never line up: it reads as a jolt, not as a wobble.
    Feel.sx = Math.round(a * Math.cos(Feel.n * 2.5));
    Feel.sy = Math.round(a * 0.8 * Math.sin(Feel.n * 1.9 + 1));
  } else { Feel.sx = Feel.sy = 0; Feel.amp = 0; }
  if (Feel.flashT > 0) Feel.flashT -= dt;
  if (Feel.flashGap > 0) Feel.flashGap -= dt;

  if (Feel.dead > 0) {
    Feel.dead--;
    if (Feel.dead === 0) {
      if (Level.over) Feel.deadOver = true;          // no lives left: he stays down behind the card
      else Feel.iris = IRIS_STEPS;
    }
    partsStep(dt); feelFreeze();
    return true;
  }
  if (Feel.iris > 0) Feel.iris--;

  // The squash is a spring, so it lands a pixel past where it started and comes back.
  Feel.sqV += -0.34 * Feel.sq - 0.36 * Feel.sqV;
  Feel.sq += Feel.sqV;
  if (Math.abs(Feel.sq) < 0.05 && Math.abs(Feel.sqV) < 0.05) Feel.sq = Feel.sqV = 0;

  if (Feel.hold > 0) {
    Feel.hold--;
    // HIS INPUT IS NEVER SWALLOWED. A buffered press counts its age in real
    // time, and time is standing still, so the press stands still with it.
    inputHold(dt);
    if (Duo.on) { duoUse(1 - Duo.cur); inputHold(dt); duoRest(); }
    feelFreeze();
    return true;
  }
  return false;
}

// The picture is drawn between the last two steps. When no step is taken the
// two have to be the same place, or he and the camera tremble while they wait.
function feelFreeze() {
  P.prevX = P.x; P.prevY = P.y;
  if (Duo.on) { var q = Duo.a[1 - Duo.cur].P; q.prevX = q.x; q.prevY = q.y; Duo.box.py = Duo.box.y; }
  if (typeof Cam !== 'undefined') { Cam.prevX = Cam.x; Cam.prevY = Cam.y; }
}

// --- Bursts ----------------------------------------------------------------
// Safe to call from any simulation file: they do nothing in the node tools.
// The pool and the drawing are in render.js. `dir` is -1, 0 or 1: which way it
// blows, 0 for every way.

var PT_DUST = 0, PT_SPARK = 1, PT_PAPER = 2, PT_CLOUD = 3, PT_STAR = 4, PT_CHIP = 5, PT_RING = 6, PT_BALL = 7, PT_PIECE = 8;

function fxOk() { return Feel.on && typeof partAdd === 'function'; }
function rnd(a) { return (Math.random() - 0.5) * 2 * a; }      // -a..a

// Loose grit.
function fxDust(x, y, dir, n, col) {
  if (!fxOk()) return;
  for (var i = 0; i < n; i++)
    partAdd(PT_DUST, x + rnd(6), y - Math.random() * 4, dir * (60 + Math.random() * 120) + rnd(50), -30 - Math.random() * 130,
            0.2 + Math.random() * 0.25, 2 + (Math.random() * 3 | 0), col || PAL.dust, 620, 0.95);
}
// A soft puff that swells and thins, close to the ground.
function fxCloud(x, y, dir, n, col) {
  if (!fxOk()) return;
  for (var i = 0; i < n; i++)
    partAdd(PT_CLOUD, x + dir * i * 5, y - 3, dir * (45 + Math.random() * 60 + i * 28), -8 - Math.random() * 26,
            0.24 + Math.random() * 0.16, 4 + (Math.random() * 3 | 0), col || PAL.dust, -30, 0.90);
}
// Hot streaks, for metal, blades and blows that land.
function fxSpark(x, y, dir, n, col) {
  if (!fxOk()) return;
  for (var i = 0; i < n; i++) {
    var a = dir ? rnd(0.9) + (dir < 0 ? Math.PI : 0) : Math.random() * 6.283, v = 170 + Math.random() * 260;
    partAdd(PT_SPARK, x, y, Math.cos(a) * v, Math.sin(a) * v - 40, 0.12 + Math.random() * 0.16, 2, col || '#ffd86b', 700, 0.93);
  }
}
// Scraps of mail that turn over as they come down.
function fxPaper(x, y, dir, n, col) {
  if (!fxOk()) return;
  for (var i = 0; i < n; i++)
    partAdd(PT_PAPER, x + rnd(8), y + rnd(8), dir * 90 + rnd(120), -90 - Math.random() * 170,
            0.7 + Math.random() * 0.7, 3 + (Math.random() * 2 | 0), col || PAL.mail, 330, 0.95);
}
// Heavy bits: they fall, bounce once or twice, and stop.
function fxChips(x, y, n, col) {
  if (!fxOk()) return;
  for (var i = 0; i < n; i++)
    partAdd(PT_CHIP, x + rnd(10), y + rnd(10), rnd(210), -120 - Math.random() * 240,
            0.5 + Math.random() * 0.45, 3 + (Math.random() * 4 | 0), col || PAL.brickDust, 1500, 0.99);
}
// A block comes apart in the four quarters of its own picture. Called while the
// block still stands, because what it is made of is gone a line later.
function fxBreak(tx, ty) {
  if (!fxOk()) return;
  var x = tx * TS + TS * 0.5, y = ty * TS + TS * 0.5, clip = blockClipFor(tx, ty), i, p;
  fxChips(x, y, 4);
  if (!sprHas(clip)) { fxChips(x, y, 5); return; }
  for (i = 0; i < 4; i++) {
    var sx = i & 1 ? 1 : -1, up = i < 2 ? 1 : 0;
    p = partAdd(PT_PIECE, x + sx * TS * 0.25, y + (up ? -1 : 1) * TS * 0.25, sx * (70 + Math.random() * 70), up ? -430 - rnd(50) : -270 - rnd(50),
                0.75 + Math.random() * 0.15, i, clip, 1500, 0.995);
    if (p) { p.f = clip === 'tile.break' ? 2 : blockVariant(tx, ty, SPR.clips[clip].frames); p.w = sx * (7 + Math.random() * 4); p.s = 0; }
  }
}
// Slapstick stars.
function fxStar(x, y, n, col) {
  if (!fxOk()) return;
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.283, v = 70 + Math.random() * 90;
    partAdd(PT_STAR, x + Math.cos(a) * 8, y + Math.sin(a) * 8, Math.cos(a) * v, Math.sin(a) * v - 60,
            0.28 + Math.random() * 0.2, 5 + (Math.random() * 3 | 0), col || '#fff2b0', 160, 0.92);
  }
}
// A whole explosion of radius r (px): a hot ball, smaller ones going off round
// it a beat later, smoke rolling up out of them, the ring, and bits. The pause
// and the shake are feelHit's.
function fxBlast(x, y, r, col) {
  if (!fxOk()) return;
  var i, a, v, p;
  col = col || PAL.blast;
  for (i = 0; i < 9; i++) {
    a = Math.PI * (1 + (i + 0.5) / 9) + rnd(0.15); v = r * (0.8 + Math.random() * 1.1);
    p = partAdd(PT_CLOUD, x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.4, Math.cos(a) * v, Math.sin(a) * v * 0.6 - 20,
                0.4 + Math.random() * 0.3, 10 + (Math.random() * 7 | 0), i % 3 ? '#8d8078' : '#c9b8a4', -90, 0.90);
    if (p) p.life += 0.06;                       // longer than its max: it waits its turn (drawParts)
  }
  for (i = 0; i < 5; i++) {
    a = Math.PI * (1 + (i + 0.5) / 5) + rnd(0.3);
    p = partAdd(PT_BALL, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.42, Math.cos(a) * 40, Math.sin(a) * 40, 0.17, r * (0.2 + Math.random() * 0.1), col, 0, 1);
    if (p) p.life += 0.03 + i * 0.7 % 1 * 0.09;
  }
  partAdd(PT_BALL, x, y - r * 0.1, 0, -20, 0.18, r * 0.44, col, 0, 1);
  fxRing(x, y, r);
  fxChips(x, y, 8);
}
// One ring that opens to radius r (px).
function fxRing(x, y, r, col) {
  if (!fxOk()) return;
  partAdd(PT_RING, x, y, 0, 0, 0.26, r, col || '#fff2d0', 0, 1);
}
