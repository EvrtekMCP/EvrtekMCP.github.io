'use strict';
// ---------------------------------------------------------------------------
// How a stage starts and how it ends.
//
// Evrtek's brief: the mail truck drives into frame, a door opens, and the
// carrier jumps out. When the boss goes down the same truck comes back, the
// door opens, and he gets in. A level with no boss ends the same way when he
// reaches its pickup marker (2026-09-26) — see stagePickup.
//
// It matters more than it sounds. A level that begins with the player already
// standing there begins nowhere; a level that begins with an arrival has a
// place and a reason. The whole sequence costs the player no input and about
// three seconds, and it is the only part of the game he cannot fail.
//
// The player has no control for the length of it. That is deliberate and it is
// why every phase here is short.
// ---------------------------------------------------------------------------

var ST_INTRO_DRIVE = 0, ST_INTRO_DOOR = 1, ST_INTRO_OUT = 2,
    ST_PLAY = 3,
    ST_OUTRO_DRIVE = 4, ST_OUTRO_DOOR = 5, ST_OUTRO_IN = 6, ST_DONE = 7,
    ST_LEAVE = 8;          // no truck: he walks out through a door (stageLeave)

var Stage = {
  phase: ST_PLAY,
  t: 0,
  lock: false,           // the player has no control while this is true
  truckX: 0, truckY: 0,  // the truck's own position, in world pixels
  truckFrom: 0, truckTo: 0,
  door: 0,               // 0 shut, 1 fully open
  shown: true,           // is the carrier drawn
  endX: 0, endY: 0,      // where the outro truck parks
  away: -1,              // seconds since he hopped out: the truck backs off behind him (drawing only, js/render.js); -1 = no truck
  pickupDue: false,      // he crossed the pickup while hopping out; the truck comes as play begins
  voiced: -1             // the phase whose sound has been played (stageVoice)
};

function stageBegin() {
  Stage.phase = ST_INTRO_DRIVE;
  Stage.t = 0;
  Stage.lock = true;
  Stage.door = 0;
  Stage.shown = false;
  P.facing = 1;                                  // whichever way he looked when the last level ended
  // It arrives from off screen to the left and parks just short of him, so the
  // first thing the player sees moving is the thing he is about to get out of.
  Stage.truckTo = World.spawn.x - TUNE.truckPark;
  Stage.truckFrom = Stage.truckTo - TUNE.truckRunUp;
  Stage.truckX = Stage.truckFrom;
  Stage.truckY = World.spawn.y;
  Stage.endX = 0; Stage.endY = 0;
  Stage.pickupDue = false;
  Stage.away = -1;
  Stage.voiced = -1;
  // At boot this runs BEHIND the title screen, which has its own track; the
  // title hands over to the level's when it is pressed (title.js).
  musicPlay((typeof titleActive === 'function' && titleActive()) ? 'title' : typeof flowTrack === 'function' ? flowTrack(false) : 'level');
}

// Called the moment the Postmaster goes down — and, since 2026-09-26, the
// moment he reaches a pickup marker (stagePickup, below). ONE outro for both
// endings: this function and everything stageStep does after it.
//
// With no arguments it parks beside HIM, which is the boss's ending exactly as
// it always was. Given an anchor — a point on the ground, in world pixels — it
// parks beside that instead, with the same TUNE numbers from there on.
function stageFinish(atX, atFeet) {
  if (Stage.phase !== ST_PLAY) return;
  Stage.phase = ST_OUTRO_DRIVE;
  Stage.t = 0;
  Stage.away = -1;
  Stage.lock = true;
  Stage.door = 0;
  // It comes in from the right this time, and parks beside wherever he is
  // standing when the fight ends.
  var ax = (atX === undefined) ? P.x + P.w * 0.5 : atX;
  Stage.truckY = (atFeet === undefined) ? stageGround(ax, P.y + P.h) : atFeet;
  Stage.truckTo = Math.min(ax + TUNE.truckPark, stageWall(ax, Stage.truckY) - 128 - TUNE.truckDoorX - P.w * 0.5);
  if (atX === undefined) stageBeside(ax);
  Stage.truckFrom = Stage.truckTo + TUNE.truckRunUp;
  Stage.truckX = Stage.truckFrom;
}

// Nobody parks on the loser: the ride (256 px of it) stops beside him, on the side nearer to where it was going, if there is
// whole ground for it there and he can walk to its door in time. Otherwise it stays where it was, in front of him.
function stageBeside(px) {
  var off = TUNE.truckDoorX + P.w * 0.5, row = Math.floor((Stage.truckY + 1) / TS);
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i], mid = Stage.truckTo + off, l = f.x - 20, r = f.x + f.w + 20, best = 0;
    if (!f.def.boss || f.alive || mid + 128 <= l || mid - 128 >= r || f.y > Stage.truckY || f.y + f.h < Stage.truckY - 192) continue;
    for (var s = -1; s <= 1; s += 2) {
      var m = s < 0 ? l - 128 : r + 128, ok = Math.abs(m - px) < 420;
      for (var c = Math.floor((m - 124) / TS); ok && c <= Math.floor((m + 124) / TS); c++) ok = isBlocking(tileAt(c, row)) && !isBlocking(tileAt(c, row - 1)) && !isBlocking(tileAt(c, row - 2));
      if (ok && (!best || Math.abs(m - mid) < Math.abs(best - mid))) best = m;
    }
    if (best) Stage.truckTo = best - off;
    return;
  }
}

// The ground under him, for the truck to stand on. He wins half his fights in mid-jump, or up on a shelf: a truck wants whole
// ground, and over a hole the nearest of it. Standing on the ground it is where he stands.
function stageGround(x, feet) {
  var c = Math.floor(x / TS), top = Math.max(0, Math.floor((feet - 1) / TS));
  for (var k = 0; k < 25; k++) {
    var col = c + (k & 1 ? -((k + 1) >> 1) : k >> 1);
    if (col < 0 || col >= World.w) continue;
    for (var r = Math.max(1, top); r < World.h; r++) if (tileAt(col, r) === SOLID && tileAt(col, r - 1) !== SOLID) return r * TS;
  }
  return feet;
}

// Up on something while the truck waits below: he drops through whatever lets him (player.js asks).
function stageDrops() {
  return (Stage.phase === ST_OUTRO_DRIVE || Stage.phase === ST_OUTRO_DOOR || Stage.phase === ST_OUTRO_IN) && Stage.truckY - P.y - P.h > TS * 0.75;
}

// Where the first wall to the right of here begins (the level's end is one): the ride stops in front of it, all 256 px of it.
function stageWall(x, feet) {
  var c = Math.floor(x / TS), row = Math.floor((feet - 1) / TS), end = c + 26;
  for (c++; c < end && c < World.w; c++) if (isBlocking(tileAt(c, row - 1)) && isBlocking(tileAt(c, row - 2))) break;
  return c * TS;
}

// HAS HE REACHED THE PICKUP?  [CLU, 2026-09-26 — Evrtek's to overrule]
//
// His MIDDLE CROSSING THE MARKER'S COLUMN, at any height, in either direction.
// The same line the arena's entry column draws, so a level author learns one
// rule for both endings. A column rather than a box because a box can be
// jumped over, and a missed pickup is a level with no way out of it; a column
// can only be crossed. Swept from where he was the frame before (P.prevX —
// playerStep sets it, and a respawn resets it, so being put down past the
// marker does not count as crossing it), so no speed can step over it.
//
// WHEN it counts: from the moment he hops out of the truck. The hop is real
// physics and he can land past a marker placed close to the spawn — which is
// exactly what the editor's Play-at-the-cursor does when the author puts the
// cursor on the pickup to watch the ending — so a crossing in the hop is kept
// (Stage.pickupDue) and the truck is called the frame play begins; stageFinish
// only ever runs from play. The drive-in never counts: he is carried along
// with the truck then, from far off to the left, not walking anywhere.
//
// Never while a boss room exists.
function stagePickupReached() {
  if (typeof pickupLive !== 'function' || !pickupLive()) return false;
  var x0 = World.pickup.tx * TS, x1 = x0 + TS;
  if (World.pickup.near && Math.abs(P.y + P.h - World.pickup.ty * TS) > World.pickup.near * TS) return false;
  var a = P.prevX + P.w * 0.5, b = P.x + P.w * 0.5;
  return Math.max(a, b) >= x0 && Math.min(a, b) < x1;
}

// The truck comes for him: the Postmaster's ending without the Postmaster.
// The field clears the way it does when he falls — the carrier has no control
// for the next few seconds, and a dog must not get a free bite while the truck
// door is open — then the SAME stageFinish, anchored on the marker rather than
// on the carrier, so the truck parks on the marker's ground even when he
// crossed it in mid-jump. The clock stops here, as it stops for the boss:
// levelTick does not run while the truck has him.
function stagePickup() {
  if (typeof foesClear === 'function') foesClear();
  if (typeof musicStop === 'function') musicStop();
  sfx('checkpoint');                  // the one chime a stop already means: you made it here
  if (typeof musicSting === 'function') musicSting('victory');   // and then the fanfare
  var an = pickupAnchor(World.pickup);
  stageFinish(an.x, an.feet);
}

// The other way to end a level, with no truck in it: he walks to x (px), in at a door, and is gone. The thing that is the
// door calls this (world 10's little one).
var STAGE_LEAVE = 1.7;
function stageLeave(x) {
  if (Stage.phase !== ST_PLAY) return;
  Stage.phase = ST_LEAVE; Stage.t = 0; Stage.lock = true; Stage.door = 0; Stage.endX = x;
  if (typeof foesClear === 'function') foesClear();
  if (typeof musicStop === 'function') musicStop();
  if (typeof musicSting === 'function') musicSting('victory');
}

function stageEased(a) { return 1 - (1 - a) * (1 - a); }   // ease out, so it settles

// The truck's sounds, one per phase, the first step of it: the engine coming
// in, the door, and the drive away. Off the phase rather than off the call
// that sets it, because the intro is armed at boot behind the title and only
// starts moving when the title lets go.
function stageVoice(ph) {
  if (ph === ST_INTRO_DRIVE || ph === ST_OUTRO_DRIVE) sfx('truckIn');
  else if (ph === ST_INTRO_DOOR || ph === ST_OUTRO_DOOR) sfx('truckDoor');
  else if (ph === ST_DONE) sfx('truckOut');
}

function stageStep(dt) {
  Stage.t += dt;
  if (Stage.voiced !== Stage.phase) { Stage.voiced = Stage.phase; stageVoice(Stage.phase); }
  var a;
  switch (Stage.phase) {

    case ST_INTRO_DRIVE:
      a = Math.min(1, Stage.t / TUNE.truckDrive);
      Stage.truckX = Stage.truckFrom + (Stage.truckTo - Stage.truckFrom) * stageEased(a);
      // Hold him at the door so the camera has something to be looking at.
      P.x = Stage.truckX + TUNE.truckDoorX;
      P.y = Stage.truckY - P.h;
      P.vx = P.vy = 0;
      if (a >= 1) { Stage.phase = ST_INTRO_DOOR; Stage.t = 0; }
      break;

    case ST_INTRO_DOOR:
      Stage.door = Math.min(1, Stage.t / TUNE.truckDoor);
      P.x = Stage.truckX + TUNE.truckDoorX;
      P.y = Stage.truckY - P.h;
      if (Stage.door >= 1) {
        Stage.phase = ST_INTRO_OUT;
        Stage.t = 0;
        Stage.shown = true;
        // He hops out. A real jump through the real physics, so the first thing
        // the player ever sees him do is the thing he will spend the level doing.
        P.vx = TUNE.maxRun * 0.75;
        P.vy = -TUNE.jumpVel * 0.62;
        P.grounded = false;
        P.facing = 1;
      }
      break;

    case ST_INTRO_OUT:
      if (stagePickupReached()) Stage.pickupDue = true;   // hopped over it: the truck comes as he lands
      // Physics has him now. Hand control over the moment he is on the ground
      // again, or after a hard limit if he has landed somewhere awkward.
      if ((P.grounded && Stage.t > 0.18) || Stage.t > 1.6) {
        Stage.phase = ST_PLAY;
        Stage.lock = false;
        Stage.t = 0;
        Stage.away = 0;
      }
      break;

    case ST_PLAY:
      if (Stage.away >= 0) Stage.away += dt;
      // The one ending a level can have without a boss in it.
      if (Stage.pickupDue || (Duo.on ? duoPickup() : stagePickupReached())) { Stage.pickupDue = false; stagePickup(); }
      break;

    case ST_OUTRO_DRIVE:
      a = Math.min(1, Stage.t / TUNE.truckDrive);
      Stage.truckX = Stage.truckFrom + (Stage.truckTo - Stage.truckFrom) * stageEased(a);
      if (a >= 1) { Stage.phase = ST_OUTRO_DOOR; Stage.t = 0; }
      break;

    case ST_OUTRO_DOOR:
      Stage.door = Math.min(1, Stage.t / TUNE.truckDoor);
      if (Stage.door >= 1) { Stage.phase = ST_OUTRO_IN; Stage.t = 0; }
      break;

    case ST_OUTRO_IN:
      // He walks to the door and climbs in.
      var doorX = Stage.truckX + TUNE.truckDoorX;
      var dx = doorX - P.x;
      // 6 world px at TS=32 (was 3 at TS=16) — a stop band, so it is a length.
      if (Math.abs(dx) > 6 && Stage.t < 2.2) {
        P.facing = dx > 0 ? 1 : -1;
        P.vx = P.facing * TUNE.maxRun * 0.55;
      } else {
        P.vx = 0;
        if (Duo.on && Stage.t > 0.38 && !duoAboard()) Stage.t = 0.38;      // the door is held for the other one
        if (Stage.t > 0.4) {
          Stage.shown = false;
          Stage.door = Math.max(0, 1 - (Stage.t - 0.4) / TUNE.truckDoor);
          if (Stage.door <= 0) {
            Stage.phase = ST_DONE;
            Stage.t = 0;
            Level.over = true;
            Level.reason = 'DELIVERED';
          }
        }
      }
      break;

    case ST_LEAVE:
      if (Stage.shown) {
        var lx = Stage.endX - P.x - P.w * 0.5;
        if (Math.abs(lx) > 6 && Stage.t < 1.5) { P.facing = lx > 0 ? 1 : -1; P.vx = P.facing * TUNE.maxRun * 0.45; }
        else if (Duo.on && !duoAboard()) P.vx = 0;
        else { P.vx = 0; Stage.shown = false; Stage.t = 0; }
      } else if (Stage.t > STAGE_LEAVE && !Level.over) {
        Level.over = true; Level.reason = 'DELIVERED';
        if (typeof tallyEnd === 'function') tallyEnd('DELIVERED');
      }
      break;

    case ST_DONE:
      // It pulls away, which is the last thing on screen.
      Stage.truckX += TUNE.maxRun * 1.1 * dt;
      // ...and THEN the tally. Level.over went true at the top of this phase,
      // which is why nothing may freeze on it: stop the simulation there and
      // the truck parks in the middle of the shot forever.
      if (Stage.t > 2.6 && typeof tallyEnd === 'function') tallyEnd('DELIVERED');
      break;
  }
  if (Duo.on) duoStage(dt);
}

// The carrier gets no say while the truck has him.
function stageLocksInput() { return Stage.lock || (Duo.on && Duo.a[Duo.cur].hid); }
