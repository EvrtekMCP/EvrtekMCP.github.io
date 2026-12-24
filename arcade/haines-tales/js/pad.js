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
//   left button (X)       throw; so are the right shoulder and trigger
//   right button (B)      the special; back, in a menu
//   top button (Y)        the special too: the thumb finds one of them
//   Start                 pause
//
// The standard mapping puts the bottom button at 0 on every pad, whatever is
// printed on it, so the hand learns one layout and only the prompt changes.
// ---------------------------------------------------------------------------

var PAD_ON = 0.42, PAD_OFF = 0.30;   // stick: starts counting past the first, stops under the second
var PAD_JUMP = [0], PAD_TOSS = [2, 5, 7], PAD_SPEC = [1, 3], PAD_START = 9;
var PAD_REPEAT_FIRST = 0.38, PAD_REPEAT = 0.12;   // a held direction in a menu

var Pad = {
  index: -1, on: false, kind: 'xbox',       // which pad, is it there, whose names its buttons have
  jump: false, toss: false, spec: false, start: false, back: false,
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
  Pad.jump = Pad.toss = Pad.spec = false;
  Input.px = Input.py = 0;
}

// The pad that is in use: the last one touched, or the only one there.
function padFind() {
  if (!navigator.getGamepads) return null;
  var list = navigator.getGamepads(), first = null;
  for (var i = 0; list && i < list.length; i++) {
    var g = list[i];
    if (!g || !g.connected || g.buttons.length < 4) continue;
    if (!first) first = g;
    if (i === Pad.index) first = g;
  }
  for (i = 0; list && i < list.length; i++) {
    g = list[i];
    if (g && g.connected && g !== first && g.buttons.length >= 4 && padAny(g, [0, 1, 2, 3, 9])) return g;
  }
  return first;
}

function padPoll(now, dt) {
  var gp = padFind();
  if (!gp) {
    if (Pad.on) { padFree(now); Pad.on = false; Pad.index = -1; if (Input.last === 'pad') padLost(); }
    return;
  }
  if (!Pad.on || Pad.index !== gp.index) { padFree(now); Pad.on = true; Pad.index = gp.index; Pad.kind = padKind(gp.id); }

  // The stick locks to eight ways, like the touch stick, and has two edges: past
  // one it counts, under the other it stops, so a worn stick resting on the line
  // does not chatter.
  var ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, len = Math.sqrt(ax * ax + ay * ay), x = 0, y = 0;
  Pad.stick = len > (Pad.stick ? PAD_OFF : PAD_ON);
  if (Pad.stick) {
    var q = Math.round(Math.atan2(ay, ax) / (Math.PI / 4)) * (Math.PI / 4);
    x = Math.round(Math.cos(q)); y = Math.round(Math.sin(q));
  }
  if (padAny(gp, [14])) x = -1; else if (padAny(gp, [15])) x = 1;
  if (padAny(gp, [12])) y = -1; else if (padAny(gp, [13])) y = 1;

  var j = padAny(gp, PAD_JUMP), t = padAny(gp, PAD_TOSS), s = padAny(gp, PAD_SPEC), st = padAny(gp, [PAD_START]);
  if (j || t || s || st || x || y) Input.last = 'pad';

  var menu = padInMenu();
  if (menu !== Pad.menu) {
    // Crossing over: let go, and count what is still down as already used, or
    // the press that chose "Continue" is also his first jump.
    padFree(now); Pad.menu = menu; Pad.navT = PAD_REPEAT_FIRST;
    Pad.jump = false; Pad.held = j || t || s;
  }
  if (Pad.held) { if (!(j || t || s)) Pad.held = false; j = t = s = false; }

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
  try {
    var p = v.playEffect('dual-rumble', { duration: Math.round(secs * 1000), strongMagnitude: power * power, weakMagnitude: Math.min(1, power * 0.9) });
    if (p && p.catch) p.catch(function () {});
  } catch (e) {}
}

// WHAT TO CALL A BUTTON, for a prompt: 'jump', 'toss', 'drink', 'ok', 'back',
// 'pause', 'move', in the words of whatever he used last.
var PAD_NAME = {
  xbox: { jump: 'A', toss: 'X', drink: 'B', ok: 'A', back: 'B', pause: 'Menu', move: 'Stick' },
  ps: { jump: 'Cross', toss: 'Square', drink: 'Circle', ok: 'Cross', back: 'Circle', pause: 'Options', move: 'Stick' },
  nin: { jump: 'B', toss: 'Y', drink: 'A', ok: 'B', back: 'A', pause: '+', move: 'Stick' }
};
var KEY_NAME = { jump: 'Space', toss: 'J', drink: 'K', ok: 'Enter', back: 'Esc', pause: 'Esc', move: 'Arrows' };
var TOUCH_NAME = { jump: 'JUMP', toss: 'THROW', drink: 'SPECIAL', ok: 'Tap', back: 'Back', pause: 'Pause', move: 'Stick' };

function inputName(what) {
  var t = Input.last === 'pad' ? PAD_NAME[Pad.kind] : Input.last === 'touch' ? TOUCH_NAME : KEY_NAME;
  return t[what] || what;
}
