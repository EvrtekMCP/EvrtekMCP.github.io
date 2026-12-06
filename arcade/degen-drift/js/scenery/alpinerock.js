// DEGEN DRIFT: the mountain's rock (ruling 54, the mountain showpiece). Cut faces along the uphill hand of the road
// (the land steps up behind them: alpine.js), masonry retaining walls at the village edge, boulders and talus at their
// feet and on the steep, and rock masses built in beds with ledges and overhangs (spires, crags, a natural arch, the
// ribs of the waterfall's headwall). Faceted, lit per face at load, painted per pixel (alpineart.js rockMaterial).
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { fbm, vnoise } from '../world.js?v=1.2.8';
import * as ART from './alpineart.js?v=1.2.8';
import { BIOME, handOf } from './alpine.js?v=1.2.8';

// a growing list of flat-shaded triangles in the world's own space, lit per face as they are added
export class Faces {
  constructor(ctx) { this.ctx = ctx; this.pos = []; this.nrm = []; this.col = []; this.uv = []; this.rk = []; this.L = [0, 0, 0]; this.out = null; }
  // a, b, c: [x, y, z]; uv: three [u, v] or null; kind 0 rock, 1 cut, 2 masonry; seed: the rock's own number; tint
  tri(a, b, c, kind = 0, seed = 0, uv = null, tint = 1, vis = 1) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    // faces look away from the solid's inside (this.out: a point within it), whichever way they were given
    if (this.out && ((a[0] + b[0] + c[0]) / 3 - this.out[0]) * nx + ((a[1] + b[1] + c[1]) / 3 - this.out[1]) * ny + ((a[2] + b[2] + c[2]) / 3 - this.out[2]) * nz < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; if (uv) uv = [uv[0], uv[2], uv[1]]; }
    // (the low sun reaches a face only where the land lets it: the same test the land itself is lit by)
    const mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3, mz = (a[2] + b[2] + c[2]) / 3, L = this.ctx.light(mx, my, mz, nx, ny, nz, this.L, vis * (0.2 + 0.8 * this.ctx.sunVis(mx + nx, my + ny + 0.5, mz + nz)));
    for (const [k, p] of [[0, a], [1, b], [2, c]]) { this.pos.push(p[0], p[1], p[2]); this.nrm.push(nx, ny, nz); this.col.push(L[0] * tint * 1.25, L[1] * tint * 1.25, L[2] * tint * 1.25); this.rk.push(kind, seed); if (uv) this.uv.push(uv[k][0], uv[k][1]); else this.uv.push(0, 0); }
  }
  quad(a, b, c, d, kind, seed, uv, tint, vis) { this.tri(a, b, c, kind, seed, uv && [uv[0], uv[1], uv[2]], tint, vis); this.tri(a, c, d, kind, seed, uv && [uv[0], uv[2], uv[3]], tint, vis); }
  mesh(mat, name) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aRock', new THREE.Float32BufferAttribute(this.rk, 2));
    const m = new THREE.Mesh(g, mat); m.name = name; return m;
  }
}

// ---------------------------------------------------------------- cut faces and retaining walls along the road
// Round 2 (Dirigent's review: "flat tilted slabs with sharp ends, gaps under and between them"): the rock is one skin
// the whole length of a cut, grown out of the hill behind it. Every ring has the same count of points, so every pair
// joins (no seams); a ring is steep from the gutter, breaks at a ledge or two, then leans back until it IS the land
// (its upper points lie on the hillside and its last one under it), so nothing has a top that could float; where the
// land's step fades the ring sinks into the gutter and the cut ends as a wedge of rock, never as a cut-off slab.
// Beds step in and out along the face (their offsets drift along the road, so strata run through), buttresses stand
// out every dozen metres or so, each corner is knocked off true. Returns the heights per sample and hand (flora
// keeps out from under the skin) and leaves the ledges where something may grow (AL.ledges).
export function cuts(ctx, F) {
  const AL = ctx.alp, T = ctx.track, n = T.n, h = ctx.hAt, H = [new Float32Array(n), new Float32Array(n)], STEP = 2;
  const BACK = 15.5, FOOT = 3.3, M = 8, ledges = [];
  for (const [q, sg] of [[0, 1], [1, -1]]) {
    const rings = [];
    for (let v = 0; v <= n; v += STEP) {
      const i = v % n, s = i * T.step, half = T.half[i] + 0.6, uphill = sg * AL.upL[i] > 0, wall = AL.biome[i] === BIOME.village;
      const at = (e) => T.point(s, sg * (half + e)), gnd = (e) => { const p = at(e); return h(p[0], p[2]); };
      let Hc = 0; const yf = gnd(FOOT) - 0.6;
      if (uphill && AL.open[q][i] && T.kind[i] < 2 && AL.up[i] > 0.6) { const pb = at(BACK); if (ctx.edge(pb[0], pb[2]) > BACK * 0.8) Hc = Math.max(0, gnd(BACK) - yf - 0.6); }
      if (wall) Hc = Math.min(Hc, 3.4, Math.max(0, gnd(FOOT + 2.2) - yf + 0.2)); // a wall is no taller than the ground it holds
      if (Hc < 0.5) { rings.push(null); continue; }
      H[q][i] = Hc; for (let k = 1; k < STEP; k++) H[q][(i + k) % n] = Hc;
      const k01 = Math.min(1, Hc / 4), butt = Math.pow(Math.max(0, vnoise(s * 0.06 + q * 9.1, 4.7) - 0.45) / 0.55, 1.5), pts = [], xyz = [];
      for (let k = 0; k <= M; k++) {
        // (round 3: a bed is not level and not the same height from one metre to the next, so no rows of rectangles)
        const t0 = k / M, t = wall || k === 0 || k === M ? t0 : Math.min(0.97, Math.max(0.03, t0 + (vnoise(v * 0.9 + k * 3.3, q * 5 + 1.7) - 0.5) * 0.1 + (vnoise(s * 0.045, k * 2.1 + 9) - 0.5) * 0.09 + Math.sin(s * 0.021 + k) * 0.02));
        let e, y;
        if (wall) { e = k < 5 ? FOOT + 0.05 * k : FOOT + 0.3 + (k - 4) * 0.7; y = k < 5 ? yf + Hc * (k / 4) : Math.min(yf + Hc + 0.12, gnd(e) + 0.1) - (k === M ? 0.5 : 0); }
        else {
          // steep below, a ledge about a third and two thirds up, leaning back above
          const lean = Math.pow(t, 1.7), ledge = (t > 0.3 ? 0.9 : 0) + (t > 0.62 ? 1.1 : 0);
          e = FOOT + (BACK - 2.5 - FOOT) * lean * 0.8 + ledge * k01 + (vnoise(k * 7.31 + q * 3.1, s * 0.03) - 0.5) * 1.5 * k01 - butt * 1.5 * k01 * Math.sin(Math.min(1, t * 1.6) * Math.PI);
          e = Math.max(2.5, Math.min(BACK - 1.2, e)); if (k === M) e = BACK;
          const rise = yf + Hc * (1 - Math.pow(1 - t, 2.1)), land = gnd(e);
          y = k === M ? land - 0.5 : Math.max(rise, land + 0.25 * (1 - t)); // never under the land it stands in front of
          if (k > 0 && k < M) { e += ((vnoise(v * 1.7 + k * 5.3, q + 0.5) - 0.5) * 1.0 + (vnoise(s * 0.11 + 31, k * 0.35 + q) - 0.5) * 1.7 * Math.sin(t * Math.PI)) * k01; y += (vnoise(v * 2.3 + k * 1.9, q + 7.5) - 0.5) * 0.7 * k01; e = Math.max(2.4, e); }
        }
        const p = at(e); pts.push([e, y - yf]); xyz.push([p[0], y, p[2]]);
      }
      const pin = at(BACK + 1.5); rings.push({ s, pts, xyz, kind: wall ? 2 : 1, inside: [pin[0], yf - 5, pin[2]], Hc, wall });
      if (!wall && Hc > 4 && v % 8 === 0) { const p = xyz[v % 16 === 0 ? 3 : 5]; ledges.push([p[0], p[1], p[2], Hc]); }
    }
    // join every ring to the next; where a cut begins or ends the missing ring is its neighbour sunk to the gutter
    const sunk = (R) => ({ s: R.s, pts: R.pts.map(([e]) => [e, 0]), xyz: R.xyz.map((p) => [p[0], R.xyz[0][1] - 0.2, p[2]]), kind: R.kind, inside: R.inside, wall: R.wall });
    for (let r = 0; r < rings.length - 1; r++) {
      let a = rings[r], b = rings[r + 1]; if (!a && !b) continue;
      if (!a) { a = sunk(b); a.xyz = a.xyz.map((p, k) => { const sh = T.point(b.s - STEP * T.step, sg * (T.half[Math.floor(b.s / T.step) % n] + 0.6 + b.pts[k][0])); return [sh[0], p[1], sh[2]]; }); a.s = b.s - STEP * T.step; }
      if (!b) { b = sunk(a); b.xyz = b.xyz.map((p, k) => { const sh = T.point(a.s + STEP * T.step, sg * (T.half[Math.floor(a.s / T.step) % n] + 0.6 + a.pts[k][0])); return [sh[0], p[1], sh[2]]; }); b.s = a.s + STEP * T.step; }
      const seed = Math.floor(a.s / 40) * 0.77; F.out = (rings[r] || rings[r + 1]).inside;
      for (let k = 0; k < M; k++) {
        // what faces up at the top is the hill's own ground coming over the lip (kind 0: moss and snow, no drill marks)
        const kd = k >= M - 2 ? 0 : a.kind, uv = [[a.s, a.pts[k][1]], [b.s, b.pts[k][1]], [b.s, b.pts[k + 1][1]], [a.s, a.pts[k + 1][1]]];
        if (vnoise(r * 3.1 + k * 7.7, q + 2.2) > 0.5) F.quad(a.xyz[k], b.xyz[k], b.xyz[k + 1], a.xyz[k + 1], kd, seed, uv); else F.quad(b.xyz[k], b.xyz[k + 1], a.xyz[k + 1], a.xyz[k], kd, seed, [uv[1], uv[2], uv[3], uv[0]]); // (each quad cut along its own diagonal)
      }
    }
  }
  AL.cutH = H; AL.ledges = ledges;
  // true when (x, z) lies under a cut's skin (between its foot and where it meets the hill)
  AL.underCut = (x, z, e) => { if (e > BACK + 1 || e < FOOT - 0.9) return false; const nr = ctx.nearRoad(x, z, 2); if (!nr) return false; return H[handOf(T, nr.i, x, z) > 0 ? 0 : 1][nr.i] > 0.5; };
  return H;
}

// ---------------------------------------------------------------- rock masses
// A mass built in beds: rings of points from the foot up, each bed its own girth (ledges and overhangs), closed on top.
// o: x, y (its foot, sunk already), z, rx, rz, h, sides, beds, taper (0 a block, 1 a point), lean [x, z] metres at
// the top, rot, seed, jag (how ragged), kind, tint
export function mass(F, o) {
  const S = o.sides || 9, B = o.beds || Math.max(3, Math.round(o.h / 2.6)), seed = o.seed || 1, rings = [], c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0);
  for (let b = 0; b <= B; b++) {
    const t = b / B, y = o.y + o.h * t, girth = (1 - (o.taper ?? 0.3) * Math.pow(t, 1.4)) * (1 + (vnoise(b * 5.7 + seed, seed * 3.3) - 0.45) * (o.jag ?? 0.42) * (b && b < B ? 1 : 0.3)), ring = [];
    for (let k = 0; k < S; k++) {
      const a = (k + 0.25 * Math.sin(b * 1.7 + seed)) / S * Math.PI * 2, r = girth * (0.82 + 0.36 * vnoise(k * 3.1 + seed * 7, b * 0.6 + seed)), lx = Math.cos(a) * o.rx * r, lz = Math.sin(a) * o.rz * r;
      ring.push([o.x + lx * c - lz * sn + (o.lean ? o.lean[0] * t : 0), y + (b === B ? (vnoise(k * 1.9, seed) - 0.5) * o.h * 0.08 : 0), o.z + lx * sn + lz * c + (o.lean ? o.lean[1] * t : 0)]);
    }
    rings.push(ring);
  }
  F.out = [o.x + (o.lean ? o.lean[0] * 0.5 : 0), o.y + o.h * 0.5, o.z + (o.lean ? o.lean[1] * 0.5 : 0)];
  for (let b = 0; b < B; b++) for (let k = 0; k < S; k++) { const k1 = (k + 1) % S; F.quad(rings[b][k], rings[b][k1], rings[b + 1][k1], rings[b + 1][k], o.kind || 0, seed, null, o.tint ?? 1); }
  const top = rings[B], cx = top.reduce((a, p) => a + p[0], 0) / S, cy = top.reduce((a, p) => a + p[1], 0) / S + o.h * 0.03, cz = top.reduce((a, p) => a + p[2], 0) / S;
  for (let k = 0; k < S; k++) F.tri(top[k], top[(k + 1) % S], [cx, cy, cz], o.kind || 0, seed, null, o.tint ?? 1);
}
// a natural arch: a band of rock swept over from one foot to the other; o: x, y, z, rot, span (half the opening), rise,
// thick, deep
export function arch(F, o) {
  const N = 14, c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), rings = [], seed = o.seed || 2;
  for (let k = 0; k <= N; k++) {
    const a = Math.PI * k / N, th = o.thick * (1.5 - 0.75 * Math.sin(a)) * (0.85 + 0.3 * vnoise(k * 2.3, seed)), dp = o.deep * (0.85 + 0.3 * vnoise(k * 1.7, seed + 4)) * (1.2 - 0.3 * Math.sin(a));
    const cxl = -Math.cos(a) * (o.span + o.thick * 0.5), cy = Math.sin(a) * o.rise - (k === 0 || k === N ? 2.5 : 0), ox = -Math.cos(a), oy = Math.sin(a) * 0.9 + 0.15, ring = [];
    for (const [r, d] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { const lx = cxl + ox * th * r, ly = cy + oy * th * r + (r > 0 ? 0 : 0), lz = dp * d * (1 + 0.2 * vnoise(k + r * 3, d * 5 + seed)); ring.push([o.x + lx * c - lz * s, o.y + ly, o.z + lx * s + lz * c]); }
    rings.push(ring);
  }
  for (let k = 0; k < N; k++) for (let q = 0; q < 4; q++) { const q1 = (q + 1) % 4, A0 = rings[k], A1 = rings[k + 1]; F.out = [0, 1, 2].map((d) => (A0[0][d] + A0[2][d] + A1[0][d] + A1[2][d]) / 4); F.quad(rings[k][q], rings[k + 1][q], rings[k + 1][q1], rings[k][q1], 0, seed); }
}

// ---------------------------------------------------------------- boulders and talus (instanced, two shapes)
// items: [x, z, radius, squash, tint]; standing on the lowest ground under them, sunk a little
export function boulders(ctx, mat, items, name = 'alp-rocks') {
  const out = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color(), L = [0, 0, 0], R = ART.rng(91);
  for (const [shape, list] of [[0, items.filter((t, k) => k % 2 === 0)], [1, items.filter((t, k) => k % 2 === 1)]]) {
    if (!list.length) continue;
    const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = shape ? 0.7 + 0.5 * vnoise(x * 2.1 + 3, z * 2.1 + y * 1.3) : 0.75 + 0.45 * (Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 0.5 + 0.5), yy = shape ? Math.round(y * k * 2.4) / 2.4 : y * k; P.setXYZ(i, x * k, Math.max(-0.4, yy), z * k); }
    g.computeVertexNormals();
    const im = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach((t, k) => {
      const [x, z, r, sq, tint = 1, yy] = t, base = yy ?? ctx.ground(x, z, r * 1.1);
      e.set(R() * 0.5 - 0.25, R() * 6.28, R() * 0.5 - 0.25); q.setFromEuler(e); m4.compose(p.set(x, base + r * sq * 0.12, z), q, sc.set(r, r * sq, r * (0.75 + R() * 0.5))); im.setMatrixAt(k, m4);
      ctx.light(x, base + r, z, 0, 0.8, 0, L, ctx.sunVis(x, base + r, z) * 0.7 + 0.3); const v = tint * (1.05 + R() * 0.4);
      im.setColorAt(k, c.setRGB(L[0] * v, L[1] * v, L[2] * v));
      if (yy === undefined) ctx.placed.push({ x, z, r: r * 1.1, y0: base, what: name });
    });
    im.name = name + (shape ? '-b' : ''); ctx.root.add(im); out.push(im);
  }
  return out;
}
export { fbm };
