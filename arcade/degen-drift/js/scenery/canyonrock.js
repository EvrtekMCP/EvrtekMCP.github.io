// DEGEN DRIFT: the canyon's built rock (ruling 54). Mesas, buttes, fins and hoodoos whose profiles are the column's own
// (canyonart.js COLUMN): a hard bed stands as a cliff with a lip, a soft one weathers back as a ledgy slope, so the
// same pale ledge runs round every mass at the same height, as it does in the land's shader. Road cuts and slot walls
// are the mountain's one-skin cuts (alpinerock.js cuts) on either hand; arches and boulders are the mountain's too.
// Everything is flat-shaded faces lit per face at load (alpinerock.js Faces) and painted by canyonart.js rockMaterial.
import { vnoise } from '../world.js?v=1.2.8';
import * as Rock from './alpinerock.js?v=1.2.8';
import { bedY } from './canyonart.js?v=1.2.8';

// a mass's outline: its girth at angle a (bays and lobes); the land heaps its rubble to the same line (canyonland.js)
export const outline = (seed, lobe, a) => { const ca = Math.cos(a), sa = Math.sin(a), bay = vnoise(ca * 6.1 + seed * 5, sa * 6.1 - seed); return 1 + lobe * 2 * (vnoise(ca * 1.3 + seed, sa * 1.3 + seed * 2) - 0.5) + 0.24 * (vnoise(ca * 3.1 + seed * 3, sa * 3.1) - 0.5) - 0.2 * Math.max(0, bay - 0.58) / 0.42; }; // (lobes, then bays cut into them)
// A mass that rises from its rubble: o: x, z, y0 (its foot, already sunk in the ground), top (the height it reaches),
// rx, rz, rot, seed, sides, lobe (how far its outline wanders), flute (the cliffs' vertical ribs), slope (how fast the
// soft beds step back: 1 = 45 degrees), crown (0 a level top, 1 a ragged one). S: canyonart.js column().
// Returns the height it reached (a narrow one may weather to a point before `top`).
export function mesa(F, S, o) {
  const sides = o.sides || 28, seed = o.seed || 1, c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), R0 = Math.min(o.rx, o.rz), TAU = Math.PI * 2;
  const out = new Float32Array(sides), fl = new Float32Array(sides);
  for (let k = 0; k < sides; k++) {
    out[k] = outline(seed, o.lobe ?? 0.2, k / sides * TAU); fl[k] = vnoise(k * 1.93 + seed * 5, seed) - 0.5;
  }
  const rings = []; let y = o.y0, back = 0, top = o.top, was = 1;
  for (let guard = 0; guard < 200; guard++) {
    const hd = S.hard(bedY(o.x, y, o.z)), last = y >= top - 0.01, ring = [];
    if (hd > 0.6 && was <= 0.6 && rings.length) back -= 0.5; // a hard bed over a soft one: its lip stands out
    for (let k = 0; k < sides; k++) {
      const a = k / sides * TAU, rr = Math.max(0.1, out[k] * (1 + fl[k] * (o.flute ?? 0.07) * (hd > 0.6 ? 1 : 0.3) + (vnoise(k * 0.9 + seed, y * 0.45) - 0.5) * 0.04) - back / R0);
      const lx = Math.cos(a) * o.rx * rr, lz = Math.sin(a) * o.rz * rr;
      ring.push([o.x + lx * c - lz * sn, y + (last ? (vnoise(k * 1.7, seed) - 0.5) * (1 + 5 * (o.crown || 0)) : 0), o.z + lx * sn + lz * c]);
    }
    rings.push([ring, y]); if (last) break;
    const ny = Math.min(top, y + (hd > 0.6 ? 4 : 1.5));
    back += (ny - y) * (hd > 0.6 ? 0.035 : 0.85 * (o.slope ?? 1)); was = hd; y = ny;
    if (back > R0 * 0.84) top = y; // weathered to its core: this ring is its top
  }
  for (let b = 0; b < rings.length - 1; b++) {
    const [A, ya] = rings[b], [B, yb] = rings[b + 1]; F.out = [o.x, (ya + yb) / 2, o.z];
    for (let k = 0; k < sides; k++) { const k1 = (k + 1) % sides; if ((k + b) % 2) F.quad(A[k], A[k1], B[k1], B[k], 0, seed, null, o.tint ?? 1); else F.quad(A[k1], B[k1], B[k], A[k], 0, seed, null, o.tint ?? 1); }
  }
  const [T, yt] = rings[rings.length - 1]; F.out = [o.x, yt - 4, o.z];
  for (let k = 0; k < sides; k++) F.tri(T[k], T[(k + 1) % sides], [o.x, yt + 0.4, o.z], 0, seed, null, o.tint ?? 1);
  return yt;
}

// A hoodoo: a thin spire whose girth follows the beds (hard ones stand proud, soft ones are eaten back), under a cap
// stone. o: x, z, y0, h, r, seed, lean [x, z]
export function hoodoo(F, S, o) {
  const sides = 7, seed = o.seed || 1, rings = [], N = Math.max(5, Math.round(o.h / 1.1));
  for (let b = 0; b <= N; b++) {
    const t = b / N, y = o.y0 + o.h * t, hd = S.hard(bedY(o.x, y * 2.3 + seed * 7, o.z)), cap = t > 0.86 ? 1.5 - 4 * Math.abs(t - 0.93) : 0; // (its own thin beds: the column read faster)
    const g = o.r * Math.max(0.3, (1 - 0.5 * t) * (0.62 + 0.4 * hd) * (0.85 + 0.3 * vnoise(b * 3.1 + seed, seed * 2)) + cap * 0.45), ring = [];
    for (let k = 0; k < sides; k++) { const a = (k + 0.3 * Math.sin(b * 1.7 + seed)) / sides * Math.PI * 2, r = g * (0.85 + 0.3 * vnoise(k * 3.1 + seed * 7, b * 0.5)); ring.push([o.x + Math.cos(a) * r + (o.lean ? o.lean[0] * t : 0), y, o.z + Math.sin(a) * r + (o.lean ? o.lean[1] * t : 0)]); }
    rings.push(ring);
  }
  for (let b = 0; b < N; b++) { F.out = [o.x + (o.lean ? o.lean[0] * (b + 0.5) / N : 0), o.y0 + o.h * (b + 0.5) / N, o.z + (o.lean ? o.lean[1] * (b + 0.5) / N : 0)]; for (let k = 0; k < sides; k++) { const k1 = (k + 1) % sides; F.quad(rings[b][k], rings[b][k1], rings[b + 1][k1], rings[b + 1][k], 0, seed); } }
  const T = rings[N], tx = o.x + (o.lean ? o.lean[0] : 0), tz = o.z + (o.lean ? o.lean[1] : 0); F.out = [tx, o.y0 + o.h - 2, tz];
  for (let k = 0; k < sides; k++) F.tri(T[k], T[(k + 1) % sides], [tx, o.y0 + o.h + o.r * 0.25, tz], 0, seed);
}

// The road's cuts and the slot's walls: the mountain's one-skin cut, on whichever hand the plan steps the land up
// (AL.upW[hand][sample]); both hands in a slot. Leaves AL.cutH, AL.ledges and AL.underCut as the mountain's does.
export function cuts(ctx, F) {
  const AL = ctx.alp, T = ctx.track, n = T.n, H = [new Float32Array(n), new Float32Array(n)], ledges = [];
  AL.upL = new Float32Array(n); AL.up = new Float32Array(n);
  for (const q of [0, 1]) {
    for (let i = 0; i < n; i++) { AL.upL[i] = q === 0 ? 1 : -1; AL.up[i] = AL.upW[q][i]; }
    H[q].set(Rock.cuts(ctx, F)[q]); ledges.push(...AL.ledges);
  }
  AL.cutH = H; AL.ledges = ledges;
  AL.underCut = (x, z, e) => { if (e > 16.5 || e < 2.4) return false; const nr = ctx.nearRoad(x, z, 2); if (!nr) return false; return H[(x - T.x[nr.i]) * T.tz[nr.i] - (z - T.z[nr.i]) * T.tx[nr.i] >= 0 ? 0 : 1][nr.i] > 0.5; };
  return H;
}
export const Faces = Rock.Faces, arch = Rock.arch, boulders = Rock.boulders;
