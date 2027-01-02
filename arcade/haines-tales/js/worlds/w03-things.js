'use strict';
// World 3, Night Mail Train. What moves in this world.
//
//   carriage   ground that carries him: sways, may drive off, may be uncoupled, may be bitten off from behind
//   tunnel     a lamp, then a low roof sweeping along the train: lie flat
//   coach      a carriage cut open: its roof and its inside, standing on the floor of a carriage
//   steam      a vent whose jet lifts him, and anything light
//   punchhole  a hole in a roof or a floor (the Ticket Inspector makes them; a level may have one for good)
//   luggage    a suitcase that is only a suitcase
//   rails      track rushing by under or behind the train
//   buffer     the end of a string of carts: a wall with a lamp
//   rack       two thin posts that hold a girder up over the roofs
//
// Colours are this world's (design/ART.md). Each kind asks for its painted clip first and draws itself until that arrives.

var W3 = { ink: '#10101e', night: '#1d2b53', steel: '#8fa3b8', iron: '#444458', dark: '#24242f', mid: '#6c7488',
           maroon: '#7a2f2f', maroonD: '#5c2030', maroonL: '#b85848', brass: '#c9973f', brassL: '#f0d080', brassD: '#6c4418',
           lamp: '#ffd97a', lampL: '#fff4c0', cream: '#d8ccc0', creamL: '#f8f0e0', creamD: '#a89ca0', wood: '#885040', woodL: '#b88858', woodD: '#5c3430' };

if (typeof sfxAdd === 'function') {
  sfxAdd('w03.couple', [0.12, 0.30, 0], function (t, B) { tone('square', 150, 70, 0.09, 0.16, t, B); hiss('bandpass', 2400, 900, 3, 0.12, 0.22, t, B); tone('triangle', 420, 380, 0.26, 0.08, t + 0.02, B); });
  sfxAdd('w03.whistle', [0.60, 0.80, 0], function (t, B) { tone('triangle', 587, 622, 0.70, 0.12, t, B); tone('triangle', 740, 784, 0.70, 0.10, t, B); tone('sine', 880, 932, 0.62, 0.07, t + 0.02, B); hiss('bandpass', 3200, 2800, 2, 0.7, 0.05, t, B); });
  sfxAdd('w03.tunnel', [0.60, 1.10, 0], function (t, B) { hiss('lowpass', 260, 620, 1, 1.05, 0.34, t, B); tone('sine', 62, 48, 0.9, 0.22, t, B); });
  sfxAdd('w03.steam', [0.18, 0.60, 0], function (t, B) { hiss('highpass', 1800, 3600, 0.7, 0.55, 0.16, t, B); });
  sfxAdd('w03.punch', [0.10, 0.28, 1], function (t, B) { tone('square', 320, 90, 0.07, 0.22, t, B); hiss('highpass', 2600, 1200, 1, 0.06, 0.24, t, B); hiss('bandpass', 900, 500, 2, 0.16, 0.14, t + 0.06, B); });
  sfxAdd('w03.snap', [0.08, 0.20, 1], function (t, B) { tone('square', 210, 60, 0.08, 0.26, t, B); hiss('bandpass', 1900, 600, 2, 0.12, 0.26, t, B); });
  sfxAdd('w03.jaw', [0.20, 0.40, 1], function (t, B) { for (var i = 0; i < 4; i++) tone('square', 90 + i * 18, 80 + i * 18, 0.05, 0.07, t + i * 0.09, B); });
  sfxAdd('w03.jam', [0.15, 0.30, 0], function (t, B) { hiss('bandpass', 1400, 700, 4, 0.10, 0.18, t, B); tone('triangle', 330, 240, 0.22, 0.14, t + 0.03, B); });
  sfxAdd('w03.lid', [0.12, 0.22, 1], function (t, B) { tone('square', 260, 420, 0.07, 0.09, t, B); hiss('bandpass', 1100, 700, 3, 0.08, 0.16, t + 0.05, B); });
  sfxAdd('w03.chomp', [0.10, 0.16, 1], function (t, B) { hiss('lowpass', 900, 260, 1, 0.09, 0.34, t, B); tone('square', 170, 80, 0.07, 0.16, t, B); });
  sfxAdd('w03.hop', [0.12, 0.10, 1], function (t, B) { tone('triangle', 180, 300, 0.07, 0.12, t, B); });
  sfxAdd('w03.arm', [0.15, 0.26, 1], function (t, B) { tone('square', 520, 260, 0.06, 0.10, t, B); hiss('bandpass', 1500, 700, 3, 0.16, 0.20, t + 0.03, B); });
  sfxAdd('w03.lamp', [0.10, 0.24, 0], function (t, B) { tone('sine', 1180, 1180, 0.10, 0.12, t, B); tone('sine', 1480, 1480, 0.16, 0.10, t + 0.07, B); });
  sfxAdd('w03.pump', [0.20, 0.14, 1], function (t, B) { tone('square', 140, 110, 0.05, 0.08, t, B); hiss('bandpass', 700, 500, 2, 0.08, 0.10, t, B); });
  sfxAdd('w03.crash', [0.30, 0.80, 0], function (t, B) { hiss('lowpass', 1800, 160, 1, 0.75, 0.42, t, B); tone('square', 130, 40, 0.30, 0.24, t, B); tone('triangle', 620, 180, 0.5, 0.10, t + 0.06, B); });
  sfxAdd('w03.coal', [0.10, 0.24, 1], function (t, B) { hiss('lowpass', 700, 180, 1, 0.18, 0.30, t, B); tone('sine', 150, 60, 0.10, 0.20, t, B); });
  sfxAdd('w03.ram', [0.30, 0.90, 0], function (t, B) { hiss('lowpass', 1200, 120, 1, 0.8, 0.46, t, B); tone('square', 95, 38, 0.34, 0.30, t, B); hiss('bandpass', 2600, 700, 2, 0.3, 0.18, t + 0.05, B); });
  sfxAdd('w03.eyes', [0.30, 0.50, 0], function (t, B) { tone('triangle', 392, 392, 0.12, 0.13, t, B); tone('triangle', 587, 587, 0.34, 0.15, t + 0.10, B); });
  sfxAdd('w03.jet', [0.20, 0.50, 1], function (t, B) { hiss('bandpass', 1500, 3400, 1, 0.45, 0.32, t, B); });
}

// The colour of a clip is drawn from its own top left corner, whatever its size and anchor.
function w03Spr(clip, frame, x, y) {
  if (!sprHas(clip)) return false;
  var c = SPR.clips[clip];
  return !!c && sprDraw(bx, clip, frame, x + c.ox, y + c.oy, false);
}
// A round puff on the pixel grid, in rows of two, with a light corner.
function w03Puff(x, y, r, c, hi) {
  x = Math.round(x); y = Math.round(y); r = Math.max(2, Math.round(r));
  for (var d = -r; d < r; d += 2) { var w = Math.round(Math.sqrt(r * r - (d + 1) * (d + 1))); if (w > 0) thR(c, x - w, y + d, w * 2, 2); }
  if (hi) { var q = Math.max(1, Math.round(r * 0.45)); thR(hi, x - q - 1, y - r + 2, q + 2, 2); thR(hi, x - r + 3, y - q - 1, 2, q + 1); if (r > 5) thR(hi, x - q - 2, y - q - 1, q + 2, q); }
}
function w03Wheel(x, y, r, turn) {
  w03Puff(x, y, r, W3.ink); w03Puff(x, y, r - 2, W3.mid); w03Puff(x, y, r - 5, W3.dark);
  var a = Math.floor(turn) & 3;
  if (a === 0) thR(W3.steel, x - 1, y - r + 4, 2, r * 2 - 8);
  else if (a === 2) thR(W3.steel, x - r + 4, y - 1, r * 2 - 8, 2);
  else for (var i = -r + 5; i < r - 4; i += 2) thR(W3.steel, x + i, y + (a === 1 ? -i : i), 2, 2);
  thR(W3.brass, x - 2, y - 2, 4, 4);
}

// Is there footing under this point: a tile, or something that moves and has no hole in it? What every enemy here asks at an edge.
function w03Foot(x, feet) {
  var tx = Math.floor(x / TS), ty = Math.floor((feet + 6) / TS), v = tileAt(tx, ty);
  if (isBlocking(v) || v === ONEWAY) return true;
  var y = surfaceBelow(x, feet - 10, 24);
  return y >= 0 && !w03HoleAt(x, y);
}
function w03HoleAt(x, y) {
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.kind === TH_PUNCHHOLE && t.s0 > 0 && x > t.x && x < t.x + t.w && Math.abs(y - t.y) < 12) return true;
  }
  return false;
}
// Once for him; with two carriers once for each who is there (js/duo.js), and then back to the one whose turn it was.
function w03Each(fn, a, b, c) {
  if (!Duo.on) { fn(a, b, c); return; }
  for (var was = Duo.cur, k = 0; k < 2; k++) if (duoIn(k)) { duoUse(k); fn(a, b, c); }
  duoUse(was);
}
function w03Near(t, tiles) { return P.x + P.w > t.x - tiles * TS && P.x < t.x + t.w + tiles * TS; }

// --- carriage ----------------------------------------------------------------
// The street of this world. Its roof is a level line and stays one: it rides up and down by a few pixels, in one long wave
// that runs through the whole train, so the step from one carriage to the next is never more than he can walk over. The
// line is never BELOW the row the level put it on, or the tile beside it would be a wall in front of his toes.
//   s0  0 coupled, 1 rolling, 2 there, 3 about to come off, 4 falling behind, 5 gone
//   n1  how far it has gone, px; v0 its speed; n0 how much has been bitten off its left end
//   v1 v2  the springs: how far they are pressed down, and how fast that moves
// With two carriers also: s0 6 coming back up to be coupled on again, 7 driving back to where it set off (carriageDuo).
//   t0  the state's clock; t1 rattling; t2 counts down to coming off
var TH_CARRIAGE = thingKind({
  id: 'carriage', name: 'Train carriage', w: 16, h: 5, stretch: 'x',
  tip: 'A whole railway carriage; he runs on its roof, the top edge. It can stand and sway, drive off when he comes near, or come off its hook behind him. Sway over 2 needs a gap at both ends.',
  props: {
    look: { def: 0, min: 0, max: 4, step: 1, name: 'Look (0 sleeper, 1 dining, 2 mail, 3 flat wagon, 4 cart)' },
    sway: { def: 2, min: 0, max: 14, step: 1, name: 'Sways (px)' },
    dx: { def: 0, min: -240, max: 240, step: 1, name: 'Drives across (tiles)' },
    speed: { def: 240, min: 30, max: 520, step: 10, name: 'Speed (px/s)' },
    near: { def: 0, min: 0, max: 40, step: 1, name: 'Sets off when he is this near (tiles, 0 at once)' },
    drop: { def: 0, min: 0, max: 20, step: 0.1, name: 'Comes off this long after he lands (s, 0 never)' },
    rattle: { def: 1, min: 0.2, max: 3, step: 0.1, name: 'Rattles this long before it falls (s)' },
    slide: { def: 0, min: 0, max: 64, step: 2, name: 'Slides to and fro (px)' },
    away: { def: 0, min: 0, max: 1, step: 1, name: 'Does not stop: over the hill and gone (0 or 1)' },
    back: { def: 0, min: 0, max: 1, step: 1, name: 'Goes behind the ground, for a tunnel (0 or 1)' }
  },
  stand: true,
  behind: function (t) { return !!t.num.back; },
  firm: function (t) { return !t.num.drop && (t.s0 === 2 || t.s0 === 0 && !t.num.dx); },        // it stays: a parcel may come down on it (js/duo.js)
  reset: function (t) { t.v1 = t.v2 = t.wild = 0; t.duoT = 0; carriagePut(t); },
  respawn: function (t) {
    var i, back = t.x - t.homeX;
    t.s0 = 0; t.n1 = 0; t.v0 = 0; t.n0 = 0; t.t0 = t.t1 = t.t2 = 0; t.on = false; t.v1 = t.v2 = t.wild = 0; t.duoT = 0;
    carriagePut(t); t.px = t.x; t.py = t.y;
    for (i = 0; i < Foes.n; i++) if (Foes.a[i].alive && Foes.a[i].ride === t) { Foes.a[i].x -= back; Foes.a[i].px = Foes.a[i].x; }
  },
  // Its link starts one that drives, and takes one that stands off its hook.
  signal: function (t, on) { if (on) { t.on = true; if (!t.num.dx) carriageFree(t); } },
  step: function (t, dt) {
    if (t.t1 > 0) t.t1 -= dt;
    if (Duo.on) carriageDuo(t, dt);
    if (t.t2 > 0 && !(Duo.on && carriageStays(t, dt))) { t.t2 -= dt; if (t.t2 <= 0) carriageFree(t); }
    var far = t.num.dx * TS, dir = far < 0 ? -1 : 1, left;
    if (t.s0 === 0) {
      if (far && (t.link ? t.on : !t.num.near || (w03Near(t, t.num.near) && Math.abs(P.y - t.y) < TS * 14)) && !(Duo.on && carriageWaits(t, dt))) {
        t.s0 = 1; t.v0 = 0; thingSfx(t, 'w03.couple'); t.t1 = 0.25;
      }
    } else if (t.s0 === 1) {
      left = Math.abs(far - t.n1);
      t.v0 = approach(t.v0, t.num.away ? t.num.speed : Math.min(t.num.speed, Math.sqrt(2 * 420 * left) + 8), (t.v0 < t.num.speed ? 420 : 900) * dt);
      t.n1 += dir * Math.min(left, t.v0 * dt);
      if (left < 0.5 && t.num.away) t.s0 = 5;
      else if (left < 0.5) { t.n1 = far; t.v0 = 0; t.s0 = 2; thingSfx(t, 'w03.couple'); }
    } else if (t.s0 === 3) {
      t.t0 += dt; t.t1 = 0.1;
      if (((t.t0 * 60) | 0) % 9 === 0) fxSpark(t.x + t.w, t.y + 118, 1, 3);
      if (t.t0 >= t.num.rattle) { t.s0 = 4; t.t0 = 0; t.v0 = 0; thingSfx(t, 'w03.crash'); feelShake(0.35); }
    } else if (t.s0 === 4) {
      t.t0 += dt;
      t.v0 = Math.min(620, t.v0 + 300 * dt); t.n1 -= t.v0 * dt;
      if (t.t0 > 5) t.s0 = 5;
    }
    // the springs: pressed by a landing, back in a third of a second
    t.v2 += (-t.v1 * 420 - t.v2 * 26) * dt; t.v1 += t.v2 * dt;
    carriagePut(t);
  },
  surface: function (t, s) {
    if (t.s0 === 5 || t.n0 >= t.w - 4 || carriageLost(t)) return false;
    s.x0 = t.x + t.n0; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y;
    s.oneway = false;                                  // lying flat and jumping must not drop him through the roof
    return true;
  },
  land: function (t, e, speed) {
    if (e !== P) return;
    if (speed > 250) { t.v2 += Math.min(110, speed * 0.12); thingSfx(t, 'step'); }
    if (t.num.drop && t.s0 < 3 && t.t2 <= 0) t.t2 = t.num.drop;
  },
  draw: function (t, cx, cy) { if (t.s0 !== 5) carriageDraw(t, Math.round(t.x - cx), Math.round(t.y - cy)); }
});

function carriagePut(t) {
  // wild, 0 to 1: how much more than that it swings just now. The Express does it to the last one of its fight; `num` is the level's and stays as it is.
  var a = t.num.sway + t.wild * 7, now = Things.now;
  t.x = t.homeX + t.n1 + Math.sin(now * 1.5) * (t.num.slide + t.wild * 6);
  // a cart is lower than its box: its deck is half a tile down, so its wheels stand on the row below
  t.y = t.homeY + ((t.num.look | 0) === 4 ? TS / 2 : 0) + Math.min(0, -a + a * Math.sin(now * 2.9 - t.homeX * 0.0011) + Math.max(-6, Math.min(6, t.v1)))
    + (t.s0 === 4 || t.s0 === 6 ? 260 * t.t0 * t.t0 : 0);            // off the hook: back, and down the bank
}
// Off the hook: a second of rattling and sparks, then it falls behind. Returns false if it already has.
function carriageFree(t) {
  if (t.s0 >= 3) return false;
  t.s0 = 3; t.t0 = 0; t.v0 = 0; thingSfx(t, 'w03.couple');
  return true;
}
// Half a second off its hook it is falling faster than he is: it carries nobody any more.
function carriageLost(t) { return (t.s0 === 4 || t.s0 === 6) && t.t0 > 0.5; }

// TWO CARRIERS ON A TRAIN. Nobody is left behind by it.
//   One that drives away from them stands till both are on it, or on the ones that drive with it.
//   One that comes off its hook under the first one holds till the other one, close behind, is over too.
//   And whoever is left behind all the same: what drove off comes back for him, and what fell behind comes back up and is coupled on again.
function carriageOver(k, x0, x1, y) { var p = Duo.a[k].P, feet = p.y + p.h; return duoIn(k) && p.x + p.w > x0 && p.x < x1 && feet > y - TS * 6 && feet < y + 8; }
var W3_WITH = { a: 0, b: 0, first: null };
function carriageWith(t) {                                             // from where to where the ones reach that drive with this one, and the first of them: it decides for all
  var w = W3_WITH, i, c;
  w.a = t.x; w.b = t.x + t.w; w.first = null;
  for (i = 0; i < Things.n; i++) {
    c = Things.a[i];
    if (c.kind !== TH_CARRIAGE || c.num.dx !== t.num.dx || c.num.speed !== t.num.speed || c.homeY !== t.homeY || Math.abs(c.homeX - t.homeX) > TS * 60) continue;
    w.a = Math.min(w.a, c.x); w.b = Math.max(w.b, c.x + c.w); if (!w.first) w.first = c;
  }
  return w;
}
function carriageWaits(t, dt) {
  if (t.num.dx < 0 || t.num.away || t.link || !duoIn(0) || !duoIn(1)) return false;       // towards them, or only a picture
  var w = carriageWith(t), n = 0, far = false, k, p;
  if (w.first !== t) return w.first.s0 === 0;
  for (k = 0; k < 2; k++) {
    p = Duo.a[k].P;
    if (carriageOver(k, w.a, w.b, t.y)) n++;
    else if (p.x + p.w < w.a - TS * 16 || p.x > w.b || Math.abs(p.y + p.h - t.y) > TS * 10) far = true;      // too far back, or past it already
  }
  if (n === 2 || far) { t.duoT = 0; return false; }
  t.duoT += n ? dt : dt * 0.4;                                         // four seconds with one of them on it, ten with none
  if (t.duoT < 4) return true;
  t.duoT = 0; return false;
}
function carriageStays(t, dt) {
  for (var k = 0, p, d; k < 2; k++) {
    if (!duoIn(k) || !duoIn(1 - k)) continue;
    p = Duo.a[k].P; d = t.x - p.x - p.w * 0.5;
    if (d > -8 && d < TS * 16 && Math.abs(p.y + p.h - t.y) < TS * 8 && t.duoT < 5) { t.duoT += dt; return true; }
  }
  return false;
}
function carriageDuo(t, dt) {
  var k, p, feet, want = false, w;
  if (t.s0 === 5 && t.num.drop || t.s0 === 4 && t.num.drop && t.t0 > 2.2) {
    for (k = 0; k < 2; k++) { p = Duo.a[k].P; feet = p.y + p.h; if (duoIn(k) && p.grounded && p.x < t.homeX && p.x > t.homeX - TS * 32 && Math.abs(feet - t.homeY) < TS * 5) want = true; }
    if (want) { t.s0 = 6; t.t0 = 1.9; t.duoT = 0; t.n0 = 0; }
  } else if (t.s0 === 6) {
    t.t0 = Math.max(0, t.t0 - dt); t.n1 = -150 * t.t0 * t.t0;
    if (!t.t0) { t.s0 = 0; t.n1 = t.v0 = t.t2 = 0; t.t1 = 0.25; thingSfx(t, 'w03.couple'); }
  } else if (t.s0 === 2 && t.num.dx > 6 && !t.num.away && !t.link) {      // fewer tiles than that he jumps
    w = carriageWith(t);
    if (w.first !== t) { if (w.first.s0 === 7) { t.s0 = 7; t.v0 = 0; } return; }
    for (k = 0; k < 2; k++) {
      if (carriageOver(k, w.a, w.b, t.y)) { t.duoT = 0; return; }
      p = Duo.a[k].P;                                                  // by the height he last stood at: whoever hops about while he waits is waiting too
      if (duoIn(k) && p.x + p.w < w.a - TS * 6 && p.x > w.a - (t.num.dx + 16) * TS && Math.abs(p.footY - t.homeY) < TS * 4) want = true;
    }
    t.duoT = want ? t.duoT + dt : 0;
    if (t.duoT > 1.2) { t.s0 = 7; t.duoT = 0; t.v0 = 0; thingSfx(t, 'w03.couple'); t.t1 = 0.25; }
  } else if (t.s0 === 7) {
    t.v0 = approach(t.v0, Math.min(t.num.speed, Math.sqrt(2 * 420 * t.n1) + 8), 420 * dt);
    t.n1 = Math.max(0, t.n1 - t.v0 * dt);
    if (t.n1 < 0.5) { t.n1 = t.v0 = t.duoT = 0; t.s0 = 0; thingSfx(t, 'w03.couple'); }
  }
}
function carriageAt(x, y, reach) {
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.kind === TH_CARRIAGE && t.s0 !== 5 && x >= t.x + t.n0 && x <= t.x + t.w && Math.abs(y - t.y) <= reach) return t;
  }
  return null;
}

var CAR_LOOK = [['#7a2f2f', '#b85848', '#5c2030'], ['#286050', '#48907c', '#143830'], ['#2c4078', '#4a64a0', '#1d2b53'], ['#5c3430', '#885040', '#38202c']];
function carriageDraw(t, x, y) {
  var w = t.w, look = t.num.look | 0, shake = t.t1 > 0 ? (Math.floor(Things.now * 40) & 1) * 2 - 1 : 0, cut = Math.round(t.n0);
  if (x > view.w + 20 || x + w < -20) return;
  x += shake;
  if (cut >= w - 4) return;
  bx.save();
  if (cut > 0) { bx.beginPath(); bx.rect(x + cut, y - 40, w - cut + 40, 260); bx.clip(); }
  // the wheels stay on their rails while the rest of it rides on its springs
  var turn = (Things.now * 30 + t.tx) + t.x / 12, i, c = null, name = look === 4 ? 'w03.cart' : 'w03.carriage', low = t.s0 === 4 || t.s0 === 6 ? 0 : Math.max(0, Math.round(t.homeY + (look === 4 ? TS / 2 : 0) - t.y));
  if (sprHas(name)) c = SPR.clips[name];
  if (c && look === 4) {                                               // its deck is 15 px down in the picture: that is the line he runs on
    if (low) { bx.save(); bx.beginPath(); bx.rect(x - 4, y + 6 + low, w + 8, 40); bx.clip(); cartRow(c, Math.floor(turn / 2) & 1, x, y + low - 15, w); bx.restore(); }
    if (low) { bx.save(); bx.beginPath(); bx.rect(x - 4, y - 16, w + 8, 31); bx.clip(); }
    cartRow(c, Math.floor(turn / 2) & 1, x, y - 15, w);
    if (low) bx.restore();
  } else if (c) { carriageWheels(t, c, look, x, y - 12, w, low); carriageSprite(c, look, x, y - 12, w); }
  else if (look === 4) cartCode(x, y, w, turn);
  else carriageCode(t, x, y, w, look, turn);
  if (cut > 0) {                                                       // the bite: splinters and the dark inside
    for (i = 0; i < 9; i++) {
      var d = ((i * 37 + 11) % 5) * 4 + 4;
      thR(W3.ink, x + cut, y + i * 14, d + 3, 14); thR(i & 1 ? W3.woodL : W3.wood, x + cut, y + i * 14 + 2, d, 5);
    }
  }
  bx.restore();
}
// A string of carts, 96 px each. What is left over is a short one in the middle of the string, on one wheel or on two: two carts pushed into each other
// had their wheels run through each other.
function cartRow(c, f, x, y, w) {
  var n = Math.max(1, Math.floor(w / c.w)), r = w - n * c.w, k = r > 0 ? n >> 1 : n, i, at = x + k * c.w;
  var bit = function (a, b, to, top, foot) { bx.save(); bx.beginPath(); bx.rect(at + to, y + top, b - a, foot - top); bx.clip(); sprDraw(bx, 'w03.cart', f, at + to - a + c.ox, y + c.oy, false); bx.restore(); };
  for (i = 0; i < n; i++) sprDraw(bx, 'w03.cart', f, x + i * c.w + (i >= k ? r : 0) + c.ox, y + c.oy, false);
  if (r === 64) { bit(0, 27, 0, 0, 48); bit(27, 37, 27, 0, 30); bit(69, 96, 37, 0, 48); }
  else if (r > 0) { bit(0, r >> 1, 0, 0, 30); bit(96 - (r >> 1), 96, r >> 1, 0, 30); bit(27, 49, (r >> 1) - 11, 27, 48); }
}
// The painted one, 512 wide and 160 high: its two halves for a shorter one, more of its middle for a longer one. Its frame ends on row 123;
// under that are the two bogies, and they are painted by themselves, because they do not sway with the rest.
var CAR_FRAME = 124;
// Its windows and panels stand 32 px apart, so it is cut between two of them and nowhere else: one of 13 or 15 tiles had half a window in its
// middle. The flat wagon is cut between two of its loads.
function carriageSprite(c, look, x, y, w) {
  var half = Math.min(w >> 1, c.w >> 1), rest, at;
  if (w < c.w) half = look === 3 && w === 384 ? 160 : half >> 5 << 5;
  rest = Math.min(w - half, c.w >> 1); if (w < c.w) rest = w - half;
  var piece = function (x0, x1, ox) { bx.save(); bx.beginPath(); bx.rect(x0, y - 4, x1 - x0, CAR_FRAME + 4); bx.clip(); sprDraw(bx, 'w03.carriage', look, ox + c.ox, y + c.oy, false); bx.restore(); };
  piece(x - 8, x + half, x);
  for (at = x + half; at < x + w - rest; at += c.w >> 1) piece(at, Math.min(at + (c.w >> 1), x + w - rest), at - (c.w >> 2));
  piece(x + w - rest, x + w + 8, x + w - c.w);
}
function carriageWheels(t, c, look, x, y, w, low) {
  for (var i = 0, a, k; i < 2; i++) {
    a = i ? x + w - 136 : x + 24;
    if (low > 5) for (k = 0; k < 3; k++) { thR(W3.ink, a + 18 + k * 30, y + CAR_FRAME - 2, 14, low + 6); thR(W3.iron, a + 20 + k * 30, y + CAR_FRAME - 2, 10, low + 6); for (var s = 2; s < low; s += 5) thR(W3.mid, a + 20 + k * 30, y + CAR_FRAME + s, 10, 2); }
    if (onCarts(t, a - x, a - x + 112)) continue;
    bx.save(); bx.beginPath(); bx.rect(a, y + low + CAR_FRAME - 6, 112, 48); bx.clip();
    sprDraw(bx, 'w03.carriage', look, (i ? x + w - c.w : x) + c.ox, y + low + c.oy, false); bx.restore();
  }
}
// Where a string of carts runs right under this end of it, the carts carry it: two sets of wheels in one place are wheels run into each other.
function onCarts(t, a, b) {
  if (t.num.dx) return false;
  for (var i = 0, c; i < Things.n; i++) {
    c = Things.a[i];
    if (c.kind === TH_CARRIAGE && (c.num.look | 0) === 4 && !c.num.dx && !c.num.drop && Math.abs(c.homeY - t.homeY - TS * 3) < 4 && c.homeX <= t.homeX + a && c.homeX + c.w >= t.homeX + b) return true;
  }
  return false;
}
function carriageCode(t, x, y, w, look, turn) {
  var c = CAR_LOOK[look], i, n, px;
  // bogies first: they stay on the track while the body rides
  var by = y + 128 + Math.round(t.homeY - t.y);
  for (i = 0; i < 2; i++) {
    px = i ? x + w - 104 : x + 24;
    thR(W3.ink, px, by - 10, 80, 18); thR(W3.iron, px + 2, by - 8, 76, 8); thR(W3.mid, px + 2, by - 8, 76, 2);
    w03Wheel(px + 18, by + 10, 15, turn); w03Wheel(px + 62, by + 10, 15, turn);
  }
  thR(W3.ink, x + 108, by - 8, w - 216, 14); thR(W3.dark, x + 110, by - 6, w - 220, 8);
  // buffers and hook
  for (i = 0; i < 2; i++) { px = i ? x + w - 6 : x; thR(W3.ink, px, y + 104, 6, 16); thR(W3.steel, px + (i ? 0 : 2), y + 106, 4, 12); }
  if (look === 3) {                                                    // a flat wagon: its deck is the roof line, crates lashed under a frame
    thR(W3.ink, x, y, w, 20); thR(W3.wood, x + 2, y + 2, w - 4, 10); thR(W3.woodL, x + 2, y + 2, w - 4, 3); thR(W3.iron, x + 2, y + 13, w - 4, 5);
    for (i = 24; i < w - 8; i += 24) thR(W3.woodD, x + i, y + 4, 2, 8);
    for (i = 0; i < Math.floor((w - 32) / 72); i++) {
      px = x + 20 + i * 72; thR(W3.ink, px, y + 30, 64, 88); thR(W3.woodD, px + 2, y + 32, 60, 84); thR(W3.wood, px + 6, y + 36, 52, 76);
      thR(W3.woodL, px + 6, y + 36, 52, 4); thR(W3.woodD, px + 6, y + 72, 52, 4); thR(W3.brass, px + 28, y + 32, 6, 84); thR(W3.brassL, px + 28, y + 32, 2, 84);
    }
    for (i = 0; i <= w - 8; i += Math.max(72, w - 8)) { thR(W3.ink, x + i, y + 18, 8, 104); thR(W3.mid, x + i + 2, y + 18, 4, 102); }
    thR(W3.ink, x + 4, y + 114, w - 8, 12); thR(W3.iron, x + 6, y + 116, w - 12, 8);
    return;
  }
  // body
  thR(W3.ink, x + 4, y + 12, w - 8, 112);
  thR(c[0], x + 6, y + 14, w - 12, 106); thR(c[2], x + 6, y + 102, w - 12, 18); thR(c[1], x + 6, y + 26, w - 12, 2);
  thR(W3.brass, x + 6, y + 88, w - 12, 3); thR(W3.brassL, x + 6, y + 88, w - 12, 1); thR(W3.brass, x + 6, y + 31, w - 12, 2);
  // windows, or the mail van's one big door
  n = Math.max(1, Math.floor((w - 40) / 56)); var step = (w - 24) / n;
  for (i = 0; i < n; i++) {
    px = Math.round(x + 12 + step * i + (step - 36) / 2);
    if (look === 2 && i === n >> 1) {
      thR(W3.ink, px - 12, y + 38, 60, 82); thR(c[1], px - 10, y + 40, 56, 78); thR(c[2], px - 4, y + 46, 44, 30); thR(W3.brassL, px + 38, y + 78, 5, 10);
      thR(W3.cream, px + 4, y + 52, 28, 18); thR(W3.creamD, px + 4, y + 52, 28, 2); thR(W3.maroonL, px + 15, y + 58, 6, 6);
      continue;
    }
    if (look === 2 && (i & 1)) { thR(c[2], px, y + 42, 36, 38); thR(c[1], px + 2, y + 44, 32, 2); continue; }
    thR(W3.ink, px - 2, y + 38, 40, 46); thR(W3.brass, px, y + 40, 36, 42);
    thR((i * 7 + t.tx) % 5 === 3 ? '#4a64a0' : W3.lamp, px + 3, y + 43, 30, 36);
    if ((i * 7 + t.tx) % 5 !== 3) { thR(W3.lampL, px + 3, y + 43, 30, 10); }
    thR(look === 1 ? W3.creamL : W3.maroonL, px + 3, y + 43, 7, 26); thR(look === 1 ? W3.creamL : W3.maroonL, px + 26, y + 43, 7, 26);
    if (look === 1) { thR(W3.maroon, px + 15, y + 63, 6, 16); thR(W3.creamL, px + 10, y + 70, 16, 9); }
    thR(W3.ink, px + 17, y + 43, 2, 36);
  }
  for (i = 0; i < 2; i++) { px = i ? x + w - 12 : x + 8; thR(c[2], px, y + 34, 4, 84); }
  // roof: rain strip, tar cloth, rivets and little vents under the walking line
  thR(W3.ink, x, y, w, 18); thR(W3.mid, x + 2, y + 2, w - 4, 10); thR(W3.steel, x + 2, y + 2, w - 4, 3); thR(W3.iron, x + 2, y + 12, w - 4, 4);
  for (i = 14; i < w - 6; i += 28) { thR(W3.iron, x + i, y + 7, 2, 3); thR('#c4ced8', x + i + 14, y + 3, 4, 1); }
}
function cartCode(x, y, w, turn) {
  thR(W3.ink, x, y, w, 20); thR(W3.wood, x + 2, y + 2, w - 4, 9); thR(W3.woodL, x + 2, y + 2, w - 4, 3); thR(W3.iron, x + 2, y + 12, w - 4, 6); thR(W3.mid, x + 2, y + 12, w - 4, 2);
  for (var i = 16; i < w - 8; i += 16) thR(W3.woodD, x + i, y + 3, 1, 8);
  for (i = 0; i < 2; i++) thR(W3.brass, i ? x + w - 8 : x + 2, y + 2, 6, 16);
  w03Wheel(x + 20, y + 32, 14, turn); w03Wheel(x + w - 20, y + 32, 14, turn);
}

// --- a carriage cut open ------------------------------------------------------------
// Its box goes from the roof (the top edge, which he can stand on) down to the floor he runs on, which is a `carriage` with its row
// at the bottom of the box, or tiles. It rides on that carriage and goes where it goes, off the hook too. Everything in it is a picture.
var COACH_ROOF = [0, 1, 2, 1], COACH_BITS = [['w03.bunks', 2, 9, 1], ['w03.table', 2, 5, 1], ['w03.pigeonholes', 2, 6, 1], ['w03.stove', 1, 9, 2]];
var TH_COACH = thingKind({
  id: 'coach', name: 'Carriage, cut open', w: 16, h: 7, stretch: 'xy', stand: true,
  behind: function (t) { return !(t.host && (t.host.s0 === 4 || t.host.s0 === 6)); },      // off the hook it falls past the rails on our side: never through them
  tip: 'The inside of a carriage. The top edge is its roof, the bottom edge the floor: put it on a train carriage and it goes where that goes, uncoupled or not. Down and jump drops him through the roof.',
  props: { look: { def: 0, min: 0, max: 3, step: 1, name: 'Inside (0 sleeper, 1 dining, 2 mail, 3 kitchen)' } },
  reset: function (t) { t.host = null; },
  step: function (t) {
    if (!t.s1) {                                         // on carts it is half a tile taller inside: their deck is that much lower, and its roof stays on its own row
      t.s1 = 1; t.host = coachHost(t); if (t.host && (t.host.num.look | 0) === 4 && !t.n1) { t.n1 = TS / 2; t.h += t.n1; }
    }
    var c = t.host; if (!c) return;
    t.x = t.homeX + c.x - c.homeX; t.y = t.homeY + c.y - c.homeY - t.n1; t.s0 = c.s0 === 5 ? 5 : 0;
  },
  surface: function (t, s) { if (t.s0 === 5 || (t.host && carriageLost(t.host))) return false; s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  firm: function (t) { return !!t.host && t.host.def.firm(t.host); },
  land: function (t, e, speed) { if (t.host) t.host.def.land(t.host, e, speed); },
  draw: function (t, cx, cy) { if (t.s0 !== 5) coachDraw(t, Math.round(t.x - cx), Math.round(t.y - cy)); }
});
function coachHost(t) {
  for (var i = 0; i < Things.n; i++) { var c = Things.a[i]; if (c.kind === TH_CARRIAGE && Math.abs(c.homeY - t.homeY - t.h + t.n1) < 20 && c.homeX < t.homeX + t.w - TS && c.homeX + c.w > t.homeX + TS) return c; }
  return null;
}
// Where the painted wall starts behind a coach of this width, so that its ends stand between two windows, or cut as little of one as can be: a window
// is 176 wide with 40 of wall on either side of it.
var W3_WALL = {};
function coachWall(w) {
  if (W3_WALL[w] !== undefined) return W3_WALL[w];
  var best = 1e9, at = 0, k, l, r, v;
  for (k = 0; k < 256; k += 4) {
    l = k; r = (k + w) % 256; v = l > 40 && l < 216 ? (216 - l) * (216 - l) : 0; v += r > 40 && r < 216 ? (r - 40) * (r - 40) : 0;
    v += Math.abs(((k + w / 2) % 128 + 128) % 128 - 64) < 32 ? 1 : 0;                      // and, if it can be had, the same on both sides
    if (v < best) { best = v; at = k; }
  }
  return (W3_WALL[w] = at);
}
// Where a letterbox stands in the dining car, no table is laid.
function coachFlag(t, x, w) {
  for (var i = 0, c; i < World.checks.length; i++) { c = World.checks[i]; if (c.tx * TS + TS > x && c.tx * TS < x + w && c.ty * TS > t.y && c.ty * TS <= t.y + t.h + TS) return true; }
  return false;
}
function coachDraw(t, x, y) {
  var w = t.w, h = t.h, look = t.num.look | 0, shake = t.host && t.host.t1 > 0 ? (Math.floor(Things.now * 40) & 1) * 2 - 1 : 0, i;
  if (x > view.w + 20 || x + w < -20) return;
  x += shake;
  bx.save(); bx.beginPath(); bx.rect(x, y + 10, w, h - 10); bx.clip();
  var c = sprHas('w03.b_wall') ? SPR.clips['w03.b_wall'] : null;
  if (c) {                                                             // the painted wall, its window at the height of his head; through the glass the night goes by
    var top = y + h - (h >= 8 * TS ? 607 : 580), from = -coachWall(w) - (t.tx % 4) * 256;
    for (i = from; i < w; i += c.w) sprDraw(bx, 'w03.b_wall', 0, x + i + c.ox, top + c.oy, false);
  } else { thR('#5a4a5c', x, y + 10, w, h - 90); thR('#286050', x, y + h - 82, w, 82); }
  var b = COACH_BITS[look], k = SPR.clips[b[0]], every = b[2] * TS, n = Math.max(1, Math.floor((w - TS * 2) / every));
  if (k && sprHas(b[0])) for (i = 0; i < n; i++) {
    var bitX = Math.round(x + (w - n * every) / 2 + every * (i + 0.5) - k.w / 2);
    if (look !== 1 || !coachFlag(t, t.x + bitX - x, k.w)) w03Spr(b[0], (i + t.tx) % b[1], bitX, y + h - k.h);
  }
  bx.globalAlpha = 0.24; thR(W3.ink, x, y, w, h); bx.globalAlpha = 1;    // all of it stands back: nothing in here is footing
  bx.restore();
  for (i = 0; i < 2; i++) { var px = i ? x + w - 10 : x; thR(W3.ink, px, y + 10, 10, h - 10); thR(W3.woodD, px + 2, y + 10, 6, h - 10); thR(W3.wood, px + 2, y + 10, 2, h - 10); }
  thR(W3.ink, x, y + 14, w, 8); thR(W3.brassD, x, y + 17, w, 2);
  c = sprHas('w03.carriage') ? SPR.clips['w03.carriage'] : null;
  if (c) { bx.save(); bx.beginPath(); bx.rect(x - 8, y - 14, w + 16, 30); bx.clip(); carriageSprite(c, COACH_ROOF[look], x, y - 12, w); bx.restore(); }
  else { thR(W3.ink, x - 2, y, w + 4, 16); thR(W3.steel, x, y + 2, w, 3); thR(W3.iron, x, y + 5, w, 8); }
}

// --- tunnel ------------------------------------------------------------------
// Its box is the stretch of train the tunnel sweeps: the bottom edge of the box is the ROOF HE RUNS ON. Lamps along it go
// red and a row of hanging ropes comes by (railways really hung those up, to warn the men on the roofs); then the tunnel
// itself, from the right, its brick edge two tiles above the roof. Lying flat he fits. The clock only runs while he is there.
// Both come in from outside the picture and go out of it on the other side (Evrtek, 01-01: "they need to start off screen"),
// whatever the window. It is the same brick past the end of its stretch (TUN_PAST tiles), for whoever can lie down there.
//   s0 0 quiet, 1 the lamp is red, 2 the tunnel is over the train; t0 its clock; n0 the mouth (world px); n1 which sweep this is
//   s1 s2 the columns whose ceiling is shut right now, so he cannot stand up in there; v0 the ropes (world px), 0 for none
var TUN_GAP = 2;                                        // tiles of room above the roof
var TH_TUNNEL = thingKind({
  id: 'tunnel', name: 'Tunnel', w: 40, h: 7, stretch: 'xy', far: true,
  tip: 'A stretch of roof that goes through a tunnel again and again. The bottom of the box is the roof he runs on. The lamps go red, then a low brick edge sweeps along the train from the right: down lies flat under it.',
  props: {
    every: { def: 3.5, min: 1, max: 30, step: 0.5, name: 'Quiet between tunnels (s)' },
    warn: { def: 1.3, min: 0.9, max: 4, step: 0.1, name: 'Lamp before it (s)' },
    long: { def: 1.2, min: 0.4, max: 8, step: 0.1, name: 'How long it lasts (s)' },
    speed: { def: 620, min: 300, max: 1200, step: 20, name: 'Speed (px/s)' },
    hurt: { def: 15, min: 0, max: 50, step: 5, name: 'Hurts' }
  },
  reset: function (t) { t.t0 = Math.max(0, t.num.every - 0.8); },
  respawn: function (t) { tunnelShut(t, 0, 0); t.s0 = 0; t.v0 = 0; t.t0 = Math.max(0, t.num.every - 0.8); },
  step: function (t, dt) {
    var mid = P.x + P.w * 0.5, here = mid > t.x - TS * 3 && mid < t.x + t.w + TS * 3, back = mid;
    if (Duo.on) { here = tunnelTwo(t); mid = W3_TWO.r; back = W3_TWO.l; }
    t.t1 += dt;
    if (t.v0) { t.v0 -= t.num.speed * 1.25 * dt; if (t.v0 + 110 < tunnelEdge(-1, back)) t.v0 = 0; }
    if (t.s0 === 0) {
      if (!here || tunnelLive(t) !== t) { tunnelShut(t, 0, 0); return; }
      t.t0 += dt;
      if (t.t0 >= t.num.every) { t.s0 = 1; t.t0 = 0; t.n1++; thingSfx(t, 'w03.lamp'); sfx('w03.whistle', mid, P.y); }
    } else if (t.s0 === 1) {
      if (t.t0 <= t.num.warn * 0.35 && t.t0 + dt > t.num.warn * 0.35) t.v0 = tunnelEdge(1, mid);
      t.t0 += dt;
      if (((t.t0 * 60) | 0) % 24 === 12) sfx('w03.lamp', mid, P.y);
      if (t.t0 >= t.num.warn) { t.s0 = 2; t.t0 = 0; t.n0 = tunnelEdge(1, mid); sfx('w03.tunnel', mid, P.y); }
    } else {
      t.n0 -= t.num.speed * dt;
      var end = t.n0 + t.num.long * t.num.speed;
      tunnelSpan(t);
      tunnelOver(t, Math.max(TUN_SPAN.a - TUN_PAST * TS, t.n0), Math.min(TUN_SPAN.b + TUN_PAST * TS, end));
      if (end < tunnelEdge(-1, back)) { t.s0 = 0; t.t0 = 0; tunnelShut(t, 0, 0); }
    }
  },
  drawBack: tunnelBack,
  draw: function (t, cx, cy) { tunnelDraw(t, cx, cy); },
  // The other one's parcel is taller than the tunnel is high, and comes down from above it: the brick goes in front of it.
  drawFront: function (t, cx, cy) {
    var b = Duo.box, low = Math.round(t.y + t.h - cy) - TUN_GAP * TS;
    if (!Duo.on || !b.on || t.s0 !== 2 || b.y + b.h > t.y + t.h + TS || b.y + b.h < t.y - TS * 9) return;
    bx.save(); bx.beginPath(); bx.rect(Math.round(b.x - cx) - 70, 0, b.w + 140, low); bx.clip(); tunnelDraw(t, cx, cy); bx.restore();
  }
});

// Just outside the picture, where it comes from (1) and where it goes (-1). Without a picture (the checks): as far from him as that is.
function tunnelEdge(d, mid) {
  var x = mid + d * TS * (d > 0 ? 19 : 22);
  if (typeof Cam === 'undefined' || !view.eh) return x;
  return d > 0 ? Math.max(x, Cam.x + view.w + TS * 2) : Math.min(x, Cam.x - TS * 2);
}
// Stretches of one roof, end to end, are one tunnel: whichever set off goes through them all, and the others wait.
var TUN_SPAN = { a: 0, b: 0 }, TUN_PAST = 14;
function tunnelNext(t, o) { return o.kind === TH_TUNNEL && !o.gone && Math.abs(o.y + o.h - t.y - t.h) < 2 && o.x <= TUN_SPAN.b + TS * 4 && o.x + o.w >= TUN_SPAN.a - TS * 4; }
function tunnelSpan(t) {
  TUN_SPAN.a = t.x; TUN_SPAN.b = t.x + t.w;
  for (var more = true, i, o; more;) for (more = false, i = 0; i < Things.n; i++) {
    o = Things.a[i];
    if (tunnelNext(t, o) && (o.x < TUN_SPAN.a || o.x + o.w > TUN_SPAN.b)) { TUN_SPAN.a = Math.min(TUN_SPAN.a, o.x); TUN_SPAN.b = Math.max(TUN_SPAN.b, o.x + o.w); more = true; }
  }
}
function tunnelLive(t) {
  tunnelSpan(t);
  for (var i = 0, o; i < Things.n; i++) { o = Things.a[i]; if (o !== t && o.kind === TH_TUNNEL && o.s0 && tunnelNext(t, o)) return o; }
  return t;
}
// With two: is one of them at it, and who is furthest on and furthest back. It comes from outside the picture, however much of it there is.
var W3_TWO = { l: 0, r: 0 };
function tunnelTwo(t) {
  var here = false, l = 1e9, r = -1e9, k, x;
  for (k = 0; k < 2; k++) {
    if (!duoIn(k)) continue;
    x = Duo.a[k].P.x + Duo.a[k].P.w * 0.5; l = Math.min(l, x); r = Math.max(r, x);
    if (x > t.x - TS * 3 && x < t.x + t.w + TS * 3) here = true;
  }
  if (l > r) l = r = P.x + P.w * 0.5;
  if (typeof Cam !== 'undefined' && view.eh) { r = Math.max(r, Cam.x + view.w - TS * 17); l = Math.min(l, Cam.x + TS * 20); }
  W3_TWO.l = l; W3_TWO.r = r; return here;
}
function tunnelHim(t, a, b) {
  var floor = t.y + t.h, low = floor - TUN_GAP * TS, mid = P.x + P.w * 0.5;
  if ((mid < TUN_SPAN.a || mid > TUN_SPAN.b) && P.y + P.h < floor - TS * 3) return;      // up on something higher, next door: that is not this roof
  if (b > a && P.x + P.w > a && P.x < b && P.y < low - 2 && P.y + P.h > t.y && P.y + P.h < floor + 8) {
    // Too tall: it takes his cap, and he is flat now whether he meant to be or not.
    if (playerHurt(t.num.hurt, -1)) { feelHit(0.5, P.x + P.w * 0.5, low); fxChips(P.x + P.w * 0.5, low, 5, W3.maroonL); sfx('w03.crash', P.x, P.y); }
    if (P.grounded || P.y + P.h > floor - TS * 1.6) {
      P.y += P.h - crouchHeight(); P.h = crouchHeight(); P.crouch = true; P.vy = Math.max(P.vy, 0);
    } else { P.vy = Math.max(P.vy, 60); P.x -= 1; }
  }
}
function tunnelOver(t, a, b) {
  var floor = t.y + t.h, low = floor - TUN_GAP * TS, i, f;
  w03Each(tunnelHim, t, a, b);
  for (i = 0; i < Foes.n; i++) {                       // it asks everybody the same question
    f = Foes.a[i];
    if (!f.alive || f.def.boss || f.def.ducks || f.x + f.w <= TUN_SPAN.a || f.x >= TUN_SPAN.b || f.x + f.w <= a || f.x >= b || f.y >= low - 2 || f.y + f.h > floor + 8 || f.y + f.h < t.y) continue;
    if (f.tunnelN === t.n1) continue;
    f.tunnelN = t.n1;
    foeHurt(f, 1, -1, 'tunnel'); f.stunT = Math.max(f.stunT, 1.2); f.tellT = 0;
  }
  var tx = Math.floor((P.x + P.w * 0.5) / TS), to = tx;
  if (Duo.on) { tx = Math.floor(Math.max(a, tunnelFirst(-1)) / TS); to = Math.floor(Math.min(b, tunnelFirst(1)) / TS); }
  tunnelShut(t, Math.max(Math.ceil(a / TS), tx - 4), Math.min(Math.floor(b / TS), to + 5));
}
// Over both of them, and over whatever is between: where the one further back is (-1), or the one further on (1).
function tunnelFirst(d) {
  for (var k = 0, x = null, m; k < 2; k++) if (duoIn(k)) { m = Duo.a[k].P.x + Duo.a[k].P.w * 0.5; if (x === null || (m - x) * d > 0) x = m; }
  return x === null ? P.x + P.w * 0.5 : x;
}
// The ceiling round him, as real as brick while it is there: he crawls until it has passed.
function tunnelShut(t, c0, c1) {
  var row = Math.round((t.y + t.h) / TS) - TUN_GAP - 1, c;
  for (c = t.s1; c < t.s2; c++) if (c < c0 || c >= c1) thingSolid(c, row, false);
  for (c = c0; c < c1; c++) if (thingClear(c * TS, row * TS, TS, TS)) thingSolid(c, row, true);
  t.s1 = c0; t.s2 = Math.max(c0, c1);
}
// Inside there is no country: a wall going by, its ribs and lamps smeared by the speed. Behind the train, so he and the carriages stand out against it.
function tunnelBack(t, cx, cy) {
  if (t.v0) {                                            // the ropes hang from an arm, and the arm from a post beside the track
    var px = Math.round(t.v0 - cx) + 76, py = Math.round(t.y + t.h - cy) - TUN_GAP * TS - 98, ph = Math.round(t.y + t.h - cy) + TS * 5 - RAIL_UP - py;
    thR(W3.ink, px, py, 12, ph); thR(W3.woodD, px + 2, py + 2, 8, ph - 4); thR(W3.woodL, px + 2, py + 2, 2, ph - 4);
  }
  if (t.s0 !== 2) return;
  var end = t.n0 + t.num.long * t.num.speed, a = Math.max(-40, Math.round(t.n0 - cx)), b = Math.min(view.w + 40, Math.round(end - cx)), roll = Math.round(t.n0 - cx), x, y;
  if (b <= a) return;
  var foot = Math.min(view.h, Math.round(t.y + t.h - cy) + TS * 5 - RAIL_UP + 6);      // the wall stands beside the track: under the rails the ground goes on
  thR('#1a1322', a, 0, b - a, foot);
  for (y = Math.round(t.y + t.h - cy) % 40 - 40; y < foot - 3; y += 40) thR('#231a2c', a, y, b - a, 3);
  for (x = roll + 60; x < b; x += 130) if (x + 34 > a) { thR('#2c2034', Math.max(a, x), 0, Math.min(34, b - x), foot); thR('#38283e', Math.max(a, x), 0, 4, foot); }
  y = Math.round(t.y + t.h - cy) - 34;
  bx.save(); bx.beginPath(); bx.rect(a, 0, b - a, foot); bx.clip();
  for (x = roll + 110; x < b; x += 260) if (x > a) { bx.globalAlpha = 0.16; w03Puff(x, y, 40, '#f0a840'); bx.globalAlpha = 1; thR('#6c4418', x - 34, y - 2, 60, 4); thR('#f0a840', x - 16, y - 3, 30, 6); thR(W3.lampL, x - 6, y - 3, 14, 6); }
  bx.restore();
}
// The brick over the opening: half an arch at either end, their outer edges at a and b, and a flat crown between them, all of it cut from the one sheet
// (its brick is 154 wide, the first 24 columns of the arch are as good as level, and rows 7 to 26 are plain wall). Nothing hangs past the tunnel's end.
function tunnelMouth(a, b, low, open) {
  var c = SPR.clips['w03.tunnelmouth'], brick = 154, y = low - c.h, m = open ? (a + b) >> 1 : a, k = b - brick, x, r, n;
  for (r = y - 20; r > -20; r -= 20) for (x = k; x > a - brick; x -= brick) mouthBit(c, Math.max(a, x), r, Math.min(brick, x + brick - a), 20, Math.max(0, a - x), 7, false);
  for (x = k - 24, n = 0; x > (open ? a + brick : a) - 24; x -= 24, n++) mouthBit(c, x, y, 24, 50, 0, 0, !(n & 1));
  mouthBit(c, Math.max(m, k), y, b - Math.max(m, k), c.h, Math.max(0, m - k), 0, false);
  if (m > a) { n = Math.min(brick, m - a); mouthBit(c, a, y, n, c.h, brick - n, 0, true); }
}
// w by h of the sheet from (sx, sy), put down at x, y, or turned round.
function mouthBit(c, x, y, w, h, sx, sy, flip) {
  if (x > view.w || x + w < 0) return;
  bx.save(); bx.beginPath(); bx.rect(x, y, w, h); bx.clip();
  sprDraw(bx, 'w03.tunnelmouth', 0, flip ? x + sx + w - c.ox : x - sx + c.ox, y - sy + c.oy, flip); bx.restore();
}
// The roof under one of its lamps: where it is now, and how far (by) it has gone since the level began.
function tunnelRoof(t, x) {
  var row = t.homeY + t.h, i, c;
  tunnelRoof.by = 0;
  for (i = 0; i < Things.n; i++) {
    c = Things.a[i];
    if ((c.kind !== TH_CARRIAGE && c.kind !== TH_COACH) || c.gone || Math.abs(c.homeY - row) > 20 || x < c.homeX + 16 || x > c.homeX + c.w - 16) continue;
    if (c.s0 === 5 || (c.kind === TH_CARRIAGE && x - c.homeX < c.n0 + 16)) return null;
    tunnelRoof.by = c.x - c.homeX; return c.y;
  }
  return isBlocking(tileAt(Math.floor(x / TS), Math.floor((row + 4) / TS))) ? row : null;
}
function tunnelDraw(t, cx, cy) {
  var floor = Math.round(t.y + t.h - cy), low = floor - TUN_GAP * TS, i, x, on = tunnelLive(t), red = on.s0 === 1 ? Math.floor(on.t0 * 6) % 2 === 0 : on.s0 === 2;
  var n = Math.max(1, Math.round(t.w / (TS * 11))), every = t.w / n;
  for (i = 0; i < n; i++) {
    x = Math.round(t.x + every * (i + 0.5));
    floor = tunnelRoof(t, x);                             // each lamp stands on the roof it was put on and goes where that goes; over a gap there is none
    if (floor === null) continue;
    x = Math.round(x + tunnelRoof.by - cx); floor = Math.round(floor - cy);
    if (x < -40 || x > view.w + 40 || (on.s0 === 2 && x + cx > on.n0 && x + cx < on.n0 + on.num.long * on.num.speed)) continue;     // the tunnel has it
    if (red) { bx.globalAlpha = 0.22; w03Puff(x, floor - 58, 34, '#ff5038'); bx.globalAlpha = 0.3; w03Puff(x, floor - 58, 22, '#ff7a50'); bx.globalAlpha = 1; }
    if (w03Spr('w03.warninglamp', red ? 1 : 0, x - 20, floor - 72)) continue;
    thR(W3.ink, x - 3, floor - 50, 6, 50); thR(W3.mid, x - 1, floor - 48, 2, 48); thR(W3.ink, x - 8, floor - 6, 16, 6); thR(W3.iron, x - 6, floor - 4, 12, 4);
    w03Puff(x, floor - 58, 12, W3.ink); w03Puff(x, floor - 58, 9, W3.brass); w03Puff(x, floor - 58, 7, red ? '#ff4a3a' : '#5c2030', red ? '#ffd0b0' : '#7a2f2f');
    thR(W3.ink, x - 7, floor - 74, 14, 5); thR(W3.brass, x - 5, floor - 73, 10, 2);
  }
  floor = Math.round(t.y + t.h - cy);
  if (t.v0) {                                           // the ropes: harmless, and exactly as low as what follows them
    var rx = Math.round(t.v0 - cx);
    thR(W3.ink, rx - 4, low - 90, 92, 8); thR(W3.woodL, rx - 2, low - 88, 88, 3);
    for (i = 0; i < 6; i++) { thR(W3.ink, rx + 4 + i * 15, low - 84, 4, 84); thR(W3.cream, rx + 5 + i * 15, low - 84, 2, 82); thR(W3.maroonL, rx + 3 + i * 15, low - 8, 6, 8); }
  }
  if (t.s0 !== 2) return;
  var a = Math.round(t.n0 - cx), b = Math.round(t.n0 + t.num.long * t.num.speed - cx);
  var a0 = Math.max(-40, a), b0 = Math.min(view.w + 40, b), roll = Math.round(t.n0 - cx);
  if (b0 <= a0) return;
  bx.globalAlpha = 0.22; thR(W3.ink, a0, low, b0 - a0, Math.min(view.h, floor + TS * 5 - RAIL_UP + 6) - low); bx.globalAlpha = 1;
  thR(W3.ink, a0, -4, b0 - a0, low + 4);
  var vault = sprHas('w03.tunnelroof');
  if (vault) {                                         // the brick edge itself: its last row is the height he has to be under
    bx.save(); bx.beginPath(); bx.rect(a0, low - 34, b0 - a0, 34); bx.clip();
    for (x = roll + Math.floor((a0 - roll) / 168) * 168; x < b0; x += 168) sprDraw(bx, 'w03.tunnelroof', 0, x + 84, low, false);
    bx.restore();
  } else {
  thR('#38202c', a0, low - 34, b0 - a0, 30);
  for (var r = 0; r < 3; r++) for (x = roll + (r & 1) * 14; x < b0; x += 28) if (x + 24 > a0) { thR('#5c3430', x + 1, low - 33 + r * 10, 25, 8); thR('#885040', x + 1, low - 33 + r * 10, 25, 2); }
  thR(W3.ink, a0, low - 4, b0 - a0, 4); thR('#b88858', a0, low - 6, b0 - a0, 2);
  }
  if (!sprHas('w03.tunnelmouth')) { thR(W3.ink, b - 14, low - 60, 20, 60); for (r = low - 20; r > low - 60; r -= 18) { thR('#5c3430', b - 12, r, 16, 15); thR('#885040', b - 12, r, 16, 3); } }
  if (sprHas('w03.tunnelmouth')) tunnelMouth(a, b, low - 34, true);
  for (x = roll + 90; x < b0; x += 260) if (x > a0) { w03Puff(x, low - 60, 9, W3.brassD); w03Puff(x, low - 60, 6, W3.lamp, W3.lampL); }
  if (!sprHas('w03.tunnelmouth')) {
    thR(W3.ink, a - 12, -4, 34, low + 8);
    for (r = low - 16; r > -20; r -= 18) { thR('#885040', a - 10, r, 30, 15); thR('#b88858', a - 10, r, 30, 3); thR('#5c3430', a - 10, r + 12, 30, 3); }
    thR(W3.cream, a - 10, low - 2, 30, 4);
  }
}

// --- steam ---------------------------------------------------------------------
// The box is the jet, the vent sits on its bottom edge. White steam never hurts: it throws him to the top of the box and gives his air jump back.
//   s0 0 off, 1 gathering, 2 blowing; t0 the clock
var TH_STEAM = thingKind({
  id: 'steam', name: 'Steam vent', w: 2, h: 5, stretch: 'y',
  tip: 'A brass vent in the roof. It hisses, then blows a jet that lifts him to the top of the box, and a little more with jump held. With a link it only blows while the link is on.',
  props: {
    on: { def: 1.4, min: 0.2, max: 20, step: 0.1, name: 'Blows for (s)' },
    off: { def: 1.4, min: 0, max: 20, step: 0.1, name: 'Rests for (s, 0 never)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' },
    lift: { def: 1, min: 0.5, max: 2, step: 0.1, name: 'Strength' }
  },
  reset: function (t) { t.t0 = t.num.phase * (t.num.on + t.num.off); t.on = !t.link; },
  signal: function (t, on) { t.on = on; t.t0 = Math.max(0, t.num.off - 0.5); },
  step: function (t, dt) {
    var was = t.s0;
    if (t.on) t.t0 += dt;
    var c = t.t0 % (t.num.on + t.num.off);
    t.s0 = !t.on ? 0 : c >= t.num.off ? 2 : c >= t.num.off - 0.5 ? 1 : 0;
    if (t.s0 === 2 && was !== 2) thingSfx(t, 'w03.steam');
    if (t.s0 !== 2) return;
    for (var i = 0; i < Foes.n; i++) {
      var f = Foes.a[i];
      if (!f.alive || f.def.heavy || f.def.boss || f.def.flies || f.x + f.w * 0.5 < t.x || f.x + f.w * 0.5 > t.x + t.w || f.y + f.h <= t.y || f.y + f.h > t.y + t.h + 12) continue;
      f.vy = Math.min(f.vy, -430); f.ride = null; f.grounded = false; f.y -= 1;
    }
  },
  zone: function (t, dt) {
    if (t.s0 !== 2 || P.knockT > 0) return;
    var mid = P.x + P.w * 0.5;
    if (mid < t.x - 4 || mid > t.x + t.w + 4) return;
    var top = 520 * t.num.lift;
    if (P.vy < -top) return;                                           // he is already faster than the steam
    if (P.grounded) { playerUnride(); P.vy = -top * 0.7; P.surfT = 0.1; thingSfx(t, 'w03.steam'); }
    P.vy = Math.max(-top, P.vy - 6800 * dt);
    P.grounded = false; P.coyoteT = 0; P.cut = true; P.airJumps = TUNE.airJumps | 0;
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), foot = y + t.h, mid = x + (t.w >> 1), i, k, fr, now = Things.now;
    // its box stands on the floor, and on a train that sways it goes up and down with it
    for (i = 0; i < Things.n; i++) { k = Things.a[i]; if (k.def.id === 'carriage' && !k.gone && t.x + t.w > k.x && t.x < k.x + k.w && Math.abs(k.y - t.y - t.h) < 26) { foot = Math.round(k.y - cy); break; } }
    foot -= 8;
    if (t.s0 === 1) for (i = 0; i < 4; i++) { k = (now * 2.6 + i * 0.25) % 1; w03Puff(mid + Math.sin(i * 9 + now * 7) * 9, foot - 10 - k * 34, 7 * (1 - k) + 2, '#a8b8cc', '#e8eef4'); }
    if (t.s0 === 2) {
      if (sprHas('w03.jet') && t.h > 116) {                               // from its torn top down to the grille, and a burst of small puffs where it comes out
        fr = Math.floor(now * 22) % 5; sprDraw(bx, 'w03.jettop', fr, mid, y + 92, false);
        sprStretchV(bx, 'w03.jet', fr, mid - 40, y + 92, foot - 8 - y - 92, 0, 0);
        for (i = 0; i < 7; i++) { k = (now * 4.5 + i / 7) % 1; w03Puff(mid + (i - 3) * (5 + k * 7), foot - 9 - k * 16, 7 - k * 4, '#94a6c8', '#f8fcfc'); }
      } else if (sprHas('w03.steam')) {
        var c = SPR.clips['w03.steam']; fr = 1 + (Math.floor(now * 10) & 1);
        for (i = foot - 8; i > y; i -= c.h - 12) sprDraw(bx, 'w03.steam', i - c.h + 12 <= y ? 3 : fr, mid - c.w / 2 + c.ox, i - c.h + c.oy, false);
      } else {
        bx.globalAlpha = 0.55; thR('#8fa3b8', mid - 16, y + 24, 32, t.h - 30); thR('#d8e4ee', mid - 9, y + 12, 18, t.h - 18); bx.globalAlpha = 1;
        var n = Math.ceil(t.h / 15);
        for (i = 0; i < n; i++) {
          k = (now * 3.2 + i / n) % 1;
          var py = foot - 8 - k * (t.h - 6), wob = Math.sin(i * 2.4 + now * 9) * (6 + k * 8);
          w03Puff(mid + wob, py, 8 + k * 9, i % 3 ? '#c4d0de' : '#a8b8cc', '#f4f8fc');
        }
      }
    }
    if (!w03Spr('w03.vent', 0, mid - 32, foot - 14)) {
      thR(W3.ink, mid - 24, foot - 10, 48, 10); thR(W3.brass, mid - 22, foot - 8, 44, 6); thR(W3.brassL, mid - 22, foot - 8, 44, 2);
      for (i = 0; i < 6; i++) thR(W3.ink, mid - 19 + i * 7, foot - 6, 3, 4);
    }
  }
});

// --- a hole punched in the floor -------------------------------------------------
// In tiles it takes up to two rows out and puts them back; in a carriage roof, which has no tiles, it lets whoever is over it fall through.
//   s0 0 not there, 1 open, 2 about to mend; s1 1: made while playing; t0 seconds left; n0 which tiles it took; t.host the carriage
var TH_PUNCHHOLE = thingKind({
  id: 'punchhole', name: 'Punched hole', w: 2, h: 1, stretch: 'x',
  tip: 'A hole in a roof or a floor, as the Ticket Inspector punches them. This one is there for good. Put it on the top row of the floor.',
  reset: function (t) { t.s1 = 0; t.host = null; holeOpen(t, 0); },
  respawn: function (t) { if (t.s1 && t.s0) holeShut(t); },
  step: function (t, dt) {
    if (!t.s0) return;
    if (t.host) { t.x = t.host.x + t.v0; t.y = t.host.y; if (t.host.s0 === 5) { t.s0 = 0; t.host = null; return; } w03Each(holeHim, t); for (var i = 0; i < Foes.n; i++) if (Foes.a[i].alive && !Foes.a[i].def.flies) holeDrop(t, Foes.a[i]); }
    if (!t.s1) return;
    t.t0 -= dt;
    if (t.t0 < 0.7) t.s0 = 2;
    if (t.t0 <= 0) { if (t.host || thingClear(t.x, t.y, t.w, TS * 2)) { holeShut(t); thingSfx(t, 'w03.jam'); } else t.t0 = 0.05; }
  },
  draw: function (t, cx, cy) {
    if (!t.s0) return;
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, i, d = t.host ? 26 : TS;
    if (t.s0 === 2 && (Math.floor(t.t0 * 16) & 1)) bx.globalAlpha = 0.45;
    if (t.host) { thR(W3.ink, x, y - 1, w, 30); thR('#38202c', x + 4, y + 18, w - 8, 12); thR('#5c3430', x + 8, y + 26, w - 16, 4); }
    for (i = 0; i < 4; i++) {                              // the torn edge, bent down
      thR(W3.ink, x, y + i * 6, 9 - i * 2, 7); thR(W3.steel, x, y + i * 6 + 1, 6 - i * 2, 3);
      thR(W3.ink, x + w - 9 + i * 2, y + i * 6, 9 - i * 2, 7); thR(W3.steel, x + w - 6 + i * 2, y + i * 6 + 1, 6 - i * 2, 3);
    }
    if (t.s0 === 2) { thR(W3.brassL, x + 4, y, w - 8, 2); thR(W3.brassL, x + 4, y + 8, w - 8, 2); }
    bx.globalAlpha = 1;
  }
});
function holeOpen(t, secs) {
  t.s0 = 1; t.t0 = secs; t.n0 = 0;
  t.host = carriageAt(t.x + t.w * 0.5, t.y, 14); t.v0 = t.host ? t.x - t.host.x : 0;
  if (t.host) return;
  var cols = t.w / TS, c, r, i;
  for (c = 0; c < cols; c++) for (r = 0; r < 2; r++) {
    if (tileAt(t.tx + c, t.ty + r) !== SOLID || t.ty + r >= World.h) break;
    i = wIdx(t.tx + c, t.ty + r); World.t[i] = EMPTY; t.n0 |= 1 << (c * 2 + r);
  }
}
function holeShut(t) {
  for (var c = 0; c < t.w / TS; c++) for (var r = 0; r < 2; r++) if (t.n0 & (1 << (c * 2 + r))) World.t[wIdx(t.tx + c, t.ty + r)] = SOLID;
  t.n0 = 0; t.s0 = 0; t.host = null;
}
function holeHim(t) { holeDrop(t, P); }
function holeDrop(t, e) {
  var mid = e.x + e.w * 0.5;
  if (e.ride !== t.host || mid < t.x + 7 || mid > t.x + t.w - 7) return;
  if (blockedBox(e.x, e.y + 7, e.w, e.h)) return;
  e.ride = null; e.grip = 1; e.y += 7; e.vy = Math.max(e.vy, 160); e.vx *= 0.4; e.grounded = false;
  if (e === P) P.coyoteT = 0;
}
// Punch one now: `x` its left edge, `feet` the line it goes into. Null if there is no floor for it there.
function w03Punch(x, feet, tiles, secs) {
  var i, t = null, host = carriageAt(x + tiles * TS * 0.5, feet, 14);
  if (!host) { x = Math.round(x / TS) * TS; if (tileAt(x / TS, Math.floor((feet + 4) / TS)) !== SOLID) return null; }
  else { if (x < host.x + host.n0) x = host.x + host.n0; if (x + tiles * TS > host.x + host.w) x = host.x + host.w - tiles * TS; x = host.x + Math.round(x - host.x); }
  for (i = 0; i < Things.n && !t; i++) if (Things.a[i].kind === TH_PUNCHHOLE && Things.a[i].s1 && !Things.a[i].s0) t = Things.a[i];
  if (!t) {
    if (Things.n >= THING_MAX) return null;
    t = Things.a[Things.n++];
    t.kind = TH_PUNCHHOLE; t.def = ThingKinds[TH_PUNCHHOLE]; t.spec = {}; t.num = {}; t.link = 0; t.on = t.rider = false; t.sf.on = false;
    t.s2 = 0; t.t1 = t.t2 = t.n1 = t.v1 = t.v2 = 0;
  }
  t.s1 = 1; t.w = tiles * TS; t.h = TS;
  t.x = t.px = x; t.y = t.py = host ? host.y : Math.floor((feet + 4) / TS) * TS;
  t.homeX = t.x; t.homeY = t.y; t.tx = Math.floor(t.x / TS); t.ty = Math.floor(t.y / TS);
  holeOpen(t, secs);
  return t;
}

// --- luggage: a suitcase that is only a suitcase -----------------------------------
// The same picture as the one that bites, and it never blinks.
var TH_LUGGAGE = thingKind({
  id: 'luggage', name: 'Luggage (harmless)', w: 2, h: 2,
  tip: 'A suitcase that is only a suitcase, in the same picture as the one that bites. The live one blinks now and then. Put some of these round it. A letter or a blast bursts it open.',
  props: { dusty: { def: 0, min: 0, max: 1, step: 1, name: 'Dusty (0 or 1)' } },
  reset: function (t) { t.host = null; },
  // It stands on the carriage under it, on a cart half a tile lower, and goes where that goes: it stayed hanging in the air when its train fell away.
  step: function (t) {
    if (!t.s1) { t.s1 = 1; t.host = luggageHost(t); }
    var c = t.host; if (!c) return;
    t.x = t.homeX + c.x - c.homeX; t.y = c.y - t.h;
  },
  respawn: function (t) { t.s0 = 0; },
  mail: function (t) { return luggagePop(t); },
  blast: function (t) { luggagePop(t); },
  draw: function (t, cx, cy) {
    if (t.s0 || (t.host && t.host.s0 === 5)) return;
    var x = Math.round(t.x - cx) + 24, y = Math.round(t.y + t.h - cy);
    if (!sprDraw(bx, 'suitcase.move', 0, x, y, false, t.num.dusty ? SUIT_DUSTY : null)) { thBox(x - 24, y - 34, 48, 34, W3.wood, W3.woodL, W3.woodD); thR(W3.brass, x - 14, y - 32, 4, 30); thR(W3.brass, x + 10, y - 32, 4, 30); }
  }
});
function luggageHost(t) {
  for (var i = 0; i < Things.n; i++) { var c = Things.a[i]; if (c.kind === TH_CARRIAGE && Math.abs(c.homeY - t.homeY - t.h) < 4 && c.homeX < t.homeX + t.w - 8 && c.homeX + c.w > t.homeX + 8) return c; }
  return null;
}
// Somebody's holiday, all over the roof.
function luggagePop(t) {
  if (t.s0) return false;
  t.s0 = 1;
  var x = t.x + 24, y = t.y + t.h - 20, d = P.x < t.x ? 1 : -1, i, c = ['#f8f0e0', '#b85848', '#4a64a0', '#48907c'];
  for (i = 0; i < 4; i++) fxPaper(x, y, d, 3, c[i]);
  fxChips(x, y, 4, W3.wood); fxCloud(x, y + 8, d, 3); thingSfx(t, 'w03.lid');
  return true;
}
var SUIT_DUSTY = { '#5a3b2a': '#5e6656', '#c45738': '#9a8f6a', '#7a2f2f': '#4f5a48', '#353044': '#34383a' };

// --- buffer --------------------------------------------------------------------------
// The end of a string of carts, as a railway says it: a red and white beam on two posts, with a lamp. It is a wall. The gap he can go up
// through is right in front of it, and whoever jumps short lands there too, for the end of a carriage has no wall of its own; without it the low road went on into the dark behind a pair of wheels, and off its end.
var TH_BUFFER = thingKind({
  id: 'buffer', name: 'Buffer stop', w: 1, h: 4, stretch: 'y',
  tip: 'The end of a string of carts: a wall with a red lamp. Put it in the first column of the carriage behind the gap that leads back up, its top on the roof row.',
  reset: function (t) { for (var y = t.ty; y < t.ty + Math.round(t.h / TS); y++) thingSolid(t.tx, y, true); },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy) + TS, h = t.h - TS + 18, i, on = (Things.now * 1.6 | 0) & 1;
    if (sprHas('w03.buffer')) {                                          // its feet are on the rail, its lamp keeps its own light
      if (on) { bx.globalAlpha = 0.2; w03Puff(x + 16, y + 7, 27, '#ff5038'); bx.globalAlpha = 0.28; w03Puff(x + 16, y + 7, 18, '#ff7a50'); bx.globalAlpha = 1; }
      sprStretchV(bx, 'w03.buffer', on, x - 18, y - 12, h + 12, 92, 30);
      if (on) { w03Puff(x + 16, y + 7, 6, '#ff5a40', '#ffe0c8'); }
      return;
    }
    for (i = 0; i < 2; i++) { thR(W3.ink, x + 4 + i * 16, y + 14, 9, h - 14); thR(W3.mid, x + 6 + i * 16, y + 14, 5, h - 14); thR(W3.steel, x + 6 + i * 16, y + 14, 2, h - 14); }
    for (i = 0; i < 2; i++) {
      var by = y + 26 + i * 34;
      thR(W3.ink, x - 4, by, 38, 20); thR('#c84838', x - 2, by + 2, 34, 16); thR('#f0e4d8', x + 7, by + 2, 9, 16); thR('#f0e4d8', x + 24, by + 2, 8, 16); thR('#ffffff', x - 2, by + 2, 34, 2);
      thR(W3.ink, x - 12, by + 4, 9, 12); thR(W3.steel, x - 10, by + 6, 6, 8);                    // the buffers, towards him
    }
    if (on) { bx.globalAlpha = 0.3; w03Puff(x + 16, y + 12, 17, '#ff5038'); bx.globalAlpha = 1; }
    w03Puff(x + 16, y + 12, 9, W3.ink); w03Puff(x + 16, y + 12, 7, on ? '#ff5a40' : '#7a2f2f', on ? '#ffd0b0' : '#b85848');
  }
});

// --- rack ----------------------------------------------------------------------------
// What holds a girder over the roofs: a post at either end down to the train, a strut under each corner. A picture, and it stands behind him.
// The stay between a post and its girder: an angle iron, lit along its upper edge, a plate with two rivets at the foot of it.
function rackBrace(x, y, d) {
  thStamp('rackbrace|' + d, x - 2, y - 4, 56, 52, d > 0 ? 0 : 52, 0, function (sx, sy) {
    var i, X = function (u, w) { return d > 0 ? sx + u : sx + 4 - u - w; };
    for (i = 0; i < 36; i++) thR(W3.ink, X(3 + i, 3), sy + 38 - i, 3, 9);
    for (i = 0; i < 36; i++) { thR('#333e64', X(4 + i, 1), sy + 39 - i, 1, 7); thR('#4a5780', X(4 + i, 1), sy + 39 - i, 1, 5); thR('#64739c', X(4 + i, 1), sy + 39 - i, 1, 2); thR(d > 0 ? '#9aabcc' : '#8496bc', X(4 + i, 1), sy + 39 - i, 1, 1); }
    for (i = 8; i < 32; i += 11) { thR('#b4c4dc', X(4 + i, 1), sy + 42 - i, 1, 1); thR('#262e4e', X(5 + i, 1), sy + 42 - i, 1, 1); }
    thR(W3.ink, X(0, 13), sy + 32, 13, 16); thR('#56648c', X(1, 11), sy + 33, 11, 14); thR('#9aabcc', X(1, 11), sy + 33, 11, 1); thR('#333e64', X(1, 11), sy + 45, 11, 2);
    for (i = 0; i < 2; i++) { thR('#b4c4dc', X(8, 2), sy + 36 + i * 6, 2, 2); thR('#333e64', X(8, 2), sy + 38 + i * 6, 2, 1); }
  });
}
var TH_RACK = thingKind({
  id: 'rack', name: 'Posts under a girder', w: 6, h: 5, stretch: 'xy', behind: true,
  tip: 'Two thin posts that hold a girder up. The top edge goes on the row of the girder, the bottom edge on the roof they stand on. Only a picture.',
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy) + 12, w = t.w, h = t.h - 10, i, k, px, d;
    if (x > view.w + 20 || x + w < -20) return;
    for (i = 0; i < 2; i++) {
      px = i ? x + w - 14 : x + 6; d = i ? -1 : 1;
      rackBrace(px + 4, y, d);
      thR(W3.ink, px, y, 8, h); thR('#4a5780', px + 1, y, 6, h); thR('#8496bc', px + 1, y, 1, h); thR('#64739c', px + 2, y, 2, h); thR('#333e64', px + 6, y, 1, h);
      for (k = 64; k < h - 30; k += 64) { thR(W3.ink, px - 2, y + k, 12, 9); thR('#56648c', px - 1, y + k + 1, 10, 7); thR('#9aabcc', px - 1, y + k + 1, 9, 1); thR('#333e64', px - 1, y + k + 7, 10, 1); thR('#b4c4dc', px + 1, y + k + 3, 2, 2); thR('#b4c4dc', px + 5, y + k + 3, 2, 2); thR('#6c4438', px + 3, y + k + 10, 1, 5 + k % 7); }
      thR(W3.ink, px - 6, y + h - 14, 20, 14); thR('#56648c', px - 5, y + h - 13, 18, 5); thR('#9aabcc', px - 5, y + h - 13, 16, 1); thR('#3b476e', px - 3, y + h - 8, 14, 7); thR('#64739c', px - 3, y + h - 8, 3, 7); thR('#b4c4dc', px - 3, y + h - 11, 2, 2); thR('#b4c4dc', px + 9, y + h - 11, 2, 2);
    }
  }
});

// --- rails ---------------------------------------------------------------------------
// Where the wheels end: this far above the row the track was put on.
var RAIL_UP = 15;
var W3_FAR = { line: '#33437c', dim: '#2a3769' };
var TH_RAILS = thingKind({
  id: 'rails', name: 'Rails racing past', w: 20, h: 1, stretch: 'x', behind: function (t) { return !t.num.front && !t.num.wheels; },
  tip: 'Track that rushes by: put it five rows below the roof of a train, two below a cart; it lies where their wheels end. Only a picture, unless it takes him: use that where nothing is under it.',
  props: { speed: { def: 700, min: 0, max: 1600, step: 50, name: 'Speed (px/s)' }, bridge: { def: 0, min: 0, max: 1, step: 1, name: 'On a bridge (0 or 1)' },
    bank: { def: 0, min: 0, max: 8, step: 1, name: 'On a bank this high (tiles)' }, wheels: { def: 0, min: 0, max: 1, step: 1, name: 'And the wheels of a train that is built of blocks (0 or 1)' },
    kill: { def: 0, min: 0, max: 1, step: 1, name: 'It takes him: sparks, and he is gone (0 or 1)' },
    front: { def: 0, min: 0, max: 1, step: 1, name: 'Runs in front of the ground, past a platform (0 or 1)' } },
  // It looks like ground, so it is where a fall ends: without this he sank through track, field and hills into the sky below them.
  zone: function (t) {
    if (!t.num.kill || P.y > World.py) return;
    var x = P.x + P.w * 0.5, i;
    for (i = 0; i < 3; i++) fxSpark(x - i * 14, t.y - 4, -1, 8);
    fxDust(x, t.y, -1, 6); feelShake(0.4); sfx('w03.crash', x, t.y);
    P.y = World.py + TS * 10 + 1;                                       // as down any other hole (player.js)
  },
  // A train built of blocks: its track lies behind it, its wheels stand in front of it. Behind it they were cut in half by its own floor.
  drawBack: function (t, cx, cy) { if (t.num.wheels && !t.num.front) railsDraw(t, cx, cy); },
  draw: function (t, cx, cy) {
    if (!t.num.wheels || t.num.front) railsDraw(t, cx, cy);
    if (t.num.wheels) railsWheels(t, cx, Math.round(t.y - cy) - RAIL_UP);
  }
});
function railsDraw(t, cx, cy) {
  var x = Math.max(-40, Math.round(t.x - cx)), e = Math.min(view.w + 40, Math.round(t.x + t.w - cx)), y = Math.round(t.y - cy) - RAIL_UP, i, step = 38;
  if (e <= x) return;
  if (t.num.bank) railsBank(t, cx, x, e, y);
  var off = Math.round((t.x - cx) - (Things.now * t.num.speed) % step);
  if (t.num.bridge) {                                                 // the girder in the colours of the far country, open between its bars: nobody takes it for a floor
    thR(W3_FAR.line, x, y + 13, e - x, 3); thR(W3_FAR.line, x, y + 31, e - x, 2);
    var o2 = Math.round((t.x - cx) - (Things.now * t.num.speed) % (step * 2));
    for (i = o2 + Math.ceil((x - o2) / 76) * 76; i < e - 12; i += 76) { thR(W3_FAR.line, i, y + 16, 3, 15); for (var k = 0; k < 6; k++) thR(W3_FAR.dim, i + 8 + k * 5, y + 17 + k * 2, 5, 3); }
  }
  for (i = off + Math.ceil((x - off) / step) * step; i < e - 18; i += step) { thR(W3.ink, i, y + 6, 20, 8); thR(W3.woodD, i + 1, y + 7, 18, 4); }
  thR(W3.ink, x, y, e - x, 7); thR(W3.mid, x, y + 1, e - x, 4); thR(W3.steel, x, y + 1, e - x, 1);
}
// The second line beside ours, a little higher: a bank of ballast, and what lies on it goes by as fast as everything else.
function railsBank(t, cx, x, e, y) {
  var h = t.num.bank * TS + RAIL_UP - 6, i, k, roll = (t.x - cx) - (Things.now * t.num.speed) % 304;
  thR('#1a2246', x, y + 6, e - x, h); thR('#2a3664', x, y + 6, e - x, 3); thR('#131a38', x, y + 6 + (h >> 1), e - x, h - (h >> 1));
  for (i = Math.round(roll) + Math.ceil((x - roll) / 304) * 304 - 304; i < e; i += 304) for (k = 0; k < 9; k++) {
    var sx = i + ((k * 97 + 13) % 304), sy = y + 14 + (k * 29) % Math.max(8, h - 16), sw = 8 + (k * 7) % 18;
    if (sx + sw > x && sx < e) thR(k & 1 ? '#2a3664' : '#0e1430', Math.max(x, sx), sy, Math.min(sw, e - sx), 2);
  }
}
function railsWheels(t, cx, y) {
  var c = sprHas('w03.carriage') ? SPR.clips['w03.carriage'] : null, n = Math.max(2, Math.round(t.w / (TS * 9))), i, x, k;
  for (i = 0; i < n; i++) {
    x = Math.round(t.x - cx + 12 + (t.w - 24 - 112) * i / (n - 1));
    if (x > view.w + 8 || x < -120) continue;
    if (c) { bx.save(); bx.beginPath(); bx.rect(x, y - 38, 112, 44); bx.clip(); sprDraw(bx, 'w03.carriage', 0, x - 24 + c.ox, y - 158 + c.oy, false); bx.restore(); }
    else { thR(W3.ink, x + 8, y - 34, 98, 16); thR(W3.iron, x + 10, y - 32, 94, 8); for (k = 0; k < 2; k++) w03Wheel(x + 30 + k * 54, y - 15, 15, Things.now * 30); }
  }
}
