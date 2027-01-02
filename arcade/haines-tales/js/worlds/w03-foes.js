'use strict';
// World 3, Night Mail Train. The five enemies of this world.
//
//   INSPECTOR  punches a hole in the roof in front of him.   Over him, or back?
//   COUPLER    iron jaws in the gap between two carriages.   Now, or next time?
//   SUITCASE   one of these is alive.                        Which one blinks?
//   SIGNAL     shuts the low way, then the high way.         Over or under?
//   HANDCAR    comes up from behind.                         Can you keep going?
//
// From a distance three of them throw things: see "What they throw".
// They all stand on what moves here as well as he does (surfaceMove), and w03Foot() is how they know where it ends.

// How fast a clip has to run so that its first `part` lasts exactly `secs`: a wind-up as long as its tell, whatever sheet it is on.
function w03Rate(clip, part, secs) {
  var c = typeof SPR !== 'undefined' ? SPR.clips[clip] : null;
  return c ? c.frames * part / c.fps / secs : 1;
}
function w03Dx(f) { return P.x + P.w * 0.5 - f.x - f.w * 0.5; }
function w03Hits(x0, y0, x1, y1) { return P.x < x1 && P.x + P.w > x0 && P.y < y1 && P.y + P.h > y0; }

// --- What they throw (js/enemy.js "Fire from a distance") ------------------------
//   SUITCASE   an old boot along the floor (jump it), or a rolled-up sock where he is going (stop, or run on)
//   INSPECTOR  a roll of tickets along the roof (jump it), or one big ticket at head height (lie down)
//   SIGNAL     its lens: red comes low, over it; green comes high, under it. The same as its arms.
// Low things are 15 px over the floor in the middle and 28 at the top, high ones from 56 to 79: he is 80 tall, and 48 lying down.
var W3_LOW = 15, W3_HIGH = 68;
// Something level at v px/s, let go in secs: if he runs on, is there still time to see it leave and jump? Asked before the wind-up, and again at the end of it.
function w03Room(f, secs, v) {
  var dx = w03Dx(f), c = dx * P.vx < 0 ? Math.abs(P.vx) : 0, d = Math.abs(dx) - c * secs;
  return d > TS * 4 && (d - 30) / (v + c) > 0.2;
}
// For what runs along the floor: is there floor, but for the gap between two carriages, and can he jump, all the way from here to there?
// Not in a low passage, and not while a tunnel is coming that he has to lie flat for.
function w03Head(f) {
  var feet = f.y + f.h, a = Math.min(P.x, f.x), b = Math.max(P.x + P.w, f.x + f.w), x, i, t, n = 0;
  for (x = a; x < b; x += TS) {
    if (blockedBox(x, feet - 124, 2, 40)) return false;
    n = w03Floor(x, feet - 6, TS * 3) < 0 ? n + 1 : 0; if (n > 3) return false;
  }
  for (i = 0; i < Things.n; i++) {
    t = Things.a[i];
    if (t.kind !== TH_TUNNEL || t.gone || b < t.x - TS * 16 || a > t.x + t.w + TS * 16) continue;
    if (t.s0 === 2 || (t.s0 ? 0 : t.num.every) - t.t0 + t.num.warn + 0.9 < 1 + (b - a) / 250) return false;      // 0.9: from the end of the picture to him
  }
  return true;
}
// What an arc comes down on at x: the floor or a roof, also when he is in a jump; over a gap, the nearest edge on his side of it.
function w03Under(x) {
  var px = P.x + P.w * 0.5, feet = P.y + P.h, k, q, y;
  for (k = 0; k < 9; k++) { q = x + (px - x) * k / 8; y = w03Floor(q, feet - 6, TS * 12); if (y >= 0) { W3_AT.x = q; W3_AT.y = y; return W3_AT; } }
  W3_AT.x = px; W3_AT.y = feet; return W3_AT;
}
var W3_AT = { x: 0, y: 0 };
// Would an arc from here to there come up, or down, through the roof of a carriage on its way? Then it is not thrown.
function w03Pierces(x0, y0, x1, y1, secs, g) {
  var vy = (y1 - y0) / secs - 0.5 * g * secs, i, k, t, x, y, py;
  for (i = 0; i < Things.n; i++) {
    t = Things.a[i]; if (t.kind !== TH_CARRIAGE || t.gone) continue;
    for (py = y0, k = 1; k < 24; k++, py = y) {
      x = x0 + (x1 - x0) * k / 24; y = y0 + vy * secs * k / 24 + 0.5 * g * secs * secs * k * k / 576;
      if (x > t.x && x < t.x + t.w && (py - t.y) * (y - t.y) < 0 && (y < py || Math.abs(y - y1) > 30)) return true;
    }
  }
  return false;
}
function w03Floor(x, y, deep) {
  var s = surfaceBelow(x, y, deep), tx = Math.floor(x / TS), r, v;
  for (r = Math.ceil(y / TS); r * TS <= y + deep; r++) { v = tileAt(tx, r); if (isBlocking(v) || v === ONEWAY) return s >= 0 && s < r * TS ? s : r * TS; }
  return s;
}
// On the floor he stands on, or jumped from: only then is there any sense in something that flies level.
function w03Level(f) { return Math.abs((P.grounded ? P.y + P.h : P.footY) - f.y - f.h) < 20; }
// Little rectangles [colour, x, y, w, h, ...] round a middle, turned by q quarters.
function w03Spun(x, y, q, a) {
  for (var i = 0; i < a.length; i += 5) {
    var l = a[i + 1], t = a[i + 2], w = a[i + 3], h = a[i + 4]; q &= 3;
    if (q === 0) thR(a[i], x + l, y + t, w, h); else if (q === 1) thR(a[i], x - t - h, y + l, h, w);
    else if (q === 2) thR(a[i], x - l - w, y - t - h, w, h); else thR(a[i], x + t, y - l - w, h, w);
  }
}
// The thing in its hand while it winds up: what will come, and how high.
var W3_HELD = { x: 0, y: 0, vx: 1, vy: 0, age: 0, held: true, sent: false, r: 11 };
function w03Held(draw, x, y, dir, cx, cy) { var h = W3_HELD; h.x = x; h.y = y; h.vx = dir; draw(h, cx, cy); }

// A boot, toe first, with the dust flying up behind it.
var W3_SHOE = [W3.ink, -14, -13, 15, 26, W3.ink, 0, -3, 15, 16, '#885040', -12, -11, 11, 18, '#885040', -2, -1, 14, 8, '#b88858', -12, -11, 11, 3, '#b88858', 1, -1, 9, 2, '#5c3430', -12, -8, 3, 15, '#5c3430', -2, 5, 14, 2,
  '#d8ccc0', -3, -7, 4, 2, '#d8ccc0', -2, -3, 4, 2, W3.brassL, 3, 2, 4, 3, W3.brass, -12, 9, 7, 3, '#a89ca0', -5, 9, 18, 2], W3_SHOE_L = w03Mirror(W3_SHOE);
function w03Mirror(a) { var o = a.slice(), i; for (i = 0; i < o.length; i += 5) o[i + 1] = -a[i + 1] - a[i + 3]; return o; }
function w03ShoeDraw(s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx < 0 ? -1 : 1, k = Math.floor(s.age * 16), i;
  if (!s.held) for (i = 0; i < 3; i++) { var u = (k + i * 2) % 6; thR(u < 3 ? W3.cream : W3.creamD, x - d * (20 + u * 5) - 3, y + 8 - u * 2 - i, 7 - u, 6 - (u >> 1)); }
  w03Spun(x, y - (s.held ? 0 : k & 1), 0, d < 0 ? W3_SHOE_L : W3_SHOE);
}
var W3_SHOE_O = { dmg: 10, r: 12, life: 2.5, draw: w03ShoeDraw };

// A pair of socks in a ball: red and cream, its end flapping.
var W3_SOCK = ['#c8402f', -8, -5, 16, 4, '#c8402f', -7, 2, 14, 4, '#8a2a28', -7, 5, 13, 2, '#e8674a', -7, -5, 13, 1], W3_SOCKEND = [W3.ink, 6, -12, 12, 9, W3.creamL, 8, -10, 8, 5, '#c8402f', 12, -10, 4, 5];
function w03SockDraw(s, cx, cy) {
  if (!s.held) fireMark(s, cx, cy);
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), q = Math.floor(s.age * 11) & 3;
  w03Spun(x, y, q, W3_SOCKEND); w03Puff(x, y, 11, W3.ink); w03Puff(x, y, 9, W3.creamL); w03Spun(x, y, q, W3_SOCK); thR(W3.creamD, x - 6, y + 7, 12, 2);
}
function w03SoftLand(s) { fxDust(s.x, s.y + s.r, 1, 3); fxDust(s.x, s.y + s.r, -1, 3); }
var W3_SOCK_O = { dmg: 10, r: 11, g: 900, life: 3, floor: true, draw: w03SockDraw, land: w03SoftLand };

// A roll of tickets, coming off its roll as it goes: the strip lies on the roof behind it.
function w03RollDraw(s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx < 0 ? -1 : 1, n = s.held ? 8 : Math.min(84, Math.round(s.age * 240)), i, q = Math.floor(s.age * 14) & 3;
  thR(W3.ink, d > 0 ? x - n : x, y + 6, n, 7); thR('#f0d080', d > 0 ? x - n : x, y + 8, n, 3);
  for (i = 10; i < n; i += 12) thR('#b85848', x - d * i - 1, y + 8, 2, 3);
  w03Puff(x, y, 13, W3.ink); w03Puff(x, y, 11, '#f0d080', '#fff4c0'); w03Puff(x, y, 7, '#c9973f'); w03Puff(x, y, 5, '#f0d080'); w03Puff(x, y, 3, W3.ink);
  w03Spun(x, y, d > 0 ? q : 3 - q, ['#b85848', -1, -11, 3, 4, '#b85848', -1, 7, 3, 4]);
}
var W3_ROLL_O = { dmg: 11, r: 12, life: 2.4, draw: w03RollDraw };

// One ticket as big as his face, punched, turning over and over.
function w03TicketDraw(s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx < 0 ? -1 : 1, q = s.held ? 0 : Math.floor(s.age * 12) & 3, h = q === 0 ? 22 : q === 2 ? 8 : 16, t = y - (h >> 1), back = q === 3;
  if (!s.held) for (var i = 0; i < 3; i++) thR(i & 1 ? '#f0d080' : W3.creamL, x - d * (24 + i * 7) - 6, y - 7 + i * 6, 12 - i * 2, 2);
  thR(W3.ink, x - 18, t, 36, h); thR(back ? '#c9973f' : '#f0d080', x - 16, t + 2, 32, h - 4); thR('#fff4c0', x - 16, t + 2, 32, 2); thR('#c9973f', x - 16, t + h - 4, 32, 2);
  thR(W3.ink, x - 18, y - 2, 4, 4); thR(W3.ink, x + 14, y - 2, 4, 4);                       // the notches at its ends
  if (h < 12) return;
  thR('#b85848', x - 10, t + 5, 2, h - 10); thR(W3.ink, x + 3, y - 3, 7, 6);                // the stub, and the hole he punched
  if (!back && h > 16) { thR('#b85848', x - 6, t + 6, 6, 2); thR('#b85848', x - 6, t + 10, 7, 2); thR('#b85848', x - 6, t + 14, 5, 2); }
}
var W3_TICKET_O = { dmg: 11, r: 11, life: 2.4, draw: w03TicketDraw };

// The glass out of a signal lamp, lit, in its brass ring.
function w03LensDraw(s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), g = s.held ? s.green : s.o.green, c = g ? '#4ec575' : '#e8402f', q = Math.floor(s.age * 12) & 3;
  if (!s.held) for (var i = 4; i > 0; i--) { bx.globalAlpha = 0.55 - i * 0.1; w03Puff(x - s.vx * 0.022 * i, y, 11 - i * 2, c); }
  bx.globalAlpha = 1;
  w03Puff(x, y, 13, W3.ink); w03Puff(x, y, 11, W3.brass); thR(W3.brassL, x - 5, y - 11, 10, 2);
  w03Spun(x, y, q, [W3.brassD, -2, -11, 4, 3, W3.brassD, -2, 8, 4, 3]);
  w03Puff(x, y, 8, g ? '#24704a' : '#8a2a28'); w03Puff(x, y - 1, 6, c); thR(g ? '#c8ffd8' : '#ffd0b8', x - 4, y - 5, 5, 3); thR('#ffffff', x - 3, y - 4, 2, 2);
}
var W3_RED_O = { dmg: 11, r: 12, life: 2.5, draw: w03LensDraw }, W3_GREEN_O = { dmg: 11, r: 11, life: 2.5, green: true, draw: w03LensDraw };

// --- The Ticket Inspector ------------------------------------------------------
// s0  0 on his round, 1 the punch goes up, 2 it is stuck in the roof (hit him now: double), 3 turning round, slowly
// t0  that state's clock; t1 until he may punch again; t2 how long he has known you are behind him; s1 the second punch is still to come
var INSP_REST = 1.1;
var FOE_INSPECTOR = foeKind({
  id: 'inspector', name: 'TICKET INSPECTOR', w: 1.4, h: 2.1, hp: 5, touch: 15, score: 250, col: '#2c4078', heavy: true, stun: 1.1,
  num: { speed: 55, see: 6.5, tell: 1.0, hole: 2, holeSecs: 4, turn: 0.9, again: 1.8, both: 0 },
  vars: { office: { name: 'OFFICE INSPECTOR', hp: 6, pal: { '#222f4f': '#5a2f3c', '#c9973f': '#d8c070' }, num: { speed: 70, tell: 0.85, turn: 0.35, holeSecs: 5, both: 1 } } },
  step: function (f, dt) {
    var n = f.num, dx = w03Dx(f), dy = P.y + P.h - f.y - f.h, feet = f.y + f.h, near = Math.abs(dx) < n.see * TS && Math.abs(dy) < TS * 2.6;
    if (f.t1 > 0) f.t1 -= dt;
    f.vx = 0;
    if (!f.grounded && f.s0 === 1) f.s0 = 0;
    if (f.s0 === 0) {
      var front = f.x + f.w * 0.5 + f.facing * (f.w * 0.5 + 8), mid = f.x + f.w * 0.5 + f.facing * (f.w * 0.5 + 2 + n.hole * TS * 0.5);
      var far = (f.x - f.homeX) * f.facing > (f.leash || TS * 6);
      f.t2 = near && dx * f.facing < -f.w * 0.5 ? f.t2 + dt : 0;
      if (near && dx * f.facing > 0 && f.t1 <= 0 && f.grounded && w03Foot(mid, feet)) { f.s0 = 1; f.s1 = n.both; }
      else if (f.grounded && (!w03Foot(front, feet) || f.hitX === f.facing || far || f.t2 > 0.5)) { f.s0 = 3; f.t0 = n.turn; f.t2 = 0; }
      else if (f.grounded) f.vx = f.facing * n.speed;
    } else if (f.s0 === 1) {
      if (!foeTell(f, n.tell)) { inspPunch(f); f.s0 = 2; f.t0 = f.s1 === 1 && n.both ? 0.45 : INSP_REST; }
    } else if (f.s0 === 2) {
      f.t0 -= dt;
      if (f.t0 <= 0) {
        // The office kind goes on to punch out the other side of himself.
        if (f.s1 === 1) { f.s1 = 2; f.facing = -f.facing; f.s0 = w03Foot(f.x + f.w * 0.5 + f.facing * 60, feet) ? 1 : 0; }
        else { f.s0 = 0; f.t1 = n.again; }
      }
    } else { f.t0 -= dt; if (f.t0 <= 0) { f.facing = -f.facing; f.s0 = 0; f.t2 = 0; } }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  // Only from his round, and only at somebody in front of him: behind his back he still knows nothing.
  fire: { see: 15, near: 7, high: 5, every: 3, tell: 0.6, sight: true,
    ok: function (f) { return f.s0 === 0 && f.grounded && w03Dx(f) * f.facing > 0 && w03Level(f) && (!inspLow(f, f.fireN + 1) || w03Head(f)) && w03Room(f, 0.6, 265); },
    go: function (f) {
      if (!w03Room(f, 0, 265)) return;                              // he is nearly here: the punch, then
      var low = inspLow(f, f.fireN), feet = f.y + f.h;
      fireFlat(f.x + f.w * 0.5 + f.facing * 30, feet - (low ? W3_LOW : W3_HIGH), f.facing, low ? 250 : 265, low ? W3_ROLL_O : W3_TICKET_O);
      foeSound(f, 'w03.hop'); if (low) fxDust(f.x + f.w * 0.5 + f.facing * 26, feet, f.facing, 3); else fxPaper(f.x + f.w * 0.5 + f.facing * 26, feet - W3_HIGH, f.facing, 2);
    } },
  over: function (f, cx, cy) {
    if (!foeFiring(f)) return;
    var low = inspLow(f, f.fireN + 1); w03Held(low ? w03RollDraw : w03TicketDraw, f.x + f.w * 0.5 + f.facing * 30, f.y + f.h - (low ? W3_LOW : W3_HIGH), f.facing, cx, cy);
  },
  hit: function (f, how, dirX) {
    if (how === 'stomp') { f.s0 = 3; f.t0 = f.num.turn * 0.5; return; }                   // cap down over his spectacles
    if (f.s0 === 2 && how === 'mail') { f.hp -= 1; fxStar(f.x + f.w * 0.5, f.y + 10, 3); return; }
    if (how === 'mail' && dirX === f.facing && f.s0 < 2) { f.s0 = 3; f.t0 = 0.4; f.tellT = 0; }   // from behind: he drops it and spins round
  },
  anim: function (f) {
    if (foeOuch(f)) return 'inspector.hurt';
    if (foeFiring(f)) { f.rate = 0; return 'inspector.move'; }
    if (f.s0 === 1) { f.rate = w03Rate('inspector.punch', 0.4, f.num.tell); return 'inspector.punch'; }
    if (f.s0 === 2) { f.rate = 0.8; return 'inspector.punch'; }
    f.rate = f.s0 === 3 ? 0.35 : Math.abs(f.vx) > 1 ? f.num.speed / 60 : 0;
    return 'inspector.move';
  }
});
function inspLow(f, n) { return !((n + Math.round(f.homeX / TS)) & 1); }
function inspHit(f, x, feet) { if (w03Hits(x, feet - 44, x + 36, feet + 4)) playerHurt(12, f.facing); }
function inspPunch(f) {
  var w = f.num.hole * TS, x = f.facing > 0 ? f.x + f.w + 2 : f.x - 2 - w, feet = f.y + f.h, r = 34;
  foeSound(f, 'w03.punch'); feelHit(0.3, x + w * 0.5, feet);
  w03Each(inspHit, f, f.facing > 0 ? x - 2 : x + w - r, feet);
  if (w03Punch(x, feet, f.num.hole, f.num.holeSecs)) { fxPaper(x + w * 0.5, feet - 6, f.facing, 8); fxChips(x + w * 0.5, feet, 5, W3.steel); }
}

// --- The Coupler -----------------------------------------------------------------
// It lives in the gap between two carriages, on a chain. He comes near: it rattles and climbs to the roof he is on, whichever that is, jaws
// opening; then it goes for where he is, as far as the chain lets it, snaps, and is dragged back into its gap (Evrtek, 01-01: "more menacing").
// s0  0 shut and resting: a step like any other, 1 rattling and climbing, 2 the lunge, 3 jammed open by a letter: a step for three seconds,
//     4 snapped shut at the end of its chain, 5 dragged back
// Shut, its top is level with the roof beside it; the level puts its feet one row below that roof.
// n0 its foot at home, px; n1 the carriage it hangs from, as a number in Things; v0 v1 how far its foot is from home; t1 how high the chain bends;
// vx vy the lunge; s1 it has bitten on this lunge
var COUP_SHUT = 40, COUP_OPEN = 64;
var FOE_COUPLER = foeKind({
  id: 'coupler', name: 'COUPLER', w: 2, h: 1.25, hp: 4, touch: 0, score: 200, col: '#444458', heavy: true, flies: true, stomp: 'solid', ducks: true,
  num: { see: 13, open: 0.8, climb: 7.4, reach: 6, speed: 600, hold: 0.35, back: 620, rest: 0.9, jam: 3, bite: 15 },
  revive: function (f) { f.def = foeDef(f.kind, f.v); f.y = f.py = Math.round(f.homeY / TS) * TS; f.n0 = f.y + COUP_SHUT; f.h = COUP_SHUT; f.t0 = 0.2; f.n1 = -1; },
  step: function (f, dt) {
    var n = f.num, i, t, h, dx = w03Dx(f), ox, oy, feet, want, home;
    if (f.s2 === 0) {                                     // whose hook is it?
      f.s2 = 1;
      for (i = 0; i < Things.n && f.n1 < 0; i++) { t = Things.a[i]; if (t.kind === TH_CARRIAGE && Math.abs(t.homeY - f.n0 + COUP_SHUT) < 20 && (Math.abs(t.homeX - f.homeX - f.w) < TS * 1.6 || Math.abs(t.homeX + t.w - f.homeX) < TS * 1.6)) f.n1 = i; }
    }
    t = f.n1 >= 0 ? Things.a[f.n1] : null;
    if (t && t.s0 === 5) { foeHurt(f, 99, -1, 'crash'); return; }
    ox = t ? t.x - t.homeX : 0; oy = t ? t.y - t.homeY : 0; feet = P.y + P.h - f.n0 - oy;
    if (f.s0 === 0) {
      f.t0 -= dt;
      if (f.t0 <= 0 && Math.abs(dx) < n.see * TS && feet > -n.climb * TS - 8 && feet < TS * 2) { f.s0 = 1; f.t1 = 0; f.s1 = 0; foeSound(f, 'w03.jaw'); }
    } else if (f.s0 === 1) {
      f.facing = dx >= 0 ? 1 : -1;
      if (f.age % 9 === 0) foeSound(f, 'w03.lid');         // the chain
      if (P.grounded || f.t1 === 0) {                      // the roof he stands on; right over its gap it stays down, and he can still run across
        want = Math.max(-n.climb * TS, Math.min(0, feet));
        if (Math.abs(dx) > TS * 2.2 || want < -TS * 2.5) f.t1 = want;
      }
      f.v1 += Math.max(-640 * dt, Math.min(640 * dt, f.t1 - f.v1));
      if (!foeTell(f, n.open)) coupGo(f, feet);
    } else if (f.s0 === 2) {
      f.v0 += f.vx * dt; f.v1 += f.vy * dt; f.t0 -= dt;
      if (f.t0 <= 0) { f.s0 = 4; f.t0 = n.hold; coupSnap(f); }
    } else if (f.s0 === 4) { f.t0 -= dt; if (f.t0 <= 0) f.s0 = 5; }
    else if (coupHome(f, n.back * (f.s0 === 3 ? 1.6 : 1) * dt)) {
      if (f.s0 === 5) { f.s0 = 0; f.t0 = n.rest; }
      else { f.t0 -= dt; if (f.t0 <= 0) { f.t0 = n.rest; f.s0 = 0; } }
    }
    home = Math.abs(f.v0) < 3 && f.v1 > -3;
    h = f.s0 === 1 ? COUP_SHUT + (COUP_OPEN - COUP_SHUT) * Math.min(1, foeTelling(f) * 1.6) : f.s0 === 2 || f.s0 === 3 ? COUP_OPEN : COUP_SHUT;
    f.def = !home ? COUP_OUT : f.s0 === 3 ? COUP_JAMMED : foeDef(f.kind, f.v);      // jammed at home, he stands in its mouth, level with the roof
    f.h += Math.max(-12, Math.min(home ? 3 : 8, h - f.h));
    f.x = f.homeX + ox + f.v0 + (f.s0 === 1 || f.s0 === 4 || (f.s0 === 3 && home && f.t0 < 0.6) ? (f.age & 2) - 1 : 0);
    f.y = f.n0 - f.h + oy + f.v1;
    if (f.s0 !== 2) f.vx = f.vy = 0;
    f.grounded = false;
    if (f.s0 === 2) w03Each(coupHit, f);
  },
  hit: function (f, how) {
    if (how === 'stomp') { if (f.s0 !== 3) { f.s0 = 5; f.tellT = 0; } return true; }              // a boot on the nose: back into its gap
    if (how === 'mail' && (f.s0 === 1 || f.s0 === 2)) { f.s0 = 3; f.t0 = f.num.jam; f.tellT = 0; foeSound(f, 'w03.jam'); fxPaper(f.x + f.w * 0.5, f.y + 12, 0, 4); }
  },
  anim: function (f) { return f.s0 === 3 || (f.hurtT > 0 && f.s0 !== 2) ? 'coupler.hurt' : 'coupler.move'; },
  paint: function (f, cx, cy) {
    var k = foeTelling(f), fr = f.s0 === 1 ? (k < 0.2 ? 0 : k < 0.45 ? 1 : 2) : f.s0 === 2 ? (f.t0 < 0.05 ? 1 : 2) : f.s0 === 4 ? (f.t0 > f.num.hold - 0.14 ? 3 : 4) : f.s0 === 5 ? 5 : -1;
    if (!f.alive || fr < 0) return false;
    return sprDraw(bx, 'coupler.snap', fr, Math.round(f.x - cx + f.w * 0.5), Math.round(f.y - cy + f.h), f.facing < 0);
  },
  under: function (f, cx, cy) {
    if (!f.alive || (Math.abs(f.v0) < 3 && f.v1 > -3)) return;
    var hx = f.x + f.w * 0.5 - cx, hy = f.y + f.h - 15 - cy, x = hx - f.v0, y = hy - f.v1, top = Math.min(y, y + f.t1), pull = f.s0 === 4 || f.s0 === 2;
    if (Math.abs(f.v0) < 8) { coupLinks(x, y, x, hy, 0, 0); return; }      // in its gap: straight up and down
    coupLinks(x, y, x, top, 0, 0);
    coupLinks(x, top, hx - f.facing * 24, hy, pull ? 0 : 9, 1);
  }
});
var COUP_JAMMED = foeMerge(foeDef(FOE_COUPLER), { brim: COUP_OPEN - COUP_SHUT });
var COUP_OUT = foeMerge(foeDef(FOE_COUPLER), { stomp: 'bounce', stun: 0 });
// Where he is when it goes, and a little further the way he runs: a jump, or a step back out of reach, and it bites the air.
function coupGo(f, feet) {
  var n = f.num, dx = w03Dx(f) + P.vx * 0.1, dy = (P.grounded ? Math.max(-n.climb * TS, Math.min(0, feet)) : f.t1) - f.v1, d;      // along the roof, never up after him: a jump clears it
  dy = Math.max(-TS * 3, Math.min(TS * 3, dy));
  if (Math.abs(dx) < TS * 1.2 && dy > -TS) dy = -TS * 0.6;               // he is right over it: straight up, just over the roof
  d = Math.max(1, Math.sqrt(dx * dx + dy * dy)); dx /= d; dy /= d; d = Math.max(TS * 2, Math.min(n.reach * TS, d + TS * 0.8));
  f.s0 = 2; f.s1 = 0; f.t0 = d / n.speed; f.vx = dx * n.speed; f.vy = dy * n.speed;
  foeSound(f, 'w03.punch');
}
// One step of the way back: along the roof, then down the gap. True when it is there.
function coupHome(f, by) {
  if (f.v0) { f.v0 = Math.abs(f.v0) <= by ? 0 : f.v0 - by * (f.v0 > 0 ? 1 : -1); f.v1 += (f.t1 - f.v1) * 0.2; return false; }
  if (f.v1) { f.v1 = Math.abs(f.v1) <= by ? 0 : f.v1 - by * (f.v1 > 0 ? 1 : -1); return false; }
  return true;
}
// Iron links from one point to another, one flat and one on its edge, hanging down by sag in the middle.
function coupLinks(x0, y0, x1, y1, sag, from) {
  var dx = x1 - x0, dy = y1 - y0, n = Math.floor(Math.sqrt(dx * dx + dy * dy) / 9), i, x, y, a = litCol('#8a93a8'), b = litCol('#565e74');
  for (i = from; i <= n; i++) {
    x = Math.round(x0 + dx * i / Math.max(1, n)); y = Math.round(y0 + dy * i / Math.max(1, n) + Math.sin(i / Math.max(1, n) * Math.PI) * sag);
    if (i & 1) { thR(W3.ink, x - 6, y - 5, 12, 10); thR(a, x - 5, y - 4, 10, 8); thR(b, x - 5, y + 2, 10, 2); thR(W3.ink, x - 2, y - 2, 4, 4); }
    else { thR(W3.ink, x - 5, y - 3, 10, 6); thR(a, x - 4, y - 2, 8, 2); thR(b, x - 4, y, 8, 2); }
  }
}
function coupHit(f) {
  if (f.s1 && !Duo.on) return;
  if (!w03Hits(f.x + 6, f.y + 8, f.x + f.w - 6, f.y + f.h - 2)) return;
  P.onHat = -1;
  if (playerHurt(f.num.bite, f.vx >= 0 ? 1 : -1)) { f.s1 = 1; f.t0 = Math.min(f.t0, 0.04); }
}
function coupSnap(f) {
  foeSound(f, 'w03.snap'); feelHit(0.3, f.x + f.w * 0.5, f.y); fxSpark(f.x + f.w * (f.facing > 0 ? 0.9 : 0.1), f.y + 18, f.facing, 7);
  w03Each(coupHit, f);
  for (var i = 0; i < Foes.n; i++) { var g = Foes.a[i]; if (g !== f && g.alive && !g.def.boss && g.kind !== FOE_COUPLER && aabbOverlap(f, g)) foeHurt(g, 3, 1, 'snap'); }
}

// --- The Luggage Rack ----------------------------------------------------------------
// s0  0 luggage, 1 the lid lifts, 2 hopping after him, 3 the lid goes back, 4 the bite, 5 empty and out of breath
// t0  that state's clock; s1 it stands on another one; n0 the last step something stood on it
// From a distance: the lid comes up, out flies a boot or a sock, and if it was luggage it is luggage again. Who, me?
var FOE_SUITCASE = foeKind({
  id: 'suitcase', name: 'LUGGAGE RACK', w: 1.5, h: 1.3, hp: 3, score: 150, col: '#885040', stun: 1.2, blastWakes: true, wake: 0,
  touch: function (f) { return f.s0 <= 1 ? 0 : 12; },
  num: { see: 5, wakeT: 0.8, tell: 0.8, hop: 190, up: 430, pause: 0.32, reach: 2.7, rest: 0.95, again: 0 },
  vars: { dusty: { name: 'DUSTY SUITCASE', hp: 4, pal: null, num: { see: 3.2, hop: 150, pause: 0.45, again: 8 } } },
  untouchable: function (f) { return f.s0 === 0; },
  fire: { see: 15, near: 5.2, high: 6, every: 3.2, tell: 0.6, sight: true,
    ok: function (f) {                                              // not with another one on its lid, nor up on one: it would sink into it
      if (!f.grounded || (f.s0 !== 0 && f.s0 !== 2) || f.s1 || f.age - f.n0 < 4) return false;
      f.n1 = w03Level(f) && (f.fireN + 1 + Math.round(f.homeX / TS)) % 3 > 0 ? 1 : 0;      // two boots to every sock; chosen now, and that is what he sees in its mouth
      if (!f.n1) { var to = w03Under(P.x + P.w * 0.5); if (w03Pierces(f.x + f.w * 0.5, f.y - 4, to.x, to.y, 1.1, 900)) return false; }
      return w03Head(f) && w03Room(f, 0.6, 250);
    },
    go: function (f) {
      var x = f.x + f.w * 0.5 + f.facing * 14, feet = f.y + f.h, to;
      if (!w03Room(f, 0, 250)) return;                              // he is here already: then the teeth
      if (f.n1) { fireFlat(x + f.facing * 12, feet - W3_LOW, f.facing, 250, W3_SHOE_O); fxDust(x, feet, f.facing, 3); }
      else { to = w03Under(fireLead(1.1, 0.8)); if (w03Pierces(x, f.y - 4, to.x, to.y, 1.1, 900)) return; fireLob(x, f.y - 4, to.x, to.y, 1.1, W3_SOCK_O); }
      foeSound(f, 'w03.hop');
    } },
  over: function (f, cx, cy) {
    if (!foeFiring(f)) return;
    var x = f.x + f.w * 0.5;
    if (f.n1) w03Held(w03ShoeDraw, x + f.facing * 26, f.y + f.h - W3_LOW, f.facing, cx, cy); else w03Held(w03SockDraw, x + f.facing * 8, f.y - 12, f.facing, cx, cy);
  },
  step: function (f, dt) {
    var n = f.num, dx = w03Dx(f), dist = Math.abs(dx), dir = dx >= 0 ? 1 : -1, dy = Math.abs(P.y + P.h - f.y - f.h), under = f.age - f.n0 < 3;
    if (f.s0 === 0) { f.vx = 0; if (dist < n.see * TS && dy < TS * 4.5) suitWake(f); }
    else if (f.s0 === 1) { f.vx = 0; f.facing = dir; if (!foeTell(f, n.wakeT)) { f.s0 = 2; f.t0 = 0.1; } }
    else if (f.s0 === 2) {
      if (f.grounded) {
        f.vx = 0; f.t0 -= dt;
        if (n.again && dist > n.again * TS && !f.s1) { f.s0 = 0; fxCloud(f.x + f.w * 0.5, f.y + f.h, 1, 3); foeSound(f, 'w03.lid'); }     // back to sleep, in the dust
        else if (f.t0 <= 0 && !under) {
          f.facing = dir;
          if (dist < n.reach * TS && dy < TS * 3.2) { f.s0 = 3; foeSound(f, 'w03.lid'); }
          else if (dist < TS * 16) {
            var block = f.hitX === dir || suitAhead(f, dir), land = f.x + f.w * 0.5 + dir * (block ? 60 : 66);
            if (block || w03Foot(land, f.y + f.h + (f.s1 ? f.h : 0)) || w03Foot(land, f.y + f.h + TS)) {
              f.vx = dir * (block ? 130 : n.hop); f.vy = block ? -640 : -n.up; f.t0 = n.pause; f.grounded = false; f.ride = null; foeSound(f, 'w03.hop');
            }
          }
        }
      }
    } else if (f.s0 === 3) {
      f.vx = 0;
      if (!foeTell(f, n.tell)) {
        f.s0 = 4; f.t0 = 0; f.facing = dir;
        f.vx = f.facing * (w03Foot(f.x + f.w * 0.5 + f.facing * 86, f.y + f.h) || f.s1 ? 370 : 60); f.vy = -330; f.grounded = false; f.ride = null;
        foeSound(f, 'w03.chomp');
      }
    } else if (f.s0 === 4) { f.t0 += dt; if (f.grounded && f.t0 > 0.05) { f.s0 = 5; f.t0 = n.rest; f.vx = 0; foeSound(f, 'w03.chomp'); fxPaper(f.x + f.w * 0.5, f.y + 6, f.facing, 3); } }
    else { f.vx = 0; f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 2; f.t0 = 0.15; } }
    foeGravity(f, dt, TUNE.dogGravity);
    suitStack(f);
  },
  hit: function (f, how) {
    if (f.s0 === 0) { if (foeFiring(f)) { f.s0 = 2; f.t0 = 0.3; } else suitWake(f); return 'block'; }       // a letter wakes it, and does not spoil its throw
    if (how === 'stomp') { f.s0 = 2; f.t0 = 0.4; foeSound(f, 'w03.lid'); return; }        // the lid slams on its own sock
    if (how === 'mail' && f.s0 === 3) { f.s0 = 5; f.t0 = f.num.rest; f.tellT = 0; foeSound(f, 'boxEat'); }     // straight into the open mouth: it chokes
  },
  anim: function (f) {
    if (foeOuch(f)) return 'suitcase.hurt';
    if (foeFiring(f)) { f.rate = w03Rate('suitcase.bite', 0.49, f.def.fire.tell); return 'suitcase.bite'; }
    if (f.s0 === 1) { f.rate = w03Rate('suitcase.bite', 0.49, f.num.wakeT); return 'suitcase.bite'; }
    if (f.s0 === 3) { f.rate = w03Rate('suitcase.bite', 0.49, f.num.tell); return 'suitcase.bite'; }
    if (f.s0 === 4) { f.rate = 0; return 'suitcase.bite'; }
    if (f.s0 === 5) { f.rate = f.t0 > f.num.rest - 0.3 ? 1 : 0; return 'suitcase.bite'; }
    return 'suitcase.move';
  },
  shine: function (f) { if (typeof w8Dusty === 'function') w8Dusty(f); },      // in the dark of world 8
  // Asleep it is the first frame, and every couple of seconds, for a blink, the second: that is the whole clue.
  paint: function (f, cx, cy) {
    if (f.s0 !== 0 || !f.alive || foeFiring(f)) return false;
    var c = f.age % 156;
    return sprDraw(bx, 'suitcase.move', c < 9 || (c > 16 && c < 22) ? 1 : 0, Math.round(f.x - cx) + f.w * 0.5, Math.round(f.y - cy) + f.h, false, f.def.pal);
  }
});
foeDef(FOE_SUITCASE, 'dusty').pal = SUIT_DUSTY;
function suitWake(f) { if (f.s0 === 0) { f.s0 = 1; foeSound(f, 'w03.lid'); if (f.num.again) fxCloud(f.x + f.w * 0.5, f.y + f.h * 0.4, w03Dx(f) > 0 ? 1 : -1, 4); } }
function suitAhead(f, dir) {
  for (var i = 0; i < Foes.n; i++) {
    var g = Foes.a[i];
    if (g === f || g.kind !== FOE_SUITCASE || !g.alive || Math.abs(g.y - f.y) > 12) continue;
    var gap = dir > 0 ? g.x - f.x - f.w : f.x - g.x - g.w;
    if (gap > -20 && gap < 30) return true;
  }
  return false;
}
// One lands on another and stays there: three of them are a wall, taller than one jump.
function suitStack(f) {
  f.s1 = 0;
  if (f.vy < 0 || f.s0 === 0) return;
  for (var i = 0; i < Foes.n; i++) {
    var g = Foes.a[i];
    if (g === f || g.kind !== FOE_SUITCASE || !g.alive) continue;
    if (Math.min(f.x + f.w, g.x + g.w) - Math.max(f.x, g.x) < 12) continue;
    if (f.y + f.h < g.y - 1 || f.py + f.h > g.py + 12 || f.y > g.y) continue;
    f.y = g.y - f.h; f.vy = 0; f.grounded = true; f.s1 = 1; g.n0 = g.age;
    if (g.x !== g.px && Math.abs(g.x - g.px) < 14) f.x += g.x - g.px;
    return;
  }
}

// --- The Signal Arm ---------------------------------------------------------------------
// s0  0 the lamp has changed and the arms are drawn in: both ways are open, 1 the arms are out
// s1  0 red: they shut the LOW way (jump over), 1 green: they shut the HIGH way (run under)
// n0  how far the arms are out, n1 where they point: 1 down to the floor, -1 up
var SIG_ARM = 56, SIG_PIVOT = 78;
var FOE_SIGNAL = foeKind({
  id: 'signal', name: 'SIGNAL ARM', w: 0.8, h: 3.5, hp: 4, touch: 0, score: 200, wake: 1250, col: '#c8402f', heavy: true, stun: 1.6, ducks: true,
  num: { tell: 0.9, hold: 1.5, hurt: 15 },
  revive: function (f) { f.n1 = -0.4; },
  // While its arms are out, and they go on meanwhile: red runs down an arm and comes along the floor, green comes straight from the lamp.
  fire: { see: 15, near: 6, high: 5, every: 2.3, tell: 0.6, sight: true, hold: false,
    ok: function (f) { f.facing = w03Dx(f) > 0 ? 1 : -1; return f.s0 === 1 && f.t0 > 0.75 && f.grounded && w03Level(f) && (f.s1 || w03Head(f)) && w03Room(f, 0.6, 265); },
    go: function (f) {
      var d = f.facing; if (w03Dx(f) * d < 0 || !w03Room(f, 0, 265)) return;
      var x = f.x + f.w * 0.5, feet = f.y + f.h;
      fireFlat(x + d * (f.s1 ? 20 : 66), feet - (f.s1 ? W3_HIGH : W3_LOW), d, f.s1 ? 265 : 250, f.s1 ? W3_GREEN_O : W3_RED_O);
      foeSound(f, 'w03.jet');
    } },
  over: function (f, cx, cy) {
    var k = foeFiring(f), d = f.facing; if (!k) return;
    W3_HELD.green = !!f.s1; k = Math.min(1, k * 1.3);
    w03Held(w03LensDraw, f.x + f.w * 0.5 + d * (f.s1 ? 20 : 14 + 52 * k), f.y + f.h - (f.s1 ? W3_HIGH : SIG_PIVOT - (SIG_PIVOT - W3_LOW) * k), d, cx, cy);
  },
  step: function (f, dt) {
    f.vx = 0;
    if (f.s0 === 0) {
      if (!foeTell(f, f.num.tell)) { f.s0 = 1; f.t0 = f.num.hold; foeSound(f, 'w03.arm'); feelHit(0.12, f.x + f.w * 0.5, f.y + f.h); if (!f.s1) for (var k = -1; k < 2; k += 2) fxDust(f.x + f.w * 0.5 + k * 54, f.y + f.h, k, 3); }
    } else {
      var dx = w03Dx(f);                                    // somebody comes running: it keeps them out until its lens has gone
      if (f.t0 > 0.8 || f.fireT > 0 || dx * P.vx >= 0 || Math.abs(P.vx) < 200 || Math.abs(dx) < TS * 13 || Math.abs(dx) > TS * 20) f.t0 -= dt;
      if (f.t0 < f.num.hold - 0.06) w03Each(sigTouch, f);
      if (f.t0 <= 0) { f.s0 = 0; f.s1 ^= 1; foeSound(f, 'w03.lamp'); }
    }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how) {
    if (how === 'stomp') { f.s0 = 0; f.tellT = 0; return; }
    if (how === 'mail') { f.s0 = 0; f.s1 ^= 1; f.tellT = 0; foeSound(f, 'w03.lamp'); }      // the lamp changes its mind
  },
  anim: function (f) { return foeOuch(f) && f.stunT > 0 ? 'signal.hurt' : f.s1 ? 'signal.move' : 'signal.drop'; },
  paint: function (f, cx, cy) {
    if (!f.alive || f.stunT > 0) return false;
    var c = SPR.clips['signal.drop'], x = Math.round(f.x - cx + f.w * 0.5), y = Math.round(f.y - cy + f.h);
    // the bare post: the second frame of the painted drop, green when the lamp is
    if (!c || !sprDraw(bx, 'signal.drop', Math.round((c.frames - 1) * 0.2), x, y, false, f.s1 ? SIG_GREEN : null)) return false;
    var wantOut = f.s0 ? 1 : 0.42, wantTo = f.s0 ? (f.s1 ? -1 : 1) : (f.s1 ? 1.15 : -1.3), go = f.s0 ? 0.5 : 0.12;
    f.n0 += (wantOut - f.n0) * go; f.n1 += (wantTo - f.n1) * go;
    var shake = f.s0 === 0 && foeTelling(f) > 0.4 ? (f.age & 2) - 1 : 0;
    sigArm(x - 12, y - SIG_PIVOT, -1, f.n0, f.n1, shake); sigArm(x + 12, y - SIG_PIVOT, 1, f.n0, f.n1, shake);
    return true;
  }
});
var SIG_GREEN = { '#c8402f': '#4ec575' };
// From the lamp out to its tip: SIG_ARM px across, and as far down as the floor or as far up.
function sigArm(x, y, side, out, to, shake) {
  var n = 13, i, px, py;
  for (var pass = 0; pass < 2; pass++) for (i = 0; i <= n; i++) {
    px = Math.round(x + side * SIG_ARM * out * i / n * (Math.abs(to) > 1 ? 0.55 : 1)); py = Math.round(y + to * 68 * out * i / n + (i > 3 ? shake : 0));
    if (!pass) thR(W3.ink, px - 5, py - 5, 10, 11);
    else { var red = (i >> 1) & 1; thR(litCol(red ? '#c8402f' : '#f3e3c3'), px - 3, py - 3, 6, 7); thR(litCol(red ? '#e8674a' : '#fff6dc'), px - 3, py - 3, 6, 2); thR(litCol(red ? '#8a2a28' : '#b09c90'), px - 3, py + 2, 6, 2); }      // lacquer, lit along the top, the tones of his sheet
  }
}
function sigTouch(f) {
  var x = f.x + f.w * 0.5, y = f.y + f.h - SIG_PIVOT, to = f.s1 ? -1 : 1, i, s, px, py;
  for (s = -1; s < 2; s += 2) for (i = 2; i <= 13; i++) {
    px = x + s * (12 + SIG_ARM * i / 13); py = y + to * 68 * i / 13;
    if (w03Hits(px - 3, py - 4, px + 3, py + 4)) { if (playerHurt(f.num.hurt, w03Dx(f) >= 0 ? 1 : -1)) foeSound(f, 'w03.arm'); return; }
  }
}

// --- The Track Cart -----------------------------------------------------------------------
// Two rats and a heap of coal. It waits out of sight until he is `trig` tiles past it, then it is behind him until something stops it.
// s0  0 waiting, 1 chasing, 2 pumping for a rush, 3 the rush, 4 out of puff, 5 turning round, 6 over the edge
// v0 its speed; t0 the state's clock; t1 to the next coal; t2 the throw's picture; s1 1 while winding up a coal
var FOE_HANDCAR = foeKind({
  id: 'handcar', name: 'TRACK CART', w: 2.6, h: 1.9, hp: 4, touch: 18, score: 300, col: '#5c3430', heavy: true, stun: 0.3, wake: 1400,
  num: { trig: 13, pace: 0.96, coal: 2.4, tell: 0.8, rush: 560, rest: 1.2, hurt: 12 },
  revive: function (f) { f.facing = 1; f.t1 = 1.2; },
  untouchable: function (f) { return f.s0 === 0; },
  step: function (f, dt) {
    var n = f.num, dx = w03Dx(f), ahead = dx * f.facing, gap = ahead - f.w * 0.5 - P.w * 0.5, want = 0, run = TUNE.maxRun, wasV = f.v0;
    w03Coals();
    if (f.t2 > 0) f.t2 -= dt;
    if (f.s0 === 0) { f.vx = 0; if (dx > n.trig * TS && dx < (n.trig + 12) * TS) { f.s0 = 1; f.v0 = run * 0.8; foeSound(f, 'w03.lamp'); } foeGravity(f, dt, TUNE.dogGravity); return; }
    if (Math.abs(dx) > TS * 30) { f.x = f.px = f.homeX; f.y = f.py = f.homeY; f.s0 = 0; f.s1 = 0; f.v0 = f.vx = f.vy = 0; f.facing = 1; f.tellT = 0; f.t1 = 1.2; return; }      // he started again somewhere else: so does it
    if (f.s0 === 6) { f.vx = f.facing * f.v0; foeGravity(f, dt, TUNE.dogGravity); f.t0 += dt; if (f.t0 > 0.32 || f.grounded) cartCrash(f); return; }
    if (f.s0 === 1) {
      want = gap > TS * 8 ? run * 1.6 : gap > TS * 5.4 ? run * 1.25 : gap > TS * 4.4 ? run * n.pace : Math.min(run * n.pace, Math.max(0, gap / TS * 90));
      if (f.s1) {                                                            // a lump of coal, without slowing down
        if (!foeTell(f, n.tell)) { f.s1 = 0; f.t1 = n.coal; f.t2 = 0.4; cartThrow(f); }
      } else if (gap < TS * 4 && gap > -f.w && f.grounded) { f.s0 = 2; foeSound(f, 'w03.pump'); }
      else { f.t1 -= dt; if (f.t1 <= 0 && gap > TS * 4 && gap < TS * 15) f.s1 = 1; }
      if (ahead < -TS * 3.5 && f.grounded) { f.s0 = 5; f.t0 = 0.6; f.s1 = 0; }
    } else if (f.s0 === 2) {
      want = gap > TS * 3 ? Math.min(run * 0.8, Math.abs(P.vx)) : 0;
      if ((f.age & 7) === 0) fxSpark(f.x + (f.facing > 0 ? 10 : f.w - 10), f.y + f.h - 4, -f.facing, 2);
      if (!foeTell(f, n.tell)) { f.s0 = 3; f.t0 = 0.55; f.v0 = n.rush; foeSound(f, 'w03.pump'); fxDust(f.x + f.w * 0.5, f.y + f.h, -f.facing, 6); }
    } else if (f.s0 === 3) { want = n.rush; f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 4; f.t0 = n.rest; } }
    else if (f.s0 === 4) { f.t0 -= dt; want = 0; if (f.t0 <= 0) { f.s0 = ahead < 0 ? 5 : 1; f.t0 = 0.6; f.t1 = Math.max(f.t1, 1); } }
    else { f.t0 -= dt; if (f.t0 <= 0) { f.facing = -f.facing; f.s0 = 1; } }
    if (f.s0 !== 3) f.v0 = approach(f.v0, want, (want > f.v0 ? 620 : 760) * dt);
    f.vx = f.facing * f.v0;
    if (f.v0 > 120 && f.age % Math.max(9, Math.round(4200 / f.v0)) === 0) foeSound(f, 'w03.pump');

    // The end of the line. A small gap it hops; a big one it does not see.
    if (f.grounded && f.v0 > 60) {
      var nose = f.x + f.w * 0.5 + f.facing * (f.w * 0.5 - 10), feet = f.y + f.h, k;
      if (!w03Foot(nose, feet)) {
        for (k = 1; k <= 7; k++) if (w03Foot(nose + f.facing * k * TS * 0.5, feet)) break;
        if (k <= 7 && f.v0 > 200) { f.vy = -400; f.grounded = false; f.ride = null; }
        else if (f.v0 > 200 || f.s0 === 3) { f.s0 = 6; f.t0 = 0; f.vy = -160; f.ride = null; f.grounded = false; foeSound(f, 'dogSnap'); }
        else { f.vx = 0; f.v0 = 0; }
      }
    }
    foeGravity(f, dt, TUNE.dogGravity);
    if (f.hitX === f.facing && wasV > 150) cartCrash(f);
  },
  hit: function (f, how) { if (how === 'mail') { f.v0 *= 0.62; if (f.s0 === 3) { f.s0 = 4; f.t0 = f.num.rest; } } else if (how === 'stomp') { f.v0 = 380; f.s1 = 0; f.s0 = 4; f.t0 = f.num.rest; }      // a boot on it: it shoots out from under him
  },
  dead: function (f) { fxChips(f.x + f.w * 0.5, f.y + f.h * 0.6, 10, W3.ink); },
  anim: function (f) {
    if (f.stunT > 0) return 'handcar.hurt';
    if (f.s1) { f.rate = w03Rate('handcar.throw', 0.4, f.num.tell); return 'handcar.throw'; }
    if (f.t2 > 0) return 'handcar.throw';
    if (f.hurtT > 0) return 'handcar.hurt';
    f.rate = f.s0 === 2 ? 2.2 : Math.min(2.2, f.v0 / 260);
    return 'handcar.move';
  },
  paint: function (f) { return f.s0 === 0 && f.alive; }                        // nobody has seen it yet
});
function cartCrash(f) {
  foeSound(f, 'w03.crash'); feelShake(0.5); fxBlast(f.x + f.w * 0.5, f.y + f.h * 0.6, 46);
  foeHurt(f, 99, f.facing, 'crash');
}
function cartThrow(f) {
  var x = f.x + f.w * 0.5, y = f.y - 12, to = P.x + P.w * 0.5 + Math.max(-420, Math.min(420, P.vx));
  foeSound(f, 'droneDive');
  w03Coal(x, y, to, P.y + P.h, 1.15, f.num.hurt, 3);
}

// --- Coal, for the cart and for the boss ---------------------------------------------------
// It flies in an arc that comes down where its mark is, in `secs`. A letter sends it home.
function w03CoalLand(s) { fxChips(s.x, s.y, 6, W3.ink); fxSpark(s.x, s.y, 0, 4); fxDust(s.x, s.y, 1, 2); fxDust(s.x, s.y, -1, 2); sfx('w03.coal', s.x, s.y); }
function w03CoalDraw(s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), q = Math.floor(s.age * 14) & 3;
  if (!s.sent && s.toY && s.y < s.toY - 20) {                                  // where it will come down: a mark that closes in
    var mx = Math.round(s.toX - cx), my = Math.round(s.toY - cy), k = Math.max(0, Math.min(1, 1 - s.age / s.secs)), r = Math.round(10 + 18 * k);
    thR(W3.ink, mx - r - 4, my - 14, 16, 14); thR(W3.ink, mx + r - 12, my - 14, 16, 14);
    thR('#ffcf3f', mx - r - 2, my - 12, 4, 10); thR('#ffcf3f', mx - r - 2, my - 5, 12, 3); thR('#ffcf3f', mx + r - 2, my - 12, 4, 10); thR('#ffcf3f', mx + r - 10, my - 5, 12, 3); thR('#ff7a3a', mx - 4, my - 4, 8, 3);
  }
  for (var i = 3; i > 0; i--) { bx.globalAlpha = 0.5 - i * 0.12; w03Puff(x - s.vx * 0.016 * i, y - s.vy * 0.016 * i, s.r * (1 - i * 0.2), s.sent ? '#ffd97a' : '#e0502c'); }
  bx.globalAlpha = 1;
  if (!s.sent && s.o.back) { bx.strokeStyle = '#ffd24a'; bx.lineWidth = 2; bx.beginPath(); bx.arc(x, y, Math.round(s.r + 6 + 2 * Math.sin(s.age * 14)), 0, Math.PI * 2); bx.stroke(); }   // the ring says: send it back
  w03Puff(x, y, s.r + 3, s.sent ? '#ffd97a' : '#f0a840'); w03Puff(x, y, s.r + 1, W3.ink); w03Puff(x, y, s.r - 2, '#444458', '#6c7488');
  thR('#ff7a3a', x - 5 + q * 2, y - 2, 4, 3); thR('#ffd97a', x + 1 - q, y + 3 - q, 3, 3);
}
var W3_COAL = {};
function w03Coal(x, y, toX, toY, secs, dmg, back) {
  var key = dmg + '/' + back, o = W3_COAL[key] || (W3_COAL[key] = { dmg: dmg, r: 11, g: 1050, life: 6, back: back > 0, backDmg: back, coal: true, draw: w03CoalDraw, land: w03CoalLand });
  var s = shotFire(x, y, (toX - x) / secs, (toY - 11 - y) / secs - 0.5 * o.g * secs, 0, o);
  if (s) { s.toX = toX; s.toY = toY; s.secs = secs; }
  return s;
}
// Carriages have no tiles, so a shot does not know it has hit one.
function w03Coals() {
  for (var i = 0; i < Shots.n; i++) {
    var s = Shots.a[i];
    if (!s.o.coal || s.sent || s.vy <= 0 || s.life <= 0) continue;
    var y = surfaceBelow(s.x, s.y - 14, 14 + s.r);
    if (y >= 0 && s.y + s.r >= y) { w03CoalLand(s); s.life = 0; }
  }
}
