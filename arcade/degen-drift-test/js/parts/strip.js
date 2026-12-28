
import { Part, PGeo, FINISH, lerp, sub, add3, cross, unit } from './kit.js?v=1.5.2-t1';
import { lay, forms, soft } from './cabin.js?v=1.5.2-t1';
Object.assign(FINISH, {
pan: ['matte', 'paint', '#595764', 0.42], cage: ['paint', 'paint', '#ff2a94', 0.14], strap: ['matte', 'paint', '#ff3fa4', 0.8], loom: ['matte', 'rubber', '#1c1c20', 0.7], wire: ['matte', 'paint', '#d8a21c', 0.6],
bench: ['matte', 'rubber', '#30313b', 0.95],
});
const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const range = (n, f) => Array.from({ length: n }, (_, k) => f(k)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lerp3 = (a, b, t) => [0, 1, 2].map((j) => lerp(a[j], b[j], t));
function fillet(pts, r, n = 7) {
const o = [pts[0]];
for (let i = 1; i < pts.length - 1; i++) {
const a = pts[i - 1], p = pts[i], b = pts[i + 1], u = unit(sub(a, p)), v = unit(sub(b, p)), half = Math.acos(clamp(dot(u, v), -1, 1)) / 2;
if (half > 1.5) { o.push(p); continue; }
const d = Math.min(r / Math.tan(half), 0.46 * dist(a, p), 0.46 * dist(b, p)), rr = d * Math.tan(half), A = add3(p, u, d), B = add3(p, v, d), c = add3(p, unit(add3(u, v)), rr / Math.sin(half));
for (let k = 0; k <= n; k++) { const q = lerp3(sub(A, c), sub(B, c), k / n), l = Math.hypot(...q) || 1; o.push(add3(c, q, rr / l)); }
}
o.push(pts[pts.length - 1]); return o;
}
const stad = (c, u, v, n, a, b, h, N = 5) => { const o = [], sl = Math.max(a - b, 0); for (const e of [1, -1]) for (let i = 0; i <= N; i++) { const g = -PI / 2 + i / N * PI; o.push([0, 1, 2].map((j) => c[j] + u[j] * e * (sl + b * Math.cos(g)) + v[j] * e * b * Math.sin(g) + n[j] * h)); } return o; };
const loops = (G, L, col = () => 1, flip = false) => G.grid(L.map((r) => [...r, r[0]]), flip, col);
function rib(G, a, b, w, h, n, col = 1) {
const d = unit(sub(b, a)), c = lerp3(a, b, 0.5), v = unit(cross(n, d)), L = dist(a, b) / 2;
loops(G, [stad(c, d, v, n, L, w / 2, 0.0003), stad(c, d, v, n, L - w * 0.16, w * 0.34, h), stad(c, d, v, n, L - w * 0.3, w * 0.2, h + 0.0006)], (k) => [0.55, 1.16, 1.28][k] * col, dot(cross(d, v), n) < 0);
G.fan(add3(c, n, h + 0.0006), stad(c, d, v, n, L - w * 0.3, w * 0.2, h + 0.0006), dot(cross(d, v), n) > 0, 1.2 * col);
}
function eye(P, f, c, u, v, n, a, b, col = 1) {
const G = P.of(f), D = P.of('loom'), fl = dot(cross(u, v), n) < 0; G.step = [9, 9]; D.step = [9, 9];
loops(G, [stad(c, u, v, n, a + 0.012, b + 0.012, 0.0004), stad(c, u, v, n, a + 0.006, b + 0.006, 0.0042), stad(c, u, v, n, a, b, 0.0042), stad(c, u, v, n, a - 0.002, b - 0.002, -0.002)], (k) => [0.8, 1.2, 1.1, 0.45][k] * col, fl);
D.fan(add3(c, n, -0.002), stad(c, u, v, n, a - 0.002, b - 0.002, -0.002), !fl, 0.5);
}
const rivet = (G, at, n, r = 0.0042) => G.lathe(at, n, [[r, 0], [r, r * 0.25], [r * 0.7, r * 0.6], [r * 0.1, r * 0.72]], { seg: 6, caps: false, col: (k) => [0.6, 0.95, 1.15, 1.2][k] });
function stripped(P, C, side, half) {
const L = lay(C), { S, B, K, Wh, zS, yF, wall, zFW, zSh, yC, zR0, zP0, zB, yP, ySill, sx } = L, { hb, ht, wS, yT, toe, rise, xi, hump } = forms(C), d0 = B.doors[0], d1 = B.doors[1];
const pn = P.of('pan'), sa = P.of('satin'), st = P.of('steel'), rb = P.of('rubber'), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], belt = (z) => S.belt(z);
const zf = []; for (let z = zFW; z > zR0 + 0.04; z -= z > zFW - 0.24 ? 0.035 : 0.09) zf.push(z); for (let k = 0; k <= 6; k++) zf.push(lerp(zR0, zP0, k / 6));
const fl = zf.map((z) => {
const w = wS(z), T = yT(z) - yF, t = toe(z), r = rise(z);
const h = [[wall(z) + 0.004, 0.105, 0.6], [w, 0.105, 0.66], [w, 0.03, 0.56], [w - 0.022, 0, 0.74], [(w + hb) / 2 + 0.06, 0, 0.9], [(w + hb) / 2 - 0.06, 0, 0.9], [hb + 0.03, 0, 0.76], [hb, 0.028, 0.6], [ht + 0.012, T - 0.022, 0.78], [ht - 0.014, T, 0.98], [0, T, 1.02]];
const row = [...h, ...h.slice(0, -1).reverse().map(([x, y, c]) => [-x, y, c])];
return row.map(([x, dy, c]) => [x, lerp(yF + Math.max(dy, t), yP, r), z, c * (1 - 0.3 * t / 0.27) * lerp(1, 0.84, Math.sin(r * PI))]);
});
pn.step = [2, 2]; pn.grid(fl, true, (k, m) => fl[k][m][3]);
const zp = []; for (let z = zP0; z > zB + 0.03; z -= 0.065) zp.push(z); zp.push(zB);
const xq = (z) => { const w = wall(z) - 0.004; return [w, w - 0.03, xi + 0.04, xi, xi - 0.035, xi - 0.1, 0.3, 0.1].filter((x, i, a) => i === 0 || x < a[i - 1] - 0.004); };
const nq = xq(zP0).length, pf = zp.map((z) => { let h = xq(z); while (h.length < nq) h.splice(1, 0, (h[0] + h[1]) / 2); h = h.slice(0, nq); return [...h, ...h.slice().reverse().map((x) => -x)].map((x) => { const u = hump(x, z); return [x, yP + u, z, 0.96 - 0.2 * ss(0, 0.1, u) + 0.06 * ss(0.3, 0.1, Math.abs(x))]; }); });
pn.grid(pf, true, (k, m) => pf[k][m][3] * lerp(1, 0.78, ss(zB + 0.25, zB, zp[k])));
{ const yt = S.shoulder(zB) - 0.05, w = wall(zB) - 0.004; pn.grid([[yP, 0], [yP + 0.03, -0.012], [lerp(yP, yt, 0.6), -0.03], [yt, -0.05]].map(([y, dz]) => [1, 0.5, 0, -0.5, -1].map((q) => [q * w, Math.max(y, yP + hump(q * w, zB) * (y < yP + 0.05 ? 1 : 0)), zB + dz])), true, (k) => [0.6, 0.7, 0.76, 0.66][k]);
if (yt - yP > 0.2) for (const q of [0.45, -0.45]) eye(P, 'pan', [q * w, lerp(yP, yt, 0.55), zB - 0.027 + 0.004], X, unit([0, 1, -0.07]), [0, 0.07, 1], 0.07, 0.03, 0.7); }
pn.step = [9, 9]; rb.step = [9, 9];
for (const s of [1, -1]) {
const xc = s * (wS(zS) + hb) / 2, zEnd = zFW - 0.3;
for (const dx of [-0.105, 0, 0.105]) { rib(pn, [xc + dx, yF, zS - 0.01], [xc + dx, yF, zS + 0.35], 0.04, 0.007, Y); if (zEnd - (zS + 0.5) > 0.12) rib(pn, [xc + dx, yF, zS + 0.5], [xc + dx, yF, zEnd], 0.04, 0.007, Y); }
for (const [dx, z] of [[0.052, zS + 0.43], [-0.052, lerp(zS + 0.5, zEnd, 0.6)]]) rb.lathe([xc + dx, yF, z], Y, [[0.021, 0], [0.021, 0.003], [0.014, 0.0055], [0.004, 0.0048], [0.0005, 0.0052]], { seg: 14, caps: false, col: (k) => [1.3, 2, 2.4, 1.8, 2.2][k] });
const za = zP0 - 0.1, zb = Math.max(zB + 0.14, zP0 - 0.72); if (za - zb > 0.2) for (const x of [0.29, 0.385]) if (x < xi - 0.16) rib(pn, [s * x, yP, za], [s * x, yP, zb], 0.036, 0.006, Y, 0.95);
}
const strip = (s, za, zb, n, lo, shade) => { const rows = range(n + 1, (k) => { const z = lerp(za, zb, k / n), y0 = lo(z), y1 = belt(z) - 0.004, w = wall(z) + 0.004; return [[w - 0.012, y0, 0.6], [w, y0 + 0.018, 0.78], [w, lerp(y0, y1, 0.5), 0.92], [w, y1 - 0.03, 0.96], [w - 0.012, y1 - 0.008, 1.1], [w + 0.01, y1 + 0.006, 0.7]].map(([x, y, c]) => [s * x, y, z, c]); }); pn.step = [1, 1]; pn.grid(rows, s < 0, (k, m) => rows[k][m][3] * shade); };
const lowQ = (z) => lerp(yF + 0.105, yP, rise(z)) + (z < zP0 ? hump(wall(z), z) : 0) - 0.012;
for (const s of side === 0 ? [1, -1] : [1]) {
strip(s, zFW - 0.01, d0, 3, () => ySill - 0.01, 0.74); strip(s, d1, zB, 9, lowQ, 0.74); strip(s, d0, d1, 8, () => ySill + 0.006, 0.8);
const xw = (z) => s * (wall(z) + 0.004), dl = d0 - d1, zc = (d0 + d1) / 2, yb = belt(zc), ry = s > 0 ? -PI / 2 : PI / 2, n = [-s, 0, 0];
{ const zq = lerp(d1, zB, 0.3), y0 = lowQ(zq), y1 = belt(zq); if (y1 - y0 > 0.2 && d1 - zB > 0.3) eye(P, 'pan', [xw(zq) - s * 0.001, lerp(y0, y1, 0.55), zq], Z, Y, n, 0.035, 0.035, 0.74); }
const h0 = ySill + 0.07, h1 = yb - 0.045, zA = d0 - 0.075, zB2 = d1 + 0.075, xs = (z) => xw(z) - s * 0.005;
sa.step = [3, 3]; sa.grid(range(7, (k) => { const z = lerp(zA, zB2, k / 6); return [h0, lerp(h0, h1, 0.33), lerp(h0, h1, 0.67), h1].map((y) => [xs(z), y, z]); }), s < 0, (k, m) => (0.6 + 0.1 * Math.sin(k * 1.3 + m)) * (k === 0 || k === 6 || m === 0 || m === 3 ? 0.8 : 1));
st.step = [9, 9]; for (let k = 0; k <= 9; k++) { const z = lerp(zA - 0.014, zB2 + 0.014, k / 9); for (const y of [h0 + 0.014, h1 - 0.014]) rivet(st, [xs(z) - s * 0.0005, y, z], n); } for (let k = 1; k < 4; k++) for (const z of [zA - 0.014, zB2 + 0.014]) rivet(st, [xs(z) - s * 0.0005, lerp(h0 + 0.014, h1 - 0.014, k / 4), z], n);
for (let k = 0; k < 3; k++) { const z = lerp(zA - 0.16, zB2 + 0.16, k / 2); eye(P, 'satin', [xs(z) - s * 0.0006, h0 + 0.085, z], Z, Y, n, 0.045, 0.045, 0.52); }
{ const zs = lerp(zA, zB2, 0.3), ya = h1 - 0.05, yb2 = h1 - 0.2, sp = P.of('strap'), pts = range(9, (k) => { const t = k / 8; return [xs(zs) - s * (0.003 + 0.034 * Math.sin(t * PI) ** 0.8), lerp(ya, yb2, t), zs]; });
sp.step = [9, 9]; sp.grid(pts.map((p) => [[p[0], p[1], p[2] + 0.017], [p[0], p[1], p[2] - 0.017]]), s < 0, (k) => 0.8 + 0.35 * Math.sin(k / 8 * PI)); sp.grid(pts.map((p) => [[p[0] + s * 0.0025, p[1], p[2] + 0.017], [p[0] + s * 0.0025, p[1], p[2] - 0.017]]), s > 0, () => 0.5);
for (const y of [ya + 0.004, yb2 - 0.004]) { sa.step = [9, 9]; sa.block(0.004, 0.034, 0.042, [xs(zs) - s * 0.004, y, zs], { e: 0.001, col: 1.2 }); st.bolt([xs(zs) - s * 0.006, y, zs], n, 0.0068, 0.95); } }
{ const zl = zA - 0.03, yl = h1 - 0.07; st.tube([[xs(zl) - s * 0.012, yl, zl], [xs(zl) - s * 0.012, yl, zl - 0.2]], 0.003, { seg: 5, col: 0.8 }); st.lathe([xs(zl) - s * 0.012, yl, zl - 0.2], n, [[0.012, -0.003], [0.015, 0], [0.012, 0.003], [0.009, 0], [0.012, -0.003]], { seg: 12, caps: false, col: 0.9 }); }
}
if (side !== 0) strip(-1, zFW - 0.01, d0, 3, () => ySill - 0.01, 0.74);
{ const hc = 0.083, zh0 = zSh - 0.125, zl0 = zS + 0.02, top = [[zSh + 0.155, yT(zSh + 0.155) + 0.002], [zSh + 0.118, yC], [zSh + 0.118, yC], [zh0, yC], [zh0, yC], [zh0 - 0.03, yC - 0.018], [zh0 - 0.03, yC - 0.018], [zl0 + 0.03, yC - 0.018], [zl0 + 0.03, yC - 0.018], [zl0 + 0.008, yT(zl0) + 0.002]];
const rows = top.map(([z, y]) => { const yb = Math.min(y - 0.002, yT(z) - 0.022); return [[hc + 0.016, yb, 0.5], [hc + 0.002, yb + 0.002, 0.62], [hc, y - 0.005, 0.8], [hc, y - 0.005, 0.8], [hc - 0.005, y, 1.02], [-hc + 0.005, y, 1.02], [-hc, y - 0.005, 0.8], [-hc, y - 0.005, 0.8], [-hc - 0.002, yb + 0.002, 0.62], [-hc - 0.016, yb, 0.5]].map(([x, yy, c]) => [x, yy, z, c]); });
sa.step = [2, 9]; sa.grid(rows, true, (k, m) => rows[k][m][3] * 0.78);
st.step = [9, 9]; for (const s of [1, -1]) for (let k = 0; k <= 5; k++) { const z = lerp(zl0 + 0.05, zSh + 0.1, k / 5); rivet(st, [s * (hc + 0.0005), yT(z) - 0.004, z], [s, 0, 0], 0.0045); } }
{ const x = -(hb + 0.022), lo = P.of('loom'), wi = P.of('wire'), za = zFW - 0.2, zb = zR0 + 0.025, path = [[x - 0.03, yF + 0.2, zFW - 0.07], [x - 0.012, yF + 0.07, za + 0.03], [x, yF + 0.011, za - 0.06], [x, yF + 0.011, lerp(za, zb, 0.5)], [x, yF + 0.011, zb + 0.07], [x, yF + 0.03, zb], [x, lerp(yF, yP, rise(zb - 0.05)) + 0.006, zb - 0.05]];
lo.step = [9, 9]; lo.tube(path, 0.0078, { seg: 7, smooth: 40, col: (k, m) => 1.5 + 0.6 * Math.cos(m / 7 * 2 * PI - 1.2) });
wi.step = [9, 9]; wi.tube(path.map(([px, py, pz]) => [px - 0.011, py - 0.003, pz]), 0.003, { seg: 5, smooth: 40, col: 1 });
sa.step = [9, 9]; for (let k = 0; k < 4; k++) { const z = lerp(za - 0.1, zb + 0.1, k / 3); sa.grid(range(7, (i) => { const g = i / 6 * PI; return [[x - 0.006 + Math.cos(g) * 0.0155, yF + 0.002 + Math.sin(g) * 0.019, z + 0.008], [x - 0.006 + Math.cos(g) * 0.0155, yF + 0.002 + Math.sin(g) * 0.019, z - 0.008]]; }), false, () => 0.85); sa.block(0.022, 0.003, 0.016, [x + 0.02, yF + 0.0025, z], { e: 0.0008, col: 0.8 }); st.step = [9, 9]; st.bolt([x + 0.022, yF + 0.004, z], Y, 0.0042, 0.9); sa.step = [9, 9]; }
const e = path[path.length - 1], sl = unit([0, 0.05, -(lerp(yF, yP, rise(zb - 0.07)) - lerp(yF, yP, rise(zb - 0.03)))]); rb.step = [9, 9]; rb.lathe(e, [0, sl[1], Math.abs(sl[2])], [[0.016, -0.004], [0.016, 0], [0.011, 0.004], [0.008, 0.004]], { seg: 12, caps: false, col: (k) => [1.4, 2.1, 2.5, 1.5][k] }); }
{ const z0 = zS + 0.54, z1 = Math.min(z0 + 0.3, zFW - 0.29), len = z1 - z0; if (len > 0.16) { const x = -(hb + 0.09), R = 0.044, y = yF + R + 0.014, rd = P.of('red'), bk = P.of('loom');
rd.step = [3, 4]; rd.lathe([x, y, z0], Z, [[0.001, 0], [0.03, 0.002], [R, 0.014], [R, len * 0.4], [R, len * 0.76], [0.034, len * 0.84], [0.019, len * 0.88]], { seg: 20, caps: false, col: (k) => [0.6, 0.8, 1, 1, 1, 0.9, 0.7][k] });
bk.step = [9, 9]; bk.lathe([x, y, z0 + len * 0.88], Z, [[0.019, 0], [0.021, 0.005], [0.021, 0.028], [0.012, 0.032], [0.001, 0.032]], { seg: 10, caps: false, col: (k) => [1.2, 1.8, 1.8, 1.5, 1.4][k] });
bk.block(0.016, 0.009, 0.08, [x, y + 0.032, z0 + len * 0.88 - 0.012], { rx: 0.22, e: 0.002, col: 2.2 }); bk.block(0.014, 0.008, 0.06, [x, y + 0.02, z0 + len * 0.88 - 0.016], { rx: -0.1, e: 0.002, col: 1.6 });
bk.tube([[x - 0.018, y, z0 + len * 0.9], [x - 0.046, y - 0.004, z0 + len * 0.86], [x - 0.052, y - 0.012, z0 + len * 0.6]], (t) => 0.0065 + (t > 0.85 ? 0.003 : 0), { seg: 6, smooth: 10, col: 1.7 });
const di = P.of('wire'); di.step = [9, 9]; di.lathe([x + 0.021, y + 0.006, z0 + len * 0.88 + 0.014], [1, 0.3, 0], [[0.011, 0], [0.011, 0.004], [0.001, 0.0045]], { seg: 10, caps: false, col: 0.9 });
sa.step = [9, 4]; for (const t of [0.2, 0.6]) { const z = z0 + len * t; sa.lathe([x, y, z], Z, [[R + 0.0012, -0.012], [R + 0.003, -0.01], [R + 0.003, 0.01], [R + 0.0012, 0.012]], { seg: 20, caps: false, col: (k) => [0.5, 0.75, 0.75, 0.5][k] }); sa.block(0.012, 0.016, 0.014, [x - R - 0.006, y + 0.01, z], { e: 0.002, col: 0.9 }); sa.block(0.085, y - R - yF + 0.004, 0.026, [x, (yF + y - R) / 2 + 0.002, z], { e: 0.002, col: 0.55 }); }
} }
cage(P, C, side, half);
}
function cage(P, C, side, only) {
const sides = only === 'near' ? [side] : only === 'far' ? [-side] : [1, -1];
const L = lay(C), { S, K, zP0, zB, yP, wall } = L, { xi, hump } = forms(C), cg = P.of('cage'), st = P.of('steel'), r = 0.0225, Y = [0, 1, 0];
const zf = zP0 - 0.055, room = zf - zB, lean = clamp(room * 0.13, 0.01, 0.075), zt = zf - lean, inC = (z) => clamp(z, K.deck + 0.002, K.screen - 0.002);
const cr = S.cabRing(inC(zt)), wR = cr[2][0], xk = Math.max(0.3, wR - 0.105), ringY = (x) => { for (let i = cr.length - 1; i > 0; i--) { const [x1, y1] = cr[i], [x0, y0] = cr[i - 1]; if (x <= x0 && x >= x1) return lerp(y1, y0, (x - x1) / (x0 - x1 || 1)); } return cr[2][1]; };
const yT = Math.min(ringY(xk), ringY(xk * 0.5), ringY(0)) - 0.083, xf = wall(zf) - 0.092, yb = S.belt(inC(zf)) - 0.03;
const foot = (x, z) => { let h = 0; for (const [dx, dz] of [[0.06, 0.05], [-0.06, 0.05], [0.06, -0.05], [-0.06, -0.05], [0, 0]]) h = Math.max(h, hump(x + dx, z + dz)); const y = yP + h;
if (h > 0.004) { cg.step = [9, 9]; cg.block(0.1, h + 0.004, 0.085, [x, yP + h / 2 - 0.002, z], { e: 0.003, col: 0.62 }); }
cg.step = [9, 9]; cg.block(0.132, 0.008, 0.112, [x, y + 0.004, z], { rx: 0, e: 0.002, r: 0, col: 0.8 }); st.step = [9, 9]; for (const [dx, dz] of [[0.05, 0.041], [-0.05, 0.041], [0.05, -0.041], [-0.05, -0.041]]) st.bolt([x + dx, y + 0.008, z + dz], Y, 0.0062, 0.95);
return y + 0.008; };
const weld = (p, d, back = r) => { cg.step = [9, 9]; cg.lathe(add3(p, d, back - 0.004), d, [[r + 0.0005, 0], [r + 0.0052, 0.004], [r + 0.0058, 0.008], [r + 0.0005, 0.013]], { seg: 14, caps: false, col: (k, m) => [0.6, 0.78, 0.74, 0.6][k] * (m & 1 ? 1 : 0.86) }); };
const shade = (k, m) => 0.84 + 0.2 * Math.cos((m / 12) * 2 * PI + 0.6);
const [yF0] = sides.map((s) => foot(s * xf, zf));
const zAt = (y) => lerp(zf, zt, clamp((y - yF0) / Math.max(0.1, yT - yF0), 0, 1)), half = [[xf, yF0, zf], [xf - 0.012, yb, zAt(yb)], [xk, yT, zt]];
const hoop = fillet([...half, ...half.slice().reverse().map(([x, y, z]) => [-x, y, z])], 0.14, 8);
const top = [0, yT, zt], arc = (s) => (s > 0 ? [...hoop.filter((p) => p[0] > 0), top] : [top, ...hoop.filter((p) => p[0] < 0)]);
cg.step = [3, 3]; if (only) cg.tube(arc(sides[0]), r, { seg: 12, col: shade }); else cg.tube(hoop, r, { seg: 12, caps: false, col: shade });
for (const s of sides) weld([s * xf, yF0, zf], unit(sub(half[1], half[0])).map((v, j) => (j === 0 ? s * v : v)), 0);
const on = (y) => { for (let i = 1; i < hoop.length; i++) if (hoop[i][1] >= y) { const a = hoop[i - 1], b = hoop[i]; return lerp3(a, b, (y - a[1]) / (b[1] - a[1] || 1)); } return hoop[0]; };
const yH = Math.max(Math.min(yP + 0.37, yT - 0.2), Math.min(yP + 0.345, yT - 0.085)),
hL = on(yH), hR = [-hL[0], hL[1], hL[2]];
cg.step = [3, 3]; cg.tube(only ? [sides[0] > 0 ? hL : hR, [0, hL[1], hL[2]]] : [hL, hR], r * 0.9, { seg: 12, caps: !!only, col: shade }); for (const s of sides) weld(s > 0 ? hL : hR, [-s, 0, 0]);
st.step = [9, 9]; for (const s of sides) for (const dx of [-0.085, 0.085]) { const x = s * L.sx + dx; st.block(0.03, 0.03, 0.006, [x, yH - r * 0.9 - 0.008, hL[2] + 0.002], { r: 0.012, e: 0.001, col: 0.75 }); P.of('loom').step = [9, 9]; P.of('loom').lathe([x, yH - r * 0.9 - 0.012, hL[2] - 0.002], [0, 0, 1], [[0.0065, 0], [0.0065, 0.0085]], { seg: 10, col: 0.5 }); }
for (const s of sides) {
const k = [s * xk, yT, zt], a = lerp3(k, [s * half[1][0], half[1][1], half[1][2]], 0.21 / dist(half[2], half[1])), b = [s * (xk - 0.2), yT, zt], n = unit(cross(sub(a, k), sub(b, k))), kk = lerp3(k, lerp3(a, b, 0.5), 0.32);
cg.step = [9, 9]; cg.plate([a, kk, b].map((p) => add3(p, n, -0.0025)), n.map((v) => v * 0.005), 0.72, 0.0008);
const c = lerp3(lerp3(a, b, 0.5), kk, 0.46), u = unit(sub(b, a)), v = unit(cross(n, u));
for (const e of [1, -1]) { const nn = n.map((q) => q * e); loops(cg, [stad(add3(c, nn, 0.0025), u, v, nn, 0.031, 0.031, 0, 6), stad(add3(c, nn, 0.0025), u, v, nn, 0.026, 0.026, 0.004, 6), stad(add3(c, nn, 0.0025), u, v, nn, 0.021, 0.021, 0.004, 6)], (q) => [0.7, 1.05, 0.9][q], dot(cross(u, v), nn) < 0); P.of('loom').step = [9, 9]; P.of('loom').fan(add3(c, nn, 0.0045), stad(add3(c, nn, 0.0045), u, v, nn, 0.021, 0.021, 0, 6), dot(cross(u, v), nn) > 0, 0.4); }
}
const zs = Math.max(zB + 0.085, zt - 0.62);
if (zt - zs > 0.2) for (const s of sides) {
const tp = on(yT - 0.055), xs = Math.min(xi - 0.03, wall(inC(zs)) - 0.105, tp[0] + 0.06), a = [s * tp[0], tp[1], tp[2]], yS = foot(s * xs, zs), b = [s * xs, yS, zs], d = unit(sub(b, a));
cg.step = [3, 3]; cg.tube([add3(a, d, r * 0.6), b], r * 0.9, { seg: 12, caps: false, col: shade }); weld(a, d, r * 0.9); weld(b, d.map((v) => -v), 0);
}
}
function bench(P, C) {
const L = lay(C), { zP0, zB, yP, wall } = L, { xi } = forms(C); if (!L.long) return;
const bn = P.of('bench'), x0 = 0.255, x1 = Math.min(xi - 0.045, wall(zP0 - 0.3) - 0.16), za = zP0 - 0.035, zb = Math.max(zB + 0.2, zP0 - 0.5); if (x1 - x0 < 0.2) return;
for (const s of [1, -1]) {
const xc = s * (x0 + x1) / 2, hw = (x1 - x0) / 2, pad = (c, u, v, n, a, b, h, sw) => { const rows = [[1, 0, 0.55], [1.0, 0.45, 0.75], [0.94, 0.85, 0.95], [0.8, 1, 1.08], [0.4, 1.04, 1.0], [0.02, 1.04, 0.95]].map(([k, q, sh]) => { const o = []; for (const [ex, ey] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (let i = 0; i <= 4; i++) { const g = ([[1, 1], [-1, 1], [-1, -1], [1, -1]].findIndex(([p, q2]) => p === ex && q2 === ey) + i / 4) * PI / 2, rr = Math.min(a, b) * 0.34; o.push([0, 1, 2].map((j) => c[j] + u[j] * (ex * (a - rr) + Math.cos(g) * rr) * k + v[j] * (ey * (b - rr) + Math.sin(g) * rr) * k + n[j] * h * q)); } return o; }); bn.step = [2, 5]; loops(bn, rows, (k2) => [0.55, 0.75, 0.95, 1.08, 1.0, 0.95][k2] * sw, dot(cross(u, v), n) < 0); };
pad([xc, yP, (za + zb) / 2], [1, 0, 0], [0, 0, 1], [0, 1, 0], hw, (za - zb) / 2, 0.06, 1);
const tb = unit([0, 1, -0.32]), nb = unit([0, 0.32, 1]); pad(add3([xc, yP + 0.05, zb - 0.02], tb, 0.1), [1, 0, 0], tb, nb, hw - 0.01, 0.115, 0.06, 0.92);
}
}
export function bare(C, lv = 0, side = -1, half = null) {
if (lv < 2) { const P = soft(C, side); P.name = 'bare'; bench(P, C); return P; }
const P = new Part('bare'); if (half === 'near') cage(P, C, side, half); else stripped(P, C, side, half); return P;
}

