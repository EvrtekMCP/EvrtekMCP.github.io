'use strict';
// World 10, Return to Sender. The things of Head Office:
//
//   mirrorwall   sends his letters back at the speed they came: a wall to play off. A link takes it away.
//   tape         red tape between two posts: it throws him back softly. A letter cuts it; or over, or under.
//   paternoster  an endless chain of open lifts, one shaft; two side by side go up and down.
//   rubber       a rubber stamp on its head, rubber up: to bounce on
//   turnstile    lets him through one way only, or for as long as its link is on
//   deskbell     the counter's bell: a switch
//   backroom     a room that runs backwards: every few seconds all but he goes back two seconds
//   ruin         a slab of a broken stair in that room: when the clock runs back it gets up again, and he with it
//   littledoor   the last door of the game. Walking in ends the level.
//   cabin, inkcross, backring   not for level files: a lift's cabin, a burning print, the Back-Dater's ring
//
// THE REWIND (rw...) is one history of the last two seconds, for the enemies and the things that can take it, and
// one player of it, for the room and the ring. It never touches the carrier.

var W10 = { ink: '#141c3c', blue: '#26346b', sky: '#7c98d0', line: '#14121e', red: '#c0352f', redD: '#8c2028', redL: '#f07860', party: 0, px: 0, py: 0, gold: '#c9a24a', goldL: '#f8e4a0', goldD: '#6c4c18',
  marble: '#e8e2d2', marbleD: '#a4a4b4', scene: 0 };

function w10Pose(f, cx, cy, clip, frame, dx, dy, flip) {
  return sprDraw(bx, clip, frame, Math.round(f.x - cx) + f.w * 0.5 + (dx || 0), Math.round(f.y - cy) + f.h + (dy || 0), flip === undefined ? f.facing < 0 : flip, f.def.pal);
}
// Two carriers (js/duo.js): fn for him, or for each of the two who is on his feet, with P the one it is asked about.
function w10Each(fn, a, b) {
  if (!Duo.on) { fn(a, b); return; }
  var was = Duo.cur;
  for (var k = 0; k < 2 && !duoStopped(); k++) if (duoIn(k)) { duoUse(k); fn(a, b); }
  if (!duoStopped()) duoUse(duoIn(was) ? was : 1 - was);
}
// Nobody within d px of x, up or down does not matter.
function w10Far(x, d) {
  if (!Duo.on) return Math.abs(x - P.x) > d;
  for (var k = 0; k < 2; k++) if (duoIn(k) && Math.abs(x - Duo.a[k].P.x) <= d) return false;
  return true;
}
// P stands up on a counter, or on the other one's head, and is wanted down here: through it he goes.
function w10Down(foot) {
  if (P.grounded && foot - P.y - P.h > TS * 0.75 && !blockedBox(P.x, P.y + 6, P.w, P.h)) { playerUnride(); P.y += 6; P.grounded = false; }
}
// Where the ground is under (x, y), px, looking no further than `rows` tiles; y itself if there is none.
function w10Floor(x, y, rows) {
  var tx = Math.floor(x / TS), ty = Math.floor(y / TS), s = surfaceBelow(x, y - 2, rows * TS), r;
  for (r = 0; r <= rows; r++) { var v = tileAt(tx, ty + r); if (isBlocking(v) || v === ONEWAY) { r = (ty + r) * TS; return s >= 0 && s < r ? s : r; } }
  return s >= 0 ? s : -1;
}

// --- mirrorwall ---------------------------------------------------------------
// It looks one tick ahead, so the letter turns at the face of it and never gets into the tiles behind.
function mirrorBack(t, m, dt, shot) {
  var L = t.x - 5, R = t.x + t.w + 5, y = m.y + m.vy * dt, nx = m.x + m.vx * dt * 1.05;
  if (y < t.y - 4 || y > t.y + t.h + 4 || !m.vx) return false;
  if (m.vx > 0 ? !(m.x <= L + 14 && nx >= L) : !(m.x >= R - 14 && nx <= R)) return false;
  m.x = m.vx > 0 ? L - 1 : R + 1; m.vx = -m.vx;
  if (!shot) { if (m.vy > 0 && m.vy < 280) { m.vy = -60; if (!m.mir) m.g *= 0.6; } m.life = Math.max(m.life, 1.3); m.spinV = -m.spinV; m.mir++; m.seen.fill(0); }
  t.t0 = 0.2; t.v0 = m.y - t.y;
  sfx('w10.ping', m.x, m.y); fxSpark(m.x, m.y, m.vx > 0 ? 1 : -1, 4, '#fcfaf0');
  return true;
}
function mirrorCells(t) {
  if (!t.num.solid) return;
  for (var r = 0; r < t.h / TS; r++) for (var c = 0; c < t.w / TS; c++) thingSolid(t.tx + c, t.ty + r, !t.on);
}
var TH_MIRRORWALL = thingKind({
  id: 'mirrorwall', name: 'Mirror wall', w: 1, h: 3, stretch: 'y',
  tip: 'Polished steel. A letter comes straight back at the same speed and hits what stands behind him. With a link it is gone while the link is on.',
  props: { solid: { def: 1, min: 0, max: 1, step: 1, name: 'He cannot walk through it (0 or 1)' } },
  reset: function (t) { mirrorCells(t); },
  signal: function (t, on) {
    if (t.on === on) return;
    if (!on && t.num.solid && !thingClear(t.x, t.y, t.w, t.h)) { t.s1 = 1; return; }
    t.on = on; t.s1 = 0; mirrorCells(t); thingSfx(t, 'w10.slide');
  },
  step: function (t, dt) {
    if (t.t0 > 0) t.t0 -= dt;
    if (t.s1) t.def.signal(t, false);                    // somebody stood in it: as soon as he is out
    t.v1 = approach(t.v1, t.on ? 1 : 0, dt * 5);
    if (t.on) return;
    var i, m;
    for (i = 0; i < Toss.n; i++) { m = Toss.a[i]; if (m.k !== 'heavy' && m.mir < 5) mirrorBack(t, m, dt, false); }
    for (i = 0; i < Shots.n; i++) { m = Shots.a[i]; if (m.kind === 0 && !m.o.thru && !m.sent) mirrorBack(t, m, dt, true); }
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx) + t.w * 0.5, y = Math.round(t.y - cy), gone = t.v1 > 0.5, dn = Math.round((t.h - 8) * t.v1), g;
    if (sprHas('w10.mirrorwall')) {                      // the frame stands, its glass goes down into the sill: with a link it is an open doorway
      if (dn < t.h - 10) { bx.save(); bx.beginPath(); bx.rect(x - 20, y, 40, t.h - 10); bx.clip(); sprStretchY(bx, 'w10.mirrorwall', 2, x - 20, y + 4 + dn, t.h - 4, 12, 12); bx.restore(); }
      sprStretchY(bx, 'w10.mirrorwall', gone ? 1 : 0, x - 20, y - 6, t.h + 6, 12, 12);
    } else thBox(x - 20, y - 6, 40, t.h + 6, gone ? '#5b5f73' : '#bcc0cc', '#fcfaf0', '#8c90a4');
    if (!gone) {                                         // a streak of light goes up it now and then, so it reads as a mirror
      g = (Things.now * 90 + t.tx * 37) % (t.h + 260);
      if (g < t.h - 34 - dn) { bx.fillStyle = '#ffffff'; for (var i = 0; i < 6; i++) { bx.globalAlpha = i & 1 ? 0.45 : 0.8; bx.fillRect(x - 10 + i * 3, y + t.h - g - 14 - i * 3, 3, 9); } bx.globalAlpha = 1; }
    }
    if (t.t0 > 0) { bx.globalAlpha = Math.min(1, t.t0 * 6); sprDraw(bx, 'w10.mirrorwall', 3, x, y + Math.round(t.v0) + 80, false); bx.globalAlpha = 1; }
  }
});

// --- tape -----------------------------------------------------------------------
// s0 0 tight, 1 cut. s1 which side he is on (of two, the first one), s2 the second one. v0, v1 how far it bulges and how fast. n1 how far the posts go on down to the floor.
function tapeCut(t, x, y) {
  if (t.s0) return;
  t.s0 = 1; t.t0 = 0; sfx('w10.snip', t.x + 16, t.y + t.h * 0.5);
  fxChips(x, y, 6, W10.red); fxPaper(x, y, 0, 5, W10.redL); feelHit(0.12, x, y);
  if (t.link) thingSignal(t.link, true);
}
function tapeSide(p, t, was) { return p.x + p.w <= t.x + 8 ? -1 : p.x >= t.x + 24 ? 1 : was; }
var TH_TAPE = thingKind({
  id: 'tape', name: 'Red tape', w: 1, h: 3, stretch: 'y',
  tip: 'Red tape between two posts. It throws him back; a letter or a blast cuts it. Three high he can jump it. Hang it two tiles off the floor and he can slide under.',
  props: { back: { def: 0, min: 0, max: 30, step: 0.5, name: 'Tied again after (s, 0 is never)' } },
  reset: function (t) { var f = w10Floor(t.x + 16, t.y + t.h, 5); t.n1 = f > t.y + t.h ? f - t.y - t.h : 0; },
  respawn: function (t) { t.s0 = 0; t.t0 = 0; },
  step: function (t, dt) {
    t.t0 += dt; if (t.t1 > 0) t.t1 -= dt;
    t.v1 += (-t.v0 * 900 - t.v1 * 16) * dt; t.v0 += t.v1 * dt;
    if (Duo.on) { t.s1 = tapeSide(Duo.a[0].P, t, t.s1); t.s2 = tapeSide(Duo.a[1].P, t, t.s2); }
    else t.s1 = tapeSide(P, t, t.s1);
    if (t.s0 && t.num.back && t.t0 > t.num.back && thingClear(t.x, t.y, t.w, t.h)) { t.s0 = 0; t.t0 = 0; t.v1 = 260; thingSfx(t, 'w10.twang'); }
  },
  zone: function (t) {
    if (t.s0 || P.x + P.w <= t.x + 8 || P.x >= t.x + 24) return;
    var side = (Duo.on && Duo.cur ? t.s2 : t.s1) || (P.vx > 0 ? -1 : 1), x = side < 0 ? t.x + 8 - P.w : t.x + 24, v = Math.abs(P.vx);
    if (!blockedBox(x, P.y, P.w, P.h)) P.x = x;
    if (P.vx * side <= 0) { P.vx = side * Math.min(260, 60 + v * 0.55); P.runCap = 0; }
    if (v > 60 && t.t1 <= 0) { t.t1 = 0.25; t.v1 = -side * Math.min(520, 160 + v); thingSfx(t, 'w10.twang'); fxDust(P.x + P.w * 0.5, P.y + P.h, side, 3); }
  },
  mail: function (t, m) { if (t.s0) return false; tapeCut(t, m.x, m.y); return true; },
  blast: function (t) { tapeCut(t, t.x + 16, t.y + t.h * 0.5); },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx) + 16, y = Math.round(t.y - cy), fr = !t.s0 ? 0 : t.t0 < 0.22 ? 1 : 2, i, b = Math.round(t.v0), k, up, clip = t.h % 96 === 0 ? 'w10.redtape' : t.h === 160 ? 'w10.redtape5' : '';
    var again = t.s0 && t.num.back && t.num.back - t.t0 < 0.7 && ((t.t0 * 14) & 1);
    if (again) fr = 0;
    up = isBlocking(tileAt(t.tx, t.ty - 1)) ? 1 : 0;     // the posts go up to the ceiling where there is one, and down to the floor
    if (clip && sprHas(clip) && sprStretchY(bx, 'w10.tapepost', up, x - 36, y - 10, t.h + 10 + t.n1, 16, 14)) {
      k = fr ? fr + 6 : b < -13 ? 1 : b < -7 ? 2 : b < -2 ? 3 : b < 3 ? 0 : b < 8 ? 4 : b < 14 ? 5 : 6;                 // how far it is leant on: seven pictures
      for (i = SPR.clips[clip].h; i <= t.h; i += SPR.clips[clip].h) sprDraw(bx, clip, k, x, y + i, false);
      return;
    }
    if (t.n1 > 0) for (i = -1; i <= 1; i += 2) { thR(W10.line, x + i * 16 - 3, y + t.h, 6, t.n1); thR(W10.gold, x + i * 16 - 1, y + t.h, 3, t.n1); }
    tapeCode(t, x, y, fr);
    for (i = -1; i <= 1; i += 2) { thR(W10.line, x + i * 16 - 5, y - 8, 10, 8); thR(W10.goldL, x + i * 16 - 3, y - 6, 6, 4); }
  }
});
// The same barrier in code, for heights the sheets do not have.
function tapeCode(t, x, y, fr) {
  var i, n = Math.max(1, Math.round(t.h / 64)), seg = t.h / n, k, q, b = Math.round(t.v0), u;
  if (fr < 2) for (k = 0; k < n; k++) for (i = 0; i < 2; i++) for (u = 0; u <= 1; u += 0.0625) {
    if (fr === 1 && u > 0.3 && u < 0.7) continue;
    q = Math.sin((k + u) / n * Math.PI) * b;
    var px = x + Math.round((i ? 1 - u * 2 : u * 2 - 1) * 14 + q), py = y + Math.round((k + u) * seg);
    thR(W10.line, px - 7, py - 4, 14, 8); thR(i ? W10.redD : W10.red, px - 5, py - 4, 10, 8); thR(W10.redL, px - 5, py - 4, 2, 8);
  }
  for (i = -1; i <= 1; i += 2) { thR(W10.line, x + i * 16 - 3, y, 6, t.h); thR(W10.gold, x + i * 16 - 1, y, 3, t.h); }
}

// --- paternoster ---------------------------------------------------------------
var CABIN_H = 128, CABIN_FLOOR = 12;
var TH_PATERNOSTER = thingKind({
  id: 'paternoster', name: 'Paternoster', w: 4, h: 12, stretch: 'y',
  tip: 'An endless chain of open lifts. Stretch the shaft from the lowest floor to a tile above the highest one. Minus is down. It never stops: step in, step out.',
  props: {
    speed: { def: 90, min: -260, max: 260, step: 10, name: 'Speed (px/s, minus is down)' },
    gap: { def: 5, min: 4.5, max: 12, step: 0.5, name: 'From one floor to the next (tiles)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' }
  },
  reset: function (t) {
    var g = t.num.gap * TS, n = Math.ceil((t.h + CABIN_H) / g), i, q;
    t.n0 = n; t.n1 = g; t.v0 = t.num.phase * g; t.v1 = t.num.speed;
    for (i = 0; i < n; i++) { q = thingSpawn(TH_CABIN, t.x + (t.w - 112) * 0.5, t.y, 112); if (!q) break; q.s0 = t.i; q.s1 = i; cabinAt(q, t); q.px = q.x; q.py = q.y; }
  },
  signal: function (t, on) { t.on = on; },
  step: function (t, dt) { t.v1 = approach(t.v1, t.on ? -t.num.speed : t.num.speed, 300 * dt); t.v0 += t.v1 * dt; },
  drawBack: function (t, cx, cy) {
    var x = Math.round(t.homeX - cx), y = Math.round(t.homeY - cy), i, a = Math.floor(t.v0 / 4) * 4;
    if (x > view.w + 40 || x + t.w < -40) return;
    var y0 = Math.max(-8, y), y1 = Math.min(view.h + 8, y + t.h); if (y1 <= y0) return;
    if (sprHas('w10.liftshaft')) {                       // the wall stands, the two chains run with the cabins
      sprStretchY(bx, 'w10.liftshaft', 0, x, y, t.h, 0, 0);
      bx.save(); bx.beginPath(); bx.rect(x, y0, t.w, y1 - y0); bx.clip();
      i = Math.round(t.v0) % 128; if (i < 0) i += 128;
      sprStretchY(bx, 'w10.liftshaft', 1, x, y - i, t.h + 128, 0, 0); bx.restore(); return;
    }
    thR('#0c1024', x, y0, t.w, y1 - y0); thR('#1c264e', x + 8, y0, t.w - 16, y1 - y0);
    for (i = ((-a % 16) + 16) % 16 + y; i < y1; i += 16) if (i > y0 - 10) { thR('#40486c', x + t.w / 2 - 2, i, 4, 10); }         // the chain
    for (i = 0; i < 2; i++) { var rx = i ? x + t.w - 8 : x; thR(W10.line, rx, y0, 8, y1 - y0); thR(W10.gold, rx + 2, y0, 4, y1 - y0); thR(W10.goldL, rx + 2, y0, 1, y1 - y0); }
  },
  draw: function (t, cx, cy) {                           // the beams it comes out from and goes in under
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), f = y + t.h, k;
    if (sprDraw(bx, 'w10.liftends', 2, x + t.w / 2, f + 2, false)) { sprDraw(bx, 'w10.liftends', t.v1 >= 0 ? 0 : 1, x + t.w / 2, y + 20, false); return; }
    // Both ends of the shaft lie in the dark, and at the foot there is a sill with a slot behind it: a cabin goes down through the floor, it
    // does not sink into it.
    bx.fillStyle = '#080a18';
    for (k = 0; k < 3; k++) { bx.globalAlpha = 0.26; bx.fillRect(x + 8, f - 22 - k * 14, t.w - 16, 12 + k * 14); bx.fillRect(x + 8, y + 4, t.w - 16, 8 + k * 10); }
    bx.globalAlpha = 1;
    thR('#080a18', x + 8, f - 14, t.w - 16, 4);
    thBox(x - 6, f - 12, t.w + 12, 14, W10.marble, '#fcfaf0', W10.marbleD); thR(W10.gold, x - 4, f - 10, t.w + 8, 2);
    for (k = 0; k < 9; k++) thR(W10.marbleD, x + 6 + k * 14, f - 6, 6, 2);
    thBox(x - 6, y - 12, t.w + 12, 16, W10.marble, '#fcfaf0', W10.marbleD); thR(W10.gold, x - 4, y - 4, t.w + 8, 2);
    var mx = x + t.w / 2, up = t.v1 >= 0; bx.fillStyle = W10.red;                        // which way it goes
    for (var i = 0; i < 4; i++) bx.fillRect(mx - 1 - i * 2, up ? y - 10 + i * 2 : y - 4 - i * 2, 2 + i * 4, 2);
  }
});
function cabinAt(q, t) {
  var L = t.n0 * t.n1, pos = (((q.s1 * t.n1 + t.v0) % L) + L) % L;
  q.x = t.x + (t.w - 112) * 0.5; q.y = t.y + t.h - pos;
}
var TH_CABIN = thingKind({
  id: 'cabin', name: 'Cabin', w: 3, h: 4, own: true, behind: true,
  step: function (q) { var t = Things.a[q.s0]; if (t.def.id !== 'paternoster') { q.gone = true; return; } cabinAt(q, t); },
  surface: function (q, s) {
    var t = Things.a[q.s0], y = q.y + CABIN_H - CABIN_FLOOR;
    if (y < t.y + 12 || y > t.y + t.h + 4) return false;
    s.x0 = q.x + 6; s.x1 = q.x + q.w - 6; s.y0 = s.y1 = y; s.vx = 0;
    return true;
  },
  draw: function (q, cx, cy) {
    var t = Things.a[q.s0], x = Math.round(q.x - cx), y = Math.round(q.y - cy), top = Math.round(t.y - cy), bot = top + t.h;
    if (y > bot || y + CABIN_H < top) return;
    bx.save(); bx.beginPath(); bx.rect(x - 8, top, q.w + 16, t.h); bx.clip();
    if (!sprDraw(bx, 'w10.paternoster', 0, x + q.w / 2, y + CABIN_H, false)) { thBox(x, y, q.w, CABIN_H, '#5c3030', '#8c5040', '#341c20'); thR('#24161a', x + 8, y + 10, q.w - 16, CABIN_H - 24); thR('#f8b440', x + q.w / 2 - 8, y + 12, 16, 8); }
    bx.restore();
  }
});

// --- rubber, turnstile, deskbell -------------------------------------------------
var TH_RUBBER = thingKind({
  id: 'rubber', name: 'Rubber stamp', w: 3, h: 2, stretch: '',
  tip: 'A giant rubber stamp on its head, rubber up. Throws up whatever lands on it, a quarter faster while jump is held.',
  props: { rise: { def: 6, min: 2, max: 20, step: 0.5, name: 'Throws this high (tiles)' } },
  step: function (t, dt) { if (t.t0 > 0) t.t0 -= dt; },
  surface: function (t, s) { s.x0 = t.x + 2; s.x1 = t.x + t.w - 2; s.y0 = s.y1 = t.y + 14; s.vx = s.vy = 0; s.bounce = Math.sqrt(2 * TUNE.gravity * t.num.rise * TS); return true; },
  land: function (t) { t.t0 = 0.2; thingSfx(t, 'w10.boing'); fxDust(t.x + 48, t.y + t.h, 1, 4); fxDust(t.x + 48, t.y + t.h, -1, 4); },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy) + t.h;
    if (!sprDraw(bx, 'w10.rubber', t.t0 > 0.05 ? 1 : 0, x + t.w / 2, y, false)) { thBox(x, y - 48, 28, 48, '#5c3030', '#8c5040', '#341c20'); thBox(x + 26, y - 34, 34, 16, '#8c5040', '#b87c58', '#341c20'); thBox(x + 56, y - 50, 40, 50, W10.red, W10.redL, W10.redD); }
  }
});

function stileWants(t) {
  var c = P.x + P.w * 0.5, d = (t.x + 16 - c) * t.num.dir, near = P.y < t.y + t.h && P.y + P.h > t.y;
  if (t.num.dir !== 0 && near && d > -(16 + P.w * 0.5) && d < TS * 1.9 && P.vx * t.num.dir >= -20) t.s1 = 1;
}
function stileCells(t) { for (var r = 0; r < t.h / TS; r++) thingSolid(t.tx, t.ty + r, !t.s0); }
var TH_TURNSTILE = thingKind({
  id: 'turnstile', name: 'Turnstile', w: 1, h: 4, stretch: '',
  tip: 'A gold gate that turns one way only: he goes through and cannot come back. With a link it stands open for as long as that is on, both ways.',
  props: { dir: { def: 1, min: -1, max: 1, step: 1, name: 'Lets him through to the right 1, left -1, no 0' } },
  reset: function (t) { t.s0 = 0; stileCells(t); },
  signal: function (t, on) { t.on = on; },
  step: function (t, dt) {
    if (t.t0 > 0) t.t0 -= dt;
    t.s1 = 0; w10Each(stileWants, t);
    var want = t.on || t.s1 ? 1 : 0;
    if (want === t.s0 || (!want && !thingClear(t.x, t.y, t.w, t.h))) return;
    t.s0 = want; t.t0 = 0.12; stileCells(t); thingSfx(t, 'w10.stile');
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy) + t.h, fr = t.t0 > 0 ? 1 : t.s0 ? 2 : 0, flip = t.num.dir < 0;
    if (!sprDraw(bx, 'w10.gate10', fr, x + (flip ? 6 : 26), y, flip)) { thBox(x + 2, y - t.h, 12, t.h, W10.gold, W10.goldL, W10.goldD); if (!t.s0) for (var i = 0; i < 4; i++) thBox(x + 10, y - t.h + 14 + i * 26, 40, 8, W10.gold, W10.goldL, W10.goldD); }
  }
});

var TH_DESKBELL = thingKind((function () {
  var s = ThingKinds[TH_SWITCH], o = {}, k;
  for (k in s) o[k] = s[k];
  o.id = 'deskbell'; o.name = 'Counter bell'; o.w = 1; o.h = 1; delete o.kind;
  o.tip = 'The bell on a counter. A letter, a blast or a landing rings it, and everything with its link number hears it. With a flap in the slot over it, a letter on its way out pushes through; one that comes back rings it.';
  o.props = { secs: s.props.secs, flip: s.props.flip, back: { def: 0, min: 0, max: 1, step: 1, name: 'A flap in the slot over it: only a letter that comes back (from the right) rings it (0 or 1)' } };
  // The flap is as high as the slot, so every kind of mail that comes back strikes it, flat or falling. A parcel, the tube's blast and
  // registered mail (too heavy to reach the mirror) never come back: those ring it on the way out, or he would stand there for good with the wrong mail in his bag.
  function passes(m) { return m.vx > 0 && m.k !== 'heavy' && m.k !== 'tube' && m.k !== 'registered'; }
  o.mail = function (t, m) { return t.num.back && passes(m) ? false : s.mail(t, m); };
  o.step = function (t, dt) {
    s.step(t, dt); if (!t.num.back) return;
    if (t.s0 > 0) t.s0 = Math.max(0, t.s0 - dt * 4);          // s0: how far the flap stands open
    for (var i = 0, m, w; i < Toss.n; i++) {
      m = Toss.a[i]; w = Math.abs(m.vx) * dt;
      if (m.x + w < t.x || m.x - w > t.x + t.w || m.y < t.y - TS - 6 || m.y > t.y + t.h) continue;
      if (passes(m)) t.s0 = 1; else if (!t.on && t.t1 <= 0) switchHit(t);
    }
  };
  o.draw = function (t, cx, cy) {
    var x = Math.round(t.x - cx) + 16, y = Math.round(t.y - cy) + t.h, i, r, blink = t.on && t.t0 > 0 && t.t0 < 2 && (t.t0 * (t.t0 < 1 ? 8 : 4) & 1);
    if (!sprDraw(bx, 'w10.bell', t.t1 > 0 ? 1 : 0, x + (t.t1 > 0.25 ? ((t.t1 * 60) & 1) * 2 - 1 : 0), y, false)) { thBox(x - 14, y - 8, 28, 8, W10.goldD, W10.gold, W10.line); thBox(x - 11, y - 22, 22, 16, W10.gold, W10.goldL, W10.goldD); }
    if (t.num.back) { r = Math.round(t.s0 * 11) * 2; for (i = 0; i < 5; i++) thBox(x + 6 + Math.round(r * i / 10) * 2, y - 64 + i * 6 - Math.round(r * i / 30) * 2, 6, 8, W10.gold, W10.goldL, W10.goldD); thR(W10.line, x + 4, y - 66, 10, 4); }
    thR(W10.line, x - 4, y - 7, 8, 6); thR(t.on && !blink ? '#8ff0a0' : '#e2564e', x - 2, y - 5, 4, 3);
    if (t.t1 > 0.1) { r = Math.round((0.45 - t.t1) * 40) * 2 + 20; bx.fillStyle = W10.goldL; for (i = -1; i <= 1; i += 2) { bx.fillRect(x + i * r - 1, y - 30, 2, 12); bx.fillRect(x + i * (r - 5) - 1, y - 36, 2, 6); } }
    if (t.on && t.num.secs > 0 && t.t0 > 0) { thR(W10.line, x - 16, y + 2, 32, 5); thR('#8ff0a0', x - 14, y + 3, Math.ceil(28 * Math.min(1, t.t0 / t.num.secs)), 3); }
  };
  return o;
})());

// --- the burning print (the Denied Stamp and Head Office) -------------------------
var TH_INKCROSS = thingKind({
  id: 'inkcross', name: 'Burning print', w: 2, h: 1, own: true, hurts: true,
  props: { secs: { def: 3, min: 0.2, max: 9, step: 0.1, name: 'Burns for (s)' }, dmg: { def: 10, min: 0, max: 50, step: 1, name: 'Hurts (HP)' } },
  respawn: function (t) { t.gone = true; },
  step: function (t, dt) { t.t0 += dt; if (t.t0 >= t.num.secs) t.gone = true; },
  zone: function (t) {
    if (t.t0 > t.num.secs - 0.35 || P.y + P.h < t.y + t.h - 13 || P.x + P.w < t.x + 8 || P.x > t.x + t.w - 8) return;
    playerHurt(t.num.dmg, P.x + P.w * 0.5 < t.x + t.w * 0.5 ? -1 : 1);
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy) + t.h, w = t.w, left = t.num.secs - t.t0, i, u, hot = left > 0.35, n = Math.round(w / 8);
    if (left < 0.8 && (Math.floor(left * 16) & 1)) return;
    var h = 12;                                          // the cross, lying down
    for (u = 0; u < w; u += 4) {
      i = u / w; thR(W10.redD, x + u, y - Math.round(h * i) - 3, 8, 5); thR(W10.redD, x + u, y - Math.round(h * (1 - i)) - 3, 8, 5);
    }
    for (u = 0; u < w; u += 4) { i = u / w; thR(hot ? '#f04838' : W10.redD, x + u, y - Math.round(h * i) - 2, 6, 3); thR(hot ? '#f04838' : W10.redD, x + u, y - Math.round(h * (1 - i)) - 2, 6, 3); }
    if (hot) for (i = 0; i < n; i++) {                    // little flames, each on its own beat
      u = 5 + Math.round(6 * Math.abs(Math.sin(t.t0 * 9 + i * 2.1)));
      thR('#c0352f', x + i * 8, y - h - u + 6, 6, u + 2); thR('#f8b440', x + i * 8 + 1, y - h - u + 9, 4, Math.max(1, u - 2)); thR('#ffe8a0', x + i * 8 + 2, y - h + 5, 2, 3);
    }
  }
});
function inkCross(x, foot, w, secs, dmg) {
  var t = thingSpawn(TH_INKCROSS, x - w * 0.5, foot - TS, w, { secs: secs, dmg: dmg });
  if (t) { sfx('w10.fizz', x, foot); fxDust(x, foot, 1, 4, W10.redL); fxDust(x, foot, -1, 4, W10.redL); }
  return t;
}

// ---------------------------------------------------------------------------
// THE REWIND
// ---------------------------------------------------------------------------
var RW_N = 72, RW_F = 6, RW_T = 15, RW_RATE = 30;       // samples kept, numbers per enemy and per thing, samples a second
var RW = { n: 0, at: -1, half: 0, foe: null, th: null, inF: null, inT: null, run: null, from: 0, t0: 0 };
// Things whose own fields are all there is to them: put those back and the thing is back. (A door also has tiles: not here.)
var RW_KINDS = { platform: 1, crumble: 1, tape: 1, cabin: 1, paternoster: 1, inkcross: 1, gondola: 1, press: 1 };

// Every kind that wants a rewind calls this each tick; the first one to ask does the work.
function rwTick() {
  if (RW.at === Things.now) return;
  if (Things.now < RW.at || Things.now > RW.at + 0.5) { RW.n = RW.half = 0; RW.run = null; }
  RW.at = Things.now;
  if (RW.run) { if (Things.now - RW.t0 < 3) return; rwEnd(RW.run); }      // it does not write while it is reading
  if ((RW.half ^= 1)) return;
  if (!RW.foe) { RW.foe = new Float32Array(RW_N * FOE_MAX * RW_F); RW.th = new Float32Array(RW_N * THING_MAX * RW_T); RW.inF = new Uint8Array(FOE_MAX); RW.inT = new Uint8Array(THING_MAX); }
  var s = RW.n % RW_N, a = RW.foe, i, o, f, t;
  for (i = 0; i < Foes.n; i++) { f = Foes.a[i]; o = (s * FOE_MAX + i) * RW_F; a[o] = f.x; a[o + 1] = f.y; a[o + 2] = f.alive ? f.hp : 0; a[o + 3] = f.facing; a[o + 4] = f.kind; a[o + 5] = f.homeX; }
  for (; i < FOE_MAX; i++) RW.foe[(s * FOE_MAX + i) * RW_F + 4] = -1;
  a = RW.th;
  for (i = 0; i < Things.n; i++) {
    t = Things.a[i]; o = (s * THING_MAX + i) * RW_T;
    if (!RW_KINDS[t.def.id]) { a[o + 14] = -1; continue; }      // or what stood in this place before would still be on record, and the next one in it would be sent back to there
    a[o] = t.x; a[o + 1] = t.y; a[o + 2] = t.on ? 1 : 0; a[o + 3] = t.s0; a[o + 4] = t.s1; a[o + 5] = t.s2; a[o + 6] = t.t0; a[o + 7] = t.t1; a[o + 8] = t.t2;
    a[o + 9] = t.n0; a[o + 10] = t.n1; a[o + 11] = t.v0; a[o + 12] = t.v1; a[o + 13] = t.v2; a[o + 14] = t.gone ? -1 : t.kind;
  }
  for (; i < THING_MAX; i++) a[(s * THING_MAX + i) * RW_T + 14] = -1;
  RW.n++;
}

// Begin one. `inside(x, y)` says what it reaches; `who` keeps running it with rwPlay. False when one is running already.
function rwBegin(who, inside) {
  if (RW.run || RW.n < 4) return false;
  RW.run = who; RW.t0 = Things.now; RW.from = RW.n - 1;
  var i, f, t, o, m;
  for (i = 0; i < FOE_MAX; i++) {
    f = Foes.a[i]; o = ((RW.from % RW_N) * FOE_MAX + i) * RW_F;
    RW.inF[i] = i < Foes.n && !f.def.boss && RW.foe[o + 4] === f.kind && inside(f.x + f.w * 0.5, f.y + f.h * 0.5) ? 1 : 0;
  }
  for (i = 0; i < THING_MAX; i++) { t = Things.a[i]; RW.inT[i] = i < Things.n && RW_KINDS[t.def.id] && inside(t.x + t.w * 0.5, t.y + Math.min(t.h, 128) * 0.5) ? 1 : 0; }
  for (i = 0; i < Things.n; i++) if (RW.inT[i] && Things.a[i].def.id === 'cabin') RW.inT[Things.a[i].s0] = 1;       // a lift goes back whole
  for (i = 0; i < Things.n; i++) if (Things.a[i].def.id === 'cabin') RW.inT[i] = RW.inT[Things.a[i].s0];
  for (i = 0; i < Toss.n; i++) { m = Toss.a[i]; if (inside(m.x, m.y)) { m.vx = -m.vx; m.vy = -m.vy; m.g = -m.g; m.life = Math.min(m.life, 0.7); m.seen.fill(0); } }
  for (i = 0; i < Shots.n; i++) { m = Shots.a[i]; if (!m.sent && inside(m.x, m.y)) { m.vx = -m.vx; m.vy = -m.vy; } }
  return true;
}
// k from 0 to 1: that far back into `secs` seconds. rwEnd lets go of everything.
function rwPlay(k, secs) {
  var back = Math.min(k * secs * RW_RATE, Math.min(RW.from, RW_N - 6)), at = RW.from - back, a = Math.floor(at), u = at - a, s = a % RW_N, s1 = Math.min(a + 1, RW.from) % RW_N, i, f, t, o, p;
  for (i = 0; i < Foes.n; i++) {
    if (!RW.inF[i]) continue;
    f = Foes.a[i]; o = (s * FOE_MAX + i) * RW_F; p = (s1 * FOE_MAX + i) * RW_F;
    var A = RW.foe;
    if (A[o + 4] !== f.kind || Math.abs(A[o + 5] - f.homeX) > 2) { RW.inF[i] = 0; f.holdT = 0; continue; }
    if (!f.alive) {
      if (A[o + 2] <= 0) continue;                       // not yet: he was still down then
      var hp = A[o + 2], bad = f.summoned;
      f.alive = true; foeScratch(f); f.hurtT = 0; if (f.def.revive) f.def.revive(f); f.hp = hp; f.awake = f.seen = true; f.summoned = bad; f.forgetT = TUNE.dogForget;
      fxCloud(f.x + f.w * 0.5, f.y + f.h, 1, 3, W10.sky); fxStar(f.x + f.w * 0.5, f.y + f.h * 0.4, 4, '#bfe0ff');
    }
    f.hp = Math.max(f.hp, A[o + 2]);
    f.x = A[o] + (A[p] - A[o]) * u; f.y = A[o + 1] + (A[p + 1] - A[o + 1]) * u; f.facing = A[o + 3] < 0 ? -1 : 1;
    f.vx = f.vy = 0; f.holdT = 0.05; f.safeT = 0.15; f.grounded = false; f.ride = null;
  }
  for (i = 0; i < Things.n; i++) {
    if (!RW.inT[i]) continue;
    t = Things.a[i]; o = (s * THING_MAX + i) * RW_T; p = (s1 * THING_MAX + i) * RW_T; A = RW.th;
    if (A[o + 14] !== t.kind) { RW.inT[i] = 0; t.held = false; continue; }
    t.held = true; if (t.gone) t.gone = false;
    var far = Math.abs(A[p] - A[o]) + Math.abs(A[p + 1] - A[o + 1]) > TS ? 0 : u;
    t.x = A[o] + (A[p] - A[o]) * far; t.y = A[o + 1] + (A[p + 1] - A[o + 1]) * far;
    t.on = A[o + 2] > 0; t.s0 = A[o + 3]; t.s1 = A[o + 4]; t.s2 = A[o + 5]; t.t0 = A[o + 6]; t.t1 = A[o + 7]; t.t2 = A[o + 8]; t.n0 = A[o + 9]; t.n1 = A[o + 10]; t.v0 = A[o + 11]; t.v1 = A[o + 12]; t.v2 = A[o + 13];
  }
}
function rwEnd(who) {
  if (RW.run !== who) return;
  RW.run = null;
  for (var i = 0; i < Foes.n; i++) if (RW.inF[i]) Foes.a[i].holdT = 0;
  for (i = 0; i < Things.n; i++) if (RW.inT[i]) Things.a[i].held = false;
}

// A clock with two hands and no numbers, in code: a is where the long one points, turns.
function w10Clock(x, y, r, a, face, hand) {
  bx.fillStyle = W10.line; bx.beginPath(); bx.arc(x, y, r + 5, 0, 7); bx.fill();
  bx.fillStyle = W10.gold; bx.beginPath(); bx.arc(x, y, r + 3, 0, 7); bx.fill();
  bx.fillStyle = face; bx.beginPath(); bx.arc(x, y, r - 2, 0, 7); bx.fill();
  for (var i = 0; i < 12; i++) thR(W10.goldD, Math.round(x + Math.cos(i * Math.PI / 6) * (r - 8)) - 1, Math.round(y + Math.sin(i * Math.PI / 6) * (r - 8)) - 1, 3, 3);
  bx.strokeStyle = hand; bx.lineCap = 'round';
  bx.lineWidth = Math.max(3, r * 0.09); bx.beginPath(); bx.moveTo(x, y); bx.lineTo(x + Math.sin(a * 6.2832) * r * 0.74, y - Math.cos(a * 6.2832) * r * 0.74); bx.stroke();
  bx.lineWidth = Math.max(4, r * 0.13); bx.beginPath(); bx.moveTo(x, y); bx.lineTo(x + Math.sin(a * 0.5236) * r * 0.46, y - Math.cos(a * 0.5236) * r * 0.46); bx.stroke();
  bx.lineCap = 'butt';
}

// A hand of the painted one: k 'm' the long one, 'h' the short one, 'r' the long one when it is about to happen; at is which of the 60 minutes.
function w10Hand(k, x, y, at) {
  at = ((Math.round(at) % 60) + 60) % 60;
  var q = Math.floor(at / 15);
  return sprDraw(bx, 'w10.hand' + k + q, at % 15, x + (q < 2 ? 24 : -24), y + (q === 0 || q === 3 ? 12 : 60), false);
}

// --- backroom ------------------------------------------------------------------
// s0 0 forward, 1 backward. t0 the clock of that. v0 where the hand is.
var ROOM_TELL = 1.0, ROOM_BACK = 1.2;                    // a second of ticking; the two seconds go back in this much
var RoomIn = null;
function roomInside(x, y) { return x >= RoomIn.x && x <= RoomIn.x + RoomIn.w && y >= RoomIn.y - 40 && y <= RoomIn.y + RoomIn.h; }
var TH_BACKROOM = thingKind({
  id: 'backroom', name: 'Backwards room', w: 24, h: 12, stretch: 'xy',
  tip: 'A room with its own time. Every few seconds the clock ticks, and then enemies, letters, platforms and crumbling ledges in it go back two seconds. He does not.',
  props: {
    every: { def: 5, min: 3, max: 20, step: 0.5, name: 'Runs forward for (s)' },
    back: { def: 2, min: 0.5, max: 2.2, step: 0.1, name: 'Goes back by (s)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far on (0 to 1)' }
  },
  behind: true,
  reset: function (t) { t.t0 = t.num.phase * t.num.every; RW.n = RW.half = 0; RW.run = null; },
  respawn: function (t) { rwEnd(t); t.s0 = 0; t.t0 = 0; },
  step: function (t, dt) {
    if (Math.abs(P.x - t.x - t.w * 0.5) > t.w * 0.5 + TS * 30) { rwEnd(t); if (t.s0) { t.s0 = 0; t.t0 = 0; } return; }
    rwTick();
    var was = t.t0; t.t0 += dt;
    if (!t.s0) {
      var left = t.num.every - t.t0;
      t.v0 += dt * 0.12;
      if (left < ROOM_TELL && Math.floor(was * 6) !== Math.floor(t.t0 * 6)) { thingSfx(t, 'w10.tick'); t.t1 = 0.12; }
      if (t.t1 > 0) t.t1 -= dt;
      if (left > 0) return;
      RoomIn = t; if (!rwBegin(t, roomInside)) { t.t0 = was; return; }
      t.s0 = 1; t.t0 = 0; thingSfx(t, 'w10.rewind'); feelShake(0.15);
    } else {
      var k = Math.min(1, t.t0 / ROOM_BACK);
      t.v0 -= dt * 2.4;
      rwPlay(k, t.num.back);
      if (k >= 1) { rwEnd(t); t.s0 = 0; t.t0 = 0; }
    }
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx + t.w * 0.5), r = Math.min(74, t.h * 0.3), y = Math.round(t.y - cy + Math.max(r + 8, t.h - r - 116)), left = t.num.every - t.t0, tell = !t.s0 && left < ROOM_TELL;
    if (sprHas('w10.roomclock') && r === 74) {            // on its iron post; it moves from minute to minute, with a tick
      if (t.s0 || tell) { bx.globalAlpha = t.s0 || t.t1 > 0 ? 0.95 : 0.35 + 0.3 * (1 - left); sprDraw(bx, 'w10.roomclock', t.s0 ? 4 : 3, x, y + 104, false); bx.globalAlpha = 1; }
      sprDraw(bx, 'w10.clockpost', 0, x, Math.round(t.y - cy + t.h), false);
      sprDraw(bx, 'w10.roomclock', t.s0 ? 1 : tell && t.t1 > 0 ? 2 : 0, x, y + 104, false);
      w10Hand('h', x, y, t.v0 * 5 + 50); w10Hand(tell && t.t1 > 0 ? 'r' : 'm', x, y, t.v0 * 60);
      return;
    }
    if (t.s0 || tell) { bx.globalAlpha = t.s0 ? 0.35 : 0.2 + 0.2 * (1 - left); bx.fillStyle = t.s0 ? '#7cc8f8' : W10.goldL; bx.beginPath(); bx.arc(x, y, r + 16 + (tell && t.t1 > 0 ? 6 : 0), 0, 7); bx.fill(); bx.globalAlpha = 1; }
    w10Clock(x, y, r, t.v0, t.s0 ? '#c8ecfc' : '#e8e2d2', tell && t.t1 > 0 ? W10.red : W10.blue);
  },
  drawOver: function (t, cx, cy) {
    if (!t.s0) return;
    var x0 = Math.max(0, Math.round(t.x - cx)), x1 = Math.min(view.w, Math.round(t.x + t.w - cx)), y0 = Math.max(0, Math.round(t.y - cy)), y1 = Math.min(view.h, Math.round(t.y + t.h - cy)), i;
    if (x1 <= x0 || y1 <= y0) return;
    bx.globalAlpha = 0.16 * Math.min(1, t.t0 * 8, (ROOM_BACK - t.t0) * 8 + 0.1); bx.fillStyle = '#7cc8f8'; bx.fillRect(x0, y0, x1 - x0, y1 - y0);
    bx.globalAlpha = 0.5; bx.fillStyle = '#dff4ff';                                 // everything streams to the left
    for (i = 0; i < 26; i++) { var q = (i * 173 + 2000 - Math.floor(t.t0 * 1500)) % (x1 - x0 + 80); if (q < 0) q += x1 - x0 + 80; q += x0 - 40; if (q > x0 && q + 34 < x1) bx.fillRect(q, y0 + (i * 97) % (y1 - y0), 34, 2); }
    bx.globalAlpha = 1;
  }
});

// --- ruin ----------------------------------------------------------------------
// One slab of a broken stair (or bridge) inside a backwards room. While the room runs forward it stands, shakes and falls
// `drop` tiles; when the clock runs back it flies up again, and whoever is standing on it comes along. `order` is its turn.
// All of it is read off the room's own clock, so it is the same every time. v0 how far down it is, 0 to 1.
function ruinRoom(t) {
  var i, r, x = t.homeX + t.w * 0.5;
  for (i = 0; i < Things.n; i++) { r = Things.a[i]; if (r.def.id === 'backroom' && x >= r.homeX && x <= r.homeX + r.w && t.homeY >= r.homeY - 64 && t.homeY <= r.homeY + r.h + 64) return i + 1; }
  return 0;
}
function ruinSlab(x, y, w, a, k) {                       // round its middle, turned by a; k which of the two pieces
  var i, n = Math.round(w / 32);
  if (!a && sprStretch(bx, 'w10.ruin', k, x, y, w, 32, 32)) return;
  bx.save(); bx.translate(x + w / 2, y + 9); bx.rotate(a);
  if (sprStretch(bx, 'w10.ruin', k, -w / 2, -9, w, 32, 32)) { bx.restore(); return; }
  thBox(-w / 2, -9, w, 20, W10.marble, '#fcfaf0', W10.marbleD); thR(W10.redD, -w / 2 + 6, -9, w - 12, 7); thR(W10.red, -w / 2 + 8, -9, w - 16, 5); thR(W10.redL, -w / 2 + 8, -9, w - 16, 2);
  thR(W10.gold, -w / 2 + 6, -2, w - 12, 2);
  for (i = 0; i < n; i++) { thR(W10.marbleD, -w / 2 + 10 + i * 32, 2 + (i % 2) * 3, 9, 2); thR(W10.line, -w / 2 + 18 + i * 32, 3, 2, 7); }
  for (i = 0; i < 2; i++) { thR(W10.line, i ? w / 2 - 6 : -w / 2, 5, 6, 7); thR(W10.marbleD, i ? w / 2 - 12 : -w / 2 + 6, 9, 6, 6); }      // where it broke off
  bx.restore();
}
var TH_RUIN = thingKind({
  id: 'ruin', name: 'Broken stair', w: 4, h: 1, stretch: 'x', behind: true,
  tip: 'One slab of a stair that has come down. Put it inside a backwards room: when the clock runs back it flies up to its old place, stands for a while, shakes and falls again. Stand on it and it takes you along.',
  props: {
    drop: { def: 6, min: 1, max: 30, step: 1, name: 'Falls this far (tiles)' },
    order: { def: 0, min: 0, max: 12, step: 1, name: 'Its turn (0 falls first and gets up first)' }
  },
  reset: function (t) { t.n0 = 0; t.v0 = 1; t.y = t.homeY + t.num.drop * TS; t.t1 = 0; },
  step: function (t, dt) {
    if (!t.n0) t.n0 = ruinRoom(t);
    var r = t.n0 ? Things.a[t.n0 - 1] : null, k = 0, was = t.v0, u; t.t1 = 0;
    if (r && r.s0) { u = r.t0 / ROOM_BACK * 1.45 - t.num.order * 0.07; u = Math.max(0, Math.min(1, u)); k = 1 - u * u * (3 - 2 * u); }
    else if (r) {
      u = r.num.every - ROOM_TELL - 0.55 - r.t0 - (0.5 - t.num.order * 0.09);       // until it goes: they are all down when the ticking starts
      if (u > 0) { k = 0; if (u < 0.8) t.t1 = 1 - u / 0.8; } else k = Math.min(1, 40 * u * u / t.num.drop);
    }
    if (was === 0 && k > 0) { thingSfx(t, 'crumble'); fxDust(t.x + t.w * 0.5, t.y + 16, 1, 4); fxDust(t.x + t.w * 0.5, t.y + 16, -1, 4); }
    if (was < 1 && k >= 1) { fxCloud(t.x + t.w * 0.5, t.homeY + t.num.drop * TS + 16, t.num.order & 1 ? 1 : -1, 3); feelShake(0.12); }
    if (was > 0 && k === 0) fxStar(t.x + t.w * 0.5, t.homeY, 4, '#dff4ff');
    t.v0 = k; t.y = t.homeY + k * t.num.drop * TS;
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; s.vx = 0; return true; },
  drawBack: function (t, cx, cy) {                       // the place it belongs in, faintly
    if (t.v0 <= 0.02) return;
    var x = Math.round(t.homeX - cx), y = Math.round(t.homeY - cy), i;
    if (x > view.w || x + t.w < 0) return;
    var flat = SPR.flat; SPR.flat = '#dff4ff'; bx.globalAlpha = 0.16; sprStretch(bx, 'w10.ruin', t.num.order & 1, x, y, t.w, 32, 32); SPR.flat = flat;
    bx.globalAlpha = 0.5; for (i = 0; i < t.w; i += 16) thR('#fcfaf0', x + i + 3, y, 9, 2); bx.globalAlpha = 1;
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx) + (t.t1 > 0 ? ((t.t1 * 60 | 0) & 1) * 2 - 1 : 0), y = Math.round(t.y - cy), k = t.v0;
    ruinSlab(x, y, t.w, k <= 0 || k >= 1 ? 0 : (t.num.order & 1 ? 1 : -1) * 0.3 * Math.sin(k * Math.PI), t.num.order & 1);
  }
});

// The Back-Dater's ring: the same rewind, in a circle round where he stood.
var RING_R = 8.5;                                        // tiles
function ringInside(x, y) { var dx = x - RoomIn.x - 16, dy = y - RoomIn.y - 16; return dx * dx + dy * dy < RoomIn.n0 * RoomIn.n0; }
var TH_BACKRING = thingKind({
  id: 'backring', name: 'Ring', w: 1, h: 1, own: true,
  respawn: function (t) { rwEnd(t); t.gone = true; },
  step: function (t, dt) {
    t.t0 += dt; if (!t.s0) { RoomIn = t; if (!rwBegin(t, ringInside)) { t.gone = true; return; } if (t.s2) RW.inF[t.s2 - 1] = 0; t.s0 = 1; }       // not himself: his wounds stay
    rwPlay(Math.min(1, t.t0 / 0.8), 2);
    if (t.t0 >= 0.8) { rwEnd(t); t.gone = true; }
  },
  drawFront: function (t, cx, cy) {
    var x = Math.round(t.x + 16 - cx), y = Math.round(t.y + 16 - cy), k = Math.min(1, t.t0 / 0.8), i, r, a;
    if (x < -400 || x > view.w + 400) return;
    // The rings run INWARDS: that is what says it is going back.
    for (i = 0; i < 3; i++) { r = t.n0 * (1 - ((k * 1.5 + i / 3) % 1)); bx.globalAlpha = 0.75 * r / t.n0; bx.strokeStyle = i ? '#7cc8f8' : '#fcfaf0'; bx.lineWidth = 3; bx.beginPath(); bx.arc(x, y, r, 0, 7); bx.stroke(); }
    bx.globalAlpha = 0.9; bx.strokeStyle = W10.gold; bx.lineWidth = 3; bx.beginPath(); bx.arc(x, y, t.n0, 0, 7); bx.stroke();
    for (i = 0; i < 12; i++) { a = i * Math.PI / 6 - k * 4; thR(W10.goldL, Math.round(x + Math.cos(a) * t.n0) - 3, Math.round(y + Math.sin(a) * t.n0) - 3, 7, 7); }
    bx.globalAlpha = 1;
  }
});

// --- littledoor -----------------------------------------------------------------
// Shut while there is a boss to be beaten (or a link to be turned on). W10.scene is what is left of the ending he
// watches first (w10-boss.js); this counts it down, because the door is what it leads to.
// Two of them, and one has gone up to it: the other one comes too. Down from wherever he stands, and the door is held as long as the hall is wide.
function doorBoth(t, dt) {
  var s = Duo.a[1 - Duo.rest], q = s.P, up = t.y + t.h - q.y - q.h > 3;
  if (s.up && (up || (!s.hid && Math.abs(q.x + q.w * 0.5 - Stage.endX) > 8)) && (t.t2 += dt) < 4.5) { s.hid = false; Duo.wait = Math.min(Duo.wait, 2); }      // right over the door is not in it yet
  w10Each(w10Down, t.y + t.h);
}
var TH_LITTLEDOOR = thingKind({
  id: 'littledoor', name: 'The little door', w: 3, h: 4, stretch: '', exit: true, behind: true,
  tip: 'The last door of the game. It opens when the boss is beaten, or with its link, or at once if there is neither. Walking in ends the level.',
  reset: function (t) { W10.scene = W10.party = 0; },
  signal: function (t, on) { t.on = on; },
  step: function (t, dt) {
    if (W10.scene > 0) {
      if (Stage.phase === ST_PLAY) Stage.lock = true;
      if (Duo.on && Duo.box.on && Duo.box.st === BOX_WAIT) Duo.box.t = 0;      // no parachute comes down into this: after it
      W10.scene -= dt;
      if (W10.party > 0) {                               // all the mail that never went out, over the roof
        W10.party -= dt; t.n0++;
        if (t.n0 % 3 === 0) fxPaper(W10.px + ((t.n0 * 71) % 200) - 100, W10.py - (t.n0 * 13) % 30, t.n0 & 2 ? 1 : -1, 3, t.n0 % 4 ? '#fcfaf0' : W10.goldL);
        if (t.n0 % 14 === 0) { fxStar(W10.px + ((t.n0 * 37) % 240) - 120, W10.py - 20, 4, W10.goldL); sfx('w10.flap', W10.px, W10.py); }
      }
      if (W10.scene <= 0 && Stage.phase === ST_PLAY) Stage.lock = false;
      return;
    }
    if (Duo.on && Stage.phase === ST_LEAVE && Stage.shown) doorBoth(t, dt);
    var open = World.arena ? World.bossDone : t.link ? t.on : true;
    if (open && !t.s0) { t.s0 = 1; t.t0 = 0; thingSfx(t, 'w10.door'); fxStar(t.x + 48, t.y + 40, 8, '#ffe8a0'); }
    t.t0 += dt; t.v0 = approach(t.v0, t.s0 ? 1 : 0, dt * 1.6);
  },
  zone: function (t) {
    var c = t.x + t.w * 0.5;
    if (t.s0 && t.t0 > 0.5 && P.grounded && Stage.phase === ST_PLAY && Math.abs(P.x + P.w * 0.5 - c) < 22) { if (Duo.on) Duo.rest = Duo.cur; stageLeave(c); }      // he is the one who goes in first
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx) + t.w / 2, y = Math.round(t.y - cy) + t.h, i, k = t.v0;
    if (k > 0) {                                         // warm light, and a carpet of it on the floor
      drawHalo(x, y - 60, 150, '#c87c28', k * (0.85 + 0.08 * Math.sin(t.t0 * 3)));
    }
    var inside = typeof Stage !== 'undefined' && Stage.phase === ST_LEAVE && !Stage.shown;
    if (!sprDraw(bx, 'w10.littledoor', k > 0.3 && !(inside && Stage.t > 0.5) ? 1 : 0, x, y, false)) {
      thBox(x - 34, y - 104, 68, 104, '#5c3030', '#8c5040', '#341c20');
      if (k > 0.3) { thR('#f8b440', x - 2, y - 98, 30, 98); thR('#ffe8a0', x + 4, y - 98, 24, 60); } else thBox(x + 18, y - 54, 6, 6, W10.gold, W10.goldL, W10.goldD);
      thBox(x - 12, y - 122, 24, 14, '#f8b440', '#ffe8a0', '#987428');
    }
    var night = SPR.tint; SPR.tint = null;               // the lamp over it, the round window and the room behind it are not dimmed by the night
    sprDraw(bx, 'w10.littledoor.lit', k > 0.3 && !(inside && Stage.t > 0.5) ? 1 : 0, x, y, false); SPR.tint = night;
    if (k > 0.3 && !(inside && Stage.t > 0.5)) {
      bx.globalAlpha = 0.3 * k; bx.fillStyle = '#ffd880'; bx.beginPath(); bx.moveTo(x - 21, y - 5); bx.lineTo(x + 21, y - 5); bx.lineTo(x + 58, y); bx.lineTo(x - 58, y); bx.fill();
      for (i = 0; i < 6; i++) { var q = (t.t0 * 0.35 + i / 6) % 1; bx.globalAlpha = (1 - q) * 0.8; thR('#ffe8a0', x + Math.round(Math.sin(i * 2.4 + q * 5) * 26), y - 20 - Math.round(q * 110), 3, 3); }
      bx.globalAlpha = 1;
    }
  }
});

if (typeof sfxAdd === 'function') {
  sfxAdd('w10.ping', [0.04, 0.36, false], function (t, B) { tone('triangle', 1760, 1740, 0.34, 0.16, t, B); tone('sine', 2640, 2600, 0.2, 0.08, t, B); hiss('highpass', 5200, 3000, 1, 0.05, 0.14, t, B); });
  sfxAdd('w10.twang', [0.12, 0.34, false], function (t, B) { tone('sawtooth', 190, 84, 0.24, 0.13, t, B); tone('triangle', 260, 130, 0.32, 0.2, t, B); });
  sfxAdd('w10.snip', [0.06, 0.3, false], function (t, B) { hiss('highpass', 3200, 6200, 2, 0.05, 0.3, t, B); hiss('bandpass', 2400, 700, 1, 0.18, 0.2, t + 0.05, B); tone('triangle', 420, 150, 0.16, 0.16, t + 0.05, B); });
  sfxAdd('w10.slide', [0.2, 0.37, false], function (t, B) { hiss('bandpass', 700, 1900, 2, 0.3, 0.24, t, B); tone('square', 120, 170, 0.12, 0.07, t, B); });
  sfxAdd('w10.boing', [0.08, 0.32, false], function (t, B) { tone('sine', 130, 420, 0.28, 0.3, t, B); hiss('lowpass', 900, 200, 1, 0.08, 0.2, t, B); });
  sfxAdd('w10.stile', [0.08, 0.2, false], function (t, B) { for (var i = 0; i < 3; i++) hiss('bandpass', 2600, 1600, 4, 0.035, 0.24, t + i * 0.055, B); tone('triangle', 640, 480, 0.12, 0.1, t + 0.05, B); });
  sfxAdd('w10.fizz', [0.15, 0.55, true], function (t, B) { hiss('highpass', 2600, 5200, 1, 0.5, 0.13, t, B); hiss('bandpass', 900, 1500, 1, 0.3, 0.12, t, B); });
  sfxAdd('w10.tick', [0.05, 0.07, false], function (t, B) { hiss('bandpass', 3400, 2600, 6, 0.03, 0.4, t, B); tone('square', 1050, 900, 0.04, 0.06, t, B); });
  sfxAdd('w10.rewind', [0.4, 0.9, false], function (t, B) { tone('sawtooth', 160, 1300, 0.8, 0.08, t, B); tone('triangle', 240, 1900, 0.85, 0.12, t, B); hiss('bandpass', 600, 4200, 2, 0.8, 0.14, t, B); });
  sfxAdd('w10.door', [0.5, 1.33, false], function (t, B) { hiss('bandpass', 420, 640, 5, 0.3, 0.16, t, B); tone('sawtooth', 92, 130, 0.28, 0.05, t, B); var n = [523, 659, 784, 1047]; for (var i = 0; i < 4; i++) tone('triangle', n[i], n[i], 0.6, 0.13, t + 0.3 + i * 0.13, B); });
}
