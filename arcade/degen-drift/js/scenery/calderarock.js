// DEGEN DRIFT: the caldera's built rock and what grows (ruling 61). On the land calderaland.js makes:
//   columns     basalt that cooled slowly cracks into six-sided columns. Where one stretch of road climbs over another
//               (the OBSIDIAN STEPS' hairpins) the bank between them is a staircase of them; at a cliffed coast they
//               stand in the cliff's face down into the sea, and out on the water as stacks
//   hornitos    little chimneys of spatter built over a lava tube's cracks, along the hot flows, their mouths glowing
//   obsidian    blocks and shards of black glass on the glass flows' backs
//   lava trees  where a flow went through a forest it chilled round the trunks: hollow pillars of stone
//   ledges      the crater's walls in benches, each a flow's edge, the lake's light on them from below
// and the boulder fields (a'a's margins, bombs on the cinders, rounded stones at the waterline), palms on the black
// beaches, burnt trunks where the forest was, ohia (the first tree on new lava), ferns in the cracks.
// Rock is flat-shaded faces lit per face at load (alpinerock.js Faces), painted by calderaart.js rockMaterial; what
// grows is the kit's (calderakit.js), instanced.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { vnoise } from '../world.js?v=1.2.8';
import * as Alp from './alpinerock.js?v=1.2.8';
import * as ART from './calderaart.js?v=1.2.8';
import * as KIT from './calderakit.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';

const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// one six-sided column from y0 (sunk) to y1, its top cut a little aslant; kind 5 basalt, 6 glass. The faces run up to
// a chamfer, then the top, worn a little domed: the worn rim catches the light, which is what tells a column from a box
export function column(F, x, z, y0, y1, r, rot, seed, kind = 5, bevel = true) {
  const lo = [], hi = [], ch = [], tx = (hash(seed) - 0.5) * 0.5, tz = (hash(seed + 3) - 0.5) * 0.5, cw = bevel ? Math.min(0.14, r * 0.2) : 0;
  for (let k = 0; k < 6; k++) { const a = rot + k * Math.PI / 3, rr = r * (0.9 + 0.2 * hash(seed + k * 7)), cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, ty = cx * tx + cz * tz, ki = (rr - cw) / rr; lo.push([x + cx, y0, z + cz]); hi.push([x + cx, y1 + ty - cw, z + cz]); ch.push([x + cx * ki, y1 + ty, z + cz * ki]); }
  F.out = [x, (y0 + y1) / 2, z];
  for (let k = 0; k < 6; k++) { const k1 = (k + 1) % 6; F.quad(lo[k], lo[k1], hi[k1], hi[k], kind, seed); }
  F.out = [x, y1 - 1, z]; for (let k = 0; k < 6; k++) { const k1 = (k + 1) % 6; if (cw) F.quad(hi[k], hi[k1], ch[k1], ch[k], kind, seed); F.tri(ch[k], ch[k1], [x, y1 + 0.06, z], kind, seed); }
}

export function build(ctx, { F, free }) {
  const AL = ctx.cal, T = ctx.track, R = ctx.R2, h = ctx.hAt, hi = ctx.tier >= 2, sea = AL.sea, st = { columns: 0, stacks: 0, hornitos: 0, obsidian: 0, trees: 0, ledges: 0 }, glows = [];
  const glass = ctx.course.id === 'obsidian-steps';
  // ---- the staircase: wherever another stretch of road runs close above this one, the bank between in steps of columns
  for (let i = 0; i < T.n; i += hi ? 2 : 3) {
    if (T.kind[i] >= 2) continue;
    for (const sg of [1, -1]) {
      let j = -1, L = 0; const lx = T.tz[i] * sg, lz = -T.tx[i] * sg;
      for (let l = T.half[i] + 5; l < T.half[i] + 56; l += 2) { const nr = ctx.nearRoad(T.x[i] + lx * l, T.z[i] + lz * l, 3); if (nr) { const dj = Math.abs(nr.i - i), far = Math.min(dj, T.n - dj); if (far > 45 && nr.d < T.half[nr.i] + 1) { j = nr.i; L = l; break; } } }
      if (j < 0 || T.kind[j] >= 2) continue;
      const dy = T.y[j] - T.y[i]; if (dy < 3.2) continue; // (built once, from the lower road)
      const e0 = T.half[i] + 0.6 + 3.4, e1 = L - T.half[j] - 0.6 - 3.4, G = e1 - e0; if (G < 6) continue;
      const nst = Math.max(2, Math.round(dy / 2.1));
      // three rows to a step, packed as columns pack (the middle row set half a spacing along), each row a little
      // higher than the one below it, so the bank reads as a cascade of columns and not as a stack of crates (MEDIUM:
      // two rows of wider columns, the second set along, their tops unchamfered: a phone's memory, the same reading)
      const dS = T.step * (hi ? 2 : 3), rows = hi ? [-1.05, 0, 1.05] : [-0.8, 0.8];
      for (let k = 1; k <= nst; k++) for (const du of rows) {
        const u = e0 + G * (k - 0.5) / nst + du + (hash(i * 3.1 + k) - 0.5) * 0.4, al = du === rows[1] ? dS * 0.5 : 0; // (metres out from the lower road's middle; along it)
        const xx = T.x[i] + lx * u + T.tx[i] * al, zz = T.z[i] + lz * u + T.tz[i] * al, r = (hi ? 0.52 : 0.62) + hash(i + k * 5.3 + du) * 0.2;
        if (!ctx.clear(xx, zz, r, 0.6)) continue;
        const g = ctx.ground(xx, zz, r), top = Math.max(g + 0.35, T.y[i] - 0.6 + dy * (k - 0.15 + du * 0.2 + (hash(i * 0.7 + k + du) - 0.5) * 0.3) / nst);
        if (top > T.y[j] - 0.4) continue;
        column(F, xx, zz, g - 1.4, top, r, T.psi[i] + hash(i) * 1.04, i * 0.37 + k, glass ? 6 : 5, hi); st.columns++;
      }
      free.take(T.x[i] + lx * (e0 + G / 2), T.z[i] + lz * (e0 + G / 2), G / 2);
    }
  }
  // ---- a cliffed coast: columns in its face down into the water; stacks of them out on it
  for (let s = 0; s < T.length; s += hi ? 3.2 : 4.4) {
    const i = AL.idx(s); if (AL.sand[i] > 0.3 || AL.coastD[i] > 150 || T.kind[i] >= 2) continue;
    const sg = -AL.inHand[i], lx = T.tz[i] * sg, lz = -T.tx[i] * sg; let foot = -1;
    for (let e = AL.coastD[i] * 0.45; e < AL.coastD[i] * 1.7; e += 2) { const x = T.x[i] + lx * (T.half[i] + e), z = T.z[i] + lz * (T.half[i] + e); if (h(x, z) < sea + 0.8) { foot = e; break; } }
    if (foot < 0) continue;
    for (let k = 0; k < 2; k++) {
      const e = foot - 2.2 - k * 1.8 + (hash(s + k) - 0.5), x = T.x[i] + lx * (T.half[i] + e) + T.tx[i] * (hash(s * 1.3 + k) - 0.5) * 2, z = T.z[i] + lz * (T.half[i] + e) + T.tz[i] * (hash(s * 1.7 + k) - 0.5) * 2;
      if (ctx.edge(x, z) < 6) continue; const top = h(x, z) - 0.2 + (hash(s * 2.1 + k) - 0.5) * 1.2; if (top < sea + 1.5) continue;
      column(F, x, z, sea - 6, top, 0.85 + hash(s + k * 9) * 0.45, hash(s) * 1.04, s * 0.11 + k, 5); st.columns++;
    }
    if (hash(s * 0.37) < (hi ? 0.05 : 0.03)) { // a stack out on the water
      const e = foot + 12 + hash(s) * 26, x = T.x[i] + lx * (T.half[i] + e), z = T.z[i] + lz * (T.half[i] + e); if (h(x, z) > sea - 1.5) continue;
      const H = 6 + hash(s * 3) * 14, n = 5 + Math.floor(hash(s * 5) * 6);
      for (let k = 0; k < n; k++) { const a = k * 2.4, rr = k ? 1.4 + (k % 3) * 1.1 : 0; column(F, x + Math.cos(a) * rr, z + Math.sin(a) * rr, sea - 9, sea + H * (1 - 0.12 * rr) + (hash(s + k) - 0.5) * 2, 1.1, hash(s) * 1.04, s + k, 5); }
      st.stacks++; (AL.stacks ||= []).push([x, z, H]);
    }
  }
  // ---- along the flows: hornitos over the hot ones, obsidian on the glass, lava trees where the forest was
  for (const FL of AL.flows) {
    let since = 99;
    for (const sgm of FL.segs) {
      since += 7; const ux = sgm.bx - sgm.ax, uz = sgm.bz - sgm.az, ul = Math.hypot(ux, uz) || 1, nx = -uz / ul, nz = ux / ul;
      if (FL.kind !== 2 && since > (sgm.hot > 0.1 ? 26 : 60) && R() < 0.7) { // a hornito, beside the channel
        const off = sgm.w * (0.34 + R() * 0.2) * (R() < 0.5 ? 1 : -1), x = sgm.ax + nx * off, z = sgm.az + nz * off, r = 1.3 + R() * 1.6;
        if (ctx.clear(x, z, r + 1, 2) && free(x, z, r)) {
          const g = ctx.ground(x, z, r), H = r * (1.3 + R() * 0.9);
          Alp.mass(F, { x, y: g - 1, z, rx: r, rz: r * (0.8 + R() * 0.3), h: H + 1, sides: hi ? 9 : 7, beds: 4, taper: 0.62, jag: 0.55, seed: x * 0.1 + z, kind: 4, tint: 1.2 });
          free.take(x, z, r); ctx.placed.push({ x, z, r, y0: g - 1, what: 'cal-hornito' }); st.hornitos++; since = 0;
          const hot = sgm.hot > 0.05; glows.push([x, g + H + 0.4, z, hot ? [1, 0.36, 0.08] : [0.6, 0.16, 0.04], hot ? 2.6 : 1.2]); AL.steam.push([x, g + H, z, hot ? 1 : 0.4]);
        }
      }
      if (FL.kind === 2) for (let m = 0; m < (hi ? 3 : 2); m++) { // obsidian: blocks and shards on the glass flow's back
        const off = (R() - 0.5) * 1.6 * sgm.w * 0.8, x = sgm.ax + nx * off + ux * R(), z = sgm.az + nz * off + uz * R(), big = R() < 0.35, r = big ? 2 + R() * 3 : 0.5 + R() * 1.1;
        if (!ctx.clear(x, z, r + 0.5, 1.5) || !free(x, z, r * 0.8)) continue; const g = ctx.ground(x, z, r);
        Alp.mass(F, { x, y: g - 0.8, z, rx: r, rz: r * (0.5 + R() * 0.6), h: r * (big ? 1.1 : 1.6) + 0.8, sides: 5 + Math.floor(R() * 3), beds: big ? 3 : 2, taper: big ? 0.35 : 0.85, jag: 0.7, seed: x + z * 0.3, kind: 3, rot: R() * 6.28, lean: [(R() - 0.5) * r, (R() - 0.5) * r] });
        free.take(x, z, r * 0.8); ctx.placed.push({ x, z, r: r * 0.9, y0: g - 0.8, what: 'cal-obsidian' }); st.obsidian++;
      }
    }
  }
  // glass outcrops along the glass stretches' own banks too
  if (glass) for (let s = 0; s < T.length; s += 6) { const i = AL.idx(s); if (AL.biome[i] !== 2 && AL.biome[i] !== 8) continue; if (R() < 0.6) continue; const sg = R() < 0.5 ? 1 : -1, e = 4 + R() * 26, p = T.point(s, sg * (T.half[i] + 0.6 + e)), r = 0.6 + R() * R() * 2.4; if (!ctx.clear(p[0], p[2], r + 0.6, 1.4) || !free(p[0], p[2], r)) continue; const g = ctx.ground(p[0], p[2], r); Alp.mass(F, { x: p[0], y: g - 0.7, z: p[2], rx: r, rz: r * 0.7, h: r * 1.5 + 0.7, sides: 5, beds: 2, taper: 0.8, jag: 0.7, seed: s, kind: 3, rot: R() * 6.28 }); free.take(p[0], p[2], r); ctx.placed.push({ x: p[0], z: p[2], r, y0: g - 0.7, what: 'cal-obsidian' }); st.obsidian++; }
  // lava trees: the burnt stretches and the village
  for (let s = 0; s < T.length; s += 5) {
    const i = AL.idx(s); if (AL.biome[i] !== 6 && AL.biome[i] !== 3) continue; if (R() < (hi ? 0.7 : 0.82)) continue;
    const sg = R() < 0.5 ? 1 : -1, e = 6 + R() * 50, p = T.point(s, sg * (T.half[i] + 0.6 + e)), r = 0.5 + R() * 0.5;
    if (!ctx.clear(p[0], p[2], r + 0.5, 1.5) || !free(p[0], p[2], r + 0.3)) continue; const g = ctx.ground(p[0], p[2], r * 1.4);
    Alp.mass(F, { x: p[0], y: g - 0.6, z: p[2], rx: r * 1.3, rz: r * 1.2, h: 1.8 + R() * 2.4, sides: 7, beds: 4, taper: -0.15, jag: 0.35, seed: s * 0.3, kind: 0, tint: 0.9 });
    free.take(p[0], p[2], r + 0.3); ctx.placed.push({ x: p[0], z: p[2], r: r * 1.3, y0: g - 0.6, what: 'cal-lava-tree' }); st.trees++;
  }
  // ---- the crater's walls in benches, the lake's light on them
  if (AL.lake) {
    const Lk = AL.lake, top = ctx.bbox.minY - 2, nL = 4, da = (hi ? 1.6 : 2.6) * Math.PI / 180;
    for (let l = 0; l < nL; l++) {
      const y = Lk.y + 5 + (top - Lk.y - 9) * (l + 0.5) / nL, ring = [];
      for (let a = 0; a < Math.PI * 2 - 1e-6; a += da) {
        const ca = Math.cos(a), sa = Math.sin(a); let rr = -1;
        for (let d = Lk.r + 4; d > Lk.r - 44; d -= 1) { if (h(Lk.x + ca * d, Lk.z + sa * d) < y) { rr = d; break; } }
        ring.push(rr < 0 ? null : [ca, sa, rr + (vnoise(a * 9 + l * 3, l) - 0.5) * 1.6]);
      }
      for (let k = 0; k < ring.length; k++) {
        const A = ring[k], B = ring[(k + 1) % ring.length]; if (!A || !B) continue;
        const P = (q, dr, yy) => [Lk.x + q[0] * (q[2] + dr), yy, Lk.z + q[1] * (q[2] + dr)], hb = (q, dr) => h(Lk.x + q[0] * (q[2] + dr), Lk.z + q[1] * (q[2] + dr));
        const ya = y + (vnoise(k * 0.4, l * 7) - 0.5) * 1.2, yb = y + (vnoise((k + 1) * 0.4, l * 7) - 0.5) * 1.2;
        F.out = [Lk.x + A[0] * (A[2] + 8), y - 6, Lk.z + A[1] * (A[2] + 8)];
        F.quad(P(A, -1.6, ya - 5), P(B, -1.6, yb - 5), P(B, -0.2, yb + 0.35), P(A, -0.2, ya + 0.35), 1, l * 3.7);
        F.quad(P(A, -0.2, ya + 0.35), P(B, -0.2, yb + 0.35), P(B, 3, Math.min(yb + 0.35, hb(B, 3) - 0.25)), P(A, 3, Math.min(ya + 0.35, hb(A, 3) - 0.25)), 0, l * 3.7);
        st.ledges++;
      }
    }
  }
  if (glows.length) for (const [x, y, z, c, s] of glows) ctx.glow(x, y, z, c, s, -0.6 - hash(x) * 0.8);
  return st;
}

// ---------------------------------------------------------------- the boulder fields (instanced, two shapes)
export function boulderField(ctx, { free, hi }) {
  const AL = ctx.cal, T = ctx.track, R = ctx.R2, h = ctx.hAt, sea = AL.sea, rocks = [], bombs = [];
  // a'a's margins: the clinker's big blocks tumbled off its edges
  for (const FL of AL.flows) if (FL.kind === 0) for (const sgm of FL.segs) for (let m = 0; m < (hi ? 3 : 2); m++) {
    const ux = sgm.bx - sgm.ax, uz = sgm.bz - sgm.az, ul = Math.hypot(ux, uz) || 1, sd = R() < 0.5 ? 1 : -1, off = sgm.w * (0.78 + R() * 0.3) * sd, t = R();
    const x = sgm.ax + ux * t - uz / ul * off, z = sgm.az + uz * t + ux / ul * off, r = 0.4 + R() * R() * 1.6;
    if (ctx.clear(x, z, r, 1) && free(x, z, r * 0.8)) rocks.push([x, z, r, 0.55 + R() * 0.4, 0.75]);
  }
  // beside the road: rubble, talus under the cuts, bombs on the cinders, rounded stones at the waterline
  for (let s = 0; s < T.length; s += hi ? 3 : 4.5) {
    const i = AL.idx(s), b = AL.biome[i];
    for (const [q, sg] of [[0, 1], [1, -1]]) {
      const Hc = AL.cutH ? AL.cutH[q][i] : 0;
      if (Hc > 3 && R() < 0.55) { const p = T.point(s, sg * (T.half[i] + 0.6 + 1.6 + R() * 1.6)); if (ctx.clear(p[0], p[2], 0.5, 0.5)) rocks.push([p[0], p[2], 0.25 + R() * R() * 0.9, 0.6 + R() * 0.4, 0.95]); continue; }
      if (R() < 0.35) { const e = 2.5 + R() * 14, p = T.point(s, sg * (T.half[i] + 0.6 + e)), r = 0.3 + R() * R() * 1.6; if (h(p[0], p[2]) > sea + 0.6 && ctx.clear(p[0], p[2], r, 1) && free(p[0], p[2], r) && !(AL.underCut && AL.underCut(p[0], p[2], e))) rocks.push([p[0], p[2], r, 0.55 + R() * 0.5, 0.9]); }
      if (b === 4 && R() < 0.5) { const e = 2 + R() * 30, p = T.point(s, sg * (T.half[i] + 0.6 + e)), r = 0.25 + R() * 0.55; if (ctx.clear(p[0], p[2], r, 0.8) && free(p[0], p[2], r)) bombs.push([p[0], p[2], r, 0.55, 0.8]); }
    }
  }
  for (let s = 0; s < T.length; s += 5) { // the beaches' rounded stones, at the waterline
    const i = AL.idx(s); if (AL.sand[i] < 0.5 || R() < 0.45) continue;
    const sg = -AL.inHand[i], lx = T.tz[i] * sg, lz = -T.tx[i] * sg;
    for (let e = AL.coastD[i] * 0.4; e < AL.coastD[i] * 1.6; e += 2) { const x = T.x[i] + lx * (T.half[i] + e), z = T.z[i] + lz * (T.half[i] + e), y = h(x, z); if (y < sea + 0.9) { const r = 0.4 + R() * R() * 1.5; if (y > sea - 0.8 && free(x, z, r)) rocks.push([x, z, r, 0.6, 0.7]); break; } }
  }
  // the steep and the cones' flanks: scattered blocks
  { const { x0, z0, ext } = ctx.terrainBox, want = hi ? 700 : 260; let got = 0;
    for (let t = 0; t < want * 12 && got < want; t++) { const x = x0 + R() * ext, z = z0 + R() * ext, e = ctx.edge(x, z); if (e < 6 || e > 360) continue; const y = h(x, z); if (y < sea + 1) continue; const stp = Math.abs(h(x + 6, z) - h(x - 6, z)) + Math.abs(h(x, z + 6) - h(x, z - 6)); if (stp < 5) continue; const r = 0.6 + R() * R() * 3.4; if (!ctx.clear(x, z, r, 3) || !free(x, z, r * 0.6)) continue; rocks.push([x, z, r, 0.6 + R() * 0.4, 0.85]); got++; } }
  rocks.push(...(AL.extraRocks || [])); // (round 2: the outcrops' broken drums, the fumaroles' rings: calderaroad.js)
  const bmat = ART.rockMaterial(ctx, AL.zone, AL.air, { hi, photo: hi ? 'rock_boulder_dry' : 'rock_face_03' });
  ctx.noReflect.push(...Alp.boulders(ctx, bmat, rocks, 'cal-rocks'));
  if (bombs.length) ctx.noReflect.push(...Alp.boulders(ctx, bmat, bombs, 'cal-bombs'));
  return rocks.length + bombs.length;
}

// ---------------------------------------------------------------- what grows
export function grow(ctx, { free, snags: into = null }) {
  const AL = ctx.cal, T = ctx.track, R = ctx.R2, h = ctx.hAt, hi = ctx.tier >= 2, sea = AL.sea, fo = [0, 0, 0];
  const flat = (x, z, r) => Math.abs(h(x + r, z) - h(x - r, z)) + Math.abs(h(x, z + r) - h(x, z - r));
  const palms = [[], [], []], dead = [], snags = [[], [], []], ohia = [[], []], ferns = [];
  const onFlow = (x, z) => AL.flowAt && AL.flowAt(x, z, fo)[0] > 0.3;
  // palms on the black beaches (in groups, leaning to the sea), dead ones where the flows came near
  for (let s = 0; s < T.length; s += 9) {
    const i = AL.idx(s); if (AL.sand[i] < 0.5 || R() < 0.35) continue;
    const sg = -AL.inHand[i], n = 1 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) {
      const e = 6 + R() * Math.min(40, AL.coastD[i] * 0.75), p = T.point(s + (R() - 0.5) * 8, sg * (T.half[i] + 0.6 + e)), y = h(p[0], p[2]);
      if (y < sea + 1.4 || flat(p[0], p[2], 2) > 2.4 || !ctx.clear(p[0], p[2], 8, 1) || !free(p[0], p[2], 1.2)) continue;
      free.take(p[0], p[2], 1.2); const ry = Math.atan2(T.tx[i] * sg, T.tz[i] * sg) + (R() - 0.5) * 0.8, v = Math.floor(R() * 3); // (the kit's palm leans toward +x: turned to lean out over the sand)
      if (onFlow(p[0], p[2]) || R() < 0.12) dead.push([p[0], p[2], ry, 0.9 + R() * 0.3, null]); else palms[v].push([p[0], p[2], ry, 0.85 + R() * 0.35, null]);
    }
  }
  // burnt trunks: the burnt stretches, the village, the rim's outside; ohia on the old ground; ferns in the cracks
  const { x0, z0, ext } = ctx.terrainBox;
  // (in stands and clearings, as a burnt forest stands: a slow field over the land says how thick they grow here)
  const stand = (x, z) => { const a = Math.sin(x * 0.021 + Math.sin(z * 0.017) * 2.1) * Math.sin(z * 0.019 + Math.sin(x * 0.013) * 1.7); return a * a; };
  // (round 2: near the road they stand in groups, calderaroad.js stands; out here a thinner scatter for the distance)
  for (let t = 0, got = 0, want = hi ? 170 : 70; t < want * 24 && got < want; t++) {
    const x = x0 + R() * ext, z = z0 + R() * ext, e = ctx.edge(x, z); if (e < 55 || e > 190 || R() > 0.08 + stand(x, z) * 1.4 || (AL.lake && Math.hypot(x - AL.lake.x, z - AL.lake.z) < AL.lake.r + 12)) continue;
    const nr = ctx.nearRoad(x, z, 3), b = nr ? AL.biome[nr.i] : -1; if (b !== 6 && b !== 3 && b !== 7 && !(b === 0 && R() < 0.25)) continue;
    if (h(x, z) < sea + 1.5 || flat(x, z, 1.5) > 3 || !ctx.clear(x, z, 1.6, 1) || !free(x, z, 0.8)) continue;
    free.take(x, z, 0.6); (into ? into[(hi ? [0, 3, 4] : [0, 3, 3])[Math.floor(R() * 3)]] : snags[Math.floor(R() * 3)]).push([x, z, R() * 6.28, 0.6 + R() * R() * 1.0 + stand(x, z) * 0.3, null]); got++;
  }
  for (let t = 0, got = 0, want = hi ? 220 : 90; t < want * 12 && got < want; t++) {
    const x = x0 + R() * ext, z = z0 + R() * ext, e = ctx.edge(x, z); if (e < 6 || e > 200) continue;
    const nr = ctx.nearRoad(x, z, 3), b = nr ? AL.biome[nr.i] : -1; if (b === 4 || b === 5 || b === 7 || b === 8 || b === 6) continue;
    const y = h(x, z); if (y < sea + 2 || onFlow(x, z) || flat(x, z, 2) > 3 || !ctx.clear(x, z, 2.2, 1) || !free(x, z, 1.2)) continue;
    let cone = false; for (const K of AL.cones) if (Math.hypot(x - K.x, z - K.z) < K.r * 1.1) cone = true; if (cone) continue;
    free.take(x, z, 1); ohia[Math.floor(R() * 2)].push([x, z, R() * 6.28, 0.8 + R() * 0.6, null]); got++;
  }
  if (hi) for (let s = 0; s < T.length; s += 1.6) {
    const i = AL.idx(s), b = AL.biome[i]; if (b === 4 || b === 5 || b === 7 || b === 8 || R() < 0.6) continue;
    const e = 1.6 + R() * R() * 18, p = T.point(s, (R() < 0.5 ? 1 : -1) * (T.half[i] + 0.6 + e)); if (h(p[0], p[2]) < sea + 1 || onFlow(p[0], p[2]) || !ctx.clear(p[0], p[2], 1, 0.4) || !free(p[0], p[2], 0.5, 0.1)) continue;
    ferns.push([p[0], p[2], R() * 6.28, 0.5 + R() * 0.7, null]);
  }
  palms.forEach((L, v) => D.place(ctx, 'cal-palm-' + v, KIT.palm(v), L, { aoH: 7, sink: 0.1 }));
  D.place(ctx, 'cal-palm-dead', KIT.palmDead(1), dead, { aoH: 6, sink: 0.1 });
  if (!into) snags.forEach((L, v) => D.place(ctx, 'cal-snag-' + v, KIT.snag(v), L, { aoH: 5, sink: 0.2 })); // (else the stands place them: calderaroad.js)
  ohia.forEach((L, v) => D.place(ctx, 'cal-ohia-' + v, KIT.ohia(v), L, { aoH: 3, sink: 0.1 }));
  if (ferns.length) D.place(ctx, 'cal-ferns', KIT.fern(), ferns, { aoH: 0.6, sink: 0.05, audit: false });
  return { palms: palms.reduce((a, L) => a + L.length, 0) + dead.length, snags: snags.reduce((a, L) => a + L.length, 0), ohia: ohia.reduce((a, L) => a + L.length, 0), ferns: ferns.length };
}
