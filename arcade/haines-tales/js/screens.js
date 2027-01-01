'use strict';
// ---------------------------------------------------------------------------
// WHAT EACH SCREEN IS. Contract section 7. js/flow.js decides which one is up.
//
// A screen is { open(arg), step(), draw(c) }. `over: true` is a small box that
// leaves the screen under it on show. `typed(e)` is offered every key first and
// returns true for the ones it kept.
//
// Sizes are view pixels: the picture is always 496 high and 734 to 1290 wide,
// so everything is placed from the middle or from an edge, never from a width.
// ---------------------------------------------------------------------------

var Screens = {};

function scrRow() { return Touch.on ? 52 : 38 + (Opt.big ? 6 : 0); }   // a line a thumb can hit
function scrDim(c, a) { c.globalAlpha = a; c.fillStyle = '#180c06'; c.fillRect(0, 0, view.w, view.h); c.globalAlpha = 1; }
// What lies behind a whole page: a painted view of the world he is in, gone quiet. Over the title it is the title's own picture, over a
// level the level he left. The view is painted once for each world and window.
var SCR_VIEWS = ['w01_gardens', 'w02_morning', 'w03_country', 'w04_hall', 'w05_low', 'w06_morning', 'w07_breeze', 'w08_shelves', 'w09_race', 'w10_hall'], ScrView = { key: '', c: null };
function scrBack(c) {
  if (Flow.base === 'title') { scrDim(c, 0.58); return; }
  if (Flow.base === 'level') { scrDim(c, 0.8); return; }
  c.drawImage(scrView(scrWorld()), 0, 0); scrDim(c, 0.46);
}
function scrWorld() { var r = campaignRoute()[Flow.stop]; return r ? r.w : 0; }
function scrView(w) {
  var W = view.w, H = view.h, d = bgKindOf(SCR_VIEWS[w]), key = w + '|' + W + '|' + H, ok = true, cv, g, i, x, G = H - 96, L, k, s, b, img, tint;
  if (ScrView.key === key) return ScrView.c;
  cv = ScrView.c || (ScrView.c = document.createElement('canvas')); cv.width = W; cv.height = H; g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  tint = d && d.dim && LIGHTS[d.light] ? LIGHTS[d.light].scene : null;
  g.fillStyle = d && d.sky && d.sky.length ? lookSkyPat(d.sky, null) : MAP_PAL[w][1]; g.fillRect(0, 0, W, H);
  for (i = 0; d && i < d.layers.length; i++) {
    L = d.layers[i]; k = L.clip && SPR.clips[L.clip];
    if (!k || L.front) continue;
    if (!sprHas(L.clip)) { ok = false; continue; }
    s = SPR.sheets[k.file]; img = tint ? sprTinted(s, tint) : s.img; b = G - (L.y || 0);
    if (L.alpha !== undefined) g.globalAlpha = L.alpha;
    for (x = -(i * 137) % k.w; x < W; x += k.w + (L.gap | 0)) g.drawImage(img, k.x, k.y + k.row * k.h, k.w, k.h, x, b - k.h, k.w, k.h);
    if (L.fill && b < H) { g.fillStyle = L.fill; g.fillRect(0, b, W, H - b); }
    g.globalAlpha = 1;
  }
  ScrView.key = ok ? key : '';
  return cv;
}
// A stamp with a world on it, a small painting of the map's own (art/map-stamps.png), w by h inside its white edge. `done`: the postmark has been over it.
function scrStamp(c, x, y, w, h, wd, done) {
  var i, k;
  var has = sprHas('map.stamp'), P = MAP_PAL[wd], n = SPR.clips['map.stamp'], sx = Math.max(0, (n.w - w) >> 1), sy = Math.max(0, (n.h - h) >> 1);
  c.globalAlpha = 0.35; uiRect(c, x - 4, y - 4, w + 14, h + 14, '#2a1408'); c.globalAlpha = 1;
  uiRect(c, x - 6, y - 6, w + 12, h + 12, '#fffaf0'); uiRect(c, x - 6, y + h + 4, w + 12, 2, '#d9c9a4');
  for (i = -2; i < w; i += 8) { uiRect(c, x + i, y - 6, 4, 2, UI_C.cardLo); uiRect(c, x + i, y + h + 4, 4, 2, UI_C.cardLo); }
  for (i = -2; i < h; i += 8) { uiRect(c, x - 6, y + i, 2, 4, UI_C.cardLo); uiRect(c, x + w + 4, y + i, 2, 4, UI_C.cardLo); }
  uiRect(c, x, y, w, h, P[1]); uiRect(c, x, y, w, h >> 1, P[0]); uiRect(c, x, y + h - 14, w, 14, P[2]);
  if (has) { i = Math.min(w, n.w); k = Math.min(h, n.h); c.drawImage(SPR.sheets[n.file].img, wd * n.w + sx, sy, i, k, x + ((w - i) >> 1), y + ((h - k) >> 1), i, k); }
  uiRect(c, x, y, w, 2, 'rgba(255,255,255,0.35)'); uiRect(c, x, y + h - 2, w, 2, 'rgba(20,8,4,0.35)');
  if (!done) return;
  c.globalAlpha = 0.72;
  for (i = 0; i < 4; i++) for (k = 0; k < 12; k++) uiRect(c, x - 44 + k * 6, y + h / 2 - 16 + i * 10 + ((k >> 1) & 1) * 3, 6, 2, '#4a3a4a');
  c.globalAlpha = 1;
}
// The red and blue edge of an airmail envelope, h high.
function scrAirmail(c, x, y, w, h) {
  var i, j, C = ['#c8402f', '#f6ead0', '#3f6f9f', '#f6ead0'];
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (j = 0; j < h; j += 2) for (i = -1; i * 14 < w + h; i++) { c.fillStyle = C[((i % 4) + 4) % 4]; c.fillRect(x + i * 14 - j, y + j, 14, 2); }
  c.restore();
}
function scrFound(c, x, got, all) {                  // the envelope and how many of the lost letters he has
  uiPanel(c, x, 10, 162, 40, ''); uiEnvelope(c, x + 12, 22, 2); uiText(c, got + '/' + all, x + 150, 40, uiSize(got + '/' + all, 3, 106), UI_C.gold, 'right');
}
function scrTable(c, W, H) {                         // a wooden table, for whatever is laid on it
  for (var i = 0; i < H; i += 62) { uiRect(c, 0, i, W, 62, (i / 62) & 1 ? '#4a2310' : '#53290f'); uiRect(c, 0, i, W, 2, '#6b3716'); uiRect(c, 0, i + 60, W, 2, '#2c1408'); }
  for (i = 0; i < 40; i++) uiRect(c, (i * 173) % W, 8 + (i * 97) % H, 40 + (i * 31) % 90, 2, i & 1 ? '#5f3114' : '#3f1d0c');
}
function scrTime(s) {                                 // hours and minutes, for a whole game
  var m = Math.floor(s / 60), h = Math.floor(m / 60);
  return h ? h + ' H ' + (m % 60) + ' MIN' : m + ' MIN';
}
function scrWho(d) { return d.name2 ? d.name + ' & ' + d.name2 : d.name; }
function scrWhere(d) {
  var i = campaignIndex(d.at.level), R = campaignRoute();
  if (i < 0 && d.finished) return 'ALL DELIVERED';
  i = Math.max(0, i);
  return R[i] ? (R[i].w + 1) + '-' + (R[i].n + 1) + ' ' + scrTitle(R[i].id) : '';      // as on the map
}
function scrLevelName(i) { var r = campaignRoute()[i]; return Campaign[r.w].name + ' ' + (r.n + 1); }
function scrCount(d) {
  var o = { done: 0, all: campaignRoute().length, letters: 0 };
  for (var i = 0; i < o.all; i++) { var r = campaignRec(i, d); if (r) { o.done += r.done; o.letters += saveBits(r.letters); } }
  return o;
}

// --- the title -------------------------------------------------------------------
// js/title.js draws it and runs its beats; here is only what a press does to it.
Screens.title = {
  step: function () {
    if (UI.n || UI.tap >= 0) titlePress();
    if (Title.menu && Title.state === 'armed') flowOpen('menu');
  }
};

// --- the title's menu ------------------------------------------------------------
// Beside him and under the banner, so the picture he approved stays a picture.
Screens.menu = {
  open: function () {
    var n = saveLatest(), it = [], p = n >= 0 ? savePeek(n) : null;
    this.slot = n; this.in = 0; this.two = null;
    if (Duo.on) {                                              // the two of them, with places of their own
      if (p) it.push({ k: 'continue', t: 'CONTINUE', s: scrWhere(p.d) });
      it.push({ k: 'new', t: 'NEW GAME' }, { k: 'load', t: 'LOAD' }, { k: 'one', t: 'ONE PLAYER' });
      this.list = uiList(it, 'continue'); return;
    }
    if (p) it.push({ k: 'continue', t: 'CONTINUE', s: scrWhere(p.d) });
    it.push({ k: 'new', t: 'NEW GAME' }, this.two = { k: 'join', t: 'TWO PLAYERS' }, { k: 'load', t: 'LOAD' }, { k: 'options', t: 'OPTIONS' });
    this.pads();
    this.list = uiList(it, 'continue');
  },
  // Two pads, or one and the keyboard. A browser shows a pad only once a button on it was pressed.
  pads: function () { if (this.two) { this.two.off = !duoReady();  } },
  step: function () {
    this.in++;
    this.pads();
    var k = uiListStep(this.list);
    if (Duo.on && (k === 'back' || k === 'one')) { sfx('menu'); duoStop(); this.open(); return; }
    if (k === 'back') return;                                  // there is nothing behind the title
    if (k === 'continue') { sfx('start'); flowContinue(this.slot); }
    else if (k === 'new') {
      sfx('menu');
      if (saveFreeSlot() >= 0) flowOpen(Duo.on ? 'names' : 'name', saveFreeSlot()); else flowOpen('slots', 'new');
    } else if (k) { sfx('menu'); flowOpen(k === 'load' ? 'slots' : k); }
  },
  draw: function (c) {
    var n = this.list.items.length, lh = Math.max(scrRow() + 6, n > 3 ? 52 : 0), w = Math.min(330, Math.round(view.w * 0.5 - 98)), h = n * lh + 16;   // CONTINUE has a second line
    var x = Math.round(view.w * 0.5 + 92 + (view.w * 0.5 - 92 - w) * 0.35), y = Math.round(236 + (226 - h) / 2);
    var k = Math.min(1, this.in / 8), slide = Math.round((1 - k) * (1 - k) * 60);
    uiPanel(c, x, y + slide, w, h);
    uiListDraw(c, this.list, x + 8, y + slide + 8, w - 16, lh, 3);
    if (this.two && this.two.off && !Touch.on && !Save.blocked) uiTextS(c, 'TWO PLAYERS? PLUG IN A CONTROLLER AND PRESS A BUTTON ON IT', view.w / 2, view.h - 6, 2, UI_C.gold, 'center');
    if (Save.blocked) uiTextS(c, 'THIS BROWSER KEEPS NO SAVES. COPY YOURS AS TEXT BEFORE YOU GO.', view.w / 2, view.h - 6, 2, UI_C.gold, 'center');
  }
};

// --- the three saves -------------------------------------------------------------
Screens.slots = {
  open: function (mode) { this.mode = mode || 'load'; this.read(); },
  read: function (sel) {
    var it = [];
    this.p = [];
    for (var n = 0; n < SAVE_SLOTS; n++) { this.p.push(savePeek(n)); it.push({ k: 's' + n, t: '' }); }
    it.push({ k: 'paste', t: 'PASTE A SAVE' });
    this.list = uiList(it, sel || 's' + Math.max(0, saveLatest()));
  },
  leave: function () { saveUndoForget(); Save.note = ''; flowBack(); if (flowTop() === 'menu') Screens.menu.open(); },
  step: function () {
    if (UI.tap === UI_BACK) UI.q[UI.n++] = 'back';
    var k = uiListStep(this.list), self = this;
    if (k === 'back') { sfx('menu'); this.leave(); return; }
    if (k === 'paste') {
      sfx('menu');
      uiTextBox('Paste a save here', '', 'Bring it in', function (ta, say) {
        var d = saveFromText(ta.value), n = saveFreeSlot();
        if (!d) { say('That is not a whole save. Copy all of it, from MAIL- to the end.'); return; }
        if (n < 0) { say('All three places are taken. Erase one first.'); return; }
        saveStore(n, d); uiTextBoxClose(); self.read('s' + n);
      });
      return;
    }
    if (!k) return;
    var n = +k.slice(1), p = this.p[n];
    sfx('menu');
    if (Save.undo[n]) { saveUndo(n); this.read(k); return; }
    if (p.state === 'empty') { flowOpen(Duo.on ? 'names' : 'name', n); return; }
    flowOpen('slotbox', { n: n, p: p, mode: this.mode, done: function () { self.read(k); } });
  },
  draw: function (c) {
    scrBack(c);
    var W = view.w, w = Math.min(790, W - 40), x = Math.round((W - w) / 2), S = uiSmall(), sw = 98, rx = x + w - sw - 44;
    uiHead(c, this.mode === 'new' ? 'WHICH ONE GOES?' : 'SAVED GAMES', W / 2, 18, 3, W - 220);
    this.list.t++;
    for (var n = 0; n <= SAVE_SLOTS; n++) {
      var last = n === SAVE_SLOTS, h = last ? 48 : 98, y = 78 + n * 106, on = this.list.sel === n;
      uiPanel(c, x, y, w, h, last ? '' : 'paper');
      if (on) { uiRect(c, x + 4, y + 4, 6, h - (last ? 8 : 14), UI_C.ember); uiEnvelope(c, x + 20 + (((this.list.t >> 4) & 1) ? 2 : 0), y + h / 2 - 8, 2); }
      uiHot(n, x, y, w, h);
      if (!last) scrAirmail(c, x + 4, y + h - 10, w - 8, 6);
      if (last) { uiText(c, 'PASTE A SAVE', x + 58, y + 34, 3, on ? UI_C.paper : UI_C.tan); continue; }
      var p = this.p[n], tx = x + 58, ink = UI_C.cardInk;
      if (Save.undo[n]) { uiText(c, 'ERASED', tx, y + 44, 3, UI_C.red); uiText(c, 'PRESS TO PUT IT BACK', tx, y + 76, S, ink); }
      else if (p.state === 'empty') {
        uiText(c, 'EMPTY', tx, y + 44, 3, '#a98f62'); uiText(c, 'START A NEW ROUND HERE', tx, y + 74, S, UI_C.tan);
        for (var e = 0; e < sw + 8; e += 12) { uiRect(c, rx + 18 + e, y + 10, 6, 2, '#bfa677'); uiRect(c, rx + 18 + e, y + 80, 6, 2, '#bfa677'); }     // where the stamp will go
        for (e = 0; e < 70; e += 12) { uiRect(c, rx + 18, y + 10 + e, 2, 6, '#bfa677'); uiRect(c, rx + 24 + sw, y + 10 + e, 2, 6, '#bfa677'); }
      }
      else if (p.state === 'bad') { uiText(c, 'THIS ONE CANNOT BE READ', tx, y + 44, 3, UI_C.red); uiText(c, 'NOR CAN THE COPY. SORRY.', tx, y + 76, S, ink); }
      else {
        var q = scrCount(p.d), at = campaignRoute()[Math.max(0, campaignIndex(p.d.at.level))];
        scrStamp(c, rx + 22, y + 14, sw, 62, p.d.finished && campaignIndex(p.d.at.level) < 0 ? 9 : at.w, q.done > 0);
        uiText(c, scrWho(p.d), tx, y + 40, uiSize(scrWho(p.d), 4, w - 350), ink);
        var note = p.state === 'copy' ? 'DAMAGED. THIS IS THE COPY BEFORE.' : scrWhere(p.d);
        uiText(c, note, tx, y + 74, Math.min(S, uiSize(note, S, w - 350)), p.state === 'copy' ? UI_C.red : UI_C.rust);
        uiText(c, q.done + '/' + q.all + ' LEVELS', rx - 38, y + 34, S, ink, 'right');
        if (S < 3) uiText(c, q.letters + (q.letters === 1 ? ' LETTER' : ' LETTERS'), rx - 38, y + 54, S, ink, 'right');
        uiText(c, scrTime(p.d.time), rx - 38, y + 74, S, UI_C.tan, 'right');
      }
    }
    uiBackButton(c);
  }
};
Screens.slotbox = {
  over: true,
  open: function (a) {
    this.a = a;
    this.list = uiList(a.mode === 'new'
      ? [{ k: 'over', t: 'START OVER HERE' }, { k: 'copy', t: 'COPY IT AS TEXT', off: !a.p.d }, { k: 'back', t: 'BACK' }]
      : [{ k: 'play', t: 'PLAY', off: !a.p.d }, { k: 'copy', t: 'COPY IT AS TEXT', off: !a.p.d }, { k: 'erase', t: 'ERASE' }, { k: 'back', t: 'BACK' }], a.p.d ? 'play' : 'erase');
  },
  step: function () {
    var k = uiListStep(this.list), a = this.a;
    if (!k) return;
    sfx(k === 'play' ? 'start' : 'menu');
    if (k === 'back') flowBack();
    else if (k === 'play') { saveUndoForget(); flowContinue(a.n); }
    else if (k === 'copy') uiTextBox('Your save, as text', saveToText(a.p.d), 'Copy', uiCopy);
    else {
      var over = k === 'over';
      flowOpen('ask', { t: (over ? 'START OVER ON ' : 'ERASE ') + (a.p.d ? scrWho(a.p.d) : 'IT') + '?', yes: over ? 'START OVER' : 'ERASE', no: 'KEEP IT', fn: function () {
        flowBack(); flowBack();
        if (over) { flowOpen(Duo.on ? 'names' : 'name', a.n); return; }
        saveErase(a.n); a.done();
      } });
    }
  },
  draw: function (c) {
    scrDim(c, 0.35);
    var lh = scrRow(), w = 400, h = this.list.items.length * lh + 20, x = (view.w - w) / 2, y = (view.h - h) / 2;
    uiPanel(c, x, y, w, h); uiListDraw(c, this.list, x + 10, y + 10, w - 20, lh, 3);
  }
};
// A yes or no. It starts on the no.
Screens.ask = {
  over: true,
  open: function (a) { this.a = a; this.list = uiList([{ k: 'yes', t: a.yes }, { k: 'no', t: a.no }], 'no'); },
  step: function () {
    var k = uiListStep(this.list);
    if (!k) return;
    sfx('menu');
    if (k === 'yes') this.a.fn(); else flowBack();
  },
  draw: function (c) {
    scrDim(c, 0.45);
    var lh = scrRow(), w = Math.min(560, view.w - 40), h = 2 * lh + 72, x = (view.w - w) / 2, y = (view.h - h) / 2;
    uiPanel(c, x, y, w, h);
    uiText(c, this.a.t, view.w / 2, y + 42, uiSize(this.a.t, 3, w - 40), UI_C.gold, 'center');
    uiListDraw(c, this.list, x + 10, y + 60, w - 20, lh, 3);
  }
};

// --- his name ----------------------------------------------------------------------
var NAME_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ-', NAME_COLS = 9;
Screens.name = {
  open: function (slot) { this.slot = slot; this.s = ''; this.sel = 28; this.t = 0; },     // on DONE, so the hurry is one press
  typed: function (e) {
    if (/^Key[A-Z]$/.test(e.code)) { this.put(e.code.slice(3)); this.sel = 28; return true; }
    if (/^Digit\d$/.test(e.code)) { this.put(e.code.slice(5)); return true; }
    if (e.code === 'Space' && this.sel === 28 && this.s) { this.put(' '); return true; }
    if (e.code === 'Backspace') { if (this.s) this.s = this.s.slice(0, -1); else uiPress('back'); return true; }
    return false;
  },
  put: function (ch) { if (this.s.length < SAVE_NAME_MAX) { this.s += ch; sfx('tallyTick'); } },
  step: function () {
    this.t++;
    var hit = -1, n = this.sel;
    if (UI.tap === UI_BACK) { sfx('menu'); flowBack(); return; }
    if (UI.tap >= 0 && UI.tap < 29) hit = n = UI.tap;
    else if (UI.hover >= 0 && UI.hover < 29) { n = UI.hover; UI.hover = -1; }
    for (var i = 0; i < UI.n; i++) {
      var p = UI.q[i];
      if (p === 'back') { sfx('menu'); flowBack(); return; }
      if (p === 'accept') hit = n;
      if (p === 'left') n = n === 27 ? 28 : n === 28 ? 27 : n % NAME_COLS ? n - 1 : n + NAME_COLS - 1;
      if (p === 'right') n = n === 27 ? 28 : n === 28 ? 27 : n % NAME_COLS < NAME_COLS - 1 ? n + 1 : n - NAME_COLS + 1;
      if (p === 'down') n = n >= 27 ? (n === 27 ? 2 : 6) : n < 18 ? n + NAME_COLS : n % NAME_COLS < 5 ? 27 : 28;
      if (p === 'up') n = n === 27 ? 20 : n === 28 ? 24 : n >= NAME_COLS ? n - NAME_COLS : n % NAME_COLS < 5 ? 27 : 28;
    }
    if (n !== this.sel) { this.sel = n; if (hit < 0) sfx('tallyTick'); }
    if (hit < 0) return;
    if (hit === 28) { sfx('start'); flowNewGame(this.slot, this.s); }
    else if (hit === 27) { this.s = this.s.slice(0, -1); sfx('menu'); }
    else this.put(NAME_KEYS.charAt(hit));
  },
  draw: function (c) {
    scrBack(c);
    var W = view.w, q = 58, gw = q * NAME_COLS, x = (W - gw) / 2, y = 190, i;
    uiHead(c, 'WHO IS CARRYING?', W / 2, 20, 3, W - 220);
    uiPanel(c, x - 16, y - 12, gw + 32, 3 * q + 78);
    uiPanel(c, x + 30, 84, gw - 60, 80, 'paper'); scrAirmail(c, x + 34, 88, gw - 68, 6); scrAirmail(c, x + 34, 154, gw - 68, 6);
    var s = this.s, tw = uiTextW(s || 'CARRIER', 5);
    uiText(c, s || 'CARRIER', W / 2, 142, 5, s ? UI_C.cardInk : UI_C.cardLo, 'center');
    if (s.length < SAVE_NAME_MAX && (this.t >> 4) & 1) uiRect(c, s ? W / 2 + tw / 2 + 6 : W / 2 - tw / 2 - 12, 107, 6, 36, UI_C.ember);
    for (i = 0; i < 27; i++) this.key(c, i, NAME_KEYS.charAt(i), x + (i % NAME_COLS) * q, y + Math.floor(i / NAME_COLS) * q, q);
    this.key(c, 27, 'RUB OUT', x, y + 3 * q + 6, 4 * q); this.key(c, 28, 'DONE', x + 5 * q, y + 3 * q + 6, 4 * q);
    uiHint(c, 'PICK', 'BACK');
    uiBackButton(c);
  },
  key: function (c, i, t, x, y, w) {
    var on = this.sel === i, h = 54;
    if (on) { uiNip(c, x + 1, y, w - 4, h, 2, UI_C.ink); uiNip(c, x + 3, y + 2, w - 8, h - 4, 2, UI_C.leather); uiRect(c, x + 5, y + 2, w - 12, 2, UI_C.gold); }
    else if (i > 26) { uiNip(c, x + 1, y, w - 4, h, 2, UI_C.ink); uiNip(c, x + 3, y + 2, w - 8, h - 4, 2, UI_C.brown); }
    uiText(c, t, x + w / 2 - 1, y + 38, i > 26 ? 3 : 4, on ? UI_C.paper : UI_C.tan, 'center');
    uiHot(i, x, y, w, h);
  }
};

// --- options -----------------------------------------------------------------------
function optOnOff(k) { return function () { return Opt[k] ? 'ON' : 'OFF'; }; }
function optFlip(k) { return function () { Opt[k] = Opt[k] ? 0 : 1; flowSettings(true); }; }
function optVol(k) {
  return function (d) {
    Opt[k] = d ? Math.max(0, Math.min(10, Opt[k] + d)) : (Opt[k] + 1) % 11;     // a press on it goes round
    flowSettings(true);
  };
}
Screens.options = {
  open: function () {
    var flip = function (k, t) { return { k: k, t: t, val: optOnOff(k), lr: optFlip(k) }; };
    this.list = uiList([
      { k: 'music', t: 'MUSIC', val: function () { return Opt.music ? String(Opt.music) : 'OFF'; }, lr: optVol('music'), bar: function () { return Opt.music; } },
      { k: 'sound', t: 'SOUND', val: function () { return Opt.sound ? String(Opt.sound) : 'OFF'; }, lr: optVol('sound'), bar: function () { return Opt.sound; } },
      flip('shake', 'SHAKE'), flip('flash', 'FLASHES'), flip('hitstop', 'HIT PAUSE'), flip('stomp', 'HEAD BOUNCE'),
      { k: 'buttons', t: 'BUTTONS', val: function () { return ['SMALL', 'NORMAL', 'LARGE'][Opt.buttons]; }, lr: function (d) { Opt.buttons = (Opt.buttons + (d || 1) + 3) % 3; flowSettings(true); } },
      flip('lefty', 'LEFTY'), flip('big', 'BIG TEXT'), flip('timer', 'TIMER'),
      { k: 'credits', t: 'CREDITS', off: Flow.base === 'level' }, { k: 'back', t: 'BACK' }
    ], 'music');
  },
  step: function () {
    if (UI.tap === UI_BACK) UI.q[UI.n++] = 'back';
    if (UI.tap === OPT_MORE) { UI.tap = -1; this.list.sel = this.list.sel < 6 ? 6 : 0; sfx('menuMove'); }
    var k = uiListStep(this.list);
    if (k === 'back') { sfx('menu'); flowBack(); }
    if (k === 'credits') { sfx('menu'); var b = Flow.base; flowWipe(function () { flowBase('credits', { then: b === 'map' ? flowMap : flowTitle }); }); }
  },
  draw: function (c) {
    scrBack(c);
    var W = view.w, w = Math.min(860, W - 24), x = (W - w) / 2, lh = 56, L = this.list, half = 6, y = 92, col = w / 2 - 14;
    uiHead(c, 'OPTIONS', W / 2, 26, 3, W - 220);
    uiPanel(c, x, y - 10, w, half * lh + 20);
    for (var ln = 1; ln < half; ln++) uiRect(c, x + 12, y + ln * lh - 1, w - 24, 2, '#451d0a');
    // One list, shown as two columns: down the left, then down the right.
    // A phone held upright shows the picture half as big: there it is one column at a time, in letters to match.
    var all = L.items, sel = L.sel, up = Fit.cssH > Fit.cssW, S = uiListFit(L, up ? w - 20 : col, up ? 4 : 3);
    for (var k = 0; k < 2; k++) {
      if (up && k !== (sel < half ? 0 : 1)) continue;
      optCol.items = all.slice(k * half, k * half + half); optCol.sel = sel - k * half; optCol.t = L.t;
      var from = UI.hotN;
      uiListDraw(c, optCol, up ? x + 10 : x + 10 + k * (col + 8), y, up ? w - 20 : col, lh, S);
      if (k) for (var i = from; i < UI.hotN; i++) UI.hot[i].id += half;
    }
    if (up) {
      var mx = W - 156;
      uiPanel(c, mx, 12, 144, 40); uiText(c, sel < half ? 'MORE' : 'BEFORE', mx + 72, 43, uiSize('BEFORE', 3, 124), UI_C.paper, 'center'); uiHot(OPT_MORE, mx - 12, 0, 168, 60);
    }
    uiHint(c, 'CHANGE', 'BACK');
    uiBackButton(c);
  }
};
var optCol = { items: [], sel: 0, t: 0 }, OPT_MORE = 101;

// --- pause -------------------------------------------------------------------------
Screens.pause = {
  open: function () {
    var it = [{ k: 'back', t: 'CONTINUE' }], story = Flow.mode === 'story', play = Stage.phase === ST_PLAY;
    if (story) it.push({ k: 'retry', t: 'BACK TO THE FLAG', off: !play });
    it.push({ k: 'again', t: Flow.mode === 'score' ? 'START THE RUN OVER' : 'RESTART LEVEL' }, { k: 'options', t: 'OPTIONS' });
    if (Flow.mode !== 'free') it.push({ k: 'map', t: Flow.mode === 'score' ? 'GIVE UP, BACK TO THE MAP' : 'LEAVE TO THE MAP' });
    this.list = uiList(it);
  },
  step: function () {
    for (var i = 0; i < UI.n; i++) if (UI.q[i] === 'pause') UI.q[i] = 'back';
    var k = uiListStep(this.list);
    if (!k) return;
    sfx('menu');
    if (k === 'back') flowBack();
    else if (k === 'options') flowOpen('options');
    else if (k === 'retry') { flowBack(); flowRetry(); }
    else if (k === 'again') { if (Flow.mode === 'score') flowRunStart(); else flowRestart(); }
    else flowMap();
  },
  draw: function (c) {
    scrDim(c, 0.55);
    var lh = scrRow() + 4, n = this.list.items.length, w = 480, h = n * lh + 96, kept = powersKept() > 0 && h + 58 < view.h - 16;
    if (kept) h += 58;
    var x = (view.w - w) / 2, y = Math.round((view.h - h) / 2) + 14;
    uiPanel(c, x, y, w, h);
    uiHead(c, 'PAUSED', view.w / 2, y + 18, 3, w - 40);
    uiListDraw(c, this.list, x + 10, y + 78, w - 20, lh, 3);
    if (kept) drawPowersKept(c, view.w / 2, y + h - 64);
    // The buttons, in the words of the hand he is using. A phone has them written on it.
    if (!Touch.on) uiTextS(c, inputName('move').toUpperCase() + '  MOVE    ' + inputName('jump').toUpperCase() + '  JUMP     ' + inputName('toss').toUpperCase() + '  THROW     ' + inputName('run').toUpperCase() + '  RUN     ' + inputName('drink').toUpperCase() + '  SPECIAL',
      view.w / 2, view.h - 12, 2 + (Opt.big ? 1 : 0), UI_C.dim, 'center');
  }
};

// --- the count-up (js/tally.js draws the slip and counts; the buttons are here) ------
Screens.results = {
  open: function () { this.b = null; },
  step: function () {
    tallyStep();
    if (!tallyDone()) { if (UI.n || UI.tap >= 0) tallyPress(); return; }
    if (!this.b) {
      var won = Tally.reason === 'DELIVERED';
      this.b = Flow.mode === 'free' ? [['again', 'TRY AGAIN']]
        : Flow.mode === 'score' ? (Flow.next ? [['next', 'KEEP GOING'], ['map', 'STOP HERE']] : [['again', 'RUN IT AGAIN'], ['map', 'MAP']])
        : won ? [['next', Flow.next ? 'ONWARD' : 'THE LAST LETTER'], ['map', 'MAP'], ['again', 'REPLAY']] : [['again', 'TRY AGAIN'], ['map', 'MAP']];
      this.sel = 0;
      uiArm(); return;
    }
    var n = this.b.length, k = '';
    if (UI.hover >= 0 && UI.hover < n) { this.sel = UI.hover; UI.hover = -1; }
    if (UI.tap >= 0 && UI.tap < n) { this.sel = UI.tap; k = this.b[this.sel][0]; }
    for (var i = 0; i < UI.n; i++) {
      if (UI.q[i] === 'left') { this.sel = (this.sel + n - 1) % n; sfx('tallyTick'); }
      if (UI.q[i] === 'right') { this.sel = (this.sel + 1) % n; sfx('tallyTick'); }
      if (UI.q[i] === 'accept') k = this.b[this.sel][0];
    }
    if (!k) return;
    sfx('start');
    if (k === 'next') flowOnward();
    else if (k === 'map') flowMap(Tally.reason === 'DELIVERED' && Flow.mode === 'story' && Flow.next ? campaignIndex(Flow.next) : 0);
    else if (Flow.mode === 'free') flowWipe(function () { Flow.top.length = 0; tallyRestart(); uiHandBack(); });
    else if (Flow.mode === 'score') flowRunStart();
    else { Save.d.gear = Flow.firstGear || {}; flowPlay(LevelCur.id, 'story', false); }
  },
  draw: function (c) { tallyDraw(c, this.b, this.sel); }
};

// --- the map -------------------------------------------------------------------------
// The whole route as one picture (js/mapart.js), him walking it, and a strip of
// wood along the bottom that says what the stop he is standing on is worth.
// Left and right walk; down goes to the buttons, up to the letters he has found.
var MAP_BTN = [['play', 'PLAY'], ['run', 'SCORE RUN'], ['options', 'OPTIONS'], ['title', 'TITLE'], ['letters', 'READ THEM'], ['own', 'ORIGINAL']];
// The buttons along the bottom, from the left. Where there are two of a level (campaignOwn), the older one has a button beside PLAY.
var MAP_ROW = [0, 1, 2, 3], MAP_ROW_OWN = [0, 5, 1, 2, 3];
function mapRow() { return Flow.stop === 0 && campaignOwn() ? MAP_ROW_OWN : MAP_ROW; }
Screens.map = {
  open: function (a) {
    mapBuild();
    var n = campaignRoute().length;
    Flow.stop = Math.max(0, Math.min(n - 1, Flow.stop));
    this.at = Flow.stop; this.v = 0; this.face = 1; this.t = 0; this.btn = -1; this.k = 0; this.cam = -1; this.wait = 0;
    this.veil = this.reach(); this.go = false; this.pop = -1; this.hail = 0;
    if (a && a.walk) { this.wait = 46; this.next = a.walk; this.veil = MapArt.stops[Flow.stop].w; }
    var s = 0, all = 0, R = campaignRoute();
    for (var i = 0; i < n; i++) { all += campaignLetters(R[i].id); var d = Save.d && Save.d.levels[R[i].id]; if (d) s += saveBits(d.letters); }
    this.letters = s; this.all = all; this.fresh = !!lettersNew();
    flowMusic('map');
  },
  // The furthest world he may walk into.
  reach: function () { var R = campaignRoute(), w = 0; for (var i = 0; i < R.length; i++) if (campaignOpen(i)) w = R[i].w; return w; },
  step: function () {
    this.t++;
    var R = campaignRoute(), to = this.reach(), i;
    if (this.veil < to) this.veil = Math.min(to, this.veil + 0.014);
    if (this.wait) {                                                   // a new world: let him look at it first
      if (this.wait > 1 && (UI.n || UI.tap >= 0)) this.wait = 1;
      if (--this.wait === 0) { this.pop = R[this.next].w !== R[Flow.stop].w ? this.next : -1; Flow.stop = this.next; }
      return;
    }
    var moving = Math.abs(this.at - Flow.stop) > 0.001;
    if (moving) {
      // Off quickly, in quickly, and a long walk goes faster than a short one.
      var d = Flow.stop - this.at, max = Math.max(0.026, Math.min(0.1, Math.abs(d) * 0.03));
      this.v += (Math.max(-max, Math.min(max, d * 0.2)) - this.v) * 0.25;
      if (Math.abs(d) < 0.02) { this.at = Flow.stop; this.v = 0; if (this.pop === Flow.stop) { sfx('checkpoint'); musicSting('worldClear'); this.pop = -1; } else sfx('land'); }
      else { var x0 = mapAt(this.at).x; this.at += this.v; x0 = mapAt(this.at).x - x0; if (Math.abs(x0) > 0.4) this.face = x0 < 0 ? -1 : 1; }
      this.hail = 60;
    } else if (this.go) { this.go = false; this.play(); return; }
    else if (this.hail) this.hail--;                                    // he has arrived, and waves
    if (UI.hover >= 60) { this.btn = UI.hover - 60; UI.hover = -1; }
    if (UI.tap >= 60) { this.btn = UI.tap - 60; this.press(MAP_BTN[this.btn][0]); return; }
    if (UI.tap >= 0 && UI.tap < R.length) {
      if (UI.tap === Flow.stop) { this.go = true; } else if (campaignOpen(UI.tap)) { Flow.stop = UI.tap; this.btn = -1; sfx('tallyTick'); } else sfx('tallyTick');
      return;
    }
    for (i = 0; i < UI.n; i++) {
      var p = UI.q[i], s = p === 'right' ? 1 : p === 'left' ? -1 : 0;
      if (s && this.btn >= 0 && this.btn !== 4) { var row = mapRow(); this.btn = row[(row.indexOf(this.btn) + s + row.length) % row.length]; sfx('tallyTick'); }
      else if (s && Flow.stop + s >= 0 && Flow.stop + s < R.length && campaignOpen(Flow.stop + s) && Math.abs(this.at - Flow.stop) < 1.5) { Flow.stop += s; sfx('tallyTick'); }
      else if (p === 'down') { if (this.btn < 0 || this.btn === 4) { this.btn = this.btn < 0 ? 0 : -1; sfx('tallyTick'); } }
      else if (p === 'up') { if (this.btn !== 4 && (this.btn >= 0 || this.all)) { this.btn = this.btn < 0 ? 4 : -1; sfx('tallyTick'); } }
      else if (p === 'accept') { this.press(this.btn < 0 ? 'play' : MAP_BTN[this.btn][0]); return; }
      else if (p === 'back') { if (this.btn >= 0) this.btn = -1; else { sfx('menu'); flowTitle(); } return; }
    }
  },
  press: function (k) {
    if (k === 'play') { this.go = true; return; }
    if (k === 'own') { sfx('start'); flowPlay(campaignOwn(), 'story', !!Save.d && Save.d.at.level === campaignOwn()); return; }
    if (k === 'run' && !campaignDone(0)) { sfx('tallyTick'); return; }
    sfx('menu');
    if (k === 'run' || k === 'options' || k === 'letters') flowOpen(k); else flowTitle();
  },
  play: function () {
    var i = Flow.stop, r = campaignRoute()[i], here = Save.d && Save.d.at.level === r.id;
    sfx('start');
    if (flowCardDue(i)) flowWipe(function () { flowBase('card', { i: r.w, then: function () { flowPlay(r.id, 'story', here); } }); });
    else flowPlay(r.id, 'story', here);
  },
  draw: function (c) {
    var W = view.w, w = Math.ceil(W), at = mapAt(this.at), px = at.x, py = at.y, S = MapArt.stops, i, R = campaignRoute();
    var want = Math.max(0, Math.min(MapArt.w - w, px + this.face * 48 - w / 2));
    if (this.wait) want = Math.max(0, Math.min(MapArt.w - w, S[this.next].x - w / 2 - 60));
    this.cam = this.cam < 0 ? Math.max(0, Math.min(MapArt.w - w, px - w / 2)) : this.cam + (want - this.cam) * 0.07;
    var cam = Math.round(this.cam), k;
    mapDraw(c, 0, 0, w, MAP_H, cam, 0, this.t);
    this.dark(c, cam, w);
    for (i = 0; i < S.length; i++) if (S[i].x > cam - 40 && S[i].x < cam + w + 40) this.stop(c, i, S[i].x - cam, S[i].y, R[i]);
    // Him, his shadow first. Four pictures a stride, and a stride is so long, however fast he goes. Then what stands nearer than the road.
    var here = this.at === Flow.stop, f = here ? (this.hail && this.hail < 54 && (this.hail >> 3) % 5 !== 2 ? 5 : 4) : Math.floor(mapFoot(this.at) * MAP_STEP / 15) & 3, x = Math.round(px - cam), y = Math.round(py) + 1;
    mapShade(c, x, y, 15); if (!here) mapDust(c, x, y, this.face, mapFoot(this.at) * MAP_STEP, R[Math.round(this.at)].w); mapHim(c, x, y, this.face, f);
    i = Math.max(0, x - 30); k = Math.min(x + 40, MAP_PAD + (this.veil + 1) * MAP_W - 16 - cam, w); if (k > i) mapOver(c, cam, i, k - i);
    this.words(c, R);
  },
  // What he has not opened yet lies under a dark that thins out, dot by dot, at its edge.
  dark: function (c, cam, w) {
    if (this.veil >= 9) return;
    var x = Math.round(MAP_PAD + (this.veil + 1) * MAP_W - cam), k = x + 24;
    if (x - 24 > w) return;
    if (!this.hem) this.hem = mapHem();
    c.globalAlpha = 0.74; c.fillStyle = '#0d0f22';
    c.drawImage(this.hem, x - 24, 0);
    k = Math.max(0, k); if (k < w) c.fillRect(k, 0, w - k, view.h);
    c.globalAlpha = 1;
  },
  stop: function (c, i, x, y, r) {
    var d = campaignRec(i, Save.d), done = !!(d && d.done), open = campaignOpen(i), best = done && d.rank === 'S', f = done ? (best ? 1 : 0) : open ? 2 + ((this.t >> 4) & 1) : 4, k, z;
    x = Math.round(x); y = Math.round(y);
    if (!sprDraw(c, 'map.stop', f + (MapArt.stops[i].last ? 5 : 0), x, y)) { uiNip(c, x - 20, y - 10, 40, 22, 6, UI_C.ink); uiNip(c, x - 18, y - 8, 36, 18, 6, open ? '#fff5df' : '#6a687c'); }
    if (done && i !== Math.round(this.at)) {                                     // his rank on a little flag
      uiRect(c, x - 2, y - 47, 4, 49, UI_C.ink); uiRect(c, x - 1, y - 46, 1, 47, '#d9ac63'); uiRect(c, x, y - 46, 1, 47, '#8c5a30'); uiRect(c, x - 2, y - 49, 4, 3, UI_C.ink); uiRect(c, x - 1, y - 48, 2, 2, UI_C.gold);
      for (k = 0; k < 24; k += 2) {
        z = y - 45 + (k > 3 ? Math.round(Math.sin(this.t / 13 - k * 0.3 + i) * 1.3) : 0);
        uiRect(c, x + 2 + k, z - 1, 2, 21, UI_C.ink); uiRect(c, x + 2 + k, z, 2, 19, best ? UI_C.gold : UI_C.paper); uiRect(c, x + 2 + k, z + 16, 2, 3, best ? '#c8842c' : '#d9c49a'); uiRect(c, x + 2 + k, z, 2, 1, '#fffdf2');
      }
      uiRect(c, x + 26, y - 44, 1, 18, UI_C.ink); uiText(c, d.rank, x + 14, y - 28, 2, best ? UI_C.cardInk : UI_C.red, 'center');
    }
    uiHot(i, x - 32, y - 40, 64, 66);
  },
  words: function (c, R) {
    var W = view.w, H = view.h, i = Flow.stop, r = R[i], d = campaignRec(i, Save.d), done = !!(d && d.done), w = Campaign[r.w], k;
    var il = touchInset('l'), ir = touchInset('r'), side = Math.max(il, ir), inner = W - 2 * side;     // the same on both sides, or the strip hangs askew
    if (inner < 800) uiHead(c, w.name, (il + 176 + W - ir) / 2, 20, 2, W - il - ir - 196);     // on a narrow screen: beside the letters, and small enough to see what stands under it
    else uiHead(c, w.name, W / 2, 16, 3, inner - 380);
    if (this.all) {
      // How many letters he has found, and the tab under it that opens them. Red while there is one he has not read.
      var pick = this.btn === 4, tab = this.fresh ? 'A NEW ONE' : this.letters ? MAP_BTN[4][1] : 'LETTERS';
      uiNip(c, il + 18, 44, 146, 36, 4, UI_C.ink); uiNip(c, il + 20, 46, 142, 32, 2, this.fresh && !pick ? UI_C.red : pick && (this.t >> 4) & 1 ? UI_C.rust : pick ? UI_C.leather : UI_C.brown);
      uiText(c, tab, il + 91, 72, uiSize(tab, uiSmall(), 134), pick || this.fresh ? UI_C.paper : UI_C.tan, 'center');
      scrFound(c, il + 10, this.letters, this.all);
      uiHot(64, 0, 0, il + 180, 88);
    }
    var y = H - 116 - Math.round(touchInset('b') / 2);
    uiPanel(c, side + 10, y, inner - 20, 106, '');
    // The stop in words: its number, his best, and the letters still out there.
    var n = campaignLevels(r.w), S = 3, x = side + 28, line = y + 38;
    uiText(c, (r.w + 1) + '-' + (r.n + 1), x, line, 4, UI_C.paper);
    x += uiTextW((r.w + 1) + '-' + (r.n + 1), 4) + 22;
    var title = scrTitle(r.id), x1 = x;
    x = side + inner - 28;
    var of = campaignLetters(r.id);
    for (k = of - 1; k >= 0; k--) { x -= 28; uiPip(c, x, line - 21, 4, saveLetterHas(r.id, k)); x -= 6; }
    if (of) x -= 14;
    if (stampsOf(r.id)) {                                                       // and how many of its stamps he has
      k = saveBits(d && d.stamps) + '/' + stampsOf(r.id); uiText(c, k, x, line, S, UI_C.paper, 'right'); x -= uiTextW(k, S) + 32;
      c.drawImage(stampArt(1), x + 2, line - 21, 24, 24); x -= 12;
    }
    if (inner < 800) S = 2;                                                      // on a narrow screen the name of the level comes before the rank
    if (done) {
      uiText(c, tallyClock(d.time), x, line, S, UI_C.paper, 'right'); x -= uiTextW(tallyClock(d.time), S) + 18;
      uiText(c, 'RANK ' + d.rank, x, line, S, d.rank === 'S' ? UI_C.gold : UI_C.paper, 'right');
      x -= uiTextW('RANK ' + d.rank, S);
    } else { k = campaignOpen(i) ? 'STILL TO DO' : 'CLOSED'; n = uiSize('STILL TO DO', S, inner * 0.3); uiText(c, k, x, line, n, UI_C.dim, 'right'); x -= uiTextW(k, n); }
    uiText(c, title, x1, line, uiSize(title, 3, Math.min(inner * 0.5, x - x1 - 14)), UI_C.gold);                 // the name takes what the rest leaves it
    var row = mapRow(), nb = row.length, bw = Math.floor((inner - 56 - 10 * (nb - 1)) / nb), by = y + 50, run = campaignDone(0), bs = uiSize('SCORE RUN', 3, bw - 16), own = 0, bx0 = side + 28;
    if (bs < 2) {                                                                // too narrow for buttons all alike: each as wide as its word asks for
      bs = 2; for (b = 0; b < nb; b++) own += uiTextW(MAP_BTN[row[b]][1], 2);
      own = Math.floor((inner - 56 - 10 * (nb - 1) - own) / nb);
    }
    for (var b = 0; b < nb; b++) {
      k = row[b];
      var on = this.btn === k || (this.btn < 0 && k === 0), off = k === 1 && !run, t = MAP_BTN[k][1];
      if (own) bw = uiTextW(t, 2) + own;
      uiNip(c, bx0, by, bw, 46, 2, UI_C.ink); uiNip(c, bx0 + 2, by + 2, bw - 4, 42, 2, on ? (this.btn === k && (this.t >> 4) & 1 ? UI_C.rust : UI_C.leather) : UI_C.brown);
      if (on) uiRect(c, bx0 + 6, by + 2, bw - 12, 2, UI_C.gold);
      uiText(c, t, bx0 + bw / 2, by + (bs > 2 ? 34 : 30), bs, off ? UI_C.off : on ? UI_C.paper : UI_C.tan, 'center');
      uiHot(60 + k, bx0, by - 2, bw, 54); bx0 += bw + 10;
    }
  }
};
// What the level is called in its own file, or its place in the world.
function scrTitle(id) {
  var doc = levelDoc(id), n = doc && doc.meta && doc.meta.title;
  return n ? String(n).toUpperCase() : scrLevelName(campaignIndex(id));
}

// --- the score run -------------------------------------------------------------------
Screens.run = {
  over: true,
  open: function () { this.list = uiList([{ k: 'go', t: 'START THE RUN' }, { k: 'back', t: 'NOT NOW' }], 'go'); },
  step: function () { var k = uiListStep(this.list); if (!k) return; sfx(k === 'go' ? 'start' : 'menu'); if (k === 'go') flowRunStart(); else flowBack(); },
  draw: function (c) {
    scrDim(c, 0.6);
    var lh = scrRow(), w = Math.min(640, view.w - 40), h = 2 * lh + 214, x = (view.w - w) / 2, y = (view.h - h) / 2, m = view.w / 2, best = Save.d ? Save.d.run.best : 0;
    var far = campaignOpen(campaignRoute().length - 1) ? 'THE WHOLE ROUTE IN ONE GO.' : 'AS FAR AS YOU HAVE GOT.', rule = (TUNE.startLives | 0) + ' LIVES. NO FLAGS. TICK TOCK.', fs = uiSize(rule, 3, w - 40);
    uiPanel(c, x, y, w, h, '');
    uiHead(c, 'SCORE RUN', m, y + 18, 3, w - 40);
    uiText(c, far, m, y + 104, fs, UI_C.paper, 'center');
    uiText(c, rule, m, y + 136, fs, UI_C.paper, 'center');
    uiText(c, best ? 'BEST ' + best : 'NO SCORE YET', m, y + 178, 3, UI_C.gold, 'center');
    uiListDraw(c, this.list, x + 10, y + h - 2 * lh - 10, w - 20, lh, 3);
  }
};

// --- the story, one postcard at a time ---------------------------------------------------
// i is the world he is about to walk into; 10 and 11 are the end. The pictures are
// art/story-NN.png (clips story.00 to story.11). Without one, the card shows a piece
// of the map's own painting with people standing in it.
// A | in a line is where it breaks. who: [name, x, y, turned round, how far it bobs]. x and y are where the feet are, in the picture.
var CARD_LINES = [
  ['NO STAMP. NO ADDRESS.', 'IT SAYS: FOR WHOEVER RUNS THE POST.'],
  ['THE POSTMASTER SAYS IT CAN\'T BE DELIVERED.', 'THE BAKER SAYS HE HAS SAID THAT SINCE 1974.'],
  ['THE NIGHT TRAIN LEAVES IN FOUR MINUTES.', 'OR IT DID, FIVE MINUTES AGO.'],
  ['THE SORTING WORKS CAN SORT ANYTHING.', 'ANYTHING WITH AN ADDRESS, THAT IS.'],
  ['SHE HOLDS IT UP TO THE SUN. NOTHING.', 'THE SANDWICH IS GOOD, THOUGH.'],
  ['HE SAYS NOBODY CROSSES THE PASS IN WINTER.', 'THEN HE TIES THE SCARF A LITTLE TIGHTER.'],
  ['UP HERE THE WIND DELIVERS THE MAIL.', 'IT HAS NEVER ONCE ASKED FOR AN ADDRESS.'],
  ['LETTERS LIKE THAT ONE END UP DOWN THERE.', 'TAKE THE LAMP. HOLD ON TO THAT LETTER.'],
  ['THE LOST LETTERS ARE ALL FLYING HOME.', 'ONE IS STILL IN YOUR HAND. GOING UP?'],
  ['HEAD OFFICE RUNS THE POST.', 'IT SAYS SO ON THE DOOR. SO KNOCK.'],
  ['SHE RUNS THE POST. SHE READS IT TILL MORNING.', 'THEN SHE HANDS IT BACK. IT IS FOR YOU.'],
  ['DEAR WHOEVER,|THANK YOU FOR ALWAYS COMING.', 'LOVE, THE GIRL AT NUMBER 9.']
];
var CARD_CAST = [
  [['girl', 92, 0], ['him', 72, 1]], [['master', 98, 0], ['him', 66, 1]], [['baker', 96, 0], ['him', 74, 1]], [['guard', 60, 1], ['him', 86, 0, 1]],
  [['boss', 58, 1], ['him', 84, 0, 1]], [['captain', 58, 1], ['him', 88, 0, 1]], [['granny', 100, 0], ['him', 74, 1]], [['miller', 94, 0], ['him', 70, 1]],
  [['ghost', 100, 0], ['ghost', 116, 0], ['ghost', 42, 0], ['him', 74, 1]], [['pilot', 60, 1], ['him', 88, 0, 1]], [['chief', 90, 0], ['him', 68, 1]], [['girl', 88, 0], ['him', 66, 1], ['dog', 108, 0]]
];
var CARD_LOOK = {
  girl: { small: true, skirt: true, skin: '#f0b48a', hair: '#6b3b1c', pig: true, top: '#e8b84e', legs: '#c98a62', letter: true },
  master: { wide: true, skin: '#e8a884', hair: '#d8d4cc', top: '#2f4f86', legs: '#24344f', hat: '#2f4f86', tash: '#d8d4cc' },
  baker: { wide: true, skin: '#c98a5c', hair: '#2a2024', top: '#c5483a', legs: '#4a3a38', apron: '#fff5df' },
  guard: { skin: '#8d5a3c', hair: '#2a2024', top: '#3a3a5c', legs: '#26263c', hat: '#3a3a5c' },
  boss: { skin: '#f0b48a', hair: '#c5683a', top: '#d9862f', legs: '#3f5f8f', hat: '#e8c23a' },
  captain: { wide: true, skin: '#e0956c', hair: '#f0ece0', top: '#24344f', legs: '#1c2438', hat: '#f4f0e6', beard: '#f0ece0' },
  granny: { small: true, skirt: true, skin: '#f0c0a0', hair: '#eceaf0', top: '#7a4a9a', legs: '#5a3a6a', gog: true },
  miller: { wide: true, skin: '#dca07a', hair: '#8a6a4a', top: '#e4dcc8', legs: '#6b5a48', beard: '#8a6a4a' },
  pilot: { skin: '#a86a44', hair: '#5a3a26', top: '#8d5a34', legs: '#d8c8a0', hat: '#6d4528', gog: true },
  chief: { wide: true, skin: '#d8b09a', hair: '#8c8c98', top: '#4a4a58', legs: '#33333f', tash: '#8c8c98', letter: true }
};
Screens.card = {
  open: function (a) {
    mapBuild();
    this.a = a; this.t = 0; this.out = 0; this.i = a.i;
    if (Save.d) { Save.d.cards[a.i] = 1; saveTouch(); }
    this.cast = CARD_CAST[a.i].map(function (p) {
      var S = MapArt.spr, l = CARD_LOOK[p[0]] || CARD_LOOK.guard;
      return { s: p[0] === 'ghost' ? S.ghost || (S.ghost = cardGhost()) : p[0] === 'dog' ? cardDog() : S[p[0]] || (S[p[0]] = mapPerson(l)), x: p[1], flip: p[0] !== 'him' && p[2], kind: p[0] };
    });
    this.lines = null;
    this.pic = 'story.' + ('0' + a.i).slice(-2); this.wait = 0; sprHas(this.pic);      // asks for it
    flowMusic(a.i > 9 ? 'ending' : 'story');
  },
  words: function () {
    // Two sentences. One that is wider than the picture allows is broken in half,
    // near its middle, so no word is left standing alone.
    var S = 3 + (Opt.big ? 1 : 0), W = view.w - 48, out, L = [], i, k;
    CARD_LINES[this.i].forEach(function (s, n) { s.split('|').forEach(function (p) { L.push([p, n]); }); });
    for (;;) {
      out = [];
      for (i = 0; i < L.length; i++) {
        var n = Math.ceil(uiTextW(L[i][0], S) / W), p = uiWrap(L[i][0], S, W);
        if (n > 1) for (k = W; k > 100; k -= 12) { var q = uiWrap(L[i][0], S, k); if (q.length > p.length) break; p = q; }
        for (k = 0; k < p.length; k++) out.push({ s: p[k], c: L[i][1] ? UI_C.gold : UI_C.paper });
      }
      if (out.length <= (S > 3 ? 3 : 4) || S === 2) break;
      S--;
    }
    this.lines = out; this.S = S;
  },
  // Still on its way? Then the card holds back for up to a second, rather than swap pictures in his hand.
  coming: function () { var c = SPR.clips[this.pic], h = c && !SPR.off && SPR.sheets[c.file]; return !!h && !h.state && this.wait < 60; },
  step: function () {
    if (this.coming()) { this.wait++; return; }
    this.t++;
    if (this.t === 30) sprHas('story.' + ('0' + (this.i + 1)).slice(-2));
    if (this.out) { if (this.a.i === 10 && this.out === 1) { this.out = 2; var then = this.a.then; flowWipe(function () { flowBase('card', { i: 11, then: then }); }); } else if (this.out === 1) { this.out = 2; this.a.then(); } return; }
    if (this.t < 14) return;
    if (UI.n || UI.tap >= 0) { sfx('start'); this.out = 1; }
  },
  draw: function (c) {
    if (!this.lines || this.vw !== view.w) { this.vw = view.w; this.words(); }        // and again when he turns the phone
    var W = view.w, H = view.h, pic = sprHas(this.pic), w = 480, h = 268, k = Math.min(1, this.t / 18), i;
    scrTable(c, W, H);
    var x = Math.round((W - w) / 2), y = 30 + Math.round((1 - k) * (1 - k) * -120);
    c.globalAlpha = 0.4; c.fillStyle = '#0c0604'; c.fillRect(x - 10, y - 4, w + 32, h + 32); c.globalAlpha = 1;
    uiRect(c, x - 14, y - 14, w + 28, h + 28, '#cbbd9d'); uiRect(c, x - 14, y - 14, w + 26, h + 26, '#fbf4e2');
    if (pic) {
      var pc = SPR.clips[this.pic];                                    // 480 by 268, pixel for pixel
      c.drawImage(SPR.sheets[pc.file].img, pc.x, pc.y, pc.w, pc.h, x, y, w, h);
    } else this.drawn(c, x, y, w, h);
    this.drawWords(c, W, H, h);
  },
  drawn: function (c, x, y, w, h) {
    var i, k, S = 2;                                                  // the people, painted at half the size
    var wd = this.i === 10 ? 9 : this.i === 11 ? 0 : this.i, sx = Math.max(0, Math.min(MapArt.w - w, MAP_PAD + wd * MAP_W + MAP_W / 2 - w / 2));
    mapDraw(c, x, y, w, h, sx, 60, this.t);
    if (this.i === 11) { c.globalAlpha = 0.3; c.fillStyle = '#ff8a3c'; c.fillRect(x, y, w, h); c.globalAlpha = 1; }      // evening
    for (i = 0; i < this.cast.length; i++) {
      var p = this.cast[i], s = p.s, px = p.x * 3, fy = 126, bob = p.kind === 'ghost' ? Math.round(Math.sin(this.t / 22 + i * 2) * 4) - 26 - i * 9 : ((this.t + i * 23) % 70 < 35 ? 0 : p.kind === 'girl' || p.kind === 'dog' ? -1 : 0);
      c.globalAlpha = p.kind === 'ghost' ? 0 : 0.35; uiRect(c, x + px - 7 * S, y + fy * S - 3, 14 * S, 5, '#101012'); c.globalAlpha = 1;
      if (p.flip && p.kind !== 'him') { c.save(); c.translate(x + px, 0); c.scale(-1, 1); c.drawImage(s, -s.width * S / 2, y + (fy - s.height + bob) * S, s.width * S, s.height * S); c.restore(); }
      else if (p.kind === 'him') mapHim(c, x + px, y + fy * S, 1, 4);
      else c.drawImage(s, Math.round(x + px - s.width * S / 2), y + (fy - s.height + bob) * S, s.width * S, s.height * S);
    }
    // A stamp in the corner, and the postmark over it.
    var q = x + w - 66, z = y - 8;
    uiRect(c, q - 6, z - 6, 66, 78, '#fbf4e2'); for (i = 0; i < 9; i++) { uiRect(c, q - 8, z - 4 + i * 8, 4, 4, '#cbbd9d'); uiRect(c, q + 58, z - 4 + i * 8, 4, 4, '#cbbd9d'); }
    uiRect(c, q, z, 54, 66, MAP_PAL[wd][3]); uiRect(c, q + 4, z + 4, 46, 58, MAP_PAL[wd][0]); uiEnvelope(c, q + 11, z + 24, 3);
    c.globalAlpha = 0.75; for (i = 0; i < 4; i++) for (k = 0; k < 9; k++) uiRect(c, q - 54 + k * 6, z + 16 + i * 10 + ((k >> 1) & 1) * 3, 6, 3, '#2c2430'); c.globalAlpha = 1;
  },
  drawWords: function (c, W, H, h) {
    // The words, a letter at a time, but never in the way: any press moves on.
    var i, n = Math.max(0, (this.t - 16) * 1.6), L = this.lines, lh = this.S * 12, ty = Math.round(30 + h + 18 + (H - 30 - h - 18 - L.length * lh) / 2 + this.S * 9);
    for (i = 0; i < L.length; i++) {
      var str = L[i].s, full = uiTextW(str, this.S);
      if (n < str.length) str = str.slice(0, n | 0);
      if (str) uiTextS(c, str, (W - full) / 2, ty + i * lh, this.S, L[i].c);
      n -= L[i].s.length;
      if (n <= 0) break;
    }
    if (n > 14 && (this.t >> 4) & 1) uiEnvelope(c, W - 48, H - 34, 2);      // it is waiting for him
  }
};
function cardGhost() { return mapSprite(11, 9, function (g) { g.r(1, 1, 9, 6, '#dfeaf2'); g.r(1, 6, 9, 1, '#9fb0c8'); for (var k = 0; k < 4; k++) { g.r(1 + k, 1 + k, 1, 1, '#9fb0c8'); g.r(9 - k, 1 + k, 1, 1, '#9fb0c8'); } g.r(5, 4, 1, 1, '#8fd06a'); }, '#3a2e4a'); }
var CARD_DOG = null;
function cardDog() {
  return CARD_DOG || (CARD_DOG = mapSprite(16, 11, function (g) { g.r(4, 3, 9, 5, '#b9763f'); g.r(4, 7, 2, 4, '#8f5a2f'); g.r(11, 7, 2, 4, '#8f5a2f'); g.r(1, 0, 5, 5, '#b9763f'); g.r(0, 2, 2, 2, '#8f5a2f'); g.r(4, 0, 2, 3, '#7a4a26'); g.r(2, 1, 1, 1, '#1c1420'); g.r(13, 1, 1, 4, '#b9763f'); }));
}

// --- credits ---------------------------------------------------------------------------
// They walk past at the foot of the picture while the names go up. Any press leaves.
var CREDITS = [
  [4, 'HAINES TALES'], [0], [2, 'BY'], [3, 'REIMERTEK STUDIOS'], [0], [0],
  [2, 'DESIGN'], [3, 'EVRTEK'], [0],
  [2, 'THE TEN WORLDS, THE MAP, THE TITLE'], [2, 'AND THE STORY CARDS, PAINTED IN CODE'], [3, 'KALAKAR'], [0],
  [2, 'HAINES, HIS FIRST ENEMIES AND THE POSTMASTER,'], [2, 'PAINTED WITH CHATGPT'], [3, 'EVRTEK'], [0],
  [2, 'THE ENEMIES AFTER THEM, DRAWN WITH CHATGPT'], [3, 'PORTERO'], [2, 'AND PAINTED OVER BY KALAKAR'], [0],
  [2, 'BUILT BY'], [3, 'FUNDI'], [0],
  [2, 'KEPT IN ORDER BY'], [3, 'DIRIGENT'], [0],
  [2, 'BROKEN ON PURPOSE BY'], [3, 'CUSTOS'], [0],
  [2, 'EVERY SOUND AND EVERY SONG'], [3, 'MADE BY THE GAME ITSELF'], [0],
  [2, 'NAMED, WITH HIS BLESSING, FOR'], [3, 'A REAL FRIEND'], [0], [0],
  [2, 'AND CARRIED ALL THE WAY BY'], [3, 'YOU'], [0], [0], [0], [3, 'THANK YOU FOR ALWAYS COMING']
];
Screens.credits = {
  open: function (a) {
    mapBuild(); this.a = a; this.t = 0; this.y = 0; this.out = 0; this.h = 0;
    for (var i = 0; i < CREDITS.length; i++) this.h += CREDITS[i][0] ? CREDITS[i][0] * 12 + 8 : 30;
    // They go by in 43 seconds. If the ending has come with him from the last two cards, as much slower as its big finish needs (musicFinish, songs.js).
    this.v = Math.min(0.8, (this.h + view.h + 60) / 60 / musicFinish());
    flowMusic('ending');
  },
  step: function () {
    this.t++; this.y += this.v;
    if (this.out) return;
    if ((this.t > 20 && (UI.n || UI.tap >= 0)) || this.y > this.h + view.h + 60) { this.out = 1; sfx('menu'); this.a.then(); }
  },
  draw: function (c) {
    // The route goes by, all ten worlds of it, in the time the names take, and he walks it to its last stop.
    var W = view.w, H = view.h, w = Math.ceil(W), k = Math.min(1, this.y / (this.h + H) * 1.15), I = MapArt.idx, end = I[I.length - 1], at = end * k, p = mapPoint(at), px = p.x, py = Math.round(p.y) + 1, face = mapPoint(Math.min(end, at + 1)).x < px ? -1 : 1, sx = Math.round(Math.max(0, Math.min(MapArt.w - w, px - w * 0.5))), i, y;
    mapDraw(c, 0, 0, w, MAP_H, sx, 0, this.t);
    c.globalAlpha = 0.76; c.fillStyle = '#120a10'; c.fillRect(0, 0, W, 234); c.globalAlpha = 1;       // the board the names run over; he walks before it
    uiRect(c, 0, 230, W, 6, UI_C.ink); uiRect(c, 0, 231, W, 1, UI_C.gold); uiRect(c, 0, 232, W, 3, UI_C.leather);
    i = Math.round(px - sx); mapShade(c, i, py, 15); mapHim(c, i, py, k < 1 ? face : 1, k < 1 ? Math.floor(at * MAP_STEP / 15) & 3 : (this.t >> 4) & 1 ? 5 : 4); mapOver(c, sx, i - 30, 70);
    c.save(); c.beginPath(); c.rect(0, 0, W, 230); c.clip();
    y = 236 + 30 - this.y * (this.h + 236 + 30) / (this.h + H);
    for (i = 0; i < CREDITS.length; i++) {
      var L = CREDITS[i], S = L[0], lh = S ? S * 12 + 8 : 30;
      if (S && y > -20 && y < 290) { if (S === 4) uiHead(c, L[1], W / 2, y - 30, 3, W - 80); else uiText(c, L[1], W / 2, y, uiSize(L[1], S === 2 ? uiSmall() : 3, W - 60), S === 2 ? UI_C.tan : UI_C.paper, 'center'); }
      y += lh;
    }
    c.restore();
  }
};
