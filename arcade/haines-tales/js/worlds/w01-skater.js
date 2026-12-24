'use strict';
// World 1, Haines Avenue. What rolls and what hangs there:
//
//   skater   an English bulldog on a skateboard, deadly serious about it. Pushes off twice, shoots along, rolls out panting.
//            A bounce on his head and the board goes on without him: whoever gets on it is carried, over nails as well.
//   piano    a black grand on two slings. Its link lets it go. It flattens what is under it, and then it is a thing to run over and play.
//   winch    what it hangs by. ONE letter against the red ball, or a landing on it, opens the brake.
//   boards   the removal men's fence. The piano goes through it, and so does he afterwards.

if (typeof sfxAdd === 'function') {
  sfxAdd('w01.roll', [0.11, 0.19, 1], function (t, B) { hiss('bandpass', 520, 430, 2, 0.13, 0.13, t, B); tone('square', 92, 84, 0.04, 0.05, t, B); tone('square', 88, 80, 0.04, 0.04, t + 0.06, B); });
  sfxAdd('w01.scoot', [0.12, 0.3, 1], function (t, B) { hiss('bandpass', 700, 2300, 2, 0.16, 0.24, t, B); hiss('bandpass', 3600, 2400, 5, 0.10, 0.12, t + 0.05, B); tone('triangle', 170, 260, 0.08, 0.12, t, B); });
  sfxAdd('w01.kickturn', [0.2, 0.3, 1], function (t, B) { hiss('bandpass', 1900, 900, 3, 0.13, 0.17, t, B); tone('triangle', 420, 300, 0.05, 0.16, t + 0.13, B); hiss('lowpass', 1500, 500, 1, 0.05, 0.22, t + 0.13, B); });
  sfxAdd('w01.woof', [0.3, 0.2, 1], function (t, B) { tone('sawtooth', 190, 92, 0.12, 0.20, t, B); hiss('bandpass', 620, 330, 2, 0.12, 0.26, t, B); tone('square', 105, 66, 0.10, 0.12, t + 0.02, B); });
  sfxAdd('w01.pantdog', [0.2, 0.24, 1], function (t, B) { hiss('bandpass', 1500, 900, 2, 0.07, 0.10, t, B); hiss('bandpass', 1000, 1500, 2, 0.06, 0.07, t + 0.11, B); });
  sfxAdd('w01.whine', [0.5, 0.6, 1], function (t, B) { tone('sine', 620, 940, 0.16, 0.12, t, B); tone('sine', 940, 520, 0.38, 0.13, t + 0.15, B); });
  sfxAdd('w01.clatter', [0.12, 0.46, 0], function (t, B) { for (var i = 0; i < 4; i++) { tone('triangle', 520 - i * 60, 380 - i * 40, 0.05, 0.16 - i * 0.03, t + i * i * 0.022 + i * 0.05, B); hiss('bandpass', 1500, 900, 3, 0.04, 0.18 - i * 0.03, t + i * i * 0.022 + i * 0.05, B); } });
  sfxAdd('w01.nails', [0.07, 0.1, 0], function (t, B) { tone('square', 1900, 1500, 0.03, 0.05, t, B); hiss('bandpass', 4200, 3000, 6, 0.05, 0.13, t, B); });
  sfxAdd('w01.brake', [0.3, 0.36, 0], function (t, B) { tone('square', 240, 130, 0.07, 0.16, t, B); hiss('bandpass', 1300, 700, 3, 0.08, 0.32, t, B); for (var i = 0; i < 8; i++) tone('square', 640 + i * 40, 520, 0.02, 0.07, t + 0.08 + i * 0.045 * (1 - i * 0.05), B); });
  sfxAdd('w01.squeal', [0.4, 0.6, 0], function (t, B) { tone('sawtooth', 700, 1750, 0.48, 0.07, t, B); tone('square', 1050, 2300, 0.46, 0.035, t + 0.02, B); hiss('bandpass', 2300, 4200, 4, 0.46, 0.12, t, B); });
  sfxAdd('w01.plunge', [0.3, 0.46, 0], function (t, B) { tone('sine', 900, 210, 0.42, 0.13, t, B); tone('triangle', 905, 214, 0.42, 0.05, t, B); });
  // Every string at once, and the box they were in.
  sfxAdd('w01.pianocrash', [0.4, 1.75, 0], function (t, B) {
    tone('sine', 96, 34, 0.5, 0.46, t, B); hiss('lowpass', 1700, 160, 1, 0.36, 0.44, t, B); hiss('bandpass', 2700, 900, 2, 0.16, 0.24, t + 0.02, B);
    [65, 98, 139, 185, 233, 311, 415, 494, 622].forEach(function (f, i) { tone('triangle', f, f * 0.985, 1.7 - i * 0.12, 0.13 - i * 0.007, t + 0.01 + i * 0.012, B, i * 9 - 30); });
    tone('sawtooth', 82, 78, 0.9, 0.05, t + 0.03, B);
    for (var i = 0; i < 5; i++) tone('triangle', 1560 - i * 170, 1500 - i * 170, 0.14, 0.05, t + 0.42 + i * 0.09, B);
  });
  sfxAdd('w01.splinter', [0.2, 0.4, 0], function (t, B) { hiss('bandpass', 1300, 420, 1, 0.15, 0.42, t, B); for (var i = 0; i < 6; i++) { tone('square', 340 - i * 28, 180, 0.03, 0.10, t + 0.02 + i * 0.045, B); hiss('bandpass', 2400 - i * 180, 1300, 4, 0.04, 0.16, t + 0.03 + i * 0.05, B); } });
  sfxAdd('w01.plank', [0.08, 0.2, 0], function (t, B) { tone('triangle', 210, 160, 0.09, 0.24, t, B); hiss('lowpass', 1200, 400, 1, 0.05, 0.22, t, B); tone('triangle', 330, 300, 0.05, 0.08, t + 0.05, B); });
  // Eight keys, none of them quite in tune, and what one hears of the frame when the hammer is loose.
  [131, 156, 175, 208, 233, 277, 330, 370].forEach(function (f, i) {
    sfxAdd('w01.key' + i, [0.05, 0.6, 0], function (t, B) { tone('triangle', f * 2, f * 1.985, 0.55, 0.22, t, B, i % 3 * 22 - 20); tone('sine', f * 4.05, f * 4, 0.25, 0.07, t, B); tone('square', f, f, 0.05, 0.05, t, B); hiss('bandpass', 1800, 900, 4, 0.03, 0.10, t, B); });
  });
}

var W1S = {
  ink: '#1c1626', wood: '#b87c48', woodHi: '#e4b478', woodLo: '#7a4a30', deck: '#2fa39a', deckHi: '#8fe8cc', deckLo: '#1d5f6a', wheel: '#f08a30', wheelHi: '#ffd070',
  fur: '#e8d8bc', furHi: '#fff6e0', furLo: '#b08e70', tan: '#b8784a', nose: '#2c2030', tongue: '#e8687c', black: '#262638', blackHi: '#5c6480', blackLo: '#161420',
  ivory: '#fff4dc', rope: '#c49a60', ropeHi: '#f0d098', ropeLo: '#7a5434', red: '#d8443c', redHi: '#ff9478', steel: '#6c7c94', steelHi: '#b4c4d4', steelLo: '#3c465a', dust: '#d8ccb8'
};

// ===========================================================================
// THE BOARD, without its dog. It rolls so many tiles at its own speed, faster for whoever leans the way it goes. Nails are only a
// rough road to it. At a wall it tips over and throws him up; what stands in its way it takes off its feet.
//   s0: 0 rolling, 1 tipped over, 2 standing.  s1: which way.  n0: px left to roll.  n1: whose it was, his place in Foes plus one
//   v0 its speed, v1 falling, v2 how far the wheels have turned, s2 1 on nails, t1 since it tipped, t2 the next sound
// ===========================================================================
var DECK = 15;                           // px from the ground to what he stands on
var TH_SKATEBOARD = thingKind({
  id: 'skateboard', name: 'Skateboard', w: 2, h: 1, own: true,
  props: {},
  reset: function (t) { t.s1 = 1; t.h = DECK; t.n2 = 288; },
  respawn: function (t) { boardLost(t); },
  surface: function (t, s) {
    if (t.s0 === 1) return false;
    s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y;
    if (t.rider && !(Input.kx * t.s1 < -0.3)) s.grip = 0;       // leaning into it is riding it, and not running off its nose
    return true;
  },
  step: stepSkateboard,
  land: function (t, e) {
    if (e !== P) return;
    thingSfx(t, 'w01.clatter'); fxDust(P.x + P.w * 0.5, t.y + DECK, -t.s1, 3, W1S.dust);
    if (t.s0 === 2) { t.s0 = 0; t.s1 = P.facing; t.n0 = TS * 12; t.v0 = t.s1 * 120; }           // a standing one goes where he looks
  },
  draw: boardDraw
});
function boardLost(t) {
  var f = t.n1 > 0 ? Foes.a[t.n1 - 1] : null;
  t.gone = true;
  if (f && f.kind === FOE_SKATER && f.alive && f.s0 >= 5) foeRevive(f);
}
function boardOff(f, dir) {
  var t = thingSpawn(TH_SKATEBOARD, f.x + f.w * 0.5 - TS, f.y + f.h - DECK, TS * 2);
  if (!t) return null;
  t.h = DECK; t.s1 = dir || f.facing; t.v0 = t.s1 * f.num.board; t.n0 = f.num.far * TS; t.n1 = Foes.a.indexOf(f) + 1; t.n2 = f.num.board;
  thingSfx(t, 'w01.clatter');
  return t;
}
// The road under it: the highest footing under its length. Nails count as road, and are seen a little before they are there.
function boardRoad(t, dir) {
  var feet = t.y + DECK, best = 1e9, a = Math.floor((t.x + 3) / TS), b = Math.floor((t.x + t.w - 4) / TS), c, r, i, s, v;
  var a2 = dir < 0 ? Math.floor((t.x - 26) / TS) : a, b2 = dir > 0 ? Math.floor((t.x + t.w + 26) / TS) : b;
  t.s2 = 0;
  for (c = a2; c <= b2; c++) {
    r = Math.floor((feet - 2) / TS);
    if (tileAt(c, r) === HAZARD) { while (tileAt(c, r - 1) === HAZARD) r--; best = Math.min(best, r * TS); if (c >= a && c <= b) t.s2 = 1; continue; }
    if (c < a || c > b) { if (tileAt(c, r + 1) === HAZARD && best > (r + 1) * TS && Math.abs(feet - (r + 1) * TS) < 6) best = (r + 1) * TS; continue; }
    if (isBlocking(tileAt(c, r))) continue;                      // a wall, not a road
    for (r = Math.floor((feet + 1) / TS); r < World.h; r++) { v = tileAt(c, r); if (isBlocking(v) || v === ONEWAY || v === HAZARD) { if (r * TS < best) best = r * TS; if (v === HAZARD && r * TS <= feet + 2) t.s2 = 1; break; } }
  }
  var mid = t.x + t.w * 0.5;
  for (i = 0; i < Surf.n; i++) { if (Surf.a[i].kind === TH_SKATEBOARD) continue; s = Surf.a[i].sf; if (mid < s.x0 || mid > s.x1) continue; v = surfTop(s, mid, 0); if (v >= feet - 14 && v < best) best = v; }
  return best;
}
function boardTip(t) {
  var x = t.s1 > 0 ? t.x + t.w : t.x;
  t.s0 = 1; t.t1 = 0; t.v0 = 0;
  thingSfx(t, 'w01.clatter'); fxSpark(x, t.y, -t.s1, 6); fxDust(x, t.y + DECK, -t.s1, 5, W1S.dust); feelShake(0.15);
  if (t.rider) { P.surfT = 0; surfaceThrow(P, 640, 0); P.vx = t.s1 * 150; }                            // he goes on without it
}
function stepSkateboard(t, dt) {
  var on = t.rider, dir = t.s1, want, feet, road, lean = Input.kx * dir > 0.3, i, f;
  if (t.y > World.py + 100 || t.x > World.px + 60 || t.x + t.w < -60) { t.gone = true; if (on) playerUnride(); return; }
  t.t1 += dt;
  if (t.t2 > 0) t.t2 -= dt;
  if (t.s0 !== 1) boardMount(t, dir);
  on = on && P.ride === t;
  // How fast
  want = t.s0 === 0 ? dir * (on ? lean ? t.n2 * 1.5 : t.n2 : t.n2 * 0.7) : 0;               // nobody on it: he can catch it up
  // He jumped off it, over something: it waits for him, right under his feet, so far as wheels can.
  if (on) t.t0 = 0.9; else if (t.t0 > 0) {
    t.t0 -= dt;
    if (P.grounded || P.knockT > 0 || P.ride) t.t0 = 0;
    else if (t.s0 === 0) want = dir * Math.max(110, Math.min(t.n2 * 1.55, (P.vx + (P.x + P.w * 0.5 - t.x - t.w * 0.5) * 7) * dir));
  }
  if (t.s0 === 2 && on && lean && Math.abs(t.v0) < 330) { t.s0 = 0; t.n0 = TS * 12; }              // he pushes on: it never stops under him
  t.v0 = approach(t.v0, want, (t.s0 === 0 ? (t.t0 > 0 && !on ? 2600 : 900) : 380) * dt);
  if (t.s0 === 0) { t.n0 -= Math.abs(t.v0) * dt; if (t.n0 <= 0) t.s0 = 2; }
  // Up and down
  road = boardRoad(t, t.v0 ? dir : 0); feet = t.y + DECK;
  if (feet > road + 0.01) { t.y = Math.max(road, feet - 460 * dt) - DECK; t.v1 = 0; }
  else if (feet < road - 0.01) {
    t.v1 = Math.min(1100, t.v1 + 2800 * dt); feet += t.v1 * dt;
    if (feet >= road) { feet = road; if (t.v1 > 260) { thingSfx(t, 'w01.clatter'); fxDust(t.x + 32, road, dir, 4, W1S.dust); } t.v1 = 0; }
    t.y = feet - DECK;
  } else t.v1 = 0;
  // Along
  if (t.v0) {
    var dx = t.v0 * dt, nose = dir > 0 ? t.x + t.w + dx - 1 : t.x + dx;
    if (t.s0 !== 1 && isBlocking(tileAt(Math.floor(nose / TS), Math.floor((t.y + DECK - 5) / TS)))) {
      t.x = dir > 0 ? Math.floor(nose / TS) * TS - t.w : (Math.floor(nose / TS) + 1) * TS;
      if (Math.abs(t.v0) > 60) boardTip(t); else { t.v0 = 0; t.s0 = 2; }
    } else t.x += dx;
    t.v2 += dx;
  }
  if (t.s0 !== 1 && Math.abs(t.v0) > 90 && t.t2 <= 0) {
    t.t2 = t.s2 ? 0.075 : 0.13; thingSfx(t, t.s2 ? 'w01.nails' : 'w01.roll');
    if (t.s2) fxSpark(t.x + 32 - dir * 18, t.y + DECK, -dir, 2);
  }
  // Whoever leans the way it goes stays in the middle of it.
  if (on && t.s0 !== 1) {
    if (!(Input.kx * dir < -0.3)) P.vx = Math.max(-150, Math.min(150, (t.x + t.w * 0.5 - P.x - P.w * 0.5) * 9));
    if (lean && t.s0 === 0) P.facing = dir;
  }
  // Skittles. Its own dog it does not know.
  if (t.s0 !== 1 && Math.abs(t.v0) > 150) for (i = 0; i < Foes.n; i++) {
    f = Foes.a[i];
    if (!f.alive || i === t.n1 - 1 || f.def.boss || f.hurtT > 0 || f.x + f.w < t.x + (on && dir < 0 ? -26 : 6) || f.x > t.x + t.w - (on && dir > 0 ? -26 : 6) || f.y > t.y + DECK + (on ? 36 : 0) || f.y + f.h < t.y + (on ? -44 : 2) || foeUntouchable(f)) continue;    // with him on it, and before it, one that leaps at him as well
    foeHurt(f, 3, dir, 'blast'); foeSound(f, 'stomp'); fxStar(f.x + f.w * 0.5, f.y + f.h, 4);
  }
}
// Running the way it goes and into the back of it, or caught up by it, he steps up on to it: it is no higher than a kerb.
function boardMount(t, dir) {
  if (P.ride || !P.grounded || P.knockT > 0 || P.surfT > 0 || P.dropThrough || P.crouch || Input.kx * dir < 0.3) return;
  if (Math.abs(P.y + P.h - t.y - DECK) > 3 || P.x + P.w < t.x + 8 || P.x > t.x + t.w - 8 || t.s0 === 2 && t.t1 < 0.3) return;
  if (blockedBox(P.x, t.y - P.h, P.w, P.h)) return;
  P.y = t.y - P.h - 0.01; P.vy = 0;
}

// ===========================================================================
// THE SKATER.  s0: 0 rolling, 1 pushing off, 2 shooting along, 3 rolling out, 4 kick-turn, 5 off the board and dizzy, 6 after it, 7 it is gone
//              t0 how long is left, t1 until he looks for him again, n0 his board, its place in Things plus one, n1 1 he hit somebody
//              v0 how far the wheels have turned, s2 the push he is at
// ===========================================================================
var SKATER_LOW = 36;                     // px high without the board
function skaterEdge(f, dir, ahead) {
  var x = (dir > 0 ? f.x + f.w : f.x) + dir * ahead, tx = Math.floor(x / TS), ty = Math.floor((f.y + f.h - 3) / TS);
  if (isBlocking(tileAt(tx, ty))) return false;                 // a wall is no edge: he finds out by himself
  return w2Edge(f, dir, ahead) || tileAt(tx, ty) === HAZARD || tileAt(tx, ty + 1) === HAZARD;
}
function skaterTurn(f) { f.s0 = 4; f.t0 = 0.4; f.vx = 0; f.hitX = 0; foeSound(f, 'w01.kickturn'); }
function skaterOff(f, dir) {
  var t = boardOff(f, dir), feet = f.y + f.h;
  f.n0 = t ? Things.a.indexOf(t) + 1 : 0;
  f.s0 = 5; f.h = SKATER_LOW; f.y = feet - f.h; f.vx = 0;
}
function skaterBoard(f) { var t = f.n0 > 0 ? Things.a[f.n0 - 1] : null; return t && t.kind === TH_SKATEBOARD && !t.gone && t.n1 === Foes.a.indexOf(f) + 1 ? t : null; }
function skaterSees(f) { return foeSees(f, f.num.see * TS) && Math.abs(P.y + P.h - f.y - f.h) < TS * 1.3; }
function stepSkater(f, dt) {
  var n = f.num, d = f.facing, home = f.homeX + f.w * 0.5, leash = f.leash || n.leash * TS, mid = f.x + f.w * 0.5;
  if (f.t1 > 0) f.t1 -= dt;
  if (f.vt > 0) f.vt -= dt;
  if (f.s0 >= 5) { skaterAfoot(f, dt); return; }
  if (f.s0 === 0) {
    if (f.grounded && f.hurtT <= 0) {
      if (f.hitX === d || skaterEdge(f, d, 8) || (mid - home) * d > leash) { skaterTurn(f); foeGravity(f, dt, TUNE.dogGravity); return; }
      f.vx = d * n.speed;
      if (w2Floor((d > 0 ? f.x + f.w : f.x) + d * 4, f.y + f.h - 4, TS * 1.2) > f.y + f.h + 10) { f.vy = -190; f.grounded = false; }     // down a kerb he hops
      if (f.vt <= 0 && Math.abs(P.x - f.x) < TS * 14) { foeSound(f, 'w01.roll'); f.vt = 0.17; }
      if (f.t1 <= 0 && skaterSees(f)) { f.s0 = 1; f.s2 = 0; w2Turn(f); foeSound(f, 'w01.woof'); }
    }
  } else if (f.s0 === 1) {
    if (!foeTell(f, n.tell)) {
      f.s0 = 2; f.t0 = n.go; f.n1 = 0; f.vt = 0; foeSound(f, 'w01.scoot'); fxDust(mid - d * 20, f.y + f.h, -d, 8, W1S.dust); fxSpark(mid - d * 18, f.y + f.h, -d, 6);
    } else {
      var k = 1 - f.tellT / f.tellDur, push = k > 0.52 ? 2 : k > 0.14 ? 1 : 0;
      if (push > f.s2) { f.s2 = push; foeSound(f, 'w01.scoot'); fxSpark(mid - d * 18, f.y + f.h, -d, 5); fxDust(mid - d * 20, f.y + f.h, -d, 3, W1S.dust); f.vx = d * (30 + push * 30); }
      if (f.grounded) f.vx = skaterEdge(f, d, 8) ? 0 : f.vx * 0.94;
    }
  } else if (f.s0 === 2) {
    f.t0 -= dt;
    if (f.grounded) f.vx = d * n.dash;
    if (f.vt <= 0) { foeSound(f, 'w01.roll'); f.vt = 0.1; fxDust(mid - d * 22, f.y + f.h, -d, 2, W1S.dust); }
    if (aabbOverlap(P, f) && (P.invulnT <= 0 || P.knockT > 0)) f.n1 = 1;          // the blow lands after this step: his flying off tells it too
    if (f.hitX === d) {                                          // a wall: it had not been there a moment ago
      foeSound(f, 'w01.clatter'); feelShake(0.2); fxStar(d > 0 ? f.x + f.w : f.x, f.y + f.h * 0.4, 5); fxSpark(d > 0 ? f.x + f.w : f.x, f.y + f.h * 0.6, -d, 6);
      f.s0 = 3; f.t0 = n.rest; f.stunT = 0.9; f.vx = -d * 90; f.vy = -160; f.grounded = false; f.hitX = 0;
    } else if (f.t0 <= 0 || (f.grounded && skaterEdge(f, d, 26))) { f.s0 = 3; f.t0 = n.rest; if (f.n1) foeSound(f, 'w01.woof'); if (f.t0 > 0) foeSound(f, 'w01.kickturn'); }
  } else if (f.s0 === 3) {
    f.t0 -= dt;
    if (f.grounded) { f.vx *= 0.955; if (skaterEdge(f, d, 10) || f.hitX === d) f.vx = 0; }
    w2Pant(f); if (f.vt <= 0) { foeSound(f, 'w01.pantdog'); f.vt = 0.32; }
    if (f.t0 <= 0) { f.t1 = n.again; f.s0 = 0; if ((P.x + P.w * 0.5 - mid) * d < 0) skaterTurn(f); }
  } else {
    f.t0 -= dt; if (f.grounded) f.vx = 0;
    if (f.t0 <= 0.2 && f.facing === d && f.t2 !== 1) { f.facing = -d; f.t2 = 1; }
    if (f.t0 <= 0) { f.s0 = 0; f.t2 = 0; }
  }
  f.v0 += f.vx * dt;
  foeGravity(f, dt, TUNE.dogGravity);
}
// Without it he has no time for the mail: he wants his board back.
function skaterAfoot(f, dt) {
  var t = skaterBoard(f), n = f.num, mid = f.x + f.w * 0.5, dx, d;
  if (f.s0 === 5) { f.s0 = 6; foeSound(f, 'w01.woof'); }
  if (!t) {
    if (f.s0 !== 7) { f.s0 = 7; f.vt = 0.3; }
    if (f.grounded) f.vx = 0;
    if (f.vt <= 0) { foeSound(f, 'w01.whine'); f.vt = 2.6; }
    foeGravity(f, dt, TUNE.dogGravity); return;
  }
  dx = t.x + t.w * 0.5 - mid; d = dx > 0 ? 1 : -1;
  f.s0 = 6;
  if (f.grounded && f.hurtT <= 0) {
    if (Math.abs(dx) > 4) f.facing = d;
    if (Math.abs(dx) < 16 && !t.rider && Math.abs(t.y + DECK - f.y - f.h) < 8) {
      if (Math.abs(t.v0) < 200 && !blockedBox(f.x, f.y + f.h - TS * f.def.h, f.w, TS * f.def.h)) {     // on again, and nothing has happened
        var feet = f.y + f.h; t.gone = true; f.n0 = 0; f.h = TS * f.def.h; f.y = feet - f.h; f.s0 = 0; f.t1 = n.again; f.t2 = 0; f.facing = t.s1; f.landT = 0.11; foeSound(f, 'w01.clatter'); foeGravity(f, dt, TUNE.dogGravity); return;
      }
      f.vx = 0;
    } else if (skaterEdge(f, d, 8)) { f.vx = 0; if (f.vt <= 0) { foeSound(f, 'w01.whine'); f.vt = 2; } }
    else if (f.hitX === d) { if (f.vy >= 0) { f.vy = -520; f.grounded = false; f.vx = d * n.trot; } }
    else { f.vx = d * n.trot; if (f.vt <= 0) { foeSound(f, 'w01.woof'); f.vt = t.rider ? 0.7 : 1.6; } }
  } else if (!f.grounded && f.hurtT <= 0) f.vx = d * n.trot;
  f.v0 += f.vx * dt;
  foeGravity(f, dt, TUNE.dogGravity);
}
var FOE_SKATER = foeKind({
  id: 'skater', name: 'BULLDOG ON A SKATEBOARD', w: 1.6, h: 1.5, hp: 3, score: 150, col: '#e8d8bc', stun: 2,
  touch: function (f) { return f.s0 >= 3 && f.s0 !== 4 ? 0 : 15; },          // out of breath, or without his board, he hurts nobody
  // speed, dash, board: px/s. far: tiles the empty board rolls. see, leash: tiles.
  num: { speed: 176, see: 14, tell: 0.8, dash: 352, go: 1.2, rest: 1.1, again: 0.9, leash: 12, board: 288, far: 27, trot: 210 },
  revive: function (f) { f.t1 = 0.5; },
  step: stepSkater,
  hit: function (f, how, dirX) {
    if (how === 'stomp') { if (f.s0 < 5) { skaterOff(f, P.facing || f.facing); var b = skaterBoard(f); if (b) b.t0 = 0.9; } else foeSound(f, 'w01.whine'); return; }
    if (f.s0 < 5) fxDust(f.x + f.w * 0.5, f.y + f.h, dirX, 3, W1S.dust);
  },
  dead: function (f) { if (f.s0 < 5) boardOff(f, P.facing || f.facing); foeSound(f, 'w01.whine'); },
  anim: function (f) {
    if (f.s0 >= 5) {
      if (f.stunT > 0) return 'skater.dizzy';
      if (f.hurtT > 0) return 'skater.dizzy';
      if (f.s0 === 7 || (f.grounded && Math.abs(f.vx) < 8)) return 'skater.sad';
      f.rate = 1.1; return 'skater.trot';
    }
    if (f.stunT > 0 || (f.hurtT > 0 && f.s0 !== 1 && f.s0 !== 2)) return 'skater.hurt';
    if (f.s0 === 1) { var k = 1 - f.tellT / Math.max(0.01, f.tellDur), q = k < 0.14 ? 0 : k < 0.52 ? (k - 0.14) / 0.38 : (k - 0.52) / 0.48; return w2Pose(f, 'skater.push', k < 0.14 ? 0.1 : [0.3, 0.55, 0.55, 0.8, 0.1][Math.min(4, Math.floor(q * 5))]); }
    if (f.s0 === 2) return 'skater.dash';
    if (f.s0 === 3) return f.n1 ? 'skater.smug' : 'skater.rest';
    if (f.s0 === 4) return w2Pose(f, 'skater.turn', f.t0 > 0.3 ? 0.1 : f.t0 > 0.1 ? 0.5 : 0.9);
    return 'skater.move';
  },
  draw: function (f, cx, cy) { skaterPlain(f, cx, cy); }
});

// ===========================================================================
// THE PIANO.  s0: 0 hanging, 1 the rope runs out, 2 falling, 3 a wreck.  v0 px it has come down, v1 how fast, n0 px it has to go
//             t0 the clock of its state, n1 steps along the keys, n2 the key that sounded last plus one, t1 since then, t2 a knock: it swings
//             s1 which side he is pushed out to
// ===========================================================================
var PIANO_WRECK = 64;
function pianoGround(t) {
  if (t.num.drop > 0) return t.num.drop * TS;
  var cols = t.w / TS, r, c, k;
  for (r = Math.floor((t.homeY + TS * 3) / TS); r < World.h; r++) {
    for (c = k = 0; c < cols; c++) if (tileAt(t.tx + c, r) === SOLID) k++;
    if (k * 2 >= cols) return r * TS - t.homeY - TS * 3;
  }
  return (World.h + 4) * TS - t.homeY;
}
// The three of them are one machine: back at a flag before the first of it, all of it is as it was; after that, none of it.
function pianoAgain(t) {
  var x = t.homeX, i, u;
  if (t.link) for (i = 0; i < Things.n; i++) { u = Things.a[i]; if (u.link === t.link && !u.gone && (u.kind === TH_PIANO || u.kind === TH_WINCH || u.kind === TH_BOARDS)) x = Math.min(x, u.homeX); }
  return P.x + P.w * 0.5 < x;
}
var TH_PIANO = thingKind({
  id: 'piano', name: 'Piano on a rope', w: 5, h: 3, link: 1,
  tip: 'A grand piano hanging in the air. When its link rings (a winch, a bell) the rope runs out and it falls: flat goes every enemy and every fence of boards under it, never he. Then he can run over it, and every step is a note.',
  props: { drop: { def: 0, min: 0, max: 40, step: 1, name: 'Falls this far (rows, 0 is to the ground)' } },
  reset: function (t) { t.h = TS * 3; t.x = t.px = t.homeX; t.y = t.py = t.homeY; t.v0 = t.v1 = 0; t.s0 = 0; t.on = false; t.n1 = t.n2 = 0; t.t0 = 0; t.t1 = 9; t.t2 = 0; t.n0 = pianoGround(t); },
  respawn: function (t) { if (t.s0 && pianoAgain(t)) t.def.reset(t); },
  signal: function (t, on) { if (on && !t.s0) { t.s0 = 1; t.t0 = 0; t.on = true; thingSfx(t, 'w01.squeal'); feelShake(0.08); } },
  surface: function (t, s) { s.x0 = t.x + (t.s0 === 3 ? 0 : 4); s.x1 = t.x + t.w - (t.s0 === 3 ? 0 : 4); s.y0 = s.y1 = t.y; if (t.s0 === 3) s.vx = s.vy = 0; return true; },
  land: function (t, e, speed) { if (e === P) { pianoKey(t, 0); if (t.s0 === 3 && speed > 500) pianoKey(t, 3); t.t2 = 0.5; } },
  mail: function (t, m) {
    if (t.t1 < 0.12) return t.s0 !== 3;
    pianoNote(t, m.x); t.t2 = 0.6; fxChips(m.x, m.y, 1, W1S.ivory);
    return t.s0 !== 3;                                          // a wreck stops no letters, it only answers
  },
  step: function (t, dt) {
    var i, f, foot, was, x;
    t.t0 += dt; t.t1 += dt; if (t.t2 > 0) t.t2 -= dt;
    if (t.s0 === 1) {
      t.v0 = Math.min(1, t.t0 / 0.5) * 10 + (Math.floor(t.t0 * 40) & 1) * 2;                 // a hand's breadth, in jerks
      t.y = t.homeY + t.v0;
      if (t.t0 >= 0.5) { t.s0 = 2; t.t0 = 0; t.v1 = 120; thingSfx(t, 'w01.plunge'); }
      return;
    }
    if (t.s0 === 2) {
      was = t.homeY + t.v0 + TS * 3;
      t.v1 = Math.min(1000, t.v1 + 2600 * dt); t.v0 = Math.min(t.n0, t.v0 + t.v1 * dt); t.y = t.homeY + t.v0; foot = t.y + TS * 3;
      pianoClears(t, was, foot);
      for (i = 0; i < Foes.n; i++) {
        f = Foes.a[i];
        if (!f.alive || f.def.boss || f.x + f.w <= t.x + 6 || f.x >= t.x + t.w - 6 || foot < f.y + 4 || f.y + f.h < t.y) continue;
        f.squashT = 0.22; foeHurt(f, 99, f.x + f.w * 0.5 < t.x + t.w * 0.5 ? -1 : 1, 'blast');
      }
      pianoAside(t, dt);
      if (t.v0 >= t.n0) pianoLands(t, foot);
      return;
    }
    if (t.s0 !== 3) return;
    if (t.t0 < 0.4) pianoAside(t, dt);
    if (t.rider) { t.n1 += Math.abs(P.vx) * dt; if (t.n1 > 32) { t.n1 = 0; pianoNote(t, P.x + P.w * 0.5); } }
  },
  drawBack: pianoRope,
  draw: pianoDraw
});
// What is in its way: boards, and blocks that break.
function pianoClears(t, y0, y1) {
  var i, u, c, r;
  for (i = 0; i < Things.n; i++) { u = Things.a[i]; if (u.kind === TH_BOARDS && !u.s0 && !u.gone && u.homeX < t.x + t.w && u.homeX + (u.w - 26) > t.x && u.homeY <= y1 && u.homeY + u.h > y0 - TS * 3) boardsBreak(u, 0); }
  for (r = Math.floor(y0 / TS); r <= Math.floor((y1 - 1) / TS); r++) for (c = 0; c < t.w / TS; c++) if (tileAt(t.tx + c, r) === BREAK) blockHit(t.tx + c, r, 99);
}
// Never on his head: he finds himself beside it.
function pianoAside(t, dt) {
  if (P.ride === t || P.x + P.w <= t.x || P.x >= t.x + t.w || P.y + P.h <= t.y + 10 || P.y >= t.y + t.h) { t.s1 = 0; return; }
  if (!t.s1) t.s1 = P.x + P.w * 0.5 < t.x + t.w * 0.5 ? -1 : 1;
  var out = t.s1 < 0 ? t.x - P.w - P.x : t.x + t.w - P.x, vy = P.vy, x = P.x;
  if (P.ride) playerUnride();
  moveEntity(P, t.s1 * Math.min(Math.abs(out), 1000 * dt), 0); P.vy = vy;
  if (Math.abs(P.x - x) < 0.5 && Math.abs(out) > 1) t.s1 = -t.s1;
  if (P.vx * t.s1 < 120) P.vx = t.s1 * 120;
}
function pianoLands(t, foot) {
  var i, x = t.x + t.w * 0.5, on = P.ride === t;
  t.s0 = 3; t.t0 = 0; t.t2 = 0; t.y = foot - PIANO_WRECK; t.h = PIANO_WRECK;
  if (on) { P.y = Math.min(P.y, t.y - P.h); surfaceThrow(P, 620, 0); }
  sfx('w01.pianocrash', x, foot); feelHit(0.6, x, foot - 20); feelShake(1);
  if (typeof padRumble === 'function') padRumble(0.8, 0.3);
  for (i = 0; i < 5; i++) { fxCloud(t.x + 8, foot, -1, 2, W1S.dust); fxCloud(t.x + t.w - 8, foot, 1, 2, W1S.dust); }
  for (i = 0; i < 9; i++) { fxChips(t.x + 10 + i * (t.w - 20) / 8, foot - 40, 2, i % 3 ? W1S.ivory : W1S.black); }
  fxSpark(x, foot - 30, 0, 10, '#ffe08a'); fxStar(x, foot - 50, 6);
  for (i = 0; i < Things.n; i++) { var u = Things.a[i]; if (t.link && u.kind === TH_BOARDS && u.link === t.link && !u.s0 && Math.abs(u.homeX - x) < TS * 9) boardsBreak(u, 0); }
}
function pianoNote(t, x) { pianoKey(t, Math.max(0, Math.min(7, Math.floor((x - t.x) / t.w * 8)))); }
function pianoKey(t, k) { t.n2 = k + 1; t.t1 = 0; sfx('w01.key' + k, t.x + (k + 0.5) * t.w / 8, t.y); if (t.s0 === 3) fxChips(t.x + (k + 0.5) * t.w / 8, t.y + 6, 1, k & 1 ? W1S.black : W1S.ivory); }

// ===========================================================================
// THE WINCH.  s0: 0 wound up, 1 let go.  t0 since then, v0 how far the lever has come over (0 to 1), v1 how far the drum has turned, n0 rope left
// ===========================================================================
var TH_WINCH = thingKind({
  id: 'winch', name: 'Hand winch', w: 2, h: 2, link: 1,
  tip: 'The removal men\'s winch. One letter against it, or landing on its lever, opens the brake and rings everything with its link number, once. Give the piano the same number.',
  props: {},
  reset: function (t) { t.s0 = 0; t.t0 = 0; t.v0 = 0; t.v1 = 0; t.n0 = 1; t.on = false; t.t1 = P.fxTossAnim; },
  respawn: function (t) { if (t.s0 && pianoAgain(t)) t.def.reset(t); },
  aim: function (t) { return t.s0 === 0; },
  surface: function (t, s) { s.x0 = t.x + 6; s.x1 = t.x + 56; s.y0 = s.y1 = t.y + (t.s0 ? 21 : 6); s.vx = s.vy = 0; return true; },
  land: function (t, e) { if (e === P) winchOpen(t); },
  zone: function (t) { if (t.t1 > t.t2) winchOpen(t); },       // thrown from right against it, the letter leaves his hand past it
  mail: function (t) { if (t.s0) return false; winchOpen(t); return true; },
  blast: function (t) { winchOpen(t); },
  step: function (t, dt) {
    t.t2 = t.t1; t.t1 = P.fxTossAnim;
    if (!t.s0) return;
    t.t0 += dt; t.v0 = Math.min(1, t.v0 + dt * 9);
    if (t.n0 > 0) { t.n0 = Math.max(0, t.n0 - dt / 1.1); t.v1 += dt * (8 + 34 * Math.sin(Math.min(1, t.t0 / 0.8) * 1.57)); if ((t.t0 * 60 | 0) % 5 === 0) puff(t.x + 30, t.y + 34, 0, -50, 1, '#ffffff'); }
  },
  draw: winchDraw
});
function winchOpen(t) {
  if (t.s0) return;
  t.s0 = 1; t.t0 = 0; t.on = true;
  thingSfx(t, 'w01.brake'); fxSpark(t.x + t.w - 12, t.y + 12, 0, 8); fxStar(t.x + t.w - 12, t.y + 8, 3); feelShake(0.12);
  thingSignal(t.link, true);
}

// ===========================================================================
// THE BOARDS.  s0: 0 up, 1 matchwood.  t1 a knock, t0 since they broke, n0 how often the link has rung
// ===========================================================================
var BOARDS_EDGE = 13;                    // letters stop at the wood, so its box is that much wider
var TH_BOARDS = thingKind({
  id: 'boards', name: 'Fence of boards', w: 2, h: 4, stretch: 'xy', link: 1,
  tip: 'Shuts the way. A piano that falls on it or beside it, with the same link number, makes matchwood of it; so does a package, or the link ringing a second time (the first time, where there is no piano). Its foot goes on the ground.',
  props: {},
  reset: function (t) { t.w = ((t.spec.w | 0) || 2) * TS + BOARDS_EDGE * 2; t.x = t.px = t.homeX - BOARDS_EDGE; t.s0 = 0; t.t0 = t.t1 = 0; t.n0 = 0; t.on = false; boardsCells(t, true); },
  respawn: function (t) { if (t.s0 && pianoAgain(t) && thingClear(t.homeX, t.homeY, t.w - BOARDS_EDGE * 2, t.h)) t.def.reset(t); else if (!t.s0) t.n0 = pianoAgain(t) ? 0 : t.n0; },
  signal: function (t, on) {
    if (!on || t.s0) return;
    t.n0++;
    for (var i = 0, p = 0; i < Things.n; i++) if (Things.a[i].kind === TH_PIANO && Things.a[i].link === t.link) p = 1;
    if (t.n0 > p) boardsBreak(t, 1);
  },
  mail: function (t, m) { if (t.s0) return false; t.t1 = 0.25; sfx('w01.plank', m.x, m.y); fxDust(m.x, m.y, m.vx > 0 ? -1 : 1, 2, W1S.woodHi); return true; },
  blast: function (t) { boardsBreak(t, 1); },
  step: function (t, dt) { if (t.t1 > 0) t.t1 -= dt; if (t.s0) t.t0 += dt; },
  draw: boardsDraw
});
function boardsCells(t, on) { var w = Math.round((t.w - BOARDS_EDGE * 2) / TS), h = Math.round(t.h / TS), r, c; for (r = 0; r < h; r++) for (c = 0; c < w; c++) thingSolid(t.tx + c, t.ty + r, on); }
function boardsBreak(t, dir) {
  if (t.s0) return;
  t.s0 = 1; t.t0 = 0; t.on = true; boardsCells(t, false);
  var w = t.w - BOARDS_EDGE * 2, r; sfx('w01.splinter', t.homeX + w * 0.5, t.homeY + t.h * 0.5); feelShake(0.35);
  for (r = 0; r < t.h; r += 20) { fxChips(t.homeX + w * 0.5, t.homeY + r + 10, 3, r % 40 ? W1S.wood : W1S.woodHi); fxDust(t.homeX + w * 0.5, t.homeY + r + 10, r % 40 ? -1 : 1, 1, W1S.dust); }
}

// ---------------------------------------------------------------------------
// DRAWING. Every sheet is painted by design/art/w01-skater.js; without them the plain shapes below stand in.
// ---------------------------------------------------------------------------
if (typeof sprAdd === 'function') {
  [['move', 6, 10, 1], ['push', 4, 10, 1], ['dash', 4, 16, 1], ['rest', 4, 7, 1], ['smug', 2, 5, 1], ['turn', 3, 8, 0], ['hurt', 2, 10, 1], ['dizzy', 4, 6, 1], ['trot', 6, 14, 1], ['sad', 2, 1.5, 1], ['die', 4, 8, 0]].forEach(function (c, i) {
    sprAdd({ sheet: 'w01-skater.png', clip: 'skater.' + c[0], x: 0, y: i * 76, w: 92, h: 76, frames: c[1], fps: c[2], loop: !!c[3], ox: 46, oy: 74 });
  });
  sprAdd([
    { sheet: 'w01-skaterboard.png', clip: 'w01.skateboard', x: 0, y: 0, w: 72, h: 24, frames: 5, ox: 36, oy: 23 },
    { sheet: 'w01-piano.png', clip: 'w01.piano', x: 0, y: 0, w: 176, h: 192, frames: 1, ox: 8, oy: 92 },
    { sheet: 'w01-pianowreck.png', clip: 'w01.pianowreck', x: 0, y: 0, w: 208, h: 112, frames: 1, ox: 24, oy: 44 },
    { sheet: 'w01-pianomouse.png', clip: 'w01.pianomouse', x: 0, y: 0, w: 28, h: 22, frames: 4, ox: 14, oy: 19 },
    { sheet: 'w01-pianorope.png', clip: 'w01.pianorope', x: 0, y: 0, w: 8, h: 32, frames: 1, ox: 4, oy: 0 },
    { sheet: 'w01-pianowinch.png', clip: 'w01.pianowinch', x: 0, y: 0, w: 88, h: 84, frames: 9, ox: 12, oy: 16 },
    { sheet: 'w01-pianofence.png', clip: 'w01.pianofence.top', x: 0, y: 0, w: 16, h: 40, frames: 6, ox: 0, oy: 8 },
    { sheet: 'w01-pianofence.png', clip: 'w01.pianofence.mid', x: 0, y: 40, w: 16, h: 32, frames: 6, ox: 0, oy: 0 },
    { sheet: 'w01-pianofence.png', clip: 'w01.pianofence.foot', x: 0, y: 72, w: 16, h: 32, frames: 6, ox: 0, oy: 0 },
    { sheet: 'w01-pianofence.png', clip: 'w01.pianofence.rail', x: 0, y: 104, w: 64, h: 12, frames: 1, ox: 0, oy: 0 },
    { sheet: 'w01-pianofence.png', clip: 'w01.pianofence.stump', x: 0, y: 118, w: 16, h: 22, frames: 4, ox: 0, oy: 22 }
  ]);
}
function boardDraw(t, cx, cy) {
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy), i, q;
  // tipped over: up on its end against the wall for a blink, then on its back
  if (t.s0 === 1 && t.t1 < 0.28) {
    bx.save(); bx.translate(x + 32, y + DECK - 10 - Math.round(Math.sin(t.t1 / 0.28 * 3.14) * 22)); bx.rotate(-t.s1 * Math.round(t.t1 / 0.28 * 6) * 0.5236);
    q = sprDraw(bx, 'w01.skateboard', 0, 0, 8, false); bx.restore(); if (q) return;
  }
  if (sprDraw(bx, 'w01.skateboard', t.s0 === 1 ? 4 : ((Math.floor(t.v2 / 7) % 4) + 4) % 4, x + 32, y + DECK, false)) return;
  if (t.s0 === 1) y += 6;
  thR(W1S.ink, x + 2, y - 1, 60, 8); thR(W1S.deck, x + 3, y, 58, 5); thR(W1S.deckHi, x + 3, y, 58, 2);
  for (i = 0; i < 2; i++) { q = x + (i ? 44 : 10); thR(W1S.ink, q, y + 5, 10, 10); thR(W1S.wheel, q + 1, y + 6, 8, 8); thR(W1S.wheelHi, q + 2, y + 7, 3, 3); }
}
function skaterPlain(f, cx, cy) {
  var x = Math.round(f.x + f.w * 0.5 - cx), y = Math.round(f.y + f.h - cy), d = f.facing, b = f.s0 < 5 ? DECK : 0, i, q;
  if (b) { thR(W1S.ink, x - 30, y - DECK, 60, 7); thR(W1S.deck, x - 29, y - DECK + 1, 58, 4); for (i = 0; i < 2; i++) { q = x + (i ? 12 : -22); thR(W1S.ink, q, y - 10, 10, 10); thR(W1S.wheel, q + 1, y - 9, 8, 8); } }
  y -= b;
  thR(W1S.ink, x - 20, y - 26, 34, 20); thR(W1S.fur, x - 18, y - 24, 30, 16); thR(W1S.ink, x - 18, y - 8, 8, 8); thR(W1S.ink, x + 6, y - 8, 8, 8);
  thR(W1S.ink, x + d * 14 - 13, y - 36, 26, 24); thR(W1S.fur, x + d * 14 - 11, y - 34, 22, 20); thR(W1S.nose, x + d * 22 - 3, y - 28, 6, 5); thR(W1S.tongue, x + d * 18 - 3, y - 18, 6, 8);
}
// Where the rope goes: straight up from the block, to a roof if there is one within reach, or on out of the picture. px in the level.
function pianoTop(t) {
  var c = Math.floor((t.homeX + t.w * 0.5) / TS), r = Math.floor((t.homeY - 92) / TS), n = 0;
  while (r >= 0 && n < 16) { if (isBlocking(tileAt(c, r))) return (r + 1) * TS; r--; n++; }
  return t.homeY - 92 - 16 * TS;
}
function pianoRope(t, cx, cy) {
  var i, u, x0 = Math.round(t.x + t.w * 0.5 - cx), top = pianoTop(t) - cy, foot = Math.round(t.y - 90 - cy), y;
  if (t.s0 === 3 || !sprHas('w01.pianorope')) return;
  if (x0 > -20 && x0 < view.w + 20 && foot > 0) {
    bx.save(); bx.beginPath(); bx.rect(x0 - 5, Math.max(-4, Math.round(top)), 10, foot - Math.max(-4, Math.round(top))); bx.clip();
    for (y = foot - 32; y > Math.max(top, 0) - 32; y -= 32) sprDraw(bx, 'w01.pianorope', 0, x0, y, false);
    bx.restore();
  }
  // And from up there down to the drum it is wound on: what he hits there and what falls here hang together.
  for (i = 0; i < Things.n; i++) { u = Things.a[i]; if (u.kind === TH_WINCH && u.link === t.link && !u.gone) pianoLine(u.x + 28 - cx, u.y + 26 - cy, x0, top, t.s0 ? Math.floor(Things.now * 30) % 8 : 0); }
}
// A long rope at a slant, three px thick, only what is in the picture of it.
function pianoLine(x0, y0, x1, y1, run) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  var dx = x1 - x0, dy = y1 - y0, n, i, a, b, k, e, flat = Math.abs(dx) > Math.abs(dy);
  if (Math.max(x0, x1) < -10 || Math.min(x0, x1) > view.w + 10 || Math.max(y0, y1) < 0) return;
  n = Math.abs(flat ? dx : dy) >> 2;                          // four px at a time along its longer side
  for (i = 0; i < n; i++) {
    a = x0 + Math.round(dx * i / n); b = y0 + Math.round(dy * i / n);
    if (a < -8 || a > view.w + 8 || b < -8 || b > view.h + 8) continue;
    k = ((i + (run >> 2)) & 1); e = Math.ceil(Math.abs(flat ? dy : dx) / n) + 0;
    if (flat) { thR(W1S.ink, a - (dx < 0 ? 3 : 0), b - 2, 4, 5 + e - 1); thR(k ? W1S.rope : W1S.ropeHi, a - (dx < 0 ? 3 : 0), b - 1, 4, 2); thR(W1S.ropeLo, a - (dx < 0 ? 3 : 0), b + 1, 4, 1); }
    else { thR(W1S.ink, a - 2, b - 3, 5, 4); thR(k ? W1S.rope : W1S.ropeHi, a - 1, b - 3, 2, 4); thR(W1S.ropeLo, a + 1, b - 3, 1, 4); }
  }
}
function pianoDraw(t, cx, cy) {
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, i, k, g, sw, q;
  if (t.s0 === 1 || t.s0 === 2) {                             // its shadow, on what it is going to hit
    k = Math.min(1, t.s0 === 1 ? t.t0 * 0.9 : 0.45 + t.v0 / Math.max(1, t.n0) * 0.55); g = Math.round(t.homeY + TS * 3 + t.n0 - cy); sw = Math.round(w * (0.25 + k * 0.28));
    bx.fillStyle = 'rgba(20,14,32,' + (0.22 + k * 0.4).toFixed(2) + ')';
    for (i = 0; i < 4; i++) { q = sw - [14, 5, 2, 9][i]; bx.fillRect(x + (w >> 1) - q, g - 4 + i * 2, q * 2, 2); }
  }
  if (t.s0 === 3) { pianoWreck(t, x, y); return; }
  // It swings a little by itself, and more when it has been knocked.
  q = Math.round(t.t2 > 0 ? Math.sin(t.t2 * 26) * t.t2 * 7 : t.rider ? 0 : Math.sin(Things.now * 1.3 + t.tx) * 1.6);
  if (t.s0 === 1) q = (Math.floor(t.t0 * 40) & 1) * 2 - 1;
  if (!sprDraw(bx, 'w01.piano', 0, x + q, y, false)) {
    thR(W1S.ink, x + 4, y, w - 8, 44); thR(W1S.black, x + 6, y + 2, w - 12, 40); thR(W1S.blackHi, x + 6, y + 2, w - 12, 3); for (i = 0; i < 3; i++) thR(W1S.ink, x + 16 + i * 58, y + 44, 10, 50); return;
  }
  if (t.t1 < 0.16 && t.n2) { k = x + 9 + q + Math.round((t.n2 - 0.5) * 126 / 8 / 7) * 7; thR('#8c7468', k + 7, y + 16, 7, 2); thR('#c8b49c', k + 7, y + 18, 6, 11); thR('#8c7468', k + 7, y + 29, 6, 1); }       // the key that has gone down
}
// The wreck. The keys jump where he treads, and somebody lives in it.
function pianoWreck(t, x, y) {
  var i, k, d = t.t0 < 0.3 ? Math.round(Math.sin(t.t0 * 42) * (0.3 - t.t0) * 14) : 0;
  if (!sprDraw(bx, 'w01.pianowreck', 0, x, y, false)) { thR(W1S.ink, x, y, t.w, 64); thR(W1S.black, x + 2, y + 2, t.w - 4, 60); thR(W1S.blackHi, x + 2, y + 2, t.w - 4, 3); for (i = 0; i < 8; i++) thR(W1S.ivory, x + 6 + i * 19, y + 24, 16, 12); return; }
  if (t.t1 < 0.22 && t.n2) for (i = 0; i < 2; i++) {
    k = x + 13 + Math.round((t.n2 - 1) * 17) + i * 7; var up = Math.round(Math.sin(t.t1 / 0.22 * 3.14) * (i ? 5 : 9)) + d;
    thR(W1S.ink, k - 1, y + 33 - up, 8, 15); thR('#fffbf0', k, y + 34 - up, 6, 13); thR('#f0e4cc', k + 1, y + 34 - up, 5, 11); thR('#c8b49c', k, y + 45 - up, 6, 2);
  }
  // Up after a while, a look to either side; under his boots it ducks.
  k = t.t0 - 1.1; if (k < 0) return;
  var near = t.rider || t.t1 < 0.7, c = (Things.now + t.tx * 0.37) % 5;
  bx.save(); bx.beginPath(); bx.rect(x + 90, y + 8, 34, 18); bx.clip();
  if (near) sprDraw(bx, 'w01.pianomouse', 0, x + 107, y + 27 + (t.t1 < 0.12 ? 6 : 0), false);
  else sprDraw(bx, 'w01.pianomouse', k < 0.2 ? 0 : c < 0.14 || (c > 2.4 && c < 2.54) ? 3 : c < 2.4 ? 1 : 2, x + 107, y + 27, false);
  bx.restore();
}
function winchDraw(t, cx, cy) {
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy), f = !t.s0 ? (Things.now % 1.1 < 0.22 ? 1 : 0) : t.t0 < 0.06 ? 2 : t.n0 <= 0 ? 8 : 3 + Math.floor((1 - t.n0) * 5), r;
  if (t.s0 && t.n0 > 0 && f > 2) x += (Math.floor(t.t0 * 40) & 1);                          // it jumps on its skids while the rope runs
  if (sprDraw(bx, 'w01.pianowinch', f, x, y, false)) {
    // the red ball wants something: a little ring goes out from it now and again
    if (!t.s0 && (r = Things.now % 1.1) < 0.4) { bx.globalAlpha = 0.75 - r * 1.7; r = 8 + Math.round(r * 26); bx.fillStyle = '#ffd0b0'; var mx = x + 49, my = y; bx.fillRect(mx - 3, my - r, 6, 2); bx.fillRect(mx - 3, my + r - 2, 6, 2); bx.fillRect(mx - r, my - 3, 2, 6); bx.fillRect(mx + r - 2, my - 3, 2, 6); winchRing(mx, my, Math.round(r * 0.72)); bx.globalAlpha = 1; }
    return;
  }
  thR(W1S.ink, x + 6, y + 24, 44, 40); thR(W1S.steel, x + 8, y + 26, 40, 36); thR(t.n0 > 0 ? W1S.rope : W1S.woodLo, x + 14, y + 32, 28, 20);
  var ly = t.s0 ? y + 24 : y + 8; thR(W1S.ink, x + 40, ly, 6, 40); thR(W1S.ink, x + 36, ly - 4, 14, 14); thR(W1S.red, x + 38, ly - 2, 10, 10);
}
function winchRing(x, y, r) { for (var i = 0; i < 4; i++) bx.fillRect(x + (i & 1 ? r : -r) - 1, y + (i & 2 ? r : -r) - 1, 3, 3); }
function boardsDraw(t, cx, cy) {
  var x = Math.round(t.homeX - cx), y = Math.round(t.homeY - cy), w = t.w - BOARDS_EDGE * 2, h = t.h, k, r, j, n = w / 16, foot = y + h, o = t.t1 > 0 ? Math.round(Math.sin(t.t1 * 60) * t.t1 * 8) : 0;
  if (!sprHas('w01.pianofence.top')) { if (!t.s0) for (k = 0; k < w; k += 16) { thR(W1S.ink, x + k + o, y, 16, h); thR(k & 16 ? W1S.wood : W1S.woodHi, x + k + 1 + o, y + 1, 14, h - 2); } return; }
  if (t.s0) {                                                 // what is left standing, and for a moment what is still coming down
    for (k = 0; k < n; k++) sprDraw(bx, 'w01.pianofence.stump', (k * 3 + t.tx) & 3, x + k * 16, foot, false);
    if (t.t0 < 0.8) for (k = 0; k < n * 2; k++) {
      var a = t.t0, s = k * 2 + 1 < n * 2 ? -1 : 1, dx = s * (60 + (k * 37 + t.tx * 11) % 90) * a, dy = -((k * 53) % 120 + 60) * a + 620 * a * a;
      bx.save(); bx.translate(Math.round(x + (k % n) * 16 + 8 + dx), Math.round(Math.min(foot - 6, y + h * ((k * 0.37) % 0.8 + 0.1) + dy))); bx.rotate(Math.round(s * a * (6 + k % 3 * 3)) * 0.5236);
      sprDraw(bx, 'w01.pianofence.mid', k % 6, -8, -16, false); bx.restore();
    }
    return;
  }
  for (k = 0; k < n; k++) {
    j = (k * 5 + t.tx) % 6; r = x + k * 16 + (k & 1 ? o : -o);
    sprDraw(bx, 'w01.pianofence.top', j, r, y, false);
    for (var q = 32; q < h - 32; q += 32) sprDraw(bx, 'w01.pianofence.mid', (j + (q >> 5) * 2) % 6, r, y + q, false);
    if (h > 32) sprDraw(bx, 'w01.pianofence.foot', j, r, foot - 32, false);
  }
  for (k = 0; k < 2; k++) if (!k || h > 80) boardsRail('w01.pianofence.rail', x - 1, k ? foot - 34 : y + 18, w + 1);
}
// A strip as long as is wanted, cut off at its end.
function boardsRail(clip, x, y, w) {
  bx.save(); bx.beginPath(); bx.rect(x, y, w, 40); bx.clip();
  for (var i = 0; i < w; i += 64) sprDraw(bx, clip, 0, x + i, y, false);
  bx.restore(); thR(W1S.ink, x, y, 1, 12); thR(W1S.ink, x + w - 1, y, 1, 12);
}
