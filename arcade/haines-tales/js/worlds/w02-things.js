'use strict';
// World 2, High Street. What moves in this world:
//
//   windawning  an awning somebody can wind in: the Awning Winder, or the boss's breath. It rolls out by itself
//               the moment nobody holds it. `near` makes it open just ahead of him; a link lets a switch open it.
//   sign        a hanging shop sign on two chains: it swings when he lands on it, and a jump keeps the swing
//   float       a parade float: a long deck that drives
//   drum        a big drum lying flat: throws whatever lands on it, enemies too. May ride on a float
//   lift        a goods lift: rings its bell, goes when he is on it, comes home by itself
//   spare       a parked trolley, for a Trolley Train to pick up
//   clocktower  the tower on the square; the boss ends up on top of it
//
// Moving parts have no painted sheet yet, so they are drawn here in the world's colours. w2Art() takes the
// painted clip the moment it exists.

// --- two carriers (js/duo.js) --------------------------------------------------
// fn for him, or for each of the two, with P the one it is asked about. True if it was true for one. After it P is whoever it was before.
function w2Each(fn, a, b) {
  if (!Duo.on) return !!fn(a, b);
  var was = Duo.cur, hit = false;
  for (var k = 0; k < 2; k++) {
    if (!duoIn(k)) continue;
    duoUse(k);
    if (fn(a, b)) hit = true;
    if (duoStopped()) return hit;                         // that was the last of them: he stays the one, as everywhere
  }
  duoUse(was);
  return hit;
}
// Is carrier k on machine t? Standing on the other one's head he is, and with `air` also in a jump over it.
function w2Over(t, k, air) {
  var p = Duo.a[k].P;
  return duoIn(k) && (p.ride === t || ((air || p.mateT > 0) && p.x + p.w > t.x && p.x < t.x + t.w && p.y + p.h < t.y + 6 && p.y + p.h > t.y - TS * 7));
}
function w2Both(t, air) { return Duo.on && w2Over(t, 0, air) && w2Over(t, 1, air); }
// May it set off? What duoAll says, and one on the other one's head counts as on it.
function w2All(t, dt) {
  if (w2Both(t)) { t.duoT = 0; return true; }
  return duoAll(t, dt);
}

// --- drawing helpers ---------------------------------------------------------
var W2_INK = '#1c1626';
var W2 = {
  red: '#d85040', redD: '#a83034', redDD: '#6c1c2c', redL: '#f89878', cream: '#ecd8b0', creamL: '#fcf0d0', creamD: '#c8b090', creamDD: '#8c7868',
  teal: '#3c9088', tealD: '#1f6068', tealDD: '#143c48', tealL: '#80c8b0', gold: '#f0b840', goldD: '#c8842c', goldDD: '#8c5420', goldL: '#fce088',
  leaf: '#58a044', leafD: '#2f7040', leafL: '#a2d058', stone: '#807c8c', stoneD: '#585468', stoneDD: '#3a3448', stoneL: '#aca8b0',
  wood: '#90603c', woodD: '#5a3b2a', woodDD: '#3c2428', woodL: '#c89458'
};
// The painted clip with its flat line (px from its top) on `line`. False: not there, draw it yourself.
function w2Art(clip, frame, mid, line, down) {
  if (!sprHas(clip)) return false;
  return sprDraw(bx, clip, frame, mid, line - down + SPR.clips[clip].oy, false);
}
// A little picture written as rows of letters, `s` px a letter.
function w2Pix(rows, pal, x, y, s, flip) {
  for (var r = 0; r < rows.length; r++) for (var i = 0; i < rows[r].length; i++) {
    var c = pal[rows[r][flip ? rows[r].length - 1 - i : i]];
    if (c) { bx.fillStyle = c; bx.fillRect(x + i * s, y + r * s, s, s); }
  }
}
// A disc in two-pixel steps, with an outline.
function w2Disc(x, y, r, c, hi, lo) {
  for (var q = -r; q < r; q += 2) {
    var h = Math.round(Math.sqrt(Math.max(0, r * r - (q + 1) * (q + 1))) * 0.5) * 2, k = Math.round(Math.sqrt(Math.max(0, (r - 2) * (r - 2) - (q + 1) * (q + 1))) * 0.5) * 2;
    thR(W2_INK, x + q, y - h, 2, h * 2);
    if (k > 0 && c) { thR(c, x + q, y - k, 2, k * 2); if (hi && q < r * 0.4) thR(hi, x + q, y - k, 2, 2); if (lo) thR(lo, x + q, y + k - 4, 2, 4); }
  }
}
function w2Chain(x0, y0, x1, y1) {
  var n = Math.max(2, Math.round(Math.abs(y1 - y0) / 6));
  for (var i = 0; i <= n; i++) {
    var x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
    thR(W2_INK, x - 2, y - 2, 4, 6); thR(i & 1 ? W2.stoneL : W2.stone, x - 1, y - 1, 2, 4);
  }
}
function w2Sfx(name, len, enemy, play) { if (typeof sfxAdd === 'function') sfxAdd('w02.' + name, [Math.min(0.25, len), len, enemy ? 1 : 0], play); }
w2Sfx('crank', 0.17, 1, function (t, B) { hiss('bandpass', 2400, 1700, 5, 0.04, 0.30, t, B); tone('square', 210, 180, 0.05, 0.10, t, B); hiss('bandpass', 1900, 1400, 5, 0.04, 0.22, t + 0.07, B); });
w2Sfx('unroll', 0.30, 0, function (t, B) { hiss('lowpass', 700, 3200, 1, 0.16, 0.26, t, B); tone('sine', 150, 90, 0.16, 0.34, t + 0.12, B); });
w2Sfx('shut', 0.20, 0, function (t, B) { hiss('bandpass', 1500, 500, 2, 0.10, 0.30, t, B); tone('triangle', 240, 120, 0.10, 0.22, t + 0.03, B); });
w2Sfx('creak', 0.34, 0, function (t, B) { tone('sawtooth', 330, 250, 0.14, 0.05, t, B); tone('sawtooth', 270, 350, 0.16, 0.05, t + 0.15, B); tone('triangle', 900, 700, 0.05, 0.08, t, B); });
w2Sfx('drum', 0.40, 0, function (t, B) { tone('sine', 150, 62, 0.34, 0.55, t, B); hiss('lowpass', 1200, 300, 1, 0.06, 0.30, t, B); });
w2Sfx('bell', 0.55, 0, function (t, B) { tone('sine', 1320, 1318, 0.45, 0.16, t, B); tone('sine', 2640, 2630, 0.25, 0.07, t, B); tone('sine', 1320, 1318, 0.35, 0.12, t + 0.13, B); });
w2Sfx('floatgo', 0.50, 0, function (t, B) { tone('triangle', 392, 392, 0.12, 0.13, t, B); tone('triangle', 523, 523, 0.12, 0.13, t + 0.12, B); tone('triangle', 659, 655, 0.22, 0.15, t + 0.24, B); });

// ===========================================================================
// THE WINDING AWNING. Everything the shipped awning does, and it can be rolled up.
//   n1  how far it is rolled in, 0 to 1.  s1  ticks somebody still holds it.  s2  1: shut until he comes near or a link opens it
// ===========================================================================
var W2_SHUT = 0.8;                        // rolled further than this there is nothing to land on
var TH_WINDAWNING = thingKind((function () {
  var a = ThingKinds[TH_AWNING], d = {}, k;
  for (k in a) d[k] = a[k];
  d.id = 'windawning'; d.name = 'Awning that winds in';
  d.tip = 'An awning with a gear box. An Awning Winder beside it winds it in, and it rolls out again when he lets go. "Opens ahead of him" keeps it rolled up until he is that near. With a link it is open while the link is on.';
  d.props = {};
  for (k in a.props) d.props[k] = a.props[k];
  d.props.near = { def: 0, min: 0, max: 30, step: 1, name: 'Opens when he is this near (tiles, 0: open)' };
  d.reset = function (t) { t.s2 = t.num.near > 0 || t.link ? 1 : 0; t.n1 = t.s2; };
  d.respawn = function (t) { if (t.num.near > 0 && t.x > P.x + TS * t.num.near) { t.s2 = 1; t.n1 = 1; } };
  d.signal = function (t, on) { t.on = on; t.s2 = on ? 0 : 1; };
  d.step = function (t, dt) {
    // Two in it, and one ran off its end in the middle of the dip: the other one is still to be thrown.
    if (Duo.on && t.rider && t.s0 !== 1 && t.n1 < W2_SHUT) { t.s0 = 1; t.t0 = 0; t.sf.grip = 0; t.sf.hold = true; }
    a.step(t, dt);
    if (t.s2 === 2 && t.n1 >= 1) { t.y -= 260 * dt; if (t.y < t.homeY - TS * 24) t.gone = true; return; }     // rolled up and hoisted away: the truck needs the room
    if (t.s2 && t.num.near > 0 && Math.abs(P.x + P.w * 0.5 - t.x - t.w * 0.5) < t.num.near * TS) t.s2 = 0;
    if (t.s1 > 0) { t.s1--; return; }                       // somebody has the crank
    var was = t.n1;
    if (t.s2) t.n1 = Math.min(1, t.n1 + dt * 2);
    else if (t.n1 > 0) {
      if (was === 1) { thingSfx(t, 'w02.unroll'); }
      t.n1 = Math.max(0, t.n1 - dt / 0.3);
      if (!t.n1) awnWhump(t);
    }
  };
  d.surface = function (t, s) { return t.n1 >= W2_SHUT && t.s0 !== 1 ? false : a.surface(t, s); };
  d.draw = function (t, cx, cy) { w2AwningDraw(t, Math.round(t.x - cx), Math.round(t.y - cy) - 4); };
  // It is bolted to a wall, or it stands on a pole of its own under the gear box: nothing on this street hangs in the air.
  d.drawBack = function (t, cx, cy) {
    if (t.s2 === 2 || t.y !== t.homeY) return;
    var row = Math.floor((t.y + 8) / TS), tx = Math.floor((t.x + t.w + 6) / TS), b = row + 1, low = Math.min(World.h - 1, Math.ceil((cy + view.h) / TS));
    if (tileAt(tx, row) === SOLID || tileAt(Math.floor((t.x - 6) / TS), row) === SOLID) return;
    while (b <= low && tileAt(tx, b) !== SOLID && tileAt(tx, b) !== ONEWAY) b++;
    var x = Math.round(t.x + t.w - cx) + 3, y = Math.round(t.y - cy) + 14, h = b * TS - Math.round(cy) - y;
    if (h < 8) return;
    if (h > 48 && sprStretchV(bx, 'w02.post', 0, x - 8, y, h, 24, 24)) return;
    bx.fillStyle = W2_INK; bx.fillRect(x, y, 8, h); bx.fillRect(x - 5, y + h - 8, 18, 8);
    bx.fillStyle = W2.stone; bx.fillRect(x + 2, y, 4, h); bx.fillRect(x - 3, y + h - 6, 14, 4);
    bx.fillStyle = W2.stoneL; bx.fillRect(x + 2, y, 2, h - 6);
  };
  return d;
})());

// The cloth snaps tight: a wobble, a cloud, and a noise of its own.
function awnWhump(t) {
  t.v1 = 190; t.v0 = 0; t.s0 = 2; t.n0 = t.w * 0.5;
  fxCloud(t.x + t.w * 0.25, t.y + 28, -1, 2, W2.creamL); fxCloud(t.x + t.w * 0.75, t.y + 28, 1, 2, W2.creamL);
}
// Whoever winds it calls this every step with how far he has got (0 to 1). Stop calling and it rolls out again.
function awnWind(t, k, who) {
  if (t.s0 === 1) return;                                   // he is in it: it lets him go first
  if (k >= W2_SHUT && t.n1 < W2_SHUT) { thingSfx(t, 'w02.shut'); puff(t.x + t.w * 0.5, t.y + 8, 0, 40, 4, W2.creamL); }
  t.n1 = Math.max(0, Math.min(1, k)); t.s1 = 2; t.who = who || null;
}
// The crank is dropped: open, now.
function awnSpring(t) {
  if (t.n1 > 0.05) { thingSfx(t, 'w02.unroll'); t.n1 = 0; t.s1 = 0; awnWhump(t); }
}
// The nearest one within `reach` px of a point, or null.
function awnNear(x, y, reach) {
  var best = null, bd = reach;
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.kind !== TH_WINDAWNING || t.s2) continue;
    var dx = Math.max(t.x - x, 0, x - t.x - t.w), dy = Math.abs(t.y - y) * 0.5, d = Math.sqrt(dx * dx + dy * dy);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}

function w2AwningRoll(t, x, y, w, k) {
  var pal = AWN_CLOTH[t.num.hue | 0] || AWN_CLOTH[0], stripes = Math.round(w / 16), i, j, n, red;
  if (!(stripes & 1)) stripes++;
  var long = Math.round((1 - k) * 10) * 2, roll = 8 + Math.round(k * 3) * 2, ry = y + 4, white = ['#fffaf0', '#f1e4c8', '#cdb98f'], cloth = [pal[1], pal[0], pal[2]];
  // The two iron arms fold up as the cloth goes: hanging down while it is shut, so it never reads as a floor.
  for (i = 0; i < 2; i++) {
    var ax = i ? x + w - 14 : x + 14, dir = i ? -1 : 1, top = ry + roll - 2, ex = ax + dir * Math.round(4 + k * 5), ey = top + 9 + Math.round(k * 7), hy = Math.max(top + 3, top + long);
    for (j = 0; j < 3; j++) {
      var g = j ? j === 1 ? 2 : 1 : 4, col = j ? j === 1 ? W2.stone : W2.stoneL : W2_INK, o = j === 1 ? 0 : j ? 0 : -1;
      for (n = 0; n <= 12; n++) { thR(col, Math.round(ax + (ex - ax) * n / 12) + o, Math.round(top + (ey - top) * n / 12) + o, g, g); thR(col, Math.round(ex + dir * 9 * n / 12) + o, Math.round(ey + (hy - ey) * n / 12) + o, g, g); }
    }
    thR(W2_INK, ex - 2, ey - 2, 6, 6); thR(W2.goldD, ex - 1, ey - 1, 4, 4); thR(W2.goldL, ex - 1, ey - 1, 2, 2);
  }
  // what is still out of the cloth, its folds and its scallops
  if (long > 0) for (i = 0; i < w; i += 2) {
    n = i * stripes / w; red = !(Math.floor(n) & 1) ? cloth : white;
    var edge = Math.abs(n % 1 - 0.5) * 2, by = ry + roll + long, sc = long > 4 ? Math.round((1 - edge * edge) * 3) * 2 : 0;
    thR(red[1], x + i, ry + roll, 2, long + sc); thR(red[2], x + i, ry + roll, 2, 4); if (n % 1 < 0.2) thR(red[0], x + i, ry + roll + 4, 2, Math.max(0, long - 6)); thR(red[2], x + i, by + sc - 2, 2, 2); thR(W2_INK, x + i, by + sc, 2, 2);
  }
  if (long > 0) { thR(W2_INK, x - 2, ry, 2, roll + long); thR(W2_INK, x + w, ry, 2, roll + long); }
  // the roll: round, so light above and dark below, and its stripes lie aslant as cloth does that was wound
  thR(W2_INK, x, ry - 2, w, roll + 3);
  for (j = 0; j < roll; j++) for (i = 0; i < w; i += 2) {
    n = Math.floor((i + j * 0.7 + (Math.floor(i / 44) & 1)) * stripes / w); red = n & 1 ? white : cloth;
    var v = j / (roll - 1); thR(red[v < 0.12 ? 1 : v < 0.38 ? 0 : v < 0.68 ? 1 : 2], x + i, ry + j - 1, 2, 1);
  }
  thR('rgba(255,255,255,0.35)', x + 4, ry + 1, Math.round(w * 0.55), 1); thR('rgba(28,22,38,0.22)', x, ry + roll - 3, w, 2);
  for (i = 0; i < 2; i++) { var q = Math.round(x + (i ? 0.72 : 0.3) * w); thR(W2_INK, q - 1, ry - 1, 5, roll + 1); thR(W2.woodL, q, ry - 1, 3, roll); thR(W2.wood, q, ry + Math.round(roll * 0.5), 3, Math.round(roll * 0.5) - 1); }      // the straps round it
  // the end it turns in
  thR(W2_INK, x - 6, ry - 2, 8, roll + 3); thR(W2.goldD, x - 5, ry - 1, 6, roll + 1); thR(W2.goldL, x - 5, ry - 1, 5, 2); thR(W2.goldDD, x - 5, ry + roll - 2, 6, 2); thR(W2_INK, x - 3, ry + (roll >> 1) - 2, 3, 3);
}

function w2AwningDraw(t, x, y) {
  var w = t.w, k = t.n1, i, gx = x + w - 2;
  if (k < 0.03) awningDraw(t, x, y);
  else {
    // Twenty pictures of it on its way in, each painted once.
    var step = Math.max(1, Math.round(k * 20));
    thStamp('awnroll|' + (t.num.hue | 0) + '|' + w + '|' + step, x, y + (k < 1 ? (Math.floor(k * 40) & 1) * 2 : 0), w + 16, 64, 8, 4, function (sx, sy) { w2AwningRoll(t, sx, sy, w, step / 20); });
  }
  // the long iron rod from the gear box to whoever is turning it
  if (t.s1 > 0 && t.who) {
    var hx = Math.round(w2Mid(t.who) + t.who.facing * 16 - t.x) + x, hy = Math.round(t.who.y + t.who.h * 0.5 - t.y) + y, m = Math.max(6, Math.round(Math.abs(hy - y) / 5));
    for (i = 0; i <= m; i++) { var rx = Math.round(gx + 9 + (hx - gx - 9) * i / m), ry2 = Math.round(y + 14 + (hy - y - 14) * i / m); thR(W2_INK, rx - 3, ry2 - 3, 6, 6); thR(i & 1 ? W2.stoneL : W2.stone, rx - 1, ry2 - 3, 3, 6); }
  }
  // the gear box: this one can be wound
  var a = Math.floor(t.n1 * 24) & 3;
  if (w2Art('w02.gearbox', a, gx + 10, y, 2)) return;
  thR(W2_INK, gx, y, 18, 20); thR(W2.goldD, gx + 2, y + 2, 14, 16); thR(W2.goldL, gx + 2, y + 2, 14, 2); thR(W2.goldDD, gx + 2, y + 16, 14, 2);
  thR(W2_INK, gx + 5, y + 6, 8, 8); thR(W2.stoneL, gx + 6, y + 7, 6, 6);
  thR(W2_INK, a & 1 ? gx + 8 : gx + 5, a & 1 ? y + 6 : y + 9, a & 1 ? 2 : 8, a & 1 ? 8 : 2);
}

// ===========================================================================
// THE SIGN. Two chains hold it level, so it swings to the sides and never tilts.
//   n0, n1  how far out it is and how fast; v0, v1  the dip under his weight
// ===========================================================================
var W2_SIGNS = [
  { n: ['......aaaaaa....', '......abbbba....', '......abccba....', '......abccba....', '......abccba....', '......abccbba...', '.....aabcccbbaa.', '....abbbcccccbba', '....abccccccccba', '....aaaaaaaaaaaa', '....dddd..dddddd'], p: { a: W2_INK, b: W2.woodL, c: W2.wood, d: W2.woodDD } },
  { n: ['..aaaa....aaaa..', '.abbbba..abbbba.', 'abcaacbaabcaacba', 'aba..abbba..aba.', 'aba..aabcaa.aba.', 'abaaabbaabbaaba.', 'abcabba..abbacba', '.abbba....abbba.', '..abbbaaaabbba..', '..aacbbbbbbcaa..', '....aaaaaaaa....'], p: { a: W2_INK, b: W2.goldD, c: W2.goldL } },
  { n: ['................', '..aaaaa.........', '.abbbbba........', 'abcaaabbaaaaaaaa', 'aba...abccccccca', 'aba...abbbbbbbba', 'abbaaabbaaababba', '.abbbbba..ababba', '..aaaaa...aa.aa.', '................'], p: { a: W2_INK, b: W2.gold, c: W2.goldL } },
  { n: ['.......aa.......', '......abba......', '..aaaaaaaaaa.aaa', '.acaabbbbbbaabca', 'aca.abccbbbbabba', 'aca.abcbbbbbbba.', 'aca.abbbbbbbba..', '.acaabbbbbbbba..', '..aaabdbbbbda...', '.....addddda....', '.....aaaaaaa....'], p: { a: W2_INK, b: W2.teal, c: W2.tealL, d: W2.tealD } }
];
var TH_SIGN = thingKind({
  id: 'sign', name: 'Hanging shop sign', w: 3, h: 2, stretch: '',
  tip: 'A shop sign on two chains. It swings when he lands on it, the way he was going, and a jump off it keeps the swing. A letter sets it swinging too. The board to stand on is the top of its box; leave two rows free above it for the chains.',
  props: {
    look: { def: 0, min: 0, max: 3, step: 1, name: 'Boot, pretzel, key, teapot (0 to 3)' },
    swing: { def: 1, min: 0, max: 2.5, step: 0.1, name: 'How far it swings' }
  },
  step: function (t, dt) {
    if (t.t2 > 0) t.t2 -= dt;
    if (!t.n0 && !t.n1 && !t.v0 && !t.v1) return;
    for (var k = 0; k < 2; k++) {
      t.n1 += (-t.n0 * 13 - t.n1 * 0.8) * dt * 0.5; t.n0 += t.n1 * dt * 0.5;
      t.v1 += (-t.v0 * 420 - t.v1 * 13) * dt * 0.5; t.v0 += t.v1 * dt * 0.5;
    }
    if (Math.abs(t.n0) < 0.4 && Math.abs(t.n1) < 1.5) t.n0 = t.n1 = 0;
    if (Math.abs(t.v0) < 0.2 && Math.abs(t.v1) < 2) t.v0 = t.v1 = 0;
    t.x = t.homeX + t.n0; t.y = t.homeY + t.v0 - t.n0 * t.n0 / 130;
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  land: function (t, e, speed) {
    // The way he came in, and a little off to the side he landed on.
    var go = Math.max(-170, Math.min(170, e.vx * 0.42)), off = (e.x + e.w * 0.5 - t.x - t.w * 0.5) / t.w;
    w2SignPush(t, (go + off * 70) * t.num.swing);
    t.v1 += Math.min(120, speed * 0.14);
    if (e === P) thingSfx(t, 'w02.creak');
  },
  mail: function (t, m) { if (t.t2 <= 0) { t.t2 = 0.25; w2SignPush(t, (m.vx > 0 ? 80 : -80) * t.num.swing); thingSfx(t, 'w02.creak'); } return false; },
  blast: function (t, x) { w2SignPush(t, (x < t.x + t.w * 0.5 ? 170 : -170) * t.num.swing); },
  drawBack: function (t, cx, cy) {
    var x = t.homeX - cx, y = t.homeY - cy - 44, w = t.w;
    if (x + w < -TS || x > view.w + TS) return;
    var foot = w2Floor(t.homeX - 4, t.homeY, TS * 40); foot = (foot < 0 ? World.h * TS : foot) - cy;      // the pole its arm is bolted to
    if (w === 96 && foot - y > 48 && sprHas('w02.signarm') && sprStretchV(bx, 'w02.post', 1, x - 16, y - 8, foot - y + 8, 24, 24)) { w2Art('w02.signarm', 0, Math.round(x) + 48, y, 12); return; }
    thR(W2_INK, x - 9, y - 8, 10, foot - y + 8); thR(W2.stoneD, x - 7, y - 6, 6, foot - y + 6); thR(W2.stone, x - 7, y - 6, 2, foot - y + 6);
    thR(W2_INK, x - 14, foot - 10, 20, 10); thR(W2.stoneD, x - 12, foot - 8, 16, 6);
    thR(W2_INK, x - 10, y - 4, 12, 22); thR(W2.stoneD, x - 8, y - 2, 8, 18); thR(W2.stoneL, x - 8, y - 2, 8, 2);
    thR(W2_INK, x, y, w, 8); thR(W2.stone, x, y + 2, w - 2, 4); thR(W2.stoneL, x, y + 2, w - 2, 2);
    for (var i = 0; i < 9; i++) thR(W2_INK, x + 2 + i * 3, y + 24 - i * 2, 4, 4);                // the brace
    w2Disc(x + w, y + 3, 6, W2.gold, W2.goldL);
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), hx = x - Math.round(t.n0), hy = y - Math.round(t.y - t.homeY) - 38, w = t.w;
    w2Chain(hx + 14, hy, x + 14, y - 2); w2Chain(hx + w - 14, hy, x + w - 14, y - 2);
    if (w2Art('w02.sign', t.num.look | 0, x + w / 2, y, 16)) return;
    var s = W2_SIGNS[t.num.look | 0] || W2_SIGNS[0];
    w2Pix(s.n, s.p, x + w / 2 - 32, y + 13, 4, false);
    thR(W2_INK, x, y, w, 16); thR(W2.wood, x + 2, y + 2, w - 4, 12); thR(W2.woodL, x + 2, y + 2, w - 4, 4); thR(W2.creamL, x + 2, y + 2, w - 4, 2); thR(W2.woodD, x + 2, y + 12, w - 4, 2);
    for (var i = 0; i < 2; i++) { var q = i ? x + w - 12 : x; thR(W2_INK, q, y, 12, 16); thR(W2.gold, q + 2, y + 2, 8, 12); thR(W2.goldL, q + 2, y + 2, 8, 2); }
  }
});
function w2SignPush(t, v) { t.n1 = Math.max(-190, Math.min(190, t.n1 + v)); }

// ===========================================================================
// WHAT DRIVES. Floats and the drums on them share one clock, so a drum placed over a float with the same
// numbers stays on it. `go` 0: there and back for ever. 1: it sets off when he gets on (or its link comes on)
// and stays at the far end. 2: it drives there and starts again from the beginning: let that happen off screen.
// ===========================================================================
function w2Drive(more) {
  var p = {
    dx: { def: 0, min: -120, max: 120, step: 1, name: 'Drives across (tiles)' },
    dy: { def: 0, min: -40, max: 40, step: 1, name: 'Goes down (tiles)' },
    speed: { def: 90, min: 20, max: 400, step: 5, name: 'Speed (px/s)' },
    wait: { def: 0.8, min: 0, max: 8, step: 0.1, name: 'Waits at each end (s)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' },
    go: { def: 0, min: 0, max: 2, step: 1, name: '0 there and back, 1 when he gets on, 2 round and round' }
  };
  for (var k in more) p[k] = more[k];
  return p;
}
function w2DriveReset(t) {
  var len = Math.sqrt(t.num.dx * t.num.dx + t.num.dy * t.num.dy) * TS;
  t.v0 = len > 0 ? len / t.num.speed + 0.18 : 0;
  t.v1 = (t.v0 + t.num.wait) * 2;
  t.t0 = t.num.phase * t.v1;
  t.on = t.num.go !== 1; t.duoT = 0;
  w2DrivePut(t);
}
function w2DrivePut(t) {
  if (t.num.go === 1) t.t0 = Math.min(t.t0, t.v1 * 0.5);
  if (t.num.go === 2 && t.v1) t.t0 = t.t0 % (t.v1 * 0.5);
  platformPut(t);
}
function w2DriveStep(t, dt) {
  if (Duo.on && t.rider && !t.on) w2DriveGo(t, P, dt);                // somebody stands on it and waits for the other one
  if (t.on && t.v0) { t.t0 += dt; w2DrivePut(t); }
  t.n0 = t.x - t.px;
}
function w2DriveGo(t, e, dt) {
  if (e !== P || t.on || t.num.go !== 1 || !w2All(t, dt)) return;
  t.on = true; thingSfx(t, 'w02.floatgo');
  thingSignal(t.link, true);
}
// He died: one that only goes once is waiting for him again.
function w2DriveBack(t) { if (t.num.go === 1) { t.on = false; t.t0 = 0; t.duoT = 0; w2DrivePut(t); } }

var TH_FLOAT = thingKind({
  id: 'float', name: 'Parade float', w: 10, h: 2, stretch: 'x',
  tip: 'A parade float to run along on. Stand it with the bottom of its box on the street. Decoration rises at both ends; he passes in front of it.',
  props: w2Drive({
    look: { def: 0, min: 0, max: 2, step: 1, name: 'Cake, dragon, brass band (0 to 2)' }, dx: { def: 12, min: -120, max: 120, step: 1, name: 'Drives across (tiles)' },
    fly: { def: 0, min: 0, max: 1, step: 1, name: 'Hangs from balloons, no wheels (0 or 1)' }, smash: { def: 0, min: 0, max: 1, step: 1, name: 'Drives through boxes (0 or 1)' }
  }),
  reset: w2DriveReset, respawn: w2DriveBack,
  signal: function (t, on) { if (on && t.num.go === 1) t.on = true; },
  step: function (t, dt) {
    w2DriveStep(t, dt);
    t.v2 += t.n0;                                                     // how far the wheels have turned
    if (t.num.smash) { w2Each(w2FloatFront, t); if (Duo.on && t.on) w2FloatLeft(t); }
    if (t.num.smash && t.n0) {                                        // whatever is piled up in the road: straight through it
      var col = Math.floor((t.n0 > 0 ? t.x + t.w : t.x) / TS), hit = false;
      for (var r = Math.floor(t.y / TS); r * TS < t.y + t.h; r++) if (tileAt(col, r) === BREAK) { blockHit(col, r, 99); hit = true; }
      if (hit) feelShake(0.25);
      // What stood on top of those stays up while the wagon is under it, and comes down behind it: nothing is left hanging over the road.
      col = Math.floor((t.n0 > 0 ? t.x : t.x + t.w) / TS) - (t.n0 > 0 ? 1 : -1);
      for (r = Math.floor(t.y / TS) - 1; r > 0 && tileAt(col, r) === BREAK; r--) blockHit(col, r, 99);
    }
    if (t.s1 !== (t.n0 ? 1 : 0)) { t.s1 = t.n0 ? 1 : 0; if (t.num.go !== 1) thingSfx(t, 'platform'); }
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  land: function (t, e) { w2DriveGo(t, e); if (e === P) t.t2 = 0.18; },
  // Three bunches of balloons and their strings, for one that floats over nothing.
  drawBack: function (t, cx, cy) {
    if (!t.num.fly || t.x + t.w < cx - 99 || t.x > cx + view.w + 99) return;
    w2Bunches(t, Math.round(t.x - cx), Math.round(t.y - cy), Math.max(2, Math.round(t.w / 160)));
  },
  draw: function (t, cx, cy) { w2FloatDraw(t, Math.round(t.x - cx), Math.round(t.y - cy)); }
});

// Its front tier is real: he can run on it as he likes, it keeps him aboard while it drives. s2: who is aboard, 1 and 2.
function w2FloatFront(t) {
  var me = 1 << Duo.cur, on = P.ride === t;
  if (on) t.s2 |= me; else if ((P.grounded && !(P.mateT > 0)) || P.y + P.h > t.y + 8) t.s2 &= ~me;      // (not on the other one's head)
  var most = t.x + t.w - 44 - P.w - (on ? t.n0 : 0);
  if (t.s2 & me && (t.n0 > 0 || (Duo.on && !t.on && t.duoT > 0)) && P.x > most) P.x = most;      // and while it waits for the other one: alone it is off before he gets there
}
// It drives off with one of them and the other one is left standing: the edge of the picture would push the rider off its back. The one
// left behind is sent after him by parcel instead.
function w2FloatLeft(t) {
  for (var k = 0; k < 2; k++) {
    if (!duoIn(k) || !duoIn(1 - k) || Duo.a[k].P.ride !== t || t.s2 >> (1 - k) & 1) continue;
    if (t.n0 && (Duo.a[k].P.x - Duo.a[1 - k].P.x) * (t.n0 > 0 ? 1 : -1) > duoWide() - TS * 2) { duoGone(1 - k); duoUse(k); }
  }
}

function w2Bunches(t, x, y, n) {
  var C = [[W2.red, W2.redL], [W2.gold, W2.goldL], [W2.teal, W2.tealL]];
  for (var i = 0; i < n; i++) {
    var ax = Math.round(n > 1 ? x + 20 + i * (t.w - 40) / (n - 1) : x + t.w / 2), bob = Math.round(Math.sin(Things.now * 1.7 + i * 2 + t.tx) * 3), out = Math.round((i - (n - 1) / 2) * 14), side = 80 + Math.abs(out);
    if (w2Art('w02.bunch', i % 3, ax, y + bob, 240)) continue;              // five of them and one rope, which goes on behind what it holds
    thStamp('bunch|' + i % 3 + '|' + out, ax, y + bob, side * 2, 250, side, 240, function (ax, y) {
      for (var k = 0; k < 3; k++) {
        var bx0 = ax + (k - 1) * 26 + out, by = y - 186 - (k === 1 ? 26 : 0);
        for (var q = 0; q < 26; q++) thR('#f4ecd8', Math.round(ax + (bx0 - ax) * q / 26), Math.round(y + (by + 26 - y) * q / 26), 2, 7);
        w2Disc(bx0, by, 24, C[(i + k) % 3][0], C[(i + k) % 3][1]); thR('#ffffff', bx0 - 12, by - 12, 6, 8);
      }
    });
  }
}

var W2_CLOTH = [[W2.creamL, W2.cream, W2.creamD], [W2.tealL, W2.teal, W2.tealD], [W2.redL, W2.red, W2.redD]];
function w2FloatDraw(t, x, y) {
  var w = t.w, h = t.h, look = t.num.look | 0, front = t.num.dx >= 0 ? 1 : -1, i, q;
  // As the level uses them, 160 high on wheels or hanging on balloons: painted, as wide as it says, with its ornaments on top.
  if ((t.num.fly || h === 160) && sprHas('w02.floatfly') && sprHas('w02.floattall') && sprHas('w02.floatends')) {
    if (!t.num.fly) {
      thR('#120e1c', x + 6, y + h - 26, w - 12, 25);                        // the dark under it, and its wheels in there
      q = Math.floor(t.v2 / 2.95) & 3;                                      // a quarter of an eighth of a turn on a rim of 30
      for (i = 0; i < 4; i++) w2Art('w02.floatwheel', q, Math.round(x + 36 + i * (w - 72) / 3), y + h, 32);
    }
    sprStretch(bx, t.num.fly ? 'w02.floatfly' : 'w02.floattall', look, x, y, w, 80, 80);
    q = look === 0 ? Math.floor(Things.now * 8) & 1 : 0;                    // the candles
    for (i = 0; i < 2; i++) sprDraw(bx, 'w02.floatends', look === 0 ? (q + i) & 1 : look === 1 ? ((i === 1) === (front > 0) ? 2 : 3) : 4, i ? x + w - 36 : x + 36, y - 88 + SPR.clips['w02.floatends'].oy, look === 1 && front < 0);
    return;
  }
  // wheels, in the gap under the cloth
  if (!t.num.fly) for (i = 24; i < w; i += 56) { q = Math.floor(t.v2 / 7) & 1; w2Disc(x + i, y + h - 8, 8, W2.woodD); thR(W2.goldD, x + i - (q ? 1 : 4), y + h - (q ? 12 : 9), q ? 2 : 8, q ? 8 : 2); }
  if (w === 320 && h === 64 && !t.num.fly && w2Art('w02.float', look, x + 160, y, 72)) return;
  var lit = look === 0 ? Math.floor(Things.now * 8) & 1 : 0;            // the candles
  thStamp('float|' + w + '|' + h + '|' + look + '|' + front + '|' + lit, x, y, w + 120, h + 100, 60, 90, function (sx, sy) { w2FloatBody(w, h, look, front, lit, sx, sy); });
}
function w2FloatBody(w, h, look, front, lit, x, y) {
  var i, q, c;
  var cloth = W2_CLOTH[look] || W2_CLOTH[2];
  var band = look === 0 ? W2.redL : look === 1 ? W2.leaf : W2.gold;
  // the cloth down to the street, in folds with a scalloped hem
  thR(W2_INK, x, y, w, h - 12);
  for (i = 0; i < w - 4; i += 2) {
    q = i % 32; c = q < 6 ? cloth[2] : q < 22 ? cloth[1] : cloth[0];
    var hem = Math.round(Math.sin(q / 32 * Math.PI) * 4) * 2;
    thR(c, x + 2 + i, y + 14, 2, h - 26 + hem - 2); thR(W2.gold, x + 2 + i, y + h - 16 + hem, 2, 4); thR(W2_INK, x + 2 + i, y + h - 12 + hem, 2, 2);
  }
  for (i = 16; i < w - 16; i += 32) {                                  // what hangs on it
    if (look === 0) { thR(W2.redL, x + i - 6, y + 14, 12, 12); thR(W2.redL, x + i - 4, y + 26, 8, 6); thR('#ffd0c0', x + i - 4, y + 16, 2, 8); }
    else if (look === 1) { w2Disc(x + i, y + 26, 8, i % 64 < 32 ? W2.leafL : W2.gold, W2.goldL); }
    else { thR(W2_INK, x + i - 8, y + 18, 16, 16); thR(W2.creamL, x + i - 6, y + 20, 12, 12); thR(W2.gold, x + i - 2, y + 20, 4, 12); thR(W2.gold, x + i - 6, y + 24, 12, 4); }
  }
  // the deck
  thR(W2_INK, x, y, w, 14); thR(W2.wood, x + 2, y + 2, w - 4, 10); thR(W2.woodL, x + 2, y + 2, w - 4, 4); thR(W2.creamL, x + 2, y + 2, w - 4, 1); thR(band, x + 2, y + 10, w - 4, 2);
  for (i = 20; i < w - 8; i += 20) thR(W2.woodD, x + i, y + 4, 2, 6);
  // the two ends, low enough to jump and never in the way: they are only painted
  for (i = 0; i < 2; i++) {
    var fr = (i === 1) === (front > 0), ex = i ? x + w - 24 : x + 24;
    if (look === 0) {
      thR(W2_INK, ex - 20, y - 26, 40, 26); thR(W2.creamL, ex - 18, y - 24, 36, 24); thR(W2.redL, ex - 18, y - 24, 36, 8);
      for (q = -18; q < 18; q += 12) thR(W2.redL, ex + q, y - 16, 6, 6);
      thR(W2_INK, ex - 4, y - 44, 8, 20); thR(W2.tealL, ex - 2, y - 42, 4, 18); thR(W2.red, ex - 2, y - 36, 4, 4); thR(W2.gold, ex - 2, y - 52 + lit * 2, 4, 8); thR(W2.goldL, ex - 2, y - 48, 4, 4);
    } else if (look === 1) {
      if (fr) {
        w2Disc(ex + front * 6, y - 26, 24, W2.leaf, W2.leafL, W2.leafD); w2Disc(ex + front * 24, y - 16, 14, W2.leaf, W2.leafL, W2.leafD);
        thR(W2.creamL, ex + front * 6 - 6, y - 38, 14, 12); thR(W2_INK, ex + front * 10 - 2, y - 36, 6, 8);
        thR(W2.creamL, ex + front * 22 - 8, y - 8, 4, 8); thR(W2.creamL, ex + front * 22 + 4, y - 8, 4, 8);
        for (q = 0; q < 4; q++) { thR(W2_INK, ex - front * (q * 9 + 4) - 4, y - 58 + q * 8, 10, 16); thR(q & 1 ? W2.gold : W2.red, ex - front * (q * 9 + 4) - 2, y - 56 + q * 8, 6, 12); }
      } else for (q = 0; q < 6; q++) { var tail = 6 + q * 3; thR(W2_INK, ex + front * (14 - q * 9) - 8, y - 8 - q * 8, 14, 12 + (5 - q)); thR(q & 1 ? W2.gold : W2.leaf, ex + front * (14 - q * 9) - 6, y - 6 - q * 8, 10, 8 + (5 - q)); }
    } else {
      w2Disc(ex, y - 24, 24, W2.red, W2.redL, W2.redD); w2Disc(ex, y - 24, 18, W2.creamL, '#ffffff', W2.creamD);
      thR(W2.gold, ex - 2, y - 32, 4, 16); thR(W2.gold, ex - 8, y - 26, 16, 4);
    }
  }
}

// ===========================================================================
// THE DRUM.  v2: the skin, pushed down when he lands and springing back
// ===========================================================================
var TH_DRUM = thingKind({
  id: 'drum', name: 'Parade drum', w: 3, h: 2, stretch: '',
  tip: 'A big drum lying flat. Throws whatever lands on it, enemies too; him higher while jump is held. Give it the numbers of the float it stands on (and the same link) and it rides along.',
  props: w2Drive({ rise: { def: 6, min: 2, max: 16, step: 0.5, name: 'Throws this high (tiles)' } }),
  reset: w2DriveReset, respawn: w2DriveBack,
  signal: function (t, on) { if (on && t.num.go === 1) t.on = true; },
  step: function (t, dt) { w2DriveStep(t, dt); if (t.t2 > 0) t.t2 -= dt; },
  surface: function (t, s) { s.x0 = t.x + 4; s.x1 = t.x + t.w - 4; s.y0 = s.y1 = t.y; s.bounce = Math.sqrt(2 * TUNE.gravity * t.num.rise * TS) * 0.9; return true; },
  land: function (t, e) { t.t2 = 0.3; w2DriveGo(t, e, 0.8); thingSfx(t, 'w02.drum'); fxRing(t.x + t.w * 0.5, t.y, 46, W2.creamL); },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, h = t.h, i, f = t.t2 > 0.22 ? 1 : t.t2 > 0 ? 2 : 0, d = f === 1 ? 6 : f === 2 ? -((Math.floor(t.t2 * 30) & 1) * 4) : 0;
    if (w2Art('w02.drum', f, x + w / 2, y, 22)) return;      // the skin is on row 22 of the sheet, its foot 64 below
    thR(W2_INK, x + 2, y + 6, w - 4, h - 6); thR(W2.red, x + 4, y + 8, w - 8, h - 12); thR(W2.redL, x + 10, y + 8, 10, h - 12); thR(W2.redD, x + w - 20, y + 8, 16, h - 12);
    for (i = 0; i < 12; i++) { var zx = x + 6 + i * 7, up = i & 1; for (var q = 0; q < 9; q++) thR(W2.creamL, zx + Math.round(q * 0.8), up ? y + 16 + q * 4 : y + 48 - q * 4, 2, 4); }
    thR(W2_INK, x, y + h - 14, w, 14); thR(W2.gold, x + 2, y + h - 12, w - 4, 8); thR(W2.goldL, x + 2, y + h - 12, w - 4, 2);
    thR(W2_INK, x, y + 4, w, 14); thR(W2.gold, x + 2, y + 6, w - 4, 10); thR(W2.goldL, x + 2, y + 6, w - 4, 2); thR(W2.goldD, x + 2, y + 14, w - 4, 2);
    for (i = 4; i < w - 4; i += 2) { var b = Math.sin((i - 4) / (w - 8) * Math.PI), yy = y + Math.round(d * b * 0.5) * 2; thR(W2_INK, x + i, yy - 2, 2, 2); thR(W2.creamL, x + i, yy, 2, 4); thR(W2.creamD, x + i, yy + 4, 2, Math.max(2, 4 - Math.round(d * b))); }
    if (f === 2) for (i = -1; i < 2; i++) { thR(W2.creamL, x + w / 2 + i * 30 - 1, y - 16, 2, 8); }
  }
});

// ===========================================================================
// THE GOODS LIFT.  s0: 0 waiting at home, 1 the bell, 2 on its way, 3 at the far end, 4 on its way home.  n0: 0 to 1
// ===========================================================================
var W2_BELL = ['...aa...', '..abba..', '.abccba.', '.abccba.', '.abcbba.', 'abbbbbba', 'aaaaaaaa', '...dd...'],
  W2_BELLPAL = { a: W2_INK, b: W2.gold, c: W2.goldL, d: W2.stoneL };
var TH_LIFT = thingKind({
  id: 'lift', name: 'Goods lift', w: 4, h: 1, stretch: 'x',
  tip: 'An open goods lift. Rings and goes when he is on it, waits for him to get off, and comes home by itself. A letter on its bell sends it too, and so does a link. Leave five rows free above it for the frame.',
  props: {
    dy: { def: -8, min: -40, max: 40, step: 1, name: 'Goes down (tiles, minus is up)' },
    dx: { def: 0, min: -40, max: 40, step: 1, name: 'Goes across (tiles)' },
    speed: { def: 150, min: 30, max: 400, step: 10, name: 'Speed (px/s)' },
    wait: { def: 0.45, min: 0.1, max: 3, step: 0.05, name: 'From the bell to going (s)' },
    home: { def: 2, min: 0, max: 20, step: 0.5, name: 'Goes home when empty for (s, 0 never)' },
    stay: { def: 0, min: 0, max: 1, step: 1, name: 'Stops where he gets off (0 or 1; 0: it runs on without him)' }
  },
  reset: function (t) { t.v0 = Math.max(TS, Math.sqrt(t.num.dx * t.num.dx + t.num.dy * t.num.dy) * TS); t.duoT = 0; },
  respawn: function (t) { t.s0 = 0; t.n0 = 0; t.v1 = 0; t.duoT = 0; t.x = t.homeX; t.y = t.homeY; },
  signal: function (t, on) { if (on && t.s0 === 0) w2LiftRing(t); else if (!on && t.s0 === 3) { t.s0 = 4; } },
  mail: function (t, m) { if (t.s0 === 0) w2LiftRing(t); return false; },
  step: function (t, dt) {
    t.t1 += dt;
    if (t.t2 > 0) t.t2 -= dt;
    if (t.s0 === 0) { t.s1 = 0; if (t.rider) { t.s1 = 1; w2LiftRing(t); } return; }
    if (t.s0 === 1) {
      if (t.s1 && !t.rider) { t.s0 = 0; return; }                     // he only ran across it
      t.t0 += dt; if (t.t0 < t.num.wait) return;
      if (Duo.on && t.s1) {                                           // it waits for the other one, and when he is on it, as long again
        var both = w2Both(t, true);
        if (both && t.n1) { t.n1 = 0; t.t0 = 0; return; }
        if (!both && !duoAll(t, dt)) { t.n1 = 1; return; }
      }
      t.s0 = 2; t.t0 = 0; t.n1 = 0; return; }
    if (t.s0 === 3) {
      t.t0 = t.rider ? 0 : t.t0 + dt;
      if (t.num.home > 0 && t.t0 > t.num.home) { t.s0 = 4; t.t0 = 0; thingSfx(t, 'w02.bell'); }
      return;
    }
    if (t.num.stay && t.s0 === 2) {                                  // he got off on the way (a jump on it is not getting off): it waits for him there, then goes home
      t.t0 = t.rider ? 0 : t.t0 + dt;
      if (t.t0 > 0.7) { t.v1 = 0; if (t.num.home > 0 && t.t0 > 0.7 + t.num.home) { t.s0 = 4; t.t0 = 0; thingSfx(t, 'w02.bell'); } return; }
    }
    // Up to speed in a quarter of a second, and it slows for the stop.
    var to = t.s0 === 2 ? 1 : 0, left = Math.abs(to - t.n0) * t.v0, v = Math.min(t.num.speed, Math.sqrt(2 * 700 * left) + 12);
    t.v1 = Math.min(v, t.v1 + 700 * dt);
    t.n0 = approach(t.n0, to, t.v1 * dt / t.v0);
    t.x = t.homeX + t.num.dx * TS * t.n0; t.y = t.homeY + t.num.dy * TS * t.n0;
    if (t.n0 === to) {
      t.v1 = 0; t.t0 = 0; t.s0 = t.s0 === 2 ? 3 : 0; thingSfx(t, 'platform'); t.s1 = 0;
      if (!t.s0) w2Each(w2LiftUnder, t);
    }
    else if (t.s0 === 4 && t.rider) t.s0 = 2;                          // he jumped back on: up again
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  drawBack: function (t, cx, cy) {
    var x = Math.round(t.homeX + t.w / 2 - cx), top = Math.round(Math.min(t.homeY, t.homeY + t.num.dy * TS) - cy) - 176, bot = Math.round(Math.max(t.homeY, t.homeY + t.num.dy * TS) - cy);
    if (t.num.dx || x < -90 || x > view.w + 90) return;
    for (var i = 0; i < 2; i++) { var q = i ? x + t.w / 2 - 4 : x - t.w / 2 - 4; if (sprStretchV(bx, 'w02.post', 2, q - 8, top, bot - top + 16, 24, 24)) continue; thR(W2_INK, q, top, 8, bot - top + 16); thR(W2.stoneD, q + 2, top, 4, bot - top + 16); thR(W2.stone, q + 2, top, 2, bot - top + 16); }
    i = Math.max(0, Math.round(t.y - cy) - 140 - top);
    if (t.w === 128 && sprHas('w02.lifthead')) {                            // the rope first, then the beam and the wheel it comes off
      if (i > 40) sprStretchV(bx, 'w02.post', 3, x - 12, top + 12, i, 24, 16);
      w2Art('w02.lifthead', 0, x, top - 12, 0); return;
    }
    if (t.w >= 160 && sprHas('w10.lift') && sprHas('w02.post')) {            // the wide one hangs on two ropes from a beam as wide as its shaft
      for (var k = -1; k < 2; k += 2) if (i > 40) sprStretchV(bx, 'w02.post', 3, x + k * (t.w / 2 - 44) - 12, top + 4, i + 12, 24, 16);
      bx.save(); bx.beginPath(); bx.rect(x - t.w / 2 - 8, top - 12, t.w + 16, 17); bx.clip(); sprStretch(bx, 'w10.lift', 0, x - t.w / 2 - 8, top - 23, t.w + 16, 48, 48); bx.restore(); return;
    }
    thR(W2_INK, x - t.w / 2 - 8, top - 8, t.w + 16, 14); thR(W2.stone, x - t.w / 2 - 6, top - 6, t.w + 12, 10); thR(W2.stoneL, x - t.w / 2 - 6, top - 6, t.w + 12, 2);
    w2Disc(x, top + 6, 12, W2.goldD, W2.goldL);
    thR(W2_INK, x - 2, top + 12, 4, Math.max(0, Math.round(t.y - cy) - 140 - top)); thR(W2.creamD, x - 1, top + 12, 2, Math.max(0, Math.round(t.y - cy) - 140 - top));
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, i, mid = x + w / 2;
    if (w === 128 ? !w2Art('w02.lift', 0, mid, y, 144) : !sprStretch(bx, 'w10.lift', 0, x, y - 152, w, 48, 48)) {
      for (i = 0; i < 2; i++) { var q = i ? x + w - 8 : x; thR(W2_INK, q, y - 136, 8, 136); thR(W2.teal, q + 2, y - 134, 4, 134); thR(W2.tealL, q + 2, y - 134, 2, 134); }
      thR(W2_INK, x, y - 140, w, 14); thR(W2.teal, x + 2, y - 138, w - 4, 10); thR(W2.tealL, x + 2, y - 138, w - 4, 2);
      for (i = 0; i < 6; i++) { thR(W2.stoneD, x + 8 + i * 4, y - 126 + i * 4, 4, 4); thR(W2.stoneD, x + w - 12 - i * 4, y - 126 + i * 4, 4, 4); }
      thR(W2_INK, x, y, w, 16); thR(W2.wood, x + 2, y + 2, w - 4, 12); thR(W2.woodL, x + 2, y + 2, w - 4, 4); thR(W2.creamL, x + 2, y + 2, w - 4, 1); thR(W2.woodD, x + 2, y + 12, w - 4, 2);
      for (i = 24; i < w - 8; i += 24) thR(W2.woodD, x + i, y + 4, 2, 8);
      for (i = 0; i < 2; i++) { q = i ? x + w - 10 : x; thR(W2_INK, q, y, 10, 16); thR(W2.gold, q + 2, y + 2, 6, 12); thR(W2.goldL, q + 2, y + 2, 6, 2); }
    }
    var sw = t.t2 > 0 ? Math.round(Math.sin(t.t2 * 40) * 2) * 2 : 0;     // the bell, which swings when it rings
    if (!w2Art('w02.liftbell', 0, mid + sw, y - 131, 2)) w2Pix(W2_BELL, W2_BELLPAL, mid - 12 + sw, y - 128, 3, false);
  }
});
// He waited down in its pit: it comes in under his feet, not round his knees.
function w2LiftUnder(t) {
  var under = P.y + P.h - t.y;
  if (P.grounded && under > 0 && under <= TS + 2 && P.x + P.w > t.x && P.x < t.x + t.w) { P.y = t.y - P.h; P.vy = 0; }
}
function w2LiftRing(t) { t.s0 = 1; t.t0 = 0; t.n1 = 0; t.t2 = 0.5; thingSfx(t, 'w02.bell'); }

// ===========================================================================
// A SPARE TROLLEY, waiting to be collected.  s0 1: collected
// ===========================================================================
var TH_SPARE = thingKind({
  id: 'spare', name: 'Spare trolley', w: 2, h: 2, stretch: '',
  tip: 'A parked shopping trolley. Harmless, and he walks past it; a Trolley Train that passes hooks it on.',
  respawn: function (t) { if (Math.abs(P.x - t.x) > TS * 20) t.s0 = 0; },
  draw: function (t, cx, cy) {
    if (t.s0) return;
    w2TrolleyDraw(Math.round(t.x - cx) + 32, Math.round(t.y - cy) + t.h, 1, 0, null, 0, false);
  }
});

// One trolley, feet at (x, y). Painted if the sheet is there, else drawn. `frame` rolls its wheels.
function w2TrolleyDraw(x, y, face, frame, pal, clip, eyes) {
  if (sprDraw(bx, clip || 'trolley.move', frame, x, y, face < 0, pal)) return;
  thR(W2_INK, x - 24, y - 40, 46, 26); thR(W2.stoneL, x - 22, y - 38, 42, 22);
  for (var i = -18; i < 20; i += 8) thR(W2.stoneD, x + i, y - 38, 2, 22);
  thR(W2.stoneD, x - 22, y - 28, 42, 2); thR(W2_INK, x - 20, y - 14, 40, 6);
  w2Disc(x - 14, y - 5, 5, W2.stoneL); w2Disc(x + 14, y - 5, 5, W2.stoneL);
  if (eyes) { thR(W2.red, x + face * 14 - 3, y - 36, 6, 6); }
}

// ===========================================================================
// THE CLOCK TOWER. Only something to stand in front of. s0 1: the boss is draped over it.
// ===========================================================================
var TH_CLOCKTOWER = thingKind({
  id: 'clocktower', name: 'Clock tower', w: 7, h: 13, stretch: '', behind: true,
  tip: 'The clock tower on the square, behind everything. The Grand Opening ends up on its roof.',
  step: function (t, dt) { t.t0 += dt; },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, h = t.h, mid = x + w / 2, i, r, a;
    if (w !== 224 || !sprStretchV(bx, 'w02.tower', 0, x, y - 32, h + 32, 294, 90)) thStamp('tower|' + w + '|' + h, x, y, w, h + 32, 0, 32, function (sx, sy) { clockTowerPaint(sx, sy, w, h); });
    for (i = 0; i < 2; i++) { a = i ? t.t0 * 0.35 - 1.57 : t.t0 * 0.03 + 0.4; for (r = 0; r < (i ? 12 : 8); r++) thR('#c8b494', mid + 1 + Math.round(Math.cos(a) * r * 2), y + 144 + Math.round(Math.sin(a) * r * 2), i ? 2 : 4, i ? 2 : 4); }      // what they throw on the face
    for (i = 0; i < 2; i++) { a = i ? t.t0 * 0.35 - 1.57 : t.t0 * 0.03 + 0.4; for (r = 0; r < (i ? 12 : 8); r++) thR(W2_INK, mid + Math.round(Math.cos(a) * r * 2) - 1, y + 142 + Math.round(Math.sin(a) * r * 2) - 1, i ? 2 : 4, i ? 2 : 4); }
    thR(W2_INK, mid - 3, y + 139, 6, 6); thR(W2.gold, mid - 2, y + 140, 3, 3);
  }
});
function clockTowerPaint(x, y, w, h) {
  var mid = x + w / 2, i, r;
  // the shaft, a little paler than the street so the fight stands out against it
  thR('#5a4a5c', mid - 66, y + 96, 132, h - 96); thR('#b0907c', mid - 62, y + 96, 124, h - 96); thR('#c8aa90', mid - 62, y + 96, 26, h - 96); thR('#947268', mid + 40, y + 96, 22, h - 96);
  for (r = 0; r < (h - 110) / 16; r++) for (i = 0; i < 4; i++) thR('#a07e70', mid - 54 + i * 30 + (r & 1) * 14, y + 110 + r * 16, 14, 2);
  for (r = 0; r < 2; r++) { thR('#5a4a5c', mid - 16, y + 206 + r * 80, 32, 48); thR('#34586a', mid - 12, y + 210 + r * 80, 24, 40); thR('#7fb0b4', mid - 12, y + 210 + r * 80, 8, 40); thR('#5a4a5c', mid - 1, y + 210 + r * 80, 2, 40); }
  thR('#5a4a5c', mid - 76, y + 88, 152, 14); thR('#dcc4a4', mid - 72, y + 90, 144, 8);
  // the roof
  for (i = 0; i < 42; i++) { thR('#5a4a5c', mid - 4 - i * 1.7, y + i * 2, 8 + i * 3.4, 2); if (i > 2) { thR('#4a8088', mid - i * 1.7, y + i * 2, i * 3.4, 2); thR('#77aaa6', mid - i * 1.7, y + i * 2, i, 2); } }
  thR('#5a4a5c', mid - 2, y - 24, 4, 26); w2Disc(mid, y - 24, 6, W2.goldD, W2.goldL);
  // the face, with no numbers, and hands that go
  w2Disc(mid, y + 142, 40, '#c8a468', '#e8d09c'); w2Disc(mid, y + 142, 32, '#f4e8cc', '#ffffff', '#d8c4a0');
  for (i = 0; i < 12; i++) thR('#5a4a5c', mid + Math.round(Math.cos(i * Math.PI / 6) * 26) - 1, y + 142 + Math.round(Math.sin(i * Math.PI / 6) * 26) - 1, 3, 3);
}

// ===========================================================================
// THE SHOP, SEEN FROM INSIDE. Stands behind everything and shows the inside of the department store, however many
// floors high, in a level whose own background is the street. Its layers move as the background's do, cut to its box.
// ===========================================================================
var TH_SHOPROOM = thingKind({
  id: 'shoproom', name: 'Inside of the shop', w: 24, h: 24, stretch: 'xy', behind: true,
  tip: 'The inside of the department store, behind everything. Put its foot on the street and build walls and floors round it.',
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), d = bgKindOf('w02_shop'), i;
    var x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(view.w, x + t.w), y1 = Math.min(view.h, y + t.h);
    if (x1 <= x0 || y1 <= y0) return;
    bx.save(); bx.beginPath(); bx.rect(x0, y0, x1 - x0, y1 - y0); bx.clip();
    thR('#a8c4b6', x0, y0, x1 - x0, y1 - y0);
    if (d) for (i = 0; i < d.layers.length; i++) drawLookLayer(d.layers[i], cx, cy, null);
    thR('rgba(28,22,38,0.28)', x, y, t.w, 10); thR('rgba(28,22,38,0.22)', x, y, 8, t.h); thR('rgba(28,22,38,0.22)', x + t.w - 8, y, 8, t.h);
    bx.restore();
  }
});

// ===========================================================================
// WHAT HOLDS THINGS UP, only to look at. A roof he runs on has a house under it, a piece of roof over nothing hangs from balloons.
// ===========================================================================
var W2_HOUSES = [['#c9b7b4', '#d9c9c2', '#ab9699'], ['#aebfc0', '#c2d0cc', '#8fa2a8'], ['#cfc3a4', '#dfd5b8', '#b0a184'], ['#b9a5a9', '#cab8b8', '#98848c']];
var TH_HOUSE = thingKind({
  id: 'house', name: 'House under a roof', w: 12, h: 16, stretch: 'xy', behind: true,
  tip: 'Only a picture: the front of a shop house, as wide and as high as you pull it. Put it under a roof he runs on, down to the street.',
  props: { hue: { def: 0, min: 0, max: 3, step: 1, name: 'Colour (0 to 3)' } },
  draw: function (t, cx, cy) {
    var w = t.w, h = t.h, hue = t.num.hue | 0, c = SPR.clips['w02.house' + hue];
    if (c && c.w === w && c.h === h && sprDraw(bx, 'w02.house' + hue, 0, Math.round(t.x - cx) + c.ox, Math.round(t.y - cy) + c.oy, false)) return;      // painted whole, in the size 2-1 has it
    thStamp('house|' + w + '|' + h + '|' + hue, Math.round(t.x - cx), Math.round(t.y - cy), w, h, 0, 0, function (x, y) { w2HousePaint(x, y, w, h, W2_HOUSES[hue] || W2_HOUSES[0]); });
  }
});
function w2HousePaint(x, y, w, h, c) {
  var edge = '#6c5c6c', i, r, n = Math.max(1, Math.floor((w - 32) / 80)), gap = w / n, shop = h > 240 ? 116 : 0, rows = Math.floor((h - shop - 24) / 100);
  thR(edge, x, y, w, h); thR(c[0], x + 4, y, w - 8, h); thR(c[1], x + 4, y, 10, h); thR(c[2], x + w - 16, y, 12, h);
  thR(c[2], x + 4, y, w - 8, 12);                                               // the shade of the roof on it
  for (r = 0; r < rows; r++) {
    var yy = y + 34 + r * 100;
    for (i = 0; i < n; i++) {
      var m = Math.round(x + gap * (i + 0.5));
      thR(edge, m - 16, yy, 32, 48); thR('#6f9299', m - 13, yy + 3, 26, 42); thR('#a4c4c2', m - 13, yy + 3, 8, 42); thR(c[1], m - 1, yy + 3, 2, 42); thR(c[1], m - 13, yy + 20, 26, 2);
      thR(edge, m - 20, yy + 48, 40, 8); thR(c[1], m - 18, yy + 48, 36, 4);
      if ((i + r) % 3 === 0) { thR('#5c8a68', m - 16, yy + 38, 32, 10); thR('#c87c70', m - 12, yy + 36, 6, 6); thR('#d9bd74', m + 4, yy + 36, 6, 6); }
    }
    thR(c[2], x + 4, yy + 76, w - 8, 4); thR(c[1], x + 4, yy + 80, w - 8, 2);
  }
  if (!shop) return;
  var sy = y + h - shop, k;                                                     // the shop on the street: a cloth, a window, a door
  thR(edge, x, sy, w, 4); thR(c[2], x + 4, sy + 4, w - 8, 10);
  for (k = x + 4; k < x + w - 4; k += 16) thR(((k - x) >> 4) & 1 ? '#e6dcc6' : '#b57a76', k, sy + 14, Math.min(16, x + w - 4 - k), 18);
  thR(edge, x + 4, sy + 32, w - 8, 2);
  for (i = 0; i < n; i++) {
    m = Math.round(x + gap * (i + 0.5));
    if (i % 3 === 1) { thR(edge, m - 16, sy + 42, 32, shop - 42); thR('#6a7f84', m - 13, sy + 45, 26, shop - 45); thR('#94b4b4', m - 9, sy + 49, 18, 28); thR('#d9bd74', m + 7, sy + 84, 4, 4); }
    else { thR(edge, m - 28, sy + 44, 56, 46); thR('#5f858c', m - 25, sy + 47, 50, 40); thR('#a4c4c2', m - 25, sy + 47, 10, 40); thR(edge, m - 28, sy + 74, 56, 2); for (k = 0; k < 3; k++) thR(['#d9bd74', '#c87c70', '#8fb08c'][(k + i) % 3], m - 20 + k * 15, sy + 64, 10, 10); }
  }
}
// A bunch of balloons whose strings are tied to the top of what is under them. It stands on that, in the row above.
var TH_BUNCH = thingKind({
  id: 'bunch', name: 'Balloons that hold something', w: 3, h: 1, stretch: 'x', behind: true,
  tip: 'Only a picture: bunches of balloons with their strings tied to the bottom edge of this box. Put it on top of a piece that hangs in the air.',
  draw: function (t, cx, cy) { w2Bunches(t, Math.round(t.x - cx), Math.round(t.y - cy) + t.h + 4, t.w > 128 ? 2 : 1); }
});
// Bars in front of whoever stands in a hole of the wall: letters stop at them (the wall round it is real), and so it looks.
var TH_BARS = thingKind({
  id: 'bars', name: 'Barred window', w: 3, h: 3, stretch: 'xy',
  tip: 'Only a picture: a dark room and bars in front of it, for a hole in a wall with somebody in it.',
  drawBack: function (t, cx, cy) { thR('#2a2432', Math.round(t.homeX - cx), Math.round(t.homeY - cy), t.w, t.h); },
  drawFront: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, h = t.h, i;
    if (x + w < 0 || x > view.w || y + h < 0 || y > view.h) return;
    for (i = 12; i < w - 4; i += 18) { thR(W2_INK, x + i - 1, y, 6, h); thR(W2.stone, x + i, y, 4, h); thR(W2.stoneL, x + i, y, 1, h); }
    for (i = 0; i < 2; i++) { thR(W2_INK, x, i ? y + h - 7 : y, w, 7); thR(W2.stone, x, i ? y + h - 5 : y + 1, w, 4); }
  }
});

// ===========================================================================
// THE CHANDELIER: a gold hoop to run over. It gives way under him, falls to the floor below and squashes whatever
// stands there; a letter brings it down as well. It is winched up again after a while.
//   s0  0 hanging, 1 giving way, 2 falling, 3 on the floor, 4 going up.  n0 how far it is down, px.  v0 its speed.  v1 how far it can fall
// ===========================================================================
function w2ChandGo(t) { if (t.s0 === 0) { t.s0 = 1; t.t0 = 0; thingSfx(t, 'crumble'); } }
var TH_CHANDELIER = thingKind({
  id: 'chandelier', name: 'Chandelier', w: 4, h: 1, stretch: '', falls: true,
  tip: 'A chandelier to run across. A moment after he lands on it, it falls, and flattens what is under it. A letter does it too.',
  props: {
    wait: { def: 0.5, min: 0.1, max: 4, step: 0.05, name: 'Holds for (s)' },
    back: { def: 4, min: 0, max: 60, step: 0.5, name: 'Goes up again after (s, 0 is never)' },
    chain: { def: 5, min: 1, max: 30, step: 1, name: 'Chain above it (tiles)' }
  },
  respawn: function (t) { t.s0 = 0; t.t0 = 0; t.n0 = 0; t.v0 = 0; },
  step: function (t, dt) {
    if (!t.s0) return;
    t.t0 += dt;
    if (t.s0 === 1) {
      if (t.t0 < t.num.wait) return;
      var f = w2Floor(t.x + t.w * 0.5, t.y + TS * 1.5, TS * 40);
      t.s0 = 2; t.t0 = 0; t.v0 = 60; t.v1 = f < 0 ? TS * 40 : f - t.y - 44;
      thingSfx(t, 'w02.creak'); fxSpark(t.x + t.w * 0.5, t.y - 20, 0, 6);
    } else if (t.s0 === 2) {
      t.v0 = Math.min(1100, t.v0 + 1500 * dt); t.n0 += t.v0 * dt;
      for (var i = 0; i < Foes.n; i++) {
        var e = Foes.a[i];
        if (e.alive && !e.def.boss && e.x < t.x + t.w && e.x + e.w > t.x && e.y < t.y + t.n0 + 44 && e.y + e.h > t.y + t.n0) foeHurt(e, 4, 0, 'blast');
      }
      if (t.n0 < t.v1) return;
      t.n0 = t.v1; t.s0 = 3; t.t0 = 0;
      sfx('w02.crash', t.x + t.w * 0.5, t.y + t.n0); feelShake(0.35);
      fxChips(t.x + t.w * 0.3, t.y + t.n0 + 30, 6, W2.goldL); fxChips(t.x + t.w * 0.7, t.y + t.n0 + 30, 6, '#dff4f0'); fxCloud(t.x + 20, t.y + t.n0 + 40, -1, 3, W2.creamL); fxCloud(t.x + t.w - 20, t.y + t.n0 + 40, 1, 3, W2.creamL);
    } else if (t.s0 === 3) { if (t.num.back && t.t0 > t.num.back) t.s0 = 4; }
    else { t.n0 = Math.max(0, t.n0 - 420 * dt); if (!t.n0) { t.s0 = 0; t.v0 = 0; } }
  },
  surface: function (t, s) { if (t.s0 > 1) return false; s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; s.vx = s.vy = 0; return true; },
  land: function (t, e) { if (e === P) w2ChandGo(t); },
  mail: function (t) { if (t.s0) return false; w2ChandGo(t); return true; },
  blast: function (t) { w2ChandGo(t); },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy + t.n0), w = t.w, mid = x + w / 2, i, top = Math.round(t.y - cy) - t.num.chain * TS;
    var sh = t.s0 === 1 ? (Math.floor(t.t0 * 30) & 1) * 2 : 0, down = t.s0 === 3; x += sh;
    if (t.s0 < 2) w2Chain(mid, top, mid + sh, y - 34); else if (t.s0 === 4) w2Chain(mid, top, mid, y - 34); else w2Chain(mid, top, mid, top + 40);
    // Painted: alight, flickering before it goes, dark on its way down, and what is left of it. Its foot is 44 under the line.
    if (w === 128 && w2Art('w02.chandhoop', t.s0 > 2 ? 2 : t.s0 === 2 ? 1 : t.s0 === 1 ? Math.floor(t.t0 * 20) & 1 : 0, x + 64, y, 44)) return;
    // four thin rods from the ring to the hoop, so the hoop reads as a floor hanging there
    for (i = 0; i < 2; i++) for (var q = 0; q < 17; q++) { var rx = i ? mid + q * (w / 2 - 6) / 17 : mid - q * (w / 2 - 6) / 17; thR(W2_INK, Math.round(rx) - 2, y - 36 + q * 2, 5, 3); thR(W2.gold, Math.round(rx) - 1, y - 36 + q * 2, 2, 2); }
    w2Disc(mid, y - 36, 6, W2.gold, W2.goldL);
    for (i = 0; i < 6; i++) {                                  // the glass bells under it
      var gx = Math.round(x + 10 + i * (w - 20) / 5), up = down ? -4 : (i & 1) * 4;
      thR(W2_INK, gx - 3, y + 12, 6, 6 + up); thR(W2_INK, gx - 9, y + 16 + up, 18, 16); thR('#f8f0d0', gx - 7, y + 18 + up, 14, 12); thR('#ffffff', gx - 7, y + 18 + up, 4, 8); thR('#ffd868', gx - 3, y + 26 + up, 8, 4);
      if (down) thR(W2_INK, gx - 1, y + 18 + up, 2, 12);
    }
    thR(W2_INK, x, y, w, 14); thR(W2.gold, x + 2, y + 2, w - 4, 10); thR(W2.goldL, x + 2, y + 2, w - 4, 4); thR(W2.goldDD, x + 2, y + 10, w - 4, 2);
    for (i = 12; i < w - 8; i += 16) thR(W2.red, x + i, y + 7, 4, 3);
  }
});
w2Sfx('crash', 0.42, 0, function (t, B) { hiss('highpass', 3200, 5200, 1, 0.30, 0.34, t, B); for (var i = 0; i < 6; i++) tone('triangle', 2100 + (i * 733) % 1400, 1800 + (i * 733) % 1200, 0.12, 0.07, t + i * 0.05, B); hiss('lowpass', 700, 180, 1, 0.14, 0.40, t, B); });
