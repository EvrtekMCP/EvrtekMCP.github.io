'use strict';
// ---------------------------------------------------------------------------
// Camera and drawing.
//
// Everything is drawn into a small fixed-height pixel buffer and upscaled by
// the GPU. The visible height is a slider now: doubling the carrier's height
// halved how much world you could see, and how zoomed in a platformer feels is
// not something you can settle on paper.
// ---------------------------------------------------------------------------

var VIEW_H = 496;                 // default backbuffer height, overridden by TUNE
var ASPECT_MIN = 1.48, ASPECT_MAX = 2.60;

var view = { w: 880, h: VIEW_H };
var Cam = {
  x: 0, y: 0, prevX: 0, prevY: 0, vx: 0, vy: 0,
  dir: 1, ext: 0,                 // which way he is going, and the furthest he has got that way
  lead: 0, leadV: 0,              // how far ahead of that point it looks
  gy: 0, drop: 0, air: false, stiff: 0,    // the height of his last footing; how far down it is looking
  zone: null, soft: 1, zoom: 1    // the level's own rule for this stretch, and how far into it we have eased
};

var back = null, bx = null;       // backbuffer canvas + context

var PAL = {
  sky0: '#4d9ad6', sky1: '#bcdcef',
  far: '#9dbdd4', near: '#7ca2be',
  rock: '#9aa3ab', rockTop: '#d3d9dc', rockDark: '#6d757d',
  oneway: '#a97f4f', onewayTop: '#dcb27c',
  // The three paving kinds added 2026-09-23, and the two new platform styles.
  // These exist ONLY so the new kinds read differently from each other before
  // Yori's tiles2.png lands — placeholder rectangles, the same as everything
  // else in this palette, and they go quiet the moment the sheet arrives.
  cobble: '#8f8b86', cobbleTop: '#b8b2aa', cobbleJoint: '#6a6560',
  planks: '#9a7348', planksTop: '#c4995f', planksJoint: '#6f5030',
  stone: '#9ba0a8', stoneTop: '#c8ccd2', stoneJoint: '#71767e',
  grate: '#7d8896', grateTop: '#aab6c6', grateSlot: '#333b46',
  platStone: '#98a0a8', platStoneTop: '#c6ccd2', platStoneDark: '#6b727a',
  // 2026-09-24, the same job for tiles3.png, blocks.png, houses2.png and
  // huts.png: three jungle pavings, three platform styles, three new block
  // styles and two house sets, each told apart from its neighbours until the
  // sheet lands. Placeholders, not a look.
  moss: '#5f8f3e', mossDark: '#3f6b2a',
  mud: '#4a3526', mudShine: '#7a5c44', mudDark: '#2f2118',
  sand: '#d8b77a', sandLine: '#b8955a', sandJoint: '#a0804a',
  log: '#7b5230', logTop: '#a8784a', logBark: '#553820',
  vine: '#3d7a34', vineTop: '#6fb45a', vineLeaf: '#4f9a3f',
  scafBoard: '#bfa05a', scafTube: '#8e99a4', scafTubeTop: '#c9d2da', scafClamp: '#4d5660',
  barrel: '#8a5a32', barrelDark: '#6b4424', barrelRim: '#b07c4a', barrelHoop: '#3b3f46',
  steel: '#8c97a3', steelHi: '#c3ccd6', steelLo: '#59636e', steelRivet: '#3e4650',
  wicker: '#c9a45a', wickerDark: '#9c7a3a', wickerRim: '#7d5e2a',
  blockCrack: '#2a211b',
  house2: '#9a4f3c', house2Trim: '#5b3a30', stoop: '#8a8f96',
  hutPost: '#6b4a2b', hutFloor: '#7b5a36', hutWall: '#b08a4e', hutSlat: '#8c6a38',
  thatch: '#c9a54e', thatchDark: '#a88637', hutDoor: '#3a2a1a',
  spike: '#c2506b', spikeDark: '#7e2f45',
  skin: '#e8b48c', cloth: '#3f6fa8', clothDark: '#2d5183',
  cap: '#24406b', bag: '#c19553', bagDark: '#96713c', shade: '#1b2433',
  mail: '#f0ead8', mailFlap: '#b9ae93',
  aim: '#ffd27a',
  dogBody: '#9a7550', dogDark: '#6b4f33', dogLight: '#c19a6b',
  dogNose: '#241c14', dogEye: '#ffe08a',
  hpFill: '#e2564e', hpTop: '#ff9184', hpFrame: '#141c2b',
  hpEmpty: '#2a3448', hpGhost: '#3d4a63',
  brick: '#b07f61', brickTop: '#d6a37e', brickDark: '#7b543c', brickDust: '#e0c0a4',
  itemGlow: '#ffe6a3', parcel: '#b98a5a', parcelTape: '#e7d9bd',
  satchel: '#c19553', glass: '#d9a45c', gummy: '#e06aa0',
  blast: '#ffc86b',
  post: '#8b96a4', boxBody: '#4b7fb5', boxDark: '#35608f', flag: '#e2564e',
  lid: '#aab6c6', bin: '#5d8a63', binDark: '#3f6146',
  gnomeHat: '#d64b4b', gnomeCoat: '#4e7ab0', gnomeBeard: '#f2f2ea', gnomeStone: '#7c8797',
  droneBody: '#6a7686', droneDark: '#434e5c', droneEye: '#ff6b5e', rotor: '#c6d4e4',
  boxMouth: '#101722', boxEye: '#ffe08a',
  pandaFur: '#79838f', pandaMask: '#222831', pandaLight: '#b3bdc8',
  bossCoat: '#2b4a7a', bossTrim: '#cfe1f5', bossSack: '#c19553',
  truck: '#dfe6ee', truckDark: '#9aa7b6', truckGlass: '#6f92b8', truckWheel: '#20262f',
  truckStripe: '#3f6fa8',
  wall: '#d8cbb4', wallDark: '#b3a288', roofTile: '#b25a44', door: '#4b7fb5',
  win: '#8fc4dd', trunk: '#6b4f33', leaf: '#5ca85f', leafDark: '#3f7c46',
  metal: '#a9b4c0', yellow: '#efc63f', sign: '#eef2f6',
  dust: '#cdd9e8'
};

function attachBackbuffer(canvasEl) {
  // The game canvas IS the backbuffer: it is sized in world pixels and the GPU
  // does the upscale from CSS. No per-frame blit, one compositing layer.
  back = canvasEl;
  bx = back.getContext('2d', { alpha: false });
}

function resizeView(cssW, cssH) {
  // A camera zone may show more or less of the world (Cam.zoom, 1 is normal).
  var vh = Math.max(120 * (TS / 16), Math.round(((TUNE.viewH | 0) || VIEW_H) / (Cam.zoom || 1)));
  if (vh % 2) vh++;
  var aspect = cssW / Math.max(1, cssH);
  var w = Math.round(vh * Math.max(ASPECT_MIN, Math.min(ASPECT_MAX, aspect)));
  if (w % 2) w++;                               // even width keeps halves whole
  view.w = view.ew = w; view.h = view.eh = vh;
  if (Duo.on) { duoSize(aspect); return; }
  back.width = view.w; back.height = view.h;
  bx.imageSmoothingEnabled = false;
}

// --- Camera ----------------------------------------------------------------
//
// He runs at 12.8 tiles a second, so what the camera is for is SEEING WHAT IS
// COMING. Three ideas, all old ones:
//
//   AHEAD   it sits up to camLead tiles in front of him, more the faster he
//           goes. It follows a point that already moves at his speed, so there
//           is no lag to eat the lead (the first version lost 1.2 of its 2.9
//           tiles that way).
//   STILL   turning round does not swing it. It keeps the furthest point he
//           reached and waits there until he has come camTurn tiles back; two
//           quick turns in a fight move it by nothing at all.
//   LEVEL   a jump does not move it. It holds the height of the last thing he
//           stood on until he lands somewhere else or leaves a band of about a
//           jump and a bit. Falling is the exception: it goes with him and
//           looks further down the faster he drops.
//
// Every move is a critically damped spring on a moving target, so nothing
// jumps and nothing overshoots. A level can place zones that override it:
// see camZoneAt.

var CAM_EDGE = 4.5;            // tiles: he is never nearer the side of the picture than this
var CAM_REST = 1.75;           // tiles of lead while he stands still
var CAM_BAND = 4.25;           // tiles above his last footing before it goes up with him
var CAM_DROP = 3.5;            // tiles it looks down, at full falling speed

function clampCamX(x) { return Math.max(0, Math.min(World.px - view.w, x)); }
// On a phone the picture may run a little past the bottom of the level, so the
// street can clear the thumbs in a level with little ground under it. drawTiles
// carries the last row on down.
function clampCamY(y) { return Math.max(0, Math.min(World.py - view.h + camUnder(), y)); }

function camTouch() { return typeof Touch !== 'undefined' && Touch.on && Touch.groundY > 0; }
function camUnder() { return camTouch() ? TS * 3 : 0; }

function camAnchorY() { return view.h * (TUNE.camAnchor || 0.655); }

// Where the soles of his feet sit in the picture, in world px from the top. The
// tuned place, or higher if THROW and JUMP would cover the street there.
function camFeetLine() {
  var line = camAnchorY() + standHeight() * 0.5;
  if (camTouch()) line = Math.min(line, Math.max(view.h * 0.5, (Touch.groundY - Fit.oy) / Fit.scale));
  return line;
}

// A LEVEL'S OWN CAMERA. World.cams, from "cams" in the level file: the first
// zone whose columns he is in, or null.
//   x0, x1   columns, x1 one past the last
//   y        the floor row to hold the picture at, whatever he does
//   lock     true: the picture never shows outside x0..x1; if the zone is
//            narrower than the picture it stands still in the middle of it
//   lead     tiles of look-ahead here instead of camLead
//   zoom     1 is normal, 0.8 shows a quarter more, 1.25 comes closer
function camZoneAt(px) {
  var a = World.cams;
  if (!a) return null;
  for (var i = 0; i < a.length; i++) if (px >= a[i].x0 * TS && px < a[i].x1 * TS) return a[i];
  return null;
}

// The middle of him, or the spot he is about to be dropped at: the truck drives
// into a still picture instead of dragging it in from the left.
function camMid() {
  if (typeof Stage !== 'undefined' && (Stage.phase === ST_INTRO_DRIVE || Stage.phase === ST_INTRO_DOOR))
    return Stage.truckTo + TUNE.truckDoorX + P.w * 0.5;
  return P.x + P.w * 0.5;
}

// A boss who is awake, if there is one: he is worth looking at.
function camBoss() {
  if (!World.arena || !World.arena.sealed) return null;
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (f.alive && f.s1 && (f.def ? f.def.boss : f.kind === FOE_BOSS)) return f;
  }
  return null;
}

// Keeps the middle of the picture inside a locked zone.
function camZoneX(z, fx) {
  if (!z || !z.lock) return fx;
  var a = z.x0 * TS + view.w * 0.5, b = z.x1 * TS - view.w * 0.5;
  return a >= b ? (z.x0 + z.x1) * TS * 0.5 : Math.max(a, Math.min(b, fx));
}

function camSnap() {
  if (Duo.on && !DuoCam.pass) { duoCam(0, true); return; }
  var mid = camMid(), z = camZoneAt(mid);
  var max = (z && z.lead !== undefined ? z.lead : TUNE.camLead) * TS;
  Cam.zone = z;
  camZoom(z && z.zoom ? z.zoom : 1, 1);
  Cam.dir = P.facing < 0 ? -1 : 1;
  Cam.ext = mid;
  Cam.lead = Cam.dir * Math.min(max, CAM_REST * TS); Cam.leadV = 0;
  Cam.gy = z && z.y !== undefined ? z.y * TS : P.y + P.h;
  Cam.drop = 0; Cam.soft = 1; Cam.air = false; Cam.stiff = 0;
  Cam.x = Cam.prevX = clampCamX(camZoneX(z, mid + Cam.lead) - view.w * 0.5);
  Cam.y = Cam.prevY = clampCamY(Cam.gy - camFeetLine());
  Cam.vx = Cam.vy = 0;
}

// Zoom changes the size of the backbuffer, so it moves in steps of 1/64 and only
// when a zone asks for it.
function camZoom(want, dt) {
  if (Duo.on) { duoZoomStep(want, dt); return; }
  if (Cam.zoom === want) return;
  var was = Cam.zoom, d = want - was, step = dt * 0.45;
  Cam.zoom = Math.abs(d) <= step ? want : was + (d > 0 ? step : -step);
  if (Cam.zoom !== want && Math.round(Cam.zoom * 64) === Math.round(was * 64)) return;
  var mx = Cam.x + view.w * 0.5, h0 = view.h;
  if (typeof fitView === 'function') fitView();
  Cam.x = Cam.prevX = mx - view.w * 0.5;                       // about the middle...
  Cam.y = Cam.prevY = Cam.y + (h0 - view.h) * (TUNE.camAnchor || 0.655);   // ...and about his feet
}

function camStep(dt) {
  if (Duo.on && !DuoCam.pass) { duoCam(dt, false); return; }
  Cam.prevX = Cam.x; Cam.prevY = Cam.y;
  var mid = camMid(), feet = P.y + P.h, z = camZoneAt(mid);
  if (z !== Cam.zone) { Cam.zone = z; Cam.soft = 0; }           // a new rule is eased into
  Cam.soft = Math.min(1, Cam.soft + dt / 0.9);
  camZoom(z && z.zoom ? z.zoom : 1, dt);

  // --- Sideways ---
  var max = Math.min((z && z.lead !== undefined ? z.lead : TUNE.camLead) * TS, view.w * 0.5 - CAM_EDGE * TS);
  var d = Cam.dir;
  var backBy = (Cam.ext - mid) * d;            // how far he has come back from his furthest point
  if (backBy <= 0) { Cam.ext = mid; backBy = 0; }
  // Mid-air it waits longer: kicking up a shaft is not changing his mind.
  else if (P.knockT <= 0 && P.vx * d < -60 && backBy > TS * TUNE.camTurn * (P.grounded ? 1 : 2.4)) {
    Cam.lead = Cam.ext + Cam.lead - mid;       // the same point, counted from the new side
    Cam.ext = mid; backBy = 0;
    d = Cam.dir = -d;
    Cam.soft = Math.min(Cam.soft, 0.3);        // and swung round to gently
  }
  var boss = camBoss(), want = Cam.lead, w;
  if (boss) want = Math.max(-max, Math.min(max, (boss.x + boss.w * 0.5 - Cam.ext) * 0.4));
  else if (backBy === 0) {
    var s = Math.max(0, Math.min(1, P.vx * d / TUNE.maxRun));
    var rest = Math.min(max, CAM_REST * TS);
    want = d * (rest + (max - rest) * s * s * (3 - 2 * s));
  }
  // Out quickly, home slowly: he stops for a second far more often than for good.
  w = boss ? 2.2 : (want - Cam.lead) * d > 0 ? 4.6 : 1.5;
  Cam.leadV += (w * w * (want - Cam.lead) - 2 * w * Cam.leadV) * dt;
  Cam.leadV = Math.max(-560, Math.min(560, Cam.leadV));
  Cam.lead += Cam.leadV * dt;

  var fx = Cam.x + view.w * 0.5, raw = Cam.ext + Cam.lead, tx = camZoneX(z, raw);
  tx = clampCamX(tx - view.w * 0.5) + view.w * 0.5;
  // The target's own speed, so the spring has nothing to catch up with. None at
  // the edge of the world, in a locked room, or while he is doubling back.
  var tv = Math.abs(tx - raw) > 0.5 ? 0 : (backBy > 0 ? 0 : P.vx) + Cam.leadV;
  w = 14 * (0.25 + 0.75 * Cam.soft);
  Cam.vx += (w * w * (tx - fx) + 2 * w * (tv - Cam.vx)) * dt;
  fx += Cam.vx * dt;
  if (!z || !z.lock) {
    var edge = view.w * 0.5 - CAM_EDGE * TS;
    fx = Math.max(mid - edge, Math.min(mid + edge, fx));
  }
  Cam.x = clampCamX(fx - view.w * 0.5);
  if (Cam.x !== fx - view.w * 0.5) Cam.vx = 0;

  // --- Up and down ---
  var line = camFeetLine(), ref, ref0 = Cam.gy, ty, vy = 0, air;
  // A wall is footing once it has carried him up a couple of tiles. Brushing one in a jump is not.
  air = !P.grounded && !(P.onWall && Math.abs(feet - Cam.gy) > TS * 2.5);
  if (z && z.y !== undefined) {
    ref = z.y * TS; w = 6; Cam.drop = 0;
    Cam.gy = feet;
  } else if (!air) {
    if (Cam.air) Cam.stiff = 5;                 // stiffer as he lands: it stops with him, not after him
    Cam.stiff = Math.max(0, Cam.stiff - 26 * dt);
    Cam.drop -= Cam.drop * Math.min(1, 6 * dt);
    Cam.gy = feet; ref = feet + Cam.drop; w = (P.onWall ? 5 : 6.5) + Cam.stiff;
  } else if (feet > ref0) {
    // Below the last thing he stood on: down with him, and looking further down.
    var k = Math.max(0, P.vy) / TUNE.maxFall;
    Cam.drop += (CAM_DROP * TS * k * k - Cam.drop) * Math.min(1, 7 * dt);
    ref = feet + Cam.drop; vy = P.vy; w = 11;
  } else {
    ref = Math.min(ref0, feet + CAM_BAND * TS); w = 8;
    if (ref < ref0) vy = P.vy;
  }
  Cam.air = air;
  ty = clampCamY(ref - line);
  if (ty !== ref - line) vy = 0;
  if (P.lost) {                                  // nothing down there: the picture stays with the road and he drops out of it
    var deep = Math.max(Cam.y, P.footY + FALL_SEEN * TS - view.h);
    if (ty > deep) { ty = deep; vy = 0; }
  }
  w *= 0.35 + 0.65 * Cam.soft;
  Cam.vy += (w * w * (ty - Cam.y) + 2 * w * (vy - Cam.vy)) * dt;
  Cam.y += Cam.vy * dt;
  // Whatever a zone asks for, he stays in the picture.
  if (Stage.phase === ST_PLAY && feet < World.py && !P.lost) {
    var hi = P.y - TS * 1.6, lo = feet + TS - view.h;
    if (Cam.y > hi) { Cam.y = hi; Cam.vy = Math.min(Cam.vy, 0); }
    if (Cam.y < lo) { Cam.y = lo; Cam.vy = Math.max(Cam.vy, 0); }
  }
  var cy = clampCamY(Cam.y);
  if (cy !== Cam.y) { Cam.y = cy; Cam.vy = 0; }
}

// --- Particles: a fixed pool, never allocated after boot -------------------
// The bursts themselves are in feel.js (fxDust, fxSpark, fxPaper and so on),
// which every simulation file may call. puff() is the first one, kept as it was.

var PART_MAX = 256;
var Parts = { n: 0, a: [] };
(function () {
  for (var i = 0; i < PART_MAX; i++)
    Parts.a.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, r: 1, c: '#cdd9e8', k: 0, g: 0, d: 1, s: 0 });
})();

function partAdd(k, x, y, vx, vy, life, r, col, g, drag) {
  if (Parts.n >= PART_MAX) return null;
  var p = Parts.a[Parts.n++];
  p.k = k; p.x = x; p.y = y; p.vx = vx; p.vy = vy;
  p.life = p.max = life; p.r = r; p.c = col; p.g = g; p.d = drag;
  p.s = Math.random() * 6.283;
  return p;
}

function puff(x, y, vx, vy, n, col) {
  var u = TS / 16;                        // spreads and grain sizes were authored at TS = 16
  for (var i = 0; i < n && Parts.n < PART_MAX; i++)
    partAdd(0, x, y, vx + (Math.random() - 0.5) * 46 * u, vy + (Math.random() - 0.5) * 34 * u,
            0.22 + Math.random() * 0.24, (1 + (Math.random() * 1.6 | 0)) * u, col || PAL.dust, 260 * u, 0.94);
}

function partsStep(dt) {
  for (var i = 0; i < Parts.n; i++) {
    var p = Parts.a[i];
    p.life -= dt;
    if (p.life <= 0) {
      var last = Parts.a[--Parts.n];
      Parts.a[Parts.n] = p; Parts.a[i] = last; i--;
      continue;
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += p.g * dt; p.vx *= p.d;
    if (p.k === 2) {                      // paper: it catches the air and slides about
      p.s += 9 * dt; p.x += Math.sin(p.s) * 46 * dt;
      if (p.vy > 95) p.vy = 95;
    } else if (p.k === 8) {
      p.s += p.w * dt;                    // a piece of a block: it falls out of the picture, past everything
    } else if (p.k === 5 && p.vy > 0 && isBlocking(tileAt(Math.floor(p.x / TS), Math.floor(p.y / TS)))) {
      p.y = Math.floor(p.y / TS) * TS - 1; p.vy *= -0.36; p.vx *= 0.6;
    }
  }
}

function drainFx() {
  if (Duo.on && !Duo.each) { duoEach(drainFx); return; }
  var mid = P.x + P.w * 0.5, u = TS / 16;   // launch speeds were authored at TS = 16
  if (P.fxLand) { feelLand(P.impact); P.fxLand = 0; }
  if (P.fxJump) { feelJump(P.fxJump === 2); P.fxJump = 0; }
  if (P.fxWall) {
    fxCloud(P.vx > 0 ? P.x : P.x + P.w, P.y + P.h * 0.8, P.vx > 0 ? 1 : -1, 2);
    fxDust(P.vx > 0 ? P.x : P.x + P.w, P.y + P.h * 0.7, P.vx > 0 ? 1 : -1, 5);
    Feel.sqV = -1.6; P.fxWall = 0;
  }
  if (P.fxHurt) {
    puff(mid, P.y + P.h * 0.5, 0, -60 * u, 6, PAL.spike);
    fxPaper(mid, P.y + P.h * 0.4, P.vx > 0 ? 1 : -1, 5);
    feelHit(0.5, mid, P.y + P.h * 0.4);
    P.fxHurt = 0;
  }
  if (P.fxToss) { puff(mid + P.aimX * P.w, P.y + P.h * 0.35, 0, 0, 2, PAL.mail); P.fxToss = 0; }
  feelFeet();
}

// --- Drawing ---------------------------------------------------------------

var skyGrad = null, skyH = 0;

function drawSky() {
  if (!skyGrad || skyH !== view.h) {
    skyGrad = bx.createLinearGradient(0, 0, 0, view.h);
    skyGrad.addColorStop(0, PAL.sky0);
    skyGrad.addColorStop(1, PAL.sky1);
    skyH = view.h;
  }
  bx.fillStyle = skyGrad;
  bx.fillRect(0, 0, view.w, view.h);
}

// Two parallax bands of blocky shapes. They exist so motion is legible: a
// runway with nothing behind it makes any top speed feel like the same speed.
// The painted far layer, when there is one. It is 1024 px wide and wraps, so it
// draws as however many copies the view needs — at a quarter parallax across a
// 320-tile level that is two to three repeats, which is why it had to be
// seamless rather than merely wide.
//
// Returns false when the sheet is not there and drawParallax falls through to
// its rectangles, the same seam the tiles and the characters use.
function farPainted(cx, cy) {
  // WHICH far layer is the LEVEL's business, not the renderer's. World.background
  // is an id out of the one registry in sprites.js and bgFarClip resolves it to
  // a clip; an id this build has never heard of falls back to the city, and a
  // background whose SHEET is not painted yet fails exactly the way a missing
  // sheet has always failed here — drawParallax draws its rectangles instead.
  var now = looksNow().def, name = bgFarClip(now && now.old ? now.old : World.background);
  var c = SPR.clips[name];
  if (!c || !sprHas(name)) return false;
  var sheet = SPR.sheets[c.file];
  var f = cx * 0.25;
  // Sat so its horizon lands a little above the middle of the view, and drifting
  // only slightly with the camera: a distant thing that tracks vertical motion
  // one for one stops reading as distant.
  var top = Math.round(view.h * 0.62 - c.h + cy * 0.06);
  var x0 = -(((Math.round(f) % c.w) + c.w) % c.w);
  for (var x = x0; x < view.w; x += c.w)
    bx.drawImage(sprTinted(sheet, SPR.tint), c.x, c.y, c.w, c.h, x, top, c.w, c.h);
  return true;
}

function drawParallax(cx, cy) {
  var i, x, hgt;
  if (farPainted(cx, cy)) return;
  bx.fillStyle = PAL.far;
  var f = cx * 0.25, base = view.h - 104 + (cy * 0.06);
  for (i = -1; i < 16; i++) {
    x = Math.floor(i * 148 - (f % 148));
    hgt = 60 + ((i * 37) % 5) * 22;
    bx.fillRect(x, Math.floor(base - hgt), 104, hgt + 180);
  }
  bx.fillStyle = PAL.near;
  var n = cx * 0.5; base = view.h - 52 + (cy * 0.12);
  for (i = -1; i < 20; i++) {
    x = Math.floor(i * 106 - (n % 106));
    hgt = 36 + ((i * 29) % 4) * 18;
    bx.fillRect(x, Math.floor(base - hgt), 74, hgt + 180);
  }
}

// Painted tiles, when there are any. Returns false for anything it cannot draw,
// and drawTiles falls through to the rectangles for that one tile — the same
// per-clip seam the characters use, so a half-finished tile sheet still plays.
//
// Which clip a tile gets comes from two things and no others (ruling 42,
// 0.9.0): WHAT IT IS MADE OF — World.mat, World.pstyle or World.bstyle, one per
// tile — and WHAT IS NEXT TO IT. Not its height, not what it is connected to.
// See world.js.
//
// A material's FACE: what it looks like with nothing solid on top of it. For a
// paving that is the paving; for brick it is brick; for cement it is the soffit
// you see from underneath, which is the only face a ceiling ever shows. Indexed
// by SURF_*, and the last two are the tiles brick and ceiling were before they
// were materials — no new art.
// TILE_SURF_CLIP lives in js/looks.js, filled by surfKind().

// What a solid tile is made of. A World built before World.mat existed has
// none, and reads as street, which is what SURF_STREET = 0 has always meant.
function matAt(tx, ty) {
  return World.mat ? World.mat[wIdx(tx, ty)] | 0 : SURF_STREET;
}

// Is the tile next to this one SOLID — the thing that covers a face? Only
// SOLID. A crate, a ledge and spikes all leave the face underneath them on
// show: that is the fix ruling 42 asked for ("if a block or box or crate are
// placed on top of pavers the paver becomes dirt instead"). The edges answer
// as tileAt does: the sides and the top of the world are solid, the bottom open.
function solidAt(tx, ty) { return tileAt(tx, ty) === SOLID && !gateAt(tx, ty); }

// WHAT A ONE-WAY LEDGE IS BUILT OF, by the ledge's own style (per tile since
// 0.9.0, so two ledges in one column can differ).
//
// PLAT_WOOD KEEPS `tile.oneway`, and that is on purpose: tile.oneway is on
// tiles.png, which is PAINTED and in the game today. Pointing wood at a new
// `plat.wood` on a sheet nobody has drawn yet would have taken the game's
// existing planks away and replaced them with rectangles until Yori delivered —
// the opposite of "add variety without repainting anything". The city's
// background keeps the plain `bg.far` name for the same reason. Only the two
// NEW styles need new art.
// PLAT_CLIP lives in js/looks.js, filled by platKind().

function platStyleAt(tx, ty) {
  return World.pstyle ? World.pstyle[wIdx(tx, ty)] | 0 : PLAT_WOOD;
}

function platClipFor(tx, ty) {
  return PLAT_CLIP[platStyleAt(tx, ty)] || 'tile.oneway';
}

// Which end of a ledge this tile is, for a style that has painted ends: 0 left,
// 1 right, 2 alone, -1 the middle. A ledge that runs into a wall has no end there.
function platEnd(tx, ty) {
  var l = platRunsOn(tx - 1, ty), r = platRunsOn(tx + 1, ty);
  return l ? (r ? -1 : 1) : (r ? 0 : 2);
}
function platRunsOn(tx, ty) { var v = tileAt(tx, ty); return v === ONEWAY || v === SOLID; }

// WHAT A BREAKABLE BLOCK IS MADE OF, by the tile's block style (2026-09-24).
// Indexed by BLOCK_*, one row of blocks.png each.
//
// A CRATE THAT IS NOT PAINTED YET IS `tile.break`, the block in the game today,
// and that is the PLAT_WOOD decision again: tile.break is on tiles.png, painted
// and cracking in its three states right now. Keying crates straight to an
// undrawn block.crate would have swapped level 1's blocks for rectangles until
// Yori delivered. The moment block.crate IS painted it wins, with no edit.
// BLOCK_CLIP lives in js/looks.js, filled by blockKind().

function blockStyleAt(tx, ty) {
  return World.bstyle ? World.bstyle[wIdx(tx, ty)] | 0 : 0;
}

function blockClipFor(tx, ty) {
  var k = blockStyleAt(tx, ty);
  var clip = BLOCK_CLIP[k] || BLOCK_CLIP[BLOCK_CRATE];
  if (clip === BLOCK_CLIP[BLOCK_CRATE] && !sprHas(clip)) return 'tile.break';
  return clip;
}

// Which variant of a styled block, by POSITION: fixed per tile so it never
// boils, and different from both its neighbours in a row and the one above it,
// so a row of four crates is four different crates. Not tileVariant(): that
// one is weighted towards a plain frame on purpose, and "four identical
// crates" is exactly what a weighting towards one frame produces.
function blockVariant(tx, ty, n) {
  if (n <= 1) return 0;
  return ((tx + 2 * ty) % n + n) % n;
}

function tileClipFor(tx, ty, v) {
  if (v === BREAK) return blockClipFor(tx, ty);
  if (v === ONEWAY) return platClipFor(tx, ty);
  if (v === HAZARD) return 'tile.hazard';
  if (v !== SOLID) return null;
  var k = matAt(tx, ty);
  var d = SURF_DEF[k], face = TILE_SURF_CLIP[k] || 'tile.street';
  if (!d) return face;
  // BRICK is brick all the way through: a wall looks the same from every side.
  if (d.face === 'all') return face;
  // A CEILING (cement) shows its face from below, and the mass above it is
  // brick. One row of it, however deep the slab goes.
  if (d.face === 'below') return solidAt(tx, ty + 1) ? (d.under || 'tile.brick') : face;
  // A PAVING shows its face wherever nothing solid covers it — under open air,
  // a crate, a ledge or spikes alike — and earth where something does. So a
  // street can float, sit on brick, or be stacked three deep in one column, and
  // each one is the street it was painted as.
  if (!solidAt(tx, ty - 1)) return face;
  if (d.sub && !solidAt(tx, ty - 2)) return d.sub;
  return d.under || 'tile.dirt';
}

// Which VARIANT. Fixed per tile position, never random per frame, or the road
// would boil. A cheap integer hash of the coordinates: the same tile is the
// same variant every frame and for the whole run, but neighbours differ.
// TILE_PLAIN, how often each clip shows its plain frame, is in js/looks.js.

function tileVariant(tx, ty, n, name) {
  if (n <= 1) return 0;
  var h = (tx * 73856093) ^ (ty * 19349663);
  h = (h ^ (h >>> 13)) >>> 0;
  // WEIGHTED, not uniform. Frame 0 of every row is the plain one and the rest
  // are features — a drain, a water main, a crack, a dandelion. Split evenly,
  // a third of all the earth in the level was exposed water main, which reads
  // as a plumbing diagram rather than as ground. The plain tile has to be the
  // ground and the features have to be occasional.
  if ((h % 100) < (TILE_PLAIN[name] || 62)) return 0;
  return 1 + ((h >>> 9) % (n - 1));
}

function tilePainted(tx, ty, v, sx, sy) {
  var name = tileClipFor(tx, ty, v);
  if (!name) return false;
  var c = SPR.clips[name];
  if (!c) return false;
  var f;
  if (v === BREAK) {
    var maxHp = Math.max(1, TUNE.blockHp | 0);
    var hp = World.bhp[wIdx(tx, ty)] || maxHp;
    if (name !== 'tile.break') {
      // A STYLED BLOCK: its frames are variants, not damage (see BLOCK_CLIP),
      // so the damage is drawn over it here — the same cracks, at the same two
      // thresholds, as the procedural block. The player still counts the hits.
      if (!sprDraw(bx, name, blockVariant(tx, ty, c.frames), sx + TS * 0.5, sy + TS, false)) return false;
      blockCracks(sx, sy, TS / 16, 1 - hp / maxHp, PAL.blockCrack);
      return true;
    }
    // tile.break: the three states are the damage, not decoration: pick by
    // remaining life so the player can count the hits.
    f = Math.min(c.frames - 1, Math.round((1 - hp / maxHp) * (c.frames - 1)));
  } else if (v === HAZARD) {
    f = Math.floor(Level.time * 8) % c.frames;          // animated, and shared so a row pulses together
  } else {
    if (v === ONEWAY) {
      var pd = PLAT_DEF[platStyleAt(tx, ty)], end = pd && pd.ends ? platEnd(tx, ty) : -1;
      if (end >= 0 && sprDraw(bx, pd.ends, end, sx + TS * 0.5, sy + TS, false)) return true;
    }
    f = tileVariant(tx, ty, c.frames, name);
  }
  // sprClip defaults a cell origin to (w/2, h), so a tile is placed by its
  // CENTRE-BOTTOM, not its top-left corner.
  if (v === HAZARD && tileAt(tx, ty - 1) === SOLID && tileAt(tx, ty + 1) !== SOLID) {      // under a ceiling it hangs
    bx.save(); bx.translate(sx + TS * 0.5, sy); bx.scale(1, -1); var hung = sprDraw(bx, name, f, 0, 0, false); bx.restore(); return hung;
  }
  if (v !== HAZARD || !SPR.tint) return sprDraw(bx, name, f, sx + TS * 0.5, sy + TS, false);
  // In a dark level what hurts stays as clear as he is.
  var lit = SPR.tint; looksLight('who');
  var drew = sprDraw(bx, name, f, sx + TS * 0.5, sy + TS, false);
  SPR.tint = lit;
  return drew;
}

// --- placeholders for the kinds that have no art yet ------------------------
//
// Everything below is rectangles, like the rest of this file's fallbacks, and
// every one of them stops being drawn the instant its clip is painted. They are
// not a look: they are three answers to "which of these three did I just
// paint?", which is a question a level author has to be able to answer before
// the art exists or the editor is a set of identical grey stripes.
//
// Each is keyed to the MATERIAL rather than decorated freely — cobble is
// rounded lumps, planks run along the way you walk, stone is big flat slabs —
// so the placeholder and the painted tile will read as the same idea.

// A registered kind with no art yet: its own drawing, or its three colours. The
// kinds older than js/looks.js have neither and use the rectangles below.
function lookFallback(d, tx, ty, sx, sy, open, h) {
  if (!d || (!d.fallback && !d.cols)) return false;
  if (d.fallback) { d.fallback(bx, sx, sy, tx, ty, open); return true; }
  bx.fillStyle = d.cols[1] || d.cols[0]; bx.fillRect(sx, sy, TS, h);
  if (open) { bx.fillStyle = d.cols[0]; bx.fillRect(sx, sy, TS, Math.min(8, h >> 1)); }
  bx.fillStyle = d.cols[2] || d.cols[0];
  if (open) bx.fillRect(sx, sy + Math.min(8, h >> 1), TS, 2);
  if (h === TS) bx.fillRect(sx + ((tx * 11 + ty * 7) % 24), sy + 14 + ((tx * 5 + ty * 13) % 12), 6, 2);
  return true;
}

function surfFallback(tx, ty, sx, sy, u) {
  var k = matAt(tx, ty);                             // the tile's own material, not its column's (0.9.0)
  var i;
  if (k === SURF_COBBLE) {
    bx.fillStyle = PAL.cobbleTop;
    bx.fillRect(sx, sy, TS, 3 * u);
    bx.fillStyle = PAL.cobbleJoint;
    // Four setts across a tile, and the joints alternate by row so a run of
    // them does not stripe.
    for (i = 0; i < 4; i++) bx.fillRect(sx + i * 4 * u + ((tx & 1) ? 2 * u : 0), sy, 1 * u, 3 * u);
  } else if (k === SURF_PLANKS) {
    bx.fillStyle = PAL.planksTop;
    bx.fillRect(sx, sy, TS, 3 * u);
    bx.fillStyle = PAL.planksJoint;
    bx.fillRect(sx, sy + 1 * u, TS, 1 * u);          // the boards run ALONG the walk
    if (!(tx % 3)) bx.fillRect(sx, sy, 1 * u, 3 * u); // a butt joint every third tile
  } else if (k === SURF_STONE) {
    bx.fillStyle = PAL.stoneTop;
    bx.fillRect(sx, sy, TS, 3 * u);
    bx.fillStyle = PAL.stoneJoint;
    if (!(tx & 1)) bx.fillRect(sx, sy, 1 * u, 3 * u); // big slabs: one joint every two tiles
  } else if (k === SURF_MOSS) {
    bx.fillStyle = PAL.moss;
    bx.fillRect(sx, sy, TS, 3 * u);
    bx.fillStyle = PAL.mossDark;                     // tufts, a different pair per tile
    bx.fillRect(sx + ((tx * 5) % 7) * u, sy + 1 * u, 2 * u, 1 * u);
    bx.fillRect(sx + (8 + (tx * 3) % 6) * u, sy + 2 * u, 2 * u, 1 * u);
  } else if (k === SURF_MUD) {
    bx.fillStyle = PAL.mud;
    bx.fillRect(sx, sy, TS, 3 * u);
    bx.fillStyle = PAL.mudDark;
    bx.fillRect(sx, sy + 2 * u, TS, 1 * u);
    bx.fillStyle = PAL.mudShine;                     // wet: a glint that wanders
    bx.fillRect(sx + ((tx * 5) % 11) * u, sy, 4 * u, 1 * u);
  } else if (k === SURF_SANDSTONE) {
    bx.fillStyle = PAL.sand;
    bx.fillRect(sx, sy, TS, 3 * u);
    bx.fillStyle = PAL.sandLine;
    bx.fillRect(sx, sy + 1 * u, TS, 1 * u);          // the bedding runs along
    bx.fillStyle = PAL.sandJoint;
    if (!(tx % 3)) bx.fillRect(sx + 5 * u, sy, 1 * u, 3 * u); // blocks: a joint every third tile, off the edge
  }
}

function platFallback(tx, ty, sx, sy, u) {
  var k = platStyleAt(tx, ty);                       // the ledge's own style (0.9.0)
  var i;
  if (k === PLAT_GRATE) {
    // Open metal: you can see through it, so it is slotted rather than solid.
    bx.fillStyle = PAL.grate;
    bx.fillRect(sx, sy, TS, 4 * u);
    bx.fillStyle = PAL.grateTop;
    bx.fillRect(sx, sy, TS, 1 * u);
    bx.fillStyle = PAL.grateSlot;
    for (i = 0; i < 4; i++) bx.fillRect(sx + 1 * u + i * 4 * u, sy + 1 * u, 2 * u, 3 * u);
  } else if (k === PLAT_STONE) {
    // A slab: thicker than a plank, and heavier underneath than on top.
    bx.fillStyle = PAL.platStone;
    bx.fillRect(sx, sy, TS, 6 * u);
    bx.fillStyle = PAL.platStoneTop;
    bx.fillRect(sx, sy, TS, 2 * u);
    bx.fillStyle = PAL.platStoneDark;
    bx.fillRect(sx, sy + 5 * u, TS, 1 * u);
  } else if (k === PLAT_LOG) {
    // Round and barked: a lit top, a line of bark, and a knot now and then.
    bx.fillStyle = PAL.log;
    bx.fillRect(sx, sy, TS, 5 * u);
    bx.fillStyle = PAL.logTop;
    bx.fillRect(sx, sy, TS, 1 * u);
    bx.fillStyle = PAL.logBark;
    bx.fillRect(sx, sy + 3 * u, TS, 1 * u);
    if (!(tx % 4)) bx.fillRect(sx + 6 * u, sy + 1 * u, 3 * u, 2 * u);
  } else if (k === PLAT_VINE) {
    // The thinnest ledge: a green line you can land on, leaves hanging off it.
    bx.fillStyle = PAL.vine;
    bx.fillRect(sx, sy, TS, 2 * u);
    bx.fillStyle = PAL.vineTop;
    bx.fillRect(sx, sy, TS, 1 * u);
    bx.fillStyle = PAL.vineLeaf;
    bx.fillRect(sx + ((tx & 1) ? 3 : 9) * u, sy + 2 * u, 2 * u, 3 * u);
    bx.fillRect(sx + ((tx & 1) ? 11 : 2) * u, sy + 2 * u, 2 * u, 2 * u);
  } else if (k === PLAT_SCAFFOLD) {
    // A site board on a steel tube, a clamp where each length meets the next.
    bx.fillStyle = PAL.scafBoard;
    bx.fillRect(sx, sy, TS, 2 * u);
    bx.fillStyle = PAL.scafTube;
    bx.fillRect(sx, sy + 3 * u, TS, 2 * u);
    bx.fillStyle = PAL.scafTubeTop;
    bx.fillRect(sx, sy + 3 * u, TS, 1 * u);
    bx.fillStyle = PAL.scafClamp;
    bx.fillRect(sx, sy + 2 * u, 2 * u, 4 * u);
  } else {
    bx.fillStyle = PAL.oneway;                       // PLAT_WOOD: today's plank, unchanged
    bx.fillRect(sx, sy, TS, 5 * u);
    bx.fillStyle = PAL.onewayTop;
    bx.fillRect(sx, sy, TS, 2 * u);
  }
}

// The damage on a block, drawn the same way whatever the block is made of: a
// first crack past a fifth of its life, falling apart past a little over half.
// These are the rectangles the procedural brick always drew, lifted out so a
// barrel, a steel box and a painted variant crack exactly where a brick does.
function blockCracks(sx, sy, u, gone, colour) {
  bx.fillStyle = colour;
  if (gone > 0.2) {                         // first crack
    bx.fillRect(sx + 2 * u, sy + 2 * u, 1 * u, 4 * u);
    bx.fillRect(sx + 3 * u, sy + 5 * u, 1 * u, 3 * u);
    bx.fillRect(sx + 11 * u, sy + 9 * u, 1 * u, 5 * u);
  }
  if (gone > 0.55) {                        // falling apart
    bx.fillRect(sx + 9 * u, sy + 1 * u, 1 * u, 6 * u);
    bx.fillRect(sx + 5 * u, sy + 10 * u, 4 * u, 1 * u);
    bx.fillRect(sx + 13 * u, sy + 3 * u, 1 * u, 4 * u);
    bx.fillStyle = 'rgba(0,0,0,0.28)';
    bx.fillRect(sx, sy, TS, TS);
  }
}

// Barrel, steel box and basket before blocks.png lands. Each is keyed to the
// thing it is — hoops, rivets, a weave — so the placeholder and the painted
// block read as the same idea. The crate has none: it is the brick below, the
// block the game has always drawn.
function blockFallback(k, tx, ty, sx, sy, u) {
  var i, j;
  if (k === BLOCK_BARREL) {
    bx.fillStyle = PAL.barrel;
    bx.fillRect(sx + 1 * u, sy, 14 * u, TS);
    bx.fillStyle = PAL.barrelDark;                   // the curve, and the staves
    bx.fillRect(sx + 1 * u, sy, 2 * u, TS);
    bx.fillRect(sx + 13 * u, sy, 2 * u, TS);
    bx.fillRect(sx + 6 * u, sy, 1 * u, TS);
    bx.fillRect(sx + 10 * u, sy, 1 * u, TS);
    bx.fillStyle = PAL.barrelRim;
    bx.fillRect(sx + 1 * u, sy, 14 * u, 1 * u);
    bx.fillStyle = PAL.barrelHoop;
    bx.fillRect(sx, sy + 3 * u, TS, 2 * u);
    bx.fillRect(sx, sy + 11 * u, TS, 2 * u);
  } else if (k === BLOCK_METAL) {
    bx.fillStyle = PAL.steel;
    bx.fillRect(sx, sy, TS, TS);
    bx.fillStyle = PAL.steelHi;                      // bevel: lit top and left
    bx.fillRect(sx, sy, TS, 1 * u);
    bx.fillRect(sx, sy, 1 * u, TS);
    bx.fillStyle = PAL.steelLo;                      // and a dark bottom and right: a box, not wall
    bx.fillRect(sx, sy + 15 * u, TS, 1 * u);
    bx.fillRect(sx + 15 * u, sy, 1 * u, TS);
    bx.fillStyle = PAL.steelRivet;
    bx.fillRect(sx + 2 * u, sy + 2 * u, 1 * u, 1 * u);
    bx.fillRect(sx + 13 * u, sy + 2 * u, 1 * u, 1 * u);
    bx.fillRect(sx + 2 * u, sy + 13 * u, 1 * u, 1 * u);
    bx.fillRect(sx + 13 * u, sy + 13 * u, 1 * u, 1 * u);
  } else {                                           // BLOCK_BASKET
    bx.fillStyle = PAL.wicker;
    bx.fillRect(sx, sy, TS, TS);
    bx.fillStyle = PAL.wickerDark;                   // the weave: over one, under one
    for (j = 0; j < 7; j++)
      for (i = 0; i < 8; i++)
        if ((i + j) & 1) bx.fillRect(sx + i * 2 * u, sy + 2 * u + j * 2 * u, 2 * u, 2 * u);
    bx.fillStyle = PAL.wickerRim;
    bx.fillRect(sx, sy, TS, 2 * u);
  }
}

function drawTiles(cx, cy) {
  var x0 = Math.max(0, Math.floor(cx / TS));
  var x1 = Math.min(World.w - 1, Math.ceil((cx + view.w) / TS));
  var y0 = Math.max(0, Math.floor(cy / TS));
  var y1 = Math.min(World.h - 1 + camUnder() / TS, Math.ceil((cy + view.h) / TS));
  if (drawTilesKept(cx, cy, x0, y0, x1, y1)) paintTiles(cx, cy, x0, y0, x1, y1, 2);
  else paintTiles(cx, cy, x0, y0, x1, y1, 0);
}

// What holds a ledge up from above (platKind's `hung`: [light, dark]): a thin chain from each free end up to the first thing over it, or out of the picture.
function ledgeChain(d, x, tx, ty, cy) {
  var t = ty - 1, y = ty * TS - cy + 2, v;
  while (t >= 0 && (v = tileAt(tx, t)) !== SOLID && v !== ONEWAY) t--;
  var top = t < 0 ? -8 : Math.max(-8, (t + (v === ONEWAY ? 0.5 : 1)) * TS - cy);
  if (y < top + 8 || top > view.h) return;
  lookChain(x + 2, top, y, looksMix(d.hung[0], '#707890', 0.5), looksMix(d.hung[1], '#707890', 0.45), t >= 0);
}

// What holds a ledge up, for a kind that asks for it (platKind's `posts`): a pole under each free end, down to the first thing
// that stands there, and off the picture over a hole. An end that runs into a wall is held by the wall.
function drawLedgePosts(cx, cy) {
  var x0 = Math.max(0, Math.floor(cx / TS)), x1 = Math.min(World.w - 1, Math.ceil((cx + view.w) / TS)), low = Math.min(World.h - 1, Math.ceil((cy + view.h) / TS));
  for (var tx = x0; tx <= x1; tx++) for (var ty = 0; ty < World.h; ty++) {
    if (tileAt(tx, ty) !== ONEWAY) continue;
    var d = PLAT_DEF[platStyleAt(tx, ty)], l = tileAt(tx - 1, ty), r = tileAt(tx + 1, ty);
    if (d && d.hung && ((l !== ONEWAY && l !== SOLID) || (r !== ONEWAY && r !== SOLID))) ledgeChain(d, tx * TS - cx + (l !== ONEWAY && l !== SOLID ? 10 : TS - 14), tx, ty, cy);
    if (!d || !d.posts || !((l !== ONEWAY && l !== SOLID) || (r !== ONEWAY && r !== SOLID))) continue;
    var b = ty + 1, v;
    while (b <= low && (v = tileAt(tx, b)) !== SOLID && v !== ONEWAY) b++;
    var x = tx * TS - cx + (l !== ONEWAY ? 8 : TS - 14), y = ty * TS - cy + 8, h = b * TS - cy - y;
    if (h < TS || y + h < 0) continue;
    lookPole(x + 3, y, y + h, d.posts[0], d.posts[1], LEGS_AIR[String(d.id).slice(0, 3)] || '#606c80');
  }
}

// part 0: every tile, straight to the screen (the editor). The game keeps the
// street painted (drawTilesKept, js/looks.js): part 1 is what goes into the kept
// pieces, all but the animated spikes, and part 2 is the spikes.
function paintTiles(cx, cy, x0, y0, x1, y1, part) {
  var u = TS / 16;               // art unit: every tile detail below was authored at TS = 16
  if (part !== 2) drawLegs(cx, cy, x0, y0, x1, y1);              // what holds the hanging ground up (js/looks.js)

  for (var row = y0; row <= y1; row++) {
    var ty = Math.min(row, World.h - 1);        // below the level, the last row goes on down
    for (var tx = x0; tx <= x1; tx++) {
      var v = World.t[wIdx(tx, ty)];
      if (v === EMPTY || v === SHUT || (row !== ty && v !== SOLID)) continue;
      if (part && (v === HAZARD) !== (part === 2)) continue;
      if (v === SOLID && gateAt(tx, ty)) continue;                   // the door of a boss's room: drawGate
      var sx = tx * TS - cx, sy = row * TS - cy;

      if (tilePainted(tx, ty, v, sx, sy)) continue;

      if (v === SOLID) {
        var sd = SURF_DEF[matAt(tx, ty)];
        if (lookFallback(sd, tx, ty, sx, sy, sd && (sd.face === 'all' || !solidAt(tx, ty + (sd.face === 'below' ? 1 : -1))), TS)) continue;
        bx.fillStyle = PAL.rock;
        bx.fillRect(sx, sy, TS, TS);
        if (tileAt(tx, ty - 1) !== SOLID) {
          bx.fillStyle = PAL.rockTop;
          bx.fillRect(sx, sy, TS, 3 * u);
          // THE THREE NEW PAVINGS GET THEIR OWN PLACEHOLDER, and the five older
          // ones deliberately do not. Before 2026-09-23 every surface fell back
          // to the same grey top face and that was fine, because tiles.png is
          // painted and nobody sees it. Cobble, planks and stone have no sheet
          // yet, so without this they would be three names for one grey stripe
          // in the editor and a level author could not tell what he had
          // painted. Touching the older five would have changed a look that is
          // already agreed for nothing.
          //
          // Only a PAVING wears one (0.9.0): brick and cement are masonry, and
          // before materials were per tile a brick ledge in a cobbled column
          // came out cobbled here.
          var mk = matAt(tx, ty);
          if (mk !== SURF_BRICK && mk !== SURF_CEMENT) surfFallback(tx, ty, sx, sy, u);
        }
        // One dark line on the inside edges reads as depth for two fills.
        bx.fillStyle = PAL.rockDark;
        if (tileAt(tx - 1, ty) !== SOLID) bx.fillRect(sx, sy + 3 * u, 1 * u, TS - 3 * u);
        if (tileAt(tx + 1, ty) !== SOLID) bx.fillRect(sx + TS - 1 * u, sy + 3 * u, 1 * u, TS - 3 * u);
      } else if (v === ONEWAY) {
        if (!lookFallback(PLAT_DEF[platStyleAt(tx, ty)], tx, ty, sx, sy, true, 10)) platFallback(tx, ty, sx, sy, u);
      } else if (v === BREAK) {
        var maxHp = Math.max(1, TUNE.blockHp | 0);
        var left = World.bhp[wIdx(tx, ty)] || maxHp;
        var gone = 1 - left / maxHp;
        var bk = blockStyleAt(tx, ty);
        if (bk !== BLOCK_CRATE && BLOCK_CLIP[bk]) {
          if (!lookFallback(BLOCK_DEF[bk], tx, ty, sx, sy, true, TS)) blockFallback(bk, tx, ty, sx, sy, u);
          blockCracks(sx, sy, u, gone, PAL.blockCrack);
        } else {
          // BLOCK_CRATE: the brick this block has always been, pixel for pixel.
          bx.fillStyle = PAL.brick;
          bx.fillRect(sx, sy, TS, TS);
          bx.fillStyle = PAL.brickTop;
          bx.fillRect(sx, sy, TS, 2 * u);
          bx.fillStyle = PAL.brickDark;
          bx.fillRect(sx, sy + 7 * u, TS, 1 * u);          // mortar
          bx.fillRect(sx + 7 * u, sy, 1 * u, 7 * u);
          bx.fillRect(sx + 3 * u, sy + 8 * u, 1 * u, TS - 8 * u);
          blockCracks(sx, sy, u, gone, PAL.brickDark);
        }
      } else if (v === HAZARD) {
        bx.fillStyle = PAL.spikeDark;
        bx.fillRect(sx, sy + TS - 4 * u, TS, 4 * u);
        bx.fillStyle = PAL.spike;
        for (var s = 0; s < 4; s++) {            // 4 is a COUNT; the stride is a LENGTH
          var px = sx + s * 4 * u;
          bx.fillRect(px + 1 * u, sy + 6 * u, 2 * u, TS - 6 * u);
          bx.fillRect(px + 1 * u, sy + 3 * u, 2 * u, 3 * u);
        }
      }
    }
  }
  if (part !== 2) drawTileEdges(cx, cy, x0, y0, x1, y1);
}

// A disc in rows of four pixels, with a hole of radius `hole` in it and a darker rim.
function drawBall(x, y, r, hole, col, rim) {
  for (var k = 0; k < 2; k++) {
    var R = k ? r * 0.8 : r, H = k ? hole * 1.12 : hole;
    if (H >= R) break;
    bx.fillStyle = k ? col : rim;
    for (var dy = -Math.floor(R / 4) * 4; dy < R; dy += 4) {
      var o = Math.round(Math.sqrt(Math.max(0, R * R - dy * dy)) / 4) * 4;
      var i = Math.abs(dy) < H ? Math.round(Math.sqrt(H * H - dy * dy) / 4) * 4 : 0;
      if (!i) bx.fillRect(x - o, y + dy, o * 2, 4);
      else if (o > i) { bx.fillRect(x - o, y + dy, o - i, 4); bx.fillRect(x + i, y + dy, o - i, 4); }
    }
  }
}

function drawParts(cx, cy) {
  for (var i = 0; i < Parts.n; i++) {
    var p = Parts.a[i], a = p.life / p.max, r = p.r, x, y, q, h;
    if (a > 1 && p.k) continue;                 // has not gone off yet
    x = Math.round(p.x - cx); y = Math.round(p.y - cy);
    bx.fillStyle = p.c;
    switch (p.k) {
      case 1:                                   // spark: a streak along its own path, white hot at first
        if (a > 0.7) bx.fillStyle = '#ffffff';
        for (q = 0; q < 3; q++)
          bx.fillRect(Math.round(x - p.vx * 0.012 * q), Math.round(y - p.vy * 0.012 * q), r, r);
        break;
      case 2:                                   // paper: seen flat, edge on, flat again, with a shaded back
        h = Math.sin(p.s * 1.7);
        q = Math.max(1, Math.round(Math.abs(h) * r));
        if (a < 0.25) bx.globalAlpha = a * 4;
        if (h < 0) bx.fillStyle = PAL.mailFlap;
        bx.fillRect(x - r, y - (q >> 1), r * 2, q);
        break;
      case 3:                                   // cloud: swells, then thins out from under itself
        q = Math.max(2, Math.round(r * (0.7 + 0.9 * (1 - a))));
        bx.globalAlpha = a > 0.5 ? 0.85 : a * 1.7;
        bx.fillRect(x - q, y - (q >> 1) - 1, q * 2, q + 1);
        bx.fillRect(x - (q >> 1) - 1, y - q, q + 2, q * 2 - 1);
        break;
      case 4:                                   // star: four points, closing
        q = Math.max(1, Math.round(r * (a > 0.75 ? (1 - a) * 4 : a * 1.3)));
        bx.fillRect(x - q, y - 1, q * 2 + 1, 2);
        bx.fillRect(x - 1, y - q, 2, q * 2 + 1);
        bx.fillRect(x - 2, y - 2, 4, 4);
        break;
      case 5:                                   // chip: a lump with a lit top
        if (a < 0.25) bx.globalAlpha = a * 4;
        bx.fillRect(x, y, r, r);
        bx.fillStyle = 'rgba(255,255,255,0.28)';
        bx.fillRect(x, y, r, 1);
        break;
      case 6:                                   // ring: opens fast and slows, thins as it goes
        q = r * (1 - a * a);
        bx.globalAlpha = Math.min(1, a * 1.6);
        h = Math.max(2, Math.round(7 * a));
        for (var n = 0; n < 28; n++)
          bx.fillRect(Math.round(x + Math.cos(n * 0.2244) * q - h * 0.5), Math.round(y + Math.sin(n * 0.2244) * q - h * 0.5), h, h);
        break;
      case 7:                                   // fireball: white, then hot, then a hole eaten out of the middle
        drawBall(x, y, r * (a > 0.8 ? 0.8 : 1), a > 0.62 ? 0 : r * (1 - a / 0.62), a > 0.8 ? '#ffffff' : a > 0.45 ? '#ffe9a8' : p.c, p.c);
        break;
      case 8:
        if (a < 0.2) bx.globalAlpha = a * 5;
        drawPiece(p, x, y);
        break;
      default:
        bx.globalAlpha = a > 1 ? 1 : a;
        bx.fillRect(x, y, r, r);
    }
    bx.globalAlpha = 1;
  }
}

// One quarter (p.r, 0 to 3) of a block's own cell, turned in quarter turns so
// every pixel stays square, on a dark edge so it reads against anything.
function drawPiece(p, x, y) {
  var c = SPR.clips[p.c], s = c && SPR.sheets[c.file];
  if (!s || s.state !== 1) return;
  var img = SPR.tint ? sprTinted(s, SPR.tint) : s.img, hw = c.w >> 1, hh = c.h >> 1;
  bx.save();
  bx.translate(x, y);
  bx.rotate(Math.round(p.s / (Math.PI / 2)) * Math.PI / 2);
  bx.fillStyle = PAL.outline || '#17120f';
  bx.fillRect(-(hw >> 1) - 1, -(hh >> 1) - 1, hw + 2, hh + 2);
  bx.drawImage(img, c.x + Math.min(p.f, c.frames - 1) * c.w + (p.r & 1 ? hw : 0), c.y + c.row * c.h + (p.r > 1 ? hh : 0), hw, hh, -(hw >> 1), -(hh >> 1), hw, hh);
  bx.restore();
}

// Tumbling mail. Drawn in four axis-aligned phases rather than rotated — a
// rotated fill is antialiased, and antialiasing on a pixel game reads as mud.
function drawToss(cx, cy) {
  var u = TS / 16;                       // the letter was authored at TS = 16
  for (var i = 0; i < Toss.n; i++) {
    var m = Toss.a[i];
    var x = Math.round(m.x - cx), y = Math.round(m.y - cy);
    if ((m.k || m.pass) && drawMail(m, x, y)) continue;
    var ph = ((m.spin / (Math.PI * 0.5)) | 0) & 3;
    // shots.png: every row is centred in a 32 cell, so the floor is 16 below the middle.
    if (sprDraw(bx, 'shot.mail', ph, x, y + 16, false)) continue;
    var w = (ph & 1) ? 4 * u : 9 * u, h = (ph & 1) ? 7 * u : 6 * u;
    bx.fillStyle = PAL.mail;
    bx.fillRect(x - (w >> 1), y - (h >> 1), w, h);
    bx.fillStyle = PAL.mailFlap;
    if (ph & 1) bx.fillRect(x - (w >> 1), y - (h >> 1), w, 2 * u);
    else {
      bx.fillRect(x - (w >> 1), y - (h >> 1), w, 1 * u);
      bx.fillRect(x - 1 * u, y - 1 * u, 3 * u, 2 * u);
    }
  }
}

// Placeholder carrier. Proportions are derived from his height so the drawing
// still reads when the slider moves. Yori draws the real one.
function drawPlayer(cx, cy, alpha) {
  if (feelDying()) { drawDying(cx, cy); return; }
  if (P.inside) return;                                // the thing that has him draws what shows of him
  var x = Math.round(P.prevX + (P.x - P.prevX) * alpha - cx);
  // footDrop: on a slope his feet are drawn on the line under his middle.
  var fy = P.prevY + P.prevDrop;
  var y = Math.round(fy + (P.y + P.footDrop - fy) * alpha - cy);
  var w = P.w, h = P.h, f = P.facing;
  // A kick is drawn the way it flies, though he may already be holding back at the wall.
  if (P.anim && P.anim.clip === 'carrier.wallKick') f = P.vx < 0 ? -1 : 1;

  // Blink through the invincibility window rather than vanishing.
  if (P.invulnT > 0 && !(Powers.cheerT > 0) && (Math.floor(P.invulnT * 18) & 1)) return;

  // The painted version if it exists, the rectangles if it does not. Origin is
  // the middle of the feet so art can be any size without moving the hitbox.
  // Squash and stretch: a pixel or three, about the soles of his feet.
  var sq = Math.max(-5, Math.min(5, Feel.sq)), bent = Math.abs(sq) >= 0.8;
  var trod = P.trodT > 0 ? 1 - (1 - squashShape(P.trodT)) * 0.7 : 1;      // the other one came down on him
  if (Duo.on && P.mateT > 0) y += duoSink();                             // and stands on a head that gives
  if (trod !== 1) bent = true;
  if (bent) {
    bx.save();
    bx.translate(x + w * 0.5, y + h); bx.scale((1 + sq / 58) * (1 + (1 - trod) * 0.7), (1 - sq / 80) * trod); bx.translate(-x - w * 0.5, -y - h);
  }
  if (P.ryeT > 0) drawRye(x, y, w, h, f);
  if (!sprDrawAnim(bx, P.anim, x + w * 0.5, y + h, f < 0, P.pal)) { drawPlayerBody(x, y, w, h, f); drawPlayerAura(x, y, w, h); }
  if (bent) bx.restore();
}

// The rye: he shines. His own outline in gold, breathing, and two sparks going round him. It has to be
// obvious that it is on, and obvious that it is going: at the end it flickers.
var RYE_GOLD = ['#ffd24a', '#ffe88c', '#fffbe0', '#ffe88c'];
function drawRye(x, y, w, h, f) {
  if (P.ryeT < 1.2 && (Math.floor(P.ryeT * 12) & 1)) return;
  var i, j, a = P.ryeT * 5, r = 3 + Math.round(Math.sin(P.ryeT * 14)), old = bx.globalAlpha;
  SPR.flat = RYE_GOLD[Math.floor(P.ryeT * 14) & 3];
  for (j = r; j > 0; j -= 2) {
    bx.globalAlpha = old * (j === r && r > 2 ? 0.5 : 1);
    for (i = 0; i < 8; i++) if (!sprDrawAnim(bx, P.anim, x + w * 0.5 + Math.round(Math.cos(i * 0.7854) * j), y + h + Math.round(Math.sin(i * 0.7854) * j), f < 0)) i = 8;
  }
  SPR.flat = '';
  bx.globalAlpha = old; bx.fillStyle = '#fffbe0';
  for (i = 0; i < 2; i++, a += Math.PI) {
    var sx = Math.round(x + w * 0.5 + Math.cos(a) * (w * 0.5 + 16)), sy = Math.round(y + h * 0.5 + Math.sin(a * 1.3) * h * 0.42);
    bx.fillRect(sx - 1, sy - 5, 2, 10); bx.fillRect(sx - 5, sy - 1, 10, 2); bx.fillRect(sx - 2, sy - 2, 4, 4);
  }
}

// Where he went down, while the simulation waits (feelDeath, feel.js). The clip
// is six frames; it plays over the first two thirds and holds its last picture.
function drawDying(cx, cy) {
  if (Feel.dpit) return;
  var a = Feel.deadOver ? 1 : 1 - Feel.dead / Feel.deadMax;
  var x = Math.round(Feel.dx - cx), y = Math.round(Feel.dy - cy);
  if (!sprDraw(bx, 'carrier.die', Math.min(5, Math.floor(a * 9)), x + Feel.dw * 0.5, y + Feel.dh, Feel.dface < 0, P.pal))
    drawPlayerBody(x, y, Feel.dw, Feel.dh, Feel.dface);
}

// The picture closing to a circle round a point, and opening again. In rows of
// four pixels, so its edge is as chunky as everything else. k: 0 shut, 1 open.
function drawIris(px, py, k) {
  if (k >= 1) return;
  var far = Math.sqrt(Math.max(px, view.w - px) * Math.max(px, view.w - px) + Math.max(py, view.h - py) * Math.max(py, view.h - py));
  var r = far * Math.max(0, k), y, h, half;
  bx.fillStyle = '#0b0e15';
  for (y = 0; y < view.h; y += 4) {
    h = y + 2 - py;
    half = r * r > h * h ? Math.round(Math.sqrt(r * r - h * h) / 4) * 4 : 0;
    if (!half) { bx.fillRect(0, y, view.w, 4); continue; }
    if (px - half > 0) bx.fillRect(0, y, Math.round(px - half), 4);
    if (px + half < view.w) bx.fillRect(Math.round(px + half), y, view.w - Math.round(px + half), 4);
  }
}

// Over everything in the picture: the flash, and the circle.
function drawFeel(cx, cy) {
  if (Feel.flashT > 0) {
    bx.globalAlpha = Feel.flashA * Math.max(0, Feel.flashT / Feel.flashMax);
    bx.fillStyle = Feel.flashC;
    bx.fillRect(0, 0, view.w, view.h);
    bx.globalAlpha = 1;
  }
  if (Feel.dead > 0 && Feel.dead <= IRIS_STEPS) {
    var ex = Math.max(0, Math.min(view.w, Feel.dx + Feel.dw * 0.5 - cx)), ey = Math.max(0, Math.min(view.h - 40, Feel.dy + Feel.dh * 0.6 - cy));
    drawIris(ex, ey, Math.pow((Feel.dead - 1) / IRIS_STEPS, 1.5));
  } else if (Feel.iris > 0)
    drawIris(P.x + P.w * 0.5 - cx, P.y + P.h * 0.5 - cy, Math.pow(1 - Feel.iris / IRIS_STEPS, 1.7));
}

// Whatever must sit OVER whichever body was drawn — the painted one or the
// rectangles. Nothing in here may depend on how the body was made.
function drawPlayerAura(x, y, w, h) {
  var u = TS / 16;                     // outline and pip were authored at TS = 16
  // The rye. It has to be obvious that it is on, and obvious that it is going.
  if (P.ryeT > 0) {
    var warn = P.ryeT < 1.2 && (Math.floor(P.ryeT * 12) & 1);
    bx.globalAlpha = warn ? 0.25 : 0.55 + 0.25 * Math.sin(P.ryeT * 14);
    bx.fillStyle = PAL.itemGlow;
    bx.fillRect(x - 2 * u, y - 2 * u, w + 4 * u, 2 * u);
    bx.fillRect(x - 2 * u, y + h, w + 4 * u, 2 * u);
    bx.fillRect(x - 2 * u, y, 2 * u, h);
    bx.fillRect(x + w, y, 2 * u, h);
    bx.globalAlpha = 1;
  }

  // The aim pip used to be here, and this was the wrong place for it — this
  // function's own rule, two comments up, is that nothing in it may depend on
  // how the body was made, and the pip depended on it completely. It has moved
  // into drawPlayerBody. See the note there.
}

// The placeholder carrier, for as long as there is no painted one.
function drawPlayerBody(x, y, w, h, f) {
  var u = TS / 16;                       // every trim size below was authored at TS = 16
  var capH = Math.max(2 * u, Math.round(h * 0.075));
  var headB = Math.max(capH + 3 * u, Math.round(h * 0.26));   // bottom of the head
  var legT = Math.round(h * 0.68);                         // top of the legs
  var beltT = legT - Math.max(2 * u, Math.round(h * 0.05));

  // Bag rides on the back.
  var bagW = Math.max(4 * u, Math.round(w * 0.45));
  var bagX = f > 0 ? x - bagW + 2 * u : x + w - 2 * u;
  bx.fillStyle = PAL.bag;
  bx.fillRect(bagX, y + headB + 2 * u, bagW, Math.max(4 * u, legT - headB - 4 * u));
  bx.fillStyle = PAL.bagDark;
  bx.fillRect(bagX, y + headB + 2 * u, bagW, 1 * u);

  // Torso.
  bx.fillStyle = PAL.cloth;
  bx.fillRect(x, y + headB, w, legT - headB);
  bx.fillStyle = PAL.clothDark;
  bx.fillRect(x, y + beltT, w, legT - beltT);

  // Legs: a two-frame shuffle while running, together when crouched or still.
  var run = P.grounded && !P.crouch && Math.abs(P.vx) > 14 * u;
  var swing = run ? ((Math.floor(P.x / (9 * u)) & 1) ? 1 * u : -1 * u) : 0;
  var legW = Math.max(3 * u, Math.round(w * 0.32));
  bx.fillStyle = PAL.clothDark;
  bx.fillRect(x + 1 * u + (swing > 0 ? 1 * u : 0), y + legT, legW, h - legT);
  bx.fillRect(x + w - legW - 1 * u - (swing < 0 ? 1 * u : 0), y + legT, legW, h - legT);

  // The throwing arm, stepped along the aim so it points where he is actually
  // throwing. A single horizontal bar looked fine until he aimed upward.
  var armY = y + headB + Math.round((legT - headB) * 0.22);
  var sx = x + w * 0.5, st = Math.max(2.2 * u, w * 0.2);
  bx.fillStyle = PAL.skin;
  for (var seg = 1; seg <= 3; seg++) {
    bx.fillRect(Math.round(sx + P.aimX * (w * 0.42 + seg * st) - 1.5 * u),
                Math.round(armY + P.aimY * seg * st), 3 * u, 3 * u);
  }

  // Head, shades, cap with the brim leading.
  bx.fillStyle = PAL.skin;
  bx.fillRect(x + 1 * u, y + capH, w - 2 * u, headB - capH);
  bx.fillStyle = PAL.shade;
  bx.fillRect(x + 1 * u, y + capH + 2 * u, w - 2 * u, 2 * u);
  bx.fillStyle = PAL.cap;
  bx.fillRect(x, y, w, capH);
  bx.fillRect(f > 0 ? x + w : x - 4 * u, y + capH - 1 * u, 4 * u, 1 * u);

  // Hugging a wall: a scrape of dust down the side.
  if (P.sliding) {
    bx.fillStyle = PAL.dust;
    bx.globalAlpha = 0.5;
    bx.fillRect(P.wallDir > 0 ? x + w : x - 1 * u, y + headB, 1 * u, legT - headB);
    bx.globalAlpha = 1;
  }

  // AIM PIP — and it belongs in here, with the rectangles, not over the top of
  // everything. A single dot showing where the next letter leaves his hand.
  //
  // Evrtek, 2026-09-20: "when aiming up, a small yellow dot appears on the
  // player". It did, and the answer is that the pip has outlived its job. It
  // was readability scaffolding for a carrier made of boxes, which cannot show
  // you where it is aiming. The painted carrier has carrier.throwUp and
  // carrier.throwDown — he turns and points, and the pose IS the confirmation.
  // A yellow square stuck on top of that is a worse version of what the art
  // already says.
  //
  // So it lives with the body it was drawn for. No painted sheet, boxes and a
  // pip; painted sheet, the pose and nothing else. Same per-clip seam every
  // other piece of art in this game hangs on.
  if (P.aimY !== 0 || P.fxTossAnim > 0) {
    var inv = (P.aimX && P.aimY) ? 0.7071 : 1;
    var px = x + w * 0.5 + P.aimX * inv * (w * 0.5 + 8 * u);
    var py = y + h * (P.crouch ? 0.42 : 0.34) + P.aimY * inv * 8 * u;
    bx.fillStyle = PAL.aim;
    bx.globalAlpha = 0.85;
    bx.fillRect(Math.round(px) - 1 * u, Math.round(py) - 1 * u, 2 * u, 2 * u);
    bx.globalAlpha = 1;
  }
}


// The dog. Low and long, and drawn from its own width and height so the sliders
// still produce a dog. Legs tuck under it in the air, which is most of why a
// leap reads as a leap rather than as a slide.
function drawDog(d, cx, cy) {
  var x = Math.round(d.x - cx), y = Math.round(d.y - cy), w = d.w, h = d.h;
  var f = d.facing;
  var flash = d.hurtT > 0 && (Math.floor(d.hurtT * 30) & 1);

  var bodyC = flash ? '#ffffff' : PAL.dogBody;
  var darkC = flash ? '#ffffff' : PAL.dogDark;
  var liteC = flash ? '#ffffff' : PAL.dogLight;

  // Head end is whichever way it faces; everything below is written facing
  // right and mirrored by reading hx through f.
  function hx(v) { return f > 0 ? x + v : x + w - v; }

  var u = TS / 16;                       // the dog's trim was authored at TS = 16
  var headW = Math.max(5 * u, Math.round(w * 0.34));
  var legH = Math.max(2 * u, Math.round(h * 0.22));
  var bodyT = Math.round(h * 0.28);

  // Tail, at the back, up when it has seen you.
  bx.fillStyle = darkC;
  var tailUp = d.seen ? -2 * u : 1 * u;
  bx.fillRect(Math.min(hx(0) - 3 * u * f, hx(0)), y + bodyT + tailUp, 3 * u, 2 * u);

  // Body.
  bx.fillStyle = bodyC;
  bx.fillRect(x + 2 * u, y + bodyT, w - 4 * u, h - bodyT - legH);
  bx.fillStyle = liteC;
  bx.fillRect(x + 2 * u, y + bodyT, w - 4 * u, 2 * u);

  // Legs: four in the air tucked into two, planted when it is on the ground.
  bx.fillStyle = darkC;
  var legY = y + h - legH;
  if (d.grounded) {
    var stride = d.pauseT > TUNE.dogPause * 0.5 ? 1 * u : 0;
    bx.fillRect(x + 3 * u + stride, legY, 3 * u, legH);
    bx.fillRect(x + w - 6 * u - stride, legY, 3 * u, legH);
  } else {
    bx.fillRect(x + 4 * u, legY - 1 * u, 4 * u, legH);
    bx.fillRect(x + w - 8 * u, legY - 1 * u, 4 * u, legH);
  }

  // Head, ear, snout.
  bx.fillStyle = bodyC;
  bx.fillRect(Math.min(hx(w - headW), hx(w)), y + Math.round(h * 0.12), headW, Math.round(h * 0.52));
  bx.fillStyle = darkC;
  bx.fillRect(Math.min(hx(w - headW), hx(w - headW + 3 * u)), y, 3 * u, Math.round(h * 0.2) + 1 * u);   // ear
  bx.fillStyle = PAL.dogNose;
  bx.fillRect(f > 0 ? x + w - 2 * u : x, y + Math.round(h * 0.34), 2 * u, 2 * u);              // nose

  // Eye. It lights up when it has you, which is the only tell it gives.
  bx.fillStyle = d.seen ? PAL.dogEye : PAL.dogNose;
  bx.fillRect(f > 0 ? x + w - 5 * u : x + 3 * u, y + Math.round(h * 0.26), 2 * u, 2 * u);
}

// --- The mailbox bot -------------------------------------------------------
// Its mouth is the whole enemy: shut it eats letters and takes nothing, open
// it is the only thing on screen worth hitting.
function drawBox(f, cx, cy) {
  var x = Math.round(f.x - cx), y = Math.round(f.y - cy), w = f.w, h = f.h;
  var open = f.s0 !== 0;
  var flash = f.hurtT > 0 && (Math.floor(f.hurtT * 30) & 1);
  var u = TS / 16;                              // the bot was authored at TS = 16
  bx.fillStyle = PAL.post;
  bx.fillRect(x + 3 * u, y + h - 6 * u, 3 * u, 6 * u);
  bx.fillRect(x + w - 6 * u, y + h - 6 * u, 3 * u, 6 * u);
  bx.fillStyle = flash ? '#ffffff' : (open ? '#5f93cf' : PAL.boxBody);
  bx.fillRect(x, y + 2 * u, w, h - 8 * u);
  bx.fillStyle = flash ? '#ffffff' : PAL.boxDark;
  bx.fillRect(x, y + 2 * u, w, 3 * u);
  // The mouth.
  bx.fillStyle = PAL.boxMouth;
  if (open) bx.fillRect(x + 3 * u, y + 12 * u, w - 6 * u, 9 * u);
  else bx.fillRect(x + 3 * u, y + 15 * u, w - 6 * u, 3 * u);
  if (open) {                                   // a letter turning over in there
    bx.fillStyle = PAL.mail;
    bx.fillRect(x + 6 * u + (Math.floor(f.t0 * 9) & 1) * u, y + 15 * u, 6 * u, 4 * u);
  }
  bx.fillStyle = PAL.boxEye;
  bx.fillRect(x + 4 * u, y + 7 * u, 3 * u, 3 * u);
  bx.fillRect(x + w - 7 * u, y + 7 * u, 3 * u, 3 * u);
  bx.fillStyle = PAL.flag;                      // its own little flag, always up
  bx.fillRect(x + w - 1 * u, y - 5 * u, 1 * u, 8 * u);
  bx.fillRect(x + w, y - 5 * u, 4 * u, 3 * u);
}

// --- The drone -------------------------------------------------------------
function drawDrone(f, cx, cy) {
  var x = Math.round(f.x - cx), y = Math.round(f.y - cy), w = f.w, h = f.h;
  // The lock reads as the dive does — tilted, swept, lit — because it is the
  // warning FOR the dive. See droneLock in tune.js.
  var diving = f.s0 === 1 || f.s0 === 3;
  var flash = f.hurtT > 0 && (Math.floor(f.hurtT * 30) & 1);
  var u = TS / 16;                       // the drone was authored at TS = 16
  // Rotors: a blur when hovering, swept back in a dive.
  bx.fillStyle = PAL.rotor;
  bx.globalAlpha = 0.75;
  var span = diving ? 6 * u : 9 * u;
  bx.fillRect(x + 1 * u, y + (diving ? 3 * u : 1 * u), span, 1 * u);
  bx.fillRect(x + w - 1 * u - span, y + (diving ? 3 * u : 1 * u), span, 1 * u);
  bx.globalAlpha = 1;
  bx.fillStyle = PAL.droneDark;
  bx.fillRect(x + 3 * u, y + 2 * u, 2 * u, 3 * u);
  bx.fillRect(x + w - 5 * u, y + 2 * u, 2 * u, 3 * u);
  bx.fillStyle = flash ? '#ffffff' : PAL.droneBody;
  bx.fillRect(x + 2 * u, y + 5 * u, w - 4 * u, h - 7 * u);
  bx.fillStyle = flash ? '#ffffff' : PAL.droneDark;
  bx.fillRect(x + 2 * u, y + h - 4 * u, w - 4 * u, 2 * u);
  bx.fillStyle = diving ? '#fff0c2' : PAL.droneEye;
  bx.fillRect(f.facing > 0 ? x + w - 6 * u : x + 3 * u, y + 7 * u, 3 * u, 3 * u);
  // What it is carrying, slung underneath. That is the reason to shoot it down.
  if (f.carry >= 0) {
    bx.fillStyle = PAL.parcel;
    bx.fillRect(x + (w >> 1) - 4 * u, y + h - 2 * u, 8 * u, 6 * u);
    bx.fillStyle = PAL.parcelTape;
    bx.fillRect(x + (w >> 1) - 1 * u, y + h - 2 * u, 2 * u, 6 * u);
  }
}

// --- The gnome -------------------------------------------------------------
function drawGnome(f, cx, cy) {
  var x = Math.round(f.x - cx), y = Math.round(f.y - cy), w = f.w, h = f.h;
  var stone = f.s0 === 0;
  var waking = f.s0 === 1;
  var u = TS / 16;                                         // authored at TS = 16
  if (waking) x += (Math.floor(f.t0 * 40) & 1) ? 1 * u : -1 * u;   // a shudder, as warning
  var flash = f.hurtT > 0 && (Math.floor(f.hurtT * 30) & 1);

  var hat = flash ? '#ffffff' : (stone ? PAL.gnomeStone : PAL.gnomeHat);
  var coat = flash ? '#ffffff' : (stone ? PAL.gnomeStone : PAL.gnomeCoat);
  var beard = flash ? '#ffffff' : (stone ? '#9aa5b3' : PAL.gnomeBeard);

  bx.fillStyle = hat;                               // the hat, a stack of steps
  bx.fillRect(x + 6 * u, y, 4 * u, 2 * u);
  bx.fillRect(x + 4 * u, y + 2 * u, 8 * u, 2 * u);
  bx.fillRect(x + 2 * u, y + 4 * u, 12 * u, 3 * u);
  bx.fillStyle = beard;
  bx.fillRect(x + 3 * u, y + 7 * u, 10 * u, 7 * u);
  bx.fillStyle = stone ? '#6b7684' : '#e8b48c';     // the face, in the beard
  bx.fillRect(x + 5 * u, y + 8 * u, 6 * u, 3 * u);
  bx.fillStyle = stone ? '#39424f' : '#2b2118';
  bx.fillRect(x + 6 * u, y + 9 * u, 1 * u, 1 * u);
  bx.fillRect(x + 9 * u, y + 9 * u, 1 * u, 1 * u);
  bx.fillStyle = coat;
  bx.fillRect(x + 2 * u, y + 14 * u, 12 * u, h - 17 * u);
  bx.fillStyle = stone ? '#5d687a' : '#2d5183';
  bx.fillRect(x + 3 * u, y + h - 3 * u, 4 * u, 3 * u);
  bx.fillRect(x + 9 * u, y + h - 3 * u, 4 * u, 3 * u);
}

// --- The trash panda -------------------------------------------------------
function drawPanda(f, cx, cy) {
  var x = Math.round(f.x - cx), y = Math.round(f.y - cy), w = f.w, h = f.h;
  var fc = f.facing;
  var flash = f.hurtT > 0 && (Math.floor(f.hurtT * 30) & 1);
  var fur = flash ? '#ffffff' : PAL.pandaFur;
  var lunging = f.s0 === 2;
  var u = TS / 16;                                  // authored at TS = 16

  function hx(v) { return fc > 0 ? x + v : x + w - v; }

  // Tail, striped, at the back.
  bx.fillStyle = flash ? '#ffffff' : PAL.pandaMask;
  bx.fillRect(Math.min(hx(0) - 6 * u * fc, hx(0)), y + 6 * u, 6 * u, 4 * u);
  bx.fillStyle = fur;
  bx.fillRect(Math.min(hx(1 * u) - 4 * u * fc, hx(1 * u)), y + 6 * u, 3 * u, 4 * u);

  bx.fillStyle = fur;                               // body, lower when lunging
  bx.fillRect(x + 2 * u, y + (lunging ? 7 * u : 5 * u), w - 4 * u, h - (lunging ? 9 * u : 7 * u));
  bx.fillStyle = flash ? '#ffffff' : PAL.pandaLight;
  bx.fillRect(x + 2 * u, y + (lunging ? 7 * u : 5 * u), w - 4 * u, 2 * u);
  bx.fillStyle = flash ? '#ffffff' : PAL.pandaMask;
  bx.fillRect(x + 3 * u, y + h - 3 * u, 4 * u, 3 * u);
  bx.fillRect(x + w - 7 * u, y + h - 3 * u, 4 * u, 3 * u);

  // Head and bandit mask.
  bx.fillStyle = fur;
  bx.fillRect(Math.min(hx(w - 9 * u), hx(w)), y + 2 * u, 9 * u, 9 * u);
  bx.fillStyle = flash ? '#ffffff' : PAL.pandaMask;
  bx.fillRect(Math.min(hx(w - 8 * u), hx(w - 1 * u)), y + 5 * u, 7 * u, 3 * u);
  bx.fillStyle = '#ffe08a';
  bx.fillRect(fc > 0 ? x + w - 5 * u : x + 3 * u, y + 6 * u, 2 * u, 1 * u);

  // The lid, held in front, and only in front.
  if (f.shield > 0) {
    var lx = fc > 0 ? x + w - 2 * u : x - 4 * u;
    bx.fillStyle = flash ? '#ffffff' : PAL.lid;
    bx.fillRect(lx, y + 1 * u, 6 * u, h - 3 * u);
    bx.fillStyle = '#7d8a9a';
    bx.fillRect(lx + (fc > 0 ? 4 * u : 0), y + 1 * u, 2 * u, h - 3 * u);
    // How much lid is left, as pips on it.
    bx.fillStyle = '#2b3442';
    for (var p = 0; p < f.shield; p++) bx.fillRect(lx + 2 * u, y + 4 * u + p * 5 * u, 2 * u, 3 * u);
  }
}

// --- The Postmaster --------------------------------------------------------
function drawBoss(f, cx, cy) {
  var x = Math.round(f.x - cx), y = Math.round(f.y - cy), w = f.w, h = f.h;
  var fc = f.facing;
  var flash = f.hurtT > 0 && (Math.floor(f.hurtT * 30) & 1);
  var coat = flash ? '#ffffff' : PAL.bossCoat;
  var u = TS / 16;                                   // authored at TS = 16

  // Phase 3: he is sitting on the sack, so draw it under him.
  if (f.phase === 2) {
    bx.fillStyle = flash ? '#ffffff' : PAL.bossSack;
    bx.fillRect(x - 2 * u, y + h - 14 * u, w + 4 * u, 16 * u);
    bx.fillStyle = PAL.bagDark;
    bx.fillRect(x - 2 * u, y + h - 14 * u, w + 4 * u, 3 * u);
  }

  bx.fillStyle = coat;                               // the coat
  bx.fillRect(x + 3 * u, y + 15 * u, w - 6 * u, h - (f.phase === 2 ? 30 * u : 20 * u));
  bx.fillStyle = flash ? '#ffffff' : PAL.bossTrim;
  bx.fillRect(x + 3 * u, y + 22 * u, w - 6 * u, 2 * u);
  bx.fillRect(x + (w >> 1) - 1 * u, y + 15 * u, 2 * u, h - (f.phase === 2 ? 30 * u : 20 * u));
  if (f.phase !== 2) {
    bx.fillStyle = flash ? '#ffffff' : '#1e3556';
    bx.fillRect(x + 6 * u, y + h - 8 * u, 8 * u, 8 * u);
    bx.fillRect(x + w - 14 * u, y + h - 8 * u, 8 * u, 8 * u);
  }
  bx.fillStyle = flash ? '#ffffff' : PAL.skin;       // head
  bx.fillRect(x + 8 * u, y + 5 * u, w - 16 * u, 10 * u);
  bx.fillStyle = PAL.shade;
  bx.fillRect(x + 8 * u, y + 8 * u, w - 16 * u, 3 * u);
  bx.fillStyle = flash ? '#ffffff' : '#16294a';      // the peaked cap
  bx.fillRect(x + 6 * u, y, w - 12 * u, 6 * u);
  bx.fillRect(fc > 0 ? x + w - 8 * u : x - 2 * u, y + 5 * u, 10 * u, 2 * u);
  bx.fillStyle = PAL.bossTrim;
  bx.fillRect(x + 6 * u, y + 4 * u, w - 12 * u, 1 * u);

  // The sack he throws from, on his back, when he is on foot.
  if (f.phase !== 2) {
    bx.fillStyle = flash ? '#ffffff' : PAL.bossSack;
    bx.fillRect(fc > 0 ? x - 3 * u : x + w - 5 * u, y + 18 * u, 8 * u, 14 * u);
  }

}

// --- Enemy fire and the bins ----------------------------------------------

function drawShots(cx, cy) {
  var u = TS / 16;                                   // authored at TS = 16
  for (var i = 0; i < Shots.n; i++) {
    var s = Shots.a[i];
    var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
    if (s.o.draw) { s.o.draw(s, cx, cy); continue; }
    if (s.o.clip && SPR.clips[s.o.clip]) {
      var sc = SPR.clips[s.o.clip];
      if (sprDraw(bx, s.o.clip, Math.floor(s.age * sc.fps), x, y + (sc.h >> 1), s.vx < 0)) continue;
    }
    if (s.o.back && !s.sent) {                       // this one can be sent back: a halo that says so
      var hr = Math.round(s.r + 5 + 2 * Math.sin(s.age * 14));
      bx.strokeStyle = '#ffd24a'; bx.lineWidth = 2; bx.beginPath(); bx.arc(x, y, hr, 0, Math.PI * 2); bx.stroke();
    }
    if (s.kind === 1) {                              // a dropped bomb: half a tile
      if (sprDraw(bx, 'shot.bomb', (s.spin / (Math.PI * 2 / 3)) | 0, x, y + 16, false)) continue;
      bx.fillStyle = PAL.parcel;
      bx.fillRect(x - 4 * u, y - 4 * u, 8 * u, 8 * u);
      bx.fillStyle = '#ff9a5e';
      bx.fillRect(x - 1 * u, y - 6 * u, 2 * u, 2 * u);
    } else {                                         // spat or thrown mail
      var ph = ((s.spin / (Math.PI * 0.5)) | 0) & 3;
      if (sprDraw(bx, 'shot.mailEnemy', ph, x, y + 16, false)) continue;
      var w = (ph & 1) ? 4 * u : 9 * u, h = (ph & 1) ? 7 * u : 6 * u;
      bx.fillStyle = '#ffd9d4';
      bx.fillRect(x - (w >> 1), y - (h >> 1), w, h);
      bx.fillStyle = PAL.spike;
      bx.fillRect(x - (w >> 1), y - (h >> 1), w, 2 * u);
    }
  }
}

// Trees are DRAWN and never collidable. A six-tile trunk standing on the street
// is a wall a hold-right player cannot get past, and that is exactly what it
// would be if it were made of tiles.
function drawTrees(cx, cy) {
  var u = TS / 16;                       // authored at TS = 16; the trunk is six tiles
  for (var i = 0; i < World.trees.length; i++) {
    var t = World.trees[i];
    var x = Math.round(t.tx * TS - cx), y = Math.round(t.ty * TS - cy);
    if (sprDraw(bx, 'prop.tree', i % 3, x + TS * 0.5, y, false)) continue;   // by placement order: three in a row are three shapes
    bx.fillStyle = PAL.trunk;
    bx.fillRect(x + 4 * u, y - 96 * u, 8 * u, 96 * u);
    bx.fillStyle = PAL.leafDark;
    bx.fillRect(x - 26 * u, y - 132 * u, 68 * u, 30 * u);
    bx.fillStyle = PAL.leaf;
    bx.fillRect(x - 22 * u, y - 138 * u, 60 * u, 26 * u);
    bx.fillRect(x - 12 * u, y - 148 * u, 40 * u, 14 * u);
  }
}

// Six of these stand in the park among four live ones. They are drawn from the
// same rectangles as gnome.statue on purpose: an ambusher that is the only
// statue on the lawn is not an ambusher, it is a signpost.
function drawDecoys(cx, cy) {
  var u = TS / 16;                       // same rectangles as drawGnome, authored at TS = 16
  for (var i = 0; i < World.decoys.length; i++) {
    var d = World.decoys[i];
    var x = Math.round(d.tx * TS - cx), y = Math.round(d.ty * TS - cy) - 22 * u;
    // Three ornaments from the same generation as the live gnome's statue, so
    // there is nothing to tell them apart by. Which of the three a decoy is
    // comes from its tile, so a row of them varies and never changes.
    if (sprDraw(bx, 'prop.gnomeDecoy', (d.tx * 7 + 3) % 3, x + TS * 0.5, y + 22 * u, false)) continue;
    bx.fillStyle = PAL.gnomeStone;
    bx.fillRect(x + 6 * u, y, 4 * u, 2 * u);
    bx.fillRect(x + 4 * u, y + 2 * u, 8 * u, 2 * u);
    bx.fillRect(x + 2 * u, y + 4 * u, 12 * u, 3 * u);
    bx.fillStyle = '#9aa5b3';
    bx.fillRect(x + 3 * u, y + 7 * u, 10 * u, 7 * u);
    bx.fillStyle = '#6b7684';
    bx.fillRect(x + 5 * u, y + 8 * u, 6 * u, 3 * u);
    bx.fillStyle = '#39424f';
    bx.fillRect(x + 6 * u, y + 9 * u, 1 * u, 1 * u); bx.fillRect(x + 9 * u, y + 9 * u, 1 * u, 1 * u);
    bx.fillStyle = PAL.gnomeStone;
    bx.fillRect(x + 2 * u, y + 14 * u, 12 * u, 5 * u);
    bx.fillStyle = '#5d687a';
    bx.fillRect(x + 3 * u, y + 19 * u, 4 * u, 3 * u); bx.fillRect(x + 9 * u, y + 19 * u, 4 * u, 3 * u);
  }
}

// Placeholder furniture. None of it collides; it is here so the level reads as
// a neighbourhood until Yori's sheets land and replace the lot.
// THE STREET DRESSING TOGGLE (0.10.2). On by default; `?dress=0` in the
// game's address turns the hedges, parked cars and hydrants off, so the street
// can be played both ways and compared. Only those three kinds: nothing else
// in any level changes. main.js reads the address; the editor never sets it,
// so the editor always shows them.
var DRESS = true;
function sceneIsDressing(kind) {
  return kind === SC_HEDGE || kind === SC_CAR || kind === SC_HYDRANT;
}

function sceneFront(d) { return !!d.front; }
function sceneBack(d) { return !!d.back && !d.front; }
function drawSceneryBack(cx, cy) { drawSceneSet(cx, cy, sceneBack); }
function drawSceneryFront(cx, cy) { drawSceneSet(cx, cy, sceneFront); }

function drawScenery(cx, cy) {
  var u = TS / 16;                         // every piece below was authored at TS = 16
  // Two passes: the depot GATES first, everything else after. Painted, the gates
  // are the widest piece of scenery by far — 168 px where the placeholder was
  // 64 — and they are a backdrop, so whatever stands beside them belongs in
  // front of the iron. Level 1 has a street mailbox one tile to the left of the
  // depot gates, and drawn in list order it stood half hidden behind a gatepost.
  // Moving no placement fixes it; drawing the backdrop first does.
  for (var pass = 0; pass < 2; pass++)
  for (var i = 0; i < World.scenery.length; i++) {
    var s = World.scenery[i];
    if ((s.kind === SC_GATES) !== (pass === 0)) continue;
    if (SC_DEF[s.kind]) { if (!SC_DEF[s.kind].front && !SC_DEF[s.kind].back) drawScenePiece(s, cx, cy); continue; }
    if (!DRESS && sceneIsDressing(s.kind)) continue;
    var x = Math.round(s.tx * TS - cx), y = Math.round(s.ty * TS - cy);
    if (x < -180 * u || x > view.w + 180 * u) continue;
    switch (s.kind) {
      case SC_HOUSE:
        // Nine houses, four designs, so WHICH one matters more than usual. s.v is
        // its ordinal among the houses, counted at build time (see scene() in
        // world.js), so sprDraw's own modulo cycles them 0,1,2,3,0,... down the
        // street: no two neighbours the same and none of the four unused.
        if (sprDraw(bx, 'prop.house', s.v, x + 32 * u, y, false)) break;
        bx.fillStyle = PAL.wall; bx.fillRect(x, y - 72 * u, 64 * u, 72 * u);
        bx.fillStyle = PAL.roofTile; bx.fillRect(x - 4 * u, y - 84 * u, 72 * u, 12 * u);
        bx.fillStyle = PAL.door; bx.fillRect(x + 26 * u, y - 26 * u, 12 * u, 26 * u);
        bx.fillStyle = PAL.win; bx.fillRect(x + 8 * u, y - 60 * u, 12 * u, 12 * u); bx.fillRect(x + 44 * u, y - 60 * u, 12 * u, 12 * u);
        break;
      case SC_HOUSE2: {
        // The second city set: drawn exactly as SC_HOUSE is, cycling its own
        // four variants by its own count. Its placeholder is a different
        // building on purpose — a tall flat-roofed brick walk-up, not the
        // pitched house — so the two sets can be told apart before either
        // sheet is painted.
        if (sprDraw(bx, 'prop.house2', s.v, x + 32 * u, y, false)) break;
        bx.fillStyle = PAL.house2; bx.fillRect(x, y - 104 * u, 56 * u, 104 * u);
        bx.fillStyle = PAL.house2Trim; bx.fillRect(x - 2 * u, y - 110 * u, 60 * u, 6 * u);
        bx.fillStyle = PAL.win;
        for (var wr = 0; wr < 3; wr++)
          for (var wc = 0; wc < 2; wc++) bx.fillRect(x + 8 * u + wc * 28 * u, y - 96 * u + wr * 24 * u, 12 * u, 14 * u);
        bx.fillStyle = PAL.door; bx.fillRect(x + 22 * u, y - 24 * u, 12 * u, 24 * u);
        bx.fillStyle = PAL.stoop; bx.fillRect(x + 18 * u, y - 4 * u, 20 * u, 4 * u);
        break;
      }
      case SC_HUT2: {
        // Huts and ruins, the jungle's house set (huts.png, clip prop.hut). NOT
        // SC_HUT, the depot's gate hut, which keeps its own small drawing below.
        if (sprDraw(bx, 'prop.hut', s.v, x + 32 * u, y, false)) break;
        bx.fillStyle = PAL.hutPost;                    // stilts, and a ladder up to the door
        bx.fillRect(x + 6 * u, y - 22 * u, 3 * u, 22 * u); bx.fillRect(x + 46 * u, y - 22 * u, 3 * u, 22 * u);
        bx.fillRect(x + 24 * u, y - 22 * u, 1 * u, 22 * u); bx.fillRect(x + 31 * u, y - 22 * u, 1 * u, 22 * u);
        for (var rg = 0; rg < 4; rg++) bx.fillRect(x + 24 * u, y - 18 * u + rg * 5 * u, 8 * u, 1 * u);
        bx.fillStyle = PAL.hutFloor; bx.fillRect(x + 2 * u, y - 26 * u, 52 * u, 4 * u);
        bx.fillStyle = PAL.hutWall; bx.fillRect(x + 8 * u, y - 54 * u, 40 * u, 28 * u);
        bx.fillStyle = PAL.hutSlat;
        for (var sl = 0; sl < 8; sl++) bx.fillRect(x + 10 * u + sl * 5 * u, y - 54 * u, 1 * u, 28 * u);
        bx.fillStyle = PAL.hutDoor; bx.fillRect(x + 23 * u, y - 46 * u, 10 * u, 20 * u);
        for (var th = 0; th < 6; th++) {               // thatch, stepped: no antialiased diagonals
          bx.fillStyle = (th & 1) ? PAL.thatchDark : PAL.thatch;
          bx.fillRect(x + th * 4 * u, y - 58 * u - th * 4 * u, 56 * u - th * 8 * u, 4 * u);
        }
        break;
      }
      // Yori's eight (scenery.png, 2026-09-27), each at the middle of the
      // placeholder it replaces. Variants cycle by placement count via s.v.
      case SC_GARAGE:
        if (sprDraw(bx, 'scen.garage', s.v, x + 28 * u, y, false)) break;
        bx.fillStyle = PAL.wallDark; bx.fillRect(x, y - 56 * u, 56 * u, 56 * u);
        bx.fillStyle = PAL.metal; bx.fillRect(x + 6 * u, y - 34 * u, 44 * u, 34 * u);
        break;
      // The street and depot pieces below were rectangles until 2026-09-27: the
      // lamp and fence come off props.png (painted for the items batch and never
      // wired until now), the rest off scenery.png. Each is anchored at the
      // middle of the placeholder it replaces, so no placement in any level
      // moves, and each keeps its placeholder as the fallback.
      case SC_FENCE:
        // Two painted panels across the run the placeholder drew.
        if (sprHas('prop.fence')) {
          sprDraw(bx, 'prop.fence', 0, x + 8 * u, y, false);
          sprDraw(bx, 'prop.fence', 0, x + 24 * u, y, false);
          break;
        }
        bx.fillStyle = PAL.sign;
        for (var p = 0; p < 6; p++) bx.fillRect(x + p * 6 * u, y - 18 * u, 3 * u, 18 * u);
        bx.fillRect(x, y - 14 * u, 34 * u, 2 * u);
        break;
      case SC_LAMP:
        if (sprDraw(bx, 'prop.lamp', 0, x + 8 * u, y, false)) break;
        bx.fillStyle = PAL.metal; bx.fillRect(x + 6 * u, y - 64 * u, 4 * u, 64 * u);
        bx.fillStyle = PAL.win; bx.fillRect(x + 2 * u, y - 70 * u, 12 * u, 6 * u);
        break;
      case SC_MAILBOX:
        // The STREET mailbox, never the checkpoint's (that one is prop.mailbox).
        // s.v alternates the flag down the street.
        if (sprDraw(bx, 'prop.streetMailbox', s.v, x + 8 * u, y, false)) break;
        bx.fillStyle = PAL.post; bx.fillRect(x + 6 * u, y - 20 * u, 4 * u, 20 * u);
        bx.fillStyle = PAL.boxBody; bx.fillRect(x + 1 * u, y - 30 * u, 14 * u, 10 * u);
        bx.fillStyle = PAL.flag; bx.fillRect(x + 15 * u, y - 34 * u, 4 * u, 3 * u);
        break;
      case SC_BARRIER:
        if (sprDraw(bx, 'prop.barrier', 0, x + 17 * u, y, false)) break;
        bx.fillStyle = PAL.yellow; bx.fillRect(x, y - 20 * u, 34 * u, 5 * u);
        bx.fillStyle = '#c2506b'; bx.fillRect(x + 4 * u, y - 20 * u, 6 * u, 5 * u); bx.fillRect(x + 20 * u, y - 20 * u, 6 * u, 5 * u);
        bx.fillStyle = PAL.metal; bx.fillRect(x + 2 * u, y - 15 * u, 3 * u, 15 * u); bx.fillRect(x + 28 * u, y - 15 * u, 3 * u, 15 * u);
        break;
      case SC_PIPE:
        if (sprDraw(bx, 'prop.pipe', 0, x + 6 * u, y, false)) break;
        bx.fillStyle = PAL.metal; bx.fillRect(x + 4 * u, y - 60 * u, 5 * u, 60 * u);
        break;
      case SC_GATES:
        if (sprDraw(bx, 'prop.gates', 0, x + 16 * u, y, false)) break;
        bx.fillStyle = PAL.wallDark;
        for (var g = 0; g < 5; g++) bx.fillRect(x + g * 7 * u, y - 46 * u, 3 * u, 46 * u);
        bx.fillRect(x, y - 50 * u, 32 * u, 4 * u);
        break;
      case SC_BANDSTAND:
        bx.fillStyle = '#7d9a6f'; bx.fillRect(x - 24 * u, y - 96 * u, 72 * u, 10 * u);
        bx.fillStyle = PAL.metal;
        for (var c2 = 0; c2 < 4; c2++) bx.fillRect(x - 20 * u + c2 * 20 * u, y - 86 * u, 4 * u, 30 * u);
        break;
      case SC_BENCH:
        // GPT's bench (props.png), Evrtek's pick on 2026-09-27 over Yori's
        // scen.bench, which stays on scenery.png unused.
        if (sprDraw(bx, 'prop.bench', 0, x + 14 * u, y, false)) break;
        bx.fillStyle = PAL.trunk; bx.fillRect(x, y - 14 * u, 28 * u, 4 * u); bx.fillRect(x, y - 24 * u, 28 * u, 4 * u);
        bx.fillStyle = PAL.wallDark; bx.fillRect(x + 1 * u, y - 14 * u, 3 * u, 14 * u); bx.fillRect(x + 24 * u, y - 14 * u, 3 * u, 14 * u);
        break;
      case SC_POND_SIGN:
        if (sprDraw(bx, 'prop.pondSign', 0, x + 8 * u, y, false)) break;
        bx.fillStyle = PAL.metal; bx.fillRect(x + 6 * u, y - 30 * u, 3 * u, 30 * u);
        bx.fillStyle = PAL.sign; bx.fillRect(x, y - 42 * u, 16 * u, 12 * u);
        break;
      case SC_SHOP:
        if (sprDraw(bx, 'scen.shop', s.v, x + 30 * u, y, false)) break;
        bx.fillStyle = PAL.wall; bx.fillRect(x, y - 64 * u, 60 * u, 64 * u);
        bx.fillStyle = '#c2506b'; bx.fillRect(x, y - 44 * u, 60 * u, 8 * u);
        bx.fillStyle = PAL.win; bx.fillRect(x + 6 * u, y - 34 * u, 22 * u, 26 * u); bx.fillRect(x + 34 * u, y - 34 * u, 18 * u, 26 * u);
        break;
      case SC_BUS_STOP:
        // The placeholder's roof starts 2u left of the tile, so its middle is 17u.
        if (sprDraw(bx, 'scen.busStop', 0, x + 17 * u, y, false)) break;
        bx.fillStyle = PAL.metal; bx.fillRect(x, y - 44 * u, 3 * u, 44 * u); bx.fillRect(x + 30 * u, y - 44 * u, 3 * u, 44 * u);
        bx.fillRect(x - 2 * u, y - 48 * u, 38 * u, 4 * u);
        bx.fillStyle = PAL.sign; bx.fillRect(x + 6 * u, y - 38 * u, 20 * u, 14 * u);
        break;
      case SC_DIGGER:
        if (sprDraw(bx, 'prop.digger', 0, x + 20 * u, y, false)) break;
        bx.fillStyle = PAL.yellow; bx.fillRect(x, y - 26 * u, 40 * u, 18 * u);
        bx.fillStyle = '#20262f'; bx.fillRect(x + 2 * u, y - 10 * u, 12 * u, 10 * u); bx.fillRect(x + 24 * u, y - 10 * u, 12 * u, 10 * u);
        bx.fillStyle = PAL.yellow; bx.fillRect(x + 34 * u, y - 44 * u, 6 * u, 20 * u);
        break;
      case SC_DRAIN:
        if (sprDraw(bx, 'prop.drain', 0, x + 6 * u, y, false)) break;
        bx.fillStyle = '#20262f'; bx.fillRect(x - 8 * u, y - 6 * u, 28 * u, 6 * u);
        bx.fillStyle = PAL.metal;
        for (var d2 = 0; d2 < 5; d2++) bx.fillRect(x - 6 * u + d2 * 5 * u, y - 6 * u, 2 * u, 6 * u);
        break;
      case SC_CONTAINER:
        if (sprDraw(bx, 'scen.container', s.v, x + 28 * u, y, false)) break;
        bx.fillStyle = '#4a6b74'; bx.fillRect(x, y - 44 * u, 56 * u, 44 * u);
        bx.fillStyle = '#35505a';
        for (var r2 = 0; r2 < 7; r2++) bx.fillRect(x + 2 * u + r2 * 8 * u, y - 42 * u, 3 * u, 40 * u);
        break;
      case SC_HUT:
        // The depot's gatehouse. NOT the jungle huts: those are SC_HUT2 / prop.hut.
        if (sprDraw(bx, 'scen.gateHut', 0, x + 15 * u, y, false)) break;
        bx.fillStyle = PAL.wallDark; bx.fillRect(x, y - 40 * u, 30 * u, 40 * u);
        bx.fillStyle = PAL.win; bx.fillRect(x + 6 * u, y - 32 * u, 18 * u, 12 * u);
        break;
      case SC_ROLLER:
        // The doorway is DARK, not see-through (Evrtek, 2026-09-27). Yori drew
        // it as a clean 68 x 74 transparent hole between the guide rails, from
        // 78 px to 4 px above the sprite's feet, so the dark goes in exactly
        // behind it and her drawing is untouched.
        if (sprHas('scen.roller')) {
          bx.fillStyle = '#20262f';
          bx.fillRect(x + 20 * u - 34, y - 78, 68, 74);
          sprDraw(bx, 'scen.roller', 0, x + 20 * u, y, false);
          break;
        }
        bx.fillStyle = PAL.metal; bx.fillRect(x, y - 70 * u, 40 * u, 8 * u);
        bx.fillStyle = PAL.wallDark; bx.fillRect(x + 2 * u, y - 62 * u, 36 * u, 6 * u);
        break;
      case SC_PIGEONHOLES:
        bx.fillStyle = PAL.wallDark; bx.fillRect(x, y - 90 * u, 48 * u, 90 * u);
        bx.fillStyle = '#2a3446';
        for (var py = 0; py < 8; py++)
          for (var px2 = 0; px2 < 4; px2++) bx.fillRect(x + 3 * u + px2 * 12 * u, y - 86 * u + py * 11 * u, 9 * u, 8 * u);
        break;
      case SC_TRUCK_BAY:
        if (sprDraw(bx, 'scen.truckBay', 0, x + 20 * u, y, false)) break;
        bx.fillStyle = PAL.wallDark; bx.fillRect(x, y - 8 * u, 40 * u, 8 * u);
        break;
      // The street dressing (props.png). Each is anchored at the middle of its
      // placeholder, and the placeholder stays as the fallback, as above.
      case SC_HEDGE:                           // two tiles of privet; s.v picks the cut
        if (sprDraw(bx, 'prop.hedge', s.v, x + 16 * u, y, false)) break;
        bx.fillStyle = PAL.leafDark; bx.fillRect(x, y - 22 * u, 32 * u, 22 * u);
        bx.fillStyle = PAL.leaf; bx.fillRect(x + 2 * u, y - 24 * u, 28 * u, 6 * u);
        break;
      case SC_CAR:                             // four tiles, parked; s.v picks the colour
        if (sprDraw(bx, 'prop.car', s.v, x + 32 * u, y, false)) break;
        bx.fillStyle = (s.v & 1) ? '#3f6fb8' : '#b8473f';
        bx.fillRect(x + 2 * u, y - 22 * u, 60 * u, 14 * u);
        bx.fillRect(x + 14 * u, y - 34 * u, 34 * u, 12 * u);
        bx.fillStyle = PAL.win; bx.fillRect(x + 18 * u, y - 31 * u, 12 * u, 8 * u); bx.fillRect(x + 33 * u, y - 31 * u, 12 * u, 8 * u);
        bx.fillStyle = '#2a2a2e'; bx.fillRect(x + 8 * u, y - 9 * u, 12 * u, 9 * u); bx.fillRect(x + 44 * u, y - 9 * u, 12 * u, 9 * u);
        break;
      case SC_HYDRANT:                         // one tile
        if (sprDraw(bx, 'prop.hydrant', 0, x + 8 * u, y, false)) break;
        bx.fillStyle = '#c8423a'; bx.fillRect(x + 4 * u, y - 18 * u, 8 * u, 18 * u);
        bx.fillRect(x + 2 * u, y - 12 * u, 12 * u, 4 * u);
        break;
      default:                               // anything new, until it is painted
        bx.fillStyle = PAL.wallDark; bx.fillRect(x, y - 8 * u, 40 * u, 8 * u);
        break;
    }
  }
}

function drawBins(cx, cy) {
  var u = TS / 16;                       // the bin fills its tile; authored at TS = 16
  for (var i = 0; i < World.bins.length; i++) {
    var b = World.bins[i];
    var x = Math.round(b.tx * TS - cx), y = Math.round(b.ty * TS - cy);
    // The painted bin is the one from the trash panda's own sheet, cut out of
    // the row where it takes the lid — so the bin standing in the street and the
    // bin in the animation are the same object. Frame 0 lidded, frame 1 open.
    if (sprDraw(bx, 'prop.bin', b.lid ? 0 : 1, x + TS * 0.5, y, false)) continue;
    bx.fillStyle = PAL.bin;
    bx.fillRect(x + 1 * u, y - 14 * u, 14 * u, 14 * u);
    bx.fillStyle = PAL.binDark;
    bx.fillRect(x + 4 * u, y - 12 * u, 2 * u, 12 * u);
    bx.fillRect(x + 10 * u, y - 12 * u, 2 * u, 12 * u);
    if (b.lid) {
      bx.fillStyle = PAL.lid;
      bx.fillRect(x, y - 17 * u, 16 * u, 3 * u);
      bx.fillRect(x + 6 * u, y - 19 * u, 4 * u, 2 * u);
    }
  }
}

// --- Enemies ----------------------------------------------------------------
// One enemy, whatever state it is in. Its painted clip if its sheet has it, its
// own code drawing if not, and on top of either the four things the engine does
// to all of them the same way: the wind-up's outline, the white of a hit, the
// squash of a boot on the head, the stars after it, and the fall when it is
// beaten. The kinds never draw those themselves.

// The two spare canvases an outline or a white flash is cut out on. Made the
// first time one is needed, grown when a boss needs more.
var FoeCut = { a: null, b: null, w: 0, h: 0 };
function foeCutFit(w, h) {
  if (!FoeCut.a) { FoeCut.a = document.createElement('canvas'); FoeCut.b = document.createElement('canvas'); }
  if (FoeCut.w < w || FoeCut.h < h) {
    FoeCut.w = Math.max(FoeCut.w, w); FoeCut.h = Math.max(FoeCut.h, h);
    FoeCut.a.width = FoeCut.b.width = FoeCut.w; FoeCut.a.height = FoeCut.b.height = FoeCut.h;
  }
}
// The picture on `a`, filled flat with one colour, left on `b`.
function foeCutTint(col) {
  var c = FoeCut.b.getContext('2d');
  c.globalCompositeOperation = 'copy';
  c.drawImage(FoeCut.a, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = col; c.fillRect(0, 0, FoeCut.w, FoeCut.h);
  c.globalCompositeOperation = 'source-over';
  return FoeCut.b;
}

function drawFoeBody(f, cx, cy) {
  if (f.def.paint && f.def.paint(f, cx, cy)) return;
  if (sprDrawAnim(bx, f.anim, Math.round(f.x - cx) + f.w * 0.5, Math.round(f.y - cy) + f.h, f.facing < 0, f.def.pal)) return;
  if (f.def.draw) f.def.draw(f, cx, cy);
  else drawFoePlain(f, cx, cy);
}

// A kind nobody has drawn yet: a solid little body with a lit top, a shaded
// foot and eyes on the side it faces, so it is an enemy and not a missing file.
function drawFoePlain(f, cx, cy) {
  var x = Math.round(f.x - cx), y = Math.round(f.y - cy), w = Math.round(f.w), h = Math.round(f.h);
  var c = foeCol(f, f.def.col || '#8a6f9c');
  bx.fillStyle = '#1b1420'; bx.fillRect(x - 2, y + 4, w + 4, h - 6); bx.fillRect(x + 4, y - 2, w - 8, h + 2);
  bx.fillStyle = c; bx.fillRect(x, y + 6, w, h - 10); bx.fillRect(x + 6, y, w - 12, h - 2);
  bx.fillStyle = 'rgba(255,255,255,0.28)'; bx.fillRect(x + 6, y + 2, w - 12, 4);
  bx.fillStyle = 'rgba(0,0,0,0.28)'; bx.fillRect(x + 2, y + h - 12, w - 4, 8);
  var ex = f.facing > 0 ? x + w - 18 : x + 6, ey = y + Math.round(h * 0.28);
  bx.fillStyle = '#fff6dd'; bx.fillRect(ex, ey, 5, 7); bx.fillRect(ex + 7, ey, 5, 7);
  bx.fillStyle = '#1b1420'; bx.fillRect(ex + (f.facing > 0 ? 2 : 0), ey + 2, 3, 4); bx.fillRect(ex + 7 + (f.facing > 0 ? 2 : 0), ey + 2, 3, 4);
}

// How white a hit makes it for a moment, 0 to 1. Something as big as a boss must not flash the picture at every letter of a steady hand:
// three times a second at the most, and never so white that one cannot see what he is about to do.
function foeWhite(f) {
  if (!f.alive || f.flash <= 0.62) return 0;
  if (!f.def.boss && f.w < TS * 5) return 1;
  var t = Things.now;
  if (!(t >= f.whiteT && t - f.whiteT <= 0.36)) f.whiteT = t;
  return t - f.whiteT < 0.1 ? 0.45 : 0;
}

// How tall something is that was jumped on, t seconds before it is itself again: flat, held for a moment, up past itself, and still.
function squashShape(t) {
  var k = Math.min(1, t / SQUASH);
  if (k > 0.7) return 0.6;
  if (k > 0.4) return 0.6 + (0.7 - k) / 0.3 * 0.5;
  return 1 + Math.sin(k / 0.4 * Math.PI * 1.5) * (k / 0.4) * -0.1;
}
function drawFoe(f, cx, cy) {
  var tell = foeTelling(f) || foeFiring(f), white = foeWhite(f);
  var mx = f.x - cx + f.w * 0.5, foot = f.y - cy + f.h, shaped = false;

  if (f.def.under) f.def.under(f, cx, cy);              // a string, a shadow: behind it, and never lit up by a tell

  if (!f.alive) {
    // Beaten. On its back and falling, or its painted end where it stands; it
    // blinks out over the last few frames, except a boss, who stays down.
    if (!f.def.boss && f.dieT < 0.16 && (Math.floor(f.dieT * 30) & 1)) return;
    if (f.dieFlip) {
      bx.save(); shaped = true;
      bx.translate(0, Math.round(foot * 2 - f.h)); bx.scale(1, -1);
    }
  } else if (f.squashT > 0) {
    // Down hard, then a little too tall, then itself again.
    var s = squashShape(f.squashT);
    if (f.def.boss) s = 1 + (s - 1) * 0.3;              // a giant gives a little, he does not go flat
    bx.save(); shaped = true;
    bx.translate(Math.round(mx), Math.round(foot)); bx.scale(1 + (1 - s) * 0.7, s); bx.translate(-Math.round(mx), -Math.round(foot));
  }

  if ((tell || white) && typeof document !== 'undefined') drawFoeCut(f, cx, cy, tell, white);
  else drawFoeBody(f, cx, cy);
  if (shaped) bx.restore();
  if (f.alive && f.def.over) f.def.over(f, cx, cy);        // aim lines and marks: as long as they like, never cut to its outline
  if (tell > 0) drawFoeGlint(f, cx, cy, tell);
  if (f.alive && f.stunT > 0) drawFoeStars(f, cx, cy);
}

function drawFoeCut(f, cx, cy, tell, white) {
  var pad = Math.max(f.def.boss ? 180 : 96, Math.ceil(f.w * 0.5)), w = Math.ceil(f.w) + pad * 2, h = Math.ceil(f.h) + pad * 2;
  foeCutFit(w, h);
  var x = Math.round(f.x - cx) - pad, y = Math.round(f.y - cy) - pad, main = bx, a = FoeCut.a.getContext('2d');
  a.clearRect(0, 0, FoeCut.w, FoeCut.h);
  a.imageSmoothingEnabled = false;
  bx = a;
  try { drawFoeBody(f, Math.round(f.x) - pad, Math.round(f.y) - pad); }
  finally { bx = main; }
  if (tell) {
    // The beat quickens: slow enough to notice, then too fast to miss.
    var left = f.fireW || f.tellT, beat = Math.sin((tell * tell * 9 + tell * 3) * (f.fireW ? f.def.fire.tell || 0.6 : f.tellDur) * Math.PI * 2) > -0.2;
    var rim = foeCutTint(tell > 0.8 ? '#ffffff' : beat ? '#ffcf3f' : '#d9482f'), o = beat || left < 0.15 ? 3 : 2;
    bx.drawImage(rim, x - o, y); bx.drawImage(rim, x + o, y); bx.drawImage(rim, x, y - o); bx.drawImage(rim, x, y + o);
    bx.drawImage(rim, x - 2, y - 2); bx.drawImage(rim, x + 2, y - 2); bx.drawImage(rim, x - 2, y + 2); bx.drawImage(rim, x + 2, y + 2);
  }
  bx.drawImage(FoeCut.a, x, y);
  if (white) { var was = bx.globalAlpha; bx.globalAlpha = was * white; bx.drawImage(foeCutTint('#ffffff'), x, y); bx.globalAlpha = was; }
}

// The last quarter of a wind-up: a star at the front of its head. Now.
function drawFoeGlint(f, cx, cy, tell) {
  if (tell < 0.75) return;
  var k = Math.sin((tell - 0.75) * 4 * Math.PI), r = Math.round(5 + 11 * k);
  var x = Math.round(f.x - cx + f.w * (f.facing > 0 ? 0.82 : 0.18)), y = Math.round(f.y - cy + f.h * 0.2);
  bx.fillStyle = '#fff3c4';
  bx.fillRect(x - r, y - 1, r * 2, 2); bx.fillRect(x - 1, y - r, 2, r * 2);
  bx.fillStyle = '#ffffff';
  bx.fillRect(x - (r >> 1), y - 2, r, 4); bx.fillRect(x - 2, y - (r >> 1), 4, r);
}

// Three stars going round a sore head.
function drawFoeStars(f, cx, cy) {
  var mx = f.x - cx + f.w * 0.5, y = f.y - cy - 8, r = Math.min(30, f.w * 0.45 + 4);
  for (var i = 0; i < 3; i++) {
    var a = f.stunT * 9 + i * Math.PI * 2 / 3, sx = Math.round(mx + Math.cos(a) * r), sy = Math.round(y + Math.sin(a) * 5);
    var big = Math.sin(a) > -0.3 ? 2 : 1;
    bx.fillStyle = '#7a4a12'; bx.fillRect(sx - 4 - big, sy - 2, 8 + big * 2, 4); bx.fillRect(sx - 2, sy - 4 - big, 4, 8 + big * 2);
    bx.fillStyle = big > 1 ? '#ffe27a' : '#e2a33a'; bx.fillRect(sx - 3 - big, sy - 1, 6 + big * 2, 2); bx.fillRect(sx - 1, sy - 3 - big, 2, 6 + big * 2);
  }
}

function drawFoes(cx, cy) {
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (!f.alive && f.dieT <= 0) continue;
    if (!f.def.boss && (f.x + f.w < cx - 160 || f.x > cx + view.w + 160)) continue;      // a boss out of the picture still marks where it will hit
    drawFoe(f, cx, cy - Math.round(f.footDrop || 0));      // on a slope, his feet on the line (things.js)
  }
}

// --- The boss bar -----------------------------------------------------------
// At the foot of the screen, once his arena has shut: his name, his health with
// the last blow still showing pale behind it, and one pip a phase, lit from the
// phase he is on. Two bosses are two bars.
function drawBossBars() {
  var row = 0;
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (!f.def.boss || !f.s1 || (!f.alive && f.barHp <= 0.002)) continue;
    var k = f.def.bar ? f.def.bar(f) : 1;                  // a kind may let it fade: bar(f), 0 to 1
    if (k <= 0) continue;
    if (k < 1) bx.globalAlpha = k;
    drawBossBar(f, row++);
    bx.globalAlpha = 1;
  }
}

function drawBossBar(f, row) {
  var want = f.alive ? Math.max(0, f.hp) / Math.max(1, f.maxHp) : 0;
  // Fills when the fight starts and after a phase; after a blow it follows down slowly.
  if (f.barHp < want) f.barHp = Math.min(want, f.barHp + 0.022); else f.barHp = Math.max(want, f.barHp - 0.006);
  var w = Math.round(Math.min(380, view.w * 0.46)), x = Math.round((view.w - w) * 0.5), y = view.h - 26 - row * 44 - Math.round(touchInset('b') * 0.6), h = 10;
  var full = Math.min(want, f.barHp), last = f.phase >= f.def.phases - 1 && f.def.phases > 1;
  var lit = f.flash > 0.5, C = last ? ['#ffe2a0', '#ffb84e', '#f0912c', '#d8741f', '#a84e1c'] : ['#ffc0a8', '#f2705c', '#d8413a', '#bb2f34', '#86202c'], i;
  // His own bar is cut from the same leather and brass as the one at the top.
  uiNip(bx, x - 8, y - 6, w + 16, h + 14, 2, 'rgba(12,5,4,0.45)');
  uiNip(bx, x - 8, y - 8, w + 16, h + 14, 2, '#0c0504'); uiNip(bx, x - 6, y - 6, w + 12, h + 10, 2, '#7c3a16');
  uiRect(bx, x - 4, y - 6, w + 8, 2, '#e2a04e'); uiRect(bx, x - 2, y - 2, w + 4, h + 4, '#0c0504');
  uiRect(bx, x, y, w, h, '#33100f'); uiRect(bx, x, y + h - 2, w, 2, '#4a1a16');
  uiRect(bx, x, y, w * f.barHp, h, '#ffe9b8');
  var fw = Math.round(w * full);
  for (i = 0; i < 5; i++) uiRect(bx, x, y + i * h / 5, fw, h / 5, lit ? '#ffffff' : C[i]);
  for (i = 1; i < 4; i++) uiRect(bx, x + w * i / 4 - 1, y, 2, h, 'rgba(12,5,4,0.35)');
  for (var ph = 0; ph < f.def.phases && f.def.phases > 1; ph++) {                                   // a wax seal for every round he has left
    var px = x + w - 14 - (f.def.phases - 1 - ph) * 18, py = y - 26, on = ph >= f.phase && f.alive;
    uiNip(bx, px - 2, py - 2, 18, 16, 4, '#0c0504');
    uiNip(bx, px, py, 14, 12, 2, on ? (ph === f.phase ? '#e0483a' : '#a83030') : '#4a3228');
    if (on) { uiRect(bx, px + 2, py + 8, 10, 2, '#7c1f28'); uiRect(bx, px + 4, py + 4, 6, 4, '#7c1f28'); uiRect(bx, px + 2, py + 2, 4, 2, '#ffb9a0'); }
  }
  var name = bossNameArt(f.def.name);
  if (name) bx.drawImage(name, x - 6, y - 8 - name.height);            // on top of the bar's frame, whatever size the letters are cut
}

// The name in the game's own small letters, white with a dark edge, cut once.
var BossNames = Object.create(null);
function bossNameArt(s) {
  if (BossNames[s] !== undefined) return BossNames[s];
  if (typeof lfMask !== 'function') return (BossNames[s] = null);
  var m = lfMask(LF_UI, s, 2).canvas, c = lfCanvas(m.width * 2, m.height * 2), g = lfCtx(c);
  g.drawImage(lfTint(lfDilate(m, 1), '#0b0f18', 0, 0), 0, 0, c.width, c.height);
  g.drawImage(lfTint(m, '#f4f1e6', 0, 0), 0, 0, c.width, c.height);
  return (BossNames[s] = c);
}

// HIS NAME IS SLAPPED ON THE PICTURE LIKE A LABEL ON A PARCEL, once a level, half a second after his door has fallen: whoever was looking at
// the door looks up. bossWake() in js/enemy.js starts it; it reads nothing and changes nothing in the game.
var BossTag = { level: null, at: 0, name: '', hit: false }, BossTags = Object.create(null);
function bossTagStart(f) {
  if (BossTag.level === World.t || !f.def.name) return;
  BossTag.level = World.t; BossTag.at = Things.now + 0.55; BossTag.name = f.def.name; BossTag.hit = false;
}
function drawBossTag() {
  var t = Things.now - BossTag.at, img, up, s;
  if (BossTag.level !== World.t || t < 0 || t > 2.2 || !(img = bossTagArt(BossTag.name))) return;
  if (!BossTag.hit) { BossTag.hit = true; sfx('tallyGrade'); feelShake(0.35); }
  up = t > 1.85 ? (t - 1.85) / 0.35 : 0; s = t < 0.1 ? 2.4 - t * 14 : 1;                 // down on it like a fist, off again like a sticker
  s *= Math.min(1, (view.w - 60) / (img.width * 2));
  bx.save(); bx.globalAlpha = Math.max(0, Math.min(1, 0.35 + t * 7) * (1 - up));
  bx.translate(Math.round(view.w / 2), Math.round(view.h * 0.235 - up * up * 70)); bx.scale(s, s);
  bx.drawImage(img, -img.width, -img.height, img.width * 2, img.height * 2);
  bx.restore();
}
function bossTagArt(s) {
  if (BossTags[s] !== undefined) return BossTags[s];
  if (typeof lfMask !== 'function') return (BossTags[s] = null);
  var m = lfMask(LF_DISPLAY, s, 0).canvas, w = m.width + 40, h = m.height + 22, c = lfCanvas(w, h), g = lfCtx(c), i, k, o, r, R;
  g.fillStyle = '#1a2230'; g.fillRect(0, 2, w, h - 2);
  g.fillStyle = '#fff6e0'; g.fillRect(2, 2, w - 4, h - 6); g.fillStyle = '#e6d3ac'; g.fillRect(2, h - 6, w - 4, 2);
  for (i = 5; i < w - 6; i += 7) for (k = 0; k < 2; k++) {                                // the holes along its edges, as round a postage stamp
    g.clearRect(i, k ? h - 3 : 2, 4, k ? 3 : 2); g.fillStyle = '#1a2230'; g.fillRect(i - 1, k ? h - 5 : 3, 6, 2); if (!k) g.clearRect(i, 0, 4, 3);
  }
  g.fillStyle = '#b8282c'; g.fillRect(8, 7, w - 16, 1); g.fillRect(8, h - 9, w - 16, 1); g.fillRect(8, 7, 1, h - 15); g.fillRect(w - 9, 7, 1, h - 15);
  g.drawImage(lfTint(m, '#7c1a24', 0, 0), 20, 11); g.drawImage(lfTint(m, '#c8322e', 0, 0), 20, 10);
  g.fillStyle = 'rgba(48,64,110,0.55)';                                                  // the postmark, half over the corner
  for (r = 9; r < 16; r += 5) for (i = 0; i < 96; i++) g.fillRect(Math.round(w - 24 + Math.cos(i * 0.0654) * r), Math.round(h * 0.5 + Math.sin(i * 0.0654) * r), 1, 1);
  for (k = -2; k < 3; k++) for (i = 0; i < 26; i++) g.fillRect(w - 40 - i, Math.round(h * 0.5 + k * 4 + Math.sin(i * 0.6)), 1, 1);
  R = lfCanvas(w + 12, h + Math.ceil(w * 0.07) + 8); o = lfCtx(R);
  o.translate(R.width / 2, R.height / 2); o.rotate(-0.055); o.drawImage(c, -w / 2, -h / 2);
  return (BossTags[s] = R);
}

// --- Items, the package in flight, and the checkpoint ----------------------

var ITEM_CLIP = ['item.thick', 'item.bag', 'item.express', 'item.rye', 'item.gummy', 'item.package', 'item.letter'];

function drawItem(it, cx, cy) {
  var x = Math.round(it.x - cx), y = Math.round(it.y - cy);
  var clip = ITEM_CLIP[it.kind];
  var u = TS / 16;                                  // the pickups were authored at TS = 16
  if (it.kind === IT_LETTER) { drawLetter(it, x + it.w * 0.5, y + it.h * 0.5); return; }
  if (PowerKinds[it.kind]) { drawPower(it, x + (it.w >> 1), y + (it.h >> 1)); return; }
  // Anchored centre-bottom on the item's own box, so the art follows ITEM_BOX.
  if (sprHas(clip) && sprDraw(bx, clip, Math.floor(it.bob * 2), x + it.w * 0.5, y + it.h, false)) return;
  // A soft cross of light under everything, so a pickup reads from across the
  // screen rather than having to be looked for.
  bx.globalAlpha = 0.20 + 0.10 * Math.sin(it.bob * 1.7);
  bx.fillStyle = PAL.itemGlow;
  bx.fillRect(x - 2 * u, y + 4 * u, 18 * u, 6 * u);
  bx.fillRect(x + 4 * u, y - 2 * u, 6 * u, 18 * u);
  bx.globalAlpha = 1;

  switch (it.kind) {
    case IT_THICK:                                  // a fat envelope
      bx.fillStyle = PAL.mail; bx.fillRect(x, y + 1 * u, 14 * u, 11 * u);
      bx.fillStyle = PAL.mailFlap; bx.fillRect(x, y + 1 * u, 14 * u, 2 * u);
      bx.fillRect(x, y + 6 * u, 14 * u, 2 * u);
      bx.fillStyle = PAL.itemGlow; bx.fillRect(x + 5 * u, y + 3 * u, 4 * u, 3 * u);
      break;
    case IT_BAG:                                    // the satchel: a spare life
      bx.fillStyle = PAL.satchel; bx.fillRect(x, y + 3 * u, 14 * u, 9 * u);
      bx.fillStyle = PAL.bagDark; bx.fillRect(x, y + 3 * u, 14 * u, 2 * u);
      bx.fillRect(x + 5 * u, y + 5 * u, 4 * u, 7 * u);
      bx.fillStyle = PAL.satchel; bx.fillRect(x + 3 * u, y, 8 * u, 3 * u);
      break;
    case IT_EXPRESS:                                // an envelope in a hurry
      bx.fillStyle = PAL.mail; bx.fillRect(x + 3 * u, y + 2 * u, 11 * u, 9 * u);
      bx.fillStyle = '#9fe8b0'; bx.fillRect(x + 3 * u, y + 2 * u, 11 * u, 2 * u);
      bx.fillRect(x, y + 4 * u, 3 * u, 1 * u); bx.fillRect(x - 1 * u, y + 7 * u, 4 * u, 1 * u);
      break;
    case IT_RYE:                                    // the glass
      bx.fillStyle = PAL.glass; bx.fillRect(x + 3 * u, y + 3 * u, 8 * u, 9 * u);
      bx.fillStyle = '#f2d9a8'; bx.fillRect(x + 3 * u, y + 3 * u, 8 * u, 2 * u);
      bx.fillStyle = PAL.mail; bx.fillRect(x + 4 * u, y + 1 * u, 2 * u, 3 * u);
      break;
    case IT_GUMMY:                                  // a packet of worms
      bx.fillStyle = '#d8e4f2'; bx.fillRect(x + 1 * u, y + 2 * u, 12 * u, 10 * u);
      bx.fillStyle = PAL.gummy;
      bx.fillRect(x + 3 * u, y + 4 * u, 2 * u, 6 * u); bx.fillRect(x + 6 * u, y + 5 * u, 2 * u, 5 * u);
      bx.fillStyle = '#6ad0a0'; bx.fillRect(x + 9 * u, y + 4 * u, 2 * u, 6 * u);
      break;
    default:                                        // the parcel
      bx.fillStyle = PAL.parcel; bx.fillRect(x + 1 * u, y + 2 * u, 12 * u, 10 * u);
      bx.fillStyle = PAL.parcelTape;
      bx.fillRect(x + 5 * u, y + 2 * u, 3 * u, 10 * u); bx.fillRect(x + 1 * u, y + 6 * u, 12 * u, 3 * u);
      break;
  }
}

// The lost letter: bigger than anything else he picks up, and slowly turning over
// on itself so it catches the eye across a screen. One he already has at home is
// only its outline: still there, and nothing to go out of your way for.
var LETTER_W = [26, 22, 12, 4, 12, 22];
function drawLetter(it, x, y) {
  var had = typeof Flow !== 'undefined' && Flow.on && saveLetterHas(LevelCur.id, it.n);
  var f = Math.floor(it.bob * 1.6) % 6, w = LETTER_W[f], h = 20, x0 = Math.round(x) - (w >> 1), y0 = Math.round(y) - 10, i;
  bx.globalAlpha = had ? 0.45 : 1;
  if (!had) {
    bx.globalAlpha = 0.35; bx.fillStyle = PAL.itemGlow;
    var g = 2 + ((it.bob * 2) & 1) * 2;
    bx.fillRect(x0 - 4 - g, y0 + 6, w + 8 + 2 * g, 8); bx.fillRect(Math.round(x) - 5, y0 - 4 - g, 10, h + 8 + 2 * g);
    bx.globalAlpha = 1;
  }
  bx.fillStyle = '#2a1a10'; bx.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
  bx.fillStyle = had ? '#8f8577' : '#fbf4e2'; bx.fillRect(x0, y0, w, h);
  if (w > 10) {
    bx.fillStyle = had ? '#6d6458' : '#cdb88f';
    bx.fillRect(x0, y0 + h - 2, w, 2);
    if (f < 2 || f === 5) {                          // the back: the flap and the seal
      for (i = 0; i < w / 2; i += 2) { bx.fillRect(x0 + i, y0 + Math.round(i * 0.8), 2, 2); bx.fillRect(x0 + w - 2 - i, y0 + Math.round(i * 0.8), 2, 2); }
      if (!had) { bx.fillStyle = '#b8402f'; bx.fillRect(Math.round(x) - 3, y0 + 8, 6, 6); bx.fillStyle = '#e07a5c'; bx.fillRect(Math.round(x) - 3, y0 + 8, 2, 2); }
    } else { bx.fillRect(x0 + 2, y0 + 8, w - 6, 2); bx.fillRect(x0 + 2, y0 + 12, w - 8, 2); }
  }
  bx.globalAlpha = 1;
}

function drawItems(cx, cy) {
  for (var i = 0; i < Items.n; i++) drawItem(Items.a[i], cx, cy);
}

function drawNades(cx, cy) {
  var u = TS / 16;                       // authored at TS = 16
  for (var i = 0; i < Nade.n; i++) {
    var g = Nade.a[i];
    var x = Math.round(g.x - cx), y = Math.round(g.y - cy);
    // It blinks faster as the fuse runs down. That is the only warning it gives.
    var hot = g.fuse < 0.45 && (Math.floor(g.fuse * 22) & 1);
    if (g.fuse < 0.45) { if (sprDraw(bx, 'shot.packageLit', hot ? 1 : 0, x, y + 16, false)) continue; }
    else if (sprDraw(bx, 'shot.package', ((g.spin || 0) / (Math.PI * 0.5)) | 0, x, y + 16, false)) continue;
    bx.fillStyle = hot ? '#fff0c2' : PAL.parcel;
    bx.fillRect(x - 4 * u, y - 4 * u, 9 * u, 8 * u);
    bx.fillStyle = hot ? '#ff9a5e' : PAL.parcelTape;
    bx.fillRect(x - 1 * u, y - 4 * u, 3 * u, 8 * u);
    bx.fillRect(x - 4 * u, y - 1 * u, 9 * u, 3 * u);
  }
}

// The checkpoint. A mailbox, and the flag going up is the whole message.
// One per checkpoint. The body below was written for a single global Check and
// still reads that way: the loop simply points Check-shaped drawing at each
// entry of Checks in turn, so not a line of the mailbox itself had to change.
function drawCheckpoint(cx, cy) {
  if (!Check.armed) return;
  for (var ci = 0; ci < Checks.length; ci++) drawOneCheckpoint(Checks[ci], cx, cy);
}

// What stands on a thing whose floor lies up to three quarters of a tile below its row (a track cart's does) is drawn down there: how far, in px.
function drawOnto(x, feet) {
  if (typeof Things === 'undefined' || isBlocking(tileAt(Math.floor(x / TS), Math.floor((feet + 1) / TS)))) return 0;
  for (var i = 0; i < Things.n; i++) {
    var s = Things.a[i].sf;
    if (s && s.on && !Things.a[i].gone && s.y0 === s.y1 && x >= s.x0 && x <= s.x1 && s.y0 > feet && s.y0 <= feet + TS * 0.75) return s.y0 - feet;
  }
  return 0;
}

function drawOneCheckpoint(Check, cx, cy) {
  if (rideOver(Check.x + Check.w * 0.5, Check.y + Check.h)) return;
  var x = Math.round(Check.x - cx), y = Math.round(Check.y + drawOnto(Check.x + Check.w * 0.5, Check.y + Check.h) - cy);
  if (x < -TS * 2 || x > view.w + TS * 2) return;
  var w = Check.w, h = Check.h;
  var u = TS / 16;                       // authored at TS = 16, against Check.w/Check.h
  if (sprDraw(bx, 'prop.mailbox', Check.flag >= 0.5 ? 1 : 0, x + (w >> 1), y + h, false)) {
    if (Check.flag >= 1) {
      bx.globalAlpha = 0.5 + 0.3 * Math.sin(Check.flag * 6 + Items.n);
      bx.fillStyle = PAL.itemGlow;
      bx.fillRect(x - 1 * u, y + 1 * u, w + 2 * u, 1 * u);
      bx.globalAlpha = 1;
    }
    return;
  }
  bx.fillStyle = PAL.post;
  bx.fillRect(x + (w >> 1) - 2 * u, y + 10 * u, 4 * u, h - 10 * u);
  bx.fillStyle = Check.hit ? PAL.boxBody : PAL.boxDark;
  bx.fillRect(x, y + 2 * u, w, 11 * u);
  bx.fillStyle = Check.hit ? '#5f93cf' : PAL.post;
  bx.fillRect(x, y + 2 * u, w, 2 * u);
  bx.fillStyle = PAL.boxDark;
  bx.fillRect(x + 1 * u, y + 7 * u, w - 2 * u, 2 * u);

  var fl = Check.flag;
  var fx = x + w - 1 * u, fy = Math.round(y + 10 * u - fl * 9 * u);
  bx.fillStyle = PAL.post;
  bx.fillRect(fx, fy, 1 * u, Math.round(4 * u + fl * 5 * u));
  bx.fillStyle = PAL.flag;
  bx.fillRect(fx + 1 * u, fy, 5 * u, 3 * u);
  if (fl >= 1) {
    bx.globalAlpha = 0.5 + 0.3 * Math.sin(Check.flag * 6 + Items.n);
    bx.fillStyle = PAL.itemGlow;
    bx.fillRect(x - 1 * u, y + 1 * u, w + 2 * u, 1 * u);
    bx.globalAlpha = 1;
  }
}

// The pickup: where the truck stops for him in a level with no boss
// (2026-09-26). A post with the truck on its sign, and the bay the truck parks
// in painted on the road beyond it — the same stretch stageFinish parks it on
// (pickupAnchor + TUNE.truckPark), so a player reads "the truck stops here"
// before it ever arrives. Placeholder like all furniture here: drawn from the
// truck's own livery colours until a sheet is painted for it.
//
// Not drawn while a boss still stands between him and it, because it does
// nothing then (pickupLive in world.js) and a stop that never stops
// would be a lie on the street.
function drawPickup(cx, cy) {
  if (typeof pickupLive !== 'function' || !pickupLive()) return;
  var pk = World.pickup, u = TS / 16;                  // authored at TS = 16, like the rest
  var x = Math.round(pk.tx * TS + TS * 0.5 - cx), y = Math.round(pk.ty * TS - cy);
  if (x < -TS * 10 || x > view.w + TS * 2) return;

  // The bay: dashes along the kerb edge of the road, from the post to where the truck's door will be, and a bar across each end.
  // Only where there is a road: a train roof and a cloud have no kerb.
  if (!/^w(0[3-9]|10)-/.test(LevelCur.id || '')) {
    var an = pickupAnchor(pk);
    var bay1 = Math.round(an.x + TUNE.truckPark + TUNE.truckDoorX + TUNE.bodyW - cx);
    bx.fillStyle = PAL.yellow;
    for (var dx = x + TS; dx < bay1; dx += 10 * u) bx.fillRect(dx, y, Math.min(6 * u, bay1 - dx), 1 * u);
    bx.fillRect(x + TS, y, 1 * u, 3 * u);
    bx.fillRect(bay1 - 1 * u, y, 1 * u, 3 * u);
  }
  // The post, and the round sign on it above his head: he stands at the stop, so a sign at head height is a sign his cap covers.
  bx.drawImage(mailStop(), x - 24, y - 128);
}

// The mail stop: a blue disc with an envelope on a white post, the same sign the truck wears. Drawn once, pixel by pixel.
var MAIL_STOP = null;
function mailStop() {
  if (MAIL_STOP) return MAIL_STOP;
  var c = document.createElement('canvas'), g = c.getContext('2d'), i, j, r; c.width = 48; c.height = 128;
  var box = function (col, x, y, w, h) { g.fillStyle = col; g.fillRect(x, y, w, h); };
  box('#1c1626', 20, 44, 8, 84); box('#d0ccc4', 21, 44, 6, 83); box('#f4f0e6', 22, 44, 2, 83); box('#98a0ac', 25, 44, 2, 83);
  box('#1c1626', 14, 120, 20, 8); box('#585468', 15, 121, 18, 6); box('#98a0ac', 15, 121, 18, 2);
  for (i = 0; i < 48; i++) for (j = 0; j < 48; j++) {
    r = Math.sqrt((i - 23.5) * (i - 23.5) + (j - 23.5) * (j - 23.5)); if (r > 23.6) continue;
    box(r > 22.4 ? '#1c1626' : r > 19 ? '#f4f0e6' : r > 18 ? '#1f3f74' : i + j < 34 ? '#5a90c8' : i + j < 62 ? '#2f5f9f' : '#1f3f74', i, j, 1, 1);
  }
  box('#1c1626', 11, 15, 26, 18); box('#f4f0e6', 12, 16, 24, 16); box('#d0ccc4', 12, 30, 24, 2);
  for (i = 0; i < 12; i++) { j = 16 + Math.round(i * 0.75); box('#585468', 12 + i, j, 1, 2); box('#585468', 35 - i, j, 1, 2); }
  return MAIL_STOP = c;
}

// HIS RIDE. The mail truck, and in the other worlds whatever carries the same white box: a rail trolley, a boat on wheels, a small
// airship. A world's own is the clip 'w03.ride' and so on, 'ride.truck' is everybody's. Eight cells: 0 to 3 driving, 4 to 7 the
// shutter going up. The shutter is in the middle of the cell, so that middle goes where he stands when he hops out (js/stage.js).
// It always faces right: it comes, backs off behind him while he starts running, backs in again at the end and drives away.
// Generic livery only — it is OUR postal service, and a real one's marks are a rights question nobody needs.
function rideClip() {
  var m = /^(w\d\d)-/.exec(LevelCur.id || ''), c = m && SPR.clips[m[1] + '.ride'] ? m[1] + '.ride' : 'ride.truck';
  return SPR.clips[c] && sprHas(c) ? c : '';
}
// Does his ride stand in front of this spot? The first mailbox of a level is where it stops, and its post looked out from under the floor.
function rideOver(x, foot) {
  if (typeof Stage === 'undefined') return false;                    // in the editor nobody drives up
  var play = Stage.phase === ST_PLAY;
  if (Stage.phase === ST_LEAVE || (play && !(Stage.away >= 0 && Stage.away < 3)) || Math.abs(Stage.truckY - foot) > 4 || !rideClip()) return false;
  var t = play ? Math.max(0, Stage.away - 0.55) : 0, wx = play ? Stage.truckTo - 260 * t * t : Stage.truckX;
  return Math.abs(x - wx - TUNE.truckDoorX - P.w * 0.5) < 96;
}
function rideWall(c, row) { return isBlocking(tileAt(c, row - 1)) && isBlocking(tileAt(c, row - 2)); }

function drawTruck(cx, cy) {
  var play = Stage.phase === ST_PLAY, wx = Stage.truckX, door = Stage.door;
  if (Stage.phase === ST_LEAVE || (play && !(Stage.away >= 0 && Stage.away < 3))) return;      // out by a door: no ride at all
  var clip = rideClip(), x, y;
  if (clip) {
    if (play) { door = Math.max(0, 1 - Stage.away / 0.4); var t = Math.max(0, Stage.away - 0.55); wx = Stage.truckTo - 260 * t * t; }
    var mid = TUNE.truckDoorX + P.w * 0.5, off = Math.abs(wx - Stage.truckTo), lift = clip === 'w09.ride' ? Math.round(off * 0.3) : 0;
    var fr = off > 0.5 ? ((Math.floor(wx / 26) % 4) + 4) % 4 : 4 + Math.min(3, Math.floor(door * 3.99));
    // It comes out from behind a wall, not through it.
    var row = Math.floor((Stage.truckY - 1) / TS), c0 = Math.floor((Stage.truckTo + mid) / TS), l = -1e6, r = 1e6, c;
    for (c = c0; c > c0 - 30 && c >= 0; c--) if (rideWall(c, row)) { l = (c + 1) * TS; break; }
    for (c = c0; c < c0 + 30 && c < World.w; c++) if (rideWall(c, row)) { r = c * TS; break; }
    x = Math.round(wx + mid - cx); y = Math.round(Stage.truckY + drawOnto(Stage.truckTo + mid, Stage.truckY) - cy) - lift;
    if (x < -200 || x > view.w + 200) return;
    bx.save(); bx.beginPath(); bx.rect(Math.max(-9, l - cx), -400, Math.min(view.w + 9, r - cx) - Math.max(-9, l - cx), 1600); bx.clip();
    sprDraw(bx, clip, fr, x, y, false);
    bx.restore();
    return;
  }
  if (play) return;                                    // the box below is what stands in while the sheet loads
  x = Math.round(Stage.truckX - cx); y = Math.round(Stage.truckY - cy);
  var u = TS / 16;                                     // the truck was authored at TS = 16
  var w = 76 * u, h = 46 * u;
  var top = y - h;
  bx.fillStyle = PAL.truckWheel;                       // wheels
  bx.fillRect(x - 26 * u, y - 9 * u, 16 * u, 9 * u);
  bx.fillRect(x + 12 * u, y - 9 * u, 16 * u, 9 * u);
  bx.fillStyle = PAL.truck;                            // body
  bx.fillRect(x - w * 0.5, top, w, h - 6 * u);
  bx.fillStyle = PAL.truckDark;
  bx.fillRect(x - w * 0.5, y - 10 * u, w, 4 * u);
  bx.fillStyle = PAL.truckStripe;                      // our own stripe, no eagle
  bx.fillRect(x - w * 0.5, top + 14 * u, w, 5 * u);
  bx.fillStyle = PAL.truckGlass;                       // cab
  bx.fillRect(x + w * 0.5 - 20 * u, top + 4 * u, 16 * u, 12 * u);
  // The door, which opens by sliding up.
  var dh = Math.round(24 * u * (1 - Stage.door));
  bx.fillStyle = '#131a24';
  bx.fillRect(x - 6 * u, top + 12 * u, 22 * u, 24 * u);
  bx.fillStyle = PAL.truckDark;
  bx.fillRect(x - 6 * u, top + 12 * u, 22 * u, dh);
  bx.fillStyle = PAL.truck;
  bx.fillRect(x - 6 * u, top + 12 * u + dh, 22 * u, 2 * u);
}

function bossDown() {
  if (Stage.phase < ST_OUTRO_DRIVE) return false;
  for (var i = 0; i < Foes.n; i++) if (Foes.a[i].def.boss && !Foes.a[i].alive) return true;
  return false;
}

function renderWorld(alpha) {
  var cx = Math.round(Cam.prevX + (Cam.x - Cam.prevX) * alpha);
  var cy = Math.round(Cam.prevY + (Cam.y - Cam.prevY) * alpha);
  if (feelDying()) { cx = Math.round(Feel.dcx); cy = Math.round(Feel.dcy); }   // still looking at where he fell
  cx = Math.round(clampCamX(cx + Feel.sx)); cy = Math.round(clampCamY(cy + Feel.sy));
  // A background registered with bgKind() draws its own sky and layers; the
  // light it asks for tints the scene fully and the people lightly (js/looks.js).
  if (!drawBackdrop(cx, cy)) { drawSky(); drawParallax(cx, cy); }
  drawRooms(cx, cy);
  looksLight('scene');
  drawSceneryBack(cx, cy);
  drawGlows(cx, cy, true);
  drawLedgePosts(cx, cy);
  drawThings(cx, cy, alpha, true);
  drawTiles(cx, cy);
  drawStampRooms(cx, cy);
  drawGate(cx, cy);
  drawScenery(cx, cy);
  drawTrees(cx, cy);
  drawDecoys(cx, cy);
  drawBins(cx, cy);
  drawGlows(cx, cy);
  looksLight('who');
  drawCheckpoint(cx, cy);
  drawPickup(cx, cy);
  var late = bossDown();                      // the truck that comes for him parks before the loser, not behind him
  if (!late) drawTruck(cx, cy);
  drawThings(cx, cy, alpha);
  drawItems(cx, cy);
  drawStamps(cx, cy);
  if (Duo.on) duoEach(drawDecoy, cx, cy); else drawDecoy(cx, cy);
  drawFoes(cx, cy);
  if (late) drawTruck(cx, cy);
  drawParts(cx, cy);
  drawToss(cx, cy);
  drawNades(cx, cy);
  drawShots(cx, cy);
  if (Duo.on) duoDraw(cx, cy, alpha);
  else if (Stage.shown) { drawPowersBack(cx, cy, alpha); drawPlayer(cx, cy, alpha); if (!feelDying()) drawPowers(cx, cy, alpha); }
  looksLight('scene');
  drawThingsFront(cx, cy, alpha);
  drawSceneryFront(cx, cy);
  looksLight(null);
  drawBackdropFront(cx, cy);
  drawWeather(cx, cy);
  drawThingsOver(cx, cy);
  drawFeel(cx, cy);
  drawStampPop(cx, cy);
  drawBossBars();
  drawBossTag();
  return { cx: cx, cy: cy };
}
