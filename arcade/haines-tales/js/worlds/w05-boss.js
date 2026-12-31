'use strict';
// ---------------------------------------------------------------------------
// World 5, Harbour. THE HARBOUR MASTER: an octopus who owns the tide.
//
// He is hard all over except the head, and the head only while he looks
// through his telescope (HM_OPEN): he flushes, the lens flashes, it sings.
// Stranded on a dry pier (HM_DRY) he is soft from cap to boots.
// One arena, three heights of the sea, and each height is another question:
//
//   LOW     arms come down on the pier where he stands.        Get out from under, run up the arm, throw.
//   MIDDLE  he blows ink bubbles, and the arms slap the water. Send a bubble back and he cannot see.
//   HIGH    he swims, high or low, straight across.            Be where he is not; the valve pulls the plug on him.
//
// At high water one of his arms is wound round the wheel, and mail rings off it. He only lets go of it when he has come
// across and caught nobody and runs his head against the wall. So the plug is for those who got out of his way: whoever stays
// where he is and throws never has it.
//
// The arena is his: a `water` for the whole room (its box is the room), a
// `valve` with the water's link number in the middle, two crates and a bell
// buoy. design/worlds/w05.md has it as rows of tiles.
//
// TWO CARRIERS: an arm and a charge are each for one of them (HM.prey, whoever was nearer as it began) and stay his; they hurt
// whoever is under them. The wheel comes free when the one he charged at has got out of the way, whatever became of the other.
//
// He is drawn from HM.fy, where his feet are, not from his box: swimming, the
// box is only head and belly, so that there is a way over him and a way under.
// ---------------------------------------------------------------------------

var HM_THINK = 0, HM_SLAM = 1, HM_INK = 2, HM_AIM = 3, HM_DASH = 4, HM_OPEN = 5, HM_WHEEL = 6, HM_DRY = 7;
var HM = { hello: 0, boss: null, water: null, valve: null, arm: [null, null], fy: 0, floor: 0, turn: 0, left: 0, lane: 0, dashes: 0, wasOn: false, caught: 0, missed: false, hold: 0, inked: false, prey: 0, safe: 0 };
var HM_MID = 0.42, HM_TALL = 247, HM_HEAD = 138;          // the share of high water that is "middle"; his height; how much of it, from the top, is head
var HM_FLUSH = { '#b5532f': '#f0a050' };

// --- his arms: things, because he can run up them -------------------------------------
// s0: 0 away, 1 up over the target, 2 down, 3 going back. t0 how long. n0 the
// target, n1 the height it lies at. v0, v1 where it grows out of him.

var TH_HMARM = thingKind({
  id: 'hmarm', name: "The Harbour Master's arm", w: 1, h: 1, own: true,
  step: function (t, dt) {
    if (t === HM.arm[0] && HM.hello > 0 && HM.boss) hmHello(HM.boss, dt);          // here: he himself stands still until his bar is full
    if (t === HM.arm[0]) hmHoldStep(dt);
    if (t === HM.arm[0] && Duo.on) hmParcel();
    t.t0 += dt; t.t2 += dt; if (t.s0 === 3 && t.t0 > 0.3) t.s0 = 0;
  },
  surface: function (t, s) {
    if (t.s0 !== 2 || t.t0 < 0.1) return false;
    var d = t.n0 < t.v0 ? -1 : 1, tip = t.n0 + d * 52, root = t.v0 + d * 46;
    s.x0 = Math.min(tip, root); s.x1 = Math.max(tip, root);
    s.y0 = d < 0 ? t.n1 - 26 : t.v1 - 16; s.y1 = d < 0 ? t.v1 - 16 : t.n1 - 26;
    s.vx = s.vy = 0;
    return true;
  },
  draw: function (t, cx, cy) {
    var f = HM.boss;
    if (t === HM.arm[0] && f && HM.hold > 0) hmHoldDraw(f, cx, cy);
    if (t.s0) hmArmDraw(t, cx, cy);
    if (t === HM.arm[0] && f && f.alive && f.s0 === HM_AIM) hmLane(f, cx, cy);      // here, because a foe winding up is drawn in a small frame of its own
  }
});

// The one an arm or a charge is meant for has the turn. Gone before it came: then it is for the other one.
function hmPrey(f) {
  if (!Duo.on) return;
  if (duoIn(HM.prey)) duoUse(HM.prey); else if (f.s0 !== HM_DASH) HM.prey = Duo.cur;
}
// While he stands with his back to the wall, the big parcel comes down in front of him and not behind him.
function hmParcel() {
  var f = HM.boss, b = Duo.box;
  if (f && f.alive && f.s1 && f.phase < 2 && b.on && b.st === BOX_FALL && b.x + b.w > f.x - TS) b.x = f.x - TS * 2 - b.w;
}

function hmArm(f, i) {
  var a = HM.arm[i], k;
  if (!a || a.kind !== TH_HMARM || a.i >= Things.n || Things.a[a.i] !== a) {
    a = null;
    for (k = 0; k < Things.n; k++) if (Things.a[k].kind === TH_HMARM && Things.a[k] !== HM.arm[1 - i]) { a = Things.a[k]; break; }
    a = a || thingSpawn(TH_HMARM, f.x, f.y, TS, null);
    if (!a) return null;
    HM.arm[i] = a;
    // Its box is the whole room and never moves: that is only for finding out whether it is on screen.
    if (HM.water) { a.x = a.px = HM.water.x; a.w = HM.water.w; a.y = a.py = HM.water.y; a.h = HM.water.h; }
  }
  a.v0 = f.x + f.w * 0.5; a.v1 = HM.fy - 112;
  return a;
}
function hmArmsAway() { for (var i = 0; i < 2; i++) { var a = HM.arm[i]; if (a && a.kind === TH_HMARM && a.s0 && a.s0 !== 3) { a.s0 = 3; a.t0 = 0; } } }

// What a slap from above would land on at x, looking down from `y`.
function hmFoot(x, y) {
  var ty = Math.max(0, Math.floor(y / TS)), tx = Math.floor(x / TS), v, best = HM.floor, s = surfaceBelow(x, y, TS * 20);
  for (; ty < World.h; ty++) { v = tileAt(tx, ty); if (isBlocking(v) || v === ONEWAY) { best = Math.min(best, ty * TS); break; } }
  if (s > 0) best = Math.min(best, s);
  return Math.min(best, waterTop(x));
}

// --- the fight ---------------------------------------------------------------------------

function hmState(f, s, t) { f.s0 = s; f.t0 = t || 0; f.n0 = 0; }
function hmClean() { HM.turn = HM.left = HM.lane = HM.dashes = HM.caught = HM.hold = HM.hello = 0; HM.inked = HM.missed = false; }      // nothing of the last fight in this one
function hmFind(f) {
  var w = waterAt(f.homeX + f.w * 0.5), i, t;
  HM.boss = f; HM.water = w; HM.valve = null; HM.floor = f.homeY + f.def.h * TS;
  for (i = 0; i < Things.n; i++) { t = Things.a[i]; if (t.kind === TH_VALVE && w && t.x > w.x && t.x < w.x + w.w) HM.valve = t; }
  if (w) w.s2 = 1;                                          // his hand is on it
  hmLock(true);
}
function hmLock(on) { var v = HM.valve; if (v) { v.s2 = on ? 1 : 0; v.s0 = on ? 0 : 1; HM.wasOn = v.on; } }
// The arm on the wheel at high water. HM.hold: 0 at his side, 1 wound round it. It goes out slowly and comes off at once.
function hmHoldStep(dt) {
  var f = HM.boss, on = f && f.alive && f.phase === 2 && f.s0 !== HM_DRY && HM.valve && HM.valve.s2;
  HM.hold = approach(HM.hold, on ? 1 : 0, dt / (on ? 0.9 : 0.35));
}
function hmTide(k, warn, secs) { if (HM.water) { HM.water.pace = secs; tideTo(HM.water, k, warn); } }      // `num` is the level's and stays as it is
function hmTideOf(phase) { return phase === 0 ? 0 : phase === 1 ? HM_MID : 1; }
function hmStand(f) { f.h = f.def.h * TS; f.y = HM.fy - f.h; }
function hmOpen(f, secs) { hmState(f, HM_OPEN, secs); foeSound(f, 'w05.scope'); }

// HOW HE SAYS GOOD EVENING, once: as the gate falls both arms go up and come down on the deck in front of whoever runs in.
// They hurt nobody (t.s1 says so, and there is no shadow and no coloured edge, which are for the real ones).
function hmHello(f, dt) {
  var was = HM.hello, c = f.x + f.w * 0.5, i, a, x;
  HM.hello -= dt;
  for (i = 0; i < 2; i++) {
    a = hmArm(f, i); if (!a) continue;
    x = i ? c - TS * 5 : Math.min(c - TS * 8, P.x + TS * 5);
    if (was > 1.39) { a.s0 = 1; a.s1 = 1; a.t0 = 0; }
    if (a.s0 === 1) { a.n0 = x; a.n1 = HM.floor; }
    if (HM.hello <= 0.8 && was > 0.8) {
      a.s0 = 2; a.t0 = 0;
      fxCloud(a.n0, a.n1, 1, 5); fxCloud(a.n0, a.n1, -1, 5); waterSplash(a.n0, a.n1, 1);
      if (!i) { foeSound(f, 'w05.slam'); feelHit(0.4, a.n0, a.n1); feelShake(0.8); }
    }
    if (HM.hello <= 0) { a.s0 = 3; a.t0 = 0; }
  }
}

function hmSlapped(a, n) {
  if (P.x + P.w > a.n0 - 58 && P.x < a.n0 + 58 && P.y + P.h > a.n1 - 60 && P.y < a.n1 + 46) playerHurt(n.slam, P.x + P.w * 0.5 < a.n0 ? -1 : 1);
}
// An arm hangs over him, then falls. n0: 0 starting, 1 up, 2 falling, 3 landed.
function hmSlam(f, dt) {
  if (f.n0 === 0) HM.prey = Duo.cur; else hmPrey(f);
  var n = f.num, a = hmArm(f, HM.turn & 1), px = P.x + P.w * 0.5, i, t;
  if (!a) { hmOpen(f, 1.5); return; }
  if (f.n0 === 0) { f.n0 = 1; a.s0 = 1; a.s1 = 0; a.t0 = 0; a.n0 = Math.min(f.x + f.w * 0.5 - TS * 5, px); a.n1 = hmFoot(a.n0, P.y + P.h - 6); animPlay(f.anim, 'harbourmaster.slam', true); }
  if (f.n0 === 1) {
    if (f.tellT > n.lock || !f.tellT) {                     // it follows him, and a third of a second before the end it has decided
      px = Math.max(HM.water ? HM.water.x + 40 : 0, Math.min(f.x + f.w * 0.5 - TS * 5, px));
      a.n0 += (px - a.n0) * Math.min(1, 9 * dt); a.n1 = hmFoot(a.n0, Math.min(P.y + P.h - 6, HM.floor - 8));
    }
    if (foeTell(f, n.tell)) return;
    a.s0 = 2; a.t0 = 0; f.n0 = 2; f.t0 = 0.12;
    return;
  }
  f.t0 -= dt;
  if (f.n0 === 2 && f.t0 <= 0) {
    f.n0 = 3; f.t0 = 0.4; HM.left--;
    foeSound(f, 'w05.slam'); feelHit(0.6, a.n0, a.n1); feelShake(0.7);
    fxCloud(a.n0, a.n1, 1, 5); fxCloud(a.n0, a.n1, -1, 5);
    if (waterTop(a.n0) < HM.floor - 8) { waterSplash(a.n0 - 30, a.n1, 1); waterSplash(a.n0 + 30, a.n1, 1); }
    for (i = 0; i < Things.n; i++) { t = Things.a[i]; if (t.kind === TH_FLOATER && t.x < a.n0 + 60 && t.x + t.w > a.n0 - 60) t.v1 += 210; }
    w5Both(hmSlapped, a, n);
  }
  if (f.n0 === 3 && f.t0 <= 0) {
    if (HM.left > 0) { a.s0 = 3; a.t0 = 0; HM.turn ^= 1; f.n0 = 0; } else hmOpen(f, f.phase === 0 ? n.open : n.open1);
  }
}

// Ink: three bubbles, one after another. They drift at him, and any letter sends one home.
var HM_INKSHOT = { dmg: 16, r: 15, life: 7, g: 0, back: true, backDmg: 2, wet: true, draw: function (s, cx, cy) { hmInkDraw(s, cx, cy); } };
function hmInk(f, dt) {
  if (f.n0 === 0) { if (foeTell(f, f.num.tell)) return; f.n0 = 1; f.t0 = 0; }
  f.t0 -= dt;
  if (f.n0 <= 3 && f.t0 <= 0) {
    var x = f.x + f.w * 0.5 + f.facing * 118, y = HM.fy - 158;
    shotFire(x, y, f.facing * (185 + f.n0 * 28), -90 + f.n0 * 60, 0, HM_INKSHOT);
    foeSound(f, 'w05.ink'); fxDust(x, y, f.facing, 4, '#343044');
    f.n0++; f.t0 = f.n0 > 3 ? 2.6 : 0.34;
  } else if (f.n0 > 3) {
    var up = 0; for (var i = 0; i < Shots.n; i++) if (Shots.a[i].o === HM_INKSHOT) up++;
    if (f.t0 <= 0 || !up) hmOpen(f, f.num.peek);
  }
}
function hmInkDrift(dt) {
  for (var i = 0; i < Shots.n; i++) {
    var s = Shots.a[i]; if (s.o !== HM_INKSHOT || s.sent) continue;
    var p = Duo.on ? Duo.a[duoNear(s.x, s.y)].P : P;       // each at whoever is nearer to it
    var want = Math.max(-75, Math.min(75, (p.y + p.h * 0.35 - s.y) * 1.1)) + Math.sin(s.age * 4 + i * 2) * 34;
    s.vy += (want - s.vy) * Math.min(1, 3 * dt);
  }
}

// --- high water: he swims ---

function hmWalls(f) { var w = HM.water; return { l: w ? w.x + 6 : f.homeX - TS * 18, r: (w ? w.x + w.w : f.homeX + f.w) - f.w - 6 }; }
function hmTop() { return HM.water ? waterY(HM.water) : HM.floor - TS * 10; }
// Head and belly only; his legs trail and just look dangerous. Low, there is a clear stretch over him at the surface.
function hmSwimBox(f) {
  var top = hmTop();
  f.y = HM.fy - HM_TALL + 26; f.h = 152;
  if (HM.lane && f.s0 !== HM_OPEN) { f.y = Math.max(f.y, Math.min(HM.floor - 100, top + 78)); f.h = Math.max(60, HM.fy - f.y); }
}

// Caught: hurt since he started, or he was still blinking from the last time and stayed in the way.
function hmInWay(f) { return P.invulnT > 0 && P.x < f.x + f.w && P.x + P.w > f.x && P.y < f.y + f.h && P.y + P.h > f.y; }
function hmCaught(f) {
  if (!Duo.on) return P.hits > -HM.caught - 1 || hmInWay(f);
  if (!duoIn(HM.prey)) return true;                         // their hits are counted together, so with two it is his blinking that began anew
  var hurt = P.invulnT > HM.safe; HM.safe = P.invulnT;
  return hurt || hmInWay(f);
}
function hmSwim(f, dt) {
  if (f.s0 !== HM_THINK) hmPrey(f);
  var n = f.num, wall = hmWalls(f), top = hmTop();
  // The plug has been pulled: down he comes with it.
  if (HM.valve && !HM.valve.s2 && HM.valve.on !== HM.wasOn) {
    hmLock(true); hmTide(0, 0, 1.5); hmState(f, HM_DRY, n.dry); f.vx = f.vy = 0; foeSound(f, 'w05.gulp'); Shots.n = 0;
    return;
  }
  if (f.s0 === HM_THINK) {
    f.vx = 0; f.t0 -= dt; f.facing = f.x > (wall.l + wall.r) * 0.5 ? -1 : 1;
    HM.lane = P.y + P.h * 0.5 > top + 96 ? 1 : 0;           // he goes for where he is
    HM.prey = Duo.cur;
    if (f.t0 <= 0 && (!HM.water || HM.water.s0 === 0 || HM.water.v0 > 0.8)) hmState(f, HM_AIM);      // the last of the sea comes in while he aims
  } else if (f.s0 === HM_AIM) {
    hmArm(f, 0);
    f.vx = -f.facing * 26;                                  // backing off, at the height he will come at
    if (!foeTell(f, n.aim)) { hmState(f, HM_DASH); f.v0 = 0; HM.caught = -P.hits - 1; HM.safe = P.invulnT; foeSound(f, 'w05.dash'); feelShake(0.3); }
  } else if (f.s0 === HM_DASH) {
    f.v0 = approach(f.v0, n.dash, 1700 * dt); f.vx = f.facing * f.v0;
    if (HM.caught < 0 && hmCaught(f)) HM.caught = 1;
    if ((f.age % 3) === 0) puff(f.x + f.w * (f.facing > 0 ? 0.1 : 0.9), f.y + 20 + (f.age * 31 % 110), -f.facing * 60, -30, 2, '#d8f4ee');
    if (f.facing > 0 ? f.x >= wall.r - 1 : f.x <= wall.l + 1) {
      f.vx = 0; feelShake(0.5); foeSound(f, 'w05.slam'); HM.dashes++;
      if (HM.caught < 0) HM.missed = true;
      if (HM.caught < 0 && HM.valve && HM.valve.s2) { hmLock(false); foeSound(f, 'w05.valve'); feelShake(0.8); }       // nobody there, and the wall was: he lets go of the wheel
      // Twice across, then he looks where that boy has got to. If he had him both times he knows, and comes again.
      if (HM.dashes >= 2) { HM.dashes = 0; f.facing = -f.facing; HM.lane = 0; if (HM.missed) hmOpen(f, n.open2); else hmState(f, HM_THINK, 0.55); HM.missed = false; }
      else hmState(f, HM_THINK, 0.55);
    }
  } else if (f.s0 === HM_OPEN) { f.vx = 0; HM.lane = 0; f.t0 -= dt; if (f.t0 <= 0) hmState(f, HM_THINK, 0.5); }
  f.x = Math.max(wall.l, Math.min(wall.r, f.x + f.vx * dt));
  var want = HM.lane ? HM.floor : Math.min(HM.floor, top + 178);
  HM.fy = Math.min(HM.floor, HM.fy + Math.max(-300, Math.min(300, (want + Math.sin(f.age * 0.05) * 4 - HM.fy) * 6)) * dt);
  hmSwimBox(f); f.grounded = false; f.vy = 0;
}

// Stranded: flat on the pier, and he cannot believe it.
function hmDry(f, dt) {
  f.vx = 0; f.vy += 1500 * dt; HM.fy = Math.min(HM.floor, HM.fy + f.vy * dt);
  if (HM.fy >= HM.floor) {
    if (f.vy > 250) { feelShake(0.8); foeSound(f, 'w05.slam'); fxCloud(f.x, HM.floor, -1, 5); fxCloud(f.x + f.w, HM.floor, 1, 5); }
    f.vy = 0;
  }
  hmStand(f); f.t0 -= dt;
  if (f.t0 <= 0) hmState(f, HM_WHEEL);
}

function hmOut(f) { if (P.knockT > 0 && P.vx > 0 && P.x + P.w > f.x + f.w * 0.5) P.vx = -P.vx; }
function hmStep(f, dt) {
  var n = f.num;
  hmInkDrift(dt);
  if (f.s0 === HM_DRY) { hmDry(f, dt); return; }
  if (f.s0 === HM_WHEEL) {
    hmStand(f); f.vx = f.vy = 0;
    if (!foeTell(f, n.tell)) { hmTide(1, 0.6, 2); hmState(f, HM_THINK, 1); }
    return;
  }
  if (f.phase === 2) { hmSwim(f, dt); return; }
  f.vx = f.vy = 0; f.facing = -1; HM.fy = HM.floor; hmStand(f);
  // His back is to the wall. Whoever is hurt behind his middle is thrown out in front of him, not deeper in, where there is no way out.
  w5Both(hmOut, f);
  if (f.s0 === HM_THINK) {
    f.t0 -= dt; if (f.t0 > 0) return;
    // Low: one arm the first time, two from then on. Middle: ink, arms, ink, arms.
    if (f.phase === 1 && !(HM.turn & 2)) { HM.turn |= 2; hmState(f, HM_INK); }
    else { HM.left = f.phase === 0 && !(HM.turn & 4) ? 1 : 2; HM.turn = (HM.turn & 1) | 4; hmState(f, HM_SLAM); }
  } else if (f.s0 === HM_SLAM) hmSlam(f, dt);
  else if (f.s0 === HM_INK) hmInk(f, dt);
  else if (f.s0 === HM_OPEN) { f.t0 -= dt; if (f.t0 <= 0) { hmArmsAway(); HM.inked = false; HM.turn ^= 1; hmState(f, HM_THINK, n.think); } }
}

var FOE_HARBOURMASTER = foeKind({
  id: 'harbourmaster', name: 'THE HARBOUR MASTER', w: 5, h: 7, boss: true, phases: 3, col: '#b5532f', score: 5000,
  hp: function (f) { return [16, 16, 23][f.phase] || 16; },
  // Nobody is hurt for standing next to him when he comes to his senses: only while he is up to something.
  touch: function (f) { return f.s0 === HM_DASH ? 26 : f.phase < 2 && (f.s0 === HM_SLAM || f.s0 === HM_INK) ? 18 : 0; },
  num: { tell: 1.02, lock: 0.3, slam: 25, open: 2.7, open1: 2.2, peek: 1.1, inked: 2.8, aim: 1.02, dash: 780, open2: 2.1, dry: 4.2, think: 0.4 },
  phaseGap: 1.6,
  // He goes back to his mark keeping his wounds, and the sea goes out behind him.
  revive: function (f) {
    HM.floor = f.homeY + f.def.h * TS; HM.fy = HM.floor;
    hmClean(); hmArmsAway(); hmFind(f); hmTide(0, 0, 2);
  },
  enter: function (f) { hmClean(); hmFind(f); HM.arm[0] = HM.arm[1] = null; HM.hello = !hmArm(f, 0) || f.phase ? 0 : 1.4; hmState(f, HM_THINK, f.num.think); hmTide(hmTideOf(f.phase), 0.6, 2.2); },
  phaseUp: function (f) {
    hmArmsAway(); hmState(f, HM_THINK, f.num.think); HM.turn = HM.dashes = 0; HM.inked = HM.missed = false;
    hmTide(hmTideOf(f.phase), 1.2, 2.4);
  },
  dead: function (f) { hmArmsAway(); hmTide(0, 0.3, 3); HM.lane = 0; if (HM.valve) { HM.valve.s2 = 1; HM.valve.s0 = 0; } hmStand(f); },
  step: function (f, dt) { hmStep(f, dt); },
  // The head, and only while he looks. Everywhere else he has a waistcoat and a teacup for you.
  hit: function (f, how) {
    var open = f.s0 === HM_OPEN || f.s0 === HM_DRY;
    // His cap is no place to live: it throws him off, forwards, and out of the way of a charge.
    if (how === 'stomp') { P.vx = (f.s0 === HM_DASH ? -f.facing : f.facing) * 560; P.knockT = 0.3; return true; }
    if (how === 'back') {                                   // his own ink, all over the glass
      if (!HM.inked) { HM.inked = true; hmArmsAway(); f.tellT = 0; hmOpen(f, f.num.inked); }
      fxDust(f.x + f.w * 0.5, HM.fy - 160, 1, 10, '#343044'); fxDust(f.x + f.w * 0.5, HM.fy - 160, -1, 10, '#343044');
      return;
    }
    if (!open || (how === 'mail' && f.s0 !== HM_DRY && FoeAt.y > HM.fy - HM_TALL + HM_HEAD)) return 'block';
  },
  anim: function (f) {
    var A = 'harbourmaster.';
    if (!f.s1) return A + 'idle';
    if (f.gapT > 0) { if (!f.phase) return A + 'idle'; f.rate = w5Rate(A + 'valve', 5, 1.5); return A + 'valve'; }
    if (f.s0 === HM_SLAM) { f.rate = f.n0 < 2 ? w5Rate(A + 'slam', 2, f.num.tell) : 1.4; return A + 'slam'; }
    if (f.s0 === HM_INK) { f.rate = f.n0 === 0 ? w5Rate(A + 'spray', 2, f.num.tell) : f.n0 <= 3 ? 0.4 : 1; return A + 'spray'; }
    if (f.s0 === HM_WHEEL) { f.rate = w5Rate(A + 'valve', 5, f.num.tell); return A + 'valve'; }
    if (f.phase === 2 && f.s0 !== HM_DRY && f.s0 !== HM_OPEN && hmTop() < HM.floor - TS * 3) { f.rate = f.s0 === HM_DASH ? 2 : 1; return A + 'swim'; }
    return A + 'idle';
  },
  paint: function (f, cx, cy) { return hmPaint(f, cx, cy); },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx), y = Math.round(HM.fy - cy) - 224;
    thBox(x + 10, y + 30, 140, 110, foeCol(f, '#b5532f'), '#e09058', '#843c20'); thBox(x + 30, y + 130, 100, 60, '#1f5058', '#2c6e6b', '#122434'); thBox(x + 20, y, 120, 36, '#1f3d4d', '#386478', '#122434');
    for (var i = 0; i < 4; i++) thBox(x + i * 40, y + 180, 36, 44, foeCol(f, '#b5532f'), '#e09058', '#843c20');
  }
});

// --- the pictures ----------------------------------------------------------------------------

function hmPaint(f, cx, cy) {
  // At a wall he is drawn a step into the room: his boots and his mug are wider than his box and would stand in the stones.
  var w = HM.water, mid = f.x + f.w * 0.5; if (w) mid = Math.max(w.x + 108, Math.min(w.x + w.w - 108, mid));
  var x = Math.round(mid - cx), y = Math.round(f.alive ? HM.fy - cy : f.y + f.h - cy), flip = f.facing < 0, i;
  if (!f.alive || !f.s1 || f.gapT > 0 || (f.s0 !== HM_OPEN && f.s0 !== HM_DRY)) {
    if (f.alive && f.s0 === HM_DASH) y += Math.round(Math.sin(f.age * 0.6) * 3);
    return sprDrawAnim(bx, f.anim, x, y, flip, f.def.pal);
  }
  // LOOKING: the telescope at his eye, his face flushed, a glint on the lens and a ring closing on the head.
  var beat = Math.sin(f.age * 0.42) > 0, c = SPR.clips['harbourmaster.spray'];
  if (!sprDraw(bx, 'harbourmaster.spray', c && ((f.age >> 4) & 1) ? c.frames - 1 : 0, x + (f.s0 === HM_DRY ? ((f.age >> 2) & 1) * 2 : 0), y, flip, beat ? HM_FLUSH : f.def.pal)) return false;
  var hx = x + f.facing * 6, hy = y - 172, r = 92 - (f.age * 1.6 % 26), lx = x + f.facing * 78, ly = y - 152, q = 6 + Math.round(5 * Math.abs(Math.sin(f.age * 0.12)));
  for (i = 0; i < 20; i++) { var a = i * Math.PI / 10 + f.age * 0.03; thBox(Math.round(hx + Math.cos(a) * r) - 4, Math.round(hy + Math.sin(a) * r * 0.8) - 4, 9, 9, i & 1 ? '#fff3c4' : '#ffcf3f', '#ffffff', '#2a1a14'); }
  thR('#fff3c4', lx - q, ly - 1, q * 2, 3); thR('#fff3c4', lx - 1, ly - q, 3, q * 2); thR('#ffffff', lx - 3, ly - 3, 7, 7);
  if (HM.inked) for (i = 0; i < 5; i++) thR('#1a1626', hx + f.facing * (16 + i * 11) - 6, hy - 10 + (i * 17 % 30), 9, 12 + (i * 7 % 14));
  return true;
}

// Where he will come through: the water runs ahead of him, as high and as low as he is going to be.
function hmLane(f, cx, cy) {
  var w = HM.water, k = foeTelling(f), i, j, x, y, d = f.facing, x0 = d > 0 ? f.x + f.w + 50 : f.x - 50, n = Math.ceil((w ? w.w : 800) / 88), beat = Math.sin(f.age * (0.25 + k * 0.5)) > -0.2;
  for (i = 0; i < n * (0.3 + k); i++) {
    x = x0 + d * (i * 88 + (f.age * 6) % 88);
    if (w && (x < w.x + 20 || x > w.x + w.w - 20)) continue;
    for (j = 0; j < 3; j++) {
      y = Math.round(f.y + 18 + j * (f.h - 36) / 2 - cy);
      bx.fillStyle = '#123040'; bx.fillRect(Math.round(x - cx) - 17, y - 3, 34, 8);
      bx.fillStyle = beat ? '#ffcf3f' : '#d9482f'; bx.fillRect(Math.round(x - cx) - 15, y - 1, 30, 4); bx.fillRect(Math.round(x - cx) + d * 9 - 3, y - 5, 6, 12);
    }
  }
}

function hmInkDraw(s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), r = 14 + Math.round(Math.sin(s.age * 9) * 1.5);
  bx.fillStyle = s.sent ? '#ffffff' : ((s.age * 6) & 1) ? '#ffd24a' : '#e2a33a'; hmDisc(x, y, r + 5);
  bx.fillStyle = '#0e0c18'; hmDisc(x, y, r + 2); bx.fillStyle = '#343044'; hmDisc(x, y, r); bx.fillStyle = '#5a5474'; hmDisc(x - 3, y - 3, r - 6);
  thR('#d8d0f0', x - 7, y - 8, 5, 5); thR('#ffffff', x - 7, y - 8, 3, 2);
}
// A disc in whole pixels.
function hmDisc(x, y, r) { bx.fillRect(x - r, y - Math.round(r * 0.4), r * 2, Math.round(r * 0.8)); bx.fillRect(x - Math.round(r * 0.75), y - Math.round(r * 0.7), Math.round(r * 1.5), Math.round(r * 1.4)); bx.fillRect(x - Math.round(r * 0.4), y - r, Math.round(r * 0.8), r * 2); }

function hmBall(col, x, y, r) { thStamp('hmball|' + col + r, x, y, r * 2 + 2, r * 2 + 2, r + 1, r + 1, function (sx, sy) { bx.fillStyle = col; hmDisc(sx, sy, r); }); }

// The arm at k (0 at him, 1 at the tip): up over the target, or lying on it, or on its way between the two.
var HmPt = { x: 0, y: 0 };
function hmArmAt(t, k, down) {
  var d = t.n0 < t.v0 ? -1 : 1, rx = t.v0 + d * 46, grow = t.s0 === 1 ? Math.min(1, t.t0 / 0.35) : 1, peak = Math.min(t.v1, t.n1) - 150;
  var lx = rx + (t.n0 + d * 44 - rx) * k, ly = t.v1 + (t.n1 - 12 - t.v1) * k;
  var ux = rx + (t.n0 - rx) * (k * k * (3 - 2 * k) * 0.94 + 0.06 * k) * grow + Math.sin(t.t2 * 5 + k * 3) * 9 * k;
  var uy = t.v1 + (peak - t.v1) * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.5) * grow + (k > 0.8 ? (k - 0.8) * 170 : 0);
  HmPt.x = ux + (lx - ux) * down; HmPt.y = uy + (ly - uy) * down;
  return HmPt;
}
function hmArmDraw(t, cx, cy) {
  var down = t.s0 === 2 ? Math.min(1, t.t0 / 0.1) : t.s0 === 3 ? Math.max(0, 1 - t.t0 / 0.12) : 0, back = t.s0 === 3 ? Math.max(0, 1 - t.t0 / 0.3) : 1;
  var n = Math.max(12, Math.min(110, Math.round((Math.abs(t.n0 - t.v0) + 160) / 7))), i, p, r, x, y, pass, beat = Math.sin(t.t0 * (10 + t.t0 * 14)) > -0.2;
  down *= down;
  if (t.s0 === 1 && !t.s1) {                                // its shadow says where: bigger and darker until it falls
    var g = Math.min(1, t.t0 / 0.9), w = Math.round(26 + g * 34), sx = Math.round(t.n0 - cx), sy = Math.round(t.n1 - cy);
    bx.globalAlpha = 0.25 + g * 0.4; bx.fillStyle = '#0a0c16'; bx.fillRect(sx - w, sy - 3, w * 2, 6); bx.fillRect(sx - w + 8, sy - 5, w * 2 - 16, 10); bx.globalAlpha = 1;
    bx.fillStyle = beat ? '#ffcf3f' : '#d9482f'; for (i = -1; i <= 1; i += 2) { bx.fillRect(sx + i * w - 2, sy - 12, 4, 12); bx.fillRect(sx + i * (w - 5) - 5, sy - 12, 10, 3); }
  }
  for (pass = t.s0 === 1 && !t.s1 ? 0 : 1; pass < 7; pass++) for (i = 0; i <= n * back; i++) {
    p = hmArmAt(t, i / n, down); x = Math.round(p.x - cx); y = Math.round(p.y - cy);
    r = Math.round(20 - 8 * i / n + (i > n - 4 ? 5 : 0));
    if (pass === 0) hmBall(beat ? '#ffcf3f' : '#d9482f', x, y, r + 4);
    else if (pass === 1) hmBall('#101012', x, y, r + 2);
    else if (pass === 2) hmBall(litCol('#803130'), x, y, r);
    else if (pass === 3) hmBall(litCol('#b5532f'), x, y - 3, r - 3);
    else if (pass === 4) { hmBall(litCol('#cf6a3a'), x - 1, y - Math.round(r * 0.5), Math.round(r * 0.36)); if (i % 7 === 3) thR(litCol('#9b402d'), x + (i % 2) * 5 - 5, y - 1 + (i % 3) * 3, 4, 3); }
    else if (pass === 5) { if (i % 9 < 6) thR(litCol('#ec9256'), x - 4, y - r + 4, 7, 3); if (i % 9 < 3) thR(litCol('#ffdcb0'), x - 3, y - r + 4, 6, 2); }
    else if (i % 5 === 2 && i > n * 0.25) { thR('#101012', x - 5, y + r - 9, 10, 8); thR(litCol('#2c6e6b'), x - 3, y + r - 8, 6, 5); thR(litCol('#f1eeda'), x - 3, y + r - 8, 5, 3); }
  }
}

// The arm that holds the wheel: slack through the water from under him, then twice round the rim. Thin, dark and with no coloured
// edge, so that nobody takes it for one that hurts.
function hmHoldAt(f, k) {
  var v = HM.valve, wx = v.x + 32, wy = v.y + 32, x0 = f.x + f.w * 0.5, y0 = HM.fy - 62, bx1 = wx, by1 = wy + 27, q, a, r;
  if (k > 0.7) { q = (k - 0.7) / 0.3; a = Math.PI * 0.5 + q * 10.5; r = 27 - q * 11; HmPt.x = wx + Math.cos(a) * r; HmPt.y = wy + Math.sin(a) * r; return HmPt; }
  q = k / 0.7;
  var mx = (x0 + bx1) * 0.5, my = Math.min(HM.floor - 8, Math.max(y0, by1) + 110), sway = Math.sin(HM.arm[0].t2 * 2.2 + q * 5) * 7 * Math.sin(q * Math.PI);
  HmPt.x = x0 * (1 - q) * (1 - q) + mx * 2 * q * (1 - q) + bx1 * q * q; HmPt.y = Math.min(HM.floor - 10, y0 * (1 - q) * (1 - q) + my * 2 * q * (1 - q) + by1 * q * q + sway);
  return HmPt;
}
function hmHoldDraw(f, cx, cy) {
  if (!HM.valve) return;
  var n = Math.max(30, Math.min(110, Math.round((Math.abs(f.x + f.w * 0.5 - HM.valve.x - 32) + 330) / 7))), shake = HM.valve.n1 > 0 ? ((HM.valve.t2 * 40) & 1) * 4 - 2 : 0, pass, i, p, x, y, r;
  for (pass = 0; pass < 4; pass++) for (i = 0; i <= n * HM.hold; i++) {
    p = hmHoldAt(f, i / n); x = Math.round(p.x - cx) + (i > n * 0.7 ? shake : 0); y = Math.round(p.y - cy); r = Math.round(12 - 6 * i / n);
    if (pass === 0) hmBall('#101012', x, y, r + 2);
    else if (pass === 1) hmBall(litCol('#803130'), x, y, r);
    else if (pass === 2) { hmBall(litCol('#b5532f'), x, y - 2, r - 2); if (i % 6 === 3) thR(litCol('#dac089'), x - 2, y + r - 5, 4, 3); }
    else if (i % 8 < 6) thR(litCol(i % 8 < 2 ? '#ec9256' : '#cf6a3a'), x - 2, y - r + 3, 4, 2);
  }
}

if (typeof sfxAdd === 'function') {
  sfxAdd('w05.slam', [0.12, 0.50, 0], function (t, B) { hiss('lowpass', 700, 120, 0.8, 0.42, 0.42, t, B); tone('sine', 110, 38, 0.38, 0.42, t, B); hiss('bandpass', 1800, 700, 1, 0.16, 0.14, t, B); });
  sfxAdd('w05.scope', [0.30, 0.62, 1], function (t, B) { tone('sine', 1046, 1046, 0.20, 0.13, t, B); tone('sine', 1318, 1318, 0.20, 0.13, t + 0.11, B); tone('sine', 1568, 1568, 0.36, 0.14, t + 0.22, B); });
  sfxAdd('w05.ink', [0.10, 0.24, 1], function (t, B) { tone('sine', 150, 420, 0.16, 0.24, t, B); hiss('lowpass', 500, 1400, 1.5, 0.12, 0.14, t + 0.05, B); });
  sfxAdd('w05.dash', [0.30, 0.70, 1], function (t, B) { hiss('lowpass', 220, 1500, 1, 0.62, 0.34, t, B); tone('sawtooth', 70, 150, 0.45, 0.10, t, B); });
  sfxAdd('w05.gulp', [0.50, 0.95, 0], function (t, B) { for (var i = 0; i < 6; i++) tone('sine', 520 - i * 62, 120, 0.11, 0.20, t + i * 0.12, B); hiss('lowpass', 1500, 200, 0.9, 0.85, 0.22, t, B); });
}
