'use strict';
// ---------------------------------------------------------------------------
// The on-screen controller.
//
// Drawn on its own overlay canvas at device resolution, so it stays smooth and
// crisp while the game underneath is a chunky upscaled pixel buffer. It only
// redraws when something about it changes, so a still thumb costs nothing.
//
// The left control is a JOYPAD, not a D-pad — his call, so that aiming works
// the way Contra's does. It locks to eight directions rather than reading a
// free angle: a 45 degree lock is something a thumb can actually hit, and a
// free 360 is something a thumb only ever misses. The base also follows the
// thumb: wherever a finger lands on the left half becomes the centre, which is
// how you keep a stick under a thumb that cannot see it.
//
// Right thumb, landscape:
//
//          (DRINK)          DRINK is set apart and higher up — it is the rare
//    (THROW)                button and an accidental one wastes the meter.
//               (JUMP)      JUMP sits nearest the thumb's rest and is biggest.
//                           THROW is one roll to the left of it, so jump-and-
//                           throw is a thumb roll rather than two fingers.
// ---------------------------------------------------------------------------

var Touch = {
  on: false,          // is the touch controller shown
  dirty: true,
  w: 0, h: 0, dpr: 1,
  safe: { l: 0, t: 0, r: 0, b: 0 },
  stick: {
    homeX: 0, homeY: 0,     // where it sits when nobody is holding it
    cx: 0, cy: 0,           // where it actually is right now
    r: 0, knobR: 0, dead: 0,
    active: false, dirX: 0, dirY: 0,
    pid: -1,                // which pointer is holding it, -1 for nobody
    see: 1
  },
  btn: [],            // {id, cx, cy, r, label, down, pid, see}; see: 1 plain, less when something is behind it
  groundY: 0,         // css px: the top of THROW and JUMP. The camera keeps the street above it (camFeetLine)
  show: 1,            // eases to 0 while he plays with a gamepad or the keys
  gear: { cx: 0, cy: 0, r: 0, down: false },
  owners: Object.create(null)   // pointerId -> control key
};

function touchShouldShow() {
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  return (navigator.maxTouchPoints > 0) && coarse;
}

function readSafeArea() {
  var p = document.getElementById('safe-probe');
  if (!p) return;
  var cs = getComputedStyle(p);
  Touch.safe.l = parseFloat(cs.paddingLeft) || 0;
  Touch.safe.t = parseFloat(cs.paddingTop) || 0;
  Touch.safe.r = parseFloat(cs.paddingRight) || 0;
  Touch.safe.b = parseFloat(cs.paddingBottom) || 0;
}

// How far the notch, the rounded corners and the phone's own white bar reach into the PICTURE, in its pixels: what has to be seen or
// pressed stays that far from its edge. Nothing where the picture has black beside it.
function touchInset(side) {
  if (!Touch.on) return 0;
  return Math.max(0, (Touch.safe[side] || 0) - (side === 'l' || side === 'r' ? Fit.ox : Fit.oy)) / Fit.scale;
}

function touchLayout(w, h) {
  Touch.w = w; Touch.h = h;
  readSafeArea();
  var s = Touch.safe;
  // Everything is sized off the short edge, so portrait does not produce
  // buttons the size of dinner plates.
  var m = Math.min(w - s.l - s.r, h - s.t - s.b) * (TUNE.uiScale || 1);
  var by = h - s.b, left = !!TUNE.uiLeft;
  // Everything is placed from the edge its thumb comes from, so the left-handed
  // layout is this one in a mirror, with the notch still on its own side.
  var inner = function (d) { return left ? s.l + d : w - s.r - d; };     // the buttons' side
  var outer = function (d) { return left ? w - s.r - d : s.l + d; };     // the stick's side
  var bx = w - s.r;

  var k = Touch.stick;
  k.r = m * 0.150;
  k.knobR = k.r * 0.40;
  k.dead = k.r * 0.26;
  k.homeX = outer(m * 0.235);
  k.homeY = by - m * 0.235;
  if (!k.active) { k.cx = k.homeX; k.cy = k.homeY; }

  Touch.btn.length = 0;
  // Measured against a 390 px-tall landscape phone: about 24 px of margin at the
  // corner, ~10 px between JUMP and THROW so a thumb roll cannot press both, and
  // DRINK set far enough away that reaching it has to be meant.
  Touch.btn.push({ id: 'jump', cx: inner(m * 0.175), cy: by - m * 0.175, r: m * 0.112, label: 'JUMP', down: false, pid: -1, see: 1 });
  Touch.btn.push({ id: 'toss', cx: inner(m * 0.400), cy: by - m * 0.225, r: m * 0.096, label: 'THROW', down: false, pid: -1, see: 1 });
  Touch.btn.push({ id: 'drink', cx: inner(m * 0.197), cy: by - m * 0.400, r: m * 0.086, label: 'SPECIAL', down: false, pid: -1, see: 1 });
  Touch.groundY = Math.min(Touch.btn[0].cy - Touch.btn[0].r, Touch.btn[1].cy - Touch.btn[1].r) - 2;

  var gr = Math.max(20, m * 0.056);        // the pause button
  // Top RIGHT: the health bar owns the top-left corner now.
  // Below the status bar, which owns the top of the screen now.
  Touch.gear.cx = bx - gr - m * 0.03; Touch.gear.cy = HUD.h + gr + m * 0.02; Touch.gear.r = gr;

  Touch.dirty = true;
}

function hitCircle(c, x, y, slop) {
  var dx = x - c.cx, dy = y - c.cy, rr = c.r + (slop || 0);
  return dx * dx + dy * dy <= rr * rr;
}

// Eight sectors of 45 degrees, each 22.5 either side of its centre. Round() of
// cos and sin at those angles gives exactly -1, 0 or 1, so the snap and the
// input axes are the same thing and nothing has to be re-quantised later.
function stickApply(x, y) {
  var k = Touch.stick;
  var dx = x - k.cx, dy = y - k.cy;
  var nx = 0, ny = 0;
  if (Math.sqrt(dx * dx + dy * dy) >= k.dead) {
    var q = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
    nx = Math.round(Math.cos(q));
    ny = Math.round(Math.sin(q));
    // A thumb that runs sinks. Down to 40 degrees below level is still level: crawling and dropping have to be meant.
    if (ny > 0 && nx !== 0 && dy < Math.abs(dx) * 0.84) ny = 0;
  }
  if (nx !== k.dirX || ny !== k.dirY) Touch.dirty = true;
  k.dirX = nx; k.dirY = ny;
  Input.tx = nx; Input.ty = ny;
}

function stickGrab(x, y, pid) {
  var k = Touch.stick;
  // Re-centre on the thumb, but keep the whole base on screen — and keep it
  // clear of the bottom edge. A stick sitting over the home indicator lets iOS
  // claim the drag as a system gesture, and the release never comes back.
  var lift = k.r * 0.55;
  k.cx = TUNE.uiLeft ? Math.min(Touch.w - Touch.safe.r - k.r, Math.max(Touch.w * 0.5 + k.r * 0.2, x))
                     : Math.max(Touch.safe.l + k.r, Math.min(Touch.w * 0.5 - k.r * 0.2, x));
  k.cy = Math.max(Touch.safe.t + k.r, Math.min(Touch.h - Touch.safe.b - k.r - lift, y));
  k.active = true;
  k.pid = pid;
  stickApply(x, y);
  Touch.dirty = true;
}

function stickRelease() {
  var k = Touch.stick;
  k.active = false;
  k.pid = -1;
  k.cx = k.homeX; k.cy = k.homeY;
  k.dirX = k.dirY = 0;
  Input.tx = Input.ty = 0;
  Touch.dirty = true;
}

// Let go of everything, whoever was holding it. A backgrounded page, a system
// gesture or a lost capture can all swallow the pointerup that would normally
// do this, and a controller that is still holding right when your thumb is not
// on it is the worst bug this file can have.
function touchReleaseAll() {
  var now = performance.now() / 1000;
  for (var k in Touch.owners) delete Touch.owners[k];
  if (Touch.stick.active) stickRelease();
  for (var i = 0; i < Touch.btn.length; i++) {
    var b = Touch.btn[i];
    if (b.down) { b.down = false; btnRelease(touchInputFor(b.id), now); }
    b.pid = -1; b.rolled = false;
  }
  Touch.gear.down = false;
  Touch.dirty = true;
}

// Checked every frame: a control that is held by a pointer nobody is tracking
// any more has been stranded, so drop it. This catches the paths we have not
// thought of as well as the ones we have.
function touchAudit() {
  var k = Touch.stick;
  if (k.active && Touch.owners[k.pid] !== 'stick') stickRelease();
  var now = performance.now() / 1000;
  for (var i = 0; i < Touch.btn.length; i++) {
    var b = Touch.btn[i];
    if (b.down && Touch.owners[b.pid] !== b.id && !(b.rolled && Touch.owners[b.pid])) {
      b.down = false; b.pid = -1; b.rolled = false;
      btnRelease(touchInputFor(b.id), now);
      Touch.dirty = true;
    }
  }
}

function btnByBtnId(id) {
  for (var i = 0; i < Touch.btn.length; i++) if (Touch.btn[i].id === id) return Touch.btn[i];
  return null;
}

function touchInputFor(id) {
  return id === 'jump' ? Input.jump : id === 'toss' ? Input.toss : Input.drink;
}

function installTouch(canvas, hooks) {
  function local(e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  canvas.addEventListener('pointerdown', function (e) {
    var t = performance.now() / 1000;
    if (e.pointerType === 'touch') {
      Input.last = 'touch';
      if (!Touch.on) { Touch.on = true; touchLayout(Touch.w, Touch.h); }
    }
    var p = local(e);

    if (Touch.on && hitCircle(Touch.gear, p.x, p.y, 10)) {
      Touch.owners[e.pointerId] = 'gear'; Touch.gear.down = true; Touch.dirty = true;
      e.preventDefault(); return;
    }
    if (!Touch.on) return;

    for (var i = 0; i < Touch.btn.length; i++) {
      var b = Touch.btn[i];
      if (hitCircle(b, p.x, p.y, b.r * 0.22)) {
        Touch.owners[e.pointerId] = b.id;
        b.down = true; b.pid = e.pointerId; Touch.dirty = true;
        btnPress(touchInputFor(b.id), t);
        e.preventDefault(); return;
      }
    }
    if (TUNE.uiLeft ? p.x > Touch.w * 0.5 : p.x < Touch.w * 0.5) {
      // A fresh thumb on the stick's half ALWAYS takes the stick. One thumb drives
      // it, so there is no case where stealing is wrong — and it means a stick
      // left stranded by a lost release heals the moment you touch it again,
      // instead of staying stuck until the page is reloaded.
      if (Touch.stick.active && Touch.stick.pid !== e.pointerId) {
        delete Touch.owners[Touch.stick.pid];
        stickRelease();
      }
      Touch.owners[e.pointerId] = 'stick';
      stickGrab(p.x, p.y, e.pointerId);
      e.preventDefault();
    }
  }, { passive: false });

  canvas.addEventListener('pointermove', function (e) {
    var who = Touch.owners[e.pointerId];
    if (!who) return;
    var p = local(e);
    if (who === 'stick') { stickApply(p.x, p.y); e.preventDefault(); return; }
    var b = btnByBtnId(who);
    // THE ROLL. The finger has gone from JUMP over to THROW, or back: the other one is pressed as if it had come down there. JUMP stays
    // held while he throws, or every throw in the air would cut his jump short.
    var o = who === 'jump' ? btnByBtnId('toss') : who === 'toss' ? btnByBtnId('jump') : null;
    if (o && hitCircle(o, p.x, p.y, 0)) {
      var now = performance.now() / 1000;
      Touch.owners[e.pointerId] = o.id;
      if (o.down) btnRelease(touchInputFor(o.id), now);
      o.down = true; o.pid = e.pointerId; o.rolled = false; btnPress(touchInputFor(o.id), now);
      if (b.id === 'jump' && b.down) { b.rolled = true; b.pid = e.pointerId; }
      else if (b.down) { b.down = false; btnRelease(touchInputFor(b.id), now); }
      Touch.dirty = true; e.preventDefault(); return;
    }
    if (b && b.down && !hitCircle(b, p.x, p.y, b.r * 0.85)) {
      b.down = false; Touch.dirty = true;
      btnRelease(touchInputFor(b.id), performance.now() / 1000);
    }
    e.preventDefault();
  }, { passive: false });

  function endPointer(e) {
    var who = Touch.owners[e.pointerId];
    if (!who) return;
    delete Touch.owners[e.pointerId];
    var t = performance.now() / 1000;
    if (who === 'stick') { stickRelease(); return; }
    if (who === 'gear') {
      Touch.gear.down = false; Touch.dirty = true;
      if (hitCircle(Touch.gear, local(e).x, local(e).y, 20)) hooks.toggleMenu();
      return;
    }
    var b = btnByBtnId(who);
    if (b) { b.down = false; Touch.dirty = true; btnRelease(touchInputFor(b.id), t); }
    for (var i = 0; i < Touch.btn.length; i++) {                 // and the one this finger had rolled off
      b = Touch.btn[i];
      if (b.rolled && b.pid === e.pointerId) { b.rolled = false; if (b.down) { b.down = false; btnRelease(touchInputFor(b.id), t); } }
    }
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  // Fires when the browser takes the pointer away for its own reasons — the
  // one case where neither pointerup nor pointercancel is guaranteed to arrive.
  canvas.addEventListener('lostpointercapture', endPointer);

  // A page that goes away mid-touch never delivers the release at all.
  window.addEventListener('blur', touchReleaseAll);
  window.addEventListener('pagehide', touchReleaseAll);
  document.addEventListener('visibilitychange', touchReleaseAll);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
}

// --- Drawing ---------------------------------------------------------------

// Is anything he has to see behind this circle: him, or somebody coming at him?
// Boxes in css px against the circle's own box, which is near enough for a fade.
function touchCovers(b, cam) {
  var k = Fit.scale, x0 = (b.cx - b.r - Fit.ox) / k + cam.cx, x1 = (b.cx + b.r - Fit.ox) / k + cam.cx;
  var y0 = (b.cy - b.r - Fit.oy) / k + cam.cy, y1 = (b.cy + b.r - Fit.oy) / k + cam.cy;
  if (Stage.shown && P.x + P.w > x0 && P.x < x1 && P.y + P.h > y0 && P.y < y1) return true;
  for (var i = 0; i < Foes.n; i++) {
    var f = Foes.a[i];
    if (f.alive && f.x + f.w > x0 && f.x < x1 && f.y + f.h > y0 && f.y < y1) return true;
    if (f.alive && f.s1 && f.def.marks && f.def.marks(f, x0, y0, x1, y1)) return true;      // or the place where a boss is about to strike
  }
  for (i = 0; i < Shots.n; i++) { f = Shots.a[i]; if (f.x + 12 > x0 && f.x - 12 < x1 && f.y + 12 > y0 && f.y - 12 < y1) return true; }      // or something they threw
  for (i = 0; i < Things.n; i++) { f = Things.a[i]; if (f.def.hurts && !f.gone && f.x + f.w > x0 && f.x < x1 && f.y + f.h > y0 && f.y < y1) return true; }      // or left burning on the floor
  return false;
}

// Once a frame, before drawing: ease each control towards how much of it should show.
function touchFade(cam) {
  var k = Touch.stick, i, b;
  Touch.show += ((Input.last === 'touch' || !Input.anyInputYet ? 1 : 0) - Touch.show) * 0.12;
  k.see += ((touchCovers(k, cam) ? 0.4 : 1) - k.see) * 0.16;
  for (i = 0; i < Touch.btn.length; i++) {
    b = Touch.btn[i];
    b.see += ((touchCovers(b, cam) ? 0.35 : 1) - b.see) * 0.16;
  }
}

// A round leather button with a brass rim, in whole pixels as large as the bar's own, painted once for each size.
var TouchDiscs = Object.create(null);
var TOUCH_LOOK = { up: ['#2c130a', '#3d1c0e', '#54290f', '#c98a48', '#f2c684', '#7c4218'], down: ['#e07a2c', '#f0923a', '#ffb45c', '#fff0c8', '#ffffff', '#c98a48'], base: ['#241009', '#241009', '#34180c', '#8a5a34', '#b9804a', '#5a3018'] };
function touchDisc(c, x, y, r, look) {
  var u = hudPx(), n = Math.max(6, Math.round(2 * r / u)), key = n + look + u, d = TouchDiscs[key], g, i, j, L = TOUCH_LOOK[look];
  if (!d) {
    d = TouchDiscs[key] = document.createElement('canvas'); d.width = d.height = n; g = d.getContext('2d');
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      var X = i + 0.5 - n / 2, Y = j + 0.5 - n / 2, q = n / 2 - Math.sqrt(X * X + Y * Y), up = (-X - Y) / n;       // how far in from the rim, and how much towards the light
      if (q < 0) continue;
      g.fillStyle = q < 1 ? '#0c0504' : q < 3 ? (up > 0.42 ? L[4] : up < -0.42 ? L[5] : L[3]) : q < 4 ? '#0c0504' : q < 5.5 && up > 0.3 ? L[2] : up > -0.12 ? L[1] : L[0];
      g.fillRect(i, j, 1, 1);
    }
  }
  c.imageSmoothingEnabled = false;
  c.drawImage(d, Math.round((x - n * u / 2) * Fit.dpr) / Fit.dpr, Math.round((y - n * u / 2) * Fit.dpr) / Fit.dpr, n * u, n * u);
}

function drawStick(c) {
  var k = Touch.stick, a = TUNE.uiOpacity * k.see * Touch.show;
  c.save();
  c.translate(k.cx, k.cy);

  // Base.
  c.globalAlpha = Math.min(1, a * 1.1);
  touchDisc(c, 0, 0, k.r, 'base');

  // Eight ticks, so the lock is visible rather than something you discover.
  c.globalAlpha = a * 0.75;
  for (var i = 0; i < 8; i++) {
    var ang = i * Math.PI / 4;
    var lit = (Math.round(Math.cos(ang)) === k.dirX && Math.round(Math.sin(ang)) === k.dirY) &&
              (k.dirX !== 0 || k.dirY !== 0);
    c.save(); c.rotate(ang);
    c.fillStyle = lit ? '#ffd27a' : '#c08a52';
    c.globalAlpha = lit ? Math.min(0.95, a + 0.45 * Touch.show) : a * 0.7;
    var tl = lit ? k.r * 0.30 : k.r * 0.18;
    c.fillRect(k.r * 0.60, -k.r * 0.055, tl, k.r * 0.11);
    c.restore();
  }

  // Knob, sitting in the direction actually being read — not where the thumb
  // is. What it shows and what the game receives have to be the same thing.
  var off = (k.dirX || k.dirY) ? k.r * 0.46 : 0;
  var inv = (k.dirX && k.dirY) ? 0.7071 : 1;
  c.globalAlpha = Math.min(0.92, a + 0.30 * k.see * Touch.show);
  touchDisc(c, k.dirX * inv * off, k.dirY * inv * off, k.knobR, k.dirX || k.dirY ? 'down' : 'up');
  c.restore();
}

function drawActionButton(c, b) {
  var s = b.see * Touch.show, a = TUNE.uiOpacity * s;
  c.save();
  c.globalAlpha = b.down ? Math.min(0.95, a + 0.4 * s) : Math.min(0.9, a * 1.25);
  touchDisc(c, b.cx, b.cy, b.r, b.down ? 'down' : 'up');
  c.globalAlpha = b.down ? 0.98 * s : Math.min(0.9, a + 0.42 * s);
  // The game's own letters, as large as the ring lets them be.
  var S = Math.max(1, Math.min(Math.round(b.r * 0.045 * Fit.dpr), Math.floor(b.r * 1.6 * Fit.dpr / uiTextW(b.label, 1)))) / Fit.dpr;
  hudWord(c, b.label, b.cx, b.cy, S, b.down ? '#4a1c08' : '#fff2d8');
  c.restore();
}

function drawSmallButton(c, s) {
  c.save();
  c.globalAlpha = s.down ? 0.85 : Math.max(0.22, TUNE.uiOpacity * 0.75);
  touchDisc(c, s.cx, s.cy, s.r, 'up');
  var u = Math.max(1, Math.round(s.r * 0.13)), i;                      // two bars: pause
  c.globalAlpha = Math.min(1, c.globalAlpha + 0.3);
  c.fillStyle = '#fff2d8'; for (i = -1; i < 2; i += 2) c.fillRect(Math.round(s.cx + i * 2 * u - u), Math.round(s.cy - 3 * u), 2 * u, 6 * u);
  c.restore();
}

function drawTouchUI(c) {
  if (!Touch.on) return;                // Esc is the pause button for everybody else
  drawSmallButton(c, Touch.gear);
  if (Touch.show < 0.02) return;
  drawStick(c);
  for (var i = 0; i < Touch.btn.length; i++) drawActionButton(c, Touch.btn[i]);
}
