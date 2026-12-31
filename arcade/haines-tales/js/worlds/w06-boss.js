'use strict';
// World 6, Snow Pass. The boss of this world: THE PLOUGH KING.
//
// A chase down a piste that goes round (TH_ROUND, w06-things.js), so it lasts as
// long as the fight does. He is not a walker: he drives in the carrier's own
// frame, so many tiles behind him, ahead of him or beside him, and the ground
// under his runners is looked up, never collided with.
//
//   1  BEHIND him.  A wave of snow along the ground: jump. A snowball: send it back, or change pace.
//   2  AHEAD of him, driving backwards.  Snowballs rolling at him: jump or send them back. The leap, on
//      to where he will be if he goes on as he is: watch the shadow and change pace once he is up. In the ditch he is stuck for twice as long.
//   3  BESIDE him, in the far lane.  He cuts in: from in front, so brake; from behind, so run.
//
// After every attack his two pipes boil over and he stands still: that is when letters count. A
// snowball sent back always counts. In phase 1 a man who will not run is ploughed out of the way.
//
//   s0  0 driving, 1 winding up, 2 doing it, 3 boiled over (open), 4 between phases
//   s2  the attack: 0 wave, 1 snowball, 2 rolling balls, 3 leap, 4 cut in from ahead, 5 from behind
//   n0  1 in the far lane: not to be touched.   n1 how many attacks this phase
//   n2  1 ahead of a man with his back to the gate, 2 between two men who are far apart
//   come  1 while he makes his entrance. Until the gate falls nobody sees him: then the horn, and he comes over the carrier's head
//   v0  the spot a leap comes down on.  v1 how far off the snow he is, px.  t2 how he leans
//
// TWO CARRIERS: he is behind the LAST of them, or in front of the FIRST, so that nobody is driven over on the way (kingHim: he is P in the
// step). The snowball and the leap go to one of them and then to the other (kingAim). The wave, the balls and the strip are for whoever is there.

if (typeof sfxAdd === 'function') {
  sfxAdd('w06.horn', [0.50, 0.60, 1], function (t, B) { tone('sawtooth', 147, 143, 0.52, 0.20, t, B); tone('square', 185, 180, 0.52, 0.10, t, B); tone('sawtooth', 110, 108, 0.52, 0.12, t, B); });
  sfxAdd('w06.wave', [0.30, 0.55, 1], function (t, B) { hiss('lowpass', 500, 1800, 0.8, 0.50, 0.38, t, B); tone('sine', 80, 130, 0.4, 0.24, t, B); });
  sfxAdd('w06.boil', [0.40, 0.70, 1], function (t, B) { hiss('highpass', 1800, 3800, 0.9, 0.62, 0.22, t, B); tone('triangle', 620, 980, 0.5, 0.10, t, B); });
}

// The snow he sets going: waves (k 0) and rolling balls (k 1).
var KingSnow = { n: 0, a: [] };
(function () { for (var i = 0; i < 8; i++) KingSnow.a.push({ k: 0, x: 0, y: 0, vx: 0, life: 0, t: 0 }); })();
function kingSnow(k, x, y, vx, life) {
  if (KingSnow.n >= 8) return;
  var s = KingSnow.a[KingSnow.n++]; s.k = k; s.x = x; s.y = y; s.vx = vx; s.life = life; s.t = 0;
}
function kingSnowGone(i) { var s = KingSnow.a[i]; KingSnow.a[i] = KingSnow.a[--KingSnow.n]; KingSnow.a[KingSnow.n] = s; }

// The top of the snow here, from about this height: slopes, ramps and tiles.
function kingGround(x, near) {
  var tx = Math.floor(x / TS), r = Math.max(1, Math.floor(near / TS) - 9), top = 1e9, i, s;
  for (; r < World.h; r++) if (isBlocking(tileAt(tx, r))) { top = r * TS; break; }
  for (i = 0; i < Surf.n; i++) { s = Surf.a[i].sf; if (x >= s.x0 && x <= s.x1) { var y = surfTop(s, x, 0); if (y > near - TS * 9 && y < top) top = y; } }
  return top > World.py ? near : top;
}

var FOE_PLOUGHKING = foeKind({
  id: 'ploughking', name: 'THE PLOUGH KING', w: 6.4, h: 5.5, boss: true, phases: 3, phaseGap: 0, flies: true, col: '#cfe6f5',
  hp: 16, touch: 25, score: 5000, stun: 0,
  num: { tell: 1.0, drive: 0.65, open: 1.4, door: 0.7, stuck: 2.5, behind: 9, ahead: 9.5, wave: 270, leap: 1.0 },
  revive: function (f) { f.s3x = 0; f.n2 = 0; f.n3y = 0; f.n0 = 1; f.come = 0; f.s0 = 4; KingSnow.n = 0; f.facing = 1; f.y = f.py = kingGround(f.x + f.w * 0.5, f.homeY + f.h) - f.h; },
  enter: function (f) {
    var a = World.arena, m = levelKinds().surf.byName.w06_ice, y;        // the door behind him is ice, not brick
    if (a && World.mat && m !== undefined) for (y = a.gateTop; y <= a.gateBot; y++) World.mat[wIdx(a.gateTx, y)] = m;
    f.s0 = 4; f.t0 = 1.7; f.t1 = 0; f.n1 = 0; f.n0 = 1; f.come = 1; f.facing = 1; sfx('w06.horn'); feelShake(0.4); },
  phaseUp: function (f) { f.s0 = 4; f.t0 = f.phase === 1 ? 2.2 : 1.6; f.n1 = 0; f.t1 = 0; f.v0 = 0; f.v1 = 0; KingSnow.n = 0; Shots.n = 0; sfx('w06.horn'); },
  untouchable: function (f) { return f.n0 === 1; },
  moved: function (f, dx, dy) { if (f.s0 === 2 && f.s2 === 3) { f.v0 += dx; f.s3x += dx; } for (var i = 0; i < KingSnow.n; i++) { KingSnow.a[i].x += dx; KingSnow.a[i].y += dy; } },
  step: function (f, dt) {
    if (Duo.on) { parcelRun(); kingHim(f); }
    var n = f.num, him = P.x + P.w * 0.5, x = f.x + f.w * 0.5, off = x - him, goal;
    if (f.s0 === 0) {                                                   // --- driving
      var wide = f.n2 === 2; f.n2 = kingTight(f, Duo.on ? kingEnd(-1).x + P.w * 0.5 : him) ? 1 : 0; if (Duo.on && !f.n2 && kingWide(wide)) f.n2 = 2; goal = kingPlace(f) * TS;
      f.facing = (f.phase === 1 || f.n2) && off > 0 ? -1 : 1;
      // Past him only by the far lane.
      f.n0 = f.phase === 2 && !f.n2 || (f.phase === 1 || f.n2 ? off < TS * 6 : off > -TS * 5.6) ? 1 : 0;
      if (Duo.on && kingBeside(x)) f.n0 = 1;
      kingDrive(f, goal, off, dt);
      f.t0 -= dt;
      if (Math.abs(P.vx) < 130) f.t1 += dt; else f.t1 = 0;
      if (f.t0 <= 0 && Math.abs(goal - off) < TS * 2.6 && (f.phase === 2 || f.n0 === 0)) { f.s2 = kingPick(f); if (Duo.on && (f.s2 === 1 || f.s2 === 3)) kingTurn(f, x); f.n1++; f.s0 = 1; f.t1 = 0; f.vt = 0; }
    } else if (f.s0 === 1) {                                            // --- winding up
      kingDrive(f, kingPlace(f) * TS, off, dt);
      f.vt -= dt; if (f.vt <= 0) { f.vt = 0.28; foeSound(f, 'w06.engine'); }
      if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = 0; f.v0 = 0; kingAct(f, him); }
    } else if (f.s0 === 2) {                                            // --- doing it
      f.t0 += dt;
      if (f.s2 === 3) {
        var k = Math.min(1, f.t0 / n.leap), was = f.v1;
        f.vx = (f.v0 - f.s3x) / n.leap; f.x = f.s3x + (f.v0 - f.s3x) * k - f.w * 0.5; f.v1 = Math.sin(k * Math.PI) * TS * 5.5;
        f.n0 = k < 0.72 ? 1 : 0;                                        // on the way down he counts
        if (k >= 1) {
          f.v1 = 0; f.vx = 0; sfx('w06.burst', f.x, f.y); feelShake(1);
          for (var i = -3; i <= 3; i++) { fxCloud(f.v0 + i * 34, kingGround(f.v0 + i * 34, f.y + f.h) - 4, i < 0 ? -1 : 1, 3, '#ffffff'); fxChips(f.v0 + i * 30, f.y + f.h - 8, 2, '#a8cce8'); }
          var here = kingGround(f.v0, f.y + f.h), l = kingGround(f.v0 - TS * 7, f.y + f.h), r = kingGround(f.v0 + TS * 7, f.y + f.h);
          kingOpen(f, here > Math.min(l, r) + TS * 1.4 && here > Math.max(l, r) - TS * 1.5 && kingInDitch(f.v0) ? n.stuck : f.n2 === 1 ? n.door : n.open);
        }
      } else if (f.s2 >= 4) {                                           // cutting in
        f.n0 = 0;
        if (f.s2 === 4) f.vx = approach(f.vx, 90, 2600 * dt); else f.vx = approach(f.vx, 540, 3000 * dt);
        f.x += f.vx * dt;
        if (f.age % 3 === 0) fxDust(f.x + (f.vx > 200 ? f.w : f.w * 0.2), f.y + f.h, 1, 3, '#ffffff');
        if (f.t0 > 0.85) kingOpen(f, n.open);
      } else {
        kingDrive(f, kingPlace(f) * TS, off, dt);
        if (f.s2 === 0 && f.n1 > 1 && !f.v0 && f.t0 > 0.45) { f.v0 = 1; kingAct(f, him); }      // the first wave comes alone, after that they come in pairs
        if (f.s2 === 2 && f.v0 < 3 && f.t0 > f.v0 * 0.7) { f.v0++; kingRoll(f); }
        if (f.t0 > (f.s2 === 2 ? 1.95 : 0.55)) kingOpen(f, f.n2 === 1 ? n.door : n.open);      // at the door it hardly pays: he must come down the hill
      }
    } else if (f.s0 === 3) {                                            // --- boiled over
      f.vx = approach(f.vx, 0, 1700 * dt); f.x += f.vx * dt; f.t0 -= dt; f.safeT = 0.05;
      if (f.age % 6 === 0) { puff(f.x + f.w * 0.5 - f.facing * f.w * 0.42, f.y - 6, -f.facing * 30, -130, 2, '#ffffff'); }
      if (f.t0 <= 0) { f.s0 = 0; f.t0 = n.drive; f.t1 = 0; }
    } else {                                                            // --- between phases, and before the first
      f.t0 -= dt; f.hurtT = Math.max(0, f.hurtT); f.safeT = 0.05;
      if (f.come && f.t0 >= 1.2) f.x = P.x - TS * 25;                   // he starts from far up the hill
      else if ((f.phase === 1 || f.come) && f.t0 > 0) {                    // over his head, and down in front
        if (!f.t1) { f.t1 = 1; f.n0 = 1; sfx('w06.kick', f.x, f.y); f.v0 = 0; }
        var q = 1 - f.t0 / 1.2;
        f.vx = P.vx + (n.ahead * TS - off) * 3.4; f.x += f.vx * dt; f.v1 = Math.sin(Math.min(1, q * 1.1) * Math.PI) * TS * 5;
        if (q > 0.9 && f.v1 < 0) f.v1 = 0;
      } else if (f.t0 > 0 && f.phase === 0) { f.vx = approach(f.vx, 0, 900 * dt); f.x += f.vx * dt; }
      else { f.vx = approach(f.vx, 0, 1500 * dt); f.x += f.vx * dt; }
      if (f.t0 <= 0) {
        if (f.come) { f.come = 0; sfx('w06.burst', f.x, f.y); feelShake(1); for (var j = -2; j <= 2; j++) fxCloud(f.x + f.w * 0.5 + j * 40, f.y + f.h + f.v1 - 4, j < 0 ? -1 : 1, 3, '#ffffff'); }
        f.s0 = 0; f.v1 = 0; f.t0 = n.drive; f.t1 = 0;
      }
    }
    kingSit(f, dt);
    kingSnowStep(f, dt);
  },
  hit: function (f, how) {
    if (how === 'stomp') return 1;
    if (f.s0 === 4) return 'block';
    if (how === 'back') { if (f.s0 === 0 || f.s0 === 1) { f.v0 = 0; f.s0 = 0; kingOpen(f, f.num.open); } return; }   // his own snowball puts him right off
    if (f.s0 !== 3) return 'block';
  },
  dead: function (f) {
    KingSnow.n = 0;
    // Beaten on the first of the two stretches: on to the same place in the second, where nobody can tell the difference, so that
    // the way down to the road is a run home and not the whole piste once more, empty.
    for (var i = 0; i < Things.n; i++) {
      var r = Things.a[i];
      if (r.kind === TH_ROUND && kingEnd(-1).x > r.x - (r.num.back + 22) * TS && kingEnd(1).x < r.x - (r.num.back - 23) * TS) { if (Duo.on) duoEach(playerUnride); else playerUnride(); roundShift(r.num.back * TS, r.num.up * TS); }
    }
    f.n0 = 0; f.s3x = f.x + f.w * 0.5; f.n3y = f.y + f.h; f.v0 = 260; f.v1 = -520; f.t2 = 0; f.t0 = 999;
  },
  anim: function (f) {
    if (!f.s1) return w6Hold(f, 'ploughking.leap', 0.25);               // not in the picture yet: only the editor shows him so
    if (f.s0 === 1) return w6Wind(f, f.s2 === 1 || f.s2 === 2 ? 'ploughking.throw' : f.s2 === 3 ? 'ploughking.leap' : 'ploughking.wave', 0.39);
    if (f.s0 === 2) {
      if (f.s2 === 2) return w6Hold(f, 'ploughking.throw', f.t0 % 0.7 < 0.18 ? 0.45 : f.t0 % 0.7 < 0.4 ? 0.65 : 0.25);
      if (f.s2 === 3) return w6Hold(f, 'ploughking.leap', f.t0 < 0.6 ? 0.45 : 0.65);
      if (f.s2 === 1) return 'ploughking.throw';
      return w6Hold(f, 'ploughking.wave', f.age & 4 ? 0.45 : 0.65);
    }
    if (f.s0 === 3) return f.hurtT > 0 ? w6Hold(f, 'ploughking.hurt', f.hurtT > 0.12 ? 0.3 : 0.05) : w6Hold(f, 'ploughking.hurt', f.age & 16 ? 0.55 : 0.8);
    if (f.s0 === 4 && f.v1 > 8) return w6Hold(f, 'ploughking.leap', 0.65);
    if (f.s0 === 4 && f.phase > 0) return w6Hold(f, 'ploughking.hurt', f.age & 8 ? 0.3 : 0.05);
    return 'ploughking.drive';
  },
  paint: function (f, cx, cy) { return kingPaint(f, cx, cy); },
  draw: function (f, cx, cy) {
    var x = f.x - cx, y = f.y - cy, foot = y + f.h, w = f.w, d = f.facing, mx = x + w * 0.5;
    thR(W6.ink, x - 20, foot - 24, w + 40, 24); thR('#585c74', x - 18, foot - 22, w + 36, 18);
    thBox(x, foot - 80, w, 56, '#c23b3b', '#f07860', '#70182c'); w6Ball(mx, foot - 112, 56, 0); w6Ball(mx + d * 8, y + 42, 34, 0);
    thR(W6.ink, mx - 34, y - 8, 76, 18); thR('#f8b440', mx - 32, y - 6, 72, 14); thR(W6.ink, mx + d * w * 0.5 - 12, foot - 120, 30, 120); thR('#848ca0', mx + d * w * 0.5 - 9, foot - 117, 24, 110);
  }
});

// The last of them (-1) or the first (1). Alone he is both.
function kingEnd(d) {
  if (!Duo.on || !duoIn(0) || !duoIn(1)) return P;
  var a = Duo.a[0].P, b = Duo.a[1].P;
  return (a.x - b.x) * d >= 0 ? a : b;
}
// Which of the two is P now: where he wants to be says it. At the door he turns before the last one, if the first is far enough on to leave him room.
function kingHim(f) {
  if (!duoIn(0) || !duoIn(1)) return;
  var a = kingEnd(-1), b = kingEnd(1), ahead = f.s0 === 4 || kingPlace(f) > 0 && !(f.n2 && b.x - a.x >= TS * 16);
  duoUse((ahead ? b : a) === Duo.a[0].P ? 0 : 1);
}
// So far apart that behind the last one is out of the picture: there nobody sees him wind up. He comes between them (n2 is 2).
function kingWide(is) { return kingEnd(1).x - kingEnd(-1).x > TS * (is ? 16 : 22); }
function kingBeside(x) { for (var k = 0; k < 2; k++) if (duoIn(k) && Math.abs(Duo.a[k].P.x + P.w * 0.5 - x) < TS * 5.6) return true; return false; }
// The next ball or leap is for the other one, unless he is nowhere near, or this one has been standing about.
var KingAim = 0;
function kingTurn(f, x) { KingAim = f.t1 <= 0.5 && duoIn(1 - KingAim) && Math.abs(Duo.a[1 - KingAim].P.x - x) < TS * 28 ? 1 - KingAim : Duo.cur; }

// Where he wants to be, tiles from him.
function kingPlace(f) {
  var n = f.num;
  if (f.phase === 1 || f.n2) return n.ahead;
  if (f.phase === 0) return -n.behind;
  var k = (f.s0 === 0 ? f.n1 : f.n1 - 1) % 3;
  return k === 0 ? n.ahead - 0.6 : k === 1 ? -n.behind + 0.6 : -n.behind;
}
// With the carrier's back to the shut gate there is no room behind him, and letters would stick in the gate: then the King
// comes round ahead of him, turns, and throws until he runs again (n2).
function kingTight(f, him) { var a = World.arena; return !!a && a.sealed && f.phase !== 1 && him - f.num.behind * TS < (a.gateTx + 4.4) * TS; }
// Always the same order; the one exception is his own fault for standing still.
function kingPick(f) {
  var stood = f.t1 > 0.5;                                                // of the 0.65 s he drives between two attacks
  if (f.n2) return f.n1 % 2 ? 3 : 1;                                     // a ball, then he comes down on him: the door is no place to stay
  if (f.phase && stood) return 3;                                        // nor is any other place: whoever stands, he leaps on
  if (f.phase === 0) return stood ? 5 : f.n1 % 2;                   // wave, ball
  if (f.phase === 1) return f.n1 % 2 ? 3 : 2;                            // balls, leap
  return [4, 5, 1][f.n1 % 3];                                            // from ahead, from behind, ball
}
function kingDrive(f, goal, off, dt) {
  var want = Math.max(-420, Math.min(1150, P.vx + (goal - off) * 3.2));
  f.vx = approach(f.vx, want, 2600 * dt); f.x += f.vx * dt;
  if (f.age % 6 === 0 && Math.abs(f.vx) > 80) { var b = f.x + f.w * (f.facing > 0 ? 0.04 : 0.96); fxCloud(b, f.y + f.h - 4, -f.facing, 1, '#ffffff'); fxDust(b, f.y + f.h, -f.facing, 1, '#cfe6f5'); }
}
function kingOpen(f, secs) { f.s0 = 3; f.t0 = secs; f.n0 = 0; f.v1 = 0; f.v0 = 0; sfx('w06.boil', f.x + f.w * 0.5, f.y); }
function kingInDitch(x) { var y = kingGround(x, Duo.on ? kingEnd(1).y : P.y); return kingGround(x - TS * 9, y) < y - TS * 1.4 && kingGround(x + TS * 9, y) < y - TS * 1.4; }

function kingAct(f, him) {
  if (Duo.on && (f.s2 === 1 || f.s2 === 3) && duoIn(KingAim)) { duoUse(KingAim); him = P.x + P.w * 0.5; }
  var nose = f.x + f.w * 0.5 + f.facing * f.w * 0.52, foot = f.y + f.h;
  if (f.s2 === 0) { kingSnow(0, nose, kingGround(nose, foot), Math.max(480, P.vx + f.num.wave), 3.2); sfx('w06.wave', nose, foot); feelShake(0.3); }
  else if (f.s2 === 1) {
    // At where he will be if he goes on as he is.
    var T = 0.95, g = 1150, x = f.x + f.w * 0.5 + f.facing * f.w * 0.36, y = f.y + 4, tx = him + P.vx * T, ty = kingGround(tx, P.y + P.h) - 30;
    foeSound(f, 'bossThrow');
    shotFire(x, y, (tx - x) / T, (ty - y - 0.5 * g * T * T) / T, 0, KING_BALL);
  } else if (f.s2 === 2) { f.v0 = 0; }
  else if (f.s2 === 3) {
    f.s3x = f.x + f.w * 0.5; f.v0 = him + Math.max(-300, Math.min(700, P.vx)) * f.num.leap * 0.92; sfx('w06.kick', f.x, f.y); w6Puff(f.x + f.w * 0.5, foot, 7, 0);
  } else sfx('w06.horn');
}
var KING_BALL = { dmg: 25, r: 20, life: 3, g: 1150, back: true, backDmg: 4,
  land: function (s) { w6Puff(s.x, s.y, 6, 0); sfx('w06.burst', s.x, s.y); },
  draw: function (s, cx, cy) { kingBall(s.x - cx, s.y - cy, 20, s.spin); } };
function kingBall(x, y, r, a) {
  kingOrb(x, y, r, 0);
  for (var i = 0; i < 3; i++) { var b = a + i * 2.1, u = Math.round(x + Math.cos(b) * r * 0.5) - 3, v = Math.round(y + Math.sin(b) * r * 0.5) - 1; thR('#8cadd5', u, v, 6, 3); thR('#6688bc', u + 1, v, 4, 1); thR('#fffdf4', u + 1, v + 3, 5, 1); }
}
// A ball of his snow, w6Ball in size and outline, in the six tones his sheet is painted in (design/art/w06-cast.js).
var KingOrbs = Object.create(null);
function kingOrb(x, y, r, tone) {
  r = Math.max(2, Math.round(r / 2) * 2); if (r < 6 || tone > 1) return w6Ball(x, y, r, tone);
  var key = r + '|' + tone + (SPR.tint || ''), c = KingOrbs[key];      // in the light his sheet is drawn in
  if (!c) {
    c = KingOrbs[key] = slopeCanvas(r * 2 + 4, r * 2 + 4);
    var g = c.getContext('2d'), m = r + 2, T = ['#6688bc', '#8cadd5', '#aecbe4', '#cfe6f5', '#eef4ee', '#fffdf4'].map(litCol), q = tone ? r : r - 2, i, j, k, w, from, was, n, u, v, l;
    if (!tone) { g.fillStyle = W6.ink; for (i = -r; i < r; i += 2) { w = Math.round(Math.sqrt(Math.max(0, r * r - (i + 1) * (i + 1))) / 2) * 2; g.fillRect(m - w, m + i, w * 2, 2); } }
    for (i = -q; i < q; i++) {
      j = ((i + q) & ~1) - q; w = Math.round(Math.sqrt(Math.max(0, q * q - (j + 1) * (j + 1))) / 2) * 2; was = -1; from = -w;
      for (k = -w; k <= w; k++) {
        u = (k + 0.5) / q * 0.88; v = (i + 0.5) / q * 0.88; l = Math.sqrt(Math.max(0, 1 - u * u - v * v));
        n = k === w ? -2 : Math.max(0, Math.min(5, Math.floor((-0.53 * u - 0.64 * v + 0.56 * l) * 3.9 + 1.55 + Math.sin(k / 7 + i / 11) * Math.sin(i / 8 - k / 13) * 0.45 + ((k + i & 1) ? 0.12 : -0.12))));
        if (n !== was) { if (was >= 0) { g.fillStyle = T[was]; g.fillRect(m + from, m + i, k - from, 1); } from = k; was = n; }
      }
    }
  }
  bx.drawImage(c, Math.round(x) - r - 2, Math.round(y) - r - 2);
}
function kingRoll(f) {
  var x = f.x + f.w * 0.5 + f.facing * f.w * 0.5;
  kingSnow(1, x, kingGround(x, f.y + f.h), P.vx - 320, 3); foeSound(f, 'bossThrow'); w6Puff(x, f.y + f.h - 14, 3, -1);
}

function kingSnowStep(f, dt) {
  for (var i = 0; i < KingSnow.n; i++) {
    var s = KingSnow.a[i], hw = s.k ? 17 : 24, hh = s.k ? 34 : 50, gone = false, j;
    s.t += dt; s.life -= dt; s.x += s.vx * dt;
    s.y = kingGround(s.x, s.y);
    if (s.k === 0 && ((s.t * 60) | 0) % 3 === 0) fxDust(s.x + 12, s.y - 6, 1, 2, '#ffffff');
    if (s.k === 1) for (j = 0; j < Toss.n && !gone; j++) {               // a letter knocks it back at him
      var m = Toss.a[j];
      if (Math.abs(m.x - s.x) > 28 || Math.abs(m.y - s.y + 17) > 30) continue;
      tossKill(j); var b = shotFire(s.x, s.y - 17, -200, 0, 0, KING_ROLLED);
      if (b) { b.owner = f; shotSendBack(b); }
      gone = true;
    }
    if (!gone && w6Either(kingSnowHits, s, hw, hh)) {
      gone = true;
      if ((Duo.on ? duoStopped() : P.hp <= 0) || !f.s1) return;          // dying there emptied the arena
    }
    if (s.k === 0 && s.x > kingEnd(1).x + TS * 11) gone = true;
    if (gone || s.life <= 0) { if (!gone || s.k) w6Puff(s.x, s.y - 16, 3, 0); if (i < KingSnow.n) { kingSnowGone(i); i--; } }
  }
}
function kingSnowHits(s, hw, hh) {
  if (P.invulnT > 0 || P.ryeT > 0 || P.x >= s.x + hw || P.x + P.w <= s.x - hw || P.y + P.h <= s.y - hh + 6 || P.y >= s.y) return false;
  playerHurt(s.k ? 18 : 25, s.vx > P.vx ? 1 : -1); w6Puff(s.x, s.y - 20, 5, 0);
  return true;
}
var KING_ROLLED = { dmg: 12, r: 17, life: 2, back: true, backDmg: 2, thru: true, draw: function (s, cx, cy) { kingBall(s.x - cx, s.y - cy, 17, s.spin); } };

// The runners on the snow: three points of it, never sinking into a rise.
function kingSit(f, dt) {
  var c = f.x + f.w * 0.5, foot = f.y + f.h + f.n3y, a = kingGround(c - f.w * 0.34, foot), b = kingGround(c, foot), d = kingGround(c + f.w * 0.34, foot);
  var want = Math.min(b, (a + d) * 0.5), lean = Math.max(-0.42, Math.min(0.42, Math.atan2(d - a, f.w * 0.68)));
  if (Math.abs(a - d) > TS * 4) lean = 0;
  if (f.n3y > 0 || Math.abs(want - foot) > TS * 10) foot = want;
  foot = want < foot ? Math.max(want, foot - 1000 * dt) : Math.min(want, foot + 760 * dt);
  if (f.v1 > 0) foot = want;
  f.n3y = f.v1; f.t2 += (lean * (f.v1 > 0 ? 0.3 : 1) - f.t2) * Math.min(1, 12 * dt);
  f.y = foot - f.h - f.v1; f.vy = 0; f.grounded = f.v1 <= 0;
}

// Beaten he comes off his machine and goes down the hill in front of the carrier, a snowball with a crown in it, until he is out of the
// picture or in the road. Only a picture, so it is worked out here, by the clock of his dying.
function kingTumble(f, cx, cy) {
  if (f.n0 === 9) return;
  var dt = Math.max(0, Math.min(0.05, f.t0 - f.dieT)), R = 100, i, a, x, y, g; f.t0 = f.dieT;
  f.v0 = Math.min(660, f.v0 + 420 * dt); f.s3x += f.v0 * dt; f.t2 += f.v0 * dt / R; f.v1 += 1700 * dt; f.n3y += f.v1 * dt;
  g = kingGround(f.s3x, f.n3y);
  if (f.n3y >= g) { if (f.v1 > 460) { feelShake(0.6); sfx('w06.burst', f.s3x, g); w6Puff(f.s3x, g - 10, 6, 0); } f.v1 = 0; f.n3y = Math.max(g, f.n3y - 900 * dt); }
  x = Math.round(f.s3x - cx); y = Math.round(f.n3y - cy) - R;
  if (World.pickup && f.s3x > (World.pickup.tx - 7) * TS) { f.n0 = 9; sfx('w06.burst', f.s3x, f.n3y); feelShake(0.6); for (i = 0; i < 5; i++) w6Puff(f.s3x - 60 + i * 30, f.n3y - 30 - (i % 3) * 40, 7, 0); return; }
  if (x > view.w + 260) { f.n0 = 9; return; }
  for (i = 1; i < 6; i++) kingOrb(x - 50 - i * 26, y + R - 12 - (i * 5 % 3) * 9, 20 - i * 3, 1);
  kingOrb(x, y, R, 0);
  bx.save(); bx.translate(x, y); bx.rotate(f.t2); sprDraw(bx, 'ploughking.die', 4, -23, 94, false); bx.restore();
  for (i = 0; i < 4; i++) { a = f.t2 + 0.5 + i * 1.6; kingOrb(x + Math.cos(a) * 70, y + Math.sin(a) * 70, 22 + (i & 1) * 8, 1); }
}

function kingPaint(f, cx, cy) {
  if (!f.alive) { kingTumble(f, cx, cy); return true; }
  if (LOOKS.cache && (!f.s1 || f.come && f.t0 >= 1.2)) return true;           // nobody has seen him yet (the editor has)
  var mx = Math.round(f.x + f.w * 0.5 - cx), foot = Math.round(f.y + f.h - cy), d = f.facing, i, k, far = f.n0 === 1 && f.v1 <= 0 && f.alive;
  if (f.s0 === 1) mx += (f.age >> 1 & 1) * 4 - 2;
  if (f.s0 === 2 && f.s2 === 3 && f.v0) {                                 // his shadow, where he will come down
    var gx = Math.round(f.v0 - cx), g = kingGround(f.v0, f.y + f.h + f.v1) - cy, q = 0.45 + 0.55 * Math.min(1, f.t0 / f.num.leap), hot = (f.age >> 2 & 1);
    for (i = -7; i <= 7; i++) { var u = Math.sqrt(1 - i * i / 60) * 7, sx = gx + i * 14 * q, sy = kingGround(f.v0 + i * 14 * q, f.y + f.h + f.v1) - cy; thR(hot ? 'rgba(194,59,59,0.75)' : 'rgba(26,28,52,0.6)', Math.round(sx - 8), Math.round(sy - u * 0.5), 16, Math.round(u + 3)); }
  }
  if (f.s0 === 4 && f.v1 > 8) for (i = -6; i <= 6; i++) {                 // on his way over: his shadow runs along under him
    var hx = f.x + f.w * 0.5 + i * 14; thR('rgba(26,28,52,0.45)', Math.round(hx - cx) - 8, Math.round(kingGround(hx, f.y + f.h + f.v1) - cy) - 2, 16, 6);
  }
  if (f.s2 >= 4 && f.s0 === 1) {                                          // and the strip of snow he is about to take
    for (i = -7; i <= 7; i++) if ((i + (f.age >> 3)) & 1) { var lx = f.x + f.w * 0.5 + i * 15; thR('rgba(194,59,59,0.8)', Math.round(lx - cx) - 6, Math.round(kingGround(lx, f.y + f.h) - cy) - 2, 12, 5); }
  }
  if (f.v1 <= 0) {                                                        // at the foot of a hill the end of a runner would be in the snow
    for (i = -1, k = 0; i < 2; i += 2) { u = foot + Math.tan(f.t2) * i * f.w * 0.62 - (kingGround(f.x + f.w * (0.5 + i * 0.62), f.y + f.h) - cy); if (u > k && u < 26) k = u; }
    foot -= Math.round(k);
  }
  if (far) foot -= 20;
  bx.save(); bx.translate(mx, foot); bx.rotate(f.t2);
  var ok = sprDrawAnim(bx, f.anim, 0, 0, d < 0, f.def.pal);
  if (ok && f.alive && f.s0 === 3) {                                      // two pipes, red hot
    var px = -d * 105, beat = f.age >> 2 & 1;
    for (i = 0; i < 2; i++) { var ox = px + (i ? 13 : -13); thR(beat ? '#ffe8a0' : '#f8b440', ox - 10, -176, 20, 8); thR(beat ? '#f07860' : '#c23b3b', ox - 9, -168, 18, 44); thR(beat ? '#c23b3b' : '#75202f', ox + 5, -168, 4, 44); thR('#f8b440', ox - 5, -166, 6, 34); thR('#fff6c8', ox - 4, -164, 2, 28); thR(beat ? '#fff6c8' : '#ffe8a0', ox - 9, -175, 14, 2); thR('#9c2b35', ox - 9, -134, 18, 2); }
    for (i = 0; i < 4; i++) { k = (f.age * 1.6 + i * 14) % 56; kingOrb(px + Math.sin(k * 0.2 + i) * 9, -186 - k, 7 + k * 0.2, 1); }
  }
  bx.restore();
  if (ok && far) for (k = 0; k < 3; k++) for (i = -10; i <= 10; i++) {      // the bank between the lanes: one ridge of snow, shaded below, lit from the upper left, lower at its ends
    var br = (11 + (i * i * 5 + 40) % 7) * Math.sqrt(1 - i * i / 130), bank = foot + 25 - Math.round(Math.tan(-f.t2) * i * 13.5) - br;
    w6Ball(mx + i * 13.5 - k * 2, bank - k * 3, k < 2 ? br : br * 0.62, litCol(['#aecbe4', '#e4f0f6', '#fffdf4'][k]));
  }
  for (i = 0; i < KingSnow.n; i++) {
    var s = KingSnow.a[i], x = Math.round(s.x - cx), y = Math.round(s.y - cy);
    if (s.k) { kingBall(x, y - 17, 17, s.t * (s.vx - P.vx) / 17); continue; }
    var rise = Math.min(1, s.t * 5), h = 50 * rise;                       // a breaking wave, its lip curling forward
    kingOrb(x - 30, y - 9, 12, 0); kingOrb(x - 14, y - h * 0.34, 18 * rise + 4, 0); kingOrb(x + 2, y - h * 0.5, 21 * rise + 3, 0);
    kingOrb(x + 13 + Math.sin(s.t * 20) * 2, y - h * 0.8, 12 * rise + 2, 0); kingOrb(x + 22, y - h * 0.55 + Math.sin(s.t * 26) * 3, 6, 0); kingOrb(x + 14, y - 8, 10, 0);
  }
  return ok;
}
