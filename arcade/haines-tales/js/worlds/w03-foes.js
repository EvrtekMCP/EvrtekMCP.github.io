'use strict';
// World 3, Night Mail Train. The five enemies of this world.
//
//   INSPECTOR  punches a hole in the roof in front of him.   Over him, or back?
//   COUPLER    iron jaws in the gap between two carriages.   Now, or next time?
//   SUITCASE   one of these is alive.                        Which one blinks?
//   SIGNAL     shuts the low way, then the high way.         Over or under?
//   HANDCAR    comes up from behind.                         Can you keep going?
//
// They all stand on what moves here as well as he does (surfaceMove), and w03Foot() is how they know where it ends.

// How fast a clip has to run so that its first `part` lasts exactly `secs`: a wind-up as long as its tell, whatever sheet it is on.
function w03Rate(clip, part, secs) {
  var c = typeof SPR !== 'undefined' ? SPR.clips[clip] : null;
  return c ? c.frames * part / c.fps / secs : 1;
}
function w03Dx(f) { return P.x + P.w * 0.5 - f.x - f.w * 0.5; }
function w03Hits(x0, y0, x1, y1) { return P.x < x1 && P.x + P.w > x0 && P.y < y1 && P.y + P.h > y0; }

// --- The Ticket Inspector ------------------------------------------------------
// s0  0 on his round, 1 the punch goes up, 2 it is stuck in the roof (hit him now: double), 3 turning round, slowly
// t0  that state's clock; t1 until he may punch again; t2 how long he has known you are behind him; s1 the second punch is still to come
var INSP_REST = 1.1;
var FOE_INSPECTOR = foeKind({
  id: 'inspector', name: 'TICKET INSPECTOR', w: 1.4, h: 2.1, hp: 5, touch: 15, score: 250, col: '#2c4078', heavy: true, stun: 1.1,
  num: { speed: 55, see: 6.5, tell: 1.0, hole: 2, holeSecs: 4, turn: 0.9, again: 1.8, both: 0 },
  vars: { office: { name: 'OFFICE INSPECTOR', hp: 6, pal: { '#222f4f': '#5a2f3c', '#c9973f': '#d8c070' }, num: { speed: 70, tell: 0.85, turn: 0.35, holeSecs: 5, both: 1 } } },
  step: function (f, dt) {
    var n = f.num, dx = w03Dx(f), dy = P.y + P.h - f.y - f.h, feet = f.y + f.h, near = Math.abs(dx) < n.see * TS && Math.abs(dy) < TS * 2.6;
    if (f.t1 > 0) f.t1 -= dt;
    f.vx = 0;
    if (!f.grounded && f.s0 === 1) f.s0 = 0;
    if (f.s0 === 0) {
      var front = f.x + f.w * 0.5 + f.facing * (f.w * 0.5 + 8), mid = f.x + f.w * 0.5 + f.facing * (f.w * 0.5 + 2 + n.hole * TS * 0.5);
      var far = (f.x - f.homeX) * f.facing > (f.leash || TS * 6);
      f.t2 = near && dx * f.facing < -f.w * 0.5 ? f.t2 + dt : 0;
      if (near && dx * f.facing > 0 && f.t1 <= 0 && f.grounded && w03Foot(mid, feet)) { f.s0 = 1; f.s1 = n.both; }
      else if (f.grounded && (!w03Foot(front, feet) || f.hitX === f.facing || far || f.t2 > 0.5)) { f.s0 = 3; f.t0 = n.turn; f.t2 = 0; }
      else if (f.grounded) f.vx = f.facing * n.speed;
    } else if (f.s0 === 1) {
      if (!foeTell(f, n.tell)) { inspPunch(f); f.s0 = 2; f.t0 = f.s1 === 1 && n.both ? 0.45 : INSP_REST; }
    } else if (f.s0 === 2) {
      f.t0 -= dt;
      if (f.t0 <= 0) {
        // The office kind goes on to punch out the other side of himself.
        if (f.s1 === 1) { f.s1 = 2; f.facing = -f.facing; f.s0 = w03Foot(f.x + f.w * 0.5 + f.facing * 60, feet) ? 1 : 0; }
        else { f.s0 = 0; f.t1 = n.again; }
      }
    } else { f.t0 -= dt; if (f.t0 <= 0) { f.facing = -f.facing; f.s0 = 0; f.t2 = 0; } }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how, dirX) {
    if (how === 'stomp') { f.s0 = 3; f.t0 = f.num.turn * 0.5; return; }                   // cap down over his spectacles
    if (f.s0 === 2 && how === 'mail') { f.hp -= 1; fxStar(f.x + f.w * 0.5, f.y + 10, 3); return; }
    if (how === 'mail' && dirX === f.facing && f.s0 < 2) { f.s0 = 3; f.t0 = 0.4; f.tellT = 0; }   // from behind: he drops it and spins round
  },
  anim: function (f) {
    if (foeOuch(f)) return 'inspector.hurt';
    if (f.s0 === 1) { f.rate = w03Rate('inspector.punch', 0.4, f.num.tell); return 'inspector.punch'; }
    if (f.s0 === 2) { f.rate = 0.8; return 'inspector.punch'; }
    f.rate = f.s0 === 3 ? 0.35 : Math.abs(f.vx) > 1 ? f.num.speed / 60 : 0;
    return 'inspector.move';
  }
});
function inspHit(f, x, feet) { if (w03Hits(x, feet - 44, x + 36, feet + 4)) playerHurt(12, f.facing); }
function inspPunch(f) {
  var w = f.num.hole * TS, x = f.facing > 0 ? f.x + f.w + 2 : f.x - 2 - w, feet = f.y + f.h, r = 34;
  foeSound(f, 'w03.punch'); feelHit(0.3, x + w * 0.5, feet);
  w03Each(inspHit, f, f.facing > 0 ? x - 2 : x + w - r, feet);
  if (w03Punch(x, feet, f.num.hole, f.num.holeSecs)) { fxPaper(x + w * 0.5, feet - 6, f.facing, 8); fxChips(x + w * 0.5, feet, 5, W3.steel); }
}

// --- The Coupler -----------------------------------------------------------------
// s0  0 shut and resting: a step like any other, 1 opening, 2 snap, 3 jammed open by a letter: a step for three seconds
// Its closed top is level with the roof beside it; the level puts its feet one row below that roof.
// n0 its foot, px; n1 the carriage it hangs from, as a number in Things; v0 v1 where that carriage was
var COUP_SHUT = 40, COUP_OPEN = 64;
var FOE_COUPLER = foeKind({
  id: 'coupler', name: 'COUPLER', w: 2, h: 1.25, hp: 3, touch: 0, score: 200, col: '#444458', heavy: true, flies: true, stomp: 'solid', ducks: true,
  num: { open: 1.0, rest: 0.8, jam: 3, bite: 20 },
  revive: function (f) { f.def = foeDef(f.kind, f.v); f.y = f.py = Math.round(f.homeY / TS) * TS; f.n0 = f.y + COUP_SHUT; f.h = COUP_SHUT; f.t0 = f.num.rest; f.n1 = -1; },
  step: function (f, dt) {
    var n = f.num, i, t, h;
    if (f.s2 === 0) {                                     // whose hook is it?
      f.s2 = 1;
      for (i = 0; i < Things.n && f.n1 < 0; i++) { t = Things.a[i]; if (t.kind === TH_CARRIAGE && Math.abs(t.homeY - f.n0 + COUP_SHUT) < 20 && (Math.abs(t.homeX - f.homeX - f.w) < TS * 1.6 || Math.abs(t.homeX + t.w - f.homeX) < TS * 1.6)) f.n1 = i; }
    }
    t = f.n1 >= 0 ? Things.a[f.n1] : null;
    if (t && t.s0 === 5) { foeHurt(f, 99, -1, 'crash'); return; }
    if (f.s0 === 0) { f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 1; foeSound(f, 'w03.jaw'); } }
    else if (f.s0 === 1) { if (!foeTell(f, n.open)) { f.s0 = 2; f.t0 = 0.2; coupSnap(f); } }
    else { f.t0 -= dt; if (f.t0 <= 0) { f.t0 = n.rest; f.s0 = 0; } }
    h = f.s0 === 1 ? COUP_SHUT + (COUP_OPEN - COUP_SHUT) * Math.min(1, foeTelling(f) * 1.6) : f.s0 === 3 ? COUP_OPEN : COUP_SHUT;
    f.def = f.s0 === 3 ? COUP_JAMMED : foeDef(f.kind, f.v);      // jammed, he stands in its mouth, level with the roof
    f.h += Math.max(-12, Math.min(3, h - f.h));
    f.x = f.homeX + (t ? t.x - t.homeX : 0) + (f.s0 === 3 && f.t0 < 0.6 ? (f.age & 2) - 1 : 0);
    f.y = f.n0 - f.h + (t ? t.y - t.homeY : 0);
    f.vx = f.vy = 0; f.grounded = false;
  },
  hit: function (f, how) {
    if (how === 'mail' && f.s0 === 1) { f.s0 = 3; f.t0 = f.num.jam; f.tellT = 0; foeSound(f, 'w03.jam'); fxPaper(f.x + f.w * 0.5, f.y + 12, 0, 4); }
  },
  anim: function (f) {
    if (f.s0 === 3) return 'coupler.hurt';
    if (f.s0 === 1) { f.rate = w03Rate('coupler.snap', 0.5, f.num.open); return 'coupler.snap'; }
    if (f.s0 === 2) { f.rate = 1.6; return 'coupler.snap'; }
    return 'coupler.move';
  }
});
var COUP_JAMMED = foeMerge(foeDef(FOE_COUPLER), { brim: COUP_OPEN - COUP_SHUT });
function coupHit(f) {
  if (!w03Hits(f.x + 2, f.y - 14, f.x + f.w - 2, f.n0)) return;
  P.onHat = -1;
  if (playerHurt(f.num.bite, w03Dx(f) >= 0 ? 1 : -1)) P.vy = -620;
}
function coupSnap(f) {
  foeSound(f, 'w03.snap'); feelHit(0.3, f.x + f.w * 0.5, f.y); fxSpark(f.x + f.w * 0.7, f.y + 14, f.facing, 7);
  w03Each(coupHit, f);
  for (var i = 0; i < Foes.n; i++) { var g = Foes.a[i]; if (g !== f && g.alive && !g.def.boss && g.kind !== FOE_COUPLER && aabbOverlap(f, g)) foeHurt(g, 3, 1, 'snap'); }
}

// --- The Luggage Rack ----------------------------------------------------------------
// s0  0 luggage, 1 the lid lifts, 2 hopping after him, 3 the lid goes back, 4 the bite, 5 empty and out of breath
// t0  that state's clock; s1 it stands on another one; n0 the last step something stood on it
var FOE_SUITCASE = foeKind({
  id: 'suitcase', name: 'LUGGAGE RACK', w: 1.5, h: 1.3, hp: 3, score: 150, col: '#885040', stun: 1.2, blastWakes: true, wake: 0,
  touch: function (f) { return f.s0 <= 1 ? 0 : 12; },
  num: { see: 5, wakeT: 0.8, tell: 0.8, hop: 190, up: 430, pause: 0.32, reach: 2.7, rest: 0.95, again: 0 },
  vars: { dusty: { name: 'DUSTY SUITCASE', hp: 4, pal: null, num: { see: 3.2, hop: 150, pause: 0.45, again: 8 } } },
  untouchable: function (f) { return f.s0 === 0; },
  step: function (f, dt) {
    var n = f.num, dx = w03Dx(f), dist = Math.abs(dx), dir = dx >= 0 ? 1 : -1, dy = Math.abs(P.y + P.h - f.y - f.h), under = f.age - f.n0 < 3;
    if (f.s0 === 0) { f.vx = 0; if (dist < n.see * TS && dy < TS * 4.5) suitWake(f); }
    else if (f.s0 === 1) { f.vx = 0; f.facing = dir; if (!foeTell(f, n.wakeT)) { f.s0 = 2; f.t0 = 0.1; } }
    else if (f.s0 === 2) {
      if (f.grounded) {
        f.vx = 0; f.t0 -= dt;
        if (n.again && dist > n.again * TS && !f.s1) { f.s0 = 0; fxCloud(f.x + f.w * 0.5, f.y + f.h, 1, 3); foeSound(f, 'w03.lid'); }     // back to sleep, in the dust
        else if (f.t0 <= 0 && !under) {
          f.facing = dir;
          if (dist < n.reach * TS && dy < TS * 3.2) { f.s0 = 3; foeSound(f, 'w03.lid'); }
          else if (dist < TS * 16) {
            var block = f.hitX === dir || suitAhead(f, dir), land = f.x + f.w * 0.5 + dir * (block ? 60 : 66);
            if (block || w03Foot(land, f.y + f.h + (f.s1 ? f.h : 0)) || w03Foot(land, f.y + f.h + TS)) {
              f.vx = dir * (block ? 130 : n.hop); f.vy = block ? -640 : -n.up; f.t0 = n.pause; f.grounded = false; f.ride = null; foeSound(f, 'w03.hop');
            }
          }
        }
      }
    } else if (f.s0 === 3) {
      f.vx = 0;
      if (!foeTell(f, n.tell)) {
        f.s0 = 4; f.t0 = 0; f.facing = dir;
        f.vx = f.facing * (w03Foot(f.x + f.w * 0.5 + f.facing * 86, f.y + f.h) || f.s1 ? 370 : 60); f.vy = -330; f.grounded = false; f.ride = null;
        foeSound(f, 'w03.chomp');
      }
    } else if (f.s0 === 4) { f.t0 += dt; if (f.grounded && f.t0 > 0.05) { f.s0 = 5; f.t0 = n.rest; f.vx = 0; foeSound(f, 'w03.chomp'); fxPaper(f.x + f.w * 0.5, f.y + 6, f.facing, 3); } }
    else { f.vx = 0; f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 2; f.t0 = 0.15; } }
    foeGravity(f, dt, TUNE.dogGravity);
    suitStack(f);
  },
  hit: function (f, how) {
    if (f.s0 === 0) { suitWake(f); return 'block'; }
    if (how === 'stomp') { f.s0 = 2; f.t0 = 0.4; foeSound(f, 'w03.lid'); return; }        // the lid slams on its own sock
    if (how === 'mail' && f.s0 === 3) { f.s0 = 5; f.t0 = f.num.rest; f.tellT = 0; foeSound(f, 'boxEat'); }     // straight into the open mouth: it chokes
  },
  anim: function (f) {
    if (foeOuch(f)) return 'suitcase.hurt';
    if (f.s0 === 1) { f.rate = w03Rate('suitcase.bite', 0.49, f.num.wakeT); return 'suitcase.bite'; }
    if (f.s0 === 3) { f.rate = w03Rate('suitcase.bite', 0.49, f.num.tell); return 'suitcase.bite'; }
    if (f.s0 === 4) { f.rate = 0; return 'suitcase.bite'; }
    if (f.s0 === 5) { f.rate = f.t0 > f.num.rest - 0.3 ? 1 : 0; return 'suitcase.bite'; }
    return 'suitcase.move';
  },
  shine: function (f) { if (typeof w8Dusty === 'function') w8Dusty(f); },      // in the dark of world 8
  // Asleep it is the first frame, and every couple of seconds, for a blink, the second: that is the whole clue.
  paint: function (f, cx, cy) {
    if (f.s0 !== 0 || !f.alive) return false;
    var c = f.age % 156;
    return sprDraw(bx, 'suitcase.move', c < 9 || (c > 16 && c < 22) ? 1 : 0, Math.round(f.x - cx) + f.w * 0.5, Math.round(f.y - cy) + f.h, false, f.def.pal);
  }
});
foeDef(FOE_SUITCASE, 'dusty').pal = SUIT_DUSTY;
function suitWake(f) { if (f.s0 === 0) { f.s0 = 1; foeSound(f, 'w03.lid'); if (f.num.again) fxCloud(f.x + f.w * 0.5, f.y + f.h * 0.4, w03Dx(f) > 0 ? 1 : -1, 4); } }
function suitAhead(f, dir) {
  for (var i = 0; i < Foes.n; i++) {
    var g = Foes.a[i];
    if (g === f || g.kind !== FOE_SUITCASE || !g.alive || Math.abs(g.y - f.y) > 12) continue;
    var gap = dir > 0 ? g.x - f.x - f.w : f.x - g.x - g.w;
    if (gap > -20 && gap < 30) return true;
  }
  return false;
}
// One lands on another and stays there: three of them are a wall, taller than one jump.
function suitStack(f) {
  f.s1 = 0;
  if (f.vy < 0 || f.s0 === 0) return;
  for (var i = 0; i < Foes.n; i++) {
    var g = Foes.a[i];
    if (g === f || g.kind !== FOE_SUITCASE || !g.alive) continue;
    if (Math.min(f.x + f.w, g.x + g.w) - Math.max(f.x, g.x) < 12) continue;
    if (f.y + f.h < g.y - 1 || f.py + f.h > g.py + 12 || f.y > g.y) continue;
    f.y = g.y - f.h; f.vy = 0; f.grounded = true; f.s1 = 1; g.n0 = g.age;
    if (g.x !== g.px && Math.abs(g.x - g.px) < 14) f.x += g.x - g.px;
    return;
  }
}

// --- The Signal Arm ---------------------------------------------------------------------
// s0  0 the lamp has changed and the arms are drawn in: both ways are open, 1 the arms are out
// s1  0 red: they shut the LOW way (jump over), 1 green: they shut the HIGH way (run under)
// n0  how far the arms are out, n1 where they point: 1 down to the floor, -1 up
var SIG_ARM = 56, SIG_PIVOT = 78;
var FOE_SIGNAL = foeKind({
  id: 'signal', name: 'SIGNAL ARM', w: 0.8, h: 3.5, hp: 4, touch: 0, score: 200, col: '#c8402f', heavy: true, stun: 1.6, ducks: true,
  num: { tell: 0.9, hold: 1.5, hurt: 15 },
  revive: function (f) { f.n1 = -0.4; },
  step: function (f, dt) {
    f.vx = 0;
    if (f.s0 === 0) {
      if (!foeTell(f, f.num.tell)) { f.s0 = 1; f.t0 = f.num.hold; foeSound(f, 'w03.arm'); feelHit(0.12, f.x + f.w * 0.5, f.y + f.h); if (!f.s1) for (var k = -1; k < 2; k += 2) fxDust(f.x + f.w * 0.5 + k * 54, f.y + f.h, k, 3); }
    } else {
      f.t0 -= dt;
      if (f.t0 < f.num.hold - 0.06) w03Each(sigTouch, f);
      if (f.t0 <= 0) { f.s0 = 0; f.s1 ^= 1; foeSound(f, 'w03.lamp'); }
    }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how) {
    if (how === 'stomp') { f.s0 = 0; f.tellT = 0; return; }
    if (how === 'mail') { f.s0 = 0; f.s1 ^= 1; f.tellT = 0; foeSound(f, 'w03.lamp'); }      // the lamp changes its mind
  },
  anim: function (f) { return foeOuch(f) && f.stunT > 0 ? 'signal.hurt' : f.s1 ? 'signal.move' : 'signal.drop'; },
  paint: function (f, cx, cy) {
    if (!f.alive || f.stunT > 0) return false;
    var c = SPR.clips['signal.drop'], x = Math.round(f.x - cx + f.w * 0.5), y = Math.round(f.y - cy + f.h);
    // the bare post: the second frame of the painted drop, green when the lamp is
    if (!c || !sprDraw(bx, 'signal.drop', Math.round((c.frames - 1) * 0.2), x, y, false, f.s1 ? SIG_GREEN : null)) return false;
    var wantOut = f.s0 ? 1 : 0.42, wantTo = f.s0 ? (f.s1 ? -1 : 1) : (f.s1 ? 1.15 : -1.3), go = f.s0 ? 0.5 : 0.12;
    f.n0 += (wantOut - f.n0) * go; f.n1 += (wantTo - f.n1) * go;
    var shake = f.s0 === 0 && foeTelling(f) > 0.4 ? (f.age & 2) - 1 : 0;
    sigArm(x - 12, y - SIG_PIVOT, -1, f.n0, f.n1, shake); sigArm(x + 12, y - SIG_PIVOT, 1, f.n0, f.n1, shake);
    return true;
  }
});
var SIG_GREEN = { '#c8402f': '#4ec575' };
// From the lamp out to its tip: SIG_ARM px across, and as far down as the floor or as far up.
function sigArm(x, y, side, out, to, shake) {
  var n = 13, i, px, py;
  for (var pass = 0; pass < 2; pass++) for (i = 0; i <= n; i++) {
    px = Math.round(x + side * SIG_ARM * out * i / n * (Math.abs(to) > 1 ? 0.55 : 1)); py = Math.round(y + to * 68 * out * i / n + (i > 3 ? shake : 0));
    if (!pass) thR(W3.ink, px - 5, py - 5, 10, 11);
    else { var red = (i >> 1) & 1; thR(litCol(red ? '#c8402f' : '#f3e3c3'), px - 3, py - 3, 6, 7); thR(litCol(red ? '#e8674a' : '#fff6dc'), px - 3, py - 3, 6, 2); thR(litCol(red ? '#8a2a28' : '#b09c90'), px - 3, py + 2, 6, 2); }      // lacquer, lit along the top, the tones of his sheet
  }
}
function sigTouch(f) {
  var x = f.x + f.w * 0.5, y = f.y + f.h - SIG_PIVOT, to = f.s1 ? -1 : 1, i, s, px, py;
  for (s = -1; s < 2; s += 2) for (i = 2; i <= 13; i++) {
    px = x + s * (12 + SIG_ARM * i / 13); py = y + to * 68 * i / 13;
    if (w03Hits(px - 3, py - 4, px + 3, py + 4)) { if (playerHurt(f.num.hurt, w03Dx(f) >= 0 ? 1 : -1)) foeSound(f, 'w03.arm'); return; }
  }
}

// --- The Track Cart -----------------------------------------------------------------------
// Two rats and a heap of coal. It waits out of sight until he is `trig` tiles past it, then it is behind him until something stops it.
// s0  0 waiting, 1 chasing, 2 pumping for a rush, 3 the rush, 4 out of puff, 5 turning round, 6 over the edge
// v0 its speed; t0 the state's clock; t1 to the next coal; t2 the throw's picture; s1 1 while winding up a coal
var FOE_HANDCAR = foeKind({
  id: 'handcar', name: 'TRACK CART', w: 2.6, h: 1.9, hp: 4, touch: 18, score: 300, col: '#5c3430', heavy: true, stun: 0.3, wake: 1400,
  num: { trig: 13, pace: 0.96, coal: 2.4, tell: 0.8, rush: 560, rest: 1.2, hurt: 12 },
  revive: function (f) { f.facing = 1; f.t1 = 1.2; },
  untouchable: function (f) { return f.s0 === 0; },
  step: function (f, dt) {
    var n = f.num, dx = w03Dx(f), ahead = dx * f.facing, gap = ahead - f.w * 0.5 - P.w * 0.5, want = 0, run = TUNE.maxRun, wasV = f.v0;
    w03Coals();
    if (f.t2 > 0) f.t2 -= dt;
    if (f.s0 === 0) { f.vx = 0; if (dx > n.trig * TS && dx < (n.trig + 12) * TS) { f.s0 = 1; f.v0 = run * 0.8; foeSound(f, 'w03.lamp'); } foeGravity(f, dt, TUNE.dogGravity); return; }
    if (Math.abs(dx) > TS * 30) { f.x = f.px = f.homeX; f.y = f.py = f.homeY; f.s0 = 0; f.s1 = 0; f.v0 = f.vx = f.vy = 0; f.facing = 1; f.tellT = 0; f.t1 = 1.2; return; }      // he started again somewhere else: so does it
    if (f.s0 === 6) { f.vx = f.facing * f.v0; foeGravity(f, dt, TUNE.dogGravity); f.t0 += dt; if (f.t0 > 0.32 || f.grounded) cartCrash(f); return; }
    if (f.s0 === 1) {
      want = gap > TS * 8 ? run * 1.6 : gap > TS * 5.4 ? run * 1.25 : gap > TS * 4.4 ? run * n.pace : Math.min(run * n.pace, Math.max(0, gap / TS * 90));
      if (f.s1) {                                                            // a lump of coal, without slowing down
        if (!foeTell(f, n.tell)) { f.s1 = 0; f.t1 = n.coal; f.t2 = 0.4; cartThrow(f); }
      } else if (gap < TS * 4 && gap > -f.w && f.grounded) { f.s0 = 2; foeSound(f, 'w03.pump'); }
      else { f.t1 -= dt; if (f.t1 <= 0 && gap > TS * 4 && gap < TS * 15) f.s1 = 1; }
      if (ahead < -TS * 3.5 && f.grounded) { f.s0 = 5; f.t0 = 0.6; f.s1 = 0; }
    } else if (f.s0 === 2) {
      want = gap > TS * 3 ? Math.min(run * 0.8, Math.abs(P.vx)) : 0;
      if ((f.age & 7) === 0) fxSpark(f.x + (f.facing > 0 ? 10 : f.w - 10), f.y + f.h - 4, -f.facing, 2);
      if (!foeTell(f, n.tell)) { f.s0 = 3; f.t0 = 0.55; f.v0 = n.rush; foeSound(f, 'w03.pump'); fxDust(f.x + f.w * 0.5, f.y + f.h, -f.facing, 6); }
    } else if (f.s0 === 3) { want = n.rush; f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 4; f.t0 = n.rest; } }
    else if (f.s0 === 4) { f.t0 -= dt; want = 0; if (f.t0 <= 0) { f.s0 = ahead < 0 ? 5 : 1; f.t0 = 0.6; f.t1 = Math.max(f.t1, 1); } }
    else { f.t0 -= dt; if (f.t0 <= 0) { f.facing = -f.facing; f.s0 = 1; } }
    if (f.s0 !== 3) f.v0 = approach(f.v0, want, (want > f.v0 ? 620 : 760) * dt);
    f.vx = f.facing * f.v0;
    if (f.v0 > 120 && f.age % Math.max(9, Math.round(4200 / f.v0)) === 0) foeSound(f, 'w03.pump');

    // The end of the line. A small gap it hops; a big one it does not see.
    if (f.grounded && f.v0 > 60) {
      var nose = f.x + f.w * 0.5 + f.facing * (f.w * 0.5 - 10), feet = f.y + f.h, k;
      if (!w03Foot(nose, feet)) {
        for (k = 1; k <= 7; k++) if (w03Foot(nose + f.facing * k * TS * 0.5, feet)) break;
        if (k <= 7 && f.v0 > 200) { f.vy = -400; f.grounded = false; f.ride = null; }
        else if (f.v0 > 200 || f.s0 === 3) { f.s0 = 6; f.t0 = 0; f.vy = -160; f.ride = null; f.grounded = false; foeSound(f, 'dogSnap'); }
        else { f.vx = 0; f.v0 = 0; }
      }
    }
    foeGravity(f, dt, TUNE.dogGravity);
    if (f.hitX === f.facing && wasV > 150) cartCrash(f);
  },
  hit: function (f, how) { if (how === 'mail') { f.v0 *= 0.62; if (f.s0 === 3) { f.s0 = 4; f.t0 = f.num.rest; } } else if (how === 'stomp') { f.v0 = 380; f.s1 = 0; f.s0 = 4; f.t0 = f.num.rest; }      // a boot on it: it shoots out from under him
  },
  dead: function (f) { fxChips(f.x + f.w * 0.5, f.y + f.h * 0.6, 10, W3.ink); },
  anim: function (f) {
    if (f.stunT > 0) return 'handcar.hurt';
    if (f.s1) { f.rate = w03Rate('handcar.throw', 0.4, f.num.tell); return 'handcar.throw'; }
    if (f.t2 > 0) return 'handcar.throw';
    if (f.hurtT > 0) return 'handcar.hurt';
    f.rate = f.s0 === 2 ? 2.2 : Math.min(2.2, f.v0 / 260);
    return 'handcar.move';
  },
  paint: function (f) { return f.s0 === 0 && f.alive; }                        // nobody has seen it yet
});
function cartCrash(f) {
  foeSound(f, 'w03.crash'); feelShake(0.5); fxBlast(f.x + f.w * 0.5, f.y + f.h * 0.6, 46);
  foeHurt(f, 99, f.facing, 'crash');
}
function cartThrow(f) {
  var x = f.x + f.w * 0.5, y = f.y - 12, to = P.x + P.w * 0.5 + Math.max(-420, Math.min(420, P.vx));
  foeSound(f, 'droneDive');
  w03Coal(x, y, to, P.y + P.h, 1.15, f.num.hurt, 3);
}

// --- Coal, for the cart and for the boss ---------------------------------------------------
// It flies in an arc that comes down where its mark is, in `secs`. A letter sends it home.
function w03CoalLand(s) { fxChips(s.x, s.y, 6, W3.ink); fxSpark(s.x, s.y, 0, 4); fxDust(s.x, s.y, 1, 2); fxDust(s.x, s.y, -1, 2); sfx('w03.coal', s.x, s.y); }
function w03CoalDraw(s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), q = Math.floor(s.age * 14) & 3;
  if (!s.sent && s.toY && s.y < s.toY - 20) {                                  // where it will come down: a mark that closes in
    var mx = Math.round(s.toX - cx), my = Math.round(s.toY - cy), k = Math.max(0, Math.min(1, 1 - s.age / s.secs)), r = Math.round(10 + 18 * k);
    thR(W3.ink, mx - r - 4, my - 14, 16, 14); thR(W3.ink, mx + r - 12, my - 14, 16, 14);
    thR('#ffcf3f', mx - r - 2, my - 12, 4, 10); thR('#ffcf3f', mx - r - 2, my - 5, 12, 3); thR('#ffcf3f', mx + r - 2, my - 12, 4, 10); thR('#ffcf3f', mx + r - 10, my - 5, 12, 3); thR('#ff7a3a', mx - 4, my - 4, 8, 3);
  }
  for (var i = 3; i > 0; i--) { bx.globalAlpha = 0.5 - i * 0.12; w03Puff(x - s.vx * 0.016 * i, y - s.vy * 0.016 * i, s.r * (1 - i * 0.2), s.sent ? '#ffd97a' : '#e0502c'); }
  bx.globalAlpha = 1;
  if (!s.sent && s.o.back) { bx.strokeStyle = '#ffd24a'; bx.lineWidth = 2; bx.beginPath(); bx.arc(x, y, Math.round(s.r + 6 + 2 * Math.sin(s.age * 14)), 0, Math.PI * 2); bx.stroke(); }   // the ring says: send it back
  w03Puff(x, y, s.r + 3, s.sent ? '#ffd97a' : '#f0a840'); w03Puff(x, y, s.r + 1, W3.ink); w03Puff(x, y, s.r - 2, '#444458', '#6c7488');
  thR('#ff7a3a', x - 5 + q * 2, y - 2, 4, 3); thR('#ffd97a', x + 1 - q, y + 3 - q, 3, 3);
}
var W3_COAL = {};
function w03Coal(x, y, toX, toY, secs, dmg, back) {
  var key = dmg + '/' + back, o = W3_COAL[key] || (W3_COAL[key] = { dmg: dmg, r: 11, g: 1050, life: 6, back: back > 0, backDmg: back, coal: true, draw: w03CoalDraw, land: w03CoalLand });
  var s = shotFire(x, y, (toX - x) / secs, (toY - 11 - y) / secs - 0.5 * o.g * secs, 0, o);
  if (s) { s.toX = toX; s.toY = toY; s.secs = secs; }
  return s;
}
// Carriages have no tiles, so a shot does not know it has hit one.
function w03Coals() {
  for (var i = 0; i < Shots.n; i++) {
    var s = Shots.a[i];
    if (!s.o.coal || s.sent || s.vy <= 0 || s.life <= 0) continue;
    var y = surfaceBelow(s.x, s.y - 14, 14 + s.r);
    if (y >= 0 && s.y + s.r >= y) { w03CoalLand(s); s.life = 0; }
  }
}
