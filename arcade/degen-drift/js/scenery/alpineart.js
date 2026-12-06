// DEGEN DRIFT: the mountain's materials and painted art (ruling 54, the mountain showpiece: "A mountain range has more
// unique elements within it. Create more awesomeness."). Everything here is made at load: shaders that paint rock,
// strata, snow and forest floor per pixel from the land's own shape, one canvas atlas of trees and undergrowth, water
// that runs, mist that lies in the valleys. Nothing is downloaded.
//   terrainMaterial  the land: forest floor, scree, layered rock on the steep, snow patches high up, gravel shoulders,
//                    far forest painted where the tree cards stop, relief lit from the low sun's side, valley mist
//   foliage          the atlas (eight trees, undergrowth, a deer) and its material: edges by alpha-to-coverage with a
//                    sharpened alpha (no shimmer), wind in the vertex shader, the warm and cool rims from the world's
//                    own sun and moon whichever way a card is turned
//   rockMaterial     strata, joints and lichen for every rock mesh; drill marks, bolted mesh and masonry on cut faces
//   rangeMaterial    the far ranges: lit and shadowed faces, snowfields and couloirs, forest feet, haze
//   riverMaterial / fallMaterial / mistMaterial   water that runs, falls and hangs
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';
import { FILTER_GLSL } from './city.js?v=1.2.8';
import { photoSet } from './phototex.js?v=1.2.8';

const g3 = (c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
const C = (h) => new THREE.Color(h);
const f = (n, d = 4) => Number(n).toFixed(d);
const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// the colours of the mountain under its own light (albedo; the world's baked light multiplies them)
export const COL = {
  soil: C('#3a2e26'), needle: C('#6a5238'), moss: C('#44683a'), meadow: C('#5a7a3c'), gravel: C('#77727c'),
  rockD: C('#3e4252'), rockL: C('#9a98a6'), rockW: C('#b9a79c'), snow: C('#e4ebfa'), lichen: C('#8a9a5a'), forest: C('#1c3a30'),
};

// ---------------------------------------------------------------- valley mist (GLSL every alpine shader shares)
// Below mistY the air thickens with depth and with distance, and it drifts; above it nothing. Returns 0..1 to mix the
// mist's colour over the surface before the world's own fog. read: sample the drifting field (0: a steady 0.7).
export const MIST = (A, read = true) => `
float alpMist(vec3 wp, float dist) {
  float below = clamp((${f(A.mistY, 2)} - wp.y) / ${f(A.mistH, 2)}, 0.0, 1.0);
  ${read ? 'float n = texture2D(grain, wp.xz * 0.0031 + vec2(time * 0.004, time * 0.0022)).g + 0.35 * texture2D(grain, wp.xz * 0.011 - vec2(time * 0.006, 0.0)).g;' : 'float n = 0.62;'}
  return (1.0 - exp(-dist * ${f(A.mistK, 5)} * below * below * (0.25 + 1.3 * n))) * ${f(A.mistMax, 3)};
}
const vec3 ALP_MIST = ${g3(A.mistCol)};
`;

// ---------------------------------------------------------------- the land
// attributes: color (the baked light alone: the region paints white while the land is made), normal, aG (height over
// the road's membrane, distance from the road's wall, how much forest stands here 0..1), aB (meadow 0..1, wet 0..1)
// hi: the high tier's extra reads (relief from two fields, strata bands, the far forest's crowns)
export function terrainMaterial(ctx, A, { hi = true } = {}) {
  const sun = ctx.sun, sh = new THREE.Vector2(sun.x, sun.z).normalize(), sz = { tier: ctx.tier };
  const PG = photoSet('forest_ground_04', sz), PR = photoSet('aerial_rocks_02', sz), PC = photoSet('cliff_side', sz), PL = hi ? photoSet('forest_leaves_02', sz) : PG, PV = hi ? photoSet('gravel_floor_02', sz) : PG, PN = hi ? photoSet('snow_02', sz) : PG;
  const uPA = { value: new THREE.Vector3() }, uPB = { value: new THREE.Vector3() };
  ctx.onFrame.push(() => { uPA.value.set(PG.on.value, PR.on.value, PC.on.value); uPB.value.set(hi ? PL.on.value : 0, hi ? PV.on.value : 0, hi ? PN.on.value : 0); });
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime, tG: { value: PG.diff }, tGN: { value: PG.nor }, tR: { value: PR.diff }, tRN: { value: PR.nor }, tC: { value: PC.diff }, tL: { value: PL.diff }, tV: { value: PV.diff }, tS: { value: PN.diff }, uPA, uPB }), fog: true,
    vertexShader: `attribute vec3 color; attribute vec3 aG; attribute vec2 aB; varying vec3 vLight; varying vec3 vN; varying vec3 vW; varying vec3 vG; varying vec2 vB;
      #include <fog_pars_vertex>
      void main() { vLight = color; vN = normal; vG = aG; vB = aB; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform sampler2D tG; uniform sampler2D tGN; uniform sampler2D tR; uniform sampler2D tRN; uniform sampler2D tC; uniform sampler2D tL; uniform sampler2D tV; uniform sampler2D tS; uniform vec3 uPA; uniform vec3 uPB; uniform float time; varying vec3 vLight; varying vec3 vN; varying vec3 vW; varying vec3 vG; varying vec2 vB;${SAFE}
      #include <fog_pars_fragment>
      ${MIST(A, hi)}
      const vec2 LH = vec2(${f(sh.x)}, ${f(sh.y)});
      void main() {
        vec3 N = normalize(vN); vec2 p = vW.xz; float dist = length(vW - cameraPosition);
        float n1 = texture2D(grain, p * 0.0113).g, n2 = texture2D(grain, p * 0.061 + 0.37).g; vec4 fg = texture2D(grain, p * 0.47);
        float nearK = 1.0 - smoothstep(70.0, 240.0, dist); fg = mix(vec4(0.5), fg, nearK); // the finest grain settles to its mean far off (it shimmered at a grazing look)
        float slope = 1.0 - N.y + (n2 - 0.5) * 0.11, rel = vG.x, edge = vG.y;
        // the forest's floor: soil and needle litter, moss in patches; meadow where the land is open and gentle
        vec3 fl = mix(${g3(COL.soil)}, ${g3(COL.needle)}, smoothstep(0.3, 0.7, n2 + (fg.g - 0.5) * 0.5));
        fl = mix(fl, ${g3(COL.moss)}, smoothstep(0.46, 0.6, n1 + (fg.g - 0.5) * 0.35) * 0.85);
        fl = mix(fl, ${g3(COL.meadow)} * (0.8 + 0.4 * n2), vB.x * smoothstep(0.25, 0.5, n1 * 0.6 + fg.g * 0.5 + vB.x * 0.3));
        fl *= 0.62 + 0.7 * fg.r;
        float pRelief = 1.0;
        if (uPA.x > 0.5) { vec2 gq = p * 0.23; fl = mix(fl, ${hi ? 'mix(texture2D(tG, gq).rgb, texture2D(tG, gq * 0.23 + 0.4).rgb, 0.4)' : 'texture2D(tG, gq).rgb'} * (0.62 + 0.5 * n2) * (0.8 + 0.4 * n1), 0.85);${hi ? ' vec3 gn = texture2D(tGN, gq).rgb; pRelief = clamp(1.0 + ((gn.x - 0.5) * LH.x + (gn.y - 0.5) * LH.y) * 2.2, 0.4, 1.7);' : ''} }
        if (uPB.x > 0.5) fl = mix(fl, texture2D(tL, p * 0.19 + 0.37).rgb * 0.9, 0.7 * smoothstep(0.4, 0.62, n1 + (fg.g - 0.5) * 0.3) * (1.0 - vB.x));
        // scree below the rock, then the rock itself in layers: bands of harder and softer stone, a dark line under each ledge
        float rockK = smoothstep(0.2, 0.31, slope), scree = smoothstep(0.12, 0.2, slope) * (1.0 - rockK);
        float sy = vW.y * 0.21 + n2 * 1.1 + n1 * 2.6, lw = max(fwidth(sy), 0.02);
        float ledge = (1.0 - smoothstep(0.0, 0.07 + lw, abs(fract(sy) - 0.5))) * clamp(0.06 / lw, 0.0, 1.0);
${hi ? `        float band = texture2D(grain, vec2(n1 * 0.21 + 0.13, sy * 0.137)).g;` : `        float band = n2;`}
        vec3 rock = mix(${g3(COL.rockD)}, ${g3(COL.rockL)}, smoothstep(0.3, 0.75, band)) * (0.62 + 0.7 * fg.r) * (1.0 - 0.42 * ledge);
        rock = mix(rock, ${g3(COL.lichen)} * 0.6, smoothstep(0.6, 0.75, fg.g) * (1.0 - smoothstep(60.0, 110.0, rel)) * 0.35);
        if (uPA.y > 0.5) { vec2 rq = p * 0.16; vec3 rk = ${hi ? 'mix(texture2D(tR, rq).rgb, texture2D(tR, rq * 0.21 + 0.6).rgb, 0.4)' : 'texture2D(tR, rq).rgb'} * (0.75 + 0.5 * n1); rk = mix(rk, vec3(dot(rk, vec3(0.333))), 0.3); vec3 rn = ${hi ? 'texture2D(tRN, rq).rgb' : 'vec3(0.5)'}; rock = mix(rock, rk * (0.75 + 0.5 * band) * (1.0 - 0.3 * ledge) * clamp(1.0 + ((rn.x - 0.5) * LH.x + (rn.y - 0.5) * LH.y) * 2.2, 0.4, 1.7), 0.8); }
        if (uPA.z > ${hi ? '0.5' : '2.0'}) { vec2 sq = vec2(dot(p, normalize(vec2(-N.z, N.x) + vec2(1e-4, 0.0))), vW.y) * 0.14; rock = mix(rock, texture2D(tC, sq).rgb * (0.8 + 0.4 * band), 0.8 * smoothstep(0.42, 0.6, slope)); }
        vec3 screeC = ${g3(COL.rockL)} * (0.42 + 0.75 * fg.r * fg.g + 0.2 * n2); if (uPA.y > ${hi ? '0.5' : '2.0'}) screeC = mix(screeC, texture2D(tR, p * 0.31 + 0.2).rgb * 0.95, 0.8);
        vec3 alb = mix(fl * pRelief, screeC, scree);
        alb = mix(alb, rock, rockK);
        // snow: patches high up that thin out down the slope, never on the steep
        float sn = (rel - ${f(A.snow0, 1)}) / ${f(A.snowSpan, 1)} + (n1 - 0.5) * 1.1 + (n2 - 0.5) * 0.55 - slope * 1.9;
        float snowK = smoothstep(0.0, 0.07, sn);
        vec3 snowC = ${g3(COL.snow)} * (0.86 + 0.2 * fg.r); if (uPB.z > 0.5) snowC = mix(snowC, texture2D(tS, p * 0.17).rgb * 1.05, 0.7);
        alb = mix(alb, snowC, snowK);
        // the shoulder: gravel out to a few metres from the wall, damp and dark where water seeps (aB.y)
        vec3 gravC = ${g3(COL.gravel)} * (0.5 + 0.9 * fg.r); if (uPB.y > 0.5) gravC = mix(gravC, texture2D(tV, p * 0.33).rgb * 0.9, 0.85);
        alb = mix(alb, gravC, (1.0 - smoothstep(1.2, 4.2 + 2.0 * n2, edge)) * 0.9);
        alb *= 1.0 - 0.45 * vB.y;
        // far forest: where the tree cards stop the slopes are painted with crowns (a dark field, tops catching light)
        float forest = vG.z * smoothstep(${f(A.treeFar * 0.75, 1)}, ${f(A.treeFar * 1.15, 1)}, edge) * (1.0 - snowK) * (1.0 - rockK * 0.8);
${hi ? `        // (the lookup turned and bent so the texture's own grid never shows, and settling to its mean far off)
        float crowns = texture2D(grain, vec2(p.x * 0.158 - p.y * 0.105, p.x * 0.105 + p.y * 0.158) + n2 * 0.5).g;
        alb = mix(alb, ${g3(COL.forest)} * (0.45 + 1.5 * mix(0.45, smoothstep(0.45, 0.8, crowns), 1.0 - smoothstep(260.0, 620.0, dist))), forest * smoothstep(0.3, 0.5, vG.z + (n2 - 0.5) * 0.6));` : `        alb = mix(alb, ${g3(COL.forest)} * (0.6 + 0.9 * fg.g), forest * smoothstep(0.3, 0.5, vG.z + (n2 - 0.5) * 0.6));`}
        // under the trees that do stand the floor is in their shade
        alb *= 1.0 - 0.3 * vG.z * (1.0 - smoothstep(${f(A.treeFar * 0.75, 1)}, ${f(A.treeFar * 1.15, 1)}, edge));
        // relief: the land's small shapes lit from the low sun's side
${hi ? `        float b2 = texture2D(grain, (p + LH * 1.5) * 0.061 + 0.37).g, bf = texture2D(grain, (p + LH * 0.22) * 0.47).g;
        float relief = 1.0 + (n2 - b2) * 2.4 * (0.35 + 0.65 * nearK) + (fg.g - mix(0.5, bf, nearK)) * 1.5 * (1.0 - 0.6 * snowK);` : `        float relief = 0.86 + 0.3 * n2;`}
        vec3 col = alb * vLight * clamp(relief, 0.35, 1.9);
        col = mix(col, ALP_MIST, alpMist(vW, dist));
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---------------------------------------------------------------- the atlas: every plant on one canvas
// Each cell is painted neutral (its own colours under an even sky, darker underneath and in the heart): the warm and
// cool rims and the baked light come from the world. Cells: [x, y, w, h] in 1024ths (halved on the low tier).
export const CELL = {
  spruce: [0, 0, 256, 512], pine: [256, 0, 256, 512], larch: [512, 0, 256, 512], birch: [768, 0, 256, 512],
  fir: [0, 512, 128, 256], young: [128, 512, 128, 256], snag: [256, 512, 128, 256], sapling: [384, 512, 128, 256],
  juniper: [512, 512, 256, 256], bush: [768, 512, 256, 256],
  fern: [0, 768, 128, 128], grass: [128, 768, 128, 128], tallgrass: [256, 768, 128, 128], fireweed: [384, 768, 128, 128], daisy: [512, 768, 128, 128], stump: [640, 768, 128, 128],
  bracken: [0, 896, 128, 128], berry: [128, 896, 128, 128], reeds: [256, 896, 128, 128], heather: [384, 896, 128, 128], rootwad: [512, 896, 128, 128], sedge: [640, 896, 128, 128],
  deer: [768, 768, 256, 256],
};
const jit = (R, a) => (R() - 0.5) * 2 * a;
// many short strokes in one path per colour (a canvas strokes one long path far faster than ten thousand short ones)
function strokes(g, col, w, segs) { if (!segs.length) return; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < segs.length; i += 4) { g.moveTo(segs[i], segs[i + 1]); g.lineTo(segs[i + 2], segs[i + 3]); } g.stroke(); }
function trunk(g, cx, y1, y0, w1, w0, col, hi, R, bend = 0) {
  g.fillStyle = col; g.beginPath(); g.moveTo(cx - w1, y1);
  const N = 10, L = [], Rr = [];
  for (let k = 0; k <= N; k++) { const t = k / N, y = y1 + (y0 - y1) * t, w = w1 + (w0 - w1) * Math.pow(t, 0.8), x = cx + Math.sin(t * 3.1) * bend + jit(R, 0.4); L.push([x - w, y]); Rr.push([x + w, y]); }
  for (const p of L) g.lineTo(p[0], p[1]); for (const p of Rr.reverse()) g.lineTo(p[0], p[1]); g.closePath(); g.fill();
  if (hi) { const s = []; for (let k = 0; k < 26; k++) { const t = R(), y = y1 + (y0 - y1) * t, w = w1 + (w0 - w1) * t, x = cx + Math.sin(t * 3.1) * bend + jit(R, w * 0.7); s.push(x, y, x + jit(R, 0.6), y - 5 - R() * 9); } strokes(g, hi, 1.1, s); }
}
// a conifer: tiers of boughs from the trunk, needles hanging from each; o: cols [heart, low, mid, top], tiers, spread,
// base (where the crown starts, share of the height), shape (how fast it narrows), droop, thin (0 dense .. 1 airy), snow
function conifer(g, X, Y, W, H, R, o) {
  const cx0 = X + W / 2, y1 = Y + H - 2, y0 = Y + 5, hh = y1 - y0, sc = W / 256, tw = W * (o.trunkW || 0.03), leanX = jit(R, W * 0.045);
  let cx = cx0;
  trunk(g, cx, y1, y0 + hh * 0.05, tw, 0.8 * sc, o.trunk || '#2a1e1c', o.bark || '#4a3830', R, leanX * 0.6);
  { const dead = []; for (let k = 0; k < 7; k++) { const y = y1 - hh * (0.03 + o.base * 0.9 * R() + 0.04), sd = k % 2 ? 1 : -1, len = W * (0.1 + R() * 0.16); dead.push(cx, y, cx + sd * len, y + len * (0.1 + R() * 0.35)); if (R() < 0.5) dead.push(cx + sd * len * 0.6, y + len * 0.15, cx + sd * len * 0.75, y + len * 0.5); } g.lineCap = 'round'; strokes(g, '#5a5048', 1.6 * sc, dead); }
  const yb = y1 - hh * o.base, hwAt = (f) => W * o.spread * Math.pow(1 - f, o.shape) + 2.5 * sc;
  if (o.thin < 0.5) { // the heart: a dark body the boughs stand on
    g.fillStyle = o.cols[0]; g.beginPath(); g.moveTo(cx, y0 + 4 * sc);
    for (let k = 0; k <= 22; k++) { const f = 1 - k / 22, y = yb - (yb - y0) * f; g.lineTo(cx + leanX * f * f + hwAt(f) * (0.6 + jit(R, 0.14)), y + jit(R, 3 * sc)); }
    for (let k = 22; k >= 0; k--) { const f = 1 - k / 22, y = yb - (yb - y0) * f; g.lineTo(cx + leanX * f * f - hwAt(f) * (0.6 + jit(R, 0.14)), y + jit(R, 3 * sc)); }
    g.closePath(); g.fill();
  }
  g.lineCap = 'round';
  for (let t = 0; t < o.tiers; t++) {
    const f = t / (o.tiers - 1), yT = yb - (yb - y0 - 6 * sc) * f + jit(R, 4 * sc), hw = hwAt(f) * (0.84 + R() * 0.3), nB = Math.max(3, Math.round(o.boughs * (1 - f * 0.6)));
    const sideK = [R() < 0.14 ? 0.35 : 0.72 + R() * 0.42, R() < 0.14 ? 0.35 : 0.72 + R() * 0.42]; cx = cx0 + leanX * f * f;
    const S = [[], [], [], []], wood = [];
    for (let pass = 0; pass < 2; pass++) for (let b = 0; b < nB; b++) {
      const u = ((b + R()) / nB * 2 - 1) * (pass ? 1 : 0.9), au = Math.abs(u), reach = Math.min(hw * (0.3 + 0.7 * au) * (0.85 + R() * 0.3) * sideK[u < 0 ? 0 : 1], W * 0.49 - Math.abs(leanX));
      const xe = cx + Math.sign(u) * reach, ye = yT + o.droop * reach * (0.55 + R() * 0.3) + jit(R, 3 * sc), xm = cx + Math.sign(u) * reach * 0.5, ym = yT - (o.lift || 6) * sc * (1 - f * 0.5) + (ye - yT) * 0.25;
      const K = Math.max(4, Math.round(reach / (2.6 * sc)));
      let px = cx, py = yT - (o.lift || 6) * sc;
      for (let k = 1; k <= K; k++) {
        const q = k / K, x = (1 - q) * (1 - q) * cx + 2 * q * (1 - q) * xm + q * q * xe, y = (1 - q) * (1 - q) * (yT - (o.lift || 6) * sc) + 2 * q * (1 - q) * ym + q * q * ye;
        if (o.thin > 0.3) wood.push(px, py, x, y);
        const nl = o.needle * sc * (0.55 + 0.6 * q) * (0.8 + R() * 0.5), nn = o.thin > 0.5 ? 2 : 3;
        for (let m = 0; m < nn; m++) { const a = Math.PI / 2 + Math.sign(u) * (0.25 + R() * 0.7) * (m === 0 ? -0.6 : 1) + jit(R, 0.3), sh = m === 0 ? (pass ? 3 : 2) : pass ? (R() < 0.6 ? 2 : 1) : 1; S[sh].push(x, y, x + Math.cos(a) * nl, y + Math.sin(a) * nl * (m === 0 ? -0.55 : 1)); }
        px = x; py = y;
      }
    }
    if (wood.length) strokes(g, o.bark || '#3a2a26', 1.2 * sc, wood);
    for (let sh = 1; sh < 4; sh++) strokes(g, o.cols[sh], (o.thin > 0.5 ? 1.5 : 2.3) * sc, S[sh]);
    if (o.snow && t > 1) { g.fillStyle = `rgba(232,238,252,${o.snow})`; for (let k = 0; k < 5; k++) { const u = jit(R, 0.75); g.beginPath(); g.ellipse(cx + u * hw, yT - 2 * sc + Math.abs(u) * o.droop * hw * 0.5, hw * 0.2 + 2 * sc, 2.4 * sc, u * 0.5, 0, 7); g.fill(); } }
  }
}
// leaves in sprays: many small ellipses round points along drooping twigs (birch, bush, juniper's scales)
function sprays(g, pts, cols, r, R, n = 5, sq = 0.7) { for (let c = 0; c < cols.length; c++) { g.fillStyle = cols[c]; g.beginPath(); for (const [x, y, k] of pts) for (let m = 0; m < n; m++) { if ((m + k) % cols.length !== c) continue; const a = R() * 6.28, d = R() * r * 2.4, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.8; g.moveTo(px + r, py); g.ellipse(px, py, r * (0.7 + R() * 0.6), r * sq * (0.7 + R() * 0.6), a, 0, 6.3); } g.fill(); } }
// an old pine: a long bare trunk (orange high up), a few heavy limbs, the needles in flat clouds
function oldPine(g, X, Y, W, H, R) {
  const cx = X + W / 2 + jit(R, 6), y1 = Y + H - 2, y0 = Y + 28, sc = W / 256;
  trunk(g, cx, y1, y0, W * 0.036, 2 * sc, '#3a2a26', '#6a4a3a', R, 5 * sc);
  g.fillStyle = 'rgba(190,104,58,0.5)'; g.fillRect(cx - 4 * sc, y0 + 40 * sc, 8 * sc, (y1 - y0) * 0.42); // the orange bark of the upper trunk
  const clouds = [];
  for (let k = 0; k < 9; k++) { const f = k / 8, y = y0 + 12 * sc + f * (y1 - y0) * 0.5, side = k % 2 ? 1 : -1, len = W * (0.15 + 0.17 * Math.sin(f * 2.6 + 0.4)) * (0.8 + R() * 0.4), xe = cx + side * len, ye = y - len * (0.25 + R() * 0.3); g.strokeStyle = '#3a2a26'; g.lineWidth = (5 - f * 2.5) * sc; g.beginPath(); g.moveTo(cx, y + 8 * sc); g.quadraticCurveTo(cx + side * len * 0.5, y + 2 * sc, xe, ye); g.stroke(); clouds.push([xe, ye, len * 0.62], [cx + side * len * 0.55, y - len * 0.25, len * 0.5]); }
  clouds.push([cx, y0, W * 0.2], [cx - 20 * sc, y0 + 14 * sc, W * 0.17], [cx + 22 * sc, y0 + 18 * sc, W * 0.16]);
  clouds.sort((a, b) => b[1] - a[1]);
  for (const [x, y, r0] of clouds) {
    const r = Math.min(r0, W * 0.5 - Math.abs(x - (X + W / 2)) - 5 * sc); if (r < 9 * sc) continue;
    g.fillStyle = '#16302a'; g.beginPath(); g.ellipse(x, y + r * 0.12, r, r * 0.42, 0, 0, 7); g.fill();
    const S = [[], [], []];
    for (let m = 0; m < r * 5; m++) { const a = R() * 6.28, d = Math.sqrt(R()) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.42, up = (py - y) / (r * 0.42), an = -Math.PI / 2 + jit(R, 0.9), nl = (5 + R() * 5) * sc; S[up < -0.2 ? 2 : up < 0.4 ? 1 : 0].push(px, py, px + Math.cos(an) * nl, py + Math.sin(an) * nl); }
    strokes(g, '#1e4034', 2 * sc, S[0]); strokes(g, '#2f5c46', 2 * sc, S[1]); strokes(g, '#4d7e58', 1.8 * sc, S[2]);
  }
}
function birch(g, X, Y, W, H, R) {
  const cx = X + W / 2, y1 = Y + H - 2, y0 = Y + 40, sc = W / 256, pts = [], tw = [];
  for (const [dx, lean, top] of [[-8, -26, 0.1], [7, 22, 0], [0, 4, 0.2]]) {
    const xb = cx + dx * sc, xt = cx + (dx + lean) * sc, yt = y0 + top * (y1 - y0);
    g.strokeStyle = '#b4b3b0'; g.lineWidth = 6.5 * sc; g.lineCap = 'round'; g.beginPath(); g.moveTo(xb, y1); g.quadraticCurveTo(xb + lean * 0.2 * sc, (y1 + yt) / 2, xt, yt); g.stroke();
    const mk = []; for (let k = 0; k < 20; k++) { const q = R(), x = xb + (xt - xb) * q * q + jit(R, 2 * sc), y = y1 + (yt - y1) * q; mk.push(x - 3 * sc, y, x + 2.5 * sc, y + jit(R, 1.5)); } strokes(g, '#1c1a1e', 1.6 * sc, mk);
    for (let k = 0; k < 13; k++) { const q = 0.3 + 0.7 * (k / 12), x = xb + (xt - xb) * q * q, y = y1 + (yt - y1) * q, side = k % 2 ? 1 : -1, len = (22 + R() * 50) * sc * (1.15 - q * 0.5), xe = x + side * len, ye = y - len * (0.2 + R() * 0.5); tw.push(x, y, xe, ye); for (let m = 0; m < 6; m++) { const u = 0.3 + m / 7, px = x + (xe - x) * u, py = y + (ye - y) * u; if (m % 3 === 0) tw.push(px, py, px + jit(R, 3 * sc), py + (5 + R() * 9) * sc); pts.push([px + jit(R, 5 * sc), py + (4 + R() * 22) * sc, m + k]); } }
  }
  strokes(g, '#2a2224', 1.3 * sc, tw);
  sprays(g, pts, ['#56683a', '#7c8644', '#9c9650', '#6c7a40'], 2.9 * sc, R, 9, 0.75);
}
function snag(g, X, Y, W, H, R) {
  const cx = X + W / 2, y1 = Y + H - 2, y0 = Y + 22, sc = W / 128, lim = [];
  trunk(g, cx, y1, y0, 5.5 * sc, 2.4 * sc, '#6c6a72', '#a09ea8', R, 3 * sc);
  g.fillStyle = '#2a282e'; g.beginPath(); g.ellipse(cx + 1, y0 + 70 * sc, 2 * sc, 3.2 * sc, 0, 0, 7); g.fill();
  for (let k = 0; k < 9; k++) { const y = y0 + 12 * sc + k * 20 * sc + jit(R, 5), side = k % 2 ? 1 : -1, len = (14 + R() * 30) * sc, xe = cx + side * len, ye = y - len * (0.1 + R() * 0.5); lim.push(cx, y, xe, ye); if (R() < 0.6) lim.push(cx + side * len * 0.6, y - len * 0.2, cx + side * len * 0.8, y - len * 0.2 + (6 + R() * 8) * sc); }
  strokes(g, '#7a7880', 2.2 * sc, lim);
  g.fillStyle = '#6c6a72'; g.beginPath(); g.moveTo(cx - 2.6 * sc, y0 + 2); g.lineTo(cx - 1 * sc, y0 - 14 * sc); g.lineTo(cx + 0.5 * sc, y0 - 4 * sc); g.lineTo(cx + 2 * sc, y0 - 10 * sc); g.lineTo(cx + 2.4 * sc, y0 + 2); g.fill(); // the broken top
}
function juniper(g, X, Y, W, H, R) {
  const cx = X + W * 0.46, y1 = Y + H - 2, sc = W / 256, pts = [];
  g.lineCap = 'round';
  for (const [w, col] of [[15, '#4a3a34'], [7, '#7a6252']]) { g.strokeStyle = col; g.lineWidth = w * sc; g.beginPath(); g.moveTo(cx, y1); g.bezierCurveTo(cx - 34 * sc, y1 - 50 * sc, cx + 40 * sc, y1 - 90 * sc, cx + 6 * sc, y1 - 150 * sc); g.stroke(); g.beginPath(); g.moveTo(cx + 8 * sc, y1 - 70 * sc); g.quadraticCurveTo(cx + 60 * sc, y1 - 96 * sc, cx + 84 * sc, y1 - 132 * sc); g.stroke(); g.beginPath(); g.moveTo(cx - 6 * sc, y1 - 56 * sc); g.quadraticCurveTo(cx - 56 * sc, y1 - 70 * sc, cx - 78 * sc, y1 - 108 * sc); g.stroke(); }
  for (const [x, y, r] of [[6, -168, 46], [84, -146, 36], [-78, -122, 34], [-30, -176, 34], [44, -190, 32], [-4, -128, 30], [100, -110, 22], [-98, -90, 20]]) {
    g.fillStyle = '#12261f'; g.beginPath(); g.ellipse(cx + x * sc, y1 + y * sc + r * 0.2 * sc, r * sc, r * 0.66 * sc, 0, 0, 7); g.fill();
    for (let m = 0; m < r * 2.2; m++) { const a = R() * 6.28, d = Math.sqrt(R()) * r * sc; pts.push([cx + x * sc + Math.cos(a) * d, y1 + y * sc + Math.sin(a) * d * 0.66, m]); }
  }
  pts.sort((a, b) => b[1] - a[1]);
  sprays(g, pts.filter((p, i) => i % 2 === 0), ['#1c3a30', '#24483a'], 3.2 * sc, R, 2, 0.6);
  sprays(g, pts.filter((p, i) => i % 2 === 1 && R() < 0.75), ['#35604a', '#4a7a5c', '#2c5242'], 2.6 * sc, R, 2, 0.6);
}
function bush(g, X, Y, W, H, R, cols, heart = '#2a1418') {
  const cx = X + W / 2, y1 = Y + H - 2, sc = W / 256, pts = [];
  g.fillStyle = heart; g.beginPath(); g.ellipse(cx, y1 - 70 * sc, 104 * sc, 74 * sc, 0, 0, 7); g.fill();
  const tw = []; for (let k = 0; k < 16; k++) { const a = Math.PI * (0.08 + 0.84 * (k / 15)), len = (70 + R() * 80) * sc, xe = cx - Math.cos(a) * len * 0.82, ye = y1 - Math.sin(a) * len; tw.push(cx + jit(R, 8 * sc), y1, xe, ye); for (let m = 0; m < 9; m++) { const u = 0.25 + m / 11; pts.push([cx + (xe - cx) * u + jit(R, 12 * sc), y1 + (ye - y1) * u + jit(R, 12 * sc), m + k]); } }
  strokes(g, '#2a1c1c', 2 * sc, tw);
  pts.sort((a, b) => a[1] - b[1]); sprays(g, pts, cols, 5 * sc, R, 5, 0.7);
}
// undergrowth: blades, fronds and flower spikes rising from the foot of the cell
function blades(g, X, Y, W, H, R, n, cols, { len = [0.5, 0.95], lean = 0.5, w = 2, heads = null, spread = 0.4 } = {}) {
  const cx = X + W / 2, y1 = Y + H - 1, sc = W / 128, S = cols.map(() => []), hd = [];
  for (let k = 0; k < n; k++) { const x0 = cx + jit(R, W * spread), L = H * (len[0] + R() * (len[1] - len[0])), dx = jit(R, lean) * L, xm = x0 + dx * 0.35, ym = y1 - L * 0.6, xe = x0 + dx, ye = y1 - L; const c = Math.floor(R() * cols.length); let px = x0, py = y1; for (let q = 1; q <= 5; q++) { const t = q / 5, x = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * xm + t * t * xe, y = (1 - t) * (1 - t) * y1 + 2 * t * (1 - t) * ym + t * t * ye; S[c].push(px, py, x, y); px = x; py = y; } if (heads && R() < heads.share) hd.push([xe, ye]); }
  g.lineCap = 'round'; cols.forEach((c, i) => strokes(g, c, w * sc, S[i]));
  if (heads) for (const [x, y] of hd) { g.fillStyle = heads.cols[Math.floor(R() * heads.cols.length)]; g.beginPath(); g.ellipse(x, y + heads.h * sc * 0.4, heads.w * sc, heads.h * sc, jit(R, 0.3), 0, 7); g.fill(); }
}
function fern(g, X, Y, W, H, R, cols, n = 9) {
  const cx = X + W / 2, y1 = Y + H - 1, sc = W / 128, S = cols.map(() => []);
  for (let k = 0; k < n; k++) {
    const a = Math.PI * (0.1 + 0.8 * (k + R() * 0.6) / n), L = H * (0.62 + R() * 0.32), ex = cx - Math.cos(a) * L * 0.8, ey = y1 - Math.sin(a) * L * 0.92, mx = cx - Math.cos(a) * L * 0.3, my = y1 - L * 0.75, c = k % cols.length;
    const at = (t) => [(1 - t) * (1 - t) * cx + 2 * t * (1 - t) * mx + t * t * ex, (1 - t) * (1 - t) * y1 + 2 * t * (1 - t) * my + t * t * ey];
    for (let q = 1; q <= 14; q++) { const [x, y] = at(q / 14), [x0, y0] = at((q - 1) / 14), dx = x - x0, dy = y - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, pl = (2 + 9 * Math.sin(q / 14 * 3.0)) * sc; S[c].push(x0, y0, x, y, x, y, x + nx * pl + dx * 0.6, y + ny * pl + dy * 0.6, x, y, x - nx * pl + dx * 0.6, y - ny * pl + dy * 0.6); }
  }
  g.lineCap = 'round'; cols.forEach((c, i) => strokes(g, c, 1.7 * sc, S[i]));
}
function stump(g, X, Y, W, H, R) {
  const cx = X + W / 2, y1 = Y + H - 1, sc = W / 128;
  g.fillStyle = '#3c2c26'; g.beginPath(); g.moveTo(cx - 30 * sc, y1); g.lineTo(cx - 22 * sc, y1 - 44 * sc); g.lineTo(cx + 22 * sc, y1 - 44 * sc); g.lineTo(cx + 32 * sc, y1); g.fill();
  const b = []; for (let k = 0; k < 16; k++) { const x = cx + jit(R, 24 * sc); b.push(x, y1 - 2, x + jit(R, 2), y1 - 40 * sc); } strokes(g, '#5a4438', 1.6 * sc, b);
  g.fillStyle = '#b89a72'; g.beginPath(); g.ellipse(cx, y1 - 44 * sc, 22 * sc, 7 * sc, 0, 0, 7); g.fill(); g.strokeStyle = '#8a6c4c'; g.lineWidth = sc; for (const r of [0.75, 0.5, 0.25]) { g.beginPath(); g.ellipse(cx, y1 - 44 * sc, 22 * sc * r, 7 * sc * r, 0, 0, 7); g.stroke(); }
  g.fillStyle = '#4a6a3a'; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(cx + jit(R, 30 * sc), y1 - R() * 9 * sc, 7 * sc, 3.5 * sc, 0, 0, 7); g.fill(); }
}
function rootwad(g, X, Y, W, H, R) { // the torn-up foot of a fallen tree, roots in the air
  const cx = X + W / 2, y1 = Y + H - 1, sc = W / 128, r = [];
  g.fillStyle = '#2e2420'; g.beginPath(); g.ellipse(cx, y1 - 36 * sc, 34 * sc, 36 * sc, 0, 0, 7); g.fill();
  for (let k = 0; k < 16; k++) { const a = R() * 6.28, l = (30 + R() * 26) * sc; r.push(cx + Math.cos(a) * 10 * sc, y1 - 36 * sc + Math.sin(a) * 10 * sc, cx + Math.cos(a) * l, Math.min(y1, y1 - 36 * sc + Math.sin(a) * l)); }
  g.lineCap = 'round'; strokes(g, '#4a3a30', 3 * sc, r); strokes(g, '#6a5644', 1.2 * sc, r.map((v, i) => v + (i % 2 ? -1 : 1)));
}
function deer(g, X, Y, W, H) { // a stag standing side on, head up and turned to the road
  const s = W / 256, x = X + 128 * s, y = Y + H - 2, B = '#4a3628', L = '#7a5e44';
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = B; g.lineWidth = 7 * s;
  for (const [x0, x1] of [[-52, -58], [-38, -34], [34, 30], [50, 56]]) { g.beginPath(); g.moveTo(x + x0 * s, y - 96 * s); g.lineTo(x + (x0 + x1) / 2 * s, y - 48 * s); g.lineTo(x + x1 * s, y); g.stroke(); }
  g.fillStyle = B; g.beginPath(); g.ellipse(x, y - 108 * s, 66 * s, 30 * s, -0.04, 0, 7); g.fill();
  g.fillStyle = L; g.beginPath(); g.ellipse(x - 4 * s, y - 96 * s, 54 * s, 13 * s, 0, 0, Math.PI); g.fill(); g.beginPath(); g.ellipse(x - 66 * s, y - 116 * s, 9 * s, 14 * s, 0.3, 0, 7); g.fill();
  g.strokeStyle = B; g.lineWidth = 22 * s; g.beginPath(); g.moveTo(x + 50 * s, y - 118 * s); g.lineTo(x + 76 * s, y - 166 * s); g.stroke();
  g.fillStyle = B; g.beginPath(); g.ellipse(x + 86 * s, y - 178 * s, 20 * s, 11 * s, 0.25, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 66 * s, y - 190 * s, 5 * s, 12 * s, -0.7, 0, 7); g.fill();
  g.strokeStyle = '#9a8468'; g.lineWidth = 3.2 * s;
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x + 74 * s, y - 188 * s); g.quadraticCurveTo(x + (74 + d * 26) * s, y - 216 * s, x + (78 + d * 30) * s, y - 246 * s); g.moveTo(x + (74 + d * 14) * s, y - 208 * s); g.lineTo(x + (74 + d * 6) * s, y - 232 * s); g.moveTo(x + (76 + d * 24) * s, y - 224 * s); g.lineTo(x + (76 + d * 40) * s, y - 236 * s); g.stroke(); }
  g.fillStyle = '#0c0a0a'; g.beginPath(); g.arc(x + 90 * s, y - 181 * s, 2.4 * s, 0, 7); g.fill(); g.beginPath(); g.arc(x + 104 * s, y - 174 * s, 3 * s, 0, 7); g.fill();
}
// the atlas itself; size: 1024 (512 on the low tier). Returns { tex, size, canvas }
export function atlas(ctx, size = 1024) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'), k = size / 1024, R = rng(4711);
  const cell = (n) => CELL[n].map((v) => v * k);
  conifer(g, ...cell('spruce'), R, { cols: ['#0e211c', '#16342a', '#24503c', '#3f7454'], tiers: 17, boughs: 9, spread: 0.44, base: 0.1, shape: 0.82, droop: 0.42, thin: 0, needle: 9, lift: 7 });
  oldPine(g, ...cell('pine'), R);
  conifer(g, ...cell('larch'), R, { cols: ['#33301a', '#6a5e2c', '#8e823e', '#aea052'], tiers: 15, boughs: 6, spread: 0.4, base: 0.14, shape: 0.9, droop: 0.3, thin: 0.8, needle: 10, lift: 5, trunk: '#3a2c28', bark: '#5a463c' });
  birch(g, ...cell('birch'), R);
  conifer(g, ...cell('fir'), R, { cols: ['#0c1e1c', '#143230', '#1f4a44', '#356a5e'], tiers: 15, boughs: 6, spread: 0.3, base: 0.06, shape: 0.7, droop: 0.5, thin: 0, needle: 8, lift: 4, snow: 0.82, trunkW: 0.035 });
  conifer(g, ...cell('young'), R, { cols: ['#17301f', '#24502e', '#3a7440', '#5c9a50'], tiers: 9, boughs: 7, spread: 0.44, base: 0.02, shape: 0.75, droop: 0.2, thin: 0, needle: 13, lift: 9, trunkW: 0.03 });
  snag(g, ...cell('snag'), R);
  conifer(g, ...cell('sapling'), R, { cols: ['#33301a', '#645c2c', '#857c3a', '#a39a4c'], tiers: 8, boughs: 5, spread: 0.36, base: 0.05, shape: 0.85, droop: 0.25, thin: 0.7, needle: 11, lift: 6, trunkW: 0.02 });
  juniper(g, ...cell('juniper'), R);
  bush(g, ...cell('bush'), R, ['#6a1c2c', '#9a2c34', '#c0502c', '#7a2430', '#d07a30']);
  fern(g, ...cell('fern'), R, ['#2c5a30', '#3f7a3c', '#57984a']);
  blades(g, ...cell('grass'), R, 46, ['#3a5a2c', '#52783a', '#7a9a4a'], { len: [0.3, 0.8], lean: 0.5 });
  blades(g, ...cell('tallgrass'), R, 30, ['#6a6a3a', '#8a8448', '#b0a45c'], { len: [0.55, 0.96], lean: 0.4, w: 1.6, heads: { share: 0.6, cols: ['#d8c88a', '#c0aa70'], w: 2.2, h: 7 } });
  blades(g, ...cell('fireweed'), R, 12, ['#3a5a34', '#4a6a3a'], { len: [0.6, 0.94], lean: 0.22, w: 2.2, spread: 0.32, heads: { share: 0.85, cols: ['#b8608e', '#a2527e', '#c684a6'], w: 3.8, h: 13 } });
  blades(g, ...cell('daisy'), R, 34, ['#3a5a2c', '#52783a'], { len: [0.2, 0.55], lean: 0.6, heads: { share: 0.4, cols: ['#cfccc0', '#c8b250', '#d8d6cc'], w: 3, h: 2.4 } });
  stump(g, ...cell('stump'), R);
  fern(g, ...cell('bracken'), R, ['#6a4420', '#8a5a26', '#a8742c'], 8);
  { const c = cell('berry'); bush(g, c[0], c[1] + c[3] * 0.25, c[2], c[3] * 0.75, R, ['#2c4a34', '#3a6a3c', '#7a2a3a', '#4a7a44'], '#16241c'); }
  blades(g, ...cell('reeds'), R, 22, ['#4a5a34', '#66744a'], { len: [0.7, 0.97], lean: 0.16, w: 2, spread: 0.36, heads: { share: 0.5, cols: ['#4a3426', '#5a4030'], w: 2.6, h: 9 } });
  blades(g, ...cell('heather'), R, 40, ['#4a3a44', '#5a4a4c'], { len: [0.25, 0.6], lean: 0.5, w: 1.5, heads: { share: 0.8, cols: ['#8a5a98', '#9a70a4', '#7a4c88'], w: 2.6, h: 5 } });
  rootwad(g, ...cell('rootwad'), R);
  blades(g, ...cell('sedge'), R, 40, ['#5a6a3a', '#76844a', '#94a05a'], { len: [0.4, 0.9], lean: 0.75, w: 1.5 });
  deer(g, ...cell('deer'));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; ctx.disposables.push(tex);
  return { tex, size, canvas: cv };
}

// ---------------------------------------------------------------- foliage: the cards' geometry and material
// n upright cards crossed through the trunk (1: one card, turned by its instance). position: x across (-0.5..0.5),
// y up (0..1); aCard: where on its card a vertex is (-1..1 across) and the card's own turn (cos, sin)
export function cardGeometry(n = 3) {
  const pos = [], uv = [], card = [], idx = [];
  for (let k = 0; k < n; k++) {
    const a = k * Math.PI / n, c = Math.cos(a), s = Math.sin(a), b = pos.length / 3;
    for (const [x, y] of [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]]) { pos.push(x * c, y, x * s); uv.push(x + 0.5, y); card.push(x * 2, c, s); }
    idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aCard', new THREE.Float32BufferAttribute(card, 3)); g.setIndex(idx);
  return g;
}
// instance attributes: instanceMatrix (place, turn, width and height), instanceColor (the baked light where it stands,
// times its own tint), aUV (its cell: u0, v0, du, dv), aSway (how far its top moves in the wind in metres, its phase)
// a2c: edges by alpha-to-coverage (the picture is multisampled on every tier); below, in a target that is not
// (the cars' reflection cube), the same shader cuts at a half. mist: read the drifting field (medium: a steady share)
export function foliageMaterial(ctx, tex, A, { size = 1024, mistRead = true, name = 'foliage' } = {}) {
  const sun = ctx.sun, sh = new THREE.Vector2(sun.x, sun.z).normalize(), mo = ctx.look.sky && ctx.look.sky.moon ? new THREE.Vector2(ctx.look.sky.moon[0], ctx.look.sky.moon[2]).normalize() : new THREE.Vector2(-sh.x, -sh.y);
  const warm = ctx.PAL.horizonSun.clone().multiplyScalar(0.2), cool = new THREE.Color('#9ab4ff').multiplyScalar(0.16);
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { map: { value: tex }, grain: { value: ctx.grain }, time: ctx.uTime, uWind: (ctx.uWind ||= { value: 1 }) }), fog: true, side: THREE.DoubleSide, alphaToCoverage: true,
    vertexShader: `attribute vec3 aCard; attribute vec4 aUV; attribute vec2 aSway; uniform float time; uniform float uWind;
      varying vec2 vUv; varying vec3 vCol; varying vec3 vW; varying vec3 vK;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #ifdef UNDER
        // undergrowth sinks into the ground with distance: far off it is finer than a pixel and would only shimmer
        wp = modelMatrix * instanceMatrix * vec4(position * vec3(1.0, 1.0 - smoothstep(22.0, 48.0, distance(cameraPosition, wp.xyz)), 1.0), 1.0);
        #endif
        // wind: the whole plant leans and comes back, more toward its top, each in its own time; gusts cross the forest
        float ph = aSway.y, gust = 0.55 + 0.45 * sin(time * 0.31 + wp.x * 0.021 + wp.z * 0.017);
        float sw = (sin(time * 1.15 + ph) * 0.6 + sin(time * 2.9 + ph * 1.7) * 0.22 + 0.3) * gust * aSway.x * uWind * position.y * position.y;
        wp.x += sw * 0.86; wp.z += sw * 0.5; wp.y -= abs(sw) * 0.12;
        // the card's own facing in the world: which edge of it looks at the sun, which at the moon
        vec3 ax = normalize(mat3(instanceMatrix) * vec3(aCard.y, 0.0, aCard.z));
        float e = aCard.x;
        vK = vec3(max(0.0, dot(ax.xz, vec2(${f(sh.x)}, ${f(sh.y)})) * e), max(0.0, dot(ax.xz, vec2(${f(mo.x)}, ${f(mo.y)})) * e), position.y);
        vUv = aUV.xy + uv * aUV.zw; vCol = instanceColor; vW = wp.xyz;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map; uniform sampler2D grain; uniform float time; varying vec2 vUv; varying vec3 vCol; varying vec3 vW; varying vec3 vK;${SAFE}
      #include <fog_pars_fragment>
      ${MIST(A, mistRead)}
      void main() {
        vec4 t = texture2D(map, vUv);
        // a far tree's fine parts thin out in the smaller copies of the picture: give the lost cover back, then cut the
        // edge to the pixel (close up) or leave it soft for the samples to share (far off)
        vec2 dx = dFdx(vUv) * ${f(size, 1)}, dy = dFdy(vUv) * ${f(size, 1)}; float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)) + 1e-8));
        float a = t.a * (1.0 + 0.32 * lod);
        #ifdef UNDER
        a = clamp((a - 0.5) / max(fwidth(a) * 2.6, 0.16) + 0.5, 0.0, 1.0); // blades and stems: a softer edge (thin things alias first)
        #else
        a = clamp((a - 0.5) / max(fwidth(a) * 1.4, 0.06) + 0.5, 0.0, 1.0);
        #endif
        if (a < 0.12) discard;
        float lum = dot(t.rgb, vec3(0.3, 0.5, 0.2));
        vec3 col = t.rgb * vCol * (0.6 + 0.48 * smoothstep(0.0, 0.55, vK.z));
        col += (${g3(warm)} * smoothstep(0.4, 1.0, vK.x) + ${g3(cool)} * smoothstep(0.35, 1.0, vK.y)) * (0.25 + 2.2 * lum) * smoothstep(0.05, 0.3, vK.z);
        col = mix(col, ALP_MIST, alpMist(vW, length(vW - cameraPosition)));
        gl_FragColor = vec4(ddSafe(col), a);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
  m.name = name;
  return m;
}
// an instanced mesh of cards: items [x, y, z, rotY, width, height, cell name, tint [r,g,b] (with the light), sway]
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export function cards(ctx, mat, items, { n = 3, name = 'alp-trees' } = {}) {
  if (!items.length) return null;
  const g = cardGeometry(n), cnt = items.length, aUV = new Float32Array(cnt * 4), aSw = new Float32Array(cnt * 2), im = new THREE.InstancedMesh(g, mat, cnt);
  items.forEach((t, k) => {
    const [x, y, z, ry, w, h, cell, tint, sway] = t, c = CELL[cell];
    _e.set(0, ry, 0); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(w, h, w)); im.setMatrixAt(k, _m);
    im.setColorAt(k, _c.setRGB(tint[0], tint[1], tint[2]));
    // a hair inside the cell, so no neighbour bleeds in; the canvas's top is v = 1
    aUV.set([(c[0] + 1.5) / 1024, 1 - (c[1] + c[3] - 0.5) / 1024, (c[2] - 3) / 1024, (c[3] - 2) / 1024], k * 4);
    aSw[k * 2] = sway; aSw[k * 2 + 1] = (x * 0.37 + z * 0.61) % 6.283;
  });
  g.setAttribute('aUV', new THREE.InstancedBufferAttribute(aUV, 4)); g.setAttribute('aSway', new THREE.InstancedBufferAttribute(aSw, 2));
  im.name = name; im.frustumCulled = false;
  return im;
}

// ---------------------------------------------------------------- rock
// One material for every rock mesh. Vertex colour (or the instance's): the baked light where it stands, times its own
// tint. The stone itself is painted per pixel: beds a metre or so thick, each its own shade, a dark line under every
// ledge, joints running down, lichen, moss on what faces up low down and snow on it high up. aRock: x the kind
// (0 natural, 1 a cut face: drill marks low down and bolted wire mesh in panels, 2 masonry), y its own number.
// uv on cut faces and walls: metres along the road, metres up from the foot.
export function rockMaterial(ctx, A, { hi = true, photo = 'rock_face_03' } = {}) {
  const PS = photoSet(photo, { tier: ctx.tier }), uPhoto = PS.on, sunH = new THREE.Vector2(ctx.sun.x, ctx.sun.z).normalize(); // (phototex.js: on goes to 1 when the set's pictures are in)
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime, tP: { value: PS.diff }, tPN: { value: PS.nor }, uPhoto }), fog: true,
    vertexShader: `attribute vec2 aRock; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec2 vR;
      #ifndef USE_INSTANCING
      attribute vec3 color;
      #endif
      #include <fog_pars_vertex>
      void main() {
        #ifdef USE_INSTANCING
        mat4 im = instanceMatrix; vC = instanceColor; vR = vec2(0.0, instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.11);
        #else
        mat4 im = mat4(1.0); vC = color; vR = aRock;
        #endif
        vec4 wp = modelMatrix * im * vec4(position, 1.0); vW = wp.xyz; vN = normalize(mat3(modelMatrix) * mat3(im) * normal); vUv = uv;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform sampler2D tP; uniform sampler2D tPN; uniform float uPhoto; uniform float time; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec2 vR;${SAFE}${FILTER_GLSL}
      #include <fog_pars_fragment>
      ${MIST(A, hi)}
      void main() {
        vec3 N = normalize(vN); vec2 tg = normalize(vec2(-N.z, N.x) + vec2(1e-4, 0.0));
        float hx = dot(vW.xz, tg) + vR.y * 3.0; vec2 q = vec2(hx, vW.y);
        float n1 = texture2D(grain, q * 0.031).g; vec4 fg = texture2D(grain, q * 0.83);
        // the beds
        float blk = floor(hx / 19.0 + n1 * 1.4 + vR.y), dip = (fract(sin(blk * 12.9898) * 43758.5453) - 0.5) * 0.55;
        float sy = vW.y * (0.46 + 0.3 * fract(blk * 0.37)) + hx * dip + n1 * 2.6 + fg.g * 0.4 + blk * 0.61 + vR.y, bedN = floor(sy);
        float bed = textureLod(grain, vec2(0.37 + vR.y * 0.01, bedN * 0.137 + 0.05), 0.0).g, bed2 = ${hi ? 'textureLod(grain, vec2(0.71, bedN * 0.091 + 0.3), 0.0).g' : 'fract(bed * 7.3)'};
        float lw = max(fwidth(sy), 0.02), ledge = (1.0 - smoothstep(0.0, 0.05 + lw, abs(fract(sy + 0.5) - 0.5))) * clamp(0.12 / lw, 0.0, 1.0);
        vec3 rock = mix(${g3(COL.rockD)}, ${g3(COL.rockL)}, clamp(0.3 + 0.55 * (bed - 0.3) + 0.6 * (n1 - 0.5), 0.0, 1.0));
        rock = mix(rock, ${g3(COL.rockW)} * 0.8, smoothstep(0.55, 0.8, bed2) * 0.45) * (0.6 + 0.75 * fg.r) * (1.0 - 0.22 * ledge * step(0.5, bed2));
${hi ? `        // joints: cracks running down the face
        { vec2 q2 = vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6); float cn = texture2D(grain, q2 * vec2(0.085, 0.045) + 0.5 + n1 * 0.12).g, cw = fwidth(cn) * 1.1 + 0.003; rock *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, cw, abs(cn - 0.5))) * step(N.y, 0.6); }
` : ''}        if (uPhoto > 0.5) { // the photographed stone, from the three sides (no stretch on any face), its relief lit from the sun's side
          vec3 w3 = pow(abs(N), vec3(4.0)); w3 /= w3.x + w3.y + w3.z; vec2 ux = vW.zy * 0.22 + vR.y, uy = vW.xz * 0.22, uz = vW.xy * 0.22 + vR.y;
          vec3 pd = ${hi ? 'texture2D(tP, ux).rgb * w3.x + texture2D(tP, uy).rgb * w3.y + texture2D(tP, uz).rgb * w3.z' : 'texture2D(tP, w3.y > 0.5 ? uy : (w3.x > w3.z ? ux : uz)).rgb'};
          vec3 pn = ${hi ? 'texture2D(tPN, ux).rgb * w3.x + texture2D(tPN, uy).rgb * w3.y + texture2D(tPN, uz).rgb * w3.z' : 'vec3(0.5)'};
          vec3 pm = ${hi ? 'texture2D(tP, ux * 0.27 + 0.31).rgb * w3.x + texture2D(tP, uy * 0.27 + 0.31).rgb * w3.y + texture2D(tP, uz * 0.27 + 0.31).rgb * w3.z' : 'pd'};
          pd = mix(pd, pm, 0.4); pd = mix(pd, vec3(dot(pd, vec3(0.333))), 0.32) * (0.72 + 0.4 * n1);
          rock = mix(rock, pd * (0.8 + 0.45 * bed) * (1.0 - 0.3 * ledge) * clamp(1.0 + ((pn.x - 0.5) * ${f(sunH.x)} + (pn.y - 0.5) * 0.7) * 1.8, 0.4, 1.7), 0.82);
        }
        rock = mix(rock, ${g3(COL.lichen)} * 0.55, smoothstep(0.62, 0.78, fg.g) * 0.4 * step(vR.x, 0.5));
        float kind = vR.x;
        if (kind > 0.5 && kind < 1.5) {
          // a cut face: the half-pipes of the drill holes it was blasted along, and wire mesh bolted over the loose panels
          float u = vUv.x, v = vUv.y, fu = max(fwidth(u), 1e-3), low = (1.0 - smoothstep(3.0, 5.0, v)) * step(0.56, textureLod(grain, vec2(floor(u / 23.0) * 0.119 + 0.41, 0.23), 0.0).g);
          float dr = ddPulse(u / 1.35, 0.0, 0.1, fu / 1.35), hl = ddPulse(u / 1.35, 0.1, 0.16, fu / 1.35);
          rock = rock * (1.0 - 0.42 * dr * low) + ${g3(COL.rockL)} * 0.2 * hl * low;
          float panel = step(0.8, textureLod(grain, vec2(floor(u / 11.0) * 0.173 + 0.07, 0.61), 0.0).g) * smoothstep(0.6, 1.6, v) * (1.0 - smoothstep(9.0, 11.0, v));
          float d1 = (u + v) / 0.42, d2 = (u - v) / 0.42, net = max(ddPulse(d1, 0.0, 0.11, fwidth(d1)), ddPulse(d2, 0.0, 0.11, fwidth(d2)));
          vec2 bq = abs(fract(vec2(u, v) / 2.1) - 0.5) * 2.1; float bolt = 1.0 - smoothstep(0.07, 0.07 + fu * 1.5, length(bq));
          rock = mix(rock, vec3(0.34, 0.36, 0.42), panel * (net * 0.62 + 0.1)); rock = mix(rock, vec3(0.55, 0.52, 0.5), panel * bolt * clamp(0.08 / fu, 0.0, 1.0));
        } else if (kind > 1.5) {
          // masonry: courses of dressed stone, each block its own shade, the mortar set back
          float cr = vUv.y / 0.46, row = floor(cr), bx = vUv.x / 0.92 + 0.5 * mod(row, 2.0);
          float blk = textureLod(grain, vec2(floor(bx) * 0.137 + 0.03, row * 0.211 + 0.4), 0.0).g;
          float mo = max(1.0 - ddPulse(cr, 0.06, 0.94, fwidth(cr)), 1.0 - ddPulse(bx, 0.04, 0.96, fwidth(bx)));
          rock = mix(${g3(COL.rockL)} * (0.3 + 0.36 * blk) * (0.7 + 0.5 * fg.r), ${g3(COL.rockD)} * 0.45, mo * 0.8);
        }
        // what faces up: moss low down, snow high up
        float up = smoothstep(0.5, 0.82, N.y + (fg.g - 0.5) * 0.3), snowK = smoothstep(${f(A.snowY - 8, 1)}, ${f(A.snowY + 22, 1)}, vW.y + (n1 - 0.5) * 30.0);
        rock = mix(rock, mix(${g3(COL.moss)} * (0.55 + 0.6 * fg.r), ${g3(COL.snow)} * 0.95, snowK), up * (kind > 1.5 ? 0.25 : 0.9));
        vec3 col = rock * vC;
        col = mix(col, ALP_MIST, alpMist(vW, length(vW - cameraPosition)));
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
