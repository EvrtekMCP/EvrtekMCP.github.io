'use strict';
// ---------------------------------------------------------------------------
// THE GAMEPAD.
//
// Read once at the top of every frame (padPoll, from main.js). In a level it
// writes its own half of Input, beside the keyboard's and the touch stick's, so
// none of the three can hold another's button down. In a menu it sends the
// keys a menu already understands: whatever works with the arrow keys, Enter
// and Escape works with a pad, and no screen needs to know pads exist.
//
//   d-pad or left stick   eight ways, as the touch stick is
//   bottom button (A)     jump; choose, in a menu
//   left button (X)       throw
//   right shoulder or trigger, held: he runs
//   right button (B)      the special; back, in a menu
//   top button (Y)        the special too: the thumb finds one of them
//   Start                 pause
//
// The standard mapping puts the bottom button at 0 on every pad, whatever is
// printed on it, so the hand learns one layout and only the prompt changes.
// ---------------------------------------------------------------------------

var PAD_ON = 0.32, PAD_OFF = 0.22;   // stick: starts counting past the first, stops under the second
var PAD_JUMP = [0], PAD_TOSS = [2], PAD_RUN = [5, 7], PAD_SPEC = [1, 3], PAD_START = 9;
var PAD_REPEAT_FIRST = 0.38, PAD_REPEAT = 0.12;   // a held direction in a menu

var Pad = {
  index: -1, on: false, kind: 'xbox',       // which pad, is it there, whose names its buttons have
  jump: false, toss: false, spec: false, run: false, start: false, back: false,
  mj: false, ms: false, held: false,        // the two menu buttons; still down from the other side of a menu
  stick: false, x: 0, y: 0, navT: 0, menu: false
};

// Whose buttons are printed on it. The browser gives a name and maker's numbers.
function padKind(id) {
  id = String(id || '').toLowerCase();
  if (/054c|playstation|dualshock|dualsense/.test(id)) return 'ps';
  if (/057e|nintendo|switch|joy-con/.test(id)) return 'nin';
  return 'xbox';
}

function padAny(gp, list) {
  for (var i = 0; i < list.length; i++) {
    var b = gp.buttons[list[i]];
    if (b && (b.pressed || b.value > 0.5)) return true;
  }
  return false;
}

// Is a menu, a card or the title up, rather than the game? flow.js knows; without it,
// the title and the count-up are the only screens there are.
function padInMenu() {
  if (typeof flowOwns === 'function' && Flow.on) return flowOwns();
  if (typeof titleActive === 'function' && titleActive()) return true;
  if (typeof tallyActive === 'function' && tallyActive()) return true;
  return false;
}

function padKey(code, type) {
  var e = new KeyboardEvent(type || 'keydown', { code: code, key: code === 'Space' ? ' ' : code, bubbles: true, cancelable: true });
  (document.activeElement || document.body || window).dispatchEvent(e);
}
// The key handlers note that a key was used; it was not, it was this.
function padTap(code) { padKey(code); padKey(code, 'keyup'); Input.last = 'pad'; }

function padFree(t) {
  if (Pad.jump) btnRelease(Input.jump, t);
  if (Pad.toss) btnRelease(Input.toss, t);
  if (Pad.spec) btnRelease(Input.drink, t);
  if (Pad.run) btnRelease(Input.run, t);
  Pad.jump = Pad.toss = Pad.spec = Pad.run = false;
  Input.px = Input.py = 0;
}

// The pad that is in use: the last one touched, or the only one there.
// ONE PAD CAN BE THERE TWICE: a PlayStation pad through Steam or DS4Windows shows up as itself and as an Xbox one, and both are pressed at
// once. Changing over in the middle of a press let go of the button and pressed it again, every 4 ms. So another pad only takes over
// when this one has lain still for half a second.
function padFind() {
  if (!navigator.getGamepads) return null;
  var list = navigator.getGamepads(), first = null, at = performance.now() / 1000;
  for (var i = 0; list && i < list.length; i++) {
    var g = list[i];
    if (!g || !g.connected || g.buttons.length < 4) continue;
    if (!first) first = g;
    if (i === Pad.index) first = g;
  }
  // In use: a button down, or the stick on the move. A stick that only lies crooked (pedals, a wheel, a worn pad) is nobody playing.
  if (first && first.index === Pad.index) {
    var sx = first.axes[0] || 0, sy = first.axes[1] || 0;
    if (padAny(first, PAD_EVERY) || Math.abs(sx - PadWatch.sx) + Math.abs(sy - PadWatch.sy) > 0.15) { PadWatch.busy = at; PadWatch.sx = sx; PadWatch.sy = sy; }
  }
  if (Pad.on && at - PadWatch.busy < 0.5) return first;
  for (i = 0; list && i < list.length; i++) {
    g = list[i];
    if (g && g.connected && g !== first && g.buttons.length >= 4 && padAny(g, [0, 1, 2, 3, 9])) return g;
  }
  return first;
}

// READ FAR MORE OFTEN THAN IT IS DRAWN (Evrtek, 2026-12-31: "The controllers seem to be losing inputs sometimes"). A pad has no events:
// whatever is pressed and let go between two looks never happened. So padWatch looks every 4 ms, and each press carries its own time.
// A screen that reads the pads itself takes them with padTake, which also has what came and went since it last looked.
var PadWatch = { last: 0, latch: [], seen: false, busy: -1, sx: 0, sy: 0 };
var PAD_EVERY = [0, 1, 2, 3, 4, 5, 6, 7, 9, 12, 13, 14, 15];
function padWatch() {
  if (!PadWatch.seen) return;
  var now = performance.now() / 1000, l = navigator.getGamepads(), i, b, m;
  for (i = 0; l && i < l.length; i++) if (l[i] && l[i].connected) { for (m = 0, b = 0; b < l[i].buttons.length && b < 17; b++) if (padAny(l[i], [b])) m |= 1 << b; PadWatch.latch[i] = PadWatch.latch[i] | m; }
  padPoll(now, 0);
}
function padTake(g) {
  var m = PadWatch.latch[g.index] | 0, b;
  PadWatch.latch[g.index] = 0;
  for (b = 0; b < g.buttons.length && b < 17; b++) if (padAny(g, [b])) m |= 1 << b;
  return m;
}
// Which of the eight ways the stick is pushed, as [x, y].
function padWay(ax, ay) {
  var q = Math.round(Math.atan2(ay, ax) / (Math.PI / 4)) * (Math.PI / 4), x = Math.round(Math.cos(q)), y = Math.round(Math.sin(q));
  // A thumb that runs sinks. Down to 40 degrees below level is still level, as on the touch stick: crawling and dropping have to be meant.
  if (y > 0 && x !== 0 && ay < Math.abs(ax) * 0.84) y = 0;
  return [x, y];
}

function padPoll(now, dt) {
  // How long since the last look, whoever looked: a held direction in a menu counts by it.
  dt = PadWatch.last && now > PadWatch.last && now - PadWatch.last < 0.25 ? now - PadWatch.last : dt; PadWatch.last = now;
  if (navigator.getGamepads && !PadWatch.seen) PadWatch.seen = !!padFind();
  if (typeof Flow !== 'undefined' && Flow.on && (flowTop() === 'join' || flowTop() === 'names')) return;      // those read them all themselves (duo-view.js)
  if (Duo.on) { duoPads(now, dt); return; }
  var gp = padFind();
  if (!gp) {
    if (Pad.on) { padFree(now); Pad.on = false; Pad.index = -1; if (Input.last === 'pad') padLost(); }
    return;
  }
  if (!Pad.on || Pad.index !== gp.index) { padFree(now); Pad.on = true; Pad.index = gp.index; Pad.kind = padKind(gp.id); }
  padRead(gp, now, dt);
}
function padRead(gp, now, dt) {
  // The stick locks to eight ways, like the touch stick, and has two edges: past
  // one it counts, under the other it stops, so a worn stick resting on the line
  // does not chatter.
  var ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, len = Math.sqrt(ax * ax + ay * ay), x = 0, y = 0;
  Pad.stick = len > (Pad.stick ? PAD_OFF : PAD_ON);
  if (Pad.stick) {
    var way = padWay(ax, ay); x = way[0]; y = way[1];
  }
  if (padAny(gp, [14])) x = -1; else if (padAny(gp, [15])) x = 1;
  if (padAny(gp, [12])) y = -1; else if (padAny(gp, [13])) y = 1;

  var j = padAny(gp, PAD_JUMP), t = padAny(gp, PAD_TOSS), s = padAny(gp, PAD_SPEC), st = padAny(gp, [PAD_START]);
  var r = padAny(gp, PAD_RUN);
  if (j || t || s || r || st || x || y) Input.last = 'pad';

  var menu = padInMenu();
  if (menu !== Pad.menu) {
    // Crossing over: let go, and count what is still down as already used, or
    // the press that chose "Continue" is also his first jump.
    padFree(now); Pad.menu = menu; Pad.navT = PAD_REPEAT_FIRST;
    Pad.jump = false; Pad.held = true;
  }
  // Each button for itself: throw held down through a card must not make the jump deaf.
  if (Pad.held) {
    Pad.held = (Pad.held === true ? 7 : Pad.held) & ((j ? 1 : 0) | (t ? 2 : 0) | (s ? 4 : 0));
    if (Pad.held & 1) j = false; if (Pad.held & 2) t = false; if (Pad.held & 4) s = false;
  }

  if (menu) {
    if (x !== Pad.x || y !== Pad.y) { Pad.navT = PAD_REPEAT_FIRST; padNav(x, y); }
    else if (x || y) { Pad.navT -= dt; if (Pad.navT <= 0) { Pad.navT = PAD_REPEAT; padNav(x, y); } }
    if (j && !Pad.mj) padTap('Enter');
    if (s && !Pad.ms) padTap('Escape');
    // Start closes the pause it opened, and is as good as A anywhere else.
    if (st && !Pad.start) padTap(typeof flowTop === 'function' && flowTop() === 'pause' ? 'Escape' : 'Enter');
    Pad.mj = j; Pad.ms = s;
    Input.px = Input.py = 0;
  } else {
    Pad.mj = j; Pad.ms = s;
    Input.px = x; Input.py = y;
    if (j !== Pad.jump) { Pad.jump = j; if (j) btnPress(Input.jump, now); else btnRelease(Input.jump, now); }
    if (t !== Pad.toss) { Pad.toss = t; if (t) btnPress(Input.toss, now); else btnRelease(Input.toss, now); }
    if (s !== Pad.spec) { Pad.spec = s; if (s) btnPress(Input.drink, now); else btnRelease(Input.drink, now); }
    if (r !== Pad.run) { Pad.run = r; if (r) btnPress(Input.run, now); else btnRelease(Input.run, now); }
    if (st && !Pad.start) padTap('Escape');
  }
  Pad.x = x; Pad.y = y; Pad.start = st;
}

function padNav(x, y) {
  if (y) padTap(y < 0 ? 'ArrowUp' : 'ArrowDown');
  else if (x) padTap(x < 0 ? 'ArrowLeft' : 'ArrowRight');
}

// Pulled out, or the battery went, while he was playing with it: pause, so he is
// not standing in the road looking for the cable.
function padLost() {
  if (!padInMenu() && !(typeof Menu !== 'undefined' && Menu.open)) padTap('Escape');
  Input.last = 'keys';
}

// Two motors: the heavy one for the big hits, the light one for all of them.
function padRumble(power, secs) {
  if (!Pad.on || Input.last !== 'pad' || !(TUNE.rumble > 0) || !navigator.getGamepads) return;
  var gp = navigator.getGamepads()[Pad.index], v = gp && gp.vibrationActuator;
  if (!v || !v.playEffect) return;
  power = Math.min(1, power) * TUNE.rumble;
  // Every buzz is a message to the pad, and over Bluetooth it shares the air with the buttons: one at a time, unless it is a bigger one.
  var at = performance.now() / 1000;
  if (at < (Pad.buzz || 0) && power <= Pad.power * 1.3) return;
  Pad.buzz = at + Math.max(0.1, secs); Pad.power = power;             // each his own
  try {
    var p = v.playEffect('dual-rumble', { duration: Math.round(secs * 1000), strongMagnitude: power * power, weakMagnitude: Math.min(1, power * 0.9) });
    if (p && p.catch) p.catch(function () {});
  } catch (e) {}
}

// WHAT TO CALL A BUTTON, for a prompt: 'jump', 'toss', 'drink', 'ok', 'back',
// 'pause', 'move', in the words of whatever he used last.
var PAD_NAME = {
  xbox: { jump: 'A', toss: 'X', drink: 'B', run: 'RB', ok: 'A', back: 'B', pause: 'Menu', move: 'Stick' },
  ps: { jump: 'Cross', toss: 'Square', drink: 'Circle', run: 'R1', ok: 'Cross', back: 'Circle', pause: 'Options', move: 'Stick' },
  nin: { jump: 'B', toss: 'Y', drink: 'A', run: 'R', ok: 'B', back: 'A', pause: '+', move: 'Stick' }
};
var KEY_NAME = { jump: 'Space', toss: 'J', drink: 'K', run: 'Shift', ok: 'Enter', back: 'Esc', pause: 'Esc', move: 'Arrows' };
var TOUCH_NAME = { jump: 'JUMP', toss: 'THROW', drink: 'SPECIAL', ok: 'Tap', back: 'Back', pause: 'Pause', move: 'Stick' };

function inputName(what) {
  var t = Input.last === 'pad' ? PAD_NAME[Pad.kind] : Input.last === 'touch' ? TOUCH_NAME : KEY_NAME;
  return t[what] || what;
}
