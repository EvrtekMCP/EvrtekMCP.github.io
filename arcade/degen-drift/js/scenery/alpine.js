// DEGEN DRIFT: the mountain pass rebuilt (ruling 54, the mountain showpiece; Evrtek: "The scenery needs more realism.
// Not just in the design and look but in the variety that a true world would have in it... A mountain range has more
// unique elements within it. Create more awesomeness."). Medium tier and up, World detail Full; the low tier and
// Classic keep 11-26's mountain exactly (mountain.js).
// The idea: the road no longer runs in a trough of rising land. It is cut into a real mountainside (a height field of
// its own, independent of the road: a wall of rock on one hand and a drop with a view on the other, ridges, gullies,
// a slot gorge that ends in a headwall), and each course is planned along its lap in stretches a player can name:
// forest, open cliff, the gorge, the alp, the village edge, the hollow. Each stretch sets the land's shape by the
// road (cut faces, embankments), what grows (alpineflora.js), the rock (alpinerock.js) and what stands there once
// (alpinemarks.js, alpinekit.js). The materials and painted art are alpineart.js.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { sstep, fbm, vnoise } from '../world.js?v=1.2.8';
import * as ART from './alpineart.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as Flora from './alpineflora.js?v=1.2.8';
import * as Rock from './alpinerock.js?v=1.2.8';
import * as Air from './alpineair.js?v=1.2.8';
import * as Marks from './alpinemarks.js?v=1.2.8';
import { RAYS } from '../post.js?v=1.2.8';

export const on = (ctx) => !!ctx.full && ctx.tier >= 1;
// the course's own look over the region's (mountain.js look(): only where the showpiece is built)
export function lookFor(base, course) {
  const L = (PLANS[course.id] || {}).look; if (!L) return base;
  return Object.assign({}, base, L, { pal: Object.assign({}, base.pal, L.pal), sky: Object.assign({}, base.sky, L.sky), skyFull: Object.assign({}, base.skyFull, L.skyFull) });
}
export const BIOME = { forest: 0, cliff: 1, gorge: 2, village: 3, hollow: 4, alp: 5 };
// what each stretch asks of the land beside the road: a step up on the uphill hand (a cut face), a drop on the other
const STEP = [[3, 3], [13, 15], [7, 6], [2.5, 2.5], [4, 0], [6, 9]];

// ---------------------------------------------------------------- each course's plan
// field: the mountain the road is cut into: dir (the way uphill, x z), tilt (metres up per metre), bowl (land rising
//   all round instead: a hollow), seed. stretches: [from s, to s, biome]. air: mist level under the road's lowest
//   point, snow line over the road. look: what the course changes of the region's look (mountain.js look()).
export const PLANS = {
  'pine-hollow': {
    field: { dir: [-0.5, -0.87], tilt: 0.12, bowl: 0.26, seed: 3.1 },
    stretches: [[0, 215, 'forest'], [215, 385, 'village'], [385, 545, 'forest'], [545, 700, 'cliff'], [700, 1040, 'hollow'], [1040, 1250, 'forest'], [1250, 1471, 'forest']],
    air: { mist: 2, mistK: 0.011, snow0: 150 },
    look: { pal: { fog: '#1c3448', fogSun: '#3c4a70', horizonSun: '#d8707a', skyAmb: '#42669a', grass: '#143a30' }, fogDensity: 0.0031, sky: { stars: 1.5, moon: [0.7, 0.24, -0.6], moonSize: 0.05 }, skyFull: { cover: [0.5, 0.74], k: 0.7 } },
  },
  'cedar-switchbacks': {
    field: { dir: [-0.6, -0.8], tilt: 0.34, bowl: 0, seed: 7.7 },
    stretches: [[0, 330, 'village'], [330, 600, 'forest'], [600, 1215, 'alp'], [1215, 1410, 'gorge'], [1410, 1640, 'cliff'], [1640, 1822, 'forest']],
    air: { mist: -6, mistK: 0.006, snow0: 70 }, bridge: 1, falls: 2,
    look: { pal: { zenith: '#0a0c2c', sky: '#26286a', horizonAway: '#5a5a9c', horizonSun: '#ff8a62', sunCore: '#ffe0b0', fog: '#34386a', fogSun: '#6a547e', sunLight: '#e09a8a', skyAmb: '#5a6aa8' }, sun: [-0.3, 0.06, 0.95], sunK: 0.62, sky: { disc: 0.07, stars: 0.9, moon: [0.75, 0.3, -0.5], moonSize: 0.045 }, skyFull: { cover: [0.5, 0.72], k: 0.8, lit: '#ffb0a0', light: 'sun', rays: 0.2, halo: 0.2 } },
  },
  'widowmaker-gorge': {
    field: { dir: [-0.42, -0.91], tilt: 0.4, bowl: 0, seed: 12.4 },
    stretches: [[0, 190, 'forest'], [190, 386, 'cliff'], [386, 525, 'forest'], [525, 935, 'cliff'], [935, 1190, 'alp'], [1190, 1410, 'gorge'], [1410, 1658, 'village']],
    air: { mist: -4, mistK: 0.0065, snow0: 95 },
  },
};

const ridge = (x, z) => 1 - Math.abs(2 * vnoise(x, z) - 1);
// the mountain's own height at (x, z): a tilted flank (or a bowl), ridges, drainage gullies, smaller folds
function field(ctx, P) {
  const { cx, cz } = ctx.bbox, [ux, uz] = P.dir, s = P.seed;
  return (x, z) => {
    const dx = x - cx, dz = z - cz, t = dx * ux + dz * uz, r = Math.hypot(dx, dz);
    let h = 260 * Math.tanh(t * P.tilt / 260) + P.bowl * Math.max(0, r - 170);
    const r1 = ridge(x * 0.0023 + s, z * 0.0023 - s), r2 = ridge(x * 0.0061 - s, z * 0.0061 + s * 2);
    h += 95 * (r1 * r1 - 0.42) + 34 * (r2 - 0.5) * (0.5 + r1);
    // gullies running down the fall line (narrow, V-cut), and folds
    const gx = (dx * uz - dz * ux) * 0.0105, gl = ridge(gx + s * 3, t * 0.0016 + fbm(x * 0.004, z * 0.004) * 1.6);
    h -= 22 * Math.pow(gl, 6);
    return h + 16 * (fbm(x * 0.0125 + s, z * 0.0125) - 0.5);
  };
}

// the plan as arrays along the road (made once per world, before the land): biome, the steps up and down the land
// takes beside the road, which hand is uphill, and whether each hand is open (no other road close on that hand)
export function plan(ctx) {
  if (ctx.alp) return ctx.alp;
  const T = ctx.track, n = T.n, P = PLANS[ctx.course.id] || PLANS['widowmaker-gorge'], F = field(ctx, P.field);
  const biome = new Uint8Array(n), up = new Float32Array(n), down = new Float32Array(n), upL = new Float32Array(n), open = [new Uint8Array(n), new Uint8Array(n)];
  for (const [a, b, name] of P.stretches) for (let s = a; s < b; s += T.step) biome[Math.floor(T.wrapS(s) / T.step) % n] = BIOME[name];
  for (let i = 0; i < n; i++) {
    const lx = T.tz[i], lz = -T.tx[i];
    upL[i] = F(T.x[i] + lx * 34, T.z[i] + lz * 34) - F(T.x[i] - lx * 34, T.z[i] - lz * 34);
    for (const [q, sg] of [[0, 1], [1, -1]]) {
      let ok = T.kind[i] < 2 ? 1 : 0;
      for (const L of [26, 46, 66, 86]) { const nr = ctx.nearRoad(T.x[i] + lx * sg * (T.half[i] + L), T.z[i] + lz * sg * (T.half[i] + L), 3); if (nr) { const dj = Math.abs(nr.i - i), far = Math.min(dj, n - dj); if (far > 45 && nr.d - T.half[nr.i] < L * 0.85) ok = 0; } }
      open[q][i] = ok;
    }
    const st = STEP[biome[i]], uq = upL[i] > 0 ? 0 : 1; // which hand is uphill: 0 the left
    up[i] = st[0] * open[uq][i]; down[i] = st[1] * open[1 - uq][i];
  }
  const blur = (a, r) => { for (let pass = 0; pass < 2; pass++) { const c = Float32Array.from(a); for (let i = 0; i < n; i++) { let s = 0; for (let k = -r; k <= r; k++) s += c[(i + k + n) % n]; a[i] = s / (2 * r + 1); } } };
  blur(up, 9); blur(down, 9);
  const A = Object.assign({ mist: -4, mistK: 0.0065, snow0: 95 }, P.air);
  const air = { mistY: ctx.bbox.minY + A.mist, mistH: 46, mistK: A.mistK, mistMax: 0.78, mistCol: new THREE.Color('#5a6ea8').multiplyScalar(0.46), snow0: A.snow0, snowSpan: 70, snowY: ctx.bbox.maxY + A.snow0, treeFar: ctx.tier >= 2 ? 300 : 210 };
  return (ctx.alp = { P, F, biome, up, down, upL, open, air, Fm: null, cuts: null });
}
// which hand of sample i the point (x, z) lies on: +1 the left
export const handOf = (T, i, x, z) => ((x - T.x[i]) * T.tz[i] - (z - T.z[i]) * T.tx[i] >= 0 ? 1 : -1);
// the stretch a point belongs to (-1: wild land, far from any road)
export function biomeAt(ctx, x, z, reach = 150) { const nr = ctx.nearRoad(x, z, 3); return nr && nr.d < reach ? ctx.alp.biome[nr.i] : -1; }

// what grows at (x, z): [forest 0..1, meadow 0..1]; rel: height over the road's membrane, steep: the land's fall over 8 m
export function cover(ctx, x, z, rel, steep, b = biomeAt(ctx, x, z)) {
  const nz = fbm(x * 0.011 + 3.3, z * 0.011 - 1.7), line = 1 - sstep(ctx.alp.air.snow0 - 5, ctx.alp.air.snow0 + 40, rel);
  let d = sstep(0.33, 0.52, nz) * line * (1 - sstep(5, 9.5, steep)), m = 0;
  if (b === BIOME.forest) d = Math.max(d, 0.8 * (1 - sstep(6, 10, steep)));
  else if (b === BIOME.hollow) d = Math.max(d, 0.95 * (1 - sstep(7, 11, steep)));
  else if (b === BIOME.cliff) d *= 0.5;
  else if (b === BIOME.alp) { d *= 0.42; m = 1 - d; }
  else if (b === BIOME.village) { d *= 0.45; m = 0.9 * (1 - d); }
  else if (b === BIOME.gorge) d *= 0.3;
  else m = sstep(0.5, 0.3, nz) * 0.5 * line; // wild land: glades between the stands
  return [d, m * (1 - sstep(3.5, 7, steep))];
}

// ---------------------------------------------------------------- the land
export function terrain(ctx) {
  const AL = plan(ctx), T = ctx.track, n = T.n, { F, P } = AL;
  let Fm = null, FB = null;
  // the mountain's height at the road, spread over the land exactly as the core spreads the road's own heights (its
  // membrane), so the difference is nothing on the road and grows into the mountain away from it
  const init = () => {
    const { x0, z0, ext } = ctx.terrainBox, MG = 48, mc = ext / MG, pts = [];
    for (let i = 0; i < n; i += 8) pts.push(T.x[i], T.z[i], F(T.x[i], T.z[i]));
    Fm = new Float32Array((MG + 1) * (MG + 1));
    for (let j = 0; j <= MG; j++) for (let i = 0; i <= MG; i++) { const x = x0 + i * mc, z = z0 + j * mc; let sw = 0, sy = 0; for (let k = 0; k < pts.length; k += 3) { const d2 = (pts[k] - x) ** 2 + (pts[k + 1] - z) ** 2 + 900, w = 1 / (d2 * d2); sw += w; sy += w * pts[k + 2]; } Fm[j * (MG + 1) + i] = sy / sw; }
    FB = { x0, z0, mc, MG };
    // each gorge: which arm climbs into the mountain (its head: a wall the river falls over)
    for (const G of ctx.gorges) { G.up = F(G.mx + G.ux * 120, G.mz + G.uz * 120) > F(G.mx - G.ux * 120, G.mz - G.uz * 120) ? 1 : -1; G.head = 128; }
    AL.Fm = FmAt;
  };
  const FmAt = (x, z) => { const { x0, z0, mc, MG } = FB, gx = Math.min(MG - 1e-3, Math.max(0, (x - x0) / mc)), gz = Math.min(MG - 1e-3, Math.max(0, (z - z0) / mc)), i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, W = MG + 1; return (Fm[j * W + i] * (1 - fx) + Fm[j * W + i + 1] * fx) * (1 - fz) + (Fm[(j + 1) * W + i] * (1 - fx) + Fm[(j + 1) * W + i + 1] * fx) * fz; };
  const WHITE = [1, 1, 1];
  return {
    margin: 560, blend: 11, gorgeDepth: 40, moundColor: '#ffffff',
    height(x, z, mem, e, i) {
      if (!Fm) init();
      let h = mem + (F(x, z) - FmAt(x, z)) * sstep(0, 38, e) + (fbm(x * 0.021, z * 0.021) - 0.5) * 7 * sstep(3, 30, e);
      if (i >= 0 && e < 118) {
        const hand = handOf(T, i, x, z), uphill = hand * AL.upL[i] > 0, fade = 1 - sstep(55, 116, e);
        h += uphill ? AL.up[i] * sstep(3.6, 10.5, e) * fade : -AL.down[i] * sstep(4.6, 17, e) * fade;
      }
      return h;
    },
    // the land is painted white: its vertex colour is then the baked light alone, and the materials paint the ground
    // and the tunnels' mounds per pixel (alpineart.js)
    albedo() { return WHITE; },
    gorgeCut(g, x, z, h, gorges) {
      for (const G of gorges) {
        const dx = x - G.mx, dz = z - G.mz, a = (dx * G.ux + dz * G.uz) * G.up;
        if (a > G.head - 2 && Math.abs(dx * G.tx + dz * G.tz) < G.half + 60) g += sstep(G.head, G.head + 9, a) * 1e3; // (no cut past the head: the mountain's own face is the headwall)
      }
      return g;
    },
    material(c, g) {
      g.computeVertexNormals();
      const p = g.attributes.position, cnt = p.count, aG = new Float32Array(cnt * 3), aB = new Float32Array(cnt * 2), h = c.hAt;
      for (let k = 0; k < cnt; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k), rel = y - c.memAt(x, z), steep = Math.abs(h(x + 4, z) - h(x - 4, z)) + Math.abs(h(x, z + 4) - h(x, z - 4));
        const nr = c.nearRoad(x, z, 3), cv = cover(c, x, z, rel, steep, nr && nr.d < 150 ? AL.biome[nr.i] : -1); // (one look for the road serves both)
        aG[k * 3] = rel; aG[k * 3 + 1] = nr ? Math.min(400, Math.max(0, nr.d - T.half[nr.i] - 0.6)) : 400; aG[k * 3 + 2] = cv[0]; aB[k * 2] = cv[1];
      }
      g.setAttribute('aG', new THREE.BufferAttribute(aG, 3)); g.setAttribute('aB', new THREE.BufferAttribute(aB, 2));
      return ART.terrainMaterial(c, AL.air, { hi: c.tier >= 2 });
    },
  };
}

// ---------------------------------------------------------------- the dressing
export function dress(ctx) { plan(ctx); }
export function lampsFull(ctx) { plan(ctx); Marks.lamps(ctx); }
export function dressFull(ctx) {
  const AL = plan(ctx), t0 = performance.now(), ms = {}; let tl = t0; const lapT = (k) => { const t = performance.now(); ms[k] = Math.round(t - tl); tl = t; };
  // nothing grows in the river or on the gorge's wet floor
  const keep = (x, z) => { for (const G of ctx.gorges) if (ctx.hAt(x, z) < G.base - G.depth + 2.6 && Math.hypot(x - G.mx, z - G.mz) < 460) return false; return true; };
  const R = ctx.R2, T = ctx.track, h = ctx.hAt, hi = ctx.tier >= 2, rockMat = ART.rockMaterial(ctx, AL.air, { hi }), F = new Rock.Faces(ctx);
  // the rock: cut faces and walls along the road, talus at their feet, boulders and outcrops on the steep
  Rock.cuts(ctx, F);
  AL.foliage = ART.foliageMaterial(ctx, (AL.atlas = ART.atlas(ctx, hi ? 2048 : 1024)).tex, AL.air, { mistRead: hi, size: hi ? 2048 : 1024 }); AL.sparks = [];
  // what stands there once (before anything grows, so the forest stands round it)
  const free = D.occupancy(ctx);
  lapT('cuts+atlas'); AL.names = Marks.build(ctx, { free, F }); lapT('marks');
  const rocks = [], steep = (x, z, d = 5) => Math.abs(h(x + d, z) - h(x - d, z)) + Math.abs(h(x, z + d) - h(x, z - d));
  for (let s = 0; s < T.length; s += 3.5) {
    const i = Math.floor(s / T.step) % T.n; if (T.kind[i] >= 2) continue;
    for (const [q, sg] of [[0, 1], [1, -1]]) {
      const Hc = AL.cutH[q][i];
      if (Hc > 3 && R() < 0.55) { const p = T.point(s, sg * (T.half[i] + 0.6 + 1.6 + R() * 1.6)); if (ctx.clear(p[0], p[2], 0.5, 0.5)) rocks.push([p[0], p[2], 0.25 + R() * R() * 0.9, 0.6 + R() * 0.4, 0.9]); }
      else if (Hc < 0.5 && R() < (AL.biome[i] === BIOME.cliff || AL.biome[i] === BIOME.gorge ? 0.5 : 0.16)) { const e = 2.5 + R() * 14, p = T.point(s, sg * (T.half[i] + 0.6 + e)), r = 0.5 + R() * R() * 2.6; if (ctx.clear(p[0], p[2], r, 1) && ctx.edge(p[0], p[2]) > e * 0.7) rocks.push([p[0], p[2], r, 0.55 + R() * 0.5, 0.95]); }
    }
  }
  { const { x0, z0, ext } = ctx.terrainBox, want = hi ? 900 : 260; let got = 0;
    for (let t = 0; t < want * 12 && got < want; t++) { const x = x0 + R() * ext, z = z0 + R() * ext, e = ctx.edge(x, z); if (e < 4 || e > 330) continue; const st = steep(x, z, 6); if (st < 6.5) continue; const r = 1.5 + R() * R() * 8; if (!ctx.clear(x, z, r, 3)) continue; rocks.push([x, z, r, 0.6 + R() * 0.5, 0.9]); got++; } }
  rocks.push(...(AL.extraRocks || [])); // (the torrent's bed)
  Rock.boulders(ctx, ART.rockMaterial(ctx, AL.air, { hi, photo: 'rock_boulder_dry' }), rocks);
  AL.rockMat = rockMat; AL.faces = F;
  const keepAll = (x, z, r, e) => keep(x, z) && !(e !== undefined && AL.underCut(x, z, e));
  lapT('rocks'); AL.stats = { flora: Flora.grow(ctx, { free, keep: keepAll }), rocks: rocks.length }; lapT('flora');
  // the gorge: the river and the falls at its head, ribs of rock either side of the falls, spray and mist
  const mist = [];
  for (const o of [...ctx.root.children]) if (o.name === 'river') { ctx.root.remove(o); ctx.disposables.push(o.geometry, o.material); }
  for (const G of ctx.gorges) {
    const W = Air.gorgeWater(ctx, G, AL.air, { steps: AL.P.falls || 0 }), at = (a, m) => [G.mx + G.ux * a * G.up + G.tx * m, G.mz + G.uz * a * G.up + G.tz * m];
    for (const [da, m, rr, hh] of [[3, 12, 9, 0.9], [1, -13, 10, 1.0], [7, 25, 9, 0.7], [6, -27, 10, 0.8], [-6, 20, 6, 0.4], [-8, -21, 6.5, 0.45]]) { const [x, z] = at(G.head + da, m); Rock.mass(F, { x, y: W.foot[1] - 2, z, rx: rr, rz: rr * 0.8, h: Math.min(W.drop, 50) * hh + 5, sides: 9, taper: 0.34, seed: x * 0.1, jag: 0.5 }); }
    D.plumes(ctx, [[W.foot[0], W.foot[1] + 1, W.foot[2]], [W.foot[0] + G.tx * 3, W.foot[1] + 0.5, W.foot[2] + G.tz * 3], [W.foot[0] - G.tx * 3, W.foot[1] + 0.5, W.foot[2] - G.tz * 3]], { per: hi ? 12 : 5, height: 16, speed: 0.1, size: [3, 15], wind: [G.ux * -G.up * 1.6, 0, G.uz * -G.up * 1.6], tint: [0.8, 0.84, 1], alpha: 0.2, name: 'falls-spray' });
    for (let k = 0; k < W.path.length; k += hi ? 7 : 20) mist.push([W.path[k][0], W.path[k][1] + 5, W.path[k][2], [0.62, 0.7, 0.95]]);
    AL.names.push((AL.P.falls ? 'the stepped falls' : 'the waterfall') + ' at the head of the gorge, the river and its rapids');
  }
  { const m = F.mesh(rockMat, 'alp-cuts'); if (m) ctx.root.add(m); }
  // air: mist in the gorge and the low valleys, a far storm, fireflies along the forest's edge, the fires' sparks
  for (let t = 0; t < 700 && mist.length < (hi ? 22 : 5); t++) { const { x0, z0, ext } = ctx.terrainBox, x = x0 + R() * ext, z = z0 + R() * ext, e = ctx.edge(x, z); if (e < 110 || e > 620 || h(x, z) > AL.air.mistY - 12) continue; mist.push([x, h(x, z) + 6, z, [0.62, 0.7, 0.95]]); }
  D.plumes(ctx, mist, { per: hi ? 4 : 3, height: 7, speed: 0.012, size: [40, 76], wind: [2, 0, 1], tint: [0.55, 0.62, 0.85], alpha: 0.13, name: 'valley-mist' });
  Air.storm(ctx, Math.atan2(AL.P.field.dir[0], AL.P.field.dir[1]) + 2.3);
  for (let s = 0; s < T.length; s += hi ? 3 : 6) { const i = Math.floor(s / T.step) % T.n, b = AL.biome[i]; if (T.kind[i] >= 2 || (b !== BIOME.hollow && b !== BIOME.forest) || R() > (b === BIOME.hollow ? 0.95 : 0.4)) continue; const sg = R() < 0.5 ? 1 : -1, p = T.point(s, sg * (T.half[i] + 3 + R() * 16)); if (ctx.edge(p[0], p[2]) > 2.4) AL.sparks.push([p[0], h(p[0], p[2]) + 0.5 + R() * 2.2, p[2], [0.75, 1, 0.35], 0.09, 0]); }
  Air.sparks(ctx, AL.sparks);
  // light shafts from the low sun through the trees (high tier and up: the post pass draws them)
  RAYS.on = 1; RAYS.owner = ctx.root; RAYS.dir.copy(ctx.sun).normalize(); RAYS.col.copy(ctx.PAL.horizonSun); RAYS.k = 0.9;
  ctx.disposables.push({ dispose() { if (RAYS.owner === ctx.root) { RAYS.on = 0; RAYS.owner = null; } } });
  lapT('water+air'); ctx.root.userData.alp = { names: AL.names, stats: AL.stats, ms }; // what this lap carries (the tests print it)
  D.drift(ctx, { kind: 'leaf', count: hi ? 110 : 60, box: [60, 3, 60], lo: -0.2, size: 0.1, wind: [3, 0.2, 2], tint: [0.45, 0.5, 0.62], colors: [[0.6, 0.5, 0.35], [0.4, 0.5, 0.35], [0.8, 0.6, 0.25]] });
  // the tunnels' mounds and bores are rock too (their vertex colour is light alone: the land was painted white)
  for (const o of ctx.root.children) if (o.name === 'tunnels') { o.geometry.computeVertexNormals(); const m = rockMat.clone(); m.uniforms = rockMat.uniforms; m.side = THREE.DoubleSide; ctx.disposables.push(o.material); o.material = m; }
  D.lampPools(ctx, { k: 0.32 });
}
// the far ranges (alpineair.js): the same four for the region, turned and seeded per course so no two skylines match;
// the horn stands over the way uphill
export function far(ctx) {
  const P = plan(ctx).P, s = P.field.seed, az = Math.atan2(P.field.dir[0], P.field.dir[1]);
  Air.ranges(ctx, [
    { r: 1250, base: -70, top: 330, jag: 0, snow: 560, forest: 360, haze: 0.3, seed: s + 1.3, open: 0.5 },
    { r: 1700, base: -40, top: 720, jag: 1, snow: 330, forest: 150, haze: 0.44, seed: s + 4.1, open: 0.55, horn: [az + 0.25, 0.4] },
    { r: 2250, base: 0, top: 900, jag: 0, flat: 0.6, snow: 260, forest: 60, haze: 0.6, seed: s + 8.2, open: 0.6 },
    { r: 2800, base: 40, top: 1080, jag: 1, snow: 320, forest: -200, haze: 0.8, seed: s + 12.9, open: 0.66, wave: 1.6 },
  ].filter((L, k) => ctx.tier >= 2 || k === 1 || k === 2), { lite: ctx.tier < 2 }); // medium: the main range and the massif
  return [];
}
