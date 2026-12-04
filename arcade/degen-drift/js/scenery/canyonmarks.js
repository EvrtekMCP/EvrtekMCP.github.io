// DEGEN DRIFT: what stands in the canyon once (ruling 54): each course's landmarks, placed along its lap where a driver
// sees them. As the mountain's (alpinemarks.js): every static piece is stamped into ONE mesh with its light baked,
// what moves (the freight train, the wind pumps, the pumpjacks) is a small draw of its own, nothing stands on the
// road (every piece asks ctx.clear first) and everything is recorded in ctx.placed for the audit. A piece that wants
// level ground stands on a graded pad sunk into the land, so nothing floats and nothing is buried.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import * as KIT from './canyonkit.js?v=1.2.8';
import * as AK from './alpinekit.js?v=1.2.8';
import * as Rock from './canyonrock.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as P from './props.js?v=1.2.8';
import * as K from './kit.js?v=1.2.8';
import { BIOME, handOf } from './canyonland.js?v=1.2.8';

class Stamp {
  constructor(ctx) { this.ctx = ctx; this.pos = []; this.col = []; this.amb = [0, 0, 0]; this.L = [0, 0, 0]; }
  add(geo, x, y, z, ry = 0, s = 1, { aoH = 2, tint = 1, lamp = 0.6, sx = 1 } = {}) {
    const ctx = this.ctx, p = geo.attributes.position, nm = geo.attributes.normal, c = geo.attributes.color, e = geo.attributes.emit, cs = Math.cos(ry), sn = Math.sin(ry);
    ctx.lampsAt(x, y + 1.5, z, 0, 0.4, 0, this.L);
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i) * s * sx, ly = p.getY(i) * s, lz = p.getZ(i) * s, nx = nm.getX(i), ny = nm.getY(i), nz = nm.getZ(i);
      this.pos.push(x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs);
      ctx.ambientN(nx * cs + nz * sn, ny, -nx * sn + nz * cs, this.amb);
      const ao = 0.5 + 0.5 * Math.min(1, Math.max(0, ly / aoH)), em = e ? e.getX(i) : 0;
      for (let q = 0; q < 3; q++) this.col.push(c.array[i * 3 + q] * (((this.amb[q] * 1.3 + 0.06) * ao + this.L[q] * lamp) * (1 - em) * tint + em * 1.7));
    }
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); return g; }
  mesh(name) { if (!this.pos.length) return null; const m = new THREE.Mesh(this.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); m.name = name; return m; }
}

// each course's own landmarks: [kind, s (metres round the lap), hand ('in' toward the lap's middle, 'out', 'wall' the
// stretch's own hand, 'open' the other, or +1 / -1), off (metres out from the wall), extra]
export const MARKS = {
  'red-mesa': [
    ['gas', 78, 'out', 15], ['diner', 150, 'out', 15], ['motel', 206, 'in', 9], ['tower', 112, 'out', 46], ['poles', 20, 'in', 8, { to: 430 }],
    ['billboard', 300, 'out', 15, { glyph: 0, col: '#ffb34a' }], ['pylons', 372, 0, 0.35, { n: 7 }], ['windpump', 520, 'in', 34], ['windpump', 598, 'in', 52], ['pumpjack', 560, 'out', 40], ['pumpjack', 1560, 'in', 36],
    ['drivein', 905, 'in', 34], ['billboard', 1010, 'out', 15, { glyph: 4, col: '#36f2ff' }], ['camp', 1420, 'out', 12], ['billboard', 1660, 'out', 15, { glyph: 1, col: '#ff3fa4' }], ['life', 0, 0, 0],
  ],
  'dust-devil': [
    ['tower', 64, 'out', 30], ['windpump', 30, 'in', 26], ['windpump', 120, 'in', 40], ['windpump', 190, 'out', 34], ['poles', 0, 'out', 8, { to: 220 }], ['billboard', 170, 'in', 15, { glyph: 0, col: '#ffb34a' }],
    ['mine', 850, 'wall', 26], ['camp', 600, 'out', 12], ['dishes', 1400, 'out', 70, { n: 1, r: 12 }], ['pylons', 1500, 0, -0.3, { n: 6 }], ['pumpjack', 1360, 'in', 36], ['billboard', 1330, 'out', 15, { glyph: 5, col: '#ff3fa4' }], ['life', 0, 0, 0],
  ],
  'scorpion-gulch': [
    ['camp', 110, 'out', 12], ['billboard', 60, 'in', 15, { glyph: 6, col: '#36f2ff' }], ['natarch', 540, 'wall', 30], ['mine', 760, 'out', 30, { small: true }],
    ['ghost', 930, 'out', 15, { n: 7, to: 1250 }], ['tower', 1100, 'out', 44], ['plane', 1470, 'in', 40], ['windpump', 1340, 'out', 30], ['poles', 1300, 'out', 8, { to: 1680 }], ['billboard', 1620, 'in', 15, { glyph: 4, col: '#ffb34a' }], ['life', 0, 0, 0],
  ],
  'snakebite-spine': [
    ['camp', 40, 'out', 17], ['natarch', 770, 'wall', 30], ['dishes', 980, 'open', 70, { n: 4, r: 8, gap: 105 }], ['pylons', 1330, 0, 0.3, { n: 7 }], ['plane', 520, 'out', 44],
    ['drivein', 1600, 'out', 34], ['motel', 1750, 'out', 9, { signOnly: true }], ['diner', 1690, 'in', 15], ['billboard', 1480, 'out', 15, { glyph: 7, col: '#ff3fa4' }], ['windpump', 1560, 'in', 30], ['life', 0, 0, 0],
  ],
};
// a mark's place: s along the road, its hand, metres out from the wall; ry faces the road
function spot(ctx, s, hd, off) {
  const T = ctx.track, AL = ctx.alp, i = AL.idx(s), toC = handOf(T, i, ctx.bbox.cx, ctx.bbox.cz);
  const sg = hd === 'in' ? toC : hd === 'out' ? -toC : hd === 'wall' ? AL.hand[i] : hd === 'open' ? -AL.hand[i] : hd || 1, p = T.point(s, sg * (T.half[i] + 0.6 + off));
  return { x: p[0], z: p[2], i, sg, psi: T.psi[i], ry: T.psi[i] + (sg > 0 ? -Math.PI / 2 : Math.PI / 2) };
}
const sub = (q, lx, lz, ry = q.ry) => { const cs = Math.cos(q.ry), sn = Math.sin(q.ry); return { x: q.x + lx * cs + lz * sn, z: q.z - lx * sn + lz * cs, ry, psi: q.psi, i: q.i, sg: q.sg }; };

// where a mark's lamps stand, before the land exists (the world bakes them into the road and the land)
export function lamps(ctx) {
  const T = ctx.track, warm = [1, 0.72, 0.42], out = [];
  for (const [kind, s, hd, off, ex = {}] of MARKS[ctx.course.id] || []) {
    const q = spot(ctx, s, hd, off), y = T.y[q.i], at = (lx, lz, up, c, k, r) => { const p = sub(q, lx, lz); out.push([p.x, y + up, p.z, c, k, r]); };
    if (kind === 'gas') { at(-4, 1, 5, [1, 0.95, 0.85], 1.5, 20); at(4, 1, 5, [1, 0.95, 0.85], 1.5, 20); at(-1, -4, 2.6, warm, 1, 12); }
    if (kind === 'diner') { at(-4, 4, 2.6, warm, 0.8, 12); at(4, 4, 2.6, warm, 0.8, 12); }
    if (kind === 'motel') { at(0, 0, 8, [1, 0.5, 0.7], 0.45, 12); if (!ex.signOnly) for (const x of [-12, -4, 4, 12]) at(x, -20, 2.6, warm, 0.8, 11); }
    if (kind === 'camp') at(0.4, 1.2, 1, [1, 0.55, 0.2], 0.9, 10);
    if (kind === 'billboard') at(0, 2, 7, [1, 0.9, 0.8], 0.7, 12);
  }
  for (const L of out) ctx.lamps.push({ x: L[0], y: L[1], z: L[2], r: L[3][0], g: L[3][1], b: L[3][2], i: L[4], range: L[5] });
}

export function build(ctx, { free, F }) {
  const T = ctx.track, AL = ctx.alp, R = ctx.R2, h = ctx.hAt, S = new Stamp(ctx), hi = ctx.tier >= 2, PAL = ctx.PAL, names = [], smoke = [], cones = [], neon = [], cables = AL.cables, pumps = [], jacks = [];
  const C = (hex) => new THREE.Color(hex), warm = [1, 0.72, 0.42];
  const flat = (x, z, r) => Math.abs(h(x + r, z) - h(x - r, z)) + Math.abs(h(x, z + r) - h(x, z - r));
  // a spot is good when it is clear of the road, level enough and unoccupied; a mark tries its own place first, then near it
  const seek = (s, hd, off, r, maxSlope = 3, tries = 16) => { for (let t = 0; t < tries; t++) { const q = spot(ctx, s + (t ? (R() - 0.5) * 30 * Math.ceil(t / 4) : 0), hd, off + (t ? R() * 6 * Math.ceil(t / 5) : 0)); if (ctx.clear(q.x, q.z, r, 1.5) && free(q.x, q.z, r) && flat(q.x, q.z, r) < maxSlope * r / 3 && ctx.edge(q.x, q.z) > r + 1.5) { q.moved = t; return q; } } return null; };
  const put = (geo, q, name, r, o = {}) => { const y = (o.y ?? ctx.ground(q.x, q.z, r)) - (o.sink ?? 0.15); S.add(geo, q.x, y, q.z, o.ry ?? q.ry, o.s || 1, o); free.take(q.x, q.z, r); ctx.placed.push({ x: q.x, z: q.z, r, y0: o.pad ? ctx.ground(q.x, q.z, r) - 0.5 : y, what: name, hangs: o.y !== undefined && !o.pad }); return y; }; // (on a pad: its sides go down into the land)
  // a graded pad w x d under a piece (its top at the highest ground under it, its sides sunk into the land): returns its top
  const pad = (q, w, d, hex = '#6a5a52') => { let y = -1e9, lo = 1e9; for (const [lx, lz] of [[0, 0], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], [0, 0.5], [0, -0.5], [0.5, 0], [-0.5, 0]]) { const p = sub(q, lx * w, lz * d), g = h(p.x, p.z); y = Math.max(y, g); lo = Math.min(lo, g); } y += 0.16; const dep = y - lo + 1.2, g = new THREE.BoxGeometry(w, dep, d).toNonIndexed(), n = g.attributes.position.count, c = C(hex); g.translate(0, -dep / 2, 0); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, k) => [c.r, c.g, c.b][k % 3]), 3)); g.deleteAttribute('uv'); S.add(g, q.x, y, q.z, q.ry, 1, { aoH: -1 }); return y; };
  const sign = (q, lx, y, lz, w, glyph, hex) => { const p = sub(q, lx, lz); neon.push([p.x, y, p.z, q.ry, w, w, glyph, C(hex)]); };
  const cone = (q, lx, y, lz, r, c = [1, 0.9, 0.75]) => { const p = sub(q, lx, lz); cones.push([p.x, y, p.z, r, y - h(p.x, p.z), c]); };
  const car = (q, lx, lz, ry, v) => { const p = sub(q, lx, lz, ry); if (ctx.clear(p.x, p.z, 2.4, 0.6)) put(P.parkedCar(v), p, 'cyn-car', 2.4, { ry, aoH: 1.2, sink: 0.03 }); };
  const KD = {
    gas(s, hd, off) {
      const q = seek(s, hd, off, 13, 4, 20); if (!q) return; const y = pad(q, 30, 22, '#5e5650'); put(KIT.gasStation(), q, 'cyn-gas', 12, { y, sink: 0, pad: true, aoH: 3, lamp: 0.9 });
      sign(q, 10.5, y + 8.6, 4.2, 2.9, 0, '#ffb34a'); sign(q, 10.5, y + 8.6, 3.8, 2.9, 0, '#ffb34a'); sign(q, -1, y + 4.9, -5.4, 2.4, 4, '#36f2ff');
      for (const x of [-6, -2, 2, 6]) { const p = sub(q, x, 1); ctx.glow(p.x, y + 5, p.z, [1, 0.95, 0.85], 2.8); cone(q, x, y + 5, 1, 4.6); }
      ctx.pools.push([q.x, q.z, 30, 22, q.ry, 0.55, [1, 0.9, 0.74]]); car(q, -4.4, 3.4, q.ry + Math.PI / 2, 1);
      for (const [lx, lz, g] of [[7.5, -6.5, P.tyres(4)], [8.6, -5.6, P.drum()], [-8.4, -6.8, P.drum()]]) { const p = sub(q, lx, lz); S.add(g, p.x, y, p.z, R() * 6, 1, { aoH: 1 }); }
      names.push('the gas station under its lit canopy' + (q.moved ? ' (moved)' : ''));
    },
    diner(s, hd, off) {
      const q = seek(s, hd, off, 10, 4, 20); if (!q) return; const y = pad(q, 26, 16, '#5e5650'); put(KIT.diner(), q, 'cyn-diner', 9.5, { y, sink: 0, pad: true, aoH: 3, lamp: 0.8 });
      sign(q, -1.4, y + 5.6, 0.2, 2.1, 4, '#ff3fa4'); sign(q, 1.2, y + 5.6, 0.2, 2.1, 3, '#36f2ff');
      for (const x of [-4, 0, 4]) { const p = sub(q, x, 3); ctx.glow(p.x, y + 2.5, p.z, PAL.sodium, 2.4); }
      ctx.pools.push([sub(q, 0, 4).x, sub(q, 0, 4).z, 24, 12, q.ry, 0.42, warm]); car(q, -5, 6.2, q.ry + 0.2, 2); car(q, 4.4, 6.4, q.ry - 0.15, 0);
      names.push('the diner, its windows lit' + (q.moved ? ' (moved)' : ''));
    },
    motel(s, hd, off, ex) {
      const q = seek(s, hd, off, 2.2, 5, 12); if (!q) return; const y = put(KIT.motelSign(), q, 'cyn-motel-sign', 2, { aoH: 12, sink: 0.4, ry: q.psi });
      const sq = Object.assign({}, q, { ry: q.psi }); sign(sq, 0, y + 10.2, 0.24, 3.1, 6, '#36f2ff'); sign(sq, 0, y + 10.2, -0.24, 3.1, 6, '#36f2ff');
      for (let k = 0; k < 5; k++) { const p = sub(sq, -3 + k * 1.2, 0); ctx.glow(p.x, y + 7.3, p.z, [1, 0.85, 0.5], 1.1, 0.8 + k * 0.01); } ctx.pools.push([q.x, q.z, 16, 16, 0, 0.35, [1, 0.5, 0.7]]);
      if (!ex.signOnly) { const m = seek(s, hd, off + 22, 17, 3.4, 20); if (m) { const my = pad(m, 38, 12, '#5e5650'); put(KIT.motel(8), m, 'cyn-motel', 17, { y: my, sink: 0, pad: true, aoH: 3 }); for (const x of [-12, -4, 4, 12]) { const p = sub(m, x, 5); ctx.glow(p.x, my + 2.5, p.z, PAL.sodium, 1.6); } ctx.pools.push([sub(m, 0, 6).x, sub(m, 0, 6).z, 40, 12, m.ry, 0.36, warm]); car(m, -9, 8, m.ry, 1); car(m, 5.4, 8.2, m.ry, 2); } }
      names.push(ex.signOnly ? 'a motel\'s sign, its bulbs chasing' : 'the motel and its sign');
    },
    tower(s, hd, off) { const q = seek(s, hd, off, 4.6, 4, 20); if (!q) return; const y = put(KIT.waterTower(15), q, 'cyn-water-tower', 4.6, { aoH: 15, sink: 0.5 }); ctx.glow(q.x, y + 23, q.z, [1, 0.1, 0.05], 2.4, 0.7); names.push('the water tower'); },
    billboard(s, hd, off, ex) {
      const q = seek(s, hd, off, 5.6, 5, 10); if (!q) return; const ry = q.psi + (q.sg > 0 ? -0.6 : 0.6) + Math.PI, y = put(KIT.billboard(), q, 'cyn-billboard', 5.6, { ry, aoH: 9, sink: 0.4 }), b = Object.assign({}, q, { ry });
      sign(b, 0, y + 9.5, 0.3, 5, ex.glyph, ex.col); ctx.pools.push([q.x, q.z, 14, 14, 0, 0.3, [1, 0.5, 0.6]]); if (!names.includes('billboards in neon')) names.push('billboards in neon');
    },
    windpump(s, hd, off) { const q = seek(s, hd, off, 2.6, 3, 14); if (!q) return; free.take(q.x, q.z, 3); pumps.push([q.x, q.z, R() * 6.28, 1, null]); const t = sub(q, 3.4, 0.5); if (free(t.x, t.z, 1.6)) put(KIT.trough(), t, 'cyn-trough', 1.6, { ry: R() * 6 }); },
    pumpjack(s, hd, off) { const q = seek(s, hd, off, 4.4, 2.5, 14); if (!q) return; free.take(q.x, q.z, 4.6); jacks.push([q.x, q.z, R() * 6.28, 1, null]); ctx.pools.push([q.x, q.z, 9, 9, 0, 0.12, [1, 0.7, 0.4]]); },
    camp(s, hd, off) {
      const q = seek(s, hd, off, 7.5, 2.6, 30); if (!q) return; const g = ctx.ground(q.x, q.z, 7);
      put(AK.van(Math.floor(R() * 3)), sub(q, -4.2, -1.5), 'cyn-van', 2.6, { ry: q.psi + 0.25, aoH: 1.4 }); put(AK.tent(), sub(q, -1.2, 4.2), 'cyn-tent', 1.8, { ry: q.ry + 0.5 });
      const f = sub(q, 0.4, 1.2); put(AK.campfire(), f, 'cyn-fire', 1, { sink: 0.03 }); ctx.glow(f.x, g + 0.7, f.z, [1, 0.5, 0.15], 3.4, -1.2); ctx.pools.push([f.x, f.z, 13, 13, 0, 0.6, [1, 0.55, 0.22]]);
      for (let k = 0; k < 26; k++) AL.sparks.push([f.x, g + 0.5, f.z, [1, 0.55, 0.15], 0.07, 1]); smoke.push([f.x, g + 0.9, f.z]); names.push('a camp: a van, a tent, a fire');
    },
    mine(s, hd, off, ex) {
      const q = seek(s, hd, off, 9, 9, 30); if (!q) return; const y = pad(q, 8, 8, '#85583f'); put(KIT.headframe(ex.small ? 11 : 15), q, 'cyn-headframe', 5, { y, sink: 0, pad: true, aoH: 12, ry: q.ry + Math.PI / 2 });
      const hq = sub(q, 0, -11); if (ctx.clear(hq.x, hq.z, 5, 1) && free(hq.x, hq.z, 5)) { const hy = pad(hq, 9, 7, '#85583f'); put(KIT.hoistHouse(), hq, 'cyn-hoist', 5, { y: hy, sink: 0, pad: true, aoH: 3 }); ctx.glow(sub(hq, 2, 3.2).x, hy + 2.8, sub(hq, 2, 3.2).z, PAL.sodium, 2.2, -0.9); ctx.pools.push([sub(hq, 0, 5).x, sub(hq, 0, 5).z, 12, 10, 0, 0.36, warm]); }
      const tq = sub(q, 10, 1.5); if (!ex.small && ctx.clear(tq.x, tq.z, 4, 1) && free(tq.x, tq.z, 4)) { const ty = pad(tq, 6, 5, '#85583f'); put(KIT.tipple(), tq, 'cyn-tipple', 4, { y: ty, sink: 0, pad: true, aoH: 6 }); }
      for (let k = 0; k < 3; k++) { const c = sub(q, -6 + k * 3.5, 7.5); if (ctx.clear(c.x, c.z, 1.8, 0.6) && free(c.x, c.z, 1.6)) put(KIT.oreCart(), c, 'cyn-cart', 1.7, { sink: 0.02, aoH: 1 }); }
      const hp = sub(q, -8, 4), hg = ctx.ground(hp.x, hp.z, 5); if (ctx.clear(hp.x, hp.z, 6, 1) && free(hp.x, hp.z, 5)) { Rock.mesa(F, AL.S, { x: hp.x, z: hp.z, y0: hg - 1.5, top: hg + 3.2, rx: 6, rz: 4.4, sides: 12, slope: 1.7, lobe: 0.2, seed: s, tint: 1.5 }); free.take(hp.x, hp.z, 6); } // the tailings
      names.push('the abandoned mine: its headframe, hoist house' + (ex.small ? '' : ', tipple') + ' and ore carts');
    },
    drivein(s, hd, off) {
      const q = seek(s, hd, off, 15, 2.6, 30); if (!q) return; put(KIT.driveInScreen(), q, 'cyn-drive-in', 14, { aoH: 16, sink: 1.6 }); const y = h(q.x, q.z);
      for (let r = 0; r < 4; r++) for (let k = -3; k <= 3; k++) { const p = sub(q, k * 5.2 + (r % 2) * 2.6, 9 + r * 5.5); if (ctx.clear(p.x, p.z, 0.5, 0.4) && free(p.x, p.z, 0.3, 0.1)) S.add(KIT.speakerPost(), p.x, h(p.x, p.z) - 0.05, p.z, q.ry, 1, { aoH: 1 }); }
      const b = sub(q, 0, 33, q.ry + Math.PI); if (ctx.clear(b.x, b.z, 3, 1) && free(b.x, b.z, 3)) { const by = put(KIT.booth(), b, 'cyn-booth', 3, { aoH: 2 }); ctx.glow(sub(q, 0, 31).x, by + 2.2, sub(q, 0, 31).z, [0.8, 0.9, 1], 2.2); }
      car(q, -5.2, 12, q.ry + Math.PI, 0); car(q, 2.6, 17.5, q.ry + Math.PI, 2); car(q, 7.8, 12, q.ry + Math.PI, 1);
      ctx.pools.push([sub(q, 0, 9).x, sub(q, 0, 9).z, 34, 20, q.ry, 0.22, [0.62, 0.7, 1]]); ctx.glow(q.x, y + 10, q.z, [0.3, 0.36, 0.52], 5); names.push('the old drive-in: its screen still glowing, speaker posts, the booth');
    },
    ghost(s, hd, off, ex) {
      let n = 0;
      for (let k = 0; k < ex.n; k++) { const v = [0, 1, 2, 1, 4, 1, 3][k % 7], q = seek(s + (ex.to - s) * (k + 0.5) / ex.n, hd, off + R() * 3, 7.5, 5, 8); if (!q) continue; const y = pad(q, [10, 8, 10, 7, 6][v], [13.5, 12.5, 14.5, 11, 6][v], '#8a5c46'); put(KIT.falseFront(v), q, 'cyn-ghost', 7, { y, sink: 0, pad: true, aoH: 3 }); n++;
        if (v === 0) { const t = sub(q, 6.5, 8); if (ctx.clear(t.x, t.z, 2, 0.6)) put(KIT.trough(), t, 'cyn-trough', 1.8, { ry: q.ry }); const l = sub(q, -3, 7.2); ctx.glow(l.x, y + 2.6, l.z, PAL.sodium, 2, -1.1); ctx.pools.push([l.x, l.z, 10, 10, 0, 0.3, warm]); }
        if (v === 2) { const w = sub(q, -7, 7); if (ctx.clear(w.x, w.z, 2.2, 0.6) && free(w.x, w.z, 2)) put(KIT.wagon(), w, 'cyn-wagon', 2, { ry: q.ry + 0.7 }); } }
      const bh = seek(ex.to + 14, hd, off + 16, 6, 4, 10); if (bh) for (let k = 0; k < 7; k++) { const c = sub(bh, (k % 4) * 2.2 - 3.3, Math.floor(k / 4) * 3 - 1.5); S.add(KIT.cross(), c.x, h(c.x, c.z) - 0.04, c.z, bh.ry + (R() - 0.5) * 0.3, 1, { aoH: 1 }); free.take(c.x, c.z, 1); }
      if (n) names.push('the ghost town: ' + n + ' false fronts, a church, boot hill');
    },
    dishes(s, hd, off, ex) { let n = 0; const ry = 2.2; for (let k = 0; k < ex.n; k++) { const q = seek(s + k * (ex.gap || 0), hd, off + (k % 2) * 34, ex.r * 0.6, 5, 16); if (!q) continue; const y = put(KIT.dish(ex.r), q, 'cyn-dish', ex.r * 0.5, { ry, aoH: ex.r * 2, sink: 0.4 }); free.take(q.x, q.z, ex.r); ctx.glow(q.x, y + ex.r * 2.1, q.z, [1, 0.1, 0.05], 2, 0.5 + k * 0.07); n++; } if (n) names.push(n > 1 ? 'the array of ' + n + ' radio telescopes' : 'the radio telescope'); },
    plane(s, hd, off) { const q = seek(s, hd, off, 10, 3, 24); if (!q) return; const ry = R() * 6.28; put(KIT.plane(), q, 'cyn-plane', 9, { ry, aoH: 2.5, sink: 0.55 }); const w = { x: q.x + Math.cos(ry) * 13 + Math.sin(ry) * 4, z: q.z - Math.sin(ry) * 13 + Math.cos(ry) * 4 }; if (ctx.clear(w.x, w.z, 5, 1) && free(w.x, w.z, 4)) put(KIT.planeWing(), Object.assign({}, q, w), 'cyn-wing', 4.6, { ry: ry + 0.9, aoH: 1, sink: 0.2 }); names.push('the wreck of an old airliner'); },
    natarch(s, hd, off) { const q = seek(s, hd, off, 10, 14, 24); if (!q) return; const g = ctx.ground(q.x, q.z, 10) - 1.5; Rock.arch(F, { x: q.x, y: g, z: q.z, rot: q.psi + 0.3, span: 8, rise: 14, thick: 4.6, deep: 5, seed: s }); free.take(q.x, q.z, 11); ctx.placed.push({ x: q.x, z: q.z, r: 9, y0: g, what: 'cyn-arch', skip: true }); names.push('the natural arch'); },
    // telephone poles along a stretch, their wires sagging between them
    poles(s, hd, off, ex) { let prev = null; for (let ss = s; ss < ex.to; ss += 38) { const q = spot(ctx, ss, hd, off); if (!ctx.clear(q.x, q.z, 0.5, 2) || !free(q.x, q.z, 0.5)) { prev = null; continue; } const y = put(KIT.telePole(8.5), q, 'cyn-pole', 0.4, { ry: q.psi, sink: 0.4, aoH: 8 }), cs = Math.cos(q.psi), sn = Math.sin(q.psi), top = [-1, 0, 1].map((o) => [q.x + cs * o, y + 8, q.z - sn * o]); if (prev) top.forEach((p, k) => cables.push([prev[k][0], prev[k][1], prev[k][2], p[0], p[1], p[2], 1])); prev = top; } },
    // a power line striding across the country (and over the road): n towers on a straight line through the road at s
    pylons(s, hd, ang, ex) {
      const i = AL.idx(s), a = T.psi[i] + Math.PI / 2 + ang, dx = Math.sin(a), dz = Math.cos(a), ry = a, H = 30, span = 118; let prev = null, n = 0;
      for (let k = 0; k < ex.n; k++) { let q = null; for (const nudge of [0, 22, -22, 44, -44]) { const d = (k - (ex.n - 1) / 2) * span + span / 2 + nudge, x = T.x[i] + dx * d, z = T.z[i] + dz * d; if (ctx.clear(x, z, 4, 16) && free(x, z, 4) && flat(x, z, 4) < 9) { q = { x, z, ry, psi: 0, i }; break; } } if (!q) continue;
        const y = put(KIT.pylon(H), q, 'cyn-pylon', 3.6, { ry, aoH: 26, sink: 0.6 }), cs = Math.cos(ry), sn = Math.sin(ry), tips = [[-7.1, H - 7.7], [7.1, H - 7.7], [-5.1, H - 3.2], [5.1, H - 3.2], [-5.6, H - 12.2], [5.6, H - 12.2]].map(([o, up]) => [q.x + cs * o, y + up, q.z - sn * o]);
        ctx.glow(q.x, y + H + 0.6, q.z, [1, 0.1, 0.05], 1.8, 0.6); if (prev) tips.forEach((p, t) => cables.push([prev[t][0], prev[t][1], prev[t][2], p[0], p[1], p[2], 6.5])); prev = tips; n++; }
      if (n > 1) names.push('the power line striding over the desert: ' + n + ' towers');
    },
    // the road's own life: warning signs by pictogram, route markers, a mailbox row, cattle skulls are the flora's
    life() {
      const signs = { posts: [], faces: [] };
      for (const zn of T.zones) { if (zn.peak < 1 / 40 || R() < 0.3) continue; D.roadSign(ctx, zn.s0 - 45, R() < 0.5 ? 1 : -1, zn.hairpin ? 2 : zn.side > 0 ? 0 : 1, signs) || D.roadSign(ctx, zn.s0 - 52, 1, zn.hairpin ? 2 : zn.side > 0 ? 0 : 1, signs); }
      for (let s = 60; s < T.length; s += 210 + R() * 90) { const i = AL.idx(s + 30); if (Math.max(AL.cutH[0][i], AL.cutH[1][i]) > 4) D.roadSign(ctx, s, R() < 0.5 ? 1 : -1, 4, signs); }
      { let k = signs.posts.length - 1; for (let i = ctx.placed.length - 1; i >= 0 && k >= 0; i--) { const Q = ctx.placed[i]; if (Q.what !== 'road sign') continue; const d = Q.y0 - (ctx.ground(Q.x, Q.z, Q.r) - 0.02); if (d > 0) { Q.y0 -= d; signs.posts[k][5] -= d; signs.faces[k][1] -= d; } k--; } } // (a sign's foot on the lowest ground under it)
      D.place(ctx, 'sign-posts', P.signPost(), signs.posts, { audit: false, aoH: 2.4 }); D.signFaces(ctx, signs.faces);
      for (let s = 130; s < T.length; s += 260 + R() * 120) { const q = spot(ctx, s, R() < 0.5 ? 1 : -1, 2.2); if (ctx.clear(q.x, q.z, 0.4, 0.5) && free(q.x, q.z, 0.4)) { S.add(KIT.routeMarker(), q.x, h(q.x, q.z) - 0.05, q.z, q.psi + Math.PI, 1, { aoH: 1.5 }); free.take(q.x, q.z, 0.5); } }
      for (let k = 0; k < 2; k++) { const q = seek(R() * T.length, R() < 0.5 ? 1 : -1, 2.6, 1.4, 3, 6); if (q && AL.biome[q.i] !== BIOME.slot) put(KIT.mailboxes(), q, 'cyn-mailboxes', 1.3, { sink: 0.03 }); }
    },
  };
  for (const [kind, s, hd, off, ex = {}] of MARKS[ctx.course.id] || []) if (KD[kind]) KD[kind](s, hd, off, ex);
  // the railroad (canyonland.js plans the line and cuts its gulch): track on a low fill, a trestle where the land
  // falls away under it, a portal where it runs into a wall; a freight train along it
  if (AL.rail) {
    const RL = AL.rail, ry = Math.atan2(-RL.uz, RL.ux), ends = [], SP = 13; let bents = 0;
    for (const dir of [1, -1]) { let end = 0; for (let k = dir > 0 ? 0 : 1; k < 46; k++) { const d = dir * k * SP, x = RL.mx + RL.ux * d, z = RL.mz + RL.uz * d, g = h(x, z), { x0, z0, ext } = ctx.terrainBox;
        if (x < x0 + 30 || z < z0 + 30 || x > x0 + ext - 30 || z > z0 + ext - 30) { end = d; break; }
        if (g > RL.deck + 2.6) { S.add(KIT.railPortal(), x - RL.ux * dir * 2, RL.deck - 0.4, z - RL.uz * dir * 2, Math.atan2(-RL.ux * dir, -RL.uz * dir), 1, { aoH: 6 }); end = d; break; }
        S.add(KIT.track(SP), x, RL.deck, z, ry, 1, { aoH: -1 }); free.take(x, z, 7); end = d;
        const jx = x + RL.ux * SP / 2, jz = z + RL.uz * SP / 2, drop = RL.deck - h(jx, jz);
        if (drop > 1.7) { S.add(KIT.bent(drop), jx, RL.deck, jz, ry, 1, { aoH: -1 }); bents++; }
        else { const gg = new THREE.BoxGeometry(SP, 3, 5).toNonIndexed(), c = C('#5a4a44'); gg.translate(0, -1.9, 0); gg.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: gg.attributes.position.count * 3 }, (_, q) => [c.r, c.g, c.b][q % 3]), 3)); gg.deleteAttribute('uv'); S.add(gg, x, RL.deck, z, ry, 1, { aoH: -1 }); } }
      ends.push(end); }
    const a = ends[1] - 20, b = ends[0] + 20, len = b - a + 150, st = new Stamp(ctx); st.add(KIT.freight(), 0, 0, 0, 0, 1, { aoH: 1.5, lamp: 0, tint: 1.25 });
    const im = new THREE.InstancedMesh(st.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }), 1), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(RL.ux, RL.uz), 0)), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1);
    const pose = (t) => { const d = a + ((t * 13 + 60) % len); p4.set(RL.mx + RL.ux * d, RL.deck + 0.3, RL.mz + RL.uz * d); m4.compose(p4, q4, s4); im.setMatrixAt(0, m4); im.instanceMatrix.needsUpdate = true; };
    pose(0); ctx.onFrame.push(pose); im.name = 'cyn-train'; im.frustumCulled = false; D.add(ctx, im, 'kit', { reflect: false });
    names.push('the railroad' + (bents ? ' and its trestle (' + bents + ' bents)' : '') + ', a freight train on it');
  }
  // what moves on its own axle
  if (pumps.length) { D.movers(ctx, 'windpumps', P.windpump(), pumps, (t, k) => [0, 0, -t * (1.6 + k * 0.4)], { aoH: 6 }); names.push('wind pumps turning'); }
  if (jacks.length) { D.movers(ctx, 'pumpjacks', P.pumpjack(), jacks, (t, k) => [Math.sin(t * (0.9 + k * 0.13) + k * 1.7) * 0.32, 0, 0], { aoH: 3 }); names.push('pumpjacks nodding'); }
  // what was stamped, the neon, the wires, the light in the dusty air, the smoke
  { const m = S.mesh('cyn-marks'); if (m) D.add(ctx, m, 'kit', { reflect: true }); }
  if (neon.length) K.signs(ctx, neon, { name: 'cyn-neon', breathe: true });
  if (cables.length) D.cables(ctx, cables, { name: 'cyn-cables', width: 0.04, color: '#2a2028', seg: 14 }); // (thin and not black: a far wire is a faint steady line; at 7 cm and black they were a twelfth of the frame's flicker)
  if (cones.length && ctx.tier >= 1) D.cones(ctx, cones, { name: 'cyn-cones', k: 0.13 });
  if (smoke.length) D.plumes(ctx, smoke, { per: hi ? 10 : 6, height: 11, speed: 0.07, size: [1.2, 5.5], wind: [0.9, 0, 0.3], tint: [0.8, 0.74, 0.72], alpha: 0.22, name: 'camp-smoke' });
  return names;
}
