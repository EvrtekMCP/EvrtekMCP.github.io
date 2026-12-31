'use strict';
// ---------------------------------------------------------------------------
// World 5, Harbour. What moves in this world, and all of it because of one
// thing: the tide.
//
//   water     one surface height for its whole box. A clock moves it, or a link
//             (a valve, a switch), or he does by passing a column; or for good.
//   floater   a crate, a rowing boat, a wreck: lies on the bed, rises with the
//             water, dips when he lands on it, may drift from side to side.
//   valve     the wheel that turns the tide. A letter spins it.
//   tidepost  a post that shows where the water is and says when it will turn.
//   breakers  black water and the stumps of a pier in it, where there is no bed: the one water that does kill.
//   pierlegs  posts under a deck, or ropes over a plank. Only a picture.
//   slick     spilled oil. The Leaking Barrel leaves it; a level may place it.
//
// NOBODY DROWNS in the green water. In it jump is a stroke, down is a dive, and doing
// nothing floats him up; at the surface jump is an ordinary jump.
// ---------------------------------------------------------------------------

var W5 = {
  line: '#141826', deep: '#122434', deep2: '#1f3d4d', sea: '#1f5058', sea2: '#2c6e6b', sea3: '#6cb8a8', foam: '#e9efe6',
  rust: '#b5532f', rustHi: '#e09058', rustLo: '#843c20', rustDk: '#4c2418',
  rope: '#d9c08a', ropeLo: '#a08048', ropeDk: '#6c5030', ropeHi: '#f4e8c0',
  wood: '#90694c', woodHi: '#bc9468', woodLo: '#644838', woodDk: '#3c2c2c',
  hull: '#a03038', hullHi: '#d85c4c', hullLo: '#601c28', steel: '#788088', steelHi: '#b4c0c0', steelLo: '#505864', steelDk: '#343844',
  lamp: '#f8b440', lampHi: '#ffe8a0', lampLo: '#c87820'
};

// --- the water: one surface for the room -------------------------------------
// v0 how high it is, 0 low to 1 high; v1 where it is going; t0 what is left of
// the warning; s0 0 still, 1 warning, 2 moving; t1 the clock; t2 for the picture
// n0, n1 what the last checkpoint remembers; s1 the checkpoint it was; v2 px a
// second it moves, for whatever floats on it.

var DRY = 1e9;
var WATER_MAX = 12, Waters = { n: 0, a: [] };

// The surface at this column, or DRY. With y given, only if y is not below the
// water's own floor.
// (A level without water leaves the last one's list behind, so each is asked whether it still is one.)
function waterLive(t) { return t.kind === TH_WATER && t.i < Things.n; }
function waterTop(x, y) {
  for (var i = 0; i < Waters.n; i++) {
    var t = Waters.a[i];
    if (!waterLive(t) || x < t.x || x > t.x + t.w || (y !== undefined && y > t.y + t.h + TS)) continue;
    return waterY(t);
  }
  return DRY;
}
function waterAt(x) {
  for (var i = 0; i < Waters.n; i++) if (waterLive(Waters.a[i]) && x >= Waters.a[i].x && x <= Waters.a[i].x + Waters.a[i].w) return Waters.a[i];
  return null;
}
// The water a valve or a post belongs to: by its link number, wherever it stands; without one, the one round it.
function waterOf(link, x) {
  if (link) for (var i = 0; i < Waters.n; i++) if (waterLive(Waters.a[i]) && Waters.a[i].link === link) return Waters.a[i];
  return waterAt(x);
}
function waterYat(t, k) { return t.homeY + (1 - k) * t.num.drop * TS; }
function waterY(t) { return waterYat(t, t.v0); }

// Is there a sea that has yet to come in for good? 5-1 ends over its own start, twelve tiles up, and from the first crate and one
// another's heads two of them are up there in the first minute: so for two the stop is there when the sea is (pickupLive, js/world.js).
function tideOut() {
  for (var i = 0; i < Waters.n; i++) if (waterLive(Waters.a[i]) && Waters.a[i].num.at > 0 && Waters.a[i].v1 < 1) return true;
  return false;
}

// Nor does a flag of the way home count before that (one that stands further back than one listed before it): as the latest of them all it
// would put both back there with the sea out, and no flag after it would save.
function tideShuts(i) {
  if (!tideOut()) return false;
  for (var j = 0; j < i; j++) if (Checks[j].x > Checks[i].x + TS) return true;
  return false;
}

// Turn the tide: k is 0 low to 1 high, warn the seconds of notice.
function tideTo(t, k, warn) {
  if (Math.abs(t.v1 - k) < 0.001) return;
  t.v1 = k;
  t.t0 = warn === undefined ? t.num.warn : warn;
  t.s0 = t.t0 > 0 ? 1 : 2;
  sfx('w05.tide', P.x + P.w * 0.5, P.y);
}
function tideSet(t, k) { t.v0 = t.v1 = k; t.s0 = 0; t.t0 = 0; t.v2 = 0; }

var TH_WATER = thingKind({
  id: 'water', name: 'Water (a tide)', w: 40, h: 12, stretch: 'xy', link: 0,
  tip: 'The sea in this room. The top of its box is high water; low water is so many tiles further down. It moves by a clock, by a link (a valve), or for good when he passes a column. He swims with jump.',
  props: {
    drop: { def: 6, min: 0, max: 40, step: 0.5, name: 'Low water is this far down (tiles)' },
    start: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts at (0 low, 1 high)' },
    up: { def: 0, min: 0, max: 60, step: 0.5, name: 'Clock: stays high for (s, 0 no clock)' },
    down: { def: 0, min: 0, max: 60, step: 0.5, name: 'Clock: stays low for (s, 0 no clock)' },
    secs: { def: 3, min: 0.5, max: 240, step: 0.5, name: 'Takes this long to come in or go out (s)' },
    warn: { def: 2.5, min: 0, max: 8, step: 0.5, name: 'Shows it is coming for (s)' },
    at: { def: 0, min: 0, max: 2000, step: 1, name: 'Comes in for good when he passes column (0 never)' }
  },
  reset: function (t) {
    var i, first = true;
    for (i = 0; i < t.i; i++) if (Things.a[i].kind === TH_WATER) first = false;
    if (first) { Waters.n = 0; swimEnd(); Swim.cd = Swim.airT = Swim2.cd = Swim2.airT = 0; }      // he may have left the last level under water
    if (Waters.n < WATER_MAX) Waters.a[Waters.n++] = t;
    t.n2 = 0; t.pace = 0;                                // pace: how long the way takes just now, if somebody else has the wheel (0: as the level says)
    tideSet(t, t.num.start);
    t.t1 = 0; t.n0 = t.n1 = t.num.start; t.s1 = -2;
  },
  signal: function (t, on) {
    if (t.s2) return;                                    // somebody else has the wheel (the Harbour Master)
    tideTo(t, on ? 1 : 0, Math.min(1, t.num.warn));      // he turned it himself: a short notice will do
  },
  step: function (t, dt) {
    t.t2 += dt; t.on = t.v1 >= 0.5;
    if (P.checkI !== t.s1) { t.s1 = P.checkI; t.n0 = t.v0; t.n1 = t.v1; }
    if (t.num.at > 0 && t.v1 < 1 && waterPassed(t.num.at * TS) && Stage.phase === ST_PLAY) tideTo(t, 1);
    if (t.num.up > 0 && t.num.down > 0 && !t.s2) {
      t.t1 += dt;
      var high = t.v1 >= 0.5, stay = (high ? t.num.up : t.num.down) + t.num.secs;
      if (t.t1 + t.num.warn >= stay) { tideTo(t, high ? 0 : 1); t.t1 = -t.num.warn; }
    }
    var was = waterY(t);
    if (t.s0 === 1) { t.t0 -= dt; if (t.t0 <= 0) t.s0 = 2; }
    else if (t.s0 === 2) {
      // Slowly off the mark and slowly to rest, and the same speed in between.
      var left = Math.abs(t.v1 - t.v0), full = 1.1 / (t.pace || t.num.secs);
      t.n2 = Math.min(1, (t.n2 || 0) + dt * 2.5);
      var go = full * t.n2 * Math.min(1, left * 9 + 0.15) * dt;
      if (go >= left) { t.v0 = t.v1; t.s0 = 0; t.n2 = 0; } else t.v0 += t.v1 > t.v0 ? go : -go;
    }
    t.v2 = dt > 0 ? (waterY(t) - was) / dt : 0;
    waterCatch(t, dt);
  },
  respawn: function (t) {
    if (t.num.up > 0 && t.num.down > 0) return;          // the clock does not care
    tideSet(t, t.n0); t.v1 = t.n1; if (t.n1 !== t.n0) { t.s0 = 2; t.n2 = 0; }
    swimEnd();
  },
  drawBack: function (t, cx, cy) { waterFar(t, cx, cy); },
  draw: function (t, cx, cy) { waterBack(t, cx, cy); },
  drawFront: function (t, cx, cy) { waterDraw(t, cx, cy); }
});

// WITH TWO CARRIERS (js/duo.js) the sea is one, and each of them is in it or not by himself: fn for both, and the turn goes back to
// whoever had it. Alone, and for the paper copy, it is just fn.
function w5Both(fn, a, b, c, d) {
  if (!Duo.on || Decoy.swap) { fn(a, b, c, d); return; }
  var was = Duo.cur, k;
  for (k = 0; k < 2; k++) if (duoIn(k)) { duoUse(k); fn(a, b, c, d); }
  duoUse(duoAny() ? was : Duo.rest);
}
function waterPassed(x) { return Duo.on ? (duoIn(0) && Duo.a[0].P.x > x) || (duoIn(1) && Duo.a[1].P.x > x) : P.x > x; }      // one of them is enough

function waterHim(t, top, end, dt) {
  var mid = P.x + P.w * 0.5, deep = (P.y + P.h - top) / P.h, S = swimOf();
  if (mid >= t.x && mid <= t.x + t.w && P.y < end && top < end - 2) swimStep(t, top, deep, dt);
  else if (S.t === t) S.on = false;
}
// What is in it this tick: him, his letters, theirs, his packages.
function waterCatch(t, dt) {
  var top = waterY(t), end = t.y + t.h, i, m, k;
  w5Both(waterHim, t, top, end, dt);
  if (Duo.on && Duo.box.on) { waterParcel(t, top, end); waterLeft(t, dt); }
  k = Math.exp(-1.5 * dt);
  for (i = 0; i < Toss.n; i++) {
    m = Toss.a[i];
    if (m.x < t.x || m.x > t.x + t.w || m.y < top || m.y > end) continue;
    if (m.y - m.vy * dt < top) waterSplash(m.x, top, 0.3);
    m.vx *= k; m.vy = m.vy * k + 60 * dt;
    if (((m.life * 60) | 0) % 9 === 0) puff(m.x, m.y, 0, -50, 1, '#cfeee6');
  }
  for (i = 0; i < Shots.n; i++) {
    m = Shots.a[i];
    if (m.o.wet || m.sent || m.x < t.x || m.x > t.x + t.w || m.y < top || m.y > end) continue;
    m.vx *= k; m.vy = m.vy * k;
  }
  for (i = 0; i < Nade.n; i++) {
    m = Nade.a[i];
    if (m.x < t.x || m.x > t.x + t.w || m.y < top || m.y > end) continue;
    m.vx *= k; m.vy *= Math.exp(-4 * dt);
  }
}

// THE BIG PARCEL FLOATS, half of it out, and goes up and down with the tide: whoever swims has it at his head, and it never stands on the
// bed under ten tiles of sea, nor hangs in the air when the sea has gone out from under it.
function waterBed(x, row) { var v = tileAt(Math.floor(x / TS), row); return isBlocking(v) || v === ONEWAY; }
function waterParcel(t, top, end) {
  var b = Duo.box, mid = b.x + b.w * 0.5, bed, y;
  if (b.st < BOX_FALL || b.st > BOX_STAND || mid < t.x || mid > t.x + t.w || b.y > end) return;
  // Dropped where a swimmer has his head against a quay (it is taller than he is): out of the stone, or who jumps out of it is in there.
  if (b.st === BOX_FALL && isBlocking(tileAt(Math.floor(mid / TS), Math.floor(b.y / TS)))) b.y = (Math.floor(b.y / TS) + 1) * TS;
  // Falling, it means the ground it was sent to; standing or afloat, whatever is under it now.
  for (bed = Math.floor(((b.st === BOX_FALL ? b.floor : b.y) + b.h - 4) / TS); bed < World.h && !waterBed(b.x + 4, bed) && !waterBed(mid, bed) && !waterBed(b.x + b.w - 4, bed); bed++);
  y = bed * TS - b.h;
  if (top < end - 2) y = Math.min(y, top - b.h * 0.5 + Math.sin(t.t2 * 1.9) * 2);
  if (b.st !== BOX_FALL) {
    if (b.y > y + 1 && blockedBox(b.x, Math.max(y, b.y - 6), b.w, b.h - 1)) y = b.y;      // something is built over it: it waits there
    b.y = b.y > y ? Math.max(y, b.y - 6) : Math.min(y, b.y + 6);
  }
  if (b.st === BOX_FALL) {
    if (b.y < y && b.y + 3.9 >= y && top < end - 2) waterSplash(mid, top, 1);
    y = Math.max(y, b.y);                                  // let go under a deck, under water: it rises from there, it is not put up through the deck
  }
  b.floor = y; b.air = false;                                // it floats: nobody has to come and put it down somewhere better (duoBox)
}

// The parcel stands up on a bank or a deck, and he is down on the bed or in the water, too low to get back up there alone: after five
// seconds of that, however he jumps at it, it is dropped again, where he is. A step that brings him near enough, and it stays.
function waterLeft(t, dt) {
  var b = Duo.box, mid = P.x + P.w * 0.5, low = P.y + P.h - b.y - b.h, firm = P.medium ? swimOf().deep < 1 : P.grounded;
  if (b.st !== BOX_STAND || !duoIn(1 - b.who) || Duo.cur === b.who || mid < t.x || mid > t.x + t.w || low < TS * (firm ? 6.5 : 1.5)) { t.duoUp = 0; return; }
  if (t.duoUp > 0 || firm) t.duoUp = (t.duoUp || 0) + dt;
  if (t.duoUp < 5) return;
  t.duoUp = 0; fxCloud(b.x + 28, b.y + 70, 1, 3); b.st = BOX_WAIT; b.t = 0.3; b.far = 0;
}

function waterSplash(x, y, hard) {
  if (typeof fxCloud !== 'function') return;
  var n = Math.round(3 + hard * 7);
  fxDust(x, y, 1, n, '#e9efe6'); fxDust(x, y, -1, n, '#b4e0d8');
  if (hard > 0.5) { fxCloud(x, y, 1, 2, '#e9efe6'); fxCloud(x, y, -1, 2, '#e9efe6'); }
}

// --- him, swimming -----------------------------------------------------------
// He is wet from the knees up to `deep` (1 is all of him under). Below 0.45 the
// water is something to splash through and nothing about him changes.

var SWIM = { from: 0.45, cap: 0.64, wade: 0.85, up: 78, down: 250, stroke: 385, push: 470, gap: 0.13, float: 0.26 };
var Swim = { on: false, t: null, top: 0, deep: 0, cd: 0, airT: 0 };
var Swim2 = { on: false, t: null, top: 0, deep: 0, cd: 0, airT: 0 };      // the second carrier's
function swimOf() { return Duo.on && Duo.cur ? Swim2 : Swim; }            // his whose turn it is
function swimEnd() { Swim.on = Swim2.on = false; }

function swimStep(t, top, deep, dt) {
  var S = swimOf(), was = S.on;
  if (S.cd > 0) S.cd -= dt;
  S.t = t; S.top = top; S.deep = deep;
  S.on = deep > (was ? SWIM.from - 0.1 : SWIM.from);
  if (S.on && !was) {
    waterSplash(P.x + P.w * 0.5, top, Math.min(1, Math.abs(P.vy) / 700)); sfx('waterIn', P.x, top);
    if (P.vy > 520) P.vy = 520;                          // the water takes the worst of a fall at once
  } else if (!S.on && was && P.vy < -200) { waterSplash(P.x + P.w * 0.5, top, 0.6); sfx('waterOut', P.x, top); }
  if (!S.on) return;
  P.medium = SwimIn;
  P.airJumps = TUNE.airJumps | 0;                        // out of the water with both jumps in hand
  P.airCap = 0; P.onWall = false; P.wallCoyoteT = 0;
  S.airT += dt;
  if (deep > 1.02 && S.airT > 1.1) { S.airT = 0; for (var i = 0; i < 3; i++) puff(P.x + P.w * 0.5 + P.facing * 8, P.y + 14 - i * 5, P.facing * 10, -110, 1, '#d8f4ee'); }
}

var SwimIn = {
  cap: function (v) { return v * (swimOf().deep < 0.8 && P.grounded ? SWIM.wade : SWIM.cap); },
  jump: function (now, iy) {
    var S = swimOf();
    P.onWall = false; P.wallCoyoteT = 0;
    if (!btnBuffered(Input.jump, now, TUNE.jumpBuffer)) return;
    var out = P.y < S.top + 8;                        // his head is out: this one is a jump
    if (out) { P.coyoteT = 0.05; P.dropThrough = false; return; }
    P.coyoteT = 0;
    if (P.grounded && P.dropThrough && playerOnPlank()) return;
    if (S.cd > 0) return;                                // kept for a blink, not lost
    S.cd = SWIM.gap;
    btnConsume(Input.jump);
    P.vy = iy > 0 && !P.grounded ? SWIM.stroke : -(P.grounded ? SWIM.push : SWIM.stroke);
    P.cut = true; P.grounded = false; P.ride = null; P.grip = 1;
    for (var i = -1; i <= 1; i += 2) puff(P.x + P.w * 0.5 + i * 12, P.y + P.h - 8, i * 40, 60, 2, '#cfeee6');
    sfx('w05.stroke', P.x, P.y);
  },
  fall: function (dt, iy) {
    var want, rate, S = swimOf();
    // On the bottom he stands, and runs, until he pushes off. But a sea that is coming in lifts him off his feet and takes him
    // up with it, unless he holds down: nobody is left behind at the bottom of a lock. (Not in the Harbour Master's room.)
    var lift = iy <= 0 && S.deep > 1.3 && S.t.v2 < -20 && !S.t.s2;
    if (P.grounded && P.vy >= 0) { if (!lift) { P.vy = 60; return; } P.grounded = false; P.vy = -70; }
    if (iy > 0) want = SWIM.down;
    else {
      // Up, slower and slower, to where his head and shoulders are out; and there he bobs.
      var rest = S.top - P.h * SWIM.float + Math.sin(S.t.t2 * 2.6) * 3;
      want = Math.max(-SWIM.up, Math.min(SWIM.up, (rest - P.y) * 5)) + S.t.v2;
    }
    rate = P.vy > 0 && want < P.vy ? 6.5 : 2.9;
    P.vy += (want - P.vy) * Math.min(1, rate * dt);
  },
  clip: function (clip) {
    if (P.grounded || P.knockT > 0 || P.fxTossAnim > 0) return clip;
    if (P.vy < -170) return 'carrier.jump';
    return Math.abs(P.vx) > 50 && swimOf().deep > 0.8 ? 'carrier.crawl' : 'carrier.fall';
  }
};

// --- the picture of it --------------------------------------------------------
// Drawn over him and over everything alive, and never over the ground: runs of
// open tiles, darker the deeper they are. The top edge is a line that rolls.

// Two coats: a strong one behind everything alive, and a thin one in front, so that he never gets lost at the bottom.
var WATER_BACK = ['rgba(72,150,146,0.30)', 'rgba(50,120,122,0.36)', 'rgba(40,102,108,0.42)', 'rgba(32,84,96,0.48)', 'rgba(26,68,84,0.52)', 'rgba(20,54,72,0.56)'];
var WATER_TINT = ['rgba(72,150,146,0.20)', 'rgba(60,136,136,0.22)', 'rgba(52,124,128,0.24)', 'rgba(46,112,120,0.26)', 'rgba(40,100,112,0.28)', 'rgba(36,92,106,0.30)'];

// At night the sea is no lamp: the coats take three quarters of the light of the level, as the painted sheets beside them take all of it.
var WaterCoats = Object.create(null);
function waterCoat(cols, name) {
  var L = looksNow().light, l = L && /^#[0-9a-f]{6}$/i.test(L.scene || '') ? L.scene : '', key = name + l, i;
  if (!l) return cols;
  if (!WaterCoats[key]) WaterCoats[key] = cols.map(function (c) {
    c = /(\d+),(\d+),(\d+),([\d.]+)/.exec(c); var o = [];
    for (i = 0; i < 3; i++) o.push(Math.round(c[i + 1] * (0.25 + 0.75 * parseInt(l.substr(1 + i * 2, 2), 16) / 255)));
    return 'rgba(' + o.join(',') + ',' + c[4] + ')';
  });
  return WaterCoats[key];
}

// The bands count from the surface, not from the grid, so that they rise and sink with it; a seam of dither lies between two of them.
function waterTint(t, cx, cy, top, end, x0, x1, cols, by) {      // by: 0 a coat for every row, else (1) one for two rows
  var t0 = Math.round(top), H = TS << (by === undefined ? 1 : by), r, tx, from, k;
  for (r = Math.max(Math.floor(t0 / TS), Math.floor(cy / TS)); r * TS < end; r++) {
    var ya = Math.max(r * TS, t0), yb = Math.min((r + 1) * TS, end);
    if (yb <= ya) continue;
    from = -1;
    for (tx = x0; tx <= x1 + 1; tx++) {
      var open = tx <= x1 && !isBlocking(tileAt(tx, r));
      if (open && from < 0) from = tx;
      if (open || from < 0) continue;
      for (k = Math.floor((ya - t0) / H); t0 + k * H < yb; k++) {
        var c = Math.min(cols.length - 1, k), y0 = Math.max(ya, t0 + k * H), y1 = Math.min(yb, t0 + (k + 1) * H), seam = c < cols.length - 1 ? t0 + (k + 1) * H - 8 : 1e9, w = (tx - from) * TS;
        bx.fillStyle = cols[c]; if (Math.min(y1, seam) > y0) bx.fillRect(from * TS - cx, y0 - cy, w, Math.min(y1, seam) - y0);
        if (y1 > seam) { y0 = Math.max(y0, seam); bx.save(); bx.translate(from * TS - cx, seam - cy); bx.fillStyle = waterSeam(cols, c); bx.fillRect(0, y0 - seam, w, y1 - y0); bx.restore(); }
      }
      from = -1;
    }
  }
}
var WaterSeams = Object.create(null), SEAM_DOT = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function waterSeam(cols, c) {
  var key = cols[c] + cols[c + 1], v = document.createElement('canvas'), g, i;
  if (WaterSeams[key]) return WaterSeams[key];
  v.width = 4; v.height = 8; g = v.getContext('2d');
  for (i = 0; i < 32; i++) { g.fillStyle = cols[c + (((i >> 2) + 0.5) * 2 > SEAM_DOT[i & 15] + 0.5 ? 1 : 0)]; g.fillRect(i & 3, i >> 2, 1, 1); }
  return (WaterSeams[key] = bx.createPattern(v, 'repeat-x'));
}
// And one behind the scenery, for what lies far away: a town is not to be seen through nine tiles of sea, the weed at his feet is.
var WATER_FAR = ['rgba(64,138,136,0.30)', 'rgba(56,126,128,0.70)', 'rgba(48,114,118,0.84)', 'rgba(42,104,110,0.88)', 'rgba(36,92,102,0.90)', 'rgba(32,84,96,0.91)', 'rgba(28,76,90,0.93)', 'rgba(26,68,84,0.95)', 'rgba(23,61,78,0.97)', 'rgba(20,54,72,0.97)'];
function waterFar(t, cx, cy) {
  if (t.x > cx + view.w || t.x + t.w < cx) return;
  var x0 = Math.max(0, Math.floor(Math.max(t.x, cx) / TS)), x1 = Math.min(World.w - 1, Math.ceil(Math.min(t.x + t.w, cx + view.w) / TS) - 1);
  if (x1 >= x0) waterTint(t, cx, cy, waterY(t), Math.min(t.y + t.h, World.py, cy + view.h), x0, x1, waterCoat(WATER_FAR, 'far'), 0);
}
function waterBack(t, cx, cy) {
  var x0 = Math.max(0, Math.floor(Math.max(t.x, cx) / TS)), x1 = Math.min(World.w - 1, Math.ceil(Math.min(t.x + t.w, cx + view.w) / TS) - 1);
  if (x1 >= x0) waterTint(t, cx, cy, waterY(t), Math.min(t.y + t.h, World.py, cy + view.h), x0, x1, waterCoat(WATER_BACK, 'back'));
}
function waterDraw(t, cx, cy) {
  var top = waterY(t), x0 = Math.max(0, Math.floor(Math.max(t.x, cx) / TS)), x1 = Math.min(World.w - 1, Math.ceil(Math.min(t.x + t.w, cx + view.w) / TS) - 1);
  var end = Math.min(t.y + t.h, World.py, cy + view.h), r0 = Math.floor(top / TS), r, tx, from;
  if (x1 < x0) return;
  if (t.s0 === 1 || t.s0 === 2) waterOmen(t, cx, cy, x0, x1);
  if (top > cy + view.h + 8 || top >= t.y + t.h - 1) return;      // right out: no line over a hole in the bed either
  waterTint(t, cx, cy, top, end, x0, x1, waterCoat(WATER_TINT, 'tint'));
  // light coming down through it, and grains that drift
  var time = t.t2, i, x, y;
  bx.fillStyle = 'rgba(200,240,228,0.13)';
  for (i = Math.floor(cx / 72); i <= (cx + view.w) / 72; i++) {
    x = i * 72 + Math.round(Math.sin(time * 0.7 + i * 2.1) * 9);
    if (SPR.clips['w05.fbeam']) {                          // painted: as long as nothing stands in its way
      for (y = 0; y < 5; y++) { j = Math.floor((x - y * 5) / TS); if (j < x0 || j + 1 > x1 || top + y * 16 + 20 > end || isBlocking(tileAt(j, Math.floor((top + y * 16 + 19) / TS))) || isBlocking(tileAt(j + 1, Math.floor((top + y * 16 + 19) / TS)))) break; }
      if (y) { bx.globalAlpha = 0.11 + 0.05 * Math.sin(time * 0.9 + i * 1.7); sprStretchY(bx, 'w05.fbeam', i & 1, x - 24 - cx, top + 4 - cy, y * 16, 1, 0); bx.globalAlpha = 1; }
      continue;
    }
    for (var j = 0; j < 4; j++) {
      y = Math.round(top) + 6 + j * 14;
      tx = Math.floor((x - j * 6) / TS);
      if (tx < x0 || tx > x1 || y + 14 > end || isBlocking(tileAt(tx, Math.floor(y / TS)))) break;
      bx.fillRect(x - j * 6 - cx, y - cy, 16 - j * 3, 14);
    }
  }
  if (top < cy - 12 || r0 < 0) return;
  // Neighbours at the same height go down as one piece: from is where the piece began.
  var h0 = 0, c0 = false; from = -1;
  for (tx = x0; tx <= x1 + 1; tx++) {
    var shut = tx > x1 || isBlocking(tileAt(tx, r0));
    for (i = 0; i < 8; i++) {
      x = tx * TS + i * 4;
      var h = shut ? 0 : Math.round(Math.sin(x * 0.045 + time * 2.2) * 2 + Math.sin(x * 0.019 - time * 1.4) * 2);
      var crest = !shut && Math.sin(x * 0.045 + time * 2.2 + 0.7) > 0.25;
      if (from >= 0 && (shut || h !== h0 || crest !== c0)) {
        y = Math.round(top) - 2 + h0 - cy;
        bx.fillStyle = '#143a48'; bx.fillRect(from - cx, y - 2, x - from, 2);
        bx.fillStyle = c0 ? '#f4fff8' : '#a8dcd0'; bx.fillRect(from - cx, y, x - from, c0 ? 3 : 2);
        bx.fillStyle = 'rgba(108,184,168,0.75)'; bx.fillRect(from - cx, y + (c0 ? 3 : 2), x - from, 4);
        from = -1;
      }
      if (shut) break;
      if (from < 0) { from = x; h0 = h; c0 = crest; }
    }
  }
}

// THE COMING TIDE, shown before it moves: a dashed line of foam where the water
// will be, running the way it will go, and bubbles breaking on the surface.
function waterOmen(t, cx, cy, x0, x1) {
  var to = Math.round(waterYat(t, t.v1)), now = Math.round(waterY(t)), i, x, tx, up = to < now;
  var on = t.s0 === 2 ? 0.55 : 0.55 + 0.45 * Math.sin(t.t2 * 11);
  if (Math.abs(to - now) < 10) return;
  if (to > cy - 8 && to < cy + view.h + 8) {
    for (i = x0 * 2 - 1; i <= x1 * 2 + 1; i++) {
      x = i * 16 + (((t.t2 * 34) | 0) % 16); tx = Math.floor(x / TS);
      if (i & 1 || tx < x0 || tx > x1 || isBlocking(tileAt(tx, Math.floor(to / TS)))) continue;
      bx.globalAlpha = Math.max(0.25, on);
      bx.fillStyle = '#143a48'; bx.fillRect(x - cx, to - 2 - cy, 14, 6);
      bx.fillStyle = '#f4fff8'; bx.fillRect(x + 1 - cx, to - 1 - cy, 12, 3);
      if ((i & 7) === 0) for (var k = 0; k < 3; k++) {      // little arrows of foam: this way
        var ay = to + (up ? 12 + k * 3 : -6 - k * 3) + (up ? -1 : 1) * (((t.t2 * 14) | 0) % 6);
        bx.fillRect(x + 6 - k * 3 - cx, ay - cy, 4, 3); bx.fillRect(x + 6 + k * 3 - cx, ay - cy, 4, 3);
      }
    }
    bx.globalAlpha = 1;
  }
  if (now > cy && now < cy + view.h) for (i = Math.floor(cx / 26); i <= (cx + view.w) / 26; i++) {
    x = i * 26 + (i * 37 % 19); tx = Math.floor(x / TS);
    if (tx < x0 || tx > x1 || isBlocking(tileAt(tx, Math.floor((now + 4) / TS)))) continue;
    var ph = (t.t2 * 1.7 + (i * 0.37 % 1)) % 1, d = Math.round((1 - ph) * 26), r = ph > 0.86 ? 8 : 3 + (i * 7 % 3);
    bx.fillStyle = ph > 0.86 ? '#f4fff8' : '#bfeae0';
    var bu = x - (r >> 1) - cx, bv = now + d - cy;
    if (ph > 0.86) { bx.fillRect(bu, bv, r, 2); continue; }
    bx.fillRect(bu + 1, bv, r - 2, r); bx.fillRect(bu, bv + 1, r, r - 2);                      // round, clear in the middle, a glint on it
    if (r > 3) { bx.fillStyle = '#5ea49c'; bx.fillRect(bu + 1, bv + 2, r - 2, r - 3); bx.fillStyle = '#ffffff'; bx.fillRect(bu + 1, bv + 1, 2, 1); }
  }
}

// --- floater: a crate, a rowing boat, a wreck ----------------------------------
// v0 how far it has dipped, v1 how fast; t0 the drift's own clock, which only
// runs while it floats; n0 where it lies when there is no water; s0 1 afloat;
// n1 how high it may go before something solid is on its head.

// Painted in design/art/w05-machines.js. top: the row of the cell he stands on; side: what the cell has left of the box; ends: how much
// of the sheet is its left and its right end, when the level wants another width than the painted one.
var FLOAT_ART = [
  { clip: 'w05.fcrate', top: 6, side: 4, ends: 26 },
  { clip: 'w05.fboat', top: 20, side: 4, ends: 62 },
  { clip: 'w05.fwreck12', top: 6, side: 4, ends: 180 }        // 384 wide, and w05.fwreck14 for 448; her mast is w05.fmast
];
var FLOATS = [
  { tall: 44, free: 24 },       // tall: from its top to the bed when it lies there. free: what stays out of the water
  { tall: 40, free: 22 },
  { tall: 66, free: 26 }
];

var TH_FLOATER = thingKind({
  id: 'floater', name: 'Floater (crate, boat, wreck)', w: 2, h: 2, stretch: 'x',
  tip: 'Lies on the ground until water reaches it, then rises and falls with it. Stand on it. It dips when he lands. It settles on the ground below where you put it.',
  props: {
    look: { def: 0, min: 0, max: 2, step: 1, name: 'What it is (0 crate, 1 rowing boat, 2 wreck)' },
    drift: { def: 0, min: -30, max: 30, step: 1, name: 'Afloat it drifts this far and back (tiles)' },
    speed: { def: 70, min: 10, max: 300, step: 5, name: 'Drifts at (px/s)' }
  },
  reset: function (t) {
    var f = FLOATS[t.num.look], tx, ty, bed = -1, top = 0, n = Math.round(t.w / TS);
    for (ty = Math.max(0, t.ty); ty < World.h && bed < 0; ty++)
      for (tx = t.tx; tx < t.tx + n; tx++) if (isBlocking(tileAt(tx, ty))) { bed = ty; break; }
    t.n0 = bed < 0 ? World.py + TS * 4 : bed * TS - f.tall;
    var a = Math.min(0, t.num.drift), b = Math.max(0, t.num.drift);
    for (ty = Math.max(0, Math.min(t.ty, (bed < 0 ? World.h : bed) - 1)); ty >= 0 && !top; ty--)
      for (tx = t.tx + a; tx < t.tx + n + b; tx++) if (isBlocking(tileAt(tx, ty)) && !(t.num.look === 2 && tileAt(tx, ty) === BREAK)) { top = (ty + 1) * TS; break; }
    t.n1 = top;
    t.t1 = t.tx * 0.7;
    floaterPut(t, 0);
    t.homeY = t.y;
  },
  step: function (t, dt) {
    var want = t.rider ? 9 : 0;
    if (t.s0) { t.v1 += ((want - t.v0) * 120 - t.v1 * 9) * dt; t.v0 += t.v1 * dt; } else { t.v0 = approach(t.v0, 0, 60 * dt); t.v1 = 0; }
    t.t1 += dt;
    if (t.s0 && t.num.drift) t.t0 += dt;
    floaterPut(t, dt);
    if (t.num.look === 2 && t.s0) floaterSmash(t);
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  land: function (t, e, speed) {
    if (!t.s0) { thingSfx(t, 'w05.wood'); return; }
    t.v1 += Math.min(150, Math.abs(speed) * 0.22) * (e === P ? 1 : 0.5);
    thingSfx(t, 'w05.wood');
    if (speed > 200) { waterSplash(t.x + 4, waterTop(t.x + 4), 0.2); waterSplash(t.x + t.w - 4, waterTop(t.x + t.w - 4), 0.2); }
  },
  draw: function (t, cx, cy) { floaterDraw(t, Math.round(t.x - cx), Math.round(t.y - cy)); }
});

// THE WRECK GOES THROUGH WHAT IS BUILT OVER IT. Its broken mast reaches three tiles over the deck, and any breakable in its
// width that comes that near flies to pieces, with whatever was in it. Never under his feet, never sealed ground.
var WRECK_MAST = 98;
function floaterSmash(t) {
  var y0 = Math.floor((t.y - WRECK_MAST) / TS), y1 = Math.floor((t.y - 4) / TS), x0 = Math.floor((t.x + 4) / TS), x1 = Math.floor((t.x + t.w - 4) / TS), n = 0;
  for (var y = y0; y <= y1; y++) {
    var c = n;
    for (var x = x0; x <= x1; x++) if (tileAt(x, y) === BREAK && blockHit(x, y, 99)) n++;
    // What is left of that row beside him hangs from nothing: it goes too, and nobody is caught under it when the boat has gone.
    if (n > c) for (var d = 1; d <= 2; d++) { if (tileAt(x0 - d, y) === BREAK) blockHit(x0 - d, y, 99); if (tileAt(x1 + d, y) === BREAK) blockHit(x1 + d, y, 99); }
  }
  if (n > 2) { feelShake(0.6); thingSfx(t, 'w05.slam'); t.v1 += 90; }
}

function floaterPut(t, dt) {
  var f = FLOATS[t.num.look], top = waterTop(t.x + t.w * 0.5, t.y), was = t.s0;
  if (t.num.drift) {
    var len = Math.abs(t.num.drift) * TS, turn = len / t.num.speed * 1.35, k = (1 - Math.cos(t.t0 / turn * Math.PI)) * 0.5;
    t.x = t.homeX + (t.num.drift > 0 ? 1 : -1) * len * k;
  }
  var y = top === DRY ? DRY : top - f.free + t.v0 + Math.sin(t.t1 * 1.9) * 2;
  t.s0 = y < t.n0 ? 1 : 0;
  t.y = Math.max(t.n1, Math.min(t.n0, y));
  if (t.s0 && !was && dt) { waterSplash(t.x + t.w * 0.5, top, 0.5); thingSfx(t, 'w05.wood'); }
}

function thA(a, c, x, y, w, h) { bx.globalAlpha = a; thR(c, x, y, w, h); bx.globalAlpha = 1; }
function floaterDraw(t, x, y) {
  var w = t.w, i, k;
  var A = FLOAT_ART[t.num.look], C = A && SPR.clips[A.clip];
  if (!t.s0) {                                             // it lies: the shadow under it
    k = t.num.look === 0 ? 2 : Math.round(w * 0.14); i = y + FLOATS[t.num.look].tall;
    thA(0.4, '#1a1420', x + k, i, w - k * 2 + 6, 3); thA(0.22, '#1a1420', x + k + 8, i + 3, w - k * 2, 3);
  }
  if (t.num.look === 2) {
    sprDraw(bx, 'w05.fmast', Math.floor(t.t1 * 5), x + (w * 0.8 | 0), y, false);
    if (C && sprStretch(bx, w === 448 ? 'w05.fwreck14' : A.clip, 0, x - A.side, y - A.top, w + A.side * 2, A.ends, A.ends)) {
      k = x + Math.round(w * 0.62);
      if (t.t1 % 4 > 0.3) for (i = 9; i < 20; i += 10) { thR(W5.lampHi, k + i, y + 32, 5, 4); thR(W5.lamp, k + i, y + 35, 5, 1); thR(W5.line, k + i + (t.t1 % 9 > 5 ? 3 : 1), y + 33, 1, 2); }     // who lives there
      return;
    }
  }
  else if (C && sprStretch(bx, A.clip, (t.tx * 4 + (t.tx / 12 | 0)) % C.frames, x - A.side, y - A.top, w + A.side * 2, A.ends, A.ends)) return;
  var lean = t.s0 ? Math.round(Math.sin(t.t1 * 1.3 + t.tx) * 1.4) : 0;
  if (t.num.look === 0) {                                  // a fish crate: slats, iron corners, wet below
    var h = 44;
    thR(W5.line, x, y, w, h);
    thR(W5.woodHi, x + 2, y + 2, w - 4, 8); thR('#dcb888', x + 2, y + 2, w - 4, 2);
    for (i = 0; i < 3; i++) { thR(i === 2 ? W5.woodLo : W5.wood, x + 2, y + 12 + i * 10, w - 4, 8); thR(i === 2 ? W5.wood : W5.woodHi, x + 2, y + 12 + i * 10, w - 4, 2); }
    for (i = 0; i < 2; i++) {
      k = i ? x + w - 12 : x;
      thR(W5.line, k, y, 12, h); thR(W5.woodHi, k + 2, y + 2, 8, h - 4); thR(W5.woodLo, k + 8, y + 2, 2, h - 4);
      thR(W5.steelLo, k + 2, y + 4, 8, 5); thR(W5.steelHi, k + 4, y + 5, 2, 2); thR(W5.steelLo, k + 2, y + h - 9, 8, 5);
    }
    thR(W5.line, x + (w >> 1) - 9, y + 16, 18, 8); thR(W5.woodDk, x + (w >> 1) - 7, y + 18, 14, 4);     // the hand hole
    if (t.tx & 1) { thR(W5.sea2, x + 14, y + h - 14, 4, 12); thR(W5.sea3, x + 14, y + h - 14, 2, 8); thR(W5.sea2, x + w - 20, y + h - 10, 4, 8); }
  } else {
    // A hull from the side: a straight gunwale he stands on, and planks that draw in toward the keel.
    var deep = t.num.look === 2 ? 72 : 44, big = t.num.look === 2, col = big ? [W5.woodDk, W5.woodLo, W5.wood] : [W5.hullLo, W5.hull, W5.hullHi];
    for (i = 0; i < deep; i += 2) {
      k = i / deep; var inl = Math.round((k * k * (big ? 0.24 : 0.20) * w + k * 6) / 2) * 2;
      thR(W5.line, x + inl, y + i, w - inl * 2, 2);
      if (i < 2 || i > deep - 4) continue;
      thR(i < 10 ? (i < 6 ? '#dcb888' : W5.wood) : (i % 14 < 2 ? W5.line : k > 0.66 ? col[0] : i % 14 < 5 ? col[2] : col[1]), x + inl + 2, y + i, w - inl * 2 - 4, 2);
    }
    thR(W5.line, x - 2, y, w + 4, 2); thR(W5.line, x - 2, y + 8, w + 4, 2); thR(W5.woodHi, x, y + 2, w, 6); thR('#f0d8a8', x, y + 2, w, 2);
    if (big) {                                             // what is left of the mast, and a rag of sail
      var mx = x + (w * 0.8 | 0), mh = WRECK_MAST - 6;
      thR(W5.line, mx - 7, y - mh, 14, mh); thR(W5.wood, mx - 5, y - mh + 2, 10, mh - 2); thR(W5.woodHi, mx - 5, y - mh + 2, 4, mh - 2);
      thR(W5.line, mx - 9, y - mh - 6, 8, 10); thR('#dcb888', mx - 7, y - mh - 4, 4, 8); thR(W5.line, mx - 1, y - mh - 2, 6, 6);
      thR(W5.line, mx - 34, y - mh + 16, 56, 8); thR(W5.woodHi, mx - 32, y - mh + 18, 52, 3);
      for (i = 0; i < 5; i++) { k = 26 - i * 3 + ((i * 7 + lean) % 5); thR(W5.ropeDk, mx - 32 + i * 5, y - mh + 24, 5, k + 2); thR(i & 1 ? W5.rope : W5.ropeHi, mx - 32 + i * 5, y - mh + 24, 5, k); }
      for (i = 22; i < mh; i += 24) { thR(W5.ropeDk, mx - 7, y - i, 14, 4); thR(W5.rope, mx - 7, y - i, 14, 2); }
      // weed, a sprung plank and a hole with something looking out
      for (i = 10; i < w - 12; i += 22) { k = 14 + (i * 13 % 26) + lean; thR(W5.sea, x + i, y + 6, 6, k); thR(W5.sea2, x + i, y + 6, 4, k - 4); thR(W5.sea3, x + i, y + 6, 2, k - 12); }
      thR(W5.line, x + (w * 0.62 | 0), y + 26, 34, 18); thR(W5.deep, x + (w * 0.62 | 0) + 2, y + 28, 30, 14);
      if ((t.t1 % 4) > 0.3) { thR(W5.lampHi, x + (w * 0.62 | 0) + 10, y + 33, 4, 4); thR(W5.lampHi, x + (w * 0.62 | 0) + 19, y + 33, 4, 4); }
    } else {                                               // a thwart's ends, a rope and the boot in the leak
      thR(W5.ropeDk, x + 6, y + 10, 4, 14); thR(W5.rope, x + 6, y + 10, 2, 12); thR(W5.rope, x + 4, y + 22, 8, 4);
      if (t.tx & 1) { thR(W5.line, x + (w >> 1), y + 18, 14, 12); thR(W5.steelDk, x + (w >> 1) + 2, y + 20, 10, 8); thR(W5.steelLo, x + (w >> 1) + 2, y + 20, 4, 6); }
    }
  }
}

// --- valve: turns the tide -------------------------------------------------------
// t1 one spin at a time; v0 how far round it is; s2 1 while somebody has locked
// it (the Harbour Master, js/worlds/w05-boss.js).

var TH_VALVE = thingKind({
  id: 'valve', name: 'Tide valve', w: 2, h: 2, link: 1,
  tip: 'The red wheel. A letter or a blast spins it: everything with its link number goes on, and off again with the next one. Give the water the same number.',
  props: {
    secs: { def: 0, min: 0, max: 60, step: 0.5, name: 'Turns itself back after (s, 0 never)' },
    flip: { def: 1, min: 0, max: 1, step: 1, name: 'A second hit turns it back (0 or 1)' },
    post: { def: 0, min: 0, max: 20, step: 1, name: 'Its pipe goes down (tiles)' }
  },
  signal: function (t, on) { if (!t.s2) { t.on = on; t.t0 = on ? t.num.secs : 0; } },
  reset: function (t) { t.n2 = 0; },
  respawn: function (t) { t.t1 = 0; t.n2 = 0; },            // the water went back to where the flag saw it: so does the wheel
  step: function (t, dt) {
    if (!t.n2) {                                            // on is high water, also where the room starts full
      t.n2 = 1; var w = waterOf(t.link, t.x + t.w * 0.5);
      if (w && w.link === t.link && t.link) { t.on = w.v1 >= 0.5; t.t0 = 0; }
    }
    if (t.t1 > 0) { t.t1 -= dt; t.v0 += t.v1 * dt * Math.max(0.15, t.t1 / 0.8); }
    if (t.n1 > 0) t.n1 -= dt;
    t.t2 += dt; t.s1 = t.n0; t.n0 = P.fxTossAnim;
    if (Duo.on) valveHands(t);
    valveAsk(t, dt);
    if (t.on && t.t0 > 0) {
      var was = t.t0; t.t0 -= dt;
      if (t.t0 <= 0) valveTurn(t, false);
      else if (t.t0 < 2 && Math.floor(was * 3) !== Math.floor(t.t0 * 3)) thingSfx(t, 'tallyTick');
    }
  },
  zone: function (t) { if (Duo.on ? t.hand[Duo.cur] > t.handWas[Duo.cur] : t.n0 > t.s1) valveHit(t); },     // thrown from right against it
  mail: function (t) { valveHit(t); return true; },
  mailFoot: function (t) { return Math.min(4, t.num.post | 0) * TS; },      // a letter against its pipe shakes the wheel round too: from the floor he throws lower than the wheel hangs
  blast: function (t) { valveHit(t); },
  draw: function (t, cx, cy) { valveDraw(t, Math.round(t.x - cx), Math.round(t.y - cy)); }
});

// Two of them: each has a throw of his own to be asked about. Never less than nothing, which is what a throw long past has left: he who
// jumps out of the parcel at the wheel has it at nothing again, and that was more, and turned it.
function valveHands(t) {
  if (!t.hand) { t.hand = [0, 0]; t.handWas = [0, 0]; }
  for (var k = 0; k < 2; k++) { t.handWas[k] = t.hand[k]; t.hand[k] = Math.max(0, Duo.a[k].P.fxTossAnim || 0); }
}
// He stands before it and does not know what it wants: after a second it shows him a letter over its lamp. n3 is how long he
// has stood; only the picture reads it.
function valveAsk(t, dt) {
  var near = Math.abs(P.x + P.w * 0.5 - t.x - 32) < 9 * TS && Math.abs(P.y + P.h * 0.5 - t.y - 32) < 5 * TS;
  if (!near || t.t1 > 0 || t.s2 || (t.on && !t.num.flip)) t.n3 = 0;
  else t.n3 = Math.min(3, (t.n3 || 0) + (Math.abs(P.vx) < 90 || t.n3 > 1 ? dt : 0));
}

function valveHit(t) {
  if (t.t1 > 0.15) return;
  if (t.s2) {                                              // locked: it rattles, and that is all
    if (t.n1 <= 0) { t.n1 = 0.3; thingSfx(t, 'lidBlock'); fxSpark(t.x + t.w * 0.5, t.y + 32, 0, 4); }
    return;
  }
  valveTurn(t, !(t.num.flip && t.on));
}
function valveTurn(t, on) {
  t.t1 = 0.8; t.v1 = on ? 14 : -14;
  thingSignal(t.link, on);
  t.on = on; t.t0 = on ? t.num.secs : 0;
  thingSfx(t, 'w05.valve');
  fxDust(t.x + 32, t.y + 32, 1, 5, '#cfeee6'); fxDust(t.x + 32, t.y + 32, -1, 5, '#cfeee6'); feelShake(0.15);
}

function valveDraw(t, x, y) {
  var mx = x + (t.w >> 1), my = y + 32, i, a, c = SPR.clips['w05.valve'], end = t.num.post ? t.num.post * TS : 0;
  var shake = t.n1 > 0 ? ((t.t2 * 40) & 1) * 2 - 1 : 0;
  // its pipe, with a glass that says where the tide is
  if (end && !(SPR.clips['w05.fvpipe'] && sprStretchY(bx, 'w05.fvpipe', 0, mx - 18, my + 20, end + 12, 8, 24))) {
    thR(W5.line, mx - 10, my + 20, 20, end + 12); thR(W5.steelLo, mx - 8, my + 20, 16, end + 12); thR(W5.steel, mx - 8, my + 20, 6, end + 12); thR(W5.steelHi, mx - 6, my + 20, 2, end + 12);
    for (i = 44; i < end; i += 64) { thR(W5.line, mx - 13, my + i, 26, 10); thR(W5.steel, mx - 11, my + i + 2, 22, 6); thR(W5.steelHi, mx - 11, my + i + 2, 22, 2); }
  }
  if (c && sprDraw(bx, 'w05.valve', Math.floor(((t.v0 / (Math.PI / 2)) % 1 + 1) % 1 * c.frames), mx + shake, my + (c.h >> 1), false)) { /* painted */ }
  else {
    thR(W5.line, mx - 14, my - 12, 28, 40); thR(W5.steelLo, mx - 12, my - 10, 24, 36); thR(W5.steel, mx - 12, my - 10, 8, 36); thR(W5.steelHi, mx - 10, my - 10, 2, 36);
    bx.lineWidth = 12; bx.strokeStyle = W5.line; bx.beginPath(); bx.arc(mx + shake, my, 25, 0, 6.284); bx.stroke();
    for (i = 0; i < 4; i++) {
      a = t.v0 + i * Math.PI / 2; var ex = mx + shake + Math.cos(a) * 24, ey = my + Math.sin(a) * 24;
      bx.lineWidth = 9; bx.strokeStyle = W5.line; bx.beginPath(); bx.moveTo(mx + shake, my); bx.lineTo(ex, ey); bx.stroke();
      bx.lineWidth = 5; bx.strokeStyle = W5.hull; bx.beginPath(); bx.moveTo(mx + shake, my); bx.lineTo(ex, ey); bx.stroke();
    }
    bx.lineWidth = 8; bx.strokeStyle = W5.hull; bx.beginPath(); bx.arc(mx + shake, my, 25, 0, 6.284); bx.stroke();
    bx.lineWidth = 3; bx.strokeStyle = W5.hullHi; bx.beginPath(); bx.arc(mx + shake, my - 1, 26, Math.PI * 1.05, Math.PI * 1.95); bx.stroke();
    thR(W5.line, mx - 8 + shake, my - 8, 16, 16); thR(W5.lamp, mx - 6 + shake, my - 6, 12, 12); thR(W5.lampHi, mx - 6 + shake, my - 6, 12, 4);
  }
  if (t.n3 > 1) {                                          // a letter, drawn like one of his, bobbing towards the wheel
    var k = Math.min(1, (t.n3 - 1) * 4), ly = y - 42 + Math.round(Math.sin(t.t2 * 6) * 4), lw = Math.round(26 * k);
    thR(W5.line, mx - (lw >> 1) - 2, ly - 2, lw + 4, 22); thR('#fff6e0', mx - (lw >> 1), ly, lw, 18);
    if (k === 1) {
      bx.lineWidth = 2; bx.strokeStyle = '#b08860'; bx.beginPath(); bx.moveTo(mx - 12, ly + 1); bx.lineTo(mx, ly + 10); bx.lineTo(mx + 12, ly + 1); bx.stroke();
      thR(W5.hull, mx - 2, ly + 8, 5, 5);
    }
  }
  // the lamp over it: green when it will turn, red and shut while it is locked
  var live = !t.s2, blink = t.s0 && ((t.t2 * 6) & 1);
  if (!sprDraw(bx, 'w05.fvlamp', live ? (blink ? 1 : 0) : 2, mx, y - 1, false)) { thR(W5.line, mx - 7, y - 14, 14, 12); thR(live ? (blink ? '#f4fff8' : '#8ff0a0') : W5.hullLo, mx - 5, y - 12, 10, 8); thR('#ffffff', mx - 5, y - 12, live ? 4 : 0, 2); }
  if (t.s2) for (i = 0; i < 5; i++) { thR(W5.line, mx - 26 + i * 11, my - 5 + (i & 1) * 4, 10, 10); thR(W5.steel, mx - 24 + i * 11, my - 3 + (i & 1) * 4, 6, 6); }   // chained
  if (live && t.s0) { bx.lineWidth = 3; bx.strokeStyle = blink ? '#f4fff8' : '#8ff0a0'; bx.beginPath(); bx.arc(mx, my, 38 + ((t.t2 * 10) % 6), 0, 6.284); bx.stroke(); }   // come and get it
  if (t.on && t.num.secs > 0 && t.t0 > 0) { thR(W5.line, mx - 24, my + 38, 48, 6); thR('#8ff0a0', mx - 22, my + 40, Math.ceil(44 * t.t0 / t.num.secs), 2); }
}

// --- tidepost: where the water is, and when it will turn ---------------------------
// Only something to look at. Its lamp blinks as long as the warning runs.

var TH_TIDEPOST = thingKind({
  id: 'tidepost', name: 'Tide post', w: 1, h: 6, stretch: 'y', behind: true,
  tip: 'A striped post with a float on it. Its lamp blinks before the water moves. Something to look at, nothing to touch.',
  step: function (t, dt) { t.t2 += dt; },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx) + 16, y = Math.round(t.y - cy), h = t.h, i, w = waterAt(t.x + 16);
    if (tidePostPainted(t, x, y, h, w, cy)) return;
    thR(W5.line, x - 7, y + 8, 14, h - 8);
    for (i = 10; i < h - 2; i += 16) { var c = (i >> 4) & 1; thR(c ? W5.foam : W5.hull, x - 5, y + i, 10, Math.min(16, h - 2 - i)); thR(c ? '#ffffff' : W5.hullHi, x - 5, y + i, 2, Math.min(16, h - 2 - i)); thR(c ? W5.steelHi : W5.hullLo, x + 3, y + i, 2, Math.min(16, h - 2 - i)); }
    thR(W5.line, x - 9, y - 6, 18, 16);
    var warn = w && w.s0 === 1 && ((t.t2 * 7) & 1), moving = w && w.s0 === 2;
    thR(warn ? '#ffffff' : moving ? W5.lamp : W5.lampLo, x - 7, y - 4, 14, 12); thR(W5.lampHi, x - 7, y - 4, 6, 4);
    if (warn) { bx.globalAlpha = 0.35; thR(W5.lampHi, x - 14, y - 11, 28, 26); bx.globalAlpha = 1; }
    if (!w) return;
    var top = Math.round(Math.max(t.y + 18, Math.min(t.y + h - 12, waterY(w))) - cy);
    thR(W5.line, x - 13, top - 8, 26, 12); thR(W5.lamp, x - 11, top - 6, 22, 8); thR(W5.lampHi, x - 11, top - 6, 22, 2); thR(W5.lampLo, x - 11, top, 22, 2);
  }
});

// The painted one: dry timber, and from the mark of high water down the same timber as the sea has left it.
function tidePostPainted(t, x, y, h, w, cy) {
  if (!SPR.clips['w05.fpost'] || !sprStretchY(bx, 'w05.fpost', 0, x - 20, y, h, 32, 32)) return false;
  var mark = w ? Math.round(waterYat(w, 1) - cy) : y + h, warn = w && w.s0 === 1 && ((t.t2 * 7) & 1);
  if (mark < y + h - 16) {
    if (mark < y + 6) mark = y + 6;
    bx.save(); bx.beginPath(); bx.rect(x - 20, mark, 40, y + h - mark); bx.clip(); sprStretchY(bx, 'w05.fpost', 1, x - 20, y, h, 32, 32); bx.restore();
    sprDraw(bx, 'w05.fpostmark', 0, x, mark, false);
  }
  sprDraw(bx, 'w05.fpostcap', warn ? 2 : w && w.s0 === 2 ? 1 : 0, x, y + 10, false);
  if (warn) { thA(0.35, W5.lampHi, x - 16, y - 16, 32, 28); thA(0.18, W5.lampHi, x - 22, y - 11, 44, 18); }
  if (w) sprDraw(bx, 'w05.fpostring', 0, x, Math.round(Math.max(t.y + 18, Math.min(t.y + h - 12, waterY(w))) - cy), false);
  return true;
}

// --- pierlegs: what a deck stands on, or a plank hangs from --------------------------------
// A picture and nothing else. Its box is the first open row under a deck, or the plank itself: a post under each end and between them every eight tiles, down to the next
// ground. look 1: ropes instead, up out of the picture or to the next ceiling. Nothing is drawn where there is no ground, or
// where a wall holds that end already. num.ends 1 only the left one, 2 only the right one.
var TH_PIERLEGS = thingKind({
  id: 'pierlegs', name: 'Pier legs, or ropes', w: 8, h: 1, stretch: 'x', behind: true,
  tip: 'Posts under a deck, down to the next ground, or ropes that hold a plank from above. Put it right under the deck, or on the plank. Something to look at, nothing to touch.',
  props: {
    look: { def: 0, min: 0, max: 1, step: 1, name: 'What it is (0 posts below, 1 ropes above)' },
    ends: { def: 0, min: 0, max: 2, step: 1, name: 'Which (0 all, 1 only the left, 2 only the right)' }
  },
  draw: function () {},
  drawBack: function (t, cx, cy) {
    if (t.x > cx + view.w + TS || t.x + t.w < cx - TS) return;
    var n = Math.round(t.w / TS), gaps = Math.max(1, Math.round((n - 1) / 8)), i, tx, ty, x, y;
    for (i = 0; i <= gaps; i++) {
      if (t.num.ends && (t.num.ends === 1 ? i : i < gaps)) continue;
      if (t.num.look && i && i < gaps) continue;
      tx = t.tx + Math.round(i * (n - 1) / gaps); ty = t.ty; x = tx * TS - cx;
      if (x < -TS || x > view.w) continue;
      if (t.num.look) {
        while (ty > 0 && !isBlocking(tileAt(tx, ty - 1))) ty--;
        x += i ? TS - 9 : 6; y = Math.max(-2, ty * TS - cy);
        if (SPR.clips['w05.frope'] && sprStretchY(bx, 'w05.frope', 0, x - 5, y, t.ty * TS + 4 - cy - y, 1, 15)) continue;
        thR(W5.line, x - 1, y, 4, t.ty * TS + 4 - cy - y); thR(W5.ropeDk, x, y, 2, t.ty * TS + 4 - cy - y);
        continue;
      }
      while (ty < World.h && isBlocking(tileAt(tx, ty))) ty++;
      while (ty < World.h && !isBlocking(tileAt(tx, ty))) ty++;
      if (ty >= World.h) continue;                          // black water: nothing stands in that
      // The post is three tiles of art with the water line at its foot: from the top down, each covers the wet foot of the one above.
      bx.save(); bx.beginPath(); bx.rect(x - 8, t.ty * TS + (tileAt(tx, t.ty) === EMPTY ? 0 : 6) - cy, TS + 16, (ty - t.ty) * TS); bx.clip();      // never over the deck
      for (y = ty * TS - Math.floor((ty - t.ty) * TS / 58) * 58; y <= ty * TS; y += 58) sprDraw(bx, 'w05.chainpost', 0, x + 16, y - cy, false);
      bx.restore();
    }
  }
});

// --- breakers: the holes of the outer pier ---------------------------------------------
// He can swim in every water of this world, so a hole must not look like one: no surface, no green, only black, foam and
// broken piles with their points up. It shows the hole, splashes, and is the end of him. s0 he has gone in, t0 how long ago.
var TH_BREAKERS = thingKind({
  id: 'breakers', name: 'Black water (a hole)', w: 4, h: 8, stretch: 'xy', behind: true, dry: true,
  tip: 'Broken piles in black water, for a hole out at sea: shows that nobody swims here. Put it four rows under the edge and as deep as the level. Two tiles under its foam he is gone.',
  step: function (t, dt) { t.t2 += dt; if (t.s0) { t.t0 += dt; if (t.t0 > 1) t.s0 = 0; } },
  zone: function (t) {
    // Two tiles under the foam he is gone, as down any other hole (player.js asks for ten under the level): no climbing out along the wall.
    if (P.y > t.y + TS * 2) { P.y = World.py + TS * 10 + 1; return; }
    if (t.s0) return;
    t.s0 = 1; t.t0 = 0; waterSplash(P.x + P.w * 0.5, t.y + 6, 1); sfx('waterIn', P.x, t.y);
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, i, k, h, n;
    if (x > view.w || x + w < 0) return;
    if (breakersPainted(t, x, y, w)) return;
    thR('#0c1220', x, y + 6, w, Math.min(t.h - 6, 900));
    for (i = 6, n = 0; i < w - 12; i += 26, n++) {           // the piles: split tops, no two alike, never a flat one
      k = (n * 7 + t.tx) % 5; h = 20 + k * 7;
      thR(W5.line, x + i - 2, y - h + 8, 14, h + 6); thR(W5.woodDk, x + i, y - h + 10, 10, h + 2); thR(W5.woodLo, x + i, y - h + 10, 3, h + 2);
      thR(W5.line, x + i + 1, y - h + 1, 6, 8); thR(W5.woodLo, x + i + 2, y - h + 3, 3, 8); thR(W5.line, x + i + 2, y - h - 4, 3, 6);
    }
    for (i = 0, n = 0; i < w; i += 18, n++) {                // the foam round them, never at rest
      k = Math.round(Math.sin(t.t2 * 3.4 + n * 1.9 + t.tx) * 4);
      thR('#5478a0', x + i, y + 6 + k, Math.min(18, w - i), 6); thR(W5.foam, x + i + 2, y + 3 + k, Math.min(12, w - i - 2), 4);
      if (n % 3 === 0) thR(W5.foam, x + i + 4, y - 3 + k * 2, 4, 3);
    }
  }
});

// The painted ones: a pile every 26, none of them where the hole ends, then the sea over their feet.
function breakersPainted(t, x, y, w) {
  var c = SPR.clips['w05.fpile'], n = Math.max(1, Math.floor((w - 12) / 26)), gap = (w - n * 26) / 2 + 13, i, px;
  if (!c || !SPR.clips['w05.ffoam']) return false;
  for (i = 0; i < n; i++) {
    px = Math.round(x + gap + i * 26 + ((i * 5 + t.tx) % 4) - 1); if (px < -20 || px > view.w + 20) continue;
    if (!sprDraw(bx, 'w05.fpile', (i * 7 + t.tx) % 5, px, y + 16, i & 1)) return false;
  }
  // under the sheet its last colour, in the same light
  if (SPR.tint && SPR.tint.length === 7) { var a = sprRgb('#0c1220'), b = sprRgb(SPR.tint); i = 'rgb(' + a.map(function (v, k) { return Math.round(v * b[k] / 255); }).join() + ')'; } else i = '#0c1220';
  thR(i, x, y + 60, w, Math.min(t.h - 60, 900));
  return sprStretch(bx, 'w05.ffoam', Math.floor(t.t2 * 7), x, y - 8, w, 1, 1);
}

// --- slick: oil on the ground ---------------------------------------------------------
var TH_SLICK = thingKind({
  id: 'slick', name: 'Oil slick', w: 3, h: 1, stretch: 'x',
  tip: 'Spilled oil on the top row of the ground, as slippery as ice. The Leaking Barrel leaves these behind; put one here and it stays.',
  props: { life: { def: 0, min: 0, max: 60, step: 0.5, name: 'Dries up after (s, 0 never)' } },
  respawn: function (t) { if (t.num.life > 0) t.gone = true; },
  step: function (t, dt) { t.t0 += dt; if (t.num.life > 0 && t.t0 >= t.num.life) t.gone = true; },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; s.vx = s.vy = 0; s.grip = 0.1; s.oneway = false; return true; },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), left = t.num.life > 0 ? t.num.life - t.t0 : 9, i;
    var k = Math.min(1, t.t0 * 6 + (t.num.life > 0 ? 0 : 1)) * Math.min(1, Math.max(0, left)), w = Math.round(t.w * k / 4) * 2, mid = x + (t.w >> 1);
    if (w < 4) return;
    if (w > 16 && sprStretch(bx, 'w05.fslick', Math.floor(t.t0 * 4 + t.tx), mid - w, y - 3, w * 2, 16, 16)) return;
    thR(W5.line, mid - w, y - 2, w * 2, 6); thR(W5.line, mid - w + 6, y + 4, w * 2 - 12, 2);
    thR('#262038', mid - w + 2, y - 1, w * 2 - 4, 4);
    for (i = 0; i < w * 2 - 18; i += 26) {                  // a sheen that slides along it, all the colours of a petrol puddle
      var s = i + ((t.t0 * 12 + t.tx * 5) % 14);
      thR(['#7a5aa8', '#4a8ab0', '#6cb8a8'][(i / 26) % 3 | 0], mid - w + 6 + s, y, 10, 2); thR('#d8d0f0', mid - w + 8 + s, y - 1, 4, 1);
    }
    for (i = 0; i < 3; i++) if (w > 20) thR(W5.line, mid - w + 8 + (i * 37 + t.tx * 11) % (w * 2 - 16), y + 4, 4, 6 + i * 2);
  }
});

// --- gangway: comes down as he runs at it, stays, and is run up -------------------------------
// The Harbour Master's arm, practised. Its box is the slope it makes once it lies: the hinge at the high end, the tip at the low one.
// s0: 0 up, 1 shaking, 2 falling, 3 down. t0 how long. A signal on its link brings it down as well.
var GANG_FALL = 0.24;
// Whoever runs is seen that much sooner: else he is at its foot before it is, and over the black water.
function gangAsk(t, tip, d) {
  var px = P.x + P.w * 0.5, near = t.num.near * TS * (P.runOn ? Math.max(1, Math.abs(P.vx) / TUNE.maxRun) : 1);
  if (t.s0 === 0 && (tip - px) * d < near && (px - tip) * d < t.w && P.y + P.h > t.y - TS * 3 && P.y < t.y + t.h + TS * 3) { t.s0 = 1; t.t0 = 0; thingSfx(t, 'foeTell'); }
}
function gangHit(t, tip, d) {
  if (Math.abs(P.x + P.w * 0.5 - tip) < TS * 1.4 && P.y + P.h > t.y + t.h - TS * 1.5 && P.y < t.y + t.h) playerHurt(15, -d);
}
var TH_GANGWAY = thingKind({
  id: 'gangway', name: 'Gangway (falls, and is run up)', w: 9, h: 7, stretch: 'xy',
  tip: 'Stands upright on the edge of something high. When he comes near its lower end it shakes, falls and stays: a slope to run up. Its box is the slope. Put the high end against ground of the same height; keep the lower end clear, it hits whoever stands there.',
  props: {
    dir: { def: 1, min: -1, max: 1, step: 2, name: 'Goes up to (1 right, -1 left)' },
    near: { def: 15, min: 4, max: 40, step: 1, name: 'Starts when he is this near its low end (tiles)' },
    tell: { def: 0.8, min: 0.3, max: 3, step: 0.1, name: 'Shakes for (s)' },
    look: { def: 0, min: 0, max: 1, step: 1, name: 'What it is (0 gangway, 1 crane arm)' }
  },
  respawn: function (t) { t.s0 = 0; t.t0 = 0; },
  signal: function (t, on) { if (on && t.s0 === 0) { t.s0 = 1; t.t0 = 0; thingSfx(t, 'foeTell'); } },
  step: function (t, dt) {
    var d = t.num.dir, tip = d > 0 ? t.x : t.x + t.w;
    if (t.s0 === 0) { w5Both(gangAsk, t, tip, d); return; }      // either of them brings it down, and it stays down for both
    if (t.s0 === 3) return;
    t.t0 += dt;
    if (t.s0 === 1 && t.t0 >= t.num.tell) { t.s0 = 2; t.t0 = 0; }
    else if (t.s0 === 2 && t.t0 >= GANG_FALL) {
      t.s0 = 3; thingSfx(t, 'w05.slam'); feelShake(0.6); fxCloud(tip, t.y + t.h, 1, 4); fxCloud(tip, t.y + t.h, -1, 4);
      var w = waterTop(tip, t.y); if (w < t.y + t.h + 20) { waterSplash(tip - 20, w, 1); waterSplash(tip + 20, w, 1); }
      w5Both(gangHit, t, tip, d);
    }
  },
  surface: function (t, s) {
    if (t.s0 !== 3) return false;
    var up = t.num.dir > 0;
    s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = up ? t.y + t.h : t.y; s.y1 = up ? t.y : t.y + t.h; s.vx = s.vy = 0;
    return true;
  },
  draw: function (t, cx, cy) {
    var d = t.num.dir, hx = (d > 0 ? t.x + t.w : t.x) - cx, hy = t.y - cy, L = Math.sqrt(t.w * t.w + t.h * t.h), rest = Math.atan2(t.h, -t.w * d);
    var k = t.s0 === 3 ? 1 : t.s0 === 2 ? Math.pow(t.t0 / GANG_FALL, 2) : 0, up = -Math.PI / 2 + d * 0.1, i, x, y, n = Math.floor(L / 6), big = t.num.look === 1;
    if (t.s0 === 1) up += Math.sin(t.t0 * 46) * 0.03 - d * 0.12 * t.t0 / t.num.tell;
    if (d > 0 && rest > 0) rest -= Math.PI * 2;
    var a = up + (rest - up) * k, ca = Math.cos(a), sa = Math.sin(a), side = k > 0.5 ? 0 : 1;
    if (t.s0 < 3 && t.s0 > 0) {                             // where the tip will land
      var g = t.s0 === 2 ? 1 : t.t0 / t.num.tell, tx = (d > 0 ? t.x : t.x + t.w) - cx, ty = t.y + t.h - cy;
      bx.globalAlpha = 0.25 + 0.4 * g; thR(W5.line, Math.round(tx - 14 - 20 * g), Math.round(ty - 5), Math.round(28 + 40 * g), 5); bx.globalAlpha = 1;
    }
    if (gangPainted(t, hx, hy, L, a, k)) return;
    for (var pass = 0; pass < 2; pass++) for (i = 0; i <= n; i++) {
      x = Math.round((hx + ca * L * i / n) / 2) * 2; y = Math.round((hy + sa * L * i / n) / 2) * 2 + (k === 1 ? 6 : 0);
      if (!pass) { thR(W5.line, x - 7, y - 7, 14, 14); continue; }
      var rung = i % 4 === 0;
      if (big) { thR(rung ? W5.rustLo : W5.rust, x - 5, y - 5, 10, 10); thR(rung ? W5.steelLo : W5.rustHi, x - 5, y - 5, 10, 3); if (rung) thR(W5.line, x - 1, y - 2, 3, 7); }
      else { thR(rung ? W5.woodLo : W5.wood, x - 5, y - 5, 10, 10); thR(rung ? W5.woodHi : '#dcb888', x - 5, y - 5, 10, 3); if (rung) thR(W5.woodDk, x - 5, y + 2, 10, 3); }
    }
    // the post it hangs on, with a drum of rope and a lamp that blinks while it is about to go
    var bxp = Math.round(hx + d * 6), hot = t.s0 === 1 && ((t.t0 * 10) & 1);
    thR(W5.line, bxp - 8, hy - 46, 16, 46); thR(W5.woodLo, bxp - 6, hy - 44, 12, 44); thR(W5.wood, bxp - 6, hy - 44, 5, 44);
    thR(W5.line, bxp - 13, hy - 26, 26, 14); thR(W5.ropeLo, bxp - 11, hy - 24, 22, 10); for (i = 0; i < 4; i++) thR(W5.ropeHi, bxp - 10 + i * 6, hy - 24, 2, 10);
    thR(W5.line, bxp - 7, hy - 58, 14, 12); thR(hot ? '#ffffff' : W5.lamp, bxp - 5, hy - 56, 10, 8); thR(W5.lampHi, bxp - 5, hy - 56, 4, 3);
    if (hot) { bx.globalAlpha = 0.35; thR(W5.lampHi, bxp - 14, hy - 65, 28, 26); bx.globalAlpha = 1; }
  }
});

// The painted one. Down, every column of it is let down by its share of the slope, so that its posts stand up straight and the line he
// walks on is where surface() says; up and falling it is turned about its pin.
function gangPainted(t, hx, hy, L, a, k) {
  var big = t.num.look === 1, clip = big ? 'w05.farm' : 'w05.fgang', c = SPR.clips[clip], d = t.num.dir, ok, hot = t.s0 === 1 && ((t.t0 * 10) & 1), px = Math.round(hx + d * 6);
  if (!c) return false;
  bx.save(); bx.translate(Math.round(hx), Math.round(hy)); bx.scale(d, 1);
  if (k === 1) { bx.transform(1, -t.h / t.w, 0, 1, 0, 0); ok = sprStretch(bx, clip, 0, -t.w, -36, t.w, 48, 48); }
  else { bx.rotate((d > 0 ? a : Math.PI - a) - Math.PI); ok = sprStretch(bx, clip, k > 0.5 ? 0 : 1, -L, -36 - Math.round((big ? 14 : 8) * (1 - k)), L, 48, 48); }
  bx.restore();
  if (!ok) return false;
  sprDraw(bx, 'w05.fgpost', hot ? 1 : 0, px, hy, false);
  if (hot) { thA(0.35, W5.lampHi, px - 16, hy - 76, 32, 30); thA(0.18, W5.lampHi, px - 24, hy - 70, 48, 18); }
  return true;
}

// --- its own sounds ---------------------------------------------------------------------
if (typeof sfxAdd === 'function') {
  sfxAdd('w05.stroke', [0.08, 0.23, 0], function (t, B) { hiss('bandpass', 500, 1300, 1.2, 0.17, 0.10, t, B); tone('sine', 190, 330, 0.12, 0.05, t, B); });
  sfxAdd('w05.tide', [1.5, 1.5, 0], function (t, B) {
    tone('triangle', 98, 92, 0.65, 0.16, t, B); tone('triangle', 147, 139, 0.65, 0.09, t, B);      // a harbour horn, twice
    tone('triangle', 98, 88, 0.75, 0.16, t + 0.72, B); tone('triangle', 147, 131, 0.75, 0.09, t + 0.72, B);
    hiss('lowpass', 300, 1100, 0.7, 1.4, 0.10, t, B); });
  sfxAdd('w05.valve', [0.15, 0.6, 0], function (t, B) {
    for (var i = 0; i < 5; i++) { tone('square', 620 + i * 60, 420 + i * 50, 0.05, 0.05, t + i * 0.085, B); hiss('bandpass', 2400, 1500, 4, 0.04, 0.08, t + i * 0.085, B); }
    hiss('lowpass', 500, 1800, 0.8, 0.45, 0.10, t + 0.08, B); });
  sfxAdd('w05.wood', [0.10, 0.2, 0], function (t, B) { tone('triangle', 190, 110, 0.10, 0.18, t, B); hiss('lowpass', 900, 260, 0.8, 0.14, 0.10, t, B); });
}
