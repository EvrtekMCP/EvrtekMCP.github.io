'use strict';
// World 9, the boss: THE OVERNIGHT, a mail airship that has never been late.
//
// It is taken apart engine by engine. The ship itself cannot be hurt: it is a
// thing to stand on (its back is a surface that leans), with parts hung on it
// that can (FOE_ENGINE, called in when the arena seals). The ship's own health
// is the truth: which engine is next, and which are gone, is read off it.
//
//   phase 1  ON TOP      GUST: the front top engine revs, then blows him to the
//                        tail for 1.25 s. Run against it. It chokes: open.
//   phase 2  UNDERNEATH  CRATES: the hatches light, three parcels fall, and the
//                        lower engine chokes and sinks to him. On its back it
//                        ROLLS him off instead.
//   phase 3  FACE ON     BITE: the jaw opens at his height, it comes straight
//                        through, and hangs panting at the other side.
//
// Crates fall in phase 1 as well when he stays off the ship; one sent back
// stalls the engine that is due, and hurts from phase 2 on: phase 1 is won up there.
//
//   s0  0 holding its place, 1 rev (tell), 2 gust, 3 choking (open), 4 gliding
//       over him, 5 hatches (tell), 6 dropping, 7 the list (tell), 8 rolling,
//       9 out of the picture, 10 jaw (tell), 11 the bite, 12 panting (open), 13 backing off
//   side  which end of the arena it is at in phase 3

if (typeof sfxAdd === 'function') {
  sfxAdd('w09.rev', [0.9, 1.1, 1], function (t, B) { tone('sawtooth', 60, 260, 0.95, 0.20, t, B); tone('square', 90, 390, 0.95, 0.07, t, B); hiss('bandpass', 400, 1800, 1, 0.95, 0.12, t, B); });
  sfxAdd('w09.gust', [0.9, 1.3, 1], function (t, B) { hiss('bandpass', 700, 1500, 0.7, 0.6, 0.34, t, B); hiss('bandpass', 1500, 500, 0.7, 0.7, 0.30, t + 0.5, B); tone('sawtooth', 250, 210, 1.1, 0.08, t, B); });
  sfxAdd('w09.choke', [0.25, 0.5, 1], function (t, B) { for (var i = 0; i < 3; i++) { tone('sawtooth', 190 - i * 35, 60, 0.10, 0.20, t + i * 0.13, B); hiss('lowpass', 900, 200, 1, 0.10, 0.22, t + i * 0.13, B); } });
  sfxAdd('w09.hatch', [0.3, 0.5, 1], function (t, B) { for (var i = 0; i < 3; i++) { tone('square', 660, 640, 0.07, 0.10, t + i * 0.16, B); tone('triangle', 180, 120, 0.09, 0.20, t + i * 0.16, B); } });
  sfxAdd('w09.creak', [0.6, 0.9, 1], function (t, B) { tone('sawtooth', 95, 62, 0.5, 0.18, t, B); tone('sawtooth', 143, 88, 0.6, 0.10, t + 0.2, B); hiss('bandpass', 500, 260, 6, 0.6, 0.16, t, B); });
  sfxAdd('w09.jaw', [0.4, 0.7, 1], function (t, B) { tone('sawtooth', 70, 170, 0.6, 0.24, t, B); tone('square', 105, 240, 0.6, 0.08, t, B); });
  sfxAdd('w09.rush', [0.6, 0.88, 1], function (t, B) { hiss('bandpass', 300, 1900, 0.8, 0.8, 0.36, t, B); tone('sawtooth', 120, 320, 0.8, 0.12, t, B); });
  sfxAdd('w09.snap', [0.2, 0.13, 1], function (t, B) { hiss('highpass', 2600, 1200, 1, 0.05, 0.40, t, B); tone('square', 210, 70, 0.10, 0.26, t, B); });
  sfxAdd('w09.pant', [0.2, 0.4, 1], function (t, B) { hiss('bandpass', 600, 1100, 1.5, 0.14, 0.20, t, B); hiss('bandpass', 900, 420, 1.5, 0.18, 0.22, t + 0.17, B); });
}

// Where things sit on the ship, in pixels from the middle of its foot line,
// facing right: four engines, then the throat, measured off its picture. [x, y, w, h]
var SHIP_PART = [[-12, -218, 84, 74], [-104, -218, 84, 74], [-12, -14, 84, 60], [-104, -14, 84, 60], [128, -57, 116, 118]];
var SHIP_POD = [[-43, 96], [-135, 92]];                       // the front and the rear pair in the picture: from x, this wide
var SHIP_DECK = [[-10, -19, 1, 20], [-34, 1, 31, 26], [15, 1, 23, 26], [21, -19, 2, 13], [21, -6, 1, 7]];      // what stands in front of it at the two ends, walls and decks: from its home, tiles, x, y, w, h
var SHIP_XY = [0, 0];
// How high its back is at rx, from its foot line: two round shapes, the hull and the glass nose.
function shipBack(rx) {
  var a = (rx + 22) / 157, b = (rx - 118) / 78;
  a = a * a < 1 ? 113 + 82 * Math.sqrt(1 - a * a) : 0; b = b * b < 1 ? 114 + 66 * Math.sqrt(1 - b * b) : 0;
  return 1 - Math.max(a, b);
}
var SHIP_OPEN = { 3: 1, 10: 1, 11: 1, 12: 1 };

// A point of the ship in the world, with its lean, and its turn (yaw goes from
// one way it faces to the other).
function shipPoint(f, rx, ry) {
  var X = rx * f.yaw, Y = ry + f.h * 0.5, c = Math.cos(f.lean), s = Math.sin(f.lean);
  SHIP_XY[0] = f.x + f.w * 0.5 + X * c - Y * s; SHIP_XY[1] = f.y + f.h * 0.5 + X * s + Y * c;
  return SHIP_XY;
}
// How many parts are gone. The health of a phase is shared by its two engines.
function shipLost(f) { return f.phase > 1 ? 4 : f.phase * 2 + (f.hp * 2 <= f.maxHp ? 1 : 0); }
function shipPart(f, i) { return f.parts && f.parts[i] && f.parts[i].alive && f.parts[i].kind === FOE_ENGINE && f.parts[i].owner === f && f.parts[i].n0 === i ? f.parts[i] : null; }
function shipOnTop(f) { return P.ride !== null && P.ride === f.hull || P.y + P.h < f.y + 40 && Math.abs(P.x + P.w * 0.5 - f.x - f.w * 0.5) < f.w * 0.5; }

// TWO CARRIERS (js/duo.js). It takes them in turn, an attack for each. Only in phase 1, which is won up there, whoever is on its back is the one
// it deals with. P is him for this step.
function shipHim(f) {
  if ((f.s0 === 0 || f.s0 === 13) && f.wasS !== f.s0) f.whom = 1 - f.whom;
  f.wasS = f.s0;
  if (!duoIn(f.whom)) { duoUse(1 - f.whom); return; }
  duoUse(f.whom);
  if (f.phase || !duoIn(1 - f.whom) || shipOnTop(f)) return;
  duoUse(1 - f.whom); if (!shipOnTop(f)) duoUse(f.whom);
}
// Is he off it, or either of the two? `free`: and not on his way up in a tube.
function shipOff(f, free) {
  if (!Duo.on) return !shipOnTop(f) && !(free && P.inside);
  for (var k = 0, was = Duo.cur, off = false; k < 2; k++) if (duoIn(k)) { duoUse(k); if (!shipOnTop(f) && !(free && P.inside)) off = true; }
  duoUse(was);
  return off;
}
// The wind has whoever is in the air over its back, too.
function shipBlow(f, dt) {
  if (P.grounded || !shipOnTop(f) || P.knockT > 0 || P.inside) return;
  var vx = P.vx, vy = P.vy; moveEntity(P, -f.facing * shipWind(f) * dt, 0); P.vx = vx; P.vy = vy;
}
// Two on a round back, and a surface is one straight line: it goes through the places of both, so each of them stands on the back where he is.
// It leans over to that bit by bit, while the second one is still in the air, and the first one feels no jolt.
function shipLine(f) {
  var x = [0, 0], y = [0, 0], n = 0, one = -1, k, p, m = 0, was = Duo.cur;
  for (k = 0; k < 2; k++) {
    if (!duoIn(k)) continue;
    duoUse(k); p = (P.x + P.w * 0.5 - f.x - f.w * 0.5) * f.yaw;
    if (P.ride !== f.hull && (P.y + P.h > f.y + f.h || Math.abs(p) > f.w * 0.5 + TS * 5)) continue;
    p = Math.max(-150, Math.min(180, p));
    if (P.ride === f.hull) one = one < 0 ? n : 2;
    x[n] = p; y[n++] = shipBack(p);
  }
  duoUse(was);
  if (n === 2) {
    if (Math.abs(x[1] - x[0]) > 24) m = (y[1] - y[0]) / (x[1] - x[0]);
    else { p = (x[0] + x[1]) * 0.5; m = (shipBack(p + 12) - shipBack(p - 12)) / 24; }
    m = Math.max(-0.8, Math.min(0.8, m));
  }
  f.bend = approach(f.bend || 0, m, 5 * STEP_DUO);
  if (n < 2 && !f.bend) return null;
  k = one === 1 ? 1 : 0;
  f.bendX = n < 2 || one === 0 || one === 1 ? x[k] : (x[0] + x[1]) * 0.5;
  f.bendY = n < 2 || one === 0 || one === 1 ? y[k] : (y[0] + y[1]) * 0.5;
  return n ? f : null;
}

// It drops away at the end, so he who ran against it is not flung off the nose.
function shipWind(f) { return f.num.wind * Math.max(0, Math.min(1, f.t0 / 0.3)); }

// Its back: a surface that follows the ship and leans with it.
var TH_SHIPBACK = thingKind({
  id: 'shipback', name: "The Overnight's back", w: 12, h: 1,
  tip: 'The airship boss brings this himself. On its own in a level it does nothing.',
  // Beaten, wherever it was: one last lurch to the middle, and down on the walkway.
  step: function (t, dt) {
    var f = t.ship; if (!f || f.alive || f.hull !== t || t.s0 === 2) return;
    if (!t.s0) { t.s0 = 1; t.t0 = 0; t.v0 = f.x; t.v1 = f.y; }
    t.t0 += dt;
    var k = Math.min(1, t.t0 / 1.1), e = k * k * (3 - 2 * k), low = f.homeY + TS * 4;
    f.x = t.v0 + (f.homeX - t.v0) * e; f.y = t.v1 + (low - t.v1) * k * k - Math.sin(k * Math.PI) * 70;
    f.vx = 0; f.vy = -TUNE.dogGravity * dt;                         // or its own fall would be added on top
    if (f.age++ % 4 === 0) fxCloud(f.x + f.w * (0.2 + (t.t0 * 7 % 0.7)), f.y + 60, 0, 1, '#3a3f55');
    if (k >= 1) {
      t.s0 = 2; f.vy = 0; feelHit(1, f.x + f.w * 0.5, low); sfx('blast', f.x + f.w * 0.5, f.y);
      for (var i = 0; i < 6; i++) fxCloud(f.x + f.w * i / 5, f.y + f.h, i < 3 ? -1 : 1, 3, W9.cloud[3]);
    }
  },
  surface: function (t, s) {
    var f = t.ship; if (!f || !f.alive || f.hull !== t) return false;
    // It is round, and a surface is a straight line: so the line is as high as
    // the back is where he stands, and rises and falls as he walks along it.
    var y = f.yaw, L = y > 0 ? -150 : 180, R = y > 0 ? 180 : -150;
    f.yaw = y > 0 ? 1 : -1;
    var top = shipBack(Math.max(-150, Math.min(180, (P.x + P.w * 0.5 - f.x - f.w * 0.5) * f.yaw)));
    var two = Duo.on ? shipLine(f) : null;
    shipPoint(f, L, two ? f.bendY + f.bend * (L - f.bendX) : top); s.x0 = SHIP_XY[0]; s.y0 = SHIP_XY[1];
    shipPoint(f, R, two ? f.bendY + f.bend * (R - f.bendX) : top); f.yaw = y; s.x1 = SHIP_XY[0]; s.y1 = SHIP_XY[1];
    if (two) { s.vx = f.vx; s.vy = f.vy; }                                            // what it does under them, and not how the other one's walk turns the line
    if (Math.abs(s.y0 - s.y1) < 1) s.y1 = s.y0;
    s.grip = f.s0 === 8 ? 0.12 : 1;
    s.push = f.s0 === 2 ? -f.facing * shipWind(f) : f.s0 === 8 ? -f.facing * 190 : 0;
    return true;
  },
  draw: function () {}
});

// --- One engine, or the throat -------------------------------------------------
var FOE_ENGINE = foeKind({
  id: 'engine', name: 'ENGINE', w: 2.6, h: 1.9, hp: 99, score: 0, flies: true, heavy: true, stomp: 'hurt', col: '#c9d2da', art: 'overnight', stun: 0,
  revive: function (f) { f.owner = null; f.n0 = -1; f.t2 = 0; },
  touch: function (f) {
    var b = f.owner;
    if (!b || b.gapT > 0 || f.t2 > 0 || Math.abs(b.yaw) < 0.95) return 0;
    return f.n0 === 4 ? (b.s0 === 11 ? 36 : 0) : b.s0 === 3 ? 0 : 46;
  },
  untouchable: function (f) { return !f.owner || f.n0 === 4 && !SHIP_OPEN[f.owner.s0]; },
  step: function (f, dt) {
    var b = f.owner;
    if (!b || !b.alive || !b.s1) { f.alive = false; f.dieT = 0; return; }        // placed by itself it is nothing
    engineFit(f, b);
    if (b.s0 === 3) f.t2 = 0.9; else if (f.t2 > 0) f.t2 -= dt;               // clear of it before the blades bite again
    if (b.s0 === 1 && f.n0 === shipLost(b)) foeTell(f, b.num.rev);
  },
  hit: function (f, how, dirX, amount) {
    var b = f.owner;
    if (!b || how === 'stomp') return 'eat';
    var due = f.n0 === 4 || f.n0 === shipLost(b);
    if (how === 'blast' && due && f.n0 < 4 && !enginesOpen(f)) shipStall(b);       // a blast knocks the wind out of it
    if (!due || f.n0 < 4 && !enginesOpen(f)) return 'block';
    if (b.gapT > 0) return 'eat';
    if (f.n0 === 4 && b.s0 !== 12) return 'block';                                    // coming at him it bites letters in two: jump it, then throw
    f.flash = 1; fxSpark(f.x + f.w * 0.5, f.y + f.h * 0.5, dirX, 5); fxChips(f.x + f.w * 0.5, f.y + f.h * 0.5, 2, '#9cacbc');
    foeHurt(b, Math.min(5, amount), dirX, 'part');
    return 'eat';
  },
  anim: function () { return 'overnight.cruise'; },
  paint: function (f, cx, cy) {
    var b = f.owner;
    if (!b || !f.alive || f.n0 === 4) return true;
    // Cut out of the ship's own picture, so it always fits: its blades turn in that clip.
    var open = enginesOpen(f), top = f.n0 < 2, k = foeTelling(f), idle = b.s0 === 3, sh = open ? Math.sin(f.age * 1.9) * 2.5 : k ? Math.sin(f.age * 2.4) * 3 * k : 0;
    var w = b.yaw < 0 ? -1 : 1, p = SHIP_POD[f.n0 & 1], hx = (SHIP_PART[f.n0][0] + 24) * w, hy = (top ? -209 : -17) + b.h * 0.5;
    bx.save();
    bx.translate(Math.round(b.x + b.w * 0.5 - cx + sh), Math.round(b.y + b.h * 0.5 - cy)); bx.rotate(b.lean); bx.scale(Math.max(0.12, Math.abs(b.yaw)), 1);
    bx.save(); bx.beginPath(); bx.rect(w > 0 ? p[0] : -p[0] - p[1], top ? -150 : 77, p[1], top ? 72 : 70); bx.clip();
    if (!sprDraw(bx, 'overnight.cruise', open ? 1 : (f.age >> (idle ? 4 : 1)) % 5, 0, b.h * 0.5, w < 0, b.def.pal)) { thR(W9.ink, hx - 58, hy - 16, 60, 32); thR(W9.silver[2], hx - 54, hy - 12, 52, 24); }
    bx.restore();
    if (!open && !idle) {                                                           // the blades, too fast to see
      var r = Math.round(40 + (f.age & 1) * 2 + k * 8);
      bx.globalAlpha = 0.4; bx.fillStyle = '#a9bccd'; bx.beginPath(); bx.ellipse(hx, hy, 7, r, 0, 0, 6.2832); bx.fill(); bx.globalAlpha = 0.6; bx.fillStyle = '#fffdf2'; bx.beginPath(); bx.ellipse(hx - 2, hy, 3, r - 3, 0, 0, 6.2832); bx.fill();
      bx.globalAlpha = 1; thR(W9.red[2], Math.round(hx) - 3, Math.round(hy - r), 6, 5); thR(W9.red[2], Math.round(hx) - 3, Math.round(hy + r) - 5, 6, 5);
    }
    bx.restore();
    return true;
  },
  under: function (f, cx, cy) {                                                     // open: hot, and glowing
    if (!f.owner || !f.alive || f.n0 === 4 || !enginesOpen(f)) return;
    var x = Math.round(f.x + f.w * 0.5 - cx), y = Math.round(f.y + f.h * 0.5 - cy), r = 46 + Math.round(5 * Math.sin(f.age * 0.4));
    bx.globalAlpha = 0.45; bx.fillStyle = '#ff8a3c'; bx.beginPath(); bx.arc(x, y, r, 0, 6.2832); bx.fill();
    bx.globalAlpha = 0.6; bx.fillStyle = '#ffe27a'; bx.beginPath(); bx.arc(x, y, r - 14, 0, 6.2832); bx.fill(); bx.globalAlpha = 1;
  }
});
function enginesOpen(f) { return f.owner.s0 === 3 && f.n0 === shipLost(f.owner); }
function engineFit(f, b) {
  var p = SHIP_PART[f.n0];
  shipPoint(b, p[0], p[1]);
  f.w = p[2]; f.h = f.n0 === 4 && b.s0 === 11 ? 100 : p[3];                          // it bites with less than it shows: one good jump clears it
  f.x = SHIP_XY[0] - f.w * 0.5; f.y = SHIP_XY[1] - f.h * 0.5; f.vx = f.vy = 0; f.facing = b.facing; f.grounded = false;
}

// --- The ship -------------------------------------------------------------------
function shipStall(f) { f.s0 = 3; f.t0 = f.num.open; foeSound(f, 'w09.choke'); }
function shipParts(f) {
  var i, first = f.phase > 1 ? 4 : shipLost(f), p;
  for (i = 0; i < 5; i++) {
    p = shipPart(f, i);
    if (i < first || i < 4 && f.phase > 1 || i === 4 && f.phase < 2) {
      if (p) {                                                                       // gone, with a bang
        p.alive = false; p.dieT = 0;
        fxBlast(p.x + p.w * 0.5, p.y + p.h * 0.5, 70); fxChips(p.x + p.w * 0.5, p.y + p.h * 0.5, 10, '#9cacbc'); feelHit(0.7, p.x, p.y); sfx('blast', p.x, p.y); f.lost = 1;
        if (f.s0 < 9 && f.gapT <= 0) { f.s0 = 0; f.t0 = 0.9; }
      }
    } else if (!p) {
      p = foeSummon(f, FOE_ENGINE, 0, 0, f.facing);
      if (p) { p.owner = f; p.n0 = i; f.parts[i] = p; engineFit(p, f); p.px = p.x; p.py = p.y; p.t2 = 0.5; }
    }
  }
}
function shipHull(f) { if (!f.hull || f.hull.gone || f.hull.kind !== TH_SHIPBACK) { f.hull = thingSpawn(TH_SHIPBACK, f.x, f.y, TS * 12); if (f.hull) f.hull.ship = f; } }
// The engines catch: a puff of soot out of each.
function shipCough(f) { for (var i = 0; i < 4; i++) { var p = shipPart(f, i); if (p) for (var k = 0; k < 3; k++) fxCloud(p.x + p.w * (0.2 + k * 0.3), p.y + p.h * 0.5, -f.facing, 2, k & 1 ? '#3a3f55' : '#8b93a8'); } }
// It flies there: quick when far, gentle when near.
function shipGo(f, gx, gy, v, dt) {
  var dx = gx - f.x - f.w * 0.5, dy = gy - f.y - f.h;
  f.vx = approach(f.vx, Math.max(-v, Math.min(v, dx * 3.2)), v * 4 * dt); f.vy = approach(f.vy, Math.max(-v, Math.min(v, dy * 3.6)), v * 4 * dt);
  f.x += f.vx * dt; f.y += f.vy * dt;
  return Math.abs(dx) < 14 && Math.abs(dy) < 14;
}
// How low it sinks when an engine under it chokes: to where he can shoot straight
// up at it, which over a deck is three tiles higher than over the walkway.
function shipLow(f, mid) { return Math.abs(f.x + f.w * 0.5 + SHIP_PART[shipLost(f)][0] * f.facing - mid) > TS * 8 ? -TS * 1.9 : 16; }
function shipSide(f, tiles) { return f.homeX + f.w * 0.5 + f.side * tiles * TS; }

var FOE_OVERNIGHT = foeKind({
  id: 'overnight', name: 'THE OVERNIGHT', w: 12, h: 7, boss: true, phases: 3, flies: true, heavy: true, touch: 0, stomp: 'none', col: '#c9d2da',
  hp: function (f) { return [9, 10, 9][f.phase || 0]; },
  num: { rev: 0.9, gust: 1.45, wind: 372, open: 1.6, hatch: 0.8, crates: 7, drift: 190, list: 1.0, roll: 1.3, jaw: 0.95, rush: 820, passes: 2, pant: 1.7, rest: 0.4, wait: 1.0 },
  untouchable: function () { return true; },
  revive: function (f) { f.lean = 0; f.yaw = f.faceHome; f.side = 1; f.hull = null; f.parts = [null, null, null, null, null]; f.lost = 0; f.facing = f.faceHome; f.s0 = 0; f.t0 = 1; f.whom = 1; f.wasS = -1; f.bend = 0; },
  // It dozes until the gate falls: blades still, lids half down. Then all four catch at once, and its back is there from that moment,
  // or whoever runs straight into the tube falls through it.
  enter: function (f) { f.s0 = f.phase > 1 ? 9 : 0; f.t0 = 0.6; shipParts(f); shipHull(f); foeSound(f, 'w09.rev'); feelShake(0.35); shipCough(f); },
  // The player fell and walks in again: engines lost stay lost, wounds stay.
  standDown: function (f) {
    var hp = f.hp, ph = f.phase, hull = f.hull, lost = f.lost;
    foeRevive(f);
    f.phase = ph; f.maxHp = Math.max(1, foeMaxHp(f.kind, f.v, ph)); f.hp = hp; f.awake = true; f.hull = hull; f.lost = lost; f.s1 = 0;
  },
  phaseUp: function (f) { f.s0 = f.phase > 1 ? 9 : 0; f.t0 = 0.5; f.n0 = 0; f.side = P.x + P.w * 0.5 < f.homeX + f.w * 0.5 ? 1 : -1; shipParts(f); foeSound(f, 'w09.creak'); },
  hit: function (f, how) {
    if (how === 'back') { if (f.phase < 2) { shipStall(f); fxPaper(f.x + f.w * 0.5, f.y + f.h * 0.6, 0, 8); } if (!f.phase) { f.t0 = 3.4; return 'eat'; } return; }      // ON TOP is won on top: down there he only buys himself the time to get up
    if (how !== 'part') return 'eat';
  },
  step: function (f, dt) {
    if (Duo.on) shipHim(f);
    var mid = f.homeX + f.w * 0.5, base = f.homeY + f.h, px = P.x + P.w * 0.5, n = f.num, tail = -f.facing, up = f.phase === 0 ? -12 : 4, want, i, s, mx;
    shipParts(f); if (f.phase > 1 && f.s0 < 9) f.s0 = 9;
    if (!f.phase && f.age % 84 === 0 && shipOff(f, true)) for (i = 0; i < Things.n; i++) if (Things.a[i].kind === TH_TUBE && Math.abs(Things.a[i].x - mid) < TS * 16) { Things.a[i].v1 = 1; thingSfx(Things.a[i], 'w09.rattle'); }      // the way up knocks until he takes it
    f.t0 -= dt; f.t1 += dt;
    var lost = f.phase > 1 ? 0 : shipLost(f);
    want = f.phase > 1 ? 0 : tail * (lost * 0.035 + (f.s0 === 3 ? 0.03 : 0));      // the tail hangs lower for every engine gone
    if (f.s0 === 0) {
      var there = shipGo(f, mid + Math.sin(f.t1 * 0.7) * TS * 1.2, base + up + Math.sin(f.t1 * 1.6) * 5, 240, dt);
      // Its nose to him while he is off it: that is the end without blades, where the tubes put him.
      if (!shipOnTop(f) && !P.inside && P.grounded && Math.abs(px - mid) > TS * 3 && (px < mid ? -1 : 1) !== f.facing) { f.facing = -f.facing; foeSound(f, 'w09.creak'); }
      if (f.t0 <= 0) {
        if (shipOnTop(f)) { if (there || Math.abs(f.vx) < 60) { f.s0 = f.phase ? 7 : 1; f.t0 = 9; foeSound(f, f.phase ? 'w09.creak' : 'w09.rev'); } }
        else if (f.phase || f.t0 < -n.wait) { f.s0 = 4; f.t0 = 1.5; }          // in phase 1 he has time to get to a tube
      }
    } else if (f.s0 === 1) {
      f.vx = approach(f.vx, 0, 300 * dt); f.vy = 0; f.x += f.vx * dt;
      f.n1 += dt; if (f.n1 >= n.rev) { f.n1 = 0; f.s0 = 2; f.t0 = n.gust; foeSound(f, 'w09.gust'); feelShake(0.3); }
    } else if (f.s0 === 2) {
      f.vx = 0;
      w9Each(shipBlow, f, dt);
      if (f.t0 <= 0) shipStall(f);
    } else if (f.s0 === 3) {
      shipGo(f, f.phase && shipOff(f) ? Math.max(mid - TS * 12, Math.min(mid + TS * 12, f.x + f.w * 0.5)) : f.x + f.w * 0.5, base + (f.phase ? shipLow(f, mid) : 6), 420, dt);
      if (f.age % 34 === 0) foeSound(f, 'w09.choke');
      if (f.age % 6 === 0) { var e = shipPart(f, shipLost(f)); if (e) fxCloud(e.x + e.w * 0.5, e.y + (e.n0 < 2 ? 4 : e.h - 6), tail, 1, f.age % 12 ? '#3a3f55' : '#8b93a8'); }
      if (f.t0 <= 0) { f.s0 = 0; f.t0 = n.rest; }
    } else if (f.s0 === 4) {
      // Over him, high enough for a crate to be seen coming.
      shipGo(f, Math.max(mid - TS * 13, Math.min(mid + TS * 13, px + f.facing * 16)), base - TS * 3.6, 460, dt);
      if (shipOnTop(f) || P.inside) { f.s0 = 0; f.t0 = 0.6; }
      else if (f.t0 <= 0) { f.s0 = 5; foeSound(f, 'w09.hatch'); }
    } else if (f.s0 === 5) {
      f.vx = approach(f.vx, 0, 900 * dt); f.vy = approach(f.vy, 0, 900 * dt); f.x += f.vx * dt; f.y += f.vy * dt;
      if (!foeTell(f, n.hatch)) { f.s0 = 6; f.t0 = 0; f.n0 = 0; }
    } else if (f.s0 === 6) {
      // It goes on after him while it drops them, slowly: one step aside is not enough.
      f.vy = 0; f.vx = approach(f.vx, Math.max(-n.drift, Math.min(n.drift, (Math.max(mid - TS * 13, Math.min(mid + TS * 13, px)) - f.x - f.w * 0.5) * 2)), 700 * dt); f.x += f.vx * dt;
      if (f.t0 <= 0) {
        if (f.n0 < n.crates) {
          i = [0, 2, 1][f.n0++ % 3]; shipPoint(f, -55 + i * 46, -20);
          shotFire(SHIP_XY[0], SHIP_XY[1], 0, 90, 0, SHIP_CRATE); sfx('w09.click', SHIP_XY[0], SHIP_XY[1]); f.t0 = 0.2;
        } else if (f.phase) shipStall(f); else { f.s0 = 0; f.t0 = n.rest + 0.5; }
      }
    } else if (f.s0 === 7) {                                                          // it lists the wrong way first
      f.vx = f.vy = 0; want = f.facing * 0.10 + Math.sin(f.t1 * 30) * 0.012;
      if (!foeTell(f, n.list)) { f.s0 = 8; f.t0 = n.roll; foeSound(f, 'w09.creak'); foeSound(f, 'w09.gust'); }
    } else if (f.s0 === 8) { want = -f.facing * 0.52; if (f.t0 <= 0) shipStall(f); }
    else if (f.s0 === 9) {                                                            // out, and round to the end he is not at
      f.vx = approach(f.vx, f.side * 700, 900 * dt); f.vy = approach(f.vy, -40, 200 * dt); f.x += f.vx * dt; f.y += f.vy * dt;
      if ((f.x + f.w * 0.5 - shipSide(f, 24)) * f.side > 0) { f.facing = f.yaw = -f.side; f.s0 = 13; f.t0 = 0.9; f.vx = f.vy = 0; f.y = base - TS - f.h; }
    } else if (f.s0 === 13) { if (shipGo(f, shipSide(f, 18.5), base + 20, 620, dt) && f.t0 <= 0) { f.s0 = 10; f.n1 = 0; foeSound(f, 'w09.jaw'); } }
    else if (f.s0 === 10) {
      f.n1 += dt;
      if (f.n1 < n.jaw * 0.7) mx = Math.max(base - TS * 8, Math.min(base + TS * 3.6, P.y + P.h - 14)) - SHIP_PART[4][1]; else mx = f.y + f.h;
      shipGo(f, shipSide(f, 18.5 + 1.2 * f.n1 / n.jaw), mx, 330, dt);
      if (!foeTell(f, n.jaw)) { f.s0 = 11; f.vy = 0; foeSound(f, 'w09.rush'); feelShake(0.4); }
    } else if (f.s0 === 11) {
      f.vx = approach(f.vx, -f.side * n.rush, 3600 * dt); f.x += f.vx * dt; feelShake(0.08);
      if ((shipSide(f, -25) - f.x - f.w * 0.5) * -f.side < 0) { f.side = -f.side; f.facing = f.yaw = -f.side;
        if (++f.n0 < n.passes) { f.s0 = 13; f.t0 = 0.2; f.vx = 0; f.y = base - TS - f.h; foeSound(f, 'w09.snap'); return; }      // and back again, before it has to breathe
        f.n0 = 0; f.s0 = 12; f.t0 = n.pant + 0.8; f.vx = 0; f.y = base + TS * 1.2 - SHIP_PART[4][1] - f.h; f.x = shipSide(f, 22) - f.w * 0.5; foeSound(f, 'w09.snap'); }
    } else if (f.s0 === 12) {
      shipGo(f, shipSide(f, 11), base + TS * 1.2 - SHIP_PART[4][1] + Math.sin(f.t1 * 9) * 4, 640, dt);
      if (f.age % 28 === 0) foeSound(f, 'w09.pant');
      if (f.age % 9 === 0) { shipPoint(f, 190, -60); fxCloud(SHIP_XY[0], SHIP_XY[1], f.facing, 1, '#ffffff'); }
      if (f.t0 <= 0) { f.s0 = 13; f.t0 = 0.5; foeSound(f, 'w09.snap'); }
    }
    f.yaw = approach(f.yaw, f.facing, 5 * dt);
    f.lean = approach(f.lean, want, (f.s0 === 8 ? 1.9 : 0.5) * dt); f.grounded = false;
    shipHull(f);
  },
  dead: function (f) { thingSignal(99, true); if (f.hull) f.hull.s0 = 0; f.lean = 0; for (var i = 0; i < 5; i++) { var p = shipPart(f, i); if (p) { p.alive = false; p.dieT = 0; } } },
  anim: function (f) {
    if (f.s0 === 10 || f.s0 === 11) return w9Pose(f, 'overnight.bite', f.s0 === 10 && f.n1 < 0.18 ? 0 : 1);
    if (f.s0 === 12) return w9Pose(f, 'overnight.bite', f.age % 28 < 14 ? 2 : 1);
    if (f.s0 === 13) return w9Pose(f, 'overnight.bite', 3);
    if (f.s0 === 5 || f.s0 === 6) return w9Pose(f, 'overnight.drop', 0);
    return !f.s1 || f.gapT > (f.phase || f.hp < f.maxHp ? 0 : 1) || f.s0 === 3 ? w9Pose(f, 'overnight.bite', 0) : w9Pose(f, 'overnight.cruise', 0);
  },
  // The painted ship without its painted engines (those are drawn as parts, so
  // they can shake, choke and be gone), turned by its lean. An engine that is not
  // a part yet, before the gate falls, stays painted.
  paint: function (f, cx, cy) {
    var i, p, x, y, base = f.homeY + f.h;
    bx.save();
    if (f.phase > 1) {                                                              // it flies behind the decks and the walls at both ends, not through the planks
      bx.beginPath(); bx.rect(-4000, -4000, 9000, 9000);
      for (i = 0; i < SHIP_DECK.length; i++) { p = SHIP_DECK[i]; bx.rect(Math.round(f.homeX - cx) + p[0] * TS, Math.round(base - cy) + p[1] * TS, p[2] * TS, p[3] * TS); }
      bx.clip('evenodd');
    }
    bx.translate(Math.round(f.x + f.w * 0.5 - cx), Math.round(f.y + f.h * 0.5 - cy)); bx.rotate(f.lean); bx.scale(Math.max(0.12, Math.abs(f.yaw)), 1);
    var w = f.yaw < 0 ? -1 : 1;
    bx.save(); bx.beginPath(); bx.rect(-420, -420, 840, 840);
    for (i = 0; i < 4; i++) if (!f.alive || i < shipLost(f) || shipPart(f, i)) { p = SHIP_POD[i & 1]; bx.rect(w > 0 ? p[0] : -p[0] - p[1], i < 2 ? -320 : 80, p[1], i < 2 ? 237 : 200); }
    bx.clip('evenodd');
    var ok;
    if (f.alive) ok = sprDrawAnim(bx, f.anim, 0, f.h * 0.5, w < 0, f.def.pal);
    else {
      // Beaten: the last picture has a row of round things painted under it, so its lower edge comes from the one before.
      p = f.hull && f.hull.s0 === 2 || f.dieT !== undefined && f.anim.t > 0.55 ? 4 : f.anim.t > 0.15 ? 1 : 0;
      if (p < 4) ok = sprDraw(bx, 'overnight.beaten', p, 0, f.h * 0.5, w < 0, f.def.pal);
      else for (i = 0; i < 2; i++) {
        bx.save(); bx.beginPath(); bx.rect(-420, i ? 58 : -420, 840, i ? 300 : 478); bx.clip();
        ok = sprDraw(bx, 'overnight.beaten', i ? 1 : 4, 0, f.h * 0.5, w < 0, f.def.pal); bx.restore();
      }
    }
    bx.restore();
    if (ok && (f.s0 === 5 || f.s0 === 6)) for (i = 0; i < 3; i++) {                  // the hatches, lit one after another
      x = (-55 + i * 46) * w; if (f.s0 === 5 && foeTelling(f) < i * 0.28) continue;
      thR('#ffe27a', Math.round(x) - 15, 63, 30, 22); thR(f.age % 10 < 5 ? '#ffffff' : '#ffb03c', Math.round(x) - 9, 68, 18, 12);
    }
    if (ok) for (i = 0; i < (!f.alive ? 4 : shipLost(f)); i++) {      // what is left of an engine
      p = SHIP_PART[i]; x = Math.round(p[0] * w); y = [-86, -73, 84, 72][i];
      thR(W9.ink, x - 26, y - 8, 52, 16); thR('#3a4363', x - 22, y - 5, 44, 10); thR('#87a0bc', x - 22, y - 5, 44, 2); thR('#505d7e', x - 22, y - 3, 44, 3); thR('#ff8a3c', x - 12 + ((f.age >> 3) + i) % 3 * 8, y - 3, 8, 5); thR('#ffe27a', x - 10 + ((f.age >> 3) + i) % 3 * 8, y - 2, 4, 2);
      thR(W9.ink, x - 18, y + (i < 2 ? -18 : 6), 8, 12); thR(W9.ink, x + 6, y + (i < 2 ? -14 : 6), 8, 8);
    }
    bx.restore();
    if (ok && !f.alive && f.hull && f.hull.s0 === 2) for (i = 0; i < 3; i++) {         // down, and bedded in cloud
      sprDraw(bx, 'w09.m.cloud4.dusk', 0, f.x + f.w * 0.5 - cx + [-180, 52, -64][i], f.y + f.h - cy - [36, 36, 28][i]);
    }
    return ok;
  },
  over: function (f, cx, cy) {
    if (!f.alive) return;
    var i, k, x, y, n = f.phase > 1 ? 4 : shipLost(f);
    for (i = 0; i < n; i++) {                                                          // and its smoke
      shipPoint(f, SHIP_PART[i][0], SHIP_PART[i][1]);
      for (k = 0; k < 4; k++) {
        var q = (f.age * 0.012 + k / 4 + i * 0.13) % 1, r = Math.round(5 + q * 13);
        x = Math.round(SHIP_XY[0] - cx - f.facing * q * 46 - f.vx * q * 0.16); y = Math.round(SHIP_XY[1] - cy - 12 - q * 58);
        bx.globalAlpha = 0.8 * (1 - q); w9Ball(bx, x, y, r, k & 1 ? '#3a3f55' : '#596076'); 
      }
    }
    bx.globalAlpha = 1;
    if (f.s0 === 2 || f.s0 === 1) for (i = 0; i < 14; i++) {                            // the wind along its back
      var u = ((f.age * (f.s0 === 2 ? 0.045 : 0.012) + i * 0.37) % 1);
      shipPoint(f, 200 - u * 420, -206 - (i * 37 % 104)); x = Math.round(SHIP_XY[0] - cx); y = Math.round(SHIP_XY[1] - cy); k = f.s0 === 2 ? 46 : 14;
      bx.globalAlpha = (f.s0 === 2 ? 0.95 : 0.5) * Math.sin(u * 3.14); thR('#5c90cc', x - (k >> 1), y + 2, k, 2); thR('#ffffff', x - (k >> 1), y - 1, k, 3);
    }
    if (f.s0 === 11) for (i = 0; i < 12; i++) {
      x = Math.round(f.x + f.w * 0.5 - cx + f.side * (120 + (f.age * 23 + i * 61) % 260)); y = Math.round(f.y - cy + 20 + i * 17);
      bx.globalAlpha = 0.8; thR('#ffffff', x - 30, y, 60, 3);
    }
    bx.globalAlpha = 1;
  }
});
var SHIP_CRATE = { dmg: 36, r: 16, g: 760, life: 5, back: true, backDmg: 3, draw: W9_CRATE.draw, land: W9_CRATE.land };
