'use strict';
// ---------------------------------------------------------------------------
// Boot and the loop.
//
// Fixed 60 Hz simulation, interpolated render. This is not pedantry: a modern
// iPhone runs requestAnimationFrame at 120 Hz and a laptop on battery can drop
// to 30, and if the physics step floats with that then the same jump clears a
// gap on one machine and not on another. The sim never sees a variable dt.
// ---------------------------------------------------------------------------

var STEP = 1 / 60;
var MAX_CATCHUP = 5;

var game, ui, ux;
var Fit = { scale: 1, ox: 0, oy: 0, cssW: 0, cssH: 0, dpr: 1 };
var Redraw = true;          // the canvas was resized since it was last drawn
var acc = 0, lastT = 0, fps = 60, fpsT = 0, fpsN = 0, frameMs = 0;

function hooks() {
  return {
    toggleMenu: flowPause,     // Esc, P, Tab, and the pause button
    tuning: menuToggle,        // F2. The knobs are ours; no screen a player sees leads to them
    // R and the touch restart button. 0.10.2: this is TRY AGAIN now, exactly
    // (tallyRestart, tally.js). It used to reset the people and not the
    // world, so a restart mid-level kept every crate already broken, lost the
    // prizes inside them for good, and the score card added the earlier
    // attempt's crates into the new one (Custos, 2026-12-03). One function for
    // both, so they cannot drift apart again.
    // In the story it is the quick way back to the last flag instead.
    respawn: flowRetry
  };
}

// The game canvas inside the page. Contain rather than stretch: the backbuffer
// width already tracks the screen's aspect, so bars only appear on a shape no
// phone actually has. Called again when a camera zone zooms (camZoom, render.js).
function fitView() {
  var cssW = Fit.cssW, cssH = Fit.cssH;
  resizeView(cssW, cssH);
  var scale = Math.min(cssW / view.ew, cssH / view.eh);
  Fit.scale = scale;
  Fit.ox = (cssW - view.w * scale) * 0.5;
  Fit.oy = (cssH - view.h * scale) * 0.5;
  game.style.width = (game.width * scale) + 'px';
  game.style.height = (game.height * scale) + 'px';
  // With two of them the canvas is always as big as the widest picture, and only its corner is used.
  game.style.clipPath = game.width > view.w || game.height > view.h ? 'inset(0 ' + ((game.width - view.w) * scale) + 'px ' + ((game.height - view.h) * scale) + 'px 0)' : '';
  game.style.left = Fit.ox + 'px';
  game.style.top = Fit.oy + 'px';
}

function layout() {
  Redraw = true;
  var cssW = window.innerWidth, cssH = window.innerHeight;
  // A container can report zero during its own first layout pass. Sizing the
  // canvas to nothing there leaves a blank page that never recovers.
  if (cssW < 2 || cssH < 2) { requestAnimationFrame(layout); return; }
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  // He has turned the phone: let him find his grip again.
  if (Touch.on && Fit.cssW && (Fit.cssW > Fit.cssH) !== (cssW > cssH) && flowPad()) flowPause();
  Fit.cssW = cssW; Fit.cssH = cssH; Fit.dpr = dpr;

  readSafeArea();                  // before the bar is laid out: it starts under the notch
  hudLayout(cssW, cssH);
  fitView();

  ui.width = Math.round(cssW * dpr);
  ui.height = Math.round(cssH * dpr);
  ui.style.width = cssW + 'px';
  ui.style.height = cssH + 'px';
  ux.setTransform(dpr, 0, 0, dpr, 0, 0);

  Touch.w = cssW; Touch.h = cssH;
  touchLayout(cssW, cssH);
  camSnap();
}

function simulate(dt) {
  var now = performance.now() / 1000;
  audioTick(dt);
  // Is this step the level's at all? The title, the map, a menu, the count-up
  // and the half second he is down all belong to js/flow.js, and the world
  // stands still behind them. audioTick is above this on purpose: the music
  // carries on, and the first press is also what lets sound play at all.
  if (flowStep(dt)) return;
  // A hit pause, or the half second in which he goes down: nothing moves.
  if (feelHold(dt)) return;
  levelTick(dt);
  stageStep(dt);
  playerStep(dt, now);
  foesStep(dt);
  itemsStep(dt, now);
  checkStep(dt);
  camStep(dt);
  // THE SOUND READS THE FX FLAGS HERE: after everything that sets them, before
  // drainFx() clears them. From 0.8.0 to 0.9.3 this call sat at the top of the
  // function, where the previous step's drainFx() had already cleared every
  // flag it was looking for — so the jump, the landing, the wall kick, the
  // hurt and every throw were silent (Evrtek, 2026-10-17: "There's no throw
  // sound"). After camStep, so a sound placed in the world is placed against
  // the camera this frame draws.
  audioFromPlayer();
  audioFromWorld();      // the drones' engines
  drainFx();
  partsStep(dt);
}

function drawOverlay(cam) {
  touchAudit();
  ux.clearRect(0, 0, Fit.cssW, Fit.cssH);

  if (TUNE.showLabels) {
    ux.font = '600 12px ui-sans-serif, system-ui, -apple-system, sans-serif';
    ux.textAlign = 'left'; ux.textBaseline = 'alphabetic';
    for (var i = 0; i < World.labels.length; i++) {
      var L = World.labels[i];
      var sx = Fit.ox + (L.x - cam.cx) * Fit.scale;
      var sy = Fit.oy + (L.y - cam.cy) * Fit.scale;
      if (sx < -420 || sx > Fit.cssW + 60 || sy < -40 || sy > Fit.cssH + 40) continue;
      ux.globalAlpha = 0.34;
      ux.fillStyle = '#04070c';
      ux.fillText(L.text, sx + 1, sy + 1);
      ux.globalAlpha = 0.72;
      ux.fillStyle = '#b8d4f0';
      ux.fillText(L.text, sx, sy);
    }
    ux.globalAlpha = 1;
  }

  if (TUNE.showReadout) {
    var pad = Touch.safe.r + 10;
    ux.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ux.textAlign = 'right'; ux.textBaseline = 'top';
    ux.fillStyle = 'rgba(184,212,240,0.85)';
    var y = HUD.h + Touch.gear.r * 2 + 18;
    var lines = [
      Math.round(fps) + ' fps  ' + frameMs.toFixed(1) + ' ms',
      'vx ' + P.vx.toFixed(0) + '  vy ' + P.vy.toFixed(0),
      P.state + '  air jumps ' + P.airJumps,
      'aim ' + P.aimX + ',' + P.aimY + '  mail ' + Toss.n,
      'hp ' + P.hp + '/' + P.hpMax + '  deaths ' + P.deaths,
      'foes ' + Foes.n + '  shots ' + Shots.n + '  items ' + Items.n,
      'hits ' + P.hits + '  thrown ' + P.thrown,
      'touch ' + Object.keys(Touch.owners).length + '  stick ' +
        Touch.stick.dirX + ',' + Touch.stick.dirY
    ];
    for (var k = 0; k < lines.length; k++) ux.fillText(lines[k], Fit.cssW - pad, y + k * 14);
  }

  if (flowTop() !== 'options') drawHudBar(ux);        // that screen needs the whole height
  // The joypad would sit on top of a menu and under the finger going for it.
  if (flowPad()) { if (Touch.on) touchFade(cam); drawTouchUI(ux); }
  Touch.dirty = false;
}

function frame(t) {
  requestAnimationFrame(frame);
  var t0 = performance.now();

  var dt = (t - lastT) / 1000;
  lastT = t;
  if (!(dt > 0)) dt = STEP;
  if (dt > 0.25) dt = 0.25;            // a backgrounded tab must not teleport

  // SIXTY A SECOND, ALL OF IT (Evrtek, 2026-12-31): the steps, the pictures and what the buttons do. A picture is drawn when a step was
  // taken and shows exactly that step, on a faster screen too. A 60 Hz screen never ticks quite evenly; it gets one step a tick.
  if (Math.abs(dt - STEP) < 0.0025) dt = STEP;
  padPoll(performance.now() / 1000, dt);
  acc += dt;
  var steps = 0;
  while (acc >= STEP - 0.0005 && steps < MAX_CATCHUP) { simulate(STEP); acc -= STEP; steps++; }
  if (steps === MAX_CATCHUP) acc = 0;  // stop trying to catch up; drop the time
  fpsT += dt;
  if (!steps && !Redraw) return;
  Redraw = false;

  if (flowCovers()) {
    flowDraw(bx);
    ux.clearRect(0, 0, Fit.cssW, Fit.cssH);   // no HUD, no touch pad, over a screen of its own
  } else {
    var cam = renderWorld(1);
    flowOver(bx);                             // whatever is open on top of the level
    drawOverlay(cam);
  }

  frameMs = performance.now() - t0;
  fpsN++;
  if (fpsT >= 0.5) { fps = fpsN / fpsT; fpsN = 0; fpsT = 0; }
}

// The query string, parsed once. Written out rather than handed to
// URLSearchParams because everything here has to work from a file:// URL on a
// phone browser as well as from the dev server, and a hand-rolled ten lines is
// the same ten lines everywhere.
function queryParams() {
  var q = Object.create(null);
  var s = (location.search || '').replace(/^\?/, '');
  if (!s) return q;
  var parts = s.split('&');
  for (var i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    var eq = parts[i].indexOf('=');
    var k = eq < 0 ? parts[i] : parts[i].slice(0, eq);
    var v = eq < 0 ? '' : parts[i].slice(eq + 1);
    try { q[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' ')); }
    catch (e) { q[k] = v; }
  }
  return q;
}

// WHAT THE ADDRESS OPENS.
//
//   (nothing)                 the title, its menu, and the whole game (js/flow.js)
//   ?unlock=1                 ...with every level open on the map, for testing
//   ?level=<id>               straight into that level, no title: the tools and
//                             the editor's Play button. On its own, by today's
//                             rules: lives, the clock, TRY AGAIN.
//   ?level=<id>&at=<tx>       ...starting at tile <tx> — the editor's Play button
//   ?level=<id>&at=<tx>&aty=<ty>  ...nearest tile <tx>,<ty> (0.9.0: somewhere to
//                             stand no longer has to be ground, so the row matters)
//   ?room=sandbox             the old control sandbox, which is code, not data
//
// A level named that is not loaded falls back to the first one rather than to a
// blank page, and says so in the console. A blank page is the one outcome that
// tells nobody anything.
var BOOT_LEVEL = 'level-1-1';     // also what stands behind the title until he picks

function bootWorld() {
  var q = queryParams();
  // `?sandbox` on its own kept working here for a year and the WORKBENCH notes
  // use `?room=sandbox`; both open it.
  if (q.room === 'sandbox' || q.sandbox !== undefined) {
    buildSandbox(); LevelCur.id = null; LevelCur.at = null; return;
  }

  DRESS = !(q.dress === '0' || q.dress === 'off');   // the street dressing, 0.10.2 (render.js)
  var id = q.level || BOOT_LEVEL;
  var at = (q.at === undefined || q.at === '') ? null : parseInt(q.at, 10);
  var aty = (q.aty === undefined || q.aty === '') ? null : parseInt(q.aty, 10);
  if (levelBuild(id, at, aty)) return;
  console.error('No level "' + id + '" is loaded (index.html loads: ' + levelIds().join(', ') +
                '). Booting ' + BOOT_LEVEL + ' instead.');
  if (levelBuild(BOOT_LEVEL, null)) return;
  console.error('levels/' + BOOT_LEVEL + '.js did not load either — opening the control sandbox.');
  buildSandbox(); LevelCur.id = null; LevelCur.at = null;
}

function boot() {
  game = document.getElementById('game');
  ui = document.getElementById('ui');
  ux = ui.getContext('2d');

  attachBackbuffer(game);
  sprProbe();          // one request decides whether any art exists
  sprWarmAll();        // ask for every sheet now, whichever way he came in
  tuneLoad();
  var q = queryParams(), free = !!(q.level || q.room || q.sandbox !== undefined);
  flowBoot(free, q);
  bootWorld();
  levelReset();
  playerSpawn();
  P.lives = TUNE.startLives | 0;
  P.score = 0;
  if (free && q.duo !== undefined) { duoStart([{ kind: 'keys', index: 0, name: 'keys' }, { kind: 'pad', index: 0, name: 'xbox' }]); duoSpawn(); }      // ?level=..&duo: for trying things out
  foesReset();
  itemsReset();
  checkReset(false);
  stageBegin();

  Touch.on = touchShouldShow();
  menuBuild();
  installKeyboard(hooks());
  setInterval(padWatch, 4);
  installTouch(ui, hooks());

  layout();
  flowSettings(false);  // again, now that there are buttons to size
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', function () { setTimeout(layout, 120); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { lastT = performance.now(); acc = 0; }
  });

  document.title = GAME_TITLE;
  game.setAttribute('aria-label', GAME_TITLE);   // what a screen reader calls the canvas
  var soon = document.getElementById('soon'); if (soon) soon.remove();
  lastT = performance.now();
  requestAnimationFrame(frame);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
