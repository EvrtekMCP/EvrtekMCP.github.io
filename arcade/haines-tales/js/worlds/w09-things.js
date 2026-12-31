'use strict';
// World 9, Air Mail. What moves in this world.
//
//   tube       a brass mouth that swallows him, holds him a moment and shoots him
//              out along the dotted line; alone, or joined to others by a pipe
//   cloud      soft ground: it sinks under him, goes, and comes back
//   updraft    rising air: a jump into it goes up, and he floats at the top
//   propeller  a ship's blade that turns and rests in one rhythm
//   gondola    a hanging deck that goes from ship to ship and waits
//   cannon     shoots a parcel, always after the same fuse; a letter sends it back
//   hulk       a tired ship: it creaks when he lands, then goes down
//
// Everything is drawn in code in the world's colours until its picture is there.

var W9 = {
  ink: '#1c1830', sky: ['#3c5498', '#5c90cc', '#7ec3e6', '#c8ecf0'], coral: ['#a8506c', '#e07868', '#f2a477', '#fcd8a8'],
  cloud: ['#b088b8', '#e0b0c0', '#f7ead0', '#fffaf0'], silver: ['#3c4460', '#68748c', '#9cacbc', '#c9d2da'],
  brass: ['#6c4420', '#a87830', '#e0b048', '#fce898'], red: ['#6c1c2c', '#a82c34', '#d2453f', '#f89078'],
  wood: ['#442c34', '#74483c', '#a8744c', '#d8a870'], lamp: ['#f8b440', '#ffe8a0'],
  art: Object.create(null)
};

// A picture painted once in code at half size, its edges made hard, then doubled:
// the same chunky pixels as the painted sheets. `paint(g)` draws in full-size px.
function w9Art(key, w, h, paint) {
  var a = W9.art[key];
  if (a !== undefined) return a;
  if (typeof document === 'undefined') return (W9.art[key] = null);
  var s = document.createElement('canvas'), b = document.createElement('canvas'), g = s.getContext('2d'), i, d;
  s.width = w >> 1; s.height = h >> 1; b.width = w; b.height = h;
  g.scale(0.5, 0.5); g.lineJoin = g.lineCap = 'round';
  paint(g);
  d = g.getImageData(0, 0, s.width, s.height);
  for (i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0;
  g.putImageData(d, 0, 0);
  g = b.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, w, h);
  return (W9.art[key] = b);
}
function w9Ball(g, x, y, r, c) { if (r <= 0) return; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }
function w9Box(g, x, y, w, h, r, c, line) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  if (line) { g.strokeStyle = W9.ink; g.lineWidth = line; g.stroke(); }
  g.fillStyle = c; g.fill();
}
// A twisted rope between two points, three thick with a dark edge. Dear: only inside thStamp.
function w9Cord(x0, y0, x1, y1) {
  for (var i = 0, n = Math.max(1, Math.round(Math.abs(y1 - y0))); i <= n; i++) {
    var x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n), k = i % 6;
    thR(W9.ink, x - 2, y, 5, 1); thR(W9.wood[k < 2 ? 1 : 2], x - 1, y, 3, 1); if (k > 2) thR(W9.wood[3], x - (k < 5 ? 1 : 0), y, 1, 1); if (k === 1) thR(W9.wood[0], x + 1, y, 1, 1);
  }
}
function w9Sin(p) { return Math.sin((typeof performance !== 'undefined' ? performance.now() : 0) * 0.001 * p); }

if (typeof sfxAdd === 'function') {
  sfxAdd('w09.gulp', [0.1, 0.2, 0], function (t, B) { tone('sine', 420, 130, 0.13, 0.30, t, B); hiss('bandpass', 2400, 600, 2, 0.14, 0.18, t, B); tone('triangle', 900, 880, 0.05, 0.10, t + 0.11, B); });
  sfxAdd('w09.rattle', [0.11, 0.1, 0], function (t, B) { var r = 0.9 + Math.random() * 0.25; tone('triangle', 620 * r, 480 * r, 0.05, 0.13, t, B); hiss('bandpass', 1900 * r, 1500, 5, 0.05, 0.10, t, B); });
  sfxAdd('w09.click', [0.05, 0.05, 0], function (t, B) { tone('square', 1500, 1200, 0.02, 0.05, t, B); });
  sfxAdd('w09.soft', [0.1, 0.25, 0], function (t, B) { hiss('lowpass', 900, 250, 0.7, 0.20, 0.22, t, B); tone('sine', 240, 150, 0.12, 0.12, t, B); });
  sfxAdd('w09.gone', [0.1, 0.35, 0], function (t, B) { hiss('bandpass', 700, 2600, 0.8, 0.30, 0.18, t, B); });
  sfxAdd('w09.back', [0.15, 0.2, 0], function (t, B) { hiss('bandpass', 1800, 700, 0.8, 0.16, 0.10, t, B); tone('sine', 300, 520, 0.12, 0.08, t, B); });
  sfxAdd('w09.lift', [0.5, 0.47, 0], function (t, B) { hiss('bandpass', 500, 1500, 1.2, 0.40, 0.14, t, B); });
  sfxAdd('w09.whirr', [0.3, 0.5, 1], function (t, B) { tone('sawtooth', 60, 210, 0.42, 0.10, t, B); hiss('bandpass', 400, 1600, 2, 0.45, 0.16, t, B); });
  sfxAdd('w09.cannon', [0.15, 0.4, 1], function (t, B) { hiss('lowpass', 1600, 120, 0.8, 0.30, 0.42, t, B); tone('sine', 150, 42, 0.26, 0.42, t, B); });
}

// --- cloud ------------------------------------------------------------------
//   s0  0 there, 2 gone.  t0 how long he has stood on it.  t1 until it is back
//   v0  how far it has sunk, px.  n0, v1 the give of a landing, and its speed
var TH_CLOUD = thingKind({
  id: 'cloud', name: 'Cloud', w: 3, h: 1, stretch: 'x',
  tip: 'Soft ground. It sinks under him, goes when he has stood on it too long, and comes back. Only he is heavy enough to sink it.',
  props: {
    last: { def: 1.5, min: 0, max: 8, step: 0.1, name: 'Holds him (s, 0 for ever)' },
    deep: { def: 1.5, min: 0, max: 8, step: 0.25, name: 'Sinks (tiles)' },
    back: { def: 2.2, min: 0.5, max: 10, step: 0.1, name: 'Gone for (s)' }
  },
  step: function (t, dt) {
    if (t.t2 > 0) t.t2 -= dt;
    if (t.s0 === 2) {
      t.t1 -= dt;
      if (t.t1 <= 0) { t.s0 = 0; t.t0 = t.v0 = t.n0 = t.v1 = 0; t.t2 = 0.28; thingSfx(t, 'w09.back'); }
      return;
    }
    var last = t.num.last, pace = t.num.deep * TS / Math.max(0.6, last || 1.5);
    if (t.rider) {
      t.t0 += dt;
      t.v0 = Math.min(t.num.deep * TS, t.v0 + pace * dt);
      if (last > 0 && t.t0 >= last) { cloudBurst(t); return; }
    } else { t.t0 = Math.max(0, t.t0 - dt * 0.9); t.v0 = Math.max(0, t.v0 - 70 * dt); }
    t.v1 += (-t.n0 * 260 - t.v1 * 16) * dt; t.n0 += t.v1 * dt;
  },
  surface: function (t, s) {
    if (t.s0 === 2) return false;
    s.x0 = t.x + 4; s.x1 = t.x + t.w - 4; s.y0 = s.y1 = t.y + t.v0 + t.n0;
    return true;
  },
  land: function (t, e, speed) {
    if (e !== P) return;
    t.v1 = Math.min(260, speed * 0.24); thingSfx(t, 'w09.soft');
    fxCloud(e.x + e.w * 0.5, t.y + 8, 1, 2, W9.cloud[3]); fxCloud(e.x + e.w * 0.5, t.y + 8, -1, 2, W9.cloud[2]);
  },
  leave: function (t, e) { if (e === P && P.vy < 0) t.v1 += 90; },
  blast: function (t) { cloudBurst(t); },
  respawn: function (t) { t.s0 = 0; t.t0 = t.v0 = t.n0 = t.v1 = 0; },
  draw: function (t, cx, cy) {
    if (t.s0 === 2) return;
    var y = Math.round(t.y + t.v0 + t.n0 - cy), x = Math.round(t.x - cx), k = t.num.last > 0 ? t.t0 / t.num.last : 0;
    var f = t.t2 > 0 ? 3 : k > 0.66 ? 2 : t.rider ? 1 : 0;
    if (f === 2 && k > 0.8) x += (Math.floor(t.t0 * 24) & 1) * 2;
    var n = Math.round(t.w / TS), clip = 'w09.m.cloud' + Math.max(2, Math.min(8, n)) + (World.background === 'w09_fleet' ? '.dusk' : '');
    if (n > 8) sprStretch(bx, clip, f, x - 16, y - 16, t.w + 32, 96, 96); else if (n < 2) { bx.save(); bx.translate(x, y); bx.scale(t.w / 64, 1); sprDraw(bx, clip, f, 0, 0); bx.restore(); } else sprDraw(bx, clip, f, x, y);
  }
});
function cloudBurst(t) {
  if (t.s0 === 2) return;
  t.s0 = 2; t.t1 = t.num.back;
  thingSfx(t, 'w09.gone');
  for (var i = 0; i < 3; i++) { fxCloud(t.x + t.w * (0.2 + i * 0.3), t.y + t.v0 + 16, i - 1, 3, W9.cloud[3 - (i & 1)]); }
}
// The cloud under a point, for anyone with a reason to burst it.
function cloudAt(x, y) {
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.kind === TH_CLOUD && t.s0 !== 2 && !t.spent && x > t.x && x < t.x + t.w && y > t.y + t.v0 - 4 && y < t.y + t.v0 + 26) return t;
  }
  return null;
}
// --- abyss ------------------------------------------------------------------
// This world has no floor, and its levels are high: whoever fell past the last net of First Class fell another three seconds before the
// level's lower edge ended it. Falling into this box ends it there and then, as a hole does. Put it ten rows under the lowest net.
var TH_ABYSS = thingKind({
  id: 'abyss', name: 'Open sky below', w: 12, h: 4, stretch: 'xy', behind: true,
  tip: 'Nothing to see. Whoever falls into it is gone, as if he had left the level at the bottom. For high levels: lay it about ten rows under the lowest net, so that a fall does not last for ever.',
  props: { shade: { def: 0, min: 0, max: 20, step: 1, name: 'Dark, and deadly only this far down in it (tiles, 0: clear, and deadly at its top)' } },
  zone: function (t) {
    if (P.grounded || P.ride || P.inside || P.vy <= 0 || (t.num.shade && P.y + P.h < t.y + t.num.shade * TS)) return;
    var vx = P.vx, vy = P.vy;
    playerDie();
    if (typeof DOWN_FALL !== 'undefined' && Flow.dead) { Flow.dead = DOWN_FALL - 6; P.vx = vx; P.vy = vy; }      // down a hole there is nothing to watch (js/flow.js)
  },
  // In a hall a hole may show the hall's own floor and look like one: a fall of shade says there is nothing.
  draw: function (t, cx, cy) {
    if (!t.num.shade) return;
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), end = Math.min(view.h, y + t.h), i, h = 8, a = bx.globalAlpha;
    bx.fillStyle = '#10142e';
    for (i = 0; y + i < end; i += h) { if (y + i + h < 0) continue; bx.globalAlpha = Math.min(0.9, (i + h) / 70); bx.fillRect(x, y + i, t.w, h); }
    bx.globalAlpha = a;
  }
});

// --- updraft ----------------------------------------------------------------
var TH_UPDRAFT = thingKind({
  id: 'updraft', name: 'Updraft', w: 3, h: 8, stretch: 'xy', behind: true,
  tip: 'Rising air. Running through it does nothing; whoever stops in it is lifted after half a second. Jump into it and it carries him up to the top of its box, where he floats. Down gets him out of it. With times set it comes and goes, and shows it first.',
  props: {
    lift: { def: 360, min: 100, max: 900, step: 20, name: 'Carries up (px/s)' },
    on: { def: 0, min: 0, max: 8, step: 0.1, name: 'Blows for (s, 0 always)' },
    off: { def: 1.6, min: 0.5, max: 8, step: 0.1, name: 'Rests for (s)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' }
  },
  reset: function (t) { t.t0 = t.num.phase * (t.num.on + t.num.off); t.v0 = 1; t.on = true; t.men = null; },
  step: function (t, dt) {
    t.t0 += dt; t.t1 += dt;
    var want = 1, was = t.on;
    if (t.num.on > 0) { var c = t.t0 % (t.num.on + t.num.off); t.on = c < t.num.on; want = t.on ? 1 : c > t.num.on + t.num.off - 0.8 ? 0.35 : 0; if (t.on && !was) thingSfx(t, 'w09.lift'); }
    t.v0 = approach(t.v0, want, dt * 4);
    if (t.t2 > 0) t.t2 -= dt;
    if (t.t1 - t.n1 > 0.1) t.v1 = 0;                                                 // he has left it
    if (t.men) for (var k = 0; k < 2; k++) if (t.t1 - t.men[k].n1 > 0.1) t.men[k].v1 = 0;
  },
  zone: function (t, dt) {
    var m = !Duo.on ? t : (t.men || (t.men = [{ n1: 0, v1: 0 }, { n1: 0, v1: 0 }]))[Duo.cur];      // two of them: each has stood in it for a time of his own
    // On his feet at the foot of it, a net under him: after 0.4 s it takes him. Whoever runs through four tiles of it is out by then.
    if (t.on && P.grounded && !P.ride && !P.inside && P.knockT <= 0 && Input.y <= 0 && P.y + P.h - t.y > TS * 3.5) {
      m.n1 = t.t1; m.v1 += dt;
      if (m.v1 > 0.4) { m.v1 = 0; P.grounded = false; P.coyoteT = 0; P.vy = -200; }
    }
    if (!t.on || P.grounded || P.ride || P.inside || P.knockT > 0 || P.vy < -t.num.lift - 60) return;
    if (t.t2 <= 0) { thingSfx(t, 'w09.lift'); }
    t.t2 = 0.4;
    // Full lift down the shaft, nothing at the top edge: he hangs there, bobbing.
    var room = (P.y + P.h - t.y - TS * 0.5) / (TS * 2), want = -t.num.lift * Math.max(-0.25, Math.min(1, room));
    if (Input.y > 0) want = 150;
    P.vy = approach(P.vy, want, 4200 * dt) - (Math.abs(P.vy) < TUNE.apexSpeed ? TUNE.apexGravity : 1) * (P.vy < 0 ? TUNE.gravity : TUNE.fallGravity) * dt;
    P.cut = true; P.airJumps = TUNE.airJumps | 0;
    if ((Math.floor(t.t1 * 60) % 7) === 0) fxDust(P.x + P.w * 0.5, P.y + P.h, 0, 1, '#ffffff');
  },
  mail: function (t, m) { if (t.on) m.vy -= 26; return false; },
  draw: function (t, cx, cy) {
    if (t.v0 < 0.05) return;
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), n = Math.max(3, Math.round(t.w / 18)) * Math.max(1, Math.round(t.h / 210)), i, j;
    // Air has no edges: brightest down its middle, nothing left of it at the sides, and both ends fade out.
    var fade = Math.min(96, Math.floor(t.h / 3)), g = bx.createLinearGradient(x - 8, 0, x + t.w + 8, 0);
    for (i = 0; i <= 8; i++) g.addColorStop(i / 8, 'rgba(255,240,220,' + (0.15 * Math.pow(Math.sin(i / 8 * Math.PI), 2)).toFixed(3) + ')');
    bx.fillStyle = g; bx.globalAlpha = t.v0; bx.fillRect(x - 8, y + fade, t.w + 16, t.h - fade * 2);
    for (j = 0; j < fade; j += 8) {
      var fh = Math.min(8, fade - j); bx.globalAlpha = t.v0 * (j + 4) / fade;
      bx.fillRect(x - 8, y + j, t.w + 16, fh); bx.fillRect(x - 8, y + t.h - j - fh, t.w + 16, fh);
    }
    // strokes of wind, curled over at the head, one after the other; they come up out of nothing and are gone at the top, where he floats
    for (i = 0; i < n; i++) {
      var sp = (170 + (i * 47) % 70) * (t.num.lift / 360), all = t.h + 40, q = (t.t1 * sp + (i * 0.618 % 1) * all) % all, sy = t.h - q, m = Math.max(3, Math.round(t.w / 18));
      bx.globalAlpha = t.v0 * 0.95 * Math.max(0, Math.min(1, q / 50, (sy + 14) / 40));
      if (bx.globalAlpha > 0.02 && sy > -14) sprDraw(bx, 'w09.m.gust', (i * 3 + (i >> 2)) & 3, x + 8 + ((i % m) + 0.5) * (t.w - 16) / m, y + sy);
    }
    // one feather, turning as it goes up
    var fq = (t.t1 * 120 + 40) % (t.h + 30), fx = x + t.w * 0.5 + Math.sin(t.t1 * 2.3) * t.w * 0.28, fy = y + t.h - fq;
    if (fy > y + 6) { bx.globalAlpha = 1; if (t.v0 > 0.5) sprDraw(bx, 'w09.m.feather', Math.floor(t.t1 * 5), fx, fy); }
    bx.globalAlpha = 1;
  }
});

// --- propeller --------------------------------------------------------------
//   v0 turning speed 0 to 1.  s0 1 while it can hurt
var TH_PROPELLER = thingKind({
  id: 'propeller', name: 'Propeller', w: 1, h: 5, stretch: 'y',
  tip: 'A ship\'s propeller seen from the edge. It turns, slows down and rests; before it starts it twitches for 0.8 seconds. Turning, it hurts and cuts up letters. With a link it stops for good when the link is on.',
  props: {
    on: { def: 1.6, min: 0.4, max: 8, step: 0.1, name: 'Turns for (s)' },
    off: { def: 1.7, min: 1, max: 8, step: 0.1, name: 'Rests for (s)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' },
    dmg: { def: 18, min: 0, max: 50, step: 1, name: 'Hurts' }
  },
  reset: function (t) { t.t0 = t.num.phase * (t.num.on + t.num.off); },
  signal: function (t, on) { t.on = on; },
  step: function (t, dt) {
    t.t0 += dt;
    var all = t.num.on + t.num.off, c = t.t0 % all, was = t.s0;
    t.s0 = !t.on && c >= t.num.off ? 1 : 0;                         // it rests first
    t.s1 = !t.on && !t.s0 && c > t.num.off - 0.8 ? 1 : 0;           // and says when
    if (t.s1 && !t.s2) thingSfx(t, 'foeTell');
    if (t.s0 && !was) thingSfx(t, 'w09.whirr');
    t.s2 = t.s1;
    t.v0 = approach(t.v0, t.s0 ? 1 : t.s1 ? 0.12 : 0, dt * (t.s0 ? 7 : 2.4));
    t.n0 += t.v0 * dt * 38;
  },
  zone: function (t) { if (t.s0 && !P.inside && P.x + P.w > t.x + 7 && P.x < t.x + t.w - 7) playerHurt(t.num.dmg, P.x + P.w * 0.5 < t.x + t.w * 0.5 ? -1 : 1); },
  mail: function (t, m) { if (!t.s0) return false; fxPaper(m.x, m.y, m.vx > 0 ? -1 : 1, 2); return true; },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x + t.w * 0.5 - cx), y = Math.round(t.y + t.h * 0.5 - cy), half = t.h * 0.5, i;
    var shake = t.s1 ? ((Math.floor(t.t0 * 30) & 1) ? 2 : -2) : 0, fast = t.v0 > 0.45;
    // What it is bolted to: a post down to the deck, with a foot.
    var c0 = Math.floor((t.x + t.w * 0.5 + 12) / TS), r0 = Math.floor((t.y + half) / TS), rr = -1, v;
    for (i = r0; i < r0 + Math.ceil(t.h / TS) + 2; i++) { v = tileAt(c0, i); if (isBlocking(v) || v === ONEWAY) { rr = i; break; } }
    if (rr > 0) sprStretchY(bx, 'w09.m.motorpost', 0, x - 11, y + 8, Math.round(rr * TS - cy) - y - 8, 16, 30);
    sprDraw(bx, 'w09.m.motor', 0, x, y);
    // The lamp on the pod: dark at rest, flashing before it starts, red while it turns.
    var glow = t.s1 ? (Math.floor(t.t0 * 10) & 1 ? '#ffe8a0' : '#6c1c2c') : fast ? '#f89078' : '#4c1830';
    if (t.s1 && (Math.floor(t.t0 * 10) & 1) || fast) { bx.globalAlpha = 0.35; w9Ball(bx, x + 23, y - 20, 12, fast ? '#d2453f' : '#f8b440'); bx.globalAlpha = 1; }
    thR(W9.ink, x + 17, y - 26, 12, 11); thR(glow, x + 19, y - 24, 8, 8); thR(t.s1 || fast ? '#fffaf0' : '#84648c', x + 20, y - 23, 3, 2); thR(W9.silver[2], x + 17, y - 17, 12, 2);
    if (t.h !== 160) { bx.save(); bx.translate(0, y); bx.scale(1, t.h / 160); bx.translate(0, -y); }
    if (fast) sprDraw(bx, 'w09.m.whirl', Math.floor(t.n0 * 0.9), x - 4, y);
    else {
      // At rest the blades lie edge on, short and out of the way.
      var k = 0.24 + Math.abs(Math.cos(t.n0)) * t.v0 * 1.6 + (t.s1 ? 0.06 * (1 + Math.sin(t.t0 * 40)) : 0);
      sprDraw(bx, 'w09.m.blade', k < 0.27 ? 0 : k < 0.37 ? 1 : k < 0.56 ? 2 : k < 0.78 ? 3 : 4, x - 4 + shake, y);
    }
    if (t.h !== 160) bx.restore();
    if (fast) {                                                         // the air it throws off
      for (i = 0; i < 8; i++) { var wq = (t.n0 * 9 + i * 37) % 44, wy = y - half + 10 + (i * 53) % (t.h - 20); bx.globalAlpha = 0.8 * (1 - wq / 44); thR('#ffffff', x - 20 - wq, wy, 10, 2); }
      bx.globalAlpha = 1;
    } else if (t.s1 && (Math.floor(t.t0 * 10) & 1)) w9Ball(bx, x - 4 + shake, y, 6, '#fffaf0');
  }
});

// --- tube -------------------------------------------------------------------
// He touches the mouth and is drawn in, held, and shot out. Alone it is a
// barrel: in and out by the same mouth. Mouths with the same pipe number are
// one line, in the order the level lists them: in at one, out at the next, and
// from the last back to the first.
//   s0  0 empty, 1 drawing him in, 2 he is on his way along the pipe, 3 he is in
//       the mouth, 4 he has just been shot out and still flies along the line
//   t0  the clock of that.  t1 the clock it turns by.  t2 deaf to him until 0
//   v0  the angle it is drawn at.  v1 its rattle, 0 to 1.  n0 where the bulge is
//
// TWO CARRIERS (js/duo.js): it takes both, one after the other or both at once, each on his own clock and each let out by his own jump.
// What the tube remembers of a man (s0, t0, t2, n0, v2) is then on a slip of his, and not on the tube; tubeMan says which.
function tubeMan(t) {
  if (!Duo.on) return t;
  if (!t.men) t.men = [{ k: 0, s0: 0, t0: 0, t2: 0, n0: 0, v2: 0, go: -1 }, { k: 1, s0: 0, t0: 0, t2: 0, n0: 0, v2: 0, go: -1 }];
  return t.men[Duo.cur];
}
// Of the two, the one the tube is seen to be busy with: just shot out, looking out of it, on his way.
var TUBE_SHOWS = [0, 2, 1, 3, 4];
function tubeShown(t) {
  if (!Duo.on || !t.men) return t;
  var a = t.men[0], b = t.men[1];
  return TUBE_SHOWS[b.s0] > TUBE_SHOWS[a.s0] ? b : a;
}
function tubeBusy(t) { return Duo.on ? !!t.men && t.men[0].s0 + t.men[1].s0 > 0 : t.s0 !== 0; }
function tubeIn(t, st) { return Duo.on ? !!t.men && (t.men[0].s0 === st || t.men[1].s0 === st) : t.s0 === st; }
var TUBE_PIPE = 950;            // px/s along a pipe
var TUBE_R = 34;                // from the middle of a mouth to its rim, px
var TubeNet = { stale: true, lines: Object.create(null) };

var TH_TUBE = thingKind({
  id: 'tube', name: 'Message tube', w: 2, h: 2,
  tip: 'Swallows him and shoots him out along the dotted line. Give two or more the same pipe number and they are joined: in at one, out at the next. One that turns, or waits, fires when he presses jump. Crates in the way of the shot burst.',
  props: {
    dir: { def: 1, min: 0, max: 7, step: 1, name: 'Points (0 right, 2 up, 4 left, 6 down)' },
    speed: { def: 900, min: 400, max: 1600, step: 20, name: 'Shoots at (px/s)' },
    far: { def: 8, min: 2, max: 20, step: 0.5, name: 'Straight for (tiles)' },
    turn: { def: 0, min: -8, max: 8, step: 1, name: 'Turns by (eighths, 8 all the way round)' },
    beat: { def: 0.5, min: 0.2, max: 3, step: 0.05, name: 'Each step takes (s)' },
    hold: { def: 0.35, min: 0.1, max: 3, step: 0.05, name: 'Holds him (s)' },
    wait: { def: 0, min: 0, max: 1, step: 1, name: 'Waits for jump (1 yes)' },
    pipe: { def: 0, min: 0, max: 99, step: 1, name: 'Pipe number (0 none)' }
  },
  reset: function (t) { TubeNet.stale = true; t.hung = undefined; t.men = null; t.v0 = -tubeDir(t) * Math.PI / 4; },
  respawn: function (t) { t.s0 = 0; t.t2 = 0; t.v1 = 0; t.men = null; },
  step: tubeStep,
  mail: function (t, m) {                                   // a letter goes the same way he does
    var o = tubeNext(t), a = tubeDir(o) * Math.PI / 4, v = TUNE.tossSpeed;
    m.x = tubeX(o) + Math.cos(a) * 52; m.y = tubeY(o) - Math.sin(a) * 52;
    m.vx = Math.cos(a) * v; m.vy = -Math.sin(a) * v;
    o.v1 = Math.max(o.v1, 0.5); thingSfx(o, 'w09.rattle');
    return false;
  },
  drawBack: function (t, cx, cy) { tubePipeDraw(t, cx, cy); tubeHung(t, cx, cy); tubeLineDraw(t, cx, cy); },
  draw: tubeDraw
});

function tubeX(t) { return t.x + t.w * 0.5; }
function tubeY(t) { return t.y + t.h * 0.5; }
// Which way it points now, 0 to 7.
function tubeDir(t) {
  var n = Math.abs(t.num.turn), d = t.num.dir | 0;
  if (!n) return d;
  var k = Math.floor(t.t1 / t.num.beat), m = n >= 8 ? k % 8 : k % (2 * n);
  if (n < 8 && m > n) m = 2 * n - m;
  return ((d + (t.num.turn > 0 ? m : -m)) % 8 + 8) % 8;
}

// The lines, worked out once: every mouth's place in its line, and the way the
// pipe runs from each to the next.
function tubeNet() {
  if (!TubeNet.stale) return TubeNet;
  TubeNet.stale = false; TubeNet.lines = Object.create(null);
  for (var i = 0; i < Things.n; i++) {
    var t = Things.a[i];
    if (t.kind !== TH_TUBE || !t.num.pipe) continue;
    var L = TubeNet.lines[t.num.pipe] || (TubeNet.lines[t.num.pipe] = { a: [], way: [], bump: -9, bx: 0, by: 0 });
    if (L.a.length) L.way.push(tubeWay(L.a[L.a.length - 1], t));
    t.n1 = L.a.length; L.a.push(t);
  }
  return TubeNet;
}
function tubeLine(t) { var L = t.num.pipe ? tubeNet().lines[t.num.pipe] : null; return L && L.a.length > 1 ? L : null; }
function tubeNext(t) { var L = tubeLine(t); return L ? L.a[(t.n1 + 1) % L.a.length] : t; }

// Out of the back of one, square corners, into the back of the other.
function tubeWay(a, b) {
  var p = [tubeX(a), tubeY(a)], q = [tubeX(b), tubeY(b)], u = a.num.dir * Math.PI / 4, v = b.num.dir * Math.PI / 4;
  var p1 = [p[0] - Math.cos(u) * 46, p[1] + Math.sin(u) * 46], q1 = [q[0] - Math.cos(v) * 46, q[1] + Math.sin(v) * 46];
  var flat = Math.abs(Math.cos(u)) > 0.5, mid = flat ? [q1[0], p1[1]] : [p1[0], q1[1]];
  return [p, p1, mid, q1, q];
}
function wayLen(w) { var s = 0; for (var i = 1; i < w.length; i++) s += Math.abs(w[i][0] - w[i - 1][0]) + Math.abs(w[i][1] - w[i - 1][1]); return s; }
var WAY = [0, 0];
function wayAt(w, d) {
  for (var i = 1; i < w.length; i++) {
    var l = Math.abs(w[i][0] - w[i - 1][0]) + Math.abs(w[i][1] - w[i - 1][1]);
    if (d <= l || i === w.length - 1) { var k = l > 0 ? Math.max(0, Math.min(1, d / l)) : 1; WAY[0] = w[i - 1][0] + (w[i][0] - w[i - 1][0]) * k; WAY[1] = w[i - 1][1] + (w[i][1] - w[i - 1][1]) * k; return WAY; }
    d -= l;
  }
  return WAY;
}
// How long the pipe is from mouth i to mouth j of a line, and the spot d px along it.
function tubeLen(L, i, j) { var s = 0, k; for (k = Math.min(i, j); k < Math.max(i, j); k++) s += wayLen(L.way[k]); return s; }
function tubeAlong(L, i, j, d) {
  if (i > j) return tubeAlong(L, j, i, tubeLen(L, i, j) - d);
  for (var k = i; k < j; k++) { var l = wayLen(L.way[k]); if (d <= l || k === j - 1) return wayAt(L.way[k], d); d -= l; }
  return WAY;
}

function tubePin(t, x, y) {
  playerUnride(); P.inside = t; P.surfT = 0.1;
  P.x = x - P.w * 0.5; P.y = y - P.h * 0.5;
  P.vx = P.vy = 0; P.grounded = false; P.coyoteT = 0; P.wallCoyoteT = 0; P.onWall = false; P.knockT = 0;
  P.invulnT = Math.max(P.invulnT, 0.05); P.tossCd = Math.max(P.tossCd, 0.1); btnConsume(Input.drink);
}

function tubeStep(t, dt) {
  t.t1 += dt;
  t.v1 = Math.max(0, t.v1 - dt * 2.2);
  var want = -tubeDir(t) * Math.PI / 4, off = Math.atan2(Math.sin(want - t.v0), Math.cos(want - t.v0));
  t.v0 += off * Math.min(1, dt * 16);
  if (Math.abs(t.num.turn) && Math.floor(t.t1 / t.num.beat) !== t.s2) { t.s2 = Math.floor(t.t1 / t.num.beat); if (tubeIn(t, 3)) thingSfx(t, 'w09.click'); }
  if (!Duo.on) { tubeCarry(t, t, dt); return; }
  for (var k = 0; k < 2; k++) {
    if (!duoIn(k)) { if (t.men && t.men[k].s0) { t.men[k].s0 = 0; t.men[k].t2 = 0.5; } continue; }      // t2 may be his height still (below): it would be deaf to him for good
    duoUse(k); tubeCarry(t, tubeMan(t), dt);
  }
}
// One man and the tube. m: what it knows of him.
function tubeCarry(t, m, dt) {
  if (m.t2 > 0) m.t2 -= dt;
  var x = tubeX(t), y = tubeY(t), a, L, o;
  if ((m.s0 >= 1 && m.s0 <= 3) && P.inside !== t) { m.s0 = 0; if (Duo.on) m.t2 = 0.5; }      // he died, or was put somewhere else
  if (m.s0 === 0) {
    if (P.inside || m.t2 > 0 || stageLocksInput() || P.hp <= 0) return;
    if (P.x > t.x + t.w + 4 || P.x + P.w < t.x - 4 || P.y > t.y + t.h + 2 || P.y + P.h < t.y - 2) return;
    m.s0 = 1; m.t0 = 0; m.n0 = 0; t.v1 = 1;
    m.v2 = P.x + P.w * 0.5; m.t2 = P.y + P.h * 0.5;                    // where he came from
    thingSfx(t, 'w09.gulp'); fxDust(m.v2, m.t2, x > m.v2 ? 1 : -1, 4, '#ffffff');
    tubePin(t, m.v2, m.t2);
    return;
  }
  m.t0 += dt;
  if (m.s0 === 1) {
    a = Math.min(1, m.t0 / 0.12);
    tubePin(t, m.v2 + (x - m.v2) * a, m.t2 + dt + (y - m.t2 - dt) * a); m.t2 += dt;   // t2 is his y here, so it is not counted down
    if (a < 1) return;
    m.t2 = 0; m.t0 = 0; m.go = -1; L = tubeLine(t); m.s0 = L ? 2 : 3;
  } else if (m.s0 === 2) {
    L = tubeLine(t); o = tubeNext(t);
    m.n0 = m.t0 * Math.max(TUBE_PIPE, tubeLen(L, t.n1, o.n1));                       // never longer than a second in the dark
    var p = tubeAlong(L, t.n1, o.n1, m.n0);
    tubePin(t, p[0], p[1]);
    thingSfx(t, 'w09.rattle');
    if (m.n0 < tubeLen(L, t.n1, o.n1)) return;
    m.s0 = 0; m.t2 = 0.5; m = tubeMan(o); m.s0 = 3; m.t0 = 0; m.go = -1; o.v1 = 1; tubePin(o, tubeX(o), tubeY(o));
  } else if (m.s0 === 3) {
    tubePin(t, x, y);
    var jump = m.t0 > 0.1 && surfaceJumpWaiting(), waits = t.num.turn || t.num.wait;
    if (surfaceJumpWaiting()) btnConsume(Input.jump);
    if (m.t0 > (waits ? 3.75 : t.num.hold - 0.25)) t.v1 = Math.max(t.v1, 0.5);
    if (jump || m.t0 >= (waits ? 4 : t.num.hold)) { if (!Duo.on) tubeShoot(t, tubeDir(t)); else if (m.go < 0) m.go = tubeDir(t); }
    if (Duo.on && m.go >= 0) { o = t.men[1 - Duo.cur]; if (o.s0 !== 4 || o.t0 > 0.1) { a = m.go; m.go = -1; tubeShoot(t, a); } }     // both at once: not into each other's back, but the way he meant
  } else if (m.s0 === 4) {
    // Along the line for as long as it is straight, half a second at the most.
    var gone = m.t0 * t.num.speed;
    if (P.inside || P.hitX || P.hitY === 1 || P.knockT > 0 || P.ride || P.grounded || gone >= t.num.far * TS || m.t0 >= 0.5 ||
        (m.t0 > 0.08 && surfaceJumpWaiting() && !tubeLeads(t, m.n0))) { m.s0 = 0; surfaceCap(P); return; }
    if (surfaceJumpWaiting()) btnConsume(Input.jump);
    P.vx = Math.cos(m.n0) * t.num.speed; P.vy = Math.sin(m.n0) * t.num.speed;
    P.wallLockT = 0.03; if (Duo.on) P.flungAt = Things.now;                          // the edge of the picture does not stop him in mid air (duoEdges)
    tubeBreaks(P.vx * dt, P.vy * dt);
    if ((Math.floor(m.t0 * 60) & 1) === 0) fxDust(P.x + P.w * 0.5, P.y + P.h * 0.5, 0, 1, '#ffffff');
  }
}

// Does this shot end in another tube? Then a second press on the way, by reflex, does not throw him out of the line.
function tubeLeads(t, way) {
  var c = Math.cos(way), s = Math.sin(way), i, o, dx, dy, d;
  for (i = 0; i < Things.n; i++) {
    o = Things.a[i]; if (o.kind !== TH_TUBE || o === t) continue;
    dx = tubeX(o) - tubeX(t); dy = tubeY(o) - tubeY(t); d = dx * c + dy * s;
    if (d > TS && d < (t.num.far + 3) * TS && Math.abs(dx * s - dy * c) < TS * 1.5) return true;
  }
  return false;
}

// Shot out of a tube he goes through crates as if they were paper, and what is in them comes out.
function tubeBreaks(dx, dy) {
  var x0 = Math.floor((P.x + Math.min(0, dx) * 2) / TS), x1 = Math.floor((P.x + P.w + Math.max(0, dx) * 2) / TS);
  var y0 = Math.floor((P.y + Math.min(0, dy) * 2) / TS), y1 = Math.floor((P.y + P.h - 1 + Math.max(0, dy) * 2) / TS), x, y, n = 0;
  for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) if (tileAt(x, y) === BREAK) { blockHit(x, y, 99); n++; }
  if (n) feelShake(0.2);
}

function tubeShoot(t, d) {
  var a = -d * Math.PI / 4, i, m = tubeMan(t);
  m.s0 = 4; m.t0 = 0; m.t2 = 0.35; m.n0 = a; t.v0 = a; t.v1 = 1;
  playerUnride(); btnConsume(Input.jump);
  P.vx = Math.cos(a) * t.num.speed; P.vy = Math.sin(a) * t.num.speed;
  if (Math.abs(P.vx) < 1) P.vx = 0;
  if (Math.abs(P.vy) < 1) P.vy = 0;
  // Taller than the mouth: up or down until he touches nothing.
  for (i = 0; i < 12 && blockedBox(P.x, P.y, P.w, P.h); i++) P.y += (i & 1 ? 1 : -1) * (i + 1) * 4;
  P.prevX = P.x; P.prevY = P.y;
  P.cut = true; P.airJumps = TUNE.airJumps | 0; P.surfT = 0.1; P.hitX = P.hitY = 0; P.wallLockT = 0.03; P.grounded = false;
  if (P.vx) P.facing = P.vx > 0 ? 1 : -1;
  surfaceCap(P);
  thingSfx(t, 'tube'); feelShake(0.22);
  var mx = tubeX(t) + Math.cos(a) * TUBE_R, my = tubeY(t) + Math.sin(a) * TUBE_R;
  fxCloud(mx, my, P.vx < 0 ? -1 : 1, 4, '#ffffff'); fxRing(mx, my, 30, '#fff2d0');
}

// THE LINE HE WILL FLY, dust in the air: straight first, then the arc of somebody
// who lets go of the stick. The same sums as the flight itself.
function tubeLineDraw(t, cx, cy) {
  var st = tubeShown(t).s0;
  if (st === 4 || t.x + t.w < cx - TS * 12 || t.x > cx + view.w + TS * 12) return;
  var a = -tubeDir(t) * Math.PI / 4, near = Math.abs(P.x - t.x) + Math.abs(P.y - t.y), v = t.num.speed, q;
  if (Duo.on && duoIn(1 - Duo.cur)) { q = Duo.a[1 - Duo.cur].P; near = Math.min(near, Math.abs(q.x - t.x) + Math.abs(q.y - t.y)); }
  var x = tubeX(t) + Math.cos(a) * 46, y = tubeY(t) + Math.sin(a) * 46, vx = Math.cos(a) * v, vy = Math.sin(a) * v;
  var left = Math.min(t.num.far * TS, v * 0.5) - 46, h = 1 / 60, tick = t.t1 * 34 % 10, step = 0, dots = 0, i, i0, l = 10 - tick;
  var strong = st === 3 ? 1 : near < TS * 14 ? 1 : 0.8;
  for (i = 0; i < 70 && dots < 26; i++) {
    if (left > 0) left -= v * h;
    else { vy += (vy < 0 ? TUNE.gravity : TUNE.fallGravity) * (Math.abs(vy) < TUNE.apexSpeed ? TUNE.apexGravity : 1) * h; i0 = TUNE.airFriction * h; vx = Math.abs(vx) <= i0 ? 0 : vx - (vx > 0 ? i0 : -i0); }
    x += vx * h; y += vy * h; step = Math.sqrt(vx * vx + vy * vy) * h; l += step;
    i0 = tileAt(Math.floor(x / TS), Math.floor(y / TS)); if (isBlocking(i0) && i0 !== BREAK) break;
    if (l < 22) continue;
    l -= 22; dots++;
    bx.globalAlpha = strong * Math.max(0.25, 1 - dots / 34);
    var s = dots % 3 === 0 ? 8 : 6, px = Math.round((x - cx) / 2) * 2, py = Math.round((y - cy) / 2) * 2;
    thStamp('w09.dot' + s, px, py, 14, 14, 7, 7, function (a, b) { tubeDot(a, b, s / 2); });                                        // a small puff: violet round it, its shade below right
  }
  bx.globalAlpha = 1;
}

function tubeDot(x, y, r) {
  var j, h;
  for (j = -r - 1; j <= r; j++) { h = Math.round(Math.sqrt(Math.max(0, (r + 1) * (r + 1) - (j + 0.5) * (j + 0.5)))); thR('#443470', x - h, y + j, h * 2, 1); }
  for (j = -r; j < r; j++) { h = Math.round(Math.sqrt(Math.max(0, r * r - (j + 0.5) * (j + 0.5)))); thR('#c8a8d0', x - h, y + j, h * 2, 1); if (j < r - 1) thR('#fffcf4', x - h, y + j, h * 2 - (j < 0 ? 1 : 2), 1); }
}
// The pipe: glass with brass collars and brass bends (design/art/w09-machines.js), and the bulge of whatever is on its way through it.
function tubePipeDraw(t, cx, cy) {
  var L = tubeLine(t);
  if (!L || t.n1 >= L.way.length) return;
  var w = L.way[t.n1], q = [], i, k, a, b, x0, y0, x1, y1, d, e;
  for (i = 0; i < w.length; i++) if (!q.length || Math.abs(w[i][0] - q[q.length - 1][0]) + Math.abs(w[i][1] - q[q.length - 1][1]) > 1) q.push(w[i]);
  for (i = 1; i < q.length; i++) {
    a = q[i - 1]; b = q[i]; x0 = Math.min(a[0], b[0]) - cx; x1 = Math.max(a[0], b[0]) - cx; y0 = Math.min(a[1], b[1]) - cy; y1 = Math.max(a[1], b[1]) - cy;
    if (x1 < -40 || x0 > view.w + 40 || y1 < -40 || y0 > view.h + 40) continue;
    if (x1 - x0 > 4 && y1 - y0 > 4) continue;                                                   // a slant is short, and a ball of a joint hides it
    if (x1 - x0 > y1 - y0) sprStretch(bx, 'w09.m.pipe.flat', 0, x0, y0 - 20, x1 - x0, 0, 0); else sprStretchY(bx, 'w09.m.pipe.up', 0, x0 - 20, y0, y1 - y0, 0, 0);
  }
  for (i = 1; i < q.length - 1; i++) {                                                          // the bends lie over the ends of both
    d = e = b = 0;
    for (k = -1; k < 2; k += 2) { x0 = q[i + k][0] - q[i][0]; y0 = q[i + k][1] - q[i][1]; if (Math.abs(x0) > 4 && Math.abs(y0) > 4) b = 1; else if (Math.abs(x0) > Math.abs(y0)) d = x0 < 0 ? -1 : 1; else e = y0 < 0 ? -1 : 1; }
    if (b) sprDraw(bx, 'w09.m.pipe.ball', 0, q[i][0] - cx, q[i][1] - cy); else if (d && e) sprDraw(bx, 'w09.m.pipe.bend', (d < 0 ? 1 : 0) + (e < 0 ? 2 : 0), q[i][0] - cx, q[i][1] - cy);
  }
  for (k = 0; k < L.a.length; k++) for (i = 0; i < (Duo.on ? 2 : 1); i++) {
    a = Duo.on ? L.a[k].men && L.a[k].men[i] : L.a[k];
    if (a && a.s0 === 2) { var p = tubeAlong(L, L.a[k].n1, tubeNext(L.a[k]).n1, a.n0); tubeBulge(p[0] - cx, p[1] - cy); }
  }
  if (t.n1 === L.way.length - 1 && Things.now - L.bump < 0.05) tubeBulge(L.bx - cx, L.by - cy);     // a rider of another kind (w09-foes.js)
}
function tubeBulge(x, y) { sprDraw(bx, 'w09.m.pipe.bulge', 0, x, y + ((Math.floor(Things.now * 30) & 1) ? 2 : -2)); }

// What holds a mouth that stands in the open: ropes to a deck or a gas bag close above it, or a small balloon of its own; and one that
// shoots straight up, where a balloon would be in the way, rides on a rotor.
function tubeHung(t, cx, cy) {
  var X = Math.floor(t.x / TS), Y = Math.floor(t.y / TS), i, j, x, y, v;
  if (t.hung === undefined) {
    t.hung = t.num.pipe ? 0 : -1;
    for (i = -1; i < 3 && t.hung; i++) for (j = -1; j < 3; j++) if (i >= 0 && i < 2 || j >= 0 && j < 2) { v = tileAt(X + i, Y + j); if (isBlocking(v) && v !== BREAK) t.hung = 0; }
    if (t.hung) {
      var up = 0, n = Math.abs(t.num.turn), d = t.num.dir | 0;
      for (i = 0; i <= n; i++) if (((d + (t.num.turn > 0 ? i : -i)) % 8 + 8) % 8 === 2) up = 1;
      if (up) t.hung = -2;
      else for (j = 1; j < 6; j++) { v = tileAt(X, Y - j); if (isBlocking(v) && v !== BREAK && tileAt(X + 1, Y - j) === v) { t.hung = j; break; } }
    }
  }
  if (!t.hung || t.x + t.w < cx - 80 || t.x > cx + view.w + 80 || t.y > cy + view.h + 80 || t.y + t.h < cy - 220) return;
  x = Math.round(tubeX(t) - cx); y = Math.round(tubeY(t) - cy);
  if (t.hung === -2) {
    bx.globalAlpha = 0.45; thR('#ffffff', x - 46, y + 58, 92, 3); bx.globalAlpha = 1;
    sprDraw(bx, 'w09.m.rotor', Math.round(Math.abs(Math.cos(t.t1 * 24)) * 4), x, y + 18);
    return;
  }
  var top = t.hung > 0 ? (Y - t.hung + 1) * TS - Math.round(cy) : y - 74, l = y - 18 - top;
  thStamp('w09.tubecord' + l + (t.hung > 0 ? 'h' : ''), x, y - 22, 64, l + 4, 32, l, function (ox, oy) { var o = t.hung > 0 ? 24 : 17; w9Cord(ox - 14, oy, ox - o, oy - l + 2); w9Cord(ox + 14, oy, ox + o, oy - l + 2); });
  if (t.hung < 0) sprDraw(bx, 'w09.m.bag.small', X % 3, x, top + 6);
}

function tubeDraw(t, cx, cy) {
  var x = Math.round(tubeX(t) - cx), y = Math.round(tubeY(t) - cy), shake = t.v1 > 0.05 ? Math.round(Math.sin(t.t1 * 70) * t.v1 * 1.6) * 2 : 0;
  var m = tubeShown(t), a = t.v0, step = Math.round(-a / (Math.PI / 8)), kick = m.s0 === 4 ? Math.max(0, 0.16 - m.t0) * 60 : m.s0 === 3 ? -Math.min(5, m.t0 * 22) : 0;
  step = (step % 16 + 16) % 16;
  x += shake - Math.round(Math.cos(a) * kick); y -= Math.round(Math.sin(a) * kick);
  if (!Duo.on) tubeHim(t, t, x, y, a, cx, cy, 0);
  else if (t.men) { for (var k = 0; k < 2; k++) if (duoIn(k)) { duoUse(k); tubeHim(t, t.men[k], x, y, a, cx, cy, tubeIn(t, 3) && t.men[0].s0 === t.men[1].s0 ? k * 22 - 11 : 0); } duoRest(); }
  sprDraw(bx, t.num.turn || t.num.wait ? 'w09.m.tube.waits' : 'w09.m.tube', step, x, y);        // bands of silver, or red ones: those wait for him
}
// His head out of the mouth while he waits, or all of him getting smaller on the way in.
function tubeHim(t, m, x, y, a, cx, cy, side) {      // side: how far over he leans when the other one looks out beside him
  if (P.inside !== t || m.s0 === 2) return;
  bx.save();
  if (m.s0 === 1) {
    var k = 1 - 0.75 * Math.min(1, m.t0 / 0.12);
    bx.translate(Math.round(P.x + P.w * 0.5 - cx), Math.round(P.y + P.h * 0.5 - cy)); bx.rotate(m.t0 * 9); bx.scale(k, k);
    sprDraw(bx, 'carrier.fall', 0, 0, 40, P.facing < 0, P.pal);
  } else {
    bx.beginPath(); bx.translate(x, y); bx.rotate(a + Math.PI / 2); bx.rect(-40, -96, 80, 96 - TUBE_R + 6); bx.clip();
    sprDraw(bx, 'carrier.crouch', 0, side, 14 - Math.min(16, m.t0 * 130), P.facing < 0, P.pal);
  }
  bx.restore();
}

// --- gondola ----------------------------------------------------------------
var TH_GONDOLA = thingKind({
  id: 'gondola', name: 'Gondola', w: 5, h: 1, stretch: 'x',
  tip: 'A wooden deck on four ropes that goes from ship to ship: from where you put it to as many tiles across and down as you say, waits, and comes back. With a link it only runs while the link is on.',
  props: {
    dx: { def: 6, min: -60, max: 60, step: 1, name: 'Goes across (tiles)' }, dy: { def: 0, min: -40, max: 40, step: 1, name: 'Goes down (tiles)' },
    speed: { def: 100, min: 20, max: 400, step: 5, name: 'Speed (px/s)' }, wait: { def: 0.8, min: 0, max: 6, step: 0.1, name: 'Waits at each end (s)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' }
  },
  reset: function (t) { ThingKinds[TH_PLATFORM].reset(t); },
  signal: function (t, on) { t.on = on; },
  step: function (t, dt) { if (t.on) { t.t0 += dt; platformPut(t); } t.t2 += dt; },
  surface: function (t, s) { s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), w = t.w, mid = x + (w >> 1);
    if (x > view.w + 60 || x + w < -60 || y > view.h + 210 || y < -60) return;
    thStamp('w09.gondola.ropes' + w, x, y, w, 120, 0, 116, function (ox, oy) { for (var i = 0; i < 4; i++) w9Cord(ox + 8 + i * (w - 17) / 3, oy + 2, ox + (w >> 1) - 26 + i * 17.4, oy - 114); });
    sprDraw(bx, 'w09.m.bag', 0, mid, y - 112);                                                  // a gas bag of its own, and a pigeon that rides along
    if (!sprStretch(bx, 'w09.m.basket', 0, x, y, w, 72, 72)) thBox(x, y, w, 20, W9.wood[2], W9.wood[3], W9.wood[1]);
  }
});

// --- hulk -------------------------------------------------------------------
//   s0  0 afloat, 1 creaking, 2 going down, 3 out of sight, 4 on its way up again
//   t0  the clock of that (below 0: another part of the same ship goes first)
//   v0  how far down it is, px.  v1 how fast
//   s1  1 while it waits for the other carrier (js/duo.js, duoAll): lamps flickering, and that is all
var TH_HULK = thingKind({
  id: 'hulk', name: 'Sinking ship', w: 12, h: 3, stretch: 'x',
  tip: 'A tired airship. The moment he lands on it, it creaks and smokes, and then it goes down, faster and faster. A while later it comes up again. Ships with the same link number are parts of one: landing on any of them starts them all, each after its own delay.',
  props: {
    wait: { def: 0.8, min: 0.2, max: 5, step: 0.1, name: 'Creaks for (s)' },
    fall: { def: 130, min: 30, max: 500, step: 10, name: 'Sinks at (px/s)' },
    deep: { def: 12, min: 2, max: 40, step: 1, name: 'Sinks (tiles)' },
    back: { def: 1.5, min: 0, max: 20, step: 0.5, name: 'Comes up after (s)' },
    delay: { def: 0, min: 0, max: 20, step: 0.1, name: 'Its turn comes after (s)' }
  },
  signal: function (t, on) { if (on && (t.s0 === 0 || t.s1)) { t.s0 = 1; t.s1 = 0; t.t0 = -t.num.delay; } },
  land: function (t, e, speed) {
    if (e !== P) return;
    if (t.s0 === 4) { t.s0 = 2; t.v1 = 30; }
    else if (t.s0 === 0 && Duo.on) { t.s0 = t.s1 = 1; t.t0 = t.duoT = 0; }
    else if (t.s0 === 0) { if (t.link) thingSignal(t.link, true); else { t.s0 = 1; t.t0 = 0; } }
    if (speed > 200) t.v2 = 5;
  },
  respawn: function (t) { t.s0 = t.s1 = 0; t.t0 = t.v0 = t.v1 = t.v2 = 0; t.x = t.homeX; t.y = t.homeY; },
  step: function (t, dt) {
    var mid = t.x + t.w * 0.5, i;
    t.t2 += dt; t.v2 = approach(t.v2, 0, 26 * dt);
    if (t.s1) { if (duoAll(t, dt)) { if (t.link) thingSignal(t.link, true); else t.s1 = 0; } }
    else if (t.s0 === 1) {
      var was = t.t0; t.t0 += dt;
      if (was <= 0 && t.t0 > 0) { thingSfx(t, 'foeTell'); feelShake(0.1); fxChips(mid, t.y + 20, 6, W9.silver[2]); }
      if (t.t0 > 0 && Math.floor(t.t0 * 60) % 8 === 0) fxCloud(t.x + t.w * (0.15 + 0.7 * ((t.t0 * 7.3) % 1)), t.y + 40, 0, 1, '#6c6480');
      if (t.t0 >= t.num.wait) { t.s0 = 2; t.v1 = 0; t.t0 = 0; thingSfx(t, 'w09.cannon'); feelShake(0.35); fxBlast(t.x + TS, t.y + 60, 46); for (i = 0; i < 3; i++) fxCloud(t.x + t.w * (0.2 + i * 0.3), t.y + 60, i - 1, 3, '#6c6480'); }
    } else if (t.s0 === 2) {
      t.v1 = Math.min(t.num.fall, t.v1 + t.num.fall * 1.1 * dt); t.v0 += t.v1 * dt; t.t0 += dt;
      if (Math.floor(t.t0 * 60) % 9 === 0) fxCloud(t.x + 20 + (t.t0 * 977 % 1) * (t.w - 40), t.y + 30, 0, 1, '#4a4460');
      if (t.v0 >= t.num.deep * TS) { t.s0 = 3; t.t0 = t.num.back; }
    } else if (t.s0 === 3) { t.t0 -= dt; if (t.t0 <= 0) t.s0 = 4; }
    else if (t.s0 === 4) { t.v0 = Math.max(0, t.v0 - 300 * dt); if (t.v0 <= 0) { t.s0 = 0; t.t0 = 0; } }
    t.y = t.homeY + t.v0;
  },
  surface: function (t, s) { if (t.s0 === 3) return false; s.x0 = t.x; s.x1 = t.x + t.w; s.y0 = s.y1 = t.y; return true; },
  draw: hulkDraw
});
// Planks over a belly of silver cloth (design/art/w09-machines.js), a propeller at the back and lamps along the side: lit, then flickering,
// then out. Ships that lie end to end and have one link number are one long ship: a stern, a middle, a bow.
function hulkShape(t) {
  if (!t.link) return 'w09.m.hulk';
  var l = 0, r = 0, i, o;
  for (i = 0; i < Things.n; i++) { o = Things.a[i]; if (o.kind !== TH_HULK || o.link !== t.link || o.homeY !== t.homeY) continue; if (o.homeX + o.w === t.homeX) l = 1; if (o.homeX === t.homeX + t.w) r = 1; }
  return l && r ? 'w09.m.hulk.mid' : l ? 'w09.m.hulk.bow' : r ? 'w09.m.hulk.stern' : 'w09.m.hulk';
}
function hulkDraw(t, cx, cy) {
  if (t.s0 === 3) return;
  var bad = t.s0 === 1 && t.t0 > 0 || t.s0 === 2, i, n = Math.floor((t.w - 24) / 64 + 0.5);
  var x = Math.round(t.x - cx) + (t.s0 === 1 && t.t0 > 0 ? (Math.floor(t.t0 * 30) & 1 ? 2 : -2) : 0), y = Math.round(t.y - cy + t.v2);
  if (x > view.w + 60 || x + t.w < -60 || y > view.h || y < -120) return;
  if (!t.look) t.look = hulkShape(t);
  if (t.look === 'w09.m.hulk' || t.look === 'w09.m.hulk.stern') sprDraw(bx, 'w09.m.hulkprop', Math.round(Math.abs(Math.cos(t.t2 * (bad ? 9 : 26))) * 4), x - 12, y + 52);      // turning slower and slower
  if (!sprStretch(bx, t.look, bad ? 1 : 0, x - 32, y, t.w + 64, 160, 160)) thBox(x, y, t.w, 14, W9.wood[2], W9.wood[3], W9.wood[1]);
  for (i = 0; i < n; i++) {
    if (t.s0 !== 0 && t.s0 !== 4 && !(t.s0 === 1 && Math.floor(t.t2 * 14 + i * 3) % 3 > 0)) continue;
    thStamp('w09.hulk.lamp', x + 32 + i * 64, y + 47, 14, 14, 7, 7, function (a, b) {                          // somebody is at home
      for (var j = -6; j < 7; j++) { var h = Math.round(Math.sqrt(42 - j * j)); thR(j < -2 ? '#ffe8a0' : j < 3 ? '#f8b440' : '#d08038', a - h, b + j, h * 2 + 1, 1); }
      thR('#fffaf0', a - 3, b - 4, 3, 2); thR('#a8506c', a, b - 6, 1, 13); thR('#a8506c', a - 6, b + 1, 13, 1);
    });
  }
  if (bad) for (i = 0; i < 3; i++) sprDraw(bx, 'w09.m.fire', Math.floor(t.t2 * 14 + i * 5), x + 64 + i * (t.w - 128) / 2, y + 72);
}

// --- cannon -----------------------------------------------------------------
//   t0 its clock.  s0 1 while the fuse burns.  t1 jammed until 0.  t2 kick
var W9_CRATE = { dmg: 16, r: 15, life: 5, back: true, backDmg: 3, clip: null, draw: function (s, cx, cy) { w9CrateDraw(s, cx, cy); }, land: function (s) { w9CrateLand(s); } };
function w9CrateDraw(s, cx, cy) {
  var x = Math.round(s.x - cx), y = Math.round(s.y - cy), hr = Math.round(22 + 2 * Math.sin(s.age * 14));
  if (!s.sent) { bx.strokeStyle = '#ffd24a'; bx.lineWidth = 2; bx.beginPath(); bx.arc(x, y, hr, 0, 6.2832); bx.stroke(); }
  sprDraw(bx, 'w09.m.shotbox', Math.floor(s.spin / 0.55) & 3, x, y);
}
function w9CrateLand(s) { fxPaper(s.x, s.y, 0, 5); fxChips(s.x, s.y, 5, W9.coral[1]); fxDust(s.x, s.y + 10, 1, 3); sfx('bombLand', s.x, s.y); }

var TH_CANNON = thingKind({
  id: 'cannon', name: 'Parcel cannon', w: 3, h: 2,
  tip: 'Shoots a parcel along its line, always after 0.9 seconds of fuse, and only when he is near. A letter that meets the parcel sends it back, and the cannon is jammed for a while.',
  props: {
    dir: { def: -1, min: -1, max: 1, step: 2, name: 'Points (1 right, -1 left)' },
    every: { def: 2.8, min: 1.6, max: 10, step: 0.1, name: 'Shoots every (s)' },
    speed: { def: 330, min: 120, max: 700, step: 10, name: 'Parcel speed (px/s)' },
    phase: { def: 0, min: 0, max: 1, step: 0.05, name: 'Starts this far round (0 to 1)' }
  },
  reset: function (t) { t.t0 = t.num.phase * t.num.every; },
  step: function (t, dt) {
    if (t.t2 > 0) t.t2 -= dt;
    var d = t.num.dir < 0 ? -1 : 1, mx = t.x + t.w * 0.5 + d * 44, my = t.y + 22, i, s;
    for (i = 0; i < Shots.n; i++) { s = Shots.a[i]; if (s.sent && s.o === W9_CRATE && !s.owner && s.x > t.x && s.x < t.x + t.w && s.y > t.y - 8 && s.y < t.y + t.h) { t.t1 = 4.5; s.life = 0; feelHit(0.3, s.x, s.y); thingSfx(t, 'lidBlock'); fxCloud(mx, my, -d, 5, '#8d8078'); break; } }
    if (t.t1 > 0) { t.t1 -= dt; t.t0 = 0; t.s0 = 0; if ((Math.floor(t.t1 * 60) % 9) === 0) fxCloud(mx, my - 6, d, 1, '#9b8fa8'); return; }
    if (Math.abs(P.x - t.x) > TS * 15 || Math.abs(P.y - t.y) > TS * 11) { if (t.t0 < t.num.every - 0.95) t.t0 = Math.min(t.t0 + dt, t.num.every - 0.95); t.s0 = 0; return; }
    t.t0 += dt;
    if (t.t0 > t.num.every - 0.9 && !t.s0) { t.s0 = 1; thingSfx(t, 'foeTell'); }
    if (t.t0 < t.num.every) return;
    t.t0 = 0; t.s0 = 0; t.t2 = 0.25;
    s = shotFire(mx, my, d * t.num.speed, 0, 0, W9_CRATE); if (s) s.owner = null;
    thingSfx(t, 'w09.cannon'); fxCloud(mx, my, d, 5, '#ffffff'); fxRing(mx, my, 26); feelShake(0.15);
  },
  draw: function (t, cx, cy) {
    var d = t.num.dir < 0 ? -1 : 1, k = t.t2 > 0 ? Math.round(t.t2 * 32) : 0, x = Math.round(t.x + t.w * 0.5 - cx) - d * k, y = Math.round(t.y + t.h - cy);
    var hot = t.s0 ? 1 - (t.num.every - t.t0) / 0.9 : 0, sh = hot > 0 && (Math.floor(t.t0 * 30) & 1) ? 2 : 0;
    sprDraw(bx, 'w09.m.gun', hot > 0.35 ? 1 : 0, x + sh, y, d < 0);
    if (hot > 0) {                                                     // the fuse, and the mouth getting ready
      var fx = x - d * 49, fy = y - 70, r = 4 + (Math.floor(t.t0 * 20) & 1) * 3;
      thR('#ffcf3f', fx - r, fy - 2, r * 2, 4); thR('#ffcf3f', fx - 2, fy - r, 4, r * 2); thR('#ffffff', fx - 2, fy - 2, 4, 4);
      bx.globalAlpha = hot * 0.4; w9Ball(bx, x + d * 46, y - 42, 14 + hot * 14, '#f8b440'); bx.globalAlpha = 1;
    }
  }
});

// --- finish -----------------------------------------------------------------
// The end of the race: two poles, a chequered banner, and a tape he runs through. Who won is told without a word by the rival himself:
// when he took the last flag he is there already, the tape is down, and he bows; when he was beaten he comes panting in behind and
// throws his cap on the deck. The rivals of the level say how it stands (js/worlds/w09-foes.js): W9_RACE.won 1 he, 2 you, 0 nobody ran.
//   s0  0 nobody through yet, 1 the tape is torn.  t0 since then
//   v0  where the rival is (px, world), v1 his height off the deck.  n0 0 not here, 1 running in, 2 standing, 3 the act is done
var W9_RACE = { won: 0 };
var TH_FINISH = thingKind({
  id: 'finish', name: 'Finishing line', w: 2, h: 6,
  tip: 'The end of a race: a banner between two poles and a tape he runs through. The rival courier of the level is there first and bows, or comes in second and throws his cap down. Stand it on a deck, with ten clear tiles behind it.',
  reset: function (t) { t.s0 = 0; t.n0 = 0; t.t0 = 0; t.t1 = 0; W9_RACE.won = 0; },
  step: function (t, dt) {
    t.t1 += dt;
    var c = t.x + t.w * 0.5, px = P.x + P.w * 0.5, foot = t.y + t.h;
    if (!t.s0 && Math.abs(px - c) < TS * 30) {
      if (W9_RACE.won === 1 && !t.n0) { t.n0 = 2; t.v0 = c + TS * 4; t.t2 = -9; }        // he has been here a while
      if (px > c - 6 && P.y + P.h > t.y - TS * 6 && P.y < foot + TS) {
        t.s0 = 1; t.t0 = 0; feelShake(0.2); thingSfx(t, 'w09.honk');
        for (var i = 0; i < 4; i++) fxPaper(c + (i - 1.5) * 26, t.y + 40, i & 1 ? 1 : -1, 6, ['#fffaf0', '#d2453f', '#f8b440', '#7ec3e6'][i]);
        if (t.n0 !== 2) { t.n0 = 1; t.v0 = c - TS * 11; }
        t.t2 = 0;
      }
    }
    if (!t.s0) return;
    t.t0 += dt;
    if (t.n0 === 1) {                                                                 // second: over the line, and he sees it
      t.v0 += 430 * dt; if (Math.floor(t.t0 * 60) % 7 === 0) fxDust(t.v0 - 14, foot, -1, 1);
      if (t.v0 > c + TS * 1.5) { t.n0 = 2; t.t2 = 0; thingSfx(t, 'w09.rope'); }
    } else if (t.n0 === 2) {
      var was = t.t2; t.t2 += dt;
      if (W9_RACE.won !== 1 && was < 0.75 && t.t2 >= 0.75) { fxDust(t.v0 + 30, foot, 0, 4); thingSfx(t, 'w09.clink'); }
    }
  },
  drawBack: function (t, cx, cy) {
    var x = Math.round(t.x - cx);
    if (x > view.w + 60 || x + t.w < -60) return;
    sprDraw(bx, 'w09.m.finish.back', 0, x, Math.round(t.y - cy));                                                              // the far pole
  },
  draw: function (t, cx, cy) {
    var x = Math.round(t.x - cx), y = Math.round(t.y - cy), foot = y + t.h, i, W = t.w;
    if (t.n0) {
      var hx = Math.round(t.v0 - cx), first = W9_RACE.won === 1, clip = 'rival.move', fr = Math.floor(t.t0 * 14) % 6;
      if (t.n0 === 2) {
        clip = 'rival.throw';
        if (first) fr = t.t2 < 0 ? 3 : t.t2 < 0.25 ? 1 : t.t2 < 1.5 ? 4 : 3;                                                    // a bow
        else fr = t.t2 < 0.3 ? 3 : t.t2 < 0.55 ? 1 : t.t2 < 0.95 ? 2 : 3;                                                      // up with the arm, and down with the cap
      }
      sprDraw(bx, clip, fr, hx, foot, first);
      if (t.n0 === 2 && !first && t.t2 > 0.45) {
        var q = Math.min(1, (t.t2 - 0.45) / 0.3), hop = t.t2 > 0.75 ? Math.max(0, Math.sin(Math.min(1, (t.t2 - 0.75) / 0.3) * Math.PI)) * 12 : 0;
        var kx = hx + 26 + Math.round(q * 14), ky = foot - 66 + Math.round(66 * q * q) - Math.round(hop);
        sprDraw(bx, 'w09.m.cap', 0, kx, ky);
      }
    }
    sprDraw(bx, 'w09.m.finish', Math.floor(t.t1 * 6), x, y);
    if (!t.s0 && W9_RACE.won !== 1) sprDraw(bx, 'w09.m.tape', 0, x, foot - 50);
    else for (i = 0; i < 2; i++) sprDraw(bx, 'w09.m.tape.torn', Math.floor(t.t1 * 7) + i * 2, x + i * W, foot - 50);
  }
});

// --- rigging ------------------------------------------------------------------
// Nothing in this sky hangs from nothing. One of these in a level finds every free shelf and every deck house and draws what holds it, behind
// everything: cords up to the bag or hull above it, or poles down to the deck below it, or a small gas bag of its own. Worked out once.
function rigFind() {
  var out = [], W = World.w, H = World.h, x, y, a, b, k, i, v, up, dn, c, e;
  var hard = function (tx, ty) { return tx >= 0 && tx < W && ty >= 0 && ty < H && tileAt(tx, ty) === SOLID; };
  for (y = 1; y < H - 1; y++) for (x = 0; x < W; x++) {
    v = tileAt(x, y);
    if (v === ONEWAY) { a = x; while (x + 1 < W && tileAt(x + 1, y) === ONEWAY) x++; k = y; }
    else if (v === SOLID && !hard(x, y - 1) && hard(x, y + 1) && !hard(x, y + 2)) {      // a house: two rows thick, free all round
      a = x; while (hard(x + 1, y)) x++; k = y + 1;
      for (i = a; i <= x; i++) if (hard(i, y - 1) || !hard(i, y + 1) || hard(i, y + 2)) break;
      if (i <= x) continue;
    } else continue;
    b = x; if (hard(a - 1, y) || hard(b + 1, y) || hard(a - 1, k) || hard(b + 1, k)) continue;      // it is built on to something
    e = b - a > 3 ? 1 : 0; up = dn = 0;
    for (c = y - 1; c > 0 && y - c < 10 && !up; c--) if (hard(a + e, c) && hard(b - e, c)) up = c + 1;
    for (c = k + 1; c < H && c - k < 8 && !dn; c++) if ((hard(a + e, c) || tileAt(a + e, c) === ONEWAY) && (hard(b - e, c) || tileAt(b - e, c) === ONEWAY)) dn = c;
    if (up && k === y) out.push([0, a, b, up, y, e]); else if (dn) out.push([1, a, b, k + 1, dn, e]); else if (up) out.push([0, a, b, up, y, e]); else { for (i = 0, c = a; c <= b; c++) for (v = 1; tileAt(c, y - v) === BREAK; v++) i = Math.max(i, v); out.push([2, a, b, i > 2 ? i : 0, y, e]); }
  }
  return out;
}
var TH_RIGGING = thingKind({
  id: 'rigging', name: 'Rigging', w: 1, h: 1,
  tip: 'One in a level is enough, anywhere. It hangs up every free shelf and deck house by itself: cords to what is above, poles to the deck below, or a small gas bag.',
  drawBack: function (t, cx, cy) {
    var i, j, r, x, y, h, L = t.rig;
    if (!L || t.rigW !== World.t || t.rigN !== World.w) { L = t.rig = rigFind(); t.rigW = World.t; t.rigN = World.w; }
    for (i = 0; i < L.length; i++) {
      r = L[i]; if ((r[2] + 1) * TS < cx - 60 || r[1] * TS > cx + view.w + 60) continue;
      if (r[0] === 2) {
        var n = r[2] - r[1] > 8 ? 2 : 1, up = r[3] ? r[3] * TS - 40 : 0; y = r[4] * TS - cy - up;      // over what is stacked on it
        if (y - 124 > view.h || y + up < 0) continue;
        for (j = 0; j < n; j++) {
          x = Math.round((r[1] + (r[2] + 1 - r[1]) * (n > 1 ? 0.22 + j * 0.56 : 0.5)) * TS - cx); if (up) { sprStretchY(bx, 'w09.m.cord', 0, x - 44, y - 2, up + 4, 0, 0); sprStretchY(bx, 'w09.m.cord', 0, x + 32, y - 2, up + 4, 0, 0); }
          sprDraw(bx, 'w09.m.rigbag', i & 1, x, y);
        }
        continue;
      }
      y = r[3] * TS - cy; h = r[4] * TS - cy - y + (r[0] ? 0 : 4); if (y > view.h || y + h < 0) continue;
      for (j = 0; j < 2; j++) {
        x = (j ? r[2] - r[5] : r[1] + r[5]) * TS - cx + 14;
        if (r[0]) sprStretchY(bx, 'w09.m.pole', 0, x - 10, y - 14, h + 14, 0, 14);              // its head goes up behind the shelf, its foot stands on the deck
        else { sprStretchY(bx, 'w09.m.cord', 0, x - 4, y, h, 0, 0); thR(W9.ink, x - 3, y, 10, 7); thR(W9.brass[1], x - 2, y, 8, 6); thR(W9.brass[2], x - 2, y, 8, 3); thR(W9.brass[3], x - 1, y + 1, 3, 1); }
      }
    }
  }
});
