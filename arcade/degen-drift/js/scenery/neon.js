// DRIFTLINE region 4, Neon city: a closed street circuit after dark. Towers whose windows the shader lights, neon
// pictograms on the facades, pink and cyan pools of light on wet asphalt, an elevated rail line crossing the circuit
// on columns, beacons blinking on the rooftops, and a skyline glowing all round.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { sstep, fbm, colorGeom, mergeGeoms } from '../world.js?v=1.2.8';
import * as K from './kit.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as P from './props.js?v=1.2.8';
import * as CL from './citylife.js?v=1.2.8';
import * as CT from './citytypes.js?v=1.2.8';

const C = (h) => new THREE.Color(h);
// 11-30: the towers' faces: [bay, floor, the window's share of the bay, of the floor]: offices, ribbon windows, glass
// curtain walls, flats, a grid of small panes
const HUES = [0.08, 0.24]; // round 2: of a facade's windows, the share that is pink, then pink or cyan (was 0.03, 0.1)
const STYLES = [[2.6, 3.6, 0.64, 0.5], [3.6, 3.6, 0.9, 0.44], [1.9, 3.5, 0.86, 0.78], [3.0, 3.1, 0.46, 0.52], [2.6, 3.6, 0.64, 0.5], [1.5, 3.4, 0.7, 0.6]];

export function look() {
  return {
    pal: {
      zenith: '#04020c', sky: '#14082c', horizonAway: '#4a1458', horizonSun: '#ff3fa4', sunCore: '#ffd0f0',
      fog: '#2a0c3a', fogSun: '#8a1a6a', skyAmb: '#3a2a62', groundAmb: '#100818', sunLight: '#4a2a7a',
      asphalt: '#2c2834', line: '#f4ecff', concrete: '#5c5672', rail: '#a0a8c8',
      grass: '#16121e', rock: '#2a2638', sand: '#24202e', seaDeep: '#05030f', sodium: '#ffb060', led: '#c8f4ff',
    },
    sun: [0.4, 0.25, 0.88], sunK: 0.35, ambK: 0.6,
    sky: { disc: 0, clouds: 0.4, stars: 0.3, moon: [-0.5, 0.45, -0.73], moonSize: 0.035 },
    water: { kind: 'none' },
    fogDensity: 0.0032,
    road: { runoff: ['#2a3ac8', '#d8dcf0'], kerb: ['#d01860', '#e8e8f0'], sheen: 0.22, glare: 0.25, sunSheen: 0, puddles: 1, mirror: 1, crosswalk: 173, photo: 'asphalt_02' }, // 11-30: the wet street's mirror (medium and up), zebra crossings
    // 11-26 Full: a low deck of cloud lit pink from below by the city (the searchlights sweep it: dressFull)
    skyFull: { scale: 0.2, cover: [0.45, 0.7], k: 0.85, hi: 0.85, drift: [0.004, 0.002], shadow: '#1e0c2c', lit: '#c0408a' },
  };
}

export function lamps(ctx) {
  const { track, PAL } = ctx, lp = [0, 0, 0], lq = [0, 0, 0];
  const cols = [PAL.led, PAL.neonPink.clone().lerp(PAL.led, 0.35), PAL.neonCyan.clone().lerp(PAL.led, 0.35)];
  for (let s = 14, k = 0; s < track.length - 8; s += 26, k++) {
    const i = Math.floor(s / track.step) % track.n, half = track.half[i];
    for (const side of [1, -1]) {
      track.point(s, side * (half + 1.7), lp); track.point(s, side * (half - 0.7), lq);
      // round 2: each district of the lap has its own lamps (citytypes.js), from the medium tier
      const c = ctx.full && ctx.tier >= 1 ? CT.LAMPS[CT.districtAt(track, i)][(k + (side > 0 ? 0 : 1)) % 2] : cols[(k + (side > 0 ? 0 : 1)) % 3];
      ctx.lamps.push({ x: lq[0], y: lq[1] + 7.4, z: lq[2], r: c.r, g: c.g, b: c.b, i: 0.75, range: 19 });
      ctx.mounts.push({ x: lp[0], y: lp[1], z: lp[2], ax: lq[0] - lp[0], az: lq[2] - lp[2], style: 'arm', color: c });
      ctx.glow(lq[0], lq[1] + 7.65, lq[2], c, 5);
    }
  }
  // the signs' spill: coloured pools on the street between the lamps
  for (let s = 27; s < track.length - 8; s += 52) {
    const i = Math.floor(s / track.step) % track.n, side = (Math.floor(s / 52) % 2) ? 1 : -1, c = side > 0 ? PAL.neonPink : PAL.neonCyan;
    track.point(s, side * (track.half[i] + 6), lq);
    ctx.lamps.push({ x: lq[0], y: lq[1] + 5, z: lq[2], r: c.r, g: c.g, b: c.b, i: 0.6, range: 16 });
  }
}

export function terrain(ctx) {
  const { PAL } = ctx;
  return {
    margin: 430, blend: 14,
    height() { return -0.6; },
    albedo(x, z, h, slope, e) {
      // sidewalks along the circuit, dark plazas and lots beyond
      if (e > 0.4 && e < 6) return [PAL.concrete.r * 0.5, PAL.concrete.g * 0.5, PAL.concrete.b * 0.55];
      const v = 0.8 + 0.3 * fbm(x * 0.04, z * 0.04);
      return [0.05 * v, 0.045 * v, 0.07 * v];
    },
  };
}

export function wall(ctx, kind, side) {
  const { PAL } = ctx;
  return { prof: 'barrier', color: [PAL.concrete.r, PAL.concrete.g, PAL.concrete.b], k: 0.9, strip: side > 0 ? PAL.neonCyan : PAL.neonPink };
}

export function dress(ctx) {
  const { R, PAL, track } = ctx;
  // the city: a grid of lots; towers where there is room, taller toward the middle of the circuit
  const B = ctx.bbox, lot = 30, items = [], signs = [];
  const hues = ['#2a2440', '#1e2a3e', '#30223a', '#26262e', '#3a2a40', '#1c2034'].map(C);
  const { x0, z0, ext } = ctx.terrainBox;
  const cx = B.cx, cz = B.cz, spanR = Math.max(B.maxX - B.minX, B.maxZ - B.minZ) / 2;
  for (let gx = x0 + 20; gx < x0 + ext - 20; gx += lot) for (let gz = z0 + 20; gz < z0 + ext - 20; gz += lot) {
    const far = Math.hypot(gx - cx, gz - cz);
    if (far > spanR + 380 || R() < 0.12) continue;
    const w = 12 + R() * 14, d = 12 + R() * 14, rad = Math.hypot(w, d) / 2;
    const x = gx + (R() - 0.5) * 6, z = gz + (R() - 0.5) * 6;
    if (!ctx.clear(x, z, rad, 5)) continue;
    const core = 1 - sstep(spanR * 0.3, spanR + 300, far);
    const h = 10 + R() * 22 + core * (R() < 0.35 ? 40 + R() * 90 : R() * 30);
    items.push([x, z, w, h, d, 0, hues[Math.floor(R() * hues.length)], 0.22 + R() * 0.25]);
    const g0 = ctx.glows.length, s0 = signs.length; // (round 2: a lot by the road is built by type instead: below)
    // beacons on the tall ones, a neon pictogram on the face toward the road on the near ones
    if (h > 70) ctx.glow(x, h + 1.5, z, [1, 0.08, 0.05], 3, 0.6 + R());
    const e = ctx.edge(x, z);
    if (e < 50 && R() < 0.7) {
      const nr = ctx.nearRoad(x, z, 3); if (!nr) continue;
      const dx = track.x[nr.i] - x, dz = track.z[nr.i] - z, face = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
      const fx = x + face[0] * (w / 2 + 0.25), fz = z + face[1] * (d / 2 + 0.25), ry = Math.atan2(face[0], face[1]);
      const sz = 4 + R() * 5, sy = Math.min(h - sz / 2 - 1, 6 + R() * 18);
      signs.push([fx, ctx.ground(x, z) + sy, fz, ry, sz, sz, Math.floor(R() * 8), [PAL.neonPink, PAL.neonCyan, C('#ffd23f'), C('#a64bff')][Math.floor(R() * 4)]]);
    }
    // round 2: from the medium tier a lot within 72 m of the road is not a plain tower: its place goes to citytypes.js
    // (the dice above were rolled all the same, so nothing farther off moves)
    if (ctx.full && ctx.tier >= 1 && e < 72) { items[items.length - 1].skip = true; ctx.glows.length = g0; signs.length = s0; }
  }
  // 11-30 (ruling 54): under Full each tower has a face of its own (four kinds of window), whole bays between corner
  // piers, and from the medium tier windows set back in the wall with rooms behind them (city.js). Chosen by the
  // tower's number, not the dice, so nothing else moves.
  if (ctx.full) items.forEach((b, k) => { b[8] = { win: STYLES[(k * 7 + (k >> 2)) % STYLES.length] }; b[7] += 0.12; }); // (round 2: more windows lit)
  const kept = items.filter((b) => !b.skip);
  ctx.cityLots = items.filter((b) => b.skip).map((b) => ({ x: b[0], z: b[1], w: b[2], d: b[4], h: b[3], col: b[6], lit: b[7] }));
  K.buildings(ctx, kept, { name: 'towers', floor: 3.6, bay: 2.6, fit: ctx.full, detail: ctx.full && ctx.tier >= 1 ? 1 : 0, hues: ctx.full ? HUES : undefined });
  K.signs(ctx, signs, { name: 'neon-signs' });
  ctx.towerItems = kept; // 11-30: dressFull builds on them (citylife.js)
  // roof-edge neon on the low buildings near the road
  for (const b of items) if (b[3] < 30 && ctx.edge(b[0], b[1]) < 40 && R() < 0.5) { const c = R() < 0.5 ? PAL.neonPink : PAL.neonCyan; if (!b.skip) for (const [ox, oz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) ctx.glow(b[0] + ox * b[2], ctx.ground(b[0], b[1]) + b[3], b[1] + oz * b[4], c, 3.5); }
  // the elevated rail: a straight line across the circuit, 14 m up, columns only where they stand clear of the road
  const ang = R() * Math.PI, ux = Math.sin(ang), uz = Math.cos(ang), L = spanR * 2 + 500, parts = [];
  const deck = new THREE.BoxGeometry(5, 1.6, L); deck.rotateY(ang); deck.translate(cx, 14, cz); parts.push(colorGeom(deck, C('#3a3450'), 1));
  for (let t = -L / 2; t <= L / 2; t += 30) {
    const x = cx + ux * t, z = cz + uz * t; if (!ctx.clear(x, z, 1.6, 2.5)) continue;
    const y = ctx.ground(x, z, 1.2) - 0.2, col = new THREE.BoxGeometry(2.2, 14 - y, 2.2); col.translate(x, y + (14 - y) / 2, z); parts.push(colorGeom(col, C('#2a2638'), 1));
    ctx.placed.push({ x, z, r: 1.6, y0: y, what: 'rail column' });
  }
  for (let t = -L / 2; t <= L / 2; t += 9) ctx.glow(cx + ux * t + uz * 2.4, 14.9, cz + uz * t - ux * 2.4, (Math.round(t / 9) % 2) ? PAL.neonCyan : PAL.neonPink, 1.6);
  // the rail passes over the circuit: keep it high above every part of the road it crosses
  let low = 1e9; for (let i = 0; i < track.n; i += 2) { const dx = track.x[i] - cx, dz = track.z[i] - cz; if (Math.abs(dx * uz - dz * ux) < 6) low = Math.min(low, 14 - 0.8 - track.y[i]); }
  if (low > 6) ctx.root.add(Object.assign(new THREE.Mesh(mergeGeoms(parts), new THREE.MeshBasicMaterial({ vertexColors: true })), { name: 'rail-line' }));
  ctx.rail = low > 6 ? { cx, cz, ux, uz, ang, L } : null; // round 2: the train and its station (citytypes.js)
  // a grandstand by the start: tiers facing the straight, lit along the front
  const s = 70, i = Math.floor(s / track.step) % track.n;
  for (const side of [1, -1]) {
    const p = track.point(s, side * (track.half[i] + 14)); if (!ctx.clear(p[0], p[2], 12, 2)) continue;
    const a = track.psi[i], y = ctx.ground(p[0], p[2], 12) - 0.2, tiers = [];
    for (let k = 0; k < 6; k++) { const g = new THREE.BoxGeometry(2.2, 1 + k * 1.1, 40); g.translate(side * (k * 2.2), (1 + k * 1.1) / 2, 0); g.rotateY(a); g.translate(p[0], y, p[2]); tiers.push(colorGeom(g, C('#2a2a3a'), 1)); }
    ctx.root.add(Object.assign(new THREE.Mesh(mergeGeoms(tiers), new THREE.MeshBasicMaterial({ vertexColors: true })), { name: 'grandstand' }));
    for (let k = -18; k <= 18; k += 3) ctx.glow(p[0] + Math.sin(a) * k, y + 1.4, p[2] + Math.cos(a) * k, PAL.led, 2);
    ctx.placed.push({ x: p[0], z: p[2], r: 7, y0: y, what: 'grandstand' });
    break;
  }
  // the skyline beyond: towers of light
  for (let k = 0; k < 1500 * ctx.dense; k++) {
    const a = R() * 6.28, r = spanR + 500 + R() * 900, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, h = R() < 0.3 ? R() * 160 : R() * 40;
    ctx.glow(x, h, z, R() < 0.6 ? [1, 0.75, 0.45] : R() < 0.5 ? [0.5, 0.9, 1] : [1, 0.35, 0.75], 5 + R() * 6, R() < 0.04 ? 0.7 : 0);
  }
  void fbm;
}

export function far() {
  // the city to the horizon: blocks of towers, two layers
  const blocks = (seed, base, top) => (a, k) => { const b = Math.floor(k / 2); const r = ((b * 7919 + seed * 131) % 101) / 101; return base + (r > 0.55 ? r * top : r * top * 0.35); };
  return [
    { r: 2200, lo: '#0c0618', hi: '#3a1450', span: 300, seg: 420, shape: blocks(3, 20, 260) },
    { r: 1700, lo: '#08040f', hi: '#24103a', span: 200, seg: 360, shape: blocks(11, 10, 150) },
  ];
}

// ================================================================ 11-26 Full detail (graphics uplift part 2)
// Settings > World detail > Full. Nothing above changes; this adds, with its own dice (ctx.R2): rain-sheen puddles on
// the street with rain rings (look.road.puddles), lit shopfronts along the towers' feet, drinks machines and street
// works (cones, red and white barriers) on the sidewalks, steam out of the manholes, searchlights sweeping the cloud,
// the neon signs' colour spilled on the pavement, and litter on the wind.
export function dressFull(ctx) {
  const { R2: R, track, PAL } = ctx, lite = ctx.lite, free = D.occupancy(ctx), T3 = ctx.THREE;
  const towerMesh = ctx.root.getObjectByName('towers'), signMesh = ctx.root.getObjectByName('neon-signs');
  const m4 = new T3.Matrix4(), p = new T3.Vector3(), q = new T3.Quaternion(), s = new T3.Vector3(), c = new T3.Color();
  const NEON = [PAL.neonPink, PAL.neonCyan, C('#ffd23f'), C('#a64bff'), C('#ff7a3a')];
  // shopfronts: a lit band at the foot of each tower near the road, on the face toward it
  const strips = [];
  if (towerMesh) for (let k = 0; k < towerMesh.count; k++) {
    towerMesh.getMatrixAt(k, m4); m4.decompose(p, q, s);
    if (ctx.edge(p.x, p.z) > 45 || R() < 0.25) continue;
    const nr = ctx.nearRoad(p.x, p.z, 3); if (!nr) continue;
    const dx = track.x[nr.i] - p.x, dz = track.z[nr.i] - p.z, fx = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) : 0, fz = fx ? 0 : Math.sign(dz);
    const half = fx ? s.z / 2 : s.x / 2, y = ctx.ground(p.x, p.z) + 3.1 + R() * 0.8;
    strips.push([p.x + fx * (s.x / 2 + 0.1), y, p.z + fz * (s.z / 2 + 0.1), fx ? Math.PI / 2 : 0, half * 1.6, NEON[Math.floor(R() * NEON.length)], fx, fz, k]);
  }
  // 11-30: from the medium tier the facade draws the shopfront itself (glazed bays, the shop behind them, a lit fascia:
  // city.js), so the 11-26 strip is only made on the low tier; the light it spills on the pavement stays on every tier
  const rooms = !lite && ctx.tier >= 1 && towerMesh && ctx.towerItems;
  if (strips.length) {
    const g = new T3.BoxGeometry(1, 0.32, 0.08), im = new T3.InstancedMesh(g, new T3.MeshBasicMaterial({ color: 0xffffff }), strips.length);
    strips.forEach(([x, y, z, ry, w, col, fx, fz], k) => { q.setFromEuler(new T3.Euler(0, ry, 0)); m4.compose(p.set(x, y, z), q, s.set(w, 1, 1)); im.setMatrixAt(k, m4); im.setColorAt(k, c.copy(col).multiplyScalar(1.5)); ctx.pools.push([x + fx * 3.2, z + fz * 3.2, Math.max(6, w * 0.8), 7, ry, 0.4, [col.r, col.g, col.b]]); });
    if (rooms) { g.dispose(); im.material.dispose(); const A = towerMesh.geometry.attributes.aShop; for (const st of strips) A.setXYZW(st[8], st[6] ? (st[6] > 0 ? 0 : 1) : (st[7] > 0 ? 2 : 3), st[5].r, st[5].g, st[5].b); A.needsUpdate = true; }
    else { im.name = 'shopfronts'; D.add(ctx, im, 'kit'); }
  }
  // the neon signs' colour spilled on the pavement below them
  if (signMesh) for (let k = 0; k < signMesh.count; k++) { signMesh.getMatrixAt(k, m4); m4.decompose(p, q, s); signMesh.getColorAt(k, c); const e = new T3.Euler().setFromQuaternion(q); const fx = Math.sin(e.y), fz = Math.cos(e.y); ctx.pools.push([p.x + fx * 3, p.z + fz * 3, s.x * 1.8 + 4, s.x * 1.8 + 4, 0, 0.32, [c.r / 1.6, c.g / 1.6, c.b / 1.6]]); }
  // the sidewalks: drinks machines, street works, steam out of the manholes
  const onWalk = (x, z, r) => { const e = ctx.edge(x, z); return e > 0.6 + r && e < 5.5 && ctx.clear(x, z, r, 0.5) && free(x, z, r); };
  const vend = [], cones = [], bars = [], steam = [];
  for (let k = 0; k < (lite ? 12 : 30); k++) {
    const sp = D.besideRoad(ctx, (x, z) => onWalk(x, z, 0.7), { reach: [1.3, 4.5], tries: 200 }); if (!sp) continue;
    const i = sp[4]; free.take(sp[0], sp[1], 0.7); vend.push([sp[0], sp[1], track.psi[i] + (sp[3] > 0 ? -Math.PI / 2 : Math.PI / 2), 1, NEON[Math.floor(R() * 3)].clone().lerp(new T3.Color(1, 1, 1), 0.45)]);
  }
  for (let k = 0; k < (lite ? 3 : 7); k++) {
    const sp = D.besideRoad(ctx, (x, z) => onWalk(x, z, 1.1), { reach: [1.6, 4], tries: 200 }); if (!sp) continue;
    const i = sp[4];
    for (let j = 0; j < 4; j++) { const pp = track.point(sp[2] + j * 2.1, sp[3] * (track.half[i] + 0.6 + 2.2)); if (!onWalk(pp[0], pp[2], 1.05)) continue; free.take(pp[0], pp[2], 1.05); bars.push([pp[0], pp[2], track.psi[i], 1, j % 2 ? C('#c8202a') : C('#e8e6e0')]); }
    for (let j = 0; j < 3; j++) { const pp = track.point(sp[2] - 3 - j * 1.6, sp[3] * (track.half[i] + 0.6 + 1.3)); if (!onWalk(pp[0], pp[2], 0.3)) continue; free.take(pp[0], pp[2], 0.3); cones.push([pp[0], pp[2], R() * 6.28, 1, null]); }
  }
  for (let k = 0; k < (lite ? 6 : 14); k++) { const sp = D.besideRoad(ctx, (x, z) => onWalk(x, z, 0.5), { reach: [1.2, 4.5], tries: 200 }); if (sp) steam.push([sp[0], ctx.ground(sp[0], sp[1]) + 0.1, sp[1]]); }
  D.place(ctx, 'drinks-machines', P.vending(), vend, { aoH: 1.9, lamp: 0.3 });
  D.place(ctx, 'street-barriers', P.barrier(), bars, { aoH: 0.8 }); D.place(ctx, 'cones', P.cone(), cones, { aoH: 0.4 });
  for (const v of vend) ctx.pools.push([v[0] + Math.sin(v[2]) * 1.2, v[1] + Math.cos(v[2]) * 1.2, 3.2, 3.2, 0, 0.5, [v[4].r, v[4].g, v[4].b]]);
  D.plumes(ctx, steam, { per: lite ? 7 : 12, height: 5, speed: 0.16, size: [0.7, 3.4], wind: [0.8, 0, 0.5], alpha: 0.3, name: 'manhole-steam' });
  // searchlights out in the city, sweeping the low cloud
  const lights = [];
  for (let k = 0, t = 0; k < (lite ? 2 : 4) && t < 200; t++) { const a = R() * 6.28, r = 260 + R() * 420, x = ctx.bbox.cx + Math.sin(a) * r, z = ctx.bbox.cz + Math.cos(a) * r; if (ctx.edge(x, z) < 200) continue; k++; lights.push([x, -0.5, z, k % 2 ? [0.55, 0.75, 1] : [1, 0.6, 0.85], R() * 6.28]); }
  D.beams(ctx, lights);
  D.lampPools(ctx, { k: 0.34 });
  D.drift(ctx, { kind: 'paper', count: lite ? 50 : 120, tint: [0.75, 0.55, 0.85], colors: [[1, 1, 1], [1, 0.8, 0.9], [0.8, 0.9, 1]] });
  // ============================================================== 11-30 (ruling 54): the city dressed (citylife.js)
  // The low tier keeps 11-26's city (its windows steadied). From medium up: crowns and penthouses on the towers, tanks,
  // plant, aerials and neon on the roofs, cornices, balconies on the flats, air conditioners, blade signs and awnings
  // over the shops, cars parked in the lots, planters and telephone boxes on the pavement, cables of lights over the
  // road, each lamp's light in the damp air, and a far skyline with its windows lit. Its own dice (nothing 11-26 moves).
  if (rooms) {
    if (ctx.rail) CT.clearLine(ctx, ctx.rail, towerMesh); // round 2: the towers standing on the elevated line come down (citytypes.js: why)
    const R3 = D.rng(D.idSeed(ctx.course.id || 'course') ^ 0x51ed270b), med = ctx.tier === 1, TW = CL.towers(ctx, towerMesh, ctx.towerItems), more = [];
    for (const st of strips) { const T = TW[st[8]]; T.shop = st[6] ? (st[6] > 0 ? 0 : 1) : (st[7] > 0 ? 2 : 3); T.accent = st[5]; }
    CL.crowns(ctx, TW, { R: R3 });
    CL.roofs(ctx, TW, { R: R3, neon: NEON, signs: more, reach: med ? 100 : 140 });
    CL.ledges(ctx, TW, { reach: med ? 70 : 100 });
    CL.balconies(ctx, TW, { R: R3, reach: med ? 45 : 60, floors: med ? 5 : 8 });
    CL.wallUnits(ctx, TW, { R: R3, share: med ? 0.07 : 0.1 });
    CL.bladeSigns(ctx, TW, { R: R3, neon: NEON, signs: more });
    CL.awnings(ctx, TW, { R: R3 });
    const sm = K.signs(ctx, more, { name: 'city-signs' }); if (sm) sm.userData.mirror = 1;
    CL.street(ctx, { R: R3, free, cars: med ? 9 : 14, planters: med ? 16 : 26, boxes: med ? 4 : 7, tints: ['#8a8a92', '#2a2a34', '#7a1a22', '#1a3a6a', '#8a8474', '#3a5a4a', '#9a9aa2'].map(C) });
    const cams = ctx.placed.filter((q) => q.what === 'camera post'); // round 2: nothing strung or lit up next to a speed camera
    CL.festoons(ctx, { colors: [C('#ffd9a0'), PAL.neonPink, PAL.neonCyan, C('#ffd23f')], avoid: cams });
    CL.lampCones(ctx, {});
    D.skyline(ctx, { r: 1450, height: 250, body: '#12081f', haze: '#3a1250' });
    // ------------------------------------------------------------ round 2 (Evrtek: "more diversity in the buildings")
    // The lots by the road built by type and district (citytypes.js: walk-ups, deco and glass towers, a brutalist slab,
    // a parking structure, a hotel, a cinema, a civic hall, a church, a building site with its crane, a filling
    // station, lofts, the clock tower, the big wheel, parks), the streets behind the walls, the train, lights that
    // travel (side streets, drones, aircraft), and on high and up coloured haze and rain.
    // (the types roll dice of their own, so the city is the same city on every tier)
    const city = CT.build(ctx, ctx.cityLots || [], { R: D.rng(D.idSeed(ctx.course.id || 'course') ^ 0x1b873593), hues: HUES, rail: ctx.rail });
    const st = CT.streets(ctx, city.k, city.lots, { R: R3, free, people: med ? 26 : 46, shelters: med ? 4 : 6, stalls: med ? 6 : 10, trees: med ? 18 : 30, haze: !med, avoid: cams });
    if (ctx.rail) CT.railway(ctx, ctx.rail);
    city.k.flush(ctx.tier, HUES);
    const tl = [], B = ctx.bbox;
    for (const [ax, ay, az, bx, by, bz] of st.lines) for (let n = 0; n < (med ? 1 : 2); n++) tl.push([ax, ay, az, bx, by, bz, 8 + R3() * 7, [1, 0.94, 0.8], 1.5, R3()], [bx, by, bz, ax, ay, az, 8 + R3() * 7, [1, 0.1, 0.07], 1.3, R3()]);
    for (let n = 0; n < 5; n++) { const a = R3() * 6.28, r = 700 + R3() * 500, y = 240 + R3() * 220; tl.push([B.cx + Math.sin(a) * r, y, B.cz + Math.cos(a) * r, B.cx - Math.sin(a + 0.6) * r, y + 60, B.cz - Math.cos(a + 0.6) * r, 55, n % 2 ? [1, 0.2, 0.2] : [1, 1, 1], 9, R3()]); }
    for (let n = 0; n < (med ? 6 : 12); n++) { const s = R3() * track.length, sd = R3() < 0.5 ? 1 : -1, i = Math.floor(s / track.step) % track.n, p = track.point(s, sd * (track.half[i] + 9)), q = track.point(s + 90 + R3() * 80, -sd * (track.half[i] + 12)), y = p[1] + 22 + R3() * 26; tl.push([p[0], y, p[2], q[0], y + 6, q[2], 12 + R3() * 8, n % 2 ? [0.3, 0.95, 1] : [1, 0.3, 0.7], 0.9, R3()]); }
    D.traffic(ctx, tl);
    if (!med) { D.haze(ctx, st.haze); D.drift(ctx, { kind: 'rain', count: 520, box: [34, 13, 34], lo: 0, wind: [1.6, -15, 0.7], size: 0.18, tint: [0.5, 0.56, 0.8] }); }
    else { // the medium tier has no mirror: each street lamp's light lies along the wet road toward the eye instead
      const sk = []; for (const m of ctx.mounts) { if ((m.style || 'arm') !== 'arm') continue; const Ln = Math.hypot(m.ax, m.az) || 1, x = m.x + m.ax / Ln * 2.6, z = m.z + m.az / Ln * 2.6, nr = ctx.nearRoad(x, z, 2); if (nr) sk.push([x, track.y[nr.i] + 0.05, z, [m.color.r * 0.3, m.color.g * 0.3, m.color.b * 0.3], 17, 1.4]); }
      D.streaks(ctx, sk, { name: 'road-streaks' });
    }
  }
}
