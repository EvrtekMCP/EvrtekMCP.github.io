// DEGEN DRIFT: what stands on the caldera once (ruling 61): each course's landmarks, placed along its lap where a
// driver sees them. As the canyon's (canyonmarks.js): every static piece is stamped into ONE mesh with its light baked,
// nothing stands on the road (every piece asks ctx.clear first), everything is recorded in ctx.placed for the audit,
// and a piece that wants level ground stands on a graded pad sunk into the land.
//   CINDER COAST    the village the flow took (its church tower standing in the black rock, houses, the old road
//                   running in under the flow's front), the lookout over the lava's ocean entry, a survey camp
//   OBSIDIAN STEPS  the observatory on the top, the steam plant on the way down (its halls, cooling towers, wells
//                   and the pipeline beside the road), a deck at the beach
//   THE FURNACE     the sulphur men's pit (the pipes the sulphur drips from, baskets, blocks, the turquoise acid pool,
//                   the blue fire is the air's), a lava watch camp, a monitoring station
//   RIM OF FIRE     the scientists' camp on the rim (tents, the van, the flood tower, the winch over the edge), gas
//                   sensors round the rim, a viewing deck at the edge
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import * as KIT from './calderakit.js?v=1.2.8';
import * as AK from './alpinekit.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as P from './props.js?v=1.2.8';
import { spotOf } from './calderaland.js?v=1.2.8';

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

// each course's landmarks: [kind, s (metres round the lap), hand ('in' toward the lap's middle, 'out', or +1 / -1),
// off (metres out from the wall), extra]
export const MARKS = {
  'cinder-coast': [['village', 330, 'in', 22, { flow: 0 }], ['lookout', 655, 'out', 9], ['survey', 1010, 'out', 12], ['monitor', 1230, 'out', 34], ['monitor', 1880, 'in', 30], ['life', 0, 0, 0]],
  'obsidian-steps': [['observatory', 1100, 'out', 20], ['monitor', 1190, 'in', 12], ['plant', 1470, 'out', 34], ['pipeline', 1290, 'out', 7, { to: 1680 }], ['lookout', 150, 'out', 9, { small: true }], ['life', 0, 0, 0]],
  'the-furnace': [['sulphur', 1430, 'in', 15], ['acid', 0, 0, 0], ['survey', 960, 'out', 14, { watch: true }], ['monitor', 330, 'in', 22], ['monitor', 1780, 'out', 30], ['life', 0, 0, 0]],
  'rim-of-fire': [['rimcamp', 760, 'in', 5], ['gas', 300, 'in', 4], ['gas', 1080, 'in', 4], ['gas', 560, 'in', 4], ['deck', 120, 'in', 3], ['monitor', 1250, 'out', 22], ['life', 0, 0, 0]],
};
const sub = (q, lx, lz, ry = q.ry) => { const cs = Math.cos(q.ry), sn = Math.sin(q.ry); return { x: q.x + lx * cs + lz * sn, z: q.z - lx * sn + lz * cs, ry, psi: q.psi, i: q.i, sg: q.sg }; };

// where the marks' lamps stand, before the land exists (the world bakes them into the road and the land)
export function lamps(ctx) {
  const T = ctx.track, warm = [1, 0.72, 0.42], cool = [0.85, 0.92, 1], out = [];
  for (const [kind, s, hd, off] of MARKS[ctx.course.id] || []) {
    if (kind === 'life' || kind === 'acid' || kind === 'pipeline') continue;
    const q = spotOf(ctx, s, hd, off), y = T.y[q.i], at = (lx, lz, up, c, k, r) => { const p = sub(q, lx, lz); out.push([p.x, y + up, p.z, c, k, r]); };
    if (kind === 'observatory') { at(10, 3, 3, warm, 0.9, 14); at(15, 3, 3, warm, 0.7, 10); }
    if (kind === 'plant') { at(0, 8, 8, cool, 1.2, 26); at(-14, 0, 9, cool, 1, 22); }
    if (kind === 'survey' || kind === 'rimcamp') at(0, 0, 6, [1, 0.9, 0.75], 1, 22);
    if (kind === 'lookout') at(0, 0, 5, warm, 0.8, 14);
    if (kind === 'sulphur') at(0, -2, 1.5, [0.3, 0.5, 1], 0.6, 10);
  }
  for (const L of out) ctx.lamps.push({ x: L[0], y: L[1], z: L[2], r: L[3][0], g: L[3][1], b: L[3][2], i: L[4], range: L[5] });
}

export function build(ctx, { free }) {
  const T = ctx.track, AL = ctx.cal, R = ctx.R2, h = ctx.hAt, S = new Stamp(ctx), names = [], smoke = [], cones = [], cables = AL.cables, sea = AL.sea;
  const C = (hex) => new THREE.Color(hex), warm = [1, 0.72, 0.42];
  const flat = (x, z, r) => Math.abs(h(x + r, z) - h(x - r, z)) + Math.abs(h(x, z + r) - h(x, z - r));
  // a spot is good when it is clear of the road, level enough, above the water and unoccupied; a mark tries its own place first, then near it
  const seek = (s, hd, off, r, maxSlope = 3, tries = 16) => { for (let t = 0; t < tries; t++) { const q = spotOf(ctx, s + (t ? (R() - 0.5) * 30 * Math.ceil(t / 4) : 0), hd, off + (t ? R() * 6 * Math.ceil(t / 5) : 0)); if (ctx.clear(q.x, q.z, r, 1.5) && free(q.x, q.z, r) && flat(q.x, q.z, r) < maxSlope * r / 3 && ctx.edge(q.x, q.z) > r + 1.5 && h(q.x, q.z) > sea + 1.2) { q.moved = t; return q; } } return null; };
  const put = (geo, q, name, r, o = {}) => { const y = (o.y ?? ctx.ground(q.x, q.z, r)) - (o.sink ?? 0.15); S.add(geo, q.x, y, q.z, o.ry ?? q.ry, o.s || 1, o); free.take(q.x, q.z, r); ctx.placed.push({ x: q.x, z: q.z, r, y0: o.pad ? ctx.ground(q.x, q.z, r) - 0.5 : y, what: name, hangs: o.y !== undefined && !o.pad }); return y; };
  // a graded pad w x d under a piece (its top at the highest ground under it, its sides sunk into the land): returns its top
  const pad = (q, w, d, hex = '#4a4446') => { let y = -1e9, lo = 1e9; for (const [lx, lz] of [[0, 0], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], [0, 0.5], [0, -0.5], [0.5, 0], [-0.5, 0]]) { const p = sub(q, lx * w, lz * d), g = h(p.x, p.z); y = Math.max(y, g); lo = Math.min(lo, g); } y += 0.16; const dep = y - lo + 1.2, g = new THREE.BoxGeometry(w, dep, d), c = C(hex), fill = C('#2e2628');
    // its sides are a fill slope of cinders, not a wall: the foot spread out (as far as the pad's own clearance allows), the slope the land's colour
    const sp = Math.min(dep * 0.9, 4.5, 0.25 * Math.min(w, d) + 1), ps = g.attributes.position; for (let k = 0; k < ps.count; k++) if (ps.getY(k) < 0) { ps.setX(k, ps.getX(k) + Math.sign(ps.getX(k)) * sp); ps.setZ(k, ps.getZ(k) + Math.sign(ps.getZ(k)) * sp); }
    g.translate(0, -dep / 2, 0); const ng = g.toNonIndexed(); ng.computeVertexNormals(); const n = ng.attributes.position.count, nn = ng.attributes.normal, cc = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const t = nn.getY(k) > 0.9 ? c : fill; cc[k * 3] = t.r; cc[k * 3 + 1] = t.g; cc[k * 3 + 2] = t.b; }
    ng.setAttribute('color', new THREE.BufferAttribute(cc, 3)); ng.deleteAttribute('uv'); S.add(ng, q.x, y, q.z, q.ry, 1, { aoH: -1 }); return y; };
  const cone = (q, lx, y, lz, r, c = [1, 0.9, 0.75]) => { const p = sub(q, lx, lz); cones.push([p.x, y, p.z, r, y - h(p.x, p.z), c]); };
  const car = (q, lx, lz, ry, v) => { const p = sub(q, lx, lz, ry); if (ctx.clear(p.x, p.z, 2.4, 0.6) && free(p.x, p.z, 2)) put(P.parkedCar(v), p, 'cal-car', 2.4, { ry, aoH: 1.2, sink: 0.03 }); };
  const facing = (x, z) => { const nr = ctx.nearRoad(x, z, 3); if (!nr) return 0; return Math.atan2(T.x[nr.i] - x, T.z[nr.i] - z); }; // (a kit piece faces +z: turned to face the road)
  const at = (x, z, extra = {}) => Object.assign({ x, z, ry: facing(x, z), psi: 0, i: 0, sg: 1 }, extra);
  const KD = {
    // the village the flow took: the church standing in the flow's black rock, houses round its edges, the old road
    // running in under the front
    village(s, hd, off, ex) {
      const FL = AL.flows[ex.flow]; let c = null, cs = null;
      if (FL) for (const sg of FL.segs) { const mx = (sg.ax + sg.bx) / 2, mz = (sg.az + sg.bz) / 2, e = ctx.edge(mx, mz); if (e > 26 && e < 80 && ctx.clear(mx, mz, 13, 3) && free(mx, mz, 12)) { c = at(mx, mz); cs = sg; break; } }
      if (!c) { c = seek(s, hd, off + 8, 12, 6, 24); if (!c) return; c.ry = facing(c.x, c.z); }
      put(KIT.church(), c, 'cal-church', 12, { sink: cs ? 2.6 : 0.5, aoH: 6 });
      ctx.glow(c.x, ctx.ground(c.x, c.z, 2) + 17.2, c.z, [1, 0.55, 0.25], 1.4, -0.9);
      let n = 0;
      if (FL) for (const sg of FL.segs) {
        if (n >= 6) break; const ux = sg.bx - sg.ax, uz = sg.bz - sg.az, ul = Math.hypot(ux, uz) || 1, mx = (sg.ax + sg.bx) / 2, mz = (sg.az + sg.bz) / 2;
        if (Math.hypot(mx - c.x, mz - c.z) > 110 || R() < 0.45) continue;
        for (const side of [1, -1]) {
          const v = R() < 0.35 ? 1 : R() < 0.6 ? 0 : 2, off2 = v === 1 ? sg.w * 0.4 * side : sg.w * (0.95 + R() * 0.25) * side, x = mx - uz / ul * off2, z = mz + ux / ul * off2;
          if (!ctx.clear(x, z, 6.5, 2) || !free(x, z, 6) || h(x, z) < sea + 1.5) continue;
          put(KIT.ruin(v), at(x, z, { ry: facing(x, z) + (R() - 0.5) * 0.6 }), 'cal-ruin', 6, { sink: v === 1 ? 0.6 : v === 0 ? 0.9 : 0.6, aoH: 2 }); n++;
        }
      }
      // the old road: a remnant leaving the village straight into the flow's front
      if (cs) { const ux = cs.bx - cs.ax, uz = cs.bz - cs.az, ul = Math.hypot(ux, uz) || 1, nx = -uz / ul, nz = ux / ul;
        for (const side of [1, -1]) { const L = 26, d = cs.w * 0.95 + L / 2 - 5, x = (cs.ax + cs.bx) / 2 + nx * d * side, z = (cs.az + cs.bz) / 2 + nz * d * side; if (!ctx.clear(x, z, L / 2 + 1, 2) || !free(x, z, 8)) continue; const q = at(x, z, { ry: Math.atan2(nx * side, nz * side) }); const y = Math.min(h(x, z), h(x - nx * side * 10, z - nz * side * 10)); put(KIT.roadSlab(L), q, 'cal-old-road', 8, { y: y + 0.1, sink: 0, aoH: -1, ry: q.ry }); names.push('the old road running in under the flow'); break; } }
      names.push('the village the flow took: the church tower standing in the rock' + (n ? ', ' + n + ' houses' : ''));
    },
    // a car park on the cliff over the sea, a deck at its edge, a lamp
    lookout(s, hd, off, ex) {
      const q = seek(s, hd, off, ex.small ? 6 : 10, 3, 24); if (!q) return; const y = pad(q, ex.small ? 12 : 22, ex.small ? 8 : 14, '#3a3638');
      const dk = sub(q, 0, -(ex.small ? 4.5 : 8.5)); if (ctx.clear(dk.x, dk.z, 4, 1)) S.add(KIT.deck(), dk.x, y - 0.8, dk.z, q.ry + Math.PI, 1, { aoH: 2 });
      free.take(q.x, q.z, ex.small ? 7 : 12); ctx.placed.push({ x: q.x, z: q.z, r: ex.small ? 6 : 10, y0: ctx.ground(q.x, q.z, 6) - 0.5, what: 'cal-lookout' });
      if (!ex.small) { car(q, -6, 1.5, q.ry + Math.PI / 2, 1); car(q, 3, 2, q.ry + Math.PI / 2 + 0.1, 2); const lp = sub(q, 8, 3); S.add(P.lightPost(), lp.x, y, lp.z, q.ry, 1, { aoH: 4 }); ctx.glow(lp.x, y + 5.2, lp.z, warm, 2.6); ctx.pools.push([q.x, q.z, 22, 14, q.ry, 0.4, warm]); }
      names.push(ex.small ? 'a deck over the beach' : 'the lookout over the lava pouring into the sea');
    },
    // the scientists' camp (or the lava watchers'): the flood tower, a van, two tents, a tripod camera on the flow
    survey(s, hd, off, ex) {
      const q = seek(s, hd, off, 8, 3, 30); if (!q) return; const g = ctx.ground(q.x, q.z, 7);
      put(P.lightTower(), sub(q, 4.5, 0), 'cal-light-tower', 2.2, { aoH: 4 }); cone(q, 4.5, g + 6.4, 0, 9, [1, 0.92, 0.8]); ctx.glow(sub(q, 4.5, 0).x, g + 6.6, sub(q, 4.5, 0).z, [1, 0.9, 0.75], 3.4);
      put(AK.van(ex.watch ? 2 : 0), sub(q, -3.5, -1), 'cal-van', 2.6, { ry: q.psi + 0.2, aoH: 1.4 }); put(AK.tent(), sub(q, -1, 4.6), 'cal-tent', 1.8, { ry: q.ry + 0.4 }); if (!ex.watch) put(AK.tent(), sub(q, 2.6, 5), 'cal-tent', 1.8, { ry: q.ry - 0.3 });
      for (const [lx, lz] of [[1.4, -3.4], [2.2, -3.0]]) { const p = sub(q, lx, lz); if (free(p.x, p.z, 0.6)) put(P.drum(), p, 'cal-drum', 0.6, { aoH: 0.9 }); }
      const tp = sub(q, 6, -5); if (ctx.clear(tp.x, tp.z, 1.2, 0.5) && free(tp.x, tp.z, 1)) put(KIT.gasMast(), tp, 'cal-post', 1.1, { aoH: 2 });
      ctx.pools.push([q.x, q.z, 18, 18, 0, 0.5, [1, 0.9, 0.75]]); names.push(ex.watch ? 'the lava watchers\' camp' : 'a survey camp under its flood light');
    },
    monitor(s, hd, off) { const q = seek(s, hd, off, 3.4, 4, 20); if (!q) return; put(KIT.monitor(), q, 'cal-monitor', 3.4, { aoH: 1.4 }); if (!names.includes('monitoring stations')) names.push('monitoring stations'); },
    gas(s, hd, off) { const q = seek(s, hd, off, 1.2, 6, 20); if (!q) return; const y = put(KIT.gasMast(), q, 'cal-post', 1.1, { aoH: 2 }); ctx.glow(q.x, y + 4.6, q.z, [1, 0.12, 0.05], 0.9, 0.6 + R() * 0.2); if (!names.includes('gas sensors round the rim')) names.push('gas sensors round the rim'); },
    deck(s, hd, off) { const q = seek(s, hd, off, 5, 6, 24); if (!q) return; const y = pad(q, 10, 6, '#3a3638'); S.add(KIT.deck(10, 6), q.x, y - 0.8, q.z, q.ry + Math.PI, 1, { aoH: 2 }); free.take(q.x, q.z, 6); ctx.placed.push({ x: q.x, z: q.z, r: 5, y0: ctx.ground(q.x, q.z, 5) - 0.5, what: 'cal-deck' }); names.push('a viewing deck at the crater\'s edge'); },
    observatory(s, hd, off) {
      const q = seek(s, hd, off, 14, 4, 30); if (!q) return; const y = pad(q, 34, 18, '#4a4648'); put(KIT.observatory(), q, 'cal-observatory', 14, { y, sink: 0, pad: true, aoH: 5, lamp: 0.8 });
      const b = sub(q, 17.5, -6); ctx.glow(b.x, y + 16.2, b.z, [1, 0.1, 0.05], 1.8, 0.7); const d = sub(q, 0, 4.3); ctx.glow(d.x, y + 6.4, d.z, [1, 0.4, 0.25], 1.6, -1.2);
      ctx.pools.push([sub(q, 10, 4).x, sub(q, 10, 4).z, 20, 10, q.ry, 0.4, warm]); car(q, 8, 7, q.ry + Math.PI / 2, 0);
      names.push('the observatory on the top, its dome open');
    },
    plant(s, hd, off) {
      const q = seek(s, hd, off, 22, 4, 30); if (!q) return; const y = pad(q, 60, 36, '#4a4648');
      put(KIT.turbineHall(), q, 'cal-plant', 16, { y, sink: 0, pad: true, aoH: 6, lamp: 0.9 });
      for (const [lx, lz] of [[-22, -6], [-22, 12]]) { const p = sub(q, lx, lz); S.add(KIT.coolingTower(22, 8.5), p.x, y - 0.3, p.z, q.ry, 1, { aoH: 12 }); AL.steam.push([p.x, y + 21, p.z, 3]); ctx.placed.push({ x: p.x, z: p.z, r: 8.5, y0: y - 0.3, what: 'cal-cooling-tower', skip: true }); }
      { const p = sub(q, 18, 8); S.add(KIT.separator(), p.x, y, p.z, q.ry, 1, { aoH: 4 }); }
      const st = sub(q, 10, -4); ctx.glow(st.x, y + 18.4, st.z, [1, 0.1, 0.05], 1.6, 0.66);
      for (let k = 0; k < 3; k++) { const w = sub(q, 32 + k * 14, -10 + k * 9); if (!ctx.clear(w.x, w.z, 7, 2) || !free(w.x, w.z, 6)) continue; const wy = pad(w, 12, 8, '#4a4648'); put(KIT.wellhead(), w, 'cal-well', 6, { y: wy, sink: 0, pad: true, aoH: 3 }); const sp = sub(w, 6, 0); AL.steam.push([sp.x, wy + 4.6, sp.z, 1.6]); }
      ctx.pools.push([sub(q, 0, 8).x, sub(q, 0, 8).z, 46, 22, q.ry, 0.55, [0.85, 0.92, 1]]);
      cone(q, -7, y + 5.4, 6.4, 6, [0.85, 0.92, 1]); cone(q, 7, y + 5.4, 6.4, 6, [0.85, 0.92, 1]);
      names.push('the steam plant: its hall, two cooling towers, the wells');
    },
    // the pipeline beside the road, on its saddles, a loop where it must grow with the heat
    pipeline(s, hd, off, ex) {
      let n = 0; const G = KIT.pipe(12), Lp = KIT.pipeLoop();
      // each 12 m run laid along the chord from its spot to the next (so the runs meet end to end), none where the road
      // bends so hard that the runs would cross or gape (there the pipe goes underground, as real ones do at a road)
      let pa = null;
      for (let ss = s, k = 0; ss < ex.to; ss += 12, k++) {
        const q = spotOf(ctx, ss, hd, off), q2 = spotOf(ctx, ss + 12, hd, off), dx = q2.x - q.x, dz = q2.z - q.z, L = Math.hypot(dx, dz), a = Math.atan2(dx, dz), turn = pa === null ? 0 : Math.abs(Math.atan2(Math.sin(a - pa), Math.cos(a - pa))); pa = a;
        const m = { x: (q.x + q2.x) / 2, z: (q.z + q2.z) / 2 };
        if (L < 10.8 || L > 13.2 || turn > 0.28 || !ctx.clear(m.x, m.z, 1.5, 0.8) || !ctx.clear(q.x, q.z, 1.5, 0.8) || !ctx.clear(q2.x, q2.z, 1.5, 0.8) || !free(m.x, m.z, 1.2, 0.1)) continue;
        const y = Math.min(ctx.ground(q.x, q.z, 1), ctx.ground(m.x, m.z, 1), ctx.ground(q2.x, q2.z, 1)) - 0.1; S.add(k % 9 === 4 ? Lp : G, m.x, y, m.z, a + Math.PI / 2, 1, { aoH: 2 }); ctx.placed.push({ x: m.x, z: m.z, r: 1.2, y0: y, what: 'cal-pipe', skip: true }); n++;
      }
      if (n) names.push('the steam pipeline beside the road');
    },
    // the sulphur men: their pipes over the vent (the sulphur dripping red into yellow), baskets, blocks, a hut
    sulphur(s, hd, off) {
      const q = seek(s, hd, off, 6, 5, 30); if (!q) return; const y = put(KIT.sulphurPipes(5), q, 'cal-sulphur-pipes', 4, { aoH: 2, sink: 0.3 });
      for (let k = 0; k < 4; k++) { const p = sub(q, -6 + k * 2.4, 4 + (k % 2) * 1.6); if (ctx.clear(p.x, p.z, 1, 0.5) && free(p.x, p.z, 0.9)) put(KIT.baskets(), Object.assign(p, { ry: q.ry + R() }), 'cal-basket', 0.9, { aoH: 0.6, sink: 0.05 }); }
      for (const [lx, lz] of [[5, 3], [7, 5.5]]) { const p = sub(q, lx, lz); if (ctx.clear(p.x, p.z, 1.6, 0.5) && free(p.x, p.z, 1.4)) put(KIT.blocks(), p, 'cal-sulphur', 1.4, { aoH: 0.8, sink: 0.05 }); }
      const hp = sub(q, -9, -4); if (ctx.clear(hp.x, hp.z, 3, 1) && free(hp.x, hp.z, 2.8)) put(KIT.ruin(2), hp, 'cal-hut', 2.8, { aoH: 2, sink: 0.2 });
      for (let k = 0; k < 5; k++) { const p = sub(q, (k - 2) * 0.9, 1.5); AL.blue = AL.blue || []; AL.blue.push([p.x, y + 0.5, p.z]); }
      AL.steam.push([sub(q, 0, -3.5).x, y + 2.4, sub(q, 0, -3.5).z, 1.4]);
      ctx.glow(q.x, y + 1.4, q.z, [0.3, 0.5, 1.3], 4.8); // (round 2: the blue fire's light over the pit, so it reads from the road at night)
      names.push('the sulphur men\'s pit: their pipes, baskets and blocks, the blue fire');
    },
    // the acid lake in the sulphur ground: turquoise, steaming (the land made its basin: calderaland.js pools)
    acid() {
      for (const Pl of AL.pools || []) {
        const g = new THREE.CircleGeometry(Pl.r + 2, 40); g.rotateX(-Math.PI / 2); g.translate(Pl.x, Pl.y + 0.15, Pl.z);
        const m = new THREE.Mesh(g, acidMaterial(ctx)); m.name = 'cal-acid'; D.add(ctx, m, 'kit'); ctx.placed.push({ x: Pl.x, z: Pl.z, r: Pl.r, y0: Pl.y, what: 'cal-acid', skip: true });
        for (let k = 0; k < 5; k++) { const a = k * 1.26; AL.steam.push([Pl.x + Math.cos(a) * Pl.r * 0.5, Pl.y + 0.6, Pl.z + Math.sin(a) * Pl.r * 0.5, 1.2]); }
        names.push('the turquoise acid lake, steaming');
      }
    },
    // the camp on the rim: a flood tower, the van, tents, the generator, a winch on its tripod over the edge
    rimcamp(s, hd, off) {
      const q = seek(s, hd, off, 7, 4, 30); if (!q) return; const g = ctx.ground(q.x, q.z, 6);
      put(P.lightTower(), sub(q, 0, 0), 'cal-light-tower', 2.2, { aoH: 4 }); cone(q, 0, g + 6.4, 0, 10, [1, 0.92, 0.8]); ctx.glow(q.x, g + 6.6, q.z, [1, 0.9, 0.75], 3.4);
      for (const [lx, lz, v] of [[-5, -2, 0], [5.5, -1.5, 1]]) { const p = sub(q, lx, lz); if (ctx.clear(p.x, p.z, 1.8, 0.5) && free(p.x, p.z, 1.6)) put(AK.tent(), p, 'cal-tent', 1.8, { ry: q.ry + v }); }
      const vq = sub(q, -9, 2); if (ctx.clear(vq.x, vq.z, 2.6, 0.5) && free(vq.x, vq.z, 2.4)) put(AK.van(1), vq, 'cal-van', 2.6, { ry: q.psi, aoH: 1.4 });
      for (const [lx, lz] of [[3, 3.5], [4.2, 3.2]]) { const p = sub(q, lx, lz); if (free(p.x, p.z, 0.6)) put(P.drum(), p, 'cal-drum', 0.6, { aoH: 0.9 }); }
      // the winch: its tripod at the very edge, the cable down toward the lake
      if (AL.lake) { const Lk = AL.lake, a = Math.atan2(q.z - Lk.z, q.x - Lk.x); let w = null; for (let d = Lk.r + 4; d > Lk.r - 20; d -= 1) { const x = Lk.x + Math.cos(a) * d, z = Lk.z + Math.sin(a) * d; if (h(x, z) < ctx.bbox.minY - 4) { w = { x: Lk.x + Math.cos(a) * (d + 2.5), z: Lk.z + Math.sin(a) * (d + 2.5) }; break; } }
        if (w && ctx.clear(w.x, w.z, 1.4, 0.4) && free(w.x, w.z, 1.2)) { const wy = put(KIT.gasMast(), at(w.x, w.z), 'cal-post', 1.2, { aoH: 2 }); cables.push([w.x, wy + 2.6, w.z, Lk.x + Math.cos(a) * (Lk.r - 30), Lk.y + 6, Lk.z + Math.sin(a) * (Lk.r - 30), 2]); } }
      ctx.pools.push([q.x, q.z, 20, 20, 0, 0.5, [1, 0.9, 0.75]]); names.push('the scientists\' camp on the rim, a winch over the edge');
    },
    // the road's own life: warning signs at the bends and over the cuts, drums and barriers where a flow came near
    life() {
      const signs = { posts: [], faces: [] };
      for (const zn of T.zones) { if (zn.peak < 1 / 40 || R() < 0.35) continue; D.roadSign(ctx, zn.s0 - 40, R() < 0.5 ? 1 : -1, zn.hairpin ? 2 : zn.side > 0 ? 0 : 1, signs) || D.roadSign(ctx, zn.s0 - 48, 1, zn.hairpin ? 2 : zn.side > 0 ? 0 : 1, signs); }
      for (let s = 60; s < T.length; s += 240 + R() * 90) { const i = AL.idx(s + 30); if (AL.cutH && Math.max(AL.cutH[0][i], AL.cutH[1][i]) > 4) D.roadSign(ctx, s, R() < 0.5 ? 1 : -1, 4, signs); }
      { let k = signs.posts.length - 1; for (let i = ctx.placed.length - 1; i >= 0 && k >= 0; i--) { const Q = ctx.placed[i]; if (Q.what !== 'road sign') continue; const d = Q.y0 - (ctx.ground(Q.x, Q.z, Q.r) - 0.02); if (d > 0) { Q.y0 -= d; signs.posts[k][5] -= d; signs.faces[k][1] -= d; } k--; } } // (a sign's foot on the lowest ground under it)
      D.place(ctx, 'sign-posts', P.signPost(), signs.posts, { audit: false, aoH: 2.4 }); D.signFaces(ctx, signs.faces);
      const drums = [], bars = [];
      for (const FL of AL.flows) for (const sg of FL.segs) { if (!(sg.hot > 0) && FL.hot <= 0) continue; const e = ctx.edge(sg.ax, sg.az); if (e > 40 || R() < 0.5) continue; const nr = ctx.nearRoad(sg.ax, sg.az, 3); if (!nr) continue; const sd = (sg.ax - T.x[nr.i]) * T.tz[nr.i] - (sg.az - T.z[nr.i]) * T.tx[nr.i] >= 0 ? 1 : -1; for (let k = 0; k < 3; k++) { const p = T.point(nr.i * T.step + (k - 1) * 3, sd * (T.half[nr.i] + 1.6 + R())); if (ctx.clear(p[0], p[2], 0.8, 0.5) && free(p[0], p[2], 0.8)) { free.take(p[0], p[2], 0.8); (k % 2 ? drums : bars).push([p[0], p[2], T.psi[nr.i] + (R() - 0.5) * 0.4, 1, null]); } } }
      D.place(ctx, 'drums', P.drum(), drums, { aoH: 0.9 }); D.place(ctx, 'barriers', P.barrier(), bars, { aoH: 0.8 });
    },
  };
  for (const [kind, s, hd, off, ex = {}] of MARKS[ctx.course.id] || []) if (KD[kind]) KD[kind](s, hd, off, ex);
  { const m = S.mesh('cal-marks'); if (m) D.add(ctx, m, 'kit', { reflect: true }); }
  if (cables.length) D.cables(ctx, cables, { name: 'cal-cables', width: 0.04, color: '#2a2028', seg: 14 });
  if (cones.length && ctx.tier >= 1) D.cones(ctx, cones, { name: 'cal-cones', k: 0.13 });
  if (smoke.length) D.plumes(ctx, smoke, { per: 8, height: 11, speed: 0.07, size: [1.2, 5.5], wind: [0.9, 0, 0.3], tint: [0.8, 0.74, 0.72], alpha: 0.22, name: 'camp-smoke' });
  return names;
}

// the acid lake: milky turquoise, a sheen of the fire, slow swirls (no texture of its own: the grain)
function acidMaterial(ctx) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { time: ctx.uTime, grain: { value: ctx.grain } }), fog: true,
    vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time; uniform sampler2D grain; varying vec3 vW;
      #include <fog_pars_fragment>
      void main() {
        float a = texture2D(grain, vW.xz * 0.03 + vec2(time * 0.004, -time * 0.003)).g, b = texture2D(grain, vW.xz * 0.11 - vec2(time * 0.006, 0.0) + a * 0.1).g;
        vec3 V = normalize(cameraPosition - vW); float fr = pow(1.0 - max(V.y, 0.0), 4.0);
        vec3 col = mix(vec3(0.05, 0.2, 0.18), vec3(0.12, 0.42, 0.36), a * 0.6 + b * 0.4) * 0.55 + vec3(0.6, 0.18, 0.05) * fr * 0.5;
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
