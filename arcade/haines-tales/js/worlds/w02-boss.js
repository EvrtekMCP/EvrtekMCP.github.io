'use strict';
// World 2, High Street. THE GRAND OPENING: a parade balloon the size of a shop, and it is hollow.
//
// Letters bounce off its front. The cork in its back is the only way in, so every phase asks how to get behind it:
//
//   1  PAWS     two shadows, two paws. Stand between them; while they are stuck, go over its head by the awnings.
//   2  BREATH   it breathes in: the awnings in front of it roll up one after another and he is dragged to its mouth.
//               Run, or let the wind carry him over it. Then it breathes out bunting: over, under, over. The gold
//               one can be sent back. Then it is out of breath.
//   3  BOUNCE   swollen, it jumps at where he stands. Run under it. The second landing squashes it flat, and the
//               cork is at the height of his hand. Whoever it lands on, or who runs into it, was its cushion: then
//               only half the air is out, and it is up again before he has thrown much.
//
// It turns to him only between two attacks, never during one. Awnings and drums throw him over it, its hat throws
// him too. Beaten, it whizzes round the square and drapes itself over the clock tower.
//
//   s0  0 floating  1 paw up  2 paws down, stuck  3 mouth opens  4 breathing in  5 holding it  6 breathing out
//       7 out of breath  8 crouching to jump  9 in the air  10 squashed flat  11 a landing it bounces out of
//   t0  how long is left of that.  t1  the turn.  t2  how many jumps or strings are out
//   n0, n1  the two paws' spots, or where a jump goes from and to.  v0  where a jump began
//   v1  how far the paws are down; while it jumps, how often he had been hurt before that; flat, 1 if he was its cushion

var OP_W = 192, OP_H = 208, OP_FLAT = 100, OP_FLOAT = 42;         // px; the last is the gap under it while it floats
var OP_PAW = 44, OP_GAP = 166, OP_STRIKE = 0.13;                  // half a paw, from paw to paw, seconds from up to down
var Op = { x0: 0, x1: 0, floor: 0 };                              // the arena, measured when it shuts

w2Sfx('slam', 0.40, 1, function (t, B) { tone('sine', 130, 45, 0.30, 0.55, t, B); hiss('lowpass', 900, 200, 1, 0.16, 0.36, t, B); tone('triangle', 300, 140, 0.10, 0.12, t + 0.03, B); });
w2Sfx('stretch', 0.60, 1, function (t, B) { tone('sawtooth', 180, 420, 0.55, 0.05, t, B); tone('sine', 240, 560, 0.55, 0.10, t, B); });
w2Sfx('boing', 0.26, 0, function (t, B) { tone('sine', 300, 170, 0.10, 0.22, t, B); tone('sine', 180, 260, 0.14, 0.14, t + 0.08, B); });
w2Sfx('pfft', 0.32, 0, function (t, B) { hiss('bandpass', 3200, 900, 2, 0.26, 0.34, t, B); tone('square', 520, 210, 0.16, 0.10, t, B); });
w2Sfx('inhale', 0.90, 1, function (t, B) { hiss('bandpass', 300, 1500, 1.4, 0.85, 0.34, t, B); tone('sine', 90, 170, 0.80, 0.10, t, B); });
w2Sfx('blow', 0.40, 1, function (t, B) { hiss('bandpass', 1700, 380, 1.2, 0.34, 0.36, t, B); tone('sawtooth', 330, 392, 0.12, 0.05, t, B); tone('sawtooth', 494, 500, 0.16, 0.05, t + 0.10, B); });
w2Sfx('sag', 0.70, 1, function (t, B) { tone('sawtooth', 300, 90, 0.62, 0.07, t, B); hiss('highpass', 2600, 4200, 1, 0.60, 0.12, t, B); });
w2Sfx('hop', 0.34, 1, function (t, B) { tone('sine', 120, 420, 0.28, 0.32, t, B); });
w2Sfx('whizz', 2.2, 0, function (t, B) { for (var i = 0; i < 6; i++) { tone('sawtooth', 420 + i * 60, 700 + i * 50, 0.18, 0.07, t + i * 0.36, B); tone('sawtooth', 700 + i * 50, 400 + i * 40, 0.18, 0.07, t + i * 0.36 + 0.18, B); } hiss('bandpass', 2600, 800, 1.5, 2.1, 0.22, t, B); });

function openingArena(f) {
  var a = World.arena, row = Math.floor((f.homeY + f.h - 4) / TS), x = a ? a.gateTx + 1 : 1;
  Op.x0 = x * TS;
  while (x < World.w && tileAt(x, row) !== SOLID) x++;
  Op.x1 = x * TS;
  Op.floor = w2Floor(f.homeX + OP_W / 2, f.homeY + OP_H * 0.5, TS * 12); if (Op.floor < 0) Op.floor = f.homeY + OP_H;
}
function openingTall(f, h) { f.y += f.h - h; f.h = h; }                         // its foot stays where it is
function openingTo(f, state, secs) { f.s0 = state; f.t0 = secs; }
function openingIn(x) { return Math.max(Op.x0 + OP_PAW, Math.min(Op.x1 - OP_PAW, x)); }
// Every awning, or the ones on the side it faces, nearest first: number k of them, or null.
function openingAwning(f, k) {
  var last = -1, got = null;
  for (var n = 0; n <= k; n++) {
    var bd = 1e9; got = null;
    for (var i = 0; i < Things.n; i++) {
      var t = Things.a[i], d = (t.x + t.w * 0.5 - w2Mid(f)) * f.facing;
      if (t.kind !== TH_WINDAWNING || d < TS * 2 || d <= last || d >= bd || t.x < Op.x0 - TS || t.x > Op.x1) continue;
      bd = d; got = t;
    }
    if (!got) return null;
    last = bd;
  }
  return got;
}
function openingCork(f) { return f.y + f.h - (f.s0 === 10 ? 62 : f.s0 === 8 || f.s0 === 11 ? 92 : 106); }

// A paw comes down at q, on whoever is there.
function openingSlap(f, q) { if (P.x < q + OP_PAW - 6 && P.x + P.w > q - OP_PAW + 6 && P.y + P.h > Op.floor - 58) playerHurt(f.num.paw, w2Mid(P) >= q ? 1 : -1); }
function stepOpening(f, dt) {
  var n = f.num, px = w2Mid(P), mid = w2Mid(f), i, t, want = OP_FLOAT, drift = 0, side = px >= mid ? 1 : -1;
  if (f.t0 > 0) f.t0 -= dt;
  // The turn: it goes thin, and comes back facing him. Only while it floats.
  if (f.t1 > 0) { var w = f.t1; f.t1 -= dt; if (w > 0.17 && f.t1 <= 0.17) f.facing = side; }

  if (f.s0 === 0) {
    if (side !== f.facing && f.t1 <= 0) { f.t1 = 0.34; foeSound(f, 'w02.stretch'); }
    var middle = (Op.x0 + Op.x1) * 0.5;
    drift = Math.max(middle - TS * 1.5, Math.min(middle + TS * 1.5, px + side * -TS * 9)) - mid;
    if (f.phase === 2) want = 0;
    if (f.t0 <= 0 && f.t1 <= 0) {
      if (f.phase === 0) {
        // One on him, one behind him: the way out is the gap between, or towards it.
        f.n0 = openingIn(px); f.n1 = f.n0 + f.facing * OP_GAP;
        if (f.n1 !== openingIn(f.n1)) f.n1 = f.n0 - f.facing * OP_GAP;
        f.v1 = 0; openingTo(f, 1, 0); foeSound(f, 'w02.stretch');
      } else if (f.phase === 1) openingTo(f, 3, 0);
      else { f.t2 = 0; f.v1 = P.hits; openingTo(f, 8, 0); }
    }
  } else if (f.s0 === 1) {
    if (!foeTell(f, n.tell)) { openingTo(f, 2, n.stuck); f.v1 = 0; foeSound(f, 'w02.swoop'); }
  } else if (f.s0 === 2) {
    var was = f.v1; f.v1 = Math.min(1, f.v1 + dt / OP_STRIKE);
    for (i = 0; i < 2; i++) {
      var q = i ? f.n1 : f.n0;
      if (was < 1 && f.v1 >= 1) { fxCloud(q - 24, Op.floor, -1, 3); fxCloud(q + 24, Op.floor, 1, 3); fxChips(q, Op.floor - 4, 3, W2.stoneL); }
      if (f.t0 > n.stuck - OP_STRIKE - 0.1 && f.v1 > 0.6) w2Each(openingSlap, f, q);
    }
    if (was < 1 && f.v1 >= 1) { feelShake(0.8); sfx('w02.slam', f.n0, Op.floor); }
    if (f.t0 < n.stuck - 0.5) w2OpPuff(f);
    if (f.t0 <= 0) { openingTo(f, 0, n.idle); foeSound(f, 'w02.stretch'); }
  } else if (f.s0 === 3) {
    if (!foeTell(f, n.tell)) { openingTo(f, 4, n.inhale); f.vt = 0; }
  } else if (f.s0 === 4 || f.s0 === 5) {
    var gone = f.s0 === 4 ? n.inhale - f.t0 : 9;
    for (i = 0; (t = openingAwning(f, i)); i++) { var k = (gone - 0.35 - i * 0.6) / 0.5; if (k > 0) awnWind(t, k, null); }
    if (f.s0 === 4) {
      if (f.vt > 0) f.vt -= dt; else { foeSound(f, 'w02.inhale'); f.vt = 0.72; }
      // The wind: along the street, harder and harder. He can outrun it, not stand in it.
      w2Each(function () {
        var d = (w2Mid(P) - mid) * f.facing;
        if (d > 0 && d < TS * 20) moveEntity(P, -f.facing * Math.min(1, gone / 0.7) * (P.grounded ? n.pull : n.pull * 1.15) * dt, 0);
      });
      if (f.t0 <= 0) { openingTo(f, 5, 0); f.t2 = 0; }
    } else if (!foeTell(f, n.tell)) { openingTo(f, 6, 1.5); f.t2 = 0; }
  } else if (f.s0 === 6) {
    // Low, high, low: over, under, over. The last one is gold and at the height of his hand: a letter sends it home.
    if (f.t2 < 3 && 1.5 - f.t0 >= f.t2 * 0.48) {
      shotFire(mid + f.facing * 84, Op.floor - (f.t2 === 1 ? 64 : f.t2 ? 38 : 20), f.facing * n.string, 0, 2, f.t2 === 2 ? OP_GOLD : OP_STRING);
      foeSound(f, 'w02.blow'); f.t2++;
    }
    if (f.t0 <= 0) { openingTo(f, 7, n.breath); foeSound(f, 'w02.sag'); }
  } else if (f.s0 === 7) {
    want = 4; w2OpPuff(f);
    if (f.t0 <= 0) openingTo(f, 0, n.idle);
  } else if (f.s0 === 8) {
    want = 0; side = px >= mid ? 1 : -1;
    if (f.tellT > n.tell * 0.6 || f.tellT <= 0) f.facing = side;
    if (!foeTell(f, n.tell)) {
      f.n0 = mid; f.n1 = Math.max(Op.x0 + OP_W * 0.5, Math.min(Op.x1 - OP_W * 0.5, px)); f.v0 = f.y + f.h;
      openingTo(f, 9, n.air); foeSound(f, 'w02.hop'); fxCloud(mid - 50, Op.floor, -1, 4); fxCloud(mid + 50, Op.floor, 1, 4); feelShake(0.25);
    }
  } else if (f.s0 === 9) {
    var a = Math.min(1, 1 - f.t0 / n.air);
    f.x = f.n0 + (f.n1 - f.n0) * a - f.w * 0.5;
    f.y = Op.floor - Math.sin(a * Math.PI) * n.high * TS - f.h;
    // Its speed towards its shadow. It does not move by this; whoever looks ahead reads it (tools/bots.js), as he reads the shadow.
    if (f.t0 > 0) { f.vx = (f.n1 - f.n0) / n.air; f.vy = (Op.floor - f.y - f.h) / Math.max(dt, f.t0); } else f.vx = f.vy = 0;
    if (f.t0 <= 0) {
      var soft = openingSoft(f) || w2Each(f.def.touch, f);    // on him, not on the stones
      f.t2++; feelShake(soft ? 0.35 : 0.9); foeSound(f, soft ? 'w02.boing' : 'w02.slam'); if (!soft) fxRing(w2Mid(f), Op.floor, 130, W2.creamL);
      for (i = 0; i < (soft ? 2 : 5); i++) { fxCloud(w2Mid(f) - 60 - i * 8, Op.floor, -1, 2); fxCloud(w2Mid(f) + 60 + i * 8, Op.floor, 1, 2); }
      for (i = 0; i < Things.n; i++) if (Things.a[i].kind === TH_WINDAWNING && !Things.a[i].s0) awnWhump(Things.a[i]);
      if (f.t2 >= n.hops) { f.v1 = soft ? 1 : 0; openingTo(f, 10, soft ? n.half : n.flat); openingTall(f, OP_FLAT); foeSound(f, 'w02.sag'); } else openingTo(f, 11, 0.24);
    }
    return;
  } else if (f.s0 === 10) {
    want = 0; w2OpPuff(f);
    if (f.t0 <= 0) { openingTall(f, OP_H); openingTo(f, 0, n.idle); foeSound(f, 'w02.stretch'); }
  } else if (f.t0 <= 0) openingTo(f, 8, 0);

  f.x += Math.max(-46, Math.min(46, drift * 1.5)) * dt;
  f.x = Math.max(Op.x0, Math.min(Op.x1 - f.w, f.x));
  f.y += (Op.floor - want - f.h - f.y) * Math.min(1, dt * 5);
}
function openingSoft(f) { return f.phase === 2 && P.hits !== f.v1; }       // it has run into him since it began to jump
function w2OpPuff(f) {
  if (f.age % 9 === 0) puff(w2Mid(f) - f.facing * 100, openingCork(f), -f.facing * 190, -10, 2, '#c8f4ec');
}

var OP_FLAGS = [W2.red, W2.creamL, W2.teal, W2.gold], OP_LITTER = [W2.red, W2.gold, W2.leaf, W2.teal];

// A string of bunting. Its head is what hits; it comes out of the mouth and drops to its height.
function openingString(s, cx, cy) {
  var d = s.vx >= 0 ? 1 : -1, gone = s.age * Math.abs(s.vx), i, k, x, y, c = OP_FLAGS, gold = s.o.back;
  for (i = 6; i >= 0; i--) {
    k = Math.max(0, Math.min(1, (gone - i * 15) / 130)); if (gone - i * 15 < 0) continue;
    x = Math.round(s.x - cx - d * i * 15 * (s.sent ? 1 : 1)); y = Math.round(s.y - cy - (1 - k * k * (3 - 2 * k)) * 74 + Math.sin(s.age * 14 - i * 0.9) * 5 * Math.min(1, i / 2));
    thR(W2_INK, x - 8, y - 9, 17, 3); 
    for (var r = 0; r < 7; r++) { thR(W2_INK, x - 8 + r, y - 7 + r * 2, 16 - r * 2, 4); }
    for (r = 0; r < 6; r++) thR(gold ? (r < 2 ? W2.goldL : W2.gold) : c[(i + (s.o.high ? 1 : 0)) & 3], x - 6 + r, y - 6 + r * 2, 12 - r * 2, 2);
  }
  if (gold && !s.sent) { x = Math.round(s.x - cx); y = Math.round(s.y - cy); bx.strokeStyle = '#ffe27a'; bx.lineWidth = 2; bx.beginPath(); bx.arc(x, y, 18 + Math.sin(s.age * 14) * 2, 0, 6.3); bx.stroke(); }
}
var OP_STRING = { dmg: 13, r: 11, life: 4, draw: openingString };
var OP_GOLD = { dmg: 13, r: 12, life: 4, draw: openingString, back: true, backDmg: 2 };

var FOE_OPENING = foeKind({
  id: 'opening', name: 'THE GRAND OPENING', w: 6, h: 6.5, boss: true, phases: 3, flies: true, score: 2500, col: '#f3e3c3',
  hp: function (f) { return [7, 5, 12][f.phase] || 7; },
  num: { idle: 0.6, tell: 1, paw: 17, stuck: 2.9, inhale: 2, pull: 300, string: 370, breath: 3.8, air: 0.95, high: 5.2, hops: 2, flat: 2.8, half: 0.9 },
  // Its corners are air, and so is the brim of its hat. Coming down it is as wide as its shadow, so the corner is no
  // shelter; lying flat it is hardly wider than floating, so whoever it just missed is not caught as it spreads.
  touch: function (f) { var e = f.s0 === 9 ? 74 : f.s0 === 10 ? 66 : 62, m = w2Mid(f); return P.x < m + e && P.x + P.w > m - e && P.y + P.h > f.y + 30 && P.y < f.y + f.h - 4 ? 17 : 0; },
  // For the gate's players (tools/bots.js): how near he is to its cork, while that can be reached.
  nearly: function (f) {
    if (f.gapT > 0) return 4;
    if (f.s0 !== 2 && f.s0 !== 7 && f.s0 !== 10) return 0;
    var d = (w2Mid(P) - w2Mid(f)) * f.facing / TS;        // tiles in front of its middle; less than nothing is behind it
    return d < -2 ? 3 : Math.max(0.5, 1.5 - d * 0.1);
  },
  revive: function (f) { f.t0 = 0.9; },
  enter: function (f) { openingArena(f); f.t0 = 1.4; f.y -= TS * 9; },        // he comes down out of the sky
  phaseUp: function (f) { f.vx = f.vy = 0; if (f.h !== OP_H) openingTall(f, OP_H); f.s0 = 0; f.t0 = 0.5; f.t1 = 0; f.t2 = 0; foeSound(f, 'w02.sag'); },
  step: stepOpening,
  hit: function (f, how, dirX) {
    if (how === 'stomp') { foeSound(f, 'w02.boing'); return 'block'; }
    if (how === 'back') { if (f.s0 === 6) { openingTo(f, 7, f.num.breath + 0.4); foeSound(f, 'w02.sag'); } return; }
    if (how === 'blast') { foeHurt(f, 4, dirX, 'back'); return 'eat'; }
    // A letter counts if it comes from behind, at the height of the cork.
    var y = openingCork(f);
    if (dirX === f.facing && Math.abs(FoeAt.y - y) < 38 && (w2Mid(f) - FoeAt.x) * f.facing > 0) { foeSound(f, 'w02.pfft'); fxStar(w2Mid(f) - f.facing * 100, y, 4); fxPaper(w2Mid(f) - f.facing * 100, y, -f.facing, 4); f.x += f.facing * 5; return; }
    foeSound(f, 'w02.boing'); f.squashT = Math.max(f.squashT, 0.1);
    return 'eat';
  },
  dead: function (f) {
    f.v0 = w2Mid(f); f.v1 = f.y + f.h; f.h = OP_H;
    for (var i = 0; i < Things.n; i++) if (Things.a[i].kind === TH_WINDAWNING && Things.a[i].x >= Op.x0 - TS && Things.a[i].x < Op.x1) Things.a[i].s2 = 2;
    sfx('w02.whizz'); fxPaper(f.v0, f.v1 - 100, 0, 24, W2.red); fxPaper(f.v0, f.v1 - 100, 0, 24, W2.gold);
  },
  anim: function (f) {
    if (!f.alive) return 'opening.die';
    if (!f.s1) return 'opening.float';
    if (f.gapT > 0) return 'opening.leak';
    var k = f.tellDur > 0 ? 1 - f.tellT / f.tellDur : 0, flick = (f.age >> 2) & 1;
    if (f.s0 === 1) return w2Pose(f, 'opening.swipe', k < 0.3 ? 0.1 : 0.3);
    if (f.s0 === 2) return w2Pose(f, 'opening.float', 0.05);
    if (f.s0 === 3) return w2Pose(f, 'opening.inhale', k < 0.4 ? 0.1 : 0.3);
    if (f.s0 === 4) return w2Pose(f, 'opening.inhale', flick ? 0.5 : 0.7);
    if (f.s0 === 5) return w2Pose(f, 'opening.inhale', 0.99);
    if (f.s0 === 6) return w2Pose(f, 'opening.inhale', flick ? 0.3 : 0.1);
    if (f.s0 === 7) { f.rate = 0.9; return f.anim && f.anim.done ? w2Pose(f, 'opening.leak', flick ? 0.7 : 0.99) : 'opening.leak'; }
    if (f.s0 === 8) return w2Pose(f, 'opening.float', 0.1);
    if (f.s0 === 9) return w2Pose(f, 'opening.bounce', f.t0 > f.num.air * 0.75 ? 0.7 : 0.3);
    if (f.s0 === 10 || f.s0 === 11) return w2Pose(f, 'opening.bounce', 0.5);
    return f.hurtT > 0 ? w2Pose(f, 'opening.leak', 0.3) : 'opening.float';
  },
  paint: openingPaint,
  under: openingUnder,
  over: openingOver
});

// It is light: everything it does shows in how it stretches.
function openingPaint(f, cx, cy) {
  if (!f.alive) return openingBeaten(f, cx, cy);
  if (!f.s1) return true;                                 // not here yet: the square is still open
  var sx = 1, sy = 1, a = f.age / 60, k = f.tellDur > 0 ? 1 - f.tellT / f.tellDur : 0;
  if (f.gapT > 0) { sx = 1 + Math.sin(a * 40) * 0.05; sy = 1 - Math.sin(a * 40) * 0.05; }
  else if (f.s0 === 0) { sy = 1 + Math.sin(a * 3) * 0.02; sx = 1 - Math.sin(a * 3) * 0.02; if (f.t1 > 0) sx *= Math.max(0.12, Math.abs(f.t1 - 0.17) / 0.17); }
  else if (f.s0 === 2) { sy = 0.96; sx = 1.03; }
  else if (f.s0 === 4) { k = 1 - f.t0 / f.num.inhale; sx = sy = 0.96 + k * 0.12 + Math.sin(a * 34) * 0.008; }
  else if (f.s0 === 5) sx = sy = 1.09 + Math.sin(a * 50) * 0.012 * (1 + k * 2);
  else if (f.s0 === 6) sx = sy = 0.94 + Math.max(0, f.t0 / 1.5) * 0.14;
  else if (f.s0 === 7) { sy = 0.9 + Math.sin(a * 9) * 0.02; sx = 1.02; }
  else if (f.s0 === 8) { sy = 1 - k * 0.24 + (k > 0.7 ? Math.sin(a * 60) * 0.012 : 0); sx = 1 + k * 0.14; }
  else if (f.s0 === 9) { k = Math.abs(f.t0 / f.num.air - 0.5) * 2; sy = 0.98 + k * 0.1; sx = 1.02 - k * 0.08; }
  else if (f.s0 === 10) { sy = (f.v1 ? 0.72 : 0.62) + (f.t0 < 0.3 ? (0.3 - f.t0) * 1.1 : 0) + Math.sin(a * 10) * 0.015; sx = 1.16; }
  else if (f.s0 === 11) { sy = openingSoft(f) ? 0.93 : 0.78; sx = openingSoft(f) ? 1.04 : 1.13; }
  bx.save(); bx.translate(Math.round(w2Mid(f) - cx), Math.round(f.y + f.h - cy)); bx.scale(sx, sy);
  if (!f.anim || !sprDraw(bx, f.anim.clip, f.anim.frame, 0, 0, f.facing < 0, f.def.pal)) openingPlain(f.facing);
  bx.restore();
  return true;
}
function openingPlain(d) {
  w2Disc(0, -100, 98, W2.red, W2.redL, W2.redD); w2Disc(d * 14, -104, 72, W2.creamL, '#ffffff', W2.creamD);
  for (var i = 0; i < 2; i++) { var q = d * 14 + (i ? 26 : -26); thR(W2_INK, q - 8, -130, 16, 4); thR(W2.redL, q - 8, -108, 16, 8); }
  thR(W2_INK, d * 14 - 36, -92, 72, 14); thR('#ffffff', d * 14 - 32, -90, 64, 6); thR(W2_INK, -28, -206, 56, 14); thR(W2_INK, -18, -230, 36, 26);
  w2Disc(-d * 104, -106, 14, W2.woodL, W2.creamL);
}

// Round the square like any balloon let go, smaller and smaller, and down over the roof of the tower.
function openingBeaten(f, cx, cy) {
  var e = 999 - f.dieT, T = 2.3, x1 = f.v0, y1 = Op.floor, i, big;
  for (i = 0; i < Things.n; i++) if (Things.a[i].kind === TH_CLOCKTOWER) { x1 = Things.a[i].x + Things.a[i].w * 0.5; y1 = Things.a[i].y + 64; }
  if (f.dieT < 990 || e > T) {
    big = SPR.clips['opening.die'] ? SPR.clips['opening.die'].frames : 1; i = Math.min(big - 2, 1 + Math.floor((e - T) / 0.16));
    var sag = Math.min(1, (e - T) / 0.5);
    // An empty skin over a pointed roof: the middle stays up on the ridge, the sides slide down the slates until the paws hang over the eaves.
    var mx = Math.round(x1 - cx), my = Math.round(y1 - cy - sag * 8), q;
    for (q = -90; q < 90; q += 2) {
      bx.save(); bx.beginPath(); bx.rect(mx + q, my - 200, 2, 330); bx.clip();
      bx.translate(mx, my + Math.round((Math.sqrt((q + 1) * (q + 1) + 100) - 10) * 0.85 * sag)); bx.scale(0.62, 0.62 + 0.5 * sag);
      if (!sprDraw(bx, 'opening.die', i, 0, 0, f.facing < 0)) openingPlain(f.facing);
      bx.restore();
    }
    return true;
  }
  var k = e / T, r = (1 - k) * 150 + 30, a = e * 6.4, s = 1 - k * 0.42;
  var x = f.v0 + (x1 - f.v0) * k + Math.sin(a) * r, y = f.v1 - 100 + (y1 - f.v1 + 60) * k - (1 - Math.cos(a)) * r * 0.55;
  bx.save(); bx.translate(Math.round(x - cx), Math.round(y - cy)); bx.rotate(Math.round(a / 0.3) * 0.3); bx.scale(s, s);
  if (!sprDraw(bx, 'opening.leak', Math.floor(e * 14), 0, 110, false)) openingPlain(1);
  bx.restore();
  return true;
}

function openingShadow(x, y, w, k) {
  bx.fillStyle = 'rgba(28,22,38,' + (0.22 + k * 0.4).toFixed(2) + ')';
  bx.fillRect(x - w, y - 4, w * 2, 6); bx.fillRect(x - w + 8, y - 6, w * 2 - 16, 10);
  if (k > 0.05) { bx.fillStyle = '#ffcf3f'; var q = Math.round((1 - k) * 26); bx.fillRect(x - w - q - 4, y - 3, 6, 4); bx.fillRect(x + w + q - 2, y - 3, 6, 4); }
}
function openingReach(f) { return f.v1 * f.v1 * (f.t0 < 0.3 ? f.t0 / 0.3 : 1); }     // 0 paws at home, 1 down
function openingUnder(f, cx, cy) {
  if (!f.alive || !f.s1 || f.gapT > 0) return;
  if (f.s0 === 2) {                                       // the far paw reaches round behind him
    var x = w2Mid(f) - cx, y = f.y + f.h - cy, r = openingReach(f), off = Math.abs(f.n0 - w2Mid(f)) < Math.abs(f.n1 - w2Mid(f)) ? f.n1 : f.n0;
    openingArm(Math.round(x), Math.round(y - 96), Math.round(x + (off - cx - x) * r), Math.round(y - 96 + (Op.floor - cy - y + 96) * r), true);
  }
  var fy = Math.round(Op.floor - cy), k = f.tellDur > 0 ? 1 - f.tellT / f.tellDur : 1;
  if (f.s0 === 1 || (f.s0 === 2 && f.v1 < 1)) { if (f.s0 === 2) k = 1; openingShadow(Math.round(f.n0 - cx), fy, Math.round(20 + k * 24), k); openingShadow(Math.round(f.n1 - cx), fy, Math.round(20 + k * 24), k); }
  else if (f.s0 === 9) { k = 1 - f.t0 / f.num.air; openingShadow(Math.round(f.n1 - cx), fy, Math.round(50 + k * 34), k); }
  else openingShadow(Math.round(w2Mid(f) - cx), fy, 74, 0);
}
// The arm that stretches and the paw that lands, in the tones of his sheet (design/art/w02-cast.js) and lit from the same side.
var OP_SLEEVE = ['#182338', '#25354b', '#28596a', '#307f86', '#4aa29e', '#8fd9cb'], OP_FUR = ['#8f5b3e', '#c4884d', '#e0bb8a', '#f3e3c3', '#fff6dc'];
var OP_DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function openingDot(ramp, v, x, y, i, j) { v = Math.floor(v + 0.5 + (OP_DOTS[(j & 3) * 4 + (i & 3)] / 16 - 0.47) * 0.5); thR(ramp[Math.max(0, Math.min(ramp.length - 1, v))], x + i, y + j, 1, 1); }
// One piece of the sleeve; q says which way it runs there, in sixteenths of half a turn, and the light goes across it.
function openingSleeve(sx, sy, r, q) {
  var nx = -Math.sin(q * Math.PI / 16), ny = Math.cos(q * Math.PI / 16), c, i, j; if (nx * 0.6 + ny * 0.7 < 0) { nx = -nx; ny = -ny; }
  for (j = -r; j < r; j++) for (i = -r; i < r; i++) { c = Math.max(-1, Math.min(1, (i * nx + j * ny) / r)); openingDot(OP_SLEEVE, 2.9 - c * 1.7 - (c + 0.35) * (c + 0.35) * 0.9 + (c < -0.3 && c > -0.6 ? 0.7 : 0), sx, sy, i, j); }
}
function openingPaw(sx, sy) {
  for (var j = -21; j < 24; j++) for (var i = -45; i < 45; i++) {
    var u = (i + 0.5) / 45, v = (j - 1) / 22.5, q = u * u + v * v, k = (i + j * 0.3 + 90) >> 1; if (q > 1) continue;
    var in2 = (i + 0.5) * (i + 0.5) / 1849 + (j - 1) * (j - 1) / 420; if (in2 > 1) { thR(W2_INK, sx + i, sy + j, 1, 1); continue; }
    if (j > 5 && j < 17 && (Math.abs(i + 14) < 2 || Math.abs(i) < 2 || Math.abs(i - 14) < 2)) { thR('#5a3b2a', sx + i, sy + j, 1, 1); continue; }
    var s = 3.1 - u * 1.1 - v * 1.5 - in2 * 0.5; if (s < 2.9) s += 0.6 - ((j + 60 + (k * 37 % 11) * 0.7) / 7 % 1) * 1.2;
    openingDot(OP_FUR, s, sx, sy, i, j);
  }
}

// A stretched arm, from the paw it is painted with to the ground, and the paw that lands.
function openingArm(x0, y0, x1, y1, pawed) {
  if (pawed) y1 -= 24;                                    // it ends inside the paw, not under it
  var n = Math.max(4, Math.round(Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) / 7)), i, k, x, y, pass;
  for (pass = 0; pass < 2; pass++) for (i = 0; i <= n; i++) {
    k = i / n; x = Math.round(x0 + (x1 - x0) * k); y = Math.round(y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 46);
    var r = Math.round(15 - Math.sin(k * Math.PI) * 5);
    if (!pass) thR(W2_INK, x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4);
    else { var q = (Math.round(Math.atan2(y1 - y0 - Math.cos(k * Math.PI) * 144, x1 - x0) / Math.PI * 16) + 32) % 16; thStamp('oparm|' + r + '|' + q, x, y, r * 2, r * 2, r, r, function (sx, sy) { openingSleeve(sx, sy, r, q); }); }
  }
  if (!pawed) return;
  thStamp('oppaw', x1, y1, 90, 46, 45, 21, openingPaw);
}
function openingOver(f, cx, cy) {
  if (!f.alive || !f.s1) return;
  var x = Math.round(w2Mid(f) - cx), y = Math.round(f.y + f.h - cy), d = f.facing, i, fy = Math.round(Op.floor - cy), k;
  if (f.s0 === 2 && f.gapT <= 0) {
    var near = Math.abs(f.n0 - w2Mid(f)) < Math.abs(f.n1 - w2Mid(f)) ? f.n0 : f.n1;
    k = openingReach(f);
    openingArm(x + d * 90, y - 64, Math.round(x + d * 90 + (near - cx - x - d * 90) * k), Math.round(y - 64 + (fy - y + 64) * k), true);
  }
  if (f.s0 === 4) {                                       // the street going into its mouth
    for (i = 0; i < 16; i++) {
      k = ((i * 0.618 + f.age * 0.021) % 1); var far = (1 - k) * (260 + (i * 71 % 230)) + 78, yy = y - 100 + (i * 97 % 200 - 60) * (1 - k * k);
      thR(i & 3 ? 'rgba(255,255,255,0.65)' : OP_LITTER[i >> 2], Math.round(x + d * far), Math.round(yy), i & 3 ? Math.round(18 + k * 26) : 7, i & 3 ? 2 : 6);
    }
  }
  var rest = f.gapT <= 0 && (f.s0 === 2 && f.v1 >= 1 || f.s0 === 7 || f.s0 === 10);
  if (rest) {                                             // here. Now.
    var qx = x - d * (f.s0 === 7 ? 70 : f.s0 === 10 ? 148 : 104), qy = Math.round(openingCork(f) - cy), r = 20 + Math.round(Math.sin(f.age * 0.25) * 3) * 2;
    bx.lineWidth = 6; bx.strokeStyle = W2_INK; bx.beginPath(); bx.arc(qx, qy, r, 0, 6.3); bx.stroke();
    bx.lineWidth = 3; bx.strokeStyle = (f.age >> 3) & 1 ? '#ffe27a' : '#ffffff'; bx.beginPath(); bx.arc(qx, qy, r, 0, 6.3); bx.stroke();
    for (i = -1; i < 2; i++) { var j = 14 + (f.age * 3 + i * 9) % 22; thR('#c8f4ec', qx - d * (24 + j) - 6, qy + i * 12 * j / 20 - 1, 14, 3); }
  }
}
