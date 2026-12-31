'use strict';
// ---------------------------------------------------------------------------
// WHICH PART OF THE GAME HE IS IN, and the only thing that decides what steps
// and what draws. Contract section 7.
//
//   Flow.base   what is underneath:  'title' 'map' 'level' 'card' 'credits'
//   Flow.top    what is open on it:  'menu' 'slots' 'name' 'options' 'pause' 'results'
//
// main.js asks two questions a step: flowStep(dt), "did you take this one?", and
// flowCovers(), "is there a level to draw?". Everything else is in here and in
// screens.js, which holds what each screen looks like.
//
//   Flow.mode   'free'    a level opened by name (?level=): the editor's Play, the
//                         tools. Today's rules: lives, the clock, out of lives.
//               'story'   no lives and no time limit. He goes down, he is back at
//                         the flag with what he was carrying when he raised it.
//               'score'   one pool of lives across every level he has opened, and
//                         a flag does not hold.
// ---------------------------------------------------------------------------

var Flow = {
  on: false,             // false in node tools and until boot
  mode: 'free',
  base: 'level',
  top: [],
  t: 0,
  unlock: false,         // ?unlock=1: every level open, for whoever is testing
  // The iris. dir -1 closing, 1 opening, 0 none.
  wipe: { dir: 0, t: 0, n: 12, fn: null, x: 0, y: 0 },
  dead: 0,               // steps since he went down, 0 for on his feet
  gear: null,            // what he had at the last flag, or at the start of the level
  firstGear: null,       // what he had at the start of the level
  stop: 0,               // where he stands on the map, an index into campaignRoute()
  ownOpts: true,         // this machine had settings of its own
  runBest: false, beat: null, next: '',
  run: { score: 0, i: 0 }
};

// --- base and overlays ---------------------------------------------------------

function flowTop() { return Flow.top.length ? Flow.top[Flow.top.length - 1] : ''; }
function flowOpen(name, arg) { Flow.top.push(name); uiArm(); if (Screens[name].open) Screens[name].open(arg); }
function flowBack() {
  Flow.top.pop(); uiArm();
  if (!Flow.top.length && Flow.base === 'level') uiHandBack();
}
function flowBase(name, arg) {
  if (name !== 'title' && Title.on) titleEnd();
  Flow.base = name; Flow.top.length = 0; Title.on = name === 'title';
  if (name !== 'level' && Cam.zoom !== 1) { Cam.zoom = 1; fitView(); }      // the boss's room was wider than a card is
  uiArm();
  if (Screens[name] && Screens[name].open) Screens[name].open(arg);
}

// Is the keyboard ours? In a level it is his, right up to the moment a screen opens.
function flowOwns() { return Flow.on && (Flow.base !== 'level' || Flow.top.length > 0); }
// Nothing of the level is on show.
function flowCovers() { return Flow.on && Flow.base !== 'level'; }
// The buttons for his thumbs, and only when his thumbs are playing.
function flowPad() { return !Flow.on || (Flow.base === 'level' && !Flow.top.length); }

// The letter that hops while something loads (index.html, css/game.css).
var FLOW_HOLD = 1500;                     // steps, 25 seconds: after that the level opens with what there is
function flowSoon(on) {
  var s = document.getElementById('soon');
  if (on && !s) { s = document.createElement('div'); s.id = 'soon'; s.setAttribute('aria-hidden', 'true'); document.body.appendChild(s); }
  else if (!on && s) s.remove();
}

// Close the iris on (x, y) in view pixels, do `fn` in the dark, open again.
function flowWipe(fn, n, x, y) {
  var w = Flow.wipe;
  if (w.dir < 0) return;
  w.dir = -1; w.t = 0; w.n = n || 14; w.fn = fn; w.need = ''; w.held = 0;
  w.x = x === undefined ? view.w / 2 : x; w.y = y === undefined ? view.h / 2 : y;
}
function flowWipeStep() {
  var w = Flow.wipe;
  if (++w.t < w.n) return;
  if (w.dir < 0) {
    // The pictures of that world are still on their way (the Arcade's packs, js/sprites.js): it stays dark, and after a moment the letter hops.
    if (w.need && w.held < FLOW_HOLD && packWait(w.need)) { w.t = w.n; if (++w.held === 30) flowSoon(true); return; }
    if (w.held) flowSoon(false);
    w.dir = 1; w.t = 0; w.x = view.w / 2; w.y = view.h / 2;
    var fn = w.fn; w.fn = null;
    if (fn) fn();
    // Opens on him when there is a him to open on.
    if (Flow.base === 'level') { w.x = P.x + P.w / 2 - Cam.x; w.y = P.y + P.h / 2 - Cam.y; }
  } else w.dir = 0;
}
function flowWipeDraw(c) {
  var w = Flow.wipe; if (!w.dir) return;
  var k = w.dir < 0 ? 1 - w.t / w.n : w.t / w.n, W = view.w, H = view.h, q = 8;
  var dx = Math.max(w.x, W - w.x), dy = Math.max(w.y, H - w.y), r = k * k * Math.sqrt(dx * dx + dy * dy);
  c.fillStyle = '#000000';
  if (r < q) { c.fillRect(0, 0, W, H); return; }
  for (var y = 0; y < H; y += q) {
    var d = Math.abs(y + q / 2 - w.y), h = d < r ? Math.round(Math.sqrt(r * r - d * d) / q) * q : 0;
    var x0 = Math.round(w.x) - h, x1 = Math.round(w.x) + h;
    if (h <= 0) { c.fillRect(0, y, W, q); continue; }
    if (x0 > 0) c.fillRect(0, y, x0, q);
    if (x1 < W) c.fillRect(x1, y, W - x1, q);
  }
}

// --- the step ------------------------------------------------------------------

// True when this step was not the level's.
function flowStep(dt) {
  if (!Flow.on) return false;
  Flow.t++;
  var closing = Flow.wipe.dir < 0, r = true, top = flowTop();
  if (Flow.wipe.dir) flowWipeStep();
  if (uiTextBoxOpen()) uiClear();
  if (Flow.base === 'title') titleStep();
  if (Flow.dead) flowDownStep(dt);
  else if (closing) uiClear();                     // nothing he presses in the dark counts
  else if (top) Screens[top].step();
  else if (Flow.base !== 'level') Screens[Flow.base].step();
  else if (uiTook('pause')) flowPause();
  else {
    r = false;
    if (Flow.mode === 'story') Level.time = TUNE.levelTime;   // no clock to beat
  }
  UI.n = 0; UI.tap = -1;
  if (Save.d && (Flow.base === 'level' || Flow.base === 'map')) Save.d.time += dt;
  saveFlush();
  return r;
}

function flowDraw(c) {                              // a base that is not a level
  c.imageSmoothingEnabled = false;
  UI.hotN = 0;
  if (Flow.base === 'title') titleDraw(c); else Screens[Flow.base].draw(c);
  flowOver(c, true);
}
// A boss's room and some stretches show more of the world (Cam.zoom). A menu over them is laid out at its own size all the same, on a
// sheet of its own, and laid over the picture; a tap is read the same way (uiHotAt).
var FlowSheet = null;
function flowOver(c, kept) {                        // and whatever is open on top of it
  if (!Flow.on) return;
  var z = kept ? 1 : Cam.zoom || 1;
  UI.zoom = 1;
  if (z === 1 || !Flow.top.length) flowOverDraw(c, kept);
  else {
    if (!FlowSheet) FlowSheet = document.createElement('canvas');
    var W = view.w, H = view.h, fit = Fit.scale, w = Math.round(W * z), h = Math.round(H * z), g;
    if (FlowSheet.width !== w || FlowSheet.height !== h) { FlowSheet.width = w; FlowSheet.height = h; }
    g = FlowSheet.getContext('2d'); g.clearRect(0, 0, w, h);
    view.w = w; view.h = h; Fit.scale = fit / z; UI.zoom = z;
    try { flowOverDraw(g, kept); } finally { view.w = W; view.h = H; Fit.scale = fit; }
    c.imageSmoothingEnabled = false; c.drawImage(FlowSheet, 0, 0, W, H);
  }
  flowWipeDraw(c);
}
function flowOverDraw(c, kept) {
  if (!kept) UI.hotN = 0;
  c.imageSmoothingEnabled = false;
  for (var i = 0; i < Flow.top.length; i++) {
    // Only the top one, unless it says it is a small box over the one before.
    if (i < Flow.top.length - 1 && !Screens[Flow.top[i + 1]].over) continue;
    if (i === Flow.top.length - 1) UI.hotN = 0;
    Screens[Flow.top[i]].draw(c);
  }
}

// --- what he is carrying ---------------------------------------------------------
// Lane powers: add a thing he keeps from level to level to both of these.

function gearTake() {
  if (!Duo.on) return gearTakeOne();
  duoUse(1); var two = gearTakeOne(); duoUse(0); var g = gearTakeOne(); duoRest(); g.two = two;
  return g;
}
function gearTakeOne() { return powersGearTake({ tier: P.mailTier | 0, express: P.pwExpress ? 1 : 0, packs: P.grenades | 0 }); }
function gearBare(g) {
  g = g || {};
  var b = { tier: 1, express: 0, packs: g.packs | 0, mail: '', bubble: 0, lunch: g.lunch };
  if (g.two) b.two = gearBare(g.two);
  return b;
}
function gearGive(g) {
  if (!Duo.on) { gearGiveOne(g); return; }
  duoUse(1); gearGiveOne(g && g.two); duoUse(0); gearGiveOne(g); duoRest();
}
function gearGiveOne(g) {
  g = g || {};
  P.mailTier = Math.max(1, Math.min(MAIL_TIER_MAX, g.tier | 0 || 1));
  P.pwExpress = !!g.express;
  P.grenades = Math.max(0, Math.min(packMax(), g.packs | 0));
  powersGearGive(g);
}

// --- into a level ----------------------------------------------------------------

// The dark, then the level. `resume`: from the flag the save remembers.
function flowPlay(id, mode, resume) {
  if (Flow.wipe.dir < 0) return;
  flowWipe(function () { flowEnter(id, mode, resume); });
  Flow.wipe.need = id;
}
function flowEnter(id, mode, resume) {
  var ck = resume && Save.d && Save.d.at.level === id ? Save.d.at.check : null;
  Flow.mode = mode; Flow.base = 'level'; Flow.top.length = 0; Flow.dead = 0;
  if (Title.on) titleEnd();
  LevelCur.id = id; LevelCur.at = LevelCur.aty = null;
  tallyRestart();
  if (id === FLOW_OPENER) flowNoBoss();
  var i = campaignIndex(id); if (i >= 0) Flow.stop = i;
  if (mode === 'story') {
    Flow.firstGear = Save.d.gear; Flow.gear = Save.d.gear;
    gearGive(Flow.gear);
    if (!ck) { Save.d.at.level = id; Save.d.at.check = null; Save.d.at.own = id === campaignOwn() ? 1 : 0; saveTouch(); }
    else flowResume(ck);
  } else if (mode === 'score') {
    P.lives = Flow.run.lives; P.score = Flow.run.score; gearGive(Flow.run.gear);
    Flow.firstGear = Flow.gear = Flow.run.gear;
  }
  uiClear(); uiHandBack();
}

// HIS FIRST LEVEL IN THE CAMPAIGN (design/WORLDS.md): the file is his and stays as
// it is, and opened by ?level= it ends in the Postmaster's room. Here the Postmaster
// waits for the end of the world, so the room is empty and the truck comes to its door.
var FLOW_OPENER = 'level-1-1';
function flowNoBoss() {
  var a = World.arena;
  if (!a) return;
  World.arena = null;
  World.foes = World.foes.filter(function (f) { return f.tx < a.gateTx; });
  pickup(a.gateTx - 5, a.gateBot + 1);
  foesReset(); tallySnapshot();
}

// Put him at flag number i with everything as it was when he raised it. The
// truck does not come: he is not arriving, he is back.
function flowResume(ck) {
  var i = Math.min(ck.i | 0, Checks.length - 1);
  if (i < 0 || !Check.armed) return;
  for (var k = 0; k <= i; k++) { Checks[k].hit = true; Checks[k].flag = 1; }
  checkTake(i);
  Flow.gear = saveObj(ck.gear);
  var t = saveObj(ck.tally);
  for (var n in FLOW_TALLY) Tally[n] = t[n] || 0;
  P.deaths = t.deaths || 0; P.hits = t.hits || 0; P.score = t.score || 0;
  flowNoTruck();
  playerRespawn(false); playerRefill(); if (Duo.on) duoBack(); gearGive(Flow.gear);
  P.invulnT = 0;
}
var FLOW_TALLY = { kills: 0, items: 0, blocks: 0, secrets: 0, dealt: 0, taken: 0, elapsed: 0 };

function flowNoTruck() {
  Stage.phase = ST_PLAY; Stage.t = 0; Stage.lock = false; Stage.shown = true; Stage.door = 0; Stage.voiced = ST_PLAY; Stage.away = -1;
}

// CONTINUE. One press from the menu to his feet on the ground.
function flowContinue(n) {
  if (!saveOpen(n)) return false;
  if (!Flow.ownOpts) { Flow.ownOpts = true; optTake(Save.d.set); flowSettings(true); }   // a save brought to a new machine
  var at = Save.d.at, i = campaignIndex(at.level);
  if (i < 0) i = campaignFrontier();
  if (i < 0) { Flow.stop = campaignRoute().length - 1; flowWipe(function () { flowBase('map'); }); return true; }
  // A save from before there were two of the first level goes on in the new one; whoever chose the old one on the map stays in it.
  var id = i === 0 && at.own && campaignOwn() ? campaignOwn() : campaignRoute()[i].id;
  Flow.stop = i;
  if (flowCardDue(i)) flowWipe(function () { flowBase('card', { i: campaignRoute()[i].w, then: function () { flowPlay(id, 'story', true); } }); });
  else flowPlay(id, 'story', true);
  return true;
}
function flowNewGame(n, name, name2) {
  saveNew(n, name);
  if (name2) { Save.d.name2 = saveName(name2); saveWrite(); }
  Flow.stop = 0;
  var id = campaignRoute()[0].id;
  flowWipe(function () { flowBase('card', { i: 0, then: function () { flowPlay(id, 'story', false); } }); });
}
// The card for a world is owed the first time he is about to walk into it.
function flowCardDue(i) {
  var r = campaignRoute()[i];
  return !!(r && r.n === 0 && Save.d && !Save.d.cards[r.w] && !campaignDone(i));
}
// `on`: the stop he walks on to by himself, for one who comes from a level he has just finished.
function flowMap(on) { flowWipe(function () { if (on) Flow.stop = campaignIndex(LevelCur.id); flowBase('map', on ? { walk: on } : undefined); }); }
function flowTitle() { flowWipe(function () { saveClose(); duoStop(); titleAgain(); flowBase('title'); flowOpen('menu'); flowMusic('title'); }); }

// --- in a level --------------------------------------------------------------------

function flowPause() {
  if (!Flow.on) return;
  if (flowTop() === 'pause') { flowBack(); return; }
  if (Flow.base !== 'level' || Flow.top.length || Flow.dead || Flow.wipe.dir < 0 || Tally.open) return;
  sfx('menu'); flowOpen('pause');
}
// R, and the pause menu's first way back.
function flowRetry() {
  if (!Flow.on || Flow.mode === 'free') { tallyRestart(); return; }
  if (Flow.dead || Flow.base !== 'level' || Tally.open || Stage.phase !== ST_PLAY) return;
  flowWipe(flowUp, 9, P.x + P.w / 2 - Cam.x, P.y + P.h / 2 - Cam.y);
}
function flowRestart() {
  if (Flow.mode === 'free') { tallyRestart(); return; }
  if (Flow.mode === 'story') { Save.d.at.check = null; Save.d.gear = Flow.firstGear || {}; saveTouch(); }
  var id = LevelCur.id;
  flowWipe(function () { flowEnter(id, Flow.mode, false); flowNoTruck(); playerRespawn(false); P.invulnT = 0; if (Duo.on) duoBack(); });
}

// He is down. playerDie() asks here first, and in a free level is told to carry
// on as it always has.
//
// THE CLOCK ON THIS: 4 steps of nothing, 18 of him going over, 9 of the iris.
// Half a second and he is standing at the flag with the controls already his;
// the iris opens round him while he runs.
var DOWN_HOLD = 4, DOWN_FALL = 22, DOWN_WIPE = 9;
function flowDeath() {
  if (!Flow.on || Flow.mode === 'free') return false;
  if (Flow.dead) return true;
  P.hp = 0; P.deaths++;
  sfx('die');
  Flow.dead = P.y > World.py || P.lost ? DOWN_FALL - 6 : 1;   // down a hole there is nothing to watch
  if (Flow.mode === 'score') { P.lives--; playerStripRun(); }
  P.vx = -P.facing * 150; P.vy = -430; P.grounded = false; P.invulnT = 0;
  if (!P.anim) P.anim = animMake();
  animPlay(P.anim, 'carrier.die', true);
  return true;
}
function flowDownStep(dt) {
  var d = ++Flow.dead;
  feelHold(dt); partsStep(dt);       // the last shake dies away and the dust settles
  if (d <= DOWN_HOLD) return;
  P.prevX = P.x; P.prevY = P.y;
  P.vy = Math.min(P.vy + TUNE.gravity * dt, TUNE.maxFall);
  if (P.y < World.py) { moveEntity(P, P.vx * dt, P.vy * dt); if (P.hitY === 1) P.vx *= 0.8; } else P.y += P.vy * dt;
  animStep(P.anim, dt * 1.4);
  if (d === DOWN_FALL) {
    if (Flow.mode === 'score' && P.lives < 0) { P.lives = 0; Flow.dead = 0; tallyEnd('OUT OF LIVES'); return; }
    flowWipe(flowUp, DOWN_WIPE, P.x + P.w / 2 - Cam.x, Math.min(view.h - 40, P.y + P.h / 2 - Cam.y));
  }
}
// Back on his feet, in the dark between the two halves of the iris.
function flowUp() {
  Flow.dead = 0;
  P.crouch = false; P.h = standHeight();
  if (Flow.mode === 'score') P.checkX = P.checkY = -1;
  playerRespawn(false); playerRefill();
  if (Flow.mode === 'story') {
    // Back at the flag he has his packages and his lunch, and no power-up at all (Evrtek, 2026-12-31). The save says so too, or
    // leaving and pressing CONTINUE would give them back.
    Flow.gear = gearBare(Flow.gear); gearGive(Flow.gear);
    if (Save.d.at.check) { Save.d.at.check.gear = Flow.gear; saveTouch(); }
  }
  Shots.n = 0; tossClear(); nadeClear();
  P.ryeT = 0; P.fxHurt = P.fxLand = 0;
  animPlay(P.anim, 'carrier.idle', true);
  if (Duo.on) duoBack();
}

// A flag went up (items.js). i is its place in the level's list; `home`: it is the one he starts at, and that is no news.
function flowCheckpoint(i, home) {
  if (!Flow.on || Flow.mode !== 'story') return;
  Flow.gear = gearTake();
  var t = { deaths: P.deaths, hits: P.hits, score: P.score };
  for (var n in FLOW_TALLY) t[n] = Tally[n];
  Save.d.at.level = LevelCur.id;
  Save.d.at.check = { i: i, gear: Flow.gear, tally: t };
  saveTouch();
  if (!home) musicSting('checkpoint');
}
// A lost letter. n is its place among the level's letters, 0 to 2.
function flowLetter(n) {
  if (Flow.on && Flow.mode === 'story') saveLetter(LevelCur.id, n);
  musicSting('letter');
}

// The level is over (tally.js). Bank it before the count-up starts, so closing
// the page on the results loses nothing.
function flowTallied(reason) {
  if (!Flow.on) return;
  var won = reason === 'DELIVERED', R = campaignRoute(), i = campaignIndex(LevelCur.id);
  Flow.beat = null; Flow.next = ''; Flow.runBest = false;
  if (Flow.mode === 'story' && won) {
    Flow.beat = saveLevelDone(LevelCur.id, tallyGrade(), Tally.elapsed, P.score);
    Save.d.gear = gearTake();
    delete Save.d.gear.lunch; if (Save.d.gear.two) delete Save.d.gear.two.lunch;                        // tomorrow there is a new lunch in the box
    var nx = R[i + 1];
    Flow.next = nx ? nx.id : '';
    Save.d.at.level = Flow.next; Save.d.at.check = null;
    if (!nx) Save.d.finished = 1;
    saveTouch();
  } else if (Flow.mode === 'score') {
    Flow.run.score = P.score; Flow.run.lives = P.lives; Flow.run.gear = gearTake();
    if (won && R[i + 1] && campaignOpen(i + 1)) Flow.next = R[i + 1].id;
    if (!Flow.next && Save.d && P.score > Save.d.run.best) { Save.d.run.best = P.score; Flow.runBest = true; saveTouch(); }
  }
  // A lost run: the road's tune stops, a fanfare with it, a few soft notes, and then nothing until he goes on (musicWatch).
  if (won) flowMusic('results'); else { musicStop(); musCut(); musicSting('runOver'); }
  flowOpen('results');
}
// From the results, onward.
function flowOnward() {
  var i = campaignIndex(LevelCur.id), r = campaignRoute()[i], n = campaignRoute()[i + 1];
  if (Flow.mode === 'score') { if (Flow.next) flowPlay(Flow.next, 'score', false); else flowMap(); return; }
  if (!n) { flowWipe(function () { flowBase('card', { i: 10, then: function () { flowWipe(function () { flowBase('credits', { then: flowMap }); }); } }); }); return; }
  Flow.stop = i;
  if (n.w === r.w) { flowPlay(n.id, 'story', false); return; }
  // A new world: its card, then the map, where he walks over to it himself.
  if (flowCardDue(i + 1)) flowWipe(function () { flowBase('card', { i: n.w, then: function () { flowWipe(function () { flowBase('map', { walk: i + 1 }); }); } }); });
  else flowWipe(function () { flowBase('map', { walk: i + 1 }); });
}
function flowRunStart() {
  Flow.run.score = 0; Flow.run.lives = TUNE.startLives | 0; Flow.run.gear = {};
  flowPlay(campaignRoute()[0].id, 'score', false);
}

// --- settings and sound ----------------------------------------------------------

// The level's own music, or its boss's: by the world it is in.
function flowTrack(boss) {
  var i = campaignIndex(LevelCur.id), m = /^w(\d\d)/.exec(LevelCur.id || ''), w = i >= 0 ? campaignRoute()[i].w + 1 : m ? +m[1] : 1;
  return boss ? bossMusicFor(w) : musicFor(w);
}
function flowMusic(name) { musicPlay(MUSIC[name] ? name : 'title'); }

// Put the options where the things they switch look for them. `keep`: he has
// just changed one, so write them down.
function flowSettings(keep) {
  audioSetVolume(Math.min(1, 0.55 * Opt.music / 7), Math.min(1, 0.80 * Opt.sound / 8));
  TUNE.uiScale = [0.82, 1, 1.25][Opt.buttons];
  TUNE.shake = TUNE.rumble = Opt.shake; TUNE.flashes = Opt.flash; TUNE.hitPause = Opt.hitstop; TUNE.uiLeft = Opt.lefty;
  if ('stompOn' in TUNE) TUNE.stompOn = Opt.stomp;
  if (typeof LOOKS !== 'undefined') LOOKS.flash = !!Opt.flash;      // lightning is a flash too
  if (keep) optSave();
  if (Touch.w) { touchLayout(Touch.w, Touch.h); Touch.dirty = true; }
}

// --- boot --------------------------------------------------------------------------

// Called by main.js once the page is up. `free`: the address named a level.
function flowBoot(free, q) {
  Flow.on = true;
  Flow.unlock = q.unlock !== undefined;
  Flow.mode = 'free';
  saveProbe(); Flow.ownOpts = optLoad();
  flowSettings(false);
  uiInstall(flowOwns, function (e) { var s = Screens[flowTop()]; return !!(s && s.typed && s.typed(e)); });
  var away = function () { saveTouch(); saveFlush(); if (Flow.base === 'level' && document.hidden) flowPause(); };
  document.addEventListener('visibilitychange', function () { if (document.hidden) away(); });
  window.addEventListener('pagehide', away);
  if (!free) { Flow.base = 'title'; titleBegin(); }
}
