'use strict';
// World 10, Return to Sender. The five enemies of this world, and the brass panda.
//
//   MIRROR CLERK  a letter that meets his mirror comes back. Every three seconds he lowers it to write that down.
//                 When does he look down?
//   TRIPLICATE    hit it and it is three. Only the one that blinks is real.             Which one blinked?
//   DENIED STAMP  follows overhead: short, short, long. Its prints burn for 3 s.        Can I keep moving in time?
//   BACK-DATER    his ring takes everybody near him two seconds back, beaten ones too.  Him first, or quicker than him?
//   FOREMAN       his bell gets everybody up, faster, and a door opens for two more.    Him first, or his people?

function w10Dx(f) { return P.x + P.w * 0.5 - f.x - f.w * 0.5; }
function w10Near(f, r, up, down) {
  var dy = P.y + P.h - f.y - f.h;
  return Math.abs(w10Dx(f)) < r * TS && dy > -(up === undefined ? 4 : up) * TS && dy < (down === undefined ? 3 : down) * TS;
}
// Ground in front of his toes, and nothing in the way.
function w10Go(f, d) { return f.hitX !== d && w10Floor(f.x + f.w * 0.5 + d * (f.w * 0.5 + 8), f.y + f.h, 1) >= 0; }
function w10Leash(f, d, def) { return (f.x - f.homeX) * d < (f.leash || def * TS); }
// One moment of a painted row, held: `n` is the frame, counted in a row of `of` as the brief has it, so a finer sheet may have more.
function w10Hold(f, clip, n, of) {
  var c = SPR.clips[clip], a = f.anim;
  f.rate = 0;
  if (c && a) { if (a.clip !== clip) animPlay(a, clip); a.t = (Math.min(c.frames - 1, Math.floor((n + 0.5) / of * c.frames)) + 0.5) / c.fps; }
  return clip;
}
// Its picture leaned and squashed round its feet: how one painted pose says more than one thing.
function w10Lean(f, cx, cy, turn, sx, sy, dx, dy) {
  bx.save(); bx.translate(Math.round(f.x + f.w * 0.5 - cx + (dx || 0)), Math.round(f.y + f.h - cy + (dy || 0))); bx.rotate(turn); bx.scale(sx, sy);
  var ok = sprDrawAnim(bx, f.anim, 0, 0, f.facing < 0, f.def.pal);
  bx.restore();
  return ok;
}
// An envelope that has been sent back: a red cross on it, and a rim that says it can be hit.
function w10Letter(x, y, a, hot, k) {
  k = k || 1;
  bx.save(); bx.translate(Math.round(x), Math.round(y)); bx.rotate(a); bx.scale(k, k);
  if (hot) { bx.fillStyle = hot; bx.fillRect(-16, -11, 32, 22); }
  bx.fillStyle = W10.line; bx.fillRect(-14, -10, 28, 20); bx.fillStyle = '#fcfaf0'; bx.fillRect(-12, -8, 24, 16);
  bx.fillStyle = W10.marbleD; bx.fillRect(-12, 6, 24, 2);
  bx.strokeStyle = W10.red; bx.lineWidth = 3; bx.beginPath(); bx.moveTo(-6, -5); bx.lineTo(6, 5); bx.moveTo(6, -5); bx.lineTo(-6, 5); bx.stroke();
  bx.restore();
}
function w10Returned(s, cx, cy) {
  var x = s.x - cx, y = s.y - cy, i;
  for (i = 1; i < 4; i++) { bx.globalAlpha = 0.4 - i * 0.1; thR(s.sent ? W10.goldL : W10.redL, Math.round(x - s.vx * 0.014 * i) - 9, Math.round(y - s.vy * 0.014 * i) - 3, 18, 6); }
  bx.globalAlpha = 1;
  w10Letter(x, y, Math.sin(s.age * 14) * 0.16, s.sent ? '#ffffff' : ((s.age * 12) & 1) ? W10.goldL : W10.red);
}

// --- From further off (js/enemy.js, "Fire from a distance"; the helpers are in w09-foes.js) ---------------------------
//   mirror clerk  his ball of rubber bands, along the floor        jump it
//   triplicate    a star folded from its own carbon, head high      lie down
//   back-dater    the cuckoo out of his clock, head high            lie down
//   foreman       his stapler, with a mark where it comes down      do not be there
//   brass panda   a ball of waste paper, the same way               do not be there
// None of them cares about a letter.
function w10Level(f) { return f.grounded && Math.abs(P.footY - f.y - f.h) < 12; }      // the floor he stood on last is this one
function w10Head(f) { return f.y + f.h - crouchHeight() - 18; }                          // ten px of shot, eight of air, and then his back when he lies flat
var W10_BANDS = { dmg: 12, r: 12, life: 2.4, draw: function (s, cx, cy) {
  var c = w9Art('w10bands', 28, 28, function (g) {
    w9Ball(g, 14, 14, 14, W10.line); w9Ball(g, 14, 14, 12, '#f8d060'); g.save(); g.beginPath(); g.arc(14, 14, 12, 0, 6.2832); g.clip();
    var q = [['#e84838', -0.5, 4], ['#60d098', 0.9, 8], ['#7cc8f8', 2.2, 5], [W10.redL, 1.6, -3], ['#fcfaf0', 0.2, -7]], i;
    for (i = 0; i < 5; i++) { g.save(); g.translate(14, 14); g.rotate(q[i][1]); g.fillStyle = W10.line; g.fillRect(-16, q[i][2] + 2, 32, 1); g.fillStyle = q[i][0]; g.fillRect(-16, q[i][2] - 2, 32, 4); g.restore(); }
    g.restore();
  }), x = s.x - cx, y = s.y - cy, d = s.vx > 0 ? 1 : -1, i;
  if (!s.sent) for (i = 0; i < 3; i++) thR(i & 1 ? '#fcfaf0' : W10.marbleD, Math.round(x) - d * (20 + i * 9) - 4, Math.round(y) + 4 - i * 7, 9 - i * 2, 2);
  w9Turned(c, x, y, s.sent ? 0 : d * s.age * 15);
  thR('#fcfaf0', Math.round(x) - 6, Math.round(y) - 9, 6, 2);                  // the light stays where it is
} };
var W10_STAR = { dmg: 12, r: 10, life: 2.4, draw: function (s, cx, cy) {
  var c = w9Bits('w10star', [
    'KKKKK.........', 'KBBBWK....KKKK', '.KBBWWK..KWWWK', '..KBWWWKKWWBBK', '...KWWWWWWBBK.', '....KWWKKWBK..', '....KWKRRKWK..', '...KWKRRKWK...', '..KBWWKKWWK...', '.KBBWWWWWWWK..', 'KBBWWKKWWWBK..', 'KWWWK..KWWBBK.', 'KKKK....KWBBBK', '.........KKKKK'],
    { K: W10.line, W: '#fcfaf0', B: '#4058a0', R: W10.red }), x = s.x - cx, y = s.y - cy, i;
  if (!s.sent) for (i = 1; i < 4; i++) { bx.globalAlpha = 0.6 - i * 0.14; thR('#a8c0f0', Math.round(x - s.vx * 0.03 * i) - 8, Math.round(y) - 8 + i * 4, 16, 3); }
  bx.globalAlpha = 1; w9Turned(c, x, y, Math.floor(s.age * 24) * 0.7854 * (s.sent ? 0 : 1));
} };
var W10_CUCKOO = { dmg: 12, r: 10, life: 2.4, draw: function (s, cx, cy) {
  var up = Math.floor(s.age * 12) & 1, x = Math.round(s.x - cx), y = Math.round(s.y - cy), d = s.vx > 0 ? 1 : -1;
  var c = w9Bits('w10cuckoo' + up, up ? [
    '....KKK.........', '...KLLLK.KKKK...', '...KLTTLKTTTTK..', 'KKK.KLTTKTWKTKKK', 'KTTKKKLTKTWKTOOO', 'KRTTTTTKTTTTKKKK', '.KRTTTTTTTTK....', '..KKTWWWWWTK....', '....KWWWWKK.....', '.....KKKK.......'
  ] : [
    '................', '.........KKKK...', '........KTTTTK..', 'KKK....KKTWKTKKK', 'KTTKKKKTTTWKTOOO', 'KRTTTLLTTTTTKKKK', '.KRTTLTLTTTK....', '..KKKTLTLTTK....', '...KLTTLKKK.....', '...KKKKK........'],
    { K: W10.line, T: '#f8c850', L: W10.redL, R: W10.red, W: '#fcfaf0', O: W10.red });
  if (!s.sent) { thR(W10.goldD, x - d * 30, y - 2, 12, 2); thR(W10.goldL, x - d * 38, y + 4, 12, 2); }
  w9Turned(c, x, y, 0, d < 0);
} };
var W10_STAPLER = { dmg: 12, r: 11, g: 620, life: 4, floor: true, draw: function (s, cx, cy) {
  fireMark(s, cx, cy);
  var shut = Math.floor(s.age * 9) & 1, c = w9Bits('w10stapler' + shut, shut ? [
    '................', '................', '.KKKKKKKKKKK....', 'KLLLLLLLLLLLKK..', 'KRRRRRRRRRRRRRK.', 'KRDDDDDDDDDDDDDK', 'KSSSSSSSSSSSSSSK', 'KKKKKKKKKKKKKKKK', 'KGGGGGGGGGGGGGGK', 'KKKKKKKKKKKKKKKK'
  ] : [
    '........KKKKK...', '.....KKKLLLLLKK.', '..KKKLLLRRRRRRRK', '.KLLLRRRRRDDDDDK', 'KLRRRRDDDDSSSSSK', 'KRRDDSSSSSKKKKK.', 'KDSSKKKKKK......', 'KKKKKKKKKKKKKKKK', 'KGGGGGGGGGGGGGGK', 'KKKKKKKKKKKKKKKK'],
    { K: W10.line, L: W10.redL, R: W10.red, D: W10.redD, S: '#c8d0e0', G: '#5b5f73' });
  w9Turned(c, s.x - cx, s.y - cy, s.sent ? 0 : Math.sin(s.age * 7) * 0.5, s.vx < 0);
}, land: function (s) { fxChips(s.x, s.y, 6, '#c8d0e0'); fxDust(s.x, s.y + 10, 1, 3); fxDust(s.x, s.y + 10, -1, 3); sfx('w10.slap', s.x, s.y); } };
var W10_WASTE = { dmg: 11, r: 11, g: 560, life: 4, floor: true, draw: function (s, cx, cy) {
  fireMark(s, cx, cy);
  w9Turned(w9Bits('w10waste', [
    '....KKKKK.....', '..KKWWWCWKK...', '.KWWWCWWWCWK..', '.KWCCWWWCWWWK.', 'KWWWWCWRRWWCK.', 'KCWWWWRRWRWWWK', 'KWCWCWWRRWCWWK', 'KWWCWWRWRRWCWK', 'KWCWWWWWWWWCCK', '.KWWCWWCWWCWK.', '.KCWWCCWWCWDK.', '..KDCWWWDDDK..', '...KKDDDKKK...', '.....KKK......'],
    { K: W10.line, W: '#fcfaf0', C: '#c8c4c0', D: W10.marbleD, R: W10.red }), s.x - cx, s.y - cy, s.sent ? 0 : Math.floor(s.age * 12) * 0.7854);
}, land: function (s) { fxPaper(s.x, s.y, 0, 5); sfx('paperTear', s.x, s.y); } };

// --- Mirror Clerk ----------------------------------------------------------------
// s0 0 on his round with the mirror up, 1 drawing back to push, 2 the push, 3 writing it down (open)
// n1 letters in the glass, v0 until the next comes out, v1 how high, n0 how often this one has been back and forth
var CLERK_MAIL = { dmg: 10, r: 11, life: 2.4, back: true, backDmg: 2, draw: w10Returned };
function clerkCatch(f, y) {
  if (f.n1 >= 3) return;
  if (!f.n1) f.v0 = f.num.glass;
  f.n1++; f.v1 = Math.max(f.y + f.h * 0.3, Math.min(f.y + f.h * 0.8, y)); f.t2 = 0.18;
  foeSound(f, 'w10.ping'); fxSpark(f.x + f.w * 0.5 + f.facing * 20, y, f.facing, 5, '#fcfaf0');
}
function clerkWrite(f, secs) { f.s0 = 3; f.t0 = secs; f.t1 = 0; f.vx = 0; }
var FOE_MIRRORCLERK = foeKind({
  id: 'mirrorclerk', name: 'MIRROR CLERK', w: 1.4, h: 2.4, hp: 4, touch: 12, score: 200, col: '#a4a4b4', heavy: true, stun: 1.0,
  fire: { see: 15, near: 5, high: 4, every: 2.8, tell: 0.6, ok: function (f) { return f.s0 === 0 && !f.n1 && w9Time(f, 300, 0.6) && w9Rolls(f, w10Dx(f) > 0 ? 1 : -1); }, go: function (f) {
    var x = f.x + f.w * 0.5 + f.facing * 30, foot = f.y + f.h, s;
    if (!w9Go(f, 300)) return;
    s = fireFlat(x, foot - 14, f.facing, 300, W10_BANDS); if (s) s.life = Math.min(W10_BANDS.life, w9Roll(x, foot, f.facing, TS * 22) / 300);
    foeSound(f, 'w10.shove');
  } },
  num: { speed: 58, see: 13, up: 3.0, write: 1.3, glass: 0.45, back: 600, reach: 3.6, tell: 0.8, push: 430, turn: 0.5 },
  step: function (f, dt) {
    var n = f.num, dx = w10Dx(f), side = dx >= 0 ? 1 : -1, near = w10Near(f, n.see);
    if (f.t2 > 0) f.t2 -= dt;
    if (f.n1 > 0) {                                       // out of the glass again, at the height it came
      f.v0 -= dt;
      if (f.v0 <= 0) {
        f.n1--; f.v0 = 0.22;
        shotFire(f.x + f.w * 0.5 + f.facing * 26, f.v1, f.facing * (n.back + f.n0 * 120), 0, 0, CLERK_MAIL);
        foeSound(f, 'mailBack'); f.t2 = 0.12;
      }
    }
    if (f.s0 === 0) {
      f.vx = 0; f.t1 += near ? dt : 0; if (f.t0 > 0) f.t0 -= dt;
      if (side !== f.facing && near) { f.vt += dt; if (f.vt > n.turn) { f.facing = side; f.vt = 0; f.n0 = 0; } }
      else {
        f.vt = 0;
        if (near && f.t0 <= 0 && f.grounded && Math.abs(dx) < n.reach * TS && w10Near(f, n.reach, 1.5, 1.2) && f.n1 === 0) f.s0 = 1;
        else if (near && f.t1 > n.up && f.n1 === 0) clerkWrite(f, n.write);
        else if (near && Math.abs(dx) > n.reach * TS && w10Go(f, f.facing) && w10Leash(f, f.facing, 9)) f.vx = f.facing * n.speed;
      }
    } else if (f.s0 === 1) {
      f.vx = 0;
      if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = 0.26; foeSound(f, 'w10.shove'); }
    } else if (f.s0 === 2) {
      f.t0 -= dt; f.vx = w10Go(f, f.facing) ? f.facing * n.push : 0;
      if (f.age % 3 === 0) fxDust(f.x + f.w * 0.5 - f.facing * 14, f.y + f.h, -f.facing, 1);
      if (f.t0 <= 0) clerkWrite(f, n.write);
    } else {
      f.vx = 0; f.t0 -= dt;
      if (f.age % 9 === 0 && f.t0 > 0.2) foeSound(f, 'w10.scratch');
      if (f.t0 <= 0) { f.s0 = 0; f.t0 = 0.7; f.n0 = 0; foeSound(f, 'w10.ping'); f.t2 = 0.1; }
    }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how, dirX) {
    if (how === 'stomp') { clerkWrite(f, 0.9); f.n1 = 0; foeSound(f, 'w10.glass'); return; }      // the mirror comes down on his toes
    if (how === 'blast') { clerkWrite(f, f.num.write); return; }
    var up = f.s0 !== 3 && f.stunT <= 0;
    if (how === 'back') {                                 // his own again. Twice is more than the glass can take
      if (!up || ++f.n0 >= 2) { f.n0 = 0; f.stunT = 1.4; clerkWrite(f, 0.4); foeSound(f, 'w10.glass'); fxChips(f.x + f.w * 0.5 + f.facing * 18, f.y + f.h * 0.5, 9, '#d8f0fc'); return; }
      clerkCatch(f, P.y + P.h * 0.4); return 'eat';
    }
    if (how === 'mail' && up && dirX === -f.facing) { clerkCatch(f, FoeAt.y); return 'eat'; }
    if (how === 'mail' && up) { f.vt = f.num.turn * 0.4; }                                        // from behind: he hears that
  },
  anim: function (f) {
    if (f.stunT > 0) return 'mirrorclerk.hurt';
    if (f.s0 === 3) return f.hurtT > 0 ? w10Hold(f, 'mirrorclerk.write', 0, 5) : w10Hold(f, 'mirrorclerk.write', f.t0 < 0.14 ? 4 : (f.age / 7 | 0) % 4, 5);
    if (f.hurtT > 0) return 'mirrorclerk.hurt';
    if (f.s0 === 1) return w10Hold(f, 'mirrorclerk.move', 1, 6);
    if (f.s0 === 2 || foeFiring(f)) return w10Hold(f, 'mirrorclerk.move', 4, 6);
    if (Math.abs(f.vx) < 5) return w10Hold(f, 'mirrorclerk.move', 2, 6);
    f.rate = 0.7; return 'mirrorclerk.move';
  },
  paint: function (f, cx, cy) {
    var k = f.s0 === 1 ? foeTelling(f) : 0;
    if (f.s0 === 1) return w10Lean(f, cx, cy, -f.facing * 0.26 * Math.min(1, k * 2.5), 1, 1, -f.facing * 10 * Math.min(1, k * 2) + (f.age >> 1 & 1), 0);
    if (f.s0 === 2) return w10Lean(f, cx, cy, f.facing * 0.2, 1.06, 0.97, f.facing * 6, 0);
    return false;
  },
  over: function (f, cx, cy) {
    w9Hand(f, W10_BANDS, 30, f.h - 14, cx, cy);
    if (f.s0 === 3 || f.stunT > 0) return;
    var x = f.facing * 13, foot = 0, i, a = f.s0 === 1 ? -f.facing * 0.26 * Math.min(1, foeTelling(f) * 2.5) : f.s0 === 2 ? f.facing * 0.2 : 0;
    bx.save(); bx.translate(Math.round(f.x + f.w * 0.5 - cx) - (f.s0 === 1 ? f.facing * 10 * Math.min(1, foeTelling(f) * 2) : 0), Math.round(f.y + f.h - cy)); bx.rotate(a);      // the glass leans with him
    if (f.t2 > 0) { bx.globalAlpha = Math.min(1, f.t2 * 7); bx.fillStyle = '#ffffff'; bx.fillRect(x - 12, foot - 60, 24, 52); bx.globalAlpha = 1; }
    for (i = 0; i < f.n1; i++) w10Letter(x, f.v1 - f.y - f.h + i * 5, 0.1, ((f.age >> 2) + i) & 1 ? W10.goldL : W10.red, 0.7);          // there it is, in the glass
    if (!f.n1 && f.age % 110 < 14) { i = f.age % 110; thR('#ffffff', x - 8 + (i >> 2) * 2, foot - 16 - i * 3, 3, 10); thR('#ffffff', x - 4 + (i >> 2) * 2, foot - 20 - i * 3, 3, 10); }
    bx.restore();
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x + f.w * 0.5 - cx), y = Math.round(f.y + f.h - cy), d = f.facing;
    thBox(x - 10, y - 34, 20, 34, W10.blue, '#4058a0', W10.ink); thBox(x - 12, y - 60, 24, 28, W10.marble, '#fcfaf0', W10.marbleD); thBox(x - 9, y - 78, 18, 18, '#f0b088', '#f8d0a8', '#b87c58'); thR('#24705c', x - 12, y - 78, 24, 6);
    thBox(d > 0 ? x + 2 : x - 26, f.s0 === 3 ? y - 26 : y - 60, 24, f.s0 === 3 ? 24 : 52, '#a8d0e0', '#fcfaf0', W10.gold);
  }
});

// --- Triplicate Form ----------------------------------------------------------------
// s0 0 marching, 1 folding itself up, 2 the leap, 3 flat (open), 4 copying itself, 5 fanning out
// num.copy: a copy, torn by one letter. n0: whose copy, as his number plus one. n1: how often it has copied itself.
// s2 1: there is a copy to be made. v0 its place in the row.
var FORM_SLOT = [1, 0, -1];                              // where the real one goes: always this order, never twice the same
function formLead(f) { return f.n0 > 0 ? Foes.a[f.n0 - 1] : null; }
function formCopies(f) { var c = 0, i = Foes.a.indexOf(f) + 1, k; for (k = 0; k < Foes.n; k++) if (Foes.a[k].alive && Foes.a[k].kind === f.kind && Foes.a[k].n0 === i) c++; return c; }
function formFold(f) { f.alive = false; f.paid = true; foeDying(f, 0); fxPaper(f.x + f.w * 0.5, f.y + f.h * 0.4, 0, 5); }
function formSplit(f) {
  var at = FORM_SLOT[f.n1++ % 3], me = Foes.a.indexOf(f) + 1, k, c, x = f.x, foot = f.y + f.h;
  for (k = -1; k <= 1; k++) {
    if (k === at) c = f;
    else { c = foeSummon(f, f.kind, x / TS, foot / TS, f.facing, 'copy'); if (!c) continue; c.x = c.px = x; c.y = c.py = foot - c.h; c.n0 = me; }
    c.s0 = 5; c.t0 = 0.34; c.v0 = k; c.vx = k * 2 * TS / 0.34; c.vy = -160; c.safeT = 0.4; c.grounded = false;
  }
  foeSound(f, 'paperTear'); fxPaper(x + f.w * 0.5, foot - f.h * 0.5, 0, 8); fxRing(x + f.w * 0.5, foot - f.h * 0.5, 60, '#fcfaf0');
}
var FOE_TRIPLICATE = foeKind({
  id: 'triplicate', name: 'TRIPLICATE FORM', w: 1.2, h: 1.75, hp: 4, touch: 12, score: 150, col: '#e8e2d2',
  num: { speed: 84, see: 13, reach: 5.2, tell: 0.8, leap: 330, up: 430, rest: 0.95, split: 0.8, copy: 0 },
  vars: { copy: { name: 'COPY', hp: 1, score: 10, num: { copy: 1 }, fire: null }, memo: { name: 'MEMO', hp: 1, score: 40, num: { copy: 1 }, fire: null } },
  // While it is three it throws nothing: that would say which one is real.
  fire: { see: 15, near: 6.5, high: 4, every: 2.7, tell: 0.6, sight: true, ok: function (f) { return f.s0 === 0 && !f.s2 && w9Time(f, 310, 0.6) && w10Level(f) && !formCopies(f); }, go: function (f) {
    if (w9Go(f, 310) && fireFlat(f.x + f.w * 0.5 + f.facing * 24, w10Head(f), f.facing, 310, W10_STAR)) foeSound(f, 'w10.flap');
  } },
  step: function (f, dt) {
    var n = f.num, dx = w10Dx(f), side = dx >= 0 ? 1 : -1, lead = formLead(f), i, o;
    if (lead && !lead.alive) { formFold(f); return; }
    if (f.s2 && f.grounded && f.s0 !== 4) { f.s2 = 0; f.s0 = 4; f.tellT = 0; }
    if (f.s0 === 0) {
      f.vx = 0; if (f.t0 > 0) f.t0 -= dt;
      if (w10Near(f, n.see, 5, 4) && f.grounded) {
        f.facing = side;
        var room = true;                                  // not on each other's toes: three are three to look at
        for (i = 0; i < Foes.n; i++) { o = Foes.a[i]; if (o !== f && o.alive && o.kind === f.kind) { var q = (o.x - f.x) * side; if (q > 0 && q < TS * 1.7 && Math.abs(o.y - f.y) < TS) room = false; } }
        if (f.t0 <= 0 && w10Near(f, n.reach, 3, 2)) f.s0 = 1;
        else if (room && Math.abs(dx) > TS * 0.6 && w10Go(f, side)) f.vx = side * n.speed;
      }
    } else if (f.s0 === 1) {
      f.vx = 0;
      if (!foeTell(f, n.tell)) { f.s0 = 2; f.vx = f.facing * n.leap; f.vy = -n.up; f.grounded = false; f.t0 = 0; foeSound(f, 'w10.flap'); }
    } else if (f.s0 === 2) {
      f.t0 += dt;
      if (f.grounded && f.t0 > 0.05) { f.s0 = 3; f.t0 = n.rest; f.vx = 0; foeSound(f, 'w10.slap'); fxDust(f.x + f.w * 0.5, f.y + f.h, 1, 2); fxDust(f.x + f.w * 0.5, f.y + f.h, -1, 2); }
    } else if (f.s0 === 3) {
      f.vx = 0; f.t0 -= dt; f.safeT = 0.05;
      if (f.t0 <= 0) { f.s0 = 0; f.t0 = 0.5 + (f.v0 + 1) * 0.4; }                      // one after the other from now on
    } else if (f.s0 === 4) {
      f.vx = 0; f.safeT = 0.05;
      if (!foeTell(f, n.split)) { formSplit(f); }
      else if (f.age % 6 === 0) fxPaper(f.x + f.w * 0.5, f.y + 8, 0, 1);
    } else {
      f.t0 -= dt; if (f.t0 <= 0) { f.vx = 0; f.s0 = 0; f.t0 = 0.6 + (f.v0 + 1) * 0.4; }
    }
    if (!n.copy && f.age % 78 === 0 && f.s0 !== 4 && formCopies(f)) foeSound(f, 'w10.blink');
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how) {
    if (f.num.copy) { foeSound(f, 'paperTear'); if (how === 'stomp') { formFold(f); return 1; } return; }
    if (how === 'stomp') { if (f.s0 === 4) return 1; f.s0 = 3; f.t0 = 0.5; return; }
    if (f.s0 === 4) return 'block';                       // both hands full of itself
    if (f.hp > 1 && !formCopies(f)) f.s2 = 1;
  },
  dead: function (f) { var i = Foes.a.indexOf(f) + 1, k; for (k = 0; k < Foes.n; k++) if (Foes.a[k].alive && Foes.a[k].kind === f.kind && Foes.a[k].n0 === i) formFold(Foes.a[k]); },
  anim: function (f) {
    if (f.stunT > 0 || f.hurtT > 0) return 'triplicate.hurt';
    if (f.s0 === 4) return w10Hold(f, 'triplicate.copy', Math.min(3, Math.floor(foeTelling(f) * 4)), 5);
    if (f.s0 === 1 || foeFiring(f)) return w10Hold(f, 'triplicate.move', 0, 6);
    if (f.s0 === 2) return w10Hold(f, 'triplicate.move', 4, 6);
    if (f.s0 === 3) return 'triplicate.hurt';
    if (Math.abs(f.vx) < 5) return w10Hold(f, 'triplicate.move', 1, 6);
    return 'triplicate.move';
  },
  paint: function (f, cx, cy) {
    var k, b = !f.num.copy && f.alive && f.age % 78 < 14 && f.s0 !== 4 && formCopies(f) > 0, ok;
    if (b && ((f.age % 78) >> 2 & 1) === 0) bx.globalAlpha = 0.3;       // THE BLINK: only the real one
    if (f.s0 === 1) { k = Math.min(1, foeTelling(f) * 3); ok = w10Lean(f, cx, cy, -f.facing * 0.12 * k, 1 + 0.22 * k, 1 - 0.38 * k, (f.age >> 1 & 1) * 2 - 1, 0); }
    else if (foeFiring(f)) ok = w10Lean(f, cx, cy, -f.facing * 0.2 * Math.min(1, foeFiring(f) * 2), 1, 1.06, 0, 0);
    else if (f.s0 === 2) ok = w10Lean(f, cx, cy, f.facing * (0.5 + f.t0 * 0.8), 0.96, 1.04, 0, -6);
    else if (f.s0 === 3 && f.stunT <= 0 && f.alive) { k = f.t0 < 0.2 ? f.t0 * 5 : 1; ok = w10Lean(f, cx, cy, f.facing * 1.35 * k, 1, 1, -f.facing * f.h * 0.42 * k, -11 * k); }
    else ok = sprDrawAnim(bx, f.anim, Math.round(f.x - cx) + f.w * 0.5, Math.round(f.y - cy) + f.h, f.facing < 0, f.def.pal);
    bx.globalAlpha = 1;
    return ok;
  },
  over: function (f, cx, cy) {                            // and its paper-clip shines while it does
    w9Hand(f, W10_STAR, 24, f.h - crouchHeight() - 18, cx, cy);
    if (f.num.copy || f.age % 78 >= 16 || f.s0 === 4 || !formCopies(f)) return;
    var x = Math.round(f.x + f.w * 0.5 - cx), y = Math.round(f.y - cy) - 8, r = 4 + Math.round(Math.sin(f.age % 78 / 16 * Math.PI) * 9);
    thR(W10.goldL, x - r, y - 1, r * 2, 3); thR(W10.goldL, x - 1, y - r, 3, r * 2); thR('#ffffff', x - 2, y - 2, 5, 5);
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx), y = Math.round(f.y - cy); thBox(x, y, f.w, f.h - 14, '#f4efe0', '#ffffff', W10.marbleD); thR(W10.blue, x + 8, y + 16, 8, 3); thR(W10.blue, x + 22, y + 16, 8, 3); thR(W10.blue, x + 10, y + 28, 18, 3); thR(W10.line, x + 8, y + f.h - 14, 6, 14); thR(W10.line, x + f.w - 14, y + f.h - 14, 6, 14);
  }
});

// --- Denied Stamp -------------------------------------------------------------------
// s0 0 following overhead, 1 up and aiming, 2 coming down, 3 down for a moment, 4 stuck in its own ink (open)
// n1 which of the three this is. v0 where it will land. n0 the floor there.
var DENIED_BEAT = [0.8, 0.8, 1.25];                      // short, short, long
var FOE_DENIED = foeKind({
  id: 'denied', name: 'DENIED STAMP', w: 1.6, h: 1.9, hp: 4, score: 200, col: '#c0352f', heavy: true, flies: true, stun: 0.9,
  touch: function (f) { return f.s0 === 2 ? 15 : f.s0 >= 3 ? 0 : 8; },
  num: { see: 12, high: 5.6, speed: 330, wait: 1.1, lock: 0.3, stuck: 1.35, burn: 3, hurt: 10 },
  step: function (f, dt) {
    var n = f.num, mid = f.x + f.w * 0.5, him = P.x + P.w * 0.5, ty, v;
    if (f.t2 > 0) f.t2 -= dt;
    if (f.s0 < 2) {
      var h = f.homeX + f.w * 0.5, far = f.leash || TS * 20, go = Math.abs(him - mid) < n.see * TS && Math.abs(P.y - f.y) < TS * 14 && Math.abs(him - h) < far + TS * 4;
      him = Math.max(h - far, Math.min(h + far, him));
      ty = (go || f.s0 === 1 ? Math.min(P.y + P.h, f.s0 === 1 && f.n1 > 0 ? f.n0 : 1e9) - n.high * TS : f.homeY) - f.h * 0.5 + Math.sin(f.age * 0.09) * 5;
      v = go ? him : h;
      if (f.s0 === 1) v = f.tellT > n.lock ? him : f.v0;
      f.vx = approach(f.vx, Math.max(-n.speed, Math.min(n.speed, (v - mid) * 7)), 2400 * dt);
      f.vy = approach(f.vy, Math.max(-620, Math.min(260, (ty - f.y) * 7)), 3200 * dt);
      if (f.s0 === 1 && f.tellT > n.lock) { f.v0 = him; f.n0 = w10Floor(him, P.y + P.h - 4, 9); }
      if (f.s0 === 0) {
        if (f.t0 > 0) f.t0 -= dt;
        if (go && f.t0 <= 0 && Math.abs(him - mid) < TS && f.y + f.h < P.y - TS) { f.s0 = 1; f.n1 = 0; f.tellT = 0; f.v0 = him; f.n0 = w10Floor(him, P.y + P.h - 4, 9); }
      } else if (!foeTell(f, DENIED_BEAT[f.n1])) {
        if (f.n0 < 0) { f.s0 = 0; f.t0 = 0.5; }            // nothing to stamp there
        else { f.s0 = 2; f.vx = 0; f.vy = 300; f.x = f.v0 - f.w * 0.5; foeSound(f, 'w10.drop'); }
      }
    } else if (f.s0 === 2) {
      f.vx = 0; f.vy = Math.min(1250, f.vy + 6000 * dt); f.dropThrough = f.y + f.h < f.n0 - 10;
      if (f.y > f.n0 + TS * 6) { f.s0 = 0; f.t0 = 1; f.dropThrough = false; }
    } else {
      f.vx = f.vy = 0; f.t0 -= dt;
      if (f.t0 <= 0) { if (f.s0 === 3) { f.s0 = 1; } else { f.s0 = 0; f.t0 = n.wait; foeSound(f, 'w10.flap'); } }
    }
    var falling = f.s0 === 2;
    f.grounded = false; moveEntity(f, f.vx * dt, f.vy * dt);
    if (falling && (f.hitY === 1 || f.y + f.h >= f.n0)) {
      f.y = Math.min(f.y, f.n0 - f.h); f.vy = 0; f.dropThrough = false;
      deniedDown(f);
      f.n1++; f.s0 = f.n1 < 3 ? 3 : 4; f.t0 = f.n1 < 3 ? 0.14 : n.stuck;
    }
  },
  hit: function (f, how, dirX) {
    if (how === 'stomp') {                                // on its handle: down it goes at once, and stays
      if (f.s0 === 4) return;
      if (f.s0 < 2) { f.v0 = f.x + f.w * 0.5; f.n0 = w10Floor(f.v0, f.y + f.h, 14); if (f.n0 >= 0) { f.s0 = 2; f.n1 = 2; f.vy = 500; f.tellT = 0; } }
      return 1;
    }
    if (how === 'mail' && f.s0 < 3 && FoeAt.y > f.y + f.h * 0.78) return 'block';               // that is the rubber
    if (how === 'mail' && f.s0 === 1) { f.vx = dirX * 260; f.v0 += dirX * TS * 1.4; }            // knocked off its aim
  },
  anim: function (f) {
    if (f.stunT > 0) return 'denied.hurt';
    if (f.s0 === 1) return w10Hold(f, 'denied.stamp', foeTelling(f) < 0.35 ? 0 : 1, 5);
    if (f.s0 === 2) return w10Hold(f, 'denied.stamp', 2, 5);
    if (f.s0 === 3) return w10Hold(f, 'denied.stamp', 3, 5);
    if (f.s0 === 4) return f.hurtT > 0 ? 'denied.hurt' : w10Hold(f, 'denied.stamp', f.t0 > f.num.stuck - 0.2 ? 3 : 4, 5);
    return f.hurtT > 0 ? 'denied.hurt' : 'denied.move';
  },
  paint: function (f, cx, cy) {
    var k = foeTelling(f), sink = 4;                       // the sheet has it a few pixels over its feet
    if (f.s0 === 1) return w10Lean(f, cx, cy, 0, 1 + 0.08 * k, 1 - 0.08 * k, k > 0.6 ? (f.age >> 1 & 1) * 4 - 2 : 0, -k * 8);
    if (f.s0 === 2) return w10Lean(f, cx, cy, 0, 0.88, 1.16, 0, sink);
    if (f.s0 === 3) return w10Lean(f, cx, cy, 0, 1.18, 0.78, 0, sink);
    if (f.s0 === 4 && f.alive) return w10Lean(f, cx, cy, Math.sin(f.age * 0.5) * 0.07, 1, f.t0 > f.num.stuck - 0.12 ? 0.8 : 1, 0, sink);
    return false;
  },
  under: function (f, cx, cy) {
    if (!f.alive || f.s0 === 0 || f.s0 > 2 || f.n0 < 0) return;
    var x = Math.round(f.v0 - cx), y = Math.round(f.n0 - cy), k = f.s0 === 2 ? 1 : foeTelling(f), lock = f.s0 === 2 || f.tellT <= f.num.lock, w = Math.round(14 + 18 * k);
    bx.globalAlpha = 0.35 + 0.3 * k; thR(lock ? W10.red : W10.ink, x - w, y - 4, w * 2, 5); thR(lock ? W10.red : W10.ink, x - w + 6, y - 6, w * 2 - 12, 2); bx.globalAlpha = 1;
  },
  over: function (f, cx, cy) {                            // which beat it is: three lamps over it, the long one long
    if (f.s0 < 1 || f.s0 > 3) return;
    var x = Math.round(f.x + f.w * 0.5 - cx), y = Math.round(f.y - cy) - 18, i, q = x - 21;
    for (i = 0; i < 3; i++) { var w = i === 2 ? 20 : 8; thR(W10.line, q - 2, y - 2, w + 4, 9); thR(i < f.n1 ? '#6c1418' : i === f.n1 ? (f.age & 4 ? '#ffe8a0' : W10.redL) : W10.marbleD, q, y, w, 5); q += w + 6; }
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx), y = Math.round(f.y - cy), h = Math.round(f.h); thBox(x + 14, y, f.w - 28, h - 30, '#c0352f', '#f07860', '#8c2028'); thBox(x, y + h - 32, f.w, 20, '#c0352f', '#f07860', '#8c2028'); thBox(x + 2, y + h - 12, f.w - 4, 12, '#38384c', '#5b5f73', W10.line);
    thR('#fcfaf0', x + 17, y + 14, 7, 8); thR('#fcfaf0', x + f.w - 24, y + 14, 7, 8);
  }
});
function deniedDown(f) {
  var x = f.x + f.w * 0.5, foot = f.n0, i, t;
  foeSound(f, 'w10.thump'); feelHit(0.25, x, foot); feelShake(f.n1 === 2 ? 0.45 : 0.25);
  fxCloud(x - 20, foot - 4, -1, 2); fxCloud(x + 20, foot - 4, 1, 2);
  inkCross(x, foot, 60, f.num.burn, f.num.hurt);
  for (i = 0; i < Things.n; i++) {                        // and everything loose nearby lets go
    t = Things.a[i];
    if (!t.gone && t.def.id === 'crumble' && x > t.x - TS * 3 && x < t.x + t.w + TS * 3 && Math.abs(t.y - foot) < TS * 7) t.def.land(t, P, 0);
  }
}

// --- Back-Dater -----------------------------------------------------------------------
// s0 0 on his slow way, 1 winding himself up, 2 the ring, 3 run down (open).   t0 until the next one, v0 the long hand
var DATER_EVERY = 3.6;
var FOE_BACKDATER = foeKind({
  id: 'backdater', name: 'BACK-DATER', w: 1.8, h: 1.65, hp: 5, touch: 8, score: 250, col: '#c9a24a', heavy: true, stun: 1.1,
  num: { speed: 26, see: 13, every: DATER_EVERY, tell: 1.0, rest: 1.3, ring: 8.5 },
  // Not when the ring is as good as due.
  fire: { see: 15, near: 5.5, high: 4, every: 2.9, tell: 0.6, sight: true, ok: function (f) { return f.s0 === 0 && f.t0 > 0.6 && w9Time(f, 300, 0.6) && w10Level(f); }, go: function (f) {
    if (w9Go(f, 300) && fireFlat(f.x + f.w * 0.5 + f.facing * 26, w10Head(f), f.facing, 300, W10_CUCKOO)) foeSound(f, 'w10.sprong');
  } },
  revive: function (f) { f.t0 = 1.2; },
  step: function (f, dt) {
    var n = f.num, dx = w10Dx(f), near = w10Near(f, n.see, 7, 5);
    if (Math.abs(dx) < TS * 24) rwTick();
    if (f.s0 === 0) {
      f.vx = 0;
      if (near) {
        if (Math.abs(dx) > TS) f.facing = dx >= 0 ? 1 : -1;
        var was = f.t0; f.t0 -= dt;
        if (f.t0 < 1.5 && Math.floor(was * 2) !== Math.floor(f.t0 * 2)) foeSound(f, 'w10.tick');
        if (Math.abs(dx) > TS * 5 && w10Go(f, f.facing) && w10Leash(f, f.facing, 4)) f.vx = f.facing * n.speed;
        if (f.t0 <= 0 && f.grounded) { if (RW.run) f.t0 = 0.3; else f.s0 = 1; }
      }
    } else if (f.s0 === 1) {
      f.vx = 0;
      if (f.age % 7 === 0) foeSound(f, 'w10.tick');
      if (!foeTell(f, n.tell)) {
        var t = thingSpawn(TH_BACKRING, f.x + f.w * 0.5 - 16, f.y + f.h * 0.5 - 16, 32);
        if (t) { t.n0 = n.ring * TS; t.s2 = Foes.a.indexOf(f) + 1; }
        f.s0 = 2; f.t0 = 0.85; foeSound(f, 'w10.rewind'); feelShake(0.15);
      }
    } else {
      f.vx = 0; f.t0 -= dt;
      if (f.t0 <= 0) { if (f.s0 === 2) { f.s0 = 3; f.t0 = n.rest; foeSound(f, 'w10.rundown'); } else { f.s0 = 0; f.t0 = n.every; } }
    }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how, dirX) {
    if (how === 'stomp' && f.s0 === 3) return 1;          // he is as flat as he gets
    if (f.s0 === 1) {                                     // hit while he winds himself up: the spring jumps out, and there is no ring
      f.s0 = 3; f.t0 = f.num.rest + 0.5; f.tellT = 0; foeSound(f, 'w10.sprong'); fxChips(f.x + f.w * 0.5 - f.facing * 10, f.y + 6, 7, W10.gold); fxStar(f.x + f.w * 0.5, f.y, 4);
      return;
    }
    if (how === 'mail' && dirX === f.facing && f.s0 === 0) { foeSound(f, 'w10.ping'); f.t0 += 0.6; fxSpark(f.x + f.w * 0.5 - f.facing * 20, FoeAt.y, -f.facing, 4, W10.goldL); }  // on the glass of his back: the hands jump
  },
  anim: function (f) {
    if (f.stunT > 0) return 'backdater.hurt';
    if (f.s0 === 1) return w10Hold(f, 'backdater.rewind', foeTelling(f) < 0.4 ? 0 : (f.age >> 2 & 1), 5);
    if (f.s0 === 2) return w10Hold(f, 'backdater.rewind', f.t0 > 0.6 ? 2 : 3, 5);
    if (f.s0 === 3) return f.hurtT > 0 ? 'backdater.hurt' : w10Hold(f, 'backdater.rewind', 4, 5);
    if (f.hurtT > 0) return 'backdater.hurt';
    if (Math.abs(f.vx) < 5) return w10Hold(f, 'backdater.move', 0, 6);
    f.rate = 0.5; return 'backdater.move';
  },
  paint: function (f, cx, cy) {
    if (f.s0 === 1) { var k = foeTelling(f); return w10Lean(f, cx, cy, Math.sin(f.age * 1.3) * 0.05 * (1 + k), 1 + 0.1 * k, 1 + 0.12 * k, 0, 0); }
    if (f.s0 === 3 && f.stunT <= 0 && f.alive) return w10Lean(f, cx, cy, f.facing * 0.06, 1.05, 0.88 + Math.sin(f.age * 0.12) * 0.03, 0, 0);
    return false;
  },
  over: function (f, cx, cy) {                            // how far it will reach, before it does
    if (foeFiring(f)) {                                   // in and out of its little door, on a spring
      var k0 = foeFiring(f), out = k0 > 0.75 ? 26 : 8 + Math.abs(Math.sin(k0 * 9)) * 12, sx = Math.round(f.x + f.w * 0.5 - cx), sy = Math.round(f.y + f.h - crouchHeight() - 18 - cy), j;
      for (j = 0; j < out; j += 4) thR(j & 4 ? W10.goldL : W10.goldD, sx + f.facing * j - 2, sy - (j & 4 ? 4 : 0), 3, 8);
      w9Hand(f, W10_CUCKOO, out, f.h - crouchHeight() - 18, cx, cy);
    }
    if (f.s0 !== 1) return;
    var x = f.x + f.w * 0.5 - cx, y = f.y + f.h * 0.5 - cy, k = foeTelling(f), r = f.num.ring * TS, i, a;
    for (i = 0; i < 24; i++) { a = i * Math.PI / 12 - f.age * 0.03; bx.globalAlpha = 0.35 + 0.5 * k; thR(i & 1 ? W10.goldL : '#7cc8f8', Math.round(x + Math.cos(a) * r) - 3, Math.round(y + Math.sin(a) * r) - 3, 6, 6); }
    bx.globalAlpha = 1;
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x + f.w * 0.5 - cx), y = Math.round(f.y + f.h - cy), d = f.facing;
    thR('#3a3450', x - 20, y - 10, 10, 10); thR('#3a3450', x + 8, y - 10, 10, 10); thBox(d > 0 ? x + 16 : x - 38, y - 34, 22, 20, '#24705c', '#50a884', '#144034');
    w10Clock(x - d * 6, y - 30, 24, -f.age * (f.s0 === 1 ? 0.05 : 0.004), '#fcfaf0', W10.ink);
  }
});

// --- Foreman ------------------------------------------------------------------------------
// s0 0 on his way, 1 the bell goes up, 2 ringing, 3 the bell goes back for a blow, 4 down with it, 5 out of breath (open)
// t1 until he may ring again. n1 how many are still to come through the door, v0 where it stands, v1 how far open it is.
var FOE_FOREMAN = foeKind({
  id: 'foreman', name: 'FOREMAN', w: 1.9, h: 2.5, hp: 8, touch: 18, score: 300, col: '#8c5040', heavy: true, stun: 0.8,
  num: { speed: 46, see: 12, tell: 1.1, every: 7, blow: 0.9, reach: 3.1, hurt: 20, rest: 1.15, daze: 1.7, hurry: 6, more: 2 },
  // What he has in his belt: to somebody still out of hearing, and between two rings of the bell.
  fire: { see: 15, near: 5, high: 6, every: 3, tell: 0.6, ok: function (f) { return f.s0 === 0 && f.grounded && (f.t1 > 0.8 || Math.abs(w10Dx(f)) > f.num.see * TS); }, go: function (f) {
    if (w9Go(f, 0) && w9Lob(f, f.x + f.w * 0.5 + f.facing * 22, f.y + f.h * 0.3, 1, 0.6, W10_STAPLER)) foeSound(f, 'w10.shove');
  } },
  revive: function (f) { f.t1 = 0.5; },
  step: function (f, dt) {
    var n = f.num, dx = w10Dx(f), side = dx >= 0 ? 1 : -1, near = w10Near(f, n.see, 6, 4);
    if (f.t1 > 0 && near) f.t1 -= dt;
    foremanDoor(f, dt);
    if (f.s0 === 0) {
      f.vx = 0;
      if (near && f.grounded) {
        f.facing = side;
        if (f.t1 <= 0) f.s0 = 1;
        else if (w10Near(f, n.reach, 1.6, 1.2)) f.s0 = 3;
        else if (w10Go(f, side) && w10Leash(f, side, 9)) f.vx = side * n.speed;
      }
    } else if (f.s0 === 1) {
      f.vx = 0;
      if (!foeTell(f, n.tell)) { f.s0 = 2; f.t0 = 0.7; foremanRing(f); }
    } else if (f.s0 === 2) {
      f.vx = 0; f.t0 -= dt; if (f.t0 <= 0) { f.s0 = 5; f.t0 = n.rest; f.t1 = n.every; }
    } else if (f.s0 === 3) {
      f.vx = 0;
      if (!foeTell(f, n.blow)) {
        f.s0 = 4; f.t0 = 0.22;
        var x = f.x + f.w * 0.5 + f.facing * TS * 1.9, foot = f.y + f.h;
        foeSound(f, 'w10.thump'); foeSound(f, 'w10.bell'); feelShake(0.45); fxRing(x, foot - 8, 56, W10.goldL);
        for (var i = 0; i < 4; i++) fxCloud(f.x + f.w * 0.5 + f.facing * (20 + i * 22), foot - 4, f.facing, 1);
        w10Each(foremanBlow, f);
      }
    } else {
      f.vx = 0; f.t0 -= dt;
      if (f.t0 <= 0) { if (f.s0 === 4) { f.s0 = 5; f.t0 = n.rest; } else f.s0 = 0; }
    }
    foeGravity(f, dt, TUNE.dogGravity);
  },
  hit: function (f, how) {
    if (how === 'stomp') { if (f.s0 !== 2) { f.s0 = 5; f.t0 = 0.4; } return; }                     // hat over his eyes
    if (how === 'mail' && f.s0 === 1 && FoeAt.y < f.y + f.h * 0.5) {                               // the bell itself: it goes off in his ear
      f.s0 = 5; f.t0 = 0.3; f.stunT = f.num.daze; f.t1 = f.num.every * 0.7; f.tellT = 0;
      foeSound(f, 'w10.bell'); fxRing(f.x + f.w * 0.5 + f.facing * 14, f.y, 44, W10.goldL); fxStar(f.x + f.w * 0.5 + f.facing * 14, f.y, 6);
    }
  },
  anim: function (f) {
    if (f.stunT > 0) return 'foreman.hurt';
    if (f.s0 === 1) return w10Hold(f, 'foreman.bell', foeTelling(f) < 0.25 ? 0 : 1, 5);
    if (f.s0 === 2) return w10Hold(f, 'foreman.bell', f.age >> 2 & 1 ? 1 : 2, 5);
    if (f.s0 === 3) return w10Hold(f, 'foreman.bell', foeTelling(f) < 0.3 ? 3 : 1, 5);
    if (f.s0 === 4) return w10Hold(f, 'foreman.bell', 4, 5);
    if (foeFiring(f)) return w10Hold(f, 'foreman.bell', 3, 5);
    if (f.hurtT > 0) return 'foreman.hurt';
    if (f.s0 === 5) return w10Hold(f, 'foreman.hurt', f.age >> 4 & 1, 2);
    if (Math.abs(f.vx) < 5) return w10Hold(f, 'foreman.move', 1, 6);
    f.rate = 0.6; return 'foreman.move';
  },
  paint: function (f, cx, cy) {
    var k = foeTelling(f);
    if (f.s0 === 1) return w10Lean(f, cx, cy, 0, 1 - 0.04 * k, 1 + 0.07 * k, k > 0.6 ? (f.age >> 1 & 1) * 2 : 0, 0);
    if (f.s0 === 3) return w10Lean(f, cx, cy, -f.facing * 0.34 * Math.min(1, k * 2.2), 1, 1, -f.facing * 6 * k + (k > 0.6 ? (f.age >> 1 & 1) * 2 : 0), 0);
    if (f.s0 === 4) return w10Lean(f, cx, cy, f.facing * 0.42, 1.06, 0.94, f.facing * 14, 0);
    if (foeFiring(f)) return w10Lean(f, cx, cy, -f.facing * 0.22 * Math.min(1, foeFiring(f) * 2), 1, 1, 0, 0);
    if (f.s0 === 5 && f.stunT <= 0 && f.alive) return w10Lean(f, cx, cy, f.facing * 0.1, 1.03, 0.94 + Math.sin(f.age * 0.18) * 0.03, 0, 0);
    return false;
  },
  over: function (f, cx, cy) {                            // the sound of it, going out over everybody
    w9Hand(f, W10_STAPLER, 22, f.h * 0.3, cx, cy);
    if (f.s0 !== 2 && !(f.s0 === 1 && foeTelling(f) > 0.3)) return;
    var x = f.x + f.w * 0.5 + f.facing * 20 - cx, y = f.y - 4 - cy, i, r, m = f.s0 === 2 ? 3 : 1;
    bx.strokeStyle = W10.goldL; bx.lineWidth = 3;
    for (i = 0; i < m; i++) { r = 16 + ((f.age * (f.s0 === 2 ? 5 : 1.5) + i * 40) % (f.s0 === 2 ? 120 : 26)); bx.globalAlpha = f.s0 === 2 ? 1 - r / 140 : 0.7; bx.beginPath(); bx.arc(x, y, r, -0.7, 0.7); bx.stroke(); bx.beginPath(); bx.arc(x, y, r, Math.PI - 0.7, Math.PI + 0.7); bx.stroke(); }
    bx.globalAlpha = 1;
  },
  under: function (f, cx, cy) {                           // the door his people come through
    if (f.v1 <= 0) return;
    var x = Math.round(f.v0 - cx), y = Math.round(f.n0 - cy), h = Math.round(86 * Math.min(1, f.v1 * 1.6)), o = Math.round(24 * Math.max(0, Math.min(1, f.v1 * 2 - 1)));
    thBox(x - 34, y - h - 8, 68, h + 8, W10.gold, W10.goldL, W10.goldD); thR('#5c3030', x - 27, y - h, 54, h);
    if (o) { thR('#f8b440', x - o, y - h, o * 2, h); thR('#ffe8a0', x - o + 4, y - h, Math.max(0, o * 2 - 8), h * 0.7); }
    thBox(x - 27, y - h, 26 - o, h, '#8c5040', '#b87c58', '#341c20'); thBox(x + 1 + o, y - h, 26 - o, h, '#8c5040', '#b87c58', '#341c20');
    if (h > 80) { thR('#f8b440', x - 5, y - h - 18, 10, 8); thR('#ffe8a0', x - 3, y - h - 16, 6, 4); }
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x + f.w * 0.5 - cx), y = Math.round(f.y + f.h - cy), d = f.facing;
    thBox(x - 18, y - 30, 36, 30, W10.blue, '#4058a0', W10.ink); thBox(x - 26, y - 62, 52, 36, W10.marble, '#fcfaf0', W10.marbleD); thBox(x - 16, y - 82, 32, 24, '#8c5040', '#b87c58', '#341c20'); thBox(x - 18, y - 90, 36, 10, '#2c2c3c', '#5b5f73', W10.line);
    thBox(x + d * 26 - 8, f.s0 === 1 || f.s0 === 2 ? y - 96 : y - 44, 16, 18, W10.gold, W10.goldL, W10.goldD);
  }
});
// In front of him, from his middle as far as the bell reaches. Everybody who stands there (js/duo.js: two of them).
function foremanBlow(f) {
  var n = f.num, foot = f.y + f.h, a = f.facing > 0 ? f.x + f.w * 0.5 : f.x + f.w * 0.5 - TS * n.reach;
  if (P.x < a + TS * n.reach && P.x + P.w > a && P.y + P.h > foot - TS * 1.1 && P.y < foot + 8) playerHurt(n.hurt, f.facing);
}
function foremanMine() { var c = 0, i; for (i = 0; i < Foes.n; i++) if (Foes.a[i].alive && Foes.a[i].kind === FOE_TRIPLICATE && Foes.a[i].v === 'memo') c++; return c; }
function foremanRing(f) {
  foeSound(f, 'w10.bell'); feelShake(0.2);
  for (var i = 0; i < Foes.n; i++) {
    var o = Foes.a[i];
    if (o === f || !o.alive || o.def.boss || o.kind === f.kind || Math.abs(o.x - P.x) > TS * 15 || Math.abs(o.y - f.y) > TS * 10) continue;
    o.hurryT = f.num.hurry; o.awake = true; o.seen = true; o.forgetT = TUNE.dogForget; fxStar(o.x + o.w * 0.5, o.y - 6, 3, W10.goldL);
  }
  f.n1 = Math.max(0, f.num.more - foremanMine());
  if (!f.n1) return;
  // Behind him, on ground: never between the two of them, never on top of the player.
  for (var k = 3; k >= -3; k--) {
    var x = f.x + f.w * 0.5 - f.facing * k * TS, y = w10Floor(x, f.y + f.h, 1);
    if (k && y >= 0 && w10Far(x, TS * 4) && !blockedBox(x - 28, y - 84, 56, 80)) { f.v0 = x; f.n0 = y; f.t2 = 0.9; foeSound(f, 'w10.slide'); f.v1 = 0.01; return; }
  }
  f.n1 = 0;
}
function foremanDoor(f, dt) {
  if (f.t2 > 0) f.t2 -= dt;
  if (f.n1 > 0 && f.t2 <= 0) {
    var s = foeSummon(f, FOE_TRIPLICATE, f.v0 / TS - 0.6, f.n0 / TS, f.facing, 'memo');
    if (s) { s.t0 = 0.8; s.v0 = 0; s.safeT = 0.4; s.vx = f.facing * 90; }
    f.n1--; f.t2 = 0.75; foeSound(f, 'w10.flap');
  }
  f.v1 = f.v1 > 0 ? approach(f.v1, f.n1 > 0 || f.t2 > 0 ? 1 : 0, dt * 2.4) : 0;
}

// --- An old friend in brass ------------------------------------------------------------------
// His lid is polished: what it stops, it sends back. From behind he is the panda he always was.
var PANDA_MAIL = { dmg: 10, r: 11, life: 1.6, back: true, backDmg: 2, draw: w10Returned };
foeVariant(FOE_PANDA, 'brass', {
  // Over the top of his lid, out of the basket.
  fire: { see: 15, near: 5, high: 6, every: 3.3, tell: 0.6, ok: function (f) { return f.s0 === 1 && f.grounded && !(f.n1 > 0); }, go: function (f) {
    if (w9Go(f, 0) && w9Lob(f, f.x + f.w * 0.5, f.y - 14, 1.05, 0.5, W10_WASTE)) foeSound(f, 'w10.flap');
  } },
  anim: function (f) { return foeFiring(f) && !foeOuch(f) ? w10Hold(f, 'panda.patrol', 2, 6) : FOE_DEFS[FOE_PANDA].anim(f); },
  name: 'BRASS PANDA', pal: { '#79838f': '#b08838', '#aab6c6': '#e8b848' }, col: '#c9a24a', hp: function () { return TUNE.pandaHp + 1; },
  step: function (f, dt) {
    stepPanda(f, dt);
    if (f.n1 > 0) { f.n1 -= dt; if (f.n1 <= 0) { shotFire(f.x + f.w * 0.5 + f.facing * 26, f.v1, f.facing * 430, 0, 0, PANDA_MAIL); foeSound(f, 'mailBack'); } }
  },
  hit: function (f, how, dirX) {
    var s = f.shield;
    if (how === 'back') { f.shield = 0; return; }
    if (!foeShielded(f, dirX)) return;
    if (how === 'mail') { f.shield = s; if (!(f.n1 > 0)) { f.n1 = 0.4; f.v1 = Math.min(f.y + f.h * 0.7, FoeAt.y); } }     // brass does not wear out
    return 'block';
  },
  over: function (f, cx, cy) { w9Hand(f, W10_WASTE, 0, -14, cx, cy); if (f.n1 > 0) w10Letter(f.x + f.w * 0.5 + f.facing * 22 - cx, f.v1 - cy, 0.1, f.age & 4 ? W10.goldL : W10.red, 0.8); }
});

if (typeof sfxAdd === 'function') {
  sfxAdd('w10.shove', [0.2, 0.22, true], function (t, B) { hiss('lowpass', 1400, 400, 1, 0.18, 0.3, t, B); tone('square', 140, 90, 0.12, 0.12, t, B); });
  sfxAdd('w10.scratch', [0.1, 0.16, true], function (t, B) { hiss('bandpass', 3200, 4600, 5, 0.04, 0.16, t, B); hiss('bandpass', 4200, 2800, 5, 0.04, 0.13, t + 0.05, B); });
  sfxAdd('w10.glass', [0.2, 0.35, true], function (t, B) { hiss('highpass', 4200, 6500, 1, 0.16, 0.26, t, B); var n = [2093, 2794, 2349, 3136]; for (var i = 0; i < 4; i++) tone('triangle', n[i], n[i] * 0.98, 0.16, 0.08, t + i * 0.05, B); });
  sfxAdd('w10.blink', [0.4, 0.16, true], function (t, B) { tone('sine', 1480, 1980, 0.06, 0.12, t, B); tone('sine', 1980, 2640, 0.08, 0.1, t + 0.07, B); });
  sfxAdd('w10.flap', [0.12, 0.2, true], function (t, B) { for (var i = 0; i < 3; i++) hiss('bandpass', 1500, 800, 2, 0.04, 0.24 - i * 0.05, t + i * 0.05, B); });
  sfxAdd('w10.slap', [0.12, 0.16, true], function (t, B) { hiss('bandpass', 2200, 700, 1, 0.09, 0.3, t, B); tone('sine', 220, 110, 0.07, 0.1, t, B); });
  sfxAdd('w10.drop', [0.12, 0.2, true], function (t, B) { tone('sawtooth', 700, 180, 0.16, 0.1, t, B); hiss('bandpass', 2400, 700, 1, 0.16, 0.16, t, B); });
  sfxAdd('w10.thump', [0.1, 0.3, true], function (t, B) { tone('sine', 120, 42, 0.26, 0.5, t, B); hiss('lowpass', 900, 160, 1, 0.16, 0.45, t, B); hiss('bandpass', 2200, 1200, 2, 0.05, 0.2, t, B); });
  sfxAdd('w10.bell', [0.3, 0.8, true], function (t, B) { for (var i = 0; i < 3; i++) { tone('triangle', 988, 984, 0.5, 0.16, t + i * 0.13, B); tone('sine', 2470, 2460, 0.3, 0.07, t + i * 0.13, B); } });
  sfxAdd('w10.sprong', [0.3, 0.43, true], function (t, B) { for (var i = 0; i < 6; i++) tone('triangle', 300 + (i & 1) * 160 + i * 30, 240 + i * 40, 0.09, 0.2 - i * 0.025, t + i * 0.06, B); hiss('highpass', 3000, 5000, 2, 0.08, 0.2, t, B); });
  sfxAdd('w10.rundown', [0.4, 0.6, true], function (t, B) { for (var i = 0; i < 5; i++) hiss('bandpass', 2600 - i * 300, 1800 - i * 200, 5, 0.035, 0.26 - i * 0.03, t + i * i * 0.022 + i * 0.03, B); tone('sawtooth', 240, 70, 0.5, 0.07, t, B); });
}
