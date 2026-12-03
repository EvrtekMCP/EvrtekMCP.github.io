// DEGEN DRIFT: the PROVING GROUNDS' ground plan (12-02, Evrtek after 1.2.4: "a 'proving grounds' more open playground
// area to test out the car ... obstacles, stuff to drift around, stuff to drift through or under, but mostly just to get
// a better feel for the game"). Pure JS (Node can load it): where everything stands on the lot, the solid things as a
// distance field, a stand-in for a Track that car.js, camera.js and scoring.js read unchanged (PadTrack), and what the
// tyres are on (PadSurface). The lot is flat (y 0 everywhere); x runs east, z north; the car starts heading east.
// Loaded only when the player opens the proving grounds (main.js openProvingGrounds), never with the game.

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------------------------------------------------------------- the plan (metres)
export const LOT = { ax: 380, az: 175, r: 70 };                 // the lot's wall: a rounded rectangle about the origin
export const SPAWN = { x: -40, z: -20, psi: Math.PI / 2 };       // the start box, facing east (+x)
export const RUNWAY = { z: -140, x0: -350, x1: 350, half: 15 };  // the straight for top speed, tyre walls at both ends
export const SKIDPAD = { x: -250, z: -40, r: 34, rings: [18, 27], sweet: [19.5, 25.5] }; // concrete disc, a mast in the middle
export const EIGHT = { a: [-152, -45], b: [-128, -45], r: 12, sweet: [10, 14] };            // two cone circles that touch
export const SLALOMS = [{ z: -65, x0: -30, step: 11, n: 10 }, { z: -100, x0: -30, step: 18, n: 9 }]; // tight and wide
export const CHICANE = [[[150, -72], [170, -72], [180, -84], [200, -84]], [[150, -88], [170, -88], [180, -100], [200, -100]]]; // barrel rows
export const CANOPY = { x: 290, z: -45, w: 50, d: 28, h: 5.0, pillars: [[265, -59], [290, -59], [315, -59], [265, -31], [290, -31], [315, -31]], pr: 0.38 };
export const RING = { x: 60, z: 95, r: 12, n: 10, br: 0.45, bands: [17, 27], sweet: [19.5, 24.5] }; // neon bollards to drift round
export const ARCHES = { at: [[150, 75], [195, 115], [240, 75], [285, 115]], span: 11, h: 5.4, pr: 0.35 }; // gates to drift through
// the handling loop: a closed lane with corners of different radii (hairpin 14, tight 16, 22, a 30 m left-right, the
// 60 m sweeper), kerbs inside each bend, a tyre wall outside the 30 m bend to lay a flank on (wall kisses)
export const LOOP = { pts: [[-350, 55, 22], [-110, 55, 60], [-90, 155, 14], [-190, 100, 30], [-275, 158, 16]], half: 6 };
// work-light towers out on the lot (x, z, the way their lamps face): the open middle is far from the masts on the walls
export const WORKLIGHTS = [[-95, 10, -2.456], [0, 40, Math.PI], [130, -30, 2.19], [210, 10, 0.117], [-200, 20, -2.447]];

// the things that fall over (proving.js): cones on the slaloms, round the eight's middles, at the slaloms' gates and
// down the canopy's lane; 200 litre drums along the chicane's two rows
export function knockables() {
  const out = [];
  for (const S of SLALOMS) {
    for (let k = 0; k < S.n; k++) out.push({ kind: 'cone', x: S.x0 + k * S.step, z: S.z });
    for (const x of [S.x0 - 12, S.x0 + S.step * (S.n - 1) + 12]) for (const sd of [-1, 1]) out.push({ kind: 'cone', x, z: S.z + sd * 4.6 });
  }
  for (const c of [EIGHT.a, EIGHT.b]) { out.push({ kind: 'cone', x: c[0], z: c[1] }); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; out.push({ kind: 'cone', x: c[0] + Math.cos(a) * 2.5, z: c[1] + Math.sin(a) * 2.5 }); } }
  for (let k = 0; k < 5; k++) out.push({ kind: 'cone', x: CANOPY.x - 20 + k * 10, z: CANOPY.z });
  for (const row of CHICANE) for (let k = 0; k + 1 < row.length; k++) {
    const [ax, az] = row[k], [bx, bz] = row[k + 1], n = Math.round(Math.hypot(bx - ax, bz - az) / 3.3);
    for (let i = k ? 1 : 0; i <= n; i++) out.push({ kind: 'drum', x: ax + (bx - ax) * i / n, z: az + (bz - az) * i / n });
  }
  return out;
}

// ---------------------------------------------------------------- the loop, sampled
// fillets: each corner a circular arc of its radius between straight runs; samples every ~1.5 m with heading and the
// inside side of the bend (0 on a straight), so the world can paint it and the surface can hear its kerbs
function fillets(L) {
  const P = L.pts, n = P.length, out = [];
  for (let k = 0; k < n; k++) {
    const p = P[k], a = P[(k + n - 1) % n], b = P[(k + 1) % n];
    let ix = p[0] - a[0], iz = p[1] - a[1], il = Math.hypot(ix, iz); ix /= il; iz /= il;
    let ox = b[0] - p[0], oz = b[1] - p[1], ol = Math.hypot(ox, oz); ox /= ol; oz /= ol;
    const R = p[2], th = Math.acos(clamp(ix * ox + iz * oz, -1, 1)), t = R * Math.tan(th / 2);
    // left of a direction (dx, dz) is (dz, -dx) (car.js: forward (sin, cos), left (cos, -sin)); the centre is on the side the road turns to
    const lx = iz, lz = -ix, side = Math.sign(ox * lx + oz * lz) || 1, cx = p[0] - ix * t + lx * side * R, cz = p[1] - iz * t + lz * side * R;
    out.push({ t1: [p[0] - ix * t, p[1] - iz * t], t2: [p[0] + ox * t, p[1] + oz * t], c: [cx, cz], R, side, th });
  }
  return out;
}
export function loopSamples(L = LOOP, ds = 1.5) {
  const F = fillets(L), S = [];
  const push = (x, z, hx, hz, side, arcT) => S.push({ x, z, hx, hz, side, arcT });
  for (let k = 0; k < F.length; k++) {
    const f = F[k], g = F[(k + 1) % F.length];
    // the arc from t1 to t2 about c
    const a0 = Math.atan2(f.t1[1] - f.c[1], f.t1[0] - f.c[0]), a1 = Math.atan2(f.t2[1] - f.c[1], f.t2[0] - f.c[0]);
    let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const m = Math.max(2, Math.ceil(Math.abs(da) * f.R / ds));
    for (let i = 0; i < m; i++) {
      const u = i / m, an = a0 + da * u, x = f.c[0] + Math.cos(an) * f.R, z = f.c[1] + Math.sin(an) * f.R;
      const sg = Math.sign(da), hx = -Math.sin(an) * sg, hz = Math.cos(an) * sg; // the heading along the arc
      push(x, z, hx, hz, f.side, u);
    }
    // the straight from this corner's t2 to the next one's t1
    const dx = g.t1[0] - f.t2[0], dz = g.t1[1] - f.t2[1], len = Math.hypot(dx, dz), m2 = Math.max(1, Math.ceil(len / ds));
    for (let i = 0; i < m2; i++) push(f.t2[0] + dx * i / m2, f.t2[1] + dz * i / m2, dx / len, dz / len, 0, -1);
  }
  return S;
}
export const LOOP_S = loopSamples();
const LOOP_BOX = LOOP_S.reduce((b, s) => [Math.min(b[0], s.x), Math.min(b[1], s.z), Math.max(b[2], s.x), Math.max(b[3], s.z)], [1e9, 1e9, -1e9, -1e9]);
// the loop's tyre wall: outside the 30 m bend (corner 3), 3 m past the lane's edge, as a few straight runs (capsules)
const TYRE_WALL = (() => {
  const f = fillets(LOOP)[3], out = [], R = f.R + LOOP.half + 3.4, a0 = Math.atan2(f.t1[1] - f.c[1], f.t1[0] - f.c[0]), a1 = Math.atan2(f.t2[1] - f.c[1], f.t2[0] - f.c[0]);
  let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  const N = 6; for (let i = 0; i <= N; i++) { const an = a0 + da * (0.1 + 0.8 * i / N); out.push([f.c[0] + Math.cos(an) * R, f.c[1] + Math.sin(an) * R]); }
  return out;
})();
export const TYRE_WALL_PTS = TYRE_WALL;

// ---------------------------------------------------------------- the solid things
// circles { x, z, r } and capsules (a run of tyres) { ax, az, bx, bz, r }; cones and barrels are not here: they fall over
// (proving.js), everything here stands
export const SOLIDS = [];
{
  const c = (x, z, r, what) => SOLIDS.push({ x, z, r, what }), s = (ax, az, bx, bz, r, what) => SOLIDS.push({ ax, az, bx, bz, r, what, seg: true });
  c(SKIDPAD.x, SKIDPAD.z, 2.6, 'skidpad mast'); // the mast and its ring of tyre stacks
  for (const [x, z] of CANOPY.pillars) c(x, z, CANOPY.pr, 'canopy pillar');
  for (let k = 0; k < RING.n; k++) { const a = k / RING.n * Math.PI * 2; c(RING.x + Math.cos(a) * RING.r, RING.z + Math.sin(a) * RING.r, RING.br, 'ring bollard'); }
  c(RING.x, RING.z, 0.6, 'ring mast');
  for (const [x, z] of WORKLIGHTS) c(x, z, 1.3, 'work light');
  for (const [x, z] of ARCHES.at) for (const sd of [-1, 1]) c(x, z + sd * ARCHES.span / 2, ARCHES.pr, 'arch post');
  for (const sx of [-1, 1]) s(sx * 358, RUNWAY.z - 10, sx * 358, RUNWAY.z + 10, 0.42, 'runway tyre wall');
  for (let k = 0; k + 1 < TYRE_WALL.length; k++) s(TYRE_WALL[k][0], TYRE_WALL[k][1], TYRE_WALL[k + 1][0], TYRE_WALL[k + 1][1], 0.42, 'loop tyre wall');
}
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

// ---------------------------------------------------------------- places on the plan
// the runway's calm band: car.js handles the road between drift zones calmly (between()); here that is the runway, so a
// top-speed run feels like the straights. q.s is 0 on the lot (one drift zone everywhere) and below 0 on the runway,
// -15 per metre in from its band's edge (calm in full 4 m in)
export function calmS(x, z) {
  const d = Math.min(20 - Math.abs(z - RUNWAY.z), 358 - Math.abs(x));
  return d > 0 ? -15 * d : 0;
}
// the sweet spots: the skid pad's band, the ring's band, round either circle of the eight
export function sweetAt(x, z) {
  const r1 = Math.hypot(x - SKIDPAD.x, z - SKIDPAD.z); if (r1 >= SKIDPAD.sweet[0] && r1 <= SKIDPAD.sweet[1]) return true;
  const r2 = Math.hypot(x - RING.x, z - RING.z); if (r2 >= RING.sweet[0] && r2 <= RING.sweet[1]) return true;
  for (const c of [EIGHT.a, EIGHT.b]) { const r = Math.hypot(x - c[0], z - c[1]); if (r >= EIGHT.sweet[0] && r <= EIGHT.sweet[1]) return true; }
  return false;
}
export function underCanopy(x, z) { return Math.abs(x - CANOPY.x) < CANOPY.w / 2 && Math.abs(z - CANOPY.z) < CANOPY.d / 2; }
// the loop sample nearest (x, z) and the signed offset across the lane (+ left of the way round)
const LQ = { i: 0, lat: 0, d: 1e9 };
export function loopAt(x, z, out = LQ) {
  if (x < LOOP_BOX[0] - 12 || x > LOOP_BOX[2] + 12 || z < LOOP_BOX[1] - 12 || z > LOOP_BOX[3] + 12) { out.i = 0; out.lat = 1e9; out.d = 1e9; return out; } // (far from it: nothing to scan)
  let bi = 0, bd = Infinity;
  for (let i = 0; i < LOOP_S.length; i++) { const s = LOOP_S[i], d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  const s = LOOP_S[bi]; out.i = bi; out.lat = (x - s.x) * s.hz - (z - s.z) * s.hx; out.d = Math.sqrt(bd);
  return out;
}

// ---------------------------------------------------------------- a Track for the lot
// car.js finds its walls through closest(x, z).lat against halfAt() + 0.55 along the normal (tz, -tx) of the slot it
// returns; this answers with the nearest solid as that "wall": a ring of slots, each holding one look-up's normal, so a
// slot stays good while the car and the camera use it. The car's own look-up (car.js locate, at its exact place) is
// measured with its box (gapTo), so walls() pushes it out by exactly how far the box is into the solid; any other
// look-up (the box's corners in contactAt, the camera) gets the plain distance (the camera stays 0.35 m off a solid).
// s is the calm field (calmS); the one drift zone covers the lot (s >= 0) and its line follows the car, 0 off its
// middle in a sweet spot and 4 m off it elsewhere, so the HUD shows IN THE ZONE anywhere and SWEET SPOT in the bands.
const H = 500, SLOTS = 256;
export const ZONE = { id: 0, s0: 0, s1: 1e9, len: 1e9, side: 1, apexT: 0.5, peak: 0, hairpin: false, zoneHalf: 1e6, sweetHalf: 1, edgeGap: 0 };
export class PadTrack {
  constructor(course) {
    this.course = course; this.n = SLOTS; this.step = 1; this.length = 1e9;
    for (const k of ['x', 'y', 'z', 'tx', 'tz', 'psi', 'grade', 'laneOff', 'curvSmooth']) this[k] = new Float32Array(SLOTS);
    this.half = new Float32Array(SLOTS).fill(H); this.laneHalf = new Float32Array(SLOTS).fill(H); this.kind = new Uint8Array(SLOTS);
    this.x[0] = SPAWN.x; this.z[0] = SPAWN.z; this.tz.fill(1);
    this.zones = [ZONE]; this.cameras = [];
    this.q = { i: 0, f: 0, s: 0, lat: 0, d2: 0 }; this.k = 0; this.car = null; this.carSweet = false;
    this.hit = null; // the solid the car's box last met (what), for the tests
  }
  wrapS(s) { return s; }
  ds(a, b) { return b - a; }
  heightAt() { return 0; }
  halfAt() { return H; }
  point(s, lat, out = [0, 0, 0]) { const sp = Math.sin(SPAWN.psi), cp = Math.cos(SPAWN.psi); out[0] = SPAWN.x + sp * s + cp * lat; out[1] = 0; out[2] = SPAWN.z + cp * s - sp * lat; return out; }
  headingAt() { return SPAWN.psi; }
  zoneAt(s) { return s >= 0 ? ZONE : null; }
  zoneT(zn, s) { return s >= 0 ? 0.5 : -1; }
  zoneLine() { return (this.car ? this.car.lat : 0) - (this.carSweet ? 0 : 4); }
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
      this.carSweet = sweetAt(x, z); this.hit = gap < 0.05 ? what : null;
    } else {
      const d = sdf(x, z, N); nx = N.x; nz = N.z;
      this.tz[k] = nx; this.tx[k] = -nz; this.psi[k] = Math.atan2(this.tx[k], this.tz[k]);
      lat = H + 1.75 - d;
    }
    this.x[k] = x; this.z[k] = z;
    q.i = k; q.f = 0; q.s = calmS(x, z); q.lat = lat; q.d2 = 0;
    return q;
  }
}

// ---------------------------------------------------------------- what the tyres are on
// all asphalt and concrete at full grip; the loop's kerbs (inside each bend, 10% to 90% of the arc) rumble; the canopy
// is a 'bridge' to the sound (its roof slaps back); the lot's wall is the only near wall (acoustics); the painted
// lines squeak under a sliding tyre (paint)
const KERB_IN = LOOP.half - 0.1, KERB_OUT = LOOP.half + 1.0, W = [0, 0, 0];
export class PadSurface {
  constructor() { this.grip = 1; }
  kerbAt(x, z) { const L = loopAt(x, z), s = LOOP_S[L.i]; if (!s.side || s.arcT < 0.1 || s.arcT > 0.9) return false; const a = L.lat * s.side; return a >= KERB_IN && a <= KERB_OUT; }
  under(car) {
    this.grip = 1;
    for (const w of [2, 3]) { car.wheelPos(w, W); if (this.kerbAt(W[0], W[2])) return 'kerb'; }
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
// the painted lines a tyre can cross (as padworld.js paints them, near enough): the runway's edges, centre dashes and
// threshold keys, the rings, the loop's edge lines
export function paintAt(x, z) {
  const R = RUNWAY, rz = z - R.z;
  if (x > R.x0 && x < R.x1) {
    if (Math.abs(Math.abs(rz) - (R.half - 0.4)) < 0.2) return true;
    if (Math.abs(rz) < 0.2 && ((x - R.x0) % 30) < 15) return true;
    const ar = Math.abs(rz); if (ar > 1.2 && ar < 12.6 && (x - R.x0 < 14 || R.x1 - x < 14) && ((ar - 1.2) % 2.4) < 1.2) return true;
  }
  const ring = (cx, cz, r, w) => Math.abs(Math.hypot(x - cx, z - cz) - r) < w;
  for (const r of SKIDPAD.rings) if (ring(SKIDPAD.x, SKIDPAD.z, r, 0.15)) return true;
  for (const r of RING.bands) if (ring(RING.x, RING.z, r, 0.15)) return true;
  for (const c of [EIGHT.a, EIGHT.b]) for (const r of EIGHT.sweet) if (ring(c[0], c[1], r, 0.12)) return true;
  const L = loopAt(x, z); if (L.d < LOOP.half + 1 && Math.abs(Math.abs(L.lat) - (LOOP.half - 0.25)) < 0.15) return true;
  return false;
}
