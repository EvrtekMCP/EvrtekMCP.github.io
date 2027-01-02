'use strict';
// World 8, Dead Letter Office. The five enemies of this world. All of them turn on lightAt() (w08-things.js).
//
//   MOTH          eats the lamps, follows his letters.       Which lamp can I spare?
//   FILING STATUE moves only in the dark and unseen.         What is behind me?
//   SNUFFER       puts the lamps out, runs when lit.         Chase him, or stay in the light?
//   PAPER GHOST   solid only in lamplight.                   Where do I want to be when it comes?
//   ECHO          does what he did, 1.5 s later.             Can I leave my own past behind?
//
// And from a distance (fire:, js/enemy.js): the snuffer putts a burning candle along the floor (jump), the statue shoots a file out of its top
// drawer at the height of his head (lie down), the moth coughs up the lamp it has had (off the mark), the ghost folds a dart that swoops down and skims the floor (jump).
// Each carries its own light, and lights its thrower while it winds up: no shot out of nowhere in the dark.
//
// Two fields only this world reads: `eyes(f, cx, cy)` is drawn on top of the dark, `shine(f)` rubs a little
// of the dark away round it.

function w8Mid(f) { return f.x + f.w * 0.5; }
function w8Eyes(x, y, gap, col, h) {
  x = Math.round(x); y = Math.round(y);
  bx.fillStyle = col; bx.fillRect(x - gap - 2, y, 4, h || 4); bx.fillRect(x + gap - 2, y, 4, h || 4);
}
// Furniture and luggage that is an enemy has a little of the light a parcel has: in the dark he can see that something stands there.
function w8Dusty(f) { w8Lit(f); if (f.s0 === 0) w8Rub(w8Mid(f), f.y + f.h * 0.5, Math.max(f.w, f.h) * 0.5 + 30, 0.5); }
// The dark lifts off whoever makes ready to shoot, as it does for every other wind-up (w8Paint), and stays off a moment after.
function w8Lit(f) { if (foeFiring(f) > 0 || (f.def.fire && w7Fired(f, 0.3))) w8Rub(w8Mid(f) + f.facing * 14, f.y + f.h * 0.5, Math.max(f.w, f.h) * 0.62 + 50, 0.92); }
function w8Pose(f, cx, cy, clip, frame, alpha, dx, dy) {
  var old = bx.globalAlpha; bx.globalAlpha = old * (alpha === undefined ? 1 : alpha);
  var ok = sprDraw(bx, clip, frame, Math.round(f.x - cx) + f.w * 0.5 + (dx || 0), Math.round(f.y - cy) + f.h + (dy || 0), f.facing < 0, f.def.pal);
  bx.globalAlpha = old;
  return ok;
}
// Footing one step ahead, no more than `drop` tiles down.
function w8Floor(f, dir, drop) {
  var x = dir > 0 ? f.x + f.w + 6 : f.x - 6, y = f.y + f.h, c = Math.floor(x / TS), r = Math.floor((y + 2) / TS), i, v;
  for (i = 0; i <= drop; i++) { v = tileAt(c, r + i); if (isBlocking(v) || v === ONEWAY) return true; }
  return surfaceBelow(x, y - 4, drop * TS + 8) >= 0;
}
function w8Near(f, tiles, up) { return Math.abs(P.x + P.w * 0.5 - w8Mid(f)) < tiles * TS && Math.abs(P.y + P.h - f.y - f.h) < (up || 5) * TS; }
// Fly towards a point, slowing down for it.
function w8Fly(f, x, y, v, dt) {
  var dx = x - w8Mid(f), dy = y - (f.y + f.h * 0.5), d = Math.sqrt(dx * dx + dy * dy) || 1, s = Math.min(v, d * 5), k = Math.min(1, dt * 7);
  f.vx += (dx / d * s - f.vx) * k; f.vy += (dy / d * s - f.vy) * k;
  f.dropThrough = true;
  moveEntity(f, f.vx * dt, f.vy * dt); f.grounded = false;
  return d;
}
// The nearest burning lamp round its home. `reach`: how many tiles over its feet it can be, 0 for any height.
function w8Lamp(f, leash, reach, not) {
  w8List();
  var best = null, bd = 1e9, home = f.homeX + f.w * 0.5, i, q, d;
  for (i = 0; i < W8.lamps.length; i++) {
    q = W8.lamps[i];
    if (!q.on || q.i + 1 === not || Math.abs(lampX(q) - home) > leash) continue;
    if (reach && (lampY(q) > f.y + f.h || lampY(q) < f.y + f.h - reach * TS)) continue;
    d = Math.abs(lampX(q) - w8Mid(f)) + (reach ? 0 : Math.abs(lampY(q) - f.y) * 0.5);
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}

// --- Moth --------------------------------------------------------------------
// s0: 0 flying to the light, 1 eating it (the wind-up), 2 full, 3 no lamp left: his lantern will do (the
// wind-up of that), 4 the flutter at him. t2 a letter has its eye, v0 v1 where. s2 the lamp, plus one.
function mothStep(f, dt) {
  var n = f.num, leash = f.leash || n.leash * TS, ex = w8Mid(f), ey = f.y + f.h * 0.5, i, m, d, bd = n.nose * TS, q;
  if (f.s0 < 2 && f.hurtT <= 0) {
    for (i = 0; i < Toss.n; i++) {                     // a letter in the air is the brightest thing there is
      m = Toss.a[i]; d = Math.abs(m.x - ex) + Math.abs(m.y - ey);
      if (d < bd) { bd = d; f.v0 = m.x; f.v1 = m.y; if (f.t2 <= 0) foeSound(f, 'w08.flutter'); f.t2 = 0.9; f.s0 = 0; }
    }
    if (f.t2 > 0) {
      f.t2 -= dt; f.facing = f.v0 >= ex ? 1 : -1;
      if (Math.abs(ex - f.homeX) > leash * 1.4) f.t2 = 0;
      w8Fly(f, f.v0, f.v1, n.chase, dt); return;
    }
  }
  if (f.s0 === 0) {
    q = w8Lamp(f, leash, 0);
    if (q) {
      f.s2 = q.i + 1; f.facing = lampX(q) >= ex ? 1 : -1;
      if (w8Fly(f, lampX(q) - f.facing * 20, lampY(q) - 2 + Math.sin(f.age * 0.12) * 14, n.speed, dt) < 18) { f.s0 = 1; f.vt = 0; }
      return;
    }
    // Nothing burns. It hangs about over his lantern, and after a while it wants that.
    f.t0 -= dt;
    var near = w8Near(f, 11, 9), px = P.x + P.w * 0.5, side = ex >= px ? 1 : -1;
    f.facing = near ? -side : f.facing;
    var gx = near ? Math.max(f.homeX - leash, Math.min(f.homeX + leash, px + side * 4 * TS)) : f.homeX + f.w * 0.5;
    w8Fly(f, gx, (near ? P.y - 2 * TS : f.homeY + f.h * 0.5) + Math.sin(f.age * 0.07) * 12, n.speed * 0.9, dt);
    if (!near) f.t0 = 1.4;
    else if (f.t0 <= 0 && Math.abs(ex - px) < 7 * TS) f.s0 = 3;
  } else if (f.s0 === 1) {
    q = Things.a[f.s2 - 1];
    f.vx *= 0.8; f.vy = Math.sin(f.age * 0.3) * 16; moveEntity(f, f.vx * dt, f.vy * dt);
    if (!q || !q.on) { f.s0 = 0; return; }
    q.n0 = foeTelling(f);
    if ((f.vt -= dt) <= 0) { foeSound(f, 'w08.munch'); f.vt = 0.28; }
    if (!foeTell(f, n.tell)) { lampOut(q, f); f.s0 = 2; f.t0 = n.rest; foeSound(f, 'w08.burp'); }
  } else if (f.s0 === 2) {
    f.t0 -= dt; f.vx *= 0.9; f.vy += (26 - f.vy) * dt * 3;         // too full to fly well
    moveEntity(f, f.vx * dt, f.vy * dt); if (f.t0 <= 0) { f.s0 = 0; f.t0 = 1.2; }
  } else if (f.s0 === 3) {
    f.vx *= 0.85; f.vy = -18 * foeTelling(f); moveEntity(f, f.vx * dt, f.vy * dt); f.facing = P.x + P.w * 0.5 >= ex ? 1 : -1;
    if (!foeTell(f, n.tell)) {
      var dx = P.x + P.w * 0.5 - ex, dy = P.y + P.h * 0.4 - ey; d = Math.sqrt(dx * dx + dy * dy) || 1;
      f.vx = dx / d * n.dash; f.vy = dy / d * n.dash; f.s0 = 4; f.t0 = Math.min(0.9, d / n.dash + 0.18); foeSound(f, 'w08.flutter');
    }
  } else {
    f.t0 -= dt; f.dropThrough = f.y + f.h < P.y + P.h - 8; moveEntity(f, f.vx * dt, f.vy * dt);
    if (f.t0 <= 0 || f.hitX || f.hitY) { f.s0 = 2; f.t0 = n.rest; f.vx *= 0.3; f.vy = -60; }
  }
}
// Somebody's reading lamp, still burning. It did not agree with it.
var MOTH_LAMP = { dmg: 11, r: 11, g: 1000, life: 4, floor: true, draw: function (s, cx, cy) {
  fireMark(s, cx, cy);
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), q = Math.floor(s.age * 9), i, n;
  for (i = 3; i > 0 && !s.sent; i--) { n = 12 - i * 2; thR('#a83c1c', Math.round(x - s.vx * 0.04 * i) - (n >> 1) + (q + i) % 3 * 3 - 3, Math.round(y - s.vy * 0.04 * i) - (n >> 1), n, n); thR('#ffb040', Math.round(x - s.vx * 0.04 * i) - (n >> 1) + (q + i) % 3 * 3 - 1, Math.round(y - s.vy * 0.04 * i) - (n >> 1) + 2, n - 4, n - 4); }
  w7PixAt(w7Pix('lamp8', [
    '...KKKKKK...', '..KyYYYYoK..', '.KyYWWYYYoK.', '.KYWWWWYYoK.', 'KyYWWWYYYYoK', 'KyYYWWYYYOoK', 'KoYYYWYYOOoK', '.KoYYYYOOoK.', '..KoOOOOoK..', '..KKKKKKKK..', '..KBbBbBdK..', '..KKKKKKKK..', '...KbBbdK...', '....KKKK....'],
    { K: '#1a1018', y: '#ffe08a', Y: '#ffd24a', W: '#fffbe0', O: '#f08a2c', o: '#c8541c', B: '#f0cc6c', b: '#c8984c', d: '#7c5028' }), q, x, y);
}, land: function (s) { fxSpark(s.x, s.y, 0, 8, '#ffb040'); fxChips(s.x, s.y, 6, '#ffe08a'); sfx('w03.coal', s.x, s.y); } };
function mothMouth(f) { return w8Mid(f) + f.facing * 24; }
var FOE_MOTH = foeKind({
  id: 'moth', name: 'MOTH', w: 1.5, h: 1.2, hp: 2, score: 120, flies: true, col: '#c98b3c',
  touch: function (f) { return f.s0 === 4 ? 10 : 0; },
  num: { speed: 105, chase: 215, dash: 380, tell: 1, rest: 1.1, leash: 13, nose: 7 },
  revive: function (f) { f.t0 = 1.4; },
  // On the wing, and also while it is after a letter: whoever only throws and runs is not let off.
  fire: {
    see: 15, every: 3, tell: 0.7, high: 15, hold: false,
    ok: function (f) { return (f.s0 === 0 || f.s0 === 2) && P.y > f.y - TS; },
    go: function (f) { if (w7Lob(f, mothMouth(f), f.y + f.h * 0.6, 1.25, f.fireN & 1 ? 0.35 : 0.8, MOTH_LAMP)) foeSound(f, 'w08.burp'); }
  },
  over: function (f, cx, cy) { w7Held(f, MOTH_LAMP, mothMouth(f) + f.facing * 6, f.y + f.h * 0.6, cx, cy); },
  step: mothStep,
  hit: function (f, how) { if (how === 'stomp') { f.t2 = 0; if (f.s0 === 1 || f.s0 === 3) f.s0 = 0; } },
  anim: function (f) {
    if (foeOuch(f)) return 'moth.hurt';
    if (foeFiring(f) > 0) { f.facing = P.x + P.w * 0.5 >= w8Mid(f) ? 1 : -1; f.rate = 2; if (f.anim.done) f.anim.t = 0; return 'moth.munch'; }
    if (f.s0 === 1) { f.rate = f.num.tell > 0 ? 4 / 7 / f.num.tell * 1.9 : 1; if (f.anim.done) f.anim.t = 0; return 'moth.munch'; }
    f.rate = f.s0 === 2 ? 0.6 : f.s0 >= 3 || f.t2 > 0 ? 2 : 1.2;
    return 'moth.move';
  },
  shine: function (f) { w8Lit(f); if (f.s0 === 2) w8Rub(w8Mid(f), f.y + f.h * 0.5, 92, 0.85); else w8Rub(w8Mid(f), f.y + f.h * 0.5, 50, 0.35); },
  // Full, its belly glows: that is the light it has eaten, and the moment to throw.
  eyes: function (f, cx, cy) {
    var x = w8Mid(f) - cx, y = f.y - cy;
    if (f.s0 === 2 && f.stunT <= 0) drawHalo(x, y + f.h * 0.6, 56, '#c98b3c', 0.9);
    w8Eyes(x + f.facing * 14, y + 13, 5, '#d8ccae', 3);
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx), y = Math.round(f.y - cy), up = Math.sin(f.age * 0.6) > 0 ? -10 : 2;
    thBox(x + 2, y + up, 20, 20, '#a08c6c', '#f8f0d8', '#6c5c48'); thBox(x + 14, y + 10, 26, 20, '#d8ccae', '#f8f0d8', '#c98b3c'); thBox(f.facing > 0 ? x + 30 : x, y + 2, 16, 18, '#7a4a56', '#a86068', '#401c28');
  }
});

// --- Filing Statue -----------------------------------------------------------
// s0: 0 furniture, 1 creeping, 2 a drawer rattles, 3 the drawer is out, 4 it slides shut
function cabinetSeen(f) {
  var dx = w8Mid(f) - P.x - P.w * 0.5;
  return dx * P.facing > -6 && Math.abs(dx) < 16 * TS && Math.abs(P.y + P.h - f.y - f.h) < 9 * TS &&
    (Math.abs(dx) < TS * 2 || hasLineOfSight(P.x + P.w * 0.5, P.y + 16, w8Mid(f), f.y + 20));
}
function cabinetHits(f) {      // the drawer, on its way out
  var x0 = f.facing > 0 ? w8Mid(f) : w8Mid(f) - 54, foot = f.y + f.h;
  if (P.x < x0 + 54 && P.x + P.w > x0 && P.y < foot - 49 && P.y + P.h > foot - 74) playerHurt(f.num.hurt, f.facing);
}
// A file, flat, at the height of his head: the top drawer is up there. Over a man lying down there is a hand's breadth of air.
var CABINET_HIGH = 67;
var CABINET_FILE = { dmg: 12, r: 11, life: 2.2, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx > 0 ? 1 : -1, q = Math.floor(s.age * 10), i;
  if (!s.sent) for (i = 1; i < 4; i++) { thR('#141e28', x - d * (18 + i * 11) - 5, y - 7 + (q + i * 2) % 3 * 5, 11, 7); thR(i & 1 ? '#f8f0d8' : '#a8c8d8', x - d * (18 + i * 11) - 4, y - 6 + (q + i * 2) % 3 * 5, 9, 5); }       // what falls out of it
  w7PixAt(w7Pix('file8', [
    '.KKKKKK.........', 'KMMMMMMKKKKKKKK.', 'KMWWWWWWWWWWWWWK', 'KwWwwWwwwWwwWWwK', 'KMMMMMMMMMMMMMMK', 'KMmRRRmmmmmmmmdK', 'KMmRWRmmmmmmmmdK', 'KMmRRRmmmmmmmddK', 'KmddddddddddddK.', '.KKKKKKKKKKKKK..'],
    { K: '#141018', M: '#ffdc8c', m: '#e0aa54', d: '#a06c34', W: '#fffdf0', w: '#a8b8c0', R: '#c83c32' }), d > 0 ? 0 : 2, x, y + (q & 1));
}, land: function (s) { fxPaper(s.x, s.y, s.vx > 0 ? -1 : 1, 5); sfx('w08.crumple', s.x, s.y); } };
// Its drawer is out to shoot, and for a moment after: a letter goes in there like any other time.
function cabinetOpen(f) { return f.s0 < 2 && (foeFiring(f) > 0.6 || w7Fired(f, 0.3)); }
function cabinetStep(f, dt) {
  var n = f.num, dx = P.x + P.w * 0.5 - w8Mid(f), far = Math.abs(dx), was = f.s0;
  f.vx = 0;
  if (f.s0 < 2) {
    if (isLit(w8Mid(f), f.y + f.h * 0.4) || w8Any(cabinetSeen, f) || !w8Near(f, n.range, 4)) f.s0 = 0;
    else {
      f.facing = dx >= 0 ? 1 : -1; f.s0 = 1;
      if (far < n.reach && Math.abs(P.y + P.h - f.y - f.h) < TS * 2) f.s0 = 2;
      else if (far >= n.reach && w8Floor(f, f.facing, 1)) f.vx = f.facing * n.speed;
      else f.s0 = 0;
    }
    if (was === 1 && f.s0 === 0) fxDust(w8Mid(f), f.y + f.h, 0, 2);      // caught at it
  } else if (f.s0 === 2) {
    // Once the drawer rattles, looking does not help any more. A lamp still does.
    if (isLit(w8Mid(f), f.y + f.h * 0.4, true)) { f.s0 = 0; foeSound(f, 'w08.creak'); }
    else if (!foeTell(f, n.tell)) { f.s0 = 3; f.t0 = n.open; f.n0 = 0; foeSound(f, 'w08.drawer'); feelShake(0.15); fxPaper(w8Mid(f) + f.facing * 40, f.y + 40, f.facing, 4); }
  } else if (f.s0 === 3) {
    f.t0 -= dt;
    if (f.t0 > n.open - 0.14) {
      f.vx = f.facing * 190;
      w8Any(cabinetHits, f);
    }
    if (f.t0 <= 0) { f.s0 = 4; f.t0 = 0.35; foeSound(f, 'w08.creak'); }
  } else { f.t0 -= dt; if (f.t0 <= 0) f.s0 = 0; }
  if (f.vx && f.s0 === 1 && cabinetAhead(f)) f.vx = f.s0 = 0;
  if (f.vx && !w8Floor(f, f.facing, 1)) f.vx = 0;
  foeGravity(f, dt, TUNE.dogGravity);
}
// Furniture does not walk into furniture: they queue behind his back.
function cabinetAhead(f) {
  for (var i = 0, o, d; i < Foes.n; i++) {
    o = Foes.a[i]; if (o === f || !o.alive || o.kind !== f.kind || Math.abs(o.y - f.y) >= f.h) continue;
    d = (o.x - f.x) * f.facing; if (d > 0 && d < f.w + 10) return true;
  }
  return false;
}
var FOE_CABINET = foeKind({
  id: 'cabinet', name: 'FILING STATUE', w: 1.6, h: 3, hp: 3, touch: 0, score: 250, heavy: true, stomp: 'solid', brim: 2, col: '#6c4034',
  num: { speed: 92, reach: 50, tell: 0.85, open: 1.25, hurt: 16, range: 15 },
  // Watched or not, in the light or not: to stand still it has to hold its feet, not its drawers.
  fire: {
    see: 15, every: 3, tell: 0.7, high: 2.5, sight: true,
    ok: function (f) { return f.s0 < 2 && f.grounded; },
    go: function (f) { if (!w7Firm(f, 280) || !w7Lets(f)) return; fireFlat(w8Mid(f) + f.facing * 34, f.y + f.h - CABINET_HIGH, f.facing, 280, CABINET_FILE); foeSound(f, 'w08.drawer'); fxPaper(w8Mid(f) + f.facing * 40, f.y + 34, f.facing, 2); }
  },
  step: cabinetStep,
  // Shut, it is furniture: solid oak. Open, the letters go in where they hurt.
  hit: function (f, how) { if (how === 'mail' && f.s0 !== 3 && !cabinetOpen(f)) return 'block'; if (how === 'stomp') return 'block'; },
  dead: function (f) { f.dieT = 0.02; drawersPut(f, w8Mid(f), f.y + f.h, f.facing); },
  anim: function (f) { return f.s0 === 1 ? 'cabinet.creep' : foeOuch(f) ? 'cabinet.hurt' : f.s0 ? 'cabinet.drawers' : 'cabinet.still'; },
  paint: function (f, cx, cy) {
    var w = f.hurtT > 0 || f.stunT > 0 ? 0 : foeFiring(f);
    if (w > 0) return w8Pose(f, cx, cy, 'cabinet.drawers', w > 0.6 ? 2 : 1, 1, Math.round(Math.sin(f.age * 1.3) * (1 + w * 2)));
    if (f.s0 < 2 && f.hurtT <= 0 && w7Fired(f, 0.3)) return w8Pose(f, cx, cy, 'cabinet.drawers', 3);
    if (f.s0 === 2) { var k = foeTelling(f); return w8Pose(f, cx, cy, 'cabinet.drawers', k > 0.6 ? 1 : 0, 1, Math.round(Math.sin(f.age * 1.3) * (1 + k * 2))); }
    if (f.s0 === 3 && f.hurtT <= 0) return w8Pose(f, cx, cy, 'cabinet.drawers', f.t0 > f.num.open - 0.05 ? 1 : (f.age >> 3) & 1 ? 2 : 3);
    if (f.s0 === 4) return w8Pose(f, cx, cy, 'cabinet.drawers', f.t0 > 0.18 ? 1 : 4);
    if (f.s0 === 0 && f.hurtT <= 0) return w8Pose(f, cx, cy, 'cabinet.still', isLit(w8Mid(f), f.y + 30) ? 0 : 1);
    return false;
  },
  shine: w8Dusty,
  eyes: function (f, cx, cy) { var w = foeFiring(f) > 0; if ((f.s0 || w) && f.stunT <= 0) w8Eyes(w8Mid(f) - cx + f.facing * 3, f.y - cy + 17, 8, f.s0 >= 2 || w ? '#fff0a8' : '#c98b3c', 3); },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx), y = Math.round(f.y - cy), i;
    for (i = 0; i < 3; i++) { thBox(x, y + i * 30, f.w, 32, '#6c4034', '#946044', '#48282c'); thR('#c8a450', x + f.w / 2 - 7, y + 14 + i * 30, 14, 4); }
    if (f.s0 === 3) thBox(f.facing > 0 ? x + f.w : x - 28, y + 30, 28, 24, '#946044', '#c98b3c', '#48282c');
  }
});

// --- Snuffer -----------------------------------------------------------------
// s0: 0 on his round, 1 the pole goes up, 2 pleased with himself, 3 running, 4 cornered
// s2 the lamp he is at, plus one. n0 one he could not reach, t2 for how long he has given it up.
// What is left of a candle he put out, lit again, and his pole for a club.
var SNUFFER_LOW = 13;
var SNUFFER_CANDLE = { dmg: 11, r: 12, life: 2.4, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx > 0 ? 1 : -1, q = Math.floor(s.age * 14), i;
  if (!s.sent) for (i = 1; i < 4; i++) { thR('#a83c1c', x - d * (6 + i * 9) - 4, y - 13 + (q + i) % 3 * 3, 10 - i * 2, 6); thR('#ffd24a', x - d * (6 + i * 9) - 3, y - 12 + (q + i) % 3 * 3, 8 - i * 2, 3); thR('#8c94a8', x - d * (8 + i * 10), y + 10, 6, 2); }
  w7PixAt(w7Pix('candle' + (q & 1) + (d > 0 ? 'r' : 'l'), [
    ['..oY..........', '...oYYo.......', '....oYWYo.....'], ['.....oY.......', '...oYYYo......', '.....YWWo.....']][q & 1].concat([
    '.....oWWo.....', '......KK......', '...KKKKKKKK...', '...KWWWWWwK...', '...KWwWWWwK...', '...KWWWWwsK...', '...KWWWWwsK...', 'KKKKKKKKKKKKKK', 'KBYBBBBBBBBbdK', '.KKbbbbbbddKK.', '...KKKKKKKK...']).map(function (r) { return d > 0 ? r : r.split('').reverse().join(''); }),
    { K: '#141018', o: '#f07828', Y: '#ffd24a', W: '#fffbe6', w: '#e4d4ac', s: '#b09468', B: '#e8c060', b: '#b88440', d: '#7c5028' }), 0, x, y - 1);
}, land: function (s) { fxSpark(s.x, s.y, 0, 5, '#ffb040'); fxChips(s.x, s.y, 5, '#fffbe6'); sfx('w03.coal', s.x, s.y); } };
function snufferStep(f, dt) {
  w7Roll(f, SNUFFER_CANDLE, SNUFFER_LOW, dt);
  var n = f.num, dx = P.x + P.w * 0.5 - w8Mid(f), q, dir, lit = isLit(w8Mid(f), f.y + f.h * 0.4);
  f.vx = 0;
  if (f.t2 > 0) { f.t2 -= dt; if (f.t2 <= 0) f.n0 = 0; }
  // Seen in the light, close by: off he goes, whatever he was doing.
  if (lit && (f.s0 < 2 || f.s0 === 4) && w8Near(f, n.shy, 3) && hasLineOfSight(P.x + P.w * 0.5, P.y + 20, w8Mid(f), f.y + 12)) {
    if (f.s0 !== 4 || Math.abs(dx) > TS * 2.5) { if (f.s0 !== 3) foeSound(f, 'w08.eek'); f.s0 = 3; f.t0 = 0.9; }
  }
  if (f.s0 === 3) {
    dir = dx >= 0 ? -1 : 1; f.facing = dir; f.t0 -= dt;
    if (!w8Floor(f, dir, 3) || f.hitX === dir) { f.s0 = 4; f.t0 = 1.4; f.facing = -dir; }
    else { f.vx = dir * n.run; if (f.t0 <= 0 && (!lit || !w8Near(f, n.shy + 1, 3))) f.s0 = 0; }
  } else if (f.s0 === 4) {
    f.facing = dx >= 0 ? 1 : -1; f.t0 -= dt; if (f.t0 <= 0) f.s0 = 0;          // back to the wall, shivering
  } else if (f.s0 === 2) {
    f.t0 -= dt; if (f.t0 <= 0) f.s0 = 0;
  } else if (f.s0 === 1) {
    q = Things.a[f.s2 - 1];
    if (!q || !q.on) f.s0 = 0;
    else {
      q.n0 = foeTelling(f) * 0.5;
      if (!foeTell(f, n.tell)) { lampOut(q, f); f.s0 = 2; f.t0 = n.rest; foeSound(f, 'w08.heh'); }
    }
  } else {
    q = w8Lamp(f, f.leash || n.leash * TS, n.pole, f.n0);
    if (q) {
      f.s2 = q.i + 1; dx = lampX(q) - w8Mid(f); f.facing = dx >= 0 ? 1 : -1;
      if (Math.abs(dx) < 26) f.s0 = 1;
      else if (!w8Floor(f, f.facing, 3) || f.hitX === f.facing) { f.n0 = q.i + 1; f.t2 = 4; }
      else f.vx = f.facing * n.speed;
    } else if (Math.abs(f.homeX - f.x) > 20) {
      f.facing = f.homeX > f.x ? 1 : -1;
      if (w8Floor(f, f.facing, 3) && f.hitX !== f.facing) f.vx = f.facing * n.speed * 0.6;
    }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
var FOE_SNUFFER = foeKind({
  id: 'snuffer', name: 'SNUFFER', w: 1.1, h: 1.8, hp: 3, touch: 0, score: 200, stun: 1.2, col: '#4f6b66',
  num: { speed: 84, run: 235, tell: 0.85, rest: 1.1, shy: 6, leash: 18, pole: 7 },
  fire: {
    see: 15, every: 2.8, tell: 0.7, high: 3, sight: true,
    ok: function (f) { return (f.s0 === 0 || f.s0 === 4) && f.grounded && w7Jumps(f); },          // on his round or in a corner, not with a lamp on his pole and not on the run
    go: function (f) { if (!w7Jumps(f) || !w7Firm(f, 275) || !w7Lets(f)) return; fireFlat(w8Mid(f) + f.facing * 32, f.y + f.h - SNUFFER_LOW, f.facing, 275, SNUFFER_CANDLE); f.v1 = f.facing; foeSound(f, 'w08.heh'); }
  },
  over: function (f, cx, cy) { w7Held(f, SNUFFER_CANDLE, w8Mid(f) + f.facing * 32, f.y + f.h - SNUFFER_LOW, cx, cy); },
  shine: w8Lit,
  step: snufferStep,
  hit: function (f) { if (f.s0 === 1) f.s0 = 0; },
  // Every flame he had under his cloak goes home.
  dead: function (f) {
    var me = Foes.a.indexOf(f) + 1, k = 0;
    for (var i = 0; i < W8.lamps.length; i++) if (W8.lamps[i].s1 === me && !W8.lamps[i].on) { lampLight(W8.lamps[i]); k++; }
    if (k) lightFlare(w8Mid(f), f.y + f.h * 0.5, TS * 5, 0.6);
  },
  anim: function (f) {
    if (foeOuch(f) || f.s0 === 4) return 'snuffer.hurt';
    f.rate = f.s0 === 3 ? 2 : Math.abs(f.vx) > 5 ? 0.9 : 0.35;
    return f.s0 === 1 || f.s0 === 2 ? 'snuffer.snuff' : 'snuffer.move';
  },
  paint: function (f, cx, cy) {
    if (foeOuch(f)) return false;
    var w = foeFiring(f);                                   // back goes the club, and down it comes
    if (w > 0) return w8Pose(f, cx, cy, 'snuffer.snuff', w < 0.25 ? 0 : 1, 1, w > 0.6 && (f.age >> 1) & 1 ? -f.facing : 0);
    if (f.s0 === 0 && w7Fired(f, 0.25)) { var d = f.facing; f.facing = f.v1; w = w8Pose(f, cx, cy, 'snuffer.snuff', 2); f.facing = d; return w; }      // looking after it, though he is on his way again
    if (f.s0 === 1) return w8Pose(f, cx, cy, 'snuffer.snuff', foeTelling(f) < 0.2 ? 0 : 1);
    if (f.s0 === 2) return w8Pose(f, cx, cy, 'snuffer.snuff', f.t0 > f.num.rest - 0.12 ? 2 : f.t0 > 0.25 ? 3 : 4, 1, 0, f.t0 < 0.8 && (f.age >> 2) & 1 ? -1 : 0);
    if (f.s0 === 4) return w8Pose(f, cx, cy, 'snuffer.hurt', 1, 1, (f.age >> 1) & 1 ? 1 : -1);
    return false;
  },
  eyes: function (f, cx, cy) { if (!foeOuch(f)) w8Eyes(w8Mid(f) - cx + f.facing * 5, f.y - cy + 14, 5, '#d8ccae', 4); },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx), y = Math.round(f.y - cy), up = f.s0 === 1 ? -34 : 0, px = f.facing > 0 ? x + f.w : x - 4;
    thR(W8_INK, px, y - 8 + up, 4, f.h + 4); thR('#c8a450', px - 5, y - 14 + up, 14, 9);
    thBox(x, y + 12, f.w, f.h - 12, '#4f6b66', '#6c8a84', '#304850'); thBox(x + 4, y, f.w - 8, 22, '#4f6b66', '#6c8a84', '#141e28');
    w8Eyes(x + f.w / 2 + f.facing * 4, y + 9, 5, '#f8f0d8');
  }
});

// --- Paper Ghost -------------------------------------------------------------
// s0: 0 drifting, 1 folding itself, 2 the swoop, 3 unfolding, 4 crumpled: it flew into the light
// s2 1 while it is solid. Only one of them swoops at a time, and never two within `gap` seconds.
var GhostTurn = { t: 0, at: 0 };
function ghostHits(f) { return aabbOverlap(P, f) && playerHurt(f.num.hurt, f.facing); }
// Down from its sleeve, and then level, a hand over the floor.
function ghostDarts(f, dt) {
  for (var i = 0; i < Shots.n; i++) {
    var s = Shots.a[i]; if (s.o !== GHOST_DART || s.owner !== f || s.sent) continue;
    var g = w7Ground(s.x + (s.vx > 0 ? 14 : -14), s.y, 1, 12);
    s.vy = g < 0 ? s.vy * 0.9 : Math.max(-320, Math.min(460, (g - GHOST_LOW - s.y) * 8));
  }
}
function ghostStep(f, dt) {
  ghostDarts(f, dt);
  var n = f.num, mx = w8Mid(f), my = f.y + f.h * 0.5, px = P.x + P.w * 0.5, py = P.y + P.h * 0.45, i, q, near;
  f.t2 = isLit(mx, my, true) ? 0.2 : f.t2 - dt;
  var was = f.s2; f.s2 = f.t2 > 0 ? 1 : 0;
  if (f.s2 !== was) foeSound(f, f.s2 ? 'w08.there' : 'w08.gone');
  if (f.s0 === 0) {
    near = Math.abs(px - mx) < n.range * TS && Math.abs(P.y - f.y) < 9 * TS && Math.abs(px - f.homeX) < (f.leash || n.leash * TS);
    var side = mx >= px ? 1 : -1, gx = near ? px + side * n.keep * TS : f.homeX + f.w * 0.5, gy = (near ? P.y - 1.6 * TS : f.homeY + f.h * 0.5) + Math.sin(f.age * 0.05 + f.homeX) * 14;
    if (near) f.facing = -side;
    // It knows what light does to it: from inside the light it only wants out.
    if (f.s2) { q = w8Lamp(f, 1e5, 0); if (q) { gx = lampX(q) + (mx >= lampX(q) ? 1 : -1) * (q.num.r + 2) * TS; gy = f.y; } }
    w8Fly(f, gx, gy, near ? n.speed : n.speed * 0.6, dt);
    if (!near) { f.t0 = 1.3; return; }
    f.t0 -= dt;
    if (f.t0 > 0 || f.s2 || Math.abs(px - mx) > n.range * 0.8 * TS) return;
    for (i = 0; i < Foes.n; i++) { q = Foes.a[i]; if (q !== f && q.alive && q.kind === f.kind && (q.s0 === 1 || q.s0 === 2)) return; }
    if (Math.abs(Things.now - GhostTurn.at) < n.gap) return;
    f.s0 = 1; GhostTurn.at = Things.now;
  } else if (f.s0 === 1) {
    GhostTurn.at = Things.now;
    f.vx *= 0.8; f.vy = -26 * foeTelling(f); f.facing = px >= mx ? 1 : -1;
    moveEntity(f, f.vx * dt, f.vy * dt);
    if (!foeTell(f, n.tell)) {
      var dx = px - mx, dy = py - my, d = Math.sqrt(dx * dx + dy * dy) || 1;
      f.v0 = dx / d; f.v1 = dy / d; f.s0 = 2; f.t0 = d / n.dash; f.t1 = 0.42; f.n1 = 0; foeSound(f, 'w08.swoop');
    }
  } else if (f.s0 === 2) {
    GhostTurn.at = Things.now;
    // Down through where he stood, then up and away on the other side.
    if (f.t0 > 0) { f.t0 -= dt; f.vx = f.v0 * n.dash; f.vy = f.v1 * n.dash; } else { f.t1 -= dt; f.vy -= 1500 * dt; }
    f.dropThrough = true; moveEntity(f, f.vx * dt, f.vy * dt); f.grounded = false;
    if (f.hitY === 1 && f.t0 > 0) f.t0 = 0;
    if (f.s2) { f.s0 = 4; f.t0 = n.open; f.vx *= 0.35; foeSound(f, 'w08.crumple'); fxPaper(mx, my, f.facing, 5); return; }
    if (!f.n1 && w8Any(ghostHits, f)) f.n1 = 1;
    if (f.t1 <= 0 || f.hitX) { f.s0 = 3; f.t0 = n.rest; }
  } else if (f.s0 === 3) {
    f.vx *= 0.92; f.vy += (22 - f.vy) * dt * 4; f.dropThrough = false; moveEntity(f, f.vx * dt, f.vy * dt);
    f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 0; f.t0 = n.pause; }
  } else {
    f.vx *= 0.94; f.vy = Math.min(150, f.vy + 500 * dt); f.t2 = 0.2; f.s2 = 1;          // it stays solid until it has picked itself up
    moveEntity(f, f.vx * dt, f.vy * dt); f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 0; f.t0 = n.pause; }
  }
}
// A paper dart, off the end of its own sleeve. It leans the way it flies, column by column, so it stays in whole pixels.
var GHOST_LOW = 17;
var GHOST_DART = { dmg: 10, r: 9, life: 2.6, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx >= 0 ? 1 : -1, k = Math.max(-0.9, Math.min(0.9, s.vy / Math.max(60, Math.abs(s.vx)))), q = Math.floor(s.age * 12), i;
  var c = w7Pix('dart8', [
    'KKKKK.............', 'KWWWWKKKK.........', '.KwWWWWWWKKKK.....', '..KwWWWWWWWWWKKKK.', '...KddddddddddWWWK', '..KsssssssWWWKKKK.', '.KwwwwwwKKKKK.....', 'KwwwKKKKK.........', 'KKKK..............'],
    { K: '#141e28', W: '#fffdf0', w: '#d8ccae', s: '#a08c6c', d: '#7c8ca0' })[0];
  if (!s.sent) for (i = 1; i < 4; i++) thR(i & 1 ? '#a8c8d8' : '#f8f0d8', x - d * (18 + i * 11) - 4, Math.round(y - k * (18 + i * 11)) - 6 + (q + i) % 3 * 5, 9 - i, 2);
  for (i = 0; i < 18; i++) bx.drawImage(c, i * 2, 0, 2, 18, x + d * (i * 2 - 18) - (d < 0 ? 2 : 0), y - 9 + Math.round(k * (i * 2 - 18)), 2, 18);
}, land: function (s) { fxPaper(s.x, s.y, s.vx > 0 ? -1 : 1, 3); sfx('w08.crumple', s.x, s.y); } };
var FOE_PAPERGHOST = foeKind({
  id: 'paperghost', name: 'PAPER GHOST', w: 1.4, h: 1.9, hp: 3, touch: 0, score: 250, flies: true, blastWakes: true, col: '#d8ccae',
  num: { speed: 88, keep: 5, range: 11, leash: 24, tell: 0.95, dash: 430, hurt: 14, rest: 1, open: 1.5, pause: 1, gap: 0.8 },
  revive: function (f) { f.t0 = 1.3; GhostTurn.at = -9; },
  fire: {
    see: 13, every: 3.6, tell: 0.75, high: 8, sight: true,
    ok: function (f) { return f.s0 === 0 && !f.s2 && P.y - f.y < TS * 4.5 && w7Jumps(f); },         // solid, in the light, it has other worries; from high up the dart would not be down in time
    go: function (f) { if (!w7Jumps(f) || !w7Firm(f, 270) || !w7Lets(f)) return; fireFlat(w8Mid(f) + f.facing * 24, f.y + f.h * 0.45, f.facing, 270, GHOST_DART); f.t0 = Math.max(f.t0, 0.9); foeSound(f, 'w08.flutter'); }     // and no swoop on the heels of it
  },
  over: function (f, cx, cy) { w7Held(f, GHOST_DART, w8Mid(f) + f.facing * 34, f.y + f.h * 0.45, cx, cy); },
  step: ghostStep,
  untouchable: function (f) { return !f.s2; },
  anim: function (f) { f.rate = 0.8; return foeOuch(f) || f.s0 === 4 ? 'paperghost.hurt' : f.s0 ? 'paperghost.swoop' : 'paperghost.move'; },
  paint: function (f, cx, cy) {
    var a = f.s2 ? 1 : 0.5 + 0.08 * Math.sin(f.age * 0.2), c = 'paperghost.swoop', fr;
    if (f.s0 === 4) return w8Pose(f, cx, cy, 'paperghost.hurt', 1, 1, 0, (f.age >> 2) & 1);
    if (f.hurtT > 0 || f.stunT > 0) return false;
    if (foeFiring(f) > 0) return w8Pose(f, cx, cy, c, 0, Math.max(a, 0.85), (f.age >> 2) & 1);       // its arms come up, and it stays as it is: folded to a point it would be the swoop
    if (f.s0 === 0) return w8Pose(f, cx, cy, 'paperghost.move', f.anim ? f.anim.frame : 0, a);
    fr = f.s0 === 1 ? (foeTelling(f) < 0.5 ? 0 : 1) : f.s0 === 2 ? ((f.age >> 2) & 1 ? 2 : 3) : f.t0 > f.num.rest - 0.12 ? 1 : 4;
    return w8Pose(f, cx, cy, c, fr, f.s0 === 1 ? Math.max(a, 0.85) : a, f.s0 === 1 ? Math.round(Math.sin(f.age * 1.7) * foeTelling(f) * 2) : 0);
  },
  shine: function (f) { w8Lit(f); w8Rub(w8Mid(f), f.y + f.h * 0.5, f.s0 === 2 ? 74 : 60, f.s0 ? 0.75 : 0.5); },
  eyes: function (f, cx, cy) { if (!f.s2 && (f.s0 === 0 || f.s0 === 3)) w8Eyes(w8Mid(f) - cx + f.facing * 2, f.y - cy + 19, 5, '#a8c8d8', 5); },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx), y = Math.round(f.y - cy); bx.globalAlpha = f.s2 ? 1 : 0.5;
    thBox(x + 6, y, f.w - 12, 30, '#d8ccae', '#f8f0d8', '#a08c6c'); thBox(x, y + 24, f.w, f.h - 24, '#d8ccae', '#f8f0d8', '#a08c6c');
    w8Eyes(x + f.w / 2, y + 12, 7, '#141e28', 8); thR('#7a4a56', x + f.w / 2 - 4, y + 36, 8, 8); bx.globalAlpha = 1;
  }
});

// --- Echo --------------------------------------------------------------------
// Where he has been, one entry a tick, kept only while an Echo is up. `cut` counts the times it broke off:
// he died, or was put somewhere, and nobody can follow that.
// Two carriers have a past each, and an Echo follows the one who woke it (f.who), whoever is nearer: Past is the one of whom it is about (echoOf).
var PAST_N = 256;
function pastMake() {
  return { n: 0, cut: 0, x: new Float32Array(PAST_N), y: new Float32Array(PAST_N), h: new Float32Array(PAST_N), f: new Int8Array(PAST_N),
    fr: new Uint8Array(PAST_N), ax: new Int8Array(PAST_N), ay: new Int8Array(PAST_N), toss: new Uint8Array(PAST_N), clip: new Array(PAST_N), thrown: 0, cd: 0 };
}
W8.past = [pastMake(), pastMake()];
var Past = W8.past[0];
function echoOf(f) { Past = W8.past[Duo.on ? f.who | 0 : 0]; }
function pastKeep() {
  var i = Past.n & (PAST_N - 1), j = (Past.n - 1) & (PAST_N - 1);
  if (Past.n && (Math.abs(P.x - Past.x[j]) > TS * 3 || Math.abs(P.y - Past.y[j]) > TS * 4)) { Past.cut++; Past.n = 0; i = 0; }
  Past.x[i] = P.x; Past.y[i] = P.y; Past.h[i] = P.h; Past.f[i] = P.facing; Past.ax[i] = P.aimX; Past.ay[i] = P.aimY;
  Past.clip[i] = P.anim ? P.anim.clip : 'carrier.run'; Past.fr[i] = P.anim ? P.anim.frame : 0;
  Past.toss[i] = (Duo.on ? P.tossCd > Past.cd : P.thrown !== Past.thrown) ? 1 : 0; Past.thrown = P.thrown; Past.cd = P.tossCd;      // two count their letters together
  Past.n++;
}
function echoFirst(f) { for (var i = 0; i < Foes.n; i++) if (Foes.a[i].alive && Foes.a[i].kind === f.kind && Foes.a[i].s0 > 0 && (!Duo.on || Foes.a[i].who === f.who)) return Foes.a[i] === f; return true; }
// Jumping over it wakes it too: where doors wait for its feet, a puddle left asleep would lock him in.
function echoWoken(f) {
  if (!(w8Near(f, 2.6, 2) || (!P.grounded && P.y + P.h < f.y + f.h && w8Near(f, 2.6, 7)))) return false;
  if (Duo.on) f.who = Duo.cur;
  return true;
}
function echoMeets(f) { return P.knockT > 0 && aabbOverlap(P, f); }
// Does he stand where it will be within its warning?
function echoNears(f) {
  for (var k = 2, i; k <= f.num.tell * 60; k += 4) {
    i = (f.n0 + k) & (PAST_N - 1);
    if (Past.x[i] < P.x + P.w && Past.x[i] + 28 > P.x && Past.y[i] < P.y + P.h && Past.y[i] + Past.h[i] > P.y) return true;
  }
  return false;
}

// s0: 0 a puddle of ink, 1 it rises (that is the wind-up), 2 on his heels, 3 splashed, 4 a puddle running after him
// n0 where in the past it is, n1 the tick it is following, s2 Past.cut when it began, t1 a letter it is about to throw
function echoStep(f, dt) {
  if (!Duo.on) { echoOf(f); echoGoes(f, dt, false); return; }
  var me = Duo.cur, gone = f.s0 > 0 && !duoIn(f.who);              // whom it followed is down: it has nobody
  if (f.s0 > 0 && !gone) duoUse(f.who);
  echoOf(f); echoGoes(f, dt, gone);
  duoUse(duoStopped() ? Duo.rest : me);
}
function echoGoes(f, dt, gone) {
  var n = f.num, late = Math.round(n.late * 60), i, k, soon;
  if (f.s0 > 0 && !gone && echoFirst(f)) pastKeep();
  if (f.s0 > 0 && (gone || f.s2 !== Past.cut || Math.abs(f.x - f.homeX) > (f.leash || n.leash * TS))) {
    // He is gone, or too far from home. It soaks into the floor, and is where it was put.
    if (f.s0 === 2) fxChips(w8Mid(f), f.y + f.h - 8, 8, '#2c1c38');
    f.s0 = 0; f.x = f.px = f.homeX; f.y = f.py = f.homeY; f.h = 80; f.t0 = 0.5;
  }
  if (f.t2 > 0) f.t2 -= dt;
  if (f.s0 === 0) {
    if (f.t0 > 0) f.t0 -= dt;
    else if (echoWoken(f) || w8Any(echoWoken, f)) { echoOf(f); if (Duo.on) duoUse(f.who); if (echoFirst(f)) { Past.n = 0; Past.thrown = P.thrown; } f.s0 = 1; f.s2 = Past.cut; f.n1 = 0; foeSound(f, 'w08.ink'); }
    return;
  }
  if (f.s0 === 1) {
    f.facing = P.x + P.w * 0.5 >= w8Mid(f) ? 1 : -1;
    if (!foeTell(f, n.late)) { f.s0 = 2; f.t2 = 1; }
    return;
  }
  if (f.s0 === 3) { f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 4; f.t0 = 1; } return; }

  // Follow. A letter that hit it holds it up (n1 ticks further back), and it makes that good slowly.
  if (f.n1 > 0 && (f.age & 3) === 0) f.n1--;
  k = Past.n - 1 - late - f.n1;
  if (k < 0) return;
  i = k & (PAST_N - 1); f.n0 = i;
  f.facing = Past.f[i];
  var gx = Past.x[i] + 14 - f.w * 0.5, gy = Past.y[i] + Past.h[i] - f.h, dx = gx - f.x, dy = gy - f.y, d = Math.sqrt(dx * dx + dy * dy), v = 900 * dt;
  if (f.s0 === 2 && f.h !== Past.h[i]) { f.y += f.h - Past.h[i]; f.h = Past.h[i]; }
  if (d > v) { f.x += dx / d * v; f.y += dy / d * v; } else { f.x = gx; f.y = gy; }
  f.vx = dx / dt; f.grounded = false;
  if (f.s0 === 4) { if (!foeTell(f, n.tell)) { f.s0 = 2; f.t2 = 0.8; } return; }

  // The touch: it burst on him.
  if (w8Any(echoMeets, f)) { echoSplash(f); return; }
  // What is coming? His own last second and a half says so exactly: if where he stands now is on it, warn.
  soon = w8Any(echoNears, f);
  i = (f.n0 + Math.round(n.tell * 60)) & (PAST_N - 1);
  if (n.throws && f.t2 <= 0 && f.t1 <= 0 && Past.toss[i]) { f.t1 = n.tell; f.v0 = Past.ax[i]; f.v1 = Past.ay[i]; }
  if (soon || f.t1 > 0) { if (!(f.vs && f.tellT <= 0) && !foeTell(f, n.tell)) f.vs = 1; } else f.vs = 0;
  if (f.t1 > 0) {
    f.t1 -= dt;
    if (f.t1 <= 0) {
      var q = f.v0 && f.v1 ? 0.707 : 1; f.t2 = 2.4; f.vs = 0; foeSound(f, 'throw');
      shotFire(w8Mid(f) + f.v0 * 20, f.y + f.h * 0.34, f.v0 * q * n.shot, f.v1 * q * n.shot, 0, ECHO_SHOT);
    }
  }
}
function echoSplash(f) {
  f.s0 = 3; f.t0 = 1.1; f.n1 = 0; f.t1 = 0;
  foeSound(f, 'w08.ink'); fxChips(w8Mid(f), f.y + f.h * 0.5, 14, '#482c54'); fxCloud(w8Mid(f), f.y + f.h - 6, 1, 4, '#2c1c38');
}
// His letter, in ink. A real one knocks it back.
var ECHO_SHOT = { dmg: 10, back: true, backDmg: 2, r: 9, life: 1.5, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
  if (!s.sent) { bx.strokeStyle = '#ffd24a'; bx.lineWidth = 2; bx.beginPath(); bx.arc(x, y, 15 + 2 * Math.sin(s.age * 14), 0, Math.PI * 2); bx.stroke(); }
  thR('#a8b8d8', x - 11, y - 8, 22, 16); thR('#2c1c38', x - 9, y - 6, 18, 12); thR('#6c4878', x - 7, y - 5, 14, 2); thR('#6c4878', x - 2, y - 3, 4, 3);
} };
function echoPuddle(f, cx, cy, big) {
  var x = Math.round(w8Mid(f) - cx), y = Math.round(f.y + f.h - cy), w = Math.round(22 + big * 14 + Math.sin(f.age * 0.1) * 2);
  thR('#6c4878', x - w - 2, y - 5, w * 2 + 4, 5); thR('#141020', x - w, y - 4, w * 2, 5); thR('#141020', x - w + 8, y - 7, w * 2 - 16, 3);
  thR('#a8b8d8', x - w + 10, y - 5, 8, 1); thR('#6c4878', x + ((f.age >> 3) % 5) * 6 - 14, y - 8 - ((f.age >> 1) & 3), 3, 3);
}
var FOE_ECHO = foeKind({
  id: 'echo', name: 'ECHO', hp: 5, score: 400, heavy: true, wake: 0, stun: 0.5, col: '#482c54', flies: true,
  size: function (f) { f.w = 28; f.h = 80; },
  touch: function (f) { return f.s0 === 2 ? 18 : 0; },
  num: { late: 1.5, tell: 0.8, leash: 70, throws: 1, shot: 460 },
  step: echoStep,
  untouchable: function (f) { return f.s0 !== 2; },
  hit: function (f, how, dir) {
    f.n1 = Math.min(50, f.n1 + (how === 'stomp' ? 30 : 9));
    if (how !== 'stomp' && f.hp > 1 && isLit(w8Mid(f), f.y + 30, true)) f.hp--;     // under a lamp ink is thin
  },
  dead: function (f) { f.dieT = 0.02; echoSplash(f); lightFlare(w8Mid(f), f.y + 40, TS * 5, 0.5); },
  anim: function () { return 'carrier.idle'; },
  paint: function (f, cx, cy) {
    echoOf(f);
    var up = f.s0 === 1 || f.s0 === 4 ? foeTelling(f) : f.s0 === 2 ? 1 : 0, i = f.s0 === 1 ? (Past.n - 1) & (PAST_N - 1) : f.n0;
    if (up < 1) echoPuddle(f, cx, cy, f.s0 === 3 ? 1 : 0.4 + up * 0.6);
    if (up <= 0) return true;
    var x = Math.round(f.x - cx) + f.w * 0.5, foot = Math.round(f.y - cy) + f.h, old = SPR.tint, tall = Math.round(112 * up), sink = up < 1 ? Math.round((1 - up) * 84) : 0, c;
    // A cold edge, or ink on a dark shelf is nothing at all. Not while the engine cuts him out for the outline or the flash.
    if (foeTelling(f) <= 0 && f.tellT <= 0 && f.hurtT <= 0 && f.stunT <= 0 && f.alive) drawHalo(x, foot - 44, Math.round(40 + 34 * up) * 2, '#5a48a8', 0.75);
    bx.save(); bx.beginPath(); bx.rect(x - 60, foot - 130, 120, 130); bx.clip();
    SPR.tint = '#40306c';
    c = Past.n > 0 && Past.clip[i] || 'carrier.idle';
    var ok = sprDraw(bx, c, Past.fr[i], x, foot + sink, f.facing < 0);
    SPR.tint = old;
    if (!ok) { thR('#2c1c38', x - 14, foot - f.h + sink, 28, f.h); thR('#6c4878', x - 14, foot - f.h + sink, 28, 3); }
    bx.restore();
    if (f.s0 === 2) for (i = 0; i < 3; i++) { var d = (f.age * (2 + i) + i * 17) % 34; thR('#2c1c38', x - 12 + i * 11, foot - 30 + d, 3, 5); }
    return true;
  },
  shine: function (f) { if (f.s0) w8Rub(w8Mid(f), f.y + f.h * 0.5, 84, f.s0 === 2 ? 0.7 : 0.45); else w8Rub(w8Mid(f), f.y + f.h, 46, 0.4); },
  eyes: function (f, cx, cy) { echoOf(f); if (f.s0 === 2 && /idle|run|walk/i.test(Past.clip[f.n0] || '')) w8Eyes(w8Mid(f) - cx + f.facing * 7, f.y - cy + (f.h < 60 ? 10 : 15), 4, '#d8e4ff', 4); }
});

// --- The archive's mailbox bot -----------------------------------------------
// Dusty green, a little tougher, and what it spits comes back out marked RETURN: he can send it home.
var ARCHIVE_SPIT = { back: true, backDmg: 2, r: 9 };
function w8Variant(kind, v, over) {
  var d = FOE_DEFS[kind], o = foeMerge(d, over);
  o.num = foeMerge(d.num, over.num || {}); o.v = v; d.variants[v] = o;
}
w8Variant(FOE_BOX, 'archive', {
  name: 'ARCHIVE BOX', hp: 4, pal: { '#4b7fb5': '#4f8a7c' },
  step: function (f, dt) { var k = Shots.n; stepBox(f, dt); for (; k < Shots.n; k++) Shots.a[k].o = ARCHIVE_SPIT; }
});

if (typeof sfxAdd === 'function') {
  sfxAdd('w08.flutter', [0.25, 0.28, true], function (t, B) { for (var i = 0; i < 4; i++) hiss('bandpass', 900 + i * 60, 500, 2, 0.04, 0.12, t + i * 0.06, B); });
  sfxAdd('w08.munch', [0.1, 0.2, true], function (t, B) { hiss('bandpass', 2600, 1200, 3, 0.05, 0.18, t, B); hiss('bandpass', 2100, 900, 3, 0.05, 0.14, t + 0.08, B); });
  sfxAdd('w08.burp', [0.2, 0.23, true], function (t, B) { tone('sawtooth', 130, 84, 0.20, 0.16, t, B); tone('sine', 210, 120, 0.18, 0.16, t, B); });
  sfxAdd('w08.drawer', [0.1, 0.21, true], function (t, B) { hiss('lowpass', 1600, 500, 1, 0.10, 0.36, t, B); tone('square', 150, 70, 0.10, 0.26, t + 0.08, B); hiss('bandpass', 3200, 2000, 3, 0.05, 0.22, t + 0.09, B); });
  sfxAdd('w08.eek', [0.5, 0.4, true], function (t, B) { tone('triangle', 760, 1240, 0.08, 0.2, t, B); tone('triangle', 1180, 900, 0.10, 0.16, t + 0.09, B); for (var i = 0; i < 4; i++) tone('triangle', 3100 - i * 210, 2900, 0.03, 0.06, t + 0.1 + i * 0.05, B); });
  sfxAdd('w08.heh', [0.3, 0.5, true], function (t, B) { for (var i = 0; i < 3; i++) tone('triangle', 330 - i * 30, 260 - i * 30, 0.07, 0.15, t + 0.12 + i * 0.12, B); });
  sfxAdd('w08.swoop', [0.2, 0.5, true], function (t, B) { hiss('bandpass', 700, 3400, 1.5, 0.42, 0.28, t, B); tone('sine', 420, 880, 0.30, 0.08, t, B); });
  sfxAdd('w08.crumple', [0.1, 0.29, true], function (t, B) { for (var i = 0; i < 5; i++) hiss('bandpass', 2600 - i * 240, 1400, 2, 0.05, 0.22, t + i * 0.045, B); });
  sfxAdd('w08.ink', [0.15, 0.27, true], function (t, B) { tone('sine', 300, 90, 0.16, 0.24, t, B); tone('sine', 180, 420, 0.12, 0.14, t + 0.12, B); hiss('lowpass', 900, 300, 1, 0.18, 0.18, t, B); });
}
