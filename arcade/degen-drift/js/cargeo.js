// DEGEN DRIFT: the cars' geometry tools (11-28 (9), ruling 47: "I feel like the cars are the showpieces. They should look
// their best"): the indexed builder the bodies always used (moved out of carmesh.js), a sampler of the paint as it is drawn
// (Skin: what is laid on a car, or set into it, reads the drawn triangles themselves, so nothing sinks under the paint and
// nothing has to search for it), holes cut in the paint (Geo.cut: lamps, grilles, intakes and vents are real recesses), and
// the outlines those are made from. Pure numbers but for geometry(); no files, nothing downloaded.
import * as THREE from '../vendor/three/three.module.min.js?v=1.2.8';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
export const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---------------------------------------------------------------- an indexed geometry builder (position, colour)
export class Geo {
  constructor(alpha = false) { this.p = []; this.c = []; this.i = []; this.a = alpha ? [] : null; this.nFix = null; this.A = 1; }
  get n() { return this.p.length / 3; }
  get tris() { return this.i.length / 3; }
  v(x, y, z, c = 1) { this.p.push(x, y, z); if (Array.isArray(c)) this.c.push(c[0], c[1], c[2]); else this.c.push(c, c, c); if (this.a) this.a.push(this.A); return this.n - 1; }
  // rows[k][m] = [x, y, z]; a quad between rows k, k+1 and points m, m+1; flip reverses the winding
  grid(rows, flip = false, col = () => 1) {
    const M = rows[0].length, base = this.n;
    rows.forEach((r, k) => r.forEach((p, m) => this.v(p[0], p[1], p[2], typeof col === 'function' ? col(k, m) : col)));
    for (let k = 0; k < rows.length - 1; k++) for (let m = 0; m < M - 1; m++) {
      const a = base + k * M + m, b = a + 1, c = a + M, d = c + 1;
      if (flip) this.i.push(a, c, b, b, c, d); else this.i.push(a, b, c, b, d, c);
    }
    return base;
  }
  // the same, turned so its faces look along ref (the first quad with any area is asked)
  gridTo(rows, ref, col = () => 1) {
    let flip = false;
    out: for (let k = 0; k < rows.length - 1; k++) for (let m = 0; m < rows[0].length - 1; m++) {
      const c = cross(sub(rows[k][m + 1], rows[k][m]), sub(rows[k + 1][m], rows[k][m])); if (Math.hypot(...c) < 1e-9) continue;
      flip = dot(c, ref) < 0; break out;
    }
    return this.grid(rows, flip, col);
  }
  // a fan: centre, then a closed perimeter
  fan(ctr, per, flip = false, col = 1) {
    const c = this.v(ctr[0], ctr[1], ctr[2], col), b = this.n;
    per.forEach((p) => this.v(p[0], p[1], p[2], col));
    for (let k = 0; k < per.length; k++) { const a = b + k, d = b + (k + 1) % per.length; if (flip) this.i.push(c, d, a); else this.i.push(c, a, d); }
  }
  // a three.js geometry (indexed or not), coloured
  add(g, col = 1) {
    const P = g.attributes.position, base = this.n;
    for (let k = 0; k < P.count; k++) this.v(P.getX(k), P.getY(k), P.getZ(k), col);
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(base + g.index.getX(k));
    else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    g.dispose();
  }
  // a box, turned and placed
  box(w, h, d, x, y, z, { rx = 0, ry = 0, rz = 0, col = 1 } = {}) {
    const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); this.add(g, col);
  }
  // a convex outline extruded along a direction (a thin plate): pts are [x, y, z] in order, d the thickness vector; bevel
  // (metres): its edges cut back that much on both faces, so they catch the light
  plate(pts, d, col = 1, bevel = 0) {
    const n = pts.length, cx = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / n), th = Math.hypot(...d), u = unit(d);
    const shift = (q, k) => q.map((p) => add3(p, d, k));
    const inset = (q) => (bevel ? q.map((p) => { const v = sub(p, cx), l = Math.hypot(...v) || 1; return add3(p, v, -bevel / l); }) : q);
    // the outline's own winding against the thickness decides which way its faces look
    let area = [0, 0, 0]; for (let k = 0; k < n; k++) area = add3(area, cross(sub(pts[k], cx), sub(pts[(k + 1) % n], cx)));
    const fl = dot(area, u) > 0;
    const front = inset(pts), back = shift(inset(pts), 1);
    this.fan(add3(cx, d, 0), front, fl, col); this.fan(add3(cx, d, 1), back, !fl, col);
    const rings = bevel ? [front, shift(pts, Math.min(0.45, bevel / th)), shift(pts, 1 - Math.min(0.45, bevel / th)), back] : [front, back];
    for (let r = 0; r < rings.length - 1; r++) { const rows = [rings[r], rings[r + 1]].map((q) => [...q, q[0]]); this.grid(rows, !fl, () => col); }
  }
  // everything added since vertex v0 / index i0, again on the other side of the car
  mirror(v0, i0) {
    const base = this.n, n1 = this.n, e1 = this.i.length;
    for (let k = v0; k < n1; k++) { this.p.push(-this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]); this.c.push(this.c[k * 3], this.c[k * 3 + 1], this.c[k * 3 + 2]); if (this.a) this.a.push(this.a[k]); }
    for (let k = i0; k < e1; k += 3) this.i.push(base + this.i[k] - v0, base + this.i[k + 2] - v0, base + this.i[k + 1] - v0);
  }
  mark() { return [this.n, this.i.length]; }
  // a hole in what has been built so far (the body's paint): every triangle facing the view is cut along the convex
  // outline (in the view's u, v, anticlockwise) and what is inside it is dropped; new corners take their place, colour and
  // normal (N, the paint's normals so far, grows with them) straight from the edge they lie on. Then the neighbours across
  // the cut edges take the same corners, so no hairline opens between them.
  cut(view, poly, N, near, far) {
    const [iu, iv, id, sg] = VIEWS[view], P = this.p, I = this.i, m = poly.length, K = 2097152;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [u, v] of poly) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const L = poly.map((a, k) => { const b = poly[(k + 1) % m], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l, a[0], a[1]]; });
    const s = (k, q) => (P[q * 3 + iu] - L[k][2]) * L[k][0] + (P[q * 3 + iv] - L[k][3]) * L[k][1]; // > 0: inside of edge k
    // the edges that were cut: each a straight line with the corners now on it (edge: the piece of it between two of them)
    const edge = new Map(), marked = new Set(), keyOf = (a, b) => (a < b ? a * K + b : b * K + a);
    const rootOf = (a, b) => { const k = keyOf(a, b); let R = edge.get(k); if (!R) edge.set(k, (R = new Map([[a, 0], [b, 1]]))); return R; };
    const mid = (a, b, f) => {
      const R = rootOf(a, b), ta = R.get(a), tb = R.get(b), t = lerp(ta, tb, f); let q = -1;
      for (const [v, tv] of R) if (Math.abs(tv - t) < 1e-5) { q = v; break; }
      if (q === a || q === b) return q;
      if (q < 0) { q = this.n; for (let j = 0; j < 3; j++) { P.push(lerp(P[a * 3 + j], P[b * 3 + j], f)); this.c.push(lerp(this.c[a * 3 + j], this.c[b * 3 + j], f)); N.push(lerp(N[a * 3 + j], N[b * 3 + j], f)); } R.set(q, t); }
      edge.set(keyOf(a, q), R); edge.set(keyOf(q, b), R); marked.add(a); marked.add(b); marked.add(q); return q;
    };
    const out = []; let hit = 0;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2];
      const ua = P[a * 3 + iu], ub = P[b * 3 + iu], uc = P[c * 3 + iu], va = P[a * 3 + iv], vb = P[b * 3 + iv], vc = P[c * 3 + iv];
      if (Math.min(ua, ub, uc) >= u1 || Math.max(ua, ub, uc) <= u0 || Math.min(va, vb, vc) >= v1 || Math.max(va, vb, vc) <= v0) { out.push(a, b, c); continue; }
      const d = (P[a * 3 + id] + P[b * 3 + id] + P[c * 3 + id]) / 3 * sg;
      if (d < near || d > far) { out.push(a, b, c); continue; }
      // facing the view (the outward normal's sign along it)
      const j1 = (id + 1) % 3, j2 = (id + 2) % 3, nd = (P[b * 3 + j1] - P[a * 3 + j1]) * (P[c * 3 + j2] - P[a * 3 + j2]) - (P[b * 3 + j2] - P[a * 3 + j2]) * (P[c * 3 + j1] - P[a * 3 + j1]);
      if (nd * sg <= 0) { out.push(a, b, c); continue; }
      // what of it is inside (clipped in u, v first), and which of the outline's edges bound that
      let q = [[ua, va], [ub, vb], [uc, vc]];
      for (let k = 0; k < m && q.length > 2; k++) { const r = []; for (let j = 0; j < q.length; j++) { const p0 = q[j], p1 = q[(j + 1) % q.length], s0 = (p0[0] - L[k][2]) * L[k][0] + (p0[1] - L[k][3]) * L[k][1], s1 = (p1[0] - L[k][2]) * L[k][0] + (p1[1] - L[k][3]) * L[k][1]; if (s0 > 1e-7) r.push(p0); if ((s0 > 1e-7) !== (s1 > 1e-7)) { const f = s0 / (s0 - s1); r.push([lerp(p0[0], p1[0], f), lerp(p0[1], p1[1], f)]); } } q = r; }
      let ar = 0; for (let j = 1; j < q.length - 1; j++) ar += Math.abs((q[j][0] - q[0][0]) * (q[j + 1][1] - q[0][1]) - (q[j][1] - q[0][1]) * (q[j + 1][0] - q[0][0]));
      if (q.length < 3 || ar < 1e-9) { out.push(a, b, c); continue; }
      hit++;
      const by = []; for (let k = 0; k < m; k++) for (let j = 0; j < q.length; j++) { const p0 = q[j], p1 = q[(j + 1) % q.length]; if (Math.abs((p0[0] - L[k][2]) * L[k][0] + (p0[1] - L[k][3]) * L[k][1]) < 1e-6 && Math.abs((p1[0] - L[k][2]) * L[k][0] + (p1[1] - L[k][3]) * L[k][1]) < 1e-6 && Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) > 1e-6) { by.push(k); break; } }
      let pl = [a, b, c];
      for (const k of by) {
        if (pl.length < 3) break;
        const In = [], Ou = [], val = pl.map((x) => { const y = s(k, x); return Math.abs(y) < 1e-6 ? 0 : y; });
        for (let j = 0; j < pl.length; j++) {
          const x = pl[j], y = pl[(j + 1) % pl.length], sx = val[j], sy = val[(j + 1) % pl.length];
          if (sx >= 0) In.push(x); if (sx <= 0) Ou.push(x);
          if (sx * sy < 0) { const z = mid(x, y, sx / (sx - sy)); In.push(z); Ou.push(z); }
        }
        if (val.some((y) => y < 0)) for (let j = 1; j < Ou.length - 1; j++) out.push(Ou[0], Ou[j], Ou[j + 1]);
        pl = val.some((y) => y > 0) ? In : [];
      }
    }
    if (!hit) return 0;
    // the neighbours: a triangle with a cut corner on one of its edges is split there too
    const fin = [];
    const between = (a, b) => { const R = edge.get(keyOf(a, b)); if (!R || R.size < 3) return -1; const ta = R.get(a), tb = R.get(b); let best = -1, bd = 1e9; for (const [v, t] of R) if ((t - ta) * (t - tb) < -1e-12) { const e = Math.abs(t - ta); if (e < bd) { bd = e; best = v; } } if (best >= 0) { edge.set(keyOf(a, best), R); edge.set(keyOf(best, b), R); } return best; };
    const emit = (a, b, c) => {
      if (a === b || b === c || c === a) return;
      if (marked.has(a) + marked.has(b) + marked.has(c) >= 2) {
        let e = between(a, b); if (e >= 0) { emit(a, e, c); emit(e, b, c); return; }
        e = between(b, c); if (e >= 0) { emit(b, e, a); emit(e, c, a); return; }
        e = between(c, a); if (e >= 0) { emit(c, e, b); emit(e, a, b); return; }
      }
      fin.push(a, b, c);
    };
    for (let t = 0; t < out.length; t += 3) emit(out[t], out[t + 1], out[t + 2]);
    this.i = fin;
    return hit;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    if (this.a) { const c = new Float32Array(n * 4); for (let k = 0; k < n; k++) { c[k * 4] = this.c[k * 3]; c[k * 4 + 1] = this.c[k * 3 + 1]; c[k * 4 + 2] = this.c[k * 3 + 2]; c[k * 4 + 3] = this.a[k]; } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); }
    else g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeVertexNormals();
    for (const [at, N] of this.nFix || []) g.attributes.normal.array.set(N, at * 3);
    return g;
  }
}

// the normals of a mesh (area-weighted over what meets at each vertex): P flat positions, I its triangles
export function facetNormals(P, I, out = new Float32Array(P.length)) {
  out.fill(0);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    out[a] += nx; out[a + 1] += ny; out[a + 2] += nz; out[b] += nx; out[b + 1] += ny; out[b + 2] += nz; out[c] += nx; out[c + 1] += ny; out[c + 2] += nz;
  }
  for (let k = 0; k < out.length; k += 3) { const l = Math.hypot(out[k], out[k + 1], out[k + 2]) || 1; out[k] /= l; out[k + 1] /= l; out[k + 2] /= l; }
  return out;
}

// ---------------------------------------------------------------- the paint as it is drawn
// a view looks along one axis: [u axis, v axis, depth axis, sign]: what it finds is the outermost paint at (u, v).
// front and rear: (x, y); side: (z, y), the left side, x > 0; top: (x, z)
export const VIEWS = { front: [0, 1, 2, 1], rear: [0, 1, 2, -1], side: [2, 1, 0, 1], sideR: [2, 1, 0, -1], top: [0, 2, 1, 1] };
const CELL = 0.05;
export class Skin {
  // P, N: the paint's positions and normals (flat arrays); I its triangles; only what faces the view is kept
  constructor(P, N, I) { this.P = P; this.N = N; this.I = I; this.v = {}; }
  view(name) {
    if (this.v[name]) return this.v[name];
    const { P, I } = this, [iu, iv, id, sg] = VIEWS[name], T = [], j = (id + 1) % 3, l = (id + 2) % 3;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      if ((name === 'side' && P[a] + P[b] + P[c] < 0.3) || (id === 2 && (P[a + 2] + P[b + 2] + P[c + 2]) * sg < 0)) continue;
      if (((P[b + j] - P[a + j]) * (P[c + l] - P[a + l]) - (P[b + l] - P[a + l]) * (P[c + j] - P[a + j])) * sg <= 1e-9) continue; // (facing away)
      T.push(a, b, c);
      for (let k = 0; k < 3; k++) { const q = k === 0 ? a : k === 1 ? b : c, u = P[q + iu], v = P[q + iv]; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
    }
    // a grid of cells, each the head of a list of the triangles that reach into it
    const W = Math.ceil((u1 - u0) / CELL) + 1, H = Math.ceil((v1 - v0) / CELL) + 1, head = new Int32Array(W * H).fill(-1), next = [], tri = [];
    for (let t = 0; t < T.length; t += 3) {
      const a = T[t], b = T[t + 1], c = T[t + 2], ua = P[a + iu], ub = P[b + iu], uc = P[c + iu], va = P[a + iv], vb = P[b + iv], vc = P[c + iv];
      const i0 = Math.floor((Math.min(ua, ub, uc) - u0) / CELL), i1 = Math.floor((Math.max(ua, ub, uc) - u0) / CELL), j0 = Math.floor((Math.min(va, vb, vc) - v0) / CELL), j1 = Math.floor((Math.max(va, vb, vc) - v0) / CELL);
      for (let y = j0; y <= j1; y++) for (let x = i0; x <= i1; x++) { const k = y * W + x; next.push(head[k]); tri.push(t); head[k] = tri.length - 1; }
    }
    return (this.v[name] = { T, W, H, u0, v0, head, next, tri, iu, iv, id, sg });
  }
  // the outermost paint at (u, v): { p, n }, or null off the car
  hit(name, u, v) {
    const V = this.view(name), i = Math.floor((u - V.u0) / CELL), j = Math.floor((v - V.v0) / CELL);
    if (i < 0 || j < 0 || i >= V.W || j >= V.H) return null;
    const { P, N } = this, { T, iu, iv, id, sg, next, tri } = V; let best = -1e9, bt = -1, b0 = 0, b1 = 0;
    for (let e = V.head[j * V.W + i]; e >= 0; e = next[e]) {
      const t = tri[e], a = T[t], b = T[t + 1], c = T[t + 2], ua = P[a + iu], va = P[a + iv];
      const du1 = P[b + iu] - ua, dv1 = P[b + iv] - va, du2 = P[c + iu] - ua, dv2 = P[c + iv] - va, det = du1 * dv2 - du2 * dv1; if (Math.abs(det) < 1e-12) continue;
      const w1 = ((u - ua) * dv2 - (v - va) * du2) / det, w2 = ((v - va) * du1 - (u - ua) * dv1) / det;
      if (w1 < -1e-5 || w2 < -1e-5 || w1 + w2 > 1 + 1e-5) continue;
      const d = (P[a + id] * (1 - w1 - w2) + P[b + id] * w1 + P[c + id] * w2) * sg;
      if (d > best) { best = d; bt = t; b0 = w1; b1 = w2; }
    }
    if (bt < 0) return null;
    const a = T[bt], b = T[bt + 1], c = T[bt + 2], w0 = 1 - b0 - b1;
    return { p: [P[a] * w0 + P[b] * b0 + P[c] * b1, P[a + 1] * w0 + P[b + 1] * b0 + P[c + 1] * b1, P[a + 2] * w0 + P[b + 2] * b0 + P[c + 2] * b1], n: unit([N[a] * w0 + N[b] * b0 + N[c] * b1, N[a + 1] * w0 + N[b + 1] * b0 + N[c + 1] * b1, N[a + 2] * w0 + N[b + 2] * b0 + N[c + 2] * b1]) };
  }
  // the same, walking in toward (cu, cv) when (u, v) is just off the car
  near(name, u, v, cu, cv) {
    for (let k = 0; k <= 40; k++) { const t = k / 40, h = this.hit(name, lerp(u, cu, t), lerp(v, cv, t)); if (h) return h; }
    return null;
  }
}

// ---------------------------------------------------------------- outlines in a view's (u, v)
// each is a list of columns [[u, v top], [u, v bottom]] from one end to the other, so it closes as a ring (top there, bottom
// back) and fills as a strip
export function boxOutline(u0, u1, v0, v1, r, step, nc = 3) {
  r = Math.min(r, (v1 - v0) / 2, (u1 - u0) / 2);
  const cols = [], a = (k) => k / nc * Math.PI / 2;
  for (let k = 0; k <= nc; k++) { const c = Math.cos(a(k)), s = Math.sin(a(k)); cols.push([[u0 + r * (1 - c), v1 - r * (1 - s)], [u0 + r * (1 - c), v0 + r * (1 - s)]]); }
  const n = Math.max(1, Math.ceil((u1 - u0 - 2 * r) / step));
  for (let k = 1; k < n; k++) { const u = lerp(u0 + r, u1 - r, k / n); cols.push([[u, v1], [u, v0]]); }
  for (let k = nc; k >= 0; k--) { const c = Math.cos(a(k)), s = Math.sin(a(k)); cols.push([[u1 - r * (1 - c), v1 - r * (1 - s)], [u1 - r * (1 - c), v0 + r * (1 - s)]]); }
  return cols;
}
export function ellOutline(u, v, ru, rv, ang, n = 10) {
  const cols = [], c = Math.cos(ang), s = Math.sin(ang), R = (x, y) => [u + x * c - y * s, v + x * s + y * c];
  for (let k = 0; k <= n; k++) { const t = Math.PI * (1 - k / n), x = Math.cos(t) * ru, y = Math.sin(t) * rv; cols.push([R(x, y), R(x, -y)]); }
  return cols;
}
// a strip w wide along a polyline (its corners kept as columns, mitred), its ends a little rounded
export function lineOutline(pts, w, step, r = 0.4) {
  const P = [[...pts[0], 0]]; let L = 0;
  for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / step)); for (let j = 1; j <= n; j++) P.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n), L + d * j / n]); L += d; }
  const dir = (k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const re = w * r, cols = [];
  const col = (x, y, n, hw) => cols.push(n[1] >= 0 ? [[x + n[0] * hw, y + n[1] * hw], [x - n[0] * hw, y - n[1] * hw]] : [[x - n[0] * hw, y - n[1] * hw], [x + n[0] * hw, y + n[1] * hw]]);
  const n0 = dir(0), nN = dir(P.length - 1), t0 = [n0[1], -n0[0]], tN = [nN[1], -nN[0]];
  col(P[0][0], P[0][1], n0, w / 2 - re); col(P[0][0] + t0[0] * re * 0.3, P[0][1] + t0[1] * re * 0.3, n0, w / 2 - re * 0.28); col(P[0][0] + t0[0] * re, P[0][1] + t0[1] * re, n0, w / 2);
  for (let k = 1; k < P.length - 1; k++) if (P[k][2] > re * 1.5 && P[k][2] < L - re * 1.5) col(P[k][0], P[k][1], dir(k), w / 2);
  const E = P[P.length - 1];
  col(E[0] - tN[0] * re, E[1] - tN[1] * re, nN, w / 2); col(E[0] - tN[0] * re * 0.3, E[1] - tN[1] * re * 0.3, nN, w / 2 - re * 0.28); col(E[0], E[1], nN, w / 2 - re);
  return cols;
}
export const ringOf = (cols) => [...cols.map((c) => c[0]), ...cols.map((c) => c[1]).reverse()];
// a ring moved outward (w > 0) or inward by w in (u, v), along its own corners' normals
export function offsetRing(ring, w) {
  const n = ring.length; let area = 0; for (let k = 0; k < n; k++) { const a = ring[k], b = ring[(k + 1) % n]; area += a[0] * b[1] - a[1] * b[0]; }
  const sg = area > 0 ? 1 : -1;
  return ring.map((p, k) => {
    let a = ring[(k + n - 1) % n], b = ring[(k + 1) % n];
    const e = (q, r) => { const x = r[0] - q[0], y = r[1] - q[1], l = Math.hypot(x, y); return l < 1e-7 ? null : [y / l * sg, -x / l * sg]; };
    const n0 = e(a, p) || e(p, b), n1 = e(p, b) || n0; if (!n0) return p;
    const mx = n0[0] + n1[0], my = n0[1] + n1[1], l2 = mx * mx + my * my, k2 = l2 > 0.35 ? 2 / l2 : 2 / 0.35 * Math.sqrt(l2 / 0.35);
    return [p[0] + mx * w * k2, p[1] + my * w * k2];
  });
}
