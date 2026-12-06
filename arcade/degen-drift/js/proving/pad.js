// DEGEN DRIFT: the PROVING GROUNDS' ground plan (12-02, Evrtek after 1.2.4: "a 'proving grounds' more open playground
// area to test out the car ... obstacles, stuff to drift around, stuff to drift through or under, but mostly just to get
// a better feel for the game"). Pure JS (Node can load it): where everything stands on the lot, the solid things as a
// distance field, a stand-in for a Track that car.js, camera.js and scoring.js read unchanged (PadTrack), and what the
// tyres are on (PadSurface). The lot is flat (y 0 everywhere); x runs east, z north; the car starts heading east.
// Loaded only when the player opens the proving grounds (main.js openProvingGrounds), never with the game.
// 12-03, Evrtek after 1.2.5: "The proving area feels bad. It doesn't feel at all like the games drifts. Why is that?" and
// "The proving grounds are also too stark and too large. It should be more of an area to learn to feel the drifts. There
// should be points areas showing the curves. This area is supposed to feel like a tutorial area so some arrows could
// guide you to the first and second drift tests. The tutorial mode could be a toggle." Measured (tools/provingfeel.mjs):
// the lot was one drift zone everywhere, so driving across it had a zone's handling and never the road's (3.8 times the
// drift starts a km and 6 times the metres sideways of a course's straights), and its features were drifted far slower
// than a course's corners (the eight at 36 km/h, the loop's hairpin at 39: under the 40 the score pays from; the skid pad
// and the ring at about 50, against 57 to 96 on the courses). So the lot is now smaller (400 x 280 m, was 760 x 350) and
// laid out as seven drift tests in an order, each a drift zone painted as the courses paint theirs (the band, the sweet
// spot, the line to follow), sized to the courses' drift speeds (50 to 80 km/h), and the open lot between them is road:
// car.js reads it as a course's road (the calm, the steadiness and the straightaways).

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- the plan (metres)
export const LOT = { ax: 200, az: 140, r: 45 };                  // the lot's wall: a rounded rectangle about the origin
export const SPAWN = { x: -160, z: -100, psi: Math.PI / 2 };     // the start box, facing east (+x), at the run-up's head
export const RUNUP = { z: -100, x0: -178, x1: -14, half: 7 };    // the run-up: a straight to test 1 (the straightaway's feel)
export const ZONE_HALF = 4, SWEET_HALF = 1.5, FOOT = 10;         // each test's band and sweet spot about its line (a course's: 3 and 1.15); its ground 10 m about the line

// the drift lines: arcs { c, R, a0, da } (angles from +x toward +z; the car goes from a0 through da) and polylines { pts }
const arc = (cx, cz, R, a0, da) => ({ c: [cx, cz], R, a0: a0 * D2R, da: da * D2R });
const weave = (x, z0, z1, amp, step, zc) => { const pts = []; for (let z = z0; z >= z1 - 1e-6; z -= 1) pts.push([x + amp * Math.cos(Math.PI * (z - zc) / step), z]); return { pts }; };
// 1 the sweeper: one long easy curve (180 degrees on a 45 m radius, about 70 km/h)
// 2 the switchback: two 32 m curves, one each way, each its own zone (a link between them)
// 3 the skid pad: a 32 m circle on a concrete disc, round and round
// 4 the figure eight: two 24 m circles that touch, one each way
// 5 the gates: a 34 m half circle through four arches
// 6 the canopy: a 60 m curve under a roof
// 7 the slalom: a weave through five cones, 18 m apart
export const SKIDPAD = { x: -150, z: 78, R: 32, disc: 40 };
export const EIGHT = { a: [-50, 80], b: [-2, 80], R: 24 };
export const GATES = { c: [125, 68], R: 34, at: [157.5, 112.5, 67.5, 22.5], span: 11, h: 5.4, pr: 0.35 };
export const CANOPY = { x: 157, z: 20, w: 30, d: 54, h: 5.0, pr: 0.38, pillars: [[142.5, -5], [142.5, 20], [142.5, 45], [171.5, -5], [171.5, 20], [171.5, 45]] };
export const SLALOM = { x: 150, cones: [-32, -50, -68, -86, -104], amp: 4.5, step: 18 };
export const ZONE_DEFS = [
  { name: 'sweeper', test: 1, segs: [arc(-5, -55, 45, -90, 180)] },
  { name: 'switchback 1', test: 2, segs: [arc(-45, 22, 32, -90, -70)] },
  { name: 'switchback 2', test: 2, segs: [arc(-105.14, 0.111, 32, 20, 70)] },
  { name: 'skid pad', test: 3, segs: [arc(SKIDPAD.x, SKIDPAD.z, SKIDPAD.R, -90, -360)], disc: [SKIDPAD.x, SKIDPAD.z, SKIDPAD.R + FOOT] },
  { name: 'figure eight', test: 4, segs: [arc(...EIGHT.a, EIGHT.R, -90, 360), arc(...EIGHT.b, EIGHT.R, 180, -360)], disc: [...EIGHT.a, EIGHT.R + FOOT, ...EIGHT.b] },
  { name: 'gates', test: 5, segs: [arc(...GATES.c, GATES.R, 180, -180)] },
  { name: 'canopy', test: 6, segs: [arc(100, 20, 60, 25, -50)] },
  { name: 'slalom', test: 7, segs: [weave(SLALOM.x, -20, -116, SLALOM.amp, SLALOM.step, SLALOM.cones[0])] },
];
// the tests in their order: their zones, the drift (metres, in the band, scored) each zone asks before the test is done,
// where the guide's arrows bring the car in (entry) and where they leave from (exit)
const segAt = (s, end) => { if (s.pts) { const p = s.pts[end ? s.pts.length - 1 : 0], q = s.pts[end ? s.pts.length - 2 : 1]; const dx = end ? p[0] - q[0] : q[0] - p[0], dz = end ? p[1] - q[1] : q[1] - p[1], l = Math.hypot(dx, dz); return { x: p[0], z: p[1], psi: Math.atan2(dx / l, dz / l) }; }
  const a = s.a0 + (end ? s.da : 0), sg = Math.sign(s.da), x = s.c[0] + Math.cos(a) * s.R, z = s.c[1] + Math.sin(a) * s.R; return { x, z, psi: Math.atan2(-Math.sin(a) * sg, Math.cos(a) * sg) }; };
export const TESTS = [[0], [1, 2], [3], [4], [5], [6], [7]].map((zones, k) => {
  const first = ZONE_DEFS[zones[0]].segs[0], lastZ = ZONE_DEFS[zones[zones.length - 1]], last = lastZ.segs[lastZ.segs.length - 1];
  return { n: k + 1, name: ZONE_DEFS[zones[0]].name.replace(/ \d$/, ''), zones, need: [70, 20, 110, 110, 55, 28, 45][k], entry: segAt(first, false), exit: segAt(last, true) };
});
// the guide: one leg of arrows into each test, from the start box or the last test's exit (through these points)
export const LEGS = [
  [[-150, -100], [-16, -100]],
  [[-10, -10], [-39, -10]],
  [[-110, 32.5], [-121, 37.5], [-131, 42.5]],
  [[-111, 70], [-95, 62], [-78, 57], [-66, 55]],
  [[30, 76], [58, 52], [80, 45], [87, 52]],
  [[158.6, 62], [156.4, 52]],
  [[153.4, -10.5], [150.6, -14.5]],
];
export function legSamples(leg, ds = 1) {
  // a Catmull-Rom curve through the points, sampled every ds m, with its heading
  const P = [leg[0], ...leg, leg[leg.length - 1]], out = [];
  for (let i = 1; i + 2 < P.length + 0; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2, n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / ds));
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
  }
  out.push(leg[leg.length - 1]);
  return out.map((p, i) => { const q = out[Math.min(out.length - 1, i + 1)], r = out[Math.max(0, i - 1)], dx = q[0] - r[0], dz = q[1] - r[1], l = Math.hypot(dx, dz) || 1; return { x: p[0], z: p[1], hx: dx / l, hz: dz / l }; });
}

// a drift line, sampled every ds m: the point, the heading, the side the bend turns to (+1 left, -1 right, 0 straight)
export function lineSamples(zd, ds = 1) {
  const out = [];
  for (const s of zd.segs) {
    if (s.pts) { for (let i = 0; i < s.pts.length; i++) { const p = s.pts[i], q = s.pts[Math.min(s.pts.length - 1, i + 1)], r = s.pts[Math.max(0, i - 1)], dx = q[0] - r[0], dz = q[1] - r[1], l = Math.hypot(dx, dz) || 1; out.push({ x: p[0], z: p[1], hx: dx / l, hz: dz / l, side: 0, seg: s }); } continue; }
    const n = Math.max(8, Math.ceil(Math.abs(s.da) * s.R / ds)), sg = Math.sign(s.da);
    for (let i = 0; i <= n; i++) { const a = s.a0 + s.da * i / n; out.push({ x: s.c[0] + Math.cos(a) * s.R, z: s.c[1] + Math.sin(a) * s.R, hx: -Math.sin(a) * sg, hz: Math.cos(a) * sg, side: -sg, seg: s, u: i / n }); }
  }
  return out;
}
// the signed offset of (x, z) from a drift line (+ left of the way the car goes; car.js: left of (sin, cos) is (cos, -sin))
function segOff(s, x, z) {
  if (s.pts) {
    let best = Infinity, off = 0;
    for (let i = 0; i + 1 < s.pts.length; i++) {
      const [ax, az] = s.pts[i], [bx, bz] = s.pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1);
      const px = x - ax - dx * t, pz = z - az - dz * t, d = Math.hypot(px, pz);
      if (d < best) { best = d; off = (px * dz - pz * dx) >= 0 ? d : -d; }
    }
    return off;
  }
  const sg = Math.sign(s.da) || 1, sweep = Math.abs(s.da), r = Math.hypot(x - s.c[0], z - s.c[1]);
  let u = (Math.atan2(z - s.c[1], x - s.c[0]) - s.a0) * sg; u -= Math.floor(u / (2 * Math.PI)) * 2 * Math.PI;
  if (sweep >= 2 * Math.PI - 1e-6 || u <= sweep) return sg > 0 ? r - s.R : s.R - r; // (going round with the angle the outside is on the left)
  const e0 = segAt(s, false), e1 = segAt(s, true), d0 = Math.hypot(x - e0.x, z - e0.z), d1 = Math.hypot(x - e1.x, z - e1.z), e = d0 < d1 ? e0 : e1, d = Math.min(d0, d1);
  return ((x - e.x) * Math.cos(e.psi) - (z - e.z) * Math.sin(e.psi)) >= 0 ? d : -d;
}
export function lineOff(zd, x, z) { let best = Infinity; for (const s of zd.segs) { const o = segOff(s, x, z); if (Math.abs(o) < Math.abs(best)) best = o; } return best; }
// each zone's ground: within FOOT of its line (the skid pad and the eight: the whole disc of each circle); negative inside
export function footD(zd, x, z) {
  if (zd.disc) { const D = zd.disc; let d = Math.hypot(x - D[0], z - D[1]) - D[2]; if (D.length > 3) d = Math.min(d, Math.hypot(x - D[3], z - D[4]) - D[2]); return d; }
  return Math.abs(lineOff(zd, x, z)) - FOOT;
}
for (const zd of ZONE_DEFS) { // (its line's box: a quick lower bound on the distance to it)
  const S = lineSamples(zd, 2); zd.box = S.reduce((b, p) => [Math.min(b[0], p.x), Math.min(b[1], p.z), Math.max(b[2], p.x), Math.max(b[3], p.z)], [1e9, 1e9, -1e9, -1e9]);
  zd.len = S.reduce((a, p, i) => a + (i ? Math.hypot(p.x - S[i - 1].x, p.z - S[i - 1].z) : 0), 0);
}
const boxDist = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));

// the curbs: red and white blocks inside each bend of tests 1, 2 and 5 (10% to 90% of the bend), 2 to 3.1 m past the band
export const KERBS = [0, 1, 2, 5].map((k) => { const s = ZONE_DEFS[k].segs[0], r1 = s.R - ZONE_HALF - 2, r0 = r1 - 1.1; return { c: s.c, r0, r1, a0: s.a0 + s.da * 0.1, da: s.da * 0.8 }; });
export function kerbAt(x, z) {
  for (const K of KERBS) {
    const r = Math.hypot(x - K.c[0], z - K.c[1]); if (r < K.r0 || r > K.r1) continue;
    const sg = Math.sign(K.da); let u = (Math.atan2(z - K.c[1], x - K.c[0]) - K.a0) * sg; u -= Math.floor(u / (2 * Math.PI)) * 2 * Math.PI;
    if (u <= Math.abs(K.da)) return true;
  }
  return false;
}
// the tyre wall outside the sweeper's middle (a flank to lay on: wall kisses), TYRE_OUT m past the band
// (12-03, after the new-player review: the first test wide and forgiving, the tip's handbrake and steer met a course's
// wall within 1.5 s: 9 m was a course's road; tools/test/proving.mjs times a beginner's yank to the first knock)
export const TYRE_OUT = 16;
export const TYRE_WALL_PTS = (() => { const s = ZONE_DEFS[0].segs[0], R = s.R + ZONE_HALF + TYRE_OUT, out = []; for (let i = 0; i <= 6; i++) { const a = (-20 + 60 * i / 6) * D2R; /* (12-03: from -20 deg, clear of the run-up's line past the sweeper's way in) */ out.push([s.c[0] + Math.cos(a) * R, s.c[1] + Math.sin(a) * R]); } return out; })();
// light: work-light towers at the lot's edges (x, z, the way their lamps face: into the lot), lamp posts along the run-up
// and round the skid pad and the eight
const face = (x, z) => Math.atan2(-x, -z);
export const WORKLIGHTS = [[-190, -40], [-95, 128], [60, 128], [192, -60], [60, -130], [-95, -128]].map(([x, z]) => [x, z, face(x, z)]);
export const LAMPPOSTS = [
  ...[-170, -135, -100, -65].flatMap((x) => [[x, RUNUP.z - RUNUP.half - 20], [x, RUNUP.z + RUNUP.half + 20]]), // (12-03: 27 m out, room to spin)
  ...[45, 135, 225, 315].map((a) => [SKIDPAD.x + Math.cos(a * D2R) * (SKIDPAD.disc + 4), SKIDPAD.z + Math.sin(a * D2R) * (SKIDPAD.disc + 4)]),
  [-26, 120], [-26, 40],
];

// the things that fall over (proving.js): the slalom's cones, cones on the sweeper's apex, the eight's middles; drums
// beside the canopy's lane
export function knockables() {
  const out = [];
  for (const z of SLALOM.cones) out.push({ kind: 'cone', x: SLALOM.x, z });
  { const s = ZONE_DEFS[0].segs[0]; for (let a = -45; a <= 45; a += 15) out.push({ kind: 'cone', x: s.c[0] + Math.cos(a * D2R) * (s.R - 8.6), z: s.c[1] + Math.sin(a * D2R) * (s.R - 8.6) }); }
  for (const c of [EIGHT.a, EIGHT.b]) { out.push({ kind: 'cone', x: c[0], z: c[1] }); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; out.push({ kind: 'cone', x: c[0] + Math.cos(a) * 2.5, z: c[1] + Math.sin(a) * 2.5 }); } }
  for (const z of [4, 11, 29, 36]) out.push({ kind: 'drum', x: 167.6, z });
  for (const z of [4, 11, 29, 36]) out.push({ kind: 'drum', x: 146.6, z });
  return out;
}

// ---------------------------------------------------------------- the solid things
// circles { x, z, r } and capsules (a run of tyres) { ax, az, bx, bz, r }; cones and drums are not here: they fall over
// (proving.js), everything here stands
export const SOLIDS = [];
{
  const c = (x, z, r, what) => SOLIDS.push({ x, z, r, what }), s = (ax, az, bx, bz, r, what) => SOLIDS.push({ ax, az, bx, bz, r, what, seg: true });
  c(SKIDPAD.x, SKIDPAD.z, 2.6, 'skidpad mast'); // the mast and its ring of tyre stacks
  for (const [x, z] of CANOPY.pillars) c(x, z, CANOPY.pr, 'canopy pillar');
  for (const g of gateAt()) for (const sd of [-1, 1]) c(g.x + g.nx * sd * GATES.span / 2, g.z + g.nz * sd * GATES.span / 2, GATES.pr, 'gate post');
  for (const [x, z] of WORKLIGHTS) c(x, z, 1.3, 'work light');
  for (const [x, z] of LAMPPOSTS) c(x, z, 0.16, 'lamp post');
  for (let k = 0; k + 1 < TYRE_WALL_PTS.length; k++) s(TYRE_WALL_PTS[k][0], TYRE_WALL_PTS[k][1], TYRE_WALL_PTS[k + 1][0], TYRE_WALL_PTS[k + 1][1], 0.42, 'tyre wall');
}
// the gates: where each arch stands on the gates' line and which way is across it (its posts either side)
export function gateAt() { return GATES.at.map((a) => { const r = a * D2R, nx = Math.cos(r), nz = Math.sin(r); return { x: GATES.c[0] + nx * GATES.R, z: GATES.c[1] + nz * GATES.R, nx, nz }; }); }

// a coarse grid of which solids are near (each listed in every cell within 8 m of it)
const CELL = 16, NEAR = 8, GRID = new Map();
const gkey = (i, k) => i * 4099 + k;
for (const o of SOLIDS) {
  const x0 = o.seg ? Math.min(o.ax, o.bx) : o.x, x1 = o.seg ? Math.max(o.ax, o.bx) : o.x, z0 = o.seg ? Math.min(o.az, o.bz) : o.z, z1 = o.seg ? Math.max(o.az, o.bz) : o.z, m = o.r + NEAR;
  for (let i = Math.floor((x0 - m) / CELL); i <= Math.floor((x1 + m) / CELL); i++) for (let k = Math.floor((z0 - m) / CELL); k <= Math.floor((z1 + m) / CELL); k++) { const key = gkey(i, k); if (!GRID.has(key)) GRID.set(key, []); GRID.get(key).push(o); }
}
const EMPTY = [];
const nearSolids = (x, z) => GRID.get(gkey(Math.floor(x / CELL), Math.floor(z / CELL))) || EMPTY;

// the lot's wall: signed distance inside it (positive in the lot) and its outward normal (into the wall) in N
const N = { x: 0, z: 0 };
export function lotDist(x, z, out = N) {
  const A = LOT, qx = Math.abs(x) - (A.ax - A.r), qz = Math.abs(z) - (A.az - A.r), sx = x < 0 ? -1 : 1, sz = z < 0 ? -1 : 1;
  if (qx > 0 && qz > 0) { const l = Math.hypot(qx, qz); out.x = sx * qx / l; out.z = sz * qz / l; return A.r - l; }
  if (qx > qz) { out.x = sx; out.z = 0; } else { out.x = 0; out.z = sz; }
  return A.r - Math.max(qx, qz);
}
// the nearest point of a capsule's run to (x, z): its parameter
const segT = (o, x, z) => { const dx = o.bx - o.ax, dz = o.bz - o.az; return clamp(((x - o.ax) * dx + (z - o.az) * dz) / (dx * dx + dz * dz), 0, 1); };
// distance from (x, z) to the nearest solid or the wall (positive outside them), its normal into that solid in out
export function sdf(x, z, out = N) {
  let d = lotDist(x, z, out);
  for (const o of nearSolids(x, z)) {
    let cx = o.x, cz = o.z;
    if (o.seg) { const t = segT(o, x, z); cx = o.ax + (o.bx - o.ax) * t; cz = o.az + (o.bz - o.az) * t; }
    const dx = cx - x, dz = cz - z, l = Math.hypot(dx, dz) || 1e-6, e = l - o.r;
    if (e < d) { d = e; out.x = dx / l; out.z = dz / l; }
  }
  return d;
}


// ---------------------------------------------------------------- the car's box against a solid
// the car's footprint is its box (car.T.car halfLength x halfWidth, as car.js walls() uses). gapTo: how far the box
// stands off a circle (negative: into it) and the normal from the box into it (written to G)
const G = { gap: 0, x: 0, z: 0 };
function boxSd(u, v, hl, hw) { const qx = Math.abs(u) - hl, qz = Math.abs(v) - hw; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0); }
export function gapTo(x, z, psi, hl, hw, cx, cz, r, out = G) {
  const sp = Math.sin(psi), cp = Math.cos(psi), dx = cx - x, dz = cz - z, u = dx * sp + dz * cp, v = dx * cp - dz * sp;
  const qu = Math.abs(u) - hl, qv = Math.abs(v) - hw;
  if (qu > 0 || qv > 0) { // outside the box: from its nearest point
    const eu = u - clamp(u, -hl, hl), ev = v - clamp(v, -hw, hw), l = Math.hypot(eu, ev) || 1e-6;
    out.gap = l - r; out.x = (eu * sp + ev * cp) / l; out.z = (eu * cp - ev * sp) / l;
  } else if (qu > qv) { // inside: out the nearer face (the nose or the tail)
    const s = u < 0 ? -1 : 1; out.gap = qu - r; out.x = sp * s; out.z = cp * s;
  } else { const s = v < 0 ? -1 : 1; out.gap = qv - r; out.x = cp * s; out.z = -sp * s; }
  return out;
}
// a capsule: the point of its run nearest the box (the box's signed distance is convex along the run: golden section)
function gapToSeg(x, z, psi, hl, hw, o, out = G) {
  const sp = Math.sin(psi), cp = Math.cos(psi), f = (t) => { const px = o.ax + (o.bx - o.ax) * t - x, pz = o.az + (o.bz - o.az) * t - z; return boxSd(px * sp + pz * cp, px * cp - pz * sp, hl, hw); };
  let a = 0, b = 1; const g = 0.381966;
  let c = a + g * (b - a), d = b - g * (b - a), fc = f(c), fd = f(d);
  for (let i = 0; i < 22; i++) { if (fc < fd) { b = d; d = c; fd = fc; c = a + g * (b - a); fc = f(c); } else { a = c; c = d; fc = fd; d = b - g * (b - a); fd = f(d); } }
  let t = (a + b) / 2; if (f(0) <= f(t)) t = 0; if (f(1) < f(t)) t = 1;
  return gapTo(x, z, psi, hl, hw, o.ax + (o.bx - o.ax) * t, o.az + (o.bz - o.az) * t, o.r, out);
}


// ---------------------------------------------------------------- the drift sections
// the zones the score and car.js read, one a test zone: zone k at s (k + 1) x ZONE_GAP, ZONE_LEN long. Inside a zone's
// ground s is its zone's middle; off them it is before the nearest one's zone by PAD_SCALE x the metres to its ground,
// so car.js's margins (the calm's calmBefore, the steadiness's steadyBefore, the straightaway's stOutBefore + stOutRamp,
// metres of s) are a third as wide here: the zone's own handling from 13 m off a test's ground (23 m off its line), the
// road's all there by 20 m, the straightaway's by 27 m (the run-up, the lot's middle). The straightaways: one before
// each zone, as long as the lot is wide (PadTrack)
export const ZONE_GAP = 1e5, ZONE_LEN = 1000, PAD_SCALE = 3, PAD_FAR = 1000;
export const ZONES = ZONE_DEFS.map((zd, k) => ({ id: k, name: zd.name, test: zd.test, s0: (k + 1) * ZONE_GAP, s1: (k + 1) * ZONE_GAP + ZONE_LEN, len: ZONE_LEN, side: 1, apexT: 0.5, peak: 1 / (zd.segs[0].R || 1e3), hairpin: false, zoneHalf: ZONE_HALF, sweetHalf: SWEET_HALF, edgeGap: 0 }));
// the nearest zone to (x, z) and how far off its ground (negative inside it)
const FQ = { k: 0, d: 0 };
export function featureAt(x, z, out = FQ) {
  let bk = 0, bd = Infinity;
  for (let k = 0; k < ZONE_DEFS.length; k++) { const zd = ZONE_DEFS[k]; if (boxDist(zd.box, x, z) - FOOT >= bd) continue; const d = footD(zd, x, z); if (d < bd) { bd = d; bk = k; } }
  out.k = bk; out.d = bd; return out;
}
export function padS(x, z) { const f = featureAt(x, z), zn = ZONES[f.k]; return f.d <= 0 ? zn.s0 + zn.len / 2 : zn.s0 - PAD_SCALE * f.d; }
export function underCanopy(x, z) { return Math.abs(x - CANOPY.x) < CANOPY.w / 2 && Math.abs(z - CANOPY.z) < CANOPY.d / 2; }

// ---------------------------------------------------------------- a Track for the lot
// car.js finds its walls through closest(x, z).lat against halfAt() + 0.55 along the normal (tz, -tx) of the slot it
// returns; this answers with the nearest solid as that "wall": a ring of slots, each holding one look-up's normal, so a
// slot stays good while the car and the camera use it. The car's own look-up (car.js locate, at its exact place) is
// measured with its box (gapTo), so walls() pushes it out by exactly how far the box is into the solid; any other
// look-up (the box's corners in contactAt, the camera) gets the plain distance (the camera stays 0.35 m off a solid).
// s is the drift sections' field (padS, 12-03: was one zone over the whole lot), worked out for the car's own look-up
// (the others keep the car's); in a zone the score's line is the test's drift line: zoneLine() hands back the car's
// lat less its offset from that line, so the score's band and sweet spot are the painted ones.
const H = 500, SLOTS = 256;
export class PadTrack {
  constructor(course) {
    this.course = course; this.n = SLOTS; this.step = 1; this.length = 1e9;
    for (const k of ['x', 'y', 'z', 'tx', 'tz', 'psi', 'grade', 'laneOff', 'curvSmooth']) this[k] = new Float32Array(SLOTS);
    this.half = new Float32Array(SLOTS).fill(H); this.laneHalf = new Float32Array(SLOTS).fill(H); this.kind = new Uint8Array(SLOTS);
    this.x[0] = SPAWN.x; this.z[0] = SPAWN.z; this.tz.fill(1);
    this.zones = ZONES; this.cameras = [];
    this.straightaways = ZONES.map((zn) => ({ id: zn.id, s0: zn.s0 - PAD_SCALE * PAD_FAR, s1: zn.s0, len: PAD_SCALE * PAD_FAR, from: -1, to: zn.id })); // (12-03: the open lot)
    this.q = { i: 0, f: 0, s: 0, lat: 0, d2: 0 }; this.k = 0; this.car = null; this.carOff = 1e6; this.carS = padS(SPAWN.x, SPAWN.z);
    this.hit = null; // the solid the car's box last met (what), for the tests
  }
  wrapS(s) { return s; }
  ds(a, b) { return b - a; }
  heightAt() { return 0; }
  halfAt() { return H; }
  point(s, lat, out = [0, 0, 0]) { const sp = Math.sin(SPAWN.psi), cp = Math.cos(SPAWN.psi); out[0] = SPAWN.x + sp * s + cp * lat; out[1] = 0; out[2] = SPAWN.z + cp * s - sp * lat; return out; }
  headingAt() { return SPAWN.psi; }
  zoneAt(s) { const zn = ZONES[Math.floor(s / ZONE_GAP) - 1]; return zn && s >= zn.s0 && s <= zn.s1 ? zn : null; }
  zoneT(zn, s) { return s >= zn.s0 && s <= zn.s1 ? 0.5 : -1; }
  zoneLine() { return (this.car ? this.car.lat : 0) - this.carOff; }
  closest(x, z) {
    const k = this.k = (this.k + 1) & (SLOTS - 1), q = this.q, car = this.car;
    let lat, nx, nz;
    if (car && x === car.x && z === car.z) {
      const C = car.T.car, hl = C.halfLength, hw = C.halfWidth, psi = car.psi, sp = Math.sin(psi), cp = Math.cos(psi);
      // the wall: how far the box's farthest point along the wall's normal stands off it
      let d = lotDist(x, z, N); nx = N.x; nz = N.z;
      let gap = d - (hl * Math.abs(sp * nx + cp * nz) + hw * Math.abs(cp * nx - sp * nz)), what = 'wall';
      for (const o of nearSolids(x, z)) {
        const r = o.seg ? gapToSeg(x, z, psi, hl, hw, o) : gapTo(x, z, psi, hl, hw, o.x, o.z, o.r);
        if (r.gap < gap) { gap = r.gap; nx = r.x; nz = r.z; what = o.what; }
      }
      this.tz[k] = nx; this.tx[k] = -nz; this.psi[k] = Math.atan2(this.tx[k], this.tz[k]);
      const rel = psi - this.psi[k], ext = Math.abs(hl * Math.sin(rel)) + Math.abs(hw * Math.cos(rel));
      lat = H + 0.55 - ext - gap;
      this.hit = gap < 0.05 ? what : null;
      const f = featureAt(x, z), zn = ZONES[f.k];
      this.carS = f.d <= 0 ? zn.s0 + zn.len / 2 : zn.s0 - PAD_SCALE * f.d;
      this.carOff = f.d <= 0 ? lineOff(ZONE_DEFS[f.k], x, z) : 1e6;
    } else {
      const d = sdf(x, z, N); nx = N.x; nz = N.z;
      this.tz[k] = nx; this.tx[k] = -nz; this.psi[k] = Math.atan2(this.tx[k], this.tz[k]);
      lat = H + 1.75 - d;
    }
    this.x[k] = x; this.z[k] = z;
    q.i = k; q.f = 0; q.s = this.carS; q.lat = lat; q.d2 = 0;
    return q;
  }
}

// ---------------------------------------------------------------- what the tyres are on
// all asphalt and concrete at full grip; the curbs rumble; the canopy is a 'bridge' to the sound (its roof slaps back);
// the lot's wall is the only near wall (acoustics); the painted lines squeak under a sliding tyre (paint)
const W = [0, 0, 0];
export class PadSurface {
  constructor() { this.grip = 1; }
  kerbAt(x, z) { return kerbAt(x, z); }
  under(car) {
    this.grip = 1;
    for (const w of [2, 3]) { car.wheelPos(w, W); if (kerbAt(W[0], W[2])) return 'kerb'; }
    return 'asphalt';
  }
  space(car) { return underCanopy(car.x, car.z) ? 'bridge' : 'open'; }
  acoustics(car, out = {}) {
    const d = lotDist(car.x, car.z, N), side = N.x * Math.cos(car.psi) - N.z * Math.sin(car.psi), near = clamp(d, 0.3, 40);
    out.wl = side > 0.3 ? near : 40; out.wr = side < -0.3 ? near : 40; out.kind = underCanopy(car.x, car.z) ? 3 : 0;
    return out;
  }
  paint(car) { let on = 0; for (const w of [2, 3]) { car.wheelPos(w, W); if (paintAt(W[0], W[2])) on += 0.5; } return on; }
}
// the painted lines a tyre can cross (as padworld.js paints them, near enough): the run-up's edges, the skid pad's rim
// ticks' ring, the bands' rims (the zones' edges)
export function paintAt(x, z) {
  const R = RUNUP;
  if (x > R.x0 && x < R.x1 && Math.abs(Math.abs(z - R.z) - (R.half - 0.3)) < 0.18) return true;
  const f = featureAt(x, z); if (f.d <= 0) { const o = Math.abs(lineOff(ZONE_DEFS[f.k], x, z)); if (Math.abs(o - ZONE_HALF * 0.9) < 0.25) return true; }
  return false;
}
