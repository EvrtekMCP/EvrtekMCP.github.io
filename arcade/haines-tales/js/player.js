'use strict';
// ---------------------------------------------------------------------------
// The movement model. Momentum, per Evrtek's call: he accelerates, he skids,
// and letting go does not stop him dead.
//
// Everything in here reads from TUNE and nothing in here holds a number of its
// own, so the whole model is tunable from the panel without a reload. That now
// includes the carrier's own size — he is roughly twice the height he was, and
// the exact figure is a slider because it is the kind of thing you only know
// once you have run him past a wall.
// ---------------------------------------------------------------------------

var P = {
  x: 0, y: 0, w: 28, h: 80,
  vx: 0, vy: 0,
  prevX: 0, prevY: 0,
  hitX: 0, hitY: 0,
  grounded: false,
  wasGrounded: false,
  facing: 1,
  coyoteT: 0,
  airJumps: 0,
  runCap: 0,                   // his top speed after a hill, 0 when it is his own (playerRush)
  cut: true,
  wallDir: 0,
  lastWallDir: 0,
  onWall: false,
  wallCoyoteT: 0,
  wallLockT: 0,
  wallStickT: 0,
  sliding: false,
  crouch: false,
  aimX: 1, aimY: 0,
  tossCd: 0,
  knockT: 0,
  invulnT: 0,
  dropThrough: false,
  safeX: 0, safeY: 0,
  footY: 0, lost: false,     // where his feet last had a hold; he falls, and nothing below will ever stop him (fallNothing)
  hp: 100, hpMax: 100,
  lives: 3, score: 0, grenades: 0,
  // THE ENVELOPE WEAPON HAS THREE TIERS, not an on/off switch (Evrtek,
  // 2026-09-23: "there should be three levels of the envelope weapon, single
  // envelope, double envelope, triple envelope"). Tier 1 is where everyone
  // starts and it is never lost; THICK raises it by one; a big hit costs ONE
  // tier rather than the whole run of them.
  mailTier: 1, pwExpress: false, ryeT: 0,
  checkX: -1, checkY: -1, checkI: -1, onHat: -1,
  gotItem: 0, gotItemT: 0,
  flapped: false,            // the Button Flap has caught a hit since the last flag
  impact: 0, landT: 0, kickT: 0, drinkT: 0,     // for the picture only: how hard he came down, and which pose is still showing
  floating: false,                              // the umbrella is holding him up (powers.js)
  anim: null, fxTossAnim: 0, fxStomp: 0, tossReplay: false,
  turnT: 0, tossY: 0, kicked: false, leastT: 0,                                        // this much longer the jump counts as held
  pound: 0, poundT: 0, poundN: 0,                   // the satchel slam: 0 no, 1 the swing, 2 on the way down; its clock; boxes gone through
  hits: 0, thrown: 0, deaths: 0, blasted: 0,
  state: 'air',
  // What he stands on when it is not a tile, and what it does to him (things.js).
  // medium: what he is IN when it is not air, set every tick by the thing he is in (water, w05-things.js):
  // { cap(speed), jump(now, iy), fall(dt, iy), clip(name) }. Null is air.
  medium: null,
  ride: null, grip: 1, surfT: 0, airCap: 0, lateT: 0, lateV: 0, footDrop: 0, prevDrop: 0,
  airX: 0,                                      // px/s: how fast the air he is in is moving (a wind), beside his own speed
  // Feedback the renderer reads and clears.
  fxLand: 0, fxJump: 0, fxWall: 0, fxHurt: 0, fxToss: 0
};

function approach(v, target, delta) {
  if (v < target) return Math.min(v + delta, target);
  if (v > target) return Math.max(v - delta, target);
  return v;
}

function standHeight() { return Math.max(20, TUNE.bodyH | 0); }
function crouchHeight() { return Math.max(16, Math.min(TUNE.crouchH | 0, standHeight() - TS * 0.375)); }

// On nothing, thrown by nothing.
function playerUnride() {
  P.medium = null;
  P.inside = null;                // the thing he is shut up in (a tube): it holds him, and he is not drawn
  P.ride = null; P.grip = 1; P.surfT = 0; P.airCap = 0; P.lateT = 0; P.footDrop = P.prevDrop = 0;
}

// SPEED FROM A HILL. A slope that says so (its `rush`) lets him gather speed above
// his own while he runs down it, steeper is quicker; on the flat it wears off,
// uphill or the moment he stops it is gone, and in the air it is kept. P.runCap is
// that raised top speed; 0, which is always on ordinary ground, changes nothing.
function playerRush(dt) {
  var s = P.ride && P.ride.sf.on ? P.ride.sf : null, m = s && s.tilt ? (s.y1 - s.y0) / (s.x1 - s.x0) : 0;
  if (!P.grounded) return;
  if (m && s.rush > 0 && P.vx * m > 0 && Math.abs(P.vx) > TUNE.maxRun * 0.6 && !P.crouch)
    P.runCap = Math.min(Math.max(P.runCap, TUNE.maxRun + s.rush), Math.max(P.runCap, TUNE.maxRun) + 900 * Math.abs(m) * dt);
  else if (P.runCap > 0) {
    P.runCap -= (P.vx * m < 0 ? 900 * Math.abs(m) : 105) * dt;
    if (P.runCap <= TUNE.maxRun || Math.abs(P.vx) < TUNE.maxRun * 0.6) P.runCap = 0;
  }
  if (P.runCap > TUNE.maxRun + 40 && typeof fxDust === 'function' && ((P.rushN = (P.rushN | 0) + 1) & 3) === 0)
    fxDust(P.x + P.w * 0.5, P.y + P.h + (P.footDrop || 0), P.vx > 0 ? -1 : 1, 1, '#eef7ff');
}

function playerSpawn() {
  playerUnride(); P.runCap = 0; P.airX = 0;
  P.w = Math.max(12, TUNE.bodyW | 0);
  P.crouch = false;
  P.h = standHeight();
  P.x = World.spawn.x; P.y = World.spawn.y - P.h;
  P.prevX = P.x; P.prevY = P.y;
  P.vx = P.vy = 0;
  P.grounded = false; P.coyoteT = 0; P.airJumps = TUNE.airJumps | 0;
  P.wallDir = P.lastWallDir = 0; P.wallCoyoteT = P.wallLockT = P.wallStickT = 0;
  P.onWall = false; P.tossCd = 0; P.tossReplay = false;
  P.aimX = 1; P.aimY = 0;
  P.knockT = P.invulnT = 0; P.cut = true; P.sliding = false; P.pound = 0; P.poundT = 0;
  P.safeX = P.x; P.safeY = P.y;
  P.state = 'air';
  P.ryeT = 0; P.gotItemT = 0; P.flapped = false;
  powersReset();
  playerRefill();
  tossClear();
  nadeClear();
  if (typeof feelReset === 'function') feelReset();
  if (Duo.on && !Duo.nest) duoSpawn();
}

function playerRefill() {
  P.hpMax = Math.max(1, hpCells() * (TUNE.hpPerCell | 0));
  P.hp = P.hpMax;
}

// Everything a new life starts without. The checkpoint keeps WHERE you are;
// it does not keep what you were carrying, which is the older bargain and the
// one that makes a power-up worth protecting.
function playerStripRun() {
  P.mailTier = 1; P.pwExpress = false; P.ryeT = 0;
  P.grenades = 0;
  powersStrip();
}

// One door for every kind of damage, so knockback, invincibility frames and the
// death check cannot drift apart between a spike and a dog.
function playerHurt(amount, pushDir) {
  if (P.invulnT > 0 || amount <= 0) return false;
  if (P.ryeT > 0) return false;             // the rye is the whole point of the rye
  if (powerShields(amount)) return false;   // the bubble wrap, or the paper copy (powers.js)
  // DAMAGE TAKEN as a SUM of HP. P.hits is a COUNT of hits and always has
  // been — a 15 HP dog bite and the 101 HP timeout kill each add 1 to it. Both
  // are worth showing, so both are kept. Clamped because the subtraction below
  // can go past zero and the clock's killing blow is hpMax + 1.
  if (typeof Tally !== 'undefined') Tally.taken += Math.min(amount, Math.max(0, P.hp));
  P.hp -= amount;
  P.vx = pushDir * TUNE.knockX; P.runCap = 0;
  P.vy = -TUNE.knockY;
  P.grounded = false;
  P.knockT = TUNE.knockLock;
  P.invulnT = TUNE.invuln;
  P.cut = true;
  P.hits++;
  P.fxHurt = 1;
  // A HIT COSTS ONE THING (Evrtek, 2026-12-31: "I think I want it at 12 so that almost any hit will set you back a little bit").
  // It was 50, and nothing in the whole game hits that hard. One thing at a time, as the thief takes them: Express, then the
  // kind of mail, then a step of mail. Two shots in a row are two mistakes; one is never a wipe.
  //
  // THE MAIL TIER COMES DOWN BY ONE, not to nothing (Evrtek, 2026-09-23).
  // Under the old boolean a single hit at triple mail took you back to a bare
  // single envelope, which made the third tier worth about as much as the
  // second and turned two pickups into one mistake. A step down is a cost you
  // can feel and still fight with; a wipe is a punishment you stop risking.
  // It never goes below 1 — tier 1 is the weapon, not a power-up.
  if (amount >= TUNE.pwLoseAt) playerDropOne();
  powerLunch();
  if (P.hp <= 0) playerDie();
  return true;
}

function playerDropOne() {
  if (TUNE.pwLoseGrenades) P.grenades = 0;
  if (!P.pwExpress && !Powers.mail && P.mailTier <= 1) return;
  var x = P.x + P.w * 0.5, y = P.y + P.h * 0.4;
  // The Button Flap holds once, and is done up again at every flag: held for good, it would take the whole rule away from world 2 on.
  if (powerHas('button') && !P.flapped) {
    P.flapped = true;
    fxRing(x, y, TS * 2, PowerById.button.col); fxStar(x, y, 6, '#c8dcff'); sfx('lidBlock', x, y);
    return;
  }
  if (P.pwExpress) P.pwExpress = false;
  else if (Powers.mail) Powers.mail = '';
  else P.mailTier--;
  puff(x, y, 0, -220, 14, PAL.itemGlow);
  fxPaper(x, y, -P.facing, 8);
}

// ONE death, however it happened. Everything a death costs lives here, so a
// spike, a dog and a bottomless gap cannot drift apart — and they had: a gap
// routed straight to playerRespawn() and cost nothing whatever, not a life, not
// health, not even a counted death.
function playerDie() {
  if (Duo.on && duoDown()) return;             // the other one plays on (duo.js)
  // The story and the score run go down their own way (js/flow.js): no lives, half a second.
  if (typeof flowDeath === 'function' && flowDeath()) return;
  feelDeath();                 // the picture stays on where he fell for half a second (feel.js)
  P.hp = 0;
  P.deaths++;
  P.lives--;
  sfx('die');
  playerStripRun();
  if (P.lives < 0) {
    // THE RUN IS OVER. This used to set the flag and then carry straight on to
    // respawn and refill, so you played on forever with zero lives while the
    // clock sat stopped. Nothing read the flag. The tally is what it was for.
    P.lives = 0;
    if (typeof tallyEnd === 'function') tallyEnd('OUT OF LIVES');
    else { Level.over = true; Level.reason = 'OUT OF LIVES'; }
    return;
  }
  playerRespawn(false);
  playerRefill();
  if (Duo.on) duoBack();
}

// Evrtek, 2026-09-20, having played it: "if you take lethal damage but have not
// hit the checkpoint do you not start back at the beginning of the level, looks
// like you respawn in place."
//
// He was right, and it was not a decision. P.safeX is the last frame he stood
// on solid ground, updated EVERY frame, and it was written for the one case
// that wants it — being picked out of a gap and put back on the edge you walked
// off. Sharing it with the death case meant a death put you down exactly where
// you died: before the checkpoint it cost a life and the power-ups and nothing
// else at all. No ground, no time, no score. The measurement was 0.0 tiles lost
// at every position tested.
//
// `footingOnly` is that old behaviour, kept for the single case that still
// wants it: a free lift out of a gap when pitCostsLife is off. A real death
// never passes it.
// Back at a flag nothing touches him for two seconds. The enemies stay where they are when he dies, so whatever got him may
// be standing right there, and he has to see that before it gets him again.
var BACK_SAFE = 2;
function playerRespawn(footingOnly) {
  // No truck on a respawn: the arrival opens a STAGE, it is not a death screen.
  if (P.checkX >= 0) {
    P.x = P.checkX; P.y = P.checkY;            // the checkpoint wins either way
  } else if (footingOnly || !TUNE.deathSendsBack) {
    P.x = P.safeX; P.y = P.safeY;
  } else {
    P.x = World.spawn.x; P.y = World.spawn.y - P.h;
  }
  P.safeX = P.x; P.safeY = P.y; P.footY = P.y + P.h; P.lost = false;
  P.prevX = P.x; P.prevY = P.y;
  P.vx = P.vy = 0;
  P.pound = P.poundT = 0; P.kicked = false;
  P.knockT = 0; P.invulnT = footingOnly ? TUNE.invuln * 0.5 : Math.max(TUNE.invuln * 0.5, BACK_SAFE);
  P.airJumps = TUNE.airJumps | 0;
  playerUnride(); P.runCap = 0; P.airX = 0;
  if (!footingOnly) { thingsRespawn(); powersRespawn(); itemsReturn(); P.flapped = false; }
  foesRespawned();
  // Or the camera pans a hundred and seventy tiles back to the start, which is
  // a long time to watch. Guarded because the headless checkers load the
  // simulation without the renderer.
  if (typeof camSnap === 'function') camSnap();
}

function hazardPushDir() {
  // Push away from the middle of whichever hazard tile he is actually in.
  var x0 = Math.floor(P.x / TS), x1 = Math.floor((P.x + P.w - 0.001) / TS);
  var y0 = Math.floor(P.y / TS), y1 = Math.floor((P.y + P.h - 0.001) / TS);
  for (var y = y0; y <= y1; y++) {
    for (var x = x0; x <= x1; x++) {
      if (tileAt(x, y) === HAZARD) {
        var cx = x * TS + TS * 0.5;
        var pc = P.x + P.w * 0.5;
        if (Math.abs(pc - cx) < 1) return P.facing > 0 ? -1 : 1;
        return pc < cx ? -1 : 1;
      }
    }
  }
  return 0;
}

// EXPRESS speeds up the throw — the whole throw, pose included, not just the
// rate. If the power-up shortened the cooldown while the animation stayed the
// same length, the animation gate below would simply eat the power-up and
// EXPRESS would do nothing at all.
function tossRate() { return (P.pwExpress ? TUNE.expressRate : 1) * powerRate(); }

// How long a throw ACTUALLY takes to draw, read from the manifest rather than
// typed in a second time. This is the whole bug Evrtek reported on 2026-09-20:
// carrier.throw is 4 frames at 18 fps, which is 0.222 s, and the rate of fire
// was 0.16 s. A held button re-fired before the arm came back; animPlay ignores
// a request for the clip already playing, so the throw never restarted; and the
// clip does not loop, so it sat on its last frame. Arm out, letters pouring,
// nothing moving.
//
// SPR.clips is populated by the manifest at load, whether or not any art
// exists, so this is safe with an empty art folder and in the headless
// checkers. The fallback is only for a clip removed from the manifest entirely.
function tossAnimSecs() {
  var c = (typeof SPR !== 'undefined' && SPR.clips) ? SPR.clips['carrier.throw'] : null;
  return (c && c.fps > 0) ? c.frames / c.fps : 0.22;
}

// --- Thrown mail -----------------------------------------------------------
// A fixed pool. Nothing is allocated once the game is running.

var TOSS_MAX = 28;                              // for one; two have as many each
var Toss = { n: 0, a: [] };
(function () {
  for (var i = 0; i < TOSS_MAX * 2; i++)
    Toss.a.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, spin: 0, spinV: 0,
      // What it is (powers.js): its kind, what it does to an enemy and to a block, its
      // gravity, how much bigger it is than a letter, and whether it goes on through
      // enemies, with who it has already been through.
      k: '', dmg: 1, bdmg: 1, g: 0, r: 0, pass: false, seen: new Uint8Array(FOE_MAX),
      own: 0, leg: 0, t: 0, aim: 0, ox: 0, oy: 0, roll: 0, dir: 1,
      e: { x: 0, y: 0, w: 22, h: 22, vx: 0, vy: 0, grounded: false, hitX: 0, hitY: 0, dropThrough: false,
           ride: null, grip: 1, surfT: 0, airCap: 0, footDrop: 0, prevDrop: 0 } });
})();

function tossClear() { Toss.n = 0; }

function tossSpawn(spread) {
  if (Toss.n >= (Duo.on ? TOSS_MAX * 2 : TOSS_MAX)) return null;
  var m = Toss.a[Toss.n++];
  m.own = Duo.cur;                                      // whose it is
  var ax = P.aimX, ay = P.aimY;
  var ang = Math.atan2(ay, ax) + (spread || 0);
  var sp = TUNE.tossSpeed * (P.pwExpress ? TUNE.expressSpeed : 1);
  // Leave from the hand, not the middle of him, or a throw into a wall he is
  // standing against spawns inside it.
  var inv = (ax && ay) ? 0.70710678 : 1;
  m.x = P.x + P.w * 0.5 + ax * inv * (P.w * 0.5 + TS * 3 / 16);
  m.y = P.y + P.h * (P.crouch ? 0.42 : 0.34) + ay * inv * (TS * 3 / 8);
  m.vx = Math.cos(ang) * sp + P.vx * TUNE.tossInherit;
  m.vy = Math.sin(ang) * sp;
  m.life = TUNE.tossLife;
  m.spin = 0;
  m.spinV = (ax >= 0 ? 1 : -1) * (7 + Math.random() * 4);
  m.k = ''; m.dmg = Math.max(1, TUNE.mailDamage | 0); m.bdmg = 1; m.g = TUNE.tossGravity; m.r = 0;
  m.leg = 0; m.t = 0; m.mir = 0;                        // mir: how often a wall has sent it back
  m.pass = Powers.t.priority > 0 || Powers.mail === 'returnpost' || Powers.mail === 'heavy';
  if (m.pass) m.seen.fill(0);
  P.thrown++;
  return m;
}

// THREE TIERS OF THE ENVELOPE WEAPON. One letter, two, or three. THICK raises
// the tier; a hit of pwLoseAt lowers it by one; it never leaves 1..MAIL_TIER_MAX.
//
//   1  single    one letter straight down the aim line.
//   2  double    two, fanned ±thickSpread either side of it. Nothing goes down
//                the middle, which is what a double has always felt like.
//   3  triple    the CENTRE LETTER PLUS ±tier3Spread — the aim line is covered
//                and the fan opens WIDER than the double's. Reusing the double's
//                angle here would have put three letters inside the same 15°
//                and the third would have been invisible: the player would see
//                a slightly thicker double rather than a new weapon. A wider
//                fan trades some point-blank damage for reach across a lane,
//                which is the right shape for a top tier — it covers more of
//                the screen rather than simply hitting one thing harder.
var MAIL_TIER_MAX = 3;

function mailTier() { return Math.max(1, Math.min(MAIL_TIER_MAX, P.mailTier | 0)); }

function tossVolley() {
  var t = mailTier(), kind = powerMail();
  if (kind) { mailVolley(kind, t); return; }
  if (t >= 3) {
    tossSpawn(0);
    tossSpawn(-TUNE.tier3Spread);
    tossSpawn(TUNE.tier3Spread);
  } else if (t === 2) {
    tossSpawn(-TUNE.thickSpread);
    tossSpawn(TUNE.thickSpread);
  } else {
    tossSpawn(0);
  }
}

function tossKill(i) {
  var last = Toss.a[--Toss.n];
  var dead = Toss.a[i];
  Toss.a[Toss.n] = dead; Toss.a[i] = last;
}

function tossStep(dt) {
  for (var i = 0; i < Toss.n; i++) {
    var m = Toss.a[i];
    if (Duo.on) duoUse(m.own);
    m.life -= dt;
    if (m.life <= 0) { tossKill(i); i--; continue; }
    if (m.k && (m.k === 'heavy' ? heavyStep(m, dt) : mailSteer(m, dt))) { tossKill(i); i--; continue; }
    if (m.k === 'heavy') continue;
    m.vy += m.g * dt;
    // Sub-stepped so a fast letter cannot pass through a one-tile wall.
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(m.vx), Math.abs(m.vy)) * dt / (TS * 0.5)));
    var hit = false, wall = false;
    for (var s = 0; s < n && !hit; s++) {
      m.x += m.vx * dt / n;
      m.y += m.vy * dt / n;
      var mtx = Math.floor(m.x / TS), mty = Math.floor(m.y / TS);
      var mtv = tileAt(mtx, mty);
      if (m.leg && m.k === 'returnpost') foesTakeMail(m.x, m.y, m.vx >= 0 ? 1 : -1, m);     // on its way home nothing stops it
      else if (mtv === BREAK) { blockHit(mtx, mty, m.bdmg); hit = true; }
      else if (isBlocking(mtv)) hit = wall = true;
      else if (foesTakeMail(m.x, m.y, m.vx >= 0 ? 1 : -1, m)) hit = true;
      else if (thingsTakeMail(m)) hit = true;
      if (hit && m.k && mailGoesOn(m, wall)) { hit = wall = false; break; }
    }
    m.spin += m.spinV * dt;
    if (hit || m.x < 0 || m.x > World.px || m.y > World.py) {
      if (hit) fxPaper(m.x, m.y, m.vx > 0 ? -1 : 1, 2);
      // Paper on a wall. A block and an enemy each say their own thing.
      if (wall) sfx('mailHit', m.x, m.y);
      tossKill(i); i--;
    }
  }
}

// --- The package: a thrown, arcing, area weapon ----------------------------
// The second button was the drink; it is the SPECIAL button now, and this is
// what it does. Heavier than mail in every way — it arcs, it takes a moment,
// and it opens walls that letters cannot.

var NADE_MAX = 12;
var Nade = { n: 0, a: [] };
(function () {
  for (var i = 0; i < NADE_MAX; i++)
    Nade.a.push({ x: 0, y: 0, vx: 0, vy: 0, fuse: 0, spin: 0 });
})();

function nadeClear() { Nade.n = 0; }

function nadeThrow() {
  if (P.grenades <= 0 || Nade.n >= NADE_MAX) return false;
  P.grenades--;
  var g = Nade.a[Nade.n++];
  var ax = P.aimX, ay = P.aimY;
  var inv = (ax && ay) ? 0.70710678 : 1;
  g.x = P.x + P.w * 0.5 + ax * inv * (P.w * 0.5 + TS * 0.25);
  g.y = P.y + P.h * 0.32 + ay * inv * (TS * 3 / 8);
  g.vx = ax * inv * TUNE.nadeSpeed + P.vx * 0.3;
  g.vy = ay * inv * TUNE.nadeSpeed - (ay < 0 ? 0 : TS * 7.5);   // a flat throw still lobs
  g.fuse = TUNE.nadeFuse;
  g.spin = 0;
  return true;
}

function nadeKill(i) {
  var last = Nade.a[--Nade.n];
  var dead = Nade.a[i];
  Nade.a[Nade.n] = dead; Nade.a[i] = last;
}

function nadeBoom(x, y) {
  var r = TUNE.nadeRadius, dmg = TUNE.nadeDamage | 0;
  puff(x, y, 0, -80, 12, PAL.blast);
  fxBlast(x, y, r);
  fxPaper(x, y, 0, 7);
  feelHit(0.8, x, y); feelFlash('#fff2d0', 0.3, 0.12);
  foesBlast(x, y, r, dmg);
  thingsBlast(x, y, r);
  // Everything breakable inside the circle, not the square.
  var t0 = Math.floor((x - r) / TS), t1 = Math.floor((x + r) / TS);
  var u0 = Math.floor((y - r) / TS), u1 = Math.floor((y + r) / TS);
  for (var ty = u0; ty <= u1; ty++) {
    for (var tx = t0; tx <= t1; tx++) {
      var cx = tx * TS + TS * 0.5 - x, cy = ty * TS + TS * 0.5 - y;
      if (cx * cx + cy * cy <= r * r) blockHit(tx, ty, dmg);
    }
  }
  P.blasted++;
  sfx('blast', x, y);
}

function nadeStep(dt) {
  for (var i = 0; i < Nade.n; i++) {
    var g = Nade.a[i];
    g.fuse -= dt;
    g.vy += TUNE.nadeGravity * dt;
    g.spin += (g.vx >= 0 ? 9 : -9) * dt;
    var steps = Math.max(1, Math.ceil(Math.max(Math.abs(g.vx), Math.abs(g.vy)) * dt / (TS * 0.5)));
    var blew = false;
    for (var s = 0; s < steps && !blew; s++) {
      var nx = g.x + g.vx * dt / steps, ny = g.y + g.vy * dt / steps;
      var tvx = tileAt(Math.floor(nx / TS), Math.floor(g.y / TS));
      if (tvx === BREAK) blew = true;
      else if (isBlocking(tvx)) g.vx = -g.vx * TUNE.nadeBounce;
      else g.x = nx;
      var tvy = tileAt(Math.floor(g.x / TS), Math.floor(ny / TS));
      if (tvy === BREAK) blew = true;
      else if (isBlocking(tvy)) {
        // ON IMPACT, when the tune says so: a package that lands goes off where
        // it lands. It used to bounce and wait out a 1.3 s fuse, by which time
        // whatever it was thrown at had walked away (Evrtek, 2026-09-22: "the
        // special attack doesn't really do much"). The fuse still ends one
        // that never lands.
        if (TUNE.nadeImpact && g.vy > 0) blew = true;
        else { g.vy = -g.vy * TUNE.nadeBounce; g.vx *= 0.8; }
      }
      else g.y = ny;
      if (foesAt(g.x, g.y)) blew = true;
    }
    if (blew || g.fuse <= 0 || g.y > World.py + TS * 5) {
      if (g.y <= World.py + TS * 5) nadeBoom(g.x, g.y);
      nadeKill(i); i--;
    }
  }
}

// --- Step ------------------------------------------------------------------

// Does what he stands on let him through? Only there do down and jump together mean "drop". On the street they are a jump by a thumb
// that has sunk a little, and until 2026-12-23 they were nothing at all.
function playerOnPlank() {
  if (P.ride) return !!P.ride.sf.oneway;
  var row = Math.floor((P.y + P.h + 1) / TS), x1 = Math.floor((P.x + P.w - 0.001) / TS), plank = false;
  for (var x = Math.floor(P.x / TS); x <= x1; x++) { var v = tileAt(x, row); if (isBlocking(v)) return false; if (v === ONEWAY) plank = true; }
  return plank;
}

function playerStep(dt, now) {
  if (Duo.on) { duoPlayers(dt, now); return; }           // the two of them (duo.js)
  P.medium = null;
  powersStep(dt);
  thingsStep(dt, now);                    // the lifts first, so one carries him rather than chasing him
  playerMove(dt, now, true);
}
// P himself, one step. `alone`: his letters and packages with him; two carriers have theirs stepped once, for both.
var RUN_MOST = 1.4;           // coffee and running together, against his walk-about speed
function playerMove(dt, now, alone) {
  P.prevX = P.x; P.prevY = P.y;
  P.wasGrounded = P.grounded;

  if (P.coyoteT > 0) P.coyoteT -= dt;
  if (P.wallCoyoteT > 0) P.wallCoyoteT -= dt;
  if (P.wallLockT > 0) P.wallLockT -= dt;
  if (P.knockT > 0) P.knockT -= dt;
  if (P.invulnT > 0) P.invulnT -= dt;
  if (P.tossCd > 0) P.tossCd -= dt;
  if (P.ryeT > 0) P.ryeT -= dt;
  if (P.gotItemT > 0) P.gotItemT -= dt;
  if (P.lateT > 0) { P.lateT -= dt; P.lateV -= TUNE.gravity * dt; }

  if (P.knockT > 0) inputHold(dt);        // knocked about, he can do nothing: what he pressed waits for the end of it
  inputMerge();
  var ix = Input.x, iy = Input.y;
  // The truck sequence owns him completely; nothing he presses reaches the game.
  if (stageLocksInput()) { ix = 0; iy = 0; }
  if (ix !== 0 && P.knockT <= 0) P.facing = ix;

  // --- Size, crouch, and standing back up --------------------------------
  // Height is a slider, so it can change under him at any moment. Feet stay
  // planted whatever happens: the box grows and shrinks upward.
  P.w = Math.max(12, TUNE.bodyW | 0);
  var standH = standHeight(), crouchH = crouchHeight();

  // Down plus jump drops through a stand-through platform; down alone crouches,
  // and a held direction does not cancel it, because crawling is the whole
  // point of a crouch tunnel.
  poundAsk(iy, now);
  P.dropThrough = iy > 0 && Input.jump.held && !P.pound || stageDrops();
  var wantCrouch = P.grounded && iy > 0 && !P.dropThrough;

  if (wantCrouch) P.crouch = true;
  else if (P.crouch) {
    // Only stand up if there is somewhere to put his head.
    var upY = P.y + P.h - standH;
    if (!blockedBox(P.x, upY, P.w, standH)) P.crouch = false;
  }
  var targetH = P.crouch ? crouchH : standH;
  if (P.h !== targetH) { P.y += (P.h - targetH); P.h = targetH; }

  // --- Aim ----------------------------------------------------------------
  // Eight directions, locked to 45 degrees. Crouched, he throws flat — a throw
  // into the floor is no use to anybody.
  if (P.crouch || (ix === 0 && iy === 0)) { P.aimX = P.facing; P.aimY = 0; }
  else { P.aimX = ix; P.aimY = iy; }

  // --- Walls -------------------------------------------------------------
  // Touching a wall is not the same as being on one. You are only ON it if you
  // pressed into it — otherwise running off the end of a ledge glues you to the
  // edge you just left, and the game starts fighting the direction you are
  // holding. That bug is invisible in a screenshot and obvious in the hands.
  P.wallDir = 0;
  if (!P.grounded) {
    if (touchingWall(P, -1)) P.wallDir = -1;
    else if (touchingWall(P, 1)) P.wallDir = 1;
  }

  var stuckToWall = false;
  if (P.wallDir !== 0) {
    if (ix === P.wallDir) {
      P.onWall = true; P.wallStickT = 0;
    } else if (P.onWall) {
      // Holding away does not peel you off instantly.
      P.wallStickT += dt;
      if (P.wallStickT >= TUNE.wallStick) P.onWall = false;
      else if (ix === -P.wallDir) stuckToWall = true;
    }
  } else {
    P.onWall = false; P.wallStickT = 0;
  }
  if (P.onWall) {
    P.lastWallDir = P.wallDir;
    P.wallCoyoteT = TUNE.wallCoyote;
  }

  // --- Horizontal --------------------------------------------------------
  var atApex = !P.grounded && Math.abs(P.vy) < TUNE.apexSpeed;
  var canSteer = P.wallLockT <= 0 && P.knockT <= 0 && !stuckToWall && !P.pound;
  var fast = powerRun();                  // coffee, or the umbrella holding him back; 1 without either
  // THE RUN (Evrtek, 2026-12-31): hold it and he goes faster. Begun in the air too, and once begun kept until he lands.
  P.runOn = P.grounded ? Input.run.held && !P.crouch : P.runOn || Input.run.held;
  if (P.runOn) fast = Math.max(fast, Math.min(RUN_MOST, fast * TUNE.runFast));
  var speedCap = TUNE.maxRun * fast * (P.crouch ? TUNE.crouchSpeed : 1);
  if (P.runCap > 0) { playerRush(dt); if (P.runCap > speedCap && ix * P.vx > 0 && !P.crouch) speedCap = P.runCap; }
  else if (P.ride && P.ride.sf.rush > 0) playerRush(dt);
  // Speed a moving thing gave him is his until he lands (surfaceCap, things.js).
  if (!P.grounded && P.airCap > speedCap && ix * P.vx > 0) speedCap = P.airCap;
  if (P.medium) speedCap = P.medium.cap(speedCap);
  if (canSteer && ix !== 0) {
    var target = ix * speedCap;
    var a;
    if (P.grounded) {
      var reversing = (P.vx !== 0) && ((P.vx > 0) !== (ix > 0));
      if (reversing && !P.crouch && Math.abs(P.vx) > TUNE.maxRun * 0.5) P.turnT = 0.22;      // heels in, round, and off: the picture of it goes on a little longer
      a = (reversing ? TUNE.turnAccel : TUNE.groundAccel) * powerGrip(P.grip);
    } else {
      a = (P.vx * ix < 0 ? Math.max(TUNE.airTurn, TUNE.airAccel) : TUNE.airAccel) * (atApex ? TUNE.apexControl : 1);
    }
    P.vx = approach(P.vx, target, a * dt);
  } else if (P.knockT <= 0 && P.wallLockT <= 0) {
    var f = P.grounded ? TUNE.groundFriction * powerGrip(P.grip) : TUNE.airFriction;
    P.vx = approach(P.vx, 0, f * dt);
  }

  if (P.runOn && P.grounded && Math.abs(P.vx) > TUNE.maxRun * 1.1 && ((P.rushN = (P.rushN | 0) + 1) % 7) === 0 && typeof fxDust === 'function')
    fxDust(P.x + P.w * 0.5, P.y + P.h + (P.footDrop || 0), P.vx > 0 ? -1 : 1, 1);

  // --- Jump --------------------------------------------------------------
  if (P.medium && !stageLocksInput() && P.knockT <= 0) P.medium.jump(now, iy);
  // One buffered press, resolved against ground, then wall, then air. Ground
  // wins when you are standing next to a wall, which is what a player means.
  // Not during a slam: the press waits for the ground.
  if (!stageLocksInput() && P.knockT <= 0 && !P.pound && !surfaceHolds(P) && btnBuffered(Input.jump, now, TUNE.jumpBuffer)) {
    if (P.grounded || P.coyoteT > 0) {
      if (!P.dropThrough || !playerOnPlank()) {
        P.vy = -TUNE.jumpVel * powerJump() * (P.tramT > 0 ? duoSpring() : 1);
        P.grounded = false; P.coyoteT = 0; P.cut = false; P.leastT = TUNE.jumpLeast;
        P.fxJump = 1;
        surfaceLeave(P, true);            // with the speed of whatever he was standing on
      }
      btnConsume(Input.jump);
    } else if (P.lateT > 0) {
      // An awning threw him a blink ago and he meant the high one.
      P.vy = -P.lateV; P.lateT = 0; P.fxJump = 1;
      btnConsume(Input.jump);
    } else if (P.onWall || P.wallCoyoteT > 0) {
      var d = P.onWall ? P.wallDir : P.lastWallDir;
      P.vy = -TUNE.wallJumpY;
      P.vx = -d * TUNE.wallJumpX;
      P.facing = -d;
      P.wallLockT = TUNE.wallLock;
      P.wallCoyoteT = 0; P.wallStickT = 0; P.onWall = false; P.cut = false;
      if (TUNE.wallRefresh) P.airJumps = TUNE.airJumps | 0;
      P.fxWall = 1; P.kicked = true;      // off a wall is a second jump too, for the slam: beside a stack of boxes it is the one he gets
      btnConsume(Input.jump);
    } else if (P.airJumps > 0 && !(Duo.on && duoAbove())) {
      if (TUNE.airJumpZero && P.vy > 0) P.vy = 0;
      P.vy = -TUNE.airJumpVel;
      P.airJumps--;
      P.cut = false; P.leastT = TUNE.airJumpLeast;
      if (ix * P.vx < 0 && P.wallLockT <= 0) P.vx *= 0.35;        // the other way: he goes there now, not in a while
      P.fxJump = 2;
      btnConsume(Input.jump);
    }
  }

  // Variable height: the whole of it is one multiply on release.
  if (P.leastT > 0) P.leastT -= dt;
  else if (!Input.jump.held && P.vy < 0 && !P.cut) {
    P.vy *= TUNE.jumpCut;
    P.cut = true;
  }

  // --- Throw --------------------------------------------------------------
  // Held fires on a cooldown; a fresh press inside the buffer fires as soon as the arm is back. The buffer is as long as the cooldown
  // (it was 0.12 s against 0.28, and a quick tap in between vanished: Evrtek, 01-01, "not every button press was being captured").
  if (!stageLocksInput() && P.knockT <= 0 && P.tossCd <= 0 && !P.pound && mailReady() &&
      (Input.toss.held || btnBuffered(Input.toss, now, TUNE.tossBuffer))) {
    btnConsume(Input.toss);
    tossVolley();
    var tr = tossRate(), ta = tossAnimSecs() / tr;
    // The gate is whichever is longer: the rate of fire you asked for, or the
    // time the throw actually takes to draw. They used to be independent and
    // they disagreed — see tossAnimSecs().
    P.tossCd = TUNE.tossAnimGate ? Math.max(TUNE.tossCooldown / tr, ta)
                                 : TUNE.tossCooldown / tr;
    P.tossCd /= mailRate();
    P.fxToss = 1;
    P.fxTossAnim = ta; P.tossY = P.aimY;
    P.tossReplay = true;        // animPlay dedupes by name; this forces a restart
  }

  // The SPECIAL button. One press, one package — never held down.
  if (!stageLocksInput() && P.knockT <= 0 && btnBuffered(Input.drink, now, 0.12)) {
    btnConsume(Input.drink);
    // fxToss 2, not 1: the puff is the same, but 1 is what tells the sound
    // to play a letter's throw, and a package has its own ('nade').
    if (nadeThrow()) { P.fxToss = 2; sfx('nade'); }
  }

  // --- Gravity -----------------------------------------------------------
  var g = P.vy < 0 ? TUNE.gravity : TUNE.fallGravity;
  if (atApex) g *= TUNE.apexGravity;
  if (P.medium) P.medium.fall(dt, iy); else P.vy += g * dt;

  P.sliding = false;
  if (P.pound) poundFall(dt);
  else if (!P.medium && !P.grounded && P.onWall && P.vy > 0) {
    P.sliding = true;
    if (!powerHang(dt) && P.vy > TUNE.wallSlide) P.vy = TUNE.wallSlide;
  }
  if (P.vy > TUNE.maxFall && !P.pound) P.vy = TUNE.maxFall;
  if (P.pound) P.floating = false;
  else if (P.medium) P.floating = false; else powerFloat(dt);

  // --- Move and resolve --------------------------------------------------
  // THE AIR MOVES TOO. A wind carries him beside his own speed instead of
  // changing it, so running, steering and the jump keep their numbers inside
  // one. Whatever blows sets airX every tick (wind, w07-things.js); it dies here.
  if (P.airX) {
    if (!(P.ride && P.ride.sf.tilt)) { var own = P.vx, ownY = P.vy; moveEntity(P, P.airX * dt, 0); P.vx = own; P.vy = ownY; }
    P.airX = approach(P.airX, 0, (P.grounded ? 3600 : 700) * dt);
  }
  P.impact = P.vy;
  // Tiles, and then whatever moves (surfaceMove, things.js): in a level with no
  // things it is moveEntity and nothing else.
  var landed = !P.inside && surfaceMove(P, dt);         // shut up in something, he goes where it puts him
  P.grounded = landed;
  if (P.pound === 2) { if (landed) poundLand(); else if (P.vy <= 0 || P.medium || P.inside || P.ride) P.pound = 0; }
  if (landed) {
    P.kicked = false;
    if (!P.wasGrounded) P.fxLand = 1;
    P.coyoteT = TUNE.coyote;
    P.airJumps = TUNE.airJumps | 0;
    P.cut = true;
  }

  // --- Hazards -----------------------------------------------------------
  if (P.invulnT <= 0 && overlapsHazard(P)) {
    playerHurt(TUNE.hazardDamage, hazardPushDir());
  }

  // Last safe footing, for the respawn that a bottomless gap earns you.
  if (P.grounded && !P.ride && !overlapsHazard(P) && P.knockT <= 0) {
    P.safeX = P.x; P.safeY = P.y - TS * 0.125;
  }
  // Out of the world. This used to call playerRespawn() directly, which meant
  // the three bottomless gaps in level 1 were the safest places in it: no life,
  // no health, not even a counted death, and you were set back on the edge you
  // walked off. It is a death now, and goes through the one door like the rest.
  var sole = P.y + P.h;
  // A wall he clings to is no footing: over nothing he may kick himself back up out of the hole, but he does not slide down it for twenty seconds.
  if (landed || P.medium || P.inside || P.ride) { P.footY = sole; P.lost = false; }
  else if (sole <= P.footY + TS * 8) P.lost = false;
  else if (P.vy > 0) P.lost = fallNothing(sole);
  if (P.y > World.py + TS * 10 || (P.lost && P.y > P.footY + TS * (P.sliding ? FALL_SEEN + 4 : FALL_DEAD))) {
    if (TUNE.pitCostsLife) playerDie();
    else playerRespawn(true);
  }

  if (alone) { tossStep(dt); nadeStep(dt); }

  P.state = P.knockT > 0 ? 'knock' : P.crouch ? 'crouch'
    : P.grounded ? 'ground' : P.sliding ? 'slide' : 'air';

  if (!(P.mateT > TUNE.coyote && P.vy >= 0)) playerAnim(dt);        // on the other one's head duoStand moves his legs
}

// --- The satchel slam (Evrtek, 01-01: "a ground pound within the system ... a double jump required") -----------------
// In the air, his second jump spent, down held and a fresh press on throw ("press down and shoot"): he swings the full satchel over his head
// and slams it into the ground. It goes through boxes, hurts what it lands on and shakes what stands beside that. From a first jump, or with
// throw simply held on, down still throws downwards. Anything that throws him up, takes hold of him or hurts him ends it.
function poundAsk(iy, now) {
  // Slower than he falls: something took hold of him since (steam, a gust, a spring, the other one's jump).
  if (P.pound && (P.knockT > 0 || P.grounded || P.medium || P.inside || stageLocksInput() || (P.pound === 2 && P.vy < TUNE.poundSpeed * 0.6))) P.pound = 0;
  if (iy <= 0 || !TUNE.poundOn || P.pound || P.grounded || P.coyoteT > 0 || P.knockT > 0 || P.medium || P.inside || P.ride || (P.airJumps >= (TUNE.airJumps | 0) && !P.kicked) || stageLocksInput() || !btnBuffered(Input.toss, now, 0.12)) return;
  btnConsume(Input.toss);
  P.pound = 1; P.poundT = TUNE.poundHang; P.poundN = 0; P.vx *= 0.25; P.vy = -60; P.cut = true; P.onWall = false;
  sfx('toss_heavy', P.x, P.y);
}
function poundFall(dt) {
  P.sliding = false; P.vx = approach(P.vx, 0, 900 * dt);
  if (P.pound === 1) {
    P.poundT -= dt; P.vy = -60;
    if (P.poundT > 0) return;
    P.pound = 2;
  }
  P.vy = TUNE.poundSpeed;
  // The boxes under him, row by row, before he gets there.
  var feet = P.y + P.h, r0 = Math.floor(feet / TS), r1 = Math.floor((feet + P.vy * dt + 1) / TS), c0 = Math.floor((P.x + 2) / TS), c1 = Math.floor((P.x + P.w - 2) / TS), r, c, n;
  for (r = r0; r <= r1 && P.poundN < TUNE.poundDrill; r++) {
    for (n = 0, c = c0; c <= c1; c++) if (tileAt(c, r) === BREAK) { blockHit(c, r, 99); n++; }
    // One more to either side, so a big stack is a way through and not a shaft.
    if (n) { P.poundN++; if (tileAt(c0 - 1, r) === BREAK) blockHit(c0 - 1, r, 99); if (tileAt(c1 + 1, r) === BREAK) blockHit(c1 + 1, r, 99); }
    for (c = c0; c <= c1; c++) if (isBlocking(tileAt(c, r))) return;       // something harder beside them: that is where it ends
  }
}
// Down. dull: on somebody's head, and the floor is not shaken.
function poundLand() {
  var x = P.x + P.w * 0.5, y = P.y + P.h, r = TUNE.poundReach * TS, i, f, c, row = Math.floor((y + 2) / TS);
  P.pound = 0; P.poundT = 0.34; P.vx = 0; P.landT = 0.2;
  for (i = 0; i < Foes.n; i++) {                         // who stands on the same floor, close by
    f = Foes.a[i];
    if (!f.alive || foeUntouchable(f) || Math.abs(f.y + f.h - y) > TS * 0.9 || f.x > x + r || f.x + f.w < x - r) continue;
    poundHurt(f, false);
  }
  for (i = 0; i < Things.n; i++) if (Things.a[i].kind === (typeof TH_CLOUD === 'undefined' ? -1 : TH_CLOUD) && P.ride === Things.a[i]) break;
  if (i === Things.n) thingsBlast(x, y + 2, TS * 0.9);   // a switch, a lid, a lever under it; a cloud it only dents, or it would drop him
  for (c = Math.floor((P.x + 2) / TS); c <= Math.floor((P.x + P.w - 2) / TS); c++) if (tileAt(c, row) === BREAK) blockHit(c, row, 99);
  feelHit(0.5, x, y); fxRing(x, y - 4, r * 0.8, '#f0e8d8'); fxCloud(x - 12, y, -1, 4); fxCloud(x + 12, y, 1, 4); fxPaper(x, y - 10, 0, 7);
  if (typeof feelShake === 'function') feelShake(0.45);
  sfx('blast', x, y);
}
// A boss takes it the way he takes a letter: if his mouth is shut, it is shut. On everybody else it comes from above: no lid helps.
function poundHurt(f, top) {
  var dir = P.x + P.w * 0.5 < f.x + f.w * 0.5 ? 1 : -1;
  FoeAt.x = P.x + P.w * 0.5; FoeAt.y = f.y;
  foeHurt(f, TUNE.poundDamage | 0, f.def.boss ? dir : f.facing, f.def.boss ? 'mail' : 'blast');
  if (!top && f.alive && !f.def.boss && f.def.stun !== 0) { f.stunT = Math.max(f.stunT, 0.8); if (!f.def.heavy && !f.def.flies) { f.vx = 0; f.vy = -260; f.grounded = false; } }
}

// NO HOLE IS DEEPER THAN THE DEEPEST ONE OF 1-1. There it is 22 tiles from the lip to the foot of the picture and ten more out of sight: a
// second and a bit, and he is back. A level as high as a mountain let him fall past nothing for more than four. So a fall that
// nothing below can end is over where it would be over there, and the picture (camStep, js/render.js) goes no deeper with him than there.
var FALL_SEEN = 22, FALL_DEAD = 32;                     // tiles below his last footing
var FALL_HOLDS = { water: 1, updraft: 1, propeller: 1, tube: 1, cannon: 1, paternoster: 1, icefall: 1, snowgap: 1 };   // no floor, and yet they catch him

// True if there is no floor, no thorn bed and no machine left that he could come down on: everywhere he could still steer to is looked at,
// a tile sideways for each tile he falls and twelve to begin with. When in doubt it is false, and he falls on.
function fallNothing(sole) {
  var i, t, d, x, y, c = Math.floor((P.x + P.w * 0.5) / TS), k = 1 + Math.ceil(Math.abs(P.vx) / Math.max(400, P.vy)), any;
  for (i = 0; i < Things.n; i++) {
    t = Things.a[i]; d = t.def;
    if (t.gone || !(d.surface || FALL_HOLDS[t.kind]) || t.y + t.h < P.y) continue;
    if (P.x > t.x - TS * 28 && P.x < t.x + t.w + TS * 28) return false;
  }
  y = Math.max(0, Math.floor(sole / TS) - 4);
  var lo = Math.max(0, c - 90), hi = Math.min(World.w - 1, c + 90), n = hi - lo + 1, now = fallRow(0, n), next, j, flip = 0;
  for (x = c; x >= lo && x > c - 12 && fallOpen(x, y); x--) now[x - lo] = 1;
  for (x = c; x <= hi && x < c + 12 && fallOpen(x, y); x++) now[x - lo] = 1;
  if (!fallOpen(c, y)) return false;                    // squeezed past a corner: ask again in a moment
  for (y++; y < World.h; y++) {
    next = fallRow(flip = 1 - flip, n); any = false;
    for (i = 0; i < n; i++) {
      if (!now[i]) continue;
      if (!fallOpen(i + lo, y)) return false;            // a floor right under a place he can get to
      for (j = Math.max(0, i - k); j <= i + k && j < n; j++) if (!next[j] && fallOpen(j + lo, y)) next[j] = 1;
      any = true;
    }
    if (!any) return false;
    now = next;
  }
  return true;
}
function fallOpen(x, y) { return World.t[wIdx(x, y)] === EMPTY; }
var FallRows = [new Uint8Array(181), new Uint8Array(181)];
function fallRow(i, n) { var a = FallRows[i]; for (var k = 0; k < n; k++) a[k] = 0; return a; }

// Which clip the carrier should be playing. One place, so the art and the state
// machine cannot drift: every state the physics can be in has exactly one
// answer here, and the renderer never has to guess.
// The moves that came later: the old pose until the new one is painted and here. All of it is for the eye; no control waits for a picture.
function poseOr(clip, other) { return typeof sprHas === 'function' && sprHas(clip) ? clip : other; }
function poseThrow(air, pace) {
  var up = P.tossY < 0, down = P.tossY > 0;             // the way it was thrown, whatever he holds by now
  if (P.crouch) return poseOr('carrier.crouchThrow', 'carrier.throw');
  if (air) return up ? poseOr('carrier.airThrowUp', 'carrier.throwUp') : down ? poseOr('carrier.airThrowDown', 'carrier.throwDown') : poseOr('carrier.airThrow', 'carrier.throw');
  if (!up && !down && pace > 0.55) return poseOr('carrier.runThrow', 'carrier.throw');
  return up ? 'carrier.throwUp' : down ? 'carrier.throwDown' : 'carrier.throw';
}
function playerAnim(dt) {
  if (P.poundT > 0 && !P.pound) P.poundT -= dt;
  if (!P.anim) P.anim = animMake();
  var clip, pace = Math.abs(P.vx) / TUNE.maxRun;
  // On an enemy's head that is a floor, he is only told so after this runs.
  var air = !P.grounded && !(P.onHat >= 0 && P.vy >= 0);
  // THE SHORT POSES. A landing shows for a sixth of a second if he stays put and
  // for two frames if he is running on: any longer and the legs lag the ground.
  // Nothing here delays a control; the next thing he does replaces the pose.
  if (P.fxLand && P.impact > 420) P.landT = pace > 0.55 ? 0.035 : 0.16;
  if (P.fxWall) P.kickT = 0.15;
  if (P.ryeT > TUNE.ryeTime - dt * 1.5) P.drinkT = 0.6;
  if (P.landT > 0) P.landT -= dt;
  if (P.turnT > 0) P.turnT = air ? 0 : P.turnT - dt;
  if (P.kickT > 0) P.kickT -= dt;
  if (P.drinkT > 0) P.drinkT -= dt;
  if (P.knockT > 0) clip = 'carrier.hurt';
  else if (Stage.phase === ST_INTRO_OUT) clip = 'carrier.exitTruck';
  // Delivered: he has earned it, and the truck takes a second and a half to come.
  else if (Stage.phase >= ST_OUTRO_DRIVE && Stage.phase <= ST_OUTRO_DOOR && P.grounded && pace < 0.04) clip = 'carrier.victory';
  // THE WALL SLIDE BEATS THE THROW, and it did not before. A slide is a whole
  // body pressed flat against a wall and a throw is an arm swung away from one;
  // they cannot both be true of the same pixels. With the throw on top and a
  // held button renewing it every frame, hugging a wall and leaning on the
  // button showed a frozen throw pose for the entire descent and the slide was
  // never drawn at all. The letter still leaves — fxToss and the sound are the
  // tell — but what you SEE is what he is doing, which is sliding.
  else if (P.pound) clip = poseOr(P.pound === 1 ? 'carrier.poundUp' : 'carrier.pound', P.pound === 1 ? 'carrier.doubleJump' : 'carrier.land');
  else if (P.poundT > 0 && P.grounded && pace < 0.3) clip = poseOr('carrier.poundHit', 'carrier.land');
  else if (P.sliding) clip = 'carrier.wallSlide';
  else if (surfaceHolds(P)) clip = 'carrier.land';     // knees bent in the dip of an awning
  // On his hands and knees with no room to get up, he throws from there: the
  // standing throw would put his head through the ceiling.
  else if (P.fxTossAnim > 0 && !(P.crouch && poseOr('carrier.crouchThrow', '') === '' && blockedBox(P.x, P.y + P.h - standHeight(), P.w, standHeight()))) clip = poseThrow(air, pace);
  else if (air && P.kickT > 0) clip = 'carrier.wallKick';
  else if (air) clip = P.vy < 0 ? (P.airJumps < (TUNE.airJumps | 0) ? 'carrier.doubleJump' : 'carrier.jump')
                                        : 'carrier.fall';
  else if (P.crouch) clip = Math.abs(P.vx) > TUNE.maxRun * 0.04 ? 'carrier.crawl' : 'carrier.crouch';
  else if (P.turnT > 0 && poseOr('carrier.turn', '')) clip = 'carrier.turn';
  else if (P.landT > 0) clip = 'carrier.land';
  else if (pace > 0.55) clip = poseOr('carrier.sprint', 'carrier.run');
  else if (pace > 0.04) clip = poseOr('carrier.stride', 'carrier.walk');
  else if (P.drinkT > 0) clip = 'carrier.drink';
  else if (Powers.cheerT > 0) clip = 'carrier.victory';     // something of his for good
  else clip = 'carrier.idle';
  if (P.medium && P.medium.clip) clip = P.medium.clip(clip);
  if (P.fxTossAnim > 0) P.fxTossAnim -= dt;
  // A throw RESTARTS on every throw. animPlay deliberately ignores a request
  // for the clip already playing — which is right for a run cycle and exactly
  // wrong for a one-shot fired twice in a row.
  var isThrow = /hrow/.test(clip);
  var again = isThrow && P.tossReplay, turned = P.anim.clip !== clip;
  animPlay(P.anim, clip, again);
  if (clip === 'carrier.runThrow' && (again || turned)) P.anim.t = 1.01 / 18;        // the arm is already back: the letter leaves now
  P.tossReplay = false;
  // Stepped at the express rate so the pose keeps pace with the rate of fire.
  animStep(P.anim, isThrow ? dt * tossRate() : P.runOn && (clip === 'carrier.run' || clip === 'carrier.sprint') ? dt * Math.max(1, pace) : dt);
}
