// DEGEN DRIFT: the summit's crags (ruling 54 carried to the high alpine). alpinerock.js's mass is a stack of beds that
// closes to a point: right for a spire in a gorge, a cone with stripes when it is sixty metres high. A crag here has
// ribs running up it (its girth follows the angle more than the bed), stands on a long foot, and ends in a crest: a
// line along its long axis whose height runs up and down in teeth. With a thin foot it is a blade (THREE KNIVES).
// Faceted, lit per face at load and painted per pixel like every other rock (alpineart.js rockMaterial).
import { vnoise } from '../world.js?v=1.2.8';

// o: x, y (its foot, sunk already), z, rx (across), rz (along its crest), h, sides, beds, crest (the share of its
// length the crest keeps, 0 a point .. 1 a wall), lean [x, z] metres at the top, rot, seed, jag, tint
export function crag(F, o) {
  const S = o.sides || 11, B = o.beds || Math.max(4, Math.round(o.h / 6)), seed = o.seed || 1, c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), rings = [], crest = o.crest ?? 0.45;
  const tb = (b) => Math.pow(b / B, 0.85), tl = tb(B - 1);
  for (let b = 0; b <= B; b++) {
    const t = tb(b), ring = [], gx = (1 - Math.pow(t, 1.25)) * 0.95 + 0.05, gz = 1 - (1 - crest) * Math.pow(t, 1.5);
    for (let k = 0; k < S; k++) {
      const a = (k + 0.3 * Math.sin(b * 1.3 + seed)) / S * Math.PI * 2, rib = 0.7 + 0.6 * vnoise(k * 2.3 + seed * 7, t * 1.2 + seed), bed = 1 + (vnoise(b * 5.7 + seed, k * 0.45 + seed * 3) - 0.5) * (o.jag ?? 0.34) * (b && b < B ? 1 : 0.2);
      const lx = Math.cos(a) * o.rx * gx * rib * bed, lz = Math.sin(a) * o.rz * gz * rib * bed;
      // the crest's teeth: the last ring's height follows where along the crest it is
      const y = b === B ? o.h * (tl + (1 - tl) * (0.15 + 0.85 * vnoise(Math.sin(a) * 2.2 * (o.rz / 12) + seed * 1.7, seed * 5.1))) : o.h * t * (0.94 + 0.12 * vnoise(k * 1.1 + seed, b * 2.2));
      ring.push([o.x + lx * c - lz * sn + (o.lean ? o.lean[0] * t : 0), o.y + y, o.z + lx * sn + lz * c + (o.lean ? o.lean[1] * t : 0)]);
    }
    rings.push(ring);
  }
  F.out = [o.x + (o.lean ? o.lean[0] * 0.4 : 0), o.y + o.h * 0.4, o.z + (o.lean ? o.lean[1] * 0.4 : 0)];
  for (let b = 0; b < B; b++) for (let k = 0; k < S; k++) { const k1 = (k + 1) % S; if ((k + b) % 2) F.quad(rings[b][k], rings[b][k1], rings[b + 1][k1], rings[b + 1][k], 0, seed, null, o.tint ?? 1); else F.quad(rings[b][k1], rings[b + 1][k1], rings[b + 1][k], rings[b][k], 0, seed, null, o.tint ?? 1); }
  // the crest closed: the two sides of the last ring joined across it
  const top = rings[B];
  for (let k = 1; k < S / 2; k++) { const a = top[k], b2 = top[(k + 1) % S], d = top[(S - k) % S], e = top[(S - k - 1) % S]; F.quad(a, b2, e, d, 0, seed, null, o.tint ?? 1); }
}
