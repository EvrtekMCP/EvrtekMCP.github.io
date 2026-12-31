'use strict';
// ---------------------------------------------------------------------------
// World 4, Sorting Works. What moves in this world.
//
// For the level: press, hook, chute, lever (a switch that shows which way its
// belts run), ridebox (a big parcel that rides the belts), hatch (drops parcels),
// and four that the enemies make and a level may also place: ink, strip (sticky
// tape), parcel, label. Belts, switches and links are in js/things.js.
// ---------------------------------------------------------------------------

var W4_LINE = '#16141c';
var W4_IRON = ['#262c38', '#3a4350', '#5f6f7d', '#98a8b4'];
var W4_OR = ['#6c2c18', '#a84c1c', '#e07b2c', '#fcb868'];
var W4_PAP = ['#6c4c30', '#a07848', '#cda36a', '#f0d0a0'];
var W4_WARN = ['#8c6c18', '#c8a030', '#f0d45c'];

if (typeof sfxAdd === 'function') {
  sfxAdd('w04.press', [0.15, 0.40, 0], function (t, B) { tone('sine', 110, 34, 0.30, 0.55, t, B); hiss('lowpass', 1400, 160, 1, 0.26, 0.40, t, B); tone('square', 190, 90, 0.05, 0.12, t, B); });
  sfxAdd('w04.warn', [0.30, 0.34, 1], function (t, B) { tone('square', 620, 620, 0.09, 0.10, t, B); tone('square', 620, 620, 0.09, 0.10, t + 0.2, B); });
  sfxAdd('w04.hook', [0.10, 0.22, 0], function (t, B) { tone('triangle', 1250, 900, 0.12, 0.22, t, B); tone('square', 320, 210, 0.06, 0.12, t + 0.03, B); });
  sfxAdd('w04.ink', [0.25, 0.18, 0], function (t, B) { hiss('bandpass', 700, 260, 3, 0.14, 0.24, t, B); tone('sine', 240, 110, 0.12, 0.16, t, B); });
  sfxAdd('w04.tape', [0.20, 0.42, 1], function (t, B) { hiss('bandpass', 1800, 4200, 5, 0.38, 0.32, t, B); tone('sawtooth', 160, 420, 0.30, 0.06, t, B); });
  sfxAdd('w04.stuck', [0.30, 0.22, 0], function (t, B) { hiss('bandpass', 2600, 700, 4, 0.16, 0.30, t, B); tone('sine', 420, 180, 0.12, 0.18, t, B); });
  sfxAdd('w04.box', [0.10, 0.18, 0], function (t, B) { hiss('lowpass', 900, 200, 1, 0.12, 0.34, t, B); tone('sine', 150, 70, 0.12, 0.26, t, B); });
  sfxAdd('w04.label', [0.20, 0.30, 0], function (t, B) { hiss('highpass', 1800, 900, 1, 0.07, 0.40, t, B); tone('triangle', 520, 1040, 0.18, 0.20, t + 0.06, B); });
}

// A made thing in this world's colours: line, body, lit top, dark foot.
function w4Box(x, y, w, h, c, lo, hi) {
  thR(W4_LINE, x, y, w, h);
  thR(c, x + 2, y + 2, w - 4, h - 4);
  thR(hi, x + 2, y + 2, w - 4, 2);
  thR(lo, x + 2, y + h - 4, w - 4, 2);
}

// The slanted yellow and black that means "this part bites".
function w4Stripes(x, y, w, h, c) {
  thR(W4_LINE, x, y, w, h);
  bx.fillStyle = c || W4_WARN[2];
  for (var r = 0; r < h; r += 2) {
    var k = (r >> 1) % 8;
    for (var i = -k * 2; i < w; i += 16) {
      var a = Math.max(0, i), b = Math.min(w, i + 8);
      if (b > a) bx.fillRect(x + a, y + r, b - a, 2);
    }
  }
}

// A run of rail with bolts, straight between two points (px on the screen).
function w4Rail(x0, y0, x1, y1) {
  if (Math.round(y0) === Math.round(y1) && sprStretch(bx, 'w04.hookrail', 0, Math.min(x0, x1) - 4, y0 - 9, Math.abs(x1 - x0) + 8, 24, 24)) return;
  var n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 4)), i, x, y;
  if (Math.round(y0) === Math.round(y1)) {                     // level: four bars and its dots, and only what is on the screen
    y = Math.round(y0); var xa = Math.max(-12, Math.round(Math.min(x0, x1))), xb = Math.min(view.w + 12, Math.round(Math.max(x0, x1)));
    if (xb <= xa) return;
    thR(W4_LINE, xa - 4, y - 5, xb - xa + 8, 10); thR(W4_IRON[2], xa - 2, y - 3, xb - xa + 4, 4); thR(W4_IRON[3], xa - 2, y - 3, xb - xa + 4, 1); thR(W4_IRON[0], xa - 2, y + 1, xb - xa + 4, 2);
    for (i = 4; i <= n; i += 8) { x = Math.round(x0 + (x1 - x0) * i / n); if (x > -4 && x < view.w + 4) thR(W4_OR[2], x - 1, y - 2, 3, 3); }
    return;
  }
  for (i = 0; i <= n; i++) { x = Math.round(x0 + (x1 - x0) * i / n); y = Math.round(y0 + (y1 - y0) * i / n); thR(W4_LINE, x - 4, y - 5, 8, 10); }
  for (i = 0; i <= n; i++) {
    x = Math.round(x0 + (x1 - x0) * i / n); y = Math.round(y0 + (y1 - y0) * i / n);
    thR(W4_IRON[2], x - 2, y - 3, 4, 4); thR(W4_IRON[3], x - 2, y - 3, 4, 1); thR(W4_IRON[0], x - 2, y + 1, 4, 2);
    if (i % 8 === 4) thR(W4_OR[2], x - 1, y - 2, 3, 3);
  }
}

// A brown paper parcel tied with string. kind: 0 plain, 1 the striped sort. Its first row is its light top edge: that is what he stands on.
var W4_KRAFT = [['#4e3422', '#74512f', '#94703f', '#b78d58', '#d6b27c', '#f0d8a8'], ['#4a3a30', '#6e5846', '#8c7258', '#ac9070', '#ccb490', '#ecdcbc'], ['#54301e', '#7c482a', '#a06238', '#c08050', '#dca674', '#f4d0a4']];
function w4Parcel(x, y, w, h, kind, seed) {
  if (w < 16 || h < 14) { w4Box(x, y, w, h, W4_PAP[2], W4_PAP[1], W4_PAP[3]); return; }
  seed = kind ? 0 : (seed | 0) % 3;
  thStamp('parcel|' + w + '|' + h + '|' + (kind ? 1 : 0) + seed, x, y, w, h, 0, 0, function () { parcelPaint(w, h, kind, seed); });
}
function parcelPaint(w, h, kind, seed) {
  var T = W4_KRAFT[seed], i, j, sx = Math.round(w * (0.34 + seed * 0.12)), sy = Math.round(h * 0.46);
  thR(W4_LINE, 0, 0, w, h); thR(T[2], 1, 1, w - 2, h - 2);
  for (j = 5; j < h - 2; j++) for (i = 2; i < w - 2; i++) {                 // light from the upper left, in a chequer
    var v = i / w + j / h;
    if (v < 0.62 || (v < 0.86 && ((i + j) & 1))) thR(T[3], i, j, 1, 1); else if (v > 1.5 || (v > 1.26 && ((i + j) & 1))) thR(T[1], i, j, 1, 1);
  }
  thR(T[4], 1, 1, w - 2, 3); thR(T[1], 1, 4, w - 2, 1); thR(T[4], 1, 5, 1, h - 7); thR(T[1], w - 2, 5, 1, h - 7); thR(T[0], 2, h - 2, w - 3, 1); thR(T[1], 1, h - 3, w - 2, 1);
  if (kind) {                                                              // the one nobody can stomach
    var y0 = 7, y1 = h - 6;
    thR(W4_LINE, 1, y0 - 1, w - 2, y1 - y0 + 2);
    for (j = y0; j < y1; j++) for (i = 1; i < w - 1; i++) { var u = (i + j) % 14; thR(u < 7 ? (j < y0 + 2 ? '#fff4b0' : j > y1 - 4 ? '#c89428' : u < 1 ? '#fce488' : '#f0cc44') : (j < y0 + 2 ? '#3a4350' : '#1c1e28'), i, j, 1, 1); }
    thR('#ffffff', 1, 0, w - 2, 1); thR('#fff4d0', 1, 1, w - 2, 2);
    return;
  }
  for (i = 0; i < Math.min(9, h >> 2); i++) { thR(T[1], w - 2 - i, h - 11 + i, 1, 1); thR(T[4], w - 3 - i, h - 11 + i, 1, 1); }       // the folded corner
  thR(T[1], 4, 9, 5, 1); thR(T[4], 5, 10, 5, 1); if (h > 24) { thR(T[1], 5, h - 8, 7, 1); thR(T[4], 6, h - 7, 6, 1); }
  thR('#dcbc88', sx, 0, 3, h - 2); thR('#f4e4bc', sx, 0, 1, h - 2); thR(T[0], sx + 3, 1, 1, h - 3); for (j = 3; j < h - 3; j += 4) thR('#7c5430', sx + 1, j, 2, 1);
  thR('#dcbc88', 1, sy, w - 2, 2); thR('#f4e4bc', 1, sy, w - 6, 1); thR(T[0], 1, sy + 2, w - 2, 1);
  thR('#7c5430', sx - 5, sy - 4, 4, 4); thR('#dcbc88', sx - 6, sy - 5, 4, 3); thR('#f4e4bc', sx - 6, sy - 5, 3, 1); thR('#7c5430', sx + 5, sy - 4, 4, 4); thR('#dcbc88', sx + 5, sy - 5, 4, 3); thR('#f4e4bc', sx + 5, sy - 5, 3, 1);
  thR('#7c5430', sx - 1, sy - 2, 5, 5); thR('#f4e4bc', sx, sy - 2, 3, 3);
  if (w > 38 && h > 24 && seed < 2) { i = sx > w / 2 ? 5 : w - 17; thR(T[0], i + 1, h - 13, 12, 8); thR('#c8b89e', i, h - 14, 12, 8); thR('#dfd0b4', i, h - 14, 12, 1); thR('#7c6c62', i + 2, h - 11, 5, 1); thR('#7c6c62', i + 2, h - 9, 6, 1); thR('#a03030', i + 8, h - 13, 3, 3); }
  thR(T[5], 1, 0, w - 2, 1);
}

// The belt whose rubber is at this point, or null. For what lies on a belt.
function w4BeltAt(x, y) {
  for (var i = 0; i < Surf.n; i++) {
    var t = Surf.a[i], s = t.sf;
    if (t.kind === TH_BELT && x >= s.x0 && x <= s.x1 && Math.abs(s.y0 - y) < 3) return t;
  }
  return null;
}
// What lies flat on the floor goes where the floor goes.
function w4Drift(t, dt) {
  var b = w4BeltAt(t.x + t.w * 0.5, t.y + t.h);
  if (b) t.x += b.v1 * dt;
}
// A clock that starts when he comes: `wake` tiles before the thing, or 0 for one that has always been running. So a press
// or a parcel meets a runner the same way every time, whatever he did before. A new try from the flag winds it up again.
function w4Awake(t) {
  if (!t.num.wake || t.s2) return true;
  if (Math.abs(P.x + P.w * 0.5 - t.homeX - t.w * 0.5) < t.num.wake * TS + t.w * 0.5 && Math.abs(P.y + P.h * 0.5 - t.homeY - t.h * 0.5) < TS * 16 && P.hp > 0) t.s2 = true;
  return t.s2;
}
// WITH TWO CARRIERS (js/duo.js): fn once for each of them who is there, as P; afterwards P is again who he was. Alone it is one call.
function w4Each(fn, a, b, c) {
  if (!Duo.on) { fn(a, b, c); return; }
  var was = Duo.cur, k;
  for (k = 0; k < 2; k++) if (duoIn(k)) { duoUse(k); fn(a, b, c); }
  duoUse(was);
}
// Something of an enemy's has come down on somebody: is one of them in this box, whom `can` allows? He is P from here on, whoever it was
// meant for (the caller puts P back when he is through with him).
function w4One(box, can) {
  if (!Duo.on) return can() && aabbOverlap(P, box);
  var was = Duo.cur, i, k;
  for (i = 0; i < 2; i++) {
    k = i ? 1 - was : was;
    if (!duoIn(k)) continue;
    duoUse(k); if (can() && aabbOverlap(P, box)) return true;
  }
  duoUse(was);
  return false;
}
// A ride that waits for him: is everybody on it who is coming? One on the other one's shoulders counts; else duoAll (js/duo.js) says how
// long it waits, and whoever is on it next has the same four seconds.
function w4Full(t, dt) {
  if (!Duo.on) return true;
  if (!t.rider) { t.duoT = 0; return false; }
  var a = Duo.a[0].P, b = Duo.a[1].P;
  return (duoIn(0) && duoIn(1) && (a.ride === t ? b.mateT : a.mateT) > 0) || duoAll(t, dt);
}
// What a thing remembers of a man (its glue holds him, his letter was the first for a while) it remembers of each of the two.
function w4Man(t) { if (!t.two) t.two = [t.def.man(), t.def.man()]; return t.two[Duo.cur]; }
function w4On(x) { return typeof Cam === 'undefined' || (x > Cam.x - TS * 2 && x < Cam.x + view.w + TS * 2); }

// --- press -------------------------------------------------------------------
// Worked out from the time alone, like the platform, so a row of them keeps its
// rhythm for ever. s0: 1 waiting lit, 2 coming down, 3 down, 4 going up.
var PRESS_TELL = 0.8;
var TH_PRESS = thingKind({
  id: 'press', name: 'Parcel press', w: 4, h: 4, stretch: 'x',
  tip: 'A heavy block on a piston. It lights up for 0.8 s, slams down, rests, and goes up slowly. He can ride on its flat top; under it, it hurts, him and enemies alike. Put it with its foot as many tiles above the floor as it drops.',
  props: {
    drop: { def: 5, min: 1, max: 14, step: 1, name: 'Comes down (tiles)' },
    every: { def: 3.2, min: 2.2, max: 12, step: 0.1, name: 'Once every (s)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' },
    hurt: { def: 25, min: 0, max: 100, step: 5, name: 'Hurts (health)' },
    wake: { def: 0, min: 0, max: 60, step: 1, name: 'Starts when he is this near (tiles, 0 runs always, 0.1 waits until he stands on it)' },
    stay: { def: 0.55, min: 0.2, max: 4, step: 0.05, name: 'Stays down (s)' }
  },
  respawn: function (t) { if (t.num.wake) t.def.reset(t); },
  reset: function (t) {
    t.s2 = false;
    t.t0 = t.num.phase * t.num.every + pressRise(t); t.on = !t.link;       // the level starts with it up
    var r = t.ty - 1;
    while (r > 0 && r > t.ty - 16 && !isBlocking(tileAt(t.tx + (t.w / TS >> 1), r))) r--;
    t.v2 = (r + 1) * TS;                                   // the piston's upper end
    pressPut(t);
  },
  signal: function (t, on) { t.on = on; },
  step: function (t, dt) {
    if (Duo.on && !t.s2 && t.num.wake > 0 && t.num.wake < 1 && !w4Full(t, dt)) return;      // a lift that stands and waits for him waits for both of them
    if ((!t.on && t.s0 !== 2) || !w4Awake(t)) return;
    var was = t.s0;
    t.t0 += dt; pressPut(t);
    if (t.s0 !== was) {
      if (t.s0 === 1) thingSfx(t, 'w04.warn');
      if (t.s0 === 3) pressHit(t);
    }
    if (t.s0 === 2) pressCrush(t);
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; s.vx = 0; return true; },
  // Its sides and its foot: it is a block of iron, whatever it is doing.
  zone: function (t, dt) {
    if (P.ride === t || (P.y + P.h <= t.y + 18 && P.vy >= 0)) return;
    var l = P.x + P.w - t.x, r = t.x + t.w - P.x, b = t.y + t.h - P.y, dir = l < r ? -1 : 1;
    if (Duo.on && !pressRoom(t, dir) && pressRoom(t, -dir)) dir = -dir;      // the lift stands against a wall: whoever waits under it comes out on the open side
    if (t.s0 === 2 && t.num.hurt > 0 && P.y + P.h > t.y + t.h * 0.5) playerHurt(t.num.hurt, dir);
    if (t.s0 !== 2 && b < 16 && P.vy <= 0) { moveY(P, b); P.vy = 0; return; }
    if (P.vx * dir < 0) P.vx = 0;
    var vx = P.vx;
    moveX(P, dir * Math.min(dir < 0 ? l : r, 10)); P.vx = vx;
  },
  drawBack: function (t, cx, cy) {
    var x = Math.round(t.homeX - cx), y = Math.round(t.homeY + t.h + t.num.drop * TS - cy);
    if (x + t.w < 0 || x > view.w) return;
    for (var i = 0; i < Things.n; i++) { var k = Things.a[i]; if (k.kind === TH_CRUMBLE && k.s0 === 2 && k.y === t.homeY + t.h + t.num.drop * TS && k.x < t.x + t.w && k.x + k.w > t.x) return; }      // the ledge it lies on has fallen
    if (!sprStretch(bx, 'w04.sill', 0, x + 4, y - 6, t.w - 8, 12, 12)) w4Stripes(x + 4, y - 4, t.w - 8, 4, W4_WARN[1]);       // where it lands
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, h = t.h, i, mid = x + (w >> 1);
    var lit = t.s0 === 1 || t.s0 === 2, top = Math.round(t.v2 - cy);
    if (t.s0 === 1) x += (Math.floor(t.t0 * 30) & 1) * 2;                  // it strains against its catch
    // the rod, from the roof to the deck (what is above the picture is not laid)
    if (sprHas('w04.pressrod')) for (i = 0; i < 2; i++) { var up = Math.max(top, -40); if (y - up > 2) sprStack(bx, 'w04.pressrod', 0, i ? x + w - 42 : x + 10, up, y - up, 16, 16); }
    else
    for (i = 0; i < 2; i++) {
      var rx = i ? x + w - 34 : x + 18, n = y + 12 - top;
      if (n <= 0) continue;
      thR(W4_LINE, rx, top, 16, n); thR(W4_IRON[3], rx + 2, top, 12, n); thR('#d0e4e0', rx + 4, top, 2, n); thR(W4_IRON[2], rx + 10, top, 4, n);
      thR(W4_LINE, rx - 4, top, 24, 14); thR(W4_IRON[1], rx - 2, top + 2, 20, 10); thR(W4_IRON[2], rx - 2, top + 2, 20, 2);
    }
    if (w === 128 && h === 128 && sprHas('w04.press')) { sprDraw(bx, 'w04.press', lit ? 1 : 0, mid, y + h, false); return; }
    // the head: an iron deck, an orange body, a striped lip
    thR(W4_LINE, x, y, w, 14); thR(W4_IRON[2], x + 2, y + 2, w - 4, 10); thR(W4_IRON[3], x + 2, y + 2, w - 4, 2); thR(W4_IRON[1], x + 2, y + 10, w - 4, 2);
    thR(W4_LINE, x + 6, y + 12, w - 12, h - 36);
    thR(W4_OR[2], x + 8, y + 14, w - 16, h - 40); thR(W4_OR[3], x + 8, y + 14, w - 16, 4); thR(W4_OR[3], x + 8, y + 14, 4, h - 40);
    thR(W4_OR[1], x + w - 16, y + 18, 8, h - 44); thR(W4_OR[1], x + 8, y + h - 34, w - 16, 8);
    for (i = 0; i < 2; i++) { var bxx = i ? x + w - 28 : x + 18; thR(W4_LINE, bxx, y + 24, 8, 8); thR(W4_OR[3], bxx + 2, y + 26, 4, 4); thR(W4_LINE, bxx, y + h - 52, 8, 8); thR(W4_OR[3], bxx + 2, y + h - 50, 4, 4); }
    // the lamp in its chest: that is the warning
    thR(W4_LINE, mid - 18, y + 34, 36, 30); thR(W4_IRON[0], mid - 16, y + 36, 32, 26);
    thR(lit ? '#e05c48' : '#701c20', mid - 12, y + 40, 24, 18);
    if (lit) { thR('#ffe9c0', mid - 8, y + 44, 16, 10); bx.globalAlpha = 0.25; thR('#ff8a5c', mid - 30, y + 28, 60, 42); bx.globalAlpha = 1; }
    else thR('#b03030', mid - 12, y + 40, 24, 4);
    thR(W4_LINE, x, y + h - 26, w, 26); thR(W4_IRON[1], x + 2, y + h - 24, w - 4, 22); thR(W4_IRON[3], x + 2, y + h - 24, w - 4, 2);
    w4Stripes(x + 2, y + h - 16, w - 4, 12, lit ? '#fff0a0' : W4_WARN[2]);
  }
});

// Is there room for him beside it on that side?
function pressRoom(t, dir) { return !blockedBox(dir < 0 ? t.x - P.w - 1 : t.x + t.w + 1, P.y, P.w, P.h - 2); }
function pressRise(t) { return Math.min(t.num.every - 1.7, 0.35 + t.num.drop * TS / 110); }
function pressPut(t) {
  var T = t.num.every, d = t.num.drop * TS, c = t.t0 % T;
  var fall = Math.min(0.34, 0.08 + t.num.drop * 0.03), up = T - fall - t.num.stay - PRESS_TELL, k;
  var rise = Math.min(up, pressRise(t));
  if (c < up) { t.s0 = c < rise ? 4 : 0; k = c < rise ? 1 - c / rise : 0; }
  else if (c < up + PRESS_TELL) { t.s0 = 1; k = 0; }
  else if (c < T - t.num.stay) { t.s0 = 2; k = (c - up - PRESS_TELL) / fall; k *= k; }
  else { t.s0 = 3; k = 1; }
  t.y = t.homeY + d * k;
}
function pressHit(t) {
  var y = t.y + t.h;
  thingSfx(t, 'w04.press');
  if (!w4On(t.x + t.w * 0.5)) return;
  feelShake(Math.abs(P.x - t.x) < TS * 12 ? 0.4 : 0.15);
  fxDust(t.x, y, -1, 5, '#e8d0b0'); fxDust(t.x + t.w, y, 1, 5, '#e8d0b0');
  puff(t.x, y - 4, -160, -40, 3, W4_PAP[3]); puff(t.x + t.w, y - 4, 160, -40, 3, W4_PAP[3]);
}
// Enemies are flattened by it too, once each time it comes down.
function pressCrush(t) {
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (!f.alive || f.def.boss || f.hurtT > 0 || f.x + f.w <= t.x + 6 || f.x >= t.x + t.w - 6) continue;
    if (f.y > t.y + t.h || f.y + f.h < t.y + t.h * 0.5) continue;
    f.squashT = 0.22;
    foeHurt(f, 4, f.x + f.w * 0.5 < t.x + t.w * 0.5 ? -1 : 1, 'blast');
  }
}

// --- hook --------------------------------------------------------------------
// A steel hook with a foot strap on a rail. It catches him in mid-air, waits for
// nobody else, carries him along and lets go when he jumps, with all its speed.
// With two there is room for both, side by side: at its start it waits a little for the other one, if he is near.
//   s0 0 empty, 1 carrying, 2 going home.  v0 px along the rail.  n0 its speed.
var W4_CHAIN = { hung: ['#98a8b4', '#262c38'] };
var TH_HOOK = thingKind({
  id: 'hook', name: 'Riding hook', w: 2, h: 3, stretch: '',
  tip: 'A hook on a rail. Jump into it and it catches him, carries him along the rail, and a jump off it keeps its speed (down and jump lets go). It waits at its start for him, or runs to and fro if you say so. He stands at the foot of its box.',
  props: {
    dx: { def: 10, min: -60, max: 60, step: 1, name: 'Goes across (tiles)' },
    dy: { def: 0, min: -30, max: 30, step: 1, name: 'Goes down (tiles)' },
    speed: { def: 300, min: 60, max: 520, step: 10, name: 'Speed (px/s)' },
    auto: { def: 0, min: 0, max: 1, step: 1, name: 'Runs by itself (0 or 1)' }
  },
  reset: function (t) { t.v2 = Math.sqrt(t.num.dx * t.num.dx + t.num.dy * t.num.dy) * TS; t.on = !t.link; },
  respawn: function (t) { if (!t.num.auto) { t.s0 = t.v0 = t.n0 = 0; hookPut(t); } },
  signal: function (t, on) { t.on = on; },
  step: function (t, dt) {
    if (t.t1 > 0) t.t1 -= dt;
    if (t.s0 === 1 && !t.rider) { t.s0 = 2; t.t0 = 0.5; }
    var want = 0, V = t.num.speed;
    if (t.num.auto) {
      if (t.s1 === 0) t.s1 = 1;
      if (t.t0 > 0) t.t0 -= dt;
      else if (t.on) { want = V * t.s1; if ((t.s1 > 0 && t.v0 >= t.v2) || (t.s1 < 0 && t.v0 <= 0)) { t.s1 = -t.s1; t.t0 = 0.7; want = 0; } }
    } else if (t.s0 === 1) want = t.on && (t.v0 > 0 || w4Full(t, dt)) ? V : 0;
    else if (t.s0 === 2) { if (t.t0 > 0) t.t0 -= dt; else want = -V * 0.8; }
    t.n0 = approach(t.n0, want, (want ? 900 : 1600) * dt);
    t.v0 += t.n0 * dt;
    if (t.v0 > t.v2) { t.v0 = t.v2; if (t.n0 > 60) thingSfx(t, 'w04.hook'); t.n0 = 0; }
    if (t.v0 < 0) { t.v0 = 0; t.n0 = 0; if (t.s0 === 2) t.s0 = 0; }
    hookPut(t);
    if (t.rider) { t.sf.grip = 1; P.vx = 0; }
  },
  surface: function (t, s) { s.x0 = t.x + 10; s.x1 = t.x + t.w - 10; s.y0 = s.y1 = t.y + t.h; return t.t1 <= 0 || P.ride === t; },
  zone: function (t) {
    if (P.ride === t && Duo.on) { hookSide(t); return; }
    if (P.ride === t) { var want = t.x + t.w * 0.5 - P.w * 0.5; if (Math.abs(want - P.x) > 0.4 && !blockedBox(want, P.y, P.w, P.h)) P.x = want; return; }
    if (t.t1 > 0 || P.grounded || P.knockT > 0 || P.dropThrough || P.hp <= 0) return;
    var foot = t.y + t.h, mid = P.x + P.w * 0.5, feet = P.y + P.h;
    if (Math.abs(mid - t.x - t.w * 0.5) > 40 || feet < foot - 56 || feet > foot + 46) return;
    var nx = t.x + t.w * 0.5 - P.w * 0.5, ny = foot - P.h;
    if (blockedBox(nx, ny, P.w, P.h)) return;
    P.x = nx; P.y = ny; P.vx = 0; P.vy = 0; P.grounded = true; P.airCap = 0; P.airJumps = TUNE.airJumps | 0;
    P.ride = t; t.rider = true; t.s0 = 1; t.t2 = 0.25; if (Duo.on) t.duoT = 0;
    if (typeof btnConsume === 'function' && surfaceJumpWaiting()) btnConsume(Input.jump);
    thingSfx(t, 'w04.hook'); puff(t.x + t.w * 0.5, foot - 60, 0, -60, 4, '#fff0c0');
  },
  // A jump the way it is going: a run-up he did not have to run.
  leave: function (t, e) {
    if (e !== P) return;
    t.t1 = 0.35;
    if (P.vy < 0 && Math.abs(t.n0) > 100 && Input.x * t.n0 > 0) { P.vx += Input.x * 200; surfaceCap(P); }
  },
  drawBack: function (t, cx, cy) {
    var x = t.homeX + t.w * 0.5 - cx, y = t.homeY - cy + 4;
    if (Math.max(x, x + t.num.dx * TS) < -TS || Math.min(x, x + t.num.dx * TS) > view.w + TS) return;
    var d = t.v2 || 1;
    if (typeof ledgeChain === 'function') for (var i = 0; i < 2; i++) { var e = t.homeX + t.w * 0.5 + (i ? t.num.dx * TS - 4 : 0), r = t.homeY + (i ? t.num.dy * TS : 0); ledgeChain(W4_CHAIN, e - cx, e / TS | 0, r / TS | 0, cy); }   // the rail hangs too
    w4Rail(x - t.num.dx * TS / d * 20, y - t.num.dy * TS / d * 20, x + t.num.dx * TS * (1 + 20 / d), y + t.num.dy * TS * (1 + 20 / d));
  },
  draw: function (t, cx, cy) {
    var mid = Math.round(t.x - cx) + (t.w >> 1), y = Math.round(t.y - cy), foot = y + t.h;
    if (t.t2 > 0) t.t2 -= 1 / 60;
    if (sprHas('w04.hook')) { sprDraw(bx, 'w04.hook', (t.n0 > 110 ? 0 : t.n0 < -110 ? 4 : 2) + (Math.floor(t.v0 / 6) & 1), mid, foot, false); return; }      // it trails behind
    var sw = Math.round(Math.max(-1, Math.min(1, -t.n0 / 260)) * 4), turn = Math.floor(t.v0 / 8) & 1, hot = t.t2 > 0;     // the strap trails behind
    thStamp('hook|' + t.h + '|' + sw + '|' + turn + '|' + (hot ? 1 : 0), mid, y, 72, t.h + 28, 36, 14, function (sx, sy) { hookPaint(sx, sy, sy + t.h, sw, turn, hot); });
  }
});
function hookPaint(mid, y, foot, sw, turn, hot) {
    var k;
    thR(W4_LINE, mid - 20, y - 4, 40, 14); thR(W4_OR[2], mid - 18, y - 2, 36, 10); thR(W4_OR[3], mid - 18, y - 2, 36, 2); thR(W4_OR[1], mid - 18, y + 6, 36, 2);
    for (k = -1; k <= 1; k += 2) { thR(W4_LINE, mid + k * 12 - 6, y - 10, 12, 12); thR(W4_IRON[3], mid + k * 12 - 4, y - 8, 8, 8); thR(turn ? W4_IRON[1] : W4_LINE, mid + k * 12 - 1, y - 7, 2, 6); }
    thR(W4_LINE, mid - 5, y + 10, 10, 18); thR(W4_IRON[3], mid - 3, y + 10, 6, 18); thR('#d0e4e0', mid - 3, y + 10, 2, 18);
    // the hook itself
    thR(W4_LINE, mid - 7, y + 26, 20, 6); thR(W4_LINE, mid + 7, y + 28, 8, 16); thR(W4_LINE, mid - 9, y + 38, 22, 8); thR(W4_LINE, mid - 11, y + 32, 6, 10);
    thR(W4_IRON[3], mid - 5, y + 28, 16, 2); thR(W4_IRON[2], mid + 9, y + 30, 4, 12); thR(W4_IRON[2], mid - 7, y + 40, 18, 4); thR(W4_IRON[3], mid - 9, y + 34, 2, 6);
    // the strap, two bands of canvas, and the bar his boots go on
    for (k = 0; k < 46; k += 2) { var w = 4 + Math.round(k * 0.26), o = Math.round(sw * k / 46); thR(W4_LINE, mid - w - 3 + o, y + 44 + k, 6, 2); thR(W4_LINE, mid + w - 3 + o, y + 44 + k, 6, 2); thR(W4_PAP[3], mid - w - 1 + o, y + 44 + k, 2, 2); thR(W4_PAP[2], mid + w - 1 + o, y + 44 + k, 2, 2); }
    w4Box(mid - 22 + sw, foot, 44, 8, hot ? '#fff0c0' : W4_WARN[1], W4_WARN[0], W4_WARN[2]);
}
// Two on it: one hangs left of the middle, the other right, as they came, and nobody's legs carry him off the bar.
function hookSide(t) {
  var q = Duo.a[1 - Duo.cur].P, both = q.ride === t, right = P.x > q.x || (P.x === q.x && Duo.cur > 0);
  var want = approach(P.x, t.x + t.w * 0.5 - P.w * 0.5 + (both ? (right ? 15 : -15) : 0), 4);
  P.vx = 0; want -= P.x;
  if (blockedBox(P.x + want, P.y, P.w, P.h)) return;
  P.x += want;
  if (!both && q.mateT > 0) duoShove(Duo.a[1 - Duo.cur], want);        // and whoever stands on his head stays there
}
function hookPut(t) { var k = t.v2 ? t.v0 / t.v2 : 0; t.x = t.homeX + t.num.dx * TS * k; t.y = t.homeY + t.num.dy * TS * k; }

// --- chute -------------------------------------------------------------------
// A tin slide. He cannot climb it or stop on it; hold jump and he leaves the
// lower lip with a jump on top of the speed.
// Cut a pixel at a time: the far rim, the shaded inside behind his shins, the bright line he slides on, the rolled front with its seams, and paint
// that shows the way down. flat: it ends on a floor, and is cut off level there instead of going through it.
var W4_TIN = ['#16141c', '#1e2430', '#2e3642', '#434e5c', '#5f6f7d', '#8494a2', '#b4c4c8', '#dce8e4'];
function chutePaint(x, y, w, h, d, flat) {
  var T = W4_TIN, i, k, ly, u, c, n, cos = w / Math.sqrt(w * w + h * h), sin = h / w * cos, put = function (yy, hh, col) { if (flat) hh = Math.min(hh, y + h - yy); if (hh > 0) thR(col, x + i, yy, 1, hh); };
  for (i = 0; i < w; i++) {
    n = d ? i : w - 1 - i; ly = y + Math.round(n * h / w); u = n % 64;                                                    // n: px from the high end
    var seam = u < 5, end = n < 7 || n >= w - 7, dent = n % 173 > 150 && n % 173 < 164;
    put(ly - 16, 1, T[0]); put(ly - 15, 1, T[6]); put(ly - 14, 2, seam ? T[5] : T[4]); put(ly - 12, 1, T[1]);
    put(ly - 11, 11, T[2]); put(ly - 11, seam ? 11 : 3, seam ? (u === 0 ? T[1] : u === 1 ? T[4] : T[3]) : T[1]);
    if (!seam) { if ((n & 1) === 0) put(ly - 8, 1, T[1]); if ((n & 1) === 0) put(ly - 3, 1, T[3]); put(ly - 2, 2, T[3]); }
    put(ly, 1, T[7]); put(ly + 1, 1, T[6]); put(ly + 2, 1, T[0]);                                                          // his line
    c = seam ? [T[6], T[5], T[4], T[3], T[4]] : [T[5], T[4], T[3], T[2], T[3]];
    put(ly + 3, 2, c[0]); put(ly + 5, 5, c[1]); put(ly + 10, 6, c[2]); put(ly + 16, 3, c[3]); put(ly + 19, 1, c[4]); put(ly + 20, 1, T[0]);
    if (n & 1) { put(ly + 10, 1, c[1]); put(ly + 16, 1, c[2]); }
    if (u === 5) put(ly + 3, 17, T[2]);
    if (u === 2) { put(ly + 6, 2, T[7]); put(ly + 8, 1, T[1]); put(ly + 13, 2, T[7]); put(ly + 15, 1, T[1]); }
    if (dent) { put(ly + 7, 2, T[3]); put(ly + 9, 1, T[5]); }
    if (n % 128 > 100 && n % 128 < 103) { put(ly + 12, 5, '#84482c'); }                                                    // rust
    for (k = 5; k < 15; k++) {                                                                                             // two arrow heads painted along it, down
      var v = Math.abs(k * cos - 7.2), s = (n / cos + k * sin) % 96 - 48 + v * 0.9;
      if (v < 3.8 && ((s > 0 && s < 5) || (s > 9 && s < 14))) put(ly + k, 1, k < 9 ? '#f4b458' : '#d8782c');
    }
    if (end) { put(ly - 15, 35, n < 2 || n >= w - 2 ? '#6c2c18' : '#a84c1c'); if (n > 1 && n < w - 2) { put(ly - 15, 2, '#eca458'); put(ly + 3, 3, '#eca458'); put(ly + 6, 7, '#d07028'); } put(ly, 1, T[7]); put(ly + 1, 1, T[6]); put(ly + 20, 1, T[0]); }
    if (n === 0 || n === w - 1 || n === 7 || n === w - 8) put(ly - 15, 35, T[0]);
    if (flat && ly + 20 >= y + h) thR(T[0], x + i, y + h - 1, 1, 1);
    put(ly, 1, T[7]);
  }
}
// A leg of it: a tube with a saddle under the tin, a clamp where it is long, a plate on the floor.
function chuteLeg(x, y, foot) {
  var T = W4_TIN, k;
  thR(T[0], x - 5, y, 10, foot - y); thR(T[2], x - 4, y, 8, foot - y); thR(T[4], x - 3, y, 3, foot - y); thR(T[5], x - 3, y, 1, foot - y); thR(T[3], x + 3, y, 1, foot - y);
  for (k = foot - 72; k > y + 30; k -= 72) { thR(T[0], x - 7, k, 14, 9); thR(T[3], x - 6, k + 1, 12, 7); thR(T[5], x - 6, k + 1, 10, 1); thR(T[6], x - 1, k + 4, 2, 2); }
  thR(T[0], x - 10, foot - 7, 20, 7); thR(T[3], x - 9, foot - 6, 18, 5); thR(T[5], x - 9, foot - 6, 16, 1); thR(T[6], x - 7, foot - 4, 2, 2); thR(T[6], x + 5, foot - 4, 2, 2);
}
var TH_CHUTE = thingKind({
  id: 'chute', name: 'Tin chute', w: 7, h: 4, stretch: 'xy',
  tip: 'A steep tin slide with a rim in front. It takes him down fast and shoots him out at the bottom; with jump held he flies off the lip. No steeper than 45 degrees. Put its high end level with the floor he comes from.',
  props: {
    dir: { def: 1, min: -1, max: 1, step: 2, name: 'Goes down to (1 right, -1 left)' },
    speed: { def: 420, min: 100, max: 700, step: 10, name: 'Speed (px/s)' }
  },
  step: function (t, dt) {
    if (!t.rider) return;
    t.t0 -= dt;
    if (t.t0 <= 0) { t.t0 = 0.24; thingSfx(t, 'slide'); fxDust(P.x + P.w * 0.5, P.y + P.h + (P.footDrop || 0), -t.num.dir, 2, '#e8f0f0'); }
  },
  surface: function (t, s) {
    var d = t.num.dir >= 0;
    s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = d ? t.y : t.y + t.h; s.y1 = d ? t.y + t.h : t.y;
    s.vx = s.vy = 0; s.grip = 0.05; s.push = t.num.speed * (d ? 1 : -1); s.oneway = false; s.hold = true;
    return true;
  },
  leave: function (t, e) {
    if (e !== P) return;
    var past = t.num.dir >= 0 ? P.x + P.w * 0.5 > t.x + t.w - TS * 1.5 : P.x + P.w * 0.5 < t.x + TS * 1.5;
    if (!past || !Input.jump.held || P.knockT > 0) return;
    P.vy = -TUNE.jumpVel; P.grounded = false; P.coyoteT = 0; P.cut = false; P.fxJump = 1; P.surfT = 0.1;
    if (surfaceJumpWaiting()) btnConsume(Input.jump);
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, h = t.h, d = t.num.dir >= 0, i, ly;
    var flat = isBlocking(tileAt(t.tx + (d ? Math.round(w / TS) - 1 : 0), t.ty + Math.round(h / TS)));
    thStamp('chute|' + w + '|' + h + '|' + d + '|' + flat, x, y, w + 8, h + 44, 4, 18, function (sx, sy) { chutePaint(sx, sy, w, h, d, flat); });
    // legs, down to the first thing that carries them
    for (i = 24; i < w; i += 96) {
      ly = y + Math.round((d ? i : w - i) * h / w / 2) * 2 + 22;
      var tx = Math.floor((t.x + i) / TS), ty = Math.floor((t.y + (ly - y)) / TS), n = 0;
      while (n < 9 && ty + n < World.h && !isBlocking(tileAt(tx, ty + n))) n++;
      if (n >= 9) continue;
      var foot = Math.round((ty + n) * TS - cy);
      if (foot > ly + 10) chuteLeg(x + i, ly - 4, foot);
    }
  }
});

// --- lever -------------------------------------------------------------------
// The switch of this world: every hit turns it over, and its arrow points the
// way the belts with its number run.
var TH_LEVER = thingKind({
  id: 'lever', name: 'Belt lever', w: 1, h: 2, stretch: '', link: 1,
  tip: 'A round target on a post. A letter or a blast turns round every belt with its link number, and its arrow shows the way they run now.',
  props: { secs: { def: 0, min: 0, max: 60, step: 0.5, name: 'Turns back after (s, 0 is never)' }, keep: { def: 0, min: 0, max: 1, step: 1, name: 'Stays turned (0 or 1)' } },
  reset: function (t) { t.num.flip = 1; t.s1 = leverWay(t); t.n0 = t.n1 = 0; if (t.two) t.two = null; },
  man: function () { return { s2: 0, t2: 0, n0: 0, n1: 0 }; },          // what t's own four are for one man alone
  signal: function (t, on) { t.on = on; t.t0 = 0; },
  step: function (t, dt) {
    if (Duo.on) w4Each(leverMan, t, dt);
    else { t.t2 += dt; if (P.fxTossAnim > t.n0) { t.s2 = t.t2 > 0.7 ? 1 : 0; t.t2 = 0; } }
    ThingKinds[TH_SWITCH].step(t, dt); t.s1 = leverWay(t); t.v2 = approach(t.v2, t.s1, dt * 9);
  },
  zone: function (t) { var m = Duo.on ? w4Man(t) : t; if (m.n0 > m.n1 && leverFirm(t)) leverHit(t); },
  mail: function (t, m) { if (m.y > t.y + 46 || !leverFirm(t)) return false; var hot = t.t1 > 0; leverHit(t); if (!hot || !World.arena || !World.arena.sealed) t.t1 = 0.6; fxSpark(m.x, m.y, -1, 5); return true; },
  blast: function (t) { leverHit(t); },
  draw: function (t, cx, cy) {
    var mid = Math.round(t.x - cx) + 16, y = Math.round(t.y - cy), foot = y + t.h, i, r;
    if (sprHas('w04.lever')) sprDraw(bx, 'w04.lever', t.s1 > 0 ? 1 : 0, mid, foot, false);
    else {
      thR(W4_LINE, mid - 5, y + 36, 10, foot - y - 36); thR(W4_IRON[2], mid - 3, y + 36, 6, foot - y - 38); thR(W4_IRON[3], mid - 3, y + 36, 2, foot - y - 38);
      w4Box(mid - 14, foot - 8, 28, 8, W4_IRON[2], W4_IRON[1], W4_IRON[3]);
      var hot = t.t1 > 0.25, R = 21;
      for (i = -R; i < R; i += 2) {
        r = Math.round(Math.sqrt(R * R - (i + 1) * (i + 1)) / 2) * 2;
        thR(W4_LINE, mid - r - 2, y + 20 + i, r * 2 + 4, 2);
        thR(hot ? '#fff0c0' : W4_OR[2], mid - r, y + 20 + i, r * 2, 2);
        if (r > 8) thR('#fff3d8', mid - r + 5, y + 20 + i, r * 2 - 10, Math.abs(i + 1) < R - 5 ? 2 : 0);
      }
      thR(W4_LINE, mid - R, y - 3, 0, 0);
      var s = Math.round(t.v2 * 8), way = t.s1;                               // the arrow swings over
      thR(W4_OR[1], mid - 12, y + 17, 24, 6);
      for (i = 0; i < 6; i++) thR(W4_OR[1], mid + s + way * (6 - i * 2) - (way < 0 ? 0 : 2), y + 20 - 1 - i * 2, 2 + i, 2 + i * 4);
      if (t.v0 > 1) thR('#ffffff', mid - 12, y + 6, 8, 4);
    }
    if (t.on && t.num.secs > 0 && t.t0 > 0) { thR(W4_LINE, mid - 16, y + 46, 32, 6); thR('#80c878', mid - 14, y + 48, Math.ceil(14 * Math.min(1, t.t0 / t.num.secs)) * 2, 2); }
  }
});
// Whose letter was that? Each has his own hand and his own pause.
function leverMan(t, dt) { var m = w4Man(t); m.t2 += dt; if (P.fxTossAnim > m.n0) { m.s2 = m.t2 > 0.7 ? 1 : 0; m.t2 = 0; } m.n1 = m.n0; m.n0 = P.fxTossAnim; }
// Turned once, it stays turned, where the level asks for it (keep): nobody undoes his own good letter.
function leverHit(t) { if (!t.num.keep || !t.on) switchHit(t); }
// On the road a stream of letters is one letter: whoever holds the button down does not turn it back again.
// In the Sorter's room, with the lever in his arms: one letter turns it, a stream of them does not. Else whoever stands there with the button
// down spins the belt until a striped parcel falls into the mouth by itself.
function leverFirm(t) {
  return (Duo.on ? w4Man(t) : t).s2 || !World.arena || !World.arena.sealed || P.x >= t.x + t.w || P.x + P.w <= t.x || P.y >= t.y + t.h || P.y + P.h <= t.y;
}
// A big parcel that comes to rest before a lever hides the one thing he has to hit: it goes at once.
function leverUnder(b) {
  for (var i = 0; i < Things.n; i++) { var t = Things.a[i]; if (t.kind === TH_LEVER && !t.gone && t.x + t.w > b.x - 6 && t.x < b.x + b.w + 6 && t.y < b.y + b.h && t.y + t.h > b.y) return true; }
  return false;
}
// Its arrow speaks for the belt it stands at: one number may turn several, and not all the same way.
function leverWay(t) {
  var best = null, near = 1e9, x = t.x + t.w * 0.5, d;
  for (var i = 0; i < Things.n; i++) {
    var b = Things.a[i];
    if (b.kind !== TH_BELT || b.link !== t.link || b.gone) continue;
    d = Math.max(0, b.x - x, x - b.x - b.w) + Math.abs(b.y - t.y - t.h) * 0.5;
    if (d < near) { near = d; best = b; }
  }
  return best ? ((best.on ? -best.num.speed : best.num.speed) >= 0 ? 1 : -1) : t.on ? -1 : 1;
}

// --- what lies on a belt -----------------------------------------------------
// A box with weight: it falls, rides belts and chutes, and drops off their ends,
// by the same rule he does.
// Made while the level runs, from tiles as a level file would write it.
function w4Spawn(kind, o) {
  var d = ThingKinds[kind], t = thingSpawn(kind, (o.tx || 0) * TS, (o.ty || 0) * TS, (o.w || d.w) * TS, o);
  if (!t) return null;
  t.tx = o.tx | 0; t.ty = o.ty | 0; t.h = (o.h || d.h) * TS; t.link = o.link | 0;
  if (d.reset) d.reset(t);
  return t;
}
function w4Body(t) { t.vx = t.vy = 0; t.grounded = false; t.ride = null; t.grip = 1; t.surfT = 0; t.airCap = 0; t.dropThrough = false; t.hitX = t.hitY = 0; t.footDrop = t.prevDrop = 0; }
function w4BoxMove(t, dt) {
  var was = t.grounded, vy = t.vy;
  t.vy = Math.min(TUNE.maxFall, t.vy + TUNE.gravity * dt);
  if (t.grounded) t.vx = approach(t.vx, 0, 1500 * dt);
  t.grounded = surfaceMove(t, dt);
  if (t.grounded && !was && vy > 160) { thingSfx(t, 'w04.box'); fxDust(t.x + t.w * 0.5, t.y + t.h, 0, 4, '#e8d0b0'); t.t2 = 0.16; }
  if (t.t2 > 0) t.t2 -= dt;
}

// How steep the chute under a box is, for its picture: it lies on its upper corner. Over the foot of the chute the floor holds the lower one up.
function boxLean(t) {
  var c = t.grounded && t.ride, d, up;
  if (!c || !c.def || c.def.id !== 'chute') return 0;
  d = c.num.dir >= 0 ? 1 : -1; up = d > 0 ? t.x : t.x + t.w;
  if (up < c.x || up > c.x + c.w) return 0;
  return d * Math.min(Math.atan2(c.h, c.w), Math.asin(Math.max(0, Math.min(1, (c.y + c.h - t.y - t.h) / t.w))));
}

// --- ridebox: a parcel big enough to be one of -------------------------------
//   s0 0 waiting to come, 1 out, 2 gone. n1 how far over it is drawn (radians): it lies along a chute, and only looks it
var TH_RIDEBOX = thingKind({
  id: 'ridebox', name: 'Parcel to ride', w: 3, h: 2, stretch: '',
  tip: 'A big parcel with a flat top. It rides belts and chutes, falls off their ends, and when it has lain still for a moment it is gone and comes again where you put it. Put it over the start of a belt.',
  props: {
    look: { def: 0, min: 0, max: 2, step: 1, name: 'Which one (0 to 2)' },
    first: { def: 0, min: 0, max: 20, step: 0.5, name: 'Comes the first time after (s)' },
    back: { def: 1.5, min: 0.5, max: 20, step: 0.5, name: 'Comes again after (s)' },
    wake: { def: 0, min: 0, max: 60, step: 1, name: 'Waits until he is this near (tiles, 0 does not)' }
  },
  respawn: function (t) { if (t.num.wake) t.def.reset(t); },
  reset: function (t) { t.s2 = false; thingPut(t, t.tx * TS, t.ty * TS); w4Body(t); t.s0 = t.num.first > 0 || t.num.wake ? 0 : 1; t.t0 = t.num.first; t.t1 = t.n1 = 0; },
  step: function (t, dt) {
    if (!w4Awake(t)) return;
    if (t.s0 !== 1) {
      t.t0 -= dt;
      if (t.t0 > 0 || !thingClear(t.tx * TS, t.ty * TS, t.w, t.h)) return;
      thingPut(t, t.tx * TS, t.ty * TS); w4Body(t); t.s0 = 1; t.t1 = t.n1 = 0;
      return;
    }
    var x = t.x;
    w4BoxMove(t, dt);
    t.n1 = approach(t.n1 || 0, t.rider ? 0 : boxLean(t), dt * 6);
    t.t1 = t.grounded && Math.abs(t.x - x) < 0.2 ? t.t1 + dt * (leverUnder(t) ? 4 : 1) : 0;
    if ((t.t1 > 1.4 && Math.abs(t.x - t.tx * TS) > TS) || t.y > World.py + TS * 3) {
      t.s0 = 0; t.t0 = t.num.back;
      if (t.y < World.py) puff(t.x + t.w * 0.5, t.y + t.h * 0.5, 0, -80, 8, W4_PAP[3]);
    }
  },
  surface: function (t, s) { if (t.s0 !== 1) return false; s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  land: function (t, e, v) { if (e === P && v > 200) t.t2 = 0.12; },
  draw: function (t, cx, cy) {
    if (t.s0 !== 1) return;
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), dip = t.t2 > 0 ? 2 : 0;
    if (t.t1 > 0.9 && (Math.floor(t.t1 * 16) & 1)) return;                    // it blinks before it goes
    if (sprHas('w04.ridebox')) {
      var a = Math.abs(t.n1 || 0) > 0.02 ? t.n1 : 0, px = x + (a < 0 ? t.w : 0);
      if (a) { bx.save(); bx.translate(px, y + t.h); bx.rotate(a); bx.translate(-px, -(y + t.h)); }
      sprDraw(bx, 'w04.ridebox', (t.num.look | 0) + (Math.floor(t.tx / 3) & 1) * 3, x + (t.w >> 1), y + t.h + dip, false);
      if (a) bx.restore();
      return;
    }
    w4Parcel(x, y + dip, t.w, t.h - dip, 0, t.num.look);
    if (t.num.look === 1) { thR(W4_LINE, x + 58, y + 20, 22, 30); thR('#fff6dc', x + 60, y + 22, 18, 26); thR('#b03030', x + 64, y + 26, 10, 8); thR('#b03030', x + 68, y + 34, 2, 8); thR('#b03030', x + 64, y + 42, 10, 2); }
    if (t.num.look === 2) { thR(W4_LINE, x + t.w - 4, y + 34, 18, 10); thR(W4_PAP[1], x + t.w - 2, y + 36, 14, 6); thR(W4_LINE, x + t.w + 10, y + 30, 8, 18); thR(W4_PAP[2], x + t.w + 12, y + 32, 4, 14); }
  }
});

// --- parcel: a step, and what the Sorter eats --------------------------------
//   s0 1: something has hold of it and moves it. s1 1: striped.
var TH_PARCEL = thingKind({
  id: 'parcel', name: 'Parcel step', w: 1, h: 1, stretch: 'xy',
  tip: 'A brown paper parcel he can stand on. It rides belts. The striped sort is the one the Sorter cannot stomach.',
  props: {
    secs: { def: 0, min: 0, max: 60, step: 0.5, name: 'Lasts (s, 0 is for good)' },
    striped: { def: 0, min: 0, max: 1, step: 1, name: 'Striped (0 or 1)' }
  },
  reset: function (t) { w4Body(t); t.t0 = t.num.secs; t.s1 = t.num.striped; t.n1 = t.tx * 7 + t.ty; },
  step: function (t, dt) {
    if (t.s0) return;
    w4BoxMove(t, dt);
    if (t.num.secs > 0) { t.t0 -= dt; if (t.t0 <= 0) parcelGone(t); }
    if (t.y > World.py + TS * 4) t.gone = true;
  },
  surface: function (t, s) { if (t.s0) return false; s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  land: function (t, e, v) { if (v > 200) t.t2 = 0.1; },
  draw: function (t, cx, cy) {
    if (t.num.secs > 0 && t.t0 < 0.8 && (Math.floor(t.t0 * 16) & 1)) return;
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), k = t.v2 > 0 ? Math.max(0.25, 1 - t.v2) : 1, dip = t.t2 > 0 ? 2 : 0;
    var w = Math.round(t.w * k * 0.5) * 2, h = Math.round(t.h * k * 0.5) * 2;
    if (t.s1 && !t.s0) { bx.globalAlpha = 0.22 + 0.12 * Math.sin(Things.now * 12); thR('#ffe27a', x - 5, y - 5, w + 10, h + 8); bx.globalAlpha = 1; }
    w4Parcel(x + ((t.w - w) >> 1), y + ((t.h - h) >> 1) + dip, w, h - dip, t.s1, t.n1);
  }
});
function parcelGone(t) {
  t.gone = true;
  fxChips(t.x + t.w * 0.5, t.y + t.h * 0.5, 5, W4_PAP[2]); fxPaper(t.x + t.w * 0.5, t.y + t.h * 0.5, 0, 4);
  puff(t.x + t.w * 0.5, t.y + t.h * 0.5, 0, -70, 4, W4_PAP[3]);
}

// --- hatch: a flap in the wall that drops parcels ------------------------------
var TH_HATCH = thingKind({
  id: 'hatch', name: 'Parcel hatch', w: 2, h: 2, stretch: '', behind: true, link: 0,
  tip: 'A flap in the back wall that drops small parcels on the belt under it: one every so many seconds, or none until something asks (the Sorter does, for the hatches in his room; the link says which belt it feeds).',
  props: {
    every: { def: 0, min: 0, max: 20, step: 0.5, name: 'A parcel every (s, 0 is never)' },
    secs: { def: 6, min: 1, max: 60, step: 0.5, name: 'It lasts (s)' }
  },
  reset: function (t) { t.t0 = t.num.every; },
  step: function (t, dt) {
    if (t.num.every > 0) { t.t0 -= dt; if (t.t0 <= 0.7 && t.t1 <= 0) hatchAsk(t, 0, 0.7, t.num.secs); if (t.t0 <= 0) t.t0 = t.num.every; }
    if (t.t2 > 0) t.t2 -= dt;
    if (t.t1 > 0) {
      t.t1 -= dt;
      if (t.t1 <= 0) {
        t.t2 = 0.35;
        var p = w4Spawn(TH_PARCEL, { tx: t.tx, ty: t.ty, secs: t.v2, striped: t.s1 });
        if (p) { p.w = 44; p.h = 36; thingPut(p, t.x + t.w * 0.5 - 22, t.y + 22); w4Body(p); p.link = t.link; p.n1 = ++t.s2; }
        thingSfx(t, 'w04.box');
      }
    }
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), open = t.t2 > 0 || (t.t1 > 0 && t.t1 < 0.15), lit = t.t1 > 0;
    thR(W4_LINE, x - 4, y, 72, 62); thR(W4_IRON[2], x - 2, y + 2, 68, 58); thR(W4_IRON[3], x - 2, y + 2, 68, 2); thR(W4_IRON[1], x - 2, y + 56, 68, 4);
    thR(W4_LINE, x + 4, y + 14, 56, 40);
    if (open) { thR('#0c0a10', x + 6, y + 16, 52, 36); thR(W4_IRON[2], x + 6, y + 12, 52, 6); }
    else { thR(W4_IRON[1], x + 6, y + 16, 52, 36); for (var i = 0; i < 4; i++) thR(W4_IRON[2], x + 6, y + 18 + i * 9, 52, 3); }
    var c = lit ? (t.s1 ? '#f0d45c' : '#d0e4e0') : W4_IRON[0], on = lit && (Math.floor(t.t1 * 10) & 1) === 0;
    if (sprHas('w04.hatch')) {
      var up = Math.max(hatchTop(t) - cy, -80);
      if (y - up > 2) sprStack(bx, 'w04.hatchpipe', 0, x + 12, up, y + 1 - up, 8, 0);
      sprDraw(bx, 'w04.hatch', (open ? 1 : 0) + (lit && t.s1 ? 2 : 0), x + 32, y + 72, false);
      sprDraw(bx, 'w04.hatchlamp', !lit ? 0 : on ? 3 : t.s1 ? 2 : 1, x + 32, y + 11, false);
      if (lit) { bx.globalAlpha = on ? 0.34 : 0.2; w4Glow(x + 32, y + 2, t.s1 ? 34 : 26, t.s1 ? '#ffe27a' : '#d8f4f0'); bx.globalAlpha = 1; thR(on ? '#ffffff' : t.s1 ? '#ffe27a' : '#d8f4f0', x + 25, y - 4, 14, 8); thR('#ffffff', x + 27, y - 6, 8, 6); }
      if (lit && t.s1 && on) { thR('#fff0a0', x - 4, y, 72, 2); thR('#fff0a0', x - 4, y + 62, 72, 2); thR('#fff0a0', x - 4, y, 2, 64); thR('#fff0a0', x + 66, y, 2, 64); }
      return;
    }
    thR(W4_LINE, x + 22, y - 10, 20, 14); thR(on ? '#ffffff' : c, x + 24, y - 8, 16, 10);
    if (lit && t.s1) { w4Stripes(x + 6, y + 6, 52, 6, '#f0d45c'); bx.globalAlpha = 0.25; thR('#ffe27a', x + 8, y - 22, 48, 34); bx.globalAlpha = 1; }
  }
});
// Where the pipe over a hatch comes from: the roof, or the belt above it.
function hatchTop(t) {
  var r = t.ty - 1, x = t.x + t.w * 0.5, top;
  while (r >= 0 && !solidAt(t.tx, r)) r--;
  top = (r + 1) * TS;
  for (var i = 0; i < Things.n; i++) { var b = Things.a[i]; if (b.kind === TH_BELT && b.y < t.y && b.y + 22 > top && b.x < x && b.x + b.w > x) top = b.y + 22; }
  return top;
}
// A round shine in hard steps.
function w4Glow(x, y, r, c) { bx.fillStyle = c; for (var j = -r; j < r; j += 2) { var k = Math.round(Math.sqrt(r * r - (j + 1) * (j + 1)) / 2) * 2; bx.fillRect(x - k, y + j, k * 2, 2); } }
// secs of lamp, then a parcel that lasts `life` seconds (0: until something takes it).
function hatchAsk(t, striped, secs, life) { t.t1 = secs; t.s1 = striped; t.v2 = life; if (striped) thingSfx(t, 'w04.warn'); }

// --- ink ---------------------------------------------------------------------
var TH_INK4 = thingKind({
  id: 'ink', name: 'Ink puddle', w: 3, h: 1, stretch: 'x',
  tip: 'A wet patch on the floor under its box: running through it is half as fast. Jumping over it costs nothing. On a belt it goes along.',
  props: {
    secs: { def: 0, min: 0, max: 60, step: 0.5, name: 'Dries after (s, 0 is never)' },
    hue: { def: 0, min: 0, max: 1, step: 1, name: 'Colour (0 purple, 1 red)' }
  },
  reset: function (t) { t.t0 = t.num.secs; t.t1 = 0; },
  step: function (t, dt) {
    t.t1 += dt;
    w4Drift(t, dt);
    if (t.num.secs > 0) { t.t0 -= dt; if (t.t0 <= 0) t.gone = true; }
  },
  zone: function (t) {
    if (!P.grounded || Math.abs(P.y + P.h - t.y - t.h) > 5 || P.knockT > 0) return;
    var m = P.x + P.w * 0.5, k = inkWide(t) * t.w * 0.5;
    if (Math.abs(m - t.x - t.w * 0.5) > k + 6) return;
    var cap = TUNE.maxRun * 0.36;
    if (Math.abs(P.vx) > cap) { P.vx = approach(P.vx, P.vx > 0 ? cap : -cap, 170); thingSfx(t, 'w04.ink'); if ((Things.now * 60 | 0) % 6 === 0) puff(m, P.y + P.h - 4, -P.vx * 0.4, -90, 2, inkCol(t)[1]); }
  },
  draw: function (t, cx, cy) {
    var y = Math.round(t.y + t.h - cy), k = inkWide(t), w = Math.round(t.w * k / 4) * 4, x = Math.round(t.x - cx) + ((t.w - w) >> 1), c = inkCol(t);
    if (w < 8) return;
    for (var i = 0; i < w; i += 4) {
      var e = Math.min(i, w - 4 - i) / 4, hi = (((i >> 2) * 5 + t.tx) % 7) < 2, tall = e < 1 ? 2 : e < 3 ? 4 : 6;
      thR(c[0], x + i, y - tall, 4, tall + (e < 1 ? 0 : 4)); if (e >= 1) thR(c[1], x + i, y - tall + 2, 4, 4); if (hi && e > 2) thR(c[2], x + i, y - tall + 2, 4, 2);
    }
    thR(c[0], x - 8, y - 2, 4, 2); thR(c[0], x + w + 6, y - 2, 4, 2);
  }
});
function inkCol(t) { return t.num.hue ? ['#4c1018', '#b03030', '#ff9a80'] : ['#2c1040', '#6e35a8', '#c49af0']; }
function inkWide(t) { var a = Math.min(1, 0.35 + t.t1 * 5); return t.num.secs > 0 && t.t0 < 0.8 ? a * Math.max(0, t.t0 / 0.8) : a; }

// --- strip: tape across a gap ---------------------------------------------------
// The top is a road. Anything else about it is glue: it holds him for 0.6 s, once,
// and then lets him walk through for a moment.
//   v0 how far out it is, px (it is shot); v1 the way it goes; s0 1 while it holds him
var STRIP_FAST = 1500;
var TH_STRIP = thingKind({
  id: 'strip', name: 'Tape strip', w: 6, h: 1, stretch: 'x',
  tip: 'A strip of sticky tape in the air. He can run along the top; touching it from below or from the side holds him for 0.6 s.',
  props: { secs: { def: 0, min: 0, max: 60, step: 0.5, name: 'Lasts (s, 0 is for good)' } },
  reset: function (t) { t.h = 10; t.v0 = t.w; t.v1 = 1; t.t0 = t.num.secs; if (t.two) t.two = null; },
  respawn: function (t) { t.s0 = 0; t.t1 = 0; if (t.two) t.two = null; },
  man: function () { return { s0: 0, t1: 0, t2: 0, n0: 0, n1: 0 }; },   // what t's own five are for one man alone
  step: function (t, dt) {
    if (Duo.on) { t.s0 = 0; w4Each(stripMan, t, dt); } else stripHold(t, dt);
    if (t.num.secs > 0) { t.t0 -= dt; if (t.t0 <= 0 && !t.s0) { t.gone = true; puff(t.x + t.w * 0.5, t.y, 0, 40, 5, W4_PAP[2]); } }
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; s.vx = 0; return t.w > 8; },
  zone: function (t) {
    var m = Duo.on ? w4Man(t) : t;
    if (m.s0 || m.t1 > 0 || P.ride === t || P.knockT > 0 || P.ryeT > 0 || P.invulnT > 0) return;
    if (P.y + P.h <= t.y + 16 && P.vy >= 0) return;                       // coming down on the top of it
    t.s0 = m.s0 = 1; m.t2 = 0.6; m.n0 = P.x; m.n1 = P.y; t.s1++;
    playerUnride();
    P.vx = P.vy = 0; P.knockT = 0.05;
    thingSfx(t, 'w04.stuck'); fxPaper(P.x + P.w * 0.5, t.y, 0, 3);
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = Math.round(t.w), i, end = t.num.secs > 0 && t.t0 < 0.7;
    if (end && (Math.floor(t.t0 * 18) & 1)) return;
    for (i = 0; i < w; i += 4) {
      var n = Math.min(4, w - i), sag = Math.round(Math.sin(i / w * Math.PI) * ((Duo.on ? t.rider : P.ride === t) ? 2 : 0)) * 1, sticky = (i >> 2) % 4 === 0;
      thR(W4_LINE, x + i, y - 2 + sag, n, 12); thR(W4_PAP[2], x + i, y + sag, n, 6); thR('#fff0cc', x + i, y + sag, n, 2);
      thR(W4_PAP[1], x + i, y + 6 + sag, n, 2); if (sticky) thR('#fff6dc', x + i, y + 8 + sag, n, 4 + ((i >> 4) & 1) * 2);   // the glue hangs from it
    }
  }
});

// m: who remembers it. The strip itself, or with two of them what it knows of this one.
function stripHold(m, dt) {
  if (m.t1 > 0) m.t1 -= dt;
  if (!m.s0) return;
  m.t2 -= dt;
  if (m.t2 <= 0 || P.hp <= 0 || Math.abs(P.x - m.n0) > TS * 1.5 || Math.abs(P.y - m.n1) > TS * 1.5) { m.s0 = 0; m.t1 = 1.3; P.knockT = 0; }
  else { P.x = m.n0; P.y = m.n1; P.vx = P.vy = 0; P.knockT = 0.05; P.airJumps = TUNE.airJumps | 0; }
}
function stripMan(t, dt) { var m = w4Man(t); stripHold(m, dt); if (m.s0) t.s0 = 1; }

// --- label: he is a parcel now -----------------------------------------------------
// While it is on him the belts take him for a parcel and run twice as fast.
//   s0 0 lying there, 1 on him, 2 gone for now. n0 which of two carriers it is on: it is his belt that runs faster, not the other one's.
var TH_LABEL = thingKind({
  id: 'label', name: 'Loose label', w: 1, h: 1, stretch: '',
  tip: 'A big sticky label. Touch it and for some seconds every belt runs twice as fast under him. It is there again a few seconds later.',
  props: { secs: { def: 4, min: 1, max: 20, step: 0.5, name: 'Sticks for (s)' } },
  respawn: function (t) { if (t.s0 === 1) labelOff(t); },
  pick: function (t) { return t.s0 === 1 ? t.n0 : duoNear(t.x + t.w * 0.5, t.y + t.h * 0.5); },
  step: function (t, dt) {
    t.t1 += dt;
    if (t.s0 === 1 && Duo.on && !duoIn(t.n0)) labelOff(t);
    if (t.s0 === 1) {
      t.t0 -= dt;
      if (!Duo.on) Things.beltK = 2;
      t.x = P.x + P.w * 0.5 - 16 - P.facing * 13; t.y = P.y + P.h * 0.32;
      if (P.ride && P.ride.kind === TH_BELT && (t.t1 * 60 | 0) % 5 === 0) puff(P.x + P.w * 0.5, P.y + P.h - 4, 0, -30, 1, '#fff6dc');
      if (t.t0 <= 0) labelOff(t);
    } else if (t.s0 === 2) { t.t0 -= dt; if (t.t0 <= 0) { t.s0 = 0; thingPut(t, t.tx * TS, t.ty * TS); } }
  },
  zone: function (t) {
    if (t.s0 === 0) labelOn(t);
    else if (Duo.on && t.s0 === 1 && t.n0 === Duo.cur && P.ride && P.ride.kind === TH_BELT) P.ride.sf.push = P.ride.v1 * 2 * powerSlow();
  },
  draw: function (t, cx, cy) {
    if (t.s0 === 2 || (t.s0 === 1 && t.t0 < 1 && (Math.floor(t.t0 * 12) & 1))) return;
    var x = Math.round(t.x - cx) - 2, y = Math.round(t.y - cy) + (t.s0 ? 0 : Math.round(Math.sin(t.t1 * 3) * 2)), w = 36, h = 30, f = t.s0 ? (Math.floor(t.t1 * 14) & 1) * 2 : 0;
    thR(W4_LINE, x, y, w, h); thR('#fff6dc', x + 2, y + 2, w - 4, h - 4); thR('#ffffff', x + 2, y + 2, w - 4, 2);
    thR(W4_OR[2], x + 2, y + h - 8, w - 4, 4); thR('#cdb98f', x + 6, y + 8, 16, 2); thR('#cdb98f', x + 6, y + 13, 22, 2);
    thR(W4_LINE, x + w - 8 + f, y + h - 8 - f, 10, 10); thR('#e8dcc0', x + w - 6 + f, y + h - 8 - f, 6, 8);   // the corner that has come loose
  }
});
function labelOn(t) {
  for (var i = 0; i < Things.n; i++) { var o = Things.a[i]; if (o !== t && o.kind === TH_LABEL && o.s0 === 1 && !o.gone && (!Duo.on || o.n0 === Duo.cur)) labelOff(o); }
  if (Duo.on) t.n0 = Duo.cur;
  t.s0 = 1; t.t0 = t.num.secs; Things.beltK = 2;
  sfx('w04.label', P.x, P.y); fxPaper(P.x + P.w * 0.5, P.y + P.h * 0.4, 0, 5);
}
function labelOff(t) {
  fxPaper(P.x + P.w * 0.5, P.y + P.h * 0.4, 0, 2);
  if (t.on) t.gone = true;                                 // one an enemy brought: it does not come back
  else { t.s0 = 2; t.t0 = 3; }
}
