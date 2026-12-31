'use strict';
// World 7, Storm Moor. What moves in this world: the WIND, and what turns, hangs
// and hoists in it.
//
//   wind      a zone the air moves in. Calm, then a warning of exactly one
//             second (grass leans, leaves stir, a whistle climbs), then the gust.
//   sail      four windmill arms round a hub, to stand on while they are level.
//   sack      a flour sack on a hoist: his weight sets it going.
//   windsock  shows the wind of the zone it stands in, for places without grass.
//
// ANYBODY MAY ASK ABOUT THE WIND, and gets no wind where there is none:
//   windAt(x, y)  fills Wind { x, y      the push now, about -1..1 each (y down)
//                              nx, ny    the way of this gust, or of the next one
//                              warn      0, or 0..1 through the warning second
//                              t }       the zone, or null
// Where zones overlap, the one later in the level's list has the word, so a
// still place inside a wind over the whole map is a small zone with power 0.

var WIND_PUSH = 380;       // px/s beside his own speed in the air at power 1: a running jump goes nearly twice as far
var WIND_FOOT = 0.16;      // how much of that reaches him with his feet on the ground (none if he crouches)
var WIND_LIFT = 310;       // px/s he is carried up by an upward wind of power 1
var WIND_WARN = 1;         // seconds, always: the one promise every level is built on
var WIND_OFF = 1.4;        // from this power an upward wind takes him off his feet, unless he crouches

var Wind = { x: 0, y: 0, nx: 0, ny: 0, warn: 0, t: null };
function windAt(x, y) {
  var w = Wind, i, t;
  w.x = w.y = w.nx = w.ny = w.warn = 0; w.t = null;
  for (i = Things.n - 1; i >= 0; i--) {
    t = Things.a[i];
    if (t.kind !== TH_WIND || x < t.x || x > t.x + t.w || y < t.y || y > t.y + t.h) continue;
    w.t = t; w.nx = t.n0; w.ny = t.n1;
    if (t.num.power > 0) { w.x = t.n0 * t.v0; w.y = t.n1 * t.v0; w.warn = t.v1; }
    return w;
  }
  return w;
}

// Somebody else decides when it blows (the Weathercock): a way, a strength, how
// long, and the warning first. windLoose gives the zone its own rhythm back.
function windDrive(t, dx, dy, power, secs, warn) {
  t.s0 = 1; t.t1 = -(warn || WIND_WARN); t.t2 = secs; t.n0 = dx; t.n1 = dy; t.pw = power; t.s1 = 0;
}
function windHush(t) { t.s0 = 1; t.t1 = 1; t.t2 = 0; }        // still until driven
function windLoose(t) { t.s0 = 0; t.t0 = 0; }

var WIND_WAY = { 1: [1, 0], '-1': [-1, 0], 2: [0, -1], '-2': [0, 1] };
var WIND_ROUND = [1, 2, -1, -2];                              // with turn 2: right, up, left, down

function windFace(t, gust) {
  var d = t.num.dir | 0, i;
  if (t.num.turn === 1 && (gust & 1)) d = -d;
  if (t.num.turn === 2) { i = WIND_ROUND.indexOf(d); d = WIND_ROUND[((i < 0 ? 0 : i) + gust) & 3]; }
  var way = WIND_WAY[d] || WIND_WAY[1];
  t.n0 = way[0]; t.n1 = way[1];
}

var TH_WIND = thingKind({
  id: 'wind', name: 'Wind', w: 24, h: 14, stretch: 'xy',
  tip: 'A place where the wind blows, on and off. Grass and leaves lean a full second before every gust. It carries him in the air, hardly at all on the ground, and letters too. With a link it only blows while the link is on.',
  props: {
    dir: { def: 1, min: -2, max: 2, step: 1, name: 'Way: 1 right, -1 left, 2 up, -2 down' },
    power: { def: 1, min: 0, max: 2, step: 0.1, name: 'Strength (0: still air)' },
    blow: { def: 2.2, min: 0.4, max: 20, step: 0.1, name: 'Blows for (s)' },
    calm: { def: 2, min: 0, max: 20, step: 0.1, name: 'Calm between (s, 0: never stops)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' },
    meet: { def: 0, min: 0, max: 40, step: 1, name: 'Still until he is this near (tiles, 0: no), then it warns at once' },
    turn: { def: 0, min: 0, max: 2, step: 1, name: 'Turns: 0 no, 1 back and forth, 2 all round' },
    whole: { def: 0, min: 0, max: 1, step: 1, name: 'Over the whole map (1: yes)' },
    grass: { def: 1, min: 0, max: 1, step: 1, name: 'Grass on its ground (0: none)' }
  },
  reset: function (t) {
    if (t.num.whole) { t.x = t.homeX = 0; t.y = t.homeY = 0; t.w = World.px; t.h = World.py; }
    var calm = t.num.calm > 0 ? Math.max(t.num.calm, WIND_WARN + 0.1) : 0;
    t.clm = calm; t.per = calm + t.num.blow; t.t0 = t.num.phase * t.per;
    t.on = !t.link; t.pw = t.num.power; t.lx = t.ly = 0; t.gust = -1; t.met = !(t.num.meet > 0);
    windFace(t, 0);
    t.s2 = 1;                                                 // the first wind in the list moves the letters for all of them
    for (var i = 0; i < t.i; i++) if (Things.a[i].kind === TH_WIND) t.s2 = 0;
    windPlant(t);
  },
  signal: function (t, on) { if (on && !t.on) t.t0 = 0; t.on = on; },
  // Back at the flag, a gust that waited for him waits again.
  respawn: function (t) { if (t.num.meet > 0) { t.met = false; t.t0 = 0; t.v0 = t.v1 = 0; } },
  step: function (t, dt) {
    if (t.s2) windTick(dt);
    var warn = 0, blows = 0, c;
    // NOBODY WAITS FOR A GUST: it stirs when he comes near, and blows by the time a runner is in it.
    if (!t.met && (windMeets(t, P) || (Duo.on && duoIn(1 - Duo.cur) && windMeets(t, Duo.a[1 - Duo.cur].P)))) { t.met = true; t.t0 = Math.max(0, t.clm - WIND_WARN); }
    if (!t.met && !t.s0) c = 0;
    else if (t.s0) {                                               // driven
      t.t1 += dt;
      if (t.t1 < 0) warn = Math.max(0.02, Math.min(1, 1 + t.t1 / WIND_WARN)); else if (t.t1 < t.t2) blows = 1;
    } else if (t.on && t.num.power > 0) {
      t.t0 += dt; t.pw = t.num.power;
      if (!t.clm) blows = 1;
      else {
        c = t.t0 % t.per;
        var g = Math.floor(t.t0 / t.per);
        if (g !== t.gust) { t.gust = g; windFace(t, g); }
        if (c >= t.clm) blows = 1; else if (c > t.clm - WIND_WARN) warn = Math.max(0.02, 1 - (t.clm - c) / WIND_WARN);
      }
    }
    t.v0 = approach(t.v0, blows * t.pw, t.pw * dt / (blows ? 0.22 : 0.35));
    t.v1 = warn;
    windNoise(t, dt, warn, blows);
    var far = (t.v0 * 640 + warn * warn * 130) * dt;
    t.lx += t.n0 * far; t.ly += t.n1 * far;
  },
  zone: function (t, dt) {
    if (windAt(P.x + P.w * 0.5, P.y + P.h * 0.5).t !== t) return;
    var x = Wind.x, up = -Wind.y, feet = P.grounded;
    var want = x * WIND_PUSH * (!feet ? 1 : P.crouch ? 0 : WIND_FOOT);
    // Never over an edge he is standing at: a gust may move him, not drop him.
    if (feet && P.ride && P.ride.kind === TH_ROOF) want = 0;   // the thatch holds his boots
    if (feet && want && !P.ride && !blockedBox(want > 0 ? P.x + P.w : P.x - 2, P.y + P.h + 2, 2, 4) && tileAt(Math.floor((want > 0 ? P.x + P.w + 1 : P.x - 1) / TS), Math.floor((P.y + P.h + 2) / TS)) !== ONEWAY) want = P.airX = 0;
    P.airX = approach(P.airX, want, (Math.abs(want) > Math.abs(P.airX) ? 2600 : 3600) * dt);
    if (up > 0.05 && (!feet || (up >= WIND_OFF && !P.crouch))) {
      if (P.vy > -WIND_LIFT * up) P.vy = Math.max(-WIND_LIFT * up, P.vy - 5400 * Math.min(1, up) * dt);
    } else if (up < -0.05 && !feet) P.vy -= up * 1500 * dt;
  },
  draw: function (t, cx, cy) { windDraw(t, cx, cy); }
});

function windMeets(t, p) { return Math.max(t.x - p.x - p.w, p.x - t.x - t.w) < t.num.meet * TS && p.y + p.h > t.y - TS * 6 && p.y < t.y + t.h + TS * 6; }

// Letters, packages, the shots that say so (opts.wind) and the light enemies.
// What is light and in another world's file is named here, not there.
var WIND_LIGHT = { drone: 0.35, pigeon: 0.5 };
function windTick(dt) {
  var i, m, s, f, k;
  for (i = 0; i < Toss.n; i++) {
    m = Toss.a[i]; windAt(m.x, m.y);
    if (Wind.x) m.vx = Math.max(-1150, Math.min(1150, m.vx + Wind.x * 950 * dt));
    if (Wind.y) m.vy += Wind.y * 1300 * dt;
  }
  for (i = 0; i < Nade.n; i++) { m = Nade.a[i]; windAt(m.x, m.y); m.vx += Wind.x * 420 * dt; m.vy += Wind.y * 500 * dt; }
  for (i = 0; i < Shots.n; i++) {
    s = Shots.a[i]; if (!s.o.wind || s.sent) continue;
    windAt(s.x, s.y); s.vx += Wind.x * s.o.wind * dt; s.vy += Wind.y * s.o.wind * dt;
  }
  for (i = 0; i < Foes.n; i++) {
    f = Foes.a[i]; if (!f.alive || !f.awake) continue;
    k = f.def.light || WIND_LIGHT[f.def.id]; if (!k) continue;
    windAt(f.x + f.w * 0.5, f.y + f.h * 0.5); if (!Wind.x) continue;
    var vx = f.vx, vy = f.vy; moveEntity(f, Wind.x * WIND_PUSH * k * dt, 0); f.vx = vx; f.vy = vy;
  }
}

// Heard from wherever in the zone he is nearest to, and only if that is close.
function windNoise(t, dt, warn, blows) {
  var x = Math.max(t.x, Math.min(t.x + t.w, P.x)), y = Math.max(t.y, Math.min(t.y + t.h, P.y));
  if (Math.abs(x - P.x) > TS * 14 || Math.abs(y - P.y) > TS * 10) return;
  if (warn && t.s1 !== 1) { t.s1 = 1; sfx('w07.warn', x, y); }
  if (blows) { if (t.s1 !== 2) { t.s1 = 2; t.vt = 0; } t.vt -= dt; if (t.vt <= 0) { t.vt = 0.8; sfx('wind', x, y); } }
  if (!warn && !blows) t.s1 = 0;
}

// --- two carriers (js/duo.js) -------------------------------------------------

// fn once for each of them who is there, as P, and back to the one whose turn it was. Alone: once.
function w7Each(fn, a, b) {
  if (!Duo.on) { fn(a, b); return; }
  for (var was = Duo.cur, k = 0; k < 2; k++) if (duoIn(k)) { duoUse(k); fn(a, b); }
  duoUse(duoStopped() ? Duo.rest : was);
}
// Is carrier k on this machine: his boots on it, or on the head of the one whose boots are?
function w7Aboard(t, k) {
  if (!duoIn(k)) return false;
  var r = Duo.a[k].P.ride || (Duo.a[k].P.mateT > 0 && duoIn(1 - k) ? Duo.a[1 - k].P.ride : null);
  return !!r && (r === t || r === t.half);
}
// It is about to set off: may it? With both on it at once; else what duoAll says. Alone, always.
function w7Go(t, dt) {
  if (Duo.on && w7Aboard(t, 0) && w7Aboard(t, 1)) { t.duoT = 0; return true; }
  return duoAll(t, dt);
}
// Every step it is under way (away: it carries him off, dir: which way it goes). WHO WAS LEFT BEHIND comes after by parcel before he is a whole picture away: the edge
// of the picture would hold the rider back for him, and the machine would go on without either. The parcel waits
// for ground to stand on; and while the machine carries him off, for the end of that: he could not get back to where it came down.
function w7Under(t, away, dir) {
  if (!Duo.on) return;
  var a = w7Aboard(t, 0), b = w7Aboard(t, 1), k = a ? 0 : 1;
  if (!a && !b) return;
  if (Duo.box.st === BOX_WAIT) Duo.box.t = Math.min(Duo.box.t, away ? 1.5 : 3.5);
  if (a !== b && away && dir && duoIn(1 - k) && (Duo.a[k].P.x - Duo.a[1 - k].P.x) * dir > duoWide() - TS * 2) { duoGone(1 - k); duoUse(k); }
}

// --- what is seen of it -----------------------------------------------------

function w7Hash(n) { n = Math.sin(n * 127.1 + 3.7) * 43758.5453; return n - Math.floor(n); }

// A tuft on every second or third column of open ground in the zone.
function windPlant(t) {
  t.tufts = [];
  if (!t.num.grass || !t.num.power) return;
  var x0 = Math.floor(t.x / TS), x1 = Math.ceil((t.x + t.w) / TS), y0 = Math.max(1, Math.floor(t.y / TS)), y1 = Math.min(World.h - 1, Math.ceil((t.y + t.h) / TS));
  for (var x = x0; x < x1 && t.tufts.length < 1400; x++) {
    if (w7Hash(x) < 0.45) continue;
    for (var y = y0; y <= y1; y++) if (tileAt(x, y) === SOLID && tileAt(x, y - 1) === EMPTY) t.tufts.push(x * TS + 6 + Math.floor(w7Hash(x + 0.5) * 20), y * TS);
  }
}

function windDraw(t, cx, cy) {
  if (!t.num.power && !t.s0) return;
  var v = t.v0, a = Math.max(Math.min(1, v), t.v1 * 0.65), side = t.n0, i, x, y;
  var tm = Things.now;
  for (i = 0; i < t.tufts.length; i += 2) {
    x = t.tufts[i] - cx; y = t.tufts[i + 1] - cy;
    if (x < -40 || x > view.w + 40 || y < -10 || y > view.h + 40) continue;
    windTuft(Math.round(x), Math.round(y), side, a, tm * (4 + 16 * a) + i, i);
  }
  if (a <= 0.01) return;
  // THE LEAVES AND THE LINES. Worked out from how far the wind has blown, so
  // they cost nothing to keep and hang in the air between two gusts of a warning.
  var W = view.w + 120, H = view.h + 80, n = Math.round(4 + 14 * a), h1, h2, sp;
  var bx0 = t.x - cx, bx1 = bx0 + t.w, by0 = t.y - cy, by1 = by0 + t.h;
  for (i = 0; i < n; i++) {
    h1 = w7Hash(i + 11); h2 = w7Hash(i + 47); sp = 0.8 + 0.5 * w7Hash(i + 90);
    x = windWrap(h1 * W + t.lx * sp - cx, W) - 60; y = windWrap(h2 * H + t.ly * sp - cy + Math.sin(tm * 3 + i) * 9, H) - 40;
    if (x < bx0 || x > bx1 || y < by0 || y > by1) continue;
    windLeaf(Math.round(x), Math.round(y), (tm * 11 + i * 3) | 0, i);
  }
  if (v < 0.15) return;
  for (i = 0; i < 9; i++) {
    h1 = w7Hash(i + 211); h2 = w7Hash(i + 347); sp = 1.7 + 0.8 * w7Hash(i + 71);
    x = windWrap(h1 * W + t.lx * sp - cx, W + 160) - 140; y = windWrap(h2 * H + t.ly * sp - cy, H + 160) - 140;
    if (x < bx0 - 40 || x > bx1 || y < by0 || y > by1) continue;
    windLine(Math.round(x), Math.round(y), t.n0, t.n1, Math.round((50 + 70 * h1) * Math.min(1.3, v)), i % 3);
  }
}
function windWrap(v, m) { v %= m; return v < 0 ? v + m : v; }

// ALL OF IT IS PAINTED (design/art/w07-machines.js: tuft, gustleaf, gust), so it takes the light of the level like the moor round it.
// The air: one of three kinds, one of four lengths, its head where the wind goes. A rising wind has a sheet of its own.
function windLine(x, y, dx, dy, len, kind) {
  var f = kind * 4 + (len < 53 ? 0 : len < 79 ? 1 : len < 105 ? 2 : 3);
  if (dx) { sprDraw(bx, 'w07.gust', f, dx > 0 ? x : x + len, y, dx < 0); return; }
  if (dy < 0) { sprDraw(bx, 'w07.gustup', f, x, y + len, false); return; }
  bx.save(); bx.translate(x, y); bx.scale(1, -1); sprDraw(bx, 'w07.gustup', f, 0, 0, false); bx.restore();
}
var WIND_LEAF = ['w07.gustleaf.0', 'w07.gustleaf.1', 'w07.gustleaf.2'], WIND_TUFT = ['w07.tuft.0', 'w07.tuft.1', 'w07.tuft.2'], WIND_TUFTUP = ['w07.tuftup.0', 'w07.tuftup.1', 'w07.tuftup.2'];
function windLeaf(x, y, f, i) { sprDraw(bx, WIND_LEAF[i % 3], f, x, y, false); }

// Three kinds of tuft. The sheet leans to the right in eight steps, each with four pictures of its sway; to the left it is turned
// over. Where the wind goes up or down it cannot lean: there it stands up and shivers, the harder the more.
function windTuft(x, y, side, a, beat, i) {
  var turn = Math.PI * 2, kind = Math.floor(w7Hash(i + 0.37) * 3), k = side ? 1 : 1.4, l;
  if (a < 0.05) { k = 0.35; l = 0; } else l = Math.max(1, Math.min(7, Math.round(a * 7)));
  var ph = Math.floor(((beat * k / turn) % 1) * 4);
  if (l && !side) sprDraw(bx, WIND_TUFTUP[kind], Math.min(3, Math.floor(a * 4)) * 4 + ph, x, y, false);
  else sprDraw(bx, WIND_TUFT[kind], l * 4 + ph, x, y, side < 0);
}

// --- windsock ---------------------------------------------------------------
var TH_WINDSOCK = thingKind({
  id: 'windsock', name: 'Windsock', w: 2, h: 3,
  tip: 'Shows which way the wind will blow and when. Its foot stands on the bottom edge of the box. It does nothing else.',
  step: function (t, dt) {
    windAt(t.x + t.w * 0.5, t.y + 20);
    var a = Math.max(Math.min(1, Math.abs(Wind.x) + Math.abs(Wind.y)), Wind.warn * 0.6);
    t.v0 += (a - t.v0) * Math.min(1, dt * 7); if (Wind.nx) t.s0 = Wind.nx; t.v1 = Wind.ny;
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x + t.w * 0.5 - cx), y = Math.round(t.y + t.h - cy), d = t.s0 || 1, i;
    if (sprHas('w07.windsock')) { sprDraw(bx, 'w07.windsock', t.v0 < 0.25 ? 0 : t.v0 < 0.75 ? 1 : 2, x, y, d < 0); return; }
    thR('#16141f', x - 4, y - 94, 8, 94); thR('#5c5c60', x - 2, y - 92, 4, 90); thR('#b7b3a4', x - 2, y - 92, 2, 90);
    thR('#16141f', x - 7, y - 98, 14, 8); thR('#f6e27a', x - 5, y - 96, 10, 4);
    var drop = 1.45 * (1 - t.v0) + 0.06 * Math.sin(Things.now * 18) * t.v0;                    // from hanging to straight out
    for (i = 0; i < 5; i++) {
      var r = 10 + i * 13, an = drop * (0.8 + i * 0.06), px = Math.round(x + d * Math.cos(an) * r), py = Math.round(y - 84 + Math.sin(an) * r), h = 22 - i * 3;
      bx.save(); bx.translate(px, py); bx.rotate(d > 0 ? an : -an);
      thR('#16141f', -8, -(h >> 1) - 2, 16, h + 4); thR(i & 1 ? '#ece0c8' : '#a84038', -7, -(h >> 1), 14, h); thR(i & 1 ? '#fffbd0' : '#d87058', -7, -(h >> 1), 14, 4);
      bx.restore();
    }
  }
});

// --- sail: windmill arms ----------------------------------------------------
// The box is the circle they sweep: half its width is the length of an arm. Of
// four arms at right angles one is always on the right between 45 degrees up and
// 45 down, and its opposite on the left: those two are the footing. A thing has
// one surface, so the left one belongs to a second, unseen entry.
//   v0 the angle in degrees, clockwise; v1 how fast it turns now
var SAIL_HALF = 24;                 // px from the middle of an arm to the edge he stands on
var TH_SAIL = thingKind({
  id: 'sail', name: 'Windmill sails', w: 16, h: 16, stretch: 'xy',
  tip: 'Four arms round a hub. He stands on the ones near level; past about thirty degrees his boots begin to slide. The box is the circle they sweep. Speed below zero turns the other way.',
  props: {
    speed: { def: 22, min: -90, max: 90, step: 2, name: 'Turns (degrees a second)' },
    windy: { def: 0, min: 0, max: 1, step: 1, name: 'Only turns in the wind, and its way (1: yes)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' },
    roll: { def: 0, min: 0, max: 12, step: 1, name: 'Comes off when he steps on it and rolls right: quarter turns (0: stays)' },
    wood: { def: 0, min: 0, max: 1, step: 1, name: 'A wooden wheel of the mill works instead of canvas (1: yes)' }
  },
  reset: function (t) {
    if (t.s1) return;                                       // the unseen half, asked in its turn
    t.arm = null; t.half = null; t.off = 0; t.offT = 0; t.gone0 = 0;
    t.v0 = t.num.phase * 90; t.v1 = t.num.windy ? 0 : t.num.speed; t.on = !t.link; t.s1 = 0;
    if (Things.n >= THING_MAX) return;
    var o = Things.a[Things.n++];
    o.kind = t.kind; o.def = t.def; o.spec = t.spec; o.num = t.num; o.link = 0; o.on = false; o.rider = false; o.arm = t; o.s1 = 1;
    t.half = o; o.half = null; o.off = o.offT = o.gone0 = 0;
    o.x = o.px = o.homeX = t.x; o.y = o.py = o.homeY = t.y; o.w = t.w; o.h = t.h; o.sf.on = false;
    o.s0 = o.s2 = o.t0 = o.t1 = o.t2 = o.n0 = o.n1 = o.v0 = o.v1 = o.v2 = 0;
  },
  signal: function (t, on) { t.on = on; },
  respawn: function (t) { if (!t.s1 && t.num.roll) sailBack(t); },
  step: function (t, dt) {
    if (t.s1) return;
    w7Under(t, t.off === 2, 1);
    if (t.num.roll > 0) { sailRoll(t, dt); return; }
    var want = t.on ? t.num.speed : 0;
    if (t.num.windy && want) { windAt(t.x + t.w * 0.5, t.y + t.h * 0.5); want = Math.abs(want) * Wind.x; }
    t.v1 = approach(t.v1, want, 40 * dt);
    var was = Math.floor(t.v0 / 45);
    t.v0 += t.v1 * dt;
    if (Math.floor(t.v0 / 45) !== was) thingSfx(t, 'w07.creak');
  },
  surface: function (t, s) {
    var m = t.arm || t, hx = t.x + t.w * 0.5, hy = t.y + t.h * 0.5, L = t.w * 0.5;
    var r = (((m.v0 + 45) % 90 + 90) % 90 - 45) * Math.PI / 180, c = Math.cos(r), n = Math.sin(r);
    var ox = hx + n * SAIL_HALF, oy = hy - c * SAIL_HALF, a = t.s1 ? -L : 0, b = t.s1 ? 0 : L;       // they meet over the hub: along a level pair he runs on
    s.x0 = ox + c * a; s.y0 = oy + n * a; s.x1 = ox + c * b; s.y1 = oy + n * b;
    s.grip = Math.abs(r) > 0.56 && !t.num.wood ? 0.3 : 1;     // the planks of a mill wheel are cleated: he rides them all the way round
    return true;
  },
  draw: function (t, cx, cy) {
    if (t.s1) return;
    var x = Math.round(t.x + t.w * 0.5 - cx), y = Math.round(t.y + t.h * 0.5 - cy), L = t.w * 0.5, k, i;
    if (x + L < -20 || x - L > view.w + 20 || y + L < -20 || y - L > view.h + 20) return;
    if (t.num.wood) { sailWheel(t, x, y, L); return; }
    for (k = 0; k < 4; k++) {
      bx.save(); bx.translate(x, y); bx.rotate((t.v0 + k * 90) * Math.PI / 180);
      if (sprHas('w07.sail')) { var c = SPR.clips['w07.sail']; bx.scale(L / c.w, 1); sprDraw(bx, 'w07.sail', 0, c.ox, c.oy - (c.h >> 1), false); bx.restore(); continue; }
      var a = Math.round(L * 0.2), w = Math.round(L) - a, h = SAIL_HALF, n = Math.max(3, Math.round(w / 34)), q = w / n;
      thR('#16141f', a - 2, -h - 1, w + 3, h * 2 + 2);
      for (i = 0; i < n; i++) {                              // cloth, with a hole or two gone out of it
        var gone = w7Hash(k * 7 + i + 0.3) < 0.24, qx = Math.round(a + i * q);
        thR(gone ? '#4b4a6b' : i & 1 ? '#c4b49c' : '#ece0c8', qx + 2, -h + 4, Math.ceil(q) - 2, h - 8);
        thR(w7Hash(k * 5 + i) < 0.2 ? '#4b4a6b' : i & 1 ? '#ece0c8' : '#c4b49c', qx + 2, 5, Math.ceil(q) - 2, h - 9);
        if (!gone) thR('#8c7c70', qx + 2, -7, Math.ceil(q) - 2, 3);
        thR('#7c5c38', qx, -h, 3, h * 2);
      }
      thR('#ac8850', a, -h, w, 5); thR('#d8b878', a, -h, w, 2); thR('#7c5c38', a, h - 5, w, 5); thR('#ac8850', a, h - 5, w, 2);
      thR('#7c5c38', a + w - 4, -h, 4, h * 2);
      thR('#16141f', 0, -7, L - 2, 14); thR('#7c5c38', 0, -5, L - 4, 10); thR('#d8b878', 0, -5, L - 4, 3); thR('#4c3828', 0, 3, L - 4, 2);
      bx.restore();
    }
    if (sprHas('w07.hub')) { sprDraw(bx, 'w07.hub', 0, x, y + 32, false); return; }
    bx.fillStyle = '#16141f'; bx.beginPath(); bx.arc(x, y, 27, 0, 7); bx.fill();
    bx.fillStyle = '#5c5c60'; bx.beginPath(); bx.arc(x, y, 24, 0, 7); bx.fill();
    bx.fillStyle = '#88867c'; bx.beginPath(); bx.arc(x - 2, y - 3, 19, 0, 7); bx.fill();
    bx.fillStyle = '#7c5c38'; bx.beginPath(); bx.arc(x, y, 14, 0, 7); bx.fill();
    bx.fillStyle = '#d8b878'; bx.beginPath(); bx.arc(x - 2, y - 2, 7, 0, 7); bx.fill();
    for (k = 0; k < 4; k++) { var an = (t.v0 + 45 + k * 90) * Math.PI / 180; thR('#16141f', Math.round(x + Math.cos(an) * 18) - 3, Math.round(y + Math.sin(an) * 18) - 3, 6, 6); }
  }
});

// Indoors: four plank arms with a flat board each, and the pegged ring that joins them, dark, because it is only a picture.
// Painted (millarm in design/art/w07-machines.js); the light stays above and to the left while the wheel turns.
function sailWheel(t, x, y, L) {
  var k, i, a, R = L * 0.62, small = L < 208 ? 1 : 0, z = R / (small ? 119 : 139);
  bx.save(); bx.translate(x, y); if (Math.abs(z - 1) > 0.005) bx.scale(z, z); sprDraw(bx, 'w07.millring', small, 0, 0, false); bx.restore();
  for (i = 0; i < 20; i++) { a = (t.v0 + i * 18) * Math.PI / 180; sprDraw(bx, 'w07.millpeg', 0, x + Math.cos(a) * (R + 10), y + Math.sin(a) * (R + 10), false); }
  for (k = 0; k < 4; k++) {
    a = (t.v0 + k * 90) * Math.PI / 180;
    bx.save(); bx.translate(x, y); bx.rotate(a); bx.scale(L / 224, 1); sprDraw(bx, 'w07.millarm', Math.cos(a) - Math.sin(a) > 0 ? 0 : 1, 0, 0, false); bx.restore();
  }
  sprDraw(bx, 'w07.hub', 0, x, y + 32, false);
}

// THE SAIL THAT COMES OFF (roll: quarter turns). It hangs still and level until he stands on it. Then it shakes for half a second
// with its bolts flying, jumps off the hub and rolls away over the land with him on it, arm after arm, through whatever hay
// stands in its road, and stops level where its quarters run out: hub half its width over the ground it began on, and
// roll * 0.785 * its width further on.   off: 0 hangs, 1 shakes, 2 rolls, 3 there.  gone0: degrees behind it.
function sailBack(t) {
  t.off = 0; t.offT = 0; t.gone0 = 0; t.v0 = t.v1 = 0; t.x = t.px = t.homeX; t.y = t.py = t.homeY;
  var o = t.half; if (o) { o.x = o.px = t.x; o.y = o.py = t.y; o.sf.on = false; } t.sf.on = false;
}
function sailRoll(t, dt) {
  var on = Duo.on ? w7Aboard(t, 0) || w7Aboard(t, 1) : t.rider || P.ride === t || (t.half && P.ride === t.half), all = t.num.roll * 90, top = Math.abs(t.num.speed), L = t.w * 0.5, hx, gy = t.homeY + t.h, i, k, q;
  if (t.off === 0) { if (on && (Duo.on || P.grounded) && w7Go(t, dt)) { t.off = 1; t.offT = 0.5; } return; }   // a runner is across in 1.2 s
  if (t.off === 1) {
    if (Math.floor(t.offT * 8) !== Math.floor((t.offT - dt) * 8)) { thingSfx(t, 'w07.creak'); fxChips(t.x + L, t.y + L, 2, '#88867c'); feelShake(0.08); }
    t.offT -= dt; t.x = t.homeX + (Math.floor(t.offT * 30) & 1 ? 2 : -2);
    if (t.offT <= 0) { t.off = 2; t.x = t.homeX; thingSfx(t, 'w07.twang'); fxChips(t.x + L, t.y + L, 12, '#7c5c38'); feelShake(0.3); }
  } else if (t.off === 2) {
    // It eases off its hub and eases to a stop; between the two it keeps one speed, so his feet can learn it.
    t.v1 = Math.min(approach(t.v1, top, top * 1.4 * dt), Math.max(9, Math.sqrt(Math.max(0, 2 * top * 1.2 * (all - t.gone0)))));
    var was = Math.floor(t.gone0 / 45);
    t.gone0 = Math.min(all, t.gone0 + t.v1 * dt); t.v0 = t.gone0;
    t.x = t.homeX + t.gone0 * Math.PI / 180 * L; hx = t.x + L;
    if (Math.floor(t.gone0 / 45) !== was) { thingSfx(t, 'w07.creak'); fxDust(hx, gy, -1, 5, '#8d6a9f'); fxDust(hx, gy, 1, 3, '#8d6a9f'); }
    for (k = -3; k <= 2; k++) for (i = 1; i <= 7; i++) {
      q = Math.floor(hx / TS) + k; var ty = Math.floor(gy / TS) - i;
      if (Math.abs(k) <= 1 + i * 0.4 && tileAt(q, ty) === BREAK) blockHit(q, ty, 99);
    }
    for (i = 0; i < Foes.n; i++) { var f = Foes.a[i]; if (f.alive && !f.def.boss && Math.abs(f.x + f.w * 0.5 - hx) < TS * 2.4 && f.y + f.h > gy - TS * 5 && f.y < gy + TS) foeHurt(f, 99, 1, 'blast'); }
    if (t.gone0 >= all) { t.off = 3; t.v1 = 0; t.offT = 0; feelShake(0.5); thingSfx(t, 'w07.bonk'); fxDust(hx, gy, 1, 8); fxDust(hx, gy, -1, 8); fxChips(hx, t.y + L, 10, '#d8b878'); if (t.link) thingSignal(t.link, true); }
  } else if (!on && P.x > t.x + t.w - TS) {                  // home: as soon as he has stepped off it, it turns again
    t.offT = 1; t.v1 = approach(t.v1, 20, 12 * dt); t.v0 += t.v1 * dt;
  }
  if (t.half) { t.half.x = t.x; t.half.y = t.y; }
}

// --- roof: the storm takes it with him on it ---------------------------------
// A cottage's thatch, lashed down until somebody stands on it. Half a second of cracking ropes, and it goes where the storm goes:
// up, across, up, across, and down, each way called a second ahead by the leaves, because it drives the wind it lies in.
//   s0 0 tied, 1 straining, 2 flying, 3 down.  s1 which leg.  v0, v1 its speed.  t0 the pause before a leg.
var TH_ROOF = thingKind({
  id: 'roof', name: 'Flying roof', w: 12, h: 3, stretch: 'x',
  tip: 'A thatched roof he can stand on. Half a second after he does the storm lifts it: up, across, up, across and down, by the numbers you give. It turns the wind zone it lies in, so give it one with a link nobody uses.',
  props: {
    up: { def: 8, min: 0, max: 60, step: 1, name: 'First up (tiles)' },
    on: { def: 30, min: 0, max: 200, step: 1, name: 'then across' },
    up2: { def: 6, min: -40, max: 60, step: 1, name: 'then up again (below zero: down)' },
    on2: { def: 30, min: 0, max: 200, step: 1, name: 'then across again' },
    down: { def: 10, min: -40, max: 80, step: 1, name: 'and down' },
    speed: { def: 250, min: 60, max: 420, step: 10, name: 'Speed (px/s)' },
    gust: { def: 1.2, min: 0, max: 2, step: 0.1, name: 'Strength of the wind on it' }
  },
  reset: function (t) { roofHome(t); t.wt = null; },
  respawn: function (t) { roofHome(t); },
  step: function (t, dt) {
    var n = t.num, legs = roofLegs(t), l;
    if (t.wt === null) { windAt(t.x + t.w * 0.5, t.y - TS); t.wt = Wind.t || 0; if (t.wt) windHush(t.wt); }
    if (t.s0 === 0) { if (t.rider && P.grounded && w7Go(t, dt)) { t.s0 = 1; t.t0 = 0.5; roofWind(t, legs[0], 0.5); } return; }      // half a second: a runner is still on it
    if (t.s0 === 3) return;
    w7Under(t, true, t.v0 > 0 ? 1 : t.v0 < 0 ? -1 : 0);
    if (t.s0 === 1) {
      if (Math.floor(t.t0 * 7) !== Math.floor((t.t0 - dt) * 7)) { thingSfx(t, 'w07.creak'); fxChips(t.x + (Math.floor(t.t0 * 7) & 1 ? 20 : t.w - 20), t.y + 60, 2, '#d8b878'); feelShake(0.08); }
      t.t0 -= dt; t.y = t.homeY - (Math.floor(t.t0 * 24) & 1 ? 2 : 0);
      if (t.t0 <= 0) { t.s0 = 2; t.s1 = 0; t.y = t.homeY; thingSfx(t, 'w07.twang'); thingSfx(t, 'w07.lift'); feelShake(0.35); fxDust(t.x, t.y + t.h, -1, 6); fxDust(t.x + t.w, t.y + t.h, 1, 6); }
      return;
    }
    var gx = t.homeX, gy = t.homeY, i;
    for (i = 0; i <= t.s1 && i < legs.length; i++) { l = legs[i]; if (l[0]) gx += l[0]; if (l[1]) gy += l[1]; }
    t.v0 = roofEase(t.v0, gx - t.x, n.speed, dt); t.v1 = roofEase(t.v1, gy - t.y, n.speed, dt);
    t.x += t.v0 * dt; t.y += t.v1 * dt;
    var left = Math.abs(gx - t.x) + Math.abs(gy - t.y);
    if (t.s1 < legs.length - 1) {
      // The next gust is called while it still coasts, so nothing stops for it.
      if (!t.s2 && left < n.speed * 0.75) { t.s2 = 1; t.t0 = 1; roofWind(t, legs[t.s1 + 1], 1); }
      if (t.s2 && (t.t0 -= dt) <= 0) { t.s1++; t.s2 = 0; }
    } else if (left < 1.5) {
      t.x = gx; t.y = gy; t.s0 = 3; t.v0 = t.v1 = 0; if (t.wt) windHush(t.wt);
      thingSfx(t, 'w07.flop'); feelShake(0.3); fxDust(t.x + 20, t.y + t.h, -1, 9); fxDust(t.x + t.w - 20, t.y + t.h, 1, 9); if (t.link) thingSignal(t.link, true);
    }
  },
  surface: function (t, s) { s.x0 = t.x + 6; s.x1 = t.x + t.w - 6; s.y0 = s.y1 = t.y; return true; },
  drawBack: function (t, cx, cy) { roofBeams(t, cx, cy); },
  draw: function (t, cx, cy) { roofDraw(t, cx, cy); }
});
function roofHome(t) { t.s0 = t.s1 = t.s2 = t.t0 = t.v0 = t.v1 = 0; t.x = t.px = t.homeX; t.y = t.py = t.homeY; t.sf.on = false; if (t.wt) windHush(t.wt); }
function roofLegs(t) { var n = t.num, a = [[0, -n.up], [n.on, 0], [0, -n.up2], [n.on2, 0], [0, n.down]], o = []; for (var i = 0; i < 5; i++) if (a[i][0] || a[i][1]) o.push([a[i][0] * TS, a[i][1] * TS]); return o; }
function roofWind(t, l, warn) { if (t.wt) windDrive(t.wt, l[0] ? (l[0] > 0 ? 1 : -1) : 0, l[1] ? (l[1] > 0 ? 1 : -1) : 0, t.num.gust * (l[1] > 0 ? 0.5 : 1), 60, warn); }
// Towards a place that many px away at no more than top, slowing for the end of it.
function roofEase(v, far, top, dt) {
  var want = Math.max(-top, Math.min(top, far * 3.2)); v = approach(v, want, 620 * dt);
  return Math.abs(v * dt) > Math.abs(far) ? far / dt : v;
}
// Painted (design/art/w07-machines.js): the sheet hangs 40 px over the box on the left and 24 on the right, and its first row is
// the line he stands on. In the wind a light runs through the straw, the stones swing out behind and straw goes with them.
function roofDraw(t, cx, cy) {
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, i, k, fly = t.s0 === 2, pull = t.s0 === 1, tm = Things.now, h, p;
  if (x > view.w + 60 || x + w < -200) return;
  if (!fly) sprStretch(bx, 'w07.roof', 0, x - 40, y + 5, w + 64, 96, 80);      // it sags onto what it lies on
  sprStretch(bx, 'w07.roof', fly || pull ? 1 + Math.floor(tm * 11) % 3 : 0, x - 40, y, w + 64, 96, 80);
  for (i = 0; i < 4; i++) {
    var rx = x + Math.round((i + 0.5) * w / 4), sw = fly ? -t.v0 * 0.05 + Math.sin(tm * 9 + i) * 3 : pull ? Math.sin(tm * 40 + i * 2) * 3 : 0, dy = fly ? Math.max(-6, t.v1 * 0.02) : pull ? 2 : 0;
    var n = 16 - Math.round(dy), gone = fly && (i & 1);
    sprDraw(bx, 'w07.roofrope', 0, rx, y, false);
    if (t.s0 === 3) { sprDraw(bx, 'w07.roofstone', i >> 1, rx + (i & 1 ? 9 : -6), y + 77, false); continue; }      // down: they lie in the grass
    for (k = 0; k < n; k += 2) { p = rx + Math.round(sw * k * k / (n * n)); thR('#4e4448', p + 1, y + 90 + k, 1, 2); thR(k & 2 ? '#c4b49c' : '#a8977f', p, y + 90 + k, 1, 2); }
    sprDraw(bx, 'w07.roofstone', gone ? 2 : i >> 1, rx + 1 + Math.round(sw), y + 88 + n, false);
  }
  if (!fly) return;
  for (i = 0; i < 12; i++) {                                    // what the storm combs out of it
    h = w7Hash(i + 0.7); p = (tm * (0.7 + 0.5 * h) + w7Hash(i + 5.1)) % 1;
    sprDraw(bx, 'w07.straw', Math.floor(tm * 13 + i), x - 12 - p * p * (90 + 110 * h) * Math.min(1, 0.3 + Math.abs(t.v0) / 300), y + 6 + 84 * w7Hash(i + 9.3) + Math.sin(p * 6 + i) * 8 + p * (t.v1 < -40 ? 50 : 14), false);
  }
}
// The rafters that came away with it: only once it is off its walls, and behind the ground it comes down on.
function roofBeams(t, cx, cy) {
  if (t.s0 < 2) return;
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy); if (x > view.w + 60 || x + t.w < -60) return;
  for (var i = 0, n = Math.max(2, Math.round(t.w / 86)); i < n; i++) sprDraw(bx, 'w07.roofbeam', (i * 3 + (i >> 2)) & 3, x + Math.round((i + 0.42 + w7Hash(i + 2.2) * 0.3) * t.w / n), y + 78, false);
}

// --- sack: a hoist ----------------------------------------------------------
var TH_SACK = thingKind({
  id: 'sack', name: 'Sack hoist', w: 2, h: 1, stretch: '',
  tip: 'A flour sack on two ropes. When he stands on it the hoist takes it so many tiles down (below zero: up). A little after he leaves, it goes back.',
  props: {
    dy: { def: -8, min: -40, max: 40, step: 1, name: 'Goes down (tiles, below zero: up)' },
    speed: { def: 170, min: 40, max: 400, step: 10, name: 'Speed (px/s)' }
  },
  step: function (t, dt) {
    if (t.rider) { t.t0 = 0.7; t.t1 += dt; } else { t.t0 -= dt; t.t1 = 0; }
    // Two carriers: down there it waits for the other one too, unless he is up already.
    if (Duo.on && t.t1 > 0.12 && !t.v0 && !t.v1 && !sackOver(t) && !w7Go(t, dt)) t.t1 = 0.12;
    w7Under(t, false, 0);
    var end = t.num.dy * TS, go = t.rider && t.t1 > 0.12 ? end : t.t0 > 0 ? t.v0 : 0, was = t.v1;
    t.v1 = approach(t.v1, go === t.v0 ? 0 : (go > t.v0 ? 1 : -1) * t.num.speed * (t.rider ? 1 : 0.7), 900 * dt);
    // It slows down for the end instead of stopping dead under his boots.
    var left = Math.abs(go - t.v0); if (left < 40) t.v1 = Math.max(-left * 7 - 8, Math.min(left * 7 + 8, t.v1));
    if (left <= Math.abs(t.v1 * dt)) { t.v0 = go; t.v1 = 0; } else t.v0 += t.v1 * dt;
    if (!was && t.v1) thingSfx(t, 'w07.creak');
    t.v2 += ((t.rider ? 5 : 0) - t.v2) * Math.min(1, dt * 16);
    t.y = t.homeY + t.v0;
  },
  respawn: function (t) { t.v0 = t.v1 = 0; t.y = t.py = t.homeY; },
  surface: function (t, s) { s.x0 = t.x + 2; s.x1 = t.x + t.w - 2; s.y0 = s.y1 = t.y + Math.round(t.v2); return true; },
  land: function (t) { thingSfx(t, 'w07.flop'); fxCloud(t.x + 10, t.y + 8, -1, 2, '#ece0c8'); fxCloud(t.x + t.w - 10, t.y + 8, 1, 2, '#ece0c8'); },
  // Painted (hoist in design/art/w07-machines.js). The ropes are laid from the sack upwards, so they run when it runs.
  drawBack: function (t, cx, cy) {
    var top = Math.round(t.homeY + Math.min(0, t.num.dy * TS) - 130 - cy), y = Math.round(t.y + t.v2 - cy), x = Math.round(t.x - cx), i, q;
    if (x > view.w + 80 || x < -140) return;
    hangRod(t.x + t.w * 0.5, top + cy - 22, cx, cy);
    bx.save(); bx.beginPath(); bx.rect(x - 20, top, t.w + 40, Math.max(0, y - top)); bx.clip();
    for (i = 0; i < 2; i++) for (q = y; q > Math.max(top, -40); q -= 32) if (q < view.h + 40) sprDraw(bx, 'w07.hoistrope', 0, x + (i ? 59 : 4), q, false);
    bx.restore();
    sprDraw(bx, 'w07.hoistbeam', Math.floor(t.v0 / 6) & 1, x + 32, top, false);
  },
  draw: function (t, cx, cy) { sprDraw(bx, 'w07.hoist', t.v2 > 2 ? 1 : 0, Math.round(t.x - cx), Math.round(t.y - cy) + Math.round(t.v2), false); }
});

// Is one of them at the other end of its ropes, or nearer to that than to this one?
function sackOver(t) {
  for (var k = 0; k < 2; k++) if (duoIn(k) && (Duo.a[k].P.y + Duo.a[k].P.h - t.homeY) / (t.num.dy * TS || 1) > 0.5) return true;
  return false;
}

if (typeof sfxAdd === 'function') {
  // The warning: a whistle in the grass that climbs for the whole second.
  sfxAdd('w07.warn', [0.8, 1.05, 0], function (t, B) { hiss('bandpass', 520, 1500, 7, 1.0, 0.22, t, B); tone('sine', 620, 1240, 0.95, 0.05, t, B); hiss('highpass', 5200, 3200, 1, 0.5, 0.05, t + 0.35, B); });
  sfxAdd('w07.creak', [0.25, 0.3, 0], function (t, B) { tone('sawtooth', 96, 142, 0.16, 0.05, t, B); tone('sawtooth', 150, 104, 0.14, 0.05, t + 0.13, B); });
  sfxAdd('w07.flop', [0.12, 0.2, 0], function (t, B) { hiss('lowpass', 900, 220, 1, 0.16, 0.28, t, B); tone('sine', 130, 70, 0.12, 0.2, t, B); });
}
