// DEGEN DRIFT: what grows in the canyon (ruling 54). A desert is sparse and various: every plant keeps its distance,
// and what stands where follows the ground. Saguaros of every age on the open flats (most of them young spears, a few
// old giants), creosote, brittlebush and bunch grass between them; mesquite and palo verde along the washes; yucca,
// century plants and ocotillo on the rocky slopes; cholla and prickly pear anywhere; sagebrush and snakeweed in the
// badlands; a skull now and then. Each course has its own mix (FLORA: the Sonoran flats of RED MESA, the Joshua trees
// of DUST DEVIL, the mesquite thickets of SCORPION GULCH, the bare spine of SNAKEBITE). Everything is a card from one
// atlas (canyonatlas.js; three draws), but on the high tier the saguaros within 64 m of the road are built in three
// dimensions (trunk, arms, ribs in the shader: four more draws).
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import * as ART from './canyonart.js?v=1.2.8';
import * as AT from './canyonatlas.js?v=1.2.8';
import { foliageMaterial } from './alpineart.js?v=1.2.8';
import { BIOME } from './canyonland.js?v=1.2.8';
import { fbm, sstep } from '../world.js?v=1.2.8';

// kind: [least height, most height (metres), width over height, sway at the top (metres per metre), stem radius (share of its width)]
const PLANT = {
  sagA: [1.6, 6, 1 / 3, 0, 0.09], sagB: [5, 10, 1 / 3, 0, 0.09], sagC: [7, 12.5, 1 / 3, 0, 0.09], sagD: [9.5, 15, 1 / 3, 0, 0.09], sagE: [8, 13, 1 / 3, 0, 0.09],
  ocotillo: [2.6, 6, 0.5, 0.03, 0.06], joshua: [3.5, 8.5, 0.5, 0.006, 0.08], mesquite: [3, 6.5, 1, 0.01, 0.05], paloverde: [3, 7, 1, 0.025, 0.05],
  cholla: [1.1, 2.6, 0.5, 0.004, 0.12], chollaB: [1.1, 2.4, 0.5, 0.004, 0.12], yucca: [2.2, 5, 0.5, 0.02, 0.1], agave: [1.8, 4.5, 0.5, 0.01, 0.2],
  pear: [0.6, 1.3, 2, 0, 0.4], pearB: [0.6, 1.4, 2, 0, 0.4], sage: [0.6, 1.3, 1, 0.04, 0.3], sageB: [0.7, 1.4, 2, 0.04, 0.4], creosote: [1, 2.3, 1, 0.05, 0.25], barrel: [0.5, 1.2, 1, 0, 0.35], brittle: [0.5, 1, 1, 0.04, 0.3], deadbush: [0.6, 1.5, 1, 0.02, 0.2], rabbit: [0.6, 1.3, 1, 0.05, 0.3],
  grass: [0.4, 0.9, 1, 0.08, 0.1], bunch: [0.3, 0.7, 1, 0.08, 0.1], skull: [0.45, 0.6, 1, 0, 0.2], rosette: [0.5, 1.1, 1, 0.01, 0.3], hedgehog: [0.3, 0.6, 1, 0, 0.3], snakeweed: [0.3, 0.6, 1, 0.05, 0.2], stalks: [0.6, 1.4, 1, 0.07, 0.1],
};
const UNDER = new Set(['grass', 'bunch', 'skull', 'rosette', 'hedgehog', 'snakeweed', 'stalks']);
// each course's tall plants on open ground, by weight
const FLORA = {
  'red-mesa': { saguaro: 6, ocotillo: 1.2, cholla: 1.3, paloverde: 0.5, yucca: 0.3 },
  'dust-devil': { saguaro: 0.6, joshua: 5, cholla: 2, yucca: 1.6, ocotillo: 0.4, agave: 0.6 },
  'scorpion-gulch': { saguaro: 3, mesquite: 2.4, paloverde: 1.4, agave: 1.2, ocotillo: 1, cholla: 1 },
  'snakebite-spine': { saguaro: 3, ocotillo: 2.4, joshua: 1.2, yucca: 1, cholla: 1 },
};
const pick = (R, list) => { let t = 0; for (const [, w] of list) t += w; let r = R() * t; for (const [k, w] of list) { r -= w; if (r < 0) return k; } return list[0][0]; };

// how much grows at (x, z), 0..1 (the land's shader flecks the far floor by it too); steep: the land's fall over 8 m
export function cover(ctx, x, z, steep, b, wash = 0) {
  let d = (0.3 + 0.6 * sstep(0.3, 0.6, fbm(x * 0.011 + 3.3, z * 0.011 - 1.7))) * (1 - sstep(4.5, 9, steep));
  if (b === BIOME.town) d *= 0.55; else if (b === BIOME.badland) d *= 0.5; else if (b === BIOME.slot) d *= 0.4;
  return d * (1 - 0.85 * sstep(0.5, 0.8, wash)) * (1 + 0.6 * sstep(0.1, 0.4, wash) * (1 - sstep(0.4, 0.6, wash))); // bare in the wash's bed, thick along its banks
}

// a saguaro in three dimensions, one unit tall: v 0 a spear, 1 one arm, 2 two, 3 an old one of five
function saguaroGeo(v) {
  const pos = [], nor = [], uv = [], idx = [], RAD = 10;
  // a stem along a path in the upright plane at azimuth phi: [[metres out, height]...]; r its radius; foot: the trunk (its woody base)
  const tube = (P, r, phi, foot) => {
    const c = Math.cos(phi), s = Math.sin(phi), N = P.length, rings = [];
    for (let k = 0; k < N; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(N - 1, k + 1)]; let td = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(td, ty) || 1; td /= l; ty /= l; rings.push([P[k][0], P[k][1], -ty, td, r * (k === 0 && foot ? 1.12 : 1) * (1 + 0.08 * Math.sin(k * 1.9)), foot ? Math.min(1, P[k][1] * 7) : 1]); }
    { const [d, y, nd, ny, rr] = rings[N - 1], td = ny, ty = -nd; rings.push([d + td * rr * 0.55, y + ty * rr * 0.55, nd, ny, rr * 0.82, 1], [d + td * rr * 0.95, y + ty * rr * 0.95, nd, ny, rr * 0.42, 1]); } // the rounded tip
    const base = pos.length / 3;
    for (const [d, y, nd, ny, rr, fy] of rings) for (let q = 0; q <= RAD; q++) { const th = q / RAD * Math.PI * 2, a = Math.cos(th), b = Math.sin(th), nx = a * nd * c - b * s, nz = a * nd * s + b * c, nyy = a * ny; pos.push(d * c + nx * rr, y + nyy * rr, d * s + nz * rr); nor.push(nx, nyy, nz); uv.push(q / RAD, fy); }
    for (let k = 0; k < rings.length - 1; k++) for (let q = 0; q < RAD; q++) { const a = base + k * (RAD + 1) + q, b2 = a + RAD + 1; idx.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
    const tip = rings[rings.length - 1], td = tip[3], ty = -tip[2], tb = pos.length / 3, last = base + (rings.length - 1) * (RAD + 1);
    pos.push((tip[0] + td * tip[4] * 0.5) * c, tip[1] + ty * tip[4] * 0.5, (tip[0] + td * tip[4] * 0.5) * s); nor.push(td * c, ty, td * s); uv.push(0.5, 1); for (let q = 0; q < RAD; q++) idx.push(last + q, last + q + 1, tb);
  };
  const trunk = []; for (let k = 0; k <= 8; k++) trunk.push([0, k / 8 * 0.985]); tube(trunk, 0.03, 0, true);
  const arm = (t0, reach, t1, phi) => { const P = [[0.012, t0], [reach * 0.6, t0 - 0.004], [reach * 0.92, t0 + 0.014], [reach, t0 + 0.05]]; for (let k = 1; k <= 3; k++) P.push([reach, t0 + 0.05 + (t1 - t0 - 0.05) * k / 3]); tube(P, 0.022, phi, false); };
  for (const a of [[], [[0.42, 0.105, 0.74, 0.5]], [[0.36, 0.11, 0.72, 2.9], [0.5, 0.1, 0.86, -0.3]], [[0.3, 0.12, 0.66, 2.6], [0.34, 0.085, 0.8, 0.2], [0.52, 0.115, 0.9, 4.3], [0.56, 0.08, 0.84, 1.4], [0.7, 0.1, 0.95, 5.4]]][v]) arm(...a);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

// free: is this spot unoccupied (detail.js occupancy); keep: an extra test (the rock cuts)
export function grow(ctx, { free = () => true, keep = () => true } = {}) {
  const AL = ctx.alp, T = ctx.track, R = ctx.R2, hi = ctx.tier >= 2, h = ctx.hAt, L = [0, 0, 0];
  const tA = performance.now(), at = (AL.atlas ||= AT.atlas(ctx, hi ? 2048 : 1024)), tAtlas = Math.round(performance.now() - tA), mat = (AL.foliage ||= foliageMaterial(ctx, at.tex, AL.air, { mistRead: hi, size: at.size, name: 'cyn-foliage' }));
  const tall = [], bush = [], under = [], solid = [[], [], [], []], F = Object.entries(FLORA[ctx.course.id] || FLORA['red-mesa']);
  const steepAt = (x, z) => Math.abs(h(x + 4, z) - h(x - 4, z)) + Math.abs(h(x, z + 4) - h(x, z - 4));
  const light = (x, y, z, ht, k = 1.6) => { ctx.light(x, y + ht * 0.5, z, 0, 0.6, 0, L, ctx.sunVis(x, y + ht * 0.6, z) * 0.6 + 0.4); const v = k * (0.84 + R() * 0.3); return [L[0] * v * (0.94 + R() * 0.12), L[1] * v, L[2] * v * (0.94 + R() * 0.12)]; };
  const washOf = (x, z, e, i) => { let w = AL.washAt(x, z) * sstep(16, 46, e); if (i >= 0 && AL.biome[i] === BIOME.wash) w = Math.max(w, sstep(11, 19, e) * (1 - sstep(40, 58, e)) * (AL.dn[((x - T.x[i]) * T.tz[i] - (z - T.z[i]) * T.tx[i] >= 0) ? 0 : 1][i] > 1.5 ? 1 : 0)); return w; };
  const pickTall = (b, st, wash) => {
    if (wash > 0.12) return pick(R, [['mesquite', 3], ['paloverde', 2.4], ['creosote', 1]]);
    if (st > 4.2 || b === BIOME.slot || b === BIOME.cut) return pick(R, [['yucca', 2], ['agave', 2], ['ocotillo', 2.4], ['cholla', 1], ['saguaro', 0.7]]);
    if (b === BIOME.badland) return pick(R, [['yucca', 1], ['cholla', 1.4], ['ocotillo', 1], ['saguaro', 0.6], ['joshua', 0.5]]);
    return pick(R, F);
  };
  const pickBush = (b, st, wash) => {
    if (wash > 0.12) return pick(R, [['rabbit', 3], ['deadbush', 2], ['creosote', 2], ['sageB', 1]]);
    if (b === BIOME.badland) return pick(R, [['sage', 3], ['sageB', 2], ['deadbush', 1.4], ['pear', 0.6], ['barrel', 0.5]]);
    if (st > 4.2) return pick(R, [['brittle', 2], ['pear', 1.5], ['barrel', 1.5], ['sage', 1], ['deadbush', 0.6]]);
    return pick(R, [['creosote', 4], ['brittle', 2], ['pear', 1.4], ['pearB', 1], ['sage', 1], ['barrel', 0.8], ['deadbush', 0.5], ['rabbit', 0.4], ['sageB', 0.6]]);
  };
  const pickUnder = (b, wash) => pick(R, wash > 0.12 ? [['grass', 3], ['stalks', 2], ['bunch', 2]] : b === BIOME.badland ? [['snakeweed', 3], ['bunch', 2], ['rosette', 1], ['skull', 0.12]] : [['bunch', 3], ['grass', 2], ['snakeweed', 1.4], ['hedgehog', 1.2], ['rosette', 1], ['stalks', 1], ['skull', 0.06]]);
  // one plant of a class (0 tall, 1 a bush, 2 undergrowth) at (x, z); e: its distance from the road's wall; i: the road sample
  const put = (cls, x, z, e, i, sure = false) => {
    const b = i >= 0 ? AL.biome[i] : -1, st = steepAt(x, z); if (st > (cls ? 8 : 6.5)) return false;
    const wash = washOf(x, z, e, i), cv = cover(ctx, x, z, st, b, wash);
    if (!sure && R() > cv * (cls === 0 ? (wash > 0.12 ? 1.2 : 0.7) : hi ? 1.25 : 0.85) + (e < 30 && cls ? 0.12 : 0)) return false;
    if (wash > 0.62 && cls < 2) return false; // nothing woody in the bed itself
    let kind = cls === 0 ? pickTall(b, st, wash) : cls === 1 ? pickBush(b, st, wash) : pickUnder(b, wash);
    if (kind === 'saguaro') { const a = R(); kind = a < 0.38 ? 'sagA' : a < 0.62 ? 'sagB' : a < 0.86 ? 'sagC' : a < 0.95 ? 'sagD' : 'sagE'; }
    if (kind === 'cholla' && R() < 0.5) kind = 'chollaB';
    const K = PLANT[kind], ht = K[0] + (K[1] - K[0]) * Math.pow(R(), 1.5), w = ht * K[2] * (0.9 + R() * 0.2), r = Math.max(0.16, w * K[4]);
    if (e < w * 0.5 + 0.7) return false; // (no arm or bough reaches over the wall)
    if (!ctx.clear(x, z, r, 0.7) || !free(x, z, r + (cls === 0 ? 0.8 : 0.25), cls === 2 ? 0.1 : 0.4) || !keep(x, z, r, e)) return false;
    const y = ctx.ground(x, z, r) - (cls === 0 ? 0.12 : 0.05), tn = light(x, y, z, ht, cls === 2 ? 1.5 : 1.65);
    if (cls < 2) { free.take(x, z, r + 0.2); ctx.placed.push({ x, z, r, y0: y, what: 'cyn-' + kind, skip: e > 90 || cls > 0 }); }
    if (hi && e < 64 && /^sag[A-E]$/.test(kind)) { solid[kind === 'sagA' ? 0 : kind === 'sagB' ? 1 : kind === 'sagC' || kind === 'sagE' ? 2 : 3].push([x, y, z, R() * 6.28, ht, tn]); return true; }
    (cls === 0 ? tall : cls === 1 || !UNDER.has(kind) ? bush : under).push([x, y, z, R() * 3.14, w, ht, kind, tn, ht * K[3]]);
    return true;
  };
  // beside the road: bands out from the wall, both hands, the whole lap
  const bands = hi ? [[2.4, 7], [7, 15], [15, 27], [27, 44], [44, 66], [66, 92]] : [[2.6, 8], [8, 18], [18, 33], [33, 56], [56, 86]], ds = hi ? 2.1 : 5;
  for (let s = 0; s < T.length; s += ds) {
    const i = AL.idx(s); if (T.kind[i] === 2) continue;
    for (const sg of [1, -1]) for (const [e0, e1] of bands) for (let q = 0; q < 2; q++) {
      const e = e0 + R() * (e1 - e0), p = T.point(s + (R() - 0.5) * ds, sg * (T.half[i] + 0.6 + e)), te = ctx.edge(p[0], p[2]);
      if (te < e * 0.7 || te < 2.2) continue;
      put(q === 0 ? (e0 < 6 ? 1 : 0) : 1, p[0], p[2], te, i);
    }
  }
  // the land beyond, out to where its own painted scrub takes over
  { const want = hi ? 5200 : 950, far0 = 86, far1 = AL.air.far * 1.2; let got = 0;
    for (let t = 0; t < want * 5 && got < want; t++) { const s = R() * T.length, i = AL.idx(s), p = T.point(s, (R() < 0.5 ? 1 : -1) * (T.half[i] + 0.6 + far0 + R() * (far1 - far0))), e = ctx.edge(p[0], p[2]); if (e < 70 || e > far1) continue; if (put(R() < 0.42 ? 0 : 1, p[0], p[2], e, e < 150 ? i : -1)) got++; } }
  // undergrowth, close to the road
  const us = hi ? 1.2 : 3.8, reach = hi ? 22 : 9;
  for (let s = 0; s < T.length; s += us) {
    const i = AL.idx(s); if (T.kind[i] >= 2) continue;
    for (const sg of [1, -1]) for (let k = 0; k < (hi ? 3 : 2); k++) {
      if (k === 0 && R() < 0.55) continue;
      const e = k === 0 ? 1.1 + R() * 1.6 : 2.2 + R() * R() * reach, p = T.point(s + (R() - 0.5) * us, sg * (T.half[i] + 0.6 + e)), te = ctx.edge(p[0], p[2]);
      if (te < 1 || te < e * 0.6) continue;
      put(2, p[0], p[2], te, i, R() < 0.5);
    }
  }
  // on the ledges of the cuts: a century plant, a rosette, grass holding on
  for (const [x, y, z] of AL.ledges || []) { const kind = pick(R, [['rosette', 2], ['bunch', 2], ['hedgehog', 1], ['stalks', 1]]), K = PLANT[kind], ht = K[0] + R() * (K[1] - K[0]); under.push([x, y - 0.08, z, R() * 3.14, ht * K[2], ht, kind, light(x, y, z, ht, 1.7), ht * K[3]]); if (R() < 0.22) { const h2 = 1.6 + R() * 1.6; bush.push([x, y - 0.15, z, R() * 3.14, h2 * 0.5, h2, 'agave', light(x, y, z, h2), 0]); } }
  // the built saguaros (one geometry a shape), then the cards
  let built = 0;
  if (solid.some((l) => l.length)) {
    const cm = ART.cactusMaterial(ctx, AL.air), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(), c4 = new THREE.Color();
    solid.forEach((list, v) => { if (!list.length) return; const im = new THREE.InstancedMesh(saguaroGeo(v), cm, list.length);
      list.forEach(([x, y, z, ry, ht, tn], k) => { e4.set(0, ry, 0); q4.setFromEuler(e4); m4.compose(p4.set(x, y, z), q4, s4.set(ht, ht, ht)); im.setMatrixAt(k, m4); im.setColorAt(k, c4.setRGB(tn[0], tn[1], tn[2])); });
      im.name = 'cyn-saguaro-' + v; im.frustumCulled = false; ctx.root.add(im); ctx.noReflect.push(im); built += list.length; });
  }
  const low = mat.clone(); low.uniforms = mat.uniforms; low.defines = { UNDER: 1 }; // the undergrowth's own program: it sinks away with distance
  for (const [items, name, m, n] of [[tall, 'cyn-plants', mat, 2], [bush, 'cyn-plants-far', mat, 2], [under, 'cyn-under', low, hi ? 2 : 1]]) { const im = AT.cards(ctx, m, items, { n, name }); if (im) { ctx.root.add(im); if (m === low || name === 'cyn-plants-far') ctx.noReflect.push(im); } }
  return { tall: tall.length, bush: bush.length, under: under.length, built, atlasMs: tAtlas };
}
