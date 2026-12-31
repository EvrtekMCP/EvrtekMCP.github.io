'use strict';
// World 8, Dead Letter Office. The boss of this world: THE DEAD LETTER.
//
// Every letter that never arrived, in one robe, under one cracked seal. He is solid only in light, and only
// the seal can be hurt: the robe swallows letters, it is made of them.
//
//   phase 1   LIGHT A LAMP NEAR HIM, THEN HIT THE SEAL. One hand comes down where he stands; every third
//             time a breath that puts the lamps out, and the dark carries him somewhere else. Lit, he is solid: he can be bumped into.
//   phase 2   FIND THE GAP. Letters circle him, stop, and burst outwards; the gap in the circle is the place
//             to stand. The two beside the gap are marked RETURN: a thrown letter sends one home. A moth eats lamps.
//   phase 3   THE LAMPS BREAK. Only his own letters shine now: one that passes the seal shows him for a
//             moment, and in that moment he can be hit.
//
// Nobody reads him to the end in one go: after a few letters (num.bear) he slips away, and his hand is the next thing out of the dark.
//
// His arena is part of him: thirty tiles, six lamps, two ledges. design/worlds/w08.md has it as rows of tiles.
//
// Two carriers (js/duo.js): he goes for them by turns, and keeps to the one he has begun with (f.turn); what comes down hits whoever is under it.
//
// s0  0 drifting, 1 the hand goes up, 2 it is down, 3 letters circle, 4 they are off, 5 breathing in,
//     6 gone in the dark, 7 caught in the light
// s2 which attack is next, t0 the clock of the state, t1 until light can startle him again, t2 how long he stays
// shown (phase 3), bombs the letters he has taken since he last hid, v0 how solid he looks, n0 where the hand comes down, n1 the angle of the gap, v1 a direction

var DL_SEAL = 206;             // the middle of the seal over his feet, px
var DL_HAND = 100;             // the hand's reach to the side, px
var DL_BODY = 34;              // half of the robe that can be bumped into, px
var DL_CROSS = 99;             // bombs, when he has had enough: until his hand has come down
var DL_ORBIT = 88, DL_CHEST = 128;
var DL_TURNS = [['hand', 'hand', 'breath'], ['ring', 'ring', 'hand', 'breath'], ['ring', 'hide', 'hand', 'hand', 'hide', 'ring', 'hand']];

function dlRoom(f) {           // [left, right] of the arena, px
  var mid = f.homeX + f.w * 0.5, l = World.arena ? (World.arena.gateTx + 1) * TS : mid - 15 * TS;
  DL_BOX.l = l; DL_BOX.r = mid * 2 - l; if (DL_BOX.r < l + 12 * TS) { DL_BOX.l = mid - 15 * TS; DL_BOX.r = mid + 15 * TS; }
  return DL_BOX;
}
var DL_BOX = { l: 0, r: 0 };
function dlGlide(f, mid, v, dt) {
  var b = dlRoom(f), x = Math.max(b.l + 96, Math.min(b.r - 96, mid)) - f.w * 0.5, d = x - f.x;
  f.vx = Math.max(-v, Math.min(v, d * 6)); f.x += f.vx * dt;
  return Math.abs(d);
}
function dlSolid(f) { return f.phase < 2 ? isLit(w8Mid(f), f.y + f.h - DL_SEAL, true) : f.t2 > 0 && f.bombs < f.num.bear[2]; }

function dlNext(f) {
  var turns = DL_TURNS[f.phase], a = turns[f.s2 % turns.length], i, lit = 0;
  if (f.bombs >= DL_CROSS) a = 'hand'; else f.s2++;
  if (a === 'breath') {
    for (i = 0; i < W8.lamps.length; i++) if (W8.lamps[i].on) lit++;
    if (!lit) a = 'hand';                              // nothing to blow out
  }
  if (Duo.on && (a === 'hand' || a === 'ring')) { f.turn = f.turn ? 0 : 1; if (!duoIn(f.turn)) f.turn = 1 - f.turn; duoUse(f.turn); }
  if (a === 'hand') { f.s0 = 1; f.facing = P.x + P.w * 0.5 >= w8Mid(f) ? 1 : -1; f.n0 = P.x + P.w * 0.5; }
  else if (a === 'ring') {
    f.s0 = 3;
    // The gap opens over a spot three tiles from where he stands, one side and then the other.
    var b = dlRoom(f), px = P.x + P.w * 0.5; f.v1 = f.v1 > 0 ? -1 : 1;
    var x = px + f.v1 * 3.2 * TS;
    if (x < b.l + 50 || x > b.r - 50) { f.v1 = -f.v1; x = px + f.v1 * 3.2 * TS; }
    f.n0 = x; f.n1 = Math.atan2(DL_CHEST - 40, x - w8Mid(f));
  } else if (a === 'breath') { f.s0 = 5; }
  else dlVanish(f, f.num.hide);
}
// Into the dark, and out of it on the other side of him.
function dlVanish(f, secs) {
  var b = dlRoom(f), px = P.x + P.w * 0.5, side = px > (b.l + b.r) * 0.5 ? -1 : 1;
  f.bombs = 0; f.s0 = 6; f.t0 = secs; f.n0 = px + side * (f.phase === 2 ? 6 + (f.s2 * 5) % 4 : 7) * TS; f.t2 = 0;
  if (Duo.on) f.n0 = dlFree(f, b);
}
// With two in the room he comes out where neither of them stands: the place he meant, or the nearest to it with room round it.
function dlFree(f, b) {
  for (var i = 0, x, k, ok; i < 24; i++) {
    x = f.n0 + (i & 1 ? -1 : 1) * ((i + 1) >> 1) * TS;
    if (x < b.l + 96 || x > b.r - 96) continue;
    for (ok = true, k = 0; k < 2; k++) if (duoIn(k) && Math.abs(Duo.a[k].P.x + Duo.a[k].P.w * 0.5 - x) < TS * 4) ok = false;
    if (ok) return x;
  }
  return f.n0;
}
function dlBlowOut(f) {        // the nearest first
  for (var i = 0; i < W8.lamps.length; i++) { var q = W8.lamps[i]; if (q.on) q.v1 = 0.05 + Math.abs(lampX(q) - w8Mid(f)) / 900; }
}

// What can be hit can hit: in the light he is solid, and nobody walks through him unharmed.
function dlBrush(f) {
  var d = P.x + P.w * 0.5 - w8Mid(f);
  if (Math.abs(d) < DL_BODY + P.w * 0.5 && P.y + P.h > f.homeY + f.h - DL_SEAL - 40) playerHurt(f.num.brush, d >= 0 ? 1 : -1);
}
function dlStruck(f) {         // under the hand on its way down
  var px = P.x + P.w * 0.5;
  if (Math.abs(px - f.n0) < 40 + P.w * 0.5 && P.y + P.h > f.homeY + f.h - 310 * (1 - (f.t0 - f.num.rest) / 0.16)) playerHurt(f.num.hurt, px >= f.n0 ? 1 : -1);
}
function dlStep(f, dt) {
  if (!Duo.on) { dlGoes(f, dt); return; }
  var me = Duo.cur;
  if (f.s0 > 0 && f.s0 < 5 && duoIn(f.turn | 0)) duoUse(f.turn | 0);
  dlGoes(f, dt);
  duoUse(duoStopped() ? Duo.rest : me);
}
function dlGoes(f, dt) {
  var n = f.num, px = P.x + P.w * 0.5, mid = w8Mid(f), foot = f.homeY + f.h, sealY = foot - DL_SEAL, i, q, was = f.v0 > 0.5;
  w8List();
  f.y = f.homeY; f.grounded = false; f.vy = 0; f.vx = 0;
  if (f.t1 > 0) f.t1 -= dt;
  if (f.phase === 2) {                                 // his letters are the only lamps left
    if (f.t2 > 0) f.t2 -= dt;
    if (f.s0 !== 6) for (i = 0; i < Toss.n; i++) { q = Toss.a[i]; if (Math.abs(q.x - mid) < W8_MAIL && Math.abs(q.y - sealY) < W8_MAIL) { if (f.t2 <= 0) sfx('w08.sizzle', mid, sealY); f.t2 = n.shown; } }
  }
  var solid = f.s0 !== 6 && dlSolid(f);
  f.v0 = approach(f.v0, solid ? 1 : 0, dt * 9); f.shield = solid ? 1 : 0;
  // Caught. He throws an arm over his eyes and stands there: now.
  if (solid && !was && f.t1 <= 0 && f.phase < 2 && (f.s0 === 0 || f.s0 === 5)) {
    f.s0 = 7; f.t0 = n.caught; f.t1 = 4.5; sfx('w08.sizzle', mid, sealY); fxStar(mid, sealY, 8, '#fff0a8'); feelHit(0.3, mid, sealY);
  }

  // Blinded, he only cowers.
  if (solid && f.v0 > 0.7 && f.s0 !== 7) w8Any(dlBrush, f);

  // He does not stand there to be read to the end: so many letters, and he slips away, and the next thing out of the dark is his hand.
  if (f.bombs >= n.bear[f.phase] && f.bombs < DL_CROSS && (f.s0 === 0 || (f.s0 === 3 && foeTelling(f) < 0.5))) { dlVanish(f, n.hide); f.bombs = DL_CROSS; }

  if (f.s0 === 0) {
    // Away from the nearest light, but never far from him.
    var goal = px + (mid >= px ? 1 : -1) * 5.5 * TS;
    if (f.phase < 2) for (i = 0; i < W8.lamps.length; i++) { q = W8.lamps[i]; if (q.on && Math.abs(lampX(q) - mid) < q.num.r * TS) goal = lampX(q) + (mid >= lampX(q) ? 1 : -1) * (q.num.r + 1) * TS; }
    dlGlide(f, goal, n.drift, dt); f.facing = px >= mid ? 1 : -1;
    f.t0 -= dt; if (f.t0 <= 0) dlNext(f);
  } else if (f.s0 === 1) {
    var k = foeTelling(f);
    if (k < 0.55) f.n0 = Math.max(DL_BOX.l + 44, Math.min(dlRoom(f).r - 44, px));            // it follows him, and then it does not
    if (k < 0.1) f.facing = f.n0 >= mid ? 1 : -1;
    f.x += Math.max(-n.rush, Math.min(n.rush, (f.n0 - f.facing * DL_HAND - mid) * 9)) * dt;
    if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = n.rest + 0.16; f.x = f.n0 - f.facing * DL_HAND - f.w * 0.5; foeSound(f, 'w08.swoop'); }
  } else if (f.s0 === 2) {
    f.t0 -= dt;
    if (f.t0 > n.rest) {                               // on its way down
      w8Any(dlStruck, f);
    } else if (f.t0 + dt > n.rest) {                    // the step it lands
      sfx('w08.slam', f.n0, foot); feelShake(0.6); feelHit(0.4, f.n0, foot);
      fxDust(f.n0, foot, 1, 6); fxDust(f.n0, foot, -1, 6); fxCloud(f.n0 + 30, foot, 1, 4); fxCloud(f.n0 - 30, foot, -1, 4); fxPaper(f.n0, foot - 20, 0, 8);
    }
    if (f.t0 <= 0) dlDone(f);
  } else if (f.s0 === 3) {
    f.vx = 0;
    if (!foeTell(f, n.tell)) { dlBurst(f, mid, foot - DL_CHEST); f.s0 = 4; f.t0 = 0.75; }
  } else if (f.s0 === 4) {
    f.t0 -= dt; if (f.t0 <= 0) dlDone(f);
  } else if (f.s0 === 5) {
    for (i = 0; i < W8.lamps.length; i++) if (W8.lamps[i].on) W8.lamps[i].n0 = foeTelling(f) * 0.9;
    if (!foeTell(f, n.tell + 0.1)) {
      foeSound(f, 'w08.breath'); dlBlowOut(f); feelShake(0.3); fxPaper(mid, sealY, 1, 6); fxPaper(mid, sealY, -1, 6);
      if (f.phase === 1 && foesUp(FOE_MOTH) < 1) dlMoth(f);
      dlVanish(f, n.gone);
    }
  } else if (f.s0 === 6) {
    f.t0 -= dt;
    if (f.t0 < n.gone * 0.7) dlGlide(f, f.n0, 900, dt);
    f.facing = px >= mid ? 1 : -1;
    if (f.t0 <= 0) { f.s0 = 0; f.t0 = f.phase === 2 ? 0.25 : n.wait * 0.6; }
  } else { f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 0; f.t0 = n.wait * 0.5; } }
}
function dlDone(f) { if (f.bombs >= DL_CROSS) f.bombs = 0; f.s0 = 0; f.t0 = f.phase === 2 ? 0.45 : f.num.wait; f.t1 = Math.min(f.t1, 0.6); }

// The circle of letters: seventeen places twenty-one degrees apart, less the three round the gap.
var DL_N = 17;
function dlPlace(f, i) {       // the angle of letter i, or NaN where the gap is
  var a = i * Math.PI * 2 / DL_N, d = a - Math.PI;
  return Math.abs(d) < 0.56 ? NaN : f.n1 + Math.PI + a;
}
function dlReturned(i) { return i === 6 || i === DL_N - 6; }       // the two that stand beside the gap
function dlBurst(f, x, y) {
  for (var i = 0; i < DL_N; i++) {
    var a = dlPlace(f, i); if (a !== a) continue;
    a -= Math.PI * 2;
    shotFire(x + Math.cos(a) * DL_ORBIT, y + Math.sin(a) * DL_ORBIT, Math.cos(a) * f.num.ring, Math.sin(a) * f.num.ring, 0, dlReturned(i) ? DL_BACK : DL_SHOT);
  }
  foeSound(f, 'w08.scatter'); feelShake(0.25);
}
var DL_SHOT = { dmg: 20, r: 8, life: 4 }, DL_BACK = { dmg: 20, r: 10, life: 4, back: true, backDmg: 4 };

function dlMoth(f) {
  var b = dlRoom(f), left = P.x > f.homeX, tx = Math.floor((left ? b.l : b.r) / TS) + (left ? 3 : -5);
  var m = foeSummon(f, FOE_MOTH, tx, Math.floor((f.homeY + f.h) / TS) - 8, left ? 1 : -1);
  if (m) { m.leash = 20 * TS; foeSound(m, 'w08.flutter'); }
}

var FOE_DEADLETTER = foeKind({
  id: 'deadletter', name: 'THE DEAD LETTER', w: 4, h: 8, boss: true, phases: 3, touch: 0, flies: true, score: 5000, col: '#d8ccae', blastWakes: true,
  hp: function (f) { return [15, 17, 16][f.phase] || 15; },
  num: { tell: 0.9, rest: 0.65, wait: 0.55, hurt: 38, brush: 16, ring: 250, drift: 74, rush: 620, caught: 1.15, gone: 1.3, hide: 0.9, shown: 1.1, bear: [9, 5, 3] },
  step: dlStep,
  // The door shuts, he breathes in, and the room goes dark, one lamp after the other. That is the whole lesson.
  enter: function (f) { f.s0 = 0; f.s2 = 0; f.t0 = 0.4; dlBlowOut(f); foeSound(f, 'w08.breath'); if (f.phase === 2) dlLast(f); if (f.phase === 1) dlMoth(f); },
  phaseUp: function (f) {
    f.s0 = 0; f.s2 = 0; f.t0 = 0.3; f.t1 = 0; f.t2 = 0; f.bombs = 0;
    if (f.phase === 1) dlMoth(f); else dlLast(f);
    lightFlare(w8Mid(f), f.y + f.h - DL_SEAL, TS * 10, 0.9);
  },
  // For the gate's players: a lamp that burns is half the way to him, the nearer to him the more; at the end it is a letter past his seal.
  nearly: function (f) {
    if (f.phase === 2) return f.t2 > 0 ? 3 : 0;
    for (var i = 0, n = 0, q; i < W8.lamps.length; i++) { q = W8.lamps[i]; if (q.on) n = Math.max(n, 4 - Math.abs(lampX(q) - w8Mid(f)) / (6 * TS)); }
    return Math.max(0, n);
  },
  untouchable: function (f) { return !f.shield; },
  hit: function (f, how) {
    if (how === 'stomp') return 'block';
    if (how !== 'mail') return;
    // Where did it land? The seal, or the robe, which only gets fatter.
    var seal = f.y + f.h - DL_SEAL;
    if (FoeAt.y > seal + 62) { fxPaper(FoeAt.x, FoeAt.y, 0, 2); foeSound(f, "mailHit"); return "eat"; }
    f.bombs++;
  },
  dead: function (f) {
    // Every lamp burns, and every letter is on its way.
    for (var i = 0; i < W8.lamps.length; i++) { W8.lamps[i].s2 = 0; W8.lamps[i].v1 = 0; lampLight(W8.lamps[i]); }
    var x = w8Mid(f), y = f.y + f.h;
    lightFlare(x, y - 120, TS * 16, 9);
    for (i = 0; i < 46 && fxOk(); i++) partAdd(PT_PAPER, x + rnd(70), y - Math.random() * 220, rnd(170), -60 - Math.random() * 190, 1.4 + Math.random() * 2, 5 + (i & 3), i % 5 ? '#f8f0d8' : '#f8c060', -120, 0.985);
    sfx('w08.free');
  },
  anim: function (f) { return f.gapT > 0 ? 'deadletter.lit' : 'deadletter.drift'; },
  paint: dlPaint,
  shine: function (f) {
    if (!f.alive) { w8Rub(w8Mid(f), f.y + f.h - 120, 420, 1); return; }
    if (!f.s1) { w8Rub(w8Mid(f), f.y + f.h - 150, 210, 0.75); return; }
    if (f.gapT > 0) w8Rub(w8Mid(f), f.y + f.h - 150, 230, 0.95);
    else if (f.s0 !== 6) w8Rub(w8Mid(f), f.y + f.h - 150, 190, f.phase === 2 ? Math.max(f.v0, f.s0 === 2 ? 0.35 : f.s0 === 0 ? 0.1 : 0) : 0.3 + 0.6 * f.v0);
  },
  eyes: dlOver,
  draw: function (f, cx, cy) {
    var x = Math.round(w8Mid(f) - cx), y = Math.round(f.y + f.h - cy);
    thBox(x - 56, y - 160, 112, 160, '#d8ccae', '#f8f0d8', '#a08c6c'); thBox(x - 46, y - 256, 92, 100, '#a86068', '#d08c84', '#7a4a56'); w8Eyes(x, y - 210, 20, '#0c0c14', 24);
  }
});
// The last phase: no lamp will ever burn here again.
function dlLast(f) {
  for (var i = 0; i < W8.lamps.length; i++) if (Math.abs(lampX(W8.lamps[i]) - f.homeX) < 24 * TS) lampBreak(W8.lamps[i]);
  for (i = 0; i < Foes.n; i++) if (Foes.a[i].summoned && Foes.a[i].alive) { Foes.a[i].alive = false; Foes.a[i].dieT = 0; fxCloud(w8Mid(Foes.a[i]), Foes.a[i].y, 1, 4, '#c98b3c'); }
}

// Some of his pictures do not stand on the floor line. This puts them there, frame by frame, px.
var DL_FIX = { 'deadletter.lit': [-18, -24, -14, -17], 'deadletter.hide': [29, 30, -72, -125], 'deadletter.die': [-18, -24, -14, -17, -24, -38] };
function dlPaint(f, cx, cy) {
  if (!f.alive) return !!(f.anim && DL_FIX[f.anim.clip] && w8Pose(f, cx, cy, f.anim.clip, f.anim.frame, 1, 0, DL_FIX[f.anim.clip][f.anim.frame] || 0));
  var c = 'deadletter.drift', fr = f.anim && f.anim.clip === c ? f.anim.frame : (f.age >> 3) % 5, a = 0.5 + 0.5 * f.v0, dy = Math.round(Math.sin(f.age * 0.045) * 4) - 4, dx = 0, k = foeTelling(f), rest = f.num.rest;
  if (f.phase === 2) a = Math.max(0.12, f.v0);
  if (!f.s1) a = 0.9;
  else if (f.gapT > 0) { c = 'deadletter.lit'; fr = (f.age >> 3) & 3; a = 1; dx = (f.age & 2) - 1; dy = 0; }
  else if (f.s0 === 7) { c = 'deadletter.lit'; fr = (f.age >> 3) & 3; a = 1; dy = 0; }
  else if (f.s0 === 1) { c = 'deadletter.hand'; fr = k < 0.3 ? 0 : 1; a = Math.max(a, 0.8); dy = Math.round(-5 * k); dx = Math.round(Math.sin(f.age * 1.5) * k * 2); }
  else if (f.s0 === 2) { c = 'deadletter.hand'; fr = f.t0 > rest * 0.35 ? 2 : f.t0 > rest * 0.15 ? 3 : 4; a = Math.max(a, 0.7); dy = 0; }
  else if (f.s0 === 3) { c = 'deadletter.scatter'; fr = k < 0.45 ? 0 : 1; a = Math.max(a, 0.8); }
  else if (f.s0 === 4) { c = 'deadletter.scatter'; fr = f.t0 > 0.6 ? 2 : f.t0 > 0.42 ? 3 : 4; a = Math.max(a, 0.7); }
  else if (f.s0 === 5) { c = 'deadletter.hide'; fr = k < 0.5 ? 0 : 1; a = Math.max(a, 0.8); }
  else if (f.s0 === 6) { if (f.t0 < f.num.gone * 0.72) return true; c = 'deadletter.hide'; fr = f.t0 > f.num.gone * 0.86 ? 2 : 3; a = 0.8; }
  if (DL_FIX[c]) dy += DL_FIX[c][fr] || 0;
  return w8Pose(f, cx, cy, c, fr, a, dx, dy) || !!SPR.clips[c] && false;
}

// On top of the dark: his eyes, the ring round a seal that can be hurt, where the hand is coming, the letters circling.
function dlOver(f, cx, cy) {
  if (!f.s1 || f.gapT > 0) return;
  var x = w8Mid(f) - cx, foot = f.y + f.h - cy, y = foot - DL_SEAL, k = foeTelling(f), i, a, r;
  if (f.v0 > 0.5 && f.s0 !== 6) {
    r = 58 + Math.round(Math.sin(f.age * 0.25) * 4); if (f.s0 === 7) { x += 30 * f.facing; y -= 16; } else if (f.s0 === 5) { y += k < 0.5 ? 4 : 14; }
    drawHalo(x, y, 120, '#8c5424', 0.8);
    bx.strokeStyle = f.age & 8 ? '#fff0a8' : '#f8c060'; bx.lineWidth = 3; bx.beginPath(); bx.arc(Math.round(x), Math.round(y), r, 0, Math.PI * 2); bx.stroke();
  } else if (f.s0 !== 6 && (f.phase < 2 || k > 0 || f.s0 === 2 || f.age % 46 < 16)) {
    w8Eyes(x - 2, y - 8, 23, '#f8c060', 8); w8Eyes(x - 2, y - 6, 23, '#fff0a8', 3);
  } else if (f.s0 === 6 && f.age % 22 < 7) w8Eyes(x, y - 6, 23, '#f8c060', 8);
  if (f.s0 === 1) {                                    // the hand's shadow, drawing together
    r = Math.round(74 - 34 * k); var hx = Math.round(f.n0 - cx), col = k > 0.55 ? '#ff7a4a' : '#f8c060';
    thR('rgba(248,192,96,0.22)', hx - r, foot - 6, r * 2, 6); thR(col, hx - r, foot - 3, r * 2, 3);
    thR(col, hx - r, foot - 12, 3, 12); thR(col, hx + r - 3, foot - 12, 3, 12);
    if (k > 0.55) for (i = 0; i < 3; i++) { var ay = foot - 40 - i * 16 + ((f.age * 2) % 16); thR('#ff7a4a', hx - 9, ay, 6, 4); thR('#ff7a4a', hx + 3, ay, 6, 4); thR('#ff7a4a', hx - 4, ay + 4, 8, 4); }
  }
  if (f.s0 === 3) {                                    // they circle, slow down, and stop with the gap where it will be
    var spin = Math.max(0, 0.6 - k) * 5, rr = DL_ORBIT + Math.max(0, 0.35 - k) * 240 - (k > 0.85 ? (k - 0.85) * 90 : 0), cyy = foot - DL_CHEST;
    for (i = 0; i < DL_N; i++) {
      a = dlPlace(f, i); if (a !== a) continue; a += spin;
      var lx = Math.round(x + Math.cos(a) * rr), ly = Math.round(cyy + Math.sin(a) * rr);
      if (!sprDraw(bx, 'shot.mailEnemy', (i + (f.age >> 3)) & 3, lx, ly + 16, false)) thR('#ffd9d4', lx - 9, ly - 6, 18, 12);
      drawHalo(lx, ly, 34, '#5c4c28', 0.7);
      if (dlReturned(i)) { bx.strokeStyle = '#ffd24a'; bx.lineWidth = 2; bx.beginPath(); bx.arc(lx, ly, 14, 0, Math.PI * 2); bx.stroke(); }
    }
    if (k > 0.45) {                                    // and a breath of light lies in it
      bx.globalAlpha = 0.14 + 0.08 * Math.sin(f.age * 0.4); bx.fillStyle = '#a8e0ff'; bx.beginPath();
      bx.moveTo(x, cyy); bx.lineTo(f.n0 - cx - 40, foot); bx.lineTo(f.n0 - cx + 40, foot); bx.fill(); bx.globalAlpha = 1;
      var gx = Math.round(f.n0 - cx), gw = 40;                  // here, on the floor: the same two posts as the hand's, but cool
      thR('rgba(168,224,255,0.25)', gx - gw, foot - 6, gw * 2, 6); thR('#a8e0ff', gx - gw, foot - 3, gw * 2, 3); thR('#a8e0ff', gx - gw, foot - 12, 3, 12); thR('#a8e0ff', gx + gw - 3, foot - 12, 3, 12);
    }
  }
  if (f.s0 === 5) for (i = 0; i < 14; i++) {           // the breath goes in: paper and sparks from every side
    a = i * 0.45 + 0.3; r = 60 + (300 - (f.age * 7 + i * 47) % 300);
    thR(i % 3 ? '#d8ccae' : '#f8c060', Math.round(x + Math.cos(a) * r), Math.round(y + 14 + Math.sin(a) * r * 0.7), 7, 3);
  }
}

if (typeof sfxAdd === 'function') {
  sfxAdd('w08.breath', [0.5, 1.19, true], function (t, B) { hiss('bandpass', 500, 2600, 1, 0.45, 0.4, t, B); hiss('lowpass', 2400, 200, 1, 0.8, 0.45, t + 0.3, B); tone('sine', 120, 60, 0.7, 0.2, t + 0.3, B); });
  sfxAdd('w08.slam', [0.2, 0.41, true], function (t, B) { hiss('lowpass', 1500, 80, 1, 0.34, 0.5, t, B); tone('sine', 105, 38, 0.3, 0.45, t, B); hiss('bandpass', 3000, 1200, 2, 0.2, 0.16, t + 0.04, B); });
  sfxAdd('w08.sizzle', [0.4, 0.5, true], function (t, B) { hiss('highpass', 3000, 7000, 1, 0.4, 0.22, t, B); tone('sawtooth', 520, 190, 0.34, 0.18, t, B); tone('sawtooth', 540, 180, 0.34, 0.14, t, B); });
  sfxAdd('w08.scatter', [0.2, 0.28, true], function (t, B) { for (var i = 0; i < 6; i++) hiss('bandpass', 3600 - i * 300, 1400, 1.5, 0.07, 0.24, t + i * 0.03, B); tone('triangle', 300, 900, 0.2, 0.16, t, B); });
  sfxAdd('w08.free', [1, 1.57, false], function (t, B) { var n = [523, 659, 784, 1047, 1319, 1568]; for (var i = 0; i < 6; i++) { tone('triangle', n[i], n[i], 0.5, 0.18, t + 0.3 + i * 0.14, B); hiss('bandpass', 1600 + i * 300, 3200, 1.5, 0.16, 0.12, t + 0.3 + i * 0.14, B); } });
}
