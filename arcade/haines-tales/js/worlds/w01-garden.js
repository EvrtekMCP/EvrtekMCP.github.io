'use strict';
// World 1, the back gardens (1-2). What lives and drives there:
//
//   HOSEPIPE  a garden hose that thinks it is a cobra.   Under the jet, over it, or a letter down its throat?
//   mower     a robot mower that carries him, shaves gnomes and cuts hoses. A letter on its red button: turbo
//   posies    a row of flowers to run through, throw at and mow
//   pool      a paddling pool: whoever falls in is thrown out again, wet
//
// Drawn by design/art/w01-garden-things.js. How to use them: design/worlds/w01-mk12.md.

if (typeof sfxAdd === 'function') {
  sfxAdd('w01.hosewake', [0.4, 0.4, 1], function (t, B) { for (var i = 0; i < 7; i++) hiss('highpass', 4200 + i * 260, 5200, 2, 0.03, 0.05 + i * 0.012, t + i * 0.04, B); hiss('bandpass', 2600, 5200, 2, 0.24, 0.12, t + 0.12, B); });
  sfxAdd('w01.hosebulge', [0.3, 0.95, 1], function (t, B) { for (var i = 0; i < 8; i++) tone('sine', 120 + i * 26, 210 + i * 46, 0.08, 0.16, t + i * 0.108, B); hiss('lowpass', 300, 1500, 2, 0.86, 0.10, t, B); });
  sfxAdd('w01.hosejet', [0.3, 0.95, 1], function (t, B) { hiss('bandpass', 2600, 1700, 1, 0.88, 0.24, t, B); hiss('highpass', 5200, 3800, 1, 0.80, 0.07, t, B); tone('triangle', 300, 90, 0.10, 0.18, t, B); });
  sfxAdd('w01.hoseempty', [0.3, 0.5, 1], function (t, B) { tone('triangle', 420, 130, 0.30, 0.12, t, B); hiss('bandpass', 1800, 400, 2, 0.16, 0.10, t, B); tone('sine', 900, 1300, 0.05, 0.12, t + 0.40, B); });
  sfxAdd('w01.hosedrip', [0.2, 0.1, 1], function (t, B) { tone('sine', 820, 1480, 0.06, 0.09, t, B); });
  sfxAdd('w01.hosesnore', [0.8, 0.7, 1], function (t, B) { hiss('bandpass', 300, 520, 4, 0.34, 0.09, t, B); hiss('bandpass', 900, 500, 3, 0.26, 0.05, t + 0.38, B); });
  sfxAdd('w01.hosehee', [0.3, 0.4, 1], function (t, B) { for (var i = 0; i < 4; i++) tone('square', 620 - i * 30, 860 - i * 40, 0.05, 0.05, t + i * 0.09, B); });
  sfxAdd('w01.hosegulp', [0.2, 0.7, 0], function (t, B) { tone('sine', 520, 110, 0.13, 0.32, t, B); tone('square', 180, 90, 0.05, 0.08, t + 0.10, B); for (var i = 0; i < 5; i++) tone('triangle', 170 + i * 50, 230 + i * 70, 0.11, 0.14, t + 0.14 + i * 0.10, B); });
  sfxAdd('w01.hoseburst', [0.2, 0.77, 0], function (t, B) { tone('sine', 180, 42, 0.30, 0.42, t, B); hiss('lowpass', 3800, 380, 1, 0.55, 0.36, t, B); hiss('highpass', 3000, 5600, 1, 0.40, 0.12, t + 0.06, B); for (var i = 0; i < 6; i++) tone('sine', 1300 - i * 90, 1900 - i * 120, 0.05, 0.07, t + 0.30 + i * 0.08, B); });
  sfxAdd('w01.dogwet', [0.15, 0.49, 1], function (t, B) { tone('sawtooth', 700, 1150, 0.10, 0.06, t, B); tone('sawtooth', 1150, 460, 0.36, 0.07, t + 0.10, B); tone('triangle', 1140, 470, 0.36, 0.12, t + 0.10, B); });
  sfxAdd('w01.bloom', [0.2, 0.43, 0], function (t, B) { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone('triangle', f, f, 0.16, 0.13, t + i * 0.06, B); }); });
  sfxAdd('w01.mowstart', [0.3, 0.5, 0], function (t, B) { tone('square', 60, 130, 0.30, 0.09, t, B); tone('triangle', 660, 660, 0.07, 0.15, t + 0.18, B); tone('triangle', 990, 990, 0.12, 0.15, t + 0.26, B); });
  sfxAdd('w01.mowhum', [0.1, 0.2, 0], function (t, B) { tone('sawtooth', 92, 88, 0.17, 0.028, t, B); hiss('bandpass', 1300, 1100, 3, 0.16, 0.035, t, B); });
  sfxAdd('w01.mowfast', [0.06, 0.17, 0], function (t, B) { tone('sawtooth', 176, 190, 0.12, 0.05, t, B); hiss('bandpass', 2400, 2000, 2, 0.12, 0.08, t, B); });
  sfxAdd('w01.mowbeep', [0.2, 0.3, 0], function (t, B) { tone('square', 1050, 1050, 0.07, 0.05, t, B); tone('square', 790, 790, 0.11, 0.05, t + 0.12, B); });
  sfxAdd('w01.mowhoot', [0.4, 0.3, 0], function (t, B) { tone('square', 392, 392, 0.08, 0.08, t, B); tone('square', 466, 460, 0.08, 0.06, t, B); tone('square', 392, 380, 0.14, 0.08, t + 0.12, B); tone('square', 466, 452, 0.14, 0.06, t + 0.12, B); });
  sfxAdd('w01.mowturbo', [0.3, 0.6, 0], function (t, B) { tone('square', 210, 190, 0.05, 0.14, t, B); tone('sawtooth', 90, 420, 0.50, 0.10, t + 0.04, B); hiss('bandpass', 600, 3400, 2, 0.50, 0.18, t + 0.04, B); [659, 880, 1318].forEach(function (f, i) { tone('triangle', f, f, 0.09, 0.12, t + 0.10 + i * 0.07, B); }); });
  sfxAdd('w01.snip', [0.05, 0.16, 0], function (t, B) { hiss('highpass', 5200, 3400, 1, 0.05, 0.16, t, B); hiss('highpass', 4400, 3000, 1, 0.05, 0.14, t + 0.06, B); });
  sfxAdd('w01.shave', [0.2, 0.55, 0], function (t, B) { for (var i = 0; i < 5; i++) hiss('bandpass', 3600, 2600, 4, 0.05, 0.13, t + i * 0.05, B); tone('triangle', 880, 880, 0.08, 0.13, t + 0.30, B); tone('triangle', 1174, 1174, 0.14, 0.13, t + 0.38, B); });
  sfxAdd('w01.petal', [0.06, 0.16, 0], function (t, B) { hiss('highpass', 2600, 4200, 1, 0.12, 0.08, t, B); tone('sine', 1180, 1480, 0.06, 0.05, t, B); });
}

sprAdd([0, 1, 2, 3, 4, 5].map(function (m) { return { sheet: 'w01-hosepipe.png', clip: 'hosepipe.head' + m, x: 0, y: m * 72, w: 72, h: 72, frames: 11, ox: 36, oy: 36 }; }));
sprAdd([
  { sheet: 'w01-hosepipe.png', clip: 'hosepipe.reel', x: 0, y: 432, w: 128, h: 112, frames: 5 },
  { sheet: 'w01-hosepipe.png', clip: 'hosepipe.coil', x: 640, y: 432, w: 80, h: 48, frames: 1, ox: 24, oy: 46 },
  { sheet: 'w01-hosepipe.png', clip: 'hosepipe.ink', x: 352, y: 544, w: 32, h: 32, frames: 11, ox: 16, oy: 16 },
  { sheet: 'w01-hosepipe.png', clip: 'hosepipe.dark', x: 0, y: 544, w: 32, h: 32, frames: 11, ox: 16, oy: 16 },
  { sheet: 'w01-hosepipe.png', clip: 'hosepipe.skin', x: 0, y: 576, w: 32, h: 32, frames: 11, ox: 16, oy: 16 },
  { sheet: 'w01-hosepipe.png', clip: 'hosepipe.shine', x: 0, y: 608, w: 32, h: 32, frames: 11, ox: 16, oy: 16 },
  { sheet: 'w01-hosepipe.png', clip: 'hosepipe.bubble0', x: 720, y: 432, w: 28, h: 28, frames: 2, ox: 14, oy: 24 },
  { sheet: 'w01-hosepipe.png', clip: 'hosepipe.bubble1', x: 720, y: 460, w: 28, h: 28, frames: 2, ox: 14, oy: 24 },
  { sheet: 'w01-hosepipe.png', clip: 'hosepipe.die', x: 358, y: 576, w: 128, h: 112, frames: 4, fps: 12, loop: false },
  { sheet: 'w01-hosepipe-water.png', clip: 'hosepipe.jet', x: 0, y: 0, w: 32, h: 40, frames: 4, ox: 0, oy: 20 },
  { sheet: 'w01-hosepipe-water.png', clip: 'hosepipe.splash', x: 128, y: 0, w: 48, h: 48, frames: 4, ox: 14, oy: 24 },
  { sheet: 'w01-hosepipe-water.png', clip: 'hosepipe.jetup', x: 0, y: 48, w: 48, h: 32, frames: 4, ox: 18, oy: 32 },
  { sheet: 'w01-hosepipe-water.png', clip: 'hosepipe.splashup', x: 192, y: 48, w: 56, h: 48, frames: 4, ox: 28, oy: 24 },
  { sheet: 'w01-hosepipe-water.png', clip: 'hosepipe.spout', x: 0, y: 96, w: 48, h: 32, frames: 4, ox: 24, oy: 32 },
  { sheet: 'w01-hosepipe-water.png', clip: 'hosepipe.spouttop', x: 192, y: 96, w: 72, h: 48, frames: 4, ox: 36, oy: 22 },
  { sheet: 'w01-hosepipe-water.png', clip: 'hosepipe.puddle', x: 0, y: 144, w: 96, h: 16, frames: 1, ox: 48, oy: 12 },
  { sheet: 'w01-hosepipe-water.png', clip: 'hosepipe.bloom', x: 0, y: 160, w: 64, h: 96, frames: 8, ox: 32, oy: 92 },
  { sheet: 'w01-hosepipe-water.png', clip: 'hosepipe.drop', x: 0, y: 256, w: 24, h: 24, frames: 8, ox: 12, oy: 12 },
  { sheet: 'w01-mower.png', clip: 'w01.mower', x: 0, y: 0, w: 128, h: 64, frames: 4 },
  { sheet: 'w01-mower.png', clip: 'w01.mowface', x: 0, y: 64, w: 36, h: 28, frames: 10, ox: 18, oy: 14 },
  { sheet: 'w01-mower.png', clip: 'w01.mowbutton', x: 368, y: 64, w: 40, h: 52, frames: 2, ox: 18, oy: 18 },
  { sheet: 'w01-mower.png', clip: 'w01.mowflag', x: 0, y: 128, w: 60, h: 64, frames: 4, ox: 45, oy: 62 },
  { sheet: 'w01-mower.png', clip: 'w01.mowflagfast', x: 240, y: 128, w: 60, h: 64, frames: 4, ox: 45, oy: 62 },
  { sheet: 'w01-mower.png', clip: 'w01.mowspray', x: 0, y: 192, w: 80, h: 48, frames: 4, ox: 76, oy: 48 },
  { sheet: 'w01-mower-gnomes.png', clip: 'w01.shaven', x: 0, y: 0, w: 48, h: 64, frames: 3 },
  { sheet: 'w01-mower-lawn.png', clip: 'w01.mown', x: 0, y: 0, w: 128, h: 16, frames: 1, ox: 0, oy: 8 },
  { sheet: 'w01-mower-lawn.png', clip: 'w01.posy', x: 0, y: 16, w: 24, h: 40, frames: 5, ox: 12, oy: 40 },
  { sheet: 'w01-mower-lawn.png', clip: 'w01.poolside', x: 0, y: 56, w: 32, h: 40, frames: 6, ox: 0, oy: 40 },
  { sheet: 'w01-mower-lawn.png', clip: 'w01.poolduck', x: 192, y: 56, w: 32, h: 36, frames: 2, ox: 16, oy: 33 }
]);

var W1G = {
  ink: '#1c1626', green: '#3c8c3c', greenD: '#245c38', greenL: '#8cc84c', brass: '#d8a038', brassL: '#ffe08a', brassD: '#8c5420',
  water: '#6cc0dc', waterL: '#c8f0f0', waterD: '#3478a8', yellow: '#f0b830', yellowL: '#ffe47c', yellowD: '#b06c24', steel: '#64748c', red: '#d83c34', redL: '#ff8c64', grass: '#8cc84c'
};
function w1gDisc(x, y, r, c) { bx.fillStyle = c; for (var j = -r; j <= r; j += 2) { var q = Math.round(Math.sqrt(Math.max(0, r * r - j * j)) / 2) * 2; if (q > 0) bx.fillRect(Math.round(x) - q, Math.round(y) + j, q * 2, 2); } }
// A drop of water, r 2 to 9.
function w1gDrop(x, y, r) { if (!sprDraw(bx, 'hosepipe.drop', Math.max(0, Math.min(7, r - 2)), x, y, false)) { thR(W1G.waterD, x - r, y - r, r * 2, r * 2); thR(W1G.water, x - r, y - r, r * 2 - 1, r * 2 - 1); } }
// The lawn under a point: the first solid tile at or below row `ty`, in px.
function w1gGround(x, ty) {
  var tx = Math.floor(x / TS);
  for (var r = ty; r < World.h; r++) if (isBlocking(tileAt(tx, r))) return r * TS;
  return World.h * TS;
}
function w1gMid(e) { return e.x + e.w * 0.5; }

// ===========================================================================
// THE HOSE.  s0: 0 asleep in its coil, 1 rearing up, 2 swaying, 3 the bulge is on its way, 4 the jet, 5 empty, 6 choking on a letter
//   t0 how long is left. n0: 1 this jet has had him. n1: how far the jet reaches now, px. v0 how high it has reared, 0 to 1. v1 how limp, 0 to 1
//   t1: the drip and the snore. s2: how often it has spat without getting anybody
// ===========================================================================
var HOSE_MOUTH = 46, HOSE_HIGH = 60, HOSE_UPX = 14, HOSE_UPY = 92, HOSE_SLOPE = 12 / 32;    // the mouth from its middle and from the ground, level and up; the jet up goes 12 across for 32 up
function hoseUp(f) { return f.num.up > 0; }
function hoseMouthX(f) { return w1gMid(f) + f.facing * (hoseUp(f) ? HOSE_UPX : HOSE_MOUTH); }
function hoseMouthY(f) { return f.y + f.h - (hoseUp(f) ? HOSE_UPY : HOSE_HIGH); }
// How far the water gets before something solid is in its way.
function hoseReach(f) {
  var x = hoseMouthX(f), y = hoseMouthY(f), most = f.num.reach * TS, up = hoseUp(f), d;
  for (d = 0; d < most; d += 8) if (isBlocking(tileAt(Math.floor((x + f.facing * (up ? d * HOSE_SLOPE : d)) / TS), Math.floor((up ? y - d : y) / TS)))) return d;
  return most;
}
// Is this box in the water?
function hoseWets(f, e, low) {
  var x = hoseMouthX(f), y = hoseMouthY(f), d = f.facing, n = f.n1, a, b;
  if (!hoseUp(f)) { a = d > 0 ? x : x - n; return e.x < a + n && e.x + e.w > a && e.y < y + 7 + (low || 0) && e.y + e.h > y - 7; }
  if (e.y > y || e.y + e.h < y - n) return false;
  a = x + d * Math.max(0, y - e.y - e.h) * HOSE_SLOPE; b = x + d * Math.min(n, y - e.y) * HOSE_SLOPE;
  return e.x < Math.max(a, b) + 9 && e.x + e.w > Math.min(a, b) - 9;
}
function hoseCares(f, tiles) {
  var dx = Math.abs(w1gMid(P) - w1gMid(f)), dy = f.y + f.h - P.y - P.h;
  return dx < tiles * TS && dy > -TS * 3 && dy < TS * (hoseUp(f) ? 10 : 5);
}
function hoseFace(f) { var d = w1gMid(P) - w1gMid(f); if (Math.abs(d) > 10) f.facing = d > 0 ? 1 : -1; }

function stepHose(f, dt) {
  var n = f.num, i, g;
  f.vx = 0;
  if (f.t1 > 0) f.t1 -= dt;
  f.v0 = approach(f.v0, f.s0 === 0 ? 0 : 1, dt * 4.5);
  f.v1 = approach(f.v1, f.s0 === 5 ? 1 : 0, dt * (f.s0 === 5 ? 4 : 6));
  if (f.s0 === 0) {
    if (f.t1 <= 0) { f.t1 = 1.9; if (hoseCares(f, 14)) foeSound(f, 'w01.hosesnore'); }
    if (hoseCares(f, n.near)) { hoseFace(f); f.s0 = 1; f.t0 = 0.28; foeSound(f, 'w01.hosewake'); fxDust(w1gMid(f), f.y + f.h, 0, 5); }
  } else if (f.s0 === 1) {
    f.t0 -= dt; if (f.t0 <= 0) f.s0 = 3;
  } else if (f.s0 === 2) {
    f.t0 -= dt; hoseFace(f);
    if (!hoseCares(f, n.near + 4)) { f.s0 = 0; f.t1 = 1; }
    else if (f.t0 <= 0) f.s0 = 3;
  } else if (f.s0 === 3) {
    if (f.tellT <= 0) foeSound(f, 'w01.hosebulge');
    if (!foeTell(f, n.tell)) { f.s0 = 4; f.t0 = n.jet; f.n0 = 0; f.n1 = 0; foeSound(f, 'w01.hosejet'); feelShake(0.12); }
  } else if (f.s0 === 4) {
    f.t0 -= dt;
    f.n1 = Math.min(hoseReach(f), f.n1 + 1500 * dt);
    if (hoseWets(f, P) && P.ryeT <= 0) {
      if (!f.n0 && playerHurt(n.wet, f.facing)) f.n0 = 1;
      if (!hoseUp(f)) P.airX = f.facing * n.push; else if (P.vy > -260) P.vy = Math.max(P.vy - 5200 * dt, -260);
    }
    for (i = 0; i < Foes.n; i++) {
      g = Foes.a[i];
      if (g === f || !g.alive || g.def.boss || g.kind === f.kind || !hoseWets(f, g, 26) || foeUntouchable(g)) continue;
      if (g.kind === FOE_DOG) hoseDogOff(g, f.facing);
      else { moveEntity(g, f.facing * 220 * dt, 0); if (g.flash <= 0) foeHurt(g, 1, f.facing, 'blast'); }
    }
    if (f.t0 <= 0) { f.s0 = 5; f.t0 = n.rest; f.n1 = 0; if (!f.n0) f.s2++; foeSound(f, f.n0 ? 'w01.hosehee' : 'w01.hoseempty'); }
  } else if (f.s0 === 5) {
    f.t0 -= dt;
    if (f.t1 <= 0) { f.t1 = 0.38; foeSound(f, 'w01.hosedrip'); }
    if (f.t0 <= 0) { f.s0 = 2; f.t0 = n.sway; f.n0 = 0; }
  } else {
    // The bulge has turned round. Nobody is hurt by it now: he may run straight through.
    f.safeT = 0.1; f.t0 -= dt;
    if (f.t0 <= 0) { hoseBurst(f, false); return; }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}

// A dog that has been wet does not fight. It howls, and it is off.
var HOSE_DOG = { dmg: 0, r: 0, life: 1.5, g: 0, thru: true, draw: function (s, cx, cy) {
  var k = (s.age * 3.4) % 1, x = Math.round(s.x - cx), y = Math.round(s.y - cy - Math.sin(k * Math.PI) * 20);
  sprDraw(bx, 'dog.leap', s.age * 12 | 0, x, y, s.vx < 0);
  for (var i = 0; i < 4; i++) thR(i & 1 ? W1G.waterL : W1G.water, x - (s.vx > 0 ? 1 : -1) * (16 + i * 9) + (s.age * 90 + i * 7) % 6, y - 22 + ((s.age * 200 + i * 13) % 26), 3, 3);
} };
function hoseDogOff(g, dir) {
  var x = w1gMid(g), y = g.y + g.h;
  foeSound(g, 'w01.dogwet');
  foeHurt(g, 99, dir, 'blast');
  if (g.alive) return;
  g.dieT = 0;
  var s = shotFire(x, y, dir * 430, 0, 2, HOSE_DOG);
  if (s) { s.owner = null; s.sent = true; }                // `sent`: it does not look for him, and nobody can send it back
}

function hoseBurst(f, cut) {
  var x = w1gMid(f), y = f.y + f.h, i, g, first = !f.paid, t;
  foeHurt(f, 99, f.facing, 'burst');
  if (f.alive) return;
  f.dieT = 0;
  if (first) P.score += 150;                               // twice what it is worth
  sfx('w01.hoseburst', x, y - 30); feelHit(0.6, x, y - 30); feelShake(0.3);
  fxRing(x, y - 34, f.num.ring * TS, W1G.waterL); fxChips(x, y - 40, 7, W1G.green); fxSpark(x, y - 40, 0, 6, W1G.brassL);
  for (i = 0; i < Foes.n; i++) {
    g = Foes.a[i];
    if (g === f || !g.alive || g.def.boss || Math.abs(w1gMid(g) - x) > f.num.ring * TS || Math.abs(g.y + g.h * 0.5 - y + 34) > f.num.ring * TS || foeUntouchable(g)) continue;
    var d = w1gMid(g) >= x ? 1 : -1;
    if (g.kind === FOE_DOG) hoseDogOff(g, d); else foeHurt(g, 3, d, 'blast');
  }
  t = thingSpawn(TH_HOSEBLOOM, x - TS, y - TS * 2, TS * 2, null);
  if (t) { t.n0 = Foes.a.indexOf(f) + 1; t.s0 = cut ? 1 : 0; t.s1 = f.facing; t.v0 = f.num.ring; }
}

var FOE_HOSEPIPE = foeKind({
  id: 'hosepipe', name: 'COBRA HOSE', w: 2, h: 2.2, hp: 3, touch: 10, score: 150, heavy: true, stun: 0.6, col: W1G.green,
  tip: 'A garden hose that thinks it is a cobra. A bulge runs through it, then it spits seven tiles far: duck, jump, or throw a letter into its mouth while the bulge runs.',
  num: { near: 11, tell: 0.9, jet: 0.9, rest: 1.2, sway: 0.55, reach: 7, wet: 8, push: 330, ring: 4, up: 0 },
  // Spits steeply upwards: it guards a line or a roof.
  vars: { up: { name: 'COBRA HOSE, SPITS UP', num: { up: 1 } } },
  revive: function (f) { f.facing = f.faceHome; f.t1 = 0.5 + (f.homeX / TS % 5) * 0.3; },
  step: stepHose,
  untouchable: function (f) { return f.s0 === 6; },
  hit: function (f, how, dirX) {
    if (how === 'burst') return;
    if (f.s0 === 6) return 'eat';
    if (how === 'stomp') { if (f.s0) { f.s0 = 5; f.t0 = f.num.rest * 0.7; f.n1 = 0; } return; }
    var inMouth = hoseUp(f) ? FoeAt.y < f.y + 30 : dirX === -f.facing && Math.abs(FoeAt.y - hoseMouthY(f)) < 20;
    if (how === 'mail' && f.s0 === 3 && inMouth) {
      f.s0 = 6; f.t0 = 0.6; f.n1 = 0;
      sfx('w01.hosegulp', w1gMid(f), f.y); feelHit(0.3, hoseMouthX(f), hoseMouthY(f)); fxPaper(hoseMouthX(f), hoseMouthY(f), f.facing, 5); fxStar(hoseMouthX(f), hoseMouthY(f), 4);
      return 'eat';
    }
    if (how === 'blast' && f.s0 >= 3) { hoseBurst(f, false); return 'eat'; }
    foeSound(f, 'w01.gong');
    if (f.s0 === 0) { hoseFace(f); f.s0 = 1; f.t0 = 0.4; }
  },
  anim: function () { return 'hosepipe.reel'; },
  paint: hosePaint, over: hoseOver
});

// ---- how the hose is drawn: a line of discs along a bend, so the bulge can run through every bit of it ----
var HOSE_LAYER = ['hosepipe.ink', 'hosepipe.dark', 'hosepipe.skin', 'hosepipe.shine'];
var HOSE_N = 20, HOSE_PX = [], HOSE_PY = [];
var HOSE_LIE = [[-10, 14], [4, 6], [18, 6], [30, 6], [24, 7], [14, 9], [20, 12]];
var HOSE_REAR = [[-10, 14], [6, 6], [22, 9], [25, 24], [10, 36], [6, 52], [22, 60]];
var HOSE_LIMP = [[-10, 14], [6, 6], [20, 8], [21, 24], [12, 42], [20, 56], [35, 42]];
var HOSE_STAND = [[-10, 14], [6, 6], [20, 8], [22, 24], [8, 36], [0, 52], [6, 70]];
var HOSE_C = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
function hoseBend(f) {
  var up = hoseUp(f), i, k, a, b, t = f.age / 60, rise = f.v0 * f.v0 * (3 - 2 * f.v0), top = up ? HOSE_STAND : HOSE_REAR;
  var tell = f.s0 === 3 && f.tellDur > 0 ? 1 - f.tellT / f.tellDur : 0, back = f.s0 === 3 ? tell * 7 : f.s0 === 4 ? 2 + (f.age & 2) : 0, awake = f.stunT > 0 ? 0 : 1;
  for (i = 0; i < 7; i++) for (k = 0; k < 2; k++) {
    a = HOSE_LIE[i][k]; b = top[i][k];
    b += (HOSE_LIMP[i][k] - b) * f.v1;
    HOSE_C[i][k] = a + (b - a) * rise;
  }
  // The sway of a snake, more of it the higher up. While it takes aim it stands still.
  var sw = rise * (1 - f.v1) * (f.s0 === 2 || f.s0 === 1 ? 1 : f.s0 === 3 ? 0.35 : 0) * awake;
  for (i = 3; i < 7; i++) { HOSE_C[i][0] += Math.sin(t * 5.2 - i * 0.7) * sw * (i - 2) * 1.6; HOSE_C[i][1] += Math.sin(t * 10.4 - i) * sw; }
  for (i = 4; i < 7; i++) if (up) HOSE_C[i][1] -= back * (i - 3) * 0.3; else HOSE_C[i][0] -= back * (i - 3) * 0.33;
  for (i = 0; i < HOSE_N; i++) {
    var u = i / (HOSE_N - 1) * 6, j = Math.min(5, Math.floor(u)), v = u - j, p0 = HOSE_C[Math.max(0, j - 1)], p1 = HOSE_C[j], p2 = HOSE_C[j + 1], p3 = HOSE_C[Math.min(6, j + 2)];
    HOSE_PX[i] = 0.5 * (2 * p1[0] + (p2[0] - p0[0]) * v + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * v * v + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * v * v * v);
    HOSE_PY[i] = 0.5 * (2 * p1[1] + (p2[1] - p0[1]) * v + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * v * v + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * v * v * v);
  }
}
// Where the fat bit is, 0 at the reel to 1 at the mouth; -1 none.
function hoseBulge(f) {
  if (f.s0 === 3 && f.tellDur > 0) return (1 - f.tellT / f.tellDur) * 0.94;
  if (f.s0 === 6) return Math.max(-1, (f.t0 / 0.6 - 0.45) * 1.8);
  return -1;
}
function hoseAngle(f) {
  var rear = hoseUp(f) ? 70 : 0, a = -12 + (rear + 12) * f.v0;
  a += (-75 - a) * f.v1;
  if (f.s0 === 2 || f.s0 === 1) a += Math.sin(f.age / 60 * 5.2 - 5) * 9;
  if (f.s0 === 6) a = 20;
  return a;
}
function hosePaint(f, cx, cy) {
  if (!f.alive) return false;                              // its own end is painted: hosepipe.die
  var d = f.facing, x = Math.round(w1gMid(f) - cx), y = Math.round(f.y + f.h - cy), i, r, b = hoseBulge(f), art = sprHas('hosepipe.reel');
  var swell = f.s0 === 6 ? Math.max(0, Math.min(1, (0.6 - f.t0) / 0.5)) : 0, shake = f.s0 === 6 ? ((f.age & 2) - 1) * Math.round(1 + swell * 2) : 0;
  hoseBend(f);
  if (art) sprDraw(bx, 'hosepipe.reel', f.s0 === 6 ? 1 + Math.min(3, swell * 4 | 0) : 0, x + shake, y, d < 0);
  else { w1gDisc(x - d * 14, y - 28, 26 + swell * 14, W1G.ink); w1gDisc(x - d * 14, y - 28, 24 + swell * 14, W1G.green); w1gDisc(x - d * 14, y - 28, 8, W1G.brass); }
  if (art && f.v0 < 0.5) sprDraw(bx, 'hosepipe.coil', 0, x, y, d < 0);
  for (var pass = 0; pass < 4; pass++) for (i = 0; i < HOSE_N; i++) {
    var q = (i / (HOSE_N - 1) - b) / 0.10; r = 5 + (b >= 0 ? Math.round(9 * Math.exp(-q * q)) : 0) + (f.s0 === 4 ? (i + (f.age >> 1)) % 3 === 0 ? 1 : 0 : 0);
    var hx = x + d * Math.round(HOSE_PX[i]), hy = Math.min(y - Math.round(HOSE_PY[i]), y - r - 1);   // on the lawn, however fat
    if (art) sprDraw(bx, HOSE_LAYER[pass], r - 4, hx, hy, false);
    else if (pass < 2) w1gDisc(hx, hy, pass ? r : r + 2, pass ? W1G.green : W1G.ink);
  }
  var a = hoseAngle(f), ex = foeOuch(f) ? 3 : f.s0 === 6 ? 2 : f.s0 === 0 ? 1 : f.s0 === 5 ? (f.n0 ? 5 : 4) : 0;
  hx = x + d * Math.round(HOSE_PX[HOSE_N - 1]); hy = y - Math.round(HOSE_PY[HOSE_N - 1]);
  if (art) sprDraw(bx, 'hosepipe.head' + ex, Math.max(0, Math.min(10, Math.round((a + 75) / 15))), hx, hy, d < 0);
  else for (i = 0; i < 12; i++) w1gDisc(hx + d * Math.cos(a / 57.3) * i * 2, hy - Math.sin(a / 57.3) * i * 2, 7, i > 8 ? W1G.brassL : W1G.brass);
  return true;
}
// The water, the drips and the bubble: as long as they like, and never lit up with the wind-up.
function hoseOver(f, cx, cy) {
  var d = f.facing, x = Math.round(hoseMouthX(f) - cx), y = Math.round(hoseMouthY(f) - cy), i, art = sprHas('hosepipe.jet'), n = f.n1, k = (f.age >> 1) & 3;
  if (f.s0 === 4 && n > 0) {
    if (!hoseUp(f)) {
      for (i = 0; i < n; i += 32) {
        var w = Math.min(32, n - i);
        if (art) { bx.save(); bx.beginPath(); bx.rect(d > 0 ? x + i : x - i - w, y - 20, w, 40); bx.clip(); sprDraw(bx, 'hosepipe.jet', k, x + d * i, y, d < 0); bx.restore(); }
        else { thR(W1G.waterD, d > 0 ? x + i : x - i - w, y - 8, w, 16); thR(W1G.water, d > 0 ? x + i : x - i - w, y - 6, w, 11); thR(W1G.waterL, d > 0 ? x + i : x - i - w, y - 4, w, 3); }
      }
      if (art) sprDraw(bx, 'hosepipe.splash', k, x + d * n, y, d < 0);
    } else {
      for (i = 0; i < n; i += 32) {
        if (art) sprDraw(bx, 'hosepipe.jetup', k, x + d * i * HOSE_SLOPE, y - i, d < 0);
        else thR(W1G.water, x + Math.round(d * (i + 16) * HOSE_SLOPE) - 7, y - i - 32, 14, 32);
      }
      if (art) sprDraw(bx, 'hosepipe.splashup', k, x + Math.round(d * n * HOSE_SLOPE), y - n, d < 0);
    }
  }
  if (f.s0 === 0 && f.v0 < 0.1) {                         // a bubble at its nose, in and out with the snoring
    var br = Math.round(3 + Math.sin(f.age / 60 * 3.3) * 3 + 2), bxx = x - d * 4, by = Math.round(f.y + f.h - cy) - 16;
    if (art) sprDraw(bx, br > 5 ? 'hosepipe.bubble1' : 'hosepipe.bubble0', br > 5 ? (br > 6 ? 1 : 0) : br > 3 ? 1 : 0, bxx, by, false);
  } else if (f.s0 === 5) {
    var q = (f.age % 24) / 24, mx = Math.round(w1gMid(f) - cx) + d * 40, my = Math.round(f.y + f.h - cy) - 22;
    thR(W1G.waterL, mx, my + Math.round(q * q * 18), 3, 5); thR(W1G.water, mx, my + Math.round(q * q * 18) + 3, 3, 2);
  }
}

// ---- what is left of it: a ring of water, a puddle, and something that has been waiting for rain ----
// t0 its age. s0: 1 it was cut, so a fountain stands there for a while. n0: whose place it is
var BLOOM_FOUNTAIN = 3.2;
var TH_HOSEBLOOM = thingKind({
  id: 'hosebloom', name: 'Flower where a hose stood', w: 2, h: 2, own: true,
  step: function (t, dt) {
    var f = t.n0 > 0 ? Foes.a[t.n0 - 1] : null;
    if (f && f.alive) { t.gone = true; return; }
    if (t.t0 < 0.35 && t.t0 + dt >= 0.35) thingSfx(t, 'w01.bloom');
    t.t0 += dt; if (t.t1 > 0) t.t1 -= dt; if (t.t2 > 0) t.t2 -= dt;
  },
  // The fountain gives him a lift, once a visit.
  zone: function (t) {
    if (!t.s0 || t.t0 > BLOOM_FOUNTAIN || t.t0 < 0.15 || t.t2 > 0 || P.vy < -300 || P.ride) return;
    t.t2 = 0.6; surfaceThrow(P, 980, 0); thingSfx(t, 'w01.hosejet'); fxChips(w1gMid(P), P.y + P.h, 5, W1G.waterL);
  },
  mail: function (t) { t.t1 = 0.5; return false; },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x + t.w * 0.5 - cx), y = Math.round(t.y + t.h - cy), a = t.t0, i, k;
    if (sprHas('hosepipe.bloom')) {
      sprDraw(bx, 'hosepipe.puddle', 0, x, y, false);
      if (a > 0.35) sprDraw(bx, 'hosepipe.bloom', Math.min(5, (a - 0.35) * 14 | 0) + (a > 0.9 ? (t.t1 > 0 ? 1 + (a * 12 & 1) : (a * 2.2 | 0) & 1) : 0), x, y, t.s1 < 0);
    } else if (a > 0.35) { thR(W1G.green, x - 2, y - 40, 4, 40); w1gDisc(x, y - 44, 12, W1G.brassL); w1gDisc(x, y - 44, 5, W1G.brassD); }
    if (t.s0 && a < BLOOM_FOUNTAIN) {
      var h = Math.round(Math.min(1, a * 5) * Math.min(1, (BLOOM_FOUNTAIN - a) * 2.5) * 150);
      for (i = 0; i < h; i += 32) if (sprHas('hosepipe.spout')) sprDraw(bx, 'hosepipe.spout', (a * 20 | 0) & 3, x, y - i, false); else thR(W1G.water, x - 8, y - i - 32, 16, 32);
      if (sprHas('hosepipe.spouttop')) sprDraw(bx, 'hosepipe.spouttop', (a * 16 | 0) & 3, x, y - h, false);
    }
    // the ring: drops that fly out and come down
    if (a < 0.62) for (i = 0; i < 22; i++) {
      var q = i / 22 * 6.283, r = t.v0 * TS * Math.min(1, a / 0.34) * (0.8 + (i * 7 % 5) * 0.06), fall = Math.max(0, a - 0.3);
      k = Math.max(2, Math.round((1 - a / 0.62) * 9)); var dx = x + Math.round(Math.cos(q) * r), dy = y - 34 + Math.round(Math.sin(q) * r * 0.86 + fall * fall * 900);
      if (dy > y - 2) continue;
      w1gDrop(dx, dy, k);
    }
  }
});

// ===========================================================================
// THE MOWER.  s0: 0 parked, 1 mowing, 2 turning round, 3 somebody's shins are in the way
//   s1 which way it drives. v0 its speed now, px/s. t0 how long the turn still takes. t1 turbo left. t2 its next sound. n0 the button is in (for the picture)
//   v1: its stripe's place in Things plus one. The deck is MOW_H over the lawn whatever row the level says: it looks for its own ground
// ===========================================================================
var MOW_SEEN = { x: 0, y: 0 };                          // where the picture is, for what stands still beside a mower that moves
var MOW_H = 42, MOW_HARD = 1080;                          // px; and how hard he has to come down on it to set it off, px/s
function mowButtonX(t) { return t.s1 > 0 ? t.x - 4 : t.x + t.w + 4; }
function mowTurbo(t) {
  if (t.t1 < t.num.secs - 0.4) { thingSfx(t, 'w01.mowturbo'); feelShake(0.2); fxCloud(mowButtonX(t), t.y + MOW_H, -t.s1, 6, W1G.grass); }
  t.t1 = t.num.secs; t.n0 = 0.3; if (t.s0 === 0) t.s0 = 1;
}
// Is there lawn to drive on `ahead` px in front of it, and no wall?
function mowWay(t, dir) {
  var x = Math.floor(((dir > 0 ? t.x + t.w : t.x) + dir * 6) / TS), y = Math.round((t.y + MOW_H) / TS);
  return isBlocking(tileAt(x, y)) && !isBlocking(tileAt(x, y - 1));
}
function mowHome(t) {
  t.x = t.homeX; t.s0 = 0; t.s1 = t.num.run < 0 ? -1 : 1; t.v0 = t.t0 = t.t1 = t.t2 = t.n0 = 0;
}
var TH_MOWER = thingKind({
  id: 'mower', name: 'Robot mower', w: 3, h: 1, stand: true,
  tip: 'A friendly robot mower. It drives to and fro over the lawn and carries him on its back; dogs keep off. A letter on the red button behind it, or a hard landing, and it races for three seconds. It shaves gnomes, mows flowers and cuts hoses. Put it on the lawn: it finds its height by itself.',
  props: {
    run: { def: 24, min: -80, max: 80, step: 1, name: 'Drives this far and back (tiles, minus is left)' },
    speed: { def: 4, min: 1, max: 9, step: 0.5, name: 'Speed (tiles a second)' },
    turbo: { def: 10, min: 4, max: 14, step: 0.5, name: 'Speed after the button (tiles a second)' },
    secs: { def: 3, min: 0, max: 10, step: 0.5, name: 'How long that lasts (s)' },
    wait: { def: 0, min: 0, max: 1, step: 1, name: 'Sleeps until somebody jumps on it (1 yes)' }
  },
  reset: function (t) {
    t.y = t.py = t.homeY = w1gGround(t.homeX + t.w * 0.5, t.ty) - MOW_H; t.v1 = 0;
    mowHome(t);
  },
  respawn: function (t) { if (!t.rider) { mowHome(t); t.px = t.x; } },
  signal: function (t, on) { t.on = on; if (on && !t.s0) { t.s0 = 1; thingSfx(t, 'w01.mowstart'); } },
  step: mowStep,
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  land: function (t, e, speed) {
    if (e !== P) return;
    if ((speed >= MOW_HARD || t.num.wait) && t.num.secs > 0) mowTurbo(t); else thingSfx(t, 'w01.mowbeep');
  },
  drawBack: function (t, cx, cy) { MOW_SEEN.x = cx; MOW_SEEN.y = cy; },
  draw: mowDraw
});
function mowShave(t, x, lawn, n) {
  var g = thingSpawn(TH_SHAVEN, x - TS * 0.5, lawn - TS * 2, TS, null);
  if (g) { g.s0 = (n * 7 + 3) % 3; thingSfx(g, 'w01.shave'); fxCloud(x, lawn - 20, t.s1, 5, '#f0e8dc'); fxCloud(x, lawn - 20, -t.s1, 4, '#f0e8dc'); fxStar(x, lawn - 40, 3); }
}
function mowStep(t, dt) {
  var i, f, m, run = t.num.run * TS, lo = Math.min(0, run), hi = Math.max(0, run), feet = P.y + P.h, lawn = t.y + MOW_H;
  if (t.n0 > 0) t.n0 -= dt;
  if (t.t1 > 0) t.t1 = Math.max(0, t.t1 - dt);
  // Letters on the button. It stands higher than the box, so the mower looks for them itself.
  var bxx = mowButtonX(t), by = t.y - 10;
  for (i = 0; i < Toss.n && t.num.secs > 0; i++) {
    m = Toss.a[i];
    if (Math.abs(m.x - bxx) < 17 && Math.abs(m.y - by) < 17) { fxPaper(m.x, m.y, m.vx > 0 ? -1 : 1, 3); if (!m.pass) { tossKill(i); i--; } mowTurbo(t); }
  }
  if (t.s0 === 0) {
    if (t.num.wait || (t.link ? !t.on : Math.abs(w1gMid(P) - w1gMid(t)) > TS * 13 || Math.abs(feet - lawn) > TS * 10)) return;
    t.s0 = 1; thingSfx(t, 'w01.mowstart');
  }
  var fast = t.t1 > 0;
  // Dogs jump out of its way, right over it, and nobody bites a man who rides.
  for (i = 0; i < Foes.n; i++) {
    f = Foes.a[i];
    if (!f.alive || Math.abs(f.y + f.h - lawn) > TS * 6) continue;
    var ahead = (w1gMid(f) - w1gMid(t)) * t.s1;
    if (f.kind === FOE_DOG) {
      if (t.rider && Math.abs(ahead) < TS * 6) { f.safeT = 0.12; if (f.grounded) f.t0 = Math.max(f.t0, 0.25); }
      // One that came down on the lid touches it once, like a hot stove, and is off over the back.
      if (f.grounded && f.y + f.h < lawn - 20 && f.y + f.h > t.y - 6 && f.x + f.w > t.x && f.x < t.x + t.w) {
        f.vy = -430; f.vx = -t.s1 * 300; f.facing = -t.s1; f.grounded = false; f.t0 = 0.9; f.safeT = 0.8; foeSound(f, 'w01.dogwet');
      } else if (f.grounded && ahead > t.w * 0.2 && ahead < t.w * 0.5 + TS * (fast ? 2.4 : 1.5)) {
        f.vy = -560; f.vx = -t.s1 * 210; f.facing = t.s1; f.grounded = false; f.t0 = 0.9; f.safeT = 0.8; foeSound(f, 'w01.dogwet'); fxDust(w1gMid(f), lawn, -t.s1, 4);
      }
    } else if (f.kind === FOE_HOSEPIPE && f.s0 !== 6 && ahead > -t.w * 0.5 && ahead < t.w * 0.5 + (t.rider ? 34 : 12)) { thingSfx(t, 'w01.snip'); hoseBurst(f, true); }
    // A real one among the statues fares no better while he rides: it is shorn, and stands there and says nothing more.
    else if (f.kind === FOE_GNOME && t.rider && !f.v && Math.abs(f.y + f.h - lawn) < 6 && ahead > -t.w * 0.5 && ahead < t.w * 0.5 + 30) {
      if (f.s0 === 0) gnomeWake(f);
      if (foeHurt(f, 99, t.s1, 'blast') !== false && !f.alive) { f.dieT = 0; mowShave(t, w1gMid(f), lawn, f.homeX / TS | 0); }
    }
  }
  if (t.s0 === 2) {
    t.v0 = 0; t.t0 -= dt;
    if (t.t0 <= 0) { t.s0 = 1; t.s1 = -t.s1; }
    return;
  }
  // Somebody's legs right in front of it: it stops, and hoots.
  var front = t.s1 > 0 ? t.x + t.w : t.x, gap = t.s1 > 0 ? P.x - front : front - P.x - P.w;
  if (P.ride !== t && gap > -14 && gap < 8 && feet > t.y + 14 && P.y < lawn) {
    if (t.s0 !== 3) t.t2 = 0;
    t.s0 = 3; t.v0 = 0;
    if (t.t2 <= 0) { t.t2 = 0.9; thingSfx(t, 'w01.mowhoot'); }
    t.t2 -= dt; return;
  }
  if (t.s0 === 3) { t.s0 = 1; t.t2 = 0; }
  t.v0 = approach(t.v0, t.s1 * (fast ? Math.max(t.num.turbo, t.num.speed) : t.num.speed) * TS, (fast ? 1500 : 500) * dt);
  if (t.v0 * t.s1 > 0) {
    var nx = t.x + t.v0 * dt, end = t.homeX + (t.s1 > 0 ? hi : lo);
    if ((nx - end) * t.s1 >= 0) nx = end;
    t.x = nx;
    // Up there he runs against its nose and no further: he comes off with a jump, or over the back, never by just holding the stick.
    if (P.ride === t && P.grounded) {
      var over = t.s1 > 0 ? P.x + P.w - (t.px + t.w - 12) : t.px + 12 - P.x;
      if (over > 0) { P.x -= over * t.s1; if (P.vx * t.s1 > 0) P.vx = 0; }
    }
    if (nx === end || !mowWay(t, t.s1)) { t.s0 = 2; t.t0 = 0.34; t.v0 = 0; thingSfx(t, 'w01.mowbeep'); }
  }
  t.t2 -= dt;
  if (t.t2 <= 0) { t.t2 = fast ? 0.09 : 0.17; thingSfx(t, fast ? 'w01.mowfast' : 'w01.mowhum'); fxChips(t.s1 > 0 ? t.x + 8 : t.x + t.w - 8, lawn - 6, fast ? 4 : 1, i & 1 ? W1G.grass : W1G.greenL); }
  // A gnome under the blade keeps everything but his beard.
  for (i = 0; i < World.decoys.length && i < 31; i++) {
    var d = World.decoys[i], dx = d.tx * TS + TS * 0.5;
    if ((t.s2 >> i & 1) || Math.abs(d.ty * TS - lawn) > 4 || dx < t.x + 8 || dx > t.x + t.w - 8) continue;
    t.s2 |= 1 << i;
    mowShave(t, dx, lawn, d.tx);
  }
  // What it has mown.
  var st = t.v1 > 0 ? Things.a[t.v1 - 1] : null;
  if (!st) { st = thingSpawn(TH_STRIPE, t.x, lawn - TS, t.w, null); if (st) { t.v1 = Things.a.indexOf(st) + 1; st.n0 = t.x + 10; st.n1 = t.x + t.w - 10; } }
  if (st) { st.n0 = Math.min(st.n0, t.x + 10); st.n1 = Math.max(st.n1, t.x + t.w - 10); st.x = st.px = st.n0; st.w = st.n1 - st.n0; }
}
var TH_SHAVEN = thingKind({ id: 'shaven', name: 'Gnome without a beard', w: 1, h: 2, own: true, step: function (t, dt) { t.t0 += dt; },
  draw: function (t, cx, cy) { if (!shavenUnder(t)) shavenDraw(t, cx, cy); } });
// While a mower stands over him it is in front of him, so it draws him itself, first.
function shavenUnder(t) { for (var i = 0; i < Things.n; i++) { var m = Things.a[i]; if (m.kind === TH_MOWER && Math.abs(w1gMid(m) - w1gMid(t)) < 110 && Math.abs(m.y + MOW_H - t.y - t.h) < 8) return true; } return false; }
function shavenDraw(t, cx, cy) { sprDraw(bx, 'w01.shaven', t.s0, Math.round(t.x + t.w * 0.5 - cx) + (t.t0 < 0.4 ? ((t.t0 * 40) & 1) * 2 - 1 : 0), Math.round(t.y + t.h - cy), false); }
var TH_STRIPE = thingKind({ id: 'mownstripe', name: 'Mown lawn', w: 3, h: 1, own: true,
  draw: function (t, cx, cy) {
    var y = Math.round(t.y + t.h - cy), a = Math.max(t.n0, cx - 8), b = Math.min(t.n1, cx + view.w + 8), q;
    if (b <= a) return;
    if (!sprHas('w01.mown')) { thR('#b8e070', Math.round(a - cx), y, Math.round(b - a), 4); return; }
    bx.save(); bx.beginPath(); bx.rect(Math.round(a - cx), y - 8, Math.round(b - a), 24); bx.clip();
    for (q = Math.floor(a / 128) * 128; q < b; q += 128) sprDraw(bx, 'w01.mown', 0, Math.round(q - cx), y, false);
    bx.restore();
  } });
function mowDraw(t, cx, cy) {
  var x = Math.round(t.x + t.w * 0.5 - cx), y = Math.round(t.y + MOW_H - cy), d = t.s1, fast = t.t1 > 0 && t.s0 === 1, now = Things.now;
  var roll = Math.floor(t.x / (fast ? 9 : 5)) & 3, face = t.s0 === 3 ? 3 : t.s0 === 2 ? 2 : fast ? 1 : t.s0 === 0 ? 4 : 0;
  if (!sprHas('w01.mower')) {
    thR(W1G.ink, x - 48, y - MOW_H, 96, 32); thR(W1G.yellow, x - 46, y - MOW_H + 2, 92, 28); thR(W1G.yellowL, x - 48, y - MOW_H, 96, 2);
    w1gDisc(x - 28, y - 10, 10, W1G.ink); w1gDisc(x + 28, y - 10, 10, W1G.ink); thR(W1G.ink, x + d * 30 - 14, y - 34, 28, 14); thR(W1G.waterL, x + d * 30 - 8, y - 30, 4, 6); thR(W1G.waterL, x + d * 30 + 4, y - 30, 4, 6);
    w1gDisc(x - d * 52, y - 52, 9, t.n0 > 0 ? W1G.redL : W1G.red); return;
  }
  for (var i = 0; i < Things.n; i++) { var g = Things.a[i]; if (g.kind === TH_SHAVEN && !g.gone && Math.abs(w1gMid(t) - w1gMid(g)) < 110 && Math.abs(g.y + g.h - t.y - MOW_H) < 8) shavenDraw(g, MOW_SEEN.x, MOW_SEEN.y); }
  var wave = (now * (fast ? 22 : 9) | 0) & 3;
  sprDraw(bx, fast ? 'w01.mowflagfast' : 'w01.mowflag', wave, x - d * 45, y - MOW_H + 6, d < 0);
  sprDraw(bx, 'w01.mowbutton', t.n0 > 0 ? 1 : 0, x - d * 52, y - 52, d < 0);
  sprDraw(bx, 'w01.mower', roll, x, y, d < 0);
  sprDraw(bx, 'w01.mowface', face * 2 + ((now * 0.45) % 1 < 0.05 ? 1 : 0), x + d * 34, y - 24, d < 0);
  if (fast) sprDraw(bx, 'w01.mowspray', (now * 24 | 0) & 3, x - d * 50, y, d < 0);
}

// ===========================================================================
// POSIES. Flowers he runs through, throws at, and mows. n0: how many are down, one bit each. t0: the nodding
// ===========================================================================
var TH_POSIES = thingKind({
  id: 'posies', name: 'Flower bed', w: 3, h: 1, stretch: 'x',
  tip: 'Flowers on the lawn. They nod when he runs through them, lose their heads to a letter, and the mower mows them.',
  reset: function (t) { t.n0 = 0; },
  respawn: function (t) { t.n0 = 0; },
  step: function (t, dt) {
    if (t.t0 > 0) t.t0 -= dt;
    if (t.t1 > 0) t.t1 -= dt;
    for (var i = 0; i < Things.n; i++) {
      var m = Things.a[i];
      if (m.kind !== TH_MOWER || m.x + m.w < t.x || m.x > t.x + t.w || Math.abs(m.y + MOW_H - t.y - t.h) > 8) continue;
      for (var k = 0; k < posyN(t); k++) { var x = t.x + 8 + k * 16; if (x > m.x + 8 && x < m.x + m.w - 8) posyCut(t, k, m.s1); }
    }
  },
  zone: function (t) {
    if (Math.abs(P.vx) < 60 && P.grounded) return;
    if (t.t1 <= 0) { t.t1 = 0.12; t.t0 = 0.5; if (t.n0 !== (1 << posyN(t)) - 1) { thingSfx(t, 'w01.petal'); fxPaper(w1gMid(P), t.y + 12, P.vx > 0 ? 1 : -1, 1, ['#f08ca0', '#ffe08a', '#f4ecdc'][(P.x / 40 | 0) % 3 | 0]); } }
  },
  mail: function (t, m) { posyCut(t, Math.floor((m.x - t.x) / 16), m.vx > 0 ? 1 : -1); return false; },
  draw: function (t, cx, cy) {
    var y = Math.round(t.y + t.h - cy);
    for (var k = 0; k < posyN(t); k++) {
      var x = Math.round(t.x + 8 + k * 16 - cx), c = (t.tx + k * 5 + (k >> 1)) % 4, down = t.n0 >> k & 1;
      var near = Math.abs(P.x + P.w * 0.5 - t.x - 8 - k * 16) < 26 && t.t0 > 0 ? (P.vx > 0 ? 1 : -1) * 3 : Math.round(Math.sin(Things.now * 1.6 + k + t.tx) * 1);
      if (sprHas('w01.posy')) sprDraw(bx, 'w01.posy', down ? 4 : c, x + (down ? 0 : near), y, false);
      else { thR(W1G.green, x - 1, y - (down ? 5 : 20), 2, down ? 5 : 20); if (!down) w1gDisc(x + near, y - 22, 5, ['#f08ca0', '#ffe08a', '#f4ecdc', '#d86a9c'][c]); }
    }
  }
});
function posyN(t) { return Math.min(30, Math.floor(t.w / 16)); }
function posyCut(t, k, dir) {
  if (k < 0 || k >= posyN(t) || t.n0 >> k & 1) return;
  t.n0 |= 1 << k;
  thingSfx(t, 'w01.snip'); fxPaper(t.x + 8 + k * 16, t.y + 10, dir, 3, ['#f08ca0', '#ffe08a', '#f4ecdc', '#d86a9c'][(t.tx + k * 5 + (k >> 1)) % 4]);
}

// ===========================================================================
// THE POOL. It stands on the lawn, one tile high, full of water: who comes down in it goes up again. v0: the splash, t0 its age. v1: the duck's own hop
// ===========================================================================
var TH_POOL = thingKind({
  id: 'pool', name: 'Paddling pool', w: 8, h: 1, stretch: 'x', stand: true,
  tip: 'A paddling pool. Whoever comes down in it is thrown up again, higher if jump is held; the rubber duck quacks at a letter.',
  props: { throwUp: { def: 700, min: 300, max: 1200, step: 20, name: 'Throws him up (px/s)' } },
  reset: function (t) { t.t0 = 9; t.n0 = t.w * 0.5; },
  step: function (t, dt) { t.t0 += dt; if (t.t1 > 0) t.t1 -= dt; if (t.t2 > 0) t.t2 -= dt; },
  surface: function (t, s) { s.x0 = t.x + 6; s.x1 = t.x + t.w - 6; s.y0 = s.y1 = t.y + 6; s.bounce = t.num.throwUp; return true; },
  land: function (t, e, speed) {
    if (t.t2 <= 0) { t.t0 = 0; t.n0 = w1gMid(e) - t.x; t.t2 = 0.15; thingSfx(t, 'w01.splash'); fxChips(w1gMid(e), t.y, 6, W1G.waterL); }
    if (e !== P && e.kind === FOE_DOG) hoseDogOff(e, w1gMid(e) > w1gMid(P) ? 1 : -1);
  },
  mail: function (t, m) {
    if (Math.abs(m.x - poolDuck(t)) > 22) return false;
    t.t1 = 0.7; thingSfx(t, 'w01.quack'); fxStar(m.x, t.y - 14, 3); return true;
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), i, art = sprHas('w01.poolside'), k = (Things.now * 5 | 0) & 3, w = t.w;
    var dk = Math.round(poolDuck(t) - cx), hop = t.t1 > 0 ? Math.round(Math.abs(Math.sin(t.t1 * 9)) * 12) : Math.round(Math.sin(Things.now * 2.4) * 1.5);
    if (art) {
      sprDraw(bx, 'w01.poolduck', t.t1 > 0.35 ? 1 : 0, dk, y + 12 - hop, false);
      for (i = 0; i < w; i += 32) sprDraw(bx, 'w01.poolside', i === 0 ? 4 : i + 32 >= w ? 5 : k, x + i, y + 32, false);
    } else { thR(W1G.ink, x, y + 2, w, 30); thR(W1G.waterD, x + 2, y + 6, w - 4, 24); thR(W1G.water, x + 2, y + 6, w - 4, 6); thR('#f08ca0', x, y + 14, w, 6); w1gDisc(dk, y + 2 - hop, 9, W1G.brassL); }
    if (t.t0 < 0.5) for (i = 0; i < 9; i++) {
      var q = (i - 4) / 4, a = t.t0, dx = x + t.n0 + q * a * 150, dy = y + 4 - (1.2 - Math.abs(q)) * a * 330 + a * a * 700;
      if (dy < y + 8) w1gDrop(Math.round(dx), Math.round(dy), 6 - Math.round(a * 6));
    }
  }
});
function poolDuck(t) { return t.x + t.w * 0.5 + Math.sin(t.homeX) * t.w * 0.2; }
if (typeof sfxAdd === 'function') {
  sfxAdd('w01.splash', [0.12, 0.5, 0], function (t, B) { hiss('lowpass', 2600, 420, 1, 0.34, 0.30, t, B); tone('sine', 260, 90, 0.16, 0.22, t, B); for (var i = 0; i < 4; i++) tone('sine', 900 + i * 170, 1400 + i * 200, 0.04, 0.06, t + 0.18 + i * 0.06, B); });
  sfxAdd('w01.quack', [0.15, 0.34, 0], function (t, B) { tone('sawtooth', 560, 420, 0.10, 0.10, t, B); tone('square', 1120, 830, 0.09, 0.04, t, B); tone('sawtooth', 600, 400, 0.14, 0.10, t + 0.14, B); tone('square', 1200, 800, 0.12, 0.04, t + 0.14, B); });
}
