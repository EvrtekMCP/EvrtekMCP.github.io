'use strict';
// World 7, Storm Moor. The boss of this world.
//
// THE WEATHERCOCK. Copper all over: letters ring off him. The one soft thing
// about him is his comb, and he only brings it down to where a letter can reach
// it with his beak in the roof. That pose is the same in all three rounds; what
// changes is how he is got into it.
//
//   1  He crows and the wind turns; then he pecks at where the carrier stood.
//      The question: which way will the wind take my jump?
//   2  He goes up on the windward side and throws copper feathers down the wind,
//      low and high, and then comes down beak first.
//      The question: over this one, or under it?
//   3  Both of these, one out of the other, and then he crows the wind up out of the ground, and the lightning takes whatever
//      is highest. In an arch, or flat on his boots, the carrier is not.
//      The question: who is the tallest thing on this roof?
//
// His arena is a flat roof 30 columns wide with an arch three columns deep and
// three rows high at each end, and one `wind` over all of it, which he drives.
//
// s0 what he is doing (WC_*)   t0 time left in it   s2 which beat of the round
// n0 the way he pecks or throws   n1 how many times round   v0, v1 from and to
// alt how far off the roof he is, px.  ax0, ax1 the walls.

var WC_IDLE = 0, WC_CROW = 1, WC_CROWS = 2, WC_AIM = 3, WC_LUNGE = 4, WC_STUCK = 5, WC_PULL = 6, WC_FLY = 7,
    WC_FEATHER = 8, WC_THROW = 9, WC_CALL = 10, WC_STORM = 11, WC_GLOAT = 12;
var WC_SINK = 26;              // his spike goes this far into the roof
var WC_BEAK = 132;             // px in front of him that the beak comes down
var WC_COMB = 190;             // px over the roof when he stands up: what the lightning measures

var WC_FEATHER_SHOT = { dmg: 34, r: 10, life: 2.4, wind: 120, back: true, backDmg: 2, thru: true, draw: function (s, cx, cy) { cockFeather(s, cx, cy); } };
// The low ones are only to be jumped: whoever lies there and throws would send them all home. The high ones have a ring round them and go back.
var WC_LOW_SHOT = { dmg: 34, r: 10, life: 2.4, wind: 120, thru: true, draw: function (s, cx, cy) { cockFeather(s, cx, cy); } };
var WC_BOLT = { dmg: 0, r: -9999, life: 0.34, thru: true, draw: function (s, cx, cy) { cockBolt(s, cx, cy); } };
var WC_MARK = { dmg: 0, r: -9999, life: 9, thru: true, draw: function (s, cx, cy) { cockMark(s, cx, cy); } };
// Which lanes, in what order: 0 low (jump it), 1 high (stay down).
var WC_LANES = [[0, 1, 0, 0], [1, 0, 0, 1], [0, 0, 1, 0], [1, 0, 1, 0]];

var FOE_WEATHERCOCK = foeKind({
  id: 'weathercock', name: 'THE WEATHERCOCK', w: 6, h: 7, boss: true, phases: 3, touch: 0, flies: true, blastWakes: true, col: '#5fa583',
  hp: function (f) { return [15, 24, 34][f.phase] || 34; },
  num: { tell: 1, open: 2.2, last: 1.7, graze: 0.6, peck: 32, bolt: 32 },
  untouchable: function () { return true; },                 // his own file decides what a letter meets (cockMail)
  aim: function (f) { return f.s0 === WC_STUCK && f.gapT <= 0; },      // the comb glows: anybody would throw now, also at a run (tools/bots.js)
  mail: function (f) { cockMail(f); },                       // and that it would hit
  // How near his comb is, for the gate's players: 4 is now. In the lightning only while it is he who stands tallest.
  nearly: function (f) {
    if (f.gapT > 0) return 4;                               // the last letter of a round must not look like a step back
    switch (f.s0) {
      case WC_STUCK: return 4;
      case WC_LUNGE: return 3.5;
      case WC_AIM: return 2.5 + w7Told(f);
      case WC_THROW: return 1.5 + 0.3 * f.v0;
      case WC_FEATHER: return 1.2;
      case WC_STORM: return cockHighest(f) ? 0.5 : 3;
      case WC_CALL: case WC_CROWS: return 1.5;
      case WC_CROW: case WC_FLY: return 0.8;
    }
    return 0;
  },
  revive: function (f) {
    f.floor = f.homeY + f.h; f.alt = 0; f.s0 = WC_IDLE; f.t0 = 0.3; f.s2 = 0; f.n1 = 0; f.n0 = f.faceHome; f.wt = null;
    var row = Math.floor(f.floor / TS) - 1, l = Math.floor((f.homeX + f.w * 0.5) / TS), r = l;
    while (l > 0 && !isBlocking(tileAt(l - 1, row)) && !(World.arena && l - 1 === World.arena.gateTx)) l--;
    while (r < World.w && !isBlocking(tileAt(r, row))) r++;
    f.ax0 = l * TS; f.ax1 = r * TS;
    if (windAt(f.homeX + f.w * 0.5, f.homeY).t) { f.wt = Wind.t; windHush(f.wt); }
  },
  // The storm wakes him: it strikes his comb (which shows early what it likes to strike), he crows, and one gust goes by with nothing in it.
  enter: function (f) {
    f.facing = P.x < f.x + f.w * 0.5 ? -1 : 1; f.hello = true;
    var x = cockMid(f) + f.facing * 49, y = f.floor - WC_COMB, s = shotFire(x, y + 14, 0, 0, 0, WC_BOLT);
    if (s) s.seed = 7;
    sfx('w07.thunder'); feelFlash('#fffbd0', 0.5, 0.2); feelShake(0.5); fxChips(x, y, 14, '#5fa583'); fxSpark(x, y, 0, 12, '#fffbd0');
    if (f.wt) windDrive(f.wt, P.x < cockMid(f) ? 1 : -1, 0, 0.6, 0.7, 0.6);
  },
  phaseUp: function (f) { f.s0 = WC_IDLE; f.t0 = 0.2; f.s2 = 0; f.n1 = 0; if (f.wt) windHush(f.wt); fxChips(f.x + f.w * 0.5, f.floor - f.alt - 110, 14, '#5fa583'); sfx('w07.crow'); },
  step: function (f, dt) { cockStep(f, dt); },
  hit: function (f, how) {
    if (how === 'back' || how === 'comb' || how === 'bolt') return;
    if (how === 'blast' && !f.blown) { f.blown = true; foeHurt(f, f.s0 === WC_STUCK ? 4 : 2, 0, 'comb'); f.blown = false; return 'eat'; }
    return 'block';
  },
  dead: function (f) { if (f.wt) windDrive(f.wt, 0, -1, 0, 0, 1.7); f.puffs = 0; f.y = f.floor - f.h; feelFlash('#fffbd0', 0.5, 0.2); fxBlast(f.x + f.w * 0.5, f.floor - WC_COMB, 90, '#f6e27a'); fxChips(f.x + f.w * 0.5, f.floor - 120, 18, '#5fa583'); sfx('w07.thunder'); },
  anim: cockAnim,
  paint: cockPaint
});

function cockGo(f, s, secs) { f.s0 = s; f.t0 = secs; f.t1 = 0; }
function cockMid(f) { return f.x + f.w * 0.5; }
function cockAt(f, x, alt) {
  f.x = Math.max(f.ax0 + 194, Math.min(f.ax1 - 194, x)) - f.w * 0.5; f.alt = Math.max(0, alt); f.y = f.floor - f.h - f.alt;
}
function cockWind(f, dx, dy, power, secs) { if (f.wt) windDrive(f.wt, dx, dy, power, secs, 1); }

// The next thing in his round. Always the same order, so it can be learned.
function cockNext(f) {
  var beat = f.s2++;
  if (f.phase === 0) {
    // One crow, two pecks: the first with the wind in it, the second at once and in still air.
    if (beat % 3 === 0) { f.n0 = beat % 6 ? -1 : 1; f.wx = f.n0; f.wy = 0; cockWind(f, f.n0, 0, 1, 2.5); cockGo(f, WC_CROW, 9); }
    else cockGo(f, WC_AIM, 9);
  } else if (f.phase === 1) {
    // Up on the side the wind is about to come from: the other one each time.
    cockUp(f, f.n1 % 2 ? -1 : 1);
  } else {
    // Everything he has, one thing out of the other: the feathers from the wall and the dive, one more peck, and then the lightning.
    // In this order, so that whoever only lies there has paid for it before the storm does his work for him.
    var b = beat % 3;
    if (b === 0) cockUp(f, P.x + P.w * 0.5 < (f.ax0 + f.ax1) * 0.5 ? -1 : 1);      // to the wall he is not at
    else if (b === 1) cockGo(f, WC_AIM, 9);
    else { cockWind(f, 0, -1, 1.5, 1.55); cockGo(f, WC_CALL, 9); foeSound(f, 'w07.rumble'); }
  }
}
function cockUp(f, side) {
  f.n0 = side; f.v0 = cockMid(f); f.v1 = f.n0 > 0 ? f.ax0 + 200 : f.ax1 - 200; f.a0 = f.alt; f.a1 = 128;
  f.fly = Math.max(0.6, Math.abs(f.v1 - f.v0) / 620); cockGo(f, WC_FLY, f.fly); foeSound(f, 'w07.wing');
}
// The second time he shows a thing he shows it a little shorter: the peck after a peck, and all of the last round but the lightning.
function cockTell(f) { return f.phase === 2 || f.n1 % 2 ? f.num.tell * 0.8 : f.num.tell; }
// and he looks where the carrier is a little longer before he goes for the spot.
function cockLock(f) { return cockTell(f) < f.num.tell ? 0.82 : 0.7; }
function cockVolleys(f) { return 4; }
function cockBeat(f) { return 0.7; }

function cockStep(f, dt) {
  var mid = cockMid(f), px = P.x + P.w * 0.5, k;
  cockFeathers(f, dt);
  cockMail(f);
  if (f.hello && f.gapT < 0.6) { f.hello = false; sfx('w07.crow'); feelShake(0.3); fxRing(mid + f.facing * 70, f.floor - 170, 60, '#fffbd0'); }
  if (!f.alive || f.gapT > 0) return;
  f.t0 -= dt; f.t1 += dt;
  switch (f.s0) {
    case WC_IDLE:
      if (f.phase !== 1 && f.alt > 0) { cockAt(f, mid, f.alt - 300 * dt); f.t0 = 0.25; break; }
      f.facing = px < mid ? -1 : 1;
      if (f.t0 <= 0) cockNext(f);
      break;
    case WC_CROW:
      if (!foeTell(f, f.num.tell)) { cockGo(f, WC_CROWS, 0.4); foeSound(f, 'w07.crow'); feelShake(0.3); fxRing(mid + f.facing * 70, f.floor - f.alt - 170, 60, '#fffbd0'); }
      break;
    case WC_CROWS: case WC_GLOAT:
      if (f.t0 <= 0) cockGo(f, WC_IDLE, 0.1);
      break;
    case WC_AIM:
      // One eye shut, head right back. The spot is chosen with a third of it to go.
      if (f.t1 <= dt) { f.b0 = P.x; if (Duo.on) { f.stood0 = Duo.a[0].P.x; f.stood1 = Duo.a[1].P.x; } }
      if (w7Told(f) < cockLock(f) || f.t1 <= dt) { f.facing = px < mid ? -1 : 1; f.v1 = px; }
      if (!foeTell(f, cockTell(f))) { f.v0 = mid; f.v1 = f.v1 - f.facing * WC_BEAK; f.a0 = f.alt; f.fly = 0.34 + f.alt / 1100; f.bit = false; cockGo(f, WC_LUNGE, f.fly); foeSound(f, 'w07.dive'); }
      break;
    case WC_LUNGE:
      k = Math.min(1, f.t1 / f.fly);
      cockAt(f, f.v0 + (f.v1 - f.v0) * k, f.a0 * (1 - k * k) + Math.sin(k * Math.PI) * 46);
      if (k > 0.62) cockBeak(f);
      if (k >= 1) {
        cockAt(f, cockMid(f), 0); cockGo(f, WC_STUCK, f.bit ? f.num.graze : f.phase === 2 ? f.num.last : f.num.open); f.n1++;
        var bxx = cockMid(f) + f.facing * WC_BEAK;
        fxChips(bxx, f.floor - 4, 10, '#88867c'); fxDust(bxx, f.floor, 1, 6); fxDust(bxx, f.floor, -1, 6); feelHit(0.5, bxx, f.floor); foeSound(f, 'w07.clang');
      }
      break;
    case WC_STUCK:
      if (f.vt > 0) f.vt -= dt; else { f.vt = 0.42; foeSound(f, 'w07.stuck'); fxStar(cockMid(f) + f.facing * 66, f.floor - 128, 1); }
      if (f.t0 <= 0) { cockGo(f, WC_PULL, 0.4); foeSound(f, 'w07.pop'); fxChips(cockMid(f) + f.facing * WC_BEAK, f.floor - 6, 5, '#88867c'); }
      break;
    case WC_PULL: if (f.t0 <= 0) cockGo(f, WC_IDLE, 0.12); break;
    case WC_FLY:
      k = Math.min(1, f.t1 / f.fly); k = k * k * (3 - 2 * k);
      cockAt(f, f.v0 + (f.v1 - f.v0) * k, f.a0 + (f.a1 - f.a0) * Math.min(1, k * 1.6));
      f.facing = f.v1 > f.v0 + 8 ? 1 : f.v1 < f.v0 - 8 ? -1 : f.n0;
      if (f.vt > 0) f.vt -= dt; else { f.vt = 0.3; foeSound(f, 'w07.wing'); }
      if (f.t0 <= 0) { f.facing = f.n0; cockWind(f, f.n0, 0, 0.5, 3.2); cockGo(f, WC_FEATHER, 9); }
      break;
    case WC_FEATHER:
      cockAt(f, mid, f.a1 + Math.sin(f.age * 0.12) * 5);
      if (!foeTell(f, cockTell(f))) { cockGo(f, WC_THROW, cockBeat(f) * (cockVolleys(f) - 1) + 0.55); f.v0 = 0; }
      break;
    case WC_THROW:
      cockAt(f, mid, f.a1 + Math.sin(f.age * 0.12) * 5);
      if (f.v0 < cockVolleys(f) && f.t1 >= f.v0 * cockBeat(f)) { cockVolley(f, WC_LANES[f.n1 % 4][f.v0]); f.v0++; }
      if (f.t0 <= 0) cockGo(f, WC_AIM, 9);
      break;
    case WC_CALL:
      if (!foeTell(f, f.num.tell)) { cockGo(f, WC_STORM, 1.45); foeSound(f, 'w07.crow'); feelShake(0.4); var m = shotFire(mid, f.floor - 200, 0, 0, 0, WC_MARK); if (m) m.owner = f; }
      break;
    case WC_STORM:
      if (f.vt > 0) f.vt -= dt; else { f.vt = 0.1; foeSound(f, 'w07.crackle'); k = cockHighest(f); var tall = cockTallest(); fxSpark(k ? tall.x + tall.w * 0.5 : mid + f.facing * 49, k ? tall.y : f.floor - WC_COMB, 0, 3, '#fffbd0'); }
      if (f.t0 <= 0) cockStrike(f);
      break;
  }
}

function cockHighest(f) { return cockTallest().y < f.floor - f.alt - WC_COMB; }        // true: it is the carrier
// Which carrier: of two, the one whose head is higher.
function cockTallest() {
  if (!Duo.on || !duoAny()) return P;
  return Duo.a[!duoIn(1) || (duoIn(0) && Duo.a[0].P.y <= Duo.a[1].P.y) ? 0 : 1].P;
}

function cockStrike(f) {
  var him = cockHighest(f), mid = cockMid(f), who = cockTallest();
  if (Duo.on) duoUse(Duo.a[0].P === who ? 0 : 1);             // it is he who is struck, whoever the cock was after
  Shots.n = 0;
  var s = shotFire(him ? P.x + P.w * 0.5 : mid + f.facing * 49, him ? P.y : f.floor - WC_COMB + 14, 0, 0, 0, WC_BOLT);
  if (s) s.seed = f.age;
  sfx('w07.thunder'); feelFlash('#fffbd0', 0.55, 0.16); feelHit(0.9, mid, f.floor - WC_COMB);
  if (him) { playerHurt(f.num.bolt, mid > P.x ? -1 : 1); cockGo(f, WC_GLOAT, 1); foeSound(f, 'w07.crow'); return; }
  // His own storm finds him: he goes over beak first, and his comb with him.
  fxSpark(mid, f.floor - 150, 0, 14, '#fffbd0');
  cockGo(f, WC_STUCK, 2.4);
  foeHurt(f, 2, 0, 'bolt');
}

// The beak, on its way down and as it goes in. A beak that found a carrier who never moved is not in the roof: it
// is out again at once (num.graze), or standing there to be hit would be the best trade in the fight. Who ran and was caught still gets his chance.
function cockBeak(f) { w7Each(cockPeck, f); }
function cockPeck(f) {
  var x = cockMid(f) + f.facing * WC_BEAK, y = f.floor - f.alt;
  var back = f.facing > 0 ? 84 : 36, fore = f.facing > 0 ? 36 : 84;      // the whole head comes down, not only the point of it
  if (P.x + P.w > x - back && P.x < x + fore && P.y + P.h > y - 84 && P.y < y + 8) { var hp = P.hp, stood = Math.abs(P.x - (!Duo.on ? f.b0 : Duo.cur ? f.stood1 : f.stood0)) < TS * 2; playerHurt(f.num.peck, f.facing); if (P.hp < hp && stood) f.bit = true; }
}

// Every letter that reaches him. Beak in the roof: the comb takes it and the
// rest of him lets it by, so standing behind him is no worse a place. Any other
// time it rings off the copper.
function cockMail(f) {
  var mid = cockMid(f), base = f.floor - f.alt, open = f.s0 === WC_STUCK && f.gapT <= 0;
  for (var i = 0; i < Toss.n; i++) {
    var m = Toss.a[i], dx = (m.x - mid) * f.facing, up = base - m.y;
    if (m.life <= 0 || !f.alive || f.gapT > 0) continue;
    if (open) {
      if (dx < 20 || dx > 116 || up < 24 || up > 142) continue;
      m.life = 0; fxPaper(m.x, m.y, m.vx > 0 ? -1 : 1, 2); fxStar(m.x, m.y, 2, '#ff9a5e');
      foeHurt(f, Math.max(1, TUNE.mailDamage | 0), m.vx > 0 ? 1 : -1, 'comb');
    } else if (dx > -92 && dx < 88 && up > 10 && up < (dx > 20 ? 208 : 160)) {
      m.life = 0; fxSpark(m.x, m.y, m.vx > 0 ? -1 : 1, 4); foeSound(f, 'lidBlock');
    }
  }
}

function cockVolley(f, high) {
  var x = cockMid(f) + f.n0 * 40, y = f.floor - f.alt - 110;
  for (var i = 0; i < 3; i++) {
    var s = shotFire(x - f.n0 * i * (high ? 16 : 42), y - i * 10, f.n0 * 440, 0, 0, high ? WC_FEATHER_SHOT : WC_LOW_SHOT);
    if (s) s.lane = f.floor - (high ? 128 + i * 24 : 24 + i * 8);
  }
  foeSound(f, 'w07.feather'); fxSpark(x, y, f.n0, 5, '#f6e27a');
}
// They leave his wing high up and settle into their lane on the way.
function cockFeathers(f, dt) {
  for (var i = 0; i < Shots.n; i++) { var s = Shots.a[i]; if ((s.o !== WC_FEATHER_SHOT && s.o !== WC_LOW_SHOT) || s.sent) continue; s.vy = Math.max(-520, Math.min(520, (s.lane - s.y) * 7)); if (s.x < f.ax0 + 4 || s.x > f.ax1 - 4) s.life = 0; }
}

// --- how he looks -----------------------------------------------------------

function cockAnim(f) {
  if (!f.s1) return 'weathercock.perch';
  if (f.gapT > 0) return w7Clip(f, 'weathercock.crow', f.gapT > 0.9 ? 0.05 : f.gapT > 0.6 ? 0.25 : 0.45 + 0.2 * (Math.floor(f.age / 5) & 1));
  switch (f.s0) {
    case WC_CROW: case WC_CALL: return w7Clip(f, 'weathercock.crow', w7Told(f) < 0.3 ? 0.05 : 0.25);
    case WC_CROWS: case WC_GLOAT: return w7Clip(f, 'weathercock.crow', f.t0 < 0.12 ? 0.85 : 0.45 + 0.2 * (Math.floor(f.age / 5) & 1));
    case WC_STORM: return w7Clip(f, 'weathercock.crow', 0.45 + 0.2 * (Math.floor(f.age / 5) & 1));
    case WC_AIM: return w7Clip(f, 'weathercock.peck', w7Told(f) < 0.4 ? 0.05 : 0.25);
    case WC_LUNGE: return w7Clip(f, 'weathercock.peck', f.t1 < f.fly * 0.5 ? 0.25 : 0.45);
    case WC_STUCK: return w7Clip(f, 'weathercock.peck', 0.65);
    case WC_PULL: return w7Clip(f, 'weathercock.peck', 0.85);
    case WC_FEATHER: return w7Clip(f, 'weathercock.feathers', w7Told(f) < 0.4 ? 0.05 : 0.25);
    case WC_THROW: var u = f.t1 - (f.v0 - 1) * cockBeat(f); return w7Clip(f, 'weathercock.feathers', u < 0.35 ? 0.45 : f.v0 >= cockVolleys(f) ? 0.7 : 0.25);
  }
  return f.alt > 0 || f.s0 === WC_FLY ? 'weathercock.fly' : 'weathercock.perch';
}

function cockPaint(f, cx, cy) {
  var x = Math.round(f.x + f.w * 0.5 - cx), y = Math.round(f.y + f.h - cy) + WC_SINK, stuck = f.alive && f.s0 === WC_STUCK && f.gapT <= 0;
  var jx = stuck && f.t0 < 0.5 ? (Math.floor(f.age / 3) & 1) * 2 - 1 : f.s0 === WC_FEATHER ? (Math.floor(f.age / 2) & 1) * 2 - 1 : 0;
  if (!f.alive && f.dieT > 900) return cockGone(f, x, y);
  // What of him is in the ground is not to be seen: the spike goes in behind the grass, and the beak with it.
  var deep = Math.max(0, WC_SINK - Math.max(0, f.floor - f.y - f.h)), ok;
  if (deep > 0) { bx.save(); bx.beginPath(); bx.rect(x - 300, y - 500, 600, 502 - deep); bx.clip(); }
  ok = sprDrawAnim(bx, f.anim, x + jx, y, f.facing < 0, f.def.pal);
  if (deep > 0) { bx.restore(); cockClods(x, y - deep, deep); if (stuck) cockClods(x + f.facing * (WC_BEAK - 14), y - deep, 20); }
  if (!ok) return false;
  if (!f.alive || !f.s1) return true;
  if (f.wt && (f.wt.v1 > 0 || f.wt.v0 > 0.2)) cockArrow(x + f.wt.n0 * 92, y - 40 + f.wt.n1 * 34, f.wt.n0, f.wt.n1, f.wt.v1 > 0 && (Math.floor(f.age / 6) & 1));
  if (stuck) {                                               // NOW: the comb glows and a ring beats round it
    var hx = x + f.facing * 66, hy = y - WC_SINK - 72, q = 0.5 + 0.5 * Math.sin(f.age * 0.35);
    bx.strokeStyle = '#7a2a12'; bx.lineWidth = 6; bx.beginPath(); bx.arc(hx, hy, 44 + q * 8, 0, 7); bx.stroke();
    bx.strokeStyle = q > 0.5 ? '#fffbd0' : '#ffcf3f'; bx.lineWidth = 3; bx.beginPath(); bx.arc(hx, hy, 44 + q * 8, 0, 7); bx.stroke();
    bx.fillStyle = 'rgba(255,240,170,' + (0.06 + q * 0.2) + ')'; bx.beginPath(); bx.arc(hx, hy, 34, 0, 7); bx.fill();
  }
  return true;
}

// The turf that a spike or a beak has thrown up where it went in. Drawing only.
function cockClods(x, y, deep) {
  if (deep < 8) return;
  bx.fillStyle = '#211a28'; bx.fillRect(x - 9, y - 1, 18, 4);
  for (var i = 0; i < 7; i++) {
    var a = [-19, -13, -7, 8, 12, 17, 22][i], h = [3, 6, 4, 5, 7, 4, 2][i], w = [6, 8, 6, 7, 7, 6, 4][i];
    bx.fillStyle = '#33262f'; bx.fillRect(x + a - (w >> 1), y - h, w, h + 2);
    bx.fillStyle = i & 1 ? '#7f8f5a' : '#624a4a'; bx.fillRect(x + a - (w >> 1), y - h, w - 1, 2);
  }
}

// HIS LAST FLIGHT. The bolt, a wobble on one leg of his cross, and then his own wind has him: over and over, up and out of the
// picture, before the truck stands where he stood. Drawing only.
function cockGone(f, x, y) {
  var e = 999 - f.dieT, u = Math.max(0, e - 0.6), up = 1700 * u * u, d = f.facing < 0 ? 1 : -1;
  if (up > 1500) return true;
  var n = e < 0.12 ? 0 : e < 0.35 ? (Math.floor(e * 20) & 1) : 2, rock = e < 0.35 ? 0 : u > 0 ? d * u * u * 7 : Math.sin((e - 0.35) * 25) * 0.12;
  if (f.puffs < 1 + Math.floor(u * 9) && e > 0.35 && f.puffs < 9) {
    f.puffs++; var wx = f.x + f.w * 0.5 + d * u * 90, wy = f.floor - up;
    fxChips(wx, wy - 60, 5, '#5fa583'); fxPaper(wx, wy - 90, -d, 2); if (up < 60) { fxDust(wx, f.floor, 1, 5); fxDust(wx, f.floor, -1, 5); }
  }
  bx.save(); bx.translate(Math.round(x + d * u * 90), Math.round(y - up - 130)); bx.rotate(rock);
  sprDraw(bx, 'weathercock.die', n, 0, 130, f.facing < 0, f.def.pal);
  bx.restore();
  return true;
}

// The arrow of his compass cross that the wind is about to follow lights up.
function cockArrow(x, y, dx, dy, dim) {
  bx.save(); bx.translate(Math.round(x), Math.round(y)); bx.rotate(Math.atan2(dy, dx));
  for (var p = 0; p < 2; p++) {
    var g = p ? 0 : 3; bx.fillStyle = p ? (dim ? '#c8b040' : '#fffbd0') : '#16141f';
    bx.fillRect(-24 - g, -4 - g, 28 + g * 2, 8 + g * 2); bx.beginPath(); bx.moveTo(24 + g * 1.6, 0); bx.lineTo(0 - g, -15 - g); bx.lineTo(0 - g, 15 + g); bx.closePath(); bx.fill();
  }
  bx.restore();
}

function cockFeather(s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx > 0 ? 1 : -1;
  bx.save(); bx.translate(x, y); bx.rotate(Math.atan2(s.vy, Math.abs(s.vx)) * d + Math.sin(s.age * 16) * 0.1); bx.scale(d, 1);
  thR('rgba(255,251,208,0.35)', -46, -1, 26, 3);
  thR('#16141f', -21, -8, 34, 16); thR('#16141f', 11, -5, 10, 10); thR('#16141f', -25, -4, 6, 8);
  thR('#3f7f6c', -19, -6, 30, 12); thR('#5fa583', -19, -6, 30, 6); thR('#e8a83c', 11, -3, 8, 6); thR('#fffbd0', -17, -5, 24, 2);
  thR('#e8a83c', -23, -1, 40, 2); thR('#16141f', -10, 3, 3, 4); thR('#16141f', -1, 3, 3, 4);
  bx.restore();
  if (s.o.back && !s.sent) { bx.strokeStyle = 'rgba(255,210,74,0.8)'; bx.lineWidth = 2; bx.beginPath(); bx.arc(x, y, 23 + 2 * Math.sin(s.age * 14), 0, 7); bx.stroke(); }
}

// The bolt: from the top of the picture to whatever was highest.
function cockBolt(s, cx, cy) {
  var x1 = Math.round(s.x - cx), y1 = Math.round(s.y - cy), n = 9, i, p, w = Math.max(0.15, s.life / 0.34);
  for (p = 0; p < 3; p++) {
    bx.strokeStyle = p === 0 ? '#4b4a6b' : p === 1 ? '#f6e27a' : '#ffffff'; bx.lineWidth = (p === 0 ? 20 : p === 1 ? 12 : 5) * w;
    bx.beginPath(); bx.moveTo(x1 + 60 * (w7Hash(s.seed) - 0.5), -10);
    for (i = 1; i < n; i++) bx.lineTo(x1 + (w7Hash(s.seed + i) - 0.5) * 74, -10 + (y1 + 10) * i / n + (i & 1 ? 12 : -6));
    bx.lineTo(x1, y1); bx.stroke();
  }
  bx.fillStyle = 'rgba(255,251,208,' + 0.7 * w + ')'; bx.beginPath(); bx.arc(x1, y1, 40 * w, 0, 7); bx.fill();
}
// While the storm makes up its mind: a flicker over the tallest thing on the
// roof, so he can see it is him, and do something about it.
function cockMark(s, cx, cy) {
  var f = s.owner; if (!f || f.s0 !== WC_STORM) { s.life = 0; return; }
  var him = cockHighest(f), who = cockTallest(), x = Math.round((him ? who.x + who.w * 0.5 : cockMid(f) + f.facing * 49) - cx), y = Math.round((him ? who.y : f.floor - WC_COMB) - cy) - 6;
  var k = Math.floor(s.age * 20), i, near = 1 - f.t0 / 1.45;
  bx.fillStyle = 'rgba(255,251,208,' + (0.10 + 0.22 * near) + ')'; bx.fillRect(x - 3 - 9 * near, 0, 6 + 18 * near, y);
  bx.strokeStyle = k & 1 ? '#fffbd0' : '#f6e27a'; bx.lineWidth = 2;
  for (i = 0; i < 3; i++) { bx.beginPath(); bx.moveTo(x + (i - 1) * 10, y); bx.lineTo(x + (i - 1) * 16 + (w7Hash(k + i) - 0.5) * 14, y - 14); bx.lineTo(x + (i - 1) * 20 + (w7Hash(k + i + 9) - 0.5) * 18, y - 28); bx.stroke(); }
}

if (typeof sfxAdd === 'function') {
  sfxAdd('w07.crow', [0.4, 0.87, 1], function (t, B) {
    var n = [[523, 587, 0.12], [698, 740, 0.12], [880, 1046, 0.34], [988, 494, 0.3]], at = t, i;
    for (i = 0; i < 4; i++) { tone('sawtooth', n[i][0], n[i][1], n[i][2], 0.13, at, B); tone('square', n[i][0] * 0.5, n[i][1] * 0.5, n[i][2], 0.06, at, B); at += n[i][2] * 0.9; }
    hiss('bandpass', 1800, 900, 2, 0.6, 0.08, t, B);
  });
  sfxAdd('w07.clang', [0.2, 0.7, 1], function (t, B) { hiss('lowpass', 2600, 300, 1, 0.12, 0.4, t, B); tone('triangle', 392, 388, 0.6, 0.18, t, B); tone('triangle', 1063, 1050, 0.42, 0.10, t, B); tone('sine', 120, 50, 0.2, 0.4, t, B); });
  sfxAdd('w07.stuck', [0.3, 0.22, 1], function (t, B) { tone('triangle', 520, 700, 0.07, 0.12, t, B); tone('triangle', 700, 470, 0.10, 0.12, t + 0.08, B); });
  sfxAdd('w07.pop', [0.2, 0.2, 1], function (t, B) { tone('sine', 220, 760, 0.09, 0.3, t, B); hiss('highpass', 3000, 5000, 1, 0.05, 0.16, t + 0.05, B); });
  sfxAdd('w07.wing', [0.2, 0.3, 1], function (t, B) { hiss('bandpass', 420, 900, 1.6, 0.16, 0.26, t, B); tone('triangle', 640, 520, 0.10, 0.05, t + 0.05, B); });
  sfxAdd('w07.feather', [0.15, 0.28, 1], function (t, B) { hiss('highpass', 2600, 6200, 1, 0.22, 0.2, t, B); for (var i = 0; i < 3; i++) tone('triangle', 1500 + i * 220, 1300 + i * 200, 0.12, 0.06, t + i * 0.04, B); });
  sfxAdd('w07.rumble', [0.8, 1.3, 1], function (t, B) { hiss('lowpass', 140, 260, 1, 1.2, 0.5, t, B); tone('sine', 46, 62, 1.1, 0.3, t, B); });
  sfxAdd('w07.thunder', [0.3, 1.42, 0], function (t, B) { hiss('highpass', 5000, 700, 0.8, 0.16, 0.5, t, B); hiss('lowpass', 1400, 90, 0.8, 1.3, 0.6, t + 0.02, B); tone('sine', 88, 32, 0.8, 0.45, t, B); });
}
