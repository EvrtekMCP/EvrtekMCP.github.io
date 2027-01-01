'use strict';
// ---------------------------------------------------------------------------
// Pickups, and the checkpoint.
//
// Items hover in place rather than sitting on the floor — his call, and it is
// the right one: a hovering thing reads as "collect me" from across a screen,
// and a thing lying on the ground reads as scenery.
//
// A fixed pool, like everything else. Items can be placed in the level or fall
// out of a broken block, and both go through the same door.
// ---------------------------------------------------------------------------

var IT_THICK = 0, IT_BAG = 1, IT_EXPRESS = 2, IT_RYE = 3, IT_GUMMY = 4, IT_PACKAGE = 5;
// A LOST LETTER: the thing to look for. Up to three in a level, placed in the
// level's items list, never in a block; the first in the list is letter 0. The
// save remembers each one for good and the map shows which are still out there.
var IT_LETTER = 6;

var ITEM_NAME = ['THICK MAIL', 'MAIL BAG', 'EXPRESS', 'RYE & GINGER', 'GUMMY WORMS', 'PARCEL', 'LOST LETTER'];

// What each one sounds like when he takes it (audio.js), in IT_ order. The bag
// is a life, so it keeps the 1-up; until 0.10.0 the other five shared one chime.
var ITEM_SFX = ['getThick', 'oneUp', 'getExpress', 'getRye', 'getGummy', 'getPackage', 'getExpress'];

var ITEM_MAX = 56;

// The pickup's collision box, in world pixels: 0.875 of a tile on both axes.
// Derived from TS so the next resolution change carries it — 28 at TS=32, and
// at the old TS=16 it reproduces the original 14 exactly.
var ITEM_BOX = TS * 0.875;

var Items = { n: 0, a: [], back: [] };      // back: where this level's mail was put, for whoever comes back without any (itemsReturn)
(function () {
  for (var i = 0; i < ITEM_MAX; i++)
    Items.a.push({ x: 0, y: 0, w: ITEM_BOX, h: ITEM_BOX, kind: 0, homeY: 0, bob: 0, n: 0, born: 0, vy: 0, settled: true,
                   hx: -1, hy: -1, paid: false, flyT: 0, fromX: 0, fromY: 0, toX: 0, reward: false });
})();

function itemsClear() { Items.n = 0; Items.back.length = 0; }

// `fall` is for an item that has just come out of a block: it pops upward and
// then settles into its hover, so it reads as having been inside the block.
function itemSpawn(px, py, kind, fall) {
  if (Items.n >= ITEM_MAX) return null;
  var it = Items.a[Items.n++];
  it.x = px; it.y = py;
  it.w = ITEM_BOX; it.h = ITEM_BOX;
  it.kind = kind; it.n = 0;
  it.homeY = py; it.hx = it.hy = -1; it.paid = it.reward = false; it.flyT = 0;
  it.bob = Math.random() * 6.283;
  it.settled = !fall;
  it.vy = fall ? -140 * (TS / 16) : 0;   // world px/s; pairs with the 900 in itemsStep
  return it;
}

function itemsReset() {
  itemsClear();
  if (typeof stampsReset === 'function') stampsReset();
  var letters = 0;
  for (var i = 0; i < World.items.length; i++) {
    var s = World.items[i];
    var it = itemSpawn(s.tx * TS + (TS - ITEM_BOX) * 0.5, s.ty * TS, s.kind, false);   // centre the box in its tile
    if (it && s.kind === IT_LETTER) it.n = letters++;
    if (it && itemMail(s.kind)) { it.hx = s.tx; it.hy = s.ty; Items.back.push({ tx: s.tx, ty: s.ty, kind: s.kind, block: -1 }); }
  }
  for (var k in World.drops) if (itemMail(World.drops[k])) Items.back.push({ tx: k % World.w, ty: Math.floor(k / World.w), kind: World.drops[k], block: +k });
}

// What a death takes from him: a step of mail, Express, a kind of mail.
function itemMail(kind) { var d = PowerKinds[kind]; return kind === IT_THICK || kind === IT_EXPRESS || !!d && d.lasts === 'mail'; }

// HE COMES BACK WITH NOTHING, AND THE LEVEL HAS IT AGAIN (Evrtek, 2026-12-31: "the death and respawn at a checkpoint should put you
// back to no power-ups. As long as we make sure that between every checkpoint and the end of a level, there's still an opportunity
// to get back up to a triple shot"). Mail he took hangs where he found it; a crate he broke stays broken, and what was in it is
// there to see. No points and no tally for it the second time.
function itemsReturn() {
  for (var i = 0; i < Items.back.length; i++) {
    var b = Items.back[i], there = b.block >= 0 && World.drops[b.block] !== undefined;
    for (var j = 0; j < Items.n && !there; j++) there = Items.a[j].hx === b.tx && Items.a[j].hy === b.ty;
    if (there) continue;
    var it = itemSpawn(b.tx * TS + (TS - ITEM_BOX) * 0.5, b.ty * TS, b.kind, false);
    if (it) { it.hx = b.tx; it.hy = b.ty; it.paid = true; }
  }
}

// A REWARD IN THE MIDDLE OF A FIGHT: it flies in an arc from the boss to the ground near him, and can be taken once it is down.
// It goes a few tiles on towards the boss, or on ahead of him if he runs, where there is footing about as high as his own (tiles,
// carriages, slopes): a boss may hang over water, and nothing is a reward that nobody can reach. A boss whose floor goes with the
// change says himself where (def.rewardAt).
var ITEM_FLY = 0.8;
function itemFooting(x, near) {
  var tx = Math.floor(x / TS), top = 1e9, r, i, s;
  for (r = Math.max(2, Math.floor(near / TS) - 3); r <= near / TS + 4; r++) {
    var t = tileAt(tx, r);
    if (t === EMPTY) continue;
    if ((t === SOLID || t === ONEWAY) && tileAt(tx, r - 1) === EMPTY && tileAt(tx, r - 2) === EMPTY) top = r * TS;
    break;
  }
  for (i = 0; i < Surf.n; i++) {
    s = Surf.a[i].sf;
    if (!s.on || x < s.x0 || x > s.x1) continue;
    var y = surfTop(s, x, 0);
    if (Math.abs(y - near) < TS * 4 && y < top) top = y;
  }
  return top;
}
function itemReward(f, kind) {
  var x = f.x + f.w * 0.5, y = f.y + f.h * 0.4, feet = P.footY, a = World.arena, best = 1e9, i;
  var run = Math.abs(P.vx) > TS * 6, dir = (run ? P.vx > 0 : x > P.x) ? 1 : -1, at = P.x + P.w * 0.5 + (run ? P.vx * ITEM_FLY : 0);
  if (f.def.rewardAt) at = f.def.rewardAt(f);
  var go = at;
  for (i = 0; i < 9 && best === 1e9; i++) {
    var q = at + dir * TS * (f.def.rewardAt ? 0 : 4 - i);
    if (a && q < (a.gateTx + 2) * TS) continue;
    best = itemFooting(q, feet); go = q;
  }
  if (best === 1e9) { best = feet; go = P.x + P.w * 0.5; }
  var it = itemSpawn(x - ITEM_BOX * 0.5, y, kind, false);
  if (!it) return;
  it.fromX = it.x; it.fromY = y; it.toX = go - ITEM_BOX * 0.5; it.homeY = best - TS * 1.6; it.flyT = ITEM_FLY; it.settled = false; it.reward = true;
  sfx('blockBreak', x, y);
}

function itemKill(i) {
  var last = Items.a[--Items.n];
  var dead = Items.a[i];
  Items.a[Items.n] = dead; Items.a[i] = last;
}

// What each one actually does. One switch, so the list in the dossier and the
// list in the code cannot drift apart.
function itemApply(kind, again) {
  switch (kind) {
    // THICK is a STEP UP, not a switch: single -> double -> triple, and the
    // third one you find is not wasted so much as capped. See tossVolley().
    case IT_THICK:
      P.mailTier = Math.min(MAIL_TIER_MAX, Math.max(1, P.mailTier | 0) + 1); break;
    case IT_BAG:
      // Where there are no lives to give, it is a full bag instead: his health and a package.
      if (typeof Flow !== 'undefined' && Flow.mode === 'story') { P.hp = P.hpMax; P.grenades = Math.min(packMax(), P.grenades + 1); }
      else P.lives = Math.min(99, P.lives + 1);
      break;
    case IT_EXPRESS:
      P.pwExpress = true; break;
    case IT_RYE:
      P.ryeT = TUNE.ryeTime; break;
    case IT_GUMMY:
      if (P.hp >= P.hpMax) Powers.lunch = 1;           // not hungry: it goes in the lunchbox
      P.hp = Math.min(P.hpMax, P.hp + (TUNE.hpPerCell | 0)); break;
    case IT_PACKAGE:
      P.grenades = Math.min(packMax(), P.grenades + 1); break;
    default:
      powerTake(kind);                       // the other twenty-four are in powers.js
  }
  // EVERY pickup comes through here — placed, out of a block, off a drone —
  // so one increment catches all three.
  if (!again) {
    if (typeof Tally !== 'undefined') Tally.items++;
    P.score += TUNE.scoreItem | 0;
  }
  sfx(ITEM_SFX[kind] || 'itemGet');
  P.gotItem = kind;          // the HUD flashes this for a moment
  P.gotItemT = PowerKinds[kind] && Powers.momentT > POWER_MOMENT ? Powers.momentT : 1.4;
}

function itemsStep(dt, now) {
  if (typeof stampsStep === 'function') stampsStep(dt);
  for (var i = 0; i < Items.n; i++) {
    var it = Items.a[i];
    if (it.x > Near.r || it.x + it.w < Near.l) { it.bob += TUNE.itemBobRate * dt; continue; }
    if (it.flyT > 0) {
      it.flyT = Math.max(0, it.flyT - dt);
      var u = 1 - it.flyT / ITEM_FLY;
      it.x = it.fromX + (it.toX - it.fromX) * u;
      it.y = it.fromY + (it.homeY - it.fromY) * u - Math.sin(u * Math.PI) * TS * 3;
      if (it.flyT === 0) { it.y = it.homeY; it.settled = true; fxStar(it.x + it.w * 0.5, it.y + it.h * 0.5, 6, PAL.itemGlow); }
      continue;
    }
    if (!it.settled) {
      it.vy += 900 * (TS / 16) * dt;   // world px/s^2; pairs with the launch speed in itemSpawn
      it.y += it.vy * dt;
      if (it.vy > 0 && it.y >= it.homeY) { it.y = it.homeY; it.settled = true; }
    } else {
      it.bob += TUNE.itemBobRate * dt;
      it.y = it.homeY + Math.sin(it.bob) * TUNE.itemBob;
    }
    if (Duo.on) duoEach(powerPulls, it, dt); else powerPulls(it, dt);
    if (Duo.on ? duoTouch(it) : aabbOverlap(P, it)) {
      puff(it.x + it.w * 0.5, it.y + it.h * 0.5, 0, -50 * (TS / 16), 8, PAL.itemGlow);
      itemApply(it.kind, it.paid);
      if (it.kind === IT_LETTER && typeof flowLetter === 'function') flowLetter(it.n);
      itemKill(i); i--;
      if (Duo.on) duoRest();
    }
  }
}

// --- The checkpoint --------------------------------------------------------
// A mailbox halfway through. Touch it and the flag goes up, which is the only
// signal it needs to give.

// Trigger box and drawn footprint, in world pixels: 1.0 x 1.5 tiles (32 x 48).
var Check = { x: 0, y: 0, w: TS, h: TS * 1.5, hit: false, flag: 0, armed: false };

// A LEVEL MAY HAVE SEVERAL. There was exactly one, 61% of the way into level 1,
// which was tolerable while a death put you back where you fell and stopped
// being tolerable the day a death started costing ground: 176 tiles with no
// safety net. `Check` stays as element ZERO of this list, the same object, so
// the sandbox and every assertion in tools/check.js still see precisely the
// one checkpoint they were written against.
var Checks = [Check];

function checkReset(keepHit) {
  var list = (World.checks && World.checks.length) ? World.checks
           : (World.check.tx > 0 ? [World.check] : []);
  Checks.length = 1;
  Check.armed = list.length > 0;
  for (var i = 0; i < list.length; i++) {
    var c = i === 0 ? Check : { x: 0, y: 0, w: TS, h: TS * 1.5, hit: false, flag: 0, armed: true };
    c.x = list[i].tx * TS;
    c.y = list[i].ty * TS - c.h;
    if (!keepHit || i > 0) { c.hit = false; c.flag = 0; }
    Checks[i] = c;
  }
}

// Come back at flag i from now on.
function checkTake(i) {
  var c = Checks[i];
  P.checkI = i;
  P.checkX = c.x + c.w * 0.5 - P.w * 0.5;
  P.checkY = c.y + c.h - standHeight();
}

// Does he stand at this flag when the level begins? Every level of the campaign has one there.
function checkHome(c) {
  var x = World.spawn.x, y = World.spawn.y;
  return x < c.x + c.w && x + P.w > c.x && y > c.y && y - standHeight() < c.y + c.h;
}

function checkStep(dt) {
  if (!Check.armed) return;
  for (var i = 0; i < Checks.length; i++) {
    var c = Checks[i];
    if (c.hit) {
      if (c.flag < 1) c.flag = Math.min(1, c.flag + dt * 3.5);
      continue;
    }
    if (Duo.on && tideShuts(i)) continue;                    // two, up there too early: js/worlds/w05-things.js
    // The flag he starts at is up before he comes. It counts and it saves like any other, but he has not reached anything: no chime, no
    // jingle, no sparkle.
    var home = checkHome(c);
    if (home) c.flag = 1;
    if (Duo.on ? duoTouch(c) : aabbOverlap(P, c)) {
      c.hit = true; P.flapped = false;
      if (Duo.on) { duoRest(); Duo.a[0].P.flapped = Duo.a[1].P.flapped = false; }
      // THE LATEST IN THE LEVEL'S LIST WINS. Walking back to raise a flag you
      // skipped must not move your respawn behind one you have already reached.
      // By list and not by how far right it is, so a level can climb or double back.
      if (P.checkX < 0 || i > P.checkI) {
        checkTake(i);
        if (typeof flowCheckpoint === 'function') flowCheckpoint(i, home);
      }
      P.score += TUNE.scoreCheck | 0;
      if (home) continue;
      sfx('checkpoint');
      puff(c.x + c.w * 0.5, c.y, 0, -90 * (TS / 16), 14, PAL.flag);
    }
  }
}
