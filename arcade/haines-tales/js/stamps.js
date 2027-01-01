'use strict';
// ---------------------------------------------------------------------------
// TEN STAMPS IN EVERY LEVEL.
//
// Evrtek, 2026-12-31: "Let's add 10 collectible stamps to each level. Some might be behind secret doors. Some will take a skill
// testing jump or move to collect. Some will be out in the open and easy to get. The collected amount would become part of the
// final score screen for each level."
//
// Where they are is js/stamps-list.js, not the level files: a level is the same level without them. tools/stamp-place.js chose the
// places out of what tools/stamp-search.js had reached with real button presses; tools/stamp-check.js proves each can be had.
//
// A SECRET DOOR is a piece of ordinary wall with a faint postmark on it. Lean on it, or hit it with a letter, and it gives way: three
// tiles of wall become a little room with a stamp in it. Nothing is kept about it here: it is open when the wall is gone, so a
// restart shuts it with the rest of the level.
//
// In the story a stamp he has found stays found (Save.d.levels[id].stamps, ten bits); next time it hangs there pale, and can be taken again.
// ---------------------------------------------------------------------------
var StampLists = Object.create(null), STAMP_N = 10, STAMP_W = TS * 0.875;
function registerStamps(o) { for (var k in o) StampLists[k] = o[k]; }
// a: the stamps of this level; doors: its secret doors { x, y (the top left tile of the room), dir: 1 he comes in from the left, -1 from the right }.
var Stamps = { a: [], doors: [], got: 0, pop: 0, px: 0, py: 0, t: 0 };

function stampsReset() {
  var L = typeof LevelCur === 'undefined' ? null : StampLists[LevelCur.id], i, s;
  Stamps.a = []; Stamps.doors = []; Stamps.got = 0; Stamps.pop = 0;
  if (!L || typeof World === 'undefined') return;
  for (i = 0; i < L.at.length; i++) { s = L.at[i]; Stamps.a.push({ x: s[0] * TS + (TS - STAMP_W) * 0.5, y: s[1] * TS + (TS - STAMP_W) * 0.5, w: STAMP_W, h: STAMP_W, got: false }); }
  for (i = 0; i < (L.doors || []).length; i++) { s = L.doors[i]; Stamps.doors.push({ x: s[0], y: s[1], dir: s[2] }); }
}
function stampsOf(id) { var L = StampLists[id]; return L ? L.at.length : 0; }
function stampHas(id, i) { return !!(typeof Save !== 'undefined' && Save.d && Save.d.levels[id] && (Save.d.levels[id].stamps >> i & 1)); }
function stampStory() { return typeof Flow !== 'undefined' && Flow.on && Flow.mode === 'story' && typeof Save !== 'undefined' && !!Save.d; }
// How many he has: in the story all he ever found here, otherwise those of this run.
function stampsHad(id) { return stampStory() ? saveBits(Save.d.levels[id] ? Save.d.levels[id].stamps : 0) : Stamps.got; }
function stampShut(d) { return tileAt(d.dir > 0 ? d.x : d.x + 2, d.y + 2) === SOLID; }

function stampOpen(d) {
  var x, y, fx = (d.dir > 0 ? d.x : d.x + 3) * TS, fy = (d.y + 1.5) * TS;
  for (y = d.y; y < d.y + 3; y++) for (x = d.x; x < d.x + 3; x++) World.t[wIdx(x, y)] = EMPTY;
  sfx('blockBreak', fx, fy); sfx('getMail', fx, fy);
  for (y = 0; y < 3; y++) { fxDust(fx, (d.y + y + 0.6) * TS, -d.dir, 4, '#cbb892'); puff(fx, (d.y + y + 0.5) * TS, -d.dir * 60, -40, 3, '#cbb892'); }
  feelShake(0.25);
}
// He leans on it, or a letter of his lands on it.
function stampLean() {
  for (var i = 0; i < Stamps.doors.length; i++) {
    var d = Stamps.doors[i], face = (d.dir > 0 ? d.x : d.x + 3) * TS, j, t;
    if (Math.abs(P.x - face) > TS * 24 || !stampShut(d)) continue;
    if (Input.kx * d.dir > 0 && P.y + P.h > d.y * TS + 8 && P.y < (d.y + 3) * TS && Math.abs((d.dir > 0 ? P.x + P.w : P.x) - face) < 3) { stampOpen(d); continue; }
    for (j = 0; j < Toss.n; j++) { t = Toss.a[j]; if (t.y > d.y * TS && t.y < (d.y + 3) * TS && t.vx * d.dir > 0 && Math.abs(t.x - face) < 22) { stampOpen(d); break; } }
  }
}
function stampTake(s, i) {
  s.got = true; Stamps.got++;
  var x = s.x + s.w * 0.5, y = s.y + s.h * 0.5, id = LevelCur.id;
  if (stampStory() && !stampHas(id, i)) { var r = saveLevel(id); r.stamps = (r.stamps | 0) | 1 << i; saveTouch(); }
  P.score += TUNE.scoreItem | 0;
  Stamps.pop = 1.5; Stamps.px = x; Stamps.py = y - TS;
  sfx('save', x, y); fxStar(x, y, 8, '#fff2c0');
  if (stampsHad(id) === STAMP_N && Stamps.a.length === STAMP_N) { fxRing(x, y, TS * 3, '#ffd86a'); musicSting('letter'); }
}
function stampsStep(dt) {
  if (!Stamps.a.length) return;
  Stamps.t += dt; if (Stamps.pop > 0) { Stamps.pop -= dt; Stamps.py -= 16 * dt; }
  if (Stamps.doors.length) { if (Duo.on) duoEach(stampLean); else stampLean(); }
  for (var i = 0; i < Stamps.a.length; i++) {
    var s = Stamps.a[i]; if (s.got) continue;
    if (Duo.on ? duoTouch(s) : aabbOverlap(P, s)) { stampTake(s, i); if (Duo.on) duoRest(); }
  }
}

// --- the picture -----------------------------------------------------------------------
// One stamp for the whole game, red and gold with a cream edge, so that it is the same thing to look for in every world.
var STAMP_ART = Object.create(null);
function stampArt(size) {
  if (STAMP_ART[size]) return STAMP_ART[size];
  var c = document.createElement('canvas'), g, q = size, i; c.width = 18 * q; c.height = 18 * q; g = c.getContext('2d');
  var r = function (x, y, w, h, col) { g.fillStyle = col; g.fillRect(x * q, y * q, w * q, h * q); };
  r(0, 0, 18, 18, '#3a1610'); r(1, 1, 16, 16, '#fff8e6');
  for (i = 1; i < 17; i += 3) { r(i + 1, 1, 1, 1, '#3a1610'); r(i + 1, 16, 1, 1, '#3a1610'); r(1, i + 1, 1, 1, '#3a1610'); r(16, i + 1, 1, 1, '#3a1610'); }      // the perforation
  r(3, 3, 12, 12, '#d83a2e'); r(3, 3, 12, 1, '#f0705a'); r(3, 14, 12, 1, '#9c2420'); r(3, 3, 2, 2, '#ffd24a'); r(13, 3, 2, 2, '#ffd24a');
  r(4, 6, 10, 7, '#5a1612'); r(5, 7, 8, 5, '#fff8e6'); r(5, 7, 1, 1, '#c89a5a'); r(12, 7, 1, 1, '#c89a5a'); r(6, 8, 1, 1, '#c89a5a'); r(11, 8, 1, 1, '#c89a5a'); r(7, 9, 4, 1, '#c89a5a'); r(8, 9, 2, 2, '#d83a2e');   // an envelope and its seal
  return STAMP_ART[size] = c;
}
// A soft round light behind it, in the game's own steps.
function stampGlow() {
  if (STAMP_ART.glow) return STAMP_ART.glow;
  var c = document.createElement('canvas'), g, r, y, n; c.width = c.height = 64; g = c.getContext('2d'); g.fillStyle = 'rgba(255,238,180,0.2)';
  for (r = 32; r > 12; r -= 5) for (y = -r; y < r; y += 2) { n = Math.round(Math.sqrt(r * r - (y + 1) * (y + 1)) / 2) * 2; g.fillRect(32 - n, 32 + y, n * 2, 2); }
  return STAMP_ART.glow = c;
}
// It turns like a coin (Evrtek, 12-31: "rotates on the x axis so it gets like a 3d spin"): once round in two seconds, x and y its middle.
// Narrower as it turns away, its edge showing on the side that comes towards us, and the same face on its back, so that it always looks like a stamp.
function stampSpin(c, x, y, a) {
  var k = Math.cos(a), w = Math.max(2, Math.round(Math.abs(k) * 18) * 2), e = Math.round(Math.abs(Math.sin(a)) * 2) * 2, side = Math.sin(a) * k > 0 ? 1 : -1, l = Math.round(x - w / 2), t = Math.round(y - 18), was = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  if (e) { c.fillStyle = '#3a1610'; c.fillRect(side > 0 ? l + w - 2 : l - e, t, e + 2, 36); c.fillStyle = '#d9b978'; c.fillRect(side > 0 ? l + w : l - e + 2, t + 2, Math.max(2, e - 2), 32); }
  c.drawImage(stampArt(2), l, t, w, 36);
  if (Math.abs(k) < 0.8) { c.fillStyle = 'rgba(40,12,10,' + ((0.8 - Math.abs(k)) * 0.45).toFixed(2) + ')'; c.fillRect(l, t, w, 36); }       // darker as it turns away
  else if (Math.abs(k) > 0.9) { var g = (a % 3.1416 + 3.1416) % 3.1416; g = g > 1.57 ? g - 3.1416 : g; c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(l + 6 + Math.round((g + 0.45) / 0.9 * 10) * 2, t + 6, 2, 24); }      // the light runs over its face
  c.imageSmoothingEnabled = was;
}
// The little rooms, behind everything that stands in them; and on a shut one, the postmark.
function drawStampRooms(cx, cy) {
  for (var i = 0; i < Stamps.doors.length; i++) {
    var d = Stamps.doors[i], x = d.x * TS - cx, y = d.y * TS - cy, k;
    if (x > view.w + TS * 4 || x < -TS * 5 || y > view.h + TS * 4 || y < -TS * 5) continue;
    if (!stampShut(d)) {
      bx.fillStyle = '#1c1420'; bx.fillRect(x, y, TS * 3, TS * 3);
      bx.fillStyle = '#2a1e2c'; for (k = 0; k < 6; k++) bx.fillRect(x + ((k & 1) * 16), y + k * 16, TS * 3 - 16, 2);
      bx.fillStyle = '#120c16'; bx.fillRect(x, y, TS * 3, 6); bx.fillRect(d.dir > 0 ? x + TS * 3 - 6 : x, y, 6, TS * 3);
      bx.fillStyle = '#6b4a2c'; bx.fillRect(x, y + TS * 3 - 4, TS * 3, 4);
      continue;
    }
    // A crack round the door, and half a postmark.
    var fx = d.dir > 0 ? x : x + TS * 3 - 2, mx = d.dir > 0 ? x + 18 : x + TS * 3 - 18, my = y + 44, a;
    bx.globalAlpha = 0.5; bx.fillStyle = '#140c10';
    for (k = 0; k < 24; k++) { bx.fillRect((d.dir > 0 ? x + 34 : x + TS * 3 - 36) + ((k * 7) % 5 > 2 ? 2 : 0), y + k * 4, 2, 4); }
    bx.fillRect(d.dir > 0 ? x : x + TS * 3 - 36, y, 36, 2);
    bx.globalAlpha = 0.62 + Math.sin(Stamps.t * 2.4) * 0.14; bx.fillStyle = '#f4e2b8';
    for (a = 0; a < 20; a++) bx.fillRect(Math.round((mx + Math.cos(a * Math.PI / 10) * 11) / 2) * 2, Math.round((my + Math.sin(a * Math.PI / 10) * 11) / 2) * 2, 2, 2);
    for (a = 0; a < 3; a++) bx.fillRect(mx - 6, my - 4 + a * 4, 12, 2);
    bx.globalAlpha = 1;
  }
}
function drawStamps(cx, cy) {
  if (!Stamps.a.length) return;
  var id = LevelCur.id, story = stampStory(), i, s, x, y;
  for (i = 0; i < Stamps.a.length; i++) {
    s = Stamps.a[i]; if (s.got) continue;
    x = s.x - cx; y = s.y - cy; if (x > view.w || x < -TS || y > view.h || y < -TS) continue;
    if (Stamps.doors.length && tileAt(Math.floor((s.x + 8) / TS), Math.floor((s.y + 8) / TS)) === SOLID) continue;      // still walled in
    y += Math.round(Math.sin(Stamps.t * 3 + i * 1.7) * 3);
    var pale = story && stampHas(id, i);
    if (!pale) { bx.globalAlpha = 0.5 + Math.sin(Stamps.t * 4 + i) * 0.12; bx.drawImage(stampGlow(), Math.round(x) - 18, Math.round(y) - 18); }
    bx.globalAlpha = pale ? 0.45 : 1;
    stampSpin(bx, x + 14, y + 14, Stamps.t * 3.1 + i * 0.9);
    bx.globalAlpha = 1;
  }
}
// What he has of the ten, over the place where he took one.
function drawStampPop(cx, cy) {
  if (Stamps.pop <= 0) return;
  var s = stampsHad(LevelCur.id) + '/' + Stamps.a.length, x = Math.round(Stamps.px - cx), y = Math.round(Stamps.py - cy);
  bx.globalAlpha = Math.min(1, Stamps.pop * 2);
  uiText(bx, s, x + 2, y + 2, 3, '#2a1408', 'center'); uiText(bx, s, x, y, 3, '#ffe28a', 'center');
  bx.globalAlpha = 1;
}
