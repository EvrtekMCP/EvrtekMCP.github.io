// DEGEN DRIFT: a car's body as drawn (11-28 (9), moved out of carmesh.js): the lower body lofted station by station from its
// numbers (carbodies.js), the cabin with real window openings, and the glass in them. What carmesh.js builds in a car's paint
// and glass; what is set into it (lamps, grilles, vents) is cardetails.js.
import { clamp, lerp, sub, dot, cross, facetNormals } from './cargeo.js?v=1.2.8';

// ---------------------------------------------------------------- the stations along the car
// 11-28 (7): the stations are the ones a shape needs (the ends, the arches' edges, the windscreen's and the deck's
// corners, a fix's points: kept as they are), the ones that follow a curve (the nose and tail rounding, the arches'
// circles: kept unless another is within STATION.near), and between them an even fill, no gap wider than STATION.bonnet
// from the windscreen forward and STATION.body elsewhere. Before, a 12 cm grid was laid over all of them, and where a
// grid station fell a few millimetres from another the bonnet had slivers beside 12 cm strips: its normals turned
// unevenly from one strip to the next, and the clear coat showed the strips as a patchwork.
// 11-28 (9): the nose's and the tail's last 15 cm get ENDZ (closer toward the tip, where the bumper's corners turn), and the
// arches a station near each foot (a straight chord there hung 2 cm inside the arch's circle).
export const STATION = { near: 0.02, bonnet: 0.055, body: 0.12 };
const ENDZ = [0.002, 0.006, 0.012, 0.02, 0.032, 0.046, 0.062, 0.08, 0.1, 0.125, 0.15];
export function stations(S) {
  const B = S.B, W = B.wheels, C = B.cabin, on = (z) => z >= S.zR - 1e-6 && z <= S.zF + 1e-6, q = (z) => Math.round(clamp(z, S.zR, S.zF) * 1000) / 1000;
  const hard = new Set(), soft = [], H = (z) => { if (on(z)) hard.add(q(z)); }, F = (z) => { if (on(z)) soft.push(q(z)); };
  H(S.zF); H(S.zR);
  for (let k = 4; k <= 10; k++) { F(S.zF - k * 0.05); F(S.zR + k * 0.05); }
  for (const a of [W.f, W.r]) { for (const k of [-4.72, -4, -3, -2, -1, 0, 1, 2, 3, 4, 4.72]) F(a + k * W.arch / 5); for (const s of [-1, 1]) { H(a + s * W.arch); H(a + s * (W.arch + 0.012)); } }
  for (const z of [C.screen, C.deck]) { H(z - 0.012); H(z + 0.012); }
  { const b = C.belt[C.belt.length - 1][0]; F(b); F((b + C.deck) / 2); F(b + 0.05); }
  for (const f of B.fix || []) for (const p of f) H(p[0]);
  const keep = [...hard];
  for (const d of ENDZ) for (const z of [q(S.zF - d), q(S.zR + d)]) if (keep.every((k) => Math.abs(k - z) >= 0.003)) keep.push(z);
  for (const z of soft.sort((a, b) => a - b)) if (keep.every((k) => Math.abs(k - z) >= STATION.near)) keep.push(z);
  keep.sort((a, b) => a - b);
  const out = [keep[0]];
  for (let i = 1; i < keep.length; i++) {
    const a = keep[i - 1], b = keep[i], gap = b > C.screen - 0.05 ? STATION.bonnet : STATION.body, n = Math.ceil((b - a) / gap - 1e-6);
    for (let j = 1; j < n; j++) out.push(q(a + (b - a) * j / n));
    out.push(b);
  }
  return out;
}
// a smooth curve through [t, v] points (t rising): value and slope
function curve(pts) {
  const n = pts.length, m = [];
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; m.push((b[1] - a[1]) / ((b[0] - a[0]) || 1e-6)); }
  return (t) => {
    if (t <= pts[0][0]) return [pts[0][1] + m[0] * (t - pts[0][0]), m[0]];
    if (t >= pts[n - 1][0]) return [pts[n - 1][1] + m[n - 1] * (t - pts[n - 1][0]), m[n - 1]];
    let i = 0; while (t > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], f = (t - pts[i][0]) / h, f2 = f * f, f3 = f2 * f;
    return [(2 * f3 - 3 * f2 + 1) * pts[i][1] + (f3 - 2 * f2 + f) * h * m[i] + (-2 * f3 + 3 * f2) * pts[i + 1][1] + (f3 - f2) * h * m[i + 1],
      ((6 * f2 - 6 * f) * pts[i][1] + (3 * f2 - 4 * f + 1) * h * m[i] + (6 * f - 6 * f2) * pts[i + 1][1] + (3 * f2 - 2 * f) * h * m[i + 1]) / h];
  };
}

// ---------------------------------------------------------------- the body
// the paint: the lower body and the cabin. Returns the normals (a plain array), and the cabin's own numbers (cabin(), below)
// 11-28 (9): the sides' normals are the shape's own (the section as one smooth curve, the plan's slope over 32 cm), not the
// triangles': where an arch lifts the section's lower points the triangles are drawn out and turned, and between them the
// coat showed ragged upright bands beside every arch and a wavy line along every door. The top, the ends and the underside
// keep the triangles' normals; at the ends the shoulder's crease dies away into one rounded face.
export function bodyGeo(S, g) {
  const B = S.B, zs = stations(S), ring = zs.map((z) => S.ring(z)), arch = zs.map((z) => S.archY(z) > 0);
  const steep = zs.map((z) => Math.abs(S.bot(z + 0.03) - S.bot(z - 0.03)) / 0.06 > 0.35 && S.archY(z) < 0);
  // (11-28 (7): the section's top is a smooth curve of several points now, shoulder (6) to crown (the last))
  const nr = ring[0].length, span = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k), K = zs.length;
  // (under the cabin the top is hidden: left open from the second point in, the cabin's floor is cardetails.js's)
  const open = zs.map((z) => z > B.cabin.deck + 0.02 && z < B.cabin.screen - 0.02 && S.roofTop(z) > S.crownY(z) + 0.022);
  const groups = B.sec.crease ? [[0, 2], span(2, 6), span(6, nr - 1)] : [[0, 2], span(2, nr - 1)];
  const at = {}; // vertex of (side, group, station, point)
  for (const side of [1, -1]) groups.forEach((grp, gi) => {
    const rows = zs.map((z, k) => grp.map((i) => [side * ring[k][i][0], ring[k][i][1], z]));
    const base = g.n, M = grp.length;
    rows.forEach((r, k) => r.forEach((p) => g.v(p[0], p[1], p[2], grp[0] === 0 ? (arch[k] ? 0.1 : Math.min(S.zF - zs[k], zs[k] - S.zR) < 0.13 ? 1 : steep[k] ? 0.85 : 0.22) : 1)));
    for (let k = 0; k < K - 1; k++) for (let m = 0; m < M - 1; m++) {
      if (grp[m] >= 9 && open[k] && open[k + 1]) continue;
      if (gi === 0 && arch[k] && arch[k + 1]) continue; // (over the wheels: the wells' own, cardetails.js)
      const a = base + k * M + m, b = a + 1, c = a + M, d = c + 1;
      if (side < 0) g.i.push(a, c, b, b, c, d); else g.i.push(a, b, c, b, d, c);
    }
    at[side + ':' + gi] = { base, M, grp };
  });
  // the end faces (painted): the whole ring, both sides
  const caps = [];
  for (const [k, flip] of [[K - 1, false], [0, true]]) {
    const r = ring[k], z = zs[k], per = [...r.map(([x, y]) => [x, y, z]), ...r.slice(1, -1).reverse().map(([x, y]) => [-x, y, z])];
    const cy = r.reduce((s, p) => s + p[1], 0) / r.length, v0 = g.n; g.fan([0, cy, z], per, flip, 1); caps.push([v0, g.n, flip ? -1 : 1]);
  }
  const cab = cabinGeo(S, g), N = Array.from(facetNormals(g.p, g.i, new Float64Array(g.p.length)));
  const put = (v, n) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; N[v * 3] = n[0] / l; N[v * 3 + 1] = n[1] / l; N[v * 3 + 2] = n[2] / l; }, get = (v) => [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]];
  // the sides
  const cv = new Map(), X = (z) => { const key = Math.round(clamp(z, S.zR, S.zF) * 1e4); let c = cv.get(key); if (!c) cv.set(key, (c = curve(S.section(key / 1e4).slice(2, 7).map(([x, y]) => [y, x])))); return c; };
  for (const side of [1, -1]) {
    const gi = 1, G = at[side + ':' + gi], crease = B.sec.crease;
    for (let k = 0; k < K; k++) {
      const z = zs[k], d = Math.min(S.zF - z, z - S.zR), t = clamp((d - 0.03) / 0.09, 0, 1), w = t * t * (3 - 2 * t); if (w <= 0) continue;
      // (the slope along the car is the least squares line through 32 cm of it: the scanned plans hold whole centimetres,
      // and read closer than that the doors' shading followed their steps)
      const h = Math.min(0.08, d / 2), c0 = X(z), c1 = X(z + h), c2 = X(z - h), c3 = X(z + 2 * h), c4 = X(z - 2 * h), last = crease ? 6 : 5;
      for (let i = 2; i <= last; i++) {
        const v = G.base + k * G.M + (i - 2), y = ring[k][i][1], s = c0(y)[1], dz = (c1(y)[0] - c2(y)[0] + 2 * (c3(y)[0] - c4(y)[0])) / (10 * h), l = Math.hypot(1, s, dz), f = get(v);
        put(v, [lerp(f[0], side / l, w), lerp(f[1], -s / l, w), lerp(f[2], -dz / l, w)]);
      }
    }
  }
  // the ends: one rounded face (the groups' shared points shaded as one), square on at the tip
  for (const side of [1, -1]) for (let k = 0; k < K; k++) {
    const d = Math.min(S.zF - zs[k], zs[k] - S.zR); if (d > 0.1) continue;
    const t = clamp((d - 0.05) / 0.05, 0, 1), e = zs[k] > 0 ? 1 : -1;
    for (let gi = 1; gi < groups.length; gi++) {
      const A = at[side + ':' + (gi - 1)], G = at[side + ':' + gi], va = A.base + k * A.M + A.M - 1, vb = G.base + k * G.M, a = get(va), b = get(vb);
      if (gi === 1) { put(vb, [lerp(a[0] + b[0], b[0], Math.max(t, 0.6)), lerp(a[1] + b[1], b[1], Math.max(t, 0.6)), lerp(a[2] + b[2], b[2], Math.max(t, 0.6))]); continue; }
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      put(va, [lerp(m[0], a[0], t), lerp(m[1], a[1], t), lerp(m[2], a[2], t)]); put(vb, [lerp(m[0], b[0], t), lerp(m[1], b[1], t), lerp(m[2], b[2], t)]);
    }
    if (k === 0 || k === K - 1) for (let gi = 1; gi < groups.length; gi++) { const G = at[side + ':' + gi]; for (let m = 0; m < G.M; m++) put(G.base + k * G.M + m, [0, 0, e]); }
  }
  // round the ends the normals are eased over their neighbours (a station on, a point along), right down to the underside's
  // edge where the chin or the valance turns forward: the long triangles there changed direction all at once
  for (const end of [0, 1]) {
    const ks = []; for (let k = 0; k < K; k++) if ((end ? S.zF - zs[k] : zs[k] - S.zR) < 0.16) ks.push(k);
    for (const side of [1, -1]) {
      const col = []; groups.forEach((grp, gi) => grp.forEach((i, m) => { if (gi === 0 && m < 1) return; (col[i] || (col[i] = [])).push([gi, m]); }));
      const idx = Object.keys(col).map(Number).sort((a, b) => a - b), vs = (k, i) => col[i].map(([gi, m]) => { const G = at[side + ':' + gi]; return G.base + k * G.M + m; });
      for (let pass = 0; pass < 3; pass++) {
        const avg = ks.map((k) => idx.map((i) => { const v = vs(k, i); let n = [0, 0, 0]; for (const q of v) { const g0 = get(q); n = [n[0] + g0[0], n[1] + g0[1], n[2] + g0[2]]; } const l = Math.hypot(...n) || 1; return n.map((x) => x / l); }));
        ks.forEach((k, a) => { const d = end ? S.zF - zs[k] : zs[k] - S.zR, w = 1 - clamp((d - 0.07) / 0.08, 0, 1); if (w <= 0 || k === 0 || k === K - 1) return; idx.forEach((i, b) => { if (i < 2) return; const me = avg[a][b], nb = [avg[a - 1] && avg[a - 1][b], avg[a + 1] && avg[a + 1][b], avg[a][b - 1], avg[a][b + 1]].filter((x) => x && x[0] * me[0] + x[1] * me[1] + x[2] * me[2] > 0.3); const s = [me[0] * 2, me[1] * 2, me[2] * 2]; for (const x of nb) { s[0] += x[0]; s[1] += x[1]; s[2] += x[2]; } for (const q of vs(k, i)) { const o = get(q); if (o[0] * me[0] + o[1] * me[1] + o[2] * me[2] < 0.5) continue; const l = Math.hypot(...s) || 1; put(q, [lerp(o[0], s[0] / l, w * 0.8), lerp(o[1], s[1] / l, w * 0.8), lerp(o[2], s[2] / l, w * 0.8)]); } }); });
      }
    }
  }
  // and a bumper's corner turns the same way at every height: there the side's points share one compass direction (the plan's),
  // each keeping its own lean, so the corner's highlight runs straight down it
  for (const side of [1, -1]) for (let k = 1; k < K - 1; k++) {
    const d = Math.min(S.zF - zs[k], zs[k] - S.zR); if (d > 0.14) continue; const w = 1 - clamp((d - 0.08) / 0.06, 0, 1), G = at[side + ':1'];
    let hx = 0, hz = 0; for (const i of [3, 4, 5]) { const n = get(G.base + k * G.M + i - 2), l = Math.hypot(n[0], n[2]) || 1; hx += n[0] / l; hz += n[2] / l; }
    const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l;
    // (the lean is the section's own, but where the chin or the valance comes up steeply under it)
    const cs = X(zs[k]), chin = clamp(1.5 - Math.abs(S.bot(zs[k] + 0.01) - S.bot(zs[k] - 0.01)) / 0.02, 0, 1);
    for (const i of [2, 3, 4, 5, 6]) { const v = G.base + k * G.M + i - 2, n = get(v), s = cs(ring[k][i][1])[1], ny = i < 6 ? lerp(n[1], -s / Math.hypot(1, s), w * chin) : n[1], q = Math.sqrt(Math.max(0, 1 - ny * ny)); put(v, [lerp(n[0], hx * q, w), ny, lerp(n[2], hz * q, w)]); }
  }
  // the face of a nose or a tail is nearly square on: there its normals are drawn most of the way to straight out, so the
  // few long triangles from its tip to its corners do not each show as a pane of their own
  for (const side of [1, -1]) for (let k = 0; k < K; k++) { const d = Math.min(S.zF - zs[k], zs[k] - S.zR); if (d > 0.09) continue; const e = zs[k] > 0 ? 1 : -1; for (let gi = 1; gi < groups.length; gi++) { const G = at[side + ':' + gi]; for (let m = 0; m < G.M; m++) { const v = G.base + k * G.M + m, n = get(v), q = clamp((n[2] * e - 0.72) / 0.26, 0, 1), w = q * q * (3 - 2 * q) * 0.85; if (w > 0) put(v, [n[0] * (1 - w), n[1] * (1 - w), n[2] * (1 - w) + e * w]); } } }
  for (const [v0, v1, e] of caps) for (let v = v0; v < v1; v++) put(v, [0, 0, e]);
  // the cabin's sides: the smooth side's own normal
  for (const [v, n] of cab.side) put(v, n);
  return { zs, N, cab };
}

// ---------------------------------------------------------------- the cabin
// the point at a fraction u of the way along a 2D polyline
function along(pts, u) {
  const seg = []; let L = 0; for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) || 1e-5; seg.push(d); L += d; }
  let d = u * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = Math.min(1, d / seg[i]); return [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)]; } d -= seg[i]; }
  return pts[pts.length - 1];
}
// the roof's half section as one curve: the crown (0, y4), the roof's shoulder (x3, y3), the cant rail (x2, y2): y4 - a x^2 -
// b x^4 through the three points: flat at the middle, bending more toward the cant rail, never the other way (a and b are
// never negative for the cabin's rules: the shoulder's drop is 0.2 to 0.23 of the cant rail's, inside the 0.148 to 0.384
// that keeps them so)
function roofCurve(x2, y2, x3, y3, y4) {
  const d2 = y4 - y2, d3 = y4 - y3, p = x3 * x3, q = x2 * x2, det = p * q * q - q * p * p;
  let a = det ? (d3 * q * q - d2 * p * p) / det : 0, b = det ? (d2 * p - d3 * q) / det : 0;
  if (a < 0 || b < 0) { a = d2 / q; b = 0; } // (a cabin outside those rules: the plain arc through the cant rail)
  return (x) => y4 - a * x * x - b * x * x * x * x;
}
// 11-28 (9): the cabin used to be a closed painted shell with the glass laid a centimetre over it. Now the paint stops under
// the glass's edges (LAP in from them), so the cabin is open behind it. The sides behind the windows are one smooth surface,
// x = a + b y + c z + d y^2 + e y z + f z^2 fitted to the cabin's own sections, so the side glass is too (proposal 1 of
// 11-28 (8): its joins turned 46-120 degrees).
const LAP = 0.012, SILL = 0.1, HEAD = 0.88;
export function cabinOf(S) {
  if (S.cab) return S.cab;
  const B = S.B, C = B.cabin, rearGlass = C.glassEnd < C.roofR - 0.1;
  const screens = [[C.screen - 0.03, C.roofF + 0.05, 0.04]]; if (rearGlass) screens.push([C.roofR - 0.05, C.glassEnd + 0.03, 0.06]);
  // the section with its top corners as the screens have them (smooth along each), so the pillars beside the glass are too
  const fits = screens.map(([a, b]) => [a, b, fitOf(S, a, b)]), ring = (z) => { const r = S.cabRing(z), f = fits.find(([a, b]) => z < a && z > b); if (!f) return r; const t = (z - f[0]) / (f[1] - f[0]), [x2, y2, x3, y3, y4] = f[2].map((q) => q(t)); return [r[0], [lerp(r[0][0], x2, 0.55) + 0.02, r[0][1] + (y2 - r[0][1]) * 0.66], [x2, y2], [x3, y3], [0, y4]]; };
  const side = (z) => ring(z).slice(0, 3);
  const windows = [[C.screen - 0.06, C.bpillar + 0.04], [C.bpillar - 0.04, C.quarter]].filter(([a, b]) => a - b >= 0.08);
  const za = windows[0][0], zb = windows[windows.length - 1][1], z0 = (za + zb) / 2, y0 = S.belt(z0) + 0.18;
  // the fit, least squares over the sections behind the windows
  const A = Array.from({ length: 6 }, () => new Array(7).fill(0));
  for (let k = 0; k <= 40; k++) {
    const z = lerp(za, zb, k / 40), p = side(z), wt = Math.max(0.02, p[2][1] - p[0][1]);
    for (let j = 0; j <= 6; j++) { const [x, y] = along(p, lerp(0.06, 0.94, j / 6)), u = y - y0, v = z - z0, f = [1, u, v, u * u, u * v, v * v]; for (let a = 0; a < 6; a++) { for (let b = 0; b < 6; b++) A[a][b] += f[a] * f[b] * wt; A[a][6] += f[a] * x * wt; } }
  }
  for (let a = 0; a < 6; a++) { let p = a; for (let r = a + 1; r < 6; r++) if (Math.abs(A[r][a]) > Math.abs(A[p][a])) p = r; [A[a], A[p]] = [A[p], A[a]]; for (let r = 0; r < 6; r++) if (r !== a) { const k = A[r][a] / (A[a][a] || 1e-12); for (let b = a; b < 7; b++) A[r][b] -= k * A[a][b]; } }
  const q = A.map((r, a) => r[6] / (r[a] || 1e-12));
  const sx = (z, y) => { const u = y - y0, v = z - z0; return q[0] + q[1] * u + q[2] * v + q[3] * u * u + q[4] * u * v + q[5] * v * v; };
  const sn = (z, y) => { const u = y - y0, v = z - z0, a = [1, -(q[1] + 2 * q[3] * u + q[4] * v), -(q[2] + q[4] * u + 2 * q[5] * v)], l = Math.hypot(...a); return a.map((t) => t / l); };
  const sill = (z) => along(side(z), SILL)[1], head = (z) => along(side(z), HEAD)[1];
  const roof = (z) => { const r = ring(z); return [r[2][0], r[2][1], roofCurve(r[2][0], r[2][1], r[3][0], r[3][1], r[4][1])]; };
  return (S.cab = { screens, windows, sx, sn, sill, head, roof, ring, za, zb });
}
// the section's corners under a screen, smoothed along it (glassSheet's own fit): [x2, y2, x3, y3, y4] at z, or the cabin's
const fitOf = (S, z0, z1) => {
  const n = Math.max(8, Math.ceil(Math.abs(z1 - z0) / 0.01)), K = [];
  for (let k = 0; k <= n; k++) { const r = S.cabRing(lerp(z0, z1, k / n)); K.push([r[2][0], r[2][1], r[3][0], r[3][1], r[4][1]]); }
  // each corner's coordinate along the sheet (t 0..1): the line between its two ends plus t(1-t)(a + bt), a and b fitted
  return K[0].map((_, j) => {
    const e0 = K[0][j], e1 = K[n][j]; let s11 = 0, s12 = 0, s22 = 0, r1 = 0, r2 = 0;
    for (let k = 0; k <= n; k++) { const t = k / n, p = t * (1 - t), q = p * t, d = K[k][j] - lerp(e0, e1, t); s11 += p * p; s12 += p * q; s22 += q * q; r1 += p * d; r2 += q * d; }
    const det = s11 * s22 - s12 * s12, a = det > 1e-12 ? (r1 * s22 - r2 * s12) / det : 0, b = det > 1e-12 ? (s11 * r2 - s12 * r1) / det : 0;
    return (t) => lerp(e0, e1, t) + t * (1 - t) * (a + b * t);
  });
};
function cabinGeo(S, g) {
  const B = S.B, C = B.cabin, K = cabinOf(S), cz = [];
  for (let z = C.deck + 0.004; z < C.screen - 0.003; z += 0.08) cz.push([z, 1]);
  const add = (z) => { if (z > C.deck + 0.003 && z < C.screen - 0.002) cz.push([z, 2]); };
  for (const z of [C.roofF, C.roofR, C.screen - 0.004, C.screen - 0.04, C.deck + 0.04]) add(z);
  for (const [a, b] of K.screens) { add(a - LAP); add(b + LAP); }
  for (const [a, b] of K.windows) { add(a - LAP); add(b + LAP); }
  // (an even station gives way to a needed one within 2.5 cm of it)
  const need = cz.filter((c) => c[1] === 2).map((c) => c[0]).sort((a, b) => a - b).filter((z, k, a) => k === 0 || z - a[k - 1] > 0.004);
  const zs = [...need, ...cz.filter((c) => c[1] === 1 && need.every((z) => Math.abs(z - c[0]) > 0.025)).map((c) => c[0])].sort((a, b) => a - b);
  const inScreen = (z) => K.screens.some(([a, b]) => z < a - LAP + 1e-6 && z > b + LAP - 1e-6), win = (z) => K.windows.find(([a, b]) => z < a - LAP + 1e-6 && z > b + LAP - 1e-6);
  const u0Of = (z) => { const s = K.screens.find(([a, b]) => z <= a && z >= b); return s ? s[2] : 0.05; };
  // nine points a section: the foot, the sill, the middle, the head of the window, the cant rail, then the roof: the screen's
  // edge, three quarters, a third, the crown
  const rows = zs.map((z) => {
    const r = K.ring(z), [x2, y2, roof] = K.roof(z), ys = K.sill(z) + LAP, yh = Math.max(K.head(z) - LAP, ys + 0.002), ym = (ys + yh) / 2;
    const s1 = Math.hypot(r[2][0] - r[3][0], r[2][1] - r[3][1]), s2 = Math.hypot(r[3][0], r[4][1] - r[3][1]), xe = x2 - (u0Of(z) * 2 * (s1 + s2) + LAP) * x2 / (s1 + s2);
    // (the side's own section where it is off the smooth side by more than 2 cm: at the tail of a fastback's cabin)
    const X = (y, f) => { const e = along([r[0], r[1], r[2]], f)[0], s = K.sx(z, y), w = z > K.za + 0.02 || z < K.zb - 0.12 ? 0 : clamp(1 - (K.zb - z) / 0.12, 0, 1); return lerp(e, clamp(s, e - 0.03, e + 0.03), w); };
    return [r[0], [X(ys, 0.13), ys], [X(ym, 0.49), ym], [X(yh, 0.85), yh], r[2], [xe, roof(xe)], [x2 * 0.62, roof(x2 * 0.62)], [x2 * 0.32, roof(x2 * 0.32)], [0, r[4][1]]];
  });
  const groups = B.sec.crease ? [[0, 1, 2, 3, 4], [4, 5, 6, 7, 8]] : [[0, 1, 2, 3, 4, 5, 6, 7, 8]], sideN = [];
  for (const s of [1, -1]) for (const grp of groups) {
    const base = g.n, M = grp.length;
    zs.forEach((z, k) => grp.forEach((i) => { const [x, y] = rows[k][i], v = g.v(s * x, y, z); if (i >= 1 && i <= 3 && z < K.za + 0.02 && z > K.zb - 0.12) { const n = K.sn(z, y); sideN.push([v, [s * n[0], n[1], n[2]]]); } }));
    for (let k = 0; k < zs.length - 1; k++) {
      const zm = (zs[k] + zs[k + 1]) / 2, sc = inScreen(zm), wn = win(zm);
      for (let m = 0; m < M - 1; m++) {
        const i = grp[m]; if ((i === 1 || i === 2) && wn) continue; if (i >= 5 && sc) continue;
        const a = base + k * M + m, b = a + 1, c = a + M, d = c + 1;
        if (s < 0) g.i.push(a, c, b, b, c, d); else g.i.push(a, b, c, b, d, c);
      }
    }
  }
  return { zs, rows, side: sideN, inScreen, win };
}
// the cabin's lining (the trim, dark): the painted frame again, a centimetre inside it, so the far pillars and the roof are
// there when you look in through the glass
export function liningGeo(S, g, cab, col) {
  const { zs, rows, inScreen, win } = cab;
  for (const s of [1, -1]) {
    const base = g.n; rows.forEach((r, k) => [0, 1, 3, 5, 8].forEach((i) => g.v(s * Math.max(0, r[i][0] - 0.014), r[i][1] - 0.014, zs[k], col)));
    for (let k = 0; k < zs.length - 1; k++) {
      const zm = (zs[k] + zs[k + 1]) / 2, sc = inScreen(zm), wn = win(zm);
      for (let m = 1; m < 4; m++) { if ((m === 1 && wn) || (m === 3 && sc)) continue; const a = base + k * 5 + m; g.i.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
    }
  }
}


// ---------------------------------------------------------------- the glass
// 11-28 (8), the windscreen and the rear glass (Dirigent on v32's renders: a "crazed, cracked-ice pattern" on every car's
// glass, the second half of Evrtek's crumpled fronts). Each was a sheet of six by six straight pieces: across, the cabin's
// section (four straight pieces, cant rail to crown and back) cut at even fractions of its length; along, that section read
// at seven places, its corners following the roof's 5 cm table and the cabin's rules, which switch part way up a screen
// (the cant rail's drop stops growing, the roof stops narrowing). Neighbouring pieces turned up to 8-16 degrees against each
// other, some of them inward, and the glass, the most mirror-like part of the car, showed the ceiling's hex of tubes broken
// at every join. Now each is one smooth sheet, the bonnets' treatment: along the car, each of the section's corners (the
// cant rail's x and y, the roof shoulder's, the crown's height) read every centimetre and fitted with one cubic through
// the sheet's two ends (so the outline's corners stay where they were); across, one smooth curve through the same three
// points each side (roofCurve); the rows and the columns placed where the glass turns (GLASS.turn degrees between one and
// the next at most, so a tight curve gets more of them), and never more than GLASS.row along or GLASS.piece across apart.
// The outlines keep their width, their edges within 12 mm of where they were.
export const GLASS = { turn: 1.85, row: 0.08, piece: 0.15 };
function glassSheet(S, z0, z1, u0) {
  const fit = fitOf(S, z0, z1);
  // a row of the sheet at t, s (0..1) from one side's edge (+x) to the other's: the edges where the six-piece sheet had
  // them (u0 of the way along its straight pieces from the cant rail, so the window's outline keeps its width), the points
  // between them at even fractions of the curve's length; the glass 1% out and 1 cm up from the cabin, as before
  // (11-28 (9): the curve read at 96 steps a row, 320 before: the same to a hundredth of a millimetre, a third of the time)
  const M = 48, rowAt = (t) => {
    const z = lerp(z0, z1, t), [x2, y2, x3, y3, y4] = fit.map((f) => f(t)), y = roofCurve(x2, y2, x3, y3, y4), P = [], L = [0];
    for (let i = 0; i <= 2 * M; i++) { const x = x2 * (1 - i / M); P.push([x, y(Math.abs(x))]); if (i) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
    const s1 = Math.hypot(x2 - x3, y2 - y3), d = u0 * 2 * (s1 + Math.hypot(x3, y4 - y3)), xe = d <= s1 ? lerp(x2, x3, d / s1) : x3 * (1 - (d - s1) / Math.hypot(x3, y4 - y3));
    const fi = M * (1 - xe / x2), i0 = Math.floor(fi), fe = lerp(L[i0], L[i0 + 1], fi - i0) / L[2 * M];
    return (s) => { const want = lerp(fe, 1 - fe, s) * L[2 * M]; let lo = 0, hi = 2 * M; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (L[mid] < want) lo = mid; else hi = mid; } const f = clamp((want - L[lo]) / ((L[hi] - L[lo]) || 1e-9), 0, 1), x = lerp(P[lo][0], P[hi][0], f); return [x * 1.01, y(Math.abs(x)) + 0.01, z]; };
  };
  // the sheet finely (F by F), each point's normal, then the rows and columns where it has turned GLASS.turn
  const F = 52, U = (j) => j / F, fine = [];
  for (let i = 0; i <= F; i++) { const r = rowAt(i / F); fine.push(Array.from({ length: F + 1 }, (_, j) => r(U(j)))); }
  const nor = [];
  for (let i = 0; i <= F; i++) { const row = []; for (let j = 0; j <= F; j++) { const a = sub(fine[Math.min(F, i + 1)][j], fine[Math.max(0, i - 1)][j]), b = sub(fine[i][Math.min(F, j + 1)], fine[i][Math.max(0, j - 1)]), c = cross(a, b), l = Math.hypot(c[0], c[1], c[2]) || 1; row.push([c[0] / l, c[1] / l, c[2] / l]); } nor.push(row); }
  // (turned: the least cosine between the normals of two fine rows, or columns, point by point)
  const cosT = Math.cos(GLASS.turn * Math.PI / 180);
  const cuts = (turned, dist, most) => { const out = [0]; for (let k = 1; k <= F; k++) { const last = out[out.length - 1]; if (k === F || turned(last, k + 1) < cosT || dist(last, k + 1) > most) out.push(k); } return out; };
  const ts = cuts((a, b) => { let m = 1; for (let j = 0; j <= F; j += 2) m = Math.min(m, dot(nor[a][j], nor[b][j])); return m; }, (a, b) => Math.hypot(...sub(fine[a][F >> 1], fine[b][F >> 1])), GLASS.row);
  const us = cuts((a, b) => { let m = 1; for (let i = 0; i <= F; i += 2) m = Math.min(m, dot(nor[i][a], nor[i][b])); return m; }, (a, b) => Math.hypot(...sub(fine[F >> 1][a], fine[F >> 1][b])), GLASS.piece);
  return ts.map((i) => us.map((j) => fine[i][j]));
}
// the black seal round a pane: from the glass's edge over its side down to the paint. rows: the pane's grid; every other
// point of a long edge is enough
function seal(g, rows, n, col) {
  const R = rows.length - 1, M = rows[0].length - 1, loop = [];
  const pick = (a, b, f) => { const k = Math.max(1, Math.round(Math.abs(b - a) / 7)), st = b > a ? k : -k; for (let i = a; b > a ? i < b : i > b; i += st) loop.push(f(i)); };
  pick(0, M, (m) => [rows[0][m], rows[Math.min(1, R)][m]]); pick(0, R, (k) => [rows[k][M], rows[k][M - 1]]);
  pick(M, 0, (m) => [rows[R][m], rows[R - 1][m]]); pick(R, 0, (k) => [rows[k][0], rows[k][1]]);
  loop.push(loop[0]);
  const out = loop.map(([p, q], k) => { const a = loop[(k + loop.length - 2) % (loop.length - 1)][0], b = loop[(k + 1) % (loop.length - 1)][0], t = sub(b, a), c = sub(p, q), tl = dot(t, t) || 1e-9, d = dot(c, t) / tl, o = [c[0] - t[0] * d, c[1] - t[1] * d, c[2] - t[2] * d], l = Math.hypot(...o) || 1, nn = n(p); const at = (w, h) => [p[0] + o[0] / l * w + nn[0] * h, p[1] + o[1] / l * w + nn[1] * h, p[2] + o[2] / l * w + nn[2] * h]; return [at(0.008, -0.012), at(0.005, 0.0005), at(-0.016, 0.0018)]; });
  g.grid(out, false, () => col);
}
// the glass set into the cabin: windscreen, rear glass, side windows split by the B-pillar, a few mm proud of the paint's
// edge; seen through (its alpha, carmesh.js), with the black seals round it in the trim
export function glassGeo(S, g, trim, black) {
  const K = cabinOf(S), ctr = [0, S.belt(0), (K.za + K.zb) / 2];
  for (const [z0, z1, u0] of K.screens) { const rows = glassSheet(S, z0, z1, u0); g.gridTo(rows, [0, 1, z0 > ctr[2] ? 0.4 : -0.4]); seal(trim, rows, (p) => { const v = sub(p, ctr), l = Math.hypot(...v); return v.map((q) => q / l); }, black); }
  for (const [a, b] of K.windows) {
    const n = Math.max(3, Math.ceil((a - b) / 0.085)), rows = [];
    for (let k = 0; k <= n; k++) { const z = lerp(a, b, k / n), y0 = K.sill(z), y1 = K.head(z); rows.push([0, 1 / 3, 2 / 3, 1].map((f) => { const y = lerp(y0, y1, f), nn = K.sn(z, y); return [K.sx(z, y) + nn[0] * 0.008, y, z]; })); }
    for (const s of [1, -1]) { const R = rows.map((r) => r.map((p) => [s * p[0], p[1], p[2]])); const base = g.gridTo(R, [s, 0, 0]); (g.sideN || (g.sideN = [])).push([base, R.flat().map((p) => { const m = K.sn(p[2], p[1]); return [s * m[0], m[1], m[2]]; })]); seal(trim, R, (p) => { const m = K.sn(p[2], p[1]); return [s * m[0], m[1], m[2]]; }, black); }
  }
}
