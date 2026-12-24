'use strict';
// World 1, level 1-1: who lives on Haines Avenue and what answers when he delivers. A letter that comes near is drawn in:
//
//   doorslot    a front door with a brass flap. The house answers: a treat is thrown after him, the dog is whistled home, or a link rings
//   flagbox     a private mailbox. The flag goes up and it sounds its note; when the whole row is up it plays its tune and rings its link
//   garagedoor  shut it is a wall, until its link rings. Who stands behind it sleeps until then
//   catwindow   a cat, asleep, a flower pot, and what is below
//   treat, flowerpot   what flies out of those: never placed in a level
//
// GOING BACK TO A FLAG: each of them remembers how it was when he touched the flag (streetMark) and is that again.
// Drawn by design/art/w01-street-things.js; every one has a plain drawing in code for as long as its sheet is not there.

var STREET_HZ = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349.3, 2637, 3136, 3520, 4186, 4698.6];      // the glockenspiel: C major pentatonic, so that any row is a tune
if (typeof sfxAdd === 'function') {
  sfxAdd('w01.flap', [0.05, 0.3, 0], function (t, B) { hiss('bandpass', 2600, 1700, 4, 0.05, 0.26, t, B); tone('square', 880, 700, 0.04, 0.10, t, B); tone('triangle', 1480, 1440, 0.20, 0.09, t + 0.05, B); hiss('bandpass', 1900, 1200, 4, 0.04, 0.12, t + 0.10, B); });
  sfxAdd('w01.bulb', [0.05, 0.3, 0], function (t, B) { hiss('highpass', 5200, 4200, 2, 0.02, 0.10, t, B); tone('sine', 1568, 1568, 0.10, 0.10, t + 0.02, B); tone('sine', 2093, 2093, 0.18, 0.10, t + 0.08, B); });
  sfxAdd('w01.dooropen', [0.08, 0.26, 0], function (t, B) { tone('sawtooth', 170, 260, 0.14, 0.05, t, B); hiss('bandpass', 700, 1100, 3, 0.12, 0.10, t, B); });
  sfxAdd('w01.doorshut', [0.08, 0.2, 0], function (t, B) { tone('triangle', 170, 80, 0.10, 0.24, t, B); hiss('lowpass', 1500, 500, 1, 0.07, 0.20, t, B); });
  sfxAdd('w01.treat', [0.05, 0.28, 0], function (t, B) { hiss('bandpass', 500, 1500, 2, 0.14, 0.16, t, B); tone('triangle', 420, 880, 0.16, 0.14, t, B); tone('triangle', 660, 1320, 0.16, 0.10, t + 0.09, B); });
  sfxAdd('w01.plop', [0.05, 0.16, 0], function (t, B) { tone('sine', 300, 620, 0.09, 0.20, t, B); });
  sfxAdd('w01.herdog', [0.1, 0.3, 0], function (t, B) { tone('sine', 1500, 2300, 0.12, 0.16, t, B); tone('sine', 2300, 1700, 0.14, 0.14, t + 0.12, B); hiss('bandpass', 3000, 3600, 5, 0.22, 0.05, t, B); });
  sfxAdd('w01.wag', [0.1, 0.5, 1], function (t, B) { for (var i = 0; i < 4; i++) hiss('bandpass', i & 1 ? 900 : 1300, i & 1 ? 700 : 1500, 3, 0.07, 0.13, t + i * 0.11, B); tone('triangle', 520, 700, 0.09, 0.10, t + 0.04, B); });
  sfxAdd('w01.flagup', [0.04, 0.1, 0], function (t, B) { tone('square', 300, 620, 0.05, 0.05, t, B); hiss('highpass', 3000, 4000, 2, 0.04, 0.08, t, B); });
  sfxAdd('w01.garageup', [0.2, 0.6, 0], function (t, B) { hiss('bandpass', 380, 900, 2, 0.36, 0.30, t, B); for (var i = 0; i < 6; i++) { tone('square', 90 + i * 14, 70 + i * 12, 0.05, 0.12, t + i * 0.055, B); hiss('bandpass', 1800, 1300, 5, 0.03, 0.14, t + i * 0.055, B); } tone('sine', 120, 50, 0.16, 0.34, t + 0.35, B); });
  sfxAdd('w01.garagerattle', [0.08, 0.3, 0], function (t, B) { for (var i = 0; i < 4; i++) { tone('square', 120 - i * 8, 90, 0.04, 0.11, t + i * 0.05, B); hiss('bandpass', 1500, 1000, 4, 0.04, 0.16, t + i * 0.05, B); } });
  sfxAdd('w01.meow', [0.2, 0.5, 1], function (t, B) { tone('sawtooth', 480, 820, 0.14, 0.09, t, B); tone('triangle', 820, 390, 0.30, 0.18, t + 0.13, B); hiss('bandpass', 1400, 800, 4, 0.30, 0.05, t + 0.10, B); });
  STREET_HZ.forEach(function (hz, i) {
    sfxAdd('w01.glock' + i, [0.04, 0.72, 0], function (t, B) { tone('sine', hz, hz, 0.70, 0.20, t, B); tone('sine', hz * 2.76, hz * 2.76, 0.14, 0.07, t, B); tone('triangle', hz * 0.5, hz * 0.5, 0.30, 0.08, t, B); hiss('highpass', 6000, 5000, 2, 0.02, 0.10, t, B); });
  });
}

// --- what they share ----------------------------------------------------------

// The letter that is on its way to t: within `pad` px of its box, nothing solid between, and nobody alive in front of it whom he may have
// meant. It is used up (one that goes through things is not); where it was is kept in t.v0, t.v1. True if there was one.
function streetCatch(t, pad, ax, ay) {
  for (var i = 0; i < Toss.n; i++) {
    var m = Toss.a[i], k, f, d = m.vx > 0 ? 1 : -1;
    if (m.leg || m.x < t.x - pad || m.x > t.x + t.w + pad || m.y < t.y - pad || m.y > t.y + t.h + pad) continue;
    for (k = 0; k < Foes.n; k++) {
      f = Foes.a[k];
      if (f.alive && f.holdT <= 0 && !foeUntouchable(f) && m.y > f.y - 8 && m.y < f.y + f.h + 8 && (d > 0 ? f.x + f.w > m.x && f.x < m.x + 72 : f.x < m.x && f.x + f.w > m.x - 72)) break;
    }
    if (k < Foes.n || !hasLineOfSight(m.x, m.y, ax, ay)) continue;
    t.v0 = m.x; t.v1 = m.y; t.dir = Math.abs(m.vx) > 60 ? d : P.x + P.w * 0.5 < ax ? 1 : -1;
    if (!m.pass) tossKill(i);
    return true;
  }
  return false;
}
// How it was when he touched the last flag.
function streetMark(t, state) { if (P.checkI !== t.cp) { t.cp = P.checkI; t.was = state; } }
function streetPay(t, points) { if (!t.paid) { t.paid = 1; P.score += points; } }

sprAdd([
  { sheet: 'w01-door-bits.png', clip: 'w01.pts100', w: 26, h: 12, x: 0, y: 0, frames: 1 }, { sheet: 'w01-door-bits.png', clip: 'w01.pts50', w: 18, h: 12, x: 28, y: 0, frames: 1 },
  { sheet: 'w01-door-bits.png', clip: 'w01.letter', w: 18, h: 12, x: 48, y: 0, frames: 1, ox: 9, oy: 6 },
  { sheet: 'w01-door-bits.png', clip: 'w01.door.flap0', w: 28, h: 13, x: 0, y: 14, frames: 1 }, { sheet: 'w01-door-bits.png', clip: 'w01.door.flap1', w: 28, h: 13, x: 30, y: 14, frames: 1 },
  { sheet: 'w01-door-bits.png', clip: 'w01.door.flap2', w: 28, h: 13, x: 60, y: 14, frames: 1 }, { sheet: 'w01-door-bits.png', clip: 'w01.door.flap3', w: 28, h: 13, x: 90, y: 14, frames: 1 },
  { sheet: 'w01-door-bits.png', clip: 'w01.door.lamp0', w: 16, h: 24, x: 0, y: 30, frames: 1 }, { sheet: 'w01-door-bits.png', clip: 'w01.door.lamp1', w: 16, h: 24, x: 18, y: 30, frames: 1 },
  { sheet: 'w01-door-bits.png', clip: 'w01.door.glow', w: 72, h: 60, x: 40, y: 30, frames: 1, ox: 36, oy: 26 }, { sheet: 'w01-door-bits.png', clip: 'w01.door.room', w: 40, h: 74, x: 120, y: 0, frames: 1 },
  { sheet: 'w01-door-bits.png', clip: 'w01.door.dog', w: 42, h: 44, x: 162, y: 0, frames: 2 }
]);
for (var STREET_I = 0; STREET_I < 5; STREET_I++) {
  sprAdd([{ sheet: 'w01-door' + STREET_I + '.png', clip: 'w01.door' + STREET_I, w: 88, h: 128, x: 0, y: 0, frames: 2 }, { sheet: 'w01-door-folk.png', clip: 'w01.door.folk' + STREET_I, w: 64, h: 52, x: 0, y: STREET_I * 52, frames: 4 }]);
  [[178, 40], [219, 17], [237, 7]].forEach(function (q, k) {
    sprAdd([{ sheet: 'w01-door' + STREET_I + '.png', clip: 'w01.door' + STREET_I + '.top' + k, w: q[1], h: 36, x: q[0], y: 0, frames: 1 }, { sheet: 'w01-door' + STREET_I + '.png', clip: 'w01.door' + STREET_I + '.low' + k, w: q[1], h: 38, x: q[0], y: 36, frames: 1 }]);
  });
}
for (STREET_I = 0; STREET_I < 9; STREET_I++) sprAdd([{ sheet: 'w01-flagbox.png', clip: 'w01.box' + STREET_I, w: 53, h: 48, x: 0, y: STREET_I * 48, frames: 2, ox: 26, oy: 40 }, { sheet: 'w01-flagbox.png', clip: 'w01.box' + STREET_I + '.post', w: 28, h: 34, x: 107, y: STREET_I * 48, frames: 1, ox: 14, oy: 33 }]);
for (STREET_I = 0; STREET_I < 3; STREET_I++) sprAdd({ sheet: 'w01-garagedoors.png', clip: 'w01.garage' + STREET_I, w: 144, h: 116, x: 0, y: STREET_I * 118, frames: 1 });
sprAdd([
  { sheet: 'w01-flagboxflag.png', clip: 'w01.boxflag', w: 40, h: 32, x: 0, y: 0, frames: 5, ox: 16, oy: 27 },
  { sheet: 'w01-garageframe.png', clip: 'w01.garage.frame', w: 160, h: 128, x: 0, y: 0, frames: 1 }, { sheet: 'w01-garagein.png', clip: 'w01.garage.in', w: 144, h: 116, x: 0, y: 0, frames: 1 },
  { sheet: 'w01-doorcat.png', clip: 'w01.cat.window', w: 80, h: 76, x: 0, y: 0, frames: 1 }, { sheet: 'w01-doorcat.png', clip: 'w01.cat', w: 45, h: 34, x: 80, y: 0, frames: 6 }, { sheet: 'w01-doorpot.png', clip: 'w01.cat.pot', w: 22, h: 26, x: 0, y: 0, frames: 1 }
]);
// So many points, on their way up. k from 0 to 1.
function streetPoints(clip, n, x, y, k) {
  if (k < 0 || k >= 1 || (k > 0.75 && Math.floor(k * 40) & 1)) return;
  y -= Math.round(34 * (1 - (1 - k) * (1 - k)));
  if (sprDraw(bx, clip, 0, x, y)) return;
  thR('#1c1626', x - n * 4, y - 10, n * 8, 10); for (var i = 0; i < n; i++) thR('#fff2b0', x - n * 4 + 2 + i * 8, y - 8, 5, 6);
}
// The letter, sucked in: from where it was to the slot, smaller at the end.
function streetLetter(t, ax, ay, k, cx, cy) {
  var x = Math.round(t.v0 + (ax - t.v0) * k - cx), y = Math.round(t.v1 + (ay - t.v1) * k - cy);
  if (k < 0.8 && sprDraw(bx, 'w01.letter', 0, x, y)) return;
  thR('#1c1626', x - 6, y - 3, 12, 6); thR('#fcf8e8', x - 5, y - 2, 10, 4);
}

// --- the front door ------------------------------------------------------------
// s0: 0 waiting, 1 the letter is on its way, 2 the house answers, 3 done. t0 the way of the letter, t1 since the clap.
// n0 how far the top half is open, n1 the whole door; s1 what has been done of the answer; s2 the dog it has called (its number + 1).

var DOOR_FLY = 0.07, DOOR_SLOT = 39;                       // s, and px from the ground up to the flap
var TH_DOORSLOT = thingKind({
  id: 'doorslot', name: 'Front door with a flap', w: 2, h: 3, stretch: '', link: 0,
  tip: 'A front door to throw at, never a wall. One letter near it goes in at the flap, the lamp comes on, 100 points, and the house answers: 0 throws the item it says a few tiles ahead of him, 1 whistles the nearest dog home, 2 only rings the link. The link rings with any of them.',
  props: {
    look: { def: 0, min: 0, max: 4, step: 1, name: 'Looks: 0 red, 1 stable door, 2 blue with a cat flap, 3 yellow, 4 black and grand' },
    gives: { def: 0, min: 0, max: 2, step: 1, name: 'Answers with: 0 a treat, 1 a whistle for the dog, 2 only the link' },
    item: { pick: 'item', def: 'gummy', none: 'Gummy worms', name: 'The treat' },
    far: { def: 6.5, min: 2, max: 14, step: 0.5, name: 'Throws it this far (tiles)' }
  },
  reset: function (t) { t.cp = -9; t.was = 0; t.paid = 0; t.dir = 1; doorSet(t, 0); },
  respawn: function (t) { doorSet(t, t.was); },
  aim: function (t) { return t.link > 0 && t.s0 === 0 ? 2 : 0; },
  step: function (t, dt) {
    streetMark(t, t.s0 ? 1 : 0);
    if (t.s0 === 0) {
      t.t2 += dt;
      if (Toss.n && streetCatch(t, TS, t.x + t.w * 0.5, t.y + t.h - DOOR_SLOT)) { t.s0 = 1; t.t0 = 0; }
    } else if (t.s0 === 1) {
      t.t0 += dt; if (t.t0 >= DOOR_FLY) doorClap(t);
    } else { t.t1 += dt; if (t.s0 === 2) doorAnswer(t, dt); }
  },
  draw: doorslotDraw
});
function doorSet(t, done) { t.s0 = done ? 3 : 0; t.on = !!done; t.s1 = t.s2 = 0; t.t0 = 0; t.t1 = 99; t.n0 = t.n1 = 0; t.t2 = t.i * 0.7; }
function doorClap(t) {
  var x = t.x + t.w * 0.5, y = t.y + t.h - DOOR_SLOT;
  t.s0 = 2; t.on = true; t.t1 = 0; t.s1 = 0;
  thingSfx(t, 'w01.flap'); thingSfx(t, 'w01.bulb'); fxStar(x, y, 3); fxPaper(x, y, -t.dir, 1);
  streetPay(t, 100);
  if (t.link) thingSignal(t.link, true);
}
function doorAnswer(t, dt) {
  var g = t.num.gives | 0, open = 0, wide = 0;
  if (g === 0) {
    open = t.t1 > 0.04 && t.t1 < 1.25 ? 1 : 0;
    if (t.s1 === 0 && open) { t.s1 = 1; thingSfx(t, 'w01.dooropen'); }
    if (t.s1 === 1 && t.t1 >= 0.17) { t.s1 = 2; doorThrow(t); }
    if (t.s1 === 2 && !open) { t.s1 = 3; thingSfx(t, 'w01.doorshut'); }
    if (t.t1 > 1.5) t.s0 = 3;
  } else if (g === 1) {
    if (t.s1 < 2) open = t.t1 > 0.06 ? 1 : 0; else if (t.s1 === 2) wide = open = 1;
    if (t.s1 === 0 && t.t1 >= 0.14) { t.s1 = 1; thingSfx(t, 'w01.herdog'); }
    if (t.s1 === 1 && t.t1 >= 0.52) { t.s1 = 2; thingSfx(t, 'w01.herdog'); thingSfx(t, 'w01.dooropen'); t.s2 = doorDog(t); t.t0 = t.n2 = 0; }
    if (t.s1 === 2) { t.t0 += dt; if (!t.s2 ? t.t0 > 1.1 : !doorCall(t, dt)) { t.t0 = 0; t.s1 = t.s2 < 0 ? 3 : 4; } }
    if (t.s1 === 3) { open = wide = 1; t.t0 += dt; if (t.t0 > 1.1) t.s1 = 4; }                                       // he is in, and one sees by which end
    if (t.s1 === 4) { open = wide = 0; t.s1 = 5; t.t0 = 0; thingSfx(t, 'w01.doorshut'); }
    if (t.s1 === 5) { t.t0 += dt; if (t.t0 > 0.3) t.s0 = 3; }
  } else t.s0 = 3;
  t.n0 = open ? Math.min(1, t.n0 + dt * 14) : Math.max(0, t.n0 - dt * 9);
  t.n1 = wide ? Math.min(1, t.n1 + dt * 12) : Math.max(0, t.n1 - dt * 9);
}

// Where a treat may come down: some tiles on, on ground he can reach, with nothing in between.
var DOOR_AIR = 0.46;                                       // s in the air
var DOOR_AT = [0, -0.5, 0.5, -1, 1, -1.5, 1.5, -2.5, -3.5, -4.5, -5.5];
function doorLand(t) {
  var mid = t.x + t.w * 0.5, foot = Math.round((t.y + t.h) / TS), i, c, r, col, ok, v, far = t.num.far;
  // Whoever runs past gets it thrown to where he will be; for everybody else it is as far as the level says.
  if (P.vx * t.dir > 120) far = Math.max(far - 1.5, Math.min(far + 2.5, ((P.x + P.w * 0.5 - mid) * t.dir + Math.abs(P.vx) * DOOR_AIR) / TS + 0.6));
  for (i = 0; i < DOOR_AT.length; i++) {
    if (far + DOOR_AT[i] < 1) continue;
    col = Math.floor((mid + t.dir * (far + DOOR_AT[i]) * TS) / TS); ok = true;
    for (c = Math.floor(mid / TS); c !== col + t.dir && ok; c += t.dir) if (isBlocking(tileAt(c, foot - 2)) || isBlocking(tileAt(c, foot - 3))) ok = false;
    if (!ok) continue;
    for (r = foot - 2; r <= foot + 3; r++) {
      v = tileAt(col, r); if (!isBlocking(v) && v !== ONEWAY && v !== HAZARD) continue;
      if (v === HAZARD || isBlocking(tileAt(col, r - 1)) || tileAt(col, r - 1) === HAZARD) break;
      return { x: col * TS + (TS - ITEM_BOX) * 0.5, y: (r - 1) * TS };
    }
  }
  return { x: mid - ITEM_BOX * 0.5, y: (foot - 1) * TS };
}
function doorThrow(t) {
  var at = doorLand(t), kind = levelKinds().item.byName[t.num.item], x = t.x + t.w * 0.5 - ITEM_BOX * 0.5 + t.dir * 20, y = t.y + 12;
  if (kind === undefined || kind === IT_LETTER) kind = IT_GUMMY;
  thingSfx(t, 'w01.treat');
  var q = thingSpawn(TH_TREAT, x, y, ITEM_BOX, { what: kind });
  if (!q) { itemSpawn(at.x, at.y, kind, false); return; }
  q.h = ITEM_BOX; q.s0 = kind; q.v0 = x; q.v1 = y; q.n0 = at.x; q.n1 = at.y; q.t0 = 0;
  q.t1 = DOOR_AIR;
}

// The nearest dog, as its number + 1. A kind that will not come says fetch: false.
function doorDog(t) {
  var best = 0, d, near = 16 * TS, i, f;
  for (i = 0; i < Foes.n; i++) {
    f = Foes.a[i]; if (!f.alive || f.def.boss || f.def.fetch === false || f.holdT > 0 || !/dog$/.test(f.def.id) || /bull|board|skate/.test(f.def.id)) continue;
    d = Math.abs(f.x + f.w * 0.5 - t.x - t.w * 0.5); if (d < near && Math.abs(f.y + f.h - t.y - t.h) < TS * 7) { near = d; best = i + 1; }
  }
  if (best) { f = Foes.a[best - 1]; f.t0 = 0.5; fxStar(f.x + f.w * 0.5, f.y - 6, 2); }
  return best;
}
// It stops, looks round, and comes in great happy hops. False when it is in (s2 -1) or will never come.
function doorCall(t, dt) {
  var f = Foes.a[t.s2 - 1], d = t.x + t.w * 0.5 - f.x - f.w * 0.5;
  if (!f || !f.alive) return false;
  if (t.t0 > 7) { f.holdT = 0; return false; }
  f.holdT = 0.1; f.safeT = 0.2; f.tellT = 0; f.awake = true;
  if (t.t0 > 0.3) f.facing = d > 0 ? 1 : -1;
  if (Math.abs(d) < 14 && Math.abs(f.y + f.h - t.y - t.h) < 20) {
    f.alive = false; f.dieT = 0; f.deadT = TUNE.dogRespawn; f.holdT = 0;
    if (!f.paid) { if (typeof Tally !== 'undefined') { Tally.kills++; Tally.dealt += f.hp; } P.score += foeScore(f); }
    f.paid = !World.respawnFoes && !f.summoned;
    if (f.carry >= 0) { itemSpawn(f.x + f.w * 0.5 - 14, f.y, f.carry, true); f.carry = -1; }
    t.s2 = -1; thingSfx(t, 'w01.wag'); fxStar(t.x + t.w * 0.5, t.y + 30, 3, '#f0a8a0');
    return false;
  }
  if (f.hitX === f.facing) t.n2 = 1;                       // a step: the next hop is a high one
  if (f.grounded) {
    if (t.t0 < 0.42) f.vx = 0;
    else { f.vx = f.facing * Math.min(300, 60 + Math.abs(d) * 5); f.vy = t.n2 ? -520 : -260; t.n2 = 0; if (f.vt <= 0) { f.vt = 0.8; foeSound(f, 'w01.wag'); } fxDust(f.x + f.w * 0.5, f.y + f.h, -f.facing, 1); }
  } else if (!f.vx) f.vx = f.facing * 170;                  // over the edge of it, once it is up there
  f.vt -= dt;
  foeGravity(f, dt, TUNE.dogGravity);
  return true;
}

// The treat in the air. He may catch it there; otherwise it lies where it came down.
var TH_TREAT = thingKind({
  id: 'treat', name: 'A treat, thrown', w: 1, h: 1, own: true,
  step: function (t, dt) {
    t.t0 += dt;
    var k = Math.min(1, t.t0 / t.t1);
    t.x = t.v0 + (t.n0 - t.v0) * k; t.y = t.v1 + (t.n1 - t.v1) * k - TS * 2.2 * 4 * k * (1 - k);
    if (k >= 1) { t.gone = true; itemSpawn(t.n0, t.n1, t.s0, false); sfx('w01.plop', t.x, t.y); fxDust(t.x + 14, t.y + 28, 0, 3); }
  },
  zone: function (t) { if (t.t0 > 0.1 && itemSpawn(P.x, P.y + P.h * 0.4, t.s0, false)) t.gone = true; },      // in his hands, not where it brushed his cap
  respawn: function (t) { t.gone = true; },
  draw: function (t, cx, cy) { TreatPic.x = t.x; TreatPic.y = t.y; TreatPic.kind = t.s0; TreatPic.bob = t.t0 * 9; drawItem(TreatPic, cx, cy); }
});
var TreatPic = { x: 0, y: 0, w: 28, h: 28, kind: 0, n: 0, bob: 0, homeY: 0, vy: 0, settled: true };

var DOOR_COL = [['#b8443c', '#7c2c34'], ['#58a044', '#2f7040'], ['#4c80b8', '#345c8c'], ['#f0b848', '#b87c30'], ['#3c3c50', '#28244a']];
function doorslotDraw(t, cx, cy) {
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy), c = 'w01.door' + (t.num.look | 0), lit = t.on && (t.t1 > 0.2 || (Math.floor(t.t1 * 34) & 1)), i, k, on;
  if (!sprHas(c) || !sprHas('w01.door.flap0')) { doorPlain(t, x, y, lit, cx, cy); return; }
  // Before anybody has thrown: now and then somebody puts the light on inside, and it runs along the brass.
  k = t.t2 % 3.4;
  if (t.n0 > 0 || t.n1 > 0) thPic('w01.door.room', 0, x + 12, y + 14);
  if (t.s0 === 2 && t.s1 === 3 && t.num.gives === 1) thPic('w01.door.dog', Math.floor(t.t0 * 14) & 1, x + 11, y + 44);
  thPic(c + '.top' + (t.n0 < 0.15 ? 0 : t.n0 < 0.85 ? 1 : 2), 0, x + 12, y + 14); thPic(c + '.low' + (t.n1 < 0.15 ? 0 : t.n1 < 0.85 ? 1 : 2), 0, x + 12, y + 50);
  sprDraw(bx, c, lit || (!t.on && k < 1.3) ? 1 : 0, x + 32, y + 96);
  if (t.n1 < 0.15) thPic('w01.door.flap' + (t.s0 === 1 || t.t1 < 0.22 ? 3 : t.s0 === 0 && k > 0.2 && k < 0.44 ? (k < 0.32 ? 1 : 2) : 0), 0, x + 18, y + 50 + (t.t1 < 0.3 ? Math.floor(t.t1 * 30) & 1 : 0));
  i = t.num.look > 2 ? y + 3 : y - 18;
  if (lit) { bx.globalAlpha = 0.5; sprDraw(bx, 'w01.door.glow', 0, x + 32, i + 13); bx.globalAlpha = 1; }
  thPic('w01.door.lamp' + (lit ? 1 : 0), 0, x + 24, i);
  if (t.s0 === 2 && t.n0 > 0.5 && t.n1 < 0.5 && t.num.gives < 2) {
    on = t.num.gives ? (t.t1 > 0.12 && t.t1 < 0.44 ? 1 : 0) : t.t1 < 0.17 ? 1 : t.t1 < 0.42 ? 2 : 3;
    bx.save(); bx.beginPath(); bx.rect(x - 8, y - 30, 80, 80); bx.clip();
    sprDraw(bx, 'w01.door.folk' + (t.num.look | 0), on, x + 32, y + 58 + (on === 3 ? Math.floor(t.t1 * 9) & 1 : 0), t.dir < 0); bx.restore();
  }
  if (t.s0 === 1) streetLetter(t, t.x + 32, t.y + t.h - DOOR_SLOT, t.t0 / DOOR_FLY, cx, cy);
  streetPoints('w01.pts100', 3, x + 32, y + 24, t.t1 / 0.8);
}
// As long as its sheets are not there.
function doorPlain(t, x, y, lit, cx, cy) {
  var c = DOOR_COL[t.num.look | 0];
  thR('#1c1626', x + 6, y + 8, 52, 88); thR('#e8e0d0', x + 8, y + 10, 48, 84); thR('#1c1626', x + 12, y + 14, 40, 78);
  thR(t.n0 < 0.5 ? c[0] : '#f8b440', x + 14, y + 16, 36, 36); thR(t.n1 < 0.5 ? c[0] : '#f8b440', x + 14, y + 53, 36, 39);
  thR('#1c1626', x + 20, y + 53, 24, 8); thR('#f8b440', x + 22, y + 55, 20, 4); thR('#1c1626', x + 26, y - 2, 12, 12); thR(lit ? '#ffe8a0' : '#6c7c90', x + 28, y, 8, 8);
  if (t.s0 === 1) streetLetter(t, t.x + 32, t.y + t.h - DOOR_SLOT, t.t0 / DOOR_FLY, cx, cy);
  streetPoints('w01.pts100', 3, x + 32, y + 24, t.t1 / 0.8);
}

// --- the mailbox on its post -----------------------------------------------------
// s0: 0 the flag is down, 1 a letter is on its way in, 2 up. t1 since it went up, t2 since it last hopped.
// row its place in its row, many how many there are; wait the seconds until its note in the row's tune, below 0 none.

// The tune of Haines Avenue: up, up, home; down, down, up; and the big step, and home. Nine boxes, three times three.
var STREET_TUNE = [3, 4, 5, 3, 2, 4, 3, 6, 5], STREET_AT = [0, 1, 2, 4, 5, 6, 8, 9, 10], STREET_BEAT = 0.13;
var TH_FLAGBOX = thingKind({
  id: 'flagbox', name: 'Mailbox with a flag', w: 1, h: 2, stretch: '', link: 0,
  tip: 'Somebody\'s own mailbox. A letter puts its flag up, sounds its note and gives 50 points. When every one with the same link is up, the row plays its tune and rings the link. Nine in a row play the tune of the street by themselves.',
  props: {
    look: { def: 0, min: 0, max: 8, step: 1, name: 'Looks: barn, fish, house, boot, tin, duck, rocket, loaf, train' },
    note: { def: -1, min: -1, max: 11, step: 1, name: 'Its note, low to high (-1: the tune gives it one)' }
  },
  reset: function (t) {
    t.cp = -9; t.was = 0; t.paid = 0; t.dir = 1; t.row = 0; t.many = 0; t.again = 0;
    for (var i = 0; i < Things.n; i++) { var u = Things.a[i]; if (u.kind !== t.kind || u.link !== t.link) continue; t.many++; if (u.homeX < t.homeX || (u.homeX === t.homeX && u.i < t.i)) t.row++; }
    boxSet(t, 0);
  },
  respawn: function (t) { boxSet(t, t.was); t.again = 1; },
  aim: function (t) { return t.link > 0 && t.s0 === 0 ? 2 : 0; },
  step: function (t, dt) {
    streetMark(t, t.s0 ? 1 : 0);
    t.t1 += dt; t.t2 += dt;
    if (t.s0 === 0) {
      if (Toss.n && streetCatch(t, 14, t.x + 16, t.y + 18)) { t.s0 = 1; t.t0 = 0; }
      else if (streetRolls() && P.x + P.w > t.x + 6 && P.x < t.x + t.w - 6 && P.y < t.y + t.h && P.y + P.h > t.y) boxUp(t);     // his hand, on the way past
    } else if (t.s0 === 1) { t.t0 += dt; if (t.t0 >= 0.05) boxUp(t); }
    if (t.wait >= 0) {
      t.wait -= dt;
      if (t.wait < 0) { boxSound(t, true); if (t.row === t.many - 1) t.ring = 0.3; }
    }
    if (t.ring > 0) { t.ring -= dt; if (t.ring <= 0) { thingSignal(t.link, true); t.ring = 0; } }
    // Back at a flag he touched while the tune was still playing: the link had not rung yet.
    if (t.again) { t.again = 0; if (t.link && t.row === t.many - 1 && boxAll(t)) thingSignal(t.link, true); }
  },
  draw: flagboxDraw
});
function boxSet(t, up) { t.s0 = up ? 2 : 0; t.on = !!up; t.t0 = 0; t.t1 = t.t2 = 99; t.wait = -1; t.ring = 0; }
function boxNote(t) { return t.num.note >= 0 ? t.num.note | 0 : STREET_TUNE[t.many <= 9 ? 9 - t.many + t.row : t.row % 9]; }
// One flag sounds where it stands. The tune of the whole row has no place: the row is longer than he can hear, and half of it went missing.
function boxSound(t, tune) { t.t2 = 0; if (tune) sfx('w01.glock' + boxNote(t)); else thingSfx(t, 'w01.glock' + boxNote(t)); }
function boxAll(t) { for (var i = 0; i < Things.n; i++) { var u = Things.a[i]; if (u.kind === t.kind && u.link === t.link && u.s0 !== 2) return false; } return true; }
function boxBeat(t, row) { var k = t.many <= 9 ? 9 - t.many + row : row; return STREET_AT[k % 9] + 12 * Math.floor(k / 9); }
function boxUp(t) {
  t.s0 = 2; t.on = true; t.t1 = 0;
  boxSound(t); thingSfx(t, 'w01.flagup'); fxStar(t.x + 16, t.y + 4, 1); streetPay(t, 50);
  if (!t.link || !boxAll(t)) return;
  for (var i = 0; i < Things.n; i++) { var u = Things.a[i]; if (u.kind === t.kind && u.link === t.link) u.wait = 0.5 + (boxBeat(u, u.row) - boxBeat(u, 0)) * STREET_BEAT; }
}
// On a skateboard his hand is as good as a letter.
function streetRolls() { return !!P.ride && /board|skate/.test(P.ride.def.id); }

var BOX_FLAG = [18, 17, 15, 12, 15, 17, 11, 19, 19];                                     // how far right of its middle the flag is screwed on
function flagboxDraw(t, cx, cy) {
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy), k = t.num.look | 0, hop = t.t2 < 0.24 ? -Math.round(Math.sin(t.t2 / 0.24 * Math.PI) * 8) : 0, u = t.t1, w;
  if (!t.on) { w = (Things.now * 0.7 - t.row * 0.09) % 1; if (w > 0 && w < 0.1) hop = -2; }         // while they wait, a little nod runs along the row
  if (sprHas('w01.box' + k) && sprHas('w01.boxflag')) {
    sprDraw(bx, 'w01.box' + k + '.post', 0, x + 16, y + 63);
    sprDraw(bx, 'w01.box' + k, t.on ? 1 : 0, x + 16, y + 32 + hop);
    sprDraw(bx, 'w01.boxflag', !t.on ? 0 : u < 0.05 ? 1 : u < 0.13 ? 3 : u < 0.2 ? 4 : u < 0.27 ? 3 : t.t2 < 0.12 ? 3 : t.t2 < 0.24 ? 4 : 2, x + 16 + BOX_FLAG[k], y + (t.on ? 17 : 37) + hop);
  } else {
    thR('#1c1626', x + 12, y + 28, 8, 36); thR('#a87044', x + 14, y + 28, 4, 36); thR('#1c1626', x + 2, y + 6 + hop, 28, 24); thR('#6898b8', x + 4, y + 8 + hop, 24, 20);
    if (t.on) { thR('#1c1626', x + 25, y - 10 + hop, 11, 22); thR('#e2564e', x + 27, y - 8 + hop, 7, 8); } else { thR('#1c1626', x + 24, y + 14, 12, 8); thR('#e2564e', x + 26, y + 16, 8, 4); }
  }
  if (t.s0 === 1) streetLetter(t, t.x + 16, t.y + 18, t.t0 / 0.05, cx, cy);
  streetPoints('w01.pts50', 2, x + 16, y - 10, u / 0.7);
}

// --- the garage door ---------------------------------------------------------------
// s0: 0 shut, 1 on its way up, 2 open. v0 how far it is up (0 to 1); t1 how long it still rattles.

var GARAGE_SECS = 0.35;
var TH_GARAGEDOOR = thingKind({
  id: 'garagedoor', name: 'Garage door', w: 5, h: 4, stretch: '', link: 1,
  tip: 'A wall while it is shut. When its link rings it rattles up and stays up. An enemy placed behind it sleeps until then. He can stand on top of it, shut or open.',
  props: { look: { def: 0, min: 0, max: 2, step: 1, name: 'Looks: 0 blue panels, 1 green wood, 2 dented white' },
    prize: { pick: 'item', none: 'Nothing', name: 'What lies in it, three of them' } },
  reset: function (t) { t.cp = -9; t.was = 0; garageSet(t, 0); },
  respawn: function (t) { if (!t.was && t.s0 && !thingClear(t.x, t.y, t.w, t.h)) return; garageSet(t, t.was); },
  signal: function (t, on) { if (!on || t.s0) return; t.s0 = 1; t.on = true; t.t1 = 0; thingSfx(t, 'w01.garageup'); fxDust(t.x + 20, t.y + t.h, -1, 4); fxDust(t.x + t.w - 20, t.y + t.h, 1, 4); },
  blast: function (t) { if (!t.s0) garageRattle(t, 0.6); },
  step: function (t, dt) {
    var i, f, m;
    streetMark(t, t.s0 ? 1 : 0);
    if (t.t1 > 0) t.t1 -= dt;
    t.t2 += dt;
    if (t.s0 === 1) {
      t.v0 = Math.min(1, t.v0 + dt / GARAGE_SECS);
      if (t.v0 >= 0.7) garageCells(t, false);
      if (t.v0 >= 1) { t.s0 = 2; t.t2 = 0; feelShake(0.15); garagePrize(t); }
    }
    if (t.s0 === 2) return;
    // Who is behind it sleeps, and is no harm to anybody.
    for (i = 0; i < Foes.n; i++) { f = Foes.a[i]; if (f.alive && f.x + f.w > t.x && f.x < t.x + t.w && f.y + f.h > t.y && f.y < t.y + t.h) f.holdT = f.safeT = 0.1; }
    if (t.s0 === 0) for (i = 0; i < Toss.n; i++) {
      m = Toss.a[i];
      if (m.y > t.y && m.y < t.y + t.h && m.x + m.vx * dt * 1.5 > t.x - 6 && m.x + m.vx * dt * 1.5 < t.x + t.w + 6) garageRattle(t, 0.3);
    }
  },
  // Shut, its tiles carry him; open, the beam over it still does.
  surface: function (t, s) { if (t.v0 < 0.7) return false; s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  draw: function (t, cx, cy) { garageDraw(t, Math.round(t.x - cx), Math.round(t.y - cy)); },
  // Whoever sleeps behind it is drawn after it, so the middle of the door is laid over him again; the edges are not, where the carrier leans on it.
  drawFront: function (t, cx, cy) {
    if (t.v0 >= 1 || t.x > cx + view.w || t.x + t.w < cx || t.y > cy + view.h || t.y + t.h < cy) return;
    for (var i = 0, f; i < Foes.n; i++) { f = Foes.a[i]; if (f.alive && f.x + f.w > t.x && f.x < t.x + t.w && f.y + f.h > t.y && f.y < t.y + t.h) break; }
    if (i < Foes.n) garagePanel(t, Math.round(t.x - cx), Math.round(t.y - cy), 24);
  }
});
// Three of what it was told to keep, in a row, with a star over each: they are there when the door is up, and not a moment before.
function garagePrize(t) {
  var kind = t.num.prize ? levelKinds().item.byName[t.num.prize] : undefined, i, x;
  if (kind === undefined || kind === IT_LETTER) return;
  for (i = 0; i < 3; i++) { x = t.x + TS * (1 + i * 1.5); itemSpawn(x + (TS - ITEM_BOX) * 0.5, t.y + t.h - TS * 1.6, kind, false); fxStar(x + 16, t.y + t.h - TS * 1.4, 2); }
  thingSfx(t, 'w01.treat');
}
function garageCells(t, on) { for (var r = 0; r < 4; r++) for (var c = 0; c < 5; c++) thingSolid(t.tx + c, t.ty + r, on); }
function garageSet(t, open) { t.s0 = open ? 2 : 0; t.v0 = open ? 1 : 0; t.on = !!open; t.t1 = 0; t.t2 = 9; garageCells(t, !open); }
function garageRattle(t, secs) { if (t.t1 < 0.05) thingSfx(t, 'w01.garagerattle'); t.t1 = Math.max(t.t1, secs); }
var GARAGE_COL = ['#4c80b8', '#58a044', '#e8e0d0'];
function garageDraw(t, x, y) {
  if (t.v0 > 0) {
    if (!thPic('w01.garage.in', 0, x + 8, y + 12)) { thR('#4c2c2c', x + 8, y + 12, 144, 116); thR('#ffe8a0', x + 70, y + 24, 20, 8); }
    else if (t.s0 === 1 && Math.floor(t.v0 * 9) & 1) thR('rgba(28,22,38,0.4)', x + 8, y + 12, 144, 116);           // the lamp takes a moment
  }
  if (t.v0 < 1) garagePanel(t, x, y, 0);
  if (thPic('w01.garage.frame', 0, x, y)) return;
  thR('#1c1626', x, y, 160, 12); thR('#fcf8e8', x, y, 160, 2); thR('#e8e0d0', x + 2, y + 2, 156, 8); thR('#e8e0d0', x + 2, y + 10, 6, 118); thR('#e8e0d0', x + 152, y + 10, 6, 118);
}
// The door itself, as far down as it is; `edge` px of it left out on either side.
function garagePanel(t, x, y, edge) {
  var up = Math.round(116 * t.v0), j = t.t1 > 0 || t.s0 === 1 ? (Math.floor(Things.now * 40) & 1) * 2 - 1 : 0, v = t.t1 > 0.1 && Math.floor(Things.now * 25) % 3 === 0 ? 1 : 0;
  bx.save(); bx.beginPath(); bx.rect(x + 8 + edge, y + 12, 144 - edge * 2, 116 - up); bx.clip();
  if (!thPic('w01.garage' + (t.num.look | 0), 0, x + 8 + j, y + 12 - up - v)) { thR(GARAGE_COL[t.num.look | 0], x + 8, y + 12, 144, 116); for (var i = 28; i < 116; i += 28) thR('#1c1626', x + 8, y + 12 + i - up, 144, 2); }
  bx.restore();
}

// --- the cat on the sill --------------------------------------------------------------
// s0: 0 asleep, 1 the letter is on its way, 2 awake and offended, 3 its back turned on everybody. t1 since it woke.

var TH_CATWINDOW = thingKind({
  id: 'catwindow', name: 'Window with a cat', w: 2, h: 2, stretch: '', link: 0,
  tip: 'Hangs on a house front, three to seven tiles up. A letter wakes the cat, and the flower pot goes down on whatever is below. It flattens an enemy and never hurts him.',
  reset: function (t) { t.cp = -9; t.was = 0; t.paid = 0; t.dir = 1; catSet(t, 0); },
  respawn: function (t) { catSet(t, t.was); },
  step: function (t, dt) {
    streetMark(t, t.s0 ? 1 : 0);
    t.t1 += dt; t.t2 += dt;
    if (t.s0 === 0) { if (Toss.n && streetCatch(t, 12, t.x + 30, t.y + 34)) { t.s0 = 1; t.t0 = 0; } }
    else if (t.s0 === 1) {
      t.t0 += dt; if (t.t0 < 0.05) return;
      t.s0 = 2; t.t1 = 0; t.on = true; streetPay(t, 50); thingSfx(t, 'w01.meow'); fxPaper(t.x + 30, t.y + 34, -t.dir, 3);
    } else if (t.s0 === 2) {
      if (!t.s1 && t.t1 > 0.22) { t.s1 = 1; catPot(t); thingSfx(t, 'w01.pot'); if (t.link) thingSignal(t.link, true); }
      if (t.t1 > 2.4) t.s0 = 3;
    }
  },
  draw: catDraw
});
// It goes for whoever is under it: a little to one side, if that is where he stands.
function catPot(t) {
  var x = t.x + 38, y = t.y + 20, q = thingSpawn(TH_FLOWERPOT, x, y, 22, {}), best = TS * 2.6, i, f, d;
  if (!q) return;
  for (i = 0; i < Foes.n; i++) {
    f = Foes.a[i]; d = f.x + f.w * 0.5 - x - 11;
    if (f.alive && !f.def.boss && f.holdT <= 0 && f.y > y && f.y < y + TS * 12 && Math.abs(d) < best && !foeUntouchable(f)) { best = Math.abs(d); q.v0 = (d + f.vx * 0.3) / Math.sqrt(2 * (f.y - y) / 2200); }
  }
  q.v1 = -120;
}
function catSet(t, done) { t.s0 = done ? 3 : 0; t.s1 = done ? 1 : 0; t.on = !!done; t.t0 = 0; t.t1 = done ? 99 : -1; t.t2 = t.i * 1.3; }
function catDraw(t, cx, cy) {
  var x = Math.round(t.x - cx), y = Math.round(t.y - cy), k = t.t2 % 5;
  if (thPic('w01.cat.window', 0, x - 8, y - 4)) {
    if (!t.s1) thPic('w01.cat.pot', 0, x + 40, y + 21 - (t.s0 === 2 ? 2 : 0));
    k = t.s0 === 3 ? 5 : t.s0 === 2 ? (t.t1 < 1.1 ? 3 : 4) : k > 4.2 && k < 4.4 ? 2 : Math.floor(t.t2 * 0.8) & 1;
    thPic('w01.cat', k, x - 1, y + 13 - (t.s0 === 2 && t.t1 < 0.3 ? Math.round(Math.sin(t.t1 / 0.3 * Math.PI) * 12) : 0));
  } else {
    thR('#1c1626', x + 4, y, 56, 50); thR('#e8e0d0', x + 6, y + 2, 52, 46); thR('#6898b8', x + 12, y + 8, 40, 36); thR('#1c1626', x + 14, y + 24, 26, 20); thR('#dc9068', x + 16, y + 26, 22, 16);
    thR('#1c1626', x, y + 44, 64, 14); thR('#7a4a34', x + 2, y + 46, 60, 10); if (!t.s1) thR('#b8644c', x + 44, y + 32, 12, 12);
  }
  if (t.s0 === 1) streetLetter(t, t.x + 30, t.y + 34, t.t0 / 0.05, cx, cy);
  streetPoints('w01.pts50', 2, x + 26, y + 2, t.t1 < 0 ? -1 : t.t1 / 0.7);
}

// s0: 0 falling, 1 on the carrier's cap, where it sits for a while and he with it, 2 falling off him.
var TH_FLOWERPOT = thingKind({
  id: 'flowerpot', name: 'A flower pot, falling', w: 1, h: 1, own: true,
  step: function (t, dt) {
    var was = t.y + 22, i, f, foot, x, r;
    if (t.s0 === 1) {
      t.t0 += dt; t.x = P.x + P.w * 0.5 - 11; t.y = P.y - 17;
      if (t.t0 > 2.2 || P.knockT > 0 || (P.crouch && t.t0 > 0.3)) { t.s0 = 2; t.v0 = -P.facing * 70; t.v1 = -330; sfx('w01.plop', t.x, t.y); }
      return;
    }
    t.v1 = Math.min(900, t.v1 + 2200 * dt); t.y += t.v1 * dt; t.x += t.v0 * dt; t.t0 += dt; foot = t.y + 22; x = t.x + 11;
    for (i = 0; i < Foes.n; i++) {
      f = Foes.a[i];
      if (!f.alive || f.def.boss || f.holdT > 0 || f.x + f.w <= t.x + 2 || f.x >= t.x + 20 || foot < f.y || was > f.y + 16) continue;
      foeHurt(f, 9, f.facing, 'blast'); potSmash(t, f.y); return;
    }
    if (t.s0 === 0 && x > P.x - 8 && x < P.x + P.w + 8 && foot >= P.y + 2 && was < P.y + 24) { t.s0 = 1; t.t0 = 0; sfx('w01.plop', t.x, P.y); fxChips(x, P.y, 2, '#5a3636'); fxStar(x, P.y - 12, 2); return; }
    for (r = Math.floor(was / TS); r <= Math.floor(foot / TS); r++) if (r * TS >= was - 1 && (isBlocking(tileAt(Math.floor(x / TS), r)) || tileAt(Math.floor(x / TS), r) === ONEWAY)) { potSmash(t, r * TS); return; }
    if (t.y > World.py) t.gone = true;
  },
  respawn: function (t) { t.gone = true; },
  drawFront: function (t, cx, cy) { if (t.s0 === 1) thPic('w01.cat.pot', 0, Math.round(t.x - cx), Math.round(t.y - cy) - 3); },
  draw: function (t, cx, cy) { if (t.s0 === 1) return; var x = Math.round(t.x - cx), y = Math.round(t.y - cy); if (thPic('w01.cat.pot', 0, x, y - 3)) return; thR('#1c1626', x + 2, y + 6, 18, 16); thR('#b8644c', x + 4, y + 8, 14, 12); thR('#e2564e', x + 7, y, 8, 8); }
});
function potSmash(t, y) {
  t.gone = true; sfx('w01.pot', t.x, y); feelShake(0.12);
  fxChips(t.x + 11, y - 6, 6, '#b8644c'); fxChips(t.x + 11, y - 6, 3, '#5a3636'); fxDust(t.x + 11, y, 0, 4, '#7c4c3c'); fxPaper(t.x + 11, y - 10, 0, 3, '#e2564e');
}
