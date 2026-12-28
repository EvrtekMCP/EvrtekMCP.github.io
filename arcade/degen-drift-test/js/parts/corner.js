
import { Part, lerp, sub, add3, unit } from './kit.js?v=1.5.2-t1';
import { PI, AX, IN, UP, CAL, EAR, YA, YT, ZT, cornerOf, mirrored, merge, arc, bar, bellows, shade, CAST, hoseAt } from './cornerkit.js?v=1.5.2-t1';
import { coilover } from './suspension.js?v=1.5.2-t1';
import { knuckle } from './angle.js?v=1.5.2-t1';
export { cornerOf, mirrored, merge, bar, bellows, shade, CAST };
function arch(P, F) {
const { tw, aW, k } = F, O = F.p(0, 0, 0);
let G;
G = P.of('plastic'); G.step = [1, 4];
{ const w = aW + 0.003, rL = F.arch - 0.024, rib = (r) => [[r, w], [r + 0.007, w + 0.003], [r + 0.019, w + 0.003], [r + 0.026, w]], pr = [[0.07, w], ...rib(rL * 0.52), ...rib(rL * 0.76), [rL - 0.03, w], [rL - 0.009, w + 0.01], [rL, w + 0.034], [rL, tw / 2 - 0.06]];
G.lathe(O, AX, pr, { seg: 30, caps: false, a0: -0.5, a1: PI + 0.5, col: (i) => ([2, 3, 6, 7].includes(i) ? 0.78 : i > 9 ? 0.5 : 0.6) });
G = P.of('rubber'); for (const f of [-1.75, -1.05, 1.0, 1.75]) G.bolt(F.pol(w, rL * 0.9, f), AX, 0.007, 1.6); }
{ const aP = F.aP, a = aP - 0.05, y = YA + 0.012, top = y + 0.023, zP = F.zP;
G = P.of('plastic'); bar(G, F.p(a, y, -0.34), F.p(a, y, 0.245), 0.05, 0.046, AX, 0.7);
for (const z of zP) for (const d of [-0.033, 0.033]) bar(G, F.p(a + 0.02, y - 0.004, z + d), F.p(aP + 0.024, y - 0.004, z + d), 0.042, 0.005, UP, 0.8, 0.001);
bar(G, F.p(a, top - 0.004, ZT), F.p(a, YT + 0.034, ZT), 0.062, 0.03, [0, 0, 1], 0.9);
G = P.of('rubber'); G.step = [1, 4]; for (const z of [-0.3, 0.12]) G.lathe(F.p(a, top, z), UP, [[0.03, 0], [0.034, 0.004], [0.034, 0.022], [0.026, 0.026]], { seg: 14 });
G = P.of('steel'); for (const z of [-0.3, 0.12]) G.bolt(F.p(a, top + 0.026, z), UP, 0.011, 0.8); }
G = P.of('satin'); G.step = [1, 4]; G.lathe(F.p(-0.3, YT, ZT), IN, [[0.02, 0], [0.027, 0.004], [0.027, 0.3], [0.02, 0.304]], { seg: 14, col: 0.7 });
G = P.of('rubber'); G.step = [1, 4]; G.lathe(F.p(aW + 0.006, YT, ZT), IN, [[0.017, 0], [0.036, 0], [0.04, 0.003], [0.04, 0.006]], { seg: 16, caps: false, col: 1.6 });
{ const h = hoseAt(F); G = P.of('satin'); bar(G, add3(h, [-0.016, 0.03, 0.012]), add3(h, [-0.016, -0.012, 0.012]), 0.03, 0.004, [0, 0, 1], 0.9, 0.001); bar(G, add3(h, [-0.016, -0.0095, 0.012]), add3(h, [0.011, -0.0095, 0.012]), 0.03, 0.004, [0, 0, 1], 0.9, 0.001);
P.of('steel').bolt(add3(h, [-0.014, 0.02, 0.012]), AX, 0.006, 0.8);
G = P.of('brass'); G.step = [1, 2]; G.lathe(add3(h, [0, 0, 0.022]), [0, 0, -1], [[0.0075, 0], [0.0075, 0.018]], { seg: 6 });
G = P.of('steel'); G.step = [4, 3]; G.tube([add3(h, [0, 0, 0.02]), add3(h, [-0.004, 0.004, 0.036]), add3(h, [-0.011, 0.03, 0.042]), add3(h, [-0.012, 0.08 * k, 0.042])], 0.0028, { seg: 6, smooth: 12, col: 0.9 }); }
}
export function hub(C, side = 1) {
const P = new Part('hub'), F = cornerOf(C), have = C.have || {}, show = C.show;
arch(P, F); if (show === '*') return side < 0 ? mirrored(P) : P;
if (show !== 'coilovers') merge(P, coilover(C, have.suspension || 0, 1));
if (show !== 'angle') merge(P, knuckle(C, have.angle || 0, 1, { turn: 0, brakes: false }));
if (show !== 'brakes' && show !== 'angle' && !C.noBrakes) merge(P, brakes(C, Math.min(2, have.brakes || 0), 1));
return side < 0 ? mirrored(P) : P;
}
export function hose(P, F, from, lv, way = null) {
const h = hoseAt(F), big = lv === 2, k = F.k, pts = way || (big
? [from, [F.T - 0.105, from[1] - 0.012, from[2] - 0.032], F.p(F.aT - 0.011, 0.2 * k, -0.222), F.p(F.aT - 0.035, 0.275 * k, -0.225), F.p(F.aT - 0.046, 0.33 * k, -0.165), add3(h, [0, 0.006, -0.05]), h]
: [from, add3(from, [-0.016, -0.006, -0.05]), F.p(F.aT - 0.001, 0.15 * k, -0.155), F.p(F.aT - 0.025, 0.2 * k, -0.205), F.p(F.aT - 0.04, 0.28 * k, -0.19), add3(h, [0, 0.007, -0.055]), h]);
let G = P.of(big ? 'steel' : 'rubber'); G.step = [3, 4]; G.tube(pts, 0.0058, { seg: 8, smooth: 30, col: big ? (i, m) => ((i + m) % 2 ? 1 : 0.5) : 1.5 });
G = P.of(big ? 'alu' : 'satin'); G.step = [1, 3];
G.lathe(h, [0, 0, -1], [[0.0072, 0], [0.0072, 0.02], [0.006, 0.022]], { seg: big ? 6 : 10 });
G.lathe(from, unit(sub(pts[1], from)), [[0.0072, -0.002], [0.0072, 0.018], [0.006, 0.02]], { seg: big ? 6 : 10 });
}
function discPlain(P, F, clean) {
const { rr, aM, aD } = F, O = F.p(0, 0, 0), Rd = 0.62 * rr, ri = 0.36 * rr, rh = Math.min(0.3 * rr, 0.087), th = 0.016, N = 8;
let G = P.of(clean ? 'steel' : 'iron'); G.step = [2, 4];
const face = Array.from({ length: N + 1 }, (_, i) => [lerp(ri, Rd - 0.004, i / N), aD]), wear = clean ? [1, 0.93, 1, 0.95, 1, 0.92, 1, 0.96, 0.9] : [0.8, 1.2, 0.9, 1.3, 1, 1.35, 0.9, 1.15, 0.7];
G.lathe(O, AX, face, { seg: 48, caps: false, col: (i) => wear[i] }); G.lathe(O, AX, [[Rd - 0.004, aD - th], [ri, aD - th]], { seg: 48, caps: false, col: clean ? 0.8 : 0.9 });
G = P.of(clean ? 'plastic' : 'rust'); const e = clean ? 2.6 : 0.5, hc = (i, m) => (clean ? (i < 2 ? 2.7 : 2.2) : (i < 2 ? 0.56 : 0.4) * (0.86 + 0.14 * Math.sin(m * 2.9 + i * 1.3) * Math.sin(m * 1.31 + 0.7)));
G.step = [1, 4]; G.lathe(O, AX, [[Rd - 0.004, aD], [Rd, aD - 0.003], [Rd, aD - th + 0.003], [Rd - 0.004, aD - th]], { seg: 48, caps: false, col: e });
G.lathe(O, AX, [[0.037, aM], [rh - 0.004, aM], [rh, aM - 0.004], [rh, aD + 0.004], [rh + 0.004, aD + 0.0006], [ri + (clean ? 0 : 0.006), aD + 0.0006]], { seg: 48, caps: false, col: hc });
G.lathe(O, AX, [[ri, aD - th], [rh - 0.006, aD - th + 0.004], [rh - 0.006, aM - 0.006], [0.037, aM - 0.006], [0.037, aM]], { seg: 24, caps: false, col: clean ? 1.6 : 0.35 });
return { Rd, th };
}
function discBig(P, F) {
const { rr, aM, aD, k } = F, O = F.p(0, 0, 0), Rd = 0.8 * rr, ri = 0.575 * rr, th = 0.028, N = 4;
let G = P.of('steel'); G.step = [2, 4];
G.lathe(O, AX, [...Array.from({ length: N + 1 }, (_, i) => [lerp(ri, Rd - 0.003, i / N), aD]), [Rd, aD - 0.002], [Rd, aD - 0.0095], [Rd - 0.009, aD - 0.0095], [Rd - 0.009, aD - th + 0.0095], [Rd, aD - th + 0.0095], [Rd, aD - th + 0.002], [Rd - 0.003, aD - th], [ri, aD - th], [ri, aD - th + 0.0095], [ri + 0.008, aD - th + 0.0095], [ri + 0.008, aD - 0.0095], [ri, aD - 0.0095], [ri, aD]],
{ seg: 60, caps: false, col: (i) => (i <= N ? [0.96, 1, 0.94, 1, 0.96][i] : (i >= N + 3 && i <= N + 4) || (i >= N + 10 && i <= N + 11) ? 0.12 : 0.8) });
G = P.of('rubber'); const ns = 8, r0 = ri + 0.007, r1 = Rd - 0.007, x = aD + 0.0005;
for (let s = 0; s < ns; s++) {
const f0 = s / ns * PI * 2, rows = [[], []], M = 6; for (let i = 0; i <= M; i++) { const t = i / M, r = lerp(r0, r1, t), f = f0 + 0.42 * t * t + 0.1 * t, w = 0.0024 * (i === 0 || i === M ? 0.4 : 1) / r; rows[0].push(F.pol(x, r, f - w)); rows[1].push(F.pol(x, r, f + w)); }
G.step = [2, M + 1]; G.grid(rows, false, () => 0.5);
for (const [t, df] of [[0.2, 0.5], [0.5, 0.56], [0.8, 0.62]]) { const r = lerp(r0, r1, t), f = f0 + 0.42 * t * t + 0.1 * t + df * PI * 2 / ns; G.fan(F.pol(x, r, f), Array.from({ length: 8 }, (_, i) => F.pol(x, r + Math.cos(i / 8 * PI * 2) * 0.0042 * k, f + Math.sin(i / 8 * PI * 2) * 0.0042 * k / r)), false, 0.4); }
}
G = P.of('plastic'); G.step = [1, 5]; const rb = ri - 0.012, rh = Math.min(0.3 * rr, 0.087);
G.lathe(O, AX, [[0.037, aM], [rh - 0.004, aM], [rh, aM - 0.004], [0.33 * rr, aD + 0.013], [rb - 0.012, aD + 0.0045], [ri + 0.011, aD + 0.0045], [ri + 0.011, aD + 0.0012], [rb, aD + 0.0012], [rb, aD - 0.012], [rh - 0.006, aM - 0.01], [0.037, aM - 0.006], [0.037, aM]], { seg: 60, caps: false, col: (i) => [0.62, 0.62, 0.95, 0.5, 0.8, 0.7, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4][i] });
G = P.of('gold'); for (let i = 0; i < 12; i++) G.bolt(F.pol(aD + 0.0045, ri - 0.001, (i + 0.5) / 12 * PI * 2), AX, 0.0062 * k);
return { Rd, th };
}
function caliperSlide(P, F, D, sport) {
const { aD, k } = F, { Rd, th } = D, tp = sport ? 0.0095 : 0.005, bp = 0.004, ao = aD + tp + bp, ai = aD - th - tp - bp, hw = 0.4, win = 0.125, pw = 0.46, cw = 0.54, pin = 0.5, tf = 0.0075;
let G = P.of(sport ? 'stripe' : 'rubber'); G.step = [12, 1]; const RED = [1.9, 0.2, 0.26];
for (const s of [1, -1]) { const a = s > 0 ? aD + 0.0004 : aD - th - 0.0004; arc(G, F, [[Rd - 0.062 * k, a], [Rd - 0.003, a], [Rd - 0.003, a + s * tp], [Rd - 0.062 * k, a + s * tp]], CAL - pw + 0.03, CAL + pw - 0.03, { col: sport ? 0.8 : 1.7, bev: 0.001 }); }
G = P.of(sport ? 'stripe' : 'plastic'); G.step = [12, 1];
for (const s of [1, -1]) { const a = s > 0 ? aD + tp : aD - th - tp; arc(G, F, [[Rd - 0.066 * k, a], [Rd + 0.001, a], [Rd + 0.001, a + s * bp], [Rd - 0.066 * k, a + s * bp]], CAL - pw, CAL + pw, { col: sport ? 1.35 : 1.25, bev: 0.001 }); }
G = P.of(sport ? 'rust' : 'plastic'); G.step = [2, 1]; const nb = G.n;
const fin = [[Rd - 0.058 * k, ao], [Rd + 0.006, ao], [Rd + 0.006, ao + tf - 0.001], [Rd - 0.004, ao + tf], [Rd - 0.05 * k, ao + tf], [Rd - 0.058 * k, ao + tf - 0.003]];
arc(G, F, fin, CAL - hw, CAL - win, { bev: 0.004 }); arc(G, F, fin, CAL + win, CAL + hw, { bev: 0.004 });
arc(G, F, [[Rd + 0.005, ao + tf - 0.001], [Rd + 0.017, ao + tf - 0.001], [Rd + 0.024, ao - 0.002], [Rd + 0.024, ai + 0.004], [Rd + 0.018, ai - 0.004], [Rd + 0.005, ai - 0.004]], CAL - hw, CAL + hw, { bev: 0.004, col: 0.94 });
arc(G, F, [[Rd + 0.008, ai - 0.0005], [Rd + 0.008, ai - 0.014], [Rd - 0.064 * k, ai - 0.014], [Rd - 0.064 * k, ai - 0.0005]], CAL - 0.3, CAL + 0.3, { col: 0.85 });
const pc = F.pol(ai - 0.012, Rd - 0.032 * k, CAL), pl = 0.04; G.step = [1, 4];
G.lathe(pc, IN, [[0.036 * k, 0], [0.036 * k, pl - 0.008], [0.031 * k, pl], [0.013, pl + 0.002], [0.013, pl + 0.006], [0, pl + 0.006]], { seg: 20, col: 0.85 });
G.step = [2, 1]; arc(G, F, [[Rd - 0.004, ai - 0.04], [Rd - 0.004, ai - 0.05], [Rd - 0.03 * k, ai - 0.05], [Rd - 0.03 * k, ai - 0.04]], CAL - cw, CAL + cw, { col: 0.8 });
shade(G, nb, sport ? RED : CAST * 1.1);
G = P.of('plastic'); G.step = [1, 1]; const nc = G.n;
for (const s of [-1, 1]) {
const f0 = CAL + s * (pw + 0.004), f1 = CAL + s * cw;
arc(G, F, [[Rd + 0.004, aD + 0.014], [Rd + 0.017, aD + 0.009], [Rd + 0.017, ai - 0.018], [Rd + 0.004, ai - 0.027]], f0, f1);
arc(G, F, [[Rd - 0.05 * k, aD + 0.002], [Rd + 0.005, aD + 0.002], [Rd + 0.005, aD + 0.014], [Rd - 0.05 * k, aD + 0.012]], f0, f1);
arc(G, F, [[Rd - 0.098 * k, ai - 0.002], [Rd + 0.005, ai - 0.002], [Rd + 0.005, ai - 0.027], [Rd - 0.098 * k, ai - 0.027]], f0, f1);
G.lathe(F.pol(EAR, 0.115 * k, CAL + s * 0.37), AX, [[0.014, 0], [0.014, ai - 0.023 - EAR]], { seg: 10, caps: false });
}
G.step = [2, 1]; arc(G, F, [[Rd - 0.098 * k, ai - 0.015], [Rd - 0.07 * k, ai - 0.015], [Rd - 0.07 * k, ai - 0.027], [Rd - 0.098 * k, ai - 0.027]], CAL - pw - 0.01, CAL + pw + 0.01, { col: 0.9 });
shade(G, nc, sport ? 1.45 : 1.2);
G = P.of('steel'); for (const s of [-1, 1]) { G.bolt(F.pol(EAR - 0.014, 0.115 * k, CAL + s * 0.37), IN, 0.0085, 0.8); G.bolt(F.pol(ai - 0.05, Rd - 0.017 * k, CAL + s * pin), IN, 0.007, 0.9); }
G = P.of('rubber'); G.step = [2, 6]; for (const s of [-1, 1]) bellows(G, F.pol(ai - 0.027, Rd - 0.017 * k, CAL + s * pin), IN, 0.012, 0.012, 0.013, 2, 1.5);
const up = [0, Math.cos(CAL), Math.sin(CAL)], bn = add3(F.pol(ai - 0.036, Rd - 0.032 * k, CAL), up, 0.034 * k);
G = P.of('steel'); G.step = [1, 3]; G.lathe(bn, up, [[0.0045, 0], [0.0045, 0.006], [0.003, 0.007], [0.003, 0.014]], { seg: 6 }); P.of('rubber').lathe(add3(bn, up, 0.012), up, [[0.0042, 0], [0.0042, 0.006]], { seg: 8 });
const bj = add3(pc, [-pl - 0.006, 0, 0]); G = P.of('brass'); G.step = [1, 2]; G.lathe(bj, IN, [[0.009, 0], [0.009, 0.004], [0.0065, 0.004], [0.0065, 0.009]], { seg: 6 });
P.from = add3(bj, [-0.004, 0, -0.008]);
}
function caliperSix(P, F, D) {
const { aD, k, rr } = F, { Rd, th } = D, f0 = -0.82, f1 = 0.3, tp = 0.008, bp = 0.0035, ao = aD + tp + bp, ai = aD - th - tp - bp, ri = 0.545 * rr, ro = Math.min(0.868 * rr, Rd + 0.02), tb = 0.014;
let G = P.of('rubber'); G.step = [20, 1];
for (const s of [1, -1]) { const a = s > 0 ? aD + 0.0004 : aD - th - 0.0004; arc(G, F, [[ri + 0.012, a], [Rd - 0.003, a], [Rd - 0.003, a + s * tp], [ri + 0.012, a + s * tp]], f0 + 0.08, f1 - 0.08, { col: 1.6, bev: 0.001 }); }
G = P.of('satin'); G.step = [20, 1];
for (const s of [1, -1]) { const a = s > 0 ? aD + tp : aD - th - tp; arc(G, F, [[ri + 0.01, a], [Rd + 0.0005, a], [Rd + 0.0005, a + s * bp], [ri + 0.01, a + s * bp]], f0 + 0.07, f1 - 0.07, { col: 0.6, bev: 0.001 }); }
G = P.of('gold'); G.step = [2, 1];
const half = (a, s) => [[ri, a], [ro - 0.014, a], [ro - 0.003, a + s * 0.003], [ro, a + s * 0.009], [ro - 0.005, a + s * tb], [ri + 0.009, a + s * tb], [ri, a + s * (tb - 0.005)]];
arc(G, F, half(ao, 1), f0, f1, { bev: 0.005, col: (i, m) => (m === 4 || m === 5 ? 0.92 : 0.78) }); arc(G, F, half(ai, -1), f0, f1, { bev: 0.005, col: 0.7 });
const br = [[ro - 0.016, ao + tb - 0.003], [ro - 0.002, ao + tb - 0.005], [ro, ao + 0.004], [ro, ai - 0.004], [ro - 0.002, ai - tb + 0.005], [ro - 0.016, ai - tb + 0.003]];
G.step = [1, 1]; arc(G, F, br, f0, f0 + 0.17, { bev: 0.004 }); arc(G, F, br, f1 - 0.17, f1, { bev: 0.004 }); arc(G, F, br, CAL - 0.065, CAL + 0.065, { bev: 0.002 });
const rp = lerp(ri, ro, 0.44); G.step = [1, 4];
for (const d of [-0.345, 0, 0.345]) for (const s of [1, -1]) G.lathe(F.pol(s > 0 ? ao + tb - 0.0005 : ai - tb + 0.0005, rp, CAL + d), [s, 0, 0], [[0.0215 * k, 0], [0.0205 * k, 0.003], [0.013 * k, 0.0034], [0.012 * k, 0.002], [0, 0.002]], { seg: 20, col: (i) => (i > 1 ? 0.7 : 1) });
G = P.of('gloss'); G.step = [20, 1]; arc(G, F, [[ro - 0.026 * k, ao + tb], [ro - 0.0125 * k, ao + tb], [ro - 0.0125 * k, ao + tb + 0.0006], [ro - 0.026 * k, ao + tb + 0.0006]], f0 + 0.1, f1 - 0.1, { bev: 0 });
G = P.of('steel'); G.step = [1, 3];
for (const d of [-0.2275, 0.2275]) G.lathe(F.pol(ai - 0.006, ro - 0.007, CAL + d), AX, [[0.0032, 0], [0.0032, ao - ai + 0.012]], { seg: 8 });
for (const [f, a] of [[f0 + 0.085, ao + 0.007], [f1 - 0.085, ao + 0.007], [f1 - 0.085, ai - 0.007]]) { const up = [0, Math.cos(f), Math.sin(f)]; G.lathe(F.pol(a, ro - 0.001, f), up, [[0.0042, 0], [0.0042, 0.004], [0.0028, 0.005], [0.0028, 0.008]], { seg: 6 }); }
G.step = [3, 3]; G.tube([F.pol(ao + 0.006, rp + 0.012, f0 + 0.012), F.pol(ao + 0.006, rp + 0.012, f0 - 0.035), F.pol((ao + ai) / 2, rp + 0.02, f0 - 0.05), F.pol(ai - 0.006, rp + 0.012, f0 - 0.035), F.pol(ai - 0.006, rp + 0.012, f0 + 0.012)], 0.0027, { seg: 6, smooth: 14 });
G = P.of('alu'); G.step = [3, 1]; arc(G, F, [[0.098 * k, ai - tb - 0.001], [ri + 0.02, ai - tb - 0.001], [ri + 0.02, EAR], [0.098 * k, EAR]], CAL - 0.43, CAL + 0.43, { col: 0.8 });
G = P.of('steel'); for (const s of [-1, 1]) { G.bolt(F.pol(EAR - 0.014, 0.115 * k, CAL + s * 0.37), IN, 0.0085, 0.8); G.bolt(F.pol(EAR, ri + 0.009, CAL + s * 0.36), IN, 0.008, 0.9); }
const bj = F.pol(ai - tb, ro - 0.02, f0 + 0.1); G = P.of('alu'); G.step = [1, 2]; G.lathe(bj, IN, [[0.009, 0], [0.009, 0.004], [0.0065, 0.004], [0.0065, 0.009]], { seg: 6 });
P.from = add3(bj, [-0.005, -0.002, -0.006]);
}
export function brakes(C, lv = 0, side = 1, { hose: line = true } = {}) {
const P = new Part('brakes'), F = cornerOf(C);
if (lv >= 2) caliperSix(P, F, discBig(P, F)); else caliperSlide(P, F, discPlain(P, F, lv === 1), lv === 1);
if (line) hose(P, F, P.from, Math.min(2, lv));
return side < 0 ? mirrored(P) : P;
}

