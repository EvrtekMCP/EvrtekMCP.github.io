
import { Part, PGeo, lerp, sub, add3, unit } from './kit.js?v=1.5.2-t1';
import { bar, bellows, mirrored, shade, CAST } from './corner.js?v=1.5.2-t1';
import { lay, into, shell, teeth, ringOf, bolts } from './underlay.js?v=1.5.2-t1';
import { gearbox } from './gearbox.js?v=1.5.2-t1';
import { exhaust } from './exhaust.js?v=1.5.2-t1';
export { lay };
const PI = Math.PI, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], BACK = [0, 0, -1];
const HAS = 0.8;
export function diff(C, lv = 0, side = 1) {
const P = new Part('diff'), L = lay(C), { D, nose, R, zr } = L, lsd = lv >= 1, two = lv >= 2, tr = L.rear, N = 40;
const hc = lsd ? [2.35, 2.35, 2.4] : [CAST * 0.92, CAST * 0.85, CAST * 0.78], cc = lsd ? 3.7 : 1.05;
const T0 = -0.75, T1 = 1.15;
const ff = lsd ? 'chrome' : 'steel', fc = lsd ? 1 : 0.55, nc = [nose[0], nose[1], zr + 0.24], cf = two ? 'violet' : 'plastic', cv = two ? 1 : cc;
let G;
const oct = (w, h, c, th) => { const cx = Math.cos(th), sy = Math.sin(th), ax = Math.abs(cx) + 1e-9, ay = Math.abs(sy) + 1e-9, t = Math.min(w / ax, h / ay, (w + h - c) / (ax + ay)); return [cx * t, sy * t]; };
const at = (s, th, z = s[0], inn = 0) => { const [, w, h, c, m = 0, r = 0, y0 = 0] = s, o = oct(w - inn, h - inn, c, th); return [D[0] + lerp(o[0], Math.cos(th) * (r - inn), m), D[1] + y0 + lerp(o[1], Math.sin(th) * (r - inn), m), D[2] + z]; };
const ring = (s, cut = false, z = s[0], inn = 0) => Array.from({ length: N + 1 }, (_, k) => at(s, cut ? lerp(T1, T0 + PI * 2, k / N) : k / N * PI * 2, z, inn));
const ny = nose[1] - R;
const LIP = [[-0.087, 0.13, 0.157, 0.05], [-0.075, 0.13, 0.157, 0.05]];
const BODY = [[-0.075, 0.118, 0.145, 0.046], [-0.03, 0.117, 0.143, 0.05, 0.08, 0.13], [0.03, 0.108, 0.128, 0.05, 0.4, 0.112, ny * 0.25], [0.085, 0.088, 0.098, 0.04, 0.75, 0.09, ny * 0.62], [0.13, 0.07, 0.07, 0.03, 1, 0.068, ny * 0.94], [0.175, 0.06, 0.06, 0.02, 1, 0.054, ny], [0.24, 0.05, 0.05, 0.02, 1, 0.05, ny]];
const COVER = [[-0.087, 0.13, 0.157, 0.05], [-0.093, 0.13, 0.157, 0.05], [-0.094, 0.121, 0.148, 0.048], ...(lsd ? [[-0.112, 0.104, 0.13, 0.044], [-0.122, 0.092, 0.118, 0.04]] : [[-0.11, 0.106, 0.132, 0.044], [-0.115, 0.094, 0.12, 0.04], [-0.116, 0.07, 0.094, 0.03], [-0.128, 0.058, 0.082, 0.026]])];
const zc = COVER[COVER.length - 1][0], mid = [D[0], D[1], D[2] + zc];
if (!tr) {
G = P.of('plastic'); G.step = [1, 5];
G.grid(LIP.map((s) => ring(s, lsd)), false, hc); G.grid([ring(LIP[1], lsd), ring(BODY[0], lsd)], false, hc); G.grid(BODY.map((s) => ring(s)), false, hc);
{ const rc = Array.isArray(hc) ? hc.map((v) => v * 0.9) : hc * 0.9; G.step = [9, 9];
for (const s of [1, -1]) G.grid(BODY.map((b) => { const p = at(b, s * PI / 2); return [[p[0] - 0.008, p[1] - s * 0.003, p[2]], [p[0] - 0.0045, p[1] + s * 0.012, p[2]], [p[0] + 0.0045, p[1] + s * 0.012, p[2]], [p[0] + 0.008, p[1] - s * 0.003, p[2]]]; }), false, rc);
for (const s of [1, -1]) G.grid(BODY.slice(3).map((b) => { const p = at(b, s > 0 ? 0 : PI); return [[p[0] - s * 0.003, p[1] - 0.008, p[2]], [p[0] + s * 0.011, p[1] - 0.0045, p[2]], [p[0] + s * 0.011, p[1] + 0.0045, p[2]], [p[0] - s * 0.003, p[1] + 0.008, p[2]]]; }), false, rc); }
G = P.of(cf); G.step = [1, 5]; G.grid(COVER.map((s) => ring(s, lsd)), false, lsd ? cv : (k) => (k >= 5 ? 1.45 : cc)); G.grid([ring(COVER[COVER.length - 1], lsd), Array(N + 1).fill(mid)], false, lsd ? cv : 1.45);
G = P.of('steel'); for (let k = 0; k < 10; k++) { const th = (k + 0.5) / 10 * PI * 2, t2 = th > PI ? th - PI * 2 : th; if (lsd && t2 > T0 - 0.08 && t2 < T1 + 0.08) continue; G.bolt(at([-0.093, 0.1235, 0.1505, 0.049], th), BACK, 0.0062, lsd ? 1 : 0.55); }
if (lsd) {
G = P.of('alu'); G.step = [9, 1];
for (const th of [T0, T1]) { const q = [[at(BODY[0], th), at(BODY[0], th, -0.075, 0.011)], ...[LIP[1], LIP[0], COVER[1]].map((s) => [at(s, th), at(BODY[0], th, s[0], 0.011)]), ...COVER.slice(2).map((s) => [at(s, th), at(s, th, s[0] + 0.008, 0.01)]), [mid, [mid[0], mid[1], mid[2] + 0.008]]]; G.grid(q, false, 1); }
G.step = [1, 9]; G.grid([0, 0.011].map((inn) => Array.from({ length: 13 }, (_, k) => at(BODY[0], lerp(T0, T1, k / 12), -0.075, inn))), false, 1);
G = P.of('plastic'); G.step = [9, 9]; G.grid([...BODY.slice(0, 4).map((s) => ring(s, false, s[0], 0.011)), Array(N + 1).fill([D[0], D[1] + ny * 0.7, D[2] + 0.1])], false, 0.5);
G = P.of(two ? 'chrome' : 'alu'); G.step = [8, 1];
for (const [x, y0, y1] of [[-0.08, -0.078, 0.078], [-0.057, -0.102, 0.102], [-0.034, -0.108, 0.108], [-0.011, -0.07, 0.108], [0.013, 0.05, 0.108], [0.013, -0.068, -0.03], [0.036, -0.108, -0.052]]) { const rows = [], n = 8;
for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n), hgt = 0.003 + 0.016 * Math.sin(i / n * PI) ** 0.35, p = (dx, t) => [D[0] + x + dx, D[1] + y, D[2] + zc + 0.001 - t]; rows.push([p(-0.0055, 0), p(-0.0035, hgt), p(0.0035, hgt), p(0.0055, 0)]); }
G.grid(rows, false, (k, m) => (m === 1 || m === 2 ? 1 : 0.7)); }
}
G = P.of('plastic'); G.step = [1, 4]; G.lathe(nc, Z, [[0.05, 0], [0.05, 0.01], [0.037, 0.015], [0.037, 0.03]], { seg: 20, caps: false, col: hc });
G = P.of(ff); G.step = [1, 4]; G.lathe(nc, Z, [[0.026, 0.027], [0.052, 0.03], [0.052, 0.043], [0.03, 0.045]], { seg: 20, col: fc });
G = P.of('steel'); for (let k = 0; k < 4; k++) { const g = (k + 0.5) / 4 * PI * 2; G.bolt([nc[0] + Math.cos(g) * 0.043, nc[1] + Math.sin(g) * 0.043, nc[2] + 0.03], BACK, 0.0055, 0.7); }
if (two) {
G = P.of('gold'); for (const y of [0.052, -0.04]) { const c = [D[0] - 0.075, D[1] + y, D[2] + zc - 0.004]; G.step = [1, 3]; G.lathe(c, BACK, [[0.017, 0], [0.017, 0.006], [0.012, 0.007], [0.012, 0.018]], { seg: 6, col: 1 }); G.bolt(add3(c, BACK, 0.018), BACK, 0.007, 0.9); }
const cz = zr - 0.262, cy = R - 0.118, cx = -0.165;
G = P.of('satin'); bar(G, [cx - 0.062, cy, cz], [cx + 0.062, cy, cz], 0.072, 0.03, Y, 0.55, 0.004);
G = P.of('alu'); for (let i = 0; i < 9; i++) bar(G, [cx - 0.05 + i * 0.0125, cy - 0.04, cz - 0.016], [cx - 0.05 + i * 0.0125, cy + 0.04, cz - 0.016], 0.004, 0.012, X, 0.95, 0.001);
G = P.of('plastic'); bar(G, [cx, cy - 0.036, cz + 0.006], [cx, R - 0.168, cz + 0.02], 0.05, 0.008, X, 1.1, 0.002); P.of('steel').bolt([cx, R - 0.156, cz + 0.02], Y, 0.006, 0.7);
for (const [y, py] of [[0.03, 0.05], [-0.03, -0.085]]) { const a = [cx + 0.07, cy + y, cz], b = [D[0] - 0.036, D[1] + py, D[2] + zc - 0.002];
G = P.of('chrome'); G.step = [1, 2]; G.tube([a, [a[0] + 0.03, a[1], a[2]], [b[0] - 0.02, lerp(a[1], b[1], 0.5), lerp(a[2], b[2], 0.4) - 0.03], add3(b, BACK, 0.032), add3(b, BACK, 0.012)], 0.0062, { seg: 6, smooth: 14, caps: false, col: (k) => (k % 2 ? 1 : 0.55) });
G = P.of('gold'); G.step = [1, 3]; G.lathe(b, BACK, [[0.01, 0], [0.01, 0.008], [0.008, 0.009], [0.008, 0.016]], { seg: 6 }); G.lathe(a, X, [[0.009, -0.004], [0.009, 0.01], [0.0075, 0.011], [0.0075, 0.016]], { seg: 6 }); }
}
} else {
const far = [[0.1, -0.105], [0.135, -0.092], [0.15, -0.072], [0.15, 0]], near = [[0.15, 0], [0.15, 0.072], [0.135, 0.092], [0.1, 0.105]];
G = P.of('plastic'); G.step = [1, 4]; G.lathe(D, X, far, { seg: 28, caps: false, col: hc });
if (lsd) shell(P, 'plastic', D, X, near, 2.5, 1.15 + PI * 2, 0.011, [0, 0.03], { seg: 28, col: hc }); else G.lathe(D, X, near, { seg: 28, caps: false, col: hc });
for (const s of [1, -1]) { const nearS = s > 0, fin = nearS ? cf : 'plastic', col = nearS ? cv : lsd ? hc : cc;
G = P.of(fin); G.step = [1, 4]; G.lathe([D[0] + s * 0.105, R, zr], [s, 0, 0], [[0.1, -0.002], [0.106, 0.002], [0.106, 0.009], [0.07, 0.014], [0.058, 0.014]], { seg: 28, caps: false, col });
bolts(P.of(lsd && nearS ? (two ? 'gold' : 'violet') : 'steel'), [D[0] + s * 0.114, R, zr], [s, 0, 0], 0.094, 10, 0.006, lsd ? 1 : 0.55);
if (lsd && nearS) { G = P.of(two ? 'chrome' : 'alu'); for (let k = 0; k < 10; k++) { const g = k / 10 * PI * 2, d = [0, Math.sin(g), Math.cos(g)]; bar(G, [D[0] + 0.117, R + d[1] * 0.064, zr + d[2] * 0.064], [D[0] + 0.117, R + d[1] * 0.086, zr + d[2] * 0.086], 0.008, 0.007, X, 1, 0.002); } } }
G = P.of('plastic'); G.step = [1, 4]; G.grid([0.118, 0.15].map((z) => ringOf([0, L.ya - 0.04, zr + z], X, Y, 0.108, 0.134, 24, 0.4)), false, () => hc); G.grid([-0.09, -0.14].map((z) => ringOf([0, L.ya - 0.012, zr + z], X, Y, 0.118, 0.124, 24, 0.2)), false, () => hc);
}
P.both(() => {
G = P.of('plastic'); G.step = [1, 4]; G.lathe([0.095, R, zr], X, [[0.06, 0], [0.054, 0.03], [0.05, 0.05], [0.05, 0.09], [0.036, 0.093], [0.036, 0.097]], { seg: 20, caps: false, col: hc });
G = P.of(ff); G.step = [1, 4]; G.lathe([0.095, R, zr], X, [[0.026, 0.094], [0.058, 0.097], [0.058, 0.108], [0.03, 0.11]], { seg: 20, col: fc });
G = P.of('steel'); for (let k = 0; k < 6; k++) { const g = (k + 0.5) / 6 * PI * 2; G.bolt([0.192, R + Math.sin(g) * 0.048, zr + Math.cos(g) * 0.048], [-1, 0, 0], 0.0055, 0.7); }
});
G = P.of(two ? 'gold' : lsd ? 'violet' : 'steel'); const pcol = lsd ? 1 : 0.5;
if (tr) { G.bolt([D[0] - 0.04, D[1] - 0.149, D[2]], [0, -1, 0], 0.011, pcol); G.bolt([D[0] - 0.045, D[1] + 0.08, D[2] + 0.126], Z, 0.0105, pcol); }
else { G.bolt(lsd ? [D[0], D[1] - 0.094, D[2] + zc] : [D[0], D[1] - 0.107, D[2] - 0.1145], BACK, 0.0115, pcol); G.bolt([D[0] + 0.03, D[1] - 0.143, D[2] - 0.03], [0, -1, 0], 0.011, pcol); }
G = P.of('rubber'); G.step = [1, 4]; G.lathe(tr ? [D[0] - 0.05, D[1] + 0.148, D[2] - 0.02] : [D[0] + 0.04, D[1] + 0.141, D[2] - 0.035], Y, [[0.008, 0], [0.008, 0.012], [0.012, 0.013], [0.012, 0.022], [0.006, 0.024]], { seg: 10 });
if (lsd) {
G = P.of('steel'); G.step = [1, 6];
G.lathe([D[0] - 0.062, R, zr], X, [[0.05, 0], [0.108, 0], [0.108, 0.02], [0.08, 0.022], [0.066, 0.022]], { seg: 32, caps: false, col: 0.75 }); teeth(G, [D[0] - 0.062, R, zr], X, 0.08, 0.022, 0.107, 0.02, 0.008, 28, 1);
G.step = [1, 4]; G.lathe([D[0] - 0.19, R, zr], X, [[0.016, 0], [0.016, 0.38]], { seg: 10, caps: false, col: 0.7 });
G.lathe([D[0] - 0.008, R - 0.058, zr], Y, [[0.009, 0], [0.009, 0.116]], { seg: 8, col: 0.9 });
G.lathe([D[0] + 0.03, R, zr], X, [[0.03, 0], [0.066, 0], [0.066, 0.008], [0.03, 0.008]], { seg: 28, caps: false });
const cb = [[0.05, -0.066], [0.07, -0.062], [0.075, -0.04]], cn = [[0.075, -0.04], [0.075, 0.098], [0.06, 0.104], [0.034, 0.106]];
G.step = [1, 4]; G.lathe(D, X, cb, { seg: 28, caps: false, col: 0.62 }); shell(P, 'steel', D, X, cn, tr ? 2.65 : 1.25, tr ? PI * 2 + 1.0 : PI * 2 - 0.85, 0.007, [0, 0.03], { seg: 28, col: 0.62 });
for (let i = 0, n = two ? 11 : 7, w = 0.0546 / n; i < n; i++) { const x0 = 0.041 + i * w, gold = i % 2 === 0, r = gold ? 0.064 : 0.061; G = P.of(gold ? 'gold' : 'chrome'); G.step = [1, 4]; G.lathe([D[0] + x0, R, zr], X, [[0.028, 0], [r, 0], [r, w * 0.8], [0.028, w * 0.8]], { seg: 28, caps: false, col: gold ? 1 : 0.9 }); }
G = P.of('gold'); G.step = [1, 4];
for (const s of [1, -1]) { const c = [D[0] - 0.008, R + s * 0.05, zr]; G.lathe(c, [0, -s, 0], [[0.016, -0.004], [0.034, 0], [0.034, 0.005], [0.017, 0.024], [0.012, 0.024]], { seg: 20, caps: false, col: 0.85 }); teeth(G, c, [0, -s, 0], 0.034, 0.005, 0.017, 0.024, 0.004, 10, 1); }
for (const s of [1, -1]) { const c = [D[0] - 0.008 + s * 0.036, R, zr]; G.lathe(c, [-s, 0, 0], [[0.02, -0.004], [0.04, 0], [0.04, 0.005], [0.02, 0.022], [0.016, 0.022]], { seg: 20, caps: false, col: 0.85 }); teeth(G, c, [-s, 0, 0], 0.04, 0.005, 0.02, 0.022, 0.004, 12, 1); }
}
return side < 0 ? mirrored(P) : P;
}
function engine(P, L) {
const { za, ya, dir, el: e, fam, bay } = L, top = bay.top(za + dir * e * 0.5, 0), k = Math.max(0.55, Math.min(1, (top - ya - 0.015) / 0.36)), g = 0.012, iron = CAST * 0.85;
const f = (t, up = 0, x = 0) => [x, ya + up * k, za + dir * t], box = (fin, t0, t1, up, w, h, col, ed = 0.006, x = 0, side = X) => bar(P.of(fin), f(t0, up, x), f(t1, up, x), w, h * k, side, col, ed);
const mani = (s, x, up, t0, t1, n, x0, up0, o) => {
const M = P.of('iron'); M.step = [3, 3]; M.tube([f(t0, up, s * x), f(t1, up, s * x)], 0.026, { seg: 8, col: 0.8 });
for (let i = 0; i < n; i++) { const t = lerp(t0 + 0.03, t1 - 0.03, n > 1 ? i / (n - 1) : 0.5); M.tube([f(t, up0, s * x0), f(t, lerp(up0, up, 0.6), s * lerp(x0, x, 0.7)), f(t, up, s * x)], 0.019, { seg: 6, smooth: 4, caps: false, col: 0.72 }); }
const a = f(dir > 0 ? t0 : (t0 + t1) / 2, up, s * x); if (Math.hypot(...sub(o, a)) > 0.03) M.tube([a, [lerp(a[0], o[0], 0.5), lerp(a[1], o[1], 0.5), lerp(a[2], o[2], 0.3)], o], 0.026, { seg: 8, smooth: 6, col: 0.8 });
};
let G = P.of('steel'); G.step = [1, 4]; G.lathe(f(e), [0, 0, dir], [[0.02, 0], [0.066, 0.004], [0.066, 0.022], [0.03, 0.026]], { seg: 18, col: 0.6 });
if (fam === 'four' || fam === 'six') {
const n = fam === 'six' ? 6 : 4;
box('plastic', g, e, 0.085, 0.21, 0.27, iron); box('plastic', g + 0.005, e - 0.005, 0.265, 0.2, 0.09, 2.0); box('plastic', g + 0.02, e - 0.02, 0.33, 0.15, 0.045, 1.25, 0.014); box('plastic', g + 0.05, e - 0.03, -0.092, 0.17, 0.085, 0.85, 0.012);
bar(P.of('satin'), f(g + 0.05, 0.3, 0.195), f(e - 0.05, 0.3, 0.195), 0.06, 0.064 * k, X, 0.62, 0.014);
G = P.of('satin'); G.step = [2, 3]; for (let i = 0; i < n; i++) { const t = lerp(g + 0.09, e - 0.09, i / (n - 1)); G.tube([f(t, 0.27, 0.095), f(t, 0.3, 0.135), f(t, 0.3, 0.17)], 0.019, { seg: 8, smooth: 5, col: 0.62, caps: false }); }
mani(-1, 0.165, 0.2, 0.09, e - 0.07, n, 0.1, 0.26, L.out[0]);
} else if (fam === 'v8' || fam === 'v6') {
const n = fam === 'v8' ? 4 : 3;
box('plastic', g, e, 0.0, 0.2, 0.19, iron); box('plastic', g + 0.05, e - 0.03, -0.115, 0.17, 0.07, 0.85, 0.012);
for (const s of [1, -1]) { const lean = [s * 0.64, 0.77 * k, 0]; bar(P.of('plastic'), f(g, 0.135, s * 0.105), f(e, 0.135, s * 0.105), 0.17, 0.13, lean, iron * 0.95, 0.006); bar(P.of('plastic'), f(g + 0.015, 0.215, s * 0.17), f(e - 0.015, 0.215, s * 0.17), 0.045, 0.105, lean, 1.3, 0.012); mani(s, 0.25, 0.03, 0.1, e - 0.08, n, 0.2, 0.1, L.out[s < 0 ? 0 : 1]); }
box('satin', g + 0.07, e - 0.07, 0.245, 0.14, 0.07, 0.62, 0.014);
} else if (fam === 'rotary') {
const st = [[g, 0.75], [g + 0.004, 1], [g + 0.03, 1], [g + 0.03, 0.9], [g + 0.115, 0.9], [g + 0.115, 1], [g + 0.149, 1], [g + 0.149, 0.9], [g + 0.234, 0.9], [g + 0.234, 1], [g + 0.262, 1], [g + 0.262, 0.62], [e, 0.5]], ring = ([t, q]) => ringOf(f(t, 0.02), X, Y, 0.152 * q, 0.132 * q * k, 20, 0.3);
G = P.of('plastic'); G.step = [1, 4]; G.grid(st.map(ring), false, (i) => ([3, 4, 7, 8].includes(i) ? 2.0 : iron)); G.fan(f(g, 0.02), ring(st[0]).slice(0, 20), true, iron);
box('satin', g + 0.06, e - 0.08, 0.06, 0.07, 0.09, 0.62, 0.014, 0.17);
mani(-1, 0.17, -0.03, 0.06, 0.25, 2, 0.13, -0.02, L.out[0]);
} else {
box('plastic', g, e, 0.0, 0.27, 0.2, iron); box('satin', g + 0.07, e - 0.1, 0.135, 0.2, 0.06, 0.62, 0.014);
for (const s of [1, -1]) { bar(P.of('plastic'), f(g + 0.02, 0, s * 0.215), f(e - 0.02, 0, s * 0.215), 0.17, 0.15 * k, X, iron * 0.9, 0.006); bar(P.of('plastic'), f(g + 0.012, 0, s * 0.32), f(e - 0.012, 0, s * 0.32), 0.05, 0.165 * k, X, 1.35, 0.014); mani(s, 0.34, -0.115 / k, 0.05, e - 0.05, 3, 0.3, -0.07, L.out[s < 0 ? 0 : 1]); }
G = P.of('plastic'); G.step = [1, 4]; G.lathe(f(e - 0.075, 0.175), [0, 0, dir], [[0.13, 0], [0.13, 0.05], [0.115, 0.058], [0.04, 0.06]], { seg: 20, col: 1.3 });
}
}
export function driveline(C, side = 1) {
const P = new Part('driveline'), L = lay(C), { R, zr, Tr, nose, xo, tail, e, ya } = L, H = C.have || {}, bare = C.show === '*', at = (t, up = 0, x = 0) => [tail[0] + x, tail[1] + up, tail[2] + e[2] * t];
let G;
{ const Q = new Part('engine'); engine(Q, L); if (!bare && C.show !== 'exhaust') into(Q, exhaust(C, H.exhaust || 0, -1), HAS); into(P, side > 0 && !L.rear ? mirrored(Q) : Q); }
if (!bare && C.show !== 'gearbox') into(P, gearbox(C, (H.transmission || 0) >= 2 ? 2 : 0, side), HAS);
if (!bare && C.show !== 'diff') into(P, diff(C, H.diff || 0, side), HAS);
if (!L.rear) {
const yc = -0.142 - 0.018;
G = P.of('rubber'); G.step = [1, 4]; G.lathe(at(0.43, yc - 0.022), Y, [[0.032, 0], [0.032, 0.022]], { seg: 12 });
G = P.of('plastic'); bar(G, at(0.43, yc - 0.033, -0.19), at(0.43, yc - 0.033, 0.19), 0.055, 0.022, Z, 0.8);
for (const s of [1, -1]) { bar(G, at(0.43, yc - 0.04, s * 0.184), at(0.43, yc + 0.03, s * 0.184), 0.055, 0.012, Z, 0.8); P.of('steel').bolt(at(0.43, yc + 0.012, s * 0.178), [-s, 0, 0], 0.008, 0.7); }
const a = at(-0.003), d = unit(sub(nose, a)), Lp = Math.hypot(...sub(nose, a));
G = P.of('steel'); G.step = [1, 4];
for (const [c, ax] of [[a, d], [nose, d.map((v) => -v)]]) { G.lathe(c, ax, [[0.02, 0], [0.043, 0.002], [0.043, 0.012], [0.028, 0.015], [0.03, 0.03], [0.03, 0.058], [0.021, 0.072]], { seg: 16, col: 0.7 }); const j = add3(c, ax, 0.044); G.lathe(add3(j, X, -0.036), X, [[0.012, 0], [0.012, 0.072]], { seg: 8, col: 0.9 }); G.lathe(add3(j, Y, -0.036), Y, [[0.012, 0], [0.012, 0.072]], { seg: 8, col: 0.9 }); }
G = P.of('satin'); G.step = [1, 4]; G.lathe(a, d, [[0.021, 0.07], [0.032, 0.092], [0.033, 0.1], [0.032, 0.108], [0.032, Lp * 0.5], [0.032, Lp - 0.108], [0.033, Lp - 0.1], [0.032, Lp - 0.092], [0.021, Lp - 0.07]], { seg: 16, caps: false, col: 0.5 });
}
const ys = R - 0.155, yf = R - 0.14, yr = R - 0.18, Ls = Tr - 0.105 - xo;
P.both(() => {
G = P.of('steel'); G.step = [1, 4];
G.lathe([xo, R, zr], X, [[0.02, 0], [0.046, 0.002], [0.046, 0.011], [0.04, 0.013], [0.043, 0.02], [0.043, 0.056], [0.039, 0.06]], { seg: 16, col: 0.75 });
G.lathe([xo, R, zr], X, [[0.0135, 0.12], [0.0135, Ls - 0.12]], { seg: 10, caps: false, col: 0.8 });
G.lathe([xo, R, zr], X, [[0.039, Ls - 0.06], [0.044, Ls - 0.055], [0.044, Ls - 0.012], [0.03, Ls - 0.008], [0.03, Ls + 0.01]], { seg: 16, caps: false, col: 0.75 });
G = P.of('rubber'); G.step = [2, 7]; bellows(G, [xo + 0.056, R, zr], X, 0.046, 0.019, 0.075, 4, 1.5); bellows(G, [xo + Ls - 0.056, R, zr], [-1, 0, 0], 0.047, 0.019, 0.075, 4, 1.5);
G = P.of('plastic'); G.step = [1, 4]; let n0 = G.n; G.lathe([Tr - 0.16, R, zr], X, [[0.034, 0], [0.058, 0.004], [0.062, 0.03], [0.062, 0.052], [0.05, 0.058]], { seg: 18 }); G.step = [3, 2]; G.tube([[Tr - 0.13, R - 0.045, zr], [Tr - 0.13, R - 0.15, zr]], (t) => lerp(0.024, 0.017, t), { seg: 8 }); shade(G, n0, CAST * 0.9);
n0 = G.n; G.step = [4, 3]; G.tube([[0, yf, zr + 0.34], [0.25, yf, zr + 0.34], [0.39, ys, zr + 0.27], [0.41, ys, zr], [0.39, ys, zr - 0.17], [0.25, yr, zr - 0.24], [0, yr, zr - 0.24]], 0.022, { seg: 8, smooth: 30, caps: false }); shade(G, n0, 0.95);
if (!L.rear) { bar(G, [0.1, R - 0.128, zr - 0.07], [0.12, yr + 0.016, zr - 0.228], 0.036, 0.012, X, 1.05); bar(G, [0.034, nose[1] - 0.05, zr + 0.3], [0.034, yf + 0.014, zr + 0.336], 0.03, 0.012, X, 1.05); }
G = P.of('rubber'); G.step = [1, 4]; for (const z of [0.27, -0.17]) G.lathe([0.39, ys + 0.018, zr + z], Y, [[0.028, 0], [0.033, 0.004], [0.033, 0.024], [0.024, 0.028]], { seg: 12 });
G = P.of('steel'); for (const z of [0.27, -0.17]) G.bolt([0.39, ys + 0.046, zr + z], Y, 0.01, 0.7); if (!L.rear) G.bolt([0.12, yr + 0.024, zr - 0.228], Y, 0.008, 0.7);
G = P.of('satin'); for (const z of [0.1, -0.1]) { bar(G, [0.41, ys + 0.004, zr + z], [Tr - 0.132, R - 0.158, zr + z * 0.14], 0.034, 0.02, Z, 0.42); G.step = [1, 4]; G.lathe([0.41, ys + 0.004, zr + z - 0.022], Z, [[0.02, 0], [0.02, 0.044]], { seg: 10, col: 0.5 }); }
});
return P;
}

