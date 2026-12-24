'use strict';
// ---------------------------------------------------------------------------
// HOW THINGS LOOK, AS PARTS. Contract section 6; the artists' guide is
// design/LOOKS.md, with a complete worked example.
//
//   sprAdd({ sheet, clip, w, h, frames, fps, loop, row })   a strip on a sheet
//   surfKind({ id, name, clip, ... })     what a solid tile is made of
//   platKind({ id, name, clip, ... })     what a one-way ledge is built of
//   blockKind({ id, name, clip, ... })    what a breakable block is made of
//   sceneKind({ id, name, clip, ... })    a piece of scenery
//   bgKind({ id, name, sky, layers, light, weather })   a background
//
// Each returns the kind's number and makes the matching constant (SURF_GRAVEL
// from 'gravel'), because the level loader and the editor's sidebar both read
// the constants. So a part registered in js/worlds/wNN-look.js is legal in a
// level file and has its own brush, with no edit anywhere else.
//
// NOT ONE NUMBER HERE REACHES THE PHYSICS. This file loads in the node tools,
// which have no canvas, so nothing touches the DOM until something is drawn.
// ---------------------------------------------------------------------------

function looksG() { return (typeof globalThis !== 'undefined') ? globalThis : window; }

function looksWarn(m) { if (typeof console !== 'undefined') console.warn('looks: ' + m); }

// The number behind an id: the constant's own if world.js already has one, the
// next free one if not. A tile's kind is stored in a byte, so 255 is the end.
function looksNumber(prefix, id, table) {
  var name = String(id || '').replace(/-/g, '_').toUpperCase();
  if (!/^[A-Z][A-Z0-9_]*$/.test(name)) { looksWarn('"' + id + '" is not a name a level file can use (letters, digits, _)'); name = 'UNNAMED'; }
  var g = looksG(), k = prefix + name;
  if (typeof g[k] === 'number') {
    if (table[g[k]]) looksWarn('"' + id + '" is registered twice; the later one is used');
    return g[k];
  }
  var n = table.length;
  if (n > 255) looksWarn(prefix + ' has more than 256 kinds, and a tile is one byte');
  g[k] = n;
  // The loader's name table is built once, on first use. A kind added after
  // that (a tool, a test) has to be found too.
  if (typeof LevelKinds !== 'undefined') LevelKinds = null;
  return n;
}

// --- sheets -----------------------------------------------------------------

// One strip of a sheet, or a list of them. Goes on the same list as every
// other clip in the game (SPRITE_MANIFEST), so preloading, the bundle and the
// art tools see it. row * h finds the strip; a sheet of mixed heights gives y.
function sprAdd(m) {
  if (Array.isArray(m)) { for (var i = 0; i < m.length; i++) sprAdd(m[i]); return m; }
  if (!m || !m.sheet || !m.clip || !(m.w > 0) || !(m.h > 0)) { looksWarn('sprAdd needs sheet, clip, w and h: ' + JSON.stringify(m)); return m; }
  if (SPR.clips[m.clip]) looksWarn('clip "' + m.clip + '" is declared twice; the later one is used');
  if (m.frames === undefined) m.frames = 1;
  if (m.row === undefined) m.row = 0;
  SPRITE_MANIFEST.push(m);
  sprClip(m.clip, {
    file: m.sheet, x: m.x, y: m.y, w: m.w, h: m.h, frames: m.frames, fps: m.fps, loop: m.loop, row: m.row,
    ox: m.ox === undefined ? m.w * 0.5 : m.ox, oy: m.oy === undefined ? m.h : m.oy
  });
  return m;
}

// --- materials ---------------------------------------------------------------
//
// clip      the face, 32 x 32, frame 0 the plain one and the rest variants
// face      which side shows it: 'top' (default, a paving), 'below' (a ceiling),
//           'all' (brick: the same all the way through)
// under     the clip where a solid tile covers the face (default: earth)
// sub       the clip for the one tile straight under the face, if it has one
// edge      8 frames of 48 x 48 laid OVER the tile where it meets open air, the
//           tile in the middle and 8 px of overhang all round:
//           0 top left end  1 top right end  2 left side  3 right side
//           4 underside     5 under left     6 under right  7 the lip along the top
// plain     how often the plain frame comes up, in percent (default 62)
// deep      false: do not darken it away from the open air (default true for a new one)
// legs      'iron', 'stone', 'timber', 'marble' or 'ice': what hanging ground of it stands on (LEGS, below). false: it hangs free
// cols      [top, body, dark] colours while there is no art
// fallback  function (c, x, y, tx, ty, open): draws one 32 px tile while there is no art

var SURF_DEF = [], PLAT_DEF = [], BLOCK_DEF = [], SC_DEF = [];
var TILE_SURF_CLIP = [], PLAT_CLIP = [], BLOCK_CLIP = [];   // the face, by number: what the renderer keys on
var PLAT_NAME = [], BLOCK_NAME = [];

// How often a tile is the PLAIN frame, per clip, as a percentage. A surface is
// a single row a few hundred tiles long, so features on it are punctuation. A
// bulk fill is thousands of tiles stacked fifteen deep, and the same rate turns
// it into wallpaper: at 38% the ceiling grew a standpipe every third brick. The
// more of a material there is, the rarer the feature has to be.
var TILE_PLAIN = { 'tile.brick': 90, 'tile.dirt': 86, 'tile.roof': 80 };

function surfKind(d) {
  var n = looksNumber('SURF_', d.id, SURF_DEF);
  if (d.face === undefined) d.face = 'top';
  if (d.deep === undefined) d.deep = true;
  SURF_DEF[n] = d; TILE_SURF_CLIP[n] = d.clip || ('tile.' + d.id);
  if (d.name) SURF_NAME[n] = d.name;
  if (d.plain !== undefined) TILE_PLAIN[TILE_SURF_CLIP[n]] = d.plain;
  if (d.underPlain !== undefined && d.under) TILE_PLAIN[d.under] = d.underPlain;
  return n;
}

// A ledge. ends: a clip of 3 frames, the left end, the right end, and one
// standing alone; without it the clip simply runs on. cols, plain, fallback as above.
// posts: [light, dark]: two thin poles, pale and behind everything, from its ends down to what is under it (drawLedgePosts).
// hung: [light, dark]: two thin chains instead, from its ends up to what is over it, or out of the picture (ledgeChain).
function platKind(d) {
  var n = looksNumber('PLAT_', d.id, PLAT_DEF);
  PLAT_DEF[n] = d; PLAT_CLIP[n] = d.clip || ('plat.' + d.id);
  if (d.name) PLAT_NAME[n] = d.name;
  if (d.plain !== undefined) TILE_PLAIN[PLAT_CLIP[n]] = d.plain;
  return n;
}

// A breakable. Its frames are variants, never damage: the game draws the cracks.
function blockKind(d) {
  var n = looksNumber('BLOCK_', d.id, BLOCK_DEF);
  BLOCK_DEF[n] = d; BLOCK_CLIP[n] = d.clip || ('block.' + d.id);
  if (d.name) BLOCK_NAME[n] = d.name;
  return n;
}

// Today's, in the order of their constants (world.js), looking exactly as they
// did: brick is brick all through, cement is a ceiling, the rest are pavings.
(function () {
  var i, S = ['street', 'kerb', 'pave:tile.pavement', 'grass', 'dirt', 'cobble', 'planks', 'stone', 'moss', 'mud', 'sandstone'];
  for (i = 0; i < S.length; i++) { var a = S[i].split(':'); surfKind({ id: a[0], clip: a[1] || 'tile.' + a[0], deep: false }); }
  surfKind({ id: 'brick', clip: 'tile.brick', face: 'all', deep: false });
  surfKind({ id: 'cement', clip: 'tile.roof', face: 'below', under: 'tile.brick', deep: false });
  // Wood keeps tile.oneway and an unpainted crate keeps tile.break: both are on
  // tiles.png, painted, and in his level.
  platKind({ id: 'wood', clip: 'tile.oneway' });
  var P0 = ['grate', 'stone', 'log', 'vine', 'scaffold'];
  for (i = 0; i < P0.length; i++) platKind({ id: P0[i], clip: 'plat.' + P0[i] });
  var B0 = ['crate', 'barrel', 'metal', 'basket'];
  for (i = 0; i < B0.length; i++) blockKind({ id: B0[i], clip: 'block.' + B0[i] });
})();

// --- scenery ------------------------------------------------------------------
//
// Nothing in it collides, and nothing in it may look as if it does.
//
// clip      the picture. Frames are variants, dealt out in placement order; with
//           `fps` they are an animation instead
// w, h      its size in PIXELS, needed only when there is no clip yet
// anchor    'foot' (default): it stands on the tile's top edge, as houses do
//           'hang': its top is the tile's top edge (a lantern under a ceiling)
//           'wall': centred on the tile (a poster)
// front     true: drawn in front of the carrier. It fades while he is behind it
// back      true: drawn behind the tiles (a hall seen through an arch)
// draw      function (c, w, h, v): paints a w x h picture while there is no art
//           (painted once, kept)
// lit       a clip the same size holding only what shines (windows, neon)
// glows     [{ x, y, r, c, v, flick }]: a pool of light, x and y in the
//           picture's own pixels, r its radius, c its colour, v one variant only,
//           flick 0..1. Both show only as far as the background's light is dark.

function sceneKind(d) {
  // Scenery kinds already in world.js are numbered there and drawn in render.js.
  if (!SC_DEF.length) SC_DEF.length = SC_HYDRANT + 1;
  var n = looksNumber('SC_', d.id, SC_DEF);
  SC_DEF[n] = d;
  if (d.name) SC_NAME[n] = d.name;
  return n;
}

// --- backgrounds ----------------------------------------------------------------
//
// sky       colours from top to bottom, two to eight of them
// layers    up to five, furthest first. Each:
//   clip    the strip; it repeats sideways, so its two ends must meet
//   draw    function (c, w, h): paints the strip once, while there is no art (give w and h)
//   depth   0 stands still like the sky, 1 moves with the street
//   y       px its bottom edge sits above the ground line (minus: below it)
//   drift   px per second it moves by itself (clouds; a train window's night)
//   rise    how much it moves up and down with him (default: its depth)
//   gap     px of nothing between repeats
//   fill    a colour from its bottom edge down, darker the deeper it goes, so no gap ever shows under it
//   deep    the colour it goes down into (the next layer's fill; under the last one nearly black)
//   under   how many times its own outline comes again further down, each darker and nearer (step: px between, 120)
//   alpha   0 to 1
//   tileY   true: repeats upwards too (an inside wall, a shaft)
//   world   true: hangs in the level and not on a floor, so two rooms that meet show one wall (with tileY)
//   front   true: passes in front of the carrier. Keep it low, dark and sparse
// light     a word from LIGHTS below, or an object like the ones there
// weather   a word from WEATHER, or a list of them, or { kind, n, wind, c }
// rim       for a room: [line, ice, light], its open sides are a broken edge in these colours, not a door post
// like      the id of another background to start from: a night of a street is
//           bgKind({ id: 'street_night', like: 'street', light: 'night' })

var BG_LAYERS_MAX = 5;
var BgKinds = [];

function bgKind(d) {
  if (d.like) {
    var from = bgKindOf(d.like) || bgOldOf(d.like), k;
    // Layers borrowed from a day are painted for a day, so the light falls on
    // them too. A background's own layers are painted as they should look.
    if (d.dim === undefined) d.dim = !d.layers;
    if (d.dimSky === undefined) d.dimSky = d.dim && !d.sky;
    if (!from) looksWarn('background "' + d.id + '" is like "' + d.like + '", which is not registered yet');
    else for (k in from) if (d[k] === undefined && k !== 'like') d[k] = from[k];
  }
  d.layers = d.layers || [];
  if (d.layers.length > BG_LAYERS_MAX) looksWarn('background "' + d.id + '" has ' + d.layers.length + ' layers; ' + BG_LAYERS_MAX + ' is the limit');
  if (typeof d.id !== 'string' || !d.id) looksWarn('a background needs an id');
  if (typeof bgFarHas === 'function' && bgFarHas(d.id)) looksWarn('background "' + d.id + '" is registered twice');
  BgKinds.push(d);
  return BgKinds.length - 1;
}

function bgKindOf(id) {
  for (var i = BgKinds.length - 1; i >= 0; i--) if (BgKinds[i].id === id) return BgKinds[i];
  return null;
}

// The four single pictures from before this file, as something 'like' can name.
function bgOldOf(id) {
  for (var i = 0; i < SPRITE_MANIFEST.length; i++) {
    var b = SPRITE_MANIFEST[i].bg;
    if (b && b.id === id) return { id: id, name: b.name, old: id, sky: ['#4d9ad6', '#bcdcef'] };
  }
  return null;
}

// ===========================================================================
// DRAWING. Everything from here down runs only where there is a canvas. It uses
// render.js's own bx, view and Cam-relative cx, cy, so the editor, which points
// those at its own canvas, shows the same picture.
//
// What does not move is drawn once and kept: the sky, code-drawn strips and
// scenery, the tinted copy of each sheet, the pools of light. A frame is
// drawImage calls and nothing per pixel.
// ===========================================================================

var LOOKS = {
  still: false,        // true: nothing drifts, falls or flickers (the editor)
  flash: true,         // false: no lightning (the player's own switch)
  cache: true          // false: tiles are drawn one by one (the editor, whose view is any size)
};

function looksTime() { return LOOKS.still ? 0 : performance.now() / 1000; }

function looksCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
  c.getContext('2d').imageSmoothingEnabled = false;
  return c;
}

// A picture painted once in code, in the same shape as a loaded sheet, so it
// can be tinted by the same function.
function looksPaint(w, h, fn) {
  var c = looksCanvas(w, h), x = c.getContext('2d');
  fn(x);
  return { img: c, state: 1, only: null, tints: null };
}

function looksRgb(hex) {
  var s = String(hex).replace('#', '');
  if (s.length === 3) s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
  var n = parseInt(s, 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function looksHex(r, g, b) { return '#' + (0x1000000 + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1); }
function looksMix(a, b, k) { var p = looksRgb(a), q = looksRgb(b); return looksHex(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k); }
function looksMul(a, b) { var p = looksRgb(a), q = looksRgb(b); return looksHex(p[0] * q[0] / 255, p[1] * q[1] / 255, p[2] * q[2] / 255); }

// The same numbers every time from the same seed: a code-drawn strip must not
// be a different street on every visit.
function looksRand(seed) {
  var s = (seed | 0) || 1;
  return function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return (s >>> 8) / 8388608; };
}

// --- light -------------------------------------------------------------------
//
// scene  what the street, the scenery and the trees are multiplied by
// who    the same for him, the enemies and the items: always much lighter,
//        because what can hurt you has to be the clearest thing in the dark
// glow   how much lamps and lit windows show, 0 to 1
// flash  lightning, far off, behind everything

var LIGHTS = {
  day:    { scene: null, who: null, glow: 0 },
  dawn:   { scene: '#f2cfc4', who: '#fff2ea', glow: 0.35 },
  dusk:   { scene: '#c99aa4', who: '#f5e2de', glow: 0.7 },
  night:  { scene: '#5c6aa6', who: '#ccd4ec', glow: 1 },
  storm:  { scene: '#7f8ba6', who: '#dbe1ec', glow: 0.7, flash: true },
  inside: { scene: '#c4b29c', who: '#fbf4ea', glow: 0.8 },
  dark:   { scene: '#454c74', who: '#c6cce0', glow: 1 }
};

var LookNow = { id: null, n: -1, def: null, light: LIGHTS.day };

// What this level wears, worked out when it changes and not per frame.
function looksNow() {
  if (LookNow.id === World.background && LookNow.n === BgKinds.length) return LookNow;
  LookNow.id = World.background; LookNow.n = BgKinds.length;
  var d = LookNow.def = bgKindOf(World.background), L = d && d.light;
  if (typeof L === 'string') { if (!LIGHTS[L]) looksWarn('no light called "' + L + '"'); L = LIGHTS[L]; }
  LookNow.light = L || LIGHTS.day;
  looksDropAll();          // the tinted copies belong to the light they were made for, and all the rest to the street he has just left
  return LookNow;
}
function looksDropAll() {
  for (var f in SPR.sheets) looksDrop(SPR.sheets[f]);
  for (var i = 1; i < LookPieces.length; i++) if (LookPieces[i]) looksDrop(LookPieces[i]);
  for (i = 0; i < BgKinds.length; i++) if (BgKinds[i] && BgKinds[i]._w) BgKinds[i]._w.forEach(function (w) { (w.tex || []).forEach(function (c) { c.width = 0; }); w.tex = null; });
  if (typeof thStampsDrop === 'function') thStampsDrop();
}

// Throws away every copy made of a sheet: tinted, recoloured, in one flat colour. They come back when somebody asks. Unpacked, the pictures
// of ten worlds are 330 MB, a copy is as large again, and a phone lends a page two or three hundred for its canvases. An empty canvas gives
// its share back at once; a forgotten one only when the browser gets round to it.
function looksDrop(s) {
  var k;
  for (k in s.tints) s.tints[k].width = 0;
  for (k in s.solid) s.solid[k].width = 0;
  for (k in s.swaps) { looksDrop(s.swaps[k]); if (s.swaps[k].img !== s.img) s.swaps[k].img.width = 0; }
  s.tints = s.solid = s.swaps = null;
}

// From here on sprDraw uses sheets lit for the scene, for the people, or plain.
function looksLight(who) {
  var L = who ? looksNow().light : null;
  SPR.tint = !L ? null : who === 'scene' ? (L.scene || null) : (L.who || null);
}

// One tinted copy of a sheet per colour, made the first time it is asked for:
// multiply, then cut back to the sheet's own shape.
function sprTinted(s, colour) {
  if (!colour) return s.img;
  if (!s.tints) s.tints = Object.create(null);
  if (s.tints[colour]) return s.tints[colour];
  var w = s.img.naturalWidth || s.img.width, h = s.img.naturalHeight || s.img.height;
  var c = looksCanvas(w, h), x = c.getContext('2d');
  x.drawImage(s.img, 0, 0);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = colour; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(s.img, 0, 0);
  s.tints[colour] = c;
  return c;
}

// --- the backdrop ------------------------------------------------------------

// A sky of flat bands with a dithered seam between each, the way sixteen bits
// did it. Painted once as an 8 px wide strip and repeated across.
var LookSky = { n: 0, pats: Object.create(null) };
var LOOK_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function drawLookSky(cols, tint) {
  bx.fillStyle = lookSkyPat(cols, tint);
  bx.fillRect(0, 0, view.w, view.h);
}
function lookSkyPat(cols, tint) {
  var key = cols.join() + '|' + tint + '|' + view.h, i, x, y, pat = LookSky.pats[key];
  if (!pat) {
    var h = view.h, c = looksCanvas(8, h), g = c.getContext('2d'), steps = [], n = 18;
    for (i = 0; i < n; i++) {
      var f = i / (n - 1) * (cols.length - 1), a = Math.min(cols.length - 2, Math.floor(f));
      var col = cols.length < 2 ? cols[0] : looksMix(cols[a], cols[a + 1], f - a);
      steps.push(tint ? looksMul(col, tint) : col);
    }
    for (y = 0; y < h; y += 2)
      for (x = 0; x < 8; x += 2) {
        var v = y / h * (n - 1), k = Math.floor(v), t = Math.max(0, Math.min(1, (v - k - 0.3) / 0.4));
        g.fillStyle = steps[Math.min(n - 1, k + (t * 16 > LOOK_BAYER[(y >> 1 & 3) * 4 + (x >> 1)] ? 1 : 0))];
        g.fillRect(x, y, 2, 2);
      }
    // One for the street and one for each kind of room in it; more than that means the window changed its size.
    if (++LookSky.n > 8) { LookSky.pats = Object.create(null); LookSky.n = 1; }
    pat = LookSky.pats[key] = bx.createPattern(c, 'repeat');
  }
  return pat;
}
function roomTint(d) { var L = typeof d.light === 'string' ? LIGHTS[d.light] : d.light; return d.dim && L ? L.scene : null; }

// The camera's height when he stands on the level's ground row: the height the
// layers are laid out for. Above it they sink, below it they rise.
function looksHome() { return clampCamY(lookGround() * TS - 40 - camAnchorY()); }

// The row the layers stand on: the level's ground, or in a room its floor.
var LookFloor = -1;
function lookGround() { return LookFloor < 0 ? World.ground : LookFloor; }

function drawLookLayer(L, cx, cy, tint) {
  var c = L.clip ? SPR.clips[L.clip] : null, s = null, sx = 0, sy = 0, w = L.w | 0, h = L.h | 0;
  if (c && sprHas(L.clip)) {
    s = SPR.sheets[c.file]; w = c.w; h = c.h; sx = c.x; sy = c.y + c.row * c.h;
    if (c.frames > 1 && c.fps) sx += (Math.floor(looksTime() * c.fps) % c.frames) * w;
  } else if (L.draw && w && h) {
    s = L._strip || (L._strip = looksPaint(w, h, function (x) { L.draw(x, w, h); }));
  } else return;
  var home = looksHome(), depth = L.depth === undefined ? 0.5 : L.depth, rise = L.rise === undefined ? depth : L.rise;
  var bottom = Math.round(lookGround() * TS - home + (home - cy - (World.slipY || 0)) * rise - (L.y || 0));
  if (L.world) bottom = Math.round(-(cy + (World.slipY || 0)) * rise);          // hung in the level, not on a floor: one wall behind all the rooms that show it, no seam where two of them meet
  var period = w + (L.gap | 0), off = Math.round((cx + (World.slipX || 0)) * depth + (L.drift || 0) * looksTime() + (L.x || 0));
  var x0 = -((off % period + period) % period), top = bottom - h, img = sprTinted(s, tint), y0 = top, y1 = top;
  if (L.tileY) { y0 = top - Math.ceil(Math.max(0, top) / h) * h; while (y0 + h <= 0) y0 += h; y1 = view.h - 1; }
  if (L.alpha !== undefined) bx.globalAlpha = L.alpha;
  for (var y = y0; y <= y1; y += h) {
    if (y >= view.h || y + h <= 0) continue;
    for (var x = x0; x < view.w; x += period) bx.drawImage(img, sx, sy, w, h, x, y, w, h);
  }
  if (L.fill && !L.tileY && bottom < view.h) {
    // Below the picture: deeper is darker. With `under` the picture's own outline comes again and again,
    // lower, nearer and darker, so a long way down is cloud under cloud and not one flat colour.
    var n = L.under | 0, k, b, col = L.fill, o, deep = L.deep || L._deep || '#0a0a1c';
    if (tint) deep = looksMul(deep, tint);
    lookDeep(tint ? looksMul(col, tint) : col, deep, bottom);
    for (k = 1; k <= n; k++) {
      b = Math.round(lookGround() * TS - home + (home - cy - (World.slipY || 0)) * (rise + k * 0.09) - (L.y || 0) + k * (L.step || 120));
      if (b - h >= view.h) break;
      col = looksMix(tint ? looksMul(L.fill, tint) : L.fill, deep, k / (n + 1)); img = sprSolid(s, col);
      o = Math.round((cx + (World.slipX || 0)) * (depth + k * 0.09) + (L.drift || 0) * (1 + k * 0.4) * looksTime() + k * period * 0.37);
      for (x = -((o % period + period) % period); x < view.w; x += period) bx.drawImage(img, sx, sy, w, h, x, b - h, w, h);
      if (b < view.h) lookDeep(col, deep, b);
    }
  }
  bx.globalAlpha = 1;
}

// One colour going down into the dark in flat bands with a dithered seam between each, as the sky is made.
var LookDeep = Object.create(null), LOOK_DEEP = 320;
function lookDeep(col, deep, y) {
  var p = LookDeep[col + deep], g, c, x, j, n = 6;
  if (!p) {
    c = looksCanvas(8, LOOK_DEEP); g = c.getContext('2d');
    for (j = 0; j < LOOK_DEEP; j += 2) for (x = 0; x < 8; x += 2) {
      var v = j / LOOK_DEEP * n, k = Math.floor(v), t = Math.max(0, Math.min(1, (v - k - 0.55) / 0.45));
      g.fillStyle = looksMix(col, deep, Math.min(n, k + (t * 16 > LOOK_BAYER[(j >> 1 & 3) * 4 + (x >> 1)] ? 1 : 0)) * 0.09);
      g.fillRect(x, j, 2, 2);
    }
    p = LookDeep[col + deep] = { pat: bx.createPattern(c, 'repeat'), end: looksMix(col, deep, n * 0.09) };
  }
  var from = Math.max(0, -y), h = Math.min(LOOK_DEEP, view.h - y) - from;
  if (h > 0) { bx.save(); bx.translate(0, y); bx.fillStyle = p.pat; bx.fillRect(0, from, view.w, h); bx.restore(); }
  if (y + LOOK_DEEP < view.h) { bx.fillStyle = p.end; bx.fillRect(0, Math.max(0, y + LOOK_DEEP), view.w, view.h); }
}

// Returns false for the backgrounds older than this file, which drawSky and
// drawParallax draw as they always did.
function drawBackdrop(cx, cy) {
  var now = looksNow(), d = now.def, i;
  if (!d) return false;
  var tint = d.dim ? now.light.scene : null;
  drawLookSky(d.sky && d.sky.length ? d.sky : [PAL.sky0, PAL.sky1], d.dimSky ? tint : null);
  if (now.light.flash) drawLightning();
  if (d.old) { SPR.tint = tint; farPainted(cx, cy); SPR.tint = null; return true; }
  lookLayers(d, cx, cy, tint);
  return true;
}

function lookLayers(d, cx, cy, tint) {
  var i;
  if (!d._deep) {                       // under a layer it goes down into the colour of the next one
    var under = '';
    for (i = d.layers.length - 1; i >= 0; i--) if (d.layers[i].fill && !d.layers[i].front) { d.layers[i]._deep = under; under = d.layers[i].fill; }
    d._deep = true;
  }
  for (i = 0; i < d.layers.length && i < BG_LAYERS_MAX; i++)
    if (!d.layers[i].front) drawLookLayer(d.layers[i], cx, cy, tint);
}

function drawBackdropFront(cx, cy) {
  var now = looksNow(), d = now.def, i, any = false;
  if (!d || d.old) return;
  for (i = 0; i < d.layers.length && i < BG_LAYERS_MAX; i++) if (d.layers[i].front) any = true;
  if (!any) return;
  bx.save(); roomsOut(cx, cy);
  for (i = 0; i < d.layers.length && i < BG_LAYERS_MAX; i++)
    if (d.layers[i].front) drawLookLayer(d.layers[i], cx, cy, d.dim ? now.light.scene : null);
  bx.restore();
}

// --- rooms --------------------------------------------------------------------
//
// A stretch of the level with another background behind it: the shop he runs through on a street, the hold of a ship.
// "rooms" in the level file: { x0, y0, x1, y1, background }, columns and rows, x1 and y1 one past the last. y1 is the row
// he walks on, and the room's layers stand on it. deep: so many rows more under that floor, for the ditches in it. The walls round it are the level's own tiles; let the edges end inside them.
// The light on the tiles, the music and the weather stay the level's: rain and mist keep out of a room.

function roomBox(r, cx, cy) {
  var x = r.x0 * TS - cx, y = r.y0 * TS - cy, w = (r.x1 - r.x0) * TS, h = (r.y1 - r.y0 + (r.deep || 0)) * TS;
  return x >= view.w || y >= view.h || x + w <= 0 || y + h <= 0 ? null : bx.rect(x, y, w, h) || r;
}

function roomAt(tx, ty) {
  for (var i = 0; i < World.rooms.length; i++) { var r = World.rooms[i]; if (tx >= r.x0 && tx < r.x1 && ty >= r.y0 && ty < r.y1) return r; }
  return null;
}

function drawRooms(cx, cy) {
  // The first picture of a level paints the skies of all its rooms, so that no doorway costs him a stumble.
  var fresh = LookSky.t !== World.t; LookSky.t = World.t;
  for (var i = 0; i < World.rooms.length; i++) {
    var r = World.rooms[i], d = bgKindOf(r.background);
    if (!d || d.old) continue;
    if (fresh) lookSkyPat(d.sky && d.sky.length ? d.sky : [PAL.sky0, PAL.sky1], d.dimSky ? roomTint(d) : null);
    bx.save(); bx.beginPath();
    if (roomBox(r, cx, cy)) {
      bx.clip();
      var tint = roomTint(d);
      LookFloor = r.y1;
      drawLookSky(d.sky && d.sky.length ? d.sky : [PAL.sky0, PAL.sky1], d.dimSky ? tint : null);
      lookLayers(d, cx, cy, tint);
      LookFloor = -1;
      bx.restore(); bx.save();
      roomPosts(r, cx, cy, d.rim);
      if (d.beam) roomBeam(r, d.beam, cx, cy);
    }
    bx.restore();
  }
}

function roomOpen(r, tx) { return tileAt(tx, r.y0 - 1) !== SOLID && tileAt(tx, r.y0) !== SOLID; }
// Where a side of the room is open he goes in or out: the edge of the wall, as a door's post.
// rim: [line, ice, light] instead, for a hollow nobody built: the broken edge of its wall, no two steps of it alike.
function roomPosts(r, cx, cy, rim) {
  for (var side = 0; side < 2; side++) {
    var tx = side ? r.x1 : r.x0, x = tx * TS - cx, a = Math.max(r.y0, Math.floor(cy / TS)), b = Math.min(r.y1, Math.ceil((cy + view.h) / TS));
    if (x < -8 || x > view.w + 8) continue;
    for (var ty = a; ty < b; ty++) {
      if (tileAt(tx - 1, ty) === SOLID || tileAt(tx, ty) === SOLID) continue;
      if (rim) {
        for (var q = 0; q < TS; q += 4) {
          var n = ty * 8 + (q >> 2), u = 3 + (n * 7 % 5) + (n % 9 === 4 ? 5 : 0), l0 = side ? x - u : x, yy = ty * TS - cy + q;    // it grows inward, off the wall
          bx.fillStyle = rim[0]; bx.fillRect(side ? l0 - 1 : l0 - 2, yy, u + 3, 4);
          bx.fillStyle = rim[1]; bx.fillRect(l0, yy, u, 4);
          bx.fillStyle = rim[2]; bx.fillRect(side ? x - 2 : x, yy, 2, 4);
        }
        continue;
      }
      bx.fillStyle = '#1d141c'; bx.fillRect(x - 4, ty * TS - cy, 8, TS);
      bx.fillStyle = '#6a4636'; bx.fillRect(x - 2, ty * TS - cy, 4, TS);
      bx.fillStyle = '#9a6c4c'; bx.fillRect(side ? x : x - 2, ty * TS - cy, 2, TS);
    }
  }
  // And where nothing closes it at the top, the same beam lying down: a picture cut off in mid air is no room.
  var y = r.y0 * TS - cy, e = Math.min(r.x1, Math.ceil((cx + view.w) / TS));
  if (r.y0 < 1 || y < -8 || y > view.h + 8) return;
  for (tx = Math.max(r.x0, Math.floor(cx / TS)); tx < e; tx++) {
    if (!roomOpen(r, tx)) continue;
    // A hole in the ground is no room without a lid: a beam from edge to edge would be a plank he could walk on, and there is none.
    for (a = tx; a > r.x0 && tx - a < 26 && roomOpen(r, a - 1);) a--;
    for (b = tx + 1; b < r.x1 && b - tx < 26 && roomOpen(r, b);) b++;
    if (b - a < 26 && tileAt(a - 1, r.y0) === SOLID && tileAt(b, r.y0) === SOLID) { tx = b - 1; continue; }
    var l = tx * TS - cx - (tx === r.x0 ? 4 : 0), w = TS + (tx === r.x0 ? 4 : 0) + (tx === r.x1 - 1 ? 4 : 0);
    if (rim) { bx.fillStyle = rim[0]; bx.fillRect(l, y - 1, w, 6); bx.fillStyle = rim[1]; bx.fillRect(l, y, w, 4); bx.fillStyle = rim[2]; bx.fillRect(l, y, w, 2); continue; }
    bx.fillStyle = '#1d141c'; bx.fillRect(l, y - 4, w, 8);
    bx.fillStyle = '#6a4636'; bx.fillRect(l, y - 2, w, 4);
    bx.fillStyle = '#9a6c4c'; bx.fillRect(l, y - 2, w, 2);
  }
}

// Where the room lies open to what is above it, one floor under another: the girder between them. beam: [line, body, lit, dark].
function roomBeam(r, b, cx, cy) {
  var y = r.y0 * TS - cy - 14;
  if (y > view.h || y < -40 || !r.y0) return;
  for (var tx = Math.max(r.x0, Math.floor(cx / TS)); tx < r.x1 && tx * TS < cx + view.w; tx++) {
    if (tileAt(tx, r.y0 - 1) === SOLID || tileAt(tx, r.y0) === SOLID) continue;
    var x = tx * TS - cx;
    bx.fillStyle = b[0]; bx.fillRect(x, y, TS, 40); bx.fillStyle = b[1]; bx.fillRect(x, y + 2, TS, 36);
    bx.fillStyle = b[2]; bx.fillRect(x, y + 2, TS, 2); bx.fillRect(x, y + 30, TS, 2); bx.fillStyle = b[3]; bx.fillRect(x, y + 8, TS, 2); bx.fillRect(x, y + 34, TS, 4);
    bx.fillStyle = b[0]; bx.fillRect(x + 12, y + 16, 6, 6); bx.fillStyle = b[2]; bx.fillRect(x + 12, y + 16, 4, 2);
  }
}

// Everything but the rooms in sight, for what belongs outside.
function roomsOut(cx, cy) {
  if (!World.rooms.length) return;
  bx.beginPath(); bx.rect(0, 0, view.w, view.h);
  for (var i = 0; i < World.rooms.length; i++) roomBox(World.rooms[i], cx, cy);
  bx.clip('evenodd');
}

// Sheet lightning: the whole sky lifts for a moment, once in every nine seconds
// or so. Behind the street, never over it, one soft pulse and never a flicker.
function drawLightning() {
  if (!LOOKS.flash || LOOKS.still) return;
  var t = looksTime(), n = Math.floor(t / 9), at = n * 9 + 2 + (n * 5 % 6), k = t - at;
  if (k < 0 || k > 0.5) return;
  bx.globalAlpha = 0.45 * (k < 0.06 ? k / 0.06 : 1 - (k - 0.06) / 0.44);
  bx.fillStyle = '#dfe8ff'; bx.fillRect(0, 0, view.w, view.h);
  bx.globalAlpha = 1;
}

// --- registered scenery ------------------------------------------------------

var LookPieces = [];          // code-painted pieces, one per kind and variant, by a flat number

function lookPiece(d, kind, v) {
  var n = Math.max(1, d.frames | 0), key = kind * 16 + (v % Math.min(16, n)) + 1;
  if (LookPieces[key]) return LookPieces[key];
  var w = d.w || 64, h = d.h || 64;
  return (LookPieces[key] = looksPaint(w, h, function (x) {
    if (d.draw) { d.draw(x, w, h, v % n); return; }
    x.fillStyle = '#2a2f3a'; x.fillRect(0, 0, w, h);           // nothing at all yet: a plain box
    x.fillStyle = '#8b93a3'; x.fillRect(2, 2, w - 4, h - 4);
    x.fillStyle = '#b9c1cf'; x.fillRect(2, 2, w - 4, Math.max(2, h >> 3));
  }));
}

// Where the picture's top left corner goes for a piece on tile (tx, ty).
function sceneTop(d, ty, h, tx) {
  if (d.anchor === 'hang' && !d.cord && ty > 0 && tileAt(tx, ty - 1) === ONEWAY) return ty * TS - (TS >> 1);      // a ledge is half a tile thick: what hangs from it begins at its underside
  return d.anchor === 'hang' ? ty * TS : d.anchor === 'wall' ? ty * TS + (TS >> 1) - (h >> 1) : ty * TS - h;
}

function drawScenePiece(s, cx, cy) {
  var d = SC_DEF[s.kind], c = d.clip ? SPR.clips[d.clip] : null, art = c && sprHas(d.clip);
  var w = art ? c.w : d.w || 64, h = art ? c.h : d.h || 64;
  var x = Math.round(s.tx * TS + (TS >> 1) - (w >> 1) + (d.shift || 0) - cx), y = Math.round(sceneTop(d, s.ty, h, s.tx) - cy);
  if (x + w < -160 || x > view.w + 160 || y + h < -160 || y > view.h + 160) return;
  if (d.cord) sceneCord(d, s, x, y, w);
  if (d.stay) sceneStay(d, s, x, y, w, h);
  var fade = d.front ? sceneFade(s, x + cx, y + cy, w, h) : 1;
  if (fade < 1) bx.globalAlpha = fade;
  if (art) {
    // `fps` in the kind makes the frames an animation; each one starts elsewhere
    // in it, or a row of flags would wave as one.
    var f = d.fps ? Math.floor(looksTime() * d.fps + s.v * 1.7) : s.v;
    bx.drawImage(sprTinted(SPR.sheets[c.file], SPR.tint), c.x + (f % c.frames) * w, c.y + c.row * h, w, h, x, y, w, h);
  } else bx.drawImage(sprTinted(lookPiece(d, s.kind, s.v), SPR.tint), x, y);
  if (d.front) sceneGlow(d, s, x, y);
  bx.globalAlpha = 1;
}

// What hangs with nothing over it hangs from something further up: `cord: [colour, dark, px from its middle]` draws a chain on
// either side of the middle, up to the next thing that could hold it, or out of the picture.
function sceneCord(d, s, x, y, w) {
  var ty = s.ty - 1, i, q, l;
  if (tileAt(s.tx, s.ty) !== EMPTY || (d.anchor !== 'wall' && tileAt(s.tx, ty) !== EMPTY)) return;      // a sign close under a ledge still gets its one link
  while (ty >= 0 && tileAt(s.tx, ty) === EMPTY) ty--;
  l = Math.max(-8, y - (s.ty - 1 - ty) * TS);
  for (i = -1; i <= (d.cord[2] ? 1 : -1); i += 2) lookChain(x + (w >> 1) + i * d.cord[2], l, y + 2, d.cord[0], d.cord[1], ty >= 0);
}

// A CHAIN, link in link, one seen from the front and the next from the side, from `top` down to `foot`; x is its middle. Its links are counted
// from below, where it holds something. held: there is something up there, so it ends in an eye that is screwed to it. Where a chain or a
// pole is as long as the level says, a piece of it is painted once and laid down as often as it takes.
var LookRope = Object.create(null);
function lookStrip(key, w, h, paint) { return sprTinted(LookRope[key] || (LookRope[key] = looksPaint(w, h, function (c) { paint(function (x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }); })), SPR.tint); }
function lookStripUp(img, x, top, foot) {                                    // from below upwards, no further than the picture goes
  for (var h = img.height, y = foot, n; y > top; y -= h) { n = Math.min(h, y - top); if (y > 0 && y - n < view.h) bx.drawImage(img, 0, h - n, img.width, n, x, y - n, img.width, n); }
}
function lookChain(x, top, foot, light, dark, held) {
  var line = looksMix(dark, TH_INK, 0.35), mid = looksMix(light, dark, 0.5), hi = looksMix(light, '#ffffff', 0.45), key = light + dark;
  if (foot - top < 2) return;
  lookStripUp(lookStrip('chain' + key, 8, 240, function (r) {
    for (var y = 0; y < 240; y += 12) {
      r(0, y + 1, 8, 7, line); r(1, y, 6, 9, line); r(1, y + 1, 2, 7, light); r(2, y, 4, 2, light); r(2, y, 2, 1, hi); r(1, y + 2, 1, 2, hi); r(5, y + 2, 2, 5, mid); r(2, y + 7, 4, 1, mid); r(3, y + 8, 2, 1, dark);
      r(3, y + 2, 2, 5, line); r(2, y + 9, 4, 3, line); r(3, y + 7, 1, 5, light); r(4, y + 7, 1, 5, dark); r(3, y + 8, 1, 1, hi); r(3, y, 1, 3, light); r(4, y, 1, 3, dark);
    }
  }), x - 4, top, foot);
  bx.drawImage(lookStrip('eye' + key, 12, 7, function (r) { r(0, 1, 12, 6, line); r(3, 0, 6, 2, line); r(1, 2, 10, 4, mid); r(1, 2, 10, 1, light); r(2, 2, 3, 1, hi); r(1, 5, 10, 1, dark); r(5, 3, 2, 2, line); r(5, 3, 1, 1, hi); }), x - 6, foot - 6);
  if (held && foot - top > 24) bx.drawImage(lookStrip('top' + key, 16, 8, function (r) { r(0, 0, 16, 5, line); r(1, 0, 14, 4, mid); r(1, 1, 14, 1, light); r(1, 3, 14, 1, dark); r(3, 1, 2, 2, hi); r(11, 1, 2, 2, hi); r(4, 4, 8, 4, line); r(5, 4, 2, 3, light); r(9, 4, 2, 3, mid); r(7, 6, 2, 1, mid); }), x - 8, top);
}
// A pole that holds up an awning: turned wood, a brass ring now and then, a foot. x its middle.
function lookPole(x, top, foot, light, dark, air) {
  var a = looksMix(light, air, 0.35), b = looksMix(dark, air, 0.4), hi = a, c = looksMix(a, b, 0.35), m = looksMix(a, b, 0.62), line = looksMix(looksMix(dark, TH_INK, 0.5), air, 0.35), g = looksMix('#d8a040', air, 0.3), gd = looksMix('#7c5424', air, 0.35), key = light + dark + air;
  lookStripUp(lookStrip('pole' + key, 10, 224, function (r) {
    r(0, 0, 10, 224, line); r(1, 0, 8, 224, c); r(2, 0, 2, 224, hi); r(6, 0, 1, 224, m); r(7, 0, 2, 224, b);
    for (var i = 0, y; i < 26; i++) { y = i * 41 % 220; r(1 + i % 6, y, 1, 7 + i * 5 % 13, i % 6 < 3 ? c : m); }
    r(0, 100, 10, 12, line); r(1, 101, 8, 10, g); r(2, 101, 2, 10, looksMix(g, '#ffffff', 0.45)); r(6, 101, 3, 10, gd); r(1, 104, 8, 1, gd); r(1, 107, 8, 1, gd); r(1, 112, 8, 2, b);
  }), x - 5, top, foot);
  bx.drawImage(lookStrip('foot' + key, 18, 14, function (r) { r(2, 0, 14, 5, line); r(3, 1, 12, 3, c); r(4, 1, 4, 3, hi); r(11, 1, 4, 3, b); r(0, 5, 18, 9, line); r(1, 6, 16, 8, g); r(1, 6, 13, 1, looksMix(g, '#ffffff', 0.45)); r(2, 7, 2, 6, looksMix(g, '#ffffff', 0.3)); r(11, 7, 6, 7, gd); r(1, 12, 16, 2, gd); }), x - 9, foot - 14);
  bx.drawImage(lookStrip('neck' + key, 14, 8, function (r) { r(0, 0, 14, 7, line); r(1, 0, 12, 6, g); r(2, 0, 2, 6, looksMix(g, '#ffffff', 0.45)); r(8, 0, 5, 6, gd); r(1, 5, 12, 1, gd); r(2, 7, 10, 1, b); }), x - 7, top);
}

// Ropes that end in the air run on to the deck below and are made fast to a ring there: `stay: { rope: [ink, dark, light], ring: [ink, dark,
// light], at: [[px from its left edge, how far it leans out for every px down], ...] }`. Nothing within six tiles: they hang free.
function sceneStay(d, s, x, y, w, h) {
  var r = s.ty, S = d.stay, l, key;
  while (r < World.h && r < s.ty + 7 && tileAt(s.tx, r) === EMPTY) r++;
  if (r === s.ty || r >= World.h || r >= s.ty + 7) return;
  l = (r - s.ty) * TS + 8; key = 'stay' + s.kind + '|' + l;
  var q = LookPieces[key] || (LookPieces[key] = looksPaint(w + 96, l, function (g) {
    var R = function (c, a, b, e, f) { g.fillStyle = c; g.fillRect(a, b, e, f); }, i, j, px;
    for (i = 0; i < S.at.length; i++) {
      for (j = 0; j < l - 4; j += 2) { px = 48 + Math.round((S.at[i][0] + S.at[i][1] * j) / 2) * 2; R(S.rope[0], px - 3, j, 7, 2); R((j >> 2) & 1 ? S.rope[1] : S.rope[2], px - 1, j, 2, 2); R(S.rope[1], px + 1, j, 2, 2); }
      px = 48 + Math.round((S.at[i][0] + S.at[i][1] * l) / 2) * 2;
      R(S.ring[0], px - 9, l - 6, 18, 6); R(S.ring[1], px - 7, l - 4, 14, 4); R(S.ring[2], px - 7, l - 4, 8, 2);
      R(S.ring[0], px - 5, l - 14, 10, 10); R(S.ring[2], px - 3, l - 12, 6, 6); R(S.rope[1], px - 1, l - 10, 2, 4);
    }
  }));
  bx.drawImage(sprTinted(q, SPR.tint), x - 48, y + h - 8);
}

// A piece in front of him goes half clear while he is behind it, and comes back
// after: he never has to guess where he is.
function sceneFade(s, x, y, w, h) {
  if (LOOKS.still) return 0.8;
  var under = typeof P !== 'undefined' && P.x + P.w > x + 4 && P.x < x + w - 4 && P.y + P.h > y + 4 && P.y < y + h;
  if (s.fade === undefined) s.fade = 1;
  s.fade += ((under ? 0.4 : 1) - s.fade) * 0.18;
  return s.fade > 0.99 ? 1 : s.fade;
}

function drawSceneSet(cx, cy, want) {
  for (var i = 0; i < World.scenery.length; i++) {
    var d = SC_DEF[World.scenery[i].kind];
    if (d && want(d)) drawScenePiece(World.scenery[i], cx, cy);
  }
}

// --- lamps and windows -------------------------------------------------------

var LookHalo = Object.create(null);

// A pool of light in ten faint steps, at half size and doubled, so its edge is
// pixels like everything else. One step goes over into the next in dots, as in the
// sky: with five clean edges a lamp on a dark wall stood in a target.
var LOOK_HALO_A = [0.52, 0.373, 0.295, 0.208, 0.11, 0];      // how bright, from the middle outwards
function lookHalo(r, col) {
  var key = r + col, q = LookHalo[key];
  if (q) return q;
  var n = Math.max(2, r >> 1), w = n * 2, c = looksCanvas(w, w), x = c.getContext('2d'), rr = [], i, j, k, p = 0;
  x.fillStyle = col; x.fillRect(0, 0, 1, 1);
  var rgb = x.getImageData(0, 0, 1, 1).data, im = x.createImageData(w, w), d = im.data;
  for (k = 0; k < 6; k++) rr.push(n * Math.pow(k / 5, 1.25));
  for (j = 0; j < w; j++) for (i = 0; i < w; i++, p += 4) {
    var dx = i + 0.5 - n, dy = j + 0.5 - n, at = Math.sqrt(dx * dx + dy * dy), a;
    if (at >= n) continue;
    for (k = 0; at >= rr[k + 1]; k++);
    a = LOOK_HALO_A[k] + (LOOK_HALO_A[k + 1] - LOOK_HALO_A[k]) * (at - rr[k]) / (rr[k + 1] - rr[k]);
    a = Math.floor(a * 20 + (LOOK_BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16) / 20;
    d[p] = rgb[0]; d[p + 1] = rgb[1]; d[p + 2] = rgb[2]; d[p + 3] = Math.round(a * 255);
  }
  x.putImageData(im, 0, 0);
  return (LookHalo[key] = c);
}

function drawHalo(x, y, r, col, k) {
  if (x + r < 0 || x - r > view.w || y + r < 0 || y - r > view.h || k <= 0) return;
  var c = lookHalo(r, col), old = bx.globalAlpha;
  bx.globalCompositeOperation = 'lighter'; bx.globalAlpha = Math.min(1, k) * old;
  bx.drawImage(c, 0, 0, c.width, c.height, Math.round(x - r), Math.round(y - r), r * 2, r * 2);
  bx.globalCompositeOperation = 'source-over'; bx.globalAlpha = old;
}

// x, y: the picture's top left corner on the screen.
function sceneGlow(d, s, x, y) {
  var k = LookNow.light.glow, i, g, c = d.lit ? SPR.clips[d.lit] : null, t = looksTime(), old = bx.globalAlpha;
  if (!(k > 0)) return;
  if (c && sprHas(d.lit)) {
    bx.globalAlpha = k * old;
    bx.drawImage(SPR.sheets[c.file].img, c.x + (s.v % c.frames) * c.w, c.y + c.row * c.h, c.w, c.h, x, y, c.w, c.h);
    bx.globalAlpha = old;
  }
  for (i = 0; d.panes && i < d.panes.length; i++) {
    g = d.panes[i];
    if (g[0] !== s.v % (d.frames || 1)) continue;
    bx.globalAlpha = k * old; bx.fillStyle = '#ffc46a'; bx.fillRect(x + g[1], y + g[2], g[3], g[4]);
    bx.fillStyle = '#ffe3a0'; bx.fillRect(x + g[1], y + g[2], g[3], Math.max(1, g[4] >> 1));
    bx.globalAlpha = old;
  }
  for (i = 0; d.glows && i < d.glows.length; i++) {
    g = d.glows[i];
    if (g.v !== undefined && g.v !== s.v % (d.frames || (c ? c.frames : 1))) continue;
    var f = g.flick ? 1 - g.flick * (0.5 + 0.5 * Math.sin(t * 11 + s.tx * 3) * Math.sin(t * 7.3 + s.tx)) : 1;
    drawHalo(x + g.x, y + g.y, g.r || 48, g.c || '#ffb45e', k * f);
  }
}

// After the scenery, before anyone who moves. Pieces in front of him carry
// their own (drawScenePiece). What stands behind the ground (back) is lit
// before the ground is painted, or its windows would shine through the earth.
function drawGlows(cx, cy, back) {
  if (!(looksNow().light.glow > 0)) return;
  for (var i = 0; i < World.scenery.length; i++) {
    var s = World.scenery[i], d = SC_DEF[s.kind], w, h;
    if (d ? d.front || !d.back !== !back : back) continue;
    if (d) {
      if (!d.lit && !d.glows) continue;
      var c = d.clip && sprHas(d.clip) ? SPR.clips[d.clip] : null;
      w = c ? c.w : d.w || 64; h = c ? c.h : d.h || 64;
      sceneGlow(d, s, Math.round(s.tx * TS + (TS >> 1) - (w >> 1) - cx), Math.round(sceneTop(d, s.ty, h, s.tx) - cy));
    } else if ((d = SC_OLD_GLOW[s.kind])) sceneGlow(d, s, Math.round(s.tx * TS - cx + d.dx), Math.round(s.ty * TS - cy - d.h));
  }
}

// What shines on the scenery that was here before: measured off the sheets.
// dx is where the picture's left edge sits from the tile's.
var SC_OLD_GLOW = [];
SC_OLD_GLOW[SC_LAMP] = { dx: -8, h: 128, glows: [{ x: 24, y: 27, r: 22, c: '#ffe2a0' }, { x: 24, y: 32, r: 92, c: '#ff9c3e' }] };
SC_OLD_GLOW[SC_BUS_STOP] = { dx: -4, h: 96, glows: [{ x: 38, y: 44, r: 48, c: '#8fc0e8' }] };
SC_OLD_GLOW[SC_HUT] = { dx: 0, h: 80, glows: [{ x: 20, y: 33, r: 34 }] };
SC_OLD_GLOW[SC_SHOP] = { dx: 0, h: 128, glows: [{ x: 43, y: 88, r: 58, c: '#e88c3a' }, { x: 60, y: 24, r: 30, c: '#c87a40' }] };
SC_OLD_GLOW[SC_HOUSE] = { dx: 0, h: 216, frames: 4, panes: [   // [variant, x, y, w, h]
  [0, 74, 152, 10, 14], [0, 86, 152, 10, 14], [0, 74, 168, 10, 14], [0, 86, 168, 10, 14],
  [1, 47, 80, 4, 7], [1, 53, 80, 4, 7], [1, 47, 89, 4, 7], [1, 53, 89, 4, 7],
  [1, 24, 152, 9, 13], [1, 35, 152, 9, 13], [1, 24, 167, 9, 13], [1, 35, 167, 9, 13],
  [2, 74, 132, 5, 4], [2, 81, 132, 5, 4], [2, 74, 138, 5, 4], [2, 81, 138, 5, 4],
  [2, 24, 168, 7, 11], [2, 33, 168, 7, 11], [2, 24, 181, 7, 11], [2, 33, 181, 7, 11],
  [3, 70, 46, 5, 6], [3, 77, 46, 5, 6], [3, 70, 54, 5, 6], [3, 77, 54, 5, 6],
  [3, 20, 170, 7, 9], [3, 29, 170, 7, 9], [3, 20, 181, 7, 9], [3, 29, 181, 7, 9]],
  glows: [{ v: 0, x: 85, y: 167, r: 40 }, { v: 1, x: 34, y: 166, r: 38 }, { v: 1, x: 52, y: 88, r: 22 },
          { v: 2, x: 32, y: 180, r: 34 }, { v: 2, x: 80, y: 137, r: 20 }, { v: 3, x: 76, y: 53, r: 24 }, { v: 3, x: 28, y: 180, r: 34 }] };
SC_OLD_GLOW[SC_HOUSE2] = { dx: 0, h: 216, frames: 4, panes: [
  [0, 26, 76, 10, 15], [0, 37, 76, 9, 15], [0, 26, 92, 10, 14], [0, 37, 92, 9, 14],
  [1, 44, 50, 7, 13], [1, 52, 50, 6, 13], [1, 44, 64, 7, 12], [1, 52, 64, 6, 12],
  [1, 70, 98, 7, 13], [1, 78, 98, 6, 13], [1, 70, 112, 7, 12], [1, 78, 112, 6, 12],
  [2, 40, 142, 15, 20], [2, 56, 142, 14, 20], [2, 40, 163, 15, 19], [2, 56, 163, 14, 19],
  [3, 22, 154, 9, 13], [3, 32, 154, 8, 13], [3, 22, 168, 9, 12], [3, 32, 168, 8, 12]],
  glows: [{ v: 0, x: 36, y: 91, r: 36 }, { v: 0, x: 50, y: 178, r: 52, c: '#e88c3a' }, { v: 1, x: 51, y: 63, r: 34 },
          { v: 1, x: 77, y: 111, r: 34 }, { v: 2, x: 55, y: 162, r: 44 }, { v: 3, x: 31, y: 167, r: 36 }] };

// --- tiles, painted once -------------------------------------------------------
//
// The street does not move, so it is kept in pieces of 8 x 8 tiles and a frame
// lays down the twenty or so in view instead of a thousand tiles. Nobody has to
// say when a piece is stale: each one adds up what it was painted from (tiles,
// materials, how broken a crate is, which sheets had arrived, the light) and is
// painted again when the sum differs. Spikes are animated and stay live.

var LC_T = 8, LC_PX = LC_T * 32, LC_MAX = 48;
// And a step ahead: while the camera moves, one piece of the next row or column is painted in each picture, so that he never runs into
// three at once (a thousand little pictures, and on a phone a stumble every second).

var LookChunks = { map: Object.create(null), all: [], t: null, tick: 0, pad: null, cx: 0, cy: 0, dx: 0, dy: 0, painted: 0 };

function lookChunkSum(x0, y0, tint) {
  var h = sprArrived() + (tint ? 1 : 0), xe = Math.min(World.w, x0 + LC_T + 2), ye = Math.min(World.h, y0 + LC_T + 2);
  for (var y = Math.max(0, y0 - 2); y < ye; y++) {
    var p = y * World.w + Math.max(0, x0 - 2);
    for (var x = Math.max(0, x0 - 2); x < xe; x++, p++) {
      var v = World.t[p];
      if (v === SOLID) v += World.mat ? World.mat[p] * 8 : 0;
      else if (v === ONEWAY) v += World.pstyle ? World.pstyle[p] * 8 : 0;
      else if (v === BREAK) v += (World.bstyle ? World.bstyle[p] * 8 : 0) + World.bhp[p] * 2048;
      h = (h * 31 + v) | 0;
    }
  }
  return h;
}

// ---------------------------------------------------------------------------
// THE DOOR OF A BOSS'S ROOM falls shut behind him. On his own street it is the brick it has always been. Everywhere else it is a steel
// gate in the colours of its world, laid over tiles that are solid but not painted. c, hi, lo the steel; a, b the stripes at its foot.
// A background may bring its own as `gate`, or null for brick.
// ---------------------------------------------------------------------------
var GATES = {
  w01: { c: '#6c7c90', hi: '#a0b0bc', lo: '#2c3444', a: '#f0b840', b: '#2c3444' },
  w02: { c: '#2f7c78', hi: '#80c8b0', lo: '#1c5058', a: '#f0b840', b: '#c03c34' },
  w03: { c: '#742838', hi: '#b85c54', lo: '#481828', a: '#f0b840', b: '#2c2036' },
  w04: { c: '#566270', hi: '#9aa8b6', lo: '#363f4c', a: '#ffc83c', b: '#2a2430' },
  w05: { c: '#2f6670', hi: '#74aaa8', lo: '#1a3c4a', a: '#e87840', b: '#f0e4cc' },
  w06: { c: '#587ca4', hi: '#bcd8ee', lo: '#385274', a: '#d83c34', b: '#ffffff', snow: true },
  w07: { c: '#585274', hi: '#928eb0', lo: '#38324e', a: '#f0c058', b: '#2a2438' },
  w08: { c: '#5c4834', hi: '#947650', lo: '#3a2c22', a: '#c89848', b: '#2a2028' },
  w09: { c: '#7c86a8', hi: '#ccd6ea', lo: '#525c80', a: '#c83844', b: '#f4f0e8' },
  w10: { c: '#30448e', hi: '#6c86d0', lo: '#1c285e', a: '#b8303c', b: '#e8b84c' }
};
function gateLook() {
  var d = looksNow().def, w = d ? String(d.id).slice(0, 3) : '';
  return !d ? null : d.gate !== undefined ? d.gate : GATES[w] || null;
}
function gateAt(tx, ty) {
  var a = World.arena;
  return !!a && a.sealed && tx === a.gateTx && ty >= a.gateTop && ty <= a.gateBot && !!gateLook();
}
function drawGate(cx, cy) {
  var a = World.arena, G, k, x, y, h;
  if (!a || !(a.gateT >= 0) || !(G = gateLook())) return;
  k = a.sealed ? Math.min(1, (Things.now - a.gateT) / 0.13) : 1 - (Things.now - a.gateT) / 0.45;      // down like a stone, up on its chain
  x = a.gateTx * TS - cx; y = a.gateTop * TS - cy; h = (a.gateBot - a.gateTop + 1) * TS;
  if (k <= 0 || x < -TS * 2 || x > view.w + TS || y > view.h || y + h < 0) return;
  if (a.sealed) k *= k;
  bx.save(); bx.beginPath(); bx.rect(x - 4, y, TS + 8, h); bx.clip();
  thStamp('gate|' + G.c + G.a + '|' + h, x, y - Math.round((1 - k) * h / 2) * 2, TS + 8, h, 4, 0, function (sx, sy) { gatePaint(G, sx, sy, h); });
  bx.restore();
}
function gatePaint(G, x, y, h) {
  var foot = y + h - 22, i, q, r;
  thR(TH_INK, x, y, 32, h);
  for (i = foot - 16; i > y - 16; i -= 16) {                              // the slats, counted from the foot up
    thR(G.c, x + 6, i, 20, 14); thR(G.hi, x + 6, i, 20, 2); thR(G.lo, x + 6, i + 10, 20, 4);
  }
  for (q = 0; q < 2; q++) {                                               // the rail on either side
    r = q ? x + 26 : x + 2;
    thR(G.c, r, y, 4, h); thR(q ? G.lo : G.hi, q ? r + 2 : r, y, 2, h);
    for (i = foot - 26; i > y; i -= 48) { thR(TH_INK, r, i, 4, 6); thR(G.hi, r, i, 4, 2); }
  }
  // the badge: an envelope, so it is his own Post Office that shuts him in
  i = foot - 58;
  thR(TH_INK, x + 4, i, 24, 20); thR(G.b, x + 6, i + 2, 20, 16); thR('#fff6e0', x + 8, i + 4, 16, 12);
  for (q = 0; q < 4; q++) { thR(G.a, x + 8 + q * 2, i + 4 + q * 2, 2, 2); thR(G.a, x + 22 - q * 2, i + 4 + q * 2, 2, 2); }
  // the foot, striped
  thR(TH_INK, x - 2, foot, 36, 22); thR(G.hi, x, foot + 2, 32, 2);
  for (r = 0; r < 7; r++) for (q = 0; q < 16; q++) thR(((q + r) >> 2) & 1 ? G.a : G.b, x + q * 2, foot + 4 + r * 2, 2, 2);
  thR(G.lo, x, foot + 18, 32, 2);
  if (G.snow) {
    thR('#ffffff', x - 2, foot - 4, 36, 4); thR('#cfe6f5', x - 2, foot, 36, 2); thR('#ffffff', x + 4, foot - 6, 12, 2); thR('#ffffff', x + 20, foot - 6, 8, 2);
    thR('#ffffff', x + 4, i - 2, 24, 4); thR('#cfe6f5', x + 4, i + 2, 24, 2);
    for (q = 0; q < 5; q++) thR('#cfe6f5', x + 2 + q * 7, foot + 2, 2, 2 + (q * 5 % 3) * 2);
  }
}

// ---------------------------------------------------------------------------
// WHAT HANGS IS HELD. Ground that touches nothing, neither the floor nor an edge of the level, stands on legs: painted behind the tiles, from
// its underside down to whatever lies below, or out of the picture where nothing does. Nobody can stand on a leg and nothing stops at one.
// LEGS says what the legs of a material are; one that is not in it hangs free, as the bricks of his own street do, and as an airship should.
// surfKind({ legs: 'iron' }) says the same for a new material, and false says none. A piece of scenery that already holds the thing up
// (LEGS_HAVE) is enough: then none are added.
// ---------------------------------------------------------------------------
var LEGS = { w01_shed: 'timber', w01_depot: 'iron', w02_shopwall: 'iron', w02_parquet: 'iron', w03_platform: 'iron', w04_brickwork: 'iron', w04_plate: 'iron',
  w04_grating: 'iron', w05_deck: 'timber', w05_quay: 'timber', w06_rock: 'stone', w06_snow: 'stone', w06_ice: 'ice', w07_drystone: 'stone', w07_turf: 'stone', w07_millfloor: 'timber',
  w08_boards: 'timber', w08_flags: 'stone', w08_letters: 'timber', w10_marble: 'marble', w10_carpet: 'marble', w10_paperwork: 'marble' };
// They stand further back than what he runs on, so they take some of the colour of the air behind them.
var LEGS_AIR = { w01: '#7fa0a8', w02: '#6f9aa0', w03: '#34487c', w04: '#30385c', w05: '#35546c', w06: '#7c9cc8', w07: '#564c78', w08: '#182430', w10: '#8a94c4' };
var LEGS_HAVE = { w01_stilts: 1, w01_pole: 1, w07_mill: 1, w10_column: 1 };
// Under a roof, what touches the top edge of the level hangs from the roof. Under these skies there is no roof: it needs legs like the rest.
var LEGS_SKY = { w02_market: 1, w02_parade: 1 };
var Legs = { t: null, list: [], n: 0, sum: 0 };

function legsNow() {
  var i, s;
  if (Legs.t === World.t && (LOOKS.cache || ++Legs.n % 20)) return Legs.list;
  if (!LOOKS.cache) {                                                        // the editor: he may have moved the ground
    for (i = 0, s = World.scenery.length; i < World.t.length; i++) s = (s * 31 + (World.t[i] === SOLID ? 1 + (World.mat ? World.mat[i] : 0) : 0)) | 0;
    if (Legs.t === World.t && s === Legs.sum) return Legs.list;
    Legs.sum = s;
  }
  Legs.t = World.t; Legs.list = legsFind();
  return Legs.list;
}
function legsFind() {
  var W = World.w, H = World.h, T = World.t, M = World.mat, how = [], out = [], any = false, i, j, k, d, seen, q, a, b, c, x, y;
  if (!M) return out;
  for (i = 0; i < SURF_DEF.length; i++) if ((d = SURF_DEF[i])) how[i] = d.legs !== undefined ? d.legs : LEGS[d.id];
  for (i = 0; i < T.length && !any; i++) any = T[i] === SOLID && !!how[M[i]];
  if (!any) return out;
  seen = new Uint8Array(W * H); q = new Int32Array(W * H);
  for (i = 0; i < T.length; i++) if (T[i] === SOLID && !seen[i]) {
    a = 0; b = 1; q[0] = i; seen[i] = 1; c = { x0: W, x1: 0, y0: H, y1: 0, free: true, by: {}, low: {} };
    while (a < b) {
      j = q[a++]; x = j % W; y = (j - x) / W;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      if (!x || (!y && !LEGS_SKY[World.background]) || x === W - 1 || y === H - 1) c.free = false;
      if (c.low[x] === undefined || c.low[x] < y) c.low[x] = y;
      c.by[M[j]] = (c.by[M[j]] || 0) + 1;
      if ((x && T[j - 1] === ONEWAY) || (x < W - 1 && T[j + 1] === ONEWAY)) c.hung = true;
      if (x && T[j - 1] === SOLID && !seen[j - 1]) { seen[j - 1] = 1; q[b++] = j - 1; }
      if (x < W - 1 && T[j + 1] === SOLID && !seen[j + 1]) { seen[j + 1] = 1; q[b++] = j + 1; }
      if (y && T[j - W] === SOLID && !seen[j - W]) { seen[j - W] = 1; q[b++] = j - W; }
      if (y < H - 1 && T[j + W] === SOLID && !seen[j + W]) { seen[j + W] = 1; q[b++] = j + W; }
    }
    if (c.free) legsUnder(c, how, out);
  }
  return out;
}
// One hanging mass: how many legs, and where each begins and ends. Not up a shaft in it, where a leg would be taken for a ladder; and a leg
// that comes down on a belt stands behind the belt.
function legsUnder(c, how, out) {
  var best = 0, mat = 0, k, n, w = (c.x1 - c.x0 + 1) * TS, inset, i, x, tx, y0, y1, s, d;
  for (k in c.by) if (c.by[k] > best) { best = c.by[k]; mat = +k; }
  if (!how[mat] || (c.hung && w <= 4 * TS && how[mat] !== 'ice')) return;      // a lintel between a ledge and a door: a leg would look like a wall in the doorway. A lump of ice is no lintel
  for (i = 0; i < World.scenery.length; i++) {
    s = World.scenery[i]; d = SC_DEF[s.kind];
    if (d && LEGS_HAVE[d.id] && s.tx >= c.x0 - 1 && s.tx <= c.x1 + 1 && s.ty > c.y1) return;
  }
  for (i = 0; i < Things.n; i++) if (Things.a[i].def.id === 'pierlegs' && !Things.a[i].num.look && Things.a[i].x < (c.x1 + 1) * TS && Things.a[i].x + Things.a[i].w > c.x0 * TS && Math.abs(Things.a[i].y / TS - c.y1) < 3) return;      // the harbour's own posts
  for (i = 0; i < Things.n; i++) if (Things.a[i].def.id === 'bunch' && Things.a[i].x < (c.x1 + 1) * TS && Things.a[i].x + Things.a[i].w > c.x0 * TS && Math.abs(Things.a[i].y + Things.a[i].h - c.y0 * TS) < 4) return;      // it hangs from balloons
  inset = w >= 7 * TS ? 44 : Math.min(26, w >> 1); n = w <= 3 * TS ? 1 : Math.max(2, Math.round(w / 330) + 1);
  for (i = 0; i < n; i++) {
    x = n === 1 ? w >> 1 : Math.round((inset + (w - inset * 2) * i / (n - 1)) / 2) * 2;
    if (w >= 7 * TS) for (k = 0; k < Things.n; k++) if ((d = Things.a[k]).def.id === 'tape' && d.y + d.h > c.y1 * TS && Math.abs(c.x0 * TS + x - d.x - d.w * 0.5) < 60 && d.y < (c.y1 + 14) * TS) { x += x > w >> 1 ? -76 : 76; break; }      // not behind a barrier of red tape: the two would grow into each other
    tx = c.x0 + Math.min(c.x1 - c.x0, x >> 5); if (c.low[tx] === undefined) continue;
    if (c.low[tx] < c.y1 - 2 && legsDeeper(c, tx, -1) && legsDeeper(c, tx, 1)) continue;
    for (y0 = y1 = c.low[tx] + 1; y1 < World.h && World.t[y1 * World.w + tx] !== SOLID;) y1++;
    if (y1 === World.h) y1 += 14;                                            // nothing down there: it goes on out of the picture
    if (y1 <= y0) continue;
    s = { how: how[mat], d: SURF_DEF[mat], x: c.x0 * TS + x, y: y0 * TS, h: (y1 - y0 + (legsBelt(c.x0 * TS + x, y1) ? 1 : 0)) * TS, n: out.length, wet: false };
    for (k = 0; k < Things.n; k++) if ((d = Things.a[k]).def.id === 'breakers' && s.x > d.x && s.x < d.x + d.w && d.y < s.y + s.h) { s.h = d.y + 12 - s.y; s.wet = true; }      // it goes down into black water, and nothing is seen under that
    if (s.h > 12) out.push(s);
  }
}
function legsDeeper(c, tx, d) { for (var x = tx + d; x >= c.x0 && x <= c.x1; x += d) if (c.low[x] > c.low[tx] + 2) return true; return false; }
function legsBelt(x, row) {
  for (var i = 0; i < Things.n; i++) { var t = Things.a[i]; if (t.kind === TH_BELT && t.ty === row && x + 24 > t.x && x - 24 < t.x + t.w) return true; }
  return false;
}
function legsIn(px, py, w, h) {
  for (var L = legsNow(), i = 0; i < L.length; i++) if (L[i].x + 40 > px && L[i].x - 40 < px + w && L[i].y < py + h && L[i].y + L[i].h > py) return true;
  return false;
}
function drawLegs(cx, cy, x0, y0, x1, y1) {
  for (var L = legsNow(), i = 0, l, k, p, a = y0 * TS, b = (y1 + 1) * TS; i < L.length; i++) {
    l = L[i];
    if (l.x + LEG_X < x0 * TS || l.x - LEG_X > (x1 + 1) * TS || l.y > b || l.y + l.h < a) continue;
    for (k = Math.max(0, Math.floor((a - l.y) / LEG_BIT)); k * LEG_BIT < Math.min(l.h, b - l.y); k++) if ((p = legBit(l, k))) bx.drawImage(p, l.x - cx - LEG_X, l.y - cy + k * LEG_BIT);
  }
}
function legAir(l) { return LEGS_AIR[String(l.d.id).slice(0, 3)] || '#606c80'; }

// A LEG IS PAINTED IN BITS of 256 px, counted from its top, each one once: whoever asks for whichever piece of it gets the same pixels, so
// two pieces of ground always meet. LEG_PAINT.x(g, l, h) paints rows g.a to g.b of it with g's few brushes. x is counted from its middle,
// y from its top. A colour is a number: 0 the line round it, 1 to 7 its own tones from the deep shade to the glint, from 8 on whatever
// else the material brings (rust, moss, snow, brass). Light comes from the upper left; under what it carries it stands in shadow.
var LEG_X = 40, LEG_BIT = 256, LEG_KEEP = 48, LegBits = { map: Object.create(null), all: [], list: null, tick: 0 };
function legBit(l, k) {
  var B = LegBits, key = l.n + '|' + k, q, i, h, g, im, d, p, c;
  if (B.list !== Legs.list) { B.list = Legs.list; B.map = Object.create(null); for (i = 0; i < B.all.length; i++) B.all[i].key = ''; }
  B.tick++;
  if ((q = B.map[key])) { q.at = B.tick; return q.img; }
  h = Math.min(LEG_BIT, l.h - k * LEG_BIT); if (h <= 0) return null;
  if (B.all.length < (LOOKS.cache ? LEG_KEEP : 200)) B.all.push(q = { img: looksCanvas(LEG_X * 2, LEG_BIT) });
  else { q = B.all[0]; for (i = 1; i < B.all.length; i++) if (B.all[i].at < q.at) q = B.all[i]; if (q.key) delete B.map[q.key]; }
  q.key = key; q.at = B.tick; B.map[key] = q;
  g = legBrush(k * LEG_BIT, h); l.pal = l.pal || LEG_TONES[l.how](l, legAir(l)).map(looksRgb);
  LEG_PAINT[l.how](g, l, l.h);
  c = q.img.getContext('2d'); im = c.createImageData(LEG_X * 2, LEG_BIT); d = im.data;
  for (i = 0, p = 0; i < g.d.length; i++, p += 4) if (g.d[i] !== 255) { var v = l.pal[g.d[i]]; d[p] = v[0]; d[p + 1] = v[1]; d[p + 2] = v[2]; d[p + 3] = 255; }
  c.putImageData(im, 0, 0);
  return q.img;
}
function legBrush(a, h) {
  var W = LEG_X * 2, d = new Uint8Array(W * h).fill(255), g = { a: a, b: a + h, d: d };
  g.r = function (x, y, w, n, c) {                                            // a box
    var x1 = Math.min(LEG_X, x + w), y1 = Math.min(a + h, y + n), i, j;
    for (x = Math.max(-LEG_X, x), j = Math.max(a, y); j < y1; j++) for (i = x; i < x1; i++) d[(j - a) * W + i + LEG_X] = c;
  };
  g.t = function (x, y, w, n, by, dots) {                                     // so many tones darker or lighter; dots: only every second pixel of it
    var x1 = Math.min(LEG_X, x + w), y1 = Math.min(a + h, y + n), i, j, p;
    for (x = Math.max(-LEG_X, x), j = Math.max(a, y); j < y1; j++) for (i = x; i < x1; i++) { p = (j - a) * W + i + LEG_X; if (d[p] && d[p] < 8 && !(dots && i + j & 1)) d[p] = Math.max(1, Math.min(7, d[p] + by)); }
  };
  g.sees = function (y, n) { return y < a + h && y + n > a; };
  g.shadow = function (y, w) { g.t(-w, y, w * 2, 5, -2); g.t(-w, y + 5, w * 2, 4, -1); g.t(-w, y + 9, w * 2, 6, -1, true); };      // of what lies on it
  g.bolt = function (x, y, c) { g.r(x, y, 4, 4, c === undefined ? 0 : c); g.r(x, y, 3, 3, c === undefined ? 4 : c + 2); g.r(x, y, 2, 1, c === undefined ? 7 : c + 3); g.r(x, y, 1, 2, c === undefined ? 7 : c + 3); };
  return g;
}
function legDice(l, i, s) { var h = Math.imul(l.n + 1, 374761393) ^ Math.imul(i + 7, 668265263) ^ Math.imul(s + 3, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// Eight tones out of the line, the shade, the colour and the light.
function legRamp(I, lo, c, hi) { return [I, looksMix(lo, I, 0.55), lo, looksMix(lo, c, 0.5), c, looksMix(c, hi, 0.5), hi, looksMix(hi, '#ffffff', 0.3)]; }
function legWorld(l) { return String(l.d.id).slice(0, 3); }
var LEG_TONES = {
  iron: function (l, A) {
    var G = gateLook() || GATES.w04;
    return legRamp(looksMix(TH_INK, A, 0.3), looksMix(looksMix(G.lo, TH_INK, 0.35), A, 0.3), looksMix(looksMix(G.c, G.lo, 0.45), A, 0.3), looksMix(looksMix(G.hi, G.c, 0.4), A, 0.25))
      .concat([looksMix('#5c3020', A, 0.3), looksMix('#94502c', A, 0.35)]);
  },
  stone: function (l, A) {
    var S = l.d.cols || ['#b7b3a4', '#5c5c60', '#34343c'], T = l.d.id === 'w06_snow' ? ['#ffffff', '#585c74', '#38384c'] : l.d.id === 'w07_turf' ? ['#b7b3a4', '#5c5c60', '#34343c'] : S;
    return legRamp(looksMix(TH_INK, A, 0.3), looksMix(looksMix(T[2], TH_INK, 0.4), A, 0.4), looksMix(looksMix(T[1], T[2], 0.5), A, 0.4), looksMix(looksMix(T[1], T[0], 0.24), A, 0.32))
      .concat(legWorld(l) === 'w06' ? ['#8cb4d8', '#cfe6f5', '#ffffff'] : [looksMix('#2c3c2c', A, 0.25), looksMix('#4c6038', A, 0.25), looksMix('#7c8c48', A, 0.25)]);
  },
  timber: function (l, A) {
    var S = l.d.cols || ['#a87c54', '#6c4c38', '#3c2a24']; if (l.d.id === 'w08_letters') S = ['#e0b484', '#946044', '#34202a'];
    return legRamp(looksMix(TH_INK, A, 0.25), looksMix(looksMix(S[2], TH_INK, 0.35), A, 0.25), looksMix(looksMix(S[1], S[2], 0.35), A, 0.25), looksMix(looksMix(S[1], S[0], 0.3), A, 0.25))
      .concat(['#20242e', '#3c4450', '#5c6874', '#94a0a8'].map(function (c) { return looksMix(c, A, 0.25); }), legWorld(l) === 'w05' ? ['#1c4440', '#2c6c58', '#54947c'] : ['#2c4030', '#4c6c3c', '#7c9c54'], looksMix('#7c4428', A, 0.3), '#7888a4', '#d8e0ec');
  },
  marble: function (l, A) {
    return ['#34344e', '#50506a', '#6c6c84', '#888a9e', '#a4a4b4', '#bcbac0', '#d0ccc8', '#e8e2d2'].map(function (c) { return looksMix(c, A, 0.4); })
      .concat(['#3e2c18', '#6c4c18', '#987428', '#b48c36', '#d4ae58', '#f0d890'].map(function (c) { return looksMix(c, A, 0.24); }));
  },
  ice: function (l, A) { return ['#2c5c94', '#3c74ac', '#4c8cbc', '#64a4d0', '#80bce0', '#a0d4ec', '#c4e8f8', '#ecfaff'].map(function (c) { return looksMix(c, A, 0.16); }).concat(['#8cb4d8', '#cfe6f5', '#ffffff']); }
};
var LEG_PAINT = {
  // A squared post under a beam, a brace on either side let into it, and an iron shoe. Where it is long it was pieced together: a slanting
  // joint between two straps.
  timber: function (g, l, h) {
    var y, i, j, k, x, c, o, v, y0, w5 = legWorld(l) === 'w05', end = h; if (l.wet) h += 26;                // under water it has a foot too, but nobody sees it
    for (y = g.a; y < g.b; y++) {
      j = legDice(l, y >> 3, 1) < 0.12; i = Math.round(Math.sin(y * 0.031 + l.n) * 1.2);
      g.r(-10, y, 20, 1, 0); g.r(-9, y, 18, 1, 4); g.r(-9, y, 1, 1, j ? 0 : 6); g.r(-8, y, 1, 1, j ? 4 : 5); g.r(3 + i, y, 6 - i, 1, 3); g.r(6, y, 3, 1, 2); g.r(8, y, 1, 1, 1);
    }
    for (k = Math.floor(g.a / 150) - 1; k * 150 < g.b; k++) {                 // the grain runs round a knot
      y0 = k * 150 + 44 + Math.round(legDice(l, k, 2) * 80); v = -4 + Math.round(legDice(l, k, 3) * 6);
      for (y = Math.max(g.a, y0 - 75); y < Math.min(g.b, y0 + 90); y++) for (j = 0; j < 4; j++) {
        if (Math.floor((y - 44) / 150) !== k && Math.abs(y - y0) > 14) continue;
        o = [-6, -2, 1, 5][j] + Math.sin(y * 0.023 + j * 1.9 + l.n) * 1.5; i = Math.abs(y - y0); if (i < 14) o += (o >= v ? 1 : -1) * (1 - i / 14) * 3.4;
        o = Math.round(o); if (o < -7 || o > 7) continue;
        c = legDice(l, Math.floor((y + j * 9) / 19), 4 + j); if (c < 0.55) g.t(o, y, 1, 1, -1); else if (c < 0.7 && j < 3) g.t(o, y, 1, 1, 1);
      }
      if (h > 100 && y0 < h - 34 && y0 > 66) { g.r(v - 1, y0 - 4, 3, 9, 2); g.r(v - 2, y0 - 3, 5, 7, 2); g.r(v - 3, y0 - 1, 7, 3, 2); g.r(v - 1, y0 - 2, 3, 5, 4); g.r(v, y0 - 1, 1, 3, 1); g.r(v - 1, y0 - 5, 3, 1, 5); g.r(v - 3, y0 - 3, 1, 2, 5); g.r(v + 1, y0 + 5, 2, 1, 5); }
      if (legDice(l, k, 9) < 0.6) for (i = 0, y0 += 30, v = -5 + (legDice(l, k, 10) * 8 | 0), j = 22 + (legDice(l, k, 11) * 20 | 0); i < j; i++) { x = v + (i / 13 | 0); g.r(x, y0 + i, i > 5 && i < j - 9 ? 2 : 1, 1, 1); g.r(x + (i > 5 && i < j - 9 ? 2 : 1), y0 + i, 1, 1, 5); }
    }
    g.shadow(11, 10);
    for (k = 0; (y = 184 + k * 288) < h - 60; k++) if (g.sees(y - 40, 92)) {
      for (i = -24; i < 24; i++) { x = Math.round(i / 48 * 16); g.r(x, y + i, 2, 1, 0); g.t(x + 2, y + i, 1, 1, 2); }
      for (j = -1; j < 2; j += 2) { v = y + j * 26 - 5; g.r(-12, v, 24, 10, 8); g.r(-11, v + 1, 22, 8, 9); g.r(-11, v + 1, 20, 1, 11); g.r(-11, v + 2, 1, 6, 10); g.r(6, v + 2, 5, 7, 8); g.r(-11, v + 8, 17, 1, 8); g.bolt(-7, v + 3, 8); g.bolt(3, v + 3, 8); g.r(-6, v + 10, 1, 5 + k % 3 * 3, 15); g.r(4, v + 10, 1, 4, 15); g.t(-9, v + 10, 18, 2, -1); }
    }
    if (g.a < 70) {
      for (y = 9; y < 60; y++) for (j = -1; j < 2; j += 2) {                  // each ends where it is let into the post
        x = Math.round(j * (31 - (y - 9) * 0.5) - 5.5 - (j < 0 ? 1 : 0)); if (j > 0 ? x + 12 < 10 : x > -11) continue; v = 0;
        if (j > 0) { g.r(x, y, 13 - v, 1, 0); g.r(x + 1, y, 11 - v, 1, 4); g.r(x + 1, y, 1, 1, 6); g.r(x + 2, y, 1, 1, 5); if (v < 6) g.r(x + 8, y, 4 - v / 2 | 0, 1, 2); if ((y >> 3) % 3) g.t(x + 5 + (y >> 4), y, 1, 1, -1); }
        else { g.r(x + v, y, 13 - v, 1, 0); g.r(x + 1 + v, y, 11 - v, 1, 3); g.r(x + 7, y, 4, 1, 4); g.r(x + 11, y, 1, 1, 5); g.r(x + 1 + v, y, 2, 1, 2); if ((y >> 3) % 3 !== 1) g.t(x + 6 - (y >> 4), y, 1, 1, -1); }
      }
      for (y = Math.max(g.a, 32); y < Math.min(g.b, 60); y++) { g.r(-9, y, 18, 1, 4); g.r(-9, y, 1, 1, 0); g.r(-8, y, 1, 1, 6); g.r(-7, y, 1, 1, 5); g.r(4, y, 4, 1, 2); g.r(8, y, 1, 1, 0); if (y % 13 < 9) { g.r(-3, y, 1, 1, 3); g.r(1, y + 4, 1, 1, 3); } }
      g.t(-36, 10, 72, 4, -1); g.t(-36, 14, 72, 4, -1, true);
      for (j = -1; j < 2; j += 2) { g.bolt(j * 15 - 2, 39, 8); g.bolt(j * 27 - 2, 16, 8); }
      g.r(-40, 0, 80, 11, 0); g.r(-39, 0, 78, 10, 4); g.r(-39, 0, 78, 2, 2); g.r(-39, 2, 78, 1, 6); g.r(-39, 8, 78, 2, 2); g.r(-39, 3, 1, 5, 5);
      for (i = -36; i < 30; i += 9) { v = legDice(l, i + 40, 12); g.r(i + (v * 4 | 0), 4 + (v * 3 | 0), 5 + (v * 9 | 0), 1, 3); }
      g.r(33, 2, 6, 7, 3); g.r(33, 2, 1, 7, 1); g.r(35, 4, 3, 3, 2); g.r(36, 5, 1, 1, 4);      // the end of the beam, sawn across
      g.bolt(-2, 3, 8);
    }
    if (l.wet && g.sees(end - 70, 70)) {
      for (i = -9; i < 9; i++) { v = 14 + legDice(l, i, 13) * 34 | 0; g.t(i, end - 14 - v, 1, v + 14, -1); g.r(i, end - (v * 0.7 | 0), 1, v, 12 + (i < -4 ? 2 : i < 3 ? 1 : 0)); }
      for (i = 0; i < 5; i++) { x = -7 + (legDice(l, i, 17) * 13 | 0); y = end - 30 - (legDice(l, i, 18) * 22 | 0); g.r(x, y, 3, 3, 8); g.r(x, y, 2, 2, 11); }      // barnacles
      for (i = -16; i < 16; i++) {                                              // the ring the sea makes round it: ragged, thin at its ends, white only on its crest
        v = 1 + Math.round(5 * Math.sqrt(1 - i * i / 272) + (legDice(l, i >> 1, 19) - 0.5) * 4); if (v < 1) continue;
        g.r(i, end - v, 1, Math.min(v, 4), 16); if (legDice(l, i >> 2, 20) > 0.4) g.r(i, end - v, 1, 1, 17);
      }
    }
    y = h - 22;
    if (!l.wet && g.sees(y - 30, 52)) {
      if (w5) for (i = -9; i < 9; i++) { v = 5 + legDice(l, i, 13) * 13 | 0; g.t(i, y - v - 10, 1, v + 10, -1); g.r(i, y - v, 1, v, 12 + (i < -4 ? 2 : i < 3 ? 1 : 0)); }
      g.r(-13, y, 26, 18, 8); g.r(-12, y + 1, 24, 16, 9); g.r(-12, y + 1, 21, 1, 11); g.r(-12, y + 2, 2, 14, 10); g.r(5, y + 2, 7, 15, 8); g.r(6, y + 3, 2, 13, 9); g.bolt(-8, y + 5, 8); g.bolt(1, y + 5, 8); g.r(-7, y + 9, 1, 6, 15); g.r(2, y + 9, 1, 4, 15); g.r(-10, y + 14, 5, 2, 15);
      g.r(-17, y + 17, 34, 5, 8); g.r(-16, y + 18, 32, 4, 9); g.r(-16, y + 18, 27, 1, 11); g.r(8, y + 19, 8, 3, 8);
      if (legWorld(l) === 'w01') for (i = -22; i < 22; i += 2) { v = legDice(l, i, 14); if (Math.abs(i) > 8 || v > 0.7) { g.r(i, h - 2 - (v * 9 | 0), 2, 11, 12 + (v * 2.9 | 0)); g.r(i + (v > 0.5 ? 1 : -1), h - 3 - (v * 9 | 0), 1, 3, 14); } }
    }
  },
  // An upright rolled with a flange on either side; a long one is a mast of two, laced. Plates where pieces meet, rust where the rain stands.
  iron: function (g, l, h) {
    var far = h > 11 * TS, y, i, j, k, x, v, q, post = function (x, w) {       // x its left edge; w how wide
      g.r(x, g.a, w, g.b - g.a, 0); g.r(x + 1, g.a, w - 2, g.b - g.a, 4); g.r(x + 1, g.a, 1, g.b - g.a, 6); g.r(x + 2, g.a, 1, g.b - g.a, 5);
      if (w > 14) { g.r(x + 5, g.a, w - 10, g.b - g.a, 2); g.r(x + 5, g.a, 2, g.b - g.a, 1); g.r(x + w - 6, g.a, 1, g.b - g.a, 6); g.r(x + 5 + (w - 10 >> 1), g.a, 2, g.b - g.a, 3); g.r(x + 4, g.a, 1, g.b - g.a, 3); }
      g.r(x + w - 3, g.a, 2, g.b - g.a, 2);
      for (i = Math.floor(g.a / 16) * 16 + 6; i < g.b + 4; i += 16) { g.r(x + 2, i, 2, 2, 7); g.r(x + 3, i + 1, 1, 2, 1); if (w > 14) { g.r(x + w - 5, i, 2, 2, 6); g.r(x + w - 4, i + 1, 1, 2, 1); } }
    }, plate = function (x, y, w, n, s) {
      if (!g.sees(y, n + 20)) return;
      g.r(x, y, w, n, 0); g.r(x + 1, y + 1, w - 2, n - 2, 4); g.r(x + 1, y + 1, w - 2, 1, 6); g.r(x + 1, y + 2, 1, n - 4, 5); g.r(x + w - 4, y + 2, 3, n - 3, 3); g.r(x + 1, y + n - 2, w - 2, 1, 2);
      for (var u = 0, m = Math.max(2, Math.round(w / 14)), z; u < m; u++) { z = Math.round(x + 4 + u * (w - 11) / (m - 1)); g.bolt(z, y + (n >> 1) - 2); if (legDice(l, y + u, 21) < 0.55) { v = 3 + (legDice(l, y + u, 22) * 9 | 0); g.r(z + 1, y + (n >> 1) + 2, 1, v, 9); g.r(z + 2, y + (n >> 1) + 2, 1, v >> 1, 8); } }
    };
    if (far) {
      for (i = Math.floor(g.a / 64) - 1; i * 64 < g.b; i++) for (j = 0; j < 2; j++) for (k = 0; k < 56; k++) {      // two flat bars, the one behind first
        y = i * 64 + 6 + k; if (y < g.a || y >= g.b) continue; x = Math.round(j ? 10 - k * 20 / 55 : -10 + k * 20 / 55) - 2;
        g.r(x, y, 5, 1, 0); g.r(x + 1, y, 3, 1, j ? 4 : 2); if (j) g.r(x + 1, y, 1, 1, 6);
      }
      post(-23, 14); post(9, 14);
      for (i = Math.max(0, Math.floor(g.a / 64) - 1); i * 64 - 10 < g.b; i++) {
        y = i * 64; if (y > h - 24) break;
        g.bolt(-2, y + 32); if (!i) continue;
        if (i % 3) { g.r(-10, y - 4, 20, 8, 0); g.r(-10, y - 3, 20, 6, 4); g.r(-10, y - 3, 20, 1, 6); g.r(-10, y + 1, 20, 2, 2); g.t(-22, y - 6, 12, 1, 1); g.r(-22, y - 5, 12, 1, 0); g.r(-22, y + 4, 12, 1, 0); g.r(10, y - 5, 12, 1, 0); g.r(10, y + 4, 12, 1, 0); g.bolt(-18, y - 2); g.bolt(14, y - 2); }
        else plate(-27, y - 8, 54, 16);
      }
    } else {
      post(-10, 20);
      for (y = 96; y < h - 50; y += 96) { g.r(-10, y + 14, 20, 2, 1); plate(-14, y, 28, 14); }
    }
    q = far ? 24 : 10; g.shadow(9, q);
    if (g.a < 60) {
      if (!far) for (y = 8; y < 52; y++) for (j = -1; j < 2; j += 2) {        // a bent bar on either side, and the plate in the corner
        k = (y - 8) / 44; x = Math.round(j * (32 - 23 * Math.sin(k * 1.57)) - 3); v = j < 0 ? x + 4 : 8; q = j < 0 ? -10 - v : x - v;
        if (y < 30 && q > 0) { g.r(v, y, q, 1, 2); if (j > 0) g.r(v, y, 2, 1, 1); }
        g.r(x, y, 6, 1, 0); g.r(x + 1, y, 4, 1, 4); g.r(x + 1, y, 1, 1, j > 0 ? 7 : 5); g.r(x + 4, y, 1, 1, 2);
      }
      if (!far) for (j = -1; j < 2; j += 2) { g.bolt(j * 15 - 2, 14); }
      g.r(-36, 0, 72, 10, 0); g.r(-35, 0, 70, 9, 4); g.r(-35, 0, 70, 2, 2); g.r(-35, 2, 70, 1, 6); g.r(-35, 3, 1, 5, 5); g.r(-35, 7, 70, 2, 2); g.r(30, 3, 5, 5, 3);
      for (i = -30; i < 32; i += 14) { g.r(i, 4, 2, 2, 7); g.r(i + 1, 5, 2, 1, 1); g.r(i + 1, 6, 1, 1, 1); }
    }
    y = h - 12; q = far ? 24 : 10;
    if (g.sees(y - 22, 34)) {
      if (!far) for (i = 0; i < 18; i++) { v = i * 0.72 | 0; g.r(-11 - v, y - 18 + i, v + 1, 1, 3); g.r(-11 - v, y - 18 + i, 1, 1, 6); g.r(-12 - v, y - 18 + i, 1, 1, 0); g.r(10, y - 18 + i, v + 1, 1, 2); g.r(11 + v, y - 18 + i, 1, 1, 0); }
      g.t(-q, y - 6, q * 2, 6, -1, true); v = q + 16;
      g.r(-v, y, v * 2, 12, 0); g.r(1 - v, y + 1, v * 2 - 2, 5, 4); g.r(1 - v, y + 1, v * 2 - 2, 1, 6); g.r(1 - v, y + 4, v * 2 - 2, 2, 2);
      g.r(1 - v, y + 7, v * 2 - 2, 5, 3); g.r(1 - v, y + 7, v * 2 - 6, 1, 5); g.r(v - 9, y + 8, 8, 4, 2); for (i = 0; i < 7; i++) g.r(1 - v + (legDice(l, i, 23) * (v * 2 - 6) | 0), y + 9 + i % 3, 2, 1, i & 1 ? 2 : 4);
      for (j = -1; j < 2; j += 2) { x = j * (v - 6) - 2; g.r(x, y - 4, 5, 5, 0); g.r(x + 1, y - 3, 3, 3, 4); g.r(x + 1, y - 3, 2, 1, 7); g.r(x + 1, y + 2, 1, 4, 9); g.r(x + 2, y + 2, 1, 3, 8); }
    }
  },
  // Courses of cut stone, none as high as the next, some with a chipped corner; the head steps out under what it carries, the foot stands in
  // the ground. On the hills moss sits on the ledges, in the mountains snow.
  stone: function (g, l, h) {
    var big = h > 11 * TS ? 9 : 0, snow = legWorld(l) === 'w06', L = l.rows, y, i, j, n, w, x, x1, c, v, m, b, a, e;
    if (!L) for (L = l.rows = [], y = 0, i = 0; y < h; i++) {
      n = i < 2 ? 12 : 13 + (legDice(l, i, 31) * 10 | 0); if (h - y - n < 12) n = h - y; else if (h - y - n < 26 && n > 15) n = h - y - 14;
      w = 16 + big + (legDice(l, i, 32) * 3 | 0) + (i === 0 ? 9 : i === 1 ? 5 : 0); if (y + n >= h) w = 23 + big; else if (h - y - n < 16) w = 19 + big;
      if (i > 4 && i % 9 === 5 && h - y > 90) { w = 21 + big; n = 11; }        // a course that stands out all round
      L.push([y, n, w]); y += n;
    }
    for (i = 0; i < L.length; i++) {
      y = L[i][0]; n = L[i][1]; w = L[i][2]; if (!g.sees(y - 8, n + 24)) continue;
      g.r(-w - 1, y, w * 2 + 2, n, 0); v = i ? L[i - 1][2] : 0;
      m = w > 21 + big || legDice(l, i, 33) < 0.3 ? 3 : 2; x = -w;
      for (j = 0; j < m; j++) {
        x1 = j === m - 1 ? w : Math.round(-w + w * 2 * (j + 0.5 + (legDice(l, i, 34 + j) - 0.5) * 0.5 + (i & 1 ? 0.28 : -0.28)) / (m - (i & 1 ? 0.2 : 0.8)) + (m === 2 ? w * 0.18 : 0)); x1 = Math.min(w - (m - 1 - j) * 8, Math.max(x + 8, x1));
        b = legDice(l, i * 4 + j, 37); c = b < 0.22 ? 3 : b > 0.86 ? 5 : 4; b = x1 - x - (j < m - 1 ? 1 : 0);
        g.r(x, y, b, n - 1, c); g.r(x, y, b, 1, c + 2); g.r(x, y + 1, b - 2, 1, c + 1); g.r(x, y + 1, 1, n - 3, c + 1); g.r(x, y + n - 3, b, 2, c - 1); g.r(x + b - 2, y + 1, 2, n - 2, c - 1); g.t(x + 2, y + n - 5, b - 4, 2, -1, true);
        g.r(x, y, 1, 1, 0); g.r(x + b - 1, y, 1, 1, 0); g.r(x + b - 1, y + n - 2, 1, 1, 0); g.r(x, y + n - 2, 1, 1, 0);
        for (v = 0; v < 3; v++) { a = x + 3 + (legDice(l, i * 12 + j * 3 + v, 38) * Math.max(1, b - 8) | 0); e = y + 3 + (legDice(l, i * 12 + j * 3 + v, 39) * Math.max(1, n - 8) | 0); g.r(a, e, 2 + (v & 1), 1, c - 1); if (v === 1) g.r(a + 1, e + 1, 2, 1, c + 1); }
        if ((a = legDice(l, i * 4 + j, 40)) < 0.09 && b > 12) for (e = a < 0.045 ? 1 : -1, v = 0; v < (a % 0.03 < 0.015 ? n - 4 : n >> 1); v++) g.r(x + (b >> 1) + e * ((v * 0.5 | 0) + (v * 5 % 7 > 3 ? 1 : 0)), y + 1 + v, 1, 1, 1);                        // a crack
        if (legDice(l, i * 4 + j, 41) < 0.14) { g.r(x + b - 5, y, 5, 2, 0); g.r(x + b - 3, y + 2, 3, 2, 0); g.r(x + b - 6, y + 2, 3, 1, c + 1); }              // a corner gone
        x = x1;
      }
      g.t(w >> 1, y, w - (w >> 1), n, -1); g.t((w >> 1) - 5, y, 5, n, -1, true); g.r(w - 1, y + 2, 1, n - 5, 3);                  // the side away from the light, and what the ground throws back
      v = i ? L[i - 1][2] : w + 1;
      if (v > w) { g.t(-w, y, w * 2, 3, -2); g.t(-w, y + 3, w * 2, 3, -1, true); }                                               // under a course that stands out
    }
    g.shadow(0, 40);
    for (i = 1; i < L.length; i++) {                                         // what lies on a ledge
      y = L[i][0]; w = L[i][2]; v = L[i - 1][2]; if (w - v < 2 || !g.sees(y - 5, 24)) continue;
      if (snow) for (j = -1; j < 2; j += 2) { x = j < 0 ? -w - 1 : v - 1; b = w - v + 2; g.r(x, y - 2, b, 3, 10); g.r(x + 1, y - 3, b - 2, 1, 10); g.r(x, y + 1, b, 1, 9); if (b > 4) { g.r(x + 1, y + 2, 2, 3, 9); g.r(x + 1, y + 5, 1, 2, 10); } }
      else for (x = -w; x < w; x++) if ((x < -v || x >= v) && legDice(l, i * 50 + (x >> 1), 42) < 0.8) { b = 1 + (legDice(l, i * 50 + x, 43) * 5 | 0); g.r(x, y - 1, 1, b + 1, 8); g.r(x, y - 1, 1, 2, x < 0 ? 10 : 9); }
    }
    if (!snow) for (i = 3; i < L.length; i++) if (legDice(l, i, 44) < 0.2) for (j = 0, x = -L[i][2] + (legDice(l, i, 45) * L[i][2] | 0), b = 7 + (legDice(l, i, 46) * 8 | 0); j < b; j++) { n = 1 + (Math.sin(j / b * 3.1) * 4 | 0) + (j * 7 % 3 === 0 ? 2 : 0); g.r(x + j, L[i][0], 1, n, 8); g.r(x + j, L[i][0], 1, Math.max(1, n - 2), j < b / 2 ? 10 : 9); }
    if (g.sees(h - 16, 16)) {
      w = 24 + big;
      if (snow) for (x = -w - 9; x < w + 9; x++) { v = Math.round((1 - Math.pow(Math.abs(x + 2) / (w + 10), 2.4)) * 7 + Math.sin(x * 0.5 + l.n) * 0.8); if (v > 0) { g.r(x, h - v, 1, v, 9); g.r(x, h - v, 1, Math.max(1, v - 3), 10); if (x > w - 6) g.r(x, h - v + 2, 1, v, 8); } }
      else if (legWorld(l) === 'w07') for (x = -w - 4; x < w + 4; x++) { v = legDice(l, x, 47) * (Math.abs(x) > w - 8 ? 11 : 5) | 0; if (v > 2 && (x & 1)) { g.r(x, h - v, 1, v, 8 + (x + v & 1)); g.r(x + 1, h - v + 2, 1, v, 8); if (v > 7) g.r(x, h - v, 1, 2, 10); } }
    }
  },
  // A smaller sister of the great columns of the house (w10-column.png): the same brass, the same flutes, the same foot, further back.
  marble: function (g, l, h) {
    var R = h > 11 * TS ? 19 : 15, N = R > 16 ? 8 : 7, A = 1.47, F = l.flute, x, y, i, j, k, v, q, e, sq = R + 9, line;
    if (!F) for (F = l.flute = [], x = -R; x < R; x++) { v = Math.asin((x + 0.5) / R); q = (v + A) / (2 * A) * N; i = Math.floor(q); F.push([v < -1.15 ? 4 : v < -0.1 ? 6 : v < 0.45 ? 5 : v < 0.95 ? 4 : 3, q - i, R * Math.cos(-A + (i + 0.5) * 2 * A / N) * 2 * A / N, v]); }
    g.r(-R - 1, g.a, 1, g.b - g.a, 1); g.r(R, g.a, 1, g.b - g.a, 0);
    for (x = -R; x < R; x++) {
      q = F[x + R]; v = q[1] * q[2]; k = q[0]; j = v < 1 ? (q[3] < 0.1 && q[3] > -0.9 ? 1 : 0) : q[1] < 0.42 ? -2 : q[1] < 0.7 ? -1 : 0;
      line = Math.max(1, Math.min(7, k + j)); g.r(x, g.a, 1, g.b - g.a, line);
      e = Math.pow(Math.abs(q[1] - 0.5) * 2, 2) * 4 | 0; g.r(x, 24, 1, 8 + e, k); g.r(x, h - 30 - e, 1, 12 + e, k);              // the flutes end round
    }
    for (k = 1; (y = 24 + k * 74) < h - 50; k++) if (g.sees(y - 12, 26)) {                                                      // the drums it is stacked from
      if (k % 4 === 0) { g.r(-R - 3, y - 6, R * 2 + 6, 13, 8); g.r(-R - 2, y - 5, R * 2 + 4, 11, 11); g.r(-R - 2, y - 5, R * 2 + 4, 1, 13); g.r(-R - 2, y - 4, R * 2, 1, 12); g.r(-R - 2, y + 3, R * 2 + 4, 3, 9); g.r(-R - 2, y - 1, R * 2 + 4, 1, 9); g.r(R - 5, y - 5, 7, 11, 9); for (x = -R + 2; x < R - 5; x += 6) { g.r(x, y, 3, 2, 12); g.r(x + 1, y + 1, 2, 1, 9); } g.t(-R, y + 7, R * 2, 3, -1); continue; }
      for (x = -R; x < R; x++) { v = y + Math.round(Math.sin((x + R) / R * 1.57) * 1.4); g.t(x, v, 1, 1, -2); if (x < R * 0.4) g.t(x, v + 1, 1, 1, 1); }
      if (legDice(l, k, 51) < 0.6) { x = -R + 4 + (legDice(l, k, 52) * R * 1.5 | 0); g.r(x, y - 1, 3, 2, 2); g.r(x + 1, y + 1, 2, 1, 1); }
    }
    for (k = 0; k * 118 < g.b; k++) if (k * 118 > g.a - 150) for (x = -R + 3 + (legDice(l, k, 53) * R | 0), y = k * 118 + 40 + (legDice(l, k, 54) * 50 | 0), i = 0; i < 34 && x < R - 2; i++) { if (y < h - 30) g.t(x, y, 1, 1, -1); if (legDice(l, k * 40 + i, 55) < 0.7) y++; else x++; }
    g.t(-R, 24, R * 2, 3, -2); g.t(-R, 27, R * 2, 5, -1); g.t(-R, 32, R * 2, 5, -1, true);
    if (g.a < 30) {
      // the head: a lid, eggs in a row, leaves, a scroll on either side
      g.r(-sq + 5, 12, sq * 2 - 10, 13, 9); g.r(-sq + 6, 13, sq * 2 - 12, 4, 10); g.r(-sq + 6, 13, sq * 2 - 20, 1, 11); g.r(-R - 1, 25, R * 2 + 2, 1, 8);
      for (x = -R + 1; x < R - 3; x += 5) { g.r(x, 18, 4, 6, 8); g.r(x, 17, 3, 5, x > R * 0.3 ? 9 : 10); g.r(x, 17, 1, 4, x > R * 0.3 ? 10 : 12); g.r(x + 1, 22, 2, 1, 9); }
      for (j = -1; j < 2; j += 2) for (y = -7; y < 8; y++) for (x = -7; x < 8; x++) {
        v = Math.sqrt(x * x + y * y); if (v > 6.6) continue; i = ((6.3 - v) / 3.2 + Math.atan2(y, x * j) / 6.283 + 4) % 1; e = (-x * 0.66 - y * 0.75) / Math.max(1, v);
        g.r(j * (sq - 6) + x - (j < 0 ? 0 : 1), 18 + y, 1, 1, v > 5.8 ? 8 : v < 1.5 ? 12 : i > 0.66 ? 8 : Math.max(9, Math.min(13, 10 + (e > 0.35 ? 2 : e > -0.3 ? 1 : 0) - (j > 0 ? 1 : 0))));
      }
      g.r(-sq - 1, 0, sq * 2 + 2, 12, 8); g.r(-sq, 0, sq * 2, 11, 10); g.r(-sq, 0, sq * 2, 2, 9); g.r(-sq, 2, sq * 2, 1, 13); g.r(-sq, 3, sq * 2, 1, 11); g.r(-sq, 5, sq * 2, 1, 9); g.r(-sq, 10, sq * 2, 1, 9);
      for (x = -sq + 3; x < sq - 4; x += 6) { g.r(x, 6, 5, 4, 8); g.r(x, 6, 4, 3, 11); g.r(x, 6, 2, 1, 13); g.r(x + 1, 9, 2, 1, 10); }
      g.r(sq - 8, 3, 8, 2, 10); g.r(sq - 2, 2, 2, 9, 9);
    }
    y = h - 19;
    if (g.sees(y - 6, 26)) {
      // the foot: two round rings on a square stone
      g.t(-R, y - 5, R * 2, 5, -1, true);
      for (j = 0; j < 2; j++) { v = R + 3 + j * 3; k = y + j * 5; q = 5 + j; g.r(-v, k, v * 2, q, 0); g.r(-v - 1, k + 1, v * 2 + 2, q - 2, 0); g.r(1 - v, k, v * 2 - 2, q - 1, 4); g.r(-v, k + 1, v * 2, q - 3, 4); g.r(2 - v, k, v + 2, 1, 6); g.r(1 - v, k + 1, v, 1, 7); g.r(1, k + 1, v >> 1, 1, 5); g.r(1 - v, k + q - 2, v * 2 - 2, 1, 2); g.r(v >> 1, k + 1, v >> 1, q - 2, 3); g.r(v - 3, k + 1, 3, q - 2, 2); }
      g.r(-sq - 1, h - 9, sq * 2 + 2, 9, 0); g.r(-sq, h - 8, sq * 2, 8, 4); g.r(-sq, h - 8, sq * 2 - 3, 1, 7); g.r(-sq, h - 7, 2, 7, 6); g.r(sq - 6, h - 7, 6, 7, 3); g.r(sq - 2, h - 7, 2, 7, 2); g.r(-sq, h - 2, sq * 2, 2, 2);
      g.r(-sq + 6 + (legDice(l, 1, 56) * sq | 0), h - 6, 9, 2, 5); for (i = 0, x = -4, v = h - 7; i < 14; i++) { g.t(x, v, 1, 1, -1); if (i % 3 === 2) v++; x++; }
      if (l.n % 3 === 1) { g.r(sq - 3, h - 9, 4, 3, 255); g.r(sq - 4, h - 7, 2, 1, 0); }
    }
  },
  // Grown together from above and from below: clear, light along the edges, deep in the middle, with the cracks and the air that froze into it.
  ice: function (g, l, h) {
    var y, w, L, x, k, i, j, v, q, e, wide = function (y) {
      var a = Math.max(0, 1 - y / 110), b = Math.max(0, 1 - (h - y) / 90), n = h > 11 * TS ? 14 : 11, t = ((y + l.n * 37) % 124) / 124;
      return Math.min(36, Math.round(n + a * a * 20 + b * b * 14 + (1 - t) * (1 - t) * 4 + Math.sin(y * 0.09 + l.n) * 0.7));
    };
    for (y = g.a; y < g.b; y++) {
      w = wide(y); L = Math.round(Math.sin(y * 0.021 + l.n) * 2.4 * Math.min(1, y / 60, (h - y) / 60)); e = Math.round(Math.sin(y * 0.055 + l.n * 2) * 1.6);
      g.r(L - w - 1, y, w * 2 + 2, 1, 0); g.r(L - w, y, w * 2, 1, 4);
      g.r(L - w, y, 2, 1, 7); g.r(L - w + 2, y, 2, 1, 6); g.r(L - w + 4, y, 2 + (e > 0 ? 1 : 0), 1, 5);
      k = L - Math.round(w * 0.42) + e; g.r(k, y, Math.round(w * 0.95), 1, 3); if (y & 1) g.r(k - 1, y, 1, 1, 3);
      k = L - Math.round(w * 0.16) + e; g.r(k, y, Math.round(w * 0.5), 1, 2); if (w > 12) g.r(k + 2, y, Math.round(w * 0.2), 1, 1);
      g.r(L + w - 5, y, 3, 1, 3); g.r(L + w - 2, y, 1, 1, 5); g.r(L + w - 1, y, 1, 1, 2);
    }
    for (k = Math.floor(g.a / 62) - 1; k * 62 < g.b; k++) {
      y = k * 62 + 18 + (legDice(l, k, 61) * 26 | 0); if (y < 14 || y > h - 40) continue; w = wide(y); e = legDice(l, k, 62); j = (e * 8 | 0) & 1 ? -1 : 1;
      for (i = 0; i < 7 + w * e; i++) { x = Math.round(j * (i - w * 0.5 + e * 5)); q = y + (i * (0.5 + e * 0.9) | 0) + (i % 5 === 4 ? 1 : 0); if (Math.abs(x) > wide(q) - 4) continue; g.r(x, q, 2, 1, i % 7 < 5 ? 6 : 7); g.t(x + 2, q + 1, 3, 1, 1); }                 // a crack that caught the light
      for (i = 0; i < 4; i++) { x = Math.round((legDice(l, k * 5 + i, 63) - 0.3) * w); q = y + 24 + (legDice(l, k * 5 + i, 64) * 24 | 0); v = 1 + (i & 1); g.r(x, q, v, v + 1, 6); g.r(x, q, 1, 1, 7); }                 // air
    }
    for (k = 0; k * 124 < g.b + 124; k++) {                                    // every so often it stood still a winter: a collar, and icicles from it
      y = k * 124 - (l.n * 37) % 124 + 124; if (y < 70 || y > h - 60 || !g.sees(y - 6, 44)) continue; w = wide(y); L = Math.round(Math.sin(y * 0.021 + l.n) * 2.4);
      for (x = -w - 2; x < w + 2; x++) { q = y + Math.round(Math.pow(Math.abs(x) / (w + 2), 4) * 4 + Math.sin(x * 0.55 + k + l.n) * 0.9); g.r(L + x, q - 2, 1, 6, 0); if (x > -w - 2 && x < w + 1) { g.r(L + x, q - 1, 1, 5, x > w * 0.3 ? 3 : 5); g.r(L + x, q - 1, 1, 1, x > w * 0.4 ? 5 : 7); g.r(L + x, q, 1, 1, x > 0 ? 4 : 6); } }
      for (x = -w; x < w - 2; x += 5) { v = 5 + (legDice(l, k * 30 + x, 65) * 15 | 0); for (i = 0; i < v; i++) { q = i < v * 0.4 ? 4 : i < v * 0.75 ? 3 : 1; if (q > 1) g.r(L + x + q, y + 3 + i, 1, 1, 1); g.r(L + x, y + 3 + i, q, 1, x > w * 0.3 ? 4 : 5); g.r(L + x, y + 3 + i, 1, 1, 7); } }
    }
    g.t(-38, 0, 76, 4, -2); g.t(-38, 4, 76, 4, -1); g.t(-38, 8, 76, 5, -1, true);
    if (g.sees(h - 12, 12)) for (w = wide(h) + 12, x = -w; x < w; x++) { v = Math.round((1 - Math.pow(Math.abs(x + 1) / w, 2.2)) * 9 + Math.sin(x * 0.45 + l.n)); if (v > 0) { g.r(x, h - v, 1, v, 9); g.r(x, h - v, 1, Math.max(1, v - 4), 10); if (x > w * 0.5) g.r(x, h - v + 2, 1, v, 8); } }
  }
};

// Draws the tiles x0..x1, y0..y1 from kept pieces. False: too much in view for
// that (a zoomed-out camera), so the caller draws them one by one.
function drawTilesKept(cx, cy, x0, y0, x1, y1) {
  if (!LOOKS.cache || typeof document === 'undefined') return false;
  var a = x0 >> 3, b = x1 >> 3, c = y0 >> 3, d = y1 >> 3, C = LookChunks;
  if ((b - a + 1) * (d - c + 1) > LC_MAX - 4) return false;
  if (C.t !== World.t) { C.t = World.t; for (var i = 0; i < C.all.length; i++) C.all[i].sum = null; }
  C.tick++;
  var tint = SPR.tint, was, q, gx, gy;
  for (gy = c; gy <= d; gy++)
    for (gx = a; gx <= b; gx++) {
      q = lookChunk(gx, gy, tint);
      if (!q.empty) bx.drawImage(q.img, gx * LC_PX - cx, gy * LC_PX - cy);
    }
  // The way the camera went last; it may stand still for a picture or two in between.
  var mx = cx - C.cx, my = cy - C.cy; C.cx = cx; C.cy = cy;
  if (Math.abs(mx) > 200 || Math.abs(my) > 200) C.dx = C.dy = 0; else { if (mx) C.dx = mx > 0 ? 1 : -1; if (my) C.dy = my > 0 ? 1 : -1; }
  was = C.painted;
  if (C.dx) for (gx = C.dx > 0 ? b + 1 : a - 1, gy = c; gy <= d && C.painted === was && gx >= 0 && gx * LC_T < World.w; gy++) lookChunk(gx, gy, tint);
  if (C.dy) for (gy = C.dy > 0 ? d + 1 : c - 1, gx = a; gx <= b && C.painted === was && gy >= 0 && gy * LC_T < World.h; gx++) lookChunk(gx, gy, tint);
  return true;
}
function lookChunk(gx, gy, tint) {
  var C = LookChunks, key = gy * 4096 + gx, q = C.map[key], sum = lookChunkSum(gx * LC_T, gy * LC_T, tint), i;
  if (!q) {
    if (C.all.length < LC_MAX) { q = { img: looksCanvas(LC_PX, LC_PX), key: -1, sum: null, tint: null, at: 0, empty: false }; C.all.push(q); }
    else { q = C.all[0]; for (i = 1; i < C.all.length; i++) if (C.all[i].at < q.at) q = C.all[i]; delete C.map[q.key]; }
    q.key = key; q.sum = null; C.map[key] = q;
  }
  q.at = C.tick;
  if (q.sum !== sum || q.tint !== tint) { lookChunkPaint(q, gx * LC_T, gy * LC_T, tint); q.sum = sum; q.tint = tint; C.painted++; }
  return q;
}

function lookChunkPaint(q, tx, ty, tint) {
  var g = q.img.getContext('2d'), old = bx, x1 = Math.min(World.w - 1, tx + LC_T - 1), any = false, x, y;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, LC_PX, LC_PX);
  for (y = ty - 1; y <= ty + LC_T && !any; y++) for (x = Math.max(0, tx - 1); x <= Math.min(World.w - 1, tx + LC_T); x++)
    if (y >= 0 && World.t[wIdx(x, Math.min(y, World.h - 1))] !== EMPTY) { any = true; break; }
  q.empty = !(any = any || legsIn(tx * TS, ty * TS, LC_PX, LC_PX));
  if (!any) return;
  bx = g; SPR.tint = null;
  try { paintTiles(tx * TS, ty * TS, tx, ty, x1, ty + LC_T - 1, 1); }
  finally { bx = old; SPR.tint = tint; }
  if (!tint) return;
  var p = LookChunks.pad || (LookChunks.pad = looksCanvas(LC_PX, LC_PX)), pg = p.getContext('2d');
  pg.clearRect(0, 0, LC_PX, LC_PX); pg.drawImage(q.img, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, LC_PX, LC_PX);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(p, 0, 0);
  g.globalCompositeOperation = 'source-over';
}

// WHERE TWO KINDS OF GROUND MEET side by side, the joint ran down to the foot of the picture along a ruler. What grew there (earth, snow, ice,
// rock, mud) bites into its neighbour in rough teeth; what was built ends in the edge its own wall has, with a little shadow beside it.
var SEAM_GREW = { w02_cobble: 1, w05_mud: 1, w06_snow: 1, w06_ice: 1, w06_rock: 1, w07_turf: 1 };
function drawTileSeams(cx, cy, x0, y0, x1, y1) {
  for (var v = Math.max(0, y0 - 1); v <= Math.min(World.h - 2, y1); v++) for (var u = Math.max(0, x0); u <= Math.min(World.w - 1, x1); u++) {
    var q = wIdx(u, v), F = SURF_DEF[World.mat[q]], G = SURF_DEF[World.mat[q + World.w]];
    if (F !== G && F && G && SEAM_GREW[F.id] && SEAM_GREW[G.id] && World.t[q] === SOLID && World.t[q + World.w] === SOLID) seamFoot(u, v, q, World.mat[q], u * TS - cx, (v + 1) * TS - cy);
  }
  for (var y = Math.max(0, y0); y <= Math.min(World.h - 1, y1); y++) for (var x = Math.max(0, x0 - 1); x <= Math.min(World.w - 2, x1); x++) {
    var i = wIdx(x, y), a = World.mat[i], b = World.mat[i + 1];
    if (a === b || World.t[i] !== SOLID || World.t[i + 1] !== SOLID) continue;
    var A = SURF_DEF[a], B = SURF_DEF[b], sx = (x + 1) * TS - cx, sy = y * TS - cy;
    if (!A || !B || !A.edge || !B.edge) continue;
    if (SEAM_GREW[A.id] && SEAM_GREW[B.id]) { seamTeeth(x, y, i, a, b, sx, sy); continue; }
    var left = SEAM_GREW[B.id] ? true : SEAM_GREW[A.id] ? false : seamTop(x, y) <= seamTop(x + 1, y), D = left ? A : B;
    if (!sprHas(D.edge)) continue;
    bx.fillStyle = '#0a0a1c';
    bx.globalAlpha = 0.2; bx.fillRect(left ? sx : sx - 10, sy, 10, TS); bx.fillRect(left ? sx : sx - 5, sy, 5, TS); bx.globalAlpha = 1;
    var c = SPR.clips[D.edge], img = sprTinted(SPR.sheets[c.file], SPR.tint);
    tileEdge(c, img, c.y + c.row * c.h, left ? 3 : 2, sx - (left ? TS : 0) - (c.w - TS >> 1), sy - (c.h - TS >> 1));
  }
}
function seamTop(x, y) { while (y > 0 && World.t[wIdx(x, y - 1)] === SOLID) y--; return y; }
// How far the joint wanders at this height (or, across, at this place along it), in steps of 2 px: a slow swing, a quicker one, a tooth here and there.
function seamWander(p, k) { var n = p >> 1, r = Math.imul((p >> 3) * 31 + k * 7, 2654435761) >>> 28; return 2 * Math.round(2.6 * Math.sin(n * 0.09 + k) + 1.5 * Math.sin(n * 0.27 + k * 2.3) + 0.7 * Math.sin(n * 0.83 + k) + (r < 3 ? 1.4 : r > 13 ? -1.4 : 0)); }
function seamTeeth(x, y, i, a, b, sx, sy) {
  for (var side = -1; side < 2; side += 2) {
    var any = false, k, o; bx.save(); bx.beginPath();
    for (k = 0; k < TS; k += 2) { o = seamWander(y * TS + k, x); if (o * side > 0) { bx.rect(o > 0 ? sx : sx + o, sy + k, Math.abs(o), 2); any = true; } }
    if (any) {
      bx.clip();
      if (side > 0) { World.mat[i + 1] = a; tilePainted(x + 1, y, SOLID, sx, sy); World.mat[i + 1] = b; }
      else { World.mat[i] = b; tilePainted(x, y, SOLID, sx - TS, sy); World.mat[i] = a; }
    }
    bx.restore();
  }
  bx.fillStyle = 'rgba(16,14,34,0.34)';                                                        // the joint itself, so that the two lie against each other
  for (k = 0; k < TS; k += 2) { o = seamWander(y * TS + k, x); bx.fillRect(sx + o - 1, sy + k, 2, 2); }
}
// Ice over earth, snow over rock: what lies on top hangs into what is under it, in low waves instead of along a ruler.
function seamFoot(x, y, i, a, sx, sy) {
  var j = i + World.w, b = World.mat[j], k, o; bx.save(); bx.beginPath();
  for (k = 0; k < TS; k += 2) bx.rect(sx + k, sy, 2, 9 + seamWander(x * TS + k, y));
  bx.clip(); World.mat[j] = a; tilePainted(x, y + 1, SOLID, sx, sy); World.mat[j] = b; bx.restore();
  for (k = 0; k < TS; k += 2) { o = 9 + seamWander(x * TS + k, y); bx.fillStyle = 'rgba(16,14,34,0.4)'; bx.fillRect(sx + k, sy + o, 2, 2); bx.fillStyle = 'rgba(16,14,34,0.18)'; bx.fillRect(sx + k, sy + o + 2, 2, 4); bx.fillRect(sx + k, sy + o - 2, 2, 2); }
}

// Over the tiles: what a registered material wears where it meets the air, and
// the dark it gathers further in. Only kinds from surfKind have either, and
// today's thirteen ask for neither.
function drawTileEdges(cx, cy, x0, y0, x1, y1) {
  var x, y, d, deep = false, edge = false;
  if (!World.mat) return;
  for (y = Math.max(0, y0 - 1); y <= Math.min(World.h - 1, y1 + 1); y++)
    for (x = Math.max(0, x0 - 1); x <= Math.min(World.w - 1, x1 + 1); x++) {
      if (World.t[wIdx(x, y)] !== SOLID) continue;
      d = SURF_DEF[World.mat[wIdx(x, y)]];
      if (d && d.deep) deep = true;
      if (d && d.edge) edge = true;
    }
  if (edge) drawTileSeams(cx, cy, x0, y0, x1, y1);
  if (deep && (x1 - x0) * (y1 - y0) < 4200) drawTileDeep(cx, cy, x0, y0, x1, y1);
  if (!edge) return;
  for (y = Math.max(0, y0 - 1); y <= Math.min(World.h - 1, y1 + 1); y++)
    for (x = Math.max(0, x0 - 1); x <= Math.min(World.w - 1, x1 + 1); x++) {
      if (World.t[wIdx(x, y)] !== SOLID) continue;
      d = SURF_DEF[World.mat[wIdx(x, y)]];
      if (!d || !d.edge || !sprHas(d.edge)) continue;
      var c = SPR.clips[d.edge], img = sprTinted(SPR.sheets[c.file], SPR.tint), sy = c.y + c.row * c.h;
      var T = !solidAt(x, y - 1), B = !solidAt(x, y + 1) && y < World.h - 1, L = !solidAt(x - 1, y) && !slopeBeside(x, y, -1), R = !solidAt(x + 1, y) && !slopeBeside(x, y, 1);
      var up = T && (L || R) ? slopeOver(x, y) : 0;          // a step under a slope: no corner of it sticks out of the hill
      if (up > 0) L = T = false; else if (up < 0) R = T = false;
      var px = x * TS - cx - (c.w - TS >> 1), py = y * TS - cy - (c.h - TS >> 1);
      if (B) tileEdge(c, img, sy, 4, px, py);
      if (T) tileEdge(c, img, sy, 7, px, py);
      if (L) tileEdge(c, img, sy, T ? 0 : 2, px, py);
      if (R) tileEdge(c, img, sy, T ? 1 : 3, px, py);
      if (B && L) tileEdge(c, img, sy, 5, px, py);
      if (B && R) tileEdge(c, img, sy, 6, px, py);
    }
}
// Does a slope stand against this side of the tile, as high as the tile is? Then it is not where the wall ends, and no edge runs down inside the hill.
function slopeBeside(tx, ty, side) {
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i], x = tx * TS + (side > 0 ? TS : 0);
    if (t.kind !== TH_SLOPE || (side > 0 ? t.x : t.x + t.w) !== x || t.y + t.h <= ty * TS) continue;
    if ((side > 0) === (t.num.dir < 0) && t.y <= ty * TS) return true;
  }
  return false;
}
// The way the slope goes up in whose box this tile lies (1 right, -1 left), or 0.
function slopeOver(tx, ty) {
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.kind === TH_SLOPE && tx >= t.tx && tx < t.tx + t.w / TS && ty >= t.ty && ty < t.ty + t.h / TS) return t.num.dir >= 0 ? 1 : -1;
  }
  return 0;
}
function tileEdge(c, img, sy, f, px, py) { if (f < c.frames) bx.drawImage(img, c.x + f * c.w, sy, c.w, c.h, px, py, c.w, c.h); }

// Ground gets darker away from the open air, in three steps with a chequered
// seam, on a 4 px grid. The distance is a two-pass sweep over a small field.
var LookDeep = { n: 0, d: null };
function drawTileDeep(cx, cy, x0, y0, x1, y1) {
  var M = 4, K = 8, bx0 = x0 - M, by0 = y0 - M, w = (x1 - x0 + 1 + M * 2) * K, h = (y1 - y0 + 1 + M * 2) * K, i, x, y, v;
  if (LookDeep.n < w * h) { LookDeep.n = w * h; LookDeep.d = new Uint8Array(w * h); }
  var D = LookDeep.d;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    var ty = by0 + (y >> 3);
    D[y * w + x] = ty >= World.h || solidAt(bx0 + (x >> 3), ty) ? 240 : 0;
  }
  // Five to a cell and seven across a corner: a near enough circle in whole numbers.
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    i = y * w + x; v = D[i];
    if (x && D[i - 1] + 5 < v) v = D[i - 1] + 5;
    if (y) {
      if (D[i - w] + 5 < v) v = D[i - w] + 5;
      if (x && D[i - w - 1] + 7 < v) v = D[i - w - 1] + 7;
      if (x < w - 1 && D[i - w + 1] + 7 < v) v = D[i - w + 1] + 7;
    }
    D[i] = v;
  }
  for (y = h - 1; y >= 0; y--) for (x = w - 1; x >= 0; x--) {
    i = y * w + x; v = D[i];
    if (x < w - 1 && D[i + 1] + 5 < v) v = D[i + 1] + 5;
    if (y < h - 1) {
      if (D[i + w] + 5 < v) v = D[i + w] + 5;
      if (x < w - 1 && D[i + w + 1] + 7 < v) v = D[i + w + 1] + 7;
      if (x && D[i + w - 1] + 7 < v) v = D[i + w - 1] + 7;
    }
    D[i] = v;
  }
  bx.fillStyle = '#0a0a1c';
  for (var step = 0; step < 3; step++) {
    var from = 45 + step * 40;
    bx.globalAlpha = 0.17;
    for (y = M * K; y < h - M * K; y++) {
      var run = -1;
      for (x = M * K; x <= w - M * K; x++) {
        var on = false;
        if (x < w - M * K) {
          v = D[y * w + x];
          if (v >= from && (v >= from + 5 || ((x + y) & 1))) {
            var wx = bx0 + (x >> 3), wy = Math.min(World.h - 1, by0 + (y >> 3)), dd = wx >= 0 && wx < World.w ? SURF_DEF[World.mat[wIdx(wx, wy)]] : null;
            on = !!(dd && dd.deep);
          }
        }
        if (on && run < 0) run = x;
        if (!on && run >= 0) { bx.fillRect(bx0 * TS + run * 4 - cx, by0 * TS + y * 4 - cy, (x - run) * 4, 4); run = -1; }
      }
    }
  }
  bx.globalAlpha = 1;
}

// --- weather ---------------------------------------------------------------------
//
// Drawn over everything but the status bar, from two or three 512 px pictures
// painted once and slid about. Nothing here is counted, moved or collided with.
//   kind  'rain' 'snow' 'mist' 'dust' 'embers'
//   n     how much, 1 is normal      wind  px per second sideways
//   c     its colour                 alpha 0 to 1

var WEATHER = {
  rain:   { kind: 'rain', n: 1, wind: -160, c: '#b8d2f0', alpha: 0.5 },
  snow:   { kind: 'snow', n: 1, wind: -18, c: '#f4f8ff', alpha: 0.9 },
  mist:   { kind: 'mist', n: 1, wind: 10, c: '#c8d4e0', alpha: 0.4 },
  dust:   { kind: 'dust', n: 1, wind: 7, c: '#ffe9bc', alpha: 0.7 },
  embers: { kind: 'embers', n: 1, wind: 14, c: '#ff9a3c', alpha: 0.9 }
};
var LOOK_TEX = 512;

function weatherOf(w) {
  if (typeof w === 'string') { if (!WEATHER[w]) looksWarn('no weather called "' + w + '"'); return WEATHER[w] || null; }
  var base = WEATHER[w.kind], k;
  if (!base) { looksWarn('no weather called "' + w.kind + '"'); return null; }
  for (k in base) if (w[k] === undefined) w[k] = base[k];
  return w;
}

// Dots or streaks scattered over a square that joins to itself on all sides.
function weatherTex(n, seed, fn) {
  return looksPaint(LOOK_TEX, LOOK_TEX, function (x) {
    var r = looksRand(seed);
    for (var i = 0; i < n; i++) {
      var px = Math.floor(r() * LOOK_TEX / 2) * 2, py = Math.floor(r() * LOOK_TEX / 2) * 2, a = r();
      for (var dx = -1; dx < 2; dx++) for (var dy = -1; dy < 2; dy++) fn(x, px + dx * LOOK_TEX, py + dy * LOOK_TEX, a);
    }
  }).img;
}

function weatherSlide(img, x, y, alpha) {
  if (alpha <= 0) return;
  var T = LOOK_TEX, x0 = -((Math.round(-x) % T + T) % T), y0 = -((Math.round(-y) % T + T) % T);
  bx.globalAlpha = alpha > 1 ? 1 : alpha;
  for (var py = y0; py < view.h; py += T) for (var px = x0; px < view.w; px += T) bx.drawImage(img, px, py);
  bx.globalAlpha = 1;
}

function drawWeather(cx, cy) {
  var d = looksNow().def;
  if (!d || !d.weather || LOOKS.still) return;
  if (!d._w) { d._w = []; var L = Array.isArray(d.weather) ? d.weather : [d.weather]; for (var i = 0; i < L.length; i++) { var o = weatherOf(L[i]); if (o) d._w.push({ o: o, tex: null }); } }
  for (i = 0; i < d._w.length; i++) {
    var kind = d._w[i].o.kind;
    bx.save(); weatherAir(cx, cy, kind === 'rain' || kind === 'snow');
    WEATHER_DRAW[kind](d._w[i], d._w[i].o, cx, cy, looksTime());
    bx.restore();
  }
}

// Where there is air: weather is not drawn over soil and walls, and what falls from the sky stops at the first
// roof under it. The row of tiles along the top of a level is its edge, not a roof.
function weatherAir(cx, cy, sky) {
  var x0 = Math.floor(cx / TS), x1 = Math.ceil((cx + view.w) / TS), y0 = Math.floor(cy / TS), y1 = Math.ceil((cy + view.h) / TS), tx, y, a;
  bx.beginPath();
  for (tx = x0; tx < x1; tx++) {
    if (tx < 0 || tx >= World.w) { bx.rect(tx * TS - cx, 0, TS, view.h); continue; }
    if (sky) {
      for (y = 0; y < 3 && tileAt(tx, y) === SOLID; y++);
      while (y < y1 && tileAt(tx, y) !== SOLID && !roomAt(tx, y)) y++;
      a = Math.min(y * TS, waterTop(tx * TS + TS / 2));      // nor does it rain in the sea, or in a thing that says so (dry)
      for (var i = 0; i < Things.n; i++) { var t = Things.a[i]; if (t.def.dry && t.x <= tx * TS && t.x + t.w > tx * TS) a = Math.min(a, t.y + 8); }
      if (a > cy) bx.rect(tx * TS - cx, 0, TS, a - cy);
      continue;
    }
    for (y = y0; y < y1; y = a + 1) {
      for (a = y; a < y1 && tileAt(tx, a) !== SOLID && !roomAt(tx, a); a++);
      if (a > y) bx.rect(tx * TS - cx, y * TS - cy, TS, (a - y) * TS);
    }
  }
  bx.clip();
}

var WEATHER_DRAW = {
  rain: function (w, o, cx, cy, t) {
    if (!w.tex) w.tex = [0, 1].map(function (k) {
      var len = k ? 11 : 7, fall = k ? 900 : 640;
      return weatherTex(Math.round((k ? 70 : 120) * o.n), 11 + k, function (x, px, py) {
        x.fillStyle = o.c;
        for (var s = 0; s < len; s++) { x.globalAlpha = 0.35 + 0.65 * s / len; x.fillRect(px + Math.round(o.wind / fall * s * 2 / 2) * 2, py + s * 2, 2, 2); }
      });
    });
    weatherSlide(w.tex[0], -cx * 0.8 + o.wind * t, -cy * 0.8 + 640 * t, o.alpha * 0.55);
    weatherSlide(w.tex[1], -cx * 1.1 + o.wind * t, -cy * 1.1 + 900 * t, o.alpha);
    rainSplash(o, cx, cy, t);
  },
  snow: function (w, o, cx, cy, t) {
    if (!w.tex) w.tex = [0, 1, 2].map(function (k) {
      return weatherTex(Math.round([110, 60, 22][k] * o.n), 21 + k, function (x, px, py) {
        x.fillStyle = o.c; var s = 2 + k * 2;
        if (k < 2) x.fillRect(px, py, s, s); else { x.fillRect(px + 2, py, 4, 8); x.fillRect(px, py + 2, 8, 4); }
      });
    });
    for (var k = 0; k < 3; k++)
      weatherSlide(w.tex[k], -cx * (0.6 + k * 0.3) + o.wind * (1 + k * 0.6) * t + Math.sin(t * (0.9 - k * 0.15) + k * 2) * (10 + k * 8), -cy * (0.6 + k * 0.3) + (34 + k * 26) * t, o.alpha * (0.6 + k * 0.2));
  },
  mist: function (w, o, cx, cy, t) {
    if (!w.tex) w.tex = [0, 1].map(function (k) {
      return looksPaint(LOOK_TEX, 160, function (x) {
        var r = looksRand(31 + k);
        x.fillStyle = o.c;
        for (var i = 0; i < 13; i++) {
          var px = r() * LOOK_TEX, py = 70 + r() * 50, rw = 60 + r() * 90, rh = 16 + r() * 22;
          for (var ring = 3; ring > 0; ring--) for (var y = -Math.floor(rh * ring / 3 / 2) * 2; y < rh * ring / 3; y += 2) {
            var hw = Math.round(rw * ring / 3 * Math.sqrt(Math.max(0, 1 - Math.pow(y / (rh * ring / 3), 2))) / 2) * 2;
            x.globalAlpha = 0.16;
            for (var c = -1; c < 2; c++) x.fillRect(Math.round(px / 2) * 2 - hw + c * LOOK_TEX, Math.round(py / 2) * 2 + y, hw * 2, 2);
          }
        }
      }).img;
    });
    var base = World.ground * TS - cy;
    for (var k = 0; k < 2; k++) {
      var T = LOOK_TEX, off = Math.round(cx * (0.8 + k * 0.45) - o.wind * (k ? -1.5 : 1) * t), x0 = -((off % T + T) % T);
      bx.globalAlpha = Math.min(1, o.alpha * o.n * (0.85 + 0.15 * Math.sin(t * 0.5 + k * 2)));
      for (var x = x0; x < view.w; x += T) bx.drawImage(w.tex[k], x, Math.round(base - 134 + k * 22));
    }
    bx.globalAlpha = 1;
  },
  dust: function (w, o, cx, cy, t) {
    if (!w.tex) w.tex = [0, 1, 2].map(function (k) {
      return weatherTex(Math.round(12 * o.n), 41 + k, function (x, px, py, a) { x.fillStyle = o.c; x.globalAlpha = 0.4 + a * 0.6; x.fillRect(px, py, a > 0.8 ? 4 : 2, a > 0.8 ? 4 : 2); });
    });
    for (var k = 0; k < 3; k++)     // three sets that catch the light in turn
      weatherSlide(w.tex[k], -cx * (0.7 + k * 0.2) + o.wind * (k - 0.5) * t + Math.sin(t * 0.4 + k * 2) * 18, -cy * (0.7 + k * 0.2) - 6 * t + Math.cos(t * 0.33 + k) * 14, o.alpha * (0.45 + 0.55 * Math.sin(t * 0.8 + k * 2.1)));
  },
  embers: function (w, o, cx, cy, t) {
    if (!w.tex) w.tex = [0, 1].map(function (k) {
      return weatherTex(Math.round((k ? 20 : 34) * o.n), 51 + k, function (x, px, py, a) {
        x.fillStyle = o.c; x.globalAlpha = 0.5; var s = k ? 4 : 2; x.fillRect(px - 2, py - 2, s + 4, s + 4);
        x.globalAlpha = 1; x.fillStyle = a > 0.5 ? '#ffe9a8' : o.c; x.fillRect(px, py, s, s);
      });
    });
    bx.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 2; k++)
      weatherSlide(w.tex[k], -cx * (0.8 + k * 0.35) + o.wind * t + Math.sin(t * 1.1 + k * 2) * 16, -cy * (0.8 + k * 0.35) - (44 + k * 34) * t, o.alpha * (0.7 + 0.3 * Math.sin(t * 5 + k * 3)));
    bx.globalCompositeOperation = 'source-over';
  }
};

// Where the rain lands: a few short splashes a second on whatever is open to
// the sky on this screen. Worked out from the clock, so nothing is stored.
function rainSplash(o, cx, cy, t) {
  var n = Math.round(9 * o.n), y0 = Math.max(0, Math.floor(cy / TS)), y1 = Math.min(World.h - 1, Math.ceil((cy + view.h) / TS));
  bx.fillStyle = o.c;
  for (var i = 0; i < n; i++) {
    var life = t * 5 + i * 0.37, gen = Math.floor(life), k = life - gen;
    if (k > 0.6) continue;
    var h = ((gen * 73856093) ^ (i * 19349663)) >>> 0, wx = cx + h % view.w, tx = Math.floor(wx / TS);
    if (tx < 0 || tx >= World.w || tileAt(tx, y0) !== EMPTY) continue;
    for (var y = y0; y <= y1; y++) if (tileAt(tx, y) !== EMPTY) {
      var sx = Math.round(wx - cx), sy = Math.round(Math.min(y * TS, waterTop(wx))) - cy, f = k < 0.2 ? 0 : k < 0.4 ? 1 : 2;
      bx.globalAlpha = o.alpha * (1 - f * 0.25);
      if (f === 0) bx.fillRect(sx - 2, sy - 2, 6, 2);
      else { bx.fillRect(sx - 4 - f * 2, sy - 2 - f * 2, 2, 2); bx.fillRect(sx + 4 + f * 2, sy - 2 - f * 2, 2, 2); if (f === 1) bx.fillRect(sx, sy - 6, 2, 2); }
      break;
    }
  }
  bx.globalAlpha = 1;
}
