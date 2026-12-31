'use strict';
// ---------------------------------------------------------------------------
// TWO CARRIERS, what is seen of it: the shared picture, the blue one, the parcel, the bar with two faces, the pads and the screen
// where each of them says what he plays with. The rules are in js/duo.js.
// ---------------------------------------------------------------------------

sprAdd([
  { sheet: 'duo-parcel.png', clip: 'duo.fall', w: 256, h: 256, frames: 3, row: 0, oy: 232 },
  { sheet: 'duo-parcel.png', clip: 'duo.wait', w: 256, h: 256, frames: 5, row: 1, oy: 232 },
  { sheet: 'duo-parcel.png', clip: 'duo.burst', w: 256, h: 256, frames: 5, row: 2, oy: 232 },
  { sheet: 'duo-parcel.png', clip: 'duo.land', w: 256, h: 256, frames: 3, row: 3, oy: 232 }
]);
var DUO_COL = ['#ff9a3a', '#62b0ff'];

// --- the picture -----------------------------------------------------------------------
//
// The camera of one man (camStep, js/render.js) follows a man who is not there: he stands in the middle of the two. What is added is
// how much of the world is shown, that both are always in it, and that nothing jumps when one of them goes down or comes back.

var DuoV = { x: 0, y: 0, w: 28, h: 80, vx: 0, vy: 0, grounded: true, onWall: false, facing: 1, knockT: 0, lost: false, footY: 0 };
var DuoCam = { pass: false, who: -1, ox: 0, oy: 0, span: 0, high: 0, px: 0, pf: 0, zv: 0, inn: false };

function duoFoot(s) {                     // the height the picture keeps for him: a jump does not move it
  var p = s.P, feet = p.y + p.h;
  if (p.grounded || (p.onWall && Math.abs(feet - s.gy) > TS * 2.5) || feet > s.gy) s.gy = feet;
  return Math.min(s.gy, feet + CAM_BAND * TS);
}
function duoCam(dt, snap) {
  var a = Duo.a[0], b = Duo.a[1], A = duoIn(0), B = duoIn(1), C = DuoCam, V = DuoV, who = (A ? 1 : 0) | (B ? 2 : 0), p, fa = duoFoot(a), fb = duoFoot(b), x, feet, t;
  if (!who) who = Duo.rest + 1;
  if (who === 3) {
    p = a.P; var q = b.P;
    // How far apart they are, and will be in a moment if they run on like this.
    C.span = Math.abs(p.x - q.x) + p.w + Math.max(0, (q.vx - p.vx) * (q.x > p.x ? 1 : -1)) * 0.2; C.high = Math.abs(fa - fb);
    x = (p.x + q.x) * 0.5; t = Math.min(1, C.high / (TS * 8));
    feet = (fa + fb) * 0.5 + view.h * 0.155 * t;
    V.vx = (p.vx + q.vx) * 0.5; V.vy = 0; V.grounded = true; V.onWall = false; V.knockT = 0; V.lost = false; V.footY = feet;
    V.facing = p.facing === q.facing ? p.facing : V.facing;
  } else {
    p = Duo.a[who - 1].P; C.span = C.high = 0;
    x = p.x; feet = p.y + p.h;
    V.vx = p.vx; V.vy = p.vy; V.grounded = p.grounded; V.onWall = p.onWall; V.knockT = p.knockT; V.lost = p.lost; V.footY = p.footY; V.facing = p.facing;
  }
  if (snap) C.ox = C.oy = 0;
  else if (who !== C.who) { C.ox = C.px - x; C.oy = C.pf - feet; }
  t = Math.exp(-3.2 * dt); C.ox *= t; C.oy *= t; C.who = who;
  V.x = x + C.ox; V.y = feet + C.oy - V.h; C.px = V.x; C.pf = feet + C.oy;
  var him = P;
  P = V; C.pass = true;
  try { if (snap) { camSnap(); camSnap(); } else camStep(dt); } finally { P = him; C.pass = false; }
  if (Stage.phase !== ST_PLAY || Math.abs(C.ox) > TS || Math.abs(C.oy) > TS) return;
  duoKeep(who, snap);
}
// Whatever else the picture wants, everybody is in it.
function duoKeep(who, snap) {
  var k, p, l = 1e9, r = -1e9, hi = 1e9, lo = -1e9, m = TS * 2.4, y;
  for (k = 0; k < 2; k++) {
    if (!(who >> k & 1)) continue;
    p = Duo.a[k].P; l = Math.min(l, p.x); r = Math.max(r, p.x + p.w);
    if (p.y + p.h >= World.py || p.lost) continue;
    hi = Math.min(hi, p.y - TS * 1.6 / Cam.zoom); lo = Math.max(lo, p.y + p.h + TS - view.h);
  }
  var min = r + m - view.w, max = l - m, x = min > max ? (min + max) * 0.5 : Math.max(min, Math.min(max, Cam.x));
  x = clampCamX(x);
  if (x !== Cam.x) { Cam.x = x; Cam.vx = 0; }
  if (hi < 1e9) {
    y = lo > hi ? (lo + hi) * 0.5 : Math.max(lo, Math.min(hi, Cam.y));
    y = clampCamY(y);
    if (y !== Cam.y) { Cam.y = y; Cam.vy = 0; }
  }
  if (snap) { Cam.prevX = Cam.x; Cam.prevY = Cam.y; }
}
// How much of the world is shown: enough for both, never more than twice as much each way. (camZoom asks.)
function duoZoom(want) {
  var C = DuoCam, z = want;
  if (C.span > 0) z = Math.min(z, duoFull() / (C.span + CAM_EDGE * TS * 2 + TS), (TUNE.viewH || VIEW_H) / (C.high + 80 + TS * 5.5));
  z = Math.max(duoLeast(), z);
  // It does not breathe with every step they take: it starts coming back in only for something worth it, and then goes all the way.
  if (z <= Cam.zoom + 0.004) C.inn = false; else if (z > Cam.zoom + 0.06 || z >= want) C.inn = true;
  return z > Cam.zoom && !C.inn ? Cam.zoom : z;
}
// The picture opens and closes like a door on a spring: a new size every step, slowly off and slowly to rest. (Evrtek, 2026-12-31: "The
// zoom in and zoom out frame rates seem choppy": it went in jumps of 1/64, a third of the steps.) The canvas keeps one size for all of it
// (duoSize), and the exact size, which is no whole number, is made by how large the canvas is shown (fitView).
function duoZoomStep(want, dt) {
  var C = DuoCam, z = duoZoom(want), was = Cam.zoom, h0 = view.eh, mx = Cam.x + view.w * 0.5, top = Cam.y + (view.h - view.eh) * 0.5, now = z;
  if (dt < 0.5) {
    var a = Math.log(was), d = a - Math.log(z), o = 2 / (d > 0 ? 0.28 : 0.75), x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), t = (C.zv + o * d) * dt;
    C.zv = (C.zv - o * t) * e; now = Math.exp(Math.log(z) + (d + t) * e);
    if (Math.abs(now - z) < 0.0006 && Math.abs(C.zv) < 0.02) { now = z; C.zv = 0; }
  } else C.zv = 0;
  if (now === was) return;
  Cam.zoom = now;
  if (typeof fitView === 'function') fitView();
  Cam.x = Cam.prevX = mx - view.w * 0.5;
  Cam.y = Cam.prevY = top + (h0 - view.eh) * (TUNE.camAnchor || 0.655) - (view.h - view.eh) * 0.5;
}
// (resizeView asks.) How much is shown, exactly; the whole pixels that hold it; and a canvas for the widest there is.
function duoSize(aspect) {
  var full = (TUNE.viewH | 0) || VIEW_H, w, h, k = Math.max(ASPECT_MIN, Math.min(ASPECT_MAX, aspect));
  view.eh = full / Cam.zoom; view.ew = view.eh * k;
  view.h = Math.ceil(view.eh / 2 - 0.001) * 2; view.w = Math.ceil(view.ew / 2 - 0.001) * 2;
  h = Math.max(view.h, Math.ceil(full / DUO_ZOOM / 2) * 2); w = Math.max(view.w, Math.ceil(full * k / DUO_ZOOM / 2) * 2);
  if (back.width !== w || back.height !== h) { back.width = w; back.height = h; }
  bx.imageSmoothingEnabled = false;
}

// --- the two of them, and the parcel -------------------------------------------------------

function duoDraw(cx, cy, alpha) {
  if (feelDying()) { duoRest(); drawPlayer(cx, cy, alpha); return; }
  duoBoxDraw(cx, cy, alpha);
  for (var n = 0; n < 2; n++) {
    var k = n ? Duo.rest : 1 - Duo.rest, s = Duo.a[k];
    if (s.up ? s.hid || (k === Duo.rest && !Stage.shown) : !(s.fall > 0)) continue;
    duoUse(k);
    if (s.up) drawPowersBack(cx, cy, alpha);
    drawPlayer(cx, cy, alpha);
    if (s.up) { drawPowers(cx, cy, alpha); duoMark(s, cx, cy, alpha); }
  }
  duoRest();
}
// A small arrow in his colour over his head: at the start, back from the parcel, and when the picture is so wide that both are small.
function duoMark(s, cx, cy, alpha) {
  if (P.inside || !(s.mark > 0 || Cam.zoom < 0.74)) return;
  var u = Math.max(2, Math.round(2 / Cam.zoom)), x = Math.round(P.prevX + (P.x - P.prevX) * alpha + P.w * 0.5 - cx), y = Math.round(P.prevY + (P.y - P.prevY) * alpha - cy - 14 - (Math.floor(Flow.t / 16) & 1) * u), i;
  if (P.crouch) y -= 4;
  for (i = 0; i < 5; i++) { bx.fillStyle = '#101012'; bx.fillRect(x - (5 - i) * u, y - (6 - i) * u, (10 - i * 2) * u, 2 * u); }
  for (i = 0; i < 4; i++) { bx.fillStyle = DUO_COL[s.k]; bx.fillRect(x - (4 - i) * u, y - (5 - i) * u, (8 - i * 2) * u, u); }
}
function duoBoxDraw(cx, cy, alpha) {
  var b = Duo.box, clip, f, x, y, t = b.t;
  if (!b.on || b.st === BOX_WAIT) return;
  x = Math.round(b.x + b.w * 0.5 - cx); y = Math.round(b.py + (b.y - b.py) * alpha + b.h - cy);
  if (b.st === BOX_FALL) { clip = 'duo.fall'; f = [0, 1, 2, 1][Math.floor(t * 4) & 3]; }
  else if (b.st === BOX_LAND) { clip = 'duo.land'; f = Math.min(2, Math.floor(t / 0.08)); }
  else if (b.st === BOX_OPEN) { clip = 'duo.burst'; f = t < 0.05 ? 0 : t < 0.15 ? 1 : t < 0.28 ? 2 : t < 0.42 ? 3 : 4; }
  else { t %= 2.3; clip = 'duo.wait'; f = t < 0.8 ? 0 : t < 1.4 ? 1 : t < 1.55 ? 2 : t < 1.75 ? 3 : t < 1.85 ? 2 : 4; }
  if (!sprDraw(bx, clip, f, x, y, false)) { bx.fillStyle = '#b88850'; bx.fillRect(x - 28, y - 86, 56, 86); bx.fillStyle = '#e7d9bd'; bx.fillRect(x - 4, y - 86, 8, 86); }
  if (b.st === BOX_OPEN) return;
  // Out of the picture: where it is, at the edge.
  var m = 40, X = Math.max(m, Math.min(view.w - m, x)), Y = Math.max(m + 20, Math.min(view.h - m, y - 43)), u = 3, i, dx, dy;
  if (X === x && Y === y - 43 || x > -20 && x < view.w + 20 && y > 30 && y < view.h + 60) return;
  dx = x < 0 ? -1 : x > view.w ? 1 : 0; dy = dx ? 0 : y < 60 ? -1 : 1;
  bx.fillStyle = '#101012'; bx.fillRect(X - 15, Y - 15, 30, 30); bx.fillStyle = '#c8904c'; bx.fillRect(X - 12, Y - 12, 24, 24);
  bx.fillStyle = '#f0dcae'; bx.fillRect(X - 2, Y - 12, 4, 24); bx.fillRect(X - 12, Y - 3, 24, 4);
  bx.fillStyle = DUO_COL[b.who];
  for (i = 0; i < 4; i++) {
    if (dx) bx.fillRect(X + dx * (20 + i * u) - (dx < 0 ? u : 0), Y - (4 - i) * u, u, (8 - i * 2) * u);
    else bx.fillRect(X - (4 - i) * u, Y + dy * (20 + i * u) - (dy < 0 ? u : 0), (8 - i * 2) * u, u);
  }
}

// --- the bar: his things on the left, the other one's on the right -----------------------------

function duoHud(c) {
  var w = Fit.cssW, h = HUD.h, u = hudPx(), mid = HUD.top + (HUD.bar - 4 * u) * 0.5, S = hudSize(HUD.font), sl = Touch.safe.l || 0, sr = Touch.safe.r || 0;
  var sh = Math.round((HUD.bar - 6 * u) / u), sw = Math.round(sh * 1.2), cellW = Math.min(w * 0.17, HUD.bar * 4), cellH = HUD.bar * 0.34, gap = HUD.pad * 0.5;
  var wide = sw * u + gap + cellW + HUD.pad * 0.7 + HUD.bar * 0.75 + hudWide('×9', S), f = HUD.font, k, x, x0, story = Flow.mode === 'story';
  hudHide(c, w, h);
  for (k = 0; k < 2; k++) {
    duoUse(k);
    var s = Duo.a[k], sy = Math.round((mid - sh * u * 0.5) * Fit.dpr) / Fit.dpr;
    x = x0 = k ? w - sr - HUD.pad * 0.6 - wide : sl + Math.round(HUD.pad * 0.6);
    x = x0 = Math.round(x * Fit.dpr) / Fit.dpr;
    hudStamp(c, x, sy, sw, sh, u);
    c.save(); c.beginPath(); c.rect(x + u, sy - u, (sw - 2) * u, (sh - 1) * u); c.clip();
    if (s.up) duoFace(c, k, x + (sw * u - (sh - 3) * u * 1.25) * 0.5, mid + u * 0.5, (sh - 3) * u);
    else { var q = hudSheet('duo.wait'); if (q) hudBlit(c, q.img, 96, 256 + 144, 66, 90, x + (sw - sh * 0.62) * 0.5 * u, mid + u, (sh - 2) * u); }     // he is in the post
    c.restore();
    c.fillStyle = DUO_COL[k]; c.fillRect(x + 2 * u, sy + (sh - 2) * u, (sw - 4) * u, u);
    x += sw * u + gap;
    c.globalAlpha = s.up ? 1 : 0.4;
    hudCells(c, x, mid - cellH * 0.5, cellW, cellH);
    x += cellW + HUD.pad * 0.7;
    x += (hudNadeSprite(c, x, mid, Math.round(HUD.bar * 0.62)) || HUD.bar * 0.6) + HUD.pad * 0.3;
    hudText(c, '×' + P.grenades, x, mid, S, P.grenades > 0 ? HUD_HI : HUD_DIM, 'left', P.grenades > 0 ? HUD_LO : '');
    c.globalAlpha = 1;
    if (s.up) drawPowerTabs(c, x0 + gap, h, Math.round(HUD.bar * 0.62));
    if (P.gotItemT > 0 && !flowOwns()) {
      c.globalAlpha = Math.min(1, P.gotItemT / 0.45);
      var bx0 = k ? w * 0.75 : w * 0.25;
      if (Powers.momentT > 0 && Powers.moment && Powers.moment.lasts === 'save') drawPowerBanner(c, w * 0.5, h + f * 0.7, f);
      else { var gs = Math.max(2, Math.round(f / 8.5)); uiTextO(c, ITEM_NAME[P.gotItem] || '', bx0, h + HUD.bar * 0.8 + f + gs * 4, gs, DUO_COL[k], 'center'); }
      c.globalAlpha = 1;
    }
  }
  duoRest();
  // What is theirs together, in the middle: the lost letters, the score, the clock if somebody asked for it.
  var l = sl + HUD.pad * 1.6 + wide, r = w - sr - HUD.pad * 1.6 - wide, score = ('0000000' + P.score).slice(-7), parts = 0, of = story ? HUD.lettersOf(LevelCur.id) : 0, lh = Math.round(HUD.bar * 0.32), map = powerHas('map'), near = map && letterNear(), i, got, n = 0;
  var clock = !story || Opt.timer || powerHas('stopwatch'), ts = clock ? hudTime(story ? Tally.elapsed : Level.time) : '';
  for (i = 0; i < of; i++) if (map || saveLetterHas(LevelCur.id, i)) n++;
  parts = hudWide(score, S) + (n ? n * lh * 1.8 + HUD.pad * 0.6 : 0) + (clock ? hudWide(ts, S) + HUD.pad : 0);
  while (parts > r - l && S * Fit.dpr > 1.5) { S -= 1 / Fit.dpr; parts = hudWide(score, S) + (n ? n * lh * 1.8 + HUD.pad * 0.6 : 0) + (clock ? hudWide(ts, S) + HUD.pad : 0); }
  x = (l + r - parts) * 0.5;
  for (i = 0; i < of; i++) {
    got = saveLetterHas(LevelCur.id, i);
    if (!got && !map) continue;
    c.globalAlpha = got ? 1 : near ? 0.62 : 0.24; hudEnvelope(c, x, mid + 2, lh); c.globalAlpha = 1; x += lh * 1.8;
  }
  if (n) x += HUD.pad * 0.6;
  x += hudText(c, score, x, mid, S, HUD_HI, 'left', HUD_LO) + HUD.pad;
  if (clock) hudText(c, ts, x, mid, S, !story && Level.time <= 30 ? '#ff6b5e' : HUD_HI, 'left', HUD_LO);
}
function duoFace(c, k, x, midY, tall) {
  var s = hudSheet(HUD_FACE.clip);
  if (!s) return 0;
  var img = k ? sprRecolour(SPR.sheets[s.c.file], DUO_PAL).img : s.img;
  return hudBlit(c, img, s.c.x + HUD_FACE.x, s.c.y + s.c.row * s.c.h + HUD_FACE.y, HUD_FACE.w, HUD_FACE.h, x, midY, tall);
}

// --- what each of them plays with ---------------------------------------------------------------

function duoPadNew() { return { index: -1, on: false, kind: 'xbox', jump: false, toss: false, spec: false, run: false, start: false, back: false, mj: false, ms: false, held: true, stick: false, x: 0, y: 0, navT: 0, menu: false }; }
function duoPadList() {
  var out = [], l = navigator.getGamepads ? navigator.getGamepads() : [];
  for (var i = 0; l && i < l.length; i++) if (l[i] && l[i].connected && l[i].buttons.length >= 4) out.push(l[i]);
  return out;
}
// Enough for two: two pads, or one and a keyboard.
function duoReady() { var n = duoPadList().length; return n > 1 || (n === 1 && !Touch.on); }
function duoStart(devs) {
  duoBegin(devs);
  Duo.keys = -1; Duo.deaf = duoCopy(Input);
  for (var k = 0; k < 2; k++) {
    var d = devs[k], s = Duo.a[k];
    s.Pad = duoPadNew(); s.Input.last = d && d.kind === 'pad' ? 'pad' : 'keys';
    if (d && d.kind === 'pad') { s.Pad.index = d.index; s.Pad.on = duoPadList().some(function (g) { return g.index === d.index; }); s.Pad.kind = d.name; } else if (d) Duo.keys = k;
  }
  Pad = Duo.a[Duo.cur].Pad;
  if (Fit.cssW) fitView();
  SAVE_KEY_SLOT = 'mailrun.duo.';                                    // the two of them have their own three places
}
function duoStop() {
  if (!Duo.on) return;
  saveFlush(); duoEnd(); Pad = duoPadNew(); Input.px = Input.py = 0; Input.last = 'keys';
  SAVE_KEY_SLOT = 'mailrun.slot.';
  if (Fit.cssW) fitView();
}
// In padPoll's place: each of them reads his own, and nobody else's.
function duoPads(now, dt, only) {
  var l = navigator.getGamepads ? navigator.getGamepads() : [], k, s, gp, i, g, o;
  for (k = 0; k < 2; k++) {
    s = Duo.a[k];
    if (!s.dev || s.dev.kind !== 'pad') continue;
    duoUse(k); o = Duo.a[1 - k];
    gp = l && l[Pad.index]; if (gp && (!gp.connected || gp.buttons.length < 4)) gp = null;
    if (!gp) {
      if (Pad.on) { padFree(now); Pad.on = false; duoRest(); if (!only) padLost(); duoUse(k); Input.last = 'pad'; }
      // Back again, perhaps under another number: the first one that is pressed and is not the other one's is his.
      for (i = 0; l && i < l.length; i++) {
        g = l[i];
        if (g && g.connected && g.buttons.length >= 4 && !(o.dev && o.dev.kind === 'pad' && o.Pad.index === i) && padAny(g, [0, 1, 2, 3, 9])) { Pad.index = i; Pad.kind = padKind(g.id); Pad.on = true; Pad.held = true; break; }
      }
      continue;
    }
    if (!Pad.on) { Pad.on = true; Pad.held = true; }
    if (only) Pad.held = true; else padRead(gp, now, dt);
    duoUse(k);
  }
  duoRest();
}

// WHO PLAYS WITH WHAT. Whoever presses first is the first carrier. Nothing to choose from a list: press your own button, and there you are.
Screens.join = {
  open: function () { this.dev = [null, null]; this.t = 0; this.was = {}; this.pop = [0, 0]; this.go = 0; var l = duoPadList(); for (var i = 0; i < l.length; i++) { this.was[l[i].index] = -1; padTake(l[i]); } },
  who: function (kind, index) { for (var k = 0; k < 2; k++) if (this.dev[k] && this.dev[k].kind === kind && this.dev[k].index === index) return k; return -1; },
  yes: function (kind, index, name) {
    if (this.go) return;
    if (this.who(kind, index) >= 0) return;
    var k = !this.dev[0] ? 0 : !this.dev[1] ? 1 : -1;
    if (k < 0) return;
    this.dev[k] = { kind: kind, index: index, name: name }; this.pop[k] = 14; sfx('getSatchel');
    if (this.dev[0] && this.dev[1]) this.go = 1;                       // both there: on they go, nothing more to press
  },
  no: function (kind, index) {
    var k = this.who(kind, index);
    this.go = 0; sfx('menu');
    if (k >= 0 && this.dev[1 - k]) this.dev[k] = null; else this.leave();
  },
  leave: function () { flowBack(); Pad.menu = null; Screens.menu.open(); },
  typed: function (e) {
    if (e.repeat) return true;
    if (e.code === 'Escape' || (e.code === 'Backspace' && this.who('keys', 0) >= 0)) this.no('keys', 0);
    else if (!/^(F\d+|Tab|Alt|Control|Meta|Print|Context|Volume|Audio|Media)/.test(e.code)) this.yes('keys', 0, 'keys');       // any key
    return true;
  },
  step: function () {
    this.t++;
    if (UI.tap === UI_BACK) { this.leave(); return; }
    var l = duoPadList(), i, g, b, w, k, seen = {};
    for (i = 0; i < l.length; i++) {
      g = l[i]; seen[g.index] = 1; w = this.was[g.index] === undefined ? 0 : this.was[g.index];
      b = padTake(g) & 0xffff; this.was[g.index] = b; b &= ~w;
      if (!b) continue;
      if (this.who('pad', g.index) < 0) this.yes('pad', g.index, padKind(g.id));       // any button
      else if (b & 2) { this.no('pad', g.index); if (flowTop() !== 'join') return; }
    }
    for (k = 0; k < 2; k++) { if (this.pop[k] > 0) this.pop[k]--; if (this.dev[k] && this.dev[k].kind === 'pad' && !seen[this.dev[k].index]) { this.dev[k] = null; this.go = 0; } }     // pulled out
    if (this.go && ++this.go > 40) {
      var d = this.dev;
      sfx('start'); flowBack(); duoStart(d);
      if (saveLatest() >= 0) Screens.menu.open(); else flowOpen('names', 0);       // a round begun before: go on with it, or a new one?
    }
  },
  draw: function (c) {
    scrBack(c);
    var W = view.w, w = Math.min(330, (W - 90) / 2), h = 268, y = 92, k, x, d, m, both = this.dev[0] && this.dev[1], blink = (this.t >> 4) & 1, S = uiSmall();
    uiHead(c, 'WHO PLAYS WITH WHAT?', W / 2, 20, 3, W - 120);
    for (k = 0; k < 2; k++) {
      d = this.dev[k]; x = Math.round(k ? W / 2 + 14 : W / 2 - 14 - w); m = x + w / 2;
      uiPanel(c, x, y, w, h, 'paper'); scrAirmail(c, x + 4, y + 4, w - 8, 6);
      uiRect(c, x + 14, y + 20, w - 28, 138, d ? '#a5d2e0' : UI_C.cardLo); uiRect(c, x + 14, y + 150, w - 28, 8, d ? '#8a6a48' : '#bfa677');
      var up = this.pop[k] > 0 ? Math.round(Math.sin((14 - this.pop[k]) / 14 * Math.PI) * 18) : 0;
      if (d) this.man(c, k, m, y + 150 - up);
      else { c.globalAlpha = 0.3; SPR.flat = UI_C.cardInk; this.man(c, k, m, y + 150); SPR.flat = ''; c.globalAlpha = 1; }
      uiNip(c, x + 20, y + 26, 40, 34, 4, UI_C.ink); uiNip(c, x + 22, y + 28, 36, 30, 4, DUO_COL[k]); uiText(c, String(k + 1), x + 40, y + 54, 3, UI_C.ink, 'center');
      if (d) {
        this.dev[k].kind === 'pad' ? this.pad(c, m, y + 188) : this.keys(c, m, y + 188);
        uiText(c, d.kind === 'pad' ? 'CONTROLLER' : 'KEYBOARD', m, y + 248, 3, UI_C.cardInk, 'center');
      } else if (k && !this.dev[0]) uiText(c, 'THEN THE OTHER ONE', m, y + 208, S, UI_C.tan, 'center');
      else {
        // His own button, whichever thing he has in his hands.
        this.pad(c, m - w * 0.24, y + 188); uiText(c, 'OR', m, y + 198, S, UI_C.tan, 'center'); this.keys(c, m + w * 0.24, y + 188);
        uiText(c, 'PRESS ANY BUTTON', m, y + 248, uiSize('PRESS ANY BUTTON', 3, w - 24), blink ? UI_C.rust : UI_C.cardInk, 'center');
      }
    }
    if (both) uiTextS(c, 'READY!', W / 2, y + h + 52, 4, UI_C.gold, 'center');
    else uiTextS(c, 'WHOEVER PRESSES FIRST IS NUMBER 1', W / 2, y + h + 46, S, UI_C.paper, 'center');
    uiTextS(c, 'ESC OR ' + PAD_NAME[this.kind()].back + ': BACK', W / 2, view.h - 14, 2, UI_C.dim, 'center');
    uiBackButton(c);
  },
  kind: function () { var l = duoPadList(); return l.length ? padKind(l[0].id) : 'xbox'; },
  man: function (c, k, x, y) { c.save(); c.translate(x, y); c.scale(1.5, 1.5); sprDraw(c, 'carrier.idle', (this.t >> 3) % 4, 0, 0, k === 1, SPR.flat ? null : k ? DUO_PAL : null); c.restore(); },
  pad: function (c, x, y) {
    x = Math.round(x); y = Math.round(y);
    uiNip(c, x - 34, y - 14, 68, 28, 6, UI_C.ink); uiNip(c, x - 40, y - 4, 24, 30, 6, UI_C.ink); uiNip(c, x + 16, y - 4, 24, 30, 6, UI_C.ink);
    uiNip(c, x - 32, y - 12, 64, 24, 6, '#5a5f6c'); uiNip(c, x - 38, y - 2, 20, 26, 6, '#5a5f6c'); uiNip(c, x + 18, y - 2, 20, 26, 6, '#5a5f6c'); uiRect(c, x - 26, y - 12, 52, 2, '#8a92a2');
    uiRect(c, x - 26, y - 1, 14, 4, UI_C.paper); uiRect(c, x - 21, y - 6, 4, 14, UI_C.paper);
    uiRect(c, x + 17, y - 8, 5, 5, UI_C.gold); uiRect(c, x + 11, y - 2, 5, 5, '#62b0ff'); uiRect(c, x + 23, y - 2, 5, 5, UI_C.red); uiRect(c, x + 17, y + 4, 5, 5, UI_C.green);
  },
  keys: function (c, x, y) {
    x = Math.round(x); y = Math.round(y);
    uiNip(c, x - 44, y - 14, 88, 38, 4, UI_C.ink); uiNip(c, x - 42, y - 12, 84, 34, 4, '#5a5f6c');
    for (var r = 0; r < 2; r++) for (var i = 0; i < 8; i++) uiRect(c, x - 38 + i * 10 - r * 0, y - 9 + r * 10, 7, 7, UI_C.paper);
    uiRect(c, x - 38, y + 11, 14, 7, UI_C.paper); uiRect(c, x - 20, y + 11, 40, 7, UI_C.gold); uiRect(c, x + 24, y + 11, 13, 7, UI_C.paper);
  }
};

// BOTH NAMES AT ONCE: a card and a little keyboard on each side, each of them on his own. (Evrtek, 2026-12-31: "the players should put
// their names in at the same time.") Whoever has the real keyboard just types.
Screens.names = {
  open: function (slot) {
    this.slot = slot; this.t = 0; this.go = 0; this.p = [];
    for (var k = 0; k < 2; k++) this.p.push({ s: '', sel: k === Duo.keys ? 28 : 0, done: false, was: -1, x: 0, y: 0, nav: 0, pop: 0 });
    var l = duoPadList(); for (k = 0; k < l.length; k++) padTake(l[k]);
  },
  leave: function () { sfx('menu'); flowBack(); if (flowTop() !== 'menu') return; if (saveLatest() < 0) duoStop(); Screens.menu.open(); },
  put: function (k, ch) { var p = this.p[k]; if (!p.done && p.s.length < SAVE_NAME_MAX) { p.s += ch; sfx('tallyTick'); } },
  rub: function (k) {
    var p = this.p[k];
    if (p.done) { p.done = false; this.go = 0; sfx('menu'); } else if (p.s) { p.s = p.s.slice(0, -1); sfx('menu'); } else this.leave();
  },
  ok: function (k) { var p = this.p[k]; if (p.done) return; p.done = true; p.pop = 14; sfx('getSatchel'); },
  pick: function (k) { var p = this.p[k]; if (p.done) return; if (p.sel === 28) this.ok(k); else if (p.sel === 27) { if (p.s) this.rub(k); } else this.put(k, NAME_KEYS.charAt(p.sel)); },
  move: function (k, x, y) {
    var p = this.p[k], n = p.sel;
    if (p.done) return;
    if (y > 0) n = n >= 27 ? (n === 27 ? 2 : 6) : n < 18 ? n + NAME_COLS : n % NAME_COLS < 5 ? 27 : 28;
    else if (y < 0) n = n === 27 ? 20 : n === 28 ? 24 : n >= NAME_COLS ? n - NAME_COLS : n % NAME_COLS < 5 ? 27 : 28;
    else if (n >= 27) n = 55 - n;
    else n = n - n % NAME_COLS + (n % NAME_COLS + x + NAME_COLS) % NAME_COLS;
    if (n !== p.sel) { p.sel = n; sfx('tallyTick'); }
  },
  typed: function (e) {
    var k = Duo.keys, c = e.code;
    if (c === 'Escape') { if (!e.repeat) { if (k >= 0 && this.p[k].done) this.rub(k); else this.leave(); } return true; }
    if (k < 0) return true;
    if (/^Key[A-Z]$/.test(c)) { if (!e.repeat) { this.put(k, c.slice(3)); this.p[k].sel = 28; } }
    else if (/^Digit\d$/.test(c)) { if (!e.repeat) this.put(k, c.slice(5)); }
    else if (c === 'Backspace') { if (this.p[k].s || this.p[k].done) this.rub(k); }
    else if (c === 'Space') { if (this.p[k].sel < 28) this.pick(k); else if (this.p[k].s) this.put(k, ' '); }
    else if (c === 'Enter' || c === 'NumpadEnter') { if (!e.repeat) this.pick(k); }
    else if (/^Arrow/.test(c)) this.move(k, c === 'ArrowLeft' ? -1 : c === 'ArrowRight' ? 1 : 0, c === 'ArrowUp' ? -1 : c === 'ArrowDown' ? 1 : 0);
    return true;
  },
  step: function () {
    var k, p, s, g, b, n, x, y, ax, ay, way, l;
    this.t++;
    if (UI.tap === UI_BACK) { this.leave(); return; }
    if (UI.tap >= 0 && UI.tap < 80) { k = UI.tap >= 40 ? 1 : 0; this.p[k].sel = UI.tap % 40; this.pick(k); }
    duoPads(performance.now() / 1000, 1 / 60, true);                         // pulled out, and back again
    l = navigator.getGamepads ? navigator.getGamepads() : [];
    for (k = 0; k < 2; k++) {
      p = this.p[k]; s = Duo.a[k]; if (p.pop > 0) p.pop--;
      if (!s.dev || s.dev.kind !== 'pad' || !(g = l && l[s.Pad.index]) || !g.connected) continue;
      b = padTake(g); n = p.was < 0 ? 0 : b & ~p.was; p.was = b;
      ax = g.axes[0] || 0; ay = g.axes[1] || 0; x = y = 0;
      if (Math.sqrt(ax * ax + ay * ay) > 0.5) { way = padWay(ax, ay); if (Math.abs(ax) > Math.abs(ay)) x = way[0]; else y = way[1]; }
      if (b & 0x4000) x = -1; if (b & 0x8000) x = 1; if (b & 0x1000) y = -1; if (b & 0x2000) y = 1;
      if (x !== p.x || y !== p.y) { p.nav = 22; if (x || y) this.move(k, x, y); } else if ((x || y) && --p.nav <= 0) { p.nav = 7; this.move(k, x, y); }
      p.x = x; p.y = y;
      if (n & 1) this.pick(k);
      if (n & 0x200) this.ok(k);
      if (n & 6) { this.rub(k); if (flowTop() !== 'names') return; }
    }
    if (!(this.p[0].done && this.p[1].done)) { this.go = 0; return; }
    if (++this.go < 34) return;
    this.go = -1e9; sfx('start'); flowNewGame(this.slot, this.p[0].s, this.p[1].s || 'PARTNER');
  },
  draw: function (c) {
    scrBack(c);
    var W = view.w, w = Math.min(410, Math.floor((W - 44) / 2)), q = Math.floor((w - 20) / NAME_COLS), h = 336, y = 78, k, p, x, m, i, s, S, on, gx, gy, kh = 42, up, kb;
    uiHead(c, 'WHO IS CARRYING?', W / 2, 16, 3, W - 220);
    for (k = 0; k < 2; k++) {
      p = this.p[k]; x = Math.round(k ? W / 2 + 8 : W / 2 - 8 - w); m = x + w / 2; up = p.pop > 0 ? Math.round(Math.sin((14 - p.pop) / 14 * Math.PI) * 14) : 0; kb = Duo.a[k].dev && Duo.a[k].dev.kind === 'keys';
      uiPanel(c, x, y, w, h);
      uiPanel(c, x + 10, y + 10, w - 20, 92, 'paper'); scrAirmail(c, x + 14, y + 14, w - 28, 6);
      c.save(); c.beginPath(); c.rect(x + 12, y + 20 - 16, 88, 96); c.clip(); c.translate(x + 54, y + 98 - up); sprDraw(c, 'carrier.idle', (this.t >> 3) % 4, 0, 0, false, k ? DUO_PAL : null); c.restore();
      uiRect(c, x + 100, y + 82, w - 120, 4, DUO_COL[k]);
      s = p.s || (k ? 'PARTNER' : 'CARRIER'); S = uiSize('WWWWWWWW', 4, w - 130); on = p.s || p.done;
      uiText(c, s, x + 102, y + 72, S, on ? UI_C.cardInk : UI_C.cardLo);
      if (!p.done && p.s.length < SAVE_NAME_MAX && (this.t >> 4) & 1) uiRect(c, x + 102 + (p.s ? uiTextW(p.s, S) + 4 : -8), y + 44, 4, 30, UI_C.ember);
      gx = x + Math.round((w - q * NAME_COLS) / 2); gy = y + 112;
      if (p.done) { uiTextS(c, 'READY!', m, gy + 92, 5, UI_C.gold, 'center'); uiText(c, (kb ? 'BACKSPACE' : PAD_NAME[Duo.a[k].Pad.kind].back.toUpperCase()) + ': CHANGE IT', m, gy + 134, 2, UI_C.tan, 'center'); continue; }
      for (i = 0; i < 27; i++) this.key(c, k, i, NAME_KEYS.charAt(i), gx + (i % NAME_COLS) * q, gy + Math.floor(i / NAME_COLS) * kh, q, kh);
      this.key(c, k, 27, 'RUB OUT', gx, gy + 3 * kh + 6, 4.5 * q, kh); this.key(c, k, 28, 'DONE', gx + 4.5 * q, gy + 3 * kh + 6, 4.5 * q, kh);
      uiText(c, kb ? 'TYPE IT, THEN ENTER' : PAD_NAME[Duo.a[k].Pad.kind].jump.toUpperCase() + ': PICK    ' + PAD_NAME[Duo.a[k].Pad.kind].pause.toUpperCase() + ': DONE', m, y + h - 16, 2, UI_C.tan, 'center');
    }
    uiTextS(c, 'ESC OR ' + PAD_NAME[Screens.join.kind()].back.toUpperCase() + ': BACK', W / 2, view.h - 14, 2, UI_C.dim, 'center');
    uiBackButton(c);
  },
  key: function (c, k, i, t, x, y, w, h) {
    var on = this.p[k].sel === i;
    x = Math.round(x); w = Math.round(w);
    if (on) { uiNip(c, x + 1, y, w - 2, h - 2, 2, UI_C.ink); uiNip(c, x + 3, y + 2, w - 6, h - 6, 2, UI_C.leather); uiRect(c, x + 5, y + 2, w - 10, 2, DUO_COL[k]); }
    else if (i > 26) { uiNip(c, x + 1, y, w - 2, h - 2, 2, UI_C.ink); uiNip(c, x + 3, y + 2, w - 6, h - 6, 2, UI_C.brown); }
    uiText(c, t, x + w / 2, y + 30, i > 26 ? uiSize('RUB OUT', 3, w - 14) : w < 34 ? 3 : 4, on ? UI_C.paper : UI_C.tan, 'center');
    uiHot(k * 40 + i, x, y, w, h);
  }
};
