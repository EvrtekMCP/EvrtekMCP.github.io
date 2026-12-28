
import { Part, lerp } from './kit.js?v=1.5.2-t1';
import { bar, bellows, mirrored } from './corner.js?v=1.5.2-t1';
import { lay, ringOf, teeth, add3 } from './underlay.js?v=1.5.2-t1';
const PI = Math.PI, X = [1, 0, 0], Y = [0, 1, 0];
const N = 36, G0 = 2 / N * PI * 2, WIN = [32, 36];
function loft(P, fin, o, e, st, { col = 1, win = null, th = 0.011, cut = 'alu', step = 4 } = {}) {
const at = (s, k = 0) => ringOf([o[0] + e[0] * s[0], o[1] + e[1] * s[0] + s[4], o[2] + e[2] * s[0]], X, Y, s[1] - k, s[2] - k, N, s[3], G0);
const sh = (m) => 0.8 + 0.2 * Math.max(-0.4, Math.sin(G0 + m / N * PI * 2)), cf = (k, m) => (Array.isArray(col) ? col.map((v) => v * sh(m)) : col * sh(m));
let G = P.of(fin); G.step = [1, step];
if (!win) { G.grid(st.map((s) => at(s)), false, cf); return; }
const a = st.findIndex((s) => s[0] >= win[0] - 1e-6), b = st.findIndex((s) => s[0] >= win[1] - 1e-6);
G.grid(st.slice(0, a + 1).map((s) => at(s)), false, cf); G.grid(st.slice(b).map((s) => at(s)), false, cf);
G.grid(st.slice(a, b + 1).map((s) => at(s).slice(0, WIN[0] + 1)), false, cf);
G = P.of(cut); G.step = [1, 1];
for (const k of WIN) G.grid(st.slice(a, b + 1).map((s) => [at(s)[k], at(s, th)[k]]), false, () => 1);
G.step = [9, 1]; for (const i of [a, b]) G.grid([at(st[i]).slice(WIN[0]), at(st[i], th).slice(WIN[0])], false, () => 1);
G = P.of('plastic'); G.step = [9, 9]; G.grid(st.slice(a, b + 1).map((s) => at(s, th).slice(0, WIN[0] + 1)), true, (k, m) => 0.3 + 0.5 * Math.abs(m - WIN[0] / 2) / WIN[0]); G.grid(st.slice(a - 1, a + 1).map((s) => at(s, th)), true, () => 0.42); G.grid(st.slice(b, b + 2).map((s) => at(s, th)), true, () => 0.42);
for (const i of [a - 1, b + 1]) { const s = st[i]; G.fan([o[0] + e[0] * s[0], o[1] + s[4], o[2] + e[2] * s[0]], at(s, th).slice(0, N), false, 0.36); }
}
function gear(P, fin, c, e, r, w, col = 1) {
const G = P.of(fin); G.step = [1, 9]; G.lathe(c, e, [[0.017, 0], [r - 0.0045, 0], [r - 0.0045, w], [0.017, w]], { seg: 20, caps: false, col: col * 0.8 });
teeth(G, c, e, r - 0.0045, 0, r - 0.0045, w, 0.0045, Math.max(10, Math.round(r * 2 * PI / 0.0125)), col);
}
function gears(P, o, e, t0, t1, dy) {
const up = dy + 0.042, dn = dy - 0.048, D = 0.09, at = (t, y) => [o[0] + e[0] * t, o[1] + y, o[2] + e[2] * t], n = 6, w = (t1 - t0) / n;
let G = P.of('steel'); G.step = [9, 4]; for (const y of [up, dn]) G.lathe(at(t0 - 0.012, y), e, [[0.012, 0], [0.012, t1 - t0 + 0.024]], { seg: 10, caps: false, col: 0.75 });
const R = [0.053, 0.047, 0.042, 0.05, 0.038, 0.045];
for (let i = 0; i < n; i++) { const t = t0 + i * w + w * 0.02, r = R[i];
const g = i % 2 === 0; gear(P, g ? 'gold' : 'chrome', at(t, up), e, r, w * 0.7, g ? 1 : 0.92); gear(P, g ? 'chrome' : 'gold', at(t, dn), e, D - r + 0.0035, w * 0.7, g ? 0.92 : 1);
if (i < n - 1) { G = P.of('steel'); G.step = [1, 9]; for (const y of [up, dn]) G.lathe(at(t + w * 0.7, y), e, [[0.014, 0], [0.024, 0], [0.024, w * 0.3], [0.014, w * 0.3]], { seg: 12, caps: false, col: 0.6 }); } }
}
export function gearbox(C, lv = 0, side = 1) {
const P = new Part('gearbox'), L = lay(C), { tail: o, e, ya } = L, close = lv >= 2;
const fin = 'plastic', cc = close ? [6.0, 6.0, 6.25] : [4.0, 3.75, 3.45], bf = close ? 'violet' : 'steel', bc = close ? 1 : 0.55, at = (t, up = 0, x = 0) => [o[0] + x, o[1] + up, o[2] + e[2] * t], back = [0, 0, -e[2]], fwd = [0, 0, e[2]];
const dy = -0.018, MW = 0.098, MH = 0.124, SQ = 0.45, main = (t) => [t, MW, MH, SQ, dy], ring = (t, k = 0) => ringOf(at(t, dy), X, Y, MW + k, MH + k, N, SQ, G0);
let G, m0, m1, wt;
if (!L.rear) {
m0 = 0.245; m1 = 0.615; wt = [0.28, 0.58];
loft(P, fin, o, e, [[0.012, 0.044, 0.044, 0, 0], [0.02, 0.056, 0.056, 0, 0], [0.09, 0.059, 0.059, 0, 0], [0.16, 0.062, 0.062, 0, 0], [0.2, 0.078, 0.086, 0.15, -0.006], [0.235, 0.094, 0.118, 0.4, -0.016], main(m0), main(0.262)], { col: cc });
loft(P, fin, o, e, [main(0.262), main(wt[0]), main(0.355), main(0.43), main(0.505), main(wt[1]), main(0.598), main(m1)], { col: cc, win: close ? wt : null });
loft(P, fin, o, e, [main(m1), [m1, MW + 0.011, MH + 0.011, SQ, dy], [m1 + 0.018, MW + 0.011, MH + 0.011, SQ, dy], [m1 + 0.018, 0.1, 0.122, 0.4, -0.016], [0.66, 0.124, 0.132, 0.12, -0.008], [0.72, 0.15, 0.152, 0, -0.003], [0.775, 0.168, 0.168, 0, 0], [0.782, 0.187, 0.187, 0, 0], [0.8, 0.187, 0.187, 0, 0]], { col: cc });
G = P.of('steel'); G.step = [1, 4]; G.lathe(o, e, [[0.02, -0.002], [0.042, 0], [0.042, 0.012], [0.03, 0.014]], { seg: 16, col: close ? 1 : 0.7 });
G = P.of(fin); G.block(0.058, 0.05, 0.09, at(0.115, 0.072), { e: 0.006, col: cc }); G = P.of('rubber'); G.step = [2, 6]; bellows(G, at(0.115, 0.096), Y, 0.03, 0.016, 0.036, 2);
G = P.of('steel'); G.step = [1, 4]; G.lathe(at(0.115, 0.13), Y, [[0.007, 0], [0.007, 0.03]], { seg: 8, col: 0.8 });
G = P.of('plastic'); G.step = [1, 4]; G.lathe(at(0.075, 0.012, -0.055), [-1, 0.25, 0], [[0.014, 0], [0.014, 0.022], [0.01, 0.024], [0.01, 0.04]], { seg: 10, col: 0.8 });
G = P.of(bf); for (let k = 0; k < 10; k++) { const g = (k + 0.5) / 10 * PI * 2; G.bolt(at(0.782, Math.sin(g) * 0.177, Math.cos(g) * 0.177), back, 0.007, bc); }
{ const R = ring(m1, 0.0045); for (let k = 1; k < N; k += 4) G.bolt(R[k], back, 0.0062, bc); }
G = P.of(fin); for (const g of [0.5, 1.2, PI - 1.2, PI - 0.5, PI + 0.6, -0.6]) bar(G, at(0.642, Math.sin(g) * 0.112, Math.cos(g) * 0.112), at(0.776, Math.sin(g) * 0.166, Math.cos(g) * 0.166), 0.012, 0.016, [Math.cos(g), Math.sin(g), 0], Array.isArray(cc) ? cc.map((v) => v * 0.92) : cc * 0.92, 0.003);
G = P.of('satin'); G.step = [1, 4]; G.lathe(at(0.6, 0.03, -0.137), fwd, [[0.012, 0], [0.017, 0.004], [0.017, 0.06], [0.012, 0.064]], { seg: 10, col: 0.7 });
G = P.of('rubber'); G.step = [2, 6]; bellows(G, at(0.664, 0.03, -0.137), fwd, 0.015, 0.011, 0.034, 3);
} else {
m0 = 0.06; m1 = 0.43; wt = [0.1, 0.4];
loft(P, fin, o, e, [[0, 0.03, 0.034, 0, -0.01], [0.006, 0.05, 0.058, 0.1, -0.012], [0.03, 0.082, 0.102, 0.35, -0.016], [0.05, 0.094, 0.119, 0.42, dy], main(m0), main(0.082)], { col: cc });
loft(P, fin, o, e, [main(0.082), main(wt[0]), main(0.175), main(0.25), main(0.325), main(wt[1]), main(0.416), main(m1)], { col: cc, win: close ? wt : null });
loft(P, fin, o, e, [main(m1), [m1, MW + 0.011, MH + 0.011, SQ, dy], [m1 + 0.018, MW + 0.011, MH + 0.011, SQ, dy], [m1 + 0.018, 0.1, 0.122, 0.4, -0.016], [m1 + 0.05, 0.105, 0.128, 0.3, -0.02]], { col: cc });
G = P.of(bf); { const R = ring(m1 + 0.018, 0.0045); for (let k = 1; k < N; k += 4) G.bolt(R[k], back, 0.0062, bc); } { const R = ring(m0 - 0.004, -0.012); for (let k = 3; k < N; k += 6) G.bolt(R[k], fwd.map((v) => -v), 0.006, bc); }
const b0 = [0, ya, L.zr - 0.118];
loft(P, fin, b0, e, [[-0.03, 0.118, 0.124, 0.2, -0.012], [0, 0.128, 0.13, 0.1, -0.006], [0.018, 0.15, 0.152, 0, 0], [0.028, 0.168, 0.168, 0, 0], [0.03, 0.187, 0.187, 0, 0], [0.042, 0.187, 0.187, 0, 0]], { col: cc });
for (let k = 0; k < 10; k++) { const g = (k + 0.5) / 10 * PI * 2; G.bolt([Math.cos(g) * 0.177, ya + Math.sin(g) * 0.177, b0[2] - 0.03], [0, 0, 1], 0.007, bc); }
G = P.of('rubber'); G.step = [2, 6]; bellows(G, at(0.004, 0.03), [0, 0, 1], 0.022, 0.013, 0.05, 3); G = P.of('steel'); G.step = [1, 4]; G.lathe(at(-0.04, 0.03), [0, 0, 1], [[0.008, 0], [0.008, 0.1]], { seg: 8, col: 0.8 });
}
{ const rc = Array.isArray(cc) ? cc.map((v) => v * 0.93) : cc * 0.93; G = P.of(fin);
for (const k of [5, 8, 11, 14, 17, 20, 24, 28]) { const a = ring(m0 + 0.022)[k], b = ring(m1 - 0.012)[k], n = ring(m0 + 0.022, 0.03)[k]; bar(G, a, b, 0.022, 0.008, [n[0] - a[0], n[1] - a[1], 0], rc, 0.003); }
if (!close) for (const k of [1, 34]) { const a = ring(m0 + 0.022)[k], b = ring(m1 - 0.012)[k]; bar(G, a, b, 0.022, 0.008, X, rc, 0.003); }
G.step = [9, 9]; const mid = (m0 + m1) / 2; G.grid([ring(mid - 0.005, 0), ring(mid - 0.004, 0.007), ring(mid + 0.004, 0.007), ring(mid + 0.005, 0)].map((r) => (close ? r.slice(0, WIN[0] + 1) : r)), false, () => rc); }
G = P.of(bf); { const t = m1 - 0.016, r = ring(t)[32]; G.bolt(r, X, 0.0105, bc); G.bolt(at((m0 + m1) / 2, dy - MH), [0, -1, 0], 0.011, bc); }
if (close) {
gears(P, o, e, wt[0] + 0.006, wt[1] - 0.006, dy);
G = P.of('steel'); G.step = [1, 9]; for (const t of [wt[0] - 0.004, wt[1] - 0.002]) for (const y of [dy + 0.042, dy - 0.048]) G.lathe(at(t, y), fwd, [[0.014, 0], [0.034, 0], [0.034, 0.006], [0.014, 0.006]], { seg: 16, col: 0.7 });
{ const A = ring(wt[0] - 0.006, 0.002), B = ring(wt[1] + 0.006, 0.002), V = P.of('violet'); for (const k of [WIN[0], WIN[1]]) { const d = k === WIN[0] ? -1 : 1, a = A[k].slice(), b = B[k].slice(); a[1] += d * 0.006; b[1] += d * 0.006; bar(V, a, b, 0.006, 0.012, X, 1, 0.002); }
for (const R of [A, B]) bar(V, [R[WIN[0]][0], R[WIN[0]][1] - 0.012, R[WIN[0]][2]], [R[WIN[1]][0], R[WIN[1]][1] + 0.012, R[WIN[1]][2]], 0.006, 0.012, X, 1, 0.002); }
G = P.of('violet'); for (const t of [wt[0] - 0.011, (wt[0] + wt[1]) / 2, wt[1] + 0.011]) for (const k of [31.4, 36.6]) { const R = ring(t), i = Math.floor(k), p = R[i % N].map((v, j) => lerp(v, R[(i + 1) % N][j], k - i)); G.bolt(p, X, 0.0052, 1); }
}
return side < 0 ? mirrored(P) : P;
}

