// DEGEN DRIFT: the summit's built snow and ice (ruling 54 carried to the high alpine). What the land's own shape is
// too coarse to carry, built as geometry and lit at load like everything else here:
//   banks      the snow the plough leaves along both hands of the road, outside the rails (never on the lane)
//   cornices   the wind's lips of snow overhanging the lee side of a ridge road
//   seracs     the glacier's broken blocks of blue ice where it steepens
//   icicles    hanging from the ledges of the cut rock; frozen waterfalls down the tallest cuts
//   lakes      a frozen lake's sheet in its hollow (the land is pressed flat for it: summitalp.js)
// Snow is one smooth mesh (summitart.js snowMaterial); ice is alpinerock.js's faceted Faces with iceMaterial.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { vnoise } from '../world.js?v=1.2.8';
import * as Rock from './alpinerock.js?v=1.2.8';
import { WIND } from './summitart.js?v=1.2.8';
import { SB, handOf } from './summitalp.js?v=1.2.8';

// ---------------------------------------------------------------- a growing mesh of smooth snow
// grid(ctx, rows, flag): rows of the same count of [x, y, z]; normals by the neighbours, turned away from each row's
// own middle (so a lip's underside looks down); lit per vertex; uv = (flag, across 0..1)
export function snowMesh() {
  const pos = [], nrm = [], col = [], uv = [], idx = [], L = [0, 0, 0];
  return {
    count: () => idx.length / 3,
    grid(ctx, rows, flag = 0, inside = null) {
      const nr = rows.length, nk = rows[0].length, b0 = pos.length / 3;
      for (let r = 0; r < nr; r++) {
        const row = rows[r], ra = rows[Math.max(0, r - 1)], rb = rows[Math.min(nr - 1, r + 1)];
        let cx = 0, cy = 0, cz = 0; for (const p of row) { cx += p[0]; cy += p[1]; cz += p[2]; } cx /= nk; cy = inside ? inside(r) : cy / nk - 0.6; cz /= nk;
        const vis = 0.3 + 0.7 * ctx.sunVis(cx, cy + 1.6, cz); // (the low sun's reach once a row: a bank is a metre high)
        for (let k = 0; k < nk; k++) {
          const p = row[k], a = row[Math.max(0, k - 1)], b = row[Math.min(nk - 1, k + 1)];
          const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = rb[k][0] - ra[k][0], vy = rb[k][1] - ra[k][1], vz = rb[k][2] - ra[k][2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
          if (nx * (p[0] - cx) + ny * (p[1] - cy) + nz * (p[2] - cz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
          ctx.light(p[0], p[1], p[2], nx, ny, nz, L, vis);
          pos.push(p[0], p[1], p[2]); nrm.push(nx, ny, nz); col.push(L[0] * 1.2, L[1] * 1.2, L[2] * 1.2); uv.push(flag, k / (nk - 1));
        }
      }
      for (let r = 0; r < nr - 1; r++) for (let k = 0; k < nk - 1; k++) { const a = b0 + r * nk + k, b = a + 1, c = a + nk, d = c + 1; idx.push(a, c, b, b, c, d); }
    },
    mesh(mat, name) {
      if (!idx.length) return null;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      mat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mat); m.name = name; return m;
    },
  };
}

// an icicle: a thin cone hanging from (x, y, z), len long, r at its root
function icicle(I, x, y, z, len, r, seed) {
  const top = []; for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + seed; top.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]); }
  const tip = [x + Math.sin(seed * 7) * r * 0.5, y - len, z + Math.cos(seed * 5) * r * 0.5]; I.out = [x, y - len * 0.3, z];
  for (let k = 0; k < 4; k++) I.tri(top[k], top[(k + 1) % 4], tip, 1, seed);
}
// a curtain of icicles along a line from a to b (their roots), the longest in the middle
export function icicles(I, a, b, n, len, seed = 1) {
  for (let k = 0; k < n; k++) { const t = (k + 0.5) / n + (vnoise(k * 3.7, seed) - 0.5) * 0.5 / n, l = len * (0.35 + 0.65 * vnoise(k * 1.9 + seed, 3.3)) * (0.55 + 0.45 * Math.sin(t * Math.PI)); icicle(I, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, l, 0.05 + l * 0.045, seed + k * 1.3); }
}

// free: detail.js occupancy; F: the rock's faces; I: the ice's faces
export function build(ctx, { free, I }) {
  const AL = ctx.alp, T = ctx.track, n = T.n, h = ctx.hAt, R = ctx.R2, hi = ctx.tier >= 2, S = AL.snow, out = { banks: 0, cornices: 0, seracs: 0, icicles: 0, falls: 0, lakes: 0 };
  const at = (s, sg, e) => T.point(s, sg * (T.half[Math.floor(T.wrapS(s) / T.step) % n] + 0.6 + e));
  // ---- the plough's banks: both hands, the whole lap, outside the rail; none where something stands at the roadside
  const STEP = hi ? 2 : 3;
  for (const [q, sg] of [[0, 1], [1, -1]]) {
    const Hb = new Float32Array(n);
    for (let i = 0; i < n; i++) { const p = at(i * T.step, sg, 1.7); Hb[i] = (AL.noBank && AL.noBank[i]) || i < 24 || i > n - 14 || !free(p[0], p[2], 1.0, 0.2) ? 0 : 0.5 + 0.9 * vnoise(i * 0.045 + q * 7.7, 2.2) + 0.35 * vnoise(i * 0.31, q + 5.5); }
    for (let pass = 0; pass < 2; pass++) { const c = Float32Array.from(Hb); for (let i = 0; i < n; i++) Hb[i] = Math.min(c[i], (c[(i + n - 2) % n] + c[i] + c[(i + 2) % n]) / 3); }
    let rows = [];
    const flush = () => { if (rows.length > 1) { S.grid(ctx, rows, 1); out.banks += rows.length; } rows = []; };
    for (let v = 0; v <= n; v += STEP) {
      const i = v % n, s = i * T.step, H = Hb[i];
      if (H < 0.12) { flush(); continue; }
      const cut = AL.cutH[q][i] > 0.5, wide = cut ? 1.75 : 3.3 + 1.2 * vnoise(i * 0.08, q * 3 + 1), yr = T.y[i], row = [];
      // across: from just outside the rail up over the crest and down to the ground (or to the foot of the cut rock)
      for (const [u, k] of [[0, 0.02], [0.14, 0.62], [0.36, 1], [0.62, 0.86], [0.84, 0.42], [1, -0.12]]) { const e = 0.36 + wide * u, p = at(s, sg, e), g = Math.min(h(p[0], p[2]), yr - 0.5); row.push([p[0], k < 0 ? g - 0.25 : Math.max(g, yr - 0.42) + H * k * (1 - 0.25 * u), p[2]]); }
      rows.push(row);
    }
    flush();
  }
  // ---- cornices: on a ridge road, the lee hand's lip of snow, overhanging the drop
  for (const [q, sg] of [[0, 1], [1, -1]]) {
    let rows = [];
    const flush = () => { if (rows.length > 2) { S.grid(ctx, rows, 0); out.cornices += rows.length; } rows = []; };
    for (let v = 0; v <= n; v += STEP) {
      const i = v % n, s = i * T.step, lee = (T.tz[i] * WIND[0] - T.tx[i] * WIND[1]) * sg; // how far this hand looks downwind
      const k0 = Math.min(1, AL.both[i] / 9) * Math.max(0, Math.min(1, lee * 1.6 + 0.25)), big = k0 * (0.55 + 0.75 * vnoise(i * 0.021 + q * 3.3, 8.8));
      if (big < 0.22 || !AL.open[q][i]) { flush(); continue; }
      const yr = T.y[i] - 0.55, row = [], p9 = at(s, sg, 9.2 + 2.6 * big); if (!free(p9[0], p9[2], 2.2, 0.2)) { flush(); continue; }
      for (const [e, y] of [[4.4, 0], [6.2, 0.55], [8, 1.05], [9.6 + 1.8 * big, 1.25], [11 + 3.2 * big, 0.9], [11.2 + 3.3 * big, 0.15], [10.3 + 2.6 * big, -0.9]]) { const p = at(s, sg, e); row.push([p[0], yr + y * (0.6 + 0.9 * big), p[2]]); }
      { const p = at(s, sg, 8.6 + 1.6 * big); row.push([p[0], Math.min(yr - 1.6, h(p[0], p[2]) - 0.4), p[2]]); } // tucked back into the slope under the lip
      rows.push(row);
    }
    flush();
  }
  // ---- seracs: where the glacier steepens its ice breaks into blocks
  { const gs = AL.P.glacier === 'up' ? 1 : -1, want = hi ? 150 : 60; let got = 0;
    const steep = (x, z, d = 5) => Math.abs(h(x + d, z) - h(x - d, z)) + Math.abs(h(x, z + d) - h(x, z - d));
    for (let t = 0; t < want * 30 && got < want; t++) {
      const s = R() * T.length, i = Math.floor(s / T.step) % n; if (AL.ice[i] < 0.5) continue;
      const sg = (AL.upL[i] > 0 ? 1 : -1) * gs, e = 16 + R() * R() * 150, p = at(s, sg, e), x = p[0], z = p[2];
      if (ctx.edge(x, z) < e * 0.7 || handOf(T, i, x, z) !== sg) continue;
      const st = steep(x, z, 6); if (st < 2.2 || st > 13) continue;
      // a cluster: a tall block and its neighbours
      for (let c = 0, nc = 2 + Math.floor(R() * 4); c < nc; c++) {
        const far = Math.min(1, 0.3 + e / 110), bx = x + (c ? (R() - 0.5) * 9 : 0), bz = z + (c ? (R() - 0.5) * 9 : 0), rx = (0.9 + R() * 2.2) * (0.6 + 0.7 * far), ht = ((c ? 2 : 3.2) + R() * R() * (c ? 4 : 9)) * far;
        if (!ctx.clear(bx, bz, rx * 1.2, 3) || !free(bx, bz, rx)) continue;
        Rock.mass(I, { x: bx, y: ctx.ground(bx, bz, rx) - 1.5, z: bz, rx, rz: rx * (0.6 + R() * 0.6), h: ht + 1.5, sides: 5 + Math.floor(R() * 2), beds: Math.max(2, Math.round(ht / 2.2)), taper: 0.05 + R() * 0.3, lean: [(R() - 0.5) * ht * 0.35, (R() - 0.5) * ht * 0.35], rot: R() * 3.14, seed: t * 0.91 + c, jag: 0.55, kind: 0 });
        free.take(bx, bz, rx); ctx.placed.push({ x: bx, z: bz, r: rx, y0: h(bx, bz), what: 'smt-serac', skip: true }); got++; out.seracs++;
      }
    } }
  // ---- icicles on the ledges of the cut rock (cold stretches), and frozen falls down the tallest cuts
  for (const [x, y, z, Hc] of AL.ledges || []) {
    const nr = ctx.nearRoad(x, z, 2); if (!nr) continue; const b = AL.biome[nr.i]; if (b === SB.treeline || b === SB.pass || R() > (hi ? 0.55 : 0.3)) continue;
    const w = 1.2 + R() * 2.6, tx = T.tx[nr.i], tz = T.tz[nr.i], sg = handOf(T, nr.i, x, z), ox = -T.tz[nr.i] * sg * 0.35, oz = T.tx[nr.i] * sg * 0.35; // (a hair toward the road, so they hang free of the face)
    icicles(I, [x - tx * w + ox, y - 0.15, z - tz * w + oz], [x + tx * w + ox, y - 0.15, z + tz * w + oz], 5 + Math.floor(R() * (hi ? 7 : 4)), Math.min(3.6, 0.9 + Hc * 0.22) * (0.6 + R() * 0.6), x * 0.37 + z); out.icicles++;
  }
  { // a frozen fall: fluted columns of ice from the hill's lip down the face to a cone at the gutter
    const runs = []; let cur = null;
    for (let i = 0; i < n; i++) for (const [q, sg] of [[0, 1], [1, -1]]) { const Hc = AL.cutH[q][i], b = AL.biome[i]; if (Hc > 7.5 && (b === SB.cliff || b === SB.glacier)) { const key = q + ':' + Math.floor(i / 150); if (!cur || cur.key !== key) { cur = { key, i, q, sg, Hc }; runs.push(cur); } else if (Hc > cur.Hc) { cur.i = i; cur.Hc = Hc; } } }
    for (const W of runs.slice(0, hi ? 6 : 3)) {
      const i = W.i, s = i * T.step, Hc = W.Hc, yf = T.y[i] - 0.5, wdt = 3.2 + R() * 2.6, N = 7 + Math.floor(R() * 4), M = 7;
      const face = (u) => { const t = 1 - Math.pow(1 - u, 1 / 2.1); return 3.3 + 7.8 * Math.pow(t, 1.7) + (t > 0.3 ? 0.9 : 0) + (t > 0.62 ? 1.1 : 0); };
      I.out = (() => { const p = at(s, W.sg, 9); return [p[0], yf + Hc * 0.4, p[2]]; })();
      // one draped sheet: columns side by side, every other one standing proud (the flutes), wider at its foot
      const cols = [];
      for (let c = 0; c <= N; c++) {
        const edge = c === 0 || c === N, top = edge ? 0.5 + R() * 0.2 : 0.66 + R() * 0.3, proud = edge ? -0.7 : 0.35 + (c % 2 ? 0.75 : 0) + R() * 0.35, col = [];
        for (let k = 0; k <= M; k++) { const u = top * (1 - k / M), ds = (c / N - 0.5) * wdt * 2 * (0.7 + 0.45 * (1 - u)), e = Math.max(2.5, face(u) - proud * (0.5 + 0.9 * (1 - u)) - (k === M && !edge ? 0.6 : 0)), q = at(s + ds, W.sg, e); col.push([q[0], yf + Hc * u - (k === 0 ? 0.1 : 0), q[2]]); }
        cols.push(col);
      }
      for (let c = 0; c < N; c++) for (let k = 0; k < M; k++) I.quad(cols[c][k], cols[c + 1][k], cols[c + 1][k + 1], cols[c][k + 1], 1, c * 0.37 + i * 0.1);
      out.falls++; AL.names.push('a frozen waterfall down the cut rock at s ' + Math.round(s));
    } }
  // ---- the frozen lakes
  for (const L of AL.lakes) {
    const rings = 4, seg = 22, P = []; I.out = [L.x, L.y - 5, L.z];
    for (let r = 0; r <= rings; r++) { const ring = []; for (let k = 0; k < seg; k++) { const a = k / seg * 6.283, rr = L.r * 1.45 * (r / rings) * (r === rings ? 0.9 + 0.2 * vnoise(k * 1.3, L.x) : 1); ring.push([L.x + Math.cos(a) * rr, L.y, L.z + Math.sin(a) * rr]); } P.push(ring); }
    for (let r = 0; r < rings; r++) for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg, u0 = 1 - r / rings, u1 = 1 - (r + 1) / rings; I.quad(P[r][k], P[r][k1], P[r + 1][k1], P[r + 1][k], 2, 1, [[0, u0], [0, u0], [0, u1], [0, u1]]); }
    free.take(L.x, L.z, L.r * 1.3); out.lakes++; AL.names.push('a frozen lake in its hollow at s ' + Math.round(L.s));
  }
  return out;
}
