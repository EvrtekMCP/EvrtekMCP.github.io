
import { Part, PGeo, lerp } from './kit.js?v=1.5.2-t1';
import { mirrored } from './corner.js?v=1.5.2-t1';
import { lay, curve, way, ringOf, add3, unit, sub } from './underlay.js?v=1.5.2-t1';
const PI = Math.PI, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], BACK = [0, 0, -1];
const TI = [0.72, 0.72, 0.8], HEAT = [[1.35, 1.35, 1.4], [0.34, 0.62, 1.45], [1.05, 0.36, 1.05], [1.4, 0.92, 0.36]];
const hash = (k, m) => { const v = Math.sin(k * 12.9898 + m * 78.233) * 43758.5453; return v - Math.floor(v); };
const rusty = (k, m) => { const h = hash(Math.floor(k / 3), Math.floor(m / 2)), a = 0.5 + 0.3 * h + 0.1 * hash(k, m), g = 0.4 + 0.6 * (1 - h); return [a * (1 - 0.3 * g), a * (0.86 + 0.2 * g), a * (0.76 + 0.72 * g)]; };
const DULL = [2.7, 2.42, 2.2], mul = (c, k) => (Array.isArray(c) ? c.map((v) => v * k) : c * k);
const mix3 = (a, b, t) => a.map((v, j) => lerp(v, b[j], t));
function pipe(P, lv, pts, r, { seg = 10, caps = false, quiet = false } = {}) {
const n = pts.length;
if (lv < 2 || quiet) { const G = P.of(lv ? 'chrome' : 'rust'); G.step = [2, 2]; G.tube(pts, r, { seg, caps, col: lv ? (k, m) => 0.86 + 0.14 * Math.max(0, Math.sin(m / seg * PI * 2)) : rusty }); return; }
const bend = (k) => { const a = way(pts, Math.max(1, k - 3)), b = way(pts, Math.min(n - 2, k + 3)); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 0.1; }, d = new Array(n).fill(9);
for (let k = 3, last = -9; k < n - 2; k++) if (k - last >= (bend(k) ? 6 : 22)) { last = k; for (let j = -3; j <= 3; j++) if (k + j >= 0 && k + j < n) d[k + j] = Math.min(d[k + j], Math.abs(j)); }
const G = P.of('alu'); G.step = [3, 2]; G.tube(pts, (t) => r + (d[Math.round(t * (n - 1))] === 0 ? 0.0012 : 0), { seg, caps, col: (k) => (d[k] > 3 ? TI : HEAT[d[k]]) });
}
function flange(P, c, ax, r, fin = 'iron', col = 0.9) {
const [a, u, w] = PGeo.frame(ax); let G = P.of(fin);
for (const t of [-0.009, 0.002]) { const R = [0, 0.007].map((d) => ringOf(add3(c, a, t + d), u, w, r + 0.03, r + 0.012, 16, 0.25)); G.step = [1, 4]; G.grid(R, false, () => col); G.fan(add3(c, a, t), R[0].slice(0, 16), true, col * 0.85); G.fan(add3(c, a, t + 0.007), R[1].slice(0, 16), false, col * 0.85); }
G = P.of('steel'); for (const s of [1, -1]) { const p = add3(c, u, s * (r + 0.017)); G.bolt(add3(p, a, -0.009), a.map((v) => -v), 0.0058, 0.7); G.step = [1, 3]; G.lathe(add3(p, a, 0.009), a, [[0.0035, 0], [0.0035, 0.008]], { seg: 6, col: 0.6 }); }
}
function band(P, c, ax, r, fin = 'steel', col = 1) {
let G = P.of(fin); G.step = [1, 4]; G.lathe(c, ax, [[r, -0.011], [r + 0.005, -0.009], [r + 0.007, -0.003], [r + 0.007, 0.003], [r + 0.005, 0.009], [r, 0.011]], { seg: 14, caps: false, col });
G.block(0.03, 0.012, 0.012, add3(c, Y, r + 0.011), { e: 0.002, col: col * 0.9 }); G = P.of('steel'); G.bolt(add3(add3(c, Y, r + 0.011), X, 0.015), X, 0.005, 0.8);
}
function hanger(P, c, r, dx = 0.045) {
let G = P.of('steel'); G.step = [3, 3]; G.tube([add3(c, Y, r - 0.003), add3(c, Y, r + 0.022), [c[0] + dx * 0.6, c[1] + r + 0.036, c[2]], [c[0] + dx, c[1] + r + 0.038, c[2]]], 0.0045, { seg: 5, smooth: 5, col: 0.6 });
G = P.of('rubber'); G.block(0.03, 0.05, 0.02, [c[0] + dx, c[1] + r + 0.05, c[2]], { e: 0.004, r: 0.011 });
G = P.of('plastic'); G.block(0.04, 0.006, 0.034, [c[0] + dx, c[1] + r + 0.078, c[2]], { e: 0.002, col: 1.2 }); P.of('steel').bolt([c[0] + dx, c[1] + r + 0.066, c[2] + 0.0105], Z, 0.005, 0.6);
}
function can(P, c, w, h, len, neck, { fin = 'alu', cap = 'chrome', col = 1, sq = 0, seam = 0.005, N = 24 } = {}) {
const st = [[0, neck + 0.004, neck + 0.004, 0], [0.014, neck + 0.004, neck + 0.004, 0], [0.058, w * 0.9, h * 0.9, sq], [0.066, w, h, sq]], ring = (t, a, b, q) => ringOf([c[0], c[1], c[2] - t], X, Y, a, b, N, q);
let G = P.of(cap); G.step = [1, 3]; G.grid(st.map(([t, a, b, q]) => ring(t, a, b, q)), false, (k, m) => mul(col, 0.82 + 0.18 * Math.max(0, Math.sin(m / N * PI * 2))));
for (const t of [0.066, len - 0.024]) G.grid([[t, 0], [t + 0.003, seam], [t + 0.012, seam], [t + 0.015, 0]].map(([q, k]) => ring(q, w + k, h + k, sq)), false, () => col);
G.grid([[len - 0.009, w, h], [len - 0.003, w * 0.95, h * 0.95], [len, w * 0.8, h * 0.8]].map(([t, a, b]) => ring(t, a, b, sq)), false, () => mul(col, 0.92)); G.fan([c[0], c[1], c[2] - len - 0.004], ring(len, w * 0.8, h * 0.8, sq).slice(0, N), false, mul(col, 0.85));
G = P.of(fin); G.step = [1, 3]; const rows = 1 + Math.max(2, Math.round((len - 0.105) / 0.04)); G.grid(Array.from({ length: rows }, (_, i) => ring(lerp(0.081, len - 0.024, i / (rows - 1)), w, h, sq)), false, (k, m) => mul(col, 0.8 + 0.2 * Math.max(-0.3, Math.sin(m / N * PI * 2))));
}
function tip(P, lv, x, y, z0, z1, r, lipZ) {
const seg = 16, floor = lipZ - 0.012, th = lv === 1 ? 0.011 : 0.004, cut = lv === 2 ? 0.024 : 0, end = (g, k = 1) => z1 - cut * Math.sin(g) * k, pt = (g, q, z) => [x + Math.cos(g) * q, y + Math.sin(g) * q, z];
const row = (q, f) => Array.from({ length: seg + 1 }, (_, m) => { const g = m / seg * PI * 2; return pt(g, q, f(g)); });
const len = z0 - z1, T = lv === 0 ? [0, 0.5, 0.86, 0.93, 1] : lv === 1 ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0, 0.2, 0.4, 0.6, 0.8, 0.92, 1];
const tint = lv === 0 ? () => 0.5 : lv === 1 ? (t) => (t < 0.2 ? [1, 1, 1] : t < 0.45 ? mix3([1, 1, 1], [1.35, 1.0, 0.45], (t - 0.2) / 0.25) : t < 0.65 ? mix3([1.35, 1.0, 0.45], [0.9, 0.42, 1.2], (t - 0.45) / 0.2) : mix3([0.9, 0.42, 1.2], [0.22, 0.5, 1.7], Math.min(1, (t - 0.65) / 0.2)))
: (t) => (t < 0.25 ? mix3(TI, [1.5, 1.0, 0.34], t / 0.25) : t < 0.62 ? mix3([1.5, 1.0, 0.34], [1.35, 0.36, 0.95], (t - 0.25) / 0.37) : mix3([1.35, 0.36, 0.95], [0.5, 0.3, 1.7], (t - 0.62) / 0.38));
let G = P.of(lv === 0 ? 'steel' : lv === 1 ? 'chrome' : 'alu'); G.step = [1, 3];
const out = T.map((t) => row(r + (lv === 0 && t > 0.8 && t < 1 ? 0.003 : 0), (g) => lerp(z0, end(g), t)));
G.grid(out, false, (k) => tint(T[k]));
const e1 = lv === 1 ? [[r, 0, 1], [r - 0.004, -0.004, 1], [r - th, 0.002, 0.8]] : [[r, 0, 1], [r - th, 0.0005, 0.7]];
G.step = [9, 3]; G.grid(e1.map(([q, d]) => row(q, (g) => end(g) + d)), false, (k) => { const c = tint(1), s = e1[k][2]; return Array.isArray(c) ? c.map((v) => v * s) : c * s; });
G = P.of('plastic'); G.step = [9, 9]; const ri = r - th, zf = floor;
G.grid([row(ri, (g) => end(g) + (lv === 1 ? 0.002 : 0.0005)), row(ri - 0.001, (g) => lerp(end(g), zf, 0.5)), row(ri - 0.002, () => zf)], false, (k) => [0.75, 0.3, 0.12][k]); G.fan([x, y, zf], row(ri - 0.002, () => zf).slice(0, seg), false, 0.1);
}
function front(P, L, lv) {
const { zr, R, za, ya, y0, E, tips, centre } = L, xm = -L.xm, xh = -L.xh, ti = lv === 2, dual = L.V, r = dual ? [0.024, 0.028, 0.036][lv] : [0.024, 0.031, 0.041][lv], rf = ti ? r : dual ? 0.024 : 0.027;
const split = !dual && !centre && lv > 0, rb = split ? [0, 0.028, 0.036][lv] : r;
const lipZ = Math.min(...tips.map((t) => t[2])), zb0 = lipZ + 0.075, xmax = Math.max(...tips.map((t) => t[0])), ds = ti ? (dual ? 0.0167 : 0.0125) : dual ? 0.025 : 0.02;
const sides = dual ? [-1, 1] : [-1];
const zc = za - 0.36, zj = za - 0.53, rc = dual ? 0.05 : 0.062;
for (const s of sides) {
const o = L.out[s < 0 ? 0 : 1], pts = curve([o, [s * (Math.abs(o[0]) + 0.02), lerp(o[1], y0, 0.45), o[2] - 0.045], [s * (xm - 0.012), y0 + 0.05, za - 0.02], [s * xm, y0 + 0.004, za - 0.15], [s * xm, y0, za - 0.2]], ds);
pipe(P, ti ? 2 : 0, pts, rf); flange(P, add3(o, unit(sub(pts[1], pts[0])), 0.004), unit(sub(pts[1], pts[0])), rf, ti ? 'steel' : 'iron', ti ? 0.9 : 0.8);
if (!ti) {
const G = P.of('plastic'); G.step = [1, 3]; G.lathe([s * xm, y0, za - 0.2], BACK, [[rf, 0], [rf, 0.022], [rc, 0.06], [rc + 0.003, 0.064], [rc + 0.003, 0.07], [rc, 0.074], [rc, 0.246], [rc + 0.003, 0.25], [rc + 0.003, 0.256], [rc, 0.26], [rf, 0.3], [rf, 0.33]], { seg: 16, caps: false, col: (k) => (k > 2 && k < 9 ? mul(DULL, 0.95) : [1.2, 0.9, 0.72]) });
const S = P.of('satin'); S.step = [1, 2]; S.lathe([s * xm, y0, zc + 0.086], BACK, [[rc + 0.008, 0], [rc + 0.012, 0.006], [rc + 0.012, 0.05], [rc + 0.016, 0.056], [rc + 0.016, 0.066], [rc + 0.012, 0.072], [rc + 0.012, 0.116], [rc + 0.016, 0.122], [rc + 0.016, 0.132], [rc + 0.012, 0.138], [rc + 0.012, 0.172], [rc + 0.008, 0.178]], { seg: 10, caps: false, a0: 0.25, a1: PI - 0.25, col: 0.5 });
P.of('steel').bolt([s * xm, y0 + rf + 0.004, za - 0.21], Y, 0.008, 0.6);
flange(P, [s * xm, y0, zj], Z, rf, lv ? 'steel' : 'iron', lv ? 1 : 0.8);
} else { pipe(P, 2, curve([[s * xm, y0, za - 0.2], [s * xm, y0, zj]], ds), rf); band(P, [s * xm, y0, zc], Z, rf, 'steel', 1); }
}
const zs = zr + 0.8, zh = zr + 0.66, runs = dual || split ? [-1, 1] : [-1], yh = R + 0.062 + rb, yA = Math.max(y0 + 0.05, R - 0.1 + rb);
const z1 = split ? zs + 0.07 : zh, gap = zj - 0.07 - z1, lr = lv < 2 ? Math.max(0, Math.min(0.36, gap - 0.14)) : 0, zm = (zj - 0.07 + z1) / 2;
for (const s of sides) {
const x = s * xm, a = [x, y0, zj], b = [x, y0, z1];
if (lr < 0.16) pipe(P, lv, curve([a, b], ds), r);
else {
pipe(P, lv, curve([a, [x, y0, zm + lr / 2 - 0.01]], ds), r); pipe(P, lv, curve([[x, y0, zm - lr / 2 + 0.01], b], ds), r);
if (lv === 0) { can(P, [x, y0, zm + lr / 2], 0.072, 0.05, lr, r, { fin: 'plastic', cap: 'plastic', col: mul(DULL, 0.9), seam: 0.004 }); const G = P.of('plastic'); G.step = [1, 3]; G.lathe([x, y0, zm - lr / 2 + 0.012], BACK, [[0.045, 0], [r + 0.004, 0.02], [r + 0.004, 0.03]], { seg: 14, caps: false, col: mul(DULL, 0.8) }); }
else { const rr = dual ? 0.046 : 0.052; can(P, [x, y0, zm + lr / 2], rr, rr, lr, r, { fin: 'alu', cap: 'chrome', col: 0.95, seam: 0.003 }); const G = P.of('chrome'); G.step = [1, 3]; G.lathe([x, y0, zm - lr / 2 + 0.012], BACK, [[rr * 0.7, 0], [(r) + 0.004, 0.022], [(r) + 0.004, 0.034]], { seg: 14, caps: false, col: 0.9 }); }
}
hanger(P, [x, y0, zm - lr / 2 - 0.05], r, s * 0.045);
if (lv === 1) band(P, [x, y0, zj - 0.03], Z, r, 'steel', 1); if (ti) band(P, [x, y0, zm], Z, r, 'steel', 1);
}
const ends = {};
for (const s of runs) {
let pts = [[s * (xm + 0.005), y0 + 0.012, zr + 0.56], [s * (xh - 0.01), yA, zr + 0.37], [s * xh, yh - 0.035, zr + 0.17], [s * xh, yh, zr + 0.04], [s * xh, yh, zr - 0.05]];
if (split) pts = s < 0 ? [[-xm, y0, zs + 0.07], [-xm, y0, zs - 0.02], [-xm, y0, zh], ...pts] : [[-xm, y0, zs + 0.07], [-xm + 0.03, y0, zs + 0.015], [-xm + 0.16, y0 - 0.004, zs - 0.075], [0, y0 - 0.006, zs - 0.13], [xm - 0.12, y0 - 0.002, zs - 0.15], [xm - 0.01, y0 + 0.004, zr + 0.6], ...pts.slice(1)];
else pts = [[s * xm, y0, zh], ...pts];
ends[s] = pts;
}
if (split) { const G = P.of(lv === 1 ? 'chrome' : 'alu'); G.step = [1, 4]; G.lathe([-xm, y0, zs + 0.085], BACK, [[r + 0.003, 0], [r + 0.006, 0.006], [r + 0.012, 0.03], [r + 0.012, 0.05], [r + 0.004, 0.06]], { seg: 14, caps: false, col: lv === 1 ? 0.95 : TI }); }
const ybox = E.y - 0.004, hz = Math.min(0.15, (zr - 0.3 - zb0) / 2), hy = 0.062, wx = Math.max(0.3, xmax + 0.085), zbox = zb0 + hz;
const groups = centre ? [{ s: 0, xs: [-tips[0][0], tips[0][0]] }] : [-1, 1].map((s) => ({ s, xs: tips.map((t) => s * t[0]) }));
for (const s of runs) {
const head = ends[s], last = head[head.length - 1]; let to;
if (lv === 0) { const xi = s * Math.min(xh, wx - 0.1); to = [[s * xh, lerp(yh, ybox, 0.45), zr - 0.17], [xi, ybox + 0.012, Math.max(zr - 0.25, zbox + hz + 0.03)], [xi, ybox, zbox + hz * 0.6]]; }
else {
const g = groups.find((q) => q.s === s || q.s === 0), xc = g.xs.reduce((a, b) => a + b, 0) / g.xs.length, zin = lv === 1 ? Math.min(zr - 0.3, zb0 + 0.44) : Math.min(zr - 0.26, lipZ + 0.33);
to = [[lerp(s * xh, xc, 0.22), lerp(yh, E.y, 0.4), zr - 0.15], [lerp(s * xh, xc, 0.8), E.y + 0.02, lerp(zr - 0.15, zin, 0.72)], [xc, E.y, zin + 0.012], [xc, E.y, zin - 0.012]];
}
pipe(P, lv, curve([...head, ...to], ds), rb);
if (lv > 0) hanger(P, [last[0], last[1], last[2] - 0.02], rb, s * 0.04);
}
if (lv === 0) {
const N = 22, ring = (x, k) => ringOf([x, ybox, zbox], Z, Y, hz * k, hy * k, N, 0.55), xs = [[-wx, 0.5], [-wx + 0.004, 0.8], [-wx + 0.02, 0.97], [-wx + 0.04, 1]], n = Math.round((wx - 0.04) / 0.035);
for (let i = 1; i <= n * 2; i++) xs.push([lerp(-wx + 0.04, wx - 0.04, i / (n * 2)), 1]); xs.push([wx - 0.02, 0.97], [wx - 0.004, 0.8], [wx, 0.5]);
let G = P.of('plastic'); G.step = [2, 2]; G.grid(xs.map(([x, k]) => ring(x, k)), false, (k, m) => mul(DULL, 0.74 + 0.14 * hash(Math.floor(k / 2), Math.floor(m / 3)) + 0.16 * Math.max(-0.4, Math.sin(m / N * PI * 2))));
for (const x of [-wx, wx]) G.fan([x, ybox, zbox], ring(x, 0.5).slice(0, N), x > 0, mul(DULL, 0.6));
G = P.of('rust'); G.step = [9, 9]; for (const x of [-wx + 0.03, wx - 0.03]) G.grid([[x - 0.004, 1], [x - 0.003, 1.045], [x + 0.003, 1.045], [x + 0.004, 1]].map(([q, k]) => ringOf([q, ybox, zbox], Z, Y, hz * k + (k > 1 ? 0.004 : 0), hy * k + (k > 1 ? 0.004 : 0), N, 0.55)), false, () => 0.62);
G = P.of('plastic'); for (const y of [hy, -hy]) G.block(wx * 1.5, 0.006, 0.02, [0, ybox + y, zbox], { e: 0.002, col: mul(DULL, 0.8) }); G.block(wx * 1.5, 0.02, 0.005, [0, ybox, zbox - hz + 0.001], { e: 0.002, col: mul(DULL, 0.8) });
for (const x of [-wx + 0.09, wx - 0.09]) hanger(P, [x, ybox + hy - 0.006, zbox], 0.004, Math.sign(x) * 0.03);
for (const t of tips) for (const s of [-1, 1]) tip(P, 0, s * t[0], t[1], zbox - hz * 0.7, t[2] - 0.03, t[3] + 0.004, t[2]);
} else if (lv === 1) {
for (const g of groups) {
const xc = g.xs.reduce((a, b) => a + b, 0) / g.xs.length, twin = g.xs.length > 1, rt = (twin ? 1.16 : 1.24) * tips[0][3], w = twin ? Math.abs(g.xs[0] - xc) + rt + 0.02 : 0.094, h = twin ? Math.max(0.084, rt + 0.016) : 0.094, zin = Math.min(zr - 0.3, zb0 + 0.44);
can(P, [xc, E.y, zin], w, h, zin - zb0, rb, { fin: 'alu', cap: 'chrome', col: 1, seam: 0.005, N: 24 });
for (let i = 0; i < g.xs.length; i++) { const t = tips[twin ? (centre ? 0 : i) : 0]; tip(P, 1, g.xs[i], E.y, zb0 + 0.012, t[2] - 0.055, rt, t[2]); if (!twin) band(P, [g.xs[i], E.y, zb0 - 0.006], Z, rt, 'chrome', 1); }
hanger(P, [xc, E.y + h - 0.006, (zin + zb0) / 2], 0.004, (g.s || 1) * 0.02);
}
} else {
for (const g of groups) {
const xc = g.xs.reduce((a, b) => a + b, 0) / g.xs.length, zin = Math.min(zr - 0.26, lipZ + 0.33), rt = tips[0][3] * 1.13 + 0.004;
for (let i = 0; i < g.xs.length; i++) {
const t = tips[g.xs.length > 1 && !centre ? i : 0], x = g.xs[i], z0 = Math.min(zin - 0.085, t[2] + 0.23);
const G = P.of('alu'); G.step = [1, 3]; G.grid([[zin + 0.004, rb + 0.001, xc], [zin - 0.02, lerp(rb, rt, 0.25), lerp(xc, x, 0.25)], [lerp(zin, z0, 0.6), lerp(rb, rt, 0.8), lerp(xc, x, 0.8)], [z0, rt, x]].map(([z, q, cx]) => ringOf([cx, E.y, z], X, Y, q, q, 18, 0)), false, (k) => [TI, HEAT[3], HEAT[2], HEAT[1]][k]);
G.lathe([x, E.y, z0], BACK, [[rt + 0.0014, -0.004], [rt + 0.0014, 0.004]], { seg: 18, caps: false, col: HEAT[0] });
tip(P, 2, x, E.y, z0, t[2] - 0.062, rt, t[2]);
}
hanger(P, [xc, E.y + rb, zin + 0.03], 0, (g.s || 1) * 0.03);
}
}
}
function rear(P, L, lv) {
const { za, el, E, tips } = L, ti = lv === 2, lipZ = Math.min(...tips.map((t) => t[2])), zb0 = lipZ + 0.075, xmax = Math.max(...tips.map((t) => t[0])), xmin = Math.min(...tips.map((t) => t[0])), ds = ti ? 0.0125 : 0.02, r = [0.026, 0.03, 0.037][lv];
const ze = za - el, ybox = E.y - 0.004, hz = 0.07, hy = 0.08, zbox = zb0 + hz, wx = xmax + 0.08;
for (const s of [-1, 1]) {
const o = L.out[s < 0 ? 0 : 1], xc = s * (xmin + xmax) / 2;
if (lv === 0) pipe(P, 0, curve([o, [o[0], o[1] - 0.01, o[2] - 0.06], [s * 0.37, ybox + 0.01, ze - 0.0], [s * 0.37, ybox, zbox + hz * 0.5]], ds), r);
else if (lv === 1) { pipe(P, 1, curve([o, [o[0], o[1] - 0.01, o[2] - 0.06], [s * 0.36, E.y + 0.012, ze + 0.01], [s * 0.36, E.y, zb0 + 0.07]], ds), r); band(P, add3(o, BACK, 0.03), Z, r, 'steel', 1); }
else pipe(P, 2, curve([o, [o[0], o[1] - 0.012, o[2] - 0.07], [lerp(o[0], xc, 0.5), E.y + 0.004, ze + 0.03], [xc, E.y, ze - 0.012], [xc, E.y, ze - 0.03]], ds), r);
flange(P, add3(o, BACK, 0.004), BACK, r, ti ? 'steel' : 'iron', ti ? 0.9 : 0.8);
if (lv === 1) {
const x0 = s * 0.15, len = wx - 0.15, rr = 0.074, c = [x0, E.y, zb0 + 0.074], ax = [s, 0, 0], rt = 1.16 * tips[0][3];
let G = P.of('alu'); G.step = [1, 4]; G.lathe(c, ax, [[rr, 0.03], [rr, len * 0.5], [rr, len - 0.03]], { seg: 20, caps: false, col: 0.95 });
G = P.of('chrome'); G.step = [1, 4]; for (const [t, d] of [[0, 1], [len, -1]]) G.lathe(add3(c, ax, t), ax.map((v) => v * d), [[0.02, -0.006], [rr * 0.8, -0.004], [rr, 0.006], [rr + 0.004, 0.018], [rr + 0.004, 0.026], [rr, 0.03]], { seg: 20, col: 1 });
for (const t of tips) { tip(P, 1, s * t[0], E.y, zb0 + 0.06, t[2] - 0.055, rt, t[2]); band(P, [s * t[0], E.y, zb0 - 0.012], Z, rt, 'chrome', 1); }
hanger(P, [x0 + s * len * 0.5, E.y + rr - 0.006, c[2]], 0.004, 0);
} else if (lv === 2) {
const rt = tips[0][3] * 1.13 + 0.004, zin = ze - 0.03;
for (const t of tips) { const x = s * t[0], z0 = Math.min(zin - 0.05, t[2] + 0.2); const G = P.of('alu'); G.step = [1, 3];
G.grid([[zin + 0.004, r + 0.001, xc], [lerp(zin, z0, 0.5), lerp(r, rt, 0.6), lerp(xc, x, 0.6)], [z0, rt, x]].map(([z, q, cx]) => ringOf([cx, E.y, z], X, Y, q, q, 18, 0)), false, (k) => [TI, HEAT[2], HEAT[1]][k]);
G.lathe([x, E.y, z0], BACK, [[rt + 0.0014, -0.004], [rt + 0.0014, 0.004]], { seg: 18, caps: false, col: HEAT[0] }); tip(P, 2, x, E.y, z0, t[2] - 0.062, rt, t[2]); }
}
}
if (lv === 0) {
const N = 22, ring = (x, k) => ringOf([x, ybox, zbox], Z, Y, hz * k, hy * k, N, 0.5), xs = [[-wx, 0.5], [-wx + 0.004, 0.8], [-wx + 0.02, 0.97], [-wx + 0.04, 1]], n = Math.round((wx - 0.04) / 0.035);
for (let i = 1; i <= n * 2; i++) xs.push([lerp(-wx + 0.04, wx - 0.04, i / (n * 2)), 1]); xs.push([wx - 0.02, 0.97], [wx - 0.004, 0.8], [wx, 0.5]);
let G = P.of('plastic'); G.step = [2, 2]; G.grid(xs.map(([x, k]) => ring(x, k)), false, (k, m) => mul(DULL, 0.74 + 0.14 * hash(Math.floor(k / 2), Math.floor(m / 3)) + 0.16 * Math.max(-0.4, Math.sin(m / N * PI * 2))));
for (const x of [-wx, wx]) G.fan([x, ybox, zbox], ring(x, 0.5).slice(0, N), x > 0, mul(DULL, 0.6));
G = P.of('rust'); G.step = [9, 9]; for (const x of [-wx + 0.03, wx - 0.03]) G.grid([[x - 0.004, 1], [x - 0.003, 1.045], [x + 0.003, 1.045], [x + 0.004, 1]].map(([q, k]) => ringOf([q, ybox, zbox], Z, Y, hz * k + (k > 1 ? 0.004 : 0), hy * k + (k > 1 ? 0.004 : 0), N, 0.5)), false, () => 0.62);
for (const x of [-wx + 0.09, wx - 0.09]) hanger(P, [x, ybox + hy - 0.006, zbox], 0.004, Math.sign(x) * 0.03);
for (const t of tips) for (const s of [-1, 1]) tip(P, 0, s * t[0], t[1], zbox - hz * 0.7, t[2] - 0.03, t[3] + 0.004, t[2]);
}
}
export function exhaust(C, lv = 0, side = -1) {
const P = new Part('exhaust'), L = lay(C); lv = Math.max(0, Math.min(2, lv | 0));
if (L.rear) rear(P, L, lv); else front(P, L, lv);
return side > 0 && !L.rear ? mirrored(P) : P;
}

