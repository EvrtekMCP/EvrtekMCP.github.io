'use strict';
// World 8, Dead Letter Office. LIGHT, and what depends on it:
//
//   dark   the whole level is dark (or, when it is given a size, only that box). One is enough.
//   lamp   lit by a letter or a blast, may burn down, may have a link: then lighting it is a switch.
//   shy    a ledge that is only there in light, or only in the dark. It lingers a moment, so a
//          letter thrown along a row of them is a bridge for as long as he is quick.
//   flap   a trapdoor: bends under him, drops, comes back. A link opens it from afar.
//   plate  a pedal that wants ink: its link is on while his Echo stands on it, not he.
//   drawers  not for level files: the stair a beaten Filing Statue leaves behind.
//
// ONE QUESTION, asked by everything that depends on light:
//   lightAt(x, y)         0 to 1. Lamps, flares, letters in the air. Outside every dark box it is 1.
//   lightAt(x, y, true)   the same without his letters: only what stays lit.
//   isLit(x, y, lamps)    is that enough to count as light?
// His own glow is NOT in it: it lets him see, it frightens nobody. It is drawn paler and cooler than a
// lamp so that the two can be told apart. The Night Lamp makes it bigger.
//
// The picture is one canvas at a quarter of the size: a sheet of dark with holes rubbed out of it, laid
// over the finished picture. No pixel is touched one by one except once, when a hole's shape is first made.

var W8 = { t: null, n: -1, lamps: [], darks: [], k: 0, now: 0, cv: null, holes: Object.create(null), fl: [], self: 4.6, men: 1, who: [{ x: 0, y: 0, r: 0 }, { x: 0, y: 0, r: 0 }] };
(function () { for (var i = 0; i < 10; i++) W8.fl.push({ x: 0, y: 0, r: 0, t: 0, d: 1 }); })();
var W8_LIT = 0.25;             // this much light counts as light
var W8_MAIL = 88;              // how far a letter in the air shines, px
var W8_INK = '#0c0c14';

// Two carriers (js/duo.js): is it so for either of them? fn is asked with each of them as P, and whoever had the turn has it again afterwards.
// Alone it is asked once.
function w8Any(fn, a, b) {
  if (!Duo.on) return fn(a, b);
  var me = Duo.cur, yes = false, k;
  for (k = 0; k < 2; k++) if (duoIn(k)) { duoUse(k); if (fn(a, b)) yes = true; }
  duoUse(duoStopped() ? Duo.rest : me);
  return yes;
}

// --- light, the rule ---------------------------------------------------------

function w8List() {
  if (W8.t === World.t && W8.n === Things.n) return;
  W8.t = World.t; W8.n = Things.n; W8.lamps.length = W8.darks.length = 0;
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.def.id === 'lamp') W8.lamps.push(t); else if (t.def.id === 'dark') W8.darks.push(t);
  }
}
function darkAt(x, y) {
  w8List();
  for (var i = 0; i < W8.darks.length; i++) {
    var t = W8.darks[i];
    if (x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h) return t;
  }
  return null;
}
// From a source, by distance: 1 at the flame, nothing at its edge.
function w8Fall(dx, dy, r) { var k = 1 - (dx * dx + dy * dy) / (r * r); return k > 0 ? k : 0; }

function lightAt(x, y, lampsOnly) {
  if (!darkAt(x, y)) return 1;
  var best = 0, i, k, q, r, dx;
  for (i = 0; i < W8.lamps.length; i++) {
    q = W8.lamps[i];
    if (q.v0 <= 0) continue;
    r = q.num.r * TS; dx = lampX(q) - x;
    if (dx >= r || dx <= -r) continue;                // most of them are nowhere near
    k = w8Fall(dx, lampY(q) - y, r) * q.v0;
    if (k > best) best = k;
  }
  for (i = 0; i < W8.fl.length; i++) {
    q = W8.fl[i];
    if (q.t <= 0) continue;
    k = w8Fall(q.x - x, q.y - y, q.r) * Math.min(1, q.t / q.d * 3);
    if (k > best) best = k;
  }
  if (!lampsOnly && typeof Toss !== 'undefined') for (i = 0; i < Toss.n; i++) {      // the editor has no letters in the air
    q = Toss.a[i];
    k = w8Fall(q.x - x, q.y - y, W8_MAIL);
    if (k > best) best = k;
  }
  return best;
}
function isLit(x, y, lampsOnly) { return lightAt(x, y, lampsOnly) >= W8_LIT; }

// A light that comes and goes: a package going off, a boss's seal cracking.
function lightFlare(x, y, r, secs) {
  var o = W8.fl[0];
  for (var i = 0; i < W8.fl.length; i++) if (W8.fl[i].t < o.t) o = W8.fl[i];
  o.x = x; o.y = y; o.r = r; o.t = o.d = secs;
}

// --- dark --------------------------------------------------------------------

var TH_DARK = thingKind({
  id: 'dark', name: 'Darkness', w: 1, h: 1, stretch: 'xy',
  tip: 'Makes the level dark, all of it. Give it a size of more than one tile and only that box is dark. Light comes from lamps, from letters in the air, and a little from him.',
  props: {
    deep: { def: 0.78, min: 0.3, max: 0.94, step: 0.02, name: 'How dark (0.3 to 0.94)' },
    self: { def: 4.6, min: 4, max: 12, step: 0.2, name: 'What he sees round himself (tiles)' }
  },
  reset: function (t) {
    if (t.w === TS && t.h === TS) { t.x = t.y = 0; t.w = World.px; t.h = World.py + TS * 20; }
    for (var i = 0; i < W8.fl.length; i++) W8.fl[i].t = 0;
    W8.n = -1; W8.k = 0;
    if (t.x <= World.spawn.x && t.x + t.w > World.spawn.x) W8.k = t.num.deep;
  },
  step: function (t, dt) {
    w8List();
    if (W8.darks[0] !== t) return;                     // one of them runs it for all
    W8.now += dt;
    for (var i = 0; i < W8.fl.length; i++) if (W8.fl[i].t > 0) W8.fl[i].t -= dt;
    var d = darkAt(P.x + P.w * 0.5, P.y + P.h * 0.5), q, p, want;
    if (Duo.on) for (d = null, i = 0; i < 2; i++) {    // one picture for two: as dark as it is round the one who is deeper in it
      p = Duo.a[i].P; q = duoIn(i) ? darkAt(p.x + p.w * 0.5, p.y + p.h * 0.5) : null;
      if (q && (!d || q.num.deep > d.num.deep)) d = q;
    }
    want = d ? d.num.deep : 0;
    if (d) W8.self = d.num.self;
    W8.k += Math.max(-dt * 1.6, Math.min(dt * 1.6, want - W8.k));
  },
  blast: function (t, x, y) { if (W8.darks[0] === t) lightFlare(x, y, TS * 8, 1.1); },
  // Only the editor shows where it was put: a black tile with a small moon.
  draw: function (t, cx, cy) {
    if (typeof Ed === 'undefined') return;
    var x = Math.round(t.homeX - cx), y = Math.round(t.homeY - cy);
    thBox(x, y, TS, TS, '#141e28', '#304850', '#0c0c14'); thR('#fff0a8', x + 11, y + 7, 9, 17); thR('#fff0a8', x + 8, y + 10, 6, 11); thR('#141e28', x + 15, y + 7, 7, 12);
  },
  drawOver: function (t, cx, cy) { if (W8.darks[0] === t && W8.k > 0.02) w8Paint(cx, cy); }
});

// A round hole with a dithered edge, made once per size. `r` in mask pixels.
function w8Hole(r) {
  r = Math.max(3, Math.round(r * 0.5) * 2);
  var c = W8.holes[r];
  if (c) return c;
  c = looksCanvas(r * 2, r * 2);
  var x = c.getContext('2d'), im = x.createImageData(r * 2, r * 2), i, j;
  for (j = 0; j < r * 2; j++) for (i = 0; i < r * 2; i++) {
    var dx = i + 0.5 - r, dy = j + 0.5 - r, a = (1 - Math.sqrt(dx * dx + dy * dy) / r) / 0.42;
    if (a <= 0) continue;
    a = Math.min(1, a) * 4;
    var b = (LOOK_BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16;
    im.data[(j * r * 2 + i) * 4 + 3] = Math.min(255, Math.floor(a + b) * 64);
  }
  x.putImageData(im, 0, 0);
  return (W8.holes[r] = c);
}
// Rub out: world px in, `k` how completely.
function w8Rub(x, y, r, k) {
  var g = W8.g, c = w8Hole(r / 4), mx = Math.floor(x / 4) - W8.ox, my = Math.floor(y / 4) - W8.oy, h = c.width >> 1;
  if (k <= 0 || mx + h < 0 || my + h < 0 || mx - h > W8.cv.width || my - h > W8.cv.height) return;
  g.globalAlpha = k > 1 ? 1 : k;
  g.drawImage(c, mx - h, my - h);
}

// Who carries a light, and where: he, or both of them, each with what his own Night Lamp gives. Who has been hit takes his down with him.
function w8Men() {
  var down = feelDying(), two = Duo.on && !down, k, s, o;
  for (W8.men = 0, k = 0; k < (two ? 2 : 1); k++) {
    if (two) { s = Duo.a[k]; if (s.hid || !(s.up || s.fall > 0)) continue; duoUse(k); }
    o = W8.who[W8.men++];
    o.x = down ? Feel.dx + Feel.dw * 0.5 : P.x + P.w * 0.5; o.y = down ? Feel.dy + Feel.dh * 0.5 : P.y + P.h * 0.45;
    o.r = W8.self * TS * (typeof powerLight === 'function' ? powerLight() : 1);
  }
  if (two) duoRest();
}

function w8Paint(cx, cy) {
  var w = Math.ceil(view.w / 4) + 2, h = Math.ceil(view.h / 4) + 2, i, q, f, k, r;
  if (!W8.cv) { W8.cv = looksCanvas(w, h); W8.g = W8.cv.getContext('2d'); }
  if (Duo.on) { if (W8.cv.width < w || W8.cv.height < h) { W8.cv.width = Math.max(w, W8.cv.width); W8.cv.height = Math.max(h, W8.cv.height); } }      // the picture opens and closes all the time
  else if (W8.cv.width !== w || W8.cv.height !== h) { W8.cv.width = w; W8.cv.height = h; }
  W8.ox = Math.floor(cx / 4); W8.oy = Math.floor(cy / 4);
  var g = W8.g, now = W8.now, deep = W8.k;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.fillStyle = '#080c1a'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';

  // Him: paler than a lamp, and never less than three clear tiles.
  w8Men();
  for (i = 0; i < W8.men; i++) { q = W8.who[i]; w8Rub(q.x, q.y, q.r, 0.8); w8Rub(q.x, q.y, q.r * 0.62, 0.45); }

  for (i = 0; i < W8.lamps.length; i++) {
    q = W8.lamps[i];
    if (q.v0 > 0) { r = lampShine(q); w8Rub(lampX(q), lampY(q), r, q.v0); w8Rub(lampX(q), lampY(q), r * 0.7, q.v0); }
    else w8Rub(lampX(q), lampY(q), 34, 0.5);           // a cold lamp is a glint of brass: something to throw at
  }
  for (i = 0; i < W8.fl.length; i++) { q = W8.fl[i]; if (q.t > 0) w8Rub(q.x, q.y, q.r, Math.min(1, q.t / q.d * 3)); }
  for (i = 0; i < Toss.n; i++) w8Rub(Toss.a[i].x, Toss.a[i].y, W8_MAIL + 10, 0.95);
  for (i = 0; i < Nade.n; i++) w8Rub(Nade.a[i].x, Nade.a[i].y, W8_MAIL, 0.9);
  for (i = 0; i < Shots.n; i++) w8Rub(Shots.a[i].x, Shots.a[i].y, Shots.a[i].r + 34, 0.85);
  for (i = 0; i < Items.n; i++) w8Rub(Items.a[i].x + 14, Items.a[i].y + 12, 44, 0.55);
  for (i = 0; i < World.checks.length; i++) w8Rub(World.checks[i].tx * TS + 16, World.checks[i].ty * TS - 30, 70, 0.7);
  for (i = 0; i < Things.n; i++) { q = Things.a[i]; if (q.def.id === 'plate') w8Rub(q.x + q.w * 0.5, q.y + q.h - 8, q.on ? 90 : 56, q.on ? 0.9 : 0.6); }
  if (pickupLive()) w8Rub(World.pickup.tx * TS, World.pickup.ty * TS - 50, 150, 0.9);
  if (Stage.phase !== ST_PLAY) for (i = 0; i < W8.men; i++) w8Rub(W8.who[i].x, W8.who[i].y - 20, 330, 1);
  // The parcel one of two comes back in is never in the dark, and neither is the arrow to it at the edge of the picture (duoBoxDraw).
  if (Duo.on && Duo.box.on && Duo.box.st !== BOX_WAIT) {
    q = Duo.box; k = q.x + q.w * 0.5; r = q.y + q.h * 0.5;
    if (q.st === BOX_FALL) w8Rub(k, r - 70, 170, 0.9);
    w8Rub(k, r, 120, 0.95);
    w8Rub(cx + Math.max(40, Math.min(view.w - 40, k - cx)), cy + Math.max(60, Math.min(view.h - 40, r - cy)), 64, 0.95);
  }

  // Whoever is winding up lights itself, in any dark: no blow ever comes unseen.
  for (i = 0; i < Foes.n; i++) {
    f = Foes.a[i];
    if (!f.alive && f.dieT <= 0) continue;
    if (f.x > cx + view.w + 200 || f.x + f.w < cx - 200) continue;
    k = f.alive ? foeTelling(f) : 1;
    if (k > 0 || f.stunT > 0 || f.hurtT > 0) w8Rub(f.x + f.w * 0.5, f.y + f.h * 0.5, Math.max(f.w, f.h) * 0.62 + 46, 0.92);
    if (f.def.shine) f.def.shine(f);
  }
  bx.globalAlpha = deep;
  bx.drawImage(W8.cv, 0, 0, w, h, W8.ox * 4 - cx, W8.oy * 4 - cy, w * 4, h * 4);
  bx.globalAlpha = 1;

  // The warmth of the lamps, and eyes: on top of the dark.
  for (i = 0; i < W8.men; i++) { q = W8.who[i]; drawHalo(q.x - cx, q.y - cy, Math.round(q.r * 0.4) * 2, '#3c3020', 0.8); }
  for (i = 0; i < W8.lamps.length; i++) {
    q = W8.lamps[i];
    if (q.v0 <= 0) continue;
    drawHalo(lampX(q) - cx, lampY(q) - cy, Math.round(q.num.r * TS * 0.42) * 2, '#a85a1c', q.v0 * (0.55 + 0.06 * Math.sin(now * 9 + q.i)));
    drawHalo(lampX(q) - cx, lampY(q) - cy, 44, '#ffd070', q.v0);
  }
  for (i = 0; i < Toss.n; i++) drawHalo(Toss.a[i].x - cx, Toss.a[i].y - cy, 40, '#6c5c30', 0.8);
  for (i = 0; i < Foes.n; i++) { f = Foes.a[i]; if (f.alive && f.def.eyes && f.x < cx + view.w + 60 && f.x + f.w > cx - 60) f.def.eyes(f, cx, cy); }
  for (i = 0; i < Things.n; i++) { q = Things.a[i]; if (q.def.id === 'shy' && q.x < cx + view.w && q.x + q.w > cx) shyGhost(q, cx, cy); }
}

// --- lamp --------------------------------------------------------------------
// on: burning.  t0 what is left of the oil.  v0 how bright, 0 to 1.  t2 the spark of being lit.
// s1 the enemy that put it out (its number in the pool, plus one).  s2 broken: never again.  n0 how far eaten.
// v1 seconds until a breath reaches it.
function lampX(t) { return t.x + t.w * 0.5; }
function lampY(t) { return t.y + 20; }
function lampLow(t) { return t.on && t.num.burn > 0 && t.t0 < 3; }
function lampShine(t) {
  var f = Math.sin(W8.now * 11 + t.i * 2.1) * Math.sin(W8.now * 7.3 + t.i);
  return t.num.r * TS * (0.72 + 0.28 * t.v0) * (1 + f * (lampLow(t) ? 0.1 : 0.02));
}

// Light it. True if it was cold. `quiet`: no fuss, the level is only starting.
function lampLight(t, quiet) {
  if (t.s2) return false;
  t.t0 = t.num.burn;
  if (t.on) return false;
  t.on = true; t.v1 = 0; t.t2 = 0.18; t.s1 = 0;
  if (quiet) { t.v0 = 1; t.t2 = 0; return true; }
  thingSfx(t, 'lamp'); fxStar(lampX(t), lampY(t), 5, '#fff0a8'); fxRing(lampX(t), lampY(t), 34, '#f8c060');
  if (t.link) thingSignal(t.link, true);
  return true;
}
function lampOut(t, by) {
  if (!t.on) return false;
  t.on = false; t.t0 = 0; t.t2 = 0; t.v1 = 0; t.s1 = by ? Foes.a.indexOf(by) + 1 : 0;
  thingSfx(t, 'w08.snuff'); fxCloud(lampX(t), lampY(t) - 8, 1, 3, '#4f6b66');
  if (t.link) thingSignal(t.link, false);
  return true;
}
function lampBreak(t) { lampOut(t); if (!t.s2) { t.s2 = 1; fxChips(lampX(t), lampY(t), 8, '#d8ccae'); thingSfx(t, 'w08.glass'); } }

var TH_LAMP = thingKind({
  id: 'lamp', name: 'Lamp', w: 1, h: 2,
  tip: 'An oil lamp. A letter or a blast lights it; it stays lit, or burns down after as many seconds as you say. With a link, lighting it is a switch.',
  props: {
    on: { def: 0, min: 0, max: 1, step: 1, name: 'Burns from the start (0 or 1)' },
    r: { def: 5.5, min: 2, max: 14, step: 0.5, name: 'Shines this far (tiles)' },
    burn: { def: 0, min: 0, max: 60, step: 1, name: 'Burns for (s), 0 for ever' },
    look: { def: 0, min: 0, max: 2, step: 1, name: 'On the wall, on a post, on a chain (0 to 2)' }
  },
  reset: function (t) { if (t.num.on) lampLight(t, true); },
  respawn: function (t) { t.s2 = 0; if (t.num.on && !t.on) lampLight(t, true); },
  signal: function (t, on) {
    if (on === t.on || t.s2) return;
    var l = t.link; t.link = 0;                        // or two of one link would answer each other for ever
    if (on) lampLight(t); else lampOut(t);
    t.link = l;
  },
  step: function (t, dt) {
    if (t.t2 > 0) t.t2 -= dt;
    if (t.on && t.num.burn > 0) { t.t0 -= dt; if (t.t0 <= 0) lampOut(t); }
    if (t.v1 > 0) { t.v1 -= dt; if (t.v1 <= 0) lampOut(t); }      // somebody blew, and it has got here
    var want = !t.on ? 0 : lampLow(t) ? 0.45 + 0.2 * (t.t0 / 3) + 0.15 * Math.sin(t.t0 * 17) : 1;
    if (t.n0 > 0) { want *= 1 - 0.55 * t.n0; t.n0 = 0; }              // being eaten: whoever does it says so every tick
    t.v0 = approach(t.v0, want, dt * (t.on ? 7 : 4));
  },
  // A cold lamp takes the letter; a burning one lets it fly on, topped up.
  mail: function (t) { return lampLight(t); },
  blast: function (t) { lampLight(t); },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x + t.w * 0.5 - cx), y = Math.round(t.y - cy), foot = Math.round(t.y + t.h - cy), lit = t.v0 > 0.05, i;
    // The three of them are one make: 0 cold, 1 just lit, 2 burning, 3 running low, 4 broken. The flame of the hung and of the standing one is on lampY.
    var f = t.s2 ? 4 : t.t2 > 0 ? 1 : lampLow(t) ? 3 : t.on ? 2 : 0, up = y;
    if (t.num.look === 2) for (i = 1; i <= t.ty && !isBlocking(tileAt(t.tx, t.ty - i)); i++) up -= TS;      // the chain it hangs on goes up to the ceiling, however far
    if (t.num.look === 2 && sprHas('w08.hanglamp') && sprStretchV(bx, 'w08.lampchain', 0, x - 7, up, y - 16 - up, 8, 8)) {
      sprDraw(bx, 'w08.hanglamp', f, x, y - 28 + SPR.clips['w08.hanglamp'].oy, false); return;
    }
    if (t.num.look === 1 && sprHas('w08.postlamp') && sprStretchV(bx, 'w08.lamppost', 0, x - 20, y + 38, foot - y - 38, 8, 18)) {
      sprDraw(bx, 'w08.postlamp', f, x, y - 28 + SPR.clips['w08.postlamp'].oy, false); return;
    }
    if (t.num.look === 2) {
      for (i = up; i < y; i += 8) { thR(W8_INK, x - 2, i, 5, 8); thR(i & 8 ? '#907034' : '#5c4420', x - 1, i + 1, 3, 5); }
    }
    if (t.num.look === 0 && sprHas('w08.lamp')) {
      var c = SPR.clips['w08.lamp'];
      if (f < 4 || !sprDraw(bx, 'w08.lampbroke', 0, x, foot + (c.oy - c.h), false)) sprDraw(bx, 'w08.lamp', f & 3, x, foot + (c.oy - c.h), false);
      return;
    }
    if (t.num.look === 1) {                            // a post with a foot
      thR(W8_INK, x - 4, y + 32, 8, foot - y - 32); thR('#907034', x - 2, y + 32, 4, foot - y - 36); thR('#c8a450', x - 2, y + 32, 1, foot - y - 36);
      thR(W8_INK, x - 12, foot - 8, 24, 8); thR('#5c4420', x - 10, foot - 6, 20, 4); thR('#c8a450', x - 10, foot - 6, 20, 1);
    } else if (t.num.look === 0) {                     // a bracket: plate, arm, curl
      thR(W8_INK, x - 7, y + 38, 14, 24); thR('#5c4420', x - 5, y + 40, 10, 20); thR('#907034', x - 5, y + 40, 10, 2);
      thR('#c8a450', x - 1, y + 44, 2, 2); thR('#c8a450', x - 1, y + 54, 2, 2);
      thR(W8_INK, x - 4, y + 32, 8, 8); thR('#907034', x - 2, y + 32, 4, 8);
    }
    // the lamp: brass foot, glass, cap, ring
    thR(W8_INK, x - 11, y + 26, 22, 9); thR('#907034', x - 9, y + 28, 18, 5); thR('#c8a450', x - 9, y + 28, 18, 1); thR('#5c4420', x - 9, y + 32, 18, 1);
    thR(W8_INK, x - 10, y + 8, 20, 20); thR(W8_INK, x - 8, y + 6, 16, 2);
    thR(lit ? '#f8c060' : '#304850', x - 8, y + 9, 16, 17); thR(lit ? '#fff0a8' : '#4f6b66', x - 8, y + 9, 3, 12);
    if (lit) {
      var fl = Math.round(Math.sin(W8.now * 13 + t.i) * 1.5), fh = Math.round(6 + 6 * t.v0);
      thR('#c98b3c', x - 4, y + 25 - fh, 8, fh); thR('#fff0a8', x - 3 + fl * 0.5, y + 23 - fh, 6, fh); thR('#ffffff', x - 1, y + 25 - (fh >> 1), 2, fh >> 1);
      if (lampLow(t)) for (i = 0; i < 3; i++) thR('#6c5c48', x - 2 + ((i * 5 + (W8.now * 9 | 0)) % 5) - 2, y - 4 - i * 6 - ((W8.now * 20) % 6), 4 - i, 4 - i);
    } else { thR('#0c0c14', x - 1, y + 20, 2, 5); thR('#6c5c48', x - 1, y + 19, 2, 1); }
    if (t.s2) { thR(W8_INK, x - 8, y + 12, 7, 2); thR(W8_INK, x - 3, y + 14, 2, 8); thR(W8_INK, x, y + 9, 2, 9); }
    thR(W8_INK, x - 9, y + 2, 18, 7); thR('#907034', x - 7, y + 4, 14, 3); thR('#c8a450', x - 7, y + 4, 14, 1);
    thR(W8_INK, x - 3, y - 2, 6, 5); thR('#c8a450', x - 1, y, 2, 2);
  }
});

// --- shy: only there in light, or only in the dark ---------------------------
// t0 how much longer it is there.  t1 how much longer it is gone at least.  on: it can be stood on.
var TH_SHY = thingKind({
  id: 'shy', name: 'Shy ledge', w: 3, h: 1, stretch: 'x',
  tip: 'A shelf that is only there in light (0) or only in the dark (1). A letter flying past is light too. It stays a moment after the light has changed.',
  props: {
    when: { def: 0, min: 0, max: 1, step: 1, name: 'There in light (0) or in the dark (1)' },
    hold: { def: 1.1, min: 0.1, max: 6, step: 0.1, name: 'Stays for (s)' },
    gone: { def: 0, min: 0, max: 6, step: 0.1, name: 'And is gone for at least (s)' },
    firm: { def: 0, min: 0, max: 1, step: 1, name: 'Down + jump: drops through (0), stands firm (1)' }
  },
  reset: function (t) { t.on = shyWants(t); t.t0 = t.on ? t.num.hold : 0; t.t1 = 0; },
  step: function (t, dt) {
    var was = t.on;
    if (t.t1 > 0) { t.t1 -= dt; t.t0 = 0; }
    else if (shyWants(t)) t.t0 = t.num.hold; else if (t.t0 > 0) t.t0 -= dt;
    t.on = t.t0 > 0;
    if (was && !t.on) t.t1 = t.num.gone;
    t.v0 = approach(t.v0, t.on ? 1 : 0, dt * 8);
    if (t.on !== was) {
      thingSfx(t, t.on ? 'w08.there' : 'w08.gone');
      if (t.on) fxStar(t.x + t.w * 0.5, t.y + 6, 3, t.num.when ? '#a8b8d8' : '#fff0a8');
    }
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; s.oneway = !t.num.firm; return t.on; },
  draw: function (t, cx, cy) {
    if (!t.on) return;                                 // its outline is drawn over the dark (shyGhost)
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, i, dk = t.num.when;
    var going = !shyWants(t) && t.t0 < 0.6;
    if (going && (Math.floor(t.t0 * 16) & 1)) y += 1;
    if (!sprStretch(bx, dk ? 'w08.moonledge' : 'w08.glowledge', going ? 1 + (Math.floor(t.t0 * 12) & 1) : 0, x, y - 5, w, 14, 14)) {          // as wide as it carries him, its bright line (row 5) under his soles
      var c = dk ? ['#482c54', '#6c4878', '#2c1c38', '#a8b8d8'] : ['#946044', '#c98b3c', '#48282c', '#fff0a8'];
      thR(W8_INK, x, y, w, 16); thR(c[0], x + 2, y + 2, w - 4, 9); thR(c[1], x + 2, y + 2, w - 4, 2); thR(c[2], x + 2, y + 11, w - 4, 3);
      for (i = 6; i < w - 12; i += 13) { thR('#d8ccae', x + i, y + 5, 9, 5); thR('#a08c6c', x + i, y + 9, 9, 1); }     // the backs of letters
      thR(c[3], x + 2, y + 1, w - 4, 1);
      thR(W8_INK, x + 8, y + 16, 6, 6); thR(W8_INK, x + w - 14, y + 16, 6, 6); thR(c[0], x + 10, y + 16, 2, 4); thR(c[0], x + w - 12, y + 16, 2, 4);
    }
  }
});
function shyWants(t) {
  // Asked every three and a half tiles or closer, so that a letter flying over a wide floor lights it all the way and not in flashes.
  var y = t.y + 4, n = Math.max(2, Math.ceil(t.w / 112)), lit = false, i;
  for (i = 0; i <= n && !lit; i++) lit = isLit(t.x + 12 + (t.w - 24) * i / n, y);
  return lit === !t.num.when;
}
// Where one would be: a dotted line that can be read in the dark. Gold wants light, blue wants the dark.
function shyGhost(t, cx, cy) {
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy), i;
  if (t.on) {                                          // the one that wants the dark stands in the dark: the moonlight on its edge is seen all the same
    if (!t.num.when || (t.t0 < 0.6 && !shyWants(t) && Math.floor(t.t0 * 16) & 1)) return;
    bx.globalAlpha = 0.42; bx.fillStyle = '#a8b8d8'; bx.fillRect(x + 3, y, t.w - 6, 1);
    bx.fillStyle = '#e4f0fc'; for (i = 18; i < t.w - 20; i += 47) bx.fillRect(x + i, y, 9 + i % 13, 1);
    for (i = 8; i < t.w; i += t.w - 17) { bx.fillRect(x + i, y + 4, 2, 1); bx.fillRect(x + i - 1, y + 5, 2, 3); bx.fillRect(x + i, y + 8, 3, 1); }     // and the new moon on its ends
    bx.globalAlpha = 1; return;
  }
  bx.fillStyle = t.num.when ? '#7f94c4' : '#c98b3c'; bx.globalAlpha = 0.75;
  for (i = 0; i < t.w; i += 12) { bx.fillRect(x + i, y, 6, 2); bx.fillRect(x + i, y + 12, 6, 2); }
  bx.fillRect(x, y, 2, 6); bx.fillRect(x, y + 9, 2, 5); bx.fillRect(x + t.w - 2, y, 2, 6); bx.fillRect(x + t.w - 2, y + 9, 2, 5);
  bx.globalAlpha = 1;
}

// --- flap: a trapdoor --------------------------------------------------------
// s0: 0 shut, 1 bending, 2 hanging open, 3 swinging back
var TH_FLAP = thingKind({
  id: 'flap', name: 'Trapdoor', w: 3, h: 1, stretch: 'x',
  tip: 'A wooden trapdoor. It bends under him, creaks, and drops open; then it swings back. With a link it is open for as long as the link is on.',
  props: {
    wait: { def: 0.5, min: 0.2, max: 4, step: 0.1, name: 'Holds him for (s)' },
    back: { def: 1.8, min: 0.5, max: 10, step: 0.1, name: 'Shut again after (s)' }
  },
  land: function (t) { if (t.s0 === 0) { t.s0 = 1; t.t0 = t.num.wait; thingSfx(t, 'w08.creak'); } },
  signal: function (t, on) { t.s1 = on ? 1 : 0; if (on && t.s0 < 2) flapDrop(t); },
  respawn: function (t) { if (!t.s1) { t.s0 = 0; t.v0 = 0; } },
  step: function (t, dt) {
    if (t.s0 === 0 && t.rider) t.def.land(t);
    if (t.s0 === 1) { t.t0 -= dt; t.v0 = approach(t.v0, 0.12, dt * 0.5); if (t.t0 <= 0) flapDrop(t); }
    else if (t.s0 === 2) { t.v0 = approach(t.v0, 1, dt * 6); if (!t.s1) { t.t0 -= dt; if (t.t0 <= 0) t.s0 = 3; } }
    else if (t.s0 === 3) { t.v0 = approach(t.v0, 0, dt * 3); if (t.v0 === 0) { t.s0 = 0; thingSfx(t, 'platform'); } }
  },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return t.s0 < 2; },       // flat while it bends, or a runner stubs his toe on the far edge
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, half = w >> 1, i, j, k = t.v0;
    // Its boards begin on row 4 of the sheet. While it bends it trembles, faster towards the end; his soles stay on the line.
    if (sprHas('w08.flap') && w === 96) {
      if (t.s0 === 1) x += Math.floor(t.t0 * (t.t0 < 0.3 ? 30 : 15)) & 1 ? 1 : -1;
      sprDraw(bx, 'w08.flap', t.s0 === 1 ? 1 : k < 0.12 ? 0 : k < 0.5 ? 2 : k < 0.88 ? 3 : 4, x + 48, y - 4 + SPR.clips['w08.flap'].oy, false); return;
    }
    for (i = 0; i < 2; i++) {                          // two leaves on their hinges, turned down by k of a quarter turn
      bx.save(); bx.translate(i ? x + w : x, y + 6); if (i) bx.scale(-1, 1); bx.rotate(k * 1.45);
      thR(W8_INK, 0, -6, half, 13); thR('#6c4034', 2, -4, half - 3, 9); thR('#946044', 2, -4, half - 3, 3); thR('#48282c', 2, 3, half - 3, 2);
      for (j = 14; j < half - 4; j += 15) thR('#281820', j, -4, 2, 9);
      thR('#5c4420', 3, -2, 16, 4); thR('#c8a450', 4, -1, 2, 2); thR('#c8a450', 14, -1, 2, 2);
      bx.restore();
    }
    for (i = 0; i < 2; i++) { var q = i ? x + w - 6 : x - 2; thR(W8_INK, q, y - 2, 8, 16); thR('#907034', q + 2, y, 4, 12); thR('#c8a450', q + 2, y, 4, 2); }
  }
});
function flapDrop(t) { t.s0 = 2; t.t0 = t.num.back; thingSfx(t, 'crumble'); fxCloud(t.x + t.w * 0.5, t.y + 8, 0, 3, '#6c5c48'); }

// --- plate: a pedal that wants ink --------------------------------------------
// He is too light for it: it only clicks under him. His Echo, a second and a half later, weighs more, and everything
// with its link is on while that stands there. t0: how much longer it stays down. s0: his own foot is on it.
// With no Echo left to come by it takes him after all, for PLATE_ALONE seconds, or beating his past would shut him in.
// Two carriers: an Echo comes by only where the one goes whom it follows. The other one has none, and the pedal takes him: he holds the
// door for his partner, and nobody is ever left on the wrong side of it.
var PLATE_ALONE = 6;
function echoAfter(t, k) {     // is one awake near this pedal that follows carrier k?
  for (var i = 0, f; i < Foes.n; i++) { f = Foes.a[i]; if (f.alive && f.kind === FOE_ECHO && f.s0 && f.who === k && Math.abs(f.homeX - t.x) <= 60 * TS) return true; }
  return false;
}
// Two pedals of one door, and a man on each: the one that comes up must not shut it while the other is still down.
function plateHeld(t) { for (var i = 0, q; i < Things.n; i++) { q = Things.a[i]; if (q !== t && q.def.id === 'plate' && q.link === t.link && q.on) return true; } return false; }
function plateFeet(t, e) { return e.x < t.x + t.w && e.x + e.w > t.x && Math.abs(e.y + e.h - t.y - t.h) < 10; }
var TH_PLATE = thingKind({
  id: 'plate', name: 'Ink pedal', w: 3, h: 1, stretch: 'x', link: 1,
  tip: 'Lies on the ground. He is too light for it, his Echo is not: everything with its link is on for as long as the Echo stands on it. With no Echo near it takes him too.',
  props: { stay: { def: 0.5, min: 0, max: 6, step: 0.1, name: 'Stays down afterwards (s)' } },
  reset: function (t) { t.on = false; t.t0 = 0; t.s0 = 0; },
  respawn: function (t) { t.t0 = 0; if (t.on) { t.on = false; thingSignal(t.link, false); } },
  signal: function () {},
  step: function (t, dt) {
    // An echo asleep does not count: with his own beaten and the next one still a puddle further on, the pedal would only click for ever.
    var me = P.grounded && plateFeet(t, P), alone = true, i, f;
    if (t.t0 > 0) t.t0 -= dt;
    if (Duo.on) for (me = alone = false, i = 0; i < 2; i++) if (duoIn(i) && Duo.a[i].P.grounded && plateFeet(t, Duo.a[i].P)) { me = true; if (!echoAfter(t, i)) alone = true; }
    for (i = 0; i < Foes.n; i++) {
      f = Foes.a[i]; if (!f.alive || f.kind !== FOE_ECHO || !f.s0 || Math.abs(f.homeX - t.x) > 60 * TS) continue;
      if (!Duo.on) alone = false;
      if (f.s0 === 2 && plateFeet(t, f)) t.t0 = t.num.stay + 0.02;
    }
    if (me && alone) t.t0 = PLATE_ALONE;
    var on = t.t0 > 0;
    if (me && !t.s0 && !on) thingSfx(t, 'platform');
    t.s0 = me ? 1 : 0;
    if (on !== t.on) { t.on = on; if (on || !Duo.on || !plateHeld(t)) thingSignal(t.link, on); thingSfx(t, on ? 'switch' : 'platform'); if (on) fxRing(t.x + t.w * 0.5, t.y + t.h - 6, 40, '#a8b8d8'); }
    t.v0 = approach(t.v0, on ? 1 : t.s0 ? 0.35 : 0, dt * 12);
  },
  // A stamp pad in a brass tray with two soles pressed into it. They wait dry and dark; while it is down they are full and shine pale.
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y + t.h - cy), w = t.w, d = Math.round(t.v0 * 5), i, m = x + (w >> 1);
    if (sprStretch(bx, 'w08.inkpad', t.on ? (d > 3 ? 4 : 3) : d > 3 ? 2 : d > 0 ? 1 : 0, x - 4, y - 12, w + 8, 48, 48)) return;
    thR(W8_INK, x - 3, y - 5, w + 6, 6); thR('#907034', x - 1, y - 3, w + 2, 3);
    thR(W8_INK, x + 3, y - 12 + d, w - 6, 10 - d); thR(t.on ? '#7f94c4' : '#482c54', x + 5, y - 10 + d, w - 10, 8 - d); thR(t.on ? '#f8f0d8' : '#a8b8d8', x + 5, y - 10 + d, w - 10, 2);
    for (i = -1; i < 2; i += 2) { thR(W8_INK, m + i * 11 - 7, y - 7 + d, 14, 3); thR(t.on ? '#f8f0d8' : '#6c4878', m + i * 11 - 5, y - 6 + d, 10, 1); }
  }
});

// --- drawers: the stair a beaten Filing Statue leaves ------------------------
// Three steps, one thing each, made while the level runs. n0: which step. s0: whose it was.
var TH_DRAWERS = thingKind({
  id: 'drawers', name: 'Open drawers', w: 1, h: 1,
  tip: 'The stair a beaten Filing Statue leaves. The game makes it; there is no need to place one.',
  step: function (t) { if (t.on && t.s0 && Foes.a[t.s0 - 1].alive) { t.on = false; t.gone = true; } },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return t.on; },
  reset: function (t) { t.on = false; },
  draw: function (t, cx, cy) {
    if (!t.on || t.n0 !== 2) return;                   // the top step draws all three
    var mid = Math.round(t.n1 - cx), foot = Math.round(t.y + 97 - cy), d = t.v1, i;
    if (sprHas('w08.drawers') && sprDraw(bx, 'w08.drawers', 0, mid, foot, d < 0)) return;         // its lid and its two drawers are where he stands
    if (sprHas('cabinet.die') && sprDraw(bx, 'cabinet.die', 0, mid, foot, d < 0)) return;
    for (i = 0; i < 3; i++) { var x = i === 0 ? mid - 24 : d > 0 ? mid - 24 : mid - 24 - (3 - i) * 24, w = 48 + (3 - i) * 24 * (i ? 1 : 0); thBox(x, foot - 96 + i * 32, w, 32, '#6c4034', '#946044', '#48282c'); thR('#c8a450', x + w / 2 - 6, foot - 82 + i * 32, 12, 4); }
  }
});
// The three steps at (mid, foot), climbing away from `dir`: the drawers stick out that way.
function drawersPut(owner, mid, foot, dir) {
  for (var i = 0; i < 3; i++) {
    // From the picture: the bottom drawer comes out furthest, the middle one less, then the top of it.
    var x0 = i === 2 ? -40 : -10, x1 = i === 2 ? 8 : i === 1 ? 18 : 36;
    var t = thingSpawn(TH_DRAWERS, mid + (dir > 0 ? x0 : -x1), foot - (i === 2 ? 97 : i === 1 ? 66 : 42), x1 - x0);
    if (!t) return;
    t.on = true; t.n0 = i; t.s0 = Foes.a.indexOf(owner) + 1; t.n1 = mid; t.v1 = dir;
  }
}

// --- sounds ------------------------------------------------------------------
if (typeof sfxAdd === 'function') {
  sfxAdd('w08.snuff', [0.08, 0.4, false], function (t, B) { hiss('highpass', 5200, 1800, 1, 0.26, 0.22, t, B); tone('sine', 620, 190, 0.18, 0.12, t, B); });
  sfxAdd('w08.glass', [0.05, 0.22, false], function (t, B) { for (var i = 0; i < 4; i++) tone('triangle', 2600 + i * 420, 2100 + i * 300, 0.10, 0.10, t + i * 0.03, B); hiss('highpass', 5000, 7500, 1, 0.16, 0.24, t, B); });
  sfxAdd('w08.there', [0.09, 0.12, false], function (t, B) { tone('sine', 520, 1040, 0.09, 0.10, t, B); hiss('bandpass', 1800, 3200, 2, 0.06, 0.10, t, B); });
  sfxAdd('w08.gone', [0.09, 0.15, false], function (t, B) { tone('sine', 700, 260, 0.12, 0.08, t, B); });
  sfxAdd('w08.creak', [0.1, 0.4, false], function (t, B) { tone('sawtooth', 92, 150, 0.20, 0.13, t, B); tone('sawtooth', 160, 110, 0.18, 0.10, t + 0.2, B); });
}
