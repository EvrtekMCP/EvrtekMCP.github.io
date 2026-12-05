// DEGEN DRIFT: the PROVING GROUNDS' world (12-02): an old airfield's apron at dusk, turned into a drift school. Built in
// code on entry, the way world.js builds a course (light baked into vertex colours, unlit materials, instanced kit, glows
// as additive points, one sky shader, fog for depth), and shaped like the world object main.js reads (root, fog, look,
// zoneState, setZoneColors, update, lightAt, setPixelRatio, dispose). What stands where comes from pad.js.
// Loaded on demand with the proving grounds (never in the game's first download).
// 12-03 (Evrtek: "too stark and too large ... There should be points areas showing the curves ... some arrows could guide
// you to the first and second drift tests"): the smaller lot; each test's drift zone painted as a course paints its
// zones (world.js's band, sweet spot and running chevrons, lit by zoneState), on a lane of fresher asphalt with white
// edges, curbs inside the bends, its number painted at its entry; lamp posts, work lights, tyre stacks and the yard's
// kit round it; and the guide (guide()): a leg of big ground arrows into the next test and a beacon at its entry.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { PAL, sunDir, lampGrid, lampsAt, ambient, setLook, setDetail } from '../look.js?v=1.2.8';
import { glowMaterial, stripMaterial } from '../world.js?v=1.2.8';
import { FILTER_GLSL } from '../scenery/city.js?v=1.2.8';
import * as D from '../scenery/detail.js?v=1.2.8';
import * as K from '../scenery/props.js?v=1.2.8';
import * as TX from '../textures.js?v=1.2.8';
import { PRE } from '../post.js?v=1.2.8';
import { LOT, SPAWN, RUNUP, SKIDPAD, EIGHT, CANOPY, GATES, ZONE_DEFS, ZONE_HALF, SWEET_HALF, TESTS, LEGS, KERBS, TYRE_WALL_PTS, WORKLIGHTS, LAMPPOSTS, lineSamples, legSamples, gateAt, lotDist, underCanopy, featureAt } from './pad.js?v=1.2.8';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const g3 = (c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
// the look: the game's own evening (the harbour's palette), the sun low in the south-west, a lighter haze for an open
// lot, a dry surface (no wet-road mirror)
export const LOOK = {
  pal: { asphalt: '#45414f', concrete: '#8a8394' },
  sun: [-0.55, 0.09, -0.83], sunK: 1.2, ambK: 0.68,
  sky: { disc: 0.08, bands: true, clouds: 0.8, stars: 1 },
  road: { sheen: 0.04, kerb: ['#c00a12', '#d8d2cc'] },
  fogDensity: 0.0019,
};
const LANE = ZONE_HALF + 4; // the fresher asphalt either side of a test's line

export async function buildPad(tier, step = async () => {}) {
  setLook(LOOK); setDetail(true);
  const root = new THREE.Group(); root.name = 'proving-grounds';
  const uTime = { value: 0 }, uPx = { value: 0.001 }, sun = sunDir(), lite = tier === 0;
  const grainTex = TX.grain(), disposables = [grainTex];
  const lamps = [], glows = [];
  const glow = (x, y, z, c, size, blink = 0) => glows.push(x, y, z, c.r, c.g, c.b, size, blink);
  const col = (h) => new THREE.Color(h);
  const LED = PAL.led.clone().lerp(col('#ffffff'), 0.45), WARM = col('#ffe2b0'), PINK = PAL.neonPink, CYAN = PAL.neonCyan;

  // ---------------------------------------------------------------- the lights (they light everything else)
  // floodlight masts outside the wall all round (their pools reach in), work-light towers at the lot's edges, lamp posts
  // along the run-up and round the skid pad and the eight, the skid pad's mast, the canopy's downlights, the gates' posts
  const perim = [];
  for (let x = -150; x <= 150; x += 75) for (const sz of [-1, 1]) perim.push([x, sz * (LOT.az + 5)]);
  for (const z of [-50, 50]) for (const sx of [-1, 1]) perim.push([sx * (LOT.ax + 5), z]);
  for (const [x, z] of perim) { lamps.push({ x, y: 19, z, r: LED.r, g: LED.g, b: LED.b, i: 1.0, range: 66 }); for (const d of [-1.3, 0, 1.3]) glow(x + (Math.abs(z) > 100 ? d : 0), 18.7, z + (Math.abs(z) > 100 ? 0 : d), LED, 4.6); }
  for (const [x, z, ry] of WORKLIGHTS) { const fx = Math.sin(ry), fz = Math.cos(ry); lamps.push({ x: x + fx * 4, y: 7.4, z: z + fz * 4, r: WARM.r, g: WARM.g, b: WARM.b, i: 1.15, range: 40 }); for (const d of [-0.72, -0.24, 0.24, 0.72]) glow(x + Math.cos(ry) * d + fx * 0.25, 7.35, z - Math.sin(ry) * d + fz * 0.25, WARM, 2.2); }
  for (const [x, z] of LAMPPOSTS) { lamps.push({ x, y: 6.1, z, r: 1, g: 0.93, b: 0.8, i: 0.8, range: 17 }); glow(x, 6.2, z, col('#fff2d8'), 1.8); }
  lamps.push({ x: SKIDPAD.x, y: 14, z: SKIDPAD.z, r: LED.r, g: LED.g, b: LED.b, i: 1.1, range: 56 }); glow(SKIDPAD.x, 14.2, SKIDPAD.z, LED, 6);
  const longZ = CANOPY.d > CANOPY.w; // (the canopy's roof runs along z)
  for (let i = 0; i < 3; i++) for (const o of [-6, 6]) { const a = -16 + i * 16, x = CANOPY.x + (longZ ? o : a), z = CANOPY.z + (longZ ? a : o); lamps.push({ x, y: CANOPY.h - 0.3, z, r: 1, g: 0.97, b: 0.92, i: 0.9, range: 13 }); }
  const GT = gateAt();
  GT.forEach((g, k) => { const c = k % 2 ? PINK : CYAN; for (const sd of [-1, 1]) lamps.push({ x: g.x + g.nx * sd * GATES.span / 2, y: 4.6, z: g.z + g.nz * sd * GATES.span / 2, r: c.r, g: c.g, b: c.b, i: 0.55, range: 11 }); });
  for (const L of lamps) { L.range *= 1.2; L.r *= 1.04; L.b *= 0.95; } // (as world.js does under Full)
  const LG = lampGrid(lamps);
  const AMB = [0, 0, 0], LMP = [0, 0, 0];
  // what a point at (x, y, z) with normal n gets: sky, sun and lamps (under the canopy the roof keeps the sky off), and
  // the high masts' broad wash over the whole lot, fading out past the wall
  const FLOOD = [LED.r * 0.62, LED.g * 0.6, LED.b * 0.66];
  const lit = (x, y, z, nx = 0, ny = 1, nz = 0, out = [0, 0, 0]) => {
    const cov = y < CANOPY.h && underCanopy(x, z);
    ambient(nx, ny, nz, cov ? 0 : 1, AMB); lampsAt(LG, x, y, z, nx, ny, nz, LMP);
    const fl = clamp(1 + lotDist(x, z) / 40, 0, 1) * (cov ? 0.2 : 1) * (0.45 + 0.55 * Math.max(0, ny));
    for (let c = 0; c < 3; c++) out[c] = AMB[c] * (cov ? 0.32 : 1) + LMP[c] + FLOOD[c] * fl;
    return out;
  };
  const ctx = {
    THREE, root, PAL, sun, tier, look: LOOK, lite, uTime, layers: {}, switches: {}, noReflect: [], placed: [], disposables, onFrame: [], scaled: [],
    bbox: { minX: -LOT.ax, maxX: LOT.ax, minZ: -LOT.az, maxZ: LOT.az, cx: 0, cz: 0 },
    hAt: () => 0, ground: () => 0,
    ambientN: (nx, ny, nz, out) => ambient(nx, ny, nz, 1, out),
    lampsAt: (x, y, z, nx, ny, nz, out) => lampsAt(LG, x, y, z, nx, ny, nz, out),
  };
  await step(0.15, 'the ground');

  // ---------------------------------------------------------------- the ground
  // one material for every flat surface: its albedo per vertex (aAlb) times the baked light (color), with the asphalt's
  // grain and blotches from the shared grain texture; the lot, the run-up's and the tests' fresher asphalt, the skid
  // pad's and the canopy's concrete
  const groundMat = new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { grain: { value: grainTex } }), fog: true,
    vertexShader: `attribute vec3 aAlb; attribute vec3 color; varying vec3 vA; varying vec3 vL; varying vec2 vW;
      #include <fog_pars_vertex>
      void main() { vA = aAlb; vL = color; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; varying vec3 vA; varying vec3 vL; varying vec2 vW;
      #include <fog_pars_fragment>
      void main() {
        vec4 a = texture2D(grain, vW * 0.21), b = texture2D(grain, vW * 0.0137 + 0.3);
        float k = 0.86 + (a.r - 0.5) * 0.28 + (b.g - 0.5) * 0.34;
        gl_FragColor = vec4(vA * vL * k, 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const L3 = [0, 0, 0];
  // bake a flat geometry (already in place, y up): light and albedo per vertex
  const bakeFlat = (geo, alb) => {
    const p = geo.attributes.position, n = p.count, c = new Float32Array(n * 3), A = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const x = p.getX(i), z = p.getZ(i); lit(x, 0.1, z, 0, 1, 0, L3); const a = alb(x, z); for (let q = 0; q < 3; q++) { c[i * 3 + q] = L3[q]; A[i * 3 + q] = a[q]; } }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.setAttribute('aAlb', new THREE.BufferAttribute(A, 3));
    if (geo.attributes.normal) geo.deleteAttribute('normal'); if (geo.attributes.uv) geo.deleteAttribute('uv');
    return geo;
  };
  const rgb = (c, k = 1) => [c.r * k, c.g * k, c.b * k];
  const ASPH = rgb(PAL.asphalt), FRESH = rgb(PAL.asphalt, 0.78), CONC = rgb(PAL.concrete, 0.95), SLAB = rgb(PAL.concrete, 0.8), DIRT = rgb(col('#2b2430')), GRASS = rgb(PAL.grass, 0.55);
  {
    const W = 2 * LOT.ax + 140, Dp = 2 * LOT.az + 140, cell = lite ? 10 : 5, g = new THREE.PlaneGeometry(W, Dp, Math.round(W / cell), Math.round(Dp / cell)); g.rotateX(-Math.PI / 2);
    bakeFlat(g, (x, z) => { const d = lotDist(x, z); return d <= -12 ? GRASS : d <= -3 ? DIRT : ASPH; });
    const m = new THREE.Mesh(g, groundMat); m.name = 'ground'; m.renderOrder = -1; root.add(m);
    // the land beyond, out to the haze: a ring of four big quads at ambient light
    const ring = []; const o = 3200, ix = W / 2, iz = Dp / 2;
    for (const [x0, z0, x1, z1] of [[-o, -o, o, -iz], [-o, iz, o, o], [-o, -iz, -ix, iz], [ix, -iz, o, iz]]) { const q = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, 1); q.rotateX(-Math.PI / 2); q.translate((x0 + x1) / 2, -0.05, (z0 + z1) / 2); ring.push(bakeFlat(q, () => GRASS)); }
    const far = new THREE.Mesh(mergeFlat(ring), groundMat); far.name = 'ground-far'; root.add(far);
  }
  // the overlays: lifted a little and drawn after the ground (polygon offset)
  const overMat = groundMat.clone(); overMat.polygonOffset = true; overMat.polygonOffsetFactor = -1; overMat.polygonOffsetUnits = -2; overMat.side = THREE.DoubleSide; overMat.uniforms.grain.value = grainTex;
  // a ribbon along samples { x, z, hx, hz } from offset o0 to o1 (+ left), as a flat geometry
  const ribbon = (S, o0, o1, y = 0.01, closed = false) => {
    const n = S.length, pos = new Float32Array(n * 2 * 3), idx = [];
    S.forEach((s, i) => { const lx = s.hz, lz = -s.hx; pos.set([s.x + lx * o0, y, s.z + lz * o0, s.x + lx * o1, y, s.z + lz * o1], i * 6); if (i + 1 < n || closed) { const j = (i + 1) % n; idx.push(i * 2, j * 2, i * 2 + 1, i * 2 + 1, j * 2, j * 2 + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return g.toNonIndexed();
  };
  const LS = ZONE_DEFS.map((zd) => lineSamples(zd, 1));
  const bySeg = (S) => { const out = []; let cur = null; for (const p of S) { if (!cur || p.seg !== cur.seg) { cur = []; cur.seg = p.seg; out.push(cur); } cur.push(p); } return out; }; // (the eight's two circles apart)
  {
    const parts = [];
    // the run-up's fresher asphalt
    const ru = new THREE.PlaneGeometry(RUNUP.x1 - RUNUP.x0 + 8, RUNUP.half * 2 + 2, lite ? 20 : 40, 2); ru.rotateX(-Math.PI / 2); ru.translate((RUNUP.x0 + RUNUP.x1) / 2, 0.01, RUNUP.z);
    parts.push(bakeFlat(ru, () => FRESH));
    // the skid pad's concrete disc and the canopy's floor
    const sp = new THREE.RingGeometry(0.01, SKIDPAD.disc, lite ? 64 : 112, 8); sp.rotateX(-Math.PI / 2); sp.translate(SKIDPAD.x, 0.012, SKIDPAD.z);
    parts.push(bakeFlat(sp, () => CONC));
    const cf = new THREE.PlaneGeometry(CANOPY.w + 4, CANOPY.d + 4, 8, 12); cf.rotateX(-Math.PI / 2); cf.translate(CANOPY.x, 0.012, CANOPY.z);
    parts.push(bakeFlat(cf, () => CONC));
    // the old apron's concrete slabs, whole 25 m squares with their seams, in the open lot only (clear of the tests'
    // ground, the run-up, the guide's legs and the wall); which ones by a fixed hash, two greys
    { const legs = LEGS.flatMap((L) => legSamples(L, 4)), cs = 25, h = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
      for (let i = Math.floor(-LOT.ax / cs); i < Math.ceil(LOT.ax / cs); i++) for (let k = Math.floor(-LOT.az / cs); k < Math.ceil(LOT.az / cs); k++) {
        const r = h(i, k); if (r > 0.3) continue;
        const cx = (i + 0.5) * cs, cz = (k + 0.5) * cs, cn = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]].map(([a, b]) => [cx + a * cs / 2, cz + b * cs / 2]);
        if (cn.some(([x, z]) => lotDist(x, z) < 6 || featureAt(x, z).d < 6 || (x > RUNUP.x0 - 10 && x < RUNUP.x1 + 10 && Math.abs(z - RUNUP.z) < RUNUP.half + 8) || underCanopy(x, z))) continue;
        if (legs.some((p) => Math.abs(p.x - cx) < cs / 2 + 6 && Math.abs(p.z - cz) < cs / 2 + 6)) continue;
        const q = new THREE.PlaneGeometry(cs - 0.5, cs - 0.5, lite ? 2 : 5, lite ? 2 : 5); q.rotateX(-Math.PI / 2); q.translate(cx, 0.008, cz);
        const a = r < 0.15 ? SLAB : CONC.map((v) => v * 0.9); parts.push(bakeFlat(q, () => a));
      } }
    // each test's lane of fresher asphalt (the skid pad's is its disc)
    LS.forEach((S, k) => { if (ZONE_DEFS[k].name === 'skid pad') return; for (const G of bySeg(S)) parts.push(bakeFlat(ribbon(G, -LANE, LANE, 0.011), () => FRESH)); });
    const m = new THREE.Mesh(mergeFlat(parts), overMat); m.name = 'ground-over'; root.add(m);
  }
  await step(0.35, 'the paint');

  // ---------------------------------------------------------------- the paint
  // every line a ribbon on the ground: its middle and which way is across (aDir), its half width; the vertex shader
  // widens a line to a pixel and a bit where it would be thinner (and dims it to match), seen from the side as well as
  // from above, so the far lines stay steady instead of breaking into pixels; the fragment shader soft-edges it
  const P = { pos: [], dir: [], side: [], hw: [], col: [] };
  const WHITE = PAL.line, YEL = col('#ffc84a');
  const lineCol = (x, z, c, glowK) => { lit(x, 0.05, z, 0, 1, 0, L3); return [c.r * (L3[0] * 0.95 + glowK), c.g * (L3[1] * 0.95 + glowK), c.b * (L3[2] * 0.95 + glowK)]; };
  const quad = (ax, az, bx, bz, hw, c, glowK = 0) => {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, px = -dz / l, pz = dx / l;
    const ca = lineCol(ax, az, c, glowK), cb = lineCol(bx, bz, c, glowK);
    for (const [x, z, s, cc] of [[ax, az, -1, ca], [bx, bz, -1, cb], [bx, bz, 1, cb], [ax, az, -1, ca], [bx, bz, 1, cb], [ax, az, 1, ca]]) { P.pos.push(x, 0.03, z); P.dir.push(px, pz); P.side.push(s); P.hw.push(hw); P.col.push(...cc); }
  };
  const line = (ax, az, bx, bz, hw, c, glowK = 0, piece = 8) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / piece)); for (let i = 0; i < n; i++) quad(ax + (bx - ax) * i / n, az + (bz - az) * i / n, ax + (bx - ax) * (i + 1) / n, az + (bz - az) * (i + 1) / n, hw, c, glowK); };
  const dashed = (ax, az, bx, bz, hw, c, on, off) => { const l = Math.hypot(bx - ax, bz - az); for (let s = 0; s < l; s += on + off) { const e = Math.min(l, s + on); quad(ax + (bx - ax) * s / l, az + (bz - az) * s / l, ax + (bx - ax) * e / l, az + (bz - az) * e / l, hw, c); } };
  const along = (S, o, hw, c, every = 1, dash = 0) => { for (let i = 0; i + every < S.length; i += every) { if (dash && Math.floor(i / dash) % 2) continue; const a = S[i], b = S[i + every]; quad(a.x + a.hz * o, a.z - a.hx * o, b.x + b.hz * o, b.z - b.hx * o, hw, c); } };
  // the run-up: its edges, a dashed middle, the start box
  { const R = RUNUP; for (const sd of [-1, 1]) line(R.x0, R.z + sd * (R.half - 0.3), R.x1, R.z + sd * (R.half - 0.3), 0.16, WHITE); dashed(R.x0 + 24, R.z, R.x1 - 4, R.z, 0.14, WHITE, 6, 6); }
  { const sp = Math.sin(SPAWN.psi), cp = Math.cos(SPAWN.psi), at = (f, l) => [SPAWN.x + sp * f + cp * l, SPAWN.z + cp * f - sp * l], C = [at(-3.2, -1.6), at(3.2, -1.6), at(3.2, 1.6), at(-3.2, 1.6)]; for (let k = 0; k < 4; k++) line(...C[k], ...C[(k + 1) % 4], 0.1, YEL); }
  // each test's lane: white edges (the skid pad: its disc's rim ticks)
  LS.forEach((S, k) => { if (ZONE_DEFS[k].name === 'skid pad') return; for (const G of bySeg(S)) for (const sd of [-1, 1]) along(G, sd * (LANE - 0.3), 0.13, WHITE, 2); });
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; line(SKIDPAD.x + Math.cos(a) * (SKIDPAD.disc - 3.5), SKIDPAD.z + Math.sin(a) * (SKIDPAD.disc - 3.5), SKIDPAD.x + Math.cos(a) * (SKIDPAD.disc - 0.8), SKIDPAD.z + Math.sin(a) * (SKIDPAD.disc - 0.8), 0.15, k % 9 ? WHITE : YEL); }
  // the canopy's lane marks; the gates' lines across the lane
  for (const g of GT) line(g.x - g.nx * (GATES.span / 2 - 0.6), g.z - g.nz * (GATES.span / 2 - 0.6), g.x + g.nx * (GATES.span / 2 - 0.6), g.z + g.nz * (GATES.span / 2 - 0.6), 0.2, WHITE);
  // each test's number at its entry, in segments (no words): 4 m tall, read from the arrows' end
  const SEG = { a: [[-1, 2], [1, 2]], b: [[1, 2], [1, 1]], c: [[1, 1], [1, 0]], d: [[-1, 0], [1, 0]], e: [[-1, 0], [-1, 1]], f: [[-1, 1], [-1, 2]], g: [[-1, 1], [1, 1]] };
  const DIG = { 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc' };
  for (const T of TESTS) {
    const L = legSamples(LEGS[T.n - 1]), e = L[Math.max(0, L.length - 1 - 9)], fx = e.hx, fz = e.hz, rx = -fz, rz = fx, ox = e.x - fx * 2.5, oz = e.z - fz * 2.5; // (right of the way the car comes: car.js's left is (cos, -sin))
    const wpt = (u, v) => [ox + rx * u * 1.2 + fx * v * 2.0, oz + rz * u * 1.2 + fz * v * 2.0];
    for (const s of DIG[T.n]) { const [p, q] = SEG[s]; line(...wpt(...p), ...wpt(...q), 0.3, WHITE, 0.25); }
  }
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.pos, 3)); g.setAttribute('aDir', new THREE.Float32BufferAttribute(P.dir, 2)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(P.side, 1)); g.setAttribute('aHw', new THREE.Float32BufferAttribute(P.hw, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(P.col, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { uPx }), fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, // (12-02: flat on the ground; its quads wound either way)
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      vertexShader: `attribute vec2 aDir; attribute float aSide; attribute float aHw; attribute vec3 color; uniform float uPx; varying vec3 vC; varying float vS; varying float vDim;
        #include <fog_pars_vertex>
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0); vec3 V = wp.xyz - cameraPosition; float dist = length(V); V /= max(dist, 0.001);
          vec2 f = normalize(V.xz + vec2(0.00001)); float dF = dot(aDir, f), dS = dot(aDir, vec2(-f.y, f.x));
          float seen = sqrt(dS * dS + dF * dF * V.y * V.y), need = 1.1 * uPx * dist / max(seen, 0.05), hw = max(aHw, need);
          wp.xz += aDir * aSide * hw; vDim = min(1.0, aHw / need); vS = aSide; vC = color;
          vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `varying vec3 vC; varying float vS; varying float vDim;
        #include <fog_pars_fragment>
        void main() { float w = max(fwidth(vS), 0.0001); float a = (1.0 - smoothstep(1.0 - 1.5 * w, 1.0, abs(vS))) * vDim; if (a < 0.004) discard;
          gl_FragColor = vec4(vC, a);
          #include <fog_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(g, mat); m.name = 'paint'; m.renderOrder = 1; m.frustumCulled = false; root.add(m);
  }

  // ---------------------------------------------------------------- the tests' zones, painted as a course paints its zones
  // (world.js's band: a rim, a faint fill, the sweet spot about the line with its running chevrons; lit by zoneState:
  // the zone being drifted in pulses, the next one glows)
  const zoneState = { value: new Float32Array(32) };
  const zoneCol = { value: PAL.zone.clone() }, sweetCol = { value: PAL.sweet.clone() };
  {
    const pos = [], aT = [], aU = [], aZ = [], aR = [], aM = [], idx = [];
    LS.forEach((S, k) => {
      for (const G of bySeg(S)) {
        const base = pos.length / 3, full = !G.seg.pts && Math.abs(G.seg.da) >= 2 * Math.PI - 1e-6; let m = 0;
        G.forEach((p, i) => { if (i) m += Math.hypot(p.x - G[i - 1].x, p.z - G[i - 1].z); const t = full ? 0.5 : i / (G.length - 1); for (const u of [-1, 1]) { pos.push(p.x + p.hz * u * ZONE_HALF, 0.045, p.z - p.hx * u * ZONE_HALF); aT.push(t); aU.push(u); aZ.push(Math.min(31, k)); aR.push(SWEET_HALF / ZONE_HALF); aM.push(m); } });
        for (let i = 0; i + 1 < G.length; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const e = lineSamples(ZONE_DEFS[k], 1)[0]; // beacons either side where it starts
      for (const sd of [1, -1]) { glow(e.x + e.hz * sd * (LANE + 0.8), 1.2, e.z - e.hx * sd * (LANE + 0.8), PAL.zone, 3.2); glow(e.x + e.hz * sd * (LANE + 0.8), 2.4, e.z - e.hx * sd * (LANE + 0.8), PAL.sweet, 2.4); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    for (const [nm, a] of [['aT', aT], ['aU', aU], ['aZ', aZ], ['aR', aR], ['aM', aM]]) g.setAttribute(nm, new THREE.Float32BufferAttribute(a, 1));
    g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { time: uTime, state: zoneState, zoneCol, sweetCol }),
      fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      vertexShader: `attribute float aT; attribute float aU; attribute float aZ; attribute float aR; attribute float aM; varying float vT; varying float vU; varying float vR; varying float vM; varying float vS;
        uniform float state[32];
        #include <fog_pars_vertex>
        void main() { vT = aT; vU = aU; vR = aR; vM = aM; vS = state[int(aZ + 0.5)]; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `uniform float time; uniform vec3 zoneCol; uniform vec3 sweetCol; varying float vT; varying float vU; varying float vR; varying float vM; varying float vS;${FILTER_GLSL}
        #include <fog_pars_fragment>
        void main() {
          float u = abs(vU);
          float rim = smoothstep(0.84, 0.95, u) * (1.0 - smoothstep(0.97, 1.0, u));
          float fill = 0.07 * (1.0 - u * 0.5);
          float sw = 1.0 - smoothstep(vR - 0.05, vR, u);
          float swRim = smoothstep(vR - 0.16, vR - 0.05, u) * sw;
          float chev = ddPulse(vM / 3.2 - time * 1.4 + u * 0.55, 0.03, 0.17, max(fwidth(vM) / 3.2 + fwidth(vU) * 0.55, 0.06)) * sw;
          float ends = smoothstep(0.0, 0.035, vT) * (1.0 - smoothstep(0.965, 1.0, vT));
          float lit = vS > 1.5 ? 1.0 + 0.25 * sin(time * 7.0) : vS > 0.5 ? 0.85 + 0.15 * sin(time * 3.0) : 0.5;
          vec3 c = zoneCol * (rim * 1.4 + fill) + sweetCol * (sw * 0.16 + swRim * 0.9 + chev * 0.55);
          c *= lit * ends;
          #ifdef USE_FOG
          float fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth); c *= 1.0 - fogF;
          #endif
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'zones'; mesh.renderOrder = 2; root.add(mesh);
  }

  // ---------------------------------------------------------------- the guide (the tutorial): big arrows into the next test
  // one leg of chevrons per test (pad.js LEGS), each its own mesh, shown one at a time (guide()); the chevrons run toward
  // the test, and a beacon of light stands at its entry
  const legMat = new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { time: uTime, col: { value: col('#ffd25a') } }),
    fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: THREE.DoubleSide,
    vertexShader: `attribute float aU; attribute float aM; attribute float aL; varying float vU; varying float vM; varying float vL;
      #include <fog_pars_vertex>
      void main() { vU = aU; vM = aM; vL = aL; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time; uniform vec3 col; varying float vU; varying float vM; varying float vL;${FILTER_GLSL}
      #include <fog_pars_fragment>
      void main() {
        float u = abs(vU), x = vM / 5.0 - u * 0.45;
        float chev = ddPulse(x, 0.0, 0.32, max(fwidth(vM) / 5.0 + fwidth(vU) * 0.45, 0.05)) * (1.0 - smoothstep(0.86, 1.0, u));
        float run = 0.55 + 0.45 * smoothstep(0.0, 1.0, fract(vM / 5.0 * 0.25 - time * 0.9) * 1.6 - 0.3);
        float ends = smoothstep(0.0, 4.0, vM) * (1.0 - smoothstep(vL - 3.0, vL, vM));
        vec3 c = col * chev * run * ends * 0.9;
        #ifdef USE_FOG
        float fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth); c *= 1.0 - fogF;
        #endif
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const legs = LEGS.map((L, k) => {
    const S = legSamples(L, 0.5), pos = [], aU = [], aM = [], aL = [], idx = []; let m = 0;
    const len = S.reduce((a, p, i) => a + (i ? Math.hypot(p.x - S[i - 1].x, p.z - S[i - 1].z) : 0), 0);
    S.forEach((p, i) => { if (i) m += Math.hypot(p.x - S[i - 1].x, p.z - S[i - 1].z); for (const u of [-1, 1]) { pos.push(p.x + p.hz * u * 2.4, 0.05, p.z - p.hx * u * 2.4); aU.push(u); aM.push(m); aL.push(len); } if (i + 1 < S.length) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    for (const [nm, a] of [['aU', aU], ['aM', aM], ['aL', aL]]) g.setAttribute(nm, new THREE.Float32BufferAttribute(a, 1));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, legMat); mesh.name = 'guide-' + (k + 1); mesh.renderOrder = 3; mesh.visible = false; mesh.frustumCulled = false; root.add(mesh);
    return mesh;
  });
  // the beacon: a tall ring of light, faint and fading upward, at the next test's entry
  const beacon = (() => {
    const g = new THREE.CylinderGeometry(2.6, 2.6, 16, 32, 1, true); g.translate(0, 8, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: { time: uTime, col: { value: col('#ffd25a') } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float vY; void main() { vY = position.y / 16.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float time; uniform vec3 col; varying float vY; void main() { float a = (1.0 - vY) * (1.0 - vY) * (0.42 + 0.12 * sin(time * 4.0)); gl_FragColor = vec4(col * a, 1.0); }',
    });
    const m = new THREE.Mesh(g, mat); m.name = 'guide-beacon'; m.visible = false; m.renderOrder = 4; root.add(m); return m;
  })();
  let guideAt = -1;
  const guide = (k) => {
    guideAt = k;
    legs.forEach((m, i) => { m.visible = i === k; });
    const T = TESTS[k]; beacon.visible = !!T; if (T) beacon.position.set(T.entry.x, 0, T.entry.z);
  };
  await step(0.5, 'the kit');

  // ---------------------------------------------------------------- what stands: one merged mesh, light baked in
  const B = [];
  const T4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
  // a part in the world: any geometry, turned (ry) and moved (x, y, z), one colour; emit: how much of it lights itself
  const put = (geo, hex, x, y, z, { ry = 0, emit = 0, k = 1, into = B } = {}) => {
    E.set(0, ry, 0); Q.setFromEuler(E); T4.compose(V.set(x, y, z), Q, S1); geo.applyMatrix4(T4);
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, nm = g.attributes.normal, n = p.count, c = new Float32Array(n * 3), cc = col(hex);
    let y0 = Infinity; for (let i = 0; i < n; i++) y0 = Math.min(y0, p.getY(i));
    for (let i = 0; i < n; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i); lit(px, py + 0.05, pz, nm.getX(i), nm.getY(i), nm.getZ(i), L3);
      const ao = 0.62 + 0.38 * clamp((py - y0) / 2.4, 0, 1);
      for (let q = 0; q < 3; q++) c[i * 3 + q] = cc[q === 0 ? 'r' : q === 1 ? 'g' : 'b'] * k * ((L3[q] * 1.25 + 0.05) * ao * (1 - emit) + emit * 1.8);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv');
    into.push(g); return g;
  };
  const box = (w, h, d, hex, x, y, z, o) => put(new THREE.BoxGeometry(w, h, d), hex, x, y + h / 2, z, o);
  const cyl = (r, h, hex, x, y, z, o = {}) => put(new THREE.CylinderGeometry(r * (o.top ?? 1), r, h, o.seg || 12), hex, x, y + h / 2, z, o);
  // the lot's wall: a concrete jersey barrier all the way round, its foot on the lot's edge
  const strips = []; // [ax, ay, az, bx, by, bz, colour]: the neon tubes (stripMaterial)
  {
    const prof = [[0, 0], [0.07, 0.25], [0.15, 0.82], [0.3, 0.9], [0.45, 0.82], [0.55, 0.25], [0.62, 0]];
    const path = []; const A = LOT, per = 2 * (A.ax - A.r) * 2 + 2 * (A.az - A.r) * 2 + 2 * Math.PI * A.r, nS = lite ? 200 : 340;
    // walk the rounded rectangle: points every per/nS, with the outward normal
    const at = (u) => { // u in [0, per)
      const L1 = 2 * (A.az - A.r), L2 = 2 * (A.ax - A.r), q = Math.PI * A.r / 2, segs = [['s', A.ax, -(A.az - A.r), 0, 1, L1], ['a', A.ax - A.r, A.az - A.r, 0, 0, q], ['s', A.ax - A.r, A.az, -1, 0, L2], ['a', -(A.ax - A.r), A.az - A.r, Math.PI / 2, 0, q], ['s', -A.ax, A.az - A.r, 0, -1, L1], ['a', -(A.ax - A.r), -(A.az - A.r), Math.PI, 0, q], ['s', -(A.ax - A.r), -A.az, 1, 0, L2], ['a', A.ax - A.r, -(A.az - A.r), 1.5 * Math.PI, 0, q]];
      for (const s of segs) { if (u <= s[5]) { if (s[0] === 's') { const x = s[1] + s[3] * u, z = s[2] + s[4] * u; return [x, z, s[4], -s[3]]; } const an = s[3] + u / A.r; return [s[1] + Math.cos(an) * A.r, s[2] + Math.sin(an) * A.r, Math.cos(an), Math.sin(an)]; } u -= s[5]; }
      return at(0);
    };
    for (let i = 0; i <= nS; i++) path.push(at((i % nS) / nS * per));
    const pos = [], nrm = [], idx = [], m = prof.length;
    for (const [x, z, nx, nz] of path) for (const [o, h] of prof) { pos.push(x + nx * o, h, z + nz * o); nrm.push(0, 1, 0); }
    for (let i = 0; i < nS; i++) for (let k = 0; k + 1 < m; k++) { const a = i * m + k, b = (i + 1) * m + k; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    put(g, '#9c96a6', 0, 0, 0);
    // a neon line along its top, cyan on the long sides warming to pink round the corners
    for (let i = 0; i < nS; i++) { const a = path[i], b = path[i + 1], corner = Math.abs(a[0]) > A.ax - A.r + 1 && Math.abs(a[1]) > A.az - A.r + 1; strips.push([a[0] + a[2] * 0.3, 0.92, a[1] + a[3] * 0.3, b[0] + b[2] * 0.3, 0.92, b[1] + b[3] * 0.3, corner ? PINK : CYAN]); }
  }
  // the floodlight masts behind the wall
  for (const [x, z] of perim) { const al = Math.abs(z) > 100; box(0.5, 18.2, 0.5, '#5a5a66', x, 0, z); box(al ? 3.4 : 0.5, 0.25, al ? 0.5 : 3.4, '#3a3a44', x, 18.4, z); box(al ? 3.4 : 0.4, 0.6, al ? 0.4 : 3.4, '#fff6e8', x, 18.6, z, { emit: 1 }); }
  // the skid pad's mast
  cyl(0.45, 14, '#6a6a76', SKIDPAD.x, 0, SKIDPAD.z, { top: 0.7 }); cyl(1.1, 0.35, '#fff6e8', SKIDPAD.x, 13.7, SKIDPAD.z, { emit: 1 });
  // the canopy: six pillars, the roof's slab and its fascia, a neon line under its long edges
  { const C = CANOPY, lw = longZ ? C.d : C.w, sw = longZ ? C.w : C.d;
    for (const [x, z] of C.pillars) box(C.pr * 1.8, C.h, C.pr * 1.8, '#7a7686', x, 0, z);
    box(C.w + (longZ ? 4 : 6), 0.55, C.d + (longZ ? 6 : 4), '#55515f', C.x, C.h, C.z);
    for (const sd of [-1, 1]) {
      if (longZ) { box(0.3, 0.9, C.d + 6.2, '#2e2b36', C.x + sd * (C.w / 2 + 2), C.h + 0.2, C.z); strips.push([C.x + sd * (C.w / 2 + 1.8), C.h - 0.08, C.z - lw / 2 - 3, C.x + sd * (C.w / 2 + 1.8), C.h - 0.08, C.z + lw / 2 + 3, sd < 0 ? CYAN : PINK]); }
      else { box(C.w + 6.2, 0.9, 0.3, '#2e2b36', C.x, C.h + 0.2, C.z + sd * (C.d / 2 + 2)); strips.push([C.x - lw / 2 - 3, C.h - 0.08, C.z + sd * (sw / 2 + 1.8), C.x + lw / 2 + 3, C.h - 0.08, C.z + sd * (sw / 2 + 1.8), sd < 0 ? CYAN : PINK]); }
    }
    for (let i = 0; i < 3; i++) for (const o of [-6, 6]) { const a = -16 + i * 16; box(1.2, 0.08, 1.2, '#fffaf0', C.x + (longZ ? o : a), C.h - 0.06, C.z + (longZ ? a : o), { emit: 1 }); }
  }
  // the gates: two posts across the line, a beam, neon down the posts' inner faces and along the beam
  GT.forEach((g, k) => {
    const c = k % 2 ? '#ff3fa4' : '#36f2ff', cc = col(c), h = GATES.h, s = GATES.span / 2, ry = Math.atan2(g.nx, g.nz);
    for (const sd of [-1, 1]) { box(0.6, h, 0.6, '#3a3844', g.x + g.nx * sd * s, 0, g.z + g.nz * sd * s, { ry }); box(0.14, h - 0.6, 0.1, c, g.x + g.nx * sd * (s - 0.33), 0.3, g.z + g.nz * sd * (s - 0.33), { ry, emit: 1, k: 1.2 }); }
    box(0.7, 0.7, GATES.span + 0.8, '#3a3844', g.x, h, g.z, { ry }); box(0.14, 0.1, GATES.span - 0.6, c, g.x, h - 0.05, g.z, { ry, emit: 1, k: 1.2 });
    for (let j = -2; j <= 2; j++) glow(g.x + g.nx * j * s * 0.4, h - 0.2, g.z + g.nz * j * s * 0.4, cc, 1.4);
  });
  // beyond the walls: the hangars to the north and the tower, the light in their doors and windows
  [[-140, LOT.az + 62, 100], [-20, LOT.az + 60, 90], [100, LOT.az + 64, 110]].forEach(([x, z, w], k) => {
    box(w, 20, 42, k % 2 ? '#4a4656' : '#524c5e', x, 0, z); box(w + 2, 2.5, 44, '#3a3644', x, 20, z);
    box(w * 0.7, 0.5, 0.3, '#ffd9a0', x, 12, z - 21.2, { emit: 1, k: 0.9 }); box(w * 0.7, 11, 0.2, '#2a2632', x, 0.5, z - 21.15);
    for (let j = 0; j < 6; j++) glow(x - w * 0.35 + j * w * 0.14, 22.8, z - 21, k % 2 ? PINK : CYAN, 1.8);
  });
  { const x = LOT.ax + 30, z = LOT.az + 50; box(7, 26, 7, '#5c586a', x, 0, z); box(11, 4.2, 11, '#1c2a3a', x, 26, z, { emit: 0.55, k: 0.9 }); box(12, 0.8, 12, '#3a3644', x, 30.2, z); glow(x, 32.5, z, col('#ff3030'), 3, 0.7); }
  // the yard's sheds beyond the south and west walls (low, lit doors), so the lot sits inside a place
  [[-120, -LOT.az - 34, 60, 0], [40, -LOT.az - 36, 70, 0], [-LOT.ax - 34, 40, 50, 1]].forEach(([x, z, w, side]) => {
    const W2 = side ? 24 : w, D2 = side ? w : 24; box(W2, 9, D2, '#4c4858', x, 0, z); box(W2 + 1.5, 1.2, D2 + 1.5, '#38343f', x, 9, z);
    const fx = side ? 1 : 0, fz = side ? 0 : 1; box(side ? 0.3 : w * 0.5, 4, side ? w * 0.5 : 0.3, '#ffd9a0', x + fx * (W2 / 2 + 0.1), 0.6, z + fz * (D2 / 2 + 0.1), { emit: 0.8, k: 0.8 });
  });
  // the lot's edge lights: low amber glows along the wall's foot every 20 m
  for (let x = -LOT.ax + LOT.r; x <= LOT.ax - LOT.r; x += 20) for (const sz of [-1, 1]) glow(x, 0.35, sz * (LOT.az - 1.2), col('#ffb040'), 0.9);
  {
    const mesh = new THREE.Mesh(mergeFlat(B), new THREE.MeshBasicMaterial({ vertexColors: true })); mesh.name = 'structures'; root.add(mesh);
  }
  // the neon tubes: ribbons whose top edge never drops under a pixel and a half (world.js stripMaterial)
  {
    const pos = [], side = [], cl = [];
    for (const [ax, ay, az, bx, by, bz, c] of strips) { const h = 0.07, k = 1.7; for (const [x, y, z, s] of [[ax, ay, az, 0], [bx, by, bz, 0], [bx, by + h, bz, 1], [ax, ay, az, 0], [bx, by + h, bz, 1], [ax, ay + h, az, 1]]) { pos.push(x, y, z); side.push(s); cl.push(c.r * k, c.g * k, c.b * k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    const mat = stripMaterial(uPx, 0.07); mat.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, mat); m.name = 'neon'; m.frustumCulled = false; root.add(m);
  }
  // the kit, instanced (scenery/props.js): tyre stacks round the skid pad's mast and along the sweeper's tyre wall, the
  // work-light towers, the lamp posts; outside the walls the yard's things: tyre stacks, barriers, pallets, cable
  // spools, a forklift, flag poles behind the start
  {
    const tyre = [];
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; tyre.push([SKIDPAD.x + Math.cos(a) * 2.1, SKIDPAD.z + Math.sin(a) * 2.1, a, 1]); }
    for (let k = 0; k + 1 < TYRE_WALL_PTS.length; k++) { const [ax, az] = TYRE_WALL_PTS[k], [bx, bz] = TYRE_WALL_PTS[k + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.7); for (let i = 0; i < n; i++) tyre.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n, i * 0.7, 1]); }
    const out = (x, z) => lotDist(x, z) < -2.5; // (only outside the wall: nothing here the car can reach)
    const yard = [[-LOT.ax - 6, -60], [-LOT.ax - 6, -48], [LOT.ax + 6, 90], [LOT.ax + 6, 100], [60, LOT.az + 8], [72, LOT.az + 8], [-60, -LOT.az - 7], [-48, -LOT.az - 7], [150, -LOT.az - 6], [162, -LOT.az - 6]];
    for (const [x, z] of yard) if (out(x, z)) for (let j = 0; j < 3; j++) tyre.push([x + j * 1.3, z, j, 1]);
    D.place(ctx, 'tyres', K.tyres(4), tyre, { audit: false });
    const kerbTint = col('#ffffff');
    D.place(ctx, 'light-towers', K.lightTower(), WORKLIGHTS.map(([x, z, ry]) => [x, z, ry, 1, kerbTint]), { audit: false });
    D.place(ctx, 'lamp-posts', K.lightPost(), LAMPPOSTS.map(([x, z]) => [x, z, 0, 1]), { audit: false });
    const bar = []; for (let x = -170; x <= -30; x += 3.2) if (out(x, -LOT.az - 4)) bar.push([x, -LOT.az - 4, 0, 1]);
    for (let z = -100; z <= 0; z += 3.2) if (out(LOT.ax + 4, z)) bar.push([LOT.ax + 4, z, Math.PI / 2, 1]);
    D.place(ctx, 'barriers', K.barrier(), bar, { audit: false });
    D.place(ctx, 'pallets', K.pallets(0), [[LOT.ax + 14, 60, 0.2, 1], [LOT.ax + 14, 66, -0.1, 1], [-LOT.ax - 14, -20, 1.4, 1], [30, LOT.az + 14, 0, 1]].filter(([x, z]) => out(x, z)), { audit: false });
    D.place(ctx, 'spools', K.spool(), [[LOT.ax + 12, 74, 0, 1], [-LOT.ax - 12, -10, 0, 1], [36, LOT.az + 15, 0, 1]].filter(([x, z]) => out(x, z)), { audit: false });
    D.place(ctx, 'forklift', K.forklift(), [[LOT.ax + 16, 50, Math.PI / 2, 1]].filter(([x, z]) => out(x, z)), { audit: false });
    D.place(ctx, 'flags', K.flagPole(), [-176, -168, -160, -152, -144].map((x) => [x, -LOT.az - 5, 0, 1]).filter(([x, z]) => out(x, z)), { audit: false });
  }
  // the curbs inside the bends of tests 1, 2 and 5 (as pad.js hears them): red and white blocks
  {
    const parts = [], KC = LOOK.road.kerb;
    for (const Kb of KERBS) {
      const n = Math.max(4, Math.ceil(Math.abs(Kb.da) * Kb.r1 / 1.5));
      for (let i = 0; i < n; i++) {
        const a0 = Kb.a0 + Kb.da * i / n, a1 = Kb.a0 + Kb.da * (i + 1) / n, P2 = (a, r) => [Kb.c[0] + Math.cos(a) * r, Kb.c[1] + Math.sin(a) * r];
        const [x0, z0] = P2(a0, Kb.r1), [x1, z1] = P2(a0, Kb.r0), [x2, z2] = P2(a1, Kb.r0), [x3, z3] = P2(a1, Kb.r1), h0 = 0.07, h1 = 0.02;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, h1, z0, x1, h0, z1, x2, h0, z2, x0, h1, z0, x2, h0, z2, x3, h1, z3], 3)); g.computeVertexNormals();
        put(g, i % 2 ? KC[1] : KC[0], 0, 0, 0, { into: parts });
      }
    }
    const m = new THREE.Mesh(mergeFlat(parts), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.name = 'kerbs'; root.add(m);
  }
  // the far city's skyline all round, at dusk
  D.skyline(ctx, { r: 1600, base: -20, height: 230, rep: 6, seed: 23, lit: 0.28 });
  await step(0.75, 'the sky');
  // ---------------------------------------------------------------- the glows: one draw of additive points
  const glowMat = glowMaterial(uTime, true);
  {
    const n = glows.length / 8, pos = new Float32Array(n * 3), c = new Float32Array(n * 3), sz = new Float32Array(n), bl = new Float32Array(n);
    for (let i = 0; i < n; i++) { const o = i * 8; pos.set([glows[o], glows[o + 1], glows[o + 2]], i * 3); c.set([glows[o + 3], glows[o + 4], glows[o + 5]], i * 3); sz[i] = glows[o + 6]; bl[i] = glows[o + 7]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1)); g.setAttribute('aBlink', new THREE.BufferAttribute(bl, 1));
    const pts = new THREE.Points(g, glowMat); pts.name = 'glows'; pts.frustumCulled = false; pts.renderOrder = 3; root.add(pts);
  }
  root.userData.glowMat = glowMat;

  // ---------------------------------------------------------------- the sky (the course's sky shader, its simple form)
  const SK = LOOK.sky;
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { time: uTime, stars: { value: 1 } }, depthWrite: false, side: THREE.BackSide, fog: false,
    vertexShader: `varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform float time; uniform float stars; varying vec3 vDir;
      const vec3 SUN = normalize(vec3(${sun.x.toFixed(4)}, ${sun.y.toFixed(4)}, ${sun.z.toFixed(4)}));
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec3 d = normalize(vDir); float h = d.y, sa = max(dot(d, SUN), 0.0);
        vec3 c = mix(${g3(PAL.horizonAway)}, ${g3(PAL.sky)}, smoothstep(-0.02, 0.28, h));
        c = mix(c, ${g3(PAL.zenith)}, smoothstep(0.28, 0.9, h));
        c = mix(c, ${g3(PAL.horizonSun)}, clamp(pow(sa, 5.0) * (1.0 - smoothstep(-0.05, 0.5, h)) * 1.1, 0.0, 1.0));
        c += ${g3(PAL.sunLight)} * pow(sa, 60.0) * 0.8;
        float az = atan(d.x, d.z);
        float n = vn(vec2((az + time * 0.0025) * 6.0, d.y * 38.0)) * 0.6 + vn(vec2((az + time * 0.0025) * 17.0, d.y * 90.0)) * 0.4;
        float cl = smoothstep(0.55, 0.8, n) * smoothstep(0.02, 0.07, d.y) * (1.0 - smoothstep(0.12, 0.26, d.y));
        c = mix(c, mix(${g3(PAL.zenith)} * 1.2 + vec3(0.03, 0.0, 0.05), ${g3(PAL.horizonSun)} * 1.1, pow(sa, 3.0) * 0.9 + 0.1), cl * ${SK.clouds.toFixed(3)});
        float ang = acos(clamp(dot(d, SUN), -1.0, 1.0)), R = ${SK.disc.toFixed(4)};
        if (ang < R && d.y > -0.02) { float y = (d.y - SUN.y) / R; float cut = y < 0.15 ? step(0.5 + y * 0.9, fract(y * 7.0 + 0.3)) : 1.0;
          vec3 sc = mix(vec3(1.0, 0.24, 0.42), ${g3(PAL.sunCore)}, smoothstep(-0.9, 0.8, y)); c = mix(c, sc * 1.45, cut * (1.0 - smoothstep(R * 0.96, R, ang))); }
        vec2 sp = floor(vec2(az * 260.0, d.y * 260.0));
        c += vec3(0.9, 0.85, 1.0) * step(0.9965, h1(sp)) * smoothstep(0.18, 0.6, d.y) * (0.6 + 0.4 * sin(time * 2.0 + h1(sp + 3.0) * 40.0)) * ${SK.stars.toFixed(3)} * stars;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), skyMat); sky.name = 'sky'; sky.renderOrder = -2; sky.frustumCulled = false;
  root.add(sky); root.userData.skyMat = skyMat;
  for (const o of root.children) if (o.userData.mirror === undefined) o.userData.mirror = 0;

  // ---------------------------------------------------------------- the light where the car is (a grid, from the bake)
  const LC = 4, LX0 = -LOT.ax - 8, LZ0 = -LOT.az - 8, LNX = Math.ceil((2 * LOT.ax + 16) / LC) + 1, LNZ = Math.ceil((2 * LOT.az + 16) / LC) + 1, LGRID = new Float32Array(LNX * LNZ * 3);
  for (let j = 0; j < LNZ; j++) for (let i = 0; i < LNX; i++) { lit(LX0 + i * LC, 0.6, LZ0 + j * LC, 0, 1, 0, L3); LGRID.set(L3, (j * LNX + i) * 3); }
  const sample = (x, z, out) => {
    const fx = clamp((x - LX0) / LC, 0, LNX - 1.001), fz = clamp((z - LZ0) / LC, 0, LNZ - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    for (let c = 0; c < 3; c++) { const a = LGRID[(j * LNX + i) * 3 + c], b = LGRID[(j * LNX + i + 1) * 3 + c], d = LGRID[((j + 1) * LNX + i) * 3 + c], e = LGRID[((j + 1) * LNX + i + 1) * 3 + c]; out[c] = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v; }
    return out;
  };

  // ---------------------------------------------------------------- the world's pass before the picture (post.js)
  const v2 = new THREE.Vector2();
  const pre = (renderer, scene, camera) => {
    if (!root.parent || !root.visible) return false;
    uPx.value = camera.isPerspectiveCamera ? 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, renderer.getDrawingBufferSize(v2).y) : uPx.value;
    return true;
  };
  await step(1, 'ready');

  const fog = { color: PAL.fog.clone(), density: LOOK.fogDensity };
  return {
    root, fog, look: LOOK, lamps, zoneState: zoneState.value, detail: 'full', noReflect: ctx.noReflect, pre, uPx,
    car: null, // the car whose light lightAt gives (proving.js sets it)
    setZoneColors(z, sw) { zoneCol.value.copy(z); sweetCol.value.copy(sw); },
    focus() {},
    update(t) { uTime.value = t; },
    // 12-03 the tutorial's guide: the arrows into test k + 1 and its beacon (-1: none)
    guide, get guideAt() { return guideAt; },
    lightAt(i, out) { const c = this.car; return c ? sample(c.x, c.z, out) : sample(SPAWN.x, SPAWN.z, out); },
    lightAtXZ: sample,
    // kit placed later (the cones and drums, proving.js): instanced, its light baked like everything here
    place(name, geo, items, opts = {}) { return D.place(ctx, name, geo, items, Object.assign({ audit: false }, opts)); },
    setPixelRatio(pr) { glowMat.uniforms.scale.value = pr; },
    titleShot: null, hAt: () => 0,
    dispose() {
      root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) m.dispose(); });
      for (const t of disposables) t.dispose();
      if (PRE.fn === pre) PRE.fn = null;
    },
    audit() { return { placed: ctx.placed.length, scenery: [], nan: 0 }; },
  };
}

// a non-indexed merge of position, colour and the ground's albedo (where every part has it)
function mergeFlat(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g)), out = new THREE.BufferGeometry();
  for (const nm of ['position', 'color', 'aAlb']) {
    if (!parts.every((g) => g.attributes[nm])) continue;
    const size = parts[0].attributes[nm].itemSize, total = parts.reduce((a, g) => a + g.attributes[nm].count, 0), arr = new Float32Array(total * size);
    let o = 0; for (const g of parts) { arr.set(g.attributes[nm].array, o); o += g.attributes[nm].array.length; }
    out.setAttribute(nm, new THREE.BufferAttribute(arr, size));
  }
  for (const g of parts) g.dispose();
  out.computeBoundingSphere();
  return out;
}
