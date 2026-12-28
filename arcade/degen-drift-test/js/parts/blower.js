
import { Part, lerp } from './kit.js?v=1.5.2-t1';
import { familyOf, induceOf } from './bayplace.js?v=1.5.2-t1';
import { range, ALU, CAST, flat as upright, rrect, loft, beltOn, pulley, hose, stand, seatOf, hat, showing } from './engine-vee.js?v=1.5.2-t1';
import { flatSeat, flatHat, cone } from './engine-odd.js?v=1.5.2-t1';
const Y = [0, 1, 0], Z = [0, 0, 1], BACK = [0, 0, -1], mul = (c, k) => (Array.isArray(c) ? c.map((v) => v * k) : c * k);
const BELT = ['super', 'blower', 'blowers'];
export const blowerOf = (C, lv) => { const I = induceOf(C), k = lv >= 1 ? I.bought : I.factory; return BELT.includes(k) ? k : null; };
export function supercharger(C, lv = 0) {
const P = new Part('induction'), fam = familyOf(C), fl = fam === 'flat', S = fl ? flatSeat(C) : seatOf(C), kind = blowerOf(C, lv);
if (!kind) { if (showing(C, 'induction') && (fl || fam === 'v8')) (fl ? flatHat : hat)(P, C, (C.have && C.have.engine) || 0); }
else if (kind === 'super') low(P, S, lv >= 1, fl);
else tall(P, S, kind === 'blowers' ? 2 : 1);
return stand(P, C, S.k);
}
function low(P, S, bought, fl) {
const lift = fl ? 0.078 : 0, y0 = S.y + lift, hc = Math.min(0.105, S.room - y0 - 0.022), w = Math.min(S.w, 0.125), z0 = S.z0 + 0.02, z1 = fl ? S.z1 - 0.015 : Math.max(S.z1 - 0.015, S.L - 0.03), zm = (z0 + z1) / 2, N = Math.round((z1 - z0) / 0.04), F = upright();
const cf = bought ? 'alu' : 'plastic', cc = bought ? 1 : mul(ALU, 0.85), yb = y0 + 0.012, top = (a) => { const u = Math.abs(a) / w; return yb + (hc - 0.012) * (u > 0.6 ? lerp(1, 0.55, ((u - 0.6) / 0.4) ** 2) : lerp(0.88, 1, Math.sin(u / 0.6 * Math.PI / 2))); };
let G = P.of('plastic');
if (lift) { G.step = [1, 1]; loft(G, F, [[-w * 0.62, S.y], [w * 0.62, S.y], [w * 0.8, y0], [-w * 0.8, y0]], zm - (z1 - z0) * 0.4, zm + (z1 - z0) * 0.4, { n: 4, col: mul(ALU, 0.7) }); }
G = P.of(cf); G.step = [9, 9]; G.block(2 * w + 0.024, 0.012, z1 - z0 + 0.02, [0, y0 + 0.006, zm], { e: 0.003, col: mul(cc, 0.8) });
G = P.of('steel'); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) G.bolt([q * (w + 0.004), y0 + 0.012, lerp(z0 + 0.02, z1 - 0.02, i / 3)], Y, 0.0055, 0.7);
const xs = range(13, (i) => lerp(w, -w, i / 12)), sec = [[-w, yb], [w, yb], ...xs.map((a) => [a, top(a)])];
G = P.of(cf); G.step = [1, 1]; loft(G, F, sec, z0, z1, { n: N, col: (k, m) => mul(cc, m < 2 ? 0.75 : 0.9 + 0.2 * Math.sin((m - 2) / 12 * Math.PI)), bev: 0.008 });
{ const nf = Math.max(6, Math.round((z1 - z0 - 0.04) / 0.024)), fx = range(11, (i) => lerp(w * 0.97, -w * 0.97, i / 10)), fin = [...fx.map((a) => [a, top(a) - 0.004]), ...fx.slice().reverse().map((a) => [a, top(a) + 0.013])];
G = P.of(bought ? 'cyan' : cf); G.step = [9, 2]; for (let i = 0; i < nf; i++) { const z = lerp(z0 + 0.022, z1 - 0.022, i / (nf - 1)); loft(G, F, fin, z - 0.0045, z + 0.0045, { col: bought ? 1 : mul(cc, 1.25), bev: 0.0015 }); } }
const yc = yb + (hc - 0.012) * 0.5, zb = S.zB + 0.018, pl = (za, zz) => { const g = P.of(bought ? 'alu' : 'plastic'); g.step = [1, 1]; loft(g, F, sec.map(([a, y]) => [a * 1.04, yc + (y - yc) * 1.05]), za, zz, { col: bought ? 0.85 : mul(ALU, 0.7), bev: 0.004 }); };
pl(z1, z1 + 0.018); pl(z0 - 0.014, z0);
G = P.of(bought ? 'violet' : 'steel'); for (const q of [-1, 1]) for (const r of [-1, 1]) G.bolt([q * w * 0.78, yc + r * (hc - 0.012) * 0.3, z1 + 0.018], Z, 0.006, bought ? 1 : 0.7);
G = P.of(cf); G.step = [1, 3]; G.lathe([0, yc, z1 + 0.018], Z, [[0.04, 0], [0.038, 0.012], [0.028, 0.02], [0.026, zb - z1 - 0.022]], { seg: 16, caps: false, col: mul(cc, 0.9) });
const pf = bought ? 'alu' : 'plastic', pc = bought ? 1 : 0.8, rp = 0.036, rcr = S.rc * 0.9;
pulley(P.of(pf), [0, yc, zb], Z, rp, 0.022, { col: pc, seg: 20 }); pulley(P.of(pf), [0, 0, zb], Z, rcr, 0.022, { col: pc, seg: 28 });
if (bought) { G = P.of('cyan'); G.step = [9, 3]; G.lathe([0, yc, zb + 0.026], Z, [[0.012, 0], [0.016, 0.002], [0.016, 0.008], [0.006, 0.01]], { seg: 10 }); }
beltOn(P.of('rubber'), [[0, 0, rcr], [0, yc, rp]], zb + 0.003, 0.016, { col: 1.6 });
G = P.of('satin'); G.step = [1, 3]; G.lathe([0, yc, z0 - 0.014], BACK, [[0.036, 0], [0.036, 0.016], [0.033, 0.02]], { seg: 14, caps: false, col: 0.85 });
const run = [[0, yc, z0 - 0.03], [0.02, yc, z0 - 0.052], [w * 0.8, yc + 0.004, z0 - 0.05], [w + 0.065, yc + 0.006, z0 + 0.01], [w + 0.075, yc + 0.006, z0 + 0.06]];
if (bought) cone(P, run, 0.031, [0, 0, 1]);
else { hose(P.of('rubber'), run, 0.033, { seg: 10, smooth: 12, step: [2, 3], col: 1.4 }); G = P.of('plastic'); G.step = [9, 9]; G.block(0.11, 0.07, 0.2, [w + 0.08, yc + 0.004, z0 + 0.16], { e: 0.012, col: 1.1 }); G.block(0.114, 0.01, 0.204, [w + 0.08, yc + 0.016, z0 + 0.16], { e: 0.003, col: 1.5 });
G.block(0.03, yc - 0.03 - y0, 0.03, [w + 0.03, (yc - 0.03 + y0) / 2 + 0.004, z0 + 0.16], { e: 0.002, col: CAST * 0.7 }); }
}
function tall(P, S, n) {
const avail = S.room - S.y, hs = Math.min(0.085, avail * 0.36), hc = Math.min(0.16, avail - hs - 0.034), y0 = S.y, z0 = S.z0 + 0.03, z1 = Math.max(S.z1 - 0.01, S.L - 0.015), zm = (z0 + z1) / 2, len = z1 - z0;
const w = n > 1 ? 0.082 : Math.min(0.115, S.w * 0.9), xs = n > 1 ? [w + 0.007, -(w + 0.007)] : [0], N = Math.round(len / 0.04), yb = y0 + 0.014, yt = yb + hc, zb = S.zB + 0.018, yp = yb + hc * 0.6, rp = 0.048, rcr = S.rc * 0.95;
let G = P.of('alu'); G.step = [9, 9]; G.block(2 * (xs[0] + w) + 0.03, 0.014, len + 0.03, [0, y0 + 0.007, zm], { e: 0.003, col: 0.85 });
G = P.of('steel'); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) G.bolt([q * (xs[0] + w + 0.007), y0 + 0.014, lerp(z0, z1, i / 3)], Y, 0.0055, 0.7);
for (const x of xs) { const F = upright(x);
const nb = Math.max(4, Math.round(len / 0.034)) * 2;
G = P.of('alu'); G.step = [1, 2]; loft(G, F, (t) => { const q = Math.round(t * nb) % 2 ? 1 : 0.9; return rrect(2 * w * q, hc - (1 - q) * 0.012, 0.024, 0, (yb + yt) / 2 - (1 - q) * 0.006, 3); }, z0, z1, { n: nb, col: (k) => (k % 2 ? 1.1 : 0.5), bev: 0 });
for (const [za, zz] of [[z1, z1 + 0.02], [z0 - 0.016, z0]]) { G.step = [1, 1]; loft(G, F, rrect(2 * w + 0.012, hc + 0.006, 0.022, 0, (yb + yt) / 2, 3), za, zz, { col: 0.8, bev: 0.004 }); }
G = P.of('steel'); for (const q of [-1, 1]) for (const r of [-1, 0, 1]) G.bolt([x + q * (w - 0.012), (yb + yt) / 2 + r * (hc / 2 - 0.014), z1 + 0.02], Z, 0.0055, 0.75);
G = P.of('alu'); G.step = [1, 3]; G.lathe([x, yp, z1 + 0.02], Z, [[0.042, 0], [0.04, 0.012], [0.03, 0.02], [0.028, zb - z1 - 0.024]], { seg: 16, caps: false, col: 0.9 });
pulley(P.of('alu'), [x, yp, zb], Z, rp, 0.036, { seg: 24 }); G = P.of('magenta'); G.step = [9, 3]; G.lathe([x, yp, zb + 0.04], Z, [[0.014, 0], [0.02, 0.002], [0.02, 0.008], [0.006, 0.01]], { seg: 10 });
const ws = w * 0.92, ys = yt + 0.012, zf = z1 + 0.012; G = P.of('alu'); G.step = [9, 9]; G.block(ws * 1.5, 0.012, len * 0.6, [x, yt + 0.006, zm], { e: 0.003, col: 0.8 });
G = P.of('chrome'); G.step = [1, 1]; loft(G, F, (t) => { const h = lerp(hs * 0.42, hs, t), ww = lerp(ws * 0.8, ws, t); return rrect(2 * ww, h, Math.min(0.02, h * 0.4), 0, ys + h / 2, 3); }, z0 + 0.03, zf, { n: 5, col: (k, m) => (m > 3 && m < 12 ? 1 : 0.8), bev: 0.006 });
const rh = Math.min(ws * 0.27, hs * 0.36); for (const j of [-1, 0, 1]) { const c = [x + j * ws * 0.62, ys + hs * 0.5, zf];
G = P.of('stripe'); G.step = [9, 9]; G.lathe(c, Z, [[rh, -0.002], [rh, 0.0012]], { seg: 16, col: 0.8 }); G = P.of('chrome'); G.step = [9, 3]; G.lathe(c, Z, [[rh, 0], [rh + 0.004, 0.004], [rh + 0.006, 0.001], [rh + 0.006, -0.002]], { seg: 16, caps: false });
G = P.of('gold'); G.step = [9, 9]; G.block(rh * 1.9, 0.006, 0.005, [c[0], c[1], c[2] + 0.004], { e: 0.001 }); }
}
pulley(P.of('alu'), [0, 0, zb], Z, rcr, 0.036, { seg: 28 });
beltOn(P.of('rubber'), [[0, 0, rcr], ...xs.map((x) => [x, yp, rp])], zb + 0.004, 0.028, { col: 1.7, cogs: true, th: 0.006 });
}

