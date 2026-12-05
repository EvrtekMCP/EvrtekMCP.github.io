// DEGEN DRIFT: the four harbour courses, each its own place (12-01, ruling 54: the harbour). harbourdocks.js gives a
// layout its bench (W: sheds, ships, boats, trains, boxes, stamps); a layout says where things stand, in world metres.
//   DRYDOCK RUN        the container terminal: a ship at the berth by the start under three quay cranes, sheds and a
//                      railway siding, the yards, and on the north side the dry dock with a hull on its blocks;
//   SALT PIER CIRCUIT  the salt works and the pier: white heaps under floods, silos, a conveyor out over the water (and
//                      over the road) to the loader and a bulk carrier, the road itself on a pier of timber piles;
//   BLACKTIDE MARKET   the fish market: stalls along the road, two market halls, the ice works, trawlers at the quay,
//                      the fleet inside the breakwater, the light on its far corner;
//   EMBER BAY PASS     the coast road: the harbour front (its quay now a real edge), a ship at anchor, the light on
//                      the headland.
// SITE[id].lamps: the lamps those places bring, known before the land is lit (so their pools are baked into it).
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import * as K from './kit.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as PR from './props.js?v=1.2.8';
import * as HK from './harbourkit.js?v=1.2.8';
import * as AK from './alpinekit.js?v=1.2.8';

const C = (h) => new THREE.Color(h), PI = Math.PI, WARM = [1, 0.78, 0.5], WHITE = [1, 0.94, 0.82], SOD = [1, 0.66, 0.3];
const NEON = ['#ff3fa4', '#36f2ff', '#ffd23f', '#7dff6a'].map(C);
// the lamps over a shed's doors, both long faces
const shedLamps = (out, sheds, y) => { for (const [cx, cz, len, wid, , ry] of sheds) { const ux = Math.cos(ry), uz = -Math.sin(ry); for (const sd of [1, -1]) { const nx = Math.sin(ry) * sd, nz = Math.cos(ry) * sd; for (let t = -len / 2 + 9; t < len / 2 - 4; t += 18) out.push([cx + ux * t + nx * (wid / 2 + 4), y + 7, cz + uz * t + nz * (wid / 2 + 4), WARM, 0.55, 15]); } } };
// a high mast and its light in the air
const mast = (W, x, z, h = 30, c = WHITE) => { if (!W.ok(x, z, 0.8, { inn: 0, margin: 1 })) return; W.take(x, z, 0.8, 'flood mast'); W.big.add(W.G('mast' + h, () => HK.floodMast(h)), x, W.y, z, 0, 1, { aoH: 3 }); for (let k = 0; k < 4; k++) W.ctx.glow(x + Math.sin(k * 1.57) * 1.6, W.y + h - 0.4, z + Math.cos(k * 1.57) * 1.6, c, 3.4); W.cones.push([x, W.y + h - 0.5, z, h * 0.5, h - 0.6, [c[0] * 0.55, c[1] * 0.55, c[2] * 0.55]]); W.haze.push([x, W.y + h * 0.6, z, h * 2.4, [c[0], c[1] * 0.9, c[2] * 0.8], 0.11]); };
// the works across the water: chimneys with their lights and smoke, tanks, spheres, a flare, a big shed, lamps
function works(W, r) {
  const { ctx, P } = W, R = W.R, w = r[2] - r[0], d = r[3] - r[1], at = (u, v) => [r[0] + u * w, r[1] + v * d];
  const stand = (name, make, u, v, o = {}) => { const [x, z] = at(u, v); if (P.sdf(x, z) < 9) return null; W.big.add(W.G(name, make), x, P.deck, z, o.ry || 0, 1, { aoH: 8 }); ctx.placed.push({ x, z, r: 0, y0: P.deck, what: 'works', skip: true }); return [x, z]; };
  for (const [u, v, h] of [[0.3, 0.3, 72], [0.62, 0.55, 58], [0.78, 0.22, 46]]) { const p = stand('chim' + h, () => HK.chimney(h), u, v); if (!p) continue; ctx.glow(p[0], P.deck + h + 1, p[1], [1, 0.1, 0.06], 4.5, 0.6 + R() * 0.5); ctx.glow(p[0], P.deck + h * 0.55, p[1], [1, 0.1, 0.06], 3.2); W.steam.push([p[0], P.deck + h + 3, p[1]]); }
  for (const [u, v, rr, h] of [[0.2, 0.62, 12, 14], [0.36, 0.74, 10, 12], [0.5, 0.82, 13, 15], [0.15, 0.84, 9, 11], [0.52, 0.16, 11, 13]]) { const p = stand('tank' + rr, () => HK.tank(rr, h), u, v); if (p) ctx.glow(p[0], P.deck + h + 2, p[1], WHITE, 2.4); }
  for (const [u, v] of [[0.72, 0.8], [0.84, 0.7], [0.9, 0.86]]) stand('sphere', () => HK.sphereTank(8), u, v);
  { const p = stand('flare', () => HK.chimney(38), 0.9, 0.42); if (p) { ctx.glow(p[0], P.deck + 41, p[1], [1, 0.5, 0.14], 11, -0.9); ctx.glow(p[0], P.deck + 43, p[1], [1, 0.75, 0.3], 6, -1.3); } }
  { const [x, z] = at(0.45, 0.45); if (P.sdf(x, z) > 40) W.boxes.push({ x, y: P.deck - 0.2, z, ry: w > d ? 0 : PI / 2, l: Math.max(w, d) * 0.4, h: 22, w: 46, col: C('#3a3446'), kind: 2, seed: 0.37, wear: 0, base: P.deck }); }
  for (let k = 0; k < (W.med ? 40 : 90); k++) { const [x, z] = at(R(), R()); if (P.sdf(x, z) > 3) ctx.glow(x, P.deck + 3 + R() * R() * 30, z, R() < 0.7 ? [1, 0.72, 0.4] : [0.7, 0.92, 1], 2 + R() * 2.5, R() < 0.06 ? 0.6 : 0); }
}
// a quay crane: the props' ship-to-shore crane, its trolley running, its lights
function sts(W, list, hex = '#2f62b0') {
  const { ctx, P } = W, M = PR.stsCrane(hex, 16), items = [];
  for (const [x, z, ry] of list) {
    const legs = [[-9, -8], [9, -8], [-9, 8], [9, 8]].map(([lx, lz]) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)]);
    if (!legs.every(([lx, lz]) => ctx.clear(lx, lz, 1.6, 1.2) && P.sdf(lx, lz) > 1 && W.free(lx, lz, 1.2))) continue;
    for (const [lx, lz] of legs) W.take(lx, lz, 1.4, 'sts crane leg'); items.push([x, z, ry, 1, null, P.deck]);
    const at = (lz, h) => [x + Math.sin(ry) * lz, P.deck + h, z + Math.cos(ry) * lz];
    for (const [lz, h] of [[-4, 73.5], [57, 45.5], [-33, 45.5]]) { const p = at(lz, h); ctx.glow(p[0], p[1], p[2], [1, 0.08, 0.05], 2.4, 0.8 + W.R() * 0.4); }
    for (const lz of [-2, 12, 28, 44]) { const p = at(lz, 42.2); ctx.glow(p[0], p[1], p[2], WHITE, 2.6); }
    const f = at(4, 38); ctx.pools.push([f[0], f[2], 34, 34, 0, 0.3, [1, 0.88, 0.68]]); W.haze.push([f[0], P.deck + 24, f[2], 70, [1, 0.8, 0.55], 0.1]);
  }
  if (items.length) W.movers.push({ name: 'hbr-sts', M, items, spin: (t, k) => [0, 0, 0, 0, 0, M.reach[0] + (M.reach[1] - M.reach[0]) * (0.5 + 0.5 * Math.sin(t * 0.09 + k * 2.1))] });
}

// ================================================================ DRYDOCK RUN
const DRY = {
  sts: [10, 72, 134], masts: [[-170, 268], [-100, 268], [-170, 428], [-100, 428]],
  sheds: [[-47, 1, 58, 32, 12, PI / 2, '#3d3450'], [-47, 69, 58, 32, 13, PI / 2, '#4a3a3a'], [-47, 131, 44, 32, 12, PI / 2, '#34404e'], [-380, -112, 70, 26, 12, 0, '#3d3450'], [-296, -112, 70, 26, 13, 0, '#44343a'], [-212, -112, 70, 26, 11, 0, '#34404e'], [-128, -112, 70, 26, 12, 0, '#3d3450'], [-222, 302, 72, 40, 17, PI / 2, '#3a3444'], [-50, 312, 60, 46, 18, PI / 2, '#40343c']],
};
// ================================================================ SALT PIER CIRCUIT
const SALT = {
  sheds: [[-46, 40, 62, 30, 12, PI / 2, '#3d3450'], [-46, 112, 62, 30, 13, PI / 2, '#44343a'], [150, -92, 80, 28, 12, 0, '#34404e'], [60, 244, 64, 30, 12, 0, '#3d3450']],
  heaps: [[232, 52, 16, 11], [270, 104, 19, 13], [222, 130, 14, 10], [262, 152, 12, 9], [236, 92, 10, 7]], masts: [[250, 78], [246, 128]],
};
// ================================================================ BLACKTIDE MARKET
const TIDE = {
  sheds: [[-46, 100, 96, 30, 14, PI / 2, '#34404e'], [-46, 205, 70, 30, 13, PI / 2, '#3d3450'], [120, -100, 90, 28, 12, 0, '#44343a'], [-46, -30, 80, 30, 12, PI / 2, '#3a3444']],
  halls: [[150, 250, 356], [282, 392, 356]],
};

export const SITE = {
  'drydock-run': { lamps(ctx, P) {
    const o = [], y = P.deck; shedLamps(o, DRY.sheds, y);
    for (const z of DRY.sts) o.push([35, y + 38, z, [1, 0.9, 0.72], 0.75, 48]);
    for (const [x, z] of DRY.masts) o.push([x, y + 30, z, WHITE, 1.35, 66]);
    o.push([-135, y + 44, 366, WHITE, 0.8, 60]);
    for (let x = -400; x < -40; x += 60) o.push([x, y + 13, -92, SOD, 0.7, 30]);
    return o;
  } },
  'salt-pier': { lamps(ctx, P) {
    const o = [], y = P.deck, T = ctx.track; shedLamps(o, SALT.sheds, y);
    for (const [x, z] of SALT.masts) o.push([x, y + 30, z, WHITE, 1.15, 64]);
    o.push([524, y + 20, 60, WHITE, 0.8, 40], [524, y + 20, 110, WHITE, 0.8, 40]);
    // the pier's own lamps, at its edge both sides of the road
    P.pierLamps = [];
    for (let s = 0; s < T.length; s += 23) { const i = Math.floor(s / T.step) % T.n; if (T.x[i] < 326) continue; for (const sd of [1, -1]) { const p = T.point(s, sd * (T.half[i] + 11.2)); if (P.sdf(p[0], p[2]) < 1.2) continue; P.pierLamps.push([p[0], p[2], T.psi[i]]); o.push([p[0], y + 4.2, p[2], SOD, 0.85, 12]); } }
    return o;
  } },
  'blacktide-market': { lamps(ctx, P) {
    const o = [], y = P.deck, T = ctx.track; shedLamps(o, TIDE.sheds, y);
    // the stalls along the road through the market, each under its own bulbs
    P.stalls = [];
    for (let s = 196; s < 600; s += 9.4) { const i = Math.floor(s / T.step) % T.n; for (const sd of [1, -1]) { const p = T.point(s, sd * (T.half[i] + 0.6 + 4.1)); if (!ctx.clear(p[0], p[2], 2.6, 0.8) || P.stalls.some((q) => Math.hypot(q[0] - p[0], q[1] - p[2]) < 6.5)) continue; P.stalls.push([p[0], p[2], T.psi[i] + (sd > 0 ? -PI / 2 : PI / 2), P.stalls.length]); o.push([p[0], y + 2.7, p[2], WARM, 0.62, 9.5]); } }
    for (const [x0, x1, z] of TIDE.halls) for (let x = x0 + 6; x < x1; x += 12) o.push([x, y + 6, z, WARM, 0.8, 19]);
    for (let z = 238; z <= 304; z += 24) for (let x = 108; x <= 384; x += 34) if (ctx.clear(x, z, 1, 3)) o.push([x, y + 5, z, WARM, 0.6, 17]); // the market square's own light
    o.push([P.light[0], y + 8, P.light[1], WHITE, 0.7, 20]);
    for (let s = 610; s < 1140; s += 34) { const p = T.point(s, T.half[Math.floor(s / T.step) % T.n] + 11.6); if (P.sdf(p[0], p[2]) > 1) o.push([p[0], y + 5, p[2], SOD, 0.7, 14]); }
    return o;
  } },
  'ember-bay': { lamps() { return []; } },
};

export const LAY = {
  'drydock-run': (W) => {
    const { ctx, P } = W, y = P.deck;
    for (const s of DRY.sheds) W.shed(...s);
    // the berth: a container ship alongside, three cranes working her, her lines to the quay
    W.ship(HK.ship({ L: 190, B: 30, band: '#ff3fa4', top: '#27488a', seed: 7 }), 66.5, 68, 0, { cargo: 1, side: -1, lines: [[-90, 45.2, -48], [-84, 45.2, -24], [86, 45.2, 152], [92, 45.2, 178]] });
    sts(W, DRY.sts.map((z) => [35, z, PI / 2]));
    W.boat(HK.tug(), 112, 208, 2.3, { float: true }); W.boat(HK.tug(), 128, -62, -0.5, { float: true });
    // the railway's sidings south of the bottom straight
    W.train(-422, -82, [4, 0, 0, 1, 1, 3, 0, 2, 2, 0, -1, 3, 1, 1, 0, 0, 3, -1, 0, 2, 0, 0, 1, 3], { track: 396 });
    W.train(-410, -87.6, [-1, 3, 3, 0, 1, 2, 2, -1, -1, 0, 0, 3, 4, -1, -1, 1, 1, 0, 3], { track: 384 });
    // the dry dock: the hull on her blocks, the gate, the big gantry astride, two jib cranes, the floods
    const dh = HK.dockHull({}), yw = P.pitFloor + 1.4 + dh.T;
    W.big.add(dh.geo, -135, yw, 334, PI, 1, { per: true, aoH: 3, lamp: 2.6 }); for (let k = 0; k < 6; k++) ctx.glow(-135 + (k % 2 ? 11.5 : -11.5), yw + dh.deckY + 2.5, 290 + k * 17, WARM, 2.6);
    W.big.add(HK.caisson(42.4, 10.3), -135, y + 0.05, 438.6, 0, 1, { aoH: 0.1 });
    for (const [x, z] of DRY.masts) mast(W, x, z, 31);
    ctx.glow(-125.4, yw + 1.5, 300, [0.7, 0.85, 1], 3.4, -1.1); ctx.glow(-144.6, yw - 2.5, 352, [0.7, 0.85, 1], 3, -0.7); // welding
    { const M = HK.rtg(70, 46), legs = [[-170, 360.8], [-170, 371.2], [-100, 360.8], [-100, 371.2]]; for (const [lx, lz] of legs) W.take(lx, lz, 1.8, 'gantry leg');
      W.movers.push({ name: 'hbr-goliath', M, items: [[-135, 366, 0, 1, null, y]], spin: (t) => [0, 0, 0, M.reach[0] + (M.reach[1] - M.reach[0]) * (0.5 + 0.5 * Math.sin(t * 0.06)), 0, 0], opts: { aoH: 30 } });
      for (const dx of [-17.5, 0, 17.5]) for (const dz of [-4.4, 4.4]) ctx.glow(-135 + dx, y + 46.8, 366 + dz, WHITE, 3); ctx.glow(-100, y + 49.4, 370.4, [1, 0.5, 0.1], 1.8, 1.2); }
    { const M = HK.jibCrane('#3a8a7a'), items = []; for (const [x, z, ry] of [[-180, 292, 0.6], [-90, 314, -2.2]]) { if (!W.ok(x, z, 5.5, { inn: -40, margin: 1 })) continue; W.take(x, z, 5.6, 'jib crane'); items.push([x, z, ry, 1, null, y]); ctx.glow(x, y + 41, z, [1, 0.08, 0.05], 2.2, 0.9); }
      if (items.length) W.movers.push({ name: 'hbr-jib', M, items, spin: (t, k) => [0, Math.sin(t * 0.1 + k * 2.4) * 0.95, 0], opts: { aoH: 12 } }); }
    for (const [x, z, r, h] of [[-38, 396, 12, 14], [4, 402, 10, 12], [-14, 366, 10, 12]]) W.put('tank' + r, () => HK.tank(r, h), x, z, 0, r + 1, { big: true, aoH: 5 });
    works(W, P.far);
    W.socks.push([24, 164], [-110, 252]); W.gulls = [[72, 24, 190], [58, 30, -44], [-135, 28, 446]];
  },
  'salt-pier': (W) => {
    const { ctx, P } = W, y = P.deck;
    for (const s of SALT.sheds) W.shed(...s);
    // the salt works: heaps under two floods, the silos, the conveyor up to them and out over the water to the loader
    for (const [x, z, r, h] of SALT.heaps) { if (!W.ok(x, z, r, { inn: 3 })) continue; W.take(x, z, r, 'salt heap'); W.big.add(HK.saltHeap(r, h), x, y - 0.1, z, W.R() * 6.28, 1, { per: true, aoH: 0.1, lamp: 0.62 }); }
    for (const [x, z] of SALT.masts) mast(W, x, z, 30);
    for (const z of [58, 72, 86]) W.put('silo', () => HK.silo(5, 22), 297, z, 0, 5.6, { big: true, aoH: 6 });
    W.big.add(HK.run(44, 25), 252, y + 2, 72, PI / 2, 1, { aoH: 0.1 });
    const top = y + 27, end = y + 15, x0 = 297, x1 = 529; W.big.add(HK.run(x1 - x0, end - top), x0, top, 72, PI / 2, 1, { aoH: 0.1 });
    for (let x = x0 + 16; x < x1; x += 27) { if (!ctx.clear(x, 72, 2.6, 2.6)) continue; const land = P.sdf(x, 72) > 2, by = land ? y : P.sea - 3, h = Math.round(top + (end - top) * (x - x0) / (x1 - x0) - 1 - by); W.big.add(W.G('trestle' + h, () => HK.trestle(h)), x, by, 72, PI / 2, 1, { aoH: 4 }); if (land) W.take(x, 72, 2.2, 'trestle'); ctx.glow(x, top + (end - top) * (x - x0) / (x1 - x0) + 1.4, 72, WHITE, 1.6); }
    { const J = HK.jibCrane('#c8a020'); if (W.ok(534, 72, 5.6, { inn: 0.5, margin: 1 })) { W.take(534, 72, 5.6, 'loader'); W.big.add(J.base, 534, y, 72, 0, 1, { aoH: 6 }); W.big.add(J.moving, 534, y + J.pivot[1], 72, PI / 2, 1, { aoH: 0.1 }); ctx.glow(534, y + 41, 72, [1, 0.08, 0.05], 2.2, 0.9); ctx.glow(556, y + 40.5, 72, WHITE, 3); } }
    W.ship(HK.bulker({ band: '#36f2ff' }), 565.5, 86, 0, { side: -1, lines: [[-70, 549.2, -2], [68, 549.2, 150]] });
    // the pier's lamps (their light is baked), the boats in its pockets and along the mainland's quay
    for (const [x, z, ry] of P.pierLamps || []) { W.small.add(W.G('pierLamp', () => HK.pierLamp()), x, y + 0.05, z, ry, 1, { aoH: 1 }); ctx.glow(x, y + 4.2, z, [1, 0.72, 0.36], 2.6); W.cones.push([x, y + 4.1, z, 2.8, 4.0, [0.8, 0.52, 0.24]]); }
    const b0 = HK.boat(0, '#2a5a8a'), b1 = HK.boat(0, '#8a2a3a'), tr = HK.boat(1, '#1f6a66');
    [[458, 30, 0.4], [478, 34, 2.2], [466, 62, 1.2], [480, 86, 4], [456, 92, 5.2], [468, 120, 0.9], [378, 162, 0.2], [392, 186, 3.4], [384, 216, 1.8], [372, 240, 5], [400, 250, 0.6]].forEach(([x, z, ry], k) => W.boat(k % 2 ? b0 : b1, x, z, ry, { float: k % 3 === 0 }));
    W.boat(tr, 323.8, 28, 0); W.boat(tr, 323.8, 58, PI); W.boat(HK.tug(), 600, 190, 2.6, { float: true });
    works(W, P.far);
    W.socks.push([330, -26], [522, 142]); W.gulls = [[420, 22, 60], [470, 26, 100], [384, 24, 190], [330, 28, 30]];
  },
  'blacktide-market': (W) => {
    const { ctx, P } = W, y = P.deck, T = ctx.track, R = W.R;
    for (const s of TIDE.sheds) W.shed(...s);
    W.put('silo', () => HK.silo(5, 22), 96, 356, 0, 5.6, { big: true, aoH: 6 }); W.put('silo', () => HK.silo(5, 22), 108, 356, 0, 5.6, { big: true, aoH: 6 });
    W.people = []; W.signs = [];
    // the market halls: bay after bay, stalls and crates under them, a pictogram in neon over each end
    const hall = W.G('hall', () => HK.hallBay(18));
    for (const [x0, x1, z] of TIDE.halls) {
      if (!ctx.clear(x0, z, 10, 1) || !ctx.clear(x1, z, 10, 1) || !ctx.clear((x0 + x1) / 2, z, 10, 1)) continue;
      for (let x = x0; x < x1; x += 6) { W.big.add(hall, x + 3, y, z, PI / 2, 1, { aoH: 3 }); W.free.take(x + 3, z - 8, 1.2); W.free.take(x + 3, z + 8, 1.2); }
      for (let x = x0 + 6, k = 0; x < x1 - 4; x += 7.5, k++) { W.put('stall' + (k % 4), () => HK.fishStall(k % 4), x, z + (k % 2 ? 4.5 : -4.5), k % 2 ? PI : 0, 2.2, { aoH: 1.2 }); W.put('crates' + (k % 3), () => HK.crates(2 + (k % 3)), x + 3.2, z + (k % 2 ? -3.6 : 3.6), R() * 6.28, 0.9); W.people.push([x + 1, z + (k % 2 ? 1.6 : -1.6), R() * 6.28]); }
      for (const [x, g] of [[x0 - 0.5, 0], [x1 + 0.5, 2]]) W.signs.push([x, y + 8.2, z, x < (x0 + x1) / 2 ? -PI / 2 : PI / 2, 5.5, 5.5, g + (z > 0 ? 0 : 1), NEON[(g + x0) % 4 | 0]]);
    }
    // the stalls along the road (their lamps were baked), bulbs strung from stall to stall, people at them
    P.stalls.forEach(([x, z, ry, k], n) => {
      if (!W.ok(x, z, 2.6, { inn: 1, margin: 0.8 })) return; W.take(x, z, 2.4, 'stall');
      W.small.add(W.G('stall' + (k % 4), () => HK.fishStall(k % 4)), x, y + 0.02, z, ry, 1, { aoH: 1.2 });
      const fx = Math.sin(ry), fz = Math.cos(ry); ctx.glow(x + fx * 1.5, y + 2.3, z + fz * 1.5, [1, 0.85, 0.55], 2.2);
      if (n % 3 === 0) W.people.push([x + fx * 2.3 + fz * 0.6, z + fz * 2.3 - fx * 0.6, ry + PI]);
      const nb = P.stalls[n + 2]; if (nb && Math.hypot(nb[0] - x, nb[1] - z) < 16) { const a = [x - fz * 1.9, y + 2.9, z + fx * 1.9], b2 = [nb[0] + fz * 1.9, y + 2.9, nb[1] - fx * 1.9]; W.cables.push([...a, ...b2, 0.5]); for (let q = 1; q < 6; q++) { const t = q / 6; ctx.glow(a[0] + (b2[0] - a[0]) * t, a[1] - Math.sin(t * PI) * 0.5 - 0.1, a[2] + (b2[2] - a[2]) * t, q % 2 ? [1, 0.82, 0.5] : [1, 0.5, 0.7], 0.9); } }
      if (n % 3 === 1) W.signs.push([x - fx * 1.6, y + 5.0, z - fz * 1.6, ry, 3.4, 3.4, (k * 3) % 8, NEON[k % 4]]);
    });
    // the market square inside the road's bends: rows of stalls, people among them, vans parked along its edge
    { let n = 0; const max = W.med ? 26 : 60;
      for (let z = 232; z <= 304 && n < max; z += 12) for (let x = 100; x <= 384 && n < max; x += 8.5) { const k = (x * 7 + z) | 0, row = Math.round(z / 12) % 2; if (!W.put('stall' + (k % 4), () => HK.fishStall(k % 4), x, z, row ? 0 : PI, 2.4, { aoH: 1.2, margin: 1.2 })) continue; n++; if (n % 3 === 0) W.people.push([x + 1.2, z + (row ? 2.4 : -2.4), R() * 6.28]); if (n % 5 === 0) ctx.glow(x, y + 2.3, z + (row ? 1.5 : -1.5), [1, 0.85, 0.55], 2); }
      W.vans = []; for (let x = 60; x < 400; x += 6.2) { const z = 212 + (((x / 6.2) | 0) % 2) * 0.4; if (R() < 0.45 && W.ok(x, z, 2.6, { margin: 1 })) { W.take(x, z, 2.4, 'van'); W.vans.push([x, z, R() < 0.5 ? 0 : PI, 1, C(['#d8d8dc', '#2a3a5a', '#7a1a22', '#3a5a4a', '#c8a020'][(x | 0) % 5]), y]); } } }
    // the quay north of the market: trawlers alongside, nets, pots and crates on the stones
    const tr = [HK.boat(1, '#1f6a66'), HK.boat(1, '#8a2a3a'), HK.boat(1, '#2a4a8a')];
    for (let x = 84, k = 0; x < 410; x += 44, k++) { W.boat(tr[k % 3], x, 381.6, k % 2 ? PI / 2 : -PI / 2); W.cables.push([x - 9, P.sea + 2.6, 380.4, x - 12, y + 0.5, 375.2, 0.4], [x + 9, P.sea + 2.6, 380.4, x + 12, y + 0.5, 375.2, 0.4]); }
    for (let x = 70, k = 0; x < 420; x += 13, k++) { const z = 369 + (k % 3) * 1.6; if (k % 3 === 0) W.put('nets', () => HK.nets(), x, z, R() * 6.28, 1.6); else if (k % 3 === 1) W.put('pots', () => HK.pots(), x, z, R() * 3, 1.9); else W.put('crates4', () => HK.crates(4), x, z, R() * 6.28, 0.9); }
    // the fleet inside the breakwater, moored along its quay; a few at anchor
    const b = [HK.boat(0, '#2a5a8a'), HK.boat(0, '#8a2a3a'), HK.boat(0, '#d8a020'), HK.boat(0, '#e8e2d8')];
    for (let s = 612, k = 0; s < 1138; s += 15, k++) { const i = Math.floor(s / T.step) % T.n, p = T.point(s, T.half[i] + 13.5 + 3.2); if (!P.inner(p[0], p[2])) continue; W.boat(b[k % 4], p[0], p[2], T.psi[i] + (k % 2 ? 0 : PI), { float: k % 4 === 0 }); }
    for (const [x, z, ry] of [[500, 150, 0.7], [470, 190, 2.9], [520, 205, 4.4], [480, 120, 1.9]]) W.boat(tr[(x | 0) % 3], x, z, ry, { float: true });
    // the light on its knoll at the breakwater's corner; concrete on the seaward side
    W.big.add(HK.lighthouse(30), P.light[0], y - 0.3, P.light[1], 0, 1, { aoH: 4, per: true }); ctx.placed.push({ x: P.light[0], z: P.light[1], r: 0, y0: y, what: 'lighthouse', skip: true }); ctx.glow(P.light[0], y + 31.6, P.light[1], [1, 0.95, 0.75], 9);
    const tp = W.G('tetrapod', () => HK.tetrapod());
    for (let s = 600; s < 1146; s += W.med ? 5 : 3) { const i = Math.floor(s / T.step) % T.n; for (let q = 0; q < 2; q++) { const p = T.point(s + R() * 2, -(T.half[i] + 8.6 + q * 3 + R() * 2)); if (P.inner(p[0], p[2]) || ctx.edge(p[0], p[2]) < 4.5) continue; const h = ctx.hAt(p[0], p[2]); if (h < P.sea - 2.2) continue; W.small.add(tp, p[0], h - 0.4, p[2], R() * 6.28, 0.9 + R() * 0.6, { aoH: 1.2 }); } }
    { const rk = []; for (let s = 600; s < 1146; s += 4) { const i = Math.floor(s / T.step) % T.n, p = T.point(s + R() * 3, -(T.half[i] + 5 + R() * 9)); if (P.inner(p[0], p[2]) || !ctx.clear(p[0], p[2], 2.2, 0.6)) continue; rk.push([p[0], p[2], 1 + R() * 1.4, 0.6, ctx.PAL.rock.clone().multiplyScalar(0.7)]); } K.rocks(ctx, rk, { name: 'riprap' }); }
    // the boatyard inside the loop: boats on the hard, nets and pots
    for (const [x, z, ry, v] of [[300, 120, 0.3, 0], [318, 150, 2.6, 1], [280, 170, 1.2, 0], [330, 100, 4.1, 2], [296, 204, 5, 3]]) { if (!W.ok(x, z, 6, {})) continue; W.take(x, z, 5.5, 'boat on the hard'); W.small.add(b[v].geo, x, y + 1.1, z, ry, 1, { aoH: 1.4 }); W.put('pots', () => HK.pots(), x + 6, z + 4, ry, 1.9); }
    works(W, P.far);
    W.socks.push([420, 232], [20, 356]); W.gulls = [[240, 22, 384], [500, 24, 160], [600, 30, 250], [120, 20, 378]];
  },
  'ember-bay': (W) => {
    const { ctx, P } = W, y = P.deck, R = W.R;
    // the harbour front as it was laid in 0.1.0, in the port's own materials: the rows of boxes, the sheds
    for (let x = -230; x < 270; x += 6.6) { if (R() < 0.18) continue; for (let row = 0; row < 3; row++) { const z = 24 + row * 3.0 + (x > 60 ? 6 : 0), n = 1 + Math.floor(R() * (row === 0 ? 2 : 4)); if (!ctx.clear(x, z, 3.4, 1.5)) continue; for (let k = 0; k < n; k++) W.box(x, y + k * 2.6, z, R() < 0.5 ? 0 : PI, { base: y, kind: R() < 0.07 ? 1 : 0 }); ctx.placed.push({ x, z, r: 3.3, y0: y, what: 'stack', w: 6.1, d: 2.5, ry: 0, hangs: true }); } }
    for (const [x, z, w, h, d, hex] of [[-170, 72, 46, 14, 26, '#3d3450'], [-105, 92, 30, 20, 20, '#44343a'], [-40, 76, 52, 12, 24, '#34404e'], [40, 96, 26, 24, 22, '#3a3444'], [110, 80, 48, 16, 26, '#3d3450'], [190, 90, 34, 22, 22, '#44343a'], [250, 72, 30, 12, 20, '#34404e']]) W.shed(x, z, w, d, h, 0, hex);
    // a ship at anchor in the bay, a tug by her, boats along the quay, buoys marking the way in
    W.ship(HK.ship({ L: 190, B: 30, band: '#36f2ff', top: '#3a1c24', seed: 13 }), 40, -178, PI / 2, { cargo: 0.8 });
    W.boat(HK.tug(), -70, -150, 1.3, { float: true });
    const b = [HK.boat(0, '#2a5a8a'), HK.boat(0, '#8a2a3a'), HK.boat(1, '#1f6a66')];
    [[-214, 0], [-176, 1], [-120, 2], [96, 0], [150, 2], [206, 1], [246, 0]].forEach(([x, v], k) => W.boat(b[v], x, v === 2 ? -27.4 : -25.4, k % 2 ? PI / 2 : -PI / 2, { float: v !== 2 && k % 2 === 0 }));
    const bu = W.G('buoy', () => HK.buoy());
    for (const [x, z, c] of [[-120, -112, [1, 0.12, 0.08]], [-20, -84, [0.2, 1, 0.3]], [130, -96, [1, 0.12, 0.08]], [250, -120, [0.2, 1, 0.3]]]) { W.small.add(bu, x, P.sea, z, 0, 1, { aoH: 1, tint: C(c[0] > 0.5 ? '#c8202a' : '#2a8a4a') }); ctx.glow(x, P.sea + 3.5, z, c, 2.6, 0.7 + R() * 0.3); }
    // the light on the headland west of the front, where the road turns up the hill
    { const x = -284, z = -58, h = ctx.ground(x, z, 5) - 0.6; if (h > 4) { W.big.add(HK.lighthouse(26), x, h, z, 0, 1, { aoH: 4 }); ctx.placed.push({ x, z, r: 0, y0: h, what: 'lighthouse', skip: true }); ctx.glow(x, h + 27.6, z, [1, 0.95, 0.75], 9); W.light = [x, h + 27.6, z]; } }
    // up the pass (the mountain's kit, alpinekit.js): posts along the rails, a lookout over the top hairpin, campers at
    // a pull-off, a mast with its beacon, a chapel: each where the hillside is level enough to stand it
    { const T = ctx.track, h = ctx.hAt;
      const spot = (s, side, r, lo, hi) => { const i = Math.floor(T.wrapS(s) / T.step) % T.n; for (let off = lo; off < hi; off += 2) { const p = T.point(s, side * (T.half[i] + 0.6 + off)); if (!ctx.clear(p[0], p[2], r, 1.5) || h(p[0], p[2]) < 4) continue; const sl = Math.abs(h(p[0] + r, p[2]) - h(p[0] - r, p[2])) + Math.abs(h(p[0], p[2] + r) - h(p[0], p[2] - r)); if (sl < r * 0.6) return [p[0], ctx.ground(p[0], p[2], r) - 0.15, p[2], T.psi[i] + (side > 0 ? -PI / 2 : PI / 2)]; } return null; };
      const stand = (geo, q, r, what, aoH = 2) => { W.big.add(geo, q[0], q[1], q[2], q[3], 1, { aoH }); ctx.placed.push({ x: q[0], z: q[2], r, y0: q[1], what }); };
      for (const [s, side] of [[800, 1], [800, -1], [760, 1], [760, -1]]) { const q = spot(s, side, 5, 5, 34); if (!q) continue; stand(AK.lookout(12), q, 3, 'lookout'); ctx.glow(q[0], q[1] + 13.5, q[2], [1, 0.8, 0.5], 2.4); break; }
      for (const [s, side] of [[640, 1], [640, -1], [1010, 1], [1010, -1]]) { const q = spot(s, side, 4, 5, 26); if (!q) continue; stand(AK.van(0), q, 2.6, 'camper'); const q2 = spot(s + 8, side, 2.5, 5, 26); if (q2) { stand(AK.tent(), q2, 1.6, 'tent'); ctx.glow(q2[0] + 1.5, q2[1] + 0.5, q2[2] + 1, [1, 0.5, 0.15], 2.4, -0.8); } break; }
      for (const [s, side] of [[900, 1], [900, -1], [470, 1], [470, -1]]) { const q = spot(s, side, 3, 16, 60); if (!q) continue; stand(AK.mast(34), q, 1.5, 'mast', 6); ctx.glow(q[0], q[1] + 34.6, q[2], [1, 0.1, 0.06], 3, 0.7); ctx.glow(q[0], q[1] + 20, q[2], [1, 0.1, 0.06], 2.2); break; }
      for (const [s, side] of [[1120, 1], [1120, -1], [300, 1], [300, -1]]) { const q = spot(s, side, 6, 10, 40); if (!q) continue; stand(AK.chapel(), q, 5, 'chapel', 3); ctx.glow(q[0], q[1] + 3, q[2], [1, 0.8, 0.5], 2.6); break; }
      const dl = W.G('delin', () => AK.delineator());
      for (let s = 250; s < 1560; s += 22) { const i = Math.floor(s / T.step) % T.n; if (T.kind[i] !== 1) continue; for (const side of [1, -1]) { const p = T.point(s, side * (T.half[i] + 1.5)); if (ctx.clear(p[0], p[2], 0.2, 0.3)) W.small.add(dl, p[0], ctx.ground(p[0], p[2], 0.2) - 0.05, p[2], T.psi[i], 1, { aoH: 0.5 }); } } }
    W.socks.push([-244, -14]); W.gulls = [[0, 20, -60], [-200, 24, -50], [200, 22, -70]];
  },
};

// what a course's place does once the world is built (harbourdocks.js life)
LAY['blacktide-market'].life = (W) => {
  const { ctx, P } = W;
  if (W.people.length) D.place(ctx, 'hbr-people', PR.person(), W.people.filter(([x, z]) => ctx.clear(x, z, 0.4, 0.5) && P.sdf(x, z) > 1).map(([x, z, ry], k) => [x, z, ry, 0.95 + (k % 5) * 0.03, C(['#3a5a8a', '#8a3a44', '#d8c8a0', '#2a2a34', '#5a8a6a', '#c8a020'][k % 6]), P.deck]), { aoH: 1.7, audit: false });
  if (W.signs.length) { const m = K.signs(ctx, W.signs, { name: 'hbr-neon', breathe: true }); if (m) m.userData.mirror = 1; }
  if (W.vans && W.vans.length) D.place(ctx, 'hbr-vans', PR.parkedCar(2), W.vans, { aoH: 1.2, audit: false });
  beam(ctx, P.light[0], P.deck + 31.6, P.light[1]);
};
LAY['ember-bay'].life = (W) => { if (W.light) beam(W.ctx, ...W.light); };

// the lighthouse's beam: two long soft cones turning
function beam(ctx, x, y, z, len = 330) {
  const g = new THREE.CylinderGeometry(9, 0.5, len, 10, 1, true); g.translate(0, len / 2, 0); g.rotateX(Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying float vT; varying vec3 vN; varying vec3 vV; void main() { vT = position.z / ' + len.toFixed(1) + '; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: 'varying float vT; varying vec3 vN; varying vec3 vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 2.0) * (1.0 - vT) * (1.0 - vT) * smoothstep(0.0, 0.02, vT) * 0.2; gl_FragColor = vec4(vec3(1.0, 0.93, 0.72) * a, 1.0); }',
  });
  const grp = new THREE.Group(); grp.name = 'hbr-beam';
  for (const a of [0, Math.PI]) { const m = new THREE.Mesh(g, mat); m.rotation.y = a; m.frustumCulled = false; m.renderOrder = 3; grp.add(m); }
  grp.position.set(x, y, z); grp.rotation.x = 0; ctx.onFrame.push((t) => { grp.rotation.y = t * 0.5; });
  return D.add(ctx, grp, 'sky');
}
