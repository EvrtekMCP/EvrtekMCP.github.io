// DEGEN DRIFT: the caldera from the driver's seat (ruling 61, round 2, 12-02). Dirigent, on the first pass: "from the
// driver's seat it's still mostly a dark empty plain with evenly spaced dead sticks ... Evrtek judges by playing, so
// what counts is what the road shows, not what exists 400 m off." So the island is brought to the road, within a stone's
// throw of it all the way round:
//   rills       young lava in channels, started 40 to 100 m out and run mostly along the road, edging in, still hot
//               to their fronts (traced with the plan's own flows: calderaland.js traceFlows)
//   cracks      the crust split over hot rock, glowing, 18 to 110 m out: a ribbon of light each, a chain of small
//               lights over it (the low camera sees a ribbon as a hair), and their glow on the
//               ground round them painted into the zone map (under the lava's own level: the land's shader reads it
//               blurred, so it lights the ground and is never drawn as lava)
//   fumaroles   steaming vents in a stain of sulphur, a ring of altered rock, a dim heat at the mouth
//   outcrops    columns of basalt in tilted blocks, and long low benches of stacked flows, 4 to 26 m from the wall
//   stands      the burnt forest as it stands: in groups, tall and snapped and leaning, stumps, trunks down with their
//               roots in the air, embers still at the foot of some
// Rock goes into the region's one rock mesh (calderarock.js column, alpinerock.js mass); the cracks are one additive
// mesh; the trees are the kit's (calderakit.js), instanced.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import * as Alp from './alpinerock.js?v=1.2.8';
import * as KIT from './calderakit.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import { column } from './calderarock.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';

const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
// biomes as calderaland.js numbers them
const B = { flow: 0, coast: 1, cut: 2, ruin: 3, tephra: 4, fumarole: 5, burnt: 6, rim: 7, glass: 8 };

// solid land: not the sea (m metres inland at least), not a cone's bowl, the crater, an acid lake
function landAt(ctx, AL, x, z, m = 20) {
  const nr = ctx.nearRoad(x, z, 3);
  if (nr) { const e = nr.d - ctx.track.half[nr.i]; if (AL.inland(x, z, e, nr.i) < m) return false; } else if (!AL.inside(x, z)) return false;
  for (const K of AL.cones) if (Math.hypot(x - K.x, z - K.z) < K.r * 0.85) return false;
  if (AL.lake && Math.hypot(x - AL.lake.x, z - AL.lake.z) < AL.lake.r + 25) return false;
  for (const Pl of AL.pools || []) if (Math.hypot(x - Pl.x, z - Pl.z) < Pl.r + 14) return false;
  return true;
}

// ---------------------------------------------------------------- before the land (x and z only)
// the rills: one every 170 m or so of the lap, on alternate hands, 42 to 100 m out, along the road and in; they stop
// some 20 m short of it (the channel ends a little before: calderaland.js keeps every hot channel 26 m off the road)
export function rills(ctx, AL) {
  const T = ctx.track, R = D.rng(D.idSeed(ctx.course.id) ^ 0x2111), n = Math.max(4, Math.round(T.length / 170)), out = [];
  for (let k = 0; k < n; k++) for (let t = 0; t < 16; t++) {
    const s = (k + 0.5) / n * T.length + (R() - 0.5) * 140, i = AL.idx(s), sg = (k + (t > 7 ? 1 : 0)) % 2 ? 1 : -1, e = 42 + R() * 58;
    if (T.kind[i] >= 2) continue;
    const p = T.point(s, sg * (T.half[i] + 0.6 + e)), x = p[0], z = p[2];
    if (ctx.edge(x, z) < 42 || !landAt(ctx, AL, x, z, 40)) continue;
    // (round 2: a rill that ran straight at the road met the 26 m line in a few steps and was a stub; now it runs mostly
    // along the road, edging in, so the channel stays in the driver's view for a stretch)
    const al = (R() < 0.5 ? 1 : -1) * 2.2, bx = -T.tz[i] * sg * 0.35 + T.tx[i] * al, bz = T.tx[i] * sg * 0.35 + T.tz[i] * al;
    out.push({ at: [x, z], kind: 'pah', w: 9 + R() * 6, len: 150 + R() * 120, hot: 1, keep: 1, stop: 20, bias: [bx, bz] }); break;
  }
  return out;
}
// the cracks (one every 24 to 52 m of the lap, either hand) and the fumaroles (one every 150 m or so)
export function marks(ctx, AL) {
  const T = ctx.track, R = D.rng(D.idSeed(ctx.course.id) ^ 0xc4ac), cracks = [], fums = [];
  const grow = (x, z, a, steps, wMax, depth) => {
    const pts = [[x, z]];
    for (let k = 0; k < steps; k++) {
      a += (R() - 0.5) * 0.9; const L = 2.4 + R() * 1.4, nx = x + Math.cos(a) * L, nz = z + Math.sin(a) * L;
      if (ctx.edge(nx, nz) < 18 || !landAt(ctx, AL, nx, nz, 8)) break;
      x = nx; z = nz; pts.push([x, z]);
    }
    if (pts.length < 4) return;
    const C = { pts: pts.map(([px, pz], j) => [px, pz, wMax * (0.22 + 0.78 * Math.pow(Math.sin(Math.PI * (j + 0.5) / pts.length), 0.7))]) };
    cracks.push(C);
    if (depth > 0) for (let b = 0; b < 2; b++) if (R() < 0.6) { const j = Math.floor(pts.length * (0.3 + R() * 0.4)), q = pts[j], q2 = pts[Math.min(pts.length - 1, j + 1)]; grow(q[0], q[1], Math.atan2(q2[1] - q[1], q2[0] - q[0]) + (R() < 0.5 ? 1 : -1) * (0.5 + R() * 0.6), Math.round(steps * (0.35 + R() * 0.25)), wMax * 0.6, depth - 1); }
  };
  for (let s = R() * 40; s < T.length; s += 24 + R() * 28) {
    const i = AL.idx(s); if (T.kind[i] >= 2 || AL.sand[i] > 0.5 || AL.biome[i] === B.ruin) continue;
    const sg = R() < 0.5 ? 1 : -1, e = 18 + R() * R() * 90, p = T.point(s, sg * (T.half[i] + 0.6 + e));
    if (ctx.edge(p[0], p[2]) < 18 || !landAt(ctx, AL, p[0], p[2], 12)) continue;
    grow(p[0], p[2], R() * 6.28, 10 + Math.floor(R() * 12), 0.35 + R() * 0.6, 2);
  }
  for (let s = 40 + R() * 80; s < T.length; s += 80 + R() * 70) {
    const i = AL.idx(s), b = AL.biome[i]; if (T.kind[i] >= 2 || AL.sand[i] > 0.5 || b === B.ruin || b === B.coast) continue;
    const sg = R() < 0.5 ? 1 : -1, e = 9 + R() * 28, p = T.point(s, sg * (T.half[i] + 0.6 + e));
    if (ctx.edge(p[0], p[2]) < 8 || !landAt(ctx, AL, p[0], p[2], 12)) continue;
    fums.push([p[0], p[2], 3 + R() * 3.5]);
  }
  AL.cracks = cracks; AL.fums = fums;
}
// their marks on the zone map: the cracks' light on the ground beside them (red, under the lava's own level), the
// fumaroles' sulphur (blue)
export function paint(g, AL, X, Z, k) {
  g.lineCap = g.lineJoin = 'round';
  g.globalCompositeOperation = 'lighten'; g.filter = 'blur(' + Math.max(0.7, 2.4 * k).toFixed(1) + 'px)'; g.strokeStyle = 'rgb(24,0,0)';
  for (const C of AL.cracks || []) { g.lineWidth = Math.max(1, (2.6 + C.pts[0][2] * 2) * k); g.beginPath(); C.pts.forEach(([x, z], j) => (j ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); }
  g.globalCompositeOperation = 'lighter'; g.filter = 'blur(' + Math.max(0.8, 1.6 * k).toFixed(1) + 'px)';
  for (const [x, z, r] of AL.fums || []) { const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * 1.6 * k); gr.addColorStop(0, 'rgba(0,0,190,1)'); gr.addColorStop(0.55, 'rgba(0,0,110,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.beginPath(); g.arc(X(x), Z(z), r * 1.6 * k, 0, 7); g.fill(); }
  g.filter = 'none'; g.globalCompositeOperation = 'source-over';
}

// ---------------------------------------------------------------- after the land
export function build(ctx, { F, free }) {
  const AL = ctx.cal, T = ctx.track, R = D.rng(D.idSeed(ctx.course.id) ^ 0x0c7), hi = ctx.tier >= 2, st = { outcrops: 0, columns: 0, benches: 0, cracks: 0, fumaroles: 0 };
  const glass = ctx.course.id === 'obsidian-steps';
  // ---- outcrops: a tilted block of columns (packed as columns pack, highest at one end, the edge ones broken lower),
  // or a bench of stacked flows lying along the road; every 26 m or so (34 on medium), on one hand or the other
  for (let s = R() * 30; s < T.length; s += (hi ? 15 : 21) * (0.6 + R() * 0.8)) {
    const i = AL.idx(s), b = AL.biome[i]; if (T.kind[i] >= 2) continue;
    if ((b === B.ruin && R() < 0.75) || (AL.sand[i] > 0.5 && R() < 0.7) || (b === B.burnt && R() < 0.4)) continue;
    const sg = R() < 0.5 ? 1 : -1, q = sg > 0 ? 0 : 1; if (AL.cutH && AL.cutH[q][i] > 1) continue;
    const e = 4 + R() * R() * 22, p = T.point(s, sg * (T.half[i] + 0.6 + e)), x = p[0], z = p[2];
    if (ctx.hAt(x, z) < AL.sea + 1.2 || !landAt(ctx, AL, x, z, 6)) continue;
    const ux = T.tx[i], uz = T.tz[i], vx = T.tz[i], vz = -T.tx[i];
    if (R() < (b === B.burnt || b === B.ruin || b === B.tephra ? 0.75 : 0.42)) { // a bench of stacked flows
      const rx = 5 + R() * 5, rz = 1.8 + R() * 1.6; if (!ctx.clear(x, z, Math.max(rx, rz) + 0.5, 1) || !free(x, z, rx * 0.8)) continue;
      const g = ctx.ground(x, z, Math.max(rx, rz)), h = 1.5 + R() * 2.5;
      Alp.mass(F, { x, y: g - 1.2, z, rx, rz, h: h + 1.2, sides: hi ? 12 : 8, beds: 3, taper: 0.22 + R() * 0.2, jag: 0.75, seed: s * 0.13, kind: glass && b === B.glass ? 3 : 1, rot: Math.atan2(uz, ux) + (R() - 0.5) * 0.5 });
      free.take(x, z, rx * 0.8); ctx.placed.push({ x, z, r: Math.max(rx, rz), y0: g - 1.2, what: 'cal-bench' }); st.benches++; st.outcrops++;
      continue;
    }
    const a = 2.2 + R() * 3.4, bb = 1.4 + R() * 1.8, r = (hi ? 0.5 : 0.62) + R() * 0.18, H = 2.4 + R() * R() * 5.5, dir = R() < 0.5 ? 1 : -1, dx = r * 1.8, dv = dx * 0.866;
    if (!ctx.clear(x, z, a + r, 0.8) || !free(x, z, a * 0.9)) continue;
    const kind = glass && (b === B.glass || R() < 0.3) ? 6 : 5, rot = Math.atan2(uz, ux) + R(), placed0 = st.columns;
    for (let jv = -Math.ceil(bb / dv); jv <= Math.ceil(bb / dv); jv++) for (let ju = -Math.ceil(a / dx) - 1; ju <= Math.ceil(a / dx) + 1; ju++) {
      const u = ju * dx + (jv & 1) * dx / 2, v = jv * dv, rr = (u / a) ** 2 + (v / bb) ** 2; if (rr > 1 || R() < 0.1) continue;
      const wx = x + ux * u + vx * v, wz = z + uz * u + vz * v; if (!ctx.clear(wx, wz, r, 0.6)) continue;
      const g = ctx.ground(wx, wz, r), top = g + Math.max(0.45, H * (0.5 + 0.5 * (dir * u / a + 1) / 2) * (1 - 0.5 * rr) + (R() - 0.5) * 0.8);
      column(F, wx, wz, g - 1, top, r * (0.92 + R() * 0.16), rot + (R() - 0.5) * 0.3, s + ju * 3.1 + jv * 7.7, kind, hi); st.columns++;
      if (R() < 0.18) (AL.extraRocks ||= []).push([wx + vx * r * 2.2 * (R() < 0.5 ? 1 : -1), wz + vz * r * 2.2, 0.35 + R() * 0.4, 0.7, 0.85]); // (a broken drum at the foot)
    }
    if (st.columns > placed0) { free.take(x, z, a * 0.9); ctx.placed.push({ x, z, r: Math.max(a, bb), y0: ctx.ground(x, z, Math.max(a, bb)) - 1, what: 'cal-outcrop' }); st.outcrops++; }
  }
  // ---- the cracks: a ribbon each, lying on the land, the fire showing through (the core hot yellow, the lips red)
  const pos = [], aS = [], aU = [], idx = []; let nv = 0;
  for (const C of AL.cracks || []) {
    const P = C.pts; if (P.length < 2) continue; let u = 0; const v0 = nv;
    for (let j = 0; j < P.length; j++) {
      const a = P[Math.max(0, j - 1)], c = P[Math.min(P.length - 1, j + 1)], tx = c[0] - a[0], tz = c[1] - a[1], tl = Math.hypot(tx, tz) || 1, sx = -tz / tl, sz = tx / tl, w = P[j][2];
      if (j) u += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]);
      for (const sd of [1, -1]) { const y = ctx.hAt(P[j][0] + sx * w * sd, P[j][1] + sz * w * sd); pos.push(P[j][0], Math.max(y, ctx.hAt(P[j][0], P[j][1])) + 0.1, P[j][1]); aS.push(sx, sz, w, sd); aU.push(u); nv++; }
    }
    for (let j = 0; j < P.length - 1; j++) { const a = v0 + j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    st.cracks++;
  }
  if (nv) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 4)); g.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 1)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      uniforms: Object.assign(fogU(), { time: ctx.uTime }), fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aS; attribute float aU; varying float vV; varying float vK; varying float vU;
        #include <fog_pars_vertex>
        void main() {
          // (a crack is narrower than a pixel far off: it widens with the distance and dims as it does, so it does not shimmer)
          float d = length(cameraPosition - position), we = max(aS.z, d * 0.0042);
          vec3 wp = position + vec3(aS.x, 0.0, aS.y) * aS.w * we; vV = aS.w; vK = aS.z / we; vU = aU;
          vec4 mvPosition = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform float time; varying float vV; varying float vK; varying float vU;${SAFE}
        #include <fog_pars_fragment>
        void main() {
          #ifdef USE_FOG
          float fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
          #else
          float fogF = 0.0;
          #endif
          float a = 1.0 - abs(vV), core = a * a * a, body = sqrt(a);
          float breath = 0.82 + 0.18 * sin(time * 0.9 + vU * 0.37) * sin(time * 0.53 + vU * 0.11);
          vec3 col = (vec3(0.85, 0.14, 0.02) * body + vec3(1.25, 0.6, 0.15) * core) * breath * (0.35 + 0.65 * vK) * (1.0 - fogF);
          gl_FragColor = vec4(ddSafe(col), 1.0);
        }`,
    });
    const m = new THREE.Mesh(g, mat); m.name = 'cal-cracks'; m.frustumCulled = false; m.renderOrder = 2; D.add(ctx, m, 'kit');
    // (round 2: a ribbon on the ground is a hair's width from the driver's seat, so each crack also carries a chain of
    // small lights a hand above it, every second point, the widest brightest: the crack reads as a line of fire)
    for (const C of AL.cracks || []) for (let j = 1; j < C.pts.length - 1; j += 2) { const [x, z, w] = C.pts[j]; ctx.glow(x, ctx.hAt(x, z) + 0.4, z, [1 * (0.5 + w * 0.5), 0.3 * (0.5 + w * 0.5), 0.05], 2 + w * 3.5); st.glows = (st.glows || 0) + 1; }
  }
  // ---- fumaroles: a ring of altered rock round the vent, steam, a dim heat in the mouth
  for (const [x, z, r] of AL.fums || []) {
    const y = ctx.hAt(x, z); if (!free(x, z, r * 0.5)) continue; free.take(x, z, r * 0.6);
    const nv2 = 1 + Math.floor(R() * 2);
    for (let v = 0; v < nv2; v++) { const vx = x + (R() - 0.5) * r * 0.6, vz = z + (R() - 0.5) * r * 0.6; AL.steam.push([vx, ctx.hAt(vx, vz) + 0.2, vz, 0.9]); ctx.glow(vx, ctx.hAt(vx, vz) + 0.35, vz, [1, 0.62, 0.22], 1.5, -0.7 - R() * 0.5); }
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + R() * 0.5, d = r * (0.55 + R() * 0.35), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (ctx.clear(px, pz, 0.6, 0.5)) (AL.extraRocks ||= []).push([px, pz, 0.3 + R() * 0.5, 0.55 + R() * 0.3, 1.0]); }
    ctx.placed.push({ x, z, r: 0.5, y0: ctx.ground(x, z, 0.5) - 0.1, what: 'cal-fumarole' }); st.fumaroles++;
  }
  // ---- where a rill's channel goes under its own crust (or its front stands still), steam and the fire's light
  for (const [x, z] of AL.tubeEnds || []) { const y = ctx.hAt(x, z); AL.steam.push([x, y + 0.6, z, 1]); ctx.glow(x, y + 1.2, z, [1, 0.4, 0.1], 4, -0.6); }
  return st;
}

// ---------------------------------------------------------------- the burnt forest, in stands
// A stand every 35 to 80 m where the forest burnt (thinner where the flows came, on the cinders and the rim), 7 to 60 m
// from the wall, 6 to 18 m across: tall ones in the middle, snapped and leaning ones at the edges, stumps, trunks
// down, embers at the foot of a few. Returns the lists (calderarock.js grow adds its thin scatter further out to the
// same lists); plant() then places them. Medium: three trunks' shapes, one stump, one log, fewer to a stand.
export function stands(ctx, { free }) {
  const AL = ctx.cal, T = ctx.track, R = D.rng(D.idSeed(ctx.course.id) ^ 0x57a4d), h = ctx.hAt, hi = ctx.tier >= 2, fo = [0, 0, 0];
  const flat = (x, z, r) => Math.abs(h(x + r, z) - h(x - r, z)) + Math.abs(h(x, z + r) - h(x, z - r));
  const snags = [[], [], [], [], []], stumps = [[], []], logs = [[], []], coals = [], V = hi ? [0, 1, 2, 3, 4] : [0, 0, 2, 3, 3];
  const dens = hi ? 1 : 0.6;
  for (let s = R() * 40; s < T.length; s += 28 + R() * 40) {
    const i = AL.idx(s), b = AL.biome[i], want = b === B.burnt ? 1 : b === B.ruin || b === B.rim ? 0.85 : b === B.flow || b === B.tephra || b === B.cut ? 0.5 : b === B.fumarole ? 0.4 : b === B.glass ? 0.15 : AL.sand[i] > 0.5 ? 0 : 0.25;
    if (R() > want || T.kind[i] >= 2) continue;
    const sg = R() < 0.5 ? 1 : -1, e = 7 + R() * R() * 54, c = T.point(s, sg * (T.half[i] + 0.6 + e)), rad = 6 + R() * 12, n = Math.round(rad * (0.8 + R() * 0.6) * dens);
    if (!landAt(ctx, AL, c[0], c[2], 10)) continue;
    for (let k = 0, got = 0; k < n * 4 && got < n; k++) {
      const a = R() * 6.28, d = rad * Math.sqrt(R()), x = c[0] + Math.cos(a) * d, z = c[2] + Math.sin(a) * d, mid = 1 - d / rad;
      if (h(x, z) < AL.sea + 1.5 || flat(x, z, 1.5) > 3 || !ctx.clear(x, z, 2, 1) || !free(x, z, 0.7)) continue;
      if (AL.flowAt && AL.flowAt(x, z, fo)[2] > 0.05) continue; // (not in a channel that still runs)
      const roll = R(); free.take(x, z, 0.6); got++;
      if (roll < 0.6) { // a standing trunk: the tall in the middle, the snapped and the leaning toward the edges
        const v = mid > 0.55 ? (R() < 0.6 ? 0 : 4) : R() < 0.3 ? 1 : R() < 0.55 ? 2 : 3;
        snags[V[v]].push([x, z, R() * 6.28, 0.75 + R() * 0.45 + mid * 0.2, null]);
        if (R() < 0.1) { coals.push([x + 0.5, z + 0.3, R() * 6.28, 0.7, null]); ctx.glow(x + 0.5, h(x, z) + 0.4, z + 0.3, [1, 0.38, 0.08], 1.3, -0.5 - R() * 0.6); }
      } else if (roll < 0.8) {
        stumps[hi && R() < 0.5 ? 1 : 0].push([x, z, R() * 6.28, 0.85 + R() * 0.4, null]);
        if (R() < 0.35) { coals.push([x, z, R() * 6.28, 0.8 + R() * 0.4, null]); ctx.glow(x, h(x, z) + 0.5, z, [1, 0.38, 0.08], 1.5, -0.5 - R() * 0.6); }
      } else { // a trunk down: it lies across the slope, so it is checked along its length
        const ry = R() * 6.28, L = 3.2, ex = Math.cos(ry) * L, ez = -Math.sin(ry) * L;
        if (!ctx.clear(x, z, 3.9, 0.6) || Math.abs(h(x + ex, z + ez) - h(x - ex, z - ez)) > 1) continue;
        logs[hi && R() < 0.5 ? 1 : 0].push([x, z, ry, 0.9 + R() * 0.25, null]);
        if (R() < 0.3) { const cx = x + ex * 0.3, cz = z + ez * 0.3; coals.push([cx, cz, R() * 6.28, 0.8, null]); ctx.glow(cx, h(cx, cz) + 0.4, cz, [1, 0.36, 0.08], 1.5, -0.5 - R() * 0.6); }
      }
    }
  }
  return { snags, stumps, logs, coals };
}
export function plant(ctx, { snags, stumps, logs, coals }) {
  snags.forEach((L, v) => D.place(ctx, 'cal-snag-' + v, KIT.snag(v), L, { aoH: 5, sink: 0.2 }));
  stumps.forEach((L, v) => D.place(ctx, 'cal-stump-' + v, KIT.stump(v), L, { aoH: 1.2, sink: 0.1 }));
  logs.forEach((L, v) => D.place(ctx, 'cal-log-' + v, KIT.log(v), L, { aoH: 1.4, sink: 0.12, audit: false }));
  if (coals.length) D.place(ctx, 'cal-coals', KIT.coals(0), coals, { aoH: 0.3, sink: 0.02, audit: false });
  for (const L of logs) for (const t of L) ctx.placed.push({ x: t[0], z: t[1], r: 3.6 * t[3], y0: ctx.ground(t[0], t[1], 3.6 * t[3]) - 0.12, what: 'cal-log' });
  return { snags: snags.reduce((a, L) => a + L.length, 0), stumps: stumps.reduce((a, L) => a + L.length, 0), logs: logs.reduce((a, L) => a + L.length, 0), coals: coals.length };
}
