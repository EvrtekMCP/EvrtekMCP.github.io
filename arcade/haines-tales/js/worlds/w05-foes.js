'use strict';
// ---------------------------------------------------------------------------
// World 5, Harbour. The five enemies of this world, each one a question:
//
//   CRAB     wears a bucket: letters ring off it.   Answer: jump on it, then throw. Or let it miss, and throw.
//   BARREL   trips, rolls, and spills oil.          Answer: jump it, and look where you land.
//   EEL      shoots out of a pipe.                  Answer: over it, under it, or wait; hit it while it is out.
//   BUOY     floats, can be stood on, and rings.    Answer: rest here, but not for four seconds.
//   ANGLER   hooks him and reels him in.            Answer: keep moving; caught, a letter to the walrus.
//
// They all know the tide (waterTop, w05-things.js): the barrel, the buoy and the
// walrus on his crate float; the crab does not care; the eel is better at it.
//
// t2 is the same for all five: how long he has been in view, so nothing starts a
// wind-up at somebody who has only just come round the corner.
// ---------------------------------------------------------------------------

function w5Seen(f, dt, tiles) {
  var dx = Math.abs(P.x + P.w * 0.5 - f.x - f.w * 0.5), dy = Math.abs(P.y + P.h * 0.5 - f.y - f.h * 0.5);
  if (dx < TS * 12 && dy < TS * 9) f.t2 += dt; else f.t2 = 0;
  return f.t2 > 0.5 && dx < TS * tiles;
}
function w5Side(f) { return P.x + P.w * 0.5 >= f.x + f.w * 0.5 ? 1 : -1; }
function w5Dx(f) { return Math.abs(P.x + P.w * 0.5 - f.x - f.w * 0.5); }
function w5Level(f, tiles) { return Math.abs((P.y + P.h) - (f.y + f.h)) < TS * tiles; }

// Is there no floor a step further this way, or a wall?
function w5Edge(f, dir) {
  var x = dir > 0 ? f.x + f.w + 6 : f.x - 6, feet = f.y + f.h;
  if (isBlocking(tileAt(Math.floor(x / TS), Math.floor((feet - 8) / TS)))) return true;
  var v = tileAt(Math.floor(x / TS), Math.floor((feet + 6) / TS));
  return !isBlocking(v) && v !== ONEWAY && surfaceBelow(x, feet - 6, 14) < 0;
}

// Afloat, with `draft` px of it under water: true while the water has it.
function w5Float(f, dt, draft) {
  var x = f.x + f.w * 0.5, top = waterTop(x, f.y);
  if (top === DRY || f.y + f.h < top + draft - 6) return false;
  var want = top + draft - f.h + Math.sin(f.age * 0.035 + f.homeX) * 2.5, w = waterAt(x);
  f.vy = Math.max(-230, Math.min(230, (want - f.y) * 6 + (w ? w.v2 : 0)));
  moveEntity(f, f.vx * dt, f.vy * dt);
  if (f.hitX) f.vx = 0;
  f.grounded = false; f.ride = null;
  return true;
}

// How fast a clip has to run for its first `n` frames to last exactly `secs`.
function w5Rate(clip, n, secs) { var c = SPR.clips[clip]; return c && c.fps ? n / c.fps / secs : 1; }

// --- what they throw ---------------------------------------------------------------
// The engine's fire from a distance (js/enemy.js). Low: the crab's shell, jump it. High: the barrel's stave, lie down. Lobs: the eel's
// boot and the angler's fish, be somewhere else than the mark. A letter stops none of them.

// A picture in letters, two pixels each, turned `q` quarters round its middle.
function w5Map(rows, pal, x, y, q, flip) {
  var h = rows.length, w = rows[0].length, W = q & 1 ? h : w, H = q & 1 ? w : h, i, j, c, a, b;
  for (j = 0; j < h; j++) for (i = 0; i < w; i++) {
    c = pal[rows[j].charAt(flip ? w - 1 - i : i)]; if (!c) continue;
    a = q === 1 ? h - 1 - j : q === 2 ? w - 1 - i : q === 3 ? j : i; b = q === 1 ? i : q === 2 ? h - 1 - j : q === 3 ? w - 1 - i : j;
    thR(c, x - W + a * 2, y - H + b * 2, 2, 2);
  }
}
// Three streaks behind it, so one sees which way it goes.
function w5Streak(s, x, y, c) {
  var v = Math.max(1, Math.sqrt(s.vx * s.vx + s.vy * s.vy)), ux = s.vx / v, uy = s.vy / v;
  for (var i = 0; i < 3; i++) { var q = 18 + i * 9 + (s.age * 60 + i * 4) % 6; bx.globalAlpha = 0.7 - i * 0.2; thR(c, Math.round(x - ux * q) - 3, Math.round(y - uy * q + (i - 1) * 5) - 1, 7 - i, 3); }
  bx.globalAlpha = 1;
}
// The ground at x, from `up` px over y to `down` under it: tiles, planks, and whatever moves. -1: none.
function w5Under(x, y, up, down) {
  var s = surfaceBelow(x, y - up, up + down), tx = Math.floor(x / TS), ty = Math.ceil((y - up) / TS), v;
  for (; ty * TS <= y + down; ty++) { v = tileAt(tx, ty); if ((isBlocking(v) || v === ONEWAY) && !isBlocking(tileAt(tx, ty - 1))) { v = ty * TS; return s >= 0 && s < v ? s : v; } }
  return s;
}
// Where a lob at x comes down. Swimming or on top of somebody, that is where he is.
function w5Ground(x) { var feet = P.y + P.h, y = P.medium || P.onHat >= 0 ? -1 : w5Under(x, feet, TS * 2.5, TS * 8); return y >= 0 ? y : feet; }

var W5_INK = '#141826';
var W5_CLAM = ['....kkkkk....', '..kkwpwpwkk..', '.kwpwwpwwpwk.', 'kwpwwwpwwwpwk', 'kwpwwwpwwwpwk', 'kpwpwwpwwpwpk', '.kpwpwpwpwpk.', '..kopwpwpok..', '...kopopok...', '..kdkoookdk..', '..kddoooddk..', '...kkkkkkk...'];
var W5_CLAMC = { k: W5_INK, w: '#ffe0b8', p: '#e09058', o: '#b5532f', d: '#843c20' };
var W5_SHELL = { dmg: 10, r: 10, life: 2.2, draw: function (s, cx, cy) {      // a scallop, rolling on its edge
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), q = Math.floor(s.age * 10) & 3;
  w5Streak(s, x, y + 5, '#e9efe6'); w5Map(W5_CLAM, W5_CLAMC, x, y, s.vx > 0 ? q : 3 - q, false);
} };
var W5_STAVE = ['.kkkkkkkkkkk..', 'kHHHHHHHHHHkk.', 'kHwSwwwwwSwwHk', 'kwwSwwlwwSwwwk', 'klwSwwwwwSwlLk', 'kLLLLLLLLLLkk.', '.kkkkkkkkkkk..'], W5_STAVEC = { k: W5_INK, H: '#f4e8c0', w: '#dcc090', l: '#b08858', L: '#90694c', S: '#788088' };      // the pale wood it is painted in
var W5_PLANK = { dmg: 10, r: 9, life: 2.2, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
  w5Streak(s, x, y, '#f4e8c0'); w5Map(W5_STAVE, W5_STAVEC, x, y, Math.floor(s.age * 11) & 3, s.vx < 0);
} };
var W5_BOOTM = ['.kkkkkk....', '.kGGGGk....', '.kgbbbk....', '.kgbbbk....', '.kgbsbk....', '.kgbbbkkk..', '.kgbsbbbbk.', '.kgbbbbbbbk', '.kddddddddk', '.kyyyyyyyyk', '.kkkkkkkkkk'],
  W5_BOOTC = { k: W5_INK, G: '#6cb8a8', g: '#a8784c', b: '#7a4e30', s: '#e9efe6', d: '#4c2c1c', y: '#d9c08a' };
var W5_BOOT = { dmg: 10, r: 11, g: 1000, life: 1.2, floor: true, draw: function (s, cx, cy) {
  fireMark(s, cx, cy);
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), i, q;
  for (i = 0; i < 4; i++) { q = (s.age * 1.6 + i * 0.25) % 1; thR(i & 1 ? '#9fe8ff' : '#e9efe6', Math.round(x - s.vx * q * 0.14 + (i - 2) * 5), Math.round(y - s.vy * q * 0.1 + q * 16), 3, 4); }      // it is full of water
  w5Map(W5_BOOTM, W5_BOOTC, x, y, Math.floor(s.age * 8) & 3, s.vx < 0);
}, land: function (s) { sfx('w05.bonk', s.x, s.y); fxDust(s.x, s.y + 8, 1, 3, '#9fe8ff'); fxDust(s.x, s.y + 8, -1, 3, '#9fe8ff'); } };
var W5_FISHM = ['.....kkkkk....', 'kk..ktttttkk..', 'ktkkttttttttk.', '.kttttttttWkk.', '.ktsssssssWWsk', 'ktkksssssssook', 'kk..ksssssskk.', '.....kkkkkk...'],
  W5_FISHC = { k: W5_INK, t: '#3f8fb0', s: '#d8ecec', W: '#ffffff', o: '#d85c4c' };
var W5_FISH = { dmg: 10, r: 11, g: 1000, life: 1.25, floor: true, draw: function (s, cx, cy) {
  fireMark(s, cx, cy);
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
  w5Streak(s, x, y, '#9fe8ff'); w5Map(W5_FISHM, W5_FISHC, x, y, Math.floor(s.age * 7) & 3, s.vx < 0);
}, land: function (s) { sfx('w05.bonk', s.x, s.y); fxDust(s.x, s.y + 8, 1, 3, '#d8ecec'); fxDust(s.x, s.y + 8, -1, 3, '#d8ecec'); } };
// Is it in the picture `secs` from now, if he goes on as he is going? One he has left behind him does not throw after him from outside.
function w5Stays(f, secs) {
  if (typeof Cam === 'undefined' || !view.eh) return true;
  var x = f.x + f.w * 0.5 - Cam.x - P.vx * secs, y = f.y + f.h * 0.5 - Cam.y; return x > 12 && x < view.w - 12 && y > 0 && y < view.h;
}
function w5Closing(f) { return Math.max(0, P.vx * -w5Side(f)); }
// What flies flat is only begun if he still has a quarter of a second to see it in the air when it is let go, however fast he is coming.
function w5Fair(f, v) { var c = w5Closing(f); return w5Dx(f) - c * f.def.fire.tell > (v + c) * 0.25 && w5Stays(f, f.def.fire.tell); }
// And looked at again when it is let go: he may have started to run meanwhile. Then it thinks better of it, and soon tries again.
function w5Now(f, v) { var c = w5Closing(f); if (w5Dx(f) > Math.max(TS * 3.5, (v + c) * 0.22) && w5Stays(f, 0)) return true; f.fireT = 1.2; return false; }
// A lob from (x, y), or with `dry` only the question: is the way free, so that it comes down on its mark and not on a roof over it? It is not
// let go at somebody who is about to run or jump right over it: on its way up it has no mark.
function w5Lob(f, x, y, secs, k, o, dry) {
  var c = w5Closing(f), tx = fireLead(secs, k), ty = w5Ground(tx), i, t, n = 24, vx = (tx - x) / secs, vy = (ty - o.r - y) / secs - 0.5 * o.g * secs, qx, qy, s;
  if (w5Dx(f) - (dry ? c * f.def.fire.tell : 0) < TS * 3 + c * 0.2 || !w5Stays(f, dry ? f.def.fire.tell : 0)) { if (!dry) f.fireT = 1.2; return false; }
  for (i = 0; i < n; i++) {
    t = secs * i / n; qx = x + vx * t; qy = y + (vy + 0.5 * o.g * t) * t;
    if (qy < ty - o.r - 6 && isBlocking(tileAt(Math.floor(qx / TS), Math.floor(qy / TS)))) break;
    if (vy + o.g * t > 0) { s = surfaceBelow(qx, qy - 14, 14 + o.r); if (s >= 0 && s < ty - 10) break; }
  }
  if (i < n) { if (!dry) f.fireT = 1.2; return false; }
  if (!dry) fireLob(x, y, tx, ty, secs, o);
  return true;
}
// From another level they come in an arc, with a mark where they fall.
function w5Arc(o) { var d = o.draw; return { dmg: o.dmg, r: o.r, g: 1000, life: 1.25, floor: true, draw: function (s, cx, cy) { fireMark(s, cx, cy); d(s, cx, cy); }, land: function (s) { sfx('w05.wood', s.x, s.y); fxDust(s.x, s.y + 8, 1, 3); fxDust(s.x, s.y + 8, -1, 3); } }; }
var W5_SHELLUP = w5Arc(W5_SHELL), W5_PLANKUP = w5Arc(W5_PLANK);
// Is the ground he is over, or what he stands on, on its level? A step of one tile is enough that lying down or a jump no longer fits.
function w5Even(f) { return Math.abs(w5Ground(P.x + P.w * 0.5) - f.y - f.h) < TS * 0.7; }
function w5FlatMay(f, v, arc) { return w5Fair(f, v) && (w5Even(f) || w5Lob(f, f.x + f.w * 0.5 + w5Side(f) * 10, f.y - 4, 1.2, 0.4, arc, true)); }
// Along the ground or at the height of his head, `up` px over its feet; `arc` if he is not on its level. Not if he has come right up to it meanwhile.
function w5Flat(f, up, speed, o, name, arc) {
  if (!w5Even(f)) { if (w5Lob(f, f.x + f.w * 0.5 + f.facing * 10, f.y - 4, 1.2, 0.4, arc)) foeSound(f, name); return; }
  if (!w5Now(f, speed)) return;
  fireFlat(f.x + f.w * 0.5 + f.facing * 18, f.y + f.h - up, f.facing, speed, o); foeSound(f, name);
}

// --- BUCKET CRAB -----------------------------------------------------------------
// s0: 0 out for a walk, 1 the claw goes up, 2 snip, 3 stretched out and stuck, 4 on its back
// v0 which way it walks

function crabGo(f, s, t) { f.s0 = s; f.t0 = t || 0; }

var FOE_CRAB = foeKind({
  id: 'crab', name: 'BUCKET CRAB', w: 1.6, h: 1.2, hp: 3, score: 150, heavy: true, stun: 0, col: '#b5532f',
  num: { speed: 58, tell: 0.82, snip: 460, reach: 4.2, rest: 0.95, flip: 2 },
  touch: function (f) { return f.s0 === 4 ? 0 : 15; },
  // It picks a shell off the quay and sends it along the ground.
  fire: { see: 15, near: 5, high: 6.5, every: 3.4, tell: 0.6,
    ok: function (f) { return f.s0 === 0 && f.grounded && w5FlatMay(f, 245, W5_SHELLUP); },
    go: function (f) { w5Flat(f, 13, 245, W5_SHELL, 'w05.snip', W5_SHELLUP); } },
  over: function (f, cx, cy) { var k = foeFiring(f); if (k) w5Map(W5_CLAM, W5_CLAMC, Math.round(f.x - cx + f.w * 0.5 + f.facing * 34), Math.round(f.y - cy + f.h - 12 - 24 * Math.min(1, k * 2)), 0, false); },
  revive: function (f) { f.v0 = f.faceHome; },
  step: function (f, dt) {
    var n = f.num, seen = w5Seen(f, dt, 9), leash = f.leash || TS * 4, mid = f.x - f.homeX;
    if (f.s0 === 0) {
      f.facing = seen ? w5Side(f) : f.v0;
      if (f.t0 > 0) f.t0 -= dt;
      if (seen && mid * w5Side(f) < leash) f.v0 = w5Dx(f) > TS * 2 ? w5Side(f) : f.v0;
      if (mid * f.v0 > leash || (f.grounded && w5Edge(f, f.v0))) f.v0 = -f.v0;
      f.vx = f.v0 * n.speed * (0.55 + 0.45 * Math.abs(Math.sin(f.age * 0.09)));      // in little scuttles
      if (f.grounded && seen && f.t0 <= 0 && w5Dx(f) < TS * n.reach && w5Level(f, 1.6)) crabGo(f, 1);
    } else if (f.s0 === 1) {
      f.vx = -f.facing * 14;
      if (!foeTell(f, n.tell)) { crabGo(f, 2, 0.24); f.vx = f.facing * n.snip; foeSound(f, 'w05.snip'); fxDust(f.x + f.w * 0.5, f.y + f.h, -f.facing, 5); }
    } else if (f.s0 === 2) {
      f.t0 -= dt; f.vx = f.facing * n.snip;
      if (f.grounded && w5Edge(f, f.facing)) f.vx = 0;
      if (f.t0 <= 0) { crabGo(f, 3, n.rest); foeSound(f, 'w05.snip'); }
    } else if (f.s0 === 3) {
      f.vx *= 0.7; f.t0 -= dt;
      if ((f.age % 14) === 0) fxDust(f.x + f.w * (f.facing > 0 ? 1 : 0), f.y + f.h, f.facing, 1);     // tugging at it
      if (f.t0 <= 0) crabGo(f, 0, 0.5);
    } else {
      f.t0 -= dt; f.vx *= f.grounded ? 0.94 : 1;
      if (f.t0 <= 0) { crabGo(f, 0, 0.7); f.vy = -260; f.grounded = false; f.facing = w5Side(f); foeSound(f, 'lidBlock'); }
    }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how, dirX) {
    if (how === 'stomp' || how === 'blast') {
      if (f.s0 !== 4) { crabGo(f, 4, f.num.flip); f.tellT = 0; foeSound(f, 'w05.flip'); }
      return how === 'stomp';
    }
    if (f.s0 === 4) { f.vx = dirX * 150; return; }              // belly up it takes everything, and slides
    if (f.s0 === 3 || dirX === f.facing) return;                // the claw is stuck, or he got behind it
    return 'block';
  },
  anim: function (f) {
    if (f.s0 === 1) { f.rate = w5Rate('crab.snip', 2, f.num.tell); return 'crab.snip'; }
    if (f.s0 === 2 || f.s0 === 3) { f.rate = 3; return 'crab.snip'; }
    if (f.hurtT > 0) return 'crab.hurt';
    if (foeFiring(f)) { f.rate = w5Rate('crab.snip', 2, f.def.fire.tell); return 'crab.snip'; }
    f.rate = Math.max(0.4, Math.abs(f.vx) / 40);
    return 'crab.move';
  },
  paint: function (f, cx, cy) {
    if (!f.alive || f.s0 !== 4) return false;
    var c = SPR.clips['crab.die'], x = Math.round(f.x - cx + f.w * 0.5), y = Math.round(f.y - cy + f.h);
    var shake = f.t0 < 0.5 ? ((f.age >> 1) & 1) * 4 - 2 : 0;       // about to roll back over
    return c ? sprDraw(bx, 'crab.die', 1 + ((f.age >> 3) & 1), x + shake, y, f.facing < 0, f.def.pal) : false;
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx), y = Math.round(f.y - cy);
    thBox(x, y + 16, 50, 22, foeCol(f, '#b5532f'), '#e09058', '#843c20'); thBox(x + 8, f.s0 === 4 ? y + 22 : y, 34, 22, '#788088', '#b4c0c0', '#505864');
  }
});

// --- LEAKING BARREL ------------------------------------------------------------------
// s0: 0 standing about, 1 running at him, 2 tripping, 3 rolling, 5 afloat
// After a roll it sees stars (stunT) and that is its open moment. n0 where the
// roll began, n1 where the last oil went.

function barrelSpill(f) {
  var y = Math.round(f.y + f.h), row = Math.floor((y + 4) / TS), w = 84, x = Math.round(f.x + f.w * 0.5 - w * 0.5);
  f.n1 = f.x;
  if (Math.abs(row * TS - y) > 3) return;                         // on a slope, on a crate, in the air: it runs off
  for (var tx = Math.floor(x / TS); tx <= Math.floor((x + w - 1) / TS); tx++)
    if (!isBlocking(tileAt(tx, row)) || isBlocking(tileAt(tx, row - 1))) return;
  thingSpawn(TH_SLICK, x, row * TS, w, { life: f.num.oil });
  foeSound(f, 'w05.spill');
}

var FOE_BARREL = foeKind({
  id: 'barrel', name: 'LEAKING BARREL', w: 1.4, h: 1.5, hp: 3, score: 120, stun: 1.1, col: '#90694c',
  num: { speed: 175, tell: 0.82, roll: 440, far: 9.5, rest: 1.05, oil: 5, reach: 6 },
  touch: function (f) { return f.s0 === 5 ? 0 : 15; },
  // One of its own staves comes loose and flies off, at the height of his head.
  fire: { see: 15, near: 6.6, high: 7.5, every: 3.6, tell: 0.6,
    ok: function (f) { return f.s0 < 2 && f.grounded && w5FlatMay(f, 255, W5_PLANKUP); },
    go: function (f) { w5Flat(f, 68, 255, W5_PLANK, 'w05.wood', W5_PLANKUP); } },
  // The stave, lying in the air over its head. (Never upright, as on the sheet: held still, that is a rude finger.)
  over: function (f, cx, cy) { var k = foeFiring(f); if (k > 0.15) w5Map(W5_STAVE, W5_STAVEC, Math.round(f.x - cx + f.w * 0.5), Math.round(f.y - cy + f.h - 48 - 20 * Math.min(1, (k - 0.15) * 2.5)), (Math.floor(k * 9) & 1) * 2, f.facing < 0); },
  step: function (f, dt) {
    var n = f.num, seen = w5Seen(f, dt, 10), leash = f.leash || TS * 13;
    if (w5Float(f, dt, 24)) { f.s0 = 5; if (f.hitX) f.vx = -f.hitX * 46; f.vx *= 0.985; if (Math.abs(f.homeX - f.x) > TS * 3) f.vx += (f.homeX > f.x ? 40 : -40) * dt; return; }
    if (f.s0 === 5) f.s0 = 0;
    if (f.s0 === 0) {
      f.vx = 0;
      if (seen) { f.facing = w5Side(f); if (w5Level(f, 3.5) && Math.abs(P.x - f.homeX) < leash) f.s0 = 1; }
    } else if (f.s0 === 1) {
      if (f.grounded) f.facing = w5Side(f);
      f.vx = approach(f.vx, f.facing * n.speed, 900 * dt);
      if (!seen || !w5Level(f, 4)) { f.s0 = 0; }
      else if (f.grounded && w5Edge(f, f.facing)) { f.vx = 0; if (w5Dx(f) < TS * n.reach && w5Level(f, 2.5)) f.s0 = 2; }
      else if (f.grounded && w5Dx(f) < TS * n.reach && w5Level(f, 2.5)) f.s0 = 2;
    } else if (f.s0 === 2) {
      f.vx *= 0.86;
      if (!foeTell(f, n.tell)) { f.s0 = 3; f.n0 = f.x; f.vy = -190; f.vx = f.facing * n.roll; f.grounded = false; barrelSpill(f); foeSound(f, 'w05.roll'); }
    } else if (f.s0 === 3) {
      var tilt = f.ride && f.ride.sf.tilt ? (f.ride.sf.y1 - f.ride.sf.y0) / (f.ride.sf.x1 - f.ride.sf.x0) * f.facing : 0;
      f.v1 = approach(f.v1 || n.roll, n.roll * (tilt > 0 ? 1.55 : tilt < 0 ? 0.7 : 1), 700 * dt);
      f.vx = f.facing * f.v1;
      if (f.grounded && Math.abs(f.x - f.n1) > TS * 3.6) barrelSpill(f);
      if ((f.age % 12) === 0) foeSound(f, 'w05.roll');
      var stop = f.hitX !== 0;
      if (stop) { fxCloud(f.x + f.w * 0.5, f.y + f.h, -f.facing, 4); feelShake(0.2); }
      if (stop || (f.grounded && !tilt && Math.abs(f.x - f.n0) > TS * n.far)) { f.s0 = 0; f.v1 = 0; f.vx = stop ? -f.facing * 90 : 0; f.stunT = n.rest; f.t2 = 0.1; foeSound(f, 'w05.wood'); }
    }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how) {
    if (how === 'stomp') { barrelSpill(f); f.s0 = 0; f.v1 = 0; return; }   // flat, hoops down, and a puddle under it
    if (f.s0 !== 5 && how === 'mail' && f.hp > 1) barrelSpill(f);          // every hole is another leak
    if (how === 'blast') for (var i = 0; i < Things.n; i++) {              // and oil burns
      var t = Things.a[i];
      if (t.kind === TH_SLICK && !t.gone && t.num.life > 0 && Math.abs(t.x - f.x) < TS * 6) { t.gone = true; puff(t.x + t.w * 0.5, t.y - 4, 0, -160, 8, '#f8b440'); }
    }
    if (f.s0 === 2 || f.s0 === 3) { f.s0 = 0; f.v1 = 0; }
  },
  anim: function (f) {
    if (f.stunT > 0 || f.hurtT > 0) return 'barrel.hurt';
    f.rate = f.s0 === 1 ? 1.8 : f.s0 === 5 ? 0.5 : f.s0 === 0 ? 0.6 : 1;
    return 'barrel.move';
  },
  paint: function (f, cx, cy) {
    if (foeFiring(f)) return sprDraw(bx, 'barrel.move', 0, Math.round(f.x - cx + f.w * 0.5) + ((f.age >> 1) & 1) * 2 - 1, Math.round(f.y - cy + f.h), f.facing < 0, f.def.pal);      // it shakes one loose
    if (!f.alive || (f.s0 !== 2 && f.s0 !== 3)) return false;
    var c = SPR.clips['barrel.roll'], x = Math.round(f.x - cx + f.w * 0.5), y = Math.round(f.y - cy + f.h);
    if (!c) return false;
    // Tripping: it teeters on one foot, further each time. Rolling: over and over, as fast as it goes.
    if (f.s0 === 2) { var k = foeTelling(f), a = Math.sin(k * k * 26) * (3 + k * 9); return k > 0.7 || a > 3 ? sprDraw(bx, 'barrel.roll', 0, x + Math.round(a), y, f.facing < 0, f.def.pal) : sprDraw(bx, 'barrel.move', 1, x + Math.round(a), y, f.facing < 0, f.def.pal); }
    return sprDraw(bx, 'barrel.roll', Math.floor(Math.abs(f.x - f.n0) / 26) % Math.max(1, c.frames - 1), x, y + 1, f.facing < 0, f.def.pal);
  },
  draw: function (f, cx, cy) { thBox(Math.round(f.x - cx), Math.round(f.y - cy), 44, 48, foeCol(f, '#90694c'), '#bc9468', '#644838'); }
});

// --- PIPE EEL ---------------------------------------------------------------------------
// It stands in the open tile beside the wall its pipe comes out of, and faces
// away from that wall. The variant 'up' lives in a pipe in the floor.
// s0: 0 looking out, 1 sparks, 2 out it comes, 3 out, and tired, 4 back in, 5 ducked
// n0 how far out its nose is, px. n1 how far the way is clear. v0 how far it
// bends off the straight (only under water). v1 where the bend ends.

var EEL = { mouth: 24, bend: 58, thick: 7 };
function eelUp(f) { return f.v === 'up'; }
function eelMouth(f) {
  return eelUp(f) ? { x: f.homeX + TS * 0.5, y: f.homeY + TS * 0.9 - EEL.mouth, dx: 0, dy: -1 }
    : { x: f.faceHome > 0 ? f.homeX + EEL.mouth : f.homeX + TS - EEL.mouth, y: f.homeY + TS * 0.45, dx: f.faceHome, dy: 0 };
}
// A point `s` px along it.
var EelPt = { x: 0, y: 0 };
function eelAt(f, m, s) {
  var b = Math.max(0, s - EEL.bend), k = Math.min(1, b / 100), side = f.v0 * (1 - Math.cos(k * Math.PI / 2)), on = f.v0 ? Math.min(s, EEL.bend) + 70 * Math.sin(k * Math.PI / 2) : s;
  EelPt.x = m.x + m.dx * on + (m.dy ? side : 0); EelPt.y = m.y + m.dy * on + (m.dx ? side : 0);
  return EelPt;
}
function eelBox(f) {
  var m = eelMouth(f), th = TS * 0.45, tip = eelAt(f, m, Math.max(10, f.n0)), a = f.v0 ? 46 : f.n0 + 14, x = tip.x, y = tip.y;
  if (m.dx) { f.w = Math.max(24, a); f.h = th * 2; f.x = m.dx > 0 ? x - f.w + 6 : x - 6; f.y = y - th; }
  else { f.w = th * 2; f.h = Math.max(24, a); f.x = x - th; f.y = y - 6; }
  if (!f.v0 && m.dx) f.x = m.dx > 0 ? m.x - 4 : m.x + 4 - f.w;
}
function eelClear(f, m, far) {
  for (var s = 16; s <= far; s += 16) { var p = eelAt(f, m, s); if (isBlocking(tileAt(Math.floor(p.x / TS), Math.floor(p.y / TS)))) return Math.max(28, s - 14); }
  return far;
}
function eelBite(f, m) {
  if (P.invulnT > 0 || P.knockT > 0) return;
  for (var i = 0, p; i < f.n0; i += 14) {
    p = eelAt(f, m, i);
    if (p.x > P.x - 6 && p.x < P.x + P.w + 6 && p.y > P.y - 6 && p.y < P.y + P.h + 6) { playerHurt(15, P.x + P.w * 0.5 < p.x ? -1 : 1); return; }
  }
}

function eelBoot(f, dry) { var m = eelMouth(f); return w5Lob(f, m.x + m.dx * 20, m.y + m.dy * 20, 1.15, 0.4, W5_BOOT, dry); }
var FOE_EEL = foeKind({
  id: 'eel', name: 'PIPE EEL', w: 1, h: 0.9, hp: 3, score: 180, flies: true, heavy: true, stun: 0, col: '#2c6e6b',
  num: { wait: 1.1, tell: 0.92, speed: 1000, far: 5, hold: 0.18, rest: 1.05, back: 260, reach: 8 },
  touch: function (f) { return f.s0 === 0 || f.s0 === 1 || f.s0 === 5 ? 0 : 15; },
  vars: { up: { name: 'PIPE EEL, UPWARD' } },
  // Somebody's boot was in the pipe. It coughs it up.
  fire: { see: 15, near: 6, high: 7, every: 3.6, tell: 0.6,
    ok: function (f) { return f.s0 === 0 && (eelUp(f) || (P.x + P.w * 0.5 - f.x) * f.faceHome > 0) && eelBoot(f, true); },
    go: function (f) {
      if (!eelBoot(f)) return;
      var m = eelMouth(f); foeSound(f, 'w05.spill');
      puff(m.x + m.dx * 20, m.y + m.dy * 20, m.dx * 60, -90, 4, '#9fe8ff');
    } },
  revive: function (f) { f.n0 = 10; f.t0 = f.num.wait; eelBox(f); },
  step: function (f, dt) {
    var n = f.num, m = eelMouth(f), up = eelUp(f), seen = w5Seen(f, dt, n.reach + 1);
    var dx = P.x + P.w * 0.5 - m.x, dy = P.y + P.h * 0.5 - m.y, front = up ? Math.abs(dx) < TS * 4 : dx * m.dx > -TS && Math.abs(dy) < TS * 4;
    f.vx = f.vy = 0; f.facing = f.faceHome;
    if (f.s0 === 0) {
      f.n0 = approach(f.n0, 12, 60 * dt); f.v0 = 0;
      if (f.t0 > 0) f.t0 -= dt;
      if (f.t0 <= 0 && seen && front) f.s0 = 1;
    } else if (f.s0 === 1) {
      f.n0 = approach(f.n0, 4, 80 * dt);                      // it draws back first
      if ((f.age % 7) === 0) { if (waterTop(m.x, m.y) < m.y) puff(m.x + m.dx * 14, m.y, m.dx * 30, -90, 2, '#d8f4ee'); fxSpark(m.x + m.dx * 8, m.y, 0, 2, '#9fe8ff'); }
      if (!foeTell(f, n.tell)) {
        // UNDER WATER IT CAN TURN THE CORNER: up or down to where he is now, three tiles at most.
        var wet = waterTop(m.x, m.y) < m.y - 8, off = up ? dx : dy;
        f.v0 = wet && Math.abs(off) > TS * 0.7 ? Math.max(-TS * 3, Math.min(TS * 3, off)) : 0;
        f.n1 = eelClear(f, m, n.far * TS); f.s0 = 2; f.t0 = n.hold; foeSound(f, 'w05.zap');
        waterSplash(m.x + m.dx * 20, m.y, 0.3);
      }
    } else if (f.s0 === 2) {
      f.n0 = approach(f.n0, f.n1, n.speed * dt);
      if (f.n0 >= f.n1 && (f.t0 -= dt) <= 0) { f.s0 = 3; f.t0 = n.rest; }
    } else if (f.s0 === 3) {
      f.t0 -= dt; if (f.t0 <= 0) f.s0 = 4;
    } else if (f.s0 === 4) {
      f.n0 = approach(f.n0, 8, n.back * dt); if (f.n0 <= 8) { f.s0 = 0; f.t0 = n.wait; f.v0 = 0; }
    } else { f.n0 = approach(f.n0, 0, 200 * dt); f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 0; f.t0 = 0; } }
    eelBox(f);
    // Bent, its box is only the head. The rest of it bites as well.
    if (f.v0 && f.s0 >= 2 && f.s0 <= 4) w5Both(eelBite, f, m);
  },
  hit: function (f, how) {
    if (how === 'blast') { f.s0 = 3; f.t0 = 1.5; f.n0 = Math.max(f.n0, Math.min(eelClear(f, eelMouth(f), 96), 96)); foeSound(f, 'w05.zap'); return; }   // out it falls, limp
    if (f.s0 === 0 || f.s0 === 1 || f.s0 === 5) {              // only its nose shows: it ducks, and comes out cross
      if (f.s0 === 0) { f.s0 = 5; f.t0 = 0.45; }
      return 'block';
    }
    if (how === 'stomp') { if (f.s0 === 2) { f.s0 = 3; f.t0 = 0.8; } else f.s0 = 4; }      // once stuns it, twice and it goes home: nobody bounces here for ever
  },
  anim: function (f) { return f.hurtT > 0 && f.s0 >= 2 ? 'eel.hurt' : f.s0 === 2 || f.s0 === 3 ? 'eel.lunge' : 'eel.peek'; },
  paint: function (f, cx, cy) { return eelPaint(f, cx, cy); }
});

// Its body from the pipe to the head, as fat as the painted one and in the same colours, so it can be any length and bend.
var EEL_ROWS = [[-6, 4, '#469083'], [-2, 1, '#2c6e6b'], [-1, 1, '#1f5058'], [0, 2, '#17404a'], [2, 2, '#f6cb62'], [4, 1, '#e2a33a'], [5, 1, '#bb7a2c'], [6, 1, '#8a4f26']];      // from the middle, how many, which
function eelPaint(f, cx, cy) {
  var m = eelMouth(f), up = eelUp(f), s, p, q, x, y, pass, T = EEL.thick, long = Math.max(0, f.n0 - 26), far = f.s0 >= 2 && f.s0 <= 4;
  var skin = foeCol(f, '#2c6e6b'), belly = foeCol(f, '#e2a33a'), wob = f.s0 === 3 ? Math.sin(f.age * 0.25) * 1.5 : 0;
  if (f.alive) {
    // One coat after the other over its whole length, never piece by piece: the dark round it, then the rows of the painted body from
    // its back to its belly.
    if (long > 0) for (pass = -1; pass < EEL_ROWS.length; pass++) {
      var R = pass < 0 ? null : EEL_ROWS[pass], col = R && litCol(foeCol(f, R[2]));
      for (s = -14; s < long; s += f.v0 ? 2 : 3) {
        p = eelAt(f, m, Math.max(0, s)); x = p.x - cx + (s < 0 ? m.dx * s : 0); y = p.y - cy + (s < 0 ? m.dy * s : 0);
        if (!R) y += Math.sin(s * 0.06 + f.age * 0.2) * wob;
        if (!R && f.v0) { q = Math.round(x) - T; y = Math.round(y) - T; thR('#101012', q + 4, y, T * 2 - 7, T * 2 + 1); thR('#101012', q, y + 4, T * 2 + 1, T * 2 - 7); thR('#101012', q + 2, y + 2, T * 2 - 3, T * 2 - 3); continue; }
        if (!R) { thR('#101012', Math.round(x) - T, Math.round(y) - T, T * 2 + 1, T * 2 + 1); continue; }
        p = eelAt(f, m, Math.max(0, s) + 3); var tx = p.x - cx - x + (s < 0 ? m.dx * s : 0), ty = p.y - cy - y + (s < 0 ? m.dy * s : 0), tl = Math.sqrt(tx * tx + ty * ty) || 1, turn = up ? 1 : m.dx;
        y += Math.sin(s * 0.06 + f.age * 0.2) * wob;
        if (Math.abs(ty) < 0.4) { thR(col, Math.round(x) - 2, Math.round(y) + R[0], 5, R[1]); continue; }
        if (Math.abs(tx) < 0.4) { q = -turn * (ty < 0 ? -1 : 1); thR(col, Math.round(x) + (q > 0 ? R[0] : 1 - R[0] - R[1]), Math.round(y) - 2, R[1], 5); continue; }
        var in_ = pass < 4 ? 0.8 : -0.4, th = pass === EEL_ROWS.length - 1 ? 2 : 3;
        for (q = 0; q < R[1]; q++) thR(col, Math.round(x - ty / tl * turn * (R[0] + q + in_) - 1), Math.round(y + tx / tl * turn * (R[0] + q + in_) - 1), th, th);
      }
    }
    if (long > 0) for (s = 4; s < long; s += 4) if ((s + 400) % 28 === 0 || f.s0 === 2 && ((s + f.age * 9) % 40) < 4) {      // a glint every so often, and the sparks along its back
      p = eelAt(f, m, s); x = Math.round(p.x - cx); y = Math.round(p.y - cy + Math.sin(s * 0.06 + f.age * 0.2) * wob);
      if ((s + 400) % 28 === 0 && !f.v0) thR(litCol(foeCol(f, '#a4dcc4')), x - (up ? 5 : 0), y - (up ? 0 : 5), up ? 1 : 5, up ? 5 : 1);
      if (f.s0 === 2 && ((s + f.age * 9) % 40) < 4) { x -= up ? T + 5 : 0; y -= up ? 0 : T + 5; thR('#101012', x - 4, y - 1, 9, 3); thR('#101012', x - 1, y - 4, 3, 9); thR('#78d7d2', x - 3, y, 7, 1); thR('#78d7d2', x, y - 3, 1, 7); thR('#e9efe6', x, y, 1, 1); }
    }
    var c = SPR.clips['eel.peek'], ouch = f.hurtT > 0;
    p = eelAt(f, m, Math.max(0, f.n0 - 28)); x = p.x - cx; y = p.y - cy;
    q = eelAt(f, m, Math.max(1, f.n0)); var ang = far && f.v0 ? Math.atan2(q.y - cy - y, q.x - cx - x) : up ? -Math.PI / 2 : m.dx > 0 ? 0 : Math.PI, fr = f.s0 === 1 ? 2 + ((f.age >> 2) & 1) : far ? 1 : (f.age >> 4) % 3 + 1;
    if (c) {
      bx.save(); bx.translate(Math.round(x), Math.round(y));
      if (Math.abs(ang) > Math.PI / 2 + 0.01) { bx.scale(-1, 1); ang = Math.PI - ang; }
      if (Math.abs(ang) > 0.02 && Math.abs(ang - 2 * Math.PI) > 0.02) bx.rotate(ang);
      sprDraw(bx, 'eel.peek', Math.min(c.frames - 1, fr) , -2 + (ouch ? -3 : 0), 14, false, f.def.pal);
      bx.restore();
    } else thR(skin, Math.round(x) - 4, Math.round(y) - 10, 28, 20);
  }
  var fk = f.alive ? foeFiring(f) : 0;
  if (fk > 0.3) { q = 10 + 14 * Math.min(1, (fk - 0.3) * 2); w5Map(W5_BOOTM, W5_BOOTC, Math.round(m.x - cx + m.dx * q) + ((f.age >> 1) & 1), Math.round(m.y - cy + m.dy * q), up ? 2 : m.dx > 0 ? 3 : 1, m.dx < 0); }      // the boot, heel first
  // The pipe, in front of whatever is in it.
  var hot = f.s0 === 1 && ((f.age >> 2) & 1);
  if (sprDraw(bx, 'w05.fpipe', (up ? 0 : 2) + (hot ? 1 : 0), Math.round(m.x - cx), Math.round(m.y - cy), !up && m.dx < 0)) return true;
  if (up) {
    x = Math.round(m.x - cx); y = Math.round(m.y - cy);
    thR(W5.line, x - 14, y + 8, 28, 16); thR(W5.rustLo, x - 12, y + 8, 24, 16); thR(W5.rust, x - 12, y + 8, 14, 16); thR(W5.rustHi, x - 10, y + 8, 3, 16);
    thR(W5.line, x - 18, y, 36, 12); thR(W5.rust, x - 16, y + 2, 32, 8); thR(W5.rustHi, x - 16, y + 2, 32, 2); thR(W5.rustDk, x - 16, y + 8, 32, 2); if (hot) thR('#c8f4ff', x - 16, y + 2, 32, 2);
  } else {
    var d = m.dx, w = EEL.mouth; x = Math.round(m.x - cx); y = Math.round(m.y - cy);
    var bx0 = d > 0 ? x - w : x + 4;
    thR(W5.line, bx0, y - 14, w - 4, 28); thR(W5.rust, bx0, y - 12, w - 4, 24); thR(W5.rustHi, bx0, y - 10, w - 4, 4); thR(W5.rustLo, bx0, y + 4, w - 4, 6); thR(W5.rustDk, bx0, y + 10, w - 4, 2);
    var lx = d > 0 ? x - 8 : x - 4;
    thR(W5.line, lx, y - 18, 12, 36); thR(W5.rust, lx + 2, y - 16, 8, 32); thR(W5.rustHi, lx + 2, y - 16, 8, 6); thR(W5.rustLo, lx + 2, y + 8, 8, 8); if (hot) thR('#c8f4ff', d > 0 ? lx + 8 : lx + 2, y - 16, 2, 32);
    thR(W5.sea2, lx + 3, y + 16, 3, 7); thR(W5.sea3, lx + 3, y + 16, 1, 5);                          // a bit of weed off the rim
  }
  return true;
}

// --- BELL BUOY ----------------------------------------------------------------------------
// s0: 0 bobbing, 1 tipping over, 2 it rings, 3 getting its breath. t1 how far the ring has got, 0 to 1.

function buoyRode(f) { return P.onHat >= 0 && Foes.a[P.onHat] === f; }
function buoyRidden(f) { return Duo.on ? (duoIn(0) && Foes.a[Duo.a[0].P.onHat] === f) || (duoIn(1) && Foes.a[Duo.a[1].P.onHat] === f) : buoyRode(f); }
// The ring has got this far: it throws whoever it meets, each of them once (n0, a bit for each).
function buoyRing(f, n) {
  var bx0 = f.x + f.w * 0.5, by = f.y + 6, nx = Math.max(P.x, Math.min(P.x + P.w, bx0)), ny = Math.max(P.y, Math.min(P.y + P.h, by)), one = Duo.on && Duo.cur ? 2 : 1;
  var d = Math.sqrt((nx - bx0) * (nx - bx0) + (ny - by) * (ny - by));
  if (f.n0 & one || d >= n.ring * TS * Math.min(1, f.t1)) return;
  f.n0 |= one;
  var dir = buoyRode(f) ? (P.facing < 0 ? 1 : -1) : P.x + P.w * 0.5 < bx0 ? -1 : 1;
  if (playerHurt(n.dmg, dir)) { P.onHat = -1; P.vy = -470; P.vx = dir * 390; P.airJumps = TUNE.airJumps | 0; }
}
var FOE_BUOY = foeKind({
  id: 'buoy', name: 'BELL BUOY', w: 1.6, h: 2.3, hp: 4, touch: 0, score: 150, heavy: true, stomp: 'solid', brim: -8, wake: 1100, col: '#a03038',
  num: { wait: 2.0, tell: 1.02, ring: 2.3, rest: 0.95, dmg: 10 },
  revive: function (f) { f.t0 = f.num.wait * 0.6; },
  step: function (f, dt) {
    var n = f.num, seen = w5Seen(f, dt, 12), rode = buoyRidden(f);
    f.v1 = approach(f.v1, rode ? 7 : 0, 60 * dt);
    if (f.s0 === 2) {
      f.t1 += dt / 0.3;
      w5Both(buoyRing, f, n);
      if (f.t1 >= 1.4) { f.s0 = 3; f.t0 = n.rest; }
    }
    if (!w5Float(f, dt, 20 + f.v1)) {                          // aground: it leans on its side and says nothing
      f.s0 = 0; f.t0 = n.wait; f.vx *= 0.8; f.s2 = 0;
      foeGravity(f, dt, TUNE.dogGravity); return;
    }
    f.s2 = 1;
    f.vx += Math.max(-60, Math.min(60, f.homeX - f.x)) * 0.8 * dt; f.vx *= 0.985;     // its chain brings it home
    if (f.s0 === 0) { f.t0 -= dt; if (f.t0 <= 0 && seen) f.s0 = 1; }
    else if (f.s0 === 1) {
      if (!foeTell(f, n.tell)) {
        f.s0 = 2; f.t1 = 0; f.n0 = 0; foeSound(f, 'w05.bell'); feelShake(0.25);
        fxRing(f.x + f.w * 0.5, f.y + 6, n.ring * TS, '#ffe8a0'); fxStar(f.x + f.w * 0.5, f.y, 5);
        waterSplash(f.x, f.y + f.h - 18, 0.4); waterSplash(f.x + f.w, f.y + f.h - 18, 0.4);
      }
    } else if (f.s0 === 3) { f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 0; f.t0 = n.wait; } }
  },
  hit: function (f, how, dirX) {
    f.vx += dirX * (how === 'blast' ? 190 : 85);                // afloat, a letter shoves it along
    if (how === 'mail' || how === 'blast') foeSound(f, 'w05.ding');
    if (f.s0 === 1) { f.s0 = 3; f.t0 = f.num.rest; }           // knocked upright again before it could ring
  },
  anim: function (f) {
    if (f.s0 === 1) { f.rate = w5Rate('buoy.ring', 3, f.num.tell); return 'buoy.ring'; }
    if (f.s0 === 2) { f.rate = 1.2; return 'buoy.ring'; }
    if (f.hurtT > 0) return 'buoy.hurt';
    f.rate = f.s0 === 3 ? 1.6 : f.s2 ? 0.5 : 0.12;
    return 'buoy.move';
  },
  paint: function (f, cx, cy) {
    if (!f.alive || f.s0 !== 1 && f.s0 !== 2) return false;
    // How far it will carry, in dots, so standing next to it is his own choice.
    var x = f.x + f.w * 0.5 - cx, y = f.y + 6 - cy, r = f.num.ring * TS, i, k = f.s0 === 1 ? foeTelling(f) : Math.min(1, f.t1);
    if (f.s0 === 1 && k > 0.35) for (i = 0; i < 24; i++) { var a = i * Math.PI / 12 + f.age * 0.02; thR('#141826', Math.round(x + Math.cos(a) * r) - 2, Math.round(y + Math.sin(a) * r) - 2, 5, 5); thR('#ffe8a0', Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r) - 1, 3, 3); }
    if (f.s0 === 2) for (i = 0; i < 40; i++) { var b = i * Math.PI / 20, q = r * k; thR(i & 1 ? '#ffffff' : '#ffd86b', Math.round(x + Math.cos(b) * q) - 2, Math.round(y + Math.sin(b) * q) - 2, 5, 5); }
    return false;
  },
  draw: function (f, cx, cy) { thBox(Math.round(f.x - cx), Math.round(f.y - cy) + 24, 51, 48, foeCol(f, '#a03038'), '#d85c4c', '#601c28'); thBox(Math.round(f.x - cx) + 16, Math.round(f.y - cy), 20, 26, '#f8b440', '#ffe8a0', '#c87820'); }
});

// --- ANGLER -----------------------------------------------------------------------------------
// s0: 0 waiting for a bite, 1 the rod goes back, 2 the hook is in the air, 3 got him, 4 winding in, 5 a sip of tea
// n0, n1 the hook; v0, v1 its speed; t1 how long the line has been stuck.

function anglerTip(f) { return { x: f.x + f.w * 0.5 + f.facing * (f.s0 === 1 ? -22 : 40), y: f.y + (f.s0 === 1 ? -4 : 10) }; }
function anglerRest(f, t) { f.s0 = 5; f.t0 = t || f.num.rest; }

// WITH TWO CARRIERS the hook takes whoever it meets, and from then on it is about him (vt: his number and one) until he is off it,
// whoever is nearer. The other one's letter frees him as well as his own.
function anglerBite(f) {
  if (f.s0 !== 2 || P.invulnT > 0 || P.knockT > 0 || P.ryeT > 0 || f.n0 <= P.x - 13 || f.n0 >= P.x + P.w + 13 || f.n1 <= P.y - 11 || f.n1 >= P.y + P.h + 9) return;
  f.s0 = 3; f.t0 = 1.5; f.t1 = 0; f.vt = Duo.cur + 1; P.onHat = -1; foeSound(f, 'w05.reel'); feelHit(0.3, f.n0, f.n1);
}
function anglerHis(f) {
  if (!Duo.on || Decoy.swap || f.s0 !== 3) return;
  if (duoIn(f.vt - 1)) duoUse(f.vt - 1); else anglerRest(f);
}
function anglerFree(f) {                       // he keeps his speed
  P.airCap = Math.max(P.airCap, Math.abs(P.vx)); P.vy = Math.min(P.vy, -260);
}
function anglerFish(f, dry) { return w5Lob(f, f.x + f.w * 0.5 + w5Side(f) * 20, f.y - 6, 1.2, 0.4, W5_FISH, dry); }
var FOE_ANGLER = foeKind({
  id: 'angler', name: 'ANGLER', w: 1.8, h: 2.2, hp: 5, score: 250, heavy: true, stun: 0.9, wake: 1100, col: '#f8b440',
  num: { wait: 0.7, tell: 1.02, air: 0.62, g: 1300, reel: 560, rest: 1.05, reach: 9.5, dmg: 15 },
  revive: function (f) { f.t0 = f.num.wait; },
  // Too far for the hook, he gets what was on it: too small, back with it.
  fire: { see: 15, near: 10, high: 7, every: 3.4, tell: 0.6,
    ok: function (f) { return f.s0 === 0 && anglerFish(f, true); },
    go: function (f) { if (anglerFish(f)) foeSound(f, 'w05.cast'); } },
  over: function (f, cx, cy) { if (foeFiring(f)) w5Map(W5_FISHM, W5_FISHC, Math.round(f.x - cx + f.w * 0.5 - f.facing * 30), Math.round(f.y - cy + 8) + ((f.age >> 2) & 1) * 2, (f.age >> 3) & 1 ? 1 : 3, false); },
  step: function (f, dt) {
    anglerHis(f);
    var n = f.num, seen = w5Seen(f, dt, n.reach), px = P.x + P.w * 0.5, py = P.y + P.h * 0.45, tip, i, d;
    f.vx *= 0.9;
    if (f.s0 === 0) {
      f.facing = w5Side(f); if (f.t0 > 0) f.t0 -= dt;
      if (seen && f.t0 <= 0 && Math.abs(py - f.y) < TS * 7) f.s0 = 1;
    } else if (f.s0 === 1) {
      if (f.tellT > 0.3 || !f.tellT) { f.facing = w5Side(f); f.n0 = px + P.vx * 0.12; f.n1 = py; }          // the last third of a second he is committed
      if (!foeTell(f, n.tell)) {
        f.s0 = 2; tip = anglerTip(f); var tx = f.n0, ty = f.n1;
        f.n0 = tip.x; f.n1 = tip.y; f.v0 = (tx - tip.x) / n.air; f.v1 = (ty - tip.y - 0.5 * n.g * n.air * n.air) / n.air; f.t0 = n.air + 0.35; f.t1 = 0;
        foeSound(f, 'w05.cast');
      }
    } else if (f.s0 === 2) {
      f.t0 -= dt;
      if (f.t1 <= 0) {
        f.v1 += n.g * dt; f.n0 += f.v0 * dt; f.n1 += f.v1 * dt;
        if (isBlocking(tileAt(Math.floor(f.n0 / TS), Math.floor(f.n1 / TS)))) { f.t1 = 0.25; f.t0 = 0.25; foeSound(f, 'w05.ding'); }
        for (i = 0; i < Toss.n; i++) if (Math.abs(Toss.a[i].x - f.n0) < 22 && Math.abs(Toss.a[i].y - f.n1) < 22) { tossKill(i); f.s0 = 4; f.s2 = 1; foeSound(f, 'w05.cast'); break; }
        w5Both(anglerBite, f);
      }
      if (f.s0 === 2 && f.t0 <= 0) { f.s0 = 4; f.s2 = 0; }
    } else if (f.s0 === 3) {
      f.t0 -= dt;
      var gx = f.x + f.w * 0.5 + f.facing * 40, gy = f.y + f.h * 0.4, dx = gx - px, dy = gy - py;
      d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      f.n0 = px; f.n1 = py;
      if (P.knockT > 0) { anglerRest(f); }                      // somebody else had him first
      else if (d < 34) { anglerRest(f, n.rest); foeSound(f, 'w05.bonk'); if (playerHurt(n.dmg, f.facing)) { P.vy = -300; P.vx = f.facing * 70; } }
      else {
        if (Math.abs(P.x - P.prevX) + Math.abs(P.y - P.prevY) < 1.5) f.t1 += dt; else f.t1 = 0;
        if (f.t1 > 0.3 || f.t0 <= 0) { anglerRest(f); foeSound(f, 'w05.snap'); }        // the line is caught on something
        else {                                                // against the pier's side he is hauled up it and over the edge, not left there to drop
          playerUnride(); P.vx = dx / d * n.reel; P.vy = f.age > 1 && Math.abs(P.x - P.prevX) < 1 && Math.abs(dx) > 20 ? -340 : dy / d * n.reel - 30; P.grounded = false; P.cut = true; P.airCap = n.reel; P.airJumps = TUNE.airJumps | 0; if ((f.age % 10) === 0) foeSound(f, 'w05.reel');
        }
      }
    } else if (f.s0 === 4) {
      tip = anglerTip(f); var ex = tip.x - f.n0, ey = tip.y - f.n1; d = Math.max(1, Math.sqrt(ex * ex + ey * ey));
      if (d < 26) { if (f.s2) puff(tip.x, tip.y, 0, -60, 3, PAL.mail); f.s2 = 0; anglerRest(f); } else { f.n0 += ex / d * 720 * dt; f.n1 += ey / d * 720 * dt; }
    } else { f.t0 -= dt; if ((f.age % 16) === 0) puff(f.x + f.w * 0.5 - f.facing * 20, f.y + f.h * 0.5, 0, -80, 1, '#f4fff8'); if (f.t0 <= 0) { f.s0 = 0; f.t0 = n.wait; } }
    if (!w5Float(f, dt, 12)) foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how) {
    if (f.s0 === 3) {                                       // he lets go
      var was = Duo.cur;
      foeSound(f, 'w05.snap'); anglerHis(f); if (f.s0 === 3) anglerFree(f); if (Duo.on) duoUse(was);
      fxPaper(f.n0, f.n1, f.facing, 3);
    }
    if (f.s0 !== 5) anglerRest(f, how === 'stomp' ? 0.6 : 0.8);
  },
  anim: function (f) {
    if (f.s0 === 1) { f.rate = w5Rate('angler.cast', 3, f.num.tell); return 'angler.cast'; }
    if (f.s0 === 2) return 'angler.cast';
    if (f.s0 === 3 || f.s0 === 4) return 'angler.cast';
    if (f.stunT > 0 || f.hurtT > 0) return 'angler.hurt';
    if (foeFiring(f)) { f.rate = w5Rate('angler.cast', 2, f.def.fire.tell); return 'angler.cast'; }
    f.rate = f.s0 === 5 ? 0.35 : 0.7;
    return 'angler.move';
  },
  paint: function (f, cx, cy) {
    if (!f.alive || f.s0 < 2 || f.s0 > 4) return false;
    if (!sprDrawAnim(bx, f.anim, Math.round(f.x - cx) + f.w * 0.5, Math.round(f.y - cy) + f.h, f.facing < 0, f.def.pal)) this.draw(f, cx, cy);
    var tip = anglerTip(f), ax = tip.x - cx, ay = tip.y - cy, hx = f.n0 - cx, hy = f.n1 - cy, i, k, sag = f.s0 === 3 ? 0 : 16, n = 26;
    for (i = 0; i <= n; i++) {                                   // the line, tight when he is on it
      k = i / n; var lx = Math.round(ax + (hx - ax) * k), ly = Math.round(ay + (hy - ay) * k + Math.sin(k * Math.PI) * sag);
      thR('#141826', lx - 2, ly - 1, 4, 4); thR(f.s0 === 3 ? '#ffe8a0' : '#f4fff8', lx - 1, ly, 2, 2);
    }
    hx = Math.round(hx); hy = Math.round(hy);
    if (f.s0 === 3) { bx.lineWidth = 3; bx.strokeStyle = '#ffe8a0'; bx.beginPath(); bx.arc(hx, hy, 24 + (f.age % 8), 0, 6.284); bx.stroke(); return true; }
    thR('#141826', hx - 7, hy - 9, 14, 12); thR('#d85c4c', hx - 5, hy - 7, 10, 5); thR('#f4fff8', hx - 5, hy - 2, 10, 3);      // a float, and the hook under it
    thR('#141826', hx - 3, hy + 2, 8, 13); thR('#b4c0c0', hx - 1, hy + 3, 3, 9); thR('#141826', hx - 9, hy + 7, 8, 8); thR('#b4c0c0', hx - 7, hy + 10, 7, 3); thR('#e9efe6', hx - 7, hy + 7, 2, 4);
    if (f.s2) thR('#fff6dd', hx - 9, hy + 1, 18, 11);
    return true;
  },
  draw: function (f, cx, cy) { var x = Math.round(f.x - cx), y = Math.round(f.y - cy); thBox(x + 4, y + 44, 48, 26, '#90694c', '#bc9468', '#644838'); thBox(x + 8, y + 10, 40, 40, foeCol(f, '#f8b440'), '#ffe8a0', '#c87820'); }
});

if (typeof sfxAdd === 'function') {
  sfxAdd('w05.snip', [0.10, 0.14, 1], function (t, B) { tone('square', 1500, 700, 0.04, 0.08, t, B); hiss('highpass', 3200, 2400, 2, 0.05, 0.12, t, B); tone('square', 1200, 500, 0.05, 0.08, t + 0.07, B); });
  sfxAdd('w05.flip', [0.15, 0.34, 1], function (t, B) { tone('triangle', 520, 260, 0.12, 0.20, t, B); tone('square', 880, 860, 0.20, 0.05, t + 0.05, B); tone('square', 1330, 1310, 0.24, 0.04, t + 0.07, B); });
  sfxAdd('w05.roll', [0.12, 0.22, 1], function (t, B) { hiss('lowpass', 260, 150, 1.4, 0.16, 0.26, t, B); tone('triangle', 95, 70, 0.10, 0.14, t, B); });
  sfxAdd('w05.spill', [0.15, 0.30, 1], function (t, B) { for (var i = 0; i < 4; i++) tone('sine', 420 - i * 60, 170, 0.07, 0.11, t + i * 0.06, B); });
  sfxAdd('w05.zap', [0.10, 0.30, 1], function (t, B) { tone('sawtooth', 240, 1500, 0.08, 0.10, t, B); hiss('bandpass', 3200, 1600, 5, 0.22, 0.16, t, B); tone('square', 90, 60, 0.18, 0.08, t + 0.05, B); });
  sfxAdd('w05.bell', [0.20, 1.10, 1], function (t, B) { tone('sine', 392, 390, 1.05, 0.24, t, B); tone('sine', 1046, 1040, 0.7, 0.10, t, B); tone('sine', 1610, 1600, 0.4, 0.06, t, B); hiss('highpass', 4000, 3000, 1, 0.03, 0.14, t, B); });
  sfxAdd('w05.ding', [0.08, 0.30, 0], function (t, B) { tone('sine', 1046, 1040, 0.26, 0.10, t, B); tone('sine', 1610, 1600, 0.16, 0.05, t, B); });
  sfxAdd('w05.cast', [0.15, 0.30, 1], function (t, B) { hiss('bandpass', 900, 3000, 3, 0.20, 0.16, t, B); tone('sine', 700, 1500, 0.24, 0.04, t, B); });
  sfxAdd('w05.reel', [0.12, 0.16, 1], function (t, B) { for (var i = 0; i < 4; i++) tone('square', 900 + i * 90, 700, 0.02, 0.07, t + i * 0.035, B); });
  sfxAdd('w05.snap', [0.15, 0.18, 0], function (t, B) { tone('triangle', 1400, 200, 0.12, 0.16, t, B); hiss('highpass', 2600, 1800, 1, 0.05, 0.16, t, B); });
  sfxAdd('w05.bonk', [0.15, 0.22, 1], function (t, B) { tone('triangle', 260, 120, 0.14, 0.26, t, B); tone('sine', 900, 880, 0.18, 0.07, t, B); });
}
