'use strict';
// ---------------------------------------------------------------------------
// Everything that wants to stop the mail.
//
// An enemy is a PART: one call to foeKind({...}) that says how big it is, what
// it does each step and how it takes a hit. The engine below owns everything
// they share (one pool, one step, one damage door, sleep, death, stuns, tells,
// bosses), so a new kind is written in its world's file and nowhere else. The
// level files, the editor and the tools find it by name.
//
// The six from World 1 are further down, written the same way. Each of them is a
// different QUESTION rather than a different amount of health:
//
//   DOG     chases on sight and leaps.            Answer: keep moving.
//   BOX     swallows a letter and spits it back.  Answer: time the mouth.
//   DRONE   dives, and carries the reward.        Answer: aim up, then move.
//   GNOME   is scenery until it is not.           Answer: look before you walk.
//   PANDA   shields its front with a bin lid.     Answer: get behind it.
//   BOSS    three phases of the above.            Answer: all of it.
//
// They share swept collision with the carrier, so they fall off the same ledges
// and stop on the same walls.
// ---------------------------------------------------------------------------

// --- Kinds -----------------------------------------------------------------

var FOE_DEFS = [];
var FOE_NAME = [];   // the display names, by number; the editor's sidebar reads it

// What a kind gets when it does not say. The contract (design/CONTRACT.md,
// section 4) explains the main fields; these are the rest:
//   art        what its clips are called, when that is not its id (the box's are boxbot.*)
//   heavy      mail does not knock it back (bosses never are)
//   stun       seconds a bounce on the head stuns it; default TUNE.stompStun,
//              and 0 for a boss, or he could be bounced on for ever
//   ride       a 'solid' kind carries him along; false: he has to walk with it
//   brim       how far below the top of its box a 'solid' kind is stood on, px
//   phaseGap   a boss's pause before a new phase and before the fight, seconds
//   gentle     a boss that is not blown up at the end: no crash when it is beaten
//   song       the track its arena plays
//   paint      function (f, cx, cy): draws it instead of the sheet; return false to let the sheet do it
//   under      function (f, cx, cy): drawn behind it and outside the wind-up's outline (a kite's string)
//   col        the colour of the puffs it makes
//   blastWakes a blast reaches it even while it is untouchable
//   standDown  how a boss goes back to his mark when the player dies on him
//   enter      once, when a boss's arena seals
//   fire       what it does from further off, beside everything in step(): see FIRE FROM A DISTANCE
//   sends      it rings the link number the level gives it (f.link, 0 for none) with thingSignal; the editor then shows the field
var FOE_BASE = {
  id: '', name: '', w: 1, h: 1, size: null, hp: 3, touch: 15, score: null, flies: false, wake: 0,
  num: {}, vars: null, revive: null, step: null, anim: null, paint: null, under: null, draw: null, hit: null, untouchable: null,
  stomp: 'bounce', dead: null, boss: false, phases: 1, phaseUp: null,
  art: '', heavy: false, stun: null, ride: true, brim: 0, phaseGap: null, gentle: false, song: null, col: null, blastWakes: false,
  standDown: null, enter: null, pal: null, v: null, sends: false, fire: null
};

function foeMerge(base, over) {
  var o = {}, k;
  for (k in base) o[k] = base[k];
  for (k in over) o[k] = over[k];
  return o;
}

// Returns the kind's number. Also sets FOE_<ID> itself, so a kind can never be
// legal in one place and unknown in another because of a typing slip.
function foeKind(spec) {
  var n = FOE_DEFS.length, d = foeMerge(FOE_BASE, spec), v;
  d.kind = n;
  if (!d.name) d.name = d.id.toUpperCase();
  if (!d.art) d.art = d.id;
  d.variants = Object.create(null);
  FOE_DEFS.push(d);
  for (v in d.vars || {}) foeVariant(n, v, d.vars[v]);
  FOE_NAME.push(d.name);
  var g = (typeof globalThis !== 'undefined') ? globalThis : this;
  if (g) g['FOE_' + d.id.toUpperCase()] = n;
  if (typeof LevelKinds !== 'undefined') LevelKinds = null;      // the loader's table is built once; build it again
  return n;
}

// A variant is the whole kind with a few things changed, its numbers merged over
// the kind's: f.def.num is right whichever one the enemy is. A world gives an old
// enemy new clothes from its own file with this.
function foeVariant(kind, v, over) {
  var d = FOE_DEFS[kind], o = foeMerge(d, over);
  o.num = foeMerge(d.num, over.num || {});
  if (!over.name) o.name = v.toUpperCase() + ' ' + d.name;
  o.v = v;
  return (d.variants[v] = o);
}

// The kind, or one of its variants. A variant nobody knows is the plain kind.
function foeDef(kind, v) {
  var d = FOE_DEFS[kind] || FOE_DEFS[0];
  return (v && d.variants[v]) || d;
}
function foeVariants(kind) { var a = []; for (var v in foeDef(kind).variants) a.push(v); return a; }

function foeVal(x, f) { return typeof x === 'function' ? x(f) : x; }

// Asked about a kind rather than about an enemy that is standing there.
var FOE_ASK = { kind: 0, def: null, num: null, phase: 0, w: 0, h: 0 };
function foeAsk(kind, v, phase) {
  FOE_ASK.kind = kind; FOE_ASK.def = foeDef(kind, v); FOE_ASK.num = FOE_ASK.def.num; FOE_ASK.phase = phase || 0;
  return FOE_ASK;
}

// --- The pools -------------------------------------------------------------

var FOE_MAX = 96;    // World 1-1 places 43, and a boss raises more
var Foes = { n: 0, a: [] };
(function () {
  for (var i = 0; i < FOE_MAX; i++)
    Foes.a.push({
      kind: 0, def: null, num: null, v: null,
      x: 0, y: 0, w: 44, h: 32, vx: 0, vy: 0,
      px: 0, py: 0,                  // where it was a step ago
      hitX: 0, hitY: 0, dropThrough: false,
      homeX: 0, homeY: 0, faceHome: -1, leash: 0, link: 0,
      grounded: false, wasGrounded: false, facing: -1,
      hp: 3, maxHp: 3, alive: true, deadT: 0, hurtT: 0,
      seen: false, forgetT: 0, awake: false, summoned: false, paid: false,
      // Scratch: a kind may use these for anything. (A boss's s1 is the engine's:
      // 1 while his arena is shut.)
      s0: 0, s1: 0, s2: 0, t0: 0, t1: 0, t2: 0, n0: 0, n1: 0, v0: 0, v1: 0,
      carry: -1, shield: 0, phase: 0, flash: 0, bombs: 0,
      vt: 0, vs: 0,                  // its voice: a timer, and which tell it last gave
      rate: 1,                       // how fast its clip runs this step; its anim may say, so a wind-up fits its tell
      age: 0,                        // steps since it was placed, for a kind's own animation
      stunT: 0, squashT: 0,          // bounced on: out of action, and the shape of it
      landT: 0,                      // just landed: the painted landing
      safeT: 0,                      // its touch does nothing: he has just bounced off it
      holdT: 0,                      // something else is moving it (a rewind): it does nothing of its own while this lasts
      hurryT: 0,                     // driven on by somebody (a foreman's bell): everything but its wind-ups goes faster
      dieT: 0, dieFlip: false,       // beaten: still drawn, not there any more
      gapT: 0,                       // a boss between phases
      tellT: 0, tellDur: 0, tellAge: -9,
      tunnelN: 0,                    // the last tunnel that has hit it (World 3): one knock a tunnel
      fireT: 0, fireW: 0, fireN: 0,  // its fire from a distance: until the next, the wind-up that is running, how many so far
      barHp: 0,                      // the boss bar's slow end
      anim: null
    });
})();

// Enemy fire. Nothing here belongs to the player, so it lives in its own pool
// and only ever damages him.
var SHOT_MAX = 64;
var SHOT_PLAIN = {};
var Shots = { n: 0, a: [] };
(function () {
  for (var i = 0; i < SHOT_MAX; i++)
    Shots.a.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, kind: 0, spin: 0, age: 0, dmg: 0, r: 8, g: 0,
                   o: SHOT_PLAIN, owner: null, sent: false });
})();

function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
         a.y < b.y + b.h && a.y + a.h > b.y;
}

// A straight line between two points, sampled every half tile. Half a tile is
// fine because nothing in the world is thinner than a whole one.
function hasLineOfSight(ax, ay, bx2, by2) {
  var dx = bx2 - ax, dy = by2 - ay;
  var dist = Math.sqrt(dx * dx + dy * dy);
  var steps = Math.ceil(dist / (TS * 0.5));
  for (var i = 1; i < steps; i++) {
    var t = i / steps;
    if (isBlocking(tileAt(Math.floor((ax + dx * t) / TS), Math.floor((ay + dy * t) / TS))))
      return false;
  }
  return true;
}

// --- Size, health and menace -----------------------------------------------
// WORLD PIXELS out, tiles in: a kind says its size in tiles, so it scales with
// TS. The dog's comes from TUNE, which is why `size` may be a function.

function foeSize(kind, f, v) {
  var d = foeDef(kind, v);
  if (d.size) d.size(f);
  else { f.w = TS * d.w; f.h = TS * d.h; }
}

function foeMaxHp(kind, v, phase) {
  var f = foeAsk(kind, v, phase);
  return Math.round((foeVal(f.def.hp, f) | 0) * (Duo.on && f.def.boss ? DUO_BOSS : 1));
}
function foeTouchDamage(kind, v) { var f = foeAsk(kind, v); return foeVal(f.def.touch, f) | 0; }
function foeScore(f) {
  return f.def.score === null ? (TUNE.scoreDog | 0) * (f.def.boss ? 25 : 1) : foeVal(f.def.score, f) | 0;
}
// Everything a level's worth of this kind can be hurt for, every phase of a boss.
function foeTotalHp(kind, v) {
  var sum = 0, n = Math.max(1, foeDef(kind, v).phases);
  for (var i = 0; i < n; i++) sum += foeMaxHp(kind, v, i);
  return sum;
}

// --- Placing and reviving --------------------------------------------------

function foePlace(f, spec) {
  f.kind = spec.kind | 0;
  f.def = foeDef(f.kind, spec.v);
  f.v = f.def.v;
  f.num = f.def.num;
  foeSize(f.kind, f, f.v);
  f.homeX = spec.tx * TS;
  f.homeY = spec.ty * TS - f.h;
  f.faceHome = spec.face || -1;
  f.leash = spec.leash ? spec.leash * TS : 0;               // 0: the tuned default
  f.link = spec.link | 0;
  f.summoned = false;                                    // a placed enemy is the level's, not the boss's
  f.paid = false;
  f.carry = (spec.carry === undefined || spec.carry === null) ? -1 : spec.carry;
  foeRevive(f);
}

function foeRevive(f) {
  foeSize(f.kind, f, f.v);
  f.x = f.px = f.homeX; f.y = f.py = f.homeY;
  f.vx = f.vy = 0;
  f.grounded = false; f.wasGrounded = false;
  f.facing = f.faceHome;
  f.phase = 0;
  f.maxHp = Math.max(1, foeMaxHp(f.kind, f.v));
  f.hp = f.maxHp;
  f.alive = true; f.deadT = 0; f.hurtT = 0; f.flash = 0;
  f.seen = false; f.forgetT = 0; f.awake = false;
  foeScratch(f);
  f.shield = 0; f.bombs = 0;
  if (f.def.revive) f.def.revive(f);
}

// What a kind keeps in its own fields, and everything the engine is in the
// middle of doing to it.
function foeScratch(f) {
  f.s0 = 0; f.s1 = 0; f.s2 = 0; f.t0 = 0; f.t1 = 0; f.t2 = 0;
  f.n0 = 0; f.n1 = 0; f.v0 = 0; f.v1 = 0;
  f.vt = 0; f.vs = 0; f.age = 0; f.dropThrough = false;
  f.stunT = 0; f.squashT = 0; f.landT = 0; f.safeT = 0; f.holdT = 0; f.hurryT = 0; f.dieT = 0; f.gapT = 0; f.tellT = 0; f.tellDur = 0; f.tellAge = -9; f.rate = 1; f.tunnelN = 0; f.fireW = 0; f.fireN = 0; f.fireT = f.def && f.def.fire ? (f.homeX / TS * 0.37 % 1) * 0.8 : 0;
  f.barHp = 0;
  f.ride = null; f.grip = 1; f.airCap = 0; f.surfT = 0; f.footDrop = 0;    // what it stands on (things.js)
}

// A sound from this enemy, from where it is: panned to its side of the screen,
// quieter past the edge, and not played at all from further than that
// (audio.js, rule 3). Every enemy sound goes through here.
function foeSound(f, name) { sfx(name, f.x + f.w * 0.5, f.y + f.h * 0.5); }

function foesReset() {
  Fire.gap = 0;
  Foes.n = 0;
  Shots.n = 0;
  World.bossDone = false;
  for (var i = 0; i < World.foes.length && i < FOE_MAX; i++)
    foePlace(Foes.a[Foes.n++], World.foes[i]);
  for (var b = 0; b < World.bins.length; b++) World.bins[b].lid = true;
  arenaReset();
}

// He has just been put back at a checkpoint. In the new worlds the street fills
// up again, but only where he cannot see it happen: everything whose home is
// more than a screen's reach from where he stands goes back to it, beaten or
// not, and what is close stays as he left it. A level with World.respawnFoes
// keeps the first world's rule, where the beaten stay beaten.
function foesRespawned() {
  if (World.respawnFoes) return;
  Shots.n = 0;
  var mid = P.x + P.w * 0.5;
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (f.summoned) { f.alive = false; f.dieT = 0; continue; }
    if (f.def.boss || Math.abs(f.homeX + f.w * 0.5 - mid) < TS * 20) continue;
    foeRevive(f);
  }
  for (var b = 0; b < World.bins.length; b++)            // and the lids they took
    if (Math.abs(World.bins[b].tx * TS - mid) >= TS * 20) World.bins[b].lid = true;
}

// --- Damage ----------------------------------------------------------------

// `dirX` is the direction the hit is TRAVELLING: a lid only covers the way its
// owner is facing, so a hit travelling the same way it faces has come from
// behind it. `how` is 'mail', 'blast', or 'back' for its own shot sent back.
function foeHurt(f, amount, dirX, how) {
  if (!f.alive || amount <= 0) return false;
  var d = f.def;
  if (d.boss && (!f.s1 || f.gapT > 0)) return false;     // not yet in the fight, or changing his mind
  if (d.hit) {
    var r = d.hit(f, how || '', dirX, amount);
    if (r === 'eat') return false;
    if (r === 'block') {                                 // TINK: that did nothing
      puff(f.x + f.w * 0.5, f.y + f.h * 0.4, -dirX * 80, -60, 5, PAL.lid);
      foeSound(f, 'lidBlock');
      return false;
    }
  }

  // DAMAGE DEALT, clamped to what was actually there. A 3-damage package on a
  // 1 HP drone removes 1, not 3, and counting the 3 would push the row past its
  // own maximum. This line is below the returns above on purpose: those deal
  // nothing.
  if (typeof Tally !== 'undefined') Tally.dealt += Math.min(amount, Math.max(0, f.hp));
  f.hp -= amount;
  f.hurtT = TUNE.foeHurt;
  f.flash = 1;
  if (!d.heavy && !d.boss) {
    f.vx = dirX * TUNE.dogKnock;
    f.vy = -140;
    f.grounded = false;
  }
  f.seen = true;
  f.forgetT = TUNE.dogForget;

  if (f.hp <= 0) {
    if (d.boss && f.phase < d.phases - 1) { foePhaseUp(f); return true; }
    foeBeaten(f, dirX);
  } else {
    puff(f.x + f.w * 0.5, f.y + f.h * 0.4, dirX * 40, -60, 2, d.col || PAL.dogBody);
    feelHit(0.17, f.x + f.w * 0.5 - dirX * f.w * 0.3, f.y + f.h * 0.4);
    foeSound(f, d.boss ? 'bossHit' : 'foeHit');
  }
  return true;
}

// A phase, not a life. He picks himself up and changes how he fights.
function foePhaseUp(f) {
  f.phase++;
  f.maxHp = Math.max(1, foeMaxHp(f.kind, f.v, f.phase));
  f.hp = f.maxHp;
  f.gapT = foeGap(f);
  if (f.gapT > 0) Shots.n = 0;
  if (f.def.phaseUp) f.def.phaseUp(f);
  sfx('bossPhase');
  // THE FIRST TIME HE CHANGES HIS MIND HE LETS SOMETHING GO, and only then (Evrtek, 2026-12-31: "have it happen only after the first
  // phase change on any given boss"). He keeps his phase when somebody goes down and comes back, so it is once in a fight.
  if (f.phase === 1) itemReward(f, IT_THICK);
  feelHit(1, f.x + f.w * 0.5, f.y + f.h * 0.4); feelFlash('#ffffff', 0.35);
  puff(f.x + f.w * 0.5, f.y + f.h * 0.5, 0, -240, 20, PAL.itemGlow);
}
function foeGap(f) { return f.def.phaseGap === null ? TUNE.bossPhaseGap : f.def.phaseGap; }

function foeBeaten(f, dirX) {
  var d = f.def;
  f.alive = false;
  // ONE KILL, at the kill, and once each: an enemy that came back with a
  // checkpoint pays nothing the second time, or dying would be worth points.
  if (!f.paid) {
    if (typeof Tally !== 'undefined') Tally.kills++;
    P.score += foeScore(f);
  }
  f.paid = !World.respawnFoes && !f.summoned;
  f.deadT = TUNE.dogRespawn;
  foeDying(f, dirX);
  if (d.boss) { if (!d.gentle) sfx('bossDie'); }         // his, wherever the camera is; one that only gives up has a sound of its own
  else foeSound(f, 'foeDie');
  if (d.dead) d.dead(f);
  if (d.boss && !bossesUp()) bossBeaten();
  puff(f.x + f.w * 0.5, f.y + f.h * 0.5, dirX * 80, -140, 6, d.col || PAL.dogBody);
  fxCloud(f.x + f.w * 0.5, f.y + f.h * 0.6, dirX || 1, 4); fxPaper(f.x + f.w * 0.5, f.y + f.h * 0.4, dirX, 5);
  feelHit(d.boss ? 1 : 0.35, f.x + f.w * 0.5, f.y + f.h * 0.4);
  if (f.carry >= 0) {                                 // the drone's whole point
    itemSpawn(f.x + f.w * 0.5 - 14, f.y + f.h * 0.5, f.carry, true);
    f.carry = -1;
  }
}

// Beaten is a picture, not a thing: nothing touches it and no letter stops on
// it. With a painted <id>.die it plays that; without one it does what a beaten
// enemy has always done on this kind of machine, a hop and a fall on its back.
function foeDying(f, dirX) {
  var c = (typeof SPR !== 'undefined') ? SPR.clips[f.def.art + '.die'] : null;
  f.dieFlip = !c;
  f.dieT = f.def.boss ? (c ? 999 : 1.2) : 0.5;           // a boss's lies there until the level is over
  f.stunT = 0; f.squashT = 0; f.hurtT = 0;
  if (f.dieFlip) { f.vx = (dirX || 1) * 110; f.vy = -300; }
}

function foeDyingStep(f, dt) {
  if (f.dieT <= 0) return;
  f.dieT -= dt;
  if (f.flash > 0) f.flash -= dt * 4;
  if (f.dieFlip) { f.vy += TUNE.dogGravity * 0.6 * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
  else { f.vx *= 0.9; f.dropThrough = !!f.def.sinks; f.vy += TUNE.dogGravity * dt; moveEntity(f, f.vx * dt, f.vy * dt); }
  if (f.dieT <= 0 && !f.def.boss) puff(f.x + f.w * 0.5, f.y + f.h * 0.6, 0, -60, 5, PAL.dust);
  if (!f.anim) f.anim = animMake();
  animPlay(f.anim, f.def.art + '.die');
  animStep(f.anim, dt);
}

// --- Enemy fire ------------------------------------------------------------

// kind 0 is a letter, 1 a bomb that falls. `opts`, all optional:
//   dmg, r, life, g     damage, reach in px, seconds, gravity in px/s2
//   clip, draw          a painted clip, or function (s, cx, cy) with s.x, s.y, s.spin, s.age
//   back: true          a thrown letter sends it back at whoever fired it (backDmg, default 3)
//   thru: true          walls do not stop it
//   land: function (s)  it reached something solid
//   owner               whoever fired it; the enemy whose turn it is, unless told
var foeTurn = null;
function shotFire(x, y, vx, vy, kind, opts) {
  if (Shots.n >= SHOT_MAX) return null;
  var s = Shots.a[Shots.n++], o = opts || SHOT_PLAIN;
  s.x = x; s.y = y; s.vx = vx; s.vy = vy;
  s.kind = kind || 0; s.spin = 0; s.age = 0; s.sent = false;
  s.life = o.life === undefined ? TUNE.shotLife : o.life;
  s.dmg = o.dmg === undefined ? TUNE.shotDamage : o.dmg;
  s.r = o.r === undefined ? TS * 0.25 : o.r;
  s.g = o.g === undefined ? (s.kind === 1 ? TUNE.shotGravity : 0) : o.g;
  s.o = o; s.fired = false; s.toY = undefined;
  s.owner = o.owner || foeTurn;
  return s;
}

function shotKill(i) {
  var last = Shots.a[--Shots.n];
  var dead = Shots.a[i];
  Shots.a[Shots.n] = dead; Shots.a[i] = last;
}

// Sent back: it flies at its owner faster than it came, and turns to follow, so
// a good hit is never wasted on a small step aside.
function shotSendBack(s) {
  s.sent = true; s.g = 0; s.life = 2;
  var v = Math.max(700, Math.sqrt(s.vx * s.vx + s.vy * s.vy) * 1.4);
  s.vx = -(s.vx || 1) / Math.abs(s.vx || 1) * v; s.vy = 0;
  fxSpark(s.x, s.y, 1, 6); feelHit(0.2, s.x, s.y);
  sfx('mailBack', s.x, s.y);
}
function shotSentStep(s) {
  var f = s.owner;
  if (!f || !f.alive) return false;
  var dx = f.x + f.w * 0.5 - s.x, dy = f.y + f.h * 0.45 - s.y;
  if (Math.abs(dx) < f.w * 0.5 + s.r && Math.abs(dy) < f.h * 0.5 + s.r) {
    foeHurt(f, s.o.backDmg || 3, dx >= 0 ? 1 : -1, 'back');
    return true;
  }
  var d = Math.max(1, Math.sqrt(dx * dx + dy * dy)), v = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
  s.vx = dx / d * v; s.vy = dy / d * v;
  return false;
}

function shotsStep(dt) {
  for (var i = 0; i < Shots.n; i++) {
    var s = Shots.a[i];
    s.life -= dt; s.age += dt;
    s.spin += 9 * dt;
    if (s.g) s.vy += s.g * dt;
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(s.vx), Math.abs(s.vy)) * dt / (TS * 0.5)));
    var gone = s.life <= 0, landed = false;
    if (!gone && s.sent) gone = shotSentStep(s);
    for (var k = 0; k < n && !gone; k++) {
      s.x += s.vx * dt / n;
      s.y += s.vy * dt / n;
      if (!s.o.thru && isBlocking(tileAt(Math.floor(s.x / TS), Math.floor(s.y / TS)))) { gone = true; landed = true; }
    }
    if (!gone && !s.sent && s.o.floor && s.vy > 0) {       // a carriage, a raft: no tiles, and it comes down on it all the same
      var deck = surfaceBelow(s.x, s.y - 14, 14 + s.r);
      if (deck >= 0 && s.y + s.r >= deck) { s.y = deck - s.r; gone = landed = true; }
    }
    if (landed && s.kind === 1) bossBombLanded(s);   // a bomb on the ground: every Nth is a bot
    if (landed && s.o.land) s.o.land(s);
    if (!gone && !s.sent && (Duo.on ? duoShot(s) : P.invulnT <= 0 && P.ryeT <= 0 &&
        s.x + s.r >= P.x && s.x - s.r <= P.x + P.w && s.y + s.r >= P.y && s.y - s.r <= P.y + P.h)) {
      playerHurt(s.dmg, s.vx >= 0 ? 1 : -1);
      gone = true;
      if (Duo.on) duoRest();
    }
    // A blow that killed him clears the pool under this loop.
    if (i >= Shots.n) break;
    if (gone || s.x < 0 || s.x > World.px || s.y > World.py) {
      puff(s.x, s.y, 0, -60, 3, PAL.mail);
      shotKill(i); i--;
    }
  }
}

// --- Fire from a distance ---------------------------------------------------
// From the third world on, running at everything and throwing is not enough (Evrtek, 01-01: "the ability to run and gun seems to be too
// effective"). A kind says what it throws, and the engine sees to it that it stays fair: only from inside the picture, never point-blank,
// always after a wind-up, not in a boss fight, not at somebody who has just been hit, and never more at once than FIRE_MOST allows, however
// many of them are standing there.
//
//   fire: { see: 14, near: 4.5,         // tiles between them, across: no further and no nearer than this
//           high: 6,                    // tiles between them, up or down, at most
//           every: 3, tell: 0.6,        // seconds from one to the next, and of wind-up
//           hold: false,                // it goes on with its step() while it winds up; left out, it stands still for it
//           sight: true,                // only with nothing solid between them (for what flies straight; leave it out for a lob)
//           ok: function (f) {},        // may it now? not with a mouth full, not asleep
//           go: function (f) {} }       // let it go: fireLob, fireFlat, fireAim
//
// foeFiring(f) is foeTelling for this wind-up: a kind's anim and paint may pose by it. Its outline beats by itself.
var Fire = { gap: 0 };
var FIRE_MOST = [0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5], FIRE_GAP = [9, 2, 1.6, 1.1, 1, 0.9, 0.85, 0.8, 0.75, 0.7, 0.6];      // by world: in the air at once, and seconds between two of them
function fireWorld() { var m = typeof LevelCur !== 'undefined' && LevelCur && /^w(\d\d)-/.exec(LevelCur.id || ''); return m ? Math.min(10, +m[1]) : 3; }
function fireMay(f) {
  var q = f.def.fire, dx = P.x + P.w * 0.5 - f.x - f.w * 0.5, dy = P.y + P.h - f.y - f.h, w, i, n = 0, x = f.x + f.w * 0.5, y = f.y + f.h * 0.5;
  if (typeof stageLocksInput === 'function' && stageLocksInput()) Fire.gap = Math.max(Fire.gap, 1);      // still in the truck, or being fetched
  if (Fire.gap > 0 || P.invulnT > 0 || P.knockT > 0 || f.hurtT > 0 || foeTelling(f) > 0) return false;
  if (Math.abs(dx) > (q.see || 14) * TS || Math.abs(dx) < (q.near === undefined ? 4.5 : q.near) * TS || Math.abs(dy) > (q.high || 6) * TS) return false;
  if (typeof Cam !== 'undefined' && view.eh && (x < Cam.x + 12 || x > Cam.x + view.w - 12 || y < Cam.y || y > Cam.y + view.h)) return false;
  if (q.ok && !q.ok(f)) return false;
  if (q.sight && !hasLineOfSight(x, f.y + f.h * 0.35, P.x + P.w * 0.5, P.y + P.h * 0.5)) return false;
  w = fireWorld();
  for (i = 0; i < Shots.n; i++) if (Shots.a[i].fired && !Shots.a[i].sent) n++;
  for (i = 0; i < Foes.n; i++) { if (Foes.a[i].def.boss && Foes.a[i].alive && Foes.a[i].s1) return false; if (Foes.a[i].alive && Foes.a[i].fireW > 0) n++; }
  return n < FIRE_MOST[w];
}
// Looked at again when the shot leaves: still in the picture, and not in his face, nor in his back from close by.
function fireLets(f) {
  var x = f.x + f.w * 0.5, y = f.y + f.h * 0.5, d = x - P.x - P.w * 0.5;
  if (Math.abs(d) < TS * (d * P.facing < 0 && d * P.vx < 0 ? 5 : 2)) return false;
  return !(typeof Cam !== 'undefined' && view.eh && (x < Cam.x || x > Cam.x + view.w || y < Cam.y || y > Cam.y + view.h));
}
// True while it winds up.
function fireStep(f, dt) {
  var q = f.def.fire;
  if (f.fireW > 0) {
    if (foeTelling(f) > 0) { f.fireW = 0; return false; }              // its own attack comes first
    f.fireW -= FoeDt;
    if (f.fireW > 0) { if (q.hold !== false) foeFace(f); return true; }
    f.fireW = 0;
    if (!fireLets(f)) { f.fireT = 0.5; return false; }                 // he has run past it, or right up to it: it keeps what it has
    f.fireT = q.every || 3; f.fireN++;
    for (var k = Shots.n, n = k, w = (q.go(f), Shots.n); n < w; n++) { Shots.a[n].fired = true; }
    return false;
  }
  f.fireT -= dt;
  if (f.fireT > 0 || !fireMay(f)) return false;
  f.fireW = q.tell || 0.6; Fire.gap = FIRE_GAP[fireWorld()] + f.fireW; foeSound(f, 'foeTell');
  return true;
}
function foeFiring(f) { return f.alive && f.fireW > 0 ? 1 - f.fireW / (f.def.fire.tell || 0.6) + 0.001 : 0; }

// An arc that comes down where (toX, toY) is, in secs: he sees the mark on the ground and is not there any more. o.g: how steep.
function fireLob(x, y, toX, toY, secs, o) {
  var r = o.r === undefined ? TS * 0.25 : o.r, s = shotFire(x, y, (toX - x) / secs, (toY - r - y) / secs - 0.5 * (o.g || 0) * secs, 0, o);
  if (s) { s.toX = toX; s.toY = toY; s.secs = secs; }
  return s;
}
// Where he will be in secs if he runs on, k of the way (1: all of it), and the ground there or under him.
function fireLead(secs, k) { return P.x + P.w * 0.5 + Math.max(-440, Math.min(440, P.vx)) * secs * k; }
// Along the ground (he jumps) or at the height of his head (he lies down): dir -1 or 1.
function fireFlat(x, y, dir, speed, o) { return shotFire(x, y, dir * speed, 0, 0, o); }
// Straight at where he is now.
function fireAim(x, y, speed, o) { var dx = P.x + P.w * 0.5 - x, dy = P.y + P.h * 0.45 - y, d = Math.max(1, Math.sqrt(dx * dx + dy * dy)); return shotFire(x, y, dx / d * speed, dy / d * speed, 0, o); }
// The mark where a lob comes down, closing in. A shot's draw() calls it first.
function fireMark(s, cx, cy) {
  if (s.sent || s.toY === undefined || s.age > s.secs) return;
  var x = Math.round(s.toX - cx), y = Math.round(s.toY - cy), r = Math.round(9 + 16 * (1 - s.age / s.secs)), i, d;
  for (i = 0; i < 2; i++) {
    d = i ? 1 : -1;
    bx.fillStyle = '#15111c'; bx.fillRect(x + d * r - 8, y - 13, 16, 13);
    bx.fillStyle = '#ffcf3f'; bx.fillRect(x + d * r - (i ? -2 : 6), y - 11, 4, 9); bx.fillRect(x + d * r - 6, y - 5, 12, 3);
  }
}

// --- What a kind may lean on -----------------------------------------------

function foeSees(f, range) {
  var px = P.x + P.w * 0.5, py = P.y + P.h * 0.5;
  var ex = f.x + f.w * 0.5, ey = f.y + f.h * 0.35;
  var dx = px - ex, dy = py - ey;
  if (Math.abs(dx) > range) return false;
  if (Math.abs(dy) > range * 0.7) return false;
  if (dx * f.facing < 0 && Math.abs(dx) > TS * 3) return false;
  return hasLineOfSight(ex, ey, px, py);
}

function foeGravity(f, dt, g) {
  f.vy += g * dt;
  if (f.vy > TS * 45) f.vy = TS * 45;
  f.grounded = surfaceMove(f, dt);                      // moveEntity, and whatever moves (things.js)
  if (f.grounded && !f.wasGrounded) {
    f.landT = 0.11;
    puff(f.x + f.w * 0.5, f.y + f.h, 0, -40, 3);
  }
}

// THE WIND-UP, the same for every attack in the game: its outline lights up and
// beats faster until it goes. Call it every step while winding up; it is true
// until the time is up and false once, which is the moment to attack:
//
//   if (f.s0 === 1) { f.vx = 0; if (!foeTell(f, f.num.tell)) { f.s0 = 2; throwIt(f); } }
//
// Stop calling it (a bounce on the head does that) and the next call starts over.
var FoeDt = 1 / 60;                      // how much time this step is to an enemy: less while the Slow Clock runs
function foeTell(f, secs) {
  if (f.age - f.tellAge > 1 || f.tellT <= 0) { f.tellT = f.tellDur = secs; foeSound(f, f.def.boss ? 'bossTell' : 'foeTell'); }
  f.tellAge = f.age;
  f.tellT -= FoeDt;
  if (f.tellT > 0.0001) return true;
  f.tellT = 0; f.tellAge = -9;
  return false;
}
// For the renderer: 0 when it is not winding up, else how far along, up to 1.
function foeTelling(f) {
  return f.alive && f.tellT > 0 && f.age - f.tellAge <= 1 ? 1 - f.tellT / f.tellDur + 0.001 : 0;
}

function foeOuch(f) { return f.hurtT > 0 || f.stunT > 0; }

// A lid, a shield, a tray: takes the hit if it came from the front.
function foeShielded(f, dirX) {
  if (f.shield <= 0 || dirX === 0 || dirX !== -f.facing) return false;
  f.shield -= 1;
  f.hurtT = TUNE.foeHurt;
  return true;
}

// Something called into a fight. Takes the place of one of that kind that is
// already down before using a fresh slot. Born awake, and marked, so it goes
// when the fight does (arenaReopen, foesRespawned) and never comes back on its own.
function foeSummon(owner, kind, tx, ty, face, v) {
  var s = null, i, d;
  for (i = 0; i < Foes.n && !s; i++) { d = Foes.a[i]; if (d.kind === kind && !d.alive && d.dieT <= 0 && !foeOwed(d)) s = d; }
  if (!s && Foes.n < FOE_MAX) s = Foes.a[Foes.n++];
  for (i = 0; i < Foes.n && !s; i++) { d = Foes.a[i]; if (!d.alive && !d.def.boss && !foeOwed(d)) s = d; }
  if (!s) return null;
  foePlace(s, { kind: kind, tx: tx, ty: ty, face: face, v: v });
  s.seen = true; s.forgetT = TUNE.dogForget; s.awake = true; s.summoned = true;
  puff(s.x + s.w * 0.5, s.y + s.h * 0.4, 0, -120, 8, s.def.col || PAL.dogBody);
  return s;
}
// The level's own, beaten, and due back at the next checkpoint: not a free slot.
function foeOwed(f) { return !World.respawnFoes && !f.summoned; }

// How many of a kind are up, so a boss can stop calling for more.
function foesUp(kind) {
  var c = 0;
  for (var i = 0; i < Foes.n; i++) if (Foes.a[i].alive && Foes.a[i].kind === kind) c++;
  return c;
}

// The street empties: everything he called, and everything else still up, goes
// with him. Evrtek, 2026-09-22: "When the boss is defeated all the enemies on
// screen should disappear." Not kills - nothing scored, nothing tallied.
function foesClear() {
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (f.def.boss || !f.alive) continue;
    f.alive = false; f.deadT = 0;
    puff(f.x + f.w * 0.5, f.y + f.h * 0.5, 0, -100, 8, PAL.itemGlow);
  }
  Shots.n = 0;
}

// --- Bosses ----------------------------------------------------------------
// Any kind with boss: true. Scenery until his arena seals (world.js sets s1),
// then a fight of `phases` rounds. Beating the last boss standing ends the
// level; if the level also has a pickup, it opens the room and the pickup ends
// it instead.

function bossesUp() {
  for (var i = 0; i < Foes.n; i++) if (Foes.a[i].def.boss && Foes.a[i].alive && Foes.a[i].s1) return true;
  return false;
}

function bossWake(f) {
  f.s1 = 1;
  f.awake = true;
  f.gapT = foeGap(f);
  if (f.def.enter) f.def.enter(f);
  if (typeof bossTagStart === 'function') bossTagStart(f);           // his name, on the picture (js/render.js)
}

function bossBeaten() {
  foesClear();
  if (World.pickup || thingsExit()) {                    // a truck to walk to, or a door that ends the level (things.js)
    // From the second world on he falls to the long fanfare here too, and the level's tune comes back behind it. Before bossDone, by which
    // musicVictoryName knows at the truck that it has been heard. (Behind the door of world 10 it is still to come.)
    if (World.pickup && typeof musicWorld === 'function' && musicWorld() > 1) { musicStop(); musicSting('victory'); }
    World.bossDone = true;
    arenaOpen();
    musicPlay(typeof flowTrack === 'function' ? flowTrack(false) : 'level');
    return;
  }
  musicStop();                                           // the field clears; the truck comes back
  if (typeof musicSting === 'function') musicSting('victory');
  stageFinish();
}

// He stands down but KEEPS HIS WOUNDS: back on his mark, inert, at the health
// and the phase the last attempt left him. Evrtek, 2026-09-22: "he should keep
// his health and phase between attempts. Otherwise the player is waaay too
// punished for the failed attempt. Especially since any powerups they had are
// gone." The pause runs again on the next wake, so walking back in is not
// walking into a throw.
function bossStandDown(f) {
  if (f.def.standDown) { f.def.standDown(f); return; }
  var hp = f.hp, ph = f.phase;
  foeRevive(f);
  f.phase = ph; f.maxHp = Math.max(1, foeMaxHp(f.kind, f.v, ph)); f.hp = hp; f.awake = true;
}

// ---------------------------------------------------------------------------
// THE SIX OF WORLD 1. Their numbers are in TUNE rather than in `num`, because
// they were tuned from the panel; a new kind keeps its own in `num`.
// ---------------------------------------------------------------------------

// --- The dog: chases on sight, and leaps -----------------------------------

function stepDog(f, dt) {
  var was = f.seen;
  if (foeSees(f, TUNE.dogSight)) { f.seen = true; f.forgetT = TUNE.dogForget; }
  else if (f.seen) { f.forgetT -= dt; if (f.forgetT <= 0) f.seen = false; }

  // ITS VOICE (0.10.0, Evrtek: "the enemies don't make any noise"). A bark
  // the moment it notices you, and again every two or three seconds while it
  // chases; a snarl and a snap on a leap from close enough to land on you,
  // which is the one to jump at. vt is the timer for both, so a dog at your
  // heels snaps at most every second and barks between.
  if (f.vt > 0) f.vt -= dt;
  if (f.seen && !was) { foeSound(f, 'dogBark'); f.vt = 2 + Math.random(); }

  if (f.grounded) {
    f.vx = 0;
    if (f.seen && f.hurtT <= 0) {
      f.t0 -= dt;
      if (f.t0 <= 0) {
        var dir = (P.x + P.w * 0.5) > (f.x + f.w * 0.5) ? 1 : -1;
        f.facing = dir;
        // With a leash it guards its own patch: at the end of it, it stands and barks after him.
        if (f.leash && (f.x - f.homeX) * dir > f.leash - TS * 3.5) { f.t0 = 0.3; if (f.vt <= 0) { foeSound(f, 'dogBark'); f.vt = 2 + Math.random(); } foeGravity(f, dt, TUNE.dogGravity); return; }
        f.vx = dir * TUNE.dogSpeed;
        f.vy = -TUNE.dogLeap;
        f.t0 = TUNE.dogPause;
        if (Math.abs((P.x + P.w * 0.5) - (f.x + f.w * 0.5)) < TS * 4 && f.vt <= 1.1) {
          foeSound(f, 'dogSnap'); f.vt = 2;
        } else if (f.vt <= 0) { foeSound(f, 'dogBark'); f.vt = 2 + Math.random(); }
      }
    } else {
      f.t0 = TUNE.dogPause * 0.5;
    }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}

var FOE_DOG = foeKind({
  id: 'dog', name: 'DOG', col: '#9a7550',
  size: function (f) { f.w = Math.max(TS * 0.5, TUNE.dogW | 0); f.h = Math.max(TS * 0.375, TUNE.dogH | 0); },
  hp: function () { return TUNE.dogHp; }, touch: function () { return TUNE.dogTouch; },
  step: stepDog,
  anim: function (f) {
    return foeOuch(f) ? 'dog.hurt' : !f.grounded ? 'dog.leap'
      : (f.seen && f.t0 < 0.08) ? 'dog.coil' : f.landT > 0 ? 'dog.land' : 'dog.idle';
  },
  draw: function (f, cx, cy) { drawDog(f, cx, cy); }
});

// --- The mailbox bot: swallow, chew, spit ----------------------------------
// s0: 0 shut and invulnerable, 1 chewing and open, 2 recovering and open.

function stepBox(f, dt) {
  // It walks. Slowly, and only when it has seen you — a mailbox on legs closing
  // the distance while you work out its timing is the whole of the pressure.
  var openNow = f.s0 !== 0;
  if (foeSees(f, TUNE.boxSight)) { f.seen = true; f.forgetT = TUNE.dogForget; }
  else if (f.seen) { f.forgetT -= dt; if (f.forgetT <= 0) f.seen = false; }

  if (f.seen && !openNow && f.hurtT <= 0) {
    var dir = (P.x + P.w * 0.5) > (f.x + f.w * 0.5) ? 1 : -1;
    f.facing = dir;
    f.vx = f.leash && (f.x - f.homeX) * dir > f.leash ? 0 : dir * TUNE.boxSpeed;      // with a leash it guards its own patch, as the dog does
    f.t1 += dt;                        // the waddle, for the legs to read from
  } else {
    f.vx = 0;                          // it plants itself to chew
  }
  f.t0 -= dt;
  // CHEWING, out loud: a chomp every 0.3 s while the mouth is open (hit it
  // now), then the windup a third of a second before the spit (move).
  if (f.s0 === 1) {
    if (f.vt > 0) f.vt -= dt;
    if (f.t0 > 0.34) { if (f.vt <= 0) { foeSound(f, 'boxChomp'); f.vt = 0.3; } }
    else if (!f.vs) { f.vs = 1; foeSound(f, 'boxWindup'); }
  }
  if (f.s0 === 1 && f.t0 <= 0) {
    // Spit it back, hard, at wherever he is standing now.
    var ex = f.x + f.w * 0.5, ey = f.y + f.h * 0.265;
    var dx = (P.x + P.w * 0.5) - ex, dy = (P.y + P.h * 0.4) - ey;
    var d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    f.facing = dx >= 0 ? 1 : -1;
    shotFire(ex + f.facing * f.w * 0.45, ey, dx / d * TUNE.boxSpit, dy / d * TUNE.boxSpit, 0);
    f.s0 = 2;
    f.t0 = TUNE.boxRecover;
    f.vs = 0;
    foeSound(f, 'boxSpit');
  } else if (f.s0 === 2 && f.t0 <= 0) {
    f.s0 = 0;
  }
  foeGravity(f, dt, TUNE.dogGravity);
}

var FOE_BOX = foeKind({
  id: 'box', name: 'MAILBOX BOT', w: 1.25, h: 2.125, heavy: true, col: '#4b7fb5',
  hp: function () { return TUNE.boxHp; }, touch: function () { return TUNE.boxTouch; },
  step: stepBox,
  // Shut, it just eats things: a letter opens the mouth, a blast blows it open.
  hit: function (f, how) {
    if (f.s0 !== 0) return;
    if (how === 'blast') { f.s0 = 1; f.t0 = TUNE.boxChew; return; }
    if (how !== 'mail') return 'block';
    f.s0 = 1;                                    // swallowed: the mouth opens
    f.t0 = TUNE.boxChew;
    f.vt = 0.25; f.vs = 0;                       // the first chomp comes after the gulp
    foeSound(f, 'boxEat');
    puff(f.x + f.w * 0.5, f.y + f.h * 0.29, 0, -60, 5, PAL.mail);
    return 'eat';
  },
  anim: function (f) {
    return foeOuch(f) ? 'boxbot.hurt'
      : f.s0 === 1 ? (f.t0 > TUNE.boxChew - 0.17 ? 'boxbot.eat' : 'boxbot.chew')
      : f.s0 === 2 ? 'boxbot.spit' : Math.abs(f.vx) > 8 ? 'boxbot.walk' : 'boxbot.idle';
  },
  art: 'boxbot',
  draw: function (f, cx, cy) { drawBox(f, cx, cy); }
});

// --- The drone: hovers, dives, and is carrying the reward ------------------
// s0: 0 hovering, 1 diving, 2 climbing back.

function stepDrone(f, dt) {
  var px = P.x + P.w * 0.5, py = P.y + P.h * 0.5;
  var ex = f.x + f.w * 0.5, ey = f.y + f.h * 0.5;

  if (f.s0 === 0) {
    f.t1 += dt;
    // Holds altitude and slides toward him, bobbing: easy to aim at, hard to
    // ignore, and obviously about to do something.
    var wantY = f.homeY + Math.sin(f.t1 * 2.1) * (TS * 0.375);
    f.vy = (wantY - f.y) * 4;
    var dx = px - ex;
    // A DRONE HAS A PATCH, AND IT STAYS ON IT. It used to slide toward the
    // player from anywhere, from frame zero, with nothing to stop it but a wall:
    // measured on 2026-09-21 with the player standing still at the spawn and
    // touching nothing, the drone placed at tile 39 was overhead in under ten
    // seconds, the one from tile 91 joined it by twenty, and he died three times
    // in a minute without pressing a button. Every other drone in the level
    // drifted west until terrain happened to stop it, so not one of the six
    // fought where it had been put.
    //
    // Two rules now. It does not NOTICE him until he is within droneNotice of
    // its home, and it never CHASES further than droneLeash from that home —
    // past the leash it holds the edge of its patch, and when he has gone it
    // goes back. Where a drone is placed means something again.
    var homeC = f.homeX + f.w * 0.5;
    var noticed = Math.abs(px - homeC) < TUNE.droneNotice;
    var leash = f.leash || TUNE.droneLeash;
    var goalX = noticed ? Math.max(homeC - leash, Math.min(homeC + leash, px)) : homeC;
    var gdx = goalX - ex;
    f.facing = (noticed ? dx : gdx) >= 0 ? 1 : -1;
    f.vx = Math.max(-TUNE.droneSpeed, Math.min(TUNE.droneSpeed, gdx * 1.6));
    f.t0 -= dt;
    if (noticed && f.t0 <= 0 && Math.abs(dx) < TUNE.droneRange && py > ey + TS &&
        hasLineOfSight(ex, ey, px, py)) {
      // LOCK first, not the dive. It picks its spot, then holds for a beat so
      // the player can read it and move. Without this it committed the same
      // frame it decided, which is the difference between hard and unfair.
      f.s0 = 3;
      f.t0 = TUNE.droneLock;
      f.s1 = px;                                  // the spot it chose, not where he goes
      f.s2 = P.y + P.h;                           // and how far down his feet were
      f.vy = 0;
      foeSound(f, 'droneLock');                   // the beat is heard as well as seen
    }
  } else if (f.s0 === 3) {
    // The warning beat: stopped, tilted, lit up. It has already chosen where.
    f.t0 -= dt;
    f.vx *= 0.82;
    f.vy = 0;
    if (f.t0 <= 0) {
      f.s0 = 1;
      foeSound(f, 'droneDive');
      // The dive lasts as long as the drop needs, not a fixed 0.7 s: over the
      // culvert his feet are 496 px down and 600 px/s for 0.7 s is 420, so the
      // drone stopped 76 px over his head every time. droneDiveTime is the floor.
      var ddx = f.s1 - (f.x + f.w * 0.5), ddy = f.s2 - (f.y + f.h);
      f.t0 = Math.max(TUNE.droneDiveTime, Math.sqrt(ddx * ddx + ddy * ddy) / TUNE.droneDive + 0.15);
    }
  } else if (f.s0 === 1) {
    f.t0 -= dt;
    // A straight swoop at the spot it chose, at dive speed, so it arrives over
    // him and down at his feet in the same moment; it used to drop at full
    // speed and slide across separately, and reached his level while still
    // beside him when the drop was short and the slide was long. Never less
    // than half its speed downward, so a long slide is still a dive.
    var tdx = f.s1 - ex, tdy = f.s2 - (f.y + f.h), tdd = Math.max(1, Math.sqrt(tdx * tdx + tdy * tdy));
    f.vx = tdx / tdd * TUNE.droneDive;
    f.vy = Math.max(TUNE.droneDive * 0.5, tdy / tdd * TUNE.droneDive);
    // THROUGH any plank between it and the spot it chose. A porch roof, a
    // perch, a belt: measured 2026-09-22, five drones across their patches
    // touched a player standing on the street at 23 of 55 positions, and the
    // rest were a one-way plank between them that the dive obeyed as a floor
    // (Evrtek: "some of the drones don't seem to dive low enough to hit the
    // player"). It stops passing them once it is down at his feet, so the plank
    // he is standing on is still where it lands. Solid tiles still stop it.
    f.dropThrough = (f.y + f.h) < f.s2 - TS * 0.25;
    var there = (f.y + f.h) >= f.s2;
    if (there || f.t0 <= 0 || f.hitY === 1) { f.s0 = 2; f.t0 = TUNE.droneClimb; f.dropThrough = false; }
  } else {
    // THE CLIMB. It has to FLY home, not be put there.
    //
    // Evrtek, 2026-09-20: "the drones on their flight back up teleport part of
    // the way up". They did, and it was every dive rather than a rare case.
    // This branch used to end on `f.t0 <= 0 || f.y <= f.homeY` and then run
    // `f.y = Math.min(f.y, f.homeY + TS * 0.25)` — which reads as a clamp and
    // behaves as a teleport whenever the timer won the race.
    //
    // The timer always won. A dive drops it 352 px in 0.7 s; the climb ran at
    // hover speed x 1.2, which is 168 px/s, and got 151 px of that back inside
    // its 0.9 s window. The clamp silently covered the remaining 198 px in a
    // single frame, every cycle, against a normal climb frame of 2.8 px.
    //
    // So: a climb speed that can actually cover a dive, arrival ends the climb,
    // and the timer is only a safety — out of time and still low, it hands over
    // to the hover, whose own lerp flies it the rest of the way. Nothing here
    // moves it anywhere it did not travel.
    f.t0 -= dt;
    f.vy = -TUNE.droneClimbSpeed;
    f.vx *= 0.9;
    if (f.y <= f.homeY) {
      f.s0 = 0;
      f.t0 = TUNE.droneRest;
      f.y = f.homeY;                  // one frame of overshoot, not a jump home
    } else if (f.t0 <= 0) {
      f.s0 = 0;
      f.t0 = TUNE.droneRest;          // the hover takes it from wherever it got to
    }
  }
  // It flies: no gravity, but it still stops on walls.
  moveEntity(f, f.vx * dt, f.vy * dt);
  f.grounded = f.hitY === 1;
}

var FOE_DRONE = foeKind({
  id: 'drone', name: 'DRONE', w: 1.375, h: 0.875, flies: true, col: '#6a7686',
  hp: function () { return TUNE.droneHp; }, touch: function () { return TUNE.droneTouch; },
  step: stepDrone,
  anim: function (f) {
    return foeOuch(f) ? 'drone.hurt' : f.s0 === 3 ? 'drone.lock' : f.s0 === 1 ? 'drone.dive'
      : f.s0 === 2 ? 'drone.climb' : 'drone.hover';
  },
  draw: function (f, cx, cy) { drawDrone(f, cx, cy); }
});

// --- The gnome: scenery, until it is not ------------------------------------
// s0: 0 dormant, 1 waking, 2 awake.

function gnomeWake(f) {
  if (f.s0 !== 0) return;
  f.s0 = 1;
  f.t0 = TUNE.gnomeWake;
  f.seen = true;
  puff(f.x + f.w * 0.5, f.y + f.h * 0.5, 0, -120, 8, PAL.gnomeHat);
  foeSound(f, 'gnomeWake');                       // stone on stone: the statue is not a statue
}

function stepGnome(f, dt) {
  var dx = (P.x + P.w * 0.5) - (f.x + f.w * 0.5);
  if (f.s0 === 0) {
    f.vx = 0;
    // Proximity, not sight. The joke only works if it does not watch you coming.
    if (Math.abs(dx) < TUNE.gnomeTrigger && Math.abs(P.y - f.y) < TS * 5) gnomeWake(f);
  } else if (f.s0 === 1) {
    f.vx = 0;
    f.t0 -= dt;                                    // a beat of shuddering: fair warning
    if (f.t0 <= 0) { f.s0 = 2; foeSound(f, 'gnomeGo'); }
  } else {
    f.facing = dx >= 0 ? 1 : -1;
    f.vx = f.facing * TUNE.gnomeSpeed;
    if (f.hitX !== 0 && f.grounded) { f.vy = -TUNE.gnomeHop; foeSound(f, 'gnomeHop'); }   // it will not be walled in
  }
  foeGravity(f, dt, TUNE.dogGravity);
}

var FOE_GNOME = foeKind({
  id: 'gnome', name: 'GNOME', w: 1, h: 1.375, col: '#d64b4b',
  hp: function () { return TUNE.gnomeHp; }, touch: function () { return TUNE.gnomeTouch; },
  step: stepGnome,
  untouchable: function (f) { return f.s0 === 0; },      // a statue is a statue
  blastWakes: true,
  hit: function (f) { if (f.s0 === 0) gnomeWake(f); },   // hitting a statue wakes it
  anim: function (f) {
    return f.s0 === 0 ? 'gnome.statue' : f.s0 === 1 ? 'gnome.wake'
      : foeOuch(f) ? 'gnome.hurt' : !f.grounded ? 'gnome.hop' : 'gnome.walk';
  },
  draw: function (f, cx, cy) { drawGnome(f, cx, cy); }
});

// --- The trash panda: takes a lid, then holds a line ------------------------
// s0: 0 heading for a bin, 1 patrolling, 2 lunging.

function nearestBin(f) {
  var best = null, bd = 1e9;
  for (var i = 0; i < World.bins.length; i++) {
    var b = World.bins[i];
    if (!b.lid) continue;
    var d = Math.abs(b.tx * TS - f.x);
    if (d < bd) { bd = d; best = b; }
  }
  return bd < TUNE.pandaBinRange ? best : null;
}

var PANDA_GRAB = 0.24;       // three painted frames of him lifting the lid (the fourth is a bin and no panda)
function stepPanda(f, dt) {
  var px = P.x + P.w * 0.5, ex = f.x + f.w * 0.5;

  if (f.s0 === 0) {
    var bin = nearestBin(f);
    if (!bin) { f.s0 = 1; f.t0 = TUNE.pandaLungeEvery; }
    else {
      var bx2 = bin.tx * TS + TS * 0.5;
      f.facing = bx2 >= ex ? 1 : -1;
      f.vx = f.facing * TUNE.pandaSpeed;
      if (Math.abs(bx2 - ex) < TS) {
        bin.lid = false;
        f.shield = TUNE.pandaShield | 0;
        f.homeX = f.x;                             // it patrols from where it armed
        f.s0 = 3; f.t0 = PANDA_GRAB; f.vx = 0;     // and stops to do it: that is the joke of him
        puff(bx2, bin.ty * TS - TS * 0.375, 0, -160, 8, PAL.lid);
        sfx('pandaLid', bx2, bin.ty * TS - TS * 0.375);   // the clank of a bin lid, from the bin
      }
    }
  } else if (f.s0 === 1) {
    // Back and forth, always facing the way it walks — which is what makes
    // getting behind it a manoeuvre rather than a coin flip.
    if (f.x < f.homeX - TUNE.pandaRange) f.facing = 1;
    else if (f.x > f.homeX + TUNE.pandaRange) f.facing = -1;
    if (f.hitX !== 0) f.facing = -f.facing;
    f.vx = f.facing * TUNE.pandaSpeed;
    f.t0 -= dt;
    if (f.t0 <= 0 && Math.abs(px - ex) < TUNE.pandaLungeRange) {
      f.facing = px >= ex ? 1 : -1;
      f.s0 = 2;
      f.t0 = TUNE.pandaLungeTime;
      foeSound(f, 'pandaChitter');
    }
  } else if (f.s0 === 3) {
    f.vx = 0;
    f.t0 -= dt;
    if (f.t0 <= 0) { f.s0 = 1; f.t0 = TUNE.pandaLungeEvery; }
  } else {
    f.t0 -= dt;
    f.vx = f.facing * TUNE.pandaLungeSpeed;
    if (f.t0 <= 0) { f.s0 = 1; f.t0 = TUNE.pandaLungeEvery; }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}

var FOE_PANDA = foeKind({
  id: 'panda', name: 'TRASH PANDA', w: 1.5, h: 1.25, col: '#79838f',
  hp: function () { return TUNE.pandaHp; }, touch: function () { return TUNE.pandaTouch; },
  score: function () { return TUNE.scoreDog * 2; },
  step: stepPanda,
  hit: function (f, how, dirX) { if (foeShielded(f, dirX)) return 'block'; },   // the lid took it
  anim: function (f) {
    return foeOuch(f) ? (f.shield > 0 ? 'panda.lidHit' : 'panda.hurt')
      : f.s0 === 0 ? 'panda.walk' : f.s0 === 3 ? 'panda.grab' : f.s0 === 2 ? 'panda.lunge' : 'panda.patrol';
  },
  // The frames of him lifting the lid have a small bin of their own in them, so
  // for that quarter second the street's bin is drawn again, over it.
  paint: function (f, cx, cy) {
    if (f.s0 !== 3 || !sprDrawAnim(bx, f.anim, Math.round(f.x - cx) + f.w * 0.5 + f.facing * 10, Math.round(f.y - cy) + f.h, f.facing < 0, f.def.pal)) return false;
    drawBins(cx, cy);
    return true;
  },
  draw: function (f, cx, cy) { drawPanda(f, cx, cy); }
});

// --- The old six in other clothes --------------------------------------------
// Six forms of the kinds above for later worlds (the husky and the frost drone are in js/worlds/w06-foes.js, the archive
// box in w08-foes.js, the storm drone in w09-foes.js, the brass panda in w10-foes.js). Each has one habit of its own, and the later worlds' manners: a
// wind-up of 0.8 s through foeTell, the act, and then a moment when it is open and shows it. Their numbers are in `num`.

// Is there something to stand on this far in front of its toes, no more than two tiles down?
function foeFooting(f, ahead) {
  var x = f.x + f.w * 0.5 + f.facing * (f.w * 0.5 + ahead), foot = f.y + f.h, tx = Math.floor(x / TS), ty = Math.floor((foot + 2) / TS), k;
  for (k = 0; k < 3; k++) { var v = tileAt(tx, ty + k); if (isBlocking(v) || v === ONEWAY) return true; }
  return surfaceBelow(x, foot - 4, TS * 2) >= 0;
}
function foeFace(f) { f.facing = P.x + P.w * 0.5 >= f.x + f.w * 0.5 ? 1 : -1; }

// MARKET DOG: has somebody's sausages. Head down, three quick leaps the way it was looking, and then it has to have a bite.
// s0: 0 sitting, 1 winding up, 2 leaping, 3 eating.
function stepMarketDog(f, dt) {
  var n = f.num;
  if (f.vt > 0) f.vt -= dt;
  if (f.s0 === 0) {
    f.vx = 0; f.t0 -= dt;
    if (f.grounded && f.t0 <= 0 && f.hurtT <= 0 && foeSees(f, n.see)) { if (!f.seen) foeSound(f, 'dogBark'); f.seen = true; f.s0 = 1; foeFace(f); }
    else if (f.grounded && f.seen && f.t0 <= 0 && Math.abs(P.x - f.x) < n.see * 1.3) foeFace(f);
  } else if (f.s0 === 1) {
    if (f.grounded) f.vx = 0;
    if (!foeTell(f, n.tell)) { f.s0 = 2; f.n0 = 0; f.t0 = 0; }
  } else if (f.s0 === 2) {
    if (f.hitX === f.facing) f.n0 = 99;
    if (f.grounded) {
      f.vx = 0; f.t0 -= dt;
      if (f.t0 <= 0) {
        if (f.n0 >= n.leaps || !foeFooting(f, TS * 3.2)) { f.s0 = 3; f.t1 = n.rest; f.vt = 0.25; }
        else { f.n0++; f.t0 = n.gap; f.vx = f.facing * n.speed; f.vy = -n.up; foeSound(f, f.n0 === 1 ? 'dogSnap' : 'dogBark'); fxDust(f.x + f.w * 0.5, f.y + f.h, -f.facing, 3); }
      }
    }
  } else {
    if (f.grounded) f.vx = 0;
    f.t1 -= dt;
    if (f.vt <= 0) { f.vt = 0.3; foeSound(f, 'w01.nibble'); fxChips(f.x + f.w * 0.5 + f.facing * 18, f.y + f.h - 14, 2, '#d85c54'); }
    if (f.t1 <= 0) { f.s0 = 0; f.t0 = 0.25; }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
// The string of sausages, from its teeth: out behind it when it leaps, in a heap in front of it when it eats.
function drawSausages(f, x, foot) {
  var d = f.facing, c = f.anim ? f.anim.clip : '', i, sx, sy, left = 4;
  var mx = x + d * (c === 'dog.leap' ? 29 : c === 'dog.coil' ? 26 : c === 'dog.land' ? 21 : 19), my = foot - (c === 'dog.leap' ? 23 : c === 'dog.coil' ? 22 : c === 'dog.land' ? 18 : 31);
  if (f.s0 === 3) left = 1 + Math.ceil(3 * Math.max(0, f.t1 / f.num.rest));
  for (i = left - 1; i >= 0; i--) {
    if (c === 'dog.leap') { sx = mx - d * (2 + i * 12); sy = my + 4 + Math.round(Math.sin(f.age * 0.5 + i) * 3) + i; }
    else if (f.s0 === 3) { sx = mx + d * (i < 1 ? 0 : 4 + (i - 1) * 11); sy = i < 1 ? my + 9 + (Math.floor(f.age / 6) & 1) * 2 : foot - 5; }
    else { sx = mx + d * (3 - (i & 1) * 4) + Math.round(Math.sin(f.age * (f.s0 === 1 ? 0.7 : 0.12) + i) * (f.s0 === 1 ? 2 : 1)); sy = Math.min(foot - 4, my + 6 + i * 9); }
    var flat = c === 'dog.leap' || (f.s0 === 3 && i > 0), w = flat ? 12 : 8, h = flat ? 8 : 11;
    bx.fillStyle = '#3c1420'; bx.fillRect(sx - (w >> 1), sy - (h >> 1) + 1, w, h - 2); bx.fillRect(sx - (w >> 1) + 1, sy - (h >> 1), w - 2, h);
    bx.fillStyle = '#c8443c'; bx.fillRect(sx - (w >> 1) + 1, sy - (h >> 1) + 1, w - 2, h - 2);
    bx.fillStyle = '#f08c70'; bx.fillRect(sx - (w >> 1) + 2, sy - (h >> 1) + 2, flat ? w - 5 : 2, flat ? 2 : h - 5);
  }
}
foeVariant(FOE_DOG, 'market', {
  name: 'MARKET DOG', hp: 3, touch: 15, pal: { '#9a6133': '#c8a064' }, col: '#c8443c',
  num: { tell: 0.8, leaps: 3, speed: 480, up: 400, gap: 0.09, rest: 1.1, see: 400 },
  step: stepMarketDog,
  hit: function (f, how) {
    if (how === 'stomp') { if (f.s0 === 1 || f.s0 === 2) { f.s0 = 3; f.t1 = f.num.rest; } return; }
    fxChips(f.x + f.w * 0.5, f.y + 14, 3, '#c8443c');
    if (f.s0 === 0) { f.seen = true; foeFace(f); }
  },
  anim: function (f) {
    if (foeOuch(f)) return 'dog.hurt';
    if (!f.grounded) return 'dog.leap';
    if (f.s0 === 1) { f.rate = 0.1875 / f.num.tell; return 'dog.coil'; }
    return f.s0 === 2 || (f.s0 === 3 && f.t1 > f.num.rest - 0.1) ? 'dog.land' : 'dog.idle';
  },
  paint: function (f, cx, cy) {
    var x = Math.round(f.x - cx) + f.w * 0.5, foot = Math.round(f.y - cy) + f.h, back = f.s0 === 1 ? Math.round(foeTelling(f) * 6) : 0;
    if (!sprDrawAnim(bx, f.anim, x - f.facing * back, foot, f.facing < 0, f.def.pal)) f.def.draw(f, cx, cy);
    if (f.alive) drawSausages(f, x - f.facing * back, foot);
    return true;
  }
});

// STALL GNOME and MOSSY GNOME: a statue wakes (0.8 s of shaking), runs, and is out of breath.
//   stall   stands among pots with one over its head. It cannot see: it runs straight, wherever it faced. The first letter
//           breaks the pot and makes it dizzy; from then on it sees, and runs AFTER him.
//   mossy   when it has its breath back it takes root and is a stone again. Letters go past a stone: hit it on the run.
// s0: 0 stone, 1 waking, 2 running, 3 out of breath. shield: the pot.
function stepGardenGnome(f, dt) {
  var n = f.num, dx = P.x + P.w * 0.5 - f.x - f.w * 0.5;
  if (f.t1 > 0) f.t1 -= dt;
  if (f.s0 === 0) {
    f.vx = 0;
    if (f.t1 <= 0 && Math.abs(dx) < n.near && Math.abs(P.y - f.y) < TS * 5) gardenWake(f);
  } else if (f.s0 === 1) {
    if (f.grounded) f.vx = 0;
    if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = n.run; if (!f.shield) foeFace(f); foeSound(f, 'gnomeGo'); }
  } else if (f.s0 === 2) {
    f.t0 -= dt;
    if (!f.shield && f.grounded && Math.abs(dx) > TS * 0.5) foeFace(f);
    f.vx = approach(f.vx, f.facing * n.speed, 1600 * dt);
    if (f.hitX !== 0 && f.grounded) {
      if (f.shield) { f.t0 = 0; f.vx = -f.facing * 90; f.vy = -160; foeSound(f, 'lidBlock'); fxStar(f.x + f.w * 0.5 + f.facing * 14, f.y + 8, 4); }
      else { f.vy = -TUNE.gnomeHop; foeSound(f, 'gnomeHop'); }
    }
    if (f.grounded && f.age % 14 === 0) fxDust(f.x + f.w * 0.5, f.y + f.h, -f.facing, 1);
    if (f.t0 <= 0 || (f.grounded && !foeFooting(f, 6))) { f.s0 = 3; f.t0 = n.rest; }
  } else {
    f.t0 -= dt;
    if (f.grounded) f.vx = approach(f.vx, 0, 1400 * dt);
    if (f.t0 <= 0) {
      if (n.root) { f.s0 = 0; f.t1 = n.root; f.seen = false; foeSound(f, 'w01.leaves'); fxChips(f.x + f.w * 0.5, f.y + f.h - 10, 6, '#7a9a3a'); }
      else if (Math.abs(dx) < TS * 16) { f.s0 = 1; foeFace(f); }
      else f.t0 = 0.2;
    }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
function gardenWake(f) {
  if (f.s0 !== 0) return;
  f.s0 = 1; f.seen = true; foeFace(f);
  foeSound(f, 'gnomeWake'); puff(f.x + f.w * 0.5, f.y + f.h * 0.5, 0, -120, 6, f.def.col);
}
function gardenHit(f, how) {
  if (f.s0 === 0 && how !== 'stomp') gardenWake(f);
  if (!f.shield) return;
  f.shield = 0;
  foeSound(f, 'w01.pot'); fxChips(f.x + f.w * 0.5, f.y - 4, 10, '#c8784c');
  if (how === 'blast') return;
  f.stunT = f.num.dizzy; f.vx = 0; f.s0 = 3; f.t0 = 0.1;
  return how === 'stomp' ? undefined : 'block';
}
function gardenAnim(f) {
  if (f.s0 === 0) return 'gnome.statue';
  if (foeOuch(f)) return 'gnome.hurt';
  if (f.s0 === 1) { f.rate = 0.2857 / f.num.tell; return 'gnome.wake'; }
  return f.s0 === 3 && f.grounded ? 'gnome.hop' : !f.grounded ? 'gnome.hop' : 'gnome.walk';
}
// Upside down on its hat; its picture is its own, so it goes on any gnome.
function drawGnomePot(f, x, foot) {
  var y = foot - f.h - 14, wob = f.s0 === 1 ? ((f.age >> 1) & 1) * 2 - 1 : f.s0 === 2 ? (f.age >> 2) & 1 : 0;
  x += wob;
  bx.fillStyle = '#2c1c26'; bx.fillRect(x - 12, y, 24, 24); bx.fillRect(x - 17, y + 22, 34, 11); bx.fillRect(x - 14, y + 6, 28, 18);
  bx.fillStyle = '#b8663c'; bx.fillRect(x - 10, y + 2, 20, 20); bx.fillRect(x - 12, y + 10, 24, 12); bx.fillRect(x - 15, y + 24, 30, 7);
  bx.fillStyle = '#e09a68'; bx.fillRect(x - 10, y + 2, 5, 20); bx.fillRect(x - 15, y + 24, 30, 2); bx.fillRect(x - 15, y + 24, 6, 7);
  bx.fillStyle = '#7c3c2c'; bx.fillRect(x + 5, y + 4, 5, 18); bx.fillRect(x + 9, y + 26, 6, 5);
  bx.fillStyle = '#f0e0c0'; for (var i = 0; i < 4; i++) { bx.fillRect(x - 9 + i * 6, y + 12 + (i & 1) * 3, 3, 3); }
  bx.fillStyle = '#2c1c26'; bx.fillRect(x - 3, y, 6, 3);
}
function paintGardenGnome(f, cx, cy) {
  var x = Math.round(f.x - cx) + f.w * 0.5, foot = Math.round(f.y - cy) + f.h, moss = f.num.root > 0, i;
  if (f.s0 === 1) x += ((f.age >> 1) & 1) * 2 - 1;
  // Taking root again is the waking run backwards.
  if (moss && f.s0 === 3 && f.t0 < 0.3 && f.stunT <= 0) { if (!sprDraw(bx, 'gnome.wake', Math.min(3, Math.floor(f.t0 * 12)), x, foot, f.facing < 0, f.def.pal)) return false; }
  else if (!sprDrawAnim(bx, f.anim, x, foot, f.facing < 0, f.def.pal)) f.def.draw(f, cx, cy);
  if (!f.alive) return true;
  if (f.shield) drawGnomePot(f, x, foot);
  if (moss) {                                               // a cushion of moss round its feet, and a daisy on its hat
    if (f.s0 === 0 || (f.s0 === 3 && f.t0 < 0.3)) for (i = -2; i < 3; i++) { bx.fillStyle = i & 1 ? '#4c6c30' : '#5c8038'; bx.fillRect(x + i * 7 - 5, foot - 7 - (i & 1) * 3, 11, 7 + (i & 1) * 3); bx.fillStyle = '#a2c858'; bx.fillRect(x + i * 7 - 3, foot - 8 - (i & 1) * 3, 4, 2); }
    bx.fillStyle = '#fff8e0'; bx.fillRect(x - 7, foot - 36, 6, 2); bx.fillRect(x - 5, foot - 38, 2, 6); bx.fillStyle = '#f0b840'; bx.fillRect(x - 5, foot - 36, 2, 2);
  }
  if (f.s0 === 3 && f.stunT <= 0 && f.t0 > 0.3) {            // out of breath, for anyone to see
    var k = f.age % 20; bx.fillStyle = 'rgba(255,255,255,0.8)'; bx.fillRect(x + f.facing * (14 + (k >> 2)), foot - 26 - (k >> 2), 5, 4); bx.fillRect(x + f.facing * (20 + (k >> 2)), foot - 31 - (k >> 2), 3, 3);
  }
  return true;
}
foeVariant(FOE_GNOME, 'stall', {
  name: 'STALL GNOME', hp: 2, touch: 15, pal: { '#757a86': '#b0704c', '#e25143': '#3c9088', '#255ca6': '#8c5a34' }, col: '#c8784c',
  num: { tell: 0.8, run: 1.5, speed: 230, rest: 0.9, near: 170, dizzy: 1, root: 0 },
  revive: function (f) { f.shield = 1; }, step: stepGardenGnome, hit: gardenHit, anim: gardenAnim, paint: paintGardenGnome
});
foeVariant(FOE_GNOME, 'moss', {
  name: 'MOSSY GNOME', hp: 3, touch: 15, pal: { '#757a86': '#64803e', '#e25143': '#8a9a34', '#255ca6': '#4c6a58' }, col: '#7a9a3a',
  num: { tell: 0.8, run: 1.7, speed: 200, rest: 1.0, near: 150, dizzy: 1, root: 0.9 },
  step: stepGardenGnome, hit: gardenHit, anim: gardenAnim, paint: paintGardenGnome
});

// STOWAWAY: a dinner tray that never wears out instead of a bin's lid. After every rush the tray is on the floor.
// It has a dinner on it, and it stops to eat: that is the moment, from any side.
// s0: 1 patrol, 4 winding up, 2 rushing, 3 the tray is down. shield: 1 while it is up.
function stepTrayPanda(f, dt) {
  var n = f.num, dx = P.x + P.w * 0.5 - f.x - f.w * 0.5;
  if (f.s0 === 1) {
    if (f.grounded) {
      if (f.x < f.homeX - n.range) f.facing = 1; else if (f.x > f.homeX + n.range) f.facing = -1;
      if (f.hitX !== 0 || !foeFooting(f, 8)) f.facing = -f.facing;
      // Toe to toe it stops and glares: it hurts with a rush he has seen coming, not by strolling into him.
      f.vx = dx * f.facing > 0 && Math.abs(dx) < n.stop && Math.abs(P.y + P.h - f.y - f.h) < TS * 2 ? 0 : f.facing * n.speed;
    }
    f.t0 -= dt;
    if (f.t0 <= 0 && f.grounded && Math.abs(dx) < n.reach && Math.abs(P.y + P.h - f.y - f.h) < TS * 2.5 && hasLineOfSight(f.x + f.w * 0.5, f.y + 8, P.x + P.w * 0.5, P.y + P.h * 0.5)) {
      f.s0 = 4; foeFace(f); foeSound(f, 'pandaChitter');
    }
  } else if (f.s0 === 4) {
    if (f.grounded) f.vx = 0;
    if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = n.rush; foeSound(f, 'slide'); fxCloud(f.x + f.w * 0.5, f.y + f.h, -f.facing, 4); }
  } else if (f.s0 === 2) {
    f.t0 -= dt;
    f.vx = f.facing * n.fast;
    if (f.age % 5 === 0) fxDust(f.x + f.w * 0.5, f.y + f.h, -f.facing, 1);
    var bonk = f.hitX === f.facing;
    if (f.t0 <= 0 || bonk || (f.grounded && !foeFooting(f, 14))) {
      f.s0 = 3; f.t0 = n.rest; f.shield = 0; f.vt = 0.3; f.vx = 0; foeSound(f, 'pandaLid');
      if (bonk) { fxStar(f.x + f.w * 0.5 + f.facing * f.w * 0.5, f.y + 12, 5); foeSound(f, 'w01.gong'); }
    }
  } else {
    if (f.grounded) f.vx = 0;
    f.t0 -= dt;
    if (f.vt > 0) f.vt -= dt;
    if (n.eats && f.vt <= 0) { f.vt = 0.24; foeSound(f, 'w01.nibble'); fxChips(f.x + f.w * 0.5 + f.facing * 26, f.y + f.h - 12, 1, '#f0c070'); }
    if (f.t0 <= 0) { f.s0 = 1; f.t0 = n.every; f.shield = 1; f.homeX = f.x; foeSound(f, 'pandaLid'); }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
function trayHit(f, how, dirX) {
  if (how === 'stomp') { if (f.s0 !== 3) { f.s0 = 3; f.t0 = f.num.rest; f.shield = 0; f.vt = 0.3; f.vx = 0; foeSound(f, 'pandaLid'); } return; }      // bounced on, it lets go of the tray
  if (how !== 'mail' || f.shield <= 0 || f.stunT > 0 || dirX === 0 || dirX !== -f.facing) return;
  f.hurtT = 0.12;
  return 'block';
}
function drawTray(x, foot, dir, c, meal, left) {
  // on the floor in front of it, a little tilted up at the back
  x += dir * 30;
  bx.fillStyle = '#1c1626'; bx.fillRect(x - 19, foot - 7, 38, 7); bx.fillRect(x - 21, foot - 9, 6, 6); bx.fillRect(x + 15, foot - 9, 6, 6);
  bx.fillStyle = c[1]; bx.fillRect(x - 17, foot - 5, 34, 3); bx.fillRect(x - 19, foot - 7, 4, 3); bx.fillRect(x + 15, foot - 7, 4, 3); bx.fillStyle = c[0]; bx.fillRect(x - 17, foot - 5, 34, 1);
  if (!meal) return;
  var w = Math.max(6, Math.round(22 * left)) & ~1;
  bx.fillStyle = '#4c2418'; bx.fillRect(x - (w >> 1) - 2, foot - 13, w + 4, 7); bx.fillRect(x - (w >> 1), foot - 16, w, 4);
  bx.fillStyle = '#d08a40'; bx.fillRect(x - (w >> 1), foot - 14, w, 7); bx.fillStyle = '#f4c070'; bx.fillRect(x - (w >> 1) + 1, foot - 15, w - 2, 3); bx.fillStyle = '#a8522c'; bx.fillRect(x - (w >> 1), foot - 9, w, 2);
}
function trayAnim(f) {
  if (foeOuch(f)) return f.shield > 0 ? 'panda.lidHit' : f.s0 === 3 ? 'panda.walk' : 'panda.hurt';
  if (f.s0 === 4) { f.rate = 0; return 'panda.lunge'; }
  if (f.s0 === 2) { f.rate = 1.2; return 'panda.lunge'; }
  if (f.s0 === 3) { f.rate = 0; return 'panda.walk'; }
  return 'panda.patrol';
}
function paintTrayPanda(f, cx, cy) {
  var x = Math.round(f.x - cx) + f.w * 0.5, foot = Math.round(f.y - cy) + f.h, back = 0, down = f.s0 === 3 && f.alive, dip = 0;
  if (f.s0 === 4) back = Math.round(foeTelling(f) * 9) + ((f.age >> 1) & 1);          // it leans back behind the tray
  if (down && f.stunT <= 0 && f.num.eats) dip = (Math.floor(f.age / 7) & 1) * 3;
  if (down) drawTray(x, foot, f.facing, f.num.tray, f.num.eats, f.t0 / f.num.rest);
  if (!sprDrawAnim(bx, f.anim, x - f.facing * back + f.facing * dip, foot + (dip ? 1 : 0), f.facing < 0, f.def.pal)) f.def.draw(f, cx, cy);
  return true;
}
foeVariant(FOE_PANDA, 'stowaway', {
  name: 'STOWAWAY', hp: 3, touch: 16, col: '#8a7260',
  pal: { '#101012': '#101012', '#1d2531': '#2e2028', '#333b43': '#44322e', '#455353': '#5c4438', '#5b5f6b': '#705444', '#676c7a': '#86664e', '#6e7381': '#92705a', '#727887': '#9c7a60', '#7b8497': '#c0ccd8', '#8892a7': '#d0dae4', '#929eb7': '#e4ecf2', '#b1b6c1': '#f0e0c4' },
  num: { tell: 0.8, speed: 130, range: 130, stop: 100, every: 1.2, reach: 260, rush: 0.55, fast: 500, rest: 1.2, eats: 1, tray: ['#ffffff', '#b4c0cc'] },
  revive: function (f) { f.s0 = 1; f.t0 = 0.6; f.shield = 1; }, step: stepTrayPanda, hit: trayHit, anim: trayAnim, paint: paintTrayPanda
});
// WORKS BOX: the mailbox bot on overtime. Quicker on its feet, and what it swallows it spits TWICE: once at him, once at
// where he has gone. Its mouth is open the whole time. s0: 0 shut, 1 chewing, 3 between the two, 2 done and still open.
function stepWorksBox(f, dt) {
  var n = f.num;
  if (foeSees(f, n.see)) { f.seen = true; f.forgetT = TUNE.dogForget; }
  else if (f.seen) { f.forgetT -= dt; if (f.forgetT <= 0) f.seen = false; }
  if (f.seen && f.s0 === 0 && f.hurtT <= 0) { if (Math.abs(P.x + P.w * 0.5 - f.x - f.w * 0.5) > 6) foeFace(f); f.vx = Math.abs(P.x + P.w * 0.5 - f.x - f.w * 0.5) < TS * 1.7 || (f.grounded && !foeFooting(f, 4)) || (f.leash && (f.x - f.homeX) * f.facing > f.leash) ? 0 : f.facing * n.speed; }
  else f.vx = 0;
  if (f.s0 === 1) {
    if (f.vt > 0) f.vt -= dt;
    if (f.vt <= 0) { foeSound(f, 'boxChomp'); f.vt = 0.22; }
    if (!foeTell(f, n.tell)) { worksSpit(f); f.s0 = 3; f.t0 = n.gap; }
  } else if (f.s0 !== 0) {
    f.t0 -= dt;
    if (f.t0 <= 0) { if (f.s0 === 3) { worksSpit(f); f.s0 = 2; f.t0 = n.rest; } else f.s0 = 0; }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
function worksSpit(f) {
  var ex = f.x + f.w * 0.5, ey = f.y + f.h * 0.265, dx = P.x + P.w * 0.5 - ex, dy = P.y + P.h * 0.4 - ey, d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  var late = P.vx * dx > 0 && Math.abs(P.vx) > TUNE.maxRun * 0.7, v = late ? Math.min(f.num.shot, TUNE.maxRun * 0.9) : f.num.shot;      // at his back, where he does not look: he outruns it, and it is gone before he stands still again
  f.facing = dx >= 0 ? 1 : -1;
  shotFire(ex + f.facing * f.w * 0.45, ey, dx / d * v, dy / d * v, 0, late ? WORKS_LATE : undefined);
  foeSound(f, 'boxSpit'); f.squashT = 0.1;
}
var WORKS_LATE = { life: 1 };
foeVariant(FOE_BOX, 'works', {
  name: 'WORKS BOX', hp: 4, touch: 15, pal: { '#4178bf': '#e8862c' }, col: '#e8862c',
  num: { tell: 0.8, gap: 0.45, rest: 0.9, shot: 560, speed: 180, see: 420 },
  step: stepWorksBox,
  hit: function (f, how) {
    if (f.s0 !== 0) return;
    if (how !== 'mail' && how !== 'blast') return 'block';
    f.s0 = 1; f.vt = 0.2; f.seen = true;
    if (how === 'blast') return;
    foeSound(f, 'boxEat'); puff(f.x + f.w * 0.5, f.y + f.h * 0.29, 0, -60, 5, PAL.mail);
    return 'eat';
  },
  anim: function (f) {
    return foeOuch(f) ? 'boxbot.hurt' : f.s0 === 1 ? (foeTelling(f) < 0.2 ? 'boxbot.eat' : 'boxbot.chew')
      : f.s0 === 3 ? (f.t0 > f.num.gap - 0.15 ? 'boxbot.spit' : 'boxbot.chew') : f.s0 === 2 ? 'boxbot.spit' : Math.abs(f.vx) > 8 ? 'boxbot.walk' : 'boxbot.idle';
  }
});

// WORKS DRONE: never dives. It stops over him, a mark shows on the floor, and the parcel comes straight down under it. A
// letter sends a falling parcel back up. Then it hangs there low and empty-handed until the next one is ready.
// s0: 0 hovering, 1 winding up, 2 empty.
var WORKS_PARCEL = { back: true, backDmg: 3, dmg: 14, r: 12, g: 1500, life: 4, land: function (s) {
  sfx('bombLand', s.x, s.y); fxChips(s.x, s.y - 6, 8, '#c08850'); fxPaper(s.x, s.y - 8, 0, 3); fxDust(s.x, s.y, 1, 2); fxDust(s.x, s.y, -1, 2);
}, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
  if (!s.sent) { bx.strokeStyle = '#ffd24a'; bx.lineWidth = 2; bx.beginPath(); bx.arc(x, y, 19 + Math.round(2 * Math.sin(s.age * 14)), 0, Math.PI * 2); bx.stroke(); }
  if (sprDraw(bx, 'shot.package', Math.floor(s.age * 14), x, y + 16, false)) return;
  bx.fillStyle = '#301a0c'; bx.fillRect(x - 11, y - 11, 22, 22); bx.fillStyle = '#bb773b'; bx.fillRect(x - 9, y - 9, 18, 18); bx.fillStyle = '#e7af6e'; bx.fillRect(x - 2, y - 9, 4, 18);
} };
function stepWorksDrone(f, dt) {
  var n = f.num, px = P.x + P.w * 0.5, ex = f.x + f.w * 0.5, home = f.homeX + f.w * 0.5, leash = f.leash || TUNE.droneLeash;
  var on = Math.abs(px - home) < TUNE.droneNotice, low = f.s0 === 2 ? TS * n.low * Math.sin(Math.min(1, (n.rest - f.t0) * 3, f.t0 * 3) * Math.PI / 2) : 0;
  f.t1 += dt;
  f.vy = (f.homeY + Math.sin(f.t1 * 2.1) * (f.s0 === 1 ? 2 : TS * 0.3) + low - f.y) * 5;
  if (f.s0 === 0) {
    var gx = (on ? Math.max(home - leash, Math.min(home + leash, px)) : home) - ex;
    if (Math.abs(gx) > 4) f.facing = gx > 0 ? 1 : -1;
    f.vx = Math.max(-n.speed, Math.min(n.speed, gx * 3));
    f.t0 -= dt;
    if (on && f.t0 <= 0 && Math.abs(px - ex) < TS * 0.6 && P.y > f.y + TS && hasLineOfSight(ex, f.y + f.h, px, P.y + 6)) f.s0 = 1;
  } else if (f.s0 === 1) {
    f.vx *= 0.7;
    if (!foeTell(f, n.tell)) {
      f.s0 = 2; f.t0 = n.rest;
      shotFire(ex, f.y + f.h + 8, 0, 60, 0, WORKS_PARCEL); foeSound(f, 'bossBomb'); f.vy = -90;
    }
  } else {
    f.vx *= 0.9; f.t0 -= dt;
    if (f.t0 <= 0) { f.s0 = 0; f.t0 = n.every; foeSound(f, 'droneLock'); }
  }
  moveEntity(f, f.vx * dt, f.vy * dt);
  f.grounded = false;
}
foeVariant(FOE_DRONE, 'works', {
  name: 'WORKS DRONE', hp: 3, touch: 15, pal: { '#5f6777': '#d09028', '#788296': '#f0b840', '#b3c5e6': '#b3c5e6' }, col: '#e0a030',
  num: { tell: 0.8, speed: 170, rest: 1.1, every: 0.7, low: 1.1 },
  revive: function (f) { f.t0 = 0.5; }, step: stepWorksDrone,
  anim: function (f) { return foeOuch(f) ? 'drone.hurt' : f.s0 === 1 ? 'drone.lock' : 'drone.hover'; },
  // Empty-handed, the painted parcel under it is left out.
  paint: function (f, cx, cy) {
    if (f.s0 !== 2 || !f.alive || !f.anim) return false;
    var x = Math.round(f.x - cx) + f.w * 0.5, foot = Math.round(f.y - cy) + f.h, ok;
    bx.save(); bx.beginPath(); bx.rect(x - 60, foot - 80, 120, 80 - 14); bx.clip();
    ok = sprDrawAnim(bx, f.anim, x, foot, f.facing < 0, f.def.pal);
    bx.restore();
    if (ok) { bx.fillStyle = '#1f2229'; bx.fillRect(x - 7, foot - 15, 3, 7); bx.fillRect(x + 4, foot - 15, 3, 7); bx.fillRect(x - 5, foot - 9, 3, 3); bx.fillRect(x + 2, foot - 9, 3, 3); }
    return ok;
  },
  over: function (f, cx, cy) {
    if (f.s0 !== 1) return;
    var ex = f.x + f.w * 0.5, y = f.y + f.h, r = Math.floor(y / TS), tx = Math.floor(ex / TS), k = foeTelling(f), i;
    while (r < World.h && !isBlocking(tileAt(tx, r))) r++;
    var x = Math.round(ex - cx), foot = r * TS - cy, wide = Math.round(26 - 10 * k);
    bx.fillStyle = 'rgba(255,210,74,0.75)';
    for (i = Math.round(y - cy) + 8 + (f.age % 12); i < foot - 8; i += 12) bx.fillRect(x - 1, i, 2, 5);
    // The place on the floor: a bar as wide as the danger, and two corners closing in on it, wide enough to be seen past his legs.
    wide += 14;
    bx.fillStyle = '#1c1626'; bx.fillRect(x - wide - 2, foot - 16, 9, 16); bx.fillRect(x + wide - 7, foot - 16, 9, 16); bx.fillRect(x - wide, foot - 6, wide * 2, 6);
    bx.fillStyle = (f.age >> 2) & 1 ? '#fff3c4' : '#f0a030';
    bx.fillRect(x - wide, foot - 14, 5, 12); bx.fillRect(x + wide - 5, foot - 14, 5, 12); bx.fillRect(x - wide, foot - 4, wide * 2, 3);
  }
});

// --- The Postmaster --------------------------------------------------------
// phase 0: he throws the mail at you.            (what THROW taught you)
// phase 1: he sends dogs, AND keeps throwing.    (what the dogs taught you)
// phase 2: he goes up on the sack and rains bombs, and every fifth one that
//          lands stands up as a mailbox bot.     (what aiming up taught you)
// Each phase carries the last one's pressure. Evrtek, 2026-09-22: "The boss
// phases are not increasing in difficulty. The dog phase is too easy. He should
// throw mail during phase 2 also. For phase 3 his drop rate needs to increase in
// frequency so there's more bombs falling. Every 5th bomb that lands should turn
// into a robo mailbox."

// A fan of three letters at wherever he is standing now.
// The drawing comes BEFORE the deed. The letters leave on the painted frame that
// lets go of them (the fourth of boss.throw), so the clip starts this long before
// the clock runs out and its first three frames are the arm going back. The
// clocks themselves are untouched: he throws, whistles and drops as often as ever.
var BOSS_WIND = 0.36;        // the throw and the whistle
var BOSS_DROP = 0.12;        // a parcel over the side

// OUT OF HIS OLD ROOM (level 1-3, or any new world) it is the same three questions in the later worlds' manners. Everything
// goes in rounds he can count: a wind-up of 0.9 s that lights up like everybody else's, the act, and at the end of each
// round he is out of breath, doubled over or with his arm in an empty sack, and a letter counts twice. He also hops up a
// step, stops at an edge, and rides as high as he must to be over whoever he is after. World.respawnFoes is level-1-1,
// where none of this runs.
// vs: 0 between two acts, 1 winding up, 2 out of breath, 3 dropping parcels. s2: which act of the round is next.
var BOSS_ROUND = ['tt', 'dt'];                         // t: a fan of letters, d: here, boy

// The room as it is now the gate is shut: from wall to wall in n0, n1, its ceiling in v0. A wall is a column that is shut
// from his knees to well over his head; a ceiling is a row with no way through.
function bossRoom(f) {
  if (!World.respawnFoes) { f.t0 = TUNE.bossPhaseGap; f.s0 = f.s2 = f.vs = 0; foeSound(f, 'bossWhistle'); }        // the gate falls, and he blows his whistle
  var ty = Math.floor((f.homeY + f.h) / TS) - 1, c = Math.floor((f.homeX + f.w * 0.5) / TS), l = c, r = c, y, x, k;
  var wall = function (x) { for (k = 0; k < 6; k++) if (!isBlocking(tileAt(x, ty - k))) return false; return true; };
  while (l > 0 && c - l < 60 && !wall(l - 1)) l--;
  while (r < World.w - 1 && r - c < 60 && !wall(r + 1)) r++;
  for (y = ty; y >= 0; y--) { for (x = l; x <= r && isBlocking(tileAt(x, y)); x++) { /* shut so far */ } if (x > r) break; }
  f.n0 = l * TS; f.n1 = (r + 1) * TS; f.v0 = (y + 1) * TS;
  f.v1 = f.homeY + f.h;                                   // where his man last had his feet
}

// A step in his way he hops up, three tiles at most; at the edge of a drop he waits.
function bossFooting(f) {
  var d = f.vx > 0 ? 1 : f.vx < 0 ? -1 : 0, k, x;
  if (!d || !f.grounded) return;
  if (f.hitX === d) {
    for (k = 1; k <= 3; k++) if (!blockedBox(f.x + d * 8, f.y - k * TS, f.w, f.h) && !blockedBox(f.x, f.y - k * TS, f.w, f.h)) {
      f.vy = -Math.sqrt(2 * TUNE.dogGravity * (k * TS + 14)); f.grounded = false; foeSound(f, 'land'); return;
    }
  }
  x = Math.floor((f.x + f.w * 0.5 + d * (f.w * 0.5 + 6)) / TS);
  for (k = 0; k < 5; k++) { var v = tileAt(x, Math.floor((f.y + f.h + 2) / TS) + k); if (isBlocking(v) || v === ONEWAY) return; }
  f.vx = 0;
}

// On the sack in a new room: through ledges, never through its walls, and always above him; empty, it sags.
function bossRide(f, dt, px, ex) {
  if (P.grounded && P.onHat < 0) f.v1 = P.y + P.h;
  var want = f.homeY - TS * f.num.high, slow = f.vs === 2 ? 0.12 : f.vs === 1 ? 0.7 : 1;
  if (f.v1 < f.homeY + f.h - TS * 3) want = Math.min(want, f.v1 - f.h - TS * 3.2);
  if (f.vs === 2 && f.t1 > 0.35) want = Math.max(want, Math.min(f.homeY, f.v1 - f.h) - TS * f.num.sag);
  // With a solid shelf where the sack would be he goes on over it: in the woodwork he could drop nothing.
  for (var k = 0; k < 5 && isBlocking(tileAt(Math.floor(ex / TS), Math.floor((want + f.h + 8) / TS))); k++) want -= TS;
  want = Math.max(f.v0 + 10, want);
  f.vy = (want - f.y) * 3.2;
  f.vx = Math.max(-TUNE.bossWalk * 2, Math.min(TUNE.bossWalk * 2, (px - ex) * 1.4)) * slow;
  f.x = Math.max(f.n0, Math.min(f.n1 - f.w, f.x + f.vx * dt)); f.y += f.vy * dt;
  f.hitX = f.hitY = 0; f.grounded = false;
}

// Those he called himself: the level has dogs of its own, streets away.
function bossCalled(kind) { for (var c = 0, i = 0; i < Foes.n; i++) if (Foes.a[i].alive && Foes.a[i].summoned && Foes.a[i].kind === kind) c++; return c; }

function stepBossAway(f, dt) {
  var n = f.num, px = P.x + P.w * 0.5, ex = f.x + f.w * 0.5, acts = BOSS_ROUND[f.phase], act;
  if (f.y > World.py) { f.x = f.homeX; f.y = f.homeY - TS * 3; f.vx = f.vy = 0; foeSound(f, 'gateSlam'); }     // he does not leave by a hole in the floor
  if (f.vs !== 2) f.facing = px >= ex ? 1 : -1;
  if (f.t0 > 0 && f.s0 === 0) {                           // the pause between phases
    f.t0 -= dt; f.vx = 0; f.hurtT = Math.max(f.hurtT, 0.05);
    f.vs = 0; f.s2 = 0; f.t1 = 0.15;
    if (f.t0 <= 0) f.s0 = 1;
    foeGravity(f, dt, TUNE.dogGravity);
    return;
  }
  f.t1 -= dt;
  if (f.vs === 2) {                                       // out of breath
    if (f.age % 22 === 0) { foeSound(f, 'w01.puff'); puff(ex + f.facing * f.w * 0.5, f.y + f.h * 0.3, f.facing * 60, -20, 2, '#e8f0ff'); }
    if (f.t1 <= 0) { f.vs = 0; f.s2 = 0; f.t1 = n.gap; }
  } else if (f.vs === 0 && f.t1 <= 0) f.vs = 1;

  if (f.phase === 2) {
    if (f.vs === 1 && !foeTell(f, n.tell)) { f.vs = 3; f.t1 = 0; }
    if (f.vs === 3 && f.t1 <= 0) {
      if (f.s2 >= n.parcels) {                              // never for long over a solid shelf, where nobody could reach him
        if (f.t1 > -1.6 && !hasLineOfSight(ex, f.y + f.h, ex, f.homeY + f.h - 8)) { bossRide(f, dt, px, ex); return; }
        f.vs = 2; f.t1 = n.rest + 0.9; foeSound(f, 'w01.empty');
      }
      else if (!isBlocking(tileAt(Math.floor(ex / TS), Math.floor((f.y + f.h + 6) / TS)))) {                    // not into the woodwork
        f.s2++; f.t1 = n.every; shotFire(ex, f.y + f.h, 0, 80, 1); foeSound(f, 'bossBomb');
      }
    }
    bossRide(f, dt, px, ex);
    return;
  }
  f.vx = f.phase === 0 ? (Math.abs(px - ex) > TS * n.keep ? f.facing : -f.facing) * TUNE.bossWalk : Math.abs(px - ex) > TS * n.keep ? f.facing * TUNE.bossWalk * 0.6 : Math.abs(px - ex) < TS * (n.keep - 1.5) ? -f.facing * TUNE.bossWalk * 0.6 : 0;
  if (f.vs === 1) {
    f.vx = 0;                                             // he plants his feet for it
    if (!foeTell(f, n.tell)) {
      act = acts.charAt(f.s2++);
      if (act === 'd' && bossCalled(FOE_DOG) < n.dogs) bossSummonDog(f); else bossThrow(f, px, ex);
      f.vs = f.s2 >= acts.length ? 2 : 0; f.t1 = f.vs ? n.rest + 0.2 : n.gap;
    }
  } else if (f.vs === 2) f.vx = 0;
  bossFooting(f);
  foeGravity(f, dt, TUNE.dogGravity);
}

// What is on him while he gets his breath back: drops flying off his brow, in the air above him for anyone to see.
function bossOver(f, cx, cy) {
  if (f.vs !== 2 || f.t0 > 0) return;
  var x = Math.round(f.x - cx + f.w * 0.5), y = Math.round(f.y - cy) + (f.phase === 2 ? 0 : 20), i, k;
  for (i = 0; i < 4; i++) {
    k = ((f.age + i * 9) % 36) / 36;
    var dx = Math.round((i & 1 ? 1 : -1) * (24 + k * 22 + (i >> 1) * 8)), dy = Math.round(-6 - Math.sin(k * Math.PI) * 18 + k * 14);
    bx.fillStyle = '#1c2c50'; bx.fillRect(x + dx - 3, y + dy - 4, 7, 9);
    bx.fillStyle = '#7cc8f4'; bx.fillRect(x + dx - 2, y + dy - 3, 5, 7); bx.fillStyle = '#ffffff'; bx.fillRect(x + dx - 1, y + dy - 2, 2, 2);
  }
}

function bossThrow(f, px, ex) {
  var sy = f.y + f.h * 0.34;
  var dx = px - ex, dy = (P.y + P.h * 0.4) - sy;
  var d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  foeSound(f, 'bossThrow');
  for (var k = -1; k <= 1; k++)
    shotFire(ex + f.facing * f.w * 0.35, sy,
             (dx / d) * TUNE.bossShot + k * TUNE.bossShot * 0.108, (dy / d) * TUNE.bossShot + k * TUNE.bossShot * 0.075, 0);
}

function stepBoss(f, dt) {
  // s1 is the switch: he is scenery until the arena gate shuts behind you.
  // Walking up to a boss and plinking him through the doorway is not a fight.
  if (!f.s1) { f.vx = 0; foeGravity(f, dt, TUNE.dogGravity); return; }
  if (!World.respawnFoes) { stepBossAway(f, dt); return; }

  var px = P.x + P.w * 0.5, ex = f.x + f.w * 0.5;
  f.facing = px >= ex ? 1 : -1;

  if (f.t0 > 0 && f.s0 === 0) {          // the pause between phases
    f.t0 -= dt;
    f.vx = 0;
    f.hurtT = Math.max(f.hurtT, 0.05);
    if (f.t0 <= 0) { f.s0 = 1; f.t1 = BOSS_WIND; f.t2 = BOSS_WIND + 0.6; }   // the first one has a wind-up too
    foeGravity(f, dt, TUNE.dogGravity);
    return;
  }

  f.t1 -= dt;
  if (f.phase === 0) {
    f.vx = (Math.abs(px - ex) > TS * 5 ? f.facing : -f.facing) * TUNE.bossWalk;
    if (f.t1 < BOSS_WIND) f.vx *= 0.4;                   // he plants his feet for it
    if (f.t1 <= 0) { f.t1 = TUNE.bossThrowEvery; bossThrow(f, px, ex); }
  } else if (f.phase === 1) {
    f.vx = f.facing * TUNE.bossWalk * 0.6;
    if (f.t1 <= 0) { f.t1 = TUNE.bossDogEvery; bossSummonDog(f); }
    // And the mail keeps coming, on its own clock.
    f.t2 -= dt;
    if (f.t2 <= 0) { f.t2 = TUNE.bossP2Throw; bossThrow(f, px, ex); }
  } else {
    // On the sack. He will not come down, so you cannot stay flat-footed.
    var wantY = f.homeY - TUNE.bossHigh;
    f.vy = (wantY - f.y) * 3.2;
    f.vx = Math.max(-TUNE.bossWalk * 2, Math.min(TUNE.bossWalk * 2, (px - ex) * 1.4));
    if (f.t1 <= 0) { f.t1 = TUNE.bossBombEvery; shotFire(ex, f.y + f.h, 0, 80, 1); foeSound(f, 'bossBomb'); }
    moveEntity(f, f.vx * dt, f.vy * dt);
    f.grounded = false;
    return;
  }
  foeGravity(f, dt, TUNE.dogGravity);
}

function bossSummonDog(f) {
  foeSound(f, 'bossWhistle');                     // a postman's whistle: here, boy
  var tx = Math.floor((f.x + f.facing * f.w * 0.76) / TS);
  var ty = Math.floor((f.y + f.h) / TS);
  if (!World.respawnFoes) {                       // never into a wall
    if (blockedBox(tx * TS, ty * TS - TS * 1.4, TS * 1.7, TS * 1.3)) tx = Math.floor((f.x + TS * 0.2) / TS);
  }
  var dog = foeSummon(f, FOE_DOG, tx, ty, f.facing);
  if (dog && !World.respawnFoes) dog.t0 = f.num.sit;                       // it looks round for him before it goes
}

// A bomb has hit the ground. Every Nth one stands up as a mailbox bot, on the
// tile it landed on, facing him.
function bossBombLanded(s) {
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (f.kind !== FOE_BOSS || !f.alive || !f.s1) continue;
    sfx('bombLand', s.x, s.y);
    f.bombs++;
    var every = Math.max(1, TUNE.bossBoxEvery | 0);
    if (f.bombs % every !== 0 || (!World.respawnFoes && bossCalled(FOE_BOX) >= f.num.boxes)) return;
    var tx = Math.floor(s.x / TS), ty = Math.floor(s.y / TS);
    var face = (P.x + P.w * 0.5) >= tx * TS ? 1 : -1;
    var bot = foeSummon(f, FOE_BOX, tx, ty, face);
    if (bot) foeSound(bot, 'boxRise');
    return;
  }
}

function bossAwayAnim(f) {
  var n = f.num, acts = BOSS_ROUND[f.phase], w;
  if (f.phase === 2) {
    if (f.vs === 2) { f.rate = 0; return 'boss.bomb'; }                                        // an arm in the sack, and nothing in it
    return f.vs === 3 && f.s2 < n.parcels && (f.t1 < BOSS_DROP || f.t1 > n.every - 0.08) ? 'boss.bomb' : 'boss.ride';
  }
  w = f.vs === 1 ? acts.charAt(f.s2) : f.s2 > 0 && f.t1 > (f.vs === 2 ? n.rest : n.gap - 0.2) ? acts.charAt(f.s2 - 1) : '';
  if (w) {
    if (f.vs === 1) f.rate = (w === 'd' ? 0.24 : 0.1875) / n.tell;
    return w === 'd' && !(f.vs === 1 && bossCalled(FOE_DOG) >= n.dogs) ? 'boss.summon' : 'boss.throw';
  }
  if (f.vs === 2) { f.rate = f.t1 > 0.45 ? 0.2 : 1; return 'boss.phase'; }                     // hands on his knees, then up again
  return f.hurtT > 0 ? 'boss.hurt' : 'boss.walk';
}

var FOE_BOSS = foeKind({
  id: 'boss', name: 'THE POSTMASTER', w: 2.125, h: 3.25, boss: true, phases: 3, col: '#2b4a7a', sinks: true,   // beaten up there he comes down past the racks
 
  hp: function (f) { return World.respawnFoes ? TUNE.bossHp : f.num.hits[f.phase]; }, touch: function (f) { return World.respawnFoes ? TUNE.bossTouch : f.vs === 2 ? 0 : f.num.touch; },   // out of breath he hurts nobody
  step: stepBoss,
  stomp: 'solid', ride: false, brim: TS / 8,             // his cap is a floor; the brim, not the crown
  phaseGap: 0,                                           // he runs his own pause, and can be hit in it
  enter: bossRoom, over: bossOver,
  num: { hits: [24, 24, 26], tell: 1, gap: 0.8, keep: 7, rest: 1.4, touch: 12, dogs: 1, sit: 0.7, boxes: 1, parcels: 6, every: 0.6, high: 6.8, sag: 3.2 },   // out of his old room only
  hit: function (f, how) {
    if (!World.respawnFoes && f.t0 > 0 && f.s0 === 0) return 'block';      // his entrance and his changes of mind are his own: mail bounces off
    // A full sack is a cushion: from below, letters stick in it until it is empty. From a rack at his height they hit the man.
    if (!World.respawnFoes && f.phase === 2 && f.vs !== 2 && how === 'mail' && FoeAt.y > f.y + f.h * 0.6) { puff(FoeAt.x, FoeAt.y, 0, 60, 3, '#c19553'); foeSound(f, 'land'); return 'eat'; }
    if (f.vs === 2 && how === 'mail' && f.hp > 1) { f.hp--; fxStar(FoeAt.x, FoeAt.y, 3, '#ffe08a'); }
  },
  phaseUp: function (f) { f.t0 = TUNE.bossPhaseGap; f.s0 = 0; f.vs = 0; },
  standDown: function (f) {
    f.x = f.homeX; f.y = f.homeY; f.vx = f.vy = 0;
    f.grounded = false; f.wasGrounded = false; f.facing = f.faceHome;
    f.hurtT = 0; f.flash = 0;
    f.s1 = 0; f.s0 = 0; f.t0 = TUNE.bossPhaseGap; f.t1 = 0; f.t2 = 0; f.vs = 0; f.s2 = 0;
  },
  anim: function (f) {
    if (!f.s1) return 'boss.idle';
    // The change of phase; and into the last one, he climbs on to his sack.
    if (f.t0 > 0.45 && f.s0 === 0 && f.phase === 0 && !World.respawnFoes) { f.rate = 0.24 / (TUNE.bossPhaseGap - 0.45); return 'boss.summon'; }      // his entrance
    if (f.t0 > 0 && f.s0 === 0) return f.phase === 2 && f.t0 < 0.5 ? 'boss.mount' : 'boss.phase';
    if (!World.respawnFoes) return bossAwayAnim(f);
    if (f.phase === 2) return f.t1 < BOSS_DROP || f.t1 > TUNE.bossBombEvery - 0.08 ? 'boss.bomb' : 'boss.ride';
    // An attack shows over a flinch: the hit is still a white flash, and the
    // player must see what is coming.
    var t = f.phase === 1 ? f.t2 : f.t1, every = f.phase === 1 ? TUNE.bossP2Throw : TUNE.bossThrowEvery;
    var whistle = f.phase === 1 ? f.t1 : 99;
    if (whistle < BOSS_WIND && whistle <= t) { f.rate = 0.24 / BOSS_WIND; return 'boss.summon'; }
    if (t < BOSS_WIND) { f.rate = 0.1875 / BOSS_WIND; return 'boss.throw'; }
    if (f.phase === 1 && f.t1 > TUNE.bossDogEvery - 0.2) return 'boss.summon';
    if (t > every - 0.13) return 'boss.throw';
    return f.hurtT > 0 ? 'boss.hurt' : 'boss.walk';
  },
  draw: function (f, cx, cy) { drawBoss(f, cx, cy); }
});

// ---------------------------------------------------------------------------
// The step every enemy shares.
// ---------------------------------------------------------------------------

var FOE_HURRY = 1.35;                    // how much faster a hurried enemy lives; foeTell counts real time, so a wind-up stays as long
function foeStep(f, dt) {
  var d = f.def;
  if (!f.alive) {
    foeDyingStep(f, dt);
    // Something called into a fight does not come back on its own: it belongs
    // to the fight, and the fight is over or reset.
    if (TUNE.dogRespawn > 0 && World.respawnFoes && !d.boss && !f.summoned) {
      f.deadT -= dt;
      if (f.deadT <= 0) foeRevive(f);
    }
    return;
  }
  f.age++;
  f.px = f.x; f.py = f.y;
  if (f.hurtT > 0) f.hurtT -= dt;
  if (f.flash > 0) f.flash -= dt * 4;
  if (f.landT > 0) f.landT -= dt;
  if (f.squashT > 0) f.squashT -= dt;
  if (f.safeT > 0) f.safeT -= dt;
  f.wasGrounded = f.grounded;
  if (f.holdT > 0) { f.holdT -= dt; foeAnim(f, dt); return; }
  if (f.hurryT > 0) { f.hurryT -= dt; dt *= FOE_HURRY; }

  // ASLEEP UNTIL HE IS NEAR. Every enemy in the level used to run its whole
  // behaviour from the first frame, however far away — and the level is five
  // hundred tiles long. Measured on 2026-09-21 with the player standing still
  // at the spawn: four of the five trash pandas had walked to their bins, taken
  // the lids and begun patrolling within FIVE SECONDS, between 250 and 440
  // tiles off-screen. So nobody ever saw a panda take a lid, which is the whole
  // joke of the enemy and the only explanation of where its shield came from.
  // The bin was always already empty by the time he got there.
  //
  // Now a foe does nothing but fall until he first comes within foeWake of it,
  // and once awake it stays awake. A boss is exempt — the arena gate is his
  // switch — and so is anything already hurt, so a long throw still starts a
  // fight rather than bouncing off a sleeper.
  if (!f.awake) {
    var near = Math.abs((P.x + P.w * 0.5) - (f.x + f.w * 0.5)) < (d.wake || TUNE.foeWake);
    if (near || d.boss || f.hp < f.maxHp) f.awake = true;
    else {
      if (!d.flies) foeGravity(f, dt, TUNE.dogGravity);
      foeAnim(f, dt);
      return;
    }
  }

  foeTurn = f;
  if (f.gapT > 0 || (d.boss && !f.s1) || f.stunT > 0) {
    // Between phases, not in the fight yet, or seeing stars: it stands there.
    if (f.gapT > 0) f.gapT -= dt;
    if (f.stunT > 0) f.stunT -= dt;
    if (d.flies) { f.vx *= 0.85; f.vy *= 0.85; moveEntity(f, f.vx * dt, f.vy * dt); f.grounded = false; }
    else { if (f.grounded || d.boss) f.vx = 0; foeGravity(f, dt, TUNE.dogGravity); }
    f.fireW = 0;
  } else {
    var aiming = d.fire !== null && fireStep(f, dt) && d.fire.hold !== false;
    if (aiming && !d.flies) { f.vx = 0; foeGravity(f, dt, TUNE.dogGravity); }
    else if (!aiming) { if (d.step) d.step(f, dt); else foeGravity(f, dt, TUNE.dogGravity); }
  }
  foeTurn = null;

  if (f.y > World.py + TS * 7.5) {
    // Fell out of the world. In the new ones it is simply gone: coming back to
    // life in front of him is the thing they never do.
    if (World.respawnFoes || d.boss) foeRevive(f);
    else { f.alive = false; f.dieT = 0; return; }
  }
  foeAnim(f, dt);
}

// One clip per state, per kind. Same contract as the carrier: the renderer asks
// the animation what to draw, never the other way round.
function foeAnim(f, dt) {
  if (!f.anim) f.anim = animMake();
  f.rate = 1;
  var id = f.def.art, c = f.def.anim ? f.def.anim(f) : null;
  if (!c) c = f.gapT > 0 ? id + '.phase' : foeOuch(f) ? id + '.hurt' : foeTelling(f) ? id + '.tell' : id + '.move';
  animPlay(f.anim, c);
  animStep(f.anim, dt * f.rate);
}

function foeUntouchable(f) {
  return (f.def.boss && !f.s1) || (f.def.untouchable !== null && !!f.def.untouchable(f));
}

function foesStep(dt) {
  Fire.gap -= dt;
  if (Duo.on) { duoFoes(dt); return; }
  var fdt = dt * powerSlow();
  FoeDt = fdt;
  for (var i = 0; i < Foes.n; i++) if (!decoyLures(Foes.a[i], i, fdt)) foeStep(Foes.a[i], fdt);
  shotsStep(fdt);
  FoeDt = 1 / 60;
  foeSolidCheck();
  foeBounceCheck();
  arenaStep();
  foesTouch();
}

function foesTouch() {
  // Touching one hurts. Checked after everything has moved, so it cannot depend
  // on which of the two happened to be updated first.
  if (P.invulnT > 0 || P.knockT > 0 || P.ryeT > 0) return;
  for (var k = 0; k < Foes.n; k++) {
    var f = Foes.a[k];
    if (!f.alive) continue;
    if (k === P.onHat) continue;                         // you are ON him, not in him
    if (f.stunT > 0 || f.safeT > 0) continue;
    if (aabbOverlap(P, f) && !foeUntouchable(f)) {
      var push = (P.x + P.w * 0.5) < (f.x + f.w * 0.5) ? -1 : 1;
      playerHurt(foeVal(f.def.touch, f) | 0, push);
      return;
    }
  }
}

// --- Standing on one, and bouncing off one ---------------------------------

// Solid from above and only from above, checked after everything has moved. The
// Postmaster's cap was the first: cornered against a wall you can always go UP,
// and that is the whole difference between a hard fight and an unfair one.
var SQUASH = 0.34;           // seconds an enemy (or the other carrier) is out of shape after somebody came down on its head
function foeSolidCheck() {
  var was = P.onHat;
  P.onHat = -1;
  if (P.vy < 0) return;
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (!f.alive || P.x + P.w <= f.x + TS * 0.125 || P.x >= f.x + f.w - TS * 0.125 || f.def.stomp !== 'solid') continue;
    if (f.kind === FOE_BOSS && !TUNE.bossHatTop) continue;
    var top = f.y + f.def.brim;
    var feet = P.y + P.h, wasFeet = P.prevY + P.h;
    var rides = f.def.ride && was === i;                 // already on it: it may sink away under him
    if ((wasFeet <= top + 6 && feet >= top) || (rides && Math.abs(feet - top) < TS * 0.75)) {
      if (rides && f.x !== f.px) moveEntity(P, f.x - f.px, 0);
      if (was !== i && P.vy > 200) f.squashT = SQUASH;     // landed on: it gives a little
      if (P.pound === 2) { P.pound = 0; if (!foeUntouchable(f)) poundHurt(f, true); feelHit(0.4, P.x + P.w * 0.5, top); sfx('blockHit', P.x, top); }
      P.y = top - P.h;
      P.vy = 0;
      P.grounded = true;
      P.coyoteT = TUNE.coyote;
      P.airJumps = TUNE.airJumps | 0;
      P.cut = true;
      P.onHat = i;
      return;
    }
  }
}

// FALLING ONTO A HEAD bounces him and leaves the enemy seeing stars. No damage:
// only mail beats enemies. Measured against where both were a step ago, so a dog
// leaping up under his boots is a bounce and a fall down its flank is not.
function foeBounceCheck() {
  if (!TUNE.stompOn || P.vy <= 0 || P.knockT > 0 || P.onHat >= 0) return;
  var feet = P.y + P.h, wasFeet = P.prevY + P.h;
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (!f.alive || P.x + P.w <= f.x + 2 || P.x >= f.x + f.w - 2) continue;
    if (feet < f.y || feet > f.y + f.h || wasFeet > f.py + f.h / 3 + 2) continue;
    if (f.def.stomp !== 'bounce' || foeUntouchable(f)) continue;
    if (P.pound === 2) poundHurt(f, true);               // the satchel, not the boots (player.js)
    P.pound = 0;
    foeBounce(f);
    return;
  }
}

function foeBounce(f) {
  var high = Input.jump.held && !stageLocksInput();
  var up = f.y - P.h;
  if (up < P.y && !blockedBox(P.x, up, P.w, P.h)) P.y = up;
  playerUnride();
  P.vy = -(high ? TUNE.stompHigh : TUNE.stompBounce);
  P.cut = !high;                                         // held: letting go still cuts it short
  P.grounded = false; P.coyoteT = 0;
  P.airJumps = TUNE.airJumps | 0;
  btnConsume(Input.jump);                                // a press still waiting was this jump, not the next one
  P.fxStomp = 1;

  f.safeT = 0.2;
  f.squashT = SQUASH;
  f.awake = true; f.seen = true; f.forgetT = TUNE.dogForget;
  var stun = f.def.stun === null ? (f.def.boss ? 0 : TUNE.stompStun) : f.def.stun;
  if (f.def.hit && f.def.hit(f, 'stomp', 0, 0)) stun = 0;   // it shrugged that off
  if (stun > 0) { f.stunT = stun; f.vx = 0; if (f.vy < 0) f.vy = 0; }
  foeSound(f, 'stomp');
  fxCloud(P.x + P.w * 0.5, f.y, 1, 2); fxCloud(P.x + P.w * 0.5, f.y, -1, 2); fxStar(P.x + P.w * 0.5, f.y, 3);
  feelHit(0.12, P.x + P.w * 0.5, f.y);
}

// --- What the player's weapons see -----------------------------------------

function foesAt(x, y) {
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (!f.alive || (f.def.untouchable && f.def.untouchable(f))) continue;
    if (x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h) return true;
  }
  return false;
}

// A blast is not a letter. It comes from everywhere at once, so a panda's lid
// does not cover it (the hit is passed as travelling the way it faces, which
// is "from behind" to foeHurt) and a shut mailbox bot is blown open and hurt
// rather than eating it. The boss before the gate shuts is still not in the
// fight. Evrtek, 2026-09-22: "like a grenade so they clearly should do area
// damage and lots of it when they land."
function foesBlast(x, y, r, dmg) {
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (!f.alive || (!f.def.blastWakes && f.def.untouchable && f.def.untouchable(f))) continue;
    var cx = f.x + f.w * 0.5 - x, cy = f.y + f.h * 0.5 - y;
    if (cx * cx + cy * cy > r * r) continue;
    foeHurt(f, dmg, f.facing, 'blast');
    if (f.alive && !f.def.boss && !f.def.heavy) { f.vx = (cx >= 0 ? 1 : -1) * TUNE.dogKnock * 1.5; f.vy = -260; f.grounded = false; }
  }
}

// Returns true if this letter was used up. It returns true for the mailbox bot
// even though the bot took no damage: it ate it.
var FoeAt = { x: 0, y: 0 };    // where the letter that is hitting it now is, for a kind with a weak spot
// `m` is the letter itself, when there is one (player.js). A letter that passes
// (m.pass) is used up only by what refuses it: a lid, a shut mouth.
// FoeMail.last is who it met; FoeMail.letter is there for a kind's own hit().
var FoeMail = { last: null, letter: null };
function foesTakeMail(mx, my, dirX, m) {
  var big = m ? m.r : 0, rx = TS * 0.25 + big, ry = 6 + big, i, ok;
  FoeAt.x = mx; FoeAt.y = my;
  FoeMail.last = null;
  for (i = 0; i < Shots.n; i++) {                        // a shot he can send back
    var s = Shots.a[i];
    if (!s.o.back || s.sent) continue;
    if (Math.abs(mx - s.x) > s.r + rx || Math.abs(my - s.y) > s.r + ry * 2) continue;
    shotSendBack(s);
    if (m && m.pass) continue;
    return true;
  }
  for (i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (!f.alive || mx + rx < f.x || mx - rx > f.x + f.w || my + ry < f.y || my - ry > f.y + f.h) continue;
    if (f.def.untouchable && f.def.untouchable(f)) continue;
    if (m && (m.pass || m.leg) && m.seen[i]) continue;
    FoeMail.last = f; FoeMail.letter = m || null;
    ok = foeHurt(f, m ? m.dmg : Math.max(1, TUNE.mailDamage | 0), dirX, 'mail');
    FoeMail.letter = null;
    if (m && m.pass) { m.seen[i] = 1; if (ok) continue; }
    return true;
  }
  return false;
}
