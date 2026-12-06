// DEGEN DRIFT: what is set into a car's body (11-28 (9), ruling 47; the lists of it were always in carbodies.js): the lamps,
// the grilles and intakes, the vents, the louvres, the arches' lips and wells, the panel gaps, the livery. Until now all of
// it was flat patches pushed onto the skin, and boxes; now a lamp, a grille or a vent is a hole cut in the paint with a
// rounded edge, walls and a floor, and what stands in it. Everything reads the paint as it is drawn (cargeo.js Skin).
// Built on the car's left and turned over for its right. The wing, the pipes, the mirrors, the scoop and the cabin's inside
// are in carextras.js.
import * as THREE from '../vendor/three/three.module.min.js?v=1.2.8';
import { clamp, lerp, sub, add3, dot, cross, unit, boxOutline, ellOutline, lineOutline, ringOf, offsetRing } from './cargeo.js?v=1.2.8';

export const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
// vertex shades for the trim (one chrome matcap, darkened per part): gloss black, matte black, slats, polished metal
export const BLACK = 0.11, DEEP = 0.06, SLAT = 0.24, METAL = 0.95, SEAM = 0.03;
export const LAMP = 3.0; // a lamp's strength (the head and tail materials carry the tint)
export const LENS = 0.1; // how much a clear lens hides of what is behind it (the windows: carmesh.js)

// ---------------------------------------------------------------- the workshop: one car being built
export class Shop {
  constructor(S, geos, skin, N) { Object.assign(this, geos); this.geos = geos; this.lampAt = []; this.rims = []; this.S = S; this.B = S.B; this.skin = skin; this.N = N; this.all = Object.values(geos); this.open = this.all.filter((g) => g !== geos.paint); this.spend = {}; }
  // build once on the left, and again turned over on the right (only = true: once, across the middle). set: the geometries
  // it may add to (while holes are cut, not the paint: each hole cuts its own twin)
  both(fn, only = false, set = this.set || this.all) { const m = set.map((g) => g.mark()); fn(); if (!only) set.forEach((g, k) => g.mirror(m[k][0], m[k][1])); }
  // the triangles a part of the car takes (for the report)
  count(name, fn) { const t = () => Object.values(this.geos).reduce((s, g) => s + g.tris, 0), a = t(); fn(); this.spend[name] = (this.spend[name] || 0) + t() - a; }
  // the paint at (u, v) in a view, off proud of it along its normal (a miss walks in toward (cu, cv))
  at(view, u, v, off, cu = u, cv = v) { const h = this.skin.near(view, u, v, cu, cv); return h ? add3(h.p, h.n, off) : null; }
  // the way in at (u, v): the skin's normal, smoothed over a few centimetres (so a deep floor does not fold at an edge)
  way(view, u, v, cu, cv, s = 0.04) {
    let n = [0, 0, 0]; for (const d of [-s, 0, s]) { const h = this.skin.near(view, u + d, v, cu, cv); if (h) n = add3(n, h.n); }
    return unit(n);
  }
  // cut a convex outline out of the paint (and its twin on the other side)
  hole(view, pts, twin) {
    let near = 1e9, far = -1e9; const sg = view === 'rear' ? -1 : 1, id = view === 'side' ? 0 : view === 'top' ? 1 : 2;
    let cu = 0, cv = 0; for (const p of pts) { cu += p[0] / pts.length; cv += p[1] / pts.length; }
    for (const [u, v] of [...pts, [cu, cv]]) { const h = this.skin.near(view, u, v, cu, cv); if (h) { near = Math.min(near, h.p[id] * sg); far = Math.max(far, h.p[id] * sg); } }
    let poly = hull(pts);
    this.paint.cut(view, poly, this.N, near - 0.1, far + 0.06);
    if (twin) { if (view === 'side') this.paint.cut('sideR', poly, this.N, near - 0.1, far + 0.06); else { poly = poly.map(([u, v]) => [-u, v]).reverse(); this.paint.cut(view, poly, this.N, near - 0.1, far + 0.06); } }
  }
  // cut an outline given as columns (a strip that bends is cut in straight runs)
  holeCols(view, cols, grow, twin) {
    const ring = offsetRing(ringOf(cols), grow), m = cols.length, top = (k) => ring[k], bot = (k) => ring[2 * m - 1 - k];
    let i = 0;
    while (i < m - 1) {
      let j = i + 1;
      const bends = (a, b) => { for (const [f, sgn] of [[top, 1], [bot, -1]]) { const p = f(a), q = f(b), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; for (let k = a + 1; k < b; k++) { const r = f(k), d = ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / l * sgn * Math.sign((q[0] - p[0]) || 1); if (d < -0.0025) return true; } } return false; };
      while (j < m - 1 && !bends(i, j + 1)) j++;
      const pts = []; for (let k = i; k <= j; k++) pts.push(top(k), bot(k));
      this.hole(view, pts, twin); i = j;
    }
  }
}
// a convex hull, anticlockwise, thinned: corners that stand out less than 6 mm go (the recess's own edge covers the cut)
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q) => { const r = []; for (const x of q) { while (r.length > 1 && (r[r.length - 1][0] - r[r.length - 2][0]) * (x[1] - r[r.length - 2][1]) - (r[r.length - 1][1] - r[r.length - 2][1]) * (x[0] - r[r.length - 2][0]) <= 1e-9) r.pop(); r.push(x); } r.pop(); return r; };
  let h = [...half(p), ...half([...p].reverse())];
  for (let again = true; again && h.length > 4;) { again = false; for (let k = 0; k < h.length; k++) { const a = h[(k + h.length - 1) % h.length], b = h[k], c = h[(k + 1) % h.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; if (Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l < 0.006) { h.splice(k, 1); again = true; break; } } }
  return h;
}

// columns added where the skin bends between two of them (a wide intake round the nose's corner), so nothing laid along them
// cuts the corner: no chord more than SAG inside the paint
const SAG = 0.0016;
function refine(W, view, cols) {
  let cu = 0, cv = 0; for (const [a, b] of cols) { cu += (a[0] + b[0]) / 2 / cols.length; cv += (a[1] + b[1]) / 2 / cols.length; }
  const out = [cols[0]], bend = (p, q) => { const A = W.at(view, p[0], p[1], 0, cu, cv), C = W.at(view, q[0], q[1], 0, cu, cv), M = W.at(view, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0, cu, cv); return Math.hypot(M[0] - (A[0] + C[0]) / 2, M[1] - (A[1] + C[1]) / 2, M[2] - (A[2] + C[2]) / 2); };
  const go = (a, b, depth) => { if (depth < 3 && Math.max(bend(a[0], b[0]), bend(a[1], b[1])) > SAG) { const m = [[(a[0][0] + b[0][0]) / 2, (a[0][1] + b[0][1]) / 2], [(a[1][0] + b[1][0]) / 2, (a[1][1] + b[1][1]) / 2]]; go(a, m, depth + 1); go(m, b, depth + 1); } else out.push(b); };
  for (let k = 1; k < cols.length; k++) go(cols[k - 1], cols[k], Math.hypot(cols[k][0][0] - cols[k - 1][0][0], cols[k][0][1] - cols[k - 1][0][1]) < 0.02 ? 3 : 0);
  return out;
}

// an outline kept to where there is paint to cut (an intake's outer corner can hang below the bumper's tuck): each column
// drawn in to its longest run on the car, a centimetre short of its edges; columns with none go
function keepOn(W, view, cols) {
  const out = [];
  for (const [a, b] of cols) {
    const n = 12, ok = []; for (let k = 0; k <= n; k++) { const h = W.skin.hit(view, lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)); ok.push(!!h && h.n[1] > -0.85 && (view === 'front' ? h.n[2] : view === 'rear' ? -h.n[2] : 1) > 0.17); }
    let best = [0, -1]; for (let k = 0; k <= n;) { if (!ok[k]) { k++; continue; } let j = k; while (j < n && ok[j + 1]) j++; if (j - k > best[1] - best[0]) best = [k, j]; k = j + 1; }
    if (best[1] < best[0]) continue;
    const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, pad = Math.min(0.3, 0.012 / l), t0 = best[0] === 0 ? 0 : best[0] / n + pad, t1 = best[1] === n ? 1 : best[1] / n - pad; if (t1 <= t0) continue;
    out.push([[lerp(a[0], b[0], t0), lerp(a[1], b[1], t0)], [lerp(a[0], b[0], t1), lerp(a[1], b[1], t1)]]);
  }
  // (its edges eased along it, so one column's luck is not a spike)
  for (let pass = 0; pass < 2; pass++) { const c = out.map((q) => q.map((p) => [...p])); for (let k = 1; k < out.length - 1; k++) for (const e of [0, 1]) { const m = (c[k - 1][e][1] + c[k + 1][e][1]) / 2, v = c[k][e][1]; out[k][e][1] = e ? Math.max(v, (v + m) / 2) : Math.min(v, (v + m) / 2); } }
  return out.length > 3 ? out : cols;
}

// ---------------------------------------------------------------- a recess
// a hole in the paint with a rounded edge (w wide on the paint, standing h off it), walls in to depth, a floor. cols: its
// outline (cargeo.js). floor(p, n, u, v): where the floor is instead, under a ring point. Returns what stands in it needs
function recess(W, view, cols, { w = 0.008, h = 0.0035, depth = 0.03, edge = BLACK, wall = DEEP, floor = DEEP, plane = null, twin = W.twinNext, grow = 0.005 } = {}) {
  const ring = ringOf(cols), m = cols.length, n = ring.length; let cu = 0, cv = 0; for (const p of ring) { cu += p[0] / n; cv += p[1] / n; }
  W.holeCols(view, cols, grow, twin);
  // the floor, under the outline's own points
  const inr = offsetRing(ring, -0.0045), way = inr.map(([u, v]) => W.way(view, u, v, cu, cv)), d = inr.map(([u, v], k) => { const p = W.at(view, u, v, 0, cu, cv); return plane ? plane(p) : add3(p, way[k], -depth); });
  // the edge: the same outline with the two tall ends in pieces no longer than 5 cm, so it lies along the paint there too
  const R = [], D = [];
  for (let k = 0; k < n; k++) { const j = (k + 1) % n, l = Math.hypot(ring[j][0] - ring[k][0], ring[j][1] - ring[k][1]), q = (k === m - 1 || k === n - 1) && l > 0.07 ? Math.ceil(l / 0.05) : 1; for (let f = 0; f < q; f++) { const t = f / q; R.push([lerp(ring[k][0], ring[j][0], t), lerp(ring[k][1], ring[j][1], t)]); D.push([0, 1, 2].map((x) => lerp(d[k][x], d[j][x], t))); } }
  const N = R.length, loop = (q, off) => q.map(([u, v]) => W.at(view, u, v, off, cu, cv)), close = (r) => [...r, r[0]];
  const ub = offsetRing(R, w * 0.5), up = new Array(N).fill(0), nb = ub.map(([u, v]) => W.skin.near(view, u, v, cu, cv).n);
  // (where the paint bulges between two of the crest's points, both stand off that much further: 24 mm at most)
  for (let k = 0; k < N; k++) { const j = (k + 1) % N, P = W.at(view, ub[k][0], ub[k][1], 0, cu, cv), Q = W.at(view, ub[j][0], ub[j][1], 0, cu, cv), M = W.at(view, (ub[k][0] + ub[j][0]) / 2, (ub[k][1] + ub[j][1]) / 2, 0, cu, cv), m1 = unit(add3(nb[k], nb[j])), dip = (M[0] - (P[0] + Q[0]) / 2) * m1[0] + (M[1] - (P[1] + Q[1]) / 2) * m1[1] + (M[2] - (P[2] + Q[2]) / 2) * m1[2]; if (dip > h * 0.5) { const e = Math.min(0.024, dip - h * 0.5); up[k] = Math.max(up[k], e); up[j] = Math.max(up[j], e); } }
  const a = loop(offsetRing(R, w), 0.0006), b = ub.map(([u, v], k) => W.at(view, u, v, h + up[k], cu, cv)), c = offsetRing(R, -0.0015).map(([u, v], k) => W.at(view, u, v, h * 0.55 + up[k], cu, cv));
  W.rims.push({ view, a, b, n: nb, c: loop(offsetRing(ring, -0.0015), 0) }); // (what tools/test/bodies.mjs checks: the edge's outer line, its crest, and the outline the hole shows through)
  W.trim.gridTo([close(a), close(b), close(c)], outward(a, b), () => edge);
  W.trim.grid([close(c), close(D)], false, (k) => (k ? wall * 0.7 : wall));
  W.trim.grid(Array.from({ length: m }, (_, k) => [d[k], d[n - 1 - k]]), false, () => floor);
  return { cu, cv };
}
// (the first strip of an edge looks out of the paint: its direction)
const outward = (a, b) => { const k = 0; return sub(b[k], a[k]); };
// a strip grid over columns: profile [[f across (0 top, 1 bottom), off, colour], ...]
function strip(W, G, view, cols, prof, ref, cu, cv) {
  const rows = cols.map(([t, b]) => prof.map(([f, off]) => W.at(view, lerp(t[0], b[0], f), lerp(t[1], b[1], f), off, cu, cv)));
  G.gridTo(rows, ref, (k, m) => prof[m][2]);
}
const refOf = (W, view, u, v) => { const h = W.skin.near(view, u, v, u, v); return h ? h.n : [0, 0, 1]; };

// ---------------------------------------------------------------- lamps
// a round lamp at c, facing n: a chrome ring, a fluted bowl, the bulb's dome, a lens; back: the can behind it
function roundLamp(W, c, n, r, { back = 0.05, seg = 16 } = {}) {
  const G = W.lamp;
  const up0 = Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], right = unit(cross(up0, n)), up = cross(n, right);
  const ringAt = (q, o, s = seg) => { const out = []; for (let i = 0; i <= s; i++) { const t = i / s * Math.PI * 2, x = Math.cos(t) * r * q, y = Math.sin(t) * r * q; out.push([c[0] + right[0] * x + up[0] * y + n[0] * o, c[1] + right[1] * x + up[1] * y + n[1] * o, c[2] + right[2] * x + up[2] * y + n[2] * o]); } return out; };
  const k = r / 0.066;
  W.trim.grid([ringAt(1.2, -back), ringAt(1.17, -0.004), ringAt(1.1, 0.006 * k), ringAt(0.99, 0.002 * k)], false, (q) => [DEEP, 0.4, METAL, METAL * 0.75][q]);
  // the bowl: flutes, its bright middle
  G.grid([ringAt(1.0, 0.001 * k), ringAt(0.74, -0.02 * k), ringAt(0.42, -0.032 * k)], false, (q, i) => LAMP * [0.16, 0.3, 0.42][q] * (i % 2 ? 0.72 : 1.15));
  G.grid([ringAt(0.44, -0.03 * k), ringAt(0.32, -0.013 * k), ringAt(0.0, -0.007 * k)], false, (q) => LAMP * [0.5, 0.95, 1.1][q]);
  W.glass.A = LENS;
  W.glass.gridTo([ringAt(0.99, 0.003 * k, 12), ringAt(0.62, 0.011 * k, 12), ringAt(0, 0.015 * k, 12)], n, () => 1);
}
// slim lamps: a strip along a polyline: a recess, a concave reflector, bulbs, a light pipe along its lower edge, a lens
function stripLamp(W, view, pts, w, tail, step = 0.08) {
  const hw = w + 0.014, cols = refine(W, view, lineOutline(pts, hw, step, w > 0.09 ? 0.13 : 0.4)), mid = cols[cols.length >> 1], cu = (mid[0][0] + mid[1][0]) / 2, cv = (mid[0][1] + mid[1][1]) / 2, ref = refOf(W, view, cu, cv);
  recess(W, view, cols, { w: 0.007, h: 0.003, depth: tail ? 0.022 : w > 0.09 ? 0.045 : 0.03 });
  const G = tail ? W.tail : W.lamp, big = w > 0.09;
  if (tail) strip(W, G, view, lineOutline(pts, w * 0.8, step, 0.25), [[0, -0.016, LAMP * 0.1], [0.22, -0.005, LAMP * 0.95], [0.5, -0.002, LAMP * 1.25], [0.78, -0.005, LAMP * 0.95], [1, -0.016, LAMP * 0.1]], ref, cu, cv);
  else if (big) { // a square lamp: a round one behind a flat glass, the reflector round it lit
    strip(W, G, view, lineOutline(pts, w * 0.92, step, 0.15), [[0, -0.016, LAMP * 0.07], [0.5, -0.028, LAMP * 0.13], [1, -0.016, LAMP * 0.07]], ref, cu, cv);
    const h = W.skin.near(view, cu, cv, cu, cv), L = Math.hypot(pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]);
    roundLamp(W, add3(h.p, h.n, -0.012), unit(add3(h.n, [0, 0, 1], 0.6)), Math.min(w * 0.4, L * 0.34), { back: 0.012 });
  } else {
    strip(W, G, view, lineOutline(pts, w * 0.9, step, 0.25), [[0, -0.012, LAMP * 0.12], [0.45, -0.024, LAMP * 0.28], [1, -0.012, LAMP * 0.12]], ref, cu, cv);
    const low = pts.map(([u, v]) => [u, v - w * 0.29]);
    strip(W, G, view, lineOutline(low, w * 0.26, step, 0.3), [[0, -0.011, LAMP * 0.6], [0.5, -0.004, LAMP], [1, -0.011, LAMP * 0.6]], ref, cu, cv);
    // the bulbs along it
    const seg = []; let L = 0; for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(d); L += d; }
    const n = clamp(Math.round(L / 0.12), 2, 4), rb = Math.min(w * 0.27, 0.02);
    for (let k = 0; k < n; k++) {
      let s = L * (k + 0.7) / (n + 0.4), i = 0; while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
      const t = s / seg[i], u = lerp(pts[i][0], pts[i + 1][0], t), v = lerp(pts[i][1], pts[i + 1][1], t) + w * 0.14, rows = [[1, -0.02, 0.2], [0.72, -0.008, 0.75], [0, -0.005, 1.1]].map(([q, o]) => { const row = []; for (let j = 0; j <= 8; j++) { const a = j / 8 * Math.PI * 2; row.push(W.at(view, u + Math.cos(a) * rb * q, v + Math.sin(a) * rb * q, o, cu, cv)); } return row; });
      G.grid(rows, false, (q) => LAMP * [0.2, 0.75, 1.1][q]);
    }
  }
  W.glass.A = LENS; strip(W, W.glass, view, cols, [[0.04, 0.0015, 1], [0.5, 0.0035, 1], [0.96, 0.0015, 1]], ref, cu, cv);
}
// a thin amber strip: a raised light pipe on the paint
function pipe(W, view, pts, w, col, G = W.lamp) {
  const cols = refine(W, view, lineOutline(pts, w, 0.07)), cu = (pts[0][0] + pts[pts.length - 1][0]) / 2, cv = (pts[0][1] + pts[pts.length - 1][1]) / 2;
  strip(W, G, view, cols, [[0, 0.006, col], [0.5, 0.0115, col], [1, 0.006, col]], refOf(W, view, cu, cv), cu, cv);
  strip(W, W.trim, view, refine(W, view, lineOutline(pts, w + 0.014, 0.07)), [[0, 0.0007, BLACK], [0.5, 0.0065, BLACK], [1, 0.0007, BLACK]], refOf(W, view, cu, cv), cu, cv);
}
// a box tail lamp: a recess with ribbed red cells behind a clear lens, split where its dividers are (us, vs)
function boxTail(W, e, us, vs) {
  const view = 'rear', cols = refine(W, view, boxOutline(e.x0, e.x1, e.y0, e.y1, 0.014, 0.08, 2)), cu = (e.x0 + e.x1) / 2, cv = (e.y0 + e.y1) / 2, ref = refOf(W, view, cu, cv);
  recess(W, view, cols, { w: 0.009, h: 0.004, depth: 0.024 });
  const gap = 0.006, A = [e.x0 + 0.004, ...us, e.x1 - 0.004], C = [e.y0 + 0.004, ...vs, e.y1 - 0.004];
  for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < C.length - 1; j++) {
    const x0 = A[i] + (i ? gap : 0.002), x1 = A[i + 1] - (i < A.length - 2 ? gap : 0.002), y0 = C[j] + (j ? gap : 0.002), y1 = C[j + 1] - (j < C.length - 2 ? gap : 0.002);
    const n = Math.max(1, Math.ceil((x1 - x0) / 0.05)), bx = Math.min(0.012, (x1 - x0) * 0.2), xs = [x0, x0 + bx]; for (let k = 1; k < n; k++) xs.push(lerp(x0 + bx, x1 - bx, k / n)); xs.push(x1 - bx, x1);
    const prof = [[0, -0.02, 0.1], [0.2, -0.006, 0.66], [0.5, -0.002, 1.25], [0.8, -0.006, 0.66], [1, -0.02, 0.1]];
    const rows = xs.map((x, k) => { const end = k === 0 || k === xs.length - 1; return prof.map(([f, off]) => W.at(view, x, lerp(y0, y1, end ? lerp(f, 0.5, 0.06) : f), end ? -0.02 : off, cu, cv)); });
    W.tail.gridTo(rows, ref, (k, m) => LAMP * (k === 0 || k === xs.length - 1 ? 0.07 : prof[m][2]));
  }
  W.glass.A = LENS; strip(W, W.glass, view, cols, [[0.02, 0.001, 1], [0.5, 0.004, 1], [0.98, 0.001, 1]], ref, cu, cv);
}
// a lamp housing standing out of a raked nose (KESTREL): a moulded shell, its face turned forward (tilt: back from upright),
// its edges rounded, its sides running back into the bonnet; the lamps set into it under a clear cover
function podShell(W, e) {
  const cu = (e.x0 + e.x1) / 2, S = W.S, zs = []; for (let k = 0; k <= 6; k++) { const h = W.skin.near('front', lerp(e.x0, e.x1, k / 6), e.y0, cu, e.y0); if (h) zs.push(h.p[2]); }
  const zb = Math.max(...zs) + 0.014, tn = Math.tan(e.tilt), n = unit([0, Math.sin(e.tilt), Math.cos(e.tilt)]), P = ([x, y], o = 0) => [x + n[0] * o, y + n[1] * o, zb - (y - e.y0) * tn + n[2] * o];
  const ring = ringOf(boxOutline(e.x0, e.x1, e.y0, e.y1, 0.03, 0.2, 4)), cl = (r) => [...r, r[0]], at = (w, o) => cl(offsetRing(ring, w).map((p) => P(p, o)));
  // (the sides: back 24 cm, drawn in a little, so they run out under the bonnet)
  const cy = (e.y0 + e.y1) / 2, back = (d, q) => cl(offsetRing(ring, 0.008).map(([x, y]) => { const p = P([lerp(cu, x, q), lerp(cy, y, q)]); return [p[0], p[1], p[2] - d]; }));
  W.trim.gridTo([back(0.24, 0.93), back(0.1, 1), at(0.008, -0.024), at(0.0065, -0.008), at(0.001, 0.0), at(-0.008, -0.001), at(-0.012, -0.006)], [0, 1, 0], (k) => (k === 4 || k === 5 ? SLAT * 0.7 : BLACK));
  W.trim.grid([at(-0.012, -0.006), at(-0.016, -0.04)], false, (k) => (k ? DEEP : BLACK));
  const inr = offsetRing(ring, -0.016).map((p) => P(p, -0.04)), m = inr.length / 2; W.trim.grid(Array.from({ length: m }, (_, k) => [inr[k], inr[2 * m - 1 - k]]), false, () => BLACK * 0.8);
  for (const [x, y, r] of e.lamps) { const c = P([x, y], -0.004); roundLamp(W, c, n, r, { back: 0.036, seg: 18 }); W.lampAt.push([c, n]); }
  const g = offsetRing(ring, -0.013), q = (a, b, f, o) => P([lerp(a[0], b[0], f), lerp(a[1], b[1], f)], o); W.glass.A = LENS;
  W.glass.gridTo(Array.from({ length: m }, (_, k) => { const a = g[k], b = g[2 * m - 1 - k], f = k === 0 || k === m - 1 ? -0.004 : 0.016; return [q(a, b, 0, -0.004), q(a, b, 0.3, f), q(a, b, 0.7, f), q(a, b, 1, -0.004)]; }), n, () => 1);
}
// a lamp housing in a swept nose (HALBERD): a moulded black surround, a floor turned half way from the
// skin's own lie toward straight ahead, deep enough that its round lamps stand in the hole, a clear cover
function housing(W, e) {
  const view = 'front', cols = refine(W, view, boxOutline(e.x0, e.x1, e.y0, e.y1, 0.026, 0.07, 3)), cu = (e.x0 + e.x1) / 2, cv = (e.y0 + e.y1) / 2;
  const h = W.skin.near(view, cu, cv, cu, cv), nc = W.way(view, cu, cv, cu, cv, 0.1), a = unit(add3(nc, [0, 0, 1], 1.0));
  // the floor's plane: facing a, behind the skin all round the outline, deep enough for the lamps' bowls
  let dm = 1e9; for (const [u, v] of ringOf(cols)) { const p = W.at(view, u, v, 0, cu, cv); dm = Math.min(dm, dot(sub(p, h.p), a)); }
  const p0 = add3(h.p, a, Math.max(dm, -0.11) - 0.036), plane = (p) => { const t = dot(sub(p, p0), a) / Math.max(0.3, dot(nc, a)); return add3(p, nc, -Math.max(0.006, t)); };
  recess(W, view, cols, { w: 0.02, h: 0.013, plane, edge: BLACK, wall: BLACK * 0.8, floor: BLACK });
  for (const [x, y, r] of e.lamps) { const c = [x, y, p0[2] + 0.037 / a[2] - ((x - p0[0]) * a[0] + (y - p0[1]) * a[1]) / a[2]]; // (straight on, it stands where the sheet has it)
    roundLamp(W, c, a, r * 0.98, { back: 0.036, seg: 18 }); W.lampAt.push([c, a]); }
  W.glass.A = LENS; strip(W, W.glass, view, cols, [[0.02, 0.004, 1], [0.35, 0.007, 1], [0.65, 0.007, 1], [0.98, 0.004, 1]], nc, cu, cv);
}

// ---------------------------------------------------------------- grilles, intakes, the strips on the bumpers
function opening(W, view, cols, hgt, wid, { slats = null, depth = 0.05, w = 0.011, h = 0.006, sunk = 0 } = {}) {
  cols = refine(W, view, keepOn(W, view, cols)); const r = recess(W, view, cols, { w, h, depth, edge: BLACK, wall: DEEP, floor: DEEP * 0.6 }), { cu, cv } = r, ref = refOf(W, view, cu, cv);
  const n = slats === null ? (hgt > 0.2 ? 5 : hgt > 0.13 ? 4 : hgt > 0.09 ? 3 : 2) : slats, inner = cols.slice(1, -1);
  for (let k = 1; k <= n; k++) { // a slat: a rounded bar leaning back, a little under the skin
    const f = k / (n + 1), t = Math.min(0.1, 0.012 / hgt);
    strip(W, W.trim, view, inner.map(([a, b]) => [[lerp(a[0], b[0], f - t), lerp(a[1], b[1], f - t)], [lerp(a[0], b[0], f + t), lerp(a[1], b[1], f + t)]]), [[0, -0.022 - sunk, SLAT * 0.5], [0.5, -0.008 - sunk, SLAT], [1, -0.02 - sunk, SLAT * 0.6]], ref, cu, cv);
  }
  // uprights between them, on a wide one
  const ups = wid > 1.2 ? 4 : wid > 0.6 ? 2 : 0;
  if (hgt > 0.08 && n) for (let k = 1; k <= ups; k++) {
    const c = cols[Math.round((cols.length - 1) * k / (ups + 1))], u = c[0][0], t = 0.011;
    strip(W, W.trim, view, [[[u - t, c[0][1]], [u + t, c[0][1]]], [[u - t, (c[0][1] + c[1][1]) / 2], [u + t, (c[0][1] + c[1][1]) / 2]], [[u - t, c[1][1]], [u + t, c[1][1]]]], [[0, -0.03 - sunk, DEEP], [0.5, -0.013 - sunk, SLAT * 0.8], [1, -0.03 - sunk, DEEP]], ref, cu, cv);
  }
}
// a rounded bar laid on the skin (a rubbing strip, a chrome bumper): off proud
function bar(W, G, view, x0, x1, y0, y1, off, col) {
  const cols = refine(W, view, boxOutline(x0, x1, y0, y1, (y1 - y0) * 0.45, 0.08, 3)), cu = (x0 + x1) / 2, cv = (y0 + y1) / 2;
  strip(W, G, view, cols, [[-0.04, 0.0006, col], [0.1, off * 0.75, col], [0.35, off, col], [0.65, off, col], [0.9, off * 0.75, col], [1.04, 0.0006, col]], refOf(W, view, cu, cv), cu, cv);
}
function patch(W, G, view, u0, u1, v0, v1, off, col, step = 0.05) {
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, nu = Math.max(1, Math.ceil(Math.abs(u1 - u0) / step)), nv = Math.max(2, Math.ceil(Math.abs(v1 - v0) / 0.016)), rows = [];
  const cols = refine(W, view, Array.from({ length: nu + 1 }, (_, i) => [[lerp(u0, u1, i / nu), v1], [lerp(u0, u1, i / nu), v0]]));
  for (const [a, b] of cols) { const row = []; for (let j = 0; j <= nv; j++) row.push(W.at(view, a[0], lerp(a[1], b[1], j / nv), off, cu, cv)); rows.push(row); }
  G.gridTo(rows, refOf(W, view, cu, cv), () => col);
}
// the nose's or the tail's list of elements
export function face(W, list, view) {
  const thin = (e) => e.t === 'box' && Math.min(e.x1 - e.x0, e.y1 - e.y0) < 0.025; // (the dark line through a tail lamp: the gap between its cells)
  for (const e of list) {
    const only = !(e.x0 !== undefined ? e.x0 > 0 : e.x !== undefined ? e.x > 0 : e.pts[0][0] > 0 || e.pts[e.pts.length - 1][0] * e.pts[0][0] > 0); W.twinNext = !only;
    if (thin(e)) continue;
    W.both(() => {
      const H = e.y1 - e.y0, Wd = e.x1 - e.x0;
      if (e.t === 'pod') { const h = W.skin.near(view, (e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, 0.4, 0.5); if (h.n[1] > 0.45) podShell(W, e); else housing(W, e); }
      if (e.t === 'tbox') { const in1 = (x, y) => x > e.x0 && x < e.x1 && y > e.y0 - 0.02 && y < e.y1 + 0.02, cut = list.filter(thin); boxTail(W, e, cut.filter((c) => c.x1 - c.x0 < 0.025 && in1(c.x0, c.y0)).map((c) => (c.x0 + c.x1) / 2), cut.filter((c) => c.y1 - c.y0 < 0.025 && c.y0 > e.y0 && c.y1 < e.y1).map((c) => (c.y0 + c.y1) / 2)); }
      if (e.t === 'box') {
        if (H < 0.056 && Wd > 1) bar(W, W.trim, view, e.x0, e.x1, e.y0, e.y1, 0.011, BLACK);
        else if (view === 'rear' && Wd < 0.7) opening(W, view, boxOutline(e.x0, e.x1, e.y0, e.y1, 0.016, 0.08, 2), H, Wd, { slats: 0, depth: 0.02, w: 0.008 });
        else { const lit = list.some((q) => q.t === 'disc' && q.x > e.x0 && q.x < e.x1 && q.y > e.y0 && q.y < e.y1); opening(W, view, boxOutline(e.x0, e.x1, e.y0, e.y1, Math.min(0.03, H * 0.22), 0.08, 2), H, Wd, { depth: view === 'rear' ? 0.035 : lit ? 0.07 : 0.05, sunk: lit ? 0.02 : 0 }); }
      }
      if (e.t === 'ell') {
        const lamps = list.filter((q) => q.t === 'disc' && Math.hypot((q.x - e.x) / e.rx, (q.y - e.y) / e.ry) < 1), cols = ellOutline(e.x, e.y, e.rx, e.ry, e.a, e.rx > 0.3 ? 14 : 10);
        if (lamps.length) { recess(W, view, cols, { w: 0.01, h: 0.005, depth: 0.065 }); const ref = refOf(W, view, e.x, e.y); W.glass.A = LENS; strip(W, W.glass, view, cols, [[0.03, 0.002, 1], [0.35, 0.006, 1], [0.65, 0.006, 1], [0.97, 0.002, 1]], ref, e.x, e.y); }
        else opening(W, view, cols, e.ry * 2, e.rx * 2, { depth: e.rx > 0.2 ? 0.045 : 0.025, slats: e.rx > 0.3 ? 3 : e.ry > 0.04 ? 1 : 0 });
      }
      if (e.t === 'disc') {
        const inEll = list.some((q) => q.t === 'ell' && Math.hypot((e.x - q.x) / q.rx, (e.y - q.y) / q.ry) < 1), inBox = list.some((q) => q.t === 'box' && e.x > q.x0 && e.x < q.x1 && e.y > q.y0 && e.y < q.y1), h = W.skin.near(view, e.x, e.y, e.x, e.y), n = unit(add3(h.n, [0, 0, 1], inEll ? 0.5 : inBox ? 1 : 0.4));
        if (!inEll && !inBox) recess(W, view, ellOutline(e.x, e.y, e.r * 1.16, e.r * 1.16, 0, 8), { w: 0.006, h: 0.003, depth: 0.045 });
        const c = add3(h.p, n, inEll ? -0.022 : inBox ? 0.014 : -0.004); roundLamp(W, c, n, e.r, { back: inEll ? 0.03 : 0.045, seg: e.r > 0.06 ? 18 : 14 }); W.lampAt.push([c, n]);
      }
      if ((e.t === 'line' || e.t === 'tline') && e.w < 0.018) pipe(W, view, e.pts, e.w, LAMP * (e.t === 'line' ? 1 : 1.1), e.t === 'line' ? W.lamp : W.tail);
      else if (e.t === 'line' || e.t === 'tline') stripLamp(W, view, e.pts, e.w, e.t === 'tline');
      if (e.t === 'aline') pipe(W, view, e.pts, e.w, [LAMP, LAMP * 0.42, LAMP * 0.07]);
    }, only);
  }
}

// ---------------------------------------------------------------- vents and louvres
// is the flank's paint there? (a vent stops short of an arch)
function flankSpan(W, z0, z1, y0, y1) {
  let a = z0, b = z1; const ok = (z) => [y0 - 0.012, (y0 + y1) / 2, y1 + 0.012].every((y) => W.skin.hit('side', z, y));
  while (a - b > 0.05 && !ok(a + 0.02)) a -= 0.01; while (a - b > 0.05 && !ok(b - 0.02)) b += 0.01;
  return [a, b];
}
export function vents(W) {
  const B = W.B; W.twinNext = true;
  for (const v of B.vents || []) W.both(() => {
    const [a, b] = flankSpan(W, v.z0, v.z1, v.y0, v.y1), cols = boxOutline(b, a, v.y0, v.y1, 0.02, 0.07, 2), H = v.y1 - v.y0, cu = (a + b) / 2, cv = (v.y0 + v.y1) / 2, n = v.fins || 0;
    recess(W, 'side', cols, { w: 0.009, h: 0.004, depth: 0.045, floor: DEEP * 0.6 });
    for (let k = 1; k <= Math.max(n, 2); k++) { const f = k / (Math.max(n, 2) + 1), t = Math.min(0.09, 0.016 / H); strip(W, W.trim, 'side', cols.slice(1, -1).map(([p, q]) => [[lerp(p[0], q[0], f - t), lerp(p[1], q[1], f - t)], [lerp(p[0], q[0], f + t), lerp(p[1], q[1], f + t)]]), [[0, -0.002, SLAT], [0.3, -0.003, SLAT * 0.9], [1, -0.032, DEEP]], [1, 0, 0], cu, cv); }
  });
  for (const v of B.tvents || []) W.both(() => {
    const cols = boxOutline(v.x0, v.x1, v.z1, v.z0, 0.018, 0.07, 2), H = v.z0 - v.z1, cu = (v.x0 + v.x1) / 2, cv = (v.z0 + v.z1) / 2;
    recess(W, 'top', cols, { w: 0.009, h: 0.004, depth: 0.035, floor: DEEP * 0.6 });
    for (let k = 1; k <= v.n; k++) { const f = k / (v.n + 1), t = Math.min(0.08, 0.024 / H); strip(W, W.trim, 'top', cols.slice(1, -1).map(([p, q]) => [[lerp(p[0], q[0], f - t), lerp(p[1], q[1], f - t)], [lerp(p[0], q[0], f + t), lerp(p[1], q[1], f + t)]]), [[0, 0.004, SLAT], [0.35, 0.005, SLAT], [1, -0.02, DEEP]], [0, 1, 0], cu, cv); }
  });
  for (const l of B.louvres || []) if (l.t === 'top') topLouvres(W, l); else W.both(() => sideLouvres(W, l));
}
// blades across the deck or over the rear glass: each rises to its back edge, with a thickness. On the paint they stand in a
// shallow recess; over the glass they stand on it
function topLouvres(W, l) {
  const S = W.S, C = W.B.cabin, glassEnd = C.glassEnd < C.roofR - 0.1 ? C.glassEnd + 0.03 : 9;
  const zPaint = Math.min(l.z0, glassEnd - 0.035); W.twinNext = false;
  W.both(() => { if (zPaint - l.z1 > 0.12) { const cols = boxOutline(-l.x, l.x, l.z1, zPaint, 0.02, 0.09, 2); recess(W, 'top', cols, { w: 0.009, h: 0.004, depth: 0.03, floor: DEEP * 0.6 }); } }, true);
  for (let k = 0; k < l.n; k++) {
    const z = lerp(l.z0 - 0.03, l.z1 + 0.04, k / Math.max(1, l.n - 1)), onGlass = z > zPaint, lo = onGlass ? 0.013 : -0.008, hi = lo + 0.02, half = l.x - 0.014, rows = [];
    for (let i = 0; i <= 4; i++) { const x = lerp(-half, half, i / 4), y = (zz) => S.topAt(zz, x), e = i === 0 || i === 4 ? 0.4 : 1; rows.push([[x, y(z + 0.034) + lo - 0.004, z + 0.034], [x, y(z + 0.03) + lo + 0.004, z + 0.031], [x, y(z - 0.022) + lerp(lo, hi, e), z - 0.024], [x, y(z - 0.03) + lerp(lo, hi, e) - 0.004, z - 0.03], [x, y(z - 0.026) + lo, z - 0.024]]); }
    W.trim.grid(rows, false, (i, m) => [DEEP, SLAT, SLAT, SLAT * 0.7, DEEP][m]);
  }
}
// upright blades on the quarter, in a panel that follows the roof's line
function sideLouvres(W, l) {
  const S = W.S, cant = (z) => S.cabRing(z)[2][1] - 0.04, cols = [], n = Math.ceil((l.z0 - l.z1) / 0.05);
  for (let k = n; k >= 0; k--) { const z = lerp(l.z0, l.z1, k / n), y0 = Math.max(l.y0, S.shoulder(z) + 0.03), y1 = Math.min(l.y1, cant(z)); if (y1 - y0 > 0.06) cols.push([[z, y1], [z, y0]]); }
  if (cols.length < 3) return; W.twinNext = true;
  const zA = cols[cols.length - 1][0][0], zB = cols[0][0][0], mid = cols[cols.length >> 1], cu = mid[0][0], cv = (mid[0][1] + mid[1][1]) / 2;
  recess(W, 'side', cols, { w: 0.008, h: 0.0035, depth: 0.02, floor: DEEP * 0.7 });
  const span = (z) => { const i = clamp((z - zB) / (zA - zB) * (cols.length - 1), 0, cols.length - 1.001), k = Math.floor(i), f = i - k; return [lerp(cols[k][0][1], cols[k + 1][0][1], f), lerp(cols[k][1][1], cols[k + 1][1][1], f)]; };
  for (let k = 0; k < l.n; k++) {
    const z = lerp(zA - 0.03, zB + 0.03, l.n > 1 ? k / (l.n - 1) : 0.5), [y1, y0] = span(z); if (y1 - y0 < 0.06) continue;
    const rows = [0, 0.5, 1].map((f) => { const y = lerp(y0 + 0.012, y1 - 0.012, f); return [[z + 0.017, -0.012], [z + 0.013, 0.0], [z - 0.011, 0.006], [z - 0.016, -0.012]].map(([zz, o]) => W.at('side', zz, y, o, cu, cv)); });
    W.trim.gridTo(rows, [1, 0, 0], (i, m) => [DEEP, SLAT, SLAT, DEEP][m]);
  }
}

// ---------------------------------------------------------------- the wheel arches
// a rounded lip round each arch (painted, so it dents with the wing), and the well behind it (dark)
export function arches(W) {
  const S = W.S, A = W.B.wheels, P = W.paint;
  for (const a of [A.f, A.r]) W.both(() => {
    const path = [], leg = (s, t) => { const z = a + s * (A.arch + 0.012 * t); return [z, lerp(A.R, S.bot(a + s * (A.arch + 0.02)) + 0.042, t), [s, 0]]; };
    for (const t of [1, 0.5]) path.push(leg(1, t));
    for (let k = 0; k <= 18; k++) { const t = k / 18 * Math.PI, c = Math.cos(t), sn = Math.sin(t); path.push([a + c * A.arch, A.R + sn * A.arch, [c, sn]]); }
    for (const t of [0.5, 1]) path.push(leg(-1, t));
    // the skin just outside the opening, smoothed a little along the arch (it is read off flat triangles)
    let xs = path.map(([z, y, o]) => { for (const q of [0.006, 0.012, 0.02, 0.03]) { const h = W.skin.hit('side', z + o[0] * q, y + o[1] * q); if (h) return h.p[0]; } return null; });
    const ok = xs.filter((x) => x !== null), mx = ok.reduce((s, x) => s + x, 0) / (ok.length || 1); xs = xs.map((x) => x ?? mx);
    const xo = path.map(([z, y, o], k) => { const h = W.skin.hit('side', z + o[0] * 0.026, y + o[1] * 0.026); return h ? h.p[0] : xs[k]; });
    for (const q of [xs, xo]) for (let t = 0; t < 2; t++) { const c = q.slice(); for (let k = 1; k < q.length - 1; k++) q[k] = (c[k - 1] + 2 * c[k] + c[k + 1]) / 4; }
    const rows = path.map(([z, y, o], k) => { const e = k === 0 || k === path.length - 1 ? 0.15 : 1; return [[0.026, xo[k] + 0.0006], [0.014, (xs[k] + xo[k]) / 2 + 0.008 * e], [0.0, xs[k] + 0.0095 * e], [-0.011, xs[k] - 0.001]].map(([q, x]) => [x, y + o[1] * q, z + o[0] * q]); });
    P.gridTo(rows, [1, 0, 0], (k, m) => (m < 3 ? 1 : 0.5));
    // the well: in from the lip to behind the tyre, and its inner wall
    const xi = Math.max(0.2, S.track(a) / 2 - A.tw / 2 - 0.07), well = path.map((p, k) => k).filter((k) => k % 2 === 0 || k < 2 || k > path.length - 3).map((k) => [path[k], k]).map(([[z, y, o], k]) => [[xs[k] - 0.002, y - o[1] * 0.011, z - o[0] * 0.011], [xi, y - o[1] * 0.016, z - o[0] * 0.016]]);
    W.trim.grid(well, false, () => DEEP * 0.7);
    W.trim.fan([xi, A.R, a], [...well.map((r) => r[1])], false, DEEP * 0.5);
  });
}

// ---------------------------------------------------------------- the panel gaps
// dark lines laid on the paint as it is drawn: the doors, the bonnet, the boot
export function gaps(W) {
  const S = W.S, B = W.B, C = B.cabin, w = 0.0034, off = 0.0012;
  const line = (view, pts, across) => { // pts [[u, v]], across: the way its width runs in (u, v)
    let run = []; const flush = () => { if (run.length > 1) W.trim.gridTo(run, view === 'side' ? [1, 0, 0] : view === 'top' ? [0, 1, 0] : view === 'rear' ? [0, 0, -1] : [0, 0, 1], () => SEAM); run = []; };
    // (a point added wherever the paint bulges over the straight between two: so a line has no breaks in it, and a flat one no waste)
    const P = [pts[0]], go = (a, b, d) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], A = W.skin.hit(view, a[0], a[1]), B2 = W.skin.hit(view, b[0], b[1]), M = W.skin.hit(view, m[0], m[1]); if (d < 5 && (!A !== !B2 || (A && !M) || (A && Math.hypot(M.p[0] - (A.p[0] + B2.p[0]) / 2, M.p[1] - (A.p[1] + B2.p[1]) / 2, M.p[2] - (A.p[2] + B2.p[2]) / 2) > 0.0006))) { go(a, m, d + 1); go(m, b, d + 1); } else P.push(b); };
    for (let k = 1; k < pts.length; k++) go(pts[k - 1], pts[k], 0);
    for (const [u, v] of P) { const a = W.skin.hit(view, u - across[0] * w, v - across[1] * w), b = W.skin.hit(view, u + across[0] * w, v + across[1] * w); if (a && b) run.push([add3(a.p, a.n, off), add3(b.p, b.n, off)]); else flush(); }
    flush();
  };
  // (the boot's back edge: where the deck still lies flat)
  let boot = S.zR + 0.1; for (; boot < C.deck - 0.1; boot += 0.02) { const h = W.skin.hit('top', 0, boot); if (h && h.n[1] > 0.93) break; } boot += 0.03;
  W.both(() => {
    const zs = B.doors || [], yb = (z) => S.bot(z) + 0.055;
    for (const z of zs) { const r = S.ring(z).slice(2, 7).map((p) => p[1]).filter((y) => y > yb(z) + 0.02 && y < S.shoulder(z) - 0.02); line('side', [yb(z), ...r, S.shoulder(z) - 0.006].flatMap((y, k, a) => (k ? [[z, (y + a[k - 1]) / 2], [z, y]] : [[z, y]])), [1, 0]); }
    if (zs.length > 1) { const a = zs[0], b = Math.max(zs[zs.length - 1], B.wheels.r + B.wheels.arch + 0.045), n = Math.ceil((a - b) / 0.3), p = []; for (let k = 0; k <= n; k++) { const z = lerp(a, b, k / n); p.push([z, yb(z)]); } line('side', p, [0, 1]); }
    const bf = S.zF - 0.24, side = (za, zb, f) => { const n = Math.ceil(Math.abs(za - zb) / 0.12), p = [], xa = S.plan(za) * f, xb = S.plan(zb) * f, xm = (xa + xb) / 2 + 0.02; for (let k = 0; k <= n; k++) { const t = k / n; p.push([lerp(xa, xb, t) + 4 * t * (1 - t) * (xm - (xa + xb) / 2), lerp(za, zb, t)]); } return p; };
    if (bf > C.screen + 0.3) line('top', side(C.screen + 0.04, bf, 0.66), [1, 0]);
    const za = C.deck - 0.03, zb = B.wing && B.wing.t === 'lip' ? B.wing.z0 + 0.04 : boot; if (za - zb > 0.2) line('top', side(za, zb, 0.64), [1, 0]);
  });
  W.both(() => { // across: the bonnet's front edge, the boot's back edge
    for (const [z, f, on] of [[S.zF - 0.24, 0.66, S.zF - 0.24 > C.screen + 0.3], [boot, 0.64, C.deck - 0.03 - boot > 0.2 && !(B.wing && B.wing.t === 'lip')]]) if (on) { const x = S.plan(z) * f, p = []; for (let k = 0; k <= 4; k++) p.push([lerp(-x, x, k / 4), z]); line('top', p, [0, 1]); }
  }, true);
}

// ---------------------------------------------------------------- the livery (painted bands) and the decals
// stations along a band, more where the paint bulges over the straight between two of them (at(z): a point of the band)
function bandZ(za, zb, at) {
  const n = Math.max(2, Math.ceil(Math.abs(zb - za) / 0.14)), zs = [za];
  const go = (a, b, d) => { const m = (a + b) / 2, A = at(a), B = at(b), M = at(m); if (d < 4 && (!A !== !B || !M || (A && Math.hypot(M[0] - (A[0] + B[0]) / 2, M[1] - (A[1] + B[1]) / 2, M[2] - (A[2] + B[2]) / 2) > 0.001))) { go(a, m, d + 1); go(m, b, d + 1); } else zs.push(b); };
  for (let k = 1; k <= n; k++) go(lerp(za, zb, (k - 1) / n), lerp(za, zb, k / n), 0);
  return zs;
}
// a band on a flank between heights lo(z) and hi(z); stops where the paint does (an arch). both sides
export function flankBand(W, G, za, zb, lo, hi, off, col, nv = 3) {
  W.both(() => {
    const zs = bandZ(za, zb, (z) => { const h = W.skin.hit('side', z, (lo(z) + hi(z)) / 2); return h && h.p; });
    let rows = []; const flush = () => { if (rows.length > 1 && (Math.abs(zb - za) < 0.2 || Math.abs(rows[0][0][2] - rows[rows.length - 1][0][2]) > 0.08)) G.gridTo(rows, [1, 0, 0], () => col); rows = []; }; // (a scrap cut off by a lamp or a vent is left out)
    for (const z of zs) { const row = []; for (let j = 0; j <= nv; j++) { const h = W.skin.hit('side', z, lerp(lo(z), hi(z), j / nv)); if (!h) { row.length = 0; break; } row.push(add3(h.p, h.n, off)); } if (row.length) rows.push(row); else flush(); }
    flush();
  });
}
// a band over the top between x0 and x1 (mirrored when it is off centre); not over the glass
export function topBand(W, G, za, zb, x0, x1, off, col, nu = 3) {
  const S = W.S, scr = S.cab ? S.cab.screens : [], under = (z) => scr.some(([a, b]) => z < a - 0.004 && z > b + 0.004);
  W.both(() => {
    let rows = []; const flush = () => { if (rows.length > 1) G.gridTo(rows, [0, 1, 0], () => col); rows = []; };
    const xm = (x0 + x1) / 2, zs = bandZ(za, zb, (z) => { const h = W.skin.hit('top', xm, z); return h && h.p; });
    for (const d of [0.012, 0.024, 0.036, 0.05, 0.075]) for (const z of [S.zF - d, S.zR + d]) if (z < Math.max(za, zb) - 0.004 && z > Math.min(za, zb) + 0.004 && zs.every((q) => Math.abs(q - z) > 0.006)) zs.push(z); // (closer where the nose and the tail turn down)
    zs.sort((a, b) => (za > zb ? b - a : a - b));
    for (let k = 0; k < zs.length; k++) { const z = zs[k], row = []; if (!under(z)) for (let j = 0; j <= nu; j++) { const x = lerp(x0, x1, j / nu), h = k === 0 || k === zs.length - 1 ? W.skin.near('top', x, z, x, lerp(z, (za + zb) / 2, 0.1)) : W.skin.hit('top', x, z); if (!h) { row.length = 0; break; } row.push(add3(h.p, h.n, off)); } if (row.length) rows.push(row); else flush(); }
    flush();
  }, !(x0 > 0));
}
function plf(pts) { const p = pts.slice().sort((a, b) => b[0] - a[0]); return (z) => { if (z >= p[0][0]) return p[0][1]; for (let i = 0; i < p.length - 1; i++) if (z >= p[i + 1][0]) return lerp(p[i][1], p[i + 1][1], (p[i][0] - z) / (p[i][0] - p[i + 1][0])); return p[p.length - 1][1]; }; }
// (a band that runs to the tail stops where a lip stands on the deck: the lip carries it on, carextras.js)
const lipZ = (W, l) => { const g = W.B.wing; return g && g.t === 'lip' && l.z1 < g.z0 ? g.z0 + 0.02 : l.z1; };
export function livery(W) {
  for (const l of W.B.livery || []) {
    const col = rgb(l.col);
    if (l.t === 'line') for (let i = 0; i < l.pts.length - 1; i++) { const [za, ya] = l.pts[i], [zb, yb] = l.pts[i + 1], y = (z) => lerp(ya, yb, (za - z) / (za - zb)); flankBand(W, W.glowG, za, zb, (z) => y(z) - l.w / 2, (z) => y(z) + l.w / 2, 0.003, col, 1); }
    if (l.t === 'flank') { const lo = plf(l.lo), hi = plf(l.hi), za = Math.min(l.lo[0][0], l.hi[0][0]), zb = Math.max(l.lo[l.lo.length - 1][0], l.hi[l.hi.length - 1][0]); flankBand(W, W.livery, za, zb, lo, hi, 0.003, col, 2); }
    if (l.t === 'top') topBand(W, W.livery, l.z0 > W.S.zF - 0.12 ? W.S.zF - 0.003 : l.z0, lipZ(W, l), l.x0, l.x1, 0.003, col, 3);
    if (l.t === 'front' || l.t === 'rear') W.both(() => { if (l.bar) bar(W, W.trim, l.t, l.x0, l.x1, l.y0, l.y1, l.bar, METAL); else patch(W, W.livery, l.t, l.x0, l.x1, l.y0, l.y1 + (l.t === 'front' ? 0.02 : 0), 0.0035, col); }, !(l.x0 > 0));
  }
}
