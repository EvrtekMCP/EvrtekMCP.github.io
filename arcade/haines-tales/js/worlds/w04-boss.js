'use strict';
// ---------------------------------------------------------------------------
// World 4, Sorting Works. The boss of this world: THE SORTER.
//
// A machine with a face, and it has never made a mistake. Parcels drop on belts
// that run into its mouth. A STRIPED one would choke it, and it knows: it stares at
// it, sweats, holds its mouth shut and slaps the lever of that belt over, and the
// parcel rides away. For as long as it does, that lever rattles, sparks and blinks. ONE
// letter at it (more do no harm) and the belt races back in: it swallows the thing,
// the panel falls open for five seconds, and only then does mail hurt.
//
//   phase 1  one hand slaps where he stands.         Which belt is running away with it?
//   phase 2  two hands, every slap turns a belt and runs on through the floor: step aside, then jump.
//   phase 3  it sucks everything in and spits parcels back (a letter returns them), and slaps blindly while it is open.
//
// HIS ROOM: a belt with a `hatch` over it and a `lever`, all three with one link
// number, up to three times, one above another, running towards him. He finds them
// himself when the arena shuts.
//
//   s0  0 waiting, 1 a hand is up (tell), 2 slapping, 4 cheeks full (tell), 5 spitting,
//       6 mouth opens (tell), 7 sucking, 8 choking, 9 OPEN, 10 slamming the panel shut
// ---------------------------------------------------------------------------

if (typeof sfxAdd === 'function') {
  sfxAdd('w04.slap', [0.12, 0.40, 0], function (t, B) { hiss('lowpass', 2600, 240, 1, 0.16, 0.55, t, B); tone('sine', 130, 38, 0.28, 0.50, t, B); });
  sfxAdd('w04.gulp', [0.20, 0.26, 0], function (t, B) { tone('sine', 420, 90, 0.18, 0.34, t, B); tone('sine', 90, 210, 0.08, 0.20, t + 0.17, B); });
  sfxAdd('w04.suck', [0.40, 0.67, 0], function (t, B) { hiss('bandpass', 380, 1700, 2, 0.60, 0.30, t, B); });
  sfxAdd('w04.spit', [0.10, 0.20, 0], function (t, B) { tone('square', 300, 90, 0.10, 0.16, t, B); hiss('bandpass', 1300, 400, 1, 0.14, 0.30, t, B); });
  sfxAdd('w04.choke', [0.60, 0.78, 0], function (t, B) { for (var i = 0; i < 4; i++) { tone('sawtooth', 190 + i * 40, 90, 0.10, 0.18, t + i * 0.2, B); hiss('bandpass', 900, 500, 3, 0.10, 0.20, t + i * 0.2, B); } });
  sfxAdd('w04.open', [0.60, 0.58, 0], function (t, B) { hiss('highpass', 1200, 5200, 1, 0.45, 0.22, t, B); tone('triangle', 523, 523, 0.12, 0.26, t, B); tone('triangle', 659, 659, 0.12, 0.26, t + 0.12, B); tone('triangle', 784, 784, 0.30, 0.28, t + 0.24, B); });
}

// What drops, phase by phase: [belt (0 is the lowest), striped]. In this order, always. A striped one is never further off than the
// second, so the next chance is five or six seconds away; the very first is on the belt he stands beside.
var SORT_FEED = [
  [[0, 1], [1, 0], [0, 1], [1, 0], [1, 1], [0, 0]],
  [[1, 1], [0, 0], [0, 1], [1, 0], [2, 1], [0, 0]],
  [[2, 1], [0, 0], [1, 1], [2, 0], [0, 1], [1, 0]]
];
var SORT_GAP = [3, 2.9, 2.8];                                // seconds between them
var SORT_FAST = 370;                                         // px/s: a belt that brings a striped one back
// 1 one hand, 2 both hands, 3 spit, 4 suck
var SORT_ACTS = [[1, 2], [2], [3, 2, 4, 2]];
// z.bad, belt by belt: 0 nothing, 1 a striped one has landed and he reaches for the lever, 2 it rides away and THE LEVER IS WANTED, 3 it comes back

function sorterZ(f) {
  if (!f.sorter) f.sorter = { n: 0, belts: [], link: [], hatches: [], levers: [], bad: [0, 0, 0], off: [0, 0, 0], slap: [0, 0, 0], fear: 0, fx: 0, fy: 0, hands: [{ s: 0 }, { s: 0 }], feed: 0, act: 0, eaten: 0, chew: 0, gape: 0, shots: 0, dizzy: 0 };
  return f.sorter;
}
function sorterFind(f) {
  var z = sorterZ(f), i, j, k;
  z.n = 0;
  for (i = 0; i < Things.n && z.n < 3; i++) {
    var h = Things.a[i];
    if (h.kind !== TH_HATCH || !h.link || h.gone || Math.abs(h.x - f.x) > TS * 34) continue;
    for (j = 0; j < Things.n; j++) if (Things.a[j].kind === TH_BELT && Things.a[j].link === h.link) break;
    if (j === Things.n) continue;
    for (k = z.n; k > 0 && z.belts[k - 1].y < Things.a[j].y; k--) { z.belts[k] = z.belts[k - 1]; z.hatches[k] = z.hatches[k - 1]; z.link[k] = z.link[k - 1]; }
    z.belts[k] = Things.a[j]; z.link[k] = h.link; z.hatches[k] = h; z.n++;
  }
  for (k = 0; k < z.n; k++) { z.levers[k] = null; for (j = 0; j < Things.n; j++) if (Things.a[j].kind === TH_LEVER && Things.a[j].link === z.link[k]) z.levers[k] = Things.a[j]; }
}
// Everything on its belts gone, the belts running in, his hands at his sides.
function sorterClear(f) {
  var z = sorterZ(f), i;
  // The pool may hold another level's things by now.
  for (i = 0; i < z.n; i++) if (z.belts[i].kind !== TH_BELT || z.belts[i].link !== z.link[i] || z.belts[i].i >= Things.n) z.n = 0;
  for (i = 0; i < Things.n; i++) { var t = Things.a[i]; if (t.kind === TH_PARCEL && t.link && !t.gone) parcelGone(t); }
  for (i = 0; i < z.n; i++) { z.bad[i] = z.off[i] = z.slap[i] = 0; if (z.levers[i]) z.levers[i].x = z.levers[i].homeX; z.belts[i].n1 = 0; z.hatches[i].t1 = 0; if (z.belts[i].on) thingSignal(z.belts[i].link, false); }
  z.hands[0].s = z.hands[1].s = 0; z.eaten = 0; z.chew = z.gape = 0; z.shots = 0; z.fear = 0;
}
// A belt turned back under a striped one stays turned: however many letters more hit that lever, and it runs three times as fast.
// (By itself, for the gate's players have to know it when they think ahead: that is `mail` in his kind.)
function sorterBack(f) {
  var z = sorterZ(f), k, b;
  for (k = 0; k < z.n; k++) {
    b = z.belts[k];
    if (z.bad[k] === 2 && !b.on) z.bad[k] = 3;
    if (z.bad[k] === 2 && !f.phase) b.v1 = 75 * f.facing;     // the first round: a letter that comes late still turns it
    if (z.bad[k] !== 3) continue;
    if (b.on) thingSignal(b.link, false);
    b.v1 = SORT_FAST * -f.facing; if (z.levers[k]) z.levers[k].t1 = 0.3;
  }
}
// What he is afraid of: 1 the lamp says a striped one is coming, 2 it is on a belt, 3 it is coming back at him.
function sorterFear(f, z) {
  var i, k, t; z.fear = 0;
  for (k = 0; k < z.n; k++) {
    t = z.hatches[k];
    if (t.t1 > 0 && t.s1 && z.fear < 1) { z.fear = 1; z.fx = t.x + t.w * 0.5; z.fy = t.y + t.h * 0.5; }
  }
  for (i = 0; i < Things.n; i++) {
    t = Things.a[i]; if (t.kind !== TH_PARCEL || t.gone || !t.link || !t.s1) continue;
    for (k = 0; k < z.n; k++) if (z.link[k] === t.link) { var v = z.bad[k] === 3 ? 3 : t.on ? 2 : 1; if (v >= z.fear) { z.fear = v; z.fx = t.x + t.w * 0.5; z.fy = t.y + t.h * 0.5; } }
  }
}
// The lever that wants a letter: it shakes, spits sparks and will not be quiet.
function sorterLevers(f, z) {
  for (var k = 0; k < z.n; k++) {
    var l = z.levers[k]; if (!l) continue;
    var hot = z.bad[k] === 2; l.x = l.homeX + (hot ? ((f.age >> 1) & 1) * 6 - 3 : 0);
    if (!hot) continue;
    if (f.age % 7 === 0) fxSpark(l.homeX + 32, l.y + 16, (f.age % 14) ? 1 : -1, 4);
    if (f.age % 16 === 0) thingSfx(l, 'switch');
  }
}
function sorterMouthX(f) { return f.x + f.w * 0.5 + f.facing * 14; }
function sorterMouthY(f) { return f.y + f.h - 50; }

function stepSorter(f, dt) {
  var z = sorterZ(f), N = f.num, ph = Math.min(2, f.phase), i, m;
  f.vx = 0; f.facing = f.faceHome;
  if (z.chew > 0) z.chew -= dt;
  if (z.hello > 0) sorterHello(f, z, dt);
  sorterBack(f);
  sorterFear(f, z);
  sorterHands(f, z, dt);
  sorterParcels(f, z, dt);
  sorterLevers(f, z);
  // Nobody gets past him, and close to the mouth is close to the mouth.
  w4Each(sorterEdge, f);
  if (Duo.on) sorterPost(f);

  if (f.s0 === 0) {
    f.t0 -= dt;
    var busy = false; for (i = 0; i < z.n; i++) if (z.bad[i] === 1 || (z.bad[i] === 3 && !ph)) busy = true;      // his hands are full of his own trouble; later he hits out all the same
    if (f.t0 <= 0 && !busy) {
      var a = SORT_ACTS[ph][z.act % SORT_ACTS[ph].length];
      if (z.fear && a > 2) a = 2; else z.act++;              // he does not open his mouth while one of those is about
      if (a <= 2) { f.s0 = 1; f.n1 = a; sorterRaise(f, z, 0); }
      else if (a === 3) { f.s0 = 4; z.shots = Math.max(3, Math.min(4, z.eaten + 1)); }
      else f.s0 = 6;
    }
  } else if (f.s0 === 1) { if (!foeTell(f, N.tell)) { f.s0 = 2; f.t0 = f.n1 === 2 && !z.fear ? 1.4 : 0.75; } }
  else if (f.s0 === 2) { f.t0 -= dt; if (f.t0 <= 0) sorterRest(f); }
  else if (f.s0 === 4) { if (!foeTell(f, N.tell)) { f.s0 = 5; f.t0 = 0; } }
  else if (f.s0 === 5) {
    f.t0 -= dt;
    if (f.t0 <= 0) {
      if (z.shots-- <= 0) { z.eaten = 0; sorterRest(f); }
      else { f.t0 = 0.42; sorterSpit(f); }
    }
  } else if (f.s0 === 6) { if (!foeTell(f, N.tell + 0.1)) { f.s0 = 7; f.t0 = N.suck; } }
  else if (f.s0 === 7) {
    f.t0 -= dt;
    w4Each(sorterPull, f, dt);
    if ((f.age % 26) === 0) sfx('w04.suck', f.x, f.y + f.h);
    if ((f.age & 3) === 0) { m = 200 + (f.age * 37) % 420; fxPaper(sorterMouthX(f) + f.facing * m, sorterMouthY(f) - 60 + (f.age * 23) % 90, -f.facing, 1); }
    if (f.t0 <= 0) sorterRest(f);
  } else if (f.s0 === 8) {
    f.t0 -= dt;
    // It goes down the wrong way: three hiccups that lift the whole machine, each worse than the one before.
    var cough = sorterHic(f), next = (SORT_CHOKE - f.t0 + dt - 0.3) / 0.35;
    if (cough >= 0 && Math.floor(next) !== Math.floor(next - dt / 0.35)) {
      sfx('w04.slap', f.x + f.w * 0.5, f.y + f.h); feelShake(0.35 + cough * 0.15);
      fxDust(f.x, f.y + f.h, -1, 7, '#e8d0b0'); fxDust(f.x + f.w, f.y + f.h, 1, 7, '#e8d0b0');
      for (i = 0; i < 4; i++) fxPaper(f.x + f.w * (0.15 + i * 0.23), f.y + 40, i < 2 ? -1 : 1, 4 + cough * 2);
      fxCloud(f.x, f.y + f.h * 0.5, -1, 3); fxCloud(f.x + f.w, f.y + f.h * 0.5, 1, 3);
    }
    if (((f.t0 * 60) | 0) % 8 === 0) { puff(sorterMouthX(f), sorterMouthY(f), f.facing * 160, -120, 4, '#80c878'); fxChips(sorterMouthX(f), sorterMouthY(f), 2, W4_IRON[3]); }
    if (f.t0 <= 0) { f.s0 = 9; f.t0 = N.open; sfx('w04.open', f.x + f.w * 0.5, f.y + f.h * 0.7); feelShake(0.6); feelFlash('#ffd890', 0.25); fxCloud(sorterMouthX(f), sorterMouthY(f), f.facing, 6); }
  } else if (f.s0 === 9) {
    f.t0 -= dt;
    // Blind and coughing it still slaps about it, from the second round on: the same hand, the same second of warning.
    if (ph > 0 && !z.hands[0].s && f.t0 < f.num.open - f.num.flail && f.t0 > f.num.tell + 0.2) sorterRaise(f, z, 0);
    if (ph > 1 && !z.hands[1].s && z.hands[0].s === 1 && z.hands[0].t > 0.6 && f.t0 > f.num.tell + 0.2) sorterRaise(f, z, 1);
    if (z.hands[0].s === 1 || z.hands[1].s === 1) foeTell(f, N.tell);
    if ((f.age % 9) === 0) puff(f.x + f.w * (0.25 + (f.age * 7 % 50) / 100), f.y + 10, 0, -130, 2, '#e8f0f0');
    if (f.t0 <= 0) { f.s0 = 10; f.t0 = 0.6; }
  } else if (f.s0 === 10) {
    f.t0 -= dt;
    if (f.t0 <= 0) {
      sfx('w04.press', f.x, f.y + f.h); feelShake(0.4);
      fxCloud(sorterMouthX(f), f.y + f.h - 20, f.facing, 8);
      w4Each(sorterGust, f);
      for (i = 0; i < z.n; i++) z.belts[i].n1 = 0;
      f.t1 = 0.3; if (!SORT_FEED[ph][z.feed % SORT_FEED[ph].length][1]) z.feed++;      // the next one is striped again
      sorterRest(f); if (ph === 2) { f.s0 = 6; z.act = 3; f.t1 = 2.2; }                      // and draws a deep breath
    }
  }

  // The hatches, on a clock of their own.
  if (f.s0 < 8 && z.n) {
    f.t1 -= dt;
    if (f.t1 <= 0) {
      var q = SORT_FEED[ph][z.feed % SORT_FEED[ph].length], k = Math.min(q[0], z.n - 1);
      z.feed++; f.t1 = SORT_GAP[ph];
      hatchAsk(z.hatches[k], q[1], N.lamp, 0);
    }
  }
  foeGravity(f, dt, TUNE.dogGravity);
}
// What it does to him by being there, by breathing in, and by slamming its panel: to each of them, if they are two.
function sorterEdge(f) {
  var edge = f.facing < 0 ? f.x + 6 - P.w : f.x + f.w - 6;
  if ((f.facing < 0 ? P.x > edge : P.x < edge) && P.y + P.h > f.y + 20) { moveX(P, Math.max(-14, Math.min(14, edge - P.x))); }
}
function sorterPull(f, dt) {
  var far = Math.abs(P.x - f.x) < TS * 26;
  if (far && P.knockT <= 0 && P.hp > 0) moveX(P, -f.facing * f.num.pull * dt * (P.grounded ? 1 : 0.8));
}
function sorterGust(f) {
  if (Math.abs(P.x + P.w * 0.5 - sorterMouthX(f)) < TS * 6 && P.hp > 0) { P.vx = f.facing * 560; P.vy = Math.min(P.vy, -240); P.grounded = false; }     // a gust, not a blow
}
// The big parcel with the other one in it never comes down behind him or on him: nobody gets past him to touch it.
function sorterPost(f) {
  var b = Duo.box, x = f.facing < 0 ? f.x - 60 - b.w : f.x + f.w + 60;
  if (b.on && b.st > BOX_WAIT && b.st < BOX_OPEN && (f.facing < 0 ? b.x > x : b.x < x)) b.x = x;
}
// How it says good day: a parcel is lying at its mouth, it swallows that, and both hands come down. So he has seen it eat before it hits.
function sorterHello(f, z, dt) {
  var was = z.hello, p; z.hello -= dt;
  if (was === 1.5 && z.n) {
    p = w4Spawn(TH_PARCEL, { link: z.link[0] });
    if (p) { p.w = 44; p.h = 36; thingPut(p, (f.facing < 0 ? z.belts[0].x + z.belts[0].w - 90 : z.belts[0].x + 46), z.belts[0].y - 36); w4Body(p); p.n1 = 2; }
  }
  if (was > 0.55 && z.hello <= 0.55) { sfx('w04.slap', f.x + f.w * 0.5, f.y + f.h); feelShake(0.7); fxDust(f.x - 50, f.y + f.h, -1, 8, '#e8d0b0'); fxDust(f.x + f.w + 50, f.y + f.h, 1, 8, '#e8d0b0'); }
}
function sorterRest(f) { f.s0 = 0; f.t0 = f.num.wait; if (!sorterZ(f).n) sorterChoke(f); }

var SORT_CHOKE = 1.4;
// Which hiccup, 0 to 2, or -1; and how far it lifts him.
function sorterHic(f) { var t = SORT_CHOKE - f.t0 - 0.3; return f.s0 !== 8 || t < 0 ? -1 : Math.min(2, Math.floor(t / 0.35)); }
function sorterHop(f) { var n = sorterHic(f); return n < 0 ? 0 : Math.round(Math.sin(Math.min(1, ((SORT_CHOKE - f.t0 - 0.3) / 0.35 - n) / 0.8) * Math.PI) * (10 + n * 6)) * 2; }
function sorterChoke(f) {
  var z = sorterZ(f), i;
  f.s0 = 8; f.t0 = SORT_CHOKE; z.fear = 0; f.tellT = 0; Shots.n = 0;
  z.hands[0].s = z.hands[1].s = 0; z.chew = z.gape = 0;
  for (i = 0; i < z.n; i++) { z.belts[i].n1 = 1; z.bad[i] = z.slap[i] = 0; z.hatches[i].t1 = 0; }
  for (i = 0; i < Things.n; i++) { var t = Things.a[i]; if (t.kind === TH_PARCEL && t.link && !t.gone && t.s1) parcelGone(t); }
  sfx('w04.choke', f.x + f.w * 0.5, f.y + f.h * 0.7); feelHit(0.6, sorterMouthX(f), sorterMouthY(f));
}

// What is on its belts: it turns the belt under a striped one, and takes in
// whatever comes to the end.
function sorterParcels(f, z, dt) {
  var i, k, t, b, mx = sorterMouthX(f), my = sorterMouthY(f);
  z.gape = 0;
  for (k = 0; k < z.n; k++) {
    if (z.slap[k] > 0) { z.slap[k] -= dt; if (z.slap[k] <= 0 && z.bad[k] === 1) { z.bad[k] = 2; if (!z.belts[k].on) sorterTurn(z, k, true); if (z.levers[k]) { z.levers[k].t1 = 0; fxSpark(z.levers[k].x + 32, z.levers[k].y + 16, 1, 10); } feelShake(0.2); } }
    if (z.belts[k].on && !z.bad[k] && !(z.off[k] > 0)) z.off[k] = 2;      // turned for nothing: it goes back by itself
    if (z.off[k] > 0) { z.off[k] -= dt; if (z.off[k] <= 0 && z.belts[k].on && f.s0 < 8) sorterTurn(z, k, false); }
  }
  for (i = 0; i < Things.n; i++) {
    t = Things.a[i];
    if (t.kind !== TH_PARCEL || t.gone || !t.link) continue;
    for (k = 0; k < z.n; k++) if (z.belts[k].link === t.link) break;
    if (k === z.n) continue;
    b = z.belts[k];
    if (t.s0) {                                              // on its way down his throat
      t.t1 += dt / 0.42; z.gape = 1;
      var u = Math.min(1, t.t1);
      t.x = t.v0 + (mx - t.w * 0.5 - t.v0) * u; t.y = t.v1 + (my - t.h * 0.5 - t.v1) * u - Math.sin(u * Math.PI) * 46; t.v2 = u * 0.55;
      if (u < 1) continue;
      t.gone = true; sfx('w04.gulp', mx, my); fxPaper(mx, my, f.facing, 3);
      if (t.s1) { z.bad[k] = 0; z.off[k] = 0.01; sorterChoke(f); return; }
      z.chew = 0.7; z.eaten++;
      continue;
    }
    var c = t.x + t.w * 0.5, end = f.facing < 0 ? b.x + b.w : b.x, on = t.grounded && w4BeltAt(c, t.y + t.h) === b;
    if (f.s0 < 8 && (c - end) * -f.facing > -12) { t.s0 = 1; t.t1 = 0; t.v0 = t.x; t.v1 = t.y; continue; }
    if (f.s0 === 7 && on && (b.v1 > 0) === (f.facing < 0)) t.x += -f.facing * 150 * dt;
    if (on) {
      t.n0 = 0;
      if (t.s1 && !t.on) {                                   // out with that one
        t.on = true; z.off[k] = 0;
        if (b.on) z.bad[k] = 2; else if (!z.bad[k]) { z.bad[k] = 1; z.slap[k] = SORT_REACH; sorterReach(f, z, k); }
      }
    } else if (t.grounded) {
      t.n0 += dt;                                            // off the end, on the floor
      if (t.n0 > 0.45) { if (t.s1) { z.bad[k] = 0; z.off[k] = 0.5; fxCloud(f.x + f.w * 0.5, f.y - 40, f.facing, 5); } parcelGone(t); }      // phew
    }
  }
}
function sorterTurn(z, k, out) { thingSignal(z.belts[k].link, out); thingSfx(z.belts[k], 'switch'); }

// THE HANDS. s 1 up and over him, 2 coming down, 3 flat on the belt, 4 going back; 5 over his own mouth, 6 out to a lever (that one hurts nobody).
var SORT_REACH = 0.45;
function sorterReach(f, z, k) {
  var l = z.levers[k], i = z.hands[0].s && z.hands[0].s !== 5 ? 1 : 0, h = z.hands[i]; if (!l || (h.s && h.s !== 5)) return;
  if (!h.s) { h.hx = f.x + f.w * 0.5 + (i ? -1 : 1) * f.facing * 110; h.y = f.y + f.h - 60; }
  h.s = 6; h.t = 0; h.x0 = h.hx; h.y0 = h.y; h.x = l.homeX + 32; h.ty = l.y + 34; h.lock = false;
}
function sorterRaise(f, z, i) {
  var h = z.hands[i];
  if (Duo.on) h.who = i ? 1 - z.hands[0].who : Duo.cur;       // two hands and two of them: one for each
  h.s = 1; h.t = 0; h.x = P.x + P.w * 0.5; h.ty = f.y + f.h; h.y = f.y - 40; h.hx = f.x + f.w * 0.5 + (i ? -1 : 1) * f.facing * 120; h.lock = false;
  sorterAim(f, h);
}
// Who it is after: with two, the one it was raised for, as long as he is there.
function sorterMan(k) { return Duo.on && duoIn(k) ? Duo.a[k].P : P; }
function sorterAim(f, h) {
  var P = sorterMan(h.who), lo = f.facing < 0 ? World.arena ? (World.arena.gateTx + 2) * TS : 0 : f.x + f.w + 40, hi = f.facing < 0 ? f.x - 40 : World.px;
  h.x = Math.max(lo, Math.min(hi, P.x + P.w * 0.5));
  var y = w4Floor(h.x, P.y + P.h - 6);
  if (y > 0) h.ty = y;
}
function sorterHands(f, z, dt) {
  if (f.s0 === 8) return;
  for (var i = 0; i < 2; i++) {
    var h = z.hands[i], N = f.num;
    if (!h.s && i && z.fear > 1 && f.s0 < 3) { h.s = 5; h.t = 0; h.hx = f.x + f.w * 0.5 - f.facing * 110; h.y = f.y + f.h - 40; }
    if (!h.s) continue;
    h.t += dt;
    if (h.s === 5) {
      if (z.fear < 2 || f.s0 > 2) { h.s = 4; h.t = 0; continue; }
      h.hx += (f.x + f.w * 0.5 + f.facing * 10 - h.hx) * Math.min(1, dt * 16); h.y += (f.y + f.h - 6 - h.y) * Math.min(1, dt * 16); continue;
    }
    if (h.s === 6) {
      var q = Math.min(1, h.t / SORT_REACH); q = q * q * (3 - 2 * q);
      h.hx = h.x0 + (h.x - h.x0) * q; h.y = h.y0 + (h.ty - h.y0) * q - Math.sin(q * Math.PI) * 60;
      if (h.t > SORT_REACH + 0.12) { h.s = 4; h.t = 0; } continue;
    }
    if (h.s === 1) {
      if (h.t < N.tell - N.lock) sorterAim(f, h);
      else if (!h.lock) h.lock = true;
      if (h.t > 0.4) { h.hx += (h.x - h.hx) * Math.min(1, dt * 14); h.y += (h.ty - 190 - h.y) * Math.min(1, dt * 12); }
      if (i === 0 && f.n1 === 2 && f.s0 < 3 && h.t >= 0.6 && !z.hands[1].s) sorterRaise(f, z, 1);
      if (h.t >= N.tell) { h.s = 2; h.t = 0; h.hx = h.x; h.y0 = h.y; foeSound(f, 'w04.drop'); }
    } else if (h.s === 2) {
      var u = Math.min(1, h.t / 0.11); h.y = h.y0 + (h.ty - h.y0) * u * u;
      w4Each(sorterHits, f, h);
      if (u >= 1) sorterSlap(f, z, h);
    } else if (h.s === 3) { if (h.t > 0.65) { h.s = 4; h.t = 0; } }
    else { h.y += (f.y - 30 - h.y) * Math.min(1, dt * 9); h.hx += (f.x + f.w * 0.5 + (i ? -1 : 1) * f.facing * 110 - h.hx) * Math.min(1, dt * 9); if (h.t > 0.4) h.s = 0; }
  }
}
function sorterHits(f, h) {
  if (P.x < h.x + 44 && P.x + P.w > h.x - 44 && P.y < h.y && P.y + P.h > h.y - 70 && P.y + P.h < h.ty + 24) playerHurt(f.num.dmg, P.x + P.w * 0.5 < h.x ? -1 : 1);
}
function sorterSlap(f, z, h) {
  h.s = 3; h.t = 0; h.y = h.ty;
  sfx('w04.slap', h.x, h.ty); feelShake(0.5);
  fxDust(h.x - 44, h.ty, -1, 6, '#e8d0b0'); fxDust(h.x + 44, h.ty, 1, 6, '#e8d0b0');
  if (f.phase > 0) sorterWave(f, z, h);
  for (var k = 0; k < z.n; k++) {
    var b = z.belts[k];
    if (Math.abs(b.y - h.ty) > 4 || h.x < b.x - 20 || h.x > b.x + b.w + 20) continue;
    for (var i = 0; i < Things.n; i++) { var t = Things.a[i]; if (t.kind === TH_PARCEL && t.link === b.link && !t.gone && !t.s0 && t.grounded && Math.abs(t.x + t.w * 0.5 - h.x) < TS * 4) { t.vy = -330; t.grounded = false; t.ride = null; } }
    if (f.phase > 0 && !z.bad[k]) { sorterTurn(z, k, !b.on); z.off[k] = b.on ? 4 : 0; fxSpark(h.x, h.ty, 0, 8); }            // and round goes the belt
  }
}

// From the second round on the slap goes on through the floor: a low wave of dust to either side, to be jumped. It ends where the belt or the ledge does.
var SORT_WAVE = { r: 14, thru: true, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy) + 16, d = s.vx < 0 ? -1 : 1, k = Math.min(1, s.life / 0.15), n, i, r;
  for (n = 0; n < 3; n++) for (i = 5; i >= 0; i--) {         // its line, its shade, its light: puffs that roll, the highest in front
    r = Math.max(6, Math.round((18 - i * 2 + 2 * Math.sin(s.age * 26 + i * 2)) * k)); var px = x - d * (i * 14 - 4), py = y - r;
    if (!n) sorterBlob(W4_LINE, px, py, r + 2, r + 1); else if (n === 1) sorterBlob(i & 1 ? '#c8a07c' : '#dcb894', px, py, r, r - 1); else if (r > 9) sorterBlob('#fff0d4', px + d * 3, py - 4, r - 7, r > 14 ? r - 8 : 2);
  }
  for (i = 0; i < 3; i++) thR(W4_IRON[3], x + d * (4 - i * 20), Math.round(y - 34 * k - Math.abs(Math.sin(s.age * 14 + i * 2)) * 14), 6, 6);     // and what lay about on the floor
} };
function sorterWave(f, z, h) {
  for (var d = -1; d <= 1; d += 2) {
    var far = sorterWaveTo(f, z, h, d); if (far < 20) continue;
    SORT_WAVE.life = far / 380; SORT_WAVE.dmg = f.num.wdmg; shotFire(h.x + d * 50, h.ty - 16, d * 380, 0, 0, SORT_WAVE);
  }
}
function sorterWaveTo(f, z, h, d) {
  var x = h.x + d * 50, far = f.num.wave, k, l = World.arena ? (World.arena.gateTx + 1) * TS : 0;
  for (k = 0; k < z.n; k++) if (z.belts[k].sf.oneway && Math.abs(z.belts[k].y - h.ty) < 4) { var b = z.belts[k], on = h.x > b.x && h.x < b.x + b.w; far = on ? Math.min(far, d < 0 ? x - b.x : b.x + b.w - x) : 0; }
  return Math.min(far, d < 0 ? x - l : (f.facing < 0 ? f.x : World.px) - x);
}

var SORT_SHOT = { dmg: 22, r: 16, life: 3.4, back: true, backDmg: 1, thru: true, draw: function (s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), r = Math.round(20 + 2 * Math.sin(s.age * 14)), q = Math.floor(s.spin / 1.57) & 1;
  if (!s.sent) { bx.strokeStyle = '#ffd24a'; bx.lineWidth = 2; bx.beginPath(); bx.arc(x, y, r + 4, 0, Math.PI * 2); bx.stroke(); }
  w4Parcel(x - (q ? 14 : 18), y - (q ? 16 : 13), q ? 28 : 36, q ? 32 : 26, 0, 1);
} };
function sorterSpit(f) {
  var P = sorterMan(f.sorter.shots & 1);                     // at each of them in turn
  var x = sorterMouthX(f) + f.facing * 40, y = sorterMouthY(f), dx = P.x + P.w * 0.5 - x, dy = P.y + P.h * 0.45 - y, d = Math.sqrt(dx * dx + dy * dy) || 1;
  if (dx * f.facing < 40) { dx = f.facing * 40; d = Math.sqrt(dx * dx + dy * dy); }
  shotFire(x, y, dx / d * f.num.shot, dy / d * f.num.shot, 0, SORT_SHOT);
  sfx('w04.spit', x, y); fxCloud(x, y, f.facing, 3); feelShake(0.12);
}

var FOE_THESORTER = foeKind({
  id: 'thesorter', name: 'THE SORTER', w: 5.4, h: 6.6, boss: true, phases: 3, col: '#e07b2c',
  hp: function (f) { return f.phase === 0 ? 12 : 14; }, touch: function (f) { return f.s0 >= 8 ? 0 : 15; },
  num: { tell: 1, wait: 0.35, dmg: 22, flail: 0.5, wave: 270, wdmg: 18, lock: 0.45, open: 5, lamp: 1, suck: 2, pull: 130, shot: 400 },
  revive: function (f) { sorterClear(f); var z = f.sorter; z.feed = z.act = 0; f.t0 = 1.6; f.t1 = 0.6; f.vx = 0; },
  enter: function (f) { sorterFind(f); sorterClear(f); f.s0 = 0; f.t0 = 4.4; f.t1 = 1.7; f.sorter.feed = f.sorter.act = 0; f.sorter.hello = 1.5; },
  phaseUp: function (f) { sorterClear(f); f.s0 = 0; f.t0 = 1; f.t1 = 0.3; f.sorter.feed = f.sorter.act = 0; f.tellT = 0; if (f.phase === 2) { f.s0 = 6; f.t1 = 4; } },
  dead: function (f) { sorterClear(f); },
  // For the gate's players, who plan a second ahead: how near his next opening is, 0 to 4. The lever that makes all the noise draws them, as
  // it draws anybody; what a letter there does they know (mail), and that a belt which races in with a striped one is as good as won.
  mail: function (f) { sorterBack(f); },
  nearly: function (f) {
    var z = sorterZ(f), best = 0, i, k;
    if (f.s0 === 8 || f.s0 === 9 || f.gapT > 0) return 4;
    for (k = 0; k < z.n; k++) if (z.hatches[k].t1 > 0 && z.hatches[k].s1) best = Math.max(best, 0.6 * sorterNear(z, k));
    for (i = 0; i < Things.n; i++) {
      var t = Things.a[i];
      if (t.kind !== TH_PARCEL || t.gone || !t.link || !t.s1) continue;
      if (t.s0) { best = Math.max(best, 3.9); continue; }
      for (k = 0; k < z.n; k++) if (z.link[k] === t.link) {
        var b = z.belts[k], u = (t.x + t.w * 0.5 - b.x) / b.w; if (f.facing > 0) u = 1 - u;
        best = Math.max(best, z.bad[k] === 3 ? 3 + 0.8 * Math.max(0, Math.min(1, u)) : z.bad[k] === 2 ? 0.2 + 1.4 * sorterNear(z, k) : 0.1 + 0.9 * sorterNear(z, k));
      }
    }
    return best;
  },
  step: stepSorter,
  hit: function (f, how) {
    if (how === 'stomp') { P.vx = f.facing * 420; P.vy = -560; surfaceCap(P); return; }                 // off my hat
    if (f.s0 === 9 || how === 'back') return;
    return 'block';
  },
  anim: function (f) {
    var z = sorterZ(f), t = foeTelling(f), a = 'thesorter.';
    if (f.gapT > 0 && f.s1) return w4Pose(f, a + 'swallow', 0.9);
    if (!f.s1) return a + 'idle';
    if (z.hello > 0 && z.hello < 0.95) return w4Pose(f, a + 'slam', z.hello > 0.7 ? 0.05 : z.hello > 0.55 ? 0.25 : z.hello > 0.3 ? 0.65 : 0.9);
    switch (f.s0) {
      case 1: return w4Pose(f, a + 'slam', t < 0.14 ? 0.05 : 0.25);
      case 2: return w4Pose(f, a + 'slam', f.t0 > 0.3 ? 0.65 : 0.9);
      case 4: return w4Pose(f, a + 'spit', t < 0.45 ? 0.05 : 0.25);
      case 5: return w4Pose(f, a + 'spit', 0.25);
      case 6: return w4Pose(f, a + 'swallow', t < 0.25 ? 0.05 : 0.25);
      case 7: return w4Pose(f, a + 'swallow', 0.25);
      case 8: return f.t0 > SORT_CHOKE - 0.3 ? w4Pose(f, a + 'swallow', 0.65) : w4Pose(f, a + 'choke', 0.45);
      case 9: return w4Pose(f, a + 'choke', 0.9);
      case 10: return w4Pose(f, a + 'choke', 0.05);
    }
    if (z.gape) return w4Pose(f, a + 'swallow', 0.05);
    if (z.chew > 0) return w4Pose(f, a + 'swallow', z.chew > 0.2 ? 0.65 : 0.9);
    return a + 'idle';
  },
  // With a hand out on the belts, the painted arm on that side is not there.
  paint: function (f, cx, cy) {
    var z = sorterZ(f), a = f.anim;
    if (!a || !f.alive || !sprHas(a.clip)) return false;
    var l = sorterOut(z.hands[f.facing < 0 ? 0 : 1]), r = sorterOut(z.hands[f.facing < 0 ? 1 : 0]);
    var mid = Math.round(f.x - cx) + f.w * 0.5, foot = Math.round(f.y - cy + f.h) - sorterHop(f), sh = f.s0 === 8 || (f.s0 === 9 && f.t0 < 1) ? ((f.age >> 1) & 1) * 2 - 1 : 0;
    if (l || r) { bx.save(); bx.beginPath(); var x0 = l ? mid - 90 : mid - 400, x1 = r ? mid + 90 : mid + 400; bx.rect(x0, foot - 600, x1 - x0, 700); bx.clip(); }
    sorterFeet(a, mid + sh * 2, foot);
    sprDraw(bx, a.clip, a.frame, mid + sh * 2, foot, f.facing < 0, f.def.pal);
    if (l || r) bx.restore();
    if (f.s0 === 8 || (f.s0 === 9 && f.t0 > f.num.open - 0.8)) sorterGag(f, mid + sh * 2, foot);
    if (z.fear && f.s0 < 3 && f.gapT <= 0 && f.s1) sorterFace(f, z, mid, foot + ((SORT_DIALS[a.clip] || 0)[a.frame | 0] || 0), cx, cy);
    return true;
  },
  // Beaten, it stays where it stood: smoke out of the top, and one lamp that will not give up.
  under: function (f, cx, cy) {
    if (f.alive) return;
    var x = Math.round(f.x + f.w * 0.5 - cx), y = Math.round(f.y - cy) - 34, i, t = Things.now / 1000;
    sorterFeet(f.anim, x, Math.round(f.y - cy + f.h));
    for (i = 0; i < 6; i++) {
      var k = (t * 0.35 + i / 6) % 1, r = Math.round(8 + k * 22);
      bx.globalAlpha = 0.75 * (1 - k); bx.fillStyle = i & 1 ? '#3a3440' : '#5a5460';
      bx.beginPath(); bx.arc(x + 26 + Math.sin(k * 5 + i) * 10 - k * 40, y - k * 150, r, 0, Math.PI * 2); bx.fill();
    }
    bx.globalAlpha = 1;
  },
  over: function (f, cx, cy) {
    if (!f.alive || !f.s1) return;
    var z = sorterZ(f), i, mx = Math.round(sorterMouthX(f) - cx), my = Math.round(sorterMouthY(f) - cy);
    for (i = 0; i < z.n; i++) if (z.bad[i] === 2 && z.levers[i]) sorterAlarm(f, z.levers[i], cx, cy);
    if (f.s0 === 9) {                                        // the works, glowing: here, now
      var g = 0.3 + 0.18 * Math.sin(f.age * 0.3), left = f.t0 / f.num.open;
      mx = Math.round(f.x + f.w * 0.5 - cx); my -= 8;        // it stands up straight when it chokes: the works are behind the mouth
      bx.globalAlpha = f.t0 < 1 && (f.age >> 2 & 1) ? 0.05 : g; for (i = 0; i < 3; i++) thR('#ffd060', mx - 72 + i * 10, my - 34 + i * 8, 144 - i * 20, 68 - i * 16); bx.globalAlpha = 1;
      thR(W4_LINE, mx - 46, my + 40, 92, 8); thR('#ffd24a', mx - 44, my + 42, Math.round(44 * left) * 2, 4);
    }
    if (f.s0 === 7 || (f.s0 === 6 && foeTelling(f) > 0.6)) {  // the wind: long at first, short and quick at the mouth
      bx.globalAlpha = f.s0 === 7 ? 0.55 : 0.25;
      for (i = 0; i < 14; i++) {
        var k = 1 - ((f.age * 1.7 + i * 37) % 100) / 100, d = 30 + k * 620, up = ((i * 53) % 110 - 74) * (0.25 + 0.75 * k), len = 14 + Math.round(k * 24) * 2;
        thR(i % 3 ? '#f2e8d8' : '#ffffff', Math.round(mx + f.facing * d) - (len >> 1), Math.round(my + up), len, i % 3 ? 2 : 4);
      }
      bx.globalAlpha = 1;
    }
    for (i = 0; i < 2; i++) sorterHandDraw(f, z.hands[i], i, cx, cy);
  },
  draw: function (f, cx, cy) {
    var x = Math.round(f.x - cx), y = Math.round(f.y - cy), w = f.w, h = f.h, mid = x + (w >> 1), i, j;
    w4Box(x, y, w, h, f.s0 === 8 ? '#5aa050' : W4_IRON[2], W4_IRON[1], W4_IRON[3]);
    for (i = 0; i < 10; i++) for (j = 0; j < 4; j++) thR(W4_LINE, x + 10 + i * 15, y + 8 + j * 15, 11, 11);
    for (i = -1; i <= 1; i += 2) { thR(W4_LINE, mid + i * 38 - 30, y + 74, 60, 60); thR(W4_OR[2], mid + i * 38 - 28, y + 76, 56, 56); thR('#fff0d0', mid + i * 38 - 22, y + 82, 44, 44); thR('#b03030', mid + i * 38 - 3, y + 104, 6, 20); }
    thR(W4_LINE, mid - 50, y + 140, 100, 56); if (f.s0 === 9) { thR('#e05c48', mid - 44, y + 146, 88, 44); thR('#ffe9a0', mid - 26, y + 156, 52, 20); }
  }
});
// How well he stands for a letter at that lever: 1 at its height and within a throw, 0 at the other end of the room.
function sorterNear(z, k) {
  var l = z.levers[k]; if (!l) return 0;
  var dx = Math.abs(P.x + P.w * 0.5 - l.homeX - 32) / TS, dy = Math.abs(P.y + P.h - z.belts[k].y) / TS;
  return Math.max(0, 1 - Math.max(0, dx - 7) / 16 - Math.max(0, dy - 0.5) / 9);
}
function sorterOut(h) { return h.s > 1 || (h.s === 1 && h.t > 0.4); }

// How far the dials stand above their usual place in a picture of the sheet: the frightened eyes sit in them.
// Choking, beaten or hurt he has shot up straight, 22 px over the floor: two jacks out of his bottom plate carry him, for a tin cupboard does not hover.
function sorterFeet(a, mid, foot) {
  if (!a || (a.frame | 0) !== 4 || !/choke|beaten|die|hurt/.test(a.clip)) return;
  for (var s = -1; s < 2; s += 2) {
    var x = mid + s * 60;
    thR(W4_LINE, x - 8, foot - 28, 16, 22); thR('#5f6f7d', x - 6, foot - 28, 12, 20); thR('#a6c4d2', x - 4, foot - 28, 2, 20); thR('#3a4350', x + 4, foot - 28, 2, 20); thR('#3a4350', x - 6, foot - 16, 12, 2);
    thR(W4_LINE, x - 13, foot - 9, 26, 9); thR('#e07b2c', x - 11, foot - 7, 22, 5); thR('#ffcf8c', x - 11, foot - 7, 22, 1); thR('#803130', x - 11, foot - 3, 22, 1);
  }
}
var SORT_DIALS = { 'thesorter.slam': [0, 0, -12, -5, 0], 'thesorter.swallow': [-13, -2, 0, 0, 0] };
// Afraid: the needles are gone, two small pupils hang on that parcel, and the oil runs down his forehead in drops.
function sorterFace(f, z, mid, foot, cx, cy) {
  var i, big = z.fear > 1, sh = big ? ((f.age >> 1) & 1) * 2 : 0;
  for (i = -1; i <= 1; i += 2) {
    var x = mid + i * 39 - f.facing + sh, y = foot - 99, dx = z.fx - cx - x, dy = z.fy - cy - y, d = Math.sqrt(dx * dx + dy * dy) || 1, r = big ? 8 : 10;
    sorterBlob('#e3c698', x, y, 27, 25); sorterBlob('#fff6e0', x - 1, y - 1, 26, 24); dx = Math.round(dx / d * 14); dy = Math.round(dy / d * 14);
    sorterBlob(W4_LINE, x + dx, y + dy, r, 6); thR('#ffffff', x + dx - 4, y + dy - 6, 4, 4);
    for (var n = 0; n < 9; n++) thR(W4_LINE, x - 27 + n * 6, y - 40 + (i < 0 ? 8 - n : n) * 2 - (big ? 6 : 0), 8, 8);       // brows, up in the middle
  }
  for (i = 0; i < (big ? 6 : 3); i++) {
    var u = ((f.age * 1.5 + i * 37) % 60) / 60, side = i & 1 ? 1 : -1, px = Math.round(mid + side * (60 + u * 70 + (i * 13) % 20)), py = Math.round(foot - 186 - Math.sin(u * 2.6) * 60 + u * u * 70);
    thR(W4_LINE, px - 6, py - 4, 12, 16); thR(W4_LINE, px - 4, py - 8, 8, 4); thR('#8ad8f0', px - 4, py - 4, 8, 14); thR('#4c94b8', px + 2, py - 4, 2, 14); thR('#4c94b8', px - 4, py + 8, 8, 2); thR('#e8fcff', px - 4, py - 2, 3, 6);
  }
}
// It sticks in his throat: eyes on stalks that go round and round, the striped thing wedged in his mouth, mail out of every pigeonhole. Then
// the panel drops and the parcel is shot out through the roof.
function sorterGag(f, x, foot) {
  var out = f.s0 === 9, t = out ? SORT_CHOKE + f.num.open - f.t0 : SORT_CHOKE - f.t0, i, d = f.facing, n = sorterHic(f);
  if (!out) for (i = -1; i <= 1; i += 2) {                   // the eyes
    var r = 28 + (n < 0 ? Math.round(t * 20) : 6 + n * 3), a = t * (9 + n * 4) * i, ex = x + i * 39 - d, ey = foot - 100;
    sorterBlob(W4_LINE, ex, ey, r + 3, r + 2); sorterBlob('#e3c698', ex, ey, r, r - 1); sorterBlob('#fff6e0', ex - 1, ey - 1, r - 1, r - 2); sorterBlob('#a83438', ex, ey, r - 8, r - 9); sorterBlob('#e05848', ex - 1, ey - 1, r - 9, r - 10); sorterBlob('#fff6e0', ex, ey, r - 11, r - 12);
    sorterBlob(W4_LINE, ex + Math.round(Math.cos(a) * r * 0.45), ey + Math.round(Math.sin(a) * r * 0.45), 8, 6);
  }
  for (i = 0; i < 12; i++) {                                 // the mail: four at every hiccup
    var u = t - 0.32 - Math.floor(i / 4) * 0.35; if (u < 0 || u > 0.9) continue;
    var side = i & 1 ? 1 : -1, px = Math.round(x + side * (20 + (i * 29) % 50) + side * u * (120 + (i * 53) % 130)), py = Math.round(foot - 170 - u * (330 + (i * 31) % 90) + u * u * 620);
    if (py > foot - 10) continue;
    var h = (Math.floor(u * 14) + i) % 3 ? 20 : 8; thR(W4_LINE, px - 16, py - 2, 32, h + 4); thR('#fff6dc', px - 14, py, 28, h); if (h > 8) { thR('#d8b890', px - 14, py + 6, 28, 2); thR('#c03838', px - 3, py + 7, 6, 6); }
  }
  if (!out && t > 0.12) { var w = 58 + ((f.age >> 1) & 1) * 6; w4Parcel(x + d * 10 - (w >> 1), foot - 66 + ((f.age >> 1) & 1) * 2, w, 46, 1, 0); }
  if (out && (t -= SORT_CHOKE) < 0.3) w4Parcel(Math.round(x + d * (10 + t * 190)) - 24, Math.round(foot - 66 - t * 1150 + t * t * 500), 48, 38, 1, 0);
}
// The lever that wants a letter: a lamp on its head that turns, and rings running off its disc.
function sorterAlarm(f, l, cx, cy) {
  var x = Math.round(l.x - cx) + (l.w >> 1), y = Math.round(l.y - cy) + 20, on = (f.age >> 3) & 1, i;
  for (i = 0; i < 2; i++) {
    var u = ((f.age + i * 14) % 28) / 28; bx.globalAlpha = 0.9 * (1 - u); bx.strokeStyle = i ? '#ffffff' : '#ffd24a'; bx.lineWidth = 6;
    bx.beginPath(); bx.arc(x, y, Math.round(26 + u * 46), 0, Math.PI * 2); bx.stroke();
  }
  bx.globalAlpha = on ? 0.5 : 0.2; sorterBlob('#ffd24a', x, y, 34, 18); bx.globalAlpha = 1;
  thR(W4_LINE, x - 14, y - 32, 28, 10); sorterBlob(W4_LINE, x, y - 40, 12, 7); sorterBlob(on ? '#f7c963' : '#8c2028', x, y - 40, 10, 6); sorterBlob(on ? '#fff0c0' : '#e03c30', x - 1, y - 41, 8, 5); thR('#ffffff', x - 6, y - 47, 3, 4);
}

function sorterHandDraw(f, h, i, cx, cy) {
  if (!h.s) return;
  var N = f.num, tx = Math.round(h.x - cx), ty = Math.round(h.ty - cy), k = Math.min(1, h.t / N.tell), n, q;
  if (h.s === 1) {                                           // where it is going to land
    var half = Math.round((16 + 28 * k) / 2) * 2;
    bx.globalAlpha = 0.5; thR('#1a0c14', tx - half, ty - 2, half * 2, 5); bx.globalAlpha = 1;
    if (h.lock && f.phase > 0) for (n = -1; n <= 1; n += 2) {  // and how far the floor will shake: grit that dances
      var far = sorterWaveTo(f, sorterZ(f), h, n); for (q = 16; q < far; q += 26) { var up = Math.abs(Math.sin(f.age * 0.45 + q)) * 9; thR(W4_LINE, tx + n * (50 + q) - 5, Math.round(ty - 9 - up), 10, 8); thR('#f8e8c8', tx + n * (50 + q) - 3, Math.round(ty - 7 - up), 6, 4); }
    }
    if (h.lock) w4Stripes(tx - 46, ty - 5, 92, 6, (f.age >> 2) & 1 ? '#ffffff' : '#ffb040');
  }
  if (!sorterOut(h)) return;
  var hx = Math.round(h.hx - cx), hy = Math.round(h.y - cy) - 58, side = (i ? -1 : 1) * f.facing, sx = Math.round(f.x + f.w * 0.5 - cx) + side * 104, sy = Math.round(f.y + f.h - cy) - 104;
  var bend = h.s === 5 ? sy + 84 : Math.min(sy, hy) - 90;          // over his mouth: below the eye, not across it
  if (h.s === 5) hx += ((f.age >> 1) & 1) * 4 - 2;
  if (h.s === 1 && h.lock) hx += ((f.age >> 1) & 1) * 4 - 2;
  for (n = 0; n < 6; n++) for (q = 0; q <= 72; q += n < 4 ? 1 : 1 / 3) {   // the hose of an arm: up, over, and down; steel tube, dark below, a band of light along the top
    var u = q / 72, v = 1 - u, x = Math.round(v * v * sx + 2 * u * v * (sx + (hx - sx) * 0.75) + u * u * hx), y = Math.round(v * v * sy + 2 * u * v * bend + u * u * hy);
    if (!n) sorterBlob(W4_LINE, x, y, 17, 5); else if (n === 1) sorterBlob('#803130', x, y, 15, 4); else if (n === 2) sorterBlob('#b45424', x - 1, y - 1, 13, 2); else if (n === 3) sorterBlob('#e07b2c', x - 3, y - 2, 11, 2); else if (n === 4) thR('#f8a04c', x - 11, y - 9, 8, 8); else thR('#ffcf8c', x - 10, y - 8, 4, 3);
  }
  for (q = 14; q <= 62; q += 12) {                           // a weld every so often, straight across it
    u = q / 72; v = 1 - u; x = v * v * sx + 2 * u * v * (sx + (hx - sx) * 0.75) + u * u * hx; y = v * v * sy + 2 * u * v * bend + u * u * hy;
    var ax = 2 * v * (hx - sx) * 0.75 + 2 * u * (hx - sx) * 0.25, ay = 2 * v * (bend - sy) + 2 * u * (hy - bend), al = Math.sqrt(ax * ax + ay * ay) || 1;
    for (n = -12; n <= 12; n += 2) { thR('#803130', Math.round(x - ay / al * n) - 1, Math.round(y + ax / al * n) - 1, 3, 3); thR(n * (ax - ay) < 0 ? '#b45424' : '#ffcf8c', Math.round(x - ay / al * n + ax / al * 3) - 1, Math.round(y + ax / al * n + ay / al * 3) - 1, 2, 2); }
  }
  sorterBlob(W4_LINE, sx, sy, 18, 17); sorterBlob('#3a4350', sx, sy, 16, 15); sorterBlob('#5f6f7d', sx - 2, sy - 2, 13, 12); sorterBlob('#8296a3', sx - 4, sy - 4, 9, 8); thR('#e6f3ee', sx - 10, sy - 9, 4, 3); sorterBlob(W4_LINE, sx, sy, 6, 3); sorterBlob('#a6c4d2', sx, sy, 4, 2); thR('#e6f3ee', sx - 3, sy - 3, 3, 3);
  // the rubber glove, palm down
  var wide = h.s === 1 ? 3 : 0;
  sorterCuff(W4_LINE, hx, hy, 38, 34); sorterCuff('#272d39', hx, hy + 2, 36, 30); sorterCuff('#3a4350', hx - 3, hy + 3, 31, 25); sorterCuff('#4f5c70', hx - 9, hy + 4, 19, 15); thR('#7484a0', hx - 22, hy + 7, 18, 2); thR('#7484a0', hx - 18, hy + 5, 9, 2);
  for (n = -1; n <= 1; n++) {
    var drum = h.s === 3 && ((f.age >> 3) % 3) === n + 1 ? 4 : 0, fx = hx + n * (29 + wide), fy = hy + 38 - drum + (n ? 0 : 1);
    sorterBlob(W4_LINE, fx, fy, 15, 6, 13); sorterBlob('#272d39', fx, fy, 13, 5, 13); sorterBlob('#3a4350', fx - 2, fy - 2, 10, 4, 13); thR('#4f5c70', fx - 9, fy - 10, 7, 19); thR('#7484a0', fx - 7, fy - 9, 2, 11); thR('#191c25', fx - 8, fy + 11, 15, 2);
  }
}
// A round thing in whole pixels: r the half width, c how far its corners are cut, tall what is put between its halves.
function sorterBlob(col, x, y, r, c, tall) {
  var k, up = y - r - (tall ? -8 : 0), h = tall ? r * 2 + tall - 8 : r * 2;
  if (r < 7) { thR(col, x - r, y - r, r * 2, r * 2); return; }
  thR(col, x - r, up + c, r * 2, h - c * 2);
  for (k = 0; k < c; k++) { var w = r - Math.round(c - Math.sqrt(c * c - (c - k - 0.5) * (c - k - 0.5))); thR(col, x - w, up + k, w * 2, 1); thR(col, x - w, up + h - 1 - k, w * 2, 1); }
}
function sorterCuff(col, x, y, r, h) { for (var k = 0; k < 14; k += 2) { var w = Math.round(r * Math.sqrt(1 - (14 - k - 1) * (14 - k - 1) / 240)); thR(col, x - w, y + k, w * 2, 2); } thR(col, x - r, y + 14, r * 2, h - 14); }
