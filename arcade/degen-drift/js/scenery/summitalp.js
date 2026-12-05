// DEGEN DRIFT: the summit rebuilt (ruling 54 carried to the high alpine; Evrtek: "can we uplift the graphics again on
// all the scenery?", "A mountain range has more unique elements within it. Create more awesomeness."). Medium tier and
// up, World detail Full; the low tier and Classic keep 11-26's summit exactly (summit.js).
// The mountain pass's way of building (alpine.js) with a high-alpine table: the road is cut into a massif of its own
// (a wall of rock on one hand, a drop to the sea of cloud on the other; on a ridge, a drop on both), and each course is
// planned along its lap in stretches a player can name: the tree line, the cliff, the ridge, the pass, the snowfield,
// the glacier, the crown. Each stretch sets the land's shape by the road, what the snow and the ice do
// (summitice.js), the rock (alpinerock.js) and what stands there once (summitmarks.js, summitkit.js).
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { sstep, fbm, vnoise } from '../world.js?v=1.2.8';
import * as ART from './alpineart.js?v=1.2.8';
import * as SA from './summitart.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as Rock from './alpinerock.js?v=1.2.8';
import * as Air from './alpineair.js?v=1.2.8';
import * as Ice from './summitice.js?v=1.2.8';
import { crag } from './summitrock.js?v=1.2.8';
import * as Marks from './summitmarks.js?v=1.2.8';
import { RAYS } from '../post.js?v=1.2.8';

export const on = (ctx) => !!ctx.full && ctx.tier >= 1;
// the course's own look over the region's (summit.js look(): only where the showpiece is built)
export function lookFor(base, course) {
  const L = (PLANS[course.id] || {}).look; if (!L) return base;
  return Object.assign({}, base, L, { pal: Object.assign({}, base.pal, { asphalt: '#36384c', rail: '#a8b0c4' }, L.pal), sky: Object.assign({}, base.sky, L.sky), skyFull: Object.assign({}, base.skyFull, L.skyFull), road: Object.assign({}, base.road, { glare: 0.14, sunSheen: 0.16 }, L.road) }); // (the road: a darker asphalt, less glare and sheen toward the low sun: under the floods at the line it went to white with the launch's smoke)
}
// the stretches (3 is left out: alpinerock.js builds masonry walls where the number is its village's, and the summit has none)
export const SB = { treeline: 0, cliff: 1, ridge: 2, snowfield: 4, glacier: 5, crown: 6, pass: 7 };
// what each stretch asks of the land beside the road: a step up on the uphill hand (a cut face), a drop on the other,
// and (the ridge) a drop on both
const STEP = [[4, 6, 0], [13, 16, 0], [0, 0, 12], [0, 0, 0], [2.2, 5, 0], [4, 10, 0], [2, 8, 0], [2.5, 6, 0]];

// ---------------------------------------------------------------- each course's plan
// field: the massif the road is cut into: dir (the way uphill, x z), tilt (metres up per metre), relief (its ridges),
//   peaks (how much stands up out of it away from the road), fall (a ridge road: the land falling away on both hands),
//   seed. stretches: [from s, to s, name]. air: cloud (the sea of cloud, metres under the lowest road), snowLine
//   (metres over the lowest road: under it the snow lies in patches, over it everywhere gentle), lit (the sea lit
//   from beneath). glacier: which hand the ice lies on in a glacier stretch ('down', 'up'), flow its way (x, z).
//   lakes: [s, hand, metres out, radius, metres under the road]. look: what the course changes of the region's look.
export const PLANS = {
  // the first climb: the tree line at the start, the snow line met on the hairpins, the hut at the top. Blue hour.
  'frostline-pass': {
    field: { dir: [0.35, -0.94], tilt: 0.38, relief: 90, peaks: 0.8, fall: 0, seed: 5.3 },
    stretches: [[0, 175, 'pass'], [175, 420, 'treeline'], [420, 650, 'cliff'], [650, 1215, 'snowfield'], [1215, 1470, 'glacier'], [1470, 1760, 'cliff'], [1760, 1839, 'treeline']],
    air: { cloud: 150, snowLine: 14, snowSpan: 22, lit: 0.55, treeTop: 16 }, glacier: 'up', flow: [-0.3, 1],
    look: { pal: { zenith: '#070a24', sky: '#1c2a62', horizonAway: '#4a5aa0', horizonSun: '#f08a9a', fog: '#2c3a6c', fogSun: '#c87a98', skyAmb: '#7088d0', sunLight: '#f0a8b0' }, sun: [0.75, 0.035, 0.66], sunK: 0.8, sky: { stars: 1.3, moon: [-0.6, 0.34, -0.7], moonSize: 0.06 }, fogDensity: 0.0023, skyFull: { cover: [0.5, 0.74], k: 0.7, rays: 0.3 }, road: { spindrift: 0.9, glare: 0.05, sunSheen: 0.06 } }, // (its line looks straight at the sun: the sheen on the road there went to white with the launch's smoke)
  },
  // the ridge road: a drop on both hands, cornices, the radar dome on the crest, the aurora. Deep night going to dawn.
  'skyline-ridge': {
    field: { dir: [-0.8, 0.6], tilt: 0.05, relief: 55, peaks: 0.55, fall: 105, seed: 9.9 },
    stretches: [[0, 300, 'snowfield'], [300, 830, 'ridge'], [830, 1100, 'glacier'], [1100, 1340, 'cliff'], [1340, 1700, 'crown'], [1700, 2044, 'ridge']],
    air: { cloud: 110, snowLine: -30, snowSpan: 30, lit: 0.4 }, glacier: 'down', flow: [0.6, 0.8], lakes: [[985, 'down', 46, 30, 9]], aurora: { az: -2.2, k: 1 },
    look: { pal: { zenith: '#04061c', sky: '#131a4e', horizonAway: '#34407e', horizonSun: '#d8709a', sunCore: '#ffd8d8', fog: '#222a5c', fogSun: '#8a5a8c', skyAmb: '#6a78c8', groundAmb: '#22264a', sunLight: '#e098b0' }, sun: [0.75, 0.028, 0.66], sunK: 0.8, ambK: 0.78, sky: { stars: 1.7, clouds: 0.2, moon: [-0.5, 0.42, -0.6], moonSize: 0.055 }, fogDensity: 0.0018, skyFull: { cover: [0.6, 0.8], k: 0.5, rays: 0.25 } },
  },
  // three ridges out from one crag: a blade of rock beyond each hairpin, the glacier between them, the cable car's top
  // station on the crag. A violet dawn.
  'three-knives': {
    field: { dir: [0.1, -1], tilt: 0.16, relief: 70, peaks: 0.7, fall: 80, seed: 14.2 },
    stretches: [[0, 215, 'ridge'], [215, 600, 'glacier'], [600, 800, 'ridge'], [800, 1180, 'cliff'], [1180, 1360, 'ridge'], [1360, 1764, 'snowfield']],
    air: { cloud: 130, snowLine: -20, snowSpan: 30, lit: 0.75 }, glacier: 'down', flow: [1, 0.2], lakes: [[1560, 'down', 44, 26, 8]],
    look: { pal: { zenith: '#0c0a2c', sky: '#2e2a6c', horizonAway: '#6a5aa8', horizonSun: '#ff8aa8', fog: '#40386e', fogSun: '#f08aa0', skyAmb: '#8e84d0', sunLight: '#ffb0b8' }, sun: [0.7, 0.05, 0.71], sunK: 1.05, sky: { stars: 0.9 }, skyFull: { cover: [0.52, 0.76], k: 0.8, lit: '#ffa0b8' } },
  },
  // the boss: the long road above the clouds at dawn. Everything the summit has, gold coming up from under the sea.
  'cloudbreak-crown': {
    field: { dir: [-0.5, -0.87], tilt: 0.3, relief: 105, peaks: 1, fall: 0, seed: 21.7 },
    stretches: [[0, 225, 'pass'], [225, 420, 'snowfield'], [420, 973, 'cliff'], [973, 1440, 'glacier'], [1440, 1830, 'snowfield'], [1830, 2100, 'crown'], [2100, 2375, 'ridge'], [2375, 2640, 'cliff'], [2640, 2947, 'snowfield']],
    air: { cloud: 120, snowLine: -45, snowSpan: 40, lit: 1 }, glacier: 'up', flow: [0.5, 0.87], lakes: [[2790, 'down', 48, 30, 9]],
    look: { pal: { horizonSun: '#ffa878', sunCore: '#fff4dc', fogSun: '#ffa088', sunLight: '#ffcaa0', skyAmb: '#8e90d4' }, sun: [0.75, 0.06, 0.66], sunK: 1.2, sky: { disc: 0.08, stars: 0.8 }, skyFull: { cover: [0.52, 0.75], k: 0.85, lit: '#ffc0a0', rays: 0.6 } },
  },
};

const ridge = (x, z) => 1 - Math.abs(2 * vnoise(x, z) - 1);
// the massif's own height at (x, z): a tilted flank, ridges at three scales, couloirs down the fall line
function field(ctx, P) {
  const { cx, cz } = ctx.bbox, l = Math.hypot(P.dir[0], P.dir[1]), ux = P.dir[0] / l, uz = P.dir[1] / l, s = P.seed, amp = P.amp || 260, rf = P.relief;
  return (x, z) => {
    const dx = x - cx, dz = z - cz, t = dx * ux + dz * uz;
    let h = amp * Math.tanh(t * P.tilt / amp);
    const r1 = ridge(x * 0.0021 + s, z * 0.0021 - s), r2 = ridge(x * 0.0057 - s, z * 0.0057 + s * 2), r3 = ridge(x * 0.014 + s * 3, z * 0.014 - s);
    h += rf * (r1 * r1 - 0.42) + rf * 0.36 * (r2 - 0.5) * (0.5 + r1) + rf * 0.11 * (r3 - 0.5) * (0.3 + r1);
    const gx = (dx * uz - dz * ux) * 0.0105, gl = ridge(gx + s * 3, t * 0.0016 + fbm(x * 0.004, z * 0.004) * 1.6);
    h -= 24 * Math.pow(gl, 6);
    return h + 13 * (fbm(x * 0.0125 + s, z * 0.0125) - 0.5);
  };
}

// the plan as arrays along the road (made once per world, before the land)
export function plan(ctx) {
  if (ctx.alp) return ctx.alp;
  const T = ctx.track, n = T.n, P = PLANS[ctx.course.id] || PLANS['cloudbreak-crown'], F = field(ctx, P.field);
  const biome = new Uint8Array(n), up = new Float32Array(n), down = new Float32Array(n), both = new Float32Array(n), ice = new Float32Array(n), upL = new Float32Array(n), open = [new Uint8Array(n), new Uint8Array(n)];
  for (const [a, b, name] of P.stretches) for (let s = a; s < b; s += T.step) biome[Math.floor(T.wrapS(s) / T.step) % n] = SB[name];
  for (let i = 0; i < n; i++) {
    const lx = T.tz[i], lz = -T.tx[i];
    upL[i] = F(T.x[i] + lx * 34, T.z[i] + lz * 34) - F(T.x[i] - lx * 34, T.z[i] - lz * 34);
    for (const [q, sg] of [[0, 1], [1, -1]]) {
      let ok = T.kind[i] < 2 ? 1 : 0;
      for (const L of [26, 46, 66, 86]) { const nr = ctx.nearRoad(T.x[i] + lx * sg * (T.half[i] + L), T.z[i] + lz * sg * (T.half[i] + L), 3); if (nr) { const dj = Math.abs(nr.i - i), far = Math.min(dj, n - dj); if (far > 45 && nr.d - T.half[nr.i] < L * 0.85) ok = 0; } }
      open[q][i] = ok;
    }
    const st = STEP[biome[i]], uq = upL[i] > 0 ? 0 : 1; // which hand is uphill: 0 the left
    up[i] = st[0] * open[uq][i]; down[i] = st[1] * open[1 - uq][i]; both[i] = st[2] * Math.min(open[0][i], open[1][i]); ice[i] = biome[i] === SB.glacier ? 1 : 0;
  }
  const blur = (a, r) => { for (let pass = 0; pass < 2; pass++) { const c = Float32Array.from(a); for (let i = 0; i < n; i++) { let s = 0; for (let k = -r; k <= r; k++) s += c[(i + k + n) % n]; a[i] = s / (2 * r + 1); } } };
  blur(up, 9); blur(down, 9); blur(both, 12); blur(ice, 14);
  const A = Object.assign({ cloud: 120, snowLine: -40, snowSpan: 40, lit: 1, treeTop: -1e3 }, P.air), sea = ctx.bbox.minY - A.cloud;
  ctx.cloudLevel = sea;
  // the cloud is the mist every alpine shader shares: under its level the air thickens into it
  const mistCol = ctx.PAL.fog.clone().lerp(ctx.PAL.skyAmb, 0.5).lerp(ctx.PAL.horizonSun, 0.18).multiplyScalar(0.8);
  const air = { mistY: sea + 46, mistH: 58, mistK: 0.012, mistMax: 0.94, mistCol, snowLine: ctx.bbox.minY + A.snowLine, snowSpan: A.snowSpan, snowY: ctx.bbox.minY + A.snowLine - 6, treeTop: ctx.bbox.minY + A.treeTop, lit: A.lit, sea };
  // the lakes: where each lies and its level (the land is pressed flat there)
  const lakes = (P.lakes || []).map(([s, hd, off, r, under]) => { const i = Math.floor(T.wrapS(s) / T.step) % n, sg = hd === 'up' ? (upL[i] > 0 ? 1 : -1) : hd === 'down' ? (upL[i] > 0 ? -1 : 1) : hd, p = T.point(s, sg * (T.half[i] + 0.6 + off)); return { x: p[0], z: p[2], r, y: T.y[i] - under, s, i }; });
  // the pads: where a house or a station is to stand the land is levelled for it (at the road's height, a step up when it stands well back on the uphill hand)
  const PAD = { hut: 11, hospice: 16, station: 15, radome: 12, observatory: 17, groomer: 6, arch: 6.5, flags: 3.2 };
  const pads = (Marks.MARKS[ctx.course.id] || []).filter((m) => PAD[m[0]]).map(([kind, s, hd, off]) => { const i = Math.floor(T.wrapS(s) / T.step) % n, uph = upL[i] > 0 ? 1 : -1, sg = hd === 'up' ? uph : hd === 'down' ? -uph : hd, p = T.point(s, sg * (T.half[i] + 0.6 + off)); return { x: p[0], z: p[2], r: PAD[kind], y: T.y[i] - 0.6 + (sg === uph && off > 20 ? 2.5 : 0) }; });
  return (ctx.alp = { P, F, biome, up, down, both, ice, upL, open, air, lakes, pads, Fm: null, cuts: null });
}
// which hand of sample i the point (x, z) lies on: +1 the left
export const handOf = (T, i, x, z) => ((x - T.x[i]) * T.tz[i] - (z - T.z[i]) * T.tx[i] >= 0 ? 1 : -1);
export const idx = (T, s) => Math.floor(T.wrapS(s) / T.step) % T.n;

// ---------------------------------------------------------------- the land
export function terrain(ctx) {
  const AL = plan(ctx), T = ctx.track, n = T.n, { F, P } = AL, FP = P.field, sea = AL.air.sea;
  let Fm = null, FB = null;
  // the massif's height at the road, spread over the land exactly as the core spreads the road's own heights (its
  // membrane), so the difference is nothing on the road and grows into the mountain away from it
  const init = () => {
    const { x0, z0, ext } = ctx.terrainBox, MG = 48, mc = ext / MG, pts = [];
    for (let i = 0; i < n; i += 8) pts.push(T.x[i], T.z[i], F(T.x[i], T.z[i]));
    Fm = new Float32Array((MG + 1) * (MG + 1));
    for (let j = 0; j <= MG; j++) for (let i = 0; i <= MG; i++) { const x = x0 + i * mc, z = z0 + j * mc; let sw = 0, sy = 0; for (let k = 0; k < pts.length; k += 3) { const d2 = (pts[k] - x) ** 2 + (pts[k + 1] - z) ** 2 + 900, w = 1 / (d2 * d2); sw += w; sy += w * pts[k + 2]; } Fm[j * (MG + 1) + i] = sy / sw; }
    FB = { x0, z0, mc, MG }; AL.Fm = FmAt;
  };
  const FmAt = (x, z) => { const { x0, z0, mc, MG } = FB, gx = Math.min(MG - 1e-3, Math.max(0, (x - x0) / mc)), gz = Math.min(MG - 1e-3, Math.max(0, (z - z0) / mc)), i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, W = MG + 1; return (Fm[j * W + i] * (1 - fx) + Fm[j * W + i + 1] * fx) * (1 - fz) + (Fm[(j + 1) * W + i] * (1 - fx) + Fm[(j + 1) * W + i + 1] * fx) * fz; };
  const WHITE = [1, 1, 1], s = FP.seed;
  return {
    margin: 560, blend: 11, moundColor: '#ffffff',
    height(x, z, mem, e, i) {
      if (!Fm) init();
      let h = mem + (F(x, z) - FmAt(x, z)) * sstep(0, 38, e) + (fbm(x * 0.021, z * 0.021) - 0.5) * 6 * sstep(3, 30, e);
      // peaks stand up out of the land away from the road; a ridge road's land falls away on both hands
      // (on the downhill hand they keep their distance: the road looks out over the cloud)
      const pk = Math.max(0, ridge(x * 0.0023 + s * 5, z * 0.0023 - s * 2) - 0.4) / 0.6, upSide = i < 0 || handOf(T, i, x, z) * AL.upL[i] > 0;
      h += FP.peaks * pk * pk * (3 - 2 * pk) * 240 * (upSide ? sstep(70, 250, e) : sstep(240, 470, e));
      if (!upSide && !FP.fall) h -= (FP.open ?? 60) * sstep(20, 230, e) * (0.5 + fbm(x * 0.005 - s, z * 0.005));
      if (FP.fall) h -= FP.fall * sstep(14, 250, e) * (0.55 + 0.9 * fbm(x * 0.004 + s, z * 0.004));
      // far out the land goes under the cloud: what is left stands in it as islands
      h -= sstep(330, 760, e) * 210;
      if (i >= 0 && e < 118) {
        const hand = handOf(T, i, x, z), uphill = hand * AL.upL[i] > 0, fade = 1 - sstep(55, 116, e);
        h += uphill ? AL.up[i] * sstep(3.6, 10.5, e) * fade : -AL.down[i] * sstep(4.6, 17, e) * fade;
        h -= AL.both[i] * sstep(4.6, 21, e) * fade;
      }
      for (const L of AL.lakes) { const d = Math.hypot(x - L.x, z - L.z); if (d < L.r * 1.9) h += (L.y - 0.5 - 0.9 * (1 - Math.min(1, d / L.r)) - h) * (1 - sstep(L.r * 0.9, L.r * 1.9, d)); }
      for (const L of AL.pads) { const d = Math.hypot(x - L.x, z - L.z); if (d < L.r * 1.7) h += (L.y - h) * (1 - sstep(L.r * 0.95, L.r * 1.7, d)); }
      // by the road the land may not fall faster than its own cells can carry (a coarse cell hung the road's edge on the medium tier)
      if (i >= 0) { const cell = ctx.terrainBox.cell * 1.5; if (e < cell) h = Math.max(h, T.y[i] - 0.6 - 3.6 * cell / Math.max(1, cell - e + 0.6)); } // (1.5: a cell's diagonal)
      return Math.max(sea - 34, h);
    },
    // the land is painted white: its vertex colour is then the baked light alone, and the material paints the snow,
    // the rock and the ice per pixel (summitart.js)
    albedo() { return WHITE; },
    material(c, g) {
      g.computeVertexNormals();
      const p = g.attributes.position, nm = g.attributes.normal, cnt = p.count, aG = new Float32Array(cnt * 3), aB = new Float32Array(cnt * 2), A = AL.air, gs = P.glacier === 'up' ? 1 : -1;
      for (let k = 0; k < cnt; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k), nr = c.nearRoad(x, z, 3), e = nr ? Math.max(0, nr.d - T.half[nr.i] - 0.6) : 400;
        let ice = 0;
        if (nr && e < 340) { const uph = handOf(T, nr.i, x, z) * AL.upL[nr.i] > 0 ? 1 : -1; if (uph === gs) ice = AL.ice[nr.i] * sstep(13, 34, e) * (1 - sstep(230, 330, e)) * (1 - sstep(0.3, 0.5, 1 - nm.getY(k))); }
        aG[k * 3] = y - c.memAt(x, z); aG[k * 3 + 1] = Math.min(400, e); aG[k * 3 + 2] = ice;
        aB[k * 2] = Math.max(-1, Math.min(1, (y - A.snowLine) / A.snowSpan)); aB[k * 2 + 1] = 1 - sstep(A.treeTop - 8, A.treeTop + 10, y);
      }
      g.setAttribute('aG', new THREE.BufferAttribute(aG, 3)); g.setAttribute('aB', new THREE.BufferAttribute(aB, 2));
      // the baked light, softened: the land's cells are some 15 m, and on snow a shadow's edge showed as single lit triangles
      { const col = g.attributes.color.array, N1 = Math.round(Math.sqrt(cnt)); if (N1 * N1 === cnt) for (let pass = 0; pass < 2; pass++) { const src = Float32Array.from(col); for (let j = 1; j < N1 - 1; j++) for (let i = 1; i < N1 - 1; i++) { const k = (j * N1 + i) * 3; for (let q = 0; q < 3; q++) col[k + q] = src[k + q] * 0.4 + (src[k - 3 + q] + src[k + 3 + q] + src[k - N1 * 3 + q] + src[k + N1 * 3 + q]) * 0.15; } } }
      return SA.terrainMaterial(c, A, { hi: c.tier >= 2, flow: P.flow || [1, 0] });
    },
  };
}

// ---------------------------------------------------------------- the dressing
export function dress(ctx) { plan(ctx); }
export function lampsFull(ctx) { plan(ctx); Marks.lamps(ctx); }
export function dressFull(ctx) {
  const AL = plan(ctx), t0 = performance.now(), ms = {}; let tl = t0; const lapT = (k) => { const t = performance.now(); ms[k] = Math.round(t - tl); tl = t; };
  const R = ctx.R2, T = ctx.track, h = ctx.hAt, hi = ctx.tier >= 2, A = AL.air, rockMat = SA.rockMaterial(ctx, A, { hi }), F = new Rock.Faces(ctx), free = D.occupancy(ctx);
  const steep = (x, z, d = 5) => Math.abs(h(x + d, z) - h(x - d, z)) + Math.abs(h(x, z + d) - h(x, z - d));
  AL.rockMat = rockMat; AL.faces = F; AL.names = [];
  // the rock: cut faces along the uphill hand, then what stands there once (so the rest stands round it)
  Rock.cuts(ctx, F); lapT('cuts');
  const I = new Rock.Faces(ctx); AL.ice3 = I; // the ice's own faces (summitart.js iceMaterial)
  AL.snow = Ice.snowMesh(); // the built snow's own mesh (banks, cornices, drifts)
  AL.names.push(...Marks.build(ctx, { free, F, I })); lapT('marks');
  // crags: masses of rock in beds standing out of the steep and along the crests
  { const { x0, z0, ext } = ctx.terrainBox, want = hi ? 46 : 20; let got = 0;
    for (let t = 0; t < want * 40 && got < want; t++) {
      const x = x0 + R() * ext, z = z0 + R() * ext, e = ctx.edge(x, z); if (e < 26 || e > 420) continue;
      const st = steep(x, z, 9), y = h(x, z); if (st < 9 || y < A.sea + 30) continue;
      const big = Math.min(0.5 + R() * R() * 1.7 + Math.min(1.2, e / 300), e < 90 ? 1.15 : 9), rx = (4 + R() * 5) * big, rz = rx * (1.3 + R() * 1.6), ht = (8 + R() * 14) * big;
      if (!ctx.clear(x, z, rz * 1.2, 4) || !free(x, z, rz)) continue;
      crag(F, { x, y: ctx.ground(x, z, rz) - 3, z, rx, rz, h: ht + 3, sides: Math.round(9 + 2 * big), beds: Math.max(4, Math.round(ht / 4.5)), crest: 0.3 + R() * 0.4, lean: [(R() - 0.5) * ht * 0.25, (R() - 0.5) * ht * 0.25], rot: R() * 3.14, seed: t * 1.37 + 2 });
      free.take(x, z, rz); ctx.placed.push({ x, z, r: rz, y0: y, what: 'smt-crag', skip: true }); got++;
    } }
  // boulders: talus under the cuts, erratics on the snow, blocks on the steep
  const rocks = [];
  for (let s = 0; s < T.length; s += 3.5) {
    const i = Math.floor(s / T.step) % T.n;
    for (const [q, sg] of [[0, 1], [1, -1]]) {
      const Hc = AL.cutH[q][i];
      if (Hc > 3 && R() < 0.5) { const p = T.point(s, sg * (T.half[i] + 0.6 + 1.9 + R() * 1.4)); if (ctx.clear(p[0], p[2], 0.5, 0.5) && free(p[0], p[2], 0.5)) rocks.push([p[0], p[2], 0.25 + R() * R() * 0.9, 0.6 + R() * 0.4, 0.9]); }
      else if (Hc < 0.5 && R() < (AL.biome[i] === SB.cliff || AL.biome[i] === SB.treeline ? 0.3 : 0.1)) { const e = 4 + R() * 16, p = T.point(s, sg * (T.half[i] + 0.6 + e)), r = 0.5 + R() * R() * 2.4; if (ctx.clear(p[0], p[2], r, 1) && ctx.edge(p[0], p[2]) > e * 0.7 && free(p[0], p[2], r)) rocks.push([p[0], p[2], r, 0.55 + R() * 0.5, 0.95]); }
    }
  }
  { const { x0, z0, ext } = ctx.terrainBox, want = hi ? 700 : 220; let got = 0;
    for (let t = 0; t < want * 12 && got < want; t++) { const x = x0 + R() * ext, z = z0 + R() * ext, e = ctx.edge(x, z); if (e < 4 || e > 330) continue; const st = steep(x, z, 6); if (st < 6.5 || h(x, z) < A.sea + 20) continue; const r = 1.2 + R() * R() * 4.5; if (!ctx.clear(x, z, r, 3) || !free(x, z, r)) continue; rocks.push([x, z, r, 0.6 + R() * 0.5, 0.9]); got++; } }
  rocks.push(...(AL.extraRocks || []));
  Rock.boulders(ctx, SA.rockMaterial(ctx, A, { hi, photo: 'rock_boulder_dry' }), rocks, 'smt-rocks'); lapT('rocks');
  // snow and ice: the plough's banks along the road, cornices on the ridge, the glacier's seracs, icicles
  const iceStats = Ice.build(ctx, { free, F, I }); lapT('ice');
  { const m = F.mesh(rockMat, 'smt-cuts'); if (m) ctx.root.add(m); }
  { const m = I.mesh(SA.iceMaterial(ctx, A, { hi }), 'smt-ice'); if (m) { ctx.root.add(m); } }
  { const m = AL.snow.mesh(SA.snowMaterial(ctx, A, { hi }), 'smt-snow'); if (m) ctx.root.add(m); }
  // what grows: dwarf firs and larch, at the tree line only
  const flora = Marks.treeline(ctx, { free }); lapT('flora');
  // the sea of cloud, and the cloud standing up out of it in the cols and against the walls
  SA.cloudSea(ctx, { level: A.sea, lit: A.lit, hi });
  const bank = [];
  for (let t = 0; t < 900 && bank.length < (hi ? 16 : 0); t++) // (high and up: on a phone these wide sheets are fill it has no room for) { const { x0, z0, ext } = ctx.terrainBox, x = x0 + R() * ext, z = z0 + R() * ext, e = ctx.edge(x, z), y = h(x, z); if (e < 90 || y > A.sea + 26 || y < A.sea - 20) continue; bank.push([x, A.sea + 4, z]); }
  D.plumes(ctx, bank, { per: 3, height: 14, speed: 0.01, size: [50, 100], wind: [2.4, 0, 1], tint: [A.mistCol.r * 1.5, A.mistCol.g * 1.5, A.mistCol.b * 1.5], alpha: 0.1, name: 'cloud-banks' });
  // the air: snow on the wind, spindrift streaming off the crests, the aurora, the dawn's shafts
  D.drift(ctx, { kind: 'snow', count: hi ? 460 : 200, box: [64, 10, 64], lo: -0.5, size: 0.085, wind: [7.5, -0.6, 2.7], tint: [0.6, 0.6, 0.78], colors: [[1, 1, 1]] });
  { const crest = [];
    for (let t = 0; t < 1400 && crest.length < (hi ? 34 : 8); t++) { const s2 = R() * T.length, i = Math.floor(s2 / T.step) % T.n, sg = R() < 0.5 ? 1 : -1, p = T.point(s2, sg * (T.half[i] + 34 + R() * 150)), x = p[0], z = p[2], y = h(x, z); if (ctx.edge(x, z) < 30) continue; // (well off the road: over the lane it washed the picture)
      // a crest: the land falls away downwind of it
      if (y - h(x + SA.WIND[0] * 16, z + SA.WIND[1] * 16) < 5 || y - h(x - SA.WIND[0] * 12, z - SA.WIND[1] * 12) < -1 || y < T.y[i] - 6) continue; crest.push([x, y + 0.8, z]); }
    const sk = ctx.PAL.skyAmb; D.plumes(ctx, crest, { per: hi ? 7 : 5, height: 5, speed: 0.22, size: [3, 16], wind: [SA.WIND[0] * 20, -1.2, SA.WIND[1] * 20], tint: [0.3 + sk.r * 0.5, 0.3 + sk.g * 0.5, 0.34 + sk.b * 0.5], alpha: 0.1, name: 'spindrift' }); }
  if (AL.P.aurora) SA.aurora(ctx, AL.P.aurora);
  RAYS.on = 1; RAYS.owner = ctx.root; RAYS.dir.copy(ctx.sun).normalize(); RAYS.col.copy(ctx.PAL.horizonSun); RAYS.k = 0.6;
  ctx.disposables.push({ dispose() { if (RAYS.owner === ctx.root) { RAYS.on = 0; RAYS.owner = null; } } });
  D.lampPools(ctx, { k: 0.3 });
  lapT('air'); ctx.root.userData.alp = { names: AL.names, stats: { rocks: rocks.length, ice: iceStats, flora }, ms }; // what this lap carries (the tests print it)
  ctx.root.userData.placed = ctx.placed.filter((q) => /^smt-(hut|hospice|arch|cross|radome|observatory|station|groomer|flagmast|blade|exploder|gallery|pylon)$/.test(q.what)); // (tools/test/summit.mjs looks at each)
}
// the far ranges (alpineair.js): four standing out of the sea of cloud, seeded per course so no two skylines match;
// the horn stands over the way uphill. Snow to their feet, no forest.
export function far(ctx) {
  const AL = plan(ctx), P = AL.P, s = P.field.seed, az = Math.atan2(P.field.dir[0], P.field.dir[1]), c = AL.air.sea;
  Air.ranges(ctx, [
    { r: 1500, base: c - 30, top: 420, jag: 1, snow: c + 150, forest: -1e4, haze: 0.34, seed: s + 1.3, open: 0.45, wave: 1.3 },
    { r: 1900, base: c - 20, top: 760, jag: 1, snow: c + 120, forest: -1e4, haze: 0.48, seed: s + 4.1, open: 0.5, horn: [az + 0.3, 0.42] },
    { r: 2350, base: c - 10, top: 900, jag: 0, flat: 0.62, snow: c + 60, forest: -1e4, haze: 0.62, seed: s + 8.2, open: 0.55 },
    { r: 2800, base: c, top: 1150, jag: 1, snow: c + 100, forest: -1e4, haze: 0.8, seed: s + 12.9, open: 0.6, wave: 1.6 },
  ].filter((L, k) => ctx.tier >= 2 || k === 1 || k === 3), { lite: ctx.tier < 2 }); // medium: the main range and the far teeth
  return [];
}
