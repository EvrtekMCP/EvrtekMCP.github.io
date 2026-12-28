
import { Part, PGeo, lerp, sub, add3, unit, cross } from './kit.js?v=1.5.2-t1';
import { bayOf, familyOf, induceOf } from './bayplace.js?v=1.5.2-t1';
const PI = Math.PI, TAU = PI * 2, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], BACK = [0, 0, -1];
export const range = (n, f) => Array.from({ length: n }, (_, k) => f(k));
export const CAST = 1.75, RUST = [0.5, 0.58, 0.68];
const dotp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mul = (c, k) => (Array.isArray(c) ? c.map((v) => v * k) : c * k);
export const flat = (x0 = 0, y0 = 0) => (a, r, z) => [x0 + a, y0 + r, z];
export const lean = (th, x0 = 0, y0 = 0) => { const c = Math.cos(th), s = Math.sin(th); return (a, r, z) => [x0 + r * s + a * c, y0 + r * c - a * s, z]; };
export const along = (o, d, up = Y) => { const t = unit(d), w = unit(cross(up, t)), u = cross(t, w); return (a, r, z) => [0, 1, 2].map((j) => o[j] + t[j] * z + w[j] * a + u[j] * r); };
export function rrect(w, h, r = 0, a0 = 0, r0 = 0, n = 3) {
if (r <= 0) return [[a0 + w / 2, r0 - h / 2], [a0 + w / 2, r0 + h / 2], [a0 - w / 2, r0 + h / 2], [a0 - w / 2, r0 - h / 2]];
const o = []; for (const [sx, sy, q] of [[1, -1, -1], [1, 1, 0], [-1, 1, 1], [-1, -1, 2]]) for (let k = 0; k <= n; k++) { const g = (q + k / n) * PI / 2; o.push([a0 + sx * (w / 2 - r) + Math.cos(g) * r, r0 + sy * (h / 2 - r) + Math.sin(g) * r]); }
return o;
}
export const oval = (ra, rr, n = 16, a0 = 0, r0 = 0) => range(n, (k) => [a0 + Math.cos(k / n * TAU) * ra, r0 + Math.sin(k / n * TAU) * rr]);
export function skin(G, rows, col = 1) {
const k = Math.max(0, (rows.length >> 1) - 1), A = rows[k], Bq = rows[k + 1], m = A.length - 1, ctr = [0, 1, 2].map((j) => A.slice(0, m).reduce((s, p) => s + p[j], 0) / m);
let f = false; for (let i = 0; i < m; i++) { const nr = cross(sub(A[i + 1], A[i]), sub(Bq[i], A[i])); if (Math.hypot(...nr) < 1e-12) continue; f = dotp(nr, sub(add3(A[i], sub(A[i + 1], A[i]), 0.5), ctr)) < 0; break; }
return G.grid(rows, f, typeof col === 'function' ? col : () => col);
}
const lid = (G, ctr, per, ref, col) => { const c = Array.isArray(col) || typeof col === 'number' ? col : 1; let f = false; for (let k = 0; k < per.length - 1; k++) { const nr = cross(sub(per[k], ctr), sub(per[k + 1], ctr)); if (Math.hypot(...nr) < 1e-12) continue; f = dotp(nr, ref) < 0; break; } G.fan(ctr, per, f, c); };
export function loft(G, M, sec, z0, z1, { n = 1, col = 1, bev = 0.003, ends = true } = {}) {
const S = typeof sec === 'function' ? sec : () => sec, cf = typeof col === 'function' ? col : () => col;
const ring = (t, ins) => { const q = S(t), m = q.length; let ca = 0, cr = 0; for (const p of q) { ca += p[0] / m; cr += p[1] / m; } const z = lerp(z0, z1, t);
const row = q.map(([a, r]) => { const d = Math.hypot(a - ca, r - cr) || 1, k = Math.min(0.5, ins / d); return M(lerp(a, ca, k), lerp(r, cr, k), z); }); row.push(row[0]); row.ctr = M(ca, cr, z); return row; };
const e = bev ? Math.min(0.3, bev / Math.abs(z1 - z0)) : 0, rows = bev ? [ring(0, bev)] : [];
for (let k = 0; k <= n; k++) rows.push(ring(lerp(e, 1 - e, k / n), 0)); if (bev) rows.push(ring(1, bev));
skin(G, rows, cf);
if (ends) { const a = rows[0], b = rows[rows.length - 1], d = sub(b.ctr, a.ctr); lid(G, a.ctr, a.slice(0, -1), mul(d, -1), cf(0, 0)); lid(G, b.ctr, b.slice(0, -1), d, cf(rows.length - 1, 0)); }
}
export function beltOn(G, pul, z, w, { th = 0.005, col = 1, cogs = false, M = (x, y, q) => [x, y, q] } = {}) {
const pts = []; for (const [x, y, r] of pul) for (let k = 0; k < 32; k++) { const g = k / 32 * TAU; pts.push([x + Math.cos(g) * r, y + Math.sin(g) * r]); }
pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
for (const p of pts.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
const H = [...lo.slice(0, -1), ...up.slice(0, -1)], path = [];
H.forEach((p, i) => { const q = H[(i + 1) % H.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(d / (cogs ? 0.011 : 0.022))); for (let k = 0; k < m; k++) path.push([lerp(p[0], q[0], k / m), lerp(p[1], q[1], k / m)]); });
const N = path.length, rows = [];
for (let i = 0; i <= N; i++) { const p = path[i % N], a = path[(i + N - 1) % N], q = path[(i + 1) % N], t = unit([q[0] - a[0], q[1] - a[1], 0]), nx = t[1], ny = -t[0];
rows.push([M(p[0], p[1], z), M(p[0], p[1], z + w), M(p[0] + nx * th, p[1] + ny * th, z + w), M(p[0] + nx * th, p[1] + ny * th, z), M(p[0], p[1], z)]); }
const st = G.step; G.step = [cogs ? 2 : 3, 2]; skin(G, rows, (k) => (cogs && k % 2 ? mul(col, 0.55) : col)); G.step = st;
}
export function pulley(G, c, ax, r, w, { col = 1, hub = 0.4, seg = 24 } = {}) {
const st = G.step; G.step = [1, Math.max(2, Math.round(seg / 8))];
G.lathe(c, ax, [[r * hub, -0.004], [r + 0.006, -0.002], [r + 0.006, 0.002], [r, 0.004], [r, w - 0.004], [r + 0.006, w - 0.002], [r + 0.006, w + 0.002], [r * 0.82, w + 0.004], [r * 0.78, w - 0.004], [r * hub, w - 0.006], [r * hub, w + 0.006], [r * hub * 0.5, w + 0.008]], { seg, col: (k) => mul(col, [0.7, 1, 1, 0.6, 0.6, 1, 1, 0.9, 0.6, 0.6, 0.9, 1][k]) }); G.step = st;
}
export const hose = (G, pts, r, { col = 1, seg = 7, smooth = 12, step = [3, 3], caps = true } = {}) => { const st = G.step; G.step = step; G.tube(pts, r, { seg, smooth, col, caps }); G.step = st; };
export function braided(P, pts, r = 0.0065, fit = 'cyan') {
hose(P.of('steel'), pts, r, { seg: 8, smooth: 14, step: [9, 9], col: (k, m) => ((k + m) & 1 ? 1.05 : 0.6) });
for (const [a, b] of [[pts[0], pts[1]], [pts[pts.length - 1], pts[pts.length - 2]]]) { const G = P.of(fit); G.step = [9, 9]; G.lathe(a, unit(sub(b, a)), [[r * 1.1, -0.004], [r * 1.8, -0.002], [r * 1.8, 0.014], [r * 1.25, 0.016], [r * 1.25, 0.024]], { seg: 6, caps: false, col: (k) => [0.7, 1, 1, 0.8, 0.8][k] }); }
}
export function roomOf(C, len, x = 0.16, k = 1) { const b = bayOf(C); let y = 9; for (let t = 0; t <= 1.001; t += 0.125) for (const q of [0, x]) y = Math.min(y, b.top(b.at[2] + b.dir * len * k * t, q * k)); return (y - b.at[1] - 0.012) / k; }
export const inCar = (C, p, k = 1) => { const b = bayOf(C); return [b.at[0] + b.dir * p[0] * k, b.at[1] + p[1] * k, b.at[2] + b.dir * p[2] * k]; };
export function stand(P, C, s = 1) { const b = bayOf(C), d = b.dir * s, [ax, ay, az] = b.at; for (const g of Object.values(P.g)) for (let k = 0; k < g.p.length; k += 3) { g.p[k] = ax + d * g.p[k]; g.p[k + 1] = ay + s * g.p[k + 1]; g.p[k + 2] = az + d * g.p[k + 2]; } return P; }
export const showing = (C, what) => C.show === what;
export const blown = (C) => showing(C, 'induction') || (C.have && C.have.induction >= 1) || !!induceOf(C).factory;
const ORANGE = [2.7, 1.08, 0.66], BLUE = [0.95, 1.5, 2.5];
export const ALU = [3.0, 3.05, 3.2];
const KINDS = {
'Old V8': { id: 'old', k: 1.08, n: 4, th: PI / 4, L: 0.56, D: 0.222, hw: 0.08, hh: 0.082, ch: 0.05, pitch: 0.112, cover: 'pressed', top: 'carb', blk: ['plastic', ORANGE], hd: ['plastic', ORANGE], cv: ['plastic', 0.75], man: ['plastic', mul(ORANGE, 0.92)], drum: 0.178 },
'Big-block V8': { id: 'big', k: 1.1, n: 4, th: PI / 4, L: 0.66, D: 0.25, hw: 0.097, hh: 0.094, ch: 0.066, pitch: 0.132, cover: 'finned', top: 'carb', blk: ['plastic', BLUE], hd: ['plastic', BLUE], cv: ['plastic', mul(ALU, 0.8)], man: ['plastic', mul(BLUE, 0.92)], drum: 0.21 },
V8: { id: 'new', k: 1.1, n: 4, th: PI / 4, L: 0.53, D: 0.222, hw: 0.086, hh: 0.086, ch: 0.056, pitch: 0.104, cover: 'ribbed', top: 'spine', blk: ['plastic', mul(ALU, 0.8)], hd: ['plastic', mul(ALU, 0.95)], cv: ['plastic', 0.8], man: ['plastic', 0.9] },
V6: { id: 'v6', k: 1.04, n: 3, th: PI / 6, L: 0.43, D: 0.226, hw: 0.092, hh: 0.092, ch: 0.054, pitch: 0.112, cover: 'cams', top: 'box', blk: ['plastic', mul(ALU, 0.78)], hd: ['plastic', mul(ALU, 0.93)], cv: ['plastic', 0.8], man: ['plastic', 0.9] },
};
export const kindOf = (C) => (familyOf(C) === 'v6' ? KINDS.V6 : KINDS[C.car.engine] || KINDS.V8);
function lay(C, K = kindOf(C)) {
const { n, th, L, D, hw, hh, ch, pitch } = K, c = Math.cos(th), s = Math.sin(th), rH = D + hh, rC = rH + ch, cw = hw * 0.84;
const yv = (0.03 + hw * c) / s * c + hw * s, yf = rH * c + hw * s + 0.004, xf = rH * s - hw * c, room = roomOf(C, L + 0.1, 0.16, K.k);
return { K, n, th, L, D, hw, hh, ch, pitch, c, s, rH, rC, cw, yv, yf, xf, room, B: lean(th), F: flat(), zc: (i) => L / 2 + (i - (n - 1) / 2) * pitch, B2: (a, r) => [r * s + a * c, r * c - a * s], zB: L + 0.074,
port: [hw, D + hh * 0.42], yx: -0.045, xx: (D + hh * 0.42) * s + hw * c + 0.06 };
}
export function seatOf(C) { const E = lay(C); return { k: E.K.k, y: E.yf + 0.014 - SUNK, z0: E.zc(0) - 0.05, z1: E.zc(E.n - 1) + 0.05, w: E.xf * 0.82, room: E.room, zB: E.zB, L: E.L, rc: 0.072, big: E.K.id === 'big' }; }
const SUNK = 0.034;
function vee(C, lv, K) {
const P = new Part('engine'), E = lay(C, K), { n, th, L, D, hw, hh, ch, pitch, c, s, rH, rC, cw, yv, yf, xf, room, B, F, zc, B2, zB } = E, N = Math.round(L / 0.045), hot = lv >= 2, full = lv >= 3;
const bolts = full ? 'violet' : 'steel', cvf = full ? ['chrome', 1] : hot ? ['stripe', 1] : K.cv, bare = blown(C) && K.top !== 'box', fed = blown(C);
let G;
{ const h = [[0.118, -0.078], [0.134, -0.012], B2(hw, D * 0.5), B2(hw, D), B2(-hw, D), [0.03, yv]], sec = [...h, ...h.slice().reverse().map(([x, y]) => [-x, y])];
G = P.of(K.blk[0]); G.step = [1, 1]; loft(G, F, sec, 0.014, L, { n: N, col: (k, m) => mul(K.blk[1], [0.78, 0.9, 1, 1, 0.85, 0.6, 0.6, 0.85, 1, 1, 0.9, 0.78, 0.78][m]) });
G = P.of('plastic'); G.step = [1, 3]; G.lathe([0, 0, 0], Z, [[0.03, 0], [0.19, 0], [0.19, 0.016], [0.1, 0.018]], { seg: 30, col: (k) => CAST * [0.5, 0.62, 0.7, 0.6][k] });
G = P.of('steel'); for (let k = 0; k < 10; k++) { const g = (k + 0.5) / 10 * TAU; if (Math.abs(Math.sin(g)) < 0.3 && Math.cos(g) < 0) continue; G.bolt([Math.cos(g) * 0.172, Math.sin(g) * 0.172, 0.016], Z, 0.007, 0.6); } }
{ const dp = (t) => lerp(-0.215, -0.14, Math.min(1, Math.max(0, (t - 0.42) / 0.16))), cast = K.id === 'new' || K.id === 'v6';
G = P.of('plastic'); G.step = [1, 1]; loft(G, F, (t) => { const y = dp(t); return [[0.122, -0.074], [0.122, -0.088], [0.1, y + 0.012], [0.086, y], [-0.086, y], [-0.1, y + 0.012], [-0.122, -0.088], [-0.122, -0.074]]; }, 0.03, L - 0.01, { n: N, col: (k, m) => (cast ? 2.3 : 0.62) * (m > 1 && m < 6 ? 0.8 : 1) * (cast && k % 2 ? 0.8 : 1) });
P.of('steel').bolt([0.1, -0.2, 0.12], unit([1, -0.5, 0]), 0.009, 0.7); }
const plug = (i) => [hw + 0.002, D + hh * 0.8, zc(i) + pitch * 0.36], on = [c, -s, 0], upB = [s, c, 0];
P.both(() => {
G = P.of(K.hd[0]); G.step = [1, 1]; loft(G, B, rrect(2 * hw + 0.008, hh, 0.007, 0.002, D + hh / 2, 2), 0.02, L - 0.006, { n: N, col: (k, m) => mul(K.hd[1], m > 2 && m < 6 ? 1 : 0.86) });
for (let i = 0; i < n; i++) { loft(G, B, rrect(0.014, 0.046, 0.004, hw + 0.011, E.port[1], 1), zc(i) - 0.027, zc(i) + 0.027, { col: mul(K.hd[1], 0.8), bev: 0.002 });
const p = B(...plug(i)), w = P.of('alu'); w.step = [9, 9]; w.lathe(p, on, [[0.0085, 0], [0.0085, 0.01], [0.0055, 0.012], [0.0055, 0.03]], { seg: 6, caps: false, col: (k) => (k < 2 ? 0.6 : 1.1) }); }
const [cf, cc] = cvf; G = P.of(cf); G.step = [1, 1];
const z0 = 0.026, z1 = L - 0.012, lip = () => loft(P.of(cf), B, rrect(2 * cw + 0.014, 0.007, 0.002, 0, rH + 0.0035, 1), z0 - 0.004, z1 + 0.004, { n: N, col: mul(cc, 0.8), bev: 0.002 });
if (K.cover === 'pressed') { loft(G, B, [[-cw, rH], [cw, rH], [cw, rH + ch * 0.5], [cw - 0.012, rH + ch * 0.88], [cw - 0.03, rH + ch], [-cw + 0.03, rH + ch], [-cw + 0.012, rH + ch * 0.88], [-cw, rH + ch * 0.5]], z0, z1, { n: N, col: (k, m) => mul(cc, m > 2 && m < 6 ? 1.15 : 0.9), bev: 0.012 }); lip();
loft(G, B, rrect(0.05, 0.007, 0.003, 0, rH + ch + 0.002, 1), z0 + 0.05, z1 - 0.05, { n: N - 2, col: mul(cc, 1.25), bev: 0.006 }); }
else if (K.cover === 'finned') { loft(G, B, [[-cw, rH], [cw, rH], [cw, rH + ch * 0.78], [cw - 0.014, rH + ch * 0.9], [-cw + 0.014, rH + ch * 0.9], [-cw, rH + ch * 0.78]], z0, z1, { n: N, col: mul(cc, 0.9), bev: 0.008 }); lip();
G.step = [2, 1]; for (let k = 0; k < 6; k++) loft(G, B, rrect(0.0075, 0.016, 0.002, lerp(-cw + 0.022, cw - 0.022, k / 5), rH + ch * 0.9 + 0.006, 1), z0 + 0.016, z1 - 0.016, { n: N, col: mul(cc, 1.3), bev: 0.007 }); }
else if (K.cover === 'ribbed') { loft(G, B, rrect(2 * cw, ch, 0.014, 0, rH + ch / 2, 2), z0, z1, { n: N, col: mul(cc, 0.95), bev: 0.01 }); lip();
G.step = [9, 1]; for (let k = 0; k < n * 2 - 1; k++) { const z = lerp(zc(0) - pitch * 0.25, zc(n - 1) + pitch * 0.25, k / (n * 2 - 2)); loft(G, B, rrect(2 * cw - 0.03, 0.006, 0.002, 0, rH + ch + 0.002, 1), z - 0.011, z + 0.011, { col: mul(cc, 1.3), bev: 0.003 }); } }
else {
const hump = (a) => range(7, (k) => { const g = PI - k / 6 * PI; return [a + Math.cos(g) * cw * 0.5, rH + ch * 0.45 + Math.sin(g) * ch * 0.55]; });
loft(G, B, [[-cw, rH], ...hump(-cw * 0.5), ...hump(cw * 0.5), [cw, rH]], z0, z1, { n: N, col: (k, m) => mul(cc, [3, 4, 5, 10, 11, 12].includes(m) ? 1.2 : 0.85), bev: 0.01 }); lip(); }
G = P.of(bolts); for (let i = 0; i <= n; i++) for (const a of [-cw - 0.001, cw + 0.001]) { if (K.cover === 'cams' && i % 2) continue; G.bolt(B(a * 0.96, rH + 0.007, lerp(z0 + 0.02, z1 - 0.02, i / n)), upB, 0.0058, full ? 1 : 0.7); }
const [pa, pr] = E.port, end = [E.xx, E.yx, L * 0.2], fl = [end[0], end[1] - 0.03, end[2]];
if (!hot) { const a = pa + 0.062, r = pr - 0.012; G = P.of('rust'); G.step = [2, 2];
for (let i = 0; i < n; i++) G.tube([B(pa + 0.012, pr, zc(i)), B(a - 0.02, r, zc(i)), B(a, r - 0.008, zc(i) - 0.02)], 0.024, { seg: 8, smooth: 5, caps: false, col: (k) => mul(RUST, 0.9 + 0.1 * (k % 2)) });
G.tube([B(a, r, zc(n - 1) + 0.03), B(a, r, zc(1)), B(a, r - 0.004, zc(0) + 0.01), [end[0] + 0.004, end[1] + 0.06, end[2] + 0.03], end, fl], (t) => lerp(0.029, 0.034, t), { seg: 10, smooth: 16, col: (k) => mul(RUST, 0.82 + 0.18 * Math.sin(k * 1.7) ** 2) });
G.step = [9, 3]; G.lathe(fl, [0, -1, 0], [[0.034, -0.004], [0.052, -0.004], [0.052, 0.008], [0.034, 0.008]], { seg: 12, col: mul(RUST, 0.8) }); }
else { G = P.of(full ? 'gold' : 'steel');
for (let i = 0; i < n; i++) { const o = [[0.016, 0.016], [-0.016, 0.016], [0.016, -0.016], [-0.016, -0.016]][i % 4], z = zc(i), q = [end[0] + o[0], end[1] + 0.06 + (i % 2) * 0.012, end[2] + 0.1 + o[1] + 0.016];
hose(G, [B(pa + 0.012, pr, z), B(pa + 0.06, pr + 0.004, z), B(pa + 0.105 + (i % 2) * 0.014, pr - 0.05, lerp(z, q[2], 0.35)), [q[0] + 0.012, q[1] + 0.05, lerp(z, q[2], 0.8)], q, [end[0] + o[0] * 0.9, end[1] + 0.04, end[2] + 0.06 + o[1] * 0.9 + 0.016]], 0.0195, { seg: 8, smooth: 18, step: [full ? 1 : 3, 4], caps: false, col: (k) => (full ? (k % 2 ? 1 : 0.62) : 0.8 + 0.2 * Math.min(1, k / 5)) }); }
G.step = [1, 3]; G.lathe([end[0], end[1] + 0.045, end[2] + 0.076], unit([0, -0.045, -0.076]), [[0.044, 0], [0.046, 0.02], [0.034, 0.07], [0.034, 0.09]], { seg: 12, col: full ? 0.8 : 0.9 });
G = P.of('steel'); G.step = [9, 3]; G.lathe([end[0], end[1] - 0.03, end[2] - 0.001], BACK, [[0.034, -0.004], [0.05, -0.004], [0.05, 0.006], [0.034, 0.006]], { seg: 12, col: 0.7 });
G = P.of('steel'); for (let i = 0; i < n; i++) loft(G, B, rrect(0.008, 0.05, 0.003, pa + 0.022, pr, 1), zc(i) - 0.03, zc(i) + 0.03, { col: 0.75, bev: 0.002 }); }
});
{ const tc = ['plastic', mul(ALU, 0.85)], h = [[0.105, -0.078], [0.128, 0.0], [0.09, 0.12], [0.05, 0.17]], sec = [...h, ...h.slice().reverse().map(([x, y]) => [-x, y])];
G = P.of(tc[0]); G.step = [1, 1]; loft(G, F, sec, L, L + 0.03, { col: tc[1], bev: 0.006 });
G = P.of('steel'); for (const [x, y] of [[0.11, -0.02], [-0.11, -0.02], [0.082, 0.1], [-0.082, 0.1], [0.09, -0.066], [-0.09, -0.066]]) G.bolt([x, y, L + 0.03], Z, 0.006, 0.6);
const yp = 0.118, ya = Math.min(D * c + 0.05, 0.2), xa = xf + 0.05, rc = 0.072;
G = P.of('plastic'); G.step = [1, 3]; G.lathe([0, yp, L + 0.03], Z, [[0.062, 0], [0.058, 0.014], [0.036, 0.022], [0.03, 0.044]], { seg: 16, caps: false, col: mul(ALU, 0.8) });
hose(P.of('rubber'), [[0.03, yp + 0.03, L + 0.036], [0.05, yp + 0.085, L + 0.05], [0.06, yp + 0.1, L + 0.13]], 0.021, { seg: 8, smooth: 8, col: 1.5 });
G = P.of('steel'); G.step = [1, 3]; G.lathe([0, 0, L + 0.03], Z, [[0.03, 0], [0.085, 0.004], [0.09, 0.008], [0.09, 0.03], [0.085, 0.034], [0.05, 0.036]], { seg: 28, caps: false, col: (k) => [0.5, 0.45, 0.6, 0.6, 0.45, 0.5][k] });
const pf = lv >= 1 ? 'alu' : 'steel', pc = lv >= 1 ? 1 : 0.62; pulley(P.of(pf), [0, 0, zB - 0.012], Z, rc, 0.024, { col: pc, seg: 28 }); pulley(P.of(pf), [0, yp, zB - 0.012], Z, 0.058, 0.024, { col: pc });
G = P.of('satin'); G.step = [1, 3]; G.lathe([xa, ya, L - 0.07], Z, [[0.02, 0], [0.05, 0.004], [0.057, 0.014], [0.057, 0.036], [0.06, 0.038], [0.06, 0.062], [0.057, 0.064], [0.057, 0.086], [0.05, 0.096], [0.022, 0.1], [0.018, zB - 0.012 - (L - 0.07)]], { seg: 18, col: (k, m) => (k > 1 && k < 9 && m % 2 ? 0.3 : 0.62) });
pulley(P.of(pf), [xa, ya, zB - 0.012], Z, 0.032, 0.024, { col: pc, seg: 16 });
G = P.of('plastic'); G.step = [9, 9]; loft(G, along([xa - 0.01, ya - 0.062, L - 0.02], [-xa + 0.08, -0.06, 0], Z), rrect(0.03, 0.012, 0.003, 0, 0, 1), 0, Math.hypot(xa - 0.09, 0.06), { col: CAST * 0.8 }); P.of('steel').bolt([xa - 0.012, ya - 0.064, L - 0.004], Z, 0.007, 0.7);
G = P.of('rubber'); beltOn(G, [[0, 0, rc], [0, yp, 0.058], [xa, ya, 0.032]], zB - 0.008, 0.016, { col: 1.5 }); }
G = P.of(lv >= 1 ? 'blue' : 'bare'); G.step = [2, 3]; G.lathe([0.118, -0.03, L * 0.72], unit([1, -0.25, 0]), [[0.034, 0], [0.038, 0.004], [0.038, 0.07], [0.03, 0.08], [0.012, 0.082]], { seg: 14, col: lv >= 1 ? 0.9 : 1.25 });
G = P.of('plastic'); G.step = [2, 3]; G.lathe([-0.17, -0.11, 0.016], Z, [[0.036, 0], [0.036, 0.11], [0.03, 0.116], [0.03, 0.15], [0.02, 0.155]], { seg: 14, col: CAST * 0.8 }); G.lathe([-0.17, -0.058, 0.03], Z, [[0.02, 0], [0.02, 0.085]], { seg: 10, col: CAST * 0.7 });
hose(P.of('steel'), [[-0.128, -0.02, L * 0.6], [-0.2, 0.06, L * 0.62], [-(xf + hw * 1.9), rC * c * 0.86, L * 0.63]], 0.004, { seg: 5, smooth: 8, step: [9, 9], col: 0.8 });
{ const t = [-(xf + hw * 1.9), rC * c * 0.86, L * 0.63]; G = P.of('gold'); G.step = [9, 9]; G.lathe(t, unit([-0.5, 0.8, 0]), [[0.004, 0], [0.011, 0.004], [0.011, 0.01], [0.004, 0.014]], { seg: 8 }); }
{ const o = B(K.cover === 'cams' ? cw * 0.5 : 0, rC + (K.cover === 'finned' ? -ch * 0.1 : 0), zc(n - 1) + (K.cover === 'ribbed' ? pitch * 0.25 : 0.01)); G = P.of(full ? 'violet' : lv ? 'alu' : 'plastic'); G.step = [9, 3]; G.lathe(o, upB, [[0.02, -0.006], [0.02, 0.012], [0.024, 0.014], [0.024, 0.024], [0.018, 0.028], [0.006, 0.028]], { seg: 12, col: lv ? 1 : 1.3 }); }
const lean_ = K.top === 'carb' && !bare && !full, mf = hot ? ['satin', 0.95] : K.id === 'new' || K.id === 'v6' ? ['plastic', mul(ALU, 0.7)] : K.man, mz0 = zc(0) - 0.062, mz1 = zc(n - 1) + 0.058;
G = P.of(mf[0]); G.step = [1, 1];
loft(G, F, (t) => { const u = lean_ ? 0.034 * Math.exp(-(((t - 0.5) / 0.2) ** 2)) : 0, d = bare ? SUNK : 0, w = xf * 0.86 - d * 0.5; return [[0.04, yv + 0.012], [w, yf - 0.03 - d], [w, yf - d], [bare ? w - 0.012 : 0.07, yf + 0.012 + u - d], [bare ? -w + 0.012 : -0.07, yf + 0.012 + u - d], [-w, yf - d], [-w, yf - 0.03 - d], [-0.04, yv + 0.012]]; }, mz0, mz1, { n: N, col: (k, m) => mul(mf[1], m > 1 && m < 6 ? 1.05 : 0.8), bev: 0.006 });
G = P.of('steel'); for (let i = 0; i < n; i++) for (const x of [-1, 1]) G.bolt([x * (xf * 0.78 - (bare ? SUNK * 0.4 : 0)), yf + 0.002 - (bare ? SUNK : 0), zc(i) + pitch * 0.5 * (i < n - 1 ? 1 : -1.9)], Y, 0.0055, 0.7);
{
const cap = K.top === 'carb', lf = lv >= 1 ? 'stitch' : 'rubber', lc = lv >= 1 ? 1 : 1.7, yc = yf + 0.075, zs = cap ? 0.045 : 0.05;
if (cap) { G = P.of('satin'); G.step = [2, 3]; G.lathe([0, yv, zs], Y, [[0.022, 0], [0.022, yc - yv - 0.03], [0.036, yc - yv - 0.024], [0.036, yc - yv - 0.012]], { seg: 12, caps: false, col: 0.6 });
G = P.of(full ? 'violet' : 'plastic'); G.step = [1, 2]; G.lathe([0, yc - 0.012, zs], Y, [[0.039, 0], [0.039, 0.016], [0.03, 0.03], [0.012, 0.034]], { seg: 16, col: full ? 0.9 : [2.3, 1.3, 1.0] }); }
P.both(() => {
if (!cap) { G = P.of('plastic'); G.step = [9, 9]; G.block(0.075, 0.03, 0.062, B(0, rC + 0.013, zs + 0.012), { rz: -th, e: 0.004, col: 1.5 }); G.block(0.05, 0.012, 0.03, B(0, rC + 0.034, zs + 0.012), { rz: -th, e: 0.003, col: 0.9 }); }
const L0 = P.of(lf);
for (let i = 0; i < n; i++) { const a = cw * 0.62 - i * 0.014, zp = zc(i) + pitch * 0.36, pg = plug(i), g = (i - (n - 1) / 2) * 0.5;
const from = cap ? [[Math.cos(g) * 0.026, yc + 0.014, zs + Math.sin(g) * 0.026 + 0.004], [Math.cos(g) * 0.04, yc + 0.035, zs + 0.02 + i * 0.006], B(a - 0.03, rC + 0.02, zs + 0.06 + i * 0.008)] : [B(a * 0.8, rC + 0.024, zs + 0.044), B(a, rC + 0.03, zs + 0.075)];
hose(L0, [...from, B(a, rC + 0.014, Math.max(zs + 0.1, zp - 0.05)), B(Math.min(cw - 0.004, a + 0.02), rC + 0.012, zp - 0.012), B(cw + 0.016, rH + ch * 0.55, zp), B(pg[0] + 0.05, pg[1] + 0.012, zp), B(pg[0] + 0.03, pg[1], zp)], 0.0046, { seg: 6, smooth: 18, step: [4, 3], col: lc, caps: false });
L0.step = [9, 9]; L0.lathe(B(...pg), on, [[0.0095, 0.012], [0.0095, 0.036], [0.006, 0.04]], { seg: 6, caps: false, col: mul(lc, 0.85) }); }
});
}
if (hot) {
P.both(() => { G = P.of('alu'); G.step = [9, 1]; loft(G, F, rrect(0.02, 0.02, 0.004, xf * 0.86 + 0.004, yf + 0.024, 1), zc(0) - 0.05, zc(n - 1) + 0.05, { n: n * 2, col: 1 });
G = P.of('steel'); for (let i = 0; i < n; i++) { G.step = [9, 9]; G.lathe([xf * 0.86 + 0.004, yf + 0.014, zc(i)], [0.35, -1, 0], [[0.007, 0], [0.007, 0.03]], { seg: 6, caps: false, col: 0.7 }); }
G = P.of('cyan'); G.step = [9, 9]; G.lathe([xf * 0.86 + 0.004, yf + 0.024, zc(n - 1) + 0.05], Z, [[0.008, 0], [0.012, 0.002], [0.012, 0.014], [0.008, 0.016]], { seg: 6 }); });
braided(P, [[xf * 0.86 + 0.004, yf + 0.024, zc(0) - 0.056], [xf * 0.5, yf + 0.03, zc(0) - 0.095], [-xf * 0.5, yf + 0.03, zc(0) - 0.095], [-xf * 0.86 - 0.004, yf + 0.024, zc(0) - 0.056]], 0.006); }
if (!bare) hat(P, C, lv, E);
if (full) tank(P, E, [-(E.xx + 0.012), 0.02, L + 0.02]);
return P;
}
export function tank(P, E, at, pump = [-0.1, -0.105, E.L + 0.05], tall = 0.3) {
const [x, y, z] = at, h = Math.min(tall, E.room - y - 0.04); let G = P.of('alu'); G.step = [2, 3];
G.lathe(at, Y, [[0.02, -0.012], [0.05, -0.006], [0.056, 0.006], [0.056, h - 0.02], [0.05, h - 0.006], [0.03, h], [0.03, h + 0.012]], { seg: 18, col: (k) => [0.7, 0.85, 1, 1, 0.9, 0.8, 0.8][k] });
G = P.of('violet'); G.step = [9, 3]; G.lathe([x, y + h + 0.012, z], Y, [[0.034, 0], [0.034, 0.014], [0.026, 0.018], [0.008, 0.018]], { seg: 12 });
for (const t of [0.25, 0.75]) G.lathe([x, y + h * t, z], Y, [[0.0575, -0.008], [0.0585, -0.006], [0.0585, 0.006], [0.0575, 0.008]], { seg: 18, caps: false });
G = P.of('satin'); G.step = [9, 9]; for (const t of [0.25, 0.75]) loft(G, along([x + 0.05, y + h * t, z - 0.01], [0.6, 0, -1], Y), rrect(0.012, 0.022, 0.003, 0, 0, 1), 0, 0.07, { col: 0.7 });
G = P.of('alu'); G.step = [9, 9]; G.block(0.05, 0.05, 0.07, pump, { e: 0.005, col: 0.9 }); pulley(P.of('alu'), [pump[0], pump[1], E.zB + 0.012], Z, 0.026, 0.014, { seg: 14 }); G.lathe([pump[0], pump[1], pump[2] + 0.03], Z, [[0.012, 0], [0.012, E.zB - pump[2] - 0.02]], { seg: 8, caps: false, col: 0.7 });
beltOn(P.of('rubber'), [[0, 0, 0.05], [pump[0], pump[1], 0.026]], E.zB + 0.014, 0.012, { col: 1.6, cogs: true });
braided(P, [[pump[0] - 0.026, pump[1] + 0.01, pump[2]], [x + 0.04, pump[1] + 0.02, pump[2] + 0.01], [x + 0.02, y - 0.05, z + 0.02], [x + 0.012, y - 0.012, z]], 0.0075, 'violet');
braided(P, [[pump[0] - 0.026, pump[1] - 0.012, pump[2] - 0.02], [x - 0.05, pump[1], z - 0.02], [x - 0.075, y + h * 0.5, z - 0.01], [x - 0.056, y + h - 0.04, z]], 0.0075, 'violet');
}
export function hat(P, C, lv, E = lay(C)) {
const { K, n, L, xf, yf, room, zc, pitch, hw, D, hh, B, F, th } = E, hot = lv >= 2, full = lv >= 3, mid = L / 2; let G;
if (full && !blown(C)) {
const x = Math.min(xf * 0.62, 0.085), yb = yf + 0.012, top = Math.min(yb + 0.17, room), hb = (top - yb) * 0.42;
P.both(() => { for (let i = 0; i < n; i++) { const o = [x, yb, zc(i)], ax = unit([0.12, 1, 0]);
G = P.of('alu'); G.step = [1, 3]; G.lathe(o, ax, [[0.034, -0.004], [0.034, 0.008], [0.027, 0.012], [0.027, hb]], { seg: 14, caps: false, col: (k) => [0.7, 0.9, 0.8, 1][k] });
G = P.of('chrome'); G.step = [1, 3]; G.lathe(o, ax, [[0.027, hb], [0.0275, hb + (top - yb - hb) * 0.5], [0.031, top - yb - 0.02], [0.039, top - yb - 0.004], [0.043, top - yb], [0.041, top - yb + 0.002], [0.03, top - yb - 0.012], [0.024, hb + 0.01]], { seg: 14, caps: false, col: (k) => (k > 5 ? 0.35 : 1) }); }
G = P.of('steel'); G.step = [9, 9]; G.lathe([x + 0.042, yb + hb * 0.6, zc(0) - 0.03], Z, [[0.004, 0], [0.004, zc(n - 1) - zc(0) + 0.06]], { seg: 6, col: 0.9 }); });
return; }
if (K.top === 'carb') {
const yp = yf + 0.046, hc = 0.062, yt = Math.min(yp + hc + 0.085, room), yc = Math.min(yp + hc, yt - 0.045), R = K.drum, cf = hot ? 'alu' : 'satin', cc = hot ? 1 : 0.7;
G = P.of(cf); G.step = [9, 9]; G.block(0.13, 0.014, 0.15, [0, yp + 0.007, mid], { e: 0.003, col: cc * 0.8 }); G.block(0.105, yc - yp - 0.014, 0.1, [0, (yp + 0.014 + yc) / 2, mid], { e: 0.006, col: cc });
G = P.of('brass'); for (const q of [-1, 1]) G.block(0.085, 0.034, 0.034, [0, yp + 0.036, mid + q * 0.066], { e: 0.006, col: 0.8 });
if (hot) { G = P.of('alu'); G.step = [9, 9]; loft(G, along([-0.066, yp + 0.036, mid - 0.075], Z), rrect(0.02, 0.02, 0.004, 0, 0, 1), 0, 0.15, { col: 1 }); braided(P, [[-0.066, yp + 0.036, mid + 0.079], [-0.09, yp + 0.02, mid + 0.14], [-0.13, yf - 0.02, L - 0.03], [-0.125, 0.08, L - 0.015]], 0.006); }
else hose(P.of('steel'), [[-0.045, yp + 0.036, mid + 0.066], [-0.075, yp + 0.03, mid + 0.09], [-0.12, yf - 0.02, L - 0.04], [-0.125, 0.08, L - 0.015]], 0.0045, { seg: 6, smooth: 12, step: [9, 9], col: 0.7 });
const h = yt - yc;
if (!lv) { G = P.of('plastic'); G.step = [1, 4]; G.lathe([0, yc, mid], Y, [[0.04, -0.004], [R - 0.012, 0], [R, 0.01], [R, h - 0.016], [R - 0.012, h - 0.006], [R * 0.42, h], [0.02, h + 0.002]], { seg: 32, col: (k) => [0.6, 0.75, 0.9, 1, 1.25, 1.1, 1.1][k] });
G.step = [1, 1]; loft(G, along([0, yc + h * 0.48, mid], [0.62, 0, 1], Y), (t) => rrect(lerp(0.13, 0.09, t), Math.min(0.05, h * 0.62), 0.012, 0, 0, 2), R * 0.8, R + 0.16, { n: 4, col: 0.95, bev: 0.006 }); }
else { G = P.of('chrome'); G.step = [1, 4]; G.lathe([0, yc, mid], Y, [[0.04, -0.004], [R, 0], [R, 0.008], [R - 0.014, 0.01]], { seg: 32, caps: false, col: 0.9 });
G.lathe([0, yc + h, mid], Y, [[R - 0.014, -0.012], [R, -0.01], [R + 0.002, -0.004], [R - 0.01, 0], [R * 0.5, 0.004], [0.02, 0.005]], { seg: 32, col: 1 });
G = P.of('alu'); G.step = [1, 2]; G.lathe([0, yc, mid], Y, [[R - 0.018, 0.01], [R - 0.018, h - 0.012]], { seg: 64, caps: false, col: (k, m) => (m % 2 ? 0.42 : 1.1) }); }
G = P.of(lv ? 'cyan' : 'steel'); G.step = [9, 9]; G.lathe([0, yc + h, mid], Y, [[0.006, 0], [0.006, 0.01], [0.016, 0.012], [0.016, 0.018], [0.004, 0.02]], { seg: 6, col: lv ? 1 : 0.7 });
return; }
const box = K.top === 'box', bil = full, pf = bil ? 'alu' : lv >= 1 && box ? 'satin' : 'plastic', pc = bil ? 1 : pf === 'satin' ? 1.0 : 1.0;
const ph = Math.min(box ? 0.078 : 0.07, room - yf - 0.03), yp = yf + 0.022 + ph / 2 + (box ? 0.012 : 0.02), pw = box ? xf * 0.74 : 0.062, z0 = zc(0) - 0.058, z1 = zc(n - 1) + 0.05;
G = P.of(pf); G.step = [1, 1]; loft(G, F, rrect(2 * pw, ph, Math.min(0.028, ph * 0.4), 0, yp, 3), z0, z1, { n: Math.round((z1 - z0) / 0.045), col: (k, m) => mul(pc, m > 3 && m < 12 ? 1.25 : 0.9), bev: 0.012 });
if (box) { G.step = [9, 1]; for (let i = 0; i < 5; i++) loft(G, F, rrect(0.012, 0.008, 0.002, lerp(-pw + 0.03, pw - 0.03, i / 4), yp + ph / 2 + 0.002, 1), z0 + 0.03, z1 - 0.03, { n: 6, col: mul(pc, 1.45), bev: 0.004 }); }
G = P.of(bil ? 'violet' : 'steel'); for (const z of [z0 + 0.02, (z0 + z1) / 2, z1 - 0.02]) for (const q of [-1, 1]) G.bolt([q * (pw - 0.012), yp + ph / 2, z], Y, 0.0058, bil ? 1 : 0.7);
P.both(() => { G = P.of(bil ? 'alu' : box ? 'satin' : pf); for (let i = 0; i < n; i++) { const z = zc(i), e = B(-hw - 0.002, D + hh * 0.66, z);
hose(G, box ? [[pw * 0.7, yp - ph * 0.3, z], [pw + 0.02, yp - ph * 0.5, z], [e[0] - 0.012, e[1] + 0.012, z], e] : [[0.02, yp + ph * 0.2, z], [pw + 0.03, yp + ph * 0.42, z], [xf * 0.86, yp + 0.004, z], [e[0] - 0.006, e[1] + 0.03, z], e], box ? 0.021 : 0.0235, { seg: 8, smooth: 10, step: [2, 4], col: (k) => mul(bil ? 0.95 : box ? 0.62 : pc, 0.85 + 0.3 * Math.sin(Math.min(1, k / 8) * PI)) }); } });
const tz = z1 + 0.004; G = P.of('satin'); G.step = [1, 3]; G.lathe([0, yp, tz], Z, [[0.03, -0.01], [0.044, 0], [0.044, 0.04], [0.04, 0.044], [0.04, 0.052]], { seg: 16, col: 0.85 });
P.of('steel').bolt([0.046, yp, tz + 0.02], X, 0.008, 0.7);
if (blown(C)) { if (lv >= 1) { G = P.of('alu'); G.step = [1, 3]; G.lathe([0, yp, tz + 0.052], Z, [[0.04, 0], [0.043, 0.004], [0.043, 0.03], [0.04, 0.034]], { seg: 16, caps: false }); } return; }
const zq = L + 0.12, fx = 0.16, fy = Math.min(yp, 0.25);
if (!lv) { G = P.of('rubber'); G.step = [2, 4]; G.lathe([0, yp, tz + 0.05], Z, range(9, (i) => [0.043 * (i % 2 ? 1 : 0.86), i * 0.008]), { seg: 14, caps: false, col: 1.5 });
hose(G, [[0, yp, tz + 0.114], [0.01, yp, zq - 0.02], [0.07, fy + 0.01, zq + 0.05], [fx - 0.03, fy, zq + 0.07]], 0.038, { seg: 10, smooth: 10, step: [2, 3], col: 1.4 });
G = P.of('plastic'); G.step = [9, 9]; G.block(0.2, 0.1, 0.15, [fx + 0.03, fy, zq + 0.09], { e: 0.012, col: 1.1 }); G.block(0.204, 0.012, 0.154, [fx + 0.03, fy + 0.016, zq + 0.09], { e: 0.003, col: 1.5 });
G = P.of('satin'); for (const q of [-0.05, 0.09]) loft(G, along([fx + q, fy - 0.05, zq + 0.03], [0, -(fy - 0.08), -(zq + 0.03 - L - 0.02)], X), rrect(0.02, 0.006, 0, 0, 0), 0, Math.hypot(fy - 0.08, zq + 0.01 - L), { col: 0.55, bev: 0.001 });
return; }
G = P.of('alu'); hose(G, [[0, yp, tz + 0.05], [0, yp, zq - 0.03], [0.05, fy + 0.006, zq + 0.045], [fx - 0.02, fy, zq + 0.07]], 0.04, { seg: 12, smooth: 12, step: [3, 3], col: 1 });
G = P.of('blue'); G.step = [9, 3]; for (const p of [[0, yp, tz + 0.05], [fx - 0.045, fy, zq + 0.066]]) G.lathe(p, p[0] ? unit([1, 0, 0.1]) : Z, [[0.042, 0], [0.045, 0.002], [0.045, 0.034], [0.042, 0.036]], { seg: 14, caps: false });
const ax = unit([1, 0, 0.1]), fo = [fx - 0.012, fy, zq + 0.07];
G = P.of('red'); G.step = [1, 2]; G.lathe(fo, ax, [[0.05, 0], [0.066, 0.012], [0.05, 0.125]], { seg: 40, caps: false, col: (k, m) => (m % 2 ? 0.42 : 0.95) });
G = P.of('chrome'); G.step = [1, 4]; G.lathe(fo, ax, [[0.05, 0.125], [0.052, 0.132], [0.03, 0.14], [0.004, 0.141]], { seg: 20 }); G.lathe(fo, ax, [[0.044, -0.004], [0.066, -0.002], [0.068, 0.006], [0.066, 0.012]], { seg: 20, caps: false });
G = P.of('satin'); loft(G, along([fx - 0.04, fy - 0.04, zq + 0.06], [0, -(fy - 0.1), -(zq + 0.04 - L)], X), rrect(0.02, 0.006, 0, 0, 0), 0, Math.hypot(fy - 0.1, zq + 0.04 - L), { col: 0.6, bev: 0.001 });
}
export function v8(C, lv = 0) { const K = kindOf(C); return stand(vee(C, lv, K), C, K.k); }
export function v6(C, lv = 0) { return stand(vee(C, lv, KINDS.V6), C, KINDS.V6.k); }
export function mounts(C, lv = 0) {
const E = lay(C), { L, K, yf, rC, c, s, cw, zc, n } = E, k = K.k, hot = lv >= 2, ex = hot ? [E.xx, E.yx - 0.034, L * 0.2 - 0.001] : [E.xx, E.yx - 0.038, L * 0.2];
const ph = Math.min(K.top === 'box' ? 0.078 : 0.07, E.room - yf - 0.03), yp = yf + 0.022 + ph / 2 + (K.top === 'box' ? 0.012 : 0.02);
const intake = K.top === 'carb' ? [0, yf + 0.108, L / 2] : [0, yp, zc(n - 1) + 0.106];
return { exhaust: [ex, [-ex[0], ex[1], ex[2]]].map((p) => inCar(C, p, k)), intake: inCar(C, intake, k), belt: inCar(C, [0, 0, E.zB], k), top: bayOf(C).at[1] + k * Math.max(rC * c + cw * s + 0.03, yf + 0.014), face: hot ? [0, 0, -bayOf(C).dir] : [0, -1, 0] };
}
v8.mounts = mounts; v6.mounts = mounts;

