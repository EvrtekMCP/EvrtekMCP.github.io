
import { Part, lerp, add3 } from './kit.js?v=1.5.2-t1';
import { bar } from './corner.js?v=1.5.2-t1';
import { lay, place, mounts, engine, merge, band } from './engine.js?v=1.5.2-t1';
import { fitted } from './turbo.js?v=1.5.2-t1';
const PI = Math.PI, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
export function bay(C, side = -1) {
const P = new Part('bay'), L = lay(C), B = L.B, S = C.S, zw = (t) => B.at[2] + B.dir * t, h = (y) => y - B.at[1], top = (t, x = 0) => h(B.top(zw(t), x));
const loc = ([x, y, z]) => [B.dir * (x - B.at[0]), h(y), B.dir * (z - B.at[2])], zb = -0.085, ze = B.long + (B.rear ? 0.03 : 0.07), xw = B.half, lidH = B.lid.half;
const xo = (t) => { let x = Math.max(xw + 0.04, Math.min(lidH + 0.05, S.plan(zw(t)) - 0.09)); const y = top(t, 0) - 0.075; while (x > xw + 0.04 && top(t, x) < y) x -= 0.02; return x; };
let G;
P.both(() => {
G = P.of('plastic'); G.step = [1, 1]; const N = 9, rows = [];
for (let k = 0; k <= N; k++) { const t = lerp(zb, ze, k / N), o = xo(t), y1 = top(t, xw + 0.02) - 0.012, y2 = top(t, o) - 0.012; rows.push([[xw, -0.19, t], [xw, Math.min(y1, y2) - 0.05, t], [xw + 0.016, Math.min(y1, y2) - 0.012, t], [(xw + o) / 2, lerp(y1, y2, 0.5) - 0.006, t], [o, y2 - 0.004, t]]); }
{ const W = C.B.wheels, za = L.tower[2], xi = S.track(za) / 2 - W.tw / 2 - 0.008, yi = h(W.R * 2 + 0.014); for (const r of rows) if (Math.abs(zw(r[0][2]) - za) < W.R + 0.04) for (const q of r) if (q[1] < yi && q[0] > xi) q[0] = xi; }
G.grid(rows, false, (k, m) => [0.55, 0.85, 1.15, 1.25, 1.1][m]);
bar(G, [0.27, -0.115, zb], [0.27, -0.115, ze], 0.09, 0.08, X, 0.8, 0.006);
});
{ const t = loc(L.tower), sl = C.have.suspension || 0; t[0] = Math.abs(t[0]);
P.both(() => {
G = P.of('plastic'); G.step = [2, 4]; const n0 = G.n, W = C.B.wheels, xi = S.track(L.tower[2]) / 2 - W.tw / 2 - 0.008, yi = h(W.R * 2 + 0.014);
G.lathe([t[0], t[1] - 0.115, t[2]], Y, [[0.105, 0], [0.098, 0.06], [0.086, 0.1], [0.074, 0.113], [0.03, 0.115]], { seg: 20, caps: false, col: (k) => [0.7, 0.95, 1.2, 1.35, 1.2][k] });
for (let k = n0 * 3; k < G.p.length; k += 3) if (G.p[k + 1] < yi && G.p[k] > xi) G.p[k] = xi;
G = P.of('steel'); for (let k = 0; k < 3; k++) { const g = (k + 0.75) / 3 * PI * 2; G.bolt([t[0] + Math.cos(g) * 0.052, t[1] - 0.001, t[2] + Math.sin(g) * 0.052], Y, 0.0065, 0.7); }
if (sl >= 2) { G = P.of('alu'); G.step = [9, 4]; G.lathe([t[0], t[1], t[2]], Y, [[0.012, 0], [0.04, 0], [0.04, 0.006], [0.012, 0.006]], { seg: 16, caps: false }); G = P.of('gold'); G.step = [9, 3]; G.lathe([t[0], t[1] + 0.006, t[2]], Y, [[0.014, 0], [0.014, 0.012], [0.01, 0.014], [0, 0.014]], { seg: 12, caps: false }); }
else if (sl >= 1) { G = P.of('alu'); G.step = [9, 4]; G.lathe([t[0], t[1], t[2]], Y, [[0.012, 0], [0.034, 0], [0.03, 0.008], [0.012, 0.008]], { seg: 16, caps: false }); P.of('cyan').bolt([t[0], t[1] + 0.008, t[2]], Y, 0.009, 1); }
else { G = P.of('rubber'); G.step = [9, 4]; G.lathe([t[0], t[1] - 0.002, t[2]], Y, [[0.03, 0], [0.03, 0.006], [0.02, 0.014], [0, 0.016]], { seg: 14, caps: false, col: 1.5 }); }
}); }
G = P.of('plastic'); G.step = [1, 2];
{ const M = 16, o = xo(zb), row = (f) => Array.from({ length: M + 1 }, (_, m) => { const x = lerp(-o, o, m / M), yt = top(zb, x) - 0.016; return [x, f(yt), zb + (m % 2 ? 0.006 : 0) * (f(yt) < yt - 0.03 ? 1 : 0)]; });
G.grid([row(() => -0.2), row((yt) => lerp(-0.2, yt, 0.55)), row((yt) => yt - 0.04), row((yt) => yt)], true, (k) => [0.5, 0.8, 1.0, 1.25][k]); }
bar(G, [-0.31, -0.165, 0.37], [0.31, -0.165, 0.37], 0.07, 0.05, Z, 0.75, 0.008);
{ const yb = Math.max(-0.225, h(S.section(0)[0][1] + 0.03)); G.step = [1, 1]; G.grid([zb, lerp(zb, ze, 0.33), lerp(zb, ze, 0.66), ze].map((t) => [-xw, -xw / 3, xw / 3, xw].map((x) => [x, yb, t])), false, () => 0.42); }
G = P.of('rubber'); G.step = [9, 9]; G.tube([[-xw + 0.05, top(zb, xw) - 0.1, zb + 0.014], [-0.15, top(zb, 0.15) - 0.085, zb + 0.014], [0.2, top(zb, 0.2) - 0.09, zb + 0.014], [xw - 0.04, top(zb, xw) - 0.14, zb + 0.014]], 0.008, { seg: 6, smooth: 16, col: 1.5 });
if (!B.rear) { const zp = C.B.wheels.f - C.B.wheels.arch, t = zp - B.at[2] + 0.006, y1 = h(S.archY(zp + 0.001) + 0.01); if (t > zb) { G = P.of('plastic'); G.step = [9, 9]; G.grid([-0.32, y1].map((y) => [-xw, -xw / 3, xw / 3, xw].map((x) => [x, y, t])), true, (k) => [0.42, 0.6][k]); } }
if (!B.rear) {
{ const x = Math.min(0.42, xw - 0.125), y = Math.min(0.33, top(0, x + 0.1) - 0.13);
G = P.of('gloss'); G.step = [2, 4]; G.lathe([x, y, zb], Z, [[0.03, 0], [0.1, 0.004], [0.108, 0.02], [0.108, 0.05], [0.09, 0.08], [0.04, 0.086]], { seg: 20, caps: false, col: 1.5 }); band(P.of('steel'), [x, y, zb + 0.036], Z, 0.107, 0.008, 0.5);
G = P.of('satin'); G.step = [9, 4]; G.lathe([x, y, zb + 0.086], Z, [[0.034, 0], [0.034, 0.008], [0.02, 0.01], [0.02, 0.12], [0, 0.122]], { seg: 12, caps: false, col: 0.6 });
G = P.of('cloth'); G.block(0.066, 0.045, 0.075, [x, y + 0.045, zb + 0.15], { e: 0.006, r: 0.012, col: 1.9 }); G = P.of('plastic'); G.step = [9, 4]; G.lathe([x, y + 0.067, zb + 0.15], Y, [[0.022, 0], [0.024, 0.003], [0.024, 0.012], [0, 0.014]], { seg: 12, caps: false, col: 1.2 });
G = P.of('steel'); G.step = [9, 9]; for (const k of [0, 1]) G.tube([[x - 0.02, y, zb + 0.12 + k * 0.05], [x - 0.05, y - 0.05, zb + 0.12 + k * 0.05], [x - 0.07, y - 0.2, zb + 0.06 + k * 0.03], [x - 0.07, -0.07, zb + 0.03 + k * 0.03]], 0.0032, { seg: 5, smooth: 10, col: 0.8 }); }
{ const x = -(xw - 0.11), y0 = 0.05, w = 0.165, hh = 0.175, d = 0.225, z = 0.03;
G = P.of('gloss'); G.block(w, hh, d, [x, y0 + hh / 2, z], { e: 0.006, r: 0.012, col: 1.3 }); G = P.of('plastic'); G.block(w - 0.012, 0.012, d - 0.012, [x, y0 + hh + 0.004, z], { e: 0.004, r: 0.01, col: 1.5 });
G = P.of('brass'); G.step = [9, 9]; G.lathe([x + 0.045, y0 + hh + 0.008, z + 0.075], Y, [[0.01, 0], [0.008, 0.016]], { seg: 8, col: 0.7 }); G = P.of('red'); G.block(0.034, 0.02, 0.04, [x + 0.045, y0 + hh + 0.022, z - 0.075], { e: 0.004, col: 0.9 });
G = P.of('steel'); bar(G, [x - w / 2 - 0.008, y0 + hh + 0.014, z], [x + w / 2 + 0.008, y0 + hh + 0.014, z], 0.02, 0.008, Z, 0.7, 0.002); G.step = [9, 9]; for (const s of [-1, 1]) G.tube([[x + s * (w / 2 + 0.006), y0 + hh + 0.014, z], [x + s * (w / 2 + 0.006), y0 - 0.005, z]], 0.003, { seg: 5, col: 0.7 });
G = P.of('plastic'); bar(G, [x, y0 - 0.006, z - d / 2 - 0.01], [x, y0 - 0.006, z + d / 2 + 0.01], w + 0.03, 0.01, X, 0.9, 0.002); bar(G, [x, y0 - 0.008, z], [-xw - 0.005, y0 - 0.008, z], 0.1, 0.012, Z, 0.8, 0.002); bar(G, [x + 0.02, y0 - 0.01, z], [-0.27, -0.075, z], 0.06, 0.01, Z, 0.8, 0.002);
G = P.of('rubber'); G.step = [9, 9]; G.tube([[x + 0.045, y0 + hh + 0.02, z - 0.075], [x + 0.05, y0 + hh + 0.03, zb + 0.04], [x + 0.08, top(zb, 0.3) - 0.1, zb + 0.016]], 0.007, { seg: 6, smooth: 8, col: [2.2, 0.5, 0.5] }); }
{ const zr = B.long - 0.025, wr = Math.min(0.32, xw - 0.2), y0 = -0.17, y1 = top(zr - 0.03, wr) - 0.07, hr = y1 - y0, rf = Math.min(0.15, hr / 2 - 0.03), yc = (y0 + y1) / 2, zf = zr - 0.02;
G = P.of('satin'); G.step = [1, 4]; { const M = 40; G.grid([y0, y1].map((y) => Array.from({ length: M + 1 }, (_, m) => [lerp(-wr, wr, m / M), y, zf])), false, (k, m) => (m % 2 ? 0.42 : 0.26)); }
G = P.of('plastic'); bar(G, [-wr - 0.01, y1 + 0.012, zr], [wr + 0.01, y1 + 0.012, zr], 0.05, 0.03, Z, 1.25, 0.008); bar(G, [-wr - 0.01, y0 - 0.01, zr], [wr + 0.01, y0 - 0.01, zr], 0.05, 0.03, Z, 0.9, 0.008); for (const s of [-1, 1]) bar(G, [s * (wr + 0.008), y0, zr], [s * (wr + 0.008), y1, zr], 0.02, 0.044, X, 1, 0.004);
G = P.of('steel'); G.step = [9, 4]; G.lathe([wr * 0.6, y1 + 0.027, zr], Y, [[0.02, 0], [0.024, 0.003], [0.024, 0.01], [0.014, 0.014], [0, 0.015]], { seg: 12, caps: false, col: 0.8 });
if (rf > 0.07) { G = P.of('plastic'); G.step = [9, 4]; G.lathe([0, yc, zf - 0.05], Z, [[rf + 0.012, 0], [rf + 0.018, 0.002], [rf + 0.018, 0.048], [rf + 0.012, 0.05]], { seg: 28, caps: false, col: 1.15 }); G.lathe([0, yc, zf - 0.05], Z, [[0, 0], [0.04, 0.002], [0.045, 0.03], [0.03, 0.034]], { seg: 14, caps: false, col: 1.3 });
for (let k = 0; k < 3; k++) { const g = (k + 0.25) / 3 * PI * 2; bar(G, [Math.cos(g) * 0.04, yc + Math.sin(g) * 0.04, zf - 0.046], [Math.cos(g) * (rf + 0.015), yc + Math.sin(g) * (rf + 0.015), zf - 0.046], 0.016, 0.008, Z, 1.2, 0.002); }
G.step = [9, 9]; for (let k = 0; k < 7; k++) { const g = k / 7 * PI * 2, q = (r, a, dz) => [Math.cos(g + a) * r, yc + Math.sin(g + a) * r, zf - 0.022 + dz]; G.grid([[q(0.04, -0.25, -0.01), q(0.04, 0.25, 0.01)], [q(rf * 0.6, -0.2, -0.012), q(rf * 0.6, 0.32, 0.012)], [q(rf, -0.1, -0.01), q(rf, 0.3, 0.01)]], false, (i) => 1.5 + i * 0.25); } }
{ const M = mounts(C, C.have.engine || 0), nk = loc([M.belt[0] - B.dir * 0.1, M.top - 0.1, M.belt[2] - B.dir * 0.03]), dip = Math.min(nk[1] - 0.05, 0.25), to = [-wr * 0.62, y1 + 0.008, zr - 0.03];
G = P.of('rubber'); G.step = [4, 3]; G.tube([nk, add3(nk, [-0.006, -0.012, 0.035]), [lerp(nk[0], to[0], 0.4), dip, lerp(nk[2], to[2], 0.42)], [to[0], Math.min(dip, to[1] - 0.01), to[2] - 0.13], add3(to, [0, -0.002, -0.035]), to], 0.019, { seg: 10, smooth: 22, col: 1.35 }); band(P.of('steel'), add3(nk, Z, 0.018), Z, 0.021, 0.009, 0.7); band(P.of('steel'), add3(to, Z, -0.02), Z, 0.021, 0.009, 0.7); }
G = P.of('plastic'); { const t = B.long + 0.045, o = xo(t), y = Math.min(top(t, 0), top(t, o)) - 0.03; bar(G, [-o, y, t], [o, y, t], 0.05, 0.022, Z, 1.2, 0.006); P.of('steel').bolt([0, y + 0.011, t], Y, 0.012, 0.7); }
}
} else { G = P.of('plastic'); const t = B.long + 0.01, o = xo(t), y = Math.min(top(t, 0), top(t, o)) - 0.04; bar(G, [-o, y, t], [o, y, t], 0.05, 0.03, Z, 1.1, 0.006); }
place(P, L, false);
if (C.show !== 'engine') merge(P, engine(C, C.have.engine || 0));
if (C.show !== 'induction') { const t = fitted(C); if (t) merge(P, t); }
return P;
}

