'use strict';
// ---------------------------------------------------------------------------
// The status bar.
//
// A dark band across the top, the way Castlevania and every arcade platformer
// of that era did it: lives, health, score, ammunition and the clock, all in
// one place that never moves and never overlaps the world. It is the flap of
// his satchel: dark leather, a stitched seam, a worn edge, and he himself on a stamp.
//
// Drawn on the crisp overlay rather than in the pixel buffer, so that it stays
// legible whatever size the picture is shown at; the figures are the game's own
// small letters (js/ui.js), at whole pixels of the screen.
// ---------------------------------------------------------------------------

var HUD = { h: 0, top: 0, bar: 0, pad: 0, font: 12, lid: '', ln: 0 };
// Counted off the level's file once, not sixty times a second.
HUD.lettersOf = function (id) { if (HUD.lid !== id) { HUD.lid = id; HUD.ln = campaignLetters(id); } return HUD.ln; };

function hudLayout(cssW, cssH) {
  // The phone's own top inset is its business: the black runs through it so the
  // notch sits in black, but nothing of OURS is placed above HUD.top. In
  // portrait on a Home Screen web app the score sat under the clock without it.
  HUD.top = Touch.safe.t || 0;
  // On a big screen it grows with the picture: at 1080 lines it was a thin strip with letters nobody could read from a chair.
  HUD.bar = Math.max(30, Math.min(Math.max(52, Math.round(Math.min(cssW, cssH) * 0.077)), Math.min(cssW, cssH) * 0.105));
  HUD.h = HUD.top + HUD.bar;
  HUD.pad = Math.round(HUD.bar * 0.30);
  HUD.font = Math.round(HUD.bar * 0.34);
}

function hudTime(t) {
  if (t < 0) t = 0;
  var m = Math.floor(t / 60), s = Math.floor(t % 60);
  return m + ':' + (s < 10 ? '0' : '') + s;
}

// THE FIGURES. Every one has the same room, or a clock with a 1 in it would twitch. S is the size of one of their pixels in CSS px, always a
// whole number of the screen's own; y is the middle; `lo` is the colour of their lower half. Returns the width.
function hudSize(px, less) { return Math.max(1, Math.round(px * 0.103 * Fit.dpr) - (less || 0)) / Fit.dpr; }
function hudWide(s, S) { for (var i = 0, w = -1; i < s.length; i++) w += s.charAt(i) === ':' ? 5 : 8; return w * S; }
function hudText(c, s, x, y, S, col, align, lo) {
  if (!UiFont.mask) uiFontBuild();
  var w = hudWide(s, S), d = Fit.dpr, X = align === 'center' ? x - w * 0.5 : align === 'right' ? x - w : x, Y = Math.round((y - 3.5 * S) * d) / d - (UI_BASE - 7) * S;
  var a = UiFont.ink[col] || (UiFont.ink[col] = lfTint(UiFont.mask, col, 0, 0)), b = lo && (UiFont.ink[lo] || (UiFont.ink[lo] = lfTint(UiFont.mask, lo, 0, 0))), cut = UI_BASE - 3;
  X = Math.round(X * d) / d; c.imageSmoothingEnabled = false;
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i), g = uiGlyph(ch), room = ch === ':' ? 5 : 8, gx = X + Math.floor((room - g.w) * 0.5) * S;
    c.drawImage(a, g.i * UI_CELL + g.l, 0, g.w, UI_ROWS, gx, Y, g.w * S, UI_ROWS * S);
    if (b) c.drawImage(b, g.i * UI_CELL + g.l, cut, g.w, UI_ROWS - cut, gx, Y + cut * S, g.w * S, (UI_ROWS - cut) * S);
    X += room * S;
  }
  return w;
}
var HUD_HI = '#fff8ea', HUD_LO = '#e6b978', HUD_DIM = '#8a6a52';
// One pixel of the bar's own drawing in CSS px: a whole number of the screen's, thirteen to twenty-six of them to the bar.
function hudPx() { return Math.max(1, Math.round(HUD.bar / 26 * Fit.dpr)) / Fit.dpr; }
// A word in the middle of (x, y), its letters as close as they are in the menus.
function hudWord(c, s, x, y, S, col) {
  if (!UiFont.mask) uiFontBuild();
  var d = Fit.dpr, X = Math.round((x - uiTextW(s, S) * 0.5) * d) / d, Y = Math.round((y - 3.5 * S) * d) / d - (UI_BASE - 7) * S, a = UiFont.ink[col] || (UiFont.ink[col] = lfTint(UiFont.mask, col, 0, 0));
  c.imageSmoothingEnabled = false;
  for (var i = 0; i < s.length; i++) { var g = uiGlyph(s.charAt(i)); c.drawImage(a, g.i * UI_CELL + g.l, 0, g.w, UI_ROWS, X, Y, g.w * S, UI_ROWS * S); X += (g.w + 1) * S; }
}

// The lives icon is HIS head — cropped out of carrier.idle frame 0 on the real
// sheet (cap, shades, grin: x 33-72, y 27-58 of the cell), and the package
// counter is the parcel pickup itself off items.png. Evrtek, 2026-09-21: "a
// better looking version of the face for number of lives... pull from one of
// the carrier frames", "same for the special packages indicator". Each is drawn
// nearest-neighbour to a fraction of the bar height; while a sheet is still
// loading the old hand-placed pixels below stand in, the same seam as the world.
var HUD_FACE = { clip: 'carrier.idle', x: 33, y: 27, w: 40, h: 32 };
var HUD_NADE = { clip: 'item.package', frame: 0, box: null };

// The sheet and cell for a clip, or null until it has arrived and is painted.
function hudSheet(clip) {
  if (typeof sprHas !== 'function' || !sprHas(clip)) return null;
  var c = SPR.clips[clip], sh = SPR.sheets[c.file];
  return sh && sh.state === 1 ? { img: sh.img, c: c } : null;
}

// Draws a crop of a sheet at a height of `tall` CSS px, integer-snapped position,
// returns the width used.
function hudBlit(c, img, sx, sy, sw, sh, x, midY, tall) {
  var k = tall / sh, w = Math.round(sw * k);
  c.imageSmoothingEnabled = false;
  c.drawImage(img, sx, sy, sw, sh, Math.round(x), Math.round(midY - tall * 0.5), w, Math.round(tall));
  return w;
}

function hudFace(c, x, midY, tall) {
  var s = hudSheet(HUD_FACE.clip);
  if (!s) return 0;
  return hudBlit(c, s.img, s.c.x + HUD_FACE.x, s.c.y + s.c.row * s.c.h + HUD_FACE.y, HUD_FACE.w, HUD_FACE.h, x, midY, tall);
}

// The parcel sits low in its 40x40 cell, so the cell is measured once for the
// ink's own box and that box is what gets drawn, centred on the bar.
function hudNadeSprite(c, x, midY, tall) {
  var s = hudSheet(HUD_NADE.clip);
  if (!s) return 0;
  if (!HUD_NADE.box) {
    var cv = document.createElement('canvas'), cc = s.c, fx = cc.x + HUD_NADE.frame * cc.w, fy = cc.y + cc.row * cc.h;
    cv.width = cc.w; cv.height = cc.h;
    var g = cv.getContext('2d'); g.drawImage(s.img, fx, fy, cc.w, cc.h, 0, 0, cc.w, cc.h);
    var d = g.getImageData(0, 0, cc.w, cc.h).data, x0 = cc.w, y0 = cc.h, x1 = -1, y1 = -1;
    for (var yy = 0; yy < cc.h; yy++) for (var xx = 0; xx < cc.w; xx++) if (d[(yy * cc.w + xx) * 4 + 3] >= 128) {
      if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy;
    }
    if (x1 < 0) return 0;
    HUD_NADE.box = { sx: fx + x0, sy: fy + y0, sw: x1 - x0 + 1, sh: y1 - y0 + 1 };
  }
  var b = HUD_NADE.box;
  return hudBlit(c, s.img, b.sx, b.sy, b.sw, b.sh, x, midY, tall);
}

// A carrier's head, eight pixels of it — the stand-in until carrier.png arrives.
function hudIcon(c, x, y, s) {
  c.fillStyle = PAL.cap;
  c.fillRect(x, y, s * 7, s * 2);
  c.fillRect(x + s * 7, y + s, s * 2, s);
  c.fillStyle = PAL.skin;
  c.fillRect(x + s, y + s * 2, s * 5, s * 4);
  c.fillStyle = PAL.shade;
  c.fillRect(x + s, y + s * 3, s * 5, s * 1.5);
}

// One cell: a glass tube in whole pixels, its ends stepped round. n pixels of it are full.
var HUD_RED = ['#ffb9a0', '#ff8a72', '#e8503f', '#d23c34', '#d23c34', '#b02c30', '#86202c'], HUD_GLASS = ['#2a100c', '#371610', '#3f1a12', '#471e14'];
function hudTube(c, x, y, W, H, u, n, own) {
  for (var r = 0; r < H; r++) {
    var e = Math.min(r, H - 1 - r), i = e > 2 ? 0 : W < 24 ? (e ? 0 : 1) : [3, 1, 1][e], wide = W - 2 * i, k = e === 0 ? 0 : (e > 2 ? 0 : 1);
    if (!own) {                                            // not earned yet: a row of stitches where it will sit
      c.fillStyle = '#5b3420';
      if (e === 0) for (k = i; k < W - i; k += 4) c.fillRect(x + k * u, y + r * u, 2 * u, u);
      else if (r % 3) { c.fillRect(x + i * u, y + r * u, u, u); c.fillRect(x + (W - 1 - i) * u, y + r * u, u, u); }
      continue;
    }
    c.fillStyle = '#0c0504'; c.fillRect(x + i * u, y + r * u, wide * u, u);
    if (e === 0) continue;
    i += 1 + (e === 1 ? 1 : 0); wide = W - 2 * i;
    c.fillStyle = HUD_GLASS[Math.min(3, Math.floor((r - 1) * 4 / (H - 2)))]; c.fillRect(x + i * u, y + r * u, wide * u, u);
    var f = Math.min(wide, n - i);
    if (f <= 0) continue;
    c.fillStyle = HUD_RED[Math.min(6, Math.floor((r - 1) * 7 / (H - 2)))]; c.fillRect(x + i * u, y + r * u, f * u, u);
    if (r === 2 && f > 6) { c.fillStyle = '#ffffff'; c.fillRect(x + (i + 1) * u, y + r * u, 3 * u, u); }
  }
}

// Long bubbles, not tiny blocks. Each cell is wide enough that a part-full one
// reads as a fraction at a glance, which is the whole job of a health bar you
// are meant to read while something is chasing you.
function hudCells(c, x, y, w, h) {
  var cells = Math.max(1, hpCells()), per = Math.max(1, TUNE.hpPerCell | 0), u = hudPx();
  var gap = Math.max(2, Math.round(h * 0.24 / u)), H = Math.round(h / u), W = Math.floor((w / u - gap * 5) / 6);
  for (var i = 0; i < 6; i++) {
    var hp = Math.max(0, Math.min(per, P.hp - i * per));
    // The last few points still show: the round end hid them, and he ran on with an empty bar.
    hudTube(c, x + i * (W + gap) * u, y, W, H, u, hp > 0 ? Math.max(Math.round(H * 0.55), Math.round(W * hp / per)) : 0, i < cells);
  }
}

function hudNade(c, x, y, s) {
  c.fillStyle = PAL.parcel;
  c.fillRect(x, y, s * 6, s * 5);
  c.fillStyle = PAL.parcelTape;
  c.fillRect(x + s * 2.4, y, s * 1.2, s * 5);
  c.fillRect(x, y + s * 2, s * 6, s * 1.2);
}

// ONE ENVELOPE, at whatever height the bar can spare. Deliberately the SAME
// nine-by-six recipe drawToss() uses for a letter in flight — body, a flap band
// across the top, a mark where the flap meets — so the thing in the corner and
// the thing leaving his hand are recognisably one object rather than two
// drawings of the same idea. Returns the width it used, like hudFace().
//
// Drawn rather than blitted from items.png on purpose: item.thick is a fat
// BUNDLE tied with string, which says "pick me up", and this has to say "this
// is what you throw". The bar is still overlay text and not art; when Yori's
// hud.png lands the whole row moves into the buffer together.
function hudEnvelope(c, x, midY, tall) {
  var u = Math.max(1, Math.round(tall / 8 * Fit.dpr)) / Fit.dpr, w = 11 * u, h = 8 * u, d = Fit.dpr;
  // One unit UP from the text's own middle: a solid glyph centred on that line puts its foot on the bar's own edge.
  var X = Math.round(x * d) / d, Y = Math.round((midY - h * 0.5) * d) / d - u, i;
  c.fillStyle = '#fbf0d8'; c.fillRect(X, Y, w, h);
  c.fillStyle = '#c9ae82'; c.fillRect(X, Y + h - u, w, u);
  c.fillStyle = '#a86a34'; for (i = 0; i < 5; i++) { c.fillRect(X + i * u, Y + i * u, u, u); c.fillRect(X + (10 - i) * u, Y + i * u, u, u); }
  c.fillStyle = '#c8402f'; c.fillRect(X + 4 * u, Y + 4 * u, 3 * u, 2 * u);
  return w;
}

// The leather itself: lit along the top, dark towards its foot, a seam of thread, and the edge where it is worn to gold.
var HUD_HIDE = ['#4a2110', '#3a190c', '#33150a', '#2d1208', '#270f07', '#200c06'];
function hudHide(c, w, h) {
  var u = hudPx(), d = Fit.dpr, top = Math.round(HUD.top * d) / d, n = HUD_HIDE.length, b = h - top, i, y0, y1;
  c.fillStyle = HUD_HIDE[1]; c.fillRect(0, 0, w, top + u);
  for (i = 0; i < n; i++) { y0 = Math.round((top + b * i / n) * d) / d; y1 = Math.round((top + b * (i + 1) / n) * d) / d; c.fillStyle = HUD_HIDE[i]; c.fillRect(0, y0, w, y1 - y0); }
  if (!top) { c.fillStyle = '#6b3417'; c.fillRect(0, 0, w, u); }
  c.fillStyle = '#8a5a34'; for (i = 2 * u; i < w; i += 7 * u) c.fillRect(i, h - 4 * u, 4 * u, u);
  c.fillStyle = '#140805'; for (i = 2 * u; i < w; i += 7 * u) c.fillRect(i, h - 3 * u, 4 * u, u);
  c.fillStyle = '#a8642c'; c.fillRect(0, h - 2 * u, w, u);
  c.fillStyle = '#0c0504'; c.fillRect(0, h - u, w, u);
}
// The stamp he looks out of. W by H in the bar's own pixels.
function hudStamp(c, x, y, W, H, u) {
  var i;
  c.fillStyle = '#0c0504'; c.fillRect(x + u, y + u, W * u, H * u);
  c.fillStyle = '#f6ead0'; c.fillRect(x, y, W * u, H * u);
  c.fillStyle = '#d2b98c'; c.fillRect(x, y + (H - 1) * u, W * u, u);
  c.fillStyle = '#33150a';
  for (i = 1; i < W - 1; i += 3) { c.fillRect(x + i * u, y, u, u); c.fillRect(x + i * u, y + (H - 1) * u, u, u); }
  for (i = 1; i < H - 1; i += 3) { c.fillRect(x, y + i * u, u, u); c.fillRect(x + (W - 1) * u, y + i * u, u, u); }
  var sky = ['#5f9fc8', '#7db8d6', '#a5d2e0', '#cfe6e0'], a = H - 4;
  for (i = 0; i < 4; i++) { c.fillStyle = sky[i]; c.fillRect(x + 2 * u, y + (2 + Math.round(a * i / 4)) * u, (W - 4) * u, (Math.round(a * (i + 1) / 4) - Math.round(a * i / 4)) * u); }
}

function drawHudBar(c) {
  if (Duo.on) { duoHud(c); return; }
  var w = Fit.cssW, h = HUD.h;
  var sl = Touch.safe.l || 0, sr = Touch.safe.r || 0;

  hudHide(c, w, h);

  var f = HUD.font, S = hudSize(f, w < 520 ? 1 : 0);          // held upright a phone has no room for more

  var u = hudPx(), mid = HUD.top + (HUD.bar - 4 * u) * 0.5;
  var x = sl + Math.round(HUD.pad * 0.6);
  var ps = Math.max(1, Math.round(HUD.bar * 0.055));      // pixel size for the icon

  // Him: his face off the sheet, looking out of a stamp; the pixel head until it loads.
  if (hudSheet(HUD_FACE.clip)) {
    var sh = Math.round((HUD.bar - 6 * u) / u), sw = Math.round(sh * 1.2), sy = Math.round((mid - sh * u * 0.5) * Fit.dpr) / Fit.dpr;
    hudStamp(c, x, sy, sw, sh, u);
    c.save(); c.beginPath(); c.rect(x + u, sy - u, (sw - 2) * u, (sh - 1) * u); c.clip();
    hudFace(c, x + (sw * u - (sh - 3) * u * 1.25) * 0.5, mid + u * 0.5, (sh - 3) * u);
    c.restore();
    x += sw * u + HUD.pad * 0.5;
  } else { hudIcon(c, x, mid - ps * 3, ps); x += ps * 9 + HUD.pad * 0.5; }
  // The story has no lives to count (js/flow.js).
  var story = typeof Flow !== 'undefined' && Flow.mode === 'story';
  if (!story) {
    var lives = ('0' + Math.min(99, P.lives)).slice(-2);
    x += hudText(c, '×' + lives, x, mid, S, HUD_HI, 'left', HUD_LO);
  }
  x += story ? HUD.pad * 0.5 : HUD.pad;

  // Health.
  var cellW = Math.min(w * 0.34, HUD.bar * 5.4);
  var cellH = HUD.bar * 0.34;
  hudCells(c, x, mid - cellH * 0.5, cellW, cellH);
  x += cellW + HUD.pad;

  // Packages on hand: the parcel pickup itself, the three rectangles until it loads.
  var nw = hudNadeSprite(c, x, mid, Math.round(HUD.bar * 0.7));
  if (nw) x += nw + HUD.pad * 0.4;
  else { hudNade(c, x, mid - ps * 2.5, ps); x += ps * 7 + HUD.pad * 0.4; }
  x += hudText(c, '×' + P.grenades, x, mid, S, P.grenades > 0 ? HUD_HI : HUD_DIM, 'left', P.grenades > 0 ? HUD_LO : '');
  // The level's lost letters: the ones he has. With the Route Map, the gaps for the
  // ones he has not as well, and they jump when one of them is close by.
  if (story) {
    var of = HUD.lettersOf(LevelCur.id), lh = Math.round(HUD.bar * 0.32);
    var map = powerHas('map'), near = map && letterNear();
    if (of) x += HUD.pad;
    for (var li = 0; li < of; li++) {
      var got = saveLetterHas(LevelCur.id, li);
      if (!got && !map) continue;
      c.globalAlpha = got ? 1 : near ? 0.62 : 0.24;
      x += hudEnvelope(c, x, mid + 2 - (near && !got ? Math.abs(Math.sin(P.gotItemT + Tally.elapsed * 9 + li)) * HUD.bar * 0.12 : 0), lh) + Math.round(HUD.bar * 0.12);
      c.globalAlpha = 1;
    }
  }
  var leftEnd = x;

  // Clock, hard right, and red when it is nearly gone.
  // The story has nothing to run out of: his time so far, and only if he asked to see it.
  var watch = story && powerHas('stopwatch');
  var clock = !story || Opt.timer || watch, timeLeft = w - sr - HUD.pad;
  var t = story ? 1e6 : Level.time;
  if (clock) {
  var ts = hudTime(story ? Tally.elapsed : t), late = t <= 30;
  var tw = hudText(c, ts, w - sr - HUD.pad, mid, S, late ? (Math.floor(t * 2) & 1 ? '#ff6b5e' : '#ffb4ab') : HUD_HI, 'right', late ? '' : HUD_LO), sw = hudWide('0000000', S);
  timeLeft = w - sr - HUD.pad - tw - HUD.pad * 0.6 - hudWide('TIME', S);
  // A phone held upright has no room for the word: the score would stand on it.
  if (timeLeft - leftEnd < sw + HUD.pad) timeLeft = w - sr - HUD.pad - tw;
  else hudText(c, 'TIME', w - sr - HUD.pad - tw - HUD.pad * 0.6, mid, S, HUD_DIM, 'right');
  // The Stopwatch: the time to beat, green while he is beating it.
  var best = watch && Save.d && Save.d.levels[LevelCur.id] ? Save.d.levels[LevelCur.id].time : 0;
  if (best) {
    hudText(c, 'BEST ' + hudTime(best), w - sr - HUD.pad, HUD.top + HUD.bar - f * 0.42 - 3 * u, hudSize(f * 0.66), Tally.elapsed <= best ? '#9fe8b0' : '#ff9184', 'right');
  }
  }

  // Score, centred in whatever is left — measured between the left cluster and
  // the clock, not at half the width: the face and the parcel made the left
  // side wider and the score ran into the package count.
  var score = ('0000000' + P.score).slice(-7), room = timeLeft - leftEnd - HUD.pad, sS = S;
  while (hudWide(score, sS) > room && sS * Fit.dpr > 1.5) sS -= 1 / Fit.dpr;
  // Upright, with three letters found and the clock on, there is no room for it at all: then it waits for the count-up.
  if (hudWide(score, sS) <= room) hudText(c, score, (leftEnd + timeLeft) * 0.5, mid, sS, HUD_HI, 'center', HUD_LO);

  // What you just picked up, briefly, under the bar.
  if (P.gotItemT > 0 && !(typeof flowOwns === 'function' && flowOwns())) {
    var a = Math.min(1, P.gotItemT / 0.45);
    c.globalAlpha = a;
    // Something of his for good gets a line more, and longer to be read.
    if (Powers.momentT > 0 && Powers.moment && Powers.moment.lasts === 'save') drawPowerBanner(c, w * 0.5, h + f * 0.7, f);
    else { var gs = Math.max(2, Math.round(f / 8.5)); uiTextO(c, ITEM_NAME[P.gotItem] || '', w * 0.5, h + f * 1.4 + gs * 4, gs, PAL.itemGlow, 'center'); }
    c.globalAlpha = 1;
  }

  // Everything he has that can end hangs under the bar as a picture (powers.js).
  drawPowerTabs(c, sl + HUD.pad, h, Math.round(HUD.bar * 0.72));
}
