'use strict';
// World 9, Air Mail. The five enemies of this world.
//
//   balloonist  three sandbags, each time higher   A step on the way up, or too late.
//   tuberider   comes out of the pipes he uses     Which mouth, and is it the one I want?
//   magnet      bends letters and pulls him in     From above, or the moment it lets go.
//   goose       five in a V, back and forth, lower Ride them, or break them at the leader.
//   rival       races him and takes the pickups    Past the flag first, or down with him.
//
// All of them are steady: the same wind-up, act and rest every time.

// A painted clip held at one picture, so a wind-up shows exactly its own frames
// for exactly as long as its tell. `frame` may be a fraction.
function w9Pose(f, clip, frame) {
  animPlay(f.anim, clip); f.rate = 0;
  var c = typeof SPR !== 'undefined' ? SPR.clips[clip] : null;
  if (c && c.fps > 0) f.anim.t = (Math.max(0, Math.min(c.frames - 1, Math.floor(frame))) + 0.5) / c.fps;
  return clip;
}
function w9Near(f, x, y) { return Math.abs(P.x + P.w * 0.5 - f.x - f.w * 0.5) < x * TS && Math.abs(P.y + P.h * 0.5 - f.y - f.h * 0.5) < y * TS; }

// TWO CARRIERS (js/duo.js). P is the one an enemy goes for; what is asked of both is asked here.
// One of them down is no lost life: the race runs on and the geese fly on with the other one. Only when both were down is it begun again.
function w9Half() { return Duo.on && (!Duo.a[0].up || !Duo.a[1].up); }
// The one who is further on in a race is the one the race is against: P from here on, until the next enemy has its turn.
function w9First(face) { if (Duo.on && duoIn(0) && duoIn(1)) duoUse((Duo.a[1].P.x - Duo.a[0].P.x) * face > 0 ? 1 : 0); }
// fn for each who is there, as P, and then P is who he was.
function w9Each(fn, f, dt) {
  if (!Duo.on) { fn(f, dt); return; }
  for (var k = 0, was = Duo.cur; k < 2; k++) if (duoIn(k)) { duoUse(k); fn(f, dt); }
  duoUse(was);
}

// --- From further off (js/enemy.js, "Fire from a distance") ------------------------------------------------------------
//   balloonist   a paper plane that swoops to the height of his head     lie down
//   rival        his roll of parcel tape, along the ground               jump it
//   goose        an egg, with a mark where it comes down                 do not be there
//   storm drone  a ball of lightning, straight at where he was           walk on
//   magnet       a big iron nut off its own face, the same way           walk on
// None of them cares about a letter. World 10 uses the helpers too.
// Is there time to see it come? `v`: how fast it flies, `tell`: the wind-up still ahead. At a run he is on top of whoever throws before the arm
// is up, so the wind-up starts while he is far off or not at all.
function w9Time(f, v, tell) {
  var dx = f.x + f.w * 0.5 - P.x - P.w * 0.5, d = dx > 0 ? 1 : -1, run = Math.max(0, P.vx * d);
  return Math.abs(dx) - tell * Math.max(0, run - Math.max(0, f.vx * d)) >= Math.max(TS * 3.5, (v + run) * (tell ? 0.24 : 0.2));
}
// And at the end of it: still in the picture, and not on top of him. Otherwise it keeps its shot, and tries again soon.
function w9Go(f, v) {
  var x = f.x + f.w * 0.5, y = f.y + f.h * 0.5;
  if (w9Time(f, v, 0) && !(typeof Cam !== 'undefined' && view.eh && (x < Cam.x || x > Cam.x + view.w || y < Cam.y || y > Cam.y + view.h))) return true;
  f.fireT = 0.5; return false;
}
// What there is to stand on at x, near the height he last stood at; -1 for nothing, or a wall.
function w9Foot(x) {
  var y = P.footY - TS * 2.2, s = surfaceBelow(x, y, TS * 6), r, v, top;
  for (r = 0; r < 7; r++) {
    v = tileAt(Math.floor(x / TS), Math.floor(y / TS) + r);
    top = (Math.floor(y / TS) + r) * TS;
    if (v === ONEWAY && top < P.footY - TS * 1.2) continue;                 // a shelf over his head is not what he stands on
    if (isBlocking(v) || v === ONEWAY) { if (!r) return -1; return s >= 0 && s < top ? s : top; }
  }
  return s;
}
// A lob to where he is going, or to where he is if there is no ground to come down on. With none there either it waits.
function w9Lob(f, x, y, secs, k, o) {
  var to = fireLead(secs, k), g = w9Foot(to);
  if (g < 0) { to = P.x + P.w * 0.5; g = w9Foot(to); }
  if (g < 0) { f.fireT = 0.5; return null; }
  var s = fireLob(x, y, to, g, secs, o);
  if (s && tileAt(Math.floor(to / TS), Math.floor((g + 2) / TS)) === ONEWAY) s.life = secs + 0.02;      // a shot goes through a thin ledge: it ends on the mark all the same
  return s;
}
// How far something can roll from x that way before the ground ends, px.
function w9Roll(x, feet, dir, most) { for (var d = 16; d < most; d += 16) if (!rivalFooting(x + dir * d, feet, 6)) return d - 16; return most; }
function w9Rolls(f, dir) { return f.grounded && Math.abs(P.footY - f.y - f.h) < 12 && w9Roll(f.x + f.w * 0.5, f.y + f.h, dir, TS * 18) >= Math.abs(P.x + P.w * 0.5 - f.x - f.w * 0.5) + TS; }
// Small pictures out of letters, one letter two pixels, kept as a canvas.
function w9Bits(key, rows, pal) {
  return w9Art(key, rows[0].length * 2, rows.length * 2, function (g) { for (var y = 0; y < rows.length; y++) for (var x = 0; x < rows[y].length; x++) if (pal[rows[y][x]]) { g.fillStyle = pal[rows[y][x]]; g.fillRect(x * 2, y * 2, 2, 2); } });
}
function w9Turned(c, x, y, a, flip) { if (!c) return; bx.save(); bx.translate(Math.round(x), Math.round(y)); if (flip) bx.scale(-1, 1); bx.rotate(a); bx.drawImage(c, -(c.width >> 1), -(c.height >> 1)); bx.restore(); }
// What it is about to throw, in its hand while it winds up.
var W9_HAND = { x: 0, y: 0, vx: 0, vy: 0, age: 0, spin: 0, r: 0, sent: true };
function w9Hand(f, o, dx, dy, cx, cy) {
  if (!foeFiring(f)) return;
  var h = W9_HAND; h.x = f.x + f.w * 0.5 + f.facing * dx; h.y = f.y + dy + (foeFiring(f) > 0.6 ? (f.age >> 1 & 1) * 2 : 0); h.vx = f.facing; h.r = o.r; h.age = f.age / 60;
  o.draw(h, cx, cy);
}
var W9_PLANE = { dmg: 11, r: 10, life: 3, thru: false, draw: function (s, cx, cy) {
  var c = w9Bits('plane', [
    'KKK.................', 'KWWKKK..............', 'KRWWWWKKK...........', '.KRWWWWWWKKKK.......', '.KBWWWWWWWWWWKKKK...', '..KKKKKKKKKKKKWWWKK.', '..KRCCBCCRCCBCKWWWWK', '...KCCCCCCCKKKKKKKK.', '...KBCCCKKKK........', '....KRCKK...........', '....KKK.............'],
    { K: W9.ink, W: '#fffaf0', C: W9.cloud[1], R: W9.red[2], B: W9.sky[0] }), x = s.x - cx, y = s.y - cy, v = Math.abs(s.vx) || 1, i;
  if (!s.sent) for (i = 1; i < 5; i++) { bx.globalAlpha = 0.75 - i * 0.15; thR('#ffffff', Math.round(x - s.vx * 0.022 * i) - 12 * (s.vx > 0 ? 1 : -1) - 4, Math.round(y - (s.vy - s.g * 0.011 * i) * 0.022 * i), 8, 2); }
  bx.globalAlpha = 1;
  w9Turned(c, x, y, Math.atan2(s.vy, v), s.vx < 0);
} };
// It comes down, or up, to just over where his back is when he lies flat, levels out there, and is gone upwards again.
function w9Plane(f) {
  if (!w9Go(f, 290)) return;
  var x = f.x + f.w * 0.5 + f.facing * 26, y = f.y + f.h * 0.72, dx = P.x + P.w * 0.5 - x, dy = P.footY - crouchHeight() - 8 - W9_PLANE.r - y;
  var secs = Math.max(0.85, Math.abs(dx) / 290, Math.abs(dy) / 270), s = fireFlat(x, y, 1, dx / secs, W9_PLANE);
  if (s) { s.vy = 2 * dy / secs; s.g = -s.vy / secs; }
  foeSound(f, 'w09.rope');
}
var W9_TAPE = { dmg: 11, r: 12, life: 2.2, draw: function (s, cx, cy) {
  var c = w9Art('tape', 28, 28, function (g) { w9Ball(g, 14, 14, 14, W9.ink); w9Ball(g, 14, 14, 12, W9.wood[2]); w9Ball(g, 13, 12, 9, W9.wood[3]); w9Ball(g, 14, 14, 7, W9.ink); w9Ball(g, 14, 14, 5, W9.cloud[2]); w9Ball(g, 14, 14, 3, W9.ink); g.fillStyle = W9.red[2]; g.fillRect(12, 2, 5, 5); g.fillRect(12, 22, 5, 4); });
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx > 0 ? 1 : -1, l = s.sent ? 0 : Math.min(70, Math.round(s.age * 260));
  if (l) { thR(W9.ink, d > 0 ? x - l : x, y + 8, l, 6); thR(W9.wood[3], d > 0 ? x - l + 2 : x, y + 10, l - 2, 2); }      // what has come off it lies behind it
  w9Turned(c, x, y, s.sent ? 0 : d * s.age * 15);
} };
var W9_EGG = { dmg: 11, r: 11, g: 560, life: 4, floor: true, draw: function (s, cx, cy) {
  fireMark(s, cx, cy);
  var c = w9Art('egg', 24, 30, function (g) { w9Ball(g, 12, 18, 12, W9.ink); g.save(); g.translate(12, 13); g.scale(0.8, 1); w9Ball(g, 0, 0, 13, W9.ink); g.restore(); w9Ball(g, 12, 18, 10, W9.cloud[1]); g.save(); g.translate(12, 13); g.scale(0.76, 1); w9Ball(g, 0, 0, 11, W9.cloud[2]); g.restore(); w9Ball(g, 11, 16, 8, W9.cloud[2]); g.fillStyle = '#ffffff'; g.fillRect(8, 7, 4, 6); g.fillStyle = W9.coral[1]; g.fillRect(14, 12, 2, 2); g.fillRect(8, 18, 4, 2); g.fillRect(14, 22, 2, 2); g.fillRect(16, 17, 2, 2); });
  w9Turned(c, s.x - cx, s.y - cy, s.sent ? 0 : s.age * 8);
}, land: function (s) { foeSplat(s.x, s.y + s.r); } };
function foeSplat(x, y) { fxChips(x, y - 4, 5, '#fffaf0'); fxDust(x, y, 1, 4, '#f8b440'); fxDust(x, y, -1, 4, '#f8b440'); sfx('w10.slap', x, y); }
var W9_BOLT = { dmg: 11, r: 11, life: 2.4, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), k = Math.floor(s.age * 20) & 3, i;
  var c = w9Art('bolt' + k, 36, 36, function (g) {
    for (var p = 0; p < 2; p++) { g.strokeStyle = p ? '#c8ecf0' : W9.ink; g.lineWidth = p ? 3 : 7; for (var j = 0; j < 5; j++) { var a = j * 1.2566 + k * 0.7, b = a + (j & 1 ? 0.5 : -0.5); g.beginPath(); g.moveTo(18, 18); g.lineTo(18 + Math.cos(b) * 11, 18 + Math.sin(b) * 11); g.lineTo(18 + Math.cos(a) * 15, 18 + Math.sin(a) * 15); g.stroke(); } }
    w9Ball(g, 18, 18, 11, W9.ink); w9Ball(g, 18, 18, 9, W9.sky[1]); w9Ball(g, 17, 17, 7, W9.sky[2]); w9Ball(g, 17, 16, 4, '#ffffff');
  });
  if (!s.sent) for (i = 1; i < 4; i++) { bx.globalAlpha = 0.6 - i * 0.14; thR(i & 1 ? '#ffffff' : W9.sky[2], Math.round(x - s.vx * 0.03 * i) - 4, Math.round(y - s.vy * 0.03 * i) - 4 + (k & 1) * 4, 8 - i, 8 - i); }
  bx.globalAlpha = 1;
  if (c) bx.drawImage(c, x - 18, y - 18);
} };

// Not one that falls: its own pull would bend that back to it.
var W9_NUT = { dmg: 11, r: 11, life: 2.4, draw: function (s, cx, cy) {
  var c = w9Bits('w9nut', [
    '....KKKKKK....', '...KWWWWLLK...', '..KWLLLLLLMK..', '..KLLLLLLLMK..', '.KWLLKKKKLLMK.', '.KLLKOOOOKLMK.', 'KWLLKO..OKLLMK', 'KLLLKO..OKLMMK', '.KLLKOOOOKMMK.', '.KLLLKKKKLMMK.', '..KLLLLLMMMK..', '..KLLLMMMMRK..', '...KMMMMRRK...', '....KKKKKK....'],
    { K: W9.ink, W: '#ffffff', L: '#c9d2da', M: '#9cacbc', O: '#5b6878', R: W9.wood[2] }), x = s.x - cx, y = s.y - cy, i;
  if (!s.sent) for (i = 1; i < 4; i++) { bx.globalAlpha = 0.6 - i * 0.14; thR(i & 1 ? '#ffffff' : '#7ec3e6', Math.round(x - s.vx * 0.035 * i) - 4, Math.round(y - s.vy * 0.035 * i) - 4, 9 - i, 9 - i); }
  bx.globalAlpha = 1; w9Turned(c, x, y, s.sent ? 0 : Math.floor(s.age * 20) * 0.5236);
}, land: function (s) { sfx('w09.clink', s.x, s.y); fxSpark(s.x, s.y, 0, 4, '#c8ecf0'); } };

if (typeof sfxAdd === 'function') {
  sfxAdd('w09.rope', [0.1, 0.2, 1], function (t, B) { tone('triangle', 520, 240, 0.08, 0.16, t, B); hiss('bandpass', 900, 400, 3, 0.10, 0.12, t, B); });
  sfxAdd('w09.sand', [0.08, 0.2, 1], function (t, B) { hiss('lowpass', 700, 160, 0.8, 0.16, 0.36, t, B); tone('sine', 120, 60, 0.10, 0.28, t, B); });
  sfxAdd('w09.leak', [0.12, 0.28, 1], function (t, B) { hiss('highpass', 3200, 1900, 1.5, 0.22, 0.14, t, B); tone('sawtooth', 700, 330, 0.18, 0.05, t, B); });
  sfxAdd('w09.boing', [0.1, 0.3, 0], function (t, B) { tone('sine', 170, 520, 0.12, 0.30, t, B); tone('sine', 520, 320, 0.14, 0.16, t + 0.12, B); });
  sfxAdd('w09.squeal', [0.2, 0.35, 1], function (t, B) { tone('square', 900, 1700, 0.10, 0.08, t, B); tone('square', 1500, 1150, 0.16, 0.07, t + 0.09, B); });
  sfxAdd('w09.hum', [0.2, 0.5, 1], function (t, B) { tone('sawtooth', 92, 96, 0.45, 0.09, t, B); tone('sawtooth', 138, 145, 0.45, 0.06, t, B); tone('sine', 700, 760, 0.40, 0.04, t, B); });
  sfxAdd('w09.clink', [0.05, 0.12, 1], function (t, B) { tone('triangle', 1700, 1500, 0.06, 0.16, t, B); tone('sine', 2500, 2400, 0.09, 0.07, t, B); });
  sfxAdd('w09.honk', [0.13, 0.19, 1], function (t, B) { var r = 0.95 + Math.random() * 0.1; tone('sawtooth', 330 * r, 250 * r, 0.16, 0.15, t, B); tone('square', 495 * r, 380 * r, 0.14, 0.08, t + 0.01, B); hiss('bandpass', 900, 700, 4, 0.12, 0.10, t, B); });
  sfxAdd('w09.panic', [0.3, 0.43, 1], function (t, B) { for (var i = 0; i < 4; i++) tone('sawtooth', 420 + i * 70, 300 + i * 40, 0.09, 0.10, t + i * 0.1, B); });
  sfxAdd('w09.jet', [0.18, 0.3, 1], function (t, B) { hiss('bandpass', 500, 1500, 1, 0.26, 0.20, t, B); tone('sawtooth', 90, 170, 0.22, 0.07, t, B); });
  sfxAdd('w09.grab', [0.1, 0.2, 1], function (t, B) { tone('square', 620, 930, 0.07, 0.11, t, B); tone('square', 930, 620, 0.09, 0.09, t + 0.08, B); });
  sfxAdd('w09.spill', [0.3, 0.39, 0], function (t, B) { for (var i = 0; i < 5; i++) tone('triangle', 1400 - i * 170, 1200 - i * 160, 0.07, 0.15, t + i * 0.07, B); });
}

// --- Ballast Balloonist -----------------------------------------------------
//   s0  0 looking down, 1 bag in hand, 2 going up, 3 out of bags: he only salutes
//   n0 bags gone, v0 the height he keeps, t0 rest, t2 how long he has been over him
var W9_BAG = { dmg: 14, r: 12, g: 900, life: 4, back: true, backDmg: 3, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
  if (!s.sent) { bx.strokeStyle = '#ffd24a'; bx.lineWidth = 2; bx.beginPath(); bx.arc(x, y, Math.round(18 + 2 * Math.sin(s.age * 14)), 0, 6.2832); bx.stroke(); }
  var c = w9Art('bag', 36, 40, function (g) { w9Box(g, 6, 10, 24, 26, 9, W9.cloud[2], 5); g.fillStyle = W9.coral[3]; g.fillRect(7, 26, 22, 8); g.fillStyle = W9.coral[2]; g.fillRect(9, 31, 18, 4); w9Box(g, 12, 3, 12, 9, 3, W9.cloud[2], 4); g.fillStyle = W9.red[2]; g.fillRect(10, 11, 16, 5); });
  if (c) bx.drawImage(c, x - 18, y - 22);
}, land: function (s) { sfx('w09.sand', s.x, s.y); fxDust(s.x, s.y, 1, 5, '#e6cf9a'); fxDust(s.x, s.y, -1, 5, '#e6cf9a'); fxCloud(s.x, s.y, 1, 2, '#e6cf9a'); feelShake(0.12); } };

var FOE_BALLOONIST = foeKind({
  id: 'balloonist', name: 'BALLAST BALLOONIST', w: 1.6, h: 2.6, hp: 3, touch: 12, score: 120, flies: true, col: '#f2a477',
  num: { tell: 0.85, rest: 1.05, rise: 1.4, bags: 3, drift: 45 },
  // Further off he folds one of the letters. With his bags gone it is all he has, and he goes on with it.
  fire: { see: 15, near: 6, high: 11, every: 2.8, tell: 0.6, sight: true, ok: function (f) { return (f.s0 === 0 && f.t2 <= 0 || f.s0 === 3) && w9Time(f, 290, 0.6); }, go: w9Plane },
  revive: function (f) { f.v0 = f.homeY; },
  step: function (f, dt) {
    var dx = P.x + P.w * 0.5 - f.x - f.w * 0.5, i, s, q, below = P.y + P.h > f.y + f.h - 4;
    f.t1 += dt;
    for (i = 0; i < Shots.n; i++) {                       // his bags go through a cloud and take it with them
      s = Shots.a[i];
      if (s.owner === f && !s.sent && (q = cloudAt(s.x, s.y))) { cloudBurst(q); s.vy *= 0.5; }
    }
    var reach = f.leash || TS * 3, goal = Math.max(f.homeX - reach, Math.min(f.homeX + reach, f.x + dx));
    var go = f.s0 === 1 || f.s0 === 3 || Math.abs(dx) > TS * 9 ? 0 : Math.max(-1, Math.min(1, (goal - f.x) / 40)) * f.num.drift;
    f.vx = approach(f.vx, go, 260 * dt);
    f.vy = Math.max(-170, Math.min(170, (f.v0 + Math.sin(f.t1 * 1.8) * 6 - f.y) * 3));
    if (f.s0 === 0) {
      if (Math.abs(dx) > 4) f.facing = dx > 0 ? 1 : -1;
      f.t2 = Math.abs(dx) < TS * 2.3 && below && w9Near(f, 3, 11) ? f.t2 + dt : 0;
      if (f.t2 > 0.2) f.s0 = 1;
    } else if (f.s0 === 1) {
      if (!foeTell(f, f.num.tell)) {
        f.s0 = 2; f.t0 = f.num.rest; f.t2 = 0; f.n0++;
        f.v0 -= f.num.rise * TS;
        shotFire(f.x + f.w * 0.5, f.y + f.h - 6, 0, 70, 0, W9_BAG); foeSound(f, 'w09.rope');
      }
    } else if (f.s0 === 2) { f.t0 -= dt; if (f.t0 <= 0) f.s0 = f.n0 >= f.num.bags ? 3 : 0; }
    moveEntity(f, f.vx * dt, f.vy * dt); f.grounded = false;
    if (f.hitY === -1) f.v0 = Math.max(f.v0, f.y);
  },
  // The balloon is the softest thing in the sky: a higher bounce than any head,
  // and he sinks for it. A letter lets some air out, so he comes down a little.
  hit: function (f, how) {
    if (how === 'stomp') { P.vy = -(Input.jump.held ? 1060 : 820); f.v0 = Math.min(f.homeY + TS * 2, f.v0 + TS); if (f.s0 === 1) f.s0 = 0; foeSound(f, 'w09.boing'); }
    else { f.v0 = Math.min(f.homeY + TS * 2, f.v0 + TS * 0.6); foeSound(f, 'w09.leak'); }
  },
  anim: function (f) {
    if (foeOuch(f)) return 'balloonist.hurt';
    if (f.s0 === 1) return w9Pose(f, 'balloonist.drop', foeTelling(f) * 2);
    if (foeFiring(f)) return w9Pose(f, 'balloonist.drop', foeFiring(f) * 2);
    if (f.s0 === 2) return w9Pose(f, 'balloonist.drop', 2 + (1 - f.t0 / f.num.rest) * 3);
    return f.s0 === 3 && f.t1 % 2.4 < 0.7 ? w9Pose(f, 'balloonist.drop', 4) : 'balloonist.move';
  },
  over: function (f, cx, cy) { w9Hand(f, W9_PLANE, 26, f.h * 0.72, cx, cy); }
});

// --- Tube Rider ---------------------------------------------------------------
// She lives in the nearest tube. On a pipe she goes from mouth to mouth in the
// order he would; alone she uses the one she has.
//   s0  0 waiting inside, 1 rattling along the pipe, 2 at the mouth, 3 out and
//       flying, 4 hanging there, turning over, 5 back in
//   v0, v1 where she was when she left; n0 the way she goes, radians
function riderHome(f) {
  if (f.tube !== undefined && f.tube !== null) return f.tube;
  var best = null, bd = TS * 9;
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.kind !== TH_TUBE) continue;
    var d = Math.abs(tubeX(t) - f.homeX - f.w * 0.5) + Math.abs(tubeY(t) - f.homeY - f.h * 0.5);
    if (d < bd) { bd = d; best = t; }
  }
  return (f.tube = best);
}
// He is near one of the mouths she can come out of.
function riderSmells(f, L) {
  if (!L) return w9Near(f, 13, 10);
  for (var i = 0; i < L.a.length; i++) if (Math.abs(P.x - L.a[i].x) < TS * 13 && Math.abs(P.y - L.a[i].y) < TS * 10) return true;
  if (Duo.on && duoIn(1 - Duo.cur)) { var p = Duo.a[1 - Duo.cur].P; for (i = 0; i < L.a.length; i++) if (Math.abs(p.x - L.a[i].x) < TS * 13 && Math.abs(p.y - L.a[i].y) < TS * 10) return true; }
  return false;
}
function riderAt(f, x, y) { f.x = x - f.w * 0.5; f.y = y - f.h * 0.5; }

var FOE_TUBERIDER = foeKind({
  id: 'tuberider', name: 'TUBE RIDER', w: 1.8, h: 1.1, hp: 2, score: 130, flies: true, col: '#d2453f',
  num: { tell: 0.9, speed: 560, far: 5.5, hang: 1.1, pipe: 430, wait: 0.5 },
  touch: function (f) { return f.s0 === 3 ? 15 : 0; },
  revive: function (f) { f.tube = null; f.t0 = 0.3; },
  untouchable: function (f) { return f.s0 < 2; },
  step: function (f, dt) {
    var t = riderHome(f), L = t && tubeLine(t), o, a, dx, dy, d, p;
    var mx = t ? tubeX(t) : f.homeX + f.w * 0.5, my = t ? tubeY(t) : f.homeY + f.h * 0.5;
    f.t0 -= dt; f.grounded = false;
    if (f.s0 === 0) {
      riderAt(f, mx, my); f.vx = f.vy = 0;
      if (f.t0 > 0 || !riderSmells(f, L)) return;
      if (L) { f.s0 = 1; f.t1 = 0; } else f.s0 = 2;
    } else if (f.s0 === 1) {
      o = tubeNext(t); f.t1 += dt * f.num.pipe;
      p = tubeAlong(L, t.n1, o.n1, f.t1); riderAt(f, p[0], p[1]);
      L.bump = Things.now; L.bx = p[0]; L.by = p[1];
      t.v1 = Math.max(t.v1, 0.25); sfx('w09.rattle', p[0], p[1]);
      if (f.t1 >= tubeLen(L, t.n1, o.n1)) { f.tube = o; f.s0 = 2; o.v1 = 1; }
    } else if (f.s0 === 2) {
      a = t ? -tubeDir(t) * Math.PI / 4 : f.faceHome < 0 ? Math.PI : 0;
      if (t && (P.inside === t || tubeBusy(t))) { riderAt(f, mx, my); f.n0 = a; return; }      // his turn first
      var go = foeTell(f, f.num.tell), k = go ? foeTelling(f) : 1;
      if (t) { t.v1 = 0.35 + 0.65 * k; if (!t.num.turn) f.n0 = a; else if (k < 0.1) f.n0 = a; } else f.n0 = a;
      riderAt(f, mx + Math.cos(f.n0) * (10 + 26 * k), my + Math.sin(f.n0) * (10 + 26 * k));
      f.facing = Math.cos(f.n0) < -0.1 ? -1 : Math.cos(f.n0) > 0.1 ? 1 : P.x < f.x ? -1 : 1;
      if (!go) { f.s0 = 3; f.v0 = f.x; f.v1 = f.y; foeSound(f, 'tube'); foeSound(f, 'w09.squeal'); fxCloud(mx + Math.cos(f.n0) * 36, my + Math.sin(f.n0) * 36, f.facing, 4, '#ffffff'); feelShake(0.12); }
    } else if (f.s0 === 3) {
      dx = f.x - f.v0; dy = f.y - f.v1; d = Math.sqrt(dx * dx + dy * dy) / (f.leash || f.num.far * TS);
      var v = f.num.speed * (d > 0.75 ? 0.55 : 1);
      f.vx = Math.cos(f.n0) * v; f.vy = Math.sin(f.n0) * v;
      moveEntity(f, f.vx * dt, f.vy * dt);
      if (f.age % 4 === 0) fxDust(f.x + f.w * 0.5, f.y + f.h * 0.5, 0, 1, '#ffffff');
      if (d >= 1 || f.hitX || f.hitY) riderHang(f);
    } else if (f.s0 === 4) {
      f.vx *= 0.9; f.vy = f.vy * 0.9 + Math.sin(f.age * 0.12) * 2;
      moveEntity(f, f.vx * dt, f.vy * dt);
      if (f.t0 <= 0) f.s0 = 5;
    } else {
      dx = mx - f.x - f.w * 0.5; dy = my - f.y - f.h * 0.5; d = Math.sqrt(dx * dx + dy * dy);
      var s = Math.min(d, 460 * dt);
      if (d > 0.01) { f.x += dx / d * s; f.y += dy / d * s; f.vx = f.vy = 0; f.n0 = Math.atan2(-dy, -dx); }
      if (d < 12) { f.s0 = 0; f.t0 = f.num.wait; if (t) { t.v1 = 0.8; thingSfx(t, 'w09.gulp'); } }
    }
  },
  hit: function (f, how) { if (how === 'stomp') { riderHang(f); f.t0 = f.num.hang + 0.6; } else if (f.s0 === 3) riderHang(f); },
  anim: function (f) {
    return foeOuch(f) ? 'tuberider.hurt' : f.s0 === 2 ? w9Pose(f, 'tuberider.pop', foeTelling(f) * 2)
      : f.s0 === 4 ? w9Pose(f, 'tuberider.pop', f.t0 > f.num.hang * 0.55 ? 3 : 4) : f.s0 === 3 ? w9Pose(f, 'tuberider.pop', 2) : 'tuberider.move';
  },
  under: function (f, cx, cy) {
    if (f.tube || !f.alive) return;                       // nobody gave her a tube: she brings a mouth of her own
    sprDraw(bx, 'w09.m.tube', f.faceHome < 0 ? 8 : 0, f.homeX + f.w * 0.5 - cx, f.homeY + f.h * 0.5 - cy);
  },
  paint: function (f, cx, cy) {
    if (f.s0 < 2 && f.alive) return true;
    if (!f.alive || foeOuch(f) || f.s0 === 4) return false;
    var x = f.x + f.w * 0.5 - cx, y = f.y + f.h * 0.5 - cy, t = f.tube, a = f.n0;
    bx.save();
    if (f.s0 === 2 || f.s0 === 5) {                       // only what is out of the mouth shows
      var mx = t ? tubeX(t) : f.homeX + f.w * 0.5, my = t ? tubeY(t) : f.homeY + f.h * 0.5;
      bx.translate(mx - cx, my - cy); bx.rotate(a); bx.beginPath(); bx.rect(TUBE_R - 8, -70, 900, 140); bx.clip(); bx.rotate(-a); bx.translate(cx - mx, cy - my);
    }
    bx.translate(Math.round(x), Math.round(y)); bx.rotate(f.facing < 0 ? a + Math.PI : a);
    var ok = sprDrawAnim(bx, f.anim, 0, f.h * 0.5, f.facing < 0, f.def.pal);
    bx.restore();
    return ok;
  }
});
function riderHang(f) { f.s0 = 4; f.t0 = f.num.hang; }

// --- Magnet Crane ---------------------------------------------------------------
//   s0  0 hovering, 1 the hum, 2 pulling, 3 let go: its magnet is dead
//   n1  letters stuck to it
function magnetBend(f, m, dt, k) {
  var mx = f.x + f.w * 0.5, my = f.y + f.h * 0.78, dx = mx - m.x, dy = my - m.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d > TS * f.num.reach || d < 4 || m.y < f.y + 8) return;            // nothing above its head is bent
  var v = Math.sqrt(m.vx * m.vx + m.vy * m.vy), a = f.num.bend * k * (1 - d / (TS * f.num.reach) * 0.6) * dt;
  m.vx += dx / d * a; m.vy += dy / d * a;
  var w = Math.sqrt(m.vx * m.vx + m.vy * m.vy) || 1;
  m.vx *= v / w; m.vy *= v / w;                                           // turned, not sped up
}
function magnetPull(f, dt) {
  var dx = P.x + P.w * 0.5 - f.x - f.w * 0.5, dy = P.y + P.h * 0.5 - f.y - f.h * 0.8;
  if (!w9Near(f, f.num.reach, 6) || P.inside || P.knockT > 0 || Math.abs(dx) <= 6 || P.ryeT > 0) return;
  var vx = P.vx, vy = P.vy;                                // like a belt under him: he can run out of it
  moveEntity(P, -(dx > 0 ? 1 : -1) * f.num.force * dt, 0); P.vx = vx; P.vy = vy;
  if (!P.grounded && dy > 0) P.vy -= 380 * dt;
  if (f.age % 5 === 0) fxDust(P.x + P.w * 0.5, P.y + P.h * 0.5, dx > 0 ? -1 : 1, 1, '#c8ecf0');
}
// The string of sparks that has him. cx: the picture's place.
var MagnetAt = [0, 0];
function magnetString(f) {
  if (!w9Near(f, f.num.reach, 6) || P.inside) return;
  for (var i = 0, j, cx = MagnetAt[0], cy = MagnetAt[1], mx = f.x + f.w * 0.5 - cx, my = f.y + f.h * 0.8 - cy; i < 9; i++) {
    var u = (i + (f.t1 * 5) % 1) / 9, hx = P.x + P.w * 0.5 - cx, hy = P.y + P.h * 0.45 - cy;
    j = Math.sin(u * 3.14) * Math.sin(f.age * 0.5 + i * 2) * 9; bx.globalAlpha = 1;
    thR(W9.ink, Math.round(hx + (mx - hx) * u) - 4, Math.round(hy + (my - hy) * u + j) - 4, 8, 8); thR(i & 1 ? '#c8ecf0' : '#ffffff', Math.round(hx + (mx - hx) * u) - 2, Math.round(hy + (my - hy) * u + j) - 2, 4, 4);
  }
}
var FOE_MAGNET = foeKind({
  id: 'magnet', name: 'MAGNET CRANE', w: 1.8, h: 2, hp: 4, touch: 12, score: 150, flies: true, heavy: true, col: '#c9d2da',
  num: { tell: 0.95, pull: 2, rest: 1.15, wait: 1.1, reach: 7.5, force: 170, bend: 5200, drift: 55 },
  // Out of reach of its pull, it lets one go.
  fire: { see: 15, near: 9, high: 9, every: 2.8, tell: 0.6, sight: true, ok: function (f) { return f.s0 === 0 && P.y > f.y && w9Time(f, 290, 0.6); }, go: function (f) {
    if (w9Go(f, 290) && fireAim(f.x + f.w * 0.5, f.y + f.h + 6, 290, W9_NUT)) foeSound(f, 'w09.clink');
  } },
  revive: function (f) { f.t0 = 0.5; },
  step: function (f, dt) {
    var dx = P.x + P.w * 0.5 - f.x - f.w * 0.5, dy = P.y + P.h * 0.5 - f.y - f.h * 0.8, i, k = f.s0 === 0 ? 0.55 : f.s0 === 3 ? 0 : 1;
    var reach = f.leash || TS * 3, near = w9Near(f, f.num.reach + 1, 7);
    f.t1 += dt; if (f.t0 > 0) f.t0 -= dt;
    if (k) {
      for (i = 0; i < Toss.n; i++) magnetBend(f, Toss.a[i], dt, k);
      for (i = 0; i < Shots.n; i++) if (Shots.a[i].g && !Shots.a[i].sent) magnetBend(f, Shots.a[i], dt, k * 0.5);
    }
    var goal = near && f.s0 === 0 ? Math.max(f.homeX - reach, Math.min(f.homeX + reach, f.x + dx)) : f.x;
    f.vx = approach(f.vx, Math.max(-1, Math.min(1, (goal - f.x) / 40)) * f.num.drift, 300 * dt);
    f.vy = (f.homeY + (f.s0 === 3 ? TS * 0.8 : 0) + Math.sin(f.t1 * 2.3) * 5 - f.y) * 3.5;
    if (f.s0 === 0) {
      if (Math.abs(dx) > 6) f.facing = dx > 0 ? 1 : -1;
      if (near && f.t0 <= 0) f.s0 = 1;
    } else if (f.s0 === 1) { if (!foeTell(f, f.num.tell)) { f.s0 = 2; f.t0 = f.num.pull; } if (f.age % 22 === 0) foeSound(f, 'w09.hum'); }
    else if (f.s0 === 2) {
      if (f.age % 22 === 0) foeSound(f, 'w09.hum');
      w9Each(magnetPull, f, dt);
      if (f.t0 <= 0) magnetDrop(f);
    } else {
      if (f.age % 10 === 0) fxCloud(f.x + f.w * 0.5, f.y + 6, f.age % 20 ? 1 : -1, 1, '#ffffff');       // hot, and gasping
      if (f.t0 <= 0) { f.s0 = 0; f.t0 = f.num.wait; }
    }
    moveEntity(f, f.vx * dt, f.vy * dt); f.grounded = false;
  },
  // Alive, the magnet catches every letter that comes at it. Only what comes down
  // on the head gets through, or anything at all once it has let go.
  hit: function (f, how) {
    if (how === 'stomp') { magnetDrop(f); return; }
    if (how !== 'mail' || f.s0 === 3) return;
    var m = null, d = 1e9, i, q, e;
    for (i = 0; i < Toss.n; i++) { q = Toss.a[i]; e = Math.abs(q.x - f.x - f.w * 0.5) + Math.abs(q.y - f.y - f.h * 0.5); if (e < d) { d = e; m = q; } }
    if (m && m.vy > 90 && m.y < f.y + f.h * 0.5) return;
    f.n1 = Math.min(6, f.n1 + 1); foeSound(f, 'w09.clink'); fxSpark(f.x + f.w * 0.5, f.y + f.h * 0.8, 0, 3, '#c8ecf0');
    return 'eat';
  },
  anim: function (f) {
    return foeOuch(f) ? 'magnet.hurt' : foeFiring(f) ? w9Pose(f, 'magnet.pull', foeFiring(f) * 2) : f.s0 === 1 ? w9Pose(f, 'magnet.pull', foeTelling(f) * 2) : f.s0 === 2 ? w9Pose(f, 'magnet.pull', 2 + (f.age >> 3 & 1))
      : f.s0 === 3 ? w9Pose(f, 'magnet.pull', 4) : 'magnet.move';
  },
  under: function (f, cx, cy) {
    if (!f.alive || f.s0 !== 2 && f.s0 !== 1) return;
    // The pull, drawn: arcs that run in towards the magnet from both sides.
    var mx = f.x + f.w * 0.5 - cx, my = f.y + f.h * 0.8 - cy, i, s, j, on = f.s0 === 2;
    for (s = -1; s <= 1; s += 2) for (i = 0; i < (on ? 4 : 2); i++) {
      var q = 1 - ((f.t1 * (on ? 1.7 : 0.7) + i / (on ? 4 : 2)) % 1), r = 30 + q * (on ? 170 : 50);
      bx.globalAlpha = (on ? 0.9 : 0.55) * (1 - q * 0.8);
      for (j = -4; j <= 4; j++) thR(W9.ink, Math.round(mx + s * r * Math.cos(j * 0.13)) - 4, Math.round(my + r * Math.sin(j * 0.13)) - 4, 8, 10);
      for (j = -4; j <= 4; j++) thR(j & 1 ? '#7ec3e6' : '#ffffff', Math.round(mx + s * r * Math.cos(j * 0.13)) - 2, Math.round(my + r * Math.sin(j * 0.13)) - 2, 4, 6);
    }
    if (on) { MagnetAt[0] = cx; MagnetAt[1] = cy; w9Each(magnetString, f, 0); }
    bx.globalAlpha = 1;
  },
  over: function (f, cx, cy) {
    w9Hand(f, W9_NUT, 0, f.h + 6, cx, cy);
    for (var i = 0; i < f.n1 && f.alive; i++) {
      var x = Math.round(f.x + f.w * 0.5 - cx) + (i % 3 - 1) * 13 - 6, y = Math.round(f.y + f.h - cy) - 12 + (i > 2 ? 9 : 0);
      thR(W9.ink, x - 1, y - 1, 14, 10); thR(W9.cloud[3], x, y, 12, 8); thR(W9.cloud[1], x, y + 6, 12, 2); thR(W9.red[2], x + 8, y + 1, 3, 3);
    }
    if (f.alive && f.s0 === 3 && f.stunT <= 0 && (f.age >> 3) % 2) { thR('#ffe8a0', Math.round(f.x + f.w * 0.5 - cx) - 2, Math.round(f.y - cy) - 26, 4, 10); thR('#ffe8a0', Math.round(f.x + f.w * 0.5 - cx) + 8, Math.round(f.y - cy) - 22, 4, 6); thR('#ffe8a0', Math.round(f.x + f.w * 0.5 - cx) - 12, Math.round(f.y - cy) - 22, 4, 6); }
  }
});
function magnetDrop(f) {
  if (f.n1) { fxPaper(f.x + f.w * 0.5, f.y + f.h, 0, 3 + f.n1); f.n1 = 0; }
  f.s0 = 3; f.t0 = f.num.rest; foeSound(f, 'w09.clink'); fxChips(f.x + f.w * 0.5, f.y + f.h, 3, '#9cacbc');
}

// --- Goose Formation ------------------------------------------------------------
// The level places the leader; he brings the other four himself.
//   leader: s0 0 waiting, 1 the honk before the first pass, 2 across, 3 the turn
//           and the honk before the next.  n0 which pass, n1 1 when the V is broken
//   others: s1 their place in the V (1 to 4), s0 9 in panic
var GOOSE_LANE = [0, 2, 4, 2];                       // each pass this many tiles below where the level put them
function gooseRank(f) {
  var r = 1;
  for (var i = 0; i < Foes.n; i++) { var g = Foes.a[i]; if (g !== f && g.alive && g.kind === FOE_GOOSE && g.lead === f.lead && g.s0 !== 9 && g.s1 < f.s1) r++; }
  return r;
}
function gooseSpot(L, rank, out) {                      // the two arms of the V: the lower ones first, a stair up to the leader
  var row = Math.ceil(rank / 2), low = rank & 1;
  out[0] = L.x - L.facing * row * TS * 2.35; out[1] = L.y + (low ? 1 : -1) * row * TS * 1.05;
}
var GOOSE_XY = [0, 0];
function gooseScatter(L) {
  if (L.n1) return;
  L.n1 = 1; foeSound(L, 'w09.panic');
  for (var i = 0; i < Foes.n; i++) {
    var g = Foes.a[i];
    if (!g.alive || g.kind !== FOE_GOOSE || g.lead !== L) continue;
    g.s0 = 9; g.t0 = 1.5; g.facing = g.s1 & 1 ? -1 : 1;
    g.vx = g.facing * (230 + g.s1 * 50); g.vy = -60 - g.s1 * 45;
    fxPaper(g.x + g.w * 0.5, g.y, 0, 5, '#ffffff');
  }
}
function gooseCall(L) {
  L.n1 = 0;
  for (var k = 1; k <= 4; k++) {
    gooseSpot(L, k, GOOSE_XY);
    var g = foeSummon(L, FOE_GOOSE, 0, 0, L.facing, L.v);
    if (!g) return;
    g.lead = L; g.s1 = k; g.hp = g.maxHp = 1; g.x = g.px = GOOSE_XY[0]; g.y = g.py = GOOSE_XY[1]; g.homeX = g.x; g.homeY = g.y;
  }
}
// Two of them, and the geese that go a long way: is one still coming, or has only one of the two got on? They wait for him, four seconds at the most.
function gooseRides(k) { var h = Duo.a[k].P.onHat; return h >= 0 && h < Foes.n && Foes.a[h].kind === FOE_GOOSE; }
function gooseShort(L) {
  if (!Duo.on || !duoIn(0) || !duoIn(1)) return false;
  var a = Duo.a[0].P, b = Duo.a[1].P, was = Duo.cur, near = 0, k;
  if (Math.abs(a.x - b.x) > TS * 16 || Math.abs(a.y - b.y) > TS * 10) return false;
  for (k = 0; k < 2; k++) { duoUse(k); if (w9Near(L, L.num.hold, 9)) near++; }
  duoUse(was);
  if (near === 2 && gooseRides(0) === gooseRides(1)) return false;
  if (!L.waitT) L.waitT = Things.now;
  return Things.now - L.waitT < 4;
}
var FOE_GOOSE = foeKind({
  id: 'goose', name: 'GOOSE FORMATION', w: 1.6, h: 1.1, hp: 3, flies: true, col: '#f7ead0', stomp: 'solid', ride: true, brim: 5,
  num: { tell: 0.95, speed: 300, turn: 1.0, far: 18, near: 15, out: 0, hold: 0 },
  // With the wind behind them: they honk from further off, wait for him at the edge, and going out they are faster than he can run.
  // Coming home they are the old geese.
  vars: { tailwind: { name: 'GOOSE FORMATION', num: { near: 24, out: 470, hold: 8.5 }, pal: { '#f7ead0': '#fcd8a8' } } },
  // The leader and one of the others lay as they come across. Not with him on their backs, and not the ones he has to ride out.
  fire: { see: 13, near: 4.5, high: 9, every: 3.4, tell: 0.6, hold: false, ok: function (f) {
    var L = f.lead || f; return L.s0 === 2 && f.s0 !== 9 && (!f.lead || f.s1 === 2) && !(L.num.out && !(L.n0 & 1)) && P.onHat < 0 && f.age - f.t2 > 24;
  }, go: function (f) { if (P.onHat < 0 && w9Go(f, 0) && w9Lob(f, f.x + f.w * 0.5 - f.facing * 14, f.y + f.h + 4, 1.05, 0.5, W9_EGG)) foeSound(f, 'w09.honk'); } },
  score: function (f) { return f.lead ? 25 : 150; },
  // Riding one, he is one of them: the others do him nothing. Nor do they while they sit there waiting to set off, or fly away
  // from him with the wind behind them.
  touch: function (f) { var L = f.lead || f; return f.s0 === 9 || L.s0 < 2 || L.num.out && L.s0 === 2 && !(L.n0 & 1) || P.onHat >= 0 || f.age - f.t2 < 24 ? 0 : 13; },
  revive: function (f) { f.lead = null; f.v0 = f.homeY; f.v1 = -1; f.t2 = -99; },
  untouchable: function (f) { return f.s0 === 9; },
  step: function (f, dt) {
    var L = f.lead, i;
    f.grounded = false;
    if (Duo.on) { if (gooseRides(0) || gooseRides(1)) f.t2 = f.age; }
    else for (i = 0; i < Foes.n; i++) if (P.onHat === i && Foes.a[i].kind === FOE_GOOSE) f.t2 = f.age;      // he is, or just was, on one of us
    if (L) {
      if (f.s0 === 9) { f.t0 -= dt; f.vy -= 220 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.age % 9 === 0) fxPaper(f.x + f.w * 0.5, f.y + 10, 0, 1, '#ffffff'); if (f.t0 <= 0) { f.alive = false; f.dieT = 0; } return; }
      if (!L.alive || L.kind !== FOE_GOOSE) { f.s0 = 9; f.t0 = 1.5; f.vx = f.facing * 280; f.vy = -90; return; }
      gooseSpot(L, gooseRank(f), GOOSE_XY);
      var kx = Math.min(1, dt * 9), dx = (GOOSE_XY[0] - f.x) * kx, dy = (GOOSE_XY[1] + Math.sin((f.age + f.s1 * 17) * 0.09) * 4 - f.y) * kx;
      f.x += Math.max(-9, Math.min(9, dx)); f.y += Math.max(-6, Math.min(6, dy)); f.vx = (f.x - f.px) / dt; f.vy = 0;
      f.facing = L.facing;
      if (L.s0 === 1 || L.s0 === 3) foeTell(f, L.s0 === 1 ? f.num.tell : f.num.turn);
      return;
    }
    // The leader.
    if (f.v1 >= 0 && f.v1 !== P.deaths && w9Half()) f.v1 = P.deaths;
    if (f.v1 !== P.deaths) {                                       // the first time, or he has died since: form up again
      if (f.v1 >= 0) { f.x = f.px = f.homeX; f.y = f.py = f.homeY; f.facing = f.faceHome; f.s0 = f.n0 = 0; f.v0 = f.homeY; }
      f.v1 = P.deaths; f.t0 = 0;
      for (i = 0; i < Foes.n; i++) if (Foes.a[i].kind === FOE_GOOSE && Foes.a[i].lead === f && Foes.a[i].alive) { Foes.a[i].alive = false; Foes.a[i].dieT = 0; }
      gooseCall(f);
    }
    var bob = Math.sin(f.age * 0.09) * 4, far = f.leash || f.num.far * TS, side = f.n0 & 1;
    f.vy = Math.max(-260, Math.min(260, (f.v0 + bob - f.y) * 5));
    if (f.s0 === 0) {
      f.vx = 0; f.facing = f.faceHome; f.t0 = w9Near(f, f.num.near, 12) ? f.t0 + dt : 0;
      if (f.t0 > 0.35) f.s0 = 1;
    } else if (f.s0 === 1 || f.s0 === 3) {
      f.vx = 0; if (f.age % 18 === 0) foeSound(f, 'w09.honk');
      if (!foeTell(f, f.s0 === 1 ? f.num.tell : f.num.turn)) {
        if (f.num.hold && !side && (!w9Near(f, f.num.hold, 9) || gooseShort(f))) { f.tellT = 0.02; f.tellAge = f.age; }     // ready, and waiting for him
        else { f.s0 = 2; f.waitT = 0; foeSound(f, 'w09.honk'); }
      }
    } else {
      f.facing = side ? -f.faceHome : f.faceHome; f.vx = approach(f.vx, f.facing * (!side && f.num.out || f.num.speed), 900 * dt);
      var goal = side ? f.homeX : f.homeX + f.faceHome * far;
      if ((f.x - goal) * f.facing >= 0) { f.n0++; f.v0 = f.homeY + GOOSE_LANE[f.n0 & 3] * TS; f.s0 = 3; f.facing = -f.facing; }
    }
    f.x += f.vx * dt; f.y += f.vy * dt;
  },
  hit: function (f, how) { if (!f.lead && how !== 'stomp') gooseScatter(f); },
  anim: function (f) {
    if (foeOuch(f) || f.s0 === 9) { if (f.s0 === 9) f.rate = 2; return f.s0 === 9 && f.age % 16 < 8 ? 'goose.move' : 'goose.hurt'; }
    var k = foeTelling(f);
    if (k) return w9Pose(f, 'goose.attack', k < 0.5 ? 0 : 1);
    var L = f.lead || f;
    if (L.s0 === 2) f.rate = foeFiring(f) ? 3 : 1.5;
    return 'goose.move';
  },
  over: function (f, cx, cy) { w9Hand(f, W9_EGG, -14, f.h - 2 + foeFiring(f) * 10, cx, cy); }      // here it comes
});

// --- Rival Courier --------------------------------------------------------------
// He waits at the start, runs to his flag (leash tiles on, 60 if the level does
// not say), takes what lies on the way and throws parcels back over his shoulder.
//   s0  0 waiting, 1 racing, 2 the arm goes back, 3 out of breath, 4 he won
//   t0 clock, t1 how long he has raced, v0 where the flag is, v1 the height he
//   hovers at, n0 1 while his jets burn, f.loot what he has taken
var W9_PARCEL = { dmg: 12, r: 13, g: 640, life: 4, back: true, backDmg: 3, draw: function (s, cx, cy) { w9CrateDraw(s, cx, cy); }, land: function (s) { w9CrateLand(s); } };
function rivalFlag(f) { return f.homeX + f.w * 0.5 + f.faceHome * (f.leash || TS * 60); }
function rivalSpill(f) {
  if (!f.loot || !f.loot.length) return;
  for (var i = 0; i < f.loot.length; i++) itemSpawn(f.x + f.w * 0.5 - 14 + (i - (f.loot.length - 1) / 2) * 34, f.y + f.h * 0.45, f.loot[i].kind, true);
  f.loot.length = 0; foeSound(f, 'w09.spill'); fxPaper(f.x + f.w * 0.5, f.y + f.h * 0.4, 0, 8);
}
// Is there anything to run on at this x, within `reach` px under his feet?
function rivalFooting(x, feet, reach) {
  var tx = Math.floor(x / TS);
  for (var ty = Math.floor((feet + 2) / TS); ty * TS <= feet + reach; ty++) { var v = tileAt(tx, ty); if (isBlocking(v) || v === ONEWAY) return true; }
  return surfaceBelow(x, feet - 6, reach) >= 0;
}
var FOE_RIVAL = foeKind({
  id: 'rival', name: 'RIVAL COURIER', w: 1.2, h: 2.5, hp: 6, touch: 0, score: 400, heavy: true, col: '#c9d2da',
  num: { tell: 0.85, rest: 1.0, speed: 335, every: 2.3, back: 1, burn: 0 },
  vars: {
    double: { name: 'RIVAL COURIER', num: { back: 2 } },                         // a low one and a high one
    burner: { name: 'RIVAL COURIER', num: { burn: 1 }, pal: { '#d2453f': '#5c90cc' } }   // his jets burst the clouds he runs over
  },
  // While he waits for him, or between two parcels, and only off firm ground: the tape he packs them with.
  fire: { see: 13, near: 5, high: 4, every: 3.2, tell: 0.6, hold: false, ok: function (f) {
    return f.s0 < 2 && !f.n0 && (f.x + f.w * 0.5 - P.x - P.w * 0.5) * f.faceHome > 0 && w9Time(f, 270, 0.6) && w9Rolls(f, -f.faceHome);
  }, go: function (f) {
    var d = -f.faceHome, x = f.x + f.w * 0.5 + d * 22, feet = f.y + f.h, s;
    if (f.s0 > 1 || !f.grounded || !w9Go(f, 270)) { f.fireT = 0.5; return; }
    s = fireFlat(x, feet - 14, d, 270, W9_TAPE); if (s) s.life = Math.min(W9_TAPE.life, w9Roll(x, feet, d, TS * 20) / 270);
    foeSound(f, 'w09.rope'); f.t0 = Math.max(f.t0, 0.9);
  } },
  revive: function (f) {
    // What he had taken goes back to where it lay, or a second try would find nothing.
    if (f.loot && f.loot.length && (f.lootAt === P.deaths - 1 || Duo.on && f.lootAt === P.deaths - 2)) for (var i = 0; i < f.loot.length; i++) itemSpawn(f.loot[i].x, f.loot[i].y, f.loot[i].kind, false);
    f.loot = []; f.v0 = rivalFlag(f); f.lootAt = P.deaths;
  },
  step: function (f, dt) {
    if (f.lootAt !== P.deaths && w9Half()) f.lootAt = P.deaths;
    if (f.s0) w9First(f.faceHome);
    if (f.lootAt !== P.deaths) { foeRevive(f); f.awake = true; return; }          // the player fell: back to the start
    var face = f.faceHome, c = f.x + f.w * 0.5, feet = f.y + f.h, px = P.x + P.w * 0.5, ahead = (c - px) * face, i, it, q;
    if (f.t0 > 0) f.t0 -= dt;
    if (f.s0 === 0) {
      f.vx = 0; f.facing = px > c ? 1 : -1;
      foeGravity(f, dt, 2600);
      if (Math.abs(px - c) < TS * 9 && Math.abs(P.y - f.y) < TS * 8) { f.s0 = 1; f.t0 = f.num.every; f.vy = -300; f.facing = face; foeSound(f, 'w09.jet'); fxCloud(c, feet, -face, 5, '#ffffff'); }
      return;
    }
    if (f.s0 === 4) {                                                             // he has won: a salute, and up and away with it all
      f.t1 += dt; f.vx *= 0.9; f.vy = f.t1 < 0.9 ? f.vy + 1500 * dt : -520;
      if (f.t1 < 0.9) f.grounded = surfaceMove(f, dt); else { f.x += face * 150 * dt; f.y += f.vy * dt; if (f.age % 4 === 0) { fxCloud(c, feet, 0, 1, '#ffffff'); foeSound(f, 'w09.jet'); } }
      f.facing = f.t1 < 0.9 ? -face : face;
      if (f.t1 > 3) { f.alive = false; f.dieT = 0; }
      return;
    }
    f.t1 += dt;
    if ((px - f.v0) * face >= 0) { feelHit(0.3, c, f.y); rivalSpill(f); foeBeaten(f, -face); return; }      // beaten to it
    if ((c - f.v0) * face >= 0) { f.s0 = 4; f.t1 = 0; f.vy = -260; foeSound(f, 'w09.grab'); if (typeof W9_RACE !== 'undefined') W9_RACE.won = 1; return; }
    // Never out of sight, never quite out of reach: once he is passed he stays at the player's heels, and loses in the picture.
    var v = ahead < -TS * 4 ? 470 : ahead < 0 ? 385 : ahead < TS * 3 ? 400 : ahead > TS * 11 ? 40 : ahead > TS * 8.5 ? 230 : f.num.speed;
    if (f.s0 === 2) v = Math.min(v, 250);
    if (f.s0 === 3) v *= 0.45;
    if (f.n0 && f.hitX === 0) v = Math.min(v, 270);                               // his jets are slower than his legs, and slower than a goose
    if (f.hurtT > 0) v *= 0.4;
    f.vx = approach(f.vx, face * v, (f.grounded ? 1900 : 1300) * dt);
    f.facing = f.s0 === 2 || foeFiring(f) ? -face : face;
    if (f.s0 === 1 && f.t0 <= 0 && !foeFiring(f) && ahead > TS * 2 && ahead < TS * 12 && Math.abs(P.y - f.y) < TS * 7) f.s0 = 2;
    if (f.s0 === 2 && !foeTell(f, f.num.tell)) {
      var d = Math.max(TS * 3, Math.min(TS * 11, ahead)), fly = 0.75;
      for (i = 0; i < f.num.back; i++) {
        q = shotFire(c - face * 18, f.y + f.h * 0.25, -face * (d / fly - 120 * i) + f.vx * 0.15, -(230 + i * 170), 0, W9_PARCEL);
      }
      foeSound(f, 'w09.rope'); f.s0 = 3; f.t0 = f.num.rest;
    }
    if (f.s0 === 3 && f.t0 <= 0) { f.s0 = 1; f.t0 = f.num.every - f.num.rest; }
    // THE WAY: over what he can run on; over nothing at all, on his jets; up a wall, on his jets.
    var wall = f.hitX !== 0 || blockedBox(f.x + face * 14, f.y, f.w, f.h - 4), floor = rivalFooting(c, feet, TS * 7), next = rivalFooting(c + face * 46, feet, TS * 7);
    var was = f.n0;
    if (wall) { f.n0 = 1; f.v1 = f.y - TS; f.vy = -330; }
    else if (!floor || !next) { if (!f.n0 && f.grounded) f.v1 = f.y - TS * 1.2; f.n0 = 1; f.vy = approach(f.vy, Math.max(-300, Math.min(200, (f.v1 - f.y) * 4)), 2600 * dt); }
    else f.n0 = 0;
    if (f.n0 && !was) foeSound(f, 'w09.jet');
    foeGravity(f, dt, f.n0 ? 0 : 2200);
    if (f.n0 && f.age % 5 === 0) fxDust(c - face * 14, feet - 24, 0, 2, '#ffcf3f');
    if (f.num.burn && f.ride && f.ride.kind === TH_CLOUD) { q = f.ride; f.t2 += dt; if (f.t2 > 0.12) { f.t2 = 0; cloudBurst(q); } }
    for (i = 0; i < Items.n; i++) {                                                // first come, first served; the lost letters he leaves alone
      it = Items.a[i];
      if (it.kind === IT_LETTER || !it.settled || f.loot.length >= 6) continue;
      if (it.x < f.x + f.w + 14 && it.x + it.w > f.x - 14 && it.y < f.y + f.h + 8 && it.y + it.h > f.y - 24) {
        f.loot.push({ kind: it.kind, x: it.x, y: it.homeY }); itemKill(i); i--; foeSound(f, 'w09.grab'); fxStar(it.x + 14, it.y + 14, 4);
      }
    }
  },
  hit: function (f, how) { if (how !== 'stomp' && f.s0 === 0) return 'block'; if (f.s0 === 2) { f.s0 = 3; f.t0 = f.num.rest; } },
  dead: function (f) { rivalSpill(f); if (typeof W9_RACE !== 'undefined') W9_RACE.won = 2; },
  anim: function (f) {
    if (foeOuch(f)) return 'rival.hurt';
    if (f.s0 === 2) return w9Pose(f, 'rival.throw', foeTelling(f) * 2);
    if (foeFiring(f)) return w9Pose(f, 'rival.throw', foeFiring(f) * 2);
    if (f.s0 === 3) return f.t0 > f.num.rest * 0.55 ? w9Pose(f, 'rival.throw', f.t0 > f.num.rest * 0.8 ? 2 : 3) : (f.rate = 0.6, 'rival.move');
    if (f.s0 === 0) return w9Pose(f, 'rival.throw', 3);
    if (f.s0 === 4) return f.t1 < 0.9 ? w9Pose(f, 'rival.throw', 1) : 'rival.move';
    f.rate = f.n0 ? 0.4 : 1.5;
    return 'rival.move';
  },
  under: function (f, cx, cy) {
    // His flag, at the end of the stretch.
    var x = Math.round(rivalFlag(f) - cx), i, r, c;
    if (x > -80 && x < view.w + 80) {
      if (f.flagY === undefined || f.flagAt !== f.homeX) { f.flagAt = f.homeX; f.flagY = f.homeY + f.h; for (i = -12; i < 14; i++) { var ty = Math.floor(f.homeY / TS) + i, v = tileAt(Math.floor(rivalFlag(f) / TS), ty); if ((isBlocking(v) || v === ONEWAY) && tileAt(Math.floor(rivalFlag(f) / TS), ty - 1) === EMPTY) { f.flagY = ty * TS; if (i >= 0) break; } } }
      var y = Math.round(f.flagY - cy);
      thR(W9.ink, x - 4, y - 148, 8, 148); thR(W9.silver[2], x - 2, y - 146, 4, 146); thR(W9.silver[3], x - 2, y - 146, 2, 146); thR(W9.ink, x - 6, y - 156, 12, 12); thR(W9.brass[2], x - 4, y - 154, 8, 8);
      for (i = 0; i < 8; i++) { var wy = Math.round(Math.sin(f.age * 0.12 + i * 0.7) * i * 0.35) * 2; thR(W9.ink, x + 4 + i * 8, y - 144 + wy, 8, 40); for (r = 0; r < 4; r++) { c = (i + r) & 1 ? '#fffaf0' : W9.red[2]; thR(c, x + 4 + i * 8, y - 142 + r * 9 + wy, 8, 9); } }
    }
    if (f.alive && f.n0 && f.s0 !== 4 || f.alive && f.s0 === 4 && f.t1 > 0.9) {    // two flames under the pack
      var bk = Math.round(f.x + f.w * 0.5 - cx - f.facing * 20), by = Math.round(f.y + f.h * 0.62 - cy), l = 14 + (f.age % 6) * 3;
      thR('#f8b440', bk - 8, by, 7, l); thR('#f8b440', bk + 2, by, 7, l - 4); thR('#ffe8a0', bk - 6, by, 3, l - 6); thR('#ffe8a0', bk + 4, by, 3, l - 9);
    }
  },
  over: function (f, cx, cy) {                                                      // what he has of yours, in a net on his back
    var n = f.loot ? f.loot.length : 0;
    w9Hand(f, W9_TAPE, 24, f.h * 0.55, cx, cy);
    for (var i = 0; i < n && f.alive; i++) { var x = Math.round(f.x + f.w * 0.5 - cx - f.facing * (22 + (i & 1) * 9)) - 6, y = Math.round(f.y - cy) + 22 - (i >> 1) * 11; thR(W9.ink, x - 1, y - 1, 14, 12); thR(W9.coral[2], x, y, 12, 10); thR(W9.red[2], x + 5, y, 2, 10); }
  }
});

// --- Old friends up here --------------------------------------------------------
// A variant for a kind that another file made: the same as writing it in its `vars`.
function w9Variant(kind, v, over) {
  var d = FOE_DEFS[kind], o = foeMerge(d, over);
  o.num = foeMerge(d.num, over.num || {}); o.v = v; d.variants[v] = o;
  if (typeof LevelKinds !== 'undefined') LevelKinds = null;
}
// The storm drone: tougher, and where its dive ends two sparks run off along the ground. Step over them.
var W9_SPARK = { dmg: 10, r: 9, life: 0.9, g: 0, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), k = Math.floor(s.age * 24) & 1;
  thR('#3c5498', x - 10, y - 4, 20, 8); thR('#7ec3e6', x - 8, y - 8 + k * 4, 6, 12); thR('#c8ecf0', x - 2, y - 6 - k * 4, 5, 14); thR('#ffffff', x + 3, y - 8 + k * 5, 4, 10);
} };
w9Variant(FOE_DRONE, 'storm', { name: 'STORM DRONE', hp: 4, pal: { '#6a7686': '#4a5a9c', '#8d9bab': '#5c90cc' },
  fire: { see: 15, near: 4.5, high: 9, every: 3, tell: 0.6, sight: true, ok: function (f) { return f.s0 === 0 && P.y > f.y && w9Time(f, 290, 0.6); }, go: function (f) {
    if (w9Go(f, 290) && fireAim(f.x + f.w * 0.5, f.y + f.h + 8, 290, W9_BOLT)) foeSound(f, 'w09.clink');
  } },
  anim: function (f) { return foeFiring(f) && !foeOuch(f) ? 'drone.lock' : FOE_DEFS[FOE_DRONE].anim(f); },
  over: function (f, cx, cy) { w9Hand(f, W9_BOLT, 0, f.h + 8, cx, cy); },
  step: function (f, dt) {
  var was = f.s0;
  stepDrone(f, dt);
  if (was === 1 && f.s0 === 2 && f.y + f.h > f.homeY + f.h + TS) {
    for (var d = -1; d <= 1; d += 2) shotFire(f.x + f.w * 0.5 + d * 20, f.y + f.h - 8, d * 260, 0, 0, W9_SPARK);
    foeSound(f, 'w09.clink'); fxSpark(f.x + f.w * 0.5, f.y + f.h, 0, 8, '#c8ecf0');
  }
} });
if (typeof FOE_KITE !== 'undefined') w9Variant(FOE_KITE, 'racer', { name: 'RACING KITE', hp: 3, pal: { '#d2453f': '#f2a477' } });
