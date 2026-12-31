'use strict';
// World 10, Return to Sender. The boss of this world and of the game: HEAD OFFICE.
//
// A building that is a desk that is a face. It stands at the back of its hall and never moves; he runs in front of it.
// Four short phases, each a question from the way here:
//   1  STAMPS    three short and a long one, wherever he stands; every print burns.         (4, 10: keep moving in time)
//   2  RETURNS   its counter opens and his letters come back at him: send them home.       (1, 9: throw at what comes)
//                A letter thrown at the shut counter is swallowed, and served. A stamp before or after.
//   3  TAPE      along the floor: jump. At chest height: slide. A stamp between, and two   (6: over or under)
//                letters with every other blow: they hang in front of the counter, then fly.
//   4  THE DOOR  everything once more, and no letter does anything. Between the blows a small door stands open in the
//                middle of it, with a lamp and somebody at a desk. He walks up and hands over the letter from the first street.
//
// After every round the counter stands open and all of it sags: then letters count. The bells at both ends of the hall are
// for service: ring one and it has to open, whatever it was about to do.
//
// TWO CARRIERS (js/duo.js): the stamp and the letters go for them by turns, a blow asks both of them, and either of them can hand over
// the letter; it hangs over the one who is nearer to the door. In the last scene the other one stands on the far side of the desk.
//
// s0  0 waiting, 1 winding up, 2 doing it, 3 open for business (hit it), 4 the letter is handed over, 5 the little door is open
// n0  which round of this phase, n1 which blow of the round, v0 v1 where a stamp comes down, t1 until a bell counts again

var HO_ROUNDS = [                                        // [what, how long it winds up]: S stamp, L low tape, H high tape, R returns
  [[['S', 0.85], ['S', 0.65], ['S', 0.65], ['S', 1.1]]],
  [[['R', 0.9], ['S', 0.8]], [['S', 0.8], ['R', 0.9]]],
  [[['L', 0.9], ['H', 0.8], ['S', 0.75], ['L', 0.7]], [['H', 0.9], ['L', 0.75], ['S', 0.75], ['H', 0.7]]],
  [[['S', 0.9], ['L', 0.8], ['H', 0.75], ['S', 0.75]], [['L', 0.9], ['S', 0.75], ['H', 0.75], ['L', 0.7]]]
];
var HO = { q: 0, qt: 0, sx: 0, sy: 0, hot: 0, l: 0, r: 0, foot: 0, mid: 0, hit: 0,       // hit: who has had this blow, 1 the first carrier, 2 the second
  who: 0, to: 0, has: 0, ox: 0, oy: 0 };                 // of two: whose turn it is, who the next letter is for, who has the last one, and how far it still is on its way to him
var HO_LOW = [8, 32], HO_HIGH = [54, 150];               // the tapes, px over the floor: from, to. On his knees he is 48 tall
var HO_FALL = 0.14, HO_LOCK = 0.34;
var HO_READ = 7.2, HO_END = 10.2;                        // she has read it; the hall is his again

function hoBlow(f) { var r = HO_ROUNDS[f.phase] || HO_ROUNDS[0]; r = r[f.n0 % r.length]; return r[Math.min(f.n1, r.length - 1)]; }
function hoRoom(f) {
  HO.mid = f.homeX + f.w * 0.5; HO.foot = f.homeY + f.h;
  HO.l = World.arena ? (World.arena.gateTx + 1) * TS : HO.mid - 14 * TS; HO.r = HO.mid * 2 - HO.l;
  if (HO.r < HO.mid + 6 * TS) { HO.l = HO.mid - 14 * TS; HO.r = HO.mid + 14 * TS; }
}
function hoWipe() { for (var i = 0; i < Things.n; i++) if (Things.a[i].kind === TH_INKCROSS) Things.a[i].gone = true; }
function hoOpen(f, secs) {
  f.s0 = 3; f.t0 = secs; f.tellT = 0;
  sfx('w10.counter', HO.mid, HO.foot - 60); fxCloud(HO.mid - 60, HO.foot - 6, -1, 3); fxCloud(HO.mid + 60, HO.foot - 6, 1, 3);
}
// Two of them. P is the one whose turn it is, for the whole of a blow; when he goes down in it, the other one, for the next.
function hoWho(f) { if (Duo.on) duoUse(duoIn(HO.who) ? HO.who : 1 - HO.who); }
// The next blow is wound up: the other one's turn, if it is one that looks for somebody.
function hoTurn(f) {
  var b = hoBlow(f)[0];
  if (Duo.on && duoIn(0) && duoIn(1) && (b === 'S' || b === 'R')) { HO.who = 1 - HO.who; duoUse(HO.who); }
  hoAim(f, P.x + P.w * 0.5);
}
function hoUnder(f, y) {                                 // the stamp comes down: is he under it?
  var him = P.x + P.w * 0.5, me = 1 << Duo.cur;
  if (HO.hit & me || Math.abs(him - f.v0) >= 46 + P.w * 0.5 - 6 || P.y + P.h <= y - 54 || P.y >= y) return;
  HO.hit |= me; playerHurt(f.num.stamp, him < f.v0 ? -1 : 1);
}
function hoLashed(f, h) {                                // the tape goes out from the middle: has it got him?
  var him = P.x + P.w * 0.5, me = 1 << Duo.cur, reach = Math.min(1, f.t0 / 0.12) * (HO.r - HO.mid);
  if (HO.hit & me || Math.abs(him - HO.mid) >= reach || P.y + P.h <= HO.foot - h[1] || P.y >= HO.foot - h[0] || P.invulnT > 0) return;
  HO.hit |= me; playerHurt(f.num.tape, him < HO.mid ? -1 : 1);
}
function hoAtDoor() { return P.grounded && Math.abs(P.x + P.w * 0.5 - HO.mid) < 40 && P.y + P.h > HO.foot - 30 && P.hp > 0; }
// Two of them, and one letter: it goes over to the one who is nearer to the door.
function hoCarry(f, dt) {
  var k = HO.has, p, q, e = Math.exp(-7 * dt);
  HO.ox *= e; HO.oy *= e;
  p = Duo.a[k].P; q = Duo.a[1 - k].P;
  if (!duoIn(1 - k) || (duoIn(k) && Math.abs(q.x + q.w * 0.5 - HO.mid) > Math.abs(p.x + p.w * 0.5 - HO.mid) - (f.s0 === 5 ? 8 : TS * 4))) return;
  HO.has = 1 - k; HO.ox += p.x - q.x; HO.oy += p.y - q.y;
}
function hoDoor(f, secs) { f.s0 = 5; f.t0 = secs; f.tellT = 0; sfx('w10.door', HO.mid, HO.foot - 60); fxStar(HO.mid, HO.foot - 90, 6, '#ffe8a0'); }

var HO_RET = { dmg: 25, r: 12, life: 6, back: true, backDmg: 2, thru: false, draw: w10Returned };
// What becomes of a letter in the last phase: it flutters down in front of him.
var HO_NOPE = { dmg: 0, r: 2, life: 1.6, g: 520, draw: function (s, cx, cy) { bx.globalAlpha = Math.min(1, s.life * 2); w10Letter(s.x - cx, s.y - cy, Math.sin(s.age * 7) * 0.7, null, 0.8); bx.globalAlpha = 1; } };
var HO_SPOT = [[-122, 196], [122, 196], [-62, 236], [62, 236]];
function hoServe(x, y, tx, ty, late) {
  var s = shotFire(x, y, (tx - x) / 0.4, (ty - y) / 0.4, 0, HO_RET);
  if (s) { s.to = HO.to; HO.to = 1 - HO.to; if (late) { s.vx = s.vy = 0; s.age = 0.4; } sfx('w10.flap', x, y); }
}
// Out of the counter, a moment in the air, then at him.
function hoMail(f) {
  for (var i = 0; i < Shots.n; i++) {
    var s = Shots.a[i];
    if (s.o !== HO_RET || s.sent || s.spin < 0) continue;
    if (s.age >= 0.4 && s.age < 0.75) { s.vx = s.vy = 0; }
    else if (s.age >= 0.75) {
      if (Duo.on) duoUse(duoIn(s.to) ? s.to : 1 - s.to);              // one for him, one for the other one
      var dx = P.x + P.w * 0.5 - s.x, dy = P.y + P.h * 0.45 - s.y, d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      s.vx = dx / d * f.num.mail || 1; s.vy = dy / d * f.num.mail; s.spin = -1e6;                   // aimed once: from here it flies straight
      sfx('boxSpit', s.x, s.y);
    }
  }
  hoWho(f);
}

var FOE_HEADOFFICE = foeKind({
  id: 'headoffice', name: 'HEAD OFFICE', w: 8, h: 8.5, boss: true, phases: 4, phaseGap: 1.5, gentle: true, flies: true, heavy: true, col: '#e8e2d2', touch: 0, score: 8000,
  hp: function (f) { return f.phase === 3 ? 1 : f.phase === 1 ? 25 : 15; },
  num: { wait: 0.35, open: 2.0, bell: 1.5, bellEvery: 14, mail: 450, door: 3.2, stamp: 32, tape: 30, burn: 3.4, fire: 18, post: 2 },
  revive: function (f) { f.t0 = 0.6; HO.q = HO.hit = 0; hoRoom(f); },
  enter: function (f) { hoRoom(f); f.s0 = 0; f.t0 = 0.5; f.n0 = f.n1 = 0; f.t1 = 0; HO.q = HO.ox = HO.oy = 0; hoWipe(); if (Duo.on) HO.has = duoNear(HO.mid, HO.foot); sfx('w10.strike'); feelShake(0.6); },
  phaseUp: function (f) {
    f.s0 = 0; f.t0 = 0.5; f.n0 = f.n1 = 0; f.tellT = 0; HO.q = HO.ox = HO.oy = 0; hoWipe(); if (Duo.on) HO.has = duoNear(HO.mid, HO.foot);
    for (var i = -2; i <= 2; i++) { fxChips(HO.mid + i * 44, HO.foot - 150 - (i & 1) * 60, 5, '#e8e2d2'); fxPaper(HO.mid + i * 40, HO.foot - 270, i < 0 ? -1 : 1, 5); }
    sfx(f.phase === 3 ? 'w10.quake' : 'w10.strike');
  },
  step: function (f, dt) {
    hoWho(f);
    var n = f.num, b, i, k, him = P.x + P.w * 0.5;
    hoRoom(f);
    if (Duo.on && f.phase === 3 && f.s0 !== 4) hoCarry(f, dt);
    f.x = f.homeX; f.y = f.homeY; f.vx = f.vy = 0;
    if (f.t1 > 0) f.t1 -= dt;
    if (HO.hot > 0) HO.hot -= dt;
    hoMail(f);
    if (f.s0 < 2 && f.t1 <= 0) for (i = 0; i < Things.n; i++) {           // SERVICE!
      b = Things.a[i];
      if (b.kind !== TH_DESKBELL || !b.on || b.t1 < 0.38 || b.x < HO.l || b.x > HO.r) continue;
      f.t1 = n.bellEvery; f.n1 = 0; f.n0++; fxStar(b.x + 16, b.y, 6, W10.goldL);
      if (f.phase === 3) hoDoor(f, n.door); else hoOpen(f, n.bell);
      return;
    }
    if (HO.q > 0 && f.s0 !== 4 && (HO.qt -= dt) <= 0) {                    // what it swallowed, it serves
      HO.q--; HO.qt = 0.3; hoServe(HO.mid + (him < HO.mid ? -40 : 40), HO.foot - 76, 0, 0, true); HO.hot = 0.3;
    }
    if (f.s0 === 0) {
      f.t0 -= dt;
      if (f.t0 <= 0) {
        f.s0 = 1; f.tellT = 0; HO.hit = 0; hoTurn(f);
        hoPost(f);
      }
    } else if (f.s0 === 1) {
      b = hoBlow(f);
      if (f.tellT > HO_LOCK && (!Duo.on || duoIn(HO.who))) hoAim(f, him);
      if (!foeTell(f, b[1])) {
        f.s0 = 2; f.t0 = 0; HO.hit = HO.sx = 0;
        if (b[0] === 'S') sfx('w10.drop', f.v0, f.v1 - 100);
        else if (b[0] === 'R') sfx('w10.counter', HO.mid, HO.foot);
        else { sfx('w10.lash'); feelShake(0.2); }
      }
    } else if (f.s0 === 2) {
      b = hoBlow(f)[0]; f.t0 += dt;
      if (b === 'S') {
        var y = hoStampY(f), low = f.t0 >= HO_FALL;
        if (f.t0 < HO_FALL + 0.2) { w10Each(hoUnder, f, y); if (!f.s1) return; }
        if (low && !HO.sx) {
          HO.sx = 1; sfx('w10.slam', f.v0, f.v1); feelShake(0.6); feelHit(0.3, f.v0, f.v1);
          for (i = -1; i <= 1; i += 2) { fxCloud(f.v0 + i * 44, f.v1 - 4, i, 4); fxDust(f.v0 + i * 40, f.v1, i, 5, W10.redL); }
          inkCross(f.v0, f.v1, 84, n.burn, n.fire);
        }
        if (f.t0 > 0.5) hoNext(f);
      } else if (b === 'R') {
        k = Math.floor(f.t0 / 0.5);
        if (HO.sx < 4 && k >= HO.sx) { i = him < HO.mid ? HO.sx : HO.sx ^ 1; HO.sx++; hoServe(HO.mid, HO.foot - 72, HO.mid + HO_SPOT[i][0], HO.foot - HO_SPOT[i][1], false); }
        if (f.t0 > 2.9) hoNext(f);
      } else {
        if (f.t0 < 0.42) { w10Each(hoLashed, f, b === 'L' ? HO_LOW : HO_HIGH); if (!f.s1) return; }
        if (f.t0 > 0.62) hoNext(f);
      }
    } else if (f.s0 === 3) {
      f.t0 -= dt;
      if (f.age % 12 === 0) puff(HO.mid + ((f.age * 37) % 120) - 60, HO.foot - 280, 0, -60, 1, '#bcc0cc');
      if (f.t0 <= 0) { f.s0 = 0; f.t0 = n.wait; f.n1 = 0; f.n0++; sfx('w10.shut', HO.mid, HO.foot - 60); }
    } else if (f.s0 === 5) {
      f.t0 -= dt;
      for (k = 0; k < (Duo.on ? 2 : 1); k++) {
        if (Duo.on) { if (!duoIn(k)) continue; duoUse(k); }
        if (hoAtDoor()) { hoHand(f); return; }
      }
      hoWho(f);
      if (f.t0 <= 0) { f.s0 = 0; f.t0 = n.wait; f.n1 = 0; f.n0++; sfx('w10.shut', HO.mid, HO.foot - 60); }
    } else hoScene(f, dt);
  },
  hit: function (f, how, dirX) {
    if (how === 'stomp') return 1;
    if (f.s0 === 4) return 'eat';
    if (f.phase === 3) {                                  // nothing left to throw: every letter comes back
      if (Shots.n < 20 && how === 'mail') shotFire(FoeAt.x - dirX * 14, FoeAt.y, -dirX * 210, -210, 0, HO_NOPE);
      sfx('w10.ping', FoeAt.x, FoeAt.y); return 'eat';
    }
    if (how === 'back') { HO.hot = 0.25; return; }
    if (f.s0 === 3 || (f.s0 === 2 && f.phase === 1)) return;
    if (how === 'mail' && f.phase === 1) { if (HO.q < 3) { if (!HO.q) HO.qt = 0.45; HO.q++; sfx('boxEat', FoeAt.x, FoeAt.y); } HO.hot = 0.3; return 'eat'; }
    fxSpark(FoeAt.x, FoeAt.y, -dirX, 5, '#fcfaf0'); sfx('lidBlock', FoeAt.x, FoeAt.y);
    return 'eat';
  },
  dead: function (f) {                                    // it does not fall over. It stands there with its door open
    f.dieFlip = false; f.dieT = 999; f.vx = f.vy = 0;
    W10.party = 2.6; W10.px = HO.mid; W10.py = HO.foot - 270;
    if (!thingsExit()) { W10.scene = 0; W10.party = 0; Stage.lock = false; }
    sfx('w10.fanfare');
  },
  anim: function () { return 'headoffice.loom'; },
  paint: function (f, cx, cy) { return hoPaint(f, cx, cy); },
  over: function (f, cx, cy) { hoOver(f, cx, cy); },
  under: hoRods,
  bar: function (f) { return !f.alive ? 0 : f.s0 === 4 ? Math.max(0, 1 - f.t0 * 2) : 1; },      // when the letter leaves his hand there is no fight any more
  nearly: function (f) {                                  // for the test's players: in the last phase the open door is the way, and the sparks from the letter show it
    return f.phase === 3 && f.s0 === 5 ? Math.max(0, 4 - Math.abs(P.x + P.w * 0.5 - HO.mid) / 100) : 0;
  },
  marks: function (f, x0, y0, x1, y1) {                  // where it is about to strike, for the phone's buttons
    if (f.s0 !== 1 && f.s0 !== 2) return false;
    var b = hoBlow(f)[0], r = b === 'L' ? HO_LOW : HO_HIGH;
    return b === 'S' ? f.v0 + 50 > x0 && f.v0 - 50 < x1 && f.v1 > y0 && f.v1 - 60 < y1 : b !== 'R' && HO.r > x0 && HO.l < x1 && HO.foot - r[0] > y0 && HO.foot - r[1] < y1;
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx), y = Math.round(f.y - cy), h = Math.round(f.h), w = f.w, i;
    thBox(x + 16, y + 34, w - 32, h - 34, W10.marble, '#fcfaf0', W10.marbleD); for (i = 0; i < 5; i++) thBox(x + 20 + i * 43, y, 42, 36, '#5b5f73', '#8c90a4', '#2c2c3c');
    w10Clock(x + w / 2, y + 56, 34, f.age * 0.002, '#fcfaf0', W10.ink); for (i = -1; i <= 1; i += 2) thBox(x + w / 2 + i * 40 - 22, y + 96, 44, 78, f.s0 === 3 ? '#ffe8a0' : W10.gold, W10.goldL, W10.blue);
    thBox(x + w / 2 - 66, y + 186, 132, 54, W10.line, W10.gold, W10.goldD); thBox(x, y + h - 26, w, 26, W10.marble, '#fcfaf0', W10.marbleD);
  }
});
function hoAim(f, him) {
  f.v0 = Math.max(HO.l + 46, Math.min(HO.r - 46, him));
  var y = w10Floor(f.v0, P.y + P.h - 4, 12); f.v1 = y < 0 ? HO.foot : y;
}
// From the tapes on the post goes out as well: with every other blow a letter or two.
function hoPost(f) { if (f.phase > 1 && !(f.n1 & 1) && HO.q < f.num.post) { HO.q = f.num.post; HO.qt = 0.45; HO.hot = 0.45; } }
function hoStampY(f) { return f.t0 < HO_FALL ? f.v1 - 250 * (1 - f.t0 / HO_FALL) : f.v1; }
function hoNext(f) {
  var r = HO_ROUNDS[f.phase]; r = r[f.n0 % r.length];
  if (++f.n1 < r.length) { f.s0 = 1; f.tellT = 0; hoTurn(f); hoPost(f); return; }
  if (f.phase === 3) hoDoor(f, f.num.door + Math.min(2, f.n0) * 0.8); else hoOpen(f, f.num.open);
}

// --- the last letter ---------------------------------------------------------------
function hoHand(f) {
  f.s0 = 4; f.t0 = 0; Shots.n = 0; HO.q = 0; hoWipe();
  W10.scene = HO_END; Stage.lock = true; P.vx = 0; P.runCap = 0;
  HO.sx = P.x + P.w * 0.5; HO.sy = P.y - 22; HO.hit = 0;
  if (Duo.on) { HO.who = HO.has = Duo.cur; Duo.a[1 - Duo.cur].P.vx = 0; }      // from here on it is about him
  musicStop();
  sfx('letterGet');
}
var HO_BEATS = [[0.1, 'w10.hush'], [1.35, 'mailCatch'], [2.3, 'paperTear'], [3.0, 'w10.read'], [5.6, 'w10.warm']];
function hoScene(f, dt) {
  var was = f.t0, i; f.t0 += dt;
  // He steps to the side of the desk, so that both of them can be seen.
  var to = HO.mid + (HO.sx > HO.mid + 8 ? 62 : -62) - P.x - P.w * 0.5;
  P.vx = f.t0 < 1.2 && Math.abs(to) > 5 ? (to > 0 ? 150 : -150) : 0; Shots.n = 0; f.safeT = 1; if (P.grounded) P.facing = P.x + P.w * 0.5 < HO.mid - 4 ? 1 : P.x + P.w * 0.5 > HO.mid + 4 ? -1 : P.facing;
  for (i = 0; i < HO_BEATS.length; i++) if (was < HO_BEATS[i][0] && f.t0 >= HO_BEATS[i][0]) sfx(HO_BEATS[i][1], HO.mid, HO.foot - 40);
  if (f.t0 > 5.6 && f.age % 9 === 0) fxStar(HO.mid + ((f.age * 53) % 90) - 45, HO.foot - 80 - (f.age * 31) % 60, 1, '#ffe8a0');
  if (Duo.on) hoOther(f);
  if (f.t0 >= HO_READ) { f.phase = f.def.phases - 1; f.hp = 0; foeBeaten(f, 0); }
}
// The other one comes down from wherever he is and stands on the far side of the desk, so that she has one on each side of her.
function hoOther(f) {
  var k = 1 - HO.who, to;
  if (!duoIn(k)) return;
  duoUse(k);
  w10Down(HO.foot);
  to = HO.mid + (HO.sx > HO.mid + 8 ? -62 : 62) - P.x - P.w * 0.5;
  P.vx = f.t0 < 4.5 && Math.abs(to) > 5 ? (to > 0 ? 1 : -1) * (Math.abs(to) > TS * 3 ? 270 : 150) : 0;
  if (P.vx || P.grounded) P.facing = P.vx ? (to > 0 ? 1 : -1) : P.x + P.w * 0.5 < HO.mid ? 1 : -1;
  duoUse(HO.who);
}
function hoDirector(t) { return t < 0.5 ? 0 : t < 1.35 ? 1 : t < 2.2 ? 2 : t < 3.0 ? 4 : t < 5.6 ? 5 : t < 6.1 ? 1 : 3; }

// --- pictures ----------------------------------------------------------------------
function hoPaint(f, cx, cy) {
  var x = Math.round(f.homeX + f.w * 0.5 - cx), foot = Math.round(f.homeY + f.h - cy), clip = 'headoffice.loom', fr = 0, flip = false, k = foeTelling(f), a = f.age, b, open = false, sag = 0, who = -1;
  if (!f.alive || f.s0 === 4) { clip = 'headoffice.crack'; fr = 4; who = f.alive ? hoDirector(f.t0) : (Things.now * 1.5 | 0) & 1 ? 3 : 1; }
  else if (!f.s1) fr = 0;
  else if (f.gapT > 0 && !f.phase) { x += (a >> 1 & 1) * 4 - 2; if (f.gapT < 0.8) { clip = 'headoffice.stamp'; fr = 0; } }      // it wakes: whole, shaking, an arm goes up
  else if (f.gapT > 0) { clip = 'headoffice.crack'; fr = f.phase === 3 && f.gapT < 0.8 ? 1 : 0; x += (a >> 1 & 1) * 6 - 3; }
  else if (f.phase === 3) {
    clip = 'headoffice.crack';
    if (f.s0 === 5) { fr = f.num.door && f.t0 < 0.18 ? 3 : 4; who = a & 32 ? 0 : 1; } else fr = 2;
  } else if (f.s0 === 3) { clip = 'headoffice.returns'; fr = a % 24 < 5 ? 0 : 1; sag = 5 + Math.round(Math.sin(a * 0.2) * 2); }
  else if (f.s0 === 0) fr = (a / 26 | 0) % 4;
  else {
    b = hoBlow(f)[0];
    if (b === 'S') { clip = 'headoffice.stamp'; fr = f.s0 === 1 ? (k < 0.3 ? 0 : 1) : f.t0 < HO_FALL ? 2 : f.t0 < 0.36 ? 3 : 4; flip = f.v0 < HO.mid; }
    else if (b === 'R') { clip = 'headoffice.returns'; fr = f.s0 === 1 ? (k < 0.45 ? 0 : 1) : 2 + (a >> 3 & 1); }
    else if (f.s0 === 1 || f.t0 < 0.45) { clip = 'headoffice.tape'; fr = f.s0 === 1 ? (k < 0.5 ? 0 : 1) : b === 'L' ? 2 : 1; }
  }
  if (HO.hot > 0 && clip === 'headoffice.loom') { clip = 'headoffice.returns'; fr = 0; }
  if (f.s0 === 1 && k > 0.6) x += (a >> 1 & 1) * 2;
  if (f.hurtT > 0 && f.alive) x += (a >> 1 & 1) * 6 - 3;
  // With the door open the leaf comes down lower in the picture than the house does: the house stands on the floor, and the leaf ends there.
  var low = clip === 'headoffice.crack' && fr > 2 ? 20 : 0;
  bx.save(); bx.translate(x, foot); if (sag) bx.scale(1.012, 1 - sag / 280);
  if (clip === 'headoffice.crack' && fr > 0) hoPiles();
  if (low) { bx.beginPath(); bx.rect(-240, -400, 480, 400); bx.clip(); bx.translate(0, low); }
  var c = SPR.clips[clip], ok = sprDraw(bx, clip, c ? Math.min(c.frames - 1, fr) : fr, 0, 0, flip, f.def.pal);
  if (ok && fr === 4 && clip === 'headoffice.crack') {   // the room behind the door: lamplight, darker towards the ceiling
    bx.globalCompositeOperation = 'multiply';
    for (var i = 0; i < 6; i++) { bx.fillStyle = HO_ROOM[i]; bx.fillRect(-56, -218 + i * 33, 112, 33); }
    bx.globalCompositeOperation = 'source-over';
    bx.fillStyle = '#fff3c4'; bx.beginPath(); bx.arc(8, -126, 12, 0, 7); bx.fill();
  }
  if (ok && who >= 0) sprDraw(bx, 'headoffice.director', who, 2, -22, false);
  if (ok && low) thR('#101012', -114, -low - 2, 60, 2);
  bx.restore();
  if (ok && fr === 4 && clip === 'headoffice.crack') { drawHalo(x + 8, foot - 106, 74, '#f8b440', 0.6); if (!f.alive) drawHalo(x, foot - 80, 280, '#a85c18', 0.4); }
  return ok;
}
var HO_ROOM = ['#8a5a48', '#a06a4c', '#b87c50', '#cc9058', '#dca468', '#e8b478'];
// The two counters with the bells hang on brass rods from the ceiling (design/levels/w10-arena.js: columns 2 to 5 and 24 to 27, row 14).
function hoRods(f, cx, cy) {
  var mid = f.homeX + f.w * 0.5 - cx, y = Math.round(f.homeY + f.h - 6 * TS - cy), i, x;
  for (i = 0; i < 4; i++) {
    x = Math.round(mid + [-398, -306, 306, 398][i]);
    if (y < 0 || x < -8 || x > view.w + 8) continue;
    thR(W10.line, x - 3, -20, 7, y + 20); thR(W10.goldD, x - 1, -20, 3, y + 18); thR(W10.gold, x - 1, -20, 1, y + 18); thBox(x - 6, y - 8, 13, 8, W10.gold, W10.goldL, W10.goldD);
  }
}
function hoTape(x0, x1, y, h, wave) {                    // a rope of red tape from x0 to x1
  for (var x = x0; x < x1; x += 8) { var q = Math.round(Math.sin(x * 0.045 + wave) * 2), w = Math.min(8, x1 - x); thR(W10.line, x, y + q - 3, w, h + 6); thR(W10.red, x, y + q, w, h); thR(W10.redL, x, y + q, w, 2); thR(W10.redD, x, y + q + h - 4, w, 4); thR('#5c1424', x, y + q + h - 1, w, 1); var s = Math.sin(x * 0.062); if (s > 0.1) thR('#e2604c', x, y + q + 3, w, Math.max(2, Math.round((h - 9) * s * s))); if (((x >> 3) + 1024) % 13 === 0) { thR(W10.redD, x, y + q + 2, 3, h - 4); thR(W10.redL, x + 3, y + q + 2, 1, h - 6); } }
}
function hoOver(f, cx, cy) {
  if (!f.s1) return;
  var mid = Math.round(HO.mid - cx), foot = Math.round(HO.foot - cy), a = f.age, k = foeTelling(f), b = f.s0 === 1 || f.s0 === 2 ? hoBlow(f)[0] : '', i, x, y, w, h, t, lock = f.s0 === 2 || f.tellT <= HO_LOCK;
  if (f.s0 === 3 && f.gapT <= 0) {                        // OPEN: light out of the counter
    drawHalo(mid, foot - 62, 120, '#f8b440', 0.75 + 0.25 * Math.sin(a * 0.25));
    for (i = -1; i <= 1; i += 2) for (t = 0; t < 2; t++) { x = mid + i * (96 + t * 16 - (a >> 2) % 8); thR(a & 8 ? '#ffe8a0' : W10.goldL, x - 3, foot - 74, 6, 26); thR(a & 8 ? '#ffe8a0' : W10.goldL, x - 3 - i * 5, foot - 68, 5, 14); }
  }
  if (b === 'S') {
    x = Math.round(f.v0 - cx); y = Math.round(f.v1 - cy); w = Math.round(24 + 24 * (f.s0 === 2 ? 1 : k));
    bx.globalAlpha = 0.35 + 0.35 * (f.s0 === 2 ? 1 : k); thR(lock ? W10.red : W10.ink, x - w, y - 5, w * 2, 6); thR(lock ? W10.red : W10.ink, x - w + 8, y - 8, w * 2 - 16, 3); bx.globalAlpha = 1;
    if (f.s0 === 1 && lock) for (i = -1; i <= 1; i += 2) { thR(a & 4 ? '#ffffff' : W10.redL, x + i * 50 - 2, y - 26, 4, 22); thR(a & 4 ? '#ffffff' : W10.redL, x + i * 50 - 2 - i * 5, y - 10, 5, 4); }
    h = f.s0 === 1 ? y - 340 + Math.round(90 * Math.min(1, k * 2.4)) + (lock ? -Math.round((1 - f.tellT / HO_LOCK) * 22) + (a & 1) * 2 : 0) : f.t0 < 0.3 ? Math.round(hoStampY(f) - cy) : y - Math.round((f.t0 - 0.3) * 1500);
    hoStamp(x, h, f.s0 === 2 && f.t0 >= HO_FALL && f.t0 < 0.24);
  } else if (b === 'L' || b === 'H') {
    var r = b === 'L' ? HO_LOW : HO_HIGH, ropes = b === 'L' ? 1 : 3, L = Math.round(HO.l - cx), R = Math.round(HO.r - cx);
    for (i = 0; i < ropes; i++) {
      y = foot - r[1] + (ropes === 1 ? 0 : Math.round(i * (r[1] - r[0] - 20) / 2)); h = ropes === 1 ? 22 : 20;
      if (f.s0 === 1) {                                   // where it will be, drawn in dashes that run
        bx.globalAlpha = 0.65 + 0.35 * k;
        for (x = L + (a * 2) % 24 - 24; x < R; x += 24) if (x > L) thR(W10.line, x - 2, y + (h >> 1) - 4, Math.min(16, R - x), 8), thR(lock && a & 4 ? '#ffffff' : W10.red, x, y + (h >> 1) - 2, Math.min(12, R - x), 4);
        bx.globalAlpha = 1;
        for (t = -1; t <= 1; t += 2) { x = t < 0 ? L : R; thBox(x - 9, y - 4, 18, h + 8, W10.gold, W10.goldL, W10.goldD); thR(W10.red, x - 5, y, 10, h); }
      } else if (f.t0 < 0.42) { t = Math.min(1, f.t0 / 0.12) * (R - mid); hoTape(Math.round(mid - t), Math.round(mid + t), y, h, a); }
      else { bx.globalAlpha = Math.max(0, 1 - (f.t0 - 0.42) * 5); t = Math.round((f.t0 - 0.42) * 160); hoTape(L, mid - t * 3, y + t, h, a); hoTape(mid + t * 3, R, y + t, h, a); bx.globalAlpha = 1; }
    }
  } else if (b === 'R' && f.s0 === 1) drawHalo(mid, foot - 62, 90, '#f07860', k);
  if (f.phase === 3 && f.gapT <= 0) {
    if (f.s0 === 5) {
      drawHalo(mid, foot - 80, 150, '#a85c18', 0.35 + 0.1 * Math.sin(a * 0.12));
      bx.globalAlpha = 0.35; bx.fillStyle = '#ffd880'; bx.beginPath(); bx.moveTo(mid - 54, foot); bx.lineTo(mid + 54, foot); bx.lineTo(mid + 72, foot + 9); bx.lineTo(mid - 72, foot + 9); bx.fill(); bx.globalAlpha = 1;
    }
    if (f.s0 !== 4) {                                     // the letter with no stamp and no address: he has it out
      t = Duo.on ? Duo.a[HO.has].P : P;
      x = t.x + t.w * 0.5 + HO.ox - cx; y = t.y - 26 + HO.oy + Math.sin(a * 0.09) * 4 - cy;
      drawHalo(x, y, 44, '#f8b440', 0.8); hoLetter(x, y, Math.sin(a * 0.05) * 0.1);
      if (f.s0 === 5) for (i = 1; i < 7; i++) { t = ((i + a * 0.05) % 7) / 7; bx.globalAlpha = 1 - t * 0.6; thR('#ffe8a0', Math.round(x + (mid - x) * t) - 2, Math.round(y + (foot - 80 - y) * t - Math.sin(t * Math.PI) * 26) - 2, 5, 5); }
      bx.globalAlpha = 1;
    }
  }
  if (f.s0 === 4) {
    t = f.t0; drawHalo(mid, foot - 80, 150 + 130 * Math.max(0, Math.min(1, (t - 5.4) / 1.5)), '#a85c18', 0.4);
    if (t < 2.2) {                                        // from his hand to hers
      k = Math.max(0, Math.min(1, (t - 0.45) / 0.9)); k = k * k * (3 - 2 * k);
      x = HO.sx + (HO.mid + 8 - HO.sx) * k - cx; y = HO.sy + (HO.foot - 58 - HO.sy) * k - Math.sin(k * Math.PI) * 46 - cy;
      drawHalo(x, y, 50, '#f8b440', 0.9); hoLetter(x, y, Math.sin(t * 5) * 0.12 * (1 - k));
    }
    if (t > 5.6) for (i = 0; i < 3; i++) { k = ((t - 5.6) * 0.5 + i / 3) % 1; bx.globalAlpha = Math.min(1, 2.4 - 2.4 * k); hoHeart(mid - 26 + i * 26 + Math.round(Math.sin(k * 6 + i) * 5), foot - 96 - Math.round(k * 74)); }
    bx.globalAlpha = 1;
  }
}
// What pushes the drawers up when his roof goes: the post that lay behind them, in piles, each drawer on its own.
function hoPiles() {
  for (var i = 0; i < 4; i++) for (var y = -250, k = 0; y > -282 + i * 9; y -= 4, k++) {
    var x = -103 + i * 43 + (k * 5 + i * 3) % 7 - 2, w = 34 - (k * 3 + i) % 5;
    thR('#101012', x - 1, y - 1, w + 2, 6); thR((k + i) % 3 ? '#ebe2cb' : '#d3cbbd', x, y, w, 3); thR('#fff6dc', x + 1, y, w - 3, 1); if ((k * 2 + i) % 5 === 1) thR(W10.red, x + w - 9, y, 5, 3);
  }
}
function hoHeart(x, y) { thR(W10.line, x - 8, y - 5, 16, 9); thR(W10.line, x - 5, y + 3, 10, 4); thR(W10.redL, x - 6, y - 4, 5, 6); thR(W10.redL, x + 1, y - 4, 5, 6); thR(W10.red, x - 4, y - 1, 8, 5); thR(W10.red, x - 2, y + 3, 4, 3); }
function hoLetter(x, y, r) {                             // plain: no stamp, no cross, a little worn
  bx.save(); bx.translate(Math.round(x), Math.round(y)); bx.rotate(r);
  bx.fillStyle = W10.line; bx.fillRect(-17, -12, 34, 24); bx.fillStyle = '#ffe8a0'; bx.fillRect(-15, -10, 30, 20); bx.fillStyle = '#fcfaf0'; bx.fillRect(-15, -10, 30, 16);
  bx.strokeStyle = '#b87c58'; bx.lineWidth = 2; bx.beginPath(); bx.moveTo(-14, -9); bx.lineTo(0, 2); bx.lineTo(14, -9); bx.stroke();
  bx.restore();
}
// The big stamp on its long blue arm, from over the top of the picture. y is the foot of it.
function hoStamp(x, y, flat) {
  var s = flat ? 8 : 0, i;
  var L = Math.max(0, y - 98), k, v;
  thR(W10.line, x - 24, -20, 48, Math.max(0, y - 96)); thR(W10.blue, x - 20, -20, 40, L);
  thR('#3a4d8e', x - 20, -20, 17, L); thR('#5a72b4', x - 17, -20, 5, L); thR('#1c2754', x + 7, -20, 7, L); thR('#151b40', x + 14, -20, 6, L);
  for (i = y - 104, k = 0; i > -20; i -= 9, k++) {                                         // the cloth: a stitched seam, a fold here and there
    thR('#151b40', x + 1, i, 2, 9); thR('#8ea4da', x + 1, i + 2, 2, 4); v = k % 5;
    if (v === 1) { thR('#151b40', x - 20, i + 3, 9, 2); thR('#151b40', x - 12, i + 5, 7, 2); thR('#5a72b4', x - 20, i + 5, 8, 2); }
    if (v === 3) { thR('#151b40', x + 12, i + 2, 8, 2); thR('#151b40', x + 6, i + 4, 7, 2); thR('#3a4d8e', x + 12, i + 4, 8, 2); }
  }
  for (i = y - 150; i > -20; i -= 74) { thBox(x - 25, i, 50, 12, W10.gold, '#fff2b8', '#5d3a2a'); thR('#ecc868', x - 23, i + 4, 46, 2); thR('#94692f', x - 23, i + 7, 46, 1); thR('#94692f', x + 14, i + 2, 9, 6); thR('#5b5f73', x - 18, i + 5, 3, 3); thR('#eef2f6', x - 18, i + 5, 1, 1); }
  thBox(x - 16, y - 122 + s, 32, 36, W10.gold, '#ecc868', '#5d3a2a');                        // turned brass
  thR('#ecc868', x - 14, y - 118 + s, 9, 28); thR('#fff2b8', x - 11, y - 118 + s, 3, 28); thR('#94692f', x + 6, y - 118 + s, 4, 28); thR('#5d3a2a', x + 10, y - 118 + s, 4, 28); thR('#94692f', x - 14, y - 110 + s, 28, 1); thR('#5d3a2a', x - 14, y - 102 + s, 28, 2); thR('#fff2b8', x - 13, y - 100 + s, 20, 1);
  thBox(x - 46 - s, y - 90 + s, 92 + s * 2, 34, '#8c2028', '#e2604c', '#5c1424'); thR('#c0352f', x - 44 - s, y - 86 + s, 88 + s * 2, 7); thR('#5c1424', x + 38 + s, y - 86 + s, 6, 26);
  thBox(x - 52 - s, y - 60 + s, 104 + s * 2, 42 - s, W10.red, '#f9a184', '#5c1424'); thR('#e2604c', x - 50 - s, y - 56 + s, 100 + s * 2, 5); thR('#e2604c', x - 50 - s, y - 56 + s, 4, 30 - s); thR('#8c2028', x + 44 + s, y - 56 + s, 6, 32 - s); thR('#8c2028', x - 46 - s, y - 28, 92 + s * 2, 6);
  for (i = 0; i < 5; i++) { thR('#e2604c', x - 22 - i * 4, y - 48 + s + i * 4, 8, 4); thR('#e2604c', x - 8 - i * 4, y - 48 + s + i * 4, 3, 4); }      // the shine on the lacquer
  thBox(x - 46 - s, y - 18, 92 + s * 2, 18, '#353044', '#524c66', W10.line); thR('#524c66', x - 40 - s, y - 13, 46, 2); thR('#5c1424', x - 44 - s, y - 7, 88 + s * 2, 3); for (i = 0; i < 6; i++) thR('#8c2028', x - 38 + i * 14, y - 7, 5 + i % 3 * 2, 2);
  thR('#d3cbbd', x - 30, y - 45 + s, 60, 1); thR('#fcfaf0', x - 30, y - 50 + s, 60, 5); for (i = 0; i < 5; i++) { thR('#5d3a2a', x - 39 + i * 19, y - 75 + s, 6, 6); thR(W10.goldL, x - 40 + i * 19, y - 76 + s, 5, 5); thR('#ffffff', x - 39 + i * 19, y - 75 + s, 2, 2); }
}

if (typeof sfxAdd === 'function') {
  sfxAdd('w10.strike', [0.6, 1.64, false], function (t, B) { for (var i = 0; i < 3; i++) { tone('sine', 196, 194, 1.0, 0.3, t + i * 0.3, B); tone('triangle', 588, 584, 0.6, 0.12, t + i * 0.3, B); tone('sine', 830, 824, 0.4, 0.06, t + i * 0.3, B); } });
  sfxAdd('w10.slam', [0.15, 0.45, true], function (t, B) { tone('sine', 100, 34, 0.4, 0.6, t, B); hiss('lowpass', 1400, 140, 1, 0.26, 0.55, t, B); hiss('highpass', 3000, 5200, 1, 0.3, 0.1, t + 0.08, B); });
  sfxAdd('w10.counter', [0.3, 0.66, false], function (t, B) { for (var i = 0; i < 4; i++) hiss('bandpass', 1500 + i * 200, 900, 3, 0.05, 0.26, t + i * 0.05, B); tone('triangle', 1318, 1310, 0.4, 0.16, t + 0.22, B); tone('sine', 2637, 2620, 0.3, 0.08, t + 0.22, B); });
  sfxAdd('w10.shut', [0.3, 0.3, false], function (t, B) { hiss('bandpass', 1200, 500, 2, 0.12, 0.3, t, B); tone('square', 110, 70, 0.14, 0.16, t + 0.1, B); });
  sfxAdd('w10.lash', [0.2, 0.3, true], function (t, B) { hiss('bandpass', 700, 4600, 1.4, 0.14, 0.4, t, B); hiss('highpass', 4200, 2600, 1, 0.08, 0.3, t + 0.12, B); tone('sawtooth', 160, 60, 0.18, 0.12, t + 0.1, B); });
  sfxAdd('w10.quake', [1, 1.47, false], function (t, B) { hiss('lowpass', 260, 90, 1, 1.4, 0.5, t, B); for (var i = 0; i < 6; i++) hiss('bandpass', 2400 - i * 220, 900, 2, 0.07, 0.26, t + i * i * 0.04, B); tone('sine', 70, 36, 1.2, 0.4, t, B); });
  sfxAdd('w10.hush', [1, 1.07, false], function (t, B) { hiss('lowpass', 900, 120, 0.7, 1.0, 0.16, t, B); tone('triangle', 330, 165, 0.9, 0.08, t, B); });
  // A tune of nine notes on a small bell, while she reads.
  sfxAdd('w10.read', [2, 3.44, false], function (t, B) { var n = [659, 784, 988, 880, 784, 659, 587, 659, 784], w = [0, 0.3, 0.6, 1.05, 1.35, 1.65, 1.95, 2.25, 2.7]; for (var i = 0; i < 9; i++) { tone('sine', n[i], n[i], 0.7, 0.17, t + w[i], B); tone('triangle', n[i] * 2, n[i] * 2, 0.3, 0.04, t + w[i], B); } });
  sfxAdd('w10.warm', [1, 1.6, false], function (t, B) { var n = [392, 494, 587, 784, 988]; for (var i = 0; i < 5; i++) { tone('triangle', n[i], n[i], 1.2, 0.12, t + i * 0.09, B); tone('sine', n[i] * 2, n[i] * 2, 0.8, 0.05, t + i * 0.09, B); } });
  sfxAdd('w10.fanfare', [1, 1.18, false], function (t, B) { var n = [523, 659, 784, 1047, 784, 1047, 1319], w = [0, 0.12, 0.24, 0.36, 0.6, 0.72, 0.84]; for (var i = 0; i < 7; i++) { tone('square', n[i], n[i], 0.22, 0.09, t + w[i], B); tone('triangle', n[i] / 2, n[i] / 2, 0.3, 0.14, t + w[i], B); } });
}
