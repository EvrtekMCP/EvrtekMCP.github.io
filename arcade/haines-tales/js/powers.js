'use strict';
// ---------------------------------------------------------------------------
// THE POWERUPS BEYOND THE FIRST SIX: twenty-four of them, in three families.
//
//   lasts: 'save'   his for good. Found by exploring, kept in the save, never
//                   sold, and never needed to finish anything.
//   lasts: 'time'   for `secs` seconds; its chip on the bar runs down.
//                   (Bubble Wrap has no clock: it lasts until something hits it.)
//   lasts: 'mail'   what his letters ARE. One at a time, until he finds another
//                   or a hit takes it.
//
// ONE QUESTION, asked by everything:   powerHas('coffee')
//
// Everything else a builder may want:
//   powerGive(id)        he has it now (what taking the item does, without the fuss)
//   powerLight()         1, or 1.7 with the Night Lamp: multiply the light round him
//   powerSlow()          1, or less while the Slow Clock runs; enemies, shots and
//                        things are already stepped with it
//   powerSteal()         takes one thing off him and returns the item number of it,
//                        or -1: for somebody who then drops it with itemSpawn()
//   powerMail()          the kind of mail he throws, or null for plain letters
//   lettersLeft()        lost letters still out there in this level
//   P.floating           true while the umbrella holds him up: wind should like that
//
// A letter knows what it is: m.k is '' for a plain one, else the mail kind's id;
// m.dmg is what it does; m.pass is true when it goes on through enemies.
//
// This file is loaded by the editor too, which has no carrier in it: nothing at
// the top level may touch P.
// ---------------------------------------------------------------------------

var PowerKinds = [];                    // by item number; the first seven are holes
var PowerById = Object.create(null);

function powerKind(d) {
  var n = ITEM_NAME.length, g = (typeof globalThis !== 'undefined') ? globalThis : this;
  d.kind = n; d.num = d.num || {};
  PowerKinds[n] = d; PowerById[d.id] = d;
  ITEM_NAME.push(d.name);
  ITEM_SFX.push(d.sfx);
  g['IT_' + d.id.toUpperCase()] = n;
  if (typeof LevelKinds !== 'undefined') LevelKinds = null;
  return n;
}

// `say` is what the banner shows under the name, two to four words. `tip` is the editor's.
// --- his for good ---
powerKind({ id: 'fifthcell', name: 'FIFTH CELL', lasts: 'save', col: '#e8483c', sfx: 'getKeep', say: 'MORE HEALTH',
  tip: 'For good: one more cell on his health bar. Hide it well.' });
powerKind({ id: 'sixthcell', name: 'SIXTH CELL', lasts: 'save', col: '#f0c040', sfx: 'getKeep', say: 'MORE HEALTH',
  tip: 'For good: one more cell on his health bar, the last there is room for.' });
powerKind({ id: 'satchel', name: 'DEEP SATCHEL', lasts: 'save', col: '#9c6a3c', sfx: 'getKeep', say: 'ROOM FOR FIVE PARCELS', num: { packs: 5 },
  tip: 'For good: he carries five packages instead of three.' });
powerKind({ id: 'lunchbox', name: 'LUNCHBOX', lasts: 'save', col: '#d8483c', sfx: 'getKeep', say: 'A MEAL FOR LATER', num: { heal: 50, at: 25 },
  tip: 'For good: one meal a level. When he is down to his last cell he eats it by himself. Gummy worms fill it again if he does not need them.' });
powerKind({ id: 'gloves', name: 'GRIP GLOVES', lasts: 'save', col: '#48b070', sfx: 'getKeep', say: 'HANG ON TO WALLS', num: { hold: 0.9 },
  tip: 'For good: on a wall he hangs still for a moment before he starts to slide.' });
powerKind({ id: 'soles', name: 'WINTER SOLES', lasts: 'save', col: '#7090b0', sfx: 'getKeep', say: 'BETTER GRIP ON ICE', num: { grip: 0.5 },
  tip: 'For good: ice is half as slippery.' });
powerKind({ id: 'button', name: 'BUTTON FLAP', lasts: 'save', col: '#3c78d0', sfx: 'getKeep', say: 'ONE HIT, NOTHING LOST',
  tip: 'For good: the first hit after every flag costs him none of his mail.' });
powerKind({ id: 'nightlamp', name: 'NIGHT LAMP', lasts: 'save', col: '#f0c040', sfx: 'getKeep', say: 'MORE LIGHT', num: { light: 1.7 },
  tip: 'For good: a bigger light round him in dark places.' });
powerKind({ id: 'map', name: 'ROUTE MAP', lasts: 'save', col: '#c8a468', sfx: 'getKeep', say: 'HOW MANY LETTERS ARE LEFT', num: { near: 22 },
  tip: 'For good: the bar shows how many lost letters are still in the level, and shakes when one is close.' });
powerKind({ id: 'stopwatch', name: 'STOPWATCH', lasts: 'save', col: '#90a0b0', sfx: 'getKeep', say: 'THE TIME TO BEAT',
  tip: 'For good: his time, and the best one he has done here.' });

// --- for a while ---
powerKind({ id: 'coffee', name: 'COFFEE', lasts: 'time', secs: 12, col: '#c07840', sfx: 'getCoffee', num: { run: 1.22, rate: 1.3 },
  tip: 'Twelve seconds: he runs and throws faster.' });
powerKind({ id: 'magnet', name: 'MAGNET', lasts: 'time', secs: 18, col: '#e04848', sfx: 'getMagnet', num: { reach: 7, pull: 560 },
  tip: 'Eighteen seconds: items he can see come to him from seven tiles away. Lost letters and things that last do not.' });
powerKind({ id: 'umbrella', name: 'UMBRELLA', lasts: 'time', secs: 15, col: '#f0b830', sfx: 'getUmbrella', num: { fall: 165, run: 0.8 },
  tip: 'Fifteen seconds: hold jump on the way down and he floats. About a dozen tiles from a full jump.' });
powerKind({ id: 'springs', name: 'SPRING SOLES', lasts: 'time', secs: 15, col: '#70c8f0', sfx: 'getSprings', num: { jump: 1.24 },
  tip: 'Fifteen seconds: his first jump goes half as high again.' });
powerKind({ id: 'bubble', name: 'BUBBLE WRAP', lasts: 'time', secs: 0, col: '#a8d8f0', sfx: 'getBubble',
  tip: 'The next hit pops the wrap instead of hurting him. It does not help him down a hole.' });
powerKind({ id: 'decoy', name: 'DECOY UNIFORM', lasts: 'time', secs: 14, col: '#d8c8a0', sfx: 'getDecoy', num: { reach: 14, hits: 3 },
  tip: 'Fourteen seconds: a paper copy of him stands there and enemies go for it. Bosses are not fooled.' });
powerKind({ id: 'slowclock', name: 'SLOW CLOCK', lasts: 'time', secs: 8, col: '#e8d8a0', sfx: 'getSlow', num: { slow: 0.42 },
  tip: 'Eight seconds: enemies, their shots and everything that moves go at less than half speed. He does not.' });
powerKind({ id: 'priority', name: 'PRIORITY STICKER', lasts: 'time', secs: 15, col: '#e03c3c', sfx: 'getPriority',
  tip: 'Fifteen seconds: his letters go on through enemies. A lid or a shield still stops them.' });

// --- what he throws. rate: how often against a plain letter. speed, g: times a plain letter's ---
powerKind({ id: 'registered', name: 'REGISTERED MAIL', lasts: 'mail', col: '#b03028', sfx: 'getMail', num: { rate: 0.62, speed: 0.86, g: 2.4, dmg: 2, block: 9, r: 5, life: 1.6 },
  tip: 'His letters are heavy: they hit twice as hard, drop sooner, and break a block in one.' });
powerKind({ id: 'airmail', name: 'AIR MAIL', lasts: 'mail', col: '#4878c8', sfx: 'getMail', num: { rate: 1, speed: 1.55, g: 0, dmg: 1, block: 1, r: 0, life: 0.95 },
  tip: 'His letters fly straight, fast and far. Wind does not touch them.' });
powerKind({ id: 'returnpost', name: 'RETURN POST', lasts: 'mail', col: '#e07840', sfx: 'getMail', num: { rate: 1, speed: 1.25, g: 0, dmg: 1, block: 1, r: 4, life: 3, out: 0.36, home: 1050 },
  tip: 'His letters come back to his hand and hit again on the way. Two throws in the air at a time.' });
powerKind({ id: 'chain', name: 'CHAIN LETTER', lasts: 'mail', col: '#e8d890', sfx: 'getMail', num: { rate: 1, speed: 1, g: 1, dmg: 1, block: 1, r: 0, life: 1.8, jump: 8 },
  tip: 'A letter that hits an enemy jumps on to the next one, up to eight tiles away.' });
powerKind({ id: 'tube', name: 'CARDBOARD TUBE', lasts: 'mail', col: '#a87040', sfx: 'getMail', num: { rate: 0.5, speed: 1.35, g: 0, dmg: 1, block: 1, r: 4, life: 0.17, fan: 0.42 },
  tip: 'A short, wide blast of paper, strongest from close up. It blows small shots out of the air.' });
powerKind({ id: 'heavy', name: 'HEAVY POST', lasts: 'mail', col: '#a06838', sfx: 'getMail', num: { rate: 0.52, speed: 0.8, g: 1, dmg: 2, block: 9, r: 11, life: 1.7, roll: 540 },
  tip: 'A round parcel that drops and rolls along the ground, through enemies and blocks, down slopes and off edges.' });

// --- what he has ---------------------------------------------------------------

var Powers = {
  own: Object.create(null),     // lasting ones where there is no save to ask (?level=, the tools)
  t: Object.create(null),       // seconds left, by id
  max: Object.create(null),     // and of how many, for the chip
  mail: '',                     // which kind of mail
  bubble: false,
  lunch: 0,                     // is there a meal in the box
  hold: 0,                      // seconds of grip left on this wall
  tubeHop: false,               // the tube has already lifted him in this jump
  moment: null, momentT: 0,     // what he has just got, held over his head
  cheerT: 0,                    // and his pose for it
  puff: 0,
  slow: 1                       // eased, so time winds down and up instead of snapping
};
var POWER_TIMED = PowerKinds.filter(function (d) { return d && d.lasts === 'time' && d.secs; }).map(function (d) { return d.id; });
var POWER_SAVED = PowerKinds.filter(function (d) { return d && d.lasts === 'save'; }).map(function (d) { return d.id; });
var POWER_MOMENT = 1.5;

function powerHas(id) {
  if (Powers.t[id] > 0) return true;
  if (Powers.mail === id && id) return true;
  if (id === 'bubble') return Powers.bubble;
  return !!Powers.own[id] || (typeof savePowerHas === 'function' && !!savePowerHas(id));
}
function powerNum(id) { return PowerById[id].num; }

function powerGive(id) {
  var d = PowerById[id];
  if (!d) return false;
  if (d.lasts === 'mail') Powers.mail = id;
  else if (d.lasts === 'time') {
    if (id === 'bubble') Powers.bubble = true;
    else Powers.t[id] = Powers.max[id] = d.secs;
    if (id === 'decoy') decoyPlace();
  } else {
    Powers.own[id] = 1;
    if (typeof savePower === 'function') savePower(id);
    if (id === 'lunchbox') Powers.lunch = 1;
    if (id === 'fifthcell' || id === 'sixthcell') playerRefill();
  }
  return true;
}

// He touched it (itemApply, items.js). One he has for good already is a meal's worth of health instead.
function powerTake(kind) {
  var d = PowerKinds[kind];
  if (!d) return;
  if (d.lasts === 'save' && powerHas(d.id)) { P.hp = Math.min(P.hpMax, P.hp + (TUNE.hpPerCell | 0)); return; }
  powerGive(d.id);
  Powers.moment = d; Powers.momentT = POWER_MOMENT;
  var x = P.x + P.w * 0.5, y = P.y + P.h * 0.4;
  fxRing(x, y, d.lasts === 'save' ? TS * 4 : TS * 2.2, d.col);
  fxStar(x, y, d.lasts === 'save' ? 12 : 6);
  if (d.lasts !== 'save') return;
  // The world holds its breath for a moment, and nothing may spoil it.
  Powers.cheerT = 0.9; Powers.momentT = POWER_MOMENT * 2;
  P.invulnT = Math.max(P.invulnT, 0.9);
  feelHit(1); feelFlash('#fff2c0', 0.35, 0.2);
  if (typeof musicSting === 'function') musicSting('powerup');
}
// Is this one on the ground worth nothing new? The picture of it is a ghost then.
function powerOwned(kind) { var d = PowerKinds[kind]; return !!d && d.lasts === 'save' && powerHas(d.id); }

function hpCells() {
  return Math.min(6, (TUNE.hpCells | 0) + (powerHas('fifthcell') ? 1 : 0) + (powerHas('sixthcell') ? 1 : 0));
}
function packMax() { return powerHas('satchel') ? Math.max(TUNE.nadeMax | 0, powerNum('satchel').packs) : TUNE.nadeMax | 0; }
function powerLight() { return powerHas('nightlamp') ? powerNum('nightlamp').light : 1; }
function powerSlow() { return Duo.on ? Math.min(Duo.a[0].Powers.slow, Duo.a[1].Powers.slow) : Powers.slow; }

function lettersLeft() {
  var n = 0;
  for (var i = 0; i < Items.n; i++) if (Items.a[i].kind === IT_LETTER && !letterHad(Items.a[i])) n++;
  return n;
}
function letterHad(it) { return typeof Flow !== 'undefined' && Flow.on && saveLetterHas(LevelCur.id, it.n); }
// The Route Map, twitching: a letter he has not got is within reach of his curiosity.
function letterNear() {
  if (!powerHas('map')) return false;
  var r = powerNum('map').near * TS;
  for (var i = 0; i < Items.n; i++) {
    var it = Items.a[i];
    if (it.kind === IT_LETTER && !letterHad(it) && Math.abs(it.x - P.x) < r && Math.abs(it.y - P.y) < r * 0.7) return true;
  }
  return false;
}

// --- beginnings and ends ---------------------------------------------------------

function powersReset() {            // a fresh carrier (playerSpawn)
  for (var k in Powers.own) delete Powers.own[k];
  powersStrip();
  Powers.lunch = 1;                 // the box is packed in the morning; without a box it means nothing
  Powers.momentT = Powers.cheerT = 0;
}
function powersStrip() {            // what a new life starts without (playerStripRun)
  Powers.mail = ''; Powers.bubble = false;
  powersRespawn();
}
function powersRespawn() {          // back at the flag: the clocks have run out
  for (var i = 0; i < POWER_TIMED.length; i++) Powers.t[POWER_TIMED[i]] = 0;
  Powers.hold = 0; Powers.slow = 1; Powers.cheerT = 0; Powers.tubeHop = false;
  Decoy.on = false;
}
// What he carries from flag to flag and level to level (gearTake and gearGive, flow.js).
function powersGearTake(g) { g.mail = Powers.mail; g.bubble = Powers.bubble ? 1 : 0; g.lunch = Powers.lunch; return g; }
function powersGearGive(g) {
  Powers.mail = PowerById[g.mail] && PowerById[g.mail].lasts === 'mail' ? g.mail : '';
  Powers.bubble = !!g.bubble;
  Powers.lunch = g.lunch === undefined ? 1 : g.lunch ? 1 : 0;       // nobody said: a new level, a new lunch
}

// The kind of mail first, then whatever is running out latest, then a step of
// mail, then Express. Never anything that is his for good.
function powerSteal() {
  var k = -1, best = 0, i, id;
  if (Powers.mail) { k = PowerById[Powers.mail].kind; Powers.mail = ''; return k; }
  for (i = 0; i < POWER_TIMED.length; i++) { id = POWER_TIMED[i]; if (Powers.t[id] > best) { best = Powers.t[id]; k = PowerById[id].kind; } }
  if (k >= 0) { Powers.t[PowerKinds[k].id] = 0; if (PowerKinds[k].id === 'decoy') Decoy.on = false; return k; }
  if (Powers.bubble) { Powers.bubble = false; return PowerById.bubble.kind; }
  if (P.mailTier > 1) { P.mailTier--; return IT_THICK; }
  if (P.pwExpress) { P.pwExpress = false; return IT_EXPRESS; }
  return -1;
}

// --- the tick ----------------------------------------------------------------------

// First thing in playerStep, beside thingsStep, so no tool can forget it.
function powersStep(dt) {
  for (var i = 0; i < POWER_TIMED.length; i++) {
    var id = POWER_TIMED[i];
    if (!(Powers.t[id] > 0)) continue;
    Powers.t[id] -= dt;
    if (Powers.t[id] > 0) continue;
    Powers.t[id] = 0;
    sfx('powerOut');
    if (id === 'decoy') { decoyPop(); Decoy.on = false; }
  }
  if (Powers.momentT > 0) Powers.momentT -= dt;
  if (Powers.cheerT > 0) Powers.cheerT -= dt;
  Powers.slow = approach(Powers.slow, Powers.t.slowclock > 0 ? powerNum('slowclock').slow : 1, 2.4 * dt);
  if (P.grounded) { Powers.hold = powerNum('gloves').hold; Powers.tubeHop = false; }
  decoyStep(dt);
  if (Powers.t.coffee > 0 && ++Powers.puff % 16 === 0) fxCloud(P.x + P.w * 0.5, P.y + 6, -P.facing, 1, '#efe4d6');
  powerTrailStep();
}

// --- hooks in the movement (player.js). Each is 1, or does nothing, without its power ---

function powerRun() { return (Powers.t.coffee > 0 ? powerNum('coffee').run : 1) * (P.floating ? powerNum('umbrella').run : 1); }
function powerRate() { return Powers.t.coffee > 0 ? powerNum('coffee').rate : 1; }
function powerJump() {
  if (!(Powers.t.springs > 0)) return 1;
  sfx('spring'); fxRing(P.x + P.w * 0.5, P.y + P.h, TS, '#a8e4ff');
  return powerNum('springs').jump;
}
function powerGrip(g) { return g > 0 && g < 1 && powerHas('soles') ? g + (1 - g) * powerNum('soles').grip : g; }

// Falling with the umbrella up. After his own gravity, before he moves.
function powerFloat(dt) {
  P.floating = false;
  if (!(Powers.t.umbrella > 0) || P.grounded || P.vy <= 0 || P.sliding || P.dropThrough || P.knockT > 0 ||
      !Input.jump.held || stageLocksInput() || surfaceHolds(P)) return;
  P.floating = true;
  P.vy = P.vy > powerNum('umbrella').fall ? approach(P.vy, powerNum('umbrella').fall, 6500 * dt) : P.vy;
}
// On a wall with the gloves on: he hangs, and then the grip goes.
function powerHang(dt) {
  if (Powers.hold <= 0 || !powerHas('gloves')) return false;
  Powers.hold -= dt;
  P.vy = 0;
  if (Powers.hold < 0.3 && Math.floor(Powers.hold * 60) % 6 === 0) fxDust(P.wallDir > 0 ? P.x + P.w : P.x, P.y + P.h * 0.3, -P.wallDir, 1);
  return true;
}

// A hit is about to land. True: something else took it.
function powerShields(amount) {
  if (Decoy.swap) { decoyHit(); return true; }                        // the enemy is looking at the paper one
  if (!Powers.bubble || amount > P.hpMax) return false;               // the clock and the pits are not hits
  Powers.bubble = false;
  P.invulnT = TUNE.invuln * 0.8;
  P.vy = Math.min(P.vy, -240);
  sfx('bubblePop');
  var x = P.x + P.w * 0.5, y = P.y + P.h * 0.5;
  fxRing(x, y, TS * 2.4, '#c8ecff'); fxStar(x, y, 8, '#e8f8ff'); fxDust(x, y, 0, 10, '#c8ecff');
  feelHit(0.3, x, y);
  return true;
}
// He has just been hurt and is still up: is it time for lunch?
function powerLunch() {
  if (!Powers.lunch || P.hp <= 0 || P.hp > powerNum('lunchbox').at || !powerHas('lunchbox')) return;
  Powers.lunch = 0;
  P.hp = Math.min(P.hpMax, P.hp + powerNum('lunchbox').heal);
  Powers.moment = PowerById.lunchbox; Powers.momentT = POWER_MOMENT;
  sfx('lunch');
  fxStar(P.x + P.w * 0.5, P.y + P.h * 0.3, 8, '#a8f0a0');
}

// --- the magnet (itemsStep, items.js) -------------------------------------------------

function powerPulls(it, dt) {
  if (!(Powers.t.magnet > 0) || !it.settled || it.kind === IT_LETTER) return;
  var d = PowerKinds[it.kind];
  if (d && d.lasts === 'save') return;
  var n = powerNum('magnet'), dx = P.x + P.w * 0.5 - it.x - it.w * 0.5, dy = P.y + P.h * 0.5 - it.homeY - it.h * 0.5;
  var far = Math.sqrt(dx * dx + dy * dy);
  if (far > n.reach * TS || far < 1) return;
  if (!hasLineOfSight(P.x + P.w * 0.5, P.y + P.h * 0.4, it.x + it.w * 0.5, it.homeY + it.h * 0.5)) return;
  // Slow to let go of its place, then faster the closer it gets.
  var v = n.pull * (0.35 + 0.9 * (1 - far / (n.reach * TS))) * dt;
  it.x += dx / far * Math.min(v, far); it.homeY += dy / far * Math.min(v, far);
}

// --- the paper copy ---------------------------------------------------------------------
//
// EVERY ENEMY READS P. Fifty kinds in ten files ask where P is, so the copy
// works by standing in P's place for the length of one enemy's step. Whatever
// that step does to "him" happens to the paper: a hit tears it, a push is
// forgotten. Then he is himself again, before anything of his is stepped.

var Decoy = { on: false, swap: false, x: 0, y: 0, w: 28, h: 80, vx: 0, vy: 0, hp: 0, hurtT: 0, t: 0, face: 1, grounded: false, dropThrough: false,
              hitX: 0, hitY: 0, ride: null, grip: 1, surfT: 0, airCap: 0, footDrop: 0 };
var DECOY_KEEP = ['x', 'y', 'w', 'h', 'vx', 'vy', 'prevX', 'prevY', 'grounded', 'ride'];
var DecoyHeld = {};

function decoyPlace() {
  var d = Decoy;
  d.on = true; d.hp = powerNum('decoy').hits; d.hurtT = 0; d.t = 0;
  d.w = P.w; d.h = standHeight(); d.x = P.x; d.y = P.y + P.h - d.h;
  d.vx = d.vy = 0; d.face = P.facing; d.ride = null; d.surfT = 0; d.grounded = false;
  decoyPop();
}
function decoyPop() {
  fxPaper(Decoy.x + Decoy.w * 0.5, Decoy.y + Decoy.h * 0.5, 0, 10, '#e8dcc0');
  fxCloud(Decoy.x + Decoy.w * 0.5, Decoy.y + Decoy.h, -1, 2); fxCloud(Decoy.x + Decoy.w * 0.5, Decoy.y + Decoy.h, 1, 2);
}
function decoyHit() {
  var d = Decoy;
  if (!d.on || d.hurtT > 0) return;
  d.hurtT = 0.6; d.hp--;
  sfx('paperTear', d.x, d.y);
  fxPaper(d.x + d.w * 0.5, d.y + d.h * 0.4, 0, 6, '#e8dcc0');
  if (d.hp <= 0) { decoyPop(); d.on = false; }
}
function decoyStep(dt) {
  var d = Decoy;
  if (!(Powers.t.decoy > 0)) { d.on = false; return; }
  d.t += dt;
  if (d.hurtT > 0) d.hurtT -= dt;
  // Torn up, or left far behind: he unfolds another where he stands, once he is standing.
  if (!d.on || Math.abs(d.x - P.x) > TS * 18 || d.y > World.py) {
    if (P.grounded && d.hurtT <= 0) decoyPlace();
    return;
  }
  d.vy = Math.min(d.vy + TUNE.gravity * dt, TUNE.maxFall);
  d.grounded = surfaceMove(d, dt);
  if (d.grounded) d.vx = 0;
  for (var i = 0; i < Shots.n; i++) {
    var s = Shots.a[i];
    if (s.sent || s.x + s.r < d.x || s.x - s.r > d.x + d.w || s.y + s.r < d.y || s.y - s.r > d.y + d.h) continue;
    decoyHit(); s.life = 0;
  }
}
// Steps this enemy against the copy, if it is one that falls for it (foesStep, enemy.js).
function decoyLures(f, i, dt) {
  var d = Decoy, k;
  if (!d.on || !f.alive || !f.awake || f.def.boss || P.onHat === i || Math.abs(f.x + f.w * 0.5 - d.x - d.w * 0.5) > powerNum('decoy').reach * TS) return false;
  for (k = 0; k < DECOY_KEEP.length; k++) DecoyHeld[DECOY_KEEP[k]] = P[DECOY_KEEP[k]];
  P.x = P.prevX = d.x; P.y = P.prevY = d.y; P.w = d.w; P.h = d.h; P.vx = 0; P.vy = 0; P.grounded = d.grounded; P.ride = null;
  d.swap = true;
  foeStep(f, dt);
  if (f.alive && d.hurtT <= 0 && aabbOverlap(d, f) && foeTouchDamage(f.kind, f.v) > 0) decoyHit();
  d.swap = false;
  for (k = 0; k < DECOY_KEEP.length; k++) P[DECOY_KEEP[k]] = DecoyHeld[DECOY_KEEP[k]];
  return true;
}

// --- the kinds of mail ---------------------------------------------------------------------

function powerMail() { return Powers.mail ? PowerById[Powers.mail] : null; }
function mailRate() { return Powers.mail ? PowerById[Powers.mail].num.rate : 1; }

// Is there one to throw? Only Return Post ever says no: two throws in the air, then he waits for one.
function mailReady() {
  if (Powers.mail !== 'returnpost') return true;
  var n = 0;
  for (var i = 0; i < Toss.n; i++) if (Toss.a[i].k === 'returnpost' && (!Duo.on || Toss.a[i].own === Duo.cur)) n++;
  return n + mailTier() <= mailTier() * 2;
}

// Make letter m one of this kind (tossSpawn, player.js, has already sent it off as a plain one).
function mailMake(m, d, speed) {
  var n = d.num;
  m.k = d.id; m.dmg = n.dmg; m.bdmg = n.block; m.r = n.r; m.life = n.life;
  m.g = TUNE.tossGravity * n.g;
  m.vx *= n.speed * (speed || 1); m.vy *= n.speed * (speed || 1);
  return m;
}
function mailThrow(d, spread, speed) { var m = tossSpawn(spread); return m && mailMake(m, d, speed); }

// The same three steps of mail as ever, whatever is in the envelope.
function mailVolley(d, tier) {
  var i, m, n;
  if (d.id === 'tube') {
    n = 3 + tier;                                       // four, five, six scraps, and all of them count up close
    for (i = 0; i < n; i++) { m = mailThrow(d, d.num.fan * (i / (n - 1) * 2 - 1), 0.9 + (i & 1) * 0.2); if (m && i) P.thrown--; }
    tubeBlast();
    return;
  }
  if (d.id === 'heavy') {
    // Not a fan but a row: each one a little slower than the one before.
    for (i = 0; i < tier; i++) { m = mailThrow(d, 0, 1 - i * 0.24); if (m) heavyBegin(m, 1 - i * 0.2); }
    return;
  }
  var a = tier >= 3 ? TUNE.tier3Spread : TUNE.thickSpread;
  if (tier !== 2) mailThrow(d, 0);
  if (tier > 1) { mailThrow(d, -a); mailThrow(d, a); }
}

// The tube: a cloud of paper, the small shots in front of it gone, and a kick.
function tubeBlast() {
  var x = P.x + P.w * 0.5, y = P.y + P.h * (P.crouch ? 0.42 : 0.34), a = Math.atan2(P.aimY, P.aimX), i, s, dx, dy;
  fxPaper(x + P.aimX * 30, y + P.aimY * 30, P.aimX, 8);
  fxCloud(x + P.aimX * 26, y + 8 + P.aimY * 26, P.aimX || 1, 3, '#f0e8d8');
  feelShake(0.2);
  for (i = Shots.n - 1; i >= 0; i--) {
    s = Shots.a[i]; dx = s.x - x; dy = s.y - y;
    if (s.r > 14 || s.sent || dx * dx + dy * dy > TS * TS * 22) continue;
    if (Math.cos(Math.atan2(dy, dx) - a) < 0.7) continue;
    fxPaper(s.x, s.y, P.aimX, 4); shotKill(i);
  }
  if (P.grounded) return;
  P.vx -= P.aimX * 70;
  // Fired at the ground from the air it lifts him, once a jump: a trick, never a way on.
  if (P.aimY > 0 && !Powers.tubeHop) { Powers.tubeHop = true; P.vy = Math.min(P.vy, -330); P.cut = true; }
}

// The round parcel is a body, and rolls by the same rules as everybody's feet.
function heavyBegin(m, k) {
  var e = m.e, n = powerNum('heavy');
  e.w = e.h = 22; e.x = m.x - 11; e.y = m.y - 11;
  // Out of a wall he is standing against, if it would start in one.
  if (blockedBox(e.x, e.y, 22, 22)) e.x = P.x + (P.w - 22) * 0.5;
  e.vx = m.vx; e.vy = m.vy - (P.aimY < 0 ? 0 : 60);
  e.grounded = false; e.ride = null; e.grip = 1; e.surfT = 0; e.airCap = 0; e.footDrop = 0; e.dropThrough = false;
  m.roll = n.roll * k; m.dir = P.aimX || P.facing;
}
function heavyStep(m, dt) {
  var e = m.e, was = e.vx, s, tx, ty, y;
  e.vy = Math.min(e.vy + 2000 * dt, 900);
  if (e.grounded) {
    s = e.ride && e.ride.sf.tilt ? e.ride.sf : null;
    if (s) e.vx += TUNE.gravity * 0.55 * (s.y1 - s.y0) / (s.x1 - s.x0) * dt;   // downhill it gathers speed
    else e.vx = approach(e.vx, m.dir * m.roll, 900 * dt);
  }
  var air = !e.grounded, fell = e.vy;
  e.grounded = surfaceMove(e, dt);
  if (e.grounded && air && fell > 200) { sfx('rollHit', e.x, e.y); fxDust(e.x + 11, e.y + 22, 0, 4); }
  m.x = e.x + 11; m.y = e.y + 11; m.vx = e.vx; m.vy = e.vy;
  m.spin += e.vx / 11 * dt;
  if (e.hitX) {
    // Blocks give way and it goes on, a little slower. A wall does not.
    tx = Math.floor((e.hitX > 0 ? e.x + 23 : e.x - 1) / TS);
    y = false;
    for (ty = Math.floor(e.y / TS); ty <= Math.floor((e.y + 21) / TS); ty++) if (tileAt(tx, ty) === BREAK) { blockHit(tx, ty, m.bdmg); y = true; }
    if (!y) { fxChips(m.x, m.y, 5, '#a06838'); sfx('rollHit', m.x, m.y); return true; }
    e.vx = was * 0.8;
  }
  if (m.y > World.py || m.x < 0 || m.x > World.px) return true;
  if (foesTakeMail(m.x, m.y, m.vx >= 0 ? 1 : -1, m)) { fxChips(m.x, m.y, 5, '#a06838'); sfx('rollHit', m.x, m.y); return true; }
  return thingsTakeMail(m);
}

// What the kind does to its letter before it moves (tossStep). True: it is finished.
function mailSteer(m, dt) {
  var n, dx, dy, d, v, f;
  if (m.k === 'returnpost') {
    n = powerNum('returnpost');
    m.t += dt;
    if (!m.leg) {
      // Out fast, then it leans on the air and turns.
      if (m.t > n.out * 0.55) { m.vx *= 0.86; m.vy *= 0.86; }
      if (m.t >= n.out) mailTurn(m);
      return false;
    }
    dx = P.x + P.w * 0.5 - m.x; dy = P.y + P.h * 0.4 - m.y; d = Math.sqrt(dx * dx + dy * dy);
    if (d < TS * 0.7) {
      sfx('mailCatch'); fxStar(m.x, m.y, 2);
      P.tossCd = Math.min(P.tossCd, 0.05);              // caught is as good as reloaded
      return true;
    }
    v = Math.min(n.home, 260 + (m.t - n.out) * 2600);
    m.vx = dx / d * v; m.vy = dy / d * v;
  } else if (m.k === 'chain' && m.leg) {
    f = Foes.a[m.aim];
    if (f && f.alive && m.aim < Foes.n) {
      dx = f.x + f.w * 0.5 - m.x; dy = f.y + f.h * 0.45 - m.y; d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      m.vx = dx / d * 900; m.vy = dy / d * 900;
    }
  }
  return false;
}
// Return Post starts for home: everything it met on the way out is fair game again.
function mailTurn(m) { m.leg = 1; m.t = Math.max(m.t, powerNum('returnpost').out); m.seen.fill(0); }

// It met something: a wall, or an enemy that took it. True: it is not finished yet.
function mailGoesOn(m, wall) {
  if (m.k === 'returnpost') { if (!m.leg) { mailTurn(m); if (wall) sfx('mailHit', m.x, m.y); } return true; }
  if (m.k !== 'chain' || m.leg || !FoeMail.last) return false;
  var best = -1, bd = powerNum('chain').jump * TS, from = FoeMail.last;
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (!f.alive || f === from || foeUntouchable(f) || (f.def.boss && !f.s1)) continue;
    var dx = f.x + f.w * 0.5 - m.x, dy = f.y + f.h * 0.45 - m.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < bd && hasLineOfSight(from.x + from.w * 0.5, from.y + from.h * 0.35, f.x + f.w * 0.5, f.y + f.h * 0.35)) { best = i; bd = d; }
  }
  if (best < 0) return false;
  m.leg = 1; m.aim = best; m.g = 0; m.life = 0.5; m.ox = m.x; m.oy = m.y;
  m.seen.fill(0); m.seen[Foes.a.indexOf(from)] = 1;
  sfx('chainJump', m.x, m.y); fxStar(m.x, m.y, 3, '#ffe890');
  return true;
}

// ===========================================================================
// WHAT IT LOOKS LIKE. Called by render.js and hud.js only.
// ===========================================================================

function powerClip(kind) { return ITEM_CLIP[kind] || (PowerKinds[kind] ? 'item.' + PowerKinds[kind].id : ''); }

var PowerArt = Object.create(null);     // small drawings made once, by name
function powerArt(name, w, h, paint) {
  if (PowerArt[name]) return PowerArt[name];
  var c = document.createElement('canvas');
  c.width = w; c.height = h;
  var g = c.getContext('2d');
  paint(function (col, x, y, rw, rh) { g.fillStyle = col; g.fillRect(x, y, rw, rh); }, g);
  return (PowerArt[name] = c);
}
var POW_INK = '#2a1a14';

// An outlined disc of radius r, for the ones that need to be round.
function powerDisc(r, cx, cy, rad, col) {
  for (var y = -rad; y < rad; y++) { var w = Math.round(Math.sqrt(rad * rad - (y + 0.5) * (y + 0.5))); r(col, cx - w, cy + y, w * 2, 1); }
}
function powerEnvelope(r, w, h, body, edge, fold) {
  r(POW_INK, 1, 0, w - 2, h); r(POW_INK, 0, 1, w, h - 2);
  r(body, 2, 2, w - 4, h - 4); r(edge, 2, h - 4, w - 4, 2);
  for (var i = 0; i < (w - 4) / 2; i++) r(fold, 2 + i, 2 + Math.round(i * (h - 7) / (w - 4)), 1, 1), r(fold, w - 3 - i, 2 + Math.round(i * (h - 7) / (w - 4)), 1, 1);
}
var MAIL_ART = {
  registered: [28, 20, function (r) {
    powerEnvelope(r, 28, 20, '#e9d2a4', '#b98f58', '#b98f58');
    r('#8a5a30', 13, 2, 2, 16);                                      // tied, and sealed
    powerDisc(r, 14, 10, 5, POW_INK); powerDisc(r, 14, 10, 4, '#c23028'); r('#f08870', 12, 8, 2, 2);
  }],
  airmail: [28, 18, function (r) {
    powerEnvelope(r, 28, 18, '#f4f8fc', '#c4d2e0', '#a8bccc');
    for (var i = 0; i < 6; i++) { r(i & 1 ? '#d84840' : '#3c70c0', 2 + i * 4, 2, 4, 2); r(i & 1 ? '#3c70c0' : '#d84840', 2 + i * 4, 14, 4, 2); }
  }],
  returnpost: [26, 26, function (r) {
    // Folded into an elbow: two arms and a bend.
    r(POW_INK, 2, 2, 10, 23); r(POW_INK, 2, 2, 23, 10); r(POW_INK, 1, 3, 1, 21); r(POW_INK, 3, 1, 21, 1);
    r('#f6e6c4', 4, 4, 6, 19); r('#f6e6c4', 4, 4, 19, 6);
    r('#e07840', 4, 20, 6, 3); r('#e07840', 20, 4, 3, 6); r('#c8a878', 8, 10, 2, 9); r('#c8a878', 10, 8, 9, 2);
  }],
  chain: [26, 18, function (r) {
    powerEnvelope(r, 26, 18, '#fbecb0', '#d0b060', '#c09a48');
    powerDisc(r, 10, 9, 5, POW_INK); powerDisc(r, 16, 9, 5, POW_INK); powerDisc(r, 10, 9, 4, '#e8b830'); powerDisc(r, 16, 9, 4, '#e8b830');
    powerDisc(r, 10, 9, 2, '#fbecb0'); powerDisc(r, 16, 9, 2, '#fbecb0');
  }],
  tube: [12, 10, function (r) { r(POW_INK, 0, 0, 12, 10); r('#f6ead0', 2, 2, 8, 6); r('#d0a878', 2, 6, 8, 2); }],
  heavy: [26, 26, function (r) {
    powerDisc(r, 13, 13, 13, POW_INK); powerDisc(r, 13, 13, 11, '#9a6234'); powerDisc(r, 12, 11, 9, '#b87c46'); powerDisc(r, 10, 8, 4, '#d09a60');
    r('#5c3818', 12, 2, 2, 22); r('#5c3818', 2, 12, 22, 2); r('#f0d8a8', 11, 11, 4, 4); r('#c23028', 12, 12, 2, 2);
  }]
};
function mailArt(k) { var a = MAIL_ART[k]; return powerArt('mail.' + k, a[0], a[1], a[2]); }

function mailBlit(c, x, y, turn, flip) {
  bx.save(); bx.translate(x, y); if (flip) bx.scale(-1, 1); if (turn) bx.rotate(turn);
  bx.drawImage(c, -(c.width >> 1), -(c.height >> 1)); bx.restore();
}
// One letter that is not a plain one, or a plain one with the sticker on it. False: draw it as ever.
function drawMail(m, x, y) {
  var i, q = Math.PI / 4, old = bx.globalAlpha;
  if (m.pass && (!m.k || m.k === 'airmail' || m.k === 'registered' || m.k === 'chain')) {
    // The sticker's red streak: it is not stopping for anybody.
    for (i = 1; i < 5; i++) { bx.globalAlpha = 0.5 - i * 0.1; bx.fillStyle = i < 2 ? '#ffb0a0' : '#e8402c'; bx.fillRect(Math.round(x - m.vx * 0.011 * i) - 7, Math.round(y - m.vy * 0.011 * i) - 4 + (i >> 1), 14, 8 - i); }
    bx.globalAlpha = old;
  }
  if (!m.k) return false;
  var a = mailArt(m.k);
  switch (m.k) {
    case 'airmail':                                     // flat as a dart, with the air tearing off it
      bx.fillStyle = '#ffffff';
      for (i = 0; i < 3; i++) { bx.globalAlpha = 0.6 - i * 0.18; bx.fillRect(Math.round(x - (m.vx > 0 ? 1 : -1) * (24 + i * 11)) - 8, Math.round(y - 5 + i * 5 - m.vy * 0.02), 15 - i * 3, 2); }
      bx.globalAlpha = old;
      mailBlit(a, x, y, Math.round(Math.atan2(m.vy, Math.abs(m.vx)) / q) * q * (m.vx < 0 ? -1 : 1), m.vx < 0);
      break;
    case 'returnpost': mailBlit(a, x, y, Math.round(m.t * 34) * q, false); break;
    case 'chain':
      if (m.leg) {                                      // the links behind it
        for (i = 0; i < 8; i++) { bx.fillStyle = i & 1 ? '#e8b830' : '#fff2c0'; bx.fillRect(Math.round(x + (m.ox - m.x) * i / 8) - 2, Math.round(y + (m.oy - m.y) * i / 8) - 2, 5, 5); }
      }
      mailBlit(a, x, y, Math.round(m.spin / (q * 2)) * q * 2, false);
      break;
    case 'tube':
      bx.globalAlpha = Math.min(1, m.life / 0.05);
      mailBlit(a, x, y, Math.round(m.spin * 2 / (q * 2)) * q * 2, false);
      bx.globalAlpha = old;
      break;
    case 'heavy': mailBlit(a, x, y + 1, Math.round(m.spin / q) * q, false); break;
    default: mailBlit(a, x, y, Math.round(m.spin * 0.6 / (q * 2)) * q * 2, false);
  }
  return true;
}

// --- on the ground ---------------------------------------------------------------

// Behind an item. What is his for good turns slowly in its own light, so it is
// never mistaken for one more pickup; the others get their colour under them.
function drawItemGlow(it, d, x, y) {
  var i, a, k, old = bx.globalAlpha;
  if (d.lasts === 'save') {
    if (powerOwned(it.kind)) return;
    for (i = 0; i < 8; i++) {
      a = it.bob * 0.35 + i * Math.PI / 4;
      bx.fillStyle = i & 1 ? '#fff2c0' : d.col;
      for (k = 0; k < 5; k++) {
        bx.globalAlpha = (0.42 - k * 0.075) * old;
        bx.fillRect(Math.round(x + Math.cos(a) * (15 + k * 6)) - 2 - (k >> 1), Math.round(y + Math.sin(a) * (15 + k * 6)) - 2 - (k >> 1), 4 + k, 4 + k);
      }
    }
  } else {
    k = 18 + Math.round(2 * Math.sin(it.bob * 1.7));
    bx.globalAlpha = 0.28 * old; bx.fillStyle = d.col;
    for (i = -k; i < k; i += 2) { a = Math.round(Math.sqrt(k * k - i * i)); bx.fillRect(x - a, y + i, a * 2, 2); }
  }
  bx.globalAlpha = old;
}
// A glint that runs over it now and then.
function drawItemGlint(it, x, y) {
  var t = (it.bob * 0.5) % 3.1;
  if (t > 0.5) return;
  var r = Math.round(6 * Math.sin(t / 0.5 * Math.PI)), gx = Math.round(x + 8), gy = Math.round(y - 9);
  bx.fillStyle = '#ffffff';
  bx.fillRect(gx - r, gy - 1, r * 2, 2); bx.fillRect(gx - 1, gy - r, 2, r * 2);
}
// A powerup in the level, or hanging over his head. x, y is its middle.
function drawPowerIcon(kind, x, y) {
  var clip = powerClip(kind);
  if (sprDraw(bx, clip, 0, x, y + 20, false)) return;
  var d = PowerKinds[kind], c = powerArt('blank.' + d.id, 28, 28, function (r) { powerDisc(r, 14, 14, 14, POW_INK); powerDisc(r, 14, 14, 12, d.col); powerDisc(r, 11, 10, 4, '#ffffff'); });
  bx.drawImage(c, Math.round(x) - 14, Math.round(y) - 14);
}
function drawPower(it, x, y) {
  var d = PowerKinds[it.kind], old = bx.globalAlpha;
  drawItemGlow(it, d, x, y);
  if (powerOwned(it.kind)) bx.globalAlpha = 0.4 * old;
  drawPowerIcon(it.kind, x, y);
  bx.globalAlpha = old;
  if (!powerOwned(it.kind)) drawItemGlint(it, x, y);
}

// --- on him ------------------------------------------------------------------------

// Where he was, for the pictures of him that trail behind when he is quicker than the rest.
var PowerTrail = { i: 0, n: 0, a: [] };
(function () { for (var i = 0; i < 12; i++) PowerTrail.a.push({ x: 0, y: 0, clip: '', frame: 0, face: 1 }); })();
function powerTrailStep() {
  var T = PowerTrail, q = T.a[T.i];
  T.i = (T.i + 1) % T.a.length; T.n = Math.min(T.a.length, T.n + 1);
  q.x = P.x + P.w * 0.5; q.y = P.y + P.h + P.footDrop; q.face = P.facing;
  q.clip = P.anim ? P.anim.clip : ''; q.frame = P.anim ? P.anim.frame : 0;
}

// Under him, over everyone else.
function drawPowersBack(cx, cy, alpha) {
  var x = P.prevX + (P.x - P.prevX) * alpha + P.w * 0.5 - cx, y = P.prevY + (P.y - P.prevY) * alpha + P.h * 0.5 - cy, i, k, q, old = bx.globalAlpha;
  k = (1 - Powers.slow) / (1 - powerNum('slowclock').slow);
  if (k > 0.01) {                                         // the world in blue, and a dial behind him
    bx.globalAlpha = 0.24 * k; bx.fillStyle = '#4858b8'; bx.fillRect(0, 0, view.w, view.h);
    bx.fillStyle = '#fff4d0';
    for (i = 0; i < 12; i++) {
      q = i % 3 ? 4 : 7; bx.globalAlpha = 0.6 * k;
      bx.fillRect(Math.round(x + Math.sin(i * Math.PI / 6) * 64 * k - q / 2), Math.round(y - Math.cos(i * Math.PI / 6) * 64 * k - q / 2), q, q);
    }
    q = (1 - (Powers.t.slowclock || 0) / powerNum2('slowclock')) * Math.PI * 2;
    for (i = 2; i < 13; i++) bx.fillRect(Math.round(x + Math.sin(q) * i * 4.4) - 2, Math.round(y - Math.cos(q) * i * 4.4) - 2, 4, 4);
    bx.globalAlpha = old;
  }
  if (powerHas('nightlamp')) { q = looksNow().light.glow; if (q > 0) drawHalo(x, y, 132, '#ffcf80', q * 0.35); }
  if (Powers.t.coffee > 0 || k > 0.3) {
    if (Math.abs(P.vx) + Math.abs(P.vy) > 160)
      for (i = 1; i < 4; i++) {
        q = PowerTrail.a[(PowerTrail.i - i * 3 + 24) % 12];
        if (PowerTrail.n < i * 3 || !q.clip) continue;
        bx.globalAlpha = 0.38 - i * 0.09;
        sprDraw(bx, q.clip, q.frame, q.x - cx, q.y - cy, q.face < 0, P.pal);
      }
    bx.globalAlpha = old;
  }
  if (Powers.momentT > 0 && Powers.moment && Powers.moment.lasts === 'save') {      // a fan of light behind what he found
    k = Math.min(1, Powers.momentT * 2); y -= P.h * 0.5 + 34;
    for (i = 0; i < 10; i++) {
      var a = Powers.momentT * 0.9 + i * Math.PI / 5;
      bx.globalAlpha = 0.34 * k; bx.fillStyle = i & 1 ? '#fff2c0' : Powers.moment.col;
      bx.beginPath(); bx.moveTo(x, y); bx.lineTo(x + Math.cos(a) * 74, y + Math.sin(a) * 74); bx.lineTo(x + Math.cos(a + 0.3) * 74, y + Math.sin(a + 0.3) * 74); bx.fill();
    }
    bx.globalAlpha = old;
  }
}
function powerNum2(id) { return Powers.max[id] || PowerById[id].secs || 1; }

var POW_BROLLY = [64, 34, function (r) {
  var cols = ['#f4bc34', '#2c2a34', '#f4bc34', '#2c2a34', '#f4bc34'], hi = ['#ffe08a', '#565264', '#ffe08a', '#565264', '#ffe08a'], y, i, w, x0;
  var half = function (y) { return Math.round(30 * Math.sqrt(1 - Math.pow(1 - (y + 1) / 25, 2.2))); };
  for (y = 0; y < 26; y++) { w = half(Math.min(23, y)); r(POW_INK, 30 - w, y + 3, w * 2 + 4, 3); }
  for (y = 0; y < 24; y++) {
    w = half(y);
    for (i = 0; i < 5; i++) {
      x0 = Math.round(32 - w + w * 2 * i / 5);
      // Each panel hangs a little lower in its middle than at its ribs.
      if (y > 20 && (i === 0 || i === 4) && y > 22) continue;
      r(y < 8 ? hi[i] : cols[i], x0, y + 5, Math.round(32 - w + w * 2 * (i + 1) / 5) - x0, 1);
    }
  }
  r(POW_INK, 30, 0, 4, 6);
}];
function drawBubble(x, y, w, h) {
  var c = powerArt('wrap', 78, 112, function (r, g) {
    // A soft skin, thick at the rim, with rows of little domes where it curves away.
    var i, j, d, img, cx, cy;
    var rim = function (px, py) { var dy = Math.max(0, Math.abs(py - 56) - 17); return 38 - Math.sqrt((px - 39) * (px - 39) + dy * dy); };   // how far inside the skin
    for (j = 0; j < 112; j += 2) for (i = 0; i < 78; i += 2) {
      d = rim(i + 1, j + 1); if (d < 0) continue;
      g.globalAlpha = d < 2 ? 0.75 : d < 4 ? 0.42 : Math.max(0.07, 0.26 - d * 0.012); r(d < 2 ? '#e8faff' : '#9fd8f4', i, j, 2, 2);
    }
    for (j = 0; j < 11; j++) for (i = 0; i < 9; i++) {
      cx = -1 + i * 10 + (j & 1 ? 5 : 0); cy = 6 + j * 10; d = rim(cx, cy);
      if (d < 5 || d > 19) continue;
      img = 0.75 - (d - 5) * 0.04;
      g.globalAlpha = img * 0.55; powerDisc(r, cx, cy, 4, '#d4f2ff'); g.globalAlpha = img; r('#ffffff', cx - 2, cy - 2, 2, 2);
    }
    g.globalAlpha = 0.8; r('#ffffff', 14, 24, 4, 14); r('#ffffff', 18, 18, 4, 8); r('#ffffff', 14, 42, 4, 4);
  });
  var k = Math.round(Math.sin(PowTick.n * 0.09) * 2);
  bx.drawImage(c, x - 39 - k, y - h - 14 + k, 78 + k * 2, h + 22 - k);
}

// Over him.
function drawPowers(cx, cy, alpha) {
  var x = Math.round(P.prevX + (P.x - P.prevX) * alpha + P.w * 0.5 - cx), feet = Math.round(P.prevY + (P.y - P.prevY) * alpha + P.h + P.footDrop - cy), y = feet - P.h, i, k, c, q, old = bx.globalAlpha;
  PowTick.n++;
  PowTick.open = P.floating ? Math.min(1, PowTick.open + 0.2) : Math.max(0, PowTick.open - 0.25);
  if (PowTick.open > 0) {
    c = powerArt('brolly', POW_BROLLY[0], POW_BROLLY[1], POW_BROLLY[2]);
    q = Math.round(64 * (0.35 + 0.65 * PowTick.open)); k = Math.round(34 * (1.25 - 0.25 * PowTick.open));
    i = Math.round(Math.sin(PowTick.n * 0.16) * 2) + Math.round(P.vx * 0.012);
    bx.fillStyle = POW_INK; bx.fillRect(x + P.facing * 9 - 1, y - 14, 4, 40); bx.fillStyle = '#c89058'; bx.fillRect(x + P.facing * 9, y - 14, 2, 39);
    bx.drawImage(c, x + P.facing * 9 - (q >> 1) + i, y - 12 - k, q, k);
  }
  if (Powers.t.springs > 0 && !P.crouch) {               // coils on his soles: flat on the ground, long on the way up
    k = P.grounded ? 2 : P.vy < 0 ? 5 : 3;
    for (q = -1; q < 2; q += 2) {
      bx.fillStyle = POW_INK; bx.fillRect(x + q * 9 - 8, feet - 4, 16, 6 + k * 3);
      for (i = 0; i < 4; i++) { bx.fillStyle = i & 1 ? '#5a9ccc' : '#d4f4ff'; bx.fillRect(x + q * 9 - 7 + (i & 1 ? 3 : 0), feet - 3 + i * k, 11, Math.max(1, k - 2)); }
    }
  }
  if (Powers.t.magnet > 0) {                             // rings of dots closing in
    k = 1 - (PowTick.n % 40) / 40;
    for (i = 0; i < 16; i++) {
      bx.globalAlpha = 0.75 * (1 - k); bx.fillStyle = i & 1 ? '#e84848' : '#f4f4f8';
      bx.fillRect(Math.round(x + Math.cos(i * 0.3927) * (24 + 46 * k)) - 2, Math.round(feet - P.h * 0.5 + Math.sin(i * 0.3927) * (24 + 46 * k)) - 2, 4, 4);
    }
    bx.globalAlpha = old;
  }
  if (Powers.bubble) drawBubble(x, feet, P.w, P.h);
  if (Powers.momentT > 0 && Powers.moment) {             // held up: out fast, a little too far, back, and gone
    var len = Powers.moment.lasts === 'save' ? POWER_MOMENT * 2 : POWER_MOMENT, t = len - Powers.momentT;
    k = t < 0.12 ? t / 0.12 * 1.3 : t < 0.24 ? 1.3 - (t - 0.12) / 0.12 * 0.3 : 1;
    if (Powers.momentT > 0.35 || (PowTick.n >> 1) & 1) drawPowerIcon(Powers.moment.kind, x, y - 30 * k);
  }
}
// The ones he keeps, in the order they were defined.
var POWER_KEEP = PowerKinds.filter(function (d) { return d && d.lasts === 'save'; }).map(function (d) { return d.id; });
var PowTick = { n: 0, open: 0 };

// The paper him. Drawn before the enemies, so they crowd in front of it.
function drawDecoy(cx, cy) {
  var d = Decoy;
  if (!d.on) return;
  var x = Math.round(d.x + d.w * 0.5 - cx), y = Math.round(d.y + d.h - cy);
  if (x < -80 || x > view.w + 80) return;
  if (Powers.t.decoy < 2 && (Math.floor(Powers.t.decoy * 10) & 1)) return;
  var keep = SPR.tint, wob = d.hurtT > 0.3 ? Math.sin(d.t * 60) * 0.12 : Math.sin(d.t * 2.6) * 0.035, up = Math.min(1, d.t * 6);
  bx.save();
  bx.translate(x, y); bx.transform((1 - 0.6 * (1 - up)), 0, wob, up, 0, 0);
  // Cut out with scissors: his own shape four times in white, and he printed on it in two inks.
  SPR.tint = null;
  var cut = decoyCut();
  if (cut) bx.drawImage(cut, -(cut.width >> 1), -cut.height + 2);
  else { bx.fillStyle = '#e8dcc0'; bx.fillRect(-14, -80, 28, 80); }
  bx.restore();
  bx.fillStyle = POW_INK; bx.fillRect(x - 17, y - 4, 34, 4); bx.fillStyle = '#b88850'; bx.fillRect(x - 15, y - 3, 30, 2);
  SPR.tint = keep;
}
function decoyCut() {
  if (PowerArt.decoy) return PowerArt.decoy;
  if (!sprHas('carrier.idle')) return null;
  var k = SPR.clips['carrier.idle'], w = k.w + 8, h = k.h + 8, a = document.createElement('canvas'), b = document.createElement('canvas'), g, i;
  a.width = b.width = w; a.height = b.height = h;
  g = a.getContext('2d');
  var stamp = function (dx, dy) { sprDraw(g, 'carrier.idle', 0, 4 + k.ox + dx, 4 + k.oy + dy, false); };
  for (i = 0; i < 8; i++) stamp(Math.round(Math.cos(i * Math.PI / 4) * 3), Math.round(Math.sin(i * Math.PI / 4) * 3));
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fbf4e4'; g.fillRect(0, 0, w, h);
  var p = b.getContext('2d');
  sprDraw(p, 'carrier.idle', 0, 4 + k.ox, 4 + k.oy, false);
  p.globalCompositeOperation = 'source-atop'; p.globalAlpha = 0.58; p.fillStyle = '#ecdcb8'; p.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over'; g.drawImage(b, 0, 0);
  return (PowerArt.decoy = a);
}

// --- on the bar -----------------------------------------------------------------------
//
// A row of little tabs hanging from the bar, one for everything he has that can
// end: its picture, and under it how much of it is left. What is his for good is
// not here; it shows where it works (the cells, the letters, the clock).
function drawPowerTabs(c, x, y, s) {
  var i, id, d, tier = Math.max(1, Math.min(MAIL_TIER_MAX, P.mailTier | 0));
  // THE MAIL TIER first: as many envelopes, one over the other, as he throws thick (Evrtek, 2026-09-23: say WHICH ONE). Tier 1 shows
  // nothing: everybody has it.
  if (tier > 1) {
    d = drawPowerTab(c, x, y, s, '', -1, '#f0d890');
    for (i = 0; i < tier; i++) hudEnvelope(c, x + s * (tier > 2 ? 0.1 : 0.16) + i * s * 0.13, y + s * (tier > 2 ? 0.36 : 0.44) + i * s * 0.2, s * 0.4);
    x = d;
  }
  if (Powers.mail) x = drawPowerTab(c, x, y, s, powerClip(PowerById[Powers.mail].kind), -1, '#f0d890');
  if (P.pwExpress) x = drawPowerTab(c, x, y, s, ITEM_CLIP[IT_EXPRESS], -1, '#9fe8b0');
  if (Powers.bubble) x = drawPowerTab(c, x, y, s, 'item.bubble', -1, '#a8d8f0');
  if (Powers.lunch && powerHas('lunchbox')) x = drawPowerTab(c, x, y, s, 'item.lunchbox', -1, '#f08070');
  if (P.ryeT > 0) x = drawPowerTab(c, x, y, s, ITEM_CLIP[IT_RYE], P.ryeT / TUNE.ryeTime, '#ffd27a', P.ryeT);
  for (i = 0; i < POWER_TIMED.length; i++) {
    id = POWER_TIMED[i]; d = PowerById[id];
    if (Powers.t[id] > 0) x = drawPowerTab(c, x, y, s, powerClip(d.kind), Powers.t[id] / powerNum2(id), d.col, Powers.t[id]);
  }
}
function drawPowerTab(c, x, y, s, clip, left, col, secs) {
  var warn = left >= 0 && secs < 2.5, off = warn && (Math.floor(secs * 6) & 1), h = s + (left >= 0 ? 6 : 2);
  x = Math.round(x); y = Math.round(y);
  c.fillStyle = '#0c0504'; c.fillRect(x - 1, y, s + 2, h); c.fillRect(x + 1, y + h, s - 2, 2);          // a leather tag on the edge of the bar
  c.fillStyle = '#5a2a12'; c.fillRect(x, y, s, h); c.fillRect(x + 2, y + h, s - 4, 1);
  c.fillStyle = '#2b1209'; c.fillRect(x + 2, y + 2, s - 4, h - 3);
  c.fillStyle = off ? '#ffffff' : col; c.fillRect(x, y, s, 2);
  var q = hudSheet(clip);
  if (q && !off) hudBlit(c, q.img, q.c.x, q.c.y + q.c.row * q.c.h, q.c.w, q.c.h, x + 1, y + 2 + s * 0.5, s - 2);
  if (left >= 0) {
    c.fillStyle = '#0c0504'; c.fillRect(x + 3, y + s + 1, s - 6, 3);
    c.fillStyle = off ? '#ffffff' : col; c.fillRect(x + 3, y + s + 1, Math.max(1, Math.round((s - 6) * Math.min(1, left))), 3);
  }
  return x + s + 4;
}

// The name of a thing he has for good, and two to four words on what it does.
function drawPowerBanner(c, x, y, f) {
  var d = Powers.moment, k = Math.min(1, (POWER_MOMENT * 2 - Powers.momentT) / 0.18), w, S = Math.max(2, Math.round(f / 7)), s = Math.max(2, S - 1), h;
  while (s > 1 && uiTextW(d.say, s) > x * 2 - f * 3) s--;
  h = Math.round(S * 15 + s * 9);
  var pic = h - 12, bw, l, t = Math.round(y + (x < 260 ? f * 3.4 : 0)), q = hudSheet(powerClip(d.kind)), m;
  w = Math.round(Math.max(uiTextW(d.name, S), uiTextW(d.say, s)) + pic + f * 2.6);
  bw = Math.round(w * k); l = Math.round(x - bw / 2);
  uiPanel(c, l, t, bw, h);
  if (k < 1) return;
  uiRect(c, l + 6, t + 6, pic, pic, '#1c0b05'); uiRect(c, l + 6, t + 6, pic, 2, d.col); uiRect(c, l + 6, t + 4 + pic, pic, 2, d.col);      // the thing itself, in a box of its own colour
  if (q) hudBlit(c, q.img, q.c.x, q.c.y + q.c.row * q.c.h, q.c.w, q.c.h, l + 6 + (pic - (pic - 8) * q.c.w / q.c.h) / 2, t + 6 + pic / 2, pic - 8);
  m = l + 6 + pic + (bw - pic - 12) / 2;
  uiText(c, d.name, m, t + S * 11, S, UI_C.gold, 'center');
  uiText(c, d.say, m, t + S * 13 + s * 8, s, UI_C.paper, 'center');
}

// What he has found, in a row on the pause panel. How wide it is in all, for n of them.
function powersKept() { var n = 0, i; for (i = 0; i < POWER_KEEP.length; i++) if (powerHas(POWER_KEEP[i])) n++; return n; }
function drawPowersKept(c, x, y) {
  var i, n = powersKept(), px = Math.round(x - n * 22), t = PowTick.n++;
  c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(px - 8, y, n * 44 + 16, 48);
  for (i = 0; i < POWER_KEEP.length; i++) {
    if (!powerHas(POWER_KEEP[i])) continue;
    sprDraw(c, powerClip(PowerById[POWER_KEEP[i]].kind), 0, px + 22, y + 44 - (Math.floor(t / 12) % 24 === i ? 2 : 0), false);
    px += 44;
  }
}
