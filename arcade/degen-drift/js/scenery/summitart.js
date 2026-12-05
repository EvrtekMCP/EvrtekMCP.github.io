// DEGEN DRIFT: the summit's materials (ruling 54 carried to the high alpine; Evrtek: "can we uplift the graphics again
// on all the scenery?", "a real mountain range has more unique elements within it"). The mountain pass's kit
// (alpineart.js: the rock, the plant atlas, the mist every alpine shader shares) with a high-alpine table and what the
// snow line adds. Everything here is painted per pixel from the land's own shape; the photographs are the CC0 sets
// already in art/tex (snow_02, aerial_rocks_02, cliff_side, rock_face_03): nothing new is downloaded.
//   terrainMaterial  snow by slope and by altitude over each course's snow line (never on the steep, lying on the
//                    ledges of the rock), wind crust in long ripples lit from the low sun's side, blue ice and
//                    crevasses where a glacier lies, tundra at the tree line, ploughed grit by the road, the land
//                    sinking into the sea of cloud
//   snowMaterial     built snow: the ploughed banks along the road, cornices, drifts and caps on roofs
//   iceMaterial      seracs, icicles, frozen waterfalls, a frozen lake: blue ice that takes the dawn from behind
//   cloudSea         the sea of cloud under the summit: billows with depth (the eye's ray is walked to their tops),
//                    cool crests, the dawn coming up through the thin places from beneath, the low sun's road
//   aurora           curtains of light over SKYLINE RIDGE
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';
import { MIST } from './alpineart.js?v=1.2.8';
import { FILTER_GLSL } from './city.js?v=1.2.8';
import { photoSet } from './phototex.js?v=1.2.8';

const g3 = (c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
const C = (h) => new THREE.Color(h);
const f = (n, d = 4) => Number(n).toFixed(d);
const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);

// the summit's colours under its own light (albedo; the world's baked light multiplies them)
export const COL = {
  snow: C('#dfe6f8'), snowBlue: C('#9fb6ee'), rockD: C('#2e3044'), rockL: C('#8a8898'), rockW: C('#a8968e'), grit: C('#5e5c68'),
  tundra: C('#6a5a3c'), iceDeep: C('#0a3352'), ice: C('#6fa8d0'), iceLight: C('#c2deF2'), iceGlow: C('#2fb8ff'),
};
// the wind (the same that carries the drifting snow): across the road's world, a little from behind the sun
export const WIND = [0.94, 0.34];
// lit snow keeps under white: by a lamp or a flood it goes pale and no further (it washed the picture, and the bloom with it)
export const CAP = `
vec3 snowCap(vec3 c) { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); return l > 0.3 ? c * ((0.3 + (l - 0.3) / (1.0 + (l - 0.3) * 5.5)) / l) : c; }
`;

// ---------------------------------------------------------------- the land
// attributes: color (the baked light alone: the region paints white), normal, aG (height over the road's membrane,
// distance from the road's wall, glacier 0..1), aB (snow held here -1..1 from the altitude over the snow line, tundra 0..1)
// hi: the high tier's extra reads (two scales of photograph and their relief, the cliff's own photograph, the wind
// crust lit from the sun's side, the drifting cloud). flow: the way the glacier runs (x, z), for its crevasses.
export function terrainMaterial(ctx, A, { hi = true, flow = [1, 0] } = {}) {
  const sun = ctx.sun, sh = new THREE.Vector2(sun.x, sun.z).normalize(), sz = { tier: ctx.tier };
  const PR = photoSet('aerial_rocks_02', sz), PS = hi ? photoSet('snow_02', sz) : PR, PC = hi ? photoSet('cliff_side', sz) : PR; // (medium: the rock's photograph alone; its snow is painted, one read fewer on most of the picture, and a set it need not fetch)
  const uP = { value: new THREE.Vector3() };
  ctx.onFrame.push(() => { uP.value.set(hi ? PS.on.value : 0, PR.on.value, hi ? PC.on.value : 0); });
  const fl = new THREE.Vector2(flow[0], flow[1]).normalize(), warm = ctx.PAL.horizonSun.clone().multiplyScalar(0.16);
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime, tS: { value: PS.diff }, tSN: { value: PS.nor }, tR: { value: PR.diff }, tRN: { value: PR.nor }, tC: { value: PC.diff }, uP }), fog: true,
    vertexShader: `attribute vec3 color; attribute vec3 aG; attribute vec2 aB; varying vec3 vLight; varying vec3 vN; varying vec3 vW; varying vec3 vG; varying vec2 vB;
      #include <fog_pars_vertex>
      void main() { vLight = color; vN = normal; vG = aG; vB = aB; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform sampler2D tS; uniform sampler2D tSN; uniform sampler2D tR; uniform sampler2D tRN; uniform sampler2D tC; uniform vec3 uP; uniform float time; varying vec3 vLight; varying vec3 vN; varying vec3 vW; varying vec3 vG; varying vec2 vB;${SAFE}
      #include <fog_pars_fragment>
      ${MIST(A, hi)}${CAP}
      const vec2 LH = vec2(${f(sh.x)}, ${f(sh.y)}); const vec2 WD = vec2(${f(WIND[0])}, ${f(WIND[1])}); const vec2 FLOW = vec2(${f(fl.x)}, ${f(fl.y)});
      void main() {
        vec3 N = normalize(vN); vec2 p = vW.xz; float dist = length(vW - cameraPosition);
        float n1 = texture2D(grain, p * 0.0113).g, n2 = texture2D(grain, p * 0.061 + 0.37).g; vec4 fg = texture2D(grain, p * 0.47);
        float nearK = 1.0 - smoothstep(45.0, 170.0, dist), nk2 = 1.0 - smoothstep(24.0, 110.0, dist); fg = mix(vec4(0.5), fg, nearK); // the finest grain settles to its mean far off; the photographs' relief sooner (it shimmered at a grazing look)
        float slope = 1.0 - N.y + (n2 - 0.5) * 0.1, edge = vG.y, hold = vB.x;
        // the rock under it all: beds with a dark line under each ledge, the photographed stone over them
        float sy = vW.y * 0.19 + n2 * 1.1 + n1 * 2.6, lw = max(fwidth(sy), 0.02), fr = fract(sy);
        float ledge = (1.0 - smoothstep(0.0, 0.07 + lw, abs(fr - 0.5))) * clamp(0.06 / lw, 0.0, 1.0);
${hi ? `        float band = texture2D(grain, vec2(n1 * 0.21 + 0.13, sy * 0.137)).g;` : `        float band = n2;`}
        vec3 rock = mix(${g3(COL.rockD)}, ${g3(COL.rockL)}, smoothstep(0.3, 0.75, band)) * (0.62 + 0.7 * fg.r) * (1.0 - 0.42 * ledge);
        if (uP.y > 0.5) { vec2 rq = p * 0.16; vec3 rk = ${hi ? 'mix(texture2D(tR, rq).rgb, texture2D(tR, rq * 0.21 + 0.6).rgb, 0.4)' : 'texture2D(tR, rq).rgb'} * (0.7 + 0.5 * n1); rk = mix(rk, vec3(dot(rk, vec3(0.333))), 0.7) * vec3(0.7, 0.74, 0.92); vec3 rn = ${hi ? 'texture2D(tRN, rq).rgb' : 'vec3(0.5)'}; rock = mix(rock, rk * (0.7 + 0.5 * band) * (1.0 - 0.3 * ledge) * clamp(1.0 + ((rn.x - 0.5) * LH.x + (rn.y - 0.5) * LH.y) * 2.2 * nk2, 0.4, 1.7), 0.8); }
${hi ? `        if (uP.z > 0.5) { vec3 cs = mix(texture2D(tC, vW.xy * 0.11).rgb, texture2D(tC, vW.zy * 0.11).rgb, smoothstep(0.3, 0.7, abs(N.x) / (abs(N.x) + abs(N.z) + 1e-4))); // (from the two upright sides: one projection turned with the normal swam)
          cs = mix(cs, vec3(dot(cs, vec3(0.333))), 0.68) * vec3(0.68, 0.72, 0.9); rock = mix(rock, cs * (0.75 + 0.45 * band) * (1.0 - 0.25 * ledge), 0.8 * smoothstep(0.4, 0.58, slope)); }
` : ''}        // below the snow line and on gentle ground: scree, and the ochre grass of the tree line
        vec3 bare = mix(rock, ${g3(COL.tundra)} * (0.55 + 0.8 * fg.r) * (0.7 + 0.6 * n2), vB.y * (1.0 - smoothstep(0.16, 0.3, slope)) * smoothstep(0.3, 0.55, n1 * 0.6 + fg.g * 0.5));
        // snow: it lies on what is gentle enough for the altitude, in patches near its line, and on the rock's ledges
        float thr = 0.31 + 0.11 * hold, lie = smoothstep(thr + 0.07, thr - 0.07, slope + (n1 - 0.5) * 0.14 + (fg.g - 0.5) * 0.07);
        float snowK = lie * smoothstep(-0.62, -0.18, hold + (n1 - 0.5) * 0.95 + (n2 - 0.5) * 0.45);
        float onLedge = smoothstep(0.5, 0.53, fr) * (1.0 - smoothstep(0.6, 0.7 + lw, fr)) * clamp(0.1 / lw, 0.0, 1.0) * smoothstep(0.5, 0.62, n2 + 0.3 * sin(floor(sy) * 2.3)) * smoothstep(0.45, 0.6, n1 + 0.2 * hold) * smoothstep(-0.4, 0.0, hold) * clamp(0.05 / lw, 0.0, 1.0);
        snowK = max(snowK, onLedge * (1.0 - smoothstep(0.62, 0.8, slope)));
        // the snow itself: the wind's crust in long ripples, lit from the low sun's side, blue where it turns away
        vec2 wq = vec2(dot(p, WD), dot(p, vec2(-WD.y, WD.x)));
        float sasK = (1.0 - 0.85 * smoothstep(40.0, 300.0, dist)) * clamp(0.014 / max(fwidth(wq.y) * 0.15, 1e-4), 0.0, 1.0), sas = mix(0.5, texture2D(grain, wq * vec2(0.019, 0.15) + vec2(n1 * 2.3, n2 * 0.7)).g, sasK); // (the ripples settle with distance: their tile showed from above)
${hi ? `        float sas2 = mix(0.5, texture2D(grain, (wq + vec2(dot(LH, WD), dot(LH, vec2(-WD.y, WD.x))) * 0.6) * vec2(0.019, 0.15) + vec2(n1 * 2.3, n2 * 0.7)).g, sasK), b2 = texture2D(grain, (p + LH * 1.5) * 0.061 + 0.37).g;
        float relief = 1.0 + (sas - sas2) * 1.3 + (n2 - b2) * 1.1;` : `        float relief = 0.86 + 0.18 * sas + 0.1 * n2;`}
        vec3 snow = ${g3(COL.snow)} * (0.9 + 0.13 * fg.r);
        if (uP.x > 0.5) { ${hi ? 'vec3 sn = texture2D(tSN, p * 0.21).rgb; relief += ((sn.x - 0.5) * LH.x + (sn.y - 0.5) * LH.y) * 1.3 * nk2;' : ''} snow = mix(snow, texture2D(tS, p * 0.21).rgb * 1.02, 0.55 * nearK); }
        relief = clamp(relief, 0.4, 1.7);
        snow = mix(snow * ${g3(COL.snowBlue)} * 1.12, snow, smoothstep(0.62, 1.12, relief)) + ${g3(warm)} * smoothstep(1.02, 1.5, relief);
        // a glacier: bare blue ice where the wind keeps it clean, crevasses across the way it runs
        float iceK = vG.z;
        if (iceK > 0.01) {
          float cq = dot(p, FLOW) * 0.075 + (n1 - 0.5) * 3.2 + (n2 - 0.5) * 0.7, cw = max(fwidth(cq), 0.004);
          float crev = (1.0 - smoothstep(0.06, 0.1 + cw, abs(fract(cq) - 0.5))) * clamp(0.22 / cw, 0.0, 1.0) * smoothstep(0.38, 0.5, texture2D(grain, vec2(floor(cq) * 0.173, dot(p, vec2(-FLOW.y, FLOW.x)) * 0.009)).g);
          vec3 ice = mix(${g3(COL.ice)}, ${g3(COL.iceLight)}, fg.r * 0.6 + 0.3 * sas) * (0.62 + 0.5 * n2);
          snow = mix(snow, ice, iceK * smoothstep(0.34, 0.52, n1 * 0.6 + n2 * 0.5 + slope * 1.4));
          snow = mix(snow, ${g3(COL.iceDeep)} * (0.7 + 0.9 * (1.0 - abs(fract(cq) - 0.5) * 14.0)), crev * iceK);
          snowK = max(snowK, iceK * (1.0 - smoothstep(0.5, 0.7, slope)));
        }
        vec3 alb = mix(bare * clamp(relief, 0.6, 1.4), snow * relief, snowK);
        // the shoulder: the plough's grit out to a few metres from the wall
        alb = mix(alb, ${g3(COL.grit)} * (0.45 + 0.9 * fg.r) * (0.8 + 0.4 * n2), (1.0 - smoothstep(0.8, 3.4 + 2.0 * n2, edge)) * 0.5);
        vec3 col = snowCap(alb * vLight);
        col = mix(col, ALP_MIST, alpMist(vW, dist));
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---------------------------------------------------------------- built snow
// attributes: position, normal, color (the baked light where it lies). One material for the banks the plough leaves,
// the cornices, the drifts on roofs. dirt: how grey the foot of a bank is (uv.y: 0 its foot by the road, 1 its crest).
export function snowMaterial(ctx, A, { hi = true } = {}) {
  const sun = ctx.sun, sh = new THREE.Vector2(sun.x, sun.z).normalize(), warm = ctx.PAL.horizonSun.clone().multiplyScalar(0.3);
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime }), fog: true,
    vertexShader: `attribute vec3 color; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() { vC = color; vUv = uv; vN = normal; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform float time; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec2 vUv;${SAFE}
      #include <fog_pars_fragment>
      ${MIST(A, false)}${CAP}
      void main() {
        vec3 N = normalize(vN); vec2 p = vW.xz; float dist = length(vW - cameraPosition);
        float n2 = texture2D(grain, p * 0.071 + 0.2).g; vec4 fg = mix(vec4(0.5), texture2D(grain, p * 0.53 + vW.y * 0.31), 1.0 - smoothstep(60.0, 200.0, dist));
        float side = dot(N.xz, vec2(${f(sh.x)}, ${f(sh.y)}));
        vec3 snow = ${g3(COL.snow)} * (0.86 + 0.16 * fg.r) * (0.9 + 0.2 * n2);
        // the face that looks at the low sun is warm, the one that looks away blue; the underside of a lip is in shade
        snow = mix(snow * ${g3(COL.snowBlue)} * 1.1, snow, smoothstep(-0.5, 0.45, side + N.y * 0.5)) + ${g3(warm)} * smoothstep(0.2, 0.9, side) * (1.0 - N.y * 0.6);
        snow *= 0.62 + 0.38 * smoothstep(-0.3, 0.35, N.y);
        // the plough's dirt at the foot of a bank
        snow = mix(snow, ${g3(COL.grit)} * (0.5 + 0.8 * fg.r), (1.0 - smoothstep(0.0, 0.42, vUv.y + (fg.g - 0.5) * 0.3)) * 0.6 * step(0.5, vUv.x));
        vec3 col = snowCap(snow * vC);
        col = mix(col, ALP_MIST, alpMist(vW, dist));
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---------------------------------------------------------------- ice
// For alpinerock.js Faces meshes (position, normal, color the baked light, uv, aRock: x 0 a block of glacier ice,
// 1 an icicle or a frozen fall (fluted, glassier), 2 a lake's sheet (cracks, snow blown over it); y its own number).
export function iceMaterial(ctx, A, { hi = true } = {}) {
  const sun = ctx.sun.clone().normalize(), glow = ctx.PAL.horizonSun.clone().multiplyScalar(0.55), sky = ctx.PAL.skyAmb.clone().multiplyScalar(0.55);
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime }), fog: true, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 color; attribute vec2 aRock; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec2 vR;
      #include <fog_pars_vertex>
      void main() { vC = color; vR = aRock; vUv = uv; vN = normal; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform float time; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec2 vR;${SAFE}
      #include <fog_pars_fragment>
      ${MIST(A, false)}${CAP}
      const vec3 SUN = vec3(${f(sun.x)}, ${f(sun.y)}, ${f(sun.z)});
      void main() {
        vec3 N = normalize(vN), V = normalize(vW - cameraPosition); if (dot(N, V) > 0.0) N = -N;
        float dist = length(vW - cameraPosition), fres = pow(1.0 - max(dot(N, -V), 0.0), 2.4);
        vec2 tg = normalize(vec2(-N.z, N.x) + vec2(1e-4, 0.0)); float hx = dot(vW.xz, tg) + vR.y * 3.0;
        float flute = texture2D(grain, vec2(hx * 0.31, vW.y * 0.021 + vR.y)).g, n1 = texture2D(grain, vec2(hx, vW.y) * 0.043).g; vec4 fg = texture2D(grain, vec2(hx, vW.y) * 0.37);
        vec3 col; float kind = vR.x;
        if (kind > 1.5) {
          // a frozen lake: black ice with white cracks, snow blown over it in the wind's lee
          vec2 p = vW.xz; float c1 = texture2D(grain, p * 0.021).g, c2 = texture2D(grain, p * 0.057 + 0.4).g, cw = max(fwidth(c1), 0.002);
          float crack = max(1.0 - smoothstep(0.0, cw * 1.6 + 0.004, abs(c1 - 0.5)), (1.0 - smoothstep(0.0, fwidth(c2) * 1.6 + 0.004, abs(c2 - 0.5))) * 0.6) * clamp(0.02 / cw, 0.0, 1.0);
          vec3 ice = mix(${g3(COL.iceDeep)} * 0.7, ${g3(sky)}, 0.25 + 0.7 * fres) + ${g3(glow)} * pow(max(dot(reflect(V, vec3(0.0, 1.0, 0.0)), SUN), 0.0), 24.0) * 0.8;
          ice = mix(ice, ${g3(COL.iceLight)} * 0.8, crack * 0.75);
          float drift = smoothstep(0.56, 0.72, texture2D(grain, vec2(dot(p, vec2(${f(WIND[0])}, ${f(WIND[1])})) * 0.011, dot(p, vec2(${f(-WIND[1])}, ${f(WIND[0])})) * 0.06)).g + (1.0 - vUv.y) * 0.35);
          col = mix(ice * (vC * 1.3 + 0.03), ${g3(COL.snow)} * 0.95 * vC, drift);
        } else {
          // glacier ice and icicles: blue in its depth, pale on its edges, the dawn coming through it from behind
          float deep = kind > 0.5 ? flute * 0.7 + 0.3 * fg.r : n1 * 0.6 + flute * 0.4;
          vec3 ice = mix(${g3(COL.iceDeep)} * 1.5, ${g3(COL.ice)}, smoothstep(0.25, 0.7, deep));
          ice = mix(ice, ${g3(COL.iceLight)}, fres * 0.75 + (kind > 0.5 ? 0.12 : 0.45));
          float back = pow(max(dot(V, SUN), 0.0), 3.0);
          col = ice * (vC * 1.3 + 0.012) + ${g3(COL.iceGlow)} * 0.035 * fres + ${g3(glow)} * back * (0.2 + 0.5 * fres) * (0.5 + deep);
          // blue bands in a serac, and snow on whatever of it looks up
          if (kind < 0.5) { float bd = texture2D(grain, vec2(0.37 + vR.y * 0.01, floor(vW.y * 0.7 + n1 * 2.0) * 0.137)).g; col = mix(col, ${g3(COL.snow)} * 0.9 * vC, 0.35 + 0.4 * smoothstep(0.35, 0.7, bd) * (1.0 - fres)); col = mix(col, ${g3(COL.snow)} * 0.96 * vC, smoothstep(0.4, 0.8, N.y + (fg.g - 0.5) * 0.3)); }
        }
        col = mix(snowCap(col), ALP_MIST, alpMist(vW, dist));
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---------------------------------------------------------------- the sea of cloud
// A sheet at the cloud's level, far wider than the land. The eye's ray is walked up to the billows' tops (once on the
// medium tier, twice above), so the deck has depth and its near billows slide over its far ones as the road turns.
// Crests take the cool sky and, on the side that faces the low sun, its rose; the thin places between them let the
// dawn up through from beneath, most toward the sun. o: level, lit (0..1 how strongly it is lit from beneath)
export function cloudSea(ctx, { level, lit = 1, hi = true } = {}) {
  const PAL = ctx.PAL, sun = ctx.sun.clone().normalize(), sh = new THREE.Vector2(sun.x, sun.z).normalize();
  const shade = PAL.fog.clone().lerp(PAL.zenith, 0.35).multiplyScalar(0.9), crest = PAL.skyAmb.clone().lerp(new THREE.Color('#ffffff'), 0.18).multiplyScalar(0.95), rose = PAL.horizonSun.clone().lerp(PAL.sunLight, 0.4);
  const under = PAL.horizonSun.clone().lerp(new THREE.Color('#ff5a3c'), 0.35), uWater = { value: 1 }; (ctx.switches.water ||= []).push(uWater);
  const g = new THREE.PlaneGeometry(9000, 9000, 1, 1); g.rotateX(-Math.PI / 2);
  const cl = (q) => `(texture2D(grain, ${q}).g * 0.55 + texture2D(grain, (${q}) * 3.1 + 0.31).g * 0.3 + texture2D(grain, (${q}) * 9.7 + 0.7).g * 0.15)`;
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime, uWater }), fog: true,
    vertexShader: `varying vec3 vWorld;
      #include <fog_pars_vertex>
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform float time; uniform float uWater; varying vec3 vWorld;${SAFE}
      #include <fog_pars_fragment>
      const vec3 SUN = vec3(${f(sun.x)}, ${f(sun.y)}, ${f(sun.z)}); const vec2 LH = vec2(${f(sh.x)}, ${f(sh.y)});
      void main() {
        vec3 V = normalize(vWorld - cameraPosition); vec2 p = vWorld.xz + vec2(time * 1.7, time * 0.8);
        float dist = length(vWorld - cameraPosition), flat0 = smoothstep(900.0, 2600.0, dist); // far off the billows settle (they would only crawl)
        vec2 slide = V.xz / max(-V.y, 0.14) * 52.0 * (1.0 - flat0);
        vec2 q = p * 0.00042; float b = ${cl('q')};
        q = (p - slide * b) * 0.00042; b = ${cl('q')};
${hi ? `        q = (p - slide * b) * 0.00042; b = ${cl('q')};
        float b2 = ${cl('q + LH * 0.014')};` : `        float b2 = texture2D(grain, q + LH * 0.02).g * 0.55 + b * 0.45;`}
        b = mix(b, 0.5, flat0 * 0.7);
        float toSun = clamp((b - b2) * 5.5 + 0.5, 0.0, 1.0), sa = pow(max(dot(normalize(V.xz), LH), 0.0), 2.0), sb = max(dot(normalize(V.xz), LH), 0.0);
        // the crests: cool, rose on the side that looks at the sun; the troughs between them in shade
        vec3 c = mix(${g3(shade)}, ${g3(crest)}, smoothstep(0.34, 0.74, b));
        c = mix(c, ${g3(rose)}, toSun * smoothstep(0.4, 0.75, b) * (0.25 + 0.6 * sb));
        // lit from beneath: the dawn comes up through the thin places, most toward the sun
        float thin = 1.0 - smoothstep(0.2, 0.52, b);
        c += ${g3(under)} * thin * (0.1 + 0.9 * sa) * ${f(0.85 * lit, 3)} * uWater;
        // the low sun's road across the tops
        c += ${g3(PAL.sunLight)} * pow(max(dot(normalize(vec3(V.x, V.y * 0.25, V.z)), normalize(vec3(SUN.x, -SUN.y * 0.25, SUN.z))), 0.0), 40.0) * (0.2 + 0.5 * b * b) * uWater;
        gl_FragColor = vec4(ddSafe(c), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.position.set(ctx.bbox.cx, level, ctx.bbox.cz); m.name = 'water'; m.frustumCulled = false; m.userData.mirror = 1;
  ctx.root.add(m);
  return m;
}

// ---------------------------------------------------------------- the aurora
// Curtains hung beyond the farthest range (so the peaks stand before them), away from the sun: rays that stand and
// shift, green at the foot going to violet, each curtain folding slowly along its length. az: where it stands, k: its strength
export function aurora(ctx, { az = 0, k = 1, r = 2900 } = {}) {
  const { cx, cz } = ctx.bbox, pos = [], uv = [], idx = [], N = 96;
  for (const [c, a0, span, y0, hgt, rr] of [[0, az - 0.75, 1.5, 420, 980, r], [1, az - 0.35, 1.1, 620, 820, r - 30], [2, az + 0.1, 0.9, 380, 700, r - 60]]) {
    const b0 = pos.length / 3;
    for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + span * t, fold = Math.sin(t * 9 + c * 2.1) * 0.03 + Math.sin(t * 23 + c) * 0.012, x = cx + Math.sin(a + fold) * rr, z = cz + Math.cos(a + fold) * rr, yy = y0 + Math.sin(t * 5 + c * 1.3) * 90; pos.push(x, yy, z, x, yy + hgt, z); uv.push(t * span * 8 + c * 3.7, 0, t * span * 8 + c * 3.7, 1); }
    for (let i = 0; i < N; i++) { const a = b0 + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { grain: { value: ctx.grain }, time: ctx.uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D grain; uniform float time; varying vec2 vUv;${SAFE}
      void main() {
        float u = vUv.x, v = vUv.y;
        // rays: fine ones that stand, wide ones that wander along the curtain; brightest low down, fading up
        float ray = texture2D(grain, vec2(u * 0.9 + time * 0.003, 0.37)).g * 0.6 + texture2D(grain, vec2(u * 0.21 - time * 0.0017, 0.71)).g * 0.7;
        float band = smoothstep(0.45, 0.8, texture2D(grain, vec2(u * 0.047 + time * 0.0011, 0.13)).g + 0.25 * sin(u * 1.3 + time * 0.07));
        float a = smoothstep(0.0, 0.06, v) * pow(1.0 - v, 1.7) * smoothstep(0.5, 1.05, ray) * band;
        vec3 c = mix(vec3(0.2, 1.0, 0.62), vec3(0.62, 0.3, 1.0), smoothstep(0.1, 0.75, v)) + vec3(1.0, 0.3, 0.6) * smoothstep(0.7, 1.0, v) * 0.3;
        gl_FragColor = vec4(ddSafe(c * a * ${f(0.55 * k, 3)}), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.name = 'smt-aurora'; m.renderOrder = -0.4; m.frustumCulled = false;
  ctx.root.add(m); (ctx.layers.sky ||= []).push(m); ctx.noReflect.push(m);
  return m;
}

// ---------------------------------------------------------------- rock
// alpineart.js's rock with the summit's table: one material for every rock mesh here (the cut faces, the crags, the
// boulders; the same attributes, so alpinerock.js builds for it unchanged). Grey, cold stone (the photograph drained
// of its warmth), no moss or lichen; snow on whatever looks up, rime plastered on what faces the wind, a little snow
// lying on some ledges. aRock: x the kind (0 natural, 1 a cut face: drill marks and bolted mesh, 2 masonry), y its number.
export function rockMaterial(ctx, A, { hi = true, photo = 'rock_face_03' } = {}) {
  const PS = photoSet(photo, { tier: ctx.tier }), uPhoto = PS.on, sunH = new THREE.Vector2(ctx.sun.x, ctx.sun.z).normalize();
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
      ${MIST(A, hi)}${CAP}
      void main() {
        vec3 N = normalize(vN); vec2 tg = normalize(vec2(-N.z, N.x) + vec2(1e-4, 0.0));
        float hx = dot(vW.xz, tg) + vR.y * 3.0; vec2 q = vec2(hx, vW.y);
        float n1 = texture2D(grain, q * 0.031).g; vec4 fg = texture2D(grain, q * 0.83);
        // the beds: blocks that dip their own ways, a dark line under some ledges
        float blk = floor(hx / 19.0 + n1 * 1.4 + vR.y), dip = (fract(sin(blk * 12.9898) * 43758.5453) - 0.5) * 0.55;
        float sy = vW.y * (0.46 + 0.3 * fract(blk * 0.37)) + hx * dip + n1 * 2.6 + fg.g * 0.4 + blk * 0.61 + vR.y, bedN = floor(sy);
        float bed = textureLod(grain, vec2(0.37 + vR.y * 0.01, bedN * 0.137 + 0.05), 0.0).g, bed2 = ${hi ? 'textureLod(grain, vec2(0.71, bedN * 0.091 + 0.3), 0.0).g' : 'fract(bed * 7.3)'};
        float lw = max(fwidth(sy), 0.02), ledge = (1.0 - smoothstep(0.0, 0.05 + lw, abs(fract(sy + 0.5) - 0.5))) * clamp(0.12 / lw, 0.0, 1.0);
        { float bk = clamp(0.1 / lw, 0.0, 1.0); bed = mix(0.45, bed, bk); bed2 = mix(0.45, bed2, bk); } // (a bed thinner than a few pixels gives its own shade up: its edge is a hard step, and it crawled)
        vec3 rock = mix(${g3(COL.rockD)}, ${g3(COL.rockL)}, clamp(0.3 + 0.55 * (bed - 0.3) + 0.6 * (n1 - 0.5), 0.0, 1.0));
        rock = mix(rock, ${g3(COL.rockW)} * 0.7, smoothstep(0.6, 0.85, bed2) * 0.3) * (0.6 + 0.75 * fg.r) * (1.0 - 0.22 * ledge * step(0.5, bed2));
${hi ? `        { vec2 q2 = vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6); float cn = texture2D(grain, q2 * vec2(0.085, 0.045) + 0.5 + n1 * 0.12).g, cw = fwidth(cn) * 1.1 + 0.003; rock *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, cw, abs(cn - 0.5))) * step(N.y, 0.6); }
` : ''}        if (uPhoto > 0.5) { // the photographed stone from the three sides, drained of its warmth
          vec3 w3 = pow(abs(N), vec3(4.0)); w3 /= w3.x + w3.y + w3.z; vec2 ux = vW.zy * 0.2 + vR.y, uy = vW.xz * 0.2, uz = vW.xy * 0.2 + vR.y;
          vec3 pd = ${hi ? 'texture2D(tP, ux).rgb * w3.x + texture2D(tP, uy).rgb * w3.y + texture2D(tP, uz).rgb * w3.z' : 'texture2D(tP, w3.y > 0.5 ? uy : (w3.x > w3.z ? ux : uz)).rgb'};
          vec3 pn = ${hi ? 'texture2D(tPN, ux).rgb * w3.x + texture2D(tPN, uy).rgb * w3.y + texture2D(tPN, uz).rgb * w3.z' : 'vec3(0.5)'};
          vec3 pm = ${hi ? 'texture2D(tP, ux * 0.27 + 0.31).rgb * w3.x + texture2D(tP, uy * 0.27 + 0.31).rgb * w3.y + texture2D(tP, uz * 0.27 + 0.31).rgb * w3.z' : 'pd'};
          pd = mix(pd, pm, 0.4); pd = mix(pd, vec3(dot(pd, vec3(0.333))), 0.72) * vec3(0.66, 0.7, 0.88) * (0.72 + 0.4 * n1);
          rock = mix(rock, pd * (0.8 + 0.45 * bed) * (1.0 - 0.3 * ledge) * clamp(1.0 + ((pn.x - 0.5) * ${f(sunH.x)} + (pn.y - 0.5) * 0.7) * 1.8, 0.4, 1.7), 0.82);
        }
        float kind = vR.x;
        if (kind > 0.5 && kind < 1.5) {
          float u = vUv.x, v = vUv.y, fu = max(fwidth(u), 1e-3), low = (1.0 - smoothstep(3.0, 5.0, v)) * step(0.56, textureLod(grain, vec2(floor(u / 23.0) * 0.119 + 0.41, 0.23), 0.0).g);
          float dr = ddPulse(u / 1.35, 0.0, 0.1, fu / 1.35), hl = ddPulse(u / 1.35, 0.1, 0.16, fu / 1.35);
          rock = rock * (1.0 - 0.42 * dr * low) + ${g3(COL.rockL)} * 0.2 * hl * low;
          float panel = step(0.8, textureLod(grain, vec2(floor(u / 11.0) * 0.173 + 0.07, 0.61), 0.0).g) * smoothstep(0.6, 1.6, v) * (1.0 - smoothstep(9.0, 11.0, v));
          float d1 = (u + v) / 0.42, d2 = (u - v) / 0.42, net = max(ddPulse(d1, 0.0, 0.11, fwidth(d1)), ddPulse(d2, 0.0, 0.11, fwidth(d2)));
          vec2 bq = abs(fract(vec2(u, v) / 2.1) - 0.5) * 2.1; float bolt = 1.0 - smoothstep(0.07, 0.07 + fu * 1.5, length(bq));
          rock = mix(rock, vec3(0.34, 0.36, 0.42), panel * (net * 0.62 + 0.1)); rock = mix(rock, vec3(0.55, 0.52, 0.5), panel * bolt * clamp(0.08 / fu, 0.0, 1.0));
        } else if (kind > 1.5) {
          float cr = vUv.y / 0.46, row = floor(cr), bx = vUv.x / 0.92 + 0.5 * mod(row, 2.0);
          float bk = textureLod(grain, vec2(floor(bx) * 0.137 + 0.03, row * 0.211 + 0.4), 0.0).g;
          float mo = max(1.0 - ddPulse(cr, 0.06, 0.94, fwidth(cr)), 1.0 - ddPulse(bx, 0.04, 0.96, fwidth(bx)));
          rock = mix(${g3(COL.rockL)} * (0.42 + 0.4 * bk) * (0.7 + 0.5 * fg.r), ${g3(COL.rockD)} * 0.5, mo * 0.8);
        }
        // snow: on whatever looks up; rime where the face looks into the wind; a little lying on some ledges
        float alt = smoothstep(${f(A.snowY - 10, 1)}, ${f(A.snowY + 26, 1)}, vW.y + (n1 - 0.5) * 30.0);
        float up = smoothstep(0.5, 0.85, N.y + (fg.g - 0.5) * 0.3 + (n1 - 0.5) * 0.6), rime = smoothstep(0.62, 0.9, dot(N.xz, -vec2(${f(WIND[0])}, ${f(WIND[1])})) * 0.55 + n1 * 0.75) * 0.55 * (1.0 - step(1.5, kind));
        float lsn = smoothstep(0.02, 0.06, fract(sy + 0.5)) * (1.0 - smoothstep(0.1, 0.2 + lw, fract(sy + 0.5))) * clamp(0.1 / lw, 0.0, 1.0) * step(0.62, bed2) * step(N.y, 0.75) * step(-0.2, N.y);
        float sk = max(up * (kind > 1.5 ? 0.3 : 0.92), max(rime, lsn * 0.8)) * (0.25 + 0.75 * alt);
        rock = mix(rock, ${g3(COL.snow)} * (0.86 + 0.16 * fg.r), sk);
        vec3 col = snowCap(rock * vC);
        col = mix(col, ALP_MIST, alpMist(vW, length(vW - cameraPosition)));
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
export { g3, f, fogU, C };
