
import { vnoise } from '../world.js?v=1.4.2-smooth1';
import { sweep } from '../sweep.js?v=1.4.2-smooth1';
export function crag(F, o) {
const S = o.sides || 11, B = o.beds || Math.max(4, Math.round(o.h / 6)), seed = o.seed || 1, c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), rings = [], crest = o.crest ?? 0.45;
const tb = (b) => Math.pow(b / B, 0.85), tl = tb(B - 1);
const LEDGE = o.h > 14 && sweep('cliffs'), cut = new Array(S).fill(1);
for (let b = 0; b <= B; b++) {
const t = tb(b), ring = [], shelf = [], gx = (1 - Math.pow(t, 1.25)) * 0.95 + 0.05, gz = 1 - (1 - crest) * Math.pow(t, 1.5);
for (let k = 0; k < S; k++) {
const a = (k + 0.3 * Math.sin(b * 1.3 + seed)) / S * Math.PI * 2, rib = 0.7 + 0.6 * vnoise(k * 2.3 + seed * 7, t * 1.2 + seed), bed = 1 + (vnoise(b * 5.7 + seed, k * 0.45 + seed * 3) - 0.5) * (o.jag ?? 0.34) * (b && b < B ? 1 : 0.2);
const lx = Math.cos(a) * o.rx * gx * rib * bed * cut[k], lz = Math.sin(a) * o.rz * gz * rib * bed * (cut[k] + 1) / 2;
const y = b === B ? o.h * (tl + (1 - tl) * (0.15 + 0.85 * vnoise(Math.sin(a) * 2.2 * (o.rz / 12) + seed * 1.7, seed * 5.1))) : o.h * t * (0.94 + 0.12 * vnoise(k * 1.1 + seed, b * 2.2));
ring.push([o.x + lx * c - lz * sn + (o.lean ? o.lean[0] * t : 0), o.y + y, o.z + lx * sn + lz * c + (o.lean ? o.lean[1] * t : 0)]);
if (LEDGE && b > 0 && b < B - 1 && b % 3 !== 1) { const d = Math.max(0, vnoise(k * 0.9 + seed * 2.7, b * 3.1 + seed) - 0.42) * 2.4 * Math.min(0.24, 2.6 / o.rx), p = ring[k], u = 1 - Math.min(0.3, d); cut[k] *= u; const X = lx * u, Z = lz * (1 + u) / 2; shelf.push([p[0] + (X - lx) * c - (Z - lz) * sn, p[1] + 0.12 + d * o.rx * 0.18, p[2] + (X - lx) * sn + (Z - lz) * c]); }
}
rings.push(ring); if (shelf.length) rings.push(shelf);
}
F.out = [o.x + (o.lean ? o.lean[0] * 0.4 : 0), o.y + o.h * 0.4, o.z + (o.lean ? o.lean[1] * 0.4 : 0)];
const N = rings.length - 1; for (let b = 0; b < N; b++) for (let k = 0; k < S; k++) { const k1 = (k + 1) % S; if ((k + b) % 2) F.quad(rings[b][k], rings[b][k1], rings[b + 1][k1], rings[b + 1][k], 0, seed, null, o.tint ?? 1); else F.quad(rings[b][k1], rings[b + 1][k1], rings[b + 1][k], rings[b][k], 0, seed, null, o.tint ?? 1); }
const top = rings[N];
for (let k = 1; k < S / 2; k++) { const a = top[k], b2 = top[(k + 1) % S], d = top[(S - k) % S], e = top[(S - k - 1) % S]; F.quad(a, b2, e, d, 0, seed, null, o.tint ?? 1); }
}

