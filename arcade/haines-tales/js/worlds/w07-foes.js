'use strict';
// World 7, Storm Moor. The five enemies of this world. All of them live by the
// wind of the zone they stand in (w07-things.js) and carry on with a rhythm of
// their own where there is none, so any level may use them.
//
//   HEDGE     rolls with the gust.        Answer: outrun it, or stop and free him.
//   SHEEP     the best trampoline there is, until it goes off. Answer: count.
//   VANE      shoots the way the wind blows. Answer: read the grass.
//   KITE      dives where he stood.       Answer: step aside, or cut its string.
//   UMBRELLA  the gust carries him over.  Answer: watch where it blows; ride him.
//
// And from a distance (fire:, js/enemy.js): the hedge bowls a thistle (jump; under a low roof it comes high: lie down), the sheep lets a tuft of charged wool go at the height of his
// head (lie down), the umbrella walker parts with his fish and the kite with its key (off the mark).

// THE PICTURE FOLLOWS THE STATE. Puts a clip at exactly this place of itself
// (0 to 1) and holds it there, so a wind-up shows its frames over its own tell
// whatever sheet, frame rate or cell size is loaded.
function w7Clip(f, clip, at) {
  var c = SPR.clips[clip];
  animPlay(f.anim, clip);
  if (c) f.anim.t = Math.max(0, Math.min(0.999, at)) * c.frames / c.fps;
  f.rate = 0;
  return clip;
}
function w7Told(f) { return f.tellDur > 0 ? Math.max(0, 1 - f.tellT / f.tellDur) : 0; }
function w7Wind(f) { return windAt(f.x + f.w * 0.5, f.y + f.h * 0.5); }
// Is he on the screen with it, more or less? Nothing here starts before that.
function w7Near(f, tiles) { return Math.abs(P.x + P.w * 0.5 - f.x - f.w * 0.5) < TS * tiles && Math.abs(P.y - f.y) < TS * 11; }
// Two carriers: is x off the picture, whose edges are never far from them?
function w7Off(x) {
  var p = Duo.a[0].P, q = Duo.a[1].P;
  if (!duoIn(0)) p = q; else if (!duoIn(1)) q = p;
  return x < Math.min(p.x, q.x) - TS * 18 || x > Math.max(p.x, q.x) + TS * 18;
}
// The first ground under a point, px, or -1.
function w7Floor(x, y, tiles) {
  var tx = Math.floor(x / TS), ty = Math.floor(y / TS);
  for (var i = 0; i <= tiles; i++) { var v = tileAt(tx, ty + i); if (isBlocking(v) || v === ONEWAY) return (ty + i) * TS; }
  return -1;
}

// The ground at x: up out of the solid or down to it from y, so many tiles at most, and whatever moves there counts too. -1: none.
function w7Ground(x, y, up, down) {
  var c = Math.floor(x / TS), r = Math.floor(y / TS), i, v, s;
  if (isBlocking(tileAt(c, r))) { for (i = 1; i <= up; i++) if (!isBlocking(tileAt(c, r - i))) return (r - i + 1) * TS; return -1; }
  v = w7Floor(x, y, down); s = surfaceBelow(x, y, down * TS);
  return v < 0 || (s >= 0 && s < v) ? s : v;
}
// The wind-up is over: does it still let go? He may have run right up to it meanwhile, or left it behind the edge of the picture. Then it
// keeps what it has, and tries again in a moment. In his back it takes more room: he has to turn round first.
function w7Lets(f) {
  var x = f.x + f.w * 0.5, y = f.y + f.h * 0.5, d = P.x + P.w * 0.5 - x;
  if (Math.abs(d) > TS * (d * P.facing > 0 ? 5 : 2.5) && !(typeof Cam !== 'undefined' && view.eh && (x < Cam.x || x > Cam.x + view.w || y < Cam.y || y > Cam.y + view.h))) return true;
  f.fireT = 0.5; return false;
}
// What flies level meets him where he will be by then if he goes on as he does. Not over a pit, nor at the near edge of one: a knock there is a fall.
function w7Firm(f, speed) {
  var d = f.x + f.w * 0.5 > P.x + P.w * 0.5 ? 1 : -1, x = P.x + P.w * 0.5, t = Math.abs(f.x + f.w * 0.5 - x) / Math.max(60, speed + P.vx * d), i;
  x += P.vx * Math.min(t, 1.5);
  for (i = 0; i < 3; i++) if (w7Ground(x - d * i * TS, P.y + P.h - 6, 4, 8) < 0) { f.fireT = 0.3; return false; }
  return true;
}
// What runs along the floor has to be jumped, and for that he needs air over him: not under a low roof, nor where he is about to run under one.
function w7Jumps(f) {
  var d = f.x + f.w * 0.5 > P.x + P.w * 0.5 ? 1 : -1, i, x, g;
  for (i = 0; i < 6; i++) {
    x = P.x + P.w * 0.5 + d * i * TS; g = w7Ground(x, P.y + P.h - 6, 3, 8);
    if (g >= 0 && (isBlocking(tileAt(Math.floor(x / TS), Math.floor(g / TS) - 4)) || isBlocking(tileAt(Math.floor(x / TS), Math.floor(g / TS) - 5)))) return false;
  }
  return true;
}
// A lob from (x, y) at where he will be, k of the way, and its mark where it really comes down: the arc is flown in the head first, for a shelf
// or a roof may be in the way. They come down steeply: who steps off the mark towards the thrower does not walk into the arc. Only with a
// ledge over its head does it throw a flat one. Over a pit it is meant for the nearest ground on his side; with none, it is not thrown.
function w7Lob(f, x, y, secs, k, o) {
  var X = fireLead(secs, k), mid = P.x + P.w * 0.5, d = X > mid ? -16 : 16, g = w7Ground(X, P.y + P.h - 6, 8, 12), i, a = null, s;
  while (g < 0 && (mid - X) * d > 0) { X += d; g = w7Ground(X, P.y + P.h - 6, 8, 12); }
  if (g >= 0 && w7Lets(f)) for (i = 0; i < 2 && !a; i++) { if (i) secs *= 0.76; a = w7Arc(x, y, X, g, secs, i ? o.g * 0.7 : o.g, o); }
  if (!a) { f.fireT = 0.5; return null; }
  s = fireLob(x, y, X, g, secs, o);
  if (s) { s.vx = a.vx; s.vy = a.vy; s.g = a.g; s.toX = a.x; s.toY = a.y; s.secs = a.t; }
  return s;
}
// Where and when such a throw comes down on something. null: it does not, or there is a wall or a ceiling before that.
function w7Arc(x, y, X, Y, secs, g, o) {
  var a = { vx: (X - x) / secs, vy: (Y - o.r - y) / secs - 0.5 * g * secs, g: g, x: x, y: y, t: 0 }, vy = a.vy, n, i, q, c, r, top = -1;
  for (n = 1; n < 150 && top < 0; n++) {
    vy += g / 60; q = Math.max(1, Math.ceil(Math.max(Math.abs(a.vx), Math.abs(vy)) / 60 / (TS * 0.5)));
    for (i = 0; i < q; i++) {
      r = Math.floor(y / TS); x += a.vx / 60 / q; y += vy / 60 / q; c = Math.floor(x / TS);
      if (!isBlocking(tileAt(c, Math.floor(y / TS)))) continue;
      if (vy <= 0 || Math.floor(y / TS) === r || isBlocking(tileAt(c, r))) return null;
      top = Math.floor(y / TS) * TS; break;
    }
    if (top < 0 && vy > 0) { c = surfaceBelow(x, y - 14, 14 + o.r); if (c >= 0 && y + o.r >= c) top = c; }
  }
  a.x = x; a.y = top; a.t = n / 60;
  return top < 0 ? null : a;
}
// What it bowled stays on the ground, up a step and down one, `up` px over it.
function w7Roll(f, o, up, dt) {
  for (var i = 0; i < Shots.n; i++) {
    var s = Shots.a[i]; if (s.o !== o || s.owner !== f || s.sent) continue;
    var g = w7Ground(s.x + (s.vx > 0 ? 14 : -14), s.y, 1, 3), h = w7Ground(s.x - (s.vx > 0 ? 8 : -8), s.y, 1, 3);
    if (h >= 0 && (g < 0 || h < g)) g = h;                   // not down before it is over the edge
    if (g >= 0) s.y += (g - up - s.y) * Math.min(1, dt * 22);
  }
}
// It let go a moment ago: the pose that goes with that.
function w7Fired(f, secs) { return f.fireN > 0 && f.fireW <= 0 && f.def.fire.every - f.fireT < secs; }

// A small picture from rows of letters, two px to the letter, kept in all four quarter turns. pal: what colour a letter is.
var W7_PIX = {};
function w7Pix(key, rows, pal) {
  var a = W7_PIX[key], w, h, q, c, g, i, j, k;
  if (a) return a;
  for (a = W7_PIX[key] = [], h = rows.length, w = rows[0].length, q = 0; q < 4; q++) {
    c = looksCanvas((q & 1 ? h : w) * 2, (q & 1 ? w : h) * 2); g = c.getContext('2d');
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) {
      k = pal[rows[j].charAt(i)]; if (!k) continue;
      g.fillStyle = k; g.fillRect((q === 0 ? i : q === 1 ? h - 1 - j : q === 2 ? w - 1 - i : j) * 2, (q === 0 ? j : q === 1 ? i : q === 2 ? h - 1 - j : w - 1 - i) * 2, 2, 2);
    }
    a.push(c);
  }
  return a;
}
function w7PixAt(a, q, x, y) { var c = a[q & 3]; bx.drawImage(c, x - (c.width >> 1), y - (c.height >> 1)); }
// While it winds up, what is coming grows where it will leave from, so he sees what it is before it flies.
var W7_HELD = { x: 0, y: 0, vx: 0, vy: 0, age: 0, sent: true, toY: undefined };
function w7Held(f, o, x, y, cx, cy) {
  var k = foeFiring(f); if (k < 0.25) return;
  var s = W7_HELD, z = k < 0.45 ? 0.5 : k < 0.65 ? 0.75 : 1, X = Math.round(x - cx), Y = Math.round(y - cy); s.x = s.y = 0; s.vx = f.facing; s.age = k * 0.3;
  bx.save(); bx.translate(X, Y); bx.scale(z, z); o.draw(s, 0, 0); bx.restore();
}

// --- Tumble Hedge -----------------------------------------------------------
// s0: 0 at rest, 1 leaning into it (the tell), 2 rolling.  s2: letters stuck in it.
// t0: its own clock where there is no wind.  n0: the way it goes.
// A thistle head, out of its own twigs, bowled along the ground.
var HEDGE_LOW = 14;
var HEDGE_THISTLE = { dmg: 11, r: 12, life: 2.4, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx > 0 ? 1 : -1, q = Math.floor(s.age * 15), i;
  if (!s.sent) for (i = 1; i < 4; i++) { thR('#2c2c48', x - d * (10 + i * 9) - 3, y + 6 - (q + i) % 3 * 5, 7, 5); thR(i & 1 ? '#a98fd0' : '#9cb86a', x - d * (10 + i * 9) - 2, y + 7 - (q + i) % 3 * 5, 5, 3); }
  w7PixAt(w7Pix('thistle', [
    '.K.K.KKK.K.K.', 'KpKpKpPpKpKpK', 'KPpPpPpPpPpPK', '.KPPpPPPpPPK.', '..KPPPPPPPK..', '..KKKKKKKKK..', '.KGgGGgGGgGK.', 'KGGGgGGgGGGGK', 'KGdGGGdGGGdGK', 'KGGdGGGdGGddK', '.KdGGdGGdGdK.', '..KKddddddK..', '....KKKKKK...'],
    { K: '#1c1a2c', p: '#e2ccff', P: '#9a6fd0', G: '#7f9a4a', g: '#c0d684', d: '#4c6434' }), d > 0 ? q : 3 - (q & 3), x, y);
}, land: function (s) { fxChips(s.x, s.y, 6, '#9a6fd0'); sfx('w07.stick', s.x, s.y); } };
// Under a roof too low to jump it does not bowl: the same thistle comes at the height of his head, and he lies down. Only with ground behind
// him: it must not knock him off an edge he has just landed on. n1: which of the two it is making ready.
var HEDGE_HIGH = 67;
var HEDGE_TOSS = { dmg: 11, r: 11, life: 2.2, draw: HEDGE_THISTLE.draw, land: HEDGE_THISTLE.land };
function hedgeHow(f) {
  var d = f.x + f.w * 0.5 > P.x + P.w * 0.5 ? -1 : 1, i;
  f.n1 = w7Jumps(f) ? 0 : 1;
  for (i = 0; i < 5 && f.n1; i++) if (w7Ground(P.x + P.w * 0.5 + d * i * TS, P.y + P.h - 6, 3, 3) < 0) return false;
  return true;
}
var FOE_HEDGE = foeKind({
  id: 'hedge', name: 'TUMBLE HEDGE', w: 1.7, h: 1.7, hp: 3, col: '#7f8f5a', heavy: true, stun: 0.6,
  num: { speed: 345, tell: 1, calm: 1.6, roll: 2.4, slow: 0.27 },
  touch: function (f) { return f.s0 === 2 && Math.abs(f.vx) > 60 ? 15 : 0; },      // lying still it is only a bush
  revive: function (f) {
    f.t0 = f.num.calm; f.n0 = f.faceHome;
    if (!f.paid && f.carry < 0) f.carry = IT_GUMMY;                                 // what the hedgehog has saved up for whoever stops
  },
  fire: {
    see: 15, every: 2.8, tell: 0.65, high: 3, sight: true,
    ok: function (f) { return f.s0 === 0 && f.grounded && Math.abs(f.vx) < 20 && hedgeHow(f); },
    go: function (f) { if (!f.n1 && !w7Jumps(f) || !w7Firm(f, 275) || !w7Lets(f)) return; fireFlat(f.x + f.w * 0.5 + f.facing * 24, f.y + f.h - (f.n1 ? HEDGE_HIGH : HEDGE_LOW), f.facing, 275, f.n1 ? HEDGE_TOSS : HEDGE_THISTLE); foeSound(f, 'w07.stick'); }
  },
  over: function (f, cx, cy) { w7Held(f, HEDGE_THISTLE, f.x + f.w * 0.5 + f.facing * 28, f.y + f.h - (f.n1 ? HEDGE_HIGH : HEDGE_LOW), cx, cy); },
  step: function (f, dt) {
    w7Roll(f, HEDGE_THISTLE, HEDGE_LOW, dt);
    var w = w7Wind(f), zone = w.t && w.nx && (w.t.num.power > 0), blows = zone && Math.abs(w.x) > 0.3, warn = zone && w.warn > 0;
    if (zone) f.n0 = w.nx > 0 ? 1 : -1;
    else if (f.s0 === 0) { f.t0 -= dt; warn = f.t0 <= 0; }
    if (f.s0 === 0) {
      f.vx = approach(f.vx, 0, (f.grounded ? 900 : 60) * dt);
      if ((warn || blows) && w7Near(f, 20)) { f.s0 = 1; f.facing = f.n0; }
    } else if (f.s0 === 1) {
      f.vx = approach(f.vx, 0, 900 * dt);
      if (!foeTell(f, Math.max(0.8, f.num.tell))) {
        if (zone && !blows) f.s0 = 0;                                               // the gust died while it made up its mind
        else { f.s0 = 2; f.t1 = 0; f.t0 = f.num.roll; f.vy = -240; f.grounded = false; foeSound(f, 'w07.rustle'); }
      }
    } else {
      f.t1 += dt; f.t0 -= dt;
      var pit = w7Floor(f.x + f.w * 0.5, f.y + f.h, 7) < 0, go = zone ? blows : f.t0 > 0;
      if (!go && !pit) { f.s0 = 0; f.t0 = f.num.calm; if (!zone) f.n0 = -f.n0; }
      var top = f.num.speed * (1 - f.num.slow * f.s2);
      f.vx = approach(f.vx, f.n0 * top, 1100 * dt);
      f.facing = f.n0;
      if (f.vt > 0) f.vt -= dt; else { f.vt = 0.42; foeSound(f, 'w07.rustle'); }
      if (f.grounded) { f.vy = -120 - 90 * (Math.floor(f.age / 20) & 1); f.grounded = false; }     // it never quite rolls: it hops
      if (pit && f.vy > 0) f.vy *= 0.8;                                             // over a gap the wind has it
      if (f.hitX) { f.vy = Math.min(f.vy, -300); f.vx = f.n0 * 60; }                // and up whatever stands in its way
    }
    var g = f.s0 === 2 ? (w7Floor(f.x + f.w * 0.5, f.y + f.h, 7) < 0 ? 120 : 1100) : TUNE.dogGravity;
    foeGravity(f, dt, g);
    if (f.s0 === 2) f.landT = 0;
    // Past the end of its beat and out of his sight, it is back where it was put.
    if (Math.abs(f.x - f.homeX) > (f.leash || TS * 30) && (Duo.on ? w7Off(f.x) && w7Off(f.homeX) : !w7Near(f, 18) && Math.abs(P.x - f.homeX) > TS * 18)) { f.x = f.px = f.homeX; f.y = f.py = f.homeY; f.vx = f.vy = 0; f.s0 = 0; }
  },
  hit: function (f, how) {
    if (how === 'mail') {                                    // it sticks: heavier, slower, and one twig fewer
      f.s2 = Math.min(2, f.s2 + 1); f.vx *= 0.55;
      fxPaper(f.x + f.w * 0.5, f.y + 8, 0, 2); foeSound(f, 'w07.stick');
    }
  },
  dead: function (f) { foeSound(f, 'w07.free'); fxChips(f.x + f.w * 0.5, f.y + f.h * 0.5, 9, '#7c5c38'); fxStar(f.x + f.w * 0.5, f.y, 5); },
  anim: function (f) {
    if (f.stunT > 0 || f.hurtT > 0) return 'hedge.hurt';
    if (f.s0 === 1) return w7Clip(f, 'hedge.stop', w7Told(f) * 0.98);
    if (foeFiring(f) > 0) return w7Clip(f, 'hedge.stop', (f.age >> 2) & 1 ? 0.3 : 0.05);
    if (f.s0 === 2) { f.rate = 0.4 + Math.abs(f.vx) / 260; return 'hedge.move'; }
    return Math.abs(f.vx) > 40 ? 'hedge.move' : w7Clip(f, 'hedge.stop', 0.25 * (Math.floor(f.age / 40) & 1));
  }
});

// --- Static Sheep -----------------------------------------------------------
// s0: 0 calm, 1 charging (the tell), 2 letting go, 3 singed.  t0 the time left.
// Jumped on, it charges at once: across a flock he leaves a row of bangs behind him.
var SHEEP_SPARK = { dmg: 12, r: 9, life: 0.85, wind: 620, draw: function (s, cx, cy) { w7Spark(Math.round(s.x - cx), Math.round(s.y - cy), 9 - s.age * 4, s.age); } };
// A tuft of its wool, charged, at the height of his head. Over a man lying down there is a hand's breadth of air.
var SHEEP_HIGH = 67;
var SHEEP_TUFT = { dmg: 11, r: 11, life: 2.2, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx > 0 ? 1 : -1, q = Math.floor(s.age * 16), i, a;
  if (!s.sent) for (i = 1; i < 4; i++) { thR('#4a4a68', x - d * (12 + i * 9) - 4, y - 5 + (q + i * 2) % 3 * 4, 9 - i, 7 - i); thR('#fff6dd', x - d * (12 + i * 9) - 3, y - 4 + (q + i * 2) % 3 * 4, 7 - i, 5 - i); }
  w7PixAt(w7Pix('tuft', [
    '...KKK.KKK....', '.KKWWWKWWWKK..', 'KWWWWWWWWWWWK.', 'KWWsssWWWWWWWK', 'KWsWWWsWWsssWK', '.KWWsWsWsWWWsK', 'KWWWssWWWsWWsK', 'KwWWWWWWwWsswK', 'KwwWsssWWWWwsK', '.KwsWWWsWwwsK.', '..KKwwwwKssK..', '....KKKK.KK...'],
    { K: '#1c1a2c', W: '#fff8e4', w: '#d8cfd0', s: '#9a90ac' }), 0, x, y);
  for (i = 0; i < 4; i++) {                                // four thin sparks round it: the shape stays a ball of wool
    a = (q >> 1) * 1.9 + i * 1.57; var u = x + Math.round(Math.cos(a) * 18), v = y + Math.round(Math.sin(a) * 13);
    thR('#4a3a12', u - 5, v - 2, 10, 4); thR('#4a3a12', u - 2, v - 5, 4, 10); thR('#ffe45c', u - 4, v - 1, 8, 2); thR('#ffe45c', u - 1, v - 4, 2, 8);
  }
}, land: function (s) { fxCloud(s.x, s.y, 1, 3, '#fff6dd'); fxSpark(s.x, s.y, 0, 5, '#fffbd0'); sfx('w07.zap', s.x, s.y); } };
var FOE_SHEEP = foeKind({
  id: 'sheep', name: 'STATIC SHEEP', w: 1.7, h: 1.4, hp: 3, col: '#f6e27a', stun: 0, heavy: true,
  num: { calm: 3, tell: 1, burst: 0.28, rest: 1, boost: 1.23, speed: 26 },
  vars: { sleepy: { name: 'SLEEPY SHEEP', num: { calm: 7 } } },
  touch: function (f) { return f.s0 === 2 ? 12 : 0; },       // wool: he may stand in it, except while it goes off
  revive: function (f) { f.t0 = f.num.calm; },
  fire: {
    see: 15, every: 3, tell: 0.65, high: 3, sight: true,
    ok: function (f) { return f.s0 === 0 && f.t0 > 0.5 && f.grounded; },            // not when it is about to go off: one thing at a time
    go: function (f) { if (!w7Firm(f, 265) || !w7Lets(f)) return; fireFlat(f.x + f.w * 0.5 + f.facing * 10, f.y + f.h - SHEEP_HIGH, f.facing, 265, SHEEP_TUFT); foeSound(f, 'w07.crackle'); }
  },
  over: function (f, cx, cy) { w7Held(f, SHEEP_TUFT, f.x + f.w * 0.5 + f.facing * 10, f.y + f.h - SHEEP_HIGH, cx, cy); },
  step: function (f, dt) {
    f.vx = 0; f.t0 -= dt;
    if (f.s0 === 0) {
      // It shuffles about only if the level gives it a leash; a flock stays put.
      if (f.leash && f.age % 200 < 60) { var d = f.x - f.homeX; if (Math.abs(d) > f.leash) f.facing = d > 0 ? -1 : 1; f.vx = f.facing * f.num.speed; }
      if (f.t0 <= 0) f.s0 = w7Near(f, 15) ? 1 : 0;
    } else if (f.s0 === 1) {
      if (f.vt > 0) f.vt -= dt; else { f.vt = 0.16; foeSound(f, 'w07.crackle'); }
      if (!foeTell(f, f.num.tell)) sheepBurst(f);
    } else if (f.t0 <= 0) { if (f.s0 === 2) { f.s0 = 3; f.t0 = f.num.rest; } else { f.s0 = 0; f.t0 = f.num.calm; } }
    // The box stands up with the fleece.
    var big = f.s0 === 2 || (f.s0 === 1 && w7Told(f) > 0.66), want = TS * f.def.h * (big ? 1.6 : 1), was = f.h;
    f.h = approach(f.h, want, 420 * dt); f.y -= f.h - was;
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how) {
    if (how === 'stomp') {                                   // the trampoline: half as high again as any other head
      P.vy *= f.num.boost; foeSound(f, 'spring');
      if (f.s0 === 0) f.t0 = Math.min(f.t0, 0.12);           // and that rubbed it up the wrong way: it goes off a second after he has gone
      return;
    }
    if (how === 'mail' && f.s0 === 1) {                      // a full fleece burns the letter up
      fxSpark(f.x + f.w * 0.5, f.y + f.h * 0.4, 0, 5); foeSound(f, 'w07.zap'); return 'eat';
    }
  },
  dead: function (f) { fxCloud(f.x + f.w * 0.5, f.y + f.h * 0.5, 1, 4, '#fff6dd'); fxCloud(f.x + f.w * 0.5, f.y + f.h * 0.5, -1, 4, '#fff6dd'); foeSound(f, 'w07.baa'); },
  anim: function (f) {
    if (foeFiring(f) > 0) return w7Clip(f, 'sheep.charge', (f.age >> 2) & 1 ? 0.2 : 0.05);      // it shivers; it does not swell
    if (f.s0 === 1) return w7Clip(f, 'sheep.charge', w7Told(f) * 0.5);
    if (f.s0 === 2) return w7Clip(f, 'sheep.charge', 0.55);
    if (f.hurtT > 0) return 'sheep.hurt';
    if (f.s0 === 3) return w7Clip(f, 'sheep.charge', f.t0 > 0.25 ? 0.7 : 0.9);
    f.rate = f.vx ? 0.7 : 0.25;
    return 'sheep.move';
  }
});
function sheepBurst(f) {
  f.s0 = 2; f.t0 = f.num.burst;
  var x = f.x + f.w * 0.5, y = f.y + f.h * 0.5;
  for (var i = 0; i < 8; i++) { var a = (i + 0.5) * Math.PI / 4; shotFire(x + Math.cos(a) * 26, y + Math.sin(a) * 22, Math.cos(a) * 215, Math.sin(a) * 215, 0, SHEEP_SPARK); }
  fxRing(x, y, 78, '#f6e27a'); fxSpark(x, y, 0, 10, '#fffbd0'); foeSound(f, 'w07.zap');
}
function w7Spark(x, y, r, age) {
  r = Math.max(4, Math.round(r)); if (Math.floor(age * 30) & 1) r -= 2;
  thR('#6a4a12', x - r - 2, y - 2, r * 2 + 4, 5); thR('#6a4a12', x - 2, y - r - 2, 5, r * 2 + 4);
  thR('#f6e27a', x - r, y - 1, r * 2, 3); thR('#f6e27a', x - 1, y - r, 3, r * 2); thR('#fffbd0', x - 3, y - 3, 7, 7);
}

// --- Vane Turret ------------------------------------------------------------
// s0: 0 turning with the wind, 1 chest swells (the tell), 2 out of breath.
var VANE_BALL = { dmg: 0, r: 15, life: 2.6, back: true, backDmg: 3, wind: 260, draw: function (s, cx, cy) { vaneBall(s, cx, cy); } };
var FOE_VANE = foeKind({
  id: 'vane', name: 'VANE TURRET', w: 1.2, h: 2.2, hp: 4, touch: 10, col: '#5fa583', heavy: true, stun: 0.6,
  num: { tell: 0.9, rest: 1.1, wait: 0.5, speed: 290, back: 410 },
  revive: function (f) { f.t0 = 1; f.n0 = f.faceHome; },
  step: function (f, dt) {
    var w = w7Wind(f), zone = w.t && w.nx && w.t.num.power > 0;
    vaneBalls(f, dt);
    f.t0 -= dt;
    if (f.s0 === 0) {
      var d = zone ? (w.nx > 0 ? 1 : -1) : f.faceHome;
      if (d !== f.n0) { f.n0 = d; f.t1 = 0.3; foeSound(f, 'w07.squawk'); }          // the neck comes round before the chest fills
      if (f.t1 > 0) { f.t1 -= dt; if (f.t1 <= 0.15) f.facing = f.n0; } else f.facing = f.n0;
      if (f.t0 <= 0 && f.t1 <= 0 && w7Near(f, 15) && (!zone || w.warn > 0.12 || Math.abs(w.x) > 0.5)) f.s0 = 1;
    } else if (f.s0 === 1) {
      if (!foeTell(f, f.num.tell)) {
        f.s0 = 2; f.t0 = f.num.rest;
        var s = shotFire(f.x + f.w * 0.5 + f.facing * 26, f.y + f.h - 27, f.facing * f.num.speed, 0, 0, VANE_BALL);
        if (s) s.gust = f.num.back;
        fxCloud(f.x + f.w * 0.5 + f.facing * 30, f.y + f.h * 0.5, f.facing, 4, '#e8e4f4'); foeSound(f, 'w07.puff');
      }
    } else if (f.t0 <= 0) { f.s0 = 0; f.t0 = f.num.wait; }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how) { if (how === 'mail' || how === 'back') { f.t2 = 0.3; if (f.s0 === 1) f.tellT = Math.min(f.tellDur, f.tellT + 0.2); } },     // a hard knock spins it round: it has to breathe in again
  anim: function (f) {
    if (f.hurtT > 0 || f.stunT > 0) return 'vane.hurt';
    if (f.s0 === 1) return w7Clip(f, 'vane.puff', Math.min(0.39, w7Told(f) * 1.1));
    if (f.s0 === 2) return w7Clip(f, 'vane.puff', f.t0 > f.num.rest - 0.12 ? 0.45 : 0.85);
    return w7Clip(f, 'vane.move', f.t1 > 0 ? (f.t1 > 0.15 ? 0.3 : 0.55) : 0);
  }
});
// The ball does no harm. It throws him four tiles the way it was going: back,
// or, if it catches him from behind, forward, which is worth knowing at a gap.
function vaneBalls(f, dt) {
  for (var i = 0; i < Shots.n; i++) {
    var s = Shots.a[i];
    if (s.o !== VANE_BALL || s.owner !== f || s.sent) continue;
    var gy = w7Floor(s.x, s.y, 3); if (gy > 0) s.y += (gy - 20 - s.y) * 0.2;          // it rolls: down a step, up a rise
    // A little early: the engine would spend a shot without harm in it on the same touch.
    if (s.life > 0) w7Each(vaneCatch, s, s.r + Math.abs(s.vx) * dt + 2);
  }
}
function vaneCatch(s, r) {
  if (P.ryeT > 0 || s.x + r < P.x || s.x - r > P.x + P.w || s.y + r < P.y || s.y - r > P.y + P.h) return;
  var d = s.vx > 0 ? 1 : -1;
  playerUnride(); P.vx = d * s.gust; P.vy = -335; P.grounded = false; P.wallLockT = 0.3; P.airX = 0; P.airCap = s.gust; P.cut = true;
  s.life = 0; fxCloud(s.x, s.y, d, 6, '#e8e4f4'); fxRing(s.x, s.y, 34, '#e8e4f4'); sfx('w07.throw', s.x, s.y); feelHit(0.3, s.x, s.y);
}
function vaneBall(s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx > 0 ? 1 : -1, a = s.age * 13 * d, i;
  if (!s.sent) { bx.strokeStyle = '#ffd24a'; bx.lineWidth = 2; bx.beginPath(); bx.arc(x, y, 20 + 2 * Math.sin(s.age * 14), 0, 7); bx.stroke(); }     // it can be sent back
  bx.fillStyle = '#2c2c48'; bx.beginPath(); bx.arc(x, y, 16, 0, 7); bx.fill();
  bx.fillStyle = '#74749c'; bx.beginPath(); bx.arc(x, y, 14, 0, 7); bx.fill();
  bx.strokeStyle = '#ece8fb'; bx.lineWidth = 3;
  for (i = 0; i < 3; i++) { bx.beginPath(); bx.arc(x, y, 4 + i * 4, a + i * 1.9, a + i * 1.9 + 3.6); bx.stroke(); }
  for (i = 1; i < 4; i++) { bx.fillStyle = 'rgba(232,228,244,' + (0.7 - i * 0.18) + ')'; bx.fillRect(x - d * (14 + i * 11) - 5, y - 6 + (i * 7) % 13, 10, 3); }
}

// --- Kite -------------------------------------------------------------------
// It is placed where its PEG goes into the ground. s0: 0 in the air, 1 hangs
// still (the tell), 2 dives, 3 down and rattling, 4 climbs, 5 cut loose.
// n0, n1: the peg.  v0, v1: where it dives to.  t2: how far it leans on the wind.
// Every kite in a thunderstorm has a key on it. This one lets go of it.
var KITE_KEY = { dmg: 11, r: 11, g: 1000, life: 4, floor: true, draw: function (s, cx, cy) {
  fireMark(s, cx, cy);
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), q = Math.floor(s.age * 11), i;
  for (i = 1; i < 4 && !s.sent; i++) w7Spark(Math.round(x - s.vx * 0.045 * i) + ((q + i) % 3 - 1) * 4, Math.round(y - s.vy * 0.045 * i), 7 - i, s.age + i * 0.03);
  w7PixAt(w7Pix('key', [
    '..KKKK..........', '.KYYYyKK........', 'KYYKKYyKKKKKKKKK', 'KYK..KYYYYYYYYYK', 'KyK..KyyyyyyyyoK', 'KyyKKyoKKKKyKyoK', '.KoyyoKK..KyKyoK', '..KKKK.....K.KK.'],
    { K: '#1c1a2c', Y: '#fff0a8', y: '#e8b83c', o: '#a06a1c' }), q, x, y);
  w7Spark(x + (q % 3 - 1) * 10, y + ((q >> 1) % 3 - 1) * 8, 6, s.age);
}, land: function (s) { fxSpark(s.x, s.y, 0, 8, '#fffbd0'); fxRing(s.x, s.y, 26, '#f6e27a'); sfx('w07.zap', s.x, s.y); } };
var FOE_KITE = foeKind({
  id: 'kite', name: 'KITE', w: 1.4, h: 1.4, hp: 2, touch: function (f) { return f.s0 === 2 ? 14 : f.s0 >= 3 ? 0 : 10; }, col: '#8d6a9f', flies: true, stun: 0.5,
  num: { high: 6, sway: 2.2, tell: 0.85, dive: 640, rest: 1, wait: 1.5, reach: 6, dives: 1 },
  vars: { racer: { name: 'RACER KITE', hp: 2, pal: { '#8d6a9f': '#2f8f9a', '#c83c32': '#e8a020' }, num: { dive: 860, wait: 1.1, rest: 0.8, sway: 3, dives: 2 } } },
  revive: function (f) {
    var fl = w7Floor(f.homeX + f.w * 0.5, f.homeY + f.h - 4, 30);
    f.n0 = f.homeX + f.w * 0.5; f.n1 = fl < 0 ? f.homeY + f.h : fl;
    f.y = f.py = f.n1 - f.num.high * TS - f.h * 0.5; f.t0 = f.num.wait; f.s2 = 0;
  },
  untouchable: function (f) { return f.s0 === 5; },
  fire: {
    see: 15, every: 3.2, tell: 0.7, high: 11, hold: false,                          // it sways on while it makes ready
    ok: function (f) { return f.s0 === 0 && Math.abs(P.x + P.w * 0.5 - f.n0) > TS * (f.num.reach + 0.5) && P.y > f.y; },      // further off than it dives
    go: function (f) {
      if (f.s0 !== 0) return;                                                     // cut loose meanwhile: the key went with the string
      f.facing = P.x > f.x ? 1 : -1;
      if (w7Lob(f, f.x + f.w * 0.5, f.y + f.h + 12, 1.25, f.fireN & 1 ? 0.35 : 0.8, KITE_KEY)) foeSound(f, 'w07.twang');      // one for who stands, one for who runs
    }
  },
  over: function (f, cx, cy) { if (f.s0 === 0) w7Held(f, KITE_KEY, f.x + f.w * 0.5, f.y + f.h + 12, cx, cy); },
  hit: function (f, how) { if (how === 'stomp' && f.s0 >= 3) { if (f.s0 === 3) f.t0 = Math.min(f.t0, 0.2); return 'block'; } },     // jumped on while it is down: it has had enough and goes up
  step: function (f, dt) {
    var cx = f.x + f.w * 0.5, cy = f.y + f.h * 0.5, px = P.x + P.w * 0.5, w = w7Wind(f), lean = w.x + (w.warn ? w.nx * 0.25 * w.warn : 0);
    if (f.s0 !== 5 && kitePegHit(f)) return;
    f.t1 += dt; f.t2 += (lean - f.t2) * Math.min(1, dt * 2.2);
    if (f.s0 === 0) {
      f.t0 -= dt;
      var a = f.t1 * 1.5, sw = f.num.sway * TS * (0.7 + 0.5 * Math.abs(f.t2));
      kiteTo(f, f.n0 + f.t2 * TS * 3 + Math.sin(a) * sw, f.n1 - f.num.high * TS + Math.abs(f.t2) * TS * 0.7 + Math.sin(a * 2) * TS * 0.8, 230, dt);
      f.facing = f.vx > 0 ? 1 : -1;
      if (f.t0 <= 0 && Math.abs(px - f.n0) < TS * f.num.reach && P.y > cy && Math.abs(px - cx) < TS * 4.5 && hasLineOfSight(cx, cy, px, P.y + 20)) { f.s0 = 1; f.s2 = f.num.dives; }
    } else if (f.s0 === 1) {
      f.vx *= 0.8; f.vy = f.vy * 0.8 - 14; moveEntity(f, f.vx * dt, f.vy * dt);
      f.facing = px > cx ? 1 : -1;
      if (f.tellT > f.tellDur * 0.3 || !f.tellT) { f.v0 = px; f.v1 = P.y + P.h - f.h * 0.5; }       // the spot is chosen well before it comes
      if (!foeTell(f, f.num.tell)) {
        f.s0 = 2; f.t0 = 1.1; f.s2--;
        var ddx = f.v0 - cx, ddy = Math.max(TS * 1.5, f.v1 - cy), dd = Math.sqrt(ddx * ddx + ddy * ddy);
        f.vx = ddx / dd * f.num.dive; f.vy = ddy / dd * f.num.dive; foeSound(f, 'w07.dive');
      }
    } else if (f.s0 === 2) {
      f.t0 -= dt; f.dropThrough = f.y + f.h < f.v1;
      var vy = f.vy; moveEntity(f, f.vx * dt, f.vy * dt); f.dropThrough = false;
      if (f.hitY || f.hitX || f.t0 <= 0 || cy >= f.v1 - 2) {
        f.s0 = 3; f.t0 = f.num.rest * (f.s2 > 0 ? 0.45 : 1); f.vx *= 0.15; f.vy = 0;
        fxDust(cx, f.y + f.h, 1, 4); fxDust(cx, f.y + f.h, -1, 4); foeSound(f, 'w07.flop'); if (vy > 300) feelShake(0.15);
      }
    } else if (f.s0 === 3) {
      f.t0 -= dt; f.vx *= 0.9; f.vy = Math.min(200, f.vy + 700 * dt); moveEntity(f, f.vx * dt, f.vy * dt);
      if (f.vt > 0) f.vt -= dt; else { f.vt = 0.18; foeSound(f, 'w07.flap'); }
      if (f.t0 <= 0) { f.s0 = 4; f.t0 = 1.4; }
    } else if (f.s0 === 4) {
      // Straight up its string; a racer turns round half way and comes again.
      f.t0 -= dt; f.dropThrough = true;
      kiteTo(f, f.n0 + f.t2 * TS * 3, f.n1 - f.num.high * TS * (f.s2 > 0 ? 0.75 : 1), 420, dt); f.dropThrough = false;
      if (Math.abs(f.y + f.h * 0.5 - (f.n1 - f.num.high * TS * (f.s2 > 0 ? 0.75 : 1))) < 16 || f.t0 <= 0) {
        if (f.s2 > 0 && Math.abs(px - f.n0) < TS * (f.num.reach + 2) && P.y > cy) f.s0 = 1; else { f.s0 = 0; f.t0 = f.num.wait; }
      }
    } else {                                                 // off across the sky, and nobody sees it land
      f.t0 -= dt; f.vx += (f.t2 >= 0 ? 1 : -1) * 260 * dt; f.vy = -250 + Math.sin(f.t1 * 9) * 120;
      f.x += f.vx * dt; f.y += f.vy * dt; f.facing = Math.floor(f.t1 * 6) & 1 ? 1 : -1;
      if (f.t0 <= 0) { f.alive = false; f.dieT = 0; }
    }
  },
  under: function (f, cx, cy) { kiteString(f, cx, cy); },
  anim: function (f) {
    if (f.stunT > 0 || f.hurtT > 0 || f.s0 === 5) return 'kite.hurt';
    if (foeFiring(f) > 0) return w7Clip(f, 'kite.dive', 0.05);
    if (f.s0 === 1) return w7Clip(f, 'kite.dive', w7Told(f) < 0.35 ? 0.05 : 0.25);
    if (f.s0 === 2) return w7Clip(f, 'kite.dive', f.t0 > 1.02 ? 0.45 : 0.65);
    if (f.s0 === 3) return w7Clip(f, 'kite.dive', Math.floor(f.age / 5) & 1 ? 0.85 : 0.65);
    return 'kite.move';
  }
});
function kiteTo(f, x, y, top, dt) {
  var vx = Math.max(-top, Math.min(top, (x - f.x - f.w * 0.5) * 3.4)), vy = Math.max(-top, Math.min(top, (y - f.y - f.h * 0.5) * 3.4));
  f.vx = approach(f.vx, vx, 1400 * dt); f.vy = approach(f.vy, vy, 1400 * dt);
  moveEntity(f, f.vx * dt, f.vy * dt);
}
// A letter, or a blast, at the peg. It pays like any other way of beating it.
function kitePegHit(f) {
  for (var i = 0; i < Toss.n; i++) {
    var m = Toss.a[i];
    if (Math.abs(m.x - f.n0) > 18 || m.y > f.n1 + 4 || m.y < f.n1 - 66) continue;
    m.life = 0; kiteCut(f); return true;
  }
  return false;
}
function kiteCut(f) {
  if (!f.paid) { if (typeof Tally !== 'undefined') { Tally.kills++; Tally.dealt += f.hp; } P.score += foeScore(f); }
  f.paid = !World.respawnFoes && !f.summoned;
  if (f.carry >= 0) { itemSpawn(f.n0 - 14, f.n1 - 34, f.carry, false); f.carry = -1; }
  f.s0 = 5; f.t0 = 2.4; f.vx = f.t2 * 200; f.vy = -200; f.seen = true;
  fxChips(f.n0, f.n1 - 20, 6, '#7c5c38'); fxStar(f.n0, f.n1 - 30, 4); foeSound(f, 'w07.twang'); feelHit(0.35, f.n0, f.n1 - 20);
}
function kiteString(f, cx, cy) {
  var x0 = Math.round(f.n0 - cx), y0 = Math.round(f.n1 - cy), cut = f.s0 === 5, x1 = Math.round(f.x + f.w * 0.5 - cx), y1 = Math.round(f.y + f.h * 0.6 - cy);
  if (!f.alive) return;
  // the peg: a stake with a ring and a ribbon, tall enough to hit with a plain throw
  thR('#16141f', x0 - 5, y0 - 54, 10, 55); thR('#7c5c38', x0 - 3, y0 - 52, 6, 52); thR('#d8b878', x0 - 3, y0 - 52, 2, 52);
  thR('#16141f', x0 - 9, y0 - 59, 18, 13); thR('#a84038', x0 - 7, y0 - 57, 14, 9); thR('#d87058', x0 - 7, y0 - 57, 14, 3); thR('#ece0c8', x0 - 7, y0 - 51, 14, 2);
  if (cut) { thR('#ece0c8', x0 + 4, y0 - 52, 12, 2); thR('#ece0c8', x0 + 14, y0 - 50, 2, 8); y0 = y1 + 70; x0 = x1 - Math.round(f.vx * 0.1); } else y0 -= 53;
  var sag = f.s0 === 1 ? 2 : f.s0 === 3 ? 26 : 12, n = 22, i, lx = x0, ly = y0;
  for (var pass = 0; pass < 2; pass++) {
    bx.strokeStyle = pass ? '#ece0c8' : '#16141f'; bx.lineWidth = pass ? 2 : 4; bx.beginPath(); bx.moveTo(x0, y0);
    for (i = 1; i <= n; i++) { var u = i / n; bx.lineTo(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag)); }
    bx.stroke();
  }
}

// --- Umbrella Walker --------------------------------------------------------
// s0: 0 strolls, 1 takes hold with both wings (the tell), 2 in the air, 3 down hard.
// n0: the way he is carried.  v0: where he left the ground.  t0: his own clock.
// He is a heron: it is his lunch.
var HERON_FISH = { dmg: 11, r: 11, g: 1300, life: 4, floor: true, draw: function (s, cx, cy) {
  fireMark(s, cx, cy);
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), q = Math.floor(s.age * 9), i;
  for (i = 1; i < 4 && !s.sent; i++) { thR('#1c1a2c', Math.round(x - s.vx * 0.05 * i) - 4, Math.round(y - s.vy * 0.05 * i) - 5 + i, 8 - i, 10 - i); thR('#bfe6f4', Math.round(x - s.vx * 0.05 * i) - 3, Math.round(y - s.vy * 0.05 * i) - 4 + i, 6 - i, 8 - i); }
  w7PixAt(w7Pix('fish', [
    '......KKKKK.....', 'KK..KKtttttKK...', 'KtKKSSSSSSSSSK..', 'KttSsSsSsSSWWSK.', '.KtSSsSsSSSWKSSK', 'KttSsSsSsSSSSSRK', 'KtKKwwwwwwwwwwK.', 'KK..KKwwwwwKK...', '......KKtKK.....', '........K.......'],
    { K: '#1c1a2c', S: '#8fc4dc', s: '#4f86a8', W: '#ffffff', w: '#f4f8f4', t: '#f09038', R: '#e06050' }), q, x, y);
}, land: function (s) { fxDust(s.x, s.y, 1, 3, '#bfe6f4'); fxDust(s.x, s.y, -1, 3, '#bfe6f4'); sfx('w07.flop', s.x, s.y); } };
var FOE_UMBRELLA = foeKind({
  id: 'umbrella', name: 'UMBRELLA WALKER', w: 1.3, h: 2.7, hp: 4, touch: function (f) { return f.s0 === 3 ? 0 : 12; }, col: '#3a3248', heavy: true,
  stomp: 'solid', ride: true, brim: 0,                       // no bouncing: his umbrella is a floor, and it goes where he goes
  num: { speed: 48, tell: 1, rise: 4.6, far: 6, air: 1.7, rest: 1.1, every: 3 },
  revive: function (f) { f.t0 = f.num.every; },
  fire: {
    see: 15, every: 3, tell: 0.7, high: 6,
    ok: function (f) { return f.s0 === 0 && f.grounded; },
    go: function (f) { if (w7Lob(f, f.x + f.w * 0.5 + f.facing * 34, f.y + f.h - 64, 1.25, f.fireN & 1 ? 0.35 : 0.8, HERON_FISH)) foeSound(f, 'w07.flap'); }
  },
  over: function (f, cx, cy) { w7Held(f, HERON_FISH, f.x + f.w * 0.5 + f.facing * 46, f.y + f.h - 62, cx, cy); },
  step: function (f, dt) {
    var w = w7Wind(f), zone = w.t && w.nx && w.t.num.power > 0, on = P.onHat >= 0 && Foes.a[P.onHat] === f;
    f.t0 -= dt;
    if (f.s0 === 0) {
      var beat = f.leash || TS * 4, d = f.x - f.homeX;
      if (Math.abs(d) > beat) f.facing = d > 0 ? -1 : 1;
      if (f.grounded && (f.hitX || w7Floor(f.x + f.w * 0.5 + f.facing * f.w * 0.7, f.y + f.h + 2, 1) < 0)) f.facing = -f.facing;
      // Too well brought up to walk into anybody: he turns on his heel.
      var gap = P.x + P.w * 0.5 - f.x - f.w * 0.5;
      if (gap * f.facing > 0 && Math.abs(gap) < f.w * 0.5 + 34 && Math.abs(P.y + P.h - f.y - f.h) < TS * 2) f.facing = -f.facing;
      f.vx = Math.abs(gap) < f.w * 0.5 + 34 && gap * f.facing > 0 ? 0 : f.facing * f.num.speed;
      if (f.grounded && f.t0 <= 0 && w7Near(f, 15) && (zone ? w.warn > 0 : true)) { f.s0 = 1; f.n0 = zone ? (w.nx > 0 ? 1 : -1) : f.facing; f.facing = f.n0; }
      foeGravity(f, dt, TUNE.dogGravity);
    } else if (f.s0 === 1) {
      f.vx = 0; foeGravity(f, dt, TUNE.dogGravity);
      if (!foeTell(f, f.num.tell)) { f.s0 = 2; f.t1 = 0; f.grounded = false; foeSound(f, 'w07.lift'); fxCloud(f.x + f.w * 0.5, f.y + f.h, 1, 3); fxCloud(f.x + f.w * 0.5, f.y + f.h, -1, 3); }
    } else if (f.s0 === 2) {
      // Up and over: half a wave in height, eased along, and then straight down.
      f.t1 += dt;
      var u = f.t1 / f.num.air, up = f.num.rise * TS * Math.PI / f.num.air * Math.cos(Math.min(1, u) * Math.PI);
      f.vx = u < 1 ? f.n0 * f.num.far * TS / f.num.air : approach(f.vx, 0, 500 * dt);
      // The gust carries him over a gap; it does not put him down in one.
      if (u >= 1 && w7Floor(f.x + f.w * 0.5, f.y + f.h, 14) < 0) { if (f.hitX) { f.n0 = -f.n0; f.t2 = 0.4; } f.vx = f.n0 * 190; up = 0; f.t2 -= dt; }      // below the edge already: back and up he goes, or he would hang there for good
      f.vy = u < 1 ? -up : up === 0 ? (f.t2 > 0 ? -170 : 0) : Math.min(420, Math.max(f.vy, 160) + 900 * dt);
      f.grounded = surfaceMove(f, dt);
      if (f.grounded && f.t1 > 0.2) {
        f.s0 = 3; f.t0 = f.num.rest; f.vx = 0; foeSound(f, 'w07.bonk'); feelShake(0.18);
        fxDust(f.x + f.w * 0.5, f.y + f.h, 1, 5); fxDust(f.x + f.w * 0.5, f.y + f.h, -1, 5);
      }
    } else {
      f.vx = 0; foeGravity(f, dt, TUNE.dogGravity);
      if (f.t0 <= 0) { f.s0 = 0; f.t0 = zone ? 0.2 : f.num.every; f.facing = f.x > f.homeX ? -1 : 1; }
    }
    f.v1 = approach(f.v1, on ? 1 : 0, dt * 8);
  },
  // From above it is an umbrella and does its job, except when he sits under it upside down.
  hit: function (f, how) { if (how === 'mail' && f.s0 !== 3 && P.y + P.h < f.y + 14) return 'block'; },
  anim: function (f) {
    if (foeFiring(f) > 0) return w7Clip(f, 'umbrella.float', 0.05);
    if (f.s0 === 1) return w7Clip(f, 'umbrella.float', w7Told(f) * 0.39);
    if (f.s0 === 3) return w7Clip(f, 'umbrella.float', f.t0 > 0.18 ? 0.9 : 0.25);
    if (f.hurtT > 0 || f.stunT > 0) return 'umbrella.hurt';
    if (f.s0 === 2) return w7Clip(f, 'umbrella.float', f.vy < -60 ? 0.45 : 0.65);
    return 'umbrella.move';
  }
});

if (typeof sfxAdd === 'function') {
  sfxAdd('w07.rustle', [0.12, 0.2, 1], function (t, B) { hiss('bandpass', 2600, 1500, 1.4, 0.09, 0.2, t, B); hiss('bandpass', 1900, 3000, 1.6, 0.08, 0.16, t + 0.07, B); });
  sfxAdd('w07.stick', [0.05, 0.12, 0], function (t, B) { hiss('lowpass', 2400, 600, 1, 0.07, 0.3, t, B); tone('triangle', 240, 150, 0.09, 0.16, t, B); });
  sfxAdd('w07.free', [0.2, 0.33, 0], function (t, B) { hiss('bandpass', 1800, 900, 1, 0.12, 0.25, t, B); tone('square', 880, 1170, 0.08, 0.06, t + 0.1, B); tone('square', 1170, 1560, 0.1, 0.06, t + 0.2, B); });
  sfxAdd('w07.crackle', [0.08, 0.08, 1], function (t, B) { hiss('highpass', 5200 + Math.random() * 2000, 3800, 3, 0.03, 0.14, t, B); tone('square', 1800 + Math.random() * 900, 900, 0.025, 0.03, t + 0.01, B); });
  sfxAdd('w07.zap', [0.10, 0.36, 1], function (t, B) { tone('sawtooth', 1900, 140, 0.22, 0.12, t, B); hiss('highpass', 6400, 1800, 1, 0.26, 0.22, t, B); tone('square', 90, 60, 0.18, 0.10, t, B); });
  sfxAdd('w07.baa', [0.2, 0.37, 1], function (t, B) { for (var i = 0; i < 5; i++) tone('sawtooth', 430 - i * 14, 400 - i * 16, 0.07, 0.07, t + i * 0.065, B); });
  sfxAdd('w07.squawk', [0.3, 0.2, 1], function (t, B) { tone('sawtooth', 720, 1080, 0.07, 0.07, t, B); tone('sawtooth', 1020, 560, 0.10, 0.08, t + 0.07, B); });
  sfxAdd('w07.puff', [0.1, 0.4, 1], function (t, B) { hiss('bandpass', 1300, 320, 2, 0.34, 0.34, t, B); tone('sine', 210, 90, 0.20, 0.20, t, B); });
  sfxAdd('w07.throw', [0.1, 0.45, 0], function (t, B) { hiss('bandpass', 500, 2100, 1.4, 0.32, 0.34, t, B); tone('sine', 180, 420, 0.24, 0.16, t, B); });
  sfxAdd('w07.dive', [0.1, 0.4, 1], function (t, B) { tone('triangle', 1500, 380, 0.34, 0.12, t, B); hiss('bandpass', 2600, 900, 3, 0.32, 0.14, t, B); });
  sfxAdd('w07.flap', [0.1, 0.11, 1], function (t, B) { hiss('bandpass', 1500 + Math.random() * 500, 900, 1.5, 0.05, 0.18, t, B); });
  sfxAdd('w07.twang', [0.1, 0.6, 0], function (t, B) { tone('triangle', 330, 1320, 0.10, 0.2, t, B); tone('triangle', 660, 640, 0.42, 0.14, t + 0.08, B); hiss('highpass', 3000, 5000, 1, 0.06, 0.16, t, B); });
  sfxAdd('w07.lift', [0.2, 0.5, 1], function (t, B) { hiss('bandpass', 420, 1200, 2, 0.42, 0.24, t, B); tone('sine', 260, 560, 0.34, 0.09, t, B); });
  sfxAdd('w07.bonk', [0.1, 0.3, 1], function (t, B) { tone('sine', 190, 60, 0.18, 0.34, t, B); hiss('lowpass', 1400, 300, 1, 0.12, 0.24, t, B); tone('triangle', 900, 620, 0.12, 0.10, t + 0.05, B); });
}
