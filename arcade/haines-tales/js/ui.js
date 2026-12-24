'use strict';
// ---------------------------------------------------------------------------
// The kit every screen outside a level is made of: the small lettering, the
// boxes, the lists, and ONE set of presses.
//
// Everything is drawn into the game's own pixel buffer (bx), in view pixels, so
// a menu is made of the same pixels as the street behind it.
//
// THE PRESSES. up, down, left, right, accept, back, pause. The keyboard, a
// gamepad and a finger all end up as these seven words, and a screen never asks
// where one came from:
//   keyboard   uiInstall() below, ahead of the game's own keys
//   gamepad    js/pad.js sends the keys a menu knows while flowOwns()
//   touch      a tap lands on whatever uiHot() put there while it was drawn
// ---------------------------------------------------------------------------

var UI_C = {                       // the title's own colours (LF_PALETTES.kraft)
  ink: '#101012', deep: '#351605', brown: '#592307', leather: '#7c330c', rust: '#a14713',
  tan: '#b16d30', gold: '#e2a04e', paper: '#e4e0e1', dim: '#a9988c', ember: '#f98835',
  card: '#e9dcc0', cardLo: '#cdb88f', cardInk: '#4a2a14', red: '#b8402f', green: '#5d9a53', off: '#6f5140'
};

// --- the lettering -----------------------------------------------------------
// The title's own 7-row face (LF_UI), off one small sheet per colour rather than
// through drawUIText: that one keeps a canvas per STRING and empties its cache at
// 24, so a screen with thirty lines on it would build thirty canvases a frame.

LF_UI.glyphs['/'] = [7, 0, 0x03, 0x03, 0x06, 0x0c, 0x18, 0x30, 0x30];
LF_UI.glyphs['%'] = [7, 0, 0x61, 0x63, 0x06, 0x0c, 0x18, 0x33, 0x43];
LF_UI.glyphs['+'] = [7, 0, 0x00, 0x0c, 0x0c, 0x3f, 0x0c, 0x0c, 0x00];
LF_UI.glyphs['&'] = [7, 0, 0x1c, 0x36, 0x1c, 0x3b, 0x66, 0x66, 0x3b];
LF_UI.glyphs['('] = [7, 0, 0x0c, 0x18, 0x30, 0x30, 0x30, 0x18, 0x0c];
LF_UI.glyphs[')'] = [7, 0, 0x18, 0x0c, 0x06, 0x06, 0x06, 0x0c, 0x18];
LF_UI.glyphs['<'] = [7, 0, 0x06, 0x0c, 0x18, 0x30, 0x18, 0x0c, 0x06];
LF_UI.glyphs['>'] = [7, 0, 0x30, 0x18, 0x0c, 0x06, 0x0c, 0x18, 0x30];
LF_UI.glyphs['×'] = [7, 0, 0x00, 0x00, 0x33, 0x1e, 0x0c, 0x1e, 0x33];

var UI_CELL = 8, UI_ROWS = 12, UI_BASE = 10, UI_WORD = 5;
var UiFont = { mask: null, at: null, ink: Object.create(null) };

function uiFontBuild() {
  var keys = Object.keys(LF_UI.glyphs), c = lfCanvas(keys.length * UI_CELL, UI_ROWS), x = lfCtx(c);
  UiFont.at = Object.create(null);
  x.fillStyle = '#ffffff';
  for (var i = 0; i < keys.length; i++) {
    var g = lfGrid(LF_UI, keys[i], null), l = 99, r = -1;
    for (var yy = 0; yy < g.h; yy++) for (var xx = 0; xx < g.w; xx++) if (g.g[yy * g.w + xx]) {
      x.fillRect(i * UI_CELL + xx, yy, 1, 1);
      if (xx < l) l = xx; if (xx > r) r = xx;
    }
    UiFont.at[keys[i]] = { i: i, l: l, w: r - l + 1 };
  }
  UiFont.mask = c;
}
function uiGlyph(ch) { return UiFont.at[ch] || UiFont.at['?']; }

function uiTextW(str, S) {
  if (!UiFont.mask) uiFontBuild();
  str = String(str).toUpperCase();
  var w = 0, gap = 0;
  for (var i = 0; i < str.length; i++) {
    var ch = str.charAt(i);
    if (ch === ' ') { gap = (gap > 1 ? gap : 0) + UI_WORD; continue; }
    w += gap + uiGlyph(ch).w; gap = 1;
  }
  return w * S;
}
// y is the BASELINE. align: 'left' (default), 'center', 'right'. Returns the width.
function uiText(c, str, x, y, S, col, align) {
  if (!UiFont.mask) uiFontBuild();
  str = String(str).toUpperCase();
  var sheet = UiFont.ink[col] || (UiFont.ink[col] = lfTint(UiFont.mask, col, 0, 0));
  var w = uiTextW(str, S), px = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
  var py = Math.round(y) - UI_BASE * S, gap = 0;
  for (var i = 0; i < str.length; i++) {
    var ch = str.charAt(i);
    if (ch === ' ') { gap = (gap > 1 ? gap : 0) + UI_WORD; continue; }
    var g = uiGlyph(ch);
    px += gap * S;
    c.drawImage(sheet, g.i * UI_CELL + g.l, 0, g.w, UI_ROWS, px, py, g.w * S, UI_ROWS * S);
    px += g.w * S; gap = 1;
  }
  return w;
}
// The same with a hard shadow, for lettering over a picture.
function uiTextS(c, str, x, y, S, col, align) {
  uiText(c, str, x + S, y + S, S, UI_C.ink, align);
  return uiText(c, str, x, y, S, col, align);
}
// And with an outline all round, for lettering over a level: any sky may be behind it.
function uiTextO(c, str, x, y, S, col, align) {
  uiText(c, str, x - S, y, S, UI_C.ink, align); uiText(c, str, x + S, y, S, UI_C.ink, align); uiText(c, str, x, y - S, S, UI_C.ink, align); uiText(c, str, x, y + S, S, UI_C.ink, align);
  return uiTextS(c, str, x, y, S, col, align);
}
// The size to write something at: `S`, one more for BIGGER TEXT, and one less for
// as long as it does not fit. Never below 1.
function uiSize(str, S, maxW) {
  if (Opt.big) S++;
  while (S > 1 && uiTextW(str, S) > maxW) S--;
  return S;
}
// Small print. A phone shows the 496-row picture at about three quarters size,
// where 2 px letters get thin, so there it starts at 3.
function uiSmall() { return (Fit.scale < 0.85 ? 3 : 2) + (Opt.big ? 1 : 0); }

// Break a line of words to a width. Not for the frame path: call it when a screen opens.
function uiWrap(str, S, maxW) {
  var words = String(str).split(' '), out = [], line = '';
  for (var i = 0; i < words.length; i++) {
    var t = line ? line + ' ' + words[i] : words[i];
    if (line && uiTextW(t, S) > maxW) { out.push(line); line = words[i]; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

// --- boxes -------------------------------------------------------------------
// The title's banner, squared off: a black rim, a tan edge that catches the
// light on top, satchel leather inside, and a hard shadow. Corners are nipped by
// one step, the way a console window was.

function uiRect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function uiNip(c, x, y, w, h, n, col) {          // a rectangle with its corners stepped by n
  uiRect(c, x + n, y, w - 2 * n, h, col); uiRect(c, x, y + n, w, h - 2 * n, col);
}
function uiPanel(c, x, y, w, h, kind) {
  var u = 2, paper = kind === 'paper';
  c.globalAlpha = 0.45; uiNip(c, x + 3 * u, y + 3 * u, w, h, 2 * u, UI_C.ink); c.globalAlpha = 1;
  uiNip(c, x, y, w, h, 2 * u, UI_C.ink);
  uiNip(c, x + u, y + u, w - 2 * u, h - 2 * u, u, paper ? UI_C.cardLo : UI_C.leather);
  uiRect(c, x + 2 * u, y + u, w - 4 * u, u, paper ? '#ffffff' : UI_C.gold);
  uiRect(c, x + 2 * u, y + 2 * u, w - 4 * u, h - 4 * u, paper ? UI_C.card : UI_C.deep);
}
// A heading in the title's display face, centred at x, its cap top at y.
function uiHead(c, str, x, y, S, maxW) {
  while (S > 1 && lfLayout(LF_DISPLAY, str).w * S > maxW) S--;
  var m = buildWordmark(str, S);
  c.drawImage(m.canvas, Math.round(x - m.w / 2), Math.round(y - m.capTop));
  return 14 * S;
}
// An envelope, the pointer of every list.
function uiEnvelope(c, x, y, u) {
  uiRect(c, x - u, y - u, 13 * u, 10 * u, UI_C.ink);
  uiRect(c, x, y, 11 * u, 8 * u, UI_C.paper);
  uiRect(c, x, y + 7 * u, 11 * u, u, '#b9ae93');
  for (var i = 0; i < 5; i++) { uiRect(c, x + i * u, y + i * u, u, u, UI_C.tan); uiRect(c, x + (10 - i) * u, y + i * u, u, u, UI_C.tan); }
  uiRect(c, x + 5 * u, y + 5 * u, u, u, UI_C.red);
}
// Something kept or not: a filled mark or an empty one.
function uiPip(c, x, y, u, on, col) {
  uiRect(c, x, y, 6 * u, 5 * u, UI_C.ink);
  uiRect(c, x + u, y + u, 4 * u, 3 * u, on ? (col || UI_C.paper) : '#4a3a30');
  if (on) { uiRect(c, x + u, y + u, u, u, UI_C.tan); uiRect(c, x + 4 * u, y + u, u, u, UI_C.tan); uiRect(c, x + 2 * u, y + 2 * u, 2 * u, u, UI_C.tan); }
}

// --- the presses -------------------------------------------------------------

var UI = {
  q: ['', '', '', '', '', '', '', ''], n: 0,     // presses since the last step
  tap: -1, hover: -1,                            // the hot spot last tapped, and the one under the mouse
  hot: [], hotN: 0, zoom: 1,                      // zoom: how much more of the world than usual is behind the menu (flowOver)
  held: Object.create(null)                      // keys down while a menu had them, handed back when it closes
};
(function () { for (var i = 0; i < 48; i++) UI.hot.push({ x: 0, y: 0, w: 0, h: 0, id: 0 }); })();

function uiPress(name) { if (UI.n < UI.q.length) UI.q[UI.n++] = name; }
function uiClear() { UI.n = 0; UI.tap = -1; UI.hover = -1; }
function uiTook(name) { for (var i = 0; i < UI.n; i++) if (UI.q[i] === name) return true; return false; }

// A place that can be tapped or clicked, in view pixels. Drawn order: the last
// one drawn is on top. At least 40 CSS pixels tall for a thumb, whatever it looks like.
function uiHot(id, x, y, w, h) {
  if (UI.hotN >= UI.hot.length) return;
  var min = 40 / Math.max(0.2, Fit.scale), r = UI.hot[UI.hotN++];
  if (h < min && Touch.on) { y -= (min - h) / 2; h = min; }
  r.id = id; r.x = x; r.y = y; r.w = w; r.h = h;
}
function uiHotAt(cssX, cssY) {
  var k = Fit.scale / (UI.zoom || 1), x = (cssX - Fit.ox) / k, y = (cssY - Fit.oy) / k;
  for (var i = UI.hotN - 1; i >= 0; i--) { var r = UI.hot[i]; if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r.id; }
  return -1;
}

// A screen has just taken the presses: what came before it is not for it.
function uiArm() { uiClear(); }

var UI_KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Enter: 'accept', NumpadEnter: 'accept', Space: 'accept', KeyJ: 'accept', KeyZ: 'accept',
  Escape: 'back', Backspace: 'back', KeyK: 'back', KeyX: 'back', KeyP: 'pause', Tab: 'pause'
};

// CAPTURE phase and stopImmediatePropagation, both on purpose: the game's own key
// handler is on the same window, and the Space that picks CONTINUE must not also
// be his first jump (measured on the title, 2026-09-21).
function uiInstall(owns, typed) {
  window.addEventListener('keydown', function (e) {
    var ae = document.activeElement;
    if (ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT')) return;      // the save box, the tuning sheet
    if (!owns()) return;
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.code)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    UI.held[e.code] = 1;
    if (typed(e)) return;
    var k = UI_KEYS[e.code];
    if (e.repeat && (k === 'accept' || k === 'back' || k === 'pause')) return;
    uiPress(k || (e.key && e.key.length === 1 ? 'any' : ''));
  }, true);
  window.addEventListener('keyup', function (e) { UI.held[e.code] = 0; }, true);
  window.addEventListener('blur', function () { for (var k in UI.held) UI.held[k] = 0; });
  window.addEventListener('pointerdown', function (e) {
    if (!owns() || (e.target && e.target.closest && e.target.closest('#panel, #savebox'))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.pointerType === 'touch' && !Touch.on) Touch.on = true;
    UI.tap = uiHotAt(e.clientX, e.clientY);
    if (UI.tap < 0) uiPress('any');
  }, true);
  window.addEventListener('pointermove', function (e) {
    if (owns() && e.pointerType === 'mouse') UI.hover = uiHotAt(e.clientX, e.clientY);
  }, true);
}
// The menu has closed: a direction still held down goes on being held, so he
// runs the moment he has the controls.
function uiHandBack() {
  keyDown.left = UI.held.ArrowLeft || UI.held.KeyA ? 1 : 0; keyDown.right = UI.held.ArrowRight || UI.held.KeyD ? 1 : 0;
  keyDown.up = UI.held.ArrowUp || UI.held.KeyW ? 1 : 0; keyDown.down = UI.held.ArrowDown || UI.held.KeyS ? 1 : 0;
  keyAxes();
}

// --- lists -------------------------------------------------------------------
// items: { k: key, t: text, s: small print, off: true, val: function () -> text,
//          lr: function (dir) }. An item with `lr` answers to left and right.
// Hot spots: the item's index, and 200 + index / 300 + index for its two arrows.

function uiList(items, sel) {
  var L = { items: items, sel: 0, t: 0 };
  for (var i = 0; i < items.length; i++) if (items[i].k === sel && !items[i].off) { L.sel = i; return L; }
  while (L.sel < items.length - 1 && items[L.sel].off) L.sel++;
  return L;
}
// One step. Returns the key that was accepted, 'back', or ''.
function uiListStep(L) {
  L.t++;
  var n = L.items.length, i, it;
  if (UI.hover >= 0 && UI.hover < n && !L.items[UI.hover].off && UI.hover !== L.sel) { L.sel = UI.hover; UI.hover = -1; sfx('menuMove'); }
  for (var q = 0; q < UI.n; q++) {
    var p = UI.q[q];
    if (p === 'up' || p === 'down') {
      var d = p === 'up' ? n - 1 : 1;
      for (i = 0; i < n; i++) { L.sel = (L.sel + d) % n; if (!L.items[L.sel].off) break; }
      sfx('menuMove');
    } else if (p === 'left' || p === 'right') {
      it = L.items[L.sel]; if (it.lr) { it.lr(p === 'left' ? -1 : 1); sfx('menu'); }
    } else if (p === 'accept') {
      it = L.items[L.sel];
      if (it.off) continue;
      if (it.lr) { it.lr(0); sfx('menu'); return ''; }
      return it.k;
    } else if (p === 'back') return 'back';
  }
  if (UI.tap >= 0) {
    i = UI.tap; UI.tap = -1;
    if (i < n && !L.items[i].off) { L.sel = i; it = L.items[i]; if (it.lr) { it.lr(0); sfx('menu'); return ''; } return it.k; }
    if (i >= 200 && i < 400 && L.items[i % 100]) { L.sel = i % 100; L.items[L.sel].lr(i < 300 ? -1 : 1); sfx('menu'); }
  }
  return '';
}
// Each line `lh` high, from y down. Size S for the words.
// They shrink together when one is too long, so a list never has two sizes in it.
function uiListFit(L, w, S) {
  for (var j = 0; j < L.items.length; j++) {
    var o = L.items[j], ov = o.val ? o.val() : '';
    while (S > 1 && uiTextW(o.t, S) + (ov ? uiTextW(ov, S) + (o.lr ? 12 * S : 0) + 14 : 0) > w - 52) S--;
  }
  return S;
}
function uiListDraw(c, L, x, y, w, lh, S) {
  S = uiListFit(L, w, S);
  for (var i = 0; i < L.items.length; i++) {
    var it = L.items[i], on = i === L.sel, ty = y + i * lh, base = ty + Math.round(lh / 2 + 3.5 * S);
    var room = w - 52, vt = it.val ? it.val() : '', vw = vt ? uiTextW(vt, S) + (it.lr ? 12 * S : 0) : 0;
    if (on) {
      uiNip(c, x, ty + 1, w, lh - 2, 2, UI_C.leather);
      uiRect(c, x + 2, ty + 1, w - 4, 2, UI_C.tan);
      uiEnvelope(c, x + 8 + (((L.t >> 4) & 1) ? 2 : 0), ty + Math.round(lh / 2) - 8, 2);
    }
    uiText(c, it.t, x + 40, base - (it.s ? Math.round(S * 2.5) : 0), S, it.off ? UI_C.off : on ? UI_C.paper : UI_C.tan);
    if (it.s) {                                            // where there is no room for all of it, its number
      var sub = uiTextW(it.s, 2) > room ? it.s.split(' ')[0] : it.s;
      uiText(c, sub, x + 40, base + Math.round(S * 2.5) + 4, uiSize(sub, 2, room), on ? UI_C.gold : UI_C.off);
    }
    uiHot(i, x, ty, w, lh);
    if (it.bar && w - 52 - uiTextW(it.t, S) - vw > 120) {                 // how loud, as ten little lamps in a row
      for (var n = 0, bx0 = x + w - 26 - 12 * S - uiTextW('10', S) - 120; n < 10; n++) { uiRect(c, bx0 + n * 12, ty + lh / 2 - 8, 10, 16, UI_C.ink); uiRect(c, bx0 + n * 12 + 2, ty + lh / 2 - 6, 6, 12, n < it.bar() ? (on ? UI_C.ember : UI_C.rust) : '#4a2412'); if (n < it.bar()) uiRect(c, bx0 + n * 12 + 2, ty + lh / 2 - 6, 6, 2, on ? '#ffd29a' : UI_C.tan); }
    }
    if (vt) {
      var rx = x + w - 10;
      if (it.lr) {
        uiText(c, '>', rx, base, S, on ? UI_C.gold : UI_C.off, 'right');
        uiText(c, '<', rx - vw + 2 * S, base, S, on ? UI_C.gold : UI_C.off, 'right');
        uiText(c, vt, rx - 7 * S, base, S, on ? UI_C.paper : vt === 'OFF' ? '#85502c' : UI_C.gold, 'right');
        var half = Math.max(vw / 2 + 12, Touch.on ? 48 / Fit.scale : 0);                  // each its own half, wide enough for a thumb
        uiHot(300 + i, rx + 10 - half, ty, half, lh); uiHot(200 + i, rx + 10 - 2 * half, ty, half, lh);
      } else uiText(c, vt, rx, base, S, on ? UI_C.paper : UI_C.tan, 'right');
    }
  }
}
// What each button does, along the bottom. The words for the hand he is using.
function uiHint(c, accept, back, y) {
  if (Touch.on) return;
  var S = 2 + (Opt.big ? 1 : 0), t = (accept ? inputName('ok').toUpperCase() + '  ' + accept : '') + (accept && back ? '     ' : '') + (back ? inputName('back').toUpperCase() + '  ' + back : '');
  uiTextS(c, t, view.w / 2, y === undefined ? view.h - 12 : y, S, UI_C.dim, 'center');
}
// A way back for a thumb.
var UI_BACK = 100;
function uiBackButton(c, label) {
  if (!Touch.on) return;
  var t = label || 'BACK', S = 3, w = uiTextW(t, S) + 44, x = 12 + touchInset('l'), y = 12;
  uiPanel(c, x, y, w, 40);
  uiText(c, '<', x + 14, y + 31, S, UI_C.gold);
  uiText(c, t, x + 32, y + 31, S, UI_C.paper);
  uiHot(UI_BACK, x - 12, 0, w + 24, 60);
}

// --- text in and out ---------------------------------------------------------
// The one thing a canvas cannot do is be copied from and pasted into, so the
// save-as-text box is a real one. Buttons are clicks, because a phone only lets
// a page near the clipboard on a finished tap.

function uiTextBox(title, text, okLabel, onOk) {
  uiTextBoxClose();
  var b = document.createElement('div'); b.id = 'savebox';
  b.innerHTML = '<div class="sb-in"><div class="sb-t"></div><textarea spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>' +
    '<div class="sb-m"></div><div class="sb-b"><button class="sb-ok"></button><button class="sb-no">Close</button></div></div>';
  document.body.appendChild(b);
  var ta = b.querySelector('textarea'), msg = b.querySelector('.sb-m');
  b.querySelector('.sb-t').textContent = title;
  b.querySelector('.sb-ok').textContent = okLabel;
  ta.value = text || ''; ta.readOnly = !!text;
  var say = function (s) { msg.textContent = s; };
  b.querySelector('.sb-ok').onclick = function () { onOk(ta, say); };
  b.querySelector('.sb-no').onclick = uiTextBoxClose;
  b.addEventListener('keydown', function (e) { if (e.code === 'Escape') uiTextBoxClose(); e.stopPropagation(); });
  ta.focus(); if (text) ta.select();
}
function uiTextBoxClose() { var b = document.getElementById('savebox'); if (b) b.parentNode.removeChild(b); uiClear(); }
function uiTextBoxOpen() { return !!document.getElementById('savebox'); }
function uiCopy(ta, say) {
  var done = function () { say('Copied. Paste it somewhere safe.'); };
  ta.focus(); ta.select();
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(ta.value).then(done, function () { say(document.execCommand('copy') ? 'Copied. Paste it somewhere safe.' : 'Select it all and copy it by hand.'); });
  else if (document.execCommand('copy')) done();
  else say('Select it all and copy it by hand.');
}
