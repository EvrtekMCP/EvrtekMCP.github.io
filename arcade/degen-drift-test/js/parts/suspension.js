
import { Part, add3 } from './kit.js?v=1.5.2-t1';
import { UP, cornerOf, mirrored, bar, bellows, shade, thread } from './cornerkit.js?v=1.5.2-t1';
const RB = 0.0225;
const reach = (F) => (F.arch + 0.008) / 0.413;
export function strutTop(C) { const F = cornerOf(C); return { at: F.sAt(0.413 * reach(F)), r: 0.042 }; }
export function coilover(C, lv = 0, side = 1) {
const P = new Part('coilover'), F = cornerOf(C), { sB, sD } = F, s = reach(F), at = (t) => F.sAt(t * s), L = (G, prof, o) => G.lathe(sB, sD, prof.map(([r, t]) => [r, t > 0.12 ? t * s : t]), o);
let G;
if (lv <= 0) {
G = P.of('gloss'); G.step = [2, 4]; L(G, [[0.018, -0.006], [RB, 0], [RB, 0.2], [0.019, 0.206], [0.011, 0.208]], { seg: 16 });
G = P.of('plastic'); G.step = [1, 4]; const n1 = G.n;
L(G, [[RB, 0.148], [0.03, 0.154], [0.031, 0.161], [0.026, 0.165], [RB, 0.165]], { seg: 18, caps: false });
L(G, [[0.011, 0.358], [0.031, 0.36], [0.031, 0.367], [0.018, 0.373]], { seg: 18 });
G.step = [18, 2]; G.spring(at(0.169), sD, 0.0232, 0.0056, 5.5, 0.188 * s, { col: 1.15, seg: 8, per: 18 }); shade(G, n1, 1.5);
G = P.of('chrome'); G.step = [1, 4]; L(G, [[0.008, 0.2], [0.008, 0.41]], { seg: 10 });
G = P.of('rubber'); G.step = [2, 7]; bellows(G, at(0.204), sD, 0.0178, 0.0165, 0.153 * s, 10, 1.25);
G.step = [1, 4]; L(G, [[0.016, 0.392], [0.04, 0.395], [0.042, 0.402], [0.04, 0.41], [0.02, 0.413]], { seg: 18 });
studs(P, at(0.411), sD, 'brass'); P.of('steel').bolt(at(0.413), sD, 0.011, 0.8);
G = P.of('gloss'); bar(G, add3(at(0.128), [0, 0, -0.02]), add3(at(0.128), [0, 0, -0.042]), 0.03, 0.004, UP, 0.9, 0.001); P.of('steel').bolt(add3(at(0.128), [0.002, 0, -0.034]), [1, 0, 0], 0.0045, 0.7);
return side < 0 ? mirrored(P) : P;
}
const pro = lv >= 2, body = pro ? 'gold' : 'alu', t0 = 0.112, tR = pro ? 0.212 : 0.222;
G = P.of(body); G.step = [2, 4]; L(G, [[0.018, -0.006], [RB, 0], [RB, t0 - 0.004], [RB - 0.0013, t0]], { seg: 16, col: (i) => (i < 2 ? 0.6 : 0.82) });
thread(G, sB, sD, RB, t0, 0.25 * s, { col: pro ? 1 : 0.95 });
G.step = [1, 4]; L(G, [[RB - 0.0013, 0.25], [0.019, 0.254], [0.011, 0.256]], { seg: 16 });
G = P.of('chrome'); G.step = [1, 4]; L(G, [[0.008, 0.25], [0.008, 0.4]], { seg: 10 });
const ring = (G, t, h, r, col) => { G.step = [1, 2]; L(G, [[RB, t], [r - 0.002, t], [r, t + 0.002], [r, t + h - 0.002], [r - 0.002, t + h], [RB, t + h]], { seg: 16, caps: false, col: (i, m) => col * (m % 4 === 0 ? 0.35 : i === 2 || i === 3 ? 1 : 0.8) }); };
const rf = pro ? 'violet' : 'satin'; ring(P.of(rf), 0.136, 0.013, 0.0305, pro ? 0.9 : 1.25); ring(P.of(rf), tR, 0.016, 0.031, pro ? 1 : 1.4);
let tS = tR + 0.017;
if (pro) {
G = P.of('gloss'); G.step = [14, 2]; G.spring(at(tS + 0.0035), sD, 0.0236, 0.0034, 2.6, 0.02 * s, { col: 1.6, seg: 6, per: 14 });
G = P.of('alu'); G.step = [1, 4]; L(G, [[0.0175, tS + 0.027], [0.03, tS + 0.027], [0.0305, tS + 0.029], [0.0305, tS + 0.032], [0.03, tS + 0.034], [0.0175, tS + 0.034]], { seg: 18, caps: false, col: 0.9 }); tS += 0.0345;
}
const tU = 0.352, wire = 0.0062, len = (tU - tS) * s - wire * 1.2, turns = Math.max(3, Math.round(len / 0.0172 * 2) / 2);
G = P.of(pro ? 'magenta' : 'cyan'); G.step = [16, 2]; G.spring(at(tS + wire * 0.6 / s), sD, 0.0226, wire, turns, len, { col: (i, m) => 0.72 + 0.28 * Math.cos((m / 8 - 0.2) * Math.PI * 2), seg: 8, per: 16 });
G = P.of('rubber'); G.step = [2, 7]; bellows(G, at(pro ? tR + 0.016 : tS), sD, 0.0152, 0.0145, (tU - (pro ? tR + 0.016 : tS)) * s, 8, 0.9);
G = P.of('alu'); G.step = [1, 4]; L(G, [[0.012, tU], [0.0305, tU + 0.001], [0.031, tU + 0.004], [0.031, tU + 0.008], [0.026, tU + 0.012], [0.019, tU + 0.016], [0.015, 0.392]], { seg: 18, col: (i) => (i > 4 ? 0.6 : 0.95) });
if (!pro) {
G = P.of('gloss'); G.step = [1, 4]; L(G, [[0.015, 0.392], [0.04, 0.394], [0.042, 0.398], [0.042, 0.405], [0.039, 0.409], [0.016, 0.409]], { seg: 20, col: 1.4 });
G = P.of('cyan'); G.step = [1, 6]; L(G, [[0.0422, 0.3985], [0.0432, 0.4], [0.0432, 0.403], [0.0422, 0.4045]], { seg: 20, caps: false });
studs(P, at(0.409), sD, 'steel'); P.of('steel').bolt(at(0.409), sD, 0.0105, 0.9);
} else {
const c = at(0.4), pts = []; for (let k = 0; k < 3; k++) for (let i = 0; i <= 5; i++) { const f = (k / 3 + (i / 5 - 0.5) / 3 * 0.9) * Math.PI * 2 + Math.PI / 2, fc = k / 3 * Math.PI * 2 + Math.PI / 2; pts.push([c[0] + Math.cos(fc) * 0.034 + Math.cos(f) * 0.02, c[1] - 0.005, c[2] + Math.sin(fc) * 0.034 + Math.sin(f) * 0.02]); }
G = P.of('violet'); G.step = [1, 1]; G.plate(pts, [0, 0.01, 0], 0.92, 0.002);
G = P.of('rubber'); for (let k = 0; k < 3; k++) { const f = (k / 3 + 1 / 6) * Math.PI * 2 + Math.PI / 2; G.block(0.026, 0.0012, 0.007, add3(c, [Math.cos(f) * 0.03, 0.0052, Math.sin(f) * 0.03]), { e: 0, ry: -f + Math.PI / 2, col: 0.6 }); }
G = P.of('steel'); G.step = [1, 4]; G.lathe(add3(c, [0, 0.005, 0]), UP, [[0.021, 0], [0.021, 0.003], [0.015, 0.006], [0.009, 0.006]], { seg: 16, col: 0.8 });
for (let k = 0; k < 3; k++) { const f = k / 3 * Math.PI * 2 + Math.PI / 2; G.bolt(add3(c, [Math.cos(f) * 0.04, 0.005, Math.sin(f) * 0.04]), UP, 0.0055, 0.85); }
knob(P, add3(c, [0, 0.011, 0]), UP, 0.012);
reservoir(P, F, s, at(0.374));
}
return side < 0 ? mirrored(P) : P;
}
function studs(P, c, ax, fin) { const G = P.of(fin); for (let i = 0; i < 3; i++) { const f = i / 3 * Math.PI * 2 + 0.5; G.bolt(add3(c, [Math.cos(f) * 0.031, 0, Math.sin(f) * 0.031]), ax, 0.0052, 0.85); } }
function knob(P, c, ax, r) {
let G = P.of('violet'); G.step = [1, 2]; G.lathe(c, ax, [[r * 0.7, 0], [r, r * 0.12], [r, r * 0.95], [r * 0.8, r * 1.12]], { seg: 12, col: (i, m) => (m % 2 ? 1 : 0.55) });
G = P.of('alu'); G.step = [1, 6]; G.lathe(add3(c, ax, r * 1.12), ax, [[r * 0.5, 0], [r * 0.42, r * 0.2]], { seg: 6 });
}
function reservoir(P, F, s, to) {
const rc = 0.019, a = F.aW + 0.008 + rc, z = 0.104, y0 = 0.19 * s, h = 0.104, c = F.p(a, y0, z), st = (G, v) => { G.step = v; return G; };
let G = st(P.of('gold'), [1, 4]); G.lathe(c, UP, [[rc - 0.004, 0.012], [rc, 0.016], [rc, h - 0.016], [rc - 0.004, h - 0.012]], { seg: 18, caps: false, col: (i) => (i === 1 || i === 2 ? 1 : 0.7) });
G = st(P.of('violet'), [1, 3]); const cap = [[0.007, -0.002], [rc - 0.003, 0], [rc + 0.0008, 0.003], [rc + 0.0008, 0.017], [rc - 0.001, 0.018]], cc = (i, m) => (i > 1 && m % 3 === 0 ? 0.6 : 0.95); G.lathe(c, UP, cap, { seg: 18, col: cc }); G.lathe(add3(c, UP, h), [0, -1, 0], cap, { seg: 18, col: cc });
G = st(P.of('alu'), [1, 4]); for (const t of [0.032, 0.066]) G.lathe(add3(c, UP, t), UP, [[rc + 0.0004, 0], [rc + 0.002, 0.001], [rc + 0.002, 0.009], [rc + 0.0004, 0.01]], { seg: 18, caps: false, col: 0.85 });
G.lathe(add3(c, [0, -0.002, 0]), [0, -1, 0], [[0.0045, 0], [0.0045, 0.006], [0.003, 0.007], [0.003, 0.011]], { seg: 6 });
G = P.of('satin'); bar(G, F.p(F.aW + 0.0055, y0 + 0.02, z), F.p(F.aW + 0.0055, y0 + h - 0.018, z), 0.05, 0.005, [0, 0, 1], 0.8, 0.001);
G = P.of('steel'); for (const d of [0.019, -0.019]) G.bolt(F.p(F.aW + 0.008, y0 + h / 2, z + d), [1, 0, 0], 0.0045, 0.85);
const f0 = add3(c, UP, h + 0.002), bj = add3(to, [0.003, 0, 0.019]);
G = st(P.of('alu'), [1, 2]); G.lathe(f0, UP, [[0.0075, 0], [0.0075, 0.012], [0.006, 0.014]], { seg: 6 }); G.lathe(bj, [0, 0, 1], [[0.0085, -0.004], [0.0085, 0.004], [0.006, 0.004], [0.006, 0.01]], { seg: 6 });
G = st(P.of('steel'), [3, 4]); G.tube([add3(f0, [0, 0.013, 0]), add3(f0, [0.001, 0.034, -0.004]), add3(f0, [0.004, 0.05, -0.024]), add3(bj, [0.004, 0.008, 0.04]), add3(bj, [0, 0, 0.011])], 0.005, { seg: 8, smooth: 22, col: (i, m) => ((i + m) % 2 ? 1 : 0.5) });
}

