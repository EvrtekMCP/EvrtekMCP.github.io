'use strict';
// World 6, Snow Pass. What moves in this world.
//
//   kicker     a ramp whose lip throws whoever runs off it, further the faster he comes
//   snowwall   packed snow in the way: a ram, a big snowball or a blast goes through it
//   snowgap    a gap that a plough's load of snow fills up
//   avalanche  a wall of snow that comes after him at a set speed
//   icefall    a frozen waterfall to kick up, which thaws from the bottom
//   chair      a chairlift chair on its rope
//   glide      a plate of ice in a stream
//   round      the end of a stretch that starts again (the Plough King's piste)
//
// Speed itself is a slope's `rush` (js/things.js, playerRush in js/player.js).
//
// TWO CARRIERS (js/duo.js): a machine's step is given one of them as P, so whatever here touches, throws or moves somebody asks for both.
// The avalanche is after the last of them, the piste goes round when the last of them has passed.

var W6 = { ink: '#1a1c34', deep: '#7fb2d9', shade: '#a8cce8', snow: '#cfe6f5', white: '#ffffff',
           ice0: '#2c5c94', ice1: '#4c94c4', ice2: '#8cd0e4', ice3: '#d8f8f8',
           wood0: '#38242c', wood1: '#6b4a35', wood2: '#9c7048', wood3: '#d0a070', red: '#c23b3b' };

if (typeof sfxAdd === 'function') {
  sfxAdd('w06.kick', [0.10, 0.32, 0], function (t, B) {
    hiss('bandpass', 700, 2600, 1.2, 0.26, 0.26, t, B); tone('triangle', 210, 640, 0.20, 0.20, t, B); });
  sfxAdd('w06.burst', [0.08, 0.40, 0], function (t, B) {
    hiss('lowpass', 1500, 220, 0.8, 0.34, 0.42, t, B); tone('sine', 130, 46, 0.22, 0.36, t, B); });
  sfxAdd('w06.rumble', [0.32, 0.62, 0], function (t, B) {
    hiss('lowpass', 210, 120, 0.9, 0.55, 0.40, t, B); tone('sine', 52, 40, 0.5, 0.26, t, B); });
  sfxAdd('w06.crack', [0.06, 0.16, 0], function (t, B) {
    hiss('highpass', 3200, 5200, 1, 0.07, 0.24, t, B); tone('square', 1500, 700, 0.05, 0.09, t, B); });
  sfxAdd('w06.fill', [0.10, 0.36, 0], function (t, B) {
    hiss('lowpass', 900, 300, 0.8, 0.30, 0.34, t, B); tone('sine', 90, 150, 0.24, 0.22, t, B); });
}

// A ball of snow: outline, shade, light. Kept as little pictures, one per size.
var W6Balls = Object.create(null);
function w6Ball(x, y, r, tone) {
  r = Math.max(2, Math.round(r / 2) * 2); if (!tone && r > 5) return kingOrb(x, y, r, 0);      // a packed ball, painted like the King's (js/worlds/w06-boss.js)
  var key = r + '|' + (tone || 0), c = W6Balls[key], i;
  if (!c) {
    c = W6Balls[key] = slopeCanvas(r * 2 + 4, r * 2 + 4);
    var g = c.getContext('2d'), m = r + 2, cols = tone === 3 ? [W6.white, W6.white, W6.white, W6.white] : tone === 1 ? [W6.deep, W6.deep, W6.shade, W6.snow] : tone === 2 ? ['#5d8fbd', '#5d8fbd', W6.deep, W6.shade] : typeof tone === 'string' ? [tone, tone, tone, tone] : [W6.ink, W6.deep, W6.snow, W6.white];
    var disc = function (col, ox, oy, q) {
      g.fillStyle = col;
      for (i = -q; i < q; i += 2) { var w = Math.round(Math.sqrt(Math.max(0, q * q - (i + 1) * (i + 1))) / 2) * 2; g.fillRect(m + ox - w, m + oy + i, w * 2, 2); }
    };
    disc(cols[0], 0, 0, r); if (r > 3) { disc(cols[1], 0, 0, r - 2); disc(cols[2], -r * 0.08 | 0, -r * 0.12 | 0, Math.round(r * 0.8 / 2) * 2); }
    if (r > 7) disc(cols[3], -(r * 0.24 | 0), -(r * 0.3 | 0), Math.round(r * 0.46 / 2) * 2);
  }
  bx.drawImage(c, Math.round(x) - r - 2, Math.round(y) - r - 2);
}

function w6Puff(x, y, n, dir) {
  fxCloud(x, y, dir || 1, n, W6.white); if (!dir) fxCloud(x, y, -1, n, W6.snow);
  fxChips(x, y, n, W6.shade);
}

// --- kicker: the lip of a jump ----------------------------------------------
var TH_KICKER = thingKind({
  id: 'kicker', name: 'Kicker (ski jump)', w: 3, h: 2, stretch: 'x',
  tip: 'A ramp of packed snow, half as high as it is long, standing on the bottom of its box. Whoever runs off its lip is thrown, higher and further the faster he comes; jump held on the ramp gives more.',
  props: {
    dir: { def: 1, min: -1, max: 1, step: 2, name: 'Throws to (1 right, -1 left)' },
    boost: { def: 1, min: 0.5, max: 2.5, step: 0.05, name: 'Throw' }
  },
  reset: function (t) {
    var s = t.sf; t.def.surface(t, s);
    for (var tx = t.tx; tx < t.tx + t.w / TS; tx++)
      for (var ty = t.ty; ty < t.ty + t.h / TS; ty++) if (slopeUnder(s, tx, ty)) thingSolid(tx, ty, true);
  },
  step: function (t, dt) {
    if (t.t0 > 0) t.t0 -= dt;
    if (Duo.on) kickerBoth(t, dt); else if (P.ride === t) kickerGo(t, P, dt);
    for (var i = 0; i < Foes.n; i++) if (Foes.a[i].alive && Foes.a[i].ride === t) kickerGo(t, Foes.a[i], dt);
  },
  surface: function (t, s) {
    var up = t.num.dir >= 0, foot = t.y + t.h, top = foot - t.w * 0.5;
    s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = up ? foot : top; s.y1 = up ? top : foot;
    s.vx = s.vy = 0; s.oneway = false;
    // A press on the ramp is meant for the lip: it waits (and his knees bend).
    s.hold = Duo.on ? kickerHolds : P.ride === t && P.vx * t.num.dir > 200 && !P.crouch;
    return true;
  },
  mail: function (t, m) { return m.y > surfTop(t.sf, m.x, 0) + 2; },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), foot = Math.round(t.y + t.h - cy), w = t.w, up = t.num.dir >= 0, i, h;
    if (w === 96 && sprHas('w06.kicker')) { sprDraw(bx, 'w06.kicker', Math.floor(Things.now * 8 + t.tx), x + 48, foot, !up); return; }
    // Built of snow, cut in blocks and shored up with a plank on the side he flies off, so that it is a thing on the snow and not a piece of sky.
    for (i = 0; i < w; i += 2) {
      h = Math.max(2, Math.round((up ? i + 2 : w - i) / 4) * 2);
      var y = foot - h, lip = up ? i > w - 26 : i < 24, row = 0;
      thR('#5d8fbd', x + i, y, 2, h);
      for (var r = foot - 14; r > y + 10; r -= 14, row++) { thR(W6.ice0, x + i, r, 2, 2); if (((i >> 1) + row * 7) % 14 === 5) thR(W6.ice0, x + i, r, 2, 14); }
      thR(W6.white, x + i, y, 2, Math.min(8, h));
      if (h > 8) thR(W6.shade, x + i, y + 8, 2, Math.min(h - 8, 4 + ((i >> 2) * 5 % 3) * 2));
      if (lip) { thR((i >> 3) & 1 ? W6.white : W6.red, x + i, y, 2, 6); thR('#70182c', x + i, y + 6, 2, 2); }
      thR(W6.ink, x + i, y - 2, 2, 2);
    }
    i = up ? x + w - 6 : x;
    thR(W6.ink, i - 2, foot - w / 2, 10, w / 2); thR(W6.wood1, i, foot - w / 2 + 2, 6, w / 2 - 2); thR(W6.wood3, i, foot - w / 2 + 2, 2, w / 2 - 2);
    thR(W6.ink, x, foot - 2, w, 2);
    // two little flags at the lip, so it is seen from far off
    var fx = up ? x + w - 6 : x + 4, fy = foot - w / 2, flap = Math.sin(Things.now * 9 + t.tx) > 0 ? 2 : 0;
    thR(W6.ink, fx, fy - 26, 2, 26);
    thR(W6.ink, up ? fx - 16 : fx + 2, fy - 28 + flap, 16, 12); thR(W6.red, up ? fx - 14 : fx + 2, fy - 26 + flap, 14, 8); thR('#f07860', up ? fx - 14 : fx + 2, fy - 26 + flap, 14, 2);
  }
});
// How hard the lip throws at this speed, before the button: a jog is a hop, a
// run is a good jump, and a run with a hill behind it is a flight.
function kickerUp(t, v) { return t.num.boost * (40 + 1.35 * v); }
function kickerGo(t, e, dt) {
  var d = t.num.dir >= 0 ? 1 : -1, lip = d > 0 ? t.x + t.w : t.x, v = e.vx * d;
  if (v < 160 || (e.x + e.w * 0.5 + e.vx * dt * 2 - lip) * d < 0) return;
  var him = e === P, up = kickerUp(t, v) * (him && Input.jump.held ? 1.22 : 1);
  surfaceThrow(e, up, d * 30);
  if (him) { P.runCap = Math.max(P.runCap, Math.abs(P.vx)); P.fxJump = 1; feelHit(0.12, lip, t.y + t.h); }
  thingSfx(t, 'w06.kick');
  fxCloud(lip, t.y + t.h - t.w * 0.5, -d, 4, W6.white); fxDust(lip, t.y + t.h - t.w * 0.5, -d, 4, W6.snow);
}
function kickerHolds(e) { return e.vx * e.ride.num.dir > 200 && !e.crouch; }      // with two on it, each for himself
// Two of them: each is thrown when HE comes to the lip. Whoever is still on the ramp keeps the turn, or the one throw would be given to both (duoThrown).
// A big one (boost 1.6 and up) throws him further than the widest picture. He went the right way, so it is not he who is lost out there: the one
// who stayed is sent after him. n0: who is in the air from it, a bit for each.
function kickerBoth(t, dt) {
  var k, on = -1, a, b;
  for (k = 0; k < 2; k++) {
    if (!duoIn(k)) { t.n0 &= ~(1 << k); continue; }
    duoUse(k);
    if (P.ride === t) { kickerGo(t, P, dt); if (P.ride === t) on = k; else if (t.num.boost >= 1.6) t.n0 |= 1 << k; }
    else if (P.grounded || P.ride) t.n0 &= ~(1 << k);
  }
  if (t.n0 && duoIn(0) && duoIn(1)) {
    k = (Duo.a[0].P.x - Duo.a[1].P.x) * t.num.dir > 0 ? 0 : 1; a = Duo.a[k].P; b = Duo.a[1 - k].P;
    if (t.n0 >> k & 1 && (Math.abs(a.x - b.x) > duoWide() - TS || Math.abs(a.y + a.h - b.y - b.h) > duoHigh() + TS * 1.5)) { duoGone(1 - k); on = -1; }
  }
  if (on >= 0) duoUse(on);
  a = Duo.box;                                            // and a parcel comes down before the ramp, not in it
  if (a.on && a.st === BOX_FALL && !a.t && a.x < t.x + t.w && a.x + a.w > t.x && Math.abs(a.floor + a.h - t.y - t.h) < TS * 2) a.x = t.num.dir > 0 ? t.x - a.w - 6 : t.x + t.w + 6;
}

// --- snowwall: in the way ----------------------------------------------------
//   s0  0 whole, 1 going, 2 gone
var TH_SNOWWALL = thingKind({
  id: 'snowwall', name: 'Snow wall', w: 2, h: 3, stretch: 'xy', alters: true,
  tip: 'A wall of packed snow. He can stand on it but not pass it. A ram, a big snowball, a skier or a package goes through it; letters stick. It is whole again when he comes back to a checkpoint. A link breaks it too.',
  props: {},
  reset: function (t) { t.s0 = 0; t.t0 = 0; snowwallSolid(t, true); },
  respawn: function (t) { if (t.s0 && thingClear(t.x, t.y, t.w, t.h)) t.def.reset(t); },
  step: function (t, dt) { if (t.s0 === 1) { t.t0 += dt; if (t.t0 > 0.3) t.s0 = 2; } if (t.t1 > 0) t.t1 -= dt; },
  blast: function (t, x) { snowwallBreak(t, x < t.x + t.w * 0.5 ? 1 : -1); },
  signal: function (t, on) { if (on) snowwallBreak(t, 1); },
  draw: function (t, cx, cy) {
    if (t.s0 === 2) return;
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, h = t.h, i, j;
    // Any number of tiles high: the head, courses in pairs of 32 px, the foot. It cracks from top to bottom, flies apart, and the heap goes down.
    var gone = t.s0 ? Math.round(Math.min(h * 0.5, t.t0 * t.t0 * 900)) : 0;
    if (w === 64 && h >= 64 && sprStretchY(bx, 'w06.wall', t.s0 ? (t.t0 < 0.07 ? 1 : 2) : 0, x - 8, y - 8 + gone, h + 8 - gone, 40, 32)) return;
    if (t.s0 === 1) return;                                 // the pieces are the particles
    thR(W6.ink, x, y + 6, w, h - 6); thR(W6.ink, x + 4, y - 2, w - 8, 10);
    thR(W6.snow, x + 2, y + 8, w - 4, h - 8);
    for (j = 0; j < h - 8; j += 16)                         // packed in blocks, every row set over the joint below
      for (i = 0; i < w - 4; i += 32) {
        var q = ((j >> 4) & 1) * 16, bx0 = x + 2 + i + q, bw = Math.min(30, x + w - 2 - bx0);
        if (bw > 2) { thR(W6.white, bx0, y + 8 + j, bw, 4); thR(W6.shade, bx0, y + 20 + j, bw, 2); thR(W6.deep, bx0, y + 22 + j, bw, 2); }
        if (bw > 4) thR(W6.deep, bx0 + bw, y + 8 + j, 2, 16);
      }
    thR(W6.deep, x + w - 6, y + 8, 4, h - 8);
    for (i = 4; i < w - 4; i += 2) { var b = 4 + (((i * 7 + t.tx * 13) >> 3) % 3) * 2; thR(W6.white, x + i, y - 2 - (b >> 1) + 2, 2, b + 4); thR(W6.ink, x + i, y - (b >> 1) - 2, 2, 2); }
    thR(W6.shade, x + 4, y + h - 4, w - 8, 4);
  }
});
function snowwallSolid(t, on) {
  for (var ty = t.ty; ty < t.ty + t.h / TS; ty++) for (var tx = t.tx; tx < t.tx + t.w / TS; tx++) thingSolid(tx, ty, on);
}
function snowwallBreak(t, dir) {
  if (t.s0) return false;
  t.s0 = 1; t.t0 = 0; snowwallSolid(t, false);
  thingSfx(t, 'w06.burst');
  var mx = t.x + t.w * 0.5;
  for (var y = t.y + 12; y < t.y + t.h; y += 28) { fxCloud(mx, y, dir, 4, W6.white); fxChips(mx, y, 4, W6.shade); fxChips(mx, y, 2, W6.white); }
  feelHit(0.5, mx, t.y + t.h * 0.5);
  return true;
}
// Something heavy is in this box: every snow wall it touches is gone. How many.
function snowBurst(x, y, w, h, dir) {
  var n = 0;
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.kind === TH_SNOWWALL && !t.s0 && x < t.x + t.w && x + w > t.x && y < t.y + t.h && y + h > t.y && snowwallBreak(t, dir)) n++;
  }
  return n;
}

// --- snowgap: a gap that can be filled ---------------------------------------
//   s0  0 open, 1 filling, 2 full.  v0  how far up the snow has come, 0 to 1
var TH_SNOWGAP = thingKind({
  id: 'snowgap', name: 'Gap a plough can fill', w: 4, h: 2, stretch: 'xy', alters: true,
  tip: 'Lay it in a gap, its top edge level with the ground on both sides. When a plough pushes its load of snow over the edge the gap fills up and can be walked over. Open again when he comes back to a checkpoint.',
  props: {},
  reset: function (t) { t.s0 = 0; t.v0 = 0; for (var ty = t.ty; ty < t.ty + t.h / TS; ty++) for (var tx = t.tx; tx < t.tx + t.w / TS; tx++) thingSolid(tx, ty, false); },
  respawn: function (t) { if (t.s0 && P.y + P.h < t.y + TS * 14 && thingClear(t.x, t.y - 4, t.w, t.h + 4)) t.def.reset(t); },
  signal: function (t, on) { if (on) snowgapFill(t); },
  step: function (t, dt) {
    if (t.s0 !== 1) return;
    t.v0 = Math.min(1, t.v0 + dt / 0.4);
    if (t.v0 < 1) return;
    t.s0 = 2;
    if (Duo.on) duoEach(snowgapLift, t); else snowgapLift(t);
    for (var ty = t.ty; ty < t.ty + t.h / TS; ty++) for (var tx = t.tx; tx < t.tx + t.w / TS; tx++) thingSolid(tx, ty, true);
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, h = t.h, i;
    if (!t.s0 && sprHas('w06.gaplip')) { sprDraw(bx, 'w06.gaplip', 0, x, y, false); sprDraw(bx, 'w06.gaplip', 0, x + w, y, true); return; }
    if (!t.s0) {                                            // a crumbling lip each side says snow has gone down here before
      for (i = 0; i < 2; i++) { var q = i ? x + w - 8 : x + 8; w6Ball(q, y + 10, 8, 1); w6Ball(q + (i ? 4 : -4), y + 22, 6, 1); w6Ball(q + (i ? -6 : 6), y + 5, 5, 1); }
      return;
    }
    var top = Math.round(y + h * (1 - t.v0));
    if (h === 64 && w >= 64 && sprHas('w06.gapfill')) {      // it comes up out of the gap; full, its underside shows as well
      if (t.v0 < 1) { bx.save(); bx.beginPath(); bx.rect(x, y - 2, w, h + 2); bx.clip(); }
      sprStretch(bx, 'w06.gapfill', 0, x, top - 1, w, 24, 24);      // the ground beside it draws its line one row up as well
      if (t.v0 < 1) bx.restore();
      return;
    }
    thR(W6.snow, x, top, w, y + h - top);
    for (i = 0; i < w; i += 2) {
      var b = Math.round((1 + Math.sin(i * 0.11 + t.tx)) * 1.5) * 2;
      thR(W6.white, x + i, top, 2, 8 + b); thR(W6.shade, x + i, top + 16 + b, 2, Math.max(0, Math.min(8, y + h - top - 16 - b)));
      if (y + h > top + 30 + b) thR(W6.deep, x + i, top + 30 + b, 2, y + h - top - 30 - b);
    }
    for (i = 10; i < w - 8; i += 22) w6Ball(x + i, top + 14 + (i % 3) * 7, 5 + (i % 4), 1);
  }
});
// He was down there: up with the snow, not inside it.
function snowgapLift(t) { if (P.x < t.x + t.w && P.x + P.w > t.x && P.y + P.h > t.y && P.y < t.y + t.h) { P.y = t.y - P.h; P.vy = Math.min(P.vy, 0); } }
function snowgapFill(t) {
  if (t.s0) return false;
  t.s0 = 1; t.v0 = 0; thingSfx(t, 'w06.fill');
  for (var x = t.x + 16; x < t.x + t.w; x += 28) w6Puff(x, t.y + 8, 2, 0);
  feelShake(0.35);
  return true;
}
// Snow goes over the edge here: the open gap under this point, or none.
function snowgapAt(x, y) {
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.kind === TH_SNOWGAP && !t.s0 && x > t.x - 8 && x < t.x + t.w + 8 && Math.abs(y - t.y) < TS) return t;
  }
  return null;
}

// --- avalanche: the mountain is behind him -----------------------------------
//   s0  0 not yet, 1 coming loose (a second of rumble), 2 running, 3 spent
//   t.x is its front. n0 the seconds of thunder; v0 how far it has sunk at the end
var TH_AVALANCHE = thingKind({
  id: 'avalanche', name: 'Avalanche', w: 1, h: 3, stretch: '',
  tip: 'Comes loose when he passes it and follows him to the right at its own speed, as high as the picture. It never falls further behind than you say. It knocks him forward and costs health; it takes other enemies with it. A checkpoint starts it again behind him.',
  props: {
    speed: { def: 360, min: 100, max: 700, step: 10, name: 'Speed (px/s)' },
    lead: { def: 13, min: 6, max: 30, step: 1, name: 'Starts this far behind him (tiles)' },
    keep: { def: 13, min: 8, max: 40, step: 1, name: 'Never further behind than (tiles)' },
    ends: { def: 150, min: 10, max: 600, step: 5, name: 'Runs this far (tiles)' },
    dmg: { def: 20, min: 0, max: 100, step: 5, name: 'Costs (health)' }
  },
  reset: function (t) { t.s0 = 0; t.x = t.homeX; t.y = t.homeY; t.v0 = 0; },
  signal: function (t, on) { if (on && !t.s0) avalancheLoose(t); },
  respawn: function (t) {
    t.def.reset(t);
    if (P.x > t.homeX + TS * 2 && P.x < t.homeX + (t.num.ends - 4) * TS) avalancheLoose(t);
  },
  step: function (t, dt) {
    if (Duo.on) avalancheLast();
    if (t.s0 === 0) { if (!t.link && P.x > t.homeX && P.x < t.homeX + TS * (Duo.on ? 40 : 12)) avalancheLoose(t); return; }
    if (t.s0 === 3) { t.v0 += dt * 300; if (t.v0 > 1600) t.v0 = 1600; return; }       // down past the foot of the tallest view
    t.t0 += dt; t.t1 -= dt;
    if (t.t1 <= 0) { t.t1 = 0.42; sfx('w06.rumble', t.x, P.y); feelShake(Math.max(0.08, 0.4 - Math.max(0, P.x - t.x) / (TS * 40))); }
    if (t.s0 === 1) { t.x = P.x - t.num.lead * TS; t.px = t.x; if (t.t0 >= 1) t.s0 = 2; }
    else {
      t.x += t.num.speed * dt;
      // The last one down, it has a long way to the other one: it makes up for it at a speed that can be seen coming.
      t.x = Math.max(t.x, Duo.on ? Math.min(P.x - t.num.keep * TS, t.x + 600 * dt) : P.x - t.num.keep * TS);
      if (Duo.on) { duoEach(avalancheHits, t); if (duoStopped()) return; avalancheLast(); avalancheParcel(t); }
      else avalancheHits(t);
      if (t.x > t.homeX + t.num.ends * TS) { t.s0 = 3; feelShake(0.5); }
    }
    t.y = t.py = P.y;
    for (var i = 0; i < Foes.n; i++) {                       // and it takes whoever else is in its way
      var f = Foes.a[i];
      if (!f.alive || f.def.boss || f.x + f.w * 0.5 > t.x || f.x + f.w < t.x - TS * 6) continue;
      f.alive = false; f.dieT = 0; f.deadT = 0; w6Puff(t.x, f.y + f.h * 0.5, 4, 1);
    }
  },
  drawFront: function (t, cx, cy) { if (t.s0) avalancheDraw(t, Math.round(t.x - cx), cy); }
});
function avalancheHits(t) {
  if (P.x >= t.x + 26 || P.x + P.w <= t.x - TS * 30) return;
  if (t.num.dmg > 0 && P.invulnT <= 0 && P.ryeT <= 0) {
    playerHurt(t.num.dmg, 1);
    if (P.hp > 0 && P.knockT > 0) { P.vx = Math.max(620, t.num.speed + 240); P.vy = -560; P.airCap = P.runCap = P.vx; }
  } else if (P.knockT <= 0) P.vx = Math.max(P.vx, t.num.speed + 80);         // carried on its crest
}
// Two of them: it is after the last one, and he is P. So it comes loose when both have passed it, and comes up behind both.
function avalancheLast() { if (duoIn(0) && duoIn(1)) duoUse(Duo.a[0].P.x <= Duo.a[1].P.x ? 0 : 1); }
// A parcel it has gone over is dropped again, ahead of it; one that is on its way down comes in time.
function avalancheParcel(t) {
  var b = Duo.box;
  parcelRun();
  if (!b.on || b.st === BOX_WAIT || b.st === BOX_OPEN || b.x + b.w > t.x) return;
  w6Puff(b.x + b.w * 0.5, b.y + b.h * 0.5, 6, 0); b.st = BOX_WAIT; b.t = 0.3; b.far = 0;
}
// WHERE NOBODY CAN STOP, a parcel that takes two seconds to come down is dropped again and again behind his back. So it starts only as
// high up as leaves it down when he gets there. Asked every step; it acts on the one in which the parcel sets off.
function parcelRun() {
  var b = Duo.box, p, d;
  if (!b.on || b.st !== BOX_FALL || b.t > 0 || !duoIn(1 - b.who)) return;
  p = Duo.a[1 - b.who].P; d = b.x + b.w * 0.5 - p.x - p.w * 0.5;
  if (p.vx * d > 0 && Math.abs(p.vx) > 250) b.y = b.py = Math.max(b.y, b.floor - 220 * Math.abs(d / p.vx));
}
function avalancheLoose(t) { t.s0 = 1; t.t0 = 0; t.t1 = 0; t.x = t.px = P.x - t.num.lead * TS; t.v0 = 0; }
// Spent, it slumps: a heap of round lumps, lower towards its front, never a wall with its top sawn off. d: px from the front.
function avalancheCrest(d, sink) {
  var a = (d % 58 + 58) % 58 - 29, b = ((d + 31) % 92 + 92) % 92 - 46, y = Math.min(32 - Math.sqrt(Math.max(0, 32 * 32 - a * a)), 50 - Math.sqrt(Math.max(0, 50 * 50 - b * b)) - 4);
  return Math.round((sink - 260 * Math.max(0, 1 - sink / 260) + y + Math.max(0, d + 300) * 0.5) / 2) * 2;
}
function avalancheDraw(t, x, cy) {
  var sink = Math.round(t.v0), h = view.h, i, a = t.t0;
  if (x < -90 || sink >= h) return;
  if (sprHas('w06.avalanche')) {
    // The picture leans, its foot out in front, and is laid over and over from the top of the view to the bottom. Every piece therefore starts
    // where the one above it ended, and at his own height the front is where it is said to be, whatever piece he is beside. All pieces show the
    // same moment, or the lumps would not meet where one is laid on the next. Behind it, leaning alike, rolls what has come down already.
    var c = SPR.clips['w06.avalanche'], b = SPR.clips['w06.avbody'], f = Math.floor(a * (c.fps || 8)) % c.frames, n = Math.floor(cy / c.h), at, LEAN = 100, L, k, q;
    if (Duo.on) avalancheLast(); at = P.y + P.h; if (Duo.on) duoRest();
    if (sink) { bx.save(); bx.beginPath(); for (k = -((x % 4 + 4) % 4); k < x + 160; k += 4) bx.rect(k, q = avalancheCrest(k - x, sink), 4, Math.max(0, h - q)); bx.clip(); }
    for (i = n * c.h - cy; i + sink > 0; i -= c.h) n--;
    for (; i < h; i += c.h, n++) {
      L = Math.round(x + 30 - c.w + LEAN * ((n + 1) * c.h - at) / c.h);
      for (k = 0; k < 2; k++) for (q = L + k * 50 + 96 - b.w; q > -b.w; q -= b.w) sprDraw(bx, 'w06.avbody', f, q + b.ox, i + k * b.h + b.oy + sink, false);
      sprDraw(bx, 'w06.avalanche', f, L + c.ox, i + c.oy + sink, false);
    }
    if (sink) {                                             // the lit edge of the heap; the clip keeps the most of it to the snow itself
      for (k = -((x % 4 + 4) % 4); k < x + 160; k += 4) { q = avalancheCrest(k - x, sink); if (q > -20 && q < h && k < x + 4 + LEAN * (q - sink - at + cy) / c.h) { bx.fillStyle = '#c4e0f4'; bx.fillRect(k, q, 4, 14 + (k - x & 8)); bx.fillStyle = '#f0f8fc'; bx.fillRect(k, q, 4, 6 + (k - x >> 2 & 2)); } }
      bx.restore();
    }
    return;
  }
  thR(W6.white, 0, sink, Math.max(0, x - 40), h);
  // Three layers of tumbling snow, the front one lit: every ball goes over the top and down.
  for (var k = 2; k >= 0; k--)
    for (i = 0; i < 15; i++) {
      var u = ((i * 0.618 + a * (0.42 + k * 0.1) + k * 0.31) % 1 + 1) % 1, y = (i + ((a * 1.6 + k * 0.4) % 1)) / 14 * (h + 80) - 40;
      var r = 26 + ((i * 37 + k * 17) % 5) * 7;
      w6Ball(x - 34 + k * 14 + Math.sin(u * 6.28) * 14 - (k ? 0 : 12), y + sink, r, k === 2 ? 2 : k === 1 ? 1 : 0);
    }
  thR(W6.white, 0, sink, Math.max(0, x - 84), h);
  for (i = 0; i < 12; i++) w6Ball(x - 92 + Math.sin(a * 4 + i * 2.4) * 10, i * (h + 60) / 11 - 20 + sink, 34 + (i * 7 % 3) * 8, 3);
  for (i = 0; i < 9; i++) {                                 // bits of the mountain in it
    var v = ((i * 0.37 + a * 0.5) % 1), yy = ((i * 97) % h) + Math.sin(a * 5 + i) * 18 + sink, xx = x - 30 + Math.sin(v * 6.28) * 34;
    if (i % 3 === 0) { thR(W6.ink, xx - 3, yy - 20, 10, 40); thR('#2f5a45', xx - 1, yy - 18, 6, 36); thR('#5c9078', xx - 1, yy - 18, 2, 36); thR(W6.wood1, xx, yy + 18, 4, 8); }
    else if (i % 3 === 1) { thR(W6.ink, xx - 12, yy - 4, 26, 9); thR(W6.wood2, xx - 10, yy - 2, 22, 5); thR(W6.wood3, xx - 10, yy - 2, 22, 2); }
    else w6Ball(xx + 26, yy, 6, 0);
  }
}

// --- icefall: a frozen waterfall that thaws ----------------------------------
//   s0  0 frozen, 1 cracking, 2 thawing.  v0  px melted, from the bottom
var TH_ICEFALL = thingKind({
  id: 'icefall', name: 'Frozen waterfall', w: 3, h: 10, stretch: 'xy', alters: true,
  tip: 'A wall of ice to kick up. Once he kicks it or pushes against it, it holds for a moment then its foot breaks out, high enough to walk under, and the rest thaws upward at the speed you say. Speed 0: it stays. Whole again when he comes back to a checkpoint. A link starts it too.',
  props: {
    wait: { def: 1.2, min: 0, max: 10, step: 0.1, name: 'Holds for (s)' },
    speed: { def: 3, min: 0, max: 14, step: 0.5, name: 'Thaws (tiles a second)' }
  },
  reset: function (t) {
    t.s0 = 0; t.t0 = 0; t.v0 = 0; t.n0 = 0;
    for (var ty = t.ty; ty < t.ty + t.h / TS; ty++) for (var tx = t.tx; tx < t.tx + t.w / TS; tx++) thingSolid(tx, ty, true);
  },
  respawn: function (t) { if (t.s0 && thingClear(t.x, t.y, t.w, t.h)) t.def.reset(t); },
  signal: function (t, on) { if (on && !t.s0) { t.s0 = 1; thingSfx(t, 'w06.crack'); } },
  step: function (t, dt) {
    if (t.s0 === 0) {
      if (t.num.speed > 0 && !t.link) {
        // A kick sets it off. So does pushing against it for a moment, or he would stand before a shut door and never learn what it is.
        var how = -1, k;
        if (!Duo.on) how = icefallTouch(t); else for (k = 0; k < 2; k++) if (duoIn(k)) { duoUse(k); how = Math.max(how, icefallTouch(t)); }
        if (how < 0) return;
        t.t0 = how === 2 ? 1 : how ? t.t0 + dt : 0;
        if (t.t0 > 0.35) { t.s0 = 1; t.t0 = 0; sfx('w06.crack', P.x, P.y); }
      }
      return;
    }
    t.t0 += dt;
    if (t.s0 === 1) { if (t.t0 >= t.num.wait) { t.s0 = 2; t.v0 = Math.min(t.h, TS * 3); thingSfx(t, 'w06.crack'); } return; }
    if (t.v0 >= t.h) return;
    t.v0 = Math.min(t.h, t.v0 + t.num.speed * TS * dt);
    var rows = Math.floor(t.v0 / TS);
    while (t.n0 < rows) {
      t.n0++;
      var ty = t.ty + t.h / TS - t.n0;
      for (var tx = t.tx; tx < t.tx + t.w / TS; tx++) thingSolid(tx, ty, false);
      sfx(t.n0 & 1 ? 'w06.crack' : 'waterIn', t.x, ty * TS);
      fxChips(t.x + t.w * 0.5, ty * TS + 16, 4, W6.ice2); fxChips(t.x + 6, ty * TS + 16, 2, W6.ice3);
    }
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, h0 = t.h, end = y + t.h - t.n0 * TS, foot = y + t.h, i, a = Things.now;
    var shake = t.s0 === 1 ? (Math.floor(a * 30) & 1) * 2 - 1 : 0, X = x + shake, c, k;
    if ((w === 64 || w === 96) && h0 >= 64 && sprHas('w06.icewall2') && sprHas('w06.icewall3') && sprHas('w06.icewater')) {
      if (t.n0) {                                           // the water that has broken loose: he can see through it
        thR('rgba(44,92,148,0.42)', x, end, w, foot - end);
        for (i = 0; i < w; i += 32) { sprStretchY(bx, 'w06.icewater', Math.floor(a * 14) + (i >> 5), x + i, end, foot - end, 0, 0); sprDraw(bx, 'w06.icesplash', Math.floor(a * 12) + (i >> 5), x + i + 16, foot + 1, false); }
      }
      // Whole, cracked, and cracked with tips that drip where its foot has gone. When all of it is gone, so is the edge he could stand on.
      if (end > y) sprStretchY(bx, w === 64 ? 'w06.icewall2' : 'w06.icewall3', t.n0 ? 2 : t.s0 ? 1 : 0, X - 12, y, end - y + (t.n0 ? 16 : 0), 24, 24);
      else sprStretch(bx, 'w06.icesplash', Math.floor(a * 12), x, y - 6, w, 0, 0);
      return;
    }
    if (t.n0) {                                             // the water that has broken loose: dark, moving, and he can see through it
      thR('rgba(44,92,148,0.42)', x, end, w, foot - end);
      for (i = 2; i < w - 2; i += 6) for (var f = ((a * 420 + i * 31) % 40) | 0, yy = end + f; yy < foot; yy += 40) thR(i % 4 ? W6.ice2 : W6.ice3, x + i, yy, 2, Math.min(16, foot - yy));
      for (i = 0; i < w; i += 10) w6Ball(x + 5 + i, foot - 3 - Math.abs(Math.sin(a * 9 + i)) * 5, 5, 0);
    }
    // The ice: icicles as thick as an arm, frozen together from top to bottom. Each hangs over the one below it at a height of its own, so that
    // nothing runs across like a shelf, and at the sides their tips stand off the wall. Nothing in it moves.
    if (end > y) {
      var lo = Math.max(y, -40), hi = Math.min(end, view.h + 40), r, tip;
      if (hi > lo) thR(W6.ice1, X, lo, w, hi - lo);
      for (i = 0, k = t.tx; i < w && hi > lo; i += c, k++) {
        c = Math.min(10 + (k * 5 % 3) * 4, w - i); if (w - i - c < 8) c = w - i;
        thR(W6.ice0, X + i, lo, 2, hi - lo); thR(k & 1 ? W6.ice2 : '#6cb4d4', X + i + 2, lo, c - 2, hi - lo); thR(W6.ice3, X + i + 2, lo, 2 + (k & 1) * 2, hi - lo); thR(W6.ice1, X + i + c - 3, lo, 3, hi - lo);
        for (r = y + 26 + (k * 37) % 71; r < end - 20; r += 66 + ((k * 13 + (r - y)) % 5) * 9) if (r > -40 && r < view.h + 40) {        // the end of one, and the next comes out from under it
          for (tip = 0; tip < c - 2; tip += 2) thR(W6.ice0, X + i + 2 + tip, r + Math.round((c / 2 - Math.abs(tip + 1 - (c - 2) / 2)) * 1.6), 2, 5);
          thR(W6.ice3, X + i + 4, r - 12, 2, 10); thR(W6.white, X + i + 4, r - 16, 2, 4);
        }
        if (t.n0) thR(W6.ice2, X + i + 3, end, Math.max(2, c - 6), 6 + (k * 5 % 3) * 5);
      }
      thR(W6.ink, X - 2, lo, 2, hi - lo); thR(W6.ink, X + w, lo, 2, hi - lo);
      for (k = 0; k < 2; k++) for (r = y + 20 + k * 31, i = t.tx + k; r < end - 34; r += 44 + (i * 7 % 4) * 11, i++) if (r > -60 && r < view.h + 20)
        for (tip = 0; tip < 26; tip += 2) { c = Math.max(2, Math.round((tip < 6 ? tip / 6 : (26 - tip) / 20) * (5 + i % 3 * 2) / 2) * 2); thR(W6.ink, k ? X + w : X - c - 2, r + tip, c + 2, 2); thR(tip < 8 ? W6.white : W6.ice2, k ? X + w - 2 : X - c, r + tip, c + 2, 2); }
    }
    thR(W6.white, x - 2, y - 2, w + 4, 8); thR(W6.snow, x, y + 6, w, 4); thR(W6.ink, x - 2, y - 4, w + 4, 2);
    if (t.s0 && end > y) for (i = 0; i < 4; i++) {           // cracks run ahead of the thaw
      var qx = x + 8 + (i * 29) % Math.max(8, w - 16), qy = end - 14 - i * 13;
      if (qy > y + 8) { thR(W6.ice0, qx, qy, 2, 10); thR(W6.ice0, qx + 2, qy - 6, 2, 8); thR(W6.ice0, qx - 4, qy + 8, 6, 2); }
    }
  }
});

// Is he at it? -1 no, 0 he only stands there, 1 he pushes, 2 he is on it.
function icefallTouch(t) {
  if (P.x + P.w <= t.x - 3 || P.x >= t.x + t.w + 3 || P.y + P.h <= t.y || P.y >= t.y + t.h) return -1;
  return !P.grounded ? 2 : Input.x * (t.x - P.x) > 0 ? 1 : 0;
}

// --- chair: a chairlift ------------------------------------------------------
var W6_LIFT = ThingKinds[TH_PLATFORM];
var TH_CHAIR = thingKind({
  id: 'chair', name: 'Chairlift chair', w: 3, h: 1, stretch: '',
  tip: 'A chair on a rope: as a moving platform, from where you put it to as many tiles across and down as you say, and back. Place several with different starts for a whole lift.',
  props: {
    dx: { def: 10, min: -80, max: 80, step: 1, name: 'Goes across (tiles)' }, dy: { def: -4, min: -40, max: 40, step: 1, name: 'Goes down (tiles)' },
    speed: { def: 120, min: 20, max: 400, step: 5, name: 'Speed (px/s)' }, wait: { def: 0.8, min: 0, max: 6, step: 0.1, name: 'Waits at each end (s)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' }
  },
  reset: function (t) { W6_LIFT.reset(t); },
  signal: function (t, on) { t.on = on; },
  step: function (t, dt) {
    W6_LIFT.step(t, dt);
    var want = -(t.x - t.px) / Math.max(dt, 0.001) * 0.03 + (t.rider ? 1 : 0);     // it swings back as it sets off
    t.v2 += (want - t.n1) * 40 * dt - t.v2 * 2.2 * dt; t.n1 += t.v2 * dt * 3;
  },
  surface: function (t, s) { return W6_LIFT.surface(t, s); },
  drawBack: function (t, cx, cy) {
    // The chairs of one lift hang on one rope: the first of them draws it.
    for (var i = 0; i < t.i; i++) { var o = Things.a[i]; if (o.kind === TH_CHAIR && !o.gone && o.homeX === t.homeX && o.homeY === t.homeY && o.num.dx === t.num.dx && o.num.dy === t.num.dy) return; }
    var x0 = t.homeX + t.w * 0.5 - cx, y0 = t.homeY - 88 - cy, x1 = x0 + t.num.dx * TS, y1 = y0 + t.num.dy * TS;
    if (x1 < x0) { var q = x0; x0 = x1; x1 = q; q = y0; y0 = y1; y1 = q; }
    x0 -= 40; x1 += 40;
    if (x1 < -8 || x0 > view.w + 8 || Math.max(y0, y1) < -60 || Math.min(y0, y1) > view.h + 60) return;
    var m = t.num.dx ? (y1 - y0) / (x1 - x0 - 80) : 0, off = Math.round(cx), g = sprHas('w06.liftmast') ? 14 * m / Math.sqrt(1 + m * m) : 0, on = g || sprHas('w06.liftmast') ? 20 : 0;
    // it lies on the outer wheel of each mast where its slope touches the rim, and goes level from wheel to wheel
    var a = Math.max(-2, Math.round(x0 + on + g)), end = Math.min(view.w, x1 - on + g);
    for (var x = a, from = a, at = null; x < end + 2; x += 2) {               // the steps of it, each in one piece
      var y = x < end ? Math.round(y0 + (x - x0 - 40) * m) : NaN;
      if (y !== at) { if (at !== null) { thR(W6.ink, from, at - 1, x - from, 4); thR('#585c74', from, at, x - from, 2); } from = x; at = y; }
    }
    for (x = a; x < end; x += 2) if (((x + off) & 7) < 4) thR('#848ca0', x, Math.round(y0 + (x - x0 - 40) * m), 2, 2);
    liftMast(Math.round(x0), Math.round(y0 - 40 * m), cx, cy, m, 1); liftMast(Math.round(x1), Math.round(y1 + 40 * m), cx, cy, m, -1);
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, mid = x + (w >> 1), sw = Math.round(t.n1);
    if (sprHas('w06.chair')) { var c = SPR.clips['w06.chair']; sprDraw(bx, 'w06.chair', 0, mid + c.ox - c.w / 2, y + 24 - c.h + c.oy, false); return; }
    thR(W6.ink, mid - 9, y - 96, 18, 14); thR('#848ca0', mid - 7, y - 94, 14, 10); thR('#b4bcc8', mid - 7, y - 94, 14, 2);
    for (var i = 0; i < 40; i++) { var q = mid + Math.round(sw * i / 40); thR(W6.ink, q - 3, y - 82 + i * 2, 6, 2); thR('#848ca0', q - 1, y - 82 + i * 2, 2, 2); }
    thR(W6.ink, x + 4, y - 34, w - 8, 14); thR(W6.wood2, x + 6, y - 32, w - 12, 10); thR(W6.wood3, x + 6, y - 32, w - 12, 2);     // the back rest
    thR(W6.ink, x + 6, y - 22, 4, 24); thR(W6.ink, x + w - 10, y - 22, 4, 24);
    thR(W6.ink, x, y, w, 14); thR(W6.red, x + 2, y + 2, w - 4, 10); thR('#f07860', x + 2, y + 2, w - 4, 3); thR('#70182c', x + 2, y + 10, w - 4, 2);
    thR(W6.white, x + 2, y, w - 4, 2);
    thR(W6.ink, x + 12, y + 14, 4, 10); thR(W6.ink, x + w - 16, y + 14, 4, 10); thR(W6.ink, x + 12, y + 22, w - 24, 4);
  }
});

// What the rope hangs from: a mast at either end, down to whatever ground is under it, with the wheel the rope goes round.
// m: how steep the rope is, side: 1 if it leaves to the right, -1 to the left. The painted one is as high as it has to be.
function liftMast(x, y, cx, cy, m, side) {
  if (x < -60 || x > view.w + 60) return;
  var tx = Math.floor((x + cx) / TS), ty = Math.max(0, Math.floor((y + cy) / TS)), foot, i;
  while (ty < World.h && !isBlocking(tileAt(tx, ty))) ty++;
  foot = ty * TS - cy;
  if (sprHas('w06.liftmast')) {
    var len = Math.sqrt(1 + m * m), hub = Math.round(y + m * (side * 20 + 14 * m / len) + 14 / len);      // the middle of its wheels, so that the rope runs over them
    thR(W6.ink, x - 20, hub - 16, 40, 4); thR('#585c74', x - 20, hub - 15, 40, 2);
    sprStretchY(bx, 'w06.liftmast', 0, x - 40, hub - 19, Math.round(foot) - hub + 19, 104, 16);
    return;
  }
  foot = Math.min(foot, view.h + 40);
  thR(W6.ink, x - 8, y - 6, 16, foot - y + 6); thR('#585c74', x - 6, y - 6, 12, foot - y + 6); thR('#848ca0', x - 6, y - 6, 4, foot - y + 6);
  for (i = y + 34; i < foot - 20; i += 30) { thR(W6.ink, x - 13, i, 26, 4); thR('#b4bcc8', x - 11, i, 22, 2); }
  thR(W6.ink, x - 16, foot - 10, 32, 10); thR('#585c74', x - 14, foot - 8, 28, 8); thR(W6.white, x - 18, foot - 3, 36, 3);
  for (i = 0; i < 3; i++) thR([W6.ink, '#848ca0', '#38384c'][i], x - [22, 20, 12][i], y - [9, 7, 3][i], [44, 40, 24][i], [22, 18, 10][i]);
  thR(W6.ink, x - 17, y - 14, 34, 32); thR('#848ca0', x - 15, y - 12, 30, 28); thR('#b4bcc8', x - 15, y - 12, 30, 4); thR('#38384c', x - 7, y - 4, 14, 12); thR('#b4bcc8', x - 3, y, 6, 4);
  thR(W6.white, x - 14, y - 17, 28, 5);
}

// --- glide: a plate of ice in a stream ----------------------------------------
var TH_GLIDE = thingKind({
  id: 'glide', name: 'Plate of ice', w: 3, h: 1, stretch: 'x',
  tip: 'A floating plate of ice: slippery, it dips under him, and goes to and fro as a moving platform does.',
  props: {
    dx: { def: 6, min: -60, max: 60, step: 1, name: 'Goes across (tiles)' }, dy: { def: 0, min: -10, max: 10, step: 1, name: 'Goes down (tiles)' },
    speed: { def: 90, min: 20, max: 400, step: 5, name: 'Speed (px/s)' }, wait: { def: 0.5, min: 0, max: 6, step: 0.1, name: 'Waits at each end (s)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' },
    grip: { def: 0.2, min: 0.03, max: 1, step: 0.01, name: 'Grip (1 is ordinary ground)' }
  },
  reset: function (t) { W6_LIFT.reset(t); },
  signal: function (t, on) { t.on = on; },
  step: function (t, dt) {
    W6_LIFT.step(t, dt); platformPut(t);
    t.v2 = approach(t.v2, t.rider ? 6 : 0, 40 * dt);
    t.y += t.v2 + Math.sin(Things.now * 2.4 + t.tx) * 1.5;
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; s.grip = t.num.grip; return true; },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, i;
    var c = SPR.clips['w06.glide'];
    if (c && c.w === w && sprHas('w06.glide')) { sprDraw(bx, 'w06.glide', 0, x + w / 2, y + c.h - 5, false); return; }
    for (i = 0; i < w; i += 2) {
      var e = Math.min(i, w - 2 - i), d = Math.min(18, 8 + e + ((i >> 3) * 5 + t.tx) % 3 * 2);
      thR(W6.white, x + i, y, 2, 4); thR(W6.ice3, x + i, y + 4, 2, 4); thR(W6.ice2, x + i, y + 8, 2, Math.max(0, d - 8)); thR(W6.ice1, x + i, y + d, 2, 4);
      thR(W6.ice0, x + i, y + d + 4, 2, 2); thR(W6.ice0, x + i, y - 2, 2, 2);
      if (e < 2) thR(W6.ice0, x + i, y, 2, d + 4);
      if (i % 34 === 12) { thR(W6.ice1, x + i, y + 6, 2, 8); thR(W6.white, x + i + 4, y + 6, 6, 2); }
    }
  }
});

// --- round: a piste that never ends --------------------------------------------
// Two copies of the same stretch, one after the other: while a boss is up,
// passing this puts him, the boss, the picture and everything in the air one
// stretch back. The two copies must be the same tile for tile, a screen's width
// either side of it, or he will see it.
var TH_ROUND = thingKind({
  id: 'round', name: 'Round again (boss)', w: 1, h: 6, stretch: 'y',
  tip: 'For a boss on the run. While a boss is up and he passes this, everything goes this many tiles back and up, where the same ground must be. Put it on flat ground, a screen before the end of the second copy.',
  props: { back: { def: 60, min: 20, max: 300, step: 1, name: 'Back (tiles)' }, up: { def: 0, min: -60, max: 60, step: 1, name: 'And up (tiles)' } },
  step: function (t, dt) {
    if (World.slipY) World.slipY = approach(World.slipY, 0, Math.max(26, Math.abs(World.slipY) * 0.35) * dt);      // the far hills drift home, too slowly to see
    if (Duo.on ? !roundBoth(t) : P.x < t.x || P.ride || P.hp <= 0 || !bossesUp()) return;
    roundShift(-t.num.back * TS, -t.num.up * TS);
  }
});
// Two of them: when the LAST one has passed. The first is never further on than the picture is wide, and as far as that the second copy goes.
// Also before the fight, when one of them has run on alone while the other one comes by post: else he would be at the end of the run, and the boss not there yet.
function roundBoth(t) {
  if (World.bossDone || duoStopped() || !World.arena && !bossesUp()) return false;
  for (var k = 0; k < 2; k++) if (duoIn(k) && Duo.a[k].P.x < t.x) return false;
  return true;
}
// One of the two, moved. What he stood on has its double there too, and he is on that now.
function roundMan(s, dx, dy) {
  var p = s.P, r = p.ride, i, t;
  p.x += dx; p.y += dy; p.prevX += dx; p.prevY += dy; p.safeX += dx; p.safeY += dy; p.footY += dy; s.gy += dy;
  if (r) for (p.ride = null, i = 0; i < Things.n && !p.ride; i++) { t = Things.a[i]; if (t.def === r.def && t.sf.on && Math.abs(t.x - r.x - dx) < 1 && Math.abs(t.y - r.y - dy) < 1) p.ride = t; }
  for (i = 0; s.up && i < 24 && blockedBox(p.x, p.y, p.w, p.h); i++) p.y -= 4;
}
function roundShift(dx, dy) {
  var i, a, move = function (o) { o.x += dx; o.y += dy; };
  if (Duo.on) {
    for (i = 0; i < 2; i++) roundMan(Duo.a[i], dx, dy);
    a = Duo.box; if (a.on) { move(a); a.py += dy; a.floor += dy; }
    if (typeof DuoCam !== 'undefined') { DuoCam.px += dx; DuoCam.pf += dy; }
  } else { move(P); P.prevX += dx; P.prevY += dy; P.safeX += dx; P.safeY += dy; }
  for (i = 0; i < Foes.n; i++) {
    a = Foes.a[i];
    if (!a.def.boss && !a.summoned || Duo.on && a.def.boss && !a.s1) continue;
    move(a); a.px += dx; a.py += dy; a.ride = null;
    if (a.def.moved) a.def.moved(a, dx, dy);
  }
  for (i = 0; i < Shots.n; i++) move(Shots.a[i]);
  for (i = 0; i < Toss.n; i++) move(Toss.a[i]);
  for (i = 0; i < Nade.n; i++) move(Nade.a[i]);
  for (i = 0; i < Items.n; i++) if (Items.a[i].reward) { a = Items.a[i]; move(a); a.homeY += dy; a.fromX += dx; a.fromY += dy; a.toX += dx; }      // what the boss let go comes round with him
  if (typeof Parts !== 'undefined') for (i = 0; i < Parts.n; i++) move(Parts.a[i]);
  if (typeof Cam !== 'undefined') { Cam.x += dx; Cam.prevX += dx; Cam.ext += dx; Cam.y += dy; Cam.prevY += dy; Cam.gy += dy; }
  World.slipX = (World.slipX || 0) - dx; World.slipY = (World.slipY || 0) - dy;
}
