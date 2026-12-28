
import { Part, lerp, unit } from './kit.js?v=1.5.2-t1';
import { bayOf } from './bayplace.js?v=1.5.2-t1';
import { range, CAST, RUST, ALU, flat as upright, along, rrect, loft, beltOn, pulley, hose, braided, roomOf, inCar, stand, blown, tank } from './engine-vee.js?v=1.5.2-t1';
const PI = Math.PI, TAU = PI * 2, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], F = upright();
const mul = (c, k) => (Array.isArray(c) ? c.map((v) => v * k) : c * k);
export function cone(P, pts, r, ax) {
const a = unit(ax), e = pts[pts.length - 1]; let G = P.of('alu'); hose(G, pts, r, { seg: 12, smooth: 12, step: [3, 3] });
G = P.of('blue'); G.step = [9, 3]; for (const [p, d] of [[pts[0], unit([pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]])], [e, a.map((v) => -v)]]) G.lathe(p, d, [[r + 0.002, 0.002], [r + 0.005, 0.004], [r + 0.005, 0.034], [r + 0.002, 0.036]], { seg: 14, caps: false });
G = P.of('red'); G.step = [1, 2]; G.lathe(e, a, [[r + 0.01, 0], [r + 0.026, 0.012], [r + 0.01, 0.125]], { seg: 40, caps: false, col: (k, m) => (m % 2 ? 0.42 : 0.95) });
G = P.of('chrome'); G.step = [1, 4]; G.lathe(e, a, [[r + 0.01, 0.125], [r + 0.012, 0.132], [r - 0.01, 0.14], [0.004, 0.141]], { seg: 20 }); G.lathe(e, a, [[r + 0.004, -0.004], [r + 0.026, -0.002], [r + 0.028, 0.006], [r + 0.026, 0.012]], { seg: 20, caps: false });
}
function trumpet(P, o, ax, len, r) {
const hb = len * 0.4; let G = P.of('alu'); G.step = [1, 3]; G.lathe(o, ax, [[r * 1.26, -0.004], [r * 1.26, 0.008], [r, 0.012], [r, hb]], { seg: 14, caps: false, col: (k) => [0.7, 0.9, 0.8, 1][k] });
G = P.of('chrome'); G.step = [1, 3]; G.lathe(o, ax, [[r, hb], [r * 1.02, hb + (len - hb) * 0.5], [r * 1.15, len - 0.02], [r * 1.45, len - 0.004], [r * 1.6, len], [r * 1.52, len + 0.002], [r * 1.1, len - 0.012], [r * 0.9, hb + 0.01]], { seg: 14, caps: false, col: (k) => (k > 5 ? 0.35 : 1) });
}
const flange = (G, at, ax, r, col = 0.7) => { const s = G.step; G.step = [9, 3]; G.lathe(at, ax, [[r, -0.004], [r * 1.5, -0.004], [r * 1.5, 0.007], [r, 0.007]], { seg: 12, col }); G.step = s; };
const rearFace = (P, r) => { let G = P.of('plastic'); G.step = [1, 3]; G.lathe([0, 0, 0], Z, [[0.03, 0], [r, 0], [r, 0.016], [r * 0.6, 0.018]], { seg: 30, col: (k) => CAST * [0.5, 0.62, 0.7, 0.6][k] }); G = P.of('steel'); for (let k = 0; k < 8; k++) { const g = (k + 0.5) / 8 * TAU; G.bolt([Math.cos(g) * (r - 0.016), Math.sin(g) * (r - 0.016), 0.016], Z, 0.007, 0.6); } };
const RK = 1.2;
const RO = { a: 0.125, b: 0.156, z: [0, 0.035, 0.13, 0.165, 0.26, 0.295], zh: [0.0825, 0.2125], L: 0.33, zB: 0.356 };
function layR(C) { return { ...RO, room: roomOf(C, 0.5, 0.16, RK), yp: 0.236, zm: 0.148 }; }
export function rotary(C, lv = 0) {
const P = new Part('engine'), E = layR(C), { a, b, z, zh, L, zB, room, yp, zm } = E, hot = lv >= 2, full = lv >= 3, fed = blown(C), bolts = full ? 'violet' : 'steel';
const out = (k = 1, n = 28) => range(n, (i) => { const g = i / n * TAU, cs = Math.cos(g), sn = Math.sin(g), e = 2 / 2.7; return [Math.sign(cs) * Math.abs(cs) ** e * a * k * (1 - 0.07 * (1 - sn * sn)), Math.sign(sn) * Math.abs(sn) ** e * b * k]; });
let G = P.of('plastic');
for (let i = 0; i < 5; i++) { const plate = i % 2 === 0;
if (plate) { G.step = [1, 2]; loft(G, F, out(1.06), z[i] + (i ? 0 : 0.016), z[i + 1], { n: 2, col: (k) => CAST * (0.6 + 0.08 * (k % 2)), bev: 0.004 }); }
else { G.step = [2, 2]; loft(G, F, (t) => out(Math.round(t * 8) % 2 ? 1.0 : 0.95), z[i], z[i + 1], { n: 8, col: (k) => mul(ALU, k % 2 ? 1.05 : 1.65), bev: 0, ends: false }); } }
rearFace(P, 0.16);
G = P.of(bolts); { const o = out(0.93, 14); for (const [x, y] of o) G.bolt([x, y, z[5]], Z, 0.0075, full ? 1 : 0.75); }
G = P.of('plastic'); G.step = [1, 2]; loft(G, F, range(16, (i) => { const g = i / 16 * TAU; return [Math.cos(g) * 0.085, -0.01 + Math.sin(g) * 0.12]; }), z[5], L, { col: mul(ALU, 0.85), bev: 0.008 });
G.step = [1, 1]; loft(G, F, [[0.1, -0.15], [0.1, -0.168], [0.085, -0.2], [-0.085, -0.2], [-0.1, -0.168], [-0.1, -0.15]], 0.03, z[5] - 0.01, { n: 6, col: (k, m) => 0.62 * (m > 1 && m < 4 ? 0.8 : 1) }); P.of('steel').bolt([0.092, -0.185, 0.1], unit([1, -0.4, 0]), 0.009, 0.7);
{ const yw = 0.168, xa = 0.165, ya = 0.15, rc = 0.058, pf = lv >= 1 ? 'alu' : 'steel', pc = lv >= 1 ? 1 : 0.62;
G = P.of('plastic'); G.step = [1, 3]; G.lathe([0, yw, z[5] - 0.03], Z, [[0.03, 0], [0.056, 0.004], [0.056, 0.05], [0.034, 0.06], [0.028, zB - 0.012 - z[5] + 0.03]], { seg: 16, col: mul(ALU, 0.8) });
hose(P.of('rubber'), [[0.02, yw + 0.04, z[5]], [0.04, yw + 0.085, z[5] + 0.03], [0.05, yw + 0.09, z[5] + 0.13]], 0.02, { seg: 8, smooth: 8, col: 1.5 });
G = P.of('steel'); G.step = [1, 3]; G.lathe([0, 0, L], Z, [[0.03, 0], [0.05, 0.004], [0.05, zB - L - 0.012]], { seg: 16, caps: false, col: 0.5 });
pulley(P.of(pf), [0, 0, zB - 0.012], Z, rc, 0.024, { col: pc, seg: 28 }); pulley(P.of(pf), [0, yw, zB - 0.012], Z, 0.042, 0.024, { col: pc });
G = P.of('satin'); G.step = [1, 3]; G.lathe([xa, ya, zB - 0.13], Z, [[0.02, 0], [0.046, 0.004], [0.052, 0.014], [0.052, 0.09], [0.046, 0.1], [0.02, 0.104], [0.016, 0.118]], { seg: 18, col: (k, m) => (k > 1 && k < 5 && m % 2 ? 0.3 : 0.62) });
pulley(P.of(pf), [xa, ya, zB - 0.012], Z, 0.03, 0.024, { col: pc, seg: 16 });
G = P.of('plastic'); G.step = [9, 9]; loft(G, along([xa - 0.02, ya - 0.04, zB - 0.07], [-0.5, -0.5, 0], Z), rrect(0.03, 0.012, 0.003, 0, 0, 1), 0, 0.07, { col: CAST * 0.8 }); P.of('steel').bolt([xa - 0.03, ya - 0.05, zB - 0.064], Z, 0.007, 0.7);
beltOn(P.of('rubber'), [[0, 0, rc], [0, yw, 0.042], [xa, ya, 0.03]], zB - 0.008, 0.016, { col: 1.5 }); }
G = P.of(lv >= 1 ? 'blue' : 'bare'); G.step = [2, 3]; G.lathe([a * 0.9, -0.085, 0.27], unit([1, -0.2, 0]), [[0.032, 0], [0.036, 0.004], [0.036, 0.07], [0.028, 0.08], [0.01, 0.082]], { seg: 14, col: lv >= 1 ? 0.9 : 1.25 });
G = P.of(full ? 'violet' : lv ? 'alu' : 'plastic'); G.step = [9, 3]; G.lathe([-0.085, b * 1.0, 0.278], Y, [[0.012, 0], [0.012, 0.02], [0.02, 0.022], [0.02, 0.034], [0.008, 0.036]], { seg: 12, col: lv ? 1 : 1.3 });
{ const lf = lv >= 1 ? 'stitch' : 'rubber', lc = lv >= 1 ? 1 : 1.7, cp = [0.105, 0.135, 0.05]; G = P.of('plastic'); G.step = [9, 9]; G.block(0.05, 0.05, 0.075, cp, { rz: -0.5, e: 0.005, col: 1.5 }); P.of('steel').bolt([cp[0] + 0.022, cp[1] + 0.012, cp[2] + 0.02], unit([1, 0.55, 0]), 0.006, 0.7);
let i = 0; for (const zq of zh) for (const y of [0.034, -0.034]) { const x = a * 0.93 * 0.97, p = [x, y, zq + (y > 0 ? -0.012 : 0.012)], w = P.of('alu'); w.step = [9, 9]; w.lathe(p, X, [[0.0085, 0], [0.0085, 0.012], [0.0055, 0.014], [0.0055, 0.03]], { seg: 6, caps: false, col: (k) => (k < 2 ? 0.6 : 1.1) });
const L0 = P.of(lf); hose(L0, [[cp[0] + 0.02, cp[1] + 0.02, cp[2] + 0.02 - i * 0.012], [cp[0] + 0.05, cp[1] + 0.01 - i * 0.008, cp[2] + 0.04], [x + 0.06 + i * 0.006, y + 0.05, p[2] - 0.01], [x + 0.058, y + 0.004, p[2]], [x + 0.03, y, p[2]]], 0.0046, { seg: 6, smooth: 16, step: [4, 3], col: lc, caps: false });
L0.step = [9, 9]; L0.lathe(p, X, [[0.0095, 0.012], [0.0095, 0.036], [0.006, 0.04]], { seg: 6, caps: false, col: mul(lc, 0.85) }); i++; } }
{ const end = [-0.215, -0.085, 0.03], px = -a * 0.9;
if (!hot) { G = P.of('rust'); G.step = [2, 2]; for (const zq of zh) G.tube([[px, -0.05, zq], [px - 0.05, -0.058, zq], [-0.2, -0.075, zq - 0.03]], 0.03, { seg: 8, smooth: 5, caps: false, col: (k) => mul(RUST, 0.9 + 0.1 * (k % 2)) });
G.tube([[-0.2, -0.07, zh[1] + 0.02], [-0.205, -0.078, zh[0]], [end[0], end[1], end[2] + 0.02], end], (t) => lerp(0.034, 0.038, t), { seg: 10, smooth: 12, col: (k) => mul(RUST, 0.82 + 0.18 * Math.sin(k * 1.7) ** 2) }); flange(G, end, [0, 0, -1], 0.038, mul(RUST, 0.8)); }
else { G = P.of(full ? 'gold' : 'steel'); zh.forEach((zq, i) => hose(G, [[px, -0.05, zq], [px - 0.06, -0.05, zq], [-0.235 - i * 0.02, -0.07 - i * 0.02, zq - 0.06], [end[0] - 0.014 + i * 0.03, end[1] + 0.012 - i * 0.024, end[2] + 0.1], [end[0] - 0.01 + i * 0.022, end[1] + 0.008 - i * 0.018, end[2] + 0.06]], 0.027, { seg: 10, smooth: 16, step: [full ? 1 : 3, 4], caps: false, col: (k) => (full ? (k % 2 ? 1 : 0.62) : 0.8 + 0.2 * Math.min(1, k / 5)) }));
G.step = [1, 3]; G.lathe([end[0], end[1], end[2] + 0.075], [0, 0, -1], [[0.05, 0], [0.052, 0.02], [0.038, 0.06], [0.038, 0.075]], { seg: 12, col: full ? 0.8 : 0.9 }); flange(P.of('steel'), end, [0, 0, -1], 0.038);
G = P.of('steel'); G.step = [9, 9]; for (const zq of zh) G.block(0.008, 0.07, 0.07, [px - 0.012, -0.05, zq], { e: 0.002, col: 0.75 }); } }
const px = -a * 0.9, py = 0.06;
if (full && !fed) { for (const zq of zh) { G = P.of('alu'); hose(G, [[px, py, zq], [px - 0.05, py + 0.01, zq], [px - 0.085, py + 0.06, zq]], 0.034, { seg: 12, smooth: 6, step: [2, 3], col: 0.9 }); trumpet(P, [px - 0.083, py + 0.055, zq], unit([-0.38, 1, 0]), Math.min(0.2, room - py - 0.08), 0.034); }
G = P.of('steel'); G.step = [9, 9]; G.lathe([px - 0.14, py + 0.1, zh[0] - 0.03], Z, [[0.004, 0], [0.004, zh[1] - zh[0] + 0.06]], { seg: 6, col: 0.9 }); }
else { const bil = full, pf = bil ? 'alu' : hot ? 'stripe' : 'plastic', pc = bil || hot ? 1 : mul(ALU, 0.62), w = 0.27, h = 0.05, x0 = 0;
G = P.of(bil ? 'alu' : 'plastic'); for (const zq of zh) hose(G, [[px, py, zq], [px - 0.055, py + 0.012, zq], [px - 0.075, py + 0.1, zq], [x0 - w / 2 + 0.02, yp - 0.005, zq]], 0.03, { seg: 10, smooth: 12, step: [2, 3], col: bil ? 0.95 : mul(ALU, 0.72) });
G = P.of(pf); G.step = [1, 1]; loft(G, F, rrect(w, h, 0.02, x0, yp, 3), zm - 0.14, zm + 0.14, { n: 6, col: (k, m) => mul(pc, m > 3 && m < 12 ? 1.2 : 0.9), bev: 0.012 });
G.step = [9, 1]; for (let i = 0; i < 5; i++) loft(G, F, rrect(0.012, 0.007, 0.002, x0 + lerp(-w / 2 + 0.035, w / 2 - 0.035, i / 4), yp + h / 2 + 0.002, 1), zm - 0.11, zm + 0.11, { n: 5, col: mul(pc, 1.3), bev: 0.004 });
G = P.of(bolts); for (const zq of [zm - 0.12, zm, zm + 0.12]) for (const q of [-1, 1]) G.bolt([x0 + q * (w / 2 - 0.012), yp + h / 2, zq], Y, 0.0058, full ? 1 : 0.7);
G = P.of('plastic'); G.step = [9, 9]; for (const zq of [zm - 0.09, zm + 0.09]) G.block(0.03, yp - h / 2 - b * 1.04 + 0.012, 0.02, [0.03, (yp - h / 2 + b * 1.04) / 2, zq], { e: 0.002, col: CAST * 0.8 });
const tx = x0 + w / 2; G = P.of('satin'); G.step = [1, 3]; G.lathe([tx, yp, zm], X, [[0.028, -0.008], [0.04, 0], [0.04, 0.036], [0.037, 0.04], [0.037, 0.048]], { seg: 16, col: 0.85 }); P.of('steel').bolt([tx + 0.018, yp + 0.042, zm], Y, 0.008, 0.7);
if (fed) { if (lv >= 1) { G = P.of('alu'); G.step = [1, 3]; G.lathe([tx + 0.048, yp, zm], X, [[0.037, 0], [0.04, 0.004], [0.04, 0.03], [0.037, 0.034]], { seg: 16, caps: false }); } }
else if (!lv) { G = P.of('rubber'); G.step = [2, 4]; G.lathe([tx + 0.046, yp, zm], X, range(7, (i) => [0.04 * (i % 2 ? 1 : 0.86), i * 0.008]), { seg: 14, caps: false, col: 1.5 });
hose(G, [[tx + 0.094, yp, zm], [tx + 0.14, yp - 0.01, zm + 0.02], [tx + 0.17, yp - 0.03, zm + 0.1]], 0.036, { seg: 10, smooth: 8, step: [2, 3], col: 1.4 });
G = P.of('plastic'); G.step = [9, 9]; G.block(0.12, 0.11, 0.17, [tx + 0.175, yp - 0.04, zm + 0.17], { e: 0.012, col: 1.1 }); G.block(0.124, 0.012, 0.174, [tx + 0.175, yp - 0.022, zm + 0.17], { e: 0.003, col: 1.5 });
G = P.of('satin'); loft(G, along([tx + 0.15, yp - 0.09, zm + 0.2], [-0.2, -0.5, 0.25], X), rrect(0.02, 0.006, 0, 0, 0), 0, 0.1, { col: 0.55, bev: 0.001 }); }
else cone(P, [[tx + 0.046, yp, zm], [tx + 0.1, yp, zm + 0.004], [tx + 0.15, yp - 0.02, zm + 0.06], [tx + 0.165, yp - 0.03, zm + 0.12]], 0.032, [0.1, -0.08, 1]);
if (hot) { G = P.of('alu'); G.step = [9, 1]; loft(G, F, rrect(0.02, 0.02, 0.004, px - 0.105, py + 0.07, 1), zh[0] - 0.05, zh[1] + 0.05, { n: 4, col: 1 }); G = P.of('steel'); G.step = [9, 9]; for (const zq of zh) G.lathe([px - 0.105, py + 0.07, zq], [1, -0.2, 0], [[0.007, 0], [0.007, 0.034]], { seg: 6, caps: false, col: 0.7 });
braided(P, [[px - 0.105, py + 0.07, zh[0] - 0.056], [px - 0.09, py + 0.03, 0.035], [px - 0.02, -0.1, 0.03], [-0.06, -0.13, 0.05]], 0.006); } }
if (full) tank(P, { room, L, zB }, [-0.25, 0.0, 0.335], [-0.14, -0.1, 0.3], 0.21);
return stand(P, C, RK);
}
rotary.mounts = (C, lv = 0) => { const E = layR(C), tx = 0.135 + 0.048; return { exhaust: [inCar(C, [-0.215, -0.085, 0.026], RK)], face: [0, 0, -bayOf(C).dir], intake: inCar(C, [tx, E.yp, E.zm], RK), belt: inCar(C, [0, 0, E.zB], RK), top: bayOf(C).at[1] + RK * (E.yp + 0.04) }; };
const FL = { L: 0.32, pitch: 0.098, z0: 0.062, xc: 0.1, xb: 0.245, xo: 0.315, yh: 0.072, yf: 0.165, rf: 0.128, zB: 0.398, ym: 0.2, zm: 0.16 };
function layF(C) { return { ...FL, room: roomOf(C, 0.43, 0.2), zc: (i) => FL.z0 + i * FL.pitch }; }
export function flatSeat(C) { const E = layF(C); return { k: 1, y: E.ym + 0.022, z0: 0.04, z1: 0.29, w: 0.105, room: E.room, zB: E.zB, L: E.L, rc: 0.062, flat: true }; }
export function flat(C, lv = 0) {
const P = new Part('engine'), E = layF(C), { L, xc, xb, xo, yh, yf, rf, zB, ym, zm, room, zc } = E, hot = lv >= 2, full = lv >= 3, bare = blown(C), bolts = full ? 'violet' : 'steel', zl = zc(2) - zc(0) + 0.1;
const trim = full ? ['chrome', 1] : hot ? ['stripe', 1] : ['plastic', 0.8];
let G = P.of('plastic'); G.step = [1, 1];
{ const h = [[0.065, -0.135], [xc, -0.095], [xc, 0.085], [0.06, 0.125]], sec = [...h, ...h.slice().reverse().map(([x, y]) => [-x, y])]; loft(G, F, sec, 0.014, L, { n: 7, col: (k, m) => mul(ALU, [0.6, 0.8, 0.9, 1, 1, 0.9, 0.8, 0.6, 0.6][m]) });
G.step = [1, 1]; loft(G, F, rrect(0.12, 0.016, 0.003, 0, -0.143, 1), 0.05, L - 0.04, { n: 8, col: (k) => mul(ALU, k % 2 ? 0.5 : 0.8) }); P.of(bolts).bolt([0, -0.151, 0.12], [0, -1, 0], 0.011, 0.8); }
rearFace(P, 0.165);
G = P.of('plastic'); G.step = [1, 1]; loft(G, F, [[0.135, 0.105], [0.13, 0.135], [0.06, 0.15], [-0.06, 0.15], [-0.13, 0.135], [-0.135, 0.105]], 0.03, L, { n: 6, col: 0.85, bev: 0.004 });
P.both(() => {
G = P.of('plastic'); for (let i = 0; i < 3; i++) { G.step = [2, 3]; G.lathe([xc, 0, zc(i)], X, range(13, (j) => [j % 2 ? 0.05 : 0.038, 0.004 + j * (xb - xc - 0.008) / 12]), { seg: 16, caps: false, col: (k) => mul(ALU, k % 2 ? 0.95 : 0.4) }); }
G.step = [1, 1]; loft(G, along([xb, 0, zc(1)], X), (t) => rrect(zl, 2 * yh * (Math.round(t * 6) % 2 ? 1 : 0.9), 0.012, 0, 0, 2), 0, xo - xb, { n: 6, col: (k) => mul(ALU, k % 2 ? 0.92 : 0.5), bev: 0.003 });
G = P.of(trim[0]); G.step = [1, 1]; loft(G, along([xo, 0, zc(1)], X), rrect(zl - 0.03, 2 * yh - 0.03, 0.026, 0, 0, 3), 0, 0.036, { n: 1, col: trim[1], bev: 0.012 }); loft(G, along([xo, 0, zc(1)], X), rrect(zl - 0.012, 2 * yh - 0.012, 0.03, 0, 0, 3), 0, 0.008, { col: mul(trim[1], 0.8), bev: 0.002 });
G = P.of(bolts); for (const q of [-1, 1]) for (const r of [-1, 1]) G.bolt([xo + 0.008, r * (yh - 0.012), zc(1) + q * (zl / 2 - 0.014)], X, 0.0058, full ? 1 : 0.7);
const end = [0.2, -0.135, L + 0.035];
if (!hot) { G = P.of('rust'); G.step = [2, 2]; for (let i = 0; i < 3; i++) G.tube([[xb + 0.035, -yh + 0.004, zc(i)], [xb + 0.03, -yh - 0.03, zc(i)], [end[0] + 0.01, end[1] + 0.01, zc(i) + 0.02]], 0.022, { seg: 8, smooth: 5, caps: false, col: (k) => mul(RUST, 0.9 + 0.1 * (k % 2)) });
G.step = [2, 3]; G.lathe([end[0], end[1], 0.03], Z, [[0.02, 0], [0.042, 0.012], [0.044, 0.03], [0.044, L - 0.06], [0.036, L - 0.04], [0.03, L + 0.005]], { seg: 12, col: (k) => mul(RUST, [0.7, 0.85, 1, 0.9, 0.8, 0.8][k]) }); flange(G, end, [0, 0, -1], 0.03, mul(RUST, 0.8)); }
else { G = P.of(full ? 'gold' : 'steel'); for (let i = 0; i < 3; i++) { const o = [[0.014, 0.012], [-0.014, 0.012], [0, -0.014]][i]; hose(G, [[xb + 0.035, -yh + 0.004, zc(i)], [xb + 0.035, -yh - 0.04, zc(i)], [end[0] + 0.03 + o[0], end[1] - 0.004 + o[1], lerp(zc(i), L - 0.05, 0.5) + 0.03], [end[0] + o[0], end[1] + o[1], L - 0.06], [end[0] + o[0] * 0.8, end[1] + o[1] * 0.8, L - 0.03]], 0.018, { seg: 8, smooth: 16, step: [full ? 1 : 3, 4], caps: false, col: (k) => (full ? (k % 2 ? 1 : 0.62) : 0.8 + 0.2 * Math.min(1, k / 5)) }); }
G.step = [1, 3]; G.lathe([end[0], end[1], L - 0.04], Z, [[0.036, 0], [0.038, 0.015], [0.03, 0.05], [0.03, 0.075]], { seg: 12, col: full ? 0.8 : 0.9 }); flange(P.of('steel'), end, [0, 0, -1], 0.03); }
for (let i = 0; i < 3; i++) { const w = P.of('alu'); w.step = [9, 9]; w.lathe([xb + 0.03, yh, zc(i)], Y, [[0.0085, 0], [0.0085, 0.008], [0.0055, 0.01], [0.0055, 0.026]], { seg: 6, caps: false, col: (k) => (k < 2 ? 0.6 : 1.1) }); }
if (full && !bare) { for (let i = 0; i < 3; i++) trumpet(P, [xb - 0.03, yh - 0.004, zc(i)], unit([-0.1, 1, 0]), Math.min(0.24, room - yh - 0.02), 0.03);
G = P.of('alu'); G.step = [9, 1]; loft(G, F, rrect(0.02, 0.02, 0.004, xb + 0.012, yh + 0.05, 1), zc(0) - 0.04, zc(2) + 0.04, { n: 4 }); G = P.of('cyan'); G.step = [9, 9]; G.lathe([xb + 0.012, yh + 0.05, zc(0) - 0.04], [0, 0, -1], [[0.008, 0], [0.012, 0.002], [0.012, 0.014], [0.008, 0.016]], { seg: 6 }); }
else { G = P.of(full ? 'alu' : 'plastic'); for (let i = 0; i < 3; i++) hose(G, [[xb - 0.03, yh - 0.004, zc(i)], [xb - 0.034, yh + 0.07, zc(i)], [0.17, ym + 0.025, lerp(zc(i), zm, 0.4)], [0.085, ym + 0.012, zm + (i - 1) * 0.075]], 0.023, { seg: 8, smooth: 12, step: [2, 4], col: full ? 0.95 : mul(ALU, 1.15) });
if (hot) { G = P.of('alu'); G.step = [9, 1]; loft(G, F, rrect(0.02, 0.02, 0.004, xb + 0.012, yh + 0.045, 1), zc(0) - 0.04, zc(2) + 0.04, { n: 4 }); G = P.of('cyan'); G.step = [9, 9]; G.lathe([xb + 0.012, yh + 0.045, zc(0) - 0.04], [0, 0, -1], [[0.008, 0], [0.012, 0.002], [0.012, 0.014], [0.008, 0.016]], { seg: 6 }); } }
});
{ const c = [0, yf, L + 0.004], pf = lv >= 1 ? 'alu' : 'steel', pc = lv >= 1 ? 1 : 0.62; G = P.of(trim[0]); G.step = [1, 3];
G.lathe(c, Z, [[rf - 0.008, 0.06], [rf, 0.056], [rf, 0.004], [rf - 0.008, 0], [rf - 0.014, 0.004], [rf - 0.014, 0.056], [rf - 0.008, 0.06]], { seg: 32, caps: false, col: (k) => mul(trim[1], k > 3 ? 0.6 : 1) });
G = P.of('plastic'); G.step = [9, 9]; G.block(0.09, yf - rf - 0.115, 0.05, [0, (yf - rf + 0.125) / 2, L + 0.03], { e: 0.004, col: CAST * 0.75 });
G = P.of('alu'); G.step = [9, 9]; for (let k = 0; k < 11; k++) { const g = k / 11 * TAU, p = (r, dg, dz) => [Math.cos(g + dg) * r, yf + Math.sin(g + dg) * r, L + 0.034 + dz]; G.grid([[p(0.04, -0.2, -0.014), p(0.04, 0.2, 0.014)], [p(rf - 0.02, -0.11, -0.016), p(rf - 0.02, 0.11, 0.016)]], false, (r, m) => (m ? 0.95 : 0.5)); }
G = P.of('satin'); G.step = [1, 3]; G.lathe(c, Z, [[0.02, -0.04], [0.045, -0.036], [0.05, 0.0], [0.05, 0.05], [0.03, 0.056], [0.02, zB - 0.012 - c[2]]], { seg: 16, col: (k, m) => (k > 0 && k < 4 && m % 2 ? 0.3 : 0.62) });
pulley(P.of(pf), [0, yf, zB - 0.012], Z, 0.046, 0.022, { col: pc }); pulley(P.of(pf), [0, 0, zB - 0.012], Z, 0.062, 0.022, { col: pc, seg: 28 });
G = P.of('steel'); G.step = [1, 3]; G.lathe([0, 0, L], Z, [[0.03, 0], [0.045, 0.004], [0.045, zB - L - 0.012]], { seg: 16, caps: false, col: 0.5 });
beltOn(P.of('rubber'), [[0, 0, 0.062], [0, yf, 0.046]], zB - 0.008, 0.014, { col: 1.5 }); }
{ const lf = lv >= 1 ? 'stitch' : 'rubber', lc = lv >= 1 ? 1 : 1.7, o = [0.085, 0.12, L - 0.07], ax = unit([0.45, 1, 0]), cap = [o[0] + ax[0] * 0.075, o[1] + ax[1] * 0.075, o[2]];
G = P.of('satin'); G.step = [2, 3]; G.lathe(o, ax, [[0.02, 0], [0.02, 0.045], [0.032, 0.05], [0.032, 0.062]], { seg: 12, caps: false, col: 0.6 });
G = P.of(full ? 'violet' : 'plastic'); G.step = [1, 2]; G.lathe(o, ax, [[0.035, 0.062], [0.035, 0.078], [0.027, 0.09], [0.01, 0.094]], { seg: 16, col: full ? 0.9 : [2.3, 1.3, 1.0] });
const L0 = P.of(lf);
for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const pz = zc(i), pl = [s * (xb + 0.03), yh, pz], g = (i - 1) * 0.6 + (s > 0 ? 0 : PI), st = [cap[0] + Math.cos(g) * 0.02, cap[1] + 0.012, cap[2] + Math.sin(g) * 0.02];
const via = s > 0 ? [[0.2, 0.17 - i * 0.012, lerp(cap[2], pz, 0.6)]] : [[0.02, 0.185 + i * 0.008, L - 0.012 - i * 0.012], [-0.14, 0.165 + i * 0.006, L - 0.02 - i * 0.012], [-0.215, 0.14, lerp(L, pz, 0.7)]];
hose(L0, [st, [st[0] + (s > 0 ? 0.02 : -0.01), st[1] + 0.03, st[2]], ...via, [pl[0] + s * 0.004, yh + 0.07, pz], [pl[0], yh + 0.03, pz]], 0.0046, { seg: 6, smooth: 18, step: [4, 3], col: lc, caps: false });
L0.step = [9, 9]; L0.lathe(pl, Y, [[0.0095, 0.01], [0.0095, 0.034], [0.006, 0.038]], { seg: 6, caps: false, col: mul(lc, 0.85) }); } }
G = P.of(lv >= 1 ? 'blue' : 'bare'); G.step = [2, 3]; G.lathe([-0.07, -0.13, L - 0.05], unit([-0.5, -0.3, 1]), [[0.03, 0], [0.034, 0.004], [0.034, 0.06], [0.026, 0.07], [0.01, 0.072]], { seg: 14, col: lv >= 1 ? 0.9 : 1.25 });
G = P.of(full ? 'violet' : lv ? 'alu' : 'plastic'); G.step = [9, 3]; G.lathe([-0.085, 0.142, L - 0.06], Y, [[0.012, 0], [0.012, 0.022], [0.022, 0.024], [0.022, 0.036], [0.008, 0.038]], { seg: 12, col: lv ? 1 : 1.3 });
if (bare) { G = P.of('plastic'); G.step = [9, 9]; G.block(0.21, 0.022, 0.25, [0, ym + 0.011, zm], { e: 0.004, col: mul(ALU, 0.8) }); G = P.of('steel'); for (const q of [-1, 1]) for (const r of [-1, 0, 1]) G.bolt([q * 0.09, ym + 0.022, zm + r * 0.105], Y, 0.0055, 0.7); }
else if (!full) flatHat(P, C, lv, E);
if (full) tank(P, { room, L, zB }, [-0.265, yh + 0.012, L + 0.05], [-0.1, -0.1, L + 0.03], 0.24);
return stand(P, C);
}
export function flatHat(P, C, lv, E = layF(C)) {
const { ym, zm, room, yh } = E, bolts = lv >= 3 ? 'violet' : 'steel'; let G;
{ const h = Math.min(0.07, room - ym - 0.02), pf = lv >= 1 ? 'alu' : 'plastic', pc = lv >= 1 ? 0.95 : mul(ALU, 1.25);
G = P.of(pf); G.step = [1, 1]; loft(G, F, rrect(0.22, h, 0.02, 0, ym + h / 2 - 0.004, 3), zm - 0.125, zm + 0.125, { n: 6, col: (k, m) => mul(pc, m > 3 && m < 12 ? 1.2 : 0.9), bev: 0.012 });
G.step = [9, 1]; for (let i = 0; i < 5; i++) loft(G, F, rrect(0.012, 0.007, 0.002, lerp(-0.08, 0.08, i / 4), ym + h - 0.002, 1), zm - 0.095, zm + 0.095, { n: 5, col: mul(pc, 1.3), bev: 0.004 });
G = P.of(bolts); for (const zq of [zm - 0.105, zm + 0.105]) for (const q of [-1, 1]) G.bolt([q * 0.095, ym + h - 0.004, zq], Y, 0.0058, 0.7);
const t0 = [0, ym + h / 2 - 0.004, zm - 0.125]; G = P.of('satin'); G.step = [1, 3]; G.lathe(t0, [0, 0, -1], [[0.028, -0.008], [0.036, 0], [0.036, 0.03], [0.033, 0.034], [0.033, 0.04]], { seg: 16, col: 0.85 });
if (!lv) { G = P.of('rubber'); hose(G, [[0, t0[1], t0[2] - 0.036], [-0.02, t0[1] + 0.004, t0[2] - 0.075], [-0.1, t0[1] + 0.01, t0[2] - 0.07], [-0.17, t0[1] + 0.012, zm - 0.08]], 0.032, { seg: 10, smooth: 10, step: [2, 3], col: 1.4 });
G = P.of('plastic'); G.step = [9, 9]; G.block(0.12, 0.07, 0.2, [-0.215, t0[1] + 0.012, zm + 0.01], { e: 0.012, col: 1.1 }); G.block(0.124, 0.01, 0.204, [-0.215, t0[1] + 0.024, zm + 0.01], { e: 0.003, col: 1.5 }); G.block(0.03, t0[1] - yh - 0.03, 0.03, [-0.24, (t0[1] + yh - 0.02) / 2, zm + 0.01], { e: 0.002, col: CAST * 0.7 }); }
else cone(P, [[0, t0[1], t0[2] - 0.036], [-0.015, t0[1] + 0.004, t0[2] - 0.07], [-0.08, t0[1] + 0.012, t0[2] - 0.062], [-0.13, t0[1] + 0.014, zm - 0.07]], 0.034, [-0.6, 0, 1]); }
}
flat.mounts = (C, lv = 0) => { const E = layF(C); return { exhaust: [[0.2, -0.135, E.L + 0.042], [-0.2, -0.135, E.L + 0.042]].map((p) => inCar(C, p)), face: [0, 0, bayOf(C).dir], intake: inCar(C, [0, E.ym + 0.03, E.zm - 0.165]), belt: inCar(C, [0, 0, E.zB]), top: bayOf(C).at[1] + E.yf + E.rf }; };
export const mounts = (C, lv = 0) => (C.car.engine === 'Rotary' ? rotary : flat).mounts(C, lv);

