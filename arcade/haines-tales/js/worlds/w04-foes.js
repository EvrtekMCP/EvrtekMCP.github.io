'use strict';
// ---------------------------------------------------------------------------
// World 4, Sorting Works. The five enemies of this world.
//
//   STAMPER   winds up, jumps to where he was, slams.      Answer: be somewhere else, go under it.
//   GRABBER   stops over him, drops, carries him back.     Answer: keep running.
//   TAPER     shoots tape across the gap.                  Answer: not the glue; the top is a bridge.
//   LABELLER  sticks a label on him: belts run double.     Answer: dodge it, or use it.
//   STACK     falls on him, four tiles long.               Answer: cut it shorter, or climb what fell.
//
// Every wind-up goes through foeTell. A kind attacks only when he has been close
// for a while (f.t2), so nothing happens to somebody who has just come into view.
// ---------------------------------------------------------------------------

if (typeof sfxAdd === 'function') {
  sfxAdd('w04.stamp', [0.15, 0.38, 1], function (t, B) { tone('sine', 170, 42, 0.22, 0.50, t, B); hiss('lowpass', 1100, 200, 1, 0.16, 0.34, t, B); hiss('bandpass', 900, 300, 3, 0.26, 0.16, t + 0.05, B); });
  sfxAdd('w04.boing', [0.12, 0.20, 1], function (t, B) { tone('triangle', 180, 520, 0.16, 0.16, t, B); });
  sfxAdd('w04.leap', [0.20, 0.36, 1], function (t, B) { tone('triangle', 160, 900, 0.30, 0.26, t, B); hiss('highpass', 900, 3200, 1, 0.24, 0.10, t, B); });
  sfxAdd('w04.drop', [0.20, 0.30, 1], function (t, B) { tone('sawtooth', 760, 130, 0.24, 0.12, t, B); hiss('bandpass', 2400, 600, 2, 0.24, 0.20, t, B); });
  sfxAdd('w04.grab', [0.20, 0.28, 0], function (t, B) { tone('square', 210, 120, 0.08, 0.20, t, B); tone('triangle', 520, 780, 0.16, 0.18, t + 0.08, B); });
  sfxAdd('w04.zip', [0.25, 0.40, 1], function (t, B) { tone('sawtooth', 240, 1300, 0.34, 0.10, t, B); hiss('bandpass', 1200, 5000, 5, 0.34, 0.20, t, B); });
  sfxAdd('w04.fall', [0.30, 0.46, 1], function (t, B) { for (var i = 0; i < 4; i++) { hiss('lowpass', 900 - i * 120, 180, 1, 0.12, 0.36, t + i * 0.09, B); tone('sine', 170 - i * 18, 60, 0.12, 0.30, t + i * 0.09, B); } });
}

// How long he has been within so many tiles, across and up or down.
function w4Near(f, dt, across, high) {
  var dx = Math.abs(P.x + P.w * 0.5 - f.x - f.w * 0.5), dy = Math.abs(P.y + P.h - f.y - f.h);
  f.t2 = dx < across * TS && dy < high * TS && P.hp > 0 ? Math.min(3, f.t2 + dt) : Math.max(0, f.t2 - dt * 2);
  return f.t2 > 0.6;
}
function w4Dir(f) { return P.x + P.w * 0.5 >= f.x + f.w * 0.5 ? 1 : -1; }

// One frame of a clip, k of the way through it (0 to 1), whatever the clip's
// speed and however many frames it is painted with.
function w4Pose(f, clip, k) {
  var c = typeof SPR !== 'undefined' ? SPR.clips[clip] : null;
  f.rate = 0;
  if (f.anim) { f.anim.clip = clip; f.anim.t = c ? (Math.floor(Math.max(0, Math.min(0.999, k)) * c.frames) + 0.01) / c.fps : 0; }
  return clip;
}

// Is there something to stand on under this point, no more than `deep` px down?
function w4Footing(x, y, deep) {
  if (surfaceBelow(x, y - 4, deep + 4) >= 0) return true;
  var tx = Math.floor(x / TS);
  for (var r = Math.floor((y + 1) / TS); r <= Math.floor((y + deep) / TS); r++) { var v = tileAt(tx, r); if (isBlocking(v) || v === ONEWAY) return true; }
  return false;
}
// The first thing to stand on under a point, px, or -1.
function w4Floor(x, y) {
  var tx = Math.floor(x / TS), s = surfaceBelow(x, y - 2, TS * 14), r;
  for (r = Math.max(0, Math.floor((y + 1) / TS)); r < World.h; r++) { var v = tileAt(tx, r); if (isBlocking(v) || v === ONEWAY) { r *= TS; return s >= 0 && s < r ? s : r; } }
  return s;
}
// Going this way: not off an edge, not into a wall, not off its patch.
function w4Free(f, dir, leash) {
  var x = f.x + f.w * 0.5 + dir * (f.w * 0.5 + 6);
  if ((f.x - f.homeX) * dir > (f.leash || leash * TS)) return false;
  return w4Footing(x, f.y + f.h, TS * 0.6) && !blockedBox(f.x + dir * 6, f.y, f.w, f.h - 4);
}

// --- Stamper -----------------------------------------------------------------
// s0 0 hopping, 1 winding up, 2 going up, 3 hanging, 4 coming down, 5 flat (open)
// n0 hops since the last one, n1 where it is going
function stepStamper(f, dt) {
  var ready = w4Near(f, dt, 9, 6), N = f.num, k;
  if (f.s0 === 0) {
    if (f.grounded) {
      f.vx = 0; f.t0 -= dt;
      if (f.t0 <= 0) {
        if (ready && f.n0 >= N.hops) { f.s0 = 1; f.n0 = 0; f.facing = w4Dir(f); }
        else {
          var away = f.x - f.homeX, d = f.t2 > 0 ? w4Dir(f) : away > TS ? -1 : away < -TS ? 1 : f.facing;
          f.facing = d; f.vy = -430; f.grounded = false; f.n0++;
          f.v0 = (f.t2 > 0 ? Math.abs(P.x - f.x) > TS * 2.5 : Math.abs(away) > TS) && w4Free(f, d, 6) ? d * N.speed : 0;
          f.t0 = N.beat;
          foeSound(f, 'w04.boing');
        }
      }
    } else f.vx = f.v0;
    foeGravity(f, dt, TUNE.dogGravity);
    return;
  }
  f.vx = 0;
  if (f.s0 === 1) {
    if (!foeTell(f, N.tell)) {
      // Where he is NOW. In the 0.8 s it takes to get there he can be anywhere.
      var c = f.x + f.w * 0.5, want = P.x + P.w * 0.5 + P.vx * N.lead, far = N.reach * TS, home = f.homeX + f.w * 0.5, leash = f.leash || 9 * TS;
      want = Math.max(c - far, Math.min(c + far, want)); want = Math.max(home - leash, Math.min(home + leash, want));
      for (k = 0; k < 12 && Math.abs(want - c) > TS && !w4Footing(want, f.y + f.h - TS * 3, TS * 6); k++) want += want > c ? -TS : TS;
      f.n1 = want; f.s0 = 2; f.t0 = N.up;
      foeSound(f, 'w04.leap'); fxDust(c, f.y + f.h, 0, 8, '#d8c8f0');
    }
    foeGravity(f, dt, TUNE.dogGravity);
    return;
  }
  if (f.s0 === 5) {
    f.t0 -= dt;
    if (f.t0 <= 0) { f.s0 = 0; f.t0 = N.beat; }
    foeGravity(f, dt, TUNE.dogGravity);
    return;
  }
  if (f.s0 === 2) {
    f.t0 -= dt;
    f.vy = -2 * N.high * TS / N.up * Math.max(0, f.t0 / N.up);
    f.vx = Math.max(-900, Math.min(900, (f.n1 - f.x - f.w * 0.5) / Math.max(dt, f.t0)));
    if (Math.abs(f.vx) > 30) f.facing = f.vx > 0 ? 1 : -1;
    if (f.t0 <= 0) { f.s0 = 3; f.t0 = N.hang; }
  } else if (f.s0 === 3) { f.vy = 0; f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 4; f.t1 = 0; foeSound(f, 'w04.drop'); } }
  else if (f.s0 === 4) { f.vy = 1150; f.t1 += dt; if (f.t1 > 1.6) { f.s0 = 0; f.t0 = 0.5; } }
  f.dropThrough = false;
  f.grounded = surfaceMove(f, dt);
  if (f.s0 === 4 && f.grounded) {
    f.s0 = 5; f.t0 = N.rest; f.landT = 0;
    stamperInk(f, 4);
    foeSound(f, 'w04.stamp');
    if (w4On(f.x)) feelShake(0.35);
    var col = f.v ? '#ffb0a0' : '#c49af0';
    fxDust(f.x, f.y + f.h, -1, 5, col); fxDust(f.x + f.w, f.y + f.h, 1, 5, col);
  }
}
// The puddle lies on what is there: it ends where the ledge ends, and none is left on a thing that moves away from under it.
function stamperInk(f, secs) {
  if (f.ride && f.ride.kind !== TH_BELT) return;
  var m = f.x + f.w * 0.5, l = m - 52, r = m + 52, y = Math.floor((f.y + f.h + 4) / TS), c;
  var bare = function (x) { var v = tileAt(x, y); return v === EMPTY || v === HAZARD; };
  if (!f.ride) {
    for (c = Math.floor(m / TS); c * TS > l; c--) if (bare(c - 1)) { l = Math.max(l, Math.min(m - 14, c * TS)); break; }
    for (c = Math.floor(m / TS) + 1; c * TS < r; c++) if (bare(c)) { r = Math.min(r, Math.max(m + 14, c * TS)); break; }
  }
  var t = w4Spawn(TH_INK4, { w: 4, h: 1, secs: secs, hue: f.v === 'office' ? 1 : 0 });
  if (t) { t.w = r - l; thingPut(t, l, f.y + f.h - TS); }
}
var FOE_STAMPER = foeKind({
  id: 'stamper', name: 'STAMPER', w: 1.4, h: 1.8, hp: 4, score: 200, col: '#a07848',
  num: { hops: 2, beat: 0.42, speed: 95, tell: 0.85, up: 0.42, high: 4.4, hang: 0.2, rest: 1.1, reach: 8, lead: 0 },
  touch: function (f) { return f.s0 === 5 ? 0 : 15; },
  // The office sort: grey, red ink, one hop, and it stamps where he is GOING.
  vars: { office: { name: 'OFFICE STAMPER', hp: 5, pal: { '#cda36a': '#98a8b4', '#6e35a8': '#b03030' }, num: { hops: 1, tell: 0.8, lead: 0.4, rest: 0.9, speed: 120 } } },
  revive: function (f) { f.t0 = 0.4; },
  step: stepStamper,
  hit: function (f, how) {
    if (how === 'stomp') {                                 // its own spring throws him, and the wind-up is gone
      P.vy = Math.min(P.vy, Input.jump.held ? -900 : -680);
      foeSound(f, 'spring');
      if (f.s0 === 1) stamperInk(f, 2.5);
      if (f.s0 !== 5) { f.s0 = 0; f.t0 = 0.7; f.n0 = 0; }
      return;
    }
    if (how === 'mail' && (f.s0 === 2 || f.s0 === 3)) { f.s0 = 4; f.t1 = 0; }     // shot out of the air: down it comes, short
  },
  anim: function (f) {
    if (foeOuch(f) && (f.s0 === 0 || f.stunT > 0)) return 'stamper.hurt';
    if (f.s0 === 1) return w4Pose(f, 'stamper.slam', foeTelling(f) < 0.3 ? 0 : 0.25);
    if (f.s0 === 2) return w4Pose(f, 'stamper.slam', 0.45);
    if (f.s0 === 3 || f.s0 === 4) return w4Pose(f, 'stamper.slam', 0.65);
    if (f.s0 === 5) return w4Pose(f, 'stamper.slam', f.t0 > 0.18 ? 0.9 : 0);
    if (!f.grounded) return w4Pose(f, 'stamper.move', f.vy < -120 ? 0.4 : f.vy < 120 ? 0.55 : 0.7);
    return w4Pose(f, 'stamper.move', f.landT > 0 ? 0.9 : f.t0 < 0.12 ? 0.05 : 0.2);
  },
  // Where it will come down, while it is up there.
  under: function (f, cx, cy) {
    if (!f.alive || f.s0 < 2 || f.s0 > 4) return;
    var x = f.x + f.w * 0.5, y = w4Floor(x, f.y + f.h);
    if (y < 0) return;
    var w = f.s0 === 2 ? 18 : 30;
    bx.globalAlpha = 0.45; thR('#201028', Math.round(x - cx) - w, Math.round(y - cy) - 4, w * 2, 4); thR('#201028', Math.round(x - cx) - w + 6, Math.round(y - cy) - 6, w * 2 - 12, 2); bx.globalAlpha = 1;
  },
  draw: function (f, cx, cy) {
    var m = Math.round(f.x - cx) + (f.w >> 1), foot = Math.round(f.y - cy + f.h), low = f.s0 === 5 ? 18 : f.s0 === 1 ? 10 : f.s0 === 2 ? -8 : 0;
    thR(W4_LINE, m - 24, foot - 18, 48, 18); thR('#3a4350', m - 22, foot - 16, 44, 8); thR(foeCol(f, '#6e35a8'), m - 22, foot - 6, 44, 4);
    thR(W4_LINE, m - 8, foot - 34 + low, 16, 18 - low); thR('#98a8b4', m - 6, foot - 32 + low, 12, Math.max(2, 14 - low));
    thR(W4_LINE, m - 15, foot - 62 + low, 30, 30); thR(foeCol(f, '#cda36a'), m - 13, foot - 60 + low, 26, 26); thR('#fff6dc', m - 9, foot - 54 + low, 8, 10); thR('#fff6dc', m + 2, foot - 54 + low, 8, 10);
    thR(W4_LINE, m - 5 + f.facing * 2, foot - 50 + low, 3, 5); thR(W4_LINE, m + 5 + f.facing * 2, foot - 50 + low, 3, 5);
  }
});

// --- Sorter Arm ---------------------------------------------------------------
// The box is the HAND. It hangs under a rail that reaches `leash` tiles to each
// side of where it was placed, and carries him to the end it faces.
// s0 0 following, 1 lamp lit, 2 dropping, 3 on the floor (open), 4 carrying, 5 going up, 6 limp (open)
// With two: whoever is under it when it comes down is the one it takes, and it keeps hold of him, whoever else comes near. f.who: which.
function grabberCan() { return P.invulnT <= 0 && P.ryeT <= 0 && P.hp > 0 && P.knockT <= 0; }
function grabberStep(f, dt) {
  var was = Duo.cur;
  if (Duo.on && f.s0 === 4) { if (duoIn(f.who)) duoUse(f.who); else { f.s0 = 5; f.t0 = 1; } }
  stepGrabber(f, dt);
  duoUse(was);
}
function stepGrabber(f, dt) {
  var ready = w4Near(f, dt, 9, 14), N = f.num, c = f.x + f.w * 0.5, home = f.homeX + f.w * 0.5, leash = f.leash || N.rail * TS;
  if (f.s0 === 0) {
    var px = Math.max(home - leash, Math.min(home + leash, f.t2 > 0 ? P.x + P.w * 0.5 : home)), dx = px - c;
    f.vx = approach(f.vx, Math.max(-N.speed, Math.min(N.speed, dx * 6)), 1500 * dt);
    f.vy = (f.homeY - f.y) * 6;
    if (f.t0 > 0) f.t0 -= dt;
    if (ready && f.t0 <= 0 && Math.abs(P.x + P.w * 0.5 - c) < TS * 0.7 && P.y > f.y + f.h * 0.5) { f.s0 = 1; f.vx = 0; }
  } else if (f.s0 === 1) {
    f.vx = f.vy = 0;
    if (!foeTell(f, N.tell)) { f.s0 = 2; f.t0 = 0; foeSound(f, 'w04.drop'); }
  } else if (f.s0 === 2) {
    f.vx = 0; f.vy = Math.min(1250, f.vy + 6500 * dt); f.t0 += dt;
    f.dropThrough = f.y + f.h < P.y + P.h - 10;            // through the ledges over his head
    if (w4One(f, grabberCan)) {
      if (Duo.on) f.who = Duo.cur;
      f.s0 = 4; f.t0 = 0; f.n0 = 0; f.v1 = Input.jump.held ? 1 : 0;
      playerUnride();
      foeSound(f, 'w04.grab'); feelHit(0.3, P.x + P.w * 0.5, P.y); fxPaper(P.x + P.w * 0.5, P.y + 20, 0, 5);
      return;
    }
  } else if (f.s0 === 3) { f.vx = f.vy = 0; f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 5; foeSound(f, 'platform'); } }
  else if (f.s0 === 5) {
    f.vx = 0; f.vy = -Math.min(300, Math.max(40, (f.y - f.homeY) * 5));
    if (f.y - f.homeY < 2) { f.y = f.homeY; f.vy = 0; f.s0 = 0; f.t0 = N.rest; }
  } else if (f.s0 === 6) { f.vx = f.vy = 0; f.t0 -= dt; if (f.t0 <= 0) f.s0 = 5; }
  if (f.s0 === 4) { grabberCarry(f, dt, home + leash * (f.faceHome < 0 ? -1 : 1)); return; }
  moveEntity(f, f.vx * dt, f.vy * dt);
  f.grounded = false; f.dropThrough = false;
  if (f.s0 === 2 && (f.hitY === 1 || f.t0 > 1.2)) {
    f.s0 = 3; f.t0 = N.stuck; f.vy = 0;
    if (f.hitY === 1) { foeSound(f, 'w04.box'); fxDust(f.x, f.y + f.h, -1, 4, '#e8d0b0'); fxDust(f.x + f.w, f.y + f.h, 1, 4, '#e8d0b0'); if (w4On(f.x)) feelShake(0.2); }
  }
}
// Up, along the rail, and let go. Four presses of jump and he has wriggled out.
function grabberCarry(f, dt, to) {
  var up = f.y - f.homeY, c = f.x + f.w * 0.5, held = Input.jump.held ? 1 : 0, ox = f.x, oy = f.y;
  f.t0 += dt;
  if (held && !f.v1) { f.n0++; foeSound(f, 'lidBlock'); fxPaper(c, P.y + 10, 0, 2); }
  f.v1 = held;
  f.vy = -Math.min(420, up * 6); f.vx = up < TS * 1.5 ? Math.max(-430, Math.min(430, (to - c) * 7)) : 0;
  moveEntity(f, f.vx * dt, f.vy * dt); f.grounded = false;
  var wx = f.x + f.w * 0.5 - P.w * 0.5, wy = f.y + f.h * 0.55;
  moveEntity(P, wx - P.x, wy - P.y);
  P.vx = P.vy = 0; P.knockT = 0.05; P.grounded = false; P.airJumps = TUNE.airJumps | 0;
  var there = up < TS * 0.4 && Math.abs(to - c) < 10, lost = Math.abs(P.x - wx) > TS || Math.abs(P.y - wy) > TS * 1.2, stuck = f.t0 > 0.5 && ox === f.x && oy === f.y;
  if (!there && !lost && !stuck && f.n0 < 4 && f.t0 < 7 && P.hp > 0) return;
  P.knockT = 0; P.vx = f.vx * 0.5; P.invulnT = Math.max(P.invulnT, 0.7);
  btnConsume(Input.jump);
  f.s0 = f.n0 >= 4 ? 6 : 5; f.t0 = 1;
  foeSound(f, 'w04.hook');
}
var FOE_GRABBER = foeKind({
  id: 'grabber', name: 'SORTER ARM', w: 1.4, h: 1.4, hp: 3, touch: 0, score: 200, flies: true, heavy: true, col: '#e07b2c',
  num: { speed: 260, tell: 0.9, stuck: 0.9, rest: 0.9, rail: 8 },
  step: grabberStep,
  hit: function (f, how) {
    if (how === 'mail' && f.s0 === 1) { f.s0 = 6; f.t0 = 1.2; }                 // straight in the lens: it forgets what it was doing
    if (how === 'stomp') { if (f.s0 === 2 || f.s0 === 1) { f.s0 = 3; f.t0 = 0.9; } foeSound(f, 'spring'); }
  },
  anim: function (f) {
    if (f.s0 === 6 || foeOuch(f)) return 'grabber.hurt';
    if (f.s0 === 1) return w4Pose(f, 'grabber.grab', foeTelling(f) < 0.22 ? 0.02 : 0.2);
    if (f.s0 === 2) return w4Pose(f, 'grabber.grab', 0.36);
    if (f.s0 === 3) return w4Pose(f, 'grabber.grab', 0.52);
    if (f.s0 === 4) return w4Pose(f, 'grabber.grab', 0.7);
    if (f.s0 === 5 && f.y - f.homeY > TS) return w4Pose(f, 'grabber.grab', 0.9);
    return 'grabber.move';
  },
  // The hand is painted at different depths in the cell; the box is the hand, so
  // the picture is moved until they agree. The rod takes up what is left.
  paint: function (f, cx, cy) {
    if (!f.anim || !f.alive || !sprHas(f.anim.clip)) return false;
    return sprDraw(bx, f.anim.clip, f.anim.frame, Math.round(f.x - cx) + f.w * 0.5, Math.round(grabberTop(f) - cy) + SPR.clips[f.anim.clip].oy, f.facing < 0, f.def.pal);
  },
  under: function (f, cx, cy) {
    if (!f.alive) return;
    var y = Math.round(f.homeY - cy) - 36, leash = f.leash || f.num.rail * TS, m = Math.round(f.homeX + f.w * 0.5 - cx), x = Math.round(f.x - cx) + (f.w >> 1), i;
    for (i = -1; i <= 1; i += 2) hangRod(f.homeX + f.w * 0.5 + i * (leash + 24), f.homeY - 36, cx, cy);          // the rail hangs from the roof
    w4Rail(m - leash - 20, y, m + leash + 20, y);
    for (i = -1; i <= 1; i += 2) w4Box(m + i * (leash + 24) - 6, y - 12, 12, 24, W4_OR[2], W4_OR[1], W4_OR[3]);
    // the end he is carried to has a lamp
    var e = m + f.faceHome * (leash + 24);
    thR(W4_LINE, e - 5, y + 12, 10, 8); thR(f.s0 === 4 ? '#fff0a0' : '#e05c48', e - 3, y + 14, 6, 4);
    var top = Math.round(grabberTop(f) - cy) + 4, n = top - y;
    if (n > 6) {
      thR(W4_LINE, x - 7, y, 14, n); thR(W4_OR[2], x - 5, y, 10, n); thR(W4_OR[3], x - 5, y, 2, n); thR(W4_OR[1], x + 3, y, 2, n);
      for (i = y + 14; i < top - 6; i += 28) { thR(W4_LINE, x - 9, i, 18, 6); thR(W4_IRON[2], x - 7, i + 2, 14, 2); }
      for (i = y + 4; i < top; i += 4) thR(W4_LINE, x + 9 + ((i >> 2) % 3), i, 2, 4);              // its cable
    }
    w4Box(x - 16, y - 10, 32, 14, W4_IRON[2], W4_IRON[1], W4_IRON[3]);
    if (f.s0 === 1) {                                                             // the lamp shines where it will drop
      var fl = w4Floor(f.x + f.w * 0.5, f.y + f.h), h = Math.max(0, fl - f.y - f.h);
      bx.globalAlpha = 0.2; thR('#ffcf5a', x - 22, Math.round(f.y - cy) + f.h, 44, h); bx.globalAlpha = 0.5; thR('#ffcf5a', x - 22, Math.round(fl - cy) - 4, 44, 4); bx.globalAlpha = 1;
    }
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx) + (f.w >> 1), y = Math.round(f.y - cy);
    thR(W4_LINE, x - 7, y - 30, 14, 36); thR(W4_OR[2], x - 5, y - 30, 10, 36);
    thR(W4_LINE, x - 18, y + 4, 36, 30); thR(W4_OR[2], x - 16, y + 6, 32, 26); thR(W4_LINE, x - 10, y + 10, 20, 18); thR('#fff6dc', x - 7, y + 12, 14, 14); thR(W4_LINE, x - 3 + f.facing * 2, y + 16, 6, 7);
    for (var i = -1; i <= 1; i++) thR(W4_LINE, x + i * 14 - 5, y + 30, 10, 14);
    if (f.s0 === 1) thR('#ffcf5a', x - 4, y - 2, 8, 6);
  }
});
var GRAB_LOW = [70, 62, 89, 95, 62, 68];                     // px from the plate to the fingertips, by picture
function grabberTop(f) {
  var low = 74, a = f.anim;
  if (a && a.clip === 'grabber.grab') { var c = SPR.clips[a.clip]; low = GRAB_LOW[Math.min(5, Math.floor(a.frame * 6 / c.frames))]; }
  else if (a && a.clip === 'grabber.hurt') low = 60;
  return f.y + f.h - low;
}

// --- Tape Spinner ---------------------------------------------------------------
// s0 0 scuttling, 1 winding up, 2 shooting, 3 holding the strip (open), 4 he is stuck: winding up to zip,
//    5 zipping out, 6 zipping back, 7 out of breath (open).  n1 its strip in Things, +1; v0 how long it is; v1 where it stood
function taperStrip(f) { var t = f.n1 ? Things.a[f.n1 - 1] : null; return t && t.kind === TH_STRIP && !t.gone && t.of === f ? t : null; }
function taperMouth(f) { return f.x + f.w * 0.5 + f.facing * 18; }
function taperLay(f, t) { var m = taperMouth(f); t.x = f.facing > 0 ? m : m - f.v0; t.w = Math.max(2, f.v0); t.y = f.y + f.h - 28; }
function stepTaper(f, dt) {
  var N = f.num, ready = w4Near(f, dt, N.len + 1, 4), t = taperStrip(f);
  if (f.s0 === 0) {
    if (f.t0 > 0) f.t0 -= dt;
    if (f.t2 > 0) f.facing = w4Dir(f);
    var d = f.facing, dx = Math.abs(P.x + P.w * 0.5 - f.x - f.w * 0.5), go = f.t2 > 0 ? (dx > TS * 5 ? 1 : 0) : 1;
    if (go && !w4Free(f, d, 4)) { go = 0; if (f.t2 <= 0) f.facing = -d; }
    f.vx = f.hurtT > 0 ? f.vx * 0.9 : go * d * N.speed;
    if (ready && f.t0 <= 0 && f.grounded && f.hurtT <= 0 && dx > TS * 1.2) { f.s0 = 1; f.vx = 0; }
  } else if (f.s0 === 1) {
    f.vx = 0;
    if (!foeTell(f, N.tell)) {
      t = w4Spawn(TH_STRIP, { w: 1, h: 1, secs: N.hold + 0.6 });
      if (!t) { f.s0 = 7; f.t0 = 1; }
      else {
        t.of = f; f.n1 = t.i + 1; f.s0 = 2; f.v0 = 0;
        t.w = 2; thingPut(t, taperMouth(f), f.y + f.h - 28);
        foeSound(f, 'w04.tape');
      }
    }
  } else if (f.s0 === 2) {
    f.vx = 0;
    if (!t) { f.s0 = 7; f.t0 = N.rest; }
    else {
      for (var s = STRIP_FAST * dt; s > 0; s -= 8) {
        var tip = taperMouth(f) + f.facing * (f.v0 + 8);
        if (f.v0 >= N.len * TS || isBlocking(tileAt(Math.floor(tip / TS), Math.floor((t.y + 5) / TS)))) { f.s0 = 3; f.t0 = N.hold; break; }
        f.v0 += 8;
      }
      taperLay(f, t);
    }
  } else if (f.s0 === 3) {
    f.vx = 0; f.t0 -= dt;
    if (!t || f.t0 <= 0) { f.s0 = 7; f.t0 = N.rest; }
    else { taperLay(f, t); if (t.s1 > 0) { f.s0 = 4; t.s1 = 0; } }
  } else if (f.s0 === 4) {
    f.vx = 0;
    if (t) { taperLay(f, t); t.t0 = Math.max(t.t0, 1.5); }
    if (!foeTell(f, N.zip)) { f.s0 = 5; foeSound(f, 'w04.zip'); f.v1 = f.x; }
  }
  if (f.s0 === 5 || f.s0 === 6) {
    // Along the strip and back again, whatever is under it.
    var goal = f.s0 === 5 && t ? f.v1 + f.facing * Math.max(0, f.v0 - f.w) : f.v1;
    f.vy = 0; f.x = approach(f.x, goal, (f.s0 === 5 ? N.fast : N.fast * 0.7) * dt); f.grounded = false;
    if (t) t.t0 = Math.max(t.t0, 0.75);
    if (f.x === goal) { if (f.s0 === 5) f.s0 = 6; else { f.s0 = 7; f.t0 = N.rest; } }
    else if ((f.age & 3) === 0) fxDust(f.x + f.w * 0.5, f.y + f.h - 20, f.s0 === 5 ? -f.facing : f.facing, 1, '#f0d0a0');
    return;
  }
  if (f.s0 === 7) { f.vx = 0; f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 0; f.t0 = N.wait; } }
  foeGravity(f, dt, TUNE.dogGravity);
}
var FOE_TAPER = foeKind({
  id: 'taper', name: 'TAPE SPINNER', w: 1.4, h: 1.4, hp: 3, touch: 15, score: 200, col: '#cda36a',
  num: { speed: 70, tell: 0.85, zip: 0.95, len: 9, hold: 3, fast: 560, rest: 0.9, wait: 0.8 },
  revive: function (f) { f.t0 = 0.5; },
  step: stepTaper,
  hit: function (f, how) {
    if (how === 'stomp' && f.s0 <= 1) { f.s0 = 7; f.t0 = 1.7; foeSound(f, 'w04.stuck'); }   // tangled in its own tape
    if (how === 'mail' && f.s0 === 4) { f.s0 = 3; f.t0 = 1; }                                // a letter in the teeth: no zip
  },
  anim: function (f) {
    if (f.s0 === 1) return w4Pose(f, 'taper.spit', foeTelling(f) < 0.25 ? 0.02 : 0.25);
    if (f.s0 === 2) return w4Pose(f, 'taper.spit', 0.45);
    if (f.s0 === 5 || f.s0 === 6) return w4Pose(f, 'taper.spit', 0.9);
    if (f.s0 === 4) return w4Pose(f, 'taper.spit', foeTelling(f) < 0.3 ? 0.65 : 0.25);
    if (f.s0 === 7 || foeOuch(f)) return 'taper.hurt';
    if (f.s0 === 3) return w4Pose(f, 'taper.spit', 0.65);
    return Math.abs(f.vx) < 8 ? w4Pose(f, 'taper.move', 0) : 'taper.move';
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx) + (f.w >> 1), foot = Math.round(f.y - cy + f.h), i, r;
    thR(W4_LINE, x - 12, foot - 12, 6, 12); thR(W4_LINE, x + 6, foot - 12, 6, 12);
    for (i = -18; i < 18; i += 2) { r = Math.round(Math.sqrt(324 - (i + 1) * (i + 1)) / 2) * 2; thR(W4_LINE, x - r - 2, foot - 28 + i, r * 2 + 4, 2); thR(W4_PAP[1], x - r, foot - 28 + i, r * 2, 2); }
    thR(W4_LINE, x - 8, foot - 36, 18, 16); thR('#fff6dc', x - 5, foot - 34, 5, 8); thR('#fff6dc', x + 3, foot - 34, 5, 8);
    thR('#f5e4c0', x + (f.facing > 0 ? 8 : -26), foot - 24, 18, 6);
  }
});

// --- Labeller --------------------------------------------------------------------
// s0 0 hovering, 1 drawing back, 2 diving, 3 it stuck the floor (open), 4 off to find another sticker (open), 5 blind (open)
function labellerCan() { return P.hp > 0 && P.ryeT <= 0; }
function labellerStep(f, dt) { var was = Duo.cur; stepLabeller(f, dt); duoUse(was); }        // it sticks to whoever is in its way
function stepLabeller(f, dt) {
  var ready = w4Near(f, dt, 9, 9), N = f.num, c = f.x + f.w * 0.5, m = f.y + f.h * 0.5, home = f.homeX, leash = f.leash || N.patch * TS, d;
  f.t1 += dt;
  if (f.s0 === 0) {
    var goal = f.t2 > 0 ? Math.max(home - leash, Math.min(home + leash, P.x - w4Dir(f) * TS * 3)) : home;
    f.vx = approach(f.vx, Math.max(-N.speed, Math.min(N.speed, (goal - f.x) * 3)), 700 * dt);
    f.vy = (f.homeY + Math.sin(f.t1 * 3.2) * 9 - f.y) * 5;
    f.facing = f.t2 > 0 ? w4Dir(f) : f.vx > 4 ? 1 : f.vx < -4 ? -1 : f.facing;
    if (f.t0 > 0) f.t0 -= dt;
    if (ready && f.t0 <= 0 && P.y + P.h * 0.5 > m + TS && Math.abs(P.x - f.x) < TS * 7 && hasLineOfSight(c, m, P.x + P.w * 0.5, P.y + P.h * 0.4)) { f.s0 = 1; f.n0 = 0; }
  } else if (f.s0 === 1) {
    f.vx = -f.facing * 26; f.vy = -22;                     // it draws back for the run-up
    var on = foeTell(f, N.tell);
    // It has chosen its spot a quarter of a second before it goes.
    if (!f.n0 && (!on || foeTelling(f) > 0.7)) { f.n0 = 1; f.v0 = P.x + P.w * 0.5; f.v1 = P.y + P.h * 0.55; f.facing = w4Dir(f); }
    if (!on) { f.s0 = 2; d = Math.sqrt((f.v0 - c) * (f.v0 - c) + (f.v1 - m) * (f.v1 - m)) || 1; f.t0 = Math.min(1.1, d / N.dive + 0.12); f.vx = (f.v0 - c) / d * N.dive; f.vy = (f.v1 - m) / d * N.dive; foeSound(f, 'droneDive'); }
  } else if (f.s0 === 2) {
    f.t0 -= dt; f.dropThrough = f.y + f.h < f.v1;
    if (w4One(f, labellerCan)) {
      var t = w4Spawn(TH_LABEL, { secs: N.label });
      if (t) { t.on = true; labelOn(t); }
      f.s0 = 4; f.t0 = 1.6; f.vx = -f.facing * 60; f.vy = -260;
    }
  } else if (f.s0 === 3) { f.vx = f.vy = 0; f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 4; f.t0 = 1.2; fxPaper(c, f.y + f.h, 0, 4); } }
  else if (f.s0 === 5) { f.t0 -= dt; f.vx = Math.cos(f.t1 * 7) * 90; f.vy = Math.sin(f.t1 * 7) * 70 + (f.y < f.homeY + TS ? 40 : -10); if (f.t0 <= 0) { f.s0 = 4; f.t0 = 0.8; } }
  if (f.s0 === 4) {
    f.t0 -= dt;
    f.vx = approach(f.vx, Math.max(-120, Math.min(120, (home - f.x) * 1.5)), 500 * dt); f.vy = approach(f.vy, Math.max(-150, Math.min(150, (f.homeY - f.y) * 3)), 900 * dt);
    if (Math.abs(f.vx) > 10) f.facing = f.vx > 0 ? 1 : -1;
    if (f.t0 <= 0 && Math.abs(f.y - f.homeY) < 14) { f.s0 = 0; f.t0 = N.wait; }
  }
  if (f.hurtT > 0 && f.s0 !== 2) f.vx *= 0.5;
  moveEntity(f, f.vx * dt, f.vy * dt); f.grounded = false; f.dropThrough = false;
  if (f.s0 === 2 && (f.hitY === 1 || f.hitX || f.t0 <= 0)) {
    if (f.hitY === 1) { f.s0 = 3; f.t0 = N.stuck; foeSound(f, 'w04.stuck'); fxPaper(c, f.y + f.h, 0, 3); }
    else { f.s0 = 4; f.t0 = 1.2; }
  }
}
var FOE_LABELLER = foeKind({
  id: 'labeller', name: 'LABELLER', w: 1.3, h: 1.3, hp: 2, touch: 0, score: 200, flies: true, col: '#f0d0a0',
  num: { speed: 150, tell: 0.85, dive: 600, stuck: 1, label: 4, wait: 1.1, patch: 6 },
  step: labellerStep,
  hit: function (f, how) {
    if (how === 'mail' && f.s0 === 1) { f.s0 = 5; f.t0 = 2; foeSound(f, 'w04.label'); }            // its own sticker across the eyes
    if (how === 'stomp') { if (f.s0 <= 2) f.s0 = 4; f.t0 = Math.max(f.t0, 0.8); }
  },
  anim: function (f) {
    if (f.s0 === 5 || foeOuch(f)) return 'labeller.hurt';
    if (f.s0 === 1) return w4Pose(f, 'labeller.stick', foeTelling(f) < 0.2 ? 0.02 : 0.25);
    if (f.s0 === 2) return w4Pose(f, 'labeller.stick', 0.45);
    if (f.s0 === 3) return w4Pose(f, 'labeller.stick', 0.65);
    if (f.s0 === 4) return w4Pose(f, 'labeller.stick', 0.9);
    return 'labeller.move';
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx) + (f.w >> 1), y = Math.round(f.y - cy), k = (f.age >> 1) & 1;
    thR(W4_LINE, x - 24, y - 4, 20 - k * 6, 4); thR(W4_LINE, x + 4 + k * 6, y - 4, 20 - k * 6, 4);
    w4Box(x - 19, y, 38, 38, '#f0d0a0', W4_OR[2], '#fff6dc'); thR(W4_OR[2], x - 17, y + 14, 34, 6);
    thR('#d0e4e0', x + f.facing * 6 - 8, y + 6, 7, 8); thR('#d0e4e0', x + f.facing * 6 + 2, y + 6, 7, 8);
    if (f.s0 < 3) { thR(W4_LINE, x + (f.facing > 0 ? 12 : -32), y + 20, 20, 16); thR('#ffffff', x + (f.facing > 0 ? 14 : -30), y + 22, 16, 12); }
  }
});

// --- Parcel Stack -----------------------------------------------------------------
// Its health is how many parcels it is tall, the one with the face included.
// s0 0 tottering, 1 leaning back, 2 falling, 3 a pair of boots (open), 4 calling them back
var STACK_H = 20;                                            // px a parcel adds
function stackTall(n) { return n > 0 ? 19 + STACK_H * n : 30; }
function stackFit(f, h) { var foot = f.y + f.h; f.h = h; f.y = foot - h; }
function stepStack(f, dt) {
  var ready = w4Near(f, dt, 4.6, 3.5), N = f.num, d, i, n = f.hp, foot = f.y + f.h, mid = f.x + f.w * 0.5;
  if (f.n0 !== f.hp && f.s0 < 2) {                           // one was knocked out of the middle
    fxChips(mid, f.y + STACK_H * 1.5, 6, W4_PAP[2]); foeSound(f, 'w04.box');
    f.n0 = f.hp; stackFit(f, stackTall(f.hp));
  }
  f.vx = 0;
  if (f.s0 === 0) {
    if (f.t0 > 0) f.t0 -= dt;
    if (P.hp > 0 && (f.t2 > 0 || (Math.abs(P.x - f.x) < TS * 11 && Math.abs(P.y + P.h - foot) < TS * 4))) f.facing = w4Dir(f);
    d = f.facing;
    if (f.grounded && f.hurtT <= 0) { if (w4Free(f, d, 4)) f.vx = d * N.speed; else if (f.t2 <= 0) f.facing = -d; }
    if (ready && f.t0 <= 0 && f.grounded) { f.s0 = 1; f.vx = 0; }
  } else if (f.s0 === 1) {
    if (!foeTell(f, N.tell)) { f.s0 = 2; f.t0 = 0; foeSound(f, 'w04.drop'); }
  } else if (f.s0 === 2) {
    f.t0 += dt;
    var a = Math.min(1, f.t0 / N.fall); a = a * a * Math.PI * 0.5;
    w4Each(stackFalls, f, a, n);
    if (f.t0 >= N.fall) {
      stackSpill(f, n - 1);
      f.s0 = 3; f.t0 = N.boots; stackFit(f, stackTall(0));
      foeSound(f, 'w04.fall'); if (w4On(f.x)) feelShake(0.4);
      for (i = 1; i <= n; i++) fxDust(mid + f.facing * i * TS, foot, f.facing, 2, '#e8d0b0');
    }
  } else if (f.s0 === 3) {
    f.t0 -= dt;
    if ((f.age % 40) === 0) f.facing = -f.facing;            // where are they?
    if (f.t0 <= 0) { f.s0 = 4; f.t0 = 0.6; foeSound(f, 'gnomeWake'); }
  } else {
    // Up it stands again, but never inside him or a ceiling.
    f.t0 -= dt; f.facing = w4Dir(f);
    var h = stackTall(f.hp), him; StackIn = 0; w4Each(stackIn, f, foot, h); him = StackIn;
    if (f.t0 <= 0 && !him && !blockedBox(f.x, foot - h, f.w, h - 2)) { f.s0 = 0; f.t0 = N.wait; f.n0 = f.hp; stackFit(f, h); foeSound(f, 'w04.box'); puff(mid, foot - h * 0.5, 0, -60, 6, W4_PAP[3]); }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
// On him, anywhere along the tower as it comes over (a: how far over).
function stackFalls(f, a, n) {
  var mid = f.x + f.w * 0.5, foot = f.y + f.h;
  for (var i = 1; i <= n * 2; i++) {
    var r = i * TS * 0.5, qx = mid + Math.sin(a) * r * f.facing, qy = foot - 14 - Math.cos(a) * r;
    if (P.x < qx + 13 && P.x + P.w > qx - 13 && P.y < qy + 13 && P.y + P.h > qy - 13) { playerHurt(f.num.hurt, f.facing); break; }
  }
}
var StackIn = 0;
function stackIn(f, foot, h) { if (P.x < f.x + f.w + 10 && P.x + P.w > f.x - 10 && P.y < foot && P.y + P.h > foot - h - 6) StackIn = 1; }
// What fell stays as a stair: one, then two on top of each other, away from the boots.
function stackSpill(f, n) {
  for (var i = 0; i < n; i++) {
    var high = i === 2 ? 1 : 0, w = 40, x = f.x + f.w * 0.5 + f.facing * (12 + (i ? 2 : 1) * 42) - w * 0.5, y = f.y + f.h - 34 - high * 36;
    while (blockedBox(x, y, w, 28) && Math.abs(x - f.x) > 8) x -= f.facing * 8;
    var t = w4Spawn(TH_PARCEL, { w: 1, h: 1, secs: f.num.boots + 0.5 + high * 0.1 });
    if (!t) return;
    t.w = w; thingPut(t, x, y); w4Body(t); t.vy = -120; t.n1 = i;
  }
}
var FOE_STACK = foeKind({
  id: 'stack', name: 'PARCEL STACK', w: 1.4, h: 3.1, hp: 4, score: 250, heavy: true, col: '#cda36a',
  touch: function (f) { return f.s0 >= 2 ? 0 : 15; },
  num: { speed: 48, tell: 1, fall: 0.3, hurt: 20, boots: 4, wait: 0.9 },
  size: function (f) { f.w = TS * 1.4; f.h = stackTall(4); },
  revive: function (f) { f.n0 = f.hp; f.t0 = 0.4; },
  step: stepStack,
  hit: function (f, how, dirX, amount) {
    if (how === 'stomp') { if (f.s0 === 0) f.s0 = 1; return; }                      // that is all it needed
    if (f.s0 === 2) return 'eat';
    if (f.s0 >= 3) f.hp = Math.min(f.hp, amount);                                   // only the boots are left
  },
  anim: function (f) {
    if (f.s0 === 1) return w4Pose(f, 'stack.topple', foeTelling(f) < 0.3 ? 0.02 : 0.25);
    if (f.s0 >= 2) return w4Pose(f, 'stack.topple', 0.9);
    return foeOuch(f) ? 'stack.hurt' : 'stack.move';
  },
  paint: function (f, cx, cy) {
    var a = f.anim, c = a && SPR.clips[a.clip];
    if (!f.alive || !c || !sprHas(a.clip)) return false;
    var x = Math.round(f.x - cx) + f.w * 0.5, foot = Math.round(f.y - cy + f.h), flip = f.facing < 0, n = Math.max(1, f.hp);
    if (f.s0 >= 2 || n >= 4) {
      sprDraw(bx, a.clip, a.frame, x, foot, flip, f.def.pal);
      if (f.s0 === 2) stackFalling(f, x, foot, n);
      return true;
    }
    // Shorter: the head comes down on what is left of the tower.
    var u = c.oy / 94, cut = Math.round((12 + STACK_H * (n - 1)) * u), gone = Math.round(STACK_H * (4 - n) * u), head = Math.round(22 * u);
    var less = f.s0 === 1 && foeTelling(f) >= 0.3 ? f.facing * Math.round(23 * (4 - n) / 4 * u) : 0;             // leaning back, a short one leans less far
    bx.save(); bx.beginPath(); bx.rect(x - c.w, foot - cut, c.w * 2, cut + 8); bx.clip(); sprDraw(bx, a.clip, a.frame, x, foot, flip, f.def.pal); bx.restore();
    bx.save(); bx.beginPath(); bx.rect(x - c.w, foot - cut - head - 2, c.w * 2, head + 2); bx.clip(); sprDraw(bx, a.clip, a.frame, x + less, foot + gone, flip, f.def.pal); bx.restore();
    return true;
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx) + (f.w >> 1), foot = Math.round(f.y - cy + f.h), n = f.s0 >= 2 ? 0 : f.hp, i, lean = f.s0 === 1 ? -4 : 0;
    thR(W4_LINE, x - 16, foot - 14, 14, 14); thR(W4_LINE, x + 2, foot - 14, 14, 14);
    for (i = 0; i < n; i++) { var s = Math.round(Math.sin(f.age * 0.14 + i) * 3) + lean * i * f.facing; w4Parcel(x - 20 + s, foot - 32 - i * STACK_H, 40, 22, 0, i); if (i === n - 1) stackFace(x + s, foot - 30 - i * STACK_H, f.facing); }
    if (f.s0 === 2) stackFalling(f, x, foot, f.hp);
  }
});
function stackFace(x, y, dir) { thR(W4_LINE, x - 8 + dir * 4, y + 3, 5, 7); thR(W4_LINE, x + 4 + dir * 4, y + 3, 5, 7); thR(W4_LINE, x - 6 + dir * 4, y + 13, 13, 3); }
function stackFalling(f, x, foot, n) {
  var a = Math.min(1, f.t0 / f.num.fall); a = a * a * Math.PI * 0.5;
  for (var i = 0; i < n; i++) {
    var r = 18 + i * 30, qx = Math.round(x + Math.sin(a) * r * f.facing), qy = Math.round(foot - 14 - Math.cos(a) * r);
    w4Parcel(qx - 18, qy - 14, 36, 28, 0, i);
    if (i === n - 1) stackFace(qx, qy - 10, f.facing);
  }
}
