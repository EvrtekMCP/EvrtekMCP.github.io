// DEGEN DRIFT: what grows on the mountain (ruling 54, the mountain showpiece). Eight kinds of tree in mixes of age and
// size, stands by stretch, slope and altitude (spruce and old pine in the forest, larch and juniper on the open cliff
// and the alp, birch at the village edge, firs and dwarf larch toward the snow, snags and junipers on the steep), and
// undergrowth close to the road where it is seen: ferns, bracken, grasses, fireweed, heather, daisies, berry bushes,
// stumps and the root plates of fallen trees. Everything is a card from one atlas (alpineart.js): three draws in all.
import * as ART from './alpineart.js?v=1.2.8';
import { BIOME, cover } from './alpine.js?v=1.2.8';
import { fbm } from '../world.js?v=1.2.8';
import * as Tree from './alpinetree.js?v=1.2.8';

// kind: [least height, most height (metres), width over height, sway at the top (metres per metre of height), trunk radius share]
const TREE = {
  spruce: [10, 25, 0.5, 0.012, 0.035], pine: [14, 27, 0.5, 0.016, 0.03], larch: [9, 21, 0.5, 0.022, 0.03], birch: [8, 15, 0.5, 0.03, 0.03],
  fir: [6, 15, 0.5, 0.012, 0.04], young: [2.2, 6, 0.5, 0.03, 0.05], snag: [6, 14, 0.5, 0.004, 0.04], sapling: [1.8, 5, 0.5, 0.04, 0.04],
  juniper: [3, 6.5, 1, 0.012, 0.07], bush: [1, 2.3, 1, 0.03, 0.2],
};
// how far a kind's boughs reach at eye height, as a share of its card's width (a tree stands no nearer the road than that)
const SKIRT = { spruce: 0.46, fir: 0.32, young: 0.46, sapling: 0.38, juniper: 0.46, bush: 0.46, larch: 0.36, pine: 0.07, birch: 0.2, snag: 0.14 };
const UNDER = { fern: [0.7, 1.3], bracken: [0.8, 1.4], grass: [0.4, 0.85], tallgrass: [0.8, 1.5], fireweed: [1, 1.8], daisy: [0.4, 0.7], stump: [0.7, 1.2], berry: [0.5, 1], reeds: [1.2, 2.1], heather: [0.4, 0.75], rootwad: [1.6, 2.6], sedge: [0.5, 0.95], bush: [0.9, 1.9] };

function pickTree(b, hi, steep, sp, R) {
  if (steep > 6.5) { const r = R(); return r < 0.5 ? 'juniper' : r < 0.62 ? 'snag' : 'young'; }
  if (hi > 0.8) { const r = R(); return r < 0.5 ? 'fir' : r < 0.75 ? 'juniper' : 'sapling'; }
  if (hi > 0.5) { const r = R(); return r < 0.42 ? 'fir' : r < 0.7 ? 'larch' : r < 0.86 ? 'spruce' : 'snag'; }
  const r = R();
  switch (b) {
    case BIOME.hollow: return r < 0.55 ? 'spruce' : r < 0.8 ? 'pine' : r < 0.88 ? 'snag' : r < 0.95 ? 'young' : 'birch';
    case BIOME.cliff: return r < 0.34 ? 'pine' : r < 0.44 ? 'larch' : r < 0.62 ? 'juniper' : r < 0.74 ? 'snag' : r < 0.86 ? 'young' : 'spruce';
    case BIOME.alp: return r < 0.28 ? 'larch' : r < 0.38 ? 'sapling' : r < 0.62 ? 'fir' : r < 0.76 ? 'young' : r < 0.88 ? 'spruce' : 'juniper';
    case BIOME.village: return r < 0.26 ? 'birch' : r < 0.36 ? 'larch' : r < 0.66 ? 'spruce' : r < 0.8 ? 'pine' : r < 0.9 ? 'bush' : 'young';
    case BIOME.gorge: return r < 0.4 ? 'juniper' : r < 0.5 ? 'snag' : r < 0.8 ? 'pine' : 'young';
    default: // the forest and the wild land: stands of one kind (sp) with the others mixed in
      if (sp > 0.64 && r < 0.4) return r < 0.25 ? 'larch' : 'birch';
      if (sp < 0.42 && r < 0.75) return 'spruce';
      return r < 0.45 ? 'spruce' : r < 0.72 ? 'pine' : r < 0.84 ? 'young' : r < 0.9 ? 'larch' : r < 0.96 ? 'snag' : 'birch';
  }
}
function pickUnder(b, m, e, wet, R) {
  const r = R();
  if (wet) return r < 0.5 ? 'reeds' : r < 0.8 ? 'sedge' : 'fern';
  if (e < 3.2) return r < 0.4 ? 'grass' : r < 0.64 ? 'tallgrass' : r < 0.78 ? 'sedge' : r < 0.85 ? 'fern' : r < 0.9 ? 'daisy' : r < 0.94 ? 'bracken' : r < 0.975 ? 'fireweed' : 'heather';
  if (m > 0.5) return r < 0.32 ? 'tallgrass' : r < 0.6 ? 'grass' : r < 0.78 ? 'sedge' : r < 0.86 ? 'daisy' : r < 0.91 ? 'fireweed' : r < 0.96 ? 'heather' : 'berry';
  switch (b) {
    case BIOME.cliff: case BIOME.gorge: return r < 0.2 ? 'heather' : r < 0.48 ? 'sedge' : r < 0.74 ? 'grass' : r < 0.78 ? 'fireweed' : r < 0.9 ? 'berry' : 'bush';
    case BIOME.alp: return r < 0.3 ? 'heather' : r < 0.5 ? 'tallgrass' : r < 0.66 ? 'daisy' : r < 0.82 ? 'berry' : 'sedge';
    default: return r < 0.36 ? 'fern' : r < 0.52 ? 'bracken' : r < 0.67 ? 'berry' : r < 0.74 ? 'stump' : r < 0.84 ? 'grass' : r < 0.88 ? 'rootwad' : 'bush';
  }
}

// free: is this spot unoccupied (detail.js occupancy); keep: an extra test (the rock cuts, the gorge's river)
export function grow(ctx, { free = () => true, keep = () => true } = {}) {
  const AL = ctx.alp, T = ctx.track, R = ctx.R2, hi = ctx.tier >= 2, h = ctx.hAt, L = [0, 0, 0], snow0 = AL.air.snow0;
  const SOLID = { spruce: 'spruce', fir: 'fir', pine: 'pine', larch: 'larch', snag: 'snag' }, solid = {};
  const near = [], far = [], under = [], mat = (AL.foliage ||= ART.foliageMaterial(ctx, (AL.atlas ||= ART.atlas(ctx, 1024)).tex, AL.air, { mistRead: hi }));
  const steepAt = (x, z) => Math.abs(h(x + 4, z) - h(x - 4, z)) + Math.abs(h(x, z + 4) - h(x, z - 4));
  const light = (x, y, z, ht, k = 1.6) => { ctx.light(x, y + ht * 0.5, z, 0, 0.6, 0, L, ctx.sunVis(x, y + ht * 0.6, z) * 0.6 + 0.4); const v = k * (0.82 + R() * 0.32); return [L[0] * v * (0.92 + R() * 0.16), L[1] * v, L[2] * v * (0.92 + R() * 0.16)]; };
  const tree = (x, z, b, e, big = 1) => {
    const y0 = h(x, z), rel = y0 - ctx.memAt(x, z), st = steepAt(x, z), cv = cover(ctx, x, z, rel, st, b);
    // (beside the road every stretch keeps some trees, however open it is)
    if (R() > Math.max(cv[0] * (e < 14 ? 1.15 : 1), e < 36 ? [0, 0.42, 0.22, 0.38, 0, 0.3][b] || 0 : 0)) return false;
    let kind = pickTree(b, rel / snow0, st, fbm(x * 0.017 + 9.1, z * 0.017 + 4.3), R), K = TREE[kind];
    const age = Math.pow(R(), 1.6); let ht = (K[0] + (K[1] - K[0]) * age) * big * (b === BIOME.hollow ? 1.18 : 1);
    // by the road a skirted tree gives way to one that stands on a clear trunk, or to a small one
    if (e < ht * K[2] * SKIRT[kind] + 1.2) { kind = b === BIOME.village ? 'birch' : b === BIOME.alp || b === BIOME.cliff ? (R() < 0.14 ? 'snag' : R() < 0.5 ? 'pine' : 'young') : R() < 0.7 ? 'pine' : 'young'; K = TREE[kind]; ht = K[0] + (K[1] - K[0]) * (kind === 'pine' ? 0.4 + 0.6 * age : age * 0.5); if (e < ht * K[2] * SKIRT[kind] + 1.2) return false; }
    const r = Math.max(0.25, ht * K[4]);
    if (!ctx.clear(x, z, r, 0.9) || !free(x, z, r + 0.6) || !keep(x, z, r, e)) return false;
    const y = ctx.ground(x, z, r) - 0.25;
    const tn = light(x, y, z, ht); if (kind === 'larch' || kind === 'birch' || kind === 'sapling') { tn[0] *= 0.74 + R() * 0.24; tn[1] *= 0.82 + R() * 0.16; tn[2] *= 0.9 + R() * 0.3; }
    if (hi && e < 36 && SOLID[kind]) { (solid[SOLID[kind] + (R() < 0.5 ? 1 : 2)] ||= []).push([x, y, z, R() * 6.28, ht, tn]); ctx.placed.push({ x, z, r, y0: y, what: 'alp-' + kind }); return true; }
    (e < (hi ? 75 : 24) ? near : far).push([x, y, z, R() * 3.14, ht * K[2] * (0.88 + R() * 0.24), ht, kind, tn, ht * K[3]]);
    ctx.placed.push({ x, z, r, y0: y, what: 'alp-' + kind, skip: e > 90 }); // (far off the road: nothing to audit, no contact shadow)
    return true;
  };
  // beside the road: bands out from the wall, both hands, the whole lap
  const bands = hi ? [[2.6, 8], [8, 16], [16, 28], [28, 44], [44, 64], [64, 90]] : [[2.8, 9], [9, 19], [19, 34], [34, 56], [56, 84]], ds = hi ? 1.7 : 3.3;
  for (let s = 0; s < T.length; s += ds) {
    const i = Math.floor(s / T.step) % T.n; if (T.kind[i] === 2) continue;
    for (const sg of [1, -1]) for (const [e0, e1] of bands) {
      const e = e0 + R() * (e1 - e0), p = T.point(s + (R() - 0.5) * ds, sg * (T.half[i] + 0.6 + e)), te = ctx.edge(p[0], p[2]);
      if (te < e * 0.7 || te < 2.4) continue;
      tree(p[0], p[2], AL.biome[i], te, e0 < 9 ? 1.1 : 1);
    }
  }
  // the slopes beyond, out to where the land's own painted forest takes over
  // (drawn from the road outward, so no try lands where nothing may stand)
  { const want = hi ? 6500 : 2400, far0 = 84, far1 = AL.air.treeFar * 1.2; let got = 0;
    for (let t = 0; t < want * (hi ? 9 : 5) && got < want; t++) { const s = R() * T.length, i = Math.floor(s / T.step) % T.n, p = T.point(s, (R() < 0.5 ? 1 : -1) * (T.half[i] + 0.6 + far0 + R() * (far1 - far0))), e = ctx.edge(p[0], p[2]); if (e < 70 || e > far1) continue; if (tree(p[0], p[2], e < 150 ? AL.biome[i] : -1, e)) got++; } }
  // undergrowth, close to the road
  const us = hi ? 1.9 : 3.6, reach = hi ? 20 : 11;
  for (let s = 0; s < T.length; s += us) {
    const i = Math.floor(s / T.step) % T.n; if (T.kind[i] >= 2) continue;
    for (const sg of [1, -1]) for (let k = 0; k < (hi ? 3 : 2); k++) {
      if (k === 0 && R() < 0.6) continue;
      const e = k === 0 ? 1.1 + R() * 1.6 : 2.2 + R() * R() * reach, p = T.point(s + (R() - 0.5) * us, sg * (T.half[i] + 0.6 + e)), x = p[0], z = p[2], te = ctx.edge(x, z);
      if (te < 1 || te < e * 0.6 || !free(x, z, 0.3, 0.1) || !keep(x, z, 0.3, te)) continue;
      const y = h(x, z), st = steepAt(x, z); if (st > 7) continue;
      const cv = cover(ctx, x, z, y - ctx.memAt(x, z), st, AL.biome[i]), kind = pickUnder(AL.biome[i], cv[1], te, false, R), U = UNDER[kind], ht = U[0] + R() * (U[1] - U[0]);
      under.push([x, y - 0.06, z, R() * 3.14, ht * (kind === 'rootwad' || kind === 'bush' ? 1.25 : 1.15), ht, kind, light(x, y, z, ht, 1.45), ht * 0.05]);
    }
  }
  // on the ledges of the cut faces: heather, fern, a dwarf larch or a juniper holding on
  for (const [x, y, z, Hc] of AL.ledges || []) { const r = R(), kind = r < 0.3 ? 'heather' : r < 0.5 ? 'fern' : r < 0.7 ? 'sedge' : r < 0.85 ? 'berry' : 'bracken', U = UNDER[kind], ht = U[0] + R() * (U[1] - U[0]); under.push([x, y - 0.1, z, R() * 3.14, ht * 1.2, ht, kind, light(x, y, z, ht, 1.75), ht * 0.05]); if (Hc > 7 && R() < 0.3) { const k2 = R() < 0.5 ? 'sapling' : 'young', h2 = 1.6 + R() * 1.8; far.push([x, y - 0.2, z, R() * 3.14, h2 * 0.5, h2, k2, light(x, y, z, h2), h2 * 0.03]); } }
  // the built trees: one geometry per kind and seed, one material
  let built = 0; { const keys = Object.keys(solid); if (keys.length) { const tm = Tree.treeMaterial(ctx, Tree.boughs(ctx), AL.air); for (const k of keys) { Tree.plant(ctx, k.slice(0, -1), Number(k.slice(-1)), solid[k], tm); built += solid[k].length; } } }
  const out = { near: near.length, far: far.length, under: under.length, built };
  const low = mat.clone(); low.uniforms = mat.uniforms; low.defines = { UNDER: 1 }; // the undergrowth's own program: it sinks away with distance
  for (const [items, n, name, m] of [[near, 3, 'alp-trees', mat], [far, 2, 'alp-trees-far', mat], [under, 2, 'alp-under', low]]) { const im = ART.cards(ctx, m, items, { n, name }); if (im) ctx.root.add(im); }
  return out;
}
