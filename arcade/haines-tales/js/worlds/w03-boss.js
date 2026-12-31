'use strict';
// World 3, Night Mail Train. THE MIDNIGHT EXPRESS.
//
// Fought from the roof of the mail train. It comes up from behind on the high track beside it, its face at the end of the
// roof, and it eats the train carriage by carriage. Its iron is shut and dull while it attacks; after every attack its lamps
// blaze and its breath is gone, and that is when letters count.
//
//   phase 1   ram and bite.                    How far back do I have to be?    (the roof it is after rattles first)
//   phase 2   steam along the roof.            Over it, or flat under it?       (low, then high, then a bite)
//   phase 3   coal, while the last one sways.  Where does it land, and which lump do I send home?
//
// WHOEVER STANDS STILL. The bite reaches as far as he is, and a little further, wherever on the roof he throws from: the yellow post says it. And coal thrown at
// a man who has not moved for a while does not come low, for sending back, but out of its chimney and down on his cap; if he takes that too, its lamps stay out.
//
// A lump of coal hit by a letter flies back and hurts it at any time, for four. A blast knocks its lamps open.
//
// THE ARENA is any number of `carriage` things in a row inside the arena, the first one starting right behind the gate. Phase n starts
// at carriage 0, 2 and 4 of five; a new phase drops what is behind it. The boss's `ty` is two rows below the roof. A `door` with link 30 at the far
// end opens when it is beaten.
//
//   s0  what it is doing (EX_*), t0 that clock, n0 which step of the phase's list, n1 the left end of the roof that is left, px
//   v0  where its front wants to be, px; s2 which bite; t1 the jets or lumps still to come; t2 rattle
//   v1  how far this bite reaches, px; stayX where he has been lately, px, and stays 1: he has not moved from there
var EX_IN = 0, EX_IDLE = 1, EX_RAM = 2, EX_LUNGE = 3, EX_LOW = 4, EX_HIGH = 5, EX_JET = 6, EX_COAL = 7, EX_SPIT = 8, EX_OPEN = 9, EX_CHANGE = 10;
var EX_LISTS = [[EX_RAM], [EX_LOW, EX_HIGH, EX_OPEN, EX_RAM], [EX_COAL, EX_COAL, EX_LOW, EX_HIGH, EX_OPEN]];
var EX_DOOR = 30;
// Cold iron: the lamps and the brass go out while nothing can hurt it.
var EX_COLD = { '#ffd97a': '#54505e', '#ffe38d': '#5e5a68', '#fff6dc': '#8c8c9c', '#c9973f': '#6a5c50', '#c8402f': '#5a2a34', '#7a2f2f': '#54303c', '#65718a': '#4e566c', '#8fa3b8': '#6e7c92',
  '#fff1b8': '#6a6672', '#f9ab48': '#5a5262', '#f0b050': '#504a58', '#f07a3a': '#84384a', '#ffc09a': '#8c6870', '#5a3b2a': '#3a3238', '#cdd6da': '#8a92a4', '#d4e4ee': '#b0c0d6', '#93a9bd': '#8092ac' };

function exCars() {
  var a = [], g = World.arena ? World.arena.gateTx * TS : 0;
  for (var i = 0; i < Things.n; i++) if (Things.a[i].kind === TH_CARRIAGE && Things.a[i].homeX >= g) a.push(Things.a[i]);
  a.sort(function (p, q) { return p.homeX - q.homeX; });
  return a;
}
function exFirst(phase, n) { return Math.min(n - 1, Math.round(phase * (n - 1) / 2)); }
function exRoof(f) { return f.homeY + f.h - TS * 2; }
// Everything left of x is gone.
function exBite(x) { for (var a = exCars(), i = 0; i < a.length; i++) a[i].n0 = Math.max(a[i].n0, Math.min(a[i].w, x - a[i].homeX)); }
// The train whole again, as he finds it at the door, whatever phase the fight is in. Coming back in the second or the third he runs it to
// where the phase begins, and it comes off behind him carriage by carriage (EX_CHANGE with s2 1): without it there was only a hole behind the door.
function exSet(f) {
  var a = exCars(), i;
  for (i = 0; i < a.length; i++) { if (a[i].def.respawn) a[i].def.respawn(a[i]); a[i].wild = 0; }
  f.n1 = a.length ? a[0].homeX : f.homeX + f.w;
}
function exDo(f, s) { f.s0 = s; f.t0 = 0; f.tellT = 0; }
function exNext(f) { f.n0++; exDo(f, EX_IDLE); if (Duo.on) f.who = 1 - f.who; }
// WITH TWO CARRIERS it goes for one of them, and the next time for the other: if it always took the nearer one, the other could stand far off and throw.
// Where each of them has been lately it knows of both.
function exWho(f) {
  if (f.who !== 0 && f.who !== 1) f.who = Duo.cur;
  if (!duoIn(f.who)) f.who = 1 - f.who;
  if (!f.stay2) f.stay2 = [Duo.a[0].P.x, Duo.a[1].P.x];
  for (var k = 0; k < 2; k++) if (k !== f.who) f.stay2[k] = exShadow(f.stay2[k], Duo.a[k].P.x);
  duoUse(f.who); f.stayX = f.stay2[f.who];
}
function exShadow(at, x) { return Math.max(x - TS * 6, Math.min(x + TS * 6, at + (x - at) * 0.25 * STEP_DUO)); }
function exFrontOf(f, x) { return x - f.w; }                    // f.x when its front is at x

var FOE_EXPRESS = foeKind({
  id: 'express', name: 'THE MIDNIGHT EXPRESS',
  // The roofs behind the next fight are about to go: what he lets fall lies on the one it begins on.
  rewardAt: function (f) { var a = exCars(), c = a[exFirst(f.phase, a.length)]; return c ? c.homeX + Math.min(c.w * 0.5, TS * 6) : P.x; },
  w: 6.2, h: 7, boss: true, phases: 3, phaseGap: 0, touch: function (f) { return f.s0 === EX_CHANGE && f.s2 === 1 ? 0 : 25; }, score: 6000, col: '#c9973f',
  flies: true, heavy: true, stomp: 'hurt',
  hp: function (f) { return [17, 18, 19][f.phase || 0]; },
  num: { tell: 1.0, bite: 5, open: 1.9, idle: 0.55, jet: 470, low: 12, coalDmg: 22, back: 4, far: 30 },
  revive: function (f) { f.facing = 1; f.s0 = EX_IN; },
  untouchable: function (f) { return !f.s1; },
  enter: function (f) {
    exSet(f); exDo(f, f.phase ? EX_CHANGE : EX_IN); f.s2 = f.phase ? 1 : 0; f.t1 = 0; f.n0 = 0; f.facing = 1; f.stayX = P.x; f.stay2 = null;
    f.x = f.px = exFrontOf(f, f.n1 - TS * 17); f.y = f.py = f.homeY;
    sfx('w03.whistle'); feelShake(0.4);
    if (World.mat && World.arena && typeof SURF_W03_ROOF !== 'undefined') for (var y = World.arena.gateTop; y <= World.arena.gateBot; y++) World.mat[wIdx(World.arena.gateTx, y)] = SURF_W03_ROOF;
  },
  standDown: function (f) {
    f.x = f.px = f.homeX; f.y = f.py = f.homeY; f.vx = f.vy = 0; f.s1 = 0; f.hurtT = f.flash = f.tellT = 0;
    exDo(f, EX_IN); f.n0 = 0; exSet(f);
  },
  phaseUp: function (f) { exDo(f, EX_CHANGE); f.s2 = 0; f.tellT = 0; f.n0 = 0; f.stayX = P.x; f.stay2 = null; },
  step: stepExpress,
  hit: function (f, how) {
    if (f.s0 === EX_IN || f.s0 === EX_CHANGE) return 'block';
    if (how === 'back') { fxBlast(f.x + f.w * 0.8, f.y + f.h * 0.5, 50); feelHit(0.6, f.x + f.w, f.y + f.h * 0.5); foeSound(f, 'w03.crash'); return; }
    if (f.s0 === EX_OPEN) return;
    if (how === 'blast') { exDo(f, EX_OPEN); f.t0 = 0.6; foeSound(f, 'w03.eyes'); }
    return 'block';
  },
  dead: function (f) {
    var a = exCars(), i, row = Math.round((f.homeY + f.h) / TS), c;
    for (i = 0; i < a.length; i++) a[i].wild = 0;
    for (c = Math.floor(f.x / TS) - 1; c <= Math.floor((f.x + f.w) / TS) + 1; c++) thingSolid(c, row, true);       // its own rails, so it stays where it was beaten
    thingSignal(EX_DOOR, true);
    sfx('w03.crash'); fxBlast(f.x + f.w * 0.6, f.y + f.h * 0.4, 90);
  },
  anim: exAnim,
  paint: exPaint,
  over: exMarks
});

function stepExpress(f, dt) {
  var n = f.num, roof = exRoof(f), want = f.n1 - 10, speed = 260, s, x;
  if (Duo.on) exWho(f);
  f.t0 += dt; f.facing = 1; f.vx = f.vy = 0; f.grounded = false;
  w03Coals();
  f.stayX = Math.max(P.x - TS * 6, Math.min(P.x + TS * 6, (f.stayX || P.x) + (P.x - (f.stayX || P.x)) * 0.25 * dt));                                     // a slow shadow of him: it is under him only when he has been in one place
  if (Duo.on) f.stay2[f.who] = f.stayX;
  w03Each(exCatch, f, roof);
  if (Duo.on) w03Each(exInside);
  if (((f.age) % 14) === 0) exSmoke(f);
  if (f.t2 > 0) f.t2 -= dt;

  if (f.s0 === EX_IN) { speed = 620; if (f.x + f.w >= want - 4 && f.t0 > 0.6) exDo(f, EX_IDLE); }
  else if (f.s0 === EX_IDLE) {
    if (f.t0 >= n.idle) {
      var list = EX_LISTS[f.phase]; s = list[f.n0 % list.length];
      if (s === EX_OPEN) exOpen(f); else { exDo(f, s); if (s === EX_RAM) { f.v1 = exReach(f); f.more = Duo.on ? exMore(f) : 0; f.t2 = n.tell + f.more; } if (s === EX_LOW || s === EX_HIGH) sfx('w03.whistle', f.x + f.w, f.y); }
    }
  }

  // THE BITE. It draws back; the roof it is after rattles; then it takes it.
  else if (f.s0 === EX_RAM) {
    want -= 46; speed = 90;
    exRattle(f, roof);
    if (!foeTell(f, n.tell + f.more)) {
      exDo(f, EX_LUNGE); f.v0 = f.n1 + f.v1;
      sfx('w03.ram'); feelShake(0.9);
    }
  } else if (f.s0 === EX_LUNGE) {
    want = f.v0; speed = 1150;
    if (f.x + f.w >= f.v0 - 6) { exTake(f, roof); exOpen(f); }
  }

  // THE STEAM. One thin white line shows its height for the whole wind-up.
  else if (f.s0 === EX_LOW || f.s0 === EX_HIGH) {
    if (!foeTell(f, n.tell)) { f.s2 = f.s0 === EX_HIGH ? 1 : 0; exDo(f, EX_JET); f.t1 = 0; sfx('w03.jet', f.x + f.w, f.y); feelShake(0.25); }
  } else if (f.s0 === EX_JET) {
    f.t1 -= dt;
    if (f.t0 < 0.24 && f.t1 <= 0) { f.t1 = 0.045; exJet(f, roof, f.s2); }
    if (f.t0 > (f.s2 ? 1.0 : 0.75)) { f.n0++; s = EX_LISTS[f.phase][f.n0 % EX_LISTS[f.phase].length]; if (s === EX_OPEN) exOpen(f); else { exDo(f, s); sfx('w03.whistle', f.x + f.w, f.y); } }
  }

  // THE COAL. The first lump comes low and slow, for sending back; two more fall round him.
  else if (f.s0 === EX_COAL) {
    if (!foeTell(f, n.tell)) { exDo(f, EX_SPIT); f.t1 = 0; f.s2 = 0; f.stays = Math.abs(P.x - f.stayX) < TS ? 1 : 0; f.v1 = P.hp; }
  } else if (f.s0 === EX_SPIT) {
    f.t1 -= dt;
    if (f.s2 < 3 && f.t1 <= 0) {
      x = P.x + P.w * 0.5 + (f.s2 === 0 ? 0 : (f.s2 === 1 ? 1 : -1) * TS * (f.stays ? 1.1 : 3.4)); s = Math.max(f.n1 + 20, x);
      if (f.stays) w03Coal(f.x + f.w * 0.62, f.y - 8, s, roof, f.s2 ? 1.8 : 1.5, n.coalDmg, 0);       // out of its chimney, and no letter turns that round
      else w03Coal(f.x + f.w - 8, roof - 34, s, roof, f.s2 ? 1.3 : 0.95, n.coalDmg, n.back);
      foeSound(f, 'w03.coal'); feelHit(0.15, f.x + f.w, roof - 30); f.s2++; f.t1 = 0.2;
    }
    if (f.t0 > 1.75) { if (f.stays && P.hp < f.v1) exNext(f); else exOpen(f); }                          // he stood there and took it: it has breath enough for more
  }

  // OPEN. Its lamps burn and it is out of breath: now.
  else if (f.s0 === EX_OPEN) {
    want = f.x + f.w;
    if ((f.age & 15) === 0) fxCloud(f.x + f.w * 0.75, f.y + f.h * 0.55, 1, 1);
    if (f.t0 >= n.open) exNext(f);
  }

  // A NEW PHASE. What is behind it comes off, one after another, and it backs away for a run-up.
  else if (f.s0 === EX_CHANGE) {
    var a = exCars(), first = exFirst(f.phase, a.length), i, last = a[first], back = f.s2 === 1, late = back ? 2.9 : 0;
    want = f.x + f.w; speed = 0;
    // the back one first, the one he is likely standing on a second later
    for (i = 0; i < first; i++) if (a[i].n0 < a[i].w && a[i].s0 < 3 && f.t0 > (back ? 1.0 + i * 1.25 : i === first - 1 ? 1.5 : 0.5)) { carriageFree(a[i]); if (!f.t1) sfx('w03.whistle'); f.t1 = 1; }
    if (back) { for (i = 0; i < first && a[i].s0 >= 4;) i++; want = a[i].homeX - TS * 6; speed = 620; }       // he comes back to a fight: it follows what falls, and he sees what he runs from
    if (last && f.t0 > 3.2 + late) {
      if (f.n1 < last.homeX) f.n1 = last.homeX;
      exBite(f.n1); want = f.n1 - 10; speed = back ? 1100 : 420;
      if (f.phase === 2) last.wild = Math.min(1, last.wild + 0.75 * dt);
      if (f.x + f.w > want - 6 && f.t0 > (f.phase === 2 ? 5.0 : 4.0) + late) { f.t1 = f.s2 = 0; exDo(f, EX_IDLE); }
    }
  }

  // It rides its own rails: along them, never off them, and it rocks a little as it goes.
  var tx = exFrontOf(f, want), d = tx - f.x;
  f.x += Math.max(-speed * dt, Math.min(speed * dt, d));
  f.y = f.homeY + (f.s0 === EX_OPEN ? 4 : 0);
}

function exOpen(f) { exDo(f, EX_OPEN); sfx('w03.eyes'); fxRing(f.x + f.w * 0.75, f.y + f.h * 0.5, 60, W3.lamp); }

// As far as he is, and two tiles and a half beyond; but never less than its five tiles, and there is always roof left to run to.
function exReach(f) {
  var a = exCars(), last = a[a.length - 1], least = f.num.bite * TS, him = P.x + P.w - f.n1 + TS * 2.5;
  if (him > f.num.far * TS || !last) return least;
  return Math.max(least, Math.min(him, last.homeX + last.w - TS * 4 - f.n1));
}
// A bite at the far one goes over the near one too, and he has all that roof to run: so much longer it winds up.
function exMore(f) {
  var k = 1 - f.who, left = duoIn(k) ? f.n1 + f.v1 + 20 - Duo.a[k].P.x : 0;
  return Math.max(0, Math.min(1.7, left / (TUNE.maxRun * 0.9) - 0.7));
}
// The end of the roof goes into its mouth. It never eats past the carriage the next phase starts on, but it still bites there.
function exTake(f, roof) {
  var a = exCars(), next = f.phase < 2 ? a[exFirst(f.phase + 1, a.length)] : null, to = Math.max(f.n1, Math.min(f.v0, next ? next.homeX : f.n1)), i;
  feelHit(0.6, f.v0, roof); feelShake(0.8); sfx('w03.crash');
  for (i = 0; i < 4; i++) fxChips(f.v0 - i * 34, roof + 4, 6, i & 1 ? W3.woodL : W3.maroonL);
  if (to > f.n1) { exBite(to); f.n1 = to; f.v1 = f.v0 = to; }
}
function exRattle(f, roof) {
  if (f.age % 5) return;
  var a = exCars(), x1 = f.n1 + f.v1, i, x = f.n1 + ((f.age * 37) % 100) / 100 * f.v1;
  for (i = 0; i < a.length; i++) if (a[i].homeX < x1 && a[i].homeX + a[i].w > f.n1) a[i].t1 = 0.08;
  fxSpark(x, roof, 0, 2);
  if (f.age % 20 === 0) sfx('w03.jaw', x, roof);
}
function exSmoke(f) { puff(f.x + f.w * 0.62, f.y - 8, -190, -60, 3, '#a8b8cc'); }

// Low: knee high, over it. High: from his belt to well above his jump, flat under it.
var EX_LOWS = { dmg: 20, r: 13, g: 0, life: 2.6, thru: true, draw: exJetDraw }, EX_HIGHS = { dmg: 20, r: 22, g: 0, life: 2.6, thru: true, draw: exJetDraw };
function exJet(f, roof, high) {
  var x = f.x + f.w - 6, v = f.num.jet;
  for (var i = 0, s; i < (high ? 3 : 1); i++) {
    s = high ? shotFire(x + (i === 1 ? 9 : 0), roof - [80, 120, 158][i], v, 0, 0, EX_HIGHS) : shotFire(x, roof - 13, v, 0, 0, EX_LOWS);
    if (s) s.jet = i * 3 + Math.round(f.t0 * 22);
  }
}
// A torn rag of steam, not a row of balls: every shot of the jet draws its own size, a little out of step with the next, and the tail is thin.
function exJetDraw(s, cx, cy) {
  var x = s.x - cx, y = s.y - cy, h = s.y * 0.7 + s.vx, j = Math.sin(s.age * 21 + h), n = (s.jet || 0), r = s.r + 2 + ((n * 7) % 5), lag = 12 + (n * 5) % 9;
  bx.globalAlpha = 0.45; w03Puff(x - lag - r, y - j * 4, r * 0.55, '#d8705a'); w03Puff(x - lag, y + j * 3, r * 0.85, '#e09078'); bx.globalAlpha = 1;
  thR('#e8c0b0', x - 16, y - s.r + 2, 30, s.r * 2 - 4);
  w03Puff(x, y + j * 2, r - 1, '#cfa09c'); w03Puff(x - 1, y + j * 2 - 2, r - 3, '#f0d8cc'); w03Puff(x + 4, y - j * 3, r * 0.6, '#ffffff');
}

// He never falls out of this fight: the ballast between the tracks throws him back up, at a price.
function exCatch(f, roof) {
  var a = exCars(), i, best = null, bd = 1e9, mid = P.x + P.w * 0.5, to;
  if (P.y < roof + TS * 4.4 || !a.length || P.x + P.w < a[0].homeX) return;      // anywhere under the train: whoever was at its very face when it took a long bite used to be left behind for good
  for (i = f.s0 === EX_CHANGE ? exFirst(f.phase, a.length) : 0; i < a.length; i++) {       // while the train comes off behind him: onto what will stay
    if (a[i].s0 >= 3 || a[i].n0 >= a[i].w - TS * 3) continue;
    to = Math.max(a[i].x + Math.max(a[i].n0, f.n1 - a[i].x) + TS * 3, Math.min(a[i].x + a[i].w - TS * 2, mid));
    if (Math.abs(to - mid) < bd) { bd = Math.abs(to - mid); best = to; }
  }
  if (best === null) return;
  var free = f.s0 === EX_CHANGE && f.s2 === 1;                         // on the way back to the fight a fall is a lift: he has paid for this round once
  if (!free) P.invulnT = 0;                                            // every fall has its price: one that came soon after a hit was free, and he could live down there
  if (!free) playerHurt(15, 1);
  if (P.y < roof + TS * 3 || (Duo.on && !Duo.a[Duo.cur].up)) return;   // that was the last of him, and he is somewhere else now
  playerUnride();
  P.y = roof + TS * 4.3; P.vy = -1180; P.vx = (best - mid) / 0.86; P.airCap = Math.abs(P.vx); P.cut = true; P.knockT = Math.abs(best - mid) > TS * 12 ? 0.82 : 0.5; P.invulnT = Math.max(P.invulnT, 1.3);
  P.airJumps = TUNE.airJumps | 0;
  sfx('stomp', P.x, P.y); fxSpark(mid, P.y + P.h, 0, 12); fxDust(mid, P.y + P.h, 1, 5); fxDust(mid, P.y + P.h, -1, 5); feelShake(0.4);
}

// From the other one's head a jump goes over his door, which is only ten rows high with the sky above it: and out there he stood shut out till the
// fight was over. While it is down it stops him at any height. (Both before it: they are back at the flag, and it opens.)
function exInside() {
  var a = World.arena, x = a ? (a.gateTx + 1) * TS : 0;
  if (a && a.sealed && P.x < x && !duoAllBefore(a.gateTx * TS) && !blockedBox(x, P.y, P.w, P.h)) { P.x = x; if (P.vx < 0) P.vx = 0; }
}

function exAnim(f) {
  var n = f.num;
  if (!f.s1) return 'express.run';
  if (f.s0 === EX_RAM) { f.rate = w03Rate('express.ram', 0.4, n.tell + f.more); return 'express.ram'; }
  if (f.s0 === EX_LUNGE) { f.rate = 0.2; return 'express.ram'; }
  if (f.s0 === EX_LOW || f.s0 === EX_HIGH) { f.rate = w03Rate('express.whistle', 0.4, n.tell); return 'express.whistle'; }
  if (f.s0 === EX_JET) { f.rate = 0.6; return 'express.whistle'; }
  if (f.s0 === EX_COAL) { f.rate = w03Rate('express.coal', 0.4, n.tell); return 'express.coal'; }
  if (f.s0 === EX_SPIT) { f.rate = 0.6; return 'express.coal'; }
  if (f.s0 === EX_CHANGE || f.hurtT > 0) return 'express.hurt';
  f.rate = f.s0 === EX_OPEN ? 0.45 : 1;
  return 'express.run';
}

function exPaint(f, cx, cy) {
  if (!f.s1 && f.alive) return true;                                    // still a whistle in the dark
  var x = Math.round(f.x - cx) + f.w * 0.5, y = Math.round(f.y - cy) + f.h, open = f.alive && f.s0 === EX_OPEN, hot = open || !f.alive;
  var i, k;
  if (open) x += (f.age >> 2) & 1;                                      // panting
  if (!sprDraw(bx, f.anim.clip, f.anim.frame, x, y, false, hot || f.s0 === EX_CHANGE ? null : EX_COLD)) return false;
  if (open) {
    // The lamps. Their beams swing to him: here, now.
    k = 0.5 + 0.5 * Math.sin(f.age * 0.35);
    for (i = 0; i < 2; i++) {
      var ex = x + 26 + i * 42, ey = y - 134;
      bx.globalAlpha = 0.16 + 0.1 * k; w03Puff(ex, ey, 34 + 5 * k, W3.lamp); bx.globalAlpha = 0.24; w03Puff(ex, ey, 20 + 3 * k, W3.lampL); bx.globalAlpha = 1;
      thR(W3.lampL, ex - 24 - 4 * k, ey - 1, 48 + 8 * k, 2); thR(W3.lampL, ex - 1, ey - 24 - 4 * k, 2, 48 + 8 * k);
    }
  }
  return true;
}

// WHERE IT IS GOING TO HURT, drawn the whole wind-up long: the height of the steam down the whole roof, or the roof that will be gone, up to a yellow post.
function exMarks(f, cx, cy) {
  if (!f.s1) return;
  var roof = Math.round(exRoof(f) - cy), front = Math.round(f.x + f.w - cx), i, k, up = foeTelling(f);
  if (f.s0 === EX_LOW || f.s0 === EX_HIGH) {
    var high = f.s0 === EX_HIGH, w = Math.round(140 + Math.min(1, up * 2.2) * 760), top = high ? roof - 150 : roof - 26, bot = high ? roof - 56 : roof - 2;
    bx.globalAlpha = 0.10 + 0.14 * up; thR('#ff7a50', front, top, w, bot - top); bx.globalAlpha = 1;
    for (i = 0; i < w; i += 16) {
      k = (i / 16 - (f.age >> 2)) & 1;
      thR(k ? '#fff6ec' : '#ff9a78', front + i, high ? bot - 3 : top, 10, 3);                // the edge he has to be clear of
    }
    w03Puff(front - 4, high ? roof - 96 : roof - 14, 9 + 9 * up, '#e8c0b0', '#ffffff');
  } else if (f.s0 === EX_RAM || (f.s0 === EX_CHANGE && f.t0 < 2.6)) {
    var cars = f.s0 === EX_CHANGE ? exCars() : null, x0 = Math.round(f.n1 - cx);
    var bw = cars ? Math.max(0, cars[exFirst(f.phase, cars.length)].homeX - f.n1) : f.v1;
    if (bw < 8) return;
    bx.globalAlpha = (f.age >> 2) & 1 ? 0.75 : 0.35; thR('#ff5038', x0, roof - 5, bw, 9); bx.globalAlpha = 1;
    thR(W3.ink, x0 + bw - 4, roof - 22, 8, 24); thR('#ffcf3f', x0 + bw - 2, roof - 20, 4, 20);
  }
}
