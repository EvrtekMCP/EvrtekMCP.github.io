'use strict';
// World 1, Neighbourhood. What moves in this world:
//
//   line     a washing line to run along. It sags where he is, is taut at both ends (so he runs on and off it without
//            a bump) and gives a jump off its middle a lift. Down and jump drops through it, to whatever is barking below
//   roller   the depot's great roller door: it starts when he comes near, comes down slowly and stops on nothing. Under it
//            he is pushed out to the side he came from, never crushed. Left on the wrong side, it goes up for another try

if (typeof sfxAdd === 'function') {
  sfxAdd('w01.creak', [0.14, 0.16, 0], function (t, B) { tone('triangle', 210, 150, 0.12, 0.13, t, B); hiss('bandpass', 1500, 700, 3, 0.10, 0.06, t, B); });
  sfxAdd('w01.twang', [0.08, 0.34, 0], function (t, B) { tone('triangle', 150, 420, 0.10, 0.20, t, B); tone('sawtooth', 196, 190, 0.26, 0.05, t + 0.03, B); hiss('highpass', 1800, 3600, 1, 0.12, 0.08, t, B); });
  sfxAdd('w01.roller', [0.18, 0.3, 0], function (t, B) { hiss('bandpass', 420, 300, 2, 0.24, 0.26, t, B); tone('square', 74, 66, 0.10, 0.12, t, B); tone('square', 88, 70, 0.08, 0.09, t + 0.13, B); });
  sfxAdd('w01.slam', [0.4, 0.52, 0], function (t, B) { tone('sine', 110, 38, 0.36, 0.42, t, B); hiss('lowpass', 1400, 180, 1, 0.34, 0.40, t, B); hiss('bandpass', 2600, 1500, 5, 0.42, 0.08, t + 0.03, B); });
  sfxAdd('w01.clang', [0.08, 0.3, 0], function (t, B) { tone('square', 620, 560, 0.05, 0.10, t, B); tone('triangle', 930, 900, 0.24, 0.10, t, B); hiss('bandpass', 2400, 1500, 4, 0.08, 0.12, t, B); });
  sfxAdd('w01.nibble', [0.12, 0.18, 1], function (t, B) { hiss('bandpass', 900, 420, 3, 0.05, 0.24, t, B); hiss('bandpass', 700, 360, 3, 0.05, 0.18, t + 0.06, B); });
  sfxAdd('w01.pot', [0.10, 0.3, 1], function (t, B) { hiss('highpass', 2400, 1300, 1, 0.12, 0.28, t, B); tone('triangle', 980, 610, 0.07, 0.18, t, B); tone('triangle', 1420, 1200, 0.10, 0.10, t + 0.07, B); tone('triangle', 820, 700, 0.10, 0.08, t + 0.16, B); });
  sfxAdd('w01.leaves', [0.15, 0.3, 1], function (t, B) { hiss('highpass', 3200, 1900, 1, 0.22, 0.16, t, B); hiss('bandpass', 700, 400, 2, 0.12, 0.12, t + 0.10, B); });
  sfxAdd('w01.puff', [0.08, 0.36, 1], function (t, B) { hiss('bandpass', 620, 1100, 2, 0.12, 0.14, t, B); hiss('bandpass', 900, 380, 2, 0.16, 0.18, t + 0.13, B); });
  sfxAdd('w01.empty', [0.12, 0.5, 1], function (t, B) { hiss('bandpass', 1900, 500, 2, 0.20, 0.20, t, B); tone('triangle', 330, 150, 0.34, 0.14, t + 0.05, B); });
  sfxAdd('w01.gong', [0.10, 0.5, 1], function (t, B) { tone('triangle', 415, 405, 0.42, 0.22, t, B); tone('sine', 1090, 1060, 0.26, 0.10, t, B); hiss('bandpass', 3000, 2200, 3, 0.05, 0.16, t, B); });
}

var W1 = {
  ink: '#1c1626', rope: '#7a4a34', ropeHi: '#b07850', post: '#8c98a8', postHi: '#c4ced8', postLo: '#566274',
  steel: '#64748c', steelHi: '#94a4b8', steelLo: '#3c465a', steelDk: '#2a3040', amber: '#f0a030', amberHi: '#ffe08a', amberLo: '#8c4c1c', dust: '#c4bcb0'
};

// --- the washing line --------------------------------------------------------
// v0 how much of the sag there is now, 1 is his weight, v1 its speed: a spring. The sag has the shape of the line itself,
// nothing at the two ends, so whatever the spring does he steps off it level.
// n0 where the picture bends; t2 the towels' flutter; s1 what stands under each end (px to the ground, 0 a wall).

function lineShape(t, x, w) {
  var u = Math.max(0, Math.min(1, (x - t.x) / Math.max(1, t.w - w)));
  return 4 * u * (1 - u);
}
function lineSag(t) { return t.num.sag > 0 ? t.num.sag : 10 + t.w * 0.085; }

var TH_LINE = thingKind({
  id: 'line', name: 'Washing line', w: 7, h: 1, stretch: 'x',
  tip: 'A washing line he can run along. It bends under him and springs a jump off its middle a little higher. Down and jump drops through it. Give both ends something to hang from; an end with nothing gets a pole. Torn: the pegs go one by one behind his heels.',
  props: {
    spring: { def: 150, min: 0, max: 400, step: 10, name: 'Lift for a jump off the middle (px/s)' },
    sag: { def: 0, min: 0, max: 64, step: 2, name: 'Sags this far (px, 0 is by its length)' },
    tear: { def: 0, min: 0, max: 1, step: 1, name: 'Comes off its pegs behind him (1 yes)' }
  },
  reset: function (t) {
    t.n0 = t.w * 0.5; t.s1 = lineFoot(t, t.tx - 1); t.s2 = lineFoot(t, Math.floor((t.x + t.w) / TS));
  },
  step: function (t, dt) {
    var want = t.rider ? 1 : 0;
    for (var k = 0; k < 2; k++) { t.v1 += ((want - t.v0) * 420 - t.v1 * (t.rider ? 22 : 7)) * dt * 0.5; t.v0 += t.v1 * dt * 0.5; }
    if (t.v0 > 1.6) { t.v0 = 1.6; t.v1 = Math.min(0, t.v1); } else if (t.v0 < -0.7) { t.v0 = -0.7; t.v1 = Math.max(0, t.v1); }
    if (!t.rider && Math.abs(t.v0) < 0.01 && Math.abs(t.v1) < 0.1) t.v0 = t.v1 = 0;
    if (t.rider) {
      t.n0 = P.x + P.w * 0.5 - t.x;
      // Along it, a creak at every peg or so.
      t.t0 += Math.abs(P.vx) * dt;
      if (t.t0 > TS * 2.5) { t.t0 = 0; thingSfx(t, 'w01.creak'); }
    }
    if (t.t2 > 0) t.t2 -= dt;
    t.t1 += dt;
    if (t.num.tear) lineTear(t, dt);
  },
  respawn: function (t) { if (t.num.tear) lineHang(t); },
  // One tick ahead of him: at the far end the line has to be level before his toe is there, not after.
  surface: function (t, s) {
    s.x0 = t.x; s.x1 = t.x + t.w;
    s.y0 = s.y1 = t.y + (t.rider ? Math.max(0, t.v0) * lineSag(t) * lineShape(t, P.x + P.vx / 45, P.w) : 0);
    s.vx = 0;
    if (t.s0) { if (t.s0 > 0) s.x0 += t.v2; else s.x1 -= t.v2; return s.x1 - s.x0 > 4; }     // what is off its pegs carries nobody
    return true;
  },
  land: function (t, e, speed) {
    if (e !== P) return;
    t.n0 = P.x + P.w * 0.5 - t.x;
    t.v0 = Math.max(0, t.v0); t.v1 = Math.min(11, Math.max(0, speed) / 75); t.t2 = 0.5;
    thingSfx(t, 'w01.creak');
  },
  leave: function (t, e) {
    if (e !== P) return;
    if (P.vy < -200) {                                        // he jumped: the line comes with him
      var k = lineShape(t, P.x, P.w) * Math.min(1, Math.max(0.35, t.v0));
      P.vy = Math.max(P.vy, -TUNE.jumpVel * powerJump() - 60) - t.num.spring * k;
      P.surfT = 0.12;                                         // or the line, snapping back, would catch him from below
      t.v1 = -20 * k; t.t2 = 0.8;
      if (k > 0.4) { thingSfx(t, 'w01.twang'); puff(P.x + P.w * 0.5, t.y + 6, 0, -90, 4, '#fff3d6'); }
    } else t.v1 = -6;
  },
  mail: function (t) { t.t2 = Math.max(t.t2, 0.35); return false; },
  blast: function (t) { t.v1 = -16; t.t2 = 1; },
  draw: function (t, cx, cy) { if (t.s0) lineTorn(t, cx, cy); else lineDraw(t, cx, cy); }
});

// --- tear: it comes off its pegs behind him ---
// s0: 1 from its left end, -1 from its right, 0 it hangs. v2 how much of it is gone, px. n1 how long until the first peg goes.
// A third of a second behind his heels, however fast he is; if he stands about it comes for him; when he is off it, the rest goes at once.
var LINE_LATE = 0.33, LINE_PEG = 32, LINE_BLIND = 1.8;
var LINE_FALL = [];                                          // the washing on its way down: only a picture, and only where there is one
function lineHang(t) { t.s0 = 0; t.v2 = 0; t.n1 = 0; LINE_FALL.length = 0; }
function lineTear(t, dt) {
  if (!t.s0) {
    if (!t.rider || P.x < t.x + 2 || P.x + P.w > t.x + t.w - 2) return;      // a toe over the edge of the roof is not a run
    t.s0 = P.vx < -20 || (P.vx <= 20 && P.x + P.w * 0.5 > t.x + t.w * 0.5) ? -1 : 1; t.v2 = 0; t.n1 = LINE_LATE;
    return;
  }
  if (t.v2 >= t.w) return;
  if (t.n1 > 0) { t.n1 -= dt; return; }
  var heel = t.s0 > 0 ? P.x - t.x : t.x + t.w - P.x - P.w, over = P.x + P.w > t.x && P.x < t.x + t.w && P.y + P.h < t.y + TS * 2;
  var was = Math.floor(t.v2 / LINE_PEG);
  t.v2 = Math.min(t.w, t.v2 + Math.max(over ? 90 : 760, (heel - t.v2) / LINE_LATE) * dt);
  for (var k = was, n = t.v2 >= t.w ? Math.ceil(t.w / LINE_PEG) : Math.floor(t.v2 / LINE_PEG); k < n; k++) {
    var x = t.s0 > 0 ? t.x + k * LINE_PEG : t.x + t.w - (k + 1) * LINE_PEG;
    sfx('w01.peg' + Math.min(11, k), x, t.y); fxChips(x + 16, t.y - 4, 2, k & 1 ? '#f0c070' : '#e07850');
    // Whatever dog stands below has a towel over its head, and sees nothing for a while.
    var dog = null, f, q;
    for (q = 0; q < Foes.n && !dog; q++) { f = Foes.a[q]; if (f.alive && f.kind === FOE_DOG && f.stunT <= 0 && f.x < x + LINE_PEG && f.x + f.w > x && f.y > t.y && f.y < t.y + TS * 7) { dog = f; f.stunT = LINE_BLIND; f.vx = 0; } }
    if (fxOk() && LINE_FALL.length < 48) {
      for (q = t.ty + 1; q < World.h - 1 && !isBlocking(tileAt(Math.floor((x + 16) / TS), q)); q++);
      LINE_FALL.push({ i: t.i, k: x - t.x, at: t.t1, y: t.y + lineSag(t) * lineShape(t, x, 0) * 0.5, floor: q * TS, dog: dog });
    }
  }
  if (t.v2 >= t.w) { sfx('w01.linegone', t.x + t.w * 0.5, t.y); t.v0 = t.v1 = 0; }
}
if (typeof sfxAdd === 'function') {
  // The pegs go up a scale: a run along a whole line is a tune.
  [523, 587, 659, 784, 880, 1046, 1174, 1318, 1568, 1760, 2093, 2349].forEach(function (f, i) {
    sfxAdd('w01.peg' + i, [0.03, 0.2, 0], function (t, B) { hiss('bandpass', 2600 + i * 120, 1500, 5, 0.03, 0.20, t, B); tone('triangle', f, f * 1.01, 0.16, 0.15, t + 0.008, B); tone('sine', f * 2, f * 2, 0.07, 0.05, t + 0.008, B); });
  });
  sfxAdd('w01.linegone', [0.2, 0.6, 0], function (t, B) { tone('triangle', 170, 520, 0.14, 0.22, t, B); hiss('bandpass', 700, 2600, 2, 0.18, 0.16, t, B); for (var i = 0; i < 4; i++) hiss('lowpass', 900 - i * 120, 300, 1, 0.09, 0.16, t + 0.18 + i * 0.09, B); });
}
// The two ends, what still hangs, its loose end curling, and the washing coming down.
function lineTorn(t, cx, cy) {
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, a = t.s0 > 0 ? Math.round(t.v2) : 0, b = t.s0 > 0 ? w : w - Math.round(t.v2), i, j;
  if (sprHas('w01.linepost.pole')) { lineEnd(x, y, t.s1, 0); lineEnd(x + w, y, t.s2, 1); }
  if (b - a > 4) {
    bx.save(); bx.beginPath(); bx.rect(x + a, y - 30, b - a, 150); bx.clip(); lineDraw(t, cx, cy); bx.restore();
    // the loose end of the rope, whipping
    var ex = t.s0 > 0 ? a : b, ey = y + Math.round(lineAt(t, ex)), px = x + ex, d = -t.s0;
    for (i = 0; i < 20; i++) {
      var u = i / 19, qx = px + d * Math.round(Math.sin(u * 2.2) * 15 + Math.sin(t.t1 * 26 + u * 5) * u * 5), qy = ey + Math.round(u * u * 30 + Math.sin(t.t1 * 31 + u * 4) * u * 4);
      thR(W1.ink, qx - 1, qy - 1, 4, 4);
      thR(i & 2 ? W1.ropeHi : W1.rope, qx, qy, 2, 2);
    }
  }
  var clip = sprHas('w01.line') ? SPR.clips['w01.line'] : null, img = clip ? sprTinted(SPR.sheets[clip.file], SPR.tint) : null;
  for (j = LINE_FALL.length - 1; j >= 0; j--) {
    var c = LINE_FALL[j]; if (c.i !== t.i) continue;
    var age = t.t1 - c.at;
    if (age > 3.2 || age < 0) { LINE_FALL.splice(j, 1); continue; }
    if (!img) continue;
    // Up a little as the peg lets go, then down like cloth: from side to side, folding on itself, and it stays where it lands.
    var on = c.dog && c.dog.alive && c.dog.stunT > 0 ? c.dog : null, sag = Math.max(0, age - 0.12), low = (on ? on.y + 14 : c.floor) - cy;
    var fy = c.y - cy - Math.sin(Math.min(1, age * 5) * Math.PI) * 9 + sag * sag * 210 + age * 26, sx = c.k % clip.w, wide = Math.min(LINE_PEG, clip.w - sx);
    var sway = Math.sin(age * 5.4 + c.k) * 20 * Math.min(1, age * 2.4), sq = 0.62 + 0.38 * Math.abs(Math.cos(age * 3.4 + c.k)), px = t.x + c.k + sway, lies = 0;                       // px: in the level, not on the screen
    if (on) px += (on.x + on.w * 0.5 + on.facing * 12 - 16 - px) * Math.min(1, age * 1.7);
    if (fy + (clip.h - 10) * sq > low + (on ? 12 : 0)) { if (!c.down) { c.down = age; c.x = px; } lies = 1; if (!on) px = c.x; sq = on ? 0.86 : 0.3; fy = on ? low - 12 : low - (clip.h - 10) * sq + 1; }
    if (age > 2.7 && (age * 14 & 1)) continue;
    var fall = Math.round((clip.h - 10) * sq);
    for (i = 0; i < fall; i += 4) {
      var bend = lies ? Math.round(Math.sin(i * 0.9 + c.k) * 2 + (on ? Math.sin(age * 16 + i * 0.2) * 1.5 : 0)) : Math.round(Math.sin(age * 9 - i * 0.13) * (2 + i * 0.12));
      bx.drawImage(img, clip.x + sx, clip.y + 10 + Math.min(clip.h - 14, Math.floor(i / sq)), wide, 4, Math.round(px - cx) + bend, Math.round(fy) + i, wide, 4);
    }
  }
}
// How low the line is drawn at a place along it, as lineDraw has it.
function lineAt(t, i) {
  var w = t.w, c = Math.max(6, Math.min(w - 6, t.n0)), on = t.rider, a = i < c ? i / c : (w - i) / (w - c), u = i / w;
  return on ? (t.sf.y0 - t.y) * (a * 0.75 + a * (2 - a) * 0.25) : t.v0 * lineSag(t) * 0.8 * 4 * u * (1 - u);
}

// How far down the ground is under an end, px; 0 when there is a wall to hang from.
function lineFoot(t, tx) {
  if (isBlocking(tileAt(tx, t.ty)) || isBlocking(tileAt(tx, t.ty - 1))) return 0;
  for (var r = t.ty; r < Math.min(World.h, t.ty + 24); r++) if (isBlocking(tileAt(tx, r)) || tileAt(tx, r) === ONEWAY) return (r - t.ty) * TS;
  return 0;
}

sprAdd([
  { sheet: 'w01-linepost.png', clip: 'w01.linepost.head', w: 24, h: 24, x: 0, y: 0, frames: 1 }, { sheet: 'w01-linepost.png', clip: 'w01.linepost.pole', w: 24, h: 48, x: 0, y: 26, frames: 1 },
  { sheet: 'w01-linepost.png', clip: 'w01.linepost.foot', w: 24, h: 14, x: 0, y: 76, frames: 1 }, { sheet: 'w01-linepost.png', clip: 'w01.linepost.bracket', w: 18, h: 20, x: 28, y: 0, frames: 1 }
]);
// What an end hangs on: x where the line ends, y where it runs. down px to the ground: a pole of its own; 0: a bracket on the wall. right: the right end.
function lineEnd(x, y, down, right) {
  if (!down) { thPic('w01.linepost.bracket', 0, right ? x - 15 : x - 3, y - 5, !!right); return; }
  var px = right ? x - 9 : x - 15, foot = y + down - 14;
  bx.save(); bx.beginPath(); bx.rect(px, y + 10, 24, Math.max(0, foot - y - 10)); bx.clip();
  for (var q = y + 10; q < foot; q += 48) thPic('w01.linepost.pole', 0, px, q);
  bx.restore();
  thPic('w01.linepost.foot', 0, px, foot); thPic('w01.linepost.head', 0, px, y - 14);
}

// The painted line, in strips two pixels wide, each as low as the line is there.
function lineDraw(t, cx, cy) {
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, i, e, q;
  for (e = 0; e < 2; e++) {
    var down = e ? t.s2 : t.s1; q = e ? x + w : x - 6;
    if (sprHas('w01.linepost.pole')) { lineEnd(e ? x + w : x, y, down, e); continue; }
    if (down) {                                               // a pole of its own
      thR(W1.ink, q - 1, y - 10, 8, down + 10); thR(W1.post, q + 1, y - 8, 4, down + 8); thR(W1.postHi, q + 1, y - 8, 1, down + 8);
      thR(W1.ink, q - 5, y - 6, 16, 6); thR(W1.postLo, q - 3, y - 4, 12, 2);
      thR(W1.ink, q - 4, y + down - 8, 14, 8); thR(W1.postLo, q - 2, y + down - 6, 10, 6);
    } else { thR(W1.ink, e ? x + w - 6 : x - 4, y - 5, 10, 12); thR(W1.post, e ? x + w - 4 : x - 2, y - 3, 6, 8); thR(W1.postHi, e ? x + w - 4 : x - 2, y - 3, 6, 2); }
  }
  var on = t.rider, c = Math.max(6, Math.min(w - 6, t.n0)), deep = t.v0 * lineSag(t) * (on ? lineShape(t, P.x, P.w) : 0.8);
  if (on) { deep = t.sf.y0 - t.y; }
  var clip = sprHas('w01.line') ? SPR.clips['w01.line'] : null, img = clip ? sprTinted(SPR.sheets[clip.file], SPR.tint) : null;
  var top = clip ? Math.round(clip.h * 0.25) : 0, lift = clip ? Math.round(clip.h * 0.15) : 0, r0 = 0, ry = 1e9, rs = 0;     // the run being gathered: where it began, how low, how the towels hang
  for (i = 0; i <= w; i += 2) {
    // Straight-ish to him from both ends, with a little curve of its own; free, one round bow.
    var a = i < c ? i / c : (w - i) / (w - c), u = i / w, b = on ? deep * (a * 0.75 + a * (2 - a) * 0.25) : deep * 4 * u * (1 - u);
    var yy = y + Math.round(b), sx = i % (clip ? clip.w : 96);
    if (img) {
      // The towels swing a little after the rope does.
      var sway = Math.min(0, t.t2 > 0 ? Math.round(Math.sin(t.t1 * 22 + i * 0.12) * t.t2 * 5) : Math.round(Math.sin(t.t1 * 1.7 + i * 0.03)));
      if (i < w && yy === ry && sway === rs && sx) continue;
      if (i > r0) {
        var rx = r0 % clip.w, rw = i - r0;
        bx.drawImage(img, clip.x + rx, clip.y, rw, top, x + r0, ry - lift, rw, top);
        bx.drawImage(img, clip.x + rx, clip.y + top, rw, clip.h - top, x + r0, ry - lift + top + rs, rw, clip.h - top);
      }
      r0 = i; ry = yy; rs = sway;
    } else if (i < w) {
      thR(W1.ink, x + i, yy - 1, 2, 4); thR(W1.ropeHi, x + i, yy, 2, 1); thR(W1.rope, x + i, yy + 1, 2, 1);
      if (sx % 40 > 8 && sx % 40 < 34) { thR(['#c0b8b8', '#6898b8', '#b8644c'][Math.floor(i / 40) % 3], x + i, yy + 3, 2, 18); thR(W1.ink, x + i, yy + 21, 2, 2); }
    }
  }
}

// --- the great roller door ----------------------------------------------------
// s0: 0 open and waiting, 1 the lamp and the bell, 2 coming down, 3 shut, 4 going up again.
// v0 how many px of door are out; s1 the side he was last on; s2 the side he started from.
var ROLLER_ROLL = 26;                  // what is always out: the drum's box and the foot under it
var TH_ROLLER = thingKind({
  id: 'roller', name: 'Great roller door', w: 3, h: 8, stretch: 'xy',
  tip: 'Comes down slowly from the moment he is near, and stops for nothing. Its box is the whole opening, down to the floor. Under it he is pushed back out, never hurt. With a link it waits for that instead.',
  props: {
    near: { def: 22, min: 2, max: 80, step: 1, name: 'Starts when he is this near (tiles)' },
    secs: { def: 5, min: 0.8, max: 30, step: 0.1, name: 'Takes this long to come down (s)' },
    back: { def: 3, min: 0, max: 30, step: 0.5, name: 'Goes up again for him after (s, 0 is never)' }
  },
  reset: function (t) { t.v0 = ROLLER_ROLL; t.s1 = t.s2 = -1; t.n0 = 0; rollerCells(t); },
  signal: function (t, on) { if (on && t.s0 === 0) rollerStart(t); else if (!on && t.s0 === 3) t.s0 = 4; },
  // Back at a checkpoint on the near side of it, he gets the whole run again. One he has already beaten stays shut.
  respawn: function (t) {
    if ((P.x + P.w * 0.5 < t.x + t.w * 0.5 ? -1 : 1) !== t.s2 && t.s0 === 3) return;
    t.s0 = 0; t.t0 = 0; t.v0 = ROLLER_ROLL; rollerCells(t);
  },
  step: function (t, dt) {
    var mid = t.x + t.w * 0.5, px = P.x + P.w * 0.5, far = Math.max(0, t.x - px, px - t.x - t.w);
    if (P.x + P.w <= t.x || P.x >= t.x + t.w) t.s1 = px < mid ? -1 : 1;
    if (t.s0 === 0) {
      if (!t.link && far < t.num.near * TS && P.y < t.y + t.h + TS * 3 && P.y + P.h > t.y - TS * 6) rollerStart(t);
    } else if (t.s0 === 1) {
      t.t0 -= dt;
      if (t.t0 <= 0) { t.s0 = 2; t.t1 = 0; }
    } else if (t.s0 === 2) {
      t.v0 = Math.min(t.h, t.v0 + (t.h - ROLLER_ROLL) / t.num.secs * dt);
      t.t1 -= dt;
      if (t.t1 <= 0) { t.t1 = 0.27; rollerSfx(t, 'w01.roller'); }
      if (rollerPush(t, dt)) t.v0 = Math.min(t.v0, Math.max(ROLLER_ROLL, P.y - t.y + 4));     // nowhere to put him: it waits
      if (t.v0 >= t.h) {
        t.s0 = 3; t.t0 = t.num.back;
        rollerSfx(t, 'w01.slam'); feelShake(0.5);
        for (var i = 0; i < 2; i++) { fxCloud(i ? t.x + t.w : t.x, t.y + t.h - 4, i ? 1 : -1, 5, W1.dust); puff(i ? t.x + t.w : t.x, t.y + t.h, i ? 90 : -90, -30, 4, W1.dust); }
      }
    } else if (t.s0 === 3) {
      rollerPush(t, dt);
      // Bent down in the middle of it, with the shut rows on both sides: it goes up again.
      if (P.x + P.w > t.x + 1 && P.x < t.x + t.w - 1 && P.y + P.h > t.y && P.y < t.y + t.h - 1) { t.s0 = 4; t.t1 = 0; }
      else if (t.num.back > 0 && t.s1 === t.s2) { t.t0 -= dt; if (t.t0 <= 0) { t.s0 = 4; t.t1 = 0; } } else t.t0 = t.num.back;
    } else {
      t.v0 = Math.max(ROLLER_ROLL, t.v0 - TS * 5 * dt); t.t1 -= dt;
      if (t.t1 <= 0) { t.t1 = 0.22; rollerSfx(t, 'w01.roller'); }
      if (t.v0 <= ROLLER_ROLL) t.s0 = 0;
    }
    if (t.t2 > 0) t.t2 -= dt;
    rollerCells(t);
  },
  mail: function (t, m) {
    if (m.y > t.y + t.v0) return false;
    t.t2 = 0.12; sfx('w01.clang', m.x, m.y); puff(m.x, m.y, m.vx > 0 ? -80 : 80, -40, 4, W1.steelHi);
    return true;
  },
  draw: rollerDraw
});

function rollerStart(t) {
  t.s0 = 1; t.t0 = 0.5;
  if (!t.n0) t.n0 = t.s2 = t.s1;      // the side he came from the first time: if it starts again while he runs out under it, that side is still the one to open for
  rollerSfx(t, 'switch');
}
// Heard from further off than it could be: as if from the edge of the picture, on its own side.
function rollerSfx(t, name) {
  var dx = t.x + t.w * 0.5 - P.x, m = TS * 9;
  sfx(name, P.x + Math.max(-m, Math.min(m, dx)), t.y + t.h * 0.5);
}

// The tiles it blocks: every row that is quite covered. The part of a row under that is rollerPush's.
function rollerCells(t) {
  var rows = t.h / TS, cols = t.w / TS, r, c;
  for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
    var on = (r + 1) * TS <= t.v0 + 6, was = tileAt(t.tx + c, t.ty + r) === SHUT;
    if (on && !was && !thingClear(t.x + c * TS, t.y + r * TS, TS, TS)) continue;
    if (on !== was) thingSolid(t.tx + c, t.ty + r, on);
  }
}

// Whoever has the door on his head goes out sideways. True if there is no way out for the player.
function rollerPush(t, dt) {
  var foot = t.y + t.v0, stuck = rollerPushOne(t, P, t.s1, foot, dt);
  if (stuck) { t.s1 = -t.s1; if (!rollerPushOne(t, P, t.s1, foot, dt)) stuck = false; }
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (f.alive && !f.def.boss) rollerPushOne(t, f, f.x + f.w * 0.5 < t.x + t.w * 0.5 ? -1 : 1, foot, dt);
  }
  return stuck;
}
function rollerPushOne(t, e, side, foot, dt) {
  if (e.x + e.w <= t.x || e.x >= t.x + t.w || e.y >= foot - 1 || e.y + e.h <= t.y) return false;
  var deep = foot - e.y;
  // In the air under it, its foot is a ceiling.
  if (!e.grounded && deep < 18 && !blockedBox(e.x, foot, e.w, e.h)) { e.y = foot; if (e.vy < 30) e.vy = 30; if (e === P) P.cut = true; return false; }
  var out = side < 0 ? t.x - e.w - e.x : t.x + t.w - e.x, go = Math.abs(out) < 12 ? out : side * Math.min(Math.abs(out), 460 * dt);
  var x = e.x, vy = e.vy;
  if (e === P && P.ride) playerUnride();
  moveEntity(e, go, 0); e.vy = vy;
  if (e.vx * side < 40) e.vx = side * 40;
  if (e === P && t.t2 <= 0) { t.t2 = 0.2; rollerSfx(t, 'w01.clang'); fxDust(P.x + P.w * 0.5, P.y + P.h, -side, 3, W1.dust); }
  return Math.abs(e.x - x) < 0.5 && Math.abs(out) > 1;
}

sprAdd([
  { sheet: 'w01-rollerbox.png', clip: 'w01.rollerbox', w: 140, h: 32, x: 0, y: 0, frames: 1 }, { sheet: 'w01-rollerbox.png', clip: 'w01.rollerrail', w: 12, h: 64, x: 142, y: 0, frames: 1 },
  { sheet: 'w01-rollerbox.png', clip: 'w01.rollershoe', w: 16, h: 12, x: 156, y: 0, frames: 1 }, { sheet: 'w01-rollerbox.png', clip: 'w01.rollerchain', w: 6, h: 32, x: 176, y: 0, frames: 1 }
]);
function rollerRails(t, x, y, w) {
  var i, q, long = 112, run = Math.round(t.v0) & 7;
  bx.save(); bx.beginPath(); bx.rect(x - 4, y, w + 8, t.h - 2); bx.clip();
  for (i = 0; i < 2; i++) for (q = y; q < y + t.h; q += 64) thPic('w01.rollerrail', 0, i ? x + w - 10 : x - 2, q);
  bx.restore();
  for (i = 0; i < 2; i++) thPic('w01.rollershoe', 0, i ? x + w - 12 : x - 4, y + t.h - 12);
  // the chain it is wound by, where there is room for one: it runs while the door does
  if (isBlocking(tileAt(t.tx + Math.round(t.w / TS), t.ty + 2))) return;
  bx.save(); bx.beginPath(); bx.rect(x + w + 1, y + 8, 14, long); bx.clip();
  for (i = 0; i < 2; i++) for (q = y - 8; q < y + long + 8; q += 32) thPic('w01.rollerchain', 0, x + w + (i ? 9 : 2), q + (i ? run : -run));
  bx.restore();
  thR(W1.ink, x + w + 3, y + 8 + long, 12, 2); thR(W1.steelLo, x + w + 4, y + 7 + long, 10, 2); thR(W1.steelHi, x + w + 4, y + 7 + long, 5, 1);
}
function rollerFrame(t, x, y, w) {
  var live = t.s0 === 1 || t.s0 === 2 || t.s0 === 4, beat = live && (Math.floor(Things.now * 5) & 1), i, k, r, j = y + 12, turn = Math.floor(Things.now * 15) % 4;
  sprStretch(bx, 'w01.rollerbox', 0, x - 8, y - 18, w + 16, 34, 34);
  for (i = 0; i < 2; i++) {
    k = i ? x + w - 13 : x + 1;                              // a beacon under each cheek: a cap, a dome of glass, and a mirror that goes round in it
    if (live) for (r = 0; r < 4; r++) { bx.globalAlpha = beat ? 0.15 : 0.07; thR(W1.amber, k - 13 + r * 4, j - 9 + r * 2 + (r === 0 ? 5 : 0), 38 - r * 8, 30 - r * 4 - (r === 0 ? 10 : 0)); }
    bx.globalAlpha = 1;
    thR(W1.ink, k - 1, j - 1, 14, 5); thR('#4a586c', k, j, 12, 3); thR('#8698a6', k, j, 12, 1);
    thR(W1.ink, k, j + 3, 12, 9); thR(W1.ink, k + 2, j + 12, 8, 1);
    thR(live ? W1.amber : '#6c3818', k + 1, j + 4, 10, 7); thR(live ? '#c87820' : '#4c2818', k + 1, j + 9, 10, 2); thR(live ? '#c87820' : '#4c2818', k + 9, j + 4, 2, 7);
    if (live) { r = [1, 3, 6, 3][turn]; thR(W1.amberHi, k + r, j + 4, 4, 6); thR('#ffffff', k + r + 1, j + 5, 2, 4); } else { thR('#a45c28', k + 2, j + 5, 2, 4); thR('#d89c58', k + 2, j + 5, 1, 2); }
  }
}

function rollerDraw(t, cx, cy) {
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, hang = Math.round(t.v0), i, k;
  var c = sprHas('w01.roller') ? SPR.clips['w01.roller'] : null, f = sprHas('w01.rollerfoot') ? SPR.clips['w01.rollerfoot'] : null;
  var shiver = t.s0 === 2 ? Math.floor(t.t1 * 22) & 1 : t.t2 > 0.05 && t.s0 !== 0 ? 1 : 0, fh = f ? f.h : 20;
  var full = sprHas('w01.rollerbox');
  // the two rails, always there: an open door is still a doorway
  if (!full) for (i = 0; i < 2; i++) { k = i ? x + w - 8 : x; thR(W1.ink, k, y, 8, t.h); thR(W1.steelLo, k + 2, y, 4, t.h); thR(W1.steelHi, k + (i ? 2 : 4), y, 1, t.h); }
  bx.save(); bx.beginPath(); bx.rect(x + 4, y, w - 8, hang); bx.clip();
  var ch = c ? c.h : 32, cw = c ? c.w : 96;
  for (var yy = y + hang - fh - ch; yy > y - ch; yy -= ch) for (var xx = x; xx < x + w; xx += cw) {
    if (c) sprDraw(bx, 'w01.roller', 0, xx + c.ox + shiver, yy + c.oy, false);
    else { thR(W1.steel, xx, yy, cw, ch); for (k = 0; k < ch; k += 8) { thR(W1.steelHi, xx, yy + k, cw, 2); thR(W1.steelDk, xx, yy + k + 6, cw, 2); } }
  }
  // the light falls on it from above, so it is a big round-ribbed thing and not a wall
  thR('rgba(20,16,34,0.35)', x + 4, y, w - 8, 34); thR('rgba(20,16,34,0.18)', x + 4, y + 34, w - 8, 20);
  bx.restore();
  if (full) rollerRails(t, x, y, w);
  for (xx = x; xx < x + w; xx += cw) {
    if (f) {
      bx.save(); bx.beginPath(); bx.rect(x, y, w, t.h); bx.clip();
      sprDraw(bx, 'w01.rollerfoot', 0, xx + f.ox + shiver, y + hang - fh + f.oy, false); bx.restore();
    } else { thR(W1.ink, xx, y + hang - 20, cw, 20); for (k = 0; k < cw; k += 16) thR(W1.amber, xx + k + 2, y + hang - 16, 8, 10); }
  }
  if (full) { rollerFrame(t, x, y, w); return; }
  // the box it rolls out of, with a lamp at either end that turns while it moves
  thR(W1.ink, x - 6, y - 14, w + 12, 26); thR(W1.steel, x - 4, y - 12, w + 8, 22); thR(W1.steelHi, x - 4, y - 12, w + 8, 3); thR(W1.steelLo, x - 4, y + 4, w + 8, 6);
  for (k = 10; k < w; k += 28) { thR(W1.steelDk, x + k, y - 4, 4, 4); thR(W1.steelHi, x + k, y - 4, 4, 1); }
  var live = t.s0 === 1 || t.s0 === 2 || t.s0 === 4, beat = live && (Math.floor(Things.now * 5) & 1);
  for (i = 0; i < 2; i++) {
    k = i ? x + w - 14 : x + 2;
    if (live) { bx.globalAlpha = beat ? 0.30 : 0.14; thR(W1.amber, k - 12, y + 2, 36, 28); thR(W1.amber, k - 6, y - 4, 24, 40); bx.globalAlpha = 1; }
    thR(W1.ink, k, y + 8, 12, 12); thR(live ? beat ? W1.amberHi : W1.amber : W1.amberLo, k + 2, y + 10, 8, 8); thR(live ? '#ffffff' : W1.amber, k + 3, y + 11, 3, 2);
  }
}

// --- the loading door -----------------------------------------------------------
// Shut, it is wall. When his truck comes for him at the end (js/stage.js) it goes up, and behind it is the yard at night: whatever drives
// through there comes from somewhere. Its box is the whole opening; nothing else opens it.
sprAdd([{ sheet: 'w01-yard.png', clip: 'w01.yard', w: 192, h: 256, frames: 1 }]);
var TH_DOCK = thingKind({
  id: 'dock', name: 'Loading door', w: 6, h: 8, stretch: 'xy',
  tip: 'A shut steel door in the wall of a boss\'s room, a wall like any other. It goes up by itself when the truck comes for him. Put it where the truck drives in, its foot on the floor.',
  reset: function (t) { t.v0 = t.h; t.v1 = 0; t.s0 = 3; rollerCells(t); },
  step: function (t, dt) {
    if (Stage.phase < ST_OUTRO_DRIVE || t.v0 <= ROLLER_ROLL) return;
    if (t.s0 !== 4) { t.s0 = 4; t.t1 = 0; }
    t.t1 -= dt; if (t.t1 <= 0) { t.t1 = 0.22; rollerSfx(t, 'w01.roller'); }
    t.v0 = Math.max(ROLLER_ROLL, t.v0 - TS * 30 * dt);
    if (t.v0 <= ROLLER_ROLL) t.s0 = 0;
  },
  mail: function (t, m) { t.t2 = 0.12; sfx('w01.clang', m.x, m.y); puff(m.x, m.y, m.vx > 0 ? -80 : 80, -40, 4, W1.steelHi); return true; },
  drawBack: function (t, cx, cy) {
    if (t.v0 >= t.h || t.x > cx + view.w || t.x + t.w < cx) return;
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, h = t.h, i;
    if (sprHas('w01.yard')) {                                // its road on the floor, side by side as wide as the opening is
      bx.save(); bx.beginPath(); bx.rect(x, y, w, h); bx.clip(); thR('#1c2850', x, y, w, h);
      for (i = 0; i < w; i += 192) thPic('w01.yard', 0, x + i, y + h - 256); bx.restore(); return;
    }
    thR('#141c38', x, y, w, h); thR('#1c2848', x, y + h * 0.4, w, h * 0.6); thR('#26365c', x, y + h * 0.7, w, h * 0.3);
    for (i = 0; i < 9; i++) thR(i % 3 ? '#8ca0c8' : '#e8f0ff', x + (i * 53 + 17) % (w - 4), y + 30 + (i * 37) % (h * 0.4 | 0), 2, 2);
    thR('#0e1428', x, y + h - 54, w, 40); for (i = 0; i < w; i += 14) thR('#1a2440', x + i, y + h - 60, 8, 46);      // the yard fence
    thR('#3a4258', x, y + h - 14, w, 14); thR('#56607c', x, y + h - 14, w, 2);
  },
  draw: rollerDraw
});

// --- the loaded shelf -----------------------------------------------------------
// A row of taped boxes on two flaps. It is a floor for whoever is on it and a ceiling for whoever is under it, until ONE letter, from
// below or from above, or a blast, or its link: then it tips, the boxes go down, whatever they land on has had it, and the next
// loaded shelf under them tips as well. Never hurts him. Back at a checkpoint it is loaded again.
// s0: 0 loaded, 1 the latch has gone (t0), 2 open. v0 how far the boxes have come (px, -1 gone), v1 their speed, n0 how far the flaps have swung.
var SHELF_EDGE = 13;                   // a letter stops at the boxes, so its box is that much bigger than they are (a letter flies 11.4 px a tick)
var TH_SHELF = thingKind({
  id: 'shelf', name: 'Loaded shelf', w: 4, h: 1, stretch: 'x', link: 0,
  tip: 'A row of parcels on two flaps: a floor from above, a ceiling from below. One letter tips it. The parcels flatten the enemies under it and tip the next loaded shelf they fall on. They never hurt him. Give each one a link number of its own, or the number of a bell.',
  props: { weight: { def: 3, min: 0, max: 12, step: 1, name: 'What the parcels do to an enemy (hits)' },
    hold: { def: 0, min: 0, max: 4, step: 0.05, name: 'A worn latch: goes this long after he steps on it (s, 0 is never)' } },
  reset: function (t) {
    t.x = t.px = t.homeX - SHELF_EDGE; t.y = t.py = t.homeY - SHELF_EDGE;
    t.w = (t.spec.w || 4) * TS + SHELF_EDGE * 2; t.h = TS + SHELF_EDGE * 2;
    t.s0 = 0; t.v0 = t.v1 = t.n0 = t.t1 = 0; t.on = false; shelfCells(t, true);
  },
  respawn: function (t) { if (t.s0 && thingClear(t.homeX, t.homeY, t.w - SHELF_EDGE * 2, TS)) t.def.reset(t); },
  aim: function (t) { return t.s0 === 0; },                 // the gate's players see the lamp
  signal: function (t, on) { if (on) shelfTip(t); },
  mail: function (t) { if (t.s0) return false; shelfTip(t); return true; },
  blast: function (t) { shelfTip(t); },
  step: function (t, dt) {
    var i, f;
    if (t.s0 === 0) { shelfStruck(t, dt); return; }
    if (t.s0 === 1) {
      t.t0 -= dt; if (t.t0 > 0) return;
      t.s0 = 2; shelfCells(t, false); rollerSfx(t, 'w01.clang');
      for (i = 0; i < Foes.n; i++) { f = Foes.a[i]; if (f.alive && !f.def.boss && t.num.weight > 0 && Math.abs(f.y + f.h - t.homeY) < 5 && shelfOver(t, f)) foeHurt(f, t.num.weight, f.facing, 'blast'); }
    }
    t.n0 = Math.min(1, t.n0 + dt * 7);
    if (t.v0 < 0) return;
    t.v1 = Math.min(900, t.v1 + 2600 * dt);
    var x = t.homeX, w = t.w - SHELF_EDGE * 2, was = t.homeY + t.v0 + TS, k; t.v0 += t.v1 * dt;
    var foot = t.homeY + t.v0 + TS;
    for (i = 0; i < Foes.n; i++) {
      f = Foes.a[i];
      if (!f.alive || f.def.boss || t.num.weight <= 0 || f.x + f.w <= x + 4 || f.x >= x + w - 4 || foot < f.y || was > f.y + Math.max(14, t.v1 * dt)) continue;
      foeHurt(f, t.num.weight, f.facing, 'blast');
      fxPaper(f.x + f.w * 0.5, f.y, 0, 3);
    }
    for (i = 0; i < Things.n; i++) {
      var u = Things.a[i];
      if (u !== t && u.kind === t.kind && u.s0 === 0 && u.homeY >= was - 2 && u.homeY <= foot && u.homeX < x + w && u.homeX + u.w - SHELF_EDGE * 2 > x) shelfTip(u);
    }
    var land = 0, cols = w / TS, row = Math.floor(foot / TS);
    for (k = 0; k < cols; k++) if (isBlocking(tileAt(t.tx + k, row))) land++;
    if (land * 2 >= cols || foot > World.py) {
      t.v0 = -1;
      sfx('blockBreak', x + w * 0.5, row * TS); feelShake(0.2);
      for (k = 0; k < cols; k++) { fxDust(x + k * TS + 16, row * TS, k * 2 < cols ? -1 : 1, 1, W1.dust); fxChips(x + k * TS + 16, row * TS - 10, 3, '#d0a068'); }
      fxPaper(x + w * 0.5, row * TS - 16, 0, 5);
    }
  },
  draw: shelfDraw
});
function shelfCells(t, on) { for (var c = 0, n = (t.w - SHELF_EDGE * 2) / TS; c < n; c++) thingSolid(t.tx + c, t.ty, on); }
function shelfOver(t, e) { return e.x + e.w > t.homeX + 4 && e.x < t.homeX + t.w - SHELF_EDGE * 2 - 4; }
// What else tips it: something that dives on to it, somebody else's letter, and a letter he bends down to post in it while he stands on it.
function shelfStruck(t, dt) {
  if (t.num.hold > 0) {
    var on = P.grounded && Math.abs(P.y + P.h - t.homeY) < 4 && shelfOver(t, P);
    if (on && t.t1 === 0) thingSfx(t, 'w01.creak');
    if (on || t.t1 > 0) { t.t1 += dt; if (t.t1 > t.num.hold) { shelfTip(t); return; } }
  }
  var i, q, throwing = P.fxTossAnim; t.n1 = t.v2; t.v2 = throwing;
  if (P.crouch && P.grounded && throwing > t.n1 && Math.abs(P.y + P.h - t.homeY) < 4 && shelfOver(t, P)) { shelfTip(t); return; }
  for (i = 0; i < Foes.n; i++) { q = Foes.a[i]; if (q.alive && q.def.flies && q.awake && shelfOver(t, q) && q.y + q.h > t.homeY - 8 && q.y < t.homeY && (q.vy > 200 || q.hitY === 1)) { shelfTip(t); return; } }
  for (i = 0; i < Shots.n; i++) { q = Shots.a[i]; if (q.x > t.x && q.x < t.x + t.w && q.y > t.y && q.y < t.y + t.h) { shelfTip(t); return; } }
}
function shelfTip(t) {
  if (t.s0) return;
  t.s0 = 1; t.t0 = 0.1; t.on = true;
  thingSfx(t, 'switch'); fxDust(t.homeX + t.w * 0.5 - SHELF_EDGE, t.homeY + TS, 0, 3, W1.dust);
}
sprAdd([
  { sheet: 'w01-shelf.png', clip: 'w01.shelf.tray', w: 140, h: 14, x: 0, y: 0, frames: 1 }, { sheet: 'w01-shelf.png', clip: 'w01.shelf.latch', w: 26, h: 20, x: 142, y: 0, frames: 1 },
  { sheet: 'w01-shelf.png', clip: 'w01.shelf.flap', w: 12, h: 62, x: 172, y: 0, frames: 1 }
]);
function shelfDraw(t, cx, cy) {
  var x = Math.round(t.homeX - cx), y = Math.round(t.homeY - cy), w = t.w - SHELF_EDGE * 2, n = w / TS, k, i;
  var c = sprHas('w01.box') ? SPR.clips['w01.box'] : null, wob = t.s0 === 1 ? (Math.floor(t.t0 * 60) & 1) * 4 - 2 : t.t1 > 0 && t.s0 === 0 ? (Math.floor(t.t1 * 40) & 1) * 2 - 1 : 0;
  var lamp = t.num.hold > 0 ? (Math.floor(Things.now * 6) & 1 ? '#e2564e' : '#7c2c34') : W1.amber;       // a worn latch blinks red
  if (t.v0 >= 0) for (k = 0; k < n; k++) {
    var side = k * 2 + 1 - n, late = Math.abs((k * 5 + t.tx) % 3) * 3, dy = Math.max(0, t.v0 - late), turn = t.s0 === 2 ? Math.max(-0.7, Math.min(0.7, side * t.v0 / 420 + ((k * 7 + t.tx) % 5 - 2) * t.v0 / 700)) : 0;
    bx.save(); bx.translate(x + k * TS + 16 + wob, Math.round(y + dy) + 16); if (turn) bx.rotate(turn);
    if (c) sprDraw(bx, 'w01.box', (k * 3 + t.tx) % c.frames, 0, 16, false); else { thR(W1.ink, -16, -16, 32, 32); thR('#d0a068', -14, -14, 28, 28); }
    bx.restore();
  }
  // the two flaps under them, held by a latch with an amber lamp: that is what to look for
  var half = w / 2, len = Math.min(half, 60);
  if (sprHas('w01.shelf.tray')) {
    if (t.s0 < 2 || t.n0 < 0.35) {
      var lx = x + half - 13, go = t.s0 > 0, worn = t.num.hold > 0, hot = !worn || (Math.floor(Things.now * 6) & 1) === 1;
      sprStretch(bx, 'w01.shelf.tray', 0, x - 7, y + 24, w + 14, 14, 14);
      thPic('w01.shelf.latch', 0, lx, y + 22);
      thR(go ? '#1c6a44' : worn ? '#7c1c28' : '#b87424', lx + 8, y + 29, 10, 6); thR(go ? '#5cd884' : worn ? hot ? '#e2564e' : '#9c343c' : '#f0a030', lx + 8, y + 29, 9, 5);
      thR(go ? '#c0ffc8' : worn ? hot ? '#ffb0a0' : '#c45c54' : '#ffe08a', lx + 9, y + 30, 5, 2); thR('#ffffff', lx + 9, y + 30, 2, 1);
      bx.globalAlpha = hot || go ? 0.2 : 0.08; thR(go ? '#8ff0a0' : worn ? '#ff6a50' : W1.amber, lx + 2, y + 26, 22, 12); bx.globalAlpha = 1;
    } else for (i = 0; i < 2; i++) {
      bx.save(); bx.beginPath(); bx.rect(x - 8, y + 26, w + 16, len + 4); bx.clip(); thPic('w01.shelf.flap', 0, i ? x + w - 9 : x - 3, y + 30 + len - 62); bx.restore();
      bx.save(); bx.beginPath(); bx.rect(i ? x + w - 7 : x - 7, y + 24, 14, 14); bx.clip(); sprStretch(bx, 'w01.shelf.tray', 0, x - 7, y + 24, w + 14, 14, 14); bx.restore();
    }
    return;
  }
  if (t.s0 < 2 || t.n0 < 0.35) {
    thR(W1.ink, x - 2, y + 28, w + 4, 8); thR(W1.steelHi, x, y + 30, w, 2); thR(W1.steelLo, x, y + 32, w, 2);
    thR(W1.ink, x + half - 9, y + 25, 18, 14); thR(t.s0 ? '#8ff0a0' : lamp, x + half - 7, y + 27, 14, 10); thR(t.num.hold > 0 ? '#ffb0a0' : W1.amberHi, x + half - 5, y + 29, 5, 3);
  } else for (i = 0; i < 2; i++) { k = i ? x + w - 6 : x; thR(W1.ink, k - 1, y + 28, 8, len + 2); thR(W1.steel, k + 1, y + 30, 4, len - 2); thR(W1.steelHi, k + 1, y + 30, 1, len - 2); }
  for (i = 0; i < 2; i++) { k = i ? x + w - 6 : x - 4; thR(W1.ink, k, y + 26, 10, 10); thR(W1.steelHi, k + 2, y + 28, 6, 6); }
}

// --- the pack ------------------------------------------------------------------
// PACK DOG: on the ground with him it is the dog he knows. When he is over its head it runs along underneath with the others, each in its own
// place, and barks; and if he dawdles up there it crouches (0.8 s) and snaps upwards. What gives way under him, the middle of a
// washing line, hangs low enough for that; a roof, a post or a rail four tiles up does not.
// s0: 0 running, 1 crouching, 2 in the air after him. n0 its place under him, px.
function stepPackDog(f, dt) {
  var n = f.num, id = (f.homeX / TS) | 0, px = P.x + P.w * 0.5, ex = f.x + f.w * 0.5, up = f.y + f.h - P.y - P.h > TS * 1.4;
  if (f.s0 === 0 && !up) { stepDog(f, dt); return; }
  if (f.vt > 0) f.vt -= dt;
  if (f.t1 > 0) f.t1 -= dt;
  f.t2 = Math.abs(P.vx) < 150 && P.grounded ? f.t2 + dt : 0;                 // how long he has been dawdling
  if (!f.seen && Math.abs(px - ex) < n.see && hasLineOfSight(ex, f.y + 8, px, P.y + P.h * 0.5)) { f.seen = true; f.vt = 0; }
  if (f.seen && Math.abs(px - ex) > TS * 34) f.seen = false;
  if (f.s0 === 1) {
    if (f.grounded) f.vx = 0;
    if (!foeTell(f, n.tell)) { f.s0 = 2; f.vy = -n.snap; f.vx = Math.max(-150, Math.min(150, (px - ex) * 2.2)); f.grounded = false; f.t1 = n.rest; foeSound(f, 'dogSnap'); }
  } else if (f.grounded) {
    f.s0 = 0; f.vx = 0;
    if (f.seen && f.hurtT <= 0) {
      if (f.vt <= 0) { foeSound(f, 'dogBark'); f.vt = 1.2 + (id % 4) * 0.35; }
      var place = px + (1.5 - (id % 7) * 1.25) * TS, d = place - ex, a = Math.abs(d);
      f.t0 -= dt;
      if (Math.abs(px - ex) < TS * 1.7 && f.t2 > 0.3 && f.t1 <= 0) { f.s0 = 1; f.facing = px >= ex ? 1 : -1; }
      else if (f.t0 <= 0) {
        if (a > TS * 0.7) { f.facing = d > 0 ? 1 : -1; f.vx = f.facing * Math.min(n.speed, 190 + a * 1.6); f.vy = -n.up; f.t0 = 0.04; }
        else { f.facing = px >= ex ? 1 : -1; f.vy = -210; f.t0 = 0.16; }
      }
    }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
foeVariant(FOE_DOG, 'pack', {
  name: 'PACK DOG', num: { tell: 0.8, speed: 640, up: 330, snap: 660, rest: 1.3, see: 640 },
  revive: function (f) { f.s0 = 0; f.t0 = 0; f.t1 = 0; f.t2 = 0; f.vt = 0; },
  step: stepPackDog
});

// --- what answers a letter ------------------------------------------------------
// The lost property and the furniture of the depot. A letter that flies past gives it a knock (and flies on, so nothing that matters is
// ever shielded by it): it jumps, rocks or shivers, and has something to say. Never in the way, never a prize, never needed.
// t0 how long it still moves, n0 knocks so far, t1 until it hears the next one.
if (typeof sfxAdd === 'function') {
  sfxAdd('w01.toot', [0.25, 0.37, 0], function (t, B) { tone('sawtooth', 87, 82, 0.34, 0.24, t, B); tone('square', 58, 54, 0.3, 0.12, t, B); hiss('bandpass', 300, 180, 2, 0.3, 0.1, t, B); });
  sfxAdd('w01.toot2', [0.25, 0.7, 0], function (t, B) { [116, 116, 155].forEach(function (f, i) { tone('sawtooth', f, f * 0.98, i === 2 ? 0.34 : 0.1, 0.22, t + i * 0.14, B); }); });
  sfxAdd('w01.armour', [0.2, 0.5, 0], function (t, B) { tone('triangle', 1240, 1180, 0.4, 0.14, t, B); tone('square', 415, 380, 0.08, 0.12, t, B); tone('triangle', 1730, 1690, 0.16, 0.1, t + 0.16, B); hiss('bandpass', 3000, 1800, 4, 0.06, 0.14, t, B); });
  sfxAdd('w01.whistling', [0.3, 0.95, 0], function (t, B) { tone('sine', 1500, 2500, 0.8, 0.13, t, B); tone('sine', 1512, 2540, 0.8, 0.08, t, B); hiss('highpass', 3200, 5000, 1, 0.8, 0.14, t, B); });
  sfxAdd('w01.splosh', [0.2, 0.3, 0], function (t, B) { hiss('lowpass', 1500, 400, 1, 0.24, 0.3, t, B); tone('sine', 420, 900, 0.09, 0.14, t + 0.05, B); tone('sine', 600, 1300, 0.07, 0.1, t + 0.17, B); });
  sfxAdd('w01.rocker', [0.2, 0.59, 0], function (t, B) { for (var i = 0; i < 3; i++) { tone('triangle', 190 - i * 14, 260, 0.12, 0.13, t + i * 0.22, B); hiss('bandpass', 700, 500, 5, 0.05, 0.1, t + i * 0.22, B); } });
  sfxAdd('w01.mrow', [0.3, 0.42, 0], function (t, B) { tone('sawtooth', 420, 760, 0.12, 0.08, t, B); tone('sawtooth', 760, 330, 0.24, 0.1, t + 0.12, B); });
  sfxAdd('w01.squeak', [0.2, 0.3, 0], function (t, B) { tone('sine', 1300, 2100, 0.09, 0.15, t, B); tone('sine', 1900, 1100, 0.12, 0.13, t + 0.11, B); });
  sfxAdd('w01.coo', [0.2, 0.4, 0], function (t, B) { tone('sine', 380, 470, 0.13, 0.17, t, B); tone('sine', 450, 330, 0.2, 0.17, t + 0.15, B); hiss('bandpass', 900, 1400, 1, 0.16, 0.12, t, B); });
}
// clip, px wide and high, how it moves (hop, rock, shiver), how long, what it says, what flies: a kind of particle, from so high (px over its foot), a colour
var ANSWERS = [
  ['tuba', 80, 96, 'hop', 0.5, 'w01.toot', 'cloud', 84, '#e8e0d0'], ['armour', 56, 120, 'shiver', 1.5, 'w01.armour', 'spark', 100, ''], ['kettle', 64, 96, 'shiver', 1.1, 'w01.whistling', 'steam', 78, '#e4ecf0'],
  ['fishtank', 96, 104, 'hop', 0.4, 'w01.splosh', 'drops', 96, '#8cdce0'], ['rockinghorse', 96, 88, 'rock', 2.4, 'w01.rocker', 'dust', 4, '#a89c90'], ['scales', 72, 104, 'hop', 0.4, 'w01.mrow', 'dust', 70, '#b8a890'],
  ['giraffe', 96, 184, 'rock', 1.6, 'w01.squeak', 'paper', 150, ''], ['pigeonasleep', 28, 24, 'hop', 0.5, 'w01.coo', 'chips', 14, '#c8d0dc'], ['catasleep', 48, 24, 'hop', 0.4, 'w01.mrow', 'dust', 4, '#6c6878'],
  ['chimney13', 64, 112, 'shiver', 0.5, 'w01.bump', 'steam', 112, '#4c4858'], ['forkbay', 112, 112, 'shiver', 0.6, 'w01.clang', 'spark', 74, ''], ['sackpile', 112, 64, 'hop', 0.35, 'w01.squeak', 'dust', 40, '#a89070'],
  ['parceltower', 80, 176, 'rock', 1.4, 'crumble', 'paper', 130, ''], ['vanback', 128, 136, 'hop', 0.5, 'w01.honk', 'cloud', 20, '#8c98a8']
];
var TH_ANSWER = thingKind({
  id: 'answer', name: 'Something that answers a letter', w: 2, h: 1, stretch: '', behind: true,
  tip: 'Lost property and furniture of the depot. A letter knocks it and flies on: the tuba toots, somebody looks out of the armour, the kettle whistles. Its foot is the bottom of this tile.',
  props: { what: { def: 0, min: 0, max: ANSWERS.length - 1, step: 1, name: '0 tuba, 1 armour, 2 kettle, 3 fish tank, 4 rocking horse, 5 scales, 6 giraffe, 7 pigeon, 8 cat, 9 chimney, 10 charger, 11 sacks, 12 parcels, 13 van' } },
  reset: function (t) { var a = ANSWERS[t.num.what | 0] || ANSWERS[0]; t.w = a[1]; t.h = a[2]; t.x = t.px = t.homeX; t.y = t.py = t.homeY + TS - a[2]; t.t0 = t.t1 = t.n0 = 0; },
  step: function (t, dt) { if (t.t0 > 0) t.t0 -= dt; if (t.t1 > 0) t.t1 -= dt; },
  mail: function (t, m) { answerKnock(t, m.vx < 0 ? -1 : 1); return false; },
  blast: function (t, x) { answerKnock(t, x > t.x + t.w * 0.5 ? -1 : 1); },
  draw: function (t, cx, cy) {
    var a = ANSWERS[t.num.what | 0] || ANSWERS[0], clip = 'w01.n_' + a[0], x = Math.round(t.x - cx), y = Math.round(t.y - cy);
    if (x > view.w || x + t.w < 0 || y > view.h || y + t.h < 0) return;
    var c = sprHas(clip) ? SPR.clips[clip] : null, go = Math.max(0, t.t0), k = go / a[4], f, ang = 0;
    if (!c) { thR(W1.ink, x, y, t.w, t.h); thR(W1.steel, x + 2, y + 2, t.w - 4, t.h - 4); return; }
    f = a[0] === 'armour' ? (go > 0.15 ? 1 : 0) : c.fps ? Math.floor(Things.now * c.fps * (go > 0 ? 2 : 1)) % c.frames : t.i % c.frames;
    if (go > 0) {
      if (a[3] === 'hop') y -= Math.round(Math.abs(Math.sin((1 - k) * Math.PI * 2)) * 12 * k);
      else if (a[3] === 'rock') ang = Math.sin((a[4] - go) * 9) * 0.13 * k * (t.s1 || 1);
      else if (k > 0.3) x += (Math.floor(go * 40) & 1) * 2 - 1;
    }
    if (!ang) { thPic(clip, f, x, y); return; }
    bx.save(); bx.translate(x + t.w / 2, y + t.h); bx.rotate(ang); thPic(clip, f, -t.w / 2, -t.h); bx.restore();
  }
});
function answerKnock(t, d) {
  if (t.t1 > 0) return;
  var a = ANSWERS[t.num.what | 0] || ANSWERS[0], x = t.x + t.w * 0.5, y = t.y + t.h - a[7], i; t.n0++; t.t0 = a[4]; t.t1 = 0.22; t.s1 = d;
  thingSfx(t, a[0] === 'tuba' && t.n0 % 3 === 0 ? 'w01.toot2' : a[5]);
  if (a[6] === 'spark') fxSpark(x, y, 0, 7); else if (a[6] === 'paper') fxPaper(x, y, 0, 7); else if (a[6] === 'dust') { fxDust(x, y, 1, 3, a[8]); fxDust(x, y, -1, 3, a[8]); }
  else if (a[6] === 'chips') fxChips(x, y, 7, a[8]);
  else if (a[6] === 'drops') { fxChips(x, y, 10, a[8]); puff(x, y, 0, -150, 6, a[8]); }
  else for (i = 0; i < 3; i++) { fxCloud(x, y - i * 6, i - 1, 2, a[8]); puff(x, y, (i - 1) * 40, -170, 2, a[8]); }
}
