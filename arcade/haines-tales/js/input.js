'use strict';
// ---------------------------------------------------------------------------
// Input, sampled at EVENT time rather than frame time.
//
// The whole point: a keydown at 16.2 ms into a frame is recorded as 16.2 ms,
// not as "this frame". Jump buffering and coyote time then measure against a
// real instant, which is the difference between a control that feels tight and
// one that eats your input. Touch and keyboard both feed the same buttons.
// ---------------------------------------------------------------------------

function Btn() { return { held: false, pressT: -1e9, relT: -1e9, used: true }; }

var Input = {
  x: 0,            // -1 / 0 / 1, horizontal intent
  y: 0,            // -1 up / 0 / 1 down, used to aim the throw later
  jump: Btn(),
  toss: Btn(),
  drink: Btn(),
  run: Btn(),                    // held: he runs
  // Keyboard and touch write their own halves so neither can clear the other.
  kx: 0, ky: 0,
  tx: 0, ty: 0,
  px: 0, py: 0,                  // the gamepad's half (pad.js)
  last: 'keys',                  // what he used last: 'keys', 'touch' or 'pad', so a prompt can show the right button
  anyInputYet: false
};

function btnPress(b, t) {
  if (b.held) return;
  b.held = true;
  b.pressT = t;
  b.used = false;
  Input.anyInputYet = true;
}

function btnRelease(b, t) {
  if (!b.held) return;
  b.held = false;
  b.relT = t;
}

// True if the button was pressed within `window` seconds and not consumed yet.
function btnBuffered(b, now, window) {
  return !b.used && (now - b.pressT) <= window;
}

function btnConsume(b) { b.used = true; }

// A press that must be fresh this frame, for one-shot actions with no buffer.
function btnTapped(b, now) {
  if (b.used || (now - b.pressT) > 0.2) return false;
  b.used = true;
  return true;
}

function inputMerge() {
  Input.x = Input.kx !== 0 ? Input.kx : Input.px !== 0 ? Input.px : Input.tx;
  Input.y = Input.ky !== 0 ? Input.ky : Input.py !== 0 ? Input.py : Input.ty;
}

// Time is standing still for dt (a hit pause): a press that is still waiting to
// be used does not grow old meanwhile.
function inputHold(dt) {
  if (!Input.jump.used) Input.jump.pressT += dt;
  if (!Input.toss.used) Input.toss.pressT += dt;
  if (!Input.drink.used) Input.drink.pressT += dt;
}

// --- Keyboard --------------------------------------------------------------
// WASD and arrows are an eight-way stick: they move AND aim, the way Contra's
// d-pad does. Space jumps, J throws, K drinks, with Z and X as aliases so muscle
// memory from either camp works. Down crouches; down plus Space drops through a
// stand-through platform.

var KEY_LEFT = { KeyA: 1, ArrowLeft: 1 };
var KEY_RIGHT = { KeyD: 1, ArrowRight: 1 };
var KEY_UP = { KeyW: 1, ArrowUp: 1 };
var KEY_DOWN = { KeyS: 1, ArrowDown: 1 };
var KEY_JUMP = { Space: 1 };   // Space alone: W and Up aim now
var KEY_TOSS = { KeyJ: 1, KeyZ: 1 };
var KEY_DRINK = { KeyK: 1, KeyX: 1 };
var KEY_RUN = { ShiftLeft: 1, ShiftRight: 1, KeyL: 1 };

var keyDown = Object.create(null);

// Whose buttons the keyboard has: with two of them it is one's alone (duo.js).
function keyIn() { return Duo.on ? Duo.keys >= 0 ? Duo.a[Duo.keys].Input : Duo.deaf || Input : Input; }
function keyAxes() {
  keyIn().kx = (keyDown.right ? 1 : 0) - (keyDown.left ? 1 : 0);
  keyIn().ky = (keyDown.down ? 1 : 0) - (keyDown.up ? 1 : 0);
}

function installKeyboard(hooks) {
  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    // A focused slider or button owns the arrow keys and space; WASD and the
    // action keys keep driving the game so a change can be felt without closing.
    var ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'BUTTON') &&
        (e.code === 'Space' || e.code.indexOf('Arrow') === 0)) return;
    var t = performance.now() / 1000;
    var handled = true;
    if (KEY_LEFT[e.code]) keyDown.left = 1;
    else if (KEY_RIGHT[e.code]) keyDown.right = 1;
    else handled = false;
    if (KEY_UP[e.code]) { keyDown.up = 1; handled = true; }
    if (KEY_DOWN[e.code]) { keyDown.down = 1; handled = true; }
    if (KEY_JUMP[e.code]) { btnPress(keyIn().jump, t); handled = true; }
    if (KEY_TOSS[e.code]) { btnPress(keyIn().toss, t); handled = true; }
    if (KEY_DRINK[e.code]) { btnPress(keyIn().drink, t); handled = true; }
    if (KEY_RUN[e.code]) { btnPress(keyIn().run, t); handled = true; }
    if (e.code === 'KeyR') { hooks.respawn(); handled = true; }
    if (e.code === 'Tab' || e.code === 'Escape' || e.code === 'KeyP') { hooks.toggleMenu(); handled = true; }
    if (e.code === 'F2') { hooks.tuning(); handled = true; }      // the knobs, for whoever is building this
    if (handled) { keyIn().last = 'keys'; keyAxes(); e.preventDefault(); }
  }, { passive: false });

  window.addEventListener('keyup', function (e) {
    var t = performance.now() / 1000;
    if (KEY_LEFT[e.code]) keyDown.left = 0;
    if (KEY_RIGHT[e.code]) keyDown.right = 0;
    if (KEY_UP[e.code]) keyDown.up = 0;
    if (KEY_DOWN[e.code]) keyDown.down = 0;
    if (KEY_JUMP[e.code]) btnRelease(keyIn().jump, t);
    if (KEY_TOSS[e.code]) btnRelease(keyIn().toss, t);
    if (KEY_DRINK[e.code]) btnRelease(keyIn().drink, t);
    if (KEY_RUN[e.code]) btnRelease(keyIn().run, t);
    keyAxes();
  });

  // A lost window must not leave a key stuck down.
  window.addEventListener('blur', function () {
    var t = performance.now() / 1000;
    keyDown.left = keyDown.right = keyDown.up = keyDown.down = 0;
    btnRelease(keyIn().jump, t); btnRelease(keyIn().toss, t); btnRelease(keyIn().drink, t); btnRelease(keyIn().run, t);
    keyAxes();
  });
}
