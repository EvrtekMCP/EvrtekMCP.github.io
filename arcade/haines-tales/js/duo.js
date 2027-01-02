'use strict';
// ---------------------------------------------------------------------------
// TWO CARRIERS AT ONCE (Evrtek, 2026-12-31).
//
// The whole game was written about one man called P, with his Input and his Powers: fifty kinds of enemy, every machine and every
// boss ask where P is. So there are two of each in here, and P, Input, Powers and the rest are THE ONE WHOSE TURN IT IS:
//
//   duoUse(k)      from here on P is carrier k (0 or 1), with his buttons, his power-ups and his paper copy
//   duoRest()      and back to the one everybody means who does not ask (the menus, the iris)
//
// Who gets the turn:  each carrier for his own step; an enemy's step goes to the carrier nearer to it; a thing's to whoever rides
// it, else the nearer one. What touches somebody (a hit, an item, a flag, a zone) is asked for each of them.
//
// WITH Duo.on FALSE NOTHING IN HERE RUNS, and the game is the one it always was, step for step.
//
// The rules (design: projects/haines-tales-two-player.md at the home base):
//   - Both are always in the picture. It opens up to twice as wide and high; there its edge is a wall. Who falls out of it is down.
//   - Who is down comes back in a big parcel, dropped by parachute. The other one touches it, and he jumps out, without power-ups.
//   - Both down: both back at the last flag.
//   - They bump into each other, and from the other one's head a jump goes higher.
//   - A power-up is his who takes it. Score, flags and the map are shared.
// ---------------------------------------------------------------------------

var DUO_ZOOM = 0.5;            // the widest picture: twice as much each way
var DUO_HEAD = 1.32;           // a jump from the other one's head, against one from the ground
var DUO_TRAM = 0.15;           // seconds after landing on him in which that jump can still be pressed
var DUO_COL_RING = ['#ffb060', '#8cc8ff'];
// The second one's clothes: his greys and blacks in blue. Everything else stays.
var DUO_PAL = { '#353738': '#5f9fee', '#222021': '#2f6cc8', '#181312': '#1c4488' };
Object.defineProperty(DUO_PAL, 'exact', { value: true });
var DUO_SHARE = ['score', 'lives', 'hits', 'thrown', 'deaths', 'blasted', 'checkX', 'checkY', 'checkI'];
var STEP_DUO = 1 / 60;
var DUO_BOSS = 1.6;            // how much more a boss can take from two

var Duo = {
  on: false, cur: 0, rest: 0, each: false, nest: false,
  a: [],                       // the two of them
  tgt: [],                     // who each enemy is after, by its place in Foes
  box: { on: false, who: 1, st: 0, t: 0, x: 0, y: 0, w: 56, h: 86, floor: 0, far: 0, py: 0, deck: null, firm: false },
  out: 0, wait: 0, keys: -1, deaf: null      // whose the keyboard is, and where its buttons go when it is nobody's
};
var BOX_WAIT = 0, BOX_FALL = 1, BOX_LAND = 2, BOX_STAND = 3, BOX_OPEN = 4;

function duoCopy(o) {
  if (o === null || typeof o !== 'object' || (typeof HTMLElement !== 'undefined' && o instanceof HTMLElement)) return o;
  if (o instanceof Array) return o.map(duoCopy);
  var c = Object.create(Object.getPrototypeOf(o));
  for (var k in o) c[k] = duoCopy(o[k]);
  return c;
}
function duoSlot(k) {
  return { k: k, P: P, Input: Input, Powers: Powers, Decoy: Decoy, Trail: PowerTrail, Tick: PowTick, sq: 0, sqV: 0, dustX: 0,
           up: true, hid: false, fall: 0, packs: 0, gy: 0, mark: 0, bump: 0, dev: null, Pad: null };
}
// Two of them from now on. The first is the one there has always been. devs: [{ kind: 'keys' | 'pad', index }, ...] (js/pad.js)
function duoBegin(devs) {
  if (!Duo.on) {
    var one = duoSlot(0), two = duoSlot(1), ride = P.ride, moment = Powers.moment, i;
    P.ride = null; P.medium = null; Powers.moment = null; Decoy.ride = null;
    two.P = duoCopy(P); two.Powers = duoCopy(Powers); two.Decoy = duoCopy(Decoy); two.Input = duoCopy(Input);
    two.Trail = duoCopy(PowerTrail); two.Tick = duoCopy(PowTick);
    P.ride = ride; Powers.moment = moment;
    two.P.anim = null; two.P.pal = DUO_PAL;
    for (i = 0; i < DUO_SHARE.length; i++) duoShare(one.P, two.P, DUO_SHARE[i]);
    Duo.a = [one, two]; Duo.cur = Duo.rest = 0; Duo.on = true;
  }
  Duo.box.on = false; Duo.tgt.length = 0;
  for (var k = 0; k < 2; k++) { Duo.a[k].dev = devs && devs[k] || null; Duo.a[k].up = true; Duo.a[k].hid = false; Duo.a[k].fall = 0; }
}
function duoShare(a, b, name) { delete b[name]; Object.defineProperty(b, name, { enumerable: true, configurable: true, get: function () { return a[name]; }, set: function (v) { a[name] = v; } }); }
function duoEnd() {
  if (!Duo.on) return;
  duoUse(0); Duo.on = false; Duo.a = []; Duo.box.on = false; Duo.rest = 0;
  P.mateT = P.tramT = P.trodT = 0;                           // whoever stopped while he stood on the other one's head: there is no such head any more
}

function duoUse(k) {
  if (k === Duo.cur) return;
  var o = Duo.a[Duo.cur], n = Duo.a[k];
  o.sq = Feel.sq; o.sqV = Feel.sqV; o.dustX = Feel.dustX;
  P = n.P; Input = n.Input; Powers = n.Powers; Decoy = n.Decoy; PowerTrail = n.Trail; PowTick = n.Tick;
  Feel.sq = n.sq; Feel.sqV = n.sqV; Feel.dustX = n.dustX;
  if (n.Pad) Pad = n.Pad;
  Duo.cur = k;
}
function duoRest() { duoUse(Duo.rest); }
function duoIn(k) { return Duo.a[k].up && !Duo.a[k].hid; }          // on his feet, in the level
function duoAny() { return Duo.a[0].up || Duo.a[1].up; }
function duoStopped() { return !duoAny() || (typeof Flow !== 'undefined' && Flow.dead > 0); }
// fn once for each of them who is there, as P.
function duoEach(fn, a, b) {
  Duo.each = true;
  for (var k = 0; k < 2; k++) if (duoIn(k)) { duoUse(k); fn(a, b); }
  Duo.each = false;
  duoRest();
}
function duoFar(k, x, y) { var p = Duo.a[k].P; return Math.abs(p.x + p.w * 0.5 - x) + Math.abs(p.y + p.h * 0.5 - y) * 0.8; }
function duoNear(x, y) {
  if (!duoIn(0)) return duoIn(1) ? 1 : Duo.rest;
  if (!duoIn(1)) return 0;
  return duoFar(1, x, y) < duoFar(0, x, y) ? 1 : 0;
}

// --- each step -----------------------------------------------------------------------

// In playerStep's place (js/player.js).
function duoPlayers(dt, now) {
  var k;
  for (k = 0; k < 2; k++) {
    if (!Duo.a[k].up) continue;
    duoUse(k); P.medium = null; powersStep(dt);
    if (Duo.a[k].mark > 0) Duo.a[k].mark -= dt;
    if (Duo.a[k].bump > 0) Duo.a[k].bump -= dt;
  }
  duoRest();
  thingsStep(dt, now);
  for (k = 0; k < 2; k++) if (duoIn(k) && !duoStopped()) { duoUse(k); playerMove(dt, now, false); }
  if (duoStopped()) return;
  duoMates(dt);
  duoEdges();
  for (k = 0; k < 2; k++) if (!Duo.a[k].up && Duo.a[k].fall > 0) duoFalling(k, dt);
  if (duoStopped()) return;
  duoRest();
  tossStep(dt); duoRest();
  nadeStep(dt);
  duoBox(dt);
  duoRest();
}

// THINGS. P is whoever rides it, else the nearer one; t.rider says whether anybody does.
function duoForThing(t) {
  var a = duoIn(0) && Duo.a[0].P.ride === t, b = duoIn(1) && Duo.a[1].P.ride === t;
  t.rider = a || b;
  duoUse(a ? 0 : b ? 1 : t.def.pick ? t.def.pick(t) : duoNear(t.x + t.w * 0.5, t.y + t.h * 0.5));
  return a && b;
}
// A MACHINE THAT SETS OFF BY ITSELF asks this when somebody has got on: may it go? Alone, always. With two, when both are on, or when the
// other one is down, or nowhere near, or has let it wait for four seconds. dt: the step, once a step while it stands waiting.
function duoAll(t, dt) {
  if (!Duo.on || !duoIn(0) || !duoIn(1)) return true;
  var a = Duo.a[0].P, b = Duo.a[1].P;
  if (a.ride === t && b.ride === t) { t.duoT = 0; return true; }
  if (Math.abs(a.x - b.x) > TS * 16 || Math.abs(a.y - b.y) > TS * 10) return true;
  t.duoT = (t.duoT || 0) + (dt || STEP_DUO);
  if (t.duoT < 4) return false;
  t.duoT = 0; return true;
}
// Two on one spring: whoever it threw, it threw both.
function duoThrown(t) {
  var one = Duo.cur, vy = P.vy;
  if (P.ride === t || vy > -200 || Duo.a[1 - one].P.ride !== t) return;
  duoUse(1 - one); surfaceThrow(P, -vy, 0); duoUse(one);
}
function duoZones(t, d, dt) {
  for (var k = 0; k < 2; k++) {
    if (!duoIn(k)) continue;
    duoUse(k);
    if (P.x < t.x + t.w && P.x + P.w > t.x && P.y < t.y + t.h && P.y + P.h > t.y && !t.gone) d.zone(t, dt);
  }
}

// ENEMIES. Each goes for the nearer one, and does not change its mind for a step or two of difference.
function duoTarget(f, i) {
  var x = f.x + f.w * 0.5, y = f.y + f.h * 0.5, k = Duo.tgt[i];
  if (k !== 0 && k !== 1 || !duoIn(k)) return Duo.tgt[i] = duoNear(x, y);
  if (duoIn(1 - k) && duoFar(1 - k, x, y) < duoFar(k, x, y) - TS * 2.5) k = Duo.tgt[i] = 1 - k;
  return k;
}
// In foesStep's place (js/enemy.js).
function duoFoes(dt) {
  var fdt = dt * powerSlow(), i, k, f, lured;
  FoeDt = fdt;
  for (i = 0; i < Foes.n; i++) {
    f = Foes.a[i]; lured = false;
    for (k = 0; k < 2 && !lured; k++) if (duoIn(k) && Duo.a[k].Decoy.on) { duoUse(k); lured = decoyLures(f, i, fdt); }
    if (!lured) { duoUse(duoTarget(f, i)); foeStep(f, fdt); }
    if (duoStopped()) return;
  }
  duoRest();
  shotsStep(fdt);
  FoeDt = 1 / 60;
  if (duoStopped()) return;
  duoEach(foeSolidCheck); duoEach(foeBounceCheck);
  arenaStep();
  for (k = 0; k < 2; k++) if (duoIn(k)) { duoUse(k); foesTouch(); if (duoStopped()) return; }
  duoRest();
}
// Is this shot in one of them? He is P then, and it is his to take.
function duoShot(s) {
  for (var k = 0; k < 2; k++) {
    if (!duoIn(k)) continue;
    duoUse(k);
    if (P.invulnT <= 0 && P.ryeT <= 0 && s.x + s.r >= P.x && s.x - s.r <= P.x + P.w && s.y + s.r >= P.y && s.y - s.r <= P.y + P.h) return true;
  }
  duoRest();
  return false;
}
// Does one of them touch this box? He is P then.
function duoTouch(c) {
  for (var k = 0; k < 2; k++) if (duoIn(k)) { duoUse(k); if (aabbOverlap(P, c)) return true; }
  duoRest();
  return false;
}

// THE BOSS'S DOOR falls when both are through it, and opens again when nobody is behind it.
function duoAllPast(x) { return duoIn(0) && duoIn(1) && Duo.a[0].P.x + Duo.a[0].P.w * 0.5 >= x && Duo.a[1].P.x + Duo.a[1].P.w * 0.5 >= x; }
function duoAllBefore(x) { for (var k = 0; k < 2; k++) if (Duo.a[k].up && Duo.a[k].P.x + Duo.a[k].P.w >= x) return false; return true; }

// --- the two of them -------------------------------------------------------------------

// Standing on the other one's head, and running into each other.
function duoMates(dt) {
  var a = Duo.a[0], b = Duo.a[1], p, q, top, low, d, over, v, fast;
  for (d = 0; d < 2; d++) { p = Duo.a[d].P; p.mateT = Math.max(0, (p.mateT || 0) - dt); p.tramT = Math.max(0, (p.tramT || 0) - dt); p.trodT = Math.max(0, (p.trodT || 0) - dt); }
  if (!duoIn(0) || !duoIn(1) || Stage.lock || a.P.inside || b.P.inside) return;
  p = a.P; q = b.P;
  if (p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h < q.y - 3 || q.y + q.h < p.y - 3) return;
  top = p.y + p.h <= q.y + q.h ? a : b; low = top === a ? b : a; p = top.P; q = low.P;
  if (p.vy >= q.vy - 40 && p.vy > -120 && p.prevY + p.h <= q.prevY + 14 && p.knockT <= 0) {
    duoStand(top, low);
    return;
  }
  // Side by side. Slowly they only stand in each other's way; at a run they bounce.
  if (p.y + p.h <= q.y + 6) return;
  d = p.x + p.w * 0.5 < q.x + q.w * 0.5 ? -1 : 1;
  over = d < 0 ? p.x + p.w - q.x : q.x + q.w - p.x;
  v = (q.vx - p.vx) * d;                                  // how fast they close
  duoShove(top, d * over * 0.5); duoShove(low, -d * over * 0.5);
  if (v < 150 || top.bump > 0) { if (p.vx * d < 0) p.vx *= 0.5; if (q.vx * d > 0) q.vx *= 0.5; return; }
  fast = Math.min(1, v / 700);
  duoKnock(top, d, fast); duoKnock(low, -d, fast);
  v = (p.x + q.x + p.w) * 0.5; top.bump = low.bump = 0.25;
  fxStar(v, p.y + p.h * 0.4, 2 + Math.round(fast * 4)); feelShake(0.12 + fast * 0.2);      // never a pause: that one swallowed buttons
  sfx('stomp', v, p.y);
}
function duoShove(s, dx) { var p = s.P, vx = p.vx, vy = p.vy; if (Math.abs(dx) > 0.01) { moveEntity(p, dx, 0); p.vx = vx; p.vy = vy; } }
function duoKnock(s, d, fast) {
  var p = s.P;
  p.vx = d * (170 + 250 * fast); p.wallLockT = Math.max(p.wallLockT, 0.05 + 0.03 * fast);       // for that long his own legs do not fight it: any longer reads as a lost button
  if (p.grounded && fast > 0.45) { p.vy = -230 * fast; p.grounded = false; p.cut = true; }
}
// On the other one's head: a floor that walks about, and a trampoline. Coming down on it, it gives; a jump pressed as it does (from a little
// before he lands until DUO_TRAM after) goes much higher. Any other jump from there is an ordinary one.
function duoAbove() {                 // P is about to land on the other one's head: a press now is meant for that, not for the air
  var q = Duo.a[1 - Duo.cur], gap;
  if (!duoIn(1 - Duo.cur) || P.vy < 120) return false;
  q = q.P; gap = q.y - P.y - P.h;
  return gap > -8 && gap < P.vy * TUNE.jumpBuffer && P.x + P.w > q.x && P.x < q.x + q.w;
}
function duoSpring() {                // P jumps in time: how much faster, and what is seen of it
  var q = Duo.a[1 - Duo.cur].P;
  P.tramT = 0; q.trodT = SQUASH; Feel.sqV = -2.6;
  sfx('spring'); fxRing(P.x + P.w * 0.5, P.y + P.h, TS * 1.3, DUO_COL_RING[Duo.cur]); fxStar(P.x + P.w * 0.5, P.y + P.h, 5);
  return DUO_HEAD;
}
function duoSink() { var q = Duo.a[1 - Duo.cur].P; return q.trodT > 0 ? Math.round(q.h * (1 - squashShape(q.trodT)) * 0.7) : 0; }
function duoStand(top, low) {
  var p = top.P, q = low.P, at = q.y - p.h, fell = p.vy, up = top.k;
  if (blockedBox(p.x, at, p.w, p.h)) return;
  duoUse(up);
  if (Math.abs(q.x - q.prevX) < TS) moveEntity(P, q.x - q.prevX, 0);
  if (!blockedBox(P.x, at, P.w, P.h)) P.y = at;
  if (fell > 260) {
    q.trodT = SQUASH; P.tramT = DUO_TRAM; sfx('stomp', P.x, P.y + P.h); fxCloud(P.x + P.w * 0.5, P.y + P.h, 1, 1); fxCloud(P.x + P.w * 0.5, P.y + P.h, -1, 1);
    P.fxStomp = 1;
  }
  P.pound = 0;
  if (q.vy < -200) {                                       // he jumps up under the other one's boots, and throws him
    P.vy = q.vy * 1.18; P.grounded = false; P.cut = true; P.airJumps = TUNE.airJumps | 0; q.vy *= 0.8;
  } else {
    P.vy = 0; P.grounded = true; P.coyoteT = TUNE.coyote; P.airJumps = TUNE.airJumps | 0; P.cut = true;
    P.mateT = TUNE.coyote + 0.05; P.footY = P.y + P.h; P.lost = false; P.hitY = 1;
    P.state = P.crouch ? 'crouch' : 'ground'; playerAnim(STEP_DUO);
  }
  duoRest();
}

// THE EDGE OF THE PICTURE IS A WALL once it is as wide as it gets.
function duoFull() { return typeof view !== 'undefined' && typeof Cam !== 'undefined' ? (view.ew || view.w) * Cam.zoom : 882; }
function duoLeast() { return Math.min(1, Math.max(DUO_ZOOM, 496 / World.py, duoFull() / World.px)); }      // never more than there is
function duoWide() { return duoFull() / duoLeast() - TS * 5; }
function duoHigh() { return 496 / duoLeast() - TS * 7; }
// Is he shut up in something that takes him along, or was he shot out of it not `secs` ago (a tube)? The edge does not stop him in mid air over nothing.
function duoTaken(p, secs) { return !!p.inside || Things.now - p.flungAt < (secs || 0.05); }
var DUO_LEAP = 2.9;            // tiles of those seven that his jump may use: without them who is up there could not jump at all while the other one is down below
function duoEdges() {
  if (!duoIn(0) || !duoIn(1) || Stage.phase !== ST_PLAY) return;
  var p = Duo.a[0].P, q = Duo.a[1].P, w = duoWide(), h = duoHigh(), l, r, hi, lo, d, o;
  l = p.x < q.x ? Duo.a[0] : Duo.a[1]; r = l === Duo.a[0] ? Duo.a[1] : Duo.a[0];
  d = r.P.x - l.P.x - w;
  if (d > 0) {
    if (d > TS && !duoTaken(p) && !duoTaken(q) && (duoTaken(p, 0.6) || duoTaken(q, 0.6))) { duoGone(l.k); return; }      // it let him go too far off to be pulled back
    // Whoever is going away stops; both going, each half.
    var a = l.P.vx < -5 || l.P.x < l.P.prevX - 0.2, b = r.P.vx > 5 || r.P.x > r.P.prevX + 0.2;
    if ((a || !b) && !duoTaken(l.P)) { o = a && b ? d * 0.5 : d; duoHold(l, o, 0); }
    if (b && !duoTaken(r.P)) { o = a ? d * 0.5 : d; duoHold(r, -o, 0); }
  }
  hi = p.y + p.h < q.y + q.h ? Duo.a[0] : Duo.a[1]; lo = hi === Duo.a[0] ? Duo.a[1] : Duo.a[0];
  d = lo.P.y + lo.P.h - hi.P.y - hi.P.h - h;
  if (d > TS * 4 && lo.P.vy > 60 && !lo.P.grounded) { duoGone(lo.k); return; }      // he falls out of the picture
  // The upper one may use the room over his head for a jump, and then it stops him. The lower one is taken where he stands: a hop of his own is no help and no fault.
  o = lo.P.footY - lo.P.y - lo.P.h; if (o > 0 && o < TS * 5) d += o;
  d -= TS * DUO_LEAP;
  if (d > 0 && hi.P.vy < 0 && !hi.P.ride && !duoTaken(hi.P)) { hi.P.vy = 0; hi.P.y += Math.min(d, TS * 0.4); if (blockedBox(hi.P.x, hi.P.y, hi.P.w, hi.P.h)) hi.P.y -= Math.min(d, TS * 0.4); }
  // Something carried one of them off all the same: the one who is behind is sent after him.
  if (r.P.x - l.P.x > w + TS * 4) duoGone(l.k);
  else if (lo.P.y - hi.P.y > h + TS * 3.5) duoGone(lo.P.y > lo.P.prevY + 0.2 && (lo.P.ride || lo.P.inside) ? hi.k : lo.k);      // a lift that goes down has the one below on it
}
function duoHold(s, dx) {
  var p = s.P, vy = p.vy;
  if (p.vx * dx < 0) p.vx = 0;
  moveEntity(p, dx, 0); p.vy = vy;
}
// Out of the picture: down, with nothing to watch.
function duoGone(k) { duoUse(k); if (duoDown()) Duo.a[k].fall = 1; duoRest(); }

// --- down, and back in a parcel ----------------------------------------------------------

// playerDie asks here first. True: the other one plays on.
function duoDown() {
  var k = Duo.cur, s = Duo.a[k], packs = P.grenades;
  if (!duoIn(1 - k)) { Duo.rest = k; s.up = false; return false; }
  s.up = false; s.fall = 0.001; s.packs = packs;
  P.hp = 0; P.deaths++;
  sfx('die');
  playerStripRun(); playerUnride();
  P.pound = P.poundT = 0;
  P.vx = -P.facing * 150; P.vy = -430; P.grounded = false; P.invulnT = 0; P.knockT = 0; P.crouch = false;
  if (P.lost || P.y > World.py) s.fall = 1;
  if (!P.anim) P.anim = animMake();
  animPlay(P.anim, 'carrier.die', true);
  Duo.rest = 1 - k;
  return true;
}
function duoFalling(k, dt) {
  var s = Duo.a[k];
  duoUse(k);
  P.prevX = P.x; P.prevY = P.y; P.prevDrop = P.footDrop = 0;
  P.vy = Math.min(P.vy + TUNE.gravity * dt, TUNE.maxFall);
  if (P.y < World.py) { moveEntity(P, P.vx * dt, P.vy * dt); if (P.hitY === 1) P.vx *= 0.8; } else P.y += P.vy * dt;
  animStep(P.anim, dt * 1.4);
  s.fall += dt;
  if (s.fall < 0.8) return;
  fxPaper(P.x + P.w * 0.5, P.y + P.h * 0.6, 0, 5);
  s.fall = 0; Duo.box.on = true; Duo.box.who = k; Duo.box.st = BOX_WAIT; Duo.box.t = 0; Duo.box.far = 0;
}

// Where it comes down: whole ground a little way on from the other one, that he can see from where he is.
var BOX_TRY = [12, 11, 13, 10, 14, 9, 8, 7, 6, 5, 4, 3, -4, -6, -8, -10, 2, -2];
var BoxFeel = { x: 0, y: 0, w: 56, h: 86 };
function duoSpot() {
  var feet = P.grounded ? P.y + P.h : P.footY, mid = P.x + P.w * 0.5, a = World.arena, i, x, top, r, d = P.facing;
  if (Math.abs(P.vx) > 60) d = P.vx > 0 ? 1 : -1;
  for (i = 0; i < BOX_TRY.length; i++) {
    x = Math.floor((mid + d * BOX_TRY[i] * TS) / TS) * TS + TS * 0.5;
    if (x < TS * 2 || x > World.px - TS * 2) continue;
    if (a && !World.bossDone) {
      if (a.sealed ? x < (a.gateTx + 2) * TS : mid < a.gateTx * TS && x > (a.gateTx - 2) * TS) continue;
    }
    for (r = Math.max(4, Math.floor(feet / TS) - 4); r <= feet / TS + 5 && r < World.h; r++) {
      top = r * TS;
      if (!duoFloor(x - 24, r) || !duoFloor(x + 24, r) || !duoFloor(x, r) || duoLidded(x, top)) continue;
      BoxFeel.x = x - 28; BoxFeel.y = top - 86.5;
      if (blockedBox(BoxFeel.x, BoxFeel.y, 56, 86) || overlapsHazard(BoxFeel)) continue;
      if (top < feet - 8 && duoRoofed(x, top - TS * 5, top)) continue;         // up there, but between the wheels of what stands on it
      if (!hasLineOfSight(mid, P.y + P.h * 0.3, x, top - 60)) continue;
      return { x: x, y: top };
    }
    r = duoDeck(x, feet);
    if (!r) continue;
    BoxFeel.x = x - 28; BoxFeel.y = r.sf.y0 - 86.5;
    if (blockedBox(BoxFeel.x, BoxFeel.y, 56, 86) || !hasLineOfSight(mid, P.y + P.h * 0.3, x, r.sf.y0 - 60)) continue;
    return { x: x, y: r.sf.y0, on: r };
  }
  return null;
}
// A thing its kind calls firm (`firm`: a carriage of the night train) is ground for it too: a whole level may have no other. The one nearest to his own height.
function duoDeck(x, feet) {
  var best = null, i, t, s;
  for (i = 0; i < Surf.n; i++) {
    t = Surf.a[i]; s = t.sf;
    if (!duoFirm(t) || x - 30 < s.x0 || x + 30 > s.x1 || s.y0 < feet - TS * 4.5 || s.y0 > feet + TS * 5) continue;
    if (!best || Math.abs(s.y0 - feet) < Math.abs(best.sf.y0 - feet)) best = t;
  }
  return best && !duoRoofed(x, feet, best.sf.y0) ? best : null;
}
function duoRoofed(x, feet, y) {      // is there something between the height he stands at and the floor down there? It would come down where he cannot get at it.
  for (var i = 0, s; i < Surf.n; i++) { s = Surf.a[i].sf; if (s.on && s.x0 < x + 28 && s.x1 > x - 28 && s.y0 > feet - 12 && s.y0 < y - 8) return true; }
  return false;
}
// Nowhere: then where he is himself, on what he rides. Its middle over that, even when his own is over the end of it, or it would be gone again at once; and on a slope it stays where it came down.
function duoHere() {
  var t = P.ride && !P.ride.sf.tilt ? P.ride : null, x = P.x + P.w * 0.5;
  return { x: t ? Math.max(t.sf.x0 + 1, Math.min(t.sf.x1 - 1, x)) : x, y: P.y + P.h, on: t, air: !t };
}
function duoFirm(t) { return !!t && t.sf.on && !!t.def.firm && !!t.def.firm(t); }
function duoFloor(x, r) { var c = Math.floor(x / TS), v = tileAt(c, r), u = tileAt(c, r - 1); return (v === SOLID || v === ONEWAY) && !isBlocking(u) && u !== HAZARD; }
// Under a tin chute whose foot stands on this same floor? In there he never gets: he walks onto the chute, and it takes him back out.
function duoLidded(x, top) {
  for (var i = 0, s, low; i < Surf.n; i++) {
    s = Surf.a[i].sf;
    if (!s.on || !s.tilt || s.oneway || x + 28 <= s.x0 || x - 28 >= s.x1) continue;
    low = Math.max(s.y0, s.y1);
    if (Math.min(s.y0, s.y1) < top - 8 && low > top - TS * 2.5 && low < top + TS) return true;
  }
  return false;
}

function duoBox(dt) {
  var b = Duo.box, at, y;
  if (!b.on) return;
  b.t += dt; b.py = b.y;
  if (b.st === BOX_OPEN) { if (b.t > 0.7) b.on = false; return; }
  if (!duoIn(1 - b.who)) return;
  duoUse(1 - b.who);
  if (b.st !== BOX_WAIT && b.deck) {                          // it stands on something that goes: with it, and dropped again when that is no ground any more
    at = b.deck;
    if (!at.sf.on || b.firm && !duoFirm(at) || b.x + b.w * 0.5 < at.sf.x0 || b.x + b.w * 0.5 > at.sf.x1) { fxCloud(b.x + 28, b.y + 70, 1, 3); b.st = BOX_WAIT; b.t = 0.3; b.far = 0; return; }
    b.x += at.x - at.px; b.floor = at.sf.y0 - b.h;
    if (b.st !== BOX_FALL) b.y = b.floor;
  }
  if (b.st === BOX_WAIT) {
    if (b.t < 0.7 || Stage.phase !== ST_PLAY) return;
    if ((!P.grounded || P.ride && !duoFirm(P.ride)) && b.t < 3) return;                    // not while he is over a hole, or on something that is going
    at = duoSpot() || (b.t < (P.grounded ? 4 : 8) ? null : duoHere());
    if (!at) return;
    b.x = at.x - b.w * 0.5; b.floor = at.y - b.h; b.deck = at.on || null; b.firm = duoFirm(b.deck); b.air = !!at.air;
    for (y = b.floor; y > b.floor - TS * 11 && !blockedBox(b.x, y - 8, b.w, b.h); y -= 8);
    b.y = b.py = y; b.st = BOX_FALL; b.t = 0; b.far = 0;
    sfx('getUmbrella', b.x + 28, b.floor);
    return;
  }
  if (b.st === BOX_FALL) {
    b.y = Math.min(b.floor, b.y + 230 * dt);
    if (b.y >= b.floor) { b.st = BOX_LAND; b.t = 0; sfx('rollHit', b.x + 28, b.y); fxCloud(b.x + 6, b.y + b.h, -1, 3); fxCloud(b.x + b.w - 6, b.y + b.h, 1, 3); feelShake(0.2); }
  } else if (b.st === BOX_LAND && b.t > 0.24) { b.st = BOX_STAND; b.t = 0; }
  if (aabbOverlap(P, b)) { duoFree(); return; }
  // Left behind: it is picked up and dropped again, ahead of him. So too when it has stood there for eight seconds and he is still not near it:
  // he may have come down to a road from which there is no way up to it.
  at = Math.abs(P.x - b.x); y = Math.abs((P.grounded ? P.y + P.h : P.footY) - b.y - b.h);
  b.far = at > TS * 26 || Math.abs(P.y - b.y) > TS * 15 || (b.st === BOX_STAND && b.t > 8 && (at > TS * 8 || y > TS * 3)) || (b.air && b.st === BOX_STAND && b.t > 3) ? b.far + dt : 0;
  if (b.far > 1.2 || (World.arena && World.arena.sealed && b.x < World.arena.gateTx * TS)) { fxCloud(b.x + 28, b.y + 70, 1, 3); b.st = BOX_WAIT; b.t = 0.3; b.far = 0; }
}
// Out he comes: well, and with nothing but his packages.
function duoFree() {
  var b = Duo.box, s = Duo.a[b.who], other = Duo.a[1 - b.who].P;
  b.st = BOX_OPEN; b.t = 0;
  duoUse(b.who);
  duoFresh(b.x + b.w * 0.5 - P.w * 0.5, b.y + b.h - 0.5);
  P.vy = -560; P.grounded = false; P.invulnT = 1.6; P.facing = other.facing;
  P.grenades = Math.min(packMax(), s.packs);
  s.mark = 2.5;
  itemsReturn();                                             // the level has the mail again, as after any going down
  var x = b.x + b.w * 0.5, y = b.y + b.h * 0.5;
  sfx('blockBreak', x, y); sfx('bubblePop', x, y); fxPaper(x, y, 0, 14); fxChips(x, y, 10, '#b88850'); fxStar(x, y - 20, 8); fxRing(x, y, TS * 2.4, '#fff2c0'); feelHit(0.35, x, y);
  duoRest();
}
// P on his feet at x, soles at `feet`, as new.
function duoFresh(x, feet) {
  var s = Duo.a[Duo.cur];
  playerUnride();
  P.crouch = false; P.h = standHeight(); P.x = P.prevX = P.safeX = x; P.y = P.prevY = P.safeY = feet - P.h;
  P.pound = P.poundT = 0;
  P.vx = P.vy = 0; P.runCap = 0; P.airX = 0; P.knockT = P.wallLockT = P.wallCoyoteT = 0; P.onWall = false; P.onHat = -1; P.mateT = P.tramT = P.trodT = 0; P.runOn = false;
  P.airJumps = TUNE.airJumps | 0; P.cut = true; P.coyoteT = 0; P.footY = feet; P.lost = false; P.flapped = false; P.ryeT = 0;
  P.fxHurt = P.fxLand = P.fxJump = P.fxWall = P.fxToss = P.fxStomp = 0; P.fxTossAnim = 0;
  playerRefill();
  if (!P.anim) P.anim = animMake();
  animPlay(P.anim, 'carrier.idle', true);
  s.up = true; s.hid = false; s.fall = 0; s.gy = feet;
}
// Both down: both at the flag. P has just been put there; the other one stands beside him.
function duoBack() {
  var one = Duo.cur, x = P.x, feet = P.y + P.h, safe = P.invulnT, to = x + 34;
  if (blockedBox(to, P.y, P.w, P.h)) to = x - 34;
  if (blockedBox(to, P.y, P.w, P.h)) to = x;
  Duo.a[one].up = true; Duo.a[one].hid = false; Duo.a[one].fall = 0; Duo.a[one].mark = 2;
  duoUse(1 - one); duoFresh(to, feet); P.invulnT = safe; P.facing = Duo.a[one].P.facing; Duo.a[1 - one].mark = 2;
  Duo.box.on = false; Duo.rest = 0; Duo.tgt.length = 0;
  duoRest();
  if (typeof camSnap === 'function') camSnap();
}
// A level begins (playerSpawn): the second one as the first, still in the truck.
function duoSpawn() {
  Duo.nest = true; Duo.rest = 0; Duo.box.on = false; Duo.tgt.length = 0; Duo.out = Duo.wait = 0;
  duoUse(1); playerSpawn(); playerStripRun();
  duoUse(0);
  Duo.nest = false;
  for (var k = 0; k < 2; k++) { Duo.a[k].up = true; Duo.a[k].fall = 0; Duo.a[k].hid = k === 1; Duo.a[k].mark = 5; Duo.a[k].P.mateT = 0; Duo.a[k].gy = P.y + P.h; }
}

// --- the truck (stageStep, js/stage.js) ----------------------------------------------------

function duoStage(dt) {
  var s = Duo.a[1], q = s.P, ph = Stage.phase, k, d, go;
  if (ph === ST_INTRO_DRIVE || ph === ST_INTRO_DOOR) {
    s.hid = true; Duo.out = 0;
    q.x = q.prevX = P.x; q.y = q.prevY = P.y; q.vx = q.vy = 0; return;
  }
  if (s.hid && (ph === ST_INTRO_OUT || ph === ST_PLAY)) {
    if (ph === ST_PLAY && !Duo.out && Math.abs(Stage.truckX + TUNE.truckDoorX - P.x) > TS * 12) { duoBack(); return; }     // no truck brought them
    Duo.out += dt;
    q.x = q.prevX = Stage.truckX + TUNE.truckDoorX; q.y = q.prevY = Stage.truckY - q.h;
    if (Duo.out > 0.34) { s.hid = false; q.vx = TUNE.maxRun * 0.42; q.vy = -TUNE.jumpVel * 0.62; q.grounded = false; q.facing = 1; q.footY = Stage.truckY; q.lost = false; }
    return;
  }
  if (ph !== ST_OUTRO_IN && ph !== ST_LEAVE) return;
  Duo.wait += dt;
  k = 1 - Duo.rest; s = Duo.a[k]; q = s.P;
  if (!duoIn(k)) return;
  go = ph === ST_LEAVE ? Stage.endX - q.w * 0.5 : Stage.truckX + TUNE.truckDoorX;
  d = go - q.x;
  if (Math.abs(d) > 6 && Duo.wait < 2.4) { q.facing = d > 0 ? 1 : -1; q.vx = q.facing * TUNE.maxRun * 0.55; }
  else { q.vx = 0; s.hid = true; }
}
// Is the other one in, or never going to be?
function duoAboard() { return !duoIn(1 - Duo.rest); }
function duoPickup() {
  for (var k = 0; k < 2; k++) if (duoIn(k)) { duoUse(k); if (stagePickupReached()) { duoRest(); return true; } }
  duoRest();
  return false;
}
