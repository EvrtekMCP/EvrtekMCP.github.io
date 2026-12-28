
import { Part, lerp, sub, add3, unit } from './kit.js?v=1.5.2-t1';
import { PI, AX, IN, UP, CAL, EAR, YA, YT, ZT, cornerOf, mirrored, merge, turned, turnPt, bar, bellows, shade, CAST, hoseAt, rodEnd } from './cornerkit.js?v=1.5.2-t1';
import { brakes, hose } from './corner.js?v=1.5.2-t1';
export const LOCK = [35, 45, 52, 60];
const ARM = [0.2, 0.19, 0.185, 0.18];
const FIN = [null, null, 'alu', 'gold'], TINT = [null, 'cyan', 'violet', null];
const st = (G, v) => { G.step = v; return G; };
export function kingOf(C) { const F = cornerOf(C); return { at: F.sB, dir: F.sD }; }
function upright(T, F, lv) {
const { tw, aT, aM, aE, k, J, sB, sD, sAt } = F, O = F.p(0, 0, 0), L = ARM[lv], eye = F.p(aE, YT + 0.017, L), fin = FIN[lv];
let G;
if (!fin) {
G = st(T.of('plastic'), [1, 6]); const n0 = G.n;
G.lathe(O, AX, [[0.03, -0.146], [0.05, -0.142], [0.058, -0.134], [0.058, -0.06], [0.064, -0.056], [0.064, -0.047], [0.04, -0.045]], { seg: 24 });
G.step = [3, 2];
G.tube([F.p(-0.085, 0.04, 0), F.p(aT * 0.5 - 0.057, 0.062, 0), F.p(aT - 0.025, 0.07, 0)], (t) => lerp(0.026, 0.02, t), { seg: 8, smooth: 6 });
G.tube([F.p(-0.085, -0.04, 0), F.p(-0.128, -0.105, 0), add3(J, [0.002, 0.05, 0])], (t) => lerp(0.027, 0.018, t), { seg: 8, smooth: 6 });
for (const s of [-1, 1]) { const e = F.pol(EAR - 0.007, 0.115 * k, CAL + s * 0.37); G.step = [3, 2]; G.tube([F.pol(-0.085, 0.045, CAL + s * 0.5), e], (t) => lerp(0.019, 0.013, t), { seg: 6, caps: false }); G.step = [1, 3]; G.lathe(e, AX, [[0.016, -0.007], [0.016, 0.007]], { seg: 12 }); }
G.step = [1, 4];
G.lathe(sB, sD, [[0.0225, 0.028], [0.031, 0.031], [0.031, 0.104], [0.0225, 0.107]], { seg: 16, caps: false });
G.block(0.03, 0.062, 0.022, add3(sAt(0.068), [0.004, 0, 0.036]), { e: 0.003 });
G.lathe(add3(J, [0, 0.024, 0]), UP, [[0.021, 0], [0.023, 0.004], [0.023, 0.018], [0.019, 0.022]], { seg: 14 });
if (lv === 0) {
G.step = [3, 2]; G.tube([F.p(-0.092, -0.035, 0.03), F.p(-0.108, -0.09, L - 0.085), F.p(aE, YT + 0.03, L - 0.015)], (t) => lerp(0.024, 0.013, t), { seg: 8, smooth: 6 });
G.step = [1, 4]; G.lathe(eye, UP, [[0.015, 0], [0.017, 0.003], [0.017, 0.015], [0.014, 0.018]], { seg: 12 });
} else { G.step = [3, 2]; G.tube([F.p(-0.092, -0.035, 0.03), F.p(-0.104, -0.075, 0.062)], (t) => lerp(0.024, 0.019, t), { seg: 8 }); }
shade(G, n0, lv === 1 ? CAST * 1.5 : CAST);
if (lv === 1) {
const a0 = F.p(-0.104, -0.078, 0.058), a1 = F.p(aE, YT + 0.026, L - 0.004), d = unit(sub(a1, a0));
G = T.of('steel'); bar(G, a0, a1, 0.018, 0.03, UP, 0.62); st(G, [1, 4]).lathe(eye, UP, [[0.012, 0.002], [0.018, 0.002], [0.019, 0.005], [0.019, 0.015], [0.014, 0.018]], { seg: 12, col: 0.7 });
bar(G, add3(a0, [0, 0.0105, 0]), add3(a0, add3([0, 0.0105, 0], d, 0.05)), 0.004, 0.022, UP, 0.5, 0.001);
G = T.of('alu'); const side = unit([d[2], 0, -d[0]]);
for (let i = 0; i < 7; i++) { const c = add3(add3(a0, d, 0.005), side, (i / 6 - 0.5) * 0.03); weld(G, c, UP, 0.0092); weld(G, c, [0, -1, 0], -0.0092); }
for (let i = 0; i < 6; i++) weld(G, add3(add3(a0, d, 0.052), side, (i / 5 - 0.5) * 0.024), UP, 0.0126);
for (let i = 0; i < 5; i++) for (const q of [-1, 1]) weld(G, add3(add3(add3(a0, d, 0.012 + i * 0.0085), side, q * 0.0112), [0, 0.0088, 0]), [q * side[0], 0.5, q * side[2]], 0);
}
} else {
const dk = fin === 'gold' ? 0.62 : 0.55, hole = lv === 3;
G = st(T.of(fin), [1, 6]);
G.lathe(O, AX, [[0.032, -0.146], [0.052, -0.144], [0.056, -0.14], [0.056, -0.112], [0.061, -0.11], [0.061, -0.064], [0.066, -0.062], [0.066, -0.047], [0.04, -0.045]], { seg: 24, col: (i) => (i === 3 || i === 5 ? 0.7 : 1) });
const leg = (p0, p1, w, h, n) => {
bar(G, p0, p1, w, h, [0, 0, 1], 0.92, 0.0035); const d = sub(p1, p0), len = Math.hypot(...d);
const Gd = T.of('rubber'), u = unit(d), v = unit([u[1], -u[0], 0]); for (const s of [-1, 1]) { if (hole) for (let i = 0; i < n; i++) { const c = add3(add3(p0, d, (i + 0.8) / (n + 0.6)), [0, 0, s * (w / 2 + 0.0004)]); Gd.fan(c, Array.from({ length: 10 }, (_, j) => add3(add3(c, u, Math.cos(j / 10 * PI * 2) * 0.0074), v, Math.sin(j / 10 * PI * 2) * 0.0074)), s < 0, 0.55); } else bar(T.of(fin), add3(add3(p0, d, 0.2), [0, 0, s * (w / 2 - 0.002)]), add3(add3(p0, d, 0.8), [0, 0, s * (w / 2 - 0.002)]), 0.005, h * 0.5, [0, 0, 1], dk, 0.001); }
return len;
};
leg(F.p(-0.092, 0.03, 0), F.p(aT - 0.03, 0.09, 0), 0.036, 0.034, 2); leg(F.p(-0.09, -0.03, 0), add3(J, [0.003, 0.046, 0]), 0.038, 0.034, 4);
for (const s of [-1, 1]) { const e = F.pol(EAR - 0.007, 0.115 * k, CAL + s * 0.37); bar(G, F.pol(-0.085, 0.045, CAL + s * 0.5), e, 0.026, 0.02, AX, 0.9, 0.003); st(G, [1, 3]).lathe(e, AX, [[0.016, -0.007], [0.016, 0.007]], { seg: 12 }); }
st(G, [1, 4]).lathe(sB, sD, [[0.0225, 0.026], [0.032, 0.028], [0.032, 0.106], [0.0225, 0.108]], { seg: 16, caps: false, col: (i, m) => (m % 4 === 0 ? 0.75 : 1) });
G.block(0.032, 0.066, 0.022, add3(sAt(0.067), [0.004, 0, 0.037]), { e: 0.003, col: 0.95 });
G.lathe(add3(J, [0, 0.024, 0]), UP, [[0.022, 0], [0.025, 0.003], [0.025, 0.019], [0.02, 0.022]], { seg: 8, col: 0.95 });
const a0 = F.p(-0.098, -0.064, 0.012), a1 = F.p(aE, YT + 0.027, L);
bar(G, a0, a1, 0.016, 0.04, UP, 0.95, 0.003); st(G, [1, 4]).lathe(eye, UP, [[0.012, 0.001], [0.021, 0.001], [0.022, 0.004], [0.022, 0.016], [0.016, 0.018]], { seg: 12 });
if (hole) { const Gd = T.of('rubber'), d = sub(a1, a0); for (let i = 0; i < 4; i++) { const c = add3(add3(a0, d, (i + 1.1) / 5.6), [0, 0.0084, 0]), u = unit(d), v = unit([u[2], 0, -u[0]]); Gd.fan(c, Array.from({ length: 10 }, (_, j) => add3(add3(c, u, Math.cos(j / 10 * PI * 2) * 0.0085), v, Math.sin(j / 10 * PI * 2) * 0.0085)), true, 0.55); } }
G = T.of('steel'); for (const t of [0.14, 0.34]) G.bolt(add3(add3(a0, sub(a1, a0), t), [0, 0.008, 0]), UP, 0.0075, 0.85);
}
G = st(T.of('steel'), [1, 4]);
G.lathe(O, AX, [[0.04, -0.046], [0.04, aM - 0.021], [0.07, aM - 0.019], [0.074, aM - 0.015], [0.074, aM - 0.006], [0.0345, aM - 0.006], [0.0345, aM + 0.009], [0.031, aM + 0.011], [0.03, aM + 0.016], [0.022, aM + 0.021], [0, aM + 0.022]],
{ seg: 24, col: (i) => (i > 6 ? 0.62 : i > 3 ? 0.95 : 0.7) });
G.step = [3, 2];
for (let i = 0; i < 5; i++) { const f = (i + 0.5) / 5 * PI * 2, Ls = 0.035; G.lathe(F.pol(aM - 0.006, 0.063, f), AX, [[0.0058, 0], [0.0058, Ls - 0.002], [0.004, Ls]], { seg: 8, col: (r) => (r ? 1 : 0.75) }); }
for (const z of [1, -1]) G.bolt(add3(sAt(0.068 + z * 0.018), [0.004, 0, 0.047]), [0, 0, 1], 0.0065, 0.9);
G.bolt(add3(J, [0, 0.046, 0]), UP, 0.008, 0.85); G.bolt(add3(eye, [0, 0.018, 0]), UP, 0.0065, 0.85);
if (lv === 0) { G = st(T.of('plastic'), [2, 4]); const Rs = 0.62 * F.rr + 0.008, dz = Math.min(0, F.aD); G.lathe(add3(O, AX.map((v) => v * dz)), AX, [[0.05, -0.047], [0.066, -0.047], [0.078, -0.032], [Rs * 0.6, -0.03], [Rs - 0.006, -0.03], [Rs, -0.028], [Rs + 0.002, -0.022]], { seg: 32, caps: false, a0: CAL + 0.64 + PI / 2, a1: CAL - 0.64 + PI * 2.5, col: (i) => (i > 3 ? [1.9, 1.5, 1.3] : 1.3) }); }
G = st(T.of('rubber'), [1, 7]); G.lathe(add3(J, [0, 0.011, 0]), UP, [[0.024, 0], [0.027, 0.004], [0.022, 0.01], [0.018, 0.013]], { seg: 14 });
}
function weld(G, c, n, off) { const s = G.step; G.step = [9, 9]; G.lathe(add3(c, [0, off, 0]), n, [[0.0056, -0.001], [0.0048, 0.0016], [0.0022, 0.003]], { seg: 6, col: 1.15 }); G.step = s; }
function arm(P, F, lv) {
const { J, aP, zP } = F, y = YA + 0.004, in0 = zP.map((z) => F.p(aP, y, z));
let G;
if (lv === 0) {
const dk = 1.25; G = st(P.of('plastic'), [1, 7]); G.lathe(add3(J, [0, -0.011, 0]), UP, [[0.03, 0], [0.033, 0.003], [0.033, 0.019], [0.03, 0.022]], { seg: 14, col: dk });
bar(G, add3(J, [-0.018, 0, 0.004]), F.p(aP + 0.02, y, zP[0]), 0.052, 0.022, [0, 0, 1], dk); bar(G, add3(J, [-0.09, 0, 0]), F.p(aP + 0.02, y, zP[1]), 0.044, 0.02, [0, 0, 1], dk);
bar(G, add3(J, [-0.04, 0.0115, 0.006]), F.p(aP + 0.07, y + 0.0115, zP[0] - 0.006), 0.016, 0.004, [0, 0, 1], dk * 1.5, 0.001);
for (const z of zP) { G.step = [1, 4]; G.lathe(F.p(aP, y, z - 0.026), [0, 0, 1], [[0.018, 0], [0.02, 0.003], [0.02, 0.049], [0.018, 0.052]], { seg: 12, col: dk * 1.3 }); }
G = P.of('steel'); for (const z of zP) G.bolt(F.p(aP, y, z + 0.037), [0, 0, 1], 0.009, 0.8);
return;
}
const cup = (fin, col) => { G = st(P.of(fin), [1, 2]); G.lathe(add3(J, [0, -0.013, 0]), UP, [[0.024, 0], [0.034, 0.002], [0.035, 0.006], [0.035, 0.02], [0.031, 0.025], [0.024, 0.025]], { seg: 16, col: (i, m) => col * (m % 4 === 0 ? 0.7 : 1) }); };
const ends = (r) => { G = P.of('steel'); for (const p of in0) { const to = unit(sub(J, p)); rodEnd(G, p, [0, 0, 1], to, r, 0.85); st(G, [1, 3]); for (const s of [-1, 1]) G.lathe(add3(p, [0, 0, s * r * 0.42]), [0, 0, s], [[r * 0.62, 0], [r * 0.42, 0.012]], { seg: 10, caps: false, col: 0.7 }); G.bolt(add3(p, [0, 0, 0.037]), [0, 0, 1], 0.009, 0.8); } };
if (lv === 3) {
cup('gold', 1); ends(0.016);
for (const [k, p] of in0.entries()) {
const a = add3(J, k ? [-0.03, 0, -0.012] : [-0.026, 0, 0.012]), d = sub(p, a), len = Math.hypot(...d), b = add3(a, d, 1 - 0.052 / len);
G = P.of('gold'); for (const s of [-1, 1]) bar(G, add3(a, [0, s * 0.0125, 0]), add3(b, [0, s * 0.0125, 0]), 0.007, 0.036, UP, s > 0 ? 0.95 : 0.7, 0.002);
st(G, [1, 2]).lathe(add3(b, unit(d), -0.004), unit(d), [[0.0125, 0], [0.0125, 0.022]], { seg: 6, col: 0.9 });
G = P.of('steel'); for (const t of [0.16, 0.5, 0.84]) { const c = add3(a, sub(b, a), t); st(G, [1, 4]).lathe(add3(c, [0, -0.009, 0]), UP, [[0.0075, 0], [0.0075, 0.018]], { seg: 10, caps: false }); G.bolt(add3(c, [0, 0.016, 0]), UP, 0.0058); }
}
return;
}
const fin = TINT[lv], r = lv === 2 ? 0.0125 : 0.0115, stop = lv === 2 ? 0.066 : 0.02;
cup(lv === 2 ? 'alu' : 'steel', lv === 2 ? 0.95 : 0.8);
const leg = in0.map((p, k) => { const a = add3(J, k ? [-0.03, 0.002, -0.008] : [-0.028, 0.002, 0.008]), d = sub(p, a), len = Math.hypot(...d); return [a, add3(a, d, 1 - stop / len), unit(d)]; });
G = st(P.of(fin), [2, 5]); for (const [a, b] of leg) G.tube([a, b], r, { seg: 10 });
G.tube([lerp3(leg[0][0], leg[0][1], 0.56), lerp3(leg[1][0], leg[1][1], 0.52)], r * 0.8, { seg: 8 });
if (lv === 2) { ends(0.0155); G = P.of('alu'); for (const [, b, d] of leg) st(G, [1, 2]).lathe(add3(b, d, -0.012), d, [[r, 0], [r + 0.0035, 0.002], [r + 0.0035, 0.02], [r - 0.002, 0.024]], { seg: 6, col: 0.95 }); }
else { G = st(P.of('steel'), [1, 4]); for (const z of zP) G.lathe(F.p(aP, y, z - 0.026), [0, 0, 1], [[0.018, 0], [0.021, 0.003], [0.021, 0.049], [0.018, 0.052]], { seg: 12, col: 0.75 }); for (const z of zP) G.bolt(F.p(aP, y, z + 0.037), [0, 0, 1], 0.009, 0.8); }
}
const lerp3 = (a, b, t) => [0, 1, 2].map((j) => lerp(a[j], b[j], t));
function rod(P, F, lv, ang) {
const { aE, aW, sB, sD } = F, L = ARM[lv], E0 = F.p(aE, YT, L), I0 = F.p(aE - 0.215, YT, ZT), len = Math.hypot(...sub(E0, I0)), E = turnPt(E0, sB, sD, ang);
const I = [E[0] - Math.sqrt(Math.max(1e-4, len * len - (E[2] - I0[2]) ** 2 - (E[1] - I0[1]) ** 2)), I0[1], I0[2]], u = unit(sub(E, I)), H = F.p(aE - 0.179, YT, ZT);
const nx = Math.max(F.T + aW + 0.03, I[0] - 0.014), N = nx <= I[0] ? [nx, I[1], I[2]] : add3(I, u, (nx - I[0]) / u[0]), bd = sub(H, N), bl = Math.hypot(...bd);
let G = st(P.of('rubber'), [2, 7]); bellows(G, N, unit(bd), 0.013, 0.033, bl, Math.max(5, Math.round(bl / 0.02)));
if (lv < 2) bellows(G, add3(E, [0, 0.017, 0]), [0, -1, 0], 0.016, 0.019, 0.01, 1);
const r = [0.0075, 0.0095, 0.0115, 0.0135][lv], tube = (G, a, b, rr, o) => G.lathe(a, unit(sub(b, a)), [[rr, 0], [rr, Math.hypot(...sub(b, a))]], o), run = Math.hypot(...sub(E, I));
G = st(P.of('steel'), [1, 4]);
if (nx <= I[0]) G.lathe(add3(I, u, -0.012), u, [[0.011, 0], [0.0155, 0.004], [0.0155, 0.02], [0.011, 0.026]], { seg: 12, col: 0.75 });
if (lv < 2) {
G.lathe(add3(E, [0, -0.012, 0]), UP, [[0.012, 0], [0.018, 0.003], [0.018, 0.019], [0.014, 0.022]], { seg: 12, col: 0.8 });
tube(G, add3(E, u, -0.05), add3(E, u, -0.011), 0.0105, { seg: 10, caps: false, col: 0.75 }); st(G, [1, 2]).lathe(add3(E, u, -0.062), u, [[0.013, 0], [0.013, 0.009]], { seg: 6 });
G = st(P.of(lv ? 'cyan' : 'steel'), [4, 4]); tube(G, I, add3(E, u, -0.05), r, { seg: 10, caps: false, col: lv ? 0.9 : 0.5 });
if (lv === 1) st(P.of('steel'), [1, 2]).lathe(add3(I, u, run * 0.4), u, [[r + 0.004, 0], [r + 0.004, 0.045]], { seg: 6, col: 1 });
} else {
const c = add3(E, [0, -0.014, 0]), re = 0.0145;
rodEnd(G, c, UP, [-u[0], -u[1], -u[2]], re, 0.85); st(G, [1, 4]).lathe(add3(c, [0, re * 0.42, 0]), UP, [[0.0085, 0], [0.0085, 0.025]], { seg: 10, caps: false, col: 0.7 }); G.bolt(add3(c, [0, -re * 0.44, 0]), [0, -1, 0], 0.007, 0.85);
const a = add3(I, u, 0.02), b = add3(c, u, -re * 3.1);
G = st(P.of(lv === 2 ? 'violet' : 'alu'), [1, 2]); tube(G, a, b, r, { seg: 6, col: (i, m) => (m % 2 ? 1 : 0.8) });
G = st(P.of(lv === 3 ? 'gold' : 'alu'), [1, 2]); for (const [q, s] of [[a, 1], [b, -1]]) G.lathe(add3(q, u, s * 0.004), [u[0] * s, u[1] * s, u[2] * s], [[r + 0.0035, 0], [r + 0.0035, 0.011]], { seg: 6 });
if (lv === 3) st(G, [1, 4]).lathe(add3(c, [0, re * 0.42, 0]), UP, [[0.012, 0.001], [0.012, 0.0235]], { seg: 12, caps: false, col: (i, m) => (m % 3 ? 1 : 0.7) });
}
}
export function knuckle(C, lv = 0, side = 1, { turn = LOCK[lv], brakes: stop = true, dir = 1 } = {}) {
const P = new Part('knuckle'), T = new Part('turns'), F = cornerOf(C), ang = dir * turn * PI / 180, bl = Math.min(2, (C.have && C.have.brakes) || 0);
upright(T, F, lv);
if (stop) { const B = brakes(C, bl, 1, { hose: false }); T.from = B.from; merge(T, B); }
turned(T, F.sB, F.sD, ang); merge(P, T); arm(P, F, lv); rod(P, F, lv, ang);
if (stop) {
const h = hoseAt(F), f = T.from, e = unit(turnPt([-0.016, -0.006, -0.05], [0, 0, 0], F.sD, ang)), p1 = add3(f, e, 0.05), p3 = add3(h, [0, 0.007, -0.055]);
const m = lerp3(p1, p3, 0.5), p2 = [Math.min(F.T + F.aT - 0.012, Math.max(F.T + F.aW + 0.022, m[0])), m[1] - 0.012, Math.max(F.z0 - 0.25 * F.k, Math.min(m[2], Math.min(p1[2], p3[2]) - 0.035))];
hose(P, F, f, bl, [f, p1, p2, p3, h]);
}
return side < 0 ? mirrored(P) : P;
}

