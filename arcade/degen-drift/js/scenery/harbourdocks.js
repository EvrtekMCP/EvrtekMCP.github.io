// DEGEN DRIFT: the working port, built (12-01, ruling 54: the harbour, the first world a new player sees; Evrtek on
// 1.2.0: "the first zone with the docks feels like it didn't [get an uplift]"). From the medium tier each harbour
// course is laid out as a place (harbourplan.js: where the land ends) and stood with what a port has:
//   yards     blocks of containers on the painted bays (stepped heights, a dozen liveries, reefers, 40-footers), rubber-
//             tyred gantries over them with their trolleys running, straddle carriers and tractors driving the lanes;
//   quays     the apron and its wall (harbourwater.js), bollards, fenders, ladders, ship-to-shore cranes, ships
//             alongside with their cargo, lit bridges and mooring lines, tugs and fishing boats that ride the swell;
//   sheds     roll-up doors on lit bays, roofs with ridge vents, lorries backed up to them, the railway's sidings;
//   and each course's own (harbourlay.js): the dry dock and its hull, the pier on piles, the salt works, the market.
// Static pieces are stamped into two lit meshes (the big things the water mirrors, the small things it does not);
// boxes are one instanced draw; what moves is a handful of small instanced draws. Nothing stands on the road: every
// piece asks ctx.clear, and what stands is recorded in ctx.placed for the audit.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { fbm } from '../world.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as PR from './props.js?v=1.2.8';
import * as ART from './harbourart.js?v=1.2.8';
import * as HK from './harbourkit.js?v=1.2.8';
import * as WATER from './harbourwater.js?v=1.2.8';
import { LAY, SITE } from './harbourlay.js?v=1.2.8';
import { RAYS } from '../post.js?v=1.2.8';

export const C = (h) => new THREE.Color(h);
// a port's boxes come in a dozen liveries (some far commoner than others); a reefer is white
const LINES = ['#7a2f3a', '#7a2f3a', '#2f4f7a', '#2f4f7a', '#1f6a66', '#8a6a2a', '#b0502a', '#b0502a', '#3a3a44', '#5a6470', '#2a5a8a', '#7a7a2a', '#8a2a5a', '#2a7a8a', '#a8a8a0'].map(C), REEFER = C('#c8ccd4');
const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- stamping pieces into one lit mesh
// (alpinemarks.js's way.) per: the lamps are read at every vertex (a ship, a crane: big things under several lamps)
export class Stamp {
  constructor(ctx) { this.ctx = ctx; this.pos = []; this.col = []; this.A = [0, 0, 0]; this.L = [0, 0, 0]; }
  add(geo, x, y, z, ry = 0, s = 1, { aoH = 2, tint = null, lamp = 0.6, sx = 1, sz = 1, per = false, k = 1, lit = false } = {}) {
    const ctx = this.ctx, p = geo.attributes.position, nm = geo.attributes.normal, c = geo.attributes.color.array, e = geo.attributes.emit, cs = Math.cos(ry), sn = Math.sin(ry), L = this.L, A = this.A, pos = this.pos, col = this.col;
    if (!per && !lit) ctx.lampsAt(x, y + 1.5, z, 0, 0.4, 0, L);
    const tr = (tint ? tint.r : 1) * k, tg = (tint ? tint.g : 1) * k, tb = (tint ? tint.b : 1) * k;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i) * s * sx, ly = p.getY(i) * s, lz = p.getZ(i) * s * sz, nx = nm.getX(i), ny = nm.getY(i), nz = nm.getZ(i), wx = x + lx * cs + lz * sn, wz = z - lx * sn + lz * cs, wnx = nx * cs + nz * sn, wnz = -nx * sn + nz * cs;
      pos.push(wx, y + ly, wz);
      if (per) ctx.lampsAt(wx, y + ly, wz, wnx, ny, wnz, L);
      ctx.ambientN(wnx, ny, wnz, A);
      const ao = 0.5 + 0.5 * Math.min(1, Math.max(0, ly / aoH)), em = e ? e.getX(i) : 0;
      col.push(c[i * 3] * (tr * ((A[0] * 1.3 + 0.06) * ao + L[0] * lamp) * (1 - em) + em * 1.7), c[i * 3 + 1] * (tg * ((A[1] * 1.3 + 0.06) * ao + L[1] * lamp) * (1 - em) + em * 1.7), c[i * 3 + 2] * (tb * ((A[2] * 1.3 + 0.06) * ao + L[2] * lamp) * (1 - em) + em * 1.7));
    }
  }
  mesh(name, mirror) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.name = name; m.userData.mirror = mirror; this.ctx.root.add(m); if (!mirror) this.ctx.noReflect.push(m);
    this.pos = this.col = null; return m;
  }
}

// ---------------------------------------------------------------- the builder's bench: what a layout puts things with
function bench(ctx, P) {
  const W = { ctx, P, y: P.deck, big: new Stamp(ctx), small: new Stamp(ctx), boxes: [], rails: [], cables: [], steam: [], floats: [], movers: [], cones: [], socks: [], haze: [], free: D.occupancy(ctx), R: D.rng(D.idSeed(ctx.course.id) ^ 0x7f4a7c15), med: ctx.tier === 1, geo: {} };
  const G = (name, make) => (W.geo[name] ||= make());
  W.G = G;
  // is this ground free: on the deck (in from the quay line by `inn`), clear of the road, nothing standing there
  W.ok = (x, z, r, { inn = 2, margin = 1.5 } = {}) => P.sdf(x, z) > inn + r && ctx.clear(x, z, r, margin) && W.free(x, z, r);
  W.take = (x, z, r, what, extra = {}) => { W.free.take(x, z, r); ctx.placed.push(Object.assign({ x, z, r: Math.min(r, extra.pr ?? r), y0: P.deck, what, hangs: true }, extra)); };
  // a box of the yard: a container on the deck or on another (tier), or on a ship
  W.box = (x, y, z, ry, { long = false, col = null, kind = 0, base = y } = {}) => { const R = W.R; W.boxes.push({ x, y, z, ry, l: long ? 12.19 : 6.06, h: 2.59, w: 2.44, col: col || (kind === 1 ? REEFER : LINES[Math.floor(R() * LINES.length)]), kind, seed: R(), wear: R() * R(), base }); };
  // a shed: cladding and doors (the box shader), a roof with its ridge vent, gables; its long axis along its own x
  W.shed = (cx, cz, len, wid, h, ry, hex, { rise = 0.16 * wid, steam = true } = {}) => {
    const ux = Math.cos(ry), uz = -Math.sin(ry), n = Math.max(1, Math.round(len / wid));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n - 0.5, x = cx + ux * len * t, z = cz + uz * len * t; if (!ctx.clear(x, z, wid / 2, 0.6)) return false; }
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n - 0.5; W.take(cx + ux * len * t, cz + uz * len * t, wid * 0.62, 'sheds', { pr: wid / 2 }); }
    W.boxes.push({ x: cx, y: P.deck - 0.2, z: cz, ry, l: len, h: h + 0.2, w: wid, col: C(hex), kind: 2, seed: W.R(), wear: 0, base: P.deck });
    W.big.add(G('roof' + wid, () => HK.shedRoof(wid, rise)), cx, P.deck + h, cz, ry + Math.PI / 2, 1, { sz: len + 1.2, aoH: 0.1 });
    for (const sd of [1, -1]) W.big.add(G('gable' + wid, () => HK.gable(wid, rise, hex)), cx + ux * (len / 2) * sd, P.deck + h, cz + uz * (len / 2) * sd, ry + Math.PI / 2, 1, { aoH: 0.1, k: 0.8 });
    if (steam) for (let k = 0; k < 2; k++) { const t = (W.R() - 0.5) * 0.7; W.steam.push([cx + ux * len * t, P.deck + h + rise + 1, cz + uz * len * t]); }
    // the doors' light on the apron, a lorry or a trailer backed up to some of them
    for (const sd of [1, -1]) { const nx = Math.sin(ry) * sd, nz = Math.cos(ry) * sd; for (let b = 1; b < Math.floor(len / 9) - 1; b += 2) { const t = -len / 2 + (b + 0.5) * 9, x = cx + ux * t + nx * (wid / 2 + 5), z = cz + uz * t + nz * (wid / 2 + 5); if (!W.med && ctx.edge(x, z) > 3 && P.sdf(x, z) > 2) ctx.pools.push([x, z, 13, 11, ry, 0.3, [1, 0.74, 0.42]]); const lx = cx + ux * t + nx * (wid / 2 + 8.2), lz = cz + uz * t + nz * (wid / 2 + 8.2); if (W.R() < 0.4 && W.ok(lx, lz, 7.6, { margin: 0.8 })) { W.take(lx, lz, 7, 'lorry'); W.small.add(G('lorry' + (b % 2), () => HK.tractor(b % 2 ? 2 : 1, '#2f4f7a')), lx, P.deck, lz, Math.atan2(nx, nz), 1, { aoH: 1.4 }); } } }
    return true;
  };
  // a ship alongside (her waterline at the sea's level), her deck cargo, her lights, a plume from her funnel
  W.ship = (S, x, z, ry, { cargo = 0, lines = null, side = 1 } = {}) => {
    const cs = Math.cos(ry), sn = Math.sin(ry), at = (p) => [x + p[0] * cs + p[2] * sn, P.sea + p[1], z - p[0] * sn + p[2] * cs];
    W.big.add(S.geo, x, P.sea, z, ry, 1, { per: true, aoH: 3, lamp: 0.5 });
    ctx.placed.push({ x, z, r: 0, y0: P.sea, what: 'ship', skip: true });
    if (cargo && S.slots) { let bay = -1, top = 0, bz = 1e9; for (const s of S.slots) { if (s[2] !== bz) { bz = s[2]; bay++; top = Math.max(1, Math.round(cargo * (2.2 + 3.4 * fbm(bay * 0.83 + S.L, 3.3)))); } const n = Math.max(0, top - (W.R() < 0.3 ? 1 : 0)), p = at(s); for (let k = 0; k < n; k++) W.box(p[0], p[1] + k * 2.6, p[2], ry - Math.PI / 2, { long: true, base: p[1] - 2 }); } }
    const b = at(S.bridge), m = at(S.mast), f = at(S.fore);
    ctx.glow(m[0], m[1], m[2], [1, 1, 1], 3); ctx.glow(m[0], m[1] - 3, m[2], [1, 0.1, 0.06], 2.4, 0.7); ctx.glow(f[0], f[1], f[2], [1, 1, 1], 2.6);
    for (const sd of [1, -1]) { const w = at([sd * S.B * 0.5, S.bridge[1] + 1, S.bridge[2] - 2]); ctx.glow(w[0], w[1], w[2], sd > 0 ? [0.2, 1, 0.3] : [1, 0.15, 0.1], 2.2); }
    for (let k = -3; k <= 3; k++) for (const sd of [1, -1]) { const q = at([sd * S.B * 0.42, S.deckY + 2.2, k * S.L * 0.11]); ctx.glow(q[0], q[1], q[2], [1, 0.9, 0.7], 1.5); }
    W.steam.push([m[0] - sn * 5, m[1] - 2, m[2] - cs * 5]); void b;
    if (lines) for (const [lz, qx, qz] of lines) { const a = at([side * S.B * (Math.abs(lz) > S.L * 0.4 ? 0.2 : 0.46), S.deckY, lz]); W.cables.push([a[0], a[1], a[2], qx, P.deck + 0.5, qz, 1.4]); }
  };
  // a boat or a tug on the water: stamped still (moored) or its own small mesh that rides the swell (float)
  W.boat = (B, x, z, ry, { float = false, tint = null } = {}) => {
    if (P.sdf(x, z) > -2.5) return false;
    if (!float) { W.small.add(B.geo, x, P.sea, z, ry, 1, { aoH: 1.5, tint, lamp: 0.3 }); }
    else { const st = new Stamp(ctx); ctx.lampsAt(x, P.sea + 2, z, 0, 0.4, 0, st.L); st.add(B.geo, 0, 0, 0, 0, 1, { aoH: 1.5, tint, lamp: 0.3, lit: true }); const m = st.mesh('hbr-float', 2); m.position.set(x, P.sea, z); m.rotation.y = ry; W.floats.push({ m, x, z, ry, ph: W.R() * 6.28 }); }
    ctx.glow(x, P.sea + B.top, z, [1, 1, 1], 1.8); ctx.glow(x + Math.sin(ry) * 2, P.sea + (B.deckY ?? 2.2) + 1.6, z + Math.cos(ry) * 2, [1, 0.85, 0.6], 1.6);
    return true;
  };
  // a train on a siding along x: wagons by kind (harbourkit.js wagon), its track
  W.train = (x0, z, kinds, { track = 120 } = {}) => {
    W.rails.push([x0 - 12, z, x0 + track, z]);
    kinds.forEach((v, k) => { if (v < 0) return; const x = x0 + k * 14.5; if (!ctx.clear(x, z, 7.4, 0.8) || P.sdf(x, z) < 8) return; W.take(x, z, 7, 'wagon'); W.small.add(G('wagon' + v + (k % 3), () => HK.wagon(v, ['#2f4f7a', '#7a2f3a', '#5a6470'][k % 3])), x, P.deck + 0.05, z, Math.PI / 2, 1, { aoH: 1.6 }); if (v === 4) ctx.glow(x + 6.4, P.deck + 2.8, z, [1, 0.95, 0.8], 2.4); });
  };
  // one of the small things (a kit piece by name), if its ground is free
  W.put = (name, make, x, z, ry, r, o = {}) => { if (!W.ok(x, z, r, { inn: o.inn ?? 0.5, margin: o.margin ?? 0.5 })) return false; W.take(x, z, r, name); (o.big ? W.big : W.small).add(G(name, make), x, P.deck + (o.dy || 0), z, ry, o.s || 1, { aoH: o.aoH || 1, tint: o.tint || null }); return true; };
  return W;
}

// ---------------------------------------------------------------- the yards: blocks of boxes on the painted bays
// Slots lie on the world's own grid (a bay 6.4 m along x, a row 2.9 m along z: the deck's paint is drawn on the same
// one): twelve bays then a cross lane, six rows then a lane. Each block has its own height and its own mix.
function yards(W) {
  const { ctx, P, R } = W, stacks = [], cap = W.med ? 3200 : 10500, blocks = new Map();
  const reef = (x, z) => P.reefers.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
  for (const Y of P.yards) {
    const [x0, z0, x1, z1] = Y.r;
    for (let i = Math.ceil(x0 / 6.4); (i + 1) * 6.4 <= x1; i++) for (let j = Math.ceil(z0 / 2.9); (j + 1) * 2.9 <= z1; j++) {
      const bi = ((i % 14) + 14) % 14, rj = ((j % 11) + 11) % 11; if (bi >= 12 || rj >= 6) continue;
      const x = (i + 0.5) * 6.4, z = (j + 0.5) * 2.9, e = ctx.edge(x, z); if (e > 330 || !W.ok(x, z, 3.5, { inn: 3, margin: 2.2 })) continue;
      const ba = Math.floor(i / 14), bb = Math.floor(j / 11), key = ba * 4099 + bb, hb = hash(ba, bb);
      if (hb < 0.13) continue; // a block left empty
      const maxT = 2 + Math.floor(hash(ba + 7, bb) * 4), n = Math.round(maxT * Math.min(1, 0.25 + 1.3 * fbm(i * 0.33 + hb * 9, j * 0.21 + ba))) - (rj === 0 || rj === 5 ? (hash(i, j) < 0.5 ? 1 : 0) : 0);
      if (n <= 0) continue;
      if (!blocks.has(key)) blocks.set(key, { ba, bb, n: 0, xs: [], zc: (bb * 11 + 3) * 2.9, x0: ba * 14 * 6.4, e: 1e9 });
      const Bk = blocks.get(key); Bk.n++; Bk.xs.push(x); Bk.e = Math.min(Bk.e, e);
      stacks.push({ x, z, n, e, i, j, line: LINES[Math.floor(hash(ba, bb + 31) * LINES.length)], long: (bi % 2 === 0) && hash(i >> 1, j + 77) < 0.42 && bi < 11 });
    }
  }
  // reefers along the road where a course keeps them: white boxes one and two high, their displays lit
  for (const r of P.reefers) for (let i = Math.ceil(r[0] / 6.4); (i + 1) * 6.4 <= r[2] + 3.2; i++) for (let j = Math.ceil(r[1] / 2.9); (j + 1) * 2.9 <= r[3]; j++) {
    const x = (i + 0.5) * 6.4, z = (j + 0.5) * 2.9; if (((j % 9) + 9) % 9 >= 7 || !W.ok(x, z, 3.5, { inn: 3, margin: 2.2 })) continue;
    stacks.push({ x, z, n: 1 + (hash(i, j) < 0.45 ? 1 : 0), e: ctx.edge(x, z), i, j, reefer: true });
  }
  stacks.sort((a, b) => a.e - b.e);
  const taken = new Set(), byKey = new Set(stacks.map((q) => q.i * 8191 + q.j)); let count = 0;
  for (const s of stacks) {
    if (count >= cap) break; const k2 = s.i * 8191 + s.j; if (taken.has(k2)) continue;
    let long = s.long && !s.reefer; if (long) { if (!byKey.has((s.i + 1) * 8191 + s.j) || taken.has((s.i + 1) * 8191 + s.j)) long = false; else taken.add((s.i + 1) * 8191 + s.j); }
    taken.add(k2);
    const x = long ? s.x + 3.2 : s.x;
    for (let k = 0; k < s.n; k++) { W.box(x, P.deck + k * 2.6, s.z, hash(s.i, s.j + k) < 0.5 ? 0 : Math.PI, { long, kind: s.reefer || (!long && hash(s.i + k, s.j) < 0.08) ? 1 : 0, col: s.reefer ? null : hash(s.i * 3 + k, s.j) < 0.55 ? s.line : null, base: P.deck }); count++; }
    W.free.take(x, s.z, long ? 5 : 3.2); ctx.placed.push({ x, z: s.z, r: 3.3, y0: P.deck, what: 'stack', w: long ? 12.2 : 6.1, d: 2.5, ry: 0, hangs: true });
  }
  // gantries over the fullest blocks near the road, and the lanes round them for the machines
  const list = [...blocks.values()].filter((b) => b.n > 26 && b.e < 150 && b.e > 12).sort((a, b) => a.e - b.e);
  W.rtg = []; W.loops = [];
  for (const b of list) {
    if (W.rtg.length < (W.med ? 4 : 9)) {
      const xs = b.xs.sort((p, q) => p - q), x = xs[Math.floor(xs.length * (0.3 + 0.4 * hash(b.ba, b.bb + 5)))], legs = [[x - 5.2, b.zc - 12.7], [x + 5.2, b.zc - 12.7], [x - 5.2, b.zc + 12.7], [x + 5.2, b.zc + 12.7]];
      if (legs.every(([lx, lz]) => ctx.clear(lx, lz, 1.6, 2) && P.sdf(lx, lz) > 3 && W.free(lx, lz, 1.2))) {
        for (const [lx, lz] of legs) W.take(lx, lz, 1.5, 'gantry leg');
        W.rtg.push([x, b.zc, Math.PI / 2, 1, null, P.deck]);
        ctx.addLamp({ x, y: P.deck + 21, z: b.zc, r: 1, g: 0.93, b: 0.8, i: 0.85, range: 34 }); ctx.pools.push([x, b.zc, 30, 30, 0, 0.3, [1, 0.92, 0.78]]);
        for (const dz of [-6.3, 0, 6.3]) for (const dx of [-4.4, 4.4]) ctx.glow(x + dx, P.deck + 21.8, b.zc + dz, [1, 0.94, 0.8], 2.2);
        ctx.glow(x + 4.4, P.deck + 24.4, b.zc - 12.7, [1, 0.5, 0.1], 1.4, 1.3);
      }
    }
    if (W.loops.length < (W.med ? 2 : 4)) { // the lane round this block, if every metre of it is free
      const xa = b.x0 - 6.4, xb = b.x0 + 12 * 6.4 + 6.4, za = b.zc - 16.6, zb = b.zc + 16.6, pts = [];
      for (let x = xa; x <= xb; x += 5) pts.push([x, za], [x, zb]); for (let z = za; z <= zb; z += 5) pts.push([xa, z], [xb, z]);
      if (pts.every(([x, z]) => ctx.clear(x, z, 3.2, 2.6) && P.sdf(x, z) > 5 && W.free(x, z, 2.4))) { W.loops.push([xa, za, xb, zb]); for (const [x, z] of pts) W.free.take(x, z, 2.6); }
    }
  }
  void R;
}

// ---------------------------------------------------------------- what stands along the water's edge
function edgeKit(W) {
  const { ctx, P } = W, cell = new Map(), reach = W.med ? 100 : 190;
  const far = (name, x, z, gap) => { const k = name + Math.floor(x / gap) + ',' + Math.floor(z / gap); if (cell.has(k)) return false; cell.set(k, 1); return true; };
  const bol = W.G('bollard', () => PR.bollard()), fen = W.G('fender', () => HK.fender()), lad = W.G('ladder', () => HK.ladder()), pile = W.G('pile', () => HK.pile(6)), rail = W.G('railBay', () => HK.railBay());
  for (const [x, z, ox, oz, kin, len] of W.shore.edge) {
    const e = ctx.edge(x, z); if (e > reach || kin === 3) continue;
    const ry = Math.atan2(ox, oz);
    if (kin === 0) {
      if (far('b', x, z, 13)) W.small.add(bol, x - ox * 1.1, P.deck + 0.05, z - oz * 1.1, ry, 1.5, { aoH: 0.5, k: 0.55 });
      if (far('f', x, z, 19)) W.small.add(fen, x, P.deck, z, ry, 1, { aoH: 9, k: 1.4 });
      if (!W.med && far('l', x, z, 64)) W.small.add(lad, x, P.deck, z, ry, 1, { aoH: 9 });
    } else if (kin === 1) {
      W.small.add(pile, x + ox * 0.32, P.deck - 0.45, z + oz * 0.32, 0, 1, { aoH: 9 });
      if (e < (W.med ? 45 : 60)) W.small.add(rail, x - ox * 0.3 + oz * len / 2, P.deck + 0.05, z - oz * 0.3 - ox * len / 2, Math.atan2(-ox, -oz), 1, { sx: len / 2.5, aoH: 0.4 });
    }
  }
}

// ---------------------------------------------------------------- the lamps a course's places bring (before the bake)
export function lamps(ctx, P) {
  const S = SITE[P.id]; if (!S) return;
  for (const [x, y, z, c, i, range] of S.lamps(ctx, P)) ctx.lamps.push({ x, y, z, r: c[0], g: c[1], b: c[2], i, range });
}

// ---------------------------------------------------------------- build (world.js dress)
export function build(ctx, P) {
  const W = bench(ctx, P); ctx.hbr = W;
  ART.signAtlas(ctx);
  W.shore = WATER.shore(ctx, P);
  if (P.pit) WATER.dockFloor(ctx, P);
  LAY[P.id](W);
  if (!P.pass) yards(W);
  edgeKit(W);
  for (const b of W.boxes) b.e = ctx.edge(b.x, b.z); W.boxes.sort((a, b) => a.e - b.e); // nearest the road first: what stands behind is not shaded twice
  ART.boxMesh(ctx, W.boxes, { name: 'hbr-boxes' });
  ART.rails(ctx, W.rails, P.deck + 0.07);
  W.big.mesh('hbr-works', 2); W.small.mesh('hbr-kit', 0);
  W.sea = WATER.sea(ctx, P);
  return W;
}

// ---------------------------------------------------------------- life (world.js dressFull): what moves, the air
export function life(ctx, P) {
  const W = ctx.hbr, R = W.R, med = W.med, T3 = THREE;
  // gantries' trolleys run across their blocks; the quay cranes' out over the ship and back
  if (W.rtg && W.rtg.length) { const M = W.G('rtg', () => HK.rtg()); D.movers(ctx, 'hbr-rtg', M, W.rtg, (t, k) => [0, 0, 0, M.reach[0] + (M.reach[1] - M.reach[0]) * (0.5 + 0.5 * Math.sin(t * 0.13 + k * 1.9)), 0, 0], { aoH: 12, reflect: true, audit: false }); }
  for (const mv of W.movers) D.movers(ctx, mv.name, mv.M, mv.items, mv.spin, Object.assign({ aoH: 20, reflect: true, audit: false }, mv.opts || {}));
  // the yard's machines on their lanes: each a rounded rectangle, driven at a walking pace
  if (W.loops && W.loops.length) {
    const kinds = [['hbr-straddle', () => HK.straddle(), 7], ['hbr-tractor', () => HK.tractor(0, '#8a6a2a'), 3], ['hbr-stacker', () => HK.reachStacker(), 4]], runs = kinds.map(() => []);
    W.loops.forEach((L, li) => { for (let q = 0; q < (med ? 2 : 3); q++) runs[(li + q) % 3].push({ L, ph: R(), v: (4.5 + R() * 2.5) * (q % 2 ? -1 : 1) }); });
    const m4 = new T3.Matrix4(), qq = new T3.Quaternion(), eu = new T3.Euler(), v3 = new T3.Vector3(), one = new T3.Vector3(1, 1, 1);
    kinds.forEach(([name, make, aoH], ki) => {
      const list = runs[ki]; if (!list.length) return;
      const im = D.place(ctx, name, W.G(name, make), list.map(({ L }) => [L[0], L[1], 0, 1, null, P.deck]), { aoH, reflect: true, audit: false, lamp: 0.3 });
      ctx.onFrame.push((t) => {
        list.forEach(({ L, ph, v }, k) => {
          const w = L[2] - L[0], h = L[3] - L[1], per = 2 * (w + h); let d = (((ph * per + t * v) % per) + per) % per, x, z, a;
          if (d < w) { x = L[0] + d; z = L[1]; a = Math.PI / 2; } else if (d < w + h) { x = L[2]; z = L[1] + d - w; a = 0; } else if (d < 2 * w + h) { x = L[2] - (d - w - h); z = L[3]; a = -Math.PI / 2; } else { x = L[0]; z = L[3] - (d - 2 * w - h); a = Math.PI; }
          eu.set(0, v > 0 ? a : a + Math.PI, 0); qq.setFromEuler(eu); m4.compose(v3.set(x, P.deck, z), qq, one); im.setMatrixAt(k, m4);
        });
        im.instanceMatrix.needsUpdate = true;
      });
      im.frustumCulled = false;
    });
  }
  // boats ride the swell
  if (W.floats.length) ctx.onFrame.push((t) => { for (const f of W.floats) { f.m.position.y = P.sea + Math.sin(t * 0.9 + f.ph) * 0.14; f.m.rotation.set(Math.sin(t * 0.7 + f.ph) * 0.02, f.ry, Math.sin(t * 0.83 + f.ph * 1.7) * 0.035); } });
  // wires: mooring lines, the market's strings of bulbs
  if (W.cables.length) D.cables(ctx, W.cables, { name: 'hbr-lines', width: 0.07, color: '#16121a' });
  // steam and smoke; the lamps' light in the damp air; haze over the works
  if (W.steam.length) D.plumes(ctx, W.steam.slice(0, med ? 5 : 20), { per: med ? 6 : 10, height: 12, size: med ? [1.0, 3.6] : [1.2, 5.5], alpha: 0.2, name: 'hbr-steam' });
  { const items = med ? [] : W.cones.slice(); let nc = 0; for (const m of ctx.mounts) { const c = m.color, L = Math.hypot(m.ax, m.az) || 1; if ((m.style || 'arm') === 'arm') { if (!med || (nc++ % 3) === 0) items.push([m.x + m.ax / L * 2.3, m.y + 7.62, m.z + m.az / L * 2.3, 3.9, 7.6, [c.r, c.g, c.b]]); } else if (!med) items.push([m.x, m.y + 17.6, m.z, 11, 17.4, [c.r * 0.6, c.g * 0.6, c.b * 0.6]]); }
    D.cones(ctx, items, { k: 0.13 }); }
  // windsocks and flags
  if (W.socks.length) { const poles = [], cloth = []; for (const [x, z] of W.socks) { poles.push([x, z, 0, 1, null, P.deck]); cloth.push([x, P.deck + 7.6, z, 0.9, 2.6, 0.75, C('#ff6a1a')]); } D.place(ctx, 'hbr-sock-poles', W.G('sock', () => HK.sockPole()), poles, { aoH: 2, audit: false }); D.flags(ctx, cloth, { name: 'hbr-socks', gust: 1.3 }); }
  // gulls wheeling over the water's edge
  gulls(ctx, W.gulls || [], med ? 14 : 30);
  // lights that travel: boats crossing the bay, a plane
  { const B = ctx.bbox, tl = [], n = med ? 3 : 6; for (let k = 0; k < n; k++) { const a = R() * 6.28, r = 520 + R() * 380, x = B.cx + Math.sin(a) * r, z = B.cz + Math.cos(a) * r, x2 = B.cx + Math.sin(a + 0.9) * r, z2 = B.cz + Math.cos(a + 0.9) * r; if (P.sdf(x, z) > -20 || P.sdf(x2, z2) > -20) continue; tl.push([x, P.sea + 3, z, x2, P.sea + 3, z2, 4 + R() * 3, k % 2 ? [1, 0.2, 0.15] : [0.3, 1, 0.4], 3.2, R()], [x, P.sea + 7, z, x2, P.sea + 7, z2, 4 + R() * 3, [1, 1, 0.9], 3.6, R()]); }
    tl.push([B.cx - 900, 320, B.cz + 700, B.cx + 900, 420, B.cz - 500, 60, [1, 1, 1], 9, 0.2], [B.cx - 900, 319, B.cz + 700, B.cx + 900, 419, B.cz - 500, 60, [1, 0.15, 0.1], 7, 0.21]);
    D.traffic(ctx, tl, { name: 'hbr-traffic' }); }
  // the low sun's shafts between the cranes and the stacks (high and up: the post pass's, as on the mountain)
  if (!med) { RAYS.on = 1; RAYS.owner = ctx.root; RAYS.dir.copy(ctx.sun).normalize(); RAYS.col.copy(ctx.PAL.horizonSun); RAYS.k = 0.7; ctx.disposables.push({ dispose() { if (RAYS.owner === ctx.root) { RAYS.on = 0; RAYS.owner = null; } } }); }
  // the air: warm and cold haze hanging over the lit places (high and up), the city glowing beyond the far shore
  if (!med && W.haze.length) D.haze(ctx, W.haze, { name: 'hbr-haze' });
  if (!P.pass) D.skyline(ctx, { r: 1500, base: -8, height: 250, rep: 3, body: '#150a26', haze: '#4a1c52', lit: 0.3, seed: 29 }); // (three turns of the picture, not five: its windows are two pixels and more, so they hold still)
  if (LAY[P.id].life) LAY[P.id].life(W);
}

// gulls: each circles a point over the water's edge, banking, its wings beating in the shader. One instanced draw.
export function gulls(ctx, centres, n) {
  if (!centres.length || !n) return null;
  const g = HK.gull(), R = D.rng(4711), aC = new Float32Array(n * 4), aP = new Float32Array(n * 4), L = [0, 0, 0];
  for (let k = 0; k < n; k++) { const c = centres[k % centres.length]; aC.set([c[0] + (R() - 0.5) * 30, c[1] + R() * 14, c[2] + (R() - 0.5) * 30, 10 + R() * 22], k * 4); aP.set([R() * 6.28, (R() < 0.5 ? 1 : -1) * (0.25 + R() * 0.2), 3 + R() * 2.5, R()], k * 4); }
  ctx.ambientN(0, -0.3, 0, L);
  const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', g.attributes.position); ig.setAttribute('color', g.attributes.color);
  ig.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 4)); ig.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); ig.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { time: ctx.uTime }), fog: true, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 color; attribute vec4 aC; attribute vec4 aP; uniform float time; varying vec3 vC;
      #include <fog_pars_vertex>
      void main() {
        float a = aP.x + time * aP.y, flap = sin(time * aP.z * 2.2 + aP.x * 7.0) * step(0.35, fract(time * 0.07 + aP.w)); // they glide a while, then beat
        vec3 p = position * 1.6; p.y += abs(p.x) * (0.25 + 0.75 * flap);
        float bank = -0.45 * sign(aP.y), cb = cos(bank), sb = sin(bank); p = vec3(p.x * cb - p.y * sb, p.x * sb + p.y * cb, p.z);
        float h = a + (aP.y > 0.0 ? 1.5708 : -1.5708), ch = cos(h), sh = sin(h); p = vec3(p.x * ch + p.z * sh, p.y, -p.x * sh + p.z * ch);
        vec3 wp = vec3(aC.x + sin(a) * aC.w, aC.y + sin(time * 0.31 + aP.x) * 2.0, aC.z + cos(a) * aC.w) + p;
        vC = color * vec3(${(L[0] * 2.4 + 0.1).toFixed(3)}, ${(L[1] * 2.4 + 0.1).toFixed(3)}, ${(L[2] * 2.4 + 0.12).toFixed(3)});
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vC;
      #include <fog_pars_fragment>
      void main() { gl_FragColor = vec4(vC, 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(ig, mat); m.frustumCulled = false; m.name = 'hbr-gulls';
  return D.add(ctx, m, 'motion');
}
