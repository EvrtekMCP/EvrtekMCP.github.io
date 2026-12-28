
import { Part, PGeo, lerp, sub, add3, unit } from './kit.js?v=1.5.2-t1';
import { bar, bellows, shade, CAST } from './corner.js?v=1.5.2-t1';
import { bayOf, familyOf, induceOf } from './bayplace.js?v=1.5.2-t1';
import * as VEE from './engine-vee.js?v=1.5.2-t1';
import * as ODD from './engine-odd.js?v=1.5.2-t1';
const PI = Math.PI, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], NEED = 0.43;
export const IRON = [CAST * 0.92, CAST * 0.86, CAST * 0.8], RUSTY = [2.5, 1.75, 1.35], HOT = [1.5, 1.1, 0.95];
const sym = (h) => [...h, ...h.slice().reverse().map(([x, y]) => [-x, y])];
export function prism(G, sec, z0, z1, { col = 1, nz = 1, e = 0.004, c = null } = {}) {
const n = sec.length, m = c || [0, 1].map((j) => sec.reduce((s, p) => s + p[j], 0) / n), R = Math.max(0.02, ...sec.map((p) => Math.hypot(p[0] - m[0], p[1] - m[1]))), q = Math.min(0.5, e / R);
const ring = (z, k) => [...sec, sec[0]].map(([x, y]) => [lerp(x, m[0], k), lerp(y, m[1], k), z]), rows = [ring(z0, q)]; for (let k = 0; k <= nz; k++) rows.push(ring(lerp(z0 + e, z1 - e, k / nz), 0)); rows.push(ring(z1, q));
const cf = typeof col === 'function' ? col : () => col; G.grid(rows, false, cf); G.fan([m[0], m[1], z0], rows[0].slice(0, n), true, cf(0, 0)); G.fan([m[0], m[1], z1], rows[rows.length - 1].slice(0, n), false, cf(rows.length - 1, 0));
}
export function belt(G, pul, z, w, col = 1) {
const n = pul.length, pts = [], T = pul.map((a, i) => { const b = pul[(i + 1) % n], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), s = (a[2] - b[2]) / l, c = Math.sqrt(1 - s * s), u = [d[0] / l, d[1] / l]; return Math.atan2(-u[0] * c + u[1] * s, u[1] * c + u[0] * s); });
for (let i = 0; i < n; i++) { const [x, y, r] = pul[i], a0 = T[(i + n - 1) % n]; let a1 = T[i]; while (a1 < a0) a1 += PI * 2; const m = Math.max(2, Math.ceil((a1 - a0) / 0.3)); for (let k = 0; k <= m; k++) { const g = lerp(a0, a1, k / m); pts.push([x + Math.cos(g) * r, y + Math.sin(g) * r]); } }
pts.push(pts[0]); const st = G.step; G.step = [1, 99]; G.grid([pts.map(([x, y]) => [x, y, z]), pts.map(([x, y]) => [x, y, z + w])], false, () => col); G.step = st;
}
export function snail(G, c, ax, Rin, r0, r1, out, { a0 = 0, seg = 24, col = 1, turn = 1 } = {}) {
const [a, u, w] = PGeo.frame(ax), rows = [], M = 10, ring = (ctr, rad, r) => Array.from({ length: M + 1 }, (_, m) => { const g = m / M * PI * 2; return [0, 1, 2].map((j) => ctr[j] + rad[j] * Math.cos(g) * r + a[j] * Math.sin(g) * r); });
let L;
for (let k = 0; k <= seg; k++) { const th = a0 + turn * k / seg * PI * 2, r = lerp(r0, r1, k / seg), rad = [0, 1, 2].map((j) => u[j] * Math.cos(th) + w[j] * Math.sin(th)); L = { ctr: add3(c, rad, Rin + r), rad, r, th }; rows.push(ring(L.ctr, rad, r)); }
const tan = [0, 1, 2].map((j) => turn * (-u[j] * Math.sin(L.th) + w[j] * Math.cos(L.th))); for (const t of [0.5, 1]) rows.push(ring(add3(L.ctr, tan, out * t), L.rad, L.r));
G.grid(rows, turn < 0, typeof col === 'function' ? col : () => col); return { end: add3(L.ctr, tan, out), tan, r: r1 };
}
export const band = (G, p, d, r, w = 0.012, col = 1) => { const st = G.step; G.step = [9, 9]; G.lathe(add3(p, unit(d), -w / 2), d, [[r, 0], [r + 0.003, 0.002], [r + 0.003, w - 0.002], [r, w]], { seg: 14, caps: false, col }); G.step = st; };
export function piped(P, fin, pts, r, { col = 1, smooth = 24, joints = [], hose = 'rubber', seg = 12, wrap = false } = {}) {
const G = P.of(fin); G.step = wrap ? [1, 99] : [4, 3]; const c = new PGeo(); c.tube(pts, 0.001, { seg: 3, smooth, caps: false }); const n = smooth + 1, at = (t) => { const k = Math.min(n - 1, Math.round(t * (n - 1))) * 4 * 3, q = (i) => [0, 1, 2].map((j) => (c.p[i + j] + c.p[i + 3 + j] + c.p[i + 6 + j]) / 3); return q(k); };
G.tube(pts, r, { seg, smooth, col: wrap ? (k) => (k % 2 ? col : col * 0.72) : col });
for (const t of joints) { const p = at(t), d = sub(at(Math.min(1, t + 0.04)), at(Math.max(0, t - 0.04))), H = P.of(hose), u = unit(d); H.step = [9, 4]; H.lathe(add3(p, u, -0.03), u, [[r + 0.001, 0], [r + 0.005, 0.003], [r + 0.005, 0.057], [r + 0.001, 0.06]], { seg, caps: false, col: hose === 'blue' ? 0.55 : 1 }); const S = P.of('steel'); band(S, add3(p, u, -0.018), u, r + 0.005, 0.009); band(S, add3(p, u, 0.018), u, r + 0.005, 0.009); }
}
export function merge(P, Q, flipX = false) {
for (const [f, g] of Object.entries(Q.g)) { const G = P.of(f), b = G.n; for (let k = 0; k < g.p.length; k += 3) G.p.push(flipX ? -g.p[k] : g.p[k], g.p[k + 1], g.p[k + 2]); G.c.push(...g.c); G.q.push(...g.q); for (let k = 0; k < g.i.length; k += 3) G.i.push(b + g.i[k], b + g.i[k + (flipX ? 2 : 1)], b + g.i[k + (flipX ? 1 : 2)]); }
return P;
}
export function lay(C, o = {}) {
const B = bayOf(C), fam = familyOf(C), n = fam === 'six' ? 6 : 4, p = 0.092, Lb = 0.07 + n * p, W = C.B.wheels, S = C.S, zc = (i) => 0.035 + p * (i + 0.5);
let free = 9; for (let t = -0.02; t <= Lb + 0.2; t += 0.04) free = Math.min(free, B.top(B.at[2] + B.dir * t, 0.3)); const ky = Math.max(0.7, Math.min(1, (free - B.at[1] - 0.008) / NEED));
const w = ([x, y, z]) => [B.at[0] + B.dir * x, B.at[1] + (y > 0 ? y * ky : y), B.at[2] + B.dir * z], loc = ([x, y, z]) => { const h = y - B.at[1]; return [B.dir * (x - B.at[0]), h > 0 ? h / ky : h, B.dir * (z - B.at[2])]; };
const za = B.rear ? W.r : W.f, tx = S.track(za) / 2 - W.tw / 2 - 0.036, tower = [tx, Math.min(W.R + 0.425, S.topAt(za, tx + 0.07) - 0.05), za];
const ind = induceOf(C), T = (k) => (k === 'turbo' || k === 'twin' ? k : null), tl = o.tl !== undefined ? o.tl : (C.have.induction || 0) > 0 ? 1 : 0, tk = tl > 0 ? T(ind.bought) : T(ind.factory);
const forced = !!(ind.factory || (C.have.induction || 0) > 0 || C.show === 'induction' || tl > 0);
const sz = tk === 'twin' ? [0.64, 0.84][tl] : [0.76, 1.12][tl], zs = tk === 'twin' ? [Lb * 0.27, Lb * 0.7] : tk ? [Lb * 0.5 + 0.06] : [];
const turbos = zs.map((z) => ({ s: sz, f: [-0.215, 0.235, z], c: [-0.215 - 0.06 * sz, 0.235 + 0.07 * sz, z], zk: 0.105 * sz, big: tl > 0, twin: tk === 'twin' }));
const E = [-0.15, -0.09, 0.05];
const zf = Lb + 0.01, I = [0.24, 0.325, zf];
const cross = Math.min(Lb + 0.15, B.long - 0.26), zbox = Math.min(Lb + 0.3, B.long - 0.27);
return { C, B, fam, n, p, Lb, zc, ky, w, loc, tower, ind, tk, tl, forced, turbos, E, I, zf, cross, zbox, side: tk ? -1 : 1 };
}
export function place(P, L, squash = true) {
const { at, dir } = L.B, ky = squash ? L.ky : 1;
for (const g of Object.values(P.g)) for (let k = 0; k < g.p.length; k += 3) { const y = g.p[k + 1]; g.p[k] = at[0] + dir * g.p[k]; g.p[k + 1] = at[1] + (y > 0 ? y * ky : y); g.p[k + 2] = at[2] + dir * g.p[k + 2]; }
return P;
}
export function mounts(C, lv = 0) {
const fam = familyOf(C), M = fam === 'v8' || fam === 'v6' ? VEE : fam === 'rotary' || fam === 'flat' ? ODD : null;
if (M && M.mounts) return M.mounts(C, lv);
const L = lay(C); return { exhaust: [L.w(L.E)], intake: L.w(L.I), belt: L.w([0, 0, L.Lb + 0.056]), top: L.w([0, 0.405, 0])[1], turbo: L.turbos.map((t) => L.w(t.f)) };
}
export function manifold(P, L, lv) {
const { n, zc, E, turbos } = L, port = (i) => [-0.116, 0.27, zc(i)]; let G;
G = P.of('steel'); for (let i = 0; i < n; i++) { G.step = [9, 9]; G.lathe([-0.117, 0.27, zc(i)], [-1, 0, 0], [[0.034, 0], [0.034, 0.008], [0.024, 0.008]], { seg: 10, col: 0.6 }); for (const s of [-1, 1]) G.bolt([-0.125, 0.27 + s * 0.026, zc(i) + s * 0.022], [-1, 0, 0], 0.005, 0.7); }
const grp = turbos.length ? turbos.map((t, k) => [t, Array.from({ length: n }, (_, i) => i).filter((i) => (turbos.length === 1 ? true : k === 0 ? i < n / 2 : i >= n / 2))]) : [[null, Array.from({ length: n }, (_, i) => i)]];
if (lv < 2) {
G = P.of('plastic'); const n0 = G.n;
for (let i = 0; i < n; i++) { G.step = [3, 3]; G.tube([port(i), [-0.165, 0.262, zc(i)], [-0.2, 0.205, zc(i)]], 0.023, { seg: 8, smooth: 6, caps: false }); }
for (const [t, is] of grp) { const z0 = zc(is[0]) - 0.03, z1 = zc(is[is.length - 1]) + 0.03; G.step = [1, 3]; G.lathe([-0.2, 0.19, z0], Z, [[0.02, 0], [0.031, 0.008], [0.031, z1 - z0 - 0.008], [0.02, z1 - z0]], { seg: 12 });
if (t) { G.step = [3, 3]; G.tube([[-0.2, 0.2, t.f[2]], [t.f[0], t.f[1] - 0.012, t.f[2]]], 0.027 * Math.min(1, t.s), { seg: 10, caps: false }); }
else { G.step = [4, 3]; G.tube([[-0.2, 0.185, zc(1)], [-0.215, 0.1, zc(0) + 0.02], [-0.19, -0.02, 0.07], E], 0.027, { seg: 10, smooth: 14 }); } }
shade(G, n0, RUSTY);
if (!turbos.length) {
G = P.of('satin'); G.step = [3, 3]; const z0 = zc(0) - 0.045, z1 = zc(n - 1) + 0.045; G.lathe([-0.2, 0.2, z0], Z, [[0.03, 0], [0.047, 0.012], [0.047, z1 - z0 - 0.012], [0.03, z1 - z0]], { seg: 9, caps: false, a0: PI * 0.42, a1: PI * 1.22, col: (k, m) => [0.62, 0.55, 0.5].map((v) => v * (m % 2 ? 1 : 0.9)) });
G = P.of('steel'); for (const t of [0.12, 0.5, 0.88]) G.bolt([-0.2 + Math.cos(PI * 0.7) * 0.047, 0.2 + Math.sin(PI * 0.7) * 0.047, lerp(z0, z1, t)], [Math.cos(PI * 0.7), Math.sin(PI * 0.7), 0], 0.0055, 0.6); }
} else {
const fin = lv >= 3 ? 'gold' : 'steel', wrap = lv >= 3, colr = (k) => (wrap ? (k % 2 ? 1 : 0.7) : 1);
for (const [t, is] of grp) { const m = is.length, zm = t ? t.f[2] : 0.12;
is.forEach((i, j) => { const a = (j + 0.5) / m * PI * 2, dx = Math.cos(a) * 0.017, dz = Math.sin(a) * 0.017; G = P.of(fin); G.step = wrap ? [1, 99] : [4, 3];
const pts = t ? [port(i), [-0.17, 0.268, zc(i)], [-0.225, 0.2, lerp(zc(i), zm, 0.45)], [t.f[0] + dx, t.f[1] - 0.085, zm + dz * 1.4], [t.f[0] + dx * 0.8, t.f[1] - 0.035, zm + dz]] : [port(i), [-0.175, 0.266, zc(i)], [-0.225, 0.19, zc(i) - 0.015], [-0.22, 0.07, lerp(zc(i), zm, 0.7)], [-0.19 + dx, -0.01 + dz * 0.5, 0.115 + dz]];
G.tube(pts, 0.018, { seg: 8, smooth: 18, caps: false, col: colr }); });
G = P.of(lv >= 3 ? 'steel' : 'steel'); G.step = [2, 3];
if (t) G.lathe([t.f[0], t.f[1] - 0.04, zm], Y, [[0.036, 0], [0.036, 0.012], [0.027 * Math.min(1, t.s), 0.03]], { seg: 12, caps: false, col: 0.85 });
else { const c0 = [-0.19, -0.012, 0.115], d = unit(sub(E, c0)), l = Math.hypot(...sub(E, c0)); G.lathe(c0, d, [[0.04, -0.01], [0.04, 0.012], [0.028, l * 0.7], [0.028, l]], { seg: 12, col: 0.85 }); } }
}
if (!turbos.length) { G = P.of('steel'); G.step = [9, 9]; G.lathe(E, unit([0, -0.4, -1]), [[0.028, -0.004], [0.042, -0.002], [0.042, 0.007], [0.028, 0.009]], { seg: 12, col: 0.7 }); }
return P;
}
export function tract(P, L, lv) {
const { turbos, I, zbox, B, forced } = L, s = L.side, big = lv >= 1, two = turbos.length > 1; let G;
if (lv >= 3 && !forced) return P;
const ends = turbos.length ? turbos.map((t) => [[t.c[0], t.c[1], t.c[2] + t.zk + 0.062 * t.s], 0.043 * t.s, t]) : [[I, 0.036]];
const xb = s * Math.min(0.41, B.half - 0.15), box = [xb, 0.27, zbox], c = add3(box, [0, -0.015, 0.02]), w = 0.21, h = 0.15, d = 0.25;
const cone = (to, dir, R) => { const u = unit(dir); G = P.of('red'); G.step = [1, 2]; G.lathe(to, u, [[R + 0.024, 0.014], [R + 0.005, 0.118]], { seg: 28, caps: false, col: (i, m) => (m % 2 ? 0.95 : 0.42) });
G = P.of('chrome'); G.step = [9, 4]; G.lathe(to, u, [[R, -0.004], [R + 0.028, 0], [R + 0.028, 0.014], [R + 0.022, 0.016]], { seg: 20, caps: false }); G.lathe(to, u, [[R + 0.005, 0.116], [R + 0.009, 0.12], [R + 0.005, 0.13], [0, 0.134]], { seg: 20, caps: false }); band(P.of('steel'), add3(to, u, 0.004), u, R + 0.029, 0.008); };
ends.forEach(([e, r, t], k) => {
const rear = two && k === 0;
if (big) { const R = Math.max(r, 0.034);
if (rear) { const to = add3(e, [-0.085, 0, 0.05]), dir = [-1, 0, 0.22]; piped(P, 'chrome', [e, add3(e, Z, 0.03), add3(to, dir, -0.03), to], R, { joints: [0.12], smooth: 12, hose: 'blue' }); cone(to, dir, R); }
else { const to = [xb, 0.285, Math.max(e[2] + 0.1, zbox - 0.13)]; piped(P, 'chrome', [e, add3(e, Z, 0.05), [lerp(e[0], to[0], 0.3), lerp(e[1], to[1], 0.5), lerp(e[2], to[2], 0.5)], add3(to, Z, -0.03), to], R, { joints: [0.07], smooth: 16, hose: 'blue' }); cone(to, Z, R);
G = P.of('satin'); bar(G, add3(to, [0, -0.05, 0.03]), add3(to, [s * (B.half - Math.abs(xb) + 0.01), -0.05, 0.03]), 0.03, 0.005, Z, 0.8, 0.001); bar(G, add3(to, [0, -0.05, 0.03]), add3(to, [0, -0.012, 0.03]), 0.03, 0.005, Z, 0.8, 0.001); }
} else { const to = add3(c, [-s * (w / 2 - 0.02) * (rear ? -0.6 : 1), rear ? 0.0 : 0.01, -d / 2 + (rear ? 0.03 : 0.0)]), pts = rear ? [e, add3(e, [-0.03, 0, 0.05]), [t.c[0] - 0.135, 0.3, lerp(e[2], to[2], 0.5)], add3(to, [0, 0, -0.06]), to] : [e, add3(e, Z, 0.04), add3(to, Z, -0.05), to];
G = P.of('rubber'); G.step = [2, 3]; const N = 22; G.tube(pts, (u) => (r + 0.006) * (0.9 + 0.1 * Math.cos(u * N * PI)) , { seg: 12, smooth: N, col: 1.3, caps: false }); band(P.of('steel'), add3(e, Z, 0.012), Z, r + 0.006, 0.009, 0.7); }
});
if (!big) {
G = P.of('plastic'); G.step = [1, 1];
G.block(w, h * 0.5, d, add3(c, [0, -h * 0.26, 0]), { e: 0.008, r: 0.02, col: 0.95 }); G.block(w + 0.008, h * 0.5, d + 0.008, add3(c, [0, h * 0.26, 0]), { e: 0.012, r: 0.03, col: 1.25 });
G.step = [3, 3]; G.tube([add3(c, [-s * 0.04, -0.02, d / 2 - 0.01]), add3(c, [-s * 0.05, -0.04, d / 2 + 0.07])], 0.032, { seg: 10 });
for (let i = 0; i < 3; i++) bar(G, add3(c, [lerp(-0.07, 0.07, i / 2), h * 0.5 + 0.001, -d * 0.36]), add3(c, [lerp(-0.07, 0.07, i / 2), h * 0.5 + 0.001, d * 0.36]), 0.014, 0.006, X, 1.6, 0.002);
G = P.of('steel'); for (const z of [-0.07, 0.07]) bar(G, add3(c, [s * (w / 2 + 0.006), -0.012, z]), add3(c, [s * (w / 2 + 0.006), 0.022, z]), 0.018, 0.005, Z, 0.8, 0.001);
bar(P.of('plastic'), add3(c, [0, -h * 0.5 - 0.03, 0]), add3(c, [s * (B.half - Math.abs(xb) + 0.01), -h * 0.5 - 0.03, 0]), 0.05, 0.008, Z, 0.9, 0.002); bar(P.of('plastic'), add3(c, [0, -h * 0.5 - 0.034, 0]), add3(c, [0, -h * 0.5, 0]), 0.05, 0.03, Z, 0.9, 0.002);
}
return P;
}
function inline(P, L, lv) {
const { n, p, Lb, zc, I, zf, forced } = L, six = n === 6, clean = lv >= 2, blk = clean ? [2.5, 2.5, 2.58] : IRON; let G;
G = P.of('plastic'); G.step = [1, 1]; let n0 = G.n;
prism(G, sym([[0.108, -0.065], [0.117, -0.02], [0.117, 0.03], [0.097, 0.085], [0.097, 0.215]]), 0, Lb, { nz: n });
G.step = [9, 4]; G.lathe([0, 0, -0.001], Z, [[0.1, 0], [0.172, 0], [0.172, 0.014], [0.1, 0.014]], { seg: 24, caps: false, col: 0.92 });
for (const s of [-1, 1]) for (let i = 0; i <= n; i++) bar(G, [s * 0.1, 0.085, 0.035 + p * i], [s * 0.1, 0.21, 0.035 + p * i], 0.012, 0.012, Z, 0.9, 0.003);
shade(G, n0, blk);
G = P.of('steel'); G.step = [9, 9]; for (const s of [-1, 1]) for (let i = 0; i < n; i++) G.lathe([s * 0.0965, 0.14, zc(i)], [s, 0, 0], [[0.017, 0], [0.017, 0.003], [0.013, 0.003], [0.013, 0.001]], { seg: 10, col: clean ? 0.9 : 0.5 });
for (let k = 0; k < 8; k++) { const g = (k + 0.5) / 8 * PI * 2; G.bolt([Math.cos(g) * 0.157, Math.sin(g) * 0.157, 0.013], Z, 0.006, 0.6); }
for (const s of [-1, 1]) { G = P.of('plastic'); n0 = G.n; bar(G, [s * 0.1, 0.012, Lb * 0.5], [s * 0.285, -0.02, Lb * 0.5], 0.07, 0.03, Z, 1, 0.006); bar(G, [s * 0.1, 0.06, Lb * 0.5], [s * 0.1, -0.04, Lb * 0.5], 0.09, 0.018, Z, 1, 0.004); shade(G, n0, blk);
G = P.of('rubber'); G.step = [9, 4]; G.lathe([s * 0.27, -0.073, Lb * 0.5], Y, [[0.034, 0], [0.038, 0.006], [0.038, 0.032], [0.03, 0.038]], { seg: 14 }); P.of('steel').bolt([s * 0.27, -0.005, Lb * 0.5], Y, 0.009, 0.7); }
if (lv >= 3) { G = P.of('alu'); G.step = [1, 1]; prism(G, sym([[0.09, -0.115], [0.112, -0.1], [0.112, -0.065]]), 0.02, Lb - 0.01, { nz: n, col: 0.9 }); for (let i = 0; i < n; i++) bar(G, [-0.085, -0.117, zc(i)], [0.085, -0.117, zc(i)], 0.012, 0.008, Z, 0.8, 0.002);
G = P.of('violet'); for (const z of [0.3, 0.7]) { G.step = [9, 9]; G.lathe([-0.112, -0.09, Lb * z], [-1, 0, 0], [[0.013, 0], [0.013, 0.012], [0.009, 0.014], [0.009, 0.03]], { seg: 6 }); } }
else { G = P.of('gloss'); G.step = [1, 1]; prism(G, sym([[0.08, -0.2], [0.1, -0.17], [0.108, -0.065]]), 0.03, Lb * 0.52, { nz: 3, col: 0.9, e: 0.012 }); prism(G, sym([[0.08, -0.13], [0.1, -0.115], [0.108, -0.065]]), Lb * 0.5, Lb - 0.012, { nz: 3, col: 0.9, e: 0.01 });
P.of('steel').bolt([0, -0.2, 0.12], [0, -1, 0], 0.009, 0.6); G = P.of('steel'); for (const s of [-1, 1]) for (let i = 0; i <= n; i++) G.bolt([s * 0.111, -0.066, 0.05 + (Lb - 0.09) * i / n], [s * 0.3, -1, 0], 0.0045, 0.55); }
G = P.of('satin'); G.step = [1, 1]; prism(G, sym([[0.112, 0.215], [0.118, 0.25], [0.118, 0.31], [0.104, 0.336]]), 0.002, Lb - 0.002, { nz: n, col: clean ? 0.95 : 0.6 });
const cf = ['plastic', 'satin', 'stripe', 'chrome'][lv], cc = [1.35, 1.12, 0.62, 1][lv], top = six ? 0.36 : 0.4, yr = six ? 0.352 : 0.37, xr = six ? 0.112 : 0.106;
G = P.of(cf); G.step = [1, 1];
if (six) prism(G, sym([[0.1, 0.336], [0.106, 0.362], [0.094, 0.392], [0.064, 0.402], [0.036, 0.388], [0.029, 0.36]]), 0.012, Lb - 0.012, { nz: n, col: cc, e: 0.012, c: [0, 0.345] });
else prism(G, sym([[0.1, 0.336], [0.104, 0.364], [0.088, 0.39], [0.045, 0.401]]), 0.012, Lb - 0.012, { nz: n, col: cc, e: 0.014 });
if (lv < 2) { G = P.of(cf); for (const s of six ? [-1, 1] : [-1]) for (let i = 0; i < (six ? 1 : 3); i++) { const x = six ? s * 0.066 : -0.05 - i * 0.018, y = six ? 0.402 : 0.4 - i * 0.004; bar(G, [x, y, 0.05], [x, y, Lb - 0.05], 0.009, 0.006, X, cc * 1.35, 0.002); } }
if (!six) { G = P.of(lv >= 2 ? 'gloss' : 'plastic'); bar(G, [0.004, 0.4, 0.03], [0.004, 0.4, Lb - 0.03], 0.062, 0.006, X, lv >= 2 ? 1 : lv ? 1.7 : 0.75, 0.002); }
{ const B2 = P.of(lv >= 3 ? 'violet' : 'steel'), xs = six ? [0.104, 0.03] : [0.1], N = six ? 7 : 5; for (const s of [-1, 1]) for (const x of xs) for (let i = 0; i < N; i++) B2.bolt([s * x, x > 0.05 ? 0.345 : 0.362, 0.03 + (Lb - 0.06) * i / (N - 1)], x > 0.05 ? [s * 0.6, 1, 0] : Y, lv >= 3 ? 0.0062 : 0.005, lv >= 3 ? 1 : 0.55); }
G = P.of(lv >= 3 ? 'violet' : 'plastic'); G.step = [9, 9]; { const c = six ? [-0.066, 0.4, Lb - 0.075] : [-0.05, 0.396, Lb - 0.07]; G.lathe(c, Y, [[0.024, 0], [0.027, 0.004], [0.027, 0.013], [0.021, 0.016], [0, 0.017]], { seg: 12, col: lv >= 3 ? 1 : 2 }); }
const lf = lv >= 1 ? 'stitch' : 'rubber', lr = lv >= 1 ? 0.0058 : 0.0048;
if (lv >= 3) for (let i = 0; i < n; i++) { G = P.of('violet'); G.step = [9, 4]; G.lathe([0, top - 0.004, zc(i)], Y, [[0.02, 0], [0.02, 0.008], [0.016, 0.012], [0.016, 0.03], [0.019, 0.032], [0.019, 0.04], [0, 0.041]], { seg: 12, caps: false }); P.of('steel').bolt([0.026, top - 0.002, zc(i)], Y, 0.0045, 0.9); }
else for (let i = 0; i < n; i++) { const z = zc(i); G = P.of('rubber'); G.step = [9, 9]; G.lathe([0, top - 0.004, z], Y, [[0.018, 0], [0.018, 0.006], [0.012, 0.01], [0.012, 0.026], [0.008, 0.03]], { seg: 10, col: 1.4 });
G = P.of(lf); G.step = [9, 9]; G.tube([[0, top + 0.024, z], [0.014, top + 0.04, z + 0.004], [six ? 0.066 : 0.06, six ? 0.42 : top + 0.022, z + 0.01], [xr - 0.004, yr + 0.022, z + 0.014], [xr, yr + 0.004, z + 0.014]], lr, { seg: 6, smooth: 12 }); }
if (lv < 3) { G = P.of('plastic'); bar(G, [xr, yr, zc(0) - 0.02], [xr, yr, Lb - 0.03], 0.016, 0.014, X, 1.5, 0.003); G.block(0.03, 0.04, 0.085, [xr + 0.004, yr + 0.012, zc(0) - 0.062 + 0.02], { e: 0.005, col: 1.2 }); }
const zt = Lb + 0.044, gears = lv >= 3;
G = P.of('satin'); G.step = [1, 1]; prism(G, sym([[0.07, -0.07], [0.1, -0.03], [0.104, 0.145]]), Lb - 0.002, Lb + 0.04, { col: clean ? 0.9 : 0.55, e: 0.008 });
if (!gears) { G = P.of('plastic'); G.step = [1, 1]; prism(G, sym([[0.108, 0.14], [0.11, 0.3], [0.092, 0.378], [0.045, 0.394]]), Lb - 0.002, Lb + 0.042, { col: 1.2, e: 0.012 }); for (const x of [-0.05, 0, 0.05]) bar(G, [x, 0.17, Lb + 0.042], [x, 0.36, Lb + 0.042], 0.012, 0.006, X, 1.7, 0.002); }
else { G = P.of('plastic'); G.step = [1, 1]; prism(G, sym([[0.108, 0.14], [0.11, 0.3], [0.092, 0.378], [0.045, 0.394]]), Lb - 0.002, Lb + 0.008, { col: 0.8, e: 0.003 });
const cams = [[0.052, 0.34], [-0.052, 0.34]]; for (const [x, y] of cams) { G = P.of('violet'); G.step = [9, 3]; G.lathe([x, y, Lb + 0.012], Z, [[0.02, 0], [0.047, 0], [0.047, 0.02], [0.02, 0.02]], { seg: 20, caps: false }); G = P.of('alu'); G.step = [9, 9]; G.lathe([x, y, Lb + 0.03], Z, [[0.022, 0], [0.022, 0.004], [0, 0.005]], { seg: 12 }); const Bs = P.of('steel'); for (let k = 0; k < 5; k++) { const g = k / 5 * PI * 2; Bs.bolt([x + Math.cos(g) * 0.033, y + Math.sin(g) * 0.033, Lb + 0.032], Z, 0.004, 0.9); } }
G = P.of('steel'); G.step = [9, 9]; G.lathe([0, 0, Lb + 0.012], Z, [[0.01, 0], [0.03, 0], [0.03, 0.02], [0.01, 0.02]], { seg: 14, caps: false, col: 0.7 }); G.lathe([-0.072, 0.17, Lb + 0.012], Z, [[0.008, 0], [0.026, 0], [0.026, 0.02], [0.008, 0.022]], { seg: 14, col: 0.8 });
belt(P.of('rubber'), [[0, 0, 0.032], [0.052, 0.34, 0.049], [-0.052, 0.34, 0.049], [-0.072, 0.17, 0.028]], Lb + 0.013, 0.018, 1.5); }
const pul = [[0, 0, 0.068], [0.165, 0.09, 0.03], [0, 0.158, 0.044], [-0.158, 0.05, 0.047]];
G = P.of('steel'); G.step = [9, 4]; for (const [x, y, r] of pul) G.lathe([x, y, zt], Z, [[r * 0.3, -0.004], [r + 0.004, -0.002], [r + 0.004, 0.002], [r, 0.004], [r, 0.02], [r + 0.004, 0.022], [r + 0.004, 0.026], [r * 0.62, 0.027], [r * 0.5, 0.018], [0.012, 0.018], [0.012, 0.03], [0, 0.031]], { seg: 20, col: lv >= 2 && x === 0 && y === 0 ? 1 : 0.55 });
belt(P.of('rubber'), pul, zt + 0.004, 0.016, 1.6);
G = P.of('satin'); G.step = [2, 3]; G.lathe([0.165, 0.09, Lb - 0.075], Z, [[0.02, 0], [0.05, 0.004], [0.054, 0.03], [0.054, 0.085], [0.045, 0.1], [0.018, 0.103], [0.018, 0.118]], { seg: 16, col: (k, m) => (m % 2 ? 0.75 : 0.5) });
bar(P.of('satin'), [0.1, 0.05, Lb - 0.03], [0.16, 0.04, Lb - 0.03], 0.03, 0.012, Z, 0.5, 0.003); bar(P.of('satin'), [0.1, 0.17, Lb - 0.005], [0.19, 0.135, Lb - 0.005], 0.024, 0.008, Z, 0.5, 0.002);
G = P.of('plastic'); G.step = [2, 3]; n0 = G.n; G.lathe([-0.158, 0.05, Lb - 0.055], Z, [[0.02, 0], [0.043, 0.004], [0.046, 0.05], [0.03, 0.07], [0.016, 0.072], [0.016, 0.1]], { seg: 14 }); bar(G, [-0.1, 0.03, Lb - 0.02], [-0.15, 0.04, Lb - 0.02], 0.05, 0.02, Z, 1, 0.004); shade(G, n0, blk);
G = P.of('plastic'); G.step = [9, 9]; G.lathe([-0.158, 0.096, Lb - 0.03], Y, [[0.02, 0], [0.022, 0.004], [0.022, 0.03], [0.016, 0.034], [0, 0.035]], { seg: 10, col: 1.3 });
G = P.of('satin'); G.step = [9, 9]; G.lathe([0, 0.158, Lb + 0.004], Z, [[0.03, 0], [0.036, 0.004], [0.036, 0.04]], { seg: 12, caps: false, col: 0.55 });
G = P.of('satin'); G.step = [3, 3]; G.tube([[-0.085, 0.305, Lb - 0.03], [-0.1, 0.305, Lb + 0.014]], 0.02, { seg: 10, col: 0.6 }); for (const s of [-1, 1]) P.of('steel').bolt([-0.093 + s * 0.026, 0.305 + s * 0.012, Lb - 0.004], Z, 0.005, 0.6);
G = P.of('brass'); G.step = [9, 9]; G.tube([[-0.1, 0.1, Lb * 0.74], [-0.135, 0.22, Lb * 0.76], [-0.15, 0.3, Lb * 0.77]], 0.004, { seg: 5, smooth: 6 }); G.lathe([-0.15, 0.3, Lb * 0.77], unit([-0.3, 1, 0]), [[0.004, 0], [0.011, 0.003], [0.011, 0.009], [0.004, 0.012]], { seg: 8 });
G = P.of(lv >= 2 ? 'blue' : 'gloss'); G.step = [3, 4]; G.lathe([0.115, 0.03, Lb * 0.22], X, [[0.03, 0], [0.036, 0.004], [0.036, 0.075], [0.03, 0.085], [0, 0.086]], { seg: 14, col: lv >= 2 ? 0.5 : 1.4 });
const fuel = (x, y) => {
if (lv >= 2) { G = P.of('alu'); G.block(0.024, 0.022, zc(n - 1) - zc(0) + 0.07, [x, y, (zc(0) + zc(n - 1)) / 2], { e: 0.004, col: 1 }); const Bs = P.of(lv >= 3 ? 'gold' : 'steel'); for (let i = 0; i < n; i++) Bs.bolt([x, y + 0.011, zc(i)], Y, 0.0065, 1);
G = P.of(lv >= 3 ? 'gold' : 'blue'); G.step = [9, 9]; G.lathe([x, y, zc(0) - 0.035], [0, 0, -1], [[0.011, 0], [0.011, 0.012], [0.008, 0.014], [0.008, 0.024]], { seg: 6 }); G = P.of('steel'); G.step = [1, 2]; G.tube([[x, y, zc(0) - 0.058], [x + 0.03, y - 0.02, -0.03], [x + 0.1, y - 0.06, -0.09]], 0.0065, { seg: 6, smooth: 8, col: (k, m) => (m % 2 ? 1 : 0.6) }); }
else { G = P.of('plastic'); G.step = [9, 9]; G.tube([[x, y, zc(0) - 0.03], [x, y, zc(n - 1) + 0.03]], 0.008, { seg: 6, col: 1.4 }); }
G = P.of(lv >= 2 ? 'steel' : 'plastic'); G.step = [9, 9]; for (let i = 0; i < n; i++) G.lathe([x, y - 0.006, zc(i)], unit([-0.35, -1, 0]), [[0.008, 0], [0.008, 0.028], [0.005, 0.032]], { seg: 6, col: lv >= 2 ? 0.9 : 1.6 });
};
if (lv >= 3 && !forced) {
const d = unit([1, 0.82, 0]); for (let i = 0; i < n; i++) { const a = [0.112, 0.268, zc(i)];
G = P.of('alu'); G.step = [2, 4]; G.lathe(a, d, [[0.03, 0], [0.03, 0.012], [0.026, 0.014], [0.026, 0.062], [0.031, 0.064], [0.031, 0.074]], { seg: 14, caps: false, col: 0.85 });
G = P.of('chrome'); G.step = [2, 4]; G.lathe(a, d, [[0.027, 0.074], [0.0275, 0.105], [0.031, 0.126], [0.039, 0.14], [0.047, 0.145], [0.05, 0.142], [0.047, 0.139], [0.039, 0.134], [0.028, 0.12], [0.0235, 0.1], [0.0235, 0.078]], { seg: 18, caps: false });
G = P.of('gloss'); G.step = [9, 9]; G.fan(add3(a, d, 0.08), Array.from({ length: 12 }, (_, k) => { const g = k / 12 * PI * 2, [, u, w] = PGeo.frame(d); return [0, 1, 2].map((j) => a[j] + d[j] * 0.08 + (u[j] * Math.cos(g) + w[j] * Math.sin(g)) * 0.0235); }), false, 0.4); }
G = P.of('steel'); G.step = [9, 9]; G.tube([[0.165, 0.262, zc(0) - 0.03], [0.165, 0.262, zc(n - 1) + 0.03]], 0.005, { seg: 5 });
fuel(0.15, 0.338);
} else {
const pl = lv >= 3, pf = pl ? 'chrome' : 'satin', pc = pl ? 1 : clean ? 0.9 : 0.62, z0 = zc(0) - 0.05, z1 = zc(n - 1) + 0.036;
G = P.of(pf); for (let i = 0; i < n; i++) { G.step = [4, 3]; G.tube(pl ? [[0.116, 0.272, zc(i)], [0.16, 0.285, zc(i)], [0.2, 0.31, zc(i)]] : [[0.116, 0.272, zc(i)], [0.158, 0.296, zc(i)], [0.196, 0.345, zc(i)], [0.235, 0.345, zc(i)]], pl ? 0.024 : 0.021, { seg: 10, smooth: 10, caps: false, col: pc }); G.step = [9, 9]; G.lathe([0.117, 0.272, zc(i)], X, [[0.034, 0], [0.034, 0.008], [0.023, 0.008]], { seg: 10, col: pc * 0.9 }); }
if (pl) { G.step = [1, 1]; prism(G, [[0.195, 0.268], [0.262, 0.262], [0.292, 0.29], [0.292, 0.345], [0.268, 0.378], [0.215, 0.378], [0.19, 0.35]], z0, z1, { nz: n, e: 0.014 }); G.step = [9, 4]; G.lathe([0.243, 0.322, z1 - 0.004], Z, [[0.04, 0], [0.036, 0.02]], { seg: 14, caps: false });
const Bs = P.of('violet'); for (let i = 0; i <= n; i++) Bs.bolt([0.24, 0.378, lerp(z0 + 0.025, z1 - 0.025, i / n)], Y, 0.006, 1); }
else { G.step = [2, 3]; G.lathe([0.24, 0.325, z0], Z, [[0, 0], [0.03, 0.004], [0.046, 0.022], [0.046, z1 - z0 - 0.02], [0.036, z1 - z0 - 0.004], [0.036, z1 - z0 + 0.012]], { seg: 14, caps: false, col: pc }); for (let i = 0; i < n - 1; i++) bar(G, [0.24, 0.373, zc(i) + p / 2 - 0.02], [0.24, 0.373, zc(i) + p / 2 + 0.02], 0.03, 0.006, X, pc * 0.9, 0.002); }
G = P.of(pl ? 'alu' : 'satin'); G.step = [9, 4]; G.lathe([I[0], I[1], zf - 0.045], Z, [[0.046, 0], [0.046, 0.008], [0.04, 0.01], [0.04, 0.036], [0.044, 0.037], [0.044, 0.045], [0.034, 0.045]], { seg: 16, caps: false, col: pl ? 1 : 0.75 });
G = P.of('plastic'); G.block(0.03, 0.04, 0.03, [I[0] + 0.05, I[1], zf - 0.022], { e: 0.004, col: 1.3 }); G = P.of(pl ? 'violet' : 'steel'); for (let k = 0; k < 4; k++) { const g = (k + 0.5) / 4 * PI * 2; G.bolt([I[0] + Math.cos(g) * 0.041, I[1] + Math.sin(g) * 0.041, zf - 0.037], Z, 0.004, pl ? 1 : 0.6); }
fuel(0.158, pl ? 0.318 : 0.34);
}
}
function brace(P, L) {
const { B, tower, loc, ky } = L, t = loc(tower), yc = 0.405 + 0.03, over = (B.top(tower[2], 0) - 0.012 - B.at[1]) / ky >= yc + 0.016 && t[2] > 0.02, zm = over ? Math.min(t[2], 0.075) : -0.05, ym = over ? Math.max(yc, t[1] + 0.02) : t[1] + 0.02, y0 = t[1] + 0.022;
let G = P.of('alu'); G.step = [4, 3]; G.tube([[t[0] - 0.02, y0, t[2]], [t[0] * 0.62, ym, lerp(t[2], zm, 0.8)], [0, ym, zm], [-t[0] * 0.62, ym, lerp(t[2], zm, 0.8)], [-t[0] + 0.02, y0, t[2]]], 0.014, { seg: 10, smooth: 28 });
for (const s of [-1, 1]) { G = P.of('blue'); G.step = [9, 4]; G.lathe([s * t[0], t[1] + 0.004, t[2]], Y, [[0.03, 0], [0.066, 0], [0.066, 0.008], [0.03, 0.008]], { seg: 18, caps: false, col: 0.45 }); G = P.of('alu'); bar(G, [s * (t[0] - 0.045), y0 - 0.004, t[2]], [s * (t[0] - 0.01), y0 - 0.004, t[2]], 0.034, 0.03, Z, 0.9, 0.004);
const S = P.of('steel'); for (let k = 0; k < 3; k++) { const g = (k + 0.25) / 3 * PI * 2; S.bolt([s * t[0] + Math.cos(g) * 0.05, t[1] + 0.012, t[2] + Math.sin(g) * 0.05], Y, 0.0065, 1); } }
}
function tank(P, L) {
const { B, Lb } = L, s = -L.side, x = s * (B.half - 0.115), z = Math.min(Lb + 0.2, B.long - 0.3), y0 = -0.02, h = 0.3; let G = P.of('alu'); G.step = [2, 3];
G.lathe([x, y0, z], Y, [[0.03, 0], [0.062, 0.012], [0.066, 0.03], [0.066, h - 0.03], [0.058, h - 0.008], [0.03, h]], { seg: 18, col: 0.95 });
G = P.of('violet'); G.step = [9, 3]; G.lathe([x, y0 + h, z], Y, [[0.03, 0], [0.034, 0.003], [0.034, 0.016], [0.026, 0.02], [0, 0.021]], { seg: 12 });
G = P.of('steel'); for (const t of [0.25, 0.75]) band(G, [x, y0 + h * t, z], Y, 0.066, 0.014, 0.9); bar(G, [x + s * 0.06, y0 + h * 0.25, z], [s * (B.half + 0.005), y0 + h * 0.25, z], 0.03, 0.006, Z, 0.8, 0.001); bar(G, [x + s * 0.06, y0 + h * 0.75, z], [s * (B.half + 0.005), y0 + h * 0.75, z], 0.03, 0.006, Z, 0.8, 0.001);
G.step = [1, 2]; for (const [k, zz] of [[0, 0.3], [1, 0.7]]) G.tube([[x - s * 0.06, y0 + 0.05 + k * 0.1, z - 0.02], [s * 0.26, -0.02, lerp(z, Lb * zz, 0.5)], [s * 0.15, -0.09, Lb * zz], [s * 0.112, -0.09, Lb * zz]], 0.0085, { seg: 6, smooth: 14, col: (i, m) => (m % 2 ? 1 : 0.6) });
G = P.of('violet'); G.step = [9, 9]; for (const k of [0, 1]) G.lathe([x - s * 0.058, y0 + 0.05 + k * 0.1, z - 0.02], [-s, 0, 0], [[0.012, 0], [0.012, 0.012], [0.009, 0.014]], { seg: 6 });
}
function plain(C, L) { const P = new Part('engine'), G = P.of('plastic'); G.step = [1, 1]; prism(G, sym([[0.11, -0.19], [0.2, 0.1], [0.2, 0.3], [0.1, 0.36]]), 0, Math.min(0.5, L.B.long - 0.3), { nz: 5, col: IRON }); return place(P, L); }
export function engine(C, lv = 0) {
const fam = familyOf(C), M = fam === 'v8' || fam === 'v6' ? VEE : fam === 'rotary' || fam === 'flat' ? ODD : null, L = lay(C);
if (fam !== 'four' && fam !== 'six') return M && M[fam] ? M[fam](C, lv) : plain(C, L);
const P = new Part('engine'); inline(P, L, lv);
if (C.show !== 'induction') { manifold(P, L, lv); tract(P, L, lv); }
if (lv >= 1) brace(P, L); if (lv >= 3) tank(P, L);
return place(P, L);
}

