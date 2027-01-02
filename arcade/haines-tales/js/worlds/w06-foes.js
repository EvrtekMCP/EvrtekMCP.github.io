'use strict';
// World 6, Snow Pass. The five enemies of this world.
//
//   SNOWROLLER  rolls at him and grows as he goes; letters make him small again.   Now, or later?
//   SKIER       comes from behind, faster than him.                                Jump, crouch, or ride him.
//   PLOUGH      its blade stops every letter; its snow can fill a gap.             Over it, or let it work.
//   ICICLE ROW  falls one after the other just behind a runner.                    Do not stop. Then climb them.
//   RAM         charges in a straight line and cannot turn.                        Where do you want it to go?

if (typeof sfxAdd === 'function') {
  sfxAdd('w06.roll', [0.22, 0.34, 1], function (t, B) { hiss('lowpass', 380, 240, 1, 0.28, 0.24, t, B); tone('sine', 72, 58, 0.24, 0.16, t, B); });
  sfxAdd('w06.swish', [0.24, 0.39, 1], function (t, B) { hiss('highpass', 2600, 4600, 0.8, 0.32, 0.20, t, B); });
  sfxAdd('w06.yodel', [0.60, 0.42, 1], function (t, B) { tone('triangle', 520, 780, 0.12, 0.18, t, B); tone('triangle', 780, 620, 0.12, 0.18, t + 0.12, B); tone('triangle', 620, 1040, 0.16, 0.18, t + 0.24, B); });
  sfxAdd('w06.engine', [0.26, 0.28, 1], function (t, B) { tone('sawtooth', 74, 92, 0.24, 0.16, t, B); hiss('lowpass', 420, 300, 1, 0.22, 0.12, t, B); });
  sfxAdd('w06.hoof', [0.12, 0.16, 1], function (t, B) { hiss('bandpass', 900, 500, 1.4, 0.10, 0.24, t, B); tone('sine', 190, 90, 0.08, 0.20, t, B); });
  sfxAdd('w06.butt', [0.12, 0.30, 1], function (t, B) { tone('square', 150, 58, 0.16, 0.22, t, B); hiss('lowpass', 1200, 300, 0.8, 0.22, 0.32, t, B); tone('triangle', 1900, 1750, 0.2, 0.06, t, B); });
}

// The first `part` of a painted row, stretched over exactly the wind-up.
function w6Wind(f, clip, part) {
  var c = SPR.clips[clip];
  f.rate = c && c.fps && f.tellDur > 0 ? c.frames * part / c.fps / f.tellDur : 1;
  return clip;
}
// One moment of a row, held: `part` 0 to 1 along it.
function w6Hold(f, clip, part) {
  var c = SPR.clips[clip], a = f.anim;
  f.rate = 0;
  if (c && a) { if (a.clip !== clip) animPlay(a, clip); a.t = (Math.floor(c.frames * part) + 0.5) / c.fps; }
  return clip;
}
// Two moments, turn about.
function w6Two(f, clip, p, q, every) { return w6Hold(f, clip, (f.age / (every || 6) | 0) & 1 ? q : p); }

// Its picture laid along the slope it is on.
function w6Lean(f, x, foot) {
  var s = f.ride && f.ride.sf.on && f.ride.sf.tilt ? f.ride.sf : null, want = s ? Math.atan2(s.y1 - s.y0, s.x1 - s.x0) : 0;
  if (!want) return sprDrawAnim(bx, f.anim, x, foot, f.facing < 0, f.def.pal);
  bx.save(); bx.translate(x, foot); bx.rotate(want);
  var ok = sprDrawAnim(bx, f.anim, 0, 0, f.facing < 0, f.def.pal);
  bx.restore();
  return ok;
}

function w6Mid(f) { return P.x + P.w * 0.5 - f.x - f.w * 0.5; }
// He is on about the same level, `up` tiles above or `down` below, and this near.
function w6Near(f, x, up, down) {
  var dy = P.y + P.h - f.y - f.h;
  return Math.abs(w6Mid(f)) < x * TS && dy > -up * TS && dy < (down === undefined ? up : down) * TS;
}
// Is there anything to stand on, this far below this point?
function w6Floor(x, y, reach) {
  if (surfaceBelow(x, y - 10, reach + 10) >= 0) return true;
  for (var d = 0; d <= reach; d += TS * 0.5) if (tileAt(Math.floor(x / TS), Math.floor((y + d) / TS)) !== EMPTY) return true;
  return false;
}
// TWO CARRIERS: an enemy's step has the one it is after as P (duoTarget, js/duo.js). What reaches out and touches is asked for both: is it
// true of one of them? P is the same one again afterwards.
function w6Either(fn, a, b, c, d) {
  if (!Duo.on) return fn(a, b, c, d);
  for (var k = 0, was = Duo.cur, yes = false; k < 2; k++) if (duoIn(k)) { duoUse(k); if (fn(a, b, c, d)) yes = true; }
  duoUse(was);
  return yes;
}
// Something heavy going through the others: they pay for it.
function w6Bowl(f, x, y, w, h, dmg, dir) {
  for (var i = 0; i < Foes.n; i++) {
    var o = Foes.a[i];
    if (o === f || !o.alive || o.def.boss || o.hurtT > 0 || (o.def.untouchable && o.def.untouchable(o))) continue;
    if (x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + h > o.y) { foeHurt(o, dmg, dir, 'blast'); fxStar(o.x + o.w * 0.5, o.y + o.h * 0.4, 4); foeSound(f, 'w06.butt'); }
  }
}

// --- what they throw ------------------------------------------------------------
// The engine's fire from a distance (js/enemy.js); what begins with w5 is in js/worlds/w05-foes.js. Low: a snowball with the husky's nose
// behind it, the plough's slush, jump them. High: the ram's block of ice, the skier's pole, lie down. Lob: the snowman's snowball. Aimed:
// the frost drone's icicle. A letter stops none of them. They see further than in other worlds (18 tiles, never
// out of the picture): on snow he comes on so fast that from nearer he would have no time to look.

// What goes along the ground goes up and down with it, and so does what flies at the height of his head.
function w6Hug(f) {
  for (var i = 0; i < Shots.n; i++) {
    var s = Shots.a[i], y;
    if (s.owner !== f || !s.o.up || s.sent) continue;
    y = w5Under(s.x, s.y + s.o.up, TS * 1.2, TS * 1.2); if (y >= 0) s.y += Math.max(-9, Math.min(9, y - s.o.up - s.y));
  }
}
// From further off he throws before he comes: true while he still owes that. s2: how many he had thrown when he last set off. t2: how long he has waited.
function w6Owes(f, dt, tiles) { f.t2 += dt; return Math.abs(w6Mid(f)) > tiles * TS && f.fireN === f.s2 && f.t2 < 2.2; }
function w6Off(f) { f.s2 = f.fireN; f.t2 = 0; }
// Does the ground run from it to him, up or down hill, with no gap and no step too high? What goes along it will meet him, also if he is in the air just now.
function w6Way(f) {
  var d = w5Side(f) * TS * 0.5, x = f.x + f.w * 0.5, y = f.y + f.h, n = Math.floor(w5Dx(f) / TS * 2), i;
  for (i = 0; i < n; i++) { x += d; y = w5Under(x, y, TS * 1.2, TS * 1.2); if (y < 0) return false; }
  return y > P.y + P.h - TS && y < P.y + P.h + TS * 5;
}
// Not if he has come right up to it meanwhile.
function w6Flat(f, dir, speed, o, name) {
  if (!w5Now(f, speed)) return;
  fireFlat(f.x + f.w * 0.5 + dir * 20, f.y + f.h - o.up, dir, speed, o); foeSound(f, name);
}
// fireAim, but `k` of the way to where he will be when it gets there.
function w6Ahead(x, y, v, k, o) {
  var dx = P.x + P.w * 0.5 - x, dy = P.y + P.h * 0.45 - y, secs = Math.sqrt(dx * dx + dy * dy) / v; dx += Math.max(-440, Math.min(440, P.vx)) * secs * k;
  var d = Math.max(1, Math.sqrt(dx * dx + dy * dy)); return shotFire(x, y, dx / d * v, dy / d * v, 0, o);
}
function w6Trail(s, x, y, n) { for (var i = 1; i <= n; i++) { var q = i * 13 + (s.age * 90) % 13; bx.globalAlpha = 0.85 - i * 0.2; w6Ball(Math.round(x - (s.vx > 0 ? 1 : -1) * q), y + (i & 1) * 3, 5 - i, 3); } bx.globalAlpha = 1; }
// A ball of snow with a twig and a stone in it going round.
function w6Roll(x, y, r, a, mitt) {
  var c = Math.cos(a) * r * 0.5, d = Math.sin(a) * r * 0.5;
  w6Ball(x, y, r, 0);
  thR(W6.wood0, Math.round(x + c) - 4, Math.round(y + d) - 1, 8, 3); thR(W6.wood2, Math.round(x + c) - 3, Math.round(y + d) - 1, 5, 1);
  thR(W6.ink, Math.round(x - c) - 3, Math.round(y - d) - 3, mitt ? 8 : 5, mitt ? 8 : 5); thR(mitt ? W6.red : '#848ca0', Math.round(x - c) - 2, Math.round(y - d) - 2, mitt ? 6 : 3, mitt ? 6 : 3);
  if (mitt) thR('#f08878', Math.round(x - c) - 2, Math.round(y - d) - 2, 6, 2);
}
function w6Land(s) { sfx('w06.fill', s.x, s.y); w6Puff(s.x, s.y + 6, 3, 0); }
var W6_NOSED = { dmg: 10, r: 10, up: 13, life: 2.2, land: w6Land, draw: function (s, cx, cy) { var x = Math.round(s.x - cx), y = Math.round(s.y - cy); w6Trail(s, x, y + 7, 3); w6Roll(x, y, 12, s.age * 9 * (s.vx > 0 ? 1 : -1), false); } };
var W6_SLUSH = { dmg: 11, r: 11, up: 14, life: 2.2, land: w6Land, draw: function (s, cx, cy) { var x = Math.round(s.x - cx), y = Math.round(s.y - cy); w6Trail(s, x, y + 7, 3); w6Roll(x, y, 14, s.age * 8 * (s.vx > 0 ? 1 : -1), true); } };
var W6_BALL = { dmg: 10, r: 12, g: 1000, life: 1.15, floor: true, land: w6Land, draw: function (s, cx, cy) {
  fireMark(s, cx, cy);
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), i, q;
  for (i = 1; i < 4; i++) { q = i * 0.035; w6Ball(Math.round(x - s.vx * q), Math.round(y - (s.vy - 1000 * q) * q), 6 - i, 3); }
  w6Roll(x, y, 13, s.age * 8, false);
} };
var W6_SLUSHUP = { dmg: 11, r: 12, g: 1000, life: 1.2, floor: true, land: w6Land, draw: function (s, cx, cy) { fireMark(s, cx, cy); W6_SLUSH.draw(s, cx, cy); } };
var W6_ICEM = ['..kkkkkkk..', '.kwwwwwwwk.', 'kwwiiiiiwik', 'kwiiwiiiiak', 'kwiwiiiiaak', 'kwiiiiiwiak', 'kwiiiiwiaak', 'kiiiiiiaabk', '.kaaaaaabk.', '..kkkkkkk..'], W6_ICEC = { k: W6.ink, w: W6.white, i: W6.ice3, a: W6.ice2, b: W6.ice1 };
var W6_BLOCK = { dmg: 11, r: 9, up: 67, life: 2.2, land: w6Land, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy); w5Streak(s, x, y, W6.ice2); w5Map(W6_ICEM, W6_ICEC, x, y, Math.floor(s.age * 8) & 3, false);
} };
var W6_POLE = { dmg: 10, r: 8, up: 66, life: 2, draw: function (s, cx, cy) {      // flat as a spear, its basket in front
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy) + (Math.floor(s.age * 16) & 1), d = s.vx > 0 ? 1 : -1, a = function (c, q, v, w, h) { thR(c, d > 0 ? x + q : x - q - w, y + v, w, h); };
  if (s.age) w5Streak(s, x - d * 10, y, W6.ice2);
  a(W6.ink, -24, -3, 50, 7); a('#9c7048', -22, -1, 46, 3); a('#d0a070', -22, -1, 46, 1);
  a(W6.ink, -25, -5, 15, 11); a(W6.red, -23, -3, 11, 7); a('#f08878', -23, -3, 11, 2); a(W6.ink, 11, -8, 6, 17); a(W6.ice3, 13, -6, 2, 13); a(W6.white, 24, -1, 6, 3);
} };
var W6_SHARD = { dmg: 10, r: 8, life: 2.4, land: function (s) { sfx('w06.crack', s.x, s.y); fxChips(s.x, s.y, 5, '#d8f8f8'); }, draw: function (s, cx, cy) {
  bx.save(); bx.translate(Math.round(s.x - cx), Math.round(s.y - cy)); bx.rotate(Math.round(Math.atan2(s.vy, s.vx) * 8 / Math.PI) * Math.PI / 8);
  for (var i = 0; i < 7; i++) { var h = 14 - i * 2; thR(W6.ink, -18 + i * 6, -h / 2 - 2, 8, h + 4); } thR(W6.ink, 20, -2, 6, 4);
  for (i = 0; i < 7; i++) { h = 14 - i * 2; thR(W6.ice2, -16 + i * 6, -h / 2, 6, h); thR(W6.ice3, -16 + i * 6, -h / 2, 6, Math.ceil(h / 2)); thR(W6.white, -16 + i * 6, -h / 2, 6, 2); }
  bx.restore();
  for (i = 1; i < 4; i++) thR(i & 1 ? W6.white : W6.ice3, Math.round(s.x - cx - s.vx * 0.045 * i - s.vx * 0.05) - 2, Math.round(s.y - cy - s.vy * 0.045 * i - s.vy * 0.05 + (i - 2) * 4), 4, 4);
} };

// --- Snowroller --------------------------------------------------------------
// HIS HEALTH IS HIS SIZE. s0: 0 looking about, 1 winding up, 2 rolling, 3 out of
// breath. n0 what is left of the man himself, n1 px rolled since he last grew.
function rollerScale(f) { var n = f.num; return 1 + (n.big - 1) * Math.max(0, Math.min(1, (f.hp - n.small) / (n.most - n.small))); }
function rollerFit(f) {
  var k = rollerScale(f), w = Math.round(1.6 * k * TS), h = Math.round(1.9 * k * TS), x = f.x + (f.w - w) * 0.5, y = f.y + f.h - h;
  if (h === f.h) return true;
  if (h > f.h && blockedBox(x, y, w, h)) return false;
  f.x = x; f.y = y; f.w = w; f.h = h;
  return true;
}
function rollerBall(f, dry) { return w5Lob(f, f.x + f.w * 0.5 + w5Side(f) * 14, f.y + 2, 1.1, 0.45, W6_BALL, dry); }
var FOE_SNOWROLLER = foeKind({
  id: 'snowroller', name: 'SNOWROLLER', w: 1.6, h: 1.9, hp: 3, score: 150, heavy: true, col: '#cfe6f5',
  touch: function (f) { return f.s0 === 2 ? 12 + (f.hp > 5 ? 8 : 0) : 8; },
  num: { tell: 0.9, sight: 17, speed: 170, more: 34, small: 3, most: 9, big: 2.4, grow: 7, hill: 3.2, far: 26, rest: 1.0, daze: 1.3 },
  revive: function (f) { f.n0 = f.hp; },
  // First a snowball, then himself.
  fire: { see: 18, near: 7, high: 9, every: 3, tell: 0.6,
    ok: function (f) { return f.s0 === 0 && f.grounded && rollerBall(f, true); },
    go: function (f) { if (rollerBall(f)) foeSound(f, 'w06.swish'); } },
  over: function (f, cx, cy) { var k = foeFiring(f); if (k) w6Roll(Math.round(f.x - cx + f.w * 0.5 - f.facing * 20), Math.round(f.y - cy + f.h - 14 - 44 * Math.min(1, k * 1.6)), 6 + Math.round(7 * Math.min(1, k * 1.6)), k * 5, false); },
  step: function (f, dt) {
    var n = f.num;
    if (!rollerFit(f)) f.hp = Math.min(f.hp, Math.max(1, f.hp - 1));
    if (f.s0 === 0) {
      f.vx = approach(f.vx, 0, 900 * dt); f.t0 -= dt;
      if (f.t0 <= 0 && f.grounded && w6Near(f, n.sight, 8, 11) && !w6Owes(f, dt, 8)) { f.facing = w6Mid(f) >= 0 ? 1 : -1; f.s0 = 1; }
    } else if (f.s0 === 1) {
      f.vx = 0;
      if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = 0; f.n1 = 0; f.v0 = f.x; f.vy = -200; w6Off(f); }
    } else if (f.s0 === 2) {
      var s = f.ride && f.ride.sf.on ? f.ride.sf : null, m = s && s.tilt ? (s.y1 - s.y0) / (s.x1 - s.x0) * f.facing : 0;
      var want = (n.speed + n.more * (f.hp - n.small)) * (m > 0 ? 1.25 : m < 0 ? 0.55 : 1);
      f.vx = approach(f.vx, f.facing * want, (f.grounded ? 520 : 120) * dt);
      f.n1 += Math.abs(f.vx) * dt; f.v1 += Math.abs(f.vx) * dt; f.t0 += dt;
      if (f.grounded && f.n1 > (m > 0 ? n.hill : n.grow) * TS) {       // and on it sticks
        f.n1 = 0;
        if (f.hp < n.most && m >= 0) { f.hp++; if (!rollerFit(f)) f.hp--; else { fxDust(f.x + f.w * 0.5, f.y + f.h, -f.facing, 3, '#ffffff'); foeSound(f, 'w06.roll'); } }
      }
      f.vt -= dt; if (f.vt <= 0) { f.vt = 0.3; foeSound(f, 'w06.roll'); if (f.hp > 6) feelShake(0.12); }
      if (f.hp >= 5) { snowBurst(f.x + f.facing * 10, f.y, f.w, f.h - 6, f.facing); w6Bowl(f, f.x, f.y, f.w, f.h, 3, f.facing); }
      // He is round: past the corner of his box is a miss.
      if (!w6Either(rollerRound, f)) f.safeT = Math.max(f.safeT, 0.02);
      var past = -w6Mid(f) * f.facing;
      if (f.hitX === f.facing && f.t0 > 0.1) {                          // a wall: off comes the snow
        foeSound(f, 'w06.burst'); w6Puff(f.x + f.w * 0.5 + f.facing * f.w * 0.4, f.y + f.h * 0.5, f.hp, -f.facing); feelHit(0.3, f.x, f.y);
        rollerStop(f); f.vx = -f.facing * 90; f.vy = -220; f.stunT = n.daze; f.grounded = false;
      } else if (f.grounded && (past > n.far * TS * 0.4 || Math.abs(f.x - f.v0) > n.far * TS * (m > 0 ? 3 : 1))) rollerStop(f);
    } else {
      f.vx = approach(f.vx, 0, 700 * dt); f.t0 -= dt;
      if (f.t0 <= 0) { f.s0 = 0; f.t0 = 0.3; }
    }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how) {
    if (how === 'stomp') { if (f.s0 === 2 && f.hp > 5) return 1; if (f.s0 === 2) rollerStop(f); return; }
    f.n0 = Math.min(f.n0, f.hp - 1); f.vx *= 0.72;
    if (f.s0 === 2) { f.hurtT = 0; w6Puff(f.x + f.w * 0.5, f.y + f.h * 0.4, 3, 0); }
  },
  anim: function (f) {
    if (f.s0 === 1) return w6Wind(f, 'snowroller.hop', 0.75);
    if (foeFiring(f)) return w6Hold(f, 'snowroller.hop', foeFiring(f) < 0.7 ? 0.3 : 0.55);      // he bends down for it
    if (f.s0 === 2) { f.rate = f.vx * f.facing / 190 / Math.sqrt(rollerScale(f)); return 'snowroller.move'; }
    return foeOuch(f) ? 'snowroller.hurt' : w6Hold(f, 'snowroller.hop', 0);
  },
  // Rolled up big he is a ball with the man still in it.
  paint: function (f, cx, cy) {
    var k = f.w / (1.6 * TS), foot = Math.round(f.y + f.h - cy), mx = Math.round(f.x + f.w * 0.5 - cx);
    if (f.s0 !== 2 || k < 1.12) return false;
    var r = f.h * 0.5, a = f.v1 / r * f.facing, i;
    w6Ball(mx, foot - r, r, 0);
    for (i = 0; i < 7; i++) {                                           // twigs, stones and tracks going round with it
      var b = a + i * 0.9, q = r * (0.55 + (i % 3) * 0.14), px = mx + Math.cos(b) * q, py = foot - r + Math.sin(b) * q;
      if (i % 3 === 0) { thR(W6.wood0, Math.round(px) - 5, Math.round(py) - 1, 12, 3); thR(W6.wood1, Math.round(px) + 2, Math.round(py) - 5, 2, 5); }
      else if (i % 3 === 1) { thR('#38384c', Math.round(px) - 3, Math.round(py) - 3, 7, 6); thR('#848ca0', Math.round(px) - 2, Math.round(py) - 2, 4, 2); }
      else { thR(W6.deep, Math.round(px) - 6, Math.round(py), 12, 2); thR(W6.white, Math.round(px) - 6, Math.round(py) - 2, 12, 2); }
    }
    var c = SPR.clips['snowroller.move'], hh = c ? c.h * 0.5 : 32;      // his middle on its middle, a little forward
    bx.save(); bx.translate(mx + f.facing * r * 0.14, foot - r); bx.rotate(0);
    sprDrawAnim(bx, f.anim, 0, hh, f.facing < 0, f.def.pal); bx.restore();
    return true;
  },
  draw: function (f, cx, cy) {
    var mx = f.x + f.w * 0.5 - cx, foot = f.y + f.h - cy, r = f.h * 0.3;
    w6Ball(mx, foot - r, r, 0); w6Ball(mx, foot - f.h * 0.72, r * 0.7, 0); thR(W6.ink, mx - 8, foot - f.h - 6, 16, 10); thR('#c87820', mx + f.facing * 4, foot - f.h * 0.72, f.facing * 12, 3);
  }
});
function rollerRound(f) {
  var r = f.h * 0.46, qx = Math.max(P.x - f.x - f.w * 0.5, 0, f.x + f.w * 0.5 - P.x - P.w), qy = Math.max(P.y - f.y - f.h * 0.5, 0, f.y + f.h * 0.5 - P.y - P.h);
  return qx * qx + qy * qy <= r * r;
}
function rollerStop(f) { f.hp = Math.max(1, Math.min(f.hp, f.n0)); f.s0 = 3; f.t0 = f.num.rest; rollerFit(f); }

// --- Skier ---------------------------------------------------------------------
// s0: 0 waiting in a drift, 1 on his way (the warning), 2 racing, 3 showing off
// or fallen over, 4 off and away.
var FOE_SKIER = foeKind({
  id: 'skier', name: 'SKIER', w: 1.8, h: 1.8, hp: 2, touch: 15, score: 150, col: '#cfe6f5', wake: 1400,
  num: { tell: 1.0, speed: 640, more: 190, after: 5, gap: 7.5, rest: 1.1, hop: 640 },
  untouchable: function (f) { return f.s0 === 0; },
  // Past him, he throws a pole back: from where he stands showing off, or, to somebody who runs after him, over his shoulder as he goes.
  fire: { see: 13, near: 4.5, high: 2, every: 9, tell: 0.6, hold: false,
    ok: function (f) { return (f.s0 === 4 || (f.s0 === 3 && P.vx * f.faceHome < 200)) && f.stunT <= 0 && f.grounded && w6Mid(f) * f.faceHome < 0; },
    go: function (f) { w6Flat(f, -f.faceHome, 250, W6_POLE, 'w06.swish'); } },
  step: function (f, dt) {
    var n = f.num, d = f.faceHome, him = w6Mid(f) * d;                  // px he is ahead
    f.facing = d; w6Hug(f);
    if (f.s0 !== 2) f.safeT = 0.05;                                     // only the race itself can hurt
    if (f.s0 === 0) {
      f.vx = 0;
      if (him > n.after * TS && him < TS * 16 && Math.abs(P.y + P.h - f.y - f.h) < TS * 12 && P.vx * d > -20) {
        f.s0 = 1; f.vy = -330; f.vx = d * 200; w6Puff(f.x + f.w * 0.5, f.y + f.h * 0.6, 6, 0); foeSound(f, 'w06.yodel');
      }
    } else if (f.s0 === 1) {
      // The whole second he is in the picture behind him, no nearer than his gap.
      f.vx = d * Math.max(0, Math.min(1100, P.vx * d + (him - n.gap * TS) * 4));
      if (f.age % 9 === 0) skierSpray(f, 2);
      if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = 0; f.v0 = Math.max(n.speed, Math.abs(P.vx) + n.more); }
    } else if (f.s0 === 2) {
      f.t0 += dt;
      f.vx = approach(f.vx, d * Math.max(f.v0, Math.min(P.vx * d + 120, 860)), 1500 * dt);
      if (f.age % 5 === 0) skierSpray(f, 1);
      // Anything low is a ramp to him: a man on his knees, a drift, a step.
      if (f.grounded && P.crouch && him > 0 && him < Math.abs(f.vx) * 0.17 + f.w * 0.5) { f.vy = -n.hop; foeSound(f, 'w06.swish'); }
      if (him < -5.5 * TS || f.t0 > 3.5) { f.s0 = 3; f.t0 = n.rest; skierSpray(f, 6); foeSound(f, 'w06.swish'); }
    } else if (f.s0 === 3) {
      f.vx = approach(f.vx, 0, 2600 * dt); f.t0 -= dt;
      if (f.t0 <= 0) { f.s0 = 4; f.t0 = 3; foeSound(f, 'w06.yodel'); }
    } else {
      f.vx = approach(f.vx, d * n.speed, 1400 * dt); f.t0 -= dt;
      if (f.t0 <= 0 || Math.abs(him) > TS * 20) { f.alive = false; f.dieT = 0; return; }
    }
    if (f.s0 === 1 || f.s0 === 2 || f.s0 === 4) {
      if (f.age % 14 === 0) foeSound(f, 'w06.swish');
      snowBurst(f.x + d * 14, f.y, f.w, f.h - 8, d);
      if (f.grounded && (f.hitX === d || !w6Floor(f.x + f.w * 0.5 + d * (f.w * 0.5 + 6), f.y + f.h, TS * 2.5))) f.vy = -n.hop * (f.hitX === d ? 1.1 : 0.9);
    }
    foeGravity(f, dt, TUNE.dogGravity * 0.72);
  },
  hit: function (f, how, dirX) {
    if (how === 'stomp') {                                              // the ride: his speed is yours
      var d = f.faceHome;
      if (f.s0 === 1 || f.s0 === 2 || f.s0 === 4) {
        P.vx = d * Math.max(760, Math.abs(P.vx)); P.airCap = P.runCap = Math.abs(P.vx); P.facing = d;
        foeSound(f, 'w06.kick'); fxDust(P.x + P.w * 0.5, f.y, -d, 6, '#ffffff'); feelHit(0.3, f.x, f.y);
      }
      f.s0 = 3; f.t0 = 0.5;
      return;
    }
    if (f.s0 === 1 || f.s0 === 2) { f.s0 = 3; f.t0 = 0.4; f.stunT = 0.8; skierSpray(f, 5); }   // a letter in the goggles
  },
  anim: function (f) {
    if (f.s0 === 3) return foeOuch(f) ? 'skier.hurt' : w6Hold(f, 'skier.jump', 0);
    if (foeOuch(f)) return 'skier.hurt';
    return f.grounded ? 'skier.move' : w6Hold(f, 'skier.jump', f.vy < 0 ? 0.45 : 0.65);
  },
  paint: function (f, cx, cy) {
    var x = Math.round(f.x - cx), foot = Math.round(f.y + f.h - cy), w = f.w, d = f.faceHome, i;
    if (f.s0 === 0) {                                                   // a drift with a pair of ski tips and goggles in it
      bx.save(); bx.beginPath(); bx.rect(x - 20, foot - 60, w + 40, 58); bx.clip();      // it lies on the snow, nothing of it hangs down into the ground
      w6Ball(x + w * 0.24, foot - 6, 14, 0); w6Ball(x + w * 0.8, foot - 5, 12, 0); w6Ball(x + w * 0.5, foot - 10, 20, 0); bx.restore();
      thR('#cfe6f5', x - 2, foot - 4, w + 4, 2); thR(W6.white, x - 6, foot - 2, w + 12, 2);
      for (i = 0; i < 2; i++) { var q = x + w * 0.5 + d * (16 + i * 9); thR(W6.ink, q - 3, foot - 40 + i * 6, 7, 26); thR('#6b4a35', q - 1, foot - 40 + i * 6, 4, 24); thR('#9a6e4a', q - 1, foot - 40 + i * 6, 1, 24); thR(W6.ink, q - 3 + d * 3, foot - 44 + i * 6, 7, 6); thR('#9a6e4a', q - 1 + d * 3, foot - 42 + i * 6, 4, 2); thR('#6b4a35', q - 1 + d * 2, foot - 40 + i * 6, 4, 2); }
      var blink = (f.age + f.homeX) % 150 < 8 ? 2 : 8;
      q = Math.round(x + w * 0.5); thR(W6.ink, q - 13, foot - 24, 26, 12);
      for (i = -11; i < 9; i += 12) { thR('#24506c', q + i, foot - 22, 10, blink); thR('#3a7890', q + i, foot - 22, 6, Math.min(3, blink)); thR('#d8f8f8', q + i + 2, foot - 22, 3, Math.min(2, blink)); }      // his goggles, two lenses as on the sheet
      return true;
    }
    // Showing off, or about to throw: turned round to look at him.
    if (foeFiring(f)) { q = foeFiring(f); W6_POLE.draw({ x: f.x + w * 0.5 + d * 16 * Math.min(1, q * 2), y: f.y + f.h - 42 - 24 * Math.min(1, q * 1.3), vx: -d, vy: 0, age: 0 }, cx, cy); }
    if ((f.s0 === 3 || foeFiring(f)) && f.stunT <= 0 && f.hurtT <= 0) return sprDrawAnim(bx, f.anim, x + w * 0.5, foot, d > 0, f.def.pal);
    return w6Lean(f, x + w * 0.5, foot);
  },
  draw: function (f, cx, cy) {
    var x = f.x - cx, y = f.y - cy, foot = y + f.h, d = f.facing;
    thR(W6.ink, x - 6, foot - 6, f.w + 12, 6); thR(W6.wood2, x - 4, foot - 5, f.w + 8, 3); w6Ball(x + f.w * 0.45, foot - 24, 16, 0); w6Ball(x + f.w * 0.5 + d * 10, y + 12, 11, 0);
    thR(W6.red, x + f.w * 0.5 - d * 30, y + 18, 30, 6); thR(W6.ink, x + f.w * 0.5 + d * 8 - 6, y + 8, 14, 7);
  }
});
function skierSpray(f, n) { var x = f.x + f.w * 0.5 - f.faceHome * f.w * 0.5; fxCloud(x, f.y + f.h - 4, -f.faceHome, n, '#ffffff'); fxDust(x, f.y + f.h - 2, -f.faceHome, n + 1, '#cfe6f5'); }

// --- Plough ----------------------------------------------------------------------
// s0: 0 trundling, 1 engine up, 2 pushing, 3 stopped and steaming.
// v0 is the snow in front of its blade, 0 to 1. t1 how long he has been behind it.
function ploughLevel(f) { return Math.abs(P.y + P.h - f.y - f.h) < TS * 2; }
function ploughArc(f, dry) { return w5Lob(f, f.x + f.w * 0.5 + f.facing * 24, f.y + 10, 1.15, 0.45, W6_SLUSHUP, dry); }
var FOE_PLOUGH = foeKind({
  id: 'plough', name: 'PLOUGH', w: 2, h: 1.8, hp: 3, touch: 12, score: 200, heavy: true, col: '#f8b440',
  num: { tell: 0.9, speed: 62, push: 265, time: 1.25, sight: 9, turn: 0.75, rest: 1.2 },
  // A lump of slush off the blade, with somebody's mitten in it: along the ground, or up in an arc if he is not on its level.
  fire: { see: 18, near: 6.5, high: 6.5, every: 3, tell: 0.6,
    ok: function (f) { return f.s0 === 0 && f.grounded && w6Mid(f) * f.facing > 0 && w5Fair(f, 265) && (ploughLevel(f) || ploughArc(f, true)); },
    go: function (f) {
      if (ploughLevel(f)) w6Flat(f, f.facing, 265, W6_SLUSH, 'w06.fill'); else if (ploughArc(f)) foeSound(f, 'w06.fill');
    } },
  over: function (f, cx, cy) { var k = foeFiring(f); if (k) w6Roll(Math.round(f.x - cx + f.w * 0.5 + f.facing * (f.w * 0.5 + 12)), Math.round(f.y - cy + f.h - 4 - 10 * k), 4 + Math.round(10 * k), k * 6 * f.facing, true); },
  step: function (f, dt) {
    var n = f.num, dx = w6Mid(f), side = dx >= 0 ? 1 : -1, fx, foot = f.y + f.h;
    w6Hug(f);
    if (f.s0 === 0) {
      f.v0 = Math.max(0, f.v0 - dt * 3);
      if (side !== f.facing) { f.vx = 0; f.t1 += dt; if (f.t1 > n.turn) { f.facing = side; f.t1 = 0; f.t0 = 0.3; foeSound(f, 'w06.engine'); } }
      else {
        f.t1 = 0; f.t0 -= dt;
        fx = f.x + f.w * 0.5 + f.facing * (f.w * 0.5 + 14);
        f.vx = w6Near(f, 14, 6) && w6Floor(fx, foot, TS) ? f.facing * n.speed : 0;
        if (f.t0 <= 0 && f.grounded && w6Near(f, n.sight, 3, 2) && !w6Owes(f, dt, 6.5)) { f.s0 = 1; w6Off(f); }
      }
    } else if (f.s0 === 1) {
      f.vx = 0;
      if (f.age % 8 === 0) fxDust(f.x + f.w * 0.5 - f.facing * 24, foot, -f.facing, 1, '#ffffff');
      if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = n.time; f.v0 = 0.15; }
    } else if (f.s0 === 2) {
      f.vx = approach(f.vx, f.facing * n.push, 1400 * dt);
      f.v0 = Math.min(1, f.v0 + dt * 0.9); f.t0 -= dt;
      f.vt -= dt; if (f.vt <= 0) { f.vt = 0.26; foeSound(f, 'w06.engine'); }
      var lw = 18 + 30 * f.v0, lh = 24 + 34 * f.v0, lx = f.facing > 0 ? f.x + f.w : f.x - lw;
      if (f.age % 4 === 0) fxDust(lx + lw * 0.5 + f.facing * lw * 0.5, foot, f.facing, 2, '#ffffff');
      w6Either(ploughLoad, f, lx, lw, lh);
      fx = f.x + f.w * 0.5 + f.facing * (f.w * 0.5 + 10);
      var edge = f.grounded && !w6Floor(fx, foot, TS * 0.8);
      if (edge || f.hitX === f.facing || f.t0 <= 0) {
        // Its load goes: over the edge, which may be what somebody wanted.
        var gap = edge ? snowgapAt(fx + f.facing * 12, foot) : null;
        if (gap) snowgapFill(gap);
        foeSound(f, edge ? 'w06.burst' : 'w06.fill'); w6Puff(lx + lw * 0.5, foot - lh * 0.4, 6, f.facing);
        f.v0 = 0; f.vx = 0; f.s0 = 3; f.t0 = n.rest;
      }
    } else {
      f.vx = 0; f.t0 -= dt;
      if (f.age % 7 === 0) puff(f.x + f.w * 0.5 - f.facing * f.w * 0.36, f.y - 8, -f.facing * 20, -90, 1, '#b4bcc8');
      if (f.t0 <= 0) { f.s0 = 0; f.t0 = 0.5; f.t1 = 0; }
    }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how, dirX) {
    if (how === 'stomp') { if (f.s0 === 2) { f.s0 = 3; f.t0 = f.num.rest; f.v0 = 0; } return; }
    if (how === 'mail' && dirX === -f.facing) return 'block';
  },
  anim: function (f) {
    if (f.stunT > 0 || (f.hurtT > 0 && f.s0 !== 1 && f.s0 !== 2)) return 'plough.hurt';
    if (f.s0 === 1) return w6Wind(f, 'plough.push', 0.4);
    if (foeFiring(f)) return w6Hold(f, 'plough.push', foeFiring(f) < 0.6 ? 0.05 : 0.25);
    if (f.s0 === 2) return w6Hold(f, 'plough.push', f.v0 < 0.5 ? 0.45 : 0.65);
    if (f.s0 === 3) return w6Hold(f, 'plough.push', 0.95);
    f.rate = Math.abs(f.vx) > 5 ? 0.8 : 0.25;
    return 'plough.move';
  },
  paint: function (f, cx, cy) {
    var shake = f.s0 === 1 ? (f.age >> 1 & 1) * 2 - 1 : 0, x = Math.round(f.x + f.w * 0.5 - cx) + shake, foot = Math.round(f.y + f.h - cy);
    if (!sprDrawAnim(bx, f.anim, x, foot, f.facing < 0, f.def.pal)) return false;
    if (f.v0 > 0.02) {                                                  // the load, rolling over itself
      var w = 18 + 30 * f.v0, h = 24 + 34 * f.v0, q = x + f.facing * (f.w * 0.5 + w * 0.42), a = f.age * 0.3;
      w6Ball(q + f.facing * w * 0.34, foot - h * 0.24, h * 0.28, 0); w6Ball(q - f.facing * 3, foot - h * 0.42, h * 0.44, 0);
      w6Ball(q + Math.cos(a) * 7 * f.facing, foot - h * 0.78 + Math.sin(a) * 5, h * 0.24, 0); w6Ball(q + f.facing * w * 0.2, foot - 7, 9, 0);
    }
    return true;
  },
  draw: function (f, cx, cy) {
    var x = f.x - cx, y = f.y - cy, foot = y + f.h, d = f.facing;
    thR(W6.ink, x + 4, foot - 16, f.w - 8, 16); thBox(x + 8, y + 8, f.w - 16, f.h - 22, '#f8b440', '#ffe8a0', '#c87820'); thR(W6.ink, d > 0 ? x + f.w - 8 : x, y + 4, 8, f.h - 4); thR('#b4bcc8', d > 0 ? x + f.w - 6 : x + 2, y + 6, 4, f.h - 8);
  }
});

// The snow in front of its blade: is he in it?
function ploughLoad(f, lx, lw, lh) {
  var foot = f.y + f.h;
  if (P.invulnT > 0 || P.ryeT > 0 || P.x >= lx + lw || P.x + P.w <= lx || P.y >= foot || P.y + P.h <= foot - lh + 6) return false;
  playerHurt(foeVal(f.def.touch, f) | 0, f.facing); w6Puff(lx + lw * 0.5, foot - lh * 0.5, 4, f.facing);
  return true;
}

// --- Icicle row ----------------------------------------------------------------------
// Each one is an enemy of its own, hung on the ceiling above where it is placed;
// neighbours within three tiles are a row. s0: 0 asleep, 1 waking (t1 is its wait
// behind the first), 2 falling, 3 standing in the snow as a step, 4 going.
var FOE_ICICLE = foeKind({
  id: 'icicle', name: 'ICICLE', w: 0.8, h: 1.7, hp: 2, touch: 15, score: 50, flies: true, heavy: true, stun: 0, col: '#8cd0e4',
  stomp: 'solid', brim: 8,
  num: { tell: 0.8, pace: 408, ahead: 12, stay: 3 },
  revive: function (f) {
    var tx = Math.floor((f.homeX + f.w * 0.5) / TS), ty = Math.floor((f.homeY + f.h * 0.5) / TS), k = 0;
    while (k < 16 && ty > 0 && !isBlocking(tileAt(tx, ty))) { ty--; k++; }
    if (isBlocking(tileAt(tx, ty)) && k > 0) f.y = f.py = f.homeY = (ty + 1) * TS;
    f.x = f.px = tx * TS + (TS - f.w) * 0.5;
  },
  step: function (f, dt) {
    var n = f.num;
    if (f.s0 !== 2) f.safeT = 0.05;                                     // hanging or standing it is only ice
    if (f.s0 === 0) {
      var dx = -w6Mid(f), v = Math.abs(P.vx), under = P.y > f.y && P.y - f.y < TS * 15;
      // The first of a row goes when it will just miss him if he keeps running.
      if (under && (Math.abs(dx) < TS * 1.3 || (dx * P.vx > 0 && v > 140 && Math.abs(dx) < Math.min(n.ahead * TS, v * (n.tell + 0.12))))) icicleRow(f);
    } else if (f.s0 === 1) {
      f.t1 -= dt;
      if (f.t1 <= 0 && !foeTell(f, f.v1 || n.tell)) { f.s0 = 2; f.vy = 60; foeSound(f, 'w06.crack'); fxChips(f.x + f.w * 0.5, f.y + 4, 4, '#ffffff'); }
    } else if (f.s0 === 2) {
      foeGravity(f, dt, 3000);
      if (f.grounded) { f.s0 = 3; f.t0 = n.stay; f.vy = 0; f.hp = Math.min(f.hp, 2); foeSound(f, 'w06.fill'); fxCloud(f.x + f.w * 0.5, f.y + f.h, 1, 2, '#ffffff'); fxCloud(f.x + f.w * 0.5, f.y + f.h, -1, 2, '#ffffff'); feelShake(0.15); }
    } else {
      f.t0 -= dt; foeGravity(f, dt, 3000);
      if (f.t0 < 0) { fxChips(f.x + f.w * 0.5, f.y + f.h * 0.5, 9, '#8cd0e4'); foeSound(f, 'w06.crack'); f.alive = false; f.dieT = 0; }
    }
  },
  hit: function (f, how) {
    if (f.s0 === 0 || (f.s0 === 1 && how === 'mail')) {                 // shot down: his own doing, so it is quick
      if (f.s0 === 0) { f.s0 = 1; f.t1 = 0; } f.v1 = 0.3; f.tellT = Math.min(f.tellT, 0.3);
      if (how === 'mail') return 'eat';
    }
    if (f.s0 === 2 && how === 'mail') f.hp = 1;                         // out of the air
  },
  anim: function (f) {
    if (f.s0 === 0) return f.hurtT > 0 ? 'icicle.hurt' : 'icicle.hang';
    if (f.s0 === 1) return f.t1 > 0 ? 'icicle.hang' : w6Hold(f, 'icicle.fall', foeTelling(f) < 0.35 ? 0 : 0.3);
    if (f.hurtT > 0) return 'icicle.hurt';
    return f.s0 === 2 ? w6Hold(f, 'icicle.fall', 0.3) : w6Hold(f, 'icicle.fall', f.t0 > n6Stay(f) - 0.12 ? 0.55 : 0.8);
  },
  paint: function (f, cx, cy) {
    var j = (f.s0 === 1 && f.t1 <= 0) || (f.s0 === 3 && f.t0 < 0.7) ? (f.age >> 1 & 1) * 4 - 2 : 0, x = Math.round(f.x + f.w * 0.5 - cx) + j, y = Math.round(f.y + f.h - cy);
    if (f.s0 >= 2) return sprDrawAnim(bx, f.anim, x, y + (f.s0 === 3 ? 2 : 0), false, f.def.pal);
    // Hung by its frill, whatever size it is painted: its top on the ceiling.
    var c = f.anim ? SPR.clips[f.anim.clip] : null; if (!c) return false;
    thR(W6.white, x - 15, y - f.h - 2, 30, 4);
    return sprDrawAnim(bx, f.anim, x, y - f.h - 4 + c.oy, false, f.def.pal);
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx), y = Math.round(f.y - cy), i;
    for (i = 0; i < f.h; i += 2) { var w = Math.max(2, Math.round(f.w * (1 - i / f.h) / 2) * 2), q = x + (f.w - w) / 2; thR(W6.ice0, q - 2, y + i, w + 4, 2); thR(W6.ice2, q, y + i, w, 2); thR(W6.white, q, y + i, 2, 2); }
    w6Ball(x + 4, y + 4, 6, 0); w6Ball(x + f.w - 4, y + 4, 6, 0); w6Ball(x + f.w / 2, y + 5, 7, 0); thR(W6.ink, x + 6, y + 16, 3, 4); thR(W6.ink, x + f.w - 9, y + 16, 3, 4);
  }
});
function n6Stay(f) { return f.num.stay; }
var W6Row = [];
function icicleRow(first) {
  var i, k, a, b, grew = true;
  W6Row.length = 0; W6Row.push(first);
  while (grew) {
    grew = false;
    for (i = 0; i < Foes.n; i++) {
      a = Foes.a[i];
      if (a.kind !== first.kind || !a.alive || a.s0 !== 0 || W6Row.indexOf(a) >= 0) continue;
      for (k = 0; k < W6Row.length; k++) { b = W6Row[k]; if (Math.abs(a.x - b.x) < TS * 3.3 && Math.abs(a.y - b.y) < TS * 4) { W6Row.push(a); grew = true; break; } }
    }
  }
  W6Row.sort(function (p, q) { return Math.abs(p.x - first.x) - Math.abs(q.x - first.x); });
  for (i = 0; i < W6Row.length; i++) { W6Row[i].s0 = 1; W6Row[i].t1 = Math.abs(W6Row[i].x - first.x) / first.num.pace; W6Row[i].awake = true; }
}

// --- Ram --------------------------------------------------------------------------------
// s0: 0 grazing, 1 scraping, 2 charging, 3 skidding to a stop. Dazed is the
// engine's stun. v0 where the charge began.
var FOE_RAM = foeKind({
  id: 'ram', name: 'RAM', w: 2, h: 1.7, hp: 3, touch: 18, score: 200, heavy: true, col: '#fcd0b8',
  num: { tell: 0.9, speed: 480, sight: 11, far: 17, rest: 0.9, daze: 2, walk: 40 },
  // A block of ice off his horns, at the height of a head.
  fire: { see: 18, near: 7, high: 8, every: 3.2, tell: 0.6,
    ok: function (f) { return f.s0 === 0 && f.grounded && w5Fair(f, 245) && w6Way(f); },
    go: function (f) { w6Flat(f, f.facing, 245, W6_BLOCK, 'w06.butt'); fxChips(f.x + f.w * 0.5 + f.facing * 30, f.y - 8, 4, '#d8f8f8'); } },
  over: function (f, cx, cy) { var k = foeFiring(f); if (k) w5Map(W6_ICEM, W6_ICEC, Math.round(f.x - cx + f.w * 0.5 + f.facing * 24), Math.round(f.y - cy + f.h - 67 - 26 * Math.sin(Math.min(1, k * 1.05) * Math.PI)), Math.floor(k * 8) & 3, false); },
  revive: function (f) { f.v1 = f.homeX; },                             // where he grazes: it goes with him, his home does not, or he would come back inside a snow wall that stands again
  step: function (f, dt) {
    var n = f.num, foot = f.y + f.h;
    w6Hug(f);
    if (f.s0 === 0) {
      f.t0 -= dt; f.t1 += dt;
      if (Math.abs(f.x - f.v1) > TS * 3 && f.t1 > 1) { f.facing = f.x > f.v1 ? -1 : 1; f.t1 = 0; }
      f.vx = f.t1 % 3 < 1.6 && w6Floor(f.x + f.w * 0.5 + f.facing * f.w * 0.5, foot, TS) ? f.facing * n.walk : 0;
      if (f.t0 <= 0 && f.grounded && w6Near(f, n.sight, 3, 2.5) && !w6Owes(f, dt, 7.5)) { f.facing = w6Mid(f) >= 0 ? 1 : -1; f.s0 = 1; f.vx = 0; w6Off(f); }
    } else if (f.s0 === 1) {
      f.vx = 0;
      if (f.age % 18 === 0) { foeSound(f, 'w06.hoof'); fxDust(f.x + f.w * 0.5 + f.facing * 14, foot, -f.facing, 3, '#ffffff'); }
      if (!foeTell(f, n.tell)) { f.s0 = 2; f.v0 = f.x; f.t0 = 0; }
    } else if (f.s0 === 2) {
      f.t0 += dt;
      f.vx = approach(f.vx, f.facing * n.speed, 2600 * dt);
      if (f.age % 9 === 0 && f.grounded) { foeSound(f, 'w06.hoof'); fxDust(f.x + f.w * 0.5 - f.facing * 20, foot, -f.facing, 2, '#ffffff'); }
      snowBurst(f.x + f.facing * 16, f.y, f.w, f.h - 6, f.facing);
      w6Bowl(f, f.x, f.y, f.w, f.h, 3, f.facing);
      if (f.hitX === f.facing && f.t0 > 0.05) {
        f.vx = -f.facing * 120; f.vy = -240; f.grounded = false; f.stunT = n.daze; f.s0 = 3; f.t0 = 0.1;
        foeSound(f, 'w06.butt'); feelHit(0.45, f.x, f.y); fxStar(f.x + f.w * 0.5 + f.facing * f.w * 0.5, f.y + 10, 6); fxChips(f.x + f.w * 0.5 + f.facing * f.w * 0.5, f.y + 20, 5, '#cfe6f5');
      } else if (f.grounded && Math.abs(f.x - f.v0) > n.far * TS) { f.s0 = 3; f.t0 = n.rest; }
    } else {
      f.vx = approach(f.vx, 0, 1500 * (f.grip || 1) * dt); f.t0 -= dt;
      if (Math.abs(f.vx) > 60 && f.age % 4 === 0) fxDust(f.x + f.w * 0.5 + f.facing * 26, foot, f.facing, 2, '#ffffff');
      if (f.t0 <= 0) { f.s0 = 0; f.t0 = 0.45; f.v1 = f.x; }
    }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how, dirX) {
    if (how === 'stomp') { if (f.stunT > 0.6) return 1; if (f.s0 !== 0) { f.s0 = 3; f.t0 = 0.4; } return; }
    if (how === 'mail' && dirX === -f.facing && f.stunT <= 0) return 'block';     // those are horns
  },
  anim: function (f) {
    if (f.stunT > 0) return f.hurtT > 0 ? 'ram.hurt' : w6Hold(f, 'ram.charge', 0.95);
    if (f.s0 === 1) return w6Two(f, 'ram.charge', 0.05, 0.25, 9);
    if (foeFiring(f)) return w6Hold(f, 'ram.charge', foeFiring(f) < 0.8 ? 0.25 : 0.05);      // head down, and up with it
    if (f.s0 === 2) return w6Two(f, 'ram.charge', 0.45, 0.65, 5);
    if (f.hurtT > 0) return 'ram.hurt';
    if (f.s0 === 3) return w6Hold(f, 'ram.charge', 0.25);
    f.rate = Math.abs(f.vx) > 5 ? 0.7 : 0;
    return 'ram.move';
  },
  paint: function (f, cx, cy) {
    var x = Math.round(f.x + f.w * 0.5 - cx), foot = Math.round(f.y + f.h - cy), d = f.facing;
    if (f.s0 === 1) x -= Math.round(d * 7 * foeTelling(f));             // leaning back into it
    if (!sprDrawAnim(bx, f.anim, x, foot, d < 0, f.def.pal)) return false;
    if ((f.s0 === 1 || f.s0 === 2) && f.age % 24 < 14) {                // steam
      var k = f.age % 24, q = x + d * (f.w * 0.5 + 10 + k * 1.4); w6Ball(q, foot - 22 - k * 0.4, 3 + k * 0.3, 3); w6Ball(q - d * 8, foot - 27 - k * 0.3, 2 + k * 0.2, 3);
    }
    return true;
  },
  draw: function (f, cx, cy) {
    var x = f.x - cx, y = f.y - cy, foot = y + f.h, d = f.facing, mx = x + f.w * 0.5;
    thR(W6.ink, x + 14, foot - 12, 6, 12); thR(W6.ink, x + f.w - 20, foot - 12, 6, 12); w6Ball(mx - d * 8, foot - 28, 22, 0); w6Ball(mx - d * 20, foot - 24, 16, 0);
    thR(W6.ink, mx + d * 14 - 11, y + 10, 24, 26); thR('#9c7048', mx + d * 14 - 9, y + 12, 20, 22); thR(W6.wood0, mx + d * 14 - 13, y + 6, 10, 14); thR(W6.wood0, mx + d * 14 + 5, y + 6, 10, 14);
  }
});

// --- Old friends in winter clothes ----------------------------------------------------------
// The husky does not stop where it lands: it slides on, so jump it later than a dog.
foeVariant(FOE_DOG, 'husky', {
  name: 'HUSKY', pal: { '#9a7550': '#8c9cb8' }, col: '#cfe6f5', hp: function () { return TUNE.dogHp + 1; },
  // It has found out that a snowball rolls if one pushes it with one's nose.
  fire: { see: 18, near: 6, high: 8, every: 3.6, tell: 0.55,
    ok: function (f) { return f.grounded && w5Fair(f, 250) && w6Way(f); },
    go: function (f) { w6Flat(f, f.facing, 250, W6_NOSED, 'w06.swish'); } },
  over: function (f, cx, cy) { var k = foeFiring(f); if (k) w6Roll(Math.round(f.x - cx + f.w * 0.5 + f.facing * (34 - (k > 0.8 ? 6 : 0))), Math.round(f.y - cy + f.h - 3 - 10 * Math.min(1, k * 1.4)), 4 + Math.round(8 * Math.min(1, k * 1.4)), k * 6 * f.facing, false); },
  anim: function (f) { return foeFiring(f) ? foeFiring(f) < 0.8 ? 'dog.coil' : 'dog.land' : FOE_DEFS[FOE_DOG].anim(f); },
  step: function (f, dt) {
    var was = f.vx;
    w6Hug(f);
    stepDog(f, dt);
    if (f.grounded && f.vx === 0 && Math.abs(was) > 12 && f.hurtT <= 0) {
      f.vx = approach(was, 0, 420 * dt); if (f.age % 5 === 0) fxDust(f.x + f.w * 0.5, f.y + f.h, was > 0 ? -1 : 1, 1, '#ffffff');
      if (f.age % 16 === 0) foeSound(f, 'slide');
    }
  }
});
// The frost drone comes out of its dive in a shell of ice: meet it on the way down, or give it one letter more.
foeVariant(FOE_DRONE, 'frost', {
  name: 'FROST DRONE', pal: { '#6a7686': '#5c9cd0' }, col: '#8cd0e4',
  // It lets go of the icicle it has grown: at him, or a little ahead of him if he runs, so that running is not all it takes.
  fire: { see: 14, near: 5, high: 9, every: 3.8, tell: 0.75, sight: true,
    ok: function (f) { return f.s0 === 0 && w5Stays(f, f.def.fire.tell); },
    go: function (f) { if (!w5Now(f, 265)) return; w6Ahead(f.x + f.w * 0.5, f.y + f.h + 6, 265, 0.5, W6_SHARD); foeSound(f, 'w06.crack'); } },
  over: function (f, cx, cy) {
    var k = foeFiring(f), x = Math.round(f.x - cx + f.w * 0.5), y = Math.round(f.y - cy + f.h), i, w, n = Math.round(5 + 9 * k); if (!k) return;
    for (i = 0; i < n; i++) { w = Math.max(2, Math.round((1 - i / n) * 7) * 2); thR(W6.ink, x - w / 2 - 2, y + i * 2, w + 4, 4); }
    for (i = 0; i < n; i++) { w = Math.max(2, Math.round((1 - i / n) * 7) * 2); thR(W6.ice2, x - w / 2, y + i * 2, w, 2); thR(W6.white, x - w / 2, y + i * 2, Math.max(2, w >> 1), 2); }
  },
  anim: function (f) { return foeFiring(f) ? 'drone.lock' : FOE_DEFS[FOE_DRONE].anim(f); },
  step: function (f, dt) {
    var was = f.s0;
    stepDrone(f, dt);
    if (was === 1 && f.s0 === 2) { foeSound(f, 'w06.crack'); fxChips(f.x + f.w * 0.5, f.y + f.h, 8, '#d8f8f8'); fxRing(f.x + f.w * 0.5, f.y + f.h, 46, '#8cd0e4'); f.shield = 1; }
    if (f.s0 === 0) f.shield = 0;
  },
  // In its shell of ice on the way back up, the first letter only cracks it.
  hit: function (f, how) { if (f.shield > 0 && how === 'mail') { f.shield = 0; foeSound(f, 'w06.crack'); fxChips(f.x + f.w * 0.5, f.y + f.h * 0.5, 7, '#8cd0e4'); return 'block'; } }
});
