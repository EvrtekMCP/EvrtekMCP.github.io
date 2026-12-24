'use strict';
// ---------------------------------------------------------------------------
// THE LANDMARKS OF THE MAP and what moves on them. The painting itself (sky, ground, road) is js/mapart.js; the
// pictures here come from design/art/map-marks.js.
//
//   mapMarkDraw(c, i, x, g, t)   draws the landmark of world i (0 to 9) with everything that moves. x: the left edge
//                                of that world in the picture, g: the row of its ground line, t: steps of 1/60 s.
//                                The map calls it once a frame for each world in view, before the road and its stops.
//   mapMarkHas(i)                true as soon as all its sheets are there (and asks for them)
//
// MAP_MARKS[i] = { x: left edge of the world in the painting, parts: [...] }, drawn in this order. A part:
//   clip          its picture
//   x, y          its left edge from the left edge of the world; its foot above the ground line
//   fps, seq      pictures a second; which ones, in which order (default: all of them)
//   bob           [dx, dy, seconds, phase]: sways this far to either side and back
//   go, secs      a way of points [[x, y], ...] it travels in so many seconds; rest: it waits so long out of sight;
//                 back: it returns the way it came, turned: mirrored while it does
//   cut           [x0, x1]: it is only seen between these two (a train between its tunnels)
//   rope          [[dx, dy, X, Y], ...] a line from a point of the part (from its left, from its top) to a fixed point; ink
//   smoke         { rise, drift, every, n, on }: n clouds one behind the other; on: [index of the part it comes off, dx, dy]
//   flip          mirrored
// Nothing here is reached by the play: only the map draws it.
// ---------------------------------------------------------------------------

(function () {
  for (var i = 0; i < 10; i++) sprAdd({ sheet: 'map-mark' + i + '.png', clip: 'map.mark' + i, w: 300, h: i === 9 ? 226 : 200, frames: 1, ox: 0 });
  sprAdd([
    { sheet: 'map-mark-train.png', clip: 'map.train', w: 190, h: 34, frames: 4, ox: 0 },
    { sheet: 'map-mark-sails.png', clip: 'map.sails', w: 130, h: 130, frames: 6, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.smoke', w: 24, h: 24, x: 0, y: 0, frames: 4, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.smokered', w: 24, h: 24, x: 0, y: 24, frames: 4, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.hook', w: 32, h: 40, x: 100, y: 0, frames: 1, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.piano', w: 48, h: 52, x: 140, y: 0, frames: 1, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.cabin', w: 30, h: 36, x: 192, y: 0, frames: 1, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.cat', w: 20, h: 15, x: 230, y: 0, frames: 6, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.eyes', w: 26, h: 16, x: 230, y: 20, frames: 3, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.ghost', w: 30, h: 27, x: 320, y: 20, frames: 4, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.wings', w: 24, h: 20, x: 100, y: 60, frames: 4, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.gull', w: 18, h: 14, x: 200, y: 60, frames: 4, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.beam0', w: 200, h: 40, x: 0, y: 90, frames: 1, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.beam1', w: 200, h: 40, x: 0, y: 130, frames: 1, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.beam2', w: 200, h: 40, x: 0, y: 170, frames: 1, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.beam3', w: 200, h: 40, x: 0, y: 210, frames: 1, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.beam4', w: 200, h: 40, x: 0, y: 250, frames: 1, ox: 0 },
    { sheet: 'map-mark-parts.png', clip: 'map.cock', w: 54, h: 50, x: 210, y: 90, frames: 3, ox: 0 },
    { sheet: 'map-mark-air.png', clip: 'map.catballoon', w: 76, h: 74, x: 0, y: 0, frames: 1, ox: 0 },
    { sheet: 'map-mark-air.png', clip: 'map.bunch', w: 35, h: 61, x: 0, y: 80, frames: 1, ox: 0 },
    { sheet: 'map-mark-air.png', clip: 'map.airship', w: 132, h: 72, x: 80, y: 0, frames: 1, ox: 0 },
    { sheet: 'map-mark-air.png', clip: 'map.airhouse', w: 74, h: 70, x: 220, y: 0, frames: 1, ox: 0 },
    { sheet: 'map-mark-air.png', clip: 'map.balloon', w: 44, h: 65, x: 300, y: 0, frames: 3, ox: 0, step: 48 }
  ]);
})();

var MAP_MARKS = [
  { x: 0, parts: [                                                       // 1  the Neighbourhood
    { clip: 'map.mark0', x: 10, y: 0 },
    { clip: 'map.smoke', x: 85, y: 115, smoke: { rise: 34, drift: 12, every: 1.5, n: 4 } },
    { clip: 'map.cat', x: 172, y: 87, fps: 1.4, seq: [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 5, 5, 5, 3, 4, 5] },
    { clip: 'map.piano', x: 240, y: 111, bob: [3, 0, 5], rope: [[24, 1, 264, 176]] }
  ] },
  { x: 320, parts: [                                                     // 2  High Street
    { clip: 'map.catballoon', x: 232, y: 107, bob: [3, 3, 7], rope: [[16, 68, 250, 96], [48, 68, 286, 97]] },
    { clip: 'map.mark1', x: 10, y: 0 },
    { clip: 'map.bunch', x: 14, y: 110, bob: [2, 1, 4], rope: [[17, 60, 30, 93]] },
    { clip: 'map.gull', x: 0, y: 0, fps: 7, go: [[-10, 150], [90, 178], [200, 166], [330, 190]], secs: 17, rest: 6 }
  ] },
  { x: 640, parts: [                                                     // 3  the Night Mail Train: the rail lies 100 above the ground line
    { clip: 'map.mark2', x: 10, y: 0 },
    { clip: 'map.train', x: 0, y: 100, fps: 12, go: [[-150, 100], [280, 100]], secs: 9, rest: 3, cut: [46, 274] },
    { clip: 'map.smoke', x: 0, y: 0, smoke: { rise: 22, drift: -70, every: 0.42, n: 5, on: [1, 171, 2] } }
  ] },
  { x: 960, parts: [                                                     // 4  the Sorting Works
    { clip: 'map.mark3', x: 10, y: 0 },
    { clip: 'map.smokered', x: 148, y: 186, smoke: { rise: 26, drift: 46, every: 0.9, n: 6 } },
    { clip: 'map.smokered', x: 234, y: 166, smoke: { rise: 30, drift: 40, every: 1.1, n: 5 } },
    { clip: 'map.smokered', x: 16, y: 140, smoke: { rise: 28, drift: 40, every: 1.3, n: 5 } }
  ] },
  { x: 1280, parts: [                                                    // 5  the Harbour
    { clip: 'map.mark4', x: 10, y: 0 },
    { clip: 'map.hook', x: 120, y: 96, bob: [2, 8, 9], rope: [[15, 0, 135, 148], [16, 0, 136, 148]] },
    { clip: 'map.smoke', x: 228, y: 126, smoke: { rise: 32, drift: -26, every: 1.2, n: 4 } },
    { clip: 'map.gull', x: 0, y: 0, fps: 6, go: [[330, 120], [200, 176], [120, 164], [-20, 190]], secs: 15, rest: 2, flip: true },
    { clip: 'map.gull', x: 0, y: 0, fps: 5, go: [[330, 150], [230, 186], [100, 180], [-20, 160]], secs: 21, rest: 5, flip: true }
  ] },
  { x: 1600, parts: [                                                    // 6  the Snow Pass
    { clip: 'map.mark5', x: 10, y: 0 },
    { clip: 'map.cabin', x: 0, y: 0, go: [[120, 82], [150, 86], [180, 95], [201, 104]], secs: 12, back: true, bob: [0, 0, 1] },
    { clip: 'map.smoke', x: 31, y: 92, smoke: { rise: 34, drift: 16, every: 1.4, n: 4 } }
  ] },
  { x: 1920, parts: [                                                    // 7  the Storm Moor
    { clip: 'map.mark6', x: 10, y: 0 },
    { clip: 'map.sails', x: 153, y: 69, fps: 7 },
    { clip: 'map.cock', x: 28, y: 134, fps: 5, seq: [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, -2, -1, -1, -1, -1, -1, -1, -1, -2, 2, 1, 0, 1, 2, 1] }
  ] },
  { x: 2240, parts: [                                                    // 8  the Dead Letter Office
    { clip: 'map.mark7', x: 10, y: 0 },
    { clip: 'map.eyes', x: 252, y: 42, fps: 5, seq: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 0, 0, 0, 0, 0, 0, 1, 2, 2, 1, 0, 0, 0, 0, 0] },
    { clip: 'map.ghost', x: 72, y: 38, fps: 4, bob: [5, 4, 6] },
    { clip: 'map.wings', x: 0, y: 0, fps: 8, go: [[184, 40], [176, 90], [190, 140], [170, 190], [196, 240]], secs: 9, rest: 3 }
  ] },
  { x: 2560, parts: [                                                    // 9  Air Mail
    { clip: 'map.airhouse', x: -6, y: 104, bob: [5, 3, 13] },
    { clip: 'map.balloon', x: 64, y: 92, frame: 2, bob: [2, 4, 9, 0.4] },
    { clip: 'map.mark8', x: 10, y: 0 },
    { clip: 'map.airship', x: 156, y: 124, bob: [1, 3, 8], rope: [[1, 24, 131, 172]] },
    { clip: 'map.wings', x: 0, y: 0, fps: 9, go: [[-24, 60], [60, 96], [150, 70], [240, 110], [330, 92]], secs: 12, rest: 1 },
    { clip: 'map.wings', x: 0, y: 0, fps: 8, go: [[-24, 150], [80, 176], [200, 100], [330, 150]], secs: 15, rest: 4 }
  ] },
  { x: 2880, parts: [                                                    // 10 Head Office
    { clip: 'map.mark9', x: 10, y: 0 },
    { clip: 'map.wings', x: 0, y: 0, fps: 9, go: [[-24, 96], [40, 150], [110, 190], [148, 206]], secs: 11, rest: 5 }
  ] }
];

function mapMarkHas(i) {
  var P = MAP_MARKS[i].parts, ok = true;
  for (var k = 0; k < P.length; k++) if (!sprHas(P[k].clip)) ok = false;
  return ok;
}

// Where a part is at time s: [x, y, turned?], or null while it rests.
function mapPartAt(p, s) {
  var x = p.x, y = p.y, turn = !!p.flip;
  if (p.go) {
    var way = p.go, all = p.secs * (p.back ? 2 : 1) + (p.rest || 0), k = (s % all) / p.secs, n = way.length - 1, a, q, u;
    if (k > (p.back ? 2 : 1)) return null;
    if (k > 1) { k = 2 - k; turn = p.turned ? !turn : turn; }
    if (p.back) k = k * k * (3 - 2 * k);                                                    // off slowly and in slowly
    a = Math.min(n - 1, Math.floor(k * n)); u = k * n - a; q = way[a]; x += q[0] + (way[a + 1][0] - q[0]) * u;
    if (n > 2 && !p.back) {                                                                 // a round flight through its points
      var y0 = way[Math.max(0, a - 1)][1], y1 = q[1], y2 = way[a + 1][1], y3 = way[Math.min(n, a + 2)][1];
      y += y1 + 0.5 * u * (y2 - y0 + u * (2 * y0 - 5 * y1 + 4 * y2 - y3 + u * (3 * (y1 - y2) + y3 - y0)));
    } else y += q[1] + (way[a + 1][1] - q[1]) * u;
    if (p.clip === 'map.train') y = q[1];
  }
  if (p.bob) { var w = (s / p.bob[2] + (p.bob[3] || 0)) * 6.2832; x += Math.sin(w) * p.bob[0]; y += Math.cos(w * 0.73) * p.bob[1]; }
  return [Math.round(x), Math.round(y), turn];
}

function mapPartPut(c, name, f, x, y, flip) {
  var k = SPR.clips[name], h = SPR.sheets[k.file]; if (!h || h.state !== 1) return;
  var sx = k.x + (f % k.frames) * (k.step || (name === 'map.balloon' ? 48 : k.w));
  if (flip) { c.save(); c.translate(x + k.w, y); c.scale(-1, 1); c.drawImage(h.img, sx, k.y, k.w, k.h, 0, 0, k.w, k.h); c.restore(); }
  else c.drawImage(h.img, sx, k.y, k.w, k.h, x, y, k.w, k.h);
}

function mapMarkDraw(c, i, X, g, t) {
  var P = MAP_MARKS[i].parts, s = t / 60 + 40, k, p, q, a, f, h, n, o, m, u;
  mapMarkHas(i);
  X = Math.round(X); g = Math.round(g);
  for (k = 0; k < P.length; k++) {
    p = P[k]; if (!sprHas(p.clip)) continue;
    h = SPR.clips[p.clip].h;
    if (p.smoke) {
      o = p.smoke;
      for (n = 0; n < o.n; n++) {
        u = (s / (o.every * o.n) + n / o.n) % 1;                                             // one cloud's life, 0 to 1
        var bx = p.x, by = p.y;
        if (o.on) { a = mapPartAt(P[o.on[0]], s); if (!a) continue; bx = a[0] + o.on[1]; by = a[1] + SPR.clips[P[o.on[0]].clip].h + o.on[2]; if (bx + o.drift * u < P[o.on[0]].cut[0] - 6 || bx + o.drift * u > P[o.on[0]].cut[1] - 18 || bx > P[o.on[0]].cut[1] - 10) continue; }
        if (u > 0.94 && (t >> 1) & 1) continue;
        mapPartPut(c, p.clip, Math.min(3, Math.floor(u * 4.4)), X + Math.round(bx + o.drift * u * u - 0), g - Math.round(by + o.rise * u) - 12, false);
      }
      continue;
    }
    if (p.beam) {                                                                             // the light goes round: left, towards us, right, gone
      m = Math.floor(s * 3) % 12; if (m < 5) mapPartPut(c, 'map.beam' + m, 0, X + p.beam[0] - 100, g - p.beam[1] - 20, false);
      continue;
    }
    a = mapPartAt(p, s); if (!a) continue;
    f = p.frame || 0;
    if (p.fps) { n = Math.floor(s * p.fps); f = p.seq ? p.seq[n % p.seq.length] : n % SPR.clips[p.clip].frames; }
    if (f < 0) { f = -f - 1; a[2] = !a[2]; }
    var x = X + a[0], y = g - a[1] - h;
    if (p.rope) {
      c.fillStyle = '#2a1c2c';
      for (n = 0; n < p.rope.length; n++) {
        q = p.rope[n]; var x0 = x + q[0], y0 = y + q[1], x1 = X + q[2], y1 = g - q[3], z = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (u = 0; u <= z; u++) c.fillRect(Math.round(x0 + (x1 - x0) * u / z), Math.round(y0 + (y1 - y0) * u / z), 1, 1);
      }
    }
    if (p.cut) { c.save(); c.beginPath(); c.rect(X + p.cut[0], y - 40, p.cut[1] - p.cut[0], h + 50); c.clip(); mapPartPut(c, p.clip, f, x, y, a[2]); c.restore(); }
    else mapPartPut(c, p.clip, f, x, y, a[2]);
  }
}
