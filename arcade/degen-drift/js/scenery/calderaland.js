// DEGEN DRIFT: the caldera rebuilt (ruling 61, the scenery uplift; Evrtek 12-02: "Do the next uplift of the remaining
// areas", after "A mountain range has more unique elements within it. Create more awesomeness."). Medium tier and up,
// World detail Full; the low tier and Classic keep 12-01's caldera exactly (caldera.js). The canyon's recipe with a
// volcano's table: a plan along each lap (stretches a driver can name: the black beach, the village the flow took, the
// cinder field, the road cut through the columns, the burnt forest, the steaming ground, the crater's rim, the glass),
// an island of its own round the road (a coast that follows the lap, sand where the plan says, cliffs of stacked flows
// elsewhere), cinder cones with their craters (some breached, a flow out of the gap), young flows traced downhill over
// the old land (a'a, pahoehoe, a lobe of obsidian; the active ones with a channel of lava down the middle that crusts
// over as it goes), a deep crater with a lake of lava inside the rim. Rock on top of it (calderarock.js), what stands
// there once (calderamarks.js, calderakit.js) and the air (calderaair.js). The materials are calderaart.js; which
// ground lies where is one picture over the whole land (the zone map, painted here once the flows are traced).
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { sstep, fbm, vnoise } from '../world.js?v=1.2.8';
import * as ART from './calderaart.js?v=1.2.8';
import * as Rock from './calderarock.js?v=1.2.8';
import * as Cut from './canyonrock.js?v=1.2.8';
import * as Air from './calderaair.js?v=1.2.8';
import * as Marks from './calderamarks.js?v=1.2.8';
import * as Road from './calderaroad.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import { RAYS } from '../post.js?v=1.2.8';

export const on = (ctx) => !!ctx.full && ctx.tier >= 1;
// (3 is the village's number in the mountain's cut builder: it builds masonry there, so the ruin, which has no cut, has it)
export const BIOME = { flow: 0, coast: 1, cut: 2, ruin: 3, tephra: 4, fumarole: 5, burnt: 6, rim: 7, glass: 8 };
// what each stretch asks of the land beside the road, in metres: [a wall on the stretch's hand, a wall on the other,
// a drop on its hand, a drop on the other]
// (round 2: banks of stacked flow beside the road on the flows and the cinders too, the way the canyon cuts its road)
const STEP = [[4.5, 2.6, 0, 0], [0, 0, 0, 2.2], [9, 7.5, 0, 0], [0, 0, 0, 0], [0, 2.4, 0, 0], [3.4, 0, 0, 4.5], [0, 0, 0, 0], [0, 0, 0, 0], [7, 3.5, 0, 0]];

// ---------------------------------------------------------------- each course's plan
// stretches: [from s, to s, biome, hand: 'in' (toward the middle of the lap), 'out', or +1 the left / -1 the right]
// coast: d (metres from the road's wall to the waterline, the default), at: [from s, to s, d] where it is nearer or
//   further; beach: the stretches whose coast is black sand (the rest is a cliff of stacked flows)
// cones: [s, hand, metres out, { r (its foot's radius), h, breach (the gap's bearing, radians, or none), crater }]
// flows: { from: [s, hand, metres out] or { cone: k }, kind: 'aa' | 'pah' | 'obs', w (half its width), len, hot (the
//   share of it a channel of lava still runs down), bias: [x, z] the way it leans (the land decides the rest) }
// sulphur: [s, hand, metres out, radius]; gorge: the depth of the valley under the bridge (the lava river in it)
// air: the haze's level over the road's lowest point and its thickness; look: what the course changes of the region's
export const PLANS = {
  'cinder-coast': { // the coast: a black beach beside the start, the village a flow took, the lava river into the sea
    seed: 2.3, gorge: 11,
    stretches: [[0, 230, 'coast', 'out'], [230, 500, 'ruin', 'in'], [500, 700, 'tephra', 'out'], [700, 840, 'flow', 'out'], [840, 1060, 'flow', 'in'], [1060, 1330, 'cut', 'out'], [1330, 1700, 'burnt', 'in'], [1700, 2010, 'tephra', 'in'], [2010, 2277, 'coast', 'out']],
    coast: { d: 230, at: [[0, 250, 64], [1990, 2277, 64], [560, 850, 92]] }, beach: [[0, 270], [1980, 2277]],
    cones: [[380, 'in', 105, { r: 78, breach: -1.9 }], [1150, 'out', 165, { r: 118 }], [1860, 'in', 64, { r: 46 }], [1550, 'out', 130, { r: 60, breach: 2.4 }]],
    extra: 2,
    flows: [{ from: { cone: 0 }, kind: 'aa', w: 22, len: 380, hot: 0, bias: [0, -1] }, { from: { cone: 1 }, kind: 'pah', w: 30, len: 420, hot: 0.55, bias: [-0.5, 0.8] }, { from: [1500, 'in', 60], kind: 'pah', w: 18, len: 200, hot: 0, bias: [0.2, -1] }, { from: { cone: 3 }, kind: 'aa', w: 16, len: 260, hot: 0.4, bias: [0.4, 1] }],
    sulphur: [[640, 'in', 40, 14]],
    air: { haze: 7, hazeK: 0.0018 },
    look: { pal: { horizonAway: '#2a1428', skyAmb: '#5a4058', seaDeep: '#04060e' }, sky: { clouds: 0.45, stars: 1.1, moon: [-0.62, 0.3, -0.72], moonSize: 0.034 }, skyFull: { cover: [0.48, 0.74], k: 0.8, rays: 0.24 } },
  },
  'obsidian-steps': { // the glass flow and the column staircase between the hairpins; the observatory on top; the steam plant behind
    seed: 5.7,
    stretches: [[0, 210, 'coast', 'out'], [210, 400, 'tephra', 'out'], [400, 1010, 'glass', 'in'], [1010, 1250, 'rim', 'out'], [1250, 1720, 'fumarole', 'out'], [1720, 2065, 'flow', 'out']],
    coast: { d: 250, at: [[0, 230, 70], [1680, 2065, 150]] }, beach: [[0, 240]],
    cones: [[1480, 'out', 140, { r: 92, breach: 0.6 }], [1880, 'in', 80, { r: 54 }], [260, 'out', 120, { r: 66 }]],
    extra: 2,
    flows: [{ from: [1100, 'out', 70], kind: 'obs', w: 46, len: 170, hot: 0, bias: [0.2, 1] }, { from: [650, 'in', 40], kind: 'obs', w: 30, len: 90, hot: 0, bias: [-1, 0.3] }, { from: { cone: 0 }, kind: 'aa', w: 22, len: 360, hot: 0.35, bias: [1, -0.4] }, { from: [1900, 'out', 50], kind: 'pah', w: 24, len: 240, hot: 0, bias: [0, -1] }],
    sulphur: [[1380, 'out', 46, 26], [1560, 'out', 40, 18]],
    air: { haze: 10, hazeK: 0.0016 },
    look: { pal: { horizonSun: '#ff5a1c', fogSun: '#e85020', sunLight: '#ff8440' }, sunK: 0.78, sky: { clouds: 0.55, stars: 0.5 }, skyFull: { cover: [0.42, 0.68], k: 0.95, lit: '#ff6a2a', rays: 0.3 } },
  },
  'the-furnace': { // the lava tubes, rivers of it in the open, the lake under the bridge, the sulphur field and its blue fire
    seed: 9.1, gorge: 16,
    stretches: [[0, 200, 'flow', 'out'], [200, 460, 'tephra', 'in'], [460, 670, 'fumarole', 'in'], [670, 880, 'tephra', 'out'], [880, 1180, 'flow', 'out'], [1180, 1260, 'flow', 'out'], [1260, 1700, 'fumarole', 'in'], [1700, 1900, 'burnt', 'out'], [1900, 2123, 'coast', 'out']],
    coast: { d: 260, at: [[1880, 2123, 90], [0, 120, 100]] }, beach: [[1880, 2123], [0, 100]],
    cones: [[1010, 'out', 150, { r: 100, breach: 2.2 }], [1480, 'in', 110, { r: 58 }], [560, 'out', 120, { r: 70 }]],
    extra: 2,
    flows: [{ from: { cone: 0 }, kind: 'pah', w: 26, len: 420, hot: 0.85, bias: [0.3, -1] }, { from: [960, 'out', 40], kind: 'aa', w: 18, len: 260, hot: 0.7, bias: [1, 0.3] }, { from: [1100, 'in', 50], kind: 'pah', w: 22, len: 220, hot: 0.6, bias: [-0.6, -0.8] }, { from: [120, 'out', 50], kind: 'pah', w: 24, len: 200, hot: 0, bias: [0, -1] }, { from: { cone: 2 }, kind: 'aa', w: 16, len: 240, hot: 0.3, bias: [-1, 0.2] }],
    sulphur: [[1420, 'in', 50, 34], [1560, 'in', 30, 28], [540, 'in', 38, 18]], pools: [[1560, 'in', 30, 17]], // (round 2: the acid lake nearer the road and wider, so the racing line sees it)
    air: { haze: 9, hazeK: 0.0024 },
    look: { pal: { fog: '#30141a', fogSun: '#d85a20', skyAmb: '#5a3a40', groundAmb: '#4e1e0c' }, fogDensity: 0.0024, sky: { clouds: 0.6, stars: 0.4 }, skyFull: { cover: [0.4, 0.66], k: 1.0, lit: '#ff4a1a', rays: 0.2 } },
  },
  'rim-of-fire': { // round the crater's rim: the lake of lava below, the scientists' camp, the burnt land outside
    seed: 13.4,
    stretches: [[0, 1486, 'rim', 'out']],
    coast: { d: 330, at: [] }, beach: [],
    cones: [[620, 'out', 150, { r: 84 }], [1300, 'out', 140, { r: 66, breach: -2.6 }], [200, 'out', 170, { r: 58 }]],
    extra: 1,
    flows: [{ from: { cone: 0 }, kind: 'aa', w: 20, len: 300, hot: 0.3, bias: [-0.3, 1] }, { from: [900, 'out', 60], kind: 'pah', w: 26, len: 260, hot: 0, bias: [1, 0.3] }],
    sulphur: [[350, 'in', 9, 12], [1000, 'in', 9, 14]],
    lake: { depth: 23, r: 112, falls: 9 }, air: { haze: 4, hazeK: 0.0022 }, // (round 2: the crater wider and the lake higher, so a driver on the rim looks into it; lava falling down its walls)
    look: { pal: { horizonSun: '#ff4a12', fogSun: '#e8461a', groundAmb: '#561c0a' }, sky: { clouds: 0.5, stars: 0.7 }, skyFull: { cover: [0.4, 0.66], k: 1.0, lit: '#ff5420', rays: 0.26 } },
  },
};
// the course's own look over the region's (caldera.js look(): only where this is built)
export function lookFor(base, course) {
  const L = (PLANS[course.id] || {}).look; if (!L) return base;
  return Object.assign({}, base, L, { pal: Object.assign({}, base.pal, L.pal), sky: Object.assign({}, base.sky, L.sky), skyFull: Object.assign({}, base.skyFull, L.skyFull) });
}

const blur = (a, r) => { const n = a.length; for (let pass = 0; pass < 2; pass++) { const c = Float32Array.from(a); for (let i = 0; i < n; i++) { let s = 0; for (let k = -r; k <= r; k++) s += c[(i + k + n) % n]; a[i] = s / (2 * r + 1); } } };
// which hand of sample i the point (x, z) lies on: +1 the left
export const handOf = (T, i, x, z) => ((x - T.x[i]) * T.tz[i] - (z - T.z[i]) * T.tx[i] >= 0 ? 1 : -1);
export const seaOf = (ctx) => ctx.course.seaLevel ?? -6;

// the plan as arrays along the road (made once per world, before the land)
export function plan(ctx) {
  if (ctx.cal) return ctx.cal;
  const tP = performance.now(), T = ctx.track, n = T.n, P = PLANS[ctx.course.id] || PLANS['cinder-coast'], idx = (s) => Math.floor(T.wrapS(s) / T.step) % n;
  const biome = new Uint8Array(n), hand = new Int8Array(n).fill(1), upW = [new Float32Array(n), new Float32Array(n)], dn = [new Float32Array(n), new Float32Array(n)], open = [new Uint8Array(n), new Uint8Array(n)];
  // the lap's inside: a polygon of the road's own line (a point within it is land, whatever the coast does)
  const poly = []; for (let i = 0; i < n; i += 6) poly.push(T.x[i], T.z[i]);
  const inside = (x, z) => { let c = false; for (let a = 0, b = poly.length - 2; a < poly.length; b = a, a += 2) { const xa = poly[a], za = poly[a + 1], xb = poly[b], zb = poly[b + 1]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) c = !c; } return c; };
  // the hand toward the inside of the lap, sample by sample (asked a little way out on the left)
  const inHand = new Int8Array(n); for (let i = 0; i < n; i++) { const L = 14 + T.half[i]; inHand[i] = inside(T.x[i] + T.tz[i] * L, T.z[i] - T.tx[i] * L) ? 1 : -1; }
  for (const [a, b, name, hd] of P.stretches) {
    let toIn = 0; for (let s = a; s < b; s += T.step) toIn += inHand[idx(s)];
    const sg = hd === 'in' ? (toIn >= 0 ? 1 : -1) : hd === 'out' ? (toIn >= 0 ? -1 : 1) : hd;
    for (let s = a; s < b; s += T.step) { const i = idx(s); biome[i] = BIOME[name]; hand[i] = sg; }
  }
  for (let i = 0; i < n; i++) {
    const lx = T.tz[i], lz = -T.tx[i];
    for (const [q, sg] of [[0, 1], [1, -1]]) { // a hand is open when no other part of the road is close on it (asked every third sample)
      if (i % 3) { open[q][i] = open[q][i - 1]; continue; }
      let ok = T.kind[i] < 2 ? 1 : 0;
      for (const L of [26, 46, 66, 86]) { const nr = ctx.nearRoad(T.x[i] + lx * sg * (T.half[i] + L), T.z[i] + lz * sg * (T.half[i] + L), 3); if (nr) { const dj = Math.abs(nr.i - i), far = Math.min(dj, n - dj); if (far > 45 && nr.d - T.half[nr.i] < L * 0.85) ok = 0; } }
      open[q][i] = ok;
    }
    const st = STEP[biome[i]], q = hand[i] > 0 ? 0 : 1;
    upW[q][i] = st[0] * open[q][i]; upW[1 - q][i] = st[1] * open[1 - q][i]; dn[q][i] = st[2] * open[q][i]; dn[1 - q][i] = st[3] * open[1 - q][i];
  }
  for (const a of [...upW, ...dn]) blur(a, 9);
  // the coast: metres from the wall to the waterline beside each sample, and how sandy (blurred along the lap)
  const coastD = new Float32Array(n).fill(P.coast.d), sand = new Float32Array(n);
  for (const [a, b, d] of P.coast.at) for (let s = a; s < b; s += T.step) coastD[idx(s)] = d;
  for (const [a, b] of P.beach) for (let s = a; s < b; s += T.step) sand[idx(s)] = 1;
  blur(coastD, 30); blur(sand, 20);
  const A = Object.assign({ haze: 8, hazeK: 0.0018 }, P.air), PAL = ctx.PAL;
  const air = { mistY: ctx.bbox.minY + A.haze, mistH: 30, mistK: A.hazeK, mistMax: 0.55, mistCol: PAL.fogSun.clone().lerp(PAL.fog, 0.6).multiplyScalar(0.55) };
  const AL = { uLand: { value: 0 }, P, biome, hand, upW, dn, open, inside, inHand, coastD, sand, air, idx, cones: [], flows: [], sea: seaOf(ctx), tm: { t0: tP, plan: Math.round(performance.now() - tP) } };
  const cr = ctx.course.crater; if (cr) AL.lake = { x: -cr[0], z: cr[1], r: (P.lake && P.lake.r) || cr[2], y: ctx.bbox.minY - ((P.lake && P.lake.depth) || 30) }; // (the crater: its middle, its edge, the lake's level)
  ctx.alp = AL; // (the shared cut builder reads the plan here)
  return (ctx.cal = AL);
}
// the stretch a point belongs to (-1: wild land, far from any road)
export function biomeAt(ctx, x, z, reach = 150) { const nr = ctx.nearRoad(x, z, 3); return nr && nr.d < reach ? ctx.cal.biome[nr.i] : -1; }
// a place by the plan's own words: s along the road, a hand, metres out from the wall
export function spotOf(ctx, s, hd, off) {
  const T = ctx.track, AL = ctx.cal, i = AL.idx(s), toIn = AL.inHand[i];
  const sg = hd === 'in' ? toIn : hd === 'out' ? -toIn : hd === 'wall' ? AL.hand[i] : hd === 'open' ? -AL.hand[i] : hd || 1, p = T.point(s, sg * (T.half[i] + 0.6 + off));
  return { x: p[0], z: p[2], i, sg, psi: T.psi[i], ry: T.psi[i] + (sg > 0 ? -Math.PI / 2 : Math.PI / 2) };
}

// ---------------------------------------------------------------- the land
const BLEND = 12; // metres over which the core eases the land from a road's level to this file's heights
export function terrain(ctx) {
  const AL = plan(ctx), T = ctx.track, P = AL.P, s = P.seed, sea = AL.sea; let ready = false;
  // the coast: how far inland (metres) a point lies from the waterline: the lap's inside is all land; outside it the
  // waterline runs the plan's distance from the nearest wall, wandering
  const inland = (x, z, e, i) => {
    if (i < 0) return -200; if (AL.inside(x, z)) return 400;
    const wob = (fbm(x * 0.0042 + s, z * 0.0042 - s, 3) - 0.5) * (0.25 + 0.55 * (1 - AL.sand[i])) + (fbm(x * 0.017, z * 0.017) - 0.5) * 0.12;
    return AL.coastD[i] * (1 + wob) - e;
  };
  // sand: a beach at a gentle grade from the water, then a low bank up to the land; elsewhere a cliff of stacked flows
  const coastCap = (sd, i) => {
    const beach = sd < 0 ? sea + Math.max(-16, sd * 0.11) : sd < 34 ? sea + sd * 0.092 : sea + 3.1 + (sd - 34) * 0.26;
    const cliff = sd > 7 ? 1e4 : sea - 15 + Math.max(0, sd + 12) * 2.1;
    const k = i >= 0 ? AL.sand[i] : 0; return cliff + (beach - cliff) * k;
  };
  // a cinder cone: a straight flank at the angle cinders rest at, a concave foot, a bowl in its top, a gap where it breached
  const coneAt = (x, z, h) => {
    for (const K of AL.cones) {
      const dx = x - K.x, dz = z - K.z; if (Math.abs(dx) > K.r * 1.15 || Math.abs(dz) > K.r * 1.15) continue;
      const a = Math.atan2(dz, dx), rr = K.r * (1 + 0.08 * (vnoise(Math.cos(a) * 2.2 + K.seed, Math.sin(a) * 2.2) - 0.5) + 0.03 * Math.sin(a * 11 + K.seed)), k = Math.hypot(dx, dz) / rr; if (k >= 1) continue;
      const top = 0.34; let hc;
      if (k > top) hc = K.foot + K.h * Math.pow((1 - k) / (1 - top), 1.18);
      else hc = K.foot + K.h - K.crater * (1 - Math.pow(k / top, 2.2));
      if (K.breach !== undefined) { let da = Math.abs(a - K.breach); if (da > Math.PI) da = 2 * Math.PI - da; const g = Math.max(0, 1 - da / 0.5); hc -= g * g * (K.h * 0.62) * (1 - sstep(top * 0.4, 1, k)); }
      if (hc > h) h = h + (hc - h) * sstep(1, 0.9, k);
    }
    return h;
  };
  // the land before any young flow: the road's heights spread, long swells, the coast, the cones
  const base = (x, z, mem, e, i) => {
    let h = mem + (fbm(x * 0.0042 + s, z * 0.0042, 3) - 0.5) * 16 * sstep(30, 240, e) + (fbm(x * 0.023, z * 0.023) - 0.5) * 3.4 * sstep(3, 30, e);
    h = Math.min(h, coastCap(inland(x, z, e, i), i));
    return coneAt(x, z, h);
  };
  // young flows: segments in a grid; raise(x, z) -> [metres of flow, its kind, how hot] for the nearest
  const FC = 32, FG = new Map();
  const flowAt = (x, z, out) => {
    out[0] = 0; out[1] = -1; out[2] = 0; const L = FG.get(Math.floor(x / FC) * 7919 + Math.floor(z / FC)); if (!L) return out;
    for (const sg of L) {
      const vx = sg.bx - sg.ax, vz = sg.bz - sg.az, l2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - sg.ax) * vx + (z - sg.az) * vz) / l2)), d = Math.hypot(x - sg.ax - vx * t, z - sg.az - vz * t);
      const w = sg.w * (1 + (vnoise(x * 0.05 + sg.seed, z * 0.05) - 0.5) * 0.5); if (d > w) continue;
      const u = d / w, th = sg.th * (1 - sstep(0.72, 1, u)) + (sg.hot > 0 ? sg.th * 0.35 * (sstep(0.18, 0.32, u) - sstep(0.45, 0.7, u)) - sg.th * 0.3 * (1 - sstep(0.1, 0.22, u)) * sg.hot : 0);
      if (th > out[0]) { out[0] = th; out[1] = sg.kind; out[2] = sg.hot * (1 - sstep(0.1, 0.24, u)); }
    }
    return out;
  };
  // the crater: its walls stepping down in ledges to the lake's floor
  const craterAt = (x, z, h) => {
    const Lk = AL.lake; if (!Lk) return h; const d = Math.hypot(x - Lk.x, z - Lk.z); if (d > Lk.r + 6) return h;
    const t = Math.max(0, Math.min(1, (d - (Lk.r - 40)) / 46)), terr = t + 0.05 * Math.sin(t * Math.PI * 5) * Math.sin(t * Math.PI);
    return Math.min(h, Lk.y - 5 + (h - Lk.y + 5) * Math.pow(Math.max(0, terr), 1.5));
  };
  // No road left hanging: beside ANY part of the road the land falls away no faster than a bank can stand (canyonland.js)
  const RC = 24, RGrid = new Map();
  const shoulder = (x, z, h) => { const gx = Math.floor(x / RC), gz = Math.floor(z / RC); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = RGrid.get((gx + a) * 7919 + gz + b); if (L) for (const j of L) { const d = Math.hypot(T.x[j] - x, T.z[j] - z) - T.half[j]; if (d < 26) { const fl = T.y[j] - 0.6 - 0.36 * Math.max(0, d - 2); if (fl > h) h = fl; } } } return h; };
  const init = () => {
    ready = true;
    for (let j = 0; j < T.n; j += 2) { const key = Math.floor(T.x[j] / RC) * 7919 + Math.floor(T.z[j] / RC); if (!RGrid.has(key)) RGrid.set(key, []); RGrid.get(key).push(j); }
    AL.inland = inland; AL.coneAt = coneAt;
    AL.cones = planCones(ctx, AL);
    AL.pools = (P.pools || []).map(([ps, hd, off, r]) => { const q = spotOf(ctx, ps, hd, off); return { x: q.x, z: q.z, r, y: ctx.memAt(q.x, q.z) - 1.6 }; }); // (the acid lake's basin: its level under the land round it)
    AL.rills = Road.rills(ctx, AL); // (round 2: young lava run toward the road, calderaroad.js)
    AL.flows = traceFlows(ctx, AL, base);
    for (const F of AL.flows) for (const sg of F.segs) { const r = sg.w * 1.3; for (let gx = Math.floor((Math.min(sg.ax, sg.bx) - r) / FC); gx <= Math.floor((Math.max(sg.ax, sg.bx) + r) / FC); gx++) for (let gz = Math.floor((Math.min(sg.az, sg.bz) - r) / FC); gz <= Math.floor((Math.max(sg.az, sg.bz) + r) / FC); gz++) { const k = gx * 7919 + gz; if (!FG.has(k)) FG.set(k, []); FG.get(k).push(sg); } }
    AL.flowAt = flowAt;
    Road.marks(ctx, AL); // (the cracks and the fumaroles, where they lie: painted on the zone map with the rest)
  };
  const fo = [0, 0, 0];
  AL.tm.height = 0;
  return {
    margin: 470, blend: BLEND, gorgeDepth: P.gorge || 14, moundColor: '#2a2224',
    height(x, z, mem, e, i) {
      if (!ready) { const t0 = performance.now(); init(); AL.tm.init = Math.round(performance.now() - t0); }
      const tH = performance.now();
      let h = base(x, z, mem, e, i);
      h += flowAt(x, z, fo)[0];
      if (i >= 0 && e < 118) { const q = handOf(T, i, x, z) > 0 ? 0 : 1, fade = 1 - sstep(55, 116, e); h += AL.upW[q][i] * sstep(3.6, 10.5, e) * fade - AL.dn[q][i] * sstep(4.6, 17, e) * fade; }
      h = craterAt(x, z, h);
      for (const Pl of AL.pools) { const d = Math.hypot(x - Pl.x, z - Pl.z); if (d < Pl.r + 16) h = Math.min(h, d < Pl.r ? Pl.y - 2.4 * (1 - (d / Pl.r) ** 2) : Pl.y + (d - Pl.r) * 0.32); }
      if (e < 30 && i >= 0) { // (the core then eases this height toward the NEAREST road's level: asked for more, so what is left after is the shoulder)
        const fl = shoulder(x, z, -1e9), nd = e + T.half[i], w = T.half[i] + 4.5, f = sstep(w, w + BLEND, nd), yr = T.y[i] - 0.6;
        if (fl > yr + (h - yr) * f && f > 0.04) h = yr + Math.min(90, (fl - yr) / f); else if (fl > h) h = fl;
      }
      AL.tm.height += performance.now() - tH;
      return h;
    },
    albedo(x, z, h, slope, e) { return e === 40 ? [0.05, 0.04, 0.045] : WHITE; }, // (white: the land's vertex colour is then the baked light alone; the tubes' mounds take a dark basalt, as the land reads)
    material(c, g) {
      const tM = performance.now(); AL.tm.land = Math.round(tM - AL.tm.t0); AL.tm.height = Math.round(AL.tm.height);
      g.computeVertexNormals();
      const p = g.attributes.position, cnt = p.count, aC = new Float32Array(cnt * 4);
      for (let v = 0; v < cnt; v++) {
        const x = p.getX(v), y = p.getY(v), z = p.getZ(v), nr = c.nearRoad(x, z, 3), e = nr ? Math.max(0, nr.d - T.half[nr.i] - 0.6) : 400, b = nr && nr.d < 200 ? AL.biome[nr.i] : -1, near = nr ? 1 - sstep(110, 190, nr.d) : 0;
        let cin = (b === BIOME.tephra ? 0.9 : b === BIOME.rim ? 0.45 : b === BIOME.fumarole ? 0.3 : 0) * near, ash = (b === BIOME.burnt ? 0.85 : b === BIOME.rim ? 0.3 : b === BIOME.ruin ? 0.25 : 0) * near, red = 0;
        cin = Math.max(cin, sstep(0.56, 0.7, fbm(x * 0.006 + s * 3, z * 0.006, 3)) * 0.7);
        for (const K of AL.cones) { const k = Math.hypot(x - K.x, z - K.z) / K.r; if (k < 1.45) { cin = Math.max(cin, 1 - sstep(1.05, 1.45, k)); red = Math.max(red, (1 - sstep(0.25, 0.8, k)) * K.red); } }
        if (AL.lake) { const d = Math.hypot(x - AL.lake.x, z - AL.lake.z); if (d < AL.lake.r + 4) red = Math.max(red, 0.5 * sstep(AL.lake.y + 4, AL.lake.y + 20, y)); }
        aC[v * 4] = Math.min(400, e); aC[v * 4 + 1] = Math.min(1, cin); aC[v * 4 + 2] = ash; aC[v * 4 + 3] = red;
      }
      g.setAttribute('aC', new THREE.BufferAttribute(aC, 4));
      AL.zone = zoneMap(c, AL);
      AL.tm.material = Math.round(performance.now() - tM);
      return ART.terrainMaterial(c, AL.zone, AL.air, { hi: c.tier >= 2, sea });
    },
  };
}
const WHITE = [1, 1, 1];

// the cones, placed before the land is made: the plan's named ones, then more wherever there is room
function planCones(ctx, AL) {
  const T = ctx.track, P = AL.P, R = D.rng(D.idSeed(ctx.course.id) ^ 0x7c0e), out = [], { x0, z0, ext } = ctx.terrainBox;
  const add = (x, z, o) => {
    const r = o.r, reach = r + 14;
    if (ctx.edge(x, z) < reach || out.some((K) => Math.hypot(K.x - x, K.z - z) < (K.r + r) * 0.8)) return false;
    if (AL.lake && Math.hypot(x - AL.lake.x, z - AL.lake.z) < AL.lake.r + r + 20) return false;
    const nr = ctx.nearRoad(x, z, 3), i = nr ? nr.i : -1, e = nr ? nr.d - T.half[nr.i] : 999;
    const sd = AL.inside(x, z) ? 400 : i >= 0 ? AL.coastD[i] - e : -1; if (sd < r * 0.4) return false; // (a cone stands on land: its foot may reach the water, its middle not)
    const foot = ctx.memAt(x, z) - 1, h = o.h ?? r * (0.38 + R() * 0.08);
    out.push({ x, z, r, h, foot, crater: o.crater ?? h * (0.42 + R() * 0.2), breach: o.breach, seed: 1 + R() * 90, red: 0.6 + R() * 0.4 }); return true;
  };
  for (const [s, hd, dist, o] of P.cones || []) for (let t = 0; t < 18; t++) {
    const q = spotOf(ctx, s + (t ? (R() - 0.5) * 60 : 0), hd, dist + t * 9); if (add(q.x, q.z, o)) break;
  }
  for (let t = 0, got = 0; t < 400 && got < (P.extra || 0); t++) {
    const x = x0 + R() * ext, z = z0 + R() * ext, e = ctx.edge(x, z); if (e > 420 || e < 60) continue;
    if (add(x, z, { r: 34 + R() * 36, breach: R() < 0.4 ? R() * 6.28 - 3.14 : undefined })) got++;
  }
  return out;
}
// The young flows, traced downhill over the land as it stands without them: from a cone's gap (or its foot) or a
// vent, a step at a time down the steepest way, leaning the plan's way, until the sea or its length. Each a list of
// segments { ax, az, bx, bz, w, th (thickness), kind (0 a'a, 1 pahoehoe, 2 obsidian), hot (0..1: a channel still
// runs), seed }; the hot part ends where the flow first comes near the road (it has crusted over: no fire by the road;
// round 2: "near" is some 26 m from the wall, so a channel runs on where a driver sees it, and where one is cut off
// there the lava goes under its own crust: AL.tubeEnds, steam and a glow). The rills (calderaroad.js) come in here
// too: from a point (at), still hot to their fronts (keep), stopping short of the road (stop).
function traceFlows(ctx, AL, base) {
  const T = ctx.track, out = [], KIND = { aa: 0, pah: 1, obs: 2 }, h0 = (x, z) => { const nr = ctx.nearRoad(x, z, 3), e = nr ? nr.d - T.half[nr.i] : 999; return base(x, z, ctx.memAt(x, z), e, nr ? nr.i : -1); };
  AL.tubeEnds = [];
  for (const [k, F] of [...AL.P.flows, ...(AL.rills || [])].entries()) {
    let x, z;
    if (F.at) { x = F.at[0]; z = F.at[1]; }
    else if (F.from.cone !== undefined) { const K = AL.cones[F.from.cone]; if (!K) continue; const a = K.breach ?? Math.atan2(F.bias[1], F.bias[0]); x = K.x + Math.cos(a) * K.r * (K.breach !== undefined ? 0.45 : 0.95); z = K.z + Math.sin(a) * K.r * (K.breach !== undefined ? 0.45 : 0.95); }
    else { const q = spotOf(ctx, F.from[0], F.from[1], F.from[2]); x = q.x; z = q.z; }
    const bl = Math.hypot(F.bias[0], F.bias[1]) || 1, bx = F.bias[0] / bl, bz = F.bias[1] / bl, STEPL = 7, segs = [], kind = KIND[F.kind] ?? 0, th = kind === 2 ? 9 : kind === 0 ? 3.2 : 1.8;
    let mx = bx, mz = bz, hot = F.hot, run = 0, near = false;
    for (let st = 0; st * STEPL < F.len; st++) {
      const hc = h0(x, z); if (hc < AL.sea - 0.5) break;
      let gx = 0, gz = 0; for (let a = 0; a < 8; a++) { const ca = Math.cos(a * 0.785), sa = Math.sin(a * 0.785), d = hc - h0(x + ca * 9, z + sa * 9); gx += ca * d; gz += sa * d; }
      const gl = Math.hypot(gx, gz) || 1; let dx = gx / gl * Math.min(1, gl * 0.3) * 1.4 + bx * 0.7 + mx * 1.3, dz = gz / gl * Math.min(1, gl * 0.3) * 1.4 + bz * 0.7 + mz * 1.3; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      const wd = Math.sin(st * 0.7 + k * 3) * 0.25; const rx = dx * Math.cos(wd) - dz * Math.sin(wd), rz = dx * Math.sin(wd) + dz * Math.cos(wd);
      const nx = x + rx * STEPL, nz = z + rz * STEPL, t = st * STEPL / F.len, w = F.w * (kind === 1 ? 0.7 + 0.6 * t : kind === 2 ? 1.1 - 0.3 * t : 0.85 + 0.25 * t);
      if (!near && ctx.edge(nx, nz) < w * 0.2 + 26) {
        near = true; const last = segs[segs.length - 1];
        if (last && last.hot > 0.05) AL.tubeEnds.push([x, z]);
        if (F.stop) break;
      }
      const heat = near ? 0 : F.keep ? 1 : Math.max(0, 1 - run / Math.max(1, F.hot * F.len)) * (F.hot > 0 ? 1 : 0);
      segs.push({ ax: x, az: z, bx: nx, bz: nz, w, th: th * (kind === 2 ? 1 - 0.6 * t * t : 1), kind, hot: heat, seed: k * 13.7 + st * 0.31 });
      x = nx; z = nz; mx = rx; mz = rz; run += STEPL; void hot;
    }
    if (F.keep && !near && segs.length) AL.tubeEnds.push([x, z]); // (a rill that ran out of length: its front, still moving)
    if (segs.length) out.push({ kind, segs, w: F.w, hot: F.hot });
  }
  return out;
}

// ---------------------------------------------------------------- the zone map
// One picture over the whole land: red the lava (bright in a channel's heart), green the young flows (their shade the
// kind: 0.3 obsidian, 0.6 pahoehoe, 1 a'a), blue the sulphur. Mipmapped: read blurred, its red is the lava's light.
function zoneMap(ctx, AL) {
  const { x0, z0, ext } = ctx.terrainBox, N = ctx.tier >= 2 ? 1024 : 512, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), k = N / ext, X = (x) => (x - x0) * k, Z = (z) => (z - z0) * k, T = ctx.track;
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round';
  // the flows, then the channels down their middles (added), then the sulphur (added)
  for (const F of AL.flows) { g.strokeStyle = `rgb(0,${[255, 153, 77][F.kind]},0)`; for (const s of F.segs) { g.lineWidth = Math.max(1, s.w * 2 * k * 0.92); g.beginPath(); g.moveTo(X(s.ax), Z(s.az)); g.lineTo(X(s.bx), Z(s.bz)); g.stroke(); } }
  g.globalCompositeOperation = 'lighter';
  g.filter = 'blur(' + Math.max(0.6, 2.2 * k).toFixed(1) + 'px)';
  for (const F of AL.flows) for (const s of F.segs) if (s.hot > 0.02) { const r = Math.round(255 * Math.min(1, s.hot * 1.3)); g.strokeStyle = `rgb(${r},0,0)`; g.lineWidth = Math.max(1, s.w * 0.36 * k * (0.6 + 0.4 * s.hot)); g.beginPath(); g.moveTo(X(s.ax), Z(s.az)); g.lineTo(X(s.bx), Z(s.bz)); g.stroke(); }
  // the lake in the crater and the river under each bridge (under their own sheets of lava: painted for their light)
  if (AL.lake) { g.fillStyle = 'rgb(255,0,0)'; g.beginPath(); g.arc(X(AL.lake.x), Z(AL.lake.z), (AL.lake.r - 36) * k, 0, 7); g.fill(); }
  if (AL.lake && AL.P.lake && AL.P.lake.falls) { // (round 2: lava over the crater's lip and down its walls into the lake, where no road is near)
    const Lk = AL.lake, R = D.rng(31), nF = AL.P.lake.falls; g.strokeStyle = 'rgb(255,0,0)';
    for (let q = 0; q < nF; q++) { const a = (q + 0.2 + R() * 0.6) / nF * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); if (ctx.edge(Lk.x + ca * (Lk.r + 4), Lk.z + sa * (Lk.r + 4)) < 34) continue;
      g.lineWidth = Math.max(1, (2 + R() * 2.5) * k); g.beginPath(); for (let d = Lk.r + 4, j = 0; d > Lk.r - 40; d -= 4, j++) { const w = (vnoise(d * 0.08, q * 3.1) - 0.5) * 0.16, x = Lk.x + Math.cos(a + w) * d, z = Lk.z + Math.sin(a + w) * d; j ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)); } g.stroke(); }
  }
  for (const G of ctx.gorges || []) { g.strokeStyle = 'rgb(255,0,0)'; g.lineWidth = Math.max(1, G.half * 0.4 * k); g.beginPath(); g.moveTo(X(G.mx - G.ux * 120), Z(G.mz - G.uz * 120)); g.lineTo(X(G.mx + G.ux * 120), Z(G.mz + G.uz * 120)); g.stroke(); }
  g.filter = 'blur(' + Math.max(0.8, 3 * k).toFixed(1) + 'px)';
  const blob = (x, z, r, v) => { const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * k); gr.addColorStop(0, `rgba(0,0,${v},1)`); gr.addColorStop(0.6, `rgba(0,0,${Math.round(v * 0.55)},1)`); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.beginPath(); g.arc(X(x), Z(z), r * k, 0, 7); g.fill(); };
  const R = D.rng(D.idSeed(ctx.course.id) ^ 0x5a1);
  for (const [s, hd, off, r] of AL.P.sulphur || []) { const q = spotOf(ctx, s, hd, off); blob(q.x, q.z, r, 230); for (let m = 0; m < 5; m++) blob(q.x + (R() - 0.5) * r * 1.6, q.z + (R() - 0.5) * r * 1.6, r * (0.3 + R() * 0.4), 200); (AL.sulSpots ||= []).push([q.x, q.z, r]); }
  // a stain round each roadside vent (caldera.js: a vent every 34 m outside the wall)
  for (let s = 18, j = 0; s < T.length; s += 34, j++) { const i = Math.floor(s / T.step) % T.n; if (T.kind[i] >= 2) continue; const p = T.point(s, (j % 2 ? 1 : -1) * (T.half[i] + 2.5)); blob(p[0], p[2], 4.5, 120); }
  Road.paint(g, AL, X, Z, k); // (round 2: the cracks' glow, the fumaroles' sulphur)
  g.filter = 'none'; g.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(cv); tex.flipY = false; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.needsUpdate = true;
  ctx.disposables.push(tex);
  return { tex, x0, z0, ext, canvas: cv };
}

// ---------------------------------------------------------------- the dressing
export function dress(ctx) { plan(ctx); }
export function lampsFull(ctx) { plan(ctx); Marks.lamps(ctx); }
export function dressFull(ctx) {
  const AL = plan(ctx), t0 = performance.now(), ms = Object.assign({ toDress: Math.round(t0 - AL.tm.t0) }, AL.tm); let tl = t0; const lapT = (k) => { const t = performance.now(); ms[k] = Math.round(t - tl); tl = t; };
  const hi = ctx.tier >= 2, F = new Cut.Faces(ctx), rockMat = ART.rockMaterial(ctx, AL.zone, AL.air, { hi });
  AL.rockMat = rockMat; AL.faces = F; AL.names = []; AL.sparks = []; AL.cables = []; AL.steam = []; AL.extraRocks = [];
  ctx.sunVis = sunReach(ctx, hi ? 128 : 96); // (every rock face asks where the fire's low light reaches: answered from a grid, made once)
  // the road's cuts: the shared one-skin cut; through the glass it is obsidian, elsewhere basalt in columns
  const v0 = F.rk.length / 2; Cut.cuts(ctx, F);
  for (let v = v0; v < F.rk.length / 2; v += 3) { if (F.rk[v * 2] !== 1) continue; const nr = ctx.nearRoad(F.pos[v * 3], F.pos[v * 3 + 2], 3); if (nr && AL.biome[nr.i] === BIOME.glass) for (let q = 0; q < 3; q++) F.rk[(v + q) * 2] = 3; }
  lapT('cuts');
  const free = D.occupancy(ctx); for (const K of AL.cones) free.take(K.x, K.z, K.r * 0.95);
  // the rock that stands on the land: columns, spatter cones, obsidian, lava trees, sea stacks, the crater's ledges
  AL.stats = { rock: Rock.build(ctx, { F, free }) }; lapT('rock');
  const n0 = ctx.placed.length; AL.names.push(...Marks.build(ctx, { free, F })); lapT('marks');
  AL.where = ctx.placed.slice(n0).filter((q) => q.r >= 1.9 && !/cal-(car|van|tent|drum|post|basket)/.test(q.what)).map((q) => [q.what, Math.round(q.x), Math.round(q.z)]); // (for the tests' lens)
  AL.stats.road = Road.build(ctx, { F, free }); lapT('road'); // (round 2: what the road shows)
  AL.stats.boulders = Rock.boulderField(ctx, { free, hi }); lapT('boulders');
  { const m = F.mesh(rockMat, 'cal-rock'); if (m) ctx.root.add(m); }
  { const SL = Road.stands(ctx, { free }); AL.stats.flora = Rock.grow(ctx, { free, snags: SL.snags }); AL.stats.stands = Road.plant(ctx, SL); } lapT('flora');
  AL.stats.air = Air.build(ctx, { free }); lapT('air');
  RAYS.on = 1; RAYS.owner = ctx.root; RAYS.dir.copy(ctx.sun).normalize(); RAYS.col.copy(ctx.PAL.horizonSun); RAYS.k = 0.5;
  ctx.disposables.push({ dispose() { if (RAYS.owner === ctx.root) { RAYS.on = 0; RAYS.owner = null; } } });
  D.lampPools(ctx, { k: 0.26 });
  AL.stats.faces = F.pos.length / 9; AL.stats.cones = AL.cones.length; AL.stats.flows = AL.flows.map((f) => f.segs.length);
  ctx.root.userData.cal = { names: AL.names, stats: AL.stats, ms, where: AL.where, zone: AL.zone && AL.zone.canvas, box: AL.zone && [AL.zone.x0, AL.zone.z0, AL.zone.ext], placed: ctx.placed, cracks: AL.cracks, fums: AL.fums, tubeEnds: AL.tubeEnds, cones: AL.cones.map((K) => [Math.round(K.x), Math.round(K.z), K.r, Math.round(K.h)]) }; // (what this lap carries: the tests print it)
}
// The fire's reach over the land, once: for every cell of a grid the height above which the low light is seen (the
// core's own test, marched once a cell instead of once a face). Returns the core's sunVis(x, y, z) -> 0..1.
function sunReach(ctx, N) {
  const { x0, z0, ext } = ctx.terrainBox, c = ext / N, W = N + 1, G = new Float32Array(W * W), sun = ctx.sun, h = ctx.hAt;
  if (sun.y < 0.01) return () => 0;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + i * c, z = z0 + j * c; let m = -1e9; for (let k = 1; k <= 22; k++) { const t = k * 14; m = Math.max(m, h(x + sun.x * t, z + sun.z * t) - sun.y * t); } G[j * W + i] = m; }
  return (x, y, z) => { const gx = Math.min(N - 1e-3, Math.max(0, (x - x0) / c)), gz = Math.min(N - 1e-3, Math.max(0, (z - z0) / c)), i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, d = (G[j * W + i] * (1 - fx) + G[j * W + i + 1] * fx) * (1 - fz) + (G[(j + 1) * W + i] * (1 - fx) + G[(j + 1) * W + i + 1] * fx) * fz - y - 0.5; return d <= 0 ? 1 : Math.max(0, 1 - d / 6); };
}
