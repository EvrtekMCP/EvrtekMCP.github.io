// DEGEN DRIFT: the canyon rebuilt (ruling 54; Evrtek 12-01: the docks "feel like they didn't get an uplift", and the
// same goes for the canyon). Medium tier and up, World detail Full; the low tier and Classic keep 11-26's canyon
// exactly (canyon.js). The mountain's recipe with a desert table: a plan along each lap (stretches a player can name:
// the open flat, the wash, the road cut, the slot, the bench under the wall, the badlands, the town), a land of its own
// beside the road (walls that step up, drops into washes, rubble aprons under every mesa, tablelands climbing in the
// column's own benches), rock built on top of it (canyonrock.js), what grows (canyonflora.js), what stands there
// once (canyonmarks.js, canyonkit.js) and the air (canyonair.js). The materials are canyonart.js.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { sstep, fbm, vnoise } from '../world.js?v=1.2.8';
import * as ART from './canyonart.js?v=1.2.8';
import * as Rock from './canyonrock.js?v=1.2.8';
import * as Flora from './canyonflora.js?v=1.2.8';
import * as Air from './canyonair.js?v=1.2.8';
import * as Marks from './canyonmarks.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import { RAYS } from '../post.js?v=1.2.8';

export const on = (ctx) => !!ctx.full && ctx.tier >= 1;
export const BIOME = { flat: 0, wash: 1, cut: 2, town: 3, slot: 4, bench: 5, badland: 6 };
// what each stretch asks of the land beside the road, in metres: [a wall on the stretch's hand, a wall on the other,
// a drop on its hand, a drop on the other]
const STEP = [[0, 0, 0, 0], [0, 0, 5.5, 0], [8, 6.5, 0, 0], [0, 0, 0, 0], [25, 21, 0, 0], [17, 0, 0, 10], [3.4, 2.6, 0, 0]];

// ---------------------------------------------------------------- each course's plan
// stretches: [from s, to s, biome, hand: 'in' (toward the middle of the lap), 'out', or +1 the left / -1 the right]
// table: the tablelands (thr: how much of the far land they take, lower = more; near/far: metres from the road where
//   they begin and stand whole; bias: the way they lie, x z; tiers: 1 the great cliff and its cap, 2 the upper wall too)
// masses: named mesas and buttes [s, hand, metres out, { rx, rz, top, ... }]; extra: how many more are scattered
// air: the dust (its level over the road's lowest point, its thickness); look: what the course changes of the region's
export const PLANS = {
  'red-mesa': { // the open desert under the great mesas, a low sun
    seed: 3.1, grid: [3, 3], // (grid: with the mesh's lines here the stretch at s 1231-1242 keeps its shoulder over the one 8 m below it: the audit is clean on medium and high)
    stretches: [[0, 240, 'town', 'out'], [240, 470, 'flat', 'out'], [470, 650, 'wash', 'in'], [650, 800, 'cut', 'out'], [800, 1010, 'flat', 'out'], [1010, 1200, 'bench', 'out'], [1200, 1500, 'badland', 'out'], [1500, 1700, 'flat', 'out'], [1700, 1921, 'wash', 'out']],
    table: { thr: 0.6, near: 230, far: 420, bias: [-0.55, 0.83], tiers: 1 },
    masses: [[330, 'out', 120, { rx: 30, rz: 22, top: 81 }], [400, 'out', 210, { rx: 17, rz: 13, top: 74 }], [900, 'out', 150, { rx: 75, rz: 48, top: 82 }], [1790, 'in', 24, { rx: 12, rz: 10, top: 62, apron: 16 }], [1560, 'out', 130, { rx: 20, rz: 15, top: 80 }]],
    extra: { mesas: 3, buttes: 7 }, rail: { s: 1100, hand: 'out', dist: 110 },
    air: { dust: 12, dustK: 0.0015 },
    look: { skyFull: { scale: 0.1, cover: [0.46, 0.7], k: 0.85, hi: 0.66, rays: 0.5 }, sky: { clouds: 0.75, stars: 0.5 } },
  },
  'dust-devil': { // two cutbacks up the wall through the hoodoos, a dustier, more golden hour
    seed: 8.4,
    stretches: [[0, 225, 'flat', 'out'], [225, 420, 'bench', 'in'], [420, 760, 'badland', 'out'], [760, 960, 'bench', 'out'], [960, 1320, 'cut', 'out'], [1320, 1583, 'wash', 'out']],
    table: { thr: 0.52, near: 170, far: 330, bias: [0.2, 0.98], tiers: 1 },
    masses: [[120, 'out', 150, { rx: 24, rz: 18, top: 78 }], [860, 'out', 120, { rx: 42, rz: 30, top: 81 }]],
    extra: { mesas: 2, buttes: 6 },
    air: { dust: 20, dustK: 0.0034 },
    look: { pal: { zenith: '#2a1030', sky: '#6a2a52', horizonAway: '#d8605a', horizonSun: '#ffc060', fog: '#96504e', fogSun: '#ffb468', skyAmb: '#a06a84', sunLight: '#ffc084' }, sun: [0.5, 0.19, -0.85], sunK: 1.6, ambK: 0.62, fogDensity: 0.0026, sky: { disc: 0.11, clouds: 0.6, stars: 0.15 }, skyFull: { scale: 0.13, cover: [0.5, 0.74], k: 0.7, hi: 0.6, lit: '#ffc878', shadow: '#6a2c4a', rays: 0.6 } },
  },
  'scorpion-gulch': { // the slot and the gulch, later: the sun on the rim, the first stars
    seed: 14.7,
    stretches: [[0, 200, 'wash', 'in'], [200, 430, 'slot', 'out'], [430, 640, 'bench', 'out'], [640, 900, 'cut', 'out'], [900, 1300, 'town', 'out'], [1300, 1700, 'flat', 'out'], [1700, 1937, 'slot', 'out']],
    table: { thr: 0.48, near: 150, far: 300, bias: [-0.8, 0.6], tiers: 2 },
    masses: [[1100, 'out', 170, { rx: 34, rz: 24, top: 81 }]],
    extra: { mesas: 2, buttes: 5 }, rail: { s: 1480, hand: 'out', dist: 95, gulch: 11 },
    air: { dust: 10, dustK: 0.0019 },
    look: { pal: { zenith: '#140828', sky: '#3a1450', horizonAway: '#a83a5e', horizonSun: '#ff9a44', fog: '#5e2c50', fogSun: '#f08456', skyAmb: '#74508c', groundAmb: '#3a1c2a', sunLight: '#ffa26a' }, sun: [0.6, 0.085, -0.8], sunK: 1.35, ambK: 0.62, sky: { disc: 0.13, clouds: 0.8, stars: 0.9 }, skyFull: { scale: 0.09, cover: [0.5, 0.72], k: 0.8, hi: 0.6, shadow: '#3a1644', lit: '#ff8a50', rays: 0.35 } },
  },
  'snakebite-spine': { // the afterglow: the sun gone under, a band of fire along the horizon, a moon and all the stars
    seed: 21.3,
    stretches: [[0, 80, 'flat', 'out'], [80, 690, 'badland', 'out'], [690, 900, 'slot', 'out'], [900, 1450, 'bench', 'in'], [1450, 1805, 'flat', 'out']],
    table: { thr: 0.55, near: 200, far: 380, bias: [-0.9, -0.3], tiers: 2 },
    masses: [[1200, 'out', 160, { rx: 26, rz: 19, top: 80 }]],
    extra: { mesas: 2, buttes: 6 },
    air: { dust: 9, dustK: 0.0013 },
    look: { pal: { zenith: '#070620', sky: '#1c1048', horizonAway: '#5a2a6e', horizonSun: '#ff7a3c', sunCore: '#ffd8a0', fog: '#3a2056', fogSun: '#c85a50', skyAmb: '#5a52a0', groundAmb: '#221630', sunLight: '#ff8e62', asphalt: '#46424e' }, sun: [0.62, 0.035, -0.78], sunK: 0.95, ambK: 0.92, fogDensity: 0.0017,
      sky: { disc: 0.1, clouds: 0.9, stars: 1.5, moon: [-0.5, 0.42, 0.6], moonSize: 0.04 }, skyFull: { scale: 0.08, cover: [0.54, 0.76], k: 0.6, hi: 0.5, shadow: '#1a1238', lit: '#ff6a4a', rays: 0.25, halo: 0.2 } },
  },
};
// the course's own look over the region's (canyon.js look(): only where this is built)
export function lookFor(base, course) {
  const L = (PLANS[course.id] || {}).look; if (!L) return base;
  return Object.assign({}, base, L, { pal: Object.assign({}, base.pal, L.pal), sky: Object.assign({}, base.sky, L.sky), skyFull: Object.assign({}, base.skyFull, L.skyFull) });
}

const blur = (a, r) => { const n = a.length; for (let pass = 0; pass < 2; pass++) { const c = Float32Array.from(a); for (let i = 0; i < n; i++) { let s = 0; for (let k = -r; k <= r; k++) s += c[(i + k + n) % n]; a[i] = s / (2 * r + 1); } } };
// which hand of sample i the point (x, z) lies on: +1 the left
export const handOf = (T, i, x, z) => ((x - T.x[i]) * T.tz[i] - (z - T.z[i]) * T.tx[i] >= 0 ? 1 : -1);

// the plan as arrays along the road (made once per world, before the land)
export function plan(ctx) {
  if (ctx.alp) return ctx.alp;
  const tP = performance.now(), T = ctx.track, n = T.n, P = PLANS[ctx.course.id] || PLANS['red-mesa'], { cx, cz } = ctx.bbox, idx = (s) => Math.floor(T.wrapS(s) / T.step) % n;
  const biome = new Uint8Array(n), hand = new Int8Array(n).fill(1), upW = [new Float32Array(n), new Float32Array(n)], dn = [new Float32Array(n), new Float32Array(n)], open = [new Uint8Array(n), new Uint8Array(n)];
  for (const [a, b, name, hd] of P.stretches) {
    let toC = 0; for (let s = a; s < b; s += T.step) { const i = idx(s); toC += handOf(T, i, cx, cz); } // > 0: the lap's middle lies on the left hand of most of the stretch
    const sg = hd === 'in' ? (toC >= 0 ? 1 : -1) : hd === 'out' ? (toC >= 0 ? -1 : 1) : hd;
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
  const A = Object.assign({ dust: 12, dustK: 0.0016 }, P.air), PAL = ctx.PAL;
  const air = { mistY: ctx.bbox.minY + A.dust, mistH: 44, mistK: A.dustK, mistMax: 0.6, mistCol: PAL.fogSun.clone().lerp(PAL.fog, 0.45).multiplyScalar(0.62), far: ctx.tier >= 2 ? 250 : 135 };
  return (ctx.alp = { P, biome, hand, upW, dn, open, air, idx, masses: [], S: ART.column(), tm: { t0: tP, plan: Math.round(performance.now() - tP), height: 0 } });
}
// the stretch a point belongs to (-1: wild land, far from any road)
export function biomeAt(ctx, x, z, reach = 150) { const nr = ctx.nearRoad(x, z, 3); return nr && nr.d < reach ? ctx.alp.biome[nr.i] : -1; }

// the tablelands' profile: how high the land stands for a share k of the way in (the column's own benches)
const PROF = [[0, 4], [0.3, 22], [0.44, 64], [0.6, 73], [0.66, 81], [0.8, 85], [0.9, 104], [0.96, 146], [1, 150]];
const prof = (k, tiers) => { if (tiers < 2) k *= 0.8; for (let q = 1; q < PROF.length; q++) if (k <= PROF[q][0]) { const a = PROF[q - 1], b = PROF[q]; return a[1] + (b[1] - a[1]) * (k - a[0]) / (b[0] - a[0]); } return 150; };

// ---------------------------------------------------------------- the land
const BLEND = 11; // metres over which the core eases the land from a road's level to this file's heights
export function terrain(ctx) {
  const AL = plan(ctx), T = ctx.track, P = AL.P, s = P.seed, { cx, cz } = ctx.bbox, TB = P.table; let ready = false;
  const tableK = (x, z, e) => { if (e < TB.near) return 0; const m = fbm(x * 0.0017 + s, z * 0.0017 - s, 3) + ((x - cx) * TB.bias[0] + (z - cz) * TB.bias[1]) / 600 * 0.13; return sstep(TB.thr, TB.thr + 0.15, m) * sstep(TB.near, TB.far, e); };
  const washAt = (x, z) => sstep(0.9, 0.975, 1 - Math.abs(2 * vnoise(x * 0.0042 + s * 2, z * 0.0042 - s) - 1) + (fbm(x * 0.02, z * 0.02) - 0.5) * 0.04);
  // under each mass: a cone of its own rubble up to the foot of its cliff; inside the big ones the land stands
  // nearly as high as they do (so they shade the desert behind them when the light is baked)
  const underMass = (x, z, h, out) => {
    out[0] = h; out[1] = 0;
    for (const M of AL.masses) {
      const dx = x - M.x, dz = z - M.z; if (Math.abs(dx) > M.reach || Math.abs(dz) > M.reach) continue;
      const lx = (dx * M.c + dz * M.s) / M.rx, lz = (-dx * M.s + dz * M.c) / M.rz, dnn = Math.hypot(lx, lz) / Rock.outline(M.seed, M.lobe, Math.atan2(lz, lx)), d = (dnn - 1) * Math.min(M.rx, M.rz);
      if (d > M.apron) continue;
      if (d > 0) { const k = 1 - d / M.apron, ah = M.foot - h; if (ah > 0) { out[0] = Math.max(out[0], h + ah * Math.pow(k, 1.25)); out[1] = Math.max(out[1], sstep(0.04, 0.45, k)); } }
      else { out[0] = Math.max(out[0], M.foot + (M.core ? (M.top - 10 - M.foot) * sstep(0.72, 0.45, dnn) : 0)); out[1] = 1; }
    }
    return out;
  };
  // No road left hanging: beside ANY part of the road (not only the nearest) the land falls away no faster than a
  // bank can stand, so where one stretch runs close above another the upper one keeps its shoulder (RED MESA had
  // seven such samples at s 1231-1234 on the medium tier's coarser land since 11-29: the stretch at s 881 runs 8 m
  // below it, 35 m off)
  const RC = 24, RGrid = new Map();
  const shoulder = (x, z, h) => { const gx = Math.floor(x / RC), gz = Math.floor(z / RC); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = RGrid.get((gx + a) * 7919 + gz + b); if (L) for (const j of L) { const d = Math.hypot(T.x[j] - x, T.z[j] - z) - T.half[j]; if (d < 26) { const fl = T.y[j] - 0.6 - 0.36 * Math.max(0, d - 2); if (fl > h) h = fl; } } } return h; };
  const init = () => { ready = true; for (let j = 0; j < T.n; j += 2) { const key = Math.floor(T.x[j] / RC) * 7919 + Math.floor(T.z[j] / RC); if (!RGrid.has(key)) RGrid.set(key, []); RGrid.get(key).push(j); } AL.rail = planRail(ctx, AL); AL.masses = planMasses(ctx, AL, tableK); AL.washAt = washAt; AL.tableK = tableK; AL.underMass = underMass; };
  const WHITE = [1, 1, 1], um = [0, 0];
  return {
    margin: 560, blend: BLEND, shiftX: (P.grid || [0, 0])[0], shiftZ: (P.grid || [0, 0])[1], // (grid: the land's mesh moved a few metres, where its lines fall badly between two stretches of road)
    height(x, z, mem, e, i) {
      if (!ready) { const t0 = performance.now(); init(); AL.tm.init = Math.round(performance.now() - t0); }
      const tH = performance.now();
      // the floor: the road's own heights spread over the land, long swells, small folds
      let h = mem + (fbm(x * 0.004 + s, z * 0.004, 3) - 0.5) * 13 * sstep(24, 220, e) + (fbm(x * 0.021, z * 0.021) - 0.5) * 3 * sstep(3, 30, e);
      const k = tableK(x, z, e);
      h -= 4.4 * washAt(x, z) * sstep(16, 46, e) * (1 - sstep(0, 0.1, k));
      if (AL.rail) { // the railroad: the land graded to its line, and the gulch its trestle crosses
        const RL = AL.rail, dx = x - RL.mx, dz = z - RL.mz, al = Math.abs(dx * RL.ux + dz * RL.uz), ac = Math.abs(dz * RL.ux - dx * RL.uz);
        if (ac < 130) { h += (RL.deck - 1.3 - h) * (1 - sstep(5, 17, ac)) * (RL.gulch ? sstep(30, 46, al) : 1) * 0.9; h -= RL.gulch * (1 - sstep(14, 34, al)) * (1 - sstep(50, 125, ac)) * sstep(24, 54, e); }
      }
      if (k > 0) { const t = prof(k, TB.tiers) + (fbm(x * 0.013, z * 0.013) - 0.5) * 5 * sstep(0.02, 0.2, k); if (t > h) h += (t - h) * sstep(0, 0.06, k); }
      h = underMass(x, z, h, um)[0];
      if (i >= 0 && e < 118) { const q = handOf(T, i, x, z) > 0 ? 0 : 1, fade = 1 - sstep(55, 116, e); h += AL.upW[q][i] * sstep(3.6, 10.5, e) * fade - AL.dn[q][i] * sstep(4.6, 17, e) * fade; }
      if (e < 30 && i >= 0) { // (the core then eases this height toward the NEAREST road's level: asked for more, so what is left after is the shoulder)
        const fl = shoulder(x, z, -1e9), nd = e + T.half[i], w = T.half[i] + 4.5, f = sstep(w, w + BLEND, nd), yr = T.y[i] - 0.6;
        if (fl > yr + (h - yr) * f && f > 0.04) h = yr + Math.min(90, (fl - yr) / f); else if (fl > h) h = fl;
      }
      AL.tm.height += performance.now() - tH;
      return h;
    },
    albedo() { return WHITE; }, // (white: the land's vertex colour is then the baked light alone; canyonart.js paints it per pixel)
    material(c, g) {
      const tM = performance.now(); AL.tm.land = Math.round(tM - AL.tm.t0);
      g.computeVertexNormals();
      const p = g.attributes.position, cnt = p.count, aG = new Float32Array(cnt * 3), aB = new Float32Array(cnt * 2), h = c.hAt;
      for (let v = 0; v < cnt; v++) {
        const x = p.getX(v), y = p.getY(v), z = p.getZ(v), nr = c.nearRoad(x, z, 3), e = nr ? Math.max(0, nr.d - T.half[nr.i] - 0.6) : 400, steep = Math.abs(h(x + 4, z) - h(x - 4, z)) + Math.abs(h(x, z + 4) - h(x, z - 4));
        let wash = washAt(x, z) * sstep(16, 46, e) * (1 - sstep(0, 0.1, tableK(x, z, e)));
        if (nr && e < 60) { const q = handOf(T, nr.i, x, z) > 0 ? 0 : 1; wash = Math.max(wash, sstep(1.5, 4.5, AL.dn[q][nr.i]) * sstep(11, 19, e) * (1 - sstep(40, 58, e)) * (AL.biome[nr.i] === BIOME.wash ? 1 : 0)); }
        aG[v * 3] = y - c.memAt(x, z); aG[v * 3 + 1] = Math.min(400, e); aG[v * 3 + 2] = wash;
        aB[v * 2] = Flora.cover(c, x, z, steep, nr && nr.d < 150 ? AL.biome[nr.i] : -1, wash); aB[v * 2 + 1] = underMass(x, z, y, um)[1];
      }
      g.setAttribute('aG', new THREE.BufferAttribute(aG, 3)); g.setAttribute('aB', new THREE.BufferAttribute(aB, 2));
      AL.tm.material = Math.round(performance.now() - tM); AL.tm.height = Math.round(AL.tm.height);
      return ART.terrainMaterial(c, AL.air, { hi: c.tier >= 2 });
    },
  };
}
// the railroad's line: straight, level, beside the road at the plan's place (or near it), wherever it stays clearest
// of every part of the road; { mx, mz (its point nearest the road), ux, uz (its way), deck (its height), gulch }
function planRail(ctx, AL) {
  const P = AL.P.rail; if (!P) return null; const T = ctx.track, { cx, cz } = ctx.bbox; let best = null;
  for (let ds = -200; ds <= 200; ds += 25) for (const more of [0, 25, 50, 80]) {
    const s = P.s + ds, i = AL.idx(s), toC = handOf(T, i, cx, cz), sg = P.hand === 'in' ? toC : -toC, m = T.point(s, sg * (T.half[i] + 0.6 + P.dist + more)), ux = T.tx[i], uz = T.tz[i]; let clr = 1e9;
    for (let d = -560; d <= 560; d += 14) clr = Math.min(clr, ctx.edge(m[0] + ux * d, m[2] + uz * d));
    if (clr > 28 && (!best || clr - more * 0.3 - Math.abs(ds) * 0.05 > best.score)) best = { mx: m[0], mz: m[2], ux, uz, score: clr - more * 0.3 - Math.abs(ds) * 0.05, deck: ctx.memAt(m[0], m[2]) + 1.3, gulch: P.gulch || 0 };
  }
  return best;
}
// the mesas and buttes, placed before the land is made (it heaps their rubble): the plan's named ones, then more
// wherever there is room and no tableland
function planMasses(ctx, AL, tableK) {
  const T = ctx.track, P = AL.P, R = D.rng(D.idSeed(ctx.course.id) ^ 0x51ab), out = [], { x0, z0, ext } = ctx.terrainBox;
  const add = (x, z, o) => {
    const fl = ctx.memAt(x, z), foot = Math.max(22, fl + 7), apron = Math.min(o.apron ?? 99, (foot - fl) / 0.6 + 4), rmax = Math.max(o.rx, o.rz) * 1.3, reach = rmax + apron + 4;
    if (AL.rail && Math.abs((z - AL.rail.mz) * AL.rail.ux - (x - AL.rail.mx) * AL.rail.uz) < rmax + apron + 10) return false;
    if (ctx.edge(x, z) < rmax + apron + 9 || out.some((M) => Math.hypot(M.x - x, M.z - z) < M.reach * 0.75 + reach * 0.75)) return false;
    const rot = o.rot ?? R() * 6.28; out.push(Object.assign({ x, z, rot, c: Math.cos(rot), s: Math.sin(rot), foot, apron, reach, core: Math.min(o.rx, o.rz) > 38, seed: 1 + R() * 90, lobe: o.lobe ?? 0.2 }, o)); return true;
  };
  for (const [s, hd, dist, o] of P.masses || []) for (let t = 0; t < 14; t++) {
    const ss = s + (t ? (R() - 0.5) * 50 : 0), i = AL.idx(ss), toC = handOf(T, i, ctx.bbox.cx, ctx.bbox.cz), sg = hd === 'in' ? toC : hd === 'out' ? -toC : hd;
    const p = T.point(ss, sg * (T.half[i] + 0.6 + dist + t * 8)); if (add(p[0], p[2], o)) break;
  }
  const sat = () => { for (const M of out.filter((m) => Math.min(m.rx, m.rz) > 26)) for (let k = 0, n = 1 + Math.floor(R() * 2.4); k < n; k++) { const a = R() * 6.28, d = 1.22 + R() * 0.2, rx = 4 + R() * 6, lx = Math.cos(a) * M.rx * d, lz = Math.sin(a) * M.rz * d, x = M.x + lx * M.c - lz * M.s, z = M.z + lx * M.s + lz * M.c; if (ctx.edge(x, z) < rx + 30) continue; const rot = R() * 6.28; out.push({ x, z, rot, c: Math.cos(rot), s: Math.sin(rot), rx, rz: rx * (0.6 + R() * 0.4), top: 52 + R() * 26, foot: M.foot, apron: 7, reach: rx * 1.3 + 12, core: false, seed: 1 + R() * 90, lobe: 0.16 }); } };
  for (const [n, rr, tops, lim] of [[P.extra.mesas, [50, 105], [81, 84], 560], [P.extra.buttes, [10, 24], [56, 81], 470]]) {
    let got = 0;
    for (let t = 0; t < n * 60 && got < n; t++) {
      const x = x0 + R() * ext, z = z0 + R() * ext, e = ctx.edge(x, z); if (e > lim || tableK(x, z, e) > 0.01) continue;
      const rx = rr[0] + R() * (rr[1] - rr[0]); if (add(x, z, { rx, rz: rx * (0.55 + R() * 0.5), top: tops[0] + R() * (tops[1] - tops[0]), lobe: rx > 40 ? 0.3 : 0.2 })) got++;
    }
  }
  sat();
  return out;
}

// ---------------------------------------------------------------- the dressing
export function dress(ctx) { plan(ctx); }
export function lampsFull(ctx) { plan(ctx); Marks.lamps(ctx); }
export function dressFull(ctx) {
  const AL = plan(ctx), t0 = performance.now(), ms = Object.assign({ toDress: Math.round(t0 - AL.tm.t0) }, AL.tm); let tl = t0; const lapT = (k) => { const t = performance.now(); ms[k] = Math.round(t - tl); tl = t; };
  const R = ctx.R2, T = ctx.track, h = ctx.hAt, hi = ctx.tier >= 2, S = AL.S, F = new Rock.Faces(ctx), rockMat = ART.rockMaterial(ctx, AL.air, { hi });
  AL.rockMat = rockMat; AL.faces = F; AL.names = []; AL.sparks = []; AL.cables = [];
  ctx.sunVis = sunReach(ctx, hi ? 128 : 96); // (every rock face and plant asks where the low sun reaches: answered from a grid, made once)
  const steep = (x, z, d = 5) => Math.abs(h(x + d, z) - h(x - d, z)) + Math.abs(h(x, z + d) - h(x, z - d));
  // the rock: the road's cuts and the slot's walls, then every mesa and butte on its rubble
  Rock.cuts(ctx, F);
  for (const M of AL.masses) {
    let y0 = M.foot - 6; const mn = Math.min(M.rx, M.rz);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832, o = Rock.outline(M.seed, M.lobe, a) * 1.08, lx = Math.cos(a) * M.rx * o, lz = Math.sin(a) * M.rz * o; y0 = Math.min(y0, h(M.x + lx * M.c - lz * M.s, M.z + lx * M.s + lz * M.c) - 2); }
    M.reached = Rock.mesa(F, S, { x: M.x, z: M.z, y0, top: M.top, rx: M.rx, rz: M.rz, rot: M.rot, seed: M.seed, lobe: M.lobe, sides: mn > 60 ? (hi ? 96 : 56) : mn > 30 ? (hi ? 60 : 40) : mn > 9 ? (hi ? 30 : 22) : 14, flute: mn > 30 ? 0.05 : 0.1, crown: M.top < 72 ? 0.7 : 0.3 });
    ctx.placed.push({ x: M.x, z: M.z, r: mn * 0.7, y0, what: 'cyn-mesa', skip: true });
  }
  lapT('rock');
  // what stands there once (before anything grows, so the desert grows round it)
  const free = D.occupancy(ctx); for (const M of AL.masses) free.take(M.x, M.z, Math.max(M.rx, M.rz) * 1.25);
  const n0 = ctx.placed.length; AL.names = Marks.build(ctx, { free, F }); lapT('marks');
  AL.where = ctx.placed.slice(n0).filter((q) => q.r >= 1.9 && !/cyn-(car|van|tent|trough|wagon|cart|booth|hoist|tipple|wing)/.test(q.what)).map((q) => [q.what, Math.round(q.x), Math.round(q.z)]); // (for the tests' lens)
  // hoodoos in the badlands and under the walls, boulders at the cuts' feet, talus on the steep and the aprons
  const rocks = [];
  for (let s2 = 0; s2 < T.length; s2 += 3.5) {
    const i = AL.idx(s2), b = AL.biome[i];
    for (const [q, sg] of [[0, 1], [1, -1]]) {
      const Hc = AL.cutH[q][i];
      if (Hc > 3 && R() < 0.5) { const p = T.point(s2, sg * (T.half[i] + 0.6 + 1.6 + R() * 1.6)); if (ctx.clear(p[0], p[2], 0.5, 0.5)) rocks.push([p[0], p[2], 0.25 + R() * R() * 0.9, 0.6 + R() * 0.4, 0.95]); }
      else if (Hc < 0.5 && R() < (b === BIOME.badland ? 0.5 : b === BIOME.bench || b === BIOME.wash ? 0.3 : 0.12)) { const e = 2.5 + R() * 16, p = T.point(s2, sg * (T.half[i] + 0.6 + e)), r = 0.4 + R() * R() * 2.2; if (ctx.clear(p[0], p[2], r, 1) && ctx.edge(p[0], p[2]) > e * 0.7 && free(p[0], p[2], r)) rocks.push([p[0], p[2], r, 0.55 + R() * 0.5, 1]); }
      if (b === BIOME.badland && R() < (hi ? 0.2 : 0.11)) { // a hoodoo, or a huddle of them
        const e = 5 + R() * R() * 60, p = T.point(s2, sg * (T.half[i] + 0.6 + e)), r = 1.1 + R() * 1.9;
        if (ctx.clear(p[0], p[2], r + 0.6, 1.4) && ctx.edge(p[0], p[2]) > e * 0.7 && free(p[0], p[2], r + 1) && !AL.underCut(p[0], p[2], ctx.edge(p[0], p[2]))) {
          for (let k = 0, m = 1 + Math.floor(R() * 3); k < m; k++) { const x = p[0] + (k ? (R() - 0.5) * r * 3.4 : 0), z = p[2] + (k ? (R() - 0.5) * r * 3.4 : 0), rr = r * (k ? 0.5 + R() * 0.4 : 1); if (k && !ctx.clear(x, z, rr + 0.5, 1.2)) continue; const g = ctx.ground(x, z, rr); Rock.hoodoo(F, S, { x, z, y0: g - 1.2, h: rr * (3.2 + R() * 2.6) + 1.2, r: rr, seed: x * 0.13 + z * 0.07, lean: [(R() - 0.5) * rr * 0.6, (R() - 0.5) * rr * 0.6] }); free.take(x, z, rr + 0.4); ctx.placed.push({ x, z, r: rr, y0: g - 1.2, what: 'cyn-hoodoo' }); }
        }
      }
    }
  }
  { const { x0, z0, ext } = ctx.terrainBox, want = hi ? 1100 : 300, um = [0, 0]; let got = 0;
    for (let t = 0; t < want * 14 && got < want; t++) { const x = x0 + R() * ext, z = z0 + R() * ext, e = ctx.edge(x, z); if (e < 4 || e > 360) continue; const st = steep(x, z, 6), tal = AL.underMass(x, z, 0, um)[1]; if (st < 6 && !(tal > 0.2 && tal < 1 && R() < 0.5)) continue; const r = 0.8 + R() * R() * (tal > 0.2 ? 5 : 7); if (!ctx.clear(x, z, r, 3) || !free(x, z, r * 0.6)) continue; rocks.push([x, z, r, 0.6 + R() * 0.5, 1]); got++; } }
  rocks.push(...(AL.extraRocks || []));
  const bmat = ART.rockMaterial(ctx, AL.air, { hi, photo: 'rock_boulder_dry' });
  ctx.noReflect.push(...Rock.boulders(ctx, bmat, rocks, 'cyn-rocks')); // (out of the cars' reflection cube: its own work stays as light as 1.2.0's)
  if (hi) { // cobbles and pebbles lying along the road (the high tier and up)
    const peb = [];
    for (let s2 = 0; s2 < T.length; s2 += 0.75) { const i = AL.idx(s2); for (const sg of [1, -1]) { if (R() < 0.5) continue; const e = 0.9 + R() * R() * 11, p = T.point(s2 + R(), sg * (T.half[i] + 0.6 + e)); if (ctx.edge(p[0], p[2]) < 0.8 || AL.underCut(p[0], p[2], e) || !free(p[0], p[2], 0.3, 0.1)) continue; const r = 0.17 + R() * R() * 0.32; peb.push([p[0], p[2], r, 0.5 + R() * 0.5, 1, h(p[0], p[2]) - r * 0.2]); } }
    ctx.noReflect.push(...Rock.boulders(ctx, bmat, peb, 'cyn-rock-pebbles'));
  }
  { const m = F.mesh(rockMat, 'cyn-rock'); if (m) ctx.root.add(m); }
  lapT('rocks');
  const keep = (x, z, r, e) => !(e !== undefined && AL.underCut(x, z, e));
  AL.stats = { flora: Flora.grow(ctx, { free, keep }), rocks: rocks.length, masses: AL.masses.length, faces: F.pos.length / 9 }; lapT('flora');
  // the air: dust devils, dust on the wind, tumbleweeds, the fires' sparks; shafts from the low sun through the dust
  AL.stats.air = Air.build(ctx, { free }); lapT('air');
  if (AL.sparks.length) Air.sparks(ctx, AL.sparks);
  RAYS.on = 1; RAYS.owner = ctx.root; RAYS.dir.copy(ctx.sun).normalize(); RAYS.col.copy(ctx.PAL.horizonSun); RAYS.k = 0.8;
  ctx.disposables.push({ dispose() { if (RAYS.owner === ctx.root) { RAYS.on = 0; RAYS.owner = null; } } });
  D.lampPools(ctx, { k: 0.3 });
  ctx.root.userData.cyn = { names: AL.names, stats: AL.stats, ms, where: AL.where, rail: AL.rail, atlas: AL.atlas && AL.atlas.canvas }; // what this lap carries (the tests print it)
}
// The sun's reach over the land, once: for every cell of a grid the height above which the low sun is seen (the
// core's own test, marched once a cell instead of once a face). Returns the core's sunVis(x, y, z) -> 0..1.
function sunReach(ctx, N) {
  const { x0, z0, ext } = ctx.terrainBox, c = ext / N, W = N + 1, G = new Float32Array(W * W), sun = ctx.sun, h = ctx.hAt;
  if (sun.y < 0.01) return () => 0;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + i * c, z = z0 + j * c; let m = -1e9; for (let k = 1; k <= 22; k++) { const t = k * 14; m = Math.max(m, h(x + sun.x * t, z + sun.z * t) - sun.y * t); } G[j * W + i] = m; }
  return (x, y, z) => { const gx = Math.min(N - 1e-3, Math.max(0, (x - x0) / c)), gz = Math.min(N - 1e-3, Math.max(0, (z - z0) / c)), i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, d = (G[j * W + i] * (1 - fx) + G[j * W + i + 1] * fx) * (1 - fz) + (G[(j + 1) * W + i] * (1 - fx) + G[(j + 1) * W + i + 1] * fx) * fz - y - 0.5; return d <= 0 ? 1 : Math.max(0, 1 - d / 6); };
}
// the far tablelands (canyonair.js), turned and seeded per course so no two skylines match
export function far(ctx) { const AL = plan(ctx); Air.mesas(ctx, AL); return []; }
