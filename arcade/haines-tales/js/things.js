'use strict';
// ---------------------------------------------------------------------------
// EVERYTHING IN A LEVEL THAT MOVES OR DOES SOMETHING.  Contract section 5.
//
// A thing is a box in the level with a kind. The kinds shipped here are at the
// bottom of this file; a world adds its own in js/worlds/wNN-things.js with the
// same thingKind() call, and the level format, the loader and the editor pick
// it up from the registry. Nothing else has to be edited.
//
//   var TH_X = thingKind({
//     id: 'x', name: 'X', tip: 'What it does, for the editor.',
//     w: 3, h: 1, stretch: 'x',          // size in tiles; 'x', 'y', 'xy' or ''
//     props: { speed: { def: 90, min: 0, max: 400, step: 10, name: 'Speed' } },
//     reset: function (t) {},            // the level (re)starts: set your scratch fields
//     step: function (t, dt) {},         // every tick, before he moves. Move it by writing t.x, t.y
//     surface: function (t, s) {},       // fill s, return true if it can be stood on (below)
//     land: function (t, e, speed) {},   // e came down on it just now, at `speed` px/s
//     leave: function (t, e) {},         // e jumped or walked off it, or was thrown
//     zone: function (t, dt) {},         // while he overlaps its box
//     mail: function (t, m) {},          // a letter { x, y, vx, vy } is in its box: true uses it up
//     mailFoot: function (t) {},         // so many px under its box take a letter as well (the pipe a wheel sits on)
//     aim: function (t) {},              // true while it plainly asks for a letter: the gate's players throw at it (2: also straight ahead, at their own height)
//     blast: function (t, x, y, r) {},   // a package went off within reach of its box
//     link: 0,                           // the link number a new one gets
//     signal: function (t, on) {},       // thingSignal(link, on) reached it
//     respawn: function (t) {},          // he died and came back
//     draw: function (t, cx, cy) {},     // draw at t.x - cx, t.y - cy, into bx
//     drawBack: function (t, cx, cy) {}, // a part that stays put behind the ground (a rail):
//                                        // work from t.homeX, t.homeY
//     far: true,                         // that part goes behind everything else in the back (a tunnel's inside)
//     drawFront: function (t, cx, cy) {},// a part in front of him and of everything alive (water);
//                                        // it is asked every frame, so it looks for itself what is on screen
//     drawOver: function (t, cx, cy) {}, // over the finished picture, under the bars (darkness). Asked every
//                                        // frame wherever it stands; bx is the picture
//     behind: false                      // true: all of it goes behind the ground
//     stand: false                       // true: its top edge is a floor of the level, so the editor's Play may start him on it
//     dry: false                         // true: rain and snow end at its top edge
//     exit: true                         // walking into it ends the level (stageLeave), so a boss's death only opens it
//     own: true                          // an enemy puts it down (thingSpawn): not in the editor
//   });
//
// On a live thing: t.x t.y t.w t.h (px, top left), t.homeX t.homeY (where the
// level put it), t.num.<prop>, t.link, t.on, t.rider (he is standing on it),
// and s0 s1 s2 t0 t1 t2 n0 n1 v0 v1 v2 free to use, zeroed on reset.
// IN A LEVEL FILE tx, ty IS THE TOP LEFT TILE OF ITS BOX, always, and what he
// stands on is the top edge of that box. t.held = true: something else is moving it (a rewind), and its step waits.
//
// THE SURFACE RULE. surface(t, s) fills s: a line from (x0, y0) to (x1, y1) in
// px, x0 < x1, which may tilt up to 45 degrees and may move.
//   s.vx, s.vy   its speed. Leave them alone and they are worked out from how
//                far the line moved since the last tick, which is nearly always right.
//   s.push       px/s along the line, like a belt
//   s.grip       1 is normal ground, 0.15 is ice
//   s.rush       px/s: running DOWN it he gathers this much above his top speed, and
//                keeps it for a while on the flat (playerRush, player.js)
//   s.bounce     px/s straight up the moment he lands (more while jump is held)
//   s.oneway     true (the default): down + jump drops through it
//   s.hold       true: a jump press is kept for later instead of spent (an awning
//                in its dip)
// Only a landing from above counts. Nothing here ever moves him into a wall or a
// ceiling: the surface goes on without him.
// ---------------------------------------------------------------------------

var THING_MAX = 192;
var ThingKinds = [];
var ThingById = Object.create(null);

function thingKind(def) {
  var n = ThingKinds.length;
  def.kind = n;
  def.w = def.w || 1; def.h = def.h || 1;
  def.stretch = def.stretch || '';
  def.props = def.props || {};
  def.propNames = Object.keys(def.props);
  def.name = def.name || def.id;
  ThingKinds.push(def);
  ThingById[def.id] = n;
  return n;
}

function thingSurf() {
  return { on: false, tilt: false, x0: 0, y0: 0, x1: 0, y1: 0, px0: 0, py0: 0, px1: 0, py1: 0,
           vx: 0, vy: 0, bounce: 0, grip: 1, push: 0, rush: 0, oneway: true, hold: false };
}

// beltK: how much faster than usual belts run under HIM this tick. A thing that
// wants it (the label of world 4) says so in its step, every tick it lasts.
var Things = { n: 0, a: [], now: 0, beltK: 1 };
(function () {
  for (var i = 0; i < THING_MAX; i++)
    Things.a.push({ kind: 0, def: null, spec: null, num: null, i: i, x: 0, y: 0, w: 0, h: 0, px: 0, py: 0,
      homeX: 0, homeY: 0, tx: 0, ty: 0, link: 0, on: false, rider: false, gone: false, held: false,
      s0: 0, s1: 0, s2: 0, t0: 0, t1: 0, t2: 0, n0: 0, n1: 0, v0: 0, v1: 0, v2: 0, sf: thingSurf() });
})();

// The things that can be stood on this tick, so a dog three screens away does
// not have to ask every spring in the level.
var Surf = { n: 0, tilts: 0, a: new Array(THING_MAX) };

// What lies outside l..r (px) may be left out of a step. In the game nothing ever is; a test's player who thinks a second
// ahead sets it, because what is two screens away cannot matter to him by then (tools/bots.js).
var Near = { l: -1e9, r: 1e9 };

// --- building ---------------------------------------------------------------

// What a placed thing's number is: the level's if it says one, held inside the
// kind's own limits, otherwise the kind's default. A prop with `pick` is a name.
function thingNum(def, key, raw) {
  var p = def.props[key];
  if (p.pick) return raw === undefined || raw === null ? (p.def === undefined ? '' : p.def) : String(raw);
  var v = raw === undefined || raw === null || !isFinite(+raw) ? p.def : +raw;
  if (p.min !== undefined && v < p.min) v = p.min;
  if (p.max !== undefined && v > p.max) v = p.max;
  return v;
}

// World.things holds the file's own objects; `kind` is the number.
function thing(kind, spec) { World.things.push({ kind: kind, spec: spec || {} }); }

// Put somewhere else without travelling there: the surface rule must not read it as speed.
function thingPut(t, x, y) { t.x = t.px = t.homeX = x; t.y = t.py = t.homeY = y; t.sf.on = false; }

function thingsReset() {
  var i, k;
  Things.n = 0; Surf.n = 0; Surf.tilts = 0; Things.beltK = 1;
  // Every place is empty again, the ones after the level's own too: whoever takes one by hand (a punched hole, a sail's
  // other half) must not find it marked as used up by a level played before.
  for (i = 0; i < Things.a.length; i++) Things.a[i].gone = Things.a[i].held = false;
  World.slipX = World.slipY = 0;             // a level that goes round (js/worlds/w06-things.js) has moved its backdrop
  if (typeof P !== 'undefined') P.ride = null;
  if (Duo.on) Duo.a[0].P.ride = Duo.a[1].P.ride = null;
  if (typeof LINE_FALL !== 'undefined') LINE_FALL.length = 0;      // no washing of the level before still on its way down (js/worlds/w01-things.js)
  if (World.t) for (i = 0; i < World.t.length; i++) if (World.t[i] === SHUT) World.t[i] = EMPTY;
  for (i = 0; i < World.things.length && Things.n < THING_MAX; i++) {
    var o = World.things[i].spec, def = ThingKinds[World.things[i].kind], t = Things.a[Things.n];
    if (!def) continue;
    Things.n++;
    t.kind = def.kind; t.def = def; t.spec = o;
    t.tx = o.tx | 0; t.ty = o.ty | 0;
    t.w = Math.max(1, (o.w | 0) || def.w) * TS;
    t.h = Math.max(1, (o.h | 0) || def.h) * TS;
    t.x = t.px = t.homeX = t.tx * TS;
    t.y = t.py = t.homeY = t.ty * TS;
    t.link = o.link === undefined || o.link === null ? (def.link | 0) : (o.link | 0);
    t.on = false; t.rider = false; t.gone = false; t.held = false;
    t.s0 = t.s1 = t.s2 = t.t0 = t.t1 = t.t2 = t.n0 = t.n1 = t.v0 = t.v1 = t.v2 = 0;
    t.num = {};
    for (k = 0; k < def.propNames.length; k++)
      t.num[def.propNames[k]] = thingNum(def, def.propNames[k], o[def.propNames[k]]);
    t.sf.on = false;
  }
  if (World.things.length > THING_MAX && typeof console !== 'undefined')
    console.warn('things: this level has ' + World.things.length + ', and only the first ' + THING_MAX + ' are live.');
  for (i = 0; i < Things.n; i++) if (Things.a[i].def.reset) Things.a[i].def.reset(Things.a[i]);
  for (i = 0; i < Things.n; i++) { t = Things.a[i]; t.px = t.x; t.py = t.y; }
  surfsGather(0);
}

// A thing put down DURING PLAY (a slick of oil): px, not tiles, and `spec` holds its numbers as a level would. It is not
// the level's, so its kind says when it is over by setting t.gone, and the slot is used again. Null when the pool is full.
function thingSpawn(kind, x, y, w, spec) {
  var def = ThingKinds[kind], t = null, i, k, o = spec || {};
  for (i = 0; i < Things.n && !t; i++) if (Things.a[i].gone && P.ride !== Things.a[i] && !(Duo.on && Duo.a[1 - Duo.cur].P.ride === Things.a[i])) t = Things.a[i];
  if (!t) { if (Things.n >= THING_MAX) return null; t = Things.a[Things.n++]; }
  t.kind = kind; t.def = def; t.spec = o; t.gone = false; t.held = false;
  t.x = t.px = t.homeX = x; t.y = t.py = t.homeY = y; t.w = w || def.w * TS; t.h = def.h * TS;
  t.tx = Math.floor(x / TS); t.ty = Math.floor(y / TS); t.link = 0; t.on = false; t.rider = false;
  t.s0 = t.s1 = t.s2 = t.t0 = t.t1 = t.t2 = t.n0 = t.n1 = t.v0 = t.v1 = t.v2 = 0;
  t.num = {};
  for (k = 0; k < def.propNames.length; k++) t.num[def.propNames[k]] = thingNum(def, def.propNames[k], o[def.propNames[k]]);
  t.sf.on = false;
  if (def.reset) def.reset(t);
  return t;
}

// A thing that blocks the way (a shut door, the inside of a slope) does it with
// a tile value of its own, SHUT, that nothing draws and no level file can say.
// Only an empty tile is ever taken, so no thing can eat the level.
function thingSolid(tx, ty, on) {
  if (tx < 0 || ty < 0 || tx >= World.w || ty >= World.h) return;
  var i = wIdx(tx, ty);
  if (on) { if (World.t[i] === EMPTY) World.t[i] = SHUT; }
  else if (World.t[i] === SHUT) World.t[i] = EMPTY;
}

// Is he, or anything alive, in this rectangle? What a closing door asks.
function thingClear(x, y, w, h) {
  if (P.x < x + w && P.x + P.w > x && P.y < y + h && P.y + P.h > y) return false;
  if (Duo.on) { var q = Duo.a[1 - Duo.cur]; if (q.up && q.P.x < x + w && q.P.x + q.P.w > x && q.P.y < y + h && q.P.y + q.P.h > y) return false; }
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (f.alive && f.x < x + w && f.x + f.w > x && f.y < y + h && f.y + f.h > y) return false;
  }
  return true;
}

// --- the tick ---------------------------------------------------------------

// Runs first thing in playerStep, so every tool that steps the player steps
// these too and none of them can forget.
function thingsStep(dt, now) {
  Things.now = now; Things.beltK = 1;
  if (!Things.n) return;
  var i, t, d, both = false;
  var slow = powerSlow(), sdt = dt * slow;             // the Slow Clock (powers.js)
  for (i = 0; i < Things.n; i++) {
    t = Things.a[i];
    t.px = t.x; t.py = t.y;
    if (t.gone) continue;
    if (Duo.on) both = duoForThing(t); else t.rider = P.ride === t;
    if ((t.x > Near.r || t.x + t.w < Near.l) && t.def.surface) continue;
    if (t.def.step && !t.held) t.def.step(t, sdt);
    if (both) duoThrown(t);
  }
  surfsGather(dt, slow);
  for (i = 0; i < Things.n; i++) {
    t = Things.a[i];
    if (Duo.on) { if (t.def.zone && !t.gone) duoZones(t, t.def, sdt); continue; }
    if (P.x < t.x + t.w && P.x + P.w > t.x && P.y < t.y + t.h && P.y + P.h > t.y && !t.gone && (d = t.def).zone) d.zone(t, sdt);
  }
  if (Duo.on) duoRest();
}

// `slow`: a speed the kind names is slowed like everything else; a measured one already is.
function surfsGather(dt, slow) {
  Surf.n = 0; Surf.tilts = 0;
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i], s = t.sf, had = s.on;
    if ((t.x > Near.r || t.x + t.w < Near.l) && (!had || s.x0 > Near.r || s.x1 < Near.l)) continue;
    if (!t.def.surface || t.gone) { s.on = false; continue; }
    s.px0 = s.x0; s.py0 = s.y0; s.px1 = s.x1; s.py1 = s.y1;
    s.vx = s.vy = NaN;                       // NaN: the kind did not say, so it is measured
    s.bounce = 0; s.grip = 1; s.push = 0; s.rush = 0; s.oneway = true; s.hold = false;
    if (Duo.on) duoForThing(t);
    s.on = !!t.def.surface(t, s);
    if (!s.on) continue;
    var dx = (s.x0 + s.x1 - s.px0 - s.px1) * 0.5, dy = (s.y0 + s.y1 - s.py0 - s.py1) * 0.5;
    // More than a tile in one tick is a thing being put somewhere, not moving.
    if (!had || dt <= 0 || Math.abs(dx) > TS || Math.abs(dy) > TS) {
      s.px0 = s.x0; s.py0 = s.y0; s.px1 = s.x1; s.py1 = s.y1; dx = dy = 0;
    }
    if (s.vx !== s.vx) s.vx = dt > 0 ? dx / dt : 0; else if (slow < 1) s.vx *= slow;
    if (s.vy !== s.vy) s.vy = dt > 0 ? dy / dt : 0; else if (slow < 1) s.vy *= slow;
    if (slow < 1) s.push *= slow;
    s.tilt = s.y0 !== s.y1;
    if (s.tilt) Surf.tilts++;
    Surf.a[Surf.n++] = t;
  }
}

function thingsRespawn() {
  for (var i = 0; i < Things.n; i++) if (Things.a[i].def.respawn && !Things.a[i].gone) Things.a[i].def.respawn(Things.a[i]);
}

// Is there a door in this level that ends it?
function thingsExit() {
  for (var i = 0; i < Things.n; i++) if (Things.a[i].def.exit && !Things.a[i].gone) return true;
  return false;
}

function thingSignal(link, on) {
  if (!link) return;
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.link === link && t.def.signal && !t.gone) t.def.signal(t, !!on);
  }
}

function thingsTakeMail(m) {
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.def.mail && !t.gone && m.x >= t.x && m.x <= t.x + t.w && m.y >= t.y && m.y <= t.y + t.h + (t.def.mailFoot ? t.def.mailFoot(t) : 0) && t.def.mail(t, m)) return true;
  }
  return false;
}

function thingsBlast(x, y, r) {
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (!t.def.blast || t.gone) continue;
    var dx = Math.max(t.x - x, 0, x - t.x - t.w), dy = Math.max(t.y - y, 0, y - t.y - t.h);
    if (dx * dx + dy * dy <= r * r) t.def.blast(t, x, y, r);
  }
}

// A sound from where the thing is.
function thingSfx(t, name) { sfx(name, t.x + t.w * 0.5, t.y + t.h * 0.5); }

// --- the surface rule -------------------------------------------------------
//
// He stands on the HIGHEST point of the line under his box. That is what lets a
// box walk up a slope without its leading corner ever being inside anything,
// and arrive at the top exactly level with the tile there. Drawn that way he
// would float half a body above a hillside, so e.footDrop says how much lower to
// draw him: his feet go on the line under his middle.

var STAND_TOL = 4;         // (never SURF_*: those are materials) px below the line that still counts as having been above it

function lineTop(x0, y0, x1, y1, l, r) {
  if (y0 === y1) return y0;
  var x = y1 < y0 ? r : l;
  return x <= x0 ? y0 : x >= x1 ? y1 : y0 + (y1 - y0) * (x - x0) / (x1 - x0);
}
function surfTop(s, x, w) { return lineTop(s.x0, s.y0, s.x1, s.y1, x, x + w); }

// For anyone who has to know where the footing is without standing on it (a
// bot, an enemy looking over an edge): the highest surface under the point,
// within `reach` px below y, or -1.
function surfaceBelow(x, y, reach) {
  var best = -1;
  for (var i = 0; i < Surf.n; i++) {
    var s = Surf.a[i].sf;
    if (x < s.x0 || x > s.x1) continue;
    var top = surfTop(s, x, 0);
    if (top >= y && top <= y + reach && (best < 0 || top < best)) best = top;
  }
  return best;
}

// Jump pressed a moment ago and not spent yet.
function surfaceJumpWaiting() { return btnBuffered(Input.jump, Things.now, TUNE.jumpBuffer); }

function surfaceHolds(e) { var h = !!e.ride && e.ride.sf.on && e.ride.sf.hold; return typeof h === 'function' ? h(e) : h; }      // a function: two on it, each asked for himself

// The speed of what he is standing on, sideways, a belt's push included.
function surfaceVx(s) {
  if (!s.push) return s.vx;
  var dx = s.x1 - s.x0, dy = s.y1 - s.y0;
  return s.vx + s.push * (s.tilt ? dx / Math.sqrt(dx * dx + dy * dy) : 1);
}

// Off it, keeping its speed. A jump calls this after setting vy, so a rising
// lift helps and a sinking one takes nothing away.
function surfaceLeave(e, jumped) {
  var t = e.ride;
  if (!t) return;
  var s = t.sf;
  e.ride = null; e.grip = 1;
  if (s.on) {
    e.vx += surfaceVx(s);
    if (!jumped || s.vy < 0) e.vy += s.vy;
    surfaceCap(e);
  }
  if (t.def.leave) t.def.leave(t, e);
}

// The top speed his run would pull him back to does not apply to speed he was
// given, until he is on the ground again.
function surfaceCap(e) { if (Math.abs(e.vx) > TUNE.maxRun) e.airCap = Math.max(e.airCap || 0, Math.abs(e.vx)); }

// Thrown: straight up at `up` px/s, his own sideways speed kept, plus `along`
// in the direction he is going. The air jump comes back.
function surfaceThrow(e, up, along) {
  var t = e.ride;
  if (t) { if (t.sf.on) e.vx += surfaceVx(t.sf); e.ride = null; e.grip = 1; if (t.def.leave) t.def.leave(t, e); }
  e.vy = -up;
  e.surfT = 0.1;                              // or the thing springing back would catch him again
  if (along) e.vx += along;
  e.grounded = false;
  surfaceCap(e);
  if (typeof P !== 'undefined' && e === P) {
    P.coyoteT = 0; P.cut = true; P.airJumps = TUNE.airJumps | 0; P.wallLockT = 0;
    // A press now, or a blink from now, was meant for this: it must not turn
    // into an air jump, which would be lower than what he has already got.
    if (surfaceJumpWaiting()) btnConsume(Input.jump);
    P.lateT = 0.1; P.lateV = up;
  }
}

// Carried by what it stands on: across, then up or down to the line.
function surfaceCarry(e, t, dt) {
  var s = t.sf, vx = e.vx, vy = e.vy, feet = e.y + e.h;
  if (Math.abs(feet - lineTop(s.px0, s.py0, s.px1, s.py1, e.x, e.x + e.w)) > TS) { e.ride = null; e.grip = 1; return; }
  var dx = surfaceVx(s) * dt, up = feet - surfTop(s, e.x + dx, e.w);
  if (up > 0) moveY(e, -up);                 // rising, or going up a belt: first up, then across
  if (dx) {
    var ox = e.x;
    moveEntity(e, dx, 0);
    // Standing still on it, he keeps a whole number of pixels from its edge, so
    // the two round to the same pixel and he does not shiver against it.
    if (vx === 0 && s.vx !== 0 && Math.abs(e.x - ox - dx) < 0.01) {
      var nx = s.x0 + Math.round(e.x - s.x0);
      if (!blockedBox(nx, e.y, e.w, e.h)) e.x = nx;
    }
  }
  var down = surfTop(s, e.x, e.w) - (e.y + e.h);
  if (down > 0) moveY(e, down);
  e.vx = vx; e.vy = vy;
}

// Which surface has it now: the highest one it was above and is now on.
// `stick` is how far down it may reach for one, for staying on a slope.
function surfaceFind(e, ride, bx, bf, stick) {
  var best = null, bestY = 1e9;
  for (var i = 0; i < Surf.n; i++) {
    var t = Surf.a[i], s = t.sf;
    if (e.x + e.w <= s.x0 || e.x >= s.x1) continue;
    if (s.oneway && (e.dropThrough || e.surfT > 0)) continue;
    if (surfaceGap(e, t, ride, bx, bf) > (e.vy < 0 ? 0.5 : STAND_TOL)) continue;
    var top = surfTop(s, e.x, e.w);
    if (top - (e.y + e.h) > (s.tilt || (ride && ride.sf.tilt) ? stick : 0.01)) continue;
    if (top <= bestY) { best = t; bestY = top; }
  }
  return best;
}

// How far its feet were BELOW the line a moment ago, in the line's own frame.
// Zero or less: it was above it, so this is a landing.
function surfaceGap(e, t, ride, bx, bf) {
  var s = t.sf;
  if (t === ride) return bf[1] - surfTop(s, bf[2], e.w);
  return bf[0] - lineTop(s.px0, s.py0, s.px1, s.py1, bx, bx + e.w);
}

var SurfWas = [0, 0, 0];     // feet before the carry; feet and x after it

// THE MOVE. What playerStep and foeGravity call instead of moveEntity: exactly
// moveEntity in a level with no surfaces. Returns true if it is standing.
function surfaceMove(e, dt) {
  if (!Surf.n && !e.ride && !(e.airCap > 0 || e.surfT > 0)) { moveEntity(e, e.vx * dt, e.vy * dt); return e.hitY === 1; }

  var ride = e.ride || null, bx = e.x, bf = SurfWas, i, t, s, top;
  if (e.surfT > 0) e.surfT -= dt;
  bf[0] = e.y + e.h;
  if (ride && !ride.sf.on) { e.ride = ride = null; e.grip = 1; }
  if (ride && e.dropThrough && ride.sf.oneway) e.surfT = 0.15;
  if (ride) { surfaceCarry(e, ride, dt); ride = e.ride; }
  bf[1] = e.y + e.h; bf[2] = e.x;

  var dx = e.vx * dt, dy = e.vy * dt, vy0 = e.vy;
  var reach = e.grounded && e.vy >= 0 ? Math.abs(dx) * 1.05 + 2 : 0;

  // UP A SLOPE, UP COMES FIRST. Moving across first would run his toe into the
  // tile at the top of it, one tick before his feet were level with it.
  if (Surf.tilts) {
    var lift = 0;
    for (i = 0; i < Surf.n; i++) {
      t = Surf.a[i]; s = t.sf;
      if (!s.tilt || e.x + dx + e.w <= s.x0 || e.x + dx >= s.x1) continue;
      if (s.oneway && (e.dropThrough || e.surfT > 0)) continue;
      if (surfaceGap(e, t, ride, bx, bf) > (e.vy < 0 ? 0.5 : STAND_TOL)) continue;
      top = surfTop(s, e.x + dx, e.w);
      if (e.y + e.h + dy + reach >= top) lift = Math.max(lift, e.y + e.h - top);
    }
    if (lift > 0) {
      var y0 = e.y, vx = e.vx;
      if (moveY(e, -lift) !== 0) { e.y = y0; dx = 0; vx = 0; }      // no headroom: the slope is a wall here
      e.vx = vx; e.vy = vy0;
    }
  }

  moveEntity(e, dx, dy);
  var tile = e.hitY === 1, on = surfaceFind(e, ride, bx, bf, reach);

  if (on) {
    s = on.sf;
    top = surfTop(s, e.x, e.w);
    var d = top - (e.y + e.h);
    if (d > 0.01 && tile) on = null;                                // a tile has it, and is higher
    else if (d < -0.01) { if (blockedBox(e.x, top - e.h, e.w, e.h)) on = null; else e.y = top - e.h; }
    else if (d > 0.01) { moveY(e, d); }
  }
  if (on) {
    e.vy = 0; e.hitY = 1;
    if (on !== ride) {
      e.vx += (ride ? surfaceVx(ride.sf) : 0) - surfaceVx(s);       // his speed is over the ground he is on
      e.ride = on;
      if (ride && ride.def.leave) ride.def.leave(ride, e);
      if (on.def.land) on.def.land(on, e, vy0);
    }
    if (s.bounce > 0 && e.ride === on) {
      var high = typeof P !== 'undefined' && e === P && Input.jump.held;
      surfaceThrow(e, s.bounce * (high ? 1.25 : 1), 0);
      footDropStep(e, false, dx);
      return false;
    }
    if (e.ride !== on) { footDropStep(e, false, dx); return false; }  // land() threw him
    e.grip = s.grip;
    // On a slippery slope standing still is not one of the choices.
    if (s.tilt && s.grip < 0.6) {
      var m = (s.y1 - s.y0) / (s.x1 - s.x0);
      e.vx += TUNE.gravity * m / (1 + m * m) * (1 - (typeof P !== 'undefined' && e === P ? powerGrip(s.grip) : s.grip)) * dt;
    }
    e.airCap = 0;
    footDropStep(e, true, dx);
    return true;
  }

  // Off the bottom of a slope and onto the ground, without a tick in the air.
  if (ride && ride.sf.tilt && !tile && reach > 0) {
    var keep = e.vy, yk = e.y;
    if (moveY(e, reach) === 1) { tile = true; e.hitY = 1; } else e.y = yk;
    e.vy = tile ? 0 : keep;
  }
  if (ride) {
    if (tile) { e.vx += surfaceVx(ride.sf); e.ride = null; if (ride.def.leave) ride.def.leave(ride, e); }
    else surfaceLeave(e, false);
  }
  e.grip = 1;
  if (tile) e.airCap = 0;
  footDropStep(e, tile, dx);
  return tile;
}

function footDropStep(e, standing, dx) {
  var want = 0, was = e.footDrop || 0;
  if (standing && Surf.tilts) {
    var c = e.x + e.w * 0.5, feet = e.y + e.h, far = e.w * 0.5 + 2, best = 1e9, i, s, y;
    for (i = 0; i < Surf.n; i++) {
      s = Surf.a[i].sf;
      if (!s.tilt || c < s.x0 || c > s.x1) continue;
      y = surfTop(s, c, 0);
      if (y >= feet - 1 && y <= feet + far && y < best) best = y;
    }
    // Coming off the bottom of one, the floor under his middle is a tile.
    if (best === 1e9 && was > 0) {
      var tx = Math.floor(c / TS), r = Math.floor((feet + 0.5) / TS);
      if (isBlocking(tileAt(tx, r))) best = Math.max(feet, r * TS);
      else if (isBlocking(tileAt(tx, r + 1)) && (r + 1) * TS <= feet + far) best = (r + 1) * TS;
    }
    if (best < 1e9) want = best - feet;
  }
  e.prevDrop = was;
  e.footDrop = was === want ? want : approach(was, want, Math.abs(dx) * 1.1 + 2.5);
}

// --- drawing ----------------------------------------------------------------

// `alpha` is where this picture falls between two ticks. The thing is drawn
// there, rounded to the same pixel he is; what a kind gets is a cx, cy that make
// t.x - cx and t.y - cy whole numbers, so it never has to think about it.
function drawThings(cx, cy, alpha, back) {
  // `far`: its drawBack is a country of its own (a tunnel's inside) and lies behind everything else in the back.
  if (back) for (var j = 0; j < Things.n; j++) if (Things.a[j].def.far && !Things.a[j].gone) Things.a[j].def.drawBack(Things.a[j], cx, cy);
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i], d = t.def, x = cx, y = cy;
    if (alpha !== undefined) {
      x = t.x - Math.round(t.px + (t.x - t.px) * alpha - cx);
      y = t.y - Math.round(t.py + (t.y - t.py) * alpha - cy);
    }
    if (t.gone) continue;
    if (back && d.drawBack && !d.far) d.drawBack(t, cx, cy);
    if (!!(typeof d.behind === 'function' ? d.behind(t) : d.behind) !== !!back || !d.draw) continue;
    if (t.x + t.w < cx - TS * 3 || t.x > cx + view.w + TS * 3 || t.y > cy + view.h + TS * 4 || t.y + t.h + (d.falls ? t.n0 : 0) < cy - TS * 4) continue;      // falls: it is drawn n0 px under its own place
    d.draw(t, x, y);
  }
}

// In front of him: water, and whatever else he can be inside of.
function drawThingsFront(cx, cy, alpha) {
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i]; if (!t.def.drawFront || t.gone) continue;
    var k = alpha === undefined ? 1 : alpha;                 // between two ticks, as above
    t.def.drawFront(t, t.x - Math.round(t.px + (t.x - t.px) * k - cx), t.y - Math.round(t.py + (t.y - t.py) * k - cy));
  }
}

// Over the finished picture (the dark of world 8).
function drawThingsOver(cx, cy) {
  for (var i = 0; i < Things.n; i++) if (Things.a[i].def.drawOver && !Things.a[i].gone) Things.a[i].def.drawOver(Things.a[i], cx, cy);
}

// One rectangle, and a box with the outline, a lit top and a dark foot that
// every made thing in this file is built from.
function thR(c, x, y, w, h) { bx.fillStyle = c; bx.fillRect(x, y, w, h); }
function thBox(x, y, w, h, c, hi, lo) {
  thR(TH_INK, x, y, w, h);
  thR(c, x + 2, y + 2, w - 4, h - 4);
  thR(hi, x + 2, y + 2, w - 4, 2);
  thR(lo, x + 2, y + h - 4, w - 4, 2);
}
var TH_INK = '#1a2230';

// WHAT LOOKS THE SAME FROM ONE PICTURE TO THE NEXT IS PAINTED ONCE. An awning is two hundred little rectangles; a phone that lays them
// down sixty times a second for ten awnings has no time left. `key` says everything its looks depend on. The first time, paint(x, y) draws
// it on a sheet of its own with its corner at ox, oy; after that the sheet is laid down whole, with that corner at x, y.
// tools/film.js --cost counts what a level takes and names what is dear.
var ThStamp = Object.create(null), ThStamps = 0;
function thStamp(key, x, y, w, h, ox, oy, paint) {
  var c = ThStamp[key];
  if (!c) {
    if (++ThStamps > 700) { thStampsDrop(); ThStamps = 1; }
    var main = bx; c = document.createElement('canvas'); c.width = w; c.height = h;
    bx = c.getContext('2d'); bx.imageSmoothingEnabled = false;
    try { paint(ox, oy); } finally { bx = main; }
    ThStamp[key] = c;
  }
  bx.drawImage(c, x - ox, y - oy);
}
// The painted sheets of the machines that more than one world uses (design/art/w01-machines.js), a row or a column of them for each world.
// thLook says which: by the backdrop of the place he is in, so a level somebody builds himself gets the right ones as well.
// thPic lays one down by its top left corner; false as long as it is not there, and the code draws its own.
function thLook(kinds) { var w = String(World.background || '').slice(0, 3), i = kinds.indexOf(w); return i < 0 ? 0 : i; }
function thPic(clip, f, x, y, flip) { var c = SPR.clips[clip]; return !!c && sprDraw(bx, clip, f, x + (flip ? c.w - c.ox : c.ox), y + c.oy, flip); }
function thStampsDrop() { for (var k in ThStamp) ThStamp[k].width = 0; ThStamp = Object.create(null); ThStamps = 0; }

// ---------------------------------------------------------------------------
// THE KINDS
// ---------------------------------------------------------------------------

// --- platform: a lift between two points ------------------------------------
// Worked out from the time and nothing else, so two placed as a pair stay a
// pair for the whole level however long he takes.
var TH_PLATFORM = thingKind({
  id: 'platform', name: 'Moving platform', w: 3, h: 1, stretch: 'x',
  tip: 'A platform on a rail. It goes from where you put it to as many tiles across and down as you say, waits, and comes back. With a link it only runs while the link is on.',
  props: {
    dx: { def: 5, min: -60, max: 60, step: 1, name: 'Goes across (tiles)' },
    dy: { def: 0, min: -40, max: 40, step: 1, name: 'Goes down (tiles)' },
    speed: { def: 110, min: 20, max: 400, step: 5, name: 'Speed (px/s)' },
    wait: { def: 0.6, min: 0, max: 6, step: 0.1, name: 'Waits at each end (s)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' }
  },
  reset: function (t) {
    var ax = t.num.dx * TS, ay = t.num.dy * TS, len = Math.sqrt(ax * ax + ay * ay);
    // 0.18 s to get up to speed and the same to stop: no jerk under his feet.
    t.v0 = len > 0 ? len / t.num.speed + 0.18 : 0;
    t.v1 = (t.v0 + t.num.wait) * 2;
    t.t0 = t.num.phase * t.v1;
    t.on = !t.link;
    platformPut(t);
  },
  signal: function (t, on) { t.on = on; },
  step: function (t, dt) {
    if (!t.on) return;
    var was = platformAt(t);
    t.t0 += dt; platformPut(t);
    var goes = platformAt(t) !== was ? 1 : 0;
    if (goes !== t.s0) { t.s0 = goes; if (t.num.wait > 0.2) thingSfx(t, 'platform'); }     // setting off, and arriving
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  drawBack: function (t, cx, cy) {
    if (!t.v0) return;
    var x = t.homeX + t.w * 0.5 - cx, y = t.homeY + 17 - cy;
    var ex = x + t.num.dx * TS, ey = y + t.num.dy * TS;
    if (Math.max(x, ex) < -TS || Math.min(x, ex) > view.w + TS) return;
    var n = Math.max(1, Math.round(Math.max(Math.abs(ex - x), Math.abs(ey - y)) / 12));
    for (var i = 0; i <= n; i++) {
      var qx = Math.round(x + (ex - x) * i / n), qy = Math.round(y + (ey - y) * i / n);
      thR('rgba(26,34,48,0.75)', qx - 3, qy - 3, 6, 6);
      thR('#8d9bab', qx - 1, qy - 1, 2, 2);
    }
    for (i = 0; i < 2; i++) {
      qx = i ? ex : x; qy = i ? ey : y;
      thR(TH_INK, qx - 7, qy - 5, 14, 10); thR(TH_INK, qx - 5, qy - 7, 10, 14);
      thR('#66727f', qx - 5, qy - 5, 10, 10); thR('#a7b4c1', qx - 3, qy - 5, 6, 2);
    }
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, i;
    var mid = x + (w >> 1), gone = Math.floor(platformGone(t) / 7) & 3;
    // the carriage under the deck, with a wheel that turns as it goes
    thR(TH_INK, mid - 13, y + 12, 26, 12);
    thR('#4a5665', mid - 11, y + 14, 22, 8);
    thR(TH_INK, mid - 7, y + 8, 14, 18);
    thR('#8d9bab', mid - 5, y + 10, 10, 14);
    thR('#c4ced8', mid - 5, y + 10, 10, 2);
    thR(TH_INK, mid - 1 + (gone === 0 ? -3 : gone === 2 ? 3 : 0), y + 16 + (gone === 1 ? -3 : gone === 3 ? 3 : 0), 2, 2);
    // the deck: planks in a steel frame
    thR(TH_INK, x, y, w, 18);
    thR('#b9824c', x + 2, y + 2, w - 4, 10);
    thR('#e6b577', x + 2, y + 2, w - 4, 4);
    thR('#f7d9a4', x + 2, y + 2, w - 4, 1);
    thR('#8a5a31', x + 2, y + 10, w - 4, 2);
    thR('#66727f', x + 2, y + 12, w - 4, 4);
    thR('#a7b4c1', x + 2, y + 12, w - 4, 1);
    for (i = 16; i < w - 8; i += 16) { thR('#8a5a31', x + i, y + 3, 1, 8); thR('#f2cd92', x + i + 1, y + 3, 1, 3); }
    for (i = 0; i < 2; i++) {                    // the ends: yellow caps with a bolt
      var q = i ? x + w - 10 : x;
      thR(TH_INK, q, y, 10, 18); thR('#e8b93a', q + 2, y + 2, 6, 14); thR('#ffe28a', q + 2, y + 2, 6, 3);
      thR('#a87a1c', q + 2, y + 13, 6, 3); thR(TH_INK, q + 4, y + 8, 2, 2);
    }
    var lamp = t.on ? '#8ff0a0' : '#e2564e';
    if (t.link) { thR(TH_INK, mid - 4, y - 4, 8, 6); thR(lamp, mid - 2, y - 2, 4, 3); }
  }
});

// 0 at the start, 1 at the far end, eased at both.
function platformAt(t) {
  if (!t.v0) return 0;
  var c = ((t.t0 % t.v1) + t.v1) % t.v1, half = t.v1 * 0.5, back = c >= half;
  if (back) c -= half;
  c -= t.num.wait;                               // it waits first, then goes
  var k = c <= 0 ? 0 : c >= t.v0 ? 1 : 0, r = 0.18, T = t.v0;
  if (c > 0 && c < T) {
    var v = 1 / (T - r);
    k = c < r ? 0.5 * v * c * c / r : c > T - r ? 1 - 0.5 * v * (T - c) * (T - c) / r : v * (c - r * 0.5);
  }
  return back ? 1 - k : k;
}
function platformPut(t) {
  var k = platformAt(t);
  t.x = t.homeX + t.num.dx * TS * k;
  t.y = t.homeY + t.num.dy * TS * k;
}
function platformGone(t) { return Math.abs(t.x - t.homeX) + Math.abs(t.y - t.homeY); }

// --- awning: the signature of world 2 ---------------------------------------
// The cloth gives under him, gathers, and throws him on the way he was going.
//   s0  0 at rest, 1 he is in it, 2 it has just thrown
//   v0  how far it has sagged, px; v1 how fast. n0 where along it he is.
//   v2  the hem: it follows the cloth late, which is most of why it is cloth
var AWN_DIP = 15, AWN_DOWN = 0.085, AWN_HOLD = 0.035;
var AWN_CLOTH = [['#d8473f', '#f07a62', '#9c2c33'], ['#2f9a63', '#62c98a', '#1d6b48'],
                 ['#3b78c4', '#74aae6', '#27528f'], ['#e3a52c', '#ffd36a', '#a8711a'], ['#7d56b5', '#ab86dc', '#553782']];

var TH_AWNING = thingKind({
  id: 'awning', name: 'Awning', w: 3, h: 1, stretch: 'x',
  tip: 'A striped shop awning. It dips under him and throws him up and on the way he was going, keeping his speed; higher while jump is held.',
  props: {
    boost: { def: 1, min: 0.5, max: 2.5, step: 0.1, name: 'Bounce' },
    along: { def: 60, min: 0, max: 400, step: 10, name: 'Throws forward (px/s)' },
    hue: { def: 0, min: 0, max: 4, step: 1, name: 'Colour (0 to 4)' }
  },
  step: function (t, dt) {
    var e = t.rider ? P : null;
    if (t.s0 === 1) {
      t.t0 += dt;
      if (!e) awningLetGo(t);
      else {
        t.n0 = P.x + P.w * 0.5 - t.x;
        // Down quickly, then slower and slower: the cloth taking his weight.
        var a = Math.min(1, t.t0 / AWN_DOWN);
        t.v0 = AWN_DIP * (1 - (1 - a) * (1 - a));
        t.v1 = 0;
        if (t.t0 >= AWN_DOWN + AWN_HOLD) awningThrow(t);
      }
    } else if (t.v0 !== 0 || t.v1 !== 0) {
      // Let go: past level, back, and three smaller swings to a rest.
      for (var k = 0; k < 2; k++) {
        t.v1 += (-t.v0 * 900 - t.v1 * 9) * dt * 0.5;
        t.v0 += t.v1 * dt * 0.5;
      }
      if (Math.abs(t.v0) < 0.25 && Math.abs(t.v1) < 6) { t.v0 = t.v1 = 0; t.s0 = 0; }
    }
    t.v2 += (t.v0 - t.v2) * Math.min(1, dt * 14);
    t.t1 += dt;
    if (t.t2 > 0) t.t2 -= dt;
  },
  // Only while he is in it does the line sag: anyone else stands on it level.
  surface: function (t, s) {
    s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y + (t.s0 ? Math.max(0, t.v0) : 0);
    s.vx = 0;
    if (t.s0 === 1) { s.grip = 0; s.hold = true; }
    return true;
  },
  land: function (t, e, speed) {
    if (e !== P) return;
    t.s0 = 1; t.t0 = 0;
    t.n0 = P.x + P.w * 0.5 - t.x;
    t.sf.grip = 0; t.sf.hold = true;                  // from this very tick, not the next
    thingSfx(t, 'awning');
    puff(P.x + P.w * 0.5, t.y + 6, 0, -30, 2, '#fff3d6');
  },
  // Running off its end in the middle of the dip throws him all the same: a
  // landing on the last stripe is still a landing on the awning.
  leave: function (t, e) {
    if (e !== P || t.s0 !== 1) return;
    if (P.dropThrough || P.hitY === 1) awningLetGo(t); else awningThrow(t);
  },
  draw: function (t, cx, cy) { awningDraw(t, Math.round(t.x - cx), Math.round(t.y - cy) - 4); }
});

function awningLetGo(t) { t.s0 = 2; }

function awningThrow(t) {
  // Holding jump, or having pressed it in the dip, is the high one.
  var high = Input.jump.held || surfaceJumpWaiting();
  var k = Math.sqrt(t.num.boost), up = (high ? 1130 : 880) * k;
  var dir = P.vx > 40 ? 1 : P.vx < -40 ? -1 : 0;
  awningLetGo(t);
  t.v1 = -260; t.t2 = 0.2;
  surfaceThrow(P, up, dir * t.num.along);
  if (!high) P.lateV = 1130 * k;                    // pressed a blink too late still counts
  if (high) thingSfx(t, 'doubleJump');
  puff(P.x + P.w * 0.5, t.y + 10, dir * 60, -120, high ? 9 : 5, '#fff3d6');
}

// Cloth hung from its two ends: deepest where he is, nothing at the brackets.
function awningBend(t, x) {
  var c = Math.max(8, Math.min(t.w - 8, t.n0 || t.w * 0.5));
  var a = x < c ? x / c : (t.w - x) / (t.w - c);
  a = Math.max(0, Math.min(1, a * 1.25));
  return a * a * (3 - 2 * a);
}

function awningDraw(t, x, y) {
  // Nobody on it: the cloth hangs still.
  if (Math.abs(t.v0) < 0.5 && Math.abs(t.v2) < 0.2) thStamp('awn|' + (t.num.hue | 0) + '|' + t.w, x, y, t.w + 16, 48, 8, 4, function (sx, sy) { awningPaint(t, sx, sy); });
  else awningPaint(t, x, y);
}
function awningPaint(t, x, y) {
  var pal = AWN_CLOTH[t.num.hue | 0] || AWN_CLOTH[0], w = t.w, i;
  var stripes = Math.round(w / 16);
  if (!(stripes & 1)) stripes++;                       // odd, so both ends are the colour
  // the pole along the top, behind the cloth, and what holds it to the wall
  thR(TH_INK, x - 4, y + 2, 8, 12); thR('#8d9bab', x - 2, y + 4, 4, 8); thR('#d3dce5', x - 2, y + 4, 4, 2);
  thR(TH_INK, x + w - 4, y + 2, 8, 12); thR('#8d9bab', x + w - 2, y + 4, 4, 8); thR('#d3dce5', x + w - 2, y + 4, 4, 2);
  // Neighbours that hang alike go down as one piece: r0 is where the cloth's piece began, s0 the scallop's.
  var r0 = 0, r1 = '', s0 = 0, s1 = '', cy0, by0, sc0, red0;
  for (i = 0; i <= w; i += 2) {
    var bend = awningBend(t, i + 1), top = Math.round(t.v0 * bend * 0.5) * 2;
    var hem = Math.round((t.v2 * 1.25 * bend + Math.sin(t.t1 * 2.1 + i * 0.09) * 0.7) * 0.5) * 2;
    if (hem < top - 8) hem = top - 8;
    var k = Math.floor(i * stripes / w), red = !(k & 1);
    var in_ = (i * stripes / w - k), edge = Math.abs(in_ - 0.5) * 2;           // 0 in the middle of a stripe
    var sy = y + 6 + top, by = y + 24 + hem;                                   // the fold above the hem
    var scal = by + 2 + Math.round((1 - edge * edge) * 4) * 2;                 // and the scallop under it
    var rk = i < w ? sy + '|' + by + '|' + red : '', sk = i < w ? by + '|' + scal + '|' + red : '', n;
    if (sk !== s1) {
      if (i) {
        n = i - s0;
        thR(red0 ? pal[0] : '#f1e4c8', x + s0, by0, n, sc0 - by0 - 2); thR(red0 ? pal[2] : '#cdb98f', x + s0, sc0 - 2, n, 2); thR(TH_INK, x + s0, sc0, n, 2);
      }
      if (rk !== r1) {
        if (i) {
          n = i - r0;
          thR(TH_INK, x + r0, cy0 - 2, n, 2); thR(red0 ? pal[1] : '#fffaf0', x + r0, cy0, n, 4); thR(red0 ? pal[0] : '#f1e4c8', x + r0, cy0 + 4, n, Math.max(0, by0 - cy0 - 8));
          thR(red0 ? pal[2] : '#cdb98f', x + r0, by0 - 4, n, 4);                    // shade in the fold
        }
        r0 = i; r1 = rk; cy0 = sy;
      }
      s0 = i; s1 = sk; by0 = by; sc0 = scal; red0 = red;
    }
  }
  thR(TH_INK, x - 2, y + 6, 2, 20); thR(TH_INK, x + w, y + 6, 2, 20);
}

// --- slope: ground that is not level ----------------------------------------
// Made of whatever it stands on, cut out of the same painted tiles. Everything
// wholly under the line blocks like a tile. Put its tall side against a wall of
// its own height, or another slope: that is where he walks off the top of it.
var TH_SLOPE = thingKind({
  id: 'slope', name: 'Slope', w: 4, h: 2, stretch: 'xy',
  tip: 'A slope from one bottom corner of its box to the opposite top corner. No steeper than 45 degrees: at least as wide as it is tall. Put its tall side against solid ground of the same height.',
  props: {
    dir: { def: 1, min: -1, max: 1, step: 2, name: 'Goes up to (1 right, -1 left)' },
    grip: { def: 1, min: 0.05, max: 1, step: 0.05, name: 'Grip (0.15 is ice)' },
    rush: { def: 0, min: 0, max: 500, step: 10, name: 'Speed gained running down it (px/s)' },
    mat: { pick: 'surf', name: 'Made of', none: 'What it stands on' }
  },
  reset: function (t) {
    t.pic = null;
    var s = t.sf;
    t.def.surface(t, s);
    for (var tx = t.tx; tx < t.tx + t.w / TS; tx++)
      for (var ty = t.ty; ty < t.ty + t.h / TS; ty++)
        if (slopeUnder(s, tx, ty)) thingSolid(tx, ty, true);
  },
  surface: function (t, s) {
    var up = t.num.dir >= 0;
    s.x0 = t.x; s.x1 = t.x + t.w;
    s.y0 = up ? t.y + t.h : t.y; s.y1 = up ? t.y : t.y + t.h;
    s.vx = s.vy = 0; s.grip = t.num.grip; s.rush = t.num.rush; s.oneway = false;
    return true;
  },
  mail: function (t, m) { return m.y > surfTop(t.sf, m.x, 0) + 2; },
  draw: function (t, cx, cy) { slopeDraw(t, Math.round(t.x - cx), Math.round(t.y - cy)); }
});

// Is this whole tile below the line? Its nearer top corner says.
function slopeUnder(s, tx, ty) {
  var low = s.y0 > s.y1 ? tx * TS : tx * TS + TS;          // the corner over the lower end
  return s.y0 + (s.y1 - s.y0) * (low - s.x0) / (s.x1 - s.x0) <= ty * TS + 0.01;
}

function slopeMat(t) {
  var k = t.num.mat ? levelKinds().surf.byName[t.num.mat] : undefined;
  if (k !== undefined) return k;
  // The ground under its middle, then beside it.
  var a = [[t.tx + (t.w / TS >> 1), t.ty + t.h / TS], [t.tx + (t.num.dir >= 0 ? t.w / TS : -1), t.ty], [t.tx + (t.num.dir >= 0 ? -1 : t.w / TS), t.ty + t.h / TS]];
  for (var i = 0; i < a.length; i++)
    if (a[i][0] >= 0 && a[i][0] < World.w && a[i][1] < World.h && tileAt(a[i][0], a[i][1]) === SOLID) return World.mat ? World.mat[wIdx(a[i][0], a[i][1])] | 0 : 0;
  return 0;
}

function slopeDraw(t, x, y) {
  if (!t.pic || t.picFrom !== sprArrived() || t.picLit !== looksNow().light.scene) slopePaint(t);
  if (t.pic) bx.drawImage(t.pic, x, y);
}

// Painted once, two px at a time: the material's own face, slid down to the
// line, with what it has underneath. One row further down than the box, because
// the ground it stands on would otherwise show its paving through the hill.
function slopePaint(t) {
  if (typeof document === 'undefined') return;
  var W2 = t.w, H2 = t.h + TS * 2, s = t.sf, k = slopeMat(t), d = SURF_DEF[k], i, r;
  var face = TILE_SURF_CLIP[k] || 'tile.street', deep = d && d.under || (d && d.face === 'all' ? face : 'tile.dirt');
  if (d && d.face === 'below') face = deep;
  var sub = d && d.sub && d.face !== 'below' && d.face !== 'all' ? d.sub : '';      // what hangs under the face goes down the hill with it
  var top = slopeCanvas(W2, TS * 2), fill = slopeCanvas(W2, H2), pic = slopeCanvas(W2, H2), was = bx, lit = SPR.tint;
  looksLight('scene');                                      // it is ground: the light the tiles beside it are in, not the people's
  try {
    for (i = 0; i < W2; i += TS) {
      var tx = t.tx + i / TS;
      bx = top.getContext('2d');
      slopeTile(face, d, tx, t.ty, i, 0, true);
      if (sub) slopeTile(sub, null, tx, t.ty + 1, i, TS, false);
      bx = fill.getContext('2d');
      for (r = 0; r < H2; r += TS) slopeTile(deep, null, tx, t.ty + r / TS, i, r, false);
    }
  } finally { bx = was; SPR.tint = lit; }
  // Where its foot runs into ground of another kind, what lies on the hill runs out thin there instead of ending in an upright cut.
  var low = s.y0 > s.y1 ? t.tx - 1 : t.tx + W2 / TS, fr = t.ty + t.h / TS, thin = !!World.mat && low >= 0 && low < World.w && fr < World.h && tileAt(low, fr) === SOLID && (World.mat[wIdx(low, fr)] | 0) !== k;
  var g = pic.getContext('2d');
  for (i = 0; i < W2; i += 2) {
    var ly = Math.round((surfTop(s, t.x + i + 1, 0) - t.y) * 0.5) * 2;
    var col = t.tx + (i / TS | 0), foot = t.ty + t.h / TS, end = tileAt(col, foot) !== SOLID ? t.h : sub && tileAt(col, foot + 1) === SOLID ? H2 : t.h + TS, n = Math.min(sub ? TS * 2 : TS, end - ly);
    var far = s.y0 > s.y1 ? i : W2 - 2 - i, cut = thin && far < 62 && 12 + Math.round(far * 0.34 + 1.6 * Math.sin(far * 0.19) + 0.9 * Math.sin(far * 0.43)) * 2 < n;
    if (cut) n = 12 + Math.round(far * 0.34 + 1.6 * Math.sin(far * 0.19) + 0.9 * Math.sin(far * 0.43)) * 2;
    if (end > ly) g.drawImage(fill, i, ly, 2, end - ly, i, ly, 2, end - ly);
    if (n > 0) { g.clearRect(i, ly, 2, n); g.drawImage(top, i, 0, 2, n, i, ly, 2, n); }
    if (cut) { g.fillStyle = 'rgba(38,70,140,0.34)'; g.fillRect(i, ly + n - 4, 2, 4); g.fillRect(i, ly + n - 2, 2, 2); g.fillStyle = 'rgba(16,14,34,0.6)'; g.fillRect(i, ly + n, 2, 2); }
  }
  // Snow has its blue line on a hill too, as the flat ground beside it has: white on a white sky has no edge otherwise.
  if (d && /^w06\./.test(d.edge || '')) {
    g.fillStyle = '#4a7cb0';
    lit = looksNow().light.scene; if (lit) { var li = parseInt(lit.slice(1), 16); g.fillStyle = 'rgb(' + (74 * (li >> 16) / 255 | 0) + ',' + (124 * (li >> 8 & 255) / 255 | 0) + ',' + (176 * (li & 255) / 255 | 0) + ')'; }
    for (i = 0; i < W2; i += 2) g.fillRect(i, Math.round((surfTop(s, t.x + i + 1, 0) - t.y) * 0.5) * 2, 2, t.h > t.w * 0.75 ? 2 : 1);
  }
  t.pic = pic; t.picFrom = sprArrived(); t.picLit = looksNow().light.scene;
}
function slopeCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = w; c.height = h; c.getContext('2d').imageSmoothingEnabled = false;
  return c;
}
function slopeTile(clip, d, tx, ty, x, y, open) {
  if (sprHas(clip) && sprDraw(bx, clip, tileVariant(tx, ty, SPR.clips[clip].frames, clip), x + TS * 0.5, y + TS, false)) return;
  if (lookFallback(d, tx, ty, x, y, open, TS)) return;
  thR(PAL.rock, x, y, TS, TS);
  if (open) thR(PAL.rockTop, x, y, TS, 6);
}

// --- ice: a frozen top on whatever is under it --------------------------------
var TH_ICE = thingKind({
  id: 'ice', name: 'Ice', w: 5, h: 1, stretch: 'x',
  tip: 'A frozen surface. Lay it over the top row of the ground, or hang it in the air as a slab. He speeds up and stops slowly on it; a jump off it is an ordinary jump.',
  props: { grip: { def: 0.15, min: 0.03, max: 1, step: 0.01, name: 'Grip (1 is ordinary ground)' } },
  step: function (t, dt) { t.t0 += dt; },
  surface: function (t, s) {
    s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; s.vx = s.vy = 0;
    s.grip = t.num.grip; s.oneway = false;
    return true;
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), hang = '', c;
    for (c = 0; c < t.w; c += TS) hang += solidAt(t.tx + (c / TS | 0), t.ty) ? 0 : 1;
    if (sprHas('things.ice.0')) iceDraw(t, x, y, hang);
    else thStamp('ice|' + t.tx + '|' + t.w + '|' + hang, x, y, t.w, 40, 0, 0, function (sx, sy) { icePaint(t, sx, sy, hang); });
    // one glint that travels along it, now and then
    var gx = ((t.t0 * 190 + t.tx * 41) % (t.w + 420)) | 0;
    if (gx < t.w - 8) { thR('#ffffff', x + (gx & ~1), y + 2, 8, 2); thR('#ffffff', x + (gx & ~1) - 4, y + 6, 6, 2); }
  }
});
if (typeof sprAdd === 'function') sprAdd([0, 1, 2, 3].map(function (i) { return { sheet: 'things-ice.png', clip: 'things.ice.' + i, w: 168, h: 44, y: i * 44, frames: 1 }; })
  .concat([{ sheet: 'things-ice.png', clip: 'things.ice.letter', w: 14, h: 9, x: 170, y: 0, frames: 1 }]));
// Painted ice. Each of its ends is one of two: where there is ground beside it, it runs out thin into that; over a drop it ends in a rounded lip.
function iceDraw(t, x, y, hang) {
  var n = hang.length, a = 0, b, e, half = Math.round(n / 2) * TS;
  while (a < n) {                                          // runs that lie on the ground, and runs that hang free with longer icicles
    for (b = a; b < n && hang.charAt(b) === hang.charAt(a); b++) {}
    for (e = 0; e < 2; e++) {                              // the left half with its end, the right half with its own
      var x0 = Math.max(a * TS, e ? half : 0), x1 = Math.min(b * TS, e ? n * TS : half); if (x1 <= x0) continue;
      bx.save(); bx.beginPath(); bx.rect(x + x0, y, x1 - x0, 44); bx.clip();
      sprStretch(bx, 'things.ice.' + ((hang.charAt(a) === '1' ? 2 : 0) + (solidAt(e ? t.tx + n : t.tx - 1, t.ty) ? 0 : 1)), 0, x, y, t.w, 20, 20);
      bx.restore();
    }
    a = b;
  }
  if (n > 9) thPic('things.ice.letter', 0, x + 70 + (t.tx * 37) % (t.w - 150), y + 4);
}
// `hang` has a 1 for every tile of it with nothing solid behind: there it is a slab with long teeth.
function icePaint(t, x, y, hang) {
    for (var i = 0; i < t.w; i += 2) {
      var tx = t.tx + (i / TS | 0), slab = hang.charAt(i / TS | 0) === '1', n = (i >> 1) + t.tx * 16;
      // teeth of different lengths, the same ones every time
      var tooth = ((tx * 7 + (i >> 3) * 5) % 4) * 4 + 4, e = Math.abs((i & 7) - 3) >> 1;
      var deep = (slab ? 20 : 12) + Math.max(0, tooth - e * 6), end = i < 2 || i >= t.w - 2;
      if (end) deep = slab ? 18 : 10;
      thR('#dff7ff', x + i, y, 2, 2);
      thR('#ffffff', x + i, y + 2, 2, 2);
      thR('#b5e8fb', x + i, y + 4, 2, 6);
      thR('#86cdee', x + i, y + 10, 2, Math.max(0, deep - 12));
      thR('#5da5d1', x + i, y + deep - 2, 2, 2);
      thR('#2f6d96', x + i, y + deep, 2, 2);
      if (end) thR('#2f6d96', x + i, y, 2, deep);
      if (n % 24 === 5 || n % 24 === 6 || n % 24 === 9) thR('#eefcff', x + i, y + 4 + (n % 3) * 2, 2, 4);   // a scratch of light
    }
}

// --- belt: a floor that goes somewhere --------------------------------------
var TH_BELT = thingKind({
  id: 'belt', name: 'Conveyor belt', w: 6, h: 1, stretch: 'x',
  tip: 'A belt that carries him along. Lay it over the top row of the ground or hang it in the air. A jump off it keeps its speed. With a link, the switch turns it round.',
  props: { speed: { def: 150, min: -400, max: 400, step: 10, name: 'Speed (px/s, minus is left)' } },
  signal: function (t, on) { if (t.on !== on) thingSfx(t, 'belt'); t.on = on; },
  step: function (t, dt) {
    var want = t.n1 ? 0 : t.on ? -t.num.speed : t.num.speed;      // n1: somebody holds it still
    t.v1 = t.s1 ? approach(t.v1, want, 900 * dt) : want;      // it slows before it turns round
    t.s1 = 1;
    t.v0 += t.v1 * dt;
  },
  surface: function (t, s) {
    s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; s.vx = s.vy = 0;
    s.push = t.rider ? t.v1 * Things.beltK : t.v1; s.oneway = tileAt(t.tx + 1, t.ty) !== SOLID;
    return true;
  },
  // A belt that lies on nothing and is let into nothing hangs from the roof, on two rods.
  drawBack: function (t, cx, cy) {
    if (t.x + t.w < cx || t.x > cx + view.w || t.y < cy) return;
    var n = Math.round(t.w / TS), i;
    for (i = -1; i <= n; i++) if (solidAt(t.tx + i, t.ty) || (i >= 0 && i < n && solidAt(t.tx + i, t.ty + 1))) return;
    for (i = 0; i < 2; i++) hangRod(i ? t.x + t.w - 38 : t.x + 38, t.y + 8, cx, cy);
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, right = t.v1 >= 0 ? 1 : 0;
    var step = ((Math.floor(t.v0 / 20) % 3) + 3) % 3, run = ((Math.round(t.v0 * 0.5) * 2 % 16) + 16) % 16, turn = Math.floor(t.v0 / 6) & 1;
    if (sprHas('w04.belt') && sprHas('w04.beltrubber') && sprHas('w04.beltend')) {
      var eighth = run >> 1, third = ((Math.floor(t.v0 / 5) % 4) + 4) % 4;
      sprStretch(bx, 'w04.belt', 0, x, y, w, 24, 24);
      thStamp('beltway|' + w + '|' + right + '|' + step, x, y, w, 24, 0, 0, function (sx, sy) { beltArrows(sx, sy, w, right, step); });
      sprStretch(bx, 'w04.beltrubber', eighth, x, y, w, 2, 2);
      sprDraw(bx, 'w04.beltend', third, x + 12, y + 24, false); sprDraw(bx, 'w04.beltend', third, x + w - 12, y + 24, false);
      return;
    }
    thStamp('belt|' + w + '|' + right + '|' + step, x, y, w, 24, 0, 0, function (sx, sy) { beltFrame(sx, sy, w, right, step); });
    thStamp('rubber|' + w + '|' + run, x, y, w, 6, 0, 0, function (sx, sy) { beltRubber(sx, sy, w, run); });
    for (var i = 0; i < 2; i++) thStamp('roller|' + turn, i ? x + w - 20 : x, y, 20, 24, 0, 0, function (sx, sy) { beltRoller(sx, sy, turn); });
  }
});
// An iron rod from here (its middle and its foot, in the level) straight up to whatever is solid there, or out of the picture. Dark: it holds, and
// nobody is to think he can climb it.
function hangRod(wx, foot, cx, cy) {
  var tx = Math.floor(wx / TS), ty = Math.floor(foot / TS) - 1, top = Math.floor(cy / TS) - 1, x = Math.round(wx - cx), y1 = Math.round(foot - cy), y0, k;
  if (x < -8 || x > view.w + 8) return;
  while (ty >= top && ty >= 0 && !solidAt(tx, ty)) ty--;
  y0 = Math.round((ty + 1) * TS - cy); if (ty < 0) y0 = Math.min(y0, -8);
  if (y1 <= y0) return;
  thR(TH_INK, x - 3, y0, 6, y1 - y0); thR('#36404d', x - 1, y0, 2, y1 - y0);
  for (k = foot - 64; k > cy + y0; k -= 160) { thR(TH_INK, x - 5, Math.round(k - cy), 10, 14); thR('#4d5968', x - 3, Math.round(k - cy) + 2, 6, 10); }
}
// The frame, and the arrows that say which way before he steps on it.
function beltFrame(x, y, w, right, step) {
  thR(TH_INK, x, y, w, 24);
  thR('#4d5968', x + 2, y + 6, w - 4, 16);
  thR('#738293', x + 2, y + 6, w - 4, 2);
  thR('#36404d', x + 2, y + 18, w - 4, 4);
  for (var i = 0; i < w - 40; i += 32) {
    var ax = x + 20 + i, lit = ((step - i / 32) % 3 + 3) % 3 === 0;
    bx.fillStyle = lit ? '#ffd24a' : '#b98d2b';
    for (var q = 0; q < 5; q++) {
      var dx = right ? (q < 3 ? q : 4 - q) : (q < 3 ? 2 - q : q - 2);
      bx.fillRect(ax + dx * 2, y + 9 + q * 2, 4, 2); bx.fillRect(ax + 8 + dx * 2, y + 9 + q * 2, 4, 2);
    }
  }
}
// The same arrows on the painted frame: lamps in its dark bed, the lit ones run the way the belt runs. They keep their light at night.
function beltArrows(x, y, w, right, step) {
  for (var i = 0; i < w - 40; i += 32) {
    var ax = x + 24 + i, lit = ((step - i / 32) % 3 + 3) % 3 === 0;
    for (var q = 0; q < 5; q++) {
      var dx = right ? (q < 3 ? q : 4 - q) : (q < 3 ? 2 - q : q - 2);
      bx.fillStyle = lit ? (q < 1 ? '#fff0a0' : q < 4 ? '#ffd24a' : '#e8a838') : (q < 1 ? '#c8a040' : q < 4 ? '#b08630' : '#8c6824');
      bx.fillRect(ax + dx * 2, y + 8 + q * 2, 4, 2); bx.fillRect(ax + 8 + dx * 2, y + 8 + q * 2, 4, 2);
    }
  }
}
// The rubber, `run` px on its way to the next cleat.
function beltRubber(x, y, w, run) {
  thR('#262d38', x + 2, y, w - 4, 6);
  thR('#5b6777', x + 2, y, w - 4, 2);
  bx.fillStyle = '#9aa7b6';
  for (var i = run; i < w - 6; i += 16) bx.fillRect(x + 2 + i, y, 4, 2);
  bx.fillStyle = '#12161d';
  for (i = run; i < w - 4; i += 16) bx.fillRect(x + 2 + i, y + 2, 2, 4);
}
// A roller at each end, turning.
function beltRoller(x, y, turn) {
  thR(TH_INK, x + 2, y, 16, 24); thR(TH_INK, x, y + 4, 20, 16);
  thR('#8d9bab', x + 4, y + 4, 12, 16); thR('#8d9bab', x + 2, y + 6, 16, 12);
  thR('#cdd7e0', x + 4, y + 4, 10, 2); thR('#5b6777', x + 4, y + 18, 12, 2);
  thR(TH_INK, x + 8, y + 10, 4, 4);
  if (turn) thR(TH_INK, x + 9, y + 6, 2, 12); else thR(TH_INK, x + 4, y + 11, 12, 2);
  thR('#262d38', x + 4, y, 12, 4); thR('#5b6777', x + 4, y, 12, 2);
}

// --- spring: straight up, the same every time -------------------------------
var SPR_REST = 10;                                    // px from the top of its tile to the pad at rest
var TH_SPRING = thingKind({
  id: 'spring', name: 'Spring', w: 1, h: 1, stretch: 'x',
  tip: 'Stands on the ground and throws whatever lands on it, always the same height. A sideways kick sends it along as well.',
  props: {
    rise: { def: 8, min: 2, max: 24, step: 0.5, name: 'Throws this high (tiles)' },
    kick: { def: 0, min: -700, max: 700, step: 10, name: 'Sideways kick (px/s)' }
  },
  step: function (t, dt) {
    if (t.s0 === 1) {
      t.t0 += dt;
      t.v0 = 12 * Math.min(1, t.t0 / 0.05);
      if (!t.rider) t.s0 = 2;
      else if (t.t0 >= 0.075) springThrow(t, P);
    } else if (t.s0 === 2) {
      for (var k = 0; k < 2; k++) { t.v1 += (-t.v0 * 1500 - t.v1 * 11) * dt * 0.5; t.v0 += t.v1 * dt * 0.5; }
      if (Math.abs(t.v0) < 0.3 && Math.abs(t.v1) < 8) { t.v0 = t.v1 = 0; t.s0 = 0; }
    }
  },
  surface: function (t, s) {
    s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y + SPR_REST + Math.max(0, t.v0); s.vx = 0;
    if (t.s0 === 1) { s.grip = 0; s.hold = true; }
    return true;
  },
  leave: function (t, e) {
    if (e !== P || t.s0 !== 1) return;
    if (P.dropThrough || P.hitY === 1) t.s0 = 2; else springThrow(t, P);     // run over at full speed
  },
  land: function (t, e, speed) {
    if (e !== P) { t.v0 = 12; springThrow(t, e); return; }
    t.s0 = 1; t.t0 = 0; t.sf.grip = 0; t.sf.hold = true;
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), w = t.w, foot = Math.round(t.y - cy) + t.h, i;
    var top = Math.round((t.y - cy + SPR_REST + Math.max(-26, t.v0)) * 0.5) * 2;
    var mid = x + (w >> 1), n = 4, len = foot - 6 - (top + 8);
    if (sprHas('things.spring.pad')) {
      sprStretch(bx, 'things.spring.foot', 0, x - 2, foot - 9, w + 4, 12, 12);
      for (i = 0; i < Math.max(1, Math.round(w / 24)); i++) springCoil(x + Math.round(w * (i + 0.5) / Math.max(1, Math.round(w / 24))), top + 9, foot - 7);
      sprStretch(bx, 'things.spring.pad', 0, x - 2, top - 2, w + 4, 18, 18);
      return;
    }
    // the coil: four turns, however far apart they are
    for (i = 0; i < n; i++) {
      var a = top + 8 + Math.round(len * i / n), b = top + 8 + Math.round(len * (i + 1) / n), h = Math.max(2, b - a);
      thR(TH_INK, mid - 11, a, 22, h);
      thR('#76859a', mid - 9, a, 18, h);
      thR('#d6e0ea', mid - 9, a, 18, Math.min(2, h));
      if (h > 4) { thR(TH_INK, mid - 11, a + (h >> 1) + 1, 22, h - (h >> 1) - 1); thR('#3a4656', mid - 9, a + (h >> 1) + 1, 18, 1); }
    }
    thBox(x, foot - 8, w, 8, '#5d6b7c', '#93a3b4', '#3d4857');
    thBox(x - 2, top, w + 4, 10, '#e0453d', '#ff9a7c', '#97262c');
    thR('#fff1dc', mid - 6, top + 4, 12, 2);
  }
});

if (typeof sprAdd === 'function') sprAdd([
  { sheet: 'things-spring.png', clip: 'things.spring.pad', w: 68, h: 16, x: 0, y: 0, frames: 1 },
  { sheet: 'things-spring.png', clip: 'things.spring.foot', w: 68, h: 10, x: 72, y: 0, frames: 1 },
  { sheet: 'things-bell.png', clip: 'things.bell', w: 40, h: 42, frames: 1 }
]);
// One coil from y0 down to y1, its middle at x: three turns, the front of each a slanted bar with the light on it, the back a dark one behind.
function springCoil(x, y0, y1) {
  var n = y1 - y0 < 12 ? 2 : 3, k, j, a, h = (y1 - y0) / n, th = h > 6 ? 4 : 3;
  if (h < 1) return;
  for (k = 0; k < n; k++) { a = Math.round(y0 + h * (k + 0.5)); for (j = 0; j < 7; j++) thR(j < 1 || j > 5 ? '#1c1626' : '#3a4658', x - 7 + j * 2, a + Math.round((6 - j) * h / 14), 2, 3); }
  for (k = 0; k < n; k++) for (j = 0; j < 8; j++) {
    a = Math.round(y0 + h * k + j * h / 16);
    thR('#1c1626', x - 8 + j * 2, a - 1, 2, th + 2);
    if (j === 0 || j === 7) { thR('#485468', x - 8 + j * 2, a, 2, th); continue; }
    thR(j < 5 ? '#a0b0bc' : '#6c7c90', x - 8 + j * 2, a, 2, th); thR(j < 4 ? '#e4f0f0' : '#a0b0bc', x - 8 + j * 2, a, 2, 1); thR('#485468', x - 8 + j * 2, a + th - 1, 2, 1);
  }
}

function springThrow(t, e) {
  t.s0 = 2; t.v1 = -760;
  surfaceThrow(e, Math.sqrt(2 * TUNE.gravity * t.num.rise * TS), 0);
  if (t.num.kick) { e.vx = t.num.kick; surfaceCap(e); if (e === P) P.facing = t.num.kick > 0 ? 1 : -1; }
  thingSfx(t, 'spring');
  puff(t.x + t.w * 0.5, t.y + SPR_REST, 0, -160, 5, '#ffe9c4');
}

// --- switch: a counter bell on a post ----------------------------------------
// A letter rings it, a package near it rings it, and so does landing on it. All
// the switches with one link number agree: the last one rung keeps the clock.
var TH_SWITCH = thingKind({
  id: 'switch', name: 'Switch', w: 1, h: 2, stretch: '', link: 1,
  tip: 'A bell on a post. A letter, a blast, or landing on it turns on everything with its link number.',
  props: {
    secs: { def: 0, min: 0, max: 60, step: 0.5, name: 'Stays on (s, 0 is for good)' },
    flip: { def: 0, min: 0, max: 1, step: 1, name: 'A second hit turns it off (0 or 1)' }
  },
  signal: function (t, on) { t.on = on; t.t0 = 0; },
  step: function (t, dt) {
    if (t.t1 > 0) t.t1 -= dt;
    t.n1 = t.n0; t.n0 = Duo.on ? Math.max(0, P.fxTossAnim) : P.fxTossAnim;      // of two, the nearer one changes: an old throw is not a new one
    if (t.on && t.t0 > 0) {
      var was = t.t0;
      t.t0 -= dt;
      if (t.t0 <= 0) { thingSignal(t.link, false); t.on = false; thingSfx(t, 'switch'); }
      // It ticks for the last two seconds, quicker for the last one.
      else if (t.t0 < 2 && Math.floor(was * (t.t0 < 1 ? 4 : 2)) !== Math.floor(t.t0 * (t.t0 < 1 ? 4 : 2))) thingSfx(t, 'tallyTick');
    }
    // the bell: pressed flat by the hit, up past its rest, still
    if (t.v0 !== 0 || t.v1 !== 0) {
      for (var k = 0; k < 2; k++) { t.v1 += (-t.v0 * 1400 - t.v1 * 13) * dt * 0.5; t.v0 += t.v1 * dt * 0.5; }
      if (Math.abs(t.v0) < 0.2 && Math.abs(t.v1) < 6) t.v0 = t.v1 = 0;
    }
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y + 8; s.vx = s.vy = 0; return true; },
  land: function (t, e) { if (e === P) switchHit(t); },
  // Standing right at it, the letter leaves his hand already past it. That counts.
  zone: function (t) { if (t.n0 > t.n1) switchHit(t); },
  mail: function (t, m) { if (m.y > t.y + 40) return false; switchHit(t); return true; },
  blast: function (t) { switchHit(t); },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), mid = x + 16, foot = y + t.h, i;
    if (sprHas('things.bell')) { bellDraw(t, x, y); return; }
    // the post, and its foot
    thR(TH_INK, mid - 6, y + 30, 12, foot - y - 30);
    thR('#8a5a31', mid - 4, y + 30, 8, foot - y - 32); thR('#b9824c', mid - 4, y + 30, 2, foot - y - 32);
    thBox(mid - 12, foot - 8, 24, 8, '#66727f', '#a7b4c1', '#4a5665');
    // the plate, with a lamp in it
    thBox(x, y + 24, 32, 12, '#66727f', '#a7b4c1', '#4a5665');
    var blink = t.on && t.t0 > 0 && t.t0 < 2 && (t.t0 * (t.t0 < 1 ? 8 : 4) & 1);
    var c = t.on && !blink ? '#8ff0a0' : '#e2564e';
    thR(TH_INK, mid - 6, y + 26, 12, 8); thR(c, mid - 4, y + 28, 8, 4); thR('#ffffff', mid - 4, y + 28, 2, 2);
    // what is left of its time, as a bar along the plate's foot
    if (t.on && t.num.secs > 0 && t.t0 > 0) { thR(TH_INK, x, y + 36, 32, 6); thR('#8ff0a0', x + 2, y + 38, Math.ceil(28 * Math.min(1, t.t0 / t.num.secs) / 2) * 2, 2); }
    // the bell: seven rows of a dome, squashed or stretched by the ring
    var tall = Math.max(8, Math.min(26, 16 - Math.round(t.v0))), rows = 7;
    for (i = 0; i < rows; i++) {
      var f = i / rows, half = Math.round(Math.sqrt(1 - (1 - f - 0.07) * (1 - f - 0.07)) * 7.5) * 2;
      var ry = y + 24 - tall + Math.round(tall * i / rows), rh = Math.round(tall * (i + 1) / rows) - Math.round(tall * i / rows);
      thR(TH_INK, mid - half - 2, ry - (i ? 0 : 2), half * 2 + 4, rh + (i ? 0 : 2));
      thR(i < 2 ? '#ffe28a' : i < 5 ? '#e8b93a' : '#b98524', mid - half, ry, half * 2, rh);
      if (i > 0 && i < 5) thR('#fff6cf', mid - half + 4, ry, 4, rh);
    }
    var top = y + 24 - tall, push = t.v0 > 3 ? 2 : 0;
    thR(TH_INK, mid - 4, top - 8 + push, 8, 8); thR('#d3dce5', mid - 2, top - 6 + push, 4, 4);
    // rings of sound
    if (t.t1 > 0.12) {
      var r = Math.round((0.45 - t.t1) * 34) * 2 + 18;
      bx.fillStyle = '#fff6cf';
      for (i = -1; i <= 1; i += 2) { bx.fillRect(mid + i * r - 1, y + 8, 2, 10); bx.fillRect(mid + i * (r - 4) - 1, y + 2, 2, 6); bx.fillRect(mid + i * (r - 4) - 1, y + 18, 2, 6); }
    }
  }
});

function bellDraw(t, x, y) {
  var mid = x + 16, blink = t.on && t.t0 > 0 && t.t0 < 2 && (t.t0 * (t.t0 < 1 ? 8 : 4) & 1), on = t.on && !blink, i;
  thPic('things.bell', 0, x - 4, y + 22);
  thR(on ? '#1c6a44' : '#7c1c28', mid - 4, y + 26, 8, 4); thR(on ? '#5cd884' : '#e2564e', mid - 4, y + 26, 7, 3); thR(on ? '#b8ffc0' : '#ff9a80', mid - 3, y + 26, 4, 2); thR('#ffffff', mid - 3, y + 26, 2, 1);
  bx.globalAlpha = on ? 0.24 : 0.12; thR(on ? '#8ff0a0' : '#ff6a50', mid - 8, y + 23, 16, 10); bx.globalAlpha = 1;
  // what is left of its time, as a bar hung under the plate
  if (t.on && t.num.secs > 0 && t.t0 > 0) {
    var len = Math.ceil(28 * Math.min(1, t.t0 / t.num.secs) / 2) * 2;
    thR('#1c1626', x, y + 34, 32, 7); thR('#2c3444', x + 2, y + 36, 28, 3); thR(blink ? '#f8b440' : '#5cd884', x + 2, y + 36, len, 3); thR(blink ? '#ffe8a0' : '#b8ffc0', x + 2, y + 36, len, 1);
  }
  // the bell gives when it is hit and rings itself still
  var tall = Math.max(8, Math.min(26, 16 - Math.round(t.v0)));
  thStamp('bell|' + tall, x - 2, y + 24 - tall - 10, 36, 40, 0, 0, function (sx, sy) { bellPaint(sx + 18, sy + 10, tall); });
  var top = y + 24 - tall, push = t.v0 > 3 ? 2 : 0;
  thR('#1c1626', mid - 4, top - 7 + push, 8, 7); thR('#1c1626', mid - 3, top - 8 + push, 6, 1); thR('#6c7c90', mid - 3, top - 7 + push, 6, 5); thR('#a0b0bc', mid - 3, top - 7 + push, 4, 4); thR('#f4fcfc', mid - 2, top - 7 + push, 2, 2);
  if (t.t1 > 0.12) {                                       // rings of sound
    var r = Math.round((0.45 - t.t1) * 34) * 2 + 18;
    bx.fillStyle = '#fff6cf';
    for (i = -1; i <= 1; i += 2) { bx.fillRect(mid + i * r - 1, y + 8, 2, 10); bx.fillRect(mid + i * (r - 4) - 1, y + 2, 2, 6); bx.fillRect(mid + i * (r - 4) - 1, y + 18, 2, 6); }
  }
}
// The brass dome, tall px high, its middle at mid and its top on row y; the light goes round it from the upper left.
function bellPaint(mid, y, tall) {
  var r, q, f, half, u, T = ['#5c3818', '#8c5c20', '#bc8428', '#e4b03c', '#ffd864', '#fff4b8'], k;
  for (r = 0; r < tall; r++) {
    f = (r + 0.7) / tall; half = r >= tall - 3 ? 15 : Math.max(3, Math.round(Math.sqrt(1 - (1 - f) * (1 - f)) * 14));
    thR('#1c1626', mid - half - 1, y + r, half * 2 + 2, 1); if (!r) thR('#1c1626', mid - half + 1, y - 1, half * 2 - 2, 1);
    for (q = -half; q < half; q++) {
      u = (q + 0.5) / half + (1 - f) * 0.1 + (((q + r) & 1) ? 0.05 : 0);
      k = u < -0.88 ? 2 : u < -0.66 ? 3 : u < -0.5 ? 4 : u < -0.28 ? 5 : u < -0.1 ? 4 : u < 0.36 ? 3 : u < 0.66 ? 2 : u < 0.88 ? 1 : 2;      // the last strip: what the world behind throws back
      if (f < 0.25 && k < 5 && k > 1) k++;
      if (r === tall - 3) k = Math.min(5, k + 1); else if (r === tall - 1) k = Math.max(0, k - 2); else if (r === tall - 4) k = Math.max(0, k - 2);
      thR(T[k], mid + q, y + r, 1, 1);
    }
  }
}

function switchHit(t) {
  if (t.t1 > 0) return;                         // one ring at a time, however fast the letters come
  t.t1 = 0.45; t.v0 = 5; t.v1 = 130;
  var on = t.num.flip && t.on ? false : true, same = on === t.on;
  thingSignal(t.link, on);
  t.on = on;                                    // also with no link, so it shows
  t.t0 = on ? t.num.secs : 0;
  thingSfx(t, 'switch');
  if (!same) puff(t.x + 16, t.y + 8, 0, -120, 6, '#ffe28a');
}

// --- door: a roller shutter ---------------------------------------------------
//   v0 how far open, 0 to 1. s0 which way it is going. t0 the tell before it goes.
var DOOR_COLS = ['w01', 'w03', 'w08', 'w09', 'w10'];
if (typeof sprAdd === 'function') DOOR_COLS.forEach(function (w, i) {
  sprAdd([['box', 40, 18, 0], ['slats', 32, 64, 20], ['foot', 32, 14, 86], ['guide', 32, 32, 102]].map(function (q) { return { sheet: 'things-door.png', clip: 'things.door.' + q[0] + '.' + w, w: q[1], h: q[2], x: i * 48, y: q[3], frames: 1 }; }));
});
if (typeof sprAdd === 'function') sprAdd([{ sheet: 'things-door.png', clip: 'things.door.scratch', w: 20, h: 12, x: 0, y: 136, frames: 1 }]);
// The painted shutter: the curtain hangs from its foot upwards, between two guides that stay, so an open door is still a doorway.
function doorDraw(t, x, y, hang) {
  var w = '.' + DOOR_COLS[thLook(DOOR_COLS)], rattle = t.t0 > 0 ? (Math.floor(t.t0 * 40) & 1) * 2 - 1 : 0, q, go = t.on !== !!t.num.open;
  if (hang > 0) {
    bx.save(); bx.beginPath(); bx.rect(x, y, 32, hang); bx.clip();
    for (q = y + hang - 14 - 64; q > y - 64; q -= 64) thPic('things.door.slats' + w, 0, x + rattle, q);
    if (w === '.w01') thPic('things.door.scratch', 0, x + 7 + rattle, y + hang - 32);                      // somebody down here would like to be let in
    thPic('things.door.foot' + w, 0, x + rattle, y + hang - 14);
    thR('rgba(16,12,28,0.32)', x, y + 10, 32, 5); thR('rgba(16,12,28,0.16)', x, y + 15, 32, 5);          // the box throws its shadow on it
    bx.restore();
  }
  bx.save(); bx.beginPath(); bx.rect(x, y, 32, t.h); bx.clip();
  for (q = y; q < y + t.h; q += 32) thPic('things.door.guide' + w, 0, x, q);
  bx.restore();
  thPic('things.door.box' + w, 0, x - 4, y - 8);
  // the light in its ring: red shut, green open, brighter for the moment before it goes
  var hot = t.t0 > 0 && (Math.floor(t.t0 * 20) & 1);
  thR(go ? '#1c6a44' : '#7c1c28', x + 12, y - 4, 8, 7); thR(go ? '#48c878' : '#d8443c', x + 12, y - 4, 7, 6); thR(go ? '#a4f8b0' : '#ff8468', x + 13, y - 3, 4, 3); thR('#ffffff', x + 13, y - 3, hot ? 4 : 2, hot ? 3 : 1);
  bx.globalAlpha = hot ? 0.4 : 0.14; thR(go ? '#8ff0a0' : '#ff6a50', x + 8, y - 7, 16, 14); bx.globalAlpha = 1;
}
var TH_DOOR = thingKind({
  id: 'door', name: 'Door', w: 1, h: 3, stretch: 'y', link: 1,
  tip: 'A roller shutter that blocks the way until its link is turned on, and comes down again when it is turned off. It never comes down on anybody.',
  props: { open: { def: 0, min: 0, max: 1, step: 1, name: 'Starts open, the link shuts it (0 or 1)' } },
  reset: function (t) { t.v0 = t.num.open ? 1 : 0; doorCells(t); },
  signal: function (t, on) { if (t.on !== on) t.t0 = on !== !!t.num.open ? 0.12 : 0.3; t.on = on; },
  step: function (t, dt) {
    var want = t.on !== !!t.num.open ? 1 : 0;
    if (t.t0 > 0) { t.t0 -= dt; if (t.t0 <= 0 && t.v0 !== want) thingSfx(t, 'door'); return; }
    if (t.v0 === want) return;
    var was = t.v0;
    t.v1 = want ? Math.min(6, t.v1 + 26 * dt) : Math.min(2.6, t.v1 + 9 * dt);      // tiles a second, and a door weighs something
    t.v0 = approach(t.v0, want, t.v1 * 2 * TS / t.h * dt);
    if (!doorCells(t)) { t.v0 = was; t.v1 = 0; return; }                          // somebody is under it
    if (t.v0 === want) {
      t.v1 = 0;
      if (!want) { puff(t.x + 6, t.y + t.h, -60, -30, 3, '#cdd7e0'); puff(t.x + 26, t.y + t.h, 60, -30, 3, '#cdd7e0'); }
    }
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), i;
    var hang = Math.round(t.h * (1 - t.v0) * 0.5) * 2, off = t.h - hang;
    if (sprHas('things.door.box.w01')) { doorDraw(t, x, y, hang); return; }
    if (t.t0 > 0) x += (Math.floor(t.t0 * 40) & 1) * 2 - 1;                       // it rattles before it goes
    if (hang > 0) {
      thR(TH_INK, x, y, 32, hang);
      for (i = -(off % 8); i < hang - 8; i += 8) {
        var a = Math.max(0, i), b = Math.min(hang - 8, i + 6);
        if (b <= a) continue;
        thR('#7f93a8', x + 4, y + a, 24, b - a);
        if (i >= 0) thR('#b7c6d5', x + 4, y + i, 24, 2);
        if (b === i + 6) thR('#56687c', x + 4, y + i + 4, 24, 2);
      }
      // the bar he sees coming down: yellow and black
      thR(TH_INK, x, y + hang - 10, 32, 10); thR('#e8b93a', x + 2, y + hang - 8, 28, 6); thR('#ffe28a', x + 2, y + hang - 8, 28, 2);
      for (i = 0; i < 3; i++) { thR(TH_INK, x + 6 + i * 9, y + hang - 8, 4, 2); thR(TH_INK, x + 4 + i * 9, y + hang - 6, 4, 2); thR(TH_INK, x + 2 + i * 9, y + hang - 4, 4, 2); }
    }
    // the rails stay, so an open door is still a doorway
    if (t.v0 > 0) for (i = 0; i < 2; i++) { var q = i ? x + 28 : x; thR(TH_INK, q, y, 4, t.h); thR('#8d9bab', q + (i ? 0 : 2), y, 2, t.h); }
    // the box it rolls up into, with a lamp
    thBox(x - 4, y - 8, 40, 18, '#66727f', '#a7b4c1', '#4a5665');
    thR(TH_INK, x + 11, y - 4, 10, 8); thR(t.on !== !!t.num.open ? '#8ff0a0' : '#e2564e', x + 13, y - 2, 6, 4); thR('#ffffff', x + 13, y - 2, 2, 2);
  }
});

// Which of its tiles the shutter is in now. False, and nothing changed, if one
// of them would have had to close on someone.
function doorCells(t) {
  var hang = t.h * (1 - t.v0), rows = t.h / TS, r, shut;
  for (r = 0; r < rows; r++) {
    shut = r * TS < hang - 2;
    if (shut && tileAt(t.tx, t.ty + r) !== SHUT && Things.n && t.v1 > 0 && !thingClear(t.x, t.y + r * TS, TS, TS)) return false;
  }
  for (r = 0; r < rows; r++) thingSolid(t.tx, t.ty + r, r * TS < hang - 2);
  return true;
}

// --- crumble: a ledge that does not last --------------------------------------
var CRUMB_ROWS = ['w03', 'w04', 'w05', 'w06', 'w10'];
if (typeof sprAdd === 'function') sprAdd(CRUMB_ROWS.map(function (w, i) { return { sheet: 'things-crumble.png', clip: 'things.crumble.' + w, w: 20, h: 32, frames: 14, y: i * 32 }; }));
var TH_CRUMBLE = thingKind({
  id: 'crumble', name: 'Crumbling ledge', w: 3, h: 1, stretch: 'x',
  tip: 'Shakes when he lands on it, falls to pieces a moment later, and comes back.',
  props: {
    wait: { def: 0.5, min: 0.1, max: 4, step: 0.05, name: 'Holds for (s)' },
    back: { def: 3, min: 0, max: 60, step: 0.5, name: 'Comes back after (s, 0 is never)' },
    hung: { def: 0, min: 0, max: 1, step: 1, name: 'Hangs from the roof on two rods' }
  },
  drawBack: function (t, cx, cy) { if (t.num.hung && t.x + t.w > cx && t.x < cx + view.w && t.y > cy) for (var i = 0; i < 2; i++) hangRod(i ? t.x + t.w - 14 : t.x + 14, t.y + 6, cx, cy); },
  respawn: function (t) { t.s0 = 0; t.t0 = 0; },
  step: function (t, dt) {
    if (!t.s0) return;
    t.t0 += dt;
    if (t.s0 === 1) {
      if (((t.t0 * 60) | 0) % 7 === 0) puff(t.x + 6 + ((t.t0 * 977) % 1) * (t.w - 12), t.y + 16, 0, 40, 1, '#c9b79a');
      // One that never comes back is no way for the second of two carriers: for them it holds a little longer, for the one at his heels, and
      // comes back after all, two seconds later.
      if (t.t0 < t.num.wait + (Duo.on && !t.num.back ? 0.6 : 0)) return;
      t.s0 = 2; t.t0 = 0;
      for (var i = 0; i < t.w; i += TS) puff(t.x + i + 16, t.y + 10, 0, 30, 3, '#c9b79a');
    } else if (t.s0 === 2) {
      if (!t.num.back && !Duo.on || t.t0 < (t.num.back || 2)) return;
      if (Duo.on && !thingClear(t.x, t.y, t.w, TS)) return;
      if (P.x < t.x + t.w && P.x + P.w > t.x && P.y < t.y + TS && P.y + P.h > t.y) return;       // not through him
      t.s0 = 3; t.t0 = 0;
    } else if (t.t0 > 0.25) t.s0 = 0;
  },
  surface: function (t, s) {
    if (t.s0 === 2) return false;
    s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; s.vx = s.vy = 0;
    return true;
  },
  land: function (t, e) { if (e === P && (t.s0 === 0 || t.s0 === 3)) { t.s0 = 1; t.t0 = 0; thingSfx(t, 'crumble'); } },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), n = t.w / 16, i, dx, dy, k;
    if (t.s0 === 2 && t.t0 > 1.2) return;
    for (i = 0; i < n; i++) {
      dx = dy = 0; k = (i * 7 + t.tx * 3) % 5;
      if (t.s0 === 1) {                                    // harder and harder
        var hard = t.t0 / t.num.wait;
        dy = ((Math.floor(t.t0 * 30) + i) & 1) * (hard > 0.55 ? 2 : 0) + (hard > 0.8 && k < 2 ? 2 : 0) + (hard < 0.12 ? 2 : 0);
      } else if (t.s0 === 2) {                             // each piece lets go in its own time
        var a = Math.max(0, t.t0 - k * 0.045);
        dy = Math.round(a * a * 900 / 2) * 2; dx = Math.round((k - 2) * a * 14) * 2;
      } else if (t.s0 === 3) dy = Math.round((1 - t.t0 / 0.25) * (6 + k * 2)) * 2;       // up into its place
      var see = t.s0 === 3 ? 0.35 + 0.65 * t.t0 / 0.25 : 1, m = (i * 5 + (i >> 2) + t.tx) % 6;
      if (sprHas('things.crumble.w03')) {                      // the painted pieces: joined, and each with a line round it from the moment they work loose
        var free = t.s0 === 2 || (t.s0 === 1 && t.t0 / t.num.wait > 0.55);
        if (see < 1) bx.globalAlpha = see;
        thPic('things.crumble.' + CRUMB_ROWS[thLook(CRUMB_ROWS)], (free ? 8 + m : i === 0 ? 6 : i === n - 1 ? 7 : m), x + i * 16 + dx - 2, y + dy - 2);
        if (see < 1) bx.globalAlpha = 1;
      } else crumbPiece(x + i * 16 + dx, y + dy, i, k, i === 0 || t.s0 === 2, i === n - 1 || t.s0 === 2, see);
    }
  }
});

function crumbPiece(x, y, i, k, first, last, a) {
  var deep = 16 + (k & 1) * 4;
  if (a < 1) bx.globalAlpha = a;
  thR(TH_INK, x, y, 16, 14); thR(TH_INK, x + 2, y + 14, 12, deep - 12);
  thR('#b8a184', x + (first ? 2 : 0), y + 2, 16 - (first ? 2 : 0) - (last ? 2 : 0), 10);
  thR('#e6d3b3', x + (first ? 2 : 0), y + 2, 16 - (first ? 2 : 0) - (last ? 2 : 0), 4);
  thR('#8a7359', x + 2, y + 12, 12, deep - 12);
  // the crack that says what it is, before he steps on it
  thR(TH_INK, x + 14, y + 2 + (k & 1) * 2, 2, 4); thR(TH_INK, x + 12 - (k & 2), y + 6 + (k & 1) * 2, 2, 4);
  if (first && last) thR(TH_INK, x + 2, y + deep, 12, 2);
  if (k > 2) thR('#8a7359', x + 4, y + 8, 4, 2);
  if (a < 1) bx.globalAlpha = 1;
}
